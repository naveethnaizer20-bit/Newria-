/* Three photos per product, swiped left and right.
   Photo files: images/products/<brand-and-product-name>-1.webp, -2.webp, -3.webp (.jpg also works).
   Loaded in the page head so that it hears every photo load or fail. */
(function () {
    'use strict';
    window.nwSlug = function (t) { return String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
    var OURS = /images\/products\/[a-z0-9-]+-[123]\.(webp|jpg)$/;
    var BLANK = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 90 120"><rect width="90" height="120" rx="10" fill="#f3f1ee"/><text x="45" y="57" font-family="sans-serif" font-size="10" fill="#8a8790" text-anchor="middle">Photo</text><text x="45" y="70" font-family="sans-serif" font-size="10" fill="#8a8790" text-anchor="middle">coming soon</text></svg>');
    var SOON = 'media/photo-coming-soon.webp';   /* one small picture shared by every product still waiting for its photos */
    function el(t, c) { var e = document.createElement(t); if (c) e.className = c; return e; }
    function box(inner) { var d = el('div', 'visual-container'); d.append(inner); return d; }
    function dots(card) { return card.querySelector('.nw-dots'); }
    function count(card) { var t = card.querySelector('.product-visuals'), d = dots(card); if (d) d.dataset.n = t.children.length; }
    /* The first photo has arrived or failed. The other two slides are added only while the page is still (or as soon as the
       customer touches the card), and only for cards on screen, so nothing extra is loaded or drawn in the middle of a scroll. */
    var waiting = new Map(), timer = 0;
    function later() { clearTimeout(timer); timer = setTimeout(flush, 220); }
    function flush() {
        var h = window.innerHeight, now = [];   /* measure every card first and only then add photos: mixing the two redraws the page again and again */
        waiting.forEach(function (v, card) { var r = card.getBoundingClientRect(); if (r.height && r.bottom > -100 && r.top < h + 100) now.push(card); });
        now.forEach(build);
    }
    function queue(card, first, ok) { if (card.classList.contains('nw-swipe') || waiting.has(card)) return; waiting.set(card, [first, ok]); later(); }
    function now(e) { var c = e.target.closest && e.target.closest('.product-display-card'); if (c && waiting.has(c)) build(c); }
    ['touchstart', 'pointerover', 'focusin'].forEach(function (t) { document.addEventListener(t, now, { capture: true, passive: true }); });
    window.addEventListener('scroll', later, { passive: true });
    function build(card) {
        var w = waiting.get(card); if (!w) return;
        var first = w[0], ok = w[1]; waiting.delete(card);
        card.classList.add('nw-swipe');
        var track = card.querySelector('.product-visuals');
        for (var n = 2; n <= 3; n++) {
            if (!ok) { var ph = el('img', 'product-photo'); ph.style.setProperty('--r', '0.75'); ph.width = 270; ph.height = 360; ph.alt = 'Photo ' + n + ' coming soon'; ph.src = SOON; track.append(box(ph)); continue; }
            var im = el('img', 'product-photo'); im.style.setProperty('--r', '0.75'); im.width = 720; im.height = 960; im.loading = 'lazy'; im.decoding = 'async';
            im.alt = first.alt + ' photo ' + n; im.src = first.getAttribute('src').replace(/-1\.(webp|jpg)$/, '-' + n + '.$1');
            track.append(box(im));
        }
        count(card);
    }
    function failed(im) {
        var src = im.getAttribute('src');
        if (/\.webp$/.test(src)) { im.setAttribute('src', src.replace(/webp$/, 'jpg')); return; }
        var card = im.closest('.product-display-card');
        if (!card || !im.closest('.product-visuals')) {   /* a small picture elsewhere: recently viewed, wishlist, search, cart */
            im.src = BLANK; setTimeout(function () { im.style.visibility = ''; }, 0); return;
        }
        var slide = im.closest('.visual-container');
        if (/-1\.jpg$/.test(src)) { queue(card, im, false); im.src = SOON; }
        else { slide.remove(); count(card); }   /* a product with only one or two photos shows just those */
    }
    document.addEventListener('error', function (e) { var im = e.target; if (im.tagName === 'IMG' && OURS.test(im.getAttribute('src') || '')) failed(im); }, true);
    document.addEventListener('load', function (e) {
        var im = e.target; if (im.tagName !== 'IMG' || !/-1\.(webp|jpg)$/.test(im.getAttribute('src') || '') || !OURS.test(im.getAttribute('src'))) return;
        var card = im.closest('.product-display-card'); if (card && im.closest('.product-visuals')) queue(card, im, true);
    }, true);
    document.addEventListener('scroll', function (e) {
        var t = e.target; if (!t.classList || !t.classList.contains('product-visuals')) return;
        var d = t.parentNode.querySelector('.nw-dots'), i = Math.round(t.scrollLeft / (t.clientWidth || 1)); if (d && d.dataset.i !== String(i)) d.dataset.i = i;
    }, { capture: true, passive: true });
    /* computers: click the left or right half of the dots to move */
    window.addEventListener('click', function (e) {
        var d = e.target.closest && e.target.closest('.nw-dots'); if (!d) return;
        e.preventDefault(); e.stopPropagation();
        var t = d.parentNode.querySelector('.product-visuals'), r = d.getBoundingClientRect();
        t.scrollBy({ left: (e.clientX < r.left + r.width / 2 ? -1 : 1) * t.clientWidth, behavior: 'smooth' });
    }, true);
})();
