/* Admin screens that change the website itself: Categories, Page layout, Latest news and Website words.
   Loaded only when the owner opens one of them. Everything is checked again and saved by the server (sitedit.js). */
(function () {
    'use strict';
    var K = window.NWAdminKit, W = window.NWSite, el = K.el, api = K.api;
    var COLOURS = [['#dbe6f0', 'Blue'], ['#f3dbe0', 'Pink'], ['#e2dcf3', 'Lilac'], ['#f6dfd0', 'Peach'], ['#f7eab0', 'Yellow'], ['#dfe8df', 'Green'], ['#f4e7d6', 'Cream']];
    function small(t, fn, label) { var x = el('button', 'ord-btn small alt', t); x.type = 'button'; x.onclick = fn; if (label) x.setAttribute('aria-label', label); return x; }
    function big(t, alt) { var x = el('button', 'ord-btn' + (alt ? ' alt' : ''), t); x.type = 'button'; return x; }
    function note() { var m = el('p', 'ad-err'); m.setAttribute('aria-live', 'polite'); return m; }
    function field(box, label, value, max, area) {
        var w = el('label', 'ad-field'), i = el(area ? 'textarea' : 'input', 'bd-find'); if (area) { i.rows = area; i.style.resize = 'vertical'; } else i.type = 'text';
        i.maxLength = max; i.value = value || ''; i.style.width = '100%'; w.append(el('small', '', label), i); box.append(w); return i;
    }
    function check(box, label, on) { var w = el('label', 'sa-check'), i = el('input'); i.type = 'checkbox'; i.checked = !!on; w.append(i, el('span', '', label)); box.append(w); return i; }
    function move(list, i, d) { var j = i + d; if (j < 0 || j >= list.length) return false; list.splice(j, 0, list.splice(i, 1)[0]); return true; }
    function arrows(name, i, n, fn) {
        var a = el('div', 'sa-move'), u = small('↑', function () { fn(-1); }, 'Move up ' + name), d = small('↓', function () { fn(1); }, 'Move down ' + name);
        u.disabled = i <= 0; d.disabled = i >= n - 1; a.append(u, d); return a;
    }
    function copy(o) { return JSON.parse(JSON.stringify(o)); }

    /* ---------- choosing products ---------- */
    var byId = null;
    function names() { if (!byId) { byId = {}; searchProducts.forEach(function (p) { var id = p.card.dataset.id; if (!byId[id]) byId[id] = p.brand + ' · ' + p.name; }); } return byId; }
    function idsOn(pid) {
        var set = {}, out = []; function add(i) { if (!set[i] && names()[i]) { set[i] = 1; out.push(i); } }
        var pg = document.getElementById(pid); if (pg) pg.querySelectorAll('.product-display-card[data-id]').forEach(function (c) { add(c.dataset.id); });
        ((window.NW_IDS || {})[pid] || []).concat((window.NW_MORE || {})[pid] || []).forEach(add); return out;
    }
    function shopPages() { return [].filter.call(document.querySelectorAll('main.page[id]'), function (p) { return /^(products|brand)-/.test(p.id) && p.querySelector('.page-title') && idsOn(p.id).length; }); }
    function place(id) { return /lip/.test(id) ? 'Lipcare' : /hair/.test(id) ? 'Haircare' : /body/.test(id) ? 'Body care' : /supp/.test(id) ? 'Supplements' : 'Skincare'; }
    function picker(box, ids, max, bulk, changed) {
        var find = el('input', 'bd-find'), hits = el('div', 'nwb-hits'), count = el('small'), chosen = el('div', 'sa-chips');
        find.type = 'search'; find.placeholder = 'Type a product or brand name to add it'; find.setAttribute('aria-label', 'Find a product');
        function draw() {
            count.textContent = ids.length ? ids.length + (ids.length === 1 ? ' product chosen' : ' products chosen') : 'No products chosen yet';
            chosen.textContent = '';
            ids.slice(0, 60).forEach(function (id) { chosen.append(small((names()[id] || id) + ' ×', function () { ids.splice(ids.indexOf(id), 1); draw(); changed(); }, 'Remove ' + (names()[id] || id))); });
            if (ids.length > 60) chosen.append(el('small', '', 'and ' + (ids.length - 60) + ' more'));
            if (ids.length > 1) chosen.append(small('Remove all', function () { ids.length = 0; draw(); changed(); }));
        }
        function add(list) { list.forEach(function (i) { if (ids.length < max && ids.indexOf(i) < 0) ids.push(i); }); draw(); changed(); }
        find.oninput = function () {
            hits.textContent = ''; var w = find.value.toLowerCase().split(/\s+/).filter(Boolean); if (!w.length) return;
            Object.keys(names()).filter(function (id) { var t = names()[id].toLowerCase(); return ids.indexOf(id) < 0 && w.every(function (q) { return t.indexOf(q) >= 0; }); }).slice(0, 6)
                .forEach(function (id) { hits.append(small('+ ' + names()[id], function () { add([id]); find.oninput(); })); });
        };
        box.append(el('b', '', 'Products'), count, find, hits);
        if (bulk) {
            var s = el('select', 'bd-find'); s.style.width = '100%'; s.setAttribute('aria-label', 'Add every product from a page'); s.append(new Option('Or add every product from a page…', ''));
            shopPages().forEach(function (p) { s.append(new Option((/^brand-/.test(p.id) ? 'Brand · ' : '') + place(p.id) + ' · ' + p.querySelector('.page-title').textContent.trim() + ' (' + idsOn(p.id).length + ')', p.id)); });
            s.onchange = function () { if (s.value) add(idsOn(s.value)); s.value = ''; }; box.append(s);
        }
        box.append(chosen); draw();
    }
    function colours(box, value, none, fn) {
        var r = el('div', 'sa-cols'); box.append(el('small', '', 'Colour'), r);
        (none ? [['', 'White']] : []).concat(COLOURS).forEach(function (c) { var b = el('button', 'sa-col' + (c[0] === value ? ' on' : '')); b.type = 'button'; b.style.background = c[0] || '#fff'; b.setAttribute('aria-label', c[1]); b.setAttribute('aria-pressed', c[0] === value); b.onclick = function () { r.querySelectorAll('.sa-col').forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', false); }); b.classList.add('on'); b.setAttribute('aria-pressed', true); fn(c[0]); }; r.append(b); });
    }
    async function start(title, sub) {
        var b = K.open(title, sub); K.night(b); b.classList.add('sa');
        var r = await api('orders', { action: 'siteGet' }); if (!r || !r.ok) { K.aErr(b, r); return null; }
        return { b: b, site: r.site };
    }
    async function send(part, value, msg, btns) {
        btns.forEach(function (x) { x.disabled = true; }); msg.textContent = 'Saving…';
        var r = await api('orders', { action: 'siteSave', part: part, value: value });
        btns.forEach(function (x) { x.disabled = false; });
        msg.textContent = r && r.ok ? 'Saved. It shows when the page is next loaded.' : (r && r.error) || 'Could not save. Please try again.';
        return r && r.ok ? r.site : null;
    }

    /* ================= Categories ================= */
    async function cats() {
        var o = await start('Categories', 'Add, remove, rename and move the categories. Changes show on the homepage, in the menu and on every page.'); if (!o) return;
        var st = { cats: copy(o.site.cats), hide: copy(o.site.hide), names: copy(o.site.names), sort: {} }, T = W.tree, at = ['top'], edit = null;
        Object.keys(o.site.sort).forEach(function (k) { if (k.indexOf('page:') !== 0) st.sort[k] = o.site.sort[k].slice(); });
        var body = el('div'), msg = note(), save = big('Save categories');
        function own(id) { return st.cats.filter(function (c) { return c.id === id; })[0]; }
        function nm(id) { var c = own(id); return c ? c.name : st.names[id] || T.names[id] || id; }
        function touch(t) { msg.textContent = t || 'Press Save categories to keep this change.'; }
        function list(p) {
            var l = p === 'top' ? T.top.concat(st.cats.filter(function (c) { return c.home || c.menu; }).map(function (c) { return c.id; })) : (T.kids[p] || []).concat(st.cats.filter(function (c) { return c.into === p; }).map(function (c) { return c.id; }));
            l = l.filter(function (x, i) { return l.indexOf(x) === i && (!/^cat-/.test(x) || own(x)); });
            return W.sorted(l, function (x) { return x; }, st.sort[p]);
        }
        function form(c, isNew) {
            var f = el('div', 'x-card sa-form'), d = copy(c); f.append(el('b', '', isNew ? 'New category' : 'Edit ' + c.name));
            var n = field(f, 'Name', d.name, 50), t = field(f, 'Short description (optional)', d.text, 300, 2);
            colours(f, d.bg, false, function (v) { d.bg = v; });
            f.append(el('small', '', 'Where it shows')); var h = check(f, 'A box in Shop by category on the homepage', d.home), m = check(f, 'The menu at the top of every page', d.menu);
            var s = el('select', 'bd-find'); s.style.width = '100%'; s.setAttribute('aria-label', 'Inside another category'); s.append(new Option('Not inside another category', ''));
            W.top.filter(function (x) { return x !== 'learn-page'; }).forEach(function (id) { s.append(new Option('Inside ' + nm(id), id)); (T.kids[id] || []).filter(function (k) { return T.kids[k] && !/-brand$/.test(k); }).forEach(function (k) { s.append(new Option('Inside ' + nm(id) + ' › ' + nm(k), k)); }); });
            st.cats.forEach(function (x) { if (x.id !== c.id && x.into !== c.id) s.append(new Option('Inside ' + x.name, x.id)); }); s.value = d.into || ''; f.append(s);
            picker(f, d.ids, 600, true, function () { });
            var er = note(), ok = big(isNew ? 'Add this category' : 'Done'), no = big('Cancel', true), a = el('div', 'nwb-acts');
            ok.onclick = function () {
                d.name = n.value.trim(); d.text = t.value.trim(); d.home = h.checked; d.menu = m.checked; d.into = s.value;
                if (!d.name) { er.textContent = 'Type a name for the category.'; return; }
                if (!d.home && !d.menu && !d.into) { er.textContent = 'Choose at least one place where it shows.'; return; }
                if (isNew) st.cats.push(d); else st.cats[st.cats.indexOf(c)] = d; edit = null; draw();
                touch((isNew ? '“' + d.name + '” is ready. ' : '') + 'Press Save categories to show it on the website.' + (d.home && isNew ? ' You can then add its pictures in Category pictures.' : ''));
            };
            no.onclick = function () { edit = null; draw(); }; a.append(ok, no); f.append(er, a); return f;
        }
        function draw() {
            body.textContent = ''; var p = at[at.length - 1], l = list(p);
            if (at.length > 1) { var cr = el('div', 'nwb-acts'); cr.append(small('‹ Back', function () { at.pop(); edit = null; draw(); })); body.append(cr); }
            body.append(el('b', 'sa-where', at.map(function (x) { return x === 'top' ? 'Main categories' : nm(x); }).join(' › ')));
            if (edit) { body.append(form(edit.c, edit.isNew)); return; }
            var add = big('+ Add a category', true); add.onclick = function () { edit = { isNew: true, c: { id: 'cat-' + Math.random().toString(36).slice(2, 10).replace(/[^a-z0-9]/g, '0') + '00', name: '', text: '', bg: '#f3dbe0', ids: [], home: p === 'top', menu: p === 'top', into: p === 'top' ? '' : p } }; draw(); }; body.append(add);
            l.forEach(function (id, i) {
                var c = own(id), off = !!st.hide[id], r = el('div', 'x-card sa-row' + (off ? ' off' : '')), w = el('div', 'sa-mid'), acts = el('div', 'nwb-acts');
                w.append(el('b', '', nm(id)), el('small', '', off ? 'Removed from the website' : c ? 'Your category, ' + c.ids.length + (c.ids.length === 1 ? ' product' : ' products') : T.kids[id] ? T.kids[id].length + ' boxes inside' : 'On the website'));
                if (c) acts.append(small('Edit', function () { edit = { c: c }; draw(); }, 'Edit ' + c.name));
                else if (!/^brand-/.test(id)) acts.append(small('Rename', function () {
                    var v = prompt('New name for ' + nm(id) + ' (leave empty for the website’s own name)', nm(id)); if (v === null) return; v = v.trim().slice(0, 50);
                    if (!v || v === T.names[id]) delete st.names[id]; else st.names[id] = v; draw(); touch();
                }, 'Rename ' + nm(id)));
                if (T.kids[id] || st.cats.some(function (x) { return x.into === id; })) acts.append(small('Open', function () { at.push(id); draw(); }, 'See what is inside ' + nm(id)));
                if (c) acts.append(small('Delete', function () { if (!confirm('Delete the category “' + c.name + '”? Its products stay in the shop.')) return; st.cats.splice(st.cats.indexOf(c), 1); st.cats.forEach(function (x) { if (x.into === id) { x.into = ''; if (!x.home && !x.menu) x.home = true; } }); draw(); touch(); }, 'Delete ' + c.name));
                else acts.append(small(off ? 'Put back' : 'Remove', function () { if (off) delete st.hide[id]; else st.hide[id] = 1; draw(); touch(); }, (off ? 'Put back ' : 'Remove ') + nm(id)));
                w.append(acts); r.append(w, arrows(nm(id), i, l.length, function (d) { if (move(l, i, d)) { st.sort[p] = l; draw(); touch(); } })); body.append(r);
            });
            if (!l.length) body.append(el('p', 'nwb-none', 'Nothing here yet.'));
            if (st.sort[p] && st.sort[p].length) { var u = small('Usual order again', function () { delete st.sort[p]; draw(); touch(); }); body.append(u); }
        }
        save.onclick = async function () { if (edit) { touch('Finish the category you are editing first.'); return; } var s = await send('cats', st, msg, [save]); if (s) { st.cats = copy(s.cats); draw(); } };
        draw();
        o.b.append(el('p', 'ord-sub', 'Removing a category takes it off the menus, boxes and pages. Its products stay in the shop and in search. You can put it back at any time.'), body, K.bar(msg, save));
    }

    /* ================= Page layout ================= */
    async function layout() {
        var o = await start('Page layout', 'Choose a page, then move, hide or add sections.'); if (!o) return;
        var site = o.site, page = 'home', st, edit = null, dirty = false, body = el('div'), msg = note(), save = big('Save this page'), back = big('Use the website’s own layout', true), see = big('See this page', true);
        var file = el('input'), want = null; file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
        var sel = el('select', 'bd-find'); sel.style.width = '100%'; sel.setAttribute('aria-label', 'Page');
        function group(name, list) { var g = el('optgroup'); g.label = name; list.forEach(function (x) { g.append(new Option(x[1], x[0])); }); if (list.length) sel.append(g); }
        function titled(p) { return [p.id, ((p.querySelector('.page-title') || {}).textContent || p.id).trim()]; }
        group('Main pages', [['home', 'Homepage'], ['account-profile', 'Customer profile'], ['learn-page', 'Learn & Layer'], ['routine-page', 'Create your own routine'], ['delivery-page', 'Delivery & Returns'], ['gift-vouchers', 'Gift vouchers'], ['foot', 'Bottom of every page']].filter(function (x) { return x[0] === 'foot' || document.getElementById(x[0]); }));
        var shop = [].filter.call(document.querySelectorAll('main.page[id]'), function (p) { return p.querySelector('.page-title') && (/^(products|brand|cat)-/.test(p.id) || /-(skin-type|product-type|lip-type|brand|category)$/.test(p.id)); });
        group('Category pages', shop.filter(function (p) { return /-category$|^cat-/.test(p.id); }).map(titled));
        group('Lists inside the categories', shop.filter(function (p) { return /-(skin-type|product-type|lip-type|brand)$/.test(p.id); }).map(function (p) { return [p.id, place(p.id) + ' · ' + titled(p)[1]]; }));
        group('Product pages', shop.filter(function (p) { return /^products-/.test(p.id); }).map(function (p) { return [p.id, place(p.id) + ' · ' + titled(p)[1]]; }));
        group('Brand pages', shop.filter(function (p) { return /^brand-/.test(p.id); }).map(function (p) { return [p.id, titled(p)[1] + ' · ' + place(p.id)]; }));
        function touch(t) { dirty = true; msg.textContent = t || 'Press Save this page to keep this change.'; }
        function load() {
            var def = W.def[page] || W.shop, off = site.off[page] || W.off0[page] || [], mine = site.blocks.filter(function (b) { return b.page === page; }).map(copy);
            var units = def.map(function (d) { return { key: d[0], name: d[1] }; }).concat(mine.map(function (b) { return { key: b.id, b: b }; }));
            st = { units: W.sorted(units, function (u) { return u.key; }, site.sort['page:' + page]), off: off.slice() }; dirty = false; edit = null; msg.textContent = ''; draw();
        }
        function fixed(u) { return u.key === 'banner' || u.key.indexOf('tile-') === 0 || (page === 'foot' && (u.key === 'about' || u.key === 'get')); }
        function form(b, isNew) {
            var f = el('div', 'x-card sa-form'), d = copy(b); f.append(el('b', '', isNew ? 'New section' : 'Edit your section'));
            var t = field(f, 'Title', d.title, 80), x = field(f, 'Words', d.text, 1200, 4);
            var pv = el('div'), pic = small('', function () { want = function (u) { d.photo = u; show(); }; file.click(); }), er = note();
            function show() { pv.textContent = ''; if (d.photo) { var i = el('img', 'sa-pic'); i.src = d.photo; i.alt = ''; pv.append(i, small('Remove picture', function () { d.photo = ''; show(); })); } pic.textContent = d.photo ? 'Change picture' : 'Add a picture'; }
            show(); want = null; f.append(el('small', '', 'Picture (optional)'), pv, pic);
            colours(f, d.bg, true, function (v) { d.bg = v; });
            var bt = field(f, 'Button words (optional)', d.btn, 30), s = el('select', 'bd-find'), url = field(f, 'Or a web address that starts with https://', /^https:/.test(d.to) ? d.to : '', 400);
            s.style.width = '100%'; s.setAttribute('aria-label', 'What the button opens'); s.append(new Option('The button opens…', '')); [].forEach.call(sel.options, function (q) { if (q.value !== 'foot') s.append(new Option(q.text, q.value)); }); s.append(new Option('Cart', 'cart-page')); s.value = /^https:/.test(d.to) ? '' : d.to || ''; url.parentNode.before(s);
            picker(f, d.ids, 24, false, function () { });
            var ok = big(isNew ? 'Add this section' : 'Done'), no = big('Cancel', true), a = el('div', 'nwb-acts');
            ok.onclick = function () {
                d.title = t.value.trim(); d.text = x.value.trim(); d.btn = bt.value.trim(); d.to = url.value.trim() || s.value;
                if (!d.title && !d.text && !d.photo && !d.ids.length) { er.textContent = 'Write something, add a picture or choose products.'; return; }
                if (d.btn && !d.to) { er.textContent = 'Choose what the button opens.'; return; }
                if (isNew) { var i = page === 'home' ? 1 : 0; st.units.splice(i, 0, { key: d.id, b: d }); } else edit.u.b = d;
                edit = null; draw(); touch((isNew ? 'Section added at the top. Move it where you like, then press' : 'Press') + ' Save this page.');
            };
            no.onclick = function () { edit = null; draw(); }; a.append(ok, no); f.append(er, a); f._er = er; return f;
        }
        function draw() {
            body.textContent = '';
            if (edit) { body.append(form(edit.u ? edit.u.b : edit.b, !edit.u)); return; }
            var add = big('+ Add a section', true); add.onclick = function () { edit = { b: { id: 'blk-' + (Math.random().toString(36).slice(2, 10) + '0000').replace(/[^a-z0-9]/g, '0').slice(0, 8), title: '', text: '', photo: '', btn: '', to: '', bg: '', ids: [] } }; draw(); }; body.append(add);
            var mv = st.units.filter(function (u) { return !fixed(u); });
            st.units.forEach(function (u) {
                var off = st.off.indexOf(u.key) >= 0, name = u.b ? u.b.title || u.b.text.slice(0, 40) || 'Your section' : u.name, r = el('div', 'x-card sa-row' + (off ? ' off' : '')), w = el('div', 'sa-mid'), a = el('div', 'nwb-acts');
                w.append(el('b', '', name), el('small', '', off ? 'Hidden' : u.b ? 'Your section' : 'Showing'));
                a.append(small(off ? 'Show' : 'Hide', function () { if (off) st.off.splice(st.off.indexOf(u.key), 1); else st.off.push(u.key); draw(); touch(); }, (off ? 'Show ' : 'Hide ') + name));
                if (u.b) a.append(small('Edit', function () { edit = { u: u }; draw(); }, 'Edit ' + name), small('Delete', function () { if (!confirm('Delete this section?')) return; st.units.splice(st.units.indexOf(u), 1); draw(); touch(); }, 'Delete ' + name));
                w.append(a); r.append(w);
                if (!fixed(u)) { var i = mv.indexOf(u); r.append(arrows(name, i, mv.length, function (d) { var other = mv[i + d]; if (!other) return; var x = st.units.indexOf(u), y = st.units.indexOf(other); st.units.splice(x, 1); st.units.splice(y, 0, u); draw(); touch(); })); }
                body.append(r);
            });
        }
        sel.onchange = function () { if (dirty && !confirm('Leave this page without saving the changes?')) { sel.value = page; return; } page = sel.value; load(); };
        file.onchange = async function () {
            var f = file.files[0], w = want; file.value = ''; if (!f || !w) return; var er = body.querySelector('.sa-form .ad-err'); if (er) er.textContent = 'Uploading the picture…';
            try { var u = await api('orders', { action: 'productPhoto', data: await K.shrink(f) }); if (!u || !u.ok) { if (er) er.textContent = (u && u.error) || 'Could not upload the picture.'; } else { w(u.url); if (er) er.textContent = 'Picture added.'; } } catch (e) { if (er) er.textContent = 'That picture could not be read. Please try a JPG or PNG.'; }
        };
        save.onclick = async function () {
            if (edit) { msg.textContent = 'Finish the section you are editing first.'; return; }
            var s = await send('page', { page: page, off: st.off, order: st.units.map(function (u) { return u.key; }), blocks: st.units.filter(function (u) { return u.b; }).map(function (u) { return u.b; }) }, msg, [save, back]); if (s) { var t = msg.textContent; site = s; load(); msg.textContent = t; }
        };
        back.onclick = async function () { if (!confirm('Put this page back to the website’s own layout? Your own sections on this page will be deleted.')) return; var s = await send('pageReset', { page: page }, msg, [save, back]); if (s) { site = s; load(); msg.textContent = 'This page is back to the website’s own layout.'; } };
        see.onclick = function () { if (dirty && !confirm('You have changes that are not saved. Leave anyway?')) return; try { sessionStorage.setItem('nw_see', page === 'foot' ? 'home' : page); } catch (e) { } location.reload(); };
        load(); o.b.append(sel, file, body, el('p', 'ord-sub', 'The cart, checkout and sign in pages keep their layout, so orders always work.'), see, back, K.bar(msg, save));
    }

    /* ================= Latest news ================= */
    async function news() {
        var o = await start('Latest news', 'The news on the homepage. The first one shows first. Headlines update by themselves every day.'); if (!o) return;
        var N = copy(o.site.news), auto = (window.NW_NEWS || []).slice(), rows = el('div'), msg = note(), save = big('Save news'), again = big('Newest first again', true);
        function touch(t) { msg.textContent = t || 'Press Save news to keep this change.'; }
        function list() { return W.sorted(N.own.concat(auto), W.newsKey, N.order); }
        var add = el('div', 'x-card sa-form'); add.append(el('b', '', 'Add your own news'));
        var t = field(add, 'Headline', '', 160), l = field(add, 'Link (starts with https://)', '', 400), s = field(add, 'From (for example Newria)', '', 40), go = big('Add this news');
        go.onclick = function () {
            if (!t.value.trim()) return touch('Type a headline first.'); if (!/^https:\/\/\S+\.\S+/.test(l.value.trim())) return touch('Paste a link that starts with https://');
            var n = { id: 'own-' + (Math.random().toString(36).slice(2, 10) + '0000').replace(/[^a-z0-9]/g, '0').slice(0, 8), title: t.value.trim(), link: l.value.trim(), source: s.value.trim() || 'Newria', date: new Date().toISOString() };
            var keys = list().map(W.newsKey); N.own.unshift(n); if (N.order.length) N.order = [n.id].concat(keys); t.value = l.value = s.value = ''; draw(); touch('Added at the top. Press Save news to show it on the website.');
        }; add.append(go);
        function draw() {
            rows.textContent = ''; var L = list(); again.hidden = !N.order.length;
            L.forEach(function (n, i) {
                var k = W.newsKey(n), off = N.hide.indexOf(k) >= 0, mine = !!n.id, r = el('div', 'x-card sa-row' + (off ? ' off' : '')), w = el('div', 'sa-mid'), a = el('div', 'nwb-acts');
                w.append(el('b', '', n.title), el('small', '', (mine ? 'Your news · ' : (n.brand ? n.brand + ' · ' : '')) + (n.source || '') + (off ? ' · Hidden' : '')));
                a.append(small(off ? 'Show' : 'Hide', function () { if (off) N.hide.splice(N.hide.indexOf(k), 1); else N.hide.push(k); draw(); touch(); }, (off ? 'Show ' : 'Hide ') + n.title));
                if (i > 1) a.append(small('Show first', function () { L.splice(i, 1); L.unshift(n); N.order = L.map(W.newsKey); draw(); touch(); }, 'Show first ' + n.title));
                if (mine) a.append(small('Delete', function () { N.own.splice(N.own.indexOf(n), 1); draw(); touch(); }, 'Delete ' + n.title));
                w.append(a); r.append(w, arrows(n.title, i, L.length, function (d) { if (move(L, i, d)) { N.order = L.map(W.newsKey); draw(); touch(); } })); rows.append(r);
            });
            if (!L.length) rows.append(el('p', 'nwb-none', 'No headlines have arrived yet. They load a few minutes after the website starts. You can add your own news above.'));
        }
        again.onclick = function () { N.order = []; draw(); touch(); };
        save.onclick = async function () { var x = await send('news', N, msg, [save]); if (x) { N = copy(x.news); draw(); } };
        draw(); o.b.append(add, el('p', 'ord-sub', 'Your order follows the brand, so it stays the same when a brand’s headline changes. Hiding a brand hides its news until you show it again.'), again, rows, K.bar(msg, save));
    }

    /* ================= Website words ================= */
    async function words() {
        var o = await start('Website words', 'Leave a box empty to use the website’s own words (shown faintly).'); if (!o) return;
        var v = o.site.words, inp = {}, msg = note(), save = big('Save words'), used = !!Object.keys((W.data || {}).words || {}).length;
        function now(q) { var n = document.querySelector(q); return n && !used ? n.textContent.trim() : ''; }
        function box(title, list) { var c = el('div', 'x-card sa-form'); c.append(el('b', '', title)); list.forEach(function (x) { inp[x[0]] = field(c, x[1], v[x[0]], x[2], x[3]); inp[x[0]].placeholder = x[4] || ''; }); o.b.append(c); }
        box('Why shop with Newria', [1, 2, 3, 4].reduce(function (a, i) { var q = '#nwPromise .nw-pr:nth-child(' + i + ') '; return a.concat([['pr' + i + 't', 'Promise ' + i + ' title', 60, 0, now(q + 'h3')], ['pr' + i, 'Promise ' + i + ' words', 160, 2, now(q + 'p')]]); }, []));
        box('About Us', [['aboutt', 'Title', 60, 0, now('#about-us > h2')], ['about', 'Words', 900, 6, now('#about-us > p')]]);
        box('Bottom of every page', [['tag', 'Line under the logo', 160, 2, now('.nw-ftag')], ['h1', 'Working hours, first line', 80, 0, now('.nw-fhours span')], ['h2', 'Working hours, second line', 80, 0, now('.nw-fhours span + span')]]);
        save.onclick = function () { var d = {}; Object.keys(inp).forEach(function (k) { d[k] = inp[k].value; }); send('words', d, msg, [save]); };
        o.b.append(el('p', 'ord-sub', 'The moving bar, Read our story and the line under each page title are in Website extras.'), K.bar(msg, save));
    }

    /* ================= Routine card ================= */
    async function rcard() {
        var o = await start('Routine card', 'The card customers make and share from My profile, Share my routine. Leave a box empty to use the card’s own words (shown faintly).'); if (!o) return;
        var C = (window.NewriaIdeas2 || {}).card; if (!C) { o.b.append(el('p', 'nwb-none', 'The routine card is still loading. Please open this screen again in a moment.')); return; }
        var v = o.site.rcard || {}, inp = {}, msg = note(), save = big('Save routine card'), style = 0, run = 0, wait = 0;
        var cols = C.colours.map(function (t, i) { return (v.cols && v.cols[i] || t.slice(0, 3)).slice(); });
        function value() { var d = { cols: cols }; Object.keys(inp).forEach(function (k) { d[k] = inp[k].value.trim(); }); return d; }
        var pc = el('div', 'x-card sa-form'), im = el('img'); im.alt = 'How the routine card looks'; im.style.cssText = 'display:block;width:min(240px,70%);margin:10px auto;border-radius:16px';
        pc.append(el('b', '', 'Preview'), im); o.b.append(pc);
        async function show() { var n = ++run, c = await C.draw(value(), style); if (n === run) im.src = c.toDataURL('image/jpeg', 0.85); }
        function touch() { msg.textContent = 'Press Save routine card to keep this change.'; clearTimeout(wait); wait = setTimeout(show, 350); }
        function box(title, list) { var c = el('div', 'x-card sa-form'); c.append(el('b', '', title)); list.forEach(function (x) { var i = inp[x[0]] = field(c, x[1], v[x[0]], x[2], x[3]); i.placeholder = C.words[x[0]]; i.oninput = touch; }); o.b.append(c); }
        box('Words on the card', [['title', 'Title', 40, 0], ['am', 'Morning steps', 16, 0], ['pm', 'Night steps', 16, 0], ['end', 'Line at the bottom', 50, 0]]);
        box('Around the card', [['share', 'Message sent with the card', 120, 2], ['head', 'Title in My profile', 50, 0], ['sub', 'Words in My profile', 160, 2]]);
        var cc = el('div', 'x-card sa-form'), row = el('div'), tabs = el('div'); row.style.cssText = tabs.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-top:8px';
        function paint() {
            tabs.textContent = row.textContent = '';
            cols.forEach(function (c, i) { var t = small('Style ' + (i + 1), function () { style = i; paint(); show(); }); t.setAttribute('aria-pressed', i === style); if (i === style) t.classList.remove('alt'); tabs.append(t); });
            ['Top', 'Middle', 'Bottom'].forEach(function (n, k) {
                var w = el('label'), i = el('input'); w.style.cssText = 'display:grid;gap:4px;text-align:center'; i.type = 'color'; i.value = cols[style][k]; i.style.cssText = 'width:64px;height:44px;border:0;padding:0;background:none;cursor:pointer';
                i.setAttribute('aria-label', n + ' colour of style ' + (style + 1)); i.oninput = function () { cols[style][k] = i.value; touch(); }; w.append(i, el('small', '', n)); row.append(w);
            });
        }
        cc.append(el('b', '', 'Colours'), el('small', '', 'Customers choose one of these 4 styles.'), tabs, row, small('Use the card’s own colours', function () { cols = C.colours.map(function (t) { return t.slice(0, 3); }); paint(); touch(); })); o.b.append(cc); paint(); show();
        save.onclick = function () { send('rcard', value(), msg, [save]); };
        o.b.append(K.bar(msg, save));
    }
    window.NWSiteAdmin = { cats: cats, layout: layout, news: news, words: words, rcard: rcard };
})();
