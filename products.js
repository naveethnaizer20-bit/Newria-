'use strict';
/**
 * Product edits the owner makes in the Admin dashboard (name, description, key ingredients, texture, how to use, skin type, photos).
 * Saved in DATA_DIR/products.json, uploaded photos in DATA_DIR/product-photos/. The website files are never rewritten.
 * A renamed product keeps its old stock, reviews and order history: alias() turns the new brand+name key back into the original one.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'products.json');
const PHOTOS = path.join(DATA_DIR, 'product-photos');
const norm = s => String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, '');
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const FIELDS = { name: 120, desc: 1500, ing: 1500, texture: 400, how: 1000, skin: 60 };
const PHOTO_URL = /^(api\/reviews\?photo=[a-f0-9]{24}\.(webp|jpg)|images\/products\/[a-z0-9-]+-[123]\.(webp|jpg))$/;

const CATS = ['skincare', 'lipcare', 'haircare', 'bodycare', 'supp'];
let cache = null, at = 0, map = new Map();
function read() {
  let m = 0; try { m = fs.statSync(FILE).mtimeMs; } catch (e) { /* nothing edited yet */ }
  if (cache && m === at) return cache;
  let d = {};
  try { d = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { d = {}; }
  const items = d.items || {};
  at = m; cache = { items, added: d.added || {}, removed: d.removed || {} }; map = new Map();
  Object.values(items).forEach(r => {
    const orig = norm(r.brand + r.orig);
    [r.name].concat(r.was || []).forEach(n => { if (n && norm(r.brand + n) !== orig) map.set(norm(r.brand + n), orig); });
  });
  return cache;
}
function write(d) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(d));
  fs.renameSync(FILE + '.tmp', FILE);
  cache = null;
}
/* a brand+name key as the shop first knew it */
function alias(key) { read(); return map.get(key) || key; }
/* copies values kept under original keys to the new names too (stock, sold counts, review stars) */
function mirror(o) {
  read();
  map.forEach((orig, now) => ['', 'avw'].forEach(p => { if (Object.prototype.hasOwnProperty.call(o, p + orig)) o[p + now] = o[p + orig]; }));
  return o;
}
/* every name a product id has had */
function names(id) { const r = read().items[id]; return r ? [r.name].concat(r.was || []).filter(Boolean) : []; }
/* what the website needs to show the edits */
function pub() {
  const out = {};
  Object.entries(read().items).forEach(([id, r]) => {
    const v = { brand: r.brand, orig: r.orig };
    Object.keys(FIELDS).forEach(k => { if (r[k]) v[k] = r[k]; });
    if (r.photos) v.photos = r.photos;
    out[id] = v;
  });
  return out;
}

/* ---------- adding and removing products ---------- */
const added = () => read().added;
const isRemoved = id => Object.prototype.hasOwnProperty.call(read().removed, id);
const removedIds = () => Object.keys(read().removed);
const removedList = () => Object.entries(read().removed).map(([id, r]) => ({ id, brand: r.brand, name: r.name }));
function add(f, catalog) {
  f = f || {};
  const brand = clean(f.brand, 60), name = clean(f.name, FIELDS.name).replace(/·/g, '-'), vol = clean(f.vol, 20).replace(/[|·]/g, ' ');
  const price = Number(f.price), cat = String(f.cat || ''), type = String(f.type || '');
  if (!norm(brand) || !norm(name)) return { error: 'Type the brand and the product name.' };
  if (!Number.isInteger(price) || price < 1 || price > 10000000) return { error: 'Type the price as a whole number of rupees.' };
  if (!CATS.includes(cat) || !/^products-[a-z-]{3,40}$/.test(type)) return { error: 'Choose a category and a product type.' };
  if (!catalog) return { error: 'The product list could not be read. Please try again.' };
  const key = norm(brand + name);
  if (Object.entries(catalog.products).some(([id, p]) => [p.name].concat(names(id)).some(x => norm(p.brand + x) === key))) return { error: 'This product is already on the website. If you removed it, use Removed products to put it back.' };
  const d = JSON.parse(JSON.stringify(read())), id = 'ad' + crypto.randomBytes(5).toString('hex');
  d.added[id] = { brand, name, price, vol, cat, type, at: Date.now() };
  write(d);
  return { ok: true, id };
}
/* gone = true takes the product off the website, false puts it back. Nothing is erased, so it can always be undone. */
function remove(ids, gone, catalog) {
  ids = (Array.isArray(ids) ? ids : []).map(String).slice(0, 20);
  const d = JSON.parse(JSON.stringify(read()));
  if (!ids.length || ids.some(id => !(catalog && Object.prototype.hasOwnProperty.call(catalog.products, id)) && !Object.prototype.hasOwnProperty.call(d.removed, id))) return { error: 'Product not found.' };
  ids.forEach(id => {
    if (!gone) return delete d.removed[id];
    const p = catalog.products[id], r = d.items[id] || {};
    d.removed[id] = { brand: p.brand, name: r.name || p.name, at: Date.now() };
  });
  write(d);
  return { ok: true };
}

/* catalog: orders.catalog(), which knows every product's original brand and name. Returns { error } or { ok, products }. */
function save(ids, fields, catalog) {
  ids = (Array.isArray(ids) ? ids : []).map(String).slice(0, 20);
  if (!ids.length || ids.some(id => !catalog || !Object.prototype.hasOwnProperty.call(catalog.products, id))) return { error: 'Product not found.' };
  const d = JSON.parse(JSON.stringify(read())), f = fields || {};
  const first = catalog.products[ids[0]];
  if (f.name !== undefined) {
    const n = clean(f.name, FIELDS.name).replace(/·/g, '-');
    if (n) {
      const key = norm(first.brand + n);
      const taken = Object.entries(catalog.products).some(([id, p]) => !ids.includes(id) && norm(p.brand) === norm(first.brand) &&
        norm(p.name) !== norm(first.name) && [p.name].concat(names(id)).some(x => norm(p.brand + x) === key));
      if (taken) return { error: 'Another product of this brand already has that name.' };
    }
  }
  for (const id of ids) {
    const p = catalog.products[id], r = d.items[id] || { brand: p.brand, orig: p.name, was: [] };
    r.was = r.was || [];
    Object.keys(FIELDS).forEach(k => {
      if (f[k] === undefined) return;
      const v = k === 'name' ? clean(f[k], FIELDS[k]).replace(/·/g, '-') : clean(f[k], FIELDS[k]);
      if (k === 'name' && r.name && r.name !== v && !r.was.includes(r.name)) r.was = r.was.concat(r.name).slice(-10);
      if (v && !(k === 'name' && v === r.orig)) r[k] = v; else delete r[k];
    });
    if (f.photos !== undefined) {
      if (f.photos === null) delete r.photos;
      else if (Array.isArray(f.photos) && f.photos.length <= 3 && f.photos.every(u => PHOTO_URL.test(String(u)))) r.photos = f.photos.map(String);
      else return { error: 'Those photos could not be saved.' };
    }
    d.items[id] = r;
  }
  write(d);
  return { ok: true, products: pub() };
}

/* one uploaded photo (the browser has already resized it). Returns its address, or { error }. */
/* png = true also takes a cut out picture saved as PNG (iPhones cannot save WebP), used for the category boxes */
function addPhoto(data, png) {
  const m = (png ? /^data:image\/(webp|jpeg|png);base64,([A-Za-z0-9+/]+=*)$/ : /^data:image\/(webp|jpeg);base64,([A-Za-z0-9+/]+=*)$/).exec(String(data || ''));
  if (!m || m[2].length > 290000) return { error: 'That picture could not be read. Please try a JPG or PNG.' };
  const buf = Buffer.from(m[2], 'base64');
  const ok = m[1] === 'webp' ? buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP' : m[1] === 'png' ? buf.slice(0, 8).toString('hex') === '89504e470d0a1a0a' : buf[0] === 0xff && buf[1] === 0xd8;
  if (!ok) return { error: 'That file is not a picture.' };
  const name = crypto.randomBytes(12).toString('hex') + (m[1] === 'webp' ? '.webp' : m[1] === 'png' ? '.png' : '.jpg');
  fs.mkdirSync(PHOTOS, { recursive: true });
  fs.writeFileSync(path.join(PHOTOS, name), buf);
  return { ok: true, url: 'api/reviews?photo=' + name };
}
function sendPhoto(res, name) {
  if (!/^[a-f0-9]{24}\.(webp|jpg|png)$/.test(String(name))) { res.writeHead(404); return res.end(); }
  fs.readFile(path.join(PHOTOS, name), (e, buf) => {
    if (e) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': name.endsWith('.webp') ? 'image/webp' : name.endsWith('.png') ? 'image/png' : 'image/jpeg', 'Content-Length': buf.length, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
    res.end(buf);
  });
}

/* ---------- home banner photos the owner uploads ----------
   each banner: a laptop photo (img), an optional phone photo (imgPhone) and what a tap opens:
   link 'product' (one product), 'brand' (that brand's products) or 'none' (the banner opens nothing) */
const BANNERS = path.join(DATA_DIR, 'banners.json');
function bannerRows() { try { return JSON.parse(fs.readFileSync(BANNERS, 'utf8')).list || []; } catch (e) { return []; } }
function banners() {
  const items = read().items;
  const side = (link, brand, id, name) => ({ link, brand: link === 'none' ? '' : (brand || ''), name: link === 'product' ? ((items[id] || {}).name || name || '') : '' });
  return bannerRows().filter(b => (b.link || 'product') !== 'product' || !isRemoved(b.id)).map(b => {
    const link = b.link || 'product', l = side(link, b.brand, b.id, b.name);
    /* the phone banner has its own "opens" choice; older banners use the laptop one */
    let ph = b.pLink ? side(b.pLink, b.pBrand, b.pId, b.pName) : l;
    if (ph.link === 'product' && b.pId && isRemoved(b.pId)) ph = l;
    return { img: b.img, imgPhone: b.imgPhone || '', video: b.video || '', videoPhone: b.videoPhone || '', link, brand: l.brand, name: l.name, phone: ph, fit: b.fit || null };
  });
}
/* how far a banner photo is zoomed in and where it is centred, for the laptop (l) and the phone (p) */
function cleanFit(f) {
  f = f || {};
  const z = v => Math.min(3, Math.max(1, Math.round((Number(v) || 1) * 100) / 100)), pc = v => Math.min(100, Math.max(0, Math.round(Number(v == null ? 50 : v))));
  return { lz: z(f.lz), lx: pc(f.lx), ly: pc(f.ly), pz: z(f.pz), px: pc(f.px), py: pc(f.py) };
}
function saveBanners(list, catalog) {
  if (!Array.isArray(list) || list.length > 9) return { error: 'You can have up to 9 banners.' };
  const rows = [], all = Object.entries((catalog || {}).products || {});
  /* what a tap opens, checked against the catalog: { link, brand, name, id } or an error */
  const pick = (b, where) => {
    const link = ['product', 'brand', 'none'].includes((b || {}).link) ? b.link : 'product';
    if (link === 'none') return { link };
    if (link === 'brand') {
      const want = norm((b || {}).brand), hit = all.find(([, p]) => norm(p.brand) === want);
      if (!want || !hit) return { error: 'Choose a brand for every ' + where + ' banner that opens a brand, or set it to open nothing.' };
      return { link, brand: hit[1].brand };
    }
    const key = norm(String((b || {}).brand || '') + String((b || {}).name || ''));
    const hit = all.find(([id, p]) => [p.name].concat(names(id)).some(n => norm(p.brand + n) === key));
    if (!hit) return { error: 'Choose a product for every ' + where + ' banner that opens a product, or set it to open nothing.' };
    return { link, id: hit[0], brand: hit[1].brand, name: hit[1].name };
  };
  for (const b of list) {
    const img = String((b || {}).img || ''), imgPhone = String((b || {}).imgPhone || '');
    if (!PHOTO_URL.test(img)) return { error: 'Every banner needs a laptop photo. Please upload it again.' };
    if (imgPhone && !PHOTO_URL.test(imgPhone)) return { error: 'One of the phone photos could not be saved. Please upload it again.' };
    const l = pick(b, 'laptop'); if (l.error) return l;
    const ph = pick((b || {}).phone || b, 'phone'); if (ph.error) return ph;
    const V = require('./sitedit').VIDEO_URL, video = String((b || {}).video || ''), videoPhone = String((b || {}).videoPhone || '');
    if ((video && !V.test(video)) || (videoPhone && !V.test(videoPhone))) return { error: 'One of the videos could not be saved. Please upload it again.' };
    const row = Object.assign({ img, imgPhone, video, videoPhone }, l, { fit: cleanFit((b || {}).fit) });
    row.pLink = ph.link; if (ph.brand) row.pBrand = ph.brand; if (ph.name) row.pName = ph.name; if (ph.id) row.pId = ph.id;
    rows.push(row);
  }
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(BANNERS + '.tmp', JSON.stringify({ list: rows }));
  fs.renameSync(BANNERS + '.tmp', BANNERS);
  require('./sitedit').tidy(rows.flatMap(r => [r.video, r.videoPhone]).filter(Boolean));
  return { ok: true, list: banners() };
}
module.exports = { banners, saveBanners, read, alias, mirror, names, pub, save, addPhoto, sendPhoto, add, remove, added, isRemoved, removedIds, removedList };
