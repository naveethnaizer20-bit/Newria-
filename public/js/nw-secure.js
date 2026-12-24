/* Owner protection: the emailed security code box, the hidden owner safe (press and hold the profile picture for 3 seconds),
   and the category a product belongs to for the admin stock and price filters. The server checks everything again. */
(function () {
    'use strict';
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function btn(t, fn, c) { var b = el('button', 'nwin-btn' + (c ? ' ' + c : ''), t); b.type = 'button'; b.onclick = fn; return b; }
    async function api(path, body) {
        try {
            var r = await fetch((window.NEWRIA_API || '') + '/api/' + path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            var d = await r.json(); d.ok = r.ok; return d;
        } catch (e) { return { ok: false, error: 'Cannot reach the server. Please try again.' }; }
    }
    function box(title, sub) {
        var ov = el('div'); ov.id = 'nwReceipt'; ov.className = 'nws-lock';
        var card = el('div', 'nwin-rc'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', title);
        card.append(el('h3', '', title)); if (sub) card.append(el('p', 'nwin-sub', sub));
        ov.append(card); document.body.append(ov);
        ['touchstart', 'keydown'].forEach(function (t) { ov.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); });
        return { ov: ov, card: card, shut: function () { ov.remove(); } };
    }
    function field(label, type) { var i = el('input', 'nws-in'); i.type = type || 'text'; i.placeholder = label; i.setAttribute('aria-label', label); i.autocomplete = 'off'; return i; }
    /* email a code, then ask for it: resolves with the code, or null when cancelled */
    async function ask(purpose) {
        var r = await api('secure', { action: 'code', purpose: purpose });
        if (!r.ok) return { error: r.error };
        return new Promise(function (done) {
            var b = box('Security code', 'We emailed a 6 digit code to ' + r.to + '. It works for 10 minutes.'), i = field('6 digit code');
            i.inputMode = 'numeric'; i.maxLength = 6;
            b.card.append(i, btn('Confirm', function () { if (/^\d{6}$/.test(i.value.trim())) { b.shut(); done({ code: i.value.trim() }); } else i.focus(); }), btn('Cancel', function () { b.shut(); done({ error: 'Cancelled. Nothing was changed.' }); }, 'alt'));
            i.focus();
        });
    }
    /* sends a change; asks for the emailed code first (always) or only when the server says it is needed */
    async function send(purpose, path, body, always) {
        if (!always) { var first = await api(path, body); if (!first.needCode) return first; }
        var got = await ask(purpose);
        if (!got || got.error) return { ok: false, error: got && got.error };
        return api(path, Object.assign({}, body, { code: got.code }));
    }
    window.NewriaCode = { send: send };

    /* ---------- product category, read from the five "All products" pages ---------- */
    var CATS = [['skincare', 'Skincare', 'products-skincare-allproducts'], ['makeup', 'Lipcare (makeup)', 'products-lipcare-all'], ['haircare', 'Haircare', 'products-haircare-all'], ['bodycare', 'Body care & more', 'products-bodycare-all'], ['supp', 'Supplements', 'products-supp-all']];
    var sq = function (s) { return String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, ''); };
    var map = null;
    function catOf(brand, name) {
        if (!map) {
            map = {};
            CATS.slice().reverse().forEach(function (c) { document.querySelectorAll('#' + c[2] + ' .product-display-card').forEach(function (x) { map[sq((x.dataset.brand || '') + (x.dataset.name || ''))] = c[0]; }); });
        }
        return map[sq((brand || '') + (name || ''))] || 'skincare';
    }
    function catSelect(onchange) {
        var s = el('select', 'nws-in'); s.setAttribute('aria-label', 'Category');
        [['', 'All categories']].concat(CATS).forEach(function (c) { var o = el('option', '', c[1]); o.value = c[0]; s.append(o); });
        s.onchange = onchange; return s;
    }
    window.NewriaCats = { of: catOf, select: catSelect };

    /* ---------- the owner safe ---------- */
    var me = function () { try { return currentUser; } catch (e) { return null; } };
    function device(ua) {
        var os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows computer' : /Mac OS/.test(ua) ? 'Mac' : 'Device';
        var br = /Edg\//.test(ua) ? 'Edge' : /Instagram/.test(ua) ? 'Instagram' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Safari/.test(ua) ? 'Safari' : 'browser';
        return os + ' · ' + br;
    }
    var when = function (t) { return t ? new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''; };
    async function safe() {
        var st = await api('secure', { action: 'safeStatus' }); if (!st.ok) return;
        var b = box('🔐 Owner safe', 'Only the owner can open this.'), msg = el('p', 'nwin-sub'), body = el('div');
        b.card.append(body, msg, btn('Close', b.shut, 'alt'));
        function setUp() {
            body.textContent = '';
            var c = field('New safe code (at least 6 characters)', 'password'), em = field('Code from your email'); em.inputMode = 'numeric'; em.hidden = true;
            var go = btn('Email me a code', async function () {
                if (em.hidden) { var r = await api('secure', { action: 'code', purpose: 'safe' }); msg.textContent = r.ok ? 'Code sent to ' + r.to : r.error; if (r.ok) { em.hidden = false; go.textContent = 'Save safe code'; } return; }
                var x = await api('secure', { action: 'safeSet', code: c.value, emailCode: em.value }); msg.textContent = x.ok ? 'Safe code saved. Enter it to open.' : x.error; if (x.ok) enter();
            });
            body.append(c, em, go);
        }
        function enter() {
            body.textContent = '';
            var c = field('Safe code', 'password');
            var go = btn('Open', async function () { var x = await api('secure', { action: 'safeOpen', code: c.value }); if (!x.ok) { msg.textContent = x.error; return; } msg.textContent = ''; show(x); });
            c.onkeydown = function (e) { if (e.key === 'Enter') go.click(); };
            body.append(c, go, btn('Forgot the code?', setUp, 'alt'));
        }
        function show(x) {
            var token = x.token;
            function draw(devices) {
                body.textContent = '';
                body.append(el('h4', '', 'Devices with admin access'));
                devices.forEach(function (d) {
                    var row = el('div', 'nws-dev'), t = el('span'); t.append(el('b', '', device(d.device) + (d.current ? ' (this device)' : '')), el('small', '', d.email + ' · ' + d.role + (d.ip ? ' · ' + d.ip : '') + (d.seen ? ' · last used ' + when(d.seen) : '')));
                    row.append(t);
                    if (!d.current) row.append(btn('Remove', async function () { var r = await api('secure', { action: 'safeRevoke', token: token, device: d.id }); if (r.ok) draw(r.devices); else msg.textContent = r.error; }));
                    body.append(row);
                });
                body.append(el('h4', '', 'Changes made in admin accounts'));
                var log = el('div', 'nws-log');
                if (!x.log.length) log.append(el('small', '', 'Nothing yet.'));
                x.log.forEach(function (e) { var r = el('div'); r.append(el('span', '', e.what), el('small', '', when(e.at) + ' · ' + e.by)); log.append(r); });
                body.append(log);
            }
            draw(x.devices);
        }
        if (st.hasCode) enter(); else setUp();
    }
    /* hidden on purpose: no button anywhere. The owner presses and holds the profile picture for 3 seconds. */
    var hold = 0, stop = function () { clearTimeout(hold); };
    document.addEventListener('pointerdown', function (e) {
        var u = me();
        if (!u || u.role !== 'owner' || !e.target.closest || !e.target.closest('#profAvatar')) return;
        stop(); hold = setTimeout(safe, 3000);
    });
    ['pointerup', 'pointercancel', 'pointerleave', 'scroll'].forEach(function (t) { document.addEventListener(t, stop, { passive: true }); });
    document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('#profAvatar')) e.preventDefault(); });
})();
