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

    /* Recently viewed and Latest news stay hidden while they have nothing in them */
    ['nwRecent', 'nwNews'].forEach(function (id) {
        var box = document.getElementById(id), sec = box && box.closest('section'); if (!sec) return;
        function check() { sec.classList.toggle('nw-none', !box.firstElementChild || box.firstElementChild.classList.contains('nw-empty')); }
        new MutationObserver(check).observe(box, { childList: true }); check();
    });
    function typing() { var a = document.activeElement; document.body.classList.toggle('nw-typing', !!(a && a.tagName === 'INPUT' && (a.type === 'search' || a.closest('header')))); }
    document.addEventListener('focusin', typing);
    document.addEventListener('focusout', function () { setTimeout(typing, 0); });

    /* contact details above the policy links */
    var links = document.querySelector('#about-us .policy-links');
    function reach() {
        if (!links) return;
        var s = window.NEWRIA_SHOP || {}, box = links.previousElementSibling;
        if (!box || box.className !== 'nw-reach') { box = el('div', 'nw-reach'); links.before(box); }
        box.textContent = ''; box.append(el('p', 'nw-genuine', '✓ All our products are 100% authentic.'), el('b', '', 'Contact Newria'));
        var num = String(s.whatsapp || '').replace(/\D/g, ''), shown = num.length === 11 ? '+' + num.slice(0, 2) + ' ' + num.slice(2, 4) + ' ' + num.slice(4, 7) + ' ' + num.slice(7) : s.whatsapp ? '+' + s.whatsapp : '';
        if (shown) [['Phone: ', 'tel:+' + num], ['WhatsApp: ', 'https://wa.me/' + num]].forEach(function (r) { var a = el('a', '', r[0] + shown); a.href = r[1]; box.append(a); });
        var mail = document.querySelector('a[href^="mailto:"]');
        if (mail) { var m = el('a', '', 'Email: ' + mail.getAttribute('href').slice(7).split('?')[0]); m.href = mail.getAttribute('href'); box.append(m); }
        var h = el('div', 'nw-hours');
        h.append(el('b', '', 'Working hours'), el('span', '', 'Monday to Friday: 9am – 5pm'), el('span', '', 'Saturday and Sunday: 9am – 7pm'));
        box.append(h);
    }
    reach();
    addEventListener('load', reach);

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

    /* phones: the home search bar sits in the top bar, above the categories */
    var sbox = document.querySelector('.search-container'), header = document.querySelector('body > header'), slot = document.getElementById('deskSearchSlot');
    if (sbox && header) {
        var holder = document.createElement('div'); holder.className = 'nw-hsearch';
        var narrow = window.matchMedia('(max-width: 899px)');
        var place = function () {
            if (narrow.matches) { header.append(holder); if (document.body.classList.contains('on-home')) holder.append(sbox); }
            else { if (sbox.parentNode === holder && slot) slot.append(sbox); holder.remove(); }
        };
        place(); addEventListener('load', place); if (narrow.addEventListener) narrow.addEventListener('change', place);
    }
})();
