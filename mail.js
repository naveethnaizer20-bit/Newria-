'use strict';
/**
 * Emails to customers: order received, order status, cancel / return answers and "back in stock".
 * They go through the same sender as the password emails (server.js sendMail, Brevo).
 * A failed email never stops an order or a stock change.
 */
let sender = null, base = '', owner = '';
const sent = new Map();   /* address -> times, so nobody's inbox can be flooded */

/* text typed by customers or sent by their browser goes into emails without links or control characters */
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, ' ').replace(/(https?:\/\/|www\.)\S*/gi, '').replace(/\b[a-z0-9-]+\.(com|net|org|lk|io|me|co|info|xyz|ru|top|ly)\b\S*/gi, '').trim().slice(0, n || 120);
const esc = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = n => 'LKR ' + Number(n || 0).toLocaleString('en-US');
const isEmail = v => /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(String(v || ''));

/* true while this kind of email is under its daily maximum */
const days = new Map();
function underDaily(key, max) {
  const now = Date.now(), times = (days.get(key) || []).filter(t => now - t < 864e5);
  if (times.length >= max) return false;
  days.set(key, times.concat(now)); if (days.size > 5000) days.clear();
  return true;
}

async function send(to, subject, lines, limit, htmlBody) {
  if (!sender || !isEmail(to)) return false;
  const now = Date.now(), key = String(to).toLowerCase(), times = (sent.get(key) || []).filter(t => now - t < 3600e3);
  if (limit !== false && times.length >= 10) return false;
  sent.set(key, times.concat(now)); if (sent.size > 5000) sent.clear();
  const text = lines.join('\n') + '\n\nNewria\n' + base;
  const html = htmlBody || lines.map(l => '<p style="margin:0 0 8px">' + esc(l) + '</p>').join('') + '<p style="margin:16px 0 0">Newria<br><a href="' + esc(base) + '">' + esc(base) + '</a></p>';
  try { await sender(to, subject, text, html); return true; } catch (e) { console.error('Email failed (' + subject + '):', e.message); return false; }
}

const SUBJECT = { placed: 'We received your order', confirmed: 'Your order is confirmed', packed: 'Your order is packed', shipped: 'Your order is on the way', delivered: 'Your order was delivered', cancelled: 'Your order was cancelled', approved: 'Your request was approved', declined: 'About your request' };
function order(o, kind) {
  if (!SUBJECT[kind]) return;
  const first = clean(String((o.shipping || {}).name || '').split(' ')[0], 30);
  const wait = kind === 'placed' && require('./notify').isPending(o);   /* bank transfer, not paid yet */
  const lines = ['Hi ' + (first || 'there') + ',', (wait ? 'Your order is pending' : SUBJECT[kind]) + '. Order number: ' + o.no];
  if (kind === 'placed') {
    lines.push('E-RECEIPT', 'Date: ' + new Date(o.at || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Colombo' }), 'Payment: ' + ({ cod: 'Cash on delivery', bank: 'Bank transfer', card: 'Card', koko: 'Koko', mintpay: 'Mintpay', payzy: 'Payzy', voucher: 'Gift voucher' }[o.method] || clean(o.method, 20)));
    (o.items || []).forEach(i => lines.push(i.qty + ' × ' + clean((i.brand ? i.brand + ' ' : '') + i.name, 160) + ' = ' + money(i.price * i.qty)));
    if (o.subtotal) lines.push('Subtotal: ' + money(o.subtotal));
    if (o.discount) lines.push('Discount: ' + money(o.discount));
    if (o.points) lines.push('Points used: ' + o.points);
    lines.push('Delivery: ' + (o.delivery ? money(o.delivery) : 'Free'));
    if (o.gift && o.gift.fee) lines.push('Gift wrap: ' + money(o.gift.fee));
    if (o.voucher && o.voucher.amount) lines.push('Paid with gift voucher: ' + money(o.voucher.amount));
    lines.push('Total: ' + money(o.total));
    lines.push(o.method === 'voucher' ? 'Your gift voucher paid for the whole order. We will confirm it soon.' : o.method === 'bank' ? 'Please upload your payment slip in Track my order or send it to us on WhatsApp with your order number. We confirm your order once the Newria team approves your payment.' : 'Please keep the amount ready for the delivery rider.');
  }
  if (kind === 'shipped' && o.tracking) lines.push((o.courier ? 'Courier: ' + o.courier + '. ' : '') + 'Tracking number: ' + o.tracking);
  if ((kind === 'approved' || kind === 'declined') && o.request) lines.push('Your request to ' + o.request.type + ' this order was ' + kind + '.' + (kind === 'approved' && o.request.type === 'return' ? ' We will contact you to arrange it.' : ''));
  if (o.note && kind !== 'placed') lines.push('Note from Newria: ' + o.note);
  if (kind === 'declined' && o.request && o.request.answer) lines.push('Reason: ' + clean(o.request.answer, 200));
  lines.push('You can follow your order with "Track my order" on our website.');
  const to = o.email || (o.shipping || {}).email;
  /* order confirmations can be asked for by anyone who places an order, so they are capped per address and for the whole shop */
  if (kind === 'placed' && !(isEmail(to) && underDaily('to:' + String(to).toLowerCase(), 5) && underDaily('confirmations', 150))) return;
  /* the same email in the Newria look (see emails.js); the plain lines above stay as the text version */
  const extra = [];
  if (kind === 'placed') extra.push(o.method === 'voucher' ? 'Your gift voucher paid for the whole order. We will confirm it soon.' : o.method === 'bank' ? 'Please upload your payment slip in Track my order or send it to us on WhatsApp with your order number. We confirm your order once the Newria team approves your payment.' : 'Please keep the amount ready for the delivery rider.');
  if (kind === 'shipped' && o.tracking) { if (o.courier) extra.push('Courier: ' + clean(o.courier, 40)); extra.push('Tracking number: ' + clean(o.tracking, 60)); }
  if ((kind === 'approved' || kind === 'declined') && o.request) extra.push('Your request: ' + o.request.type + ' this order was ' + kind + '.' + (kind === 'approved' && o.request.type === 'return' ? ' We will contact you to arrange it.' : ''));
  if (o.note && kind !== 'placed') extra.push('Note from Newria: ' + clean(o.note, 400));
  if (kind === 'declined' && o.request && o.request.answer) extra.push('Reason: ' + clean(o.request.answer, 200));
  let html = '';
  try {
    if (kind === 'placed') { let shop = {}; try { shop = require('./control').settings(); } catch (x) {} html = require('./emails').receipt(base, o, first, extra, { email: shop.email || 'newria.lk@gmail.com', whatsapp: shop.whatsapp }); }
    else html = require('./emails').order(base, o, kind, first, extra);
  } catch (e) { console.error('Order email look:', e.message); }
  send(to, (wait ? 'Your Newria order is pending' : kind === 'placed' ? 'Your Newria receipt' : SUBJECT[kind]) + ' ' + o.no, lines, undefined, html);
}

/* the new order email to the shop */
function ownerOrder(o) {
  if (!underDaily('shop-orders', 200)) return;
  const s = o.shipping || {};
  const wait = require('./notify').isPending(o);   /* a bank transfer is not an order until its payment is confirmed */
  const lines = [(wait ? 'Bank transfer waiting for payment ' : 'New order ') + o.no + (o.test ? ' (test order)' : ''), 'Payment: ' + (o.method === 'cod' ? 'Cash on delivery' : o.method === 'bank' ? 'Bank transfer' : clean(o.method, 20))];
  (o.items || []).forEach(i => lines.push(i.qty + ' × ' + clean((i.brand ? i.brand + ' ' : '') + i.name, 160) + ' @ ' + money(i.price)));
  lines.push('Subtotal: ' + money(o.subtotal), 'Discount: ' + (o.discount ? money(o.discount) + ' (' + clean(o.discountCode, 30) + ')' : 'None'), 'Points used: ' + (o.points || 'None'),
    'Delivery: ' + (o.delivery ? money(o.delivery) : 'Free'), 'Gift wrap: ' + (o.gift && o.gift.fee ? money(o.gift.fee) : 'None'), (o.voucher && o.voucher.amount ? 'Paid with gift voucher ' + o.voucher.code + ': ' + money(o.voucher.amount) : 'Gift voucher: None'), 'Total: ' + money(o.total),
    'Gift: ' + (o.gift ? [o.gift.wrap ? 'wrap it' : '', o.gift.hide ? 'no prices on the packing slip' : '', o.gift.note ? 'note: ' + clean(o.gift.note, 300) : ''].filter(Boolean).join(', ') : 'No'),
    'Customer: ' + clean(s.name, 100), 'Phone: ' + clean(s.phone, 30), 'Email: ' + (isEmail(s.email) ? s.email : 'not given'),
    'Address: ' + clean([s.address1, s.address2, s.city, s.district, s.postal].filter(Boolean).join(', '), 500), 'Customer note: ' + (clean(s.notes, 300) || 'None'));
  if (o.checkNote) lines.push('Please check: ' + String(o.checkNote).replace(/[<>]/g, ' '));
  send(owner, (wait ? 'Waiting for payment ' : 'New order ') + o.no + ' - ' + money(o.total), lines, false);
}

module.exports = {
  setup(sendMail, baseUrl, ownerEmail) { sender = sendMail; base = baseUrl; owner = ownerEmail; },
  clean, isEmail, send, order, ownerOrder, base: () => base,
  owner(subject, lines) { return send(owner, subject, lines, false); }
};
