'use strict';
/**
 * Newria visitor counts for the admin "Visitors" card.
 *   POST /api/visit { page, src?, product?, phone? }   sent by the website (see nw-extras.js)
 *
 * No cookies and no outside company. Nothing that identifies a person is saved:
 *  - a visitor is counted once a day from a one way code made from the network address, the browser name and a secret
 *    that changes every day, so the same person cannot be followed from one day to the next;
 *  - only daily totals are kept (visitors, page views, where visits came from, opened products, phone or laptop);
 *  - the day's codes are thrown away when the day ends. Totals are kept for 90 days.
 * Saved in DATA_DIR/visits.json.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'visits.json');
const KEEP = 90;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|python|curl|wget|monitor|uptime/i;
const SOURCES = ['instagram', 'google', 'tiktok', 'facebook', 'whatsapp', 'direct', 'other'];

let data = null, dirty = false, timer = null;
function load() {
  if (data) return data;
  try { data = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { data = {}; }
  if (!data.days || typeof data.days !== 'object') data.days = {};
  if (!data.secret) { data.secret = crypto.randomBytes(24).toString('hex'); dirty = true; }
  return data;
}
function saveSoon() {
  dirty = true;
  if (timer) return;
  timer = setTimeout(() => {
    timer = null; if (!dirty) return; dirty = false;
    try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(data)); fs.renameSync(FILE + '.tmp', FILE); }
    catch (e) { console.error('Visits not saved:', e.message); }
  }, 5000);
  if (timer.unref) timer.unref();
}
/* Sri Lanka date, YYYY-MM-DD */
const dayOf = t => new Date(t + 5.5 * 3600e3).toISOString().slice(0, 10);
const clean = (s, n) => String(s || '').replace(/[^\w\- .:&+()']/g, '').trim().slice(0, n);

function record(req, body, ip) {
  const ua = String(req.headers['user-agent'] || '');
  if (!ua || BOT.test(ua)) return;
  const d = load(), today = dayOf(Date.now());
  /* a new day: drop yesterday's visitor codes and totals older than 90 days */
  if (d.today !== today) {
    d.today = today; d.seen = [];
    const keys = Object.keys(d.days).sort(); while (keys.length > KEEP) delete d.days[keys.shift()];
  }
  const day = d.days[today] = d.days[today] || { v: 0, pv: 0, src: {}, prod: {}, dev: { phone: 0, laptop: 0 } };
  const code = crypto.createHmac('sha256', d.secret + today).update(ip + '|' + ua).digest('base64').slice(0, 16);
  if (!Array.isArray(d.seen)) d.seen = [];
  if (!d.seen.includes(code)) {
    if (d.seen.length > 200000) return;   /* far beyond a real day: something is flooding the counter */
    d.seen.push(code); day.v++;
    day.dev[body.phone ? 'phone' : 'laptop']++;
  }
  if (body.page) day.pv++;
  if (body.src) { const s = SOURCES.includes(body.src) ? body.src : 'other'; day.src[s] = (day.src[s] || 0) + 1; }
  const prod = clean(body.product, 120);
  if (prod) { day.prod[prod] = (day.prod[prod] || 0) + 1; const k = Object.keys(day.prod); if (k.length > 3000) delete day.prod[k[0]]; }
  saveSoon();
}

/* totals for the last N days (Sri Lanka days), with orders placed in the same days */
function report(days, orders) {
  const d = load(), n = Math.max(1, Math.min(KEEP, days | 0 || 7)), list = [];
  for (let i = n - 1; i >= 0; i--) { const k = dayOf(Date.now() - i * 864e5); list.push([k, d.days[k] || null]); }
  const sum = { v: 0, pv: 0, src: {}, prod: {}, dev: { phone: 0, laptop: 0 } };
  list.forEach(([, x]) => {
    if (!x) return;
    sum.v += x.v; sum.pv += x.pv; sum.dev.phone += x.dev.phone || 0; sum.dev.laptop += x.dev.laptop || 0;
    Object.entries(x.src || {}).forEach(([k, c]) => { sum.src[k] = (sum.src[k] || 0) + c; });
    Object.entries(x.prod || {}).forEach(([k, c]) => { sum.prod[k] = (sum.prod[k] || 0) + c; });
  });
  const from = list[0][0], placed = (orders || []).filter(o => o && o.at && dayOf(new Date(o.at).getTime()) >= from).length;
  return {
    days: list.map(([k, x]) => ({ day: k, v: x ? x.v : 0 })),
    visitors: sum.v, views: sum.pv, orders: placed,
    sources: Object.entries(sum.src).sort((a, b) => b[1] - a[1]),
    products: Object.entries(sum.prod).sort((a, b) => b[1] - a[1]).slice(0, 10),
    devices: sum.dev
  };
}

module.exports = { record, report };
