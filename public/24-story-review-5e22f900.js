
/* Admin only: review customer stories waiting for approval (uses the server's pending / approve / reject actions) */
(function () {
    'use strict';
    function h(t, c, x) { var n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; }
    var st = document.createElement('style');
    st.textContent =
        '#nwRev{position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center}' +
        '#nwRev>div{background:#fff;color:#111;width:min(520px,100%);max-height:92dvh;display:flex;flex-direction:column;border-radius:24px 24px 0 0;font:14px/1.5 var(--font-sans);box-sizing:border-box}' +
        '@media(min-width:900px){#nwRev{align-items:center}#nwRev>div{border-radius:24px}}' +
        '.nwr-head{display:flex;align-items:center;justify-content:space-between;padding:18px 20px 8px}' +
        '.nwr-head h3{margin:0;font:600 18px var(--font-sans)}' +
        '.nwr-x{border:0;background:#f1f1f3;color:#111;width:34px;height:34px;border-radius:50%;font-size:22px;line-height:1;cursor:pointer}' +
        '.nwr-body{overflow:auto;padding:8px 20px calc(20px + env(safe-area-inset-bottom,0px))}' +
        '.nwr-card{border:1px solid #e5e5ea;border-radius:18px;padding:12px;margin-top:12px}' +
        '.nwr-card img{display:block;width:100%;max-height:40dvh;object-fit:contain;border-radius:12px;background:#f6f6f7}' +
        '.nwr-meta{display:flex;justify-content:space-between;gap:8px;margin-top:10px;font-size:13px}' +
        '.nwr-meta span{color:#777}' +
        '.nwr-stars{color:#f5a623;font-size:18px;margin-top:2px}' +
        '.nwr-rev{margin:6px 0 0;white-space:pre-wrap;word-break:break-word}' +
        '.nwr-msg{color:#b3261e;margin:6px 0 0}' +
        '.nwr-row{display:flex;gap:10px;margin-top:12px}' +
        '.nwr-row button{flex:1;border:0;border-radius:30px;padding:12px;font:600 14px var(--font-sans);cursor:pointer}' +
        '.nwr-ok{background:#111;color:#fff}.nwr-no{background:#f1f1f3;color:#b3261e}' +
        '.nwr-row button:disabled{opacity:.5}' +
        '.nwr-empty{text-align:center;color:#777;padding:28px 0}';
    document.head.appendChild(st);

    var entry = null, overlay = null;

    function close() { if (overlay) { overlay.remove(); overlay = null; } }
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

    function render(body, title, list) {
        function count() {
            title.textContent = 'Pending stories (' + list.length + ')';
            if (!list.length) body.replaceChildren(h('p', 'nwr-empty', 'No stories are waiting for approval.'));
        }
        body.replaceChildren();
        list.slice().forEach(function (s) {
            var card = h('div', 'nwr-card');
            if (/^(data:image|https:)/.test(s.image || '')) {
                var im = h('img'); im.src = s.image; im.alt = 'Photo shared by ' + (s.name || 'a customer'); card.append(im);
            }
            var meta = h('div', 'nwr-meta');
            var when = ''; try { when = new Date(s.at || Date.now()).toLocaleString('en-GB', { timeZone: 'Asia/Colombo', hour12: true }); } catch (e) {}
            meta.append(h('b', '', s.name || 'Customer'), h('span', '', when));
            var n = Math.max(0, Math.min(5, Number(s.rating) || 0));
            var stars = h('div', 'nwr-stars', '\u2605'.repeat(n) + '\u2606'.repeat(5 - n));
            var rev = h('p', 'nwr-rev', s.review || '');
            var msg = h('p', 'nwr-msg');
            var row = h('div', 'nwr-row');
            var ok = h('button', 'nwr-ok', 'Approve'); ok.type = 'button';
            var no = h('button', 'nwr-no', 'Reject'); no.type = 'button';

            function done() {
                var i = list.indexOf(s); if (i > -1) list.splice(i, 1);
                card.remove(); count();
                if (typeof loadStories === 'function') { try { loadStories(); } catch (e) {} }
            }
            ok.onclick = async function () {
                ok.disabled = no.disabled = true; msg.textContent = '';
                var r = await acctApi('stories', { action: 'approve', id: s.id });
                if (!r.ok || !r._json) { msg.textContent = r.error || 'Could not approve. Please try again.'; ok.disabled = no.disabled = false; return; }
                done();
            };
            no.onclick = async function () {
                if (!no.dataset.sure) {
                    no.dataset.sure = '1'; no.textContent = 'Tap again to reject';
                    setTimeout(function () { if (!no.disabled && no.dataset.sure) { delete no.dataset.sure; no.textContent = 'Reject'; } }, 4000);
                    return;
                }
                ok.disabled = no.disabled = true; msg.textContent = '';
                var r = await acctApi('stories', { action: 'reject', id: s.id });
                if (!r.ok || !r._json) { msg.textContent = r.error || 'Could not reject. Please try again.'; ok.disabled = no.disabled = false; delete no.dataset.sure; no.textContent = 'Reject'; return; }
                done();
            };
            row.append(ok, no);
            card.append(meta, stars, rev, msg, row);
            body.append(card);
        });
        count();
    }

    async function open() {
        close();
        overlay = h('div'); overlay.id = 'nwRev';
        var sheet = h('div'); sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', 'Pending stories');
        var head = h('div', 'nwr-head'), title = h('h3', '', 'Pending stories');
        var x = h('button', 'nwr-x', '\u00d7'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = close;
        head.append(title, x);
        var body = h('div', 'nwr-body', 'Loading\u2026');
        sheet.append(head, body); overlay.append(sheet);
        overlay.onclick = function (e) { if (e.target === overlay) close(); };
        document.body.append(overlay);
        var mine = overlay;
        var r = await acctApi('stories', { action: 'pending' });
        if (overlay !== mine) return;
        if (!r.ok || !r._json) { body.textContent = r.error || 'Could not load pending stories.'; return; }
        render(body, title, r.stories || []);
    }

    /* show the entry button on the profile page, for admin accounts only */
    function sync() {
        var adm = typeof currentUser !== 'undefined' && currentUser && currentUser.isAdmin;
        var cont = document.querySelector('#account-profile .pf-continue');
        if (adm && cont && !entry) {
            entry = h('button', 'co-btn', 'Review pending stories');
            entry.type = 'button'; entry.style.marginBottom = '10px'; entry.onclick = open;
            cont.parentNode.insertBefore(entry, cont);
        } else if ((!adm || !cont) && entry) { entry.remove(); entry = null; }
    }
    setInterval(sync, 1500);
})();
