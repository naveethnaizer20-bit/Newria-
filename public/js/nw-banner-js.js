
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
          a: '#fde4ea', b: '#f5b5c5', ink: '#4a1522', accent: '#d6405c', image: 'media/banner-laneige-lip-sleeping-mask.webp', poster: '' },
        { product: '', page: 'haircare-category', label: 'Haircare', tag: 'Haircare', title: 'Good hair days.',
          text: 'Shampoos, conditioners, treatments, colour and styling.', button: 'Shop now',
          a: '#efe9fa', b: '#cfbfee', ink: '#2e2150', accent: '#7254b0', image: 'media/cat/hair-shampoo.svg', poster: '' },
        { product: '', page: 'bodycare-category', label: 'Body care & more', tag: 'Body care', title: 'Head to toe care.',
          text: 'Body washes, lotions, soaps, baby and oral care.', button: 'Shop now',
          a: '#fdeee2', b: '#f2c4a2', ink: '#4a2a14', accent: '#b8622e', image: 'media/cat/body-lotion.svg', poster: '' },
        { product: '', page: 'supplements-category', label: 'Supplements', tag: 'Supplements', title: 'Care from within.',
          text: 'Glutathione, collagen and vitamins. Follow the label and ask a pharmacist if unsure.', button: 'Shop now',
          a: '#fdf5d4', b: '#f2dc85', ink: '#43360a', accent: '#96750f', image: 'media/cat/supp-gluta.svg', poster: '' }
    ];
    var AUTOPLAY_MS = 6000;

    var root = document.getElementById('nwBanner'), track = root && root.querySelector('.nwb-track');
    if (!root || !track) return;

    function findIdx(c) {
        try { return searchProducts.findIndex(function (e) { return e.name === c.product && (!c.brand || e.brand === c.brand); }); } catch (_) { return -1; }
    }
    function shop(c) {
        var i = findIdx(c);
        if (i >= 0) { openProductResult(i); return; }
        if (c.page) showPage(c.page);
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
    var mine = (window.nwBannerData || []).filter(function (b) { return b && b.img && findIdx({ product: b.name, brand: b.brand }) >= 0; });
    if (mine.length) BANNERS = mine.map(function (b) { return { product: b.name, brand: b.brand, photo: b.img }; });
    BANNERS.forEach(function (c, n) {
        var s = document.createElement('div'); s.className = 'nwb-slide'; if (c.cls) s.classList.add(c.cls);
        s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'slide'); s.setAttribute('aria-label', (n + 1) + ' of ' + BANNERS.length);
        var btn = '<button type="button" class="nwb-btn">' + esc(c.button || 'Shop now') + '</button>';
        if (c.photo) {
            s.classList.add('photo');
            var u = esc(c.photo).replace(/"/g, '%22');
            s.innerHTML = '<img class="nwb-back" alt="" src="' + u + '"><img class="nwb-full" alt="' + esc(c.brand + ' ' + c.product).replace(/"/g, '') + '" src="' + u + '">' + btn;
            s.querySelector('.nwb-full').addEventListener('click', function () { shop(c); });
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
        s.querySelector('.nwb-btn').addEventListener('click', function () { shop(c); });
        track.appendChild(s); slides.push(s);
        var d = document.createElement('button'); d.type = 'button'; d.className = 'nwb-dot'; d.setAttribute('aria-label', 'Show banner ' + (n + 1));
        d.addEventListener('click', function () { show(n, true); }); dotsBox.appendChild(d);
    });
    if (!slides.length) { root.hidden = true; return; }

    var cur = 0, timer = null, dots = dotsBox.children;
    function show(n, user) {
        cur = (n + slides.length) % slides.length;
        slides.forEach(function (s, i) {
            var on = i === cur; s.classList.toggle('on', on); s.setAttribute('aria-hidden', on ? 'false' : 'true');
            if ('inert' in s) s.inert = !on;
            dots[i].classList.toggle('on', on); if (on) dots[i].setAttribute('aria-current', 'true'); else dots[i].removeAttribute('aria-current');
        });
        if (user) restart();
    }
    /* The banner changes in sync with the category and Learn & Layer product images: each time they swap batches, the banner moves to the next poster */
    var paused = false;
    function stop() { paused = true; }
    function restart() { paused = false; }
    document.addEventListener('nw-batch-swap', function () {
        if (paused || document.hidden || slides.length < 2) return;
        if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
})();
