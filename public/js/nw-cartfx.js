/* Newria add to cart feel: the button turns soft blush with a little heart,
   the product photo floats into the cart and the cart gives a small happy bounce. */
(function () {
    if (window.nwCartFx) return;
    var css = document.createElement('style');
    css.textContent =
        '.nwfx-added{background:#f3dde1!important;color:#1d1d1f!important;border-color:#f3dde1!important;transition:background .25s ease,color .25s ease!important}' +
        '.nwfx-added svg{stroke:#d1263f!important;fill:#e0314b!important;display:inline-block!important;flex:none!important;vertical-align:middle!important;position:static!important;margin:0 6px 0 0!important;transform:translateY(-2px)!important}' +
        '.nwfx-added .nwfx-in{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;line-height:1}' +
        '.nwfx-pop{animation:nwfxPop .42s cubic-bezier(.3,1.4,.5,1)}' +
        '@keyframes nwfxPop{0%{transform:scale(1)}40%{transform:scale(.94)}100%{transform:scale(1)}}' +
        '.nwfx-fly{position:fixed;z-index:9999;width:54px;height:54px;border-radius:50%;background:#fff center/contain no-repeat;box-shadow:0 8px 22px rgba(194,87,122,.28);border:2px solid #f3dde1;pointer-events:none;display:grid;place-items:center}' +
        '.nwfx-fly i{width:16px;height:20px;background:#f2a7bb;border-radius:50% 50% 50% 50%/60% 60% 40% 40%;transform:rotate(180deg)}' +
        '.nwfx-cart{animation:nwfxCart .55s cubic-bezier(.3,1.5,.5,1)}' +
        '@keyframes nwfxCart{0%{transform:scale(1)}35%{transform:scale(1.22) rotate(-8deg)}70%{transform:scale(.96) rotate(3deg)}100%{transform:scale(1)}}' +
        '.nwfx-badge{animation:nwfxBadge .5s ease}' +
        '@keyframes nwfxBadge{0%{transform:scale(.4)}60%{transform:scale(1.25)}100%{transform:scale(1)}}' +
        '@media (prefers-reduced-motion:reduce){.nwfx-pop,.nwfx-cart,.nwfx-badge{animation:none}.nwfx-fly{display:none}}';
    document.head.appendChild(css);
    var HEART = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="width:16px;height:16px"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
    function cartIcon() {
        var all = document.querySelectorAll('header .cart-icon-btn:not(.profile-icon-btn):not(#profileBtn), .cart-icon-btn:not(.profile-icon-btn):not(#profileBtn)');
        for (var i = 0; i < all.length; i++) { var r = all[i].getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < innerHeight) return all[i]; }
        return null;
    }
    window.nwCartFx = function (btn, card) {
        if (!btn) return;
        /* the button shows "Added" for a moment, then goes back to how it was */
        if (btn.dataset.fxOrig == null) btn.dataset.fxOrig = btn.innerHTML;
        clearTimeout(btn._fxT);
        btn.classList.remove('added'); btn.classList.add('nwfx-added', 'nwfx-pop');
        btn.innerHTML = '<span class="nwfx-in">' + HEART + '<span>Added</span></span>';
        setTimeout(function () { btn.classList.remove('nwfx-pop'); }, 450);
        btn._fxT = setTimeout(function () { btn.classList.remove('nwfx-added'); if (btn.dataset.fxOrig != null) { btn.innerHTML = btn.dataset.fxOrig; delete btn.dataset.fxOrig; } }, 1400);
        if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        /* the top bar slides back in first when it was hidden by scrolling, so the photo always lands in the cart */
        var hdr = document.querySelector('body > header');
        if (hdr && hdr.classList.contains('nw-hide') && window.nwShowTopbar) { nwShowTopbar(); return setTimeout(function () { fly(btn, card); }, 260); }
        fly(btn, card);
    };
    function fly(btn, card) {
        /* the cart in the top bar, or the top right corner when the bar is scrolled away */
        var to = cartIcon(), a = btn.getBoundingClientRect(), tsv = to && to.querySelector('svg'), b = to ? (tsv || to).getBoundingClientRect() : { left: innerWidth - 56, top: -10, width: 40, height: 40 };
        var fly = document.createElement('div'); fly.className = 'nwfx-fly';
        var own = btn.closest && btn.closest('.nwe-card, .nw-card, .product-display-card'), ph = (own && own.querySelector('img')) || (card && card.querySelector('.product-photo, img'));
        if (ph && ph.complete && ph.naturalWidth) fly.style.backgroundImage = 'url("' + (ph.currentSrc || ph.src).replace(/"/g, '%22') + '")';
        else fly.innerHTML = '<i></i>';
        var x0 = a.left + a.width / 2 - 27, y0 = a.top + a.height / 2 - 27, x1 = b.left + b.width / 2 - 27, y1 = b.top + b.height / 2 - 27;
        fly.style.left = x0 + 'px'; fly.style.top = y0 + 'px'; document.body.appendChild(fly);
        var lift = Math.min(160, Math.abs(y1 - y0) * 0.35 + 60);
        var anim = fly.animate([
            { transform: 'translate(0,0) scale(.6)', opacity: 0 },
            { transform: 'translate(0,-24px) scale(1)', opacity: 1, offset: .18 },
            /* it moves under the cart first, then rises straight into it, so it never passes over the profile icon */
            { transform: 'translate(' + (x1 - x0) + 'px,' + (y1 - y0 + 90) + 'px) scale(.75)', opacity: 1, offset: .62 },
            { transform: 'translate(' + (x1 - x0) + 'px,' + (y1 - y0) + 'px) scale(.22)', opacity: .15 }
        ], { duration: 820, easing: 'cubic-bezier(.45,.05,.35,1)' });
        anim.onfinish = function () {
            fly.remove();
            if (to) { to.classList.remove('nwfx-cart'); void to.offsetWidth; to.classList.add('nwfx-cart'); setTimeout(function () { to.classList.remove('nwfx-cart'); }, 600); }
            var bd = document.getElementById('cartBadge'); if (bd) { bd.classList.remove('nwfx-badge'); void bd.offsetWidth; bd.classList.add('nwfx-badge'); }
        };
    };
})();
