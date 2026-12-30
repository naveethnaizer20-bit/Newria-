
/* Create your own routine: build AM and PM routines for skincare, lipcare, haircare and body care, plus supplements, and save as many as you like on this device */
(function () {
    var page = document.getElementById('routine-page'); if (!page || typeof searchProducts === 'undefined') return;
    var KEY = 'newria_routines', SEC = { am: 'Skincare AM', pm: 'Skincare PM', lam: 'Lipcare AM', lpm: 'Lipcare PM', ham: 'Haircare AM', hpm: 'Haircare PM', bam: 'Body care AM', bpm: 'Body care PM', sup: 'Supplements' }, mem = null;
    var KEYS = Object.keys(SEC), CAT = { am: 'skin', pm: 'skin', lam: 'lip', lpm: 'lip', ham: 'hair', hpm: 'hair', bam: 'body', bpm: 'body', sup: 'supp' };
    var PARTS = { skin: ['am', 'pm'], lip: ['lam', 'lpm'], hair: ['ham', 'hpm'], body: ['bam', 'bpm'], supp: ['sup'] };
    function catOf(pg) { return /(^|-)lip/.test(pg) ? 'lip' : /(^|-)hair/.test(pg) ? 'hair' : /(^|-)body/.test(pg) ? 'body' : /(^|-)supp/.test(pg) ? 'supp' : ''; }
    function total(r) { return KEYS.reduce(function (n, k) { return n + (r[k] || []).length; }, 0); }
    function blank(r) { KEYS.forEach(function (k) { if (!r[k]) r[k] = []; }); return r; }
    var $ = function (id) { return document.getElementById(id); };
    function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
    var cat = null;
    function catalog() {
        if (cat) return cat; cat = new Map();
        document.querySelectorAll('.product-display-card[data-id]').forEach(function (c) {
            var id = c.dataset.id, pg = c.closest('.page'), p = cat.get(id);
            if (!p) { var ph = c.querySelector('.product-photo'); p = { id: id, name: c.dataset.name, brand: c.dataset.brand, price: Number(c.dataset.price) || 0, img: ph ? ph.getAttribute('src') : '', cat: 'skin' }; cat.set(id, p); }
            if (pg && catOf(pg.id)) p.cat = catOf(pg.id);
        });
        return cat;
    }
    function load() { try { var v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.map(blank) : []; } catch (e) { return mem || []; } }
    function store(list) { mem = list; try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }
    var draft, sec = 'am';
    function fresh() { draft = blank({ id: null, name: '' }); }
    fresh();
    function msg(t, err) { var m = $('myrMsg'); m.textContent = t || ''; m.className = 'myr-msg' + (err ? ' err' : ''); }
    function thumb(p) { var im = h('img'); im.alt = ''; im.loading = 'lazy'; im.src = p.img; im.onerror = function () { im.style.visibility = 'hidden'; }; return im; }
    function money(p) { return 'LKR ' + p.price.toLocaleString(); }
    function openProduct(p) {
        var idx = searchProducts.findIndex(function (e) { var ph = e.card.querySelector('.product-photo'); return ph && p.img && ph.getAttribute('src') === p.img; });
        if (idx < 0) idx = searchProducts.findIndex(function (e) { return e.name === p.name && e.brand === p.brand; });
        if (idx >= 0) openProductResult(idx);
    }
    function renderTabs() {
        document.querySelectorAll('#myrTabs button').forEach(function (b) {
            var k = b.dataset.sec, n = draft[k].length; b.classList.toggle('on', k === sec);
            b.textContent = SEC[k] + (n ? ' (' + n + ')' : '');
        });
    }
    function renderSteps() {
        var box = $('myrSteps'); box.textContent = ''; var list = draft[sec], c = catalog();
        if (!list.length) box.append(h('div', 'myr-empty', 'Nothing in ' + SEC[sec] + ' yet. Add your first step below.'));
        list.forEach(function (id, i) {
            var p = c.get(id); if (!p) return;
            var row = h('div', 'myr-row'), tx = h('div', 'myr-tx'), ctl = h('div', 'myr-ctl');
            tx.append(h('small', '', p.brand), h('b', '', p.name), h('span', 'myr-type', kind(p).label), h('em', '', money(p)));
            [['\u2191', -1, 'Move up'], ['\u2193', 1, 'Move down'], ['\u00d7', 0, 'Remove']].forEach(function (a) {
                var b = h('button', '', a[0]); b.type = 'button'; b.setAttribute('aria-label', a[2]);
                b.onclick = function () {
                    if (!a[1]) list.splice(i, 1); else { var j = i + a[1]; if (j < 0 || j >= list.length) return; var t = list[i]; list[i] = list[j]; list[j] = t; }
                    refresh();
                }; ctl.append(b);
            });
            row.append(h('i', '', String(i + 1)), thumb(p), tx, ctl); box.append(row);
        });
    }
    function renderPicker() {
        var box = $('myrList'); box.textContent = ''; var q = ($('myrSearch').value || '').toLowerCase().trim().split(/\s+/).filter(Boolean), n = 0;
        catalog().forEach(function (p) {
            if (p.cat !== CAT[sec]) return; if (draft[sec].indexOf(p.id) > -1) return;
            var hay = (p.brand + ' ' + p.name).toLowerCase(); if (q.some(function (w) { return hay.indexOf(w) < 0; })) return;
            if (++n > 80) return;
            var b = h('button', 'myr-pick'), tx = h('div', 'myr-tx'); b.type = 'button';
            tx.append(h('small', '', p.brand), h('b', '', p.name), h('em', '', money(p)));
            b.append(thumb(p), tx, h('span', 'plus', '+'));
            b.onclick = function () { draft[sec].push(p.id); msg(''); refresh(); }; box.append(b);
        });
        if (!n) box.append(h('div', 'myr-none', 'No products found.'));
    }
    function refresh() { renderTabs(); renderSteps(); if (!$('myrPicker').hidden) renderPicker(); }
    document.querySelectorAll('#myrTabs button').forEach(function (b) { b.onclick = function () { sec = b.dataset.sec; $('myrSearch').value = ''; refresh(); }; });
    $('myrAddBtn').onclick = function () { var p = $('myrPicker'); p.hidden = !p.hidden; if (!p.hidden) { renderPicker(); p.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } };
    $('myrDone').onclick = function () { $('myrPicker').hidden = true; };
    $('myrSearch').oninput = renderPicker;
    $('myrReset').onclick = function () { fresh(); $('myrName').value = ''; $('myrPicker').hidden = true; msg(''); sec = 'am'; refresh(); };
    $('myrSave').onclick = function () {
        if (!total(draft)) return msg('Add at least one product before saving.', true);
        var list = load(), name = ($('myrName').value || '').trim() || ('My routine ' + (list.length + 1));
        var r = { id: draft.id || Date.now().toString(36), name: name, ts: Date.now() };
        KEYS.forEach(function (k) { r[k] = inOrder(draft[k]); });
        var at = list.findIndex(function (x) { return x.id === r.id; });
        if (at > -1) list[at] = r; else list.unshift(r);
        var ok = store(list); fresh(); $('myrName').value = ''; $('myrPicker').hidden = true; sec = 'am'; refresh(); renderSaved();
        msg(ok ? 'Routine saved. You can find it below.' : 'Saved for this visit only. Your browser is not allowing saving.', !ok);
        askCalendar(r);
        var s = $('myrSaved'); if (s && s.scrollIntoView) s.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    /* with the customer's permission, put the saved routine on the skincare calendar and turn on reminders */
    function askCalendar(r) {
        var old = document.getElementById('myrCal'); if (old) old.remove();
        if (!window.NewriaCalendar) return;
        var c = catalog(), pick = function (ids) { return ids.map(function (id) { var p = c.get(id); return p ? { b: p.brand, n: p.name } : null; }).filter(Boolean); };
        var box = h('div', 'myr-cal'); box.id = 'myrCal';
        box.append(h('p', '', 'Add “' + r.name + '” to your skincare calendar? Newria AI will remind you of your morning and night steps when you visit.'));
        var row = h('div', 'myr-calbtns'), yes = h('button', 'myr-save', 'Yes, add and remind me'), no = h('button', 'myr-ghost', 'No thanks'); yes.type = no.type = 'button';
        yes.onclick = function () {
            var join = function (ks) { return ks.reduce(function (a, k) { return a.concat(r[k] || []); }, []); };
            NewriaCalendar.addRoutine(pick(join(['am', 'lam', 'ham', 'bam', 'sup'])), pick(join(['pm', 'lpm', 'hpm', 'bpm'])), [], true);
            box.textContent = ''; box.append(h('p', '', typeof currentUser !== 'undefined' && currentUser ? 'Added to your skincare calendar with reminders 📅 You can see it on your profile.' : 'Added 📅 Log in to see it in your skincare calendar on your profile.'));
        };
        no.onclick = function () { box.remove(); };
        row.append(yes, no); box.append(row); $('myrMsg').after(box);
    }
    function renderSaved() {
        var box = $('myrSaved'); box.textContent = ''; var list = load(), c = catalog();
        if (!list.length) return box.append(h('div', 'myr-nosaved', 'Routines you save will appear here.'));
        list.forEach(function (r) {
            var card = h('article', 'myr-saved'), head = h('header'), t = h('div'), btns = h('div', 'btns');
            var n = total(r);
            t.append(h('h4', '', r.name), h('small', '', n + (n === 1 ? ' product' : ' products') + ' \u00b7 ' + new Date(r.ts).toLocaleDateString()));
            var ed = h('button', '', 'Edit'), del = h('button', 'del', 'Delete'); ed.type = del.type = 'button';
            ed.onclick = function () {
                draft = { id: r.id, name: r.name }; KEYS.forEach(function (k) { draft[k] = (r[k] || []).slice(); }); $('myrName').value = r.name; sec = KEYS.find(function (k) { return draft[k].length; }) || 'am';
                refresh(); msg('Editing "' + r.name + '". Press Save routine to keep your changes.'); window.scrollTo({ top: 0, behavior: 'smooth' });
            };
            del.onclick = function () {
                if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'Tap again to delete'; setTimeout(function () { del.dataset.sure = ''; del.textContent = 'Delete'; }, 3000); return; }
                store(load().filter(function (x) { return x.id !== r.id; })); if (draft.id === r.id) { fresh(); $('myrName').value = ''; refresh(); } renderSaved();
            };
            btns.append(ed, del); head.append(t, btns); card.append(head);
            KEYS.forEach(function (k) {
                if (!r[k].length) return; var g = h('div', 'myr-group ' + k); g.append(h('h5', '', SEC[k]));
                inOrder(r[k]).forEach(function (id, i) {
                    var p = c.get(id); if (!p) return; var b = h('button', 'myr-item'), tx = h('div', 'myr-tx'); b.type = 'button';
                    tx.append(h('small', '', p.brand), h('b', '', p.name), h('span', 'myr-type', kind(p).label), h('em', '', money(p)));
                    b.append(h('span', 'n', String(i + 1)), thumb(p), tx); b.onclick = function () { openProduct(p); }; g.append(b);
                });
                card.append(g);
            });
            box.append(card);
        });
    }
    /* step order + category label */
    var ORDER = {
        skin: [[/spf|sunscreen|\bsun\b/i, 'Sunscreen', 13], [/sleeping/i, 'Sleeping mask', 12], [/\beye\b.*serum/i, 'Eye serum', 9], [/\beye\b/i, 'Eye cream', 9],
            [/cleansing (oil|balm)/i, 'Cleansing oil', 1], [/cleans|foam/i, 'Cleanser', 2], [/\bpad\b/i, 'Toner pad', 3], [/toner/i, 'Toner', 4], [/\bmist\b/i, 'Face mist', 5], [/essence/i, 'Essence', 6],
            [/serum/i, 'Serum', 7], [/ampoule/i, 'Ampoule', 7], [/mask/i, 'Mask', 8], [/cream|lotion|moistur|balm/i, 'Moisturiser', 10]],
        lip: [[/scrub/i, 'Lip scrub', 1], [/serum|treatment/i, 'Lip treatment', 2], [/\boil\b/i, 'Lip oil', 3], [/mask/i, 'Lip mask', 6], [/tint/i, 'Tinted balm', 5], [/./, 'Lip balm', 4]],
        hair: [[/shampoo/i, 'Shampoo', 1], [/conditioner/i, 'Conditioner', 2], [/mask/i, 'Hair mask', 3], [/oil|serum|treatment/i, 'Hair treatment', 4], [/./, 'Styling', 5]],
        body: [[/wash|soap|shower/i, 'Wash', 1], [/scrub/i, 'Scrub', 2], [/lotion|cream|milk|butter|oil/i, 'Moisturiser', 3], [/mouth|tooth|oral/i, 'Oral care', 4]],
        supp: [[/collagen/i, 'Collagen', 2], [/glutathione|gluta/i, 'Glutathione', 3], [/./, 'Vitamins', 1]]
    };
    var NAME = { skin: 'Skincare', lip: 'Lipcare', hair: 'Haircare', body: 'Body care', supp: 'Supplement' };
    function kind(p) {
        var hit = ORDER[p.cat].find(function (x) { return x[0].test(p.name); });
        return hit ? { label: hit[1], rank: hit[2] } : { label: NAME[p.cat], rank: 10 };
    }
    function step(id) { var p = catalog().get(id); return p ? kind(p).rank : 99; }
    function inOrder(ids) { return ids.slice().sort(function (a, b) { return step(a) - step(b); }); }

    /* "Add to routine" beside every Add to cart button */
    var fromRoutine = false;
    function atr(c) { var b = h('button', 'atr-btn', 'Add to routine'); b.type = 'button'; c.after(b); }
    document.querySelectorAll('.add-to-cart-btn').forEach(function (c) { if (!c.closest('.product-display-card')) atr(c); });
    NWCard.each(function (card) { card.querySelectorAll('.add-to-cart-btn').forEach(atr); });
    document.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('.atr-btn'); if (!b) return;
        e.preventDefault(); e.stopPropagation();
        choose(b.closest('.product-display-card').dataset.id);
    }, true);
    function choose(id) {
        var p = catalog().get(id); if (!p) return;
        var parts = PARTS[p.cat], part = parts[0], o = h('div'), box = h('div'); o.id = 'nwAdd'; o.append(box);
        function btn(t, f, c) { var x = h('button', c || '', t); x.type = 'button'; x.onclick = f; return x; }
        function done(text) { box.replaceChildren(h('h3', '', text), btn('Done', function () { o.remove(); })); }
        function add(target) {
            var list = load(), r = list.find(function (x) { return x.id === target.id; });
            if (!r) { r = target; list.unshift(r); }
            if ((r[part] || (r[part] = [])).indexOf(id) < 0) r[part] = inOrder(r[part].concat(id));
            r.ts = Date.now();
            var ok = store(list);
            if (draft.id === r.id && draft[part].indexOf(id) < 0) { draft[part].push(id); refresh(); }
            renderSaved(); done(ok ? 'Added to ' + r.name : 'Added for this visit only');
        }
        box.append(h('h3', '', 'Add to routine'), h('p', '', p.brand + ': ' + p.name));
        if (parts.length > 1) {
            var tabs = h('div', 'atr-parts');
            parts.forEach(function (k, i) {
                tabs.append(btn(SEC[k], function () { part = k; tabs.querySelectorAll('button').forEach(function (x) { x.classList.toggle('alt', x.textContent !== SEC[k]); }); }, i ? 'alt' : ''));
            });
            box.append(tabs);
        }
        if (fromRoutine) box.append(btn('The routine I’m building now', function () {
            if (draft[part].indexOf(id) < 0) draft[part].push(id);
            sec = part; refresh(); done('Added to your new steps');
        }));
        load().forEach(function (r) { box.append(btn(r.name, function () { add(r); }, 'alt')); });
        var name = h('input', 'myr-name'); name.maxLength = 40; name.placeholder = 'New routine name'; name.setAttribute('aria-label', 'New routine name');
        box.append(name, btn('Create routine and add', function () {
            add(blank({ id: Date.now().toString(36), name: name.value.trim() || 'My routine ' + (load().length + 1) }));
        }), btn('Cancel', function () { o.remove(); }, 'alt'));
        o.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
        document.body.append(o);
    }

    /* searching from the routine page shows only Add to routine */
    function setFrom(v) { fromRoutine = v; document.body.classList.toggle('from-routine', v); }
    document.addEventListener('focusin', function (e) {
        if (e.target.matches('input.search-bar, #searchInput, .desk-search-slot input, header input')) setFrom(page.classList.contains('active') || (fromRoutine && !!document.querySelector('.page.active #searchResultsSub')));
    });
    new MutationObserver(function () {
        if (!fromRoutine) return;
        var a = document.querySelector('.page.active');
        if (fromRoutine && a && a !== page && !a.querySelector('#searchResultsSub')) setFrom(false);
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });

    refresh(); renderSaved();
    if ('MutationObserver' in window) new MutationObserver(function () { if (page.classList.contains('active')) renderSaved(); }).observe(page, { attributes: true, attributeFilter: ['class'] });
})();
