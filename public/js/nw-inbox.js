/* The customer's notification box on the profile page, the red count on the profile icon, and e-receipts (also in My orders). */
(function () {
    'use strict';
    var items = [], unread = 0, timer = 0, box, list, pop;
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function me() { try { return currentUser; } catch (e) { return null; } }
    async function api(path, body) {
        try {
            var r = await fetch((window.NEWRIA_API || '') + '/api/' + path, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
            var d = await r.json(); d.ok = r.ok; return d;
        } catch (e) { return { ok: false }; }
    }
    var money = function (n) { return 'LKR ' + Number(n || 0).toLocaleString('en-US'); };
    var day = function (t) { return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
    var PAY = { cod: 'Cash on delivery', bank: 'Bank transfer', card: 'Card payment', koko: 'Koko', mintpay: 'Mintpay', payzy: 'Payzy' };
    var ICON = { order: '📦', receipt: '🧾', friend: '👯', challenge: '🏆', update: '📣', rejected: '⚠️' };

    function dot(b, label) {
        if (!b) return;
        var n = b.querySelector('.nwin-dot');
        if (!unread) { if (n) n.remove(); b.setAttribute('aria-label', label); return; }
        if (!n) { n = el('span', 'nwin-dot'); b.append(n); }
        n.textContent = unread > 9 ? '9+' : unread;
        b.setAttribute('aria-label', label + ', ' + unread + ' new');
    }
    function badge() { dot(document.getElementById('profileBtn'), 'Account'); dot(document.getElementById('pfBellBtn'), 'Notifications'); }
    /* the bell beside the edit button on the profile card */
    function bell() {
        var edit = document.getElementById('pfEditBtn'); if (!edit || document.getElementById('pfBellBtn')) return;
        var b = el('button', 'pf-ico pf-bell'); b.type = 'button'; b.id = 'pfBellBtn';
        b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>';
        b.setAttribute('aria-haspopup', 'dialog');
        b.onclick = show;
        edit.parentNode.insertBefore(b, edit);
        badge();
    }
    function shutBox() { if (pop) pop.hidden = true; }
    function show() {
        render(); pop.hidden = false; box.querySelector('.nwin-x').focus();
        if (unread) { api('notify', { action: 'seen' }); unread = 0; badge(); }
        load();
    }
    function render() {
        if (!box) {
            pop = el('div'); pop.id = 'nwInbox'; pop.hidden = true;
            box = el('section', 'nwin-box'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Notifications');
            var h = el('div', 'nwin-head'); var x = el('button', 'nwin-x', '✕'); x.type = 'button'; x.setAttribute('aria-label', 'Close notifications'); x.onclick = shutBox;
            h.append(el('h3', '', '🔔 Notifications'), el('span', 'nwin-count'), x);
            list = el('div', 'nwin-list'); box.append(h, list); pop.append(box); document.body.append(pop);
            pop.onclick = function (e) { if (e.target === pop) shutBox(); };
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shutBox(); });
        }
        box.querySelector('.nwin-count').textContent = unread ? unread + ' new' : '';
        list.textContent = '';
        if (!items.length) list.append(el('p', 'nwin-empty', 'No notifications yet. Order updates, receipts, friend requests and challenges will show here.'));
        items.forEach(function (n) {
            var b = el('button', 'nwin-item' + (n.unread ? ' new' : '') + (n.kind === 'rejected' ? ' bad' : '')); b.type = 'button';
            var t = el('span', 'nwin-text'); t.append(el('b', '', n.title), el('span', '', n.text), el('small', '', day(n.at)));
            b.append(el('span', 'nwin-ico', ICON[n.kind] || '🔔'), t);
            b.onclick = function () { shutBox(); open(n); };
            list.append(b);
        });
    }
    function open(n) {
        if (n.go === 'receipt' && n.no) return receipt(n.no);
        if (n.go === 'orders' && window.NewriaOrders && NewriaOrders.mine) return NewriaOrders.mine();
        if (n.go === 'community') { var c = document.querySelector('[data-nwc-open]'); if (c) return c.click(); if (window.NewriaCommunity) return NewriaCommunity.open(); }
        if (n.go === 'account-profile') { var r = document.querySelector('#account-profile .bd-card, #account-profile .acct-card + div + div'); if (r) r.scrollIntoView({ behavior: 'smooth' }); }
    }

    /* the e-receipt of one of the customer's own orders */
    async function receipt(no, known) {
        var o = known;
        if (!o) { var r = await api('orders', { action: 'mine' }); o = r.ok && (r.orders || []).find(function (x) { return x.no === no; }); }
        var old = document.getElementById('nwReceipt'); if (old) old.remove();
        var ov = el('div'); ov.id = 'nwReceipt';
        var card = el('div', 'nwin-rc'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', 'Receipt');
        var shut = function () { ov.remove(); };
        ov.onclick = function (e) { if (e.target === ov) shut(); };
        if (!o) card.append(el('p', '', 'We could not load this receipt. Please try again.'));
        else {
            card.append(el('h3', '', 'Newria'), el('p', 'nwin-sub', 'Receipt · Order ' + o.no + ' · ' + day(o.at)));
            var tb = el('div', 'nwin-lines');
            var line = function (a, b, c) { var d = el('div', c || ''); d.append(el('span', '', a), el('span', '', b)); tb.append(d); };
            (o.items || []).forEach(function (i) { line(i.qty + ' × ' + (i.brand ? i.brand + ' ' : '') + i.name, money(i.price * i.qty)); });
            line('Subtotal', money(o.subtotal), 'sum');
            if (o.discount) line('Discount', '− ' + money(o.discount));
            if (o.points) line('Points used', '− ' + money(o.points));
            line('Delivery', o.delivery ? money(o.delivery) : 'Free');
            if (o.giftFee) line('Gift wrap', money(o.giftFee));
            if (o.voucherPaid) line('Gift voucher', '− ' + money(o.voucherPaid));
            line('Total', money(o.total), 'total');
            line('Payment', PAY[o.method] || o.method);
            line('Payment status', o.paid ? 'Paid' : o.status === 'cancelled' ? 'Cancelled' : 'Not yet confirmed');
            card.append(tb);
            var pr = el('button', 'nwin-btn', 'Print or save'); pr.type = 'button';
            pr.onclick = function () { document.body.classList.add('nwin-print'); window.print(); setTimeout(function () { document.body.classList.remove('nwin-print'); }, 500); };
            card.append(pr);
        }
        var x = el('button', 'nwin-btn alt', 'Close'); x.type = 'button'; x.onclick = shut; card.append(x);
        ov.append(card); document.body.append(ov);
    }

    async function load() {
        bell();
        if (!me()) { items = []; unread = 0; badge(); shutBox(); return; }
        var r = await api('notify', { action: 'list' }); if (!r.ok) return;
        items = r.items || []; unread = r.unread || 0;
        if (pop && !pop.hidden && unread) { api('notify', { action: 'seen' }); unread = 0; }
        badge(); render();
    }
    var later = function (ms) { clearTimeout(timer); timer = setTimeout(load, ms); };
    var prof = document.getElementById('account-profile');
    if (prof) new MutationObserver(function () { if (prof.classList.contains('active')) { later(300); } else shutBox(); }).observe(prof, { attributes: true, attributeFilter: ['class'] });
    var lastUser = '';
    setInterval(function () { var id = me() ? String(me().email || me().id) : ''; if (id !== lastUser) { lastUser = id; load(); } }, 1500);
    setInterval(function () { if (!document.hidden && me()) load(); }, 60000);
    document.addEventListener('click', function () { if (me()) later(1600); }, { passive: true, capture: true });
    bell();
    window.NewriaInbox = { receipt: receipt, refresh: load };
})();
