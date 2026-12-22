
/* Image loading: the browser's own lazy loading handles the long product lists (images load as you scroll to them).
   Forcing every photo to load at once made phones stutter and reload, so only the first few photos of a page are warmed up. */
(function(){
  var seen = {};
  function load(src){ if (!src || seen[src]) return; seen[src] = 1; var i = new Image(); i.decoding = 'async'; i.src = src; }
  var _show = window.showPage;
  if (typeof _show === 'function') {
    window.showPage = function(id){
      var r = _show.apply(this, arguments);
      try {
        var pg = document.getElementById(id);
        if (pg) [].slice.call(pg.querySelectorAll('img.product-photo')).slice(0, 4).forEach(function(im){ load(im.getAttribute('src')); });
      } catch(e){}
      return r;
    };
  }
})();
