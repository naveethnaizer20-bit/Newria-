'use strict';
/**
 * Newria orders: saves every order so customers can track it.   POST /api/orders
 *   { action: 'create', order }                 anyone (guests too)      -> { ok, no }
 *   { action: 'mine' }                          logged-in customers      -> { orders: [...] }
 *   { action: 'track', no, contact }            anyone: order number + the phone or email used at checkout -> { order }
 *   { action: 'list', status? }                 admins only              -> { orders: [...] } (with customer details)
 *   { action: 'status', no, status, note? }     admins only              -> { ok, order }
 *   { action: 'points' }                        logged-in customers      -> { points, log }
 * Loyalty points: Rs 100 spent = 1 point (on items after discounts, not delivery), added when the order is marked delivered.
 * 1 point = Rs 1 off at checkout. Points used on an order come back if it is cancelled. Saved in DATA_DIR/loyalty.json.
 * Statuses: placed > confirmed > packed > shipped > delivered (or cancelled).
 * Orders are saved in DATA_DIR/orders.json (keep DATA_DIR on a persistent disk so they survive redeploys).
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'orders.json');
const ADMINS = (process.env.ADMIN_EMAILS || process.env.NOTIFY_EMAIL || 'newria.lk@gmail.com').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
const isAdmin = u => !!u && ADMINS.includes(String(u.email || '').toLowerCase());
const STATUSES = ['placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
const MAX_ORDERS = 5000;
const LOYALTY_FILE = path.join(DATA_DIR, 'loyalty.json');
const POINT_EVERY = 100;            /* Rs spent for 1 point */

function readPts() { try { const d = JSON.parse(fs.readFileSync(LOYALTY_FILE, 'utf8')); return { users: d.users || {} }; } catch (e) { return { users: {} }; } }
function writePts(d) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(LOYALTY_FILE + '.tmp', JSON.stringify(d)); fs.renameSync(LOYALTY_FILE + '.tmp', LOYALTY_FILE); }
function addPoints(uid, delta, why, no) {
  if (!uid || !delta) return 0;
  const d = readPts(), u = d.users[uid] = d.users[uid] || { points: 0, log: [] };
  const real = delta < 0 ? -Math.min(u.points, -delta) : delta;
  u.points += real;
  u.log = u.log.concat({ d: real, why, no, at: Date.now() }).slice(-60);
  writePts(d);
  return real;
}
function stock() { try { return require('./stock'); } catch (e) { return null; } }

function read() {
  try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); return { orders: Array.isArray(d.orders) ? d.orders : [] }; }
  catch (e) { return { orders: [] }; }
}
function write(d) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(d));
  fs.renameSync(FILE + '.tmp', FILE);
}
const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const num = v => { const x = Math.round(Number(v)); return Number.isFinite(x) && x >= 0 && x < 1e8 ? x : 0; };
const digits = v => String(v || '').replace(/\D/g, '').slice(-9);          /* last 9 digits: 077 123 4567 = +94 77 123 4567 */

/* small rate limit per visitor */
const hits = new Map();
function limited(key, max, ms) {
  const now = Date.now(), a = (hits.get(key) || []).filter(t => now - t < ms);
  a.push(now); hits.set(key, a);
  if (hits.size > 20000) hits.clear();
  return a.length > max;
}

function view(o, full) {
  const v = {
    no: o.no, at: o.at, status: o.status, history: o.history || [], note: o.note || '',
    items: (o.items || []).map(i => ({ id: i.id, name: i.name, brand: i.brand, price: i.price, qty: i.qty, img: i.img || '' })),
    subtotal: o.subtotal, discount: o.discount, delivery: o.delivery, total: o.total, method: o.method, points: o.points || 0, earned: o.earned || 0,
    pointsNote: full ? (o.pointsNote || '') : '',
    shipping: full ? o.shipping : { name: String((o.shipping || {}).name || '').split(' ')[0], city: (o.shipping || {}).city || '', district: (o.shipping || {}).district || '' }
  };
  return v;
}

module.exports = async function handleOrders(req, res, user) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '?';
  let body;
  try {
    let raw = '';
    for await (const chunk of req) { raw += chunk; if (raw.length > 300000) return send(res, 413, { error: 'Order is too large.' }); }
    body = JSON.parse(raw || '{}');
  } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }

  try {
    const action = body.action;

    if (action === 'create') {
      if (limited('oc:' + ip, 30, 3600e3)) return send(res, 429, { error: 'Too many orders. Please try again later.' });
      const o = body.order || {};
      const no = str(o.no, 20);
      if (!/^#NW\d{6}[A-Z0-9]{5}$/.test(no)) return send(res, 400, { error: 'Invalid order number.' });
      const items = (Array.isArray(o.items) ? o.items : []).slice(0, 60).map(i => ({
        id: str(i.id, 80), name: str(i.name, 160), brand: str(i.brand, 60), price: num(i.price), qty: Math.max(1, Math.min(99, num(i.qty) || 1)),
        img: /^data:/.test(String(i.img || '')) ? '' : str(i.img, 300)
      })).filter(i => i.name);
      if (!items.length) return send(res, 400, { error: 'The order has no items.' });
      const s = o.shipping || {};
      const d = read();
      if (d.orders.some(x => x.no === no)) return send(res, 409, { error: 'This order was already saved.' });
      const now = Date.now();
      /* points used at checkout: only for signed-in customers, never more than they have or than the items cost */
      let pointsUsed = 0;
      const want = Math.min(num(o.points), num(o.subtotal));
      if (want && user) pointsUsed = -addPoints(String(user.id), -want, 'used', no);
      const st = stock(); if (st) st.adjust(items, -1);
      d.orders.push({
        no, at: now, userId: user ? String(user.id) : '', email: str(s.email || (user && user.email), 200).toLowerCase(), phone: digits(s.phone),
        items, subtotal: num(o.subtotal), discount: num(o.discount), delivery: num(o.delivery), total: num(o.total), method: str(o.method, 20),
        shipping: { name: str(s.name, 100), phone: str(s.phone, 30), email: str(s.email, 200), address1: str(s.address1, 200), address2: str(s.address2, 200), city: str(s.city, 80), district: str(s.district, 60), postal: str(s.postal, 12), notes: str(s.notes, 400) },
        status: 'placed', history: [{ s: 'placed', at: now }], note: '', points: pointsUsed,
        pointsNote: want && pointsUsed < want ? 'Customer asked to use ' + want + ' points but had ' + pointsUsed + '.' : ''
      });
      if (d.orders.length > MAX_ORDERS) d.orders = d.orders.slice(-MAX_ORDERS);
      write(d);
      return send(res, 200, { ok: true, no });
    }

    if (action === 'track') {
      if (limited('ot:' + ip, 30, 15 * 60e3)) return send(res, 429, { error: 'Too many tries. Please wait a few minutes.' });
      let no = str(body.no, 20).toUpperCase().replace(/\s/g, ''); if (no && no[0] !== '#') no = '#' + no;
      const c = str(body.contact, 200).toLowerCase();
      if (!no || !c) return send(res, 400, { error: 'Enter your order number and the phone number or email you used.' });
      const o = read().orders.find(x => x.no === no);
      const ok = o && ((c.includes('@') && o.email === c) || (!c.includes('@') && digits(c).length >= 9 && o.phone === digits(c)));
      if (!ok) return send(res, 404, { error: 'We could not find that order. Check the order number and the phone number or email you used at checkout.' });
      return send(res, 200, { order: view(o, false) });
    }

    if (!user) return send(res, 401, { error: 'Please log in first.' });

    if (action === 'points') {
      const u = readPts().users[String(user.id)] || { points: 0, log: [] };
      return send(res, 200, { points: u.points, log: u.log.slice().reverse().slice(0, 20), every: POINT_EVERY });
    }

    if (action === 'mine') {
      const em = String(user.email || '').toLowerCase();
      const list = read().orders.filter(o => o.userId === String(user.id) || (em && o.email === em)).sort((a, b) => b.at - a.at).slice(0, 100);
      return send(res, 200, { orders: list.map(o => view(o, true)) });
    }

    if (!isAdmin(user)) return send(res, 403, { error: 'Admins only.' });

    if (action === 'list') {
      const st = STATUSES.includes(body.status) ? body.status : '';
      const list = read().orders.filter(o => !st || o.status === st).sort((a, b) => b.at - a.at).slice(0, 300);
      return send(res, 200, { orders: list.map(o => view(o, true)) });
    }

    if (action === 'status') {
      const st = String(body.status || '');
      if (!STATUSES.includes(st)) return send(res, 400, { error: 'Unknown status.' });
      const d = read(), o = d.orders.find(x => x.no === str(body.no, 20));
      if (!o) return send(res, 404, { error: 'Order not found.' });
      if (o.status !== st) {
        const was = o.status;
        o.status = st; o.history = (o.history || []).concat({ s: st, at: Date.now() });
        const stk = stock();
        if (st === 'cancelled' && was !== 'cancelled') {
          if (stk) stk.adjust(o.items, +1);
          if (o.userId && o.points) addPoints(o.userId, o.points, 'returned', o.no);
          if (o.userId && o.earned) { addPoints(o.userId, -o.earned, 'reversed', o.no); o.earned = 0; }
        } else if (was === 'cancelled' && st !== 'cancelled') {
          if (stk) stk.adjust(o.items, -1);
          if (o.userId && o.points) o.points = -addPoints(o.userId, -o.points, 'used', o.no);
        }
        if (st === 'delivered' && o.userId && !o.earned) o.earned = addPoints(o.userId, Math.floor(Math.max(0, num(o.subtotal) - num(o.discount) - num(o.points)) / POINT_EVERY), 'earned', o.no);
      }
      if (body.note !== undefined) o.note = str(body.note, 300);
      write(d);
      return send(res, 200, { ok: true, order: view(o, true) });
    }

    return send(res, 400, { error: 'Unknown action.' });
  } catch (e) {
    console.error('orders error:', e);
    return send(res, 500, { error: 'Something went wrong. Please try again.' });
  }
};
module.exports.read = read;
