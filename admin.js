'use strict';
/**
 * Newria admin dashboard.   /api/admin
 *   GET                                           anyone    -> { stickers }   (the limited sticker settings the website uses)
 *   POST { action: 'event', ev, id }              anyone    counts a share (stk_share, recap_share). No personal data is kept.
 * Owner and staff (see roles.js):
 *   { action: 'me' }                                       -> { role }
 *   { action: 'visitors', days }                         -> visitor counts for the last 7 or 30 days (see visits.js)
 *   { action: 'insights' }                                 -> this month's numbers (test orders by admin accounts are left out)
 *   { action: 'demand' }                                   -> products customers marked almost finished or expiring soon on My shelf, with stock
 *   { action: 'stickers' } / { action: 'sticker', id, m, where, off }   limited sticker settings and how often each was found and shared
 *   { action: 'reports' } / { action: 'dismiss', id }      Community messages that customers reported
 *   { action: 'aiReply', id, mode, draft }                 -> a reply draft for a customer message (nothing is sent; see ai-admin.js)
 * Owner only:
 *   { action: 'aiProduct' | 'aiShop' | 'aiPost' | 'aiAsked' }   the product writer, Ask my shop, the post writer and what customers ask for (see ai-admin.js)
 *   { action: 'find', q }                                  -> customers by name, email or phone
 *   { action: 'customer', id }                             -> one customer: points, points history, orders, badges and friend request settings
 *   { action: 'adjust', id, delta, reason }                add or remove points (the reason and who did it are saved)
 *   { action: 'pointsReport' }                             -> points given and used this month, and points customers hold
 *   { action: 'hideBadges', id | mid, hide }               hide a customer's badges from other customers
 *   { action: 'block', id | mid, block }                   stop a customer sending friend requests
 *   { action: 'staff' } / { action: 'addStaff', email } / { action: 'removeStaff', email }
 *   { action: 'export', id }                               -> everything Newria keeps about one customer
 *   { action: 'delete', id, confirm: 'DELETE' }            delete a customer's account and data (orders stay for the shop's records, without the link to the account)
 */
const fs = require('fs');
const path = require('path');
const roles = require('./roles');
const control = require('./control');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const rj = (n, def) => { try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, n), 'utf8')); } catch (e) { return def; } };
const wj = (n, d) => { fs.mkdirSync(DATA_DIR, { recursive: true }); const f = path.join(DATA_DIR, n); fs.writeFileSync(f + '.tmp', JSON.stringify(d)); fs.renameSync(f + '.tmp', f); };
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const norm = s => String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, '');
const digits = v => String(v || '').replace(/\D/g, '');
const month = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' }).slice(0, 7);
const PAGES = ['home', 'skincare', 'makeup', 'brand', 'learn', 'profile'];
const EVENTS = ['stk_share', 'recap_share'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const hits = new Map();
function limited(key, max, ms) { const now = Date.now(), a = (hits.get(key) || []).filter(t => now - t < ms); a.push(now); hits.set(key, a); if (hits.size > 20000) hits.clear(); return a.length > max; }
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 20000) { reject(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
const orders = () => (rj('orders.json', { orders: [] }).orders || []);
const waiting = o => require('./notify').isPending(o);   /* bank transfers that are not paid yet do not count as orders */
const loyalty = () => rj('loyalty.json', { users: {} }).users || {};
const prefs = () => rj('prefs.json', { users: {} }).users || {};

module.exports = async function admin(req, res, user, host) {
  const users = () => { try { return host.users() || []; } catch (e) { return []; } };
  if (req.method === 'GET') return send(res, 200, { stickers: roles.read().stickers });
  if (req.method !== 'POST') return send(res, 405, { error: 'GET or POST only' });
  let b; try { b = await readBody(req); } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }
  const a = String(b.action || '');
  const ip = require('./ip')(req);

  try {
    if (a === 'event') {
      if (!EVENTS.includes(b.ev) || limited('ev:' + ip, 60, 3600e3)) return send(res, 200, { ok: true });
      const c = roles.read(), m = month(Date.now()), id = String(b.id || '_').replace(/[^a-z0-9-_]/gi, '').slice(0, 30) || '_';
      c.stats[m] = c.stats[m] || {}; const e = c.stats[m][b.ev] = c.stats[m][b.ev] || {}; e[id] = (e[id] || 0) + 1;
      c.stats.all = c.stats.all || {}; const all = c.stats.all[b.ev] = c.stats.all[b.ev] || {}; all[id] = (all[id] || 0) + 1;
      roles.write(c); return send(res, 200, { ok: true });
    }

    if (!roles.isAdmin(user)) return send(res, 403, { error: 'Admins only.' });
    const owner = roles.isOwner(user);
    if (a === 'me') return send(res, 200, { role: roles.role(user) });

    if (/^ai[A-Z]/.test(a)) return require('./ai-admin').handle(a, b, user, owner, (code, obj) => send(res, code, obj));

    if (a === 'insights') {
      const now = Date.now(), m = month(now), list = orders().filter(o => !waiting(o) && !o.test), live = list.filter(o => o.status !== 'cancelled');
      const thisM = live.filter(o => month(o.at) === m && o.kind !== 'voucher');   /* gift voucher purchases are not sales until the voucher is spent */
      const byCust = {}; live.forEach(o => { const k = o.userId || o.email || digits(o.phone); if (k) byCust[k] = (byCust[k] || 0) + 1; });
      const bud = rj('buddy.json', { users: {} }).users || {};
      const P = prefs(), finds = {}, use = {};
      Object.values(P).forEach(p => {
        (p.found || []).forEach(id => { finds[id] = (finds[id] || 0) + 1; });
        const pl = p.plan || {}; [].concat(pl.am || [], pl.pm || []).forEach(x => { const k = (x.b ? x.b + ' ' : '') + x.n; use[k] = (use[k] || 0) + 1; });
      });
      const bdg = {}; Object.values(rj('badges.json', { users: {} }).users || {}).forEach(u => Object.keys(u.earned || {}).forEach(k => { bdg[k] = (bdg[k] || 0) + 1; }));
      const L = loyalty(); let given = 0; Object.values(L).forEach(u => (u.log || []).forEach(e => { if (e.d > 0 && month(e.at) === m && e.why !== 'returned') given += e.d; }));
      const st = (roles.read().stats[m] || {});
      const sum = o => Object.values(o || {}).reduce((x, y) => x + y, 0);
      return send(res, 200, {
        month: m,
        orders: thisM.length, sales: owner ? thisM.reduce((x, o) => x + (o.total || 0) + (o.voucher ? o.voucher.amount : 0), 0) : null,   /* staff do not see sales totals */ reorders: thisM.filter(o => o.reorder).length,
        repeat: Object.values(byCust).filter(n => n >= 2).length, customers: Object.keys(byCust).length,
        buddies: Math.floor(Object.values(bud).filter(u => u.buddy).length / 2),
        finds: sum(finds), findsBy: finds, badges: bdg, recapShares: sum(st.recap_share), stickerShares: sum(st.stk_share),
        pointsGiven: given,
        topProducts: Object.entries(use).sort((x, y) => y[1] - x[1]).slice(0, 8).map(([name, n]) => ({ name, n }))
      });
    }

    if (a === 'visitors') {   /* the Visitors card: cookie free daily totals (see visits.js) */
      const live = orders().filter(o => !waiting(o) && !o.test && o.status !== 'cancelled' && o.kind !== 'voucher');
      return send(res, 200, Object.assign({ ok: true }, require('./visits').report(b.days, live)));
    }

    if (a === 'demand') {
      const now = Date.now(), MON = 30.44 * 864e5, P = prefs(), out = {};
      Object.values(P).forEach(p => (p.opened || []).forEach(x => {
        const left = x.at + (x.months || 12) * MON - now, soon = left < 30 * 864e5 && left > -60 * 864e5;
        if (!x.low && !soon) return;
        const k = norm(x.name); if (!k) return;
        const o = out[k] = out[k] || { name: x.name, low: 0, soon: 0, people: 0 };
        o.people++; if (x.low) o.low++; else o.soon++;
      }));
      const stock = rj('stock.json', { stock: {} }).stock || {};
      const list = Object.entries(out).map(([k, o]) => {
        let qty = null; Object.keys(stock).forEach(sk => { if (qty === null && (sk === k || k.endsWith(sk) || sk.endsWith(k))) qty = stock[sk]; });
        return Object.assign(o, { stock: qty });
      }).sort((x, y) => y.people - x.people).slice(0, 40);
      return send(res, 200, { products: list });
    }

    if (a === 'stickers') {
      const c = roles.read(), finds = {};
      Object.values(prefs()).forEach(p => (p.found || []).forEach(id => { finds[id] = (finds[id] || 0) + 1; }));
      return send(res, 200, { settings: c.stickers, finds, shares: (c.stats.all || {}).stk_share || {} });
    }
    if (a === 'sticker') {
      const id = String(b.id || '').replace(/[^a-z0-9-]/gi, '').slice(0, 30); if (!id) return send(res, 400, { error: 'Unknown sticker.' });
      const c = roles.read(), s = {};
      const m = Math.round(Number(b.m)); if (m >= 1 && m <= 12) s.m = m;
      if (PAGES.includes(b.where)) s.where = b.where;
      if (b.off === true) s.off = true;
      c.stickers[id] = s; roles.write(c); control.log(user.email, 'Changed limited sticker ' + id);
      return send(res, 200, { ok: true, settings: c.stickers });
    }

    if (a === 'reports') {
      const list = (require('./community').read().messages || []).filter(m => m.uid && (m.reports || []).length)
        .map(m => ({ id: m.id, name: m.name, text: m.text, image: m.image ? '/api/community?img=' + encodeURIComponent(m.id) : '', at: m.at, reports: m.reports.length, why: m.reportWhy || '', hidden: roles.badgesHidden(m.uid), blocked: roles.isBlocked(m.uid) }));
      return send(res, 200, { messages: list, owner });
    }
    if (a === 'dismiss') {
      const C = require('./community'), d = C.read(), m = (d.messages || []).find(x => x.id === b.id);
      if (m) { delete m.reports; delete m.reportWhy; C.write(d); }
      return send(res, 200, { ok: true });
    }

    /* everything below is for the owner only */
    if (!owner) return send(res, 403, { error: 'Only the owner can do this.' });
    const uidOf = () => {
      if (b.id) return String(b.id);
      if (b.mid) { const m = (require('./community').read().messages || []).find(x => x.id === b.mid); return m ? String(m.uid) : ''; }
      return '';
    };
    const findUser = id => users().find(u => String(u.id) === id || String(u.email || '') === id);

    if (a === 'find') {   /* with nothing typed: every customer, newest first */
      const q = String(b.q || '').trim().toLowerCase(), qd = digits(q), L = loyalty();
      const all = users().filter(u => !q || String(u.name || '').toLowerCase().includes(q) || String(u.email || '').toLowerCase().includes(q) || (qd.length >= 4 && digits(u.phone).includes(qd))).slice().reverse();
      const from = Math.max(0, Math.round(Number(b.from)) || 0);
      return send(res, 200, { total: all.length, paused: users().filter(u => u.suspended).length,
        customers: all.slice(from, from + 20).map(u => ({ id: u.id, name: u.name, email: u.email, phone: u.phone || '', points: (L[u.id] || {}).points || 0, admin: roles.isAdmin(u), suspended: !!u.suspended })) });
    }
    /* contact and bank details: only from the open owner safe, confirmed with an emailed code */
    if (a === 'contact' || a === 'saveContact') {
      const safe = require('./secure');
      if (!safe.inSafe(user, b.safe)) return send(res, 403, { error: 'Please open the owner safe again.' });
      if (a === 'saveContact') {
        if (!safe.verify(user, 'shop', b.code)) return send(res, 403, { error: 'Wrong or expired security code. Nothing was changed.', needCode: true });
        const r = control.saveContact(b.contact); if (r.error) return send(res, 400, r);
        control.logSafe(user.email, 'Changed the shop contact or bank details');
      }
      return send(res, 200, { ok: true, contact: control.contact() });
    }
    if (a === 'shop' || a === 'saveShop') {
      if (a === 'saveShop') {
        const r = control.saveSettings(b.settings || {}); if (r.error) return send(res, 400, r);
        control.log(user.email, 'Saved shop settings' + (r.settings.pause.on ? ' (ordering paused)' : ''));
      }
      const c = require('./orders').catalog() || {}, s = control.settings();
      return send(res, 200, { ok: true, settings: Object.assign({ pause: { on: false, message: '' }, banner: { on: false, text: '' }, cod: true, bank: true, whatsapp: '', bankInfo: {},
        delivery: { colombo: (c.fees || {}).colombo || 0, other: (c.fees || {}).other || 0, freeOver: c.freeOver || 10000 }, codes: c.codes || {} }, s) });
    }
    if (a === 'salesReport') {   /* monthly sales report: best sellers, slow movers, repeat customers, shared accounts */
      const all = orders().filter(o => !waiting(o) && !o.test && o.status !== 'cancelled' && o.kind !== 'voucher');
      const months = [...new Set(all.map(o => month(o.at)))].sort().reverse();
      const m = /^\d{4}-\d{2}$/.test(String(b.month || '')) ? b.month : (months[0] || month(Date.now()));
      const inM = all.filter(o => month(o.at) === m);
      const base = n => String(n || '').split(' · ')[0];
      const prod = {}, k = i => norm((i.brand || '') + base(i.name));
      inM.forEach(o => (o.items || []).forEach(i => { const x = prod[k(i)] || (prod[k(i)] = { name: (i.brand ? i.brand + ' ' : '') + base(i.name), qty: 0, sales: 0 }); x.qty += i.qty; x.sales += i.qty * i.price; }));
      const best = Object.values(prod).sort((x, y) => y.qty - x.qty || y.sales - x.sales).slice(0, 15);
      /* slow movers: products in stock with no sales in the last 60 days */
      const since = Date.now() - 60 * 864e5, recent = {};
      all.filter(o => o.at >= since).forEach(o => (o.items || []).forEach(i => { recent[k(i)] = 1; }));
      const names = {}; try { const c = require('./orders').catalog(); Object.values((c && c.products) || {}).forEach(p => { names[norm(p.brand + p.name)] = p.brand + ' ' + p.name; }); } catch (e) {}
      let stockNow = {}; try { stockNow = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'stock.json'), 'utf8')).stock || {}; } catch (e) {}
      const slow = Object.entries(stockNow).filter(([key, q]) => q > 0 && !recent[key]).map(([key, q]) => ({ name: names[key] || key, stock: q })).sort((x, y) => y.stock - x.stock).slice(0, 20);
      /* repeat customers: 2 or more orders in total, with an order this month */
      const cust = {}, ck = o => o.userId || o.email || o.phone;
      all.forEach(o => { const key = ck(o); if (!key) return; const c = cust[key] || (cust[key] = { name: (o.shipping || {}).name || '', email: o.email || '', phone: (o.shipping || {}).phone || o.phone || '', orders: 0, spent: 0, thisMonth: 0 }); c.orders++; c.spent += o.total || 0; if (month(o.at) === m) c.thisMonth++; });
      const repeat = Object.values(cust).filter(c => c.orders >= 2 && c.thisMonth).sort((x, y) => y.spent - x.spent).slice(0, 30);
      /* accounts that share a phone number or an address */
      const groups = {};
      all.filter(o => o.userId).forEach(o => {
        const sh = o.shipping || {}, ad = norm(sh.address1).length > 5 ? 'Address: ' + sh.address1 + ', ' + (sh.city || '') : '';
        [o.phone ? 'Phone: ' + o.phone : '', ad].filter(Boolean).forEach(g => { (groups[g] = groups[g] || {})[o.userId] = o.email || o.userId; });
      });
      const sharedAcc = Object.entries(groups).filter(([, u]) => Object.keys(u).length > 1).map(([what, u]) => ({ what, accounts: Object.values(u) })).slice(0, 30);
      return send(res, 200, { ok: true, month: m, months, orders: inM.length, sales: inM.reduce((x, o) => x + (o.total || 0) + (o.voucher ? o.voucher.amount : 0), 0),
        items: inM.reduce((x, o) => x + (o.items || []).reduce((y, i) => y + i.qty, 0), 0), best, slow, repeat, shared: sharedAcc });
    }
    if (a === 'salesDaily') {
      /* sales per day for the chart: orders, amount paid and profit. Profit = what customers paid for products
         (after discounts and points, shared across the items) minus the owner's cost prices. Delivery and gift wrap are left out.
         Items with no cost price are counted in "nocost" instead of the profit. Gift voucher purchases are not sales. */
      const days = [7, 30, 90, 180, 365].includes(Number(b.days)) ? Number(b.days) : 30;
      const day = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' });
      const today = day(Date.now()), list = [];
      for (let n = days - 1; n >= 0; n--) list.push({ d: day(Date.now() - n * 864e5), n: 0, sales: 0, profit: 0, nocost: 0 });
      const by = {}; list.forEach(x => { by[x.d] = x; });
      const cost = rj('costs.json', { per: {} }).per || {}, c = require('./orders').catalog(), lup = require('./orders').listUnitPrice;
      const base = n => String(n || '').split(' · ')[0];
      orders().filter(o => !waiting(o) && !o.test && o.status !== 'cancelled' && o.kind !== 'voucher').forEach(o => {
        const x = by[day(o.at)]; if (!x) return;
        x.n++; x.sales += (o.total || 0) + (o.voucher ? o.voucher.amount : 0);
        const items = o.items || [], rev = items.reduce((t, i) => t + i.price * i.qty, 0); if (!rev) return;
        const k = Math.max(0, rev - (o.discount || 0) - (o.points || 0)) / rev;
        items.forEach(i => {
          const net = i.price * i.qty * k, key = norm((i.brand || '') + base(i.name)), cp = cost[key];
          if (!(cp > 0)) { x.nocost += net; return; }
          const pid = String(i.id || '').split('|')[0], full = c ? lup(c, pid) : 0, line = c ? lup(c, i.id) : 0;
          const unit = full && line && line !== full ? cp * line / full : cp;   /* other sizes: cost follows the price difference */
          x.profit += net - unit * i.qty;
        });
      });
      list.forEach(x => { x.sales = Math.round(x.sales); x.profit = Math.round(x.profit); x.nocost = Math.round(x.nocost); });
      return send(res, 200, { ok: true, days, today, list, costs: Object.keys(cost).length });
    }
    if (a === 'costs' || a === 'costsSave') {
      /* cost prices for the profit view: one cost for each product (its usual size), kept in DATA_DIR/costs.json */
      const c = require('./orders').catalog(), prods = {};
      Object.values((c && c.products) || {}).forEach(p => { const key = norm(p.brand + p.name); if (!prods[key]) prods[key] = { key, name: p.brand + ' ' + p.name + (p.vol ? ' · ' + p.vol : ''), price: p.price || 0, sold: 0 }; });
      if (a === 'costsSave') {
        const now = rj('costs.json', { per: {} }), per = now.per || {}, inp = b.costs && typeof b.costs === 'object' ? b.costs : {};
        for (const key of Object.keys(inp).slice(0, 3000)) {
          if (!prods[key]) continue;
          const v = inp[key];
          if (v === '' || v === null || v === 0) { delete per[key]; continue; }
          const n = Math.round(Number(v));
          if (!(n > 0 && n <= 1000000)) return send(res, 400, { error: 'Cost prices must be between 1 and 1,000,000 (' + prods[key].name + ').' });
          per[key] = n;
        }
        fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(path.join(DATA_DIR, 'costs.json.tmp'), JSON.stringify({ per })); fs.renameSync(path.join(DATA_DIR, 'costs.json.tmp'), path.join(DATA_DIR, 'costs.json'));
        control.log(user.email, 'Saved cost prices');
      }
      const per = rj('costs.json', { per: {} }).per || {}, since = Date.now() - 365 * 864e5;
      orders().filter(o => !waiting(o) && !o.test && o.status !== 'cancelled' && o.kind !== 'voucher' && o.at >= since).forEach(o => (o.items || []).forEach(i => { const p = prods[norm((i.brand || '') + String(i.name || '').split(' · ')[0])]; if (p) p.sold += i.qty; }));
      const list = Object.values(prods).sort((x, y) => y.sold - x.sold || x.name.localeCompare(y.name)).map(p => Object.assign(p, { cost: per[p.key] || 0 }));
      return send(res, 200, { ok: true, list });
    }
    if (a === 'extras' || a === 'saveExtras') {   /* Admin > Website extras (see extras.js) */
      const ex = require('./extras');
      if (a === 'saveExtras') {
        const r = ex.save(b.extras || {}, require('./orders').catalog()); if (r.error) return send(res, 400, r);
        control.log(user.email, 'Saved website extras');
      }
      return send(res, 200, { ok: true, extras: ex.read(), subscribers: ex.subs().length });
    }
    if (a === 'subscribersCsv') {
      const rows = [['Email', 'Signed up']].concat(require('./extras').subs().slice().reverse().map(s => [s.email, new Date(s.at).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' })]));
      control.log(user.email, 'Downloaded the email sign up list');
      return send(res, 200, { csv: control.csv(rows) });
    }
    if (a === 'removeSubscriber') { require('./extras').unsubscribe(b.email); control.log(user.email, 'Removed an email sign up'); return send(res, 200, { ok: true }); }
    if (a === 'activity') return send(res, 200, { list: control.activity() });
    if (a === 'ordersCsv') {
      const rows = [['Order', 'Date', 'Status', 'Name', 'Phone', 'Email', 'Address', 'Items', 'Subtotal', 'Discount', 'Points used', 'Delivery', 'Total', 'Payment', 'Paid', 'Courier', 'Tracking', 'Test']];
      orders().slice().reverse().forEach(o => { const s = o.shipping || {}; rows.push([o.no, new Date(o.at).toLocaleString('en-GB', { timeZone: 'Asia/Colombo' }), o.status, s.name, s.phone, o.email, [s.address1, s.address2, s.city, s.district, s.postal].filter(Boolean).join(', '),
        (o.items || []).map(i => i.qty + ' x ' + (i.brand ? i.brand + ' ' : '') + i.name).join('; '), o.subtotal, o.discount, o.points || 0, o.delivery, o.total, o.method, o.paid ? 'yes' : 'no', o.courier, o.tracking, o.test ? 'yes' : '']); });
      control.log(user.email, 'Downloaded the orders list');
      return send(res, 200, { csv: control.csv(rows) });
    }
    if (a === 'customersCsv') {
      const L = loyalty(), O = orders();
      const rows = [['Name', 'Email', 'Phone', 'Joined', 'Points', 'Orders', 'Account', 'Note']];
      users().forEach(u => rows.push([u.name, u.email, u.phone, u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-GB') : '', (L[u.id] || {}).points || 0, O.filter(o => o.userId === String(u.id)).length, u.suspended ? 'paused' : roles.role(u) || 'active', u.adminNote]));
      control.log(user.email, 'Downloaded the customer list');
      return send(res, 200, { csv: control.csv(rows) });
    }
    if (['suspend', 'signout', 'sendReset', 'edit', 'note'].includes(a)) {
      const u = findUser(uidOf()); if (!u) return send(res, 404, { error: 'Customer not found.' });
      if (roles.isAdmin(u)) return send(res, 400, { error: 'Owner and staff accounts cannot be changed here.' });
      if ((a === 'edit' || a === 'suspend') && !require('./secure').inSafe(user, b.safe)) return send(res, 403, { error: 'Please open the owner safe again.' });
      if (a === 'edit' && !require('./secure').verify(user, 'customer', b.code)) return send(res, 403, { error: 'Wrong or expired security code. Nothing was changed.', needCode: true });
      if (a === 'suspend') {
        if (b.on === false) delete u.suspended; else u.suspended = { at: Date.now(), by: user.email };
        host.save(); if (u.suspended) host.signOut(u.id);
        control.logSafe(user.email, (u.suspended ? 'Blocked' : 'Unblocked') + ' the account of ' + u.email);
      } else if (a === 'signout') {
        host.signOut(u.id); control.log(user.email, 'Signed out ' + u.email + ' everywhere');
      } else if (a === 'sendReset') {
        if (limited('areset:' + u.id, 3, 3600e3)) return send(res, 429, { error: 'Already sent a few times. Please try again later.' });
        try { await host.sendReset(u); } catch (e) { console.error('Reset email failed:', e.message); return send(res, 500, { error: 'The email could not be sent. Please try again later.' }); }
        control.log(user.email, 'Sent a password reset email to ' + u.email);
      } else if (a === 'edit') {
        const name = control.text(b.name, 100), phone = control.text(b.phone, 30);
        if (name.length < 2) return send(res, 400, { error: 'Please enter the full name.' });
        u.name = name; u.phone = phone; host.save(); control.logSafe(user.email, 'Edited the details of ' + u.email);
      } else {
        u.adminNote = control.text(b.note, 500); host.save(); control.log(user.email, 'Updated the note on ' + u.email);
      }
      return send(res, 200, { ok: true, suspended: !!u.suspended });
    }
    if (a === 'customer') {
      const u = findUser(uidOf()); if (!u) return send(res, 404, { error: 'Customer not found.' });
      const L = loyalty()[u.id] || { points: 0, log: [] }, em = String(u.email || '').toLowerCase();
      const os = orders().filter(o => o.userId === String(u.id) || (em && o.email === em)).sort((x, y) => y.at - x.at);
      const bd = (rj('badges.json', { users: {} }).users || {})[u.id] || {};
      return send(res, 200, { customer: { id: u.id, name: u.name, email: u.email, phone: u.phone || '', since: u.createdAt || '', admin: roles.isAdmin(u), suspended: !!u.suspended, note: u.adminNote || '', devices: host.devices(u.id),
        points: L.points, log: (L.log || []).slice().reverse(), orders: os.slice(0, 10).map(o => ({ no: o.no, at: o.at, status: o.status, total: o.total, reorder: !!o.reorder })), ordersCount: os.length,
        badges: Object.keys(bd.earned || {}), hidden: roles.badgesHidden(u.id), blocked: roles.isBlocked(u.id) } });
    }
    if (a === 'adjust') {
      const u = findUser(uidOf()); if (!u) return send(res, 404, { error: 'Customer not found.' });
      if (roles.isAdmin(u)) return send(res, 400, { error: 'Admin accounts do not collect points.' });
      const delta = Math.round(Number(b.delta)), reason = String(b.reason || '').replace(/\s+/g, ' ').trim().slice(0, 120);
      if (!delta || Math.abs(delta) > 100000) return send(res, 400, { error: 'Enter a number of points, for example 50 or -50.' });
      if (reason.length < 3) return send(res, 400, { error: 'Please write a short reason.' });
      const real = require('./orders').addPoints(String(u.id), delta, 'adjust', '', { note: reason, by: user.email });
      control.log(user.email, 'Changed points of ' + u.email + ' by ' + real + ': ' + reason);
      return send(res, 200, { ok: true, changed: real, points: (loyalty()[u.id] || {}).points || 0 });
    }
    if (a === 'pointsReport') {
      const m = month(Date.now()), L = loyalty(), by = {}; let held = 0, holders = 0;
      Object.values(L).forEach(u => { held += u.points || 0; if (u.points > 0) holders++; (u.log || []).forEach(e => { if (month(e.at) !== m) return; const k = e.why === 'adjust' ? (e.d > 0 ? 'adjust_add' : 'adjust_remove') : e.why; by[k] = (by[k] || 0) + e.d; }); });
      return send(res, 200, { month: m, by, held, holders });
    }
    if (a === 'hideBadges' || a === 'block') {
      const id = uidOf(); if (!id) return send(res, 404, { error: 'Customer not found.' });
      const c = roles.read(), key = a === 'block' ? 'blocked' : 'hidden', on = a === 'block' ? b.block !== false : b.hide !== false;
      c[key] = c[key].filter(x => x !== id); if (on) c[key].push(id);
      roles.write(c); return send(res, 200, { ok: true, on });
    }
    if (a === 'staff') return send(res, 200, { owners: roles.OWNERS, staff: roles.read().staff });
    if (a === 'addStaff' || a === 'removeStaff') {
      const em = String(b.email || '').trim().toLowerCase().slice(0, 200);
      if (!EMAIL_RE.test(em)) return send(res, 400, { error: 'Please enter a valid email address.' });
      if (roles.OWNERS.includes(em)) return send(res, 400, { error: 'This email is already an owner.' });
      const c = roles.read(); c.staff = c.staff.filter(x => x !== em); if (a === 'addStaff') c.staff.push(em);
      roles.write(c); control.log(user.email, (a === 'addStaff' ? 'Added staff ' : 'Removed staff ') + em); return send(res, 200, { ok: true, staff: c.staff });
    }
    if (a === 'export') {
      const u = findUser(uidOf()); if (!u) return send(res, 404, { error: 'Customer not found.' });
      const id = String(u.id), em = String(u.email || '').toLowerCase(), alt = [id, em];
      const acct = Object.assign({}, u); delete acct.passwordHash;
      const rv = []; Object.entries(rj('reviews.json', { reviews: {} }).reviews || {}).forEach(([k, l]) => (l || []).forEach(r => { if (alt.includes(String(r.uid))) rv.push(Object.assign({ product: k }, r)); }));
      return send(res, 200, { customer: {
        exported: new Date().toISOString(), account: acct,
        orders: orders().filter(o => o.userId === id || (em && o.email === em)),
        points: loyalty()[id] || null, preferences: prefs()[id] || null,
        routineBuddy: (rj('buddy.json', { users: {} }).users || {})[id] || null,
        badges: (rj('badges.json', { users: {} }).users || {})[id] || null,
        community: (require('./community').read().messages || []).filter(m => alt.includes(String(m.uid))).map(m => ({ text: m.text, at: m.at })),
        stories: (rj('stories.json', { stories: [] }).stories || []).filter(s => alt.includes(String(s.uid))).map(s => Object.assign({}, s, { image: s.image ? '(photo)' : '', photo: s.photo ? '(photo)' : '' })),
        reviews: rv
      } });
    }
    if (a === 'delete') {
      if (!require('./secure').inSafe(user, b.safe)) return send(res, 403, { error: 'Please open the owner safe again.' });
      if (b.confirm !== 'DELETE') return send(res, 400, { error: 'Type DELETE to confirm.' });
      const u = findUser(uidOf()); if (!u) return send(res, 404, { error: 'Customer not found.' });
      if (roles.isAdmin(u)) return send(res, 400, { error: 'Admin accounts cannot be deleted here.' });
      if (!require('./secure').verify(user, 'customer', b.code)) return send(res, 403, { error: 'Wrong or expired security code. Nothing was deleted.', needCode: true });
      const id = String(u.id), em = String(u.email || '').toLowerCase(), alt = [id, em];
      const L = rj('loyalty.json', { users: {} }); if (L.users) { delete L.users[id]; wj('loyalty.json', L); }
      const P = rj('prefs.json', { users: {} }); if (P.users) { delete P.users[id]; wj('prefs.json', P); }
      const B = rj('badges.json', { users: {} }); if (B.users) { delete B.users[id]; wj('badges.json', B); }
      const F = rj('refer.json', { users: {} }); if (F.users) { delete F.users[id]; Object.values(F.users).forEach(x => { x.joins = (x.joins || []).filter(j => j !== id); }); wj('refer.json', F); }
      const Bu = rj('buddy.json', { users: {}, codes: {} });
      if (Bu.users) {
        delete Bu.users[id];
        Object.values(Bu.users).forEach(x => { if (x.buddy === id) x.buddy = null; x.requests = (x.requests || []).filter(r => r.from !== id); });
        Object.keys(Bu.codes || {}).forEach(k => { if (Bu.codes[k] === id || (Bu.codes[k] && Bu.codes[k].uid === id)) delete Bu.codes[k]; });
        wj('buddy.json', Bu);
      }
      const C = require('./community'), cd = C.read(); cd.messages = (cd.messages || []).filter(m => !alt.includes(String(m.uid))); C.write(cd);
      const S = rj('stories.json', null); if (S && S.stories) { S.stories = S.stories.filter(s => !alt.includes(String(s.uid))); wj('stories.json', S); }
      const R = rj('reviews.json', null); if (R && R.reviews) { Object.keys(R.reviews).forEach(k => { R.reviews[k] = R.reviews[k].filter(r => !alt.includes(String(r.uid))); }); wj('reviews.json', R); }
      const O = rj('orders.json', null); if (O && O.orders) { O.orders.forEach(o => { if (o.userId === id) o.userId = ''; }); wj('orders.json', O); }
      const c = roles.read(); c.blocked = c.blocked.filter(x => x !== id); c.hidden = c.hidden.filter(x => x !== id); roles.write(c);
      host.dropUser(id);
      control.logSafe(user.email, 'Deleted the customer account of ' + em);
      return send(res, 200, { ok: true });
    }
    return send(res, 400, { error: 'Unknown action.' });
  } catch (e) {
    console.error('admin error:', e);
    return send(res, 500, { error: 'Something went wrong. Please try again.' });
  }
};
