'use strict';
/**
 * Routine buddy: two customers see each other's morning / night routine ticks and streaks, and can nudge each other.
 *   GET  /api/buddy                                  -> status
 *   POST /api/buddy { action: 'status' }             -> status
 *   POST /api/buddy { action: 'invite' }             -> { code }               (the customer's own invite code)
 *   POST /api/buddy { action: 'peek', code }         -> { name }               (first name of whoever made the code)
 *   POST /api/buddy { action: 'join', code }         -> status                 (become buddies)
 *   POST /api/buddy { action: 'tick', slot, done }   -> status                 (slot: 'am' or 'pm', for today)
 *   POST /api/buddy { action: 'nudge' }              -> status                 (once a day)
 *   POST /api/buddy { action: 'seen' }               -> status                 (clears a nudge they received)
 *   POST /api/buddy { action: 'leave' }              -> status                 (stop being buddies)
 *   POST /api/buddy { action: 'history' }            -> { ticks }              (the customer's own morning and night ticks, for their yearly recap)
 *   POST /api/buddy { action: 'find', to }           -> { found }              (name of the account with that email or phone, or null; 10 searches a day)
 *   POST /api/buddy { action: 'request', to }        -> { ok }                 (ask a friend inside Newria, by the email or phone number of their account)
 *   POST /api/buddy { action: 'accept', rid }        -> status                 (say yes to a request)
 *   POST /api/buddy { action: 'decline', rid }       -> status
 * A search needs the full email or phone number and shows only the first name and last initial. The answer to a request itself is always the same.
 * The friend sees the request on their own Routine buddy card, with the sender's first name, and chooses Accept or Decline.
 * status: { code, me: { days, streak }, buddy: { name, days, streak } | null, nudge: { from, at } | null, nudgedToday, requests: [{ rid, name, at }], sent }
 * A buddy only ever sees the other person's first name, routine ticks and streak. Never orders, diary, photos or other details.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'buddy.json');
const read = () => { try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); return { users: d.users || {}, codes: d.codes || {} }; } catch (e) { return { users: {}, codes: {} }; } };
const write = d => { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(d)); fs.renameSync(FILE + '.tmp', FILE); };
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const first = n => String(n || 'Friend').trim().split(/\s+/)[0].replace(/[<>]/g, '').slice(0, 20) || 'Friend';
const dayKey = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' });   // YYYY-MM-DD in Sri Lanka
const short = n => { const p = String(n || '').trim().split(/\s+/).filter(Boolean); return first(n) + (p.length > 1 ? ' ' + p[p.length - 1].replace(/[<>]/g, '').charAt(0).toUpperCase() + '.' : ''); };
const DAY = 864e5;
const REQ_TTL = 14 * DAY;          /* requests disappear after 14 days */
const digits = v => String(v || '').replace(/\D/g, '');
const samePhone = (a, b) => { a = digits(a); b = digits(b); return a.length >= 9 && b.length >= 9 && a.slice(-9) === b.slice(-9); };

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 4000) { reject(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
function rec(d, id) { const u = d.users[id] = d.users[id] || { buddy: null, ticks: {} }; u.ticks = u.ticks || {}; return u; }
function days(u) {
  const out = [], now = Date.now();
  for (let i = 6; i >= 0; i--) { const k = dayKey(now - i * DAY), t = u.ticks[k] || {}; out.push({ d: k, am: !!t.am, pm: !!t.pm }); }
  return out;
}
function streak(u) {
  let n = 0, i = 0; const now = Date.now();
  const any = k => { const t = u.ticks[k]; return !!(t && (t.am || t.pm)); };
  if (!any(dayKey(now))) i = 1;   // today not done yet: count from yesterday
  for (; i < 400; i++) { if (any(dayKey(now - i * DAY))) n++; else break; }
  return n;
}
function prune(u) { const cut = dayKey(Date.now() - 400 * DAY);   /* kept for a year and a bit, for the yearly recap */ Object.keys(u.ticks).forEach(k => { if (k < cut) delete u.ticks[k]; }); }
function status(d, id, names) {
  const u = rec(d, id), b = u.buddy && d.users[u.buddy] ? d.users[u.buddy] : null;
  return {
    code: u.code || null,
    me: { days: days(u), streak: streak(u) },
    buddy: b ? { name: b.name || 'Friend', days: days(b), streak: streak(b) } : null,
    nudge: u.nudge || null,
    nudgedToday: u.nudgeDay === dayKey(Date.now()),
    requests: b ? [] : (u.requests || []).filter(r => d.users[r.from] && !d.users[r.from].buddy).map(r => ({ rid: r.rid, name: d.users[r.from].name || 'Friend', at: r.at })),
    sent: (u.sent || []).filter(x => Date.now() - x.at < REQ_TTL).length
  };
}

module.exports = async function buddy(req, res, user, accounts) {
  if (!user) return send(res, 401, { error: 'Please log in.' });
  const id = String(user.id), d = read(), u = rec(d, id);
  u.name = first(user.name);
  const now0 = Date.now();
  u.requests = (u.requests || []).filter(r => now0 - r.at < REQ_TTL); u.sent = (u.sent || []).filter(x => now0 - x.at < REQ_TTL);
  if (req.method === 'GET') return send(res, 200, status(d, id));
  if (req.method !== 'POST') return send(res, 405, { error: 'GET or POST only' });
  let b; try { b = await readBody(req); } catch (e) { return send(res, 400, { error: 'Bad request' }); }
  const a = String(b.action || 'status');
  const save = () => { try { write(d); return true; } catch (e) { send(res, 500, { error: 'Could not save.' }); return false; } };

  if (a === 'status') { if (!save()) return; return send(res, 200, status(d, id)); }
  if (a === 'invite') {
    if (!u.code) { let c; do { c = crypto.randomBytes(4).toString('base64').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6); } while (!c || c.length < 6 || d.codes[c]); u.code = c; d.codes[c] = id; }
    if (!save()) return; return send(res, 200, { code: u.code });
  }
  const code = String(b.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  if (a === 'peek') { const o = d.codes[code]; if (!o || !d.users[o]) return send(res, 404, { error: 'This invite link is not valid.' }); return send(res, 200, { name: d.users[o].name || 'Friend', self: o === id }); }
  if (a === 'join') {
    const o = d.codes[code];
    if (!o || !d.users[o]) return send(res, 404, { error: 'This invite link is not valid.' });
    if (o === id) return send(res, 400, { error: 'This is your own invite link. Send it to a friend.' });
    const other = rec(d, o);
    if (u.buddy && u.buddy !== o) return send(res, 409, { error: 'You already have a routine buddy. Remove them first to pair with someone new.' });
    if (other.buddy && other.buddy !== id) return send(res, 409, { error: other.name + ' already has a routine buddy.' });
    u.buddy = o; other.buddy = id;
    require('./notify').push(o, { kind: 'friend', title: 'You have a routine buddy', text: (u.name || 'Your friend') + ' joined with your invite link.', go: 'account-profile' });
    if (!save()) return; return send(res, 200, status(d, id));
  }
  if (a === 'tick') {
    const slot = b.slot === 'pm' ? 'pm' : b.slot === 'am' ? 'am' : null; if (!slot) return send(res, 400, { error: 'Bad request' });
    const k = dayKey(Date.now()), t = u.ticks[k] = u.ticks[k] || {};
    t[slot] = b.done !== false; prune(u);
    if (!save()) return; return send(res, 200, status(d, id));
  }
  if (a === 'nudge') {
    if (!u.buddy || !d.users[u.buddy]) return send(res, 400, { error: 'You do not have a routine buddy yet.' });
    const today = dayKey(Date.now());
    if (u.nudgeDay === today) return send(res, 429, { error: 'You already nudged your buddy today.' });
    u.nudgeDay = today; d.users[u.buddy].nudge = { from: u.name, at: Date.now() };
    require('./notify').push(u.buddy, { kind: 'friend', title: 'A nudge from your buddy', text: (u.name || 'Your buddy') + ' is reminding you to do your routine.', go: 'account-profile' });
    if (!save()) return; return send(res, 200, status(d, id));
  }
  if (a === 'find') {
    const to = String(b.to || '').trim().toLowerCase().slice(0, 200);
    if (!to || (!/@/.test(to) && digits(to).length < 9)) return send(res, 400, { error: 'Please type your friend’s email address or phone number.' });
    if (u.buddy) return send(res, 409, { error: 'You already have a routine buddy. Remove them first to ask someone new.' });
    if (to === String(user.email || '').toLowerCase() || samePhone(to, user.phone)) return send(res, 400, { error: 'That is your own account 😊 Type your friend’s email or phone number.' });
    const today = dayKey(now0); if (u.findDay !== today) { u.findDay = today; u.findCount = 0; }
    if ((u.findCount || 0) >= 10) return send(res, 429, { error: 'You can search up to 10 times a day. Please try again tomorrow, or share your buddy code.' });
    u.findCount = (u.findCount || 0) + 1;
    if (!save()) return;
    const list = typeof accounts === 'function' ? accounts() : [];
    const t = require('./roles').isBlocked(id) ? null : list.find(x => String(x.id) !== id && (/@/.test(to) ? String(x.email || '').toLowerCase() === to : samePhone(x.phone, to)));
    return send(res, 200, { found: t ? { name: short(t.name) } : null });
  }
  if (a === 'request') {
    const to = String(b.to || '').trim().toLowerCase().slice(0, 200);
    if (!to || (!/@/.test(to) && digits(to).length < 9)) return send(res, 400, { error: 'Please type your friend’s email address or phone number.' });
    if (u.buddy) return send(res, 409, { error: 'You already have a routine buddy. Remove them first to ask someone new.' });
    if (to === String(user.email || '').toLowerCase() || samePhone(to, user.phone)) return send(res, 400, { error: 'That is your own account 😊 Type your friend’s email or phone number.' });
    const today = dayKey(now0); if (u.reqDay !== today) { u.reqDay = today; u.reqCount = 0; }
    if ((u.reqCount || 0) >= 5) return send(res, 429, { error: 'You can send up to 5 requests a day. Please try again tomorrow.' });
    u.reqCount = (u.reqCount || 0) + 1;
    const list = typeof accounts === 'function' ? accounts() : [];
    const t = list.find(x => String(x.id) !== id && (/@/.test(to) ? String(x.email || '').toLowerCase() === to : samePhone(x.phone, to)));
    u.sent.push({ at: now0 });
    const blocked = require('./roles').isBlocked(id);   /* the owner blocked this customer from sending requests (admin dashboard) */
    if (t && !blocked) {
      const o = rec(d, String(t.id)); if (!o.name) o.name = first(t.name);
      o.requests = (o.requests || []).filter(r => r.from !== id && now0 - r.at < REQ_TTL);
      if (!o.buddy) { o.requests.push({ rid: crypto.randomBytes(6).toString('hex'), from: id, at: now0 }); require('./notify').push(String(t.id), { kind: 'friend', title: 'New friend request', text: (u.name || 'Someone') + ' wants to be your routine buddy.', go: 'account-profile' }); }
      o.requests = o.requests.slice(-10);
    }
    if (!save()) return;
    return send(res, 200, { ok: true });   /* the same answer whether or not an account was found */
  }
  if (a === 'accept' || a === 'decline') {
    const rid = String(b.rid || ''), r = u.requests.find(x => x.rid === rid);
    if (!r) return send(res, 404, { error: 'This request is no longer available.' });
    u.requests = u.requests.filter(x => x.rid !== rid);
    if (a === 'accept') {
      const o = d.users[r.from];
      if (!o) { save(); return send(res, 404, { error: 'This request is no longer available.' }); }
      if (u.buddy) { save(); return send(res, 409, { error: 'You already have a routine buddy. Remove them first.' }); }
      if (o.buddy) { save(); return send(res, 409, { error: (o.name || 'Your friend') + ' already has a routine buddy.' }); }
      u.buddy = r.from; o.buddy = id; u.requests = []; o.requests = (o.requests || []).filter(x => x.from !== id);
      require('./notify').push(r.from, { kind: 'friend', title: 'Friend request accepted', text: (u.name || 'Your friend') + ' is now your routine buddy.', go: 'account-profile' });
    }
    if (!save()) return; return send(res, 200, status(d, id));
  }
  if (a === 'history') return send(res, 200, { ticks: u.ticks || {} });
  if (a === 'seen') { u.nudge = null; if (!save()) return; return send(res, 200, status(d, id)); }
  if (a === 'leave') {
    const o = u.buddy && d.users[u.buddy]; if (o && o.buddy === id) o.buddy = null;
    u.buddy = null;
    if (!save()) return; return send(res, 200, status(d, id));
  }
  send(res, 400, { error: 'Unknown action' });
};
