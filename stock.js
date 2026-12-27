'use strict';
/**
 * Newria stock levels, "notify me" waitlist and best sellers.
 *   GET  /api/stock                                  -> { stock: { <key>: qty }, sold: { <key>: qty sold } }   (untracked products are not listed)
 *   POST /api/stock { action: 'notify', key, contact }      anyone: join the waitlist for an out-of-stock product (nothing is sent automatically)
 *   POST /api/stock { action: 'set', key, qty }             admins: set the stock (qty empty or null = stop tracking this product)
 *   POST /api/stock { action: 'waitlist' }                  admins: everyone waiting, per product
 *   POST /api/stock { action: 'clearwait', key }            admins: empty one product's waitlist
 *   POST /api/stock { action: 'hold', who, items }  anyone at checkout: keeps the items for this customer for 10 minutes (see holds below)
 * <key> = brand + product name, lower case, letters and numbers only (same key as reviews).
 * Saved in DATA_DIR/stock.json. Orders take stock automatically (see orders.js); cancelling an order puts it back.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'stock.json');
const PRICES = path.join(DATA_DIR, 'prices.json');   /* prices the owner set in the Admin dashboard: { "cart line id": rupees } */
function prices() { try { return JSON.parse(fs.readFileSync(PRICES, 'utf8')).prices || {}; } catch (e) { return {}; } }
const roles = require('./roles');
const mail = require('./mail');
const control = require('./control');
const isAdmin = roles.isAdmin;   /* owner or staff (see roles.js) */
const norm = s => String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, '');
const products = require('./products');
const itemKey = i => products.alias(norm(String(i.brand || '') + String(i.name || '').split(' · ')[0]));   /* a renamed product keeps its stock */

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

/* Emails the people waiting for a product that can be bought again, then takes them off the list.
   option: '' for the whole product, or the key of one size / shade. Phone numbers stay on the list for the shop to contact. */
async function release(product, option, preorder) {
  const waiting = (read().wait[product] || []).filter(w => (w.option || '') === option && mail.isEmail(w.contact));
  const done = [];
  for (const w of waiting) {
    const name = mail.clean(w.product, 160) || 'The product you asked about';
    if (await mail.send(w.contact, (preorder ? 'You can pre order it now: ' : 'Back in stock: ') + name, ['Hi,', name + (preorder ? ' can now be pre ordered.' : ' is back in stock.'), 'You asked us to tell you. Visit our website to order it.'])) done.push(w);
  }
  if (done.length) {
    const d = read();
    d.wait[product] = (d.wait[product] || []).filter(w => !done.some(x => x.contact === w.contact && x.at === w.at));
    if (!d.wait[product].length) delete d.wait[product];
    write(d);
  }
  return done.length;
}
const blocked = (s, k) => s['avw' + k] === 0 || (s['avw' + k] !== 2 && s[k] === 0);

/* called by orders.js: sign -1 takes stock for a new order, +1 puts it back for a cancelled one */
function adjust(items, sign) {
  const d = read(); let changed = false;
  const back = [];
  (items || []).forEach(i => {
    const k = itemKey(i);
    if (sign > 0 && d.stock[k] === 0 && d.stock['avw' + k] !== 0) back.push(k);
    if (typeof d.stock[k] === 'number') { d.stock[k] = Math.max(0, d.stock[k] + sign * (Number(i.qty) || 1)); changed = true; }
  });
  if (changed) write(d);
  back.forEach(k => release(k, '', false).catch(e => console.error('back in stock:', e.message)));
}

/* the first item the admin has marked out of stock, or ''. A pre order product can be ordered with no stock. */
function unavailable(items) {
  const s = read().stock;
  const hit = (items || []).find(i => { const k = itemKey(i), mark = s['avw' + k]; return mark === 0 || (mark !== 2 && s[k] === 0); });
  return hit ? hit.name : '';
}

/* Holds: while a customer is checking out, the items in their cart are kept for them for 10 minutes,
   so two people cannot both pay for the last one. Kept in memory only (a restart simply clears them).
   A hold only matters when other customers' holds use up the stock that is left; with no holds nothing changes. */
const HOLD_MS = 10 * 60e3;
const HOLD_MAX = 30 * 60e3;   /* one checkout can keep items for 30 minutes at most, then the hold stops even if it is renewed */
const PER_IP = 3;             /* at most 3 checkouts holding items from one internet address; a new one replaces the oldest */
const holds = new Map();   /* who -> { until, first, ip, items: { key: qty } } */
function sweep() { const now = Date.now(); for (const [w, h] of holds) if (h.until < now) holds.delete(w); }
function heldByOthers(k, who) { sweep(); let n = 0; for (const [w, h] of holds) if (w !== who) n += h.items[k] || 0; return n; }
const cleanWho = w => String(w || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 40);
/* the first item another customer is holding the last of, or '' */
function heldElsewhere(items, who) {
  const s = read().stock, want = {};
  (items || []).forEach(i => { const k = itemKey(i); want[k] = (want[k] || 0) + (Number(i.qty) || 1); });
  const hit = (items || []).find(i => {
    const k = itemKey(i), q = s[k];
    if (typeof q !== 'number' || q <= 0 || s['avw' + k] === 2) return false;
    const other = heldByOthers(k, cleanWho(who));
    return other > 0 && want[k] > q - other;
  });
  return hit ? hit.name : '';
}
function hold(who, items, ip) {
  who = cleanWho(who); if (who.length < 8) return '';
  sweep();
  const was = holds.get(who), first = was ? was.first : Date.now();
  if (Date.now() - first > HOLD_MAX) { holds.delete(who); return heldElsewhere(items, who); }   /* this checkout has kept its items long enough */
  if (!was && ip) {
    const mineIp = [...holds.entries()].filter(([w, h]) => h.ip === ip).sort((a, b) => a[1].first - b[1].first);
    while (mineIp.length >= PER_IP) holds.delete(mineIp.shift()[0]);
  }
  const taken = heldElsewhere(items, who);
  const mine = {};
  (items || []).slice(0, 60).forEach(i => { const k = itemKey(i); if (k) mine[k] = (mine[k] || 0) + Math.max(1, Math.min(50, Number(i.qty) || 1)); });
  if (taken) return taken;
  holds.set(who, { until: Math.min(Date.now() + HOLD_MS, first + HOLD_MAX), first, ip: ip || '', items: mine });
  if (holds.size > 5000) sweep();
  return '';
}
function letGo(who) { holds.delete(cleanWho(who)); }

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
    if (req.method === 'GET') return send(res, 200, { stock: products.mirror(read().stock), sold: products.mirror(sold()), prices: prices() }, { 'Cache-Control': 'no-cache' });
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
    let body;
    try {
      let raw = '';
      for await (const chunk of req) { raw += chunk; if (raw.length > 60000) return send(res, 413, { error: 'Too large.' }); }
      body = JSON.parse(raw || '{}');
    } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }
    let key = norm(body.key).slice(0, 160);
    if (!key.startsWith('mkav')) key = key.startsWith('avw') ? 'avw' + products.alias(key.slice(3)) : products.alias(key);

    if (body.action === 'notify') {
      const ip = require('./ip')(req);
      if (limited('sn:' + ip, 20, 3600e3)) return send(res, 429, { error: 'Too many requests. Please try again later.' });
      const contact = String(body.contact || (user && user.email) || '').trim().slice(0, 120);
      if (!key || contact.length < 6) return send(res, 400, { error: 'Please enter your email or phone number.' });
      const d = read(), list = d.wait[key] = d.wait[key] || [];
      const option = /^mkav[a-z0-9]+$/.test(String(body.option || '')) ? String(body.option) : '';
      if (!list.some(w => w.contact.toLowerCase() === contact.toLowerCase() && (w.option || '') === option)) list.push({ option, contact, name: user ? String(user.name || '') : '', at: Date.now(), product: String(body.product || '').slice(0, 160) });
      d.wait[key] = list.slice(-500);
      write(d);
      return send(res, 200, { ok: true });
    }

    if (body.action === 'hold') {
      const ip = require('./ip')(req);
      if (limited('sh:' + ip, 60, 3600e3)) return send(res, 429, { error: 'Too many requests. Please try again later.' });
      const items = (Array.isArray(body.items) ? body.items : []).slice(0, 60).map(i => ({ brand: String(i && i.brand || '').slice(0, 80), name: String(i && i.name || '').slice(0, 200), qty: Number(i && i.qty) || 1 }));
      if (body.release) { letGo(body.who); return send(res, 200, { ok: true }); }
      const taken = hold(body.who, items, ip);
      return send(res, 200, { ok: true, taken, minutes: HOLD_MS / 60e3 });
    }

    if (!isAdmin(user)) return send(res, 403, { error: 'Admins only.' });

    if (body.action === 'price') {   /* owner only: a number sets the price, null goes back to the listed price */
      if (!roles.isOwner(user)) return send(res, 403, { error: 'Only the owner can change prices.' });
      const list = Object.entries(body.changes && typeof body.changes === 'object' ? body.changes : {});
      if (!list.length || list.length > 400) return send(res, 400, { error: 'Nothing to save.' });
      const all = new Map(Object.entries(prices()));
      for (const [k, v] of list) {
        if (!k || k.length > 80 || k === '__proto__' || /[\u0000-\u001f<>]/.test(k)) return send(res, 400, { error: 'Unknown product.' });
        if (v === null) all.delete(k);
        else if (!Number.isInteger(v) || v < 1 || v > 10000000) return send(res, 400, { error: 'Type a whole number of rupees.' });
        else all.set(k, v);
      }
      const out = Object.fromEntries(all);
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(PRICES + '.tmp', JSON.stringify({ prices: out }));
      fs.renameSync(PRICES + '.tmp', PRICES);
      control.log(user.email, 'Price ' + list[0][0] + (list.length > 1 ? ' and ' + (list.length - 1) + ' more' : '') + ' set to ' + (list[0][1] === null ? 'the listed price' : 'LKR ' + list[0][1]));
      return send(res, 200, { ok: true, prices: out });
    }

    if (body.action === 'set') {
      if (!key) return send(res, 400, { error: 'Unknown product.' });
      const d = read(), q = body.qty === '' || body.qty === null || body.qty === undefined ? null : Math.round(Number(body.qty));
      const prev = d.stock[key];
      if (q === null) delete d.stock[key];
      else if (!Number.isFinite(q) || q < 0 || q > 100000) return send(res, 400, { error: 'Enter a number from 0 upwards or leave it empty.' });
      else d.stock[key] = q;
      write(d);
      control.log(user.email, 'Stock ' + key + ' set to ' + (q === null ? 'not tracked' : q));
      /* can it be bought again? "listed" means the website itself shows it as out of stock */
      let emailed = 0;
      const cleared = q === null && prev === 0 && !body.listed;
      if (key.startsWith('mkav')) {
        const product = products.alias(norm(body.of).slice(0, 160));
        if (product && (q === 1 || q === 2 || cleared) && !blocked(d.stock, product)) emailed = await release(product, key, q === 2);
      } else {
        const whole = key.startsWith('avw'), product = whole ? key.slice(3) : key;
        const positive = whole ? (q === 1 || q === 2) : (q > 0 && (!body.listed || d.stock['avw' + product] > 0));
        if ((positive || cleared) && !blocked(d.stock, product)) emailed = await release(product, '', d.stock['avw' + product] === 2);
      }
      return send(res, 200, { ok: true, qty: q, emailed });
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
module.exports.heldElsewhere = heldElsewhere;
module.exports.letGo = letGo;
module.exports.itemKey = itemKey;
module.exports.unavailable = unavailable;
module.exports.prices = prices;
