/* The customer profile layout the owner approved. It never moves or rewrites the cards other scripts draw (orders, badges, calendar,
   Newria AI...). It adds: the three numbers, one box with tabs (My orders, Rewards, My details), the Newria AI and skincare tools
   boxes, and it opens a tool's own card in a window when its box is tapped. */
(function () {
    'use strict';
    var page = document.getElementById('account-profile'), card = document.getElementById('pfCard'); if (!page || !card || !window.MutationObserver) return;
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function $(i) { return document.getElementById(i); }
    function set(n, t) { if (n && n.textContent !== t) n.textContent = t; }
    function bt(c, t, fn) { var b = el('button', c, t); b.type = 'button'; b.onclick = fn; return b; }
    var wide = window.matchMedia('(min-width:960px)');

    /* ---------- the three numbers ---------- */
    var stats = el('div', 'pl-stats'), num = {};
    [['orders', 'Orders', 'orders'], ['points', 'Points', 'rewards'], ['badges', 'Badges', 'rewards']].forEach(function (s) {
        var b = bt('', null, function () { tab(s[2]); near(bar); }); num[s[0]] = el('b', '', '…'); b.append(num[s[0]], el('span', '', s[1])); stats.append(b);
    });
    card.querySelector('.pf-head').after(stats);

    /* ---------- my details: a tab on phones, under the name on laptops ---------- */
    var details = el('div'), msg = $('profileMsg'), msgHome = msg.parentNode; details.id = 'plDetails';
    [].slice.call(card.querySelectorAll(':scope > .pf-row, :scope > .pf-actions, :scope > .pf-pw')).forEach(function (n) { details.append(n); });
    function place() {
        if (wide.matches) { card.append(details); details.className = ''; if (now === 'details') tab('orders'); }
        else { if (details.parentNode !== page) card.after(details); details.className = 'pf-card' + (card.classList.contains('editing') ? ' editing' : ''); }
        say();
    }
    new MutationObserver(function () { if (!wide.matches) details.classList.toggle('editing', card.classList.contains('editing')); }).observe(card, { attributes: true, attributeFilter: ['class'] });
    /* the pencil opens My details first, so the boxes are there to type in */
    $('pfEditBtn').addEventListener('click', function () { if (!wide.matches && now !== 'details') { tab('details'); near(bar); } }, true);
    /* messages (saved, please check...) show where the customer is looking */
    function say() { var to = !wide.matches && now === 'details' ? details : msgHome; if (msg.parentNode !== to) { if (to === details) details.prepend(msg); else to.append(msg); } }

    /* ---------- the tabs ---------- */
    var bar = el('div', 'pf-card pl-tabs'), now = 'orders'; bar.id = 'plTabs';
    [['orders', 'My orders'], ['rewards', 'Rewards'], ['details', 'My details']].forEach(function (t) { var b = bt('', t[1], function () { tab(t[0]); }); b.dataset.t = t[0]; bar.append(b); });
    function tab(t) {
        now = t; page.dataset.tab = t;
        [].forEach.call(bar.children, function (b) { var on = b.dataset.t === t; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        say();
    }
    function near(n) { setTimeout(function () { var r = n.getBoundingClientRect(); if (r.top < 70 || r.top > innerHeight * 0.6) window.scrollTo({ top: Math.max(0, r.top + scrollY - 90), behavior: 'smooth' }); }, 30); }

    /* ---------- the boxes ---------- */
    function pic() { return el('div', 'pl-pic'); }
    function tile(id, bg, title, text, label, go, art) {
        var t = el('div', 'pl-tile'); t.dataset.for = id; if (bg) t.style.background = bg;
        var p = pic(); if (art) { if (Array.isArray(art)) art.forEach(function (s) { var i = el('img'); i.src = 'media/cat/' + s; i.alt = ''; i.loading = 'lazy'; i.decoding = 'async'; p.append(i); }); else p.append(el('i', '', art)); }
        t.append(el('h3', '', title), el('p', '', text), bt('pl-btn', label, go), p); return t;
    }
    /* the card's own button (Start my diary, Open my recap...), so each tool keeps working the way it does now */
    function press(id) { return function () { var c = $(id), b = c && c.querySelectorAll('.nwx-btns .nwx-btn'); if (b && b.length) b[b.length - 1].click(); }; }
    function sheet(id) { return function (e) { openCard(id, e.currentTarget); }; }
    function group(id, title, tiles) { var s = el('section', 'pl-sec'); s.id = id; var g = el('div', 'pl-grid'); tiles.forEach(function (t) { g.append(t); }); s.append(el('h2', '', title), g); return s; }
    var ai = group('plAi', 'My Newria AI', [
        tile('nwCatName', '', 'Her name', 'Give your Newria AI a name.', 'Choose a name', sheet('nwCatName')),
        tile('nwWardrobe', '', 'Wardrobe', 'Dress her up for every season.', 'Open wardrobe', press('nwWardrobe')),
        tile('nwStickers', '', 'Sticker pack', 'Free stickers for WhatsApp, Instagram and TikTok.', 'See my stickers', press('nwStickers'))]);
    var tools = group('plTools', 'My skincare tools', [
        tile('nwShelf', '#dbe6f0', 'My shelf', 'Know when opened products are best used by.', 'Open shelf', sheet('nwShelf'), ['body-lotion.svg', 'lip-serum.svg', 'hair-serum.svg']),
        tile('nwGuard', '#f3dbe0', 'Allergy guard', 'Get alerts for ingredients you avoid.', 'Set my alerts', sheet('nwGuard'), '🛡️'),
        tile('nwDiaryCard', '#dfe8df', 'Skin diary', 'Track your skin progress privately.', 'Start my diary', press('nwDiaryCard'), '📔'),
        tile('nwBuddy', '#f6dfd0', 'Routine buddy', 'Do your routine together with a friend.', 'Find a friend', sheet('nwBuddy'), '🤝'),
        tile('nwShare', '#e2dcf3', 'Share my routine', 'Make a pretty card of your routine.', 'Make my card', press('nwShare'), '💌'),
        tile('nwYear', '#f7eab0', 'Newria recap', 'Look back on your year of self care.', 'Open my recap', press('nwYear'), '✨')]);
    var routine = el('section', 'pl-sec'); routine.id = 'plRoutine'; routine.append(el('h2', '', 'My routine'));

    /* ---------- a tool's own card, opened in a window ---------- */
    var back = el('div', 'pl-back'), shown = '', from = null; back.id = 'plBack'; back.hidden = true; back.onclick = shut;
    function dress() {   /* the cards redraw themselves, so the close button is put back when needed */
        var c = shown && $(shown); if (!c) return;
        c.classList.add('pl-open'); c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true');
        if (!c.querySelector(':scope > .pl-x')) { var x = bt('pl-x', '×', shut); x.setAttribute('aria-label', 'Close'); c.prepend(x); }
    }
    function openCard(id, b) { if (!$(id)) return; shut(); shown = id; from = b || null; back.hidden = false; page.dataset.open = id; document.documentElement.classList.add('pl-lock'); dress(); var c = $(id); c.scrollTop = 0; var x = c.querySelector('.pl-x'); if (x) x.focus({ preventScroll: true }); }
    function shut() {
        if (!shown) return; var c = $(shown); shown = ''; back.hidden = true; delete page.dataset.open; document.documentElement.classList.remove('pl-lock');
        if (c) { c.classList.remove('pl-open'); c.removeAttribute('role'); c.removeAttribute('aria-modal'); var x = c.querySelector(':scope > .pl-x'); if (x) x.remove(); }
        if (from && from.isConnected) from.focus({ preventScroll: true }); from = null; soon();
    }
    document.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !shown) return; var w = $('nwx'); if (!w || w.hidden) shut(); });
    page.addEventListener('touchstart', function (e) { if (shown && (e.target === back || (e.target.closest && e.target.closest('.pl-open')))) e.stopPropagation(); }, { passive: true, capture: true });

    /* ---------- keep the boxes in step with the cards ---------- */
    var looks = {};
    function sync() {
        var has = function (id) { return !!$(id); };
        /* My orders: the latest one, with the rest one tap away */
        var mine = $('nwMyOrders');
        if (mine) {
            var list = mine.querySelectorAll(':scope > .ord-card'), more = mine.querySelector(':scope > .pl-all'), loading = !list.length && !mine.querySelector('.ord-track');
            if (!loading) set(num.orders, String(list.length));
            if (list.length > 1) {
                if (!more) { more = bt('pl-all', '', function () { mine.classList.toggle('pl-more'); soon(); if (!mine.classList.contains('pl-more')) near(bar); }); var tr = mine.querySelector(':scope > .ord-track'); if (tr) tr.before(more); else mine.append(more); }
                set(more, mine.classList.contains('pl-more') ? 'Show only my latest order' : 'See all ' + list.length + ' orders');
            } else if (more) more.remove();
        } else set(num.orders, '…');
        var pts = document.querySelector('#nwBadges .bd-pnum'), got = document.querySelector('#nwBadges .nwx-sub');
        set(num.points, pts ? pts.textContent.replace(/\s*Points/, '') : '…'); set(num.badges, got ? got.textContent.replace(/\s*collected/, '') : '…');
        /* boxes: only for the tools this customer has now */
        [].forEach.call(page.querySelectorAll('.pl-tile'), function (t) {
            var id = t.dataset.for, c = $(id), p = t.querySelector('p'), b = t.querySelector('.pl-btn'); var gone = !c || !!(window.NWSite && NWSite.isOff('account-profile', 'tile-' + id)); if (t.hidden !== gone) t.hidden = gone; if (gone) return;
            if (id === 'nwYear') { var y = c.querySelector('h3'); if (y) set(t.querySelector('h3'), y.textContent.replace(/^Your /, '').replace(/\s*✨/, '')); }
            if (id === 'nwDiaryCard') { var d = c.querySelector('.nwx-btn'), s = c.querySelector('.nwx-sub'); if (d) set(b, d.textContent); if (s && c.querySelector('.dc-thumbs')) set(p, s.textContent); else set(p, 'Track your skin progress privately.'); }
            if (id === 'nwCatName') { var n = c.querySelector('.nwx-sub'), f = c.querySelector('.nwx-field'), named = n && /is called/.test(n.textContent); set(p, named ? n.textContent : 'Give your Newria AI a name.'); set(b, named ? 'Change name' : 'Choose a name'); }
            if (id === 'nwBuddy') { var rq = c.querySelector('.bd-req'), pal = c.querySelector('.bd-key'); set(p, rq ? 'You have a new buddy request.' : pal ? 'See your streaks and nudge your buddy.' : 'Do your routine together with a friend.'); set(b, rq ? 'See my request' : pal ? 'See my buddy' : 'Find a friend'); }
            if (id === 'nwWardrobe' || id === 'nwCatName' || id === 'nwStickers') {   /* Newria AI herself, in the outfit she wears */
                var src = document.querySelector(id === 'nwWardrobe' ? '#nwWardrobe .nw-wd-row .nwx-cat' : id === 'nwCatName' ? '#nwCatName .nwx-cat' : '#nwBadges .nwx-cat') || document.querySelector('#nwCatName .nwx-cat');
                if (src) { var k = src.className + src.innerHTML.length; if (looks[id] !== k || !t.querySelector('.pl-pic').firstChild) { looks[id] = k; var q = src.cloneNode(true); q.removeAttribute('style'); q.setAttribute('aria-hidden', 'true'); t.querySelector('.pl-pic').replaceChildren(q); } }
            }
        });
        [ai, tools].forEach(function (s) { var none = !s.querySelector('.pl-tile:not([hidden])'); if (s.hidden !== none) s.hidden = none; });
        /* calendar: this week and tonight first, the full routine one tap away */
        var cal = $('nwCal'); if (routine.hidden !== !cal) routine.hidden = !cal;
        if (cal) {
            set(cal.querySelector(':scope > h3'), 'This week');
            var row = [].filter.call(cal.querySelectorAll(':scope > .nwx-btns'), function (r) { return /Edit my routine|Cancel/.test(r.textContent); })[0];
            if (row) { row.classList.add('pl-eb'); var f2 = row.querySelector('.pl-full'); if (!f2) { f2 = bt('nwx-btn alt pl-full', '', function () { cal.classList.toggle('pl-more'); soon(); }); row.append(f2); } set(f2, cal.classList.contains('pl-more') ? 'Hide my full routine' : 'See my full routine'); }
        }
        dress();
    }
    var q = 0; function soon() { if (!q) q = requestAnimationFrame(function () { q = 0; sync(); }); }

    page.append(bar, ai, tools, routine, back); place(); tab('orders');
    if (wide.addEventListener) wide.addEventListener('change', place); else wide.addListener(place);
    new MutationObserver(function () { if (page.classList.contains('active')) soon(); }).observe(page, { childList: true, subtree: true });
    var was = page.classList.contains('active');
    new MutationObserver(function () { var on = page.classList.contains('active'); if (on === was) return; was = on; if (on) { tab('orders'); ['nwMyOrders', 'nwCal'].forEach(function (i) { if ($(i)) $(i).classList.remove('pl-more'); }); soon(); } else shut(); }).observe(page, { attributes: true, attributeFilter: ['class'] });
    window.NWProfile = { tab: tab, open: openCard };
    sync();
})();
