'use strict';
/**
 * Extra protection for the owner.   POST /api/secure   (owner accounts only, staff are refused)
 *   { action: 'code', purpose }              emails a 6 digit code to the signed-in owner. purpose: 'shop' | 'customer' | 'safe'
 *   { action: 'safeStatus' }                 -> { hasCode }
 *   { action: 'safeSet', code, emailCode }   chooses or resets the safe code (needs the emailed code)
 *   { action: 'safeOpen', code }             -> { token, log, devices }
 *   { action: 'safeRevoke', token, device }  signs one device with admin access out
 * admin.js only changes contact/bank details or blocks, edits or deletes a customer while the safe is open (inSafe), plus the emailed code (verify).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const roles = require('./roles');
const control = require('./control');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'safe.json');
const sha = v => crypto.createHash('sha256').update(v).digest('hex');
const codes = new Map();    /* userId|purpose -> { hash, until, tries } */
const open = new Map();     /* safe token -> { uid, until } */
const hits = new Map();
function limited(key, max, ms) { const now = Date.now(), a = (hits.get(key) || []).filter(t => now - t < ms); a.push(now); hits.set(key, a); if (hits.size > 5000) hits.clear(); return a.length > max; }
const readSafe = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return {}; } };
function writeSafe(d) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(d)); fs.renameSync(FILE + '.tmp', FILE); }
const hashCode = (code, salt) => crypto.scryptSync(String(code), salt, 32).toString('hex');
const WHY = { shop: 'change the shop contact or bank details', customer: 'change or delete a customer account', safe: 'set the code of the owner safe' };

/* true once for the right emailed code; 5 wrong tries end the code */
function verify(user, purpose, code) {
  const key = user.id + '|' + purpose, c = codes.get(key);
  if (!c || c.until < Date.now()) return false;
  if (c.hash !== sha(String(code || '').trim())) { if (++c.tries >= 5) codes.delete(key); return false; }
  codes.delete(key); return true;
}

/* true while this owner has the safe open (10 minutes after entering the safe code) */
function inSafe(user, token) { const t = open.get(String(token || '')); return !!(t && user && t.uid === String(user.id) && t.until > Date.now()); }

const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };

async function handle(req, res, user, host) {
  if (!user || !roles.isOwner(user)) return send(res, 403, { error: 'Only the owner can do this.' });
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 2000) return send(res, 413, { error: 'Too large.' }); }
  let b; try { b = JSON.parse(raw || '{}'); } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }
  const uid = String(user.id);
  try {
    if (b.action === 'code') {
      if (!WHY[b.purpose]) return send(res, 400, { error: 'Unknown request.' });
      if (limited('code:' + uid, 8, 3600e3)) return send(res, 429, { error: 'Too many codes. Please try again in an hour.' });
      const code = String(crypto.randomInt(100000, 1000000));
      codes.set(uid + '|' + b.purpose, { hash: sha(code), until: Date.now() + 10 * 60e3, tries: 0 });
      try {
        await host.sendMail(user.email, 'Your Newria security code: ' + code, 'Use ' + code + ' to ' + WHY[b.purpose] + '. It works once, for 10 minutes. If this was not you, change your password now.',
          '<p>Use this code to ' + WHY[b.purpose] + ':</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px">' + code + '</p><p>It works once, for 10 minutes. If this was not you, change your password now.</p>');
      } catch (e) { console.error('Security code email failed:', e.message); return send(res, 500, { error: 'The code could not be emailed. Please try again later.' }); }
      return send(res, 200, { ok: true, to: user.email });
    }
    const safe = readSafe();
    if (b.action === 'safeStatus') return send(res, 200, { hasCode: !!safe.hash });
    if (b.action === 'safeSet') {
      if (!/^\S{6,40}$/.test(String(b.code || ''))) return send(res, 400, { error: 'Choose a safe code of at least 6 characters, with no spaces.' });
      if (!verify(user, 'safe', b.emailCode)) return send(res, 403, { error: 'That emailed code is wrong or has expired.' });
      const salt = crypto.randomBytes(16).toString('hex');
      writeSafe({ salt, hash: hashCode(b.code, salt), at: Date.now() });
      open.clear();
      control.logSafe(user.email, 'Set a new owner safe code');
      return send(res, 200, { ok: true });
    }
    const devices = () => host.adminSessions(req);
    if (b.action === 'safeOpen') {
      if (!safe.hash) return send(res, 400, { error: 'Choose a safe code first.' });
      if (limited('safe:' + uid, 5, 15 * 60e3)) return send(res, 429, { error: 'Too many tries. Please wait 15 minutes.' });
      if (hashCode(b.code || '', safe.salt) !== safe.hash) { control.logSafe(user.email, 'Wrong owner safe code entered'); return send(res, 403, { error: 'Wrong safe code.' }); }
      const token = crypto.randomBytes(24).toString('hex');
      open.set(token, { uid, until: Date.now() + 10 * 60e3 });
      control.logSafe(user.email, 'Opened the owner safe');
      return send(res, 200, { ok: true, token, log: control.audit(), devices: devices() });
    }
    if (b.action === 'safeRevoke') {
      const t = open.get(String(b.token || ''));
      if (!t || t.uid !== uid || t.until < Date.now()) return send(res, 403, { error: 'Please open the safe again.' });
      const gone = host.revoke(String(b.device || ''), req);
      if (!gone) return send(res, 404, { error: 'That device is already signed out, or it is this one.' });
      control.logSafe(user.email, 'Removed admin access from a device of ' + gone);
      return send(res, 200, { ok: true, devices: devices() });
    }
    return send(res, 400, { error: 'Unknown action.' });
  } catch (e) { console.error('secure:', e); return send(res, 500, { error: 'Something went wrong. Please try again.' }); }
}
module.exports = { handle, verify, inSafe };
