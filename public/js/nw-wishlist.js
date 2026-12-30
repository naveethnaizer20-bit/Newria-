/* Wishlist: a bookmark on every product and in brand stories, and the list behind the icon beside Log out. */
(function () {
    'use strict';
    var SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z"/></svg>';
    var pop, list;
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function me() { try { return currentUser; } catch (e) { return null; } }
    function store() { return 'nwWish:' + (me() ? (me().id || me().email) : 'guest'); }
    /* the same product has a card on several pages, so the list goes by brand and name, not by card */
    function kk(x) { return (String(x.brand) + '|' + String(x.name)).toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9|]/g, ''); }
    function uniq(a) { var seen = {}; return a.filter(function (x) { var k = kk(x); return seen[k] ? false : (seen[k] = 1); }); }
    function read() { try { return uniq(JSON.parse(localStorage.getItem(store())) || []); } catch (e) { return []; } }
    function write(a) { try { localStorage.setItem(store(), JSON.stringify(a)); } catch (e) {} }
    var has = function (id) { if (!read().length) return false; var p = info(id), k = p && kk(p); return read().some(function (x) { return x.id === id || kk(x) === k; }); };
    function card(id) { return document.querySelector('.page .product-display-card[data-id="' + CSS.escape(id) + '"]'); }
    function info(id) {
        var c = card(id); if (!c) return null; var img = c.querySelector('img.product-photo');
        return { id: id, brand: c.dataset.brand, name: c.dataset.name, price: c.dataset.price, img: img ? img.getAttribute('src') : '' };
    }
    function paint(b, on) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Remove from wishlist' : 'Add to wishlist'); }
    function button(id, cls) { var b = el('button', 'nw-wish ' + cls); b.type = 'button'; b.dataset.wish = id; b.innerHTML = SVG; paint(b, false); return b; }
    function refresh(root) {
        var on = {}, ids = {}; read().forEach(function (x) { on[kk(x)] = 1; ids[x.id] = 1; });
        (root || document).querySelectorAll('.nw-wish[data-wish]').forEach(function (b) {
            var c = b.closest('.product-display-card'), p = c ? { brand: c.dataset.brand, name: c.dataset.name } : info(b.dataset.wish);
            paint(b, !!ids[b.dataset.wish] || !!(p && on[kk(p)]));
        });
    }
    /* logged-in customers: the list lives on their account; this device keeps a copy */
    var pending = 0, latest = 0;
    async function api(action, ids) {
        try {
            var r = await fetch((window.NEWRIA_API || '') + '/api/notify', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'wish-' + action, ids: ids }) });
            var d = r.ok ? await r.json() : null;
            return d && Array.isArray(d.ids) ? d.ids : null;
        } catch (e) { return null; }
    }
    function guest() { try { return JSON.parse(localStorage.getItem('nwWish:guest')) || []; } catch (e) { return []; } }
    async function sync(change, id) {
        if (!me()) return;
        var key = store(), turn = ++latest;
        /* what was saved before logging in moves to the account */
        var early = change ? [] : guest().map(function (x) { return x.id; });
        pending++;
        var ids = await api(change || (early.length ? 'add' : 'list'), change ? [id] : early);
        pending--;
        if (!ids || store() !== key || turn !== latest || pending) return;
        if (early.length) { try { localStorage.removeItem('nwWish:guest'); } catch (e) {} }
        var had = read();
        write(uniq(ids.map(function (i) { return info(i) || had.find(function (x) { return x.id === i; }); }).filter(Boolean)));
        refresh(); count(); if (pop && !pop.hidden) render();
    }
    function toggle(id) {
        var a = read(), me2 = info(id), i = a.findIndex(function (x) { return x.id === id || (me2 && kk(x) === kk(me2)); });
        if (i > -1) { id = a[i].id; a.splice(i, 1); } else if (me2) a.unshift(me2);
        write(a); refresh(); count(); if (pop && !pop.hidden) render();
        sync(i > -1 ? 'remove' : 'add', id);
    }
    function decorate(root) {
        root.querySelectorAll('.product-display-card[data-id]').forEach(function (c) {
            if (NWCard.isLean(c)) return;
            mark(c);
        });
        refresh(root);
    }
    function mark(c) {
            var b = c.querySelector('.nw-wish') || button(c.dataset.id, 'on-card'), tg = c.querySelector('.cd-toggle');
            if (tg && !tg.parentNode.classList.contains('nw-cdrow')) {
                /* the bookmark shares the "View details / Hide details" line, at the right corner */
                var row = el('div', 'nw-cdrow'); tg.parentNode.insertBefore(row, tg); row.append(tg, b);
            } else if (!b.parentNode) (c.querySelector('.product-info') || c).append(b);
    }
    /* cloned cards keep the button, so one listener for the whole page does the work */
    window.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('.nw-wish[data-wish]'); if (!b) return;
        e.preventDefault(); e.stopPropagation(); toggle(b.dataset.wish);
    }, true);

    function count() {
        var b = document.getElementById('pfWishBtn'); if (!b) return;
        var n = b.querySelector('.nw-wish-n'), k = read().length;
        if (!k) { if (n) n.remove(); return; }
        if (!n) { n = el('span', 'nw-wish-n'); b.append(n); }
        n.textContent = k > 99 ? '99+' : k;
    }
    function shut() { if (pop) pop.hidden = true; }
    function render() {
        var a = read(); list.textContent = '';
        if (!a.length) list.append(el('p', 'nw-wl-empty', 'Your wishlist is empty. Tap the bookmark on any product to save it here.'));
        a.forEach(function (s) {
            var p = info(s.id) || s, row = el('div', 'nw-wl-item'), im = el('img'), t = el('div', 'nw-wl-text'), acts = el('div', 'nw-wl-acts');
            im.src = p.img; im.alt = ''; im.loading = 'lazy';
            t.append(el('small', '', p.brand), el('b', '', p.name), el('span', '', 'LKR ' + Number(p.price).toLocaleString('en-US')));
            var add = el('button', 'nw-wl-add', 'Add to cart'); add.type = 'button';
            add.onclick = function () { var c = card(s.id), x = c && c.querySelector('.add-to-cart-btn'); if (x) { x.click(); add.textContent = 'Added ✓'; } };
            var view = el('button', 'nw-wl-view', 'View'); view.type = 'button';
            view.onclick = function () { shut(); if (window.nwOpenProduct) window.nwOpenProduct(s.id); };
            var rm = el('button', 'nw-wl-rm', 'Remove'); rm.type = 'button'; rm.onclick = function () { toggle(s.id); };
            acts.append(add, view, rm); t.append(acts); row.append(im, t); list.append(row);
        });
    }
    function open() {
        if (!pop) {
            pop = el('div'); pop.id = 'nwWishBox';
            var box = el('section', 'nw-wl'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Wishlist');
            var h = el('div', 'nw-wl-head'), x = el('button', 'nw-wl-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close wishlist'); x.onclick = shut;
            h.append(el('h3', '', 'My wishlist'), x); list = el('div', 'nw-wl-list'); box.append(h, list); pop.append(box); document.body.append(pop);
            pop.onclick = function (e) { if (e.target === pop) shut(); };
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
        }
        render(); pop.hidden = false; sync();
    }
    var out = document.querySelector('#pfCard .pf-power');
    if (out) {
        var w = el('button', 'pf-ico pf-wish'); w.type = 'button'; w.id = 'pfWishBtn'; w.setAttribute('aria-label', 'My wishlist'); w.innerHTML = SVG;
        w.onclick = open; out.parentNode.insertBefore(w, out.nextSibling);
    }
    /* brand stories: the bookmark sits with the heart and Share */
    window.nwWishStory = function (id, acts, before) { var b = button(id, 'on-story'); paint(b, has(id)); acts.insertBefore(b, before.nextSibling); };
    /* only the open page gets its bookmarks now; every other page gets them when it opens */
    NWCard.later(function (c) { mark(c); refresh(c); });
    decorate(document.querySelector('.page.active') || document.body); count();
    var watch = new MutationObserver(function (m) { m.forEach(function (x) { if (x.target.classList.contains('active')) { setTimeout(function () { decorate(x.target); count(); if (x.target.id === 'account-profile') sync(); }, 60); } else shut(); }); });
    document.querySelectorAll('.page').forEach(function (p) { watch.observe(p, { attributes: true, attributeFilter: ['class'] }); });
    sync();
    var last = store();
    setInterval(function () { if (store() !== last) { last = store(); refresh(); count(); shut(); sync(); } }, 1500);
})();
