'use strict';
/**
 * Messages between customers and the Newria team, through Contact us on the website.
 *   POST /api/messages
 *   Customers (logged in, or a guest with the private key their browser keeps):
 *     { action: 'send', key?, name, email, phone, subject, text } -> { ok, key, thread }
 *     { action: 'mine', key? }   -> { thread, unread }   their own conversation, replies included
 *     { action: 'seen', key? }   -> { ok }               replies marked as read
 *   The Newria team (owner and staff):
 *     { action: 'list' }               -> { threads, unread }
 *     { action: 'thread', id }         -> { thread }   (marked as read for the team)
 *     { action: 'reply', id, text }    -> { thread }
 *     { action: 'delete', id }         -> { ok }       owner only
 * The owner is emailed when a customer sends a message.
 * A guest's key is never saved as it is: only a one way code made from it, so the file cannot be used to read a conversation.
 * Saved in DATA_DIR/messages.json.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const roles = require('./roles');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'messages.json');
const SUBJECTS = ['Order question', 'Product question', 'Delivery', 'Returns and refunds', 'Payment', 'Gift vouchers', 'Something else'];
const MAX_THREADS = 3000, MAX_MSGS = 200;

/* only "no file yet" reads as empty, so a damaged file is never overwritten */
function read() {
  try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); return { threads: Array.isArray(d.threads) ? d.threads : [] }; }
  catch (e) { if (e.code === 'ENOENT') return { threads: [] }; throw e; }
}
function write(d) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(d)); fs.renameSync(FILE + '.tmp', FILE); }

const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, n);
const isEmail = v => /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/.test(v);
const hash = k => crypto.createHash('sha256').update('nwmsg|' + k).digest('hex');
const validKey = k => typeof k === 'string' && /^[a-f0-9]{40}$/.test(k);

/* what a customer sees of their conversation (no team member emails) */
function forCustomer(t) {
  if (!t) return null;
  return { id: t.id, name: t.name, msgs: t.msgs.map(m => ({ from: m.from, text: m.text, subject: m.subject || '', at: m.at })) };
}
function forTeam(t, full) {
  const last = t.msgs[t.msgs.length - 1] || {};
  const o = { id: t.id, name: t.name, email: t.email, phone: t.phone, account: !!t.uid, updated: t.updated, unread: t.teamUnread || 0, last: str(last.text, 140), lastFrom: last.from, subject: (t.msgs.filter(m => m.from === 'c').pop() || {}).subject || '' };
  if (full) o.msgs = t.msgs.map(m => ({ from: m.from, text: m.text, subject: m.subject || '', at: m.at, by: m.by || '' }));
  return o;
}
function findMine(d, user, key) {
  if (user) {
    const own = d.threads.find(t => t.uid === String(user.id));
    if (own) return own;
  }
  if (validKey(key)) {
    const h = hash(key), t = d.threads.find(x => x.keyHash === h);
    if (t && (!t.uid || (user && t.uid === String(user.id)))) {
      if (user && !t.uid) t.uid = String(user.id);   /* a guest who has since logged in keeps their conversation */
      return t;
    }
  }
  return null;
}

const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };

/* a few tries per network address, so the inbox cannot be flooded */
const tries = new Map();
function tooMany(key, max, ms) {
  const now = Date.now(), list = (tries.get(key) || []).filter(t => now - t < ms);
  if (list.length >= max) return true;
  tries.set(key, list.concat(now)); if (tries.size > 5000) tries.clear();
  return false;
}

function tellOwner(t, m) {
  try {
    const mail = require('./mail');
    mail.owner('New message from ' + mail.clean(t.name, 60), [
      'A customer sent a message through Contact us on the website.',
      'Name: ' + mail.clean(t.name, 60),
      'Email: ' + (t.email || 'not given'),
      'Phone: ' + (mail.clean(t.phone, 30) || 'not given'),
      'Subject: ' + (m.subject || 'Something else'),
      'Message: ' + mail.clean(m.text, 1500),
      'Reply from the website: Profile › Admin dashboard › Messages. The customer sees your reply in Contact us.'
    ]);
  } catch (e) { console.error('messages email:', e.message); }
}

module.exports = async function messages(req, res, user, ip) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 12000) return send(res, 413, { error: 'Your message is too long.' }); }
  let body; try { body = JSON.parse(raw || '{}'); } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }
  const action = String(body.action || '');
  const team = roles.isAdmin(user);
  let d; try { d = read(); } catch (e) { console.error('messages read:', e.message); return send(res, 500, { error: 'Messages are not available right now. Please try again soon.' }); }
  const save = () => { try { write(d); return true; } catch (e) { console.error('messages save:', e.message); return false; } };

  /* ---------- customers ---------- */
  if (action === 'mine' || action === 'seen') {
    if (tooMany('m:' + ip, 300, 3600e3)) return send(res, 429, { error: 'Please try again later.' });
    const t = findMine(d, user, body.key);
    if (!t) return send(res, 200, { thread: null, unread: 0 });
    if (action === 'seen') { if (t.custUnread) { t.custUnread = 0; if (!save()) return send(res, 500, { error: 'Could not save.' }); } return send(res, 200, { ok: true }); }
    return send(res, 200, { thread: forCustomer(t), unread: t.custUnread || 0 });
  }
  if (action === 'send') {
    if (tooMany('s:' + ip, 8, 3600e3)) return send(res, 429, { error: 'You have sent a lot of messages in a short time. Please try again in a little while.' });
    const name = str(body.name, 60), email = str(body.email, 120).toLowerCase(), phone = str(body.phone, 20).replace(/[^\d+ ]/g, ''), text = str(body.text, 2000);
    const subject = SUBJECTS.includes(body.subject) ? body.subject : 'Something else';
    if (!isEmail(email)) return send(res, 400, { error: 'Please enter a valid email address.' });
    const chk = require('./emailcheck');
    if (phone && !chk.lkPhone(phone) && !/^\+(?!94)\d[\d ]{7,17}$/.test(phone)) return send(res, 400, { error: 'Please enter a valid phone number, for example 077 123 4567.' });
    if (!(await chk.mailOk(email))) return send(res, 400, { error: 'This email address does not seem to exist. Please check it so our reply reaches you.' });
    if (text.length < 2) return send(res, 400, { error: 'Please write your message.' });
    let t = findMine(d, user, body.key), key = validKey(body.key) ? body.key : null;
    if (!t) {
      if (d.threads.length >= MAX_THREADS) {   /* make room: the oldest finished conversation goes */
        d.threads.sort((a, b) => a.updated - b.updated);
        const i = d.threads.findIndex(x => !x.teamUnread); d.threads.splice(i < 0 ? 0 : i, 1);
      }
      if (!key) key = crypto.randomBytes(20).toString('hex');
      t = { id: crypto.randomBytes(8).toString('hex'), keyHash: hash(key), uid: user ? String(user.id) : '', msgs: [], created: Date.now() };
      d.threads.push(t);
    }
    Object.assign(t, { name: name || t.name || 'Customer', email, phone });
    const m = { from: 'c', subject, text, at: Date.now() };
    t.msgs.push(m); if (t.msgs.length > MAX_MSGS) t.msgs = t.msgs.slice(-MAX_MSGS);
    t.updated = m.at; t.teamUnread = (t.teamUnread || 0) + 1;
    if (!save()) return send(res, 500, { error: 'Your message could not be sent. Please try again.' });
    tellOwner(t, m);
    return send(res, 200, { ok: true, key: key && t.keyHash === hash(key) ? key : null, thread: forCustomer(t) });
  }

  /* ---------- the Newria team ---------- */
  if (!team) return send(res, user ? 403 : 401, { error: 'Not allowed.' });
  if (action === 'list') {
    const list = d.threads.slice().sort((a, b) => (b.teamUnread ? 1 : 0) - (a.teamUnread ? 1 : 0) || b.updated - a.updated).map(t => forTeam(t, false));
    return send(res, 200, { threads: list, unread: list.filter(t => t.unread).length });
  }
  const t = d.threads.find(x => x.id === String(body.id || ''));
  if (!t) return send(res, 404, { error: 'This conversation was not found.' });
  if (action === 'thread') {
    if (t.teamUnread) { t.teamUnread = 0; save(); }
    return send(res, 200, { thread: forTeam(t, true) });
  }
  if (action === 'reply') {
    const text = str(body.text, 2000);
    if (text.length < 1) return send(res, 400, { error: 'Please write your reply.' });
    t.msgs.push({ from: 'a', text, at: Date.now(), by: String(user.email || '') });
    if (t.msgs.length > MAX_MSGS) t.msgs = t.msgs.slice(-MAX_MSGS);
    t.updated = Date.now(); t.teamUnread = 0; t.custUnread = (t.custUnread || 0) + 1;
    if (!save()) return send(res, 500, { error: 'Your reply could not be sent. Please try again.' });
    return send(res, 200, { thread: forTeam(t, true) });
  }
  if (action === 'delete') {
    if (!roles.isOwner(user)) return send(res, 403, { error: 'Only the owner can delete a conversation.' });
    d.threads = d.threads.filter(x => x !== t);
    if (!save()) return send(res, 500, { error: 'Could not delete. Please try again.' });
    return send(res, 200, { ok: true });
  }
  return send(res, 400, { error: 'Unknown action.' });
};
module.exports.SUBJECTS = SUBJECTS;
/* the owner's data download and account removal: forget a customer's conversation */
module.exports.forget = function (uid) { try { const d = read(); const n = d.threads.length; d.threads = d.threads.filter(t => t.uid !== String(uid)); if (d.threads.length !== n) write(d); } catch (e) { /* nothing to remove */ } };
