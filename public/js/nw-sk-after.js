/* Size buttons on skincare: every size stays within the supplier price plus 70% (masks and toner pads have a supplier price of Rs 700). */
(function () {
  if (typeof sizePrice !== 'function') return;
  var skin = {"sk1": 1, "sk2": 1, "sk3": 1, "sk4": 1, "sk5": 1, "sk6": 1, "nsk1": 1, "nsk2": 1, "nsk3": 1, "nsk4": 1, "nsk5": 1, "nsk6": 1, "bj3": 1, "bj5": 1, "bj4": 1, "cx3": 1, "cx5": 1, "cx4": 1, "da4": 1, "da5": 1, "lg5": 1, "lg3": 1, "mc3": 1, "mc2": 1, "mc1": 1, "mc4": 1, "pu3": 1, "lg6": 1, "sd1": 1, "sd2": 1, "sd3": 1, "sd4": 1, "sd5": 1, "sd6": 1, "s1004-5": 1, "an5": 1, "da3": 1, "lg2": 1, "rh2": 1, "rh3": 1, "rh5": 1, "so1": 1, "so2": 1, "so3": 1, "so4": 1, "so5": 1, "so6": 1, "cx1": 1, "an3": 1, "da1": 1, "mc5": 1, "rh1": 1, "rh4": 1, "ss1": 1, "ss2": 1, "ss3": 1, "ss4": 1, "ss5": 1, "ss6": 1, "s1004-2": 1, "s1004-3": 1, "s1004-4": 1, "an4": 1, "bj2": 1, "bj1": 1, "cx2": 1, "s1004-1": 1, "an1": 1, "an2": 1, "da2": 1, "lg1": 1, "pc1": 1, "pc2": 1, "pc3": 1, "pt1": 1, "pt2": 1, "pt3": 1, "ps1": 1, "ps2": 1, "ps3": 1, "pm1": 1, "pm2": 1, "pm3": 1, "pu1": 1, "pu2": 1, "pk1": 1, "pk2": 1, "pk3": 1};
  /* listed prices that do not follow the formula below: full jars and packs of masks / pads, and products whose sizes need their own price.
     The server reads this same list (orders.js). */
  var listPrices = {"lg5":5440,"lg3":{"10ml":1190,"70ml":5440},"s1004-5":{"30ml":5100,"100ml":5780},"mc5":5440,"sk3b4a57a3":{"70 pads":5440,"160ml":5440},"sk1b7ea20d":5780,"sk401306e7":5440,"sk66441eb9":6120,"skf41e5df8":6120,"sk4561b4a1":5440,"sk2c110d92":5440,"sk489ae9e9":5440,"sk90f3126b":5440,"sk97de7fff":5100,"skef295969":5100,"sk3b77fd84":5440,"sk6806d60a":5100,"sk6bab53f7":5440,"skb466d1e6":6120,"skf8935b3f":5440,"skd90e6c69":5100,"ske31b78a9":5100,"sk637dd9b4":5780,"sk3dbdf93d":5780,"skc2996cc2":5780,"sk4de67de4":6120,"sk9aceb2f8":6120,"skcef8ab1c":6120,"skc3e9f5f7":5440,"skaae4e496":5100,"sk0d0f4147":{"40 pads":5100,"80 pads":5780},"ska2762dc9":5440,"sk33e5ad67":5440,"sk04826b0d":5440,"sk1d4bf28a":5440,"sk746799d0":5440,"skaa8880d7":5440,"sk07a04a89":5440,"skff0e5e41":5440,"sk4de5b62e":5780,"sk7cbe28cf":6120,"skd9066f66":5780,"sk440cdd1c":{"120g":6120,"70g":5440},"skcfd5379f":5780,"skc55559c9":5440,"skcecd72b6":5100,"sk651dd5af":5100,"sk7ecfedde":5440,"sk8363a7fc":6120,"sk9e9719e5":5440,"sk621737a0":6120,"sk83db4cbd":5100,"skc31e1c31":5440,"skee5d041b":5780,"skc18cdd9a":5440,"sk810dfca3":5440,"skae55cb78":5440,"sk7ce41d38":5780,"sk9ff2220c":5440,"skf0e76c0e":5440,"sk86e020a6":5440,"sk46c1b453":5440,"sk03e9396e":5440,"skaad4cd82":5440,"sk4ee4d8ec":5440,"sk911f63ad":5780,"sk7327093d":5780,"ska130fa99":5100,"sk44f2c444":5100,"sk65706eb3":5100,"sk9fa3149e":5100,"sk9de7732f":5780,"sk8088d123":6120,"skca9d816a":6120,"skfad610a3":5100,"sk1d728ac6":5100,"sk071b0ae4":5100,"skbe9b004b":5440,"ska82cd28b":5440,"sk750d258e":5440,"skf8ed16e9":5440,"sk9ad88dfd":6120,"skf5597b13":6120,"sk5a0b8533":6120,"sk96dc131d":6120,"skf4287dee":6120,"sk9aad5bd7":5780,"sk01b39617":5440,"sk0897e6b1":5440,"ske3ebbc73":5440,"sk0e28796d":5440,"sk864a3ce2":5440,"ske31e9a5d":5440,"sk5b674ae2":5440,"skca80b0d4":5440,"sk78d3d889":5440,"skfe257c32":5440,"sk68348a80":5440,"sk9554a15f":5440,"skd54738da":5440,"sk688df123":5440,"sk689a6c70":5440,"skda401a91":5440,"ske12932f4":5100,"sk2cfae2a9":5440,"sk5da1ac11":5440,"sk3184d4b4":5100,"sk122b0fb8":5780,"sk066ad12c":5100,"sk5bc90cfe":5100,"sk9907f499":5100,"skf67e2240":6120,"sk26d34ca4":5440,"sk0b595b98":5780,"sk8831c957":6120,"sk28bbfd0a":5100,"sk68ec364d":5440,"skb7a8c812":5440,"sk24634400":5100,"skf925cd91":5780,"skc733d17f":5440,"sk932ccf73":5780,"sk9c4874c2":5440,"sk4d8938df":5440,"skaf43d33c":5440,"sk653d6bf5":5100,"sk5b7117a8":5440,"to785a3974":5440,"sk1":{"10ml":5100,"30ml":5780,"60ml":6460},"cx4":{"20g":5100,"50g":5440,"100g":6120,"200g":6460},"sd2":{"15ml":5100,"50ml":5440,"170ml":5780},"lg2":{"10ml":5100,"20ml":5440,"50ml":6120},"so3":{"10ml":5100,"30ml":5780,"60ml":6460},"bj2":{"10ml":5100,"30ml":5780,"60ml":6460},"lg1":{"15ml":5100,"50ml":5440,"170ml":5780},"sk05a8fa3d":{"30ml":5780,"50ml":6120,"100ml":6460},"toa18dee66":{"30ml":5780,"60ml":6460},"pt1":{"15ml":5100,"50ml":5440,"170ml":5780},"ps2":{"10ml":5100,"30ml":5780,"60ml":6460}};
  var original = sizePrice;
  function num(v) { return parseFloat(v) || 0; }
  document.querySelectorAll('.product-display-card.nw-sk').forEach(function (card) {
    var sizes = (card.dataset.sizes || '').split(' / ').filter(Boolean), wrap = card.querySelector('.vol-chips');
    if (!wrap) return;
    sizes.slice(1).forEach(function (v) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'size-chip'; b.dataset.vol = v; b.textContent = v; wrap.appendChild(b);
    });
  });
  window.sizePrice = function (card, opt, base, vol) {
    var fixed = listPrices[card.dataset.id];
    if (fixed) { var f = typeof fixed === 'number' ? fixed : fixed[vol || base]; if (f) return f; }
    if (!(card.classList.contains('nw-sk') || skin[card.dataset.id])) return original(card, opt, base, vol);
    var listed = parseInt(card.dataset.basePrice, 10);
    if (vol === base || !num(base) || !num(vol) || listed === 1190) return listed;
    var supplier = listed / 1.7 * Math.pow(num(vol) / num(base), 0.25);
    return Math.round(Math.max(3000, Math.min(3800, Math.round(supplier / 100) * 100)) * 1.7);
  };
  /* show those prices straight away */
  document.querySelectorAll('.product-display-card').forEach(function (card) {
    if (!listPrices[card.dataset.id]) return;
    var p = window.sizePrice(card, null, card.dataset.baseVol || '', card.dataset.vol || card.dataset.baseVol || '');
    card.dataset.price = p;
    var tag = card.querySelector('.price-tag'); if (tag) tag.textContent = p.toLocaleString('en-US');
  });
})();
