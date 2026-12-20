'use strict';
/**
 * Newria badges: GET /api/badges (signed-in customers) -> { stats, earned: [key, ...] }
 * Counts what the customer has done across orders, reviews, stories and Community messages.
 * Once a badge is earned it is kept in badges.json, even if an old story or message is later removed.
 * The "Glow tracker" (skin diary) and "Glow queen" badges are worked out on the customer's own device.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'badges.json');
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf8')); } catch (e) { return d; } };
const write = d => { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(d)); fs.renameSync(FILE + '.tmp', FILE); };
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };

const RULES = {
  first_order: s => s.orders >= 1,
  reviewer: s => s.reviews >= 5,
  routine_pro: s => s.products >= 5,
  storyteller: s => s.stories >= 1,
  glow_streak: s => s.orders >= 3,
  community_pal: s => s.messages >= 10,
  sun_smart: s => s.sunscreens >= 2
};

module.exports = function badges(req, res, user) {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET only' });
  if (!user) return send(res, 401, { error: 'Please log in.' });
  const id = String(user.id), em = String(user.email || '').toLowerCase(), alt = String(user.id || user.email);

  const orders = (readJson('orders.json', { orders: [] }).orders || []).filter(o => (o.userId === id || (em && o.email === em)) && o.status !== 'cancelled');
  const names = new Set(); let sun = 0;
  orders.forEach(o => (o.items || []).forEach(i => {
    const n = String((i.brand || '') + ' ' + (i.name || '')).toLowerCase();
    names.add(n.replace(/ · .*$/, ''));
    if (/\bspf\b|\bsun\b|sunscreen|sun cream|sunblock/.test(n)) sun += Number(i.qty) || 1;
  }));
  const rv = readJson('reviews.json', { reviews: {} }).reviews || {};
  const reviews = Object.keys(rv).reduce((n, k) => n + (rv[k] || []).filter(r => r.uid === id).length, 0);
  const stories = (readJson('stories.json', { stories: [] }).stories || []).filter(s => s.uid === alt || s.uid === id).length;
  const messages = (readJson('community.json', { messages: [] }).messages || []).filter(m => m.uid === alt || m.uid === id).length;

  const d = readJson('badges.json', { users: {} }); d.users = d.users || {};
  const keep = d.users[id] = d.users[id] || { earned: {}, best: {} };
  const best = keep.best;
  const now = { orders: orders.length, products: names.size, sunscreens: sun, reviews, stories, messages };
  Object.keys(now).forEach(k => { best[k] = Math.max(best[k] || 0, now[k]); });   // counts never go backwards
  let changed = false;
  Object.keys(RULES).forEach(k => { if (!keep.earned[k] && RULES[k](best)) { keep.earned[k] = Date.now(); changed = true; } });
  if (changed || JSON.stringify(now) !== JSON.stringify(keep.last)) { keep.last = now; try { write(d); } catch (e) { console.error('badges save:', e.message); } }
  send(res, 200, { stats: best, earned: Object.keys(keep.earned) });
};
