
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
    const photos = t => { const v = t.closest && t.closest('.nw-swipe .product-visuals'); return !!v && v.scrollWidth > v.clientWidth + 2; };   /* a product with several photos: the finger flicks through them */
    const blocked = t => !!(typing(t) || photos(t) || (t.closest && t.closest('.nw-dots, #nwin, #nwReceipt')) ||
        document.querySelector('.pc-overlay.open, .photo-zoom, .contact-sheet:not([hidden]), .order-toast, .co-processing:not([hidden])'));

    const canBack = () => navIdx > 0 && !!activePage();
    function canForward() {
        const p = activePage();
        if (!p) return false;
        if (p.id === 'checkout-details') return cart.length > 0;   // next step = payment (checked first)
        return !!forwardTarget();
    }
    const canGo = d => d > 0 ? canBack() : canForward();           // d > 0: finger moved right

    const tall = n => false;   /* every page follows the finger (the next or previous page is shown beside it) */
    function clear(n) { if (!n) return; n.classList.remove('swiping'); n.style.transition = n.style.transform = n.style.opacity = n.style.animation = ''; }

    /* ----- the page you are swiping to is shown beside the current one, where it was when you left it ----- */
    let peekEl = null, peekDir = 0;
    function peekCss() {   /* product grids and other page layouts look the same while peeking */
        if (peekCss.done) return; peekCss.done = true;
        const add = (list, owner) => {
            for (let k = 0; k < list.length; k++) {
                const r = list[k];
                if (r.cssRules && r.media) { add(r.cssRules, r); continue; }
                if (!r.selectorText || r.selectorText.indexOf('.page.active') < 0 && r.selectorText.indexOf('#search-results-page.active') < 0) continue;
                const sel = r.selectorText.replace(/\.page\.active/g, '.page.nw-peek').replace(/#search-results-page\.active/g, '#search-results-page.nw-peek');
                try { owner.insertRule(sel + '{' + r.style.cssText + '}', owner.cssRules.length); } catch (e) {}
            }
        };
        [].forEach.call(document.styleSheets, sh => { try { add(sh.cssRules, sh); } catch (e) {} });
    }
    function peekTarget(d) {
        if (d > 0) {
            if (!canBack()) return null;
            const id = navPages[navIdx - 1];
            return id && !pageBlocked(id) ? { id, i: navIdx - 1 } : null;
        }
        const p = activePage();
        if (!p || p.id === 'checkout-details') return null;
        const t = forwardTarget();
        return t ? { id: t, i: navIdx + 1 } : null;
    }
    function clearPeek() {
        if (peekEl) { peekEl.classList.remove('nw-peek'); peekEl.style.top = peekEl.style.transform = peekEl.style.transition = ''; }
        peekEl = null; peekDir = 0;
    }
    function setPeek(d) {
        if (peekDir === d) return;
        clearPeek(); peekDir = d;
        const t = peekTarget(d), n = t && document.getElementById(t.id);
        if (!n || n === el) return;
        peekCss();
        const docTop = el.getBoundingClientRect().top + window.scrollY, y = (typeof scrollAt === 'object' && scrollAt[t.i]) || 0;
        n.classList.add('nw-peek');
        n.style.top = (docTop - y) + 'px';
        n.style.transform = 'translate3d(' + (-d * window.innerWidth) + 'px,0,0)';
        peekEl = n;
    }
    function snapBack() {
        if (!el) return;
        const n = el, pk = peekEl, d = peekDir;
        const ease = 'transform 0.3s cubic-bezier(.2,.8,.2,1)';
        n.style.transition = ease + ', opacity 0.3s ease';
        n.style.transform = 'translate3d(0,0,0)'; n.style.opacity = '1';
        if (pk) { pk.style.transition = ease; pk.style.transform = 'translate3d(' + (-d * window.innerWidth) + 'px,0,0)'; }
        setTimeout(() => { clear(n); if (peekEl === pk) clearPeek(); }, 320);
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
    /* ----- the whole screen moves with the finger: the top bar, the page and everything under it (the browser takes a picture
       of both screens and slides them together). Older browsers without this keep the page only swipe below. ----- */
    const VT = !reduce && typeof document.startViewTransition === 'function' && !!Element.prototype.animate;
    let vt = null;
    function vtSlide(d) {   /* the two pictures, side by side; 0 = where it started, 1000 = the other page */
        const o = { duration: 1000, easing: 'linear', fill: 'both' }, r = document.documentElement;
        const a = [r.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + d * 100 + '%)' }], Object.assign({ pseudoElement: '::view-transition-old(root)' }, o)),
            r.animate([{ transform: 'translateX(' + -d * 100 + '%)' }, { transform: 'translateX(0)' }], Object.assign({ pseudoElement: '::view-transition-new(root)' }, o))];
        a.forEach(x => x.pause()); return a;
    }
    function vtRun(s, to, done) {   /* glide from where the finger left it to the end */
        const from = s.at || 0, t1 = performance.now(), ms = Math.max(120, 260 * Math.abs(to - from) / 1000);
        (function step(now) {
            const k = Math.min(1, Math.max(0, (now - t1) / ms)), e = 1 - Math.pow(1 - k, 3);
            vtSet(s, from + (to - from) * e);
            if (k < 1) requestAnimationFrame(step); else done();
        })(t1);
    }
    function vtSet(s, at) { s.at = at; if (s.an) s.an.forEach(x => { x.currentTime = at; }); }
    function vtEnd(s) { try { s.tr.skipTransition(); } catch (e) {} document.documentElement.classList.remove('nw-vt'); if (vt === s) vt = null; busy = false; }
    function vtOpen(d, change) {
        const s = vt = { d: d, at: 0, an: null, tr: null };
        document.documentElement.classList.add('nw-vt');
        s.tr = document.startViewTransition(change);
        s.tr.finished.catch(() => {});
        s.ready = s.tr.ready.then(() => { s.an = vtSlide(d); vtSet(s, s.at); }, () => {});
        return s;
    }
    function vtDrag(d) {   /* the page being swiped to is opened underneath at once; the history only moves when the swipe is finished */
        const t = peekTarget(d); if (!t) return false;
        const from = navIdx, fromId = navPages[from]; scrollAt[from] = window.scrollY; topAt[from] = topCard();
        const s = vtOpen(d, () => { navIdx = t.i; showPage(t.id, false); restoreScroll(t.i); });
        s.back = () => { navIdx = from; showPage(fromId, false); restoreScroll(from); };
        s.keep = () => { skipPops++; try { history.go(t.i - from); } catch (e) { skipPops = 0; } setTimeout(() => { skipPops = 0; }, 800); };
        return true;
    }
    function vtDrop(go) {
        const s = vt; busy = true;
        s.ready.then(() => vtRun(s, go ? 1000 : 0, () => { if (go) s.keep(); else s.back(); vtEnd(s); }));
    }
    function commit(d, navigate) {
        if (VT) {
            clear(el); clearPeek(); busy = true;
            const s = vtOpen(d, () => { navCb = null; navigate(); });
            s.ready.then(() => vtRun(s, 1000, () => vtEnd(s)));
            return;
        }
        const out = el, w = window.innerWidth;
        busy = true;
        if (!reduce) setPeek(d);
        if (peekEl && peekDir === d) {   /* both pages slide together, then the page beside becomes the page */
            const pk = peekEl, ease = 'transform 0.24s cubic-bezier(.25,.8,.3,1)';
            out.style.transition = ease; out.style.transform = 'translate3d(' + (d * w) + 'px,0,0)'; out.style.opacity = '1';
            pk.style.transition = ease; pk.style.transform = 'translate3d(0,0,0)';
            setTimeout(() => {
                navCb = null;
                navigate();
                clear(out); clearPeek(); busy = false;
            }, 240);
            return;
        }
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
            if (VT && canGo(mx)) vtDrag(mx > 0 ? 1 : -1);
            if (!vt && !tall(el)) { el.classList.add('swiping'); el.style.animation = 'none'; el.style.transition = 'none'; }
        }
        if (mode !== 'h') return;
        dx = mx;
        if (vt) { vtSet(vt, Math.max(0, Math.min(1000, dx * vt.d / window.innerWidth * 1000))); return; }
        if (tall(el)) return;
        const go = canGo(dx), shown = go ? dx : dx * 0.18;           // rubber band when there is nowhere to go
        if (go) setPeek(dx > 0 ? 1 : -1); else clearPeek();
        el.style.transform = 'translate3d(' + shown + 'px,0,0)';
        el.style.opacity = '1';
        if (peekEl) peekEl.style.transform = 'translate3d(' + (shown - peekDir * window.innerWidth) + 'px,0,0)';
    }, { passive: true });

    function end() {
        if (mode !== 'h') { mode = ''; return; }
        mode = '';
        const dt = Math.max(1, Date.now() - t0), v = Math.abs(dx) / dt, d = dx > 0 ? 1 : -1;
        const far = Math.abs(dx) > 80 || (Math.abs(dx) > 35 && v > 0.45);
        if (vt) { vtDrop(far && d === vt.d); return; }
        if (!far || !canGo(d)) { snapBack(); return; }
        const navigate = d > 0 ? () => goBack() : goNext();
        if (!navigate) { snapBack(); return; }
        commit(d, navigate);
    }
    document.addEventListener('touchend', end, { passive: true });

    // ----- Laptop / desktop: mouse drag and trackpad two-finger swipe -----
    let md = false, dragged = false;
    document.addEventListener('mousedown', e => {
        if (true || e.button !== 0 || busy || blocked(e.target)) return;   /* dragging with the mouse does not change pages */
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

    document.addEventListener('touchcancel', () => { if (mode === 'h') { mode = ''; if (vt) vtDrop(false); else snapBack(); } else mode = ''; }, { passive: true });
    window.__nwClearPeek = clearPeek;

    /* On the first screen there is nothing to go back to: the phone's own edge swipe used to pull in the empty page from before the website */
    document.addEventListener('touchstart', e => {
        if (navIdx > 0 || e.touches.length !== 1 || e.touches[0].clientX > 18 || !e.cancelable) return;
        if (e.target.closest && e.target.closest('button, a, input, select, textarea')) return;
        e.preventDefault();
    }, { passive: false });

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
