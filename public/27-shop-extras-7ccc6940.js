
/* Filters & sorting on product lists, stock levels ("In stock", "Only 3 left", "Out of stock" + Notify me),
   loyalty points (profile + checkout) and the Delivery & Returns page links. Server side: stock.js and orders.js. */
(function () {
    'use strict';
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function btn(t, fn, c) { var b = el('button', c || '', t); b.type = 'button'; b.onclick = fn; return b; }
    var sq = function (s) { return String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, ''); };
    var keyOf = function (card) { return sq((card.dataset.brand || '') + (card.dataset.name || '')); };
    var itemKey = function (i) { return sq(String(i.brand || '') + String(i.name || '').split(' · ')[0]); };
    var me = function () { return typeof currentUser !== 'undefined' ? currentUser : null; };
    var api = function (p, b) { return typeof acctApi === 'function' ? acctApi(p, b) : Promise.resolve({ ok: false }); };
    var money = function (n) { return typeof coMoney === 'function' ? coMoney(n) : 'LKR ' + Number(n || 0).toLocaleString(); };
    var toastT;
    function toast(m) { var t = document.getElementById('nwToast'); if (!t) { t = el('div'); t.id = 'nwToast'; t.setAttribute('role', 'status'); document.body.append(t); } t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 2600); }

    /* small dialog, same look as the order tracking one */
    var ov = null;
    function modal(title, sub) {
        shut(); ov = el('div'); ov.id = 'nwOrd';
        var box = el('div'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title);
        box.append(el('h3', '', title)); if (sub) box.append(el('p', 'ord-sub', sub));
        ov.append(box); ov.addEventListener('click', function (e) { if (e.target === ov) shut(); });
        ['touchstart', 'keydown'].forEach(function (t) { ov.addEventListener(t, function (e) { e.stopPropagation(); if (e.key === 'Escape') shut(); }, { passive: true }); });
        document.body.append(ov); document.documentElement.style.overflow = 'hidden';
        return box;
    }
    function shut() { if (ov) { ov.remove(); ov = null; document.documentElement.style.overflow = ''; } }

    /* ================= STOCK ================= */
    var stock = {}, sold = {};
    function stockLine(card) {
        var old = card.querySelector('.st-line'); if (old) old.remove();
        var q = stock[keyOf(card)];
        card.classList.toggle('st-out', q === 0);
        if (typeof q !== 'number') return;
        var line = el('div', 'st-line ' + (q === 0 ? 'out' : q <= 5 ? 'low' : 'in'));
        line.append(el('span', '', q === 0 ? 'Out of stock' : q <= 5 ? 'Only ' + q + ' left' : 'In stock'));
        if (q === 0) line.append(btn('Notify me', function (e) { e.stopPropagation(); notifyMe(card); }));
        var after = card.querySelector('.rv-line') || card.querySelector('.product-name'); if (after) after.after(line);
    }
    function stockAll() { document.querySelectorAll('.product-display-card').forEach(stockLine); }
    function loadStock() { return api('stock').then(function (r) { if (r && r.stock) { stock = r.stock; sold = r.sold || {}; if (window.nwMk) nwMk.apply(stock); stockAll(); refreshBars(); } }); }
    loadStock();
    /* keep the stock line below the rating line when ratings arrive later */
    var rl = document.getElementById('searchResultsList');

    function inBag(k) { try { return cart.filter(function (i) { return itemKey(i) === k; }).reduce(function (a, i) { return a + i.qty; }, 0); } catch (e) { return 0; } }
    if (typeof window.addToCart === 'function') {
        var addOrig = window.addToCart;
        window.addToCart = function (b) {
            var card = b && b.closest && b.closest('.product-display-card');
            if (card) {
                var k = keyOf(card), q = stock[k];
                if (typeof q === 'number') {
                    if (q <= 0) { notifyMe(card); return; }
                    if (inBag(k) >= q) { toast('Only ' + q + ' left and they are all in your bag already.'); return; }
                }
            }
            return addOrig.apply(this, arguments);
        };
    }
    if (typeof window.changeQty === 'function') {
        var qtyOrig = window.changeQty;
        window.changeQty = function (id, delta) {
            if (delta > 0) {
                var it = (typeof cart !== 'undefined' ? cart : []).find(function (i) { return i.id === id; });
                if (it) { var k = itemKey(it), q = stock[k]; if (typeof q === 'number' && inBag(k) >= q) { toast(q ? 'Only ' + q + ' left in stock.' : 'This product is out of stock.'); return; } }
            }
            return qtyOrig.apply(this, arguments);
        };
    }
    function notifyMe(card) {
        var name = (card.dataset.brand ? card.dataset.brand + ' ' : '') + (card.dataset.name || '');
        var box = modal('Notify me', name + ' is out of stock. Leave your email or phone number and we will let you know when it is back.');
        var u = me(), inp = el('input'); inp.type = 'text'; inp.placeholder = 'Email or phone number'; inp.value = u ? (u.email || '') : ''; inp.autocomplete = 'email';
        var err = el('p', 'ord-err');
        var go = btn('Notify me', async function () {
            if (inp.value.trim().length < 6) { err.textContent = 'Please enter your email or phone number.'; return; }
            go.disabled = true;
            var r = await api('stock', { action: 'notify', key: keyOf(card), contact: inp.value.trim(), product: name });
            go.disabled = false;
            if (r.ok) { box.textContent = ''; box.append(el('h3', '', 'You are on the list'), el('p', 'ord-sub', 'We will contact you when ' + name + ' is back in stock.'), btn('Close', shut, 'ord-btn alt')); }
            else err.textContent = r.error || 'Could not save. Please try again.';
        }, 'ord-btn');
        box.append(inp, err, go, btn('Cancel', shut, 'ord-btn alt'));
    }

    /* admin: set stock and see who is waiting */
    window.NewriaStockScreen = function () { return stockScreen(); };   /* opened from the admin dashboard */
    async function stockScreen() {
        var box = modal('Manage stock', 'Type how many you have. Leave a box empty for products you do not want to track. Orders take stock off automatically and cancelled orders put it back.');
        var search = el('input'); search.type = 'search'; search.placeholder = 'Search products';
        var list = el('div'); box.append(search, list, btn('Close', shut, 'ord-btn alt'));
        list.textContent = 'Loading…';
        var w = await api('stock', { action: 'waitlist' }), wait = (w && w.wait) || {};
        await loadStock();
        var seen = {}, rows = [];
        (typeof searchProducts !== 'undefined' ? searchProducts : []).forEach(function (e) {
            var k = sq(e.brand + e.name); if (seen[k]) return; seen[k] = 1;
            var row = el('div'), r1 = el('div', 'stk-row'), t = el('span'), inp = el('input'), msg = el('small');
            t.append(el('b', '', e.name), el('small', '', e.brand + (sold[k] ? ' · ' + sold[k] + ' sold' : '')));
            inp.type = 'number'; inp.min = '0'; inp.inputMode = 'numeric'; inp.placeholder = ''; inp.value = typeof stock[k] === 'number' ? stock[k] : ''; inp.setAttribute('aria-label', 'Stock for ' + e.name);
            var sv = btn('Save', async function () {
                sv.disabled = true; var r = await api('stock', { action: 'set', key: k, qty: inp.value === '' ? null : Number(inp.value) }); sv.disabled = false;
                if (r.ok) { if (r.qty === null) delete stock[k]; else stock[k] = r.qty; stockAll(); sv.textContent = 'Saved'; setTimeout(function () { sv.textContent = 'Save'; }, 1200); } else toast(r.error || 'Could not save.');
            }, 'ord-btn small');
            r1.append(t, inp, sv); row.append(r1);
            if (window.nwMk && nwMk.list(k).length) row.append(availEditor(k, e.name));
            var wl = wait[k] || [];
            if (wl.length) {
                var wb = el('div', 'stk-wait'); wb.append(el('b', '', wl.length + ' waiting: '));
                wl.forEach(function (x, i) { var a = el('a', '', x.contact); a.href = /@/.test(x.contact) ? 'mailto:' + x.contact : 'tel:' + x.contact.replace(/[^\d+]/g, ''); if (i) wb.append(', '); wb.append(a); });
                wb.append(' ', btn('Clear list', async function () { await api('stock', { action: 'clearwait', key: k }); wb.remove(); }, 'ord-more'));
                row.append(wb);
            }
            row.__t = sq(e.brand + ' ' + e.name); rows.push(row);
        });
        rows.sort(function (a, b) { return (b.querySelector('.stk-wait') ? 1 : 0) - (a.querySelector('.stk-wait') ? 1 : 0); });
        list.textContent = ''; rows.forEach(function (r) { list.append(r); });
        search.oninput = function () { var q = sq(search.value); rows.forEach(function (r) { r.hidden = q && r.__t.indexOf(q) < 0; }); };
    }

    /* admin: mark each size / shade In stock, Pre order or Out of stock. Saved through the stock route:
       1 = in stock, 2 = pre order, 0 = out of stock, nothing saved = as listed on the website. */
    var AV_WORD = { i: 'In stock', p: 'Pre order', o: 'Out of stock' };
    async function saveAvail(key, val) {
        var r = await api('stock', { action: 'set', key: key, qty: val });
        if (!r.ok) return r.error || 'Could not save.';
        var back = await api('stock');
        if (!back.ok || !back.stock) return 'Saved, but it could not be checked. Please reopen this screen.';
        var got = back.stock[key];
        if (val === null ? got !== undefined && got !== null : got === undefined || got === null || Number(got) !== val) return 'The server did not keep this change.';
        stock = back.stock; sold = back.sold || {}; if (window.nwMk) nwMk.apply(stock); stockAll();
        return '';
    }
    function availEditor(k, name) {
        var wrap = el('div', 'av-wrap'), list = el('div', 'av-list'); list.hidden = true;
        var open = btn('Sizes & shades: in / out of stock', function () {
            list.hidden = !list.hidden;
            if (list.hidden) return;
            list.textContent = '';
            var items = nwMk.list(k), many = items.some(function (x) { return x.size !== items[0].size; });
            items.forEach(function (x) {
                var label = [many ? x.size : '', x.shade].filter(Boolean).join(' · ') || 'Whole product';
                var line = el('label', 'av-row'), sel = el('select');
                [['', 'As listed (' + AV_WORD[x.sheet] + ')'], ['1', 'In stock'], ['2', 'Pre order'], ['0', 'Out of stock']].forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; sel.append(op); });
                var was = stock[x.key]; sel.value = was === undefined || was === null ? '' : String(was);
                sel.setAttribute('aria-label', name + ' ' + label);
                sel.onchange = async function () {
                    sel.disabled = true;
                    var err = await saveAvail(x.key, sel.value === '' ? null : Number(sel.value));
                    sel.disabled = false;
                    if (err) { var v = stock[x.key]; sel.value = v === undefined || v === null ? '' : String(v); toast(err); }
                    else toast('Saved: ' + name + (label === 'Whole product' ? '' : ' · ' + label));
                };
                line.append(el('span', '', label), sel); list.append(line);
            });
        }, 'ord-btn small');
        wrap.append(open, list);
        return wrap;
    }

    /* ================= FILTERS & SORTING ================= */
    var SKINS = [['dry', 'Dry'], ['oily', 'Oily'], ['combination', 'Combination'], ['sensitive', 'Sensitive'], ['normal', 'Normal']];
    var PRICES = [['u6', 'Under 6,000', 0, 5999], ['6to12', '6,000 to 12,000', 6000, 12000], ['a12', 'Above 12,000', 12001, 1e9]];
    function skinsOf(card) {
        var t = ''; card.querySelectorAll('.meta-item').forEach(function (m) { if (/skin type/i.test(m.textContent)) t += ' ' + ((m.querySelector('strong') || {}).textContent || ''); });
        t = t.toLowerCase(); if (!t.trim()) return null;
        if (/\ball\b/.test(t)) return ['all'];
        return SKINS.map(function (s) { return s[0]; }).filter(function (s) { return t.indexOf(s) > -1 || (s === 'oily' && /acne/.test(t)); });
    }
    var bars = [];
    function cardsIn(c) { return [].slice.call(c.querySelectorAll(':scope > .product-display-card')); }
    function setup(container) {
        var cards = cardsIn(container);
        if (cards.length < 4 || container.querySelector(':scope > .pf-bar')) return;
        cards.forEach(function (c, i) { c.__ix = i; });
        var st = { sort: 'rec', brand: {}, skin: {}, price: {}, instock: false, open: false };
        var bar = el('div', 'pf-bar'), sel = el('select'), fb = btn('Filter', function () { st.open = !st.open; panel.hidden = !st.open; fb.classList.toggle('on', st.open || active()); }, 'pf-fbtn'), count = el('span', 'pf-count'), panel = el('div', 'pf-panel'), none = el('p', 'pf-none pf-hide', 'No products match these filters.');
        sel.setAttribute('aria-label', 'Sort products');
        [['rec', 'Sort: Recommended'], ['low', 'Price: low to high'], ['high', 'Price: high to low'], ['rated', 'Top rated'], ['best', 'Best sellers'], ['new', 'Newest']].forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; sel.append(op); });
        sel.onchange = function () { st.sort = sel.value; apply(); };
        fb.setAttribute('aria-expanded', 'false'); panel.hidden = true;
        bar.append(sel, fb, count, panel);
        container.insertBefore(bar, cards[0]);
        cards[cards.length - 1].after(none);
        function chips(title, list, map) {
            if (list.length < 2) return;
            var h = el('h5', '', title), w = el('div', 'pf-chips');
            list.forEach(function (x) { var b = btn(x[1], function () { map[x[0]] = !map[x[0]]; b.classList.toggle('on', !!map[x[0]]); apply(); }); w.append(b); });
            panel.append(h, w);
        }
        function build() {
            panel.textContent = '';
            var all = cardsIn(container), brands = {}, skins = {};
            /* the same brand can be written two ways (ROUND LAB / Round Lab): one chip, using the nicer spelling */
            all.forEach(function (c) { var b = c.dataset.brand; if (b) { var k = sq(b); if (!brands[k] || brands[k] === brands[k].toUpperCase()) brands[k] = b; } (skinsOf(c) || []).forEach(function (s) { skins[s] = 1; }); });
            chips('Brand', Object.keys(brands).map(function (k) { return [k, brands[k]]; }).sort(function (a, b) { return a[1].localeCompare(b[1]); }), st.brand);
            chips('Skin type', SKINS.filter(function (s) { return skins[s[0]]; }), st.skin);
            chips('Price (LKR)', PRICES.map(function (p) { return [p[0], p[1]]; }), st.price);
            if (all.some(function (c) { return typeof stock[keyOf(c)] === 'number'; })) {
                var h = el('h5', '', 'Availability'), w = el('div', 'pf-chips'), b = btn('In stock only', function () { st.instock = !st.instock; b.classList.toggle('on', st.instock); apply(); }); b.classList.toggle('on', st.instock); w.append(b); panel.append(h, w);
            }
            panel.append(btn('Clear all filters', function () { st.brand = {}; st.skin = {}; st.price = {}; st.instock = false; build(); apply(); }, 'pf-clear'));
        }
        function active() { return Object.keys(st.brand).some(function (k) { return st.brand[k]; }) || Object.keys(st.skin).some(function (k) { return st.skin[k]; }) || Object.keys(st.price).some(function (k) { return st.price[k]; }) || st.instock; }
        function apply() {
            var all = cardsIn(container), sum = (window.NewriaReviews && NewriaReviews.summary) || {};
            var on = function (m) { return Object.keys(m).filter(function (k) { return m[k]; }); };
            var B = on(st.brand), S = on(st.skin), P = on(st.price), shown = 0;
            all.forEach(function (c) {
                var price = +c.dataset.price || 0, sk = skinsOf(c), ok = true;
                if (B.length && B.indexOf(sq(c.dataset.brand)) < 0) ok = false;
                if (ok && S.length && !(sk && (sk.indexOf('all') > -1 || S.some(function (s) { return sk.indexOf(s) > -1; })))) ok = false;
                if (ok && P.length && !P.some(function (id) { var p = PRICES.find(function (x) { return x[0] === id; }); return price >= p[2] && price <= p[3]; })) ok = false;
                if (ok && st.instock && stock[keyOf(c)] === 0) ok = false;
                c.classList.toggle('pf-hide', !ok); if (ok) shown++;
            });
            var sorted = all.slice().sort(function (a, b) {
                var pa = +a.dataset.price || 0, pb = +b.dataset.price || 0, ka = keyOf(a), kb = keyOf(b);
                if (st.sort === 'low' && pa !== pb) return pa - pb;
                if (st.sort === 'high' && pa !== pb) return pb - pa;
                if (st.sort === 'rated') { var ra = sum[ka] || { a: 0, c: 0 }, rb = sum[kb] || { a: 0, c: 0 }; if (ra.a !== rb.a) return rb.a - ra.a; if (ra.c !== rb.c) return rb.c - ra.c; }
                if (st.sort === 'best' && (sold[ka] || 0) !== (sold[kb] || 0)) return (sold[kb] || 0) - (sold[ka] || 0);
                if (st.sort === 'new') { var na = a.querySelector('.new-badge') ? 0 : 1, nb = b.querySelector('.new-badge') ? 0 : 1; if (na !== nb) return na - nb; }
                return (a.__ix || 0) - (b.__ix || 0);
            });
            var ref = bar; sorted.forEach(function (c) { if (ref.nextSibling !== c) ref.after(c); ref = c; }); ref.after(none);
            none.classList.toggle('pf-hide', shown > 0);
            count.textContent = shown === all.length ? all.length + ' products' : 'Showing ' + shown + ' of ' + all.length;
            fb.textContent = active() ? 'Filter (' + (B.length + S.length + P.length + (st.instock ? 1 : 0)) + ')' : 'Filter';
            fb.classList.toggle('on', st.open || active()); fb.setAttribute('aria-expanded', String(st.open));
        }
        build(); apply();
        bars.push({ container: container, build: build, apply: apply });
    }
    function refreshBars() { bars = bars.filter(function (b) { return b.container.isConnected && b.container.querySelector(':scope > .pf-bar'); }); bars.forEach(function (b) { b.build(); b.apply(); }); }
    function pageCheck() {
        var a = document.querySelector('main.page.active');
        if (a && a.querySelector(':scope > .product-display-card')) setup(a);
    }
    document.querySelectorAll('main.page').forEach(function (p) {
        if (!p.querySelector(':scope > .product-display-card') || !window.MutationObserver) return;
        new MutationObserver(function () { if (p.classList.contains('active')) setup(p); }).observe(p, { attributes: true, attributeFilter: ['class'] });
    });
    pageCheck();
    if (rl && window.MutationObserver) new MutationObserver(function () {
        rl.querySelectorAll('.product-display-card').forEach(stockLine);
        if (!rl.querySelector(':scope > .pf-bar')) setup(rl);
    }).observe(rl, { childList: true });

    /* ================= LOYALTY POINTS ================= */
    var pts = null, ptsAt = 0;
    async function getPoints(force) {
        if (!me()) { pts = null; return null; }
        if (!force && pts && Date.now() - ptsAt < 60000) return pts;
        var r = await api('orders', { action: 'points' });
        if (r.ok) { pts = { points: r.points || 0, log: r.log || [], every: r.every || 100 }; ptsAt = Date.now(); }
        return pts;
    }
    var WHY = { earned: 'Earned on order', used: 'Used on order', returned: 'Returned from cancelled order', reversed: 'Removed (order cancelled)', game: 'Game reward', reorder: 'Never run out reorder', adjust: 'From Newria' };
    async function renderPoints() {
        var page = document.getElementById('account-profile'); if (!page) return;
        var sec = document.getElementById('nwPoints'), u = me();
        if (!u) { if (sec) sec.remove(); return; }
        if (!sec) { sec = el('div', 'pf-card'); sec.id = 'nwPoints'; page.insertBefore(sec, document.getElementById('nwMyOrders') || page.querySelector('.pf-continue')); }
        sec.textContent = '';
        if (u.isAdmin) { var ad = el('div', 'pt-admin'); ad.append(btn('Manage stock', stockScreen, 'ord-btn small')); sec.append(ad); }
        sec.append(el('h3', '', 'My points'));
        var p = await getPoints(true);
        var big = el('div', 'pt-big'); big.append(el('b', '', String(p ? p.points : 0)), el('span', '', 'points'));
        sec.append(big, el('p', 'pt-how', 'Earn 1 point for every LKR 100 you spend. Points are added when your order is delivered and you can use them at checkout.'));
        if (p && p.log.length) {
            var ul = el('ul', 'pt-log');
            p.log.slice(0, 8).forEach(function (x) { var li = el('li'); li.append(el('span', '', x.why === 'adjust' ? (x.d < 0 ? 'Removed by Newria' : 'From Newria') + (x.note ? ': ' + x.note : '') : (WHY[x.why] || x.why) + ' ' + (x.no || '')), el('b', x.d < 0 ? 'minus' : 'plus', x.d > 0 ? '+' + x.d : String(-x.d))); ul.append(li); });
            sec.append(ul);
        }
    }
    var prof = document.getElementById('account-profile');
    if (prof && window.MutationObserver) new MutationObserver(function () { if (prof.classList.contains('active')) renderPoints(); }).observe(prof, { attributes: true, attributeFilter: ['class'] });

    /* checkout: use points */
    function pointsBox(t) {
        var host = document.getElementById('coDiscount'); if (!host) return;
        var b = document.getElementById('coPoints');
        if (!b) { b = el('div', 'co-points'); b.id = 'coPoints'; host.after(b); }
        var earnBase = Math.max(0, t.subtotal - t.discount - t.points), earn = Math.floor(earnBase / 100);
        b.textContent = '';
        if (!me()) { b.append(el('b', '', 'Earn ' + earn + ' points with this order')); b.append(el('small', '', 'Sign in before you order to collect points.')); return; }
        var have = pts ? pts.points : 0;
        b.append(el('b', '', have ? 'You have ' + have + ' points' : 'You have no points yet'));
        b.append(el('small', '', 'You will earn ' + earn + ' points when this order is delivered.'));
        if (!have) return;
        if (t.discount) { b.append(el('small', '', 'Points cannot be used together with a discount code.')); return; }
        var on = !!coState.points;
        var x = btn(on ? 'Remove points' : 'Use ' + Math.min(have, t.subtotal) + ' points', function () {
            coState.points = on ? 0 : have; if (typeof renderCheckoutPayment === 'function') renderCheckoutPayment();
        }, on ? 'on' : '');
        b.append(x);
    }
    if (typeof window.renderCheckoutPayment === 'function') {
        var payOrig = window.renderCheckoutPayment;
        window.renderCheckoutPayment = function () {
            var r = payOrig.apply(this, arguments);
            try {
                if (!me()) coState.points = 0;
                pointsBox(coTotals());
                if (me() && (!pts || Date.now() - ptsAt > 60000)) getPoints().then(function () { if (coState.points && pts) coState.points = Math.min(coState.points, pts.points); pointsBox(coTotals()); var t = coTotals(); var pt = document.getElementById('payTotal'); if (pt) pt.textContent = money(t.total); });
            } catch (e) {}
            return r;
        };
    }

    /* ================= DELIVERY & RETURNS: links ================= */
    var nav = document.querySelector('.policy-links');
    if (nav) { var a = el('a', '', 'Delivery & Returns'); a.href = '#delivery'; a.onclick = function (e) { e.preventDefault(); showPage('delivery-page'); }; nav.insertBefore(a, nav.children[1] || null); }
    var cbox = document.querySelector('#contactSheet .contact-box');
    if (cbox) {
        var di = el('button', 'contact-item track'); di.type = 'button'; di.append(el('small', '', 'Delivery & returns'), el('b', '', 'Times, fees and returns'));
        di.onclick = function () { if (typeof closeContact === 'function') closeContact(); showPage('delivery-page'); };
        cbox.insertBefore(di, cbox.querySelector('.contact-close'));
    }

    window.NewriaShop = { stockScreen: stockScreen, notifyMe: notifyMe };
})();
