
(function () {
    var box = document.querySelector('.search-container'), input = document.getElementById('searchInput');
    if (!box || !input || typeof searchProducts === 'undefined') return;
    var pick = 'all', wide = window.matchMedia('(min-width: 900px)');
    var makeupIds = new Set();
    document.querySelectorAll('.page[id*="makeup"] .product-display-card[data-id]').forEach(function (c) { makeupIds.add(c.dataset.id); });
    function active() { return pick !== 'all' && wide.matches && document.body.classList.contains('on-home'); }
    function fits(e) { return makeupIds.has(e.card.dataset.id) === (pick === 'makeup'); }
    var run = window.runSearch, openBrand = window.openBrandResults;
    window.runSearch = function (q) {
        var r = run(q); if (!active()) return r;
        r.products = r.products.filter(fits);
        r.brands = r.brands.map(function (b) { return Object.assign({}, b, { products: b.products.filter(fits) }); }).filter(function (b) { return b.products.length; });
        if (r.exactProduct && !fits(r.exactProduct)) r.exactProduct = undefined;
        if (r.exactBrand) r.exactBrand = r.brands.find(function (b) { return b.key === r.exactBrand.key; });
        return r;
    };
    window.openBrandResults = function (key) {
        var b = searchBrands.get(key); if (!b || !active()) return openBrand(key);
        var list = b.products.filter(fits);
        showSearchPage(b.name, list.length + (list.length === 1 ? ' product' : ' products'), list, null);
    };
    var wrap = document.createElement('div'), btn = document.createElement('button'), menu = document.createElement('ul');
    wrap.className = 'nw-cat'; btn.type = 'button'; btn.textContent = 'All'; menu.hidden = true;
    btn.setAttribute('aria-label', 'Search category'); btn.setAttribute('aria-expanded', 'false');
    function shut() { menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); }
    [['all', 'All'], ['skin', 'Skincare'], ['makeup', 'Makeup']].forEach(function (o) {
        var li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button'; b.textContent = o[1]; b.setAttribute('aria-pressed', o[0] === 'all');
        b.onclick = function (e) {
            e.stopPropagation(); pick = o[0]; btn.textContent = o[1];
            menu.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
            shut(); input.focus(); handleSearch(input.value);
        };
        li.append(b); menu.append(li);
    });
    btn.onclick = function () { menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', !menu.hidden); document.getElementById('searchResults').classList.remove('show'); };
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) shut(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') shut(); });
    wrap.append(btn, menu); box.prepend(wrap);
})();
