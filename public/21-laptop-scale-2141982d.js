
/* Laptop view: the page starts at 90%. A website cannot change a browser's own zoom limits, so on laptops (mouse or
   trackpad) the page is resized to counter any browser zoom outside 80% to 150%: zooming out past 80% or in past 150%
   no longer changes the size of the page. Phones are not changed. */
(function () {
    var r = document.documentElement, BASE = 1440, DEFAULT = 0.9, MIN = 0.8, MAX = 1.5;
    var STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3, 4, 5];
    function laptop() { return !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches); }
    function browserZoom() {
        var o = window.outerWidth, i = window.innerWidth;
        if (!o || !i) return 1;
        var q = o / i, best = 1, d = 9;
        STEPS.forEach(function (s) { var e = Math.abs(q - s) / s; if (e < d) { d = e; best = s; } });
        return d < 0.06 ? best : 1;
    }
    function fit() {
        var w = window.innerWidth || r.clientWidth, lap = laptop(), u = lap ? browserZoom() : 1, c = 1;
        if (lap) { if (u > MAX) c = MAX / u; else if (u < MIN && w <= BASE) c = MIN / u; }
        var d = (w >= 900 || (lap && u > MAX)) ? DEFAULT : 1;
        var z = (w > BASE ? Math.min(w / BASE, 8) : 1) * d * c;
        r.style.setProperty('--z', z.toFixed(4));
        if (Math.abs(z - 1) > 0.0001) r.setAttribute('data-zoomed', ''); else r.removeAttribute('data-zoomed');
    }
    fit(); window.addEventListener('resize', fit); window.addEventListener('orientationchange', fit);
})();
