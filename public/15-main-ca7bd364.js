
/* Product photos: once a jpg has loaded, its box takes that file's exact width-to-height shape, so nothing is ever cropped or letterboxed */
(function () {
    function fit(im) {
        var w = im.naturalWidth, h = im.naturalHeight;
        if (!w || !h) return;
        var r = w / h, cur = parseFloat(im.style.getPropertyValue('--r'));
        if (!(Math.abs(cur - r) < 0.002)) im.style.setProperty('--r', r.toFixed(4));
    }
    document.addEventListener('load', function (e) {
        var t = e.target;
        if (t && t.tagName === 'IMG' && t.classList.contains('product-photo')) fit(t);
    }, true);
    function scan() {
        var l = document.querySelectorAll('img.product-photo');
        for (var i = 0; i < l.length; i++) if (l[i].complete) fit(l[i]);
    }
    if (!window.__nwParsed) document.addEventListener('DOMContentLoaded', scan); else scan();
})();
