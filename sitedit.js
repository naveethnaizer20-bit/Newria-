'use strict';
/**
 * Everything the owner changes on the website itself from the Admin dashboard (Admin > Categories, Page layout, Latest news):
 *   hide    { pageId: 1 }        categories taken off every menu, box and page (their products stay in the shop and in search)
 *   names   { pageId: text }     a new name for a category
 *   cats    [{ id, name, text, bg, ids, home, menu, into }]   categories the owner made; ids = the products inside
 *   sort    { place: [keys] }    the order of things: 'top' (main categories), a category page id (the boxes inside it),
 *                                or 'page:<id>' (the sections of a page)
 *   off     { pageId: [keys] }   sections hidden on a page ('foot' = the bottom of every page)
 *   blocks  [{ id, page, title, text, photo, btn, to, bg, ids }]   sections the owner made
 *   words   { key: text }        the shop's own short texts (promises, About Us, working hours)
 *   rcard   { title, end, am, pm, share, head, sub, cols }   the words and colours of the Share my routine card
 *   news    { order, hide, own } the Latest news on the home page
 * Saved in DATA_DIR/site.json (in the database and the daily backup). A part that was never saved leaves the website's own.
 * Banner videos are kept as files in DATA_DIR/videos.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'site.json'), VIDEOS = path.join(DATA_DIR, 'videos');
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const PAGE = /^[a-z0-9][a-z0-9-]{1,59}$/, KEY = /^[\w:. &'+!()-]{1,80}$/, CAT = /^cat-[a-z0-9]{4,16}$/, BLK = /^blk-[a-z0-9]{4,16}$/;
const PHOTO = /^api\/reviews\?photo=[a-f0-9]{24}\.(webp|png|jpg)$/, BG = /^#[0-9a-f]{6}$/i;
const EMPTY = { hide: {}, names: {}, cats: [], sort: {}, off: {}, blocks: [], words: {}, rcard: {}, news: { order: [], hide: [], own: [] } };
const WORDS = { pr1t: 60, pr1: 160, pr2t: 60, pr2: 160, pr3t: 60, pr3: 160, pr4t: 60, pr4: 160, aboutt: 60, about: 900, tag: 160, h1: 80, h2: 80 };
const RCARD = { title: 40, end: 50, am: 16, pm: 16, share: 120, head: 50, sub: 160 };

function read() { let d = {}; try { d = JSON.parse(fs.readFileSync(FILE, 'utf8')) || {}; } catch (e) { /* nothing changed yet */ } return Object.assign({}, EMPTY, d); }
function write(d) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(d)); fs.renameSync(FILE + '.tmp', FILE); }
function pub() { const d = read(), o = {}; Object.keys(EMPTY).forEach(k => { if (JSON.stringify(d[k]) !== JSON.stringify(EMPTY[k])) o[k] = d[k]; }); return o; }
const list = (v, re, max) => [...new Set((Array.isArray(v) ? v : []).map(x => text(x, 80)).filter(x => re.test(x)))].slice(0, max);
/* where a button may lead: a page of this website or a secure web address */
function dest(v) {
  v = String(v || '').trim().slice(0, 400); if (!v) return '';
  if (PAGE.test(v)) return v;
  try { const u = new URL(v); return u.protocol === 'https:' ? u.href : null; } catch (e) { return null; }
}

/* one part at a time, checked before it is saved. Returns { error } or { ok, site } */
function save(part, v, catalog) {
  const d = read(), known = id => !!(catalog && Object.prototype.hasOwnProperty.call(catalog.products || {}, id));
  const ids = (x, n) => list(x, /^[\w-]{1,40}$/, n).filter(known);
  v = v && typeof v === 'object' ? v : {};
  if (part === 'cats') {   /* the whole Categories screen */
    if (!Array.isArray(v.cats) || v.cats.length > 40) return { error: 'You can add up to 40 categories.' };
    const cats = [];
    for (const c of v.cats) {
      const name = text(c && c.name, 50), id = CAT.test(String(c && c.id)) ? c.id : 'cat-' + crypto.randomBytes(4).toString('hex');
      if (!name) return { error: 'Give every new category a name.' };
      if (cats.some(x => x.id === id)) continue;
      const into = PAGE.test(String(c.into || '')) && c.into !== id ? c.into : '';
      cats.push({ id, name, text: text(c.text, 300), bg: BG.test(String(c.bg)) ? c.bg : '#f3dbe0', ids: ids(c.ids, 600), home: c.home === true, menu: c.menu === true, into });
    }
    const hide = {}, names = {}, sort = Object.assign({}, d.sort);
    Object.keys(v.hide || {}).slice(0, 400).forEach(k => { if (PAGE.test(k) && v.hide[k]) hide[k] = 1; });
    Object.keys(v.names || {}).slice(0, 400).forEach(k => { const t = text(v.names[k], 50); if (PAGE.test(k) && t) names[k] = t; });
    Object.keys(sort).forEach(k => { if (!k.startsWith('page:')) delete sort[k]; });
    Object.keys(v.sort || {}).slice(0, 80).forEach(k => { if (PAGE.test(k)) { const l = list(v.sort[k], PAGE, 200); if (l.length) sort[k] = l; } });
    Object.assign(d, { cats, hide, names, sort });
  } else if (part === 'page') {   /* one page of the Page layout screen */
    const page = String(v.page || ''); if (!PAGE.test(page)) return { error: 'Choose a page.' };
    if (/^(cart-page|checkout-|order-|account-(login|register|forgot|reset))/.test(page)) return { error: 'This page is part of ordering or signing in, so its layout cannot be changed.' };
    if (!Array.isArray(v.blocks) || v.blocks.length > 20) return { error: 'You can add up to 20 of your own sections to a page.' };
    const mine = [], swap = {};
    for (const b of v.blocks) {
      const title = text(b && b.title, 80), body = text(b && b.text, 1200), btn = text(b && b.btn, 30), to = dest(b && b.to), photo = String((b && b.photo) || ''), pick = ids(b && b.ids, 24);
      if (to === null) return { error: 'The link of the section "' + (title || 'without a title') + '" must be a page of the website or start with https://' };
      if (photo && !PHOTO.test(photo)) return { error: 'The picture of the section "' + (title || 'without a title') + '" could not be saved. Please upload it again.' };
      if (!title && !body && !photo && !pick.length) return { error: 'One of your sections is empty. Write something in it or remove it.' };
      const id = BLK.test(String(b.id)) && !d.blocks.some(x => x.id === b.id && x.page !== page) ? b.id : 'blk-' + crypto.randomBytes(4).toString('hex');
      swap[b.id] = id;
      mine.push({ id, page, title, text: body, photo, btn: to ? btn || 'See more' : '', to, bg: BG.test(String(b.bg)) ? b.bg : '', ids: pick });
    }
    d.blocks = d.blocks.filter(b => b.page !== page).concat(mine);
    d.off = Object.assign({}, d.off); d.off[page] = list(v.off, KEY, 80);
    d.sort = Object.assign({}, d.sort); d.sort['page:' + page] = list((Array.isArray(v.order) ? v.order : []).map(k => swap[k] || k), KEY, 120);
  } else if (part === 'pageReset') {
    const page = String(v.page || ''); if (!PAGE.test(page)) return { error: 'Choose a page.' };
    d.blocks = d.blocks.filter(b => b.page !== page); d.off = Object.assign({}, d.off); delete d.off[page]; d.sort = Object.assign({}, d.sort); delete d.sort['page:' + page];
  } else if (part === 'words') {
    d.words = {}; Object.keys(WORDS).forEach(k => { const t = text(v[k], WORDS[k]); if (t) d.words[k] = t; });
  } else if (part === 'rcard') {
    d.rcard = {}; Object.keys(RCARD).forEach(k => { const t = text(v[k], RCARD[k]); if (t) d.rcard[k] = t; });
    if (Array.isArray(v.cols) && v.cols.length === 4 && v.cols.every(c => Array.isArray(c) && c.length === 3 && c.every(x => BG.test(String(x))))) d.rcard.cols = v.cols.map(c => c.map(x => String(x).toLowerCase()));
  } else if (part === 'news') {
    const own = [];
    for (const n of (Array.isArray(v.own) ? v.own : []).slice(0, 20)) {
      const title = text(n && n.title, 160), link = dest(n && n.link);
      if (!title) return { error: 'Write a headline for every news post you add.' };
      if (!link) return { error: 'The post "' + title.slice(0, 40) + '" needs a link that starts with https:// or a page of the website.' };
      const at = new Date(n.date); own.push({ id: /^own-[a-z0-9]{4,16}$/.test(String(n.id)) ? n.id : 'own-' + crypto.randomBytes(4).toString('hex'), title, link, source: text(n.source, 40) || 'Newria', date: isNaN(at) ? new Date().toISOString() : at.toISOString() });
    }
    d.news = { order: list(v.order, KEY, 60), hide: list(v.hide, KEY, 60), own };
  } else return { error: 'Nothing to save.' };
  write(d);
  return { ok: true, site: read() };
}

/* ---------- banner videos ---------- */
const MAX = 40 * 1024 * 1024, NAME = /^[a-f0-9]{24}\.(mp4|webm)$/;
const VIDEO_URL = /^api\/video\?v=[a-f0-9]{24}\.(mp4|webm)$/;
function files() { try { return fs.readdirSync(VIDEOS).filter(f => NAME.test(f)); } catch (e) { return []; } }
/* videos no banner uses any more are deleted after a day, so they never fill the disk */
function tidy(used) {
  files().forEach(f => { try { const p = path.join(VIDEOS, f); if (!used.includes('api/video?v=' + f) && Date.now() - fs.statSync(p).mtimeMs > 864e5) fs.unlinkSync(p); } catch (e) { /* next time */ } });
}
/* the file is written to the disk as it arrives, so a big video never fills the server's memory */
function upload(req, done) {
  const size = Number(req.headers['content-length'] || 0);
  if (size > MAX) { req.resume(); return done({ error: 'This video is too big. Please use one under 40 MB (about 15 to 20 seconds).' }); }
  if (files().length >= 24) { req.resume(); return done({ error: 'There are too many videos saved. Remove some from your banners and try again tomorrow.' }); }
  fs.mkdirSync(VIDEOS, { recursive: true });
  const id = crypto.randomBytes(12).toString('hex'), tmp = path.join(VIDEOS, id + '.part'), out = fs.createWriteStream(tmp);
  let n = 0, over = false, first = Buffer.alloc(0), tail = '', hevc = false, over2 = false;
  const finish = r => { if (over2) return; over2 = true; if (r.error) fs.unlink(tmp, () => {}); done(r); };
  req.on('data', c => {
    if (over) return;
    n += c.length; if (first.length < 16) first = Buffer.concat([first, c.subarray(0, 32)]);
    if (n > MAX) { over = true; out.destroy(); finish({ error: 'This video is too big. Please use one under 40 MB (about 15 to 20 seconds).' }); return; }
    if (!hevc) { const s = tail + c.toString('latin1'); hevc = /hvc1|hev1/.test(s); tail = s.slice(-4); }
    if (!out.write(c)) { req.pause(); out.once('drain', () => req.resume()); }
  });
  req.on('aborted', () => { over = true; out.destroy(); finish({ error: 'The upload stopped. Please try again.' }); });
  req.on('error', () => { over = true; out.destroy(); finish({ error: 'The upload stopped. Please try again.' }); });
  out.on('error', () => { over = true; finish({ error: 'The video could not be saved. Please try again.' }); });
  req.on('end', () => {
    if (over) return;
    out.end(() => {
      const mp4 = first.subarray(4, 8).toString('latin1') === 'ftyp', webm = first.subarray(0, 4).toString('hex') === '1a45dfa3';
      if (!mp4 && !webm) return finish({ error: 'That file is not a video we can use. Please choose an MP4 or an iPhone video.' });
      if (hevc) return finish({ error: 'This video is saved in the iPhone High Efficiency format, which many laptops and Android phones cannot play. On your iPhone go to Settings, Camera, Formats, choose Most Compatible and record it again or save it as MP4 (H.264) in CapCut.' });
      const name = id + (mp4 ? '.mp4' : '.webm');
      fs.rename(tmp, path.join(VIDEOS, name), e => finish(e ? { error: 'The video could not be saved. Please try again.' } : { ok: true, url: 'api/video?v=' + name }));
    });
  });
}
/* iPhones only play a video that can be sent in parts, so ranges are supported */
function sendVideo(req, res, name) {
  if (!NAME.test(String(name))) { res.writeHead(404); return res.end(); }
  const f = path.join(VIDEOS, name);
  fs.stat(f, (e, st) => {
    if (e) { res.writeHead(404); return res.end(); }
    const h = { 'Content-Type': name.endsWith('.webm') ? 'video/webm' : 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=31536000, immutable' };
    const m = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
    let a = 0, b = st.size - 1, code = 200;
    if (m && (m[1] || m[2])) {
      if (m[1]) { a = Number(m[1]); if (m[2]) b = Math.min(b, Number(m[2])); } else a = Math.max(0, st.size - Number(m[2]));
      if (a > b || a >= st.size) { res.writeHead(416, { 'Content-Range': 'bytes */' + st.size }); return res.end(); }
      code = 206; h['Content-Range'] = 'bytes ' + a + '-' + b + '/' + st.size;
    }
    h['Content-Length'] = b - a + 1; res.writeHead(code, h);
    if (req.method === 'HEAD') return res.end();
    const s = fs.createReadStream(f, { start: a, end: b }); s.on('error', () => res.destroy()); res.on('close', () => s.destroy()); s.pipe(res);
  });
}
module.exports = { read, pub, save, upload, sendVideo, tidy, VIDEO_URL, CAT };
