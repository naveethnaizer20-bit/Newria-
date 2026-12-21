'use strict';
/**
 * Newria badges: GET /api/badges (signed-in customers) -> { stats, earned: [key, ...] }
 * Counts what the customer has done across orders, reviews, stories and Community messages.
 * A badge is only earned once the task is complete: orders must be delivered, and stories, reviews and
 * messages must be published (stories still waiting for approval do not count).
 * Once a badge is earned it is kept in badges.json, even if an old story or message is later removed.
 * "Never run out": 3 one tap reorders (orders.json, reorder: true; cancelled orders do not count).
 * The "Glow tracker" (skin diary) and "Glow queen" badges are worked out on the customer's own device.
 * Other customers can see a customer's earned badges (and their first name and month they joined) next to their
 * name in the Community and on stories, unless the customer turned this off (prefs.js badgesPublic).
 * Only badge names are shown, never the counts behind them.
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
  sun_smart: s => s.sunscreens >= 2,
  never_run_out: s => s.reorders >= 3
};
const ORDER = ['first_order', 'reviewer', 'routine_pro', 'storyteller', 'glow_streak', 'community_pal', 'sun_smart', 'glow_tracker', 'never_run_out', 'glow_queen'];   /* the game badge was removed with the game */

module.exports = function badges(req, res, user) {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET only' });
  if (!user) return send(res, 401, { error: 'Please log in.' });
  const r = compute(user);
  send(res, 200, { stats: r.stats, earned: r.earned });
};

function compute(user) {
  if (require('./roles').isAdmin(user)) return { stats: {}, earned: [] };   /* owner and staff accounts do not collect badges */
  const id = String(user.id), em = String(user.email || '').toLowerCase(), alt = String(user.id || user.email);

  const all = (readJson('orders.json', { orders: [] }).orders || []).filter(o => !o.test && (o.userId === id || (em && o.email === em)));
  const orders = all.filter(o => o.status === 'delivered');
  const reorders = all.filter(o => o.reorder && o.userId === id && o.status !== 'cancelled').length;
  const names = new Set(); let sun = 0;
  orders.forEach(o => (o.items || []).forEach(i => {
    const n = String((i.brand || '') + ' ' + (i.name || '')).toLowerCase();
    names.add(n.replace(/ · .*$/, ''));
    if (/\bspf\b|\bsun\b|sunscreen|sun cream|sunblock/.test(n)) sun += Number(i.qty) || 1;
  }));
  const rv = readJson('reviews.json', { reviews: {} }).reviews || {};
  const reviews = Object.keys(rv).reduce((n, k) => n + (rv[k] || []).filter(r => r.uid === id).length, 0);
  const stories = (readJson('stories.json', { stories: [] }).stories || []).filter(s => (s.uid === alt || s.uid === id) && s.approved !== false).length;
  const messages = (readJson('community.json', { messages: [] }).messages || []).filter(m => m.uid === alt || m.uid === id).length;

  const gu = (readJson('game.json', { users: {} }).users || {})[id] || {}, game = gu.best || 0, words = gu.wins || 0;
  const d = readJson('badges.json', { users: {} }); d.users = d.users || {};
  const keep = d.users[id] = d.users[id] || { earned: {}, best: {} };
  if (keep.v !== 2) { keep.earned = {}; keep.best = {}; keep.v = 2; }   // recount once: only completed and published tasks count
  const best = keep.best;
  const now = { orders: orders.length, products: names.size, sunscreens: sun, reviews, stories, messages, game, words, reorders };
  Object.keys(now).forEach(k => { best[k] = Math.max(best[k] || 0, now[k]); });   // counts never go backwards
  let changed = false;
  Object.keys(RULES).forEach(k => { if (!keep.earned[k] && RULES[k](best)) { keep.earned[k] = Date.now(); changed = true; } });
  if (changed || JSON.stringify(now) !== JSON.stringify(keep.last)) { keep.last = now; try { write(d); } catch (e) { console.error('badges save:', e.message); } }
  return { stats: best, earned: Object.keys(keep.earned).filter(k => k !== 'sun_catcher') };   /* the game and its badge were removed */
}

/* Badges other customers can see: { first, since, badges: [key, ...] } or null when hidden. Cached for a minute. */
const cache = new Map();
function publicFor(uid, users) {
  uid = String(uid || ''); if (!uid) return null;
  const c = cache.get(uid); if (c && Date.now() - c.at < 60e3) return c.v;
  let v = null;
  try {
    const u = (users || []).find(x => String(x.id) === uid || String(x.email || '') === uid);
    if (u) {
      let p = {}; try { p = require('./prefs').readUser(u.id); } catch (e) { /* no prefs yet */ }
      const R = require('./roles');
      if (p.badgesPublic !== false && !R.isAdmin(u) && !R.badgesHidden(u.id)) {   /* hidden by the customer, by the owner, or an admin account */
        const got = new Set(compute(u).earned);
        if (p.diary3) got.add('glow_tracker');
        if (ORDER.filter(k => k !== 'glow_queen').every(k => got.has(k))) got.add('glow_queen');
        const t = Number(u.createdAt) || Date.parse(u.createdAt) || 0;
        v = { badges: ORDER.filter(k => got.has(k)), since: t ? new Date(t).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : '' };
      }
    }
  } catch (e) { console.error('public badges:', e.message); }
  cache.set(uid, { at: Date.now(), v }); if (cache.size > 2000) cache.clear();
  return v;
}
module.exports.publicFor = publicFor;
