'use strict';
/**
 * Shop settings the owner changes in the Admin dashboard (DATA_DIR/settings.json) and the admin activity list (DATA_DIR/activity.json).
 * A setting that was never saved leaves the website's own value (CHECKOUT_CONFIG in index.html) in place.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const rj = (n, def) => { try { return JSON.parse(fs.readFileSync(path.join(DATA_DIR, n), 'utf8')); } catch (e) { return def; } };
const wj = (n, d) => { fs.mkdirSync(DATA_DIR, { recursive: true }); const f = path.join(DATA_DIR, n); fs.writeFileSync(f + '.tmp', JSON.stringify(d, null, 1)); fs.renameSync(f + '.tmp', f); };
const text = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const digits = v => String(v || '').replace(/\D/g, '');

let users = () => [];
const settings = () => rj('settings.json', {});

/* what every visitor's page may know */
function publicSettings() {
  const s = settings(), out = {};
  if (s.pause && s.pause.on) out.pause = s.pause.message || 'We are not taking new orders right now. Please check back soon.';
  if (s.banner && s.banner.on && s.banner.text) out.banner = s.banner.text;
  if (s.delivery) out.delivery = s.delivery;
  if (s.codes) out.codes = s.codes;
  if (s.cod === false) out.cod = false;
  if (s.bank === false) out.bank = false;
  if (s.bankInfo && Object.values(s.bankInfo).some(Boolean)) out.bankInfo = s.bankInfo;
  if (s.whatsapp) out.whatsapp = s.whatsapp;
  return out;
}

/* returns '' or the reason this order cannot be taken. Owner and staff test orders are always allowed. */
function canOrder({ email, phone, method, user, test }) {
  if (test) return '';
  const s = settings();
  if (s.pause && s.pause.on) return publicSettings().pause;
  if (method === 'cod' && s.cod === false) return 'Cash on delivery is not available right now. Please choose another payment method.';
  if (method === 'bank' && s.bank === false) return 'Bank transfer is not available right now. Please choose another payment method.';
  const em = String(email || '').trim().toLowerCase(), ph = digits(phone).slice(-9);
  const stopped = users().some(u => u.suspended && ((user && String(u.id) === String(user.id)) || (em && u.email === em) || (ph.length === 9 && digits(u.phone).slice(-9) === ph)));
  return stopped ? 'We cannot take this order. Please contact Newria.' : '';
}

function saveSettings(b) {
  const num = v => Math.round(Number(v));
  const colombo = num(b.colombo), other = num(b.other), freeOver = num(b.freeOver);
  if (![colombo, other].every(n => n >= 0 && n <= 20000)) return { error: 'Delivery fees must be between 0 and 20,000.' };
  if (!(freeOver >= 1000 && freeOver <= 10000000)) return { error: 'Free delivery must start at 1,000 or more.' };
  const codes = {};
  for (const row of (Array.isArray(b.codes) ? b.codes : []).slice(0, 30)) {
    const code = String((row || [])[0] || '').trim().toUpperCase(), pct = num((row || [])[1]);
    if (!code) continue;
    if (!/^[A-Z0-9%_-]{3,30}$/.test(code)) return { error: 'A code needs 3 to 30 letters or numbers with no spaces: ' + text(code, 30) };
    if (!(pct >= 1 && pct <= 90)) return { error: 'The percentage for ' + code + ' must be between 1 and 90.' };
    codes[code] = pct;
  }
  if (b.cod === false && b.bank === false) return { error: 'Keep at least one payment method on.' };
  let whatsapp = digits(b.whatsapp).replace(/^0/, '94');
  if (whatsapp && !/^\d{9,15}$/.test(whatsapp)) return { error: 'Please check the WhatsApp number.' };
  const bi = b.bankInfo || {};
  const s = {
    pause: { on: b.pauseOn === true, message: text(b.pauseMessage, 200) },
    banner: { on: b.bannerOn === true, text: text(b.bannerText, 160) },
    delivery: { colombo, other, freeOver }, codes, cod: b.cod !== false, bank: b.bank !== false, whatsapp,
    bankInfo: { bank: text(bi.bank, 60), accountName: text(bi.accountName, 80), accountNumber: text(bi.accountNumber, 40), branch: text(bi.branch, 60) }
  };
  wj('settings.json', s);
  return { settings: s };
}

function log(by, what) {
  try {
    const d = rj('activity.json', { list: [] });
    d.list = (d.list || []).concat({ at: Date.now(), by: String(by || ''), what: text(what, 200) }).slice(-500);
    wj('activity.json', d);
  } catch (e) { console.error('activity log:', e.message); }
}
const activity = () => (rj('activity.json', { list: [] }).list || []).slice(-100).reverse();

/* a spreadsheet file; a value starting with = + - @ is kept as text so it cannot run as a formula */
const csv = rows => '\ufeff' + rows.map(r => r.map(v => { let t = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return '"' + t.replace(/"/g, '""') + '"'; }).join(',')).join('\r\n');

module.exports = { setup(getUsers) { users = getUsers; }, settings, publicSettings, saveSettings, canOrder, log, activity, csv, text };
