'use strict';
/**
 * Newria Community channel.  POST /api/community
 *   { action: 'list' }                         anyone (guests can read)  -> { messages: [...] }
 *   { action: 'post', text, image }            admins (text and photos); customers (text and photos, both checked by Newria AI first) -> { message }
 *   { action: 'delete', id }                   the writer or an admin
 *   { action: 'react', id, emoji, on }         logged-in customers       -> { reactions }
 * Admins = emails in the ADMIN_EMAILS setting (falls back to NOTIFY_EMAIL, then newria.lk@gmail.com).
 * Messages are saved in DATA_DIR/community.json (keep DATA_DIR on a persistent disk so they survive redeploys).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'community.json');
const roles = require('./roles');
const isAdmin = roles.isAdmin;   /* owner or staff (see roles.js) */
const MAX_MESSAGES = 200;
const MAX_PHOTOS = 60;   /* customer photos kept in the channel: the oldest customer photo messages leave first so the channel stays quick */
const PIC = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const { check } = require('./moderate');   // Newria AI checks customer messages before they appear (see moderate.js)
const recent = new Map();                  // customer uid -> times of recent messages (stops flooding)

function read() {
  try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); return { messages: Array.isArray(d.messages) ? d.messages : [] }; }
  catch (e) { return { messages: [] }; }
}
function write(d) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(d));
  fs.renameSync(FILE + '.tmp', FILE);
}
const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
const counts = m => { const out = {}; for (const [e, ids] of Object.entries(m.reacts || {})) if (ids.length) out[e] = ids.length; return out; };
const view = (m, uid, users) => {
  const v = { id: m.id, name: m.name, text: m.text, image: m.image ? '/api/community?img=' + encodeURIComponent(m.id) : '', at: m.at, reactions: counts(m), team: !m.uid, mine: !!uid && m.uid === uid };
  if (m.uid && users) { const b = badgesOf(m.uid, users); if (b) v.badges = b; }   /* earned badges the writer chose to show (badges.js) */
  return v;
};
const badgesOf = (uid, users) => { try { return require('./badges').publicFor(uid, users); } catch (e) { return null; } };

/* One photo at a time: the lists send a link for each photo, so the browser downloads it only when it is shown. */
function sendPhoto(res, data) {
  const m = /^data:image\/jpeg;base64,(.+)$/.exec(data || '');
  if (!m) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
  const body = Buffer.from(m[1], 'base64');
  res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': body.length, 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}
const wanted = req => new URL(req.url, 'http://x').searchParams.get('img');

module.exports = async function handleCommunity(req, res, user, accounts) {
  const users = () => { try { return typeof accounts === 'function' ? accounts() : []; } catch (e) { return []; } };
  if (req.method === 'GET' && wanted(req)) { const m = read().messages.find(x => x.id === wanted(req)); return sendPhoto(res, m && m.image); }
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  let body;
  try {
    let raw = '';
    for await (const chunk of req) { raw += chunk; if (raw.length > 3e6) return send(res, 413, { error: 'That photo is too large.' }); }
    body = JSON.parse(raw || '{}');
  } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }

  try {
    const action = body.action;
    if (action === 'list') { const me = user ? String(user.id || user.email) : ''; return send(res, 200, { messages: read().messages.map(m => view(m, me, users())) }); }

    if (!user) return send(res, 401, { error: 'Please log in first.' });
    const uid = String(user.id || user.email);

    if (action === 'post' && !isAdmin(user)) {
      const text = String(body.text || '').replace(/\s+/g, ' ').trim();
      const given = typeof body.image === 'string' ? body.image : '';
      if (given && (!PIC.test(given) || !/^\/9j\//.test(given.slice(23)))) return send(res, 400, { error: 'That photo could not be read. Please choose another one.' });
      if (given.length > 9e5) return send(res, 413, { error: 'That photo is too large. Please choose a smaller one.' });
      if (!text && !given) return send(res, 400, { error: 'Write a message or add a photo first.' });
      if (text.length > 300) return send(res, 400, { error: 'Please keep your message under 300 characters.' });
      const now = Date.now(), times = (recent.get(uid) || []).filter(t => now - t < 60e3);
      if (times.length >= 4) return send(res, 429, { error: 'You are sending messages too quickly. Please wait a minute.' });
      const d0 = read(), last = d0.messages.filter(x => x.uid === uid).pop();
      if (text && last && !given && !last.image && last.text.toLowerCase() === text.toLowerCase()) return send(res, 400, { error: 'You already sent this message.' });
      const v = await check(given ? 'communityPhoto' : 'community', { text, image: given });
      if (v.ok === false) { require('./notify').rejected(uid, given ? 'Your community photo' : 'Your community message', v.reason); return send(res, 422, { error: v.reason }); }
      if (v.ok === null) return send(res, 503, { error: 'We could not check your ' + (given ? 'photo' : 'message') + ' right now. Please try again in a minute.' });
      times.push(now); recent.set(uid, times);
      const parts = String(user.name || user.firstName || 'Customer').trim().split(/\s+/);
      const d = read();
      const m = { id: crypto.randomUUID(), uid, name: parts[0] + (parts[1] ? ' ' + parts[1][0].toUpperCase() + '.' : ''), text, image: given, at: now, reacts: {} };
      d.messages = d.messages.concat(m).slice(-MAX_MESSAGES);
      if (given) { const old = d.messages.filter(x => x.uid && x.image).slice(0, -MAX_PHOTOS); if (old.length) d.messages = d.messages.filter(x => !old.includes(x)); }
      write(d);
      return send(res, 200, { ok: true, message: view(m, uid, users()) });
    }

    if (action === 'delete') {
      const d = read(), m = d.messages.find(x => x.id === body.id);
      if (!m) return send(res, 404, { error: 'Message not found.' });
      if (m.uid !== uid && !roles.isOwner(user)) return send(res, 403, { error: 'You can only delete your own messages.' });
      d.messages = d.messages.filter(x => x !== m);
      write(d);
      if (isAdmin(user)) require('./control').log(user.email, 'Removed a community message by ' + m.name);
      return send(res, 200, { ok: true });
    }

    if (action === 'post') {
      const text = String(body.text || '').trim().slice(0, 500);
      const image = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(body.image || '') && body.image.length < 2.5e6 ? body.image : '';
      if (!text && !image) return send(res, 400, { error: 'Write a message or add a photo.' });
      const d = read();
      const m = { id: crypto.randomUUID(), name: 'Newria Team', text, image, at: Date.now(), reacts: {} };
      d.messages = d.messages.concat(m).slice(-MAX_MESSAGES);
      write(d);
      require('./notify').broadcast({ kind: 'update', title: 'New update from Newria', text: text || 'A new photo was posted in the Newria Community.', go: 'community' });
      return send(res, 200, { ok: true, message: view(m, uid, users()) });
    }

    if (action === 'report') {
      /* a customer reports another customer's message; the owner sees it in the admin dashboard (see admin.js) */
      if (!isAdmin(user) && limitedReport(uid)) return send(res, 429, { error: 'Please wait a little before reporting again.' });
      const d = read(), m = d.messages.find(x => x.id === body.id);
      if (!m || !m.uid || m.uid === uid) return send(res, 400, { error: 'This message cannot be reported.' });
      const r = new Set(m.reports || []); r.add(uid); m.reports = [...r].slice(-50);
      m.reportWhy = String(body.why || '').replace(/\s+/g, ' ').trim().slice(0, 120) || m.reportWhy || '';
      write(d);
      return send(res, 200, { ok: true });
    }

    if (action === 'react') {
      const emoji = String(body.emoji || '');
      if (!emoji || emoji.length > 16 || !/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(emoji)) return send(res, 400, { error: 'Please choose an emoji.' });
      const d = read();
      const m = d.messages.find(x => x.id === body.id);
      if (!m) return send(res, 404, { error: 'Message not found.' });
      m.reacts = m.reacts || {};
      const ids = new Set(m.reacts[emoji] || []);
      if (body.on) ids.add(uid); else ids.delete(uid);
      if (ids.size) m.reacts[emoji] = [...ids]; else delete m.reacts[emoji];
      write(d);
      return send(res, 200, { ok: true, reactions: counts(m) });
    }

    return send(res, 400, { error: 'Unknown action.' });
  } catch (e) {
    console.error('community error:', e);
    return send(res, 500, { error: 'Something went wrong. Please try again.' });
  }
};
module.exports.isAdmin = isAdmin;
module.exports.read = read;
module.exports.write = write;
const reportHits = new Map();
function limitedReport(uid) { const now = Date.now(), a = (reportHits.get(uid) || []).filter(t => now - t < 3600e3); a.push(now); reportHits.set(uid, a); if (reportHits.size > 5000) reportHits.clear(); return a.length > 10; }
