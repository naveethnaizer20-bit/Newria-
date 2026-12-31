'use strict';
/**
 * Morning summary email to the owner (the shop email, see mail.js).
 * Every day at 8am Sri Lanka time: new orders in the last 24 hours, payments waiting to be checked,
 * orders waiting to be packed or sent, return and cancel requests, and products running low or out of stock.
 * Sent once a day; the day it was last sent is kept in DATA_DIR/morning.json. Only goes to the owner, never to customers.
 */
const fs = require('fs');
const path = require('path');
const mail = require('./mail');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'morning.json');
const HOUR = Number(process.env.MORNING_HOUR) >= 0 && Number(process.env.MORNING_HOUR) <= 23 ? Number(process.env.MORNING_HOUR) : 8;
const LOW = 3;   /* "running low" at this many or fewer */

const rj = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return d; } };
const day = t => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' });
const hourNow = () => Number(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Colombo', hour: '2-digit', hour12: false }));
const money = n => 'LKR ' + Math.round(Number(n) || 0).toLocaleString('en-US');

function build() {
  const now = Date.now(), orders = (rj(path.join(DATA_DIR, 'orders.json'), {}).orders || []).filter(o => !o.test);
  const fresh = orders.filter(o => now - o.at < 864e5 && o.status !== 'cancelled' && o.kind !== 'voucher' && !require('./notify').isPending(o));
  const bankWait = orders.filter(o => o.method === 'bank' && !o.paid && o.status !== 'cancelled');
  const slips = bankWait.filter(o => o.slips && o.slips.length);
  const toSend = orders.filter(o => o.kind !== 'voucher' && !require('./notify').isPending(o) && (o.status === 'placed' || o.status === 'confirmed' || o.status === 'packed'));
  const requests = orders.filter(o => o.request && o.request.state === 'open');
  const st = rj(path.join(DATA_DIR, 'stock.json'), {}), stock = st.stock || {}, wait = st.wait || {};
  const low = Object.keys(stock).filter(k => !/^(avw|mkav)/.test(k) && typeof stock[k] === 'number' && stock[k] > 0 && stock[k] <= LOW);
  const out = Object.keys(stock).filter(k => !/^(avw|mkav)/.test(k) && stock[k] === 0);
  const names = {};
  orders.forEach(o => (o.items || []).forEach(i => { names[String((i.brand || '') + String(i.name || '').split(' · ')[0]).toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, '')] = (i.brand ? i.brand + ' ' : '') + String(i.name || '').split(' · ')[0]; }));
  Object.values(wait).forEach(list => (list || []).forEach(w => { if (w && w.product) { const k = String(w.product).toLowerCase().replace(/[^a-z0-9]/g, ''); if (!names[k]) names[k] = w.product; } }));
  const nice = k => names[k] || k;

  const lines = ['Good morning! Here is your Newria summary for ' + new Date().toLocaleDateString('en-GB', { timeZone: 'Asia/Colombo', weekday: 'long', day: 'numeric', month: 'long' }) + '.', ''];
  lines.push('🛍️ New orders in the last 24 hours: ' + fresh.length + (fresh.length ? ' (' + money(fresh.reduce((x, o) => x + (o.total || 0), 0)) + ')' : ''));
  lines.push('🔴 Bank transfers waiting to be confirmed: ' + bankWait.length + (slips.length ? ' (' + slips.length + ' with a slip to check)' : ''));
  bankWait.slice(0, 8).forEach(o => lines.push('   ' + o.no + ' · ' + money(o.total) + ' · ' + String((o.shipping || {}).name || '').slice(0, 40)));
  lines.push('📦 Orders to pack or send: ' + toSend.length);
  toSend.slice(0, 10).forEach(o => lines.push('   ' + o.no + ' · ' + ({ placed: 'Order placed', confirmed: 'Confirmed', packed: 'Packed' }[o.status]) + ' · ' + (o.method === 'cod' ? 'Cash on delivery' : o.paid ? 'Paid' : 'Bank transfer')));
  if (toSend.length > 10) lines.push('   and ' + (toSend.length - 10) + ' more');
  lines.push('↩️ Return and cancel requests waiting: ' + requests.length);
  requests.slice(0, 6).forEach(o => lines.push('   ' + o.no + ' · ' + (o.request.type === 'cancel' ? 'Cancel' : 'Return')));
  lines.push('📉 Running low (' + LOW + ' or fewer left): ' + (low.length ? low.slice(0, 12).map(k => nice(k) + ' (' + stock[k] + ')').join(', ') : 'none'));
  lines.push('⛔ Out of stock: ' + (out.length ? out.slice(0, 12).map(k => nice(k) + (wait[k] && wait[k].length ? ' (' + wait[k].length + ' waiting)' : '')).join(', ') : 'none'));
  /* a reminder to keep a copy of the shop somewhere other than the server (the daily backups live on the same disk) */
  const lastDl = rj(path.join(DATA_DIR, 'backup-log.json'), {}).last || 0;
  if (now - lastDl > 7 * 864e5) lines.push('💾 ' + (lastDl ? 'Your last backup download was ' + Math.floor((now - lastDl) / 864e5) + ' days ago.' : 'You have not downloaded a backup yet.') + ' Please download one in Admin › Downloads and keep it somewhere private, like your own Google Drive.');
  lines.push('', 'Open the Admin dashboard in My profile to take care of these.');
  return { lines, counts: { fresh: fresh.length, bank: bankWait.length, toSend: toSend.length, requests: requests.length, low: low.length, out: out.length } };
}

let busy = false;
async function check(force) {
  if (busy) return false;
  const today = day(Date.now()), last = rj(FILE, {}).day || '';
  if (!force && (last === today || hourNow() < HOUR)) return false;
  busy = true;
  try {
    const { lines } = build();
    const ok = await mail.owner('Newria morning summary', lines);
    if (ok || !force) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(FILE + '.tmp', JSON.stringify({ day: today, at: Date.now(), sent: !!ok })); fs.renameSync(FILE + '.tmp', FILE);
    }
    return ok;
  } catch (e) { console.error('morning summary', e.message); return false; } finally { busy = false; }
}
function start() {
  setTimeout(() => check(false), 90e3).unref();
  setInterval(() => check(false), 10 * 60e3).unref();
}
module.exports = { start, check, build };
