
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
    var LOGO = 'data:image/png;base64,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';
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
            text: 'Welcome to the Newria Community.\n\nHere our team shares new arrivals, restocks and skincare and makeup updates, so you are always the first to know.\n\nReact to any message with an emoji to tell us what you love. Thank you for being part of Newria.',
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
            if (/^(https:|data:image)/.test(m.image || '')) { var im = el('img', 'nwc-img'); im.src = m.image; im.alt = 'Photo shared by ' + (m.name || 'Newria Admin'); im.loading = 'lazy'; bub.append(im); }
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
        if (customer) {   /* customers send text only: questions about products, delivery, orders or the website */
            input.maxLength = 300; input.placeholder = 'Ask about products';
            row.append(input, goBtn); comp.append(errEl, row);
            comp.append(el('p', 'nwc-rule', 'Please keep messages about Newria. Messages are checked before they appear.'));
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
        errEl.textContent = '';
        if (!/^image\//.test(f.type)) { errEl.textContent = 'Please choose an image file.'; return; }
        var url = URL.createObjectURL(f), im = new Image();
        im.onload = function () {
            var k = Math.min(1, 1080 / Math.max(im.width, im.height)), c = document.createElement('canvas');
            c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
            pendingImg = c.toDataURL('image/jpeg', 0.82); URL.revokeObjectURL(url);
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
        if (!team && !text) return;
        sending = true; goBtn.disabled = true;
        var m;
        if (preview) m = { id: 'p' + Date.now(), name: team ? 'Newria Admin' : fname(user), team: team, mine: true, text: text, image: team ? pendingImg : '', at: Date.now() };
        else {
            if (!team) errEl.textContent = 'Checking your message…';
            var r = await acctApi('community', { action: 'post', text: text, image: team ? pendingImg : '' });
            errEl.textContent = '';
            if (!(r._json && r.ok)) { errEl.textContent = r.error || 'Could not send your message. Please try again.'; sending = false; goBtn.disabled = false; return; }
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
    function logoClick() { if (document.body.classList.contains('on-home')) open(); else resetToHome(); }
    logo.removeAttribute('onclick');
    logo.setAttribute('role', 'button'); logo.tabIndex = 0;
    logo.addEventListener('click', logoClick);
    logo.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); logoClick(); } });

})();
