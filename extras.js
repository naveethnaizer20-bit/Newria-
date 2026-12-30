'use strict';
/**
 * Newria website extras the owner controls from the Admin dashboard (Admin > Website extras).
 * Saved in DATA_DIR/settings.json under "extras"; email sign ups in DATA_DIR/subscribers.json.
 *   home    which home page rows show: best sellers, new arrivals, offers, routine kits
 *   offers  [{ id, pct, until }]  a product's price is lowered by pct % until the end of that day (Sri Lanka time)
 *   kits    [{ id, name, ids, pct, on }]  products sold together at pct % off
 *   gift    { on, wrap, hide, note }  gift options at checkout; wrap = gift wrap price in LKR (0 = no gift wrap)
 *   expiry  { def, per: { id: text } }  expiry text shown in product details
 *   signup  { on }  the email sign up in the footer
 *   vouchers { on } gift vouchers for sale (vouchers.js)
 *   avatars { on }  the girl and boy cartoon pictures on customer profiles (off = only the customer's initials)
 *   bar     [text]  messages in the moving bar at the top of the home page ({free} = the free delivery amount)
 *   story   { lede, intro, sections: [{ title, text }], close }  "Read our story" in the footer (empty = the website's own text)
 *   descs   { pageId: text }  the short description under a shop page's title (empty = the website's own text)
 * Prices are always worked out here for orders (see orders.js), never taken from the browser.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const rj = (n, def) => { try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, n), 'utf8')); } catch (e) { return def; } };
const wj = (n, d) => { fs.mkdirSync(DATA_DIR, { recursive: true }); const f = path.join(DATA_DIR, n); fs.writeFileSync(f + '.tmp', JSON.stringify(d, null, 1)); fs.renameSync(f + '.tmp', f); };
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const DEFAULTS = { home: { best: true, newArr: true, offers: true, kits: true, bestAdd: [], bestHide: [], newAdd: [], newHide: [] }, offers: [], kits: [], gift: { on: true, wrap: 0, hide: true, note: true }, expiry: { def: '', per: {} }, signup: { on: true }, vouchers: { on: true }, avatars: { on: true } };
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' });   /* YYYY-MM-DD */

function read() {
  const s = rj('settings.json', {}).extras || {};
  return {
    home: Object.assign({}, DEFAULTS.home, s.home || {}),
    offers: Array.isArray(s.offers) ? s.offers : [],
    kits: Array.isArray(s.kits) ? s.kits : [],
    gift: Object.assign({}, DEFAULTS.gift, s.gift || {}),
    expiry: { def: (s.expiry && s.expiry.def) || '', per: (s.expiry && s.expiry.per) || {} },
    signup: Object.assign({}, DEFAULTS.signup, s.signup || {}),
    vouchers: Object.assign({}, DEFAULTS.vouchers, s.vouchers || {}),
    avatars: Object.assign({}, DEFAULTS.avatars, s.avatars || {}),
    bar: Array.isArray(s.bar) ? s.bar : [],
    story: cleanStory(s.story),
    descs: cleanDescs(s.descs)
  };
}
/* page descriptions under the title of shop pages: { pageId: text }, empty = the website's own text */
function cleanDescs(d) {
  const out = {};
  if (d && typeof d === 'object') Object.keys(d).slice(0, 600).forEach(k => {
    if (!/^[a-z0-9-]{3,60}$/.test(k)) return;
    const t = text(d[k], 400); if (t) out[k] = t;
  });
  return out;
}
/* Read our story: plain text only, with sensible lengths */
function cleanStory(st) {
  st = st && typeof st === 'object' ? st : {};
  const secs = (Array.isArray(st.sections) ? st.sections : []).slice(0, 6).map(x => ({ title: text(x && x.title, 80), text: text(x && x.text, 700) })).filter(x => x.title || x.text);
  return { lede: text(st.lede, 140), intro: text(st.intro, 900), sections: secs, close: text(st.close, 600) };
}
const activeOffers = x => (x || read()).offers.filter(o => o && o.id && o.pct > 0 && (!o.until || o.until >= today()));
const activeKits = x => (x || read()).kits.filter(k => k && k.on !== false && Array.isArray(k.ids) && k.ids.length >= 2 && k.pct >= 0);

/* the same sum as js/nw-extras.js: a lower price rounded to the nearest 10 rupees */
const sale = (price, pct) => Math.round(price * (100 - pct) / 1000) * 10;
/* one product can be on the website more than once (different card ids), so offers and expiry dates follow the product: brand + name */
const nk = (brand, name) => [brand, name].map(v => String(v || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, '')).join('|');
function cat() { try { return require('./orders').catalog(); } catch (e) { return null; } }
function keyOf(pid, c) { c = c || cat(); const p = c && c.products && c.products[pid]; return p ? nk(p.brand, p.name) : ''; }
function offerPct(pid) {
  const c = cat(), k = keyOf(pid, c); if (!k) return 0;
  const o = activeOffers().find(x => x.id === pid || keyOf(x.id, c) === k); return o ? o.pct : 0;
}
function kit(id) { return activeKits().find(k => k.id === id) || null; }

/* what every visitor's page may know */
function pub() {
  const x = read();
  const c = cat(), per = {};
  Object.keys(x.expiry.per || {}).forEach(id => { const k = keyOf(id, c); if (k) per[k] = x.expiry.per[id]; });
  return { home: x.home, offers: activeOffers(x).map(o => ({ id: o.id, key: keyOf(o.id, c), pct: o.pct, until: o.until || '' })), kits: activeKits(x).map(k => ({ id: k.id, name: k.name, ids: k.ids, pct: k.pct })),
    gift: x.gift, expiry: { def: x.expiry.def, per }, signup: x.signup, vouchers: x.vouchers, avatars: x.avatars, bar: x.bar, story: x.story, descs: x.descs };
}

/* checked and saved from the Admin dashboard; ids are checked against the shop's products */
function save(b, catalog) {
  const num = v => Math.round(Number(v));
  const known = id => !catalog || !catalog.products || !Object.keys(catalog.products).length || Object.prototype.hasOwnProperty.call(catalog.products, id);
  const h = b.home || {};
  const ids = v => [...new Set((Array.isArray(v) ? v : []).map(x => text(x, 40)).filter(x => x && known(x)))].slice(0, 40);
  const out = { home: { best: h.best !== false, newArr: h.newArr !== false, offers: h.offers !== false, kits: h.kits !== false,
    bestAdd: ids(h.bestAdd), bestHide: ids(h.bestHide), newAdd: ids(h.newAdd), newHide: ids(h.newHide) }, offers: [], kits: [] };
  for (const o of (Array.isArray(b.offers) ? b.offers : []).slice(0, 60)) {
    const id = text(o && o.id, 40), pct = num(o && o.pct), until = /^\d{4}-\d{2}-\d{2}$/.test(String(o && o.until || '')) ? o.until : '';
    if (!id) continue;
    if (!known(id)) return { error: 'One offer is for a product that is no longer in the shop. Please remove it.' };
    if (!(pct >= 1 && pct <= 80)) return { error: 'Offer discounts must be between 1% and 80%.' };
    if (!out.offers.some(x => x.id === id)) out.offers.push({ id, pct, until });
  }
  let n = 0;
  for (const k of (Array.isArray(b.kits) ? b.kits : []).slice(0, 20)) {
    const name = text(k && k.name, 60), ids = [...new Set((Array.isArray(k && k.ids) ? k.ids : []).map(v => text(v, 40)).filter(Boolean))].slice(0, 6), pct = num(k && k.pct);
    if (!name && !ids.length) continue;
    if (!name) return { error: 'Please give every kit a name.' };
    if (ids.length < 2) return { error: 'The kit "' + name + '" needs at least 2 products.' };
    if (ids.some(id => !known(id))) return { error: 'The kit "' + name + '" has a product that is no longer in the shop.' };
    if (!(pct >= 0 && pct <= 50)) return { error: 'Kit savings must be between 0% and 50%.' };
    out.kits.push({ id: text(k.id, 20).replace(/[^a-z0-9]/gi, '') || ('k' + Date.now().toString(36) + (n++)), name, ids, pct, on: k.on !== false });
  }
  const g = b.gift || {}, wrap = num(g.wrap || 0);
  if (!(wrap >= 0 && wrap <= 5000)) return { error: 'The gift wrap price must be between 0 and 5,000.' };
  out.gift = { on: g.on !== false, wrap, hide: g.hide !== false, note: g.note !== false };
  const e = b.expiry || {}, per = {};
  Object.keys(e.per || {}).slice(0, 2000).forEach(id => { const t = text(e.per[id], 40); if (t && known(id)) per[text(id, 40)] = t; });
  out.expiry = { def: text(e.def, 40), per };
  out.signup = { on: !(b.signup && b.signup.on === false) };
  out.vouchers = { on: !(b.vouchers && b.vouchers.on === false) };
  out.avatars = b.avatars && typeof b.avatars === 'object' ? { on: b.avatars.on !== false } : read().avatars;   /* not sent: keep the saved choice */
  out.bar = (Array.isArray(b.bar) ? b.bar : []).map(t => text(t, 140)).filter(Boolean).slice(0, 8);   /* moving message bar at the top */
  out.story = b.story && typeof b.story === 'object' ? cleanStory(b.story) : read().story;   /* not sent: keep the saved story */
  out.descs = b.descs && typeof b.descs === 'object' ? cleanDescs(b.descs) : read().descs;   /* not sent: keep the saved descriptions */
  const all = rj('settings.json', {}); all.extras = out; wj('settings.json', all);
  return { extras: out };
}

/* email sign ups */
const subs = () => rj('subscribers.json', { list: [] }).list || [];
function subscribe(email) {
  const em = text(email, 200).toLowerCase();
  if (!EMAIL_RE.test(em)) return { error: 'Please enter a valid email address.' };
  const list = subs();
  if (!list.some(s => s.email === em)) { list.push({ email: em, at: Date.now() }); wj('subscribers.json', { list: list.slice(-50000) }); }
  return { ok: true };
}
function unsubscribe(email) {
  const em = text(email, 200).toLowerCase();
  wj('subscribers.json', { list: subs().filter(s => s.email !== em) });
  return { ok: true };
}

/* gift fee for an order, worked out here */
function giftFee(g) { const x = read().gift; return x.on && g && g.wrap === true && x.wrap > 0 ? x.wrap : 0; }
function giftFor(g) {
  const x = read().gift; if (!x.on || !g) return null;
  const out = { wrap: !!(g.wrap === true && x.wrap > 0), hide: !!(g.hide === true && x.hide), note: x.note ? text(g.note, 300) : '' };
  return out.wrap || out.hide || out.note ? out : null;
}

/* "Frequently bought together": for each product, the products most often in the same order (at least 2 orders).
   Only product keys (brand + name) are sent, never anything about customers. Worked out at most every 10 minutes. */
let tog = { at: 0, v: null };
function together() {
  if (tog.v && Date.now() - tog.at < 10 * 60e3) return tog.v;
  let orders = []; try { orders = require('./orders').read().orders || []; } catch (e) { orders = []; }
  const pair = {};
  orders.filter(o => !o.test && o.status !== 'cancelled' && o.kind !== 'voucher').slice(-3000).forEach(o => {
    const keys = [...new Set((o.items || []).map(i => nk(i.brand, String(i.name || '').split(' · ')[0])))].filter(k => k !== '|').slice(0, 20);
    keys.forEach(a => keys.forEach(b => { if (a !== b) { pair[a] = pair[a] || {}; pair[a][b] = (pair[a][b] || 0) + 1; } }));
  });
  const out = {};
  Object.keys(pair).forEach(a => {
    const top = Object.keys(pair[a]).filter(b => pair[a][b] >= 2).sort((x, y) => pair[a][y] - pair[a][x]).slice(0, 4);
    if (top.length) out[a] = top;
  });
  tog = { at: Date.now(), v: { ok: true, together: out } };
  return tog.v;
}
function vouchersOn() { return read().vouchers.on !== false; }
module.exports = { together, vouchersOn, read, pub, save, sale, offerPct, kit, subscribe, unsubscribe, subs, giftFee, giftFor };
