
/* Newria AI staff: tells the server about problems customers meet (broken pictures, page errors, failed requests),
   and shows the owner the staff's report in the admin profile. The checking and emailing happen on the server (monitor.js). */
(function () {
    'use strict';
    var URL_REPORT = (window.NEWRIA_API || '') + '/api/report', q = [], seen = {}, sent = 0, timer = 0;
    function page() { var a = document.querySelector('main.page.active'); return a ? a.id : ''; }
    function flush() {
        timer = 0; if (!q.length || sent > 30) return;
        var body = JSON.stringify(q.splice(0, 20)); sent++;
        try {
            var ok = navigator.sendBeacon && navigator.sendBeacon(URL_REPORT, new Blob([body], { type: 'application/json' }));
            if (!ok) fetch(URL_REPORT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true, credentials: 'same-origin' }).catch(function () {});
        } catch (e) {}
    }
    function push(r) { var k = r.type + '|' + r.src + '|' + (r.msg || ''); if (seen[k]) return; seen[k] = 1; r.page = page(); q.push(r); if (!timer) timer = setTimeout(flush, 8000); }
    window.addEventListener('pagehide', flush);
    window.addEventListener('error', function (e) {
        var t = e.target;
        if (t && t.tagName === 'IMG') {
            var s = t.currentSrc || t.src || '';
            if (!s || /^(data|blob):/.test(s) || /\/images\/(tiktok|products)\//.test(s)) return;
            try { if (new URL(s, location.href).origin !== location.origin) return; } catch (x) { return; }
            if (!navigator.onLine) return;
            push({ type: 'image', src: s });
            return;
        }
        if (e.message && !/Script error/i.test(e.message)) push({ type: 'js', msg: e.message, src: (e.filename || '').split('/').pop() + ':' + (e.lineno || '') });
    }, true);
    if (window.fetch) {
        var f0 = window.fetch;
        window.fetch = function (input, init) {
            var p = f0.apply(this, arguments);
            try {
                var u = new URL(typeof input === 'string' ? input : input.url, location.href);
                if (u.origin === location.origin && /^\/api\//.test(u.pathname) && !/^\/api\/(report|newria-ai)/.test(u.pathname))
                    p.then(function (r) { if (r.status >= 500) push({ type: 'api', src: u.pathname, msg: 'status ' + r.status }); }, function () {});
            } catch (e) {}
            return p;
        };
    }

    /* ---------- the owner's view: My profile > Newria AI staff ---------- */
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function btn(t, fn, c) { var b = el('button', c || '', t); b.type = 'button'; b.onclick = fn; return b; }
    var TEAM = [['Tech checker', 'Website, server and data files'], ['Error watcher', 'Errors on the server and in customers\u2019 browsers'], ['AI checker', 'Newria AI and the scanners'], ['Shop checker', 'Orders, stock and stories'], ['Settings checker', 'Email, AI key and data folder']];
    async function render(action) {
        var u = typeof currentUser !== 'undefined' ? currentUser : null, page = document.getElementById('account-profile'), sec = document.getElementById('nwStaff');
        if (!u || !u.isAdmin || !page) { if (sec) sec.remove(); return; }
        if (!sec) { sec = el('div', 'pf-card'); sec.id = 'nwStaff'; page.insertBefore(sec, document.getElementById('nwPoints') || document.getElementById('nwMyOrders') || page.querySelector('.pf-continue')); }
        sec.textContent = ''; sec.append(el('h3', '', 'Newria AI staff'), el('p', 'sf-sub', action === 'run' ? 'Checking everything now…' : 'Loading the latest check…'));
        var r = await acctApi('health', action ? { action: action } : undefined);
        sec.textContent = ''; sec.append(el('h3', '', 'Newria AI staff'));
        if (!r.ok) { sec.append(el('p', 'sf-sub', r.error || 'The staff report could not be loaded. Make sure monitor.js is uploaded next to server.js.')); return; }
        var when = r.lastRun ? new Date(r.lastRun).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'not yet';
        sec.append(el('p', 'sf-sub', 'They check the shop every 10 minutes and email problems to ' + r.to + '. Last check: ' + when + '.'));
        var team = el('div', 'sf-team');
        TEAM.forEach(function (m) {
            var mine = (r.issues || []).filter(function (i) { return i.who === m[0]; }), bad = mine.some(function (i) { return i.level !== 'notice'; });
            var p = el('div', 'sf-p ' + (!mine.length ? 'ok' : bad ? 'bad' : 'note')); p.append(el('b', '', m[0]), document.createTextNode(!mine.length ? 'All good' : mine.length + (mine.length > 1 ? ' things to look at' : ' thing to look at')));
            p.title = m[1]; team.append(p);
        });
        sec.append(team);
        (r.issues || []).forEach(function (i) {
            var d = el('div', 'sf-issue ' + (i.level || ''));
            d.append(el('b', '', i.who + ': ' + i.where));
            [['What happened: ', i.what], ['Why: ', i.why], ['How to fix: ', i.fix]].forEach(function (x) { if (x[1]) { var pp = el('p'); pp.append(el('b', '', x[0]), x[1]); d.append(pp); } });
            sec.append(d);
        });
        if (!r.email) sec.append(el('p', 'sf-msg', 'Email is not set up on the server yet, so alerts can only be seen here.'));
        var msg = el('p', 'sf-msg'), row = el('div', 'sf-btns');
        row.append(btn('Check now', function () { render('run'); }, 'ord-btn small'), btn('Send test email', async function () {
            msg.textContent = 'Sending…'; var t = await acctApi('health', { action: 'test' });
            msg.textContent = t.ok ? 'Test email sent to ' + t.to + '. Check your inbox (and spam folder).' : (t.error || 'Could not send.');
        }, 'ord-btn small'), btn('Download backup', function () {
            msg.textContent = 'Your backup file is downloading. Keep it somewhere private: it holds customer details.';
            window.location.href = (window.NEWRIA_API || '') + '/api/backup';
        }, 'ord-btn small'));
        sec.append(row, msg);
    }
    var prof = document.getElementById('account-profile');
    if (prof && window.MutationObserver) new MutationObserver(function () { if (prof.classList.contains('active')) render(); }).observe(prof, { attributes: true, attributeFilter: ['class'] });
})();
