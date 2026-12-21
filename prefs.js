'use strict';
/**
 * A customer's small settings, kept with their account so they survive phone changes and browsers clearing saved data.
 *   GET  /api/prefs                          -> { catname, nolist, opened, plan, outfit, found }
 *   POST /api/prefs { catname?, nolist?, opened?, plan?, outfit?, found? }  -> { ok }
 * catname: the name they gave the Newria cat; nolist: their allergy guard list; opened: products they opened (name, date, months, low: marked almost finished) for My shelf;
 * plan: their skincare calendar ({ ex: [days], mask: [days] }, Monday = 0), their morning, night and makeup
 *       routines (am, pm, mu: lists of { b: brand, n: product name }) and whether they said yes to reminders (remind).
 * outfit: their Newria cat outfit ({ pick, auto, got: outfits collected }); found: the hidden limited stickers they found.
 * badgesPublic: false if they chose to hide their badges from other customers (shown by default); diary3: their skin diary has 3 photos (Glow tracker badge).
 * Skin diary photos are NOT stored here: they stay on the customer's own device.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'prefs.json');
const read = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { return { users: {} }; } };
const write = d => { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(d)); fs.renameSync(FILE + '.tmp', FILE); };
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const str = (v, n) => String(v == null ? '' : v).replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, n);

const days = v => [...new Set((Array.isArray(v) ? v : []).map(Number).filter(n => Number.isInteger(n) && n >= 0 && n <= 6))].slice(0, 3);

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 30000) { reject(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

module.exports = async function prefs(req, res, user) {
  if (!user) return send(res, 401, { error: 'Please log in.' });
  const id = String(user.id), d = read(); d.users = d.users || {};
  if (req.method === 'GET') { const p = d.users[id] || {}; return send(res, 200, { catname: p.catname || '', nolist: p.nolist || [], opened: p.opened || [], plan: p.plan || null, outfit: p.outfit || null, found: p.found || [], badgesPublic: p.badgesPublic !== false }); }
  if (req.method !== 'POST') return send(res, 405, { error: 'GET or POST only' });
  let b; try { b = await readBody(req); } catch (e) { return send(res, 400, { error: 'Bad request' }); }
  const p = d.users[id] = d.users[id] || {};
  if ('catname' in b) p.catname = str(b.catname, 20);
  if ('nolist' in b) p.nolist = (Array.isArray(b.nolist) ? b.nolist : []).map(x => str(x, 40)).filter(Boolean).slice(0, 30);
  if ('opened' in b) p.opened = (Array.isArray(b.opened) ? b.opened : []).slice(0, 30).map(x => ({ name: str(x && x.name, 160), at: Math.max(0, Number(x && x.at) || 0), months: Math.max(1, Math.min(60, Math.round(Number(x && x.months) || 12))), low: x && x.low === true ? true : undefined })).filter(x => x.name && x.at);
  if ('plan' in b) {
    const q = b.plan && typeof b.plan === 'object' ? b.plan : {};
    const items = v => Array.isArray(v) ? v.slice(0, 25).map(x => ({ b: str(x && x.b, 60), n: str(x && x.n, 160) })).filter(x => x.n) : null;
    p.plan = { ex: days(q.ex), mask: days(q.mask).filter(n => !days(q.ex).includes(n)), am: items(q.am), pm: items(q.pm), mu: items(q.mu), remind: q.remind === true ? true : q.remind === false ? false : null };
  }
  if ('outfit' in b) {
    const o = b.outfit && typeof b.outfit === 'object' ? b.outfit : {};
    const key = v => { const k = String(v == null ? '' : v).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 20); return k || null; };
    p.outfit = { pick: key(o.pick), auto: o.auto !== false, got: [...new Set((Array.isArray(o.got) ? o.got : []).map(key).filter(Boolean))].slice(0, 30) };
  }
  if ('found' in b) p.found = [...new Set((Array.isArray(b.found) ? b.found : []).map(x => String(x || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30)).filter(Boolean))].slice(0, 200);
  if ('badgesPublic' in b) p.badgesPublic = b.badgesPublic !== false;
  if ('diary3' in b) p.diary3 = b.diary3 === true;
  p.at = Date.now();
  try { write(d); } catch (e) { return send(res, 500, { error: 'Could not save.' }); }
  send(res, 200, { ok: true });
};
module.exports.readUser = id => (read().users || {})[String(id)] || {};   /* used by badges.js */
