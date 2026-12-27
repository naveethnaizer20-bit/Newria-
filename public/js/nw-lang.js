/* Language picker at the bottom of every page, above "Read our story": English, Sinhala and Tamil.
   The website is written in English. In Sinhala or Tamil every piece of text on screen is swapped for its translation:
   first from the built in list (nw-lang-dict.js), then from Newria AI on the server (translate.js), which keeps each
   translation so it is only made once. Brand names, product names, prices and Newria AI's own chat replies stay as they are.
   The choice is kept on this phone or laptop. */
(function () {
    'use strict';
    var LANGS = [['en', 'English'], ['si', 'සිංහල'], ['ta', 'தமிழ்']];
    var lang = 'en';
    try { lang = localStorage.getItem('nw_lang') || 'en'; } catch (e) { /* private browsing */ }
    if (!/^(en|si|ta)$/.test(lang)) lang = 'en';
    var DICT = window.NW_LANG_DICT || {};
    var SKIP = 'script,style,noscript,textarea,code,pre,svg,[translate="no"],.notranslate,.logo,.nw-flogo,.ai-msg,.product-name,.brand-label,#nwLangPick,.nwm-msg,.ad-quote';
    var NUM = /\d+(?:[.,:\/]\d+)*/g, LETTERS = /[A-Za-z]{2,}/;
    var cache = {}, CKEY = 'nw_tr_' + lang;
    try { cache = JSON.parse(localStorage.getItem(CKEY) || '{}') || {}; } catch (e) { cache = {}; }
    var orig = new WeakMap(), applied = new WeakMap(), oAttr = new WeakMap();
    var writes = [];   /* changes are made after the whole screen is read, so the page is not measured again for every piece */
    var waiting = new Map(), asked = new Set(), names = null, busy = false, mo = null;

    function norm(s) { var nums = []; var k = s.replace(NUM, function (m) { nums.push(m); return '{' + (nums.length - 1) + '}'; }); return { k: k, nums: nums }; }
    function fill(t, nums) { return t.replace(/\{(\d+)\}/g, function (m, i) { return nums[i] != null ? nums[i] : m; }); }
    function look(k) { var d = DICT[lang]; return (d && d[k]) || cache[k]; }
    /* product and brand names are never translated */
    function nameSet() {
        if (names) return names;
        names = new Set();
        document.querySelectorAll('[data-name],[data-brand]').forEach(function (e) { var n = (e.dataset.name || '').trim(), b = (e.dataset.brand || '').trim(); if (n) names.add(n); if (b) names.add(b); if (n && b) names.add(b + ' ' + n); });
        return names;
    }
    /* on screen (or near it): far away parts are done when the customer scrolls to them */
    var vh = 900;
    function shown(e) {
        var r = e.getBoundingClientRect();
        if (!r.width && !r.height) return false;
        return r.bottom > -vh && r.top < vh * 2.5;
    }
    /* one piece of text: put the translation in, or ask for it */
    function doText(node, set) {
        var cur = node.nodeValue;
        if (!cur || !LETTERS.test(cur)) return;
        var src = orig.get(node);
        if (src == null || cur !== applied.get(node)) { src = cur; orig.set(node, cur); }   /* new or changed by the page: this is the English */
        var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(src), t = m[2];
        if (!t || !LETTERS.test(t) || t.length > 1500 || /^@\S+$|^\S+@\S+\.\S+$/.test(t) || nameSet().has(t)) return;
        var n = norm(t), tr = look(n.k);
        if (tr != null) { var v = m[1] + fill(tr, n.nums) + m[3]; if (cur !== v) writes.push([node, v]); applied.set(node, v); return; }
        if (!set.has(n.k)) set.set(n.k, []);
        set.get(n.k).push(function (tr2) { var v2 = m[1] + fill(tr2, n.nums) + m[3]; if (node.nodeValue === cur) { node.nodeValue = v2; applied.set(node, v2); } });
    }
    function doAttr(e, a, set) {
        var cur = e.getAttribute(a); if (!cur || !LETTERS.test(cur)) return;
        var o = oAttr.get(e) || {}; oAttr.set(e, o);
        if (o[a] == null || cur !== o['_' + a]) o[a] = cur;
        var t = o[a].trim(), n = norm(t), tr = look(n.k);
        if (tr != null) { var v = fill(tr, n.nums); o['_' + a] = v; if (cur !== v) writes.push([e, v, a]); return; }
        if (!set.has(n.k)) set.set(n.k, []);
        set.get(n.k).push(function (tr2) { if (e.getAttribute(a) === cur) { var v2 = fill(tr2, n.nums); o['_' + a] = v2; e.setAttribute(a, v2); } });
    }
    function walk(root, set) {
        var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
            acceptNode: function (n) {
                if (n.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
                if (n.matches(SKIP)) return NodeFilter.FILTER_REJECT;
                if (n.tagName === 'SELECT') { if (shown(n)) [].forEach.call(n.options, function (o) { if (o.firstChild) doText(o.firstChild, set); }); return NodeFilter.FILTER_REJECT; }
                if (n.tagName === 'OPTION') return NodeFilter.FILTER_REJECT;
                if (!shown(n) && n.tagName !== 'DETAILS') return NodeFilter.FILTER_REJECT;
                if (n.hasAttribute('placeholder')) doAttr(n, 'placeholder', set);
                return NodeFilter.FILTER_SKIP;
            }
        });
        var x; while ((x = w.nextNode())) doText(x, set);
    }
    function scan() {
        if (lang === 'en' || !document.body) return;
        var set = new Map();
        busy = true;
        writes = []; vh = window.innerHeight || 900;
        try { walk(document.body, set); } catch (e) { console.error('Language:', e); }
        writes.forEach(function (w) { if (w[2]) w[0].setAttribute(w[2], w[1]); else w[0].nodeValue = w[1]; });
        writes = [];
        busy = false; if (mo) mo.takeRecords();
        set.forEach(function (fns, k) { var l = waiting.get(k) || []; waiting.set(k, l.concat(fns)); });
        fetchMissing();
    }
    var inFlight = 0;
    function fetchMissing() {
        var keys = [];
        waiting.forEach(function (v, k) { if (!asked.has(k)) keys.push(k); });
        while (keys.length && inFlight < 3) {
            var batch = keys.splice(0, 40); batch.forEach(function (k) { asked.add(k); });
            inFlight++;
            fetch((window.NEWRIA_API || '') + '/api/translate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang: lang, texts: batch }) })
                .then(function (r) { return r.json(); }).catch(function () { return {}; })
                .then(function (j) {
                    inFlight--;
                    var map = (j && j.map) || {};
                    busy = true;
                    batch.forEach(function (k) {
                        var fns = waiting.get(k); waiting.delete(k);
                        if (map[k] == null) return;
                        cache[k] = map[k];
                        (fns || []).forEach(function (f) { try { f(map[k]); } catch (e) { /* the text was removed */ } });
                    });
                    busy = false; if (mo) mo.takeRecords();
                    saveCache();
                    if (keys.length) fetchMissing();
                });
        }
    }
    var saveT = 0;
    function saveCache() {
        clearTimeout(saveT);
        saveT = setTimeout(function () {
            try { var s = JSON.stringify(cache); if (s.length > 1800000) { cache = {}; s = '{}'; } localStorage.setItem(CKEY, s); } catch (e) { /* storage full: translations still come from the server */ }
        }, 800);
    }

    /* re-check the screen after anything changes (a new page, View details, a pop up, new products) */
    var t1 = 0, lastRun = 0;
    function soon(ms) {
        if (lang === 'en') return;
        clearTimeout(t1);
        var wait = Math.max(ms || 120, 350 - (Date.now() - lastRun));
        t1 = setTimeout(function () { lastRun = Date.now(); names = null; scan(); }, wait);
    }
    function start() {
        document.documentElement.lang = lang === 'en' ? 'en' : lang;
        if (lang === 'en') return;
        scan();
        mo = new MutationObserver(function () { if (!busy) soon(150); }); mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'open', 'placeholder'] });
        document.addEventListener('click', function () { soon(200); }, true);
        document.addEventListener('toggle', function () { soon(60); }, true);
        window.addEventListener('scroll', function () { soon(400); }, { passive: true });
        window.addEventListener('resize', function () { soon(400); });
    }

    /* the picker: above "Read our story" in the footer */
    function picker() {
        if (document.getElementById('nwLangPick')) return;
        var cols = document.querySelector('#about-us .nw-fcols');
        if (!cols) return;
        var w = document.createElement('div'); w.id = 'nwLangPick'; w.className = 'nw-lang'; w.setAttribute('translate', 'no');
        var s = document.createElement('select'); s.id = 'nwLangSel'; s.setAttribute('aria-label', 'Language / භාෂාව / மொழி');
        LANGS.forEach(function (l) { var o = document.createElement('option'); o.value = l[0]; o.textContent = l[1]; if (l[0] === lang) o.selected = true; s.append(o); });
        s.onchange = function () {
            try { localStorage.setItem('nw_lang', s.value); } catch (e) { /* private browsing */ }
            location.reload();
        };
        var ic = document.createElement('span'); ic.className = 'nw-lang-ic'; ic.setAttribute('aria-hidden', 'true');
        ic.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z"/></svg>';
        var ch = document.createElement('span'); ch.className = 'nw-lang-ch'; ch.setAttribute('aria-hidden', 'true');
        w.append(ic, s, ch);
        cols.prepend(w);
    }
    function watchPicker() {
        picker();
        var au = document.getElementById('about-us');
        if (au && window.MutationObserver) new MutationObserver(function () { if (!document.getElementById('nwLangPick')) picker(); }).observe(au, { childList: true, subtree: true });
        else setTimeout(picker, 1500);
    }

    window.NewriaLang = { lang: function () { return lang; }, refresh: function () { soon(50); } };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { start(); watchPicker(); });
    else { start(); watchPicker(); }
    setTimeout(function () { picker(); soon(50); }, 1500);
})();
