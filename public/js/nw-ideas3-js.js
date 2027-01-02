
/* Newria extras, part 3:
   4. Newria AI sticker pack (pictures made on the customer's own device, saved to the phone)
   9. First week guide (after a delivery, day by day help for a new product)
   10. Cat delivery tracker (shown inside My orders and Track order; the position is an estimate from the order status)
   11. Skincare calendar (exfoliation and mask days; plan kept with the account, server: prefs.js "plan") */
(function () {
    function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
    function btn(t, f, c) { var b = el('button', 'nwx-btn' + (c ? ' ' + c : ''), t); b.type = 'button'; b.onclick = f; return b; }
    function api(path, body) { return typeof acctApi === 'function' ? acctApi(path, body) : Promise.resolve({ ok: false }); }
    function me() { return typeof currentUser !== 'undefined' ? currentUser : null; }
    function C() { return window.NewriaCat || null; }
    function I2() { return window.NewriaIdeas2 || {}; }
    function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
    function catPic(mood, size) { var d = el('span', 'nwx-cat ' + (mood ? 'm-' + mood : '')); d.style.width = d.style.height = (size || 64) + 'px'; if (C()) d.innerHTML = C().svg; return d; }
    function sq(t) { return String(t || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, ''); }
    function catalog() { try { return C() ? C().catalog() : []; } catch (e) { return []; } }
    function findProduct(brand, name) { var k = sq(brand) + sq(String(name || '').split(' · ')[0]); return catalog().find(function (p) { return sq(p.brand) + sq(p.name) === k; }) || null; }
    function sleeping() { return !!window.__nwNap; }
    var DAY = 864e5;
    function dayStart(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
    var MAKEUP = /lip|tint|lipstick|gloss|liner|mascara|brow|palette|blush|cushion|foundation|powder|concealer|cheek|shadow|primer|setting spray|brush|puff/i;
    function profileCard(id, after) {
        var page = document.getElementById('account-profile'); if (!page) return null;
        var sec = document.getElementById(id);
        if (!sec) {
            sec = el('div', 'pf-card nwx-card'); sec.id = id; var a = null;
            after.some(function (x) { a = document.getElementById(x); return !!a; });
            page.insertBefore(sec, a ? a.nextSibling : (document.getElementById('nwMyOrders') || page.querySelector('.pf-continue') || null));
        }
        sec.textContent = ''; return sec;
    }
    function head(sec, title, sub) { sec.append(el('h3', '', title)); if (sub) sec.append(el('p', 'nwx-sub', sub)); }
    function talk(cls, mood, text, size) { var r = el('div', cls); r.append(catPic(mood, size || 56), el('div', 'nwx-bubble', text)); return r; }
    /* The Newria logo, drawn from the home page logo itself (same letters, spacing and pink droplet), without the seasonal hat */
    function logoSize(height) {
        var logo = document.querySelector('header .logo'); if (!logo || !logo.getBoundingClientRect().width) return null;
        var box = logo.getBoundingClientRect(), maxH = 0, maxW = 0;
        [].slice.call(logo.children).forEach(function (n) { var c = n.className && n.className.baseVal !== undefined ? n.className.baseVal : n.className; if (/santa|hat/i.test(c)) return; var r = n.getBoundingClientRect(); maxH = Math.max(maxH, r.bottom - box.top); maxW = Math.max(maxW, r.right - box.left); });
        var k = height / Math.max(1, maxH); return { w: Math.ceil(maxW * k + height * 0.12), h: Math.ceil(height * 1.22) };
    }
    function logoCanvas(height, scale) {
        var s = logoSize(height), c = document.createElement('canvas'); if (!s || !I2().drawLogo) return null;
        scale = scale || 3; c.width = s.w * scale; c.height = s.h * scale; var x = c.getContext('2d'); x.scale(scale, scale);
        I2().drawLogo(x, 0, Math.round(height * 0.14), height, '#1d1d1f'); return c;
    }
    function miniLogo(big, size) {
        /* an exact copy of the home page logo (same font, letters, spacing and pink droplet), without the seasonal hat, scaled down */
        var w = el('div', 'nw-mlogo' + (big ? ' big' : '')), want = size || (big ? 40 : 19), src = document.querySelector('header .logo');
        if (!src) { var f = el('span', '', 'Newria'); f.style.cssText = 'font:italic 400 ' + want + 'px var(--font-serif)'; w.append(f); return w; }
        var c = src.cloneNode(true); c.querySelectorAll('.ny-hat').forEach(function (n) { n.remove(); });
        c.removeAttribute('role'); c.removeAttribute('aria-label'); c.setAttribute('aria-hidden', 'true'); c.removeAttribute('id');
        var cs = getComputedStyle(src);
        ['fontFamily', 'fontSize', 'fontStyle', 'fontWeight', 'color', 'letterSpacing', 'lineHeight'].forEach(function (k) { c.style[k] = cs[k]; });
        c.style.position = 'absolute'; c.style.left = '0'; c.style.top = '0'; c.style.transformOrigin = '0 0'; c.style.margin = '0'; c.style.whiteSpace = 'nowrap';
        var holder = el('span'); holder.style.cssText = 'position:relative;display:block;flex:0 0 auto'; holder.append(c); w.append(holder);
        function fit() {
            var r = src.getBoundingClientRect(), H = r.height || 40, W = r.width || 120, k = want / H;
            c.style.width = W + 'px'; c.style.height = H + 'px'; c.style.transform = 'scale(' + k + ')';
            holder.style.width = Math.ceil(W * k) + 'px'; holder.style.height = Math.ceil(H * k) + 'px';
        }
        fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
        return w;
    }
    async function myOrders() { if (!me()) return []; var r = await api('orders', { action: 'mine' }); return r.ok && Array.isArray(r.orders) ? r.orders : []; }
    function myProducts(orders) {
        var seen = {}, out = [];
        function add(brand, name, img) {
            var base = String(name || '').split(' · ')[0], k = sq(brand) + sq(base); if (!base || seen[k] || MAKEUP.test(base)) return; seen[k] = 1;
            var p = findProduct(brand, base); out.push({ brand: brand || (p && p.brand) || '', name: base, img: (p && p.img) || img || '' });
        }
        (orders || []).filter(function (o) { return o.status !== 'cancelled'; }).sort(function (a, b) { return b.at - a.at; }).forEach(function (o) { (o.items || []).forEach(function (i) { add(i.brand, i.name, i.img); }); });
        try { cart.forEach(function (i) { add(i.brand, i.name, i.img); }); } catch (e) {}
        return out;
    }

    /* ---------- shared pop-up (same look as the other Newria pop-ups) ---------- */
    var wrap, panel, lastFocus;
    function open(title, sub) {
        lastFocus = document.activeElement;
        wrap = document.getElementById('nwx');
        if (!wrap) {
            wrap = el('div'); wrap.id = 'nwx'; wrap.hidden = true; var p0 = el('div', 'x-panel'); p0.setAttribute('role', 'dialog'); p0.setAttribute('aria-modal', 'true');
            wrap.append(p0); document.body.append(wrap);
        }
        if (!wrap.dataset.p3) {
            wrap.dataset.p3 = '1';
            wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && wrap && !wrap.hidden) close(); });
        }
        panel = wrap.querySelector('.x-panel'); panel.textContent = '';
        var h = el('div', 'x-head'), t = el('div'); t.append(el('h2', '', title)); if (sub) t.append(el('p', '', sub));
        var x = el('button', 'x-close', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = close;
        h.append(t, x); panel.append(h); panel.setAttribute('aria-label', title);
        wrap.hidden = false; document.documentElement.style.overflow = 'hidden'; setTimeout(function () { x.focus(); }, 30);
        var b = el('div'); panel.append(b); return b;
    }
    function close() { if (!wrap || wrap.hidden) return; wrap.hidden = true; document.documentElement.style.overflow = ''; try { lastFocus && lastFocus.focus(); } catch (e) {} }

    /* =========================================================
       4. Newria AI sticker pack
       ========================================================= */
    /* Sticker sets: each customer gets one set of 6. New visitors get the next set in turn (server: stickers.js), so different customers get different stickers. */
    var SETS = [
        [['love', 'Thank you 💕', '#ffe9f1'], ['excited', 'Glow time ✨', '#fff2dc'], ['scared', 'Sunscreen?!', '#fff8d6'], ['sleep', 'Mask night 🫧', '#e8f0ff'], ['laugh', 'Purrfect!', '#e6f7ea'], ['wink', 'Order placed 🛍️', '#f1e9ff']],
        [['teary', 'Breakout 🥺', '#fde3e3'], ['kiss', 'Muah 😘', '#ffe3d6'], ['hiss', 'Huss huss huss', '#e0f4f7'], ['angry', 'Not again 😤', '#ffe0e6'], ['purr', 'Self care 🧖‍♀️', '#f3ecff'], ['yawn', 'Good night 🌙', '#e6ecff']]
    ];
    var STICKERS = SETS[0], setNo = null;
    function deviceId() { var d = store('nw_dev'); if (!d) { d = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); store('nw_dev', d); } return d; }
    async function mySet() {
        var r = null; try { r = await api('stickers', { device: deviceId() }); } catch (e) {}
        var n = r && r.ok && Number.isInteger(r.set) ? r.set : store('nw_stk_set');
        if (!Number.isInteger(n)) n = Math.floor(Math.random() * SETS.length);
        n = ((n % SETS.length) + SETS.length) % SETS.length; store('nw_stk_set', n); setNo = n; STICKERS = SETS[n]; return n;
    }
    function stickerTile(s, onClick) {
        var b = el('button', 'nw-stk'); b.type = 'button'; b.style.background = s[2]; b.setAttribute('aria-label', 'Sticker: ' + s[1]);
        var cap = el('span', 'cap', s[1]); if (s[1].replace(/[^\x20-\x7e]/g, '').trim().length > 13) cap.style.fontSize = '10px';
        var cw = el('span', 'stk-catw'), tl = el('span', 'stk-tail'); tl.append(miniLogo(false, 9)); cw.append(catPic(s[0], 86), tl);
        b.append(miniLogo(), cw, cap); if (onClick) b.onclick = onClick; return b;
    }
    function loadImg(src) { return new Promise(function (res) { var i = new Image(); i.onload = function () { res(i); }; i.onerror = function () { res(null); }; i.src = src; }); }
    async function stickerCanvas(s, ltd) {
        var W = 512, c = document.createElement('canvas'); c.width = c.height = W; var x = c.getContext('2d');
        x.fillStyle = s[2]; x.beginPath(); if (x.roundRect) x.roundRect(8, 8, W - 16, W - 16, 96); else x.rect(8, 8, W - 16, W - 16); x.fill();
        /* thin gold frame */
        var gd = x.createLinearGradient(0, 0, W, W); gd.addColorStop(0, '#b88a2e'); gd.addColorStop(.3, '#f3d98b'); gd.addColorStop(.55, '#c99a3a'); gd.addColorStop(.8, '#f6e2a4'); gd.addColorStop(1, '#b07f25');
        x.strokeStyle = gd; x.lineWidth = 4; x.beginPath(); if (x.roundRect) x.roundRect(24, 24, W - 48, W - 48, 80); else x.rect(24, 24, W - 48, W - 48); x.stroke();
        try { await document.fonts.load('italic 400 60px "Playfair Display"'); } catch (e) {}
        var lg = logoCanvas(62, 2);
        if (lg) { x.save(); x.globalAlpha = .85; x.drawImage(lg, (W - lg.width / 2) / 2, 30, lg.width / 2, lg.height / 2); x.restore(); }
        var svg = I2().catSvg ? I2().catSvg(s[0]) : '', ci = svg ? await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)) : null;
        if (ci) x.drawImage(ci, 106, 118, 300, 300);
        /* Newria logo on the cat's tail */
        var tl = logoCanvas(30, 2);
        if (tl) { x.save(); x.translate(304, 356); x.rotate(-0.12); x.globalAlpha = .82; x.drawImage(tl, -tl.width / 4, -tl.height / 4, tl.width / 2, tl.height / 2); x.restore(); }
        if (ltd) { x.save(); x.translate(W - 92, 92); x.rotate(Math.PI / 4); x.fillStyle = '#d7322f'; x.fillRect(-90, -17, 180, 34); x.fillStyle = '#fff'; x.font = '700 19px Inter, -apple-system, "Segoe UI", sans-serif'; x.textAlign = 'center'; x.fillText('LIMITED', 0, 7); x.restore(); }
        x.fillStyle = '#1d1d1f'; var fs = 44; do { x.font = '700 ' + fs + 'px Inter, -apple-system, "Segoe UI", sans-serif'; fs -= 2; } while (fs > 24 && x.measureText(s[1]).width > W - 150); x.textAlign = 'center'; x.fillText(s[1], W / 2, 462);
        return c;
    }
    function toBlob(c) { return new Promise(function (res) { c.toBlob(res, 'image/png'); }); }
    function download(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
    function fileName(s, i) { return 'newria-sticker-' + (i + 1) + '-' + sq(s[1]).slice(0, 14) + '.png'; }
    async function saveStickers(list, msg) {
        msg.textContent = 'Making your stickers…';
        try {
            var files = [];
            for (var i = 0; i < list.length; i++) { var bl = await toBlob(await stickerCanvas(list[i][0])); files.push(new File([bl], fileName(list[i][0], list[i][1]), { type: 'image/png' })); }
            if (navigator.canShare && navigator.canShare({ files: files })) {
                try { await navigator.share({ files: files, title: 'Newria AI stickers' }); msg.textContent = ''; return; } catch (e) { if (e && e.name === 'AbortError') { msg.textContent = ''; return; } }
            }
            for (var k = 0; k < files.length; k++) { download(files[k], files[k].name); await new Promise(function (r) { setTimeout(r, 350); }); }
            msg.textContent = files.length > 1 ? 'Saved ' + files.length + ' stickers 💕' : 'Sticker saved 💕';
        } catch (e) { msg.textContent = 'The stickers could not be saved on this device. Please try again.'; }
    }
    async function shareStickers(list, msg) {
        msg.textContent = 'Making your stickers…';
        try {
            var files = [];
            for (var i = 0; i < list.length; i++) { var bl = await toBlob(await stickerCanvas(list[i][0])); files.push(new File([bl], fileName(list[i][0], list[i][1]), { type: 'image/png' })); }
            if (navigator.canShare && navigator.canShare({ files: files })) {
                try { await navigator.share({ files: files, title: 'Newria AI stickers' }); msg.textContent = ''; return; } catch (e) { if (e && e.name === 'AbortError') { msg.textContent = ''; return; } }
            }
            for (var k = 0; k < files.length; k++) { download(files[k], files[k].name); await new Promise(function (r) { setTimeout(r, 350); }); }
            msg.textContent = 'Saved! Now add them from your photos on WhatsApp, Instagram, TikTok or any other app 💕';
        } catch (e) { msg.textContent = 'The stickers could not be shared on this device. Please try again.'; }
    }
    function socialHelp(only) {
        var b = open('Use on social media', 'Share your Newria stickers on WhatsApp, Instagram, TikTok and Facebook & more apps.');
        [['ig', '📸 Instagram Story', 'Open your story, tap the sticker button, choose the photo sticker and pick your Newria sticker.'],
         ['tt', '🎵 TikTok', 'Add the sticker as a photo in your story or video.'],
         ['fb', '📘 Facebook and Messenger', 'Send a sticker as a photo in any chat or add it to your Facebook story.'],
         ['more', '📲 Snapchat and other apps', 'Add the sticker as a photo in your story or chat.']].filter(function (x) { return !only || typeof only !== 'string' || x[0] === only || (only === 'more' && x[0] === 'fb'); }).map(function (x) { return x.slice(1); }).forEach(function (x) {
            var c = el('div', 'x-card'); c.append(el('b', '', x[0]), el('br'), el('small', '', x[1])); b.append(c);
        });
        var msg = el('p', 'nw-stk-note'), r = el('div', 'nwx-btns'); r.style.justifyContent = 'center';
        var all = function () { return STICKERS.map(function (s, i) { return [s, i]; }); }, app = { ig: 'Instagram', tt: 'TikTok' }[only];
        if (app) r.append(btn('⬇ Save my stickers', function () { saveStickers(all(), msg); }), btn('Open ' + app, function () { appOpener({ files: async function () { return [new File([await toBlob(await stickerCanvas(STICKERS[0]))], fileName(STICKERS[0], 0), { type: 'image/png' })]; } }, msg)(app); }));
        else r.append(btn('Share my stickers', function () { shareStickers(all(), msg); }));
        r.append(btn('Back', stickerPack, 'alt'));
        b.append(r, msg);
    }
    function whatsappHelp() {
        var b = open('Add to WhatsApp', 'WhatsApp needs a sticker app to add a new pack.');
        var ol = el('ol', 'nw-steps3');
        ['Tap “Save stickers to my phone” and save the 6 pictures.', 'Install a free sticker maker app from the App Store or Google Play.', 'Make a new pack called Newria, add the saved pictures, then tap “Add to WhatsApp”.'].forEach(function (t) { ol.append(el('li', '', t)); });
        var c = el('div', 'x-card'); c.append(ol); b.append(c);
        var msg = el('p', 'nw-stk-note'), r = el('div', 'nwx-btns'); r.style.justifyContent = 'center';
        r.append(btn('⬇ Save stickers to my phone', function () { saveStickers(STICKERS.map(function (s, i) { return [s, i]; }), msg); }), btn('Back', stickerPack, 'alt'));
        b.append(r, msg);
    }
    function oneSticker(i) {
        if (setNo === null) return mySet().then(function () { oneSticker(i); });
        var s = STICKERS[i], b = open(s[1], 'Save it and send it to your friends.'), im = el('img', 'x-stk-big'); im.alt = s[1]; b.append(im);
        stickerCanvas(s).then(function (c) { im.src = c.toDataURL('image/png'); });
        var msg = el('p', 'nw-stk-note'), r = el('div', 'nwx-btns'); r.style.justifyContent = 'center';
        r.append(btn('Share', function () { shareSheet({ title: s[1], files: async function () { var bl = await toBlob(await stickerCanvas(s)); return bl ? [new File([bl], fileName(s, i), { type: 'image/png' })] : null; } }); }), btn('⬇ Save this sticker', function () { saveStickers([[s, i]], msg); }, 'alt'), btn('All stickers', stickerPack, 'alt'));
        b.append(r, msg);
    }
    function packBody(where, tap) {
        var top = el('div', 'nwx-row'); top.style.justifyContent = 'space-between'; top.style.alignItems = 'flex-start';
        var t = el('div'); t.append(miniLogo(true), el('b', '', 'Newria AI stickers · Set ' + ((setNo || 0) + 1)), el('br'), el('small', '', '6 stickers · free'));
        var pill = el('span', 'nw-pill', 'New'); pill.style.background = '#e6f7ea'; pill.style.color = '#1e7a3c'; pill.style.marginTop = '14px';
        top.append(t, pill); where.append(top);
        var g = el('div', 'nw-stk-grid'); STICKERS.forEach(function (s, i) { g.append(stickerTile(s, tap ? function () { oneSticker(i); } : null)); }); where.append(g);
    }
    async function stickerPack() {
        if (setNo === null) await mySet();
        var b = open('Newria AI sticker pack', 'Free Newria AI stickers for WhatsApp, Instagram, TikTok and Facebook & more apps. Every sticker sent spreads the word.');
        var c = el('div', 'x-card'); packBody(c, true); b.append(c);
        var msg = el('p', 'nw-stk-note'), r = el('div', 'nwx-btns'); r.style.flexDirection = 'column';
        var wa = btn('💬 Add to WhatsApp', whatsappHelp); wa.style.background = '#25d366';
        var ig = btn('📸 Instagram', function () { socialHelp('ig'); }); ig.style.background = 'linear-gradient(90deg,#f58529,#dd2a7b,#8134af)';
        var tt = btn('🎵 TikTok', function () { socialHelp('tt'); }); tt.style.background = '#111';
        var mo = btn('📘 Facebook & more apps', function () { socialHelp('more'); }); mo.style.background = '#1877f2';
        r.append(wa, ig, tt, mo, btn('⬇ Save stickers to my phone', function () { saveStickers(STICKERS.map(function (s, i) { return [s, i]; }), msg); }, 'alt'));
        limitedBlock(b);
        b.append(r, msg, el('p', 'nw-stk-note', 'New packs for Avurudu, Vesak and Christmas 🎉'));
    }
    function renderStickers() {
        if (!me()) { var o = document.getElementById('nwStickers'); if (o) o.remove(); return; }
        var sec = profileCard('nwStickers', ['nwShare', 'nwDiaryCard', 'nwBadges', 'nwPoints']); if (!sec) return;
        head(sec, 'Newria AI sticker pack', 'Free Newria AI stickers for WhatsApp, Instagram, TikTok and Facebook & more apps. Every sticker sent spreads the word.');
        var g = el('div', 'nw-stk-grid'); sec.append(g);
        var r = el('div', 'nwx-btns'); r.append(btn('See my 6 stickers', stickerPack)); sec.append(r);
        (setNo === null ? mySet() : Promise.resolve()).then(function () { STICKERS.slice(0, 3).forEach(function (s, i) { g.append(stickerTile(s, function () { oneSticker(i); })); }); });
    }

    /* Free stickers for guests: offered once, from their second visit on. The first visit only has the 10% off tab (js/nw-welcome.js counts the visits) */
    async function guestOffer() {
        if ((window.nwVisitNo || 1) < 2 || me() || store('nw_stk_offered') || document.getElementById('nwStkOffer')) return;
        if ((wrap && !wrap.hidden) || [].some.call(document.querySelectorAll('#nwScan,#nwOrd'), function (n) { return n.offsetParent !== null; })) { setTimeout(guestOffer, 15000); return; }
        store('nw_stk_offered', Date.now());
        await mySet();
        var w = el('div'); w.id = 'nwStkOffer'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'Free Newria AI stickers');
        var x = el('button', 'so-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = function () { w.remove(); };
        var top = el('div', 'so-top'), t = el('div'); t.append(el('b', '', 'Free Newria AI stickers!'), el('small', '', '6 cute Newria AI stickers for WhatsApp, Instagram, TikTok and Facebook & more apps. Claim yours, no account needed 💕'));
        top.append(catPic('love', 56), t);
        var pics = el('div', 'so-pics'); STICKERS.slice(0, 4).forEach(function (s) { var sp = el('span'); sp.style.background = s[2]; sp.append(catPic(s[0], 54)); pics.append(sp); });
        var row = el('div', 'nwx-btns'), go = btn('Claim free stickers', function () { w.remove(); stickerPack(); }); go.style.flex = '1';
        row.append(go, btn('Not now', function () { w.remove(); }, 'alt'));
        w.append(el('span', 'so-gift', 'FREE 🎁'), x, top, pics, row); document.body.append(w);
    }

    /* =========================================================
       9. First week guide
       ========================================================= */
    function useText(n) {
        if (/sun|spf/i.test(n)) return 'Two finger lengths every morning as the last step, then reapply when you are out in the sun.';
        if (/cleansing oil|cleansing balm|\bbalm\b/i.test(n)) return 'Massage onto dry skin, add a little water to melt it, then rinse and follow with your foam cleanser.';
        if (/cleanser|foam|wash|gel cleanser/i.test(n)) return 'Massage onto damp skin for about 30 seconds, then rinse with lukewarm water.';
        if (/pad/i.test(n)) return 'Swipe one pad over clean skin, then follow with the rest of your routine.';
        if (/sleeping/i.test(n)) return 'Use it as the last step at night, a thin layer is enough.';
        if (/mask|pack/i.test(n)) return 'Use after toner and leave it on for 15 to 20 minutes, then pat in what is left.';
        if (/toner|essence|mist/i.test(n)) return 'Pat a little into clean skin with your hands right after cleansing.';
        if (/serum|ampoule/i.test(n)) return '2 to 3 drops after toner, then moisturiser.';
        if (/cream|moistur|gel|lotion|emulsion/i.test(n)) return 'A pea sized amount after your serum, morning and night.';
        return 'Use a small amount as the label says.';
    }
    var FW = [['Patch test', 'A little behind your ear or on your jaw tonight. No redness? You’re good to go.'],
        ['First use', ''],
        ['Make it a habit', 'Use it every day in your routine. Pat it in gently, don’t rub.'],
        ['Keep going', 'Skin likes a steady routine. Be patient with it 💧'],
        ['Don’t forget sunscreen', 'New skincare works best when your skin is protected every morning ☀️'],
        ['Listen to your skin', 'Stinging, itching or redness? Stop using it and message us, we’re happy to help.'],
        ['Check in', 'Take a skin diary photo to see your first week.']];
    async function firstWeek(orders) {
        var best = null;
        (orders || []).forEach(function (o) {
            if (o.status !== 'delivered') return;
            var at = 0; (o.history || []).forEach(function (h) { if (h.s === 'delivered') at = h.at; }); if (!at) return;
            var day = Math.floor((dayStart(Date.now()) - dayStart(at)) / DAY) + 1; if (day < 1 || day > 7) return;
            var item = (o.items || []).find(function (i) { return !MAKEUP.test(String(i.name || '')); }); if (!item) return;
            if (!best || at > best.at) best = { at: at, day: day, item: item };
        });
        return best;
    }
    function renderFirstWeek(fw) {
        var old = document.getElementById('nwFirstWeek');
        if (!me() || !fw) { if (old) old.remove(); return; }
        var sec = profileCard('nwFirstWeek', ['nwFinish', 'nwPoints', 'nwStaff']); if (!sec) return;
        var base = String(fw.item.name || '').split(' · ')[0], p = findProduct(fw.item.brand, base);
        head(sec, 'First week guide', 'After delivery, Newria AI shows how to start your new product, day by day.');
        var pr = el('div', 'fw-prod'), im = el('img'), isrc = (p && p.img) || fw.item.img || ''; im.alt = ''; im.loading = 'lazy'; if (isrc) im.src = isrc; else im.style.display = 'none';
        var t = el('div'); t.append(el('small', '', 'Delivered ' + new Date(fw.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })), el('br'), el('b', '', base), el('br'), el('small', '', 'Your first week · Day ' + fw.day + ' of 7'));
        pr.append(im, t); sec.append(pr);
        var list = el('div', 'fw-list');
        FW.forEach(function (d, i) {
            var n = i + 1, row = el('div', 'fw-day' + (n < fw.day ? ' done' : n === fw.day ? ' now' : '')), dot = el('span', 'fw-dot', n < fw.day ? '✓' : String(n));
            var box = el('div', 'fw-box'); box.append(el('small', '', n === fw.day ? 'Day ' + n + ' · Today' : 'Day ' + n), el('b', '', d[0]), el('span', '', d[1] || useText(base)));
            if (n === 7 && n === fw.day && window.NewriaIdeas && NewriaIdeas.diary) { var r = el('div', 'nwx-btns'); r.style.marginTop = '8px'; r.append(btn('Open my skin diary', function () { NewriaIdeas.diary(); })); box.append(r); }
            row.append(dot, box); list.append(row);
        });
        sec.append(list, talk('nwx-row', 'happy', fw.day >= 7 ? 'One week done! Give it a few weeks to see the full glow 💕' : 'You’re doing great! Give it a few weeks to see the full glow 💕', 56));
        sec.lastChild.style.marginTop = '12px';
    }
    async function firstWeekNudge(fw) {
        if (!fw) return; var k = 'nw_fw_nudge', today = new Date().toDateString(); if (store(k) === today) return;
        var base = String(fw.item.name || '').split(' · ')[0];
        setTimeout(function () { if (!sleeping() && C() && C().say('Day ' + fw.day + ' with your ' + base + ' ✨\nToday: ' + FW[fw.day - 1][0] + '. See your first week guide on your profile.', 'happy', 8000)) store(k, today); }, 20000);
    }

    /* =========================================================
       10. Cat delivery tracker (inside the order cards)
       ========================================================= */
    var LIVE = { placed: 0.06, confirmed: 0.18, packed: 0.32 };
    var BOXN = 0;
    function parcelSvg() {
        /* a plain white paper bag with the Newria logo (the same letters and pink drop as the logo at the top of the page), standing on the ground beside the paw.
           Each @ becomes this bag's own number, so several orders on one page never mix up their colours */
        return '<svg class="trk-box" viewBox="0 0 128 128" aria-hidden="true"><defs><linearGradient id="@bf" x1="0" x2="1" y2=".9"><stop offset="0" stop-color="#ffffff"/><stop offset="0.7" stop-color="#ffffff"/><stop offset="1" stop-color="#f6f3f4"/></linearGradient><linearGradient id="@bl" x1="0" x2="1"><stop offset="0" stop-color="#d9d1d5"/><stop offset="1" stop-color="#c9c0c5"/></linearGradient><linearGradient id="@br" x1="0" x2="1"><stop offset="0" stop-color="#e9e3e6"/><stop offset="1" stop-color="#dcd4d8"/></linearGradient><linearGradient id="@bi" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#cfc6ca"/><stop offset="1" stop-color="#a99fa4"/></linearGradient><linearGradient id="@bb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#8d8087" stop-opacity="0"/><stop offset="1" stop-color="#8d8087" stop-opacity="0.22"/></linearGradient><linearGradient id="@be" x1="0" x2="1"><stop offset="0" stop-color="#8d8087" stop-opacity="0.14"/><stop offset="0.07" stop-color="#8d8087" stop-opacity="0"/><stop offset="0.93" stop-color="#8d8087" stop-opacity="0"/><stop offset="1" stop-color="#8d8087" stop-opacity="0.12"/></linearGradient><linearGradient id="@bt" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#f3eef0"/></linearGradient><filter id="@bs" x="-30%" y="-200%" width="160%" height="500%"><feGaussianBlur stdDeviation="2.4"/></filter><filter id="@bh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1"/></filter></defs><path d="M14 119 L92 125 L124 114 L104 107 Z" fill="#3c1e3c" opacity=".34" filter="url(#@bs)"/><path d="M12 36 L34 29 L114 32 L92 39 Z" fill="url(#@bi)"/><path d="M34 29 L114 32 L112.5 34 L36 31.5 Z" fill="#ffffff"/><path d="M55 35 C53 -1 87 0 85 36.5" fill="none" stroke="#b96f83" stroke-width="4.2" stroke-linecap="round"/><path d="M55 35 C53 -1 87 0 85 36.5" fill="none" stroke="#d98ea0" stroke-width="3.3" stroke-linecap="round"/><path d="M55 35 C53 -1 87 0 85 36.5" fill="none" stroke="#eab3c0" stroke-width="1.9" stroke-dasharray="1 1.3" opacity=".5"/><path d="M20 37 L27 25 L36 32 L44 21 L54 31 L64 23 L72 33 L82 25 L90 36 L92 39 L12 36 Z" fill="#ffe3e9"/><path d="M27 25 L32 37 M44 21 L46 37.5 M64 23 L62 38.5 M82 25 L78 39" stroke="#f2bcc8" stroke-width=".8" fill="none"/><path d="M36 32 L40 37.3 L46 37.6 L44 21 Z M54 31 L56 38 L62 38.5 L64 23 Z" fill="#ffd0da" opacity=".7"/><path d="M92 39 L103 35.5 L101.5 88 L90 122 Z" fill="url(#@bl)"/><path d="M103 35.5 L114 32 L110 113 L101.5 88 Z" fill="url(#@br)"/><path d="M101.5 88 L110 113 L90 122 Z" fill="#d9d1d5"/><path d="M12 36 L92 39 L90 122 L16 119.5 Z" fill="url(#@bf)"/><g transform="matrix(.56 .02 0 .56 22.5 88)" fill="#1d1d1f" font-family="Playfair Display,serif" font-style="italic" font-weight="400" font-size="34"><text x="0">N</text><text x="26.2">e</text><text x="39.8" font-size="36">w</text><text x="63.5">r</text><text x="78.9">ı</text><text x="89.2">a</text><path d="M85.5 -32.4 C88 -29.4 90 -27.8 90 -24.9 A4.5 4.5 0 0 1 81 -24.9 C81 -27.8 83 -29.4 85.5 -32.4 Z" fill="#ffb3c1"/></g><path d="M35.5 45 C33.5 8 70 9 68 47" transform="translate(1.6 2.4)" fill="none" stroke="#5a3c4a" stroke-width="3" opacity=".13" filter="url(#@bh)"/><ellipse cx="35.5" cy="43" rx="3.3" ry="3.5" fill="#bfb4ba"/><ellipse cx="35.5" cy="43" rx="2.7" ry="2.9" fill="#f4eff1"/><ellipse cx="35.5" cy="43" rx="1.7" ry="1.9" fill="#8f838a"/><ellipse cx="68" cy="44.2" rx="3.3" ry="3.5" fill="#bfb4ba"/><ellipse cx="68" cy="44.2" rx="2.7" ry="2.9" fill="#f4eff1"/><ellipse cx="68" cy="44.2" rx="1.7" ry="1.9" fill="#8f838a"/><path d="M35.5 43 C33.5 4 70 5 68 44.7" fill="none" stroke="#d97f95" stroke-width="4.2" stroke-linecap="round"/><path d="M35.5 43 C33.5 4 70 5 68 44.7" fill="none" stroke="#f3a2b4" stroke-width="3.3" stroke-linecap="round"/><path d="M35.5 43 C33.5 4 70 5 68 44.7" fill="none" stroke="#ffd3dc" stroke-width="1.9" stroke-dasharray="1 1.3" opacity=".5"/></svg>'.replace(/@/g, 'nwbx' + (++BOXN));
    }
    function addWorkDays(t, n) { var d = new Date(t); while (n > 0) { d.setDate(d.getDate() + 1); var w = d.getDay(); if (w !== 0 && w !== 6) n--; } return d; }
    function bez(t) { var a = [20, 120], b = [120, 128], c = [180, 34], d = [300, 30], u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; }
    function trackCat(o) {
        if (!o || !(o.status in LIVE) && o.status !== 'shipped') return null;
        var s = o.shipping || {}, dist = String(s.district || s.city || '').trim(), colombo = /colombo/i.test(dist);
        var when = {}; (o.history || []).forEach(function (h) { when[h.s] = h.at; });
        var p = LIVE[o.status] || 0;
        if (o.status === 'shipped') { var hrs = (Date.now() - (when.shipped || o.at)) / 36e5; p = Math.min(0.9, 0.45 + 0.45 * Math.min(1, hrs / (colombo ? 48 : 96))); }
        var eta = addWorkDays(when.shipped || when.packed || when.confirmed || o.at, colombo ? 3 : 5);
        var w = el('div', 'nw-trk'), map = el('div', 'trk-map');
        map.innerHTML = '<svg class="route" viewBox="0 0 320 150" preserveAspectRatio="none" aria-hidden="true"><path d="M20 120 C 120 128, 180 34, 300 30" fill="none" stroke="#d9cfc2" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="M20 120 C 120 128, 180 34, 300 30" fill="none" stroke="#ffb3c1" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke" pathLength="100" stroke-dasharray="' + Math.round(p * 100) + ' 100"/></svg>';
        map.append(el('span', 'trk-lbl trk-a', 'Newria'), el('span', 'trk-lbl trk-b', '🏠 ' + (dist || 'Your home')));
        var pt = bez(p), cat = el('div', 'trk-cat'); cat.style.left = (pt[0] / 320 * 100) + '%'; cat.style.top = (pt[1] / 150 * 100) + '%';
        var mood = { placed: 'happy', confirmed: 'love', packed: 'wink', shipped: 'excited' }[o.status];
        cat.append(catPic(mood, 66)); cat.insertAdjacentHTML('beforeend', parcelSvg()); map.append(cat);
        map.setAttribute('role', 'img'); map.setAttribute('aria-label', o.status === 'shipped' ? 'Your parcel is on the way, about ' + Math.round(p * 100) + '% of the way' : 'Your parcel is being prepared');
        var row = el('div', 'trk-row');
        row.append(el('span', '', o.status === 'shipped' ? 'About ' + Math.round(p * 100) + '% of the way' : 'Getting your parcel ready'), el('b', '', 'Expected by ' + eta.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })));
        var line = { placed: 'Got your order! I’m getting everything ready 🐾', confirmed: 'Your order is confirmed! Packing starts soon 🎀', packed: 'Packed with love 🎀 Waiting for the courier to pick it up.',
            shipped: 'On my way' + (dist ? ' to ' + dist : '') + ' with your parcel 📦 Keep your phone nearby!' }[o.status];
        w.append(map, row, talk('trk-talk', mood === 'excited' ? 'wink' : mood, line, 52));
        return w;
    }
    window.NewriaTrackCat = trackCat;

    /* =========================================================
       11. Skincare calendar: exfoliation and mask days, plus the customer's own
           morning, night and makeup routines (all their products), with reminders
           only if the customer says yes
       ========================================================= */
    var DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], FULL = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    function wd(d) { return (d.getDay() + 6) % 7; }   /* Monday = 0 */
    function plan() {
        var p = store('nw_plan') || {};
        return { ex: Array.isArray(p.ex) ? p.ex : [1, 5], mask: Array.isArray(p.mask) ? p.mask : [3, 6],
            am: Array.isArray(p.am) ? p.am : null, pm: Array.isArray(p.pm) ? p.pm : null, mu: Array.isArray(p.mu) ? p.mu : null, remind: p.remind === true ? true : p.remind === false ? false : null };
    }
    function savePlan(p) { store('nw_plan', p); if (me()) api('prefs', { plan: p }); }
    function kind(i, p) { return p.ex.indexOf(i) >= 0 ? 'ex' : p.mask.indexOf(i) >= 0 ? 'mask' : 'routine'; }
    var KIND = { routine: ['🧴', 'Night routine'], ex: ['✨', 'Exfoliation night'], mask: ['🫧', 'Mask night'] };
    var RX_EX = /aha|bha|pha|peel|exfol|pad|acid/i, RX_MASK = /mask|pack/i;
    /* every product the customer has ordered or has in the bag, skincare and makeup */
    function allProducts(orders) {
        var seen = {}, out = [];
        function add(brand, name, img) {
            var base = String(name || '').split(' · ')[0], k = sq(brand) + sq(base); if (!base || seen[k]) return; seen[k] = 1;
            var p = findProduct(brand, base); out.push({ b: brand || (p && p.brand) || '', n: base, img: (p && p.img) || img || '', mk: MAKEUP.test(base) });
        }
        (orders || []).filter(function (o) { return o.status !== 'cancelled'; }).sort(function (a, b) { return b.at - a.at; }).forEach(function (o) { (o.items || []).forEach(function (i) { add(i.brand, i.name, i.img); }); });
        try { cart.forEach(function (i) { add(i.brand, i.name, i.img); }); } catch (e) {}
        return out;
    }
    function pkey(x) { return sq(x.b) + '|' + sq(x.n); }
    function rank(n) { var R = [/cleansing oil|cleansing balm/i, /cleanser|foam|wash/i, /toner|pad|mist/i, /essence/i, /serum|ampoule/i, /eye/i, /sheet mask/i, /cream|moistur|gel|lotion|emulsion/i, /sleeping/i, /sun|spf/i]; for (var i = 0; i < R.length; i++) if (R[i].test(n)) return i; return 7; }
    function mkRank(n) { var R = [/primer/i, /cushion|foundation/i, /concealer/i, /powder/i, /brow/i, /shadow|palette/i, /liner/i, /mascara/i, /blush|cheek/i, /lip|tint|gloss/i]; for (var i = 0; i < R.length; i++) if (R[i].test(n)) return i; return 5; }
    /* suggested routines from the products (used until the customer saves their own) */
    function suggest(list) {
        var am = [], pm = [], mu = [];
        list.forEach(function (x) {
            if (x.mk) { mu.push(x); return; }
            if (/sheet mask/i.test(x.n) || RX_MASK.test(x.n) && !/sleeping/i.test(x.n)) return;   /* masks go on mask nights */
            if (/sun|spf/i.test(x.n)) { am.push(x); return; }
            if (/cleansing oil|cleansing balm|sleeping|retin/i.test(x.n) || RX_EX.test(x.n)) { pm.push(x); return; }
            am.push(x); pm.push(x);
        });
        return { am: am, pm: pm, mu: mu };
    }
    function routines(list, p) {
        var byKey = {}; list.forEach(function (x) { byKey[pkey(x)] = x; });
        function load(saved, fallback) { if (!saved) return fallback; return saved.map(function (s) { return byKey[sq(s.b) + '|' + sq(s.n)] || { b: s.b, n: s.n, img: (findProduct(s.b, s.n) || {}).img || '', mk: MAKEUP.test(s.n) }; }); }
        var sg = suggest(list), r = { am: load(p.am, sg.am), pm: load(p.pm, sg.pm), mu: load(p.mu, sg.mu) };
        r.am.sort(function (a, b) { return rank(a.n) - rank(b.n); }); r.pm.sort(function (a, b) { return rank(a.n) - rank(b.n); }); r.mu.sort(function (a, b) { return mkRank(a.n) - mkRank(b.n); });
        r.saved = !!(p.am || p.pm || p.mu); return r;
    }
    function thumbs(list) {
        var w = el('div', 'cal-thumbs');
        list.forEach(function (x) { var t = el('span', 'cal-th'); if (x.img) { var im = el('img'); im.alt = ''; im.loading = 'lazy'; im.onerror = function () { im.remove(); t.textContent = x.mk ? '💄' : '🧴'; }; im.src = x.img; t.append(im); } else t.textContent = x.mk ? '💄' : '🧴'; t.title = (x.b ? x.b + ' ' : '') + x.n; w.append(t); });
        return w;
    }
    function stepList(list, empty) {
        var ol = el('ol', 'cal-steps'); if (!list.length) { var li = el('li', 'cal-empty', empty); ol.append(li); return ol; }
        list.forEach(function (x) { var li = el('li'); li.append(el('small', '', x.b || ''), el('span', '', x.n)); ol.append(li); });
        return ol;
    }
    function nextOf(k, p, today) { for (var i = 1; i <= 7; i++) { var d = (today + i) % 7; if (kind(d, p) === k) return i; } return 0; }
    function whenWord(n, today) { return n === 1 ? 'Tomorrow' : FULL[(today + n) % 7]; }
    var calEdit = false, rtEdit = null, rtAsk = false, calList = [];
    function renderCal(list) {
        if (!me()) { var o = document.getElementById('nwCal'); if (o) o.remove(); return; }
        var sec = profileCard('nwCal', ['nwShare', 'nwStickers', 'nwPoints']); if (!sec) return;
        calList = list = list || calList || [];
        var p = plan(), R = routines(list, p), now = new Date(), today = wd(now), mon = new Date(now); mon.setDate(now.getDate() - today);
        head(sec, 'Skincare calendar', 'Your morning and night routines, plus your mask and exfoliation days. Newria AI reminds you on the day.');
        var top = el('div', 'nwx-row'); top.style.justifyContent = 'space-between'; top.style.marginTop = '12px';
        top.append(el('b', '', 'This week'), el('small', '', now.toLocaleDateString('en-GB', { month: 'long' }))); top.lastChild.style.color = '#6e6e73'; sec.append(top);
        var wk = el('div', 'cal-week');
        for (var i = 0; i < 7; i++) {
            var d = new Date(mon); d.setDate(mon.getDate() + i);
            var c = el('div', 'cal-d' + (i === today ? ' today' : '')), k = kind(i, p);
            c.append(el('span', '', DAYS[i]), el('b', '', String(d.getDate())), el('i', '', KIND[k][0]));
            c.setAttribute('aria-label', FULL[i] + ' ' + d.getDate() + ': ' + KIND[k][1]); wk.append(c);
        }
        sec.append(wk);
        var key = el('div', 'cal-key'); key.append(el('span', '', '🧴 Routine')); if (p.ex.length) key.append(el('span', '', '✨ Exfoliate')); if (p.mask.length) key.append(el('span', '', '🫧 Mask')); sec.append(key);
        /* today */
        var tk = kind(today, p), exP = list.filter(function (x) { return !x.mk && RX_EX.test(x.n); }), maskP = list.filter(function (x) { return !x.mk && RX_MASK.test(x.n) && !/sleeping/i.test(x.n); });
        var night = R.pm.slice();
        if (tk === 'ex') { night = night.filter(function (x) { return !/retin/i.test(x.n); }); exP.forEach(function (x) { if (night.indexOf(x) < 0) night.splice(Math.min(2, night.length), 0, x); }); }
        if (tk === 'mask') maskP.forEach(function (x) { if (night.indexOf(x) < 0) night.splice(Math.max(0, night.length - 1), 0, x); });
        var tn = el('div', 'cal-tonight'), tt = el('div');
        tt.append(el('small', '', 'Tonight · ' + FULL[today]), el('b', '', KIND[tk][0] + ' ' + KIND[tk][1]));
        if (tk === 'ex') tt.append(el('p', 'cal-note', 'Skip retinol and other strong actives tonight.'));
        if (tk === 'mask') tt.append(el('p', 'cal-note', maskP.length ? 'Mask after toner for 15 to 20 minutes, then pat in what is left.' : 'A sheet mask after toner for 15 to 20 minutes, then pat in what is left.'));
        tt.append(stepList(night, 'Cleanse · Toner · Serum · Cream')); tn.append(tt); sec.append(tn);
        /* my routines */
        sec.append(el('div', 'nwx-lbl', 'My routines'));
        [['am', '☀️ Morning', 'Add the products you use in the morning.'], ['pm', '🌙 Night', 'Add the products you use at night.'], ['mu', '💋 Lips & more', 'Add the lip and body care you use.']].forEach(function (g) {
            var box = el('div', 'cal-rt'), hd = el('div', 'cal-rth'); hd.append(el('b', '', g[1]), el('small', '', R[g[0]].length + ' product' + (R[g[0]].length === 1 ? '' : 's')));
            box.append(hd);
            if (R[g[0]].length) box.append(thumbs(R[g[0]]), stepList(R[g[0]], '')); else box.append(el('p', 'cal-note', g[2]));
            sec.append(box);
        });
        if (!R.saved && list.length) sec.append(el('p', 'nwx-sub', 'Suggested from your orders. Tap “Edit my routine” to make it yours.'));
        if (!list.length && !R.saved) { var sh = el('div', 'nwx-btns'); sh.append(btn('Shop skincare', function () { if (typeof showPage === 'function') showPage('skincare-category'); window.scrollTo(0, 0); }, 'alt'), btn('Shop lipcare', function () { if (typeof showPage === 'function') showPage('lipcare-category'); window.scrollTo(0, 0); }, 'alt')); sec.append(sh); }
        /* coming up */
        var nx = el('div', 'cal-next'); nx.append(el('div', 'nwx-lbl', 'Coming up')); nx.firstChild.style.margin = '0 0 2px';
        ['ex', 'mask'].forEach(function (k) {
            var n = nextOf(k, p, today); if (!n) return;
            var ps = k === 'ex' ? exP : maskP, r = el('div'), t = el('span');
            t.append(el('b', '', (k === 'ex' ? 'Exfoliate' : 'Mask night') + ' · ' + whenWord(n, today)), el('small', '', (ps.length ? ps.map(function (x) { return x.n; }).join(', ') + ', ' : '') + (k === 'ex' ? 'skip retinol that night' : '15 to 20 minutes')));
            r.append(el('i', '', KIND[k][0]), t); nx.append(r);
        });
        if (nx.children.length > 1) sec.append(nx);
        /* reminders status */
        var rs = el('p', 'nwx-sub'); rs.style.marginTop = '8px';
        rs.textContent = p.remind ? '🔔 Reminders are on.' : '🔕 Reminders are off.';
        var rb = el('button', 'cal-link', p.remind ? 'Turn off' : 'Turn on'); rb.type = 'button';
        rb.onclick = function () { var q = plan(); q.remind = !q.remind; savePlan(q); renderCal(); };
        rs.append(' ', rb); sec.append(rs);
        var eb = el('div', 'nwx-btns');
        eb.append(btn(rtEdit ? 'Cancel' : 'Edit my routine', function () { rtEdit = rtEdit ? null : { am: R.am.map(pkey), pm: R.pm.map(pkey), mu: R.mu.map(pkey), extra: [] }; rtAsk = false; calEdit = false; renderCal(); }, 'alt'),
            btn(calEdit ? 'Done' : 'Edit mask & exfoliation days', function () { calEdit = !calEdit; rtEdit = null; renderCal(); }, 'alt'));
        sec.append(eb);
        if (rtEdit) sec.append(routineEditor(list, R));
        if (rtAsk) sec.append(askRemind());
        if (calEdit) {
            var ed = el('div', 'cal-edit');
            [['ex', 'Exfoliate on'], ['mask', 'Mask on']].forEach(function (g) {
                ed.append(el('div', 'nwx-lbl', g[1]));
                var row = el('div', 'nwx-btns');
                /* optional: "None" means this customer does not exfoliate / use masks */
                var none = !p[g[0]].length, nb = el('button', 'nwx-chipbtn' + (none ? ' on' : ''), 'None'); nb.type = 'button'; nb.setAttribute('aria-pressed', none ? 'true' : 'false');
                nb.setAttribute('aria-label', g[0] === 'ex' ? 'I don’t exfoliate' : 'I don’t use masks');
                nb.onclick = function () { var q = plan(); q[g[0]] = []; savePlan(q); renderCal(); };
                row.append(nb);
                DAYS.forEach(function (dn, i) {
                    var on = p[g[0]].indexOf(i) >= 0, b = el('button', 'nwx-chipbtn' + (on ? ' on' : ''), dn); b.type = 'button'; b.setAttribute('aria-pressed', on ? 'true' : 'false');
                    b.onclick = function () {
                        var q = plan(), l = q[g[0]], j = l.indexOf(i), other = q[g[0] === 'ex' ? 'mask' : 'ex'];
                        if (j >= 0) l.splice(j, 1); else { if (l.length >= 3) l.shift(); l.push(i); var o2 = other.indexOf(i); if (o2 >= 0) other.splice(o2, 1); }
                        savePlan(q); renderCal();
                    };
                    row.append(b);
                });
                ed.append(row);
            });
            ed.append(el('p', 'nwx-sub', 'Both are optional: choose “None” if you don’t exfoliate or use masks. Up to 3 days each. Exfoliating 1 to 2 times a week is plenty for most skin.')); ed.lastChild.style.marginTop = '8px';
            sec.append(ed);
        }
        var tm = kind((today + 1) % 7, p);
        var line = tm === 'ex' ? 'Tomorrow is exfoliation day ✨ Don’t forget!' : tm === 'mask' ? 'Tomorrow is mask night 🫧 Get your favourite mask ready!' : tk === 'routine' ? 'Tonight is a simple routine night. Your skin will thank you 💕' : 'Tonight is ' + KIND[tk][1].toLowerCase() + ' ' + KIND[tk][0];
        sec.append(talk('cal-talk', 'happy', line, 56));
    }
    /* editor: every product, with Morning / Night / Makeup toggles, plus any product from the shop */
    function routineEditor(list, R) {
        var box = el('div', 'cal-editor'), items = list.slice();
        rtEdit.extra.forEach(function (x) { if (!items.some(function (y) { return pkey(y) === pkey(x); })) items.push(x); });
        R.am.concat(R.pm, R.mu).forEach(function (x) { if (!items.some(function (y) { return pkey(y) === pkey(x); })) items.push(x); });
        box.append(el('p', 'nwx-sub', 'Tap where you use each product. You can pick more than one.'));
        items.forEach(function (x) {
            var row = el('div', 'cal-erow'), im = el('span', 'cal-th'); if (x.img) { var ii = el('img'); ii.alt = ''; ii.onerror = function () { ii.remove(); im.textContent = x.mk ? '💄' : '🧴'; }; ii.src = x.img; im.append(ii); } else im.textContent = x.mk ? '💄' : '🧴';
            var t = el('div', 'cal-et'); t.append(el('small', '', x.b || ''), el('span', '', x.n));
            var ch = el('div', 'cal-ech'), k = pkey(x);
            (x.mk ? [['mu', '💄']] : [['am', '☀️'], ['pm', '🌙']]).forEach(function (g) {
                var on = rtEdit[g[0]].indexOf(k) >= 0, b = el('button', 'nwx-chipbtn' + (on ? ' on' : ''), g[1]); b.type = 'button';
                b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-label', { am: 'Morning', pm: 'Night', mu: 'Lips and more' }[g[0]] + ': ' + x.n);
                b.onclick = function () { var l = rtEdit[g[0]], j = l.indexOf(k); if (j >= 0) l.splice(j, 1); else l.push(k); renderCal(); };
                ch.append(b);
            });
            row.append(im, t, ch); box.append(row);
        });
        /* add any product from the shop */
        var add = el('input', 'nwx-field'); add.type = 'text'; add.placeholder = 'Add another product from the shop'; add.setAttribute('aria-label', 'Add another product'); add.style.marginTop = '10px';
        var sug = el('div', 'cal-sug');
        add.addEventListener('input', function () {
            sug.textContent = ''; var q = sq(add.value); if (q.length < 2) return;
            catalog().filter(function (p) { return (sq(p.brand) + sq(p.name)).indexOf(q) >= 0 || sq(p.name).indexOf(q) >= 0; }).slice(0, 6).forEach(function (p) {
                var b = el('button', '', (p.brand ? p.brand + ' · ' : '') + p.name); b.type = 'button';
                b.onclick = function () { var x = { b: p.brand, n: p.name, img: p.img, mk: MAKEUP.test(p.name) }; rtEdit.extra.push(x); rtEdit[x.mk ? 'mu' : 'pm'].push(pkey(x)); if (!x.mk && !/cleansing oil|cleansing balm|sleeping|retin|sun|spf/i.test(x.n) && !RX_EX.test(x.n)) rtEdit.am.push(pkey(x)); if (!x.mk && /sun|spf/i.test(x.n)) { rtEdit.pm.splice(rtEdit.pm.indexOf(pkey(x)), 1); rtEdit.am.push(pkey(x)); } renderCal(); };
                sug.append(b);
            });
        });
        box.append(add, sug);
        var sv = el('div', 'nwx-btns'); sv.append(btn('Save my routine', function () { rtAsk = true; renderCal(); })); box.append(sv);
        return box;
    }
    /* permission before the routine goes into the calendar with reminders */
    function askRemind() {
        var box = el('div', 'cal-ask');
        box.append(talk('nwx-row', 'curious', 'Can I add your routine to your calendar and remind you each morning and night when you visit Newria?', 52));
        function finish(yes) {
            var q = plan(), all = {}; calList.concat(rtEdit.extra).forEach(function (x) { all[pkey(x)] = x; });
            ['am', 'pm', 'mu'].forEach(function (g) { q[g] = rtEdit[g].map(function (k) { var x = all[k]; return x ? { b: x.b, n: x.n } : null; }).filter(Boolean).slice(0, 25); });
            q.remind = yes; savePlan(q); rtEdit = null; rtAsk = false; renderCal();
            if (C()) C().say(yes ? 'Done! Your routine is on your calendar 📅\nI’ll remind you when you visit 💕' : 'Saved! Your routine is on your calendar 📅', 'love', 5000);
        }
        var r = el('div', 'nwx-btns'); r.append(btn('Yes, add and remind me', function () { finish(true); }), btn('Just save it', function () { finish(false); }, 'alt'));
        box.append(r); return box;
    }
    function calNudge() {
        if (!me()) return;
        var p = plan(); if (!p.remind) return;
        var now = new Date(), h = now.getHours(), today = now.toDateString(), k = kind(wd(now), p), msg = '', key = '';
        function names(l) { return (l || []).map(function (x) { return x.n; }).join(' → '); }
        if (h >= 5 && h < 12 && (p.am || p.mu)) { key = 'nw_cal_am'; msg = 'Good morning! ☀️' + (p.am && p.am.length ? '\nMorning routine: ' + names(p.am) : '') + (p.mu && p.mu.length ? '\nMakeup: ' + names(p.mu) : ''); }
        else if (h >= 17 && h < 23) {
            key = 'nw_cal_pm';
            msg = k === 'ex' ? 'Tonight is exfoliation night ✨\nSkip retinol and strong actives tonight.' : k === 'mask' ? 'Tonight is mask night 🫧\nTreat your skin for 15 to 20 minutes.' : '';
            if (p.pm && p.pm.length) msg = (msg ? msg + '\n' : 'Time for your night routine 🌙\n') + names(p.pm.filter(function (x) { return k !== 'ex' || !/retin/i.test(x.n); }));
        }
        if (!msg || store(key) === today) return;
        setTimeout(function () { if (!sleeping() && C() && C().say(msg, 'happy', 9000)) store(key, today); }, 32000);
    }
    async function syncPlan() {
        if (!me()) return;
        var r = await api('prefs'); if (!r || !r.plan || !Array.isArray(r.plan.ex)) { var local = store('nw_plan'); if (local) api('prefs', { plan: local }); return; }
        store('nw_plan', r.plan);
    }
    /* Share my routine can send its morning / night steps here (with the customer's yes) */
    window.NewriaCalendar = {
        addRoutine: function (am, pm, mu, remind) { var q = plan(); q.am = (am || []).slice(0, 25); q.pm = (pm || []).slice(0, 25); if (mu !== undefined) q.mu = (mu || []).slice(0, 25); if (remind !== undefined) q.remind = remind; savePlan(q); var s = document.getElementById('nwCal'); if (s) renderCal(); }
    };


    /* =========================================================
       12. Newria AI wardrobe (outfits for the Newria cat) and
       13. Hidden limited stickers (one peeks out on a page; tap it to keep it)
       The outfit choice and the stickers found are kept with the account (server: prefs.js "outfit" and "found"),
       and on the device for guests.
       ========================================================= */
    var OF_DEFS = "<defs><filter id=\"oA\" x=\"0\" y=\"0\" width=\"1\" height=\"1\" color-interpolation-filters=\"sRGB\"><feColorMatrix values=\"0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0\"/></filter><filter id=\"oSh2\" color-interpolation-filters=\"sRGB\"><feGaussianBlur stdDeviation=\"1.3\"/><feColorMatrix type=\"saturate\" values=\"0\"/><feComponentTransfer><feFuncR type=\"gamma\" exponent=\"1.8\" amplitude=\"1.06\"/><feFuncG type=\"gamma\" exponent=\"1.8\" amplitude=\"1.06\"/><feFuncB type=\"gamma\" exponent=\"1.8\" amplitude=\"1.06\"/></feComponentTransfer></filter><filter id=\"oFz\" x=\"-5%\" y=\"-5%\" width=\"110%\" height=\"110%\"><feTurbulence type=\"fractalNoise\" baseFrequency=\".9\" numOctaves=\"2\" seed=\"3\" result=\"n\"/><feDisplacementMap in=\"SourceGraphic\" in2=\"n\" scale=\"1.6\" xChannelSelector=\"R\" yChannelSelector=\"G\"/></filter><filter id=\"oBl1\"><feGaussianBlur stdDeviation=\"1\"/></filter><filter id=\"oBl2\"><feGaussianBlur stdDeviation=\"2\"/></filter><mask id=\"oMH\" maskUnits=\"userSpaceOnUse\" x=\"0\" y=\"0\" width=\"437\" height=\"371\"><use href=\"#nwcH\" filter=\"url(#oA)\"/></mask><radialGradient id=\"oPl\" cx=\".35\" cy=\".3\" r=\".8\"><stop offset=\"0\" stop-color=\"#fff\"/><stop offset=\".6\" stop-color=\"#f3ece4\"/><stop offset=\"1\" stop-color=\"#cfc3b6\"/></radialGradient></defs>";
    var OF_FRAG = {"spa": "<g class=\"o-wrap\"><defs><linearGradient id=\"oTw\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#fde3ea\"/><stop offset=\"1\" stop-color=\"#f3b9c9\"/></linearGradient></defs><path d=\"M108 104C112 86 128 74 146 72C154 71 166 71 174 72C192 74 208 86 212 104C200 96 184 92 160 92C136 92 120 96 108 104Z\" fill=\"url(#oTw)\" stroke=\"#c97a93\" stroke-width=\"1\"/><path d=\"M112 98C124 88 142 84 160 84C178 84 196 88 208 98\" fill=\"none\" stroke=\"#e8a3b8\" stroke-width=\"1.6\"/><path d=\"M132 74C140 62 154 58 164 60C176 62 184 70 182 78C178 84 166 86 156 84C146 82 136 80 132 74Z\" fill=\"#fbd3de\" stroke=\"#c97a93\" stroke-width=\"1\"/><path d=\"M142 72C150 66 162 64 172 68M146 78C154 80 166 80 176 76\" fill=\"none\" stroke=\"#e39ab0\" stroke-width=\"1.1\" stroke-linecap=\"round\"/><path d=\"M118 92C126 84 136 80 146 78\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.4\" stroke-linecap=\"round\" opacity=\".6\"/><path d=\"M108 104C120 96 136 92 160 92C184 92 200 96 212 104\" fill=\"none\" stroke=\"#3a2a3a\" stroke-opacity=\".18\" stroke-width=\"3\" filter=\"url(#oBl1)\"/></g>", "mask": "<g class=\"o-sheet\"><g mask=\"url(#oMH)\"><path d=\"M112 108C112 92 132 82 160 82C188 82 208 92 208 108C212 124 210 146 198 158C188 168 174 172 160 172C146 172 132 168 122 158C110 146 108 124 112 108ZM127 121a11.5 10.5 0 1 0 23 0a11.5 10.5 0 1 0 -23 0Z M170 121a11.5 10.5 0 1 0 23 0a11.5 10.5 0 1 0 -23 0ZM152 140a8 9.5 0 1 0 16 0a8 9.5 0 1 0 -16 0Z\" fill-rule=\"evenodd\" fill=\"#f8cfdc\" opacity=\".88\"/><clipPath id=\"oCsm\"><path d=\"M112 108C112 92 132 82 160 82C188 82 208 92 208 108C212 124 210 146 198 158C188 168 174 172 160 172C146 172 132 168 122 158C110 146 108 124 112 108ZM127 121a11.5 10.5 0 1 0 23 0a11.5 10.5 0 1 0 -23 0Z M170 121a11.5 10.5 0 1 0 23 0a11.5 10.5 0 1 0 -23 0ZM152 140a8 9.5 0 1 0 16 0a8 9.5 0 1 0 -16 0Z\" clip-rule=\"evenodd\"/></clipPath><g clip-path=\"url(#oCsm)\"><use href=\"#nwcH\" filter=\"url(#oSh2)\" style=\"mix-blend-mode:multiply\" opacity=\".55\"/><path d=\"M120 112C124 100 136 92 150 90M196 102C200 110 202 122 200 134M130 150C138 160 150 164 160 164\" fill=\"none\" stroke=\"#fff\" stroke-width=\"2.4\" stroke-linecap=\"round\" opacity=\".9\"/><path d=\"M118 116C121 104 130 96 142 93\" fill=\"none\" stroke=\"#fff\" stroke-width=\"6\" stroke-linecap=\"round\" opacity=\".45\" filter=\"url(#oBl2)\"/></g><path d=\"M112 108C112 92 132 82 160 82C188 82 208 92 208 108C212 124 210 146 198 158C188 168 174 172 160 172C146 172 132 168 122 158C110 146 108 124 112 108ZM127 121a11.5 10.5 0 1 0 23 0a11.5 10.5 0 1 0 -23 0Z M170 121a11.5 10.5 0 1 0 23 0a11.5 10.5 0 1 0 -23 0ZM152 140a8 9.5 0 1 0 16 0a8 9.5 0 1 0 -16 0Z\" fill-rule=\"evenodd\" fill=\"none\" stroke=\"#d98ba5\" stroke-width=\"1\"/></g><g fill=\"#bfe4ff\" opacity=\".85\"><circle cx=\"210\" cy=\"96\" r=\"3\"/><circle cx=\"218\" cy=\"86\" r=\"2\"/><circle cx=\"104\" cy=\"98\" r=\"2.4\"/></g><g fill=\"none\" stroke=\"#7fb8e0\" stroke-width=\".7\"><circle cx=\"210\" cy=\"96\" r=\"3\"/><circle cx=\"218\" cy=\"86\" r=\"2\"/><circle cx=\"104\" cy=\"98\" r=\"2.4\"/></g></g>", "xmas": "<g class=\"o-santa\"><defs><linearGradient id=\"oSr\" x1=\".1\" y1=\"0\" x2=\".9\" y2=\"1\"><stop offset=\"0\" stop-color=\"#f0584f\"/><stop offset=\".5\" stop-color=\"#d42e2b\"/><stop offset=\"1\" stop-color=\"#8d1616\"/></linearGradient> <radialGradient id=\"oSf\" cx=\".4\" cy=\".3\" r=\".9\"><stop offset=\"0\" stop-color=\"#ffffff\"/><stop offset=\"1\" stop-color=\"#d6dfe9\"/></radialGradient></defs> <path d=\"M126 96C126 74 142 60 160 58C178 56 194 62 202 74C207 82 212 92 220 98C212 102 204 98 198 90C198 94 197 98 196 98Z\" fill=\"url(#oSr)\" stroke=\"#7c1219\" stroke-width=\"1\" stroke-linejoin=\"round\"/> <path d=\"M146 64C136 72 131 82 130 92\" fill=\"none\" stroke=\"#ff8a80\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".5\" filter=\"url(#oBl1)\"/> <path d=\"M120 96C120 90 126 87 132 88C150 86 174 86 192 88C198 87 204 90 204 96C204 102 198 105 192 104C174 102 150 102 132 104C126 105 120 102 120 96Z\" fill=\"url(#oSf)\" stroke=\"#b9c6d4\" stroke-width=\"1\" filter=\"url(#oFz)\"/> <path d=\"M120 98C140 106 186 106 204 98\" fill=\"none\" stroke=\"#3a2a3a\" stroke-opacity=\".2\" stroke-width=\"3\" filter=\"url(#oBl1)\"/> <circle cx=\"221\" cy=\"100\" r=\"8\" fill=\"url(#oSf)\" stroke=\"#b9c6d4\" stroke-width=\"1\" filter=\"url(#oFz)\"/></g>", "monsoon": "<g class=\"o-rain\"><defs><linearGradient id=\"oRy\" x1=\".1\" y1=\"0\" x2=\".9\" y2=\"1\"><stop offset=\"0\" stop-color=\"#ffe27a\"/><stop offset=\".55\" stop-color=\"#f6c632\"/><stop offset=\"1\" stop-color=\"#c9930d\"/></linearGradient></defs> <path d=\"M116 92C130 104 192 104 206 92C204 99 188 106 161 106C134 106 118 99 116 92Z\" fill=\"#3a2a3a\" opacity=\".18\" filter=\"url(#oBl1)\"/> <ellipse cx=\"161\" cy=\"90\" rx=\"44\" ry=\"9.5\" fill=\"url(#oRy)\" stroke=\"#9c7206\" stroke-width=\".8\"/> <path d=\"M133 89C132 72 144 61 161 61C178 61 190 72 189 89Z\" fill=\"url(#oRy)\" stroke=\"#9c7206\" stroke-width=\".8\"/> <path d=\"M140 84C140 72 148 65 157 64\" fill=\"none\" stroke=\"#fff6c8\" stroke-width=\"3\" stroke-linecap=\"round\" opacity=\".8\" filter=\"url(#oBl1)\"/> <path d=\"M161 61.5V88\" stroke=\"#b88a0c\" stroke-width=\".7\" stroke-dasharray=\"2 1.6\"/> <path d=\"M134 87C146 91 176 91 188 87\" fill=\"none\" stroke=\"#9c7206\" stroke-width=\"1.6\" opacity=\".45\"/> <path d=\"M118 92C132 100 190 100 204 92\" fill=\"none\" stroke=\"#b88a0c\" stroke-width=\".6\" stroke-dasharray=\"2 1.6\"/></g>", "avurudu": "<g class=\"o-erabadu\"><g transform=\"translate(196 92) rotate(-40)\"><path d=\"M0 0C4.8999999999999995 -4.8999999999999995 10.5 -4.2 14 0C10.5 4.2 4.8999999999999995 4.8999999999999995 0 0Z\" fill=\"#4f9a45\" stroke=\"#2b6b2c\" stroke-width=\".6\"/><path d=\"M1 0H11.9\" stroke=\"#2b6b2c\" stroke-width=\".5\"/></g><g transform=\"translate(200 96) rotate(10)\"><path d=\"M0 0C4.199999999999999 -4.199999999999999 9.0 -3.5999999999999996 12 0C9.0 3.5999999999999996 4.199999999999999 4.199999999999999 0 0Z\" fill=\"#62b154\" stroke=\"#2b6b2c\" stroke-width=\".6\"/><path d=\"M1 0H10.2\" stroke=\"#2b6b2c\" stroke-width=\".5\"/></g><g fill=\"#e0303f\" stroke=\"#7d1220\" stroke-width=\".6\"><ellipse cx=\"198\" cy=\"84.73\" rx=\"3.06\" ry=\"5.27\" transform=\"rotate(10.0 198 90)\"/><ellipse cx=\"198\" cy=\"84.73\" rx=\"3.06\" ry=\"5.27\" transform=\"rotate(82.0 198 90)\"/><ellipse cx=\"198\" cy=\"84.73\" rx=\"3.06\" ry=\"5.27\" transform=\"rotate(154.0 198 90)\"/><ellipse cx=\"198\" cy=\"84.73\" rx=\"3.06\" ry=\"5.27\" transform=\"rotate(226.0 198 90)\"/><ellipse cx=\"198\" cy=\"84.73\" rx=\"3.06\" ry=\"5.27\" transform=\"rotate(298.0 198 90)\"/></g><circle cx=\"198\" cy=\"90\" r=\"2.55\" fill=\"#ffd34d\"/><g fill=\"#f04c4c\" stroke=\"#7d1220\" stroke-width=\".6\"><ellipse cx=\"187\" cy=\"93.97\" rx=\"2.34\" ry=\"4.03\" transform=\"rotate(40.0 187 98)\"/><ellipse cx=\"187\" cy=\"93.97\" rx=\"2.34\" ry=\"4.03\" transform=\"rotate(112.0 187 98)\"/><ellipse cx=\"187\" cy=\"93.97\" rx=\"2.34\" ry=\"4.03\" transform=\"rotate(184.0 187 98)\"/><ellipse cx=\"187\" cy=\"93.97\" rx=\"2.34\" ry=\"4.03\" transform=\"rotate(256.0 187 98)\"/><ellipse cx=\"187\" cy=\"93.97\" rx=\"2.34\" ry=\"4.03\" transform=\"rotate(328.0 187 98)\"/></g><circle cx=\"187\" cy=\"98\" r=\"1.95\" fill=\"#ffd34d\"/><g fill=\"#e0303f\" stroke=\"#7d1220\" stroke-width=\".6\"><ellipse cx=\"206\" cy=\"97.59\" rx=\"1.98\" ry=\"3.41\" transform=\"rotate(25.0 206 101)\"/><ellipse cx=\"206\" cy=\"97.59\" rx=\"1.98\" ry=\"3.41\" transform=\"rotate(97.0 206 101)\"/><ellipse cx=\"206\" cy=\"97.59\" rx=\"1.98\" ry=\"3.41\" transform=\"rotate(169.0 206 101)\"/><ellipse cx=\"206\" cy=\"97.59\" rx=\"1.98\" ry=\"3.41\" transform=\"rotate(241.0 206 101)\"/><ellipse cx=\"206\" cy=\"97.59\" rx=\"1.98\" ry=\"3.41\" transform=\"rotate(313.0 206 101)\"/></g><circle cx=\"206\" cy=\"101\" r=\"1.65\" fill=\"#ffd34d\"/></g>", "vesak": "<defs> <linearGradient id=\"oL1v\" x1=\"0\" y1=\"1\" x2=\"0\" y2=\"0\"><stop offset=\"0\" stop-color=\"#fffafc\"/><stop offset=\".5\" stop-color=\"#fcdbe6\"/><stop offset=\".85\" stop-color=\"#f08fb2\"/><stop offset=\"1\" stop-color=\"#e2608f\"/></linearGradient> <linearGradient id=\"oL2v\" x1=\"0\" y1=\"1\" x2=\"0\" y2=\"0\"><stop offset=\"0\" stop-color=\"#f7e4ea\"/><stop offset=\".5\" stop-color=\"#f3bfd0\"/><stop offset=\".85\" stop-color=\"#e2729c\"/><stop offset=\"1\" stop-color=\"#cf4a7c\"/></linearGradient> <linearGradient id=\"oL3v\" x1=\"0\" y1=\"1\" x2=\"0\" y2=\"0\"><stop offset=\"0\" stop-color=\"#f4c3d3\"/><stop offset=\".7\" stop-color=\"#e07ba0\"/><stop offset=\"1\" stop-color=\"#c8436f\"/></linearGradient> <linearGradient id=\"oL4v\" x1=\"0\" y1=\"1\" x2=\"0\" y2=\"0\"><stop offset=\"0\" stop-color=\"#e9b0c4\"/><stop offset=\".7\" stop-color=\"#d0628b\"/><stop offset=\"1\" stop-color=\"#b23462\"/></linearGradient> <radialGradient id=\"oLcv\" cx=\".45\" cy=\".35\" r=\".7\"><stop offset=\"0\" stop-color=\"#fff1a6\"/><stop offset=\".6\" stop-color=\"#f2c94c\"/><stop offset=\"1\" stop-color=\"#c9921c\"/></radialGradient> <linearGradient id=\"oLgv\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\"><stop offset=\"0\" stop-color=\"#a6dc7e\"/><stop offset=\".6\" stop-color=\"#5fa64a\"/><stop offset=\"1\" stop-color=\"#2f6f2e\"/></linearGradient> <radialGradient id=\"oLglowv\" cx=\".5\" cy=\".5\" r=\".5\"><stop offset=\"0\" stop-color=\"#fff3c4\" stop-opacity=\".9\"/><stop offset=\"1\" stop-color=\"#fff3c4\" stop-opacity=\"0\"/></radialGradient></defs><g class=\"o-lotus3\" transform=\"translate(196 96) rotate(8) scale(1.3)\"><ellipse cx=\"2\" cy=\"4\" rx=\"16\" ry=\"6\" fill=\"#3a2a3a\" opacity=\".2\" filter=\"url(#oBl2)\"/><path d=\"M4 4C14 -1 26 2 29 9C24 14 12 14 4 4Z\" fill=\"url(#oLgv)\" stroke=\"#2b6528\" stroke-width=\".5\"/><path d=\"M6 5C14 7 21 9 27 9M14 7L18 3M19 8L24 5\" fill=\"none\" stroke=\"#2b6528\" stroke-width=\".35\" opacity=\".8\"/><path d=\"M9 3C15 1 21 2 25 5\" fill=\"none\" stroke=\"#d6f2b8\" stroke-width=\".8\" opacity=\".7\"/><g transform=\"translate(0 2) rotate(-96)\" opacity=\"1\"><path d=\"M0 0C-7.5600000000000005 -3.1 -7.920000000000001 -9.61 -2.5 -15.5C-2.6900000000000004 -10.85 -1.08 -4.6499999999999995 0 0Z\" fill=\"url(#oL3v)\"/><path d=\"M0 0C7.5600000000000005 -3.1 7.920000000000001 -9.61 -2.5 -15.5C0.19000000000000017 -10.85 1.08 -4.6499999999999995 0 0Z\" fill=\"url(#oL4v)\"/><path d=\"M0 -1C-2.52 -5.425 -2.8800000000000003 -10.075000000000001 -2.97 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-1.26 -5.425 -1.4400000000000002 -10.075000000000001 -2.61 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C1.26 -5.425 1.4400000000000002 -10.075000000000001 -1.89 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C2.52 -5.425 2.8800000000000003 -10.075000000000001 -1.5299999999999998 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-0.75 -6.2 -1.75 -10.85 -2.5 -14.725\" fill=\"none\" stroke=\"#c8507e\" stroke-width=\".45\" opacity=\".55\"/><path d=\"M-6.48 -4.6499999999999995C-6.84 -8.525 -4.32 -12.4 -2.5 -15.19\" fill=\"none\" stroke=\"#fff\" stroke-width=\".9\" opacity=\".7\" stroke-linecap=\"round\"/><path d=\"M0 0C-7.5600000000000005 -3.1 -7.920000000000001 -9.61 -2.5 -15.5C7.920000000000001 -9.61 7.5600000000000005 -3.1 0 0Z\" fill=\"none\" stroke=\"#b94b77\" stroke-width=\".5\" stroke-opacity=\".8\"/></g><g transform=\"translate(0 2) rotate(-72)\" opacity=\"1\"><path d=\"M0 0C-7.5600000000000005 -3.1 -7.920000000000001 -9.61 -2 -15.5C-2.4400000000000004 -10.85 -1.08 -4.6499999999999995 0 0Z\" fill=\"url(#oL3v)\"/><path d=\"M0 0C7.5600000000000005 -3.1 7.920000000000001 -9.61 -2 -15.5C0.44000000000000017 -10.85 1.08 -4.6499999999999995 0 0Z\" fill=\"url(#oL4v)\"/><path d=\"M0 -1C-2.52 -5.425 -2.8800000000000003 -10.075000000000001 -2.52 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-1.26 -5.425 -1.4400000000000002 -10.075000000000001 -2.16 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C1.26 -5.425 1.4400000000000002 -10.075000000000001 -1.44 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C2.52 -5.425 2.8800000000000003 -10.075000000000001 -1.08 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-0.6 -6.2 -1.4 -10.85 -2 -14.725\" fill=\"none\" stroke=\"#c8507e\" stroke-width=\".45\" opacity=\".55\"/><path d=\"M-6.48 -4.6499999999999995C-6.84 -8.525 -4.32 -12.4 -2 -15.19\" fill=\"none\" stroke=\"#fff\" stroke-width=\".9\" opacity=\".7\" stroke-linecap=\"round\"/><path d=\"M0 0C-7.5600000000000005 -3.1 -7.920000000000001 -9.61 -2 -15.5C7.920000000000001 -9.61 7.5600000000000005 -3.1 0 0Z\" fill=\"none\" stroke=\"#b94b77\" stroke-width=\".5\" stroke-opacity=\".8\"/></g><g transform=\"translate(0 2) rotate(72)\" opacity=\"1\"><path d=\"M0 0C-7.5600000000000005 -3.1 -7.920000000000001 -9.61 2 -15.5C-0.44000000000000017 -10.85 -1.08 -4.6499999999999995 0 0Z\" fill=\"url(#oL3v)\"/><path d=\"M0 0C7.5600000000000005 -3.1 7.920000000000001 -9.61 2 -15.5C2.4400000000000004 -10.85 1.08 -4.6499999999999995 0 0Z\" fill=\"url(#oL4v)\"/><path d=\"M0 -1C-2.52 -5.425 -2.8800000000000003 -10.075000000000001 1.08 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-1.26 -5.425 -1.4400000000000002 -10.075000000000001 1.44 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C1.26 -5.425 1.4400000000000002 -10.075000000000001 2.16 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C2.52 -5.425 2.8800000000000003 -10.075000000000001 2.52 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C0.6 -6.2 1.4 -10.85 2 -14.725\" fill=\"none\" stroke=\"#c8507e\" stroke-width=\".45\" opacity=\".55\"/><path d=\"M-6.48 -4.6499999999999995C-6.84 -8.525 -4.32 -12.4 2 -15.19\" fill=\"none\" stroke=\"#fff\" stroke-width=\".9\" opacity=\".7\" stroke-linecap=\"round\"/><path d=\"M0 0C-7.5600000000000005 -3.1 -7.920000000000001 -9.61 2 -15.5C7.920000000000001 -9.61 7.5600000000000005 -3.1 0 0Z\" fill=\"none\" stroke=\"#b94b77\" stroke-width=\".5\" stroke-opacity=\".8\"/></g><g transform=\"translate(0 2) rotate(96)\" opacity=\"1\"><path d=\"M0 0C-7.5600000000000005 -3.1 -7.920000000000001 -9.61 2.5 -15.5C-0.19000000000000017 -10.85 -1.08 -4.6499999999999995 0 0Z\" fill=\"url(#oL3v)\"/><path d=\"M0 0C7.5600000000000005 -3.1 7.920000000000001 -9.61 2.5 -15.5C2.6900000000000004 -10.85 1.08 -4.6499999999999995 0 0Z\" fill=\"url(#oL4v)\"/><path d=\"M0 -1C-2.52 -5.425 -2.8800000000000003 -10.075000000000001 1.5299999999999998 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-1.26 -5.425 -1.4400000000000002 -10.075000000000001 1.89 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C1.26 -5.425 1.4400000000000002 -10.075000000000001 2.61 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C2.52 -5.425 2.8800000000000003 -10.075000000000001 2.97 -13.950000000000001\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C0.75 -6.2 1.75 -10.85 2.5 -14.725\" fill=\"none\" stroke=\"#c8507e\" stroke-width=\".45\" opacity=\".55\"/><path d=\"M-6.48 -4.6499999999999995C-6.84 -8.525 -4.32 -12.4 2.5 -15.19\" fill=\"none\" stroke=\"#fff\" stroke-width=\".9\" opacity=\".7\" stroke-linecap=\"round\"/><path d=\"M0 0C-7.5600000000000005 -3.1 -7.920000000000001 -9.61 2.5 -15.5C7.920000000000001 -9.61 7.5600000000000005 -3.1 0 0Z\" fill=\"none\" stroke=\"#b94b77\" stroke-width=\".5\" stroke-opacity=\".8\"/></g><path d=\"M0 -4L-5.91 -4.87\" stroke=\"#e8b52e\" stroke-width=\".55\"/><circle cx=\"-6.20\" cy=\"-4.92\" r=\".75\" fill=\"#f7d35a\"/><path d=\"M0 -4L-5.39 -6.19\" stroke=\"#e8b52e\" stroke-width=\".55\"/><circle cx=\"-5.66\" cy=\"-6.32\" r=\".75\" fill=\"#f7d35a\"/><path d=\"M0 -4L-4.46 -7.35\" stroke=\"#e8b52e\" stroke-width=\".55\"/><circle cx=\"-4.68\" cy=\"-7.55\" r=\".75\" fill=\"#f7d35a\"/><path d=\"M0 -4L-3.18 -8.24\" stroke=\"#e8b52e\" stroke-width=\".55\"/><circle cx=\"-3.34\" cy=\"-8.49\" r=\".75\" fill=\"#f7d35a\"/><path d=\"M0 -4L-1.65 -8.81\" stroke=\"#e8b52e\" stroke-width=\".55\"/><circle cx=\"-1.74\" cy=\"-9.09\" r=\".75\" fill=\"#f7d35a\"/><path d=\"M0 -4L0.00 -9.00\" stroke=\"#e8b52e\" stroke-width=\".55\"/><circle cx=\"0.00\" cy=\"-9.30\" r=\".75\" fill=\"#f7d35a\"/><path d=\"M0 -4L1.65 -8.81\" stroke=\"#e8b52e\" stroke-width=\".55\"/><circle cx=\"1.74\" cy=\"-9.09\" r=\".75\" fill=\"#f7d35a\"/><path d=\"M0 -4L3.18 -8.24\" stroke=\"#e8b52e\" stroke-width=\".55\"/><circle cx=\"3.34\" cy=\"-8.49\" r=\".75\" fill=\"#f7d35a\"/><path d=\"M0 -4L4.46 -7.35\" stroke=\"#e8b52e\" stroke-width=\".55\"/><circle cx=\"4.68\" cy=\"-7.55\" r=\".75\" fill=\"#f7d35a\"/><path d=\"M0 -4L5.39 -6.19\" stroke=\"#e8b52e\" stroke-width=\".55\"/><circle cx=\"5.66\" cy=\"-6.32\" r=\".75\" fill=\"#f7d35a\"/><path d=\"M0 -4L5.91 -4.87\" stroke=\"#e8b52e\" stroke-width=\".55\"/><circle cx=\"6.20\" cy=\"-4.92\" r=\".75\" fill=\"#f7d35a\"/><ellipse cx=\"0\" cy=\"-8.2\" rx=\"4.6\" ry=\"2.4\" fill=\"url(#oLcv)\" stroke=\"#b47e14\" stroke-width=\".45\"/><circle cx=\"-2.4\" cy=\"-8.4\" r=\".5\" fill=\"#9c6a0e\"/><circle cx=\"-0.8\" cy=\"-8.9\" r=\".5\" fill=\"#9c6a0e\"/><circle cx=\"0.8\" cy=\"-8.9\" r=\".5\" fill=\"#9c6a0e\"/><circle cx=\"2.4\" cy=\"-8.4\" r=\".5\" fill=\"#9c6a0e\"/><circle cx=\"0\" cy=\"-7.6\" r=\".5\" fill=\"#9c6a0e\"/><g transform=\"translate(0 3) rotate(-52)\" opacity=\"1\"><path d=\"M0 0C-8.4 -3.7 -8.8 -11.47 -1.4 -18.5C-2.3 -12.95 -1.2 -5.55 0 0Z\" fill=\"url(#oL1v)\"/><path d=\"M0 0C8.4 -3.7 8.8 -11.47 -1.4 -18.5C0.9000000000000001 -12.95 1.2 -5.55 0 0Z\" fill=\"url(#oL2v)\"/><path d=\"M0 -1C-2.8 -6.475 -3.2 -12.025 -2.06 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-1.4 -6.475 -1.6 -12.025 -1.6600000000000001 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C1.4 -6.475 1.6 -12.025 -0.86 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C2.8 -6.475 3.2 -12.025 -0.45999999999999996 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-0.42 -7.4 -0.9799999999999999 -12.95 -1.4 -17.575\" fill=\"none\" stroke=\"#c8507e\" stroke-width=\".45\" opacity=\".55\"/><path d=\"M-7.2 -5.55C-7.6 -10.175 -4.8 -14.8 -1.4 -18.13\" fill=\"none\" stroke=\"#fff\" stroke-width=\".9\" opacity=\".7\" stroke-linecap=\"round\"/><path d=\"M0 0C-8.4 -3.7 -8.8 -11.47 -1.4 -18.5C8.8 -11.47 8.4 -3.7 0 0Z\" fill=\"none\" stroke=\"#b94b77\" stroke-width=\".5\" stroke-opacity=\".8\"/></g><g transform=\"translate(0 3) rotate(-30)\" opacity=\"1\"><path d=\"M0 0C-8.4 -3.7 -8.8 -11.47 -0.8 -18.5C-2.0 -12.95 -1.2 -5.55 0 0Z\" fill=\"url(#oL1v)\"/><path d=\"M0 0C8.4 -3.7 8.8 -11.47 -0.8 -18.5C1.2000000000000002 -12.95 1.2 -5.55 0 0Z\" fill=\"url(#oL2v)\"/><path d=\"M0 -1C-2.8 -6.475 -3.2 -12.025 -1.52 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-1.4 -6.475 -1.6 -12.025 -1.12 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C1.4 -6.475 1.6 -12.025 -0.32000000000000006 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C2.8 -6.475 3.2 -12.025 0.07999999999999996 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-0.24 -7.4 -0.5599999999999999 -12.95 -0.8 -17.575\" fill=\"none\" stroke=\"#c8507e\" stroke-width=\".45\" opacity=\".55\"/><path d=\"M-7.2 -5.55C-7.6 -10.175 -4.8 -14.8 -0.8 -18.13\" fill=\"none\" stroke=\"#fff\" stroke-width=\".9\" opacity=\".7\" stroke-linecap=\"round\"/><path d=\"M0 0C-8.4 -3.7 -8.8 -11.47 -0.8 -18.5C8.8 -11.47 8.4 -3.7 0 0Z\" fill=\"none\" stroke=\"#b94b77\" stroke-width=\".5\" stroke-opacity=\".8\"/></g><g transform=\"translate(0 3) rotate(30)\" opacity=\"1\"><path d=\"M0 0C-8.4 -3.7 -8.8 -11.47 0.8 -18.5C-1.2000000000000002 -12.95 -1.2 -5.55 0 0Z\" fill=\"url(#oL1v)\"/><path d=\"M0 0C8.4 -3.7 8.8 -11.47 0.8 -18.5C2.0 -12.95 1.2 -5.55 0 0Z\" fill=\"url(#oL2v)\"/><path d=\"M0 -1C-2.8 -6.475 -3.2 -12.025 -0.07999999999999996 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-1.4 -6.475 -1.6 -12.025 0.32000000000000006 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C1.4 -6.475 1.6 -12.025 1.12 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C2.8 -6.475 3.2 -12.025 1.52 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C0.24 -7.4 0.5599999999999999 -12.95 0.8 -17.575\" fill=\"none\" stroke=\"#c8507e\" stroke-width=\".45\" opacity=\".55\"/><path d=\"M-7.2 -5.55C-7.6 -10.175 -4.8 -14.8 0.8 -18.13\" fill=\"none\" stroke=\"#fff\" stroke-width=\".9\" opacity=\".7\" stroke-linecap=\"round\"/><path d=\"M0 0C-8.4 -3.7 -8.8 -11.47 0.8 -18.5C8.8 -11.47 8.4 -3.7 0 0Z\" fill=\"none\" stroke=\"#b94b77\" stroke-width=\".5\" stroke-opacity=\".8\"/></g><g transform=\"translate(0 3) rotate(52)\" opacity=\"1\"><path d=\"M0 0C-8.4 -3.7 -8.8 -11.47 1.4 -18.5C-0.9000000000000001 -12.95 -1.2 -5.55 0 0Z\" fill=\"url(#oL1v)\"/><path d=\"M0 0C8.4 -3.7 8.8 -11.47 1.4 -18.5C2.3 -12.95 1.2 -5.55 0 0Z\" fill=\"url(#oL2v)\"/><path d=\"M0 -1C-2.8 -6.475 -3.2 -12.025 0.45999999999999996 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-1.4 -6.475 -1.6 -12.025 0.86 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C1.4 -6.475 1.6 -12.025 1.6600000000000001 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C2.8 -6.475 3.2 -12.025 2.06 -16.650000000000002\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C0.42 -7.4 0.9799999999999999 -12.95 1.4 -17.575\" fill=\"none\" stroke=\"#c8507e\" stroke-width=\".45\" opacity=\".55\"/><path d=\"M-7.2 -5.55C-7.6 -10.175 -4.8 -14.8 1.4 -18.13\" fill=\"none\" stroke=\"#fff\" stroke-width=\".9\" opacity=\".7\" stroke-linecap=\"round\"/><path d=\"M0 0C-8.4 -3.7 -8.8 -11.47 1.4 -18.5C8.8 -11.47 8.4 -3.7 0 0Z\" fill=\"none\" stroke=\"#b94b77\" stroke-width=\".5\" stroke-opacity=\".8\"/></g><g transform=\"translate(0 5) rotate(-16)\" opacity=\"1\"><path d=\"M0 0C-8.61 -3.6 -9.02 -11.16 -0.6 -18C-1.94 -12.6 -1.2299999999999998 -5.3999999999999995 0 0Z\" fill=\"url(#oL1v)\"/><path d=\"M0 0C8.61 -3.6 9.02 -11.16 -0.6 -18C1.3399999999999999 -12.6 1.2299999999999998 -5.3999999999999995 0 0Z\" fill=\"url(#oL2v)\"/><path d=\"M0 -1C-2.8699999999999997 -6.3 -3.28 -11.700000000000001 -1.3599999999999999 -16.2\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-1.4349999999999998 -6.3 -1.64 -11.700000000000001 -0.95 -16.2\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C1.4349999999999998 -6.3 1.64 -11.700000000000001 -0.13000000000000006 -16.2\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C2.8699999999999997 -6.3 3.28 -11.700000000000001 0.2799999999999999 -16.2\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-0.18 -7.2 -0.42 -12.6 -0.6 -17.099999999999998\" fill=\"none\" stroke=\"#c8507e\" stroke-width=\".45\" opacity=\".55\"/><path d=\"M-7.38 -5.3999999999999995C-7.789999999999999 -9.9 -4.919999999999999 -14.4 -0.6 -17.64\" fill=\"none\" stroke=\"#fff\" stroke-width=\".9\" opacity=\".7\" stroke-linecap=\"round\"/><path d=\"M0 0C-8.61 -3.6 -9.02 -11.16 -0.6 -18C9.02 -11.16 8.61 -3.6 0 0Z\" fill=\"none\" stroke=\"#b94b77\" stroke-width=\".5\" stroke-opacity=\".8\"/></g><g transform=\"translate(0 5) rotate(16)\" opacity=\"1\"><path d=\"M0 0C-8.61 -3.6 -9.02 -11.16 0.6 -18C-1.3399999999999999 -12.6 -1.2299999999999998 -5.3999999999999995 0 0Z\" fill=\"url(#oL1v)\"/><path d=\"M0 0C8.61 -3.6 9.02 -11.16 0.6 -18C1.94 -12.6 1.2299999999999998 -5.3999999999999995 0 0Z\" fill=\"url(#oL2v)\"/><path d=\"M0 -1C-2.8699999999999997 -6.3 -3.28 -11.700000000000001 -0.2799999999999999 -16.2\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-1.4349999999999998 -6.3 -1.64 -11.700000000000001 0.13000000000000006 -16.2\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C1.4349999999999998 -6.3 1.64 -11.700000000000001 0.95 -16.2\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C2.8699999999999997 -6.3 3.28 -11.700000000000001 1.3599999999999999 -16.2\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C0.18 -7.2 0.42 -12.6 0.6 -17.099999999999998\" fill=\"none\" stroke=\"#c8507e\" stroke-width=\".45\" opacity=\".55\"/><path d=\"M-7.38 -5.3999999999999995C-7.789999999999999 -9.9 -4.919999999999999 -14.4 0.6 -17.64\" fill=\"none\" stroke=\"#fff\" stroke-width=\".9\" opacity=\".7\" stroke-linecap=\"round\"/><path d=\"M0 0C-8.61 -3.6 -9.02 -11.16 0.6 -18C9.02 -11.16 8.61 -3.6 0 0Z\" fill=\"none\" stroke=\"#b94b77\" stroke-width=\".5\" stroke-opacity=\".8\"/></g><g transform=\"translate(0 6) rotate(0)\" opacity=\"1\"><path d=\"M0 0C-9.450000000000001 -3.8000000000000003 -9.9 -11.78 0.4 -19C-1.6 -13.299999999999999 -1.3499999999999999 -5.7 0 0Z\" fill=\"url(#oL1v)\"/><path d=\"M0 0C9.450000000000001 -3.8000000000000003 9.9 -11.78 0.4 -19C2.0 -13.299999999999999 1.3499999999999999 -5.7 0 0Z\" fill=\"url(#oL2v)\"/><path d=\"M0 -1C-3.15 -6.6499999999999995 -3.6 -12.35 -0.54 -17.1\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C-1.575 -6.6499999999999995 -1.8 -12.35 -0.08999999999999997 -17.1\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C1.575 -6.6499999999999995 1.8 -12.35 0.81 -17.1\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C3.15 -6.6499999999999995 3.6 -12.35 1.26 -17.1\" fill=\"none\" stroke=\"#d0608c\" stroke-width=\".3\" opacity=\".45\"/><path d=\"M0 -1C0.12 -7.6000000000000005 0.27999999999999997 -13.299999999999999 0.4 -18.05\" fill=\"none\" stroke=\"#c8507e\" stroke-width=\".45\" opacity=\".55\"/><path d=\"M-8.1 -5.7C-8.549999999999999 -10.450000000000001 -5.3999999999999995 -15.200000000000001 0.4 -18.62\" fill=\"none\" stroke=\"#fff\" stroke-width=\".9\" opacity=\".7\" stroke-linecap=\"round\"/><path d=\"M0 0C-9.450000000000001 -3.8000000000000003 -9.9 -11.78 0.4 -19C9.9 -11.78 9.450000000000001 -3.8000000000000003 0 0Z\" fill=\"none\" stroke=\"#b94b77\" stroke-width=\".5\" stroke-opacity=\".8\"/></g><path d=\"M-6 7C-3 9.5 3 9.5 6 7C4 10 2 10.6 0 10.6C-2 10.6 -4 10 -6 7Z\" fill=\"url(#oLgv)\" stroke=\"#2b6528\" stroke-width=\".45\"/><g fill=\"#fff6c8\"><path d=\"M-17 -20l.9 2.4 2.4.9-2.4.9-.9 2.4-.9-2.4-2.4-.9 2.4-.9z\"/><path d=\"M15 -24l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z\"/></g></g><g class=\"o-lantern\"><path d=\"M183 171C185 176 188 181 190 183\" fill=\"none\" stroke=\"#7a5a2a\" stroke-width=\".8\"/> <g transform=\"translate(190 199) scale(1.35)\"><path d=\"M0-12L9-4L6 8L-6 8L-9-4Z\" fill=\"#ffe9a8\" stroke=\"#b8862a\" stroke-width=\".8\"/> <path d=\"M0-12L4-4L3 8M0-12L-4-4L-3 8M-9-4H9\" fill=\"none\" stroke=\"#b8862a\" stroke-width=\".5\"/><path d=\"M-9-4L-4-4L-6 8Z\" fill=\"#f7a8c4\" opacity=\".85\"/><path d=\"M9-4L4-4L6 8Z\" fill=\"#9fd3f7\" opacity=\".85\"/> <circle cx=\"0\" cy=\"1\" r=\"3.2\" fill=\"#ffd34d\" opacity=\".75\"/><path d=\"M-5 8l-2 8M-2 8l-1 10M2 8l1 10M5 8l2 8\" stroke=\"#f08bb0\" stroke-width=\"1\" stroke-linecap=\"round\"/></g></g>", "paris": "<g class=\"o-beret\"><defs><radialGradient id=\"oBr\" cx=\".38\" cy=\".3\" r=\".8\"><stop offset=\"0\" stop-color=\"#e8505a\"/><stop offset=\".7\" stop-color=\"#c22a3a\"/><stop offset=\"1\" stop-color=\"#8e1726\"/></radialGradient></defs> <path d=\"M118 92C114 80 128 66 156 64C186 62 210 72 212 86C214 96 200 100 180 98C160 97 140 99 128 100C122 100 119 97 118 92Z\" fill=\"url(#oBr)\" stroke=\"#7a1020\" stroke-width=\"1\" transform=\"rotate(-8 165 84)\"/> <path d=\"M160 66l-1-6\" stroke=\"#8e1726\" stroke-width=\"2.4\" stroke-linecap=\"round\" transform=\"rotate(-8 165 84)\"/> <path d=\"M130 78C140 70 152 68 162 68\" fill=\"none\" stroke=\"#ff9aa2\" stroke-width=\"2.4\" stroke-linecap=\"round\" opacity=\".5\" filter=\"url(#oBl1)\" transform=\"rotate(-8 165 84)\"/> <path d=\"M120 96C140 102 186 100 210 90\" fill=\"none\" stroke=\"#3a2a3a\" stroke-opacity=\".2\" stroke-width=\"3\" filter=\"url(#oBl1)\"/></g><g class=\"o-pearls\"><circle cx=\"118.0\" cy=\"168.0\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"122.9\" cy=\"172.2\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"127.9\" cy=\"176.2\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"132.8\" cy=\"179.9\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"137.8\" cy=\"183.2\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"142.7\" cy=\"186.0\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"147.6\" cy=\"188.1\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"152.6\" cy=\"189.4\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"157.5\" cy=\"190.0\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"162.5\" cy=\"189.8\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"167.4\" cy=\"188.7\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"172.4\" cy=\"186.9\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"177.3\" cy=\"184.3\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"182.2\" cy=\"181.1\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"187.2\" cy=\"177.3\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"192.1\" cy=\"173.1\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"197.1\" cy=\"168.6\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/><circle cx=\"202.0\" cy=\"164.0\" r=\"2.6\" fill=\"url(#oPl)\" stroke=\"#c9bfb4\" stroke-width=\".4\"/></g>", "bow": "<g class=\"o-bow\" transform=\"translate(124 94) rotate(-18) scale(1.45)\"><defs><linearGradient id=\"oBw\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#f9a9c4\"/><stop offset=\"1\" stop-color=\"#e0668f\"/></linearGradient></defs> <path d=\"M0 0C-6-8-18-12-20-4C-22 4-12 8 0 2Z\" fill=\"url(#oBw)\" stroke=\"#b8466e\" stroke-width=\".7\"/><path d=\"M0 0C6-8 18-12 20-4C22 4 12 8 0 2Z\" fill=\"url(#oBw)\" stroke=\"#b8466e\" stroke-width=\".7\"/> <path d=\"M-3 2L-9 13L-4 12L-2 15L1 3Z\" fill=\"#ec7fa5\" stroke=\"#b8466e\" stroke-width=\".6\"/><path d=\"M3 2L9 13L4 12L2 15L-1 3Z\" fill=\"#ec7fa5\" stroke=\"#b8466e\" stroke-width=\".6\"/> <path d=\"M-16-5C-12-8-7-7-4-3M16-5C12-8 7-7 4-3\" fill=\"none\" stroke=\"#fff\" stroke-width=\"1.4\" stroke-linecap=\"round\" opacity=\".7\"/><ellipse cx=\"0\" cy=\"1\" rx=\"4\" ry=\"4.4\" fill=\"#e45c8d\" stroke=\"#b8466e\" stroke-width=\".7\"/></g>", "beach": "<g class=\"o-shades\"><defs><linearGradient id=\"oLn\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#3b2a52\" stop-opacity=\".9\"/><stop offset=\"1\" stop-color=\"#b0567e\" stop-opacity=\".75\"/></linearGradient></defs> <path d=\"M126 113L111 108M193 113L209 108\" stroke=\"#c99a2e\" stroke-width=\"2\" stroke-linecap=\"round\"/> <circle cx=\"138\" cy=\"121.5\" r=\"13\" fill=\"url(#oLn)\" stroke=\"#c99a2e\" stroke-width=\"2.2\"/><circle cx=\"181\" cy=\"121.5\" r=\"13\" fill=\"url(#oLn)\" stroke=\"#c99a2e\" stroke-width=\"2.2\"/> <path d=\"M151 119.5Q159.5 114 168 119.5\" fill=\"none\" stroke=\"#c99a2e\" stroke-width=\"2.2\"/><path d=\"M131 115q3-3 7-3M174 115q3-3 7-3\" stroke=\"#fff\" stroke-width=\"2\" stroke-linecap=\"round\" opacity=\".7\" fill=\"none\"/></g>"};
    var OUTFITS = [
        { k: 'avurudu', name: 'Avurudu erabadu flowers', season: [4] },
        { k: 'vesak', name: 'Vesak lotus & lantern', season: [5] },
        { k: 'monsoon', name: 'Monsoon rain hat', season: [6, 7, 8, 9] },
        { k: 'bow', name: 'Pink bow', free: true },
        { k: 'spa', name: 'Spa hair towel', points: 350 },
        { k: 'mask', name: 'Sheet mask', points: 500 },
        { k: 'beach', name: 'Sunglasses', points: 800 },
        { k: 'paris', name: 'Beret & pearls', points: 1800 }
    ];

    /* ---------- extra wardrobe outfits (drawn on the cat's own 70-340 drawing grid) ---------- */
    (function () {
        function P(d, f, s, w) { return '<path d="' + d + '" fill="' + (f || 'none') + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (w || 1.2) + '" stroke-linejoin="round" stroke-linecap="round"' : '') + '/>'; }
        function E(x, y, rx, ry, f, s, w) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + (s ? ' stroke="' + s + '" stroke-width="' + (w || 1) + '"' : '') + '/>'; }
        function C5(x, y, r, c, m) { var o = ''; for (var k = 0; k < 5; k++) o += E((x + r * Math.cos(k * 1.2566)).toFixed(1), (y + r * Math.sin(k * 1.2566)).toFixed(1), r * .85, r * .85, c, '#a8707c', .6); return o + E(x, y, r * .6, r * .6, m || '#f2a81d'); }
        function star(x, y, r, f) { var p = []; for (var k = 0; k < 10; k++) { var q = k % 2 ? r * .46 : r; p.push((x + q * Math.sin(k * .6283)).toFixed(1) + ' ' + (y - q * Math.cos(k * .6283)).toFixed(1)); } return P('M' + p.join('L') + 'Z', f, '#c99316', .8); }
        function bow(x, y, z, c, o) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + z + ')">' + P('M0 0L18 -12Q26 0 18 12ZM0 0L-18 -12Q-26 0 -18 12Z', c, o, 1.4) + E(0, 0, 5, 6, c, o, 1.4) + '</g>'; }
        function heart(x, y, z, c) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + z + ')">' + P('M0 9C-16 -2 -9 -14 0 -6C9 -14 16 -2 0 9Z', c, '#a01f4a', 1.2) + '</g>'; }
        function band(c, w) { return P('M113 91Q160 52 207 91', null, c, w || 4); }
        var i, a = {};
        var crown = P('M112 92Q160 56 208 92', null, '#4f8a3a', 3);
        [[115, 89, '#e86b93'], [130, 79, '#fbd3dd'], [145, 74, '#f6a27c'], [160, 72, '#e86b93'], [175, 74, '#fbd3dd'], [190, 79, '#f6a27c'], [205, 89, '#e86b93']].forEach(function (f) { crown += C5(f[0], f[1], 5, f[2], f[2]); });
        a.n1 = crown;
        a.n3 = P('M138 80C128 62 126 42 135 42C145 42 149 62 148 76ZM172 76C175 60 183 45 191 48C198 52 190 70 182 80Z', '#ffd3e0', '#c97a93') + P('M139 72C133 60 132 49 136 49C141 49 143 62 143 72ZM177 71C180 61 184 54 188 55C191 58 185 68 181 73Z', '#f79db8') + P('M112 93Q160 54 208 93L203 101Q160 68 117 101Z', '#ffc4d6', '#c97a93');
        a.n4 = star(178, 93, 6, '#ffd75a') + star(121, 141, 8, '#ffd75a') + star(202, 138, 6.5, '#ffd75a');
        a.n8 = P('M139 82L163 40L184 80Q162 90 139 82Z', '#69b7ee', '#2f78b5') + E(163, 40, 6, 6, '#ff82ad', '#c2457a') + E(156, 66, 2.5, 2.5, '#ffe16b') + E(170, 72, 2.5, 2.5, '#ff9fc0') + E(163, 56, 2.5, 2.5, '#fff') + P('M138 82Q162 93 185 80', null, '#fff', 4);
        a.n10 = P('M113 101L139 84M126 93L130 80', null, '#7a4a30', 2.4) + C5(127, 79, 5, '#ffd3e2', '#e8668f') + C5(142, 84, 5.5, '#ffbdd3', '#e8668f') + C5(118, 96, 5, '#ffd3e2', '#e8668f');
        var horns = 'M142 78L134 60L126 42M134 60L120 55M130 51L139 42M178 78L186 60L194 42M186 60L200 55M190 51L181 42';
        a.n16 = P(horns, null, '#5e3b22', 7) + P(horns, null, '#a8713f', 4.6) + band('#c22d40', 5) + E(153, 73, 8, 4, '#3f9b52', '#23632f') + E(167, 73, 8, 4, '#3f9b52', '#23632f') + E(160, 74, 4, 4, '#e23b4a', '#8f1622');
        a.n17 = P('M127 87L109 74L118 73L114 62L127 69L134 60L135 77ZM132 89L149 76L149 86L162 87L151 94L156 102L140 97Z', '#2f8a4a', '#185a2b') + E(128, 85, 5, 5, '#e0303f', '#8f1622') + E(137, 87, 5, 5, '#e0303f', '#8f1622') + E(131, 93, 5, 5, '#e0303f', '#8f1622');
        a.n19 = P('M108 97Q160 62 212 97', null, '#8b6bbd', 3.5) + P('M125 80Q160 66 195 80Q200 105 174 101Q160 92 146 101Q120 105 125 80Z', '#cdb6f2', '#8b6bbd', 1.6) + P('M133 87q8 7 16 0M171 87q8 7 16 0', null, '#57407f', 2);
        var frame = P('M154 118q5.5 -5 11 0M122 119L108 113M197 119L211 113', null, '#b8862b', 2.6);
        a.n21 = E(138, 121, 16, 15, 'rgba(200,230,255,.18)', '#b8862b', 2.8) + E(181, 121, 16, 15, 'rgba(200,230,255,.18)', '#b8862b', 2.8) + frame;
        var cu = ''; [138, 181].forEach(function (x) { cu += E(x, 121, 15, 14, '#dff2bd', '#4f8f3a', 2.6) + E(x, 121, 7.5, 7, '#eef8d8'); for (i = 0; i < 6; i++) cu += E((x + 5 * Math.cos(i * 1.047)).toFixed(1), (121 + 5 * Math.sin(i * 1.047)).toFixed(1), 1.1, 1.8, '#b9d68a'); }); a.n22 = cu;
        function fly(x, y, c) { return E(x - 6, y - 4, 6.5, 6, c, '#6a4a7a') + E(x + 6, y - 4, 6.5, 6, c, '#6a4a7a') + E(x - 5, y + 5, 4.5, 4.5, c, '#6a4a7a') + E(x + 5, y + 5, 4.5, 4.5, c, '#6a4a7a') + P('M' + x + ' ' + (y - 6) + 'v13M' + (x - 4) + ' ' + (y - 11) + 'L' + x + ' ' + (y - 6) + 'l4 -5', null, '#4a3340', 1.6); }
        a.n25 = fly(127, 90, '#8fd0f5') + fly(166, 76, '#c5a6f3') + fly(197, 92, '#f7a8d0');
        a.n27 = P('M130 82Q146 62 153 45L175 27L171 46Q180 66 192 81Q160 69 130 82Z', '#4b3b92', '#2a1f5c') + P('M121 88Q160 64 201 87Q162 78 121 88Z', '#5c4aac', '#2a1f5c', 3) + star(153, 66, 5, '#ffd75a') + star(169, 52, 4, '#ffd75a') + star(176, 71, 3.5, '#ffd75a');
        a.n28 = P('M121 90Q119 57 160 54Q201 57 199 90Q160 70 121 90Z', '#2e2b33', '#111014') + P('M125 83Q160 62 195 83', null, '#e8b52f', 2.6) + star(160, 63, 7, '#f4c63d') + P('M122 93L206 141', null, '#24222a', 2.2) + E(181, 121, 14, 13, '#24222a', '#0d0c10');
        a.n30 = P('M113 108Q138 101 160 117Q182 101 206 108Q201 141 176 133L160 127L144 133Q119 141 113 108Z', '#2aa6a0', '#14615e', 1.6) + E(138, 121, 12, 10, '#f3f4f6', '#14615e') + E(181, 121, 12, 10, '#f3f4f6', '#14615e') + P('M129 122q9 6 18 0M172 122q9 6 18 0', null, '#5b4638', 2.2) + bow(160, 168, .5, '#ffd34e', '#a87a10') + star(160, 168, 6, '#fff');
        a.n34 = P('M132 80Q129 49 147 52Q160 62 173 52Q191 49 188 80Z', '#a86c3b', '#5e3a1c') + P('M134 74Q160 64 186 74', null, '#4d2c17', 5) + star(160, 69, 5.5, '#f4c63d') + P('M106 80Q116 100 160 82Q204 100 214 80Q196 86 187 79Q160 68 133 79Q124 86 106 80Z', '#b97c48', '#5e3a1c');
        a.n37 = band('#e2466f') + P('M138 75Q130 60 136 50M182 75Q190 60 184 50', null, '#e2466f', 2.2) + heart(136, 46, 1, '#f2557f') + heart(184, 46, 1, '#f2557f') + heart(160, 172, .75, '#f2557f');
        a.n39 = P('M133 80Q131 52 160 52Q189 52 187 80Q160 70 133 80Z', '#fdfcfa', '#7f8db0') + P('M132 76Q160 64 188 76L186 86Q160 74 134 86Z', '#27457e', '#172b52') + bow(160, 171, .75, '#27457e', '#172b52');
        var sp = P('M112 92Q160 58 208 92', null, '#6faa52', 3); [[117, 88, '#ffd34e'], [138, 76, '#ff9fc0'], [160, 72, '#ffffff'], [182, 76, '#b592ee'], [203, 88, '#ff9a62']].forEach(function (f) { sp += C5(f[0], f[1], 5.6, f[2]); }); a.n43 = sp;
        a.n44 = E(138, 121, 17, 14, 'rgba(32,105,135,.88)', '#f28c28', 2.6) + E(181, 121, 17, 14, 'rgba(32,105,135,.88)', '#f28c28', 2.6) + P('M154 117q5.5 -5 11 0M121 118L109 113M198 118L210 113', null, '#f28c28', 2.6) + P('M128 116l6 -5M171 116l6 -5', null, '#fff', 2) + C5(196, 84, 6.5, '#ff6f61', '#ffd34e');
        a.n47 = P('M126 87Q124 56 160 55Q196 56 194 87Q160 68 126 87Z', '#7cc56b', '#3c7a35') + E(140, 57, 11, 11, '#7cc56b', '#3c7a35') + E(180, 57, 11, 11, '#7cc56b', '#3c7a35') + E(140, 57, 6, 6, '#fff') + E(180, 57, 6, 6, '#fff') + E(140, 58, 3.2, 3.2, '#20301c') + E(180, 58, 3.2, 3.2, '#20301c') + P('M150 68q10 7 20 0', null, '#3c7a35', 2);
        a.n49 = star(138, 122, 23, '#d9459b') + star(181, 122, 23, '#d9459b') + P('M153 119q6.5 -7 13 0', null, '#d9459b', 3) + E(138, 123, 10, 9, '#8fc8ef', '#8a2a63') + E(181, 123, 10, 9, '#8fc8ef', '#8a2a63');
        a.n50 = P('M147 77L173 77L169 92L151 92Z', '#c98a55', '#7a4a24') + E(160, 76, 17, 7, '#ffb6d0', '#c25c86') + E(160, 68, 13, 7, '#ffb6d0', '#c25c86') + E(160, 61, 8.5, 6, '#ffb6d0', '#c25c86') + E(160, 53, 5, 5, '#e23b50', '#8f1622');
        a.n51 = bow(128, 86, .8, '#ff9fc0', '#c2457a') + bow(192, 86, .8, '#ff9fc0', '#c2457a') + E(128, 86, 2, 2, '#fff') + E(192, 86, 2, 2, '#fff');
        a.n57 = '<ellipse cx="160" cy="52" rx="29" ry="8" fill="none" stroke="#f2c14e" stroke-width="5"/><ellipse cx="160" cy="51" rx="29" ry="7" fill="none" stroke="#fff0b8" stroke-width="1.6"/>' + bow(160, 171, .7, '#fff6fa', '#d99ab5');
        /* [number, name, points needed; 0 = free for everyone] */
        [[4, 'Star pimple patches', 0], [17, 'Christmas holly clip', 0], [19, 'Sleep mask', 0], [25, 'Butterfly clips', 0], [43, 'Spring flowers', 0], [50, 'Cupcake clip', 0], [51, 'Twin ribbon bows', 0],
         [22, 'Cucumber spa slices', 50], [21, 'Round reading glasses', 100], [44, 'Beach day', 150], [30, 'Superhero mask', 200], [39, 'Sailor', 250], [10, 'Cherry blossom hairpin', 300], [49, 'Pop star', 400],
         [16, 'Reindeer antlers', 600], [37, 'Valentine’s hearts', 700], [8, 'Birthday party hat', 900], [47, 'Froggy hat', 1000], [34, 'Cowboy', 1100], [3, 'Bunny spa headband', 1200], [28, 'Pirate captain', 1300], [27, 'Wizard night', 1400], [57, 'Little angel', 1600], [1, 'Rose flower crown', 2000]
        ].forEach(function (o) { var k = 'n' + o[0]; OF_FRAG[k] = a[k]; OUTFITS.push(o[2] ? { k: k, name: o[1], points: o[2] } : { k: k, name: o[1], free: true }); });
    })();
    /* free outfits first (bow, then this month's, then other seasons), points outfits underneath */
    (function () { var m = new Date().getMonth() + 1; function rank(o) { return o.free ? 0 : o.points ? 3 : o.season.indexOf(m) >= 0 ? 1 : 2; } OUTFITS.sort(function (a, b) { return rank(a) - rank(b) || (a.points || 0) - (b.points || 0); }); })();

    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    function ofBy(k) { return OUTFITS.find(function (o) { return o.k === k; }) || null; }
    function month() { return new Date().getMonth() + 1; }
    function seasonal() { var m = month(); var o = OUTFITS.find(function (x) { return x.season && x.season.indexOf(m) >= 0; }); return o ? o.k : null; }
    var BASE_CAT = null, HEAD_END = -1, ofN = 0;
    function baseCat() {
        if (BASE_CAT) return BASE_CAT;
        var s = (C() && C().svg) || ''; if (!s) return '';
        var ids = ['nwcB', 'nwcT', 'nwcL', 'nwcH'], i = 0;
        s = s.replace(/<image class="" /g, function (m) { return i < 4 ? '<image id="' + ids[i++] + '" class="" ' : m; });
        var at = s.indexOf('<g class="c-head">'); if (at < 0) return s;
        var d = 0, re = /<g[\s>]|<\/g>/g, m; re.lastIndex = at;
        while ((m = re.exec(s))) { d += m[0].charAt(1) === '/' ? -1 : 1; if (d === 0) { HEAD_END = m.index; break; } }
        BASE_CAT = s; return s;
    }
    /* the cat drawing wearing an outfit (each copy gets its own ids so several cats can be on the page at once) */
    function outfitSvg(k) {
        var s = baseCat(); if (!s || !k || !OF_FRAG[k] || HEAD_END < 0) return (C() && C().svg) || '';
        s = s.slice(0, HEAD_END) + OF_FRAG[k] + s.slice(HEAD_END);
        var gt = s.indexOf('>') + 1; s = s.slice(0, gt) + OF_DEFS + s.slice(gt);
        var n = ++ofN;
        return s.replace(/(id="|url\(#|href="#)(o[A-Za-z0-9]+|nwc[A-Z])(?=["\)])/g, function (m, a, b) { return a + b + '_' + n; });
    }
    function dressedPic(k, mood, size) { var d = el('span', 'nwx-cat ' + (mood ? 'm-' + mood : '')); d.style.width = d.style.height = (size || 64) + 'px'; d.innerHTML = k ? outfitSvg(k) : ((C() && C().svg) || ''); return d; }

    function wardrobe() { var w = store('nw_outfit'); if (!w || typeof w !== 'object') w = { pick: null, auto: true, got: [] }; if (!Array.isArray(w.got)) w.got = []; return w; }
    function saveWardrobe(w) { store('nw_outfit', w); if (me()) api('prefs', { outfit: w }); dressCat(); }
    function wearing() {
        var w = wardrobe();
        if (w.pick === 'none') return null;
        if (w.pick && ofBy(w.pick) && owned(w.pick, w)) return w.pick;
        return w.auto !== false ? seasonal() : null;
    }
    function owned(k, w, pts) {
        var o = ofBy(k); if (!o) return false; w = w || wardrobe();
        if (o.free || w.got.indexOf(k) >= 0) return true;
        if (o.season && o.season.indexOf(month()) >= 0) return true;
        if (o.points && pts != null && pts >= o.points) return true;
        return false;
    }
    /* the floating Newria AI cat and the cat in the chat wear the outfit */
    var lastDress = undefined;
    function dressCat(force) {
        var k = wearing(); if (!force && k === lastDress) return; lastDress = k;
        var src = k ? outfitSvg(k) : ((C() && C().svg) || ''); if (!src) return;
        var tmp = document.createElement('div'); tmp.innerHTML = src; var fresh = tmp.querySelector('svg'); if (!fresh) return;
        document.querySelectorAll('#nwAi svg.nwcat, .ai-head svg.nwcat').forEach(function (sv) { sv.innerHTML = fresh.innerHTML; });
    }

    async function myPoints() { if (!me()) return null; try { var r = await api('orders', { action: 'points' }); return r && r.ok ? Math.max(r.reached || 0, r.points || 0) : null; } catch (e) { return null; } }
    function statusOf(o, w, pts) {
        var m = month();
        if (o.free) return ['Free for everyone', 'free'];
        if (o.season) {
            if (o.season.indexOf(m) >= 0) return ['Free this month', 'free'];
            if (w.got.indexOf(o.k) >= 0) return ['Yours to keep', 'free'];
            return ['Free in ' + (o.season.length > 1 ? MONTHS[o.season[0] - 1] + ' to ' + MONTHS[o.season[o.season.length - 1] - 1] : MONTHS[o.season[0] - 1]), ''];
        }
        if (owned(o.k, w, pts)) return ['Unlocked', 'free'];
        return ['🔒 Reach ' + o.points + ' points', 'lock'];
    }
    async function openWardrobe(sel) {
        var w = wardrobe(), pts = await myPoints(), cur = wearing();
        /* seasonal outfits collected in their season, and outfits unlocked with points, stay in the wardrobe */
        var changed = false;
        OUTFITS.forEach(function (o) { if (w.got.indexOf(o.k) < 0 && !o.free && owned(o.k, w, pts)) { w.got.push(o.k); changed = true; } });
        if (changed) { store('nw_outfit', w); if (me()) api('prefs', { outfit: w }); }
        sel = sel || cur || 'bow';
        var b = open('Newria AI wardrobe', 'Dress up Newria AI. It wears your outfit on the website.');
        var o = ofBy(sel), st = statusOf(o, w, pts), hero = el('div', 'x-card nw-wd-hero'), t = el('div');
        var cn = String(store('nw_catname') || '').trim().slice(0, 20) || 'Newria AI';   /* the name the customer gave Newria AI */
        var heroSub = sel === cur ? cn + ' is wearing this now.' : (owned(sel, w, pts) ? 'Tap “Wear this outfit” to put it on.' : (o.points ? 'Unlocks when you reach ' + o.points + ' points.' : st[0] + '.'));
        t.append(el('b', '', o.name), el('small', '', heroSub)); hero.append(dressedPic(sel, '', 110), t); b.append(hero);
        var heroBtns = el('div', 'nwx-btns nw-wd-hbtns'); hero.append(heroBtns);   /* Wear this outfit and No outfit sit with the outfit's name */
        var g = el('div', 'nw-wd-grid');
        OUTFITS.forEach(function (x) {
            var s = statusOf(x, w, pts), c = el('button', 'nw-wd-t' + (x.k === sel ? ' on' : '') + (s[1] === 'lock' ? ' locked' : '')); c.type = 'button';
            c.setAttribute('aria-pressed', x.k === sel ? 'true' : 'false'); c.setAttribute('aria-label', x.name + ', ' + s[0]);
            if (x.k === cur) c.append(el('span', 'wear', 'Wearing'));
            c.append(dressedPic(x.k, '', 78), el('span', 'nm', x.name), el('span', 'st ' + s[1], s[0]));
            c.onclick = function () { openWardrobe(x.k); }; g.append(c);
        });
        var gc = el('div', 'x-card'); gc.append(g); b.append(gc);
        var a = el('label', 'x-card nw-wd-auto'), cb = el('input'); cb.type = 'checkbox'; cb.checked = w.auto !== false && !w.pick;
        cb.onchange = function () { var q = wardrobe(); if (cb.checked) { q.auto = true; q.pick = null; } else { q.auto = false; q.pick = wearing() || 'none'; } saveWardrobe(q); openWardrobe(sel); };
        a.append(el('span', '', 'Change outfits with the seasons automatically'), cb, el('span', 'nw-wd-sw')); b.append(a);
        var r = heroBtns;
        var wear = btn(sel === cur ? 'Wearing now' : 'Wear this outfit', function () { var q = wardrobe(); q.pick = sel; q.auto = false; if (q.got.indexOf(sel) < 0 && !ofBy(sel).free) q.got.push(sel); saveWardrobe(q); openWardrobe(sel); });
        if (sel === cur || !owned(sel, w, pts)) wear.disabled = true;
        r.append(wear, btn('No outfit', function () { var q = wardrobe(); q.pick = 'none'; q.auto = false; saveWardrobe(q); openWardrobe(sel); }, 'alt'));
        var sec = document.getElementById('nwWardrobe'); if (sec) renderWardrobe();
    }
    function renderWardrobe() {
        if (!me()) { var o = document.getElementById('nwWardrobe'); if (o) o.remove(); return; }
        var sec = profileCard('nwWardrobe', ['nwCatName', 'nwBadges', 'nwPoints']); if (!sec) return;
        head(sec, 'Newria AI wardrobe', 'Dress up Newria AI. It wears your outfit on the website.');
        var k = wearing(), row = el('div', 'nw-wd-row'), t = el('div');
        t.append(el('b', '', k ? ofBy(k).name : 'No outfit'), el('small', '', k ? (String(store('nw_catname') || '').trim().slice(0, 20) || 'Newria AI') + ' is wearing this now.' : 'Pick an outfit for Newria AI.'));
        row.append(dressedPic(k, '', 72), t); sec.append(row);
        var show = el('div', 'nw-wd-show');
        /* just six to tempt: three free, then three points outfits */
        OUTFITS.filter(function (o) { return !o.points; }).slice(0, 3).concat(OUTFITS.filter(function (o) { return o.points; }).slice(-3)).forEach(function (o) {
            var c = el('button'); c.type = 'button';
            c.append(dressedPic(o.k, '', 64), el('span', '', o.name), el('small', '', o.points ? o.points + ' points' : 'Free'));
            c.onclick = function () { openWardrobe(o.k); }; show.append(c);
        });
        sec.append(show);
        var r = el('div', 'nwx-btns'); r.append(btn('Open wardrobe', function () { openWardrobe(); })); sec.append(r);
    }
    async function syncWardrobe() {
        if (!me()) return;
        var r = await api('prefs'); var local = store('nw_outfit');
        if (r && r.outfit && typeof r.outfit === 'object') store('nw_outfit', r.outfit);
        else if (local) api('prefs', { outfit: local });
        if (r && Array.isArray(r.found)) { var f = foundList(); r.found.forEach(function (x) { if (f.indexOf(x) < 0) f.push(x); }); store('nw_found', f); if (f.length > r.found.length) api('prefs', { found: f }); }
        else if (foundList().length) api('prefs', { found: foundList() });
        dressCat(true);
    }

    /* ---------- hidden limited stickers ---------- */
    var LIMITED = [
        { id: 'dec-gift', m: 12, art: 'gift', k: 'bow', mood: 'love', cap: 'A gift for you 🎁', bg: '#ffe9f1', where: 'skincare' },
        { id: 'dec-merry', m: 12, art: 'selfie', k: 'beach', mood: 'laugh', cap: 'Holiday selfie 📸', bg: '#ffe3ec', where: 'home' },
        { id: 'dec-hoho', m: 12, art: 'glass', k: '', mood: 'wink', cap: 'Glass skin club', bg: '#f1e9ff', where: 'makeup' },
        { id: 'dec-jingle', m: 12, art: 'mirror', k: '', mood: 'happy', cap: 'Hello, gorgeous 💕', bg: '#fdf2f7', where: 'brand' },
        { id: 'dec-mistletoe', m: 12, art: 'besties', k: 'mask', mood: 'love', cap: 'Bestie routine', bg: '#ffe3ec', where: 'learn' },
        { id: 'dec-glow', m: 12, art: 'holo', k: '', mood: 'excited', cap: 'Holo glow', bg: '#e8f4ff', where: 'profile' },
        { id: 'jan-glow', m: 1, k: 'beach', mood: 'wink', cap: 'New year, new glow ✨', bg: '#fff6d6', where: 'skincare' },
        { id: 'feb-pink', m: 2, k: 'bow', mood: 'kiss', cap: 'Pretty in pink 🎀', bg: '#ffe3ec', where: 'makeup' },
        { id: 'mar-selfcare', m: 3, k: 'spa', mood: 'purr', cap: 'Self care day 🧖‍♀️', bg: '#f3ecff', where: 'learn' },
        { id: 'apr-avurudu', m: 4, k: 'avurudu', mood: 'love', cap: 'Happy Avurudu! 🌺', bg: '#fff0e0', where: 'home' },
        { id: 'may-vesak', m: 5, k: 'vesak', mood: 'purr', cap: 'Happy Vesak 🪷', bg: '#fdf3e1', where: 'home' },
        { id: 'jun-mask', m: 6, k: 'mask', mood: 'sleep', cap: 'Mask night 🫧', bg: '#e8f0ff', where: 'skincare' },
        { id: 'jul-rain', m: 7, k: 'monsoon', mood: 'excited', cap: 'Rainy day glow ☔', bg: '#e3f2fb', where: 'makeup' },
        { id: 'aug-bonjour', m: 8, k: 'paris', mood: 'wink', cap: 'Bonjour, beauty 💄', bg: '#fde7e7', where: 'brand' },
        { id: 'sep-spf', m: 9, k: 'beach', mood: 'excited', cap: 'SPF ready ☀️', bg: '#fff3cf', where: 'profile' }
    ];
    function limBy(id) { return LIMITED.find(function (s) { return s.id === id; }) || null; }
    function foundList() { var f = store('nw_found'); return Array.isArray(f) ? f : []; }
    function liveNow(s) { var d = new Date(); return !s.off && s.m === d.getMonth() + 1 && (!s.day || s.day === d.getDate()); }
    /* month, page and on or off for each limited sticker can be changed in the admin dashboard */
    var LIM_DEF = LIMITED.map(function (s) { return { id: s.id, m: s.m, where: s.where }; });
    function applyStickerSettings(set) {
        LIMITED.forEach(function (s) { var d = LIM_DEF.find(function (x) { return x.id === s.id; }) || s, o = (set || {})[s.id] || {}; s.m = o.m || d.m; s.where = o.where || d.where; s.off = !!o.off; });
    }
    api('admin').then(function (r) { if (r && r.stickers) applyStickerSettings(r.stickers); });
    function lastDay() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth() + 1, 0); }
    function pageKind() {
        var p = document.querySelector('.page.active'); var id = p ? p.id : '';
        if (id === 'home') return 'home';
        if (id === 'account-profile') return 'profile';
        if (/^learn-page$|^routine-page$/.test(id)) return 'learn';
        if (/^brand-|^products-brand-/.test(id)) return 'brand';
        if (/lipcare|products-lip|brand-lip/.test(id)) return 'makeup';
        if (/skincare|^products-type-/.test(id)) return 'skincare';
        return '';
    }
    /* Limited sticker art: each December sticker has its own scene and a white cut out border (drawn on a canvas) */
    var STK_ART = (function () {
        var W = 640, SANS = 'Inter, -apple-system, "Segoe UI", Arial, sans-serif', SERIF = '"Playfair Display", Georgia, serif';
        function cv() { var c = document.createElement('canvas'); c.width = c.height = W; return c; }
        async function stkCat(k, mood) {
            var c = C(); if (!c) return null; var keep = c.svg, s;
            try { c.svg = k ? outfitSvg(k) : (baseCat() || keep); s = I2().catSvg ? I2().catSvg(mood) : c.svg; } finally { c.svg = keep; }
            return loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s));
        }
        async function drawCat(x, k, mood, X, Y, S) { var c = await stkCat(k, mood); if (c) x.drawImage(c, X, Y, S, S); }
        function star(x, cx, cy, r, n, inner) { n = n || 5; inner = inner || .45; x.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * inner : r; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); }
        function flake(x, cx, cy, r, col) { x.save(); x.strokeStyle = col || '#fff'; x.lineWidth = Math.max(1.5, r / 5); x.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.stroke(); } x.restore(); }
        function heart(x, cx, cy, s) { x.beginPath(); x.moveTo(cx, cy + s * .35); x.bezierCurveTo(cx - s * .1, cy + s * .25, cx - s * .5, cy, cx - s * .5, cy - s * .2); x.bezierCurveTo(cx - s * .5, cy - s * .55, cx - s * .05, cy - s * .6, cx, cy - s * .3); x.bezierCurveTo(cx + s * .05, cy - s * .6, cx + s * .5, cy - s * .55, cx + s * .5, cy - s * .2); x.bezierCurveTo(cx + s * .5, cy, cx + s * .1, cy + s * .25, cx, cy + s * .35); x.closePath(); }
        function gold(x, x0, y0, x1, y1) { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#b88a2e'); g.addColorStop(.3, '#f6dc8e'); g.addColorStop(.55, '#c99a3a'); g.addColorStop(.8, '#f8e6ae'); g.addColorStop(1, '#a87a22'); return g; }
        function lin(x, a, b, y0, y1) { const g = x.createLinearGradient(0, y0 || 60, 0, y1 || 580); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
        function txt(x, t, X, Y, font, fill, opt) { opt = opt || {}; x.save(); x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; if (opt.rot) { x.translate(X, Y); x.rotate(opt.rot); X = 0; Y = 0; } if (opt.max) { let s = parseFloat(font.match(/(\d+)px/)[1]); while (x.measureText(t).width > opt.max && s > 14) { s -= 2; x.font = font.replace(/\d+px/, s + 'px'); } } if (opt.glow) { x.shadowColor = opt.glow; x.shadowBlur = 18; } if (opt.stroke) { x.lineJoin = 'round'; x.lineWidth = opt.sw || 10; x.strokeStyle = opt.stroke; x.strokeText(t, X, Y); } x.fillStyle = fill; x.fillText(t, X, Y); x.restore(); }
        function pill(x, t, Y, bg, fg, font, w) { w = w || 380; x.fillStyle = bg; x.beginPath(); x.roundRect(320 - w / 2, Y - 36, w, 72, 36); x.fill(); txt(x, t, 320, Y + 1, font || ('italic 400 38px ' + SERIF), fg, { max: w - 40 }); }
        function limited(x, X, Y, rot) { x.save(); x.translate(X, Y); x.rotate(rot || 0); x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = 6; x.shadowOffsetY = 2; x.fillStyle = gold(x, -62, -18, 62, 18); x.beginPath(); x.roundRect(-64, -19, 128, 38, 19); x.fill(); x.shadowColor = 'transparent'; x.fillStyle = '#5a3d06'; x.font = '800 17px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('★ LIMITED', 0, 1); x.restore(); }
        function dieCut(art, r) {
          r = r || 14; const out = cv(), x = out.getContext('2d'), sil = cv(), s = sil.getContext('2d');
          s.drawImage(art, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#fff'; s.fillRect(0, 0, W, W);
          const sh = cv(), h = sh.getContext('2d'); for (let i = 0; i < 36; i++) { const a = i * Math.PI / 18; h.drawImage(sil, Math.cos(a) * r, Math.sin(a) * r); } h.drawImage(sil, 0, 0);
          x.save(); x.shadowColor = 'rgba(60,40,30,.28)'; x.shadowBlur = 16; x.shadowOffsetY = 6; x.drawImage(sh, 0, 0); x.restore(); x.drawImage(art, 0, 0); return out;
        }
        function scale(fn) { return async () => { const c = cv(), x = c.getContext('2d'); x.save(); x.translate(W / 2, W / 2); x.scale(.86, .86); x.translate(-W / 2, -W / 2); await fn(x); x.restore(); return dieCut(c); }; }
        function circle(x, col, r) { x.fillStyle = col; x.beginPath(); x.arc(320, 310, r || 250, 0, 7); x.fill(); }
        function bottle(x, X, Y, w, h, body, cap, label) { x.fillStyle = cap; x.beginPath(); x.roundRect(X + w * .3, Y, w * .4, h * .18, 6); x.fill(); x.fillStyle = body; x.beginPath(); x.roundRect(X, Y + h * .16, w, h * .84, w * .22); x.fill(); if (label) { x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.roundRect(X + w * .12, Y + h * .45, w * .76, h * .28, 6); x.fill(); txt(x, label, X + w / 2, Y + h * .59, '800 ' + Math.round(w * .2) + 'px ' + SANS, '#1d1d1f', { max: w * .7 }); } }
        function crown(x, cx, cy, s) { x.fillStyle = gold(x, cx - s, 0, cx + s, 0); x.beginPath(); x.moveTo(cx - s, cy + s * .5); x.lineTo(cx - s, cy - s * .2); x.lineTo(cx - s * .5, cy + s * .15); x.lineTo(cx, cy - s * .55); x.lineTo(cx + s * .5, cy + s * .15); x.lineTo(cx + s, cy - s * .2); x.lineTo(cx + s, cy + s * .5); x.closePath(); x.fill(); x.fillStyle = '#e0457b'; [[-s * .55, .2], [0, .1], [s * .55, .2]].forEach(j => { x.beginPath(); x.arc(cx + j[0], cy + s * j[1] + s * .15, s * .1, 0, 7); x.fill(); }); }
        var S = {};
        S.gift = scale(async x => {
          const c = await stkCat('bow', 'love'); x.drawImage(c, 160, 40, 330, 330);
          // lid falling off to the side
          x.save(); x.translate(150, 300); x.rotate(-.45); x.fillStyle = '#c9385f'; x.beginPath(); x.roundRect(-110, -26, 220, 52, 10); x.fill(); x.fillStyle = gold(x, -20, 0, 20, 0); x.fillRect(-14, -26, 28, 52);
          // bow
          x.lineWidth = 12; x.strokeStyle = '#f2c14e'; x.lineJoin = 'round'; x.fillStyle = 'rgba(0,0,0,0)';
          x.beginPath(); x.moveTo(0, -30); x.bezierCurveTo(-30, -80, -78, -60, -50, -36); x.closePath(); x.stroke();
          x.beginPath(); x.moveTo(0, -30); x.bezierCurveTo(30, -80, 78, -60, 50, -36); x.closePath(); x.stroke();
          x.fillStyle = '#e2a92a'; x.beginPath(); x.arc(0, -30, 12, 0, 7); x.fill(); x.restore();
          // box
          x.fillStyle = '#e0457b'; x.beginPath(); x.roundRect(150, 330, 360, 240, 18); x.fill();
          x.fillStyle = '#ff7aa3'; for (let i = 0; i < 14; i++) { x.beginPath(); x.arc(175 + (i * 67) % 330, 360 + ((i * 41) % 190), 9, 0, 7); x.fill(); }
          x.fillStyle = gold(x, 300, 0, 360, 0); x.fillRect(305, 330, 50, 240);
          x.fillStyle = '#c9385f'; x.fillRect(150, 330, 360, 10);
          // tag
          x.save(); x.translate(430, 470); x.rotate(.12); x.fillStyle = '#fff8ec'; x.beginPath(); x.moveTo(-96, -38); x.lineTo(80, -38); x.lineTo(104, 0); x.lineTo(80, 38); x.lineTo(-96, 38); x.closePath(); x.fill(); x.strokeStyle = '#e2c376'; x.lineWidth = 3; x.stroke();
          x.fillStyle = '#e0457b'; x.beginPath(); x.arc(84, 0, 6, 0, 7); x.fill();
          txt(x, 'A gift', -8, -12, 'italic 400 30px "Playfair Display", Georgia, serif', '#b0302f'); txt(x, 'for you', -8, 18, 'italic 400 30px "Playfair Display", Georgia, serif', '#b0302f'); x.restore();
          limited(x, 470, 70, .3);
        });
        S.selfie = scale(async x => {
          x.save(); x.translate(320, 320); x.rotate(-.06);
          x.fillStyle = '#fff'; x.shadowColor = 'rgba(0,0,0,.15)'; x.shadowBlur = 10; x.beginPath(); x.roundRect(-220, -250, 440, 500, 10); x.fill(); x.shadowColor = 'transparent';
          const g = x.createLinearGradient(0, -220, 0, 130); g.addColorStop(0, '#ffd9e6'); g.addColorStop(1, '#ffeef3'); x.fillStyle = g; x.fillRect(-190, -220, 380, 350);
          for (let i = 0; i < 12; i++) { x.fillStyle = ['#ffd35a', '#ff8fb3', '#8fd3ff'][i % 3]; x.beginPath(); x.arc(-170 + (i * 73) % 340, -200 + (i * 47) % 140, 6, 0, 7); x.fill(); }
          const c = await stkCat('beach', 'laugh'); x.drawImage(c, -150, -170, 300, 300);
          txt(x, 'Holiday selfie 📸', 0, 190, 'italic 400 42px "Playfair Display", Georgia, serif', '#1d1d1f', { max: 380 });
          x.fillStyle = 'rgba(255,230,160,.85)'; x.save(); x.rotate(.1); x.fillRect(-60, -270, 120, 36); x.restore();
          x.restore();
          limited(x, 480, 80, .3);
        });
        S.glass = scale(async x => {
          x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; x.lineTo(320 + Math.cos(a) * 270, 310 + Math.sin(a) * 270); } x.closePath();
          const g = x.createLinearGradient(80, 60, 560, 560); g.addColorStop(0, '#e8f7ff'); g.addColorStop(.5, '#fbe9ff'); g.addColorStop(1, '#dff5ec'); x.fillStyle = g; x.fill(); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 10; x.stroke();
          x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.moveTo(150, 120); x.lineTo(240, 120); x.lineTo(130, 330); x.lineTo(90, 330); x.closePath(); x.fill();
          await drawCat(x, null, 'wink', 180, 140, 280);
          txt(x, 'Glass skin club', 320, 490, 'italic 400 46px ' + SERIF, '#5b4a8b', { max: 360 }); limited(x, 470, 120, .45);
        });
        S.mirror = scale(async x => {
          x.fillStyle = gold(x, 150, 0, 490, 0); x.beginPath(); x.ellipse(320, 270, 190, 230, 0, 0, 7); x.fill();
          x.fillStyle = lin(x, '#fdf2f7', '#e8f1fb', 60, 480); x.beginPath(); x.ellipse(320, 270, 170, 210, 0, 0, 7); x.fill();
          x.save(); x.beginPath(); x.ellipse(320, 270, 170, 210, 0, 0, 7); x.clip(); await drawCat(x, null, 'happy', 190, 150, 260); x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.moveTo(190, 90); x.lineTo(250, 90); x.lineTo(160, 300); x.lineTo(150, 250); x.closePath(); x.fill(); x.restore();
          x.fillStyle = gold(x, 280, 0, 360, 0); x.fillRect(305, 495, 30, 40); x.beginPath(); x.ellipse(320, 545, 110, 22, 0, 0, 7); x.fill();
          pill(x, 'Hello, gorgeous 💕', 590, '#fff', '#c2185b', null, 360); limited(x, 470, 80, .35);
        });
        S.besties = scale(async x => {
          x.fillStyle = '#ffe3ec'; x.beginPath(); x.roundRect(70, 110, 500, 400, 200); x.fill();
          await drawCat(x, 'mask', 'love', 80, 150, 260); await drawCat(x, 'spa', 'kiss', 300, 150, 260);
          x.fillStyle = '#e0457b'; heart(x, 320, 160, 70); x.fill(); x.fillStyle = '#ff8fb3'; heart(x, 270, 120, 36); x.fill(); heart(x, 375, 125, 30); x.fill();
          pill(x, 'Bestie routine', 500, '#c2185b', '#fff', null, 340); limited(x, 500, 120, .35);
        });
        S.holo = scale(async x => {
          star(x, 320, 310, 270, 8, .78);
          const g = x.createLinearGradient(80, 60, 560, 580); ['#ffd1f2', '#c7f0ff', '#d9ffd6', '#fff3b8', '#ffd1e6', '#d8c9ff'].forEach((c, i, a) => g.addColorStop(i / (a.length - 1), c)); x.fillStyle = g; x.fill();
          x.save(); star(x, 320, 310, 270, 8, .78); x.clip(); x.globalAlpha = .45; for (let i = -6; i < 12; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#bfe9ff'; x.beginPath(); x.moveTo(i * 60, 0); x.lineTo(i * 60 + 40, 0); x.lineTo(i * 60 - 240, 640); x.lineTo(i * 60 - 280, 640); x.closePath(); x.fill(); } x.restore();
          await drawCat(x, null, 'excited', 180, 160, 280);
          txt(x, 'Holo glow', 320, 495, '900 44px ' + SANS, '#fff', { stroke: '#a77bd6', sw: 8 }); limited(x, 480, 100, .35);
        });
        var cache = {};
        return function (key) {
            if (!S[key]) return Promise.resolve(null);
            if (!cache[key]) cache[key] = (async function () { try { await document.fonts.load('italic 400 40px "Playfair Display"'); } catch (e) {} return S[key](); })();
            return cache[key];
        };
    })();
    async function limitedCanvas(s) {
        if (s.art) return STK_ART(s.art);
        var c = C(); if (!c) return null; var keep = c.svg;
        try { c.svg = outfitSvg(s.k); return await stickerCanvas([s.mood, s.cap, s.bg], true); } finally { c.svg = keep; }
    }
    function markFound(id) { var f = foundList(); if (f.indexOf(id) < 0) { f.push(id); store('nw_found', f); if (me()) api('prefs', { found: f }); } }
    function limitedPopup(s, justFound) {
        var dd = lastDay(), until = s.day ? 'today only' : 'until ' + dd.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
        var b = open(justFound ? 'You found a hidden sticker! ✨' : s.cap, justFound ? 'A limited Newria AI sticker. It is only here ' + until + '.' : 'A limited Newria AI sticker you found.');
        var im = el('img', 'x-stk-big'); im.alt = s.cap; b.append(im);
        limitedCanvas(s).then(function (cv) { if (cv) im.src = cv.toDataURL('image/png'); });
        if (justFound) {
            var mine = LIMITED.filter(function (x) { return x.m === s.m && !x.off; }), f = foundList();
            var got = mine.filter(function (x) { return f.indexOf(x.id) >= 0; }).length;
            var dots = el('div', 'nw-hid-dots'); mine.forEach(function (x) { dots.append(el('i', f.indexOf(x.id) >= 0 ? 'on' : '')); }); b.append(dots);
            b.append(el('p', 'nw-hid-note', got >= mine.length ? 'You found all the hidden stickers this month! 🎉' : got + ' of ' + mine.length + ' hidden stickers this month. Keep an eye out on other pages 👀'));
        }
        var msg = el('p', 'nw-stk-note'), r = el('div', 'nwx-btns'); r.style.flexDirection = 'column';
        var file = 'newria-limited-' + s.id + '.png';
        async function blobs() { var cv = await limitedCanvas(s); var bl = await toBlob(cv); return [new File([bl], file, { type: 'image/png' })]; }
        async function share() { msg.textContent = 'Making your sticker…'; try { var fs = await blobs(); if (navigator.canShare && navigator.canShare({ files: fs })) { try { await navigator.share({ files: fs, title: 'Newria limited sticker' }); msg.textContent = ''; return; } catch (e) { if (e && e.name === 'AbortError') { msg.textContent = ''; return; } } } download(fs[0], file); msg.textContent = 'Saved! Now add it from your photos on WhatsApp, Instagram, TikTok or any other app 💕'; } catch (e) { msg.textContent = 'The sticker could not be shared on this device. Please try again.'; } }
        async function save() { msg.textContent = 'Making your sticker…'; try { var fs = await blobs(); download(fs[0], file); msg.textContent = 'Sticker saved 💕'; } catch (e) { msg.textContent = 'The sticker could not be saved on this device. Please try again.'; } }
        if (justFound) r.append(btn('Add to my sticker pack', function () { stickerPack(); }));
        var sh = btn('Share', function () { api('admin', { action: 'event', ev: 'stk_share', id: s.id }); shareSheet({ title: s.cap, files: blobs }); }); sh.style.background = 'linear-gradient(90deg,#f58529,#dd2a7b,#8134af)';
        r.append(sh, btn('⬇ Save this sticker', save, 'alt'));
        if (!justFound) r.append(btn('All stickers', stickerPack, 'alt'));
        b.append(r, msg);
    }
    function limitedTile(s) {
        var b = el('button', 'nw-stk'); b.type = 'button'; b.style.background = s.bg; b.setAttribute('aria-label', 'Limited sticker: ' + s.cap);
        var cap = el('span', 'cap', s.cap); if (s.cap.replace(/[^\x20-\x7e]/g, '').trim().length > 13) cap.style.fontSize = '10px';
        if (s.art) { var ai = el('img', 'nw-stk-art'); ai.alt = ''; b.classList.add('art'); b.append(ai); STK_ART(s.art).then(function (cv) { if (cv) ai.src = cv.toDataURL('image/png'); }); }
        else b.append(miniLogo(), dressedPic(s.k, s.mood, 86), cap, el('span', 'nw-ltd', 'LIMITED'));
        b.onclick = function () { limitedPopup(s, false); }; return b;
    }
    function limitedBlock(where) {
        var f = foundList(), mine = LIMITED.filter(function (s) { return f.indexOf(s.id) >= 0; }); if (!mine.length) return;
        var c = el('div', 'x-card'); c.append(el('b', '', 'Limited stickers you found ✨'), el('br'), el('small', '', mine.length + (mine.length > 1 ? ' hidden stickers' : ' hidden sticker')));
        var g = el('div', 'nw-stk-grid'); mine.forEach(function (s) { g.append(limitedTile(s)); }); c.append(g); where.append(c);
    }
    var peekShown = {};
    function hidePeek() { var p = document.getElementById('nwPeek'); if (p) p.remove(); }
    function adm() { var u = me(); return !!(u && u.isAdmin); }   /* owner and staff accounts: no customer reminders, peeks or nudges */
    /* day 1 is the first visit. A hidden sticker can be found on day 2, 4, 6 and so on, one per day */
    function dayNo(t) { return Math.round((new Date(new Date().toDateString()) - new Date(t)) / 864e5) + 1; }
    function stickerDay() {
        var first = store('nw_first_day'); if (!first) { first = new Date().toDateString(); store('nw_first_day', first); }
        return dayNo(first) % 2 === 0 && store('nw_peek_day') !== new Date().toDateString();
    }
    stickerDay();
    function peekCheck() {
        if (adm() || !stickerDay()) { hidePeek(); return; }
        var kind = pageKind(), f = foundList();
        var s = LIMITED.find(function (x) { return liveNow(x) && x.where === kind && f.indexOf(x.id) < 0 && !peekShown[x.id]; });
        var p = document.getElementById('nwPeek');
        if (document.querySelector('#nwx:not([hidden]), #nwStkOffer, #nwAiBox:not([hidden])')) { hidePeek(); return; }
        if (!s) { if (p && p.dataset.kind !== kind) hidePeek(); return; }
        if (p) return;
        p = el('div'); p.id = 'nwPeek'; p.dataset.kind = kind;
        var go = el('button', 'pk-go'); go.type = 'button'; go.setAttribute('aria-label', 'A hidden sticker! Tap to see it');
        var tile = el('span', 'pk-tile'); tile.style.background = s.bg; tile.append(el('span', 'pk-q', '?'));
        if (s.art) { var pi = el('img', 'pk-art'); pi.alt = ''; tile.append(pi); STK_ART(s.art).then(function (cv) { if (cv) pi.src = cv.toDataURL('image/png'); }); } else tile.append(dressedPic(s.k, 'excited', 64));
        go.append(el('span', 'pk-bub', 'Psst… a hidden sticker! ✨'), tile);
        go.onclick = function () { hidePeek(); store('nw_peek_day', new Date().toDateString()); markFound(s.id); limitedPopup(s, true); };
        var x = el('button', 'pk-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Hide'); x.onclick = function () { peekShown[s.id] = 1; hidePeek(); };
        p.append(go, x); document.body.append(p);
    }


    /* =========================================================
       14. Routine buddy (server: buddy.js)
       ========================================================= */
    var WD = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    var buddyCache = null;
    async function buddyApi(body) { var r = await api('buddy', body || { action: 'status' }); if (r && r.me) buddyCache = r; return r; }
    function bRow(name, ini, col, info) {
        var r = el('div', 'bd-row'), av = el('span', 'bd-av', ini); av.style.background = col;
        var d = el('div', 'bd-days');
        info.days.forEach(function (x, i) {
            var c = x.am && x.pm ? 'both' : x.am ? 'am' : x.pm ? 'pm' : '';
            var s = el('span', c + (i === info.days.length - 1 ? ' today' : ''), WD[new Date(x.d + 'T12:00:00').getDay()]);
            s.title = x.d + ': ' + (c === 'both' ? 'morning and night' : c === 'am' ? 'morning' : c === 'pm' ? 'night' : 'not done'); d.append(s);
        });
        r.append(av, el('span', 'bd-name', name), d, el('span', 'bd-streak', '🔥 ' + info.streak)); return r;
    }
    function buddyTalk(st) {
        var b = st.buddy, me = st.me, t = me.days[6], bt = b.days[6], h = new Date().getHours();
        if (st.nudge) return [st.nudge.from + ' nudged you 🐾 Time for your routine!', 'excited'];
        if (bt.pm && !t.pm && h >= 17) return [b.name + ' just did her night routine ✨ Your turn!' + (me.streak ? ' Keep your ' + me.streak + ' day streak going.' : ''), 'excited'];
        if (bt.am && !t.am && h < 12) return [b.name + ' did her morning routine ☀️ Your turn!', 'excited'];
        if (t.am && t.pm) return ['Morning and night done today! ' + (me.streak > 1 ? me.streak + ' days in a row 🔥' : 'Great start 💕'), 'love'];
        if (me.streak > b.streak) return ['You are ahead of ' + b.name + ' by ' + (me.streak - b.streak) + ' days 😼', 'wink'];
        if (b.streak > me.streak) return [b.name + ' is ' + (b.streak - me.streak) + ' days ahead. Catch up! 💪', 'excited'];
        return ['You and ' + b.name + ' are neck and neck 💕', 'love'];
    }
    async function renderBuddy() {
        if (!me()) { var o = document.getElementById('nwBuddy'); if (o) o.remove(); return; }
        var st = await buddyApi(); if (!st || !st.me) return;
        var sec = profileCard('nwBuddy', ['nwCal', 'nwShare', 'nwStickers']); if (!sec) return;
        head(sec, 'Routine buddy', 'Do your routine together with a friend. Newria AI nudges you both.');
        var t = st.me.days[6];
        if (st.buddy) {
            sec.append(bRow('You', 'Y', '#ffe3ec', st.me), bRow(st.buddy.name, st.buddy.name.charAt(0).toUpperCase(), '#e3f1ff', st.buddy));
            var k = el('div', 'bd-key'); [['#ffd58a', 'Morning'], ['#bdb2ff', 'Night'], ['#efe9e2', 'Missed']].forEach(function (x) { var s = el('span'), i = el('i'); i.style.background = x[0]; s.append(i, document.createTextNode(x[1])); k.append(s); }); sec.append(k);
            var say = buddyTalk(st); sec.append(talk('bd-talk', say[1], say[0], 56));
            if (st.nudge) buddyApi({ action: 'seen' });
        } else {
            (st.requests || []).forEach(function (q) {
                var c = el('div', 'bd-req'), t = el('div');
                t.append(el('b', '', q.name + ' wants to be your routine buddy 🐾'), el('small', '', 'You will see each other’s morning and night ticks and streaks. Nothing else is shared.'));
                var rr = el('div', 'nwx-btns');
                rr.append(btn('Accept', async function () { var x = await api('buddy', { action: 'accept', rid: q.rid }); if (x && x.me) { if (C()) C().say('You and ' + q.name + ' are routine buddies now 🐾', 'love', 7000); } else if (x && x.error && C()) C().say(x.error, 'teary', 7000); renderBuddy(); }),
                    btn('Decline', async function () { await api('buddy', { action: 'decline', rid: q.rid }); renderBuddy(); }, 'alt'));
                c.append(t, rr); sec.append(c);
            });
            if (!(st.requests || []).length) sec.append(talk('bd-talk', 'love', 'Find a friend on Newria and see each other’s morning and night streaks. Your buddy sees only your ticks and streak, never your diary, photos or orders.', 56));
            if (st.sent) sec.append(el('p', 'bd-sent', 'Request sent. If your friend has a Newria account, they will see it on their Routine buddy card.'));
        }
        var tick = el('div', 'bd-ticks');
        [['am', '☀️ Morning done'], ['pm', '🌙 Night done']].forEach(function (x) {
            var on = !!t[x[0]], b = btn((on ? '✓ ' : '') + x[1].replace(/^(\S+) /, '$1 '), async function () { b.disabled = true; await buddyApi({ action: 'tick', slot: x[0], done: !on }); renderBuddy(); }, on ? 'on' : 'alt');
            b.setAttribute('aria-pressed', on ? 'true' : 'false'); tick.append(b);
        });
        sec.append(tick);
        var r = el('div', 'nwx-btns');
        if (st.buddy) {
            var nb = btn(st.nudgedToday ? 'Nudged today ✓' : '🐾 Nudge ' + st.buddy.name, async function () { nb.disabled = true; var x = await buddyApi({ action: 'nudge' }); if (x && x.me) { if (C()) C().say('Nudge sent to ' + st.buddy.name + ' 🐾', 'wink', 5000); } renderBuddy(); });
            if (st.nudgedToday) nb.disabled = true;
            r.append(nb, btn('Remove buddy', function () { buddyLeave(st.buddy.name); }, 'alt'));
        } else {
            r.append(btn('Find a friend', buddyFind), btn('Share a link', buddyInvite, 'alt'), btn('I have a code', buddyCodeAsk, 'alt'));
        }
        sec.append(r);
    }
    async function buddyFind() {
        var b = open('Find a friend on Newria', 'Type the email address or phone number your friend uses for their Newria account.');
        var c = el('div', 'x-card'), inp = el('input', 'bd-find'); inp.type = 'text'; inp.inputMode = 'email'; inp.autocomplete = 'off'; inp.placeholder = 'friend@email.com or 07X XXX XXXX'; inp.setAttribute('aria-label', 'Friend’s email or phone number');
        c.append(inp, el('small', 'bd-lbl', 'Type the full email or number to see their profile. They choose Accept or Decline on their Routine buddy card.'));
        b.append(c);
        var prof = el('div', 'bd-prof'), msg = el('p', 'nw-stk-note'), timer = null, shown = '';
        prof.hidden = true; prof.setAttribute('aria-live', 'polite');
        function complete(v) { if (v.indexOf('@') > -1) return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v); var d = v.replace(/\D/g, ''); return /^[\d\s+()-]+$/.test(v) && (d.length >= 10 || (d.length === 9 && d.charAt(0) === '7')); }
        function clear() { prof.hidden = true; prof.textContent = ''; msg.textContent = ''; }
        function card(name, v) {
            var av = el('span', 'bd-av', name.charAt(0).toUpperCase()), t = el('div');
            t.append(el('b', '', name), el('small', '', 'On Newria'));
            var go = btn('Send request', async function () {
                go.disabled = true; var x = await api('buddy', { action: 'request', to: v }); go.disabled = false;
                if (x && x.ok) { close(); if (C()) C().say('Request sent to ' + name + ' 🐾 They will see it on their Routine buddy card.', 'wink', 8000); renderBuddy(); }
                else msg.textContent = (x && x.error) || 'Could not send. Please try again.';
            });
            prof.textContent = ''; prof.append(av, t, go); prof.hidden = false;
        }
        async function look() {
            clearTimeout(timer);
            var v = inp.value.trim();
            if (!complete(v) || v === shown) return;
            shown = v; msg.textContent = 'Searching…';
            var x = await api('buddy', { action: 'find', to: v });
            if (inp.value.trim() !== v) return;
            msg.textContent = '';
            if (x && x.found) card(x.found.name, v);
            else if (x && x.found === null) msg.textContent = 'No Newria account found. Check it or share your buddy code below.';
            else { shown = ''; msg.textContent = (x && x.error) || 'Could not search. Please try again.'; }
        }
        inp.oninput = function () { clearTimeout(timer); if (inp.value.trim() === shown) return; shown = ''; clear(); timer = setTimeout(look, 900); };
        inp.onkeydown = function (e) { if (e.key === 'Enter') look(); };
        inp.onblur = look;
        b.append(prof, msg);
        var code = await api('buddy', { action: 'invite' });
        if (code && code.code && b.isConnected) {
            b.append(el('p', 'nw-hid-note', 'Or give your friend your buddy code: ' + code.code + '. They can type it under “I have a code”.'));
            var sr = el('div', 'nwx-btns'); sr.style.justifyContent = 'center'; sr.append(btn('Share a link instead', buddyInvite, 'alt')); b.append(sr);
        }
        setTimeout(function () { inp.focus(); }, 60);
    }
    async function buddyInvite() {
        var r = await api('buddy', { action: 'invite' }); if (!r || !r.code) return;
        var link = location.origin + '/?buddy=' + r.code, text = 'Be my Newria routine buddy? 🐾 We can keep our skincare streaks going together: ';
        var b = open('Share a buddy link', 'Send your link on WhatsApp, Instagram, TikTok or any other app. When your friend opens it, they can join you.');
        var c = el('div', 'x-card nw-wd-hero'), t = el('div');
        t.append(el('b', '', 'Be my glow buddy? 🐾'), el('small', '', 'Your friend sees only your routine ticks and streak. Never your diary, photos or orders.'));
        c.append(catPic('love', 90), t); b.append(c);
        var l = el('div', 'x-card'); l.append(el('small', 'bd-lbl', 'Your buddy link'), el('div', 'bd-link', link.replace(/^https?:\/\//, '')), el('small', 'bd-lbl', 'Or your code: ' + r.code)); b.append(l);
        var msg = el('p', 'nw-stk-note'), row = el('div', 'nwx-btns'); row.style.flexDirection = 'column';
        function copy(after) { try { navigator.clipboard.writeText(text + link).then(function () { msg.textContent = after || 'Link copied 💕'; }, function () { msg.textContent = link; }); } catch (e) { msg.textContent = link; } }
        var wa = btn('💬 WhatsApp', function () { window.open('https://wa.me/?text=' + encodeURIComponent(text + link), '_blank', 'noopener'); }); wa.style.background = '#25d366';
        var toApp = appOpener({}, msg, function () { return text + link; });
        var ig = btn('📸 Instagram', function () { toApp('Instagram'); }); ig.style.background = 'linear-gradient(90deg,#f58529,#dd2a7b,#8134af)';
        var tt = btn('🎵 TikTok', function () { toApp('TikTok'); }); tt.style.background = '#111';
        var more = btn('📘 Facebook', function () { window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(link), '_blank', 'noopener'); }); more.style.background = '#1877f2';
        row.append(wa, ig, tt, more, btn('Copy link', function () { copy(); }, 'alt'));
        b.append(row, msg, el('p', 'nw-hid-note', 'Tip: if your friend already has a Newria account, “Find a friend” is the quickest way.'));
    }
    function buddyCodeAsk() {
        var b = open('Join a routine buddy', 'Type the code your friend sent you.');
        var c = el('div', 'x-card'), inp = el('input', 'bd-code'); inp.maxLength = 6; inp.placeholder = 'ABC123'; inp.setAttribute('aria-label', 'Buddy code'); inp.autocapitalize = 'characters';
        var msg = el('p', 'nw-stk-note'); c.append(inp); b.append(c);
        var row = el('div', 'nwx-btns'); row.style.justifyContent = 'center';
        row.append(btn('Join', function () { buddyJoin(inp.value, msg); })); b.append(row, msg); setTimeout(function () { inp.focus(); }, 60);
    }
    async function buddyJoin(code, msg) {
        var r = await api('buddy', { action: 'join', code: code });
        if (r && r.me) { close(); try { sessionStorage.removeItem('nw_buddy_code'); } catch (e) {} if (C()) C().say('You and ' + (r.buddy ? r.buddy.name : 'your friend') + ' are routine buddies now 🐾', 'love', 7000); renderBuddy(); return; }
        if (msg) msg.textContent = (r && r.error) || 'Could not join. Please try again.';
    }
    function buddyLeave(name) {
        var b = open('Remove ' + name + '?', 'You will stop seeing each other’s streaks. You can invite a buddy again any time.');
        var row = el('div', 'nwx-btns'); row.style.justifyContent = 'center';
        row.append(btn('Remove buddy', async function () { await api('buddy', { action: 'leave' }); close(); renderBuddy(); }), btn('Keep', close, 'alt')); b.append(row);
    }
    /* someone opened an invite link (?buddy=CODE) */
    async function buddyLink() {
        var code = null;
        try { var m = /[?&]buddy=([A-Za-z0-9]{6})/.exec(location.search); if (m) { code = m[1].toUpperCase(); sessionStorage.setItem('nw_buddy_code', code); history.replaceState(null, '', location.pathname + location.hash); } else code = sessionStorage.getItem('nw_buddy_code'); } catch (e) {}
        if (!code || (wrap && !wrap.hidden)) return;
        if (!me()) {
            if (store('nw_buddy_asked') === code) return; store('nw_buddy_asked', code);
            var g = open('Routine buddy invite 🐾', 'A friend invited you to do your skincare routine together.');
            g.append(talk('bd-talk', 'love', 'Log in or create a free account, then you can see each other’s streaks.', 56));
            var gr = el('div', 'nwx-btns'); gr.style.justifyContent = 'center';
            gr.append(btn('Log in', function () { close(); if (typeof showPage === 'function') showPage('account-login'); }), btn('Not now', close, 'alt')); g.append(gr); return;
        }
        var p = await api('buddy', { action: 'peek', code: code });
        if (!p || !p.name || p.self) { try { sessionStorage.removeItem('nw_buddy_code'); } catch (e) {} return; }
        var st = buddyCache || await buddyApi(); if (st && st.buddy) { try { sessionStorage.removeItem('nw_buddy_code'); } catch (e) {} return; }
        var b = open('Be ' + p.name + '’s routine buddy?', 'You will see each other’s morning and night ticks and streaks. Nothing else is shared.');
        b.append(talk('bd-talk', 'love', p.name + ' wants to keep their skincare streak going with you 💕', 56));
        var msg = el('p', 'nw-stk-note'), row = el('div', 'nwx-btns'); row.style.justifyContent = 'center';
        row.append(btn('Yes, be buddies', function () { buddyJoin(code, msg); }), btn('No thanks', function () { try { sessionStorage.removeItem('nw_buddy_code'); } catch (e) {} close(); }, 'alt'));
        b.append(row, msg);
    }
    async function buddyNudgeCheck() {
        if (adm()) return;
        if (!me()) return; var st = await buddyApi(); if (!st) return;
        var rq = (st.requests || [])[0];
        if (rq && !store('nw_req_' + rq.rid)) { store('nw_req_' + rq.rid, 1); setTimeout(function () { if (!sleeping() && C()) C().say(rq.name + ' wants to be your routine buddy 🐾 Open your profile to say yes.', 'love', 9000); }, 9000); return; }
        if (!st.nudge) return;
        var k = 'nw_nudge_' + st.nudge.at; if (store(k)) return; store(k, 1);
        setTimeout(function () { if (!sleeping() && C() && C().say(st.nudge.from + ' nudged you 🐾 Time for your routine!', 'excited', 9000)) api('buddy', { action: 'seen' }); }, 9000);
    }

    /* =========================================================
       16. Night mode (10 pm to 5 am on the customer's clock)
       ========================================================= */
    function nightTime() { var h = new Date().getHours(); return h >= 22 || h < 5; }
    function nightKey() { var d = new Date(); if (d.getHours() < 5) d = new Date(d.getTime() - 864e5); return d.toDateString(); }
    var nightOn = false;
    function nightLook() {
        /* the night look (dark tint, stars and moon) is switched off. Only the night routine card still shows at night */
        nightOn = nightTime();
        ['nwNight', 'nwStars', 'nwMoon'].forEach(function (id) { var n = document.getElementById(id); if (n) n.remove(); });
        document.documentElement.classList.remove('nw-night');
        return;
        var ov = el('div'); ov.id = 'nwNight'; ov.setAttribute('aria-hidden', 'true');
        var st = el('div'); st.id = 'nwStars'; st.setAttribute('aria-hidden', 'true');
        for (var i = 0; i < 36; i++) { var s = el('i'); s.style.left = (Math.random() * 100) + '%'; s.style.top = (Math.random() * 55) + '%'; s.style.opacity = (.4 + Math.random() * .6).toFixed(2); s.style.animationDelay = (Math.random() * 3).toFixed(2) + 's'; s.style.transform = 'scale(' + (.6 + Math.random() * 1.2).toFixed(2) + ')'; st.append(s); }
        var mo = el('div'); mo.id = 'nwMoon'; mo.setAttribute('aria-hidden', 'true');
        document.body.append(ov, st, mo);
    }
    function maskPick() {
        var list = catalog(); var p = list.find(function (x) { return /sleeping mask|sleeping pack/i.test(x.name); }) || list.find(function (x) { return /mask/i.test(x.name); });
        return p || null;
    }
    function nightCard() {
        if (!nightOn || !me() || document.getElementById('nwNightCard') || adm()) return;   /* only for customers who are logged in */
        if (document.querySelector('#nwx:not([hidden]), #nwStkOffer, #nwAiBox:not([hidden])')) return;
        var k = nightKey(), seen = store('nw_night_card');
        if (seen && seen.k === k && (seen.done || Date.now() < (seen.again || 0) || !seen.again)) return;
        var q = me() ? plan() : null, dow = (new Date().getDay() + 6) % 7, h = new Date().getHours(), mm = String(new Date().getMinutes()).padStart(2, '0');
        var maskNight = !!(q && q.mask && q.mask.indexOf(dow) >= 0);
        var c = el('div'); c.id = 'nwNightCard';
        var more = el('button', 'nt-more', 'Show my routine ▾'); more.type = 'button'; more.setAttribute('aria-expanded', 'false');
        more.onclick = function () { var on = c.classList.toggle('open'); more.textContent = on ? 'Hide routine ▴' : 'Show my routine ▾'; more.setAttribute('aria-expanded', String(on)); }; c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Night routine');
        var x = el('button', 'nt-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = function () { store('nw_night_card', { k: k }); c.remove(); };
        var topR = el('div', 'nt-top'), t = el('div'), hh = h % 12 || 12;
        t.append(el('b', '', 'It’s ' + hh + ':' + mm + (h >= 12 ? ' pm' : ' am') + '… sleepy time\u00a0🌙'),
            el('small', '', maskNight ? 'Your night routine is ready. Tonight is a mask night in your calendar.' : (q && q.pm && q.pm.length ? 'Your night routine is ready.' : 'Don’t skip your night routine! A quick one:')));
        topR.append(catPic('yawn', 40), t); c.append(x, topR, more);
        var ol = el('ol'), steps = q && q.pm && q.pm.length ? q.pm.slice(0, 5).map(function (s) { return [s.n.split(' · ')[0], s.b]; }) : [['Cleanse', 'Oil first if you wore sunscreen'], ['Tone', 'A gentle, hydrating toner'], ['Moisturise', 'A cream to lock it all in']];
        steps.forEach(function (s, i) { var li = el('li'), n = el('span', 'n', String(i + 1)), d = el('div'); d.append(document.createTextNode(s[0])); if (s[1]) d.append(el('em', '', s[1])); li.append(n, d); ol.append(li); });
        c.append(ol);
        var mp = maskNight ? maskPick() : null;
        if (mp) {
            var pk = el('button', 'nt-pick'); pk.type = 'button'; var pt = el('div'); pt.append(el('b', '', 'Mask night pick ✨'), el('small', '', mp.brand + ' ' + mp.name));
            pk.append(dressedPic('mask', 'sleep', 44), pt); pk.onclick = function () { c.remove(); if (C()) C().view(mp.i); }; c.append(pk);
        }
        var bt = el('div', 'nt-btns');
        var done = el('button', 'nt-done', 'Done for tonight'); done.type = 'button';
        done.onclick = function () { store('nw_night_card', { k: k, done: 1 }); c.remove(); if (me()) api('buddy', { action: 'tick', slot: 'pm', done: true }).then(function () { var s = document.getElementById('nwBuddy'); if (s) renderBuddy(); }); if (C()) C().say('Sweet dreams 💤 Your skin will thank you.', 'love', 6000); };
        var later = el('button', 'nt-later', 'Remind me in 30 min'); later.type = 'button';
        later.onclick = function () { store('nw_night_card', { k: k, again: Date.now() + 30 * 60e3 }); c.remove(); };
        bt.append(done, later); c.append(bt);
        document.body.append(c); nightPlace(); setTimeout(nightPlace, 400);
    }
    /* the card sits in the right corner, just under the search bar and the white category line (or under the top bar on other pages) */
    var npT = 0;
    function nightPlace() {
        var c = document.getElementById('nwNightCard'), h = document.querySelector('body>header'); if (!c || !h) return;
        var y = h.classList.contains('nw-hide') ? 0 : Math.max(0, h.getBoundingClientRect().bottom), t = Math.round(y + 10) + 'px';
        if (c.style.top !== t) c.style.top = t;
    }
    ['scroll', 'resize'].forEach(function (e) { addEventListener(e, function () { if (npT || !document.getElementById('nwNightCard')) return; npT = setTimeout(function () { npT = 0; nightPlace(); }, 320); }, { passive: true }); });
    if (document.querySelector('body>header') && window.MutationObserver) new MutationObserver(function () { nightPlace(); setTimeout(nightPlace, 320); }).observe(document.querySelector('body>header'), { attributes: true, attributeFilter: ['class'] });
    if (document.querySelector('body>header') && window.ResizeObserver) new ResizeObserver(function () { nightPlace(); }).observe(document.querySelector('body>header'));   /* another page has a shorter top bar */
    function nightTick() { nightLook(); if (nightOn) nightCard(); }



    /* =========================================================
       17. My shelf: opened products (the same list as the expiry date check, prefs.js "opened")
       Each bottle empties as it gets close to its "use within" date after opening.
       ========================================================= */
    var MON = 30.44 * 864e5;
    function shelfList() { var l = store('nw_opened'); return Array.isArray(l) ? l.filter(function (x) { return x && x.at && x.name; }) : []; }
    function shelfSave(l) { l = l.slice(0, 30); store('nw_opened', l); if (me()) api('prefs', { opened: l }); }
    function prodFor(name) {
        var k = sq(name), best = null, bl = 0;
        catalog().forEach(function (p) { var a = sq(p.brand + ' ' + p.name), b = sq(p.name); if (a === k || b === k) { best = p; bl = 999; } else if (bl < 999 && b.length > bl && k.indexOf(b) >= 0) { best = p; bl = b.length; } });
        return best;
    }
    function shelfInfo(x) {
        var end = x.at + (x.months || 12) * MON, left = end - Date.now(), total = (x.months || 12) * MON;
        var lvl = Math.max(0, Math.min(1, left / total)), mLeft = left / MON;
        var when = left <= 0 ? 'Time to replace it' : mLeft < 1 ? 'Use within ' + Math.max(1, Math.round(left / 864e5)) + ' days' : mLeft < 2 ? 'About 1 month left' : 'About ' + Math.round(mLeft) + ' months left';
        var tag = x.low ? ['low', 'Almost finished'] : left <= 0 ? ['out', 'Time to replace'] : mLeft <= 1 ? ['exp', 'Expires soon'] : null;
        return { lvl: x.low ? Math.min(lvl, .12) : lvl, when: when, tag: tag, end: end };
    }
    function shortName(n) { n = String(n || ''); return n.length > 34 ? n.slice(0, 32).trim() + '…' : n; }
    function renderShelf(fresh) {
        if (!me()) { var o = document.getElementById('nwShelf'); if (o) o.remove(); return; }
        var sec = profileCard('nwShelf', ['nwCal', 'nwShare', 'nwStickers']); if (!sec) return;
        head(sec, 'My shelf', 'Your opened products. Each bottle empties as it gets used up or close to its expiry date.');
        var list = shelfList();
        if (!list.length) {
            sec.append(talk('bd-talk', 'love', 'Add the products you have opened and Newria AI will tell you when to replace them 🧴', 56));
        } else {
            var g = el('div', 'sh-shelf');
            list.forEach(function (x, i) {
                var p = prodFor(x.name), inf = shelfInfo(x), it = el('button', 'sh-it' + (inf.tag ? ' ' + inf.tag[0] : '')); it.type = 'button';
                it.setAttribute('aria-label', x.name + ', ' + inf.when + (inf.tag ? ', ' + inf.tag[1] : ''));
                if (inf.tag) it.append(el('span', 'tag', inf.tag[1]));
                if (p && p.img) { var im = el('img'); im.src = p.img; im.alt = ''; im.loading = 'lazy'; im.onerror = function () { im.replaceWith(el('span', 'sh-emo', '🧴')); }; it.append(im); } else it.append(el('span', 'sh-emo', '🧴'));
                var m = el('span', 'sh-meter'), f = el('i'); f.style.width = Math.max(4, Math.round(inf.lvl * 100)) + '%'; m.append(f);
                it.append(m, el('b', '', p ? p.brand : shortName(x.name)), el('small', '', (p ? shortName(p.name) + ' · ' : '') + 'Opened ' + new Date(x.at).toLocaleDateString('en-GB', { month: 'short' }) + ' · ' + inf.when));
                it.onclick = function () { shelfItem(i); };
                g.append(it);
                if (i % 3 === 2 || i === list.length - 1) g.append(el('span', 'sh-plank'));
            });
            sec.append(g);
            var due = list.map(function (x) { return { x: x, inf: shelfInfo(x) }; }).filter(function (o) { return o.inf.tag; }).sort(function (a, b) { return (a.x.low ? 0 : 1) - (b.x.low ? 0 : 1) || a.inf.end - b.inf.end; })[0];
            var dpr = due && prodFor(due.x.name);
            if (dpr && me()) {
                var holder = el('div'); sec.append(holder); reorderBox(holder, due.x, dpr);
                var ra = el('div', 'nwx-btns'); ra.append(btn('Add an opened product', shelfAdd, 'alt')); sec.append(ra);
                if (!fresh) shelfFresh(); return;
            }
            if (due) {
                var dp = prodFor(due.x.name), what = dp ? dp.brand + ' ' + dp.name : due.x.name;
                var msg = due.x.low ? 'Your ' + what + ' is almost finished 🫙 Reorder now so you don’t miss a day.' : due.inf.tag[0] === 'out' ? 'Your ' + what + ' has been open a long time. It may be time for a fresh one 🧴' : 'Your ' + what + ' should be used up soon ⏳';
                sec.append(talk('bd-talk', 'excited', msg, 56));
                var rr = el('div', 'nwx-btns');
                if (dp) rr.append(btn('Reorder ' + shortName(dp.name), function () { C().view(dp.i); }));
                rr.append(btn('Add an opened product', shelfAdd, 'alt')); sec.append(rr); return;
            }
            sec.append(talk('bd-talk', 'love', 'Your shelf looks great 💕 Tap a product to mark it almost finished or remove it.', 56));
            if (!fresh) shelfFresh();
        }
        var r = el('div', 'nwx-btns'); r.append(btn('Add an opened product', shelfAdd)); sec.append(r);
    }
    function shelfItem(i) {
        var list = shelfList(), x = list[i]; if (!x) return;
        var p = prodFor(x.name), inf = shelfInfo(x);
        var b = open(p ? p.brand + ' ' + p.name : x.name, 'Opened ' + new Date(x.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) + ' · use by ' + new Date(inf.end).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }));
        var r = el('div', 'nwx-btns'); r.style.flexDirection = 'column';
        r.append(btn(x.low ? '✓ Marked almost finished' : '🫙 Almost finished', function () { var l = shelfList(); if (!l[i]) return; l[i].low = !l[i].low; if (!l[i].low) delete l[i].low; shelfSave(l); close(); renderShelf(); }, x.low ? 'alt' : ''));
        if (p) r.append(btn('Reorder', function () { close(); C().view(p.i); }, 'alt'));
        r.append(btn('Finished, remove it', function () { var l = shelfList(); l.splice(i, 1); shelfSave(l); close(); renderShelf(); }, 'alt'));
        b.append(r);
    }
    function shelfAdd() {
        var b = open('Add an opened product', 'Newria AI will show how long it has left and remind you when to replace it.');
        var c = el('div', 'x-card'), dl = el('datalist'); dl.id = 'nwShelfList';
        catalog().forEach(function (p) { var o = el('option'); o.value = p.brand + ' ' + p.name; dl.append(o); });
        var nm = el('input', 'bd-find'); nm.type = 'text'; nm.setAttribute('list', 'nwShelfList'); nm.placeholder = 'Product name'; nm.setAttribute('aria-label', 'Product name'); nm.maxLength = 160;
        var dt = el('input', 'bd-find'); dt.type = 'date'; dt.className += ' nw-date'; dt.setAttribute('aria-label', 'Date you opened it'); dt.value = new Date(Date.now() - new Date().getTimezoneOffset() * 60e3).toISOString().slice(0, 10); dt.max = dt.value;
        var mo = el('select', 'bd-find'); mo.setAttribute('aria-label', 'Use within after opening');
        [3, 6, 9, 12, 18, 24, 36].forEach(function (n) { var o = el('option', '', 'Use within ' + n + ' months'); o.value = n; if (n === 12) o.selected = true; mo.append(o); });
        c.append(el('small', 'bd-lbl', 'Product'), nm, dl, el('small', 'bd-lbl', 'Opened on'), dt, el('small', 'bd-lbl', 'After opening (look for the little open jar symbol, like 12M)'), mo);
        b.append(c);
        var msg = el('p', 'nw-stk-note'), r = el('div', 'nwx-btns'); r.style.justifyContent = 'center';
        r.append(btn('Add to my shelf', function () {
            var n = nm.value.trim(); if (!n) { msg.textContent = 'Please type the product name.'; return; }
            var at = dt.value ? new Date(dt.value + 'T12:00:00').getTime() : Date.now(); if (!(at > 0) || at > Date.now()) at = Date.now();
            var l = shelfList(); l.unshift({ name: n.slice(0, 160), at: at, months: Number(mo.value) || 12 }); shelfSave(l); close(); renderShelf();
        }));
        b.append(r, msg); setTimeout(function () { nm.focus(); }, 60);
    }

    /* =========================================================
       18. Your Newria year: a yearly recap from 1 December to 15 January
       ========================================================= */
    function recapYear() { var d = new Date(); return d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(); }
    function recapOpen() { var d = new Date(); return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 15); }
    async function recapData() {
        var Y = String(recapYear()), orders = (await myOrders()).filter(function (o) { return o.status === 'delivered' && new Date(o.createdAt || o.at || o.date || 0).getFullYear() === +Y; });
        var h = await api('buddy', { action: 'history' }), ticks = (h && h.ticks) || {}, days = Object.keys(ticks).filter(function (k) { return k.slice(0, 4) === Y; }).sort();
        var am = 0, pm = 0; days.forEach(function (k) { if (ticks[k].am) am++; if (ticks[k].pm) pm++; });
        var best = 0, run = 0, prev = null;
        days.forEach(function (k) { if (!(ticks[k].am || ticks[k].pm)) return; var t = new Date(k + 'T12:00:00').getTime(); run = prev && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = t; });
        /* most used: products in the morning / night routine, counted on the days those routines were ticked */
        var q = plan(), use = {};
        (q.am || []).forEach(function (s) { var k = s.b + '|' + s.n; use[k] = (use[k] || 0) + am; });
        (q.pm || []).forEach(function (s) { var k = s.b + '|' + s.n; use[k] = (use[k] || 0) + pm; });
        var top = Object.keys(use).sort(function (a, b) { return use[b] - use[a]; })[0], topN = top ? use[top] : 0;
        /* products bought: how many orders each product was in */
        var inOrders = {}, names = {};
        orders.forEach(function (o) { var seen = {}; (o.items || []).forEach(function (it) { var k = (it.brand || '') + '|' + String(it.name || '').split(' · ')[0]; names[k] = 1; if (!seen[k]) { inOrders[k] = (inOrders[k] || 0) + 1; seen[k] = 1; } }); });
        var fav = Object.keys(inOrders).sort(function (a, b) { return inOrders[b] - inOrders[a]; })[0];
        if (!top && fav) { top = fav; topN = 0; }
        /* guilty pleasure: the most indulgent (highest priced) product they bought this year, other than the most used one */
        var price = {}; orders.forEach(function (o) { (o.items || []).forEach(function (it) { var k = (it.brand || '') + '|' + String(it.name || '').split(' · ')[0]; price[k] = Math.max(price[k] || 0, Number(it.price) || 0); }); });
        var treat = Object.keys(price).filter(function (k) { return k !== top; }).sort(function (a, b) { return price[b] - price[a]; })[0] || null;
        var f = foundList(), found = LIMITED.filter(function (s) { return f.indexOf(s.id) >= 0; }).length;
        var tried = Object.keys(names).length, routines = am + pm;
        var word = best >= 20 ? 'Glowing ✨' : routines >= 100 ? 'Dedicated 💪' : tried >= 10 ? 'Curious 🔍' : found >= 5 ? 'Playful 🎀' : routines >= 20 ? 'Consistent 🌿' : 'Fresh start 🌱';
        return { year: Y, tried: tried, routines: routines, am: am, pm: pm, streak: best, found: found, totalHidden: LIMITED.length, top: top, topN: topN, treat: treat, treatPrice: treat ? price[treat] : 0, word: word, triedList: Object.keys(names) };
    }
    function prodBy(key) { if (!key) return null; var s = key.split('|'); return prodFor(s[0] + ' ' + s[1]) || { brand: s[0], name: s[1] }; }
    function recapImg(p, cls) { if (p && p.img) { var im = el('img', cls || ''); im.src = p.img; im.alt = ''; im.onerror = function () { im.replaceWith(el('span', 'sh-emo', '🧴')); }; return im; } return el('span', 'sh-emo', '🧴'); }
    async function openRecap(slide) {
        var d = await recapData(); slide = slide || 0;
        var b = open('Your Newria recap ' + d.year + ' ✨', 'Newria AI looked back on your year of self care.');
        var c = el('div', 'mj');
        var dots = el('div', 'mj-dots'); for (var k = 0; k < 4; k++) dots.append(el('i', k === slide ? 'on' : ''));
        if (slide === 0) {
            var tp = prodBy(d.top);
            if (tp) {
                var top = el('div', 'mj-top'), tt = el('div');
                tt.append(el('small', '', 'Your most used product of ' + d.year), el('span', 'nm', tp.name), el('span', 'br', tp.brand), el('span', 'use', d.topN ? '☀️ Used in ' + d.topN + ' of your routines' : '🛍️ Your most purchased product'));
                top.append(el('span', 'rk', '#1'), recapImg(tp), tt); c.append(top);
            }
            var g = el('div', 'mj-grid');
            function tile(n, s) { var t = el('div', 'mj-t'); t.append(el('div', 'n', String(n)), el('small', '', s)); return t; }
            g.append(tile(d.tried, d.tried === 1 ? 'new product tried' : 'new products tried'), tile(d.routines, d.routines === 1 ? 'routine completed' : 'routines completed'), tile(d.streak, d.streak === 1 ? 'day in your longest streak 🔥' : 'days in your longest streak 🔥'), tile(d.found + ' of ' + d.totalHidden, 'hidden stickers found ✨'));
            var fp = prodBy(d.treat);
            if (fp) { var fv = el('div', 'mj-t mj-fav'), ft = el('div'); ft.append(el('small', '', 'Your guilty pleasure of the year'), el('b', '', fp.brand + ' ' + fp.name), el('small', '', 'Your most indulgent purchase this year' + (d.treatPrice ? ' · LKR\u00a0' + Number(d.treatPrice).toLocaleString('en-US') : '') + ' 💕')); fv.append(recapImg(fp), ft); g.append(fv); }
            var wd = el('div', 'mj-t mj-word'); wd.append(el('small', '', 'Newria AI’s word for your year'), el('div', 'w', d.word)); g.append(wd);
            c.append(g);
        } else if (slide === 1) {
            var g2 = el('div', 'mj-grid'), t1 = el('div', 'mj-t'), t2 = el('div', 'mj-t');
            t1.append(el('div', 'n', String(d.am)), el('small', '', 'morning routines ☀️')); t2.append(el('div', 'n', String(d.pm)), el('small', '', 'night routines 🌙'));
            var t3 = el('div', 'mj-t mj-word'); t3.append(el('small', '', 'Your longest streak'), el('div', 'w', d.streak + (d.streak === 1 ? ' day' : ' days') + ' 🔥'));
            g2.append(t1, t2, t3); c.append(el('p', 'mj-year', 'Your routines'), g2);
        } else if (slide === 2) {
            c.append(el('p', 'mj-year', 'Products you tried'));
            var g3 = el('div', 'mj-prods');
            d.triedList.slice(0, 12).forEach(function (k) { var p = prodBy(k), t = el('div', 'mj-p'); t.append(recapImg(p), el('small', '', p.brand)); g3.append(t); });
            if (!d.triedList.length) c.append(el('p', 'nwx-sub', 'Products from your delivered orders this year will appear here.'));
            c.append(g3);
        } else {
            c.append(talk('bd-talk', 'love', 'Thank you for glowing with Newria this year 💕 We look forward to seeing you in ' + (+d.year + 1) + ' ✨', 90));
        }
        c.append(dots); b.append(c);
        var r = el('div', 'nwx-btns nw-two');
        r.append(btn(slide < 3 ? 'Next ›' : 'Start again', function () { openRecap(slide < 3 ? slide + 1 : 0); }, 'alt'),
            btn('Share my recap', function () { api('admin', { action: 'event', ev: 'recap_share' }); shareSheet({ title: 'My Newria recap ' + d.year, text: 'My ' + d.year + ' with Newria: ' + d.routines + ' routines completed, a ' + d.streak + ' day streak and my word of the year is ' + d.word, url: location.origin }); }));
        b.append(r);
    }
    function renderRecapCard() {
        var o = document.getElementById('nwYear');
        if (!me() || !recapOpen()) { if (o) o.remove(); return; }
        var sec = profileCard('nwYear', ['nwBadges', 'nwMyOrders', 'nwPoints']); if (!sec) return;
        head(sec, 'Your Newria recap ' + recapYear() + ' ✨', 'Newria AI looked back on your year of self care. Open it before 15 January.');
        var r = el('div', 'nwx-btns'); r.append(btn('Open my recap', function () { openRecap(0); })); sec.append(r);
        var g = document.getElementById('nwGuard'); if (g) g.after(sec);
    }
    function recapNudge() {
        if (!me() || !recapOpen() || adm()) return; var k = 'nw_recap_' + recapYear(); if (store(k)) return;
        setTimeout(function () { if (!sleeping() && C() && C().say('Your Newria recap ' + recapYear() + ' is ready ✨ Open it on your profile!', 'excited', 9000)) store(k, 1); }, 14000);
    }


    /* =========================================================
       19. Never run out: one tap reorder from My shelf
       A product the customer had delivered before can be reordered with the same address and payment as their
       last order. It earns 100 points (double points) when delivered, once every 30 days per product (orders.js),
       and 3 reorders earn the Never run out badge (badges.js).
       ========================================================= */
    var RE_POINTS = 100, RE_GOAL = 3;
    function rs(n) { return 'LKR ' + Number(n || 0).toLocaleString('en-US'); }
    function itemKey(brand, name) { return sq((brand || '') + ' ' + String(name || '').split(' · ')[0]); }
    function deliveredAt(o) { var t = 0; (o.history || []).forEach(function (h) { if (h.s === 'delivered') t = h.at; }); return t; }
    function priceNow(it) {
        var parts = String(it.id || '').split('|'), card = null;
        try {
            document.querySelectorAll('.product-display-card[data-id="' + CSS.escape(parts[0]) + '"]').forEach(function (c) {
                if (card) return; if (!parts[1] || (c.dataset.vol || '') === parts[1]) card = c;
            });
        } catch (e) {}
        var p = card ? parseInt(card.dataset.price, 10) : 0;
        return p > 0 && !parts[2] ? p : Number(it.price) || 0;
    }
    /* what we know for one shelf product: the last order item, the last address, bonus or not, an open reorder */
    var stockNow = null;
    async function reorderInfo(dp) {
        var orders = await myOrders(), k = itemKey(dp.brand, dp.name), last = null, ship = null, method = 'bank', pending = null, recent = false;
        orders.slice().sort(function (a, b) { return b.at - a.at; }).forEach(function (o) {
            if (o.status === 'cancelled') return;
            if (!ship && o.shipping && o.shipping.address1) { ship = o.shipping; method = o.method === 'cod' ? 'cod' : 'bank'; }
            var it = (o.items || []).find(function (i) { return itemKey(i.brand, i.name) === k; }); if (!it) return;
            if (o.status === 'delivered' && !last) last = it;
            if (o.reorder && o.status !== 'delivered' && !pending) pending = o;
            if (o.reorder && Date.now() - o.at < 30 * 864e5) recent = true;
        });
        if (!last) return { none: true, pending: pending };
        /* no one tap reorder for a product that is out of stock: show Notify me instead */
        try { if (!stockNow || Date.now() - stockNow.at > 60e3) { var sr = await api('stock'); stockNow = { at: Date.now(), stock: (sr && sr.stock) || {} }; } } catch (e) {}
        var sk = sq(last.brand + ' ' + String(last.name).split(' · ')[0]);
        if (stockNow && stockNow.stock[sk] === 0) return { out: true, pending: pending };
        var item = { id: last.id, name: last.name, brand: last.brand, img: last.img || dp.img || '', price: priceNow(last), qty: 1 };
        return { item: item, bonus: !recent, ship: ship ? { name: ship.name || '', phone: ship.phone || '', email: ship.email || (me() && me().email) || '', address1: ship.address1 || '', address2: ship.address2 || '', city: ship.city || '', district: ship.district || '', postal: ship.postal || '', notes: '' } : null, method: method, pending: pending };
    }
    function earnFor(sub, used, bonus) { var n = Math.floor(Math.max(0, sub - used) / 100); return bonus ? Math.max(n, RE_POINTS) : n; }
    /* after a reorder is delivered, a fresh bottle goes on the shelf */
    async function shelfFresh() {
        var list = shelfList(); if (!list.length || !me()) return;
        var orders = await myOrders(), changed = false;
        list.forEach(function (x) {
            var dp = prodFor(x.name), k = dp ? itemKey(dp.brand, dp.name) : sq(x.name);
            orders.forEach(function (o) {
                if (!o.reorder || o.status !== 'delivered') return; var t = deliveredAt(o);
                if (t > x.at && (o.items || []).some(function (i) { return itemKey(i.brand, i.name) === k; })) { x.at = t; delete x.low; changed = true; }
            });
        });
        if (changed) { shelfSave(list); renderShelf(true); }
    }
    async function reorderBox(holder, x, dp) {
        var info = await reorderInfo(dp), what = dp.brand + ' ' + dp.name;
        holder.textContent = '';
        if (info.pending) { holder.append(talk('bd-talk', 'happy', 'Your new ' + what + ' is on its way 🚚 Newria AI will put a fresh bottle on your shelf when it arrives.', 56)); return; }
        if (info.out) {
            holder.append(talk('bd-talk', 'love', 'Your ' + what + ' is ' + (x.low ? 'almost finished' : 'running out soon') + ' 🫙 It is out of stock right now. Tap Notify me and we will tell you when it is back.', 56));
            var rn = el('div', 'nwx-btns'); rn.append(btn('Notify me', function () { C().view(dp.i); })); holder.append(rn); return;
        }
        if (info.none) {
            holder.append(talk('bd-talk', 'excited', x.low ? 'Your ' + what + ' is almost finished 🫙 Reorder now so you don’t miss a day.' : 'Your ' + what + ' should be used up soon ⏳', 56));
            var rr = el('div', 'nwx-btns'); rr.append(btn('Reorder ' + shortName(dp.name), function () { C().view(dp.i); })); holder.append(rr); return;
        }
        var box = el('div', 'nr-box'), r = el('div', 'nr-row'), t = el('div');
        if (info.item.img) { var im = el('img'); im.src = info.item.img; im.alt = ''; im.onerror = function () { im.replaceWith(el('span', 'sh-emo', '🧴')); }; r.append(im); } else r.append(el('span', 'sh-emo', '🧴'));
        t.append(el('small', '', (x.low ? 'Almost finished' : 'Running out soon') + ' 🫙 Never run out'), el('b', '', what));
        var pr = el('div', 'nr-pr'); pr.append(el('strong', '', rs(info.item.price)));
        if (info.bonus) pr.append(el('span', 'nr-off', '✨ Double points: earn ' + earnFor(info.item.price, 0, true)));
        t.append(pr); r.append(t); box.append(r);
        var go = el('button', 'nr-go', 'Reorder in one tap'); go.type = 'button'; go.onclick = function () { reorderSheet(dp, info); }; box.append(go);
        box.append(el('p', 'nr-note', 'Same address and payment as your last order. You can check everything before it is placed.'));
        /* the badge challenge */
        var stats = window.NewriaBadgeStats ? await window.NewriaBadgeStats() : {}, done = Math.min(RE_GOAL, (stats && stats.reorders) || 0);
        var ch = el('div', 'nr-ch-box'), ct = el('div'), steps = el('div', 'nr-steps');
        for (var k = 0; k < RE_GOAL; k++) steps.append(el('i', k < done ? 'on' : ''));
        ct.append(el('b', '', done >= RE_GOAL ? '🏆 Challenge done!' : '🏆 Never run out challenge'), el('small', '', done >= RE_GOAL ? 'You earned the Never run out badge. Keep reordering to earn double points.' : 'Reorder ' + RE_GOAL + ' times before a product runs out to earn the Never run out badge.'), steps, el('small', '', done + ' of ' + RE_GOAL + ' reorders done'));
        ch.append(el('span', 'nr-ch-ico', '🫙'), ct); box.append(ch);
        var sw = el('label', 'nr-sw'), inp = el('input'); inp.type = 'checkbox'; inp.className = 'pb-tg'; inp.setAttribute('role', 'switch'); inp.checked = store('nw_runout_remind') !== false;
        inp.onchange = function () { store('nw_runout_remind', inp.checked); };
        sw.append(el('span', '', 'Remind me before I run out of my other products'), inp, el('i')); box.append(sw);
        holder.append(box);
    }
    async function reorderFlow(dp) {
        var info = await reorderInfo(dp);
        if (info.none || info.pending || info.out) { C().view(dp.i); return; }
        reorderSheet(dp, info);
    }
    async function reorderSheet(dp, info) {
        var st = { qty: 1, method: info.method, pts: 0, ship: info.ship, edit: !info.ship, err: '' };
        var bal = 0, stats = {};
        try { var pr = await api('orders', { action: 'points' }); bal = pr && pr.points > 0 ? pr.points : 0; } catch (e) {}
        try { stats = window.NewriaBadgeStats ? await window.NewriaBadgeStats() : {}; } catch (e) {}
        var b = open('Reorder in one tap', info.ship ? 'Newria AI filled this in from your last order.' : 'Add where we should deliver it.');
        function draw() {
            b.textContent = '';
            var item = Object.assign({}, info.item, { qty: st.qty });
            var t = window.NewriaReorderTotals(item, st.ship && st.ship.district, st.pts);
            if (st.method === 'cod' && t.total >= t.codLimit) st.method = 'bank';
            /* product */
            var c1 = el('div', 'nr-card'), r = el('div', 'nr-row'), tt = el('div');
            if (item.img) { var im = el('img'); im.src = item.img; im.alt = ''; im.onerror = function () { im.replaceWith(el('span', 'sh-emo', '🧴')); }; r.append(im); } else r.append(el('span', 'sh-emo', '🧴'));
            var q = el('div', 'nr-qty'), minus = el('button', '', '−'), plus = el('button', '', '+');
            minus.type = plus.type = 'button'; minus.setAttribute('aria-label', 'One less'); plus.setAttribute('aria-label', 'One more');
            minus.disabled = st.qty <= 1; plus.disabled = st.qty >= 5;
            minus.onclick = function () { st.qty = Math.max(1, st.qty - 1); draw(); }; plus.onclick = function () { st.qty = Math.min(5, st.qty + 1); draw(); };
            q.append(minus, el('b', '', String(st.qty)), plus);
            tt.append(el('small', '', item.brand), el('b', '', String(item.name)), q); r.append(tt); c1.append(r);
            /* address */
            var c2 = el('div', 'nr-card');
            if (st.edit) c2.append(shipForm());
            else {
                var l1 = el('div', 'nr-lbl', 'Deliver to'), ch1 = el('button', 'nr-ch', 'Change'); ch1.type = 'button'; ch1.onclick = function () { st.edit = true; draw(); }; l1.append(ch1);
                c2.append(l1, el('b', '', st.ship.name), el('div', 'nr-addr', [st.ship.address1, st.ship.address2, st.ship.city, st.ship.district].filter(Boolean).join(', ')));
            }
            /* payment */
            var c3 = el('div', 'nr-card'), l2 = el('div', 'nr-lbl', 'Pay with'), ch2 = el('button', 'nr-ch', 'Change'); ch2.type = 'button';
            var codOk = t.total < t.codLimit;
            ch2.onclick = function () { st.method = st.method === 'cod' ? 'bank' : (codOk ? 'cod' : 'bank'); if (!codOk) st.err = 'Cash on delivery is for orders under ' + rs(t.codLimit) + '.'; draw(); };
            l2.append(ch2); c3.append(l2, el('b', '', st.method === 'cod' ? 'Cash on delivery' : 'Bank Transfer'));
            c3.append(el('small', 'nr-sm', st.method === 'cod' ? 'Pay in cash when your order arrives.' : 'We confirm your order once your transfer is received. The bank details are on the next screen.'));
            /* points */
            var c5 = el('div', 'nr-card nr-pts'), pl = el('div', 'nr-line'), earn = earnFor(t.subtotal, t.points, info.bonus);
            pl.append(el('span', '', '✨ Points you earn'), el('span', 'g', earn + (earn === 1 ? ' point' : ' points')));
            c5.append(pl, el('p', 'nr-note nr-l', info.bonus ? 'Double points for reordering.' : 'Double points are once a month for each product. You still earn your usual points.'));
            if (bal > 0) {
                var max = Math.min(bal, item.price * item.qty, CHECKOUT_CONFIG.maxPointsPerOrder);
                st.pts = [50, 100, 150, 200].filter(function (n) { return n <= st.pts && n <= max; }).pop() || 0;
                c5.append(el('p', 'nr-note nr-l', 'You have ' + bal + ' points.'), window.NewriaPointsPicker(st.pts, max, function (n) { st.pts = n; draw(); }));
            }
            /* totals */
            var c4 = el('div', 'nr-card');
            function line(a, v, cls) { var l = el('div', 'nr-line' + (cls ? ' ' + cls : '')); l.append(el('span', '', a), el('span', cls === 'g' ? 'g' : '', v)); c4.append(l); }
            line(shortName(dp.name) + ' × ' + st.qty, rs(t.subtotal));
            if (t.points) { var lp = el('div', 'nr-line'); lp.append(el('span', '', 'Points used'), el('span', 'g', '− ' + rs(t.points))); c4.append(lp); }
            line('Delivery', t.free ? 'Free' : st.ship && st.ship.district ? rs(t.delivery) : 'Add your district');
            var tl = el('div', 'nr-line t'); tl.append(el('span', '', 'Total'), el('span', '', rs(t.total))); c4.append(tl);
            b.append(c1, c2, c3, c5, c4);
            var msg = el('p', 'nr-err', st.err); st.err = '';
            var go = el('button', 'nr-go', 'Place my reorder'); go.type = 'button'; go.disabled = st.edit;
            go.onclick = async function () {
                if (st.edit || !st.ship) return;
                go.disabled = true;
                var res = await window.NewriaReorder({ item: item, shipping: st.ship, method: st.method, points: st.pts, reorder: info.bonus });
                if (!res || !res.ok) { st.err = res && res.error === 'cod' ? 'Cash on delivery is for orders under ' + rs(t.codLimit) + '. Please choose Bank Transfer.' : 'Something went wrong. Please try again.'; if (res && res.error === 'cod') st.method = 'bank'; draw(); return; }
                var was = Math.min(RE_GOAL, (stats && stats.reorders) || 0);
                placed(info.bonus && was === RE_GOAL - 1, earn, info.bonus, dp);
            };
            b.append(msg, go);
        }
        function shipForm() {
            var f = el('div', 'nr-form'), s0 = st.ship || { name: me() ? (me().name || '') : '', phone: '', email: me() ? me().email || '' : '', address1: '', address2: '', city: '', district: '', postal: '', notes: '' };
            f.append(el('div', 'nr-lbl', 'Deliver to'));
            function field(lbl, key, type, auto) { var i = el('input', 'bd-find'); i.type = type || 'text'; i.placeholder = lbl; i.setAttribute('aria-label', lbl); i.value = s0[key] || ''; if (auto) i.autocomplete = auto; i.maxLength = key === 'address1' ? 200 : 100; f.append(i); return i; }
            var nm = field('Full name', 'name', 'text', 'name'), ph = field('Contact number', 'phone', 'tel', 'tel'), a1 = field('Address', 'address1', 'text', 'address-line1'), ci = field('City', 'city', 'text', 'address-level2');
            var di = el('select', 'bd-find'); di.setAttribute('aria-label', 'District');
            var src = document.getElementById('shipDistrict');
            (src ? [].slice.call(src.options) : []).forEach(function (o) { var n = el('option', '', o.value ? o.textContent : 'District'); n.value = o.value; if (o.value === s0.district) n.selected = true; di.append(n); });
            f.append(di);
            var e = el('p', 'nr-err'), ok = btn('Use this address', function () {
                var v = { name: nm.value.trim(), phone: ph.value.trim(), address1: a1.value.trim(), city: ci.value.trim(), district: di.value };
                if (!v.name || String(v.phone).replace(/\D/g, '').length < 9 || !v.address1 || !v.city || !v.district) { e.textContent = 'Please fill in your name, contact number, address, city and district.'; return; }
                st.ship = Object.assign({}, s0, v); st.edit = false; draw();
            });
            var row = el('div', 'nwx-btns'); row.append(ok); if (st.ship) row.append(btn('Cancel', function () { st.edit = false; draw(); }, 'alt'));
            f.append(e, row); return f;
        }
        draw();
    }
    function placed(unlock, earn, bonus, dp) {
        var b = open(unlock ? 'Reorder placed 🎉' : 'Reorder placed ✨');
        var d = el('div', unlock ? 'nr-unlock' : 'nr-done');
        if (unlock) d.append(el('div', 'ico', '🫙'), el('h4', '', 'New badge unlocked!'), el('p', '', 'You finished the Never run out challenge with ' + RE_GOAL + ' reorders 🏆'));
        else d.append(el('div', 'big', '🫙✨'), el('p', '', 'Your ' + shortName(dp.name) + ' is on its way and should arrive in 2 to 3 days.'));
        d.append(el('p', 'nr-pts-big', '+' + earn + (earn === 1 ? ' point ✨' : ' points ✨')));
        d.append(el('p', 'nr-note', (bonus ? 'Your double points are added when your order is delivered.' : 'Your points are added when your order is delivered.') + (unlock ? ' Your new badge is on your profile now.' : ' Newria AI will also put a fresh bottle on My shelf for you.')));
        b.append(d);
        var go = el('button', 'nr-go', 'Track my order'); go.type = 'button'; go.onclick = close; b.append(go);
        if (unlock) { var sb = btn('See my badges', function () { close(); showPage('account-profile'); setTimeout(function () { var s = document.getElementById('nwBadges'); if (window.NWProfile) { NWProfile.tab('rewards'); s = document.getElementById('plTabs'); } if (s) s.scrollIntoView({ behavior: 'smooth' }); }, 400); }, 'alt'); var rw = el('div', 'nwx-btns'); rw.style.justifyContent = 'center'; rw.append(sb); b.append(rw); }
        setTimeout(function () { if (document.getElementById('nwShelf')) renderShelf(true); if (window.NewriaBadgesCheck) window.NewriaBadgesCheck(); }, 2500);
    }
    /* Newria AI's reminder on the home page, at most once every 3 days for each product */
    async function runoutNudge() {
        if (!me() || adm() || store('nw_runout_remind') === false || sleeping()) return;
        if (!document.body.classList.contains('on-home') || document.getElementById('nrHome')) { setTimeout(runoutNudge, 30000); return; }
        var wx = document.getElementById('nwx'); if (wx && !wx.hidden) { setTimeout(runoutNudge, 30000); return; }
        var seen = store('nw_runout_seen') || {}, list = shelfList().map(function (x) { return { x: x, inf: shelfInfo(x), p: prodFor(x.name) }; })
            .filter(function (o) { return o.p && (o.x.low || (o.inf.tag && o.inf.tag[0] !== 'out')) && !(Date.now() - (seen[sq(o.x.name)] || 0) < 3 * 864e5); });
        if (!list.length) return;
        var o = list[0], info = await reorderInfo(o.p); if (info.none || info.pending || info.out) return;
        seen[sq(o.x.name)] = Date.now(); store('nw_runout_seen', seen);
        var w = el('div'); w.id = 'nrHome'; w.setAttribute('role', 'status');
        var r = el('div', 'nr-row'), t = el('div');
        if (info.item.img) { var im = el('img'); im.src = info.item.img; im.alt = ''; im.onerror = function () { im.replaceWith(el('span', 'sh-emo', '🧴')); }; r.append(im); } else r.append(el('span', 'sh-emo', '🧴'));
        t.append(el('small', '', 'Newria AI'), el('b', '', 'Your ' + shortName(o.p.name) + ' is ' + (o.x.low ? 'almost finished' : 'running out soon') + ' 🫙'));
        if (info.bonus) { var pr = el('div', 'nr-pr'); pr.append(el('span', 'nr-off', '✨ Earn double points if you reorder now')); t.append(pr); }
        r.append(t); w.append(r);
        var bb = el('div', 'bb'), a = el('button', 'k', 'Reorder'), later = el('button', '', 'Later'); a.type = later.type = 'button';
        a.onclick = function () { w.remove(); reorderSheet(o.p, info); }; later.onclick = function () { w.remove(); };
        bb.append(a, later); w.append(bb); document.body.append(w);
    }

    /* =========================================================
       20. Admin dashboard (owner and staff accounts, server: admin.js, roles.js)
       ========================================================= */
    var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var PAGES = [['home', 'Home'], ['skincare', 'Skincare'], ['makeup', 'Lipcare'], ['brand', 'Brand pages'], ['learn', 'Learn'], ['profile', 'Profile']];
    var BADGE_NAMES = { first_order: 'First order', reviewer: 'Reviewer', routine_pro: 'Routine pro', storyteller: 'Storyteller', glow_streak: 'Glow streak', community_pal: 'Community pal', sun_smart: 'Sun smart', glow_tracker: 'Glow tracker', never_run_out: 'Never run out', glow_queen: 'Glow queen', buddy_up: 'Buddy up', week_glow: '7 day glow', shelf_star: 'Shelfie', safety_first: 'Safety first', sticker_hunter: 'Sticker hunter', link_visit: 'Spread the word', link_visit3: 'Buzz maker', friend_join: 'Friend finder', friend_join3: 'Glow squad', friend_order: 'Brand ambassador', share_wa: 'WhatsApp shout out', share_ig: 'Insta shout out', share_tt: 'TikTok shout out', share_fb: 'Facebook shout out', share_story: 'Story sharer', big_basket: 'Big basket', brand_explorer: 'Brand explorer', loyal_glow: 'Loyal glow', fortnight_glow: '14 day glow', cat_parent: 'Newria AI friend', sun_catcher: 'Sun catcher (old)' };
    var PT_NAMES = { challenge: 'Challenge points', earned: 'Earned on orders', reorder: 'Reorder points', adjust_add: 'Added by Newria', adjust_remove: 'Removed by Newria', used: 'Used at checkout', returned: 'Given back (cancelled orders)', reversed: 'Taken back (cancelled orders)', game: 'Game rewards' };
    function owner() { var u = me(); return !!(u && u.role === 'owner'); }
    function rsA(n) { return 'LKR ' + Number(n || 0).toLocaleString('en-US'); }
    function aWhen(t) { var d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); }
    function aRow(a, b) { var r = el('div', 'ad-row'); r.append(el('span', '', a), typeof b === 'string' || typeof b === 'number' ? el('b', '', String(b)) : b); return r; }
    function aErr(box, r) { box.append(el('p', 'ad-err', (r && r.error) || 'Could not load this right now. Please try again.')); }
    function renderAdmin() {
        var o = document.getElementById('nwAdmin');
        if (!adm()) { if (o) o.remove(); return; }
        var sec = profileCard('nwAdmin', ['pfCard']); if (!sec) return;
        head(sec, 'Admin dashboard', 'Signed in as ' + (owner() ? 'Owner' : 'Staff') + '. Customer cards are hidden on admin accounts.');
        var T = [
            ['📦', 'Orders', 'Status, reorders and filters', function () { if (window.NewriaOrders) NewriaOrders.admin(); }],
            ['📊', 'Stock', 'Stock levels and Notify me lists', function () { if (window.NewriaStockScreen) NewriaStockScreen(); }],
            ['📈', 'Insights', 'This month at a glance', adInsights],
            ['💬', 'Messages', 'Customer messages from Contact us', adMessages],
            ['👀', 'Visitors', 'Who visits and where they come from', adVisitors],
            ['🫙', 'Running out soon', 'What customers will need next', adDemand],
            ['🛡️', 'Moderation', 'Reported Community messages', adModeration],
            ['🎀', 'Limited stickers', 'Months, pages and stats', adStickers]
        ];
        T.splice(1, 0, ['🧾', 'Supplier list', 'Daily order list to copy and send', function () { if (window.NewriaSupplierList) NewriaSupplierList(); }]);
        if (owner()) T.push(['✨', 'Ask my shop', 'Best sellers, reorders and payments', adAskShop], ['📣', 'Post writer', 'Instagram, TikTok and email texts', adPost], ['🔎', 'What customers ask for', 'Topics and products they want, by week', adAsked]);
        if (owner()) T.push(['✏️', 'Edit products', 'Add, remove and edit', function () { if (window.NewriaProductEditor) NewriaProductEditor(); }]);
        if (owner()) T.push(['🔐', 'Owner safe', 'WhatsApp number, email, Instagram and bank details', function () { if (window.NewriaSafe) NewriaSafe(); }]);
        if (owner()) T.push(['🖼️', 'Home banner', 'Upload photos and videos', adBanner]);
        if (owner()) T.push(['🗂️', 'Categories', 'Add, remove, rename and move', siteAdmin('cats')], ['🧩', 'Page layout', 'Change the homepage and other pages', siteAdmin('layout')], ['🧴', 'Category pictures', 'Moving product pictures', adTiles], ['🎬', 'TikToks', 'Add, remove and change the order', adTikToks],
            ['📰', 'Latest news', 'Order, hide and add news', siteAdmin('news')], ['📝', 'Website words', 'Promises, About Us and working hours', siteAdmin('words')], ['💌', 'Routine card', 'Words and colours of Share my routine', siteAdmin('rcard')]);
        if (owner()) T.push(['🏷️', 'Prices', 'Change the price of any product', function () { if (window.NewriaPriceScreen) NewriaPriceScreen(); }]);
        if (owner()) T.push(['👤', 'Customers', 'Accounts, points and data', adCustomers], ['⚙️', 'Shop settings', 'Ordering, delivery, codes, payment', adShop], ['✨', 'Website extras', 'Offers, kits, home rows, gifts, expiry, email list', adExtras], ['📊', 'Sales report', 'Daily sales and profit chart, best sellers, cost prices', adSales], ['🎟️', 'Gift vouchers', 'Codes, balances and where they were used', adVouchers], ['👥', 'Staff', 'Who can use the admin', adStaff], ['⬇️', 'Downloads', 'Orders, customers, backup', adDownloads], ['🧾', 'Activity', 'Who changed what', adActivity]);
        var g = el('div', 'ad-grid');
        T.forEach(function (t) { var b = el('button', 'ad-tile'); b.type = 'button'; b.dataset.k = t[1]; b.append(el('span', 'ic', t[0]), el('b', '', t[1]), el('small', '', t[2])); b.onclick = t[3]; g.append(b); });
        var urg = el('button', 'ad-urgent'); urg.type = 'button'; urg.hidden = true;
        urg.onclick = function () { if (window.NewriaOrders) NewriaOrders.admin('bankwait'); };
        sec.append(urg, g);
        adUrgent(urg, g.firstChild);
        msgCount([].find.call(g.children, function (b) { return b.dataset.k === 'Messages'; }));
    }
    /* the number of new customer messages on the Messages tile */
    var msgTimer = 0;
    async function msgCount(tile) {
        clearTimeout(msgTimer);
        if (!tile || !tile.isConnected) return;
        var r = await api('messages', { action: 'list' });
        var old = tile.querySelector('.ad-count'); if (old) old.remove();
        if (r && r.ok && r.unread) tile.append(el('span', 'ad-count', String(r.unread)));
        msgTimer = setTimeout(function () { msgCount(tile); }, 60000);
    }
    /* Contact us messages: read and reply. The customer sees the reply in Contact us on the website. */
    function mWhen(t) { var d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }
    async function adMessages() {
        var b = open('Messages', 'Messages customers sent from Contact us. Your reply shows in their Contact us with a new message alert.');
        var r = await api('messages', { action: 'list' }); if (!r || !r.ok) return aErr(b, r);
        if (!r.threads.length) { b.append(el('p', 'ad-sub', 'No messages yet. They show here when a customer sends one from Contact us.')); return; }
        r.threads.forEach(function (t) {
            var c = el('button', 'x-card nwm-ad-item' + (t.unread ? ' new' : '')); c.type = 'button';
            var top = el('div', 'nwm-ad-top'); top.append(el('b', '', t.name), el('small', '', mWhen(t.updated)));
            c.append(top);
            if (t.subject) c.append(el('small', 'nwm-ad-subj', t.subject));
            c.append(el('p', 'ad-sub', (t.lastFrom === 'a' ? 'You: ' : '') + t.last));
            if (t.unread) c.append(el('span', 'ad-pill low', t.unread === 1 ? 'New message' : t.unread + ' new messages'));
            c.onclick = function () { adThread(t.id); };
            b.append(c);
        });
    }
    async function adThread(id) {
        var b = open('Messages', '');
        var r = await api('messages', { action: 'thread', id: id }); if (!r || !r.ok) return aErr(b, r);
        msgCount(document.querySelector('.ad-tile[data-k="Messages"]'));
        var t = r.thread, info = el('div', 'x-card');
        info.append(el('b', '', t.name), aRow('Email', t.email || 'Not given'), aRow('Phone', t.phone || 'Not given'), aRow('Account', t.account ? 'Has a Newria account' : 'Guest'));
        var list = el('div', 'nwm-list');
        function draw(th) {
            list.textContent = '';
            th.msgs.forEach(function (m) {
                var w = el('div', 'nwm-msg ' + (m.from === 'a' ? 'team' : 'cust'));
                w.append(el('small', '', (m.from === 'a' ? 'Newria team' : th.name) + ' · ' + mWhen(m.at) + (m.from === 'c' && m.subject ? ' · ' + m.subject : '')), el('p', '', m.text));
                list.append(w);
            });
        }
        draw(t);
        var ta = el('textarea', 'nwm-reply'); ta.rows = 4; ta.maxLength = 2000; ta.placeholder = 'Write your reply'; ta.setAttribute('aria-label', 'Your reply');
        var msg = el('p', 'ad-sub');
        var row = el('div', 'nwx-btns');
        var sendB = btn('Send reply', async function () {
            var text = ta.value.trim(); if (!text) { msg.textContent = 'Please write your reply.'; return; }
            sendB.disabled = true; msg.textContent = 'Sending…';
            var x = await api('messages', { action: 'reply', id: t.id, text: text });
            sendB.disabled = false;
            if (x && x.ok) { ta.value = ''; draw(x.thread); msg.textContent = 'Sent. The customer sees it in Contact us.'; }
            else msg.textContent = (x && x.error) || 'Could not send. Please try again.';
        });
        /* Newria AI writes a draft into the box. Nothing is sent until Send reply is pressed */
        var aiRow = el('div', 'ai-tools'), note = el('p', 'ad-sub ai-check'); note.hidden = true; note.setAttribute('aria-live', 'polite');
        function aiB(label, mode) {
            return btn(label, async function () {
                if (mode === 'write' && ta.value.trim() && ta.value !== ta.dataset.ai && !confirm('Replace what you have written with a new draft?')) return;
                if (mode !== 'write' && !ta.value.trim()) { msg.textContent = 'Write a reply first or tap Write a reply.'; return; }
                var bs = aiRow.querySelectorAll('button'); [].forEach.call(bs, function (x) { x.disabled = true; }); msg.textContent = 'Newria AI is writing…'; note.hidden = true;
                var x = await api('admin', { action: 'aiReply', id: t.id, mode: mode, draft: ta.value });
                [].forEach.call(bs, function (y) { y.disabled = false; });
                if (!x || !x.ok) { msg.textContent = (x && x.error) || 'Could not write a draft. Please try again.'; return; }
                ta.value = ta.dataset.ai = x.text; grow(ta); msg.textContent = 'Draft ready. Read it, change what you like, then press Send reply.';
                if (x.check) { note.textContent = 'Before you send: ' + x.check; note.hidden = false; }
            }, 'alt');
        }
        aiRow.append(aiB('✨ Write a reply', 'write'), aiB('Shorter', 'short'), aiB('Warmer', 'warm'));
        ta.addEventListener('input', function () { grow(ta); });
        row.append(sendB, btn('All messages', adMessages, 'alt'));
        if (owner()) row.append(btn('Delete conversation', async function () {
            if (!confirm('Delete this conversation with ' + t.name + '? This cannot be undone.')) return;
            var x = await api('messages', { action: 'delete', id: t.id });
            if (x && x.ok) adMessages(); else msg.textContent = (x && x.error) || 'Could not delete.';
        }, 'alt'));
        b.append(info, list, aiRow, ta, note, row, msg);
    }

    /* ---------- Newria AI for the owner (server: ai-admin.js) ---------- */
    function grow(t) { t.style.height = 'auto'; if (t.scrollHeight) t.style.height = Math.min(520, t.scrollHeight + 4) + 'px'; }
    function chipRow(list, pick, label) {
        var r = el('div', 'ai-chipr'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', label);
        list.forEach(function (x) { var c = el('button', 'ai-chipb', x[1]); c.type = 'button'; c.setAttribute('aria-pressed', 'false'); c.onclick = function () { mark(c); pick(x[0]); }; r.append(c); });
        function mark(c) { [].forEach.call(r.children, function (y) { y.setAttribute('aria-pressed', y === c ? 'true' : 'false'); }); }
        r.pick = function (i) { if (i < 0) mark(null); else r.children[i].click(); };
        return r;
    }
    function aiRows(box, rows) {
        rows.forEach(function (x) { var w = el('div', 'ai-bar'); w.append(el('span', '', x.label), el('b', '', x.value)); if (x.pct) { var u = el('u'), i = el('i'); i.style.width = x.pct + '%'; u.append(i); w.append(u); } box.append(w); });
    }
    function adAskShop() {
        var b = open('Ask my shop', 'Answers from your own orders and stock. Test and cancelled orders are not counted.'), n = 0;
        var out = el('div', 'x-card'); out.setAttribute('aria-live', 'polite');
        async function go(body) {
            var me1 = ++n; out.textContent = ''; out.append(el('p', 'ad-sub', body.q ? 'Newria AI is checking your numbers…' : 'Checking…'));
            var r = await api('admin', Object.assign({ action: 'aiShop' }, body)); if (me1 !== n) return;
            out.textContent = ''; if (!r || !r.ok) return aErr(out, r);
            if (body.q) out.append(el('b', '', body.q));
            out.append(el('p', 'ai-answer', r.text)); aiRows(out, r.rows || []);
            if (r.by === 'ai') out.append(el('small', 'ad-sub', 'Written by Newria AI from your shop’s numbers. Check the Sales report before a big decision.'));
        }
        var chips = chipRow([['best', 'What sold best this month?'], ['reorder', 'What should I reorder?'], ['unpaid', 'Who still has to pay?'], ['compare', 'How is this month going?'], ['slow', 'What is not selling?']], function (k) { go({ preset: k }); }, 'Ready questions');
        var f = el('form', 'ad-search'), i = el('input', 'bd-find'); i.maxLength = 300; i.placeholder = 'Ask anything about your shop'; i.setAttribute('aria-label', 'Your question'); i.enterKeyHint = 'send';
        var ok = el('button', 'nwx-btn', 'Ask'); ok.type = 'submit'; f.append(i, ok);
        f.onsubmit = function (e) { e.preventDefault(); var q = i.value.trim(); if (q.length < 3) return; chips.pick(-1); i.blur(); go({ q: q }); };
        b.append(chips, f, out); chips.pick(0);
    }
    function adPost() {
        var b = open('Post writer', 'Choose a product and where it is going. Copy the text when you are happy with it.'), chosen = null, channel = 'instagram';
        var find = el('input', 'bd-find'); find.type = 'search'; find.placeholder = 'Search for a product'; find.setAttribute('aria-label', 'Search for a product');
        var hits = el('div'), card = el('div', 'x-card'), msg = el('p', 'ad-sub'); card.hidden = true; msg.setAttribute('aria-live', 'polite');
        var name = el('b'), note = el('input', 'bd-find'), ta = el('textarea', 'nwm-reply'); note.maxLength = 300; note.placeholder = 'Anything to mention? (optional)'; note.setAttribute('aria-label', 'Anything to mention'); ta.rows = 8; ta.setAttribute('aria-label', 'The text'); ta.hidden = true; ta.oninput = function () { grow(ta); };
        find.oninput = function () {
            hits.textContent = ''; var w = find.value.toLowerCase().split(/\s+/).filter(Boolean); if (!w.length || !window.NewriaCat) return;
            var l = NewriaCat.catalog().filter(function (p) { var t = (p.brand + ' ' + p.name).toLowerCase(); return w.every(function (x) { return t.indexOf(x) >= 0; }); }).slice(0, 6);
            if (!l.length) hits.append(el('p', 'ad-sub', 'No product found.'));
            l.forEach(function (p) { var c = el('button', 'ad-cust'); c.type = 'button'; var d = el('div'); d.append(el('b', '', p.name), el('small', '', p.brand)); c.append(d); c.onclick = function () { chosen = p; hits.textContent = ''; find.value = ''; name.textContent = p.brand + ' ' + p.name; card.hidden = false; ta.hidden = copy.hidden = true; ta.value = ''; msg.textContent = ''; }; hits.append(c); });
        };
        var chips = chipRow([['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['email', 'Email']], function (k) { channel = k; }, 'Where it is going');
        var write = btn('Write it', async function () {
            write.disabled = true; msg.textContent = 'Newria AI is writing…';
            var r = await api('admin', { action: 'aiPost', id: chosen.card.dataset.id, channel: channel, about: chosen.desc.slice(0, 900), note: note.value });
            write.disabled = false; if (!r || !r.ok) { msg.textContent = (r && r.error) || 'Could not write it. Please try again.'; return; }
            ta.hidden = copy.hidden = false; ta.value = r.text; grow(ta); write.textContent = 'Write another one'; msg.textContent = 'Read it before you post. You can change anything.';
        });
        var copy = btn('Copy', async function () { try { await navigator.clipboard.writeText(ta.value); } catch (e) { ta.select(); document.execCommand('copy'); } copy.textContent = 'Copied ✓'; setTimeout(function () { copy.textContent = 'Copy'; }, 1800); }, 'alt'); copy.hidden = true;
        var acts = el('div', 'nwx-btns'); acts.append(write, copy);
        card.append(name, chips, note, ta, acts, msg); b.append(find, hits, card); chips.pick(0);
    }
    async function adAsked() {
        var b = open('What customers ask for', 'Counted from Newria AI chats. Only topics and products are kept, never names or messages.');
        var r = await api('admin', { action: 'aiAsked' }); if (!r || !r.ok) return aErr(b, r);
        if (!r.weeks.length) { b.append(el('p', 'ad-sub', 'Nothing yet. This fills up as customers chat with Newria AI.')); return; }
        var sel = el('select', 'bd-find'), box = el('div'); sel.setAttribute('aria-label', 'Week');
        var day = function (d) { return new Date(d + 'T06:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
        r.weeks.forEach(function (w, i) { sel.append(new Option(w.week === r.now ? 'This week' : 'Week from ' + day(w.week), i)); });
        function draw() {
            var w = r.weeks[sel.value], a = el('div', 'x-card'), c = el('div', 'x-card'), max = w.topics.length ? w.topics[0].n : 1; box.textContent = '';
            a.append(el('b', '', 'Asked about most')); if (!w.topics.length) a.append(el('p', 'ad-sub', 'Nothing counted this week.'));
            aiRows(a, w.topics.map(function (t) { return { label: t.name, value: String(t.n), pct: Math.max(4, Math.round(t.n / max * 100)) }; }));
            c.append(el('b', '', 'Wanted, but not in your shop')); if (!w.wanted.length) c.append(el('p', 'ad-sub', 'Nobody asked for something you do not have.'));
            aiRows(c, w.wanted.map(function (t) { return { label: t.name, value: t.n === 1 ? '1 customer' : t.n + ' customers' }; }));
            box.append(a, c);
        }
        sel.onchange = draw; b.append(sel, box); draw();
    }
    /* bank transfers waiting to be confirmed: shown at the top of the admin dashboard */
    var urgTimer = 0;
    async function adUrgent(box, tile) {
        clearTimeout(urgTimer);
        if (!box.isConnected) return;
        var r = await api('orders', { action: 'list' });
        if (r && r.ok) {
            var list = (r.orders || []).filter(function (o) { return window.NewriaOrders && NewriaOrders.urgent(o); });
            var ready = list.filter(function (o) { return o.slips && o.slips.length; }).length, wait = list.length - ready;
            box.textContent = ''; box.hidden = !list.length;
            box.append(el('span', 'ad-urgent-dot'), el('b', '', 'Urgent: ' + list.length + (list.length === 1 ? ' bank transfer' : ' bank transfers') + ' to confirm'),
                el('small', '', [ready ? ready + (ready === 1 ? ' slip ready to verify' : ' slips ready to verify') : '', wait ? wait + ' waiting for the customer\u2019s slip' : ''].filter(Boolean).join(' · ') + '. Tap to open.'));
            var old = tile && tile.querySelector('.ad-count'); if (old) old.remove();
            if (tile && list.length) tile.append(el('span', 'ad-count', String(list.length)));
        }
        urgTimer = setTimeout(function () { adUrgent(box, tile); }, 60000);
    }
    async function adInsights() {
        var b = open('Insights', 'This month. Test orders from admin accounts are not counted.');
        var r = await api('admin', { action: 'insights' }); if (!r || !r.ok) return aErr(b, r);
        var g = el('div', 'ad-stats');
        [[r.orders, 'orders']].concat(r.sales === null ? [] : [[rsA(r.sales), 'sales']]).concat([ [r.reorders, 'one tap reorders'], [r.repeat + ' of ' + r.customers, 'repeat customers'], [r.buddies, 'routine buddy pairs'], [r.finds, 'hidden stickers found'], [r.stickerShares, 'sticker shares'], [r.recapShares, 'recap shares'], [r.pointsGiven, 'points given']])
            .forEach(function (x) { var t = el('div', 'ad-stat'); t.append(el('b', '', String(x[0])), el('small', '', x[1])); g.append(t); });
        b.append(g);
        var c1 = el('div', 'x-card'); c1.append(el('b', '', 'Most used products'), el('small', '', 'From customers’ morning and night routines'));
        if (!r.topProducts.length) c1.append(el('p', 'ad-sub', 'No routines saved yet.'));
        r.topProducts.forEach(function (p, i) { c1.append(aRow((i + 1) + '. ' + p.name, p.n + (p.n === 1 ? ' customer' : ' customers'))); });
        var c2 = el('div', 'x-card'); c2.append(el('b', '', 'Badges earned'));
        var bk = Object.keys(r.badges || {}); if (!bk.length) c2.append(el('p', 'ad-sub', 'No badges earned yet.'));
        bk.sort(function (a, z) { return r.badges[z] - r.badges[a]; }).forEach(function (k) { c2.append(aRow(BADGE_NAMES[k] || k, r.badges[k])); });
        b.append(c1, c2);
    }
    /* cookie free visitor counts (see visits.js) */
    var VSRC = { instagram: 'Instagram', google: 'Google', tiktok: 'TikTok', facebook: 'Facebook', whatsapp: 'WhatsApp', direct: 'Typed the address or a saved link', other: 'Other websites' };
    async function adVisitors(days) {
        days = days === 30 ? 30 : 7;
        var b = open('Visitors', 'Counted without cookies. The Newria team\u2019s own visits are not counted.');
        var sw = el('div', 'nwx-btns');
        [7, 30].forEach(function (n) { var x = btn('Last ' + n + ' days', function () { adVisitors(n); }, n === days ? '' : 'alt'); sw.append(x); });
        b.append(sw);
        var r = await api('admin', { action: 'visitors', days: days }); if (!r || !r.ok) return aErr(b, r);
        var g = el('div', 'ad-stats');
        [[r.visitors.toLocaleString('en-US'), 'visitors'], [r.views.toLocaleString('en-US'), 'page views'], [r.visitors ? (Math.round(r.orders / r.visitors * 1000) / 10) + '%' : '0%', 'placed an order']]
            .forEach(function (x) { var t = el('div', 'ad-stat'); t.append(el('b', '', String(x[0])), el('small', '', x[1])); g.append(t); });
        b.append(g);
        var c0 = el('div', 'x-card'); c0.append(el('b', '', 'Visitors each day'));
        var max = Math.max.apply(null, r.days.map(function (d) { return d.v; }).concat([1]));
        var bars = el('div', 'ad-vbars' + (days === 30 ? ' many' : ''));
        r.days.forEach(function (d) {
            var col = el('div', 'ad-vbar'), dt = new Date(d.day + 'T00:00:00');
            col.title = dt.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + ': ' + d.v;
            var bar = el('i'); bar.style.height = 'calc((100% - 20px) * ' + Math.max(0.02, d.v / max).toFixed(3) + ')';
            col.append(bar, el('small', '', days === 30 ? (dt.getDate() % 5 === 1 ? String(dt.getDate()) : '') : dt.toLocaleDateString('en-GB', { weekday: 'short' })));
            bars.append(col);
        });
        c0.append(bars);
        var c1 = el('div', 'x-card'); c1.append(el('b', '', 'Where they came from'));
        var tot = r.sources.reduce(function (t, x) { return t + x[1]; }, 0);
        if (!tot) c1.append(el('p', 'ad-sub', 'Nothing yet. This fills up as people visit.'));
        r.sources.forEach(function (x) { c1.append(aRow(VSRC[x[0]] || x[0], Math.round(x[1] / tot * 100) + '%')); });
        var c2 = el('div', 'x-card'); c2.append(el('b', '', 'Most opened products'), el('small', '', 'Times View details was opened'));
        if (!r.products.length) c2.append(el('p', 'ad-sub', 'Nothing yet.'));
        r.products.forEach(function (x, i) { c2.append(aRow((i + 1) + '. ' + x[0], x[1])); });
        var c3 = el('div', 'x-card'), dv = r.devices.phone + r.devices.laptop; c3.append(el('b', '', 'Device'));
        c3.append(aRow('Phone', dv ? Math.round(r.devices.phone / dv * 100) + '%' : '0%'), aRow('Laptop or tablet', dv ? Math.round(r.devices.laptop / dv * 100) + '%' : '0%'));
        b.append(c0, c1, c2, c3);
    }
    async function adDemand() {
        var b = open('Running out soon', 'Products customers marked almost finished or that expire within a month, on My shelf. Restock these first.');
        var r = await api('admin', { action: 'demand' }); if (!r || !r.ok) return aErr(b, r);
        if (!r.products.length) { b.append(el('p', 'ad-sub', 'Nothing yet. This fills up as customers use My shelf.')); return; }
        var c = el('div', 'x-card');
        r.products.forEach(function (p) {
            var d = el('div', 'ad-dem'), t = el('div');
            t.append(el('b', '', p.name), el('small', '', [p.low ? p.low + ' almost finished' : '', p.soon ? p.soon + ' expiring soon' : ''].filter(Boolean).join(' · ')));
            var st = el('span', 'ad-pill ' + (p.stock === 0 ? 'out' : p.stock === null ? '' : p.stock < p.people ? 'low' : 'ok'), p.stock === null ? 'Stock not set' : p.stock === 0 ? 'Out of stock' : 'In stock: ' + p.stock);
            d.append(el('span', 'ad-n', String(p.people)), t, st); c.append(d);
        });
        b.append(c, el('p', 'ad-sub', 'The number on the left is how many customers need it soon.'));
    }
    async function adModeration() {
        var b = open('Moderation', 'Community messages that customers reported.');
        var r = await api('admin', { action: 'reports' }); if (!r || !r.ok) return aErr(b, r);
        if (!r.messages.length) { b.append(el('p', 'ad-sub', 'No reported messages. All clear ✨')); return; }
        r.messages.forEach(function (m) {
            var c = el('div', 'x-card ad-rep'), msg = el('p', 'ad-sub');
            c.append(el('b', '', m.name), el('small', '', aWhen(m.at) + ' · reported ' + m.reports + (m.reports === 1 ? ' time' : ' times')), el('p', 'ad-quote', m.text || '(photo)'));
            if (m.image) { var ph = el('img'); ph.src = m.image; ph.alt = 'Reported photo'; ph.style.cssText = 'display:block;max-width:100%;max-height:220px;border-radius:12px;margin:8px 0'; c.append(ph); }
            var row = el('div', 'nwx-btns');
            row.append(btn('Keep it', async function () { await api('admin', { action: 'dismiss', id: m.id }); c.remove(); }, 'alt'));
            if (r.owner) {
                row.append(btn('Remove message', async function () { var x = await api('community', { action: 'delete', id: m.id }); if (x && x.ok) c.remove(); else msg.textContent = (x && x.error) || 'Could not remove.'; }));
                var hb = btn(m.hidden ? 'Show their badges' : 'Hide their badges', async function () { m.hidden = !m.hidden; await api('admin', { action: 'hideBadges', mid: m.id, hide: m.hidden }); hb.textContent = m.hidden ? 'Show their badges' : 'Hide their badges'; }, 'alt');
                var bl = btn(m.blocked ? 'Allow friend requests' : 'Block friend requests', async function () { m.blocked = !m.blocked; await api('admin', { action: 'block', mid: m.id, block: m.blocked }); bl.textContent = m.blocked ? 'Allow friend requests' : 'Block friend requests'; }, 'alt');
                row.append(hb, bl);
            }
            c.append(row, msg); b.append(c);
        });
    }
    async function adStickers() {
        var b = open('Limited stickers', 'Choose the month and page for each hidden sticker or turn it off.');
        var r = await api('admin', { action: 'stickers' }); if (!r || !r.ok) return aErr(b, r);
        var set = r.settings || {};
        var cm = new Date().getMonth() + 1, ord = function (m) { return (m - cm + 12) % 12; };   /* this month first */
        LIMITED.slice().sort(function (a, z) { return ord(a.m) - ord(z.m); }).forEach(function (s) {
            var d = LIM_DEF.find(function (x) { return x.id === s.id; }) || s, o = set[s.id] || {};
            var c = el('div', 'x-card ad-stk'), top = el('div', 'ad-stk-top'), pic = el('span', 'ad-stk-pic');
            if (s.art) { var im = el('img'); im.alt = ''; pic.append(im); STK_ART(s.art).then(function (cv) { if (cv) im.src = cv.toDataURL('image/png'); }); } else { pic.style.background = s.bg; pic.append(dressedPic(s.k, s.mood, 52)); }
            var t = el('div'); t.append(el('b', '', s.cap), el('small', '', 'Found by ' + ((r.finds || {})[s.id] || 0) + ' · shared ' + ((r.shares || {})[s.id] || 0) + (s.day ? ' · one day only (' + s.day + ')' : '')));
            top.append(pic, t);
            var mo = el('select', 'bd-find'); mo.setAttribute('aria-label', 'Month for ' + s.cap);
            MONTHS.forEach(function (n, i) { var op = el('option', '', n); op.value = i + 1; if ((o.m || d.m) === i + 1) op.selected = true; mo.append(op); });
            var pg = el('select', 'bd-find'); pg.setAttribute('aria-label', 'Page for ' + s.cap);
            PAGES.forEach(function (p) { var op = el('option', '', p[1]); op.value = p[0]; if ((o.where || d.where) === p[0]) op.selected = true; pg.append(op); });
            var sw = el('label', 'pb-sw'), inp = el('input'); inp.type = 'checkbox'; inp.className = 'pb-tg'; inp.setAttribute('role', 'switch'); inp.checked = !o.off;
            sw.append(el('span', '', 'Show this sticker'), inp, el('i'));
            var note = el('small', 'ad-sub');
            async function save() {
                note.textContent = 'Saving…';
                var x = await api('admin', { action: 'sticker', id: s.id, m: Number(mo.value), where: pg.value, off: !inp.checked });
                if (x && x.ok) { set = x.settings; applyStickerSettings(set); note.textContent = 'Saved ✓'; } else note.textContent = (x && x.error) || 'Could not save.';
            }
            mo.onchange = pg.onchange = inp.onchange = save;
            var sel = el('div', 'ad-two'); sel.append(mo, pg);
            c.append(top, sel, sw, note); b.append(c);
        });
    }
    async function adCustomers() {
        var b = open('Customers', 'Tap a customer to manage their account. Search by name, email or phone.');
        var rep = btn('This month’s points report', adPointsReport, 'alt'); b.append(rep);
        var q = el('input', 'bd-find'); q.type = 'search'; q.placeholder = 'Name, email or phone'; q.setAttribute('aria-label', 'Search customers');
        var count = el('p', 'ad-sub'), out = el('div'), from = 0;
        var more = btn('Show more', function () { load(false); }, 'alt'); more.style.display = 'none';
        async function load(fresh) {
            if (fresh) { from = 0; out.textContent = ''; count.textContent = 'Loading…'; }
            var r = await api('admin', { action: 'find', q: q.value.trim(), from: from });
            if (!r || !r.ok) { count.textContent = ''; return aErr(out, r); }
            count.textContent = r.total + (r.total === 1 ? ' customer' : ' customers') + (r.paused ? ' · ' + r.paused + ' paused' : '');
            if (fresh) out.textContent = '';
            r.customers.forEach(function (u) {
                var row = el('button', 'ad-cust'); row.type = 'button';
                var t = el('div'); t.append(el('b', '', u.name + (u.admin ? ' (admin)' : '')), el('small', '', u.email + (u.phone ? ' · ' + u.phone : '')));
                row.append(t, el('span', 'ad-pill', u.suspended ? 'Paused' : u.points + ' pts')); row.onclick = function () { adCustomer(u.id); }; out.append(row);
            });
            from += r.customers.length; more.style.display = from >= r.total ? 'none' : '';
        }
        var go = btn('Search', function () { load(true); });
        q.onkeydown = function (e) { if (e.key === 'Enter') go.click(); };
        var sr = el('div', 'ad-search'); sr.append(q, go); b.append(sr, count, out, more); load(true);
    }
    /* one customer's account: password, sign out, private note */
    function adAccount(b, u) {
        var c = el('div', 'x-card'), msg = el('p', 'ad-sub');
        function field(label, value, max) { var i = el('input', 'bd-find'); i.type = 'text'; i.value = value || ''; i.placeholder = label; i.maxLength = max; i.setAttribute('aria-label', label); return i; }
        async function act(body, done) {
            msg.textContent = 'Saving…';
            var x = await api('admin', Object.assign({ id: u.id }, body));
            msg.textContent = x && x.ok ? done : (x && x.error) || 'Could not save.';
            return x && x.ok;
        }
        var note = field('Private note (the customer never sees it)', u.note, 500);
        var rw = el('div', 'nwx-btns'); rw.style.flexDirection = 'column';
        rw.append(btn('Send password reset email', function () { act({ action: 'sendReset' }, 'Reset email sent ✓'); }, 'alt'),
            btn('Sign out on all devices' + (u.devices ? ' (' + u.devices + ')' : ''), function () { act({ action: 'signout' }, 'Signed out ✓'); }, 'alt'));
        c.append(el('b', '', 'Account' + (u.suspended ? ' · paused' : '')), note,
            btn('Save note', function () { act({ action: 'note', note: note.value }, 'Note saved ✓'); }, 'alt'), rw, msg);
        b.append(c);
    }
    /* the banner photo is kept whole, only made smaller so it loads quickly */
    function bannerShrink(file) {
        return new Promise(function (ok, no) {
            var url = URL.createObjectURL(file), im = new Image();
            im.onload = function () {
                URL.revokeObjectURL(url);
                var c = document.createElement('canvas'), x = c.getContext('2d'), k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight));
                for (var t = 0; t < 10; t++) {
                    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
                    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
                    var d = c.toDataURL('image/webp', 0.84);
                    if (d.indexOf('data:image/webp') !== 0) d = c.toDataURL('image/jpeg', 0.84);
                    if (d.length < 270000) return ok(d);
                    k *= 0.85;
                }
                no(new Error('big'));
            };
            im.onerror = function () { URL.revokeObjectURL(url); no(new Error('bad')); };
            im.src = url;
        });
    }
    async function adBanner() {
        var b = open('Home banner', 'Each banner has a laptop banner and a phone banner. For each, add a photo, zoom it to fill the box and choose what it opens when tapped.');
        var r = await api('orders', { action: 'bannerList' }); if (!r || !r.ok) return aErr(b, r);
        var FIT0 = { lz: 1, lx: 50, ly: 50, pz: 1, px: 50, py: 50 };
        var list = r.list.map(function (x) {
            var p = x.phone || {};
            return { img: x.img, imgPhone: x.imgPhone || '', video: x.video || '', videoPhone: x.videoPhone || '', link: x.link || 'product', brand: x.brand || '', name: x.name || '',
                phone: { link: p.link || x.link || 'product', brand: p.brand != null ? p.brand : (x.brand || ''), name: p.name != null ? p.name : (x.name || '') },
                fit: Object.assign({}, FIT0, x.fit || {}) };
        });
        /* a photo shown zoomed in and centred the way the banner will show it */
        function fitImg(im, item, side) {
            var f = item.fit || FIT0, z = f[side + 'z'], x = f[side + 'x'], y = f[side + 'y'];
            im.style.objectPosition = x + '% ' + y + '%'; im.style.transform = 'scale(' + z + ')'; im.style.transformOrigin = x + '% ' + y + '%';
        }
        var rows = el('div'), msg = el('p', 'ad-err'); msg.setAttribute('aria-live', 'polite');
        var file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
        var add = el('button', 'ord-btn alt', '+ Add a banner'); add.type = 'button';
        var save = el('button', 'ord-btn', 'Save banner'); save.type = 'button';
        /* videos on the banner: optional, always with a photo behind them */
        var vfile = el('input'), vwant = null; vfile.type = 'file'; vfile.accept = 'video/mp4,video/quicktime,video/webm,video/*'; vfile.hidden = true;
        var addV = el('button', 'ord-btn alt', '+ Add a video banner'); addV.type = 'button'; addV.onclick = function () { vwant = { add: true }; vfile.click(); };
        function sendVideo(f) {
            return new Promise(function (ok) {
                var x = new XMLHttpRequest(); x.open('POST', '/api/video'); x.setRequestHeader('Content-Type', 'application/x-newria-video');
                x.upload.onprogress = function (e) { if (e.lengthComputable) msg.textContent = 'Uploading the video… ' + Math.round(e.loaded / e.total * 100) + '%. Please keep this page open.'; };
                x.onload = function () { try { ok(JSON.parse(x.responseText)); } catch (e) { ok({ error: 'The video could not be uploaded. Please try a smaller one.' }); } };
                x.onerror = function () { ok({ error: 'The upload stopped. Check your connection and try again.' }); }; x.send(f);
            });
        }
        /* the first picture of the video becomes the banner photo, which shows until the video starts */
        function firstPicture(f) {
            return new Promise(function (ok) {
                var v = document.createElement('video'), u = URL.createObjectURL(f), done = false, end = function (d) { if (done) return; done = true; clearTimeout(t); URL.revokeObjectURL(u); v.removeAttribute('src'); ok(d); }, t = setTimeout(function () { end(null); }, 12000);
                v.muted = true; v.playsInline = true; v.preload = 'auto';
                v.onerror = function () { end(null); };
                v.onloadeddata = function () { v.currentTime = Math.min(0.4, (v.duration || 1) / 4); };
                v.onseeked = function () {
                    try { var c = document.createElement('canvas'), k = Math.min(1, 1980 / Math.max(v.videoWidth, v.videoHeight)); c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); c.toBlob(function (b2) { end(b2); }, 'image/jpeg', 0.92); } catch (e) { end(null); }
                };
                v.src = u; v.load();
            });
        }
        vfile.onchange = async function () {
            var f = vfile.files[0], w = vwant; vfile.value = ''; vwant = null; if (!f || !w) return;
            if (f.size > 40 * 1024 * 1024) { msg.textContent = 'This video is too big. Please use one under 40 MB (about 15 to 20 seconds).'; return; }
            save.disabled = add.disabled = addV.disabled = true; msg.textContent = 'Getting the video ready…';
            var img = '';
            if (w.add) {
                var first = await firstPicture(f);
                if (first) { var ph = await api('orders', { action: 'productPhoto', data: await bannerShrink(first) }); img = ph && ph.ok ? ph.url : ''; }
            }
            if (w.add && !img) msg.textContent = 'The first picture of the video could not be read. Add a banner with a photo first, then tap Add video on it.';
            else {
                var u = await sendVideo(f);
                if (!u || !u.ok) msg.textContent = (u && u.error) || 'The video could not be uploaded.';
                else if (w.add) { list.push({ img: img, imgPhone: '', video: u.url, videoPhone: '', link: 'none', brand: '', name: '', phone: { link: 'none', brand: '', name: '' }, fit: Object.assign({}, FIT0) }); at = list.length - 1; draw(); changed('Video banner added. Choose what it opens if you like, then press Save banner.'); }
                else { w.item[w.key] = u.url; at = Math.max(0, list.indexOf(w.item)); draw(); changed('Video added. Press Save banner to keep it.'); }
            }
            save.disabled = add.disabled = addV.disabled = false;
        };
        var pick = null;   /* what the next chosen photo is for: a new banner, or one banner's laptop or phone photo */
        add.onclick = function () { pick = { add: true }; file.click(); };
        function small(label, fn) { var x = el('button', 'ord-btn small alt', label); x.type = 'button'; x.onclick = fn; return x; }
        function changed(t) { msg.textContent = t || 'Press Save banner to keep this change.'; }
        /* the preview follows what is in the list now, saved or not */
        var view = el('div', 'x-card nwb-preview'), at = 0;
        function shots() {
            if (list.length) return list.map(function (i) { return { img: i.img, phone: i.imgPhone || i.img, own: true }; });
            return Array.prototype.map.call(document.querySelectorAll('.nwb .nwb-slide'), function (s) {
                var own = s.querySelector('.nwb-full'), pic = own || s.querySelector('.nwb-art img');
                var h = s.querySelector('.nwb-copy h2'), br = s.querySelector('.nwb-brand');
                return pic && { img: pic.getAttribute('src'), phone: pic.getAttribute('src'), own: !!own, title: h ? h.textContent : '', brand: br ? br.textContent : '', a: s.style.getPropertyValue('--a'), b: s.style.getPropertyValue('--b') };
            }).filter(Boolean);
        }
        function preview() {
            var all = shots(); view.textContent = '';
            view.append(el('b', '', 'Preview'), el('small', '', list.length ? 'Your banners, as customers will see them after you press Save banner.' : 'The banners on your website now (simple view).'));
            if (!all.length) return;
            at = (at + all.length) % all.length;
            var one = all[at], src = list.length ? list[at] : null;
            [['Phone', 'phone', one.phone], ['Laptop', 'laptop', one.img]].forEach(function (k) {
                var frame = el('div', 'nwb-pv ' + k[1] + (one.own ? ' own' : ''));
                if (one.own) { var back = el('img', 'back'); back.src = k[2]; back.alt = ''; frame.append(back); }
                else frame.style.background = 'linear-gradient(150deg,' + (one.a || '#fdebd3') + ',' + (one.b || '#f3c79c') + ')';
                var im = el('img', 'full'); im.src = k[2]; im.alt = 'Banner preview, ' + k[0]; if (src) fitImg(im, src, k[1] === 'phone' ? 'p' : 'l'); frame.append(im);
                if (!one.own && one.title) { var copy = el('span', 'copy'); copy.append(el('small', '', one.brand || ''), el('b', '', one.title)); frame.append(copy); }
                view.append(el('small', 'cap', k[0]), frame);
            });
            if (all.length > 1) {
                var nav = el('div', 'nwb-pvnav');
                nav.append(small('‹ Previous', function () { at--; preview(); }), el('small', '', (at + 1) + ' of ' + all.length), small('Next ›', function () { at++; preview(); }));
                view.append(nav);
            }
        }
        function brandNames() {
            var seen = {}, out = [];
            searchProducts.forEach(function (p) { var k = String(p.brand || '').toLowerCase(); if (k && !seen[k]) { seen[k] = 1; out.push(p.brand); } });
            return out;
        }
        function draw() {
            preview();
            rows.textContent = ''; add.hidden = addV.hidden = list.length >= 9;
            list.forEach(function (item, n) {
                var c = el('div', 'x-card nwb-edit');
                c.append(el('b', '', 'Banner ' + (n + 1)));
                /* the laptop banner and the phone banner: each with its photo, zoom and what a tap opens */
                [['Laptop banner', 'img', 'l', '1980 × 600 pixels', item], ['Phone banner', 'imgPhone', 'p', '1080 × 1125 pixels', item.phone]].forEach(function (k) {
                    var side = k[2], tgt = k[4], sec = el('div', 'nwb-side ' + (side === 'l' ? 'lap' : 'pho'));
                    sec.append(el('b', 'nwb-side-t', k[0]));
                    var src = item[k[1]] || (side === 'p' ? item.img : '');
                    var frame = el('div', 'nwb-zoombox ' + (side === 'l' ? 'lap' : 'pho'));
                    if (src) { var bk = el('img', 'bk'); bk.src = src; bk.alt = ''; var im = el('img', 'fg'); im.src = src; im.alt = k[0] + ', banner ' + (n + 1); fitImg(im, item, side); frame.append(bk, im); }
                    else frame.append(el('p', 'nwb-none', 'No photo'));
                    sec.append(frame);
                    if (side === 'p' && !item.imgPhone) sec.append(el('p', 'nwb-none', 'No phone photo yet. Phones show the laptop photo until you add one.'));
                    sec.append(el('small', 'nwb-size', 'Best size: ' + k[3]));
                    var acts = el('div', 'nwb-acts');
                    acts.append(small(item[k[1]] ? 'Change photo' : 'Add photo', function () { pick = { item: item, key: k[1] }; file.click(); }));
                    if (side === 'p' && item.imgPhone) acts.append(small('Remove photo', function () { item.imgPhone = ''; draw(); changed(); }));
                    var vk = side === 'l' ? 'video' : 'videoPhone';
                    acts.append(small(item[vk] ? 'Change video' : 'Add video', function () { vwant = { item: item, key: vk }; vfile.click(); }));
                    if (item[vk]) acts.append(small('Remove video', function () { item[vk] = ''; draw(); changed(); }));
                    sec.append(acts);
                    if (item[vk]) { var vv = el('video', 'fg nwb-advid'); vv.src = item[vk]; vv.muted = true; vv.loop = true; vv.playsInline = true; vv.autoplay = true; vv.setAttribute('muted', ''); vv.setAttribute('playsinline', ''); frame.append(vv); }
                    sec.append(el('small', 'nwb-size', item[vk] ? 'This video plays silently on the banner. The photo shows until it starts.' : side === 'p' && item.video ? (item.imgPhone ? 'Phones show the phone photo. Add a phone video to play one here.' : 'Phones play the laptop video until you add one for phones.') : 'Video is optional: MP4, under 40 MB, about 15 to 20 seconds, without sound.'));
                    /* zoom in and move the photo so it fills the banner box */
                    if (src) {
                        var zw = el('div', 'nwb-zoom');
                        [['Zoom', 'z', 100, 300, 1, function (v) { return v + '%'; }], ['Left and right', 'x', 0, 100, 1, null], ['Up and down', 'y', 0, 100, 1, null]].forEach(function (z) {
                            var lab = el('label', 'nwb-rng'), key = side + z[1], i = el('input'); i.type = 'range'; i.min = z[2]; i.max = z[3]; i.step = z[4];
                            var cur = z[1] === 'z' ? Math.round(item.fit[key] * 100) : item.fit[key]; i.value = cur;
                            var val = el('span', 'v', z[5] ? z[5](cur) : cur + '%');
                            i.oninput = function () {
                                var v = Number(i.value); item.fit[key] = z[1] === 'z' ? v / 100 : v; val.textContent = z[5] ? z[5](v) : v + '%';
                                var fg = frame.querySelector('.fg'); if (fg) fitImg(fg, item, side);
                                changed();
                            };
                            i.onchange = function () { preview(); };
                            i.setAttribute('aria-label', k[0] + ': ' + z[0]);
                            lab.append(el('small', '', z[0]), i, val); zw.append(lab);
                        });
                        zw.append(small('Reset zoom', function () { item.fit[side + 'z'] = 1; item.fit[side + 'x'] = 50; item.fit[side + 'y'] = 50; draw(); changed(); }));
                        sec.append(zw);
                    }
                    /* what a tap opens on this banner */
                    sec.append(el('small', 'cap', 'When tapped, the ' + (side === 'l' ? 'laptop' : 'phone') + ' banner opens'));
                    var opts = el('div', 'nwb-opts');
                    [['product', 'A product'], ['brand', 'A brand'], ['none', 'Nothing']].forEach(function (o) {
                        var x = small(o[1], function () { if (tgt.link !== o[0]) { tgt.link = o[0]; if (o[0] !== 'product') tgt.name = ''; if (o[0] === 'none') tgt.brand = ''; draw(); changed(); } });
                        x.setAttribute('aria-pressed', tgt.link === o[0] ? 'true' : 'false'); if (tgt.link === o[0]) x.classList.add('on');
                        opts.append(x);
                    });
                    if (side === 'p') opts.append(small('Same as laptop', function () { item.phone = { link: item.link, brand: item.brand, name: item.name }; draw(); changed(); }));
                    sec.append(opts);
                    if (tgt.link !== 'none') {
                        var chosen = el('p', 'nwb-chosen', tgt.link === 'brand' ? (tgt.brand ? 'Opens: ' + tgt.brand : 'No brand chosen yet') : (tgt.name ? 'Opens: ' + tgt.brand + ' · ' + tgt.name : 'No product chosen yet'));
                        var find = el('input', 'bd-find'); find.type = 'search'; find.placeholder = tgt.link === 'brand' ? 'Type a brand name' : 'Type a product or brand name';
                        var hits = el('div', 'nwb-hits');
                        find.oninput = function () {
                            hits.textContent = '';
                            var words = find.value.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return;
                            if (tgt.link === 'brand') {
                                brandNames().filter(function (nm) { var t = nm.toLowerCase(); return words.every(function (w) { return t.indexOf(w) >= 0; }); }).slice(0, 6)
                                    .forEach(function (nm) { hits.append(small(nm, function () { tgt.brand = nm; tgt.name = ''; draw(); changed('Press Save banner to show it on the website.'); })); });
                                return;
                            }
                            searchProducts.filter(function (p) { var t = (p.brand + ' ' + p.name).toLowerCase(); return words.every(function (w) { return t.indexOf(w) >= 0; }); })
                                .slice(0, 6).forEach(function (p) {
                                    hits.append(small(p.brand + ' · ' + p.name, function () { tgt.brand = p.brand; tgt.name = p.name; draw(); changed('Press Save banner to show it on the website.'); }));
                                });
                        };
                        sec.append(chosen, find, hits);
                    } else sec.append(el('p', 'nwb-chosen', 'This banner is only a picture. Tapping it does nothing.'));
                    c.append(sec);
                });
                var move = el('div', 'nwb-acts');
                if (n > 0) move.append(small('Move up', function () { list.splice(n - 1, 0, list.splice(n, 1)[0]); draw(); changed(); }));
                if (n < list.length - 1) move.append(small('Move down', function () { list.splice(n + 1, 0, list.splice(n, 1)[0]); draw(); changed(); }));
                move.append(small('Remove banner', function () { list.splice(n, 1); draw(); changed(); }));
                c.append(move);
                rows.append(c);
            });
        }
        file.onchange = async function () {
            var f = file.files[0], want = pick; file.value = ''; pick = null; if (!f || !want) return;
            msg.textContent = 'Uploading the photo…'; save.disabled = true;
            try {
                var u = await api('orders', { action: 'productPhoto', data: await bannerShrink(f) });
                if (!u || !u.ok) msg.textContent = (u && u.error) || 'Could not upload the photo.';
                else if (want.add) { list.push({ img: u.url, imgPhone: '', link: 'product', brand: '', name: '', phone: { link: 'product', brand: '', name: '' }, fit: Object.assign({}, FIT0) }); at = list.length - 1; draw(); msg.textContent = 'Photo added. Now add a phone photo and choose what it opens.'; }
                else { want.item[want.key] = u.url; at = list.indexOf(want.item); draw(); changed('Photo added. Press Save banner to keep it.'); }
            } catch (e) { msg.textContent = 'That picture could not be read. Please try a JPG or PNG.'; }
            save.disabled = false;
        };
        save.onclick = async function () {
            save.disabled = true;
            var u = await api('orders', { action: 'bannerSave', list: list });
            msg.textContent = u && u.ok ? 'Saved. It shows when the page is next loaded.' : (u && u.error) || 'Could not save. Please try again.';
            save.disabled = false;
        };
        draw();
        b.append(el('p', 'ord-sub', 'With no banners saved, the website shows its usual banners.'), view, rows, file, vfile, add, addV, msg, save);
    }

    /* readable in night mode; the window goes back to normal when another screen opens in it */
    function night(b) { var p = b.closest('.x-panel'); if (!p) return; p.classList.add('hp-win'); p._win = b; new MutationObserver(function (m, o) { if (!p.contains(b)) { if (p._win === b) p.classList.remove('hp-win'); o.disconnect(); } }).observe(p, { childList: true }); }
    /* message and Save stay in view at the bottom while scrolling */
    function bar() { var d = el('div', 'hp-bar'); d.append.apply(d, arguments); return d; }
    /* the big website screens live in their own file, which only the owner's phone or laptop ever loads */
    var siteFile = null;
    function siteAdmin(what) {
        return function () {
            window.NWAdminKit = { el: el, btn: btn, open: open, api: api, aErr: aErr, bar: bar, night: night, shrink: bannerShrink, picker: 0 };
            siteFile = siteFile || new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'js/nw-siteadmin.js?d=' + Date.now(); s.onload = ok; s.onerror = function () { siteFile = null; no(); }; document.head.append(s); });
            siteFile.then(function () { NWSiteAdmin[what](); }, function () { open('Please try again', 'This screen could not load. Check your connection and open it again.'); });
        };
    }
    /* a cut out product picture: keeps the clear background, trims the empty space around it and makes it small. Resolves { data, clear } */
    function cutShrink(file) {
        return new Promise(function (ok, no) {
            var url = URL.createObjectURL(file), im = new Image();
            im.onload = function () {
                URL.revokeObjectURL(url);
                var k = Math.min(1, 1000 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'), w = c.width = Math.max(1, Math.round(im.naturalWidth * k)), h = c.height = Math.max(1, Math.round(im.naturalHeight * k));
                var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
                var d = x.getImageData(0, 0, w, h).data, x0 = w, y0 = h, x1 = -1, y1 = -1, empty = 0;
                for (var i = 0; i < w * h; i++) { if (d[i * 4 + 3] > 12) { var px = i % w, py = (i / w) | 0; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; } else empty++; }
                if (x1 < 0) return no(new Error('empty'));
                var cw = x1 - x0 + 1, ch = y1 - y0 + 1, z = Math.min(1, 520 / ch, 520 / cw), o = document.createElement('canvas'), ox = o.getContext('2d');
                for (var t = 0; t < 12; t++) {
                    o.width = Math.max(1, Math.round(cw * z)); o.height = Math.max(1, Math.round(ch * z)); ox.imageSmoothingQuality = 'high'; ox.drawImage(c, x0, y0, cw, ch, 0, 0, o.width, o.height);
                    var out = o.toDataURL('image/webp', 0.9); if (out.indexOf('data:image/webp') !== 0) out = o.toDataURL('image/png');
                    if (out.length < 280000) return ok({ data: out, clear: empty > w * h * 0.03 });
                    z *= 0.85;
                }
                no(new Error('big'));
            };
            im.onerror = function () { URL.revokeObjectURL(url); no(new Error('bad')); };
            im.src = url;
        });
    }
    /* Category pictures: the moving product pictures in the Shop by category boxes */
    async function adTiles() {
        var b = open('Category pictures', 'The moving product pictures in the Shop by category boxes. Each box shows group 1, then slides to group 2.');
        night(b);
        var r = await api('orders', { action: 'homeParts' }); if (!r || !r.ok) return aErr(b, r);
        var saved = r.tiles || {}, W = window.NWTiles;
        var file = el('input'); file.type = 'file'; file.accept = 'image/png,image/webp,image/*'; file.hidden = true;
        var tabs = el('div', 'nwb-opts hp-tabs'), body = el('div'), msg = el('p', 'ad-err'); msg.setAttribute('aria-live', 'polite');
        var save = el('button', 'ord-btn', 'Save pictures'), back = el('button', 'ord-btn alt', 'Use the website’s own pictures'); save.type = back.type = 'button';
        var key = 'skin', sets = [[], []], into = 0, dirty = false;
        function small(t, fn, label) { var x = el('button', 'ord-btn small alt', t); x.type = 'button'; x.onclick = fn; if (label) x.setAttribute('aria-label', label); return x; }
        function load(k) { key = k; dirty = false; var src = saved[k] || W.own[k] || []; sets = [0, 1].map(function (n) { return (src[n] || []).map(function (p) { return Object.assign({}, p); }); }); msg.textContent = ''; draw(); }
        function touch(t) { dirty = true; msg.textContent = t || 'Press Save pictures to keep this change.'; }
        function draw() {
            tabs.textContent = '';
            W.boxes.forEach(function (x) { var t = small(x[1], function () { if (dirty && !confirm('Leave without saving the changes to this category?')) return; load(x[0]); }); if (x[0] === key) t.classList.add('on'); t.setAttribute('aria-pressed', x[0] === key); tabs.append(t); });
            body.textContent = '';
            /* how the box will look */
            var css = W.boxes.filter(function (x) { return x[0] === key; })[0][2].slice(1);
            [0, 1].forEach(function (n) {
                var c = el('div', 'x-card hp-set'), pv = el('div', 'db-tile hp-pv ' + css), im = el('div', 'db-imgs');
                c.append(el('b', '', 'Group ' + (n + 1)));
                if (sets[n].length) { W.fill(im, [sets[n]]); pv.append(im); c.append(pv); }
                else c.append(el('p', 'nwb-none', n ? 'No pictures. The box will not slide, it only shows group 1.' : 'No pictures yet.'));
                sets[n].forEach(function (p, i) {
                    var row = el('div', 'hp-row'), th = el('img'); th.src = p.src; th.alt = '';
                    var mid = el('div', 'hp-mid'); mid.append(el('span', '', p.alt || 'Picture ' + (i + 1)));
                    if (p.size) { var sz = el('div', 'nwb-opts'); [['l', 'Small'], ['m', 'Medium'], ['t', 'Tall']].forEach(function (z) { var q = small(z[1], function () { p.size = z[0]; draw(); touch(); }); if (p.size === z[0]) q.classList.add('on'); q.setAttribute('aria-pressed', p.size === z[0]); sz.append(q); }); mid.append(sz); }
                    var acts = el('div', 'nwb-acts');
                    if (i) acts.append(small('Move left', function () { sets[n].splice(i - 1, 0, sets[n].splice(i, 1)[0]); draw(); touch(); }));
                    acts.append(small('Remove', function () { sets[n].splice(i, 1); draw(); touch(); }, 'Remove ' + (p.alt || 'picture')));
                    mid.append(acts); row.append(th, mid); c.append(row);
                });
                if (sets[n].length < 4) c.append(small('+ Add a picture', function () { into = n; file.click(); })); else c.append(el('small', 'nwb-size', 'This group is full (4 pictures). Remove one to add another.'));
                body.append(c);
            });
            back.hidden = !saved[key];
        }
        file.onchange = async function () {
            var f = file.files[0], n = into, k = key; file.value = ''; if (!f) return;
            msg.textContent = 'Uploading the picture…'; save.disabled = true;
            try {
                var s = await cutShrink(f), u = await api('orders', { action: 'cutPhoto', data: s.data });
                if (!u || !u.ok) msg.textContent = (u && u.error) || 'Could not upload the picture.';
                else if (k === key && sets[n].length < 4) { sets[n].push({ src: u.url, alt: '', size: 'm' }); draw(); touch(s.clear ? 'Picture added. Choose its size, then press Save pictures.' : 'Picture added, but it still has a background. A cut out PNG looks best. Press Save pictures to keep it.'); }
            } catch (e) { msg.textContent = 'That picture could not be read. Please try a PNG.'; }
            save.disabled = false;
        };
        async function send(list) {
            save.disabled = back.disabled = true;
            var u = await api('orders', { action: 'tileSave', key: key, sets: list });
            save.disabled = back.disabled = false;
            if (!u || !u.ok) { msg.textContent = (u && u.error) || 'Could not save. Please try again.'; return; }
            saved = u.tiles || {}; load(key); msg.textContent = 'Saved. It shows when the page is next loaded.';
        }
        save.onclick = function () { send(sets); };
        back.onclick = function () { if (confirm('Put the website’s own pictures back in this category?')) send(null); };
        load('skin');
        b.append(el('p', 'ord-sub', 'Use product pictures with a clear background (a cut out PNG). Up to 4 pictures in each group.'), tabs, body, file, bar(msg, save, back));
    }
    /* TikToks: the Seen on TikTok videos on the home page */
    async function adTikToks() {
        var b = open('TikToks', 'The Seen on TikTok videos on the home page. The first one shows first.');
        night(b);
        var r = await api('orders', { action: 'homeParts' }); if (!r || !r.ok) return aErr(b, r);
        var own = Array.isArray(r.tiktoks), list = (own ? r.tiktoks : window.NW_TIKTOKS || []).map(function (v) { return Object.assign({}, v); });
        var rows = el('div'), msg = el('p', 'ad-err'); msg.setAttribute('aria-live', 'polite');
        var file = el('input'), into = null; file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
        var save = el('button', 'ord-btn', 'Save TikToks'), back = el('button', 'ord-btn alt', 'Use the website’s own TikToks'); save.type = back.type = 'button'; back.hidden = !own;
        function small(t, fn, label) { var x = el('button', 'ord-btn small alt', t); x.type = 'button'; x.onclick = fn; if (label) x.setAttribute('aria-label', label); return x; }
        function touch(t) { msg.textContent = t || 'Press Save TikToks to keep this change.'; }
        /* add a new one */
        var add = el('div', 'x-card'), url = el('input', 'bd-find'), find = el('input', 'bd-find'), hits = el('div', 'nwb-hits'), words = el('input', 'bd-find'), chosen = el('p', 'nwb-chosen', 'No product chosen yet'), go = el('button', 'ord-btn', 'Add this TikTok'), pick = null;
        url.type = 'url'; url.placeholder = 'Paste the TikTok link'; url.setAttribute('aria-label', 'TikTok link'); find.type = 'search'; find.placeholder = 'Which product is it about?'; find.setAttribute('aria-label', 'Product'); words.type = 'text'; words.maxLength = 140; words.placeholder = 'Short line under the video'; words.setAttribute('aria-label', 'Short line under the video'); go.type = 'button';
        find.oninput = function () {
            hits.textContent = ''; var w = find.value.toLowerCase().split(/\s+/).filter(Boolean); if (!w.length) return;
            searchProducts.filter(function (p) { var t = (p.brand + ' ' + p.name).toLowerCase(); return w.every(function (z) { return t.indexOf(z) >= 0; }); }).slice(0, 6).forEach(function (p) {
                hits.append(small(p.brand + ' · ' + p.name, function () { pick = { brand: p.brand, product: p.name }; chosen.textContent = 'Product: ' + p.brand + ' · ' + p.name; find.value = ''; hits.textContent = ''; }));
            });
        };
        go.onclick = async function () {
            if (!url.value.trim()) return touch('Paste the TikTok link first.');
            if (!pick) return touch('Choose the product the video is about.');
            go.disabled = true; touch('Checking the link…');
            var u = await api('orders', { action: 'tiktokCheck', url: url.value.trim() }); go.disabled = false;
            if (!u || !u.ok) return touch((u && u.error) || 'Could not check the link. Please try again.');
            if (list.some(function (v) { return v.id === u.id; })) return touch('That video is already in the list.');
            if (list.length >= 30) return touch('You can have up to 30 TikToks.');
            list.unshift({ id: u.id, user: u.user, brand: pick.brand, product: pick.product, text: words.value.trim() || 'Watch the ' + pick.product + ' on TikTok.' });
            url.value = words.value = ''; pick = null; chosen.textContent = 'No product chosen yet'; draw(); touch('Added at the top. You can add a thumbnail to it below. Press Save TikToks to show it on the website.');
        };
        add.append(el('b', '', 'Add a TikTok'), el('small', '', 'On TikTok tap Share, then Copy link and paste it here.'), url, find, hits, chosen, words, go);
        function draw() {
            rows.textContent = '';
            list.forEach(function (v, i) {
                var c = el('div', 'x-card hp-tok'), hd = el('div', 'hp-th'), tx = el('div'); tx.append(el('b', '', (i + 1) + '. @' + v.user), el('small', '', v.brand + ' · ' + v.product), el('p', '', v.text)); hd.append(thumb(v), tx); c.append(hd);
                var a = el('div', 'nwb-acts'), l = el('a', 'ord-btn small alt', 'Watch'); l.href = 'https://www.tiktok.com/@' + v.user + '/video/' + v.id; l.target = '_blank'; l.rel = 'noopener noreferrer'; a.append(l);
                a.append(small(v.cover ? 'Change thumbnail' : 'Add thumbnail', function () { into = v; file.click(); }, (v.cover ? 'Change' : 'Add') + ' the thumbnail of the video by @' + v.user));
                if (i < list.length - 1) a.append(small('Move down', function () { list.splice(i + 1, 0, list.splice(i, 1)[0]); draw(); touch(); }, 'Move down the video by @' + v.user));
                if (i > 1) a.append(small('Show first', function () { list.unshift(list.splice(i, 1)[0]); draw(); touch(); }, 'Show first the video by @' + v.user));
                if (v.cover) a.append(small('Remove thumbnail', function () { delete v.cover; draw(); touch(); }, 'Remove the thumbnail of the video by @' + v.user));
                if (i) a.append(small('Move up', function () { list.splice(i - 1, 0, list.splice(i, 1)[0]); draw(); touch(); }, 'Move up the video by @' + v.user));
                a.append(small('Remove', function () { list.splice(i, 1); draw(); touch(); }, 'Remove the video by @' + v.user)); c.append(a); rows.append(c);
            });
            if (!list.length) rows.append(el('p', 'nwb-none', 'No TikToks. The section is hidden on the home page until you add one.'));
        }
        /* the picture shown before the video is played: the one the owner added, else the saved one for that video */
        function thumb(v) {
            var t = el('div', 'hp-cover'), im = el('img'), ext = ['jpg', 'webp', 'png', 'jpeg'], k = 0; im.alt = '';
            im.onload = function () { t.classList.add('has'); };
            im.onerror = function () { if (v.cover || k >= ext.length) { im.remove(); return; } im.src = 'images/tiktok/' + v.id + '.' + ext[k++]; };
            t.append(im); if (v.cover) im.src = v.cover; else im.onerror(); return t;
        }
        file.onchange = async function () {
            var f = file.files[0], v = into; file.value = ''; into = null; if (!f || !v) return;
            touch('Uploading the thumbnail…'); save.disabled = true;
            try { var u = await api('orders', { action: 'productPhoto', data: await bannerShrink(f) }); if (!u || !u.ok) touch((u && u.error) || 'Could not upload the thumbnail.'); else { v.cover = u.url; draw(); touch('Thumbnail added. Press Save TikToks to show it on the website.'); } }
            catch (e) { touch('That picture could not be read. Please try a JPG or PNG.'); }
            save.disabled = false;
        };
        async function send(l) {
            save.disabled = back.disabled = true; var u = await api('orders', { action: 'tiktokSave', list: l }); save.disabled = back.disabled = false;
            if (!u || !u.ok) return touch((u && u.error) || 'Could not save. Please try again.');
            if (l === null) { back.hidden = true; list = (window.NW_TIKTOKS || []).map(function (v) { return Object.assign({}, v); }); draw(); } else back.hidden = false;
            touch('Saved. It shows when the page is next loaded.');
        }
        save.onclick = function () { send(list); };
        back.onclick = function () { if (confirm('Put the website’s own TikToks back? Your list will be removed.')) send(null); };
        draw(); b.append(add, rows, file, bar(msg, save, back));
    }

    async function adShop() {
        var b = open('Shop settings', 'Changes apply when a page is next loaded.');
        var r = await api('admin', { action: 'shop' }); if (!r || !r.ok) return aErr(b, r);
        var s = r.settings;
        function card(title) { var c = el('div', 'x-card'); c.append(el('b', '', title)); b.append(c); return c; }
        function input(c, label, value, type) { var w = el('label', 'ad-field'), i = el('input', 'bd-find'); i.type = type || 'text'; i.value = value == null ? '' : value; w.append(el('small', '', label), i); c.append(w); return i; }
        function toggle(c, label, on) { var w = el('label', 'pb-sw'), i = el('input'); i.type = 'checkbox'; i.className = 'pb-tg'; i.setAttribute('role', 'switch'); i.checked = on; w.append(el('span', '', label), i, el('i')); c.append(w); return i; }
        var o = card('Ordering'), pOn = toggle(o, 'Pause new orders', s.pause.on), pMsg = input(o, 'Message to customers while paused', s.pause.message);
        var bn = card('Free delivery message bar (top of the home page)'), barTx = input(bn, 'Main message (leave empty to show the free delivery message)', s.bar), bOn = toggle(bn, 'Add an extra update to the bar', s.banner.on), bTx = input(bn, 'Update', s.banner.text);
        barTx.maxLength = 160; bTx.maxLength = 160;
        var d = card('Delivery (LKR)'), col = input(d, 'Fee in Colombo district', s.delivery.colombo, 'number'), oth = input(d, 'Fee in other districts', s.delivery.other, 'number'), free = input(d, 'Free delivery over', s.delivery.freeOver, 'number');
        var dc = card('Discount codes'), rows = el('div'); dc.append(rows);
        function addCode(code, pct) {
            var w = el('div', 'ad-code'), a = el('input', 'bd-find'), n = el('input', 'bd-find');
            a.type = 'text'; a.placeholder = 'Code'; a.value = code || ''; a.maxLength = 30; a.setAttribute('aria-label', 'Discount code');
            n.type = 'number'; n.placeholder = '% off'; n.value = pct || ''; n.setAttribute('aria-label', 'Percentage off');
            w.append(a, n, btn('Remove', function () { w.remove(); }, 'alt')); rows.append(w);
        }
        Object.keys(s.codes).forEach(function (k) { addCode(k, s.codes[k]); });
        dc.append(btn('Add a code', function () { addCode(); }, 'alt'));
        var p = card('Payment'), cod = toggle(p, 'Cash on delivery', s.cod !== false), bank = toggle(p, 'Bank transfer', s.bank !== false);
        var cd = toggle(p, 'Card payments', s.card === true), kk = toggle(p, 'Koko', s.koko === true), mp = toggle(p, 'Mintpay', s.mintpay === true), pz = toggle(p, 'Payzy', s.payzy === true);
        p.append(el('small', '', 'Card, Koko, Mintpay and Payzy orders are reserved and you send the customer the payment link.'));
        var msg = el('p', 'ad-sub'), sv = btn('Save settings', async function () {
            sv.disabled = true; msg.textContent = 'Saving…';
            var x = await api('admin', { action: 'saveShop', settings: { card: cd.checked, koko: kk.checked, mintpay: mp.checked, payzy: pz.checked,
                pauseOn: pOn.checked, pauseMessage: pMsg.value, bannerOn: bOn.checked, bannerText: bTx.value, barText: barTx.value, colombo: col.value, other: oth.value, freeOver: free.value,
                codes: [].map.call(rows.children, function (w) { var i = w.querySelectorAll('input'); return [i[0].value, i[1].value]; }),
                cod: cod.checked, bank: bank.checked } });
            sv.disabled = false; msg.textContent = x && x.ok ? 'Saved ✓' : (x && x.error) || 'Could not save.';
        });
        b.append(sv, msg);
    }
    /* Monthly sales report (server: admin.js salesReport). Test and cancelled orders are not counted. */
    async function adSales(monthWanted) {
        var b = open('Sales report', 'Test and cancelled orders are not counted.');
        var r = await api('admin', { action: 'salesReport', month: typeof monthWanted === 'string' ? monthWanted : '' }); if (!r || !r.ok) return aErr(b, r);
        var lkr = function (n) { return 'LKR ' + Number(n || 0).toLocaleString('en-US'); };
        var label = function (m) { var p = m.split('-'); return new Date(+p[0], +p[1] - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); };
        if (r.months.length) {
            var w = el('label', 'ad-field'), sel = el('select', 'bd-find');
            r.months.forEach(function (m) { var o = el('option', '', label(m)); o.value = m; o.selected = m === r.month; sel.append(o); });
            sel.onchange = function () { adSales(sel.value); };
            w.append(el('small', '', 'Month'), sel); b.append(w);
        }
        function card(title, sub) { var c = el('div', 'x-card'); c.append(el('b', '', title)); if (sub) c.append(el('small', 'ad-sub', sub)); b.append(c); return c; }
        function line(c, a, z) { var row = el('div', 'ad-log'); row.append(el('span', '', a), el('small', '', z)); c.append(row); }
        /* daily chart: number of sales, amount of sales and profit */
        var ch = card('Sales each day', 'Tap a day to see its numbers. Profit is what customers paid for products after discounts and points, minus your cost prices. Delivery and gift wrap are left out.');
        chart(ch);
        var cp = card('Cost prices', 'Add what each product costs you so profit can be worked out. Enter the cost for the size shown; other sizes follow the price difference.');
        cp.append(btn('Edit cost prices', function () { adCosts(); }, 'alt'));
        var t = card(label(r.month));
        line(t, 'Orders', String(r.orders)); line(t, 'Sales', lkr(r.sales)); line(t, 'Items sold', String(r.items)); line(t, 'Average order', lkr(r.orders ? Math.round(r.sales / r.orders) : 0));
        var bs = card('Best Sellers', 'By number sold this month.');
        if (!r.best.length) bs.append(el('p', 'ad-sub', 'No sales this month yet.'));
        r.best.forEach(function (p, n) { line(bs, (n + 1) + '. ' + p.name, p.qty + ' sold · ' + lkr(p.sales)); });
        var sl = card('Slow movers', 'Products with stock but no sales in the last 60 days. Only products you track stock for are listed.');
        if (!r.slow.length) sl.append(el('p', 'ad-sub', 'None right now.'));
        r.slow.forEach(function (p) { line(sl, p.name, p.stock + ' in stock'); });
        var rc = card('Repeat customers', 'Customers with 2 or more orders who ordered this month.');
        if (!r.repeat.length) rc.append(el('p', 'ad-sub', 'None this month yet.'));
        r.repeat.forEach(function (c) { line(rc, (c.name || c.email || c.phone) + (c.email && c.name ? ' · ' + c.email : ''), c.orders + ' orders · ' + lkr(c.spent)); });
        var sh = card('Accounts sharing a phone number or address', 'Can mean one person using several accounts to collect points or first order discounts. Check before giving rewards.');
        if (!r.shared.length) sh.append(el('p', 'ad-sub', 'None found.'));
        r.shared.forEach(function (g) { line(sh, g.what, g.accounts.join(', ')); });
    }
    /* the daily sales chart in the Sales report: bars for the number of sales, lines for sales and profit (LKR) */
    function chart(box) {
        var lkr = function (n) { return 'LKR ' + Math.round(Number(n || 0)).toLocaleString('en-US'); };
        var ranges = [[7, 'Last 7 days'], [30, 'Last 30 days'], [90, 'Last 3 months'], [180, 'Last 6 months'], [365, 'Last year']], days = 30;
        var seg = el('div', 'nwc-seg'), tot = el('div', 'nwc-tot'), area = el('div', 'nwc-area'), pick = el('div', 'nwc-pick'), note = el('p', 'ad-sub nwc-note');
        ranges.forEach(function (r) { var b = el('button', 'nwc-r' + (r[0] === days ? ' on' : ''), r[1]); b.type = 'button'; b.onclick = function () { days = r[0]; [].forEach.call(seg.children, function (x) { x.classList.toggle('on', x === b); }); load(); }; seg.append(b); });
        box.append(seg, tot, area, pick, note);
        var NS = 'http://www.w3.org/2000/svg';
        function svg(tag, at) { var e = document.createElementNS(NS, tag); Object.keys(at || {}).forEach(function (k) { e.setAttribute(k, at[k]); }); return e; }
        function nice(max) { if (max <= 0) return 1; var p = Math.pow(10, Math.floor(Math.log10(max))), m = max / p; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 5 ? 5 : 10) * p; }
        function short(n) { n = Math.round(n); return Math.abs(n) >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M' : Math.abs(n) >= 1000 ? (n / 1000).toFixed(Math.abs(n) >= 1e4 ? 0 : 1).replace(/\.0$/, '') + 'k' : String(n); }
        function dayLabel(d, long) { var x = new Date(d + 'T12:00:00'); return x.toLocaleDateString('en-GB', long ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' }); }
        function draw(list) {
            area.textContent = ''; pick.textContent = '';
            var W = Math.max(300, Math.round(area.clientWidth || 600)), n = list.length;
            function one(title, h, series, bars) {
                var top = 16, bot = 22, left = 44, right = 8, ih = h - top - bot, iw = W - left - right;
                var max = 0, min = 0; series.forEach(function (s) { s.vals.forEach(function (v) { max = Math.max(max, v); min = Math.min(min, v); }); });
                var step = nice((max - min) / 3 || 1), hi = Math.ceil(max / step) * step || step, lo = Math.floor(min / step) * step;
                var y = function (v) { return top + ih - (v - lo) / (hi - lo) * ih; }, x = function (i) { return left + (i + 0.5) * iw / n; };
                var g = svg('svg', { viewBox: '0 0 ' + W + ' ' + h, width: '100%', height: h, role: 'img', 'aria-label': title });
                for (var v = lo; v <= hi + 1e-9; v += step) { g.append(svg('line', { x1: left, x2: W - right, y1: y(v), y2: y(v), stroke: v === 0 ? '#c9c2b8' : '#eee', 'stroke-width': 1 })); var t = svg('text', { x: left - 6, y: y(v) + 4, 'text-anchor': 'end', 'font-size': 10, fill: '#8a847d' }); t.textContent = short(v); g.append(t); }
                var every = Math.max(1, Math.ceil(n / (W < 500 ? 5 : 8)));
                list.forEach(function (d, i) { if (i !== n - 1 && (i % every || n - 1 - i < every)) return; var t = svg('text', { x: x(i), y: h - 6, 'text-anchor': i === n - 1 ? 'end' : 'middle', 'font-size': 10, fill: '#8a847d' }); t.textContent = dayLabel(d.d); g.append(t); });
                series.forEach(function (s) {
                    if (bars) { var bw = Math.max(1, iw / n * 0.7); s.vals.forEach(function (v, i) { if (v) g.append(svg('rect', { x: x(i) - bw / 2, y: y(v), width: bw, height: Math.max(1, y(0) - y(v)), rx: Math.min(3, bw / 3), fill: s.color })); }); }
                    else { var dpath = s.vals.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' '); g.append(svg('path', { d: dpath, fill: 'none', stroke: s.color, 'stroke-width': n > 120 ? 1.5 : 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' })); }
                });
                var hl = svg('line', { y1: top, y2: top + ih, stroke: '#1d1d1f', 'stroke-width': 1, 'stroke-dasharray': '3 3', opacity: 0 }); g.append(hl);
                var hit = svg('rect', { x: left, y: top, width: iw, height: ih, fill: 'transparent' });
                function at(ev) { var r = g.getBoundingClientRect(), px = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) * W / r.width; var i = Math.max(0, Math.min(n - 1, Math.floor((px - left) / iw * n))); show(i); }
                hit.addEventListener('click', at); hit.addEventListener('mousemove', at); hit.addEventListener('touchstart', at, { passive: true });
                g.append(hit);
                var wrapc = el('div', 'nwc-chart'), head = el('div', 'nwc-head'); head.append(el('b', '', title));
                var leg = el('div', 'nwc-leg'); series.forEach(function (s) { var k = el('span'); var dot = el('i'); dot.style.background = s.color; k.append(dot, document.createTextNode(s.name)); leg.append(k); });
                head.append(leg); wrapc.append(head, g); area.append(wrapc);
                lines.push(function (i) { hl.setAttribute('x1', x(i)); hl.setAttribute('x2', x(i)); hl.setAttribute('opacity', 1); });
            }
            var lines = [];
            one('Number of sales', 150, [{ name: 'Orders', color: '#1d1d1f', vals: list.map(function (d) { return d.n; }) }], true);
            one('Amount of sales and profit (LKR)', 190, [{ name: 'Sales', color: '#c79a5b', vals: list.map(function (d) { return d.sales; }) }, { name: 'Profit', color: '#3f8f5a', vals: list.map(function (d) { return d.profit; }) }], false);
            function show(i) {
                var d = list[i]; lines.forEach(function (f) { f(i); });
                pick.textContent = '';
                pick.append(el('b', '', dayLabel(d.d, true)), el('span', '', d.n + (d.n === 1 ? ' sale' : ' sales')), el('span', '', lkr(d.sales) + ' sales'), el('span', 'nwc-p', lkr(d.profit) + ' profit' + (d.nocost ? ' (' + lkr(d.nocost) + ' of products have no cost price)' : '')));
            }
            show(n - 1);
        }
        var last = null;
        async function load() {
            tot.textContent = 'Loading…'; area.textContent = ''; pick.textContent = ''; note.textContent = '';
            var r = await api('admin', { action: 'salesDaily', days: days });
            if (!r || !r.ok) { tot.textContent = (r && r.error) || 'Could not load the chart.'; return; }
            last = r.list;
            var n = 0, sales = 0, profit = 0, nocost = 0; r.list.forEach(function (d) { n += d.n; sales += d.sales; profit += d.profit; nocost += d.nocost; });
            tot.textContent = '';
            [[String(n), n === 1 ? 'sale' : 'sales'], [lkr(sales), 'sales amount'], [lkr(profit), 'profit']].forEach(function (x) { var t = el('div', 'ad-stat'); t.append(el('b', '', x[0]), el('small', '', x[1])); tot.append(t); });
            if (nocost) note.textContent = lkr(nocost) + ' of products sold in this time have no cost price yet, so their profit is not counted. Add cost prices below to complete it.';
            else if (!r.costs) note.textContent = 'Add cost prices below to see your profit.';
            draw(r.list);
        }
        var rs = 0; window.addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(function () { if (last && area.isConnected) draw(last); }, 200); });
        load();
    }
    /* cost prices for the profit chart */
    async function adCosts() {
        var b = open('Cost prices', 'What each product costs you, for its usual size. Leave empty if you do not know it yet.');
        var r = await api('admin', { action: 'costs' }); if (!r || !r.ok) return aErr(b, r);
        var lkr = function (n) { return 'LKR ' + Number(n || 0).toLocaleString('en-US'); };
        var changed = {}, find = el('input', 'bd-find'); find.placeholder = 'Search products'; find.type = 'search';
        var onlyMissing = el('label', 'pb-sw'), om = el('input'); om.type = 'checkbox'; om.className = 'pb-tg'; om.setAttribute('role', 'switch'); onlyMissing.append(el('span', '', 'Only products with no cost price'), om, el('i'));
        var list = el('div', 'nwc-costs'), msg = el('p', 'ad-sub'), more = el('p', 'ad-sub');
        var sv = btn('Save cost prices', async function () {
            sv.disabled = true; msg.textContent = 'Saving…';
            var q = await api('admin', { action: 'costsSave', costs: changed });
            sv.disabled = false; msg.textContent = q && q.ok ? 'Saved ✓' : (q && q.error) || 'Could not save.';
            if (q && q.ok) { r.list = q.list; changed = {}; draw(); }
        });
        b.append(find, onlyMissing, list, more, sv, msg, btn('Back to Sales report', function () { adSales(); }, 'alt'));
        function draw() {
            list.textContent = '';
            var q = find.value.trim().toLowerCase(), rows = r.list.filter(function (p) { return (!q || p.name.toLowerCase().indexOf(q) > -1) && (!om.checked || !(changed[p.key] != null ? changed[p.key] : p.cost)); });
            rows.slice(0, 60).forEach(function (p) {
                var w = el('div', 'nwc-cost'), info = el('div'), i = el('input', 'bd-find'); i.type = 'number'; i.inputMode = 'numeric'; i.min = 0; i.placeholder = 'Cost';
                var v = changed[p.key] != null ? changed[p.key] : p.cost; i.value = v || '';
                i.oninput = function () { changed[p.key] = i.value === '' ? '' : Number(i.value); msg.textContent = 'Not saved yet'; };
                info.append(el('b', '', p.name), el('small', '', 'Price ' + lkr(p.price) + (p.sold ? ' · ' + p.sold + ' sold this year' : '')));
                w.append(info, i); list.append(w);
            });
            more.textContent = rows.length > 60 ? 'Showing 60 of ' + rows.length + '. Search to find others.' : '';
        }
        find.oninput = draw; om.onchange = draw; draw();
    }
    /* Gift vouchers: every code, its balance and where it was used (server: vouchers.js) */
    async function adVouchers() {
        var b = open('Gift vouchers', 'A voucher switches on only when you mark its order as paid. Anyone with a code can use it, so never share codes in public.');
        var r = await api('vouchers', { action: 'list' }); if (!r || !r.ok) return aErr(b, r);
        var lkr = function (n) { return 'LKR ' + Number(n || 0).toLocaleString('en-US'); };
        var when = function (t) { return t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
        var stateName = { pending: 'Waiting for payment', active: 'Active', paused: 'Paused', void: 'Cancelled' };
        var find = el('input', 'bd-find'); find.type = 'search'; find.placeholder = 'Search a code, order number or name';
        var list = el('div'), sum = el('div', 'nwc-tot');
        var live = r.list.filter(function (v) { return v.state === 'active' && (!v.expires || v.expires > Date.now()); });
        [[String(r.list.length), 'vouchers'], [String(live.length), 'active'], [lkr(live.reduce(function (t, v) { return t + v.balance; }, 0)), 'still to be spent']].forEach(function (x) { var t = el('div', 'ad-stat'); t.append(el('b', '', x[0]), el('small', '', x[1])); sum.append(t); });
        b.append(sum, find, list);
        function draw() {
            list.textContent = '';
            var q = find.value.trim().toUpperCase().replace(/[^A-Z0-9#]/g, '');
            var rows = r.list.filter(function (v) { return !q || (v.code.replace(/-/g, '') + v.order + (v.to || '') + (v.from || '')).toUpperCase().replace(/[^A-Z0-9#]/g, '').indexOf(q) > -1; });
            if (!rows.length) list.append(el('p', 'ad-sub', r.list.length ? 'No voucher matches.' : 'No gift vouchers yet.'));
            rows.forEach(function (v) {
                var c = el('div', 'x-card nwc-v'), top = el('div', 'nwc-vtop');
                top.append(el('b', 'nwc-vcode', v.code), el('span', 'ord-badge ' + (v.state === 'active' ? 'delivered' : v.state === 'pending' ? 'placed' : 'cancelled'), stateName[v.state] || v.state));
                c.append(top, el('small', 'ad-sub', lkr(v.balance) + ' left of ' + lkr(v.amount) + ' · order ' + v.order + (v.to ? ' · for ' + v.to : '') + (v.from ? ' from ' + v.from : '') + (v.expires ? ' · use by ' + when(v.expires) : '')));
                (v.uses || []).forEach(function (u) { c.append(el('small', 'ad-sub', (u.back ? '↩️ Given back: ' : '🛍️ Used: ') + lkr(u.amount) + ' on order ' + u.no + ' · ' + when(u.at))); });
                if (v.state !== 'void') c.append(btn('Cancel this voucher', async function () {
                    if (!confirm('Cancel ' + v.code + '? The ' + lkr(v.balance) + ' left on it can no longer be used. This cannot be undone.')) return;
                    var q2 = await api('vouchers', { action: 'void', id: v.id });
                    if (q2 && q2.ok) { Object.assign(v, q2.voucher); draw(); } else alert((q2 && q2.error) || 'Could not cancel.');
                }, 'alt'));
                list.append(c);
            });
        }
        find.oninput = draw; draw();
    }
    /* Website extras (server: extras.js). Each part shows on the website only when it has something to show. */
    async function adExtras() {
        var b = open('Website extras', 'Changes show on the website when a page is next loaded.');
        var r = await api('admin', { action: 'extras' }); if (!r || !r.ok) return aErr(b, r);
        var x = r.extras, msg = el('p', 'ad-sub');
        var prods = (typeof searchProducts !== 'undefined' ? searchProducts : []).filter(function (p) { return p.card && p.card.dataset.id && !(window.NW_MK && NW_MK[p.card.dataset.id]); });
        var byId = {}; prods.forEach(function (p) { if (!byId[p.card.dataset.id]) byId[p.card.dataset.id] = p; });
        var nameOf = function (id) { var p = byId[id]; return p ? p.brand + ' · ' + p.name : 'A product no longer in the shop'; };
        function card(title, sub) { var c = el('div', 'x-card'); c.append(el('b', '', title)); if (sub) c.append(el('small', 'ad-sub', sub)); b.append(c); return c; }
        function input(c, label, value, type) { var w = el('label', 'ad-field'), i = el('input', 'bd-find'); i.type = type || 'text'; i.value = value == null ? '' : value; w.append(el('small', '', label), i); c.append(w); return i; }
        function toggle(c, label, on) { var w = el('label', 'pb-sw'), i = el('input'); i.type = 'checkbox'; i.className = 'pb-tg'; i.setAttribute('role', 'switch'); i.checked = !!on; w.append(el('span', '', label), i, el('i')); c.append(w); return i; }
        function small(label, fn) { var q = el('button', 'ord-btn small alt', label); q.type = 'button'; q.onclick = fn; return q; }
        function picker(c, pick) {   /* type a name, tap a product */
            var f = el('input', 'bd-find'); f.type = 'search'; f.placeholder = 'Type a product or brand name';
            var hits = el('div', 'nwb-hits');
            f.oninput = function () {
                hits.textContent = '';
                var words = f.value.toLowerCase().split(/\s+/).filter(Boolean); if (!words.length) return;
                prods.filter(function (p) { var t = (p.brand + ' ' + p.name).toLowerCase(); return words.every(function (w) { return t.indexOf(w) >= 0; }); })
                    .slice(0, 6).forEach(function (p) { hits.append(small(p.brand + ' · ' + p.name, function () { f.value = ''; hits.textContent = ''; pick(p.card.dataset.id); })); });
            };
            c.append(f, hits);
        }
        var changed = function () { msg.textContent = 'Press Save to keep your changes.'; };

        var bc = card('Moving message bar (top of the home page)', 'Each message scrolls past in turn. Write {free} to show the free delivery amount. Leave empty to show the usual free delivery and first order messages.'), brows = el('div');
        bc.append(brows);
        function barRow(t) { var w = el('div', 'ad-code'), i = el('input', 'bd-find b-text'); i.value = t || ''; i.maxLength = 140; i.placeholder = 'Message'; w.append(i, small('Remove', function () { w.remove(); changed(); })); brows.append(w); }
        (x.bar && x.bar.length ? x.bar : ['Free islandwide delivery on orders over {free}', 'Enjoy 10% off your first order when you shop with a Newria account']).forEach(barRow);
        bc.append(small('Add a message', function () { if (brows.children.length < 8) { barRow(''); changed(); } }));

        var h = card('Home page rows', 'A row is removed from the home page when it has no products to show.');
        var hBest = toggle(h, 'Best Sellers', x.home.best), hNew = toggle(h, 'New Arrivals', x.home.newArr),
            hOff = toggle(h, 'Offers', x.home.offers), hKit = toggle(h, 'Routine Kits', x.home.kits);
        /* products added to or kept out of the Best Sellers and New Arrivals rows */
        function idList(c, title, start) {
            var ids = (start || []).slice(), box = el('div', 'ad-ids');
            function draw() { box.textContent = ''; ids.forEach(function (id, n) { var row = el('div', 'ad-log'); row.append(el('span', '', nameOf(id)), small('Remove', function () { ids.splice(n, 1); draw(); changed(); })); box.append(row); }); }
            c.append(el('small', '', title), box); picker(c, function (id) { if (ids.indexOf(id) < 0 && ids.length < 40) { ids.push(id); draw(); changed(); } }); draw();
            return function () { return ids.slice(); };
        }
        var bs = card('Best Sellers row', 'Filled by itself from your sales once 4 or more products have sold. You can also add products or keep some out.');
        var bestAdd = idList(bs, 'Always show these products first:', x.home.bestAdd), bestHide = idList(bs, 'Never show these products:', x.home.bestHide);
        var na = card('New Arrivals row', 'Filled by itself with products that have a New badge. You can also add products or keep some out.');
        var newAdd = idList(na, 'Also show these products:', x.home.newAdd), newHide = idList(na, 'Never show these products:', x.home.newHide);

        var oc = card('Offers', 'The lower price shows on the product and is charged at checkout. An offer ends by itself after its end date.'), orows = el('div');
        oc.append(orows);
        function offerRow(o) {
            var w = el('div', 'x-card'); w.dataset.id = o.id;
            w.append(el('b', '', nameOf(o.id)));
            var pct = input(w, '% off', o.pct || 10, 'number'), until = input(w, 'Ends on (leave empty for no end date)', o.until || '', 'date');
            pct.className += ' o-pct'; until.className += ' o-until';
            w.append(small('Remove offer', function () { w.remove(); changed(); }));
            orows.append(w);
        }
        x.offers.forEach(offerRow);
        oc.append(el('small', '', 'Add an offer:')); picker(oc, function (id) { if (orows.querySelector('[data-id="' + id + '"]')) return; offerRow({ id: id, pct: 10 }); changed(); });

        var kc = card('Routine Kits', 'Products sold together at a saving. Add 2 to 6 products to each kit.'), krows = el('div');
        kc.append(krows);
        function kitRow(k) {
            var w = el('div', 'x-card'); w.dataset.kit = k.id || '';
            var name = input(w, 'Kit name', k.name || ''), pct = input(w, 'Saving % (0 to 50)', k.pct == null ? 5 : k.pct, 'number'), on = toggle(w, 'Show this kit', k.on !== false);
            name.className += ' k-name'; pct.className += ' k-pct'; on.className += ' k-on'; name.maxLength = 60;
            var list = el('div', 'k-list'), ids = (k.ids || []).slice();
            function draw() { list.textContent = ''; ids.forEach(function (id, n) { var row = el('div', 'ad-log'); row.dataset.id = id; row.append(el('span', '', nameOf(id)), small('Remove', function () { ids.splice(n, 1); draw(); changed(); })); list.append(row); }); }
            draw();
            w.append(el('small', '', 'Products in this kit:'), list);
            picker(w, function (id) { if (ids.indexOf(id) < 0 && ids.length < 6) { ids.push(id); draw(); changed(); } });
            w.append(small('Remove kit', function () { w.remove(); changed(); }));
            krows.append(w);
        }
        x.kits.forEach(kitRow);
        kc.append(small('Add a kit', function () { kitRow({ pct: 5 }); changed(); }));

        var gc = card('Gift options at checkout');
        var gOn = toggle(gc, 'Show gift options', x.gift.on), gWrap = input(gc, 'Gift wrap price in LKR (0 = no gift wrap)', x.gift.wrap || 0, 'number'),
            gHide = toggle(gc, 'Customers can hide prices on the packing slip', x.gift.hide), gNote = toggle(gc, 'Customers can add a gift note', x.gift.note);

        var ec = card('Expiry dates', 'Shown in product details. A product\'s own date wins over the general one.'), erows = el('div');
        var eDef = input(ec, 'General expiry for all products (for example "2027 or later"; leave empty to show none)', x.expiry.def); eDef.maxLength = 40;
        ec.append(erows);
        function expRow(id, t) {
            var w = el('div', 'ad-code'); w.dataset.id = id;
            var i = el('input', 'bd-find e-text'); i.value = t || ''; i.maxLength = 40; i.placeholder = 'Expiry, for example March 2028';
            w.append(el('small', '', nameOf(id)), i, small('Remove', function () { w.remove(); changed(); }));
            erows.append(w);
        }
        Object.keys(x.expiry.per || {}).forEach(function (id) { expRow(id, x.expiry.per[id]); });
        ec.append(el('small', '', 'Set a date for one product:')); picker(ec, function (id) { if (!erows.querySelector('[data-id="' + id + '"]')) expRow(id, ''); changed(); });

        var sc = card('Email sign up', (r.subscribers || 0) + ' email' + (r.subscribers === 1 ? '' : 's') + ' signed up so far. This list holds customer details: keep it private.');
        var sOn = toggle(sc, 'Show the email sign up in the footer', x.signup.on);
        sc.append(small('Download the list', async function () {
            var q = await api('admin', { action: 'subscribersCsv' }); if (q && q.csv) download(new Blob([q.csv], { type: 'text/csv' }), 'newria-email-signups.csv');
        }));

        var avc = card('Profile pictures', 'Customers who chose girl or boy on their profile see a cartoon picture. Switch this off to show only their initials everywhere.');
        var aOn = toggle(avc, 'Show the girl and boy cartoon pictures', !(x.avatars && x.avatars.on === false));

        var vcd = card('Gift vouchers', 'Customers buy vouchers by bank transfer. Each code switches on only when you mark that order as paid. See every code in Admin › Gift vouchers.');
        var vOn = toggle(vcd, 'Sell gift vouchers on the website', !(x.vouchers && x.vouchers.on === false));

        /* Read our story: the drop down above Discover at the bottom of every page */
        var D = window.NW_STORY_DEFAULT || { lede: '', intro: '', sections: [], close: '' }, SX = x.story || {};
        var stc = card('Read our story', 'The drop down above Discover at the bottom of every page. Leave a box empty to use the website\'s own text.');
        function area(c, label, value, max, rows) { var w = el('label', 'ad-field'), t = el('textarea', 'bd-find'); t.rows = rows || 3; t.maxLength = max; t.value = value || ''; t.style.width = '100%'; t.style.resize = 'vertical'; w.append(el('small', '', label), t); c.append(w); return t; }
        var stLede = input(stc, 'Short line in bold', SX.lede || D.lede); stLede.maxLength = 140;
        var stIntro = area(stc, 'Opening paragraph', SX.intro || D.intro, 900, 5);
        var srows = el('div'); stc.append(el('small', '', 'Sections (a title and a few lines each):'), srows);
        function secRow(t, x2) {
            var w = el('div', 'ad-code st-sec'); w.style.display = 'grid'; w.style.gap = '6px';
            var ti = el('input', 'bd-find st-t'); ti.maxLength = 80; ti.placeholder = 'Section title'; ti.value = t || '';
            var tx = el('textarea', 'bd-find st-x'); tx.rows = 3; tx.maxLength = 700; tx.placeholder = 'Section text'; tx.value = x2 || ''; tx.style.width = '100%'; tx.style.resize = 'vertical';
            w.append(ti, tx, small('Remove this section', function () { w.remove(); changed(); })); srows.append(w);
        }
        ((SX.sections && SX.sections.length) ? SX.sections : D.sections).forEach(function (q) { secRow(q.title, q.text); });
        stc.append(small('Add a section', function () { if (srows.children.length < 6) secRow('', ''); }));
        var stClose = area(stc, 'Closing paragraph', SX.close || D.close, 600, 3);
        stc.append(small('Use the website\'s own text again', function () {
            stLede.value = D.lede; stIntro.value = D.intro; stClose.value = D.close;
            srows.textContent = ''; D.sections.forEach(function (q) { secRow(q.title, q.text); });
        }));
        function storyOut() {
            return { lede: stLede.value.trim(), intro: stIntro.value.trim(), close: stClose.value.trim(),
                sections: [].map.call(srows.querySelectorAll('.st-sec'), function (w) { return { title: w.querySelector('.st-t').value.trim(), text: w.querySelector('.st-x').value.trim() }; }).filter(function (q) { return q.title || q.text; }) };
        }

        /* Page descriptions: the short line under the title of every shop page */
        var DS = Object.assign({}, x.descs || {});
        var dsc = card('Page descriptions', 'The short line under the title of each category, type and brand page. Choose a page, write its line and press Save. Leave it empty to use the website\'s own text.');
        var dSel = el('select', 'bd-find'); dSel.style.width = '100%';
        var GROUPS = [['Categories', /-category$/], ['Skin and lip types', /^products-(skincare-(dry|oily|sensitive|all)|liptype-)|-(skin|lip)-type$/], ['Product types', /^products-|-product-type$/], ['Brand lists', /-brand$/], ['Brands', /^brand-/]];
        var pages = [].filter.call(document.querySelectorAll('main.page[id]'), function (pg) { return pg.querySelector('.page-title') && (/^(products-|brand-)/.test(pg.id) || /-(skin-type|product-type|lip-type|brand|category)$/.test(pg.id)); });
        var used = {};
        GROUPS.forEach(function (g) {
            var og = el('optgroup'); og.label = g[0];
            pages.forEach(function (pg) {
                if (used[pg.id] || !g[1].test(pg.id)) return; used[pg.id] = 1;
                var cat = (pg.id.match(/skincare|lip|hair|body|supp/) || ['skincare'])[0], lab = { skincare: 'Skincare', lip: 'Lipcare', hair: 'Haircare', body: 'Body care', supp: 'Supplements' }[cat];
                var o = el('option', '', (g[0] === 'Categories' ? '' : lab + ' · ') + pg.querySelector('.page-title').textContent.trim() + (DS[pg.id] ? ' ✎' : '')); o.value = pg.id; og.append(o);
            });
            if (og.children.length) dSel.append(og);
        });
        var dTxt = el('textarea', 'bd-find'); dTxt.rows = 3; dTxt.maxLength = 400; dTxt.style.width = '100%'; dTxt.style.resize = 'vertical';
        var dNow = el('small', 'ad-sub');
        function dShow() {
            var id = dSel.value, def = window.nwPageDesc ? window.nwPageDesc(id) : '';
            dTxt.value = DS[id] || ''; dTxt.placeholder = def || 'Write a short line for this page';
            dNow.textContent = DS[id] ? 'Your own line is used on this page.' : 'Empty: the website\'s own line (shown faintly in the box) is used.';
        }
        dSel.onchange = dShow;
        dTxt.oninput = function () { var v = dTxt.value.trim(); if (v) DS[dSel.value] = v; else delete DS[dSel.value]; dNow.textContent = v ? 'Your own line will be used. Press Save.' : 'Empty: the website\'s own line will be used. Press Save.'; };
        var dw = el('label', 'ad-field'); dw.append(el('small', '', 'Page'), dSel); dsc.append(dw);
        var dw2 = el('label', 'ad-field'); dw2.append(el('small', '', 'Description'), dTxt); dsc.append(dw2, dNow);
        dsc.append(small('Use the website\'s own line for this page', function () { delete DS[dSel.value]; dShow(); }));
        dShow();

        var sv = btn('Save', async function () {
            sv.disabled = true; msg.textContent = 'Saving…';
            var per = {}; [].forEach.call(erows.children, function (w) { var t = w.querySelector('.e-text').value.trim(); if (t) per[w.dataset.id] = t; });
            var out = {
                home: { best: hBest.checked, newArr: hNew.checked, offers: hOff.checked, kits: hKit.checked, bestAdd: bestAdd(), bestHide: bestHide(), newAdd: newAdd(), newHide: newHide() },
                bar: [].map.call(brows.querySelectorAll('.b-text'), function (i) { return i.value.trim(); }).filter(Boolean),
                offers: [].map.call(orows.children, function (w) { return { id: w.dataset.id, pct: w.querySelector('.o-pct').value, until: w.querySelector('.o-until').value }; }),
                kits: [].map.call(krows.children, function (w) { return { id: w.dataset.kit, name: w.querySelector('.k-name').value, pct: w.querySelector('.k-pct').value, on: w.querySelector('.k-on').checked,
                    ids: [].map.call(w.querySelectorAll('.k-list [data-id]'), function (n) { return n.dataset.id; }) }; }),
                gift: { on: gOn.checked, wrap: gWrap.value || 0, hide: gHide.checked, note: gNote.checked },
                expiry: { def: eDef.value, per: per }, signup: { on: sOn.checked }, vouchers: { on: vOn.checked }, avatars: { on: aOn.checked }, story: storyOut(), descs: DS
            };
            var q = await api('admin', { action: 'saveExtras', extras: out });
            sv.disabled = false; msg.textContent = q && q.ok ? 'Saved ✓ It shows on the website when a page is next loaded.' : (q && q.error) || 'Could not save.';
        });
        b.append(sv, msg);
    }
    function adDownloads() {
        var b = open('Downloads', 'These files hold customer details. Keep them somewhere private.');
        var c = el('div', 'x-card'), msg = el('p', 'ad-sub'), w = el('div', 'nwx-btns'); w.style.flexDirection = 'column';
        function file(label, action, name) {
            w.append(btn(label, async function () {
                msg.textContent = 'Preparing…'; var x = await api('admin', { action: action });
                if (!x || !x.ok) { msg.textContent = (x && x.error) || 'Could not download.'; return; }
                download(new Blob([x.csv], { type: 'text/csv' }), name); msg.textContent = 'Downloaded ✓';
            }, 'alt'));
        }
        file('Orders spreadsheet', 'ordersCsv', 'newria-orders.csv');
        file('Customer spreadsheet', 'customersCsv', 'newria-customers.csv');
        w.append(btn('Full backup of the shop', function () { window.location.href = (window.NEWRIA_API || '') + '/api/backup'; }, 'alt'));
        c.append(w, msg); b.append(c);
        /* the automatic daily backups kept on the server (the last 14 days) */
        var dc = el('div', 'x-card'); dc.append(el('h3', '', 'Daily backups'), el('p', 'ad-sub', 'A private backup is saved on the server every day and the last 14 days are kept. Download one each week and keep it somewhere private, like your own Google Drive. Restore puts the whole shop back to that day.'));
        var dl = el('div', 'nwx-days'), rmsg = el('p', 'ad-sub nwx-rmsg'); dc.append(dl, rmsg); b.append(dc);
        function loadDays() {
            dl.textContent = '';
            fetch((window.NEWRIA_API || '') + '/api/backup?list=1', { credentials: 'include' }).then(function (r) { return r.json(); }).then(function (r) {
                var days = (r && r.days) || [];
                if (!days.length) { dl.append(el('p', 'ad-sub', 'The first daily backup is saved a minute after the server starts.')); return; }
                days.forEach(function (d) {
                    var day = d.day.slice(0, 10), t = d.before ? d.day.slice(-6) : '';
                    var nice = new Date(day + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + (t ? ' · before restore ' + t.slice(0, 2) + ':' + t.slice(2, 4) : '');
                    var row = el('div', 'nwx-day'), info = el('div', 'nwx-dinfo');
                    info.append(el('b', '', nice), el('small', '', Math.max(1, Math.round(d.size / 1024)) + ' KB'));
                    row.append(info,
                        btn('Download', function () { window.location.href = (window.NEWRIA_API || '') + '/api/backup?day=' + encodeURIComponent(d.day); }, 'alt small'),
                        btn('Restore', async function () {
                            if (!confirm('Restore the whole shop to ' + nice + '?\n\nOrders, accounts, points, stock, reviews and settings go back to how they were then. Anything newer, like orders placed since, is replaced. The shop as it is now is saved first, so you can undo this.')) return;
                            var typed = prompt('To confirm, type RESTORE in capitals.');
                            if (typed !== 'RESTORE') { rmsg.textContent = 'Restore cancelled.'; return; }
                            rmsg.textContent = 'Restoring…';
                            var q = await api('backup', { action: 'restore', id: d.day, confirm: 'RESTORE' });
                            rmsg.textContent = q && q.ok ? 'Restored ✓ ' + q.files + ' data files are back to ' + nice + '. The shop as it was a moment ago is saved in this list as “before restore”, so you can undo it. Please refresh the page.' : (q && q.error) || 'Could not restore.';
                            loadDays();
                        }, 'small nwx-restore'));
                    dl.append(row);
                });
            }).catch(function () { dl.append(el('p', 'ad-sub', 'Could not load the list.')); });
        }
        loadDays();
    }
    async function adActivity() {
        var b = open('Activity', 'The last 100 changes made by the owner and staff.');
        var r = await api('admin', { action: 'activity' }); if (!r || !r.ok) return aErr(b, r);
        var c = el('div', 'x-card'); if (!r.list.length) c.append(el('p', 'ad-sub', 'Nothing yet.'));
        r.list.forEach(function (e) { var row = el('div', 'ad-log'); row.append(el('span', '', e.what), el('small', '', new Date(e.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' · ' + e.by)); c.append(row); });
        b.append(c);
    }
    async function adPointsReport() {
        var b = open('Points report', 'This month, across all customers. 1 point is LKR 1 off.');
        var r = await api('admin', { action: 'pointsReport' }); if (!r || !r.ok) return aErr(b, r);
        var c = el('div', 'x-card'), keys = Object.keys(r.by || {});
        if (!keys.length) c.append(el('p', 'ad-sub', 'No points changes this month yet.'));
        keys.forEach(function (k) { var v = r.by[k]; c.append(aRow(PT_NAMES[k] || k, (v > 0 ? '+' : '') + v + ' (' + rsA(Math.abs(v)) + ')')); });
        var c2 = el('div', 'x-card'); c2.append(aRow('Points customers hold now', r.held + ' (' + rsA(r.held) + ')'), aRow('Customers with points', r.holders));
        b.append(c, c2);
    }
    async function adCustomer(id) {
        var b = open('Customer', '');
        var r = await api('admin', { action: 'customer', id: id }); if (!r || !r.ok) return aErr(b, r);
        var u = r.customer, c = el('div', 'x-card');
        c.append(el('b', '', u.name), el('small', '', u.email + (u.phone ? ' · ' + u.phone : '') + (u.since ? ' · joined ' + aWhen(u.since) : '')));
        var big = el('div', 'ad-big'); big.append(el('b', '', String(u.points || 0)), el('span', '', 'points (' + rsA(u.points) + ' off)')); c.append(big);
        b.append(c);
        if (!u.admin) adAccount(b, u);
        if (!u.admin) {
            var ad = el('div', 'x-card'); ad.append(el('b', '', 'Add or remove points'));
            var n = el('input', 'bd-find'); n.type = 'number'; n.placeholder = 'For example 50 or -50'; n.setAttribute('aria-label', 'Points to add or remove');
            var why = el('input', 'bd-find'); why.type = 'text'; why.maxLength = 120; why.placeholder = 'Reason, for example a goodwill gesture'; why.setAttribute('aria-label', 'Reason');
            var m1 = el('p', 'ad-sub'), sv = btn('Save points', async function () {
                sv.disabled = true; var x = await api('admin', { action: 'adjust', id: u.id, delta: Number(n.value), reason: why.value }); sv.disabled = false;
                if (x && x.ok) { m1.textContent = 'Saved ✓ New balance: ' + x.points + ' points'; big.firstChild.textContent = String(x.points); n.value = ''; why.value = ''; } else m1.textContent = (x && x.error) || 'Could not save.';
            });
            ad.append(n, why, sv, m1); b.append(ad);
        }
        var lg = el('div', 'x-card'); lg.append(el('b', '', 'Points history'));
        if (!u.log.length) lg.append(el('p', 'ad-sub', 'No points yet.'));
        u.log.slice(0, 40).forEach(function (e) {
            var label = e.why === 'adjust' ? (e.d < 0 ? 'Removed by Newria' : 'Added by Newria') + (e.note ? ': ' + e.note : '') + (e.by ? ' (' + e.by + ')' : '') : ({ earned: 'Earned on order', used: 'Used on order', returned: 'Given back', reversed: 'Taken back', reorder: 'Reorder points', game: 'Game reward', challenge: 'Challenge' }[e.why] || e.why) + (e.why === 'challenge' && e.note ? ': ' + e.note : '') + (e.no ? ' ' + e.no : '');
            lg.append(aRow(aWhen(e.at) + ' · ' + label, (e.d > 0 ? '+' : '') + e.d));
        });
        b.append(lg);
        var oc = el('div', 'x-card'); oc.append(el('b', '', 'Orders (' + u.ordersCount + ')'));
        u.orders.forEach(function (o) { oc.append(aRow(o.no + ' · ' + aWhen(o.at) + (o.reorder ? ' · 🫙' : ''), rsA(o.total) + ' · ' + o.status)); });
        b.append(oc);
        if (!u.admin) {
            var cs = el('div', 'x-card'); cs.append(el('b', '', 'Badges and friend requests'), el('small', '', u.badges.length ? 'Badges: ' + u.badges.map(function (k) { return BADGE_NAMES[k] || k; }).join(', ') : 'No badges yet'));
            function tg(label, on, action, key) {
                var sw = el('label', 'pb-sw'), inp = el('input'); inp.type = 'checkbox'; inp.className = 'pb-tg'; inp.setAttribute('role', 'switch'); inp.checked = on;
                inp.onchange = function () { var body = { action: action, id: u.id }; body[key] = inp.checked; api('admin', body); };
                sw.append(el('span', '', label), inp, el('i')); return sw;
            }
            cs.append(tg('Hide their badges from other customers', u.hidden, 'hideBadges', 'hide'), tg('Block them from sending friend requests', u.blocked, 'block', 'block'));
            b.append(cs);
            var dc = el('div', 'x-card'); dc.append(el('b', '', 'Data request'), el('small', '', 'When a customer asks for a copy of their data.'));
            var m2 = el('p', 'ad-sub');
            var ex = btn('⬇ Download their data', async function () {
                m2.textContent = 'Preparing…'; var x = await api('admin', { action: 'export', id: u.id });
                if (!x || !x.ok) { m2.textContent = (x && x.error) || 'Could not export.'; return; }
                download(new Blob([JSON.stringify(x.customer, null, 2)], { type: 'application/json' }), 'newria-customer-' + String(u.email).replace(/[^a-z0-9]/gi, '-') + '.json'); m2.textContent = 'Downloaded ✓';
            }, 'alt');
            var rw = el('div', 'nwx-btns'); rw.style.flexDirection = 'column'; rw.append(ex);
            dc.append(rw, m2); b.append(dc);
        }
    }
    async function adStaff() {
        var b = open('Staff', 'Staff can manage orders, stock, stickers and moderation and see insights without the sales totals. Only the owner can see sales, change settings and points, remove customer content and handle customer data.');
        var r = await api('admin', { action: 'staff' }); if (!r || !r.ok) return aErr(b, r);
        var c = el('div', 'x-card'); c.append(el('b', '', 'Owner'));
        r.owners.forEach(function (e) { c.append(aRow(e, 'Owner')); });
        c.append(el('small', '', 'The owner is set on Render (ADMIN_EMAILS).'));
        var s = el('div', 'x-card'), list = el('div'); s.append(el('b', '', 'Staff'), list);
        function draw(st) {
            list.textContent = '';
            if (!st.length) list.append(el('p', 'ad-sub', 'No staff yet.'));
            st.forEach(function (e) { list.append(aRow(e, btn('Remove', async function () { var x = await api('admin', { action: 'removeStaff', email: e }); if (x && x.ok) draw(x.staff); }, 'alt'))); });
        }
        draw(r.staff);
        var em = el('input', 'bd-find'); em.type = 'email'; em.placeholder = 'Staff email address'; em.setAttribute('aria-label', 'Staff email address');
        var m = el('p', 'ad-sub'), add = btn('Add staff', async function () { var x = await api('admin', { action: 'addStaff', email: em.value }); if (x && x.ok) { draw(x.staff); em.value = ''; m.textContent = 'Added ✓ They need a Newria account with this email. They get a sign in code by email each time.'; } else m.textContent = (x && x.error) || 'Could not add.'; });
        s.append(em, add, m);
        b.append(c, s);
    }

    /* =========================================================
       Share sheet: every share on the site offers the same apps, in this order:
       WhatsApp, Instagram, TikTok and Facebook & more apps (one option), and Copy link for links
       ========================================================= */
    function appOpener(o, msg, words) {
        /* each app opens by itself, without the phone asking which app to use. A website cannot hand a picture straight to another
           app, so the picture is copied (and saved on Android and computers) and the app opens ready for it to be pasted or picked */
        var UA = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), AND = /Android/.test(UA);
        var APP = { Instagram: [o.files ? 'instagram://story-camera' : 'instagram://app', 'https://www.instagram.com/'], TikTok: ['snssdk1233://', 'https://www.tiktok.com/upload'], WhatsApp: ['whatsapp://', 'https://web.whatsapp.com/'], Facebook: ['fb://', 'https://www.facebook.com/'] };
        function openApp(app) {
            if (!IOS && !AND) { window.open(APP[app][1], '_blank', 'noopener'); return; }
            var gone = false, bye = function () { gone = true; }; document.addEventListener('visibilitychange', bye, { once: true }); addEventListener('pagehide', bye, { once: true });
            location.href = APP[app][0];
            setTimeout(function () { if (!gone && !document.hidden) { var again = btn('Open ' + app + ' website', function () { window.open(APP[app][1], '_blank', 'noopener'); }, 'alt'); msg.append(el('br'), again); } }, 2500);
        }
        async function toApp(app) {
            if (!o.files) {
                try { await navigator.clipboard.writeText(words()); msg.textContent = 'Your link is copied 💕 Paste it in ' + app + '.'; } catch (e) { msg.textContent = words(); }
                return openApp(app);
            }
            msg.textContent = 'Getting it ready…';
            var made = o.files(), copied = false;
            try {
                if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) {
                    await navigator.clipboard.write([new ClipboardItem({ 'image/png': made.then(function (f) { if (!f) throw 0; return f[0]; }) })]); copied = true;
                }
            } catch (e) { copied = false; }
            var fs = await made; if (!fs) { msg.textContent = 'Could not make the picture on this device. Please try again.'; return; }
            if (!IOS) { for (var i = 0; i < fs.length; i++) { download(fs[i], fs[i].name); await new Promise(function (r) { setTimeout(r, 350); }); } }
            msg.textContent = !IOS ? 'Picture saved 💕 Pick it from your photos in ' + app + '.' : copied ? 'Picture copied 💕 Paste it in ' + app + '.' : 'Opening ' + app + '…';
            openApp(app);
        }
        return toApp;
    }
    function shareSheet(o) {
        o = o || {}; var old = document.getElementById('nwShareSheet'); if (old) old.remove();
        var ref = window.NewriaRefCode;   /* every shared link carries the customer's invite code */
        if (ref && o.url && o.url.indexOf('ref=') < 0) o.url += (o.url.indexOf('?') < 0 ? '?' : '&') + 'ref=' + ref;
        var base = o.url;   /* the link says which app it was shared on; points come when a friend opens it */
        function note(app) { if (!ref || !base) return; o.url = base + '&via=' + (o.kind === 'story' ? 'story' : app); full = ((o.text || '') + ' ' + o.url).trim(); }
        var w = el('div'); w.id = 'nwShareSheet'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true'); w.setAttribute('aria-label', o.title || 'Share');
        var p = el('div', 'ss-panel'), h = el('div', 'ss-head'); h.append(el('b', '', o.title || 'Share'));
        var x = el('button', 'x-close', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); h.append(x); p.append(h);
        var msg = el('p', 'nw-stk-note'), list = el('div', 'ss-list');
        var full = ((o.text || '') + (o.url ? ' ' + o.url : '')).trim();
        function done() { w.remove(); document.removeEventListener('keydown', esc); }
        function esc(e) { if (e.key === 'Escape') done(); }
        x.onclick = done; w.addEventListener('click', function (e) { if (e.target === w) done(); }); document.addEventListener('keydown', esc);
        async function native() {
            try {
                if (o.files) { var fs = await o.files(); if (fs && navigator.canShare && navigator.canShare({ files: fs })) { await navigator.share({ files: fs, title: o.title || 'Newria' }); return 'ok'; } return fs; }
                if (navigator.share) { await navigator.share({ title: o.title || 'Newria', text: o.text || '', url: o.url || undefined }); return 'ok'; }
            } catch (e) { if (e && e.name === 'AbortError') return 'ok'; }
            return null;
        }
        async function fallback(app, got) {
            if (o.files) {
                var fs = Array.isArray(got) ? got : await o.files(); if (!fs) { msg.textContent = 'Could not make the picture on this device. Please try again.'; return; }
                for (var i = 0; i < fs.length; i++) { download(fs[i], fs[i].name); await new Promise(function (r) { setTimeout(r, 350); }); }
                msg.textContent = 'Saved 💕 Now add it from your photos in ' + app + '.';
            } else {
                try { await navigator.clipboard.writeText(full); msg.textContent = 'Link copied 💕 Paste it in ' + app + '.'; } catch (e) { msg.textContent = full; }
            }
        }
        async function viaApp(app) { msg.textContent = o.files ? 'Getting it ready…' : ''; var r = await native(); if (r === 'ok') { msg.textContent = ''; return; } fallback(app, r); }
        var toApp = appOpener(o, msg, function () { return full; });
        var link = function () { return o.url && encodeURIComponent(o.url); };
        [
            ['💬 WhatsApp', '#25d366', 'wa', function () { if (o.url || !o.files) window.open('https://wa.me/?text=' + encodeURIComponent(full), '_blank', 'noopener'); else toApp('WhatsApp'); }],
            ['📸 Instagram', 'linear-gradient(90deg,#f58529,#dd2a7b,#8134af)', 'ig', function () { toApp('Instagram'); }],
            ['🎵 TikTok', '#111', 'tt', function () { toApp('TikTok'); }],
            ['📘 Facebook', '#1877f2', 'fb', function () { if (o.url) window.open('https://www.facebook.com/sharer/sharer.php?u=' + link(), '_blank', 'noopener'); else toApp('Facebook'); }]
        ].forEach(function (d) { var b = btn(d[0], function () { note(d[2]); d[3](); }); b.style.background = d[1]; list.append(b); });
        if (navigator.share) list.append(btn('📲 More apps', function () { note('fb'); viaApp('any app'); }, 'alt'));
        if (o.url) list.append(btn('Copy link', async function () { try { await navigator.clipboard.writeText(full); msg.textContent = 'Link copied 💕'; } catch (e) { msg.textContent = full; } }, 'alt'));
        p.append(list, msg); w.append(p); document.body.append(w); setTimeout(function () { x.focus(); }, 30);
    }
    window.NewriaShare = shareSheet;

    /* ---------- profile page order ---------- */
    var PROFILE_ORDER = ['#pfCard', '#nwAdmin', '#nwStaff', '#plTabs', '#plDetails', '#nwMyOrders', '#nwBadges', '#plAi', '#plTools', '#plRoutine', '#nwCal', '#nwFirstWeek', '#nwFinish', '#nwCatName', '#nwWardrobe', '#nwStickers', '#nwShelf', '#nwGuard', '#nwDiaryCard', '#nwBuddy', '#nwShare', '#nwYear', '.pf-continue', '#plBack'];
    function orderProfile() {
        var page = document.getElementById('account-profile'); if (!page) return;
        var want = [], P = PROFILE_ORDER, S = window.NWSite;
        if (S && S.changed('account-profile')) {   /* the owner's layout (Admin > Page layout) */
            var G = { ai: ['#plAi'], tools: ['#plTools'], routine: ['#plRoutine', '#nwCal'], guide: ['#nwFirstWeek', '#nwFinish'] }, a = P.indexOf('#plAi'), b = P.indexOf('#nwFinish'), mid = [];
            S.arrange('account-profile', Object.keys(G).map(function (k) { return { key: k, els: [] }; })).forEach(function (u) { if (u.els[0]) { if (u.els[0].parentNode !== page) page.append(u.els[0]); u.els[0].classList.toggle('sb-off', !u.on); mid.push('#' + u.key); } else mid = mid.concat(G[u.key]); });
            P = P.slice(0, a).concat(mid, P.slice(b + 1)); var off = S.offOf('account-profile').join(' '); if (page.dataset.off !== off) page.dataset.off = off;
        }
        P.forEach(function (s) { var n = page.querySelector(':scope > ' + s); if (n) want.push(n); });
        var have = [].filter.call(page.children, function (n) { return want.indexOf(n) >= 0; });
        if (have.every(function (n, i) { return n === want[i]; })) return;
        var anchor = want[0]; for (var i = 1; i < want.length; i++) { anchor.after(want[i]); anchor = want[i]; }
    }
    (function () {
        var page = document.getElementById('account-profile'); if (!page || !window.MutationObserver) return;
        var q = 0; new MutationObserver(function () { if (q) return; q = requestAnimationFrame(function () { q = 0; orderProfile(); }); }).observe(page, { childList: true });
        orderProfile();
    })();

    /* ---------- doors ---------- */
    window.NewriaIdeas3 = { stickers: stickerPack, wardrobe: openWardrobe, buddy: renderBuddy };
    var prof = document.getElementById('account-profile'), busy = false;
    async function profileRefresh() {
        if (busy) return; busy = true;
        try {
            renderAdmin(); renderStickers(); renderWardrobe(); renderBuddy(); renderShelf(); renderRecapCard();
            var orders = await myOrders(), fw = await firstWeek(orders);
            renderFirstWeek(fw); renderCal(allProducts(orders));
        } finally { busy = false; }
    }
    if (prof && window.MutationObserver) new MutationObserver(function () { if (prof.classList.contains('active')) setTimeout(profileRefresh, 160); }).observe(prof, { attributes: true, attributeFilter: ['class'] });
    async function start() {
        setTimeout(guestOffer, 20000);
        dressCat(true); setInterval(function () { dressCat(); }, 60000); setInterval(peekCheck, 2500);
        nightLook(); setTimeout(buddyLink, 2500); setTimeout(buddyNudgeCheck, 6000); setTimeout(recapNudge, 4000); setTimeout(runoutNudge, 20000);
        var lastUser = me(); await syncPlan(); syncWardrobe();
        setTimeout(function () { nightTick(); setInterval(nightTick, 30000); }, 3000);
        setTimeout(async function () { if (!me()) return; var fw = await firstWeek(await myOrders()); firstWeekNudge(fw); calNudge(); }, 4000);
        setInterval(function () { var u = me(); if (u !== lastUser) { lastUser = u; buddyCache = null; syncPlan().then(function () { var nc = document.getElementById('nwNightCard'); if (nc) { nc.remove(); nightCard(); } }); syncWardrobe(); if (u) { buddyLink(); buddyNudgeCheck(); recapNudge(); setTimeout(runoutNudge, 20000); } } }, 3000);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start, 0);
})();
