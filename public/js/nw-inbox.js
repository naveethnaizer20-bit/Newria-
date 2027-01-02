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
    var ICON = { order: '📦', receipt: '🧾', pending: '⏳', friend: '👯', challenge: '🏆', update: '📣', rejected: '⚠️' };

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
        if (n.go === 'pending' && n.no && window.NewriaOrders && NewriaOrders.pending) return NewriaOrders.pending(n.no);
        if (n.go === 'orders' && window.NewriaOrders && NewriaOrders.mine) return NewriaOrders.mine();
        if (n.go === 'community') { var c = document.querySelector('[data-nwc-open]'); if (c) return c.click(); if (window.NewriaCommunity) return NewriaCommunity.open(); }
        if (n.go === 'account-profile') { var r = document.querySelector('#account-profile .bd-card, #account-profile .acct-card + div + div'); if (r) r.scrollIntoView({ behavior: 'smooth' }); }
    }

    /* the e-receipt of one of the customer's own orders */
    async function receipt(no, known) {
        var o = known;
        if (!o) { var r = await api('orders', { action: 'mine' }); o = r.ok && (r.orders || []).concat(r.pending || []).find(function (x) { return x.no === no; }); }
        var old = document.getElementById('nwReceipt'); if (old) old.remove();
        var ov = el('div'); ov.id = 'nwReceipt';
        var card = el('div', 'nwin-rc'); card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-label', 'Receipt');
        var shut = function () { ov.remove(); };
        ov.onclick = function (e) { if (e.target === ov) shut(); };
        if (!o) card.append(el('p', '', 'We could not load this receipt. Please try again.'));
        else {
            /* a receipt laid out like a printed one: the shop, the order details, who it is for, every item, totals and payment */
            card.classList.add('nwrc');
            var top = el('div', 'nwrc-top'), lg = document.querySelector('header .logo');
            if (lg) { var cl = lg.cloneNode(true); cl.removeAttribute('id'); cl.removeAttribute('onclick'); cl.querySelectorAll('.ny-hat').forEach(function (h) { h.remove(); }); cl.classList.add('nwrc-logo'); top.append(cl); }
            else top.append(el('h3', '', 'Newria'));
            top.append(el('span', 'nwrc-pill', 'E-RECEIPT'));
            card.append(top);
            var when = new Date(o.at || Date.now());
            var stat = o.paid ? 'Paid' : o.status === 'cancelled' ? 'Cancelled' : o.method === 'cod' ? 'Pay on delivery' : o.method === 'bank' ? 'Pending payment' : 'Awaiting payment';
            var meta = el('div', 'nwrc-meta'), mt = function (k, v, c) { var d = el('div'); d.append(el('small', '', k), el('b', c || '', v)); meta.append(d); };
            mt('Order number', o.no);
            mt('Date', when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }));
            mt('Payment method', PAY[o.method] || o.method);
            mt('Payment status', stat, 'nwrc-st ' + (o.paid ? 'ok' : o.status === 'cancelled' ? 'no' : 'wait'));
            card.append(meta);
            var sh = o.shipping || {};
            if (sh.name) {
                var who = el('div', 'nwrc-who'); who.append(el('small', '', 'Billed and delivered to'), el('b', '', sh.name));
                [sh.phone, sh.email, [sh.address1, sh.address2].filter(Boolean).join(', '), [sh.city, sh.district, sh.postal].filter(Boolean).join(', ')].filter(Boolean).forEach(function (t) { who.append(el('span', '', t)); });
                card.append(who);
            }
            var tb = el('div', 'nwin-lines nwrc-items');
            var head = el('div', 'nwrc-h'); head.append(el('span', '', 'Item'), el('span', '', 'Amount')); tb.append(head);
            (o.items || []).forEach(function (i) {
                var d = el('div', 'nwrc-it'), t = el('span'); t.append(el('b', '', (i.brand ? i.brand + ' ' : '') + i.name), el('small', '', i.qty + ' × ' + money(i.price)));
                /* the product photo, like the e-receipt email */
                var ph = el('span', 'nwrc-ph'), src = String(i.img || '');
                if (/^(images|media)\/[\w\-./%]+\.(jpe?g|png|webp|gif)$/i.test(src.replace(/^\/+/, '')) && !/photo-coming-soon/.test(src)) {
                    var im = el('img'); im.src = '/' + src.replace(/^\/+/, ''); im.alt = ''; im.loading = 'lazy'; im.onerror = function () { im.remove(); }; ph.append(im);
                }
                d.append(ph, t, el('span', '', money(i.price * i.qty))); tb.append(d);
            });
            var line = function (a, b, c) { var d = el('div', c || ''); d.append(el('span', '', a), el('span', '', b)); tb.append(d); };
            line('Subtotal', money(o.subtotal), 'sum');
            if (o.discount) line('Discount', '− ' + money(o.discount));
            if (o.points) line('Points used', '− ' + money(o.points));
            line('Delivery', o.delivery ? money(o.delivery) : 'Free');
            if (o.giftFee) line('Gift wrap', money(o.giftFee));
            if (o.voucherPaid) line('Gift voucher', '− ' + money(o.voucherPaid));
            line('Total', money(o.total), 'total');
            card.append(tb);
            var S = window.NEWRIA_SHOP || {}, foot = el('div', 'nwrc-foot');
            foot.append(el('b', '', 'Thank you for shopping with Newria'), el('span', '', 'newria.com.lk' + (S.email ? ' · ' + S.email : '') + (S.whatsapp ? ' · WhatsApp +' + String(S.whatsapp).replace(/\D/g, '') : '')), el('span', '', 'This e-receipt was issued for order ' + o.no + '. Please keep it for your records.'));
            card.append(foot);
            /* a bank transfer that is still waiting: the payment slip can be uploaded right here */
            if (!o.paid && o.method === 'bank' && o.status !== 'cancelled' && window.NewriaSlipBox) {
                var up = el('div', 'nwrc-slip'); up.append(el('b', '', 'Already paid?'), el('span', '', 'Upload a photo or screenshot of your bank slip for this order.'), NewriaSlipBox(o, sh.phone || sh.email));
                card.append(up);
            }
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
