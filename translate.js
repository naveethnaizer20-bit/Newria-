'use strict';
/**
 * Sinhala and Tamil for the language picker at the bottom of every page.
 *   POST /api/translate { lang: 'si' | 'ta', texts: [English text, ...] }  -> { map: { English: translation } }
 *
 * Each piece of website text is translated once by Newria AI (OpenAI first, Gemini as the backup) and kept,
 * so later visitors get it at once and nothing is paid for twice. Brand names, product names, prices and
 * numbers stay as they are. Numbers come in as {0}, {1}... so "228 products" and "12 products" share one translation.
 * A daily limit on new translations keeps the cost small even if someone sends made up text.
 * Saved in DATA_DIR/translations.json.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(__dirname, 'data');
const FILE = path.join(DATA_DIR, 'translations.json');
const API = 'https://generativelanguage.googleapis.com/v1beta/models/';
const MODELS = [process.env.GEMINI_MODEL || 'gemini-3.8-flash', process.env.GEMINI_BACKUP_MODEL || 'gemini-3.1-flash-lite'];
const LANGS = { si: 'Sinhala (සිංහල)', ta: 'Tamil (தமிழ்) as used in Sri Lanka' };
const MAX_TEXT = 1500, MAX_PER_REQUEST = 40, MAX_NEW_A_DAY = 15000, MAX_KEPT = 40000;

let data = null, timer = null;
function load() {
  if (data) return data;
  try { data = JSON.parse(fs.readFileSync(FILE, 'utf8')) || {}; } catch (e) { data = {}; }
  for (const l of Object.keys(LANGS)) if (!data[l] || typeof data[l] !== 'object') data[l] = {};
  return data;
}
function saveSoon() {
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(FILE + '.tmp', JSON.stringify(data)); fs.renameSync(FILE + '.tmp', FILE); }
    catch (e) { console.error('Translations not saved:', e.message); }
  }, 3000);
  if (timer.unref) timer.unref();
}

let today = '', newToday = 0;
function underDaily(n) {
  const d = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
  if (d !== today) { today = d; newToday = 0; }
  if (newToday + n > MAX_NEW_A_DAY) return false;
  newToday += n; return true;
}

const SYSTEM = lang => [
  'You translate the text of Newria, an online skincare shop in Sri Lanka, from English into ' + LANGS[lang] + '.',
  'Write natural, simple, friendly ' + (lang === 'si' ? 'Sinhala' : 'Tamil') + ' that Sri Lankan shoppers use every day, in the ' + (lang === 'si' ? 'Sinhala' : 'Tamil') + ' script.',
  'Keep these exactly as they are, in English letters: Newria, Newria AI, brand names (for example COSRX, Anua, Laneige, Beauty of Joseon), product names, ingredient names, LKR, prices, email addresses, website addresses, @handles, emojis and tokens like {0} or {1}.',
  'A text that is only a brand name, a product name, a person\'s name or a code stays exactly the same.',
  'Keep the same meaning, tone and punctuation. Keep any symbol at the start or end (like ›, •, ✨) in place. Do not add explanations.',
  'You get a JSON array of texts. Answer with a JSON array of the translations: the same number of items, in the same order.'
].join('\n');

/* OpenAI first. Its answer is a list inside an object, checked the same way as Gemini's */
async function askFirst(lang, texts) {
  const out = await require('./newria-ai').askOpenAI({
    systemInstruction: { parts: [{ text: SYSTEM(lang) + '\nPut that array in "list".' }] },
    contents: [{ role: 'user', parts: [{ text: JSON.stringify(texts) }] }],
    generationConfig: { responseSchema: { type: 'OBJECT', properties: { list: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['list'] }, maxOutputTokens: 16000, thinkingConfig: { thinkingLevel: 'low' } }
  }, 40000, true);
  const arr = out && out.list;
  return Array.isArray(arr) && arr.length === texts.length && arr.every(x => typeof x === 'string') ? arr : null;
}
async function ask(key, model, lang, texts) {
  for (const think of [true, false]) {
    const body = {
      systemInstruction: { parts: [{ text: SYSTEM(lang) }] },
      contents: [{ role: 'user', parts: [{ text: JSON.stringify(texts) }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: { type: 'ARRAY', items: { type: 'STRING' } }, temperature: 0.1, maxOutputTokens: 16000, thinkingConfig: { thinkingLevel: 'low' } }
    };
    if (!think) delete body.generationConfig.thinkingConfig;
    try {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 45000);
      const r = await fetch(API + encodeURIComponent(model) + ':generateContent', { method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify(body), signal: ctl.signal });
      clearTimeout(t);
      const out = await r.json().catch(() => null);
      if (!r.ok) {
        console.error('[translate]', model, r.status, out && out.error && out.error.message);
        if (r.status === 400 && think && /think/i.test(JSON.stringify(out || ''))) continue;
        return null;
      }
      const parts = (out && out.candidates && out.candidates[0] && out.candidates[0].content && out.candidates[0].content.parts) || [];
      const text = parts.filter(p => typeof p.text === 'string' && !p.thought).map(p => p.text).join('').trim();
      const arr = JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, ''));
      if (Array.isArray(arr) && arr.length === texts.length && arr.every(x => typeof x === 'string')) return arr;
      console.error('[translate]', model, 'answer did not match the texts');
    } catch (e) { console.error('[translate]', model, e && e.message); }
    return null;
  }
  return null;
}

/* a translation is only kept if every {n} token came back */
function sameTokens(a, b) { const t = s => (s.match(/\{\d+\}/g) || []).sort().join(','); return t(a) === t(b) && b.trim().length > 0; }

const pending = new Map();   /* lang|text -> promise, so the same text is never asked for twice at once */
async function translate(lang, texts) {
  const d = load(), map = {}, missing = [];
  for (const s of texts) { if (d[lang][s] != null) map[s] = d[lang][s]; else missing.push(s); }
  const key = process.env.GEMINI_API_KEY;
  if (!missing.length || (!key && !process.env.OPENAI_API_KEY)) return map;
  const waitFor = [], ask4 = [];
  for (const s of missing) { const p = pending.get(lang + '|' + s); if (p) waitFor.push(p.then(v => { if (v != null) map[s] = v; })); else ask4.push(s); }
  if (ask4.length && underDaily(ask4.length)) {
    let resolveAll; const job = new Promise(r => { resolveAll = r; });
    const results = {};
    ask4.forEach(s => pending.set(lang + '|' + s, job.then(() => results[s])));
    try {
      let arr = await askFirst(lang, ask4);
      if (!arr && key) for (const m of MODELS) { arr = await ask(key, m, lang, ask4); if (arr) break; }
      if (arr) {
        ask4.forEach((s, i) => {
          const v = String(arr[i]).trim();
          if (!sameTokens(s, v)) return;
          results[s] = v; map[s] = v; d[lang][s] = v;
        });
        const keys = Object.keys(d[lang]); if (keys.length > MAX_KEPT) keys.slice(0, keys.length - MAX_KEPT).forEach(k => delete d[lang][k]);
        saveSoon();
      }
    } finally { resolveAll(); ask4.forEach(s => pending.delete(lang + '|' + s)); }
  }
  await Promise.all(waitFor);
  return map;
}

const send = (res, code, body) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };

module.exports = async function handle(req, res, ip, limited) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed.' });
  if (limited && limited('tr:' + ip, 400, 3600e3)) return send(res, 429, { error: 'Please try again later.', map: {} });
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (raw.length > 80000) return send(res, 413, { error: 'Too large.' }); }
  let body; try { body = JSON.parse(raw || '{}'); } catch (e) { return send(res, 400, { error: 'Invalid request.' }); }
  const lang = String(body.lang || '');
  if (!LANGS[lang]) return send(res, 400, { error: 'Unknown language.' });
  const texts = [...new Set((Array.isArray(body.texts) ? body.texts : []).filter(s => typeof s === 'string').map(s => s.trim()).filter(s => s && s.length <= MAX_TEXT && /[A-Za-z]/.test(s)))].slice(0, MAX_PER_REQUEST);
  try { send(res, 200, { map: await translate(lang, texts) }); }
  catch (e) { console.error('translate:', e.message); send(res, 200, { map: {} }); }
};
module.exports.translate = translate;
