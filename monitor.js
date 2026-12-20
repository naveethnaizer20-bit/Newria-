'use strict';
/**
 * Newria AI staff: a small team of automatic checkers that watch the shop and email the owner when something is wrong.
 *
 *   Tech checker      - the website and every server feature answer, data files are healthy, memory is fine, the server did not crash
 *   Error watcher     - errors written by the server and errors customers' browsers report (broken pictures, page errors, failed requests)
 *   AI checker        - the Newria AI key works and the AI is answering
 *   Shop checker      - orders waiting too long, products out of stock with customers waiting, stock running low, stories waiting for approval
 *   Settings checker  - email, AI key and the data folder are set up so nothing is lost
 *
 * Every 10 minutes the checks run. New problems are emailed to NOTIFY_EMAIL (newria.lk@gmail.com) in one message:
 * where it is, why it is happening and how to fix it. The same problem is not emailed again for 24 hours and you are told when it is fixed.
 * Unknown errors are explained by Newria AI (Gemini) when GEMINI_API_KEY is set.
 *
 *   POST /api/report                      browsers report problems they meet (rate limited)
 *   GET  /api/health                      admins: current problems and last check
 *   POST /api/health { action: 'run' }    admins: run all checks now
 *   POST /api/health { action: 'test' }   admins: send a test email
 */
const fs = require('fs');
const path = require('path');
const http = require('http');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const STATE = path.join(DATA_DIR, 'monitor-state.json');
const EVERY = 10 * 60e3;
const REMIND = 24 * 3600e3;
const ADMINS = (process.env.ADMIN_EMAILS || process.env.NOTIFY_EMAIL || 'newria.lk@gmail.com').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
const isAdmin = u => !!u && ADMINS.includes(String(u.email || '').toLowerCase());

let opt = {}, state = { issues: {}, lastRun: 0, lastBeat: 0, clean: true, mails: [], started: 0 }, current = {}, running = false;
const errLog = [];        /* server errors from console.error, last 30 minutes */
const reports = [];       /* browser reports, last 60 minutes */

function load() { try { state = Object.assign(state, JSON.parse(fs.readFileSync(STATE, 'utf8'))); } catch (e) { /* first run */ } }
function save() { try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(STATE + '.tmp', JSON.stringify(state)); fs.renameSync(STATE + '.tmp', STATE); } catch (e) {} }
const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
const clip = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

/* ---------- watch server errors without changing how the server behaves ---------- */
function hookErrors() {
  const orig = console.error.bind(console);
  console.error = function () {
    try {
      const msg = Array.from(arguments).map(a => a instanceof Error ? (a.stack || a.message) : typeof a === 'string' ? a : JSON.stringify(a)).join(' ');
      if (!/^News for |News refresh failed/.test(msg)) errLog.push({ at: Date.now(), msg: clip(msg, 600) });
      while (errLog.length && Date.now() - errLog[0].at > 30 * 60e3) errLog.shift();
      if (errLog.length > 300) errLog.splice(0, errLog.length - 300);
    } catch (e) {}
    return orig.apply(console, arguments);
  };
  process.on('uncaughtExceptionMonitor', err => { state.crash = { at: Date.now(), msg: clip(err && (err.stack || err.message), 600) }; state.clean = true; save(); });
}

/* ---------- small helpers for the checks ---------- */
function get(p) {
  return new Promise(resolve => {
    const req = http.get({ host: '127.0.0.1', port: opt.port, path: p, timeout: 15000, headers: { 'user-agent': 'NewriaMonitor' } }, res => {
      let size = 0, body = '';
      res.on('data', c => { size += c.length; if (body.length < 4000) body += c; });
      res.on('end', () => resolve({ status: res.statusCode, size, body }));
    });
    req.on('timeout', () => { req.destroy(); resolve({ status: 0, size: 0, body: 'timeout' }); });
    req.on('error', e => resolve({ status: 0, size: 0, body: e.message }));
  });
}
function readJson(file) { try { return { ok: true, data: JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch (e) { return { ok: e.code === 'ENOENT', missing: e.code === 'ENOENT', err: e.message }; } }

/* product names from the website, so alerts say "SKIN1004 Madagascar Centella Ampoule" instead of a code */
let names = null;
function nameOf(k) {
  if (!names) {
    names = {};
    try {
      const html = fs.readFileSync(path.join(opt.publicDir || __dirname, 'index.html'), 'utf8');
      for (const m of html.matchAll(/data-name="([^"]+)" data-brand="([^"]+)"/g)) names[(m[2] + m[1]).toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, '')] = m[2] + ' ' + m[1].replace(/&amp;/g, '&');
    } catch (e) {}
  }
  return names[k] || k;
}
function add(list, key, who, where, what, why, fix, level) { list[key] = { key, who, where, what, why, fix, level: level || 'problem' }; }

/* ---------- the checks ---------- */
async function runChecks() {
  const found = {};
  const pub = opt.publicDir || __dirname;

  /* Tech checker: the website and the server features */
  const home = await get('/');
  if (home.status !== 200 || home.size < 100000) add(found, 'site-down', 'Tech checker', 'Website home page (newria.com.lk)',
    'The home page did not load properly (status ' + home.status + ', ' + home.size + ' bytes).',
    home.status === 404 ? 'index.html is missing from the public folder.' : 'The server could not send the page or index.html is broken or cut short.',
    'Check that public/index.html is on GitHub and is the full file (about 2.8 MB). Then open Render > your service > Events and redeploy.');
  for (const [p, name] of [['/api/me', 'Customer accounts'], ['/api/stock', 'Stock levels'], ['/api/reviews', 'Ratings and reviews'], ['/api/news', 'Latest news cards']]) {
    const r = await get(p);
    if (r.status !== 200) add(found, 'api:' + p, 'Tech checker', name + ' (' + p + ')',
      'This part of the server did not answer (status ' + (r.status || 'no answer') + ').',
      r.status === 0 ? 'The server took too long or stopped answering.' : 'The server ran into an error while answering: ' + clip(r.body, 160),
      'Open Render > your service > Logs and look for red error lines at this time. If a file was just uploaded, check it was uploaded to the main folder next to server.js.');
  }
  if (fs.existsSync(path.join(pub, 'index.html'))) {
    try {
      const html = fs.readFileSync(path.join(pub, 'index.html'), 'utf8');
      if (!/<\/html>\s*$/i.test(html.trim())) add(found, 'html-cut', 'Tech checker', 'public/index.html', 'index.html does not end properly.', 'The file was probably cut short while uploading.', 'Upload index.html to the public folder on GitHub again.');
    } catch (e) {}
  }

  /* Tech checker: data files */
  try { const t = path.join(DATA_DIR, '.write-test'); fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(t, String(Date.now())); fs.unlinkSync(t); }
  catch (e) { add(found, 'data-write', 'Tech checker', 'Data folder (' + DATA_DIR + ')', 'The server cannot save files.', 'New accounts, orders, reviews and stock changes cannot be saved: ' + clip(e.message, 120), 'On Render, check the disk attached to the service is not full and that DATA_DIR points to it.'); }
  const files = [['db.json', 'customer accounts'], ['orders.json', 'orders'], ['stock.json', 'stock'], ['reviews.json', 'reviews'], ['loyalty.json', 'loyalty points'], ['community.json', 'community channel']];
  for (const [f, what] of files) {
    const r = readJson(path.join(DATA_DIR, f));
    if (!r.ok) add(found, 'json:' + f, 'Tech checker', 'Data file ' + f + ' (' + what + ')', 'The ' + what + ' file is damaged and cannot be read.', 'It was probably cut off while the server was restarting: ' + clip(r.err, 120), 'Download a backup of the data folder if you have one or contact a developer. Do not delete the file; it may be recoverable.', 'urgent');
  }

  /* Tech checker: memory and restarts */
  const mb = Math.round(process.memoryUsage().rss / 1048576);
  if (mb > 430) add(found, 'memory', 'Tech checker', 'Server memory', 'The server is using ' + mb + ' MB of memory.', 'Render\u2019s free plan stops services that go over 512 MB, which takes the shop offline until it restarts.', 'Restart the service from Render > Manual Deploy > Restart. If it keeps happening, move to a plan with more memory.');
  if (state.crash && Date.now() - state.crash.at < 2 * EVERY) add(found, 'crash', 'Tech checker', 'Server', 'The server crashed and restarted.', 'Error: ' + clip(state.crash.msg, 300), 'The shop is back online. If this repeats, send this email to your developer so the line in the error can be fixed.', 'urgent');

  /* Error watcher: server errors */
  const groups = {};
  errLog.filter(e => Date.now() - e.at < 20 * 60e3).forEach(e => { const k = clip(e.msg.replace(/\d+/g, '#').replace(/#NW\w+/g, ''), 90); (groups[k] = groups[k] || []).push(e); });
  for (const [k, list] of Object.entries(groups)) {
    const ai = /\[newria-ai\]/.test(k);
    if (ai) continue;   /* handled by the AI checker below */
    if (list.length < 3 || /getNews|fetch failed|ECONNRESET|ETIMEDOUT|EAI_AGAIN/.test(list[0].msg)) continue;   /* one-off network blips are normal */
    add(found, 'err:' + k, 'Error watcher', 'Server', list.length + ' server error' + (list.length > 1 ? 's' : '') + ' in the last 20 minutes: ' + clip(list[list.length - 1].msg, 300), '', '', list.length >= 5 ? 'urgent' : 'problem');
  }

  /* Error watcher: what customers' browsers saw */
  const rep = {}, pics = {};
  reports.filter(r => r.type === 'image' && Date.now() - r.at < 60 * 60e3).forEach(r => { (pics[r.src] = pics[r.src] || new Set()).add(r.page || ''); });
  const picList = Object.keys(pics).sort();
  if (picList.length) add(found, 'images', 'Error watcher', 'Product and page pictures (' + picList.length + (picList.length > 1 ? ' files' : ' file') + ')',
    picList.length + (picList.length > 1 ? ' pictures' : ' picture') + ' could not be loaded for customers in the last hour: ' + picList.slice(0, 15).join(', ') + (picList.length > 15 ? ' and ' + (picList.length - 15) + ' more' : '') + '.',
    'These files are missing on GitHub or their names are different (names must match exactly, including .webp/.jpg and capital letters).',
    'Upload each picture into the public folder on GitHub with exactly the name shown (for example public/' + picList[0].split('?')[0] + ').');
  reports.filter(r => Date.now() - r.at < 60 * 60e3).forEach(r => { const k = r.type + ':' + r.src; (rep[k] = rep[k] || { r, n: 0, pages: new Set() }); rep[k].n++; if (r.page) rep[k].pages.add(r.page); });
  for (const [k, g] of Object.entries(rep)) {
    const r = g.r, pages = Array.from(g.pages).slice(0, 4).join(', ') || 'unknown page';
    if (r.type === 'image') continue;
    if (false) add(found, 'img:' + r.src, 'Error watcher', 'Picture ' + r.src + ' (seen on: ' + pages + ')', 'A picture could not be loaded for customers (' + g.n + (g.n > 1 ? ' times' : ' time') + ' in the last hour).', 'The file is missing on GitHub or its name is different (names must match exactly, including .webp/.jpg and capital letters).', 'Upload the picture to public/' + r.src.replace(/^\//, '').split('?')[0] + ' on GitHub with exactly this name.');
    else if (r.type === 'api') add(found, 'capi:' + r.src, 'Error watcher', 'Website feature ' + r.src + ' (on: ' + pages + ')', 'Customers got an error from the server (' + clip(r.msg, 80) + ', ' + g.n + (g.n > 1 ? ' times' : ' time') + ').', 'The server ran into a problem while answering this feature.', 'Open Render > Logs and look for errors around this time.');
    else if (g.n >= 2) add(found, 'js:' + clip(r.msg, 80), 'Error watcher', 'Website page (' + pages + ')', 'A script error happened in customers\u2019 browsers ' + g.n + ' times: ' + clip(r.msg, 200) + (r.src ? ' (at ' + clip(r.src, 80) + ')' : ''), '', '');
  }

  /* AI checker */
  const key = process.env.GEMINI_API_KEY;
  if (!key) add(found, 'ai-key', 'AI checker', 'Newria AI and the scanners', 'The Gemini key is missing.', 'Without GEMINI_API_KEY, Newria AI uses her simple built-in brain and the ingredient and packaging scanners cannot use AI.', 'Render > your service > Environment > add GEMINI_API_KEY with your key from aistudio.google.com, then save.');
  else if (!state.aiAt || Date.now() - state.aiAt > 6 * 3600e3 || current['ai-bad']) {
    try {
      const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(15000) });
      state.aiAt = Date.now();
      if (r.status === 400 || r.status === 401 || r.status === 403) add(found, 'ai-bad', 'AI checker', 'Newria AI (Gemini key)', 'Google refused the Gemini key (status ' + r.status + ').', 'The key was deleted, changed or the Google project was turned off.', 'Create a new key at aistudio.google.com and paste it into Render > Environment > GEMINI_API_KEY.', 'urgent');
    } catch (e) { /* no internet for a moment: try again next round */ }
  }
  const aiErrs = errLog.filter(e => /\[newria-ai\]/.test(e.msg) && Date.now() - e.at < 20 * 60e3);
  const quota = aiErrs.filter(e => /\b429\b|quota|RESOURCE_EXHAUSTED/i.test(e.msg)).length;
  if (quota >= 3) add(found, 'ai-quota', 'AI checker', 'Newria AI (Gemini free plan)', 'Google\u2019s free limit was reached ' + quota + ' times in the last 20 minutes.', 'More customers are chatting or scanning than the free plan allows, so some answers came from the simple built-in brain.', 'This fixes itself when the limit resets. If it happens often, turn on billing for your Gemini project in aistudio.google.com for higher limits.');
  else if (aiErrs.length - quota >= 3) add(found, 'ai-errors', 'AI checker', 'Newria AI', 'The AI failed ' + (aiErrs.length - quota) + ' times in the last 20 minutes: ' + clip(aiErrs[aiErrs.length - 1].msg, 200), '', '');

  /* Shop checker */
  try {
    const orders = (readJson(path.join(DATA_DIR, 'orders.json')).data || {}).orders || [];
    const old = orders.filter(o => o.status === 'placed' && Date.now() - o.at > 24 * 3600e3);
    if (old.length) add(found, 'orders-waiting', 'Shop checker', 'Orders (Manage orders)', old.length + (old.length > 1 ? ' orders have' : ' order has') + ' been waiting for more than a day without being confirmed: ' + old.slice(0, 6).map(o => o.no).join(', ') + '.', 'Customers see these as "Order placed" with no progress.', 'Sign in as admin > My profile > Manage orders and update their status.', 'notice');
    const st = readJson(path.join(DATA_DIR, 'stock.json')).data || {}, stock = st.stock || {}, wait = st.wait || {};
    const back = Object.keys(wait).filter(k => (wait[k] || []).length && stock[k] > 0);
    if (back.length) add(found, 'restocked:' + back.join(','), 'Shop checker', 'Notify me list (Manage stock)', back.length + (back.length > 1 ? ' products are' : ' product is') + ' back in stock and customers are waiting: ' + back.slice(0, 5).map(k => ((wait[k][0] || {}).product || nameOf(k)) + ' (' + wait[k].length + ' waiting)').join(', ') + '.', 'These customers asked to be told when it is back.', 'Open Manage stock to see their contacts, message them, then tap Clear list.', 'notice');
    const low = Object.keys(stock).filter(k => stock[k] > 0 && stock[k] <= 2);
    if (low.length) add(found, 'low:' + low.sort().join(','), 'Shop checker', 'Stock (Manage stock)', low.length + (low.length > 1 ? ' products are' : ' product is') + ' almost sold out (2 or fewer left): ' + low.slice(0, 8).map(k => nameOf(k) + ' (' + stock[k] + ' left)').join(', ') + '.', 'They will show "Out of stock" soon.', 'Reorder these products, then update the numbers in Manage stock.', 'notice');
    const stories = (readJson(path.join(__dirname, 'stories.json')).data || {}).stories || [];
    const pend = stories.filter(s => s.approved === false && Date.now() - s.at > 12 * 3600e3);
    if (pend.length) add(found, 'stories', 'Shop checker', 'Customer stories', pend.length + (pend.length > 1 ? ' stories are' : ' story is') + ' waiting for your approval.', 'Stories disappear 24 hours after they are posted.', 'Sign in as admin > My profile > Review pending stories.', 'notice');
  } catch (e) {}

  /* Settings checker */
  if (!opt.mailReady) add(found, 'email', 'Settings checker', 'Email sending', 'Email is not set up, so these alerts, password resets and new-account emails cannot be sent.', 'BREVO_API_KEY (or SMTP settings) is missing on the server.', 'Render > Environment > add BREVO_API_KEY and MAIL_FROM (your Brevo sender address), then save.', 'urgent');
  if (process.env.RENDER && !process.env.DATA_DIR) add(found, 'datadir', 'Settings checker', 'Data folder', 'The data folder is not on a persistent disk.', 'On Render, files saved inside the app are wiped on every redeploy, so accounts, orders, reviews and points could be lost.', 'Render > your service > Disks > add a disk (for example mounted at /var/data), then add DATA_DIR = /var/data in Environment.', 'urgent');

  return found;
}

/* ---------- let Newria AI explain unknown errors ---------- */
async function explain(issue) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) { issue.why = issue.why || 'A part of the website ran into an unexpected error.'; issue.fix = issue.fix || 'Send this email to your developer or open Render > Logs to see the full error.'; return; }
  try {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + (process.env.GEMINI_BACKUP_MODEL || 'gemini-3.1-flash-lite') + ':generateContent', {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: 'You help the non-technical owner of a small online shop (Node.js server on Render, single index.html website, GitHub). Explain an error in plain English. Answer as JSON {"why": one or two sentences, "fix": one to three short steps the owner can do or "send this to your developer" when code must change}. Never put a comma before "and" or "or".' }] },
        contents: [{ role: 'user', parts: [{ text: 'Where: ' + issue.where + '\nError: ' + issue.what }] }],
        generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 400, temperature: 0.2 }
      })
    });
    const d = await r.json();
    const t = ((((d.candidates || [])[0] || {}).content || {}).parts || []).map(p => p.text || '').join('');
    const j = JSON.parse(t);
    issue.why = clip(j.why, 400) || issue.why; issue.fix = clip(j.fix, 500) || issue.fix; issue.ai = true;
  } catch (e) {
    issue.why = issue.why || 'A part of the website ran into an unexpected error.';
    issue.fix = issue.fix || 'Open Render > Logs to see the full error or send this email to your developer.';
  }
}

/* ---------- email ---------- */
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function mail(newOnes, fixed) {
  if (!newOnes.length && !fixed.length) return;
  if (!opt.mailReady) return;
  const today = state.mails.filter(t => Date.now() - t < 24 * 3600e3);
  if (today.length >= 20) return;
  const urgent = newOnes.some(i => i.level === 'urgent');
  const subject = (urgent ? 'URGENT: ' : '') + 'Newria store check: ' + (newOnes.length ? newOnes.length + (newOnes.length > 1 ? ' issues need' : ' issue needs') + ' attention' : fixed.length + ' issue' + (fixed.length > 1 ? 's' : '') + ' fixed');
  const when = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Colombo', hour12: true }) + ' (Sri Lanka time)';
  let text = 'Hello from your Newria AI staff.\nChecked at ' + when + '.\n\n', html = '<div style="font-family:Arial,sans-serif;max-width:620px;color:#111"><p>Hello from your Newria AI staff.<br><span style="color:#777">Checked at ' + esc(when) + '</span></p>';
  newOnes.forEach((i, n) => {
    text += (n + 1) + '. ' + i.who + (i.level === 'notice' ? ' has a note for you' : ' found a problem') + (i.level === 'urgent' ? ' (urgent)' : '') + '\nWhere: ' + i.where + '\nWhat: ' + i.what + '\nWhy: ' + i.why + '\nHow to fix: ' + i.fix + '\n\n';
    html += '<div style="border:1px solid #eee;border-left:4px solid ' + (i.level === 'urgent' ? '#d1242f' : i.level === 'notice' ? '#e08a00' : '#2a5bd7') + ';border-radius:10px;padding:12px 14px;margin:12px 0">' +
      '<b>' + esc(i.who) + (i.level === 'urgent' ? ' <span style="color:#d1242f">(urgent)</span>' : '') + '</b>' +
      '<p style="margin:8px 0 4px"><b>Where:</b> ' + esc(i.where) + '</p><p style="margin:4px 0"><b>What happened:</b> ' + esc(i.what) + '</p>' +
      '<p style="margin:4px 0"><b>Why:</b> ' + esc(i.why) + '</p><p style="margin:4px 0"><b>How to fix:</b> ' + esc(i.fix) + '</p>' +
      (i.ai ? '<p style="margin:6px 0 0;color:#888;font-size:12px">Explained by Newria AI.</p>' : '') + '</div>';
  });
  if (fixed.length) {
    text += 'Fixed since the last check:\n' + fixed.map(i => '- ' + i.where + ': ' + i.what).join('\n') + '\n\n';
    html += '<p><b style="color:#12622f">Fixed since the last check</b></p><ul>' + fixed.map(i => '<li>' + esc(i.where) + '</li>').join('') + '</ul>';
  }
  text += 'You will not get the same alert again for 24 hours unless it is fixed and comes back.';
  html += '<p style="color:#777;font-size:12px">You will not get the same alert again for 24 hours unless it is fixed and comes back.</p></div>';
  try { await opt.sendMail(opt.notifyEmail, subject, text, html); state.mails = today.concat(Date.now()); }
  catch (e) { /* write it to the log, but not through the hooked console.error (that would report itself) */ process.stderr.write('[monitor] alert email failed: ' + e.message + '\n'); }
}

async function cycle() {
  if (running) return; running = true;
  try {
    const found = await runChecks();
    const now = Date.now(), newOnes = [], fixed = [];
    for (const [k, i] of Object.entries(found)) {
      const old = state.issues[k];
      if (!old || now - old.sent > REMIND) { if (!i.why || !i.fix) await explain(i); else if (old) { i.why = old.why || i.why; i.fix = old.fix || i.fix; } newOnes.push(i); state.issues[k] = Object.assign({}, i, { sent: now, first: old ? old.first : now }); }
      else Object.assign(found[k], { why: old.why || i.why, fix: old.fix || i.fix });
    }
    for (const k of Object.keys(state.issues)) if (!found[k]) { if (state.issues[k].level !== 'notice') fixed.push(state.issues[k]); delete state.issues[k]; }
    current = found; state.lastRun = now; state.lastBeat = now; save();
    await mail(newOnes, fixed);
  } catch (e) { process.stderr.write('[monitor] check failed: ' + e.message + '\n'); }
  running = false;
}

/* ---------- start ---------- */
function start(o) {
  opt = o; load();
  hookErrors();
  /* a restart that was not a normal deploy or shutdown */
  if (state.started && !state.clean && Date.now() - state.lastBeat < 3 * EVERY && !(state.crash && Date.now() - state.crash.at < 3 * EVERY)) state.crash = { at: Date.now(), msg: 'The server stopped without warning (often too much memory or the host restarted it).' };
  state.clean = false; state.started = Date.now(); save();
  process.once('SIGTERM', () => { state.clean = true; save(); process.exit(0); });
  setTimeout(cycle, 60e3).unref();
  setInterval(() => { state.lastBeat = Date.now(); save(); }, 5 * 60e3).unref();
  setInterval(cycle, EVERY).unref();
}

/* browsers report problems: POST /api/report */
const rl = new Map();
async function report(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.socket.remoteAddress || '?';
  const a = (rl.get(ip) || []).filter(t => Date.now() - t < 3600e3); a.push(Date.now()); rl.set(ip, a); if (rl.size > 20000) rl.clear();
  if (a.length > 40) return send(res, 429, { ok: false });
  let raw = '';
  try { for await (const c of req) { raw += c; if (raw.length > 20000) return send(res, 413, { ok: false }); } } catch (e) { return send(res, 400, { ok: false }); }
  let list; try { list = JSON.parse(raw || '[]'); } catch (e) { return send(res, 400, { ok: false }); }
  (Array.isArray(list) ? list : [list]).slice(0, 20).forEach(r => {
    if (!r || !['image', 'js', 'api'].includes(r.type)) return;
    let src = clip(r.src, 200);
    if (r.type === 'image') { try { const u = new URL(src, 'http://x'); if (u.host !== 'x' && u.host !== req.headers.host) return; src = u.pathname.replace(/^\//, ''); } catch (e) { return; } }
    reports.push({ at: Date.now(), type: r.type, src, msg: clip(r.msg, 300), page: clip(r.page, 60) });
  });
  while (reports.length && Date.now() - reports[0].at > 60 * 60e3) reports.shift();
  if (reports.length > 2000) reports.splice(0, reports.length - 2000);
  send(res, 200, { ok: true });
}

/* admin view: GET/POST /api/health */
async function health(req, res, user) {
  if (!isAdmin(user)) return send(res, 403, { error: 'Admins only.' });
  if (req.method === 'POST') {
    let raw = ''; for await (const c of req) { raw += c; if (raw.length > 2000) break; }
    let b = {}; try { b = JSON.parse(raw || '{}'); } catch (e) {}
    if (b.action === 'run') { await cycle(); }
    else if (b.action === 'test') {
      if (!opt.mailReady) return send(res, 200, { ok: false, error: 'Email is not set up on the server yet (BREVO_API_KEY or SMTP settings are missing), so no email can be sent.' });
      try { await opt.sendMail(opt.notifyEmail, 'Newria store check: test email', 'Your Newria AI staff can reach you. Alerts about problems on the website will arrive at this address.', '<p>Your Newria AI staff can reach you. Alerts about problems on the website will arrive at this address.</p>'); return send(res, 200, { ok: true, to: opt.notifyEmail }); }
      catch (e) { return send(res, 200, { ok: false, error: 'The email could not be sent: ' + clip(e.message, 200) }); }
    }
  }
  send(res, 200, { ok: true, lastRun: state.lastRun, email: !!opt.mailReady, to: opt.notifyEmail, issues: Object.values(current).map(i => ({ who: i.who, where: i.where, what: i.what, why: i.why, fix: i.fix, level: i.level })) });
}

module.exports = { start, report, health };
