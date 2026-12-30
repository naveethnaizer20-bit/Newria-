'use strict';
/**
 * Checks that an email address can receive mail before an order or message is saved, so e-receipts reach the customer.
 *   mailOk(email) -> Promise<boolean>  false only when the domain clearly does not exist or takes no mail
 *   (a slow or failed lookup is treated as fine, so a customer is never blocked by a network problem)
 *   lkPhone(v)    -> true for a Sri Lankan number with the right number of digits (077 123 4567, +94 77 123 4567)
 */
const dns = require('dns').promises;
const seen = new Map();   /* domain -> { ok, at } for a day */
const TYPOS = /^(gmial|gmal|gmai|gnail|gamil|gmaill|gmail\.co|hotmial|hotmal|yahooo|yaho|outlok|icloud\.co)\b/;

async function mailOk(email) {
  const dom = String(email || '').toLowerCase().split('@')[1] || '';
  if (!dom || !dom.includes('.')) return false;
  if (TYPOS.test(dom) || /\.(con|cmo|comm|cm|om)$/.test(dom)) return false;
  const hit = seen.get(dom); if (hit && Date.now() - hit.at < 864e5) return hit.ok;
  const look = (async () => {
    try { const mx = await dns.resolveMx(dom); return mx.length > 0; }
    catch (e) {
      if (e.code === 'ENOTFOUND' || e.code === 'ENODATA') {   /* no mail servers: a domain with a plain address can still take mail */
        try { await dns.resolve4(dom); return true; } catch (x) { return !(x.code === 'ENOTFOUND' || x.code === 'ENODATA'); }
      }
      return true;
    }
  })();
  const ok = await Promise.race([look, new Promise(r => setTimeout(() => r(true), 2500))]);
  if (seen.size > 5000) seen.clear();
  seen.set(dom, { ok, at: Date.now() });
  return ok;
}
function lkPhone(v) {
  v = String(v || '').trim(); const d = v.replace(/\D/g, '');
  if (!d) return false;
  const n = d.startsWith('94') && d.length === 11 ? d.slice(2) : d.startsWith('0') && d.length === 10 ? d.slice(1) : d.length === 9 ? d : '';
  return /^[1-9]\d{8}$/.test(n);
}
module.exports = { mailOk, lkPhone };
