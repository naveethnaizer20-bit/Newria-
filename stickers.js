'use strict';
/**
 * Newria cat sticker sets. Each customer gets ONE set of 6 stickers, and new customers get the next set in turn,
 * so different customers get different stickers.
 *   POST /api/stickers { device }  -> { ok, set }
 * device: a random id kept on the customer's phone or computer. If the customer is logged in, the set is also kept with their account.
 * To add a new set later (for Avurudu, Vesak or Christmas), add it to SETS in index.html and raise SET_COUNT below.
 */
const fs = require('fs');
const path = require('path');

const SET_COUNT = 2;
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'stickers.json');
const read = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return { next: 0, devices: {}, users: {} }; } };
const write = d => { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(d)); fs.renameSync(FILE + '.tmp', FILE); };
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 2000) { reject(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

module.exports = async function stickers(req, res, user) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  let b; try { b = await readBody(req); } catch (e) { return send(res, 400, { error: 'Bad request' }); }
  const dev = String(b.device || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
  const uid = user ? String(user.id) : '';
  if (!dev && !uid) return send(res, 400, { error: 'Bad request' });
  const d = read(); d.devices = d.devices || {}; d.users = d.users || {}; d.next = d.next || 0;
  let set = uid && Number.isInteger(d.users[uid]) ? d.users[uid] : dev && Number.isInteger(d.devices[dev]) ? d.devices[dev] : null;
  if (set === null) { set = d.next % SET_COUNT; d.next = (d.next + 1) % 1000000; }
  if (dev) d.devices[dev] = set;
  if (uid) d.users[uid] = set;
  const keys = Object.keys(d.devices); if (keys.length > 60000) keys.slice(0, keys.length - 50000).forEach(k => { delete d.devices[k]; });
  try { write(d); } catch (e) { /* still answer */ }
  send(res, 200, { ok: true, set });
};
