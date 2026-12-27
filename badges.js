'use strict';
/**
 * Newria badges: GET /api/badges (signed-in customers) -> { stats, earned: [key, ...] }
 * Counts what the customer has done across orders, reviews, stories and Community messages.
 * A badge is only earned once the task is complete: orders must be delivered, and stories, reviews and
 * messages must be published (stories still waiting for approval do not count).
 * Once a badge is earned it is kept in badges.json, even if an old story or message is later removed.
 * Every badge is also a challenge worth points (POINTS below, 2000 in total). The points are added once per account, to the
 * same balance as order points, the next time the customer's badges are loaded.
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
  never_run_out: s => s.reorders >= 3,
  glow_tracker: s => s.diary >= 1,
  buddy_up: s => s.buddy >= 1,
  week_glow: s => s.week >= 7,
  shelf_star: s => s.shelf >= 3,
  safety_first: s => s.nolist >= 1,
  sticker_hunter: s => s.found >= 1,
  big_basket: s => s.big >= 1,
  brand_explorer: s => s.brands >= 3,
  loyal_glow: s => s.orders >= 5,
  fortnight_glow: s => s.week >= 14,
  cat_parent: s => s.cat >= 1,
  link_visit: s => s.visits >= 1,
  link_visit3: s => s.visits >= 5,
  friend_join: s => s.joins >= 1,
  friend_join3: s => s.joins >= 3,
  friend_order: s => s.friendOrders >= 1,
  share_wa: s => s.openWa >= 1,
  share_ig: s => s.openIg >= 1,
  share_tt: s => s.openTt >= 1,
  share_fb: s => s.openFb >= 1,
  share_story: s => s.openStory >= 1
};
/* points for each challenge: 20 to 220 each, 2000 in total (the same numbers are in BADGES in index.html) */
const POINTS = { first_order: 40, reviewer: 40, routine_pro: 50, storyteller: 30, glow_streak: 80, community_pal: 30, sun_smart: 40,
  glow_tracker: 30, never_run_out: 70, buddy_up: 40, week_glow: 40, shelf_star: 30, safety_first: 30, sticker_hunter: 30, glow_queen: 150,
  link_visit: 50, link_visit3: 120, friend_join: 110, friend_join3: 200, friend_order: 220, share_wa: 60, share_ig: 60, share_tt: 60, share_fb: 60, share_story: 60, big_basket: 50, brand_explorer: 50, loyal_glow: 80, fortnight_glow: 60, cat_parent: 30 };
const NAMES = { first_order: 'First order', reviewer: 'Reviewer', routine_pro: 'Routine pro', storyteller: 'Storyteller', glow_streak: 'Glow streak', community_pal: 'Community pal', sun_smart: 'Sun smart',
  glow_tracker: 'Glow tracker', never_run_out: 'Never run out', buddy_up: 'Buddy up', week_glow: '7 day glow', shelf_star: 'Shelfie', safety_first: 'Safety first', sticker_hunter: 'Sticker hunter', glow_queen: 'Glow queen',
  link_visit: 'Spread the word', link_visit3: 'Buzz maker', friend_join: 'Friend finder', friend_join3: 'Glow squad', friend_order: 'Brand ambassador', share_wa: 'WhatsApp shout out', share_ig: 'Insta shout out', share_tt: 'TikTok shout out', share_fb: 'Facebook shout out', share_story: 'Story sharer', big_basket: 'Big basket', brand_explorer: 'Brand explorer', loyal_glow: 'Loyal glow', fortnight_glow: '14 day glow', cat_parent: 'Newria AI friend' };
/* the longest run of days in a row with a morning or night routine ticked (buddy.js) */
function longestRun(ticks) {
  const days = Object.keys(ticks || {}).filter(k => ticks[k] && (ticks[k].am || ticks[k].pm)).map(k => Math.round(Date.parse(k) / 864e5)).sort((a, b) => a - b);
  let best = 0, run = 0;
  days.forEach((d, i) => { run = i && d - days[i - 1] === 1 ? run + 1 : 1; best = Math.max(best, run); });
  return best;
}
const ORDER = ['first_order', 'reviewer', 'routine_pro', 'storyteller', 'glow_streak', 'community_pal', 'sun_smart', 'glow_tracker', 'never_run_out', 'buddy_up', 'week_glow', 'shelf_star', 'safety_first', 'sticker_hunter', 'big_basket', 'brand_explorer', 'loyal_glow', 'fortnight_glow', 'cat_parent', 'link_visit', 'link_visit3', 'friend_join', 'friend_join3', 'friend_order', 'share_wa', 'share_ig', 'share_tt', 'share_fb', 'share_story', 'glow_queen'];   /* the game badge was removed with the game */

module.exports = function badges(req, res, user) {
  if (req.method !== 'GET') return send(res, 405, { error: 'GET only' });
  if (!user) return send(res, 401, { error: 'Please log in.' });
  const r = compute(user);
  let challengePoints = 0;
  try {
    const O = require('./orders');
    r.earned.forEach(k => { if (POINTS[k]) O.awardChallenge(String(user.id), k, POINTS[k], NAMES[k]); });
    const mine = (O.readPts().users[String(user.id)] || {}).challenges || {};
    challengePoints = Object.keys(mine).reduce((n, k) => n + (mine[k].p || 0), 0);
  } catch (e) { console.error('challenge points:', e.message); }
  send(res, 200, { stats: r.stats, earned: r.earned, challengePoints });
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
  let p = {}; try { p = require('./prefs').readUser(user.id); } catch (e) { /* no settings yet */ }
  const bu = (readJson('buddy.json', { users: {} }).users || {})[id] || {};
  const d = readJson('badges.json', { users: {} }); d.users = d.users || {};
  const keep = d.users[id] = d.users[id] || { earned: {}, best: {} };
  if (keep.v !== 2) { keep.earned = {}; keep.best = {}; keep.v = 2; }   // recount once: only completed and published tasks count
  const best = keep.best;
  const now = { orders: orders.length, products: names.size, sunscreens: sun, reviews, stories, messages, game, words, reorders,
    diary: p.diary3 ? 1 : 0, buddy: bu.buddy ? 1 : 0, week: longestRun(bu.ticks), shelf: (p.opened || []).length, nolist: (p.nolist || []).length, found: (p.found || []).length };
  now.big = orders.some(o => Number(o.subtotal) > 15000) ? 1 : 0;
  now.brands = new Set(orders.reduce((a, o) => a.concat((o.items || []).map(i => String(i.brand || '').toLowerCase())), []).filter(Boolean)).size;
  now.cat = p.catname ? 1 : 0;
  Object.assign(now, require('./refer').stats(id, readJson('orders.json', { orders: [] }).orders));
  Object.keys(now).forEach(k => { best[k] = Math.max(best[k] || 0, now[k]); });   // counts never go backwards
  let changed = false;
  Object.keys(RULES).forEach(k => { if (!keep.earned[k] && RULES[k](best)) { keep.earned[k] = Date.now(); changed = true; } });
  if (!keep.earned.glow_queen && ORDER.every(k => k === 'glow_queen' || keep.earned[k])) { keep.earned.glow_queen = Date.now(); changed = true; }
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
