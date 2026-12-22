
(function () {
    /* Cuts each banner product out of its photo backdrop (in the visitor's browser) with a clean outline:
       follows the product's real edges, fills the glass / label insides, drops thin attachments and the floor shadow,
       then crops tight and centres the product in its frame. If a photo can't be cut, it is shown upright, uncut. */
    var OUTSIDE = 960, ANALYSE = 400;
    /* ---------- cut-out core (works on plain pixel arrays) ---------- */
    function boxPass(src, dst, w, h, r, vert) {
        var n = vert ? h : w, m = vert ? w : h, st = vert ? w : 1, ln = vert ? 1 : w, i, j, base, acc, iarr = 1 / (r + r + 1);
        for (j = 0; j < m; j++) {
            base = j * ln; acc = (r + 1) * src[base];
            for (i = 1; i < r; i++) acc += src[base + Math.min(i, n - 1) * st];
            for (i = 0; i < n; i++) {
                acc += src[base + Math.min(i + r, n - 1) * st];
                dst[base + i * st] = acc * iarr;
                acc -= src[base + Math.max(i - r, 0) * st];
            }
        }
    }
    function gauss(src, w, h, sigma) {
        /* three box blurs approximate a gaussian */
        var wi = Math.sqrt(12 * sigma * sigma / 3 + 1), wl = Math.floor(wi); if (wl % 2 === 0) wl--;
        var wu = wl + 2, mi = Math.round((12 * sigma * sigma - 3 * wl * wl - 12 * wl - 9) / (-4 * wl - 4));
        var a = new Float32Array(src), b = new Float32Array(src.length), k, r;
        for (k = 0; k < 3; k++) {
            r = ((k < mi ? wl : wu) - 1) >> 1; if (r < 1) continue;
            boxPass(a, b, w, h, r, false); boxPass(b, a, w, h, r, true);
        }
        return a;
    }
    function dil(m, w, h) {
        var o = new Uint8Array(m.length), x, y, p;
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
            p = y * w + x;
            o[p] = (m[p] || (x > 0 && m[p - 1]) || (x < w - 1 && m[p + 1]) || (y > 0 && m[p - w]) || (y < h - 1 && m[p + w])) ? 1 : 0;
        }
        return o;
    }
    function ero(m, w, h) {
        var o = new Uint8Array(m.length), x, y, p;
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
            p = y * w + x;
            o[p] = (m[p] && x > 0 && m[p - 1] && x < w - 1 && m[p + 1] && y > 0 && m[p - w] && y < h - 1 && m[p + w]) ? 1 : 0;
        }
        return o;
    }
    function rep(f, m, w, h, n) { for (var i = 0; i < n; i++) m = f(m, w, h); return m; }
    /* flood through `pass` pixels starting from the image border; returns the reached pixels */
    function floodBorder(pass, w, h) {
        var N = w * h, seen = new Uint8Array(N), st = new Int32Array(N), sp = 0, x, y, q;
        function push(p) { if (pass[p] && !seen[p]) { seen[p] = 1; st[sp++] = p; } }
        for (x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
        for (y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
        while (sp) {
            q = st[--sp]; x = q % w;
            if (x > 0) push(q - 1); if (x < w - 1) push(q + 1); if (q >= w) push(q - w); if (q < N - w) push(q + w);
        }
        return seen;
    }
    function fillHoles(m, w, h) {
        var inv = new Uint8Array(m.length), i; for (i = 0; i < inv.length; i++) inv[i] = m[i] ? 0 : 1;
        var outside = floodBorder(inv, w, h), o = new Uint8Array(m.length);
        for (i = 0; i < o.length; i++) o[i] = outside[i] ? 0 : 1;
        return o;
    }
    /* connected components (4-neighbour); returns {lab, count, sizes} */
    function components(m, w, h) {
        var N = w * h, lab = new Int32Array(N), st = new Int32Array(N), sizes = [0], cnt = 0, p, sp, q, x, n;
        for (p = 0; p < N; p++) {
            if (!m[p] || lab[p]) continue;
            cnt++; n = 0; sp = 0; st[sp++] = p; lab[p] = cnt;
            while (sp) {
                q = st[--sp]; n++; x = q % w;
                if (x > 0 && m[q - 1] && !lab[q - 1]) { lab[q - 1] = cnt; st[sp++] = q - 1; }
                if (x < w - 1 && m[q + 1] && !lab[q + 1]) { lab[q + 1] = cnt; st[sp++] = q + 1; }
                if (q >= w && m[q - w] && !lab[q - w]) { lab[q - w] = cnt; st[sp++] = q - w; }
                if (q < N - w && m[q + w] && !lab[q + w]) { lab[q + w] = cnt; st[sp++] = q + w; }
            }
            sizes.push(n);
        }
        return { lab: lab, count: cnt, sizes: sizes };
    }
    function largest(m, w, h) {
        var c = components(m, w, h), best = 0, bn = 0, i, o = new Uint8Array(m.length);
        for (i = 1; i <= c.count; i++) if (c.sizes[i] > bn) { bn = c.sizes[i]; best = i; }
        if (!best) return null;
        for (i = 0; i < o.length; i++) o[i] = c.lab[i] === best ? 1 : 0;
        return o;
    }
    /* d: RGBA pixels (w*h*4). Returns a soft alpha (Float32Array w*h) of the product or null if no clean outline was found */
    function cutAlpha(d, w, h, GT) {
        var N = w * h, i, c, ch = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
        for (i = 0; i < N; i++) { var al = d[i * 4 + 3] / 255; for (c = 0; c < 3; c++) ch[c][i] = d[i * 4 + c] * al + 255 * (1 - al); }
        var raw = ch, B = ch.map(function (a) { return gauss(a, w, h, 1.2); });
        /* edge strength of the smoothed picture */
        var G = new Float32Array(N), x, y, p, gx, gy, v;
        for (y = 1; y < h - 1; y++) for (x = 1; x < w - 1; x++) {
            p = y * w + x; v = 0;
            for (c = 0; c < 3; c++) { gx = (B[c][p + 1] - B[c][p - 1]) / 2; gy = (B[c][p + w] - B[c][p - w]) / 2; v = Math.max(v, Math.sqrt(gx * gx + gy * gy)); }
            G[p] = v;
        }
        var band = new Uint8Array(N), bw = Math.max(2, Math.floor(.02 * Math.min(w, h)));
        for (y = 0; y < h; y++) for (x = 0; x < w; x++) if (x < bw || y < bw || x >= w - bw || y >= h - bw) band[y * w + x] = 1;
        function field(known) {
            var k = new Float32Array(N), s1 = Math.max(w, h) / 6, s2 = Math.max(w, h), den1, den2, F = [], t, f1, f2, wg;
            for (i = 0; i < N; i++) k[i] = known[i];
            den1 = gauss(k, w, h, s1); den2 = gauss(k, w, h, s2);
            for (c = 0; c < 3; c++) {
                t = new Float32Array(N); for (i = 0; i < N; i++) t[i] = B[c][i] * k[i];
                f1 = gauss(t, w, h, s1); f2 = gauss(t, w, h, s2);
                var o = new Float32Array(N);
                for (i = 0; i < N; i++) { wg = Math.min(1, den1[i] / .02); o[i] = (f1[i] / Math.max(den1[i], 1e-4)) * wg + (f2[i] / Math.max(den2[i], 1e-6)) * (1 - wg); }
                F.push(o);
            }
            return F;
        }
        var TD = 45, known = new Uint8Array(band), F, bg, pass = new Uint8Array(N), dr, dg, db;
        for (var it = 0; it < 4; it++) {
            F = field(known);
            for (i = 0; i < N; i++) { dr = B[0][i] - F[0][i]; dg = B[1][i] - F[1][i]; db = B[2][i] - F[2][i]; pass[i] = (Math.sqrt(dr * dr + dg * dg + db * db) < TD && G[i] < GT) ? 1 : 0; }
            bg = floodBorder(pass, w, h);
            for (i = 0; i < N; i++) known[i] = (bg[i] || band[i]) ? 1 : 0;
        }
        var fg = new Uint8Array(N); for (i = 0; i < N; i++) fg[i] = bg[i] ? 0 : 1;
        fg = fillHoles(fg, w, h);
        /* opening drops thin attachments (wands, strings, drips) */
        var rad = Math.max(2, Math.floor(.012 * Math.max(w, h)));
        var op = rep(dil, rep(ero, fg, w, h, rad), w, h, rad), m = largest(op, w, h);
        if (!m) return null;
        var dm = rep(dil, m, w, h, rad); for (i = 0; i < N; i++) m[i] = (m[i] || (dm[i] && fg[i])) ? 1 : 0;
        m = fillHoles(rep(ero, rep(dil, fillHoles(m, w, h), w, h, 2), w, h, 2), w, h);
        /* trim the floor shadow under the product: uniformly darker backdrop colour touching the background */
        var ya = h, yb = 0; for (p = 0; p < N; p++) if (m[p]) { var yy = (p / w) | 0; if (yy < ya) ya = yy; if (yy > yb) yb = yy; }
        if (yb <= ya) return null;
        F = field(known);
        var cand = new Uint8Array(N), lowY = Math.floor(ya + .8 * (yb - ya)), r0, r1, r2, rm, mx, mn;
        for (p = 0; p < N; p++) {
            if (!m[p] || ((p / w) | 0) < lowY) continue;
            r0 = B[0][p] / Math.max(F[0][p], 1); r1 = B[1][p] / Math.max(F[1][p], 1); r2 = B[2][p] / Math.max(F[2][p], 1);
            rm = (r0 + r1 + r2) / 3; mx = Math.max(r0, r1, r2); mn = Math.min(r0, r1, r2);
            if (rm < .985 && rm > .45 && mx - mn < .09) cand[p] = 1;
        }
        var notM = new Uint8Array(N); for (i = 0; i < N; i++) notM[i] = m[i] ? 0 : 1;
        var seedZone = dil(notM, w, h), cc = components(cand, w, h), hit = {}, any = false;
        for (p = 0; p < N; p++) if (cand[p] && seedZone[p]) { hit[cc.lab[p]] = 1; any = true; }
        if (any) for (p = 0; p < N; p++) if (cand[p] && hit[cc.lab[p]]) m[p] = 0;
        m = largest(rep(dil, rep(ero, m, w, h, 2), w, h, 2), w, h);
        if (!m) return null;
        m = fillHoles(m, w, h);
        /* sanity: the product must be a sensible part of the picture */
        var area = 0, x0 = w, y0 = h, x1 = 0, y1 = 0;
        for (p = 0; p < N; p++) if (m[p]) { area++; x = p % w; y = (p / w) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        if (area < N * .04 || area > N * .85 || (y1 - y0) < h * .3 || (x1 - x0) < w * .08) return null;
        if (Math.max((y1 - y0) / h, (x1 - x0) / w) < .5) return null;   /* a product photo always shows the product big: a small result means the outline broke */
        if (x0 <= 1 && x1 >= w - 2) return null;   /* touches both sides: backdrop leaked in */
        var a = gauss(new Float32Array(rep(ero, m, w, h, 1)), w, h, .9);
        return { alpha: a, box: [x0, y0, x1, y1] };
    }

    function cut(img, done) {
        var W = img.naturalWidth, H = img.naturalHeight; if (!W || !H) return done(null);
        var so = Math.min(1, OUTSIDE / Math.max(W, H)), ow = Math.round(W * so), oh = Math.round(H * so);
        var sa = Math.min(1, ANALYSE / Math.max(W, H)), aw = Math.round(W * sa), ah = Math.round(H * sa);
        try {
            var ac = document.createElement('canvas'); ac.width = aw; ac.height = ah;
            var ax = ac.getContext('2d', { willReadFrequently: true }); ax.drawImage(img, 0, 0, aw, ah);
            var px = ax.getImageData(0, 0, aw, ah).data, res = null, tries = [3.2, 4.5, 6.5];
            for (var t = 0; t < tries.length && !res; t++) res = cutAlpha(px, aw, ah, tries[t]);
            if (!res) return done(null);
            var full = document.createElement('canvas'); full.width = ow; full.height = oh;
            var fx = full.getContext('2d'); fx.drawImage(img, 0, 0, ow, oh);
            var mc = document.createElement('canvas'); mc.width = aw; mc.height = ah;
            var mx = mc.getContext('2d'), mi = mx.createImageData(aw, ah), i;
            for (i = 0; i < aw * ah; i++) mi.data[i * 4 + 3] = Math.max(0, Math.min(255, Math.round(res.alpha[i] * 255)));
            mx.putImageData(mi, 0, 0);
            fx.globalCompositeOperation = 'destination-in'; fx.imageSmoothingEnabled = true; fx.imageSmoothingQuality = 'high';
            fx.drawImage(mc, 0, 0, ow, oh);
            /* tight crop around the product (equal margin on every side), ground shadow baked in under it so the product sits dead centre */
            var kx = ow / aw, ky = oh / ah, b = res.box;
            var x0 = Math.max(0, Math.floor((b[0] - 1) * kx)), y0 = Math.max(0, Math.floor((b[1] - 1) * ky));
            var x1 = Math.min(ow, Math.ceil((b[2] + 2) * kx)), y1 = Math.min(oh, Math.ceil((b[3] + 2) * ky));
            var bw = x1 - x0, bh = y1 - y0, sp = Math.round(bh * .045);
            var out = document.createElement('canvas'); out.width = bw; out.height = bh + 2 * sp;
            var ox = out.getContext('2d'), rx = bw * .36, ry = sp * .75;
            ox.save(); ox.translate(bw / 2, sp + bh - sp * .2); ox.scale(1, ry / rx);
            var gr = ox.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, 'rgba(0,0,0,.26)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
            ox.fillStyle = gr; ox.fillRect(-rx, -rx, rx * 2, rx * 2); ox.restore();
            ox.drawImage(full, x0, y0, bw, bh, 0, sp, bw, bh);
            done(out.toDataURL('image/png'));
        } catch (e) { done(null); }
    }
    var imgs = Array.prototype.slice.call(document.querySelectorAll('.nwb-art img')), k = 0;
    function next() {
        if (k >= imgs.length) return;
        var img = imgs[k++], src = img.getAttribute('src');
        if (!src) return setTimeout(next, 0);
        /* banners that ship their own finished cut-out picture (already transparent and centred) are used as they are */
        if (src.indexOf('data:image/') === 0 || /^[0-9a-f]{12}\.(png|webp|jpg|gif)$/.test(src)) { img.classList.add('nwb-cut'); img.parentNode.classList.add('has-cut'); return setTimeout(next, 0); }
        var t = new Image();
        function fin() { setTimeout(next, 30); }
        t.onload = function () {
            cut(t, function (url) {
                if (!url) { img.classList.add('nwb-flat'); return fin(); }
                img.onload = function () { img.classList.add('nwb-cut'); img.parentNode.classList.add('has-cut'); img.style.visibility = ''; img.onload = null; };
                img.src = url; fin();
            });
        };
        t.onerror = function () { fin(); };
        t.src = src;
    }
    next();
})();
