
/* Laptop helpers: header search placement, menu closing, "View details" toggle. Nothing here runs a layout on phones. */
(function () {
    const mq = window.matchMedia('all'), wide = window.matchMedia('(min-width: 900px)');
    function placeSearch() {
        const sc = document.querySelector('.search-container'), slot = document.getElementById('deskSearchSlot'), hero = document.querySelector('#home .hero-text');
        if (!sc || !slot || !hero) return;
        const target = (wide.matches || !document.body.classList.contains('on-home')) ? slot : hero;
        if (sc.parentNode !== target) target.appendChild(sc);
    }
    new MutationObserver(placeSearch).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    if (wide.addEventListener) wide.addEventListener('change', placeSearch);
    placeSearch();

    const nav = document.getElementById('deskNav');
    if (nav) {
        nav.addEventListener('click', e => { if (e.target.closest('.dn-menu button, .dn-link')) { nav.classList.add('dn-shut'); if (document.activeElement) document.activeElement.blur(); } });
        nav.addEventListener('mouseleave', () => nav.classList.remove('dn-shut'));
    }

    function addToggle(card) {
        if (card.querySelector('.cd-toggle')) return;
        const pr = card.querySelector('.price-row');
        if (!pr) return;
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'cd-toggle'; b.textContent = 'View details';
        pr.insertAdjacentElement('afterend', b);
    }
    document.querySelectorAll('.product-display-card').forEach(addToggle);
    document.addEventListener('click', e => {
        const b = e.target.closest('.cd-toggle');
        if (!b) return;
        const card = b.closest('.product-display-card');
        b.textContent = card.classList.toggle('cd-open') ? 'Hide details' : 'View details';
    });
    const rl = document.getElementById('searchResultsList');
    if (rl) new MutationObserver(() => rl.querySelectorAll('.product-display-card').forEach(addToggle)).observe(rl, { childList: true });
})();
