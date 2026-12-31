/* which visit this is on this device: 1 on the first one, 2 on the next... (a visit is one browser session) */
(function () {
    var n = 1;
    try {
        n = Number(sessionStorage.getItem('nw_visit_no')) || 0;
        if (!n) {
            n = (Number(localStorage.getItem('nw_visits')) || (localStorage.getItem('nw_visited') ? 1 : 0)) + 1;
            localStorage.setItem('nw_visits', String(n)); if (!localStorage.getItem('nw_visited')) localStorage.setItem('nw_visited', String(Date.now()));
            sessionStorage.setItem('nw_visit_no', String(n));
        }
    } catch (e) { n = 1; /* private browsing */ }
    window.nwVisitNo = n;
})();
/* 10% off welcome tab, on a new customer's first visit only: a small "10% OFF" tab on the left side of the screen for customers who are not logged in.
   Only tapping the tab opens the poster. The × on the tab hides it for 7 days. Logged in customers never see it. */
(function () {
    'use strict';
    var KEY = 'nw_welcome_off', tab = null, scrim = null;
    function me() { try { return typeof currentUser !== 'undefined' ? currentUser : null; } catch (e) { return null; } }
    function off() { try { return Date.now() - Number(localStorage.getItem(KEY) || 0) < 7 * 864e5; } catch (e) { return false; } }
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function close() { if (scrim) scrim.hidden = true; }
    function poster() {
        if (!scrim) {
            scrim = el('div', 'nwp-scrim'); scrim.setAttribute('role', 'dialog'); scrim.setAttribute('aria-modal', 'true'); scrim.setAttribute('aria-label', '10% off your first order');
            var card = el('div', 'nwp-card');
            var x = el('button', 'nwp-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = close;
            var big = el('p', 'nwp-big', '10% off'); big.append(el('small', '', 'your first order'));
            var go = el('button', 'nwp-go', 'Create my account'); go.type = 'button';
            go.onclick = function () { close(); if (typeof showPage === 'function') showPage('account-register'); window.scrollTo(0, 0); setTimeout(sync, 50); };
            var no = el('button', 'nwp-no', 'Maybe later'); no.type = 'button'; no.onclick = close;
            var lg = el('p', 'nwp-logo', 'Newria'), hl = document.querySelector('header .logo');   /* the same Newria logo as the top bar, with its pink drop */
            if (hl) { var cl = hl.cloneNode(true); cl.removeAttribute('id'); cl.removeAttribute('onclick'); cl.removeAttribute('role'); cl.setAttribute('aria-hidden', 'true'); cl.querySelectorAll('.ny-hat').forEach(function (h) { h.remove(); }); lg.textContent = ''; lg.append(cl); }
            card.append(x, lg, el('span', 'nwp-kick', 'Welcome gift'), big,
                el('p', 'nwp-p', 'Create your free Newria account and enjoy 10% off your first order. You also get first look at new arrivals, restocks and offers.'),
                go, no, el('p', 'nwp-fine', 'For new Newria accounts, on your first order.'));
            scrim.append(card);
            scrim.addEventListener('click', function (e) { if (e.target === scrim) close(); });
            document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
            document.body.append(scrim);
        }
        scrim.hidden = false;
    }
    function build() {
        tab = el('div', 'nwp-side');
        var t = el('button', 't'); t.type = 'button'; t.setAttribute('aria-label', '10% off your first order'); t.append(el('span', '', '10% OFF'));
        t.onclick = poster;
        var x = el('button', 'x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Hide the 10% off offer');
        x.onclick = function () { tab.hidden = true; close(); try { localStorage.setItem(KEY, String(Date.now())); } catch (e) { /* private browsing */ } };
        tab.append(t, x); tab.hidden = true;
        document.body.append(tab);
    }
    /* shown only to customers who are not logged in, and not during checkout */
    function sync() {
        if (!tab) return;
        var a = document.querySelector('main.page.active'), id = a ? a.id : '';
        var hide = window.nwVisitNo > 1 || !!me() || off() || /^(checkout|order-confirmation|account-)/.test(id);
        tab.hidden = hide; if (hide) close();
    }
    function start() { build(); setTimeout(function () { sync(); setInterval(sync, 1500); }, 3000); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
