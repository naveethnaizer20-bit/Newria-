'use strict';
/**
 * Newria store server: serves the website and provides account APIs.
 *   POST /api/register-code    emails a 6-digit code to confirm the email before an account is created
 *   POST /api/register         create account (+ logs in); needs the emailed code
 *   POST /api/login            log in (remember = long-lived session)
 *   POST /api/logout
 *   GET  /api/me               current logged-in user
 *   POST /api/forgot-password  emails a reset link
 *   POST /api/reset-password   sets a new password using the emailed token
 *   GET  /api/backup           admin: download all store data as one file
 *   POST /api/change-password  logged-in customer changes password (needs the current password)
 * Data is stored in ./data/db.json (passwords are scrypt-hashed, tokens are hashed).
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');

// ---- tiny .env loader (no extra dependency) ----
try {
  fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/).forEach(line => {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  });
} catch (e) { /* no .env file */ }

const datastore = require('./datastore');     // the Newria database: all store data files are kept in DATA_DIR/newria.db (see datastore.js)

const handleNews = require('./news');          // daily brand headlines for the home page (see news.js)
const monitor = require('./monitor');          // Newria AI staff: checks the shop every 10 minutes and emails problems (see monitor.js)

const PORT = Number(process.env.PORT) || 3000;
const BASE_URL = (process.env.BASE_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');
// Serve the site from ./public when it has an index.html (the newest copy lives there); otherwise fall back to the folder next to server.js
const PUBLIC_DIR = fs.existsSync(path.join(__dirname, 'public', 'index.html')) ? path.join(__dirname, 'public') : __dirname;
const PRIVATE_NAMES = new Set(['admin.js', 'admin.json', 'roles.js', 'server.js', 'data', 'db.json', '.env', '.git', 'node_modules', 'package.json', 'package-lock.json', 'render.yaml', 'news.js', 'stories-server.js', 'stories.json', 'community.js', 'community.json', 'newria-ai.js', 'ai-admin.js', 'asked.json', 'orders.js', 'orders.json', 'slips.js', 'slips', 'reviews.js', 'reviews.json', 'stock.js', 'stock.json', 'loyalty.json', 'monitor.js', 'moderate.js', 'badges.js', 'badges.json', 'weather.js', 'prefs.js', 'prefs.json', 'stickers.js', 'stickers.json', 'buddy.js', 'buddy.json', 'game.js', 'game.json', 'datastore.js', 'morning.js', 'morning.json', 'vouchers.js', 'vouchers.json', 'homeparts.js', 'homeparts.json', 'sitedit.js', 'site.json', 'videos', 'costs.json', 'backup-log.json', 'newria.db', 'newria.db-wal', 'newria.db-shm']);
const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');   // set DATA_DIR to a persistent disk so accounts survive redeploys
const DB_FILE = path.join(DATA_DIR, 'db.json');
const SESSION_SHORT = 0;                       // browser-session cookie
const SESSION_LONG = 30 * 24 * 3600 * 1000;    // "Save this login information": 30 days
const SESSION_MAX_SHORT = 12 * 3600 * 1000;    // server-side cap for non-remembered sessions
const RESET_TTL = 60 * 60 * 1000;              // reset link valid 1 hour
const CODE_TTL = 10 * 60 * 1000;               // email verification code valid 10 minutes
const CODE_TRIES = 5;                          // wrong guesses allowed per code

// ---- mail ----
// Two ways to send (the API route is needed on hosts that block SMTP ports, e.g. Render free plan):
//   1) Brevo web API  -> set BREVO_API_KEY (+ MAIL_FROM), sends over HTTPS port 443
//   2) SMTP           -> set SMTP_HOST, SMTP_USER, SMTP_PASS
let transporter = null;
const apiReady = !!process.env.BREVO_API_KEY;
const smtpReady = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
if (!apiReady && smtpReady) {
  const nodemailer = require('nodemailer');
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    secure: String(process.env.SMTP_SECURE || 'true') === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
}
function parseFrom() {
  const raw = (process.env.MAIL_FROM || process.env.SMTP_USER || '').trim();
  const m = raw.match(/^"?([^"<]*?)"?\s*<([^>]+)>$/);
  return m ? { name: m[1].trim() || 'Newria', email: m[2].trim() } : { name: 'Newria', email: raw };
}
async function sendMail(to, subject, text, html) {
  if (apiReady) {
    const r = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: parseFrom(), to: [{ email: to }], subject, textContent: text, htmlContent: html })
    });
    if (!r.ok) throw new Error('Brevo API ' + r.status + ' ' + (await r.text()).slice(0, 200));
    return;
  }
  if (!transporter) {
    console.log('\n[DEV MODE: email not configured, email NOT sent]\nTo: %s\nSubject: %s\n%s\n', to, subject, text);
    return;
  }
  await transporter.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text, html });
}

// ---- notify the shop by email when a customer creates an account ----
const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || 'newria.lk@gmail.com';
function notifyNewAccount(user) {
  if (!NOTIFY_EMAIL) return;
  const when = new Date(user.createdAt).toLocaleString('en-GB', { timeZone: 'Asia/Colombo', hour12: true }) + ' (Sri Lanka time)';
  sendMail(NOTIFY_EMAIL, 'New Newria account created: ' + user.name,
    `A new customer just created an account.\n\nName: ${user.name}\nEmail: ${user.email}\nContact number: ${user.phone || '-'}\nCreated: ${when}`,
    `<p>A new customer just created an account.</p><p><b>Name:</b> ${esc(user.name)}<br><b>Email:</b> ${esc(user.email)}<br><b>Contact number:</b> ${esc(user.phone || '-')}<br><b>Created:</b> ${esc(when)}</p>`
  ).catch(err => console.error('New-account notification failed:', err.message));
}

require('./mail').setup(sendMail, BASE_URL, NOTIFY_EMAIL);   // order, request and back in stock emails (see mail.js)

const control = require('./control');   // shop settings and admin activity (see control.js)

// ---- storage (atomic JSON file) ----
fs.mkdirSync(DATA_DIR, { recursive: true });
let db = { users: [], sessions: [], resets: [], codes: [] };
try { db = Object.assign(db, JSON.parse(fs.readFileSync(DB_FILE, 'utf8'))); } catch (e) { /* first run */ }
function save() {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DB_FILE);
}
// ---- backups: one file with all store data, and an automatic private copy every day ----
const BACKUP_DIR = path.join(DATA_DIR, 'backups');   // inside the private data folder, never served to the website
const KEEP_DAYS = 14;
function backupData() {
  const out = { app: 'Newria', made: new Date().toISOString(), files: {} };
  let names = []; try { names = fs.readdirSync(DATA_DIR).filter(n => n.endsWith('.json') && n !== 'monitor-state.json'); } catch (e) {}
  for (const n of names) {
    try {
      const d = JSON.parse(fs.readFileSync(path.join(DATA_DIR, n), 'utf8'));
      if (n === 'db.json') { delete d.sessions; delete d.resets; delete d.codes; }   // log-ins and one-time codes are not needed in a backup
      out.files[n] = d;
    } catch (e) { console.error('backup skip', n, e.message); }
  }
  return out;
}
/* when the owner last downloaded a backup (the morning summary reminds them after 7 days) */
function backupDownloaded() { try { fs.writeFileSync(path.join(DATA_DIR, 'backup-log.json.tmp'), JSON.stringify({ last: Date.now() })); fs.renameSync(path.join(DATA_DIR, 'backup-log.json.tmp'), path.join(DATA_DIR, 'backup-log.json')); } catch (e) { /* only a reminder */ } }
function dailyBackups() {
  let list = []; try { list = fs.readdirSync(BACKUP_DIR).map(n => /^newria-backup-(\d{4}-\d{2}-\d{2}(-before-restore-\d{6})?)\.json$/.exec(n)).filter(Boolean).map(m => m[1]); } catch (e) { /* none yet */ }
  return list.sort().reverse().map(d => { let size = 0; try { size = fs.statSync(path.join(BACKUP_DIR, 'newria-backup-' + d + '.json')).size; } catch (e) {} return { day: d, size, before: /before-restore/.test(d) }; });
}
const BACKUP_ID = /^\d{4}-\d{2}-\d{2}(-before-restore-\d{6})?$/;
/* Restore: put the shop back to a saved backup (owner only, asked twice in the admin).
   First a copy of the shop as it is now is saved ("before restore"), so a restore can itself be undone.
   Every data file in the backup is written back; files that are not in the backup are left as they are.
   Accounts come back from the backup but everyone stays signed in (log-ins are not in backups). */
function restoreBackup(id, by) {
  if (!BACKUP_ID.test(id)) return { error: 'Unknown backup.' };
  const f = path.join(BACKUP_DIR, 'newria-backup-' + id + '.json');
  let b; try { b = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return { error: 'That backup could not be read.' }; }
  if (!b || b.app !== 'Newria' || !b.files || typeof b.files !== 'object') return { error: 'That file is not a Newria backup.' };
  const names = Object.keys(b.files).filter(n => /^[\w.-]+\.json$/.test(n) && !['monitor-state.json', 'backup-log.json'].includes(n));
  if (!names.length) return { error: 'That backup is empty.' };
  const stamp = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Colombo' }).replace(/\D/g, '');   /* YYYYMMDDHHMMSS */
  const before = stamp.slice(0, 4) + '-' + stamp.slice(4, 6) + '-' + stamp.slice(6, 8) + '-before-restore-' + stamp.slice(8, 14);
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const bf = path.join(BACKUP_DIR, 'newria-backup-' + before + '.json');
  fs.writeFileSync(bf + '.part', JSON.stringify(backupData())); fs.renameSync(bf + '.part', bf);
  for (const n of names) {
    let data = b.files[n];
    if (n === 'db.json') {
      data = Object.assign({ users: [], sessions: [], resets: [], codes: [] }, data, { sessions: db.sessions, resets: db.resets, codes: db.codes });
      db = data;   /* the accounts the server keeps in memory */
    }
    const target = path.join(DATA_DIR, n);
    fs.writeFileSync(target + '.tmp', JSON.stringify(data, null, n === 'db.json' ? 2 : 0)); fs.renameSync(target + '.tmp', target);
  }
  control.log(by, 'Restored the shop from the backup of ' + id + ' (saved the shop first as ' + before + ')');
  return { ok: true, files: names.length, before };
}
function dailyBackup() {
  try {
    const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' });
    const f = path.join(BACKUP_DIR, 'newria-backup-' + day + '.json');
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    if (!fs.existsSync(f)) { fs.writeFileSync(f + '.part', JSON.stringify(backupData())); fs.renameSync(f + '.part', f); }
    const old = new Date(Date.now() - KEEP_DAYS * 864e5).toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' });
    dailyBackups().forEach(b => { if (b.day.slice(0, 10) < old) { try { fs.unlinkSync(path.join(BACKUP_DIR, 'newria-backup-' + b.day + '.json')); } catch (e) { /* gone */ } } });
  } catch (e) { console.error('daily backup', e.message); }
}
setTimeout(dailyBackup, 60e3).unref();             // a minute after the server starts
setInterval(dailyBackup, 3600e3).unref();          // then checked every hour: one backup per Sri Lanka day, the last 14 days kept

function cleanup() {
  const now = Date.now();
  db.sessions = db.sessions.filter(s => s.expires > now);
  db.resets = db.resets.filter(r => r.expires > now && !r.used);
  db.codes = (db.codes || []).filter(c => c.expires > now);
}

control.setup(() => db.users);

// the "reset your password" email (the customer asks for it, or the owner sends it from the dashboard)
async function sendReset(user) {
  const email = user.email;
  const token = crypto.randomBytes(32).toString('hex');
  db.resets = db.resets.filter(r => r.userId !== user.id);      // only the latest link works
  db.resets.push({ hash: sha256(token), userId: user.id, expires: Date.now() + RESET_TTL, used: false });
  save();
  const link = `${BASE_URL}/?reset=${token}`;
  await sendMail(email, 'Reset your Newria password',
    `Hi ${user.name},\n\nWe received a request to reset your password. Open this link within 1 hour:\n\n${link}\n\nIf you did not ask for this, you can ignore this email; your password will not change.`,
    `<p>Hi ${esc(user.name)},</p><p>We received a request to reset your password. This link is valid for 1 hour:</p>` +
    `<p><a href="${esc(link)}" style="display:inline-block;background:#1d1d1f;color:#fff;padding:12px 22px;border-radius:24px;text-decoration:none">Reset password</a></p>` +
    `<p style="color:#777;font-size:13px">Or paste this into your browser:<br>${esc(link)}</p>` +
    `<p style="color:#777;font-size:13px">If you did not ask for this, ignore this email; your password will not change.</p>`);
}

// remove an account and its log ins (used by the owner's "Delete customer data" in admin.js)
function dropUser(id) {
  db.users = db.users.filter(u => u.id !== id);
  db.sessions = db.sessions.filter(s => s.userId !== id);
  db.resets = db.resets.filter(r => r.userId !== id);
  save();
  require('./notify').forget(String(id));
  require('./messages').forget(String(id));
}
// the games were removed: delete their old data file
try { fs.unlinkSync(path.join(DATA_DIR, 'game.json')); } catch (e) { /* already gone */ }

// ---- crypto helpers ----
const sha256 = v => crypto.createHash('sha256').update(v).digest('hex');
function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64);
  return salt.toString('hex') + ':' + hash.toString('hex');
}
function verifyPassword(pw, stored) {
  const [saltHex, hashHex] = String(stored || '').split(':');
  if (!saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(pw, Buffer.from(saltHex, 'hex'), expected.length);
  return crypto.timingSafeEqual(expected, actual);
}
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || process.env.NOTIFY_EMAIL || 'newria.lk@gmail.com').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
const roles = require('./roles');   /* owner (ADMIN_EMAILS) and staff added in the admin dashboard */
const publicUser = u => ({ id: u.id, name: u.name, email: u.email, phone: u.phone || '', isAdmin: roles.isAdmin(u), role: roles.role(u) });
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---- simple rate limiting (per IP + route) ----
const hits = new Map();
function limited(key, max, windowMs) {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter(t => now - t < windowMs);
  arr.push(now); hits.set(key, arr);
  return arr.length > max;
}
setInterval(() => { const now = Date.now(); for (const [k, v] of hits) if (!v.some(t => now - t < 3600e3)) hits.delete(k); }, 600e3).unref();

// ---- http helpers ----
// each visitor's own address (behind Render's proxy the socket address is the same for everyone)
const clientIp = require('./ip');
function send(res, status, obj, headers) {
  const body = JSON.stringify(obj);
  res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, headers));
  res.end(body);
}
function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 20000) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString() || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || '').split(';').forEach(p => { const i = p.indexOf('='); if (i > 0) { try { out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim()); } catch (e) { /* a broken cookie is ignored */ } } });
  return out;
}
function cookieHeader(token, maxAgeMs) {
  const secure = BASE_URL.startsWith('https://') ? '; Secure' : '';
  const age = maxAgeMs === null ? '; Max-Age=0' : (maxAgeMs > 0 ? `; Max-Age=${Math.floor(maxAgeMs / 1000)}` : '');
  return `sid=${token}; Path=/; HttpOnly; SameSite=Lax${age}${secure}`;
}
function currentUser(req) {
  const sid = parseCookies(req).sid; if (!sid) return null;
  const h = sha256(sid), now = Date.now();
  const s = db.sessions.find(x => x.hash === h && x.expires > now);
  const u = s ? db.users.find(u => u.id === s.userId) : null;
  if (u && !u.suspended && roles.isAdmin(u)) {   /* remember the devices that have admin access (shown in the owner safe) */
    const ua = String(req.headers['user-agent'] || '').slice(0, 200), ip = clientIp(req);
    if (s.ua !== ua || s.ip !== ip || now - (s.seen || 0) > 600e3) { s.ua = ua; s.ip = ip; s.seen = now; save(); }
  }
  return u && !u.suspended ? u : null;
}
function adminSessions(req) {
  const mine = sha256(parseCookies(req).sid || ''), now = Date.now();
  return db.sessions.filter(x => x.expires > now).map(x => [x, db.users.find(u => u.id === x.userId)]).filter(p => p[1] && roles.isAdmin(p[1]))
    .map(([x, u]) => ({ id: x.hash.slice(0, 16), email: u.email, role: roles.role(u), device: x.ua || '', ip: x.ip || '', seen: x.seen || 0, current: x.hash === mine }))
    .sort((a, b) => b.seen - a.seen);
}
function revokeSession(id, req) {
  const mine = sha256(parseCookies(req).sid || '');
  const s = id.length === 16 && db.sessions.find(x => x.hash.startsWith(id) && x.hash !== mine);
  const u = s && db.users.find(u => u.id === s.userId);
  if (!u || !roles.isAdmin(u)) return '';
  db.sessions = db.sessions.filter(x => x !== s); save();
  return u.email;
}
function startSession(user, remember) {
  const token = crypto.randomBytes(32).toString('hex');
  const ttl = remember ? SESSION_LONG : SESSION_MAX_SHORT;
  db.sessions.push({ hash: sha256(token), userId: user.id, expires: Date.now() + ttl });
  return cookieHeader(token, remember ? SESSION_LONG : SESSION_SHORT);
}
function sameOrigin(req) {
  const o = req.headers.origin; if (!o) return true;
  try { return new URL(o).host === req.headers.host; } catch (e) { return false; }
}

// ---- API ----
async function api(req, res, route) {
  const ip = clientIp(req);
  if (req.method === 'POST' && !sameOrigin(req)) return send(res, 403, { error: 'Request blocked.' });
  cleanup();

  if (route === 'shop.js' && req.method === 'GET') {   // the owner's shop settings, read by every page as it loads
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end('window.NEWRIA_SHOP=' + JSON.stringify(control.publicSettings()) + ';');
  }
  if (route === 'news' && req.method === 'GET') return handleNews(req, res, send);
  if (route === 'visit' && req.method === 'POST') {   // cookie free visitor counts for the admin Visitors card (see visits.js)
    if (limited('visit:' + ip, 600, 3600e3)) return send(res, 200, { ok: true });
    let body; try { body = await readJson(req); } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }
    try { if (!roles.isAdmin(currentUser(req))) require('./visits').record(req, body || {}, ip); }   /* the Newria team's own visits are not counted */ catch (e) { console.error('visit:', e.message); }
    return send(res, 200, { ok: true });
  }
  if (route === 'subscribe' && req.method === 'POST') {   // email sign up box above the footer (see extras.js); { email, remove? }
    if (limited('sub:' + ip, 10, 3600e3)) return send(res, 429, { error: 'Too many tries. Please try again later.' });
    let body; try { body = await readJson(req); } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }
    const ex = require('./extras'), r = body && body.remove ? ex.unsubscribe(body.email) : ex.subscribe(body && body.email);
    return send(res, r.error ? 400 : 200, r);
  }
  if (route === 'stories') return require('./stories-server')(req, res, currentUser(req), () => db.users);   // stories + Latest news (guests allowed, user is null)
  if (route === 'community') return require('./community')(req, res, currentUser(req), () => db.users);   // Newria Community channel
  if (route === 'newria-ai') return require('./newria-ai')(req, res, currentUser(req));   // Newria AI chat brain (OpenAI first, Gemini as the backup; see newria-ai.js)
  if (route === 'cart') return require('./cartmail').handle(req, res, currentUser(req), roles);   // a copy of a logged in customer's cart for the one cart reminder email (see cartmail.js)
  if (route === 'cart-off' && req.method === 'GET') return require('./cartmail').off(req, res);   // "Don't send cart reminders" link in that email
  if (route === 'messages') return require('./messages')(req, res, currentUser(req), ip);   // Contact us messages between customers and the Newria team (see messages.js)
  if (route === 'translate') return require('./translate')(req, res, ip, limited);   // Sinhala and Tamil for the language picker (see translate.js)
  if (route === 'notify') return require('./notify')(req, res, currentUser(req));      // the customer's notification box (see notify.js)
  if (route === 'orders') return require('./orders')(req, res, currentUser(req));      // order saving + tracking (see orders.js)
  if (route === 'slips') return require('./slips')(req, res, currentUser(req));        // payment slips read and checked by Newria AI (see slips.js)
  if (route === 'reviews') return require('./reviews')(req, res, currentUser(req));    // product ratings and reviews (see reviews.js)
  if (route === 'stock') return require('./stock')(req, res, currentUser(req));        // stock levels, notify-me list, best sellers (see stock.js)
  if (route === 'vouchers') return require('./vouchers').handle(req, res, currentUser(req));   // gift vouchers: check a code, owner list (see vouchers.js)
  if (route === 'together' && req.method === 'GET') return send(res, 200, require('./extras').together());   // "Frequently bought together" (product keys only, no customer details)
  if (route === 'report') return monitor.report(req, res);                             // problems seen in customers' browsers (see monitor.js)
  if (route === 'health') return monitor.health(req, res, currentUser(req));           // admin: store health and test email (see monitor.js)
  if (route === 'refer') return require('./refer')(req, res, currentUser(req));        // invite links and shares for the marketing challenges (see refer.js)
  if (route === 'badges') return require('./badges')(req, res, currentUser(req));        // customer badges on the profile (see badges.js)
  if (route === 'stickers') return require('./stickers')(req, res, currentUser(req));   // which cat sticker set a customer gets (see stickers.js)
  if (route === 'buddy') return require('./buddy')(req, res, currentUser(req), () => db.users);          // routine buddy: streaks and nudges between two friends (see buddy.js)
  if (route === 'prefs') return require('./prefs')(req, res, currentUser(req));          // cat name, allergy list, opened products (see prefs.js)
  if (route === 'admin') return require('./admin')(req, res, currentUser(req), { users: () => db.users, dropUser, save, sendReset, signOut: id => { db.sessions = db.sessions.filter(s => s.userId !== id); db.resets = db.resets.filter(r => r.userId !== id); save(); }, devices: id => db.sessions.filter(s => s.userId === id && s.expires > Date.now()).length });   // admin dashboard: insights, points, moderation, stickers, staff, customer data (see admin.js)
  if (route === 'secure') return require('./secure').handle(req, res, currentUser(req), { sendMail, adminSessions, revoke: revokeSession });   // emailed security codes and the owner safe (see secure.js)
  if (route === 'video') {   /* videos on the home banner (sitedit.js) */
    if (req.method === 'GET' || req.method === 'HEAD') return require('./sitedit').sendVideo(req, res, new URL(req.url, 'http://x').searchParams.get('v'));
    const u = currentUser(req);
    if (req.method !== 'POST' || !roles.isOwner(u)) { req.resume(); return send(res, 403, { error: 'Only the owner can upload a banner video.' }); }
    /* a file type other sites cannot send without asking first */
    if (!/^application\/x-newria-video$/.test(String(req.headers['content-type'] || ''))) { req.resume(); return send(res, 400, { error: 'Please choose a video.' }); }
    if (limited('vid:' + u.id, 30, 3600e3)) { req.resume(); return send(res, 429, { error: 'Too many videos in one hour. Please try again later.' }); }
    return require('./sitedit').upload(req, r => { if (!res.headersSent) send(res, r.error ? 400 : 200, r); });
  }
  if (route === 'weather') return require('./weather')(req, res);                      // Colombo weather for the cat's daily tip (see weather.js)
  if (route === 'backup' && req.method === 'GET') {
    // Admin only: one file with all store data (accounts, orders, points, reviews, stock, stories, community) to keep as a backup
    const u = currentUser(req);
    if (!roles.isOwner(u)) return send(res, 403, { error: 'Only the owner can download a backup.' });
    const q = new URL(req.url, 'http://x').searchParams;
    if (q.get('list') === '1') return send(res, 200, { ok: true, days: dailyBackups() });
    const want = q.get('day') || '';
    if (want) {
      // one of the automatic daily backups
      if (!BACKUP_ID.test(want)) return send(res, 400, { error: 'Unknown day.' });
      const f = path.join(BACKUP_DIR, 'newria-backup-' + want + '.json');
      if (!fs.existsSync(f)) return send(res, 404, { error: 'There is no backup for that day.' });
      backupDownloaded();
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': 'attachment; filename="newria-backup-' + want + '.json"' });
      return fs.createReadStream(f).pipe(res);
    }
    const day = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' });
    backupDownloaded();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': 'attachment; filename="newria-backup-' + day + '.json"' });
    return res.end(JSON.stringify(backupData(), null, 2));
  }
  if (route === 'me' && req.method === 'GET') {
    const u = currentUser(req);
    return send(res, 200, { user: u ? publicUser(u) : null });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });

  let body;
  try { body = await readJson(req); } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }

  if (route === 'backup' && body.action === 'restore') {
    const u = currentUser(req);
    if (!roles.isOwner(u)) return send(res, 403, { error: 'Only the owner can restore a backup.' });
    if (body.confirm !== 'RESTORE') return send(res, 400, { error: 'Please confirm the restore.' });
    if (limited('rs:' + u.id, 5, 3600e3)) return send(res, 429, { error: 'Too many restores. Please wait an hour.' });
    try { const r = restoreBackup(String(body.id || ''), u.email); return send(res, r.error ? 400 : 200, r); }
    catch (e) { console.error('restore', e); return send(res, 500, { error: 'The restore did not finish. Your shop was saved first as a "before restore" backup in the list.' }); }
  }

  if (route === 'shop-check') {   // asked just before an order is placed
    if (limited('sc:' + clientIp(req), 60, 15 * 60e3)) return send(res, 429, { error: 'Too many tries. Please wait a few minutes.' });
    const u = currentUser(req);
    return send(res, 200, { stop: control.canOrder({ email: body.email, phone: body.phone, method: body.method, user: u, test: roles.isAdmin(u) }) });
  }

  if (route === 'register-code') {
    // Step 1 of creating an account: email a 6-digit code to prove the customer owns the address
    const vip = clientIp(req);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
    const name = String(body.name || '').trim().slice(0, 100);
    if (!EMAIL_RE.test(email)) return send(res, 400, { error: 'Please enter a valid email address.' });
    if (db.users.some(u => u.email === email)) return send(res, 409, { error: 'An account with this email already exists. Try logging in or use "Forgot password".' });
    db.codes = (db.codes || []).filter(c => c.expires > Date.now());
    const prev = db.codes.find(c => c.email === email);
    if (prev && Date.now() - prev.sentAt < 30e3) return send(res, 429, { error: 'Please wait a few seconds before asking for another code.' });
    if (limited('code:' + vip, 15, 3600e3) || limited('code-e:' + email, 5, 3600e3))
      return send(res, 429, { error: 'Too many codes requested. Please try again later.' });
    const code = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
    db.codes = db.codes.filter(c => c.email !== email);               // only the latest code works
    db.codes.push({ email, hash: sha256(email + ':' + code), expires: Date.now() + CODE_TTL, tries: 0, sentAt: Date.now() });
    save();
    const hi = name ? 'Hi ' + name.split(' ')[0] + ',' : 'Hi,';
    try {
      await sendMail(email, 'Your Newria verification code: ' + code,
        `${hi}\n\nYour Newria verification code is: ${code}\n\nEnter it on the website to finish creating your account. The code is valid for 10 minutes.\n\nIf you did not try to create a Newria account, you can ignore this email.`,
        `<p>${esc(hi)}</p><p>Your Newria verification code is:</p>` +
        `<p style="font-size:30px;font-weight:700;letter-spacing:8px;margin:10px 0">${code}</p>` +
        `<p>Enter it on the website to finish creating your account. The code is valid for 10 minutes.</p>` +
        `<p style="color:#777;font-size:13px">If you did not try to create a Newria account, you can ignore this email.</p>`);
    } catch (err) {
      console.error('Verification email failed:', err.message);
      return send(res, 500, { error: 'We could not send the email right now. Please try again later.' });
    }
    return send(res, 200, { ok: true });
  }

  if (route === 'register') {
    const rip = clientIp(req);   // each customer's own address behind Render's proxy
    if (limited('reg:' + rip, 10, 3600e3)) return send(res, 429, { error: 'Too many attempts. Please try again later.' });
    const name = String(body.name || '').trim().slice(0, 100);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
    const phone = String(body.phone || '').trim().slice(0, 30);
    const password = String(body.password || '');
    if (name.length < 2) return send(res, 400, { error: 'Please enter your full name.' });
    if (!EMAIL_RE.test(email)) return send(res, 400, { error: 'Please enter a valid email address.' });
    if (password.length < 8 || password.length > 200) return send(res, 400, { error: 'Password must be at least 8 characters.' });
    if (db.users.some(u => u.email === email)) return send(res, 409, { error: 'An account with this email already exists. Try logging in or use "Forgot password".' });
    // the emailed code must match before the account is created
    const code = String(body.code || '').replace(/\D/g, '');
    db.codes = (db.codes || []).filter(c => c.expires > Date.now());
    const pending = db.codes.find(c => c.email === email);
    if (!code) return send(res, 400, { error: 'Please enter the verification code we emailed you.', needCode: true });
    if (!pending) return send(res, 400, { error: 'This code has expired. Please tap "Send a new code".', needCode: true });
    if (pending.tries >= CODE_TRIES) return send(res, 400, { error: 'Too many wrong codes. Please tap "Send a new code".', needCode: true });
    if (sha256(email + ':' + code) !== pending.hash) {
      pending.tries++; save();
      return send(res, 400, { error: 'That code is not correct. Please check the email and try again.', needCode: true });
    }
    db.codes = db.codes.filter(c => c !== pending);
    const user = { id: crypto.randomUUID(), name, email, phone, passwordHash: hashPassword(password), emailVerified: true, createdAt: new Date().toISOString() };
    db.users.push(user);
    const cookie = startSession(user, !!body.remember);
    save();
    require('./refer').joined(parseCookies(req).nwref, user.id, rip);   // joined through a friend's invite link
    notifyNewAccount(user);
    sendMail(email, 'Welcome to Newria',
      `Hi ${name},\n\nYour Newria account has been created. Happy shopping!\n\n${BASE_URL}`,
      `<p>Hi ${esc(name)},</p><p>Your Newria account has been created. Happy shopping!</p><p><a href="${esc(BASE_URL)}">${esc(BASE_URL)}</a></p>`
    ).catch(err => console.error('Welcome email failed:', err.message));
    return send(res, 201, { user: publicUser(user) }, { 'Set-Cookie': cookie });
  }

  if (route === 'login') {
    if (limited('login:' + ip, 20, 15 * 60e3)) return send(res, 429, { error: 'Too many attempts. Please try again in a few minutes.' });
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (limited('login-e:' + email.slice(0, 200), 20, 15 * 60e3)) return send(res, 429, { error: 'Too many attempts. Please try again in a few minutes.' });
    const user = db.users.find(u => u.email === email);
    // run the hash even if the user is unknown so timing doesn't reveal accounts
    const ok = user ? verifyPassword(password, user.passwordHash) : (verifyPassword(password, hashPassword('x')), false);
    if (!ok) console.log('[login failed] %s for %s (accounts stored: %d)', user ? 'wrong password' : 'no account with this email', email, db.users.length);
    if (!ok) return send(res, 401, { error: 'Incorrect email or password.' });
    if (user.suspended && !roles.isAdmin(user)) return send(res, 403, { error: 'This account is paused. Please contact Newria.' });
    if (roles.isAdmin(user)) {
      /* owner and staff accounts also need a 6 digit code we email them each time they sign in */
      const code = String(body.code || '').replace(/\D/g, '');
      db.codes = (db.codes || []).filter(c => c.expires > Date.now());
      const pending = db.codes.find(c => c.kind === 'login' && c.email === email);
      if (!code || body.resend) {
        if (pending && Date.now() - pending.sentAt < 30e3) return send(res, 200, { needCode: true, info: 'We already sent you a code. Please check your email.' });
        if (limited('lcode:' + email, 8, 3600e3)) return send(res, 429, { error: 'Too many codes requested. Please try again later.' });
        const fresh = String(crypto.randomInt(0, 1e6)).padStart(6, '0');
        db.codes = db.codes.filter(c => !(c.kind === 'login' && c.email === email));
        db.codes.push({ kind: 'login', email, hash: sha256('login:' + email + ':' + fresh), expires: Date.now() + CODE_TTL, tries: 0, sentAt: Date.now() });
        save();
        try {
          await sendMail(email, 'Your Newria sign in code: ' + fresh,
            `Your Newria admin sign in code is: ${fresh}\n\nIt is valid for 10 minutes. If you did not try to sign in, change your password straight away.`,
            `<p>Your Newria admin sign in code is:</p><p style="font-size:30px;font-weight:700;letter-spacing:8px;margin:10px 0">${fresh}</p><p>It is valid for 10 minutes. If you did not try to sign in, change your password straight away.</p>`);
        } catch (err) { console.error('Sign in code email failed:', err.message); return send(res, 500, { error: 'We could not send the sign in code right now. Please try again later.' }); }
        return send(res, 200, { needCode: true });
      }
      if (!pending) return send(res, 400, { error: 'This code has expired. Please tap "Send a new code".', needCode: true });
      if (pending.tries >= CODE_TRIES) return send(res, 400, { error: 'Too many wrong codes. Please tap "Send a new code".', needCode: true });
      if (sha256('login:' + email + ':' + code) !== pending.hash) { pending.tries++; save(); return send(res, 400, { error: 'That code is not correct. Please check the email and try again.', needCode: true }); }
      db.codes = db.codes.filter(c => c !== pending);
    }
    const cookie = startSession(user, !!body.remember);
    save();
    return send(res, 200, { user: publicUser(user) }, { 'Set-Cookie': cookie });
  }

  if (route === 'logout') {
    const sid = parseCookies(req).sid;
    if (sid) { const h = sha256(sid); db.sessions = db.sessions.filter(s => s.hash !== h); save(); }
    return send(res, 200, { ok: true }, { 'Set-Cookie': cookieHeader('', null) });
  }

  if (route === 'forgot-password') {
    const email = String(body.email || '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) return send(res, 400, { error: 'Please enter a valid email address.' });
    if (limited('forgot:' + ip, 5, 3600e3) || limited('forgot-e:' + email, 3, 3600e3))
      return send(res, 429, { error: 'Too many requests. Please try again later.' });
    const user = db.users.find(u => u.email === email);
    if (user) {
      try { await sendReset(user); }
      catch (err) {
        console.error('Reset email failed:', err.message);
        return send(res, 500, { error: 'We could not send the email right now. Please try again later.' });
      }
    }
    // same answer whether or not the account exists (prevents account probing)
    return send(res, 200, { ok: true });
  }

  if (route === 'reset-password') {
    if (limited('reset:' + ip, 10, 3600e3)) return send(res, 429, { error: 'Too many attempts. Please try again later.' });
    const token = String(body.token || '');
    const password = String(body.password || '');
    if (password.length < 8 || password.length > 200) return send(res, 400, { error: 'Password must be at least 8 characters.' });
    const h = sha256(token);
    const r = db.resets.find(x => x.hash === h && !x.used && x.expires > Date.now());
    const user = r && db.users.find(u => u.id === r.userId);
    if (!user) return send(res, 400, { error: 'This reset link is invalid or has expired. Please request a new one.' });
    user.passwordHash = hashPassword(password);
    r.used = true;
    db.sessions = db.sessions.filter(s => s.userId !== user.id);     // sign out everywhere
    save();
    sendMail(user.email, 'Your Newria password was changed',
      `Hi ${user.name},\n\nYour password was just changed. If this wasn't you, reset it again straight away.`,
      `<p>Hi ${esc(user.name)},</p><p>Your password was just changed. If this wasn't you, reset it again straight away.</p>`
    ).catch(err => console.error('Confirmation email failed:', err.message));
    return send(res, 200, { ok: true });
  }

  if (route === 'change-password') {
    const u = currentUser(req);
    if (!u) return send(res, 401, { error: 'Your session has expired. Please log in again.' });
    if (limited('chpw:' + u.id, 10, 3600e3)) return send(res, 429, { error: 'Too many attempts. Please try again later.' });
    const current = String(body.currentPassword !== undefined ? body.currentPassword : (body.current_password || ''));
    const next = String(body.newPassword !== undefined ? body.newPassword : (body.new_password || ''));
    if (!current) return send(res, 400, { error: 'Please enter your current password.' });
    if (next.length < 8 || next.length > 200) return send(res, 400, { error: 'New password must be at least 8 characters.' });
    if (!verifyPassword(current, u.passwordHash)) return send(res, 403, { error: 'Your current password is incorrect.' });
    if (next === current) return send(res, 400, { error: 'Your new password must be different from your current password.' });
    u.passwordHash = hashPassword(next);
    const sid = parseCookies(req).sid, keep = sid ? sha256(sid) : null;
    db.sessions = db.sessions.filter(s => s.userId !== u.id || s.hash === keep);   // sign out other devices, stay logged in here
    db.resets = db.resets.filter(r => r.userId !== u.id);                           // old reset links stop working
    save();
    sendMail(u.email, 'Your Newria password was changed',
      `Hi ${u.name},\n\nYour password was just changed. If this wasn't you, reset it again straight away.`,
      `<p>Hi ${esc(u.name)},</p><p>Your password was just changed. If this wasn't you, reset it again straight away.</p>`
    ).catch(err => console.error('Confirmation email failed:', err.message));
    return send(res, 200, { ok: true });
  }

  if (route === 'verify') {
    // Authenticity check: a code is genuine only if it is in Newria's own list (data/auth-codes.json). Admins can add codes by scanning genuine stock.
    const vip = clientIp(req);   // behind Render's proxy every visitor shares one socket IP
    if (limited('verify:' + vip, 60, 15 * 60e3)) return send(res, 429, { error: 'Too many checks. Please try again shortly.' });
    const norm = v => { const k = String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); return /^\d+$/.test(k) ? k.replace(/^0+/, '') : k; };
    const key = norm(body.code);
    if (!key || key.length < 4) return send(res, 400, { error: 'No code found.' });
    const file = path.join(DATA_DIR, 'auth-codes.json');
    let codes = {}; try { codes = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { /* none yet */ }
    if (body.register) {
      const u = currentUser(req);
      if (!roles.isAdmin(u)) return send(res, 403, { error: 'Admins only.' });
      codes[key] = { product: String(body.product || '').trim().slice(0, 120), code: String(body.code).slice(0, 80), added: new Date().toISOString() };
      fs.writeFileSync(file, JSON.stringify(codes, null, 2));
      return send(res, 200, { ok: true, authentic: true, product: codes[key].product });
    }
    return send(res, 200, codes[key] ? { authentic: true, product: codes[key].product } : { authentic: false });
  }

  return send(res, 404, { error: 'Not found.' });
}

// ---- static files (only ./public) ----
const MIME = { '.html': 'text/html; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const packed = new Map();   // compressed copies kept in memory: file + encoding -> { tag, body }
/* The home page is sent slimmer than the file on disk (the file itself stays as it is, the server reads its prices from it):
   the price list only the server uses is left out, and the long details of products on pages not opened yet travel once in one
   list instead of once per page (js/nw-lean.js puts them back on the cards). If anything looks unusual the full page is sent. */
function slimHome(raw) {
  try {
    let html = raw.toString('utf8');
    if (!html.includes('js/nw-lean.js')) return raw;
    html = html.replace(/<!-- nw-price-list:[\s\S]*?-->/, '');
    const info = {}, DIV = /<div\b|<\/div>/g;
    let out = '', at = 0, cards = 0;
    const card = /<div class="product-display-card"( data-id="([^"]+)"[^>]*)>/g;
    for (let m; (m = card.exec(html));) {
      let depth = 1, end = -1; DIV.lastIndex = card.lastIndex;
      for (let d; (d = DIV.exec(html));) { depth += d[0] === '</div>' ? -1 : 1; if (!depth) { end = d.index; break; } }
      const body = html.slice(card.lastIndex, end), i = body.indexOf('<div class="product-info">');
      if (end < 0 || i < 0) return raw;
      const details = body.slice(i).trimEnd();
      if (info[m[2]] !== undefined && info[m[2]] !== details) { card.lastIndex = end; continue; }   // not the same everywhere: this card stays whole
      info[m[2]] = details; cards++;
      out += html.slice(at, m.index) + '<div class="product-display-card nw-lz"' + m[1] + '>' + body.slice(0, i);
      at = end; card.lastIndex = end;
    }
    if (!cards) return raw;
    out += html.slice(at);
    const tag = '<script src="js/nw-lean.js';
    out = out.replace(tag, () => '<script type="application/json" id="nwInfo">' + JSON.stringify(info).replace(/</g, '\\u003c') + '</script>' + tag);
    return Buffer.from(out);
  } catch (e) { console.error('slim page skipped:', e.message); return raw; }
}
/* the photos that exist, written into the page once, so phones never ask for pictures that are not there (js/nw-photos.js, js/app-04.js) */
function picList() {
  const files = d => { try { return fs.readdirSync(path.join(PUBLIC_DIR, 'images', d)); } catch (e) { return []; } }, out = { p: {}, c: {}, l: {} };
  files('products').forEach(f => { const m = /^([a-z0-9-]+)-([123])\.(webp|jpg)$/.exec(f); if (m) out.p[m[1]] = (out.p[m[1]] || 0) | (m[3] === 'webp' ? 1 : 8) << (m[2] - 1); });
  ['png', 'jpg', 'webp'].forEach(x => files('categories').forEach(f => { if (f.endsWith('.' + x)) out.c[f.slice(0, -x.length - 1)] = x; }));
  files('logos').forEach(f => { if (/^[\w-]+\.png$/.test(f)) out.l[f] = 1; });
  return Object.keys(out.p).length ? out : null;   // no photo folder on this server: the page works as before
}
function withPics(raw) {
  try {
    const pics = picList(); if (!pics) return raw;
    const html = raw.toString('utf8'), tag = '<script src="js/nw-photos.js'; if (!html.includes(tag)) return raw;
    return Buffer.from(html.replace(tag, () => '<script>window.NW_PICS=' + JSON.stringify(pics) + '</script>' + tag)
      .replace(/<img\b[^>]*\bsrc="images\/logos\/([\w-]+\.png)(?:\?[^"]*)?"[^>]*onerror="this\.remove\(\)"[^>]*>/g, (m, f) => pics.l[f] ? m : ''));
  } catch (e) { console.error('photo list skipped:', e.message); return raw; }
}
const HOME_FILE = path.join(PUBLIC_DIR, 'index.html');
const BOOT = Date.now().toString(36);   // new photos arrive with a deploy, so each start of the server sends a fresh page once
const TEXT_TYPES = new Set(['.html', '.txt', '.css', '.js', '.json', '.svg']);
// a page that does not exist: people get the branded Newria page, files and tools get plain text
function notFound(req, res) {
  const ext = path.extname(String(req.url || '').split('?')[0]).toLowerCase();
  const wantsPage = (!ext || ext === '.html') && /text\/html/.test(String(req.headers.accept || ''));
  if (!wantsPage) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
  fs.readFile(path.join(PUBLIC_DIR, '404.html'), (e, page) => {
    if (e) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : page);
  });
}
function serveStatic(req, res, pathname) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch (e) { res.writeHead(400); return res.end(); }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  const first = path.relative(PUBLIC_DIR, file).split(path.sep)[0].toLowerCase();
  if (PRIVATE_NAMES.has(first) || first.startsWith('.')) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return notFound(req, res);
    const ext = path.extname(file).toLowerCase();
    const tag = 'W/"' + st.size.toString(16) + '-' + Math.floor(st.mtimeMs).toString(16) + (file === HOME_FILE ? 's' + BOOT : '') + '"';
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': ext === '.html' ? 'no-cache' : /[?&]v=[0-9a-f]{10}(&|$)/.test(req.url) ? 'public, max-age=31536000, immutable' : 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'ETag': tag };
    if (TEXT_TYPES.has(ext)) headers.Vary = 'Accept-Encoding';
    // unchanged since the last visit: the browser uses its saved copy, so nothing is downloaded again
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, headers); return res.end(); }
    const accepts = String(req.headers['accept-encoding'] || '');
    const enc = !TEXT_TYPES.has(ext) || st.size < 1024 ? '' : /\bbr\b/.test(accepts) ? 'br' : /\bgzip\b/.test(accepts) ? 'gzip' : '';
    if (!enc) { res.writeHead(200, headers); return fs.createReadStream(file).pipe(res); }
    const out = body => { res.writeHead(200, Object.assign(headers, { 'Content-Encoding': enc, 'Content-Length': body.length })); res.end(body); };
    const key = file + '|' + enc, hit = packed.get(key);
    if (hit && hit.tag === tag) return out(hit.body);
    fs.readFile(file, (e, raw) => {
      if (e) { res.writeHead(500); return res.end(); }
      const done = (z, body) => { if (z) { res.writeHead(500); return res.end(); } packed.set(key, { tag, body }); out(body); };
      if (file === HOME_FILE) raw = withPics(slimHome(raw));
      if (enc === 'br') zlib.brotliCompress(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 10 } }, done);
      else zlib.gzip(raw, done);
    });
  });
}

/* right after a deploy, the home page and its files are compressed ahead of time, one by one, so the first customer does not wait for it */
function warmUp() {
  let list = [];
  try {
    const html = fs.readFileSync(HOME_FILE, 'utf8');
    list = ['/'].concat([...new Set([...html.matchAll(/(?:src|href)="((?:js|css)\/[\w.-]+\.(?:js|css)\?v=[0-9a-f]{10})"/g)].map(m => '/' + m[1]))]);
  } catch (e) { return; }
  const next = () => {
    const u = list.shift(); if (!u) return;
    http.get({ host: '127.0.0.1', port: PORT, path: u, headers: { 'Accept-Encoding': 'br' } }, r => { r.resume(); r.on('end', () => setTimeout(next, 30)); }).on('error', () => {});
  };
  next();
}

http.createServer((req, res) => {
  /* browser protections: other sites cannot show ours in a frame, and the live site is always opened securely */
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Content-Security-Policy', "frame-ancestors 'self'");
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (BASE_URL.startsWith('https://')) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  let url;
  try { url = new URL(req.url, 'http://x'); } catch (e) { res.writeHead(400); return res.end(); }
  if (url.pathname.startsWith('/api/')) {
    return api(req, res, url.pathname.slice(5)).catch(err => { console.error(err); send(res, 500, { error: 'Server error.' }); });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  serveStatic(req, res, url.pathname);
}).listen(PORT, () => {
  console.log(`Newria running at ${BASE_URL}  (port ${PORT})`);
  setTimeout(warmUp, 1500);
  console.log(apiReady ? 'Email: Brevo API configured.' : smtpReady ? 'Email: SMTP configured.' : 'Email: NOT configured. Reset links will print here in the console (dev mode).');
  monitor.start({ port: PORT, sendMail, notifyEmail: NOTIFY_EMAIL, mailReady: apiReady || smtpReady, publicDir: PUBLIC_DIR });
  require('./cartmail').start(() => db.users, roles);   // one cart reminder email 3 hours after a logged in customer leaves items in the cart (see cartmail.js)
  require('./morning').start();   // the owner's morning summary email at 8am Sri Lanka time (see morning.js)
});

// makes the Google pages for every product, brand and category (see seo-pages.mjs)
import('./seo-pages.mjs').catch(() => {});
// made again every 6 hours, so new prices, products and star ratings reach Google
setInterval(() => { import('./seo-pages.mjs').then(m => { try { m.build(); } catch (e) { console.error('Google pages skipped:', e.message); } }).catch(() => {}); }, 6 * 3600e3).unref();
