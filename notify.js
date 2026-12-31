'use strict';
/**
 * The customer's notification box.   POST /api/notify   (logged-in customers, their own notifications only)
 *   { action: 'list' }  -> { items: [...], unread }
 *   { action: 'seen' }  -> { ok }   marks everything as read
 *   { action: 'wish-list' }                 -> { ids }   the customer's wishlist
 *   { action: 'wish-add' | 'wish-remove', ids } -> { ids }   saved in DATA_DIR/wishlist.json
 * Other parts of the server add to it with push() (one customer) and broadcast() (everyone).
 * Saved in DATA_DIR/notify.json. A notification that cannot be saved never stops an order or anything else.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'notify.json');

function read() {
  try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); return { users: d.users || {}, all: Array.isArray(d.all) ? d.all : [], seen: d.seen || {} }; }
  catch (e) { return { users: {}, all: [], seen: {} }; }
}
function write(d) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(d)); fs.renameSync(FILE + '.tmp', FILE); }
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const item = n => ({ id: crypto.randomBytes(6).toString('hex'), at: Date.now(), kind: str(n.kind, 20), title: str(n.title, 120), text: str(n.text, 400), go: str(n.go, 60), no: str(n.no, 20) });

/* A bank transfer is not an order yet: it stays pending until the customer's slip is checked by Newria AI and the
   Newria team marks the payment as received. Until then it is only shown as "pending" in the customer's notification box. */
const isPending = o => !!o && o.method === 'bank' && !o.paid && o.status === 'placed';
function pendingOf(user) {
  let list = []; try { list = require('./orders').read().orders; } catch (e) { return []; }
  const id = String(user.id), em = String(user.email || '').toLowerCase();
  return list.filter(o => isPending(o) && (o.userId === id || (em && o.email === em))).slice(-20).map(o => {
    const last = (o.slips || []).slice(-1)[0], sum = last ? require('./slips').slipSummary(o) : null, checking = sum && sum.state === 'checking';
    const what = o.kind === 'voucher' ? 'Gift voucher order ' : 'Order ';
    return { id: 'pending-' + o.no.slice(1), at: last ? last.at : o.at, kind: 'pending', no: o.no, go: 'pending', title: what + o.no + ' is pending',
      text: checking ? 'We have your payment slip. Your order is confirmed once the Newria team approves it.' : sum ? 'Your payment slip was not accepted. Tap to upload another one.' : 'Transfer LKR ' + Number(o.total || 0).toLocaleString('en-US') + ' and tap here to upload your payment slip.' };
  });
}

function push(uid, n) {
  if (!uid) return;
  try { const d = read(); d.users[uid] = (d.users[uid] || []).concat(item(n)).slice(-60); write(d); } catch (e) { console.error('notify:', e.message); }
}
function broadcast(n) {
  try { const d = read(); d.all = d.all.concat(item(n)).slice(-30); write(d); } catch (e) { console.error('notify:', e.message); }
}
/* Something of the customer's was not accepted: tell them why, in short. */
function rejected(uid, what, reason) {
  push(uid, { kind: 'rejected', title: what + ' was not accepted', text: 'Reason: ' + (str(reason, 200) || 'It does not follow the Newria community rules.') });
}
const WISH = path.join(DATA_DIR, 'wishlist.json');
/* only "no file yet" reads as empty, so a damaged file is never overwritten */
function readWish() { try { return JSON.parse(fs.readFileSync(WISH, 'utf8')) || {}; } catch (e) { if (e.code === 'ENOENT') return {}; throw e; } }
function writeWish(d) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(WISH + '.tmp', JSON.stringify(d)); fs.renameSync(WISH + '.tmp', WISH); }
function wish(res, uid, body) {
  try {
    const d = readWish();
    let list = Array.isArray(d[uid]) ? d[uid] : [];
    if (body.action !== 'wish-list') {
      const ids = (Array.isArray(body.ids) ? body.ids : []).filter(x => typeof x === 'string' && x && x.length <= 80).slice(0, 200);
      list = list.filter(x => !ids.includes(x));
      if (body.action === 'wish-add') list = ids.concat(list).slice(0, 200);
      d[uid] = list; writeWish(d);
    }
    send(res, 200, { ids: list });
  } catch (e) { console.error('wishlist:', e.message); send(res, 500, { error: 'Could not save your wishlist.' }); }
}
function forget(uid) { try { const w = readWish(); delete w[uid]; writeWish(w); } catch (e) { /* nothing to remove */ } try { const d = read(); delete d.users[uid]; delete d.seen[uid]; write(d); } catch (e) { /* nothing to remove */ } }

const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };

module.exports = async function notify(req, res, user) {
  if (!user) return send(res, 401, { error: 'Please log in.' });
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 20000) return send(res, 413, { error: 'Too large.' }); }
  let body; try { body = JSON.parse(raw || '{}'); } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }
  const id = String(user.id);
  if (['wish-list', 'wish-add', 'wish-remove'].includes(body.action)) return wish(res, id, body);
  const d = read();
  if (body.action === 'seen') { d.seen[id] = Date.now(); try { write(d); } catch (e) { return send(res, 500, { error: 'Could not save.' }); } return send(res, 200, { ok: true }); }
  const since = Number(user.createdAt) || Date.parse(user.createdAt) || 0, seen = d.seen[id] || 0;
  const items = (d.users[id] || []).concat(d.all.filter(n => n.at >= since), pendingOf(user)).sort((a, b) => b.at - a.at).slice(0, 60).map(n => Object.assign({ unread: n.at > seen }, n));
  send(res, 200, { items, unread: items.filter(n => n.unread).length });
};
Object.assign(module.exports, { push, broadcast, rejected, forget, isPending });
