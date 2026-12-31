'use strict';
/**
 * Newria product ratings and reviews.
 *   GET  /api/reviews                    -> { summary: { <key>: { a: average, c: count } } }   (for the stars on every product)
 *   GET  /api/reviews?key=<key>          -> { avg, count, reviews: [...] }                      (one product)
 *   POST /api/reviews { action: 'add', key, rating, text }    signed-in customers (one review per product, sending again updates it)
 *   POST /api/reviews { action: 'delete', key, id }           the review's writer, or an admin
 * <key> = brand + product name, lower case, letters and numbers only (e.g. "beautyofjoseonglowserumpropolisniacinamide").
 * Reviews are saved in DATA_DIR/reviews.json. "Verified buyer" is shown when the writer has an order with that product.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { check } = require('./moderate');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'reviews.json');
const roles = require('./roles');
const edits = require('./products');
const isAdmin = roles.isAdmin;   /* owner or staff (see roles.js) */
const BAD = /\b(?:fuck|shit|bitch|asshole|bastard|slut|whore|dick(?!inson)|cunt|nigg|rape(?!seed)|kill yourself)\w*/i;
const norm = s => String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, '');

function read() {
  try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); return { reviews: d.reviews && typeof d.reviews === 'object' ? d.reviews : {} }; }
  catch (e) { return { reviews: {} }; }
}
function write(d) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(d));
  fs.renameSync(FILE + '.tmp', FILE);
}
const send = (res, code, body, extra) => { res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extra)); res.end(JSON.stringify(body)); };

/* the products on the website: only these can be reviewed */
let cat = { at: 0, keys: new Set() };
function products() {
  if (Date.now() - cat.at < 600e3 && cat.keys.size) return cat.keys;
  const file = fs.existsSync(path.join(__dirname, 'public', 'index.html')) ? path.join(__dirname, 'public', 'index.html') : path.join(__dirname, 'index.html');
  const keys = new Set();
  try { for (const m of fs.readFileSync(file, 'utf8').matchAll(/data-name="([^"]+)" data-brand="([^"]+)"/g)) keys.add(norm(m[2] + m[1])); } catch (e) {}
  cat = { at: Date.now(), keys };
  return keys;
}
function boughtIt(user, key) {
  try {
    const orders = require('./orders').read().orders, em = String(user.email || '').toLowerCase();
    return orders.some(o => (o.userId === String(user.id) || (em && o.email === em)) && o.status !== 'cancelled' && !require('./notify').isPending(o) &&
      (o.items || []).some(i => edits.alias(norm(i.brand + String(i.name).split(' · ')[0])) === key));
  } catch (e) { return false; }
}
function shortName(u) {
  const parts = String(u.name || u.firstName || 'Customer').trim().split(/\s+/);
  return parts[0] + (parts[1] ? ' ' + parts[1][0].toUpperCase() + '.' : '');
}
const stats = list => { const c = list.length, a = c ? Math.round(list.reduce((s, r) => s + r.rating, 0) / c * 10) / 10 : 0; return { a, c }; };

module.exports = async function handleReviews(req, res, user) {
  const url = new URL(req.url, 'http://x');
  try {
    if (req.method === 'GET') {
      if (url.searchParams.has('photo')) return edits.sendPhoto(res, url.searchParams.get('photo'));   /* a product photo the owner uploaded */
      const d = read(), key = edits.alias(norm(url.searchParams.get('key')));
      if (!key) {
        const summary = {};
        for (const [k, list] of Object.entries(d.reviews)) if (list.length) summary[k] = stats(list);
        return send(res, 200, { summary: edits.mirror(summary) }, { 'Cache-Control': 'public, max-age=60' });
      }
      const list = (d.reviews[key] || []).slice().sort((a, b) => b.at - a.at), s = stats(list), uid = user ? String(user.id) : '', adm = isAdmin(user);
      return send(res, 200, { avg: s.a, count: s.c, reviews: list.slice(0, 200).map(r => ({ id: r.id, name: r.name, rating: r.rating, text: r.text, at: r.at, verified: !!r.verified, mine: !!uid && r.uid === uid, canDelete: adm || (!!uid && r.uid === uid) })) });
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });

    let body;
    try {
      let raw = '';
      for await (const chunk of req) { raw += chunk; if (raw.length > 20000) return send(res, 413, { error: 'Review is too long.' }); }
      body = JSON.parse(raw || '{}');
    } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }

    if (!user) return send(res, 401, { error: 'Please log in to write a review.' });
    const key = edits.alias(norm(body.key));
    if (!key || !(products().has(key) || Object.values(edits.added()).some(a => norm(a.brand + a.name) === key))) return send(res, 404, { error: 'Product not found.' });

    if (body.action === 'add') {
      const rating = Number(body.rating), text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 600);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) return send(res, 400, { error: 'Please choose 1 to 5 stars.' });
      if (BAD.test(text)) { const why = 'Please remove the word "' + BAD.exec(text)[0] + '".'; require('./notify').rejected(String(user.id), 'Your product review', why); return send(res, 422, { error: why }); }
      if (text) {   // Newria AI checks the review (English only, about the product, nothing offensive); see moderate.js
        const v = await check('review', { text, product: String(body.name || '').slice(0, 160) });
        if (v.ok === false) { require('./notify').rejected(String(user.id), 'Your product review', v.reason); return send(res, 422, { error: v.reason }); }
      }
      const d = read(), list = d.reviews[key] = d.reviews[key] || [], uid = String(user.id);
      const old = list.find(r => r.uid === uid), r = { id: old ? old.id : crypto.randomUUID(), uid, name: shortName(user), rating, text, at: Date.now(), verified: boughtIt(user, key) };
      if (old) Object.assign(old, r); else list.push(r);
      write(d);
      return send(res, 200, { ok: true, ...stats(list) });
    }

    if (body.action === 'delete') {
      const d = read(), list = d.reviews[key] || [], r = list.find(x => x.id === body.id);
      if (!r) return send(res, 404, { error: 'Review not found.' });
      if (r.uid !== String(user.id) && !roles.isOwner(user)) return send(res, 403, { error: 'You can only delete your own review.' });
      d.reviews[key] = list.filter(x => x !== r);
      write(d);
      return send(res, 200, { ok: true, ...stats(d.reviews[key]) });
    }
    return send(res, 400, { error: 'Unknown action.' });
  } catch (e) {
    console.error('reviews error:', e);
    return send(res, 500, { error: 'Something went wrong. Please try again.' });
  }
};
