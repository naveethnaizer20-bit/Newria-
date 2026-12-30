/* Prices the owner sets in the Admin dashboard. They replace the listed price on the shop page; the server charges the same (stock.js, orders.js).
   A price is kept per cart line: "product", "product|size", "product|shade" or "product|size|shade". */
(function () {
    'use strict';
    var P = {}, has = function (k) { return Object.prototype.hasOwnProperty.call(P, k); };
    var sq = function (s) { return String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, ''); };
    var keyFor = function (id, vol, shade) { return (vol ? id + '|' + vol : id) + (shade ? '|' + String(shade).replace(/[^a-z0-9]/gi, '') : ''); };
    var mk = window.NW_MK || {};
    Object.keys(mk).forEach(function (id) { mk[id].forEach(function (o) { o[1].forEach(function (x) { x[6] = x[3]; }); }); });
    var mkVol = function (opts, o, x) { return x[5] || ((opts.length > 1 || /\d ?(ml|g)\b/.test(o[0])) ? o[0] : ''); };
    var listedSize = window.sizePrice;   /* the price the website lists for a size button */
    var sizeOpt = function (card) { try { return SIZE_OPTIONS[(card.dataset.brand + '|' + card.dataset.name).replace(/&amp;/g, '&').toLowerCase()]; } catch (e) { return null; } };
    window.sizePrice = function (card, opt, base, vol) {
        var k = keyFor(card.dataset.id, vol, card.dataset.shade);
        return has(k) ? P[k] : listedSize(card, opt, base, vol);
    };
    var cardsFor = function (id) { return document.querySelectorAll('.product-display-card[data-id="' + String(id).replace(/["\\]/g, '') + '"]'); };
    /* every size / shade of a product: { key, label, listed, now } */
    function options(card) {
        var id = card.dataset.id, out = [];
        var add = function (vol, shade, label, listed) { var k = keyFor(id, vol, shade); if (!out.some(function (o) { return o.key === k; })) out.push({ key: k, label: label, listed: listed, now: has(k) ? P[k] : listed }); };
        if (mk[id]) mk[id].forEach(function (o) { o[1].forEach(function (x) { add(mkVol(mk[id], o, x), x[0], [o[0], x[0]].filter(Boolean).join(' · '), x[6]); }); });
        else if (card.dataset.baseVol) {
            var vols = [].map.call(card.querySelectorAll('.size-chip'), function (c) { return c.dataset.vol; });
            (vols.length ? vols : [card.dataset.baseVol]).forEach(function (v) { add(v, card.dataset.shade, v, listedSize(card, sizeOpt(card), card.dataset.baseVol, v)); });
        } else {
            var listed = +(card.dataset.nwListed || card.dataset.price);
            add('', card.dataset.shade, 'Price', listed);
        }
        return out;
    }
    function paint(card) {
        var id = card.dataset.id, price;
        if (mk[id]) {
            var o = mk[id][+card.dataset.mkOpt || 0], x = o && o[1].filter(function (y) { return y[0] === (card.dataset.shade || ''); })[0];
            if (!x) return;
            price = x[3];
        } else if (card.dataset.baseVol) price = window.sizePrice(card, sizeOpt(card), card.dataset.baseVol, card.dataset.vol);
        else {
            if (!card.dataset.nwListed) card.dataset.nwListed = card.dataset.price;
            var k = keyFor(id, '', card.dataset.shade); price = has(k) ? P[k] : +card.dataset.nwListed;
        }
        if (!price) return;
        card.dataset.price = price;
        if (NWCard.isLean(card)) return;
        var tag = card.querySelector('.price-tag'); if (tag) tag.textContent = Number(price).toLocaleString('en-US');
    }
    /* today's price of one line in the bag, or 0 */
    function current(lineId) {
        var key = String(lineId).replace(/\|pre$/, ''), card = cardsFor(key.split('|')[0])[0];
        if (!card) return 0;
        var hit = options(card).filter(function (o) { return o.key === key; })[0];
        return hit ? hit.now : 0;
    }
    function apply(map) {
        map = map && typeof map === 'object' ? map : {};
        if (JSON.stringify(map) === JSON.stringify(P)) return;
        var before = Object.keys(P);
        P = map;
        Object.keys(mk).forEach(function (id) { mk[id].forEach(function (o) { o[1].forEach(function (x) { var k = keyFor(id, mkVol(mk[id], o, x), x[0]); x[3] = has(k) ? P[k] : x[6]; }); }); });
        var ids = {}; before.concat(Object.keys(P)).forEach(function (k) { ids[k.split('|')[0]] = 1; });
        Object.keys(ids).forEach(function (id) { [].forEach.call(cardsFor(id), paint); });
        syncBag();
    }
    /* a bag saved earlier takes today's prices */
    function syncBag() {
        try {
            var changed = false;
            cart.forEach(function (i) { var p = current(i.id); if (p && p !== i.price) { i.price = p; changed = true; } });
            if (changed) { updateCartBadge(); renderCart(); }
        } catch (e) {}
    }
    NWCard.each(function (card) { if (NWCard.ready) paint(card); });   /* a card built later shows today's price */
    NWCard.ready = true;
    window.NewriaPrices = { apply: apply, current: current, options: options };
    syncBag();

    /* ---------- owner: the price screen, opened from the admin dashboard ---------- */
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function btn(t, fn, c) { var b = el('button', c || '', t); b.type = 'button'; b.onclick = fn; return b; }
    var ov = null;
    function shut() { if (ov) { ov.remove(); ov = null; document.documentElement.style.overflow = ''; } }
    window.NewriaPriceScreen = async function () {
        shut(); ov = el('div'); ov.id = 'nwOrd';
        var box = el('div'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Product prices');
        box.append(el('h3', '', 'Product prices'), el('p', 'ord-sub', 'Search for a product, type the new price in rupees and press Save. Leave a box empty to go back to the listed price.'));
        ov.append(box); ov.addEventListener('click', function (e) { if (e.target === ov) shut(); });
        ['touchstart', 'keydown'].forEach(function (t) { ov.addEventListener(t, function (e) { e.stopPropagation(); if (e.key === 'Escape') shut(); }, { passive: true }); });
        document.body.append(ov); document.documentElement.style.overflow = 'hidden';
        var search = el('input'); search.type = 'search'; search.placeholder = 'Search by product or brand';
        var only = el('label'), chk = el('input'); chk.type = 'checkbox'; only.style.cssText = 'display:flex;gap:8px;align-items:center;justify-content:center;margin:8px 0;font-size:14px'; chk.style.cssText = 'width:18px;height:18px;flex:none;margin:0'; only.append(chk, el('span', '', 'Only show prices I changed'));
        var note = el('p', 'ord-sub'), list = el('div'), shown = 20;
        var cat = NewriaCats.select(function () { shown = 20; draw(); }), more = btn('Show more products', function () { shown += 30; draw(true); }, 'ord-btn alt');
        more.style.display = 'none';
        box.append(search, cat, only, note, list, more, btn('Close', shut, 'ord-btn alt'));
        list.textContent = 'Loading…';
        var r = await acctApi('stock');
        if (!r || !r.ok || !r.prices) { list.textContent = 'Could not load the prices. Please check that the new stock.js is on the server.'; return; }
        apply(r.prices);
        /* one row per product: the same product listed twice is changed together */
        var groups = new Map();
        document.querySelectorAll('.page .product-display-card').forEach(function (c) {
            if (c.closest('#search-results-page')) return;
            var k = sq(c.dataset.brand + c.dataset.name), g = groups.get(k);
            if (!g) groups.set(k, g = { name: c.dataset.name, brand: c.dataset.brand, cards: new Map(), t: sq(c.dataset.brand + ' ' + c.dataset.name) });
            if (!g.cards.has(c.dataset.id)) g.cards.set(c.dataset.id, c);
        });
        var all = Array.from(groups.values());
        function lines(g) {
            var m = new Map();
            g.cards.forEach(function (c) { options(c).forEach(function (o) { var l = m.get(o.label); if (!l) m.set(o.label, l = { label: o.label, listed: o.listed, now: o.now, keys: [], set: false }); l.keys.push(o.key); if (has(o.key)) { l.set = true; l.now = P[o.key]; } }); });
            return Array.from(m.values());
        }
        async function save(changes, msg) {
            msg.textContent = 'Saving…';
            var res = await acctApi('stock', { action: 'price', changes: changes });
            if (!res || !res.ok) { msg.textContent = (res && res.error) || 'Could not save.'; return false; }
            apply(res.prices); msg.textContent = 'Saved ✓'; return true;
        }
        function read(inp, msg) {
            if (inp.value.trim() === '') return null;
            var n = Number(inp.value);
            if (!(n >= 1 && n <= 10000000 && Math.round(n) === n)) { msg.textContent = 'Type a whole number of rupees.'; return undefined; }
            return n;
        }
        function row(g) {
            var wrap = el('div', 'av-wrap'), ls = lines(g);
            wrap.append(el('b', '', g.name), el('small', '', ' ' + g.brand));
            var fields = [];
            var line = function (label, inp, sv, msg) { var r1 = el('div', 'stk-row'), t = el('span'); t.append(el('b', '', label)); if (msg) t.append(msg); r1.append(t, inp, sv); wrap.append(r1); };
            var field = function (value, label) { var i = el('input'); i.type = 'number'; i.min = '1'; i.step = '1'; i.inputMode = 'numeric'; i.value = value; i.setAttribute('aria-label', label + ' price for ' + g.name); return i; };
            ls.forEach(function (l) {
                var inp = field(l.set ? l.now : '', l.label), msg = el('small');
                inp.placeholder = l.listed;
                var hint = function () { msg.textContent = 'Now LKR ' + Number(l.set ? l.now : l.listed).toLocaleString('en-US') + (l.set ? ' (listed ' + Number(l.listed).toLocaleString('en-US') + ')' : ''); };
                hint();
                var sv = btn('Save', async function () {
                    var n = read(inp, msg); if (n === undefined) return;
                    var ch = {}; l.keys.forEach(function (k) { ch[k] = n; });
                    sv.disabled = true; var ok = await save(ch, msg); sv.disabled = false;
                    if (ok) { l.set = n !== null; l.now = n === null ? l.listed : n; setTimeout(hint, 1200); }
                }, 'ord-btn small');
                line(l.label, inp, sv, msg); fields.push(l);
            });
            if (ls.length > 2) {
                var inp = field('', 'All'), msg = el('small', '', 'Sets every size and shade'), sv = btn('Set all', async function () {
                    var n = read(inp, msg); if (n === undefined) return;
                    var ch = {}; fields.forEach(function (l) { l.keys.forEach(function (k) { ch[k] = n; }); });
                    sv.disabled = true; var ok = await save(ch, msg); sv.disabled = false;
                    if (ok) wrap.replaceWith(row(g));
                }, 'ord-btn small');
                line('All options', inp, sv, msg);
            }
            return wrap;
        }
        function draw(append) {
            var q = sq(search.value), found = all.filter(function (g) { return (!q || g.t.indexOf(q) > -1) && (!cat.value || NewriaCats.of(g.brand, g.name) === cat.value) && (!chk.checked || Array.from(g.cards.values()).some(function (c) { return options(c).some(function (o) { return has(o.key); }); })); });
            var from = append === true ? list.children.length : 0; if (!from) list.textContent = '';
            found.slice(from, shown).forEach(function (g) { list.append(row(g)); });
            more.style.display = found.length > shown ? '' : 'none';
            note.textContent = found.length > shown ? 'Showing ' + shown + ' of ' + found.length + ' products' : found.length + (found.length === 1 ? ' product' : ' products');
        }
        search.oninput = chk.onchange = function () { shown = 20; draw(); }; draw();
    };
})();
