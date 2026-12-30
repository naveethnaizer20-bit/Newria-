/* The moving product pictures in the category boxes. The owner can change them in the Admin dashboard (Category pictures);
   a category that was never changed keeps the pictures written in index.html. window.NWTiles is also used by that Admin screen. */
(function () {
    'use strict';
    var T = window.NWTiles = { boxes: [['skin', 'Skincare', '.db-skin'], ['lip', 'Lipcare', '.db-make'], ['hair', 'Haircare', '.db-haircare'], ['body', 'Body care & more', '.db-bodycare'], ['supp', 'Supplements', '.db-supp'], ['learn', 'Learn & Layer', '.db-learn']], own: {} };
    (((window.NEWRIA_SHOP || {}).site || {}).cats || []).forEach(function (c) { if (c.home) T.boxes.push([c.id, c.name, '.db-' + c.id]); });   /* categories the owner made */
    function read(box) {
        return [].map.call(box.querySelectorAll('.batch'), function (b) {
            return [].map.call(b.querySelectorAll('img'), function (i) { return { src: i.getAttribute('src'), alt: i.alt, cls: i.className.replace(/^cut ?/, '') }; });
        });
    }
    T.make = function (p) {
        var i = document.createElement('img'); i.className = 'cut ' + (p.size ? 'u-' + p.size : p.cls || ''); i.decoding = 'async'; i.alt = p.alt || '';
        i.onerror = function () { i.style.display = 'none'; }; i.src = p.src; return i;
    };
    T.fill = function (box, sets) {
        box.textContent = '';
        sets.forEach(function (s, n) { var b = document.createElement('div'); b.className = 'batch' + (n ? '' : ' on'); s.forEach(function (p) { b.appendChild(T.make(p)); }); box.appendChild(b); });
    };
    var saved = (window.NEWRIA_SHOP || {}).tiles || {};
    T.boxes.forEach(function (k) {
        var box = document.querySelector('.desk-banners ' + k[2] + ' .db-imgs'); if (!box) return;
        T.own[k[0]] = read(box);
        if (saved[k[0]] && saved[k[0]].length) T.fill(box, saved[k[0]]);
    });
})();
