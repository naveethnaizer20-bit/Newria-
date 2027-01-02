/* Newria website extras, all controlled in Admin > Website extras (server: extras.js):
   home page rows (Best Sellers, New Arrivals, Offers, Routine Kits), offer prices on product cards and in the cart,
   routine kits, expiry dates in product details, the free delivery bar and delivery charge in the cart,
   the email sign up box above the footer and gift options at checkout.
   Every price here is checked again by the server when an order is placed (orders.js). */
(function () {
    'use strict';
    var S = window.NEWRIA_SHOP || {}, X = S.extras || {};
    var HOME = X.home || { best: true, newArr: true, offers: true, kits: true };
    var NORMS = {}, norm = function (s) { s = String(s || ''); var k = ' ' + s; return k in NORMS ? NORMS[k] : (NORMS[k] = s.toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, '')); };   /* each name is worked out once */
    /* one product can be on the page more than once with different ids, so offers and expiry dates follow brand + name */
    var keyOf = function (brand, name) { return norm(brand) + '|' + norm(String(name || '').split(' · ')[0]); };
    var OFFER_IDS = (X.offers || []).map(function (o) { return o.id; }), OFFERS = {}; (X.offers || []).forEach(function (o) { if (o.key) OFFERS[o.key] = o; }); var HAS_OFFERS = Object.keys(OFFERS).length > 0;
    var offerOf = function (card) { return card && card.dataset && HAS_OFFERS ? OFFERS[keyOf(card.dataset.brand, card.dataset.name)] : null; };
    var KITS = X.kits || [], GIFT = X.gift || { on: true, wrap: 0, hide: true, note: true };
    var EXP = X.expiry || { def: '', per: {} }, SIGNUP = X.signup || { on: true };
    var money = function (n) { return 'LKR ' + Number(n).toLocaleString('en-US'); };
    var sale = function (p, pct) { return Math.round(p * (100 - pct) / 1000) * 10; };   /* same sum as extras.js */
    var esc = function (t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function cardOf(id) { return document.querySelector('.product-display-card[data-id="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]'); }
    function listPrice(card) { return parseInt(card.dataset.basePrice || card.dataset.price, 10) || 0; }
    function photo(card) { var i = card && card.querySelector('img.product-photo'); return i ? (i.getAttribute('src') || '') : ''; }
    function hasCart() { try { return Array.isArray(cart); } catch (e) { return false; } }
    function refreshBag() { try { updateCartBadge(); renderCart(); } catch (e) { } }

    /* ---------- offers on product cards ---------- */
    function showOffer(card) {
        var o = offerOf(card); if (!o) return;
        var tag = card.querySelector('.price-tag'); if (!tag) return;
        var list = parseInt(card.dataset.price, 10); if (!list) return;
        var now = sale(list, o.pct).toLocaleString('en-US');
        if (tag.textContent !== now) tag.textContent = now;
        var was = card.querySelector('.nw-was');
        if (!was) { was = el('s', 'nw-was'); tag.after(was); }
        was.textContent = money(list);
        if (!card.querySelector('.nw-off-tag')) { var b = el('span', 'nw-off-tag', 'Save ' + o.pct + '%'); var v = card.querySelector('.product-visuals') || card; v.prepend(b); }
        card.classList.add('nw-off');
    }
    function offerCards(root) {
        if (!Object.keys(OFFERS).length) return;
        (root || document).querySelectorAll('.product-display-card[data-id]').forEach(function (c) { if (offerOf(c) && !NWCard.isLean(c)) showOffer(c); });
    }
    /* sizes and shades change the price: show the offer price again straight after */
    document.addEventListener('click', function (e) {
        var c = e.target.closest && e.target.closest('.product-display-card');
        if (c && offerOf(c)) requestAnimationFrame(function () { showOffer(c); });
    }, true);

    /* ---------- the cart: offer prices and kits ---------- */
    function kitById(id) { for (var i = 0; i < KITS.length; i++) if (KITS[i].id === id) return KITS[i]; return null; }
    function kitPrices(k) {
        var full = 0, now = 0, ok = true;
        k.ids.forEach(function (id) { var c = cardOf(id), p = c ? listPrice(c) : 0; if (!p) ok = false; full += p; now += sale(p, k.pct); });
        return ok ? { full: full, now: now } : null;
    }
    function reprice() {
        if (!hasCart()) return;
        var before = JSON.stringify(cart);
        cart = cart.filter(function (line) {
            if (!line || typeof line !== 'object') return false;   /* a damaged saved cart line */
            if (typeof line.id !== 'string') line.id = String(line.id == null ? (line.brand || '') + (line.name || '') : line.id);
            if (/^kit-/.test(line.id)) {
                var k = kitById(line.id.slice(4)), p = k && kitPrices(k);
                if (!p) return false;   /* the kit is no longer offered */
                line.price = p.now; line.name = k.name; return true;
            }
            var pid = line.id.split('|')[0], o = OFFERS[keyOf(line.brand, line.name)];
            if (line.id.indexOf('|') < 0) { var c = cardOf(pid); if (c && +c.dataset.price) line.list = +c.dataset.price; }
            if (o) { if (line.list == null) line.list = line.price; line.price = sale(line.list, o.pct); }
            else if (line.list != null) { line.price = line.list; delete line.list; }
            return true;
        });
        if (JSON.stringify(cart) !== before) refreshBag();
    }
    var addFn = window.addToCart;
    if (typeof addFn === 'function') {
        window.addToCart = function (btn) {
            var r = addFn.apply(this, arguments);
            var card = btn && btn.closest && btn.closest('.product-display-card');
            if (card && offerOf(card)) {
                var id = card.dataset.id, list = parseInt(card.dataset.price, 10);
                cart.forEach(function (line) { if (line.id.split('|')[0] === id && line.list == null && line.price === list) line.list = list; });
                reprice(); refreshBag();
            }
            return r;
        };
    }
    function addKit(k, btn) {
        var p = kitPrices(k); if (!p || !hasCart()) return;
        var id = 'kit-' + k.id, line = cart.find(function (l) { return l.id === id; });
        if (line) line.qty += 1;
        else cart.push({ id: id, name: k.name, brand: 'Routine kit', price: p.now, qty: 1, img: photo(cardOf(k.ids[0])) });
        refreshBag();
        if (btn) { var t = btn.textContent; btn.textContent = 'Added ✓'; btn.disabled = true; setTimeout(function () { btn.textContent = t; btn.disabled = false; }, 1300); }
    }

    /* ---------- home page rows (same white card style as Recommended products) ---------- */
    function openProduct(id) {
        try { var ix = searchProducts.findIndex(function (e) { return e.card && e.card.dataset.id === id; }); if (ix > -1 && typeof openProductResult === 'function') return openProductResult(ix); } catch (e) { }
        var c = cardOf(id), pg = c && c.closest('.page'); if (!pg) return;
        showPage(pg.id);
        setTimeout(function () { var x = pg.querySelector('.product-display-card[data-id="' + id + '"]'); if (x) { NWCard.reveal(x); x.scrollIntoView({ block: 'center' }); x.classList.add('nw-flash'); setTimeout(function () { x.classList.remove('nw-flash'); }, 1600); } }, 120);
    }
    var RATE = {};   /* review stars: { brand+name: { a: average, c: count } } from /api/reviews */
    function stars(brand, name) {
        var r = RATE[norm(brand) + norm(name)]; if (!r || !r.c) return null;
        var w = el('span', 'nwe-rate'), st = el('span', 'rv-stars', '★★★★★'); st.style.setProperty('--v', Math.max(0, Math.min(5, r.a))); st.setAttribute('aria-hidden', 'true');
        w.append(st, el('b', '', Number(r.a).toFixed(1)), el('small', '', '(' + r.c + ')'));
        w.setAttribute('aria-label', 'Rated ' + Number(r.a).toFixed(1) + ' out of 5 from ' + r.c + (r.c === 1 ? ' review' : ' reviews'));
        return w;
    }
    function mini(id) {
        var c = cardOf(id); if (!c) return null;
        var o = offerOf(c), list = listPrice(c), d = el('div', 'nw-card nwe-card');
        d.tabIndex = 0; d.setAttribute('role', 'link'); d.setAttribute('aria-label', c.dataset.brand + ' ' + c.dataset.name);
        var box = el('div', 'nwe-im'), src = photo(c);
        if (src) { var img = el('img'); img.src = src; img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.onerror = function () { img.style.visibility = 'hidden'; }; box.append(img); }
        if (o) box.append(el('span', 'nw-off-tag', 'Save ' + o.pct + '%'));
        d.append(box, el('small', '', c.dataset.brand), el('span', 'nwe-name', c.dataset.name));
        var r = stars(c.dataset.brand, c.dataset.name); if (r) d.append(r);
        var pr = el('div', 'nwe-price'); pr.append(el('b', '', money(o ? sale(list, o.pct) : list))); if (o) pr.append(el('s', '', money(list)));
        var out = c.dataset.avail === 'o', add = el('button', 'nwe-add', out ? 'Out of stock' : c.dataset.avail === 'p' ? 'Pre order' : 'Add to cart'); add.type = 'button'; add.disabled = out;
        add.onclick = function (e) {
            e.stopPropagation();
            var b = c.querySelector('.add-to-cart-btn'); if (!b) return;
            window.addToCart(b, add);   /* the "Added" look comes from js/nw-cartfx.js */
        };
        d.append(pr, add);
        d.onclick = function () { openProduct(id); };
        d.onkeydown = function (e) { if (e.key === 'Enter') openProduct(id); };
        return d;
    }
    function shell(id, title, sub, more) {
        var s = el('section', 'nw-sec nwe-sec'); s.id = id;
        var h = el('div', 'nw-head'), t = el('div', 'nwe-ht'); t.append(el('h2', '', title)); if (sub) t.append(el('p', 'nwe-sub', sub));
        var side = el('span', 'nwe-side'); if (more) { var a = el('button', 'nwe-more', 'See all'); a.type = 'button'; a.onclick = more; side.append(a); }
        h.append(t, side); s.append(h);
        return { s: s, side: side };
    }
    function row(id, title, sub, ids, more) {
        var cards = ids.map(mini).filter(Boolean); if (!cards.length) return null;   /* nothing to show: no section at all */
        var x = shell(id, title, sub, more), r = el('div', 'nw-rail nwe-rail'); r.id = id + 'Rail';
        var ar = el('span', 'nw-arrows');
        [['‹', -1, 'Scroll left'], ['›', 1, 'Scroll right']].forEach(function (q) { var b = el('button', '', q[0]); b.type = 'button'; b.setAttribute('aria-label', q[2]); b.onclick = function () { r.scrollBy({ left: q[1] * r.clientWidth * 0.8, behavior: 'smooth' }); }; ar.append(b); });
        x.side.append(ar);
        cards.forEach(function (c) { r.append(c); });
        x.s.append(r); return x.s;
    }
    function uniq(list) { var seen = {}; return list.filter(function (id) { var c = id && cardOf(id); if (!c) return false; var k = keyOf(c.dataset.brand, c.dataset.name); if (seen[k]) return false; seen[k] = 1; return true; }); }   /* one card per product, even when it is on the site twice */
    function kitSection() {
        var list = KITS.map(function (k) {
            var p = kitPrices(k); if (!p) return null;
            var d = el('div', 'nwe-kit'), ph = el('div', 'nwe-kit-ph');
            k.ids.slice(0, 4).forEach(function (id) { var b = el('button', 'nwe-im'); b.type = 'button'; b.setAttribute('aria-label', cardOf(id).dataset.name); var src = photo(cardOf(id)); if (src) { var i = el('img'); i.src = src; i.alt = ''; i.loading = 'lazy'; i.onerror = function () { i.style.visibility = 'hidden'; }; b.append(i); } b.onclick = function () { openProduct(id); }; ph.append(b); });
            var info = el('div', 'nwe-kit-info'), ol = el('ol');
            k.ids.forEach(function (id) { var c = cardOf(id), li = el('li', 'nwe-kit-link', c.dataset.brand + ' ' + c.dataset.name); li.tabIndex = 0; li.setAttribute('role', 'link'); li.onclick = function () { openProduct(id); }; li.onkeydown = function (e) { if (e.key === 'Enter') openProduct(id); }; ol.append(li); });
            var pr = el('div', 'nwe-price'); pr.append(el('b', '', money(p.now))); if (p.full > p.now) pr.append(el('s', '', money(p.full)));
            info.append(el('h3', '', k.name), ol, pr);
            if (p.full > p.now) info.append(el('span', 'nwe-save', 'You save ' + money(p.full - p.now)));
            var add = el('button', 'nwe-add', 'Add kit to cart'); add.type = 'button'; add.onclick = function () { addKit(k, add); };
            info.append(add); d.append(ph, info); return d;
        }).filter(Boolean);
        if (!list.length) return null;
        var x = shell('nweKits', 'Routine Kits', 'Everything for one routine in one order, at a small saving');
        var r = el('div', 'nwe-kits'); list.forEach(function (q) { r.append(q); });
        x.s.append(r); return x.s;
    }
    var sold = null;
    function homeRows() {
        var home = document.getElementById('home'); if (!home) return;
        ['nweBest', 'nweNew', 'nweOffers', 'nweKits'].forEach(function (id) { var o = document.getElementById(id); if (o) o.remove(); });
        var hero = home.querySelector('[class*=hero]'); while (hero && hero.parentElement && hero.parentElement !== home) hero = hero.parentElement;
        var at = hero || home.firstElementChild, put = function (s) { if (s) { at.after(s); at = s; } };
        var hide = function (list) { var h = {}; (list || []).forEach(function (id) { h[id] = 1; }); return function (id) { return !h[id]; }; };
        var secs = [];
        if (HOME.offers !== false && OFFER_IDS.length) secs.push(row('nweOffers', 'Offers', 'Selected favourites at a lower price while stocks last', OFFER_IDS.slice(0, 24)));
        if (HOME.best !== false) {
            var ranked = !sold ? [] : [].slice.call(document.querySelectorAll('.product-display-card[data-id]')).map(function (c) { return [c.dataset.id, sold[norm(c.dataset.brand + c.dataset.name)] || 0]; })
                .filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; }).map(function (x) { return x[0]; });
            ranked = uniq(ranked);
            if (ranked.length < 4) ranked = [];   /* too few sales yet to call them best sellers */
            var best = uniq((HOME.bestAdd || []).concat(ranked)).filter(hide(HOME.bestHide)).slice(0, 16);
            secs.push(row('nweBest', 'Best Sellers', 'What Newria customers buy most', best));
        }
        if (HOME.newArr !== false) {
            var fresh = [].slice.call(document.querySelectorAll('.product-display-card[data-id] .new-badge')).map(function (b) { return b.closest('.product-display-card').dataset.id; });
            fresh = uniq((HOME.newAdd || []).concat(fresh)).filter(hide(HOME.newHide)).slice(0, 24);
            var allFresh = uniq((HOME.newAdd || []).concat([].slice.call(document.querySelectorAll('.product-display-card[data-id] .new-badge')).map(function (b) { return b.closest('.product-display-card').dataset.id; }))).filter(hide(HOME.newHide));
            /* See all opens every new arrival, from every category */
            secs.push(row('nweNew', 'New Arrivals', 'Just landed at Newria', fresh, function () {
                try {
                    var ids = {}; allFresh.forEach(function (id) { ids[id] = 1; });
                    var list = searchProducts.filter(function (e) { return e.card && ids[e.card.dataset.id]; });
                    if (list.length) return showSearchPage('New Arrivals', 'Just landed at Newria', list, null);
                } catch (e) {}
                if (document.getElementById('products-skincare-new')) showPage('products-skincare-new');
            }));
        }
        if (HOME.kits !== false && KITS.length) secs.push(kitSection());
        secs.forEach(put);
        if (window.nwHomeLayout) nwHomeLayout();
    }
    /* stars on the other home page rows (Recommended products, Recently viewed) */
    function rateHome() {
        document.querySelectorAll('#home .nw-card:not(.nwe-card)').forEach(function (c) {
            if (c.querySelector('.nwe-rate')) return;
            var b = c.querySelector('small'), n = c.querySelector('span'); if (!b || !n) return;
            var r = stars(b.textContent, n.textContent); if (r) n.after(r);
        });
    }

    /* ---------- Our brands: heading and the five tiles in one white card ---------- */
    function brandBox() {
        var old = document.querySelector("#home .nwe-brandbox"); if (old && !old.querySelector(".hm-brands")) old.remove();
        var tiles = document.querySelector('#home .hm-brands'); if (!tiles || tiles.closest('.nwe-brandbox')) return;
        var h = tiles.previousElementSibling, box = el('section', 'nwe-brandbox'); box.setAttribute('aria-label', 'Our brands');
        tiles.before(box); if (h && h.tagName === 'H2') box.append(h); box.append(tiles);
    }

    /* ---------- breadcrumbs and a short description at the top of shop pages ---------- */
    var DESC = {"products-type-cleanser": "Gel, foam and milk cleansers for a daily wash. Use one morning and night as the first step of your routine or second at night if you start with a cleansing oil.", "products-type-toner": "Toners go on straight after cleansing, while your skin is still slightly damp. Hydrating toners suit most people daily, while exfoliating ones are best started slowly.", "products-type-serum": "Serums and ampoules are light layers used after toner and before moisturiser. Pick one by what your skin needs most, such as hydration, calming or a brighter look.", "products-type-moisturizer": "In Sri Lanka’s humidity, many people like a light gel cream in the day and something richer at night or in air conditioning.", "products-type-sunscreen": "Sunscreen is the last step of your morning skincare. Use it every day, even when it is cloudy and top it up when you are outdoors.", "products-type-mask": "Sheet masks and sleeping masks give your skin an extra boost of moisture once or twice a week.", "products-skincare-dry": "Creamy cleansers, hydrating layers and barrier creams picked for skin that feels tight, flaky or dehydrated.", "products-skincare-oily": "Lightweight textures and pore care picks for skin that gets shiny quickly in our heat and humidity.", "products-skincare-sensitive": "Gentle, calming products for skin that turns red or stings easily. Patch test anything new before using it on your whole face.", "products-type-eye": "Creams, serums and patches made for the delicate skin of the eyes and neck.", "products-type-mist": "Fine mists to refresh and hydrate skin during the day or between routine steps.", "products-type-oil": "Oils to seal in moisture. Use a few drops as one of the last steps at night.", "products-type-treatment": "Targeted care for blemishes and marks, used only where you need it.", "products-type-exfoliator": "Peeling gels, scrubs and acid exfoliants. Start slowly and do not use several on the same day.", "products-type-cleansing-oil": "The first cleanse at night, to loosen sunscreen before your face wash.", "products-lip-balm": "Everyday balms that keep lips from drying out.", "products-lip-tinted": "Balms with a sheer wash of colour that still care for your lips.", "products-lip-mask": "Richer overnight care for dry, flaky lips.", "products-lip-oil": "Glossy oils that soften lips.", "products-lip-serum": "Light serums for hydration and smoother looking lips.", "products-lip-treatment": "Targeted care for very dry or uncomfortable lips.", "products-lip-scrub": "Gentle scrubs to lift flakes before your balm.", "products-supp-gluta": "Glutathione supplements. Supplements are not medicine, so check the label and ask a doctor if you are unsure.", "products-supp-collagen": "Collagen drinks, powders and tablets.", "products-supp-vitamins": "Everyday vitamins and minerals.", "products-hair-shampoo": "Shampoos for dry, oily, flaky and coloured hair.", "products-hair-treatment": "Conditioners, masks, oils and serums to soften and care for hair and scalp.", "products-hair-styling": "Gels, sprays, powders and creams to shape and hold your style.", "products-hair-colour": "Permanent and everyday hair colours. Always do a patch test first.", "products-hair-removal": "Removal creams, shaving foams and after shaves.", "products-body-care": "Body lotions, washes and everyday essentials.", "products-type-body": "Creams and treatments for hands and body.", "products-body-soap": "Bar soaps and beauty bars.", "products-body-exfoliant": "Scrubs and exfoliants for smoother skin. Be gentle and avoid broken skin.", "products-body-baby": "Gentle washes, soaps and care for babies.", "products-body-intimate": "Washes made for external use on the intimate area.", "products-body-oral": "Mouthwash and other daily care for teeth and gums.", "products-body-supplement": "Read the label and ask a doctor or pharmacist before you start any supplement.", "products-body-kit": "Step by step kits for a facial at home.", "products-body-sets": "Products packed together as a set.", "skincare-category": "Korean and global skincare for every skin type. Shop by skin type, product type or brand and see what just landed.", "lipcare-category": "Balms, oils, masks and treatments that keep lips soft, smooth and comfortable every day.", "haircare-category": "Shampoos, conditioners, colour and styling for every hair type, from brands you know and love.", "bodycare-category": "Body lotions, washes, baby care, oral care and more for everyday care from head to toe.", "supplements-category": "Glutathione, collagen, vitamins and wellness supplements to support your routine from within.", "skincare-skin-type": "Not sure where to start? Choose your skin type to see products picked to suit it.", "skincare-product-type": "Find the right step for your routine, from cleansers and toners to serums, moisturisers and sunscreen.", "skincare-brand": "Korean favourites like COSRX, Anua and Beauty of Joseon, plus trusted global names. Tap a brand to see all its skincare.", "lipcare-lip-type": "Choose what your lips need most to see the products picked for it.", "lipcare-product-type": "Balms, tints, oils, masks and more. Choose a type to see every product in it.", "lipcare-brand": "From Laneige and Rhode to Burt's Bees and Carmex. Tap a brand to see all its lipcare.", "haircare-product-type": "Shampoo, conditioner, colour, styling and hair removal. Choose a type to see every product in it.", "haircare-brand": "From OGX and L'Oreal Elvive to Vatika and Cantu. Tap a brand to see all its haircare.", "bodycare-product-type": "Body care, baby care, intimate care, oral care and soap. Choose a type to see every product in it.", "bodycare-brand": "From Vaseline and Dove to Johnson's Baby and Nivea. Tap a brand to see all its body care.", "supp-product-type": "Glutathione, collagen, vitamins and wellness. Choose a type to see every product in it.", "supp-brand": "Manee, Vitabiotics, Plix and more. Tap a brand to see all its supplements.", "products-skincare-all": "Gentle everyday favourites that suit most skin types, a good place to start if you are new to skincare.", "products-skincare-allproducts": "Every skincare product at Newria, from cleansers to sunscreen. Use Sort and Filter to find your match.", "products-skincare-new": "The newest skincare to land at Newria. Be the first to try them.", "products-lipcare-new": "The newest lipcare to land at Newria. Be the first to try them.", "products-lipcare-all": "Every lipcare product at Newria, from everyday balms to overnight masks.", "products-liptype-all": "Lipcare that suits every lip, for comfort and softness all day.", "products-liptype-dry": "Rich balms and overnight masks for dry or chapped lips that need extra comfort.", "products-liptype-dull": "Tinted balms, oils and exfoliating care for lips that look dull or uneven.", "products-liptype-lines": "Plumping and smoothing care for lips with fine lines that want a fuller look.", "products-liptype-sensitive": "Gentle, simple formulas for lips that get irritated easily.", "products-lip-set": "Lipcare sets and duos, perfect for gifting or trying more than one favourite.", "products-type-pads": "Pre soaked toner pads that tone, hydrate or gently exfoliate in one easy swipe.", "products-type-kit": "Facial kits with everything you need for a complete treatment at home.", "products-type-sets": "Skincare sets and duos, perfect for gifting or starting a new routine.", "products-supp-all": "Every supplement at Newria, from glutathione and collagen to vitamins and wellness.", "products-supp-other": "Wellness supplements to support your everyday routine from within.", "products-haircare-all": "Every haircare product at Newria, from shampoo and conditioner to colour and styling.", "products-bodycare-all": "Every body care product at Newria, from lotions and washes to baby and oral care."};   /* the same introductions as the Google pages (seo-pages.mjs) */
    /* ---------- the description under a page title: the admin's own text, else the website's ---------- */
    var typeOf = null;
    function brandTypes(pid, max) {
        if (!typeOf) {
            typeOf = {};
            var ids = window.NW_IDS || {};
            Object.keys(ids).concat(Object.keys(window.NW_MORE || {})).forEach(function (tp) {
                if (!/^products-(type|lip|hair|body|supp)-/.test(tp) || /-(all|new)$/.test(tp)) return;
                var pg = document.getElementById(tp), h = pg && pg.querySelector('.page-title'); if (!h) return;
                var name = h.textContent.trim().toLowerCase();
                (ids[tp] || []).concat((window.NW_MORE || {})[tp] || []).forEach(function (i) { (typeOf[i] = typeOf[i] || []).push(name); });
                [].forEach.call(pg.querySelectorAll('.product-display-card[data-id]'), function (c) { (typeOf[c.dataset.id] = typeOf[c.dataset.id] || []).push(name); });
            });
        }
        var seen = {}, list = ((window.NW_IDS || {})[pid] || []).concat((window.NW_MORE || {})[pid] || []), pg = document.getElementById(pid), n = {};
        if (pg) [].forEach.call(pg.querySelectorAll('.product-display-card[data-id]'), function (c) { list.push(c.dataset.id); });
        list.forEach(function (i) { if (seen[i]) return; seen[i] = 1; (typeOf[i] || []).forEach(function (t) { n[t] = (n[t] || 0) + 1; }); });
        return Object.keys(n).sort(function (a, b) { return n[b] - n[a]; }).slice(0, max || 3);
    }
    function pageDesc(id, key, title) {
        var own = (((window.NEWRIA_SHOP || {}).extras || {}).descs || {})[id];
        return own || defaultDesc(id, key, title);
    }
    /* one short line about each brand (a brand without one simply starts with what we stock) */
    var BRANDS = {"Beauty of Joseon": "Korean skincare inspired by traditional hanbang ingredients like rice and ginseng", "COSRX": "Simple Korean skincare known for snail mucin and gentle everyday formulas", "SKIN1004": "Korean skincare built around centella from Madagascar to calm and comfort skin", "Anua": "Korean skincare loved for its soothing heartleaf range", "Dr. Althea": "Korean skincare focused on calming skin and caring for its barrier", "Laneige": "Korean hydration experts, famous for their overnight sleeping masks", "Medicube": "Korean skincare known for pore care, collagen and PDRN ranges", "Torriden": "Korean skincare known for light layers of hyaluronic acid hydration", "Round Lab": "Gentle Korean skincare made with ingredients like Dokdo sea water and birch juice", "Mixsoon": "Korean skincare with short ingredient lists, known for its bean essence", "Mediheal": "One of Korea’s best known sheet mask brands", "Belif": "Korean skincare inspired by herbal recipes, known for its Aqua Bomb creams", "Haruharu Wonder": "Gentle Korean skincare known for fermented black rice", "Ma:nyo": "Korean skincare known for its deep cleansing oils", "Rhode": "Hailey Bieber’s skincare brand, made for a dewy and hydrated look", "Arencia": "Korean skincare known for its chewy rice mochi cleansers", "AXIS-Y": "Korean skincare made with hot and humid climates in mind", "Celimax": "Korean skincare known for its noni range and pore care", "I'm From": "Korean skincare that puts one natural ingredient first, like rice, mugwort or fig", "iUNIK": "Gentle Korean skincare with simple plant based formulas", "Jumiso": "Korean skincare known for its vitamin and hydration serums", "Numbuzin": "Korean skincare that numbers its ranges so you can pick by skin concern", "Purito Seoul": "Gentle Korean skincare known for centella and calming formulas", "Seoul 1988": "Korean skincare with classic ingredients in modern formulas", "innisfree": "Korean skincare inspired by the nature of Jeju Island", "Tocobo": "Korean beauty known for its handy sun sticks and lip care", "CeraVe": "Everyday skincare developed with dermatologists, with three essential ceramides", "Cetaphil": "Gentle care made for sensitive skin", "The Ordinary": "Straightforward skincare that names its key ingredient and strength on the label", "La Roche-Posay": "French skincare made for sensitive skin, with thermal spring water", "Paula's Choice": "Skincare known for its BHA exfoliants and fragrance free formulas", "Vaseline": "The petroleum jelly classic, trusted for dry skin and lips", "Aquaphor": "Healing ointment care for very dry and cracked skin", "Burt's Bees": "Natural origin lip care, famous for its beeswax balm", "Carmex": "Classic soothing balm for dry and chapped lips", "Labello": "A European lip care classic", "Kiehl's": "New York skincare with apothecary roots", "Palmer's": "Known for its cocoa butter body and lip care", "Summer Fridays": "Modern beauty known for its buttery lip balms", "Rare Beauty": "Selena Gomez’s beauty brand", "Nivea": "Trusted everyday moisture for the whole family", "Nivea Men": "Everyday shaving and skin care made for men", "Dove": "Gentle cleansing known for its moisturising cream", "Johnson's": "Mild care trusted by families", "Johnson's Baby": "Mild washes, lotions and powders for babies", "St. Ives": "Known for its apricot face and body scrubs", "Sebamed": "Care made at pH 5.5 for sensitive skin", "Olay": "Everyday care for soft, smooth skin", "Jergens": "Classic body moisturisers", "eos": "Smooth, lightly scented shave, body and lip care", "Listerine": "Mouthwash for daily fresh breath and oral care", "Lifebuoy": "Everyday hygiene soaps and washes", "Odomos": "Mosquito repellent care", "Enchanteur": "Perfumed body care with a soft, romantic scent", "Balea": "Affordable German everyday care", "Kojie-San": "Known for its kojic acid soap", "OGX": "Hair care with ingredients like argan oil, coconut milk and biotin", "L'Oreal Elvive": "Salon inspired hair care with a range for each hair need", "L'Oreal Paris": "Hair colour and care from the French beauty house", "L'Oreal Professionnel": "Salon hair care from L’Oreal", "L'Oreal Men Expert": "Skin and shower care made for men", "Vatika": "Hair care with coconut, olive and other natural oils", "Cantu": "Shea butter care for curls, coils and waves", "Mielle": "Care for textured hair, known for its rosemary mint oil", "Garnier": "Everyday care with fruit and plant ingredients", "Schwarzkopf": "German hair colour and styling", "Wella": "Professional hair colour and care", "got2b": "Strong hold styling", "Gatsby": "Japanese hair styling for men", "Brylcreem": "The classic hair cream for men", "Gillette": "Shaving care for a close and comfortable shave", "Head & Shoulders": "Shampoos for a flake free scalp", "Herbal Essences": "Scented hair care with plant ingredients", "Sunsilk": "Everyday shampoos for smooth, shiny hair", "TRESemme": "Salon style shampoo and conditioner for every day", "Dreamron": "Sri Lankan hair colour and care", "Ellips": "Hair vitamins in easy single use capsules", "Karseell": "Known for its collagen hair mask", "Shiseido": "Japanese beauty and hair care", "The Body Shop": "Body and hair care with fruit and nut scents", "Mamaearth": "Indian care with plant ingredients", "The Derma Co": "Indian skincare built on active ingredients", "Dot & Key": "Indian skincare with fruity, lightweight formulas", "Plix": "Indian plant based wellness", "Foxtale": "Indian skincare with simple everyday formulas", "Chemist at Play": "Indian body and skin care with active ingredients", "Vitabiotics": "British vitamin brand behind Wellman and Wellwoman", "Kneipp": "German wellness with plants and herbs", "Sanotact": "German effervescent vitamin tablets", "Peter Thomas Roth": "Skincare from New York, known for its masks and active formulas", "Dr. Rashel": "Affordable serums, masks and creams", "Huda Beauty": "Beauty brand by Huda Kattan", "e.l.f. Cosmetics": "Affordable, cruelty free beauty"};
    var bKey = function (t) { return String(t || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, ''); }, BK = {};
    Object.keys(BRANDS).forEach(function (k) { BK[bKey(k)] = BRANDS[k]; });
    var WORD = { skincare: 'skincare', lipcare: 'lipcare', haircare: 'haircare', bodycare: 'body care', supp: 'supplements' };
    /* names of product types as they read inside a sentence */
    var SAY = { 'body care': 'body care', 'oral care': 'mouthwash', 'baby care': 'baby care', 'soap': 'soaps', 'shampoo': 'shampoos', 'hair colour': 'hair colours', 'conditioners & treatments': 'conditioners', 'styling & straightening': 'styling', 'hair removal & shaving': 'shaving care', 'eye & neck care': 'eye care', 'face mist': 'mists', 'face oil': 'face oils', 'cleansing oil': 'cleansing oils', 'lip balm': 'lip balms', 'tinted lip balm': 'tinted balms', 'lip mask': 'lip masks', 'lip oil': 'lip oils', 'lip serum': 'lip serums', 'lip treatment': 'lip treatments', 'lip scrub': 'lip scrubs', 'vitamins & minerals': 'vitamins', 'wellness': 'wellness tablets' };
    /* the order a routine is used in, so lists always read cleanser, toner, serum... */
    var FLOW = ['shampoo', 'conditioners & treatments', 'hair colour', 'cleansing oil', 'cleansers', 'exfoliators', 'toners', 'toner pads', 'serums', 'eye & neck care', 'moisturisers', 'face oil', 'sunscreens', 'masks', 'face mist', 'treatments', 'facial kits', 'sets'];
    function join(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0] || ''; }
    function idsOn(pid) {
        var l = ((window.NW_IDS || {})[pid] || []).concat((window.NW_MORE || {})[pid] || []), pg = document.getElementById(pid);
        if (pg) [].forEach.call(pg.querySelectorAll('.product-display-card[data-id]'), function (c) { l.push(c.dataset.id); });
        return l;
    }
    function typesOn(pid, max) {
        return brandTypes(pid, max).sort(function (a, b) { var x = FLOW.indexOf(a), y = FLOW.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }).map(function (t) { return SAY[t] || t; });
    }
    var brandOf = null;
    function brandsOn(pid, max) {
        if (!brandOf) {
            brandOf = {};
            document.querySelectorAll('main.page[id^="brand-"]').forEach(function (pg) {
                var h = pg.querySelector('.page-title'), n = h ? h.textContent.trim() : ''; if (!n || /^other brands$/i.test(n)) return;
                idsOn(pg.id).forEach(function (i) { brandOf[i] = n; });
            });
        }
        var n = {}, seen = {}; idsOn(pid).forEach(function (i) { if (seen[i] || !brandOf[i]) return; seen[i] = 1; n[brandOf[i]] = (n[brandOf[i]] || 0) + 1; });
        return Object.keys(n).sort(function (a, b) { return n[b] - n[a]; }).slice(0, max);
    }
    function defaultDesc(id, key, title) {
        var word = WORD[key] || '', ty, br;
        if (/^brand-/.test(id)) {
            ty = typesOn(id, 5);
            if (/otherbrands$/.test(id)) return 'Smaller ' + word + ' brands we love, all in one place' + (ty.length ? ', with ' + join(ty) : '') + '. Every product is 100% authentic.';
            var about = BK[bKey(title)];
            if (about) return about + '. ' + (ty.length ? 'Shop ' + title + ' ' + join(ty) + '.' : 'Shop all ' + title + ' ' + word + ' here.');
            return ty.length ? 'Shop ' + title + ' ' + word + ' at Newria: ' + join(ty) + '. Every product is 100% authentic.' : 'Shop ' + title + ' ' + word + ' at Newria. Every product is 100% authentic.';
        }
        if (/^products-/.test(id)) {
            if (/-new$/.test(id)) { ty = typesOn(id, 4); br = brandsOn(id, 4); if (ty.length && br.length) return 'Just landed in ' + word + ': ' + join(ty) + ' from ' + join(br) + '. Be the first to try them.'; }
            else if (/allproducts$|^products-(lipcare|haircare|bodycare|supp)-all$/.test(id)) { ty = typesOn(id, 6); br = brandsOn(id, 4); if (ty.length && br.length) return 'Every ' + (key === 'supp' ? 'supplement' : word + ' product') + ' at Newria: ' + join(ty) + ', from brands like ' + join(br) + '.'; }
            else if (/^products-(skincare|liptype)-/.test(id)) { ty = typesOn(id, 5); if (DESC[id] && ty.length) return DESC[id] + ' Includes ' + join(ty) + '.'; }
            else if (DESC[id]) { br = brandsOn(id, 3); if (br.length > 1) return DESC[id] + ' From ' + (idsOn(id).length > 12 ? br.join(', ') + ' and more.' : join(br) + '.'); }
        }
        return DESC[id] || '';
    }
    /* for the admin page descriptions editor */
    window.nwPageDesc = function (id) {
        var CAT = [[/lip/, 'lipcare'], [/hair/, 'haircare'], [/body/, 'bodycare'], [/supp/, 'supp'], [/./, 'skincare']], pg = document.getElementById(id), t = pg && pg.querySelector('.page-title');
        var key = CAT.filter(function (x) { return x[0].test(id.replace(/^(products|brand)-/, '')); })[0][1];
        return defaultDesc(id, key, t ? t.textContent.trim() : '');
    };

    function crumbs() {
        var CAT = [[/lip/, 'lipcare', 'Lipcare'], [/hair/, 'haircare', 'Haircare'], [/body/, 'bodycare', 'Body care & more'], [/supp/, 'supp', 'Supplements'], [/./, 'skincare', 'Skincare']];
        var catPage = { skincare: 'skincare-category', lipcare: 'lipcare-category', haircare: 'haircare-category', bodycare: 'bodycare-category', supp: 'supplements-category' };
        var go = function (label, id) { var b = el('button', '', label); b.type = 'button'; b.onclick = function () { showPage(id); }; return b; };
        document.querySelectorAll('main.page[id]').forEach(function (pg) {
            var id = pg.id, t = pg.querySelector('.page-title');
            if (!t || pg.querySelector('.nwe-crumb')) return;
            if (!/^(products-|brand-)/.test(id) && !/-(skin-type|product-type|lip-type|brand|category)$/.test(id)) return;
            var c = CAT.filter(function (x) { return x[0].test(id.replace(/^(products|brand)-/, '')); })[0], key = c[1];
            var trail = [['Home', 'home']];
            if (!/-category$/.test(id)) trail.push([c[2], catPage[key]]);
            var mid = null;
            if (/^brand-/.test(id)) mid = ['Brands', key + '-brand'];
            else if (/^products-(skincare-(dry|oily|sensitive|all)$)/.test(id)) mid = ['Skin type', 'skincare-skin-type'];
            else if (/^products-liptype-/.test(id)) mid = ['Lip type', 'lipcare-lip-type'];
            else if (/^products-/.test(id) && !/(-all|allproducts|-new)$/.test(id)) mid = ['Product type', key + '-product-type'];
            if (mid && mid[1] !== id) trail.push(mid);
            var nav = el('nav', 'nwe-crumb'); nav.setAttribute('aria-label', 'You are here');
            trail.forEach(function (x) { if (document.getElementById(x[1]) && x[1] !== id) { nav.append(go(x[0], x[1]), el('span', '', '›')); } });
            nav.append(el('b', '', t.textContent.trim()));
            t.before(nav);
            var desc = pageDesc(id, key, t.textContent.trim());
            if (desc && !pg.querySelector('.nwe-pdesc')) t.after(el('p', 'nwe-pdesc', desc));
        });
    }

    /* ---------- brands with no products in a category: no tile and no menu link to an empty page ---------- */
    function pruneEmpty() {
        /* the same count the brand tiles show (nw-ui.js): a brand with no products in this category is not listed */
        var count = function (pid) {
            var set = {}, n = 0, pg = document.getElementById(pid); if (!pg) return 1;
            [].forEach.call(pg.querySelectorAll('.product-display-card'), function (c) { set[c.dataset.id] = 1; });
            ((window.NW_IDS || {})[pid] || []).concat((window.NW_MORE || {})[pid] || []).forEach(function (i) { set[i] = 1; });
            for (var k in set) n++; return n;
        };
        var none = {};
        document.querySelectorAll('main.page[id$="-brand"] .filter-card[onclick], #deskNav .dn-subs button[onclick]').forEach(function (t) {
            var m = /showPage\('([^']+)'\)/.exec(t.getAttribute('onclick') || ''); if (!m || !/^brand-/.test(m[1])) return;
            if (!(m[1] in none)) none[m[1]] = !count(m[1]);
            t.hidden = none[m[1]];
        });
        /* the Brands tile on each category page counts only the brands shown */
        document.querySelectorAll('main.page .filter-card[onclick]').forEach(function (t) {
            var m = /showPage\('([^']+-brand)'\)/.exec(t.getAttribute('onclick') || ''), tag = t.querySelector('.fc-count'), pg = m && document.getElementById(m[1]);
            if (!pg || !tag) return;
            var n = [].filter.call(pg.querySelectorAll('.filter-card'), function (x) { return !x.hidden; }).length;
            tag.textContent = n + ' brand' + (n === 1 ? '' : 's');
        });
    }

    /* ---------- checkout: a short help line in place of the page footer ---------- */
    /* Secure checkout: a small lock under every Place order button */
    function secureNote() {
        document.querySelectorAll('#checkout-payment .co-panel').forEach(function (p) {
            var b = p.querySelector('.co-btn'); if (!b || p.querySelector('.nwe-secure')) return;
            var d = el('div', 'nwe-secure'), top = el('p', 'nwe-secure-t'), ic = el('span', 'nwe-secure-ic');
            ic.setAttribute('aria-hidden', 'true');
            ic.innerHTML = '<svg viewBox="0 0 24 24" width="12" height="12"><path fill="currentColor" d="M12 2.5a4.75 4.75 0 0 0-4.75 4.75V10H6.5A2 2 0 0 0 4.5 12v7.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V12a2 2 0 0 0-2-2h-.75V7.25A4.75 4.75 0 0 0 12 2.5zm-2.85 4.75a2.85 2.85 0 1 1 5.7 0V10h-5.7V7.25zM12 13.6a1.6 1.6 0 0 1 .8 2.99V18a.8.8 0 0 1-1.6 0v-1.41A1.6 1.6 0 0 1 12 13.6z"/></svg>';
            top.append(ic, el('b', '', 'Secure checkout'));
            d.append(top, el('p', 'nwe-secure-s', 'Your details are safe with Newria and never shared.'));
            b.after(d);
        });
    }
    secureNote();
    function checkoutHelp() {
        ['checkout-details', 'checkout-payment', 'gift-vouchers'].forEach(function (id) {
            var pg = document.getElementById(id); if (!pg || pg.querySelector('.nwe-help')) return;
            var h = el('div', 'nwe-help'), c = el('button', '', 'Contact us'), a = el('button', '', 'Ask Newria AI');
            c.type = a.type = 'button';
            c.onclick = function () { if (window.openContact) openContact(); };
            a.onclick = function () { var ai = document.getElementById('nwAi'); if (ai) ai.click(); };
            var line = el('p'); line.append(c, el('span', '', 'or'), a);
            h.append(el('p', 'nwe-help-t', 'Need help with your order?'), line);
            pg.append(h);
            if (id !== 'gift-vouchers') pg.append(el('p', 'nwe-copy', '© 2027 Newria. All rights reserved.'));   /* About Us is hidden on these two steps, so the copyright line is added here */
        });
    }

    /* ---------- checkout: the items in the cart are kept for this customer for 10 minutes ---------- */
    window.nwHoldId = function () {
        var k = 'nwHold', v = '';
        try { v = sessionStorage.getItem(k) || ''; } catch (e) { }
        if (!v) { v = (Date.now().toString(36) + Math.random().toString(36).slice(2, 12)).replace(/[^a-z0-9]/g, ''); try { sessionStorage.setItem(k, v); } catch (e) { } }
        return v;
    };
    var holdAt = 0;
    function holdCart(force) {
        if (typeof cart === 'undefined' || !cart.length) return;
        if (!force && Date.now() - holdAt < 60e3) return;
        holdAt = Date.now();
        var items = cart.map(function (i) { return { brand: i.brand || '', name: i.name || '', qty: i.qty || 1 }; });
        fetch((window.NEWRIA_API || '') + '/api/stock', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'hold', who: nwHoldId(), items: items }) })
            .then(function (r) { return r.json(); }).then(function (r) { holdNote(r && r.taken); }).catch(function () { });
    }
    /* leaving checkout without ordering: let the items go straight away for other customers */
    function letGoHold() {
        if (!holdAt) return; holdAt = 0; holdNote('');
        fetch((window.NEWRIA_API || '') + '/api/stock', { method: 'POST', credentials: 'include', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'hold', who: nwHoldId(), release: true, items: [] }) }).catch(function () { });
    }
    function holdNote(name) {
        ['checkout-details', 'checkout-payment'].forEach(function (id) {
            var pg = document.getElementById(id); if (!pg) return;
            var n = pg.querySelector('.nwe-held');
            if (!name) { if (n) n.remove(); return; }
            if (!n) { n = el('p', 'nwe-held'); var t = pg.querySelector('.page-title, h1, h2'); if (t) t.after(n); else pg.prepend(n); }
            n.textContent = 'Another customer is checking out the last ' + name + ' right now. It is kept for them for up to 10 minutes, so you may need to try again shortly.';
        });
    }

    /* ---------- empty cart and empty search: a friendly message and products to explore ---------- */
    function suggestIds() {
        var fresh = [].slice.call(document.querySelectorAll('.product-display-card[data-id] .new-badge')).map(function (b) { return b.closest('.product-display-card').dataset.id; });
        return uniq(OFFER_IDS.concat(HOME.bestAdd || [], fresh)).slice(0, 8);
    }
    function suggestRow(title) {
        var cards = suggestIds().map(mini).filter(Boolean); if (!cards.length) return null;
        var s = el('div', 'nwe-sug'), r = el('div', 'nw-rail nwe-rail'); s.append(el('h4', '', title));
        cards.forEach(function (c) { r.append(c); }); s.append(r); return s;
    }
    function emptyCart() {
        var box = document.getElementById('cartItemsContainer'); if (!box || !hasCart() || cart.length) return;
        box.textContent = '';
        var d = el('div', 'nwe-empty'), b = el('button', '', 'Start shopping'); b.type = 'button'; b.onclick = function () { showPage('home'); };
        d.append(el('div', 'nwe-empty-ic', '🛍️'), el('h3', '', 'Your cart is empty'), el('p', '', 'Find something you love and it will show up here.'), b);
        box.append(d);
        var row = suggestRow('You might like'); if (row) box.append(row);
    }
    function emptySearch() {
        var list = document.getElementById('searchResultsList'); if (!list) return;
        var old = document.getElementById('nweSearchSug');
        if (list.children.length) { if (old) old.remove(); return; }
        if (old) return;
        var row = suggestRow('You might like'); if (!row) return;
        row.id = 'nweSearchSug'; list.after(row);
    }

    /* ---------- brand strip: only brands we sell, each opens its brand page ---------- */
    function brandStrip() {
        var pages = {};
        document.querySelectorAll('main.page[id^="brand-"]').forEach(function (p) { var t = p.querySelector('.page-title, h1, h2'); if (t) { var k = norm(t.textContent); if (!pages[k]) pages[k] = p.id; } });
        var sold = {}; document.querySelectorAll('.product-display-card[data-brand]').forEach(function (c) { sold[norm(c.dataset.brand)] = 1; });
        document.querySelectorAll('.brand-marquee .bm-logo, .brand-marquee .bm-word').forEach(function (b) {
            var name = b.getAttribute('aria-label') || b.textContent, k = norm(name);
            var has = sold[k] || Object.keys(sold).some(function (x) { return x.indexOf(k) === 0 && k.length > 2; });
            if (!has) { b.remove(); return; }
            var pid = pages[k] || Object.keys(pages).filter(function (x) { return x.indexOf(k) === 0; }).map(function (x) { return pages[x]; })[0];
            if (!pid) return;
            b.setAttribute('role', 'link'); b.tabIndex = 0; b.style.cursor = 'pointer'; b.setAttribute('aria-label', 'Shop ' + name);
            b.onclick = function () { showPage(pid); };
            b.onkeydown = function (e) { if (e.key === 'Enter') showPage(pid); };
        });
    }

    /* ---------- expiry date in product details ---------- */
    function expiry(root, only) {
        if (!EXP.def && !Object.keys(EXP.per || {}).length) return;
        (only || (root || document).querySelectorAll('.product-display-card[data-id]')).forEach(function (c) {
            if (NWCard.isLean(c) || c.querySelector('.nw-exp')) return;
            var t = (EXP.per && EXP.per[keyOf(c.dataset.brand, c.dataset.name)]) || EXP.def; if (!t) return;
            var g = c.querySelector('.meta-grid'); if (!g) return;
            var m = el('div', 'meta-item nw-exp'); m.append(el('span', '', 'Expiry'), el('strong', '', t)); g.append(m);
        });
    }

    NWCard.later(function (c) { if (offerOf(c)) showOffer(c); expiry(null, [c]); });   /* cards built when they are needed */

    /* ---------- the cart: free delivery bar and delivery charge ---------- */
    var bagDistrict = 'Colombo';
    var renderFn = window.renderCart;
    if (typeof renderFn === 'function') {
        window.renderCart = function () {
            var r = renderFn.apply(this, arguments);
            try { bagExtras(); emptyCart(); } catch (e) { }
            return r;
        };
    }
    function bagExtras() {
        var box = document.getElementById('cartSummaryContainer'); if (!box || !hasCart() || !cart.length) return;
        var cfg = CHECKOUT_CONFIG, over = cfg.freeDeliveryOver, sub = cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);
        var row = box.querySelector('.cart-total-row'); if (!row) return;
        var bar = el('div', 'nwe-free'), free = sub > over;
        bar.append(el('b', '', free ? 'You have free delivery 🎉' : 'You are ' + money(Math.max(10, over - sub)) + ' away from free delivery'));
        var tr = el('div', 'nwe-bar'), fill = el('i'); fill.style.width = Math.min(100, Math.round(sub / over * 100)) + '%'; tr.append(fill); bar.append(tr);
        row.before(bar);
        var d = el('div', 'nwe-del'), sel = el('select'); sel.setAttribute('aria-label', 'Delivery district');
        [['Colombo', 'Colombo district'], ['other', 'Other districts']].forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; op.selected = bagDistrict === o[0]; sel.append(op); });
        var fee = free ? 0 : (bagDistrict === 'Colombo' ? cfg.deliveryFees.colombo : cfg.deliveryFees.other);
        sel.onchange = function () { bagDistrict = sel.value; renderCart(); };
        var lines = el('div', 'nwe-lines');
        function line(a, b, strong) { var l = el('div', strong ? 'strong' : ''); l.append(el('span', '', a), el('span', '', b)); lines.append(l); }
        line('Items', money(sub)); line('Delivery', fee ? money(fee) : 'Free'); line('Estimated total', money(sub + fee), true);
        d.append(el('b', '', 'Delivery'), sel, lines);
        row.after(d);
        row.style.display = 'none';   /* the estimated total replaces the plain total */
        var note = box.querySelector('.billing-note'); if (note) note.innerHTML = 'Your exact delivery fee is confirmed at checkout.<br>Payment methods: Cash On Delivery, Bank Transfer.';
    }

    /* ---------- visitor counts for the admin Visitors card (no cookies; see visits.js) ---------- */
    function visit(o) {
        try {
            o.phone = matchMedia('(max-width: 899px)').matches;
            fetch((window.NEWRIA_API || '') + '/api/visit', { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o) }).catch(function () {});
        } catch (e) {}
    }
    function visitSource() {
        var ua = navigator.userAgent || '', ref = '', utm = '';
        try { ref = document.referrer ? new URL(document.referrer).hostname : ''; utm = (new URLSearchParams(location.search).get('utm_source') || '').toLowerCase(); } catch (e) {}
        if (ref === location.hostname) return '';   /* moving around inside the shop */
        var t = utm + ' ' + ref;
        if (/instagram/.test(t) || /Instagram/.test(ua)) return 'instagram';
        if (/tiktok/.test(t) || /TikTok|musical_ly|Bytedance/i.test(ua)) return 'tiktok';
        if (/facebook|fb\b|messenger/.test(t) || /FBAN|FBAV/.test(ua)) return 'facebook';
        if (/whatsapp|wa\.me/.test(t)) return 'whatsapp';
        if (/google\./.test(t) || utm === 'google') return 'google';
        return t.trim() ? 'other' : 'direct';
    }
    (function firstVisit() {
        var first = false; try { first = !sessionStorage.getItem('nw_v'); sessionStorage.setItem('nw_v', '1'); } catch (e) {}
        var o = { page: 'open' }; if (first) { var s = visitSource(); if (s) o.src = s; }
        visit(o);
    })();
    /* Share this product sits on the Hide details line, at the right corner (only shown in View details) */
    function shareToRow(card) {
        var sh = card && card.querySelector('.nwe-share'), row = card && card.querySelector('.nw-cdrow');
        if (sh && row && sh.parentNode !== row) row.append(sh);
    }
    document.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('.cd-toggle'); if (t) shareToRow(t.closest('.product-display-card'));
    }, true);
    /* a product opened with View details */
    document.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('.cd-toggle'); if (!t) return;
        setTimeout(function () {
            var c = t.closest('.product-display-card'); if (!c || !c.classList.contains('cd-open')) return;
            visit({ product: ((c.dataset.brand || '') + ' ' + (c.dataset.name || '')).trim() });
        }, 0);
    }, true);

    /* ---------- email sign up (in the footer, under Follow us) ---------- */
    var signTries = 0;
    function signup() {
        if (SIGNUP.on === false || document.getElementById('nweMail')) return;
        var spot = document.querySelector('#about-us .nw-ffollow');
        if (!spot) { if (signTries++ < 20) setTimeout(signup, 500); return; }   /* the footer card is built by nw-home.js */
        var d = el('section', 'nwe-join'); d.id = 'nweMail'; d.setAttribute('aria-label', 'Email sign up');
        d.append(el('h3', '', 'Join the Newria list'), el('p', '', 'New arrivals, restocks and offers in your inbox first. Unsubscribe anytime.'));
        var f = el('form', 'nwe-join-f'), inp = el('input'), b = el('button', '', 'Join'), msg = el('small', 'nwe-join-m');
        msg.innerHTML = 'By joining you agree to get emails from Newria. See our <a href="privacy.html">Privacy Policy</a>.';
        inp.type = 'email'; inp.required = true; inp.maxLength = 160; inp.placeholder = 'Your email address'; inp.autocomplete = 'email'; inp.setAttribute('aria-label', 'Your email address'); b.type = 'submit';
        f.append(inp, b);
        f.onsubmit = async function (e) {
            e.preventDefault(); if (b.disabled) return; b.disabled = true;
            try {
                var r = await fetch((window.NEWRIA_API || '') + '/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: inp.value.trim() }) });
                var j = await r.json().catch(function () { return {}; });
                if (r.ok && j.ok) { f.remove(); msg.textContent = 'You are on the list ✨ We will be in touch with the good stuff.'; msg.classList.add('ok'); }
                else msg.textContent = j.error || 'Could not sign you up. Please try again.';
            } catch (x) { msg.textContent = 'Could not sign you up. Please check your connection.'; }
            b.disabled = false;
        };
        d.append(f, msg);
        spot.after(d);
        var cur = document.querySelector('main.page.active'); mailShown(cur && cur.id);
    }
    /* the footer card can be built again (nw-home.js): put the sign up back when that happens */
    (function watchJoin() {
        var au = document.getElementById('about-us'); if (!au || !window.MutationObserver) return;
        var t = 0; new MutationObserver(function () { if (document.getElementById('nweMail')) return; clearTimeout(t); t = setTimeout(function () { signTries = 0; signup(); }, 50); }).observe(au, { childList: true, subtree: true });
    })();

    /* the sign up box stays out of the way on the cart, checkout and order pages */
    function mailShown(id) { var m = document.getElementById('nweMail'); if (m) m.hidden = /^(cart-page|checkout-|order-)/.test(id || ''); }

    /* ---------- gift options at checkout ---------- */
    var gift = { on: false, wrap: false, hide: false, note: '' };
    window.nwGiftFee = function () { return GIFT.on !== false && gift.on && gift.wrap && GIFT.wrap > 0 ? GIFT.wrap : 0; };
    window.nwGiftChoice = function () {
        if (GIFT.on === false || !gift.on) return null;
        return { wrap: !!(gift.wrap && GIFT.wrap > 0), hide: !!(gift.hide && GIFT.hide), note: GIFT.note ? gift.note.trim().slice(0, 300) : '' };
    };
    function giftBox() {
        var form = document.getElementById('shippingForm'); if (!form || GIFT.on === false || document.getElementById('nweGift')) return;
        var save = form.querySelector('.co-save'); if (!save) return;
        var box = el('div', 'nwe-gift'); box.id = 'nweGift';
        function check(label, small, key) {
            var l = el('label', 'nwe-gift-o'), i = el('input'); i.type = 'checkbox'; i.checked = !!gift[key];
            var t = el('span'); t.append(el('span', '', label)); if (small) t.append(el('small', '', small));
            i.onchange = function () { gift[key] = i.checked; if (key === 'on') opts.hidden = !i.checked; try { updateShipSummary(); } catch (e) { } };
            l.append(i, t); return l;
        }
        var opts = el('div', 'nwe-gift-opts'); opts.hidden = !gift.on;
        if (GIFT.wrap > 0) opts.append(check('Gift wrap', 'Wrapped in Newria gift paper, ' + money(GIFT.wrap), 'wrap'));
        if (GIFT.hide !== false) opts.append(check('Hide prices', 'No prices on the packing slip', 'hide'));
        if (GIFT.note !== false) {
            var ta = el('textarea'); ta.maxLength = 300; ta.rows = 2; ta.placeholder = 'Your gift note (optional)'; ta.setAttribute('aria-label', 'Gift note'); ta.value = gift.note;
            ta.oninput = function () { gift.note = ta.value; };
            opts.append(ta);
        }
        if (!opts.childNodes.length) return;
        box.append(check('This order is a gift', '', 'on'), opts);
        save.before(box);
    }


    /* ---------- product details: delivery date and "Frequently bought together" ---------- */
    /* Working days are Monday to Friday (Delivery & Returns page). Orders after 12 noon or at the weekend leave the next working day.
       Public and Poya holidays are not known here, so the text says "usually". */
    function workAdd(d, n) { d = new Date(d); while (n > 0) { d.setDate(d.getDate() + 1); var w = d.getDay(); if (w !== 0 && w !== 6) n--; } return d; }
    function etaText() {
        var now = new Date(Date.now() + (330 + new Date().getTimezoneOffset()) * 60e3);   /* Sri Lanka time */
        var d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()), w = d0.getDay(), late = now.getHours() >= 12 || w === 0 || w === 6;
        if (late) d0 = workAdd(d0, 1);
        var f = function (d) { return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
        return (late ? 'Order now and it usually arrives by ' : 'Order today and it usually arrives by ') + f(workAdd(d0, 3)) + ' in Colombo or ' + f(workAdd(d0, 5)) + ' elsewhere in Sri Lanka';
    }
    var TOG = null, togAsk = null, byKey = null;
    function together() { if (!togAsk) togAsk = api('together').then(function (r) { TOG = (r && r.together) || {}; return TOG; }); return togAsk; }
    function cardByKey(k) {
        if (!byKey) { byKey = {}; document.querySelectorAll('main.page .product-display-card[data-id]').forEach(function (c) { var kk = keyOf(c.dataset.brand, c.dataset.name); if (!byKey[kk] && c.dataset.avail !== 'o') byKey[kk] = c.dataset.id; }); }
        return byKey[k] || '';
    }
    function details(card) {
        if (!card || !card.classList.contains('cd-open')) return;
        var info = card.querySelector('.product-info') || card;
        if (!info.querySelector('.nwe-eta')) {
            var e = el('p', 'nwe-eta'); e.append(el('span', '', '🚚'), el('span', '', etaText()));
            var g = info.querySelector('.meta-grid'); if (g) g.after(e); else info.append(e);
        }
        /* share this product: its own page on newria.com.lk (the home page if it has none yet) */
        if (!info.querySelector('.nwe-share') && window.NewriaShare && window.nwSlug) {
            var sh = el('button', 'nwe-share', 'Share this product'); sh.type = 'button';
            sh.addEventListener('click', function (ev) {
                ev.stopPropagation();
                var page = location.origin + '/products/' + nwSlug(card.dataset.brand + ' ' + card.dataset.name) + '.html', name = card.dataset.brand + ' ' + card.dataset.name;
                fetch(page, { method: 'HEAD' }).then(function (r) { return r.ok ? page : location.origin + '/'; }).catch(function () { return location.origin + '/'; })
                    .then(function (url) { NewriaShare({ url: url, text: name + ' at Newria', kind: 'product' }); });
            });
            var eta = info.querySelector('.nwe-eta'); if (eta) eta.after(sh); else info.append(sh);
        }
        shareToRow(card);
        if (info.querySelector('.nwe-tog')) return;
        var mark = el('div', 'nwe-tog'); mark.hidden = true; var rv = info.querySelector('.rv-box'); if (rv) rv.before(mark); else info.append(mark);
        together().then(function (t) {
            var ids = (t[keyOf(card.dataset.brand, card.dataset.name)] || []).map(cardByKey).filter(function (id) { return id && id !== card.dataset.id; }).slice(0, 4);
            var cards = ids.map(mini).filter(Boolean); if (!cards.length) { mark.remove(); return; }
            var r = el('div', 'nw-rail nwe-rail'); cards.forEach(function (c) { r.append(c); });
            mark.append(el('h4', '', 'Frequently bought together'), r); mark.hidden = false;
            ['click', 'touchstart'].forEach(function (ev) { mark.addEventListener(ev, function (x) { x.stopPropagation(); }, { passive: true }); });
        });
    }
    document.addEventListener('click', function (e) {
        var t = e.target.closest && e.target.closest('.cd-toggle, .rv-line'); if (!t) return;
        setTimeout(function () { details(t.closest('.product-display-card')); }, 30);
    });

    /* ---------- gift vouchers: buy one (its own page) and pay with one at checkout ---------- */
    var VON = !(X.vouchers && X.vouchers.on === false), VOUCHER = null;
    window.nwVoucherPay = function (before) { return VOUCHER ? Math.max(0, Math.min(VOUCHER.balance, before)) : 0; };
    window.nwVoucherCode = function () { return VOUCHER ? VOUCHER.code : ''; };
    function voucherBox() {
        var after = document.getElementById('coDiscount'); if (!after || !VON || document.getElementById('nweVoucher')) return;
        var w = el('div', 'co-discount nwe-voucher'); w.id = 'nweVoucher';
        var open = el('button', 'co-disc-btn', 'Use a gift voucher'); open.type = 'button';
        var form = el('div', 'co-disc-form'); form.hidden = true;
        var inp = el('input'); inp.type = 'text'; inp.placeholder = 'Gift voucher code'; inp.autocomplete = 'off'; inp.setAttribute('autocapitalize', 'characters'); inp.spellcheck = false; inp.maxLength = 24; inp.setAttribute('aria-label', 'Gift voucher code');
        var ap = el('button', 'co-disc-apply', 'Apply'); ap.type = 'button';
        var msg = el('p', 'co-disc-msg'); msg.hidden = true;
        var chip = el('div', 'co-disc-chip'); chip.hidden = true;
        form.append(inp, ap); w.append(open, form, msg, chip); after.after(w);
        open.onclick = function () { form.hidden = false; open.hidden = true; msg.hidden = true; inp.focus(); };
        function draw() {
            chip.hidden = !VOUCHER; open.hidden = !!VOUCHER || !form.hidden; if (VOUCHER) form.hidden = true;
            chip.textContent = '';
            if (VOUCHER) { var rm = el('button', '', 'Remove'); rm.type = 'button'; rm.onclick = function () { VOUCHER = null; draw(); try { renderCheckoutPayment(); } catch (e) { } }; chip.append(el('span', '', VOUCHER.code + ' · ' + money(VOUCHER.balance) + ' on this voucher'), rm); }
        }
        async function apply() {
            var code = inp.value.trim(); msg.hidden = false;
            if (!code) { msg.textContent = 'Enter your gift voucher code.'; return; }
            ap.disabled = true; msg.textContent = 'Checking…';
            var r = {}; try { r = await (await fetch((window.NEWRIA_API || '') + '/api/vouchers', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'check', code: code }) })).json(); } catch (e) { r = { error: 'Could not check the code. Please try again.' }; }
            ap.disabled = false;
            if (!r.ok) { msg.textContent = r.error || 'That gift voucher code is not valid.'; return; }
            VOUCHER = { code: r.code, balance: r.balance }; inp.value = ''; msg.hidden = true; draw();
            try { renderCheckoutPayment(); } catch (e) { }
        }
        ap.onclick = apply; inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); apply(); } };
        draw();
        window.nwVoucherForget = function () { VOUCHER = null; draw(); };
    }
    var AMOUNTS = [2500, 5000, 10000, 20000];
    function voucherPage() {
        if (!VON || document.getElementById('gift-vouchers')) return;
        var pg = el('main', 'page nwe-gv-page'); pg.id = 'gift-vouchers';
        pg.append(el('h2', 'page-title', 'Gift vouchers'));
        var wrap = el('div', 'nwe-gv');
        wrap.append(el('p', 'nwe-pdesc', 'Give the gift of Korean and global beauty. The person you give it to chooses what they love and uses the code at checkout. Vouchers last one year and can be used over several orders.'));
        var form = el('div', 'nwe-gv-card'), amt = 5000, chips = el('div', 'nwe-gv-amts');
        form.append(el('h3', '', 'Choose an amount'));
        AMOUNTS.forEach(function (a) { var b = el('button', 'nwe-gv-amt' + (a === amt ? ' on' : ''), money(a)); b.type = 'button'; b.onclick = function () { amt = a; other.value = ''; [].forEach.call(chips.children, function (x) { x.classList.toggle('on', x === b); }); }; chips.append(b); });
        var other = el('input', 'nwe-gv-in'); other.type = 'number'; other.inputMode = 'numeric'; other.min = 1000; other.max = 50000; other.step = 500; other.placeholder = 'Another amount, LKR 1,000 to 50,000';
        other.oninput = function () { [].forEach.call(chips.children, function (x) { x.classList.remove('on'); }); };
        function field(label, node) { var l = el('label', 'nwe-gv-f'); l.append(el('span', '', label), node); return l; }
        var to = el('input', 'nwe-gv-in'); to.maxLength = 60; to.placeholder = 'Their name';
        var from = el('input', 'nwe-gv-in'); from.maxLength = 60; from.placeholder = 'Your name';
        var note = el('textarea', 'nwe-gv-in'); note.maxLength = 200; note.rows = 2; note.placeholder = 'A short message (optional)';
        var phone = el('input', 'nwe-gv-in'); phone.type = 'tel'; phone.maxLength = 20; phone.placeholder = '07X XXX XXXX';
        var buy = el('button', 'co-btn nwe-gv-buy', 'Buy gift voucher'); buy.type = 'button';
        var msg = el('p', 'nwe-gv-msg'), done = el('div', 'nwe-gv-done'); done.hidden = true;
        form.append(chips, field('Or enter an amount', other), field('To', to), field('From', from), field('Message', note), field('Your phone number', phone),
            el('p', 'nwe-gv-small', 'Paid by bank transfer. Your voucher code appears in My orders as soon as the Newria team confirms your payment. Anyone with the code can use it, so share it only with the person it is for.'), buy, msg);
        buy.onclick = async function () {
            var me = typeof currentUser !== 'undefined' ? currentUser : null;
            if (!me) { msg.textContent = 'Please sign in first so we can keep your voucher safe in My orders.'; try { showPage('account-login'); } catch (e) { } return; }
            var a = other.value ? Math.round(Number(other.value)) : amt;
            if (!(a >= 1000 && a <= 50000 && a % 500 === 0)) { msg.textContent = 'Choose an amount from LKR 1,000 to LKR 50,000 in steps of 500.'; return; }
            if (!to.value.trim()) { msg.textContent = 'Please add the name of the person it is for.'; to.focus(); return; }
            buy.disabled = true; msg.textContent = 'Placing your voucher order…';
            var r = await (typeof acctApi === 'function' ? acctApi('orders', { action: 'voucherBuy', amount: a, to: to.value, from: from.value, message: note.value, phone: phone.value || me.phone || '' }) : Promise.resolve({}));
            buy.disabled = false;
            if (!r || !r.ok) { msg.textContent = (r && r.error) || 'Could not place the order. Please try again.'; return; }
            msg.textContent = ''; form.hidden = true; done.hidden = false; done.textContent = '';
            var b = (window.CHECKOUT_CONFIG || {}).bank || (typeof CHECKOUT_CONFIG !== 'undefined' ? CHECKOUT_CONFIG.bank : {}) || {};
            var dl = el('dl'); [['Bank', b.bank], ['Account name', b.accountName], ['Account no.', b.accountNumber], ['Branch', b.branch]].forEach(function (x) { if (x[1]) { dl.append(el('dt', '', x[0]), el('dd', '', x[1])); } });
            var go = el('button', 'co-btn', 'Upload my payment slip'); go.type = 'button'; go.onclick = function () { if (window.NewriaOrders) NewriaOrders.pending(r.no); };
            done.append(el('div', 'nwe-empty-ic', '🎟️'), el('h3', '', 'Thank you! Order ' + r.no),
                el('p', '', 'Please transfer ' + money(r.amount) + ' and add ' + r.no + ' to the transfer remarks. Then upload your payment slip.'), dl,
                el('p', 'nwe-gv-small', 'Your gift voucher code appears in My orders as soon as the Newria team confirms your payment.'), go);
        };
        wrap.append(form, done); pg.append(wrap);
        var anchor = document.getElementById('delivery-page'); if (anchor) anchor.after(pg); else document.body.append(pg);
    }
    voucherPage();

    /* ---------- product cards: the name, rating, volume, price and buttons sit on the same level across each row ---------- */
    var ALIGN = ['.product-name', '.rv-line', '.meta-grid', '.price-row', 'BTN', '.nw-cdrow'];
    function alignPart(card, sel) {
        var info = card.querySelector('.product-info'); if (!info) return [];
        if (sel === 'BTN') {
            var bs = [].filter.call(info.querySelectorAll('.price-row > .atr-btn, .price-row > .add-to-cart-btn'), function (b) { return b.offsetHeight; });
            if (!bs.length) return [];
            var top = Math.min.apply(null, bs.map(function (b) { return b.getBoundingClientRect().top; }));
            return bs.filter(function (b) { return b.getBoundingClientRect().top - top < 3; });
        }
        var e = info.querySelector(':scope > ' + sel) || (sel === '.nw-cdrow' ? info.querySelector(':scope > .cd-toggle') : null);
        return e && e.offsetHeight ? [e] : [];
    }
    function alignCards(root) {
        root = root || document.querySelector('main.page.active'); if (!root) return;
        /* only the cards on screen and a screen above and below: the rest are lined up as they come near */
        var vh = innerHeight || 800, near = [];
        [].forEach.call([].filter.call(root.querySelectorAll('.product-display-card'), function (c) { return !c.parentNode.classList.contains('nw-hold'); }), function (c) {
            if (!c.offsetParent) return;
            var r = c.getBoundingClientRect();
            if (r.bottom < -vh || r.top > 2 * vh) return;
            near.push(c);
        });
        near.forEach(function (c) { var d = c.querySelectorAll('[data-nwal]'); for (var i = 0; i < d.length; i++) { d[i].style.removeProperty('margin-top'); d[i].removeAttribute('data-nwal'); } });
        var rows = new Map();
        near.forEach(function (c) {
            if (c.classList.contains('cd-open')) return;
            var k = c.parentNode, top = Math.round(c.getBoundingClientRect().top + (k.scrollTop || 0));
            if (!rows.has(k)) rows.set(k, []);
            var list = rows.get(k), row = null;
            for (var j = 0; j < list.length; j++) if (Math.abs(list[j].top - top) < 4) { row = list[j]; break; }
            if (!row) { row = { top: top, cards: [] }; list.push(row); }
            row.cards.push(c);
        });
        var groups = []; rows.forEach(function (list) { list.forEach(function (r) { if (r.cards.length > 1) groups.push(r.cards); }); });
        if (!groups.length) return;
        /* a second round catches anything that moved when its neighbours moved */
        for (var round = 0; round < 3; round++) { var moved = 0;
        ALIGN.forEach(function (sel) {
            /* read everything first, then move, so the page lays out once per step */
            var moves = [];
            groups.forEach(function (cards) {
                var parts = cards.map(function (c) { var p = alignPart(c, sel); return p.length ? { els: p, y: p[0].getBoundingClientRect().top - c.getBoundingClientRect().top } : null; });
                var max = Math.max.apply(null, parts.map(function (p) { return p ? p.y : -1; }));
                parts.forEach(function (p) { if (p && max - p.y > 0.5) p.els.forEach(function (e) { moves.push([e, parseFloat(getComputedStyle(e).marginTop) || 0, max - p.y]); }); });
            });
            moved += moves.length;
            moves.forEach(function (m) { m[0].style.setProperty('margin-top', (m[1] + m[2]).toFixed(1) + 'px', 'important'); m[0].setAttribute('data-nwal', ''); });
        });
        if (!moved) break; }
        if (alignMo) alignMo.takeRecords();
    }
    window.nwAlignCards = alignCards;
    var alignT = 0;
    /* once more when late parts of the page (photos, stock lines) have settled */
    var lateT = [];
    function later() { lateT.forEach(clearTimeout); lateT = [250, 700, 1600].map(function (ms) { return setTimeout(function () { alignCards(); }, ms); }); }
    function alignSoon(ms) { clearTimeout(alignT); alignT = setTimeout(function () { alignCards(); }, ms || 80); }
    /* gift vouchers page: only the help line under it, no About Us or footer dropdowns */
    /* the browser tab shows the page you are on, for example "Serums | Newria" */
    var HOME_TITLE = 'Newria | Korean and global skincare in Sri Lanka';
    function tabTitle() {
        var a = document.querySelector('main.page.active'); if (!a) return;
        if (a.id === 'home') { document.title = HOME_TITLE; return; }
        var h = a.querySelector('.page-title, h1, h2'), t = h ? h.textContent.replace(/\s+/g, ' ').trim() : '';
        if (a.id === 'account-profile') t = 'My account';
        else if (a.id === 'search-results-page') t = 'Search';
        else if (a.id === 'order-confirmation') t = 'Order placed';
        document.title = t ? t + ' | Newria' : HOME_TITLE;
    }
    function gvFoot() { var a = document.querySelector('main.page.active'); document.body.classList.toggle('nw-gv-on', !!a && a.id === 'gift-vouchers'); }
    if (typeof window.showPage === 'function') {
        var _show = window.showPage;
        window.showPage = function (id) { var r = _show.apply(this, arguments); visit({ page: String(id || '') }); gvFoot(); tabTitle(); alignSoon(30); later(); if (window.nwBrandLogos) { setTimeout(nwBrandLogos, 400); setTimeout(nwBrandLogos, 1500); } return r; };
    }
    addEventListener('resize', function () { alignSoon(150); });
    addEventListener('scroll', function () { alignSoon(120); }, { passive: true });
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.product-display-card')) alignSoon(60); }, true);
    var alignMo = window.MutationObserver && new MutationObserver(function (recs) {
        var page = document.querySelector('main.page.active'); if (!page) return;
        for (var i = 0; i < recs.length; i++) {
            var t = recs[i].target;
            if (t.nodeType !== 1) t = t.parentNode;
            if (t && page.contains(t) && (t.closest('.product-display-card') || (t.querySelector && t.querySelector('.product-display-card')))) { alignSoon(120); return; }
        }
    });
    if (alignMo) alignMo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden'] });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { alignSoon(50); });
    /* product photos that load late change a card's height, so line the row up again */
    document.addEventListener('load', function (e) { var t = e.target; if (t && t.tagName === 'IMG' && t.closest('.product-display-card')) { var a = document.querySelector('main.page.active'); if (a && a.contains(t)) alignSoon(120); } }, true);
    document.addEventListener('error', function (e) { var t = e.target; if (t && t.tagName === 'IMG' && t.closest('.product-display-card')) alignSoon(120); }, true);

    /* ---------- brand tiles: when a brand has no logo file in images/logos/, use the logo from the moving brand bar ---------- */
    (function () {
        var M = { 'beauty-of-joseon': '9847fbb8f3', cosrx: '05246ed078', skin1004: 'b54505d64a', anua: '635261c81c', 'dr-althea': 'c74e5410c7', laneige: 'e1999af3d4',
            medicube: '3c8225e35a', torriden: '45f7171afd', 'round-lab': '6df6b34488', mixsoon: '5c62e100d5', mediheal: '680ad6be18', belif: '28c79da50f',
            'haruharu-wonder': 'bfcdd42371', manyo: 'fa59bb56c2', 'ma-nyo': 'fa59bb56c2', 'huda-beauty': 'd1d42cc282', elf: '06abe9cd78' };
        var slug = function (t) { return String(t || '').toLowerCase().replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); };
        /* each brand tile: its logo file in images/logos/ (named like the brand, e.g. round-lab.png), else the moving bar logo, else its letters */
        function fill() {
            document.querySelectorAll('.filter-card .fc-ico.fc-brand:not(.has-logo):not([data-nwlogo])').forEach(function (ico) {
                if (!ico.offsetParent) return;   /* only tiles on the page being looked at, so hidden pages do not load pictures */
                var h = ico.parentNode.querySelector('h4'), k = slug(h && h.textContent); if (!k) return;
                var im = ico.querySelector('img.fc-logo');
                if (im && !im.complete) return;   /* its own logo file is still loading */
                ico.setAttribute('data-nwlogo', '');
                var tries = [];
                if (!im) {
                    var k2 = slug(String(h.textContent).replace(/['’:.]/g, ''));   /* e.g. burts-bees, loreal-paris, manyo */
                    tries.push('images/logos/' + k2 + '.png'); if (k2 !== k) tries.push('images/logos/' + k + '.png');
                }
                var L = (window.NW_PICS || {}).l; if (L) tries = tries.filter(function (u) { return L[u.slice(13)]; });   /* only logos that exist */
                if (M[k]) tries.push('media/' + M[k] + '.png');
                if (!tries.length) return;
                if (!im) { im = new Image(); im.className = 'fc-logo'; im.alt = ''; im.decoding = 'async'; ico.appendChild(im); }
                var n = 0;
                im.onload = function () { ico.classList.add('has-logo'); };
                im.onerror = function () { n++; if (n < tries.length) im.src = tries[n]; else { im.remove(); ico.classList.remove('has-logo'); } };
                im.src = tries[0];
            });
        }
        addEventListener('load', function () { setTimeout(fill, 300); setTimeout(fill, 2500); });
        document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[onclick*="-brand\')"]')) setTimeout(fill, 400); }, true);
        window.nwBrandLogos = fill;
    })();

    /* ---------- start ---------- */
    /* best sellers and star ratings: asked for as soon as this file runs, so the home rows are ready when the page appears */
    var api = function (p) { return fetch((window.NEWRIA_API || '') + '/api/' + p).then(function (r) { return r.json(); }).catch(function () { return {}; }); };
    var facts = window.nwFacts || Promise.all([api('stock'), api('reviews')]);
    var factsIn = false; facts.then(function () { factsIn = true; });
    var idle = window.requestIdleCallback ? function (f) { requestIdleCallback(f, { timeout: 2000 }); } : function (f) { setTimeout(f, 200); };
    function start() {
        /* the open page and the home page first; every other page's cards a moment later, when the phone is free */
        var cur = document.querySelector('main.page.active'), home = document.getElementById('home');
        [home, cur].forEach(function (r, i) { if (r && !(i && r === home)) { offerCards(r); expiry(r); } });
        reprice(); if (!factsIn) homeRows(); signup(); giftBox(); voucherBox(); brandBox(); crumbs(); checkoutHelp(); gvFoot(); tabTitle(); alignSoon(100);
        pruneEmpty(); setTimeout(pruneEmpty, 2500);
        try { renderCart(); } catch (e) { }
        brandStrip();
        idle(function () { offerCards(); expiry(); });
        return facts.then(function (x) { sold = (x[0] && x[0].sold) || {}; RATE = (x[1] && x[1].summary) || {}; homeRows(); rateHome(); setTimeout(rateHome, 1500); });
    }
    /* cards for brand and type pages are copied in when a page first opens, and search builds its own */
    var pages = document.querySelectorAll('main.page');
    if (window.MutationObserver) {
        var watch = new MutationObserver(function (ms) {
            ms.forEach(function (m) { if (m.target.classList.contains('active')) { mailShown(m.target.id); if (/^checkout-/.test(m.target.id)) holdCart(m.target.id === 'checkout-details'); else if (!/^order-/.test(m.target.id)) letGoHold(); if (m.target.id === 'order-confirmation' && window.nwVoucherForget) nwVoucherForget(); setTimeout(function () { offerCards(m.target); expiry(m.target); if (m.target.id === 'cart-page') reprice(); if (m.target.id === 'search-results-page') emptySearch(); }, 60); } });
        });
        pages.forEach(function (p) { watch.observe(p, { attributes: true, attributeFilter: ['class'] }); });
        var rl = document.getElementById('searchResultsList');
        if (rl) new MutationObserver(function () { offerCards(rl); expiry(rl); emptySearch(); rl.querySelectorAll('.product-display-card.cd-open').forEach(details); }).observe(rl, { childList: true });
    }
    /* build as soon as the page is read (after the other files have set up their parts) and let the loading screen wait for it */
    var ready = new Promise(function (ok) {
        var go = function () { var p; try { p = start(); } catch (e) { console.error(e); } Promise.resolve(p).then(ok, ok); };
        if (document.readyState === 'loading' || document.readyState === 'interactive') document.addEventListener('DOMContentLoaded', go); else go();
    });
    if (window.nwBootWait) nwBootWait(ready);
})();
