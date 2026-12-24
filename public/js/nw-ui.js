/* Product, type and brand counts on every category tile. */
(function () {
    function ids(pid) {
        var set = new Set(), pg = document.getElementById(pid);
        if (pg) [].forEach.call(pg.querySelectorAll('.product-display-card'), function (c) { set.add(c.dataset.id); });
        ((window.NW_IDS || {})[pid] || []).concat((window.NW_MORE || {})[pid] || []).forEach(function (i) { set.add(i); });
        return set.size;
    }
    function run() {
        [].forEach.call(document.querySelectorAll('main.page .filter-card'), function (card) {
            var m = /showPage\('([^']+)'\)/.exec(card.getAttribute('onclick') || ''); if (!m) return;
            var pg = document.getElementById(m[1]); if (!pg) return;
            var subs = pg.querySelectorAll('.filter-card').length, n, word;
            if (subs) { n = subs; word = /skin-type$/.test(m[1]) ? 'skin type' : /lip-type$/.test(m[1]) ? 'lip type' : /-brand$/.test(m[1]) ? 'brand' : 'product type'; }
            else { n = ids(m[1]); word = 'product'; }
            var tag = card.querySelector('.fc-count');
            if (!tag) { tag = document.createElement('span'); tag.className = 'fc-count'; card.appendChild(tag); }
            tag.textContent = m[1] === 'products-skincare-allproducts' && n >= 1000 ? '1000+ products' : n + ' ' + word + (n === 1 ? '' : 's');
        });
    }
    run();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
})();
