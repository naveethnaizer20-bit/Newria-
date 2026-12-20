'use strict';
/**
 * Newria stock levels, "notify me" waitlist and best sellers.
 *   GET  /api/stock                                  -> { stock: { <key>: qty }, sold: { <key>: qty sold } }   (untracked products are not listed)
 *   POST /api/stock { action: 'notify', key, contact }      anyone: join the waitlist for an out-of-stock product (nothing is sent automatically)
 *   POST /api/stock { action: 'set', key, qty }             admins: set the stock (qty empty or null = stop tracking this product)
 *   POST /api/stock { action: 'waitlist' }                  admins: everyone waiting, per product
 *   POST /api/stock { action: 'clearwait', key }            admins: empty one product's waitlist
 * <key> = brand + product name, lower case, letters and numbers only (same key as reviews).
 * Saved in DATA_DIR/stock.json. Orders take stock automatically (see orders.js); cancelling an order puts it back.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'stock.json');
const ADMINS = (process.env.ADMIN_EMAILS || process.env.NOTIFY_EMAIL || 'newria.lk@gmail.com').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
const isAdmin = u => !!u && ADMINS.includes(String(u.email || '').toLowerCase());
const norm = s => String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, '');
const itemKey = i => norm(String(i.brand || '') + String(i.name || '').split(' · ')[0]);

function read() {
  try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); return { stock: d.stock || {}, wait: d.wait || {} }; }
  catch (e) { return { stock: {}, wait: {} }; }
}
function write(d) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(d));
  fs.renameSync(FILE + '.tmp', FILE);
}
const send = (res, code, body, extra) => { res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extra)); res.end(JSON.stringify(body)); };

/* called by orders.js: sign -1 takes stock for a new order, +1 puts it back for a cancelled one */
function adjust(items, sign) {
  const d = read(); let changed = false;
  (items || []).forEach(i => {
    const k = itemKey(i);
    if (typeof d.stock[k] === 'number') { d.stock[k] = Math.max(0, d.stock[k] + sign * (Number(i.qty) || 1)); changed = true; }
  });
  if (changed) write(d);
}

function sold() {
  const out = {};
  try {
    require('./orders').read().orders.forEach(o => { if (o.status !== 'cancelled') (o.items || []).forEach(i => { const k = itemKey(i); out[k] = (out[k] || 0) + (Number(i.qty) || 1); }); });
  } catch (e) {}
  return out;
}

const hits = new Map();
function limited(key, max, ms) {
  const now = Date.now(), a = (hits.get(key) || []).filter(t => now - t < ms);
  a.push(now); hits.set(key, a); if (hits.size > 20000) hits.clear();
  return a.length > max;
}

async function handleStock(req, res, user) {
  try {
    if (req.method === 'GET') return send(res, 200, { stock: read().stock, sold: sold() }, { 'Cache-Control': 'public, max-age=30' });
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
    let body;
    try {
      let raw = '';
      for await (const chunk of req) { raw += chunk; if (raw.length > 20000) return send(res, 413, { error: 'Too large.' }); }
      body = JSON.parse(raw || '{}');
    } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }
    const key = norm(body.key).slice(0, 160);

    if (body.action === 'notify') {
      const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '?';
      if (limited('sn:' + ip, 20, 3600e3)) return send(res, 429, { error: 'Too many requests. Please try again later.' });
      const contact = String(body.contact || (user && user.email) || '').trim().slice(0, 120);
      if (!key || contact.length < 6) return send(res, 400, { error: 'Please enter your email or phone number.' });
      const d = read(), list = d.wait[key] = d.wait[key] || [];
      if (!list.some(w => w.contact.toLowerCase() === contact.toLowerCase())) list.push({ contact, name: user ? String(user.name || '') : '', at: Date.now(), product: String(body.product || '').slice(0, 160) });
      d.wait[key] = list.slice(-500);
      write(d);
      return send(res, 200, { ok: true });
    }

    if (!isAdmin(user)) return send(res, 403, { error: 'Admins only.' });

    if (body.action === 'set') {
      if (!key) return send(res, 400, { error: 'Unknown product.' });
      const d = read(), q = body.qty === '' || body.qty === null || body.qty === undefined ? null : Math.round(Number(body.qty));
      if (q === null) delete d.stock[key];
      else if (!Number.isFinite(q) || q < 0 || q > 100000) return send(res, 400, { error: 'Enter a number from 0 upwards, or leave it empty.' });
      else d.stock[key] = q;
      write(d);
      return send(res, 200, { ok: true, qty: q });
    }
    if (body.action === 'waitlist') return send(res, 200, { wait: read().wait });
    if (body.action === 'clearwait') { const d = read(); delete d.wait[key]; write(d); return send(res, 200, { ok: true }); }
    return send(res, 400, { error: 'Unknown action.' });
  } catch (e) {
    console.error('stock error:', e);
    return send(res, 500, { error: 'Something went wrong. Please try again.' });
  }
}
module.exports = handleStock;
module.exports.adjust = adjust;
module.exports.itemKey = itemKey;
