
/* Smooth scrolling: the cat's breathing, blinking and tail are drawn by the phone's main processor, so they rest for the moment the page is moving */
(function(){var t=0,r=document.documentElement;window.addEventListener('scroll',function(){if(!t)r.classList.add('nw-scrolling');clearTimeout(t);t=setTimeout(function(){t=0;r.classList.remove('nw-scrolling')},160)},{passive:true})})();
