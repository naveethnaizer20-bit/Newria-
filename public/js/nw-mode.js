/* Dark or light mode: double tap the profile picture in the top bar to switch. One tap still opens the account.
   The choice is kept on this phone or laptop. */
(function () {
    var root = document.documentElement, pb = document.getElementById('profileBtn');
    function set(dark, save) {
        root.classList.toggle('nw-dark', dark);
        var tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', dark ? '#141215' : '#ffffff');
        if (save) try { localStorage.setItem('nw_mode', dark ? 'dark' : 'light'); } catch (e) {}
    }
    set(root.classList.contains('nw-dark'));
    window.nwToggleMode = function () { set(!root.classList.contains('nw-dark'), true); };
    window.nwSetMode = function (dark) { set(!!dark, true); };   /* Newria AI can switch it when asked */
    if (!pb) return;
    pb.removeAttribute('onclick'); pb.onclick = null;
    pb.setAttribute('title', 'Account (double tap for dark or light mode)');
    var last = 0, timer = 0;
    pb.addEventListener('click', function (e) {
        e.preventDefault();
        var now = Date.now();
        if (now - last < 320) { clearTimeout(timer); last = 0; window.nwToggleMode(); return; }
        last = now;
        timer = setTimeout(function () { last = 0; if (window.openAccount) openAccount(); }, 300);
    });
    /* no zoom on a quick double tap of the picture */
    pb.style.touchAction = 'manipulation';
})();
