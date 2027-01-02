
/* Newria extras:
   1. The cat reacts while shopping (added to bag, order placed, items waiting in the cart)
   2. "Ask Newria AI": a daily tip on the home page based on today's weather in Colombo (server: weather.js)
   3. Cat badges on the profile (server: badges.js)
   4. Shelf scan: a photo of the products someone already uses, checked by Newria AI (server: newria-ai.js, mode "shelf")
   5. Skin diary: private progress photos kept only on the customer's own phone or computer
   6. Find a similar product: the closest match Newria sells for a product someone loves (server: newria-ai.js, mode "dupe") */
(function () {
    function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
    function btn(t, f, c) { var b = el('button', 'nwx-btn' + (c ? ' ' + c : ''), t); b.type = 'button'; b.onclick = f; return b; }
    function api(path, body) { return typeof acctApi === 'function' ? acctApi(path, body) : Promise.resolve({ ok: false }); }
    function me() { return typeof currentUser !== 'undefined' ? currentUser : null; }
    function C() { return window.NewriaCat || null; }
    function catPic(mood, size) {
        var d = el('span', 'nwx-cat ' + (mood ? 'm-' + mood : '')); d.style.width = d.style.height = (size || 64) + 'px';
        if (C()) d.innerHTML = C().svg;
        return d;
    }
    function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
    function money(n) { return 'LKR ' + Number(n || 0).toLocaleString('en-US'); }
    function goPage(id) { close(); if (typeof showPage === 'function' && document.getElementById(id)) { showPage(id); window.scrollTo(0, 0); } }
    function bagCount() { try { return cart.reduce(function (a, i) { return a + i.qty; }, 0); } catch (e) { return 0; } }
    var cuteToast = function (text, mood) {
        var t = el('div', 'nwx-toast'); t.setAttribute('role', 'status'); t.append(catPic(mood || 'excited', 44), el('span', '', text));
        document.body.append(t); setTimeout(function () { t.remove(); }, 4200);
    };

    /* ---------- shared pop-up ---------- */
    var wrap, panel, lastFocus;
    function open(title, sub) {
        lastFocus = document.activeElement;
        if (!wrap) {
            wrap = el('div'); wrap.id = 'nwx'; wrap.hidden = true;
            panel = el('div', 'x-panel'); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true');
            wrap.append(panel); document.body.append(wrap);
            wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wrap && !wrap.hidden) close(); });
        }
        panel.textContent = '';
        var h = el('div', 'x-head'), t = el('div');
        t.append(el('h2', '', title)); if (sub) t.append(el('p', '', sub));
        var x = el('button', 'x-close', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = close;
        h.append(t, x); panel.append(h); panel.setAttribute('aria-label', title);
        wrap.hidden = false; document.documentElement.style.overflow = 'hidden';
        setTimeout(function () { x.focus(); }, 30);
        return panel;
    }
    function body() { var b = el('div'); panel.append(b); return b; }
    function close() { if (!wrap || wrap.hidden) return; wrap.hidden = true; document.documentElement.style.overflow = ''; try { lastFocus && lastFocus.focus(); } catch (e) {} }
    function card(icon, title, text) {
        var c = el('div', 'x-card'), r = el('div', 'nwx-row'); r.style.alignItems = 'flex-start';
        var t = el('div'); t.style.flex = '1'; t.append(el('b', '', title), el('br'), el('small', '', text));
        r.append(el('span', 'x-ico', icon), t); c.append(r); return c;
    }
    function waiting(where, text) {
        where.textContent = '';
        var w = el('div', 'x-wait'); w.append(catPic('curious', 64), el('div', 'nwx-bubble', text)); where.append(w);
    }
    function shrink(file, max, q) {
        return new Promise(function (res, rej) {
            var img = new Image(), url = URL.createObjectURL(file);
            img.onload = function () {
                var s = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
                c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
                c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
                res(c.toDataURL('image/jpeg', q || 0.82));
            };
            img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('bad image')); };
            img.src = url;
        });
    }
    function photoTiles(cam, got) {
        var box = el('div', 'nws-tiles');
        [['📷', 'Camera', cam, 'cam'], ['🖼️', 'Upload from gallery', '', 'gal']].forEach(function (a) {
            var t = el('button', 'nws-tile ' + a[3]); t.type = 'button'; t.append(el('span', 'nws-ti', a[0]), a[1]); t.onclick = function () { picker(a[2], got); }; box.append(t);
        });
        return box;
    }
    function picker(capture, onFile) {
        var i = el('input'); i.type = 'file'; i.accept = capture ? 'image/*' : 'image/jpeg,image/png,image/webp,image/heic,image/heif'; if (capture) i.setAttribute('capture', capture);   /* gallery: photos only */
        i.style.display = 'none'; i.onchange = function () { if (i.files && i.files[0]) onFile(i.files[0]); i.remove(); };
        document.body.append(i); i.click();
    }
    function catalog() { try { return C() ? C().catalog() : []; } catch (e) { return []; } }
    function shop(q) { try { return C() ? C().shop(q) : []; } catch (e) { return []; } }
    function productCard(p, extra) {
        var c = el('div', 'x-card'), r = el('div', 'x-prod'), im = el('img'); im.src = p.img || ''; im.alt = ''; im.loading = 'lazy';
        var t = el('div'); t.style.flex = '1';
        t.append(el('small', '', p.brand), el('br'), el('b', '', p.name), el('br'), el('small', '', money(p.price)));
        r.append(im, t); c.append(r); if (extra) c.append(extra);
        var b = el('div', 'nwx-btns');
        b.append(btn('Add to cart', function (e) {
            var a = p.card && p.card.querySelector('.add-to-cart-btn'); if (!a) return;
            a.click(); e.target.textContent = 'Added ✓'; e.target.disabled = true;
        }), btn('View', function () { close(); if (C()) C().view(p.i); }, 'alt'));
        c.append(b); return c;
    }
    async function askAI(payload) {
        try {
            var r = await fetch((window.NEWRIA_API || '') + '/api/newria-ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(payload) });
            var d = await r.json().catch(function () { return null; });
            if (!r.ok || !d) return { error: (d && d.error) || (r.status === 501 ? 'Newria AI is not switched on yet.' : 'Newria AI is busy, please try again in a minute.') };
            return d;
        } catch (e) { return { error: 'Cannot reach Newria AI. Please check your connection.' }; }
    }

    function guide(steps) { var ol = el('ol', 'x-guide'); steps.forEach(function (s) { ol.append(el('li', '', s)); }); return ol; }
    function backToScanner(after) {
        after.classList.add('x-main');   /* the same size as the Back button */
        if (!window.__nwFromScan) return; window.__nwFromScan = 0;
        var bk = btn('Back', function () { close(); if (window.NewriaScanner) NewriaScanner.open(); }, 'alt x-back'); after.after(bk);   /* just under the main button, inside the white card */
    }
    /* =========================================================
       1. The cat reacts while shopping
       ========================================================= */
    var lastAdd = 0, nudged = false, nudgeT;
    var ADD_LINES = ['Purr! Great pick, your skin will love this 💕', 'Ooh, good choice! 🛍️', 'Into the cart it goes! ✨', 'Purr… that one is a favourite 💕'];
    if (typeof window.addToCart === 'function') {
        var addPrev = window.addToCart;
        window.addToCart = function (b) {
            var before = bagCount(), out = addPrev.apply(this, arguments);
            if (bagCount() > before) {
                var card = b && b.closest && b.closest('.product-display-card');
                var name = card ? (card.dataset.name || '') : '';
                if (C()) C().say(ADD_LINES[Math.floor(Math.random() * ADD_LINES.length)] + (name ? '\n' + name + ' is in your cart.' : ''), 'excited', 4500);
                lastAdd = Date.now(); scheduleNudge();
            }
            return out;
        };
    }
    function waitingName() { try { var i = cart[cart.length - 1]; return i ? i.name.split(' · ')[0] : ''; } catch (e) { return ''; } }
    function nudge() {
        if (nudged || !bagCount()) return;
        var a = document.querySelector('main.page.active'), id = a ? a.id : '';
        if (/^checkout|cart-page|order-confirmation/.test(id)) return scheduleNudge();
        var n = waitingName();
        if (C() && C().say('Don’t forget me… ' + (n ? 'your ' + n + ' is' : 'your picks are') + ' still waiting in the cart 🥺', 'sad', 7000)) nudged = true;
    }
    function scheduleNudge() { clearTimeout(nudgeT); if (!nudged) nudgeT = setTimeout(nudge, 3 * 60e3); }
    var hiddenAt = 0;
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) { hiddenAt = Date.now(); return; }
        if (hiddenAt && Date.now() - hiddenAt > 2 * 60e3 && bagCount()) setTimeout(nudge, 1500);
    });
    var conf = document.getElementById('order-confirmation');
    if (conf && window.MutationObserver) new MutationObserver(function () {
        if (!conf.classList.contains('active')) return;
        nudged = true; clearTimeout(nudgeT);
        try { var dd = coState.order && coState.order.shipping && coState.order.shipping.district; if (dd) { store('nw_wx_district', dd); renderTip(); } } catch (e) {}
        var bankWait = false; try { bankWait = coState.order.method === 'bank' && coState.order.total > 0; } catch (e) {}
        if (C()) C().say(bankWait ? 'Almost there! Upload your payment slip and we’ll take it from there 💕' : 'Yay! Order placed 🎉\nI’m doing a happy dance for you!', 'love', 6500);
        setTimeout(checkBadges, 2500);
    }).observe(conf, { attributes: true, attributeFilter: ['class'] });

    /* =========================================================
       2. Ask the cat: daily tip from today's Colombo weather
       ========================================================= */
    var TIPS = {
        uv: [['UV is extreme today.', 'Reapply sunscreen at lunch and pick a light gel texture, it won’t feel sticky in this humidity. ☀️'],
             ['The sun is very strong today.', 'Two finger lengths of sunscreen for face and neck and reapply after sweating. ☀️'],
             ['High UV alert!', 'Sunscreen is the step that keeps dark spots away, even on a short ride outside. ☀️']],
        rain: [['Rainy day in Colombo.', 'Clouds still let UV through, so keep your sunscreen on. A light gel cream is enough for humid rain. 🌧️'],
               ['Monsoon skin tip.', 'Damp weather can clog pores. Cleanse gently tonight and skip heavy creams. 🌧️']],
        humid: [['Very humid today.', 'Layer light: a watery toner and a gel moisturiser feel fresh and won’t look oily. 💧'],
                ['Sticky weather!', 'Blot with a clean tissue and keep your serum layer thin. 💧']],
        calm: [['A gentle day for your skin.', 'Double cleanse tonight to lift sunscreen and city dust, then moisturise. 🌙'],
               ['Hydration day.', 'Pat your toner in with your hands and follow with a serum while your skin is still damp. 💧']]
    };
    TIPS.night = [['Good evening.', 'The sun is down, so cleanse off today’s sunscreen and moisturise before bed. 🌙'],
        ['Night care time.', 'Cleanse gently, add your toner or serum and seal it in with a cream. 🌙']];
    TIPS.nightrain = [['Rainy night.', 'Cleanse gently and use a light gel cream while the air is humid. 🌧️']];
    var TIP_SHOP = { night: ['products-type-cleansing-oil', 'Shop cleansing oils', 'Picked for tonight', 'Gentle oils for a proper double cleanse', '🌙'],
        nightrain: ['products-type-moisturizer', 'Shop moisturisers', 'Picked for tonight', 'Light gel creams for damp weather', '🌧️'], uv: ['products-type-sunscreen', 'Shop sunscreens', 'Picked for today', 'Light, non sticky sunscreens for humid days', '☀️'],
        rain: ['products-type-moisturizer', 'Shop moisturisers', 'Picked for today', 'Light gel creams for damp weather', '🌧️'],
        humid: ['products-type-toner', 'Shop toners', 'Picked for today', 'Watery toners that feel fresh', '💧'],
        calm: ['products-type-cleansing-oil', 'Shop cleansing oils', 'Picked for today', 'Gentle oils for a proper double cleanse', '🌙'] };
    /* Which district to show: the delivery district of the customer's latest order, else Colombo */
    async function wxDistrict() {
        var d = '';
        if (me()) {
            var r = await api('orders', { action: 'mine' });
            if (r.ok && Array.isArray(r.orders) && r.orders.length) { var o = r.orders.slice().sort(function (a, b) { return b.at - a.at; })[0]; d = (o.shipping || {}).district || ''; }
        }
        if (!d) d = store('nw_wx_district') || '';
        if (!d) { try { d = (JSON.parse(localStorage.getItem('newria_saved_shipping') || 'null') || {}).district || ''; } catch (e) {} }
        return d || 'Colombo';
    }
    function uvLabel(u) { return u >= 11 ? ['Extreme', '#8e44ad'] : u >= 8 ? ['Very high', '#d93b2b'] : u >= 6 ? ['High', '#e67e22'] : u >= 3 ? ['Moderate', '#d4a017'] : ['Low', '#3a9d5d']; }
    async function renderTip() {
        var anchor = document.getElementById('nwNews'); anchor = anchor && anchor.closest('section'); if (!anchor) return;
        var sec = document.getElementById('nwTip');
        if (!sec) { sec = el('section'); sec.id = 'nwTip'; sec.setAttribute('aria-label', 'Today’s skin tip'); anchor.parentNode.insertBefore(sec, anchor); }
        var place = await wxDistrict(), w = store('nw_wx');
        if (!w || w.district !== place || Date.now() - (w.got || 0) > 3600e3) {
            var r = await api('weather?district=' + encodeURIComponent(place));
            if (r.ok && r.temp != null) { w = { district: r.district || place, temp: r.temp, humidity: r.humidity, uv: r.uv, uvMax: r.uvMax, rainChance: r.rainChance, rain: r.rain, got: Date.now() }; store('nw_wx', w); }
            else if (w && w.district !== place) w = null;
        }
        var hr = new Date(Date.now() + 5.5 * 3600e3).getUTCHours(), night = hr >= 18 || hr < 6;   /* Sri Lanka time */
        var uv = w ? (night ? 0 : Math.round(w.uv || 0)) : null;
        var wet = !!w && w.rain > 0.2;
        var kind = night ? (wet ? 'nightrain' : 'night') : wet ? 'rain' : uv >= 6 ? 'uv' : (w && w.humidity >= 80 && w.temp >= 29) ? 'humid' : 'calm';
        var day = Math.floor((Date.now() + 5.5 * 3600e3) / 864e5), list = TIPS[kind], tip = kind === 'uv' ? list[uv >= 11 ? 0 : uv >= 8 ? 1 : 2] : list[day % list.length], s = TIP_SHOP[kind];
        /* the button follows the advice in this exact tip, in the same order as TIPS above */
        var WANT = { uv: ['sunscreen', 'sunscreen', 'sunscreen'], rain: ['moisturizer', 'cleanser'], humid: ['toner', 'serum'], calm: ['cleansing-oil', 'toner'], night: ['cleansing-oil', 'toner'], nightrain: ['moisturizer'] }[kind][list.indexOf(tip)];
        var LABEL = { sunscreen: 'Shop sunscreens', moisturizer: 'Shop moisturisers', cleanser: 'Shop cleansers', toner: 'Shop toners', serum: 'Shop serums', 'cleansing-oil': 'Shop cleansing oils' };
        sec.textContent = '';
        var box = el('div', 'tip-wrap'), wx = el('div', 'tip-wx');
        var left = el('div'); left.append(el('small', '', 'Today in ' + place), el('b', '', w ? Math.round(w.temp) + '°C ' + s[4] : s[4] + ' ' + place));
        var side = el('div', 'tip-side');
        if (uv != null) { var l = uvLabel(uv), p = el('span', 'uv', 'UV ' + uv + ' ' + l[0]); p.style.background = l[1]; side.append(p, el('br')); }
        if (w && w.humidity != null) side.append(document.createTextNode('Humidity ' + Math.round(w.humidity) + '%'));
        wx.append(left, side);
        if (kind === 'rain') { wx.style.setProperty('--a', '#e8f0ff'); wx.style.setProperty('--b', '#c4d8ff'); }
        else if (night) { wx.style.setProperty('--a', '#e9e6fb'); wx.style.setProperty('--b', '#cfc9f2'); }
        else if (kind === 'humid' || kind === 'calm') { wx.style.setProperty('--a', '#e6f7ea'); wx.style.setProperty('--b', '#bfe8c8'); }
        var talk = el('div', 'tip-talk'), bub = el('div', 'nwx-bubble tip-cat');
        var credit = el('small', 'tip-credit', 'Weather data: MET Norway');
        /* one bubble: the cat goes through every category in order, each with a button to the matching product type */
        var TIPS5 = [
            ['Skincare', tip[0] + ' ' + tip[1], 'products-type-' + WANT, LABEL[WANT]],
            ['Lipcare', night ? 'Finish with a lip mask so lips stay soft overnight.' : uv >= 3 ? 'Use a lip balm with SPF and reapply after eating.' : 'Keep a lip balm handy and reapply through the day.', night ? 'products-lip-mask' : 'products-lip-balm', night ? 'Shop lip masks' : 'Shop lip balms'],
            ['Haircare', wet ? 'Wash rain off your scalp with a gentle shampoo and dry it well.' : night ? 'Smooth a little oil or serum on dry ends.' : 'Sweat and sun dry hair out. Condition after you shampoo.', wet ? 'products-hair-shampoo' : 'products-hair-treatment', wet ? 'Shop shampoos' : 'Shop conditioners & treatments'],
            ['Bodycare & more', night ? 'Rinse off the day and moisturise before bed.' : 'Shower off sweat with a gentle wash and moisturise while damp.', 'products-body-care', 'Shop body care'],
            ['Supplements', 'Take them as the label says. Ask a pharmacist before starting a new one.', 'supplements-category', 'Shop supplements']
        ];
        var stack = el('div', 'tip-stack'), dots = el('div', 'tip-dots'), at = 0;
        TIPS5.forEach(function (m, i) {
            var slide = el('div', 'tip-slide' + (i ? '' : ' on')), go = el('div', 'nwx-btns');
            go.append(btn(m[3], function () { goPage(m[2]); }));
            slide.append(el('b', '', 'Today’s tip · ' + m[0]), document.createTextNode(m[1]), go); stack.append(slide);
            var d = el('button', i ? '' : 'on'); d.type = 'button'; d.setAttribute('aria-label', m[0] + ' tip'); d.onclick = function () { pick(i); hold = Date.now() + 20000; }; dots.append(d);
        });
        function pick(i) { at = i; Array.prototype.forEach.call(stack.children, function (c, k) { c.classList.toggle('on', k === i); }); Array.prototype.forEach.call(dots.children, function (c, k) { c.classList.toggle('on', k === i); }); }
        var hold = 0; clearInterval(window.nwTipTimer);
        window.nwTipTimer = setInterval(function () { if (!document.hidden && Date.now() > hold && sec.offsetParent) pick((at + 1) % TIPS5.length); }, 6000);
        bub.append(stack, dots);
        talk.append(catPic('wink', 88), bub);
        box.append(wx, talk, credit); sec.append(box);
    }

    /* =========================================================
       3. Cat badges on the profile
       ========================================================= */
    var BADGES = [
        ['link_visit', '📣', 'Spread the word', 'A friend opens your link', '#ffe9f1', 50],
        ['link_visit3', '🐝', 'Buzz maker', '5 friends open your link', '#fff8d6', 120],
        ['friend_join', '💌', 'Friend finder', '1 friend joins with your link', '#fde3e3', 110],
        ['friend_join3', '👯', 'Glow squad', '3 friends join with your link', '#f1e9ff', 200],
        ['friend_order', '💎', 'Brand ambassador', 'A friend gets their first order delivered', '#e3f1ff', 220],
        ['share_wa', '🟢', 'WhatsApp shout out', 'A friend opens your WhatsApp link', '#e3f5ea', 60],
        ['share_ig', '🌸', 'Insta shout out', 'A friend opens your Instagram link', '#ffe3d6', 60],
        ['share_tt', '🎵', 'TikTok shout out', 'A friend opens your TikTok link', '#e8f0ff', 60],
        ['share_fb', '📘', 'Facebook shout out', 'A friend opens your Facebook link', '#eaf4e4', 60],
        ['share_story', '🎬', 'Story sharer', 'A friend opens a story you shared', '#fdeede', 60],
        ['first_order', '🛍️', 'First order', 'First order delivered', '#ffe9f1', 40],
        ['reviewer', '⭐', 'Reviewer', 'Post 5 reviews', '#fff2dc', 40],
        ['routine_pro', '🧴', 'Routine pro', '5 products delivered', '#e8f0ff', 50],
        ['storyteller', '📸', 'Storyteller', 'Post a story', '#e6f7ea', 30],
        ['glow_streak', '🔥', 'Glow streak', '3 orders delivered', '#ffe3d6', 80],
        ['community_pal', '💬', 'Community pal', 'Post 10 messages', '#f1e9ff', 30],
        ['sun_smart', '☀️', 'Sun smart', '2 sunscreens delivered', '#fff8d6', 40],
        ['glow_tracker', '📔', 'Glow tracker', '3 diary photos', '#fde3e3', 30],
        ['never_run_out', '🫙', 'Never run out', 'Reorder 3 times before you run out', '#e3f5ea', 70],
        ['buddy_up', '🤝', 'Buddy up', 'Pair with a routine buddy', '#e3f1ff', 40],
        ['week_glow', '🌙', '7 day glow', 'Tick your routine 7 days in a row', '#ece9ff', 40],
        ['shelf_star', '🪞', 'Shelfie', 'Add 3 products to My shelf', '#e6f7f6', 30],
        ['safety_first', '🛡️', 'Safety first', 'Set up your Allergy guard', '#eaf4e4', 30],
        ['sticker_hunter', '🔎', 'Sticker hunter', 'Find a hidden sticker', '#fdeede', 30],
        ['big_basket', '🛒', 'Big basket', 'An order over LKR 15,000 delivered', '#ffe9f1', 50],
        ['brand_explorer', '🧭', 'Brand explorer', 'Products from 3 brands delivered', '#e8f0ff', 50],
        ['loyal_glow', '💖', 'Loyal glow', '5 orders delivered', '#fde3e3', 80],
        ['fortnight_glow', '🗓️', '14 day glow', 'Tick your routine 14 days in a row', '#ece9ff', 60],
        ['cat_parent', '🐱', 'Newria AI friend', 'Give Newria AI a name', '#fff2dc', 30],
        ['glow_queen', '👑', 'Glow queen', 'Collect them all', '#f6e7c1', 150]
    ];
    var PT_WHY = { earned: 'Earned on order', used: 'Used on order', returned: 'Returned from cancelled order', reversed: 'Removed (order cancelled)', game: 'Game reward', reorder: 'Never run out reorder' };
    var challengePts = 0;
    var badgeCache = null, badgeAt = 0, badgeStats = {};
    async function getBadges(force) {
        var u = me(); if (!u) return null;
        if (!force && badgeCache && Date.now() - badgeAt < 60e3) return badgeCache;
        var diary = (await diaryAll()).length, dk = 'nw_diary3_' + (u.id || u.email || '');
        if (diary >= 3 && !localStorage.getItem(dk)) { var x = await api('prefs', { diary3: true }); if (x && x.ok) try { localStorage.setItem(dk, '1'); } catch (e) {} }   // saved first, so the server can count Glow tracker
        var rf = await api('refer', { action: 'me' }); if (rf && rf.code) window.NewriaRefCode = rf.code;
        var r = await api('badges'), earned = r.ok && Array.isArray(r.earned) ? r.earned.slice() : [];
        if (r.ok && r.stats) badgeStats = r.stats;
        if (r.ok) challengePts = r.challengePoints || 0;
        if (diary >= 3 && earned.indexOf('glow_tracker') < 0) earned.push('glow_tracker');
        badgeCache = earned; badgeAt = Date.now(); return earned;
    }
    async function checkBadges() {
        var u = me(); if (!u) return;
        var earned = await getBadges(true); if (!earned) return;
        var k = 'nw_badges_' + (u.id || u.email || ''), seen = store(k);
        if (seen === null) { store(k, earned); return; }   // first visit: remember quietly
        var fresh = earned.filter(function (b) { return seen.indexOf(b) < 0; });
        store(k, earned);
        fresh.forEach(function (key, i) {
            var b = BADGES.find(function (x) { return x[0] === key; }); if (!b) return;
            setTimeout(function () { cuteToast('New badge unlocked! ' + b[1] + ' ' + b[2] + ' · +' + b[5] + ' points', 'excited'); }, i * 4500);
        });
        if (document.getElementById('nwBadges')) renderBadges();
    }
    window.NewriaBadgesCheck = checkBadges;
    window.NewriaBadgeStats = async function () { await getBadges(true); return badgeStats; };

    /* Badges other customers can see: small icons next to a customer's name (Community and stories).
       Tapping them opens that customer's badges. info = { badges: [key, ...], since } from the server. */
    function badgeDef(k) { return BADGES.find(function (b) { return b[0] === k; }); }
    function initialsOf(n) { return String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
    function tintOf(n) { var h = 0; String(n || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 360; }); return 'hsl(' + h + ',45%,62%)'; }
    window.NewriaBadgeChip = function (name, info) {
        var list = (info.badges || []).map(badgeDef).filter(Boolean);
        var b = el('button', 'pb-chip'); b.type = 'button'; b.setAttribute('aria-label', 'See the badges of ' + name + ' (' + list.length + ')');
        var ics = el('span', 'pb-ics'); list.slice(0, 3).forEach(function (x) { var i = el('i', '', x[1]); i.style.background = x[4]; ics.append(i); });
        b.append(ics); if (list.length > 3) b.append(el('span', 'pb-more', '+' + (list.length - 3)));
        b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); badgeMini(name, info); };
        return b;
    };
    function badgeMini(name, info) {
        var list = (info.badges || []).map(badgeDef).filter(Boolean), last = document.activeElement;
        var w = document.getElementById('nwBdgMini'); if (w) w.remove();
        w = el('div'); w.id = 'nwBdgMini'; var p = el('div', 'x-panel'); p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); p.setAttribute('aria-label', 'Badges of ' + name); w.append(p);
        var shut = function () { w.remove(); document.removeEventListener('keydown', esc, true); try { last && last.focus(); } catch (e) {} };
        var esc = function (e) { if (e.key === 'Escape') { e.stopPropagation(); shut(); } };
        var h = el('div', 'x-head'), x = el('button', 'x-close', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = shut; h.append(el('div'), x); p.append(h);
        var hd = el('div', 'pbx-head'), av = el('div', 'pbx-av', initialsOf(name)); av.style.background = tintOf(name);
        hd.append(av, el('b', '', name), el('small', '', (info.since ? 'Newria member since ' + info.since + ' · ' : '') + list.length + (list.length === 1 ? ' badge' : ' badges'))); p.append(hd);
        var g = el('div', 'pbx-grid'); list.forEach(function (b) { var d = el('div', 'pbx-b'), i = el('span', '', b[1]); i.style.background = b[4]; d.append(i, el('b', '', b[2])); g.append(d); }); p.append(g);
        p.append(el('p', 'pbx-note', 'Only badges are shown here. Orders and other details stay private.'));
        w.addEventListener('click', function (e) { if (e.target === w) shut(); }); document.addEventListener('keydown', esc, true);
        document.body.append(w); setTimeout(function () { x.focus(); }, 30);
    }
    function shareChallenge(key) {
        if (key === 'share_story') { cuteToast('Open any story, tap Share and send it to a friend 🎬', 'excited'); return; }
        var code = window.NewriaRefCode; if (!code || !window.NewriaShare) { cuteToast('Please try again in a moment.'); return; }
        window.NewriaShare({ title: 'Share Newria', text: 'Come shop skincare, lipcare, haircare, body care and supplements with me at Newria', url: location.origin + location.pathname + '?ref=' + code });
    }
    /* someone opened a friend's invite link */
    var refIn = /[?&]ref=([A-Za-z0-9]{8})/.exec(location.search);
    if (refIn) setTimeout(function () { var via = /[?&]via=(wa|ig|tt|fb|story)/.exec(location.search); api('refer', { action: 'visit', code: refIn[1], via: via ? via[1] : '' }); }, 800);
    var bdOpen = {};   /* which challenge groups the customer has opened */
    async function renderBadges() {
        var page = document.getElementById('account-profile'); if (!page) return;
        var sec = document.getElementById('nwBadges'), u = me();
        if (!u) { if (sec) sec.remove(); var pr = document.getElementById('pfBadges'); if (pr) pr.remove(); return; }
        if (!sec) { sec = el('div', 'pf-card nwx-card'); sec.id = 'nwBadges'; var after = document.getElementById('nwPoints'); page.insertBefore(sec, after ? after.nextSibling : (document.getElementById('nwMyOrders') || page.querySelector('.pf-continue'))); }
        var earned = await getBadges() || [];
        var bal = await api('orders', { action: 'points' });
        sec.textContent = '';
        var top = el('div', 'nwx-row'); top.style.justifyContent = 'space-between';
        var t = el('div'); t.append(el('h3', '', 'My badges'), el('p', 'nwx-sub', earned.length + ' of ' + BADGES.length + ' collected'));
        top.append(t, catPic('sparkle', 64));
        /* the customer's points, above the challenges */
        var have = bal && bal.ok ? bal.points || 0 : 0;
        var pbox = el('div', 'bd-points');
        var big = el('div', 'bd-pnum', bal && bal.ok ? have + ' Points' : '… Points');
        var track = el('div', 'bd-track'), done = el('i'); done.style.width = Math.min(100, have / 20) + '%'; track.append(done);
        track.setAttribute('role', 'progressbar'); track.setAttribute('aria-label', 'Points'); track.setAttribute('aria-valuemin', '0'); track.setAttribute('aria-valuemax', '2000'); track.setAttribute('aria-valuenow', String(Math.min(2000, have)));
        var scale = el('div', 'bd-scale');
        ['0', '500', '1000', '1500', '2000'].forEach(function (n, k) { if (k) scale.append(el('i', '', '|')); scale.append(el('span', '', n)); });
        pbox.append(big, track, scale, el('p', 'pt-how', 'Earn 1 point for every LKR 100 you spend (added when your order is delivered).'));
        if (bal && bal.ok && bal.log && bal.log.length) {
            var det = el('details', 'bd-hist'), ul = el('ul', 'pt-log'); det.append(el('summary', '', 'Points history'), ul);
            bal.log.slice(0, 8).forEach(function (x) {
                var label = x.why === 'adjust' ? (x.d < 0 ? 'Removed by Newria' : 'From Newria') + (x.note ? ': ' + x.note : '') : x.why === 'challenge' ? 'Challenge: ' + x.note : (PT_WHY[x.why] || x.why) + ' ' + (x.no || '');
                var li = el('li'); li.append(el('span', '', label), el('b', x.d < 0 ? 'minus' : 'plus', x.d > 0 ? '+' + x.d : String(x.d))); ul.append(li);
            });
            pbox.append(det);
        }
        var grid = el('div', 'bd-grid');
        var isShare = function (b) { return /^(link_|friend_|share_)/.test(b[0]); }, group = '';
        BADGES.slice().sort(function (a, b) { return isShare(b) - isShare(a); }).forEach(function (b) {
            var g = isShare(b) ? 'Share Newria' : 'Shop, glow and join in';
            if (g !== group) { group = g; grid.append(el('h4', 'bd-grp', g)); }
            var on = earned.indexOf(b[0]) >= 0, d = el('div', 'bd' + (on ? '' : ' off')), i = el('span', '', b[1]);
            i.style.background = b[4]; d.append(i, el('b', '', b[2]), el('br'), el('small', '', on ? 'Collected' : b[3]), el('em', 'bd-pts', (on ? '✓ ' : '+') + b[5] + ' pts'));
            if (!on && b[0] === 'never_run_out' && badgeStats.reorders) { d.append(el('br'), el('small', 'pg', Math.min(2, badgeStats.reorders) + ' of 3 done')); }
            var goal = { link_visit3: ['visits', 5], friend_join3: ['joins', 3] }[b[0]];
            if (!on && goal && badgeStats[goal[0]]) { d.append(el('br'), el('small', 'pg', Math.min(goal[1] - 1, badgeStats[goal[0]]) + ' of ' + goal[1] + ' done')); }
            if (!on && /^(link_|friend_|share_)/.test(b[0])) {
                d.classList.add('tap'); d.tabIndex = 0; d.setAttribute('role', 'button'); d.append(el('small', 'bd-go', b[0] === 'share_story' ? 'Tap to see how' : 'Tap to share'));
                d.onclick = function () { shareChallenge(b[0]); };
                d.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shareChallenge(b[0]); } };
            }
            grid.append(d);
        });
        /* each group starts as one row of three, so the profile stays short */
        [].slice.call(grid.querySelectorAll('.bd-grp')).forEach(function (head) {
            var tiles = [], n = head.nextElementSibling;
            while (n && !n.classList.contains('bd-grp')) { if (n.classList.contains('bd')) tiles.push(n); n = n.nextElementSibling; }
            if (tiles.length <= 3) return;
            var key = head.textContent, more = el('button', 'bd-more'); more.type = 'button';
            function show() {
                tiles.slice(3).forEach(function (t) { t.style.display = bdOpen[key] ? '' : 'none'; });
                more.textContent = bdOpen[key] ? 'Show less' : 'Show all ' + tiles.length;
                more.setAttribute('aria-expanded', String(!!bdOpen[key]));
            }
            more.onclick = function () { bdOpen[key] = !bdOpen[key]; show(); if (!bdOpen[key]) head.scrollIntoView({ block: 'center' }); };
            tiles[tiles.length - 1].after(more); show();
        });
        sec.append(top, pbox, grid);
        /* everyone can see a customer's earned badges unless they turn this off */
        var sw = el('label', 'pb-sw'), tx = el('span'), inp = el('input'); inp.type = 'checkbox'; inp.className = 'pb-tg'; inp.setAttribute('role', 'switch');
        tx.append(el('span', '', 'Show my badges to other customers'), el('small', '', 'They appear next to your name in the community and on stories.'));
        sw.append(tx, inp, el('i')); sec.append(sw);
        api('prefs').then(function (r) { inp.checked = !(r && r.badgesPublic === false); });
        inp.onchange = function () { api('prefs', { badgesPublic: inp.checked }); };
        /* earned badges under the name on the profile card */
        var nm = document.getElementById('profFirstName'), row = document.getElementById('pfBadges');
        if (row) row.remove();
        if (nm && earned.length) {
            row = el('button', 'pf-bdgs'); row.id = 'pfBadges'; row.type = 'button'; row.setAttribute('aria-label', earned.length + ' badges collected. See my badges');
            BADGES.filter(function (b) { return earned.indexOf(b[0]) >= 0; }).forEach(function (b) { var c = el('span', 'ic', b[1]); c.style.background = b[4]; row.append(c); });
            row.append(el('span', 'n', earned.length + (earned.length === 1 ? ' badge ›' : ' badges ›')));
            row.onclick = function () { var to = sec; if (window.NWProfile) { NWProfile.tab('rewards'); to = document.getElementById('plTabs'); } to.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
            nm.after(row);
        }
    }

    /* =========================================================
       5. Skin diary (photos stay on this device, in IndexedDB)
       ========================================================= */
    var dbP = null;
    function db() {
        if (dbP) return dbP;
        dbP = new Promise(function (res, rej) {
            if (!window.indexedDB) return rej(new Error('no db'));
            var r = indexedDB.open('newria-diary', 1);
            r.onupgradeneeded = function () { r.result.createObjectStore('photos', { keyPath: 'id' }); };
            r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
        });
        return dbP;
    }
    function owner() { var u = me(); return u ? String(u.id || u.email || '') : 'guest'; }
    async function diaryAll() {
        try {
            var d = await db();
            return await new Promise(function (res) {
                var out = [], q = d.transaction('photos').objectStore('photos').openCursor();
                q.onsuccess = function () { var c = q.result; if (c) { if (c.value.owner === owner()) out.push(c.value); c.continue(); } else res(out.sort(function (a, b) { return a.at - b.at; })); };
                q.onerror = function () { res([]); };
            });
        } catch (e) { return []; }
    }
    async function diaryPut(v) { var d = await db(); return new Promise(function (res, rej) { var t = d.transaction('photos', 'readwrite'); t.objectStore('photos').put(v); t.oncomplete = res; t.onerror = function () { rej(t.error); }; }); }
    async function diaryDel(id) { var d = await db(); return new Promise(function (res) { var t = d.transaction('photos', 'readwrite'); t.objectStore('photos').delete(id); t.oncomplete = res; t.onerror = res; }); }
    var EVERY = 14;
    function daysLeft(list) { if (!list.length) return 0; return Math.ceil((list[list.length - 1].at + EVERY * 864e5 - Date.now()) / 864e5); }
    function fmt(t) { return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }
    async function boughtNames() {
        try { if (!me()) return []; var r = await api('orders', { action: 'mine' }), o = r.ok ? r.orders : []; var s = {}; (o || []).forEach(function (x) { (x.items || []).forEach(function (i) { s[(i.brand ? i.brand + ' ' : '') + String(i.name || '').split(' · ')[0]] = 1; }); }); return Object.keys(s).slice(0, 12); } catch (e) { return []; }
    }
    async function diary() {
        var p = open('Skin diary', 'A private photo every 2 weeks to see your progress. Photos stay on this device only.'), b = body();
        var list = await diaryAll();
        if (list.length >= 2) {
            var c = el('div', 'x-card'), pair = el('div', 'x-pair');
            [[list[0], 'First · ' + fmt(list[0].at)], [list[list.length - 1], 'Latest · ' + fmt(list[list.length - 1].at) + ' ✨']].forEach(function (x, i) {
                var f = el('figure'), im = el('img'); im.src = x[0].img; im.alt = x[1];
                var cap = el('figcaption'), pill = el('span', 'nwx-pill', x[1]); if (i) pill.style.background = '#ffb3c1'; cap.append(pill); f.append(im, cap); pair.append(f);
            });
            c.append(pair);
            var used = list[list.length - 1].products || [];
            if (used.length) { c.append(el('div', 'nwx-lbl', 'Products used')); var ch = el('div', 'x-chips'); used.forEach(function (n) { ch.append(el('span', 'nwx-pill', n)); }); c.append(ch); }
            b.append(c);
        }
        var left = daysLeft(list), r = el('div', 'x-card nwx-row');
        r.append(catPic(left > 0 ? 'happy' : 'excited', 60));
        var tx = el('div'); tx.style.flex = '1';
        tx.append(el('b', '', !list.length ? 'Start your diary today' : left > 0 ? 'Next check in in ' + left + ' day' + (left > 1 ? 's' : '') : 'Time for a check in! 📷'),
            el('br'), el('small', '', 'Same light and the same spot works best. I’ll remind you when it’s time.'));
        r.append(tx); b.append(r);
        var err = el('p', 'x-err'), go = el('div', 'nwx-btns'); go.style.justifyContent = 'center';
        go.append(btn('Take today’s photo', function () { picker('user', add); }), btn('Choose from gallery', function () { picker('', add); }, 'alt'));
        b.append(go, err);
        if (list.length) {
            b.append(el('div', 'nwx-lbl', 'All photos (' + list.length + ')'));
            var g = el('div', 'x-grid');
            list.slice().reverse().forEach(function (x) {
                var f = el('figure'), im = el('img'); im.src = x.img; im.alt = 'Diary photo ' + fmt(x.at); im.loading = 'lazy';
                var cap = el('figcaption'); cap.append(el('span', '', fmt(x.at)));
                var del = el('button', '', 'Delete'); del.type = 'button';
                del.onclick = async function () { if (!del.dataset.sure) { del.dataset.sure = 1; del.textContent = 'Sure?'; return; } await diaryDel(x.id); diary(); renderDiaryCard(); };
                cap.append(del); f.append(im, cap); g.append(f);
            });
            b.append(g);
        }
        if (list.length) {
            var keep = el('div', 'nwx-btns'); keep.style.justifyContent = 'center';
            keep.append(btn('Save a copy to my phone', function () { saveCopies(list); }, 'alt')); b.append(keep);
        }
        b.append(el('p', 'x-note', '🔒 Photos are never uploaded. They stay in this browser only and iPhones can clear them if you don’t visit Newria for 7 days. Tap “Save a copy” to keep them in your Photos.'));
        async function add(file) {
            err.textContent = '';
            var img; try { img = await shrink(file, 900, 0.8); } catch (e) { err.textContent = 'That photo could not be opened. Please try another one.'; return; }
            var names = await boughtNames(), picked = {};
            var p2 = open('Skin diary', 'Which products are you using now? (optional)'), b2 = body();
            var shot = el('img', 'x-shot'); shot.src = img; shot.alt = 'Today’s photo'; b2.append(shot);
            if (names.length) {
                b2.append(el('div', 'nwx-lbl', 'From your orders'));
                var ch = el('div', 'x-chips');
                names.forEach(function (n) { var c = btn(n, function () { picked[n] = !picked[n]; c.style.background = picked[n] ? '#ffb3c1' : ''; }, 'alt'); c.style.padding = '6px 12px'; c.style.fontSize = '12px'; ch.append(c); });
                b2.append(ch);
            }
            var note = el('textarea'); note.rows = 2; note.maxLength = 200; note.placeholder = 'A note for yourself (optional)'; note.style.marginTop = '12px'; b2.append(note);
            var e2 = el('p', 'x-err'), row = el('div', 'nwx-btns');
            row.append(btn('Save to my diary', async function () {
                try {
                    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}   /* ask the browser to keep the diary */
                    await diaryPut({ id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), owner: owner(), at: Date.now(), img: img, note: note.value.trim().slice(0, 200), products: Object.keys(picked).filter(function (k) { return picked[k]; }) });
                    if (C()) C().mood('excited', 4000);
                    diary(); renderDiaryCard(); setTimeout(checkBadges, 800);
                } catch (e) { e2.textContent = 'Your phone did not let us save the photo. Check that there is free space and try again.'; }
            }), btn('Cancel', diary, 'alt'));
            b2.append(row, e2);
        }
    }
    async function saveCopies(list) {
        var files = [];
        for (var i = 0; i < list.length; i++) {
            try { var blob = await (await fetch(list[i].img)).blob(); files.push(new File([blob], 'newria-skin-diary-' + new Date(list[i].at).toISOString().slice(0, 10) + '-' + (i + 1) + '.jpg', { type: 'image/jpeg' })); } catch (e) {}
        }
        if (!files.length) return;
        if (navigator.canShare && navigator.canShare({ files: files })) { try { await navigator.share({ files: files, title: 'My Newria skin diary' }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
        files.forEach(function (f, i) { setTimeout(function () { var a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }, i * 400); });
    }
    async function renderDiaryCard() {
        var page = document.getElementById('account-profile'); if (!page) return;
        var sec = document.getElementById('nwDiaryCard'), u = me();
        if (!u) { if (sec) sec.remove(); return; }
        if (!sec) { sec = el('div', 'pf-card nwx-card'); sec.id = 'nwDiaryCard'; var after = document.getElementById('nwBadges') || document.getElementById('nwPoints'); page.insertBefore(sec, after ? after.nextSibling : (document.getElementById('nwMyOrders') || page.querySelector('.pf-continue'))); }
        var list = await diaryAll(), left = daysLeft(list);
        sec.textContent = '';
        var top = el('div', 'nwx-row'); top.style.justifyContent = 'space-between';
        var t = el('div'); t.append(el('h3', '', 'Skin diary'), el('p', 'nwx-sub', !list.length ? 'Track your skin’s progress privately.' : left > 0 ? list.length + ' photo' + (list.length > 1 ? 's' : '') + ' · next check in in ' + left + ' day' + (left > 1 ? 's' : '') : 'Time for a check in! 📷'));
        top.append(t, catPic(list.length ? 'happy' : 'curious', 56)); sec.append(top);
        if (list.length) { var th = el('div', 'dc-thumbs'); list.slice(-4).forEach(function (x) { var im = el('img'); im.src = x.img; im.alt = 'Diary photo ' + fmt(x.at); th.append(im); }); sec.append(th); }
        var b = el('div', 'nwx-btns'); b.append(btn(list.length ? 'Open my diary' : 'Start my diary', diary)); sec.append(b);
    }
    async function diaryReminder() {
        if (!me()) return;
        var list = await diaryAll(); if (!list.length || daysLeft(list) > 0) return;
        var k = 'nw_diary_nudge', today = new Date().toDateString(); if (store(k) === today) return;
        setTimeout(function () { if (C() && C().say('Psst… it’s time for your skin diary photo 📷\nOpen your profile to add it.', 'wink', 7000)) store(k, today); }, 20000);
    }

    /* =========================================================
       4. Shelf scan
       ========================================================= */
    function shelf() {
        open('Shelf scan', 'Take one photo of the skincare you already use. Newria AI checks your routine.');
        var b = body(), img = '';
        var c = el('div', 'x-card'), shot = el('img', 'x-shot'); shot.alt = 'Your products'; shot.hidden = true;
        var hint = el('div', 'nwx-row'); hint.append(catPic('curious', 56), el('div', 'nwx-bubble', 'Line your products up so I can read the labels. Up to 10 is perfect!'));
        c.append(hint, guide(['Line up the products you use (up to 10), labels facing the camera.', 'Take one clear photo in good light or choose one from your gallery.', 'Add anything I should know (optional), then tap “Check my shelf”.']), shot);
        var pick = photoTiles('environment', got);
        var note = el('textarea'); note.rows = 2; note.maxLength = 300; note.placeholder = 'Anything I should know? (optional)'; note.style.marginTop = '12px';
        var err = el('p', 'x-err'), go = btn('Check my shelf', run); go.disabled = true; go.style.width = '100%'; go.style.marginTop = '12px';
        c.append(pick, note, go, err); b.append(c);
        var out = el('div'); b.append(out); backToScanner(go);
        async function got(file) { err.textContent = ''; try { img = await shrink(file, 1280, 0.82); shot.src = img; shot.hidden = false; go.disabled = false; } catch (e) { err.textContent = 'That photo could not be opened. Please try another one.'; } }
        async function run() {
            if (!img) return; go.disabled = true; err.textContent = '';
            waiting(out, 'Reading your labels… one moment 🔍');
            var r = await askAI({ mode: 'shelf', image: img, text: note.value.trim(), shop: shop(note.value + ' routine') });
            go.disabled = false;
            if (r.error) { out.textContent = ''; err.textContent = r.error; return; }
            out.textContent = '';
            var talk = el('div', 'nwx-row'); talk.style.margin = '4px 0 12px';
            talk.append(catPic(r.clashes && r.clashes.length ? 'curious' : 'happy', 60), el('div', 'nwx-bubble', r.message || 'I checked your shelf. Here is what I found 👇'));
            out.append(talk);
            if (r.found && r.found.length) { var fc = el('div', 'x-card'); fc.append(el('b', '', r.found.length + ' product' + (r.found.length > 1 ? 's' : '') + ' found')); var ch = el('div', 'x-chips'); ch.style.marginTop = '8px'; r.found.forEach(function (f) { ch.append(el('span', 'nwx-pill', (f.brand ? f.brand + ' ' : '') + f.name)); }); fc.append(ch); out.append(fc); }
            (r.clashes || []).forEach(function (x) { out.append(card('⚠️', 'Clash: ' + x.title, x.detail)); });
            (r.missing || []).forEach(function (x) {
                var c2 = card('➕', 'Missing: ' + x.step, x.detail);
                if (x.shop_type && document.getElementById('products-type-' + x.shop_type)) { var bb = el('div', 'nwx-btns'); bb.append(btn('See ' + (x.shop_type === 'cleansing-oil' ? 'cleansing oils' : x.shop_type + 's'), function () { goPage('products-type-' + x.shop_type); })); c2.append(bb); }
                out.append(c2);
            });
            (r.good || []).forEach(function (x) { out.append(card('✅', 'Good match: ' + x.title, x.detail)); });
            var cat = catalog(), sug = (r.suggestions || []).map(function (i) { return cat.find(function (p) { return p.i === i; }); }).filter(Boolean);
            if (sug.length) { out.append(el('div', 'nwx-lbl', 'Picked for your routine')); sug.forEach(function (p) { out.append(productCard(p)); }); }
            if (C()) C().mood('happy', 4000);
        }
    }

    /* =========================================================
       6. Find a similar product
       ========================================================= */
    function dupe() {
        open('Find a similar product', 'Love a product? Newria AI finds the closest match we sell.');
        var b = body(), bar = el('div', 'x-search'), inp = el('input'); inp.type = 'text'; inp.maxLength = 120; inp.placeholder = 'Brand and product name';
        inp.setAttribute('aria-label', 'Product you love');
        var go = btn('Find', run); bar.append(inp, go); b.append(bar);
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); run(); } });
        b.insertBefore(guide(['Type the brand and name of a product you love.', 'Tap “Find”.', 'See the closest matches we sell and how similar they are.']), bar); bar.style.marginTop = '12px';
        var err = el('p', 'x-err'), out = el('div'); b.append(err, out); backToScanner(bar);
        setTimeout(function () { inp.focus(); }, 60);
        async function run() {
            var q = inp.value.trim(); if (q.length < 3) { err.textContent = 'Type the brand and product name first.'; return; }
            err.textContent = ''; go.disabled = true; waiting(out, 'Comparing ingredients and textures… 🔍');
            var r = await askAI({ mode: 'dupe', text: q, shop: shop(q) });
            go.disabled = false;
            if (r.error) { out.textContent = ''; err.textContent = r.error; return; }
            out.textContent = '';
            var cat = catalog(), list = (r.matches || []).map(function (m) { var p = cat.find(function (x) { return x.i === m.id; }); return p ? { p: p, m: m } : null; }).filter(Boolean);
            var talk = el('div', 'nwx-row'); talk.style.margin = '12px 0';
            talk.append(catPic(list.length ? 'laugh' : 'sad', 60), el('div', 'nwx-bubble', list.length ? (r.message || 'Ooh, I found a close match! 🎉') : (r.message || 'I could not find a close match in our shop this time. 🥺')));
            out.append(talk);
            if (r.original && r.original.name) out.append(el('div', 'nwx-lbl', 'The one you love: ' + (r.original.brand ? r.original.brand + ' ' : '') + r.original.name));
            list.forEach(function (x, i) {
                var ex = el('div'), bar2 = el('div', 'x-bar'), f = el('i'); f.style.width = x.m.similarity + '%'; bar2.append(f);
                var hd = el('div'); hd.style.marginTop = '10px'; hd.append(el('b', '', (x.m.similarity >= 100 ? 'We sell this one!' : x.m.similarity + '% similar') + (i === 0 && x.m.similarity < 100 ? ' · closest match' : '')));
                ex.append(hd, bar2, el('small', '', x.m.why));
                out.append(productCard(x.p, ex));
            });
            if (list.length && C()) C().mood('excited', 4000);
            if (list.length) out.append(el('p', 'x-note', 'Matches are based on purpose, key ingredients and texture. Always check the ingredient list if you have allergies.'));
        }
    }

    /* ---------- doors into Shelf scan and Find a similar product ---------- */
    window.NewriaIdeas = { shelf: shelf, dupe: dupe, diary: diary };

    /* ---------- start ---------- */
    function profileRefresh() { renderBadges(); renderDiaryCard(); }
    var prof = document.getElementById('account-profile');
    if (prof && window.MutationObserver) new MutationObserver(function () { if (prof.classList.contains('active')) setTimeout(profileRefresh, 50); }).observe(prof, { attributes: true, attributeFilter: ['class'] });
    var started = false;
    function start() {
        if (started) return; started = true;
        renderTip();
        setTimeout(function () { checkBadges(); diaryReminder(); }, 4000);
        var who = me(); setInterval(function () { if (me() !== who) { who = me(); renderTip(); } }, 1500);   /* logging in can change the district */
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
