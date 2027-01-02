'use strict';
/**
 * Newria orders: saves every order so customers can track it.   POST /api/orders
 *   { action: 'create', order }                 anyone (guests too)      -> { ok, no }
 *   { action: 'mine' }                          logged-in customers      -> { orders: [...] }
 *   { action: 'track', no, contact }            anyone: order number + the phone or email used at checkout -> { order }
 *   { action: 'list', status? }                 admins only              -> { orders: [...] } (with customer details)
 *   { action: 'status', no, status, note? }     admins only              -> { ok, order }
 *   { action: 'points' }                        logged-in customers      -> { points, log }
 *   Payment slips are read and checked by Newria AI in slips.js (POST /api/slips).
 *   { action: 'paid', no, paid, ref? }          admins only              -> { ok, order }   payment slip received (moves a placed order to confirmed)
 * Loyalty points: Rs 100 spent = 1 point (on items after discounts, not delivery), added when the order is marked delivered.
 * 1 point = Rs 1 off at checkout. Points used on an order come back if it is cancelled. Saved in DATA_DIR/loyalty.json.
 * Statuses: placed > confirmed > packed > shipped > delivered (or cancelled).
 * Orders are saved in DATA_DIR/orders.json (keep DATA_DIR on a persistent disk so they survive redeploys).
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'orders.json');
const roles = require('./roles');
const isAdmin = roles.isAdmin;   /* owner or staff (see roles.js) */
const STATUSES = ['placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
const MAX_ORDERS = 5000;
const LOYALTY_FILE = path.join(DATA_DIR, 'loyalty.json');
const POINT_EVERY = 100;            /* Rs spent for 1 point */
const MAX_POINTS_PER_ORDER = 200;   /* most points one order can use */

function readPts() { try { const d = JSON.parse(fs.readFileSync(LOYALTY_FILE, 'utf8')); return { users: d.users || {} }; } catch (e) { return { users: {} }; } }
function writePts(d) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(LOYALTY_FILE + '.tmp', JSON.stringify(d)); fs.renameSync(LOYALTY_FILE + '.tmp', LOYALTY_FILE); }
function addPoints(uid, delta, why, no, extra) {
  if (!uid || !delta) return 0;
  const d = readPts(), u = d.users[uid] = d.users[uid] || { points: 0, log: [] };
  const real = delta < 0 ? -Math.min(u.points, -delta) : delta;
  u.points += real;
  u.reached = Math.max(u.reached || 0, u.points, u.points - real);   /* highest balance: unlocks cat outfits */
  const e = { d: real, why, no, at: Date.now() };
  if (extra && extra.note) e.note = String(extra.note).slice(0, 120);   /* a points change made by the owner: the reason and who made it */
  if (extra && extra.by) e.by = String(extra.by).slice(0, 120);
  u.log = u.log.concat(e).slice(-200);
  writePts(d);
  return real;
}
/* Challenge points (badges.js): each challenge pays once per account. The record and the points are saved together. */
function awardChallenge(uid, key, points, name) {
  if (!uid || !(points > 0)) return 0;
  const d = readPts(), u = d.users[uid] = d.users[uid] || { points: 0, log: [] };
  u.challenges = u.challenges || {};
  if (u.challenges[key]) return 0;
  u.points += points;
  u.reached = Math.max(u.reached || 0, u.points);
  u.challenges[key] = { p: points, at: Date.now() };
  u.log = u.log.concat({ d: points, why: 'challenge', no: '', note: name, at: Date.now() }).slice(-200);
  writePts(d);
  notify.push(uid, { kind: 'challenge', title: 'Challenge completed', text: name + ': +' + points + ' points', go: 'account-profile' });
  return points;
}
const mail = require('./mail');
const notify = require('./notify');
const NOTE = { confirmed: 'Your order is confirmed', packed: 'Your order is packed', shipped: 'Your order is on the way', delivered: 'Your order was delivered', cancelled: 'Your order was cancelled' };
function tellCustomer(o, st) { if (o.userId && NOTE[st]) notify.push(o.userId, { kind: 'order', title: NOTE[st], text: 'Order ' + o.no + (st === 'shipped' && o.tracking ? '. ' + (o.courier ? o.courier + ' ' : '') + 'tracking number ' + o.tracking : '') + (st === 'cancelled' && o.note ? '. Reason: ' + o.note : ''), no: o.no, go: 'orders' }); }
const control = require('./control');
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

/* ---------- prices are worked out here, never taken on trust from the browser ----------
   They are read from the shop page (product cards, SIZE_OPTIONS and CHECKOUT_CONFIG), so you still edit prices in one place. */
const PAGE = fs.existsSync(path.join(__dirname, 'public', 'index.html')) ? path.join(__dirname, 'public', 'index.html') : path.join(__dirname, 'index.html');
const unescapeHtml = v => String(v).replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
let cache = null;
function catalog() {
  try {
    /* the shop's settings and sizes now live in the page's script files (public/js), the product cards in the page itself */
    const jsDir = path.join(path.dirname(PAGE), 'js');
    let scripts = []; try { scripts = fs.readdirSync(jsDir).filter(n => n.endsWith('.js')).sort().map(n => path.join(jsDir, n)); } catch (e) { /* not split */ }
    const added = require('./products').added();
    const at = [PAGE].concat(scripts).map(f => fs.statSync(f).mtimeMs).join() + '|' + Object.keys(added).join();
    if (cache && cache.at === at) return cache;
    const html = [PAGE].concat(scripts).map(f => fs.readFileSync(f, 'utf8')).join('\n');
    const c = { at, products: {}, sizes: {}, codes: {}, fees: null };
    const block = (html.match(/const SIZE_OPTIONS = \{([\s\S]*?)\n\s*\};/) || [])[1] || '';
    for (const m of block.matchAll(/'((?:\\'|[^'])+)':\s*\{\s*sizes:\s*\[([^\]]*)\](?:,\s*prices:\s*\{([^}]*)\})?/g)) {
      const prices = {};
      for (const p of String(m[3] || '').matchAll(/'([^']+)':\s*(\d+)/g)) prices[p[1]] = Number(p[2]);
      c.sizes[m[1].replace(/\\'/g, "'")] = { sizes: [...m[2].matchAll(/'([^']+)'/g)].map(x => x[1]), prices };
    }
    const starts = [...html.matchAll(/<div class="product-display-card[^"]*"([^>]*)>/g)];
    starts.forEach((m, i) => {
      const attr = n => unescapeHtml((m[1].match(new RegExp('data-' + n + '="([^"]*)"')) || [])[1] || '');
      const body = html.slice(m.index, i + 1 < starts.length ? starts[i + 1].index : m.index + 200000);
      const vol = (body.match(/<span>\s*Volume\s*<\/span>\s*<strong[^>]*>([^<]*)<\/strong>/) || [])[1];
      const id = attr('id'), price = Number(attr('price'));
      if (id && price > 0) c.products[id] = { price, vol: vol ? unescapeHtml(vol).trim() : '', key: (attr('brand') + '|' + attr('name')).toLowerCase(),
        name: attr('name'), brand: attr('brand'),
        sk: /class="[^"]*\bnw-sk\b/.test(m[0]), sizes: attr('sizes').split(' / ').filter(Boolean) };
    });
    /* skincare cards built only by js/nw-sk-data.js (no card in the page itself, for example Numbuzin): read from its list so they can be ordered */
    for (const m of html.matchAll(/var D = (\[\["(?:sk|nb)[\s\S]*?\]\])(?:;|, REUSE)/g)) {   /* also js/nw-cat-data.js (lip care) */
      let list = []; try { list = JSON.parse(m[1]); } catch (e) { continue; }
      for (const p of list) {
        if (!Array.isArray(p) || !/^(sk|nb|st|lp)/.test(p[0]) || c.products[p[0]] || !(Number(p[3]) > 0)) continue;
        const sizes = String(p[7] || '').split(' / ').filter(Boolean);
        c.products[p[0]] = { price: Number(p[3]), vol: sizes[0] || '', key: (p[2] + '|' + p[1]).toLowerCase(), name: p[1], brand: p[2], sk: !/^lp/.test(p[0]), sizes };
      }
    }
    /* products the owner added in the Admin dashboard */
    for (const [id, a] of Object.entries(added)) c.products[id] = { price: a.price, vol: a.vol || '', key: (a.brand + '|' + a.name).toLowerCase(), name: a.name, brand: a.brand, sk: false, sizes: a.vol ? [a.vol] : [] };
    /* skincare size buttons (js/nw-sk-after.js) and makeup sizes / shades (js/nw-mk-data.js) have their own prices */
    c.skin = {}; c.mk = {};
    c.list = {};
    try { c.list = JSON.parse((html.match(/var listPrices = (\{.*\});/) || [])[1] || '{}'); } catch (e) { console.error('fixed price list:', e.message); }
    try { c.skin = JSON.parse((html.match(/var skin = (\{[^}]*\});/) || [])[1] || '{}'); } catch (e) { console.error('skin size list:', e.message); }
    try { c.mk = JSON.parse((html.match(/window\.NW_MK\s*=\s*(\{[\s\S]*?\]\});/) || [])[1] || '{}'); } catch (e) { console.error('makeup price list:', e.message); }
    const codes = (html.match(/discountCodes:\s*\{([^}]*)\}/) || [])[1] || '';
    for (const m of codes.matchAll(/'([^']+)':\s*(\d+)/g)) c.codes[m[1].toUpperCase()] = Number(m[2]);
    const fees = html.match(/deliveryFees:\s*\{\s*colombo:\s*(\d+),\s*other:\s*(\d+)/);
    if (fees) c.fees = { colombo: Number(fees[1]), other: Number(fees[2]) };
    c.freeOver = Number((html.match(/freeDeliveryOver:\s*(\d+)/) || [])[1]) || 0;
    cache = c;
    return c;
  } catch (e) { console.error('price list error:', e.message); return null; }
}
/* does the line's name belong to the product it is priced as? */
function sameProduct(c, i) {
  const [pid, ...rest] = String(i.id).split('|').filter(x => x !== 'pre'), p = c.products[pid];
  const n = v => String(v || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, '');
  const parts = String(i.name).split(' · ');
  if (!p || !p.name) return !!p;
  const renamed = require('./products').names(pid).some(x => n(x) === n(parts[0]));   /* renamed in the dashboard */
  if ((n(parts[0]) !== n(p.name) && !renamed) || n(i.brand) !== n(p.brand)) return false;
  const vol = !c.mk[pid] && p.vol && rest[0];
  return !vol || parts.length < 2 || parts.includes(vol);
}
/* the real price of one cart line (id looks like "sk3|100ml|shade"), or 0 if it cannot be found */
/* the price a customer pays today: an offer saved in Admin > Website extras lowers the list price (see extras.js) */
function unitPrice(c, id) {
  const real = listUnitPrice(c, id), ex = extras();
  const pct = real && ex ? ex.offerPct(String(id).split('|')[0]) : 0;
  return pct ? ex.sale(real, pct) : real;
}
/* a line that came from a routine kit: the list price less the kit saving */
function linePrice(c, i) { const ex = extras(); return i.kitPct != null && ex ? (listUnitPrice(c, i.id) ? ex.sale(listUnitPrice(c, i.id), i.kitPct) : 0) : unitPrice(c, i.id); }
function extras() { try { return require('./extras'); } catch (e) { return null; } }
function listUnitPrice(c, id) {
  const [pid, vol] = String(id).split('|').filter(x => x !== 'pre'), p = c && Object.prototype.hasOwnProperty.call(c.products, pid) ? c.products[pid] : null;
  if (!p) return 0;
  /* a price the owner set in the Admin dashboard wins (see stock.js) */
  const set = stock() && stock().prices ? stock().prices() : {};
  let line = String(id).replace(/\|pre$/, '');
  if (!c.mk[pid] && p.vol && !vol) line = pid + '|' + p.vol;
  if (Object.prototype.hasOwnProperty.call(set, line)) {
    return set[line];
  }
  if (Object.prototype.hasOwnProperty.call(c.list, pid)) {   /* js/nw-sk-after.js listPrices */
    const f = c.list[pid];
    if (typeof f === 'number') return !vol || vol === p.vol || p.sizes.includes(vol) ? f : 0;
    return f[vol || p.vol] || 0;
  }
  if (c.mk[pid]) {   /* makeup: build each cart id the way the shop page does and take that choice's price */
    const want = String(id).replace(/\|pre$/, ''), opts = c.mk[pid];
    for (const [size, shades] of opts) {
      const v = opts.length > 1 || /\d ?(ml|g)\b/.test(size) ? size : '';
      for (const x of shades) {   /* x[5]: the hidden size label of shades that have their own price */
        const vx = x[5] || v;
        if (want === pid + (vx ? '|' + vx : '') + (x[0] ? '|' + x[0].replace(/[^a-z0-9]/gi, '') : '')) return x[3];
      }
    }
    return 0;   /* a makeup size / shade we do not sell */
  }
  if ((p.sk || c.skin[pid]) && vol && p.vol && vol !== p.vol) {   /* same sum as js/nw-sk-after.js */
    const opt = c.sizes[p.key], listed = p.price;
    if (!p.sizes.includes(vol) && !(opt && opt.sizes.includes(vol))) return 0;
    const unit = v => String(v).replace(/[\d. ]/g, '').toLowerCase();
    if (!parseFloat(vol) || !parseFloat(p.vol) || unit(vol) !== unit(p.vol)) return listed;
    const supplier = listed / 1.7 * Math.pow(parseFloat(vol) / parseFloat(p.vol), 0.7);   /* same sum as js/nw-sk-after.js */
    return Math.round(Math.max(700, Math.round(supplier / 50) * 50) * 1.7);
  }
  if (!p.vol || !vol || vol === p.vol) return p.price;
  const opt = c.sizes[p.key];
  if (!opt || !opt.sizes.includes(vol)) return 0;
  if (opt.prices[vol]) return opt.prices[vol];
  return Math.round(p.price * Math.pow(parseFloat(vol) / parseFloat(p.vol), 0.7) / 50) * 50;   /* same sum as the shop page */
}

function view(o, full) {
  const v = {
    no: o.no, at: o.at, status: o.status, pending: notify.isPending(o), history: o.history || [], note: o.note || '',
    items: (o.items || []).map(i => ({ id: i.id, name: i.name, brand: i.brand, price: i.price, qty: i.qty, img: i.img || '' })),
    subtotal: o.subtotal, discount: o.discount, delivery: o.delivery, total: o.total, method: o.method, points: o.points || 0, earned: o.earned || 0, reorder: !!o.reorder, test: !!o.test, paid: !!o.paid, paidAt: o.paid ? o.paid.at : 0, paidRef: full && o.paid ? (o.paid.ref || '') : '',
    pointsNote: full ? (o.pointsNote || '') : '',
    checkNote: full ? (o.checkNote || '') : '',
    giftFee: o.gift ? (o.gift.fee || 0) : 0,   /* gift wrap, shown on the e-receipt */
    voucherPaid: o.voucher ? o.voucher.amount : 0, voucherCode: o.voucher ? o.voucher.code : '',   /* paid with a gift voucher */
    kind: o.kind || '', giftVoucher: o.kind === 'voucher' && full ? vouchers().buyerView(vouchers().forOrder(o.no)) : null,   /* the code only in the buyer's own My orders, never in Track my order */
    gift: full && o.gift ? o.gift : null,
    firstCod: full ? !!o.firstCod : false, shared: full && o.shared ? o.shared : null,
    courier: o.courier || '', tracking: o.tracking || '',
    request: o.request ? { type: o.request.type, state: o.request.state, at: o.request.at, reason: full ? o.request.reason : '', answer: o.request.answer || '' } : null,
    shipping: full ? o.shipping : { name: String((o.shipping || {}).name || '').split(' ')[0], city: (o.shipping || {}).city || '', district: (o.shipping || {}).district || '' },
    slip: o.slips && o.slips.length ? slips().slipSummary(o) : null      /* the customer's view of their latest payment slip */
  };
  return v;
}
function slips() { return require('./slips'); }
function vouchers() { return require('./vouchers'); }
/* owner and staff: the order with the AI checks of its payment slips */
function adminView(o) { const v = view(o, true); if (o.kind === 'voucher') v.giftVoucher = vouchers().adminView(vouchers().forOrder(o.no)) || null; v.slips = (o.slips || []).map(slips().adminSlip); return v; }

const WELCOME = 'FIRST ORDER', WELCOME_PCT = 10;
/* signed-in customer (not owner or staff) with no earlier order under this account, phone number or email */
function firstOrder(d, user, phone, email, ship) {
  if (!user || isAdmin(user)) return false;
  const em = String(email || user.email || '').toLowerCase(), addr = addrKey(ship);
  return !d.orders.some(x => x.status !== 'cancelled' && !x.test && x.kind !== 'voucher' && (x.userId === String(user.id) || (phone && x.phone === phone) || (em && x.email === em) || (addr && addrKey(x.shipping) === addr)));
}
/* the same street address and city, whatever the spacing or capitals (used so the first order discount is once per home) */
function addrKey(s) { const nz = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''); s = s || {}; return nz(s.address1).length > 5 ? nz(s.address1) + '|' + nz(s.city) : ''; }
/* a short order number that is easy to remember and read out: #NW and 5 digits, for example #NW48213.
   Picked at random (so nobody can guess how many orders there are), never used twice. It never starts with 2, so it cannot
   be mixed up with the older long numbers (#NW261221K3Z9Q), and never repeats the same digit three times in a row. */
function newNo(orders) {
  const taken = new Set(orders.map(x => x.no)), pick = () => String(require('crypto').randomInt(10000, 100000));
  for (let i = 0; i < 5000; i++) { const n = pick(); if (n[0] !== '2' && !/(\d)\1\1/.test(n) && !taken.has('#NW' + n)) return '#NW' + n; }
  let n; do { n = '#NW' + require('crypto').randomInt(100000, 200000) + '0'; } while (taken.has(n)); return n;   /* more than about 60,000 orders: 7 digits */
}
const COD_LIMIT = 20000;   /* cash on delivery only for orders under this amount to pay (same as js/app-01.js) */
const REORDER_POINTS = 100;   /* Never run out: points for a one tap reorder */

/* ---------- the supplier order list (owner and staff only) ----------
   Each day's list closes at the cut-off time, Sri Lanka time; later orders go on the next day's list.
   The time is kept in its own file, so it is never part of the settings the website can read. */
const SUPPLIER = path.join(DATA_DIR, 'supplier.json');
function cutoff() {
  try { const t = JSON.parse(fs.readFileSync(SUPPLIER, 'utf8')).cutoff; if (/^([01]\d|2[0-3]):[0-5]\d$/.test(t)) return t; } catch (e) { /* not changed yet */ }
  return '12:00';
}
function listDay(at, time) {
  const local = new Date(at + 330 * 60e3), [h, m] = time.split(':').map(Number);   /* Sri Lanka is UTC+5:30 all year */
  if (local.getUTCHours() * 60 + local.getUTCMinutes() >= h * 60 + m) local.setUTCDate(local.getUTCDate() + 1);
  return local.toISOString().slice(0, 10);
}

module.exports = async function handleOrders(req, res, user) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  const ip = require('./ip')(req);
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
      /* the page sends its own long code only to recognise a second try of the same order; the customer gets a short number
         from the server. A page that was open before this change (no "short") keeps the number it shows. */
      const ref = str(o.no, 20), short = o.short === true;
      if (!/^#NW\d{6}[A-Z0-9]{5}$/.test(ref)) return send(res, 400, { error: 'Invalid order number.' });
      let no = ref;
      const items = (Array.isArray(o.items) ? o.items : []).slice(0, 60).map(i => ({
        id: str(i.id, 80), name: str(i.name, 160), brand: str(i.brand, 60), price: num(i.price), qty: Math.max(1, Math.min(99, num(i.qty) || 1)),
        img: /^data:/.test(String(i.img || '')) ? '' : str(i.img, 300)
      })).filter(i => i.name);
      if (!items.length) return send(res, 400, { error: 'The order has no items.' });
      /* a routine kit (id "kit-<kit id>") is packed as its products, each at the kit price */
      if (items.some(i => /^kit-/.test(i.id))) {
        const cat = catalog(), ex = extras(), out = [];
        for (const i of items) {
          if (!/^kit-/.test(i.id)) { out.push(i); continue; }
          const k = ex && ex.kit(i.id.slice(4));
          if (!k || !cat) return send(res, 409, { error: 'The ' + i.name + ' is no longer available. Please remove it from your bag.' });
          for (const pid of k.ids) {
            const p = cat.products[pid];
            if (!p) return send(res, 409, { error: 'The ' + i.name + ' is no longer available. Please remove it from your bag.' });
            const list = listUnitPrice(cat, pid);
            out.push({ id: pid, name: unescapeHtml(p.name) + ' · ' + k.name, brand: unescapeHtml(p.brand), price: list ? ex.sale(list, k.pct) : 0, qty: i.qty, img: '', kitPct: k.pct });
          }
        }
        items.splice(0, items.length, ...out);
      }
      const s = o.shipping || {};
      const d = read();
      const same = d.orders.find(x => x.no === ref || x.ref === ref);
      if (same) {
        /* the customer's page trying again after a slow connection: say yes, save nothing twice */
        const list = a => a.map(i => i.id + 'x' + i.qty).join();
        if (same.phone === digits(s.phone) && list(same.items) === list(items)) return send(res, 200, { ok: true, no: same.no, reorder: !!same.reorder });
        return send(res, 409, { error: 'This order was already saved.' });
      }
      const stop = control.canOrder({ email: s.email || (user && user.email), phone: s.phone, method: str(o.method, 20), user, test: isAdmin(user) });
      if (stop) return send(res, 403, { error: stop });
      /* the phone number must have the right number of digits, and the email must be able to receive the e-receipt */
      const chk = require('./emailcheck');
      if (!chk.lkPhone(s.phone)) return send(res, 400, { error: 'Please enter a valid phone number, for example 077 123 4567.', field: 'shipPhone' });
      const shipEm = str(s.email || (user && user.email), 200).toLowerCase();
      if (shipEm && !(await chk.mailOk(shipEm))) return send(res, 400, { error: 'This email address does not seem to exist. Please check it so your e-receipt reaches you.', field: 'shipEmail' });
      /* checking the email takes a moment: read the orders again, so an order saved by another customer meanwhile is never lost */
      d.orders = read().orders;
      const twice = d.orders.find(x => x.no === ref || x.ref === ref);
      if (twice) return send(res, 200, { ok: true, no: twice.no, reorder: !!twice.reorder });
      if (short) no = newNo(d.orders);
      const set = control.settings();
      const now = Date.now();
      /* protection against fake orders (owner and staff test orders are not limited) */
      if (!isAdmin(user)) {
        const help = ' Please contact us on Instagram (@newria.lk) and we will help you.';
        const ph = digits(s.phone).slice(-9), em = str(s.email || (user && user.email), 200).toLowerCase();
        if (ph.length < 9) return send(res, 400, { error: 'Please check your phone number.' });
        const recent = d.orders.filter(x => !x.test && x.kind !== 'voucher' && now - x.at < 864e5 && (String(x.phone || '').slice(-9) === ph || (em && x.email === em)));
        if (recent.length >= 5 || recent.filter(x => now - x.at < 3600e3).length >= 3) return send(res, 429, { error: 'You have placed several orders in a short time.' + help });
        const shop = catalog(), pid = i => i.id.split('|')[0];
        if (shop && Object.keys(shop.products).length) {
          const odd = items.find(i => !Object.prototype.hasOwnProperty.call(shop.products, pid(i)));
          if (odd) return send(res, 400, { error: odd.name + ' is no longer in our shop. Please remove it from your cart.' });
        }
        if (!user) {
          const each = {};
          items.forEach(i => { each[pid(i)] = (each[pid(i)] || 0) + i.qty; });
          if (Object.values(each).some(n => n > 10)) return send(res, 400, { error: 'You can order up to 10 of each product without an account.' + help });
        }
      }
      const off = !isAdmin(user) && items.find(i => require('./products').isRemoved(i.id.split('|')[0]));
      if (off) return send(res, 409, { error: off.name + ' is no longer in our shop. Please remove it from your cart.' });
      const gone = stock() && stock().unavailable(items);
      if (gone) return send(res, 409, { error: gone + ' is out of stock.', unavailable: true });
      const held = stock() && stock().heldElsewhere && stock().heldElsewhere(items, o.hold);
      if (held) return send(res, 409, { error: 'Another customer is checking out the last ' + held + ' right now. It is kept for them for up to 10 minutes, so please try again shortly.', held: true });
      /* a gift voucher code: checked now, taken off the voucher only when the order is saved below */
      const vcode = str(o.voucher, 40);
      if (vcode) {
        const vc = vouchers().check(vcode);
        if (vc.error) return send(res, 409, { error: vc.error, voucher: true });
      }
      /* points used at checkout: only for signed-in customers, never more than they have or than the items cost */
      let pointsUsed = 0;
      const c = catalog(), warn = [];
      /* customers only: never take an order whose price or product cannot be confirmed, or one that costs more than they were shown */
      if (!isAdmin(user) && c && Object.keys(c.products).length) {
        for (const i of items) {
          const real = linePrice(c, i);
          if (!real || !sameProduct(c, i)) return send(res, 409, { error: 'We could not confirm the price of ' + i.name + '. Please remove it from your bag, refresh the page and add it again.' });
          if (real > i.price) return send(res, 409, { error: 'The price of ' + i.name + ' is now LKR ' + real.toLocaleString('en-US') + '. Please refresh the page and check your bag.' });
        }
      }
      items.forEach(i => {
        const real = linePrice(c, i);
        if (!real) warn.push('Price of "' + i.name + '" could not be checked.');
        else if (real !== i.price) { warn.push('Price of "' + i.name + '" was sent as Rs ' + i.price + ', the real price is Rs ' + real + '.'); i.price = real; }
      });
      items.forEach(i => { delete i.kitPct; });
      const subtotal = items.reduce((t, i) => t + i.price * i.qty, 0);
      /* discount: a real code, once per customer */
      let discount = 0, discountCode = str(o.discountCode, 30).toUpperCase();
      const codes = set.codes || (c && c.codes) || {};
      const pct = Object.prototype.hasOwnProperty.call(codes, discountCode) ? codes[discountCode] : 0;
      const phone = digits(s.phone), email = str(s.email || (user && user.email), 200).toLowerCase();
      const used = d.orders.some(x => x.status !== 'cancelled' && !x.test && x.discount > 0 && x.discountCode !== WELCOME &&
        ((user && x.userId === String(user.id)) || (phone && x.phone === phone) || (email && x.email === email)));
      /* first order of a customer with an account: 10% off the whole bill (worked out below); codes are not added on top */
      const welcome = firstOrder(d, user, phone, email, s);
      if (welcome) discountCode = WELCOME;
      else if (pct && (!used || isAdmin(user))) discount = Math.round(subtotal * pct / 100);
      else {
        if (num(o.discount)) warn.push(pct ? 'Discount code already used by this customer, so it was removed.' : 'The discount code was not valid, so it was removed.');
        discountCode = '';
      }
      const freeOver = set.delivery ? set.delivery.freeOver : c && c.freeOver, fees = set.delivery || (c && c.fees);
      const free = freeOver && subtotal - discount > freeOver;
      const delivery = free ? 0 : fees ? (str(s.district, 60) === 'Colombo' ? fees.colombo : fees.other) : num(o.delivery);
      const want = discount ? 0 : Math.min(num(o.points), subtotal, MAX_POINTS_PER_ORDER);
      const test = isAdmin(user);   /* orders placed by owner or staff accounts are test orders: no points, badges or insights */
      if (want && user && !test) pointsUsed = -addPoints(String(user.id), -want, 'used', no);
      /* Never run out: a one tap reorder of one product this customer had delivered before earns 100 points
         (or the usual points if that is more) when it is delivered. Once every 30 days per product. */
      let reorder = false;
      if (o.reorder === true && user && !test && items.length === 1) {
        const key = i => require('./products').alias(String((i.brand || '') + ' ' + String(i.name || '').split(' · ')[0]).toLowerCase().replace(/[^a-z0-9]/g, ''));
        const k = key(items[0]), mine = d.orders.filter(x => x.userId === String(user.id) && x.status !== 'cancelled');
        const had = mine.some(x => x.status === 'delivered' && (x.items || []).some(i => key(i) === k));
        const recentBonus = mine.some(x => x.reorder && now - x.at < 30 * 864e5 && (x.items || []).some(i => key(i) === k));
        reorder = had && !recentBonus;
      }
      if (welcome) discount = Math.round((subtotal - pointsUsed + delivery) * WELCOME_PCT / 100);
      const ex = extras(), gift = ex ? ex.giftFor(o.gift) : null, giftFee = ex ? ex.giftFee(o.gift) : 0;   /* gift options (Admin > Website extras) */
      const before = subtotal - discount - pointsUsed + delivery + giftFee;
      /* gift voucher: how much of the bill it pays (taken off the voucher below, once nothing else can stop the order) */
      const vprev = vcode ? vouchers().check(vcode) : null;
      const vpay = vprev && vprev.ok ? Math.min(vprev.balance, before) : 0;
      const total = before - vpay;   /* what the customer still pays */
      const method = total === 0 && vpay ? 'voucher' : str(o.method, 20);
      const undo = () => { if (pointsUsed && user) addPoints(String(user.id), pointsUsed, 'returned', no); };
      if (method === 'cod' && !test && total >= COD_LIMIT) { undo(); return send(res, 400, { error: 'Cash on delivery is only for orders under LKR ' + COD_LIMIT.toLocaleString('en-US') + '. Please choose bank transfer.' }); }
      let vused = null;
      if (vcode) {
        const u = vouchers().use(vcode, before, no);
        if (u.error) { undo(); return send(res, 409, { error: u.error, voucher: true }); }
        if (u.used !== vpay) { vouchers().giveBack(no); undo(); return send(res, 409, { error: 'Your gift voucher balance changed. Please check your order again.', voucher: true }); }
        vused = { id: u.id, code: u.masked, amount: u.used };
      }
      if (total !== num(o.total)) warn.push('The customer saw a total of Rs ' + num(o.total) + ', the correct total is Rs ' + total + '.');
      const st = stock(); if (st) { st.adjust(items, -1); if (st.letGo) st.letGo(o.hold); }
      /* for the team: a customer's first cash on delivery order (call to confirm before sending) and
         other accounts that used the same phone number or address (people collecting points with extra accounts) */
      const nz = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      const mine = x => (user && x.userId === String(user.id)) || (phone && x.phone === phone) || (email && x.email === email);
      const firstCod = method === 'cod' && !test && !d.orders.some(x => !x.test && x.status === 'delivered' && mine(x));
      const addr = nz(s.address1).length > 5 ? nz(s.address1) + '|' + nz(s.city) : '';
      const others = {};
      if (!test) d.orders.forEach(x => {
        if (x.test || !x.userId || (user && x.userId === String(user.id))) return;
        const xa = nz((x.shipping || {}).address1).length > 5 ? nz((x.shipping || {}).address1) + '|' + nz((x.shipping || {}).city) : '';
        if ((phone && x.phone === phone) || (addr && xa === addr)) others[x.userId] = x.email || x.userId;
      });
      const shared = Object.values(others).slice(0, 5);
      d.orders.push({
        no, ref: short ? ref : undefined, at: now, userId: user ? String(user.id) : '', email: str(s.email || (user && user.email), 200).toLowerCase(), phone: digits(s.phone),
        items, subtotal, discount, discountCode, delivery, total, checkNote: warn.join(' ').slice(0, 800), method,
        voucher: vused || undefined,
        shipping: { name: str(s.name, 100), phone: str(s.phone, 30), email: str(s.email, 200), address1: str(s.address1, 200), address2: str(s.address2, 200), city: str(s.city, 80), district: str(s.district, 60), postal: str(s.postal, 12), notes: str(s.notes, 400) },
        gift: gift ? Object.assign({ fee: giftFee }, gift) : undefined,
        firstCod: firstCod || undefined, shared: shared.length ? shared : undefined,
        status: 'placed', history: [{ s: 'placed', at: now }], note: '', points: pointsUsed, reorder, test,
        list: listDay(now, cutoff()),   /* which day's supplier list it is on; never sent to the customer */
        pointsNote: want && pointsUsed < want ? 'Customer asked to use ' + want + ' points but had ' + pointsUsed + '.' : ''
      });
      if (d.orders.length > MAX_ORDERS) d.orders = d.orders.slice(-MAX_ORDERS);
      write(d);
      const placed = d.orders.find(x => x.no === no);
      mail.order(placed, 'placed');
      try { require('./cartmail').ordered(placed.userId); } catch (e) { /* the cart copy goes on its own after 3 days */ }
      if (placed.userId && !notify.isPending(placed)) notify.push(placed.userId, { kind: 'receipt', title: 'Your receipt for order ' + no, text: placed.items.reduce((t, i) => t + i.qty, 0) + ' item(s), total LKR ' + placed.total.toLocaleString('en-US') + '. Tap to view your receipt.', no, go: 'receipt' });
      mail.ownerOrder(placed);
      return send(res, 200, { ok: true, no, reorder });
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

    if (action === 'voucherBuy') {
      /* buy a gift voucher: saved as a bank transfer order; the voucher switches on only when the team marks it paid */
      if (limited('vb:' + user.id, 5, 3600e3)) return send(res, 429, { error: 'Too many tries. Please try again later.' });
      const ex = extras();
      if (!ex || !ex.vouchersOn()) return send(res, 403, { error: 'Gift vouchers are not available right now.' });
      const V = vouchers(), amount = Math.round(num(body.amount));
      if (!V.okAmount(amount)) return send(res, 400, { error: 'Choose an amount from LKR ' + V.MIN.toLocaleString('en-US') + ' to LKR ' + V.MAX.toLocaleString('en-US') + ' in steps of ' + V.STEP + '.' });
      const phone = digits(body.phone || user.phone);
      if (phone.length < 9) return send(res, 400, { error: 'Please add your phone number.' });
      const stop = control.canOrder({ email: user.email, phone, method: 'bank', user, test: isAdmin(user) });
      if (stop) return send(res, 403, { error: stop });
      const d = read(), now = Date.now();
      const waiting = d.orders.filter(x => x.kind === 'voucher' && x.userId === String(user.id) && !x.paid && x.status !== 'cancelled');
      if (waiting.length >= 3) return send(res, 429, { error: 'You have 3 gift vouchers waiting for payment. Please pay for those first or contact Newria.' });
      const no = newNo(d.orders);
      const test = isAdmin(user);
      const v = V.create(no, amount, { userId: user.id, to: body.to, from: body.from, message: body.message });
      d.orders.push({
        no, at: now, kind: 'voucher', userId: String(user.id), email: String(user.email || '').toLowerCase(), phone,
        items: [{ id: 'voucher', name: 'Newria gift voucher', brand: 'Newria', price: amount, qty: 1, img: '' }],
        subtotal: amount, discount: 0, discountCode: '', delivery: 0, total: amount, checkNote: '', method: 'bank',
        shipping: { name: str(user.name, 100), phone: str(body.phone || user.phone, 30), email: str(user.email, 200), address1: '', address2: '', city: '', district: '', postal: '', notes: v.to ? 'Gift voucher for ' + v.to : '' },
        status: 'placed', history: [{ s: 'placed', at: now }], note: '', points: 0, reorder: false, test, list: ''
      });
      write(d);
      const placed = d.orders.find(x => x.no === no);
      mail.ownerOrder(placed);
      return send(res, 200, { ok: true, no, amount });
    }

    if (action === 'welcome') {
      const sh = body.shipping && typeof body.shipping === 'object' ? body.shipping : {};
      return send(res, 200, { eligible: firstOrder(read(), user, digits(sh.phone), str(sh.email, 200).toLowerCase(), { address1: str(sh.address1, 200), city: str(sh.city, 80) }), percent: WELCOME_PCT });
    }

    if (action === 'points') {
      const u = readPts().users[String(user.id)] || { points: 0, log: [] };
      return send(res, 200, { points: u.points, reached: Math.max(u.reached || 0, u.points), log: u.log.slice().reverse().slice(0, 20).map(e => ({ d: e.d, why: e.why, no: e.no, at: e.at, note: e.note || '' })), every: POINT_EVERY });
    }

    if (action === 'mine') {
      const em = String(user.email || '').toLowerCase();
      const list = read().orders.filter(o => o.userId === String(user.id) || (em && o.email === em)).sort((a, b) => b.at - a.at).slice(0, 100);
      /* bank transfers waiting for their payment are kept apart: they are not shown as orders yet */
      return send(res, 200, { orders: list.filter(o => !notify.isPending(o)).map(o => view(o, true)), pending: list.filter(notify.isPending).map(o => view(o, true)) });
    }

    if (action === 'request') {   /* the customer asks to cancel or return their own order; the shop answers */
      if (limited('or:' + user.id, 10, 3600e3)) return send(res, 429, { error: 'Too many requests. Please try again later.' });
      const d = read(), em = String(user.email || '').toLowerCase();
      const o = d.orders.find(x => x.no === str(body.no, 20) && (x.userId === String(user.id) || (em && x.email === em)));
      if (!o) return send(res, 404, { error: 'Order not found.' });
      const type = body.type === 'return' ? 'return' : 'cancel', reason = mail.clean(body.reason, 300);
      if (o.request && (o.request.state === 'open' || o.request.type === type)) return send(res, 409, { error: 'You have already sent a request for this order.' });
      if (type === 'cancel' && !['placed', 'confirmed', 'packed'].includes(o.status)) return send(res, 409, { error: 'This order can no longer be cancelled.' });
      const got = (o.history || []).filter(h => h.s === 'delivered').pop();
      if (type === 'return' && (o.status !== 'delivered' || !got || Date.now() - got.at > 7 * 864e5)) return send(res, 409, { error: 'Returns can be requested within 7 days of delivery.' });
      if (type === 'return' && reason.length < 5) return send(res, 400, { error: 'Please tell us why you want to return it.' });
      o.request = { type, reason, state: 'open', at: Date.now() };
      write(d);
      mail.owner('Newria: ' + type + ' request for ' + o.no, ['A customer asked to ' + type + ' order ' + o.no + '.', 'Reason: ' + (reason || 'not given'), 'Open Manage orders to answer.']);
      return send(res, 200, { ok: true, order: view(o, true) });
    }

    if (!isAdmin(user)) return send(res, 403, { error: 'Admins only.' });

    if (action === 'resolve') {
      const d = read(), o = d.orders.find(x => x.no === str(body.no, 20));
      if (!o || !o.request || o.request.state !== 'open') return send(res, 404, { error: 'There is no open request for this order.' });
      o.request.state = body.ok === true ? 'approved' : 'declined';
      o.request.answer = o.request.state === 'declined' ? mail.clean(body.reason, 200) || 'The order could not be changed at this stage. Please contact us for details.' : '';
      write(d);
      control.log(user.email, o.no + ': ' + o.request.type + ' request ' + o.request.state);
      mail.order(o, o.request.state);
      if (o.userId) notify.push(o.userId, { kind: o.request.state === 'declined' ? 'rejected' : 'order', title: 'Your ' + o.request.type + ' request was ' + o.request.state, text: 'Order ' + o.no + (o.request.answer ? '. Reason: ' + o.request.answer : ''), no: o.no, go: 'orders' });
      return send(res, 200, { ok: true, order: adminView(o) });
    }

    if (action === 'list') {
      const st = STATUSES.includes(body.status) ? body.status : '';
      const all = read().orders, list = all.filter(o => !st || o.status === st).sort((a, b) => b.at - a.at).slice(0, 300);
      const norm = v => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      return send(res, 200, { orders: list.map(o => {
        const v = adminView(o);
        if (o.reorder && o.userId) {
          const prev = all.filter(x => x.userId === o.userId && x.at < o.at && x.status !== 'cancelled' && x.shipping).sort((a, b) => b.at - a.at)[0];
          if (prev) {
            const a = o.shipping || {}, b = prev.shipping || {}, ch = [];
            if (norm(a.address1 + a.address2 + a.city + a.district) !== norm(b.address1 + b.address2 + b.city + b.district)) ch.push('address');
            if (digits(a.phone) !== digits(b.phone)) ch.push('phone');
            if (ch.length) v.changed = ch;
          }
        }
        return v;
      }) });
    }

    if (action === 'supplier') {
      const time = cutoff(), current = listDay(Date.now(), time);
      const all = read().orders.filter(o => o.status !== 'cancelled' && o.kind !== 'voucher' && !notify.isPending(o)).map(o => ({ o, day: o.list || listDay(o.at, time) }));
      /* the last 7 days are always listed; any other earlier day can be picked by date */
      const recent = [1, 2, 3, 4, 5, 6, 7].map(n => new Date(Date.parse(current + 'T00:00:00Z') - n * 864e5).toISOString().slice(0, 10));
      const asked = /^\d{4}-\d{2}-\d{2}$/.test(body.day) && !isNaN(Date.parse(body.day)) && body.day <= current ? body.day : '';
      const days = [...new Set(all.map(x => x.day).concat(current, recent, asked || current))].sort().reverse().slice(0, 400);
      const day = asked || current;
      return send(res, 200, { cutoff: time, current, day, days, orders: all.filter(x => x.day === day).map(x => x.o).sort((a, b) => a.at - b.at).map(o => ({
        no: o.no, at: o.at, name: (o.shipping || {}).name || '', method: o.method, paid: !!o.paid, test: !!o.test, status: o.status,
        cancelAsked: !!(o.request && o.request.type === 'cancel' && o.request.state === 'open'),
        items: (o.items || []).map(i => ({ name: i.name, brand: i.brand, qty: i.qty, price: i.price }))
      })) });
    }

    if (action === 'supplierCutoff') {
      if (!require('./roles').isOwner(user)) return send(res, 403, { error: 'Only the owner can change the closing time.' });
      const time = String(body.time || '');
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return send(res, 400, { error: 'Choose a time.' });
      const d = read(), old = cutoff();
      d.orders.forEach(o => { if (!o.list) o.list = listDay(o.at, old); });   /* orders already listed stay where they are */
      write(d);
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(SUPPLIER, JSON.stringify({ cutoff: time }));
      control.log(user.email, 'Supplier list closing time set to ' + time);
      return send(res, 200, { ok: true, cutoff: time });
    }

    if (action === 'bannerList' || action === 'bannerSave') {   /* home banner photos */
      if (!require('./roles').isOwner(user)) return send(res, 403, { error: 'Only the owner can change the banner.' });
      const products = require('./products');
      if (action === 'bannerList') return send(res, 200, { ok: true, list: products.banners() });
      const r = products.saveBanners(body.list, catalog());
      if (r.error) return send(res, 400, r);
      control.log(user.email, 'Changed the home banner photos');
      return send(res, 200, r);
    }

    if (action === 'siteGet' || action === 'siteSave') {   /* categories, page layouts, words and news (sitedit.js) */
      if (!require('./roles').isOwner(user)) return send(res, 403, { error: 'Only the owner can change the website.' });
      const st = require('./sitedit');
      if (action === 'siteGet') return send(res, 200, { ok: true, site: st.read() });
      const r = st.save(String(body.part || ''), body.value, catalog());
      if (r.error) return send(res, 400, r);
      control.log(user.email, { cats: 'Changed the categories', words: 'Changed the website words', rcard: 'Changed the routine card', news: 'Changed the latest news' }[body.part] || 'Changed the layout of the page: ' + String((body.value || {}).page || '').slice(0, 60));
      return send(res, 200, r);
    }

    if (action === 'homeParts' || action === 'tileSave' || action === 'cutPhoto' || action === 'tiktokSave' || action === 'tiktokCheck') {   /* category pictures and TikToks (homeparts.js) */
      if (!require('./roles').isOwner(user)) return send(res, 403, { error: 'Only the owner can change the home page.' });
      const hp = require('./homeparts');
      if (action === 'homeParts') return send(res, 200, Object.assign({ ok: true }, hp.pub()));
      const r = action === 'tileSave' ? hp.saveTile(String(body.key || ''), body.sets === undefined ? [] : body.sets) : action === 'cutPhoto' ? require('./products').addPhoto(body.data, true)
        : action === 'tiktokSave' ? hp.saveTiktoks(body.list, catalog()) : await hp.checkTiktok(String(body.url || '').slice(0, 400));
      if (r.error) return send(res, 400, r);
      if (action === 'tileSave') control.log(user.email, 'Changed the category pictures: ' + String(body.key).slice(0, 10));
      if (action === 'tiktokSave') control.log(user.email, 'Changed the TikToks on the home page');
      return send(res, 200, r);
    }

    if (action === 'productPhoto' || action === 'productSave') {   /* the product editor */
      if (!require('./roles').isOwner(user)) return send(res, 403, { error: 'Only the owner can edit products.' });
      const products = require('./products');
      const r = action === 'productPhoto' ? products.addPhoto(body.data) : products.save(body.ids, body.fields, catalog());
      if (r.error) return send(res, 400, r);
      if (action === 'productSave') control.log(user.email, 'Edited product ' + String(body.ids[0]).slice(0, 40));
      return send(res, 200, r);
    }

    if (action === 'productAdd' || action === 'productRemove' || action === 'productRemoved') {
      if (!require('./roles').isOwner(user)) return send(res, 403, { error: 'Only the owner can add or remove products.' });
      const products = require('./products');
      if (action === 'productRemoved') return send(res, 200, { ok: true, list: products.removedList() });
      const r = action === 'productAdd' ? products.add(body.product, catalog()) : products.remove(body.ids, body.gone !== false, catalog());
      if (r.error) return send(res, 400, r);
      control.log(user.email, action === 'productAdd' ? 'Added product ' + mail.clean((body.product || {}).brand + ' ' + (body.product || {}).name, 140) : (body.gone !== false ? 'Removed product ' : 'Put back product ') + String(body.ids[0]).slice(0, 40));
      return send(res, 200, Object.assign(r, { added: products.added() }));
    }

    if (action === 'paid') {
      /* the owner or staff found the customer's payment slip (WhatsApp, with the order number) and marks the order paid */
      const d = read(), o = d.orders.find(x => x.no === str(body.no, 20).toUpperCase().replace(/^NW/, '#NW'));
      if (!o) return send(res, 404, { error: 'Order not found.' });
      if (body.paid === false) delete o.paid;
      else {
        if (notify.isPending(o) && o.kind !== 'voucher') o.list = listDay(Date.now(), cutoff());   /* it becomes an order today, so it goes on today's supplier list */
        o.paid = { at: Date.now(), by: String(user.email || ''), ref: str(body.ref, 60) };
        if (o.status === 'placed') { o.status = 'confirmed'; o.history = (o.history || []).concat({ s: 'confirmed', at: Date.now() }); o.tell = true; }
      }
      const tell = o.tell; delete o.tell;
      write(d);
      if (o.kind === 'voucher') { if (o.paid) vouchers().paid(o.no, user.email); else vouchers().unpaid(o.no, user.email); }   /* the gift voucher switches on only when its payment is confirmed */
      control.log(user.email, o.no + ': payment ' + (o.paid ? 'marked received' : 'mark removed'));
      if (tell) { mail.order(o, 'confirmed'); tellCustomer(o, 'confirmed'); }
      return send(res, 200, { ok: true, order: adminView(o) });
    }

    if (action === 'status') {
      const st = String(body.status || '');
      if (!STATUSES.includes(st)) return send(res, 400, { error: 'Unknown status.' });
      const d = read(), o = d.orders.find(x => x.no === str(body.no, 20));
      if (!o) return send(res, 404, { error: 'Order not found.' });
      const wasStatus = o.status, wasTracking = o.tracking || '';
      if (body.courier !== undefined) o.courier = mail.clean(body.courier, 40);
      if (body.tracking !== undefined) o.tracking = String(body.tracking || '').replace(/[^A-Za-z0-9 \-\/]/g, '').trim().slice(0, 60);
      if (o.status !== st) {
        const was = o.status;
        o.status = st; o.history = (o.history || []).concat({ s: st, at: Date.now() });
        const stk = stock();
        if (st === 'cancelled' && was !== 'cancelled') {
          if (o.voucher) vouchers().giveBack(o.no);                       /* money paid with a gift voucher goes back onto it */
          if (o.kind === 'voucher') vouchers().cancelled(o.no, user.email); /* a cancelled voucher order cancels the voucher */
          if (stk) stk.adjust(o.items, +1);
          if (o.userId && o.points) addPoints(o.userId, o.points, 'returned', o.no);
          if (o.userId && o.earned) { addPoints(o.userId, -o.earned, 'reversed', o.no); o.earned = 0; }
        } else if (was === 'cancelled' && st !== 'cancelled') {
          if (o.voucher) { const short = vouchers().takeAgain(o.no); if (short) o.note = (o.note ? o.note + ' ' : '') + 'Gift voucher could not cover LKR ' + short + ' again after reopening: collect it from the customer.'; }
          if (stk) stk.adjust(o.items, -1);
          if (o.userId && o.points) o.points = -addPoints(o.userId, -o.points, 'used', o.no);
        }
        if (st === 'delivered' && o.userId && !o.earned && !o.test && o.kind !== 'voucher') { const pts = Math.floor(Math.max(0, num(o.subtotal) - num(o.discount) - num(o.points)) / POINT_EVERY); o.earned = addPoints(o.userId, o.reorder ? Math.max(pts, REORDER_POINTS) : pts, o.reorder ? 'reorder' : 'earned', o.no); }
      }
      if (body.note !== undefined) o.note = str(body.note, 300);
      if (st === 'cancelled' && o.request && o.request.type === 'cancel' && o.request.state === 'open') o.request.state = 'approved';
      write(d);
      if (st !== wasStatus) control.log(user.email, o.no + ': status changed to ' + st);
      if (st !== wasStatus) { mail.order(o, st); tellCustomer(o, st); }
      else if (st === 'shipped' && o.tracking && o.tracking !== wasTracking) mail.order(o, 'shipped');
      return send(res, 200, { ok: true, order: adminView(o) });
    }

    return send(res, 400, { error: 'Unknown action.' });
  } catch (e) {
    console.error('orders error:', e);
    return send(res, 500, { error: 'Something went wrong. Please try again.' });
  }
};
module.exports.unitPrice = unitPrice;
module.exports.read = read;
module.exports.adminView = adminView;   /* used by slips.js */
module.exports.addPoints = addPoints;   /* used by admin.js */
module.exports.readPts = readPts;
module.exports.awardChallenge = awardChallenge;   /* used by badges.js */
module.exports.REORDER_POINTS = 100;
module.exports.catalog = catalog;
module.exports.listUnitPrice = (c, id) => listUnitPrice(c, id);   /* used by admin.js for the profit view */
