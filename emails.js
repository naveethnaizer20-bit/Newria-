'use strict';
/**
 * The Newria look for customer emails: the homepage logo (public/images/email/newria-logo.png), a soft pink
 * background, a white card, product photos, totals and a black rounded button.
 * Built with tables and inline styles so it shows the same in Gmail, Apple Mail and Outlook.
 * Used by mail.js (order emails) and cartmail.js (cart reminders).
 */
const esc = v => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const money = n => 'LKR ' + Number(n || 0).toLocaleString('en-US');
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Helvetica,Arial,sans-serif";
const SERIF = "'Playfair Display',Georgia,'Times New Roman',serif";

/* a product photo from the website, only from its own image folders */
function photo(base, img) {
  const p = String(img || '').replace(/^\/+/, '');
  if (!/^(images|media)\/[\w\-./%]+\.(jpe?g|png|webp|gif)$/i.test(p) || /photo-coming-soon/.test(p) || p.includes('..')) return '';
  return base + '/' + p;
}
function itemRows(base, items, showQty) {
  return (items || []).map(i => {
    const src = photo(base, i.img);
    const pic = src
      ? '<img src="' + esc(src) + '" width="60" height="60" alt="" style="display:block;width:60px;height:60px;border-radius:14px;background:#f7f5f1;object-fit:contain">'
      : '<div style="width:60px;height:60px;border-radius:14px;background:#f6eef1;text-align:center;font:italic 24px/60px ' + SERIF + ';color:#b98a9a">' + esc(String(i.brand || 'N').charAt(0)) + '</div>';
    const name = String(i.name || '').split(' · ');
    return '<tr><td style="padding:12px 0;border-top:1px solid #f0ecef;width:60px" valign="middle">' + pic + '</td>' +
      '<td style="padding:12px 12px;border-top:1px solid #f0ecef;font-family:' + FONT + '" valign="middle">' +
      '<div style="font-size:14.5px;font-weight:600;color:#1d1d1f">' + esc(i.brand || '') + '</div>' +
      '<div style="font-size:13px;color:#86868b;line-height:1.45">' + esc(name.join(' · ')) + (showQty ? ' · Qty ' + esc(i.qty) : '') + '</div></td>' +
      '<td style="padding:12px 0;border-top:1px solid #f0ecef;font-family:' + FONT + ';font-size:14.5px;font-weight:600;color:#1d1d1f;white-space:nowrap" align="right" valign="middle">' + money(i.price * (i.qty || 1)) + '</td></tr>';
  }).join('');
}
function row(label, value, big) {
  const st = big ? 'font-size:17px;font-weight:700;color:#1d1d1f;padding-top:10px' : 'font-size:14px;color:#4a4a4f;padding-top:4px';
  return '<tr><td style="font-family:' + FONT + ';' + st + '">' + esc(label) + '</td><td align="right" style="font-family:' + FONT + ';' + st + '">' + esc(value) + '</td></tr>';
}
function button(href, text) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0 4px"><tr><td align="center" bgcolor="#1d1d1f" style="border-radius:30px">' +
    '<a href="' + esc(href) + '" style="display:block;padding:14px 20px;font-family:' + FONT + ';font-size:15px;font-weight:500;color:#ffffff;text-decoration:none;border-radius:30px">' + esc(text) + '</a></td></tr></table>';
}
function box(parts) {
  return '<div style="background:#faf8fa;border-radius:16px;padding:14px 16px;margin-top:16px;font-family:' + FONT + ';font-size:13.5px;line-height:1.6;color:#4a4a4f">' +
    parts.filter(Boolean).map(p => '<div style="margin-bottom:6px">' + (p[0] ? '<b style="color:#1d1d1f">' + esc(p[0]) + '</b><br>' : '') + esc(p[1]) + '</div>').join('') + '</div>';
}
function steps(kind) {
  const ORDER = ['placed', 'confirmed', 'shipped', 'delivered'], NAMES = ['Placed', 'Confirmed', 'On the way', 'Delivered'];
  const at = { placed: 0, confirmed: 1, packed: 1, shipped: 2, delivered: 3 }[kind];
  if (at == null) return '';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px"><tr>' + ORDER.map((k, i) => {
    const done = i < at || (i === at && kind === 'delivered'), now = i === at, on = done || now;
    const dot = '<div style="width:24px;height:24px;margin:0 auto 6px;border-radius:12px;background:' + (on ? '#1d1d1f' : '#ece7eb') + ';color:#fff;font:600 12px/24px ' + FONT + ';text-align:center">' + (done ? '&#10003;' : (i + 1)) + '</div>';
    return '<td width="25%" align="center" style="font-family:' + FONT + ';font-size:11.5px;color:' + (on ? '#1d1d1f' : '#86868b') + ';font-weight:' + (now ? 600 : 400) + '">' + dot + NAMES[i] + '</td>';
  }).join('') + '</tr></table>';
}
/* the whole email around a white card */
function page(base, inner, footer, preheader) {
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>' +
    '<body style="margin:0;padding:0;background:#f3eff2">' +
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + esc(preheader || '') + '</div>' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f3eff2"><tr><td align="center" style="padding:22px 12px 30px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:540px">' +
    '<tr><td bgcolor="#ffffff" style="background:#ffffff;border-radius:22px;padding:22px 22px 26px">' +
    '<div style="text-align:center;margin:0 0 10px"><a href="' + esc(base) + '"><img src="' + esc(base) + '/images/email/newria-logo.png" width="150" alt="Newria" style="display:inline-block;width:150px;height:auto;border:0"></a></div>' +
    inner + '</td></tr>' +
    '<tr><td align="center" style="padding:18px 10px 0;font-family:' + FONT + ';font-size:12px;line-height:1.7;color:#8a868c">' + footer +
    '<br>&copy; 2027 Newria. All rights reserved.</td></tr></table></td></tr></table></body></html>';
}
const H1 = t => '<h1 style="margin:6px 0 8px;font-family:' + SERIF + ';font-weight:400;font-size:26px;line-height:1.25;color:#1d1d1f;text-align:center">' + esc(t) + '</h1>';
const SUB = t => '<p style="margin:0 0 18px;font-family:' + FONT + ';font-size:14.5px;line-height:1.55;color:#6b6661;text-align:center">' + esc(t) + '</p>';
const PILL = t => '<div style="text-align:center;margin:0 0 6px"><span style="display:inline-block;background:#f3dde1;color:#8a3a57;border-radius:30px;padding:5px 12px;font-family:' + FONT + ';font-size:12px;font-weight:600">' + esc(t) + '</span></div>';
const NOTE = t => '<p style="margin:8px 0 0;font-family:' + FONT + ';font-size:12.5px;line-height:1.5;color:#86868b;text-align:center">' + esc(t) + '</p>';

const HEAD = {
  placed: ['Thank you for your order', 'we received your order. Here is your receipt.'],
  confirmed: ['Your order is confirmed', 'we are getting your order ready.'],
  packed: ['Your order is packed', 'your order is packed and will leave us soon.'],
  shipped: ['Your order is on the way', 'your parcel has left us and is on its way to you.'],
  delivered: ['Your order was delivered', 'we hope you love everything. If anything is not right, message us in Contact us.'],
  cancelled: ['Your order was cancelled', 'your order was cancelled.'],
  approved: ['Your request was approved', 'we have answered your request.'],
  declined: ['About your request', 'we have answered your request.']
};
const PAY = { cod: 'Cash on delivery', bank: 'Bank transfer', card: 'Card', koko: 'Koko', mintpay: 'Mintpay', payzy: 'Payzy', voucher: 'Gift voucher' };

/* an order email: o is the order, kind its status, extra the plain lines mail.js already wrote (notes, reasons) */
function order(base, o, kind, first, extra) {
  const h = HEAD[kind] || HEAD.confirmed, s = o.shipping || {};
  let inner = PILL('Order ' + o.no) + H1(h[0]) + SUB('Hi ' + (first || 'there') + ', ' + h[1]) + steps(kind);
  inner += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + itemRows(base, o.items, true) + '</table>';
  inner += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #f0ecef;margin-top:2px;padding-top:6px">' +
    (o.subtotal ? row('Items', money(o.subtotal)) : '') + (o.discount ? row('Discount', '− ' + money(o.discount)) : '') +
    (o.points ? row('Points used', String(o.points)) : '') + row('Delivery', o.delivery ? money(o.delivery) : 'Free') +
    (o.gift && o.gift.fee ? row('Gift wrap', money(o.gift.fee)) : '') + (o.voucher && o.voucher.amount ? row('Paid with gift voucher', '− ' + money(o.voucher.amount)) : '') +
    row('Total', money(o.total), true) + '</table>';
  inner += button(base + '/?track=1', 'Track my order');
  const addr = [s.name, s.address1, s.address2, s.city].filter(Boolean).join(', ');
  inner += box([addr ? ['Delivering to', addr] : null, ['Payment', (PAY[o.method] || 'Payment') + (o.paid ? ', confirmed' : '')]]
    .concat((extra || []).map(l => { const m = /^([^:]{3,40}):\s*(.+)$/.exec(l); return m ? [m[1], m[2]] : ['', l]; })));
  return page(base, inner, 'Questions? Message us in Contact us on <a href="' + esc(base) + '" style="color:#5a565c;text-decoration:none">newria.com.lk</a><br>' +
    '<a href="' + esc(base) + '/returns.html" style="color:#5a565c;text-decoration:none;margin:0 6px">Returns</a><a href="' + esc(base) + '/privacy.html" style="color:#5a565c;text-decoration:none;margin:0 6px">Privacy Policy</a>', h[0] + ' · Order ' + o.no);
}

/* the e-receipt sent when an order is placed: shop details, order details, who it is for, every item with its price,
   totals and payment status, laid out like a printed receipt */
function receipt(base, o, first, extra, shop) {
  shop = shop || {}; const s = o.shipping || {};
  const when = new Date(o.at || Date.now());
  const date = when.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Colombo' }) + ', ' +
    when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Colombo' });
  const status = o.paid ? 'Paid' : o.method === 'cod' ? 'Pay on delivery' : o.method === 'voucher' ? 'Paid with gift voucher' : o.method === 'bank' ? 'Awaiting bank transfer' : 'Awaiting payment';
  const cell = (k, v) => '<td width="50%" valign="top" style="padding:8px 0;font-family:' + FONT + '"><div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#9a8f95">' + esc(k) + '</div><div style="font-size:14px;color:#1d1d1f;font-weight:600;margin-top:2px">' + esc(v) + '</div></td>';
  let inner = '<div style="text-align:center;margin:0 0 4px"><span style="display:inline-block;background:#f3dde1;color:#8a3a57;border-radius:30px;padding:5px 14px;font-family:' + FONT + ';font-size:12px;font-weight:700;letter-spacing:.08em">E-RECEIPT</span></div>' +
    (!o.paid && o.method === 'bank' ? H1('Your order is pending') + SUB('Hi ' + (first || 'there') + ', we will confirm your order once your bank transfer is approved.') : H1('Thank you for your order') + SUB('Hi ' + (first || 'there') + ', here is the receipt for your Newria order.'));
  inner += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #f0ecef;border-bottom:1px solid #f0ecef;margin:0 0 6px">' +
    '<tr>' + cell('Order number', o.no) + cell('Date', date) + '</tr><tr>' + cell('Payment method', PAY[o.method] || 'Payment') + cell('Payment status', status) + '</tr></table>';
  const addr = [s.address1, s.address2, [s.city, s.district].filter(Boolean).join(', '), s.postal].filter(Boolean).join(', ');
  inner += '<div style="font-family:' + FONT + ';font-size:13.5px;line-height:1.6;color:#4a4a4f;margin:12px 0 4px"><div style="font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#9a8f95">Billed and delivered to</div>' +
    '<b style="color:#1d1d1f">' + esc(s.name || '') + '</b><br>' + [s.phone, s.email || o.email, addr].filter(Boolean).map(esc).join('<br>') + '</div>';
  inner += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:10px">' +
    '<tr><td colspan="2" style="font-family:' + FONT + ';font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#9a8f95;padding-bottom:4px">Items</td><td align="right" style="font-family:' + FONT + ';font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#9a8f95;padding-bottom:4px">Amount</td></tr>' +
    (o.items || []).map(i => {
      const src = photo(base, i.img);
      const pic = src ? '<img src="' + esc(src) + '" width="48" height="48" alt="" style="display:block;width:48px;height:48px;border-radius:12px;background:#f7f5f1;object-fit:contain">' : '<div style="width:48px;height:48px;border-radius:12px;background:#f6eef1"></div>';
      return '<tr><td width="48" style="padding:10px 0;border-top:1px solid #f0ecef" valign="middle">' + pic + '</td>' +
        '<td style="padding:10px 12px;border-top:1px solid #f0ecef;font-family:' + FONT + '" valign="middle"><div style="font-size:14px;font-weight:600;color:#1d1d1f">' + esc((i.brand ? i.brand + ' ' : '') + String(i.name || '')) + '</div>' +
        '<div style="font-size:12.5px;color:#86868b">' + esc(i.qty) + ' × ' + money(i.price) + '</div></td>' +
        '<td align="right" valign="middle" style="padding:10px 0;border-top:1px solid #f0ecef;font-family:' + FONT + ';font-size:14px;font-weight:600;color:#1d1d1f;white-space:nowrap">' + money(i.price * i.qty) + '</td></tr>';
    }).join('') + '</table>';
  inner += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #f0ecef;margin-top:2px;padding-top:6px">' +
    (o.subtotal ? row('Subtotal', money(o.subtotal)) : '') + (o.discount ? row('Discount', '− ' + money(o.discount)) : '') +
    (o.points ? row('Points used', '− ' + money(o.points)) : '') + row('Delivery', o.delivery ? money(o.delivery) : 'Free') +
    (o.gift && o.gift.fee ? row('Gift wrap', money(o.gift.fee)) : '') + (o.voucher && o.voucher.amount ? row('Paid with gift voucher', '− ' + money(o.voucher.amount)) : '') +
    row('Total', money(o.total), true) + '</table>';
  if ((extra || []).length) inner += box((extra || []).map(l => ['', l]));
  inner += button(base + '/?track=1', 'Track my order');
  const wa = String(shop.whatsapp || '').replace(/\D/g, '');
  const contact = [shop.email ? '<a href="mailto:' + esc(shop.email) + '" style="color:#5a565c;text-decoration:none">' + esc(shop.email) + '</a>' : '', wa ? 'WhatsApp +' + esc(wa) : ''].filter(Boolean).join(' · ');
  return page(base, inner, '<b style="color:#5a565c">Newria</b> · Korean and global beauty, delivered across Sri Lanka<br>' +
    '<a href="' + esc(base) + '" style="color:#5a565c;text-decoration:none">newria.com.lk</a>' + (contact ? ' · ' + contact : '') + '<br>' +
    'This e-receipt was issued for order ' + esc(o.no) + '. Please keep it for your records.<br>' +
    '<a href="' + esc(base) + '/returns.html" style="color:#5a565c;text-decoration:none;margin:0 6px">Returns</a><a href="' + esc(base) + '/privacy.html" style="color:#5a565c;text-decoration:none;margin:0 6px">Privacy Policy</a>', 'Your Newria e-receipt · Order ' + o.no);
}

/* the one time "you left these in your cart" email */
function cart(base, first, items, freeOver, offLink) {
  const total = items.reduce((t, i) => t + i.price * i.qty, 0);
  let inner = H1('Still thinking it over?') + SUB('Hi ' + (first || 'there') + ', you left these in your cart. We have kept them for you so you can pick up right where you left off.');
  inner += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + itemRows(base, items, false) + '</table>';
  inner += '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #f0ecef;margin-top:2px;padding-top:6px">' + row('Cart total', money(total), true) +
    (freeOver > 0 && total < freeOver ? '<tr><td colspan="2" style="font-family:' + FONT + ';font-size:13.5px;color:#4a4a4f;padding-top:4px">Add ' + money(freeOver - total) + ' more for free delivery</td></tr>' : '') + '</table>';
  inner += button(base + '/?cart=1', 'Return to my cart') + NOTE('Prices and stock can change, so we cannot hold items for long.');
  return page(base, inner, 'You get this once because you have a Newria account.<br><a href="' + esc(offLink) + '" style="color:#5a565c;text-decoration:none;font-weight:500">Don\'t send cart reminders</a>', 'You left something in your Newria cart');
}

module.exports = { order, receipt, cart, money };
