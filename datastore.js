'use strict';
/**
 * Newria database.
 * Every store data file in the data folder (orders, accounts, stock, points, reviews and the rest, all *.json files)
 * is kept in one SQLite database: DATA_DIR/newria.db.
 *
 *  - Reads come from memory first, then the database, so busy hours do not wait on the disk.
 *  - Each save is written to the database at once (safe even if the server stops a moment later).
 *  - A copy of each file is still written to the data folder a moment later. Those copies keep the old
 *    backup, the Newria AI staff checks and any tool that reads the files working, and if the database
 *    ever cannot be opened the shop simply carries on from the copies.
 *
 * It works by taking over the file reads and writes for *.json files directly inside the data folder,
 * so the other server files did not need to change. Needs Node 22.5 or newer (node:sqlite).
 * On an older Node the shop keeps using the files exactly as before.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'newria.db');
const real = {
  readFileSync: fs.readFileSync, writeFileSync: fs.writeFileSync, renameSync: fs.renameSync,
  existsSync: fs.existsSync, statSync: fs.statSync, unlinkSync: fs.unlinkSync, copyFileSync: fs.copyFileSync
};

let db = null, why = '';
function open() {
  if (process.env.NEWRIA_NO_DB === '1') { why = 'turned off with NEWRIA_NO_DB'; return; }
  let sqlite;
  const warn = process.emitWarning;
  try { process.emitWarning = () => {}; sqlite = require('node:sqlite'); } catch (e) { why = 'this Node version has no SQLite (needs 22.5 or newer)'; return; } finally { process.emitWarning = warn; }
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    db = new sqlite.DatabaseSync(DB_FILE);
    db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA busy_timeout=3000;' +
      'CREATE TABLE IF NOT EXISTS docs (name TEXT PRIMARY KEY, body TEXT NOT NULL, at INTEGER NOT NULL)');
  } catch (e) { db = null; why = 'the database could not be opened: ' + e.message; }
}
open();

const mine = p => {
  if (!db || typeof p !== 'string') return '';
  const full = path.resolve(p);
  if (path.dirname(full) !== DATA_DIR) return '';
  const n = path.basename(full);
  return /^[\w.-]+\.json$/.test(n) ? n : '';
};
const tmpOf = p => {
  if (!db || typeof p !== 'string') return '';
  const full = path.resolve(p);
  if (path.dirname(full) !== DATA_DIR) return '';
  const m = /^([\w.-]+\.json)\.tmp$/.exec(path.basename(full));
  return m ? m[1] : '';
};

const cache = new Map();   /* name -> { body, at } or null when the database has no such file */
let qGet, qPut, qDel, qAll;
if (db) {
  qGet = db.prepare('SELECT body, at FROM docs WHERE name = ?');
  qPut = db.prepare('INSERT INTO docs (name, body, at) VALUES (?, ?, ?) ON CONFLICT(name) DO UPDATE SET body = excluded.body, at = excluded.at');
  qDel = db.prepare('DELETE FROM docs WHERE name = ?');
  qAll = db.prepare('SELECT name FROM docs');
}
function get(n) {
  if (cache.has(n)) return cache.get(n);
  const r = qGet.get(n), v = r ? { body: r.body, at: Number(r.at) } : null;
  cache.set(n, v);
  return v;
}

/* copies in the data folder, written a moment after each save (only the newest version of each file) */
const due = new Map();
let timer = null;
function copyLater(n) {
  due.set(n, true);
  if (!timer) timer = setTimeout(flush, 800);
}
function flush() {
  timer = null;
  for (const n of [...due.keys()]) {
    due.delete(n);
    const v = get(n), f = path.join(DATA_DIR, n);
    try {
      if (!v) { try { real.unlinkSync(f); } catch (e) { /* already gone */ } continue; }
      real.writeFileSync(f + '.copy', v.body); real.renameSync(f + '.copy', f);
    } catch (e) { console.error('database copy', n, e.message); }
  }
}
function put(n, body) {
  const s = Buffer.isBuffer(body) ? body.toString('utf8') : String(body), at = Date.now();
  qPut.run(n, s, at);
  cache.set(n, { body: s, at });
  copyLater(n);
}

const pending = new Map();   /* name.json.tmp written, waiting for the rename that finishes the save */

if (db) {
  /* first start: copy every existing data file into the database */
  try {
    const have = new Set(qAll.all().map(r => r.name));
    for (const n of fs.readdirSync(DATA_DIR)) {
      if (!/^[\w.-]+\.json$/.test(n) || have.has(n)) continue;
      try { const body = real.readFileSync(path.join(DATA_DIR, n), 'utf8'); qPut.run(n, body, Date.now()); } catch (e) { console.error('database import', n, e.message); }
    }
  } catch (e) { /* empty data folder */ }

  fs.readFileSync = function (p, opt) {
    const n = mine(p);
    if (n) {
      const v = get(n);
      if (v) { const enc = typeof opt === 'string' ? opt : opt && opt.encoding; return enc ? v.body : Buffer.from(v.body, 'utf8'); }
    }
    return real.readFileSync.apply(fs, arguments);
  };
  fs.writeFileSync = function (p, data) {
    const t = tmpOf(p);
    if (t) { pending.set(t, data); return; }
    const n = mine(p);
    if (n) return put(n, data);
    return real.writeFileSync.apply(fs, arguments);
  };
  fs.renameSync = function (a, b) {
    const t = tmpOf(a), n = mine(b);
    if (t && n && pending.has(t)) { const d = pending.get(t); pending.delete(t); return put(n, d); }
    return real.renameSync.apply(fs, arguments);
  };
  fs.existsSync = function (p) {
    const n = mine(p);
    if (n && get(n)) return true;
    return real.existsSync.apply(fs, arguments);
  };
  fs.statSync = function (p) {
    const n = mine(p), v = n && get(n);
    if (v) {
      let st; try { st = real.statSync.apply(fs, arguments); } catch (e) { st = null; }
      const at = new Date(v.at);
      return Object.assign(Object.create(st ? Object.getPrototypeOf(st) : Object.prototype), st || {}, {
        size: Buffer.byteLength(v.body), mtimeMs: v.at, mtime: at, ctimeMs: v.at, ctime: at,
        isFile: () => true, isDirectory: () => false
      });
    }
    return real.statSync.apply(fs, arguments);
  };
  fs.unlinkSync = function (p) {
    const n = mine(p);
    if (n && get(n)) { qDel.run(n); cache.set(n, null); copyLater(n); return; }
    return real.unlinkSync.apply(fs, arguments);
  };
  fs.copyFileSync = function (a, b) {
    const n = mine(b);
    if (n) return put(n, fs.readFileSync(a, 'utf8'));
    return real.copyFileSync.apply(fs, arguments);
  };

  /* before the server stops (a deploy or restart), finish the folder copies */
  const done = () => { if (timer) { clearTimeout(timer); timer = null; } try { flush(); } catch (e) { /* nothing more to do */ } };
  process.on('exit', done);
}

/* for the admin and the Newria AI staff checks */
function info() {
  if (!db) return { on: false, why };
  let n = 0, size = 0; try { n = qAll.all().length; size = real.statSync(DB_FILE).size; } catch (e) { /* not written yet */ }
  return { on: true, files: n, size };
}
console.log(db ? 'Database: on (' + DB_FILE + ')' : 'Database: off, using the data files (' + why + ')');

module.exports = { info, flush, on: !!db };
