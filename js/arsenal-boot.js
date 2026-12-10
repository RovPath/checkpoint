(function () {
  var me = document.currentScript, base = (me && me.dataset.base) || '', ver = (me && me.dataset.ver) || '', wait;
  var FILES = ['core', 'sfx', 'pickaxe', 'blaster', 'bomb', 'hole'];
  function load() {
    if (wait) return wait;
    wait = new Promise(function (done) {
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = base + 'css/arsenal.css' + ver; document.head.appendChild(css);
      var left = FILES.length + 1, tick = function () { if (!--left) { window.Arsenal.ready(); done(); } };
      css.onload = css.onerror = tick;
      FILES.forEach(function (f) { var s = document.createElement('script'); s.src = base + 'js/arsenal/' + f + '.js' + ver; s.async = false; s.onload = tick; document.head.appendChild(s); });
    });
    return wait;
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-arsenal]');
    if (!b) return;
    e.preventDefault(); load().then(function () { window.Arsenal.open(); });
  });
  ['pointerover', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (e.target.closest && e.target.closest('[data-arsenal]')) load(); }, { passive: true });
  });
})();
