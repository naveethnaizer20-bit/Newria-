/* Shows what the owner changed in the Admin dashboard: Categories, Page layout, Website words and Latest news (window.NEWRIA_SHOP.site).
   With nothing changed there, this file leaves the website exactly as it is. Loaded early, before the product lists and menus are used. */
(function () {
    'use strict';
    var S = (window.NEWRIA_SHOP || {}).site || {}, HIDE = S.hide || {}, NAMES = S.names || {}, CATS = S.cats || [], SORT = S.sort || {}, OFF = S.off || {}, BLOCKS = S.blocks || [], WORDS = S.words || {}, NEWS = S.news || {};
    var TOP = ['skincare-category', 'lipcare-category', 'haircare-category', 'bodycare-category', 'supplements-category', 'learn-page'];
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function $(i) { return document.getElementById(i); }
    function all(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
    function to(n) { var m = /showPage\('([^']+)'\)/.exec((n && n.getAttribute('onclick')) || ''); return m ? m[1] : ''; }
    /* Shop sun care, Shop SPF picks */
    function shopName(n) { return 'Shop ' + n.replace(/^[A-Z](?=[a-z])/, function (c) { return c.toLowerCase(); }); }
    function go(id) { return "showPage('" + id + "')"; }
    /* listed things first, in the owner's order; anything new keeps its usual place after them */
    function sorted(list, key, order) {
        if (!order || !order.length) return list.slice();
        var at = {}; order.forEach(function (k, i) { at[k] = i; });
        return list.map(function (x, i) { var k = key(x); return { x: x, a: k in at ? at[k] : 1e4 + i }; }).sort(function (a, b) { return a.a - b.a; }).map(function (o) { return o.x; });
    }
    function reorder(nodes, order) {
        if (!nodes.length || !order || !order.length) return;
        var mark = document.createComment(''), p = nodes[0].parentNode; p.insertBefore(mark, nodes[0]);
        sorted(nodes, function (n) { return n._k || to(n); }, order).forEach(function (n) { p.insertBefore(n, mark); }); mark.remove();
    }

    /* ---------- categories ---------- */
    var TREE = { top: [], kids: {}, names: {} };   /* everything the website has, also what is hidden: used by Admin > Categories */
    function note(list, id, name) { if (!id) return; if (list.indexOf(id) < 0) list.push(id); if (name && !TREE.names[id]) TREE.names[id] = name.trim(); }
    function survey() {
        TOP.forEach(function (id) { var t = document.querySelector('.desk-banners .db-tile[onclick*="' + go(id) + '"] h3'); note(TREE.top, id, t ? t.textContent : ''); });
        all('main.page').forEach(function (pg) {
            var c = all(':scope > .filter-grid > .filter-card[onclick]', pg); if (!c.length) return;
            var k = TREE.kids[pg.id] = TREE.kids[pg.id] || [];
            c.forEach(function (n) { var h = n.querySelector('h4'); note(k, to(n), h ? h.textContent : ''); });
        });
    }
    function cut() {
        if (!Object.keys(HIDE).length) return;
        all('#deskNav button[onclick], .filter-card[onclick], .desk-banners .db-tile[onclick], .category-cards .card[onclick]').forEach(function (n) {
            if (!HIDE[to(n)]) return;
            var w = n.classList.contains('dn-link') ? n.closest('.dn-item') : n.classList.contains('dn-head') ? n.closest('.dn-group') : n; if (w) w.remove();
        });
        all('#deskNav .dn-group').forEach(function (g) { if (!g.querySelector('.dn-subs button')) g.remove(); });
    }
    function rename() {
        Object.keys(NAMES).forEach(function (id) {
            var n = NAMES[id], old = TREE.names[id];
            all('#deskNav button[onclick*="' + go(id) + '"]').forEach(function (b) { b.textContent = n; });
            all('.filter-card[onclick*="' + go(id) + '"] h4').forEach(function (h) { h.textContent = n; });
            all('.desk-banners .db-tile[onclick*="' + go(id) + '"]').forEach(function (t) { t.querySelector('h3').textContent = n; var b = t.querySelector('.db-btn'); if (b && id !== 'learn-page') b.textContent = shopName(n); });
            var pg = $(id), t = pg && pg.querySelector('.page-title'); if (t) t.textContent = n;
            if (old) all('.nwe-crumb button, .nwe-crumb b').forEach(function (b) { if (b.textContent.trim().toLowerCase() === old.toLowerCase() && (b.tagName === 'B' ? b.closest('.page').id === id : true)) b.textContent = n; });
        });
    }
    var LISTS = window.NW_SITE_LISTS = {};
    var ICO = '<svg viewBox="0 0 48 48" fill="none" stroke="#4a3b42" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="6" y="6" width="16" height="16" rx="5" fill="#f7a8b8"/><rect x="26" y="6" width="16" height="16" rx="5" fill="#a9cdea"/><rect x="6" y="26" width="16" height="16" rx="5" fill="#fbe7cc"/><rect x="26" y="26" width="16" height="16" rx="5" fill="#b9d8bd"/></svg>';
    function build() {
        var after = $('supplements-category'), boxes = document.querySelector('.desk-banners'), nav = $('deskNav');
        CATS.forEach(function (c) {
            var pg = el('main', 'page nw-ownpage'); pg.id = c.id;
            var cr = el('nav', 'nwe-crumb'); cr.setAttribute('aria-label', 'You are here');
            var up = c.into && (TREE.names[c.into] || (CATS.filter(function (x) { return x.id === c.into; })[0] || {}).name);
            [['Home', 'home']].concat(up ? [[NAMES[c.into] || up, c.into]] : []).forEach(function (x) { var b = el('button', '', x[0]); b.type = 'button'; b.onclick = function () { showPage(x[1]); }; cr.append(b, el('span', '', '›')); });
            cr.append(el('b', '', c.name)); pg.append(cr, el('h2', 'page-title', c.name)); if (c.text) pg.append(el('p', 'nwe-pdesc', c.text));
            if (after) { after.after(pg); after = pg; } else document.body.append(pg);
            LISTS[c.id] = c.ids.slice(); TREE.names[c.id] = c.name;
            if (c.home && boxes) {
                var t = el('div', 'db-tile db-own db-' + c.id), tx = el('div', 'db-text'); t.setAttribute('role', 'button'); t.tabIndex = 0; t.setAttribute('onclick', go(c.id)); t.style.background = c.bg;
                tx.append(el('h3', '', c.name)); if (c.text) tx.append(el('p', '', c.text.length > 80 ? c.text.slice(0, 78).replace(/\s+\S*$/, '') + '…' : c.text)); tx.append(el('span', 'db-btn', shopName(c.name)));
                var im = el('div', 'db-imgs'), ba = el('div', 'batch on');
                ['body-lotion', 'lip-serum', 'hair-serum'].forEach(function (s) { var i = el('img', 'cut a-mid'); i.src = 'media/cat/' + s + '.svg'; i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; ba.append(i); });
                im.append(ba); t.append(tx, im); boxes.append(t);
            }
            if (c.menu && nav) { var it = el('div', 'dn-item'), l = el('button', 'dn-link dn-plain', c.name); l.type = 'button'; l.setAttribute('onclick', go(c.id)); it.append(l); nav.append(it); }
            if (!c.home && !c.menu && !c.into) return;
        });
        /* categories inside another category: a box on its page and a line in its menu */
        CATS.forEach(function (c) {
            var host = c.into && $(c.into); if (!host || c.into === c.id) return;
            var g = host.querySelector(':scope > .filter-grid');
            if (!g) { g = el('div', 'filter-grid'); (host.querySelector('.nwe-pdesc') || host.querySelector('.page-title')).after(g); }
            var f = el('div', 'filter-card'), ic = el('span', 'fc-ico'); ic.innerHTML = ICO; f.setAttribute('onclick', go(c.id)); f.append(ic, el('h4', '', c.name), el('span', 'fc-count', c.ids.length + (c.ids.length === 1 ? ' product' : ' products'))); g.append(f);
            if (!nav) return;
            var line = el('button', '', c.name); line.type = 'button'; line.setAttribute('onclick', go(c.id));
            var h = nav.querySelector('.dn-head[onclick*="' + go(c.into) + '"]'), k = nav.querySelector('.dn-link[onclick*="' + go(c.into) + '"]');
            if (h) h.parentNode.querySelector('.dn-subs').append(line); else if (k && k.parentNode.querySelector('.dn-foot')) { line.className = 'dn-x'; k.parentNode.querySelector('.dn-foot').prepend(line); }
        });
    }
    function order() {
        if (SORT.top) {
            reorder(all('.desk-banners > .db-tile[onclick]'), SORT.top);
            var its = all('#deskNav > .dn-item'); its.forEach(function (n) { n._k = to(n.querySelector('.dn-link')); }); reorder(its, SORT.top);
        }
        Object.keys(SORT).forEach(function (id) {
            if (id === 'top' || id.indexOf('page:') === 0) return;
            reorder(all('main[id="' + id + '"] > .filter-grid > .filter-card[onclick]'), SORT[id]);
            var h = document.querySelector('#deskNav .dn-head[onclick*="' + go(id) + '"]'), l = document.querySelector('#deskNav .dn-link[onclick*="' + go(id) + '"]');
            if (h) reorder(all('.dn-subs > button', h.parentNode), SORT[id]);
            else if (l) { var gs = all('.dn-group', l.parentNode); gs.forEach(function (n) { n._k = to(n.querySelector('.dn-head')); }); reorder(gs, SORT[id]); reorder(all('.dn-foot > button', l.parentNode), SORT[id]); }
        });
        /* a different number of boxes: each row still fills the whole width */
        var bx = document.querySelector('.desk-banners'); if (bx) bx.classList.toggle('db-flow', all('.db-tile', bx).length !== 6 || !!SORT.top);
    }
    survey(); build(); survey(); cut(); rename(); order();

    /* ---------- page layouts ---------- */
    /* the sections of each page: [key, name, what it is on the page] */
    var DEF = {
        'home': [['banner', 'Banner'], ['tabs', 'Best Sellers, New Arrivals and Offers'], ['kits', 'Routine Kits'], ['cats', 'Shop by category'], ['routine', 'Create your own routine'], ['tiktok', 'Seen on TikTok'], ['news', 'Latest news'], ['why', 'Why shop with Newria'], ['account', 'More with a Newria account'],
            ['brands', 'Our brands'], ['reco', 'Recommended products'], ['recent', 'Recently viewed'], ['weather', 'Weather and daily tip'], ['help', 'Not sure where to start?'], ['marquee', 'Moving brand names']],
        'account-profile': [['ai', 'My Newria AI'], ['tools', 'My skincare tools'], ['routine', 'My routine'], ['guide', 'First week guide and running low reminders'],
            ['tile-nwCatName', 'Box: Her name'], ['tile-nwWardrobe', 'Box: Wardrobe'], ['tile-nwStickers', 'Box: Sticker pack'], ['tile-nwShelf', 'Box: My shelf'], ['tile-nwGuard', 'Box: Allergy guard'], ['tile-nwDiaryCard', 'Box: Skin diary'], ['tile-nwBuddy', 'Box: Routine buddy'], ['tile-nwShare', 'Box: Share my routine'], ['tile-nwYear', 'Box: Newria recap']],
        'learn-page': [['intro', 'Short introduction', '.learn-intro'], ['steps', 'Steps and layering guide', '#learnTabs,#learnSkin,#learnSlide'], ['which', 'Not sure which step a product is?', '.learn-sub,#learnTexture'], ['size', 'Choosing a size', '.size-note']],
        'routine-page': [['intro', 'Short introduction', '.myr-intro'], ['make', 'Create a routine', '.myr-card'], ['saved', 'Saved routines', '.myr-sub,#myrSaved']],
        'delivery-page': [['info', 'Delivery and returns information', '.dr-wrap']],
        'gift-vouchers': [['form', 'Buy a gift voucher', '.nwe-gv'], ['help', 'Need help with your order?', '.nwe-help']],
        'foot': [['about', 'About Us'], ['get', 'Get in touch and follow us'], ['story', 'Read our story'], ['discover', 'Discover links'], ['shipping', 'Shipping links'], ['policies', 'Store Policies links']]
    };
    var SHOP = [['desc', 'Short description', '.nwe-pdesc'], ['main', 'Boxes or products']];
    var OFF0 = { home: ['brands', 'reco', 'recent', 'weather', 'help', 'marquee'] };
    function offOf(p) { return OFF[p] || OFF0[p] || []; }
    function isOff(p, k) { return offOf(p).indexOf(k) >= 0; }
    function blocksOf(p) { return BLOCKS.filter(function (b) { return b.page === p; }); }
    function goTo(d) { if (/^https:/.test(d)) window.open(d, '_blank', 'noopener'); else if ($(d)) showPage(d); }
    /* a section the owner made: title, words, picture, products and a button */
    function block(b) {
        var old = $(b.id); if (old) return old;
        var s = el('section', 'nw-sec sb' + (b.photo ? ' sb-pic' : '')); s.id = b.id; if (b.bg) { s.classList.add('sb-bg'); s.style.background = b.bg; }
        var w = el('div', 'sb-words'); if (b.title) w.append(el('h2', '', b.title)); if (b.text) w.append(el('p', '', b.text));
        if (b.photo) { var im = el('img', 'sb-img'); im.src = b.photo; im.alt = b.title || ''; im.loading = 'lazy'; im.decoding = 'async'; s.append(im); }
        if (b.to && b.btn) { var bt = el('button', 'sb-btn', b.btn); bt.type = 'button'; bt.onclick = function () { goTo(b.to); }; w.append(bt); }
        if (w.firstChild) s.append(w);
        if (b.ids && b.ids.length) {
            var r = el('div', 'nw-rail sb-rail'), by = {}; try { searchProducts.forEach(function (p, i) { var id = p.card.dataset.id; if (!(id in by)) by[id] = i; }); } catch (e) { }
            b.ids.forEach(function (id) {
                var i = by[id]; if (i == null) return; var p = searchProducts[i], ph = p.card.querySelector('.product-photo');
                var c = el('button', 'nw-card'), m = el('img'); c.type = 'button'; m.alt = ''; m.loading = 'lazy'; m.src = ph ? ph.getAttribute('src') : 'media/photo-coming-soon.webp'; m.onerror = function () { m.onerror = null; m.src = 'media/photo-coming-soon.webp'; };
                c.append(m, el('small', '', p.brand), el('span', '', p.name), el('b', '', 'LKR ' + Number(p.card.dataset.price || 0).toLocaleString('en-US'))); c.onclick = function () { openProductResult(i); }; r.append(c);
            });
            r.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true }); if (r.firstChild) s.append(r);
        }
        return s;
    }
    /* units: [{ key, els }]. Adds the owner's sections and returns [{ key, els, on }] in the owner's order */
    function arrange(page, units) {
        var u = units.concat(blocksOf(page).map(function (b) { return { key: b.id, els: [block(b)] }; }));
        return sorted(u, function (x) { return x.key; }, SORT['page:' + page]).map(function (x) { return { key: x.key, els: x.els, on: !isOff(page, x.key) }; });
    }
    function changed(p) { return !!(OFF[p] || SORT['page:' + p] || blocksOf(p).length); }
    function pages() {
        var ids = {}; Object.keys(OFF).concat(Object.keys(SORT).filter(function (k) { return k.indexOf('page:') === 0; }).map(function (k) { return k.slice(5); }), BLOCKS.map(function (b) { return b.page; })).forEach(function (p) { ids[p] = 1; });
        Object.keys(ids).forEach(function (p) {
            var pg = $(p); if (!pg || p === 'home' || p === 'account-profile' || p === 'foot') return;
            var def = DEF[p], top = pg.querySelector(':scope > .page-title') || pg.firstElementChild;
            if (def) {
                arrange(p, def.map(function (d) { return { key: d[0], els: all(d[2].split(',').map(function (q) { return ':scope > ' + q; }).join(','), pg) }; })).forEach(function (x) { x.els.forEach(function (e) { e.classList.toggle('sb-off', !x.on); top.after(e); top = e; }); });
                return;
            }
            /* shop pages: products load as the page opens, so sections under them sit in their own holder right after the page */
            var below = null, past = false;
            arrange(p, SHOP.map(function (d) { return { key: d[0], els: d[2] ? all(':scope > ' + d[2], pg) : [] }; })).forEach(function (x) {
                if (x.key === 'main') { past = true; if (!x.on) pg.classList.add('sb-nomain'); return; }
                x.els.forEach(function (e) {
                    e.classList.toggle('sb-off', !x.on);
                    if (!past) { top.after(e); top = e; } else { if (!below) { below = el('div', 'sb-below'); pg.after(below); } below.append(e); }
                });
            });
        });
    }
    function foot() {
        var a = $('about-us'), ft = $('nwFoot'); if (!a) return;
        if (ft) [].forEach.call(ft.querySelectorAll('.nw-fcols > .nw-fcol'), function (c) { var t = (c.querySelector('h3') || {}).textContent || ''; c.dataset.k = c.classList.contains('nw-fstory') ? 'story' : /discover/i.test(t) ? 'discover' : /shipping/i.test(t) ? 'shipping' : /polic/i.test(t) ? 'policies' : ''; });
        var h = a.querySelector(':scope > h2'), p = h && a.querySelector(':scope > p:not(.policy-copy)');
        if (WORDS.aboutt && h) h.textContent = WORDS.aboutt; if (WORDS.about && p) p.textContent = WORDS.about;
        [].forEach.call(document.querySelectorAll('#nwPromise .nw-pr'), function (d, i) { var t = WORDS['pr' + (i + 1) + 't'], x = WORDS['pr' + (i + 1)]; if (t) d.querySelector('h3').textContent = t; if (x) d.querySelector('p').textContent = x; });
        if (ft) { var tg = ft.querySelector('.nw-ftag'), hr = ft.querySelectorAll('.nw-fhours span'); if (WORDS.tag && tg) tg.textContent = WORDS.tag; if (WORDS.h1 && hr[0]) hr[0].textContent = WORDS.h1; if (WORDS.h2 && hr[1]) hr[1].textContent = WORDS.h2; }
        if (!changed('foot')) return;
        [h, a.querySelector('.about-divider'), p].forEach(function (n) { if (n) n.classList.toggle('sb-off', isOff('foot', 'about')); });
        if (ft) {
            var g = ft.querySelector('.nw-fbrand'), cols = ft.querySelector('.nw-fcols'); if (g) g.classList.toggle('sb-off', isOff('foot', 'get'));
            if (cols) { var cs = [].slice.call(cols.querySelectorAll(':scope > .nw-fcol')); cs.forEach(function (c) { c._k = c.dataset.k; c.classList.toggle('sb-off', isOff('foot', c.dataset.k)); }); reorder(cs, SORT['page:foot']); }
        }
        var first = a.firstChild; blocksOf('foot').forEach(function (b) { var n = block(b); if (n.parentNode !== a) a.insertBefore(n, first); n.classList.toggle('sb-off', isOff('foot', b.id)); });
        reorder(blocksOf('foot').map(function (b) { var n = $(b.id); n._k = b.id; return n; }), SORT['page:foot']);
    }

    /* ---------- latest news ---------- */
    function newsKey(n) { return n.id || n.brand || String(n.title || '').replace(/[^\w:. &'+!()-]/g, '').slice(0, 60); }
    function newsHide(l) { return NEWS.hide && NEWS.hide.length ? l.filter(function (n) { return NEWS.hide.indexOf(newsKey(n)) < 0; }) : l; }
    function newsOrder(l) { return sorted((NEWS.own || []).filter(function (n) { return (NEWS.hide || []).indexOf(n.id) < 0; }).concat(l), newsKey, NEWS.order); }

    window.NWSite = { data: S, tree: TREE, def: DEF, shop: SHOP, off0: OFF0, offOf: offOf, isOff: isOff, arrange: arrange, changed: changed, blocks: blocksOf, block: block, sorted: sorted, foot: foot, newsKey: newsKey, newsHide: newsHide, newsOrder: newsOrder, goTo: goTo, to: to, top: TOP };
    document.addEventListener('DOMContentLoaded', function () { survey(); cut(); rename(); order(); pages(); foot(); });
    addEventListener('load', function () { try { var v = sessionStorage.getItem('nw_see'); if (v) { sessionStorage.removeItem('nw_see'); if ($(v)) setTimeout(function () { showPage(v); }, 400); } } catch (e) { } });   /* See this page, in Admin > Page layout */
})();
