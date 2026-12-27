'use strict';
/**
 * Cart reminder email: one friendly email to a customer with a Newria account who left items in their cart.
 *   POST /api/cart { action: 'save', items }   the website keeps a copy of a logged in customer's cart (nw-cartmail.js)
 *   POST /api/cart { action: 'get' }           "Return to my cart" in the email brings the cart back, even on another device
 *   GET  /api/cart-off?u=..&t=..               "Don't send cart reminders" link in the email
 * The email goes once per cart, 3 hours after the cart was last changed (the website keeps a cart for 24 hours),
 * never after the customer orders, and never to the Newria team or to customers who said no.
 * Saved in DATA_DIR/carts.json.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'carts.json');
const WAIT = Number(process.env.CART_REMIND_WAIT_MS) || 3 * 3600e3, TOO_OLD = 20 * 3600e3;

function read() {
  try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')) || {}; d.carts = d.carts || {}; d.off = d.off || {}; if (!d.secret) d.secret = crypto.randomBytes(24).toString('hex'); return d; }
  catch (e) { if (e.code === 'ENOENT') return { carts: {}, off: {}, secret: crypto.randomBytes(24).toString('hex') }; throw e; }
}
function write(d) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(d)); fs.renameSync(FILE + '.tmp', FILE); }
const str = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
const sign = (d, uid) => crypto.createHmac('sha256', d.secret).update('off|' + uid).digest('hex').slice(0, 24);
const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };

function cleanItems(list) {
  return (Array.isArray(list) ? list : []).slice(0, 30).map(i => ({
    id: str(i && i.id, 80), name: str(i && i.name, 160), brand: str(i && i.brand, 60),
    price: Math.max(0, Math.min(10000000, Math.round(Number(i && i.price) || 0))), qty: Math.max(1, Math.min(99, Math.round(Number(i && i.qty) || 1))),
    img: /^(images|media)\/[\w\-./%]+$/.test(String(i && i.img || '')) ? str(i.img, 300) : ''
  })).filter(i => i.name && i.price > 0);
}

async function handle(req, res, user, roles) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 40000) return send(res, 413, { error: 'Too large.' }); }
  let body; try { body = JSON.parse(raw || '{}'); } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }
  if (!user) return send(res, 200, { ok: true, items: [] });   /* guests: nothing is kept */
  const uid = String(user.id);
  let d; try { d = read(); } catch (e) { return send(res, 200, { ok: true, items: [] }); }
  if (body.action === 'get') { const c = d.carts[uid]; return send(res, 200, { ok: true, items: c && Date.now() - c.at < 72 * 3600e3 ? c.items : [] }); }
  if (body.action !== 'save') return send(res, 400, { error: 'Unknown action.' });
  if (roles && roles.isAdmin(user)) return send(res, 200, { ok: true });
  const items = cleanItems(body.items);
  const old = d.carts[uid];
  if (!items.length) delete d.carts[uid];
  else {
    const same = old && JSON.stringify(old.items) === JSON.stringify(items);
    d.carts[uid] = same ? old : { items, at: Date.now(), sent: false };
  }
  try { write(d); } catch (e) { console.error('cart save:', e.message); }
  send(res, 200, { ok: true });
}

/* "Don't send cart reminders" */
function off(req, res) {
  const u = new URL(req.url, 'http://x'), uid = String(u.searchParams.get('u') || ''), t = String(u.searchParams.get('t') || '');
  let ok = false;
  try { const d = read(); if (uid && t.length === 24 && crypto.timingSafeEqual(Buffer.from(t), Buffer.from(sign(d, uid)))) { d.off[uid] = Date.now(); delete d.carts[uid]; write(d); ok = true; } } catch (e) { /* not saved */ }
  res.writeHead(ok ? 200 : 400, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Newria</title></head><body style="margin:0;background:#f3eff2;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#1d1d1f;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:20px;box-sizing:border-box"><div style="background:#fff;border-radius:22px;padding:28px 24px;max-width:380px;text-align:center"><h1 style="font-family:Georgia,serif;font-weight:400;font-size:24px;margin:0 0 10px">' + (ok ? 'Done' : 'This link did not work') + '</h1><p style="color:#6b6661;font-size:15px;line-height:1.5;margin:0 0 18px">' + (ok ? 'We will not send you cart reminders again.' : 'Please open the link from the email again.') + '</p><a href="/" style="display:inline-block;background:#1d1d1f;color:#fff;text-decoration:none;border-radius:30px;padding:12px 22px">Back to Newria</a></div></body></html>');
}

/* an order was placed: no reminder for that cart */
function ordered(uid) {
  if (!uid) return;
  try { const d = read(); if (d.carts[String(uid)]) { delete d.carts[String(uid)]; write(d); } } catch (e) { /* nothing to remove */ }
}

let timer = null;
function start(getUsers, roles) {
  if (timer) return;
  const tick = async () => {
    let d; try { d = read(); } catch (e) { return; }
    const now = Date.now(), users = getUsers() || [], mail = require('./mail');
    let changed = false;
    for (const [uid, c] of Object.entries(d.carts)) {
      if (now - c.at > 72 * 3600e3) { delete d.carts[uid]; changed = true; continue; }
      if (c.sent || now - c.at < WAIT || now - c.at > TOO_OLD || d.off[uid]) continue;
      const u = users.find(x => String(x.id) === uid);
      c.sent = true; changed = true;
      if (!u || !mail.isEmail(u.email) || (roles && roles.isAdmin(u))) continue;
      const base = mail.base(), first = mail.clean(String(u.name || '').split(' ')[0], 30);
      let freeOver = 10000; try { freeOver = ((require('./control').publicSettings() || {}).delivery || {}).freeOver || 10000; } catch (e) { /* default */ }
      const link = base + '/api/cart-off?u=' + encodeURIComponent(uid) + '&t=' + sign(d, uid);
      const html = require('./emails').cart(base, first, c.items, freeOver, link);
      const lines = ['Hi ' + (first || 'there') + ',', 'You left these in your Newria cart:'].concat(c.items.map(i => i.qty + ' × ' + (i.brand ? i.brand + ' ' : '') + i.name + ' = ' + mail.clean(require('./emails').money(i.price * i.qty), 30)), ['Return to your cart: ' + base + '/?cart=1', 'Prices and stock can change, so we cannot hold items for long.', 'Don\'t want these reminders? ' + link]);
      await mail.send(u.email, 'Still thinking it over?', lines, undefined, html);
    }
    if (changed) try { write(d); } catch (e) { console.error('cart reminders:', e.message); }
  };
  module.exports._tick = tick;
  timer = setInterval(() => tick().catch(e => console.error('cart reminders:', e.message)), (Number(process.env.CART_REMIND_EVERY_MS) || 10 * 60e3));
  if (timer.unref) timer.unref();
  setTimeout(() => tick().catch(() => {}), 60e3).unref?.();
}

module.exports = { handle, off, ordered, start, _tick: null };
