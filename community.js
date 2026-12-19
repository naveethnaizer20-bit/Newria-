'use strict';
/**
 * Newria Community channel.  POST /api/community
 *   { action: 'list' }                         anyone (guests can read)  -> { messages: [...] }
 *   { action: 'post', text, image }            admins only               -> { message }
 *   { action: 'react', id, emoji, on }         logged-in customers       -> { reactions }
 * Admins = emails in the ADMIN_EMAILS setting (falls back to NOTIFY_EMAIL, then newria.lk@gmail.com).
 * Messages are saved in DATA_DIR/community.json (keep DATA_DIR on a persistent disk so they survive redeploys).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'community.json');
const ADMINS = (process.env.ADMIN_EMAILS || process.env.NOTIFY_EMAIL || 'newria.lk@gmail.com').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
const isAdmin = u => !!u && ADMINS.includes(String(u.email || '').toLowerCase());
const MAX_MESSAGES = 200;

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
const view = m => ({ id: m.id, name: m.name, text: m.text, image: m.image || '', at: m.at, reactions: counts(m) });

module.exports = async function handleCommunity(req, res, user) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  let body;
  try {
    let raw = '';
    for await (const chunk of req) { raw += chunk; if (raw.length > 3e6) return send(res, 413, { error: 'That photo is too large.' }); }
    body = JSON.parse(raw || '{}');
  } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }

  try {
    const action = body.action;
    if (action === 'list') return send(res, 200, { messages: read().messages.map(view) });

    if (!user) return send(res, 401, { error: 'Please log in first.' });
    const uid = String(user.id || user.email);

    if (action === 'post') {
      if (!isAdmin(user)) return send(res, 403, { error: 'Only Newria administrators can post here.' });
      const text = String(body.text || '').trim().slice(0, 500);
      const image = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(body.image || '') && body.image.length < 2.5e6 ? body.image : '';
      if (!text && !image) return send(res, 400, { error: 'Write a message or add a photo.' });
      const d = read();
      const m = { id: crypto.randomUUID(), name: 'Newria Team', text, image, at: Date.now(), reacts: {} };
      d.messages = d.messages.concat(m).slice(-MAX_MESSAGES);
      write(d);
      return send(res, 200, { ok: true, message: view(m) });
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
