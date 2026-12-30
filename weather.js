'use strict';
/**
 * Today's weather for the "Ask the cat" daily tip.  GET /api/weather?district=Kandy -> { district, temp, humidity, uv, uvMax, rain, rainChance, sky, thunder, wind, gust, fog, cloud, night, at }
 * Works for all 25 districts of Sri Lanka (the district from the customer's latest order); anything else falls back to Colombo.
 * Data: MET Norway Locationforecast (free, including commercial use, under CC BY 4.0: the tip card credits "MET Norway").
 * MET Norway asks every app to identify itself in the User-Agent header, so ours names Newria and its contact email.
 * Each district is asked at most once an hour; everyone shares the saved copy, so customers' browsers never contact the weather service.
 */
const AGENT = 'Newria/1.0 (newria.com.lk; newria.lk@gmail.com)';
const PLACES = {   // main town of each district
  'Ampara': [7.2975, 81.6820], 'Anuradhapura': [8.3114, 80.4037], 'Badulla': [6.9934, 81.0550], 'Batticaloa': [7.7310, 81.6747],
  'Colombo': [6.9271, 79.8612], 'Galle': [6.0535, 80.2210], 'Gampaha': [7.0917, 79.9999], 'Hambantota': [6.1241, 81.1185],
  'Jaffna': [9.6615, 80.0255], 'Kalutara': [6.5854, 79.9607], 'Kandy': [7.2906, 80.6337], 'Kegalle': [7.2513, 80.3464],
  'Kilinochchi': [9.3803, 80.3770], 'Kurunegala': [7.4818, 80.3609], 'Mannar': [8.9810, 79.9044], 'Matale': [7.4675, 80.6234],
  'Matara': [5.9549, 80.5550], 'Monaragala': [6.8728, 81.3507], 'Mullaitivu': [9.2671, 80.8142], 'Nuwara Eliya': [6.9497, 80.7891],
  'Polonnaruwa': [7.9403, 81.0188], 'Puttalam': [8.0362, 79.8283], 'Ratnapura': [6.6828, 80.3992], 'Trincomalee': [8.5874, 81.2152],
  'Vavuniya': [8.7542, 80.4982]
};
const store = {};   // district -> { cache, at, busy, lastMod }

const colomboDay = t => new Date(t + 5.5 * 3600e3).toISOString().slice(0, 10);

async function refresh(name, w) {
  const URL = 'https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=' + PLACES[name][0] + '&lon=' + PLACES[name][1];
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
  try {
    const headers = { 'User-Agent': AGENT, 'Accept': 'application/json' };
    if (w.lastMod && w.cache) headers['If-Modified-Since'] = w.lastMod;
    const r = await fetch(URL, { headers, signal: ctl.signal });
    if (r.status === 304 && w.cache) { w.at = Date.now(); return; }
    if (!r.ok) throw new Error('weather ' + r.status);
    w.lastMod = r.headers.get('last-modified') || '';
    const d = await r.json(), list = (d.properties && d.properties.timeseries) || [];
    if (!list.length) throw new Error('weather: empty');
    const now = Date.now(), today = colomboDay(now);
    const num = v => (typeof v === 'number' && isFinite(v) ? v : null);
    const cur = list.find(e => Date.parse(e.time) + 3600e3 > now) || list[0];
    const det = (cur.data && cur.data.instant && cur.data.instant.details) || {};
    const n1 = (cur.data && cur.data.next_1_hours && cur.data.next_1_hours.details) || {};
    let uvMax = null, rainChance = null;
    list.forEach(e => {
      if (colomboDay(Date.parse(e.time)) !== today) return;
      const uv = Date.parse(e.time) + 3600e3 <= now ? null : num(((e.data || {}).instant || {}).details && e.data.instant.details.ultraviolet_index_clear_sky);
      if (uv != null) uvMax = Math.max(uvMax || 0, uv);
      ['next_1_hours', 'next_6_hours', 'next_12_hours'].forEach(k => {
        const p = num((((e.data || {})[k] || {}).details || {}).probability_of_precipitation);
        if (p != null && Date.parse(e.time) >= now - 3600e3) rainChance = Math.max(rainChance || 0, p);
      });
    });
    const sky = String((((cur.data || {}).next_1_hours || {}).summary || {}).symbol_code || '');
    let thunder = /thunder/.test(sky);   /* thunder now or in the next 3 hours, so Newria AI can react to it */
    list.forEach(e => { const t = Date.parse(e.time); if (t >= now - 3600e3 && t <= now + 3 * 3600e3 && /thunder/.test(String((((e.data || {}).next_1_hours || {}).summary || {}).symbol_code || ''))) thunder = true; });
    w.cache = { district: name, temp: num(det.air_temperature), humidity: num(det.relative_humidity), uv: num(det.ultraviolet_index_clear_sky),
      uvMax, rain: num(n1.precipitation_amount), rainChance, sky, thunder, wind: num(det.wind_speed), gust: num(det.wind_speed_of_gust), fog: num(det.fog_area_fraction), cloud: num(det.cloud_area_fraction), at: now };
    w.at = now;
  } finally { clearTimeout(t); }
}

module.exports = async function weather(req, res) {
  const send = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' }); res.end(JSON.stringify(obj)); };
  const q = new URLSearchParams(String(req.url || '').split('?')[1] || '').get('district') || '';
  const name = Object.keys(PLACES).find(k => k.toLowerCase() === q.trim().toLowerCase()) || 'Colombo';
  const w = store[name] = store[name] || { cache: null, at: 0, busy: null, lastMod: '' };
  if (!w.cache || Date.now() - w.at > 3600e3) {
    w.busy = w.busy || refresh(name, w).catch(e => { console.error('weather', name + ':', e.message); w.at = Date.now() - 3000e3; }).finally(() => { w.busy = null; });   // after a failure, try again in about 10 minutes
    await w.busy;
  }
  if (!w.cache) return send(503, { error: 'Weather is not available right now.' });
  // No UV between 6 pm and 6 am in Sri Lanka, whatever time the saved reading was taken.
  const hour = new Date(Date.now() + 5.5 * 3600e3).getUTCHours(), night = hour >= 18 || hour < 6;
  send(200, Object.assign({}, w.cache, { night }, night ? { uv: 0, uvMax: 0 } : {}));
};
