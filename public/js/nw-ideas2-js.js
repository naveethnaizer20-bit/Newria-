
/* Newria extras, part 2:
   2. Name your cat          3. The cat sleeps at night (11 pm to 5 am)
   5. Check the expiry date (batch code check, server: newria-ai.js mode "batch")
   6. Allergy guard (a "no list" kept on this device; product labels show matches)
   7. Shade matcher (server: newria-ai.js mode "shade")
   9. Share my routine (a picture card for Instagram or WhatsApp, made on the customer's own device)
   11. Finish line (guesses when products from past orders are running out) */
(function () {
    function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
    function btn(t, f, c) { var b = el('button', 'nwx-btn' + (c ? ' ' + c : ''), t); b.type = 'button'; b.onclick = f; return b; }
    function api(path, body) { return typeof acctApi === 'function' ? acctApi(path, body) : Promise.resolve({ ok: false }); }
    function me() { return typeof currentUser !== 'undefined' ? currentUser : null; }
    function C() { return window.NewriaCat || null; }
    function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
    function catPic(mood, size) { var d = el('span', 'nwx-cat ' + (mood ? 'm-' + mood : '')); d.style.width = d.style.height = (size || 64) + 'px'; if (C()) d.innerHTML = C().svg; return d; }
    function money(n) { return 'LKR ' + Number(n || 0).toLocaleString('en-US'); }
    function sq(t) { return String(t || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, ''); }
    function catalog() { try { return C() ? C().catalog() : []; } catch (e) { return []; } }
    function findProduct(brand, name) { var k = sq(brand) + sq(String(name || '').split(' · ')[0]); return catalog().find(function (p) { return sq(p.brand) + sq(p.name) === k; }) || null; }
    function profileCard(id, after) {
        var page = document.getElementById('account-profile'); if (!page) return null;
        var sec = document.getElementById(id);
        if (!sec) { sec = el('div', 'pf-card nwx-card'); sec.id = id; var a = null; after.some(function (x) { a = document.getElementById(x); return !!a; }); page.insertBefore(sec, a ? a.nextSibling : (document.getElementById('nwMyOrders') || page.querySelector('.pf-continue'))); }
        sec.textContent = ''; return sec;
    }
    function head(sec, title, sub, mood) {
        var top = el('div', 'nwx-row'); top.style.justifyContent = 'space-between';
        var t = el('div'); t.append(el('h3', '', title)); if (sub) t.append(el('p', 'nwx-sub', sub));
        top.append(t); if (mood) top.append(catPic(mood, 56)); sec.append(top);
    }
    function M() { return window.NewriaModal; }
    function shrink(file, max, q) {
        return new Promise(function (res, rej) {
            var img = new Image(), url = URL.createObjectURL(file);
            img.onload = function () { var s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', q || 0.85)); };
            img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('bad image')); };
            img.src = url;
        });
    }
    function photoTiles(cam, got) {
        var box = el('div', 'nws-tiles');
        [['📷', 'Camera', cam, 'cam'], ['🖼️', 'Upload from gallery', '', 'gal']].forEach(function (a) {
            var t = el('button', 'nws-tile ' + a[3]); t.type = 'button'; t.append(el('span', 'nws-ti', a[0]), a[1]); t.onclick = function () { picker(a[2], got); }; box.append(t);
        });
        return box;
    }
    function picker(capture, onFile) {
        var i = el('input'); i.type = 'file'; i.accept = capture ? 'image/*' : 'image/jpeg,image/png,image/webp,image/heic,image/heif'; if (capture) i.setAttribute('capture', capture);   /* gallery: photos only */
        i.style.display = 'none'; i.onchange = function () { if (i.files && i.files[0]) onFile(i.files[0]); i.remove(); };
        document.body.append(i); i.click();
    }
    async function askAI(payload) {
        try {
            var r = await fetch((window.NEWRIA_API || '') + '/api/newria-ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(payload) });
            var d = await r.json().catch(function () { return null; });
            if (!r.ok || !d) return { error: (d && d.error) || (r.status === 501 ? 'Newria AI is not switched on yet.' : 'Newria AI is busy, please try again in a minute.') };
            return d;
        } catch (e) { return { error: 'Cannot reach Newria AI. Please check your connection.' }; }
    }
    async function myOrders() { if (!me()) return []; var r = await api('orders', { action: 'mine' }); return r.ok && Array.isArray(r.orders) ? r.orders : []; }
    /* settings are kept on this device and with the customer's account (so they survive iPhone clearing saved data) */
    var PREF = { nw_catname: 'catname', nw_nolist: 'nolist', nw_opened: 'opened' };
    function saveSetting(k, v) { store(k, v); if (me()) { var b = {}; b[PREF[k]] = v; api('prefs', b); } }
    async function syncPrefs() {
        if (!me()) return;
        var r = await api('prefs'); if (!r.ok) return;
        var up = {}, changed = false;
        Object.keys(PREF).forEach(function (k) {
            var f = PREF[k], server = r[f], local = store(k);
            var has = function (v) { return Array.isArray(v) ? v.length > 0 : !!v; };
            if (has(server)) { if (JSON.stringify(server) !== JSON.stringify(local)) { store(k, server); changed = true; } }
            else if (has(local)) up[f] = local;
        });
        if (Object.keys(up).length) api('prefs', up);
        if (changed) { decorateAll(); var pf = document.getElementById('account-profile'); if (pf && pf.classList.contains('active')) { renderCatName(); renderGuard(); } }
    }

    /* ---------- the shared pop-up (same look as part 1) ---------- */
    var wrap, panel, lastFocus;
    function open(title, sub) {
        lastFocus = document.activeElement;
        wrap = document.getElementById('nwx');
        if (!wrap) {
            wrap = el('div'); wrap.id = 'nwx'; wrap.hidden = true; var p0 = el('div', 'x-panel'); p0.setAttribute('role', 'dialog'); p0.setAttribute('aria-modal', 'true');
            wrap.append(p0); document.body.append(wrap);
        }
        if (!wrap.dataset.p2) {
            wrap.dataset.p2 = '1';
            wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wrap && !wrap.hidden) close(); });
        }
        panel = wrap.querySelector('.x-panel'); panel.textContent = '';
        var h = el('div', 'x-head'), t = el('div'); t.append(el('h2', '', title)); if (sub) t.append(el('p', '', sub));
        var x = el('button', 'x-close', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = close;
        h.append(t, x); panel.append(h); panel.setAttribute('aria-label', title);
        wrap.hidden = false; document.documentElement.style.overflow = 'hidden'; setTimeout(function () { x.focus(); }, 30);
        var b = el('div'); panel.append(b); return b;
    }
    function close() { if (!wrap || wrap.hidden) return; wrap.hidden = true; document.documentElement.style.overflow = ''; try { lastFocus && lastFocus.focus(); } catch (e) {} }
    function waiting(where, text) { where.textContent = ''; var w = el('div', 'x-wait'); w.append(catPic('curious', 60), el('div', 'nwx-bubble', text)); where.append(w); }
    function talk(where, mood, text) { var r = el('div', 'nwx-row'); r.style.margin = '10px 0'; r.append(catPic(mood, 60), el('div', 'nwx-bubble', text)); where.append(r); return r; }

    function guide(steps) { var ol = el('ol', 'x-guide'); steps.forEach(function (s) { ol.append(el('li', '', s)); }); return ol; }
    function backToScanner(after) {
        after.classList.add('x-main');   /* the same size as the Back button */
        if (!window.__nwFromScan) return; window.__nwFromScan = 0;
        var bk = btn('Back', function () { close(); if (window.NewriaScanner) NewriaScanner.open(); }, 'alt x-back'); after.after(bk);   /* just under the main button, inside the white card */
    }
    /* =========================================================
       2. Name your cat
       ========================================================= */
    function catName() { return String(store('nw_catname') || '').slice(0, 20); }
    function renderCatName() {
        if (!me()) { var o = document.getElementById('nwCatName'); if (o) o.remove(); return; }
        var sec = profileCard('nwCatName', ['nwPoints', 'nwStaff']); if (!sec) return;
        head(sec, 'Your Newria AI', catName() ? 'Your Newria AI is called ' + catName() + ' 💕' : 'Give your Newria AI a name. It will greet you by it.', 'shy');
        var f = el('input', 'nwx-field'); f.type = 'text'; f.maxLength = 20; f.placeholder = 'Newria AI’s name'; f.value = catName(); f.setAttribute('aria-label', 'Newria AI’s name'); f.style.marginTop = '12px';
        var msg = el('p', 'nwx-sub'); msg.style.marginTop = '8px';
        var save = btn('Save name', function () {
            var v = f.value.replace(/[<>]/g, '').trim().slice(0, 20);
            saveSetting('nw_catname', v); msg.textContent = v ? 'Saved! Say hi to ' + v + ' 💕' : 'Name removed.';
            if (v && C()) C().say('Yay! I’m ' + v + ' now 💕', 'love', 5000);
            var cs = document.getElementById('nwCatName'); if (cs) cs.dataset.justSaved = '1';
            renderCatName();
        });
        /* lock look once the name is saved; it unlocks as soon as the customer types a new name */
        function lockState(pop) {
            var locked = !!catName() && f.value.replace(/[<>]/g, '').trim() === catName();
            save.disabled = locked; save.classList.toggle('nw-locked', locked); f.classList.toggle('nw-lockedf', locked);
            save.textContent = locked ? 'Name saved' : 'Save name';
            if (locked && pop) { save.classList.remove('nw-lockpop'); void save.offsetWidth; save.classList.add('nw-lockpop'); }
        }
        f.addEventListener('input', function () { lockState(false); });
        var row = el('div', 'nwx-btns'); row.append(save);
        sec.append(f, row, msg); lockState(!!sec.dataset.justSaved); delete sec.dataset.justSaved;
    }
    function greet() {
        var n = catName(); if (!n) return;
        try { if (sessionStorage.getItem('nw_greeted')) return; sessionStorage.setItem('nw_greeted', '1'); } catch (e) {}
        setTimeout(function () { if (!sleeping()) C() && C().say('Welcome back! ' + n + ' missed you 💕', 'love', 6000); }, 5000);
    }

    /* =========================================================
       3. The cat sleeps at night (11 pm to 5 am on the customer's clock)
       ========================================================= */
    var woken = false;
    function night() { var h = new Date().getHours(); return h >= 23 || h < 5; }
    function sleeping() { return night() && !woken; }
    function napTick() { var bx = document.getElementById('nwAiBox'); if (bx && !bx.hidden && night()) woken = true; window.__nwNap = sleeping(); if (window.__nwNap && C()) C().mood('sleep', 75000); }
    document.addEventListener('click', function (e) {
        var c = e.target && e.target.closest && e.target.closest('#nwAi');
        if (!c || !sleeping()) return;
        e.stopPropagation(); e.preventDefault(); woken = true; window.__nwNap = false;
        var n = catName();
        if (C()) C().say('*yawn* ' + (n ? n + ' was asleep! ' : '') + 'Don’t forget your night cream before bed 🌙\nTap me again to chat.', 'yawn', 8000);
    }, true);

    /* =========================================================
       5. Check the expiry date (batch code / expiry check)
       ========================================================= */
    function opened() { return (store('nw_opened') || []).filter(function (x) { return x && x.at; }); }
    function monthsLeft(x) { return x.months ? Math.round((x.at + x.months * 30.44 * 864e5 - Date.now()) / (30.44 * 864e5) * 10) / 10 : null; }
    function fresh() {
        var b = open('Check the expiry date', 'Take a photo of the date or batch code printed on your product. Newria AI tells you when it was made, when it expires and how long it lasts after opening.');
        var img = '', card = el('div', 'x-card'), shot = el('img', 'x-shot'); shot.hidden = true; shot.alt = 'Batch code photo';
        var hint = el('div', 'nwx-row'); hint.append(catPic('curious', 56), el('div', 'nwx-bubble', 'Look for a short code or EXP date, often on the bottom or the crimp of the tube.'));
        var pick = photoTiles('environment', got);
        var name = el('input', 'nwx-field'); name.type = 'text'; name.maxLength = 120; name.placeholder = 'Product name (optional, helps a lot)'; name.style.marginTop = '12px';
        var err = el('p', 'x-err'), go = btn('Check the dates', run); go.disabled = true; go.style.width = '100%'; go.style.marginTop = '12px';
        card.append(hint, guide(['Find the small code or date printed on the bottom, side or the flat end of the tube.', 'Take a close, sharp photo in good light or choose one from your gallery.', 'Add the product name if you know it, then tap “Check the dates”.']), shot, pick, name, go, err); b.append(card);
        var out = el('div'); b.append(out);
        listOpened(b); backToScanner(go);
        async function got(f) { err.textContent = ''; try { img = await shrink(f, 1600, 0.88); shot.src = img; shot.hidden = false; go.disabled = false; } catch (e) { err.textContent = 'That photo could not be opened. Please try another one.'; } }
        async function run() {
            if (!img) return; go.disabled = true; err.textContent = ''; waiting(out, 'Reading the tiny print… 🔍');
            var r = await askAI({ mode: 'batch', image: img, text: name.value.trim() }); go.disabled = false;
            if (r.error) { out.textContent = ''; err.textContent = r.error; return; }
            out.textContent = '';
            var ST = { good: ['✅ Good to use', '#e6f7ea', '#1e7a3c', 'happy', 'Good news, this one is still fresh! ✅'], soon: ['⏳ Use soon', '#fff2dc', '#8a5a00', 'curious', 'Still fine, but use it up soon ⏳'], expired: ['⚠️ Past its date', '#fde3e3', '#a32020', 'sad', 'Oh no, this one looks past its date 🥺'], unknown: ['❔ Not sure', '#f3efe9', '#5f5f64', 'curious', 'I couldn’t be sure from this code.'] };
            var s = ST[r.status] || ST.unknown;
            talk(out, s[3], r.note || s[4]);
            var c = el('div', 'x-card'), top = el('div', 'nwx-row'); top.style.justifyContent = 'space-between';
            var pn = (r.product && (r.product.brand || r.product.name)) ? ((r.product.brand ? r.product.brand + ' ' : '') + r.product.name).trim() : (name.value.trim() || 'Your product');
            var pill = el('span', 'nwx-pill', s[0]); pill.style.background = s[1]; pill.style.color = s[2];
            top.append(el('b', '', pn), pill); c.append(top);
            if (r.codes_read) c.append(el('small', '', 'Code read: ' + r.codes_read));
            var tiles = el('div', 'x-tiles');
            [['Made', r.made || 'Not shown'], ['Expires', r.expires || 'Not shown'], ['After opening', r.pao_months ? 'Use within ' + r.pao_months + ' months' : 'Not shown']].forEach(function (t) { var d = el('div', 'x-tile'); d.append(el('small', '', t[0]), el('b', '', t[1])); tiles.append(d); });
            var op = el('div', 'x-tile'); op.style.background = '#fff4d9'; op.style.cursor = 'pointer';
            op.append(el('small', '', 'Opened it?'), el('b', '', 'Tap: I opened it today'));
            op.onclick = function () {
                var list = opened(); list.unshift({ name: pn, at: Date.now(), months: r.pao_months || 12 }); saveSetting('nw_opened', list.slice(0, 30));
                op.textContent = ''; op.append(el('small', '', 'Reminder set'), el('b', '', 'I’ll tell you when to replace it 💕'));
                listOpened(b, true);
            };
            tiles.append(op); c.append(tiles); out.append(c);
            out.append(el('p', 'x-note', 'Dates read from a photo can be wrong. Always check the dates printed on the box.'));
        }
    }
    function listOpened(b, refresh) {
        var old = b.querySelector('.x-opened'); if (old) old.remove();
        var list = opened(); if (!list.length) return;
        var box = el('div', 'x-opened'); box.append(el('div', 'nwx-lbl', 'Products you opened'));
        list.forEach(function (x, i) {
            var left = monthsLeft(x), c = el('div', 'x-card nwx-row');
            var t = el('div'); t.style.flex = '1'; t.append(el('b', '', x.name), el('br'), el('small', '', 'Opened ' + new Date(x.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + (left > 0 ? 'about ' + left + ' months left' : 'time to replace it')));
            var d = btn('Remove', function () { var l = opened(); l.splice(i, 1); saveSetting('nw_opened', l); listOpened(b, true); }, 'alt'); d.style.padding = '6px 12px';
            c.append(el('span', 'x-ico', left > 0 ? '🧴' : '⚠️'), t, d); box.append(c);
        });
        b.append(box);
    }
    function freshNudge() {
        var due = opened().filter(function (x) { return monthsLeft(x) <= 0; }); if (!due.length) return;
        var k = 'nw_opened_nudge', today = new Date().toDateString(); if (store(k) === today) return;
        setTimeout(function () { if (!sleeping() && C() && C().say('Your ' + due[0].name + ' has been open a long time. It may be time for a fresh one 🧴', 'curious', 7000)) store(k, today); }, 26000);
    }

    /* =========================================================
       6. Allergy guard
       ========================================================= */
    var GUARD = [
        ['Fragrance', /\b(fragrance|parfum|perfume|aroma)\b/i],
        ['Alcohol', /(alcohol denat|denatured alcohol|\bethanol\b|sd alcohol|isopropyl alcohol)/i],
        ['Essential oils', /(essential oil|lavender oil|peppermint oil|eucalyptus oil|tea tree oil|lemon oil|orange oil|bergamot|rosemary oil|ylang|limonene|linalool|citral|geraniol|citronellol)/i],
        ['Coconut oil', /(coconut|cocos nucifera)/i],
        ['Silicones', /(dimethicone|siloxane|methicone|silicone)/i],
        ['Parabens', /paraben/i],
        ['Sulfates', /(lauryl sulfate|laureth sulfate)/i],
        ['Niacinamide', /niacinamide/i],
        ['Retinol', /(retinol|retinal|retinyl|retinoid)/i],
        ['AHA / BHA', /(glycolic acid|lactic acid|salicylic acid|mandelic acid|\baha\b|\bbha\b|betaine salicylate|willow bark)/i],
        ['Lanolin', /lanolin/i],
        ['Mineral oil', /(mineral oil|paraffinum liquidum|petrolatum)/i],
        ['Nuts', /(almond|macadamia|shea|argan|walnut|hazelnut)/i]
    ];
    function noList() { return (store('nw_nolist') || []).filter(Boolean); }
    function rx(name) { var g = GUARD.find(function (x) { return x[0] === name; }); return g ? g[1] : new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); }
    function hits(text, list) { return list.filter(function (n) { return rx(n).test(text); }); }
    function renderGuard() {
        if (!me()) { var o = document.getElementById('nwGuard'); if (o) o.remove(); return; }
        var sec = profileCard('nwGuard', ['nwCatName', 'nwPoints']); if (!sec) return;
        var list = noList();
        head(sec, 'Allergy guard', 'Pick what your skin says no to. Products will show if they contain it.', 'wink');
        var recap = document.getElementById('nwYear'); if (recap) sec.after(recap);
        var chips = el('div', 'nwx-btns'); chips.style.gap = '6px';
        var all = GUARD.map(function (g) { return g[0]; }).concat(list.filter(function (n) { return !GUARD.some(function (g) { return g[0] === n; }); }));
        all.forEach(function (n) {
            var on = list.indexOf(n) >= 0, c = el('button', 'nwx-chipbtn' + (on ? ' on' : ''), n + (on ? ' ✕' : '')); c.type = 'button';
            c.onclick = function () { var l = noList(), i = l.indexOf(n); if (i >= 0) l.splice(i, 1); else l.push(n); saveSetting('nw_nolist', l); renderGuard(); decorateAll(); };
            chips.append(c);
        });
        var add = el('input', 'nwx-field'); add.type = 'text'; add.maxLength = 40; add.placeholder = 'Add your own'; add.style.marginTop = '10px';
        var row = el('div', 'nwx-btns'); row.append(btn('Add', function () { var v = add.value.replace(/[<>]/g, '').trim(); if (v.length < 2) return; var l = noList(); if (l.indexOf(v) < 0) l.push(v); saveSetting('nw_nolist', l); renderGuard(); decorateAll(); }));
        sec.append(chips, add, row, el('p', 'nwx-sub', 'Product pages list key ingredients. Tap “Check full list” on a product and Newria AI checks the full ingredient list. Always read the box if you have an allergy.'));
        sec.lastChild.style.marginTop = '10px';
    }
    function fullKey(card) { return 'nw_inci_' + sq(card.dataset.brand) + sq(card.dataset.name); }
    function decorate(card, list) {
        var old = card.querySelector('.nw-guard'); if (old) old.remove();
        if (!list.length) return;
        var ing = card.querySelector('.ingredients'); if (!ing) return;
        var box = el('div', 'nw-guard'), found = hits(ing.textContent, list), full = store(fullKey(card));
        if (full) {
            var f = hits(full.join(', '), list);
            if (f.length) box.append(el('span', 'g-pill g-warn', '⚠️ Contains ' + f.join(', ').toLowerCase()));
            else box.append(el('span', 'g-pill g-ok', '✅ None of your no list (checked by Newria AI)'));
        } else if (found.length) {
            box.append(el('span', 'g-pill g-warn', '⚠️ Contains ' + found.join(', ').toLowerCase()));
        } else {
            box.append(el('span', 'g-pill g-info', 'Not in key ingredients'));
            var b = el('button', '', 'Check full list'); b.type = 'button';
            b.onclick = async function (e) {
                e.stopPropagation(); b.disabled = true; b.textContent = 'Checking…';
                var r = await askAI({ mode: 'ingredients', text: card.dataset.brand + ' ' + card.dataset.name });
                if (r.error || !Array.isArray(r.ingredients) || !r.ingredients.length) { b.disabled = false; b.textContent = 'Could not check, try again'; return; }
                store(fullKey(card), r.ingredients.map(function (x) { return x.name; }));
                document.querySelectorAll('.product-display-card').forEach(function (c) { if (c.dataset.brand === card.dataset.brand && c.dataset.name === card.dataset.name) decorate(c, noList()); });
            };
            box.append(b);
        }
        ing.after(box);
    }
    function decorateAll() { var l = noList(); NWCard.again(function (c) { decorate(c, l); }); }
    NWCard.each(function (c) { var l = noList(); if (l.length) decorate(c, l); });

    /* =========================================================
       7. Shade matcher
       ========================================================= */
    function bases() {
        var out = [], opts = (typeof SHADE_OPTIONS !== 'undefined') ? SHADE_OPTIONS : {};
        catalog().forEach(function (p) {
            var key = (p.brand + '|' + p.name).replace(/&amp;/g, '&').toLowerCase(), list = opts[key];
            var mk = window.NW_MK && p.card && NW_MK[p.card.dataset.id];
            if (mk) list = mk[0][1].filter(function (s) { return s[0]; }).map(function (s) { return [s[0], s[1]]; });
            if (list && list.length && /\blip\b|tint/i.test(p.name)) out.push({ p: p, shades: list });
        });
        return out;
    }
    function shadeMatch() {
        var b = open('Shade matcher', 'Take a photo of your face in daylight with bare lips. Newria AI finds your lip tint shade.');
        var img = '', card = el('div', 'x-card'), shot = el('img', 'x-shot'); shot.hidden = true; shot.alt = 'Your skin';
        var hint = el('div', 'nwx-row'); hint.append(catPic('sparkle', 56), el('div', 'nwx-bubble', 'Stand by a window, bare lips and no filters ☀️'));
        var pick = photoTiles('user', got);
        var err = el('p', 'x-err'), go = btn('Find my shade', run); go.disabled = true; go.style.width = '100%'; go.style.marginTop = '12px';
        card.append(hint, guide(['Stand by a window in daylight.', 'Take a photo of your face with bare lips and no filters.', 'Tap “Find my shade” to see your best matches.']), shot, pick, go, err); b.append(card);
        var out = el('div'); b.append(out); backToScanner(go);
        async function got(f) { err.textContent = ''; try { img = await shrink(f, 1024, 0.85); shot.src = img; shot.hidden = false; go.disabled = false; } catch (e) { err.textContent = 'That photo could not be opened. Please try another one.'; } }
        async function run() {
            var list = bases(); if (!list.length) { err.textContent = 'No shades to match right now.'; return; }
            go.disabled = true; err.textContent = ''; waiting(out, 'Looking at your skin tone in this light… 🎨');
            var r = await askAI({ mode: 'shade', image: img, bases: list.map(function (x) { return { id: x.p.i, name: x.p.brand + ' ' + x.p.name, shades: x.shades.map(function (s) { return s[0]; }) }; }) });
            go.disabled = false;
            if (r.error) { out.textContent = ''; err.textContent = r.error; return; }
            out.textContent = '';
            var top = el('div', 'x-card'); top.style.textAlign = 'center';
            if (r.skin_hex) { var sw = el('div'); sw.style.cssText = 'width:110px;height:110px;margin:0 auto 10px;border-radius:50%;box-shadow:0 0 0 6px #fff,0 0 0 8px #e88aa3;background:' + r.skin_hex; top.append(sw); }
            top.append(el('b', '', 'Your undertone: ' + (r.undertone ? r.undertone.charAt(0).toUpperCase() + r.undertone.slice(1) : 'not sure')), el('br'), el('small', '', (r.depth ? r.depth.charAt(0).toUpperCase() + r.depth.slice(1) + ' skin' : '')));
            out.append(top);
            var FIT = { best: ['Best match', '#e6f7ea'], close: ['Close', '#f3efe9'], lighter: ['A little lighter', '#f3efe9'], darker: ['A little deeper', '#f3efe9'] };
            if (r.matches && r.matches.length) {
                out.append(el('div', 'nwx-lbl', 'Your best matches'));
                r.matches.forEach(function (m) {
                    var x = list.find(function (y) { return y.p.i === m.id; }); if (!x) return;
                    var hex = (x.shades.find(function (s) { return s[0] === m.shade; }) || [])[1] || '#ddd';
                    var c = el('div', 'x-card'), row = el('div', 'nwx-row'), sw2 = el('span', 'x-swatch'); sw2.style.background = hex;
                    var t = el('div'); t.style.flex = '1'; t.append(el('b', '', m.shade), el('br'), el('small', '', x.p.brand + ' ' + x.p.name + ' · ' + money(x.p.price)));
                    var f = FIT[m.fit] || FIT.close, pill = el('span', 'nwx-pill', f[0]); pill.style.background = f[1];
                    row.append(sw2, t, pill); c.append(row);
                    if (m.why) { var w = el('small', '', m.why); w.style.display = 'block'; w.style.marginTop = '8px'; c.append(w); }
                    var bb = el('div', 'nwx-btns');
                    bb.append(btn('Add this shade', function (e) {
                        var card2 = x.p.card; if (typeof setCardShade === 'function') setCardShade(card2, m.shade);
                        var a = card2.querySelector('.add-to-cart-btn'); if (a) { a.click(); e.target.textContent = 'Added ✓'; e.target.disabled = true; }
                    }), btn('View', function () { if (typeof setCardShade === 'function') setCardShade(x.p.card, m.shade); close(); if (C()) C().view(x.p.i); }, 'alt'));
                    c.append(bb); out.append(c);
                });
            }
            talk(out, 'sparkle', r.tip || 'Tip: daylight by a window gives the truest match ☀️');
            out.append(el('p', 'x-note', 'Screens and cameras change colours a little, so the shade may look slightly different on your lips.'));
        }
    }

    /* =========================================================
       11. Finish line
       ========================================================= */
    var LIFE = [[/sheet mask|\bmask\b(?!.*sleeping)|lip|tint|lipstick|gloss|liner|mascara|brow|palette|blush|cushion|foundation|powder|concealer|cheek/i, 0],
        [/sleeping mask|sleeping pack/i, 70], [/pad/i, 35], [/toner|essence|mist/i, 42], [/sun|spf/i, 42], [/serum|ampoule/i, 56],
        [/cleansing oil|cleansing balm|oil/i, 56], [/cleanser|foam|wash/i, 56], [/cream|moistur|gel|lotion|emulsion/i, 60]];
    function lifeDays(name) { for (var i = 0; i < LIFE.length; i++) if (LIFE[i][0].test(name)) return LIFE[i][1]; return 0; }
    async function finishList() {
        var orders = await myOrders(), seen = {}, out = [], snooze = store('nw_finish_snooze') || {};
        orders.filter(function (o) { return o.status !== 'cancelled'; }).sort(function (a, b) { return b.at - a.at; }).forEach(function (o) {
            var start = o.at;
            (o.history || []).forEach(function (h) { if (h.s === 'delivered') start = h.at; });
            (o.items || []).forEach(function (i) {
                var base = String(i.name || '').split(' · ')[0], k = sq(i.brand) + sq(base); if (seen[k]) return; seen[k] = 1;
                var d = lifeDays(base) * Math.max(1, i.qty || 1); if (!d) return;
                var used = (Date.now() - start) / (d * 864e5); if (used < 0.6 || used > 2.5) return;
                if (snooze[k] && snooze[k] > Date.now()) return;
                out.push({ k: k, brand: i.brand, name: base, img: i.img, used: Math.min(1, used), runs: start + d * 864e5, p: findProduct(i.brand, base) });
            });
        });
        return out.sort(function (a, b) { return b.used - a.used; });
    }
    function typeWord(n) { var m = /(toner|essence|serum|ampoule|cream|sunscreen|cleanser|foam|oil|balm|pads|gel|lotion|mist)/i.exec(n); return m ? m[1].toLowerCase() : 'favourite'; }
    async function renderFinish() {
        if (!me()) { var o = document.getElementById('nwFinish'); if (o) o.remove(); return; }
        var list = await finishList();
        var page = document.getElementById('account-profile'); if (!page) return;
        if (!list.length) { var o2 = document.getElementById('nwFinish'); if (o2) o2.remove(); return; }
        var sec = profileCard('nwFinish', ['nwPoints', 'nwStaff']); if (!sec) return;
        head(sec, 'Running low soon', 'Our guess from your orders. Reorder before you run out.', 'curious');
        list.slice(0, 5).forEach(function (x) {
            var row = el('div', 'fl-item'), im = el('img'); im.src = (x.p && x.p.img) || x.img || ''; im.alt = ''; im.loading = 'lazy';
            var t = el('div'); t.style.flex = '1';
            var bar = el('div', 'fl-bar'), fill = el('i'); fill.style.width = Math.round(x.used * 100) + '%'; fill.style.background = x.used >= 0.9 ? 'linear-gradient(90deg,#ffd8a8,#e88aa3)' : 'linear-gradient(90deg,#b7e4c7,#52b788)'; bar.append(fill);
            t.append(el('small', '', x.brand || ''), el('br'), el('b', '', x.name), bar, el('small', '', (x.used >= 1 ? 'Probably finished' : 'About ' + Math.round(x.used * 100) + '% used') + ' · runs out ~' + new Date(x.runs).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })));
            var bb = el('div', 'nwx-btns'); bb.style.marginTop = '8px';
            if (x.p) bb.append(btn('Reorder · ' + money(x.p.price), function (e) { var a = x.p.card.querySelector('.add-to-cart-btn'); if (a) { a.click(); e.target.textContent = 'Added ✓'; e.target.disabled = true; } }));
            bb.append(btn('Not yet', function () { var s = store('nw_finish_snooze') || {}; s[x.k] = Date.now() + 10 * 864e5; store('nw_finish_snooze', s); renderFinish(); }, 'alt'));
            t.append(bb); row.append(im, t); sec.append(row);
        });
    }
    async function finishNudge() {
        if (!me()) return;
        var k = 'nw_finish_nudge', today = new Date().toDateString(); if (store(k) === today) return;
        var list = (await finishList()).filter(function (x) { return x.used >= 0.9; }); if (!list.length) return;
        setTimeout(function () { if (!sleeping() && C() && C().say('Your ' + typeWord(list[0].name) + ' is probably nearly empty 🧴\nSee “Running low soon” on your profile to reorder.', 'curious', 8000)) store(k, today); }, 14000);
    }

    /* =========================================================
       9. Share my routine (a picture made on the customer's device)
       ========================================================= */
    var THEMES = [['#fff4ec', '#ffe0ea', '#e8e0ff', '#1d1d1f'], ['#effaf1', '#d3f0da', '#bfe8c8', '#1d1d1f'], ['#fff8ea', '#ffe6bf', '#ffd2a0', '#1d1d1f'], ['#2b2d42', '#3b3f63', '#545a8c', '#ffffff']];
    /* the words and colours the owner saved in Admin > Routine card (sitedit.js); anything left empty is the card's own */
    var RC0 = { title: 'My glow routine ✨', end: 'Shop my routine on Newria.lk', am: 'Morning', pm: 'Night', share: 'My glow routine ✨ Shop it on Newria', head: 'Share my routine', sub: 'Make a pretty card of your routine for WhatsApp, Instagram, TikTok and Facebook & more apps.' };
    function cardLook(r) {
        var o = {}; r = r || {}; Object.keys(RC0).forEach(function (k) { o[k] = r[k] || RC0[k]; });
        o.themes = THEMES.map(function (t, i) {
            var c = r.cols && r.cols[i]; if (!c || c.join() === t.slice(0, 3).join()) return t;
            var light = c.reduce(function (a, h) { var n = parseInt(h.slice(1), 16); return a + (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 3; }, 0);
            return c.concat(light < 140 ? '#ffffff' : '#1d1d1f');   /* words stay easy to read on any colour */
        });
        return o;
    }
    var RC = cardLook(((window.NEWRIA_SHOP || {}).site || {}).rcard);
    function slot(n) { return /sun|spf/i.test(n) ? 'am' : /cleansing oil|cleansing balm|sleeping|night|retin|mask|pad/i.test(n) ? 'pm' : /cream|balm/i.test(n) ? 'pm' : 'am'; }
    function catSvg(mood) {
        if (!C()) return '';
        var css = ''; try { [].forEach.call(document.styleSheets, function (s) { try { [].forEach.call(s.cssRules, function (r) { if (/\.c-[a-z]|\.m-[a-z]|\.nwcat/.test(r.cssText) && !/#nwAi|\.ai-|@media/.test(r.cssText)) css += r.cssText + '\n'; }); } catch (e) {} }); } catch (e) {}
        var holder = document.createElement('div'); holder.innerHTML = C().svg;   /* the browser tidies the drawing into proper SVG */
        var sv = holder.querySelector('svg'); if (!sv) return '';
        sv.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); sv.setAttribute('class', 'nwcat m-' + mood); sv.setAttribute('width', '400'); sv.setAttribute('height', '400');
        var st = document.createElementNS('http://www.w3.org/2000/svg', 'style'); st.textContent = css.replace(/animation[^;}]*;?/g, ''); sv.insertBefore(st, sv.firstChild);
        return new XMLSerializer().serializeToString(sv);
    }
    function loadImg(src) { return new Promise(function (res) { if (!src) return res(null); var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; }); }
    function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    function fitText(ctx, t, max) { if (ctx.measureText(t).width <= max) return t; while (t.length > 3 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; }
    function drawLogo(x, left, top, height, ink) {
        var logo = document.querySelector('header .logo');
        if (!logo || !logo.getBoundingClientRect().width) { x.fillStyle = ink; x.font = 'italic 400 ' + Math.round(height * 0.8) + 'px "Playfair Display", Georgia, serif'; x.textBaseline = 'alphabetic'; x.fillText('Newrıa', left, top + height * 0.8); return; }
        var box = logo.getBoundingClientRect(), parts = [].slice.call(logo.children).filter(function (n) { return !/santa|hat/i.test(n.className && n.className.baseVal !== undefined ? n.className.baseVal : n.className); });
        var maxH = 0; parts.forEach(function (n) { var r = n.getBoundingClientRect(); maxH = Math.max(maxH, r.bottom - box.top); });
        var k = height / Math.max(1, maxH);
        x.save(); x.textBaseline = 'alphabetic';
        parts.forEach(function (n) {
            var ch = '', src = n;
            n.childNodes.forEach(function (c) { if (c.nodeType === 3) ch += c.nodeValue; });
            ch = ch.trim(); if (!ch) return;
            var r = n.getBoundingClientRect(), cs = getComputedStyle(src), size = parseFloat(cs.fontSize);
            x.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + size + 'px ' + cs.fontFamily;
            var asc = x.measureText(ch).fontBoundingBoxAscent || size * 0.9;
            x.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + (size * k) + 'px ' + cs.fontFamily;
            x.fillStyle = ink; x.fillText(ch, left + (r.left - box.left) * k, top + (r.top - box.top + asc) * k);
        });
        var d = logo.querySelector('.pink-droplet');
        if (d) {
            var dr = d.getBoundingClientRect(), dc = getComputedStyle(d), w = parseFloat(dc.width) * k;
            var cx = left + ((dr.left + dr.right) / 2 - box.left) * k, cy = top + ((dr.top + dr.bottom) / 2 - box.top) * k;
            x.translate(cx, cy); x.rotate(Math.PI / 4); x.fillStyle = dc.backgroundColor || '#ffb3c1';
            x.beginPath(); if (x.roundRect) x.roundRect(-w / 2, -w / 2, w, w, [0, w / 2, w / 2, w / 2]); else x.rect(-w / 2, -w / 2, w, w); x.fill();
        }
        x.restore();
    }
    async function drawCard(steps, theme, about, look) {
        var R = look || RC;
        var W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; var x = c.getContext('2d'), th = R.themes[theme], ink = th[3], dark = ink === '#ffffff';
        var g = x.createLinearGradient(0, 0, W * 0.3, H); g.addColorStop(0, th[0]); g.addColorStop(0.45, th[1]); g.addColorStop(1, th[2]); x.fillStyle = g; x.fillRect(0, 0, W, H);
        var gl = x.createRadialGradient(W - 120, 120, 20, W - 120, 120, 420); gl.addColorStop(0, dark ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.75)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.fillRect(0, 0, W, H);
        try { await document.fonts.load('italic 400 150px "Playfair Display"'); } catch (e) {}
        /* Newria logo copied from the home page logo (letters, fonts, spacing and the pink droplet), without the seasonal hat */
        var L = 96;
        drawLogo(x, L, 110, 170, ink);
        x.font = '700 64px Inter, -apple-system, "Segoe UI", sans-serif'; x.fillStyle = ink; x.fillText(fitText(x, R.title, W - 2 * L), L, 380);
        if (about) { x.font = '400 40px Inter, -apple-system, "Segoe UI", sans-serif'; x.globalAlpha = .7; x.fillText(fitText(x, about, W - 2 * L), L, 440); x.globalAlpha = 1; }
        var y = about ? 520 : 480, am = steps.filter(function (s) { return s.slot === 'am'; }), pm = steps.filter(function (s) { return s.slot === 'pm'; });
        var rowH = Math.min(200, Math.floor((H - y - 420) / Math.max(1, steps.length + (am.length && pm.length ? 1 : 0)) - 18));
        async function group(label, color, list) {
            if (!list.length) return;
            x.font = '600 38px Inter, -apple-system, sans-serif'; x.fillStyle = color; x.fillText(label, L, y + 40); y += 70;
            for (var i = 0; i < list.length; i++) {
                var s = list[i];
                x.fillStyle = dark ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.78)'; rr(x, L, y, W - 2 * L, rowH, 40); x.fill();
                x.fillStyle = dark ? '#fff' : '#1d1d1f'; x.beginPath(); x.arc(L + 60, y + rowH / 2, 30, 0, Math.PI * 2); x.fill();
                x.fillStyle = dark ? '#1d1d1f' : '#fff'; x.font = '700 32px Inter, sans-serif'; x.textAlign = 'center'; x.fillText(String(i + 1), L + 60, y + rowH / 2 + 11); x.textAlign = 'left';
                var im = await loadImg(s.img), iw = rowH * 0.62, ih = rowH * 0.8;
                if (im) { x.save(); rr(x, L + 115, y + (rowH - ih) / 2, iw, ih, 22); x.clip(); var sc = Math.max(iw / im.width, ih / im.height); x.drawImage(im, L + 115 + (iw - im.width * sc) / 2, y + (rowH - ih) / 2 + (ih - im.height * sc) / 2, im.width * sc, im.height * sc); x.restore(); }
                var tx = L + 115 + iw + 30, tw = W - 2 * L - (tx - L) - 30;
                x.fillStyle = ink; x.globalAlpha = .65; x.font = '400 34px Inter, sans-serif'; x.fillText(fitText(x, s.brand || '', tw), tx, y + rowH / 2 - 8); x.globalAlpha = 1;
                x.font = '700 40px Inter, sans-serif'; x.fillText(fitText(x, s.name, tw), tx, y + rowH / 2 + 40);
                y += rowH + 18;
            }
            y += 14;
        }
        await group('☀️  ' + R.am.toUpperCase(), dark ? '#ffd9a0' : '#8a6a2f', am);
        await group('🌙  ' + R.pm.toUpperCase(), dark ? '#c9c4ff' : '#4b4a8a', pm);
        var svg = catSvg('love'), ci = svg ? await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)) : null;
        if (ci) x.drawImage(ci, W - 360, H - 400, 300, 300);
        x.fillStyle = ink; x.font = '700 44px Inter, sans-serif'; if (R.end !== RC0.end) { for (var fs = 44; fs > 28 && x.measureText(R.end).width > 610; ) x.font = '700 ' + (fs -= 2) + 'px Inter, sans-serif'; x.fillText(fitText(x, R.end, 610), L, H - 150); } else x.fillText(R.end, L, H - 150);
        return c;
    }
    /* ---------- the shared link opens this exact card, with the customer's name, on the website ----------
       Everything the card shows is inside the link itself (first name, style, skin note and the products), so nothing else
       from the customer's account is ever shared and no account is needed to open it. */
    function routineLink(steps, theme, about) {
        var u = me() || {}, d = { n: String(u.firstName || u.name || '').trim().split(/\s+/)[0].slice(0, 20), t: theme, a: about, s: steps.filter(function (s) { return !s.off; }).map(function (s) { var p = findProduct(s.brand, s.name); return p && p.card ? [p.card.dataset.id, s.slot === 'pm' ? 1 : 0] : null; }).filter(Boolean) };
        var b = ''; new TextEncoder().encode(JSON.stringify(d)).forEach(function (c) { b += String.fromCharCode(c); });
        return location.origin + '/?routine=' + btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }
    function readRoutine(t) {
        try {
            var b = atob(String(t).slice(0, 3000).replace(/-/g, '+').replace(/_/g, '/')), d = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, function (c) { return c.charCodeAt(0); })));
            var all = catalog(), steps = (Array.isArray(d.s) ? d.s : []).slice(0, 7).map(function (x) {
                var p = all.find(function (q) { return q.card && q.card.dataset.id === String(x[0]); });
                return p ? { p: p, brand: p.brand, name: p.name, img: p.img, slot: x[1] ? 'pm' : 'am' } : null;
            }).filter(Boolean);
            return { name: String(d.n || '').replace(/[^\p{L}\p{M}' -]/gu, '').slice(0, 20), theme: THEMES[d.t] ? d.t : 0, about: String(d.a || '').replace(/[<>]|https?:\S*/g, '').slice(0, 50), steps: steps };
        } catch (e) { return null; }
    }
    /* opens that exact product with its details showing */
    function toProduct(p) {
        close(); C().view(p.i);
        var n = 0; (function show() {
            var c = document.querySelector('main.page.active .product-display-card'), t = c && c.querySelector('.cd-toggle');
            if (!t) { if (n++ < 20) setTimeout(show, 150); return; }
            if (!c.classList.contains('cd-open')) t.click();
            window.scrollTo(0, 0);
        })();
    }
    function viewShared(d) {
        var who = d.name || 'A Newria customer', b = open((d.name ? d.name + '’s' : 'A shared') + ' routine', 'Shared with you from Newria'), th = RC.themes[d.theme];
        var card = el('div', 'nw-rcard' + (th[3] === '#ffffff' ? ' dark' : '')); card.style.cssText = '--r1:' + th[0] + ';--r2:' + th[1] + ';--r3:' + th[2];
        var top = el('div', 'nw-rtop'), tx = el('div');
        tx.append(el('b', '', who), el('small', '', d.about || RC.title)); top.append(el('span', 'nw-rav', who.slice(0, 2).toUpperCase()), tx); card.append(top);
        [['am', '☀️', RC.am], ['pm', '🌙', RC.pm]].forEach(function (g) {
            var list = d.steps.filter(function (s) { return s.slot === g[0]; }); if (!list.length) return;
            var l = el('div', 'nw-rlbl'); l.append(el('span', '', g[1]), g[2]); card.append(l);
            list.forEach(function (s, n) {
                var go = function () { toProduct(s.p); }, r = el('div', 'nw-rrow'), ph = el('button', 'nw-rph'), im = el('img'), t = el('div', 'nw-rt'), buy = el('div', 'nw-rbuy'), v = el('button', '', 'View product');
                ph.type = v.type = 'button'; ph.setAttribute('aria-label', 'View ' + s.brand + ' ' + s.name); v.setAttribute('aria-label', 'View product: ' + s.brand + ' ' + s.name); ph.onclick = v.onclick = go;
                im.src = s.img || 'media/photo-coming-soon.webp'; im.alt = ''; ph.append(im, el('i', '', String(n + 1)));
                t.append(el('small', '', s.brand), el('b', '', s.name));
                buy.append(el('span', '', s.p.price ? 'LKR ' + Number(s.p.price).toLocaleString('en-US') : ''), v);
                r.append(ph, t, buy); card.append(r);
            });
        });
        card.append(el('p', 'nw-rend', RC.end)); b.append(card);
    }
    (function () {
        var t = new URLSearchParams(location.search).get('routine'); if (!t) return;
        var n = 0; (function wait() {
            if (!catalog().length && n++ < 40) return setTimeout(wait, 250);
            var d = readRoutine(t);
            try { var q = new URLSearchParams(location.search); q.delete('routine'); q = q.toString(); history.replaceState(history.state, '', location.pathname + (q ? '?' + q : '')); } catch (e) {}
            if (d && d.steps.length) viewShared(d);
        })();
    })();
    async function share() {
        var b = open('Share my routine', 'Turn your routine into a card for WhatsApp, Instagram, TikTok and Facebook & more apps.');
        waiting(b, 'Gathering your products… 💕');
        var orders = await myOrders(), seen = {}, steps = [];
        function addItem(brand, name, img) {
            var base = String(name || '').split(' · ')[0], k = sq(brand) + sq(base); if (seen[k]) return;
            if (!lifeDays(base) && !/toner|serum|cream|sun|cleans|essence|ampoule|mask|pad|oil|balm|gel|lotion|mist/i.test(base)) return;   // skincare only
            if (/lip|tint|lipstick|gloss|liner|mascara|brow|palette|blush|cushion|foundation|powder/i.test(base)) return;
            seen[k] = 1; var p = findProduct(brand, base); steps.push({ brand: brand || (p && p.brand) || '', name: base, img: (p && p.img) || img || '', slot: slot(base) });
        }
        try { cart.forEach(function (i) { addItem(i.brand, i.name, i.img); }); } catch (e) {}
        orders.forEach(function (o) { if (o.status !== 'cancelled') (o.items || []).forEach(function (i) { addItem(i.brand, i.name, i.img); }); });
        steps = steps.slice(0, 7);
        var theme = 0, about = '';
        if (!steps.length) {
            b.textContent = ''; talk(b, 'sad', 'Your routine card fills itself from your orders and your cart. Add something to your cart and come back! 🛍️');
            var go = el('div', 'nwx-btns'); go.style.justifyContent = 'center';
            go.append(btn('Shop skincare', function () { close(); if (typeof showPage === 'function') { showPage('skincare-category'); window.scrollTo(0, 0); } }), btn('Shop lipcare', function () { close(); if (typeof showPage === 'function') { showPage('lipcare-category'); window.scrollTo(0, 0); } }, 'alt'));
            b.append(go); return;
        }
        draw();
        async function draw() {
            b.textContent = '';
            var prev = el('img', 'x-cardimg'); prev.alt = 'Your routine card'; b.append(prev);
            var canvas = await drawCard(steps.filter(function (s) { return !s.off; }), theme, about); prev.src = canvas.toDataURL('image/jpeg', 0.9);
            b.append(el('div', 'nwx-lbl', 'Card style'));
            var ts = el('div', 'x-themes');
            RC.themes.forEach(function (t, i) { var s = el('button', i === theme ? 'on' : ''); s.type = 'button'; s.setAttribute('aria-label', 'Style ' + (i + 1)); s.style.background = 'linear-gradient(160deg,' + t[0] + ',' + t[2] + ')'; s.onclick = function () { theme = i; draw(); }; ts.append(s); });
            b.append(ts);
            b.append(el('div', 'nwx-lbl', 'About my skin (optional)'));
            var ab = el('input', 'nwx-field'); ab.type = 'text'; ab.maxLength = 50; ab.value = about;
            ab.onchange = function () { about = ab.value.replace(/[<>]/g, '').trim(); draw(); }; b.append(ab);
            b.append(el('div', 'nwx-lbl', 'Steps (tap to move between morning and night)'));
            var list = el('div', 'x-steps');
            steps.forEach(function (s) {
                var r = el('div', 'x-step'); if (s.off) r.style.opacity = '.4';
                var im = el('img'); im.src = s.img; im.alt = '';
                var t = el('div', 't'); t.append(el('small', '', s.brand), el('br'), el('b', '', s.name));
                var sp = findProduct(s.brand, s.name); if (sp && C()) { im.style.cursor = t.style.cursor = 'pointer'; im.onclick = t.onclick = function () { close(); C().view(sp.i); }; t.title = 'View product'; }
                var sl = el('button', '', s.slot === 'am' ? '☀️ ' + RC.am : '🌙 ' + RC.pm); sl.type = 'button'; sl.onclick = function () { s.slot = s.slot === 'am' ? 'pm' : 'am'; draw(); };
                var rm = el('button', '', s.off ? 'Add back' : 'Hide'); rm.type = 'button'; rm.onclick = function () { s.off = !s.off; draw(); };
                r.append(im, t, sl, rm); list.append(r);
            });
            b.append(list);
            var row = el('div', 'nwx-btns'); row.style.justifyContent = 'center'; row.style.marginTop = '16px';
            var canShare = !!(navigator.canShare && window.File);
            row.append(btn('Share', function () {
                if (window.NewriaShare) return window.NewriaShare({ title: 'My Newria routine', text: RC.share, url: routineLink(steps, theme, about), files: function () { return new Promise(function (res) { canvas.toBlob(function (bl) { res(bl ? [new File([bl], 'my-newria-routine.png', { type: 'image/png' })] : null); }, 'image/png'); }); } });
                canvas.toBlob(async function (blob) {
                    var file = new File([blob], 'my-newria-routine.png', { type: 'image/png' });
                    if (canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: 'My Newria routine' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
                    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-newria-routine.png'; document.body.append(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
                }, 'image/png');
            }));
            if (window.NewriaCalendar) {
                var calB = btn('Add to my calendar', function () {
                    var keep = steps.filter(function (s) { return !s.off; }), to = function (sl) { return keep.filter(function (s) { return s.slot === sl; }).map(function (s) { return { b: s.brand, n: s.name }; }); };
                    var ask = el('div', 'x-card'); ask.append(el('p', '', 'Add this routine to your skincare calendar? Newria AI will remind you of your morning and night steps when you visit.'));
                    var ar = el('div', 'nwx-btns'); ar.append(btn('Yes, add and remind me', function () { NewriaCalendar.addRoutine(to('am'), to('pm'), undefined, true); ask.textContent = ''; ask.append(el('p', '', 'Added to your skincare calendar 📅')); }), btn('No thanks', function () { ask.remove(); }, 'alt'));
                    ask.append(ar); row.after(ask);
                }, 'alt'); row.append(calB);
            }
            if (canShare) row.append(btn('⬇ Save image', function () { canvas.toBlob(function (blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'my-newria-routine.png'; document.body.append(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); }, 'image/png'); }, 'alt'));
            b.append(row);
        }
    }
    function renderShareCard() {
        if (!me()) { var o = document.getElementById('nwShare'); if (o) o.remove(); return; }
        var sec = profileCard('nwShare', ['nwDiaryCard', 'nwBadges', 'nwPoints']); if (!sec) return;
        head(sec, RC.head, RC.sub, 'love');
        var r = el('div', 'nwx-btns'); r.append(btn('Make my card', share)); sec.append(r);
    }

    /* ---------- doors ---------- */
    window.NewriaIdeas2 = { fresh: fresh, shade: shadeMatch, share: share, card: { words: RC0, colours: THEMES, draw: function (v, theme) {   /* the preview in Admin > Routine card */
        var some = catalog().filter(function (p) { return p.card && /toner|serum|cream|sun/i.test(p.name); }), pick = [/toner/i, /sun/i, /serum/i, /cream/i].map(function (q) { return some.find(function (p) { return q.test(p.name) && !/coming-soon/.test(p.img || ''); }); }).filter(Boolean);
        return drawCard(pick.map(function (p, i) { return { brand: p.brand, name: p.name, img: p.img, slot: i < 2 ? 'am' : 'pm' }; }), theme, '', cardLook(v));
    } }, drawLogo: drawLogo, catSvg: catSvg };
    var prof = document.getElementById('account-profile');
    function profileRefresh() { renderCatName(); renderGuard(); renderShareCard(); renderFinish(); }
    if (prof && window.MutationObserver) new MutationObserver(function () { if (prof.classList.contains('active')) setTimeout(profileRefresh, 120); }).observe(prof, { attributes: true, attributeFilter: ['class'] });
    function start() {
        decorateAll(); greet(); napTick(); setInterval(napTick, 60000);
        setTimeout(function () { freshNudge(); finishNudge(); }, 3000);
        var lastUser = me(); syncPrefs();
        setInterval(function () { var u = me(); if (u !== lastUser) { lastUser = u; decorateAll(); syncPrefs(); } }, 3000);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start, 0);
})();
