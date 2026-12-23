'use strict';
/**
 * The visitor's own internet address, used for the speed limits.
 * Render sits behind Cloudflare, which writes this header itself and does not let a visitor choose it.
 * X-Forwarded-For is only a fallback (for running the site somewhere else), because a visitor can type anything into it.
 */
const net = require('net');
module.exports = req => {
  const cf = String(req.headers['cf-connecting-ip'] || '').trim();
  if (net.isIP(cf)) return cf;
  return String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || (req.socket && req.socket.remoteAddress) || '?';
};
