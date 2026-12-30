
(function () {
    var rail = document.getElementById('nwTok'); if (!rail) return;
    /* TikTok videos: the video is only loaded from TikTok when someone taps Watch, so the page stays light.
       To change one, edit its line: id is the number at the end of the TikTok link, user is the creator's handle. */
    var VIDEOS = [
        { id: '7515888894408166687', user: 'laneige_us', brand: 'Laneige', product: 'Lip Sleeping Mask', text: 'Seven nights with the Lip Sleeping Mask, shared by Laneige.', a: '#fde4ea', b: '#f5b5c5', ink: '#4a1522', alts: [] },
        { id: '7568509503788895509', user: 'teri_row', brand: 'L\'Oreal Elvive', product: 'Hydra Hyaluronic 72H Shampoo', text: 'Why the Hydra Hyaluronic range is her go to for hydrated hair.', a: '#efe9fa', b: '#cfbfee', ink: '#2e2150', alts: [] },
        { id: '7064717446422416687', user: 'barsoapguy', brand: 'Cetaphil', product: 'RestoraDerm Skin Restoring Body Wash', text: 'A review of Cetaphil Ultra Gentle Body Wash. We stock the RestoraDerm wash from the same brand.', a: '#fdeee2', b: '#f2c4a2', ink: '#4a2a14', alts: [] },
        { id: '7283480465103768865', user: 'vitabiotics', brand: 'Vitabiotics', product: 'Wellman Original', text: 'Vitabiotics on its Wellman range for men, shown here with Wellman Max.', a: '#fdf5d4', b: '#f2dc85', ink: '#43360a', alts: [] },
        { id: '7465507063943286046', user: 'juliannahoffman4', brand: 'Rhode', product: 'Peptide Lip Treatment', text: 'A brutally honest review of the Rhode peptide lip treatment.', a: '#fff1e8', b: '#f7c3ad', ink: '#3a1a12', alts: [] },
        { id: '7519449020524236039', user: 'cosrx_official', brand: 'COSRX', product: 'Advanced Snail 96 Mucin Power Essence', text: 'COSRX asks people in Myeongdong about the Snail Mucin Essence.', a: '#e3eefa', b: '#b7d2ee', ink: '#14304d', alts: [] },
        { id: '7549833314887093535', user: 'maitchii', brand: 'SKIN1004', product: 'Madagascar Centella Ampoule', text: 'Oily skin, bought it herself and then bought it again: an honest review.', a: '#e6f4e6', b: '#b4dcb8', ink: '#16351d', alts: [{ id: '7639180333707054350', user: 'kpharmacist_ajeossi', text: 'A Korean pharmacist on the Centella Ampoule. Not an ad.' }] },
        { id: '7452623195363904786', user: 'beautyofjoseon_official', brand: 'Beauty of Joseon', product: 'Relief Sun Aqua-Fresh: Rice + B5 SPF 50+', text: 'Beauty of Joseon on using Relief Sun Aqua Fresh in every season.', a: '#fbe9cf', b: '#f1c79f', ink: '#3a2412', alts: [] },
        { id: '7438993121112788270', user: 'ashleysmixon', brand: 'Anua', product: 'Heartleaf 77 Soothing Toner', text: 'Her own thoughts on the Heartleaf toner. Not sponsored.', a: '#e6f4e6', b: '#b4dcb8', ink: '#16351d', alts: [] },
        { id: '7488265291881794846', user: 'torriden.officialshop', brand: 'Torriden', product: 'Dive In Serum', text: 'Torriden shows the Dive In Serum and its refill.', a: '#e3eefa', b: '#b7d2ee', ink: '#14304d', alts: [] },
        { id: '7398109033418231046', user: 'jhenes_', brand: 'Medicube', product: 'Zero Pore Pad 2.0', text: 'An honest review of the Zero Pore Pad 2.0.', a: '#fde7f1', b: '#efb7d4', ink: '#4a1030', alts: [] },
        { id: '7312622050244300075', user: 'skin1004_official', brand: 'SKIN1004', product: 'Madagascar Centella Light Cleansing Oil', text: 'SKIN1004 shows how to clean pores with the Light Cleansing Oil.', a: '#e6f4e6', b: '#b4dcb8', ink: '#16351d', alts: [] },
        { id: '7197551867784727854', user: 'atulyabhakti', brand: 'Round Lab', product: 'Birch Juice Moisturizing Sunscreen', text: 'Why this is the best sunscreen she has used so far.', a: '#efe9fa', b: '#cfbfee', ink: '#2e2150', alts: [{ id: '7382748667318488362', user: 'freestyletri', text: 'The Birch Juice Sunscreen put through a sweat test.' }] },
        { id: '7413697191266487594', user: 'roundlab.us', brand: 'Round Lab', product: '1025 Dokdo Toner', text: 'Round Lab on its Dokdo cleanser, toner and Birch Juice Sunscreen.', a: '#e3eefa', b: '#b7d2ee', ink: '#14304d', alts: [] },
        { id: '7405246089315683630', user: 'glowbyramon', brand: 'Beauty of Joseon', product: 'Relief Sun Aqua-Fresh: Rice + B5 SPF 50+', text: 'Aqua Fresh next to the original Relief Sun: which one suits you?', a: '#fbe9cf', b: '#f1c79f', ink: '#3a2412', alts: [] }
    ];
    /* the owner's own list from the Admin dashboard (TikToks) is used instead, in the order they chose */
    window.NW_TIKTOKS = VIDEOS.map(function (v) { return { id: v.id, user: v.user, brand: v.brand, product: v.product, text: v.text }; });
    var OWNED = (window.NEWRIA_SHOP || {}).tiktoks, INKS = [['#fde4ea', '#f5b5c5', '#4a1522'], ['#e3eefa', '#b7d2ee', '#14304d'], ['#fbe9cf', '#f1c79f', '#3a2412'], ['#e6f4e6', '#b4dcb8', '#16351d'], ['#efe9fa', '#cfbfee', '#2e2150']];
    if (OWNED) {
        var KNOWN = {}; VIDEOS.forEach(function (v) { KNOWN[v.id] = v; });
        VIDEOS = OWNED.map(function (o, n) { var k = KNOWN[o.id] || {}, c = INKS[n % INKS.length]; return { id: o.id, user: o.user, brand: o.brand, product: o.product, text: o.text, cover: o.cover || '', a: k.a || c[0], b: k.b || c[1], ink: k.ink || c[2], alts: k.alts || [] }; });
        if (!VIDEOS.length) { var none = rail.closest('#nwTokSec'); if (none) none.style.display = 'none'; }
    }
    function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function findIdx(v) { try { var i = searchProducts.findIndex(function (e) { return e.name === v.product && e.brand === v.brand; }); return i >= 0 ? i : searchProducts.findIndex(function (e) { return e.name === v.product; }); } catch (_) { return -1; } }
    function photo(v) { var i = findIdx(v); if (i < 0) return ''; var p = searchProducts[i].card.querySelector('.product-photo'); return p ? p.getAttribute('src') : ''; }
    /* Covers: each review's own TikTok cover is looked for first in images/tiktok/<video id>.jpg (also .webp, .png), because browsers
       are not allowed to fetch covers from TikTok directly. If there is no saved file, TikTok is asked for the cover instead.
       Each product lists its best review first, then back-ups; a back-up is used only if TikTok itself says the first video is gone.
       A card is never hidden. */
    function localCover(id, ok, no) {
        var ext = ['jpg', 'webp', 'png', 'jpeg'], i = 0;
        (function t() {
            if (i >= ext.length) return no();
            var im = new Image(), u = 'images/tiktok/' + id + '.' + ext[i++];
            im.onload = function () { ok(u); }; im.onerror = t; im.src = u;
        })();
    }
    function probe(v) {
        var page = 'https://www.tiktok.com/@' + v.user + '/video/' + v.id;
        function ask(url, trust) {
            var f; try { f = fetch(url + encodeURIComponent(page)); } catch (_) { return Promise.resolve({ s: 'unknown', t: '' }); }
            return f.then(function (r) {
                return r.json().catch(function () { return null; }).then(function (j) {
                    var t = j && j.thumbnail_url ? String(j.thumbnail_url).replace(/^http:/, 'https:') : '';
                    if (t) return { s: 'ok', t: t };
                    if (trust && (r.status === 400 || r.status === 404)) return { s: 'dead', t: '' };
                    return { s: 'unknown', t: '' };
                });
            }).catch(function () { return { s: 'unknown', t: '' }; });
        }
        return ask('https://www.tiktok.com/oembed?url=', true).then(function (r) {
            return r.s === 'unknown' ? ask('https://noembed.com/embed?url=', false) : r;
        });
    }
    function resolveVideo(v, ui) {
        var list = [{ id: v.id, user: v.user, text: v.text }].concat(v.alts || []), k = 0;
        if (v.cover) return ui.cover(v.cover);   /* the thumbnail the owner added in the Admin dashboard */
        localCover(v.id, ui.cover, function () {
            (function next() {
                if (k >= list.length) return;
                var c = list[k++];
                probe(c).then(function (r) {
                    if (r.s === 'dead' && k < list.length) return next();
                    v.id = c.id; v.user = c.user; v.text = c.text; ui.sync();
                    if (r.t) ui.cover(r.t);
                });
            })();
        });
    }
    var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.500z"/></svg>';

    var modal = null, frame = null, link = null, last = null;
    function build() {
        if (modal) return;
        modal = el('div'); modal.id = 'nwTikModal'; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', 'TikTok video');
        var box = el('div', 'tk-box'), top = el('div', 'tk-top'), x = el('button', 'tk-x', '\u00d7');
        x.type = 'button'; x.setAttribute('aria-label', 'Close video'); x.onclick = close;
        link = el('a', '', 'Open on TikTok'); link.target = '_blank'; link.rel = 'noopener noreferrer';
        top.append(link, x);
        frame = document.createElement('iframe'); frame.title = 'TikTok video'; frame.allow = 'autoplay; fullscreen; encrypted-media'; frame.setAttribute('allowfullscreen', ''); frame.referrerPolicy = 'strict-origin-when-cross-origin';
        box.append(top, frame); modal.append(box); document.body.appendChild(modal);
        modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
        document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && modal.classList.contains('open')) close(); });
    }
    function open(v, from) {
        build(); last = from;
        frame.src = 'https://www.tiktok.com/embed/v2/' + v.id;
        link.href = 'https://www.tiktok.com/@' + v.user + '/video/' + v.id;
        modal.classList.add('open'); document.documentElement.style.overflow = 'hidden';
    }
    function close() {
        if (!modal) return;
        modal.classList.remove('open'); frame.removeAttribute('src'); frame.src = 'about:blank'; document.documentElement.style.overflow = '';
        if (last && last.focus) try { last.focus(); } catch (e) {}
    }

    /* Light start: the TikTok covers are only looked up when the reviews are close to the screen, not while the page is opening */
    /* reviews that have a thumbnail come first, the rest follow, each group in its original order */
    var sortT = 0;
    function coversFirst() {
        if (OWNED) return;
        clearTimeout(sortT);
        sortT = setTimeout(function () {
            if (rail.scrollLeft > 20) return;   /* never move cards while someone is swiping through them */
            var cards = Array.prototype.slice.call(rail.children), want = cards.slice().sort(function (a, b) {
                return (!!b.querySelector('.has-cover') - !!a.querySelector('.has-cover')) || (a.dataset.n - b.dataset.n);
            });
            if (want.some(function (c, i) { return c !== cards[i]; })) { want.forEach(function (c) { rail.appendChild(c); }); rail.scrollLeft = 0; }
        }, 150);
    }
    var queue = [], woke = false;
    function wake() { if (woke) return; woke = true; queue.forEach(function (q, k) { setTimeout(function () { resolveVideo(q[0], q[1]); }, k * 120); }); queue = []; }
    function later(v, ui) { if (woke) resolveVideo(v, ui); else queue.push([v, ui]); }
    VIDEOS.forEach(function (v) {
        var card = el('article', 'tk-card'); card.style.setProperty('--a', v.a); card.style.setProperty('--b', v.b); card.style.setProperty('--ink', v.ink);
        var poster = el('button', 'tk-poster'); poster.type = 'button'; poster.setAttribute('aria-label', 'Watch TikTok video: ' + v.product);
        var src = photo(v);
        poster.innerHTML = '<span class="tk-handle"></span><span class="tk-fb">Tap to watch this review</span><span class="tk-play">' + PLAY + '</span>';
        poster.querySelector('.tk-handle').textContent = '@' + v.user;
                poster.onclick = function () { open(v, poster); };
        var body = el('div', 'tk-body'), who = el('div', 'tk-who'), th = el('button', 'tk-thumb'), txt = el('div'), btns = el('div', 'tk-btns');
        th.type = 'button'; th.setAttribute('aria-label', 'View product: ' + v.product);
        if (src) { var ti = document.createElement('img'); ti.alt = ''; ti.src = src; ti.onerror = function () { ti.style.visibility = 'hidden'; }; th.appendChild(ti); }
        th.onclick = function () { var i = findIdx(v); if (i >= 0) openProductResult(i); };
        txt.append(el('small', '', v.brand), el('h3', '', v.product)); who.append(th, txt);
        var w = el('button', 'tk-b dark', 'Watch'); w.type = 'button'; w.onclick = function () { open(v, w); };
        var sh = el('button', 'tk-b', 'View product'); sh.type = 'button';
        sh.onclick = function () { var i = findIdx(v); if (i >= 0) openProductResult(i); };
        btns.append(w, sh);
        var pt = el('p', '', v.text);
        body.append(who, pt, btns);
        card.append(poster, body); card.dataset.n = rail.children.length; rail.appendChild(card);
        later(v, {
            card: card,
            sync: function () { poster.querySelector('.tk-handle').textContent = '@' + v.user; pt.textContent = v.text; },
            cover: function (u) {
                var im = new Image(); im.className = 'tk-cover'; im.alt = 'TikTok review thumbnail: ' + v.product; im.decoding = 'async'; im.referrerPolicy = 'no-referrer';
                var retried = /^(images\/|api\/)/.test(u);
                im.onload = function () { poster.insertBefore(im, poster.firstChild); poster.classList.add('has-cover'); coversFirst(); };
                im.onerror = function () {
                    if (retried) return; retried = true;
                    im.src = 'https://images.weserv.nl/?url=' + encodeURIComponent(String(u).replace(/^https?:\/\//, '')) + '&output=jpg&w=640';
                };
                im.src = u;
            }
        });
    });
    if ('IntersectionObserver' in window) {
        var tio = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { tio.disconnect(); wake(); } }, { rootMargin: '900px 0px' });
        tio.observe(rail);
    } else wake();
})();
