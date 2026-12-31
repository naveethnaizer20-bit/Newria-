
(function () {
    var logo = document.querySelector('.logo-container');
    if (!logo) return;
    function el(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
    function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
    var BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0"/></svg>';
    var BELLOFF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.7 3.5A6 6 0 0 1 18 8c0 3 .6 5 1.4 6.4"/><path d="M6 8c0 7-3 8-3 8h13"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0"/><path d="M3 3l18 18"/></svg>';
    var IMG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-9 9"/></svg>';
    var SEND = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';

    /* ---------- state ---------- */
    var root, panel, list, comp, input, goBtn, errEl, pvEl, fileInp, pendingImg = '', user = null, preview = false, msgs = [], loaded = false, sending = false, denied = false;
    var KEY_REACT = 'newria_comm_reacts';
    var LOGO = 'media/11f631ccc9.png';
    var EMOJIS = ['👍', '❤️', '😍', '🔥', '😮', '🙏'];
    var myReacts = {};
    try { myReacts = JSON.parse(ls(KEY_REACT) || '{}') || {}; } catch (e) { myReacts = {}; }
    function isAdmin(u) { return !!u && (u.isAdmin === true || u.admin === true || u.role === 'admin' || u.role === 'newria_admin'); }

    function tint(n) { var h = 0, s = String(n || '?'); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return 'hsl(' + h + ',42%,46%)'; }
    function initials(n) { return String(n || 'You').trim().split(/\s+/).map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); }
    function fname(u) { return u ? (u.name || [u.firstName, u.lastName].filter(Boolean).join(' ') || 'Customer') : ''; }
    function when(t) { var d = new Date(t); return isNaN(d) ? '' : d.toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); }
    function pic(u) { var p = u && (u.photo || u.picture || u.avatar); return /^(https:|data:image)/.test(p || '') ? p : ''; }

    function build() {
        if (root) return;
        root = el('div'); root.id = 'nwComm';
        var scrim = el('div', 'nwc-scrim'); scrim.onclick = close;
        panel = el('aside', 'nwc-panel'); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Newria Community'); panel.tabIndex = -1;
        var head = el('div', 'nwc-head'), ttl = el('div', 'nwc-ttl');
        ttl.append(el('b', '', 'Newria Community'), el('small', '', 'Product news, updates & posters'));
        var x = el('button', 'nwc-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close community'); x.onclick = close;
        var badge = el('span', 'nwc-badge'), bimg = document.createElement('img'); bimg.src = LOGO; bimg.alt = 'Newria'; badge.append(bimg);
        head.append(badge, ttl, x);
        list = el('div', 'nwc-list'); list.setAttribute('aria-live', 'polite');
        comp = el('div', 'nwc-comp');
        panel.append(head, list, comp); root.append(scrim, panel); document.body.appendChild(root);
        swipe(); document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('open')) close(); });
    }
    /* ---------- swipe left to close (touch / pen) ---------- */
    function swipe() {
        var sx = 0, sy = 0, dx = 0, track = false, drag = false;
        panel.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') return; track = true; drag = false; sx = e.clientX; sy = e.clientY; dx = 0; });
        panel.addEventListener('pointermove', function (e) {
            if (!track) return; dx = e.clientX - sx; var dy = e.clientY - sy;
            if (!drag) {
                if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { track = false; return; }
                if (dx < -12 && Math.abs(dx) > Math.abs(dy) * 1.3) { drag = true; try { panel.setPointerCapture(e.pointerId); } catch (x) {} }
            }
            if (drag) { panel.style.transition = 'none'; panel.style.transform = 'translateX(' + Math.min(0, dx) + 'px)'; }
        });
        function end() {
            if (!track) return; track = false;
            if (drag) { panel.style.transition = ''; panel.style.transform = ''; if (dx < -80) close(); }
            drag = false;
        }
        panel.addEventListener('pointerup', end); panel.addEventListener('pointercancel', end);
    }

    /* ---------- account + messages ---------- */
    async function who() {
        var r = await acctApi('me');
        if (r._json && r.ok && r.user) { user = r.user; preview = false; }
        else if (!r._json) { user = { name: 'You' }; preview = true; }
        else { user = null; preview = false; }
    }
    /* The welcome message from the Newria Team is always the first message in the channel, for everyone and can be reacted to */
    function makeWelcome() {
        var m = {
            id: 'welcome', pinned: true, name: 'Newria Team',
            text: 'Welcome to the Newria Community.\n\nHere our team shares new arrivals, restocks and skincare, lipcare, haircare, body care and supplement updates, so you are always the first to know.\n\nReact to any message with an emoji to tell us what you love. Thank you for being part of Newria.',
            at: new Date(2026, 11, 18, 9, 0).getTime(), reactions: {}
        };
        (myReacts.welcome || []).forEach(function (e) { m.reactions[e] = 1; });
        return m;
    }
    function withWelcome(a) { return [makeWelcome()].concat((a || []).filter(function (m) { return m && m.id !== 'welcome'; })); }
    async function load() {
        if (preview) {
            if (!loaded) msgs = withWelcome([]);
            loaded = true; return true;
        }
        var r = await acctApi('community', { action: 'list' });
        if (r._json && r.ok) { msgs = withWelcome(r.messages || []); loaded = true; return true; }
        denied = r.status === 401 || r.status === 403;
        return false;
    }
    function avatar(m) {
        var a = el('span', 'nwc-av');
        if (m.team === false) { a.textContent = initials(m.name); a.style.background = tint(m.name); a.classList.add('nwc-cust'); }
        else a.style.backgroundImage = 'url("' + LOGO + '")';
        return a;
    }
    function saveReacts() { ls(KEY_REACT, JSON.stringify(myReacts)); }
    async function react(m, emo) {
        if (!user) return;
        var mine = myReacts[m.id] || [], on = mine.indexOf(emo) < 0;
        m.reactions = m.reactions || {};
        function apply(add) {
            var cur = myReacts[m.id] || [];
            if (add && cur.indexOf(emo) < 0) { cur = cur.concat(emo); m.reactions[emo] = (m.reactions[emo] || 0) + 1; }
            if (!add && cur.indexOf(emo) > -1) { cur = cur.filter(function (x) { return x !== emo; }); m.reactions[emo] = Math.max(0, (m.reactions[emo] || 0) - 1); }
            myReacts[m.id] = cur; saveReacts(); drawList(false);
        }
        apply(on);
        if (preview || m.pinned) return;
        var r = await acctApi('community', { action: 'react', id: m.id, emoji: emo, on: on });
        if (r._json && r.ok) { if (r.reactions) { m.reactions = r.reactions; drawList(false); } }
        else apply(!on);
    }
    function firstEmoji(s) {
        s = String(s || '');
        try {
            var seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' }), it = seg.segment(s)[Symbol.iterator](), n;
            while (!(n = it.next()).done) if (/\p{Extended_Pictographic}|\p{Regional_Indicator}/u.test(n.value.segment)) return n.value.segment;
            return '';
        } catch (e) {
            var m = s.match(/\p{Extended_Pictographic}[\uFE0F\u200D\u{1F3FB}-\u{1F3FF}\p{Extended_Pictographic}]*|\p{Regional_Indicator}{2}/u);
            return m ? m[0] : '';
        }
    }
    function reactBar(m) {
        var bar = el('div', 'nwc-rx'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'React to this message');
        if (!user) {   /* visitors who are not logged in can read and see the reactions, but not add any */
            Object.keys(m.reactions || {}).forEach(function (e) {
                var n = m.reactions[e] || 0; if (n < 1) return;
                var b = el('span', 'nwc-rb'); b.append(el('span', 'nwc-re', e), el('span', 'nwc-rn', String(n))); bar.append(b);
            });
            return bar;
        }
        var mine = myReacts[m.id] || [], list2 = EMOJIS.slice();
        Object.keys(m.reactions || {}).concat(mine).forEach(function (e) {
            if (list2.indexOf(e) < 0 && (((m.reactions || {})[e] || 0) > 0 || mine.indexOf(e) > -1)) list2.push(e);
        });
        list2.forEach(function (e) {
            var n = (m.reactions && m.reactions[e]) || 0, b = el('button', 'nwc-rb' + (mine.indexOf(e) > -1 ? ' on' : '')); b.type = 'button';
            b.setAttribute('aria-pressed', mine.indexOf(e) > -1 ? 'true' : 'false'); b.setAttribute('aria-label', 'React ' + e);
            b.append(el('span', 'nwc-re', e)); if (n > 0) b.append(el('span', 'nwc-rn', String(n)));
            b.onclick = function () { react(m, e); }; bar.append(b);
        });
        var plus = el('button', 'nwc-rb nwc-rp', '+'); plus.type = 'button'; plus.setAttribute('aria-label', 'Add another emoji from your keyboard');
        plus.onclick = function () {
            var inp = document.createElement('input'); inp.type = 'text'; inp.className = 'nwc-ri'; inp.autocomplete = 'off'; inp.autocapitalize = 'off'; inp.spellcheck = false;
            inp.setAttribute('aria-label', 'Type or pick an emoji from your keyboard');
            inp.onkeydown = function (e) { e.stopPropagation(); if (e.key === 'Escape') { inp.value = ''; inp.blur(); } };
            inp.oninput = function () { var e = firstEmoji(inp.value); if (e) { inp.onblur = null; react(m, e); } else inp.value = ''; };
            inp.onblur = function () { if (inp.parentNode) inp.replaceWith(plus); };
            plus.replaceWith(inp); inp.focus();
        };
        bar.append(plus);
        return bar;
    }
    function drawList(stick) {
        var keep = list.scrollTop, atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
        list.replaceChildren();
        if (!msgs.length) { list.append(el('p', 'nwc-empty', 'No messages yet.')); return; }
        msgs.forEach(function (m) {
            var row = el('div', 'nwc-row'), bub = el('div', 'nwc-bub');
            var nm = el('span', 'nwc-nm', m.name || 'Newria Admin'); bub.append(nm);
            if (m.badges && m.badges.badges && m.badges.badges.length && window.NewriaBadgeChip) nm.append(window.NewriaBadgeChip(m.name, m.badges));
            if (/^(https:|data:image|\/api\/community\?img=)/.test(m.image || '')) { var im = el('img', 'nwc-img'); im.src = m.image; im.alt = 'Photo shared by ' + (m.name || 'Newria Admin'); if (stick && m === msgs[msgs.length - 1]) im.onload = function () { list.scrollTop = list.scrollHeight; }; else im.loading = 'lazy'; bub.append(im); }
            if (m.text) bub.append(el('div', 'nwc-tx', m.text));
            bub.append(el('span', 'nwc-tm', when(m.at)));
            if (!m.pinned && !preview && user && (m.mine || user.role === 'owner')) {
                var del = el('button', 'nwc-del', m.mine ? 'Delete' : 'Remove'); del.type = 'button';
                del.onclick = async function () {
                    if (!del.dataset.sure) { del.dataset.sure = '1'; del.textContent = 'Tap again to delete'; return; }
                    var r = await acctApi('community', { action: 'delete', id: m.id });
                    if (r._json && r.ok) { msgs = msgs.filter(function (x) { return x !== m; }); drawList(false); }
                    else if (errEl) errEl.textContent = r.error || 'Could not delete. Please try again.';
                };
                bub.append(del);
            } else if (!m.pinned && !preview && user && !m.mine && !m.team && !isAdmin(user)) {
                /* customers can report another customer's message to the Newria team */
                var rp = el('button', 'nwc-del', 'Report'); rp.type = 'button';
                rp.onclick = async function () {
                    if (rp.dataset.done) return;
                    if (!rp.dataset.sure) { rp.dataset.sure = '1'; rp.textContent = 'Tap again to report'; return; }
                    var r = await acctApi('community', { action: 'report', id: m.id });
                    if (r._json && r.ok) { rp.dataset.done = '1'; rp.textContent = 'Reported. Thank you'; }
                    else if (errEl) errEl.textContent = r.error || 'Could not report. Please try again.';
                };
                bub.append(rp);
            }
            var col = el('div', 'nwc-col'); col.append(bub, reactBar(m));
            row.append(avatar(m), col); list.append(row);
        });
        list.scrollTop = (stick || atEnd) ? list.scrollHeight : keep;
    }
    function gate() {
        list.replaceChildren(); comp.replaceChildren(); comp.hidden = true;
        var g = el('div', 'nwc-gate');
        var b1 = el('button', '', 'Log in'), b2 = el('button', 'alt', 'Create account');
        b1.type = b2.type = 'button';
        b1.onclick = function () { close(); showPage('account-login'); };
        b2.onclick = function () { close(); showPage('account-register'); };
        g.append(el('h3', '', 'Join the Newria community'), el('p', '', 'Log in or create an account to read product news and updates, ask questions and react with emojis.'), b1, b2);
        list.append(g);
    }
    function composer(customer) {
        comp.hidden = false; comp.replaceChildren(); pendingImg = '';
        errEl = el('p', 'nwc-err'); errEl.setAttribute('role', 'alert');
        pvEl = el('div'); pvEl.hidden = true;
        var row = el('div', 'nwc-in'), ph = el('button', 'nwc-ph'); ph.type = 'button'; ph.setAttribute('aria-label', 'Add a photo or poster'); ph.innerHTML = IMG;
        fileInp = document.createElement('input'); fileInp.type = 'file'; fileInp.accept = 'image/*'; fileInp.hidden = true;
        ph.onclick = function () { fileInp.click(); };
        fileInp.onchange = function () { if (fileInp.files[0]) readImage(fileInp.files[0]); fileInp.value = ''; };
        input = document.createElement('input'); input.type = 'text'; input.maxLength = 500; input.placeholder = 'Message the community…'; input.setAttribute('aria-label', 'Message'); input.enterKeyHint = 'send'; input.autocomplete = 'off';
        input.onkeydown = function (e) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); post(); } };
        input.oninput = function () { errEl.textContent = ''; };
        goBtn = el('button', 'nwc-go'); goBtn.type = 'button'; goBtn.setAttribute('aria-label', 'Send message'); goBtn.innerHTML = SEND; goBtn.onclick = post;
        if (customer) {   /* customers send questions and photos: the server checks both before they appear (community.js) */
            input.maxLength = 300; input.placeholder = 'Ask about products'; ph.setAttribute('aria-label', 'Add a photo');
            row.append(ph, input, goBtn); comp.append(errEl, pvEl, row, fileInp);
            comp.append(el('p', 'nwc-rule', 'Please keep messages about Newria. Messages and photos are checked before they appear.'));
            return;
        }
        row.append(ph, input, goBtn); comp.append(errEl, pvEl, row, fileInp);
    }
    function guestNote() {
        comp.hidden = false; comp.replaceChildren();
        var n = el('div', 'nwc-lock nwc-guest'); n.setAttribute('role', 'note');
        var t = el('span'); t.append(el('b', '', 'Want to join in?'), document.createElement('br'), document.createTextNode('Log in or create an account to ask questions and react with emojis.'));
        var row = el('div', 'nwc-gb'), b1 = el('button', '', 'Log in'), b2 = el('button', 'alt', 'Create account');
        b1.type = b2.type = 'button';
        b1.onclick = function () { close(); showPage('account-login'); };
        b2.onclick = function () { close(); showPage('account-register'); };
        row.append(b1, b2); n.append(t, row); comp.append(n);
    }
    function restricted() {
        comp.hidden = false; comp.replaceChildren();
        var n = el('div', 'nwc-lock'); n.setAttribute('role', 'note');
        n.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
        var t = el('span'); t.append(el('b', '', 'Messaging is restricted'), document.createElement('br'), document.createTextNode('Only Newria administrators can post in this channel. You can react to any message.'));
        n.append(t); comp.append(n);
    }
    function readImage(f) {
        if (sending) return;
        errEl.textContent = '';
        if (!/^image\//.test(f.type)) { errEl.textContent = 'Please choose an image file.'; return; }
        var url = URL.createObjectURL(f), im = new Image();
        im.onload = function () {
            var team = isAdmin(user), k = Math.min(1, (team ? 1080 : 960) / Math.max(im.width, im.height)), c = document.createElement('canvas');
            c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
            pendingImg = c.toDataURL('image/jpeg', team ? 0.82 : 0.76); URL.revokeObjectURL(url);
            pvEl.className = 'nwc-pv'; pvEl.hidden = false; pvEl.replaceChildren();
            var pi = document.createElement('img'); pi.src = pendingImg; pi.alt = 'Photo to send';
            var rm = el('button', '', '×'); rm.type = 'button'; rm.setAttribute('aria-label', 'Remove photo'); rm.onclick = function () { pendingImg = ''; pvEl.hidden = true; pvEl.replaceChildren(); };
            pvEl.append(pi, rm); input.focus();
        };
        im.onerror = function () { errEl.textContent = 'That photo could not be read.'; };
        im.src = url;
    }
    async function post() {
        if (sending) return;
        var text = input.value.trim();
        if (!text && !pendingImg) return;
        if (!user) return;
        var team = isAdmin(user);
        sending = true; goBtn.disabled = true;
        var m;
        if (preview) m = { id: 'p' + Date.now(), name: team ? 'Newria Admin' : fname(user), team: team, mine: true, text: text, image: pendingImg, at: Date.now() };
        else {
            if (!team) errEl.textContent = pendingImg ? 'Checking your photo…' : 'Checking your message…';
            var r = await acctApi('community', { action: 'post', text: text, image: pendingImg });
            errEl.textContent = '';
            if (!(r._json && r.ok)) { errEl.textContent = r.error || 'Could not send your message. Please try again.'; if (r.status === 422 && pendingImg) { pendingImg = ''; pvEl.hidden = true; pvEl.replaceChildren(); } sending = false; goBtn.disabled = false; return; }
            m = r.message || { id: 'p' + Date.now(), name: 'Newria Admin', text: text, image: pendingImg, at: Date.now() };
        }
        msgs.push(m); input.value = ''; pendingImg = ''; pvEl.hidden = true; pvEl.replaceChildren();
        sending = false; goBtn.disabled = false; drawList(true);
    }
    /* ---------- open / close ---------- */
    async function open() {
        build();
        root.classList.add('open'); panel.focus({ preventScroll: true });
        list.replaceChildren(el('p', 'nwc-empty', 'Loading…')); comp.hidden = true;
        await who();
        if (!user) guestNote(); else if (isAdmin(user)) composer(); else composer(true);
        var ok = await load();
        if (!ok) {
            msgs = withWelcome([]); drawList(true);
            if (user || !denied) list.append(el('p', 'nwc-empty', 'Could not load newer messages. Please check your connection and try again.'));
            return;
        }
        drawList(true);
        startPoll();
    }
    /* while the channel is open, new messages from the team appear on their own (checked every 20 seconds) */
    var poll = null;
    function stopPoll() { if (poll) { clearInterval(poll); poll = null; } }
    function startPoll() {
        stopPoll();
        poll = setInterval(async function () {
            if (!root || !root.classList.contains('open') || document.hidden || sending || preview) return;
            if (list.contains(document.activeElement)) return;
            if (await load()) drawList(false);
        }, 20000);
    }
    function close() { stopPoll(); if (root) root.classList.remove('open'); }
    window.NewriaCommunity = { open: open };
    function logoClick() { if (document.body.classList.contains('on-home')) open(); else resetToHome(); }
    logo.removeAttribute('onclick');
    logo.setAttribute('role', 'button'); logo.tabIndex = 0;
    logo.addEventListener('click', logoClick);
    logo.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); logoClick(); } });

})();
