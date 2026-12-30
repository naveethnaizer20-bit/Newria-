'use strict';
/**
 * Two parts of the home page the owner controls from the Admin dashboard:
 *   tiles    the moving product pictures in the category boxes (Admin > Category pictures)
 *   tiktoks  the "Seen on TikTok" videos (Admin > TikToks)
 * Saved in DATA_DIR/homeparts.json (so it is in the database and the daily backup). A part that was never saved leaves the website's own.
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'homeparts.json');
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const norm = s => String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, '');
const KEYS = ['skin', 'lip', 'hair', 'body', 'supp', 'learn'];
const OWN = /^api\/reviews\?photo=[a-f0-9]{24}\.(webp|png|jpg)$/, SITE = /^(images|media\/cat)\/[\w-]+\.(webp|png|svg|jpg)$/;
const read = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')) || {}; } catch (e) { return {}; } };
function write(d) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(d)); fs.renameSync(FILE + '.tmp', FILE); }
function pub() { const d = read(), o = {}; if (d.tiles && Object.keys(d.tiles).length) o.tiles = d.tiles; if (Array.isArray(d.tiktoks)) o.tiktoks = d.tiktoks; return o; }

/* sets: up to 2 groups of up to 4 pictures; null = back to the website's own pictures */
function saveTile(key, sets) {
  if (!KEYS.includes(key) && !require('./sitedit').read().cats.some(c => c.id === key)) return { error: 'Choose a category.' };
  const d = read(); d.tiles = d.tiles || {};
  if (sets === null) { delete d.tiles[key]; write(d); return { ok: true, tiles: d.tiles }; }
  if (!Array.isArray(sets) || sets.length > 2 || sets.some(s => !Array.isArray(s) || s.length > 4)) return { error: 'Each group can have up to 4 pictures.' };
  const out = [];
  for (const s of sets) {
    const row = [];
    for (const p of s) {
      const src = String((p || {}).src || ''), own = OWN.test(src);
      if (!own && !SITE.test(src)) return { error: 'One of the pictures could not be saved. Please upload it again.' };
      const r = { src, alt: text(p.alt, 80) };
      if (own) r.size = ['t', 'm', 'l'].includes(p.size) ? p.size : 'm'; else r.cls = /^[a-z -]{0,40}$/.test(String(p.cls || '')) ? String(p.cls || '') : '';
      row.push(r);
    }
    if (row.length) out.push(row);
  }
  if (!out.length) return { error: 'Keep at least one picture in the category.' };
  d.tiles[key] = out; write(d);
  return { ok: true, tiles: d.tiles };
}

/* list: [{ id, user, brand, product, text, cover }]; null = back to the website's own videos */
function saveTiktoks(list, catalog) {
  const d = read();
  if (list === null) { delete d.tiktoks; write(d); return { ok: true }; }
  if (!Array.isArray(list) || list.length > 30) return { error: 'You can have up to 30 TikToks.' };
  const all = Object.entries((catalog || {}).products || {}), names = require('./products').names, out = [];
  for (const v of list) {
    const id = String((v || {}).id || ''), user = String((v || {}).user || '').replace(/^@/, '');
    if (!/^\d{15,22}$/.test(id) || !/^[\w.]{1,30}$/.test(user)) return { error: 'One of the TikTok links is not right. Please add it again.' };
    const key = norm(String(v.brand || '') + String(v.product || ''));
    if (!all.some(([pid, p]) => [p.name].concat(names(pid)).some(n => norm(p.brand + n) === key))) return { error: 'Choose a product for the video by @' + user + '.' };
    if (out.some(o => o.id === id)) return { error: 'The video by @' + user + ' is in the list twice.' };
    const o = { id, user, brand: text(v.brand, 60), product: text(v.product, 120), text: text(v.text, 140) };
    if (v.cover) { if (!OWN.test(String(v.cover))) return { error: 'The thumbnail of the video by @' + user + ' could not be saved. Please upload it again.' }; o.cover = String(v.cover); }
    out.push(o);
  }
  d.tiktoks = out; write(d);
  return { ok: true };
}

/* a TikTok link -> { id, user }. Short links (vm.tiktok.com) are followed, only ever to tiktok.com. */
const TT = h => h === 'tiktok.com' || h.endsWith('.tiktok.com');
function head(u) {
  return new Promise(ok => {
    const r = https.request(u, { method: 'GET', timeout: 6000, headers: { 'User-Agent': 'Mozilla/5.0' } }, x => {
      const loc = x.headers.location; let body = ''; x.setEncoding('utf8');
      x.on('data', c => { if (body.length < 20000) body += c; else x.destroy(); });
      const end = () => ok({ status: x.statusCode, loc, body }); x.on('end', end); x.on('close', end);
    });
    r.on('timeout', () => r.destroy()); r.on('error', () => ok({ status: 0 })); r.end();
  });
}
async function checkTiktok(link) {
  let u; try { u = new URL(/^https?:/i.test(String(link).trim()) ? String(link).trim() : 'https://' + String(link).trim()); } catch (e) { return { error: 'Paste the full TikTok link.' }; }
  if (!TT(u.hostname.toLowerCase())) return { error: 'That is not a TikTok link.' };
  u.protocol = 'https:'; u.port = ''; u.username = ''; u.password = '';
  const find = x => /^\/@([\w.]{1,30})\/(?:video|photo)\/(\d{15,22})/.exec(x.pathname);
  let m = find(u);
  for (let i = 0; !m && i < 4; i++) {
    const r = await head(u); if (!r.loc) break;
    let n; try { n = new URL(r.loc, u); } catch (e) { break; }
    if (n.protocol !== 'https:' || !TT(n.hostname.toLowerCase())) break;
    u = n; m = find(u);
  }
  if (!m) return { error: 'The video could not be found from that link. On TikTok tap Share, then Copy link, and paste it here.' };
  const o = await head(new URL('https://www.tiktok.com/oembed?url=' + encodeURIComponent('https://www.tiktok.com/@' + m[1] + '/video/' + m[2])));
  if (o.status === 400 || o.status === 404) return { error: 'TikTok says this video is private or no longer there. Please choose another one.' };
  let title = ''; try { title = text(JSON.parse(o.body).title, 200); } catch (e) { /* TikTok did not answer: the link itself is still fine */ }
  return { ok: true, id: m[2], user: m[1], title, sure: o.status === 200 };
}
module.exports = { pub, saveTile, saveTiktoks, checkTiktok, KEYS };
