/* Admin dashboard: the supplier order list, and the product editor. Both only work for signed-in admin accounts (checked by the server). */
(function () {
    'use strict';
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function btn(t, fn, c) { var b = el('button', c || 'ord-btn', t); b.type = 'button'; b.onclick = fn; return b; }
    var sq = function (s) { return String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, ''); };
    var lkr = function (n) { return 'LKR ' + Number(n || 0).toLocaleString('en-US'); };
    var owner = function () { try { return currentUser && currentUser.role === 'owner'; } catch (e) { return false; } };
    var css = document.createElement('style');
    css.textContent = '#nwOrd .nwa-row{display:flex;gap:10px;align-items:center;justify-content:space-between;text-align:left;padding:10px 0;border-bottom:1px solid rgba(0,0,0,.08)}' +
        '#nwOrd .nwa-row span{min-width:0;overflow-wrap:anywhere}#nwOrd .nwa-row small,#nwOrd .nwa-tag{display:block;color:var(--text-gray);font-size:12.5px}' +
        '#nwOrd .nwa-row button{flex:none}#nwOrd .nwa-acts{display:flex;gap:6px;flex:none}#nwOrd .nwa-acts button{margin:0}' +
        '#nwOrd .nwa-field{display:block;text-align:left;margin:12px 0;font-size:13px;font-weight:600}' +
        '#nwOrd .nwa-field input,#nwOrd .nwa-field textarea,#nwOrd .nwa-field select,#nwOrd textarea.nwa-text{display:block;box-sizing:border-box;width:100%;margin:6px 0 0;padding:10px 12px;border:1px solid rgba(0,0,0,.15);border-radius:12px;font:400 16px/1.5 var(--font-sans);background:#fff;color:inherit}' +
        '#nwOrd textarea{resize:vertical}' +
        '#nwOrd .nwa-check{display:flex;gap:8px;align-items:center;justify-content:center;margin:8px 0;font-size:14px}#nwOrd .nwa-check input{width:18px;height:18px;flex:none;margin:0}' +
        '#nwOrd .nwa-photos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:12px 0}' +
        '#nwOrd .nwa-photo{display:flex;flex-direction:column;gap:6px;align-items:stretch}' +
        '#nwOrd .nwa-photo .pic{aspect-ratio:3/4;border-radius:12px;background:#f3f1ee;display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:12px;color:var(--text-gray)}' +
        '#nwOrd .nwa-photo img{width:100%;height:100%;object-fit:contain}' +
        '#nwOrd .nwa-photo button{padding:8px 4px;font-size:12.5px;margin:0;width:100%}' +
        '#nwOrd .nwa-btns{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin:10px 0}';
    document.head.appendChild(css);

    var ov = null;
    function shut() { if (ov) { ov.remove(); ov = null; document.documentElement.style.overflow = ''; } }
    function screen(title, sub) {
        shut(); ov = el('div'); ov.id = 'nwOrd';
        var box = el('div'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title);
        box.append(el('h3', '', title), el('p', 'ord-sub', sub));
        var body = el('div'); box.append(body, btn('Close', shut, 'ord-btn alt'));
        ov.append(box); ov.addEventListener('click', function (e) { if (e.target === ov) shut(); });
        ['touchstart', 'keydown'].forEach(function (t) { ov.addEventListener(t, function (e) { e.stopPropagation(); if (e.key === 'Escape') shut(); }, { passive: true }); });
        document.body.append(ov); document.documentElement.style.overflow = 'hidden';
        return body;
    }
    function field(label, input) { var l = el('label', 'nwa-field', label); l.append(input); return l; }
    function check(label, on, fn) { var l = el('label', 'nwa-check'), c = el('input'); c.type = 'checkbox'; c.checked = on; c.onchange = function () { fn(c.checked); }; l.append(c, el('span', '', label)); return l; }

    /* ---------- supplier order list ---------- */
    var SL = { timeZone: 'Asia/Colombo' };
    var when = function (at) { return new Date(at).toLocaleString('en-GB', Object.assign({ day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }, SL)); };
    var dayName = function (d) { return new Date(d + 'T06:00:00Z').toLocaleDateString('en-GB', Object.assign({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }, SL)); };
    var clock = function (t) { var p = t.split(':'), h = +p[0]; return (h % 12 || 12) + ':' + p[1] + (h < 12 ? ' AM' : ' PM'); };
    var waiting = function (o) { return o.method !== 'cod' && !o.paid; };

    async function supplier(day, keep) {
        var body = screen('Supplier list', 'One list for each day, ready to copy and send to your supplier. Customers never see this.');
        body.textContent = 'Loading…';
        var r = await acctApi('orders', { action: 'supplier', day: day });
        body.textContent = '';
        if (!r || !r.ok || !r.orders) { body.append(el('p', 'ord-sub', (r && r.error) || 'Could not load the list.')); return; }
        var opt = keep;
        if (!opt) {
            opt = { name: true, prices: true, total: true, time: true, date: true, unpaid: true, tests: false };
            try { Object.assign(opt, JSON.parse(localStorage.getItem('nwSupplierTicks') || '{}')); } catch (e) {}
            opt.tests = false;
        }
        var remember = function () { try { localStorage.setItem('nwSupplierTicks', JSON.stringify(opt)); } catch (e) {} };

        var pick = el('select');
        r.days.forEach(function (d) { var o = el('option', '', dayName(d) + (d === r.current ? ' (open now)' : '')); o.value = d; pick.append(o); });
        pick.value = r.day; pick.onchange = function () { supplier(pick.value, opt); };
        var older = el('input'); older.type = 'date'; older.max = r.current; older.value = r.day;
        older.onchange = function () { if (older.value) supplier(older.value, opt); };
        body.append(field('List for', pick), field('Or pick an earlier date', older));
        body.append(el('p', 'ord-sub', 'This list closes at ' + clock(r.cutoff) + ' on ' + dayName(r.day) + ' (Sri Lanka time). Orders from that time on go on the next day’s list.'));

        if (owner()) {
            var time = el('input'); time.type = 'time'; time.value = r.cutoff;
            var msg = el('p', 'ord-sub'), save = btn('Save closing time', async function () {
                if (!time.value) return;
                save.disabled = true; var s = await acctApi('orders', { action: 'supplierCutoff', time: time.value.slice(0, 5) }); save.disabled = false;
                if (s && s.ok) supplier('', opt); else msg.textContent = (s && s.error) || 'Could not save.';
            }, 'ord-btn small');
            var det = el('details'), sum = el('summary', '', 'Change the closing time');
            sum.style.cssText = 'cursor:pointer;font-size:13.5px;font-weight:600;padding:6px 0';
            det.append(sum, field('The list closes at', time), save, msg, el('p', 'ord-sub', 'A new time applies to orders placed from now on. Orders already on a list stay there.'));
            body.append(det);
        }

        var out = el('textarea', 'nwa-text'), list = el('div'), note = el('p', 'ord-sub');
        out.readOnly = true; out.rows = 12; out.setAttribute('aria-label', 'List to send to the supplier');
        function chosen() { return r.orders.filter(function (o) { return (opt.tests || !o.test) && (opt.unpaid || !waiting(o)); }); }
        /* brand first, then the product name (without repeating the brand) */
        function full(i) { var n = i.name || '', br = i.brand || ''; return br && n.toLowerCase().indexOf(br.toLowerCase()) !== 0 ? br + ' ' + n : n; }
        var clockAt = function (at) { return new Date(at).toLocaleTimeString('en-GB', Object.assign({ hour: 'numeric', minute: '2-digit', hour12: true }, SL)); };
        var dateAt = function (at) { return new Date(at).toLocaleDateString('en-GB', Object.assign({ day: 'numeric', month: 'short' }, SL)); };
        function stamp(at) { return [opt.date ? dateAt(at) : '', opt.time ? clockAt(at) : ''].filter(Boolean).join(', '); }
        function text(os) {
            var lines = ['Newria order list' + (opt.date ? ' – ' + dayName(r.day) : ''), ''], grand = 0, units = 0;
            os.forEach(function (o, n) {
                var total = 0, at = stamp(o.at);
                lines.push((n + 1) + '. ' + (opt.name ? o.name : 'Order ' + (n + 1)));
                if (at) lines.push('Ordered: ' + at);
                o.items.forEach(function (i) {
                    var sum = i.price * i.qty; total += sum; units += i.qty;
                    lines.push('- ' + full(i) + ' × ' + i.qty + (opt.prices ? ' @ ' + lkr(i.price) + (i.qty > 1 ? ' = ' + lkr(sum) : '') : ''));
                });
                grand += total;
                if (opt.total) lines.push('Total: ' + lkr(total));
                lines.push('');
            });
            lines.push(os.length + (os.length === 1 ? ' order, ' : ' orders, ') + units + (units === 1 ? ' item' : ' items') + (opt.total ? ', total ' + lkr(grand) : ''));
            return lines.join('\n');
        }
        function draw() {
            var os = chosen(); list.textContent = '';
            out.value = os.length ? text(os) : '';
            out.placeholder = 'No orders on this list yet.';
            copy.disabled = !os.length; if (share) share.disabled = !os.length;
            os.forEach(function (o, n) {
                var row = el('div', 'nwa-row'), t = el('span');
                var tags = [o.no, stamp(o.at), waiting(o) ? 'not paid yet' : '', o.cancelAsked ? 'customer asked to cancel' : '', o.test ? 'test order' : ''].filter(Boolean).join(' · ');
                t.append(el('b', '', opt.name ? o.name : 'Order ' + (n + 1)), el('small', '', tags));
                o.items.forEach(function (i) { t.append(el('small', '', full(i) + ' × ' + i.qty + (opt.prices ? ' @ ' + lkr(i.price) : ''))); });
                row.append(t);
                if (opt.total) row.append(el('b', '', lkr(o.items.reduce(function (s, i) { return s + i.price * i.qty; }, 0))));
                list.append(row);
            });
            var hidden = r.orders.filter(function (o) { return o.test && !opt.tests; }).length;
            note.textContent = hidden ? hidden + ' test order' + (hidden > 1 ? 's' : '') + ' (placed from admin accounts) not shown.' : '';
        }
        function flash(b, label) { var was = b.textContent; b.textContent = label; setTimeout(function () { b.textContent = was; }, 1600); }
        var copy = btn('Copy list', async function () {
            try { await navigator.clipboard.writeText(out.value); }
            catch (e) { out.focus(); out.select(); if (!document.execCommand('copy')) { flash(copy, 'Select and copy the text below'); return; } }
            flash(copy, 'Copied ✓');
        });
        var share = navigator.share ? btn('Share', function () { navigator.share({ text: out.value }).catch(function () {}); }, 'ord-btn alt') : null;
        var btns = el('div', 'nwa-btns'); btns.append(copy); if (share) btns.append(share);
        body.append(
            check('Customer name', opt.name, function (v) { opt.name = v; remember(); draw(); }),
            check('Price of each product', opt.prices, function (v) { opt.prices = v; remember(); draw(); }),
            check('Total price', opt.total, function (v) { opt.total = v; remember(); draw(); }),
            check('Time of order', opt.time, function (v) { opt.time = v; remember(); draw(); }),
            check('Date', opt.date, function (v) { opt.date = v; remember(); draw(); }),
            check('Include orders not paid yet', opt.unpaid, function (v) { opt.unpaid = v; remember(); draw(); }),
            check('Include test orders', opt.tests, function (v) { opt.tests = v; draw(); }),
            btns, out, note, list, btn('Refresh', function () { supplier(r.day, opt); }, 'ord-btn alt'));
        draw();
    }

    /* ---------- product editor (owner) ---------- */
    /* the picture is made 3:4, 720 x 960 like the other product photos, then sent to the server */
    function shrink(file) {
        return new Promise(function (ok, no) {
            var url = URL.createObjectURL(file), im = new Image();
            im.onload = function () {
                URL.revokeObjectURL(url);
                var c = document.createElement('canvas'), x = c.getContext('2d'), W = 720, H = 960, data = '';
                for (var tries = 0; tries < 8; tries++) {
                    c.width = W; c.height = H; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
                    var k = Math.min(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
                    x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
                    var q = 0.86 - tries * 0.07;
                    data = c.toDataURL('image/webp', q);
                    if (data.indexOf('data:image/webp') !== 0) data = c.toDataURL('image/jpeg', q);
                    if (data.length < 270000) return ok(data);
                    if (tries > 2) { W = Math.round(W * 0.85); H = Math.round(H * 0.85); }
                }
                no();
            };
            im.onerror = function () { URL.revokeObjectURL(url); no(); };
            im.src = url;
        });
    }
    /* one entry per product; a product listed twice is edited together */
    function groups() {
        var map = new Map();
        document.querySelectorAll('.page .product-display-card').forEach(function (c) {
            if (c.closest('#search-results-page')) return;
            var k = sq(c.dataset.brand + c.dataset.name), g = map.get(k);
            if (!g) map.set(k, g = { name: c.dataset.name, brand: c.dataset.brand, card: c, cards: new Map() });
            if (!g.cards.has(c.dataset.id)) g.cards.set(c.dataset.id, c);
        });
        return Array.from(map.values());
    }
    var SOON = /photo-coming-soon|^data:/;
    function currentPhotos(card) {
        var saved = (NewriaEdits.all()[card.dataset.id] || {}).photos;
        if (saved) return Promise.resolve(saved.slice());
        var first = card.querySelector('img.product-photo'), m = first && /^(images\/products\/[a-z0-9-]+)-[123]\.(webp|jpg)$/.exec(first.getAttribute('src') || '');
        var slug = m ? m[1] : 'images/products/' + nwSlug(card.dataset.brand + ' ' + card.dataset.name);
        var has = function (src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(src); }; i.onerror = function () { ok(''); }; i.src = src; }); };
        return Promise.all([1, 2, 3].map(function (n) { return has(slug + '-' + n + '.webp').then(function (s) { return s || has(slug + '-' + n + '.jpg'); }); }))
            .then(function (a) { return a.filter(Boolean); });
    }

    function editor() {
        var body = screen('Edit products', 'Add or remove products or change photos, names, details and prices.');
        var top = el('div', 'nwa-btns'); top.append(btn('+ Add a product', addScreen), btn('Removed products', removedScreen, 'ord-btn alt'));
        var search = el('input'); search.type = 'search'; search.placeholder = 'Search by product or brand';
        var shown = 20, list = el('div'), count = el('p', 'ord-sub');
        var cat = NewriaCats.select(function () { shown = 20; draw(); });
        var more = btn('Show more products', function () { shown += 30; draw(); }, 'ord-btn alt');
        search.oninput = function () { shown = 20; draw(); };
        body.append(top, search, cat, count, list, more);
        function draw() {
            var q = sq(search.value), words = search.value.split(/\s+/).map(sq).filter(Boolean);
            var every = groups().filter(function (g) { return !cat.value || NewriaCats.of(g.card) === cat.value; });
            var brand = q ? every.filter(function (g) { return sq(g.brand) === q; }) : [];
            var exact = q ? every.filter(function (g) { return sq(g.name) === q || sq(g.brand + g.name) === q; }) : [];
            var all = brand.length ? brand : exact.length ? exact : every.filter(function (g) { var t = sq(g.brand + ' ' + g.name); return words.every(function (w) { return t.indexOf(w) > -1; }); });
            if (brand.length) all = all.slice().sort(function (a, b) { return a.name.localeCompare(b.name); });
            count.textContent = brand.length ? brand[0].brand + ': ' + all.length + (all.length === 1 ? ' product' : ' products') : all.length + (all.length === 1 ? ' product' : ' products');
            list.textContent = '';
            var upto = brand.length ? Math.max(shown, all.length) : shown;
            all.slice(0, upto).forEach(function (g) {
                var row = el('div', 'nwa-row'), t = el('span'); t.append(el('b', '', g.name.replace(/&amp;/g, '&')), el('small', '', g.brand));
                var acts = el('div', 'nwa-acts');
                acts.append(btn('Edit', function () { edit(g); }, 'ord-btn small'), btn('Remove', function () { takeOff(g); }, 'ord-btn small alt'));
                row.append(t, acts);
                list.append(row);
            });
            more.style.display = all.length > upto ? '' : 'none';
        }
        draw();
    }

    /* the page is loaded again after adding or removing, so every list and count is right; then the editor opens again */
    function reload(openId) { try { sessionStorage.setItem('nwEditor', openId || '1'); } catch (e) {} location.reload(); }
    async function takeOff(g) {
        if (!confirm('Remove “' + g.name.replace(/&amp;/g, '&') + '” from the website? You can put it back under Removed products.')) return;
        var r = await acctApi('orders', { action: 'productRemove', ids: Array.from(g.cards.keys()) });
        if (r && r.ok) reload(); else alert((r && r.error) || 'Could not remove it.');
    }
    async function removedScreen() {
        var body = screen('Removed products', 'These are hidden from customers. Put one back at any time.');
        body.append(btn('‹ Back to all products', editor, 'ord-btn alt'));
        var list = el('div'); body.append(list); list.textContent = 'Loading…';
        var r = await acctApi('orders', { action: 'productRemoved' });
        list.textContent = '';
        if (!r || !r.ok) { list.append(el('p', 'ord-sub', (r && r.error) || 'Could not load the list.')); return; }
        if (!r.list.length) list.append(el('p', 'ord-sub', 'You have not removed any products here.'));
        var one = new Map();   /* a product listed more than once is put back together */
        r.list.forEach(function (p) { var k = sq(p.brand + p.name), g = one.get(k); if (!g) one.set(k, g = { brand: p.brand, name: p.name, ids: [] }); g.ids.push(p.id); });
        one.forEach(function (p) {
            var row = el('div', 'nwa-row'), t = el('span'); t.append(el('b', '', p.name), el('small', '', p.brand));
            row.append(t, btn('Put back', async function () {
                var s = await acctApi('orders', { action: 'productRemove', ids: p.ids, gone: false });
                if (s && s.ok) reload(); else alert((s && s.error) || 'Could not put it back.');
            }, 'ord-btn small'));
            list.append(row);
        });
    }
    function addScreen() {
        var body = screen('Add a product', 'Fill these in first. You can add the photos and details on the next screen.');
        body.append(btn('‹ Back to all products', editor, 'ord-btn alt'));
        var input = function (type, max) { var i = el('input'); i.type = type; if (max) i.maxLength = max; return i; };
        var cat = el('select'), type = el('select'), brand = input('text', 60), name = input('text', 120), price = input('number'), vol = input('text', 20);
        price.min = '1'; price.inputMode = 'numeric'; vol.placeholder = 'For example 50ml (optional)';
        [['skincare', 'Skincare'], ['lipcare', 'Lipcare'], ['haircare', 'Haircare'], ['bodycare', 'Body care & more'], ['supp', 'Supplements']].forEach(function (c) { var o = el('option', '', c[1]); o.value = c[0]; cat.append(o); });
        function types() {
            var t = NewriaEdits.types()[cat.value] || {}; type.textContent = '';
            Object.keys(t).forEach(function (k) { var o = el('option', '', t[k]); o.value = k; type.append(o); });
        }
        cat.onchange = types; types();
        var msg = el('p', 'ord-sub'); msg.setAttribute('aria-live', 'polite');
        var save = btn('Add product', async function () {
            save.disabled = true; msg.textContent = 'Saving…';
            var r = await acctApi('orders', { action: 'productAdd', product: { cat: cat.value, type: type.value, brand: brand.value, name: name.value, price: Number(price.value), vol: vol.value } });
            if (r && r.ok) return reload(r.id);
            save.disabled = false; msg.textContent = (r && r.error) || 'Could not add the product.';
        });
        body.append(field('Category', cat), field('Product type', type), field('Brand', brand), field('Product name', name), field('Price (LKR)', price), field('Size', vol), save, msg);
    }
    /* back to the editor after the reload, once the owner is signed in again */
    (function () {
        var open = ''; try { open = sessionStorage.getItem('nwEditor') || ''; sessionStorage.removeItem('nwEditor'); } catch (e) {}
        if (!open) return;
        var tries = 0;
        (function wait() {
            if (!owner()) { if (++tries < 40) setTimeout(wait, 250); return; }
            var g = groups().filter(function (x) { return x.cards.has(open); })[0];
            if (g) edit(g); else editor();
        })();
    })();

    async function edit(g) {
        var card = g.card, ids = Array.from(g.cards.keys());
        var body = screen('Edit product', g.brand + ' · ' + g.name);
        var back = btn('‹ Back to all products', editor, 'ord-btn alt'); body.append(back);
        var q = function (s) { return card.querySelector(s); };
        var labelled = function (sel) { var p = q(sel); return p ? p.textContent.replace(/^\s*[^:]{3,30}:\s*/, '').trim() : ''; };
        var typeItem = Array.from(card.querySelectorAll('.meta-item')).filter(function (m) { return /type/i.test((m.querySelector('span') || {}).textContent || ''); })[0];
        var now = {
            name: card.dataset.name.replace(/&amp;/g, '&'),
            desc: q('.description') ? q('.description').textContent : '',
            ing: labelled('.ingredients'),
            texture: q('.texture-text p') ? q('.texture-text p').textContent : '',
            how: labelled('.nw-how'),
            skin: typeItem ? typeItem.querySelector('strong').textContent : ''
        };
        var msg = el('p', 'ord-sub'); msg.setAttribute('aria-live', 'polite');
        var say = function (t) { msg.textContent = t; };

        /* photos */
        var grid = el('div', 'nwa-photos'), photos = null, changedPhotos = false;
        var file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
        var slot = 0;
        file.onchange = async function () {
            var f = file.files[0]; file.value = ''; if (!f) return;
            say('Uploading the photo…'); saveBtn.disabled = true;
            try {
                var r = await acctApi('orders', { action: 'productPhoto', data: await shrink(f) });
                if (!r || !r.ok) say((r && r.error) || 'Could not upload the photo.');
                else { if (slot < photos.length) photos[slot] = r.url; else photos.push(r.url); changedPhotos = true; drawPhotos(); say('Photo added. Press Save to show it on the website.'); }
            } catch (e) { say('That picture could not be read. Please try a JPG or PNG.'); }
            saveBtn.disabled = false;
        };
        function drawPhotos() {
            grid.textContent = '';
            [0, 1, 2].forEach(function (n) {
                var box = el('div', 'nwa-photo'), pic = el('div', 'pic'), has = n < photos.length;
                if (has) { var im = el('img'); im.src = photos[n]; im.alt = 'Photo ' + (n + 1); pic.append(im); } else pic.textContent = 'No photo';
                box.append(pic);
                var choose = btn(has ? 'Change' : 'Add', function () { slot = n; file.click(); }, 'ord-btn small');
                choose.disabled = n > photos.length;
                box.append(choose);
                if (has) box.append(btn('Remove', function () { photos.splice(n, 1); changedPhotos = true; drawPhotos(); say('Photo removed. Press Save to keep this change.'); }, 'ord-btn small alt'));
                grid.append(box);
            });
        }
        body.append(el('p', 'nwa-field', 'Photos (the first one is shown on the product card)'), grid, file);

        /* Newria AI can write the words. They are only saved after the owner ticks that they were checked against the label */
        var aiUsed = false, aiNote = el('p', 'ord-sub'), tickW = el('label', 'nwa-check'), tick = el('input'); aiNote.setAttribute('aria-live', 'polite');
        tick.type = 'checkbox'; tickW.append(tick, el('span', '', 'I checked this against the product label')); tickW.hidden = true;
        var aiBtn = btn('✨ Write the details with Newria AI', async function () {
            if (Object.keys(inputs).some(function (k) { return k !== 'name' && inputs[k].isConnected && inputs[k].value.trim(); }) && !confirm('Replace the description, ingredients, texture and how to use with new text? Nothing is saved until you press Save changes.')) return;
            aiBtn.disabled = true; aiNote.textContent = 'Newria AI is writing…';
            var r = await acctApi('admin', { action: 'aiProduct', brand: g.brand, name: inputs.name.value });
            aiBtn.disabled = false;
            if (!r || !r.ok) { aiNote.textContent = (r && r.error) || 'Could not write the details. Please try again.'; return; }
            if (!r.known) { aiNote.textContent = 'Newria AI does not know this product well enough, so nothing was changed. Please copy the details from the label or the brand’s website.'; return; }
            Object.keys(r.fields).forEach(function (k) { var i = inputs[k]; if (!i || !i.isConnected || !r.fields[k]) return; i.value = r.fields[k]; if (i.tagName === 'TEXTAREA') { i.style.height = 'auto'; i.style.height = i.scrollHeight + 4 + 'px'; } });
            aiUsed = true; tick.checked = false; tickW.hidden = false;
            aiNote.textContent = 'Written below. Compare it with the product label before you save.' + (r.check ? ' ' + r.check : '');
        }, 'ord-btn alt');
        body.append(aiBtn, aiNote);

        /* words */
        var inputs = {};
        [['name', 'Product name', 1, 120], ['desc', 'Description', 6, 1500], ['ing', 'Key ingredients', 4, 1500], ['texture', 'Texture', 2, 400], ['how', 'How to use', 4, 1000], ['skin', 'Type / skin type', 1, 60]].forEach(function (d) {
            var i = el(d[2] === 1 ? 'input' : 'textarea'); if (d[2] > 1) i.rows = d[2]; else i.type = 'text';
            i.maxLength = d[3]; i.value = now[d[0]]; inputs[d[0]] = i;
            if (d[0] === 'skin' && !typeItem) return;
            if (d[0] === 'texture' && !q('.texture-text p')) return;
            body.append(field(d[1], i));
        });

        /* prices: the same ones as in the Prices screen */
        var priceRows = [];
        var byLabel = new Map();
        g.cards.forEach(function (c) { NewriaPrices.options(c).forEach(function (o) { var l = byLabel.get(o.label); if (!l) byLabel.set(o.label, l = { label: o.label, now: o.now, listed: o.listed, keys: [] }); l.keys.push(o.key); }); });
        byLabel.forEach(function (l) {
            var i = el('input'); i.type = 'number'; i.min = '1'; i.step = '1'; i.inputMode = 'numeric'; i.value = l.now; l.input = i; priceRows.push(l);
            body.append(field(l.label === 'Price' ? 'Price (LKR)' : 'Price for ' + l.label + ' (LKR)', i));
        });

        var saveBtn = btn('Save changes', async function () {
            var fields = {};
            Object.keys(inputs).forEach(function (k) { if (inputs[k].value.trim() !== now[k].trim()) fields[k] = inputs[k].value; });
            if (fields.name !== undefined && !fields.name.trim()) return say('A product needs a name.');
            if (changedPhotos) fields.photos = photos;
            var changes = {}, bad = false;
            priceRows.forEach(function (l) {
                if (String(l.now) === l.input.value) return;
                var n = Number(l.input.value);
                if (l.input.value !== '' && !(n >= 1 && n <= 10000000 && Math.round(n) === n)) bad = true;
                l.keys.forEach(function (k) { changes[k] = l.input.value === '' ? null : n; });
            });
            if (bad) return say('Type each price as a whole number of rupees.');
            if (!Object.keys(fields).length && !Object.keys(changes).length) return say('Nothing has changed yet.');
            if (aiUsed && !tick.checked) { tick.focus(); return say('Please tick that you checked the text against the product label.'); }
            saveBtn.disabled = true; say('Saving…');
            if (Object.keys(changes).length) {
                var p = await acctApi('stock', { action: 'price', changes: changes });
                if (!p || !p.ok) { saveBtn.disabled = false; return say((p && p.error) || 'Could not save the price.'); }
                NewriaPrices.apply(p.prices);
                priceRows.forEach(function (l) { l.now = l.input.value === '' ? l.listed : Number(l.input.value); l.input.value = l.now; });
            }
            if (Object.keys(fields).length) {
                var r = await acctApi('orders', { action: 'productSave', ids: ids, fields: fields });
                if (!r || !r.ok) { saveBtn.disabled = false; return say((r && r.error) || 'Could not save.'); }
                NewriaEdits.set(r.products);
                Object.keys(now).forEach(function (k) { now[k] = inputs[k].value; });
                changedPhotos = false; aiUsed = false; tickW.hidden = true;
            }
            saveBtn.disabled = false; say('Saved ✓ Customers see it the next time they open the website.');
        });
        var reset = btn('Undo all my edits to this product', async function () {
            if (!confirm('Put back the original photos, name and details? Prices stay as they are.')) return;
            var r = await acctApi('orders', { action: 'productSave', ids: ids, fields: { name: '', desc: '', ing: '', texture: '', how: '', skin: '', photos: null } });
            if (!r || !r.ok) return say((r && r.error) || 'Could not undo.');
            location.reload();
        }, 'ord-btn alt');
        body.append(tickW, saveBtn, msg);
        if (ids.some(function (id) { return NewriaEdits.all()[id]; })) body.append(reset);

        grid.textContent = 'Loading photos…'; saveBtn.disabled = true;
        photos = await currentPhotos(card); photos = photos.filter(function (s) { return !SOON.test(s); });
        saveBtn.disabled = false; drawPhotos();
    }

    window.NewriaSupplierList = function () { supplier(''); };
    window.NewriaProductEditor = editor;
})();
