/* New Year's Eve: rocket fireworks and a little confetti over the normal light theme. They stop by themselves on 2 January 2027 (Sri Lanka time). */
(function () {
    'use strict';
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (Date.now() >= Date.UTC(2027, 0, 1, 18, 30)) return;   /* off from 2 January 2027, Sri Lanka time */
    function make(id) { var c = document.createElement('canvas'); c.id = id; c.setAttribute('aria-hidden', 'true'); document.body.prepend(c); return c; }
    var cf = make('nwConf'), c = make('nwFire'), x = c.getContext('2d'), y = cf.getContext('2d');
    var W = 0, H = 0, dpr = 1, small = false;
    /* deeper shades of the shop's rose, gold, lavender, blue, peach and sage: [tail, glowing tip] */
    var COL = [['#c9506f', '#f29ab0'], ['#bd8a22', '#f0c85a'], ['#7a5fc0', '#b39ce8'], ['#4479b4', '#88b4e4'], ['#cc7444', '#f3aa7e'], ['#5b9070', '#98c6a8']];
    var rockets = [], shells = [], smoke = [], bits = [], last = 0, next = 0, idle = 0;
    function any(a) { return a[Math.random() * a.length | 0]; }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function fit() {
        var w = innerWidth, h = innerHeight; if (w === W && h <= H) return;   /* the phone address bar sliding does not rebuild it */
        W = w; H = h; small = W < 700;
        [c, cf].forEach(function (k) { k.width = Math.round(W * dpr); k.height = Math.round(H * dpr); });
        bits.length = 0;
        for (var i = 0; i < (small ? 8 : 16); i++) bits.push({ x: Math.random() * W, y: Math.random() * H, v: rnd(0.4, 0.9), a: rnd(0, 6.3), s: rnd(0.04, 0.1), c: any(COL)[0] });
    }
    function launch() {
        var top = H * rnd(0.16, 0.45), g = 0.14;
        rockets.push({ x: W * rnd(0.12, 0.88), y: H + 6, vx: rnd(-0.7, 0.7), vy: -Math.sqrt(2 * g * (H - top)), g: g, col: any(COL), kind: Math.random() });
    }
    /* a shell is one sphere of stars, seen from the front, so the rim looks dense like a real burst */
    function shell(x0, y0, n, speed, col, opt) {
        var stars = [];
        for (var i = 0; i < n; i++) {
            var z = rnd(-1, 1), a = rnd(0, 6.283), flat = Math.sqrt(1 - z * z), v = speed * rnd(0.9, 1.06);
            stars.push({ x: x0, y: y0, vx: Math.cos(a) * flat * v, vy: Math.sin(a) * flat * v, f: rnd(0.8, 1.2) });
        }
        shells.push({ stars: stars, col: col, life: 1, fade: opt.fade, drag: opt.drag, g: opt.g, w: opt.w, glitter: opt.glitter });
    }
    function burst(r) {
        var willow = r.kind < 0.22, n = small ? 90 : 150, R = small ? rnd(95, 130) : rnd(150, 215), drag = willow ? 0.925 : 0.935;
        var col = willow ? COL[1] : r.col, speed = R * (1 - drag);
        shell(r.x, r.y, n, speed, col, { fade: willow ? 0.0085 : 0.0145, drag: drag, g: willow ? 0.038 : 0.03, w: small ? 1.3 : 1.6, glitter: willow });
        if (!willow && Math.random() < 0.65) shell(r.x, r.y, n * 0.4 | 0, speed * 0.52, any(COL), { fade: 0.018, drag: drag, g: 0.03, w: small ? 1.5 : 1.9 });
        smoke.push({ x: r.x, y: r.y, r: R * 0.35, life: 1 });
    }
    function step(dt) {
        /* old frames fade away instead of being wiped, which leaves the long tails */
        x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1;
        x.fillStyle = 'rgba(0,0,0,' + (1 - Math.pow(0.85, dt)) + ')'; x.fillRect(0, 0, W, H);
        x.globalCompositeOperation = 'source-over'; x.lineCap = 'round';
        var i, p;
        for (i = rockets.length - 1; i >= 0; i--) {
            p = rockets[i]; var ox = p.x, oy = p.y; p.vy += p.g * dt; p.x += p.vx * dt + rnd(-0.4, 0.4); p.y += p.vy * dt;
            if (p.vy >= -0.8) { rockets.splice(i, 1); burst(p); continue; }
            x.globalAlpha = 0.9; x.strokeStyle = '#bd8a22'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(ox, oy); x.lineTo(p.x, p.y); x.stroke();
            x.fillStyle = '#f0c85a';
            for (var k = 0; k < 2; k++) x.fillRect(p.x + rnd(-3.5, 3.5), p.y + rnd(4, 20), 1.4, 1.4);
        }
        for (i = shells.length - 1; i >= 0; i--) {
            p = shells[i]; p.life -= p.fade * dt; if (p.life <= 0) { shells.splice(i, 1); continue; }
            var tips = [], old = p.life < 0.42;
            x.globalAlpha = Math.min(1, p.life * 1.9); x.strokeStyle = p.col[0]; x.lineWidth = p.w * (0.55 + p.life * 0.55); x.beginPath();
            p.stars.forEach(function (s) {
                var d = Math.pow(p.drag, dt * s.f), px = s.x, py = s.y;
                s.vx *= d; s.vy = s.vy * d + p.g * dt; s.x += s.vx * dt; s.y += s.vy * dt;
                if (old && Math.random() < 0.45) return;   /* stars flicker as they burn out */
                x.moveTo(px, py); x.lineTo(s.x, s.y); tips.push(s);
            });
            x.stroke();
            x.fillStyle = p.life > 0.82 ? '#fff4d0' : p.col[1];
            var z = p.w * (p.life > 0.82 ? 2 : 1.4);
            tips.forEach(function (s) { x.fillRect(s.x - z / 2, s.y - z / 2, z, z); });
            if (p.glitter || old) { x.fillStyle = '#f0c85a'; for (var j = 0; j < 9 && tips.length; j++) { var t = any(tips); x.fillRect(t.x + rnd(-6, 6), t.y + rnd(-2, 10), 1.6, 1.6); } }
        }
        x.globalAlpha = 1;
        /* nothing in the sky: wipe the last faint traces */
        idle = rockets.length || shells.length ? 0 : idle + dt; if (idle > 30) x.clearRect(0, 0, W, H);
        y.clearRect(0, 0, W, H);
        for (i = smoke.length - 1; i >= 0; i--) {
            p = smoke[i]; p.life -= 0.012 * dt; if (p.life <= 0) { smoke.splice(i, 1); continue; }
            p.r += 0.5 * dt; p.y -= 0.15 * dt; p.x += 0.2 * dt;
            var gr = y.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
            gr.addColorStop(0, 'rgba(120,112,130,0.16)'); gr.addColorStop(1, 'rgba(120,112,130,0)');
            y.globalAlpha = p.life; y.fillStyle = gr; y.beginPath(); y.arc(p.x, p.y, p.r, 0, 6.3); y.fill();
        }
        y.globalAlpha = 0.75;
        bits.forEach(function (b) {
            b.y += b.v * dt; b.a += b.s * dt; b.x += Math.sin(b.a) * 0.4 * dt;
            if (b.y > H + 8) { b.y = -8; b.x = Math.random() * W; }
            y.fillStyle = b.c; y.fillRect(b.x, b.y, 6 * Math.abs(Math.cos(b.a)) + 1, 4);
        });
        y.globalAlpha = 1;
    }
    function tick(now) {
        requestAnimationFrame(tick);
        if (document.hidden || window.__nwScrolling || document.body.classList.contains('checkout-mode')) { last = 0; return; }
        if (last && now - last < 30) return;
        var dt = last ? Math.min((now - last) / 16.7, 3) : 1; last = now;
        if (now > next) { launch(); if (Math.random() < 0.25) launch(); next = now + rnd(1100, 2300); }
        x.setTransform(dpr, 0, 0, dpr, 0, 0); y.setTransform(dpr, 0, 0, dpr, 0, 0);
        step(dt);
    }
    /* the show starts once the page has finished loading, so it never slows the opening */
    function start() { setTimeout(function () { addEventListener('resize', fit, { passive: true }); fit(); requestAnimationFrame(tick); }, 1200); }
    if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
