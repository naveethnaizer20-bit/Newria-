'use strict';
/**
 * Newria payment slips: Newria AI reads a bank transfer slip and checks it against the order.   POST /api/slips
 *   { action: 'upload', no, contact?, image }   the customer of that order (logged in, or with the phone/email used at checkout)
 *                                               -> { ok, state, message }   the slip is saved with the order and checked
 *   { action: 'find', image, phone? }           owner or staff: a slip that came on WhatsApp. Finds the orders it belongs to
 *                                               -> { ok, id, read, matches: [{ order, check, why }] }
 *   { action: 'attach', id, no }                owner or staff: keep that slip with the chosen order -> { ok, order }
 *   { action: 'image', id }                     owner or staff: the slip photo -> { ok, image }
 *
 * How the check stays accurate:
 *   1. Newria AI only READS the slip. It is never told the order details, so it cannot "see" what it expects.
 *   2. It reads every slip twice, separately. If the two readings disagree on the amount, date, reference or account,
 *      the slip is marked "Please check" instead of passed.
 *   3. The matching itself is done by exact rules in this file, not by the AI: the amount must equal the order total
 *      to the rupee, the date must be on or after the order date, the account must be yours, the same slip photo or
 *      bank reference must not have been used for another order, and the transfer must show as successful.
 *   4. Nothing is marked paid automatically. The owner or staff still taps "Mark payment received" after checking the
 *      money has reached the bank account, because a slip is only a picture and only the bank can prove the money arrived.
 *
 * Settings on Render (Environment):
 *   OPENAI_API_KEY        reads the slips (the same key as the chat). GEMINI_API_KEY is the backup
 *   NEWRIA_BANK_ACCOUNT   your bank account number (digits only). Used to check the slip was paid into your account
 *   NEWRIA_BANK_NAME      the account holder name as it shows on slips (optional)
 * Slip photos are saved privately in DATA_DIR/slips (never on the website and not in the backup) and deleted after 90 days.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const roles = require('./roles');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const ORDERS = path.join(DATA_DIR, 'orders.json');
const DIR = path.join(DATA_DIR, 'slips');
const KEEP_DAYS = 90;
const API = 'https://generativelanguage.googleapis.com/v1beta/models/';
const MODELS = [process.env.GEMINI_MODEL || 'gemini-3.8-flash', process.env.GEMINI_BACKUP_MODEL || 'gemini-3.1-flash-lite'];

const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
const str = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const digits = v => String(v || '').replace(/\D/g, '');
function readOrders() { try { const d = JSON.parse(fs.readFileSync(ORDERS, 'utf8')); return { orders: Array.isArray(d.orders) ? d.orders : [] }; } catch (e) { return { orders: [] }; } }
function writeOrders(d) { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(ORDERS + '.tmp', JSON.stringify(d)); fs.renameSync(ORDERS + '.tmp', ORDERS); }

const hits = new Map();
function limited(key, max, ms) {
  const now = Date.now(), a = (hits.get(key) || []).filter(t => now - t < ms);
  a.push(now); hits.set(key, a); if (hits.size > 20000) hits.clear();
  return a.length > max;
}

/* ---------- reading the slip (Newria AI) ---------- */
const PROMPT = `You are the payment slip reader for Newria, an online shop in Sri Lanka. You are shown one picture that a customer says is a bank transfer slip or a screenshot of an online banking transfer (any Sri Lankan bank or app, sometimes a deposit slip or ATM receipt).

Your only job is to copy what is printed. Rules:
- Copy values exactly as printed. Never guess, never round, never fill in a value you cannot clearly see. If a field is not visible or not readable, leave it empty ("" or null).
- amount: the amount that was transferred or deposited, as a number in rupees (for "LKR 12,800.00" give 12800). Not the account balance, not a fee, not a limit. If there are several amounts and you cannot tell which one is the transfer, give null.
- amount_text: the transferred amount exactly as printed, including the currency.
- date: the transaction date as YYYY-MM-DD. Sri Lankan slips usually write the day first (21/12/2026 = 2026-12-21). If the day and month order is truly unclear, give "".
- reference: the transaction or reference number exactly as printed.
- remarks: any narration, description, remarks or "purpose" text the payer typed, exactly as printed.
- order_number_text: if anything on the slip looks like a Newria order number (usually NW and 5 digits, for example NW48213 or a longer older number like NW261221K3Z9Q), copy it character by character exactly as printed, keeping the difference between the letter O and the digit 0 and between I, L and 1. If it is cut off, copy only the part that is visible. If there is none, give "".
- to_name and to_account: the receiving (beneficiary) account holder and account number as printed, including any XXXX masking.
- from_name: the payer's name as printed.
- status: "successful" if the slip clearly says the transfer was successful or completed (or it is a stamped deposit slip), "pending" if it says pending or processing, "failed" if it says failed or rejected, otherwise "unclear".
- is_payment_slip: false if the picture is not a payment slip or transfer confirmation at all.
- readable: "clear", "partly" or "poor".
- edit_signs: list anything that looks digitally edited (digits in a different font, size or colour from the text around them, misaligned numbers, smudged or pasted areas, a cut off top or bottom). An empty list if nothing looks edited. Do not guess.`;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    is_payment_slip: { type: 'BOOLEAN' },
    readable: { type: 'STRING', enum: ['clear', 'partly', 'poor'] },
    status: { type: 'STRING', enum: ['successful', 'pending', 'failed', 'unclear'] },
    amount: { type: 'NUMBER', nullable: true },
    amount_text: { type: 'STRING' },
    date: { type: 'STRING' },
    time: { type: 'STRING' },
    reference: { type: 'STRING' },
    remarks: { type: 'STRING' },
    order_number_text: { type: 'STRING' },
    bank: { type: 'STRING' },
    from_name: { type: 'STRING' },
    to_name: { type: 'STRING' },
    to_account: { type: 'STRING' },
    edit_signs: { type: 'ARRAY', items: { type: 'STRING' } }
  },
  required: ['is_payment_slip', 'readable', 'status', 'amount', 'amount_text', 'date', 'reference', 'remarks', 'to_name', 'to_account', 'edit_signs']
};

async function readOnce(key, mime, b64, model) {
  const payload = {
    detail: 'high',   /* OpenAI looks at the slip at full size, small print matters here */
    systemInstruction: { parts: [{ text: PROMPT }] },
    contents: [{ role: 'user', parts: [{ inlineData: { mimeType: mime, data: b64 } }, { text: 'Read this payment slip.' }] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, maxOutputTokens: 3000, temperature: 0,
      thinkingConfig: { thinkingLevel: process.env.NEWRIA_SLIP_THINKING || 'medium' } }
  };
  const first = model === MODELS[0] || !key ? await require('./newria-ai').askOpenAI(payload, 25000, true) : null;
  if (first && typeof first.is_payment_slip === 'boolean') return clean(first);
  if (!key) return null;
  delete payload.detail;
  for (const think of [true, false]) {
    if (!think) delete payload.generationConfig.thinkingConfig;
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 40000);
      const r = await fetch(API + encodeURIComponent(model) + ':generateContent', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(payload), signal: ctl.signal });
      clearTimeout(t);
      const data = await r.json().catch(() => null);
      if (!r.ok) { console.error('[slips]', model, r.status, data && data.error && data.error.message); if (r.status === 400 && think) continue; return null; }
      const parts = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
      const text = parts.filter(p => typeof p.text === 'string' && !p.thought).map(p => p.text).join('').trim();
      return clean(JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '')));
    } catch (e) { console.error('[slips]', model, e && e.message); return null; }
  }
  return null;
}
function clean(o) {
  o = o || {};
  const amt = Number(o.amount);
  return {
    is_payment_slip: o.is_payment_slip !== false,
    readable: ['clear', 'partly', 'poor'].includes(o.readable) ? o.readable : 'poor',
    status: ['successful', 'pending', 'failed', 'unclear'].includes(o.status) ? o.status : 'unclear',
    amount: o.amount === null || o.amount === '' || !Number.isFinite(amt) || amt <= 0 ? null : Math.round(amt * 100) / 100,
    amount_text: str(o.amount_text, 40), date: /^\d{4}-\d{2}-\d{2}$/.test(String(o.date || '')) ? o.date : '', time: str(o.time, 20),
    reference: str(o.reference, 60), remarks: str(o.remarks, 200), order_number_text: str(o.order_number_text, 40), bank: str(o.bank, 60),
    from_name: str(o.from_name, 100), to_name: str(o.to_name, 100), to_account: str(o.to_account, 40),
    edit_signs: (Array.isArray(o.edit_signs) ? o.edit_signs : []).slice(0, 4).map(x => str(x, 140)).filter(Boolean)
  };
}
/* two separate readings. The result keeps the fields they agree on and lists where they differ */
async function readSlip(mime, b64) {
  const key = process.env.GEMINI_API_KEY;
  if (!key && !process.env.OPENAI_API_KEY) return { error: 'Newria AI is not set up (the AI key is missing).' };
  let [a, b] = await Promise.all([readOnce(key, mime, b64, MODELS[0]), readOnce(key, mime, b64, MODELS[0])]);
  if (!a && !b) { [a, b] = await Promise.all([readOnce(key, mime, b64, MODELS[1]), readOnce(key, mime, b64, MODELS[1])]); }
  if (!a && !b) return { error: 'Newria AI is busy. Please try again in a minute.' };
  if (!a || !b) { const one = a || b; one.nos = []; one.nos_once = numbersIn(one); return { read: one, differ: ['second reading failed'] }; }
  const differ = [];
  if (a.amount !== b.amount) differ.push('amount');
  if (a.date !== b.date) differ.push('date');
  if (digits(a.reference) !== digits(b.reference) && a.reference.toLowerCase() !== b.reference.toLowerCase()) differ.push('reference');
  if (digits(a.to_account) !== digits(b.to_account)) differ.push('account');
  if (a.is_payment_slip !== b.is_payment_slip) differ.push('slip type');
  const pick = (x, y) => (x === y ? x : '');
  const read = Object.assign({}, a, {
    amount: a.amount === b.amount ? a.amount : null,
    date: pick(a.date, b.date),
    status: a.status === b.status ? a.status : 'unclear',
    is_payment_slip: a.is_payment_slip && b.is_payment_slip,
    readable: a.readable === 'poor' || b.readable === 'poor' ? 'poor' : (a.readable === 'partly' || b.readable === 'partly' ? 'partly' : 'clear'),
    edit_signs: Array.from(new Set(a.edit_signs.concat(b.edit_signs))).slice(0, 4),
    amounts: a.amount === b.amount ? undefined : [a.amount, b.amount]
  });
  /* order numbers: only what BOTH readings found counts as written on the slip */
  const na = numbersIn(a), nb = numbersIn(b);
  read.nos = na.filter(x => nb.some(y => y.raw === x.raw));
  read.nos_once = na.concat(nb).filter(x => !read.nos.some(y => y.raw === x.raw));
  if (read.nos_once.length) differ.push('order number');
  return { read, differ };
}

/* ---------- matching: exact rules, no AI ---------- */
const money = n => 'LKR ' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
const dayOf = t => { const d = new Date(t + 5.5 * 3600e3); return d.toISOString().slice(0, 10); };   /* Sri Lanka date */
/* ---- order numbers on a slip ----
   An order number is #NW + 5 digits (for example #NW48213). Orders placed before January 2027 have a longer one:
   #NW + 6 date digits + 5 letters or digits (for example #NW261221K3Z9Q).
   Customers write it with or without #, with spaces or dashes, and bank remarks are often cut short. */
const LOOK = { O: '0', Q: '0', D: '0', I: '1', L: '1', S: '5', B: '8', Z: '2', G: '6' };
const canon = x => x.replace(/[OQDILSBZG]/g, c => LOOK[c]);
function numbersIn(r) {
  const out = [], seen = new Set();
  [r.order_number_text, r.remarks, r.reference].forEach(t => {
    const up = String(t || '').toUpperCase();
    /* single spaces or dashes inside the number are allowed. The number must end where the text ends or at a space,
       so "NW261221K3Z BALANCE" is read as a cut off number, never as K3ZBA */
    let m; const re = /N\s?W[\s\-#.:_/]{0,2}((?:[0-9OILSBZ][\s\-]?){5}[0-9OILSBZ])[\s\-]{0,2}([A-Z0-9](?:[\s\-]?[A-Z0-9]){0,4})(?![A-Z0-9])/g;
    while ((m = re.exec(up))) {
      const raw = '#NW' + canon(m[1].replace(/[\s\-]/g, '')) + m[2].replace(/[\s\-]/g, '');
      if (!/^#NW2[5-9][01]\d[0-3]\d/.test(raw)) continue;   /* the long numbers start with a date */
      if (raw.length < 12 || seen.has(raw)) continue; seen.add(raw);
      out.push({ raw, full: raw.length === 14 });
    }
    const sh = /(?<![A-Z0-9])N\s?W[\s\-#.:_/]{0,2}((?:[0-9OILSBZ][\s\-]?){4}[0-9OILSBZ])(?![A-Z0-9])/g;
    while ((m = sh.exec(up))) {
      const raw = '#NW' + canon(m[1].replace(/[\s\-]/g, ''));
      if (raw[3] === '2' || seen.has(raw)) continue; seen.add(raw);
      out.push({ raw, full: true });
    }
  });
  return out;
}
/* how a number from the slip relates to an order number: exact, lookalike (O and 0 etc.), partial (cut off) or no */
function relate(x, no) {
  if (x.full && x.raw === no) return 'exact';
  if (x.full && canon(x.raw.slice(3)) === canon(no.slice(3))) return 'lookalike';
  if (!x.full && no.startsWith(x.raw) && x.raw.length >= 12) return 'partial';
  if (!x.full && canon(no.slice(3)).startsWith(canon(x.raw.slice(3))) && x.raw.length >= 12) return 'partial';
  return 'no';
}
const words = s => String(s || '').toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !['mrs', 'miss', 'the', 'pvt', 'ltd'].includes(w));

function check(order, slip, all) {
  const r = slip.read || {}, out = [];
  const add = (lvl, t) => out.push({ lvl, t });
  if (!r.is_payment_slip) add('bad', 'This picture does not look like a payment slip.');
  if (r.readable === 'poor') add('warn', 'The slip is hard to read. Please check it by eye.');
  if (slip.differ && slip.differ.length) add('warn', 'Newria AI read the slip twice and got different ' + slip.differ.join(', ') + '. Please check by eye.');
  if (r.status === 'failed') add('bad', 'The slip says the transfer failed.');
  else if (r.status === 'pending') add('warn', 'The slip says the transfer is still pending.');
  else if (r.status === 'unclear') add('warn', 'The slip does not clearly say the transfer was successful.');
  else add('ok', 'The slip shows the transfer as successful.');
  /* amount: to the rupee */
  const total = Number(order.total) || 0;
  if (r.amount == null) add('warn', r.amounts ? 'Amount read as ' + r.amounts.map(money).join(' and ') + '. Please check it.' : 'The amount could not be read.');
  else if (Math.abs(r.amount - total) < 0.5) add('ok', 'Amount ' + money(r.amount) + ' matches the order total.');
  else if (r.amount < total) {
    /* paid in parts: add up the other slips already kept with this order (each counted once) */
    const seenH = new Set([slip.hash]), before = (order.slips || []).filter(x => x.id !== slip.id && x.read && x.read.amount != null && !seenH.has(x.hash) && seenH.add(x.hash));
    const sum = before.reduce((t, x) => t + x.read.amount, 0) + r.amount;
    if (before.length && Math.abs(sum - total) < 0.5) add('ok', 'Amount ' + money(r.amount) + '. Together with the earlier slip' + (before.length > 1 ? 's' : '') + ' (' + before.map(x => money(x.read.amount)).join(', ') + ') it makes the full order total ' + money(total) + '.');
    else add('bad', 'Amount ' + money(r.amount) + ' is ' + money(total - r.amount) + ' less than the order total ' + money(total) + '.' + (before.length ? ' With the earlier slips it makes ' + money(sum) + '.' : ''));
  }
  else add('warn', 'Amount ' + money(r.amount) + ' is ' + money(r.amount - total) + ' more than the order total ' + money(total) + '.');
  /* date */
  if (!r.date) add('warn', 'The date could not be read.');
  else {
    const od = dayOf(order.at), today = dayOf(Date.now()), up = dayOf(slip.at || Date.now());
    if (r.date < od) add('bad', 'The slip is dated ' + r.date + ', before the order was placed on ' + od + '. It may be an old slip.');
    else if (r.date > up || r.date > today) add('bad', 'The slip is dated ' + r.date + ', which is in the future.');
    else if ((Date.parse(r.date) - Date.parse(od)) / 864e5 > 7) add('warn', 'The slip is dated ' + r.date + ', more than a week after the order.');
    else add('ok', 'Dated ' + r.date + ', after the order was placed.');
  }
  /* paid into Newria's account */
  const acc = digits(process.env.NEWRIA_BANK_ACCOUNT), seen = digits(r.to_account);
  if (!acc) add('warn', 'Your bank account number is not set on the server (NEWRIA_BANK_ACCOUNT), so the account was not checked.');
  else if (seen.length < 3) add('warn', 'The account it was paid into is not shown on the slip.');
  else if (acc === seen || (seen.length >= 3 && acc.endsWith(seen)) || (/[x*•]/i.test(r.to_account) && acc.endsWith(seen.slice(-4)))) add('ok', 'Paid into your account (' + r.to_account + ').');
  else add('bad', 'Paid into account ' + r.to_account + ', which is not your account.');
  const nm = words(process.env.NEWRIA_BANK_NAME);
  if (nm.length && r.to_name && !words(r.to_name).some(w => nm.includes(w))) add('warn', 'The account name on the slip (' + r.to_name + ') does not look like yours.');
  /* order number written on the slip: the most important link between the money and the order */
  const both = r.nos || [], once = r.nos_once || [], rel = x => relate(x, order.no);
  const exact = both.find(x => rel(x) === 'exact'), look = both.concat(once).find(x => rel(x) === 'lookalike'),
    part = both.concat(once).find(x => rel(x) === 'partial'), onceExact = once.find(x => rel(x) === 'exact');
  const other = both.find(x => x.full && rel(x) === 'no');
  if (other && !exact) add('bad', 'The slip shows order number ' + other.raw + ', which is a different order.');
  else if (exact) add('ok', 'The order number ' + order.no + ' is written on the slip (read the same both times).');
  else if (onceExact) add('warn', 'The order number ' + order.no + ' was read only once of the two readings. Please check it on the slip.');
  else if (look) add('warn', 'The slip shows ' + look.raw + '. It looks like ' + order.no + ' but a letter and number may be mixed up (like O and 0). Please check it on the slip.');
  else if (part) add('warn', 'The slip shows only part of an order number (' + part.raw + '…), probably cut off by the bank. It fits ' + order.no + '. Please check it.');
  else if (slip.by !== 'customer') add('warn', 'There is no order number on the slip, so this order was matched only by ' + (slip.matchedBy || 'amount') + '. Please confirm with the customer before marking it paid.');
  /* who paid: the payer name on the slip against the customer on the order (family members often pay, so this is a warning) */
  const cust = words((order.shipping || {}).name), payer = words(r.from_name);
  if (payer.length && cust.length) {
    if (payer.some(w => cust.includes(w))) add('ok', 'Paid by ' + r.from_name + ', the same name as the customer (' + order.shipping.name + ').');
    else add('warn', 'Paid by ' + r.from_name + ', but the customer on this order is ' + order.shipping.name + '. It may be a family member. Please check.');
  } else if (!r.from_name) add('warn', 'The payer\u2019s name is not shown on the slip.');
  /* the WhatsApp number the slip came from, against the phone on the order */
  const ph = digits(slip.phone).slice(-9);
  if (ph.length === 9) {
    if (digits(order.phone).slice(-9) === ph) add('ok', 'Sent from the same phone number as the order.');
    else add('warn', 'The slip came from ' + slip.phone + ', but the phone on this order is ' + ((order.shipping || {}).phone || 'different') + '. Please check it is the same customer.');
  }
  if (order.status === 'cancelled') add('bad', 'This order was cancelled.');
  if (order.paid) add('warn', 'This order is already marked paid.');
  /* used before? (the first earlier order it was used for is enough) */
  let used = '';
  for (const o of all) {
    if (o.no === order.no || used) continue;
    for (const s of o.slips || []) {
      if (s.id === slip.id) continue;
      if (s.hash && s.hash === slip.hash) { used = 'This same slip photo was already sent for order ' + o.no + '.'; break; }
      const ref = (s.read || {}).reference;
      if (ref && r.reference && digits(ref).length >= 5 && digits(ref) === digits(r.reference)) { used = 'This bank reference ' + r.reference + ' was already used for order ' + o.no + '.'; break; }
    }
  }
  if (used) add('bad', used);
  if (r.edit_signs && r.edit_signs.length) add('warn', 'It may have been edited: ' + r.edit_signs.join('; '));
  const verdict = out.some(x => x.lvl === 'bad') ? 'fail' : out.some(x => x.lvl === 'warn') ? 'check' : 'pass';
  return { verdict, reasons: out };
}

/* what the customer sees (never the details of the check).
   Two approvals: first Newria AI checks the slip (this file), then the Newria team approves it in Admin by tapping
   "Mark payment received". A slip with a clear problem is turned away straight away as an invalid payment slip. */
const INVALID = 'Invalid payment slip';
function customerState(slip) {
  const c = slip.check || {}, r = slip.read || {}, bad = (c.reasons || []).filter(x => x.lvl === 'bad').map(x => x.t).join(' ');
  const no = (t, m) => ({ state: 'retry', title: INVALID, message: m });
  if (!r.is_payment_slip) return no(INVALID, 'This picture is not a bank transfer slip. Please upload the slip or the screenshot from your bank app.');
  if (r.readable === 'poor') return { state: 'retry', message: 'We could not read this slip clearly. Please upload a sharper photo or a screenshot.' };
  if (/transfer failed/.test(bad)) return no(INVALID, 'This slip shows that the transfer did not go through.');
  if (/before the order was placed/.test(bad)) return no(INVALID, 'This slip is dated before your order was placed. Please upload the slip for this payment.');
  if (/in the future/.test(bad)) return no(INVALID, 'The date on this slip is not valid.');
  if (/already sent for order|already used for order/.test(bad)) return no(INVALID, 'This slip has already been used for another order.');
  if (/not your account/.test(bad)) return no(INVALID, 'This payment was not made to the Newria bank account. Please check the account details and try again.');
  if (/different order/.test(bad)) return no(INVALID, 'This slip shows a different order number.');
  if (/less than the order total/.test(bad)) return no(INVALID, 'The amount on this slip (' + money(r.amount) + ') is less than your order total.');
  if (/was cancelled/.test(bad)) return no(INVALID, 'This order was cancelled.');
  return { state: 'checking', message: 'Thank you. Your payment slip has been sent to the Newria team for approval. We will confirm your order as soon as it is approved.' };
}

/* the slip parts that go with an order */
function adminSlip(s) { return { id: s.id, at: s.at, by: s.by, read: s.read, differ: s.differ || [], check: s.check }; }
function slipSummary(o) {
  const s = (o.slips || [])[o.slips ? o.slips.length - 1 : 0];
  return s ? Object.assign({ at: s.at }, customerState(s)) : null;
}

/* ---------- storage ---------- */
let lastSweep = 0;
function sweep(d) {
  const now = Date.now(); if (now - lastSweep < 6 * 3600e3) return false; lastSweep = now;
  const old = now - KEEP_DAYS * 864e5; let changed = false;
  for (const o of d.orders) if (o.slips && o.slips.some(s => s.at < old)) { o.slips.filter(s => s.at < old).forEach(s => rm(s.id)); o.slips = o.slips.filter(s => s.at >= old); if (!o.slips.length) delete o.slips; changed = true; }
  try { for (const n of fs.readdirSync(DIR)) { const f = path.join(DIR, n); if (fs.statSync(f).mtimeMs < old) fs.unlinkSync(f); } } catch (e) {}
  return changed;
}
function rm(id) { try { fs.unlinkSync(path.join(DIR, id + '.img')); } catch (e) {} }
function save(id, mime, buf) { fs.mkdirSync(DIR, { recursive: true }); fs.writeFileSync(path.join(DIR, id + '.img'), Buffer.concat([Buffer.from(mime + '\n'), buf])); }
function load(id) {
  if (!/^[a-f0-9]{24}$/.test(String(id || ''))) return null;
  try { const b = fs.readFileSync(path.join(DIR, id + '.img')), i = b.indexOf(10); return 'data:' + b.slice(0, i).toString() + ';base64,' + b.slice(i + 1).toString('base64'); } catch (e) { return null; }
}
function picture(v) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(typeof v === 'string' ? v : '');
  if (!m || m[2].length > 7e6) return null;
  const buf = Buffer.from(m[2], 'base64');
  return { mime: m[1], b64: m[2], buf, hash: crypto.createHash('sha256').update(buf).digest('hex') };
}
const pending = new Map();   /* slips the owner checked with "find", waiting to be attached: id -> slip (kept 1 hour) */

module.exports = async function handleSlips(req, res, user) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  const ip = require('./ip')(req);
  let body;
  try {
    let raw = '';
    for await (const chunk of req) { raw += chunk; if (raw.length > 7.5e6) return send(res, 413, { error: 'The photo is too large. Please send a smaller photo or a screenshot.' }); }
    body = JSON.parse(raw || '{}');
  } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }

  try {
    const action = body.action, staff = roles.isAdmin(user);

    if (action === 'upload') {
      if (limited('su:' + ip, 12, 3600e3)) return send(res, 429, { error: 'Too many uploads. Please wait a while and try again.' });
      let no = str(body.no, 20).toUpperCase().replace(/\s/g, ''); if (no && no[0] !== '#') no = '#' + no;
      const pic = picture(body.image); if (!pic) return send(res, 400, { error: 'Please choose a photo or screenshot of your slip (JPG or PNG).' });
      let d = readOrders(); const o = d.orders.find(x => x.no === no);
      const c = str(body.contact, 200).toLowerCase(), em = user ? String(user.email || '').toLowerCase() : '';
      const mine = o && ((user && (o.userId === String(user.id) || (em && o.email === em))) ||
        (c && ((c.includes('@') && o.email === c) || (!c.includes('@') && digits(c).slice(-9).length === 9 && digits(o.phone).slice(-9) === digits(c).slice(-9)))));
      if (!mine) return send(res, 404, { error: 'We could not find that order.' });
      if (o.status === 'cancelled') return send(res, 400, { error: 'This order was cancelled.' });
      if (o.paid) return send(res, 200, { ok: true, state: 'paid', message: 'Payment received ✓ Thank you!' });
      if ((o.slips || []).length >= 6) return send(res, 429, { error: 'We already have several slips for this order. Please message us on WhatsApp or Instagram.' });
      const got = await readSlip(pic.mime, pic.b64);
      if (got.error) return send(res, 503, { error: 'We could not check your slip right now. Please try again in a minute or send it to us on WhatsApp or Instagram.' });
      const id = crypto.randomBytes(12).toString('hex');
      save(id, pic.mime, pic.buf);
      d = readOrders(); const o2 = d.orders.find(x => x.no === no);
      const slip = { id, at: Date.now(), by: 'customer', hash: pic.hash, read: got.read, differ: got.differ };
      slip.check = check(o2, slip, d.orders);
      o2.slips = (o2.slips || []).concat(slip);
      sweep(d); writeOrders(d);
      const state = customerState(slip);
      if (o2.userId && state.state === 'retry') require('./notify').rejected(o2.userId, 'Your payment slip for order ' + o2.no, (state.title ? state.title + '. ' : '') + state.message);
      return send(res, 200, Object.assign({ ok: true }, state));
    }

    if (!staff) return send(res, 403, { error: 'Admins only.' });

    if (action === 'find') {
      if (limited('sf:' + ip, 60, 3600e3)) return send(res, 429, { error: 'Too many slips at once. Please wait a few minutes.' });
      const pic = picture(body.image); if (!pic) return send(res, 400, { error: 'Please choose a photo or screenshot of the slip.' });
      const got = await readSlip(pic.mime, pic.b64);
      if (got.error) return send(res, 503, { error: got.error });
      const id = crypto.randomBytes(12).toString('hex');
      save(id, pic.mime, pic.buf);
      const slip = { id, at: Date.now(), by: String(user.email || ''), hash: pic.hash, read: got.read, differ: got.differ, phone: str(body.phone, 30) };
      pending.set(id, slip); for (const [k, v] of pending) if (Date.now() - v.at > 3600e3) { pending.delete(k); if (k !== id) { const used = readOrders().orders.some(o => (o.slips || []).some(s => s.id === k)); if (!used) rm(k); } }
      const d = readOrders(), r = got.read, from = words(r.from_name), nums = (r.nos || []).concat(r.nos_once || []);
      const ph = digits(body.phone).slice(-9);   /* the WhatsApp number the slip came from (optional) */
      const extra = (o, why, score) => {
        if (ph.length === 9 && digits(o.phone).slice(-9) === ph) { score += 200; why.push('same phone number as the WhatsApp message'); }
        if (r.amount != null && Math.abs(r.amount - (Number(o.total) || 0)) < 0.5) { score += 50; why.push('same amount'); }
        if (r.date && r.date >= dayOf(o.at) && (Date.parse(r.date) - Date.parse(dayOf(o.at))) / 864e5 <= 7) { score += 15; why.push('date fits'); }
        if (from.length && words((o.shipping || {}).name).some(w => from.includes(w))) { score += 25; why.push('same name'); }
        return { o, score, why };
      };
      let scored = [], note = '';
      /* 1. an order number on the slip decides it. Exact (read the same both times) first, then lookalike or cut off numbers */
      const byNo = d.orders.map(o => {
        const inBoth = x => (r.nos || []).some(y => y.raw === x.raw);
        const best = nums.some(x => relate(x, o.no) === 'exact' && inBoth(x)) ? 'exact' : nums.some(x => relate(x, o.no) === 'exact') ? 'once'
          : ['lookalike', 'partial'].find(k => nums.some(x => relate(x, o.no) === k));
        const WHY = { exact: ['order number on the slip', 300], once: ['order number (read once only)', 160], lookalike: ['order number (one character unclear)', 150], partial: ['part of the order number', 120] };
        return best ? extra(o, [WHY[best][0]], WHY[best][1]) : null;
      }).filter(Boolean);
      if (byNo.length) {
        scored = byNo;
        const top = byNo.slice().sort((a, b) => b.score - a.score)[0].o;
        if (top.paid) note = 'The order on this slip (' + top.no + ') is already marked paid. Do not use this slip for another order.';
        else if (top.status === 'cancelled') note = 'The order on this slip (' + top.no + ') was cancelled.';
        /* the number on the slip belongs to a different phone than the WhatsApp message: show that customer's orders too */
        if (ph.length === 9 && !byNo.some(x => digits(x.o.phone).slice(-9) === ph)) {
          const mineToo = d.orders.filter(o => o.status !== 'cancelled' && !o.paid && o.method !== 'card' && digits(o.phone).slice(-9) === ph).map(o => extra(o, [], 0));
          if (mineToo.length) { scored = scored.concat(mineToo); note = (note ? note + ' ' : '') + 'The order number on the slip belongs to a different phone number than this WhatsApp message. Orders from this WhatsApp number are shown too. Please check with the customer.'; }
        }
      } else {
        /* 2. no order number on the slip: only suggestions by amount, date and name, never certain */
        const open = d.orders.filter(o => o.status !== 'cancelled' && !o.paid && o.method !== 'card');
        scored = open.map(o => extra(o, [], 0)).filter(x => x.score >= 50);
        if (ph.length === 9 && scored.some(x => x.why[0] === 'same phone number as the WhatsApp message')) scored = scored.filter(x => x.why[0] === 'same phone number as the WhatsApp message');
        const byPhone = scored.some(x => x.why[0] === 'same phone number as the WhatsApp message');
        note = nums.length ? 'The order number on the slip (' + nums[0].raw + ') does not match any order. These orders have the same amount.'
          : byPhone ? 'There is no order number on this slip. It was matched by the WhatsApp phone number. Please confirm with the customer before you keep the slip with an order.'
          : 'There is no order number on this slip. These are only suggestions by amount, date and name. Please confirm with the customer before you keep the slip with an order.';
      }
      scored = scored.sort((a, b) => b.score - a.score || b.o.at - a.o.at).slice(0, 4);
      if (scored.length > 1 && scored[0].score === scored[1].score) note = (note ? note + ' ' : '') + 'More than one order fits equally well. Check the name and phone number carefully.';
      const view = require('./orders').adminView;
      return send(res, 200, { ok: true, id, read: r, differ: got.differ, note, matches: scored.map(x => ({ order: view(x.o), check: check(x.o, Object.assign({}, slip, { matchedBy: x.why.join(', ') || 'amount' }), d.orders), why: x.why, score: x.score })) });
    }

    if (action === 'attach') {
      const slip = pending.get(String(body.id || ''));
      if (!slip) return send(res, 404, { error: 'This slip check has expired. Please check the slip again.' });
      const d = readOrders(), o = d.orders.find(x => x.no === str(body.no, 20));
      if (!o) return send(res, 404, { error: 'Order not found.' });
      if (o.status === 'cancelled') return send(res, 400, { error: 'This order was cancelled.' });
      if ((o.slips || []).some(x => x.hash === slip.hash)) return send(res, 400, { error: 'This slip is already kept with this order.' });
      const s = Object.assign({}, slip, { matchedBy: str(body.why, 80) || 'amount' }); s.check = check(o, s, d.orders);
      o.slips = (o.slips || []).concat(s); pending.delete(slip.id);
      sweep(d); writeOrders(d);
      return send(res, 200, { ok: true, order: require('./orders').adminView(o) });
    }

    if (action === 'image') {
      const img = load(body.id);
      return img ? send(res, 200, { ok: true, image: img }) : send(res, 404, { error: 'This slip photo is no longer kept (slips are deleted after ' + KEEP_DAYS + ' days).' });
    }

    return send(res, 400, { error: 'Unknown action.' });
  } catch (e) {
    console.error('slips error:', e);
    return send(res, 500, { error: 'Something went wrong. Please try again.' });
  }
};
module.exports.adminSlip = adminSlip;
module.exports.slipSummary = slipSummary;
module.exports.check = check;
