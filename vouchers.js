'use strict';
/**
 * Newria gift vouchers.
 *
 * Buying: a signed-in customer buys a voucher (orders.js, action 'voucherBuy'). It is saved as an order paid by bank
 * transfer, and the voucher is created switched off ("pending"). It only switches on when the Newria team marks that
 * order as paid. Nothing is switched on automatically.
 *
 * Using: at checkout the code takes money off the amount to pay. The server checks the code and takes the amount off the
 * voucher balance in the same step that saves the order, so the same balance can never be spent twice. If that order is
 * cancelled, the amount goes back onto the voucher.
 *
 * Safety:
 *  - codes are 12 random characters (crypto) from 31 letters and numbers: NWR-XXXX-XXXX-XXXX, impossible to guess;
 *  - checking codes is limited to 30 tries an hour for each internet address (many phones can share one address) (see /api/vouchers);
 *  - a voucher cannot be used to buy another voucher, and vouchers are only sold for bank transfer;
 *  - if the team removes the "paid" mark, an unused voucher switches off again and a used one is paused;
 *  - cancelling the voucher order cancels whatever is left on it; the owner can also cancel a voucher by hand;
 *  - each voucher lasts one year from the day it is switched on.
 * Saved in DATA_DIR/vouchers.json.
 *
 *   POST /api/vouchers { action: 'check', code }        anyone: is this code usable, and how much is left
 *   POST /api/vouchers { action: 'list' }               owner: every voucher
 *   POST /api/vouchers { action: 'void', id }           owner: cancel what is left on a voucher
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'vouchers.json');
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';   /* no 0, O, 1, I or L, so codes are easy to read and type */
const MIN = 1000, MAX = 50000, STEP = 500, YEAR = 365 * 864e5;

function read() { try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); return { list: Array.isArray(d.list) ? d.list : [] }; } catch (e) { return { list: [] }; } }
function write(d) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(d)); fs.renameSync(FILE + '.tmp', FILE); }

const norm = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const pretty = c => c.slice(0, 3) + '-' + c.slice(3, 7) + '-' + c.slice(7, 11) + '-' + c.slice(11, 15);
const masked = c => 'NWR-••••-••••-' + c.slice(11, 15);
function newCode(list) {
  for (;;) {
    let c = 'NWR';
    for (let i = 0; i < 12; i++) c += ABC[crypto.randomInt(ABC.length)];
    if (!list.some(v => v.code === c)) return c;
  }
}
const okAmount = a => Number.isInteger(a) && a >= MIN && a <= MAX && a % STEP === 0;
const txt = (v, n) => String(v == null ? '' : v).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

/* a new voucher for a voucher order, switched off until the order is marked paid */
function create(order, amount, info) {
  const d = read();
  const v = {
    id: crypto.randomUUID(), code: newCode(d.list), amount, balance: amount, state: 'pending', order, userId: String(info.userId || ''),
    to: txt(info.to, 60), from: txt(info.from, 60), message: txt(info.message, 200), at: Date.now(), activeAt: 0, expires: 0, uses: []
  };
  d.list.push(v); write(d);
  return v;
}
function forOrder(no) { return read().list.find(v => v.order === no) || null; }

/* the voucher order was marked paid / the mark was removed / it was cancelled */
function paid(no, by) {
  const d = read(), v = d.list.find(x => x.order === no); if (!v) return null;
  if (v.state === 'pending' || v.state === 'paused') {
    if (!v.activeAt) { v.activeAt = Date.now(); v.expires = Date.now() + YEAR; }
    v.state = 'active'; v.log = (v.log || []).concat({ at: Date.now(), what: 'switched on (payment confirmed)', by: by || '' }).slice(-30);
    write(d);
  }
  return v;
}
function unpaid(no, by) {
  const d = read(), v = d.list.find(x => x.order === no); if (!v || v.state !== 'active') return v || null;
  const used = v.uses.some(u => !u.back);
  v.state = used ? 'paused' : 'pending';
  v.log = (v.log || []).concat({ at: Date.now(), what: used ? 'paused (payment mark removed after it was used)' : 'switched off (payment mark removed)', by: by || '' }).slice(-30);
  write(d);
  return v;
}
function cancelled(no, by) {
  const d = read(), v = d.list.find(x => x.order === no); if (!v || v.state === 'void') return v || null;
  v.state = 'void'; v.log = (v.log || []).concat({ at: Date.now(), what: 'cancelled with its order (LKR ' + v.balance + ' left)', by: by || '' }).slice(-30);
  write(d);
  return v;
}

/* can this code pay for something right now? */
function usable(v) {
  if (!v) return 'That gift voucher code is not valid. Please check it and try again.';
  if (v.state === 'pending') return 'This gift voucher is not active yet. It switches on once Newria confirms the payment for it.';
  if (v.state === 'paused') return 'This gift voucher is on hold. Please contact Newria.';
  if (v.state === 'void') return 'This gift voucher has been cancelled.';
  if (v.expires && Date.now() > v.expires) return 'This gift voucher has expired.';
  if (!(v.balance > 0)) return 'This gift voucher has been fully used.';
  return '';
}
function check(code) {
  const c = norm(code); if (!/^NWR[A-Z0-9]{12}$/.test(c)) return { error: 'That gift voucher code is not valid. Please check it and try again.' };
  const v = read().list.find(x => x.code === c), why = usable(v);
  if (why) return { error: why };
  return { ok: true, balance: v.balance, expires: v.expires, code: pretty(c) };
}
/* take up to `amount` off the voucher for order `no`. Runs in the same step as saving the order (no waiting in between). */
function use(code, amount, no) {
  const c = norm(code), d = read(), v = d.list.find(x => x.code === c), why = usable(v);
  if (why) return { error: why };
  const take = Math.max(0, Math.min(v.balance, Math.floor(amount)));
  if (!take) return { error: 'There is nothing to pay with this gift voucher.' };
  v.balance -= take;
  v.uses.push({ no, amount: take, at: Date.now() });
  write(d);
  return { ok: true, id: v.id, used: take, left: v.balance, masked: masked(c) };
}
/* the order that used a voucher was cancelled: put the money back */
function giveBack(no) {
  const d = read(); let n = 0;
  d.list.forEach(v => v.uses.forEach(u => { if (u.no === no && !u.back) { u.back = Date.now(); v.balance += u.amount; n += u.amount; } }));
  if (n) write(d);
  return n;
}
/* a cancelled order was opened again: take the money again if it is still there */
function takeAgain(no) {
  const d = read(); let short = 0;
  d.list.forEach(v => v.uses.forEach(u => {
    if (u.no !== no || !u.back) return;
    if (!usable(v) && v.balance >= u.amount) { v.balance -= u.amount; delete u.back; } else short += u.amount;
  }));
  write(d);
  return short;
}

/* what the buyer sees in My orders (the full code only once it is switched on) */
function buyerView(v) {
  if (!v) return null;
  const on = v.state === 'active' || v.state === 'paused';
  return { state: v.state, amount: v.amount, balance: v.balance, expires: v.expires, to: v.to, from: v.from, message: v.message, code: on ? pretty(v.code) : '' };
}
function adminView(v) { return Object.assign(buyerView(v), { id: v.id, order: v.order, at: v.at, activeAt: v.activeAt, code: pretty(v.code), uses: v.uses, log: v.log || [] }); }

/* ---------- /api/vouchers ---------- */
const hits = new Map();
function limited(key, max, ms) {
  const now = Date.now(), h = (hits.get(key) || []).filter(t => now - t < ms);
  h.push(now); hits.set(key, h);
  if (hits.size > 20000) hits.clear();
  return h.length > max;
}
function send(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }
async function handle(req, res, user) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  let body = {};
  try { let raw = ''; for await (const ch of req) { raw += ch; if (raw.length > 5000) return send(res, 413, { error: 'Too large.' }); } body = JSON.parse(raw || '{}'); } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }
  const ip = require('./ip')(req);
  if (body.action === 'check') {
    if (limited('vc:' + ip, 30, 3600e3) || limited('vd:' + ip, 100, 864e5)) return send(res, 429, { error: 'Too many tries. Please wait an hour and try again.' });
    return send(res, 200, check(body.code));
  }
  const roles = require('./roles');
  if (!user || !roles.isOwner(user)) return send(res, 403, { error: 'Only the owner can see gift vouchers.' });
  if (body.action === 'list') return send(res, 200, { ok: true, list: read().list.slice().reverse().slice(0, 500).map(adminView) });
  if (body.action === 'void') {
    const d = read(), v = d.list.find(x => x.id === String(body.id || ''));
    if (!v) return send(res, 404, { error: 'Voucher not found.' });
    if (v.state !== 'void') { v.log = (v.log || []).concat({ at: Date.now(), what: 'cancelled by the owner (LKR ' + v.balance + ' left)', by: String(user.email || '') }).slice(-30); v.state = 'void'; write(d); }
    try { require('./control').log(user.email, 'Cancelled gift voucher ' + masked(v.code)); } catch (e) { /* log only */ }
    return send(res, 200, { ok: true, voucher: adminView(v) });
  }
  return send(res, 400, { error: 'Unknown action.' });
}

module.exports = { handle, create, forOrder, paid, unpaid, cancelled, check, use, giveBack, takeAgain, buyerView, adminView, okAmount, MIN, MAX, STEP, read };
