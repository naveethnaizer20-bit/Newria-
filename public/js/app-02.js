
// ========== SWIPE NAVIGATION ==========
// Swipe right = previous page. Swipe left = next page (a page you came back from or Shipping > Payment once the form is valid).
// The page follows your finger, slides away and the new page slides in. Swiping never places an order.
(function initPageSwipe() {
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const EDGE = 22;                       // leave the very screen edge to the phone's own gestures
    let sx = 0, sy = 0, t0 = 0, dx = 0, mode = '', el = null, busy = false;

    const activePage = () => document.querySelector('.page.active');
    // Ignore a swipe that starts inside the field being typed in (moving the cursor / selecting text); other fields still swipe.
    const typing = t => { const f = t.closest('input, textarea, select, [contenteditable="true"]'); return !!f && f === document.activeElement; };
    const blocked = t => true || !!(typing(t) || (t.closest && t.closest('.nw-swipe .product-visuals, .nw-dots, #nwin, #nwReceipt')) ||
        document.querySelector('.pc-overlay.open, .photo-zoom, .contact-sheet:not([hidden]), .order-toast, .co-processing:not([hidden])'));

    const canBack = () => navIdx > 0 && activePage() && activePage().id !== 'home';
    function canForward() {
        const p = activePage();
        if (!p) return false;
        if (p.id === 'checkout-details') return cart.length > 0;   // next step = payment (checked first)
        return !!forwardTarget();
    }
    const canGo = d => d > 0 ? canBack() : canForward();           // d > 0: finger moved right

    const tall = n => !!n && n.offsetHeight > window.innerHeight * 4;
    function clear(n) { if (!n) return; n.classList.remove('swiping'); n.style.transition = n.style.transform = n.style.opacity = n.style.animation = ''; }
    function snapBack() {
        if (!el) return;
        const n = el;
        n.style.transition = 'transform 0.3s cubic-bezier(.2,.8,.2,1), opacity 0.3s ease';
        n.style.transform = 'translate3d(0,0,0)'; n.style.opacity = '1';
        setTimeout(() => clear(n), 320);
    }
    function slideInto(n, from) {
        if (!n || tall(n)) { busy = false; return; }
        n.classList.add('swiping');
        n.style.animation = 'none'; n.style.transition = 'none';
        n.style.transform = 'translate3d(' + from + 'px,0,0)'; n.style.opacity = '0';
        void n.offsetWidth;
        n.style.transition = 'transform 0.3s cubic-bezier(.2,.8,.2,1), opacity 0.3s ease';
        n.style.transform = 'translate3d(0,0,0)'; n.style.opacity = '1';
        setTimeout(() => { clear(n); busy = false; }, 320);
    }
    function commit(d, navigate) {
        const out = el, w = window.innerWidth;
        busy = true;
        if (reduce || tall(out)) { clear(out); navCb = () => { slideInto(activePage(), -d * w * 0.3); }; navigate(); if (!histPending) { const cb = navCb; navCb = null; if (cb) cb(); } return; }
        out.style.transition = 'transform 0.2s cubic-bezier(.4,0,1,1), opacity 0.2s ease';
        out.style.transform = 'translate3d(' + (d * w) + 'px,0,0)'; out.style.opacity = '0';
        setTimeout(() => {
            clear(out);
            navCb = () => slideInto(activePage(), -d * w * 0.3);
            navigate();
            if (!histPending) { const cb = navCb; navCb = null; if (cb) cb(); }   // page changed at once (not through browser history)
        }, 200);
    }

    function goNext() {
        const p = activePage();
        if (p && p.id === 'checkout-details') {
            // Same checks as the "Continue to payment" button: errors show if anything is missing.
            const form = document.getElementById('shippingForm');
            let first = null;
            Object.keys(CO_RULES).forEach(id => { const bad = validateShipField(id); if (bad && !first) first = bad; });
            if (first) { first.scrollIntoView({ block: 'center', behavior: 'smooth' }); return false; }
            return () => submitShipping({ preventDefault() {} });
        }
        return () => goForward();
    }

    document.addEventListener('touchstart', e => {
        if (busy || e.touches.length !== 1 || blocked(e.target)) { mode = 'x'; return; }
        const t = e.touches[0];
        if (t.clientX < EDGE || t.clientX > window.innerWidth - EDGE) { mode = 'x'; return; }
        sx = t.clientX; sy = t.clientY; t0 = Date.now(); dx = 0; mode = ''; el = activePage();
    }, { passive: true });

    document.addEventListener('touchmove', e => {
        if (mode === 'x' || !el) return;
        const t = e.touches[0], mx = t.clientX - sx, my = t.clientY - sy;
        if (!mode) {
            if (Math.abs(mx) < 10 && Math.abs(my) < 10) return;
            if (Math.abs(mx) <= Math.abs(my) * 1.4) { mode = 'x'; return; }   // vertical scroll
            if (el.id === 'learn-page' && window._learnHasNext && window._learnHasNext(mx < 0 ? 1 : -1)) { mode = 'x'; return; } // Learn tabs handle this one
            mode = 'h';
            if (!tall(el)) { el.classList.add('swiping'); el.style.animation = 'none'; el.style.transition = 'none'; }
        }
        if (mode !== 'h') return;
        dx = mx;
        if (tall(el)) return;
        const shown = canGo(dx) ? dx * 0.85 : dx * 0.18;           // rubber band when there is nowhere to go
        el.style.transform = 'translate3d(' + shown + 'px,0,0)';
        el.style.opacity = String(Math.max(0.35, 1 - Math.abs(shown) / 460));
    }, { passive: true });

    function end() {
        if (mode !== 'h') { mode = ''; return; }
        mode = '';
        const dt = Math.max(1, Date.now() - t0), v = Math.abs(dx) / dt, d = dx > 0 ? 1 : -1;
        const far = Math.abs(dx) > 80 || (Math.abs(dx) > 35 && v > 0.45);
        if (!far || !canGo(d)) { snapBack(); return; }
        const navigate = d > 0 ? () => goBack() : goNext();
        if (!navigate) { snapBack(); return; }
        commit(d, navigate);
    }
    document.addEventListener('touchend', end, { passive: true });

    // ----- Laptop / desktop: mouse drag and trackpad two-finger swipe -----
    let md = false, dragged = false;
    document.addEventListener('mousedown', e => {
        if (e.button !== 0 || busy || blocked(e.target)) return;
        if (e.target.closest('input, textarea, select, [contenteditable="true"], .size-chip')) return;
        if (e.clientX > window.innerWidth - 18) return;               // page scrollbar
        sx = e.clientX; sy = e.clientY; t0 = Date.now(); dx = 0; mode = ''; el = activePage(); md = true; dragged = false;
    });
    document.addEventListener('mousemove', e => {
        if (!md || !el || mode === 'x') return;
        if (!e.buttons) { md = false; mode = ''; return; }
        const mx = e.clientX - sx, my = e.clientY - sy;
        if (!mode) {
            if (Math.abs(mx) < 12 && Math.abs(my) < 12) return;
            if (Math.abs(mx) <= Math.abs(my) * 1.4) { mode = 'x'; return; }
            if (el.id === 'learn-page' && window._learnHasNext && window._learnHasNext(mx < 0 ? 1 : -1)) { mode = 'x'; return; }
            mode = 'h'; dragged = true;
            if (tall(el)) { dx = mx; return; }
            try { getSelection().removeAllRanges(); } catch (err) {}
            document.body.style.userSelect = 'none';
            el.classList.add('swiping'); el.style.animation = 'none'; el.style.transition = 'none';
        }
        e.preventDefault();
        dx = mx;
        if (tall(el)) return;
        const shown = canGo(dx) ? dx * 0.85 : dx * 0.18;
        el.style.transform = 'translate3d(' + shown + 'px,0,0)';
        el.style.opacity = String(Math.max(0.35, 1 - Math.abs(shown) / 460));
    });
    document.addEventListener('mouseup', () => {
        if (!md) return;
        md = false; document.body.style.userSelect = '';
        if (mode === 'h') end(); else mode = '';
        setTimeout(() => { dragged = false; }, 0);
    });
    document.addEventListener('click', e => { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);
    document.addEventListener('dragstart', e => { if (md) e.preventDefault(); });

    // Trackpad: two fingers swiped sideways = back / forward (the page slides like on a phone)
    let wx = 0, wReset = null, wLock = false, wUnlock = null;
    window.addEventListener('wheel', e => {
        if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.5 || Math.abs(e.deltaX) < 2) return;
        if (blocked(e.target)) return;
        for (let n = e.target; n && n !== document.body; n = n.parentElement) {   // let sideways-scrolling lists scroll
            if (n.scrollWidth > n.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return;
        }
        clearTimeout(wUnlock); wUnlock = setTimeout(() => { wLock = false; wx = 0; }, 260);   // stays locked until the swipe's momentum ends
        if (wLock || busy) return;
        wx += e.deltaX; clearTimeout(wReset); wReset = setTimeout(() => { wx = 0; }, 160);
        if (Math.abs(wx) < 60) return;
        const d = wx < 0 ? 1 : -1;
        wx = 0; wLock = true;
        el = activePage();
        if (!el || !canGo(d)) return;
        const navigate = d > 0 ? () => goBack() : goNext();
        if (navigate) commit(d, navigate);
    }, { passive: true });   // passive = the page scrolls on the compositor thread (smooth). The browser's own swipe-back is switched off in CSS (overscroll-behavior-x).

    document.addEventListener('touchcancel', () => { if (mode === 'h') { mode = ''; snapBack(); } else mode = ''; }, { passive: true });

    // ----- Safety net: a page can never stay shifted, faded or half way through a swipe -----
    // (a stuck page widened the document and made the phone zoom out). If nothing has been touched for a moment
    // and a page still carries swipe movement, it is put straight back.
    let lastAct = Date.now();
    const bump = () => { lastAct = Date.now(); };
    ['touchstart', 'touchend', 'touchcancel', 'mousedown', 'mouseup', 'wheel', 'keydown'].forEach(t => document.addEventListener(t, bump, { passive: true, capture: true }));
    function unstick() {
        if (mode === 'h' || md) return;
        clearSwipeStyles();
        busy = false; mode = ''; wLock = false;
    }
    setInterval(() => {
        if (Date.now() - lastAct < 1500 || mode === 'h' || md) return;
        if (document.querySelector('.page.swiping')) unstick();
    }, 800);
    window.addEventListener('pageshow', () => { clearSwipeStyles(); busy = false; mode = ''; });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) unstick(); });
    window.addEventListener('orientationchange', () => setTimeout(unstick, 300));
})();
