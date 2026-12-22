
/* Recommended products (swipe rail) */
(function () {
    var box = document.getElementById('nwReco'); if (!box || typeof searchProducts === 'undefined') return;
    var PICKS = ['Glow Serum: Propolis + Niacinamide', 'Advanced Snail 96 Mucin Power Essence', 'Peach 77% Niacin Essence Toner', 'Zero Pore Pad 2.0', 'Water Sleeping Mask',
                 '3 Ceramide Panthenol Moisture Barrier Cream', 'Madagascar Centella Ampoule', 'Dewyful Water Tint', 'Ink Mood Glowy Tint', 'Lip Glowy Balm', 'Retro Matte Lipstick Ruby Woo'];
    PICKS.forEach(function (n) {
        var idx = searchProducts.findIndex(function (e) { return e.name === n; }); if (idx < 0) return;
        var e = searchProducts[idx], ph = e.card.querySelector('.product-photo'), price = Number(e.card.dataset.price) || 0;
        var c = document.createElement('button'); c.type = 'button'; c.className = 'nw-card';
        var im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; if (ph) im.src = ph.getAttribute('src'); im.onerror = function () { im.style.visibility = 'hidden'; };
        var b = document.createElement('small'); b.textContent = e.brand;
        var t = document.createElement('span'); t.textContent = e.name;
        var p = document.createElement('b'); p.textContent = 'Rs ' + price.toLocaleString();
        c.append(im, b, t, p); c.onclick = function () { openProductResult(idx); }; box.append(c);
    });
    if (!box.children.length) { var sec = box.closest('.nw-sec'); if (sec) sec.hidden = true; }
})();
