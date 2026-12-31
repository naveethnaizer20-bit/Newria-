/* Cart reminder email (see cartmail.js on the server):
   - keeps a copy of a logged in customer's cart on the server, so one friendly reminder can be emailed if they leave items behind;
   - "Return to my cart" in that email (/?cart=1) opens the cart and brings the items back, even on another device;
   - "Track my order" in the order emails (/?track=1) opens order tracking. */
(function () {
    'use strict';
    function me() { try { return typeof currentUser !== 'undefined' ? currentUser : null; } catch (e) { return null; } }
    function items() { try { return typeof cart !== 'undefined' && Array.isArray(cart) ? cart : []; } catch (e) { return []; } }
    function post(body) {
        return fetch((window.NEWRIA_API || '') + '/api/cart', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
            .then(function (r) { return r.json(); }).catch(function () { return {}; });
    }
    var t = 0, last = '';
    function sync() {
        clearTimeout(t);
        t = setTimeout(function () {
            if (!me()) return;
            var list = items().map(function (i) { return { id: i.id, name: i.name, brand: i.brand, price: i.price, qty: i.qty, img: i.img || '' }; });
            var s = JSON.stringify(list); if (s === last) return; last = s;
            post({ action: 'save', items: list });
        }, 2500);
    }
    if (typeof window.saveCart === 'function') {
        var orig = window.saveCart;
        window.saveCart = function () { var r = orig.apply(this, arguments); sync(); return r; };
    }
    setTimeout(sync, 6000);

    var q = new URLSearchParams(location.search), wantCart = q.get('cart') === '1', wantTrack = q.get('track') === '1';
    if (q.get('go') === 'delivery') {   /* Delivery & Returns, from the policy pages */
        try { q.delete('go'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '')); } catch (e) { /* old browser */ }
        if (typeof showPage === 'function') showPage('delivery-page');
        return;
    }
    if (!wantCart && !wantTrack) return;
    try { q.delete('cart'); q.delete('track'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } catch (e) { /* old browser */ }
    setTimeout(async function () {
        if (wantTrack) { if (window.NewriaOrders && NewriaOrders.track) NewriaOrders.track(); return; }
        if (!items().length && me()) {
            var r = await post({ action: 'get' });
            (r.items || []).forEach(function (i) { if (typeof cart !== 'undefined') cart.push(i); });
            if (typeof updateCartBadge === 'function') updateCartBadge();
            if (typeof renderCart === 'function') renderCart();
        }
        if (typeof showPage === 'function') showPage('cart-page');
    }, 2500);
})();
