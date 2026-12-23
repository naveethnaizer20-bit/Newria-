'use strict';
/**
 * Invite links for the marketing challenges (badges.js).
 *   POST /api/refer { action: 'me' }                 signed in -> { code }
 *   POST /api/refer { action: 'visit', code, via }   anyone who opens a ?ref=CODE link
 * Nothing is earned by tapping share: a friend has to open the link.
 * A visit counts once per visitor address, and never from the inviter's own. The visit sets a 30 day cookie; an account
 * created with it counts as a friend who joined. Addresses are kept only as short hashes. Saved in DATA_DIR/refer.json.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'refer.json');
const read = () => { try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); return { users: d.users || {} }; } catch (e) { return { users: {} }; } };
const write = d => { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(d)); fs.renameSync(FILE + '.tmp', FILE); };
const send = (res, code, obj, headers) => { res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, headers)); res.end(JSON.stringify(obj)); };
const addr = req => require('./ip')(req);
const hash = v => crypto.createHash('sha256').update('newria-ref:' + v).digest('hex').slice(0, 16);
const blank = () => ({ code: crypto.randomBytes(4).toString('hex').toUpperCase(), own: [], visits: [], joins: [], via: {} });
const VIA = ['wa', 'ig', 'tt', 'fb', 'story'];

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 2000) { reject(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
const byCode = (d, code) => Object.keys(d.users).find(id => d.users[id].code === code);

module.exports = async function refer(req, res, user) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  let b; try { b = await readBody(req); } catch (e) { return send(res, 400, { error: 'Bad request' }); }
  const d = read(), ip = hash(addr(req));
  try {
    if (b.action === 'visit') {
      const code = String(b.code || '').toUpperCase(), id = byCode(d, code);
      if (!id || (user && String(user.id) === id)) return send(res, 200, { ok: true });
      const u = d.users[id];
      if (u.own.includes(ip)) return send(res, 200, { ok: true });
      /* each friend counts once, for the app the link they first opened was shared on */
      if (!u.visits.includes(ip) && u.visits.length < 500) { u.visits.push(ip); if (VIA.includes(b.via)) { u.via = u.via || {}; u.via[b.via] = u.via[b.via] || Date.now(); } write(d); }
      return send(res, 200, { ok: true }, user ? {} : { 'Set-Cookie': 'nwref=' + code + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000' });
    }
    if (!user) return send(res, 401, { error: 'Please log in.' });
    const id = String(user.id), fresh = !d.users[id], u = d.users[id] = d.users[id] || blank();
    let changed = fresh;
    if (!u.own.includes(ip)) { u.own = u.own.concat(ip).slice(-20); changed = true; }
    if (b.action !== 'me') return send(res, 400, { error: 'Unknown action.' });
    if (changed) write(d);
    send(res, 200, { code: u.code });
  } catch (e) { console.error('refer:', e.message); send(res, 500, { error: 'Could not save.' }); }
};

/* called by server.js when an account is created */
module.exports.joined = function (code, newId, ip) {
  try {
    const d = read(), id = byCode(d, String(code || '').toUpperCase()); if (!id) return;
    const u = d.users[id];
    if (u.own.includes(hash(ip)) || u.joins.includes(String(newId))) return;
    u.joins.push(String(newId)); write(d);
  } catch (e) { console.error('refer join:', e.message); }
};

/* used by badges.js; orders = the saved orders */
module.exports.stats = function (uid, orders) {
  const u = read().users[String(uid)] || blank();
  return { visits: u.visits.length, joins: u.joins.length,
    friendOrders: u.joins.filter(j => (orders || []).some(o => o.userId === j && o.status === 'delivered' && !o.test)).length,
    openWa: (u.via || {}).wa ? 1 : 0, openIg: (u.via || {}).ig ? 1 : 0, openTt: (u.via || {}).tt ? 1 : 0, openFb: (u.via || {}).fb ? 1 : 0, openStory: (u.via || {}).story ? 1 : 0 };
};
