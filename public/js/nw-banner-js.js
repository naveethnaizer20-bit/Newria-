
/* =====================================================================
   HOME BANNER: edit the list below to change or replace the 3 banners.
   Each banner:
     product : exact product name (as on the site). "Shop now" opens that product.
     brand   : (optional) brand, only needed if two products share a name
     page    : (optional) a page id such as 'skincare-category' or 'lipcare-category',
               used when there is no product
     tag, title, text, button : the words on the banner
     a, b    : background gradient colours (from, to)   ink : text colour   accent : tag colour
     image   : (optional) your own product picture URL. Leave '' to use the product's own photo.
     poster  : (optional) a finished banner picture URL (for example made in Canva).
               When set, it replaces the designed banner and only the Shop now button is added.
   ===================================================================== */
(function () {
    var BANNERS = [
        { product: 'Peptide Glazing Fluid Dewy Gel Serum', brand: 'Rhode', cls: 'nwb-rhode', hot: 'Hottest right now', label: 'Rhode', tag: 'Skincare', title: 'Glazed skin, trending.',
          text: 'The viral Rhode peptide glazing fluid everyone is talking about. Glass skin glow in a drop.', button: 'Shop now',
          a: '#fff1e8', b: '#f7c3ad', ink: '#3a1a12', accent: '#e0552b', image: 'media/0a5b7ddf7f.webp', poster: '' },
        { product: 'Glow Serum: Propolis + Niacinamide', label: 'Beauty of Joseon', tag: 'Skincare', title: 'Glow, bottled.',
          text: 'A calm, dewy finish serum with propolis and niacinamide.', button: 'Shop now',
          a: '#fbe9cf', b: '#f1c79f', ink: '#3a2412', accent: '#b4561f', image: 'media/bb016cf337.webp', poster: '' },
        { product: 'Water Sleeping Mask', label: 'Laneige', tag: 'Skincare', title: 'Drink up, skin.',
          text: 'An overnight mask that wakes you up to soft, hydrated skin.', button: 'Shop now',
          a: '#e3eefa', b: '#b7d2ee', ink: '#14304d', accent: '#2f6aa8', image: 'media/banner-laneige-water-sleeping-mask.webp', poster: '' },
        { product: 'PDRN Pink Peptide Serum', label: 'Medicube', tag: 'Skincare', title: 'Pink glow, plumped.',
          text: 'A bouncy PDRN and peptide serum for smooth, rosy, well rested skin.', button: 'Shop now',
          a: '#fde7f1', b: '#efb7d4', ink: '#4a1030', accent: '#d2307f', image: 'media/f09243e82b.webp', poster: '' },
        { product: 'Heartleaf 77 Soothing Toner', label: 'Anua', tag: 'Skincare', title: 'Calm in a bottle.',
          text: 'The soothing heartleaf toner that cools redness and preps skin for everything after.', button: 'Shop now',
          a: '#e6f4e6', b: '#b4dcb8', ink: '#16351d', accent: '#2f8a45', image: 'media/f50954cf0e.webp', poster: '' },
        { product: 'Lip Sleeping Mask', brand: 'Laneige', label: 'Laneige', tag: 'Lipcare', title: 'Soft lips by morning.',
          text: 'An overnight lip mask that leaves lips smooth and comfortable.', button: 'Shop now',
          a: '#fde4ea', b: '#f5b5c5', ink: '#4a1522', accent: '#d6405c', image: 'media/banner-laneige-lip-sleeping-mask.webp', poster: '' }
    ];
    var AUTOPLAY_MS = 6000;

    var root = document.getElementById('nwBanner'), track = root && root.querySelector('.nwb-track');
    if (!root || !track) return;

    function findIdx(c) {
        try { return searchProducts.findIndex(function (e) { return e.name === c.product && (!c.brand || e.brand === c.brand); }); } catch (_) { return -1; }
    }
    function shop(c) {
        if (c.link === 'none') return;
        if (c.link === 'brand') { openBrand(c.brand); return; }
        var i = findIdx(c);
        if (i >= 0) { openProductResult(i); return; }
        if (c.page) showPage(c.page);
    }
    /* a brand opens its own brand page (Skincare, Lipcare, Haircare, Body care or Supplements brands), else all its products */
    function openBrand(name) {
        var sq = function (t) { return String(t || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9]/g, ''); }, want = sq(name), hit = null;
        ['skincare-brand', 'lipcare-brand', 'haircare-brand', 'bodycare-brand', 'supp-brand'].some(function (id) {
            var list = document.getElementById(id); if (!list) return false;
            return [].some.call(list.querySelectorAll('.filter-card'), function (t) {
                var h = t.querySelector('h4'), m = /showPage\('([^']+)'\)/.exec(t.getAttribute('onclick') || '');
                if (h && m && sq(h.textContent) === want && document.getElementById(m[1])) { hit = m[1]; return true; }
                return false;
            });
        });
        if (hit) { showPage(hit); return; }
        try { var b = [].concat(Array.from(searchBrands.values())).find(function (x) { return sq(x.name) === want; }); if (b) openBrandResults(b.key); } catch (e) {}
    }
    function photo(c) {
        if (c.image) return c.image;
        var i = findIdx(c); if (i < 0) return '';
        var p = searchProducts[i].card.querySelector('.product-photo');
        return p ? p.getAttribute('src') : '';
    }
    function esc(s) { var d = document.createElement('div'); d.textContent = s == null ? '' : s; return d.innerHTML; }

    var slides = [], dotsBox = root.querySelector('.nwb-dots');
    /* photos uploaded in the admin account replace the built-in banners */
    var mine = (window.nwBannerData || []).filter(function (b) { return b && b.img && ((b.link || 'product') !== 'product' || findIdx({ product: b.name, brand: b.brand }) >= 0); });
    if (mine.length) BANNERS = mine.map(function (b) {
        var c = { product: b.name || b.brand || 'Newria', brand: b.brand || '', photo: b.img, phone: b.imgPhone || '', link: b.link || 'product', fit: b.fit || null, video: b.video || '', videoPhone: b.videoPhone || '' };
        /* the phone banner opens its own choice (falls back to the laptop one if its product is gone) */
        var p = b.phone || {};
        c.alt = { product: p.name || p.brand || 'Newria', brand: p.brand || '', link: p.link || c.link };
        if (c.alt.link === 'product' && findIdx(c.alt) < 0) c.alt = { product: c.product, brand: c.brand, link: c.link };
        return c;
    });
    var phoneNow = matchMedia('(max-width: 599px)');
    function chosen(c) { return c.alt && phoneNow.matches ? c.alt : c; }
    BANNERS.forEach(function (c, n) {
        var s = document.createElement('div'); s.className = 'nwb-slide'; if (c.cls) s.classList.add(c.cls);
        s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'slide'); s.setAttribute('aria-label', c.product + ', ' + (n + 1) + ' of ' + BANNERS.length);
        var btn = '';   /* no "Shop now" button: the whole banner opens its product or brand */
        if (c.photo) {
            s.classList.add('photo');
            var u = esc(c.photo).replace(/"/g, '%22'), up = c.phone ? esc(c.phone).replace(/"/g, '%22') : '';
            /* a phone photo, when there is one, is used on phones; the laptop photo everywhere else */
            var pic = function (cls, alt) { return '<picture>' + (up ? '<source media="(max-width: 599px)" srcset="' + up + '">' : '') + '<img class="' + cls + '" alt="' + alt + '" src="' + u + '"></picture>'; };
            s.innerHTML = pic('nwb-back', '') + pic('nwb-full', c.link === 'none' ? 'Newria' : esc(c.brand + ' ' + (c.link === 'brand' ? '' : c.product)).replace(/"/g, '').trim());
            if (up) s.classList.add('has-phone');
            if (c.video || c.videoPhone) s._vid = c;
            /* how far the photo is zoomed in and where it is centred, set in the admin account */
            if (c.fit) [['lz', 1], ['lx', 50], ['ly', 50], ['pz', 1], ['px', 50], ['py', 50]].forEach(function (k) {
                var v = c.fit[k[0]] == null ? k[1] : c.fit[k[0]]; s.style.setProperty('--nwb-' + k[0], k[0].charAt(1) === 'z' ? String(v) : v + '%');
            });
        } else if (c.poster) {
            s.classList.add('poster'); s.style.backgroundImage = 'url("' + String(c.poster).replace(/"/g, '%22') + '")'; s.innerHTML = btn;
        } else {
            s.style.setProperty('--a', c.a); s.style.setProperty('--b', c.b); s.style.setProperty('--ink', c.ink); s.style.setProperty('--ac', c.accent);
            var src = photo(c);
            s.innerHTML = '<span class="nwb-ring r1" aria-hidden="true"></span><span class="nwb-ring r2" aria-hidden="true"></span>' +
                '<span class="nwb-pill"><i></i>' + esc(c.tag) + '</span>' +
                (c.hot ? '<span class="nwb-hot">' + esc(c.hot) + '</span>' : '') +
                '<div class="nwb-art" aria-hidden="true">' + (src ? '<img alt="" src="' + esc(src) + '">' : '') + '</div>' +
                '<div class="nwb-copy">' + (c.label ? '<small class="nwb-brand">' + esc(c.label) + '</small>' : '') + '<h2>' + esc(c.title) + '</h2><p>' + esc(c.text) + '</p></div>' + btn;
            var im = s.querySelector('img'); if (im) im.onerror = function () { im.style.visibility = 'hidden'; };
        }
        /* a laptop banner and a phone banner can each open something different */
        var label = function () {
            var k = chosen(c);
            if (k.link === 'none') { s.classList.remove('nwb-link'); s.removeAttribute('tabindex'); s.setAttribute('aria-label', 'Banner ' + (n + 1) + ' of ' + BANNERS.length); return; }
            s.classList.add('nwb-link'); s.tabIndex = 0;
            s.setAttribute('aria-label', (k.link === 'brand' ? 'Shop ' + k.brand : 'Shop ' + (k.brand ? k.brand + ' ' : '') + k.product) + ', banner ' + (n + 1) + ' of ' + BANNERS.length);
        };
        if (c.link !== 'none' || (c.alt && c.alt.link !== 'none')) {
            label();
            if (c.alt) { if (phoneNow.addEventListener) phoneNow.addEventListener('change', label); else if (phoneNow.addListener) phoneNow.addListener(label); }
            s.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.nwb-arrow, .nwb-dot')) return; shop(chosen(c)); });
            s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); shop(chosen(c)); } });
        }
        track.appendChild(s); slides.push(s);
        var d = document.createElement('button'); d.type = 'button'; d.className = 'nwb-dot'; d.setAttribute('aria-label', 'Show banner ' + (n + 1));
        d.addEventListener('click', function () { show(n, true); }); dotsBox.appendChild(d);
    });
    if (!slides.length) { root.hidden = true; return; }

    var paused = false, cur = 0, timer = null, dots = dotsBox.children;
    function show(n, user) {
        cur = (n + slides.length) % slides.length;
        slides.forEach(function (s, i) {
            var on = i === cur; s.classList.toggle('on', on); s.setAttribute('aria-hidden', on ? 'false' : 'true');
            if ('inert' in s) s.inert = !on;
            dots[i].classList.toggle('on', on); if (on) dots[i].setAttribute('aria-current', 'true'); else dots[i].removeAttribute('aria-current');
        });
        if (user) restart();
        play();
    }
    /* Banner videos: silent, played only while their banner is on the screen. The photo shows first and stays if the video cannot play
       (low power mode, data saver, reduced motion or a slow connection), so the banner is never empty and the page opens just as fast. */
    var ready = document.readyState === 'complete';
    function calm() { var n = navigator.connection; return (n && n.saveData) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }
    function play() {
        slides.forEach(function (s, i) {
            if (!s._vid) return;
            var v = s.querySelector('.nwb-vid'), live = ready && i === cur && !document.hidden && root.offsetParent && root.__seen !== false && !calm();
            if (!live) { if (v) { v.pause(); if (i !== cur) { v.classList.remove('go'); s._wait = 0; } } return; }
            var src = phoneNow.matches ? (s._vid.videoPhone || (s._vid.phone ? '' : s._vid.video)) : s._vid.video;   /* a phone photo without a phone video stays a photo on phones */
            if (!src) { if (v) v.remove(); return; }
            if (!v || v.dataset.src !== src) {
                if (v) v.remove();
                v = document.createElement('video'); v.className = 'nwb-vid'; v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1; v.disablePictureInPicture = true;
                v.preload = 'auto'; v.loop = slides.length < 2; v.dataset.src = src; v.src = src;
                v.addEventListener('playing', function () { v.classList.add('go'); });
                v.addEventListener('ended', function () { s._wait = 0; if (i === cur && !paused && slides.length > 1) show(cur + 1); });
                v.addEventListener('error', function () { s._wait = 0; v.classList.remove('go'); });
                s.append(v);
            }
            if (v.paused) { if (v.ended) v.currentTime = 0; s._wait = Date.now() + 30000; var p = v.play(); if (p && p.catch) p.catch(function () { s._wait = 0; }); }
        });
    }
    if (slides.some(function (s) { return s._vid; })) {
        if (!ready) window.addEventListener('load', function () { setTimeout(function () { ready = true; play(); }, 300); });
        document.addEventListener('visibilitychange', play);
        if (phoneNow.addEventListener) phoneNow.addEventListener('change', play);
        if (window.IntersectionObserver) new IntersectionObserver(function (e) { root.__seen = e[e.length - 1].isIntersecting; play(); }, { threshold: 0.2 }).observe(root);
    }
    /* The banner changes in sync with the category and Learn & Layer product images: each time they swap batches, the banner moves to the next poster */
    function stop() { paused = true; }
    function restart() { paused = false; }
    document.addEventListener('nw-batch-swap', function () {
        if (paused || document.hidden || slides.length < 2) return;
        if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        if (slides[cur]._wait > Date.now()) return;   /* a video plays to its end first (30 seconds at most) */
        show(cur + 1);
    });
    root.querySelector('.nwb-prev').addEventListener('click', function () { show(cur - 1, true); });
    root.querySelector('.nwb-next').addEventListener('click', function () { show(cur + 1, true); });
    if (slides.length < 2) { root.querySelector('.nwb-prev').hidden = root.querySelector('.nwb-next').hidden = true; dotsBox.hidden = true; }
    root.addEventListener('mouseenter', stop); root.addEventListener('mouseleave', restart);
    root.addEventListener('focusin', stop); root.addEventListener('focusout', restart);
    root.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(cur - 1, true); else if (e.key === 'ArrowRight') show(cur + 1, true); });
    var x0 = null, y0 = 0;
    root.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; stop(); }, { passive: true });
    root.addEventListener('touchend', function (e) {
        if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(cur + (dx < 0 ? 1 : -1), true); else restart();
    }, { passive: true });
    show(0); restart();
    /* laptop: the banner runs the full width of the window, right under the category bar */
    function edge() {
        if (!root.offsetParent) return;   /* home page not showing */
        root.style.setProperty('--nwb-x', '0px');
        /* the page can be drawn a little smaller on laptops (zoom), so measure in the banner's own units */
        var r = root.getBoundingClientRect(), k = r.width / (parseFloat(getComputedStyle(root).width) || r.width) || 1;
        var w = document.documentElement.clientWidth / k;
        root.style.setProperty('--nwb-w', w + 'px');
        r = root.getBoundingClientRect();
        root.style.setProperty('--nwb-x', (-r.left / k) + 'px');
    }
    requestAnimationFrame(edge); window.addEventListener('resize', edge); window.addEventListener('load', edge);
    setTimeout(edge, 600);
    var homePg = document.getElementById('home');
    if (homePg && window.MutationObserver) new MutationObserver(function () { if (homePg.classList.contains('active')) requestAnimationFrame(edge); }).observe(homePg, { attributes: true, attributeFilter: ['class'] });
})();
