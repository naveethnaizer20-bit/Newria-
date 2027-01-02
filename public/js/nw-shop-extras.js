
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
    /* the admin's choice for a whole product (makeup with sizes and shades has its own, see nwMk) */
    var CART_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>';
    function hasShades(card) { return !!(window.NW_MK && NW_MK[card.dataset.id]); }
    function markCard(card) {
        if (hasShades(card)) return;
        var v = stock['avw' + keyOf(card)];
        if (card.dataset.availSheet === undefined) { if (v === undefined) return; card.dataset.availSheet = card.dataset.avail || ''; }
        var a = v === 0 ? 'o' : v === 1 ? 'i' : v === 2 ? 'p' : card.dataset.availSheet;
        card.dataset.avail = a;
        if (NWCard.isLean(card)) return;
        var st = card.querySelector('.mk-status'), row = card.querySelector('.price-row'), b = card.querySelector('.add-to-cart-btn');
        if (a === 'o' || a === 'p') { if (!st && row) { st = el('div'); row.before(st); } if (st) { st.className = 'mk-status mk-' + a; st.textContent = a === 'o' ? 'Out of stock' : 'Pre order'; } }
        else if (st) st.remove();
        if (b) { b.disabled = a === 'o'; b.innerHTML = CART_ICON + (a === 'o' ? 'Out of stock' : a === 'p' ? 'Pre order' : 'Add'); }
    }
    function stockLine(card) {
        var lean = NWCard.isLean(card), old = !lean && card.querySelector('.st-line'); if (old) old.remove();
        markCard(card);
        var q = stock[keyOf(card)];
        if (card.dataset.avail === 'p') { card.classList.remove('st-out'); return; }
        if (card.dataset.avail === 'o') q = 0;   /* marked out of stock: by the admin, on the website or for this shade */
        card.classList.toggle('st-out', q === 0);
        if (typeof q !== 'number' || lean) return;
        var line = el('div', 'st-line ' + (q === 0 ? 'out' : q <= 5 ? 'low' : 'in'));
        line.append(el('span', '', q === 0 ? 'Out of stock' : q <= 5 ? 'Only ' + q + ' left' : 'In stock'));
        if (q === 0) line.append(btn('Notify me', function (e) { e.stopPropagation(); notifyMe(card); }));
        var after = card.querySelector('.rv-line') || card.querySelector('.product-name'); if (after) after.after(line);
    }
    window.NewriaStockLine = stockLine;
    function stockAll() { document.querySelectorAll('.product-display-card').forEach(stockLine); }
    function loadStock() { return api('stock').then(function (r) { if (r && r.stock) { stock = r.stock; sold = r.sold || {}; if (window.NewriaPrices) NewriaPrices.apply(r.prices); if (window.nwMk) nwMk.apply(stock); stockAll(); refreshBars(); } }); }
    NWCard.each(function (c) { if (stockOn) stockLine(c); });
    var stockOn = true;
    stockAll();   /* products listed as out of stock get Notify me straight away */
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
                if (typeof q === 'number' && card.dataset.avail !== 'p') {
                    if (q <= 0) { notifyMe(card); return; }
                    if (inBag(k) >= q) { toast('Only ' + q + ' left and they are all in your cart already.'); return; }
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
                if (it) { var k = itemKey(it), q = stock[k]; if (String(id).indexOf('|pre') < 0 && typeof q === 'number' && inBag(k) >= q) { toast(q ? 'Only ' + q + ' left in stock.' : 'This product is out of stock.'); return; } }
            }
            return qtyOrig.apply(this, arguments);
        };
    }
    /* checked again just before an order is sent: something in the cart may have been marked out of stock since */
    window.NewriaUnavailable = async function (items) {
        await loadStock();
        var hit = (items || []).find(function (i) {
            var parts = String(i.id).split('|'), card = document.querySelector('.product-display-card[data-id="' + parts[0].replace(/"/g, '') + '"]');
            if (!card) return false;
            var k = keyOf(card);
            if (!hasShades(card)) { var m = stock['avw' + k]; return m === 0 || (m !== 2 && stock[k] === 0); }
            var list = (window.nwMk ? nwMk.list(k) : []).filter(function (x) { return !x.shade || parts.indexOf(x.shade.replace(/[^a-z0-9]/gi, '')) > 0; });
            var sized = list.filter(function (x) { return parts.indexOf(x.size) > 0; });
            if (sized.length) list = sized;
            return stock[k] === 0 || (list.length > 0 && list.every(function (x) { return x.now === 'o'; }));
        });
        return hit ? hit.name : '';
    };
    /* the admin's key for the size / shade on the card, when only that one is out of stock */
    function shadeKey(card) {
        if (!hasShades(card) || !window.nwMk || card.dataset.avail !== 'o') return '';
        var list = nwMk.list(keyOf(card)).filter(function (x) { return x.shade === (card.dataset.shade || ''); });
        var x = list.filter(function (y) { return y.size === card.dataset.vol; })[0] || list[0];
        return x && x.now === 'o' ? x.key : '';
    }
    /* does the website itself list this product as out of stock? */
    function listedOut(k) {
        return [].some.call(document.querySelectorAll('.product-display-card'), function (c) { return keyOf(c) === k && (c.dataset.availSheet !== undefined ? c.dataset.availSheet : c.dataset.avail) === 'o'; });
    }
    function toldText(r) { return r && r.emailed ? ' · ' + r.emailed + (r.emailed === 1 ? ' customer emailed' : ' customers emailed') : ''; }
    function notifyMe(card) {
        var name = (card.dataset.brand ? card.dataset.brand + ' ' : '') + (card.dataset.name || '');
        var box = modal('Notify me', name + ' is out of stock. Leave your email and we will email you when it is back. With a phone number we will contact you.');
        var option = shadeKey(card);
        var u = me(), inp = el('input'); inp.type = 'text'; inp.placeholder = 'Email or phone number'; inp.value = u ? (u.email || '') : ''; inp.autocomplete = 'email';
        var err = el('p', 'ord-err');
        var go = btn('Notify me', async function () {
            if (inp.value.trim().length < 6) { err.textContent = 'Please enter your email or phone number.'; return; }
            go.disabled = true;
            var r = await api('stock', { action: 'notify', key: keyOf(card), contact: inp.value.trim(), product: name + (option && card.dataset.shade ? ' · ' + card.dataset.shade : ''), option: option });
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
        var cat = NewriaCats.select(function () { filter(); }), count = el('p', 'ord-sub'), more = btn('Show more products', function () { shown += 40; draw(); }, 'ord-btn alt');
        var list = el('div'); box.append(search, cat, count, list, more, btn('Close', shut, 'ord-btn alt'));
        var found = [], shown = 40, filter = function () {}, draw = function () {};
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
                sv.disabled = true; var r = await api('stock', { action: 'set', key: k, qty: inp.value === '' ? null : Number(inp.value), listed: listedOut(k) }); sv.disabled = false; if (r.ok && r.emailed) toast('Saved' + toldText(r));
                if (r.ok) { if (r.qty === null) delete stock[k]; else stock[k] = r.qty; stockAll(); sv.textContent = 'Saved'; setTimeout(function () { sv.textContent = 'Save'; }, 1200); } else toast(r.error || 'Could not save.');
            }, 'ord-btn small');
            r1.append(t, inp, sv); row.append(r1);
            if (window.nwMk && nwMk.list(k).length) row.append(availEditor(k, e.name));
            else {
                var pick = el('select');
                [['', 'As listed on the website'], ['1', 'In stock'], ['2', 'Pre order'], ['0', 'Out of stock']].forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; pick.append(op); });
                var cur = stock['avw' + k]; pick.value = cur === undefined || cur === null ? '' : String(cur); pick.setAttribute('aria-label', 'Availability of ' + e.name);
                pick.onchange = async function () {
                    pick.disabled = true; var err = await saveAvail('avw' + k, pick.value === '' ? null : Number(pick.value), { listed: listedOut(k) }); pick.disabled = false;
                    if (err) { var w2 = stock['avw' + k]; pick.value = w2 === undefined || w2 === null ? '' : String(w2); toast(err); } else toast('Saved: ' + e.name);
                };
                var av = el('label', 'av-row'); av.append(el('span', '', 'Availability'), pick); row.append(av);
            }
            var wl = wait[k] || [];
            if (wl.length) {
                var wb = el('div', 'stk-wait'); wb.append(el('b', '', wl.length + ' waiting: '));
                wl.forEach(function (x, i) { var a = el('a', '', x.contact); a.href = /@/.test(x.contact) ? 'mailto:' + x.contact : 'tel:' + x.contact.replace(/[^\d+]/g, ''); if (i) wb.append(', '); wb.append(a); });
                wb.append(' ', btn('Clear list', async function () { await api('stock', { action: 'clearwait', key: k }); wb.remove(); }, 'ord-more'));
                row.append(wb);
            }
            row.__t = sq(e.brand + ' ' + e.name); row.__c = NewriaCats.of(e.brand, e.name); rows.push(row);
        });
        rows.sort(function (a, b) { return (b.querySelector('.stk-wait') ? 1 : 0) - (a.querySelector('.stk-wait') ? 1 : 0); });
        draw = function () {
            list.textContent = ''; found.slice(0, shown).forEach(function (r) { list.append(r); });
            more.style.display = found.length > shown ? '' : 'none';
            count.textContent = found.length > shown ? 'Showing ' + shown + ' of ' + found.length + ' products' : found.length + (found.length === 1 ? ' product' : ' products');
        };
        filter = function () { var q = sq(search.value); shown = 40; found = rows.filter(function (r) { return (!q || r.__t.indexOf(q) > -1) && (!cat.value || r.__c === cat.value); }); draw(); };
        search.oninput = filter; filter();
    }

    /* admin: mark each size / shade In stock, Pre order or Out of stock. Saved through the stock route:
       1 = in stock, 2 = pre order, 0 = out of stock, nothing saved = as listed on the website. */
    var AV_WORD = { i: 'In stock', p: 'Pre order', o: 'Out of stock' };
    async function saveAvail(key, val, extra) {
        var r = await api('stock', Object.assign({ action: 'set', key: key, qty: val }, extra || {}));
        if (r.ok && r.emailed) setTimeout(function () { toast('Saved' + toldText(r)); }, 1500);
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
                    var err = await saveAvail(x.key, sel.value === '' ? null : Number(sel.value), { of: k, listed: x.sheet === 'o' });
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
        var t = ''; if (NWCard.isLean(card)) t = ' ' + NWCard.text(card, 'skin'); else card.querySelectorAll('.meta-item').forEach(function (m) { if (/skin type/i.test(m.textContent)) t += ' ' + ((m.querySelector('strong') || {}).textContent || ''); });
        t = t.toLowerCase(); if (!t.trim()) return null;
        if (/\ball\b/.test(t)) return ['all'];
        return SKINS.map(function (s) { return s[0]; }).filter(function (s) { return t.indexOf(s) > -1 || (s === 'oily' && /acne/.test(t)); });
    }
    var bars = [];
    /* Keep long lists steady while scrolling. Off-screen cards are skipped by the browser to save work, so each one must
       reserve its real height, or the page grows as you scroll. Short lists are simply drawn in full. */
    var cvCss = document.createElement('style');
    cvCss.textContent = 'main.page.nw-full > .product-display-card{content-visibility:visible!important}' +
        'main.page > .product-display-card:not(.cd-open){contain-intrinsic-size:auto var(--cvh,420px)!important}';
    document.head.appendChild(cvCss);
    function steady(c) {
        if (c.tagName !== 'MAIN' || !c.classList.contains('active')) return;
        var cards = [].filter.call(c.children, function (x) { return x.classList.contains('product-display-card'); }), all = cards.length + (c.__far || 0) + waiting(c);
        if (c.classList.contains('nw-full') !== (all <= 60)) c.classList.toggle('nw-full', all <= 60);
        if (all <= 60 || c.__cv === innerWidth) return;   /* measured once for each screen width, not on every visit */
        var one = cards.find(function (x) { return !x.classList.contains('cd-open') && !x.classList.contains('pf-hide'); });
        if (!one) return;
        one.style.contentVisibility = 'visible';
        var want = one.getBoundingClientRect().height;
        one.style.contentVisibility = '';
        if (!(want > 100)) return;
        c.__cv = innerWidth;
        /* reserve that height, then check a card far down the list that is not drawn yet and correct any difference */
        var far = cards[cards.length - 1], guess = Math.round(want);
        c.style.setProperty('--cvh', guess + 'px');
        var off = want - far.getBoundingClientRect().height;
        if (Math.abs(off) > 1) c.style.setProperty('--cvh', Math.round(guess + off) + 'px');
    }
    var cvTimer = 0, cvWidth = innerWidth;
    addEventListener('resize', function () {
        if (innerWidth === cvWidth) return;
        cvWidth = innerWidth; clearTimeout(cvTimer);
        cvTimer = setTimeout(function () { var a = document.querySelector('main.page.active'); if (a && a.querySelector(':scope > .pf-bar')) steady(a); }, 200);
    });
    function waiting(c) { return window.NWLists ? NWLists.waiting(c) : 0; }   /* products of a long list that are still joining */
    function whole(c) { if (window.NWLists) NWLists.finish(c); }
    function cardsIn(c) { return NWCard.all(c); }
    function setup(container) {
        var cards = cardsIn(container);
        if (!cards.length || container.querySelector(':scope > .pf-bar')) return;
        cards.forEach(function (c, i) { c.__ix = i; });
        var st = { sort: 'rec', brand: {}, skin: {}, price: {}, instock: false, open: false };
        var bar = el('div', 'pf-bar'), sel = el('select'), fb = btn('Filter', function () { whole(container); if (stale) build(); st.open = !st.open; panel.hidden = !st.open; fb.classList.toggle('on', st.open || active()); }, 'pf-fbtn'), count = el('span', 'pf-count'), panel = el('div', 'pf-panel'), none = el('p', 'pf-none pf-hide', 'No products match these filters.');
        var SORTS = [['rec', 'Sort: Recommended'], ['low', 'Price: low to high'], ['high', 'Price: high to low'], ['rated', 'Top rated'], ['best', 'Best sellers'], ['new', 'Newest']];
        SORTS.forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; sel.append(op); });
        /* what the customer sees: a menu in the layout of the Haircare drop down. The select only keeps the choice. */
        var label = el('span', '', SORTS[0][1]), sb = btn('', function () { menuOpen(menu.hidden); }, 'pf-sort'), menu = el('div', 'pf-menu'), subs = el('div', 'pf-msubs');
        sb.append(label); sb.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>');
        sb.setAttribute('aria-haspopup', 'true'); sb.setAttribute('aria-expanded', 'false'); menu.hidden = true;
        function away(e) { if (e.type === 'keydown' ? e.key === 'Escape' : !menu.contains(e.target) && !sb.contains(e.target)) menuOpen(false); }
        function menuOpen(v) {
            menu.hidden = !v; document.body.classList.toggle('pf-mopen', v); sb.setAttribute('aria-expanded', String(v));
            if (v) menu.style.top = sb.offsetTop + sb.offsetHeight + 8 + 'px';   /* right under the button, also when Filter is open */
            ['click', 'keydown'].forEach(function (t) { document[v ? 'addEventListener' : 'removeEventListener'](t, away, true); });
        }
        SORTS.forEach(function (o, i) {
            var b = btn(o[1], function () {
                menuOpen(false); sel.value = o[0]; label.textContent = o[1];
                menu.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
                sel.onchange(); sb.focus({ preventScroll: true });
            }, i ? '' : 'pf-mhead on');
            b.setAttribute('aria-pressed', String(!i)); (i ? subs : menu).append(b);
        });
        menu.append(subs);
        sel.onchange = function () { whole(container); st.sort = sel.value; apply(); };
        fb.setAttribute('aria-expanded', 'false'); panel.hidden = true;
        bar.append(sb, fb, count, panel, menu);
        container.insertBefore(bar, cards[0]);
        (container.__end && container.__end.parentNode === container ? container.__end : cards.filter(function (c) { return c.parentNode === container; }).pop() || bar).after(none);
        function chips(title, list, map) {
            if (list.length < 2) return;
            var h = el('h5', '', title), w = el('div', 'pf-chips');
            list.forEach(function (x) { var b = btn(x[1], function () { map[x[0]] = !map[x[0]]; b.classList.toggle('on', !!map[x[0]]); apply(); }); w.append(b); });
            panel.append(h, w);
        }
        var stale = false;
        function build() {
            stale = false; panel.textContent = '';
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
            /* a new sort or filter starts at the top of the list again */
            var sig = JSON.stringify([st.sort, B, S, P, st.instock]), fresh = st.sig !== undefined && st.sig !== sig; st.sig = sig;
            var ref = NWCard.order(container, sorted, bar, fresh); if (ref.nextElementSibling !== none) ref.after(none);
            requestAnimationFrame(NWCard.near);
            none.classList.toggle('pf-hide', shown > 0);
            var num = all.length + waiting(container); if (shown === all.length) shown = num;
            count.textContent = shown === num ? num + (num === 1 ? ' product' : ' products') : 'Showing ' + shown + ' of ' + num;
            fb.textContent = active() ? 'Filter (' + (B.length + S.length + P.length + (st.instock ? 1 : 0)) + ')' : 'Filter';
            fb.classList.toggle('on', st.open || active()); fb.setAttribute('aria-expanded', String(st.open));
        }
        build(); apply(); steady(container);
        /* the last products of a long list have joined: the Filter choices are renewed when the panel is opened, not while scrolling */
        container.addEventListener('nw:all', function () {
            if (!st.open && !active() && (!st.sort || st.sort === sel.options[0].value)) { stale = true; setTimeout(function () { steady(container); }, 600); }
            else { build(); apply(); steady(container); }
        });
        bars.push({ container: container, build: build, apply: apply });
    }
    function refreshBars() { bars = bars.filter(function (b) { return b.container.isConnected && b.container.querySelector(':scope > .pf-bar'); }); bars.forEach(function (b) { b.build(); b.apply(); }); }
    function pageCheck() {
        var a = document.querySelector('main.page.active');
        if (a && a.querySelector(':scope > .product-display-card')) setup(a);
    }
    /* every listing page gets the sort / filter / count bar, including the ones whose cards are added only when first opened */
    document.querySelectorAll('main.page').forEach(function (p) {
        if (!window.MutationObserver || p.id === 'search-results-page') return;
        if (!/^products-|^brand-|^cat-/.test(p.id) && !p.querySelector(':scope > .product-display-card')) return;
        new MutationObserver(function () { if (p.classList.contains('active')) { setup(p); if (p.querySelector(':scope > .pf-bar')) steady(p); } }).observe(p, { attributes: true, attributeFilter: ['class'] });
    });
    pageCheck();
    if (rl && window.MutationObserver) new MutationObserver(function () {
        rl.querySelectorAll('.product-display-card:not(.nw-lz)').forEach(stockLine);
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
        var max = Math.min(have, t.subtotal, CHECKOUT_CONFIG.maxPointsPerOrder);
        var chosen = stepFor(coState.points || 0, max);
        if ((coState.points || 0) !== chosen) { coState.points = chosen; setTimeout(function () { if (typeof renderCheckoutPayment === 'function') renderCheckoutPayment(); }, 0); }
        b.append(pointsPicker(chosen, max, function (n) { coState.points = n; if (typeof renderCheckoutPayment === 'function') renderCheckoutPayment(); }),
            el('small', '', 'You can use up to ' + CHECKOUT_CONFIG.maxPointsPerOrder + ' points on each order.'));
    }
    /* a drop down: Select (no points), 50, 100, 150 or 200. Amounts over the balance or the order cannot be chosen. */
    var POINT_STEPS = [50, 100, 150, 200];
    function stepFor(value, max) { return POINT_STEPS.filter(function (n) { return n <= value && n <= max; }).pop() || 0; }
    function pointsPicker(value, max, done) {
        var w = el('label', 'pt-pick'), sel = el('select');
        [0].concat(POINT_STEPS).forEach(function (n) { var op = el('option', '', n ? n + ' points' : 'Select'); op.value = String(n); op.disabled = n > max; sel.append(op); });
        sel.value = String(stepFor(value, max)); sel.setAttribute('aria-label', 'Points to use on this order');
        sel.onchange = function () { done(Number(sel.value) || 0); };
        w.append(el('span', '', 'Points to use'), sel);
        if (max < POINT_STEPS[0]) w.append(el('small', '', 'You need at least ' + POINT_STEPS[0] + ' points to use them.'));
        return w;
    }
    window.NewriaPointsPicker = pointsPicker;
    /* after an order: forget the old balance so the new, reduced one is shown */
    window.NewriaPointsChanged = function () { pts = null; ptsAt = 0; if (window.NewriaBadgesCheck) window.NewriaBadgesCheck(); };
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

/* "See stock and buy" on the Google pages links to /?p=<product id>: open that product. */
window.addEventListener('load', function () {
    var id = new URLSearchParams(location.search).get('p');
    if (!id) return;
    setTimeout(function () {
        var card = Array.prototype.find.call(document.querySelectorAll('.product-display-card'), function (c) { return c.dataset.id === id; });
        if (!card || typeof searchProducts === 'undefined') return;
        var idx = searchProducts.findIndex(function (e) { return e.card.dataset.id === id; });
        if (idx < 0) idx = searchProducts.findIndex(function (e) { return e.card.dataset.name === card.dataset.name && e.card.dataset.brand === card.dataset.brand; });
        if (idx < 0) return;
        try { history.replaceState(history.state, '', location.pathname); } catch (e) {}
        openProductResult(idx);
    }, 300);
});
