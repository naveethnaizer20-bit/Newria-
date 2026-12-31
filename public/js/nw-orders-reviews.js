
/* Order tracking (My orders, Track my order, admin status updates), WhatsApp button and product ratings & reviews.
   The server side is orders.js and reviews.js next to server.js. */
(function () {
    'use strict';
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function btn(t, fn, c) { var b = el('button', c || '', t); b.type = 'button'; b.onclick = fn; return b; }
    var sq = function (s) { return String(s || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, ''); };
    var money = function (n) { return typeof coMoney === 'function' ? coMoney(n) : 'LKR ' + Number(n || 0).toLocaleString(); };
    var me = function () { return typeof currentUser !== 'undefined' ? currentUser : null; };
    var api = function (p, b) { return typeof acctApi === 'function' ? acctApi(p, b) : Promise.resolve({ ok: false, error: 'Not available.' }); };
    var fmt = function (t, time) { var d = new Date(t); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + (time ? ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : ''); };

    /* ================= ORDERS ================= */
    var STEPS = [['placed', 'Placed'], ['confirmed', 'Confirmed'], ['packed', 'Packed'], ['shipped', 'Shipped'], ['delivered', 'Delivered']];
    var LABEL = { placed: 'Order placed', confirmed: 'Confirmed', packed: 'Packed', shipped: 'On the way', delivered: 'Delivered', cancelled: 'Cancelled' };
    var LKEY = 'newria_my_orders';
    function localOrders() { try { return JSON.parse(localStorage.getItem(LKEY)) || []; } catch (e) { return []; } }

    /* called by the checkout when an order is placed */
    function save(o) {
        try {
            var s = o.shipping || {};
            var payload = { no: o.no, items: (o.items || []).map(function (i) { return { id: i.id, name: i.name, brand: i.brand, price: i.price, qty: i.qty, img: i.img }; }),
                subtotal: o.subtotal, discount: o.discount, discountCode: o.discountCode, points: o.points || 0, delivery: o.delivery, total: o.total, method: o.method, shipping: s, reorder: !!o.reorder, gift: o.gift || null, voucher: o.voucherCode || '', hold: window.nwHoldId ? window.nwHoldId() : '', short: !!o.short };
            var sent = api('orders', { action: 'create', order: payload }).then(function (r) { var ok = !!(r && r.ok && r._json); window.NewriaOrderWhy = ok ? '' : (r && r.error) || '';
                if (ok) {
                    if (r.no) o.no = r.no;   /* the short order number from the shop server */
                    var l = localOrders().filter(function (x) { return x.no !== o.no; });
                    l.push({ no: o.no, contact: s.phone || s.email || '', at: Date.now() });
                    try { localStorage.setItem(LKEY, JSON.stringify(l.slice(-20))); } catch (x) {}
                }
                return ok; }, function () { return false; });
            return sent;
        } catch (e) { return Promise.resolve(false); }
    }

    var ov = null;
    function modal(title, sub) {
        close();
        ov = el('div'); ov.id = 'nwOrd';
        var box = el('div'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', title);
        box.append(el('h3', '', title)); if (sub) box.append(el('p', 'ord-sub', sub));
        ov.append(box); ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
        ['touchstart', 'keydown'].forEach(function (t) { ov.addEventListener(t, function (e) { e.stopPropagation(); if (e.key === 'Escape') close(); }, { passive: true }); });
        document.body.append(ov); document.documentElement.style.overflow = 'hidden';
        return box;
    }
    function close() { if (ov) { ov.remove(); ov = null; document.documentElement.style.overflow = ''; } }

    function steps(o) {
        if (o.status === 'cancelled') { var c = el('p', 'ord-note', 'This order was cancelled' + (o.note ? '. ' + o.note : '.')); return c; }
        var when = {}; (o.history || []).forEach(function (h) { when[h.s] = h.at; });
        var idx = Math.max(0, STEPS.findIndex(function (s) { return s[0] === o.status; }));
        var ul = el('ul', 'ord-steps');
        STEPS.forEach(function (s, i) {
            var li = el('li', i <= idx ? 'done' + (i === idx ? ' now' : '') : '', s[1]);
            if (when[s[0]]) li.append(el('small', '', new Date(when[s[0]]).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })));
            ul.append(li);
        });
        return ul;
    }
    /* owner and staff: what Newria AI found on the payment slip */
    /* two approvals: Newria AI is the first, the team's "Mark payment received" after checking the bank is the second */
    var VERDICT = { pass: ['✅ First approval: Newria AI passed this slip. Check the bank, then tap Mark payment received', 'pass'], check: ['⚠️ Newria AI is not sure: please check this slip', 'check'], fail: ['❌ Newria AI turned this slip away: it does not match this order', 'fail'] };
    function slipCheck(sl, count) {
        var ck = sl.check || { verdict: 'check', reasons: [] }, v = VERDICT[ck.verdict] || VERDICT.check, r = sl.read || {};
        var b = el('div', 'slip-ai ' + v[1]);
        var h = el('div', 'slip-ai-h'); h.append(el('b', '', v[0]), el('small', '', (sl.by === 'customer' ? 'Uploaded by the customer' : 'Checked from WhatsApp') + ' · ' + fmt(sl.at, true) + (count > 1 ? ' · slip ' + count : '')));
        b.append(h);
        var facts = el('div', 'slip-facts');
        [['Amount', r.amount != null ? money(r.amount) : (r.amount_text || '?')], ['Date', r.date || '?'], ['Reference', r.reference || '?'], ['Paid into', r.to_account || '?'], ['From', r.from_name || '?']].forEach(function (f) {
            var d = el('div'); d.append(el('small', '', f[0]), el('span', '', f[1])); facts.append(d);
        });
        b.append(facts);
        var ul = el('ul', 'slip-why');
        (ck.reasons || []).forEach(function (x) { ul.append(el('li', x.lvl, x.t)); });
        b.append(ul);
        var pic = el('div', 'slip-pic');
        var vb = btn('View slip', async function () {
            if (pic.firstChild) { pic.textContent = ''; vb.textContent = 'View slip'; return; }
            vb.disabled = true; var res = await api('slips', { action: 'image', id: sl.id }); vb.disabled = false;
            if (res.ok && res.image) { var im = el('img'); im.src = res.image; im.alt = 'Payment slip'; pic.append(im); vb.textContent = 'Hide slip'; } else pic.append(el('p', 'ord-err', res.error || 'Could not load the slip.'));
        }, 'ord-more');
        b.append(vb, pic);
        b.append(el('p', 'slip-note', 'Newria AI reads the slip. Please check the money is in your bank account before you mark it paid.'));
        return b;
    }
    /* a bank transfer (or a cash on delivery order with a slip) that is not confirmed yet */
    function urgent(o) { return !o.paid && o.status !== 'cancelled' && !o.test && (o.method === 'bank' || !!(o.slips && o.slips.length)); }
    function waited(t) { var m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + ' min' : m < 2880 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' days'; }
    function orderCard(o, opt) {
        opt = opt || {};
        var c = el('div', 'ord-card' + (opt.admin && urgent(o) ? ' urgent' : '')), top = el('div', 'ord-top'), t = el('div');
        var when = el('small'); when.append(el('span', '', fmt(o.at, true)), document.createTextNode(' · '), el('span', '', money(o.total)));
        t.append(el('b', '', 'Order ' + o.no), when);
        top.append(t, el('span', 'ord-badge ' + (o.pending ? 'pending' : o.status), o.pending ? 'Pending payment' : LABEL[o.status] || o.status));
        c.append(top); if (o.kind !== 'voucher' && !o.pending) c.append(steps(o));   /* a gift voucher is not posted, so no delivery steps */
        if (opt.admin && urgent(o)) {
            var hasSlip = !!(o.slips && o.slips.length), lastAt = hasSlip ? o.slips[o.slips.length - 1].at : o.at;
            c.append(el('div', 'ord-urgent', hasSlip ? '🔴 URGENT: slip uploaded ' + waited(lastAt) + ' ago. Check your bank and confirm the transfer'
                : (Date.now() - o.at > 48 * 3600e3 ? '🔴 URGENT: no slip after ' + waited(o.at) + '. Contact the customer' : '🔴 Bank transfer to confirm · waiting ' + waited(o.at))));
        }
        if (opt.admin) {
            var tags = el('div', 'ord-tags');
            if (o.checkNote) tags.append(el('span', 'ord-tag warn', '⚠️ ' + o.checkNote));
            if (o.reorder) tags.append(el('span', 'ord-tag re', '🫙 Reorder'));
            if (o.reorder && o.status !== 'delivered' && o.status !== 'cancelled') tags.append(el('span', 'ord-tag pts', '+100 points on delivery'));
            if (o.test) tags.append(el('span', 'ord-tag test', 'Test order'));
            if (o.firstCod && o.status !== 'cancelled' && o.status !== 'delivered') tags.append(el('span', 'ord-tag warn', '📞 First cash on delivery order: call the customer to confirm before sending'));
            if (o.shared && o.shared.length) tags.append(el('span', 'ord-tag warn', '👥 Same phone number or address as ' + o.shared.length + ' other account' + (o.shared.length === 1 ? '' : 's') + ': ' + o.shared.join(', ')));
            if (o.gift) tags.append(el('span', 'ord-tag re', '🎁 Gift' + (o.gift.wrap ? ' · wrap it (LKR ' + (o.gift.fee || 0) + ')' : '') + (o.gift.hide ? ' · no prices on the slip' : '') + (o.gift.note ? ' · note: “' + o.gift.note + '”' : '')));
            if (o.kind === 'voucher') { var gv = o.giftVoucher || {}; tags.append(el('span', 'ord-tag re', '🎟️ Gift voucher order: ' + (gv.state === 'active' ? 'code switched on · ' + money(gv.balance) + ' left' : gv.state === 'pending' ? 'the code switches on when you mark this order as paid' : gv.state === 'paused' ? 'code paused' : 'code cancelled') + (gv.to ? ' · for ' + gv.to : ''))); }
            if (o.voucherPaid) tags.append(el('span', 'ord-tag paid', '🎟️ ' + money(o.voucherPaid) + ' paid with gift voucher ' + (o.voucherCode || '') + (o.total === 0 ? ' · nothing more to pay, mark as paid' : '')));
            if (o.paid) tags.append(el('span', 'ord-tag paid', o.method === 'cod' ? '💰 Paid by transfer. Do not collect cash' : '💰 Payment received'));
            else if (o.method === 'bank' && o.status !== 'cancelled' && !(o.slips && o.slips.length)) tags.append(el('span', 'ord-tag wait', '⏳ Waiting for payment slip'));
            if (o.changed && o.changed.length) tags.append(el('span', 'ord-tag warn', '⚠️ New ' + o.changed.join(' and ') + ' since the last order. Please check before shipping'));
            if (tags.childNodes.length) c.append(tags);
            if (o.slips && o.slips.length) c.append(slipCheck(o.slips[o.slips.length - 1], o.slips.length));
        }
        if (!opt.admin && o.kind !== 'voucher' && !o.pending && window.NewriaTrackCat) { try { var tcat = NewriaTrackCat(o); if (tcat) c.append(tcat); } catch (e) {} }
        if (o.note && o.status !== 'cancelled') c.append(el('p', 'ord-note', o.note));
        if (!opt.admin && o.giftVoucher) {   /* the buyer's gift voucher code, once Newria has confirmed the payment */
            var g = o.giftVoucher, vb = el('div', 'ord-voucher');
            if (g.code && g.state === 'active') {
                var code = el('b', 'ord-vcode', g.code), cp = el('button', 'ord-btn small alt', 'Copy code'); cp.type = 'button';
                cp.onclick = function () { try { navigator.clipboard.writeText(g.code); cp.textContent = 'Copied ✓'; } catch (e) { } };
                vb.append(el('span', '', '🎟️ Your gift voucher' + (g.to ? ' for ' + g.to : '')), code,
                    el('small', '', money(g.balance) + ' left of ' + money(g.amount) + (g.expires ? ' · use by ' + fmt(g.expires) : '')), cp,
                    el('small', '', 'Share this code with the person you are giving it to. Anyone with the code can use it, so keep it private.'));
            } else if (g.state === 'pending') vb.append(el('span', '', '🎟️ Gift voucher of ' + money(g.amount)), el('small', '', 'Your code appears here once the Newria team confirms your payment.'));
            else vb.append(el('span', '', '🎟️ Gift voucher of ' + money(g.amount)), el('small', '', g.state === 'paused' ? 'This voucher is on hold. Please contact Newria.' : 'This voucher has been cancelled.'));
            c.append(vb);
        }
        if (!opt.admin && o.status !== 'cancelled' && (o.method === 'bank' || (o.method === 'cod' && (o.paid || o.slip)))) {
            var sst = o.slip && !o.paid ? o.slip.state : '';
            var pay = el('div', 'ord-pay' + (o.paid || sst === 'checking' ? ' ok' : ''));
            pay.append(el('span', '', o.paid ? 'Payment received ✓' + (o.method === 'cod' ? ' Nothing to pay on delivery.' : '') : sst === 'checking' ? o.slip.message : sst === 'retry' ? (o.slip.title ? o.slip.title + '. ' : '') + o.slip.message : 'Waiting for your payment slip'));
            if (!o.paid && sst !== 'checking' && window.NewriaSlipBox) {
                var cont = opt.contact || ''; if (!cont) { var lo = localOrders().find(function (x) { return x.no === o.no; }); cont = lo ? lo.contact : ''; }
                var sb = NewriaSlipBox(o, cont, { label: sst === 'retry' ? 'Upload another photo' : 'Upload my payment slip', onDone: function (r) { if (r.state === 'checking') { pay.className = 'ord-pay ok'; pay.firstChild.textContent = r.message; sb.remove(); } } });
                pay.append(sb);
                if (window.NewriaSlipLink) { var sl = NewriaSlipLink(o), sa = el('a', 'ord-slip-alt', sl.label.replace('Send my payment slip', 'Or send it')); sa.href = sl.href; sa.target = '_blank'; sa.rel = 'noopener'; pay.append(sa); }
            }
            c.append(pay);
        }
        if (!opt.admin && o.tracking) {
            var tr = el('div', 'ord-track-no'), tx = el('span'); tx.append(el('small', '', (o.courier || 'Courier') + ' tracking number'), el('b', '', o.tracking));
            var cp = btn('Copy', function () { navigator.clipboard.writeText(o.tracking).then(function () { cp.textContent = 'Copied'; }, function () {}); }, 'ord-btn small alt');
            tr.append(tx, cp); c.append(tr);
        }
        if (o.request) {
            var q = o.request, word = q.type === 'return' ? 'Return' : 'Cancel';
            c.append(el('p', 'ord-req', word + ' request ' + (q.state === 'open' ? (opt.admin ? 'waiting for your answer' : 'sent. We will reply soon.') : q.state) + (opt.admin && q.reason ? ': ' + q.reason : '')));
        }
        if (opt.mine) { var ask = requestBox(o, opt, c); if (ask) c.append(ask); }
        var items = el('ul', 'ord-items'); items.hidden = !opt.open;
        (o.items || []).forEach(function (i) {
            var li = el('li'), im = el('img'); im.alt = ''; im.loading = 'lazy'; if (i.img) im.src = i.img; else im.style.display = 'none';
            li.append(im, el('span', '', (i.brand ? i.brand + ' ' : '') + i.name), el('em', '', i.qty + ' × ' + money(i.price))); items.append(li);
        });
        var tot = el('div', 'ord-total'); tot.append(el('span', '', 'Total'), el('span', '', money(o.total))); items.append(tot);
        if (opt.admin) {
            var s = o.shipping || {}, cust = el('div', 'ord-cust'), ph = String(s.phone || '').replace(/\D/g, ''), wa = ph.replace(/^0/, '94');
            cust.innerHTML = '<b></b><br><a></a> · <a target="_blank" rel="noopener">WhatsApp</a><br><span></span><br><small></small>';
            cust.querySelector('b').textContent = s.name || '';
            var a = cust.querySelectorAll('a'); a[0].textContent = s.phone || ''; a[0].href = 'tel:' + ph; a[1].href = 'https://wa.me/' + wa;
            cust.querySelector('span').textContent = [s.address1, s.address2, s.city, s.district, s.postal].filter(Boolean).join(', ');
            cust.querySelector('small').textContent = 'Payment: ' + ({ card: 'Card', bank: 'Bank transfer', cod: 'Cash on delivery', koko: 'Koko', mintpay: 'Mintpay', payzy: 'Payzy' }[o.method] || o.method) + (s.notes ? ' · Note: ' + s.notes : '');
            items.append(cust);
        }
        c.append(items);
        var more = btn(opt.open ? 'Hide items' : 'Show items (' + (o.items || []).length + ')', function () { items.hidden = !items.hidden; more.textContent = items.hidden ? 'Show items (' + (o.items || []).length + ')' : 'Hide items'; }, 'ord-more');
        var foot = el('div', 'ord-foot'); foot.append(more);
        if (opt.mine && window.NewriaInbox) foot.append(btn('Receipt', function () { NewriaInbox.receipt(o.no, o); }, 'ord-btn small alt'));
        if (!opt.admin && o.request && o.request.state === 'declined' && o.request.answer) c.append(el('p', 'ord-note', 'Reason: ' + o.request.answer));
        if (opt.mine && !o.pending && o.status !== 'cancelled' && o.kind !== 'voucher') foot.append(btn('Buy again', function () { buyAgain(o); }, 'ord-btn small'));
        c.append(foot);
        if (opt.admin) {
            var row = el('div', 'ord-admin'), sel = el('select'), note = el('input'), msg = el('small'), track2;
            sel.setAttribute('aria-label', 'Order status');
            Object.keys(LABEL).forEach(function (k) { var op = el('option', '', LABEL[k]); op.value = k; if (k === o.status) op.selected = true; sel.append(op); });
            note.type = 'text'; note.placeholder = 'Note for the customer'; note.value = o.note || ''; note.maxLength = 300;
            var sv = btn('Save', async function () {
                sv.disabled = true; msg.textContent = 'Saving…';
                var r = await api('orders', Object.assign({ action: 'status', no: o.no, status: sel.value, note: note.value }, track2()));
                sv.disabled = false;
                if (r.ok && r.order) { var n = orderCard(r.order, opt); c.replaceWith(n); } else msg.textContent = r.error || 'Could not save.';
            }, 'ord-btn small');
            if (o.method !== 'card' && o.status !== 'cancelled') {
                var pb = btn(o.paid ? 'Undo payment received' : '💰 Mark payment received', async function () {
                    var lastSlip = o.slips && o.slips.length ? o.slips[o.slips.length - 1] : null, failed = lastSlip && lastSlip.check && lastSlip.check.verdict === 'fail';
                    if (!o.paid && !pb.dataset.sure) { pb.dataset.sure = '1'; pb.textContent = (failed ? '⚠️ The slip does not match. ' : '') + 'Tap again: ' + money(o.total) + ' is in your bank for ' + o.no + '?'; return; }
                    pb.disabled = true;
                    var r = await api('orders', { action: 'paid', no: o.no, paid: !o.paid });
                    if (r.ok && r.order) { var n = orderCard(r.order, opt); c.replaceWith(n); } else { pb.disabled = false; msg.textContent = r.error || 'Could not save.'; }
                }, 'ord-btn small ord-paybtn' + (o.paid ? ' alt' : ''));
                c.append(pb);
            }
            sel.onchange = function () {
                var lose = (o.earned || 0), back = (o.points || 0);
                msg.textContent = sel.value === 'cancelled' && o.status !== 'cancelled' && (lose || back)
                    ? '⚠️ Cancelling ' + (lose ? 'removes the ' + lose + ' points this order earned' : '') + (lose && back ? ' and ' : '') + (back ? 'gives back the ' + back + ' points the customer used' : '') + '.'
                    : sel.value === 'delivered' && o.reorder && o.status !== 'delivered' ? 'Marking it delivered gives the customer their reorder points.' : '';
            };
            var cour = el('input'), trk = el('input');
            cour.type = trk.type = 'text'; cour.placeholder = 'Courier name'; trk.placeholder = 'Tracking number'; cour.maxLength = 40; trk.maxLength = 60;
            cour.value = o.courier || ''; trk.value = o.tracking || ''; cour.setAttribute('aria-label', 'Courier name'); trk.setAttribute('aria-label', 'Tracking number');
            track2 = function () { return { courier: cour.value, tracking: trk.value }; };
            if (o.request && o.request.state === 'open') {
                var ans = el('div', 'ord-req-btns');
                var answer = async function (ok) {
                    var why = ok ? '' : (prompt('Tell the customer the reason in a few words') || '');
                    var r = ok && o.request.type === 'cancel' ? await api('orders', { action: 'status', no: o.no, status: 'cancelled' }) : await api('orders', { action: 'resolve', no: o.no, ok: ok, reason: why });
                    if (r.ok && r.order) c.replaceWith(orderCard(r.order, opt)); else msg.textContent = r.error || 'Could not save.';
                };
                ans.append(btn(o.request.type === 'cancel' ? 'Approve and cancel order' : 'Approve return', function () { answer(true); }, 'ord-btn small'), btn('Decline', function () { answer(false); }, 'ord-btn small alt'));
                c.append(ans);
            }
            row.append(sel, note, cour, trk, sv); c.append(row, msg);
        }
        return c;
    }
    /* "Ask to cancel" before the parcel leaves, "Ask to return" for 7 days after delivery */
    function requestBox(o, opt, card) {
        var got = (o.history || []).filter(function (h) { return h.s === 'delivered'; }).pop();
        var type = ['placed', 'confirmed', 'packed'].indexOf(o.status) >= 0 ? 'cancel' : o.status === 'delivered' && got && Date.now() - got.at < 7 * 864e5 ? 'return' : '';
        if (!type || (o.request && (o.request.state === 'open' || o.request.type === type))) return null;
        var box = el('div', 'ord-ask');
        var open = btn(type === 'cancel' ? 'Ask to cancel' : 'Ask to return', function () {
            var why = el('textarea'), err = el('small', 'ord-err'); why.maxLength = 300; why.rows = 2;
            why.placeholder = type === 'cancel' ? 'Reason (optional)' : 'What is the reason for the return?'; why.setAttribute('aria-label', why.placeholder);
            var go = btn('Send request', async function () {
                go.disabled = true; err.textContent = '';
                var r = await api('orders', { action: 'request', no: o.no, type: type, reason: why.value });
                if (r.ok && r.order) card.replaceWith(orderCard(r.order, opt)); else { go.disabled = false; err.textContent = r.error || 'Could not send. Please try again.'; }
            }, 'ord-btn small');
            box.textContent = ''; box.append(why, go, err);
        }, 'ord-btn small alt');
        box.append(open);
        return box;
    }
    function buyAgain(o) {
        if (typeof cart === 'undefined') return;
        (o.items || []).forEach(function (i) {
            var cid = String(i.id || '').split('|')[0], card = cid && document.querySelector('.product-display-card[data-id="' + (window.CSS && CSS.escape ? CSS.escape(cid) : cid) + '"]');
            var price = (window.NewriaPrices && NewriaPrices.current(i.id)) || i.price;
            var img = i.img || (card && card.querySelector('.product-photo') ? card.querySelector('.product-photo').getAttribute('src') : '');
            var ex = cart.find(function (x) { return x.id === i.id; });
            if (ex) ex.qty += i.qty; else cart.push({ id: i.id, name: i.name, brand: i.brand, price: price, qty: i.qty, img: img });
        });
        if (typeof updateCartBadge === 'function') updateCartBadge();
        if (typeof renderCart === 'function') renderCart();
        close(); if (typeof showPage === 'function') showPage('cart-page');
    }

    /* Track my order (guests and everyone) */
    function track(no) {
        var box = modal('Track your order', 'Enter your order number and the phone number or email you used at checkout.');
        var last = localOrders().slice(-1)[0] || {};
        var n = el('input'); n.type = 'text'; n.placeholder = 'Order number'; n.autocomplete = 'off'; n.value = no || last.no || '';
        var c = el('input'); c.type = 'text'; c.placeholder = 'Phone number or email'; c.value = (no && no !== last.no) ? '' : (last.contact || ''); c.autocomplete = 'tel';
        var err = el('p', 'ord-err'), out = el('div');
        var go = btn('Track order', async function () {
            err.textContent = ''; out.textContent = '';
            if (n.value.trim().length < 5 || c.value.trim().length < 5) { err.textContent = 'Please fill in both boxes.'; return; }
            go.disabled = true; go.textContent = 'Checking…';
            var r = await api('orders', { action: 'track', no: n.value.trim(), contact: c.value.trim() });
            go.disabled = false; go.textContent = 'Track order';
            if (r.ok && r.order) out.append(orderCard(r.order, { open: true, contact: c.value.trim() })); else err.textContent = r.error || 'We could not check right now. Please try again.';
        });
        go.className = 'ord-btn';
        box.append(n, c, err, go, out);
        if (me()) box.append(btn('See all my orders', function () { close(); showPage('account-profile'); setTimeout(function () { if (window.NWProfile) NWProfile.tab('orders'); var m = document.getElementById(window.NWProfile ? 'plTabs' : 'nwMyOrders'); if (m) m.scrollIntoView({ behavior: 'smooth' }); }, 300); }, 'ord-btn alt'));
        box.append(btn('Close', close, 'ord-btn alt'));
    }

    /* a bank transfer that is not confirmed yet: opened from the notification box, to pay and upload the slip */
    async function pendingScreen(no) {
        var box = modal('Pending order', 'It becomes an order once your bank transfer is approved.'), wait = el('p', 'ord-empty', 'Loading…'); box.append(wait);
        var r = await api('orders', { action: 'mine' }); wait.remove();
        var o = r.ok && (r.pending || []).find(function (x) { return x.no === no; });
        if (o) box.append(orderCard(o, { mine: true, open: true }));
        else if (r.ok && (r.orders || []).some(function (x) { return x.no === no; })) box.append(el('p', 'ord-empty', 'Your payment is approved. You can follow this order in My orders.'));
        else box.append(el('p', 'ord-empty', r.ok ? 'This order is no longer pending.' : 'We could not load this right now. Please try again.'));
        box.append(btn('Close', close, 'ord-btn alt'));
    }

    /* My orders, in the customer profile */
    var mineBusy = false;
    async function renderMine() {
        var page = document.getElementById('account-profile'); if (!page) return;
        var sec = document.getElementById('nwMyOrders'), u = me();
        if (!u) { if (sec) sec.remove(); return; }
        if (!sec) {
            sec = el('div', 'pf-card'); sec.id = 'nwMyOrders';
            var cont = page.querySelector('.pf-continue'); page.insertBefore(sec, cont || null);
        }
        if (mineBusy) return; mineBusy = true;
        sec.textContent = '';
        var head = el('div', 'ord-head'); head.append(el('h3', '', 'My orders'));
        if (u.isAdmin) head.append(btn('Manage orders', adminScreen, 'ord-btn small'));
        sec.append(head, el('p', 'ord-empty', 'Loading your orders…'));
        var r = await api('orders', { action: 'mine' }); mineBusy = false;
        sec.lastChild.remove();
        var list = (r.ok && r.orders) || [];
        if (!list.length) { sec.append(el('p', 'ord-empty', r.ok ? (r.pending && r.pending.length ? 'You have ' + (r.pending.length === 1 ? 'a pending order' : r.pending.length + ' pending orders') + '. Open your notifications to see it.' : 'No orders yet. Your orders will appear here with their delivery status.') : 'We could not load your orders right now.')); }
        list.forEach(function (o) { sec.append(orderCard(o, { mine: true })); });
        sec.append(btn('Track an order with its number', function () { track(); }, 'ord-more ord-track'));
    }

    /* Admin: all orders and status updates */
    async function adminScreen(startFilter) {
        var box = modal('Manage orders', 'Change an order\u2019s status and the customer sees it in My orders and Track order.');
        var f = el('select'); f.setAttribute('aria-label', 'Show orders');
        [['', 'All orders']].concat(Object.keys(LABEL).map(function (k) { return [k, LABEL[k]]; })).forEach(function (x) { var o = el('option', '', x[1]); o.value = x[0]; f.append(o); });
        /* quick filters */
        var QF = [['all', 'All'], ['today', 'Placed today'], ['reorder', '🫙 Reorders'], ['slips', '🧾 Slips to check'], ['cod', 'Cash on delivery'], ['bankwait', '🔴 Bank transfers to confirm']], qf = 'all';
        var chips = el('div', 'ord-chips'), list = el('div'), all = [];
        if (typeof startFilter === 'string' && QF.some(function (x) { return x[0] === startFilter; })) qf = startFilter;
        QF.forEach(function (x) { var ch = btn(x[1], function () { qf = x[0]; chips.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b === ch); }); draw(); }, 'ord-chip' + (x[0] === qf ? ' on' : '')); chips.append(ch); });
        function pass(o) {
            if (qf === 'today') return new Date(o.at).toDateString() === new Date().toDateString();
            if (qf === 'reorder') return !!o.reorder;
            if (qf === 'cod') return o.method === 'cod';
            if (qf === 'bankwait') return urgent(o);
            if (qf === 'slips') return !o.paid && o.status !== 'cancelled' && !!(o.slips && o.slips.length);
            return true;
        }
        /* find the order for a payment slip: order number, phone, name or amount */
        function hit(o, q) {
            if (!q) return true;
            var s = o.shipping || {}, d = q.replace(/[^\d]/g, '');
            var text = [o.no, s.name, s.email].join(' ').toLowerCase();
            if (text.indexOf(q.toLowerCase()) >= 0 || text.replace(/#/g, '').indexOf(q.toLowerCase().replace(/#/g, '')) >= 0) return true;
            if (d.length >= 6 && String(s.phone || '').replace(/\D/g, '').replace(/^94/, '0').indexOf(d.replace(/^94/, '0')) >= 0) return true;
            if (d && /^[\d,.\s]*(rs|lkr)?[\d,.\s]*$/i.test(q) && Math.round(Number(d.replace(/^0+/, ''))) === Math.round(o.total)) return true;
            return false;
        }
        /* date range: From and To (either can be left empty) */
        var dFrom = el('input', 'ord-date'), dTo = el('input', 'ord-date');
        dFrom.type = dTo.type = 'date'; dFrom.setAttribute('aria-label', 'Orders from'); dTo.setAttribute('aria-label', 'Orders to');
        dFrom.onchange = dTo.onchange = function () { draw(); };
        var drow = el('div', 'ord-dates'), dl1 = el('label'), dl2 = el('label');
        dl1.append(el('span', '', 'From'), dFrom); dl2.append(el('span', '', 'To'), dTo);
        drow.append(dl1, dl2, btn('Clear', function () { dFrom.value = dTo.value = ''; draw(); }, 'ord-btn small alt'));
        function dayOf(t) { var d = new Date(t); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
        function inDates(o) { var k = dayOf(o.at); return (!dFrom.value || k >= dFrom.value) && (!dTo.value || k <= dTo.value); }

        /* select orders: print packing slips for them or mark them all as on the way */
        var picking = false, picked = {}, shownNow = [];
        var pickBtn = btn('Packing slips and sending', function () { picking = !picking; pickBtn.classList.toggle('on', picking); pbar.hidden = !picking; draw(); }, 'ord-btn alt ord-pick-btn');
        var pbar = el('div', 'ord-pbar'); pbar.hidden = true;
        var pcount = el('b', '', '0 selected');
        var pall = btn('Select all shown', function () {
            var every = shownNow.length && shownNow.every(function (o) { return picked[o.no]; });
            shownNow.forEach(function (o) { if (every) delete picked[o.no]; else picked[o.no] = true; });
            draw();
        }, 'ord-btn small alt');
        var pprint = btn('Print packing slips', function () { printSlips(chosen()); }, 'ord-btn small');
        var psend = btn('Mark as on the way', async function () {
            var list2 = chosen().filter(function (o) { return o.kind !== 'voucher' && o.status !== 'shipped' && o.status !== 'delivered' && o.status !== 'cancelled'; });
            if (!list2.length) { pmsg.textContent = 'None of the selected orders can be marked as on the way.'; return; }
            if (!confirm('Mark ' + list2.length + (list2.length === 1 ? ' order' : ' orders') + ' as on the way? Each customer sees the change in My orders.')) return;
            psend.disabled = true; var done = 0, bad = [];
            for (var i = 0; i < list2.length; i++) {
                pmsg.textContent = 'Updating ' + (i + 1) + ' of ' + list2.length + '…';
                var r = await api('orders', { action: 'status', no: list2[i].no, status: 'shipped' });
                if (r && r.ok) done++; else bad.push(list2[i].no);
            }
            psend.disabled = false; picked = {};
            pmsg.textContent = done + (done === 1 ? ' order' : ' orders') + ' marked as on the way ✓' + (bad.length ? ' Could not update: ' + bad.join(', ') : '');
            load();
        }, 'ord-btn small');
        var pmsg = el('p', 'ord-sub ord-pmsg');
        var pbtns = el('div', 'ord-pbtns'); pbtns.append(pall, pprint, psend);
        pbar.append(pcount, pbtns, pmsg);
        function chosen() { return all.filter(function (o) { return picked[o.no]; }); }
        function countPicked() { var n = chosen().length; pcount.textContent = n + ' selected'; pprint.disabled = psend.disabled = !n; }
        function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
        function printSlips(orders) {
            orders = orders.filter(function (o) { return o.kind !== 'voucher'; });   /* gift vouchers have nothing to pack */
            if (!orders.length) { pmsg.textContent = 'Gift voucher orders have nothing to pack.'; return; }
            var css = '@page{size:A5;margin:12mm}*{box-sizing:border-box}body{margin:0;font:13px/1.45 Inter,Arial,sans-serif;color:#1d1d1f}' +
                '.slip{max-width:640px;margin:0 auto;page-break-after:always;break-after:page;padding:4px 2px}.slip:last-child{page-break-after:auto;break-after:auto}' +
                '.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1.5px solid #1d1d1f;padding-bottom:10px;margin-bottom:12px}' +
                '.logo{font:italic 400 30px/1 "Playfair Display",Georgia,serif}.no{text-align:right}.no b{display:block;font-size:16px}' +
                'h3{margin:12px 0 4px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#6b6661}.to{font-size:14px}' +
                'table{width:100%;border-collapse:collapse;margin-top:4px}td,th{text-align:left;padding:6px 4px;border-bottom:1px solid #ddd;vertical-align:top}th{font-size:11px;color:#6b6661}' +
                '.q{width:44px;font-weight:700}.r{text-align:right;white-space:nowrap}.box{margin-top:12px;padding:10px 12px;border:1.5px solid #1d1d1f;border-radius:8px;font-size:15px;font-weight:700}' +
                '.note{margin-top:10px;padding:8px 10px;background:#f6f3ef;border-radius:8px}.thanks{margin-top:16px;text-align:center;color:#6b6661;font-size:12px}';
            var html = orders.map(function (o) {
                var s = o.shipping || {}, g = o.gift || null, hide = !!(g && g.hide);
                var rows = (o.items || []).map(function (i) { return '<tr><td class="q">' + esc(i.qty) + ' ×</td><td>' + esc((i.brand ? i.brand + ' ' : '') + i.name) + '</td>' + (hide ? '' : '<td class="r">' + esc(money(i.price * i.qty)) + '</td>') + '</tr>'; }).join('');
                var pay = o.method === 'cod' && !o.paid ? 'Cash on delivery: collect ' + money(o.total) : (o.paid ? 'Paid ✓' : 'Bank transfer');
                return '<section class="slip"><div class="top"><div class="logo">Newria</div><div class="no"><b>' + esc(o.no) + '</b>' + esc(new Date(o.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })) + '</div></div>' +
                    '<h3>Deliver to</h3><div class="to"><b>' + esc(s.name) + '</b><br>' + esc(s.phone) + '<br>' + [s.address1, s.address2, s.city, s.district, s.postal].filter(Boolean).map(esc).join(', ') + '</div>' +
                    (s.notes ? '<div class="note"><b>Delivery notes:</b> ' + esc(s.notes) + '</div>' : '') +
                    '<h3>Items</h3><table><tr><th>Qty</th><th>Product</th>' + (hide ? '' : '<th class="r">Price</th>') + '</tr>' + rows + '</table>' +
                    (g ? '<div class="note">🎁 Gift' + (g.wrap ? ', please gift wrap' : '') + (hide ? ', prices hidden' : '') + (g.note ? '<br><b>Message:</b> ' + esc(g.note) : '') + '</div>' : '') +
                    '<div class="box">' + esc(hide && o.method !== 'cod' ? (o.paid ? 'Paid ✓' : 'Bank transfer') : pay) + '</div>' +
                    '<p class="thanks">Thank you for shopping with Newria ♡ newria.com.lk</p></section>';
            }).join('');
            var doc = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Playfair+Display:ital,wght@0,400;0,600;1,400&display=swap"><title>Newria packing slips</title><style>' + css + '</style></head><body>' + html + '<script>window.onload=function(){setTimeout(function(){window.print();},300);};<\/script></body></html>';
            var w = window.open('', '_blank');
            if (w) { w.document.open(); w.document.write(doc); w.document.close(); return; }
            var fr = el('iframe'); fr.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; document.body.append(fr);
            fr.contentDocument.open(); fr.contentDocument.write(doc.replace(/<script[\s\S]*<\/script>/, '')); fr.contentDocument.close();
            setTimeout(function () { fr.contentWindow.focus(); fr.contentWindow.print(); setTimeout(function () { fr.remove(); }, 2000); }, 400);
        }

        function draw() {
            list.textContent = '';
            var q = find.value.trim(), shown = all.filter(function (o) { return pass(o) && hit(o, q) && inDates(o); });
            /* urgent bank transfers first: slips ready to verify, then the longest waiting */
            shown.sort(function (a, b) {
                var ua = urgent(a), ub = urgent(b); if (ua !== ub) return ua ? -1 : 1;
                if (ua) { var sa = !!(a.slips && a.slips.length), sb = !!(b.slips && b.slips.length); if (sa !== sb) return sa ? -1 : 1; return a.at - b.at; }
                return b.at - a.at;
            });
            var nu = all.filter(urgent).length;
            ubar.hidden = !nu || qf === 'bankwait'; ubar.textContent = '🔴 ' + nu + (nu === 1 ? ' bank transfer' : ' bank transfers') + ' to confirm. Tap to show only these';
            if (!shown.length) list.append(el('p', 'ord-sub', q ? 'No order matches \u201c' + q + '\u201d.' : 'No orders here yet.'));
            shownNow = shown;
            shown.forEach(function (o) {
                var card = orderCard(o, { admin: true });
                if (!picking) { list.append(card); return; }
                var w = el('div', 'ord-pickw' + (picked[o.no] ? ' on' : '')), lab = el('label', 'ord-pick'), cb = el('input');
                cb.type = 'checkbox'; cb.checked = !!picked[o.no];
                cb.onchange = function () { if (cb.checked) picked[o.no] = true; else delete picked[o.no]; w.classList.toggle('on', cb.checked); countPicked(); };
                lab.append(cb, el('span', '', 'Select ' + o.no));
                w.append(lab, card); list.append(w);
            });
            countPicked();
        }
        async function load() {
            list.textContent = 'Loading…';
            var r = await api('orders', { action: 'list', status: f.value });
            if (!r.ok) { list.textContent = ''; list.append(el('p', 'ord-err', r.error || 'Could not load orders.')); return; }
            all = r.orders || []; draw();
        }
        f.onchange = load;
        var ubar = btn('', function () { var ch = [].find.call(chips.querySelectorAll('button'), function (b) { return /Bank transfers/.test(b.textContent); }); if (ch) ch.click(); }, 'ord-ubar'); ubar.hidden = true;
        var find = el('input', 'ord-find'); find.type = 'search'; find.placeholder = 'Find an order: number, phone, name or amount'; find.setAttribute('aria-label', 'Find an order');
        find.oninput = draw;
        /* a slip that came on WhatsApp or Instagram: Newria AI reads it and finds the order */
        var fin = el('input'); fin.type = 'file'; fin.accept = 'image/*'; fin.hidden = true;
        var fres = el('div', 'slip-find');
        var fb = btn('Match a slip from WhatsApp', function () { fin.value = ''; fin.click(); }, 'ord-btn slip-find-btn');
        fin.onchange = async function () {
            var file = fin.files && fin.files[0]; if (!file) return;
            fres.textContent = ''; fres.append(el('p', 'slip-msg busy', 'Newria AI is reading the slip and looking for the order…')); fb.disabled = true;
            try {
                var img = await NewriaSlipShrink(file), r = await api('slips', { action: 'find', image: img, phone: fph.value.trim() });
                fb.disabled = false; fres.textContent = '';
                if (!r.ok) { fres.append(el('p', 'ord-err', r.error || 'Could not read the slip.')); return; }
                var rd = r.read || {};
                fres.append(el('p', 'slip-read', 'Slip: ' + (rd.amount != null ? money(rd.amount) : (rd.amount_text || 'amount not readable')) + (rd.date ? ' · ' + rd.date : '') + (rd.from_name ? ' · from ' + rd.from_name : '') + (rd.reference ? ' · ref ' + rd.reference : '')));
                if (!(r.matches || []).length) { fres.append(el('p', 'ord-err', rd.is_payment_slip === false ? 'This does not look like a payment slip.' : 'No unpaid order matches this slip. Try searching by the customer\u2019s phone number.')); return; }
                if (r.note) fres.append(el('p', 'slip-msg bad', r.note));
                fres.append(el('p', 'ord-sub', r.matches.length === 1 ? 'This order matches:' : r.matches.length + ' orders could match. The best match is first:'));
                r.matches.forEach(function (m, i) {
                    var w = el('div', 'slip-cand');
                    w.append(el('p', 'slip-cand-why', (i === 0 ? '⭐ ' : '') + 'Matched by: ' + m.why.join(', ')));
                    var oc = orderCard(m.order, { admin: true }), sc = slipCheck({ id: r.id, at: Date.now(), by: 'staff', read: rd, check: m.check }, 0);
                    var at = btn('Keep this slip with ' + m.order.no, async function () {
                        at.disabled = true; var a = await api('slips', { action: 'attach', id: r.id, no: m.order.no, why: m.why.join(', ') });
                        if (a.ok && a.order) { fres.textContent = ''; fres.append(el('p', 'slip-msg ok', 'Slip saved with ' + a.order.no + '. Check your bank, then mark it paid.'), orderCard(a.order, { admin: true })); load(); }
                        else { at.disabled = false; fres.append(el('p', 'ord-err', a.error || 'Could not save.')); }
                    }, 'ord-btn small');
                    w.append(sc, at, oc); fres.append(w);
                });
            } catch (e) { fb.disabled = false; fres.textContent = ''; fres.append(el('p', 'ord-err', e.message || 'Please try again.')); }
        };
        var fph = el('input', 'ord-find'); fph.type = 'tel'; fph.placeholder = 'Customer\u2019s WhatsApp number (optional)'; fph.setAttribute('aria-label', 'Customer WhatsApp number');
        box.append(ubar, fb, fph, fin, fres, find, f, drow, chips, pickBtn, pbar, list, btn('Close', close, 'ord-btn alt'));
        load();
    }

    var prof = document.getElementById('account-profile');
    if (prof && window.MutationObserver) new MutationObserver(function () { if (prof.classList.contains('active')) renderMine(); }).observe(prof, { attributes: true, attributeFilter: ['class'] });

    /* ================= WHATSAPP + CONTACT ================= */
    var WA = String((typeof CHECKOUT_CONFIG !== 'undefined' && CHECKOUT_CONFIG.orderWhatsApp) || '').replace(/\D/g, '').replace(/^0/, '94');
    var WA_ICON = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.7a10.7 10.7 0 0 1-5.5-1.5l-.4-.2-3.9 1 1-3.8-.3-.4A10.7 10.7 0 1 1 16 26.7zm5.9-8c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6a1.2 1.2 0 0 0-.9.4 3.6 3.6 0 0 0-1.1 2.7 6.3 6.3 0 0 0 1.3 3.3 14.4 14.4 0 0 0 5.5 4.9c2 .9 2.8.9 3.9.8a3.2 3.2 0 0 0 2.1-1.5 2.6 2.6 0 0 0 .2-1.5c-.1-.2-.3-.3-.6-.4z"/></svg>';
    function waLink(text) { return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(text || 'Hi Newria! '); }
    var cbox = document.querySelector('#contactSheet .contact-box');
    if (cbox) {
        var closeBtn = cbox.querySelector('.contact-close');
        if (WA) {
            var wi = el('a', 'contact-item wa'); wi.href = waLink(); wi.target = '_blank'; wi.rel = 'noopener';
            wi.append(el('small', '', 'WhatsApp'), el('b', '', 'Chat with us'));
            cbox.insertBefore(wi, cbox.querySelector('.contact-item'));
        }
        var ti = el('button', 'contact-item track'); ti.type = 'button'; ti.append(el('small', '', 'Your order'), el('b', '', 'Track my order'));
        ti.onclick = function () { if (typeof closeContact === 'function') closeContact(); track(); };
        cbox.insertBefore(ti, closeBtn);
    }

    /* ================= REVIEWS ================= */
    var summary = {};
    function keyOf(card) { return sq((card.dataset.brand || '') + (card.dataset.name || '')); }
    function starsEl(v) { var s = el('span', 'rv-stars', '★★★★★'); s.style.setProperty('--v', Math.max(0, Math.min(5, v || 0))); s.setAttribute('aria-hidden', 'true'); return s; }
    function decorate(card) {
        if (!card || !card.dataset || !card.dataset.name) return;
        var s = summary[keyOf(card)], line = card.querySelector('.rv-line');
        if (!line) { line = el('button', 'rv-line'); line.type = 'button'; var nm = card.querySelector('.product-name'); if (!nm) return; nm.after(line); }
        line.textContent = '';
        /* no reviews yet: grey stars, so every card shows a rating line */
        if (!s || !s.c) { line.classList.add('rv-zero'); line.append(starsEl(0)); line.title = 'No reviews yet'; line.setAttribute('aria-label', 'No reviews yet. Show reviews'); return; }
        line.classList.remove('rv-zero'); line.append(starsEl(s.a), el('b', '', String(s.a.toFixed ? s.a.toFixed(1) : s.a)), document.createTextNode('(' + s.c + ')'));
        line.setAttribute('aria-label', 'Rated ' + s.a + ' out of 5 from ' + s.c + (s.c === 1 ? ' review' : ' reviews') + '. Show reviews');
    }
    function decorateAll(key) { NWCard.again(function (c) { if (!key || keyOf(c) === key) decorate(c); }); }
    var asked = false; NWCard.each(function (c) { if (asked) decorate(c); });
    api('reviews').then(function (r) { if (r && r.summary) { summary = r.summary; asked = true; decorateAll(); } });
    var rl = document.getElementById('searchResultsList');
    if (rl && window.MutationObserver) new MutationObserver(function () { rl.querySelectorAll('.product-display-card').forEach(function (c) { decorate(c); if (c.classList.contains('cd-open')) box(c); }); }).observe(rl, { childList: true });

    /* open a card's details: load its reviews */
    document.addEventListener('click', function (e) {
        var line = e.target.closest('.rv-line');
        if (line) {
            e.preventDefault(); e.stopPropagation();
            var card = line.closest('.product-display-card'), tg = card && card.querySelector('.cd-toggle');
            if (card && !card.classList.contains('cd-open') && tg) tg.click();
            if (card) { box(card); setTimeout(function () { var b = card.querySelector('.rv-box'); if (b) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 120); }
            return;
        }
        var t = e.target.closest('.cd-toggle');
        if (t) setTimeout(function () { var card = t.closest('.product-display-card'); if (card && card.classList.contains('cd-open')) box(card); }, 0);
    });

    function box(card) {
        var info = card.querySelector('.product-info'); if (!info) return;
        var b = info.querySelector('.rv-box');
        if (!b) { b = el('div', 'rv-box'); info.append(b); ['click', 'touchstart'].forEach(function (t) { b.addEventListener(t, function (e) { e.stopPropagation(); }, { passive: true }); }); }
        load(card, b);
    }
    async function load(card, b) {
        var key = keyOf(card);
        b.textContent = ''; b.append(el('h4', '', 'Ratings & reviews'), el('p', 'rv-none', 'Loading reviews…'));
        var r = await api('reviews?key=' + encodeURIComponent(key));
        b.textContent = ''; b.append(el('h4', '', 'Ratings & reviews'));
        if (!r.ok) { b.append(el('p', 'rv-none', 'Reviews could not be loaded right now.')); return; }
        if (r.count) {
            var sm = el('div', 'rv-sum'), t = el('div');
            t.append(starsEl(r.avg), el('small', '', r.count + (r.count === 1 ? ' review' : ' reviews')));
            sm.append(el('span', 'rv-big', r.avg.toFixed(1)), t); b.append(sm);
        } else b.append(el('p', 'rv-none', 'No reviews yet. Be the first to share how it worked for you.'));
        var mine = (r.reviews || []).find(function (x) { return x.mine; });
        if (me()) b.append(btn(mine ? 'Edit your review' : 'Write a review', function () { form(card, b, key, mine); }, 'rv-write'));
        else b.append(btn('Sign in to write a review', function () { if (typeof showPage === 'function') showPage('account-login'); }, 'rv-write'));
        if ((r.reviews || []).length) {
            var ul = el('ul', 'rv-list');
            r.reviews.forEach(function (x) {
                var li = el('li'), who = el('div', 'rv-who');
                who.append(el('b', '', x.name)); if (x.verified) who.append(el('span', 'rv-ver', 'Verified buyer'));
                var tm = el('time', '', fmt(x.at)); who.append(tm);
                li.append(who, starsEl(x.rating)); if (x.text) li.append(el('p', '', x.text));
                if (x.canDelete) li.append(btn(x.mine ? 'Delete my review' : 'Delete review', async function () {
                    if (!confirm('Delete this review?')) return;
                    var d = await api('reviews', { action: 'delete', key: key, id: x.id });
                    if (d.ok) { if (d.c) summary[key] = { a: d.a, c: d.c }; else delete summary[key]; decorateAll(key); load(card, b); } else alert(d.error || 'Could not delete.');
                }, 'rv-del'));
                ul.append(li);
            });
            b.append(ul);
        }
    }
    function form(card, b, key, mine) {
        var old = b.querySelector('.rv-form'); if (old) { old.remove(); return; }
        var f = el('div', 'rv-form'), pick = el('div', 'rv-pick'), rating = mine ? mine.rating : 0, err = el('p', 'rv-err');
        pick.setAttribute('role', 'radiogroup'); pick.setAttribute('aria-label', 'Your rating');
        var stars = [1, 2, 3, 4, 5].map(function (n) {
            var s = btn('★', function () { rating = n; paint(); }); s.setAttribute('aria-label', n + (n === 1 ? ' star' : ' stars')); pick.append(s); return s;
        });
        function paint() { stars.forEach(function (s, i) { s.classList.toggle('on', i < rating); s.setAttribute('aria-checked', i === rating - 1 ? 'true' : 'false'); }); }
        paint();
        var ta = el('textarea'); ta.maxLength = 600; ta.placeholder = 'What did you like or not like? How did it work for your skin? (optional)'; ta.value = mine ? mine.text : '';
        ta.addEventListener('keydown', function (e) { e.stopPropagation(); });
        var acts = el('div', 'rv-actions'), send = btn(mine ? 'Update review' : 'Post review', async function () {
            if (!rating) { err.textContent = 'Please tap the stars to choose a rating.'; return; }
            send.disabled = true; err.textContent = ta.value.trim() ? 'Checking your review…' : '';
            var r = await api('reviews', { action: 'add', key: key, rating: rating, text: ta.value, name: ((card.getAttribute('data-brand') || '') + ' ' + (card.getAttribute('data-name') || '')).trim() });
            send.disabled = false;
            if (r.ok) { summary[key] = { a: r.a, c: r.c }; decorateAll(key); load(card, b); }
            else err.textContent = r.status === 401 ? 'Please sign in again to post your review.' : (r.error || 'Could not post your review. Please try again.');
        });
        acts.append(btn('Cancel', function () { f.remove(); }, 'alt'), send);
        f.append(pick, ta, err, acts);
        var w = b.querySelector('.rv-write'); w.after(f);
    }

    window.NewriaOrders = { save: save, track: track, pending: pendingScreen, mine: renderMine, admin: adminScreen, urgent: urgent };
    window.NewriaReviews = { get summary() { return summary; }, decorate: decorate };
})();
