/* The shop's email, Instagram name and WhatsApp number as the owner set them in Shop settings (window.NEWRIA_SHOP from /api/shop.js). */
(function () {
    'use strict';
    var s = window.NEWRIA_SHOP || {}, MAIL = 'newria.lk@gmail.com', IG = 'newria.lk';
    if (!s.email && !s.instagram && !s.whatsapp) return;
    function swap(t) {
        if (s.email) t = t.split(MAIL).join('\u0001');
        if (s.instagram) t = t.split('@' + IG).join('@' + s.instagram);
        return s.email ? t.split('\u0001').join(s.email) : t;
    }
    function apply() {
        if (!document.body) return;
        document.querySelectorAll('a[href]').forEach(function (a) {
            var h = a.getAttribute('href');
            if (s.email && h.indexOf('mailto:' + MAIL) === 0) a.setAttribute('href', h.replace(MAIL, s.email));
            if (s.instagram && /instagram\.com\/newria\.lk/.test(h)) a.setAttribute('href', h.replace(/instagram\.com\/newria\.lk/, 'instagram.com/' + s.instagram));
        });
        var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
        while ((n = w.nextNode())) {
            if (n.nodeValue.indexOf('newria.lk') < 0 || (n.parentNode && /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName))) continue;
            var next = swap(n.nodeValue); if (next !== n.nodeValue) n.nodeValue = next;
        }
        if (s.whatsapp && !document.querySelector('.nw-wa')) {
            var mail = document.querySelector('a[href^="mailto:"]'); if (!mail) return;
            var a = document.createElement('a'); a.className = (mail.className + ' nw-wa').trim(); a.href = 'https://wa.me/' + s.whatsapp; a.target = '_blank'; a.rel = 'noopener';
            a.textContent = 'WhatsApp +' + s.whatsapp; a.style.cssText = 'display:block;color:inherit;margin-top:6px';
            mail.parentNode.insertBefore(a, mail.nextSibling);
        }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
    document.addEventListener('click', function () { setTimeout(apply, 400); }, { passive: true });
})();
