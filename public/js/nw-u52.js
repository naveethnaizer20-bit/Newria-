/* Update 52 helpers
   1. Email typo check: when a customer types an email with a common mistake (gmial.com, gmail.con, yaho.com...) a small
      "Did you mean …?" line appears under the box; tapping it fixes the address. The server also checks the address can
      receive mail before an order or message is saved (emailcheck.js), so e-receipts reach the customer.
   2. Phone boxes in the gift voucher form are spaced and limited to the right number of digits, like the other phone boxes. */
(function () {
    var POP = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'live.com', 'yahoo.co.uk', 'me.com', 'msn.com', 'aol.com', 'protonmail.com'];
    var TLD = { con: 'com', cmo: 'com', comm: 'com', cm: 'com', om: 'com', co: 'com' };
    function dist(a, b) {
        var m = a.length, n = b.length, d = []; for (var i = 0; i <= m; i++) { d[i] = [i]; } for (var j = 0; j <= n; j++) d[0][j] = j;
        for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        return d[m][n];
    }
    function suggest(v) {
        v = String(v || '').trim().toLowerCase(); var at = v.lastIndexOf('@'); if (at < 1) return '';
        var user = v.slice(0, at), dom = v.slice(at + 1); if (!dom || POP.indexOf(dom) > -1) return '';
        var best = '', bd = 3;
        POP.forEach(function (p) { var x = dist(dom, p); if (x < bd && x <= (p.length > 9 ? 2 : 2)) { bd = x; best = p; } });
        if (!best) { var parts = dom.split('.'), last = parts.pop(); if (TLD[last] && parts.length) best = parts.join('.') + '.' + TLD[last]; }
        return best && best !== dom ? user + '@' + best : '';
    }
    window.nwEmailSuggest = suggest;
    function hook(inp) {
        if (!inp || inp.dataset.nwMail) return; inp.dataset.nwMail = '1';
        var tip = document.createElement('button'); tip.type = 'button'; tip.className = 'nw-mailtip'; tip.hidden = true;
        inp.insertAdjacentElement('afterend', tip);
        function check() {
            var s = suggest(inp.value);
            if (!s) { tip.hidden = true; return; }
            tip.textContent = ''; tip.append('Did you mean '); var b = document.createElement('b'); b.textContent = s; tip.append(b, '?');
            tip.dataset.v = s; tip.hidden = false;
        }
        tip.addEventListener('click', function () { inp.value = tip.dataset.v; tip.hidden = true; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('blur')); });
        inp.addEventListener('blur', check); inp.addEventListener('change', check);
        inp.addEventListener('input', function () { if (!tip.hidden) check(); });
    }
    function scan() {
        document.querySelectorAll('input[type="email"], #shipEmail, #loginEmail, #regEmail, #forgotEmail, input[autocomplete="email"]').forEach(hook);
        document.querySelectorAll('input.nwe-gv-in[type="tel"]').forEach(function (p) {
            if (p.dataset.nwTel) return; p.dataset.nwTel = '1'; p.inputMode = 'tel';
            p.addEventListener('input', function () { if (typeof formatAcctPhone === 'function') formatAcctPhone(p); });
        });
    }
    var css = document.createElement('style');
    css.textContent = '.nw-mailtip[hidden]{display:none!important}.nw-mailtip{display:block;margin:6px 2px 0;padding:0;border:0;background:none;color:#a3476a;font:500 13px var(--font-sans,Inter,sans-serif);text-align:left;cursor:pointer}.nw-mailtip b{text-decoration:none;font-weight:700}html.nw-dark .nw-mailtip{color:#f4a9c0}';
    document.head.appendChild(css);
    scan(); var t = 0; new MutationObserver(function () { clearTimeout(t); t = setTimeout(scan, 900); }).observe(document.body, { childList: true, subtree: true });
})();
