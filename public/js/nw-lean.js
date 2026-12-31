/* Newria speed: product cards on pages the customer has not opened yet are kept light. Only the photo box, name, brand and
   price are there; the rest of the card (NWCard.build) is made the moment a page opens or anything asks for it, so search,
   Newria AI, prices, offers, stock and reviews all get exactly the same full card as before. */
(function () {
    'use strict';
    var INFO = {}, ROWS = {}, STEPS = [], TEXT = {};
    try { var t = document.getElementById('nwInfo'); if (t) INFO = JSON.parse(t.textContent); } catch (e) {}
    /* parts that are always on the card, so asking for them does not build it */
    var LIGHT = /^(img)?\.product-photo$|^\.product-visuals$|^\.nw-dots$|^\.new-badge$|^\.nw-off-tag$/;
    var P = HTMLDivElement.prototype, L = Object.create(P);
    function light(q) { return LIGHT.test(q); }
    L.querySelector = function (q) { if (light(q)) return P.querySelector.call(this, q); build(this); return this.querySelector(q); };
    L.querySelectorAll = function (q) { if (light(q)) return P.querySelectorAll.call(this, q); build(this); return this.querySelectorAll(q); };
    L.cloneNode = function (deep) { var c = P.cloneNode.call(this, deep); return Object.setPrototypeOf(c, L); };
    function isLean(c) { return Object.getPrototypeOf(c) === L; }
    function html(id) { return ROWS[id] ? ROWS[id].html() : INFO[id] || ''; }
    function lean(c) { Object.setPrototypeOf(c, L); c.classList.add('nw-lz'); return c; }
    function build(c) {
        if (!isLean(c)) return c;
        Object.setPrototypeOf(c, P);
        c.classList.remove('nw-lz');
        c.insertAdjacentHTML('beforeend', html(c.dataset.id));
        for (var i = 0; i < STEPS.length; i++) { try { STEPS[i](c); } catch (e) { console.error(e); } }
        return c;
    }
    /* words of a card without building it (Newria AI, filters and routines read these for every product) */
    var box = document.implementation.createHTMLDocument('').createElement('div');
    function words(id) {
        if (TEXT[id]) return TEXT[id];
        if (ROWS[id]) return (TEXT[id] = ROWS[id].text());
        box.innerHTML = html(id);
        var q = function (s) { var e = box.querySelector(s); return e ? e.textContent : ''; }, o = { desc: q('.description'), ing: q('.ingredients'), texture: q('.texture-text p'), vol: '', skin: '' };
        [].forEach.call(box.querySelectorAll('.meta-item'), function (m) { var s = m.querySelector('span'), v = m.querySelector('strong'), k = s ? s.textContent.trim() : ''; if (!v) return; if (k === 'Volume') o.vol = v.textContent.trim(); else if (/skin type/i.test(k)) o.skin = v.textContent; });
        box.textContent = '';
        return (TEXT[id] = o);
    }
    /* the first card of each product on the page, for copying many at once */
    function index() { var m = {}; [].forEach.call(document.querySelectorAll('.product-display-card[data-id]'), function (c) { if (!m[c.dataset.id]) m[c.dataset.id] = c; }); return m; }

    /* an opened page: the first cards straight away, the ones near the screen before it is drawn. Short lists are finished in
       small steps; on long lists each card is made two screens before the customer reaches it. */
    var FIRST = 12, SHORT = 40, job = 0;
    var css = document.createElement('style');
    css.textContent = '.product-display-card.nw-lz{min-height:var(--cvh,var(--nwlz,420px))}';   /* keeps the page as long as it will be */
    document.head.appendChild(css);
    function lz(pg) { return pg.getElementsByClassName('nw-lz'); }
    function near(pg) {
        var h = innerHeight || 800, list = [].slice.call(lz(pg)), want = [];
        for (var i = 0; i < list.length; i++) { var r = list[i].getBoundingClientRect(); if (!r.height) continue; if (r.top >= 2 * h) break; if (r.bottom > -h) { list[i].__far = r.top > h * 1.35 || r.bottom < 0; want.push(list[i]); } }
        /* the ones about to be seen straight away, the ones further on a few at a time so no single moment gets heavy */
        var n = 0; want.forEach(function (c, i) { if (c.__far && n >= 4) return; n++; build(c); });
        return want.length;
    }
    function rest() {
        clearTimeout(job); job = 0;
        var pg = document.querySelector('.page.active'); if (!pg) return;
        if (lz(pg).length > SHORT) { if (near(pg)) job = setTimeout(rest, 40); return; }
        var list = lz(pg), end = performance.now() + 7;
        if (window.__nwScrolling) near(pg);
        else while (list.length && performance.now() < end) build(list[0]);
        if (list.length) job = setTimeout(rest, 24); else if (window.nwAlignCards) window.nwAlignCards();
    }
    /* the page itself says "I list products" and "a product is open": a plain class instead of a style rule that made the phone
       check the whole page again after every small change */
    function mark(pg) {
        if (!pg) return;
        var has = !!pg.querySelector(':scope > .product-display-card'); if (pg.classList.contains('nw-cards') !== has) pg.classList.toggle('nw-cards', has);
        var op = !!pg.querySelector('.cd-open'); if (pg.classList.contains('nw-cdo') !== op) pg.classList.toggle('nw-cdo', op);
    }
    function open(pg) {
        mark(pg);
        var list = [].slice.call(lz(pg), 0, FIRST); list.forEach(build);
        if (!lz(pg).length) return;
        requestAnimationFrame(function () {
            var hs = [].slice.call(pg.querySelectorAll(':scope > .product-display-card:not(.nw-lz):not(.cd-open):not(.pf-hide)'), 0, 8).map(function (c) { return c.offsetHeight; }).sort(function (x, y) { return x - y; }), h = hs[hs.length >> 1] || 0;
            if (h > 100) pg.style.setProperty('--nwlz', h + 'px');
            near(pg); if (!job) job = setTimeout(rest, 60); });
    }
    function watch() {
        var mo = new MutationObserver(function (ms) { ms.forEach(function (m) { if (m.target.classList.contains('active')) open(m.target); }); });
        [].forEach.call(document.querySelectorAll('.page'), function (p) { mo.observe(p, { attributes: true, attributeFilter: ['class'] }); mark(p); if (((window.NW_IDS || {})[p.id] || (window.NW_MORE || {})[p.id] || []).length) p.classList.add('nw-cards'); if (p.classList.contains('active')) open(p); });
        var nav = document.getElementById('deskNav');
        if (nav) new MutationObserver(function () { document.body.classList.toggle('nw-dnopen', !!nav.querySelector('.dn-item.open')); }).observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });
        var busy = false;
        addEventListener('scroll', function () {
            if (busy) return; busy = true;
            requestAnimationFrame(function () { busy = false; var pg = document.querySelector('.page.active'); if (pg && lz(pg).length && near(pg) && !job) job = setTimeout(rest, 200); });
        }, { passive: true });
    }
    window.NWCard = {
        mark: mark,
        near: function () { var pg = document.querySelector('.page.active'); if (pg && lz(pg).length) near(pg); },
        lean: lean, isLean: isLean, build: build, words: words, index: index, watch: watch,
        row: function (id, r) { ROWS[id] = r; },
        /* fn(card) finishes a full card: run now on the full ones, and later on each card when it is built */
        each: function (fn, light) {
            [].forEach.call(document.querySelectorAll('.product-display-card'), function (c) { if (isLean(c) && light) light(c); if (!isLean(c)) fn(c); });
            STEPS.push(fn);
        },
        later: function (fn) { STEPS.push(fn); },   /* only on cards built from now on */
        /* same loop again later on (new stock, reviews ...): cards not built yet are skipped, they get it when built */
        again: function (fn, light) { [].forEach.call(document.querySelectorAll('.product-display-card'), function (c) { if (!isLean(c)) fn(c); else if (light) light(c); }); },
        text: function (c, k) {
            if (isLean(c)) return words(c.dataset.id)[k] || '';
            var q = { desc: '.description', ing: '.ingredients', texture: '.texture-text p' }[k], e = q && c.querySelector(q); return e ? e.textContent : '';
        }
    };
    /* cards written in the page itself arrive light too (server.js moves their details into one list) */
    [].forEach.call(document.querySelectorAll('.product-display-card.nw-lz'), lean);
})();
