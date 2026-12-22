
/* Phone only: while the keyboard is open in Newria AI or the community chat, fill the strip between the chat and the keyboard with the chat's own colour, so the shop page does not show through behind the browser's keyboard buttons */
(function () {
    'use strict';
    var vv = window.visualViewport;
    if (!vv) return;
    var mob = matchMedia('(max-width:600px),(pointer:coarse) and (max-height:500px)');
    var strip = document.createElement('div');
    strip.id = 'nwKbGap';
    strip.setAttribute('aria-hidden', 'true');
    strip.style.cssText = 'position:fixed;left:0;right:0;top:0;bottom:-400px;z-index:100000;display:none;pointer-events:auto;touch-action:none';
    document.body.appendChild(strip);

    function typing() {
        var a = document.activeElement;
        return !!a && /^(INPUT|TEXTAREA)$/.test(a.tagName);
    }
    function update() {
        var top = null, color = '', z = 100000;
        if (mob.matches && typing()) {
            var ai = document.getElementById('nwAiBox'), cm = document.getElementById('nwComm');
            if (ai && !ai.hidden && ai.classList.contains('nw-kb') && ai.contains(document.activeElement)) {
                /* measured from the visible area itself and drawn BEHIND the chat, so it can never cover the chat with white */
                top = Math.max(ai.getBoundingClientRect().bottom, vv.offsetTop + vv.height); color = '#ffffff'; z = 99990;
            } else if (cm && cm.classList.contains('open') && cm.contains(document.activeElement)) {
                var p = cm.querySelector('.nwc-panel');
                if (p) { top = p.getBoundingClientRect().bottom; color = '#f6f6f7'; }
            }
        }
        if (top === null) { strip.style.display = 'none'; return; }
        strip.style.top = Math.round(top) + 'px';
        strip.style.background = color;
        strip.style.zIndex = z;
        strip.style.display = 'block';
    }
    function later() { [80, 300, 650, 1000].forEach(function (ms) { setTimeout(update, ms); }); }

    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', function () { setTimeout(update, 150); });
})();
