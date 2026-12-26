/* Home page: delivery message, account section, section order, and the category menu on phones. */
(function () {
    'use strict';
    var home = document.getElementById('home'); if (!home) return;
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    var bar = el('div', 'nw-ship'); document.body.insertBefore(bar, document.querySelector('body > header'));
    var main = '', extra = '';
    function draw() {
        var over = 15000; try { over = CHECKOUT_CONFIG.freeDeliveryOver; } catch (e) { }
        bar.textContent = '';
        bar.append(el('span', '', main || '🚚 Free delivery on orders over LKR ' + Number(over).toLocaleString('en-US')));
        if (extra) bar.append(el('span', '', extra));
    }
    window.nwBar = function (m, x) { main = m || ''; extra = x || ''; draw(); };
    draw();
    addEventListener('load', draw);

    var acct = el('section', 'nw-acct');
    acct.append(el('h2', '', 'More with a Newria account'), el('p', '', 'Create a free account for personal care tools, rewards and a simpler way to shop.'));
    var list = el('ul');
    [['🛡️', 'Allergy guard', 'Save the ingredients you avoid and see matches flagged on product labels.'],
     ['🫙', 'My shelf', 'Track when opened products should be used by, and reorder with one tap.'],
     ['🏆', 'Challenges and rewards', 'Complete challenges, collect badges and earn points towards future orders.'],
     ['🐱', 'Newria AI wardrobe', 'Unlock outfits and dress Newria AI for every season.'],
     ['📔', 'Routines and skin diary', 'Plan your morning and night routines and keep private progress photos.'],
     ['🧾', 'Orders and updates', 'E-receipts, order notifications and your wishlist in one place.']].forEach(function (f) {
        var li = el('li'); li.append(el('i', '', f[0]), el('b', '', f[1]), el('span', '', f[2])); list.append(li);
    });
    var go = el('button', '', 'Create your free account'); go.type = 'button'; go.onclick = function () { openAccount(); };
    acct.append(list, go);

    /* section order under the category tiles */
    var reco = document.getElementById('nwReco'), recent = document.getElementById('nwRecent'), news = document.getElementById('nwNews'), brands = home.querySelector('.hm-brands');
    function order() {
        var last = home.querySelector('.desk-banners'); if (!last) return;
        [home.querySelector('.hm-routine'), brands && brands.previousElementSibling.tagName === 'H2' ? brands.previousElementSibling : heading, brands,
            document.getElementById('nwTip'), acct, recent && recent.closest('section'), reco && reco.closest('section'), news && news.closest('section'),
            document.getElementById('nwTokSec'), home.querySelector('.hm-help')].forEach(function (s) { if (s) { last.after(s); last = s; } });
    }
    var heading = brands && brands.previousElementSibling;
    order();
    addEventListener('load', order);

    /* phones: the first tap on a category opens its list, the second opens the category page */
    var nav = document.getElementById('deskNav'), phone = matchMedia('(max-width: 899px)');
    function shut() { if (nav) nav.querySelectorAll('.dn-item.open').forEach(function (i) { i.classList.remove('open'); }); }
    if (nav) nav.addEventListener('scroll', shut, { passive: true });
    document.addEventListener('click', function (e) {
        if (!phone.matches || !nav) return;
        var link = e.target.closest && e.target.closest('#deskNav .dn-link'), item = link && link.parentElement;
        if (link && item.querySelector('.dn-menu') && !item.classList.contains('open')) {
            shut(); item.classList.add('open'); nav.classList.remove('dn-shut'); e.preventDefault(); e.stopPropagation(); return;
        }
        shut();
    }, true);

    /* phones: the home search bar moves up into the top bar, above the categories */
    var sbox = home.querySelector('.home-content .search-container'), header = document.querySelector('body > header');
    if (sbox && header) {
        var holder = document.createElement('div'), mark = document.createComment('home search');
        holder.className = 'nw-hsearch'; sbox.before(mark);
        var narrow = window.matchMedia('(max-width: 899px)');
        var place = function () {
            if (narrow.matches) { holder.append(sbox); header.append(holder); }
            else { mark.after(sbox); holder.remove(); }
        };
        place(); if (narrow.addEventListener) narrow.addEventListener('change', place);
    }
})();
