/* "Read our story" in the footer: the website's own text, used until the owner writes their own in Admin › Website extras */
window.NW_STORY_DEFAULT = {
    lede: 'Every glow has a story. This is ours.',
    intro: 'Newria is built around a feeling many of us know well. You see a product everyone is talking about, you save it, you read every review and then you wonder if you will ever find the real one here in Sri Lanka. Newria is here for that moment, so the products you love are no longer a faraway wish but a parcel waiting at your door.',
    sections: [
        { title: 'Made for the little moments', text: 'The few minutes you spend on your skin each morning and night are often the only quiet minutes in a busy day. We want those minutes to feel calm and kind, with products you can trust and a routine that feels like your own.' },
        { title: 'Real products, real care', text: 'Every product at Newria is 100% authentic. Our products are imported from South Korea, the USA and Dubai. Every order is looked after by real people who care about how it reaches you.' },
        { title: 'Made for our skin and our weather', text: 'Our skin lives with sunshine, humidity and air conditioning. That is why every product comes with simple advice on when and how to use it, so your routine feels light, comfortable and easy to keep.' },
        { title: 'You are never on your own', text: 'Not sure where to start? Ask Newria AI, build a routine with Learn & Layer or message the Newria team on Instagram at @newria.lk. We are always happy to help you find what is right for you.' }
    ],
    close: 'When your parcel arrives and you open it, we hope it feels like a small gift to yourself. Caring for yourself is not a luxury. It is a quiet way of saying you matter. Thank you for letting Newria be a small part of your story.'
};
/* Home page: delivery message, account section, section order, and the category menu on phones. */
(function () {
    'use strict';
    var home = document.getElementById('home'); if (!home) return;
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    var bar = el('div', 'nw-ship'); document.body.insertBefore(bar, document.querySelector('body > header'));
    var main = '', extra = '';
    /* the moving message bar: messages from Admin > Website extras ({free} = the free delivery amount),
       the main message from Shop settings replaces the first one and an extra update is added at the end */
    function msgs() {
        var over = 10000; try { over = CHECKOUT_CONFIG.freeDeliveryOver; } catch (e) { }
        var X = (window.NEWRIA_SHOP || {}).extras || {};
        var list = X.bar && X.bar.length ? X.bar.slice() : ['Free islandwide delivery on orders over {free}', 'Enjoy 10% off your first order when you shop with a Newria account'];
        if (main) list[0] = main;
        if (extra) list.push(extra);
        return list.map(function (t) { return String(t).replace(/\{free\}/g, 'LKR ' + Number(over).toLocaleString('en-US')); });
    }
    function draw() {
        var list = msgs();
        bar.textContent = ''; bar.setAttribute('role', 'marquee'); bar.setAttribute('aria-label', list.join('. '));
        var track = el('div', 'nw-ship-track'), sets = [el('div', 'nw-ship-set'), el('div', 'nw-ship-set')];
        sets[1].setAttribute('aria-hidden', 'true');
        function fill() { sets.forEach(function (st) { list.forEach(function (t) { st.append(el('span', '', t)); }); }); }
        fill(); sets.forEach(function (st) { track.append(st); }); bar.append(track);
        requestAnimationFrame(function () {
            var n = 0; while (sets[0].scrollWidth < bar.clientWidth && n++ < 6) fill();   /* long enough to fill the screen with no gap */
            track.style.setProperty('--nw-dur', Math.max(16, Math.round(sets[0].scrollWidth / 45)) + 's');
        });
    }
    window.nwBar = function (m, x) { main = m || ''; extra = x || ''; draw(); };
    draw();
    addEventListener('load', draw);

    var acct = el('section', 'nw-acct');
    acct.append(el('h2', '', 'More with a Newria account'), el('p', '', 'Create a free account for personal care tools, rewards and a simpler way to shop.'));
    var go = el('button', '', 'Create your free account'); go.type = 'button'; go.onclick = function () { openAccount(); };
    acct.append(go);

    /* Recently viewed and Latest news stay hidden while they have nothing in them */
    ['nwRecent', 'nwNews'].forEach(function (id) {
        var box = document.getElementById(id), sec = box && box.closest('section'); if (!sec) return;
        function check() { sec.classList.toggle('nw-none', !box.firstElementChild || box.firstElementChild.classList.contains('nw-empty')); }
        new MutationObserver(check).observe(box, { childList: true }); check();
    });
    function typing() { var a = document.activeElement; document.body.classList.toggle('nw-typing', !!(a && a.tagName === 'INPUT' && (a.type === 'search' || a.closest('header')))); }
    document.addEventListener('focusin', typing);
    document.addEventListener('focusout', function () { setTimeout(typing, 0); });

    /* bottom of the site: our four promises (home page), then the link columns, get in touch and follow us */
    var links = document.querySelector('#about-us .policy-links');
    var IC = {
        authentic: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4l5 3.6 6.1-.3 2 5.8 5 3.5-1.9 5.8 1.9 5.8-5 3.5-2 5.8-6.1-.3L24 44l-5-3.6-6.1.3-2-5.8-5-3.5 1.9-5.8-1.9-5.8 5-3.5 2-5.8 6.1.3z"/><path d="M16.5 24.5l5 5 10-10.5"/></svg>',
        delivery: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M4 12h24v21H4z"/><path d="M28 19h8.5l6 7.5V33H28"/><circle cx="12" cy="35.5" r="4"/><circle cx="35" cy="35.5" r="4"/><path d="M8 18h10M8 23h7"/></svg>',
        payment: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 14.5A4.5 4.5 0 0 1 10.5 10H36v6"/><rect x="6" y="16" width="36" height="24" rx="4.5"/><path d="M42 24h-8.5a4 4 0 0 0 0 8H42"/><circle cx="34" cy="28" r="1.4"/></svg>',
        trusted: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 41S7 31.2 7 19.2C7 13.6 11.2 9.5 16.4 9.5c3.3 0 6 1.7 7.6 4.3 1.6-2.6 4.3-4.3 7.6-4.3C36.8 9.5 41 13.6 41 19.2 41 31.2 24 41 24 41z"/><path d="M17.5 23.5l4.5 4.5 8.5-9"/></svg>',
        ig: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="1.1" class="dot"/></svg>',
        wa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19.5l1.2-3.9A8 8 0 1 1 8.6 18.4z"/><path d="M9.2 8.6c.3-.6.6-.6.9-.6h.6c.2 0 .4.1.5.4l.8 1.8c.1.3 0 .5-.2.7l-.6.7c.6 1.2 1.6 2.2 2.8 2.8l.7-.6c.2-.2.5-.3.7-.2l1.8.8c.3.1.4.3.4.5v.6c0 .3 0 .6-.6.9-.7.4-2.1.5-4.2-.9-1.6-1.1-2.8-2.6-3.4-4.1-.5-1.3-.3-2.2.1-2.7z" class="dot"/></svg>'
    };
    function link(text, go, cls) {
        var a = el('a', cls || '', text);
        if (typeof go === 'string') { a.href = go; if (/^https?:/.test(go)) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } }
        else { a.href = '#'; a.onclick = function (e) { e.preventDefault(); go(); }; }
        return a;
    }
    function reach() {
        if (!links) return;
        var s = window.NEWRIA_SHOP || {}, about = document.getElementById('about-us');
        var num = String(s.whatsapp || '').replace(/\D/g, '');
        var shown = num.length === 11 ? '+' + num.slice(0, 2) + ' ' + num.slice(2, 4) + ' ' + num.slice(4, 7) + ' ' + num.slice(7) : num ? '+' + num : '';
        var mailA = document.querySelector('a[href^="mailto:"]'), mail = s.email || (mailA ? mailA.getAttribute('href').slice(7).split('?')[0] : 'newria.lk@gmail.com');
        var ig = String(s.instagram || 'newria.lk').replace(/^@/, '');
        var over = 10000; try { over = CHECKOUT_CONFIG.freeDeliveryOver; } catch (e) { }

        /* 1. our promises (home page only) */
        var pr = document.getElementById('nwPromise');
        if (!pr) { pr = el('section', 'nw-promise'); pr.id = 'nwPromise'; pr.setAttribute('aria-label', 'Why shop with Newria'); about.insertBefore(pr, about.firstChild); }
        pr.textContent = '';
        [['authentic', '100% Authentic', 'Genuine products imported from South Korea, the USA and Dubai.'],
         ['delivery', 'Islandwide Delivery', 'Delivered to your door across Sri Lanka. Free over LKR ' + Number(over).toLocaleString('en-US') + '.'],
         ['payment', 'Easy Payment Options', 'Pay the way that suits you best at checkout.'],
         ['trusted', 'Trusted Online Store', 'Track every order and get friendly help whenever you need it.']].forEach(function (f) {
            var d = el('div', 'nw-pr'), i = el('span', 'nw-pr-ic'); i.innerHTML = IC[f[0]];
            d.append(i, el('h3', '', f[1]), el('p', '', f[2])); pr.append(d);
        });

        /* 2. link columns, get in touch, follow us */
        var ft = document.getElementById('nwFoot');
        if (!ft) { ft = el('div', 'nw-foot'); ft.id = 'nwFoot'; links.before(ft); }
        /* our promises sit under About Us, above the Get in touch card */
        if (!window.nwHomeLayout && pr.nextElementSibling !== ft) ft.before(pr);
        ft.textContent = '';
        var old = links.previousElementSibling && links.previousElementSibling.classList && links.previousElementSibling.classList.contains('nw-reach') ? links.previousElementSibling : document.querySelector('#about-us .nw-reach');
        if (old) old.remove();
        /* each link group opens and closes with a tap, on phones and laptops */
        function storyCol() {
            var D = window.NW_STORY_DEFAULT, x = ((window.NEWRIA_SHOP || {}).extras || {}).story || {};
            var st = { lede: x.lede || D.lede, intro: x.intro || D.intro, sections: x.sections && x.sections.length ? x.sections : D.sections, close: x.close || D.close };
            var c = el('details', 'nw-fcol nw-fstory'), sm = el('summary'); sm.append(el('h3', '', 'Read our story')); c.append(sm);
            var box = el('div', 'nw-story');
            if (st.lede) box.append(el('p', 'nw-story-lede', st.lede));
            if (st.intro) box.append(el('p', '', st.intro));
            st.sections.forEach(function (x) { if (x.title) box.append(el('h4', '', x.title)); if (x.text) box.append(el('p', '', x.text)); });
            if (st.close) box.append(el('p', 'nw-story-close', st.close));
            c.append(box); return c;
        }
        function col(title, items) {
            var c = el('details', 'nw-fcol'), sm = el('summary'); sm.append(el('h3', '', title)); c.append(sm);
            var ul = el('ul'); items.forEach(function (it) { if (!it) return; var li = el('li'); li.append(link(it[0], it[1])); ul.append(li); });
            c.append(ul); return c;
        }
        var cols = el('div', 'nw-fcols');
        /* Read our story: a drop down above Discover. The text can be changed in Admin › Website extras › Read our story */
        cols.append(storyCol());
        cols.append(
            col('Discover', [['About Us', function () { var a = document.querySelector('#about-us h2'); if (a) a.scrollIntoView({ behavior: 'smooth', block: 'start' }); }],
                ['Contact Us', function () { if (window.openContact) openContact(); }],
                num ? ['Chat on WhatsApp', 'https://wa.me/' + num] : null,
                ['FAQ', 'faq.html'], ['Authenticity', 'authenticity.html'],
                ((window.NEWRIA_SHOP || {}).extras || {}).vouchers && NEWRIA_SHOP.extras.vouchers.on === false ? null : ['Gift Vouchers', function () { if (document.getElementById('gift-vouchers')) showPage('gift-vouchers'); }]]),
            col('Shipping', [['Shipping Policy', 'shipping.html'],
                ['Track Your Order', function () { if (window.NewriaOrders && NewriaOrders.track) NewriaOrders.track(); }],
                ['Delivery & Returns', function () { showPage('delivery-page'); }],
                ['Return / Exchange Policy', 'returns.html']]),
            col('Store Policies', [['Privacy Policy', 'privacy.html'], ['Terms & Conditions', 'terms.html'],
                ['My Account', function () { if (window.openAccount) openAccount(); }]]));
        var touch = el('div', 'nw-fbrand'), g = el('div', 'nw-fget');
        /* the same logo as the header, without the seasonal hat */
        var hl = document.querySelector('header .logo'), lg;
        if (hl) { lg = hl.cloneNode(true); lg.classList.add('nw-flogo'); lg.querySelectorAll('.ny-hat').forEach(function (x) { x.remove(); }); lg.setAttribute('aria-label', 'Newria'); }
        else lg = el('span', 'nw-fword', 'Newria');
        touch.append(lg, el('p', 'nw-ftag', 'Korean and global beauty, chosen with care and delivered across Sri Lanka.'));
        g.append(el('h3', '', 'Get in touch'));
        if (shown) { var wl = link(shown, 'https://wa.me/' + num, 'nw-fline'); wl.setAttribute('aria-label', 'Chat with Newria on WhatsApp ' + shown); g.append(wl); }   /* the number opens a WhatsApp chat */
        g.append(link(mail, 'mailto:' + mail, 'nw-fline'));
        var h = el('p', 'nw-fhours'); h.append(el('b', '', 'Working hours'), el('span', '', 'Monday to Friday: 9am to 5pm'), el('span', '', 'Saturday and Sunday: 9am to 7pm'));
        g.append(h);
        var f = el('div', 'nw-ffollow'); f.append(el('h3', '', 'Follow us'));
        var so = el('div', 'nw-fsocial');
        var a1 = link('', 'https://www.instagram.com/' + ig); a1.innerHTML = IC.ig; a1.setAttribute('aria-label', 'Instagram @' + ig); so.append(a1);
        if (num) { var a2 = link('', 'https://wa.me/' + num); a2.innerHTML = IC.wa; a2.setAttribute('aria-label', 'WhatsApp'); so.append(a2); }
        f.append(so);
        touch.append(g, f);
        ft.append(touch, cols);
        if (window.NWSite) NWSite.foot();   /* words and layout the owner changed */

    }
    reach();
    addEventListener('load', reach);

    /* section order under the category tiles */
    var reco = document.getElementById('nwReco'), recent = document.getElementById('nwRecent'), news = document.getElementById('nwNews'), brands = home.querySelector('.hm-brands');
    function order() {
        if (window.nwHomeLayout) { if (acct && !acct.parentNode) home.append(acct); return nwHomeLayout(); }   /* the approved home page layout (nw-homelayout.js) */
        var last = home.querySelector('.desk-banners'); if (!last) return;
        /* Our brands sits in its own white card: move the card as one piece */
        var box = brands && brands.closest('.nwe-brandbox');
        [home.querySelector('.hm-routine'), box ? null : (brands && brands.previousElementSibling && brands.previousElementSibling.tagName === 'H2' ? brands.previousElementSibling : heading), box || brands,
            document.getElementById('nwTip'), acct, recent && recent.closest('section'), reco && reco.closest('section'), news && news.closest('section'),
            document.getElementById('nwTokSec'), home.querySelector('.hm-help')].forEach(function (s) { if (s) { last.after(s); last = s; } });
    }
    var heading = brands && brands.previousElementSibling;
    order();
    addEventListener('load', order);

    /* category dropdowns (phone and laptop): tapping a category opens its list (Skin type, Product type, Brand,
       New Arrivals, All products); tapping Skin type opens its own list underneath (All skin types, Oily...),
       and tapping one of those opens that product page. Tapping the category again, or anywhere else, closes it. */
    var nav = document.getElementById('deskNav');
    function shut(keep) {
        if (!nav) return;
        nav.querySelectorAll('.dn-item.open').forEach(function (i) { if (i !== keep) { i.classList.remove('open'); i.querySelector('.dn-link').setAttribute('aria-expanded', 'false'); } });
        nav.querySelectorAll('.dn-group.dn-open').forEach(function (g) { if (!keep || !keep.contains(g)) { g.classList.remove('dn-open'); g.querySelector('.dn-head').setAttribute('aria-expanded', 'false'); } });
    }
    if (nav) {
        nav.classList.add('dn-cascade');
        nav.querySelectorAll('.dn-item').forEach(function (it) {
            var l = it.querySelector('.dn-link'); if (l && it.querySelector('.dn-menu')) { l.setAttribute('aria-haspopup', 'true'); l.setAttribute('aria-expanded', 'false'); }
        });
        nav.querySelectorAll('.dn-head').forEach(function (h) { h.setAttribute('aria-expanded', 'false'); });
        /* phones: swiping the category bar sideways closes an open list, but the tiny movement of a tap does not */
        var navX = 0;
        nav.addEventListener('scroll', function () { if (matchMedia('(max-width: 899px)').matches && Math.abs(nav.scrollLeft - navX) > 12) shut(); }, { passive: true });
        /* laptop: the list also closes when the mouse leaves the category */
        nav.querySelectorAll('.dn-item').forEach(function (it) { it.addEventListener('mouseleave', function () { if (matchMedia('(hover: hover) and (min-width: 900px)').matches) { it.classList.remove('open'); it.querySelectorAll('.dn-group.dn-open').forEach(function (g) { g.classList.remove('dn-open'); }); } }); });
    }
    /* phones: the category bar scrolls sideways, and iPhones cut off a list that hangs out of a scrolling bar (it opened but could
       not be seen). So on phones the open list is shown on the browser's top layer, above the whole page, in the same place.
       Older phones without that layer: the bar stops being a scrolling box while a list is open. */
    if (nav) (function () {
        var phone = matchMedia('(max-width: 899px)'), head = nav.closest('header') || nav, first = null, left = 0;
        function put(m) { m.style.setProperty('--dn-top', Math.round(head.getBoundingClientRect().bottom) + 'px'); }
        /* the list stays right under the bar while the page moves; this stops as soon as the list closes */
        function follow(m) { if (!m.hasAttribute('popover')) return; put(m); requestAnimationFrame(function () { follow(m); }); }
        function sync() {
            var live = null;
            nav.querySelectorAll('.dn-item').forEach(function (it) {
                var m = it.querySelector('.dn-menu'); if (!m) return;
                var on = phone.matches && it.classList.contains('open');
                if (on) live = m;
                if (!m.showPopover) return;
                if (on && !m.hasAttribute('popover')) { put(m); m.setAttribute('popover', 'manual'); try { m.showPopover(); follow(m); } catch (e) { m.removeAttribute('popover'); } }
                else if (!on && m.hasAttribute('popover')) { try { m.hidePopover(); } catch (e) {} m.removeAttribute('popover'); }
            });
            if (live && !live.showPopover && !first) { left = nav.scrollLeft; first = nav.querySelector('.dn-item'); nav.classList.add('dn-free'); first.style.marginLeft = -left + 'px'; }
            else if (!live && first) { nav.classList.remove('dn-free'); first.style.marginLeft = ''; first = null; nav.scrollLeft = left; }
        }
        new MutationObserver(sync).observe(nav, { subtree: true, attributes: true, attributeFilter: ['class'] });
        if (phone.addEventListener) phone.addEventListener('change', function () { shut(); sync(); });
    })();
    /* one handler for taps and clicks. iPhones sometimes skip the click after a tap on a menu that changes on hover,
       so a finger tap is handled when the finger lifts, and the click that may follow it is ignored. */
    function act(t, e) {
        var head = t.closest('#deskNav .dn-head'), link = t.closest('#deskNav .dn-link');
        if (head) {
            var g = head.closest('.dn-group'), open = !g.classList.contains('dn-open');
            g.parentElement.querySelectorAll('.dn-group.dn-open').forEach(function (x) { x.classList.remove('dn-open'); x.querySelector('.dn-head').setAttribute('aria-expanded', 'false'); });
            if (open) { g.classList.add('dn-open'); head.setAttribute('aria-expanded', 'true'); }
            return true;
        }
        if (link && link.parentElement.querySelector('.dn-menu')) {
            var item = link.parentElement, was = item.classList.contains('open');
            shut(item); nav.classList.remove('dn-shut'); navX = nav.scrollLeft;
            item.classList.toggle('open', !was); link.setAttribute('aria-expanded', was ? 'false' : 'true');
            if (was) item.querySelectorAll('.dn-group.dn-open').forEach(function (x) { x.classList.remove('dn-open'); });
            return true;
        }
        return false;
    }
    var tap = null, tapDone = 0;
    document.addEventListener('pointerdown', function (e) {
        tapDone = 0;   /* a new tap has started, so its click is a real one */
        tap = (e.pointerType === 'mouse' || !nav) ? null : { x: e.clientX, y: e.clientY, t: e.target };
    }, true);
    document.addEventListener('pointerup', function (e) {
        if (!tap || e.pointerType === 'mouse') return;
        var moved = Math.abs(e.clientX - tap.x) > 10 || Math.abs(e.clientY - tap.y) > 10, t = tap.t; tap = null;
        if (moved || !t.closest) return;
        if (t.closest('#deskNav .dn-head, #deskNav .dn-link') && act(t, e)) tapDone = Date.now();
    }, true);
    document.addEventListener('pointercancel', function () { tap = null; }, true);
    document.addEventListener('click', function (e) {
        if (!nav) return;
        var t = e.target.closest ? e.target : e.target.parentElement;
        /* the click that follows a finger tap we already handled is ignored, wherever it lands: the list may have
           opened under the finger, and that click must not choose a page in it */
        if (tapDone && Date.now() - tapDone < 3000) { tapDone = 0; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); return; }
        if (t.closest('#deskNav .dn-head, #deskNav .dn-link')) {
            if (act(t, e)) { e.preventDefault(); e.stopPropagation(); return; }
        }
        if (!t.closest('#deskNav .dn-menu')) shut();
        else if (t.closest('#deskNav .dn-menu button')) setTimeout(shut, 0);   /* a page was chosen */
    }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });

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

/* while the page is scrolling, Newria AI and the fireworks hold still so the phone can give all its effort to smooth scrolling */
(function () {
    var t = 0, still = [];
    function off() { window.__nwScrolling = false; still.forEach(function (n) { n.classList.remove('nw-still'); }); still = []; }
    addEventListener('scroll', function () {
        if (!window.__nwScrolling) { window.__nwScrolling = true; still = [].slice.call(document.querySelectorAll('#nwAi, #nwNightCard')); still.forEach(function (n) { n.classList.add('nw-still'); }); }
        clearTimeout(t); t = setTimeout(off, 180);
    }, { passive: true });
})();

/* photos load ahead of the customer: the next two to three screens of product photos start downloading before they are
   scrolled to, so they are already there instead of appearing while scrolling */
(function () {
    var queue = [], pageId = '', busy = 0;
    /* product lists: the browser itself tells us which cards are coming up (measuring every photo froze long lists) */
    var io = window.IntersectionObserver ? new IntersectionObserver(function (es) {
        es.forEach(function (e) {
            if (!e.isIntersecting) return; io.unobserve(e.target);
            [].forEach.call(e.target.querySelectorAll('.product-photo'), function (im) { if (im.loading === 'lazy') im.loading = 'eager'; });
        });
    }, { rootMargin: '50% 0px 250% 0px' }) : null;
    function collect() {
        var pg = document.querySelector('.page.active'); pageId = pg ? pg.id : '';
        if (io) { io.disconnect(); if (pg) [].forEach.call(pg.querySelectorAll('.product-display-card'), function (c) { if (!c.parentNode.classList.contains('nw-hold')) io.observe(c); }); }
        queue = pg ? [].slice.call(pg.querySelectorAll('img[loading="lazy"]')).filter(function (im) { return !(io && im.closest('.product-display-card')); }) : [];
    }
    if (io) document.addEventListener('nw:more', function (e) { if (e.target.closest('.page.active')) e.detail.forEach(function (c) { io.observe(c); }); });
    function ahead() {
        busy = 0;
        var pg = document.querySelector('.page.active');
        if (!pg) return;
        if (pg.id !== pageId) collect();
        var h = innerHeight, max = h * 3, keep = [];
        for (var i = 0; i < queue.length; i++) {
            var im = queue[i];
            if (!im.isConnected || im.loading !== 'lazy') continue;
            var r = im.getBoundingClientRect();
            if (r.width === 0 && r.height === 0) { keep.push(im); continue; }
            if (r.top < max && r.bottom > -h) im.loading = 'eager';   /* starts the download now */
            else keep.push(im);
        }
        queue = keep;
    }
    function soon(ms) { if (!busy) busy = setTimeout(ahead, ms); }
    addEventListener('scroll', function () { soon(250); }, { passive: true });
    new MutationObserver(function () { pageId = ''; soon(60); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    document.querySelectorAll('.page').forEach(function (p) { new MutationObserver(function () { pageId = ''; soon(60); }).observe(p, { attributes: true, attributeFilter: ['class'] }); });
    if (document.readyState === 'complete') soon(300); else addEventListener('load', function () { soon(300); });
    /* once the page is ready, the rest of this page's photos download quietly in small batches, so nothing is still
       loading when the customer scrolls down (skipped when the phone asks to save data) */
    var slow = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''));
    function fill() {
        if (slow || window.__nwScrolling) return setTimeout(fill, 600);
        var pg = document.querySelector('.page.active'); if (!pg) return setTimeout(fill, 800);
        var left = [].filter.call(pg.querySelectorAll('img[loading="lazy"]'), function (im) { return !(io && im.closest('.product-display-card')); });   /* product lists load as the customer goes down, see above */
        for (var i = 0; i < Math.min(6, left.length); i++) left[i].loading = 'eager';
        setTimeout(fill, left.length ? 350 : 1500);
    }
    if (document.readyState === 'complete') setTimeout(fill, 1200); else addEventListener('load', function () { setTimeout(fill, 1200); });
})();

/* the small category pictures on pages not opened yet: fetched quietly once the home page is ready, so they never slow the
   opening of the website and are already there when a customer opens a category */
(function () {
    var c = navigator.connection; if (c && (c.saveData || /2g/.test(c.effectiveType || ''))) return;
    function start() {
        var seen = {}, list = [].map.call(document.querySelectorAll('.page:not(.active) .filter-card img[loading="lazy"], .page[id$="-category"]:not(.active) img[loading="lazy"]'), function (i) { return i.getAttribute('src'); })
            .filter(function (u) { if (!u || seen[u]) return false; seen[u] = 1; return true; }), at = 0;
        (function next() {
            if (window.__nwScrolling) return setTimeout(next, 500);
            for (var i = 0; i < 6 && at < list.length; i++) { var im = new Image(); im.decoding = 'async'; im.src = list[at++]; }
            if (at < list.length) setTimeout(next, 200);
        })();
    }
    if (document.readyState === 'complete') setTimeout(start, 2500); else addEventListener('load', function () { setTimeout(start, 2500); });
})();
