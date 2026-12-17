'use strict';
/**
 * Latest news for the home page cards.  GET /api/news  ->  { "COSRX": { title, link, date }, ... }
 *
 * - Pulls one recent headline per brand from the public Google News RSS feed (links go to the publisher through Google News).
 * - Refreshes once a day (and once when the server starts). Between refreshes everyone gets the saved copy, so
 *   visitors never wait on Google and Google is only asked ~21 times a day.
 * - The last good copy is also saved in the data folder, so a restart or a failed refresh never empties the cards.
 * - A headline is only used when it really mentions the brand. A brand with no suitable headline is left out and its card
 *   keeps its "Opens Google News" search link.
 * Needs Node 18+ (built-in fetch). No extra packages.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const CACHE_FILE = path.join(DATA_DIR, 'news-cache.json');
const DAY = 24 * 3600 * 1000;
const MAX_AGE_DAYS = 30;                 // ignore anything older than this

// Names must match the card names on the home page. `q` is what is searched, `must` must appear in the headline.
const BRANDS = {
  'COSRX':            { q: 'COSRX',                must: /cosrx/i },
  'SKIN1004':         { q: 'SKIN1004',             must: /skin\s?1004/i },
  'Beauty of Joseon': { q: 'Beauty of Joseon',     must: /beauty of joseon/i },
  'Anua':             { q: 'Anua skincare',        must: /\banua\b/i },
  'Dr. Althea':       { q: 'Dr. Althea skincare',  must: /althea/i },
  'Laneige':          { q: 'Laneige',              must: /laneige/i },
  'Medicube':         { q: 'Medicube',             must: /medicube/i },
  'Aestura':          { q: 'Aestura skincare',     must: /aestura/i },
  'Torriden':         { q: 'Torriden',             must: /torriden/i },
  'Round Lab':        { q: 'Round Lab skincare',   must: /round\s?lab/i },
  'mixsoon':          { q: 'mixsoon',              must: /mixsoon/i },
  'Mediheal':         { q: 'Mediheal',             must: /mediheal/i },
  'Dr.Jart+':         { q: 'Dr. Jart+',            must: /jart/i },
  'belif':            { q: 'belif skincare',       must: /\bbelif\b/i },
  'Haruharu Wonder':  { q: 'Haruharu Wonder',      must: /haruharu/i },
  'ma:nyo':           { q: 'Manyo Factory',        must: /ma:?nyo/i },
  'rom&nd':           { q: 'rom&nd makeup',        must: /rom\s?&?\s?(amp;)?\s?nd/i },
  'Peripera':         { q: 'Peripera makeup',      must: /peripera/i },
  'Huda Beauty':      { q: 'Huda Beauty',          must: /huda beauty/i },
  'MAC':              { q: 'MAC Cosmetics',        must: /\bmac\b.*(cosmetic|makeup|make-up|lip|beauty)|(cosmetic|makeup|beauty).*\bmac\b/i },
  'e.l.f.':           { q: 'e.l.f. Cosmetics',     must: /e\.l\.f\b|\belf (cosmetics|beauty)/i }
};

let cache = { fetchedAt: 0, items: {} };
try { cache = Object.assign(cache, JSON.parse(fs.readFileSync(CACHE_FILE, 'utf8'))); } catch (e) { /* first run */ }
let refreshing = null;

const decode = s => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
  .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(Number(n)))
  .replace(/&amp;/g, '&').trim();
const tag = (xml, name) => { const m = xml.match(new RegExp('<' + name + '[^>]*>([\\s\\S]*?)</' + name + '>')); return m ? decode(m[1]) : ''; };
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function fetchBrand(name, cfg) {
  const url = 'https://news.google.com/rss/search?q=' + encodeURIComponent(cfg.q + ' when:' + MAX_AGE_DAYS + 'd') + '&hl=en-US&gl=US&ceid=US:en';
  const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; NewriaNews/1.0)' }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const xml = await r.text();
  const items = (xml.match(/<item>[\s\S]*?<\/item>/g) || []).map(it => ({
    title: tag(it, 'title'), link: tag(it, 'link'), date: new Date(tag(it, 'pubDate')).getTime()
  })).filter(x => x.title && /^https:\/\//.test(x.link) && x.date && Date.now() - x.date < MAX_AGE_DAYS * DAY);
  const hit = items.filter(x => cfg.must.test(x.title)).sort((a, b) => b.date - a.date)[0];
  return hit ? { title: hit.title.slice(0, 200), link: hit.link, date: new Date(hit.date).toISOString() } : null;
}

function refresh() {
  if (refreshing) return refreshing;
  refreshing = (async () => {
    const items = {};
    for (const [name, cfg] of Object.entries(BRANDS)) {
      try {
        const x = await fetchBrand(name, cfg);
        if (x) items[name] = x; else if (cache.items[name]) items[name] = cache.items[name];   // keep yesterday's story if nothing new
      } catch (err) {
        console.error('News for ' + name + ' failed:', err.message);
        if (cache.items[name]) items[name] = cache.items[name];
      }
      await sleep(600);                                    // be gentle with Google
    }
    if (Object.keys(items).length) {
      cache = { fetchedAt: Date.now(), items };
      try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(CACHE_FILE + '.tmp', JSON.stringify(cache)); fs.renameSync(CACHE_FILE + '.tmp', CACHE_FILE); } catch (e) { /* cache file is optional */ }
      console.log('News refreshed for ' + Object.keys(items).length + ' brands.');
    }
  })().catch(err => console.error('News refresh failed:', err.message)).finally(() => { refreshing = null; });
  return refreshing;
}

// Once on start-up if the saved copy is more than a day old, then every 24 hours.
if (Date.now() - cache.fetchedAt > DAY) setTimeout(refresh, 5000).unref();
setInterval(refresh, DAY).unref();

// GET /api/news
module.exports = function handleNews(req, res, send) {
  if (Date.now() - cache.fetchedAt > DAY * 1.5) refresh();   // safety net if the timer was missed
  send(res, 200, cache.items, { 'Cache-Control': 'public, max-age=3600' });
};
