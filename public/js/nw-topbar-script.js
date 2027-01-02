
(function () {
    var hdr = document.querySelector('body>header'), root = document.documentElement;
    if (!hdr) return;
    var wide = window.matchMedia('(min-width: 900px)'), slot = document.getElementById('deskSearchSlot'), actions = hdr.querySelector('.header-actions');
    var hidden = false, last = window.pageYOffset || 0, tick = false, hh = 0;
    /* product lists, brand pages and the routine page: the search bar sits right under the page title on phones and laptops.
       Everywhere else: phones keep it below the top bar; laptops keep it inside it */
    var UNDER_TITLE = /^(products-|brand-)/;
    /* a page with one product (View product): the search bar sits under the brand name */
    var found = document.getElementById('searchResultsList');
    function oneProduct(pg) { return !!found && !!pg && pg.id === 'search-results-page' && found.querySelectorAll(':scope > .product-display-card').length === 1; }
    function placeSlot() {
        if (!slot) return;
        var pg = document.querySelector('main.page.active'), solo = oneProduct(pg), inl = !!pg && (solo || UNDER_TITLE.test(pg.id) || pg.id === 'routine-page');
        if (slot.classList.contains('nw-solo') !== solo) slot.classList.toggle('nw-solo', solo);
        if (slot.classList.contains('nw-inl') !== inl) slot.classList.toggle('nw-inl', inl);
        if (wide.matches && !inl) { if (slot.parentNode !== hdr) hdr.insertBefore(slot, actions); }
        else {
            var anchor = pg && ((solo && found.previousElementSibling === slot ? slot.previousElementSibling : solo && found.previousElementSibling) || pg.querySelector(':scope > .myr-intro') || pg.querySelector(':scope > .nwe-pdesc') || pg.querySelector(':scope > .page-title'));
            if (anchor) { if (slot.previousElementSibling !== anchor) anchor.insertAdjacentElement('afterend', slot); }
            else if (slot.previousElementSibling !== hdr || slot.parentNode !== document.body) hdr.insertAdjacentElement('afterend', slot);
        }
    }
    /* the same 14px between the search bar and Sort / Filter on every page and phone */
    function evenBar() {
        if (!slot || !slot.classList.contains('nw-inl')) return;
        var bar = slot.parentNode.querySelector(':scope > .pf-bar, :scope > #searchResultsList > .pf-bar'), inp = slot.querySelector('.search-bar'); if (!bar || !inp || !bar.offsetHeight || !inp.offsetHeight) return;
        var gap = bar.getBoundingClientRect().top - inp.getBoundingClientRect().bottom; if (Math.abs(gap - 14) < 1 || gap > 90) return;
        bar.style.marginTop = ((parseFloat(getComputedStyle(bar).marginTop) || 0) + 14 - gap) + 'px';
    }
    setInterval(function () { if (!document.hidden) evenBar(); }, 700);
    function measure(known) {
        var h = known || Math.round(hdr.getBoundingClientRect().height) || hdr.offsetHeight;
        if (!h) { requestAnimationFrame(function () { measure(); }); return; }   /* never store 0: that is what let the bar cover the stories */
        hh = h;
        /* only when a value really changes: a change on the whole page makes the phone restyle every element */
        var bt = hidden ? '0px' : h + 'px';
        if (measure.h !== h) { measure.h = h; root.style.setProperty('--nw-hh', h + 'px'); }
        if (measure.bt !== bt) { measure.bt = bt; [].forEach.call(document.querySelectorAll('.global-bubbles'), function (b) { b.style.setProperty('--nw-bt', bt); }); }   /* only on the bubbles: on the whole page the phone had to restyle every product each time the top bar hid or came back */
    }
    function setHidden(v) { if (v === hidden) return; hidden = v; hdr.classList.toggle('nw-hide', v); measure(hh); }   /* it only slides away, its height stays the same */
    function onScroll() {
        if (tick) return; tick = true;
        requestAnimationFrame(function () {
            tick = false;
            var y = Math.max(0, window.pageYOffset || 0), d = y - last, h = hh || hdr.getBoundingClientRect().height;   /* cached height: no forced layout on every scroll frame */
            if (y <= 4) setHidden(false);
            else if (Math.abs(d) > 6) { setHidden(d > 0 && y > h); last = y; }
        });
    }
    function init() { placeSlot(); measure(); }
    try { new MutationObserver(function (l) { for (var i = 0; i < l.length; i++) { var t = l[i].target; if (t.classList && t.classList.contains('page')) { placeSlot(); requestAnimationFrame(evenBar); return; } } }).observe(document.querySelector('main.page') ? document.querySelector('main.page').parentNode : document.body, { subtree: true, attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    try { if (found) new MutationObserver(function () { if (found.closest('.page.active')) { placeSlot(); requestAnimationFrame(evenBar); } }).observe(found, { childList: true }); } catch (e) {}
    window.addEventListener('scroll', onScroll, { passive: true });
    /* the add to cart effect brings the top bar back so the product can fly into the cart */
    window.nwShowTopbar = function () { last = Math.max(0, window.pageYOffset || 0); setHidden(false); };
    window.addEventListener('resize', init);
    if (wide.addEventListener) wide.addEventListener('change', init);
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); }).observe(hdr);
    window.addEventListener('load', init);
    window.addEventListener('pageshow', init);
    window.addEventListener('orientationchange', init);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) init(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(init);
    init();
})();
