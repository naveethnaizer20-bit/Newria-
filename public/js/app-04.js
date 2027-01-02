
/* Category tile photos. Tile for page "skincare-brand" looks for images/categories/skincare-brand.webp (then .jpg, then .png).
   Found: the photo is shown on the tile. Not found: the tile stays exactly as it is. Photos for the tiles inside a page are
   fetched quietly while the person is looking at that page, so they are ready before the next tap. */
(function () {
    var DIR = 'images/categories/', EXT = ['webp', 'jpg', 'png'];
    var TOP = ['skincare-category', 'lipcare-category', 'haircare-category', 'bodycare-category', 'supplements-category'];
    /* The answer for each tile is remembered on the phone for 12 hours, so missing photos are not asked for on every visit */
    var PK = 'nw_tile_photos_v1', pc = {};
    try { pc = JSON.parse(localStorage.getItem(PK)) || {}; } catch (e) { pc = {}; }
    function pmem(id, v) { pc[id] = { v: v, t: Date.now() }; try { localStorage.setItem(PK, JSON.stringify(pc)); } catch (e) {} }

    function target(card) { var m = /showPage\('([^']+)'\)/.exec(card.getAttribute('onclick') || ''); return m ? m[1] : ''; }

    function show(card, im) {
        im.className = 'fc-photo'; im.alt = ''; im.draggable = false;
        card.insertBefore(im, card.firstChild);
        card.classList.add('has-photo');
        requestAnimationFrame(function () { requestAnimationFrame(function () { im.classList.add('in'); }); });
    }

    function load(card, done) {
        if (card.__ph) { if (done) done(); return; }
        card.__ph = 1;
        var id = target(card), n = 0, c = id && pc[id], fails = 0;
        if (!id || (c && c.v === 0 && Date.now() - c.t < 12 * 3600e3)) { if (done) done(); return; }
        var list = c && c.v ? [c.v].concat(EXT.map(function (x) { return DIR + id + '.' + x; })) : EXT.map(function (x) { return DIR + id + '.' + x; });
        var C = (window.NW_PICS || {}).c;
        if (C) { list = C[id] ? [DIR + id + '.' + C[id]] : []; if (!list.length) { if (done) done(); return; } }   /* the page already knows which photos exist */
        /* asks the server first (one small request per name); the photo itself is only downloaded when it exists */
        (function tryNext() {
            if (n >= list.length) { if (navigator.onLine !== false && !fails) pmem(id, 0); if (done) done(); return; }
            var u = list[n++];
            (C ? Promise.resolve({ ok: true, headers: { get: function () { return ''; } } }) : fetch(u, { method: 'HEAD', cache: 'no-cache' })).then(function (r) {
                if (!r.ok || !/^image\//.test(r.headers.get('content-type') || 'image/')) { if (r.status !== 404 && r.status !== 403) fails++; return tryNext(); }
                var im = new Image();
                im.decoding = 'async';
                im.onload = function () {
                    pmem(id, u);
                    var go = function () { show(card, im); if (done) done(); };
                    if (im.decode) im.decode().then(go, go); else go();
                };
                im.onerror = function () { fails++; tryNext(); };
                im.src = u;
            }, function () { fails++; tryNext(); });
        })();
    }

    function cardsOf(pageId) {
        var p = document.getElementById(pageId);
        return p ? Array.prototype.slice.call(p.querySelectorAll('.filter-grid > .filter-card')) : [];
    }

    // Warm the tiles inside the page a tile opens, one after another
    function warmInside(card) {
        var list = cardsOf(target(card)), k = 0;
        (function next() { if (k < list.length) load(list[k++], function () { setTimeout(next, 40); }); })();
    }

    function init() {
        var all = [];
        document.querySelectorAll('.page .filter-grid > .filter-card').forEach(function (c) { if (target(c)) all.push(c); });

        // the two front category pages: load while the browser is idle
        var idle = window.requestIdleCallback ? function (f) { requestIdleCallback(f, { timeout: 1500 }); } : function (f) { setTimeout(f, 300); };
        idle(function () { TOP.forEach(function (id) { cardsOf(id).forEach(function (c) { load(c); }); }); });

        if (!('IntersectionObserver' in window)) { idle(function () { all.forEach(function (c) { load(c); }); }); return; }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                io.unobserve(e.target);
                load(e.target, function () { warmInside(e.target); });
            });
        }, { rootMargin: '200px 0px' });
        /* only the tiles on the page being looked at are watched, so scrolling never checks tiles on hidden pages */
        function watch() {
            io.disconnect();
            var pg = document.querySelector('.page.active'); if (!pg) return;
            pg.querySelectorAll('.filter-grid > .filter-card').forEach(function (c) { if (!c.__ph && target(c)) io.observe(c); });
        }
        watch();
        var wt = 0, mo = new MutationObserver(function () { clearTimeout(wt); wt = setTimeout(watch, 30); });
        document.querySelectorAll('.page').forEach(function (p) { mo.observe(p, { attributes: true, attributeFilter: ['class'] }); });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
