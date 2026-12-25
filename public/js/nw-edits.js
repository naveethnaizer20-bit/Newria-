/* Shows the product edits the owner made in the Admin dashboard (window.NEWRIA_SHOP.products from /api/shop.js).
   Loaded straight after the product cards are built, so search, cart and every page read the edited details. */
(function () {
    'use strict';
    var E = (window.NEWRIA_SHOP || {}).products || {};
    var ADDED = (window.NEWRIA_SHOP || {}).added || {}, GONE = (window.NEWRIA_SHOP || {}).removed || [];
    var SOON = 'media/photo-coming-soon.webp';
    var css = document.createElement('style');
    css.textContent = '.nw-how{font-size:13px;line-height:1.6;color:var(--text-gray);margin:0 0 14px;text-align:left}' +
        '.product-display-card:not(.cd-open) .nw-how{display:none}.texture-section[hidden]{display:none!important}';
    document.head.appendChild(css);
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function labelled(p, label, text) { p.textContent = ''; p.append(el('b', '', label), document.createTextNode(' ' + text)); }
    var sq = function (s) { return String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, ''); };
    var PREFIX = { skincare: 'skincare', lipcare: 'lip', haircare: 'hair', bodycare: 'body', supp: 'supp' };
    var ALL = { skincare: 'products-skincare-allproducts', lipcare: 'products-lipcare-all', haircare: 'products-haircare-all', bodycare: 'products-bodycare-all', supp: 'products-supp-all' };
    var CART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>';
    var TYPE = {};   /* product type page -> its name, read from the type tiles */
    Object.keys(PREFIX).forEach(function (c) {
        var pg = document.getElementById(c + '-product-type'); if (!pg) return;
        pg.querySelectorAll('.filter-card').forEach(function (f) {
            var m = /showPage\('([^']+)'\)/.exec(f.getAttribute('onclick') || ''), h = f.querySelector('h4');
            if (m && h && !/all products/i.test(h.textContent)) (TYPE[c] = TYPE[c] || {})[m[1]] = h.textContent.trim();
        });
    });
    /* the brand's page in one category; a new brand gets its own tile and page */
    function brandPage(cat, brand) {
        var list = document.getElementById(cat + '-brand'); if (!list) return null;
        var tiles = list.querySelectorAll('.filter-card'), i, m, h;
        for (i = 0; i < tiles.length; i++) {
            m = /showPage\('([^']+)'\)/.exec(tiles[i].getAttribute('onclick') || ''); h = tiles[i].querySelector('h4');
            if (m && h && sq(h.textContent) === sq(brand)) return document.getElementById(m[1]);
        }
        if (!tiles.length) return null;
        var id = 'brand-' + PREFIX[cat] + '-' + sq(brand), page = el('main', 'page'), tile = tiles[0].cloneNode(true);
        page.id = id; page.append(el('h2', 'page-title', brand));
        list.parentNode.insertBefore(page, list.nextSibling);
        tile.setAttribute('onclick', "showPage('" + id + "')");
        tile.querySelector('h4').textContent = brand;
        tile.classList.remove('has-logo');
        var logo = tile.querySelector('.fc-logo'); if (logo) logo.remove();
        var letters = tile.querySelector('svg text'); if (letters) letters.textContent = brand.slice(0, 2).toUpperCase();
        var count = tile.querySelector('.fc-count'); if (count) count.textContent = '';
        tiles[0].parentNode.appendChild(tile);
        return page;
    }
    /* a product the owner added, in the same layout as the rest of the shop */
    function newCard(id, a) {
        var card = el('div', 'product-display-card nw-xprod');
        card.dataset.id = id; card.dataset.name = a.name; card.dataset.brand = a.brand; card.dataset.price = a.price;
        card.innerHTML = '<div class="product-visuals"><div class="visual-container"><img class="product-photo" style="--r:0.75" width="720" height="960" loading="lazy" decoding="async"></div></div><div class="nw-dots" data-i="0"></div>' +
            '<div class="product-info"><span class="brand-label"></span><h3 class="product-name"></h3><p class="description"></p><p class="ingredients"></p><div class="meta-grid"><div class="meta-item"><span>Type</span><strong></strong></div></div>' +
            '<div class="price-row"><div class="price-tag"></div><button class="add-to-cart-btn" onclick="addToCart(this)">' + CART + 'Add</button></div><hr class="divider"><div class="texture-section"><div class="texture-blob blue"></div><div class="texture-text"><h4>Texture</h4><p></p></div></div></div>';
        var im = card.querySelector('img'); im.alt = a.brand + ' ' + a.name; im.src = 'images/products/' + nwSlug(a.brand + ' ' + a.name) + '-1.webp';
        card.querySelector('.brand-label').textContent = a.brand;
        card.querySelector('.product-name').textContent = a.name;
        card.querySelector('.meta-item strong').textContent = (TYPE[a.cat] || {})[a.type] || '';
        card.querySelector('.price-tag').textContent = Number(a.price).toLocaleString('en-US');
        if (a.vol) { var v = el('div', 'meta-item'); v.append(el('span', '', 'Volume'), el('strong', '', a.vol)); card.querySelector('.meta-grid').append(v); }
        card.querySelector('.texture-section').hidden = true;
        return card;
    }
    Object.keys(ADDED).forEach(function (id) {
        var a = ADDED[id]; if (GONE.indexOf(id) > -1) return;
        var card = newCard(id, a);
        [document.getElementById(ALL[a.cat]), document.getElementById(a.type), brandPage(a.cat, a.brand)].forEach(function (pg, n) {
            if (pg) pg.appendChild(n ? card.cloneNode(true) : card);
        });
    });
    /* removed products leave every page, list and count */
    if (GONE.length) {
        var gone = {}; GONE.forEach(function (id) { gone[id] = 1; });
        var brandIds = {};
        document.querySelectorAll('.product-display-card').forEach(function (c) { if (gone[c.dataset.id]) { brandIds[c.dataset.brand] = 1; c.remove(); } });
        [window.NW_IDS, window.NW_MORE].forEach(function (m) { Object.keys(m || {}).forEach(function (k) { m[k] = m[k].filter(function (id) { return !gone[id]; }); }); });
        /* a brand with nothing left loses its tile */
        var left = function (pid) {
            var pg = document.getElementById(pid);
            return (pg && pg.querySelector('.product-display-card')) || ((window.NW_IDS || {})[pid] || []).length || ((window.NW_MORE || {})[pid] || []).length;
        };
        Object.keys(PREFIX).forEach(function (cat) {
            var list = document.getElementById(cat + '-brand'); if (!list) return;
            list.querySelectorAll('.filter-card').forEach(function (t) {
                var m = /showPage\('([^']+)'\)/.exec(t.getAttribute('onclick') || ''), h = t.querySelector('h4');
                if (m && h && Object.keys(brandIds).some(function (b) { return sq(b) === sq(h.textContent); }) && !left(m[1])) t.remove();
            });
        });
    }
    function photos(card, list) {
        var track = card.querySelector('.product-visuals'), dots = card.querySelector('.nw-dots'); if (!track) return;
        var alt = (card.dataset.brand + ' ' + card.dataset.name).replace(/&amp;/g, '&');
        track.textContent = '';
        (list.length ? list : [SOON]).forEach(function (src, i) {
            var box = el('div', 'visual-container'), im = el('img', 'product-photo');
            im.style.setProperty('--r', '0.75'); im.width = 720; im.height = 960; im.loading = 'lazy'; im.decoding = 'async';
            im.alt = i ? alt + ' photo ' + (i + 1) : alt; im.src = src; box.append(im); track.append(box);
        });
        card.classList.add('nw-swipe');
        track.scrollLeft = 0;
        if (dots) { dots.dataset.n = Math.max(1, list.length); dots.dataset.i = 0; }
    }
    function apply(card, e) {
        var q = function (s) { return card.querySelector(s); };
        if (e.name) {
            card.dataset.name = e.name;
            if (q('.product-name')) q('.product-name').textContent = e.name;
            card.querySelectorAll('img.product-photo').forEach(function (im) { im.alt = card.dataset.brand + ' ' + e.name; });
        }
        if (e.desc && q('.description')) q('.description').textContent = e.desc;
        var ing = q('.ingredients');
        if (e.ing && ing) labelled(ing, 'Key ingredients:', e.ing);
        if (e.how) {
            var how = q('.nw-how');
            if (!how) { how = el('p', 'nw-how'); (q('.common') || ing || q('.description')).insertAdjacentElement('afterend', how); }
            labelled(how, 'How to use:', e.how);
        }
        if (e.skin) card.querySelectorAll('.meta-item').forEach(function (m) {
            var s = m.querySelector('span'), v = m.querySelector('strong');
            if (s && v && /type/i.test(s.textContent)) v.textContent = e.skin;
        });
        if (e.texture && q('.texture-text p')) { q('.texture-text p').textContent = e.texture; q('.texture-section').hidden = false; }
        if (e.photos) photos(card, e.photos);
    }
    function cards(id) { return document.querySelectorAll('.product-display-card[data-id="' + String(id).replace(/["\\]/g, '') + '"]'); }
    function run(map) { Object.keys(map).forEach(function (id) { cards(id).forEach(function (c) { apply(c, map[id]); }); }); }
    run(E);
    window.NewriaEdits = {
        all: function () { return E; },
        types: function () { return TYPE; },
        /* after the owner saves: show the new details without reloading */
        set: function (map) { E = map || {}; run(E); }
    };
    /* a renamed product keeps its sizes (and their prices) */
    window.nwAliasSizes = function (sizes) {
        Object.keys(E).forEach(function (id) {
            var e = E[id]; if (!e.name) return;
            var was = (e.brand + '|' + e.orig).toLowerCase();
            if (sizes[was]) sizes[(e.brand + '|' + e.name).toLowerCase()] = sizes[was];
        });
    };
})();
