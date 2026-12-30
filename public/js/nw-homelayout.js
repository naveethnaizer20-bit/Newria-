/* Home page layout the owner approved: banner, one box with Best Sellers / New Arrivals / Offers, Routine Kits, Shop by category,
   Create your own routine, Seen on TikTok, Latest news, Why shop with Newria, More with a Newria account.
   It only moves and shows sections that already exist, so their own code and Admin switches keep working. Safe to run again. */
(function () {
    'use strict';
    var home = document.getElementById('home'); if (!home) return;
    var q = function (s) { return home.querySelector(s); }, picked = '', box = null, bar = null, h1 = null, h2 = null;
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function title(t) { var d = el('div', 'hl-h'); d.append(el('h2', '', t)); return d; }
    function show(id) {
        picked = id;
        [].forEach.call(bar.children, function (b) { var on = b.dataset.t === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        [].forEach.call(box.children, function (s) { if (s !== bar) s.classList.toggle('hl-off', s.id !== id); });
    }
    function run() {
        var hero = q('.home-content'), cats = q('.desk-banners'); if (!hero || !cats) return;
        if (!box) { box = el('section', 'nw-sec hl-tabsec'); box.setAttribute('aria-label', 'Best Sellers, New Arrivals and Offers'); bar = el('div', 'hl-tabs'); box.append(bar); h1 = title('Shop by category'); h2 = title('Why shop with Newria'); }
        /* one box with tabs: only the rows that are switched on and have products */
        var rows = [['nweBest', 'Best Sellers'], ['nweNew', 'New Arrivals'], ['nweOffers', 'Offers']].filter(function (r) { return document.getElementById(r[0]); });
        bar.textContent = '';
        rows.forEach(function (r) {
            var s = document.getElementById(r[0]), b = el('button', '', r[1]); b.type = 'button'; b.dataset.t = r[0]; b.onclick = function () { show(r[0]); };
            bar.append(b); s.classList.add('hl-in'); if (s.parentNode !== box) box.append(s);
        });
        [].slice.call(box.children).forEach(function (s) { if (s !== bar && !rows.some(function (r) { return r[0] === s.id; })) s.remove(); });
        if (rows.length) show(rows.some(function (r) { return r[0] === picked; }) ? picked : rows[0][0]);
        var pr = document.getElementById('nwPromise'), acct = q('.nw-acct');
        if (pr) pr.classList.add('hl-trust');
        var news = document.getElementById('nwNews'); news = news && news.closest('section');
        var top = hero; while (top.parentElement !== home) top = top.parentElement;
        /* every section by its name; the owner can move, hide and add sections in Admin > Page layout */
        var inside = function (e) { while (e && e.parentElement && e.parentElement !== home) e = e.parentElement; return e && e.parentElement === home ? e : null; };
        var id = function (i) { return document.getElementById(i); };
        var units = [['tabs', [box]], ['kits', [id('nweKits')]], ['cats', [h1, cats]], ['routine', [q('.hm-routine')]], ['tiktok', [id('nwTokSec')]], ['news', [news]], ['why', [pr && h2, pr]], ['account', [acct]],
            ['brands', [inside(q('.nwe-brandbox'))]], ['reco', [inside(id('nwReco'))]], ['recent', [inside(id('nwRecent'))]], ['weather', [id('nwTip')]], ['help', [q('.hm-help')]], ['marquee', [inside(q('.brand-marquee'))]]]
            .map(function (u) { return { key: u[0], els: u[1].filter(Boolean) }; });
        var S = window.NWSite, plan = S ? S.arrange('home', units) : units.map(function (u, i) { return { els: u.els, on: i < 8 }; });
        plan.forEach(function (u) { u.els.forEach(function (e) {
            if (e === box && !rows.length) u = { on: false };
            e.classList.toggle('hl-hide', !u.on); e.classList.toggle('hl-on', u.on);
            if (top.nextElementSibling !== e) top.after(e); top = e;
        }); });
        var bn = id('nwBanner'); if (bn && S) bn.classList.toggle('hl-hide', S.isOff('home', 'banner'));
    }
    window.nwHomeLayout = run;
    run();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); 
    addEventListener('load', run);
})();
