'use strict';
/**
 * Who can do what in the Newria admin, and the admin settings file (DATA_DIR/admin.json).
 *   Owner: the emails in the ADMIN_EMAILS setting on Render. Owners can do everything.
 *   Staff: emails the owner adds in the admin dashboard. Staff can manage orders, stock, stickers and see the insights,
 *          but cannot change points, delete customer content, see customer accounts, or export or delete customer data.
 * admin.json also keeps: customers blocked from sending friend requests, customers whose badges are hidden,
 * the limited sticker settings, and simple counts of shares (stickers, recaps).
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'admin.json');
const OWNERS = (process.env.ADMIN_EMAILS || process.env.NOTIFY_EMAIL || 'newria.lk@gmail.com').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);

let cache = null, cacheAt = 0;
function read() {
  if (cache && Date.now() - cacheAt < 2000) return cache;
  let d = {};
  try { d = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { d = {}; }
  cache = { staff: Array.isArray(d.staff) ? d.staff : [], blocked: Array.isArray(d.blocked) ? d.blocked : [], hidden: Array.isArray(d.hidden) ? d.hidden : [],
    stickers: d.stickers && typeof d.stickers === 'object' ? d.stickers : {}, stats: d.stats && typeof d.stats === 'object' ? d.stats : {} };
  cacheAt = Date.now();
  return cache;
}
function write(d) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(d, null, 1)); fs.renameSync(FILE + '.tmp', FILE);
  cache = d; cacheAt = Date.now();
}
const mail = u => String((u && u.email) || '').toLowerCase();
const isOwner = u => !!u && OWNERS.includes(mail(u));
const isStaff = u => !!u && !isOwner(u) && read().staff.includes(mail(u));
const isAdmin = u => isOwner(u) || isStaff(u);
const role = u => isOwner(u) ? 'owner' : isStaff(u) ? 'staff' : '';
const isBlocked = uid => read().blocked.includes(String(uid));
const badgesHidden = uid => read().hidden.includes(String(uid));

module.exports = { read, write, isOwner, isStaff, isAdmin, role, isBlocked, badgesHidden, OWNERS };
