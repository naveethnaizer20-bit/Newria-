
/* Logo images on the category tiles. Put a file in images/logos/ named after the page the tile opens
   (for example skincare-skin-type.png or products-type-serum.png; .png, .webp, .jpg, .jpeg and .svg all work).
   Found: it replaces the little icon on that tile. Not found: the tile keeps its icon. */
(function () {
    var DIR = 'images/logos/', EXT = ['png', 'webp', 'jpg', 'jpeg', 'svg'];
    /* Built-in copies of these two icons: used only when the file in images/logos/ cannot be loaded, so they always show */
    var FALLBACK = {
        'products-makeup-all': 'media/280c6e7794.webp',
        'products-type-lipgloss': 'media/eb990fc793.webp'
    };
    var PAGES = ['skincare-category', 'makeup-category', 'skincare-skin-type', 'skincare-product-type', 'makeup-product-type'];
    /* Each tile looks for its own picture in images/logos/ (e.g. images/logos/skincare-skin-type.png).
       The answer is remembered on the phone: a found picture loads straight away next time and a tile with no picture
       is only checked again after 12 hours, so visitors do not wait on the same missing files on every visit. */
    /* Pictures that are in images/logos/ for sure: these load straight away, with no checking first */
    var KNOWN = ['products-makeup-new', 'makeup-product-type', 'makeup-brand', 'products-makeup-all',
                 'products-type-foundation', 'products-type-lipgloss', 'products-type-lipstick', 'products-type-eyeliner', 'products-type-mascara',
                 'products-type-eyebrow', 'products-type-palette', 'products-type-blush', 'products-type-powder',
                 'products-skincare-new', 'skincare-skin-type', 'skincare-product-type', 'skincare-brand', 'products-skincare-allproducts',
                 'products-skincare-all', 'products-skincare-dry', 'products-skincare-oily', 'products-skincare-sensitive',
                 'products-type-cleansing-oil', 'products-type-cleanser', 'products-type-toner', 'products-type-serum',
                 'products-type-moisturizer', 'products-type-sunscreen', 'products-type-mask',
                 'products-type-concealer', 'products-type-contour', 'products-type-lipbalm', 'products-type-brushes', 'products-type-lipoil',
                 'products-type-sets', 'products-type-bronzer', 'products-type-highlighter', 'products-type-other'];
    var KNOWN_V = '?v=3';   /* change to ?v=2 after replacing these pictures, so phones fetch the new ones */
    var CK = 'nw_tile_logos_v1', cache = {}, HOLD = 12 * 3600e3;
    try { cache = JSON.parse(localStorage.getItem(CK)) || {}; } catch (e) { cache = {}; }
    function remember(id, v) { cache[id] = { v: v, t: Date.now() }; try { localStorage.setItem(CK, JSON.stringify(cache)); } catch (e) {} }
    function target(card) { var m = /showPage\('([^']+)'\)/.exec(card.getAttribute('onclick') || ''); return m ? m[1] : ''; }
    var tiles = [];
    function put(card, ico, src) {
        var id = target(card), im = ico.querySelector('img.fc-logo');
        if (!im) { im = new Image(); im.className = 'fc-logo'; im.alt = ''; im.draggable = false; ico.appendChild(im); }
        im.onerror = function () {
            if (FALLBACK[id] && im.getAttribute('src') !== FALLBACK[id]) im.src = FALLBACK[id];
            else if (!FALLBACK[id]) { im.remove(); ico.classList.remove('has-logo', 'fc-cat'); }   /* no picture: the tile keeps its icon */
        };
        if (im.getAttribute('src') !== src) im.src = src;
        ico.classList.add('has-logo', 'fc-cat');
    }
    function probe(card) {
        var ico = card.querySelector('.fc-ico'), id = target(card), n = 0;
        if (!ico || !id) return;
        /* asks the server whether the file exists; a lost connection is never remembered as "no picture" */
        (function next() {
            if (n >= EXT.length) { remember(id, 0); return; }
            var u = DIR + id + '.' + EXT[n++];
            fetch(u, { method: 'HEAD', cache: 'no-cache' }).then(function (r) {
                if (r.ok && /^image\//.test(r.headers.get('content-type') || 'image/')) { remember(id, u); put(card, ico, u); }
                else next();
            }, function () { /* offline or blocked: try again next visit */ });
        })();
    }
    function attach(card) {
        var ico = card.querySelector('.fc-ico'), id = target(card);
        if (!ico || !id) return;
        tiles.push(card);
        if (KNOWN.indexOf(id) > -1) { cache[id] = { v: DIR + id + '.png' + KNOWN_V, t: Date.now() }; put(card, ico, cache[id].v); return; }
        if (FALLBACK[id]) put(card, ico, FALLBACK[id]);            /* built-in picture shows at once */
        var c = cache[id];
        if (c && c.v) {                                             /* found last time: load it directly */
            var t = new Image();
            t.onload = function () { put(card, ico, c.v); };
            t.onerror = function () { delete cache[id]; probe(card); };
            t.src = c.v;
            return;
        }
        if (c && c.v === 0 && Date.now() - c.t < HOLD) return;      /* checked recently, nothing there */
        if (!('IntersectionObserver' in window)) return probe(card);
        var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); probe(card); } }, { rootMargin: '300px 0px' });
        io.observe(card);
    }
    /* Self-repair: if a phone ever throws a tile picture away (low memory, coming back to the tab), put it straight back */
    function heal() {
        tiles.forEach(function (card) {
            var ico = card.querySelector('.fc-ico'), id = target(card); if (!ico) return;
            var want = (cache[id] && cache[id].v) || FALLBACK[id]; if (!want) return;
            var im = ico.querySelector('img.fc-logo');
            if (!im) { put(card, ico, want); return; }
            if (!ico.classList.contains('has-logo')) ico.classList.add('has-logo', 'fc-cat');
            if (im.complete && !im.naturalWidth) { im.removeAttribute('src'); im.src = want; }
        });
    }
    function init() {
        PAGES.forEach(function (id) { var p = document.getElementById(id); if (p) p.querySelectorAll('.filter-grid > .filter-card').forEach(attach); });
        PAGES.forEach(function (id) {
            var p = document.getElementById(id); if (!p || !window.MutationObserver) return;
            new MutationObserver(function () { if (p.classList.contains('active')) heal(); }).observe(p, { attributes: true, attributeFilter: ['class'] });
        });
        window.addEventListener('pageshow', heal);
        document.addEventListener('visibilitychange', function () { if (!document.hidden) heal(); });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
