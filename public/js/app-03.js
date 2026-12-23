
/* Front screen: swap product batches every 5.5 seconds, on repeat.
   Smooth + light: the pictures are decoded ahead of time (no hitch on the first slide), nothing runs while the tab is hidden
   or another page is open and when you come back (for example from a policy page) both batches are put in a clean state
   and the next swap waits a full cycle so the page can settle first. */
(function () {
    var DELAY = 5500, timer = 0;

    function boxes() { return document.querySelectorAll('.db-tile .db-imgs'); }

    function swap() {
        if (document.hidden || !document.body.classList.contains('on-home')) return;
        Array.prototype.forEach.call(boxes(), function (box) {
            var b = box.querySelectorAll('.batch');
            if (b.length < 2) return;
            var i = b[0].classList.contains('on') ? 0 : 1, next = b[1 - i];
            next.style.transition = 'none'; next.classList.remove('out'); void next.offsetWidth; next.style.transition = '';
            b[i].classList.remove('on'); b[i].classList.add('out'); next.classList.add('on');
        });
        try { document.dispatchEvent(new Event('nw-batch-swap')); } catch (e) {}
    }

    // Clean resting state: first batch showing, second waiting off-screen. No animation while this happens.
    function settle() {
        Array.prototype.forEach.call(boxes(), function (box) {
            var b = box.querySelectorAll('.batch');
            if (b.length < 2) return;
            var on = box.querySelectorAll('.batch.on').length === 1 ? (b[0].classList.contains('on') ? 0 : 1) : 0;
            for (var k = 0; k < b.length; k++) {
                b[k].style.transition = 'none';
                b[k].classList.toggle('on', k === on);
                b[k].classList.remove('out');
            }
            void box.offsetWidth;
            for (var j = 0; j < b.length; j++) b[j].style.transition = '';
        });
    }

    function stop() { if (timer) { clearInterval(timer); timer = 0; } }
    function start() { stop(); timer = setInterval(swap, DELAY); }

    // Decode every front-screen picture one at a time while the browser is idle
    function warm() {
        var imgs = document.querySelectorAll('.db-tile .db-imgs img'), n = 0;
        var idle = window.requestIdleCallback ? function (f) { requestIdleCallback(f, { timeout: 600 }); } : function (f) { setTimeout(f, 60); };
        (function next() {
            if (n >= imgs.length) return;
            var im = imgs[n++];
            try { im.decoding = 'async'; } catch (e) {}
            var p = im.decode ? im.decode() : Promise.resolve();
            p.then(function () {}, function () {}).then(function () { idle(next); });
        })();
    }

    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else { settle(); start(); } });
    window.addEventListener('pagehide', stop);
    window.addEventListener('pageshow', function () { settle(); start(); warm(); });

    start();
    if (document.readyState === 'complete') warm(); else window.addEventListener('load', warm);
})();
