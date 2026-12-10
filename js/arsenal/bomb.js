(function () {
  var A = window.Arsenal, C = A.PAL;
  var img = A.image(A.img('ars/bomb.png')), white = document.createElement('canvas'), FUSE = 1.2, live = [];
  var FIRE = [C.white, C.white, C.gold, C.gold, C.orange, C.red, C.dark, C.smoke];
  img.onload = function () {
    white.width = white.height = 18; var w = white.getContext('2d'); w.drawImage(img, 0, 0);
    w.globalCompositeOperation = 'source-atop'; w.fillStyle = '#fffaf0'; w.fillRect(0, 0, 18, 18);
  };
  function radius() { return Math.max(220, Math.min(540, innerWidth * .38)); }

  function boom(b) {
    b.done = true;
    var x = b.x, y = b.y, R = radius();
    A.hitstop(70); A.flash(.7); A.shake(16); A.sfx('boom');
    // fireball: pixel puffs that cool from white to smoke
    var puffs = [];
    for (var i = 0; i < 30; i++) {
      var a = Math.random() * 6.283, v = 60 + Math.random() * 420;
      puffs.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 - 60, r: 22 + Math.random() * 30, t: -Math.random() * .12, life: .8 + Math.random() * .7 });
    }
    var ring = 0;
    A.fx(function (c, dt) {
      ring += dt;
      if (ring < .28) A.ring(c, x, y, R * (.1 + ring / .28 * .95), 8 * (1 - ring / .28) + 4, ring < .1 ? C.white : C.cream);
      if (ring < .09) A.disc(c, x, y, R * .3, C.white);
      var alive = false;
      puffs.forEach(function (p) {
        p.t += dt; if (p.t < 0 || p.t > p.life) { alive = alive || p.t < 0; return; }
        alive = true;
        var k = p.t / p.life, d = Math.pow(.08, dt);
        p.vx *= d; p.vy = p.vy * d - (k > .4 ? 160 * dt : 0); p.x += p.vx * dt; p.y += p.vy * dt;
        var r = p.r * (.6 + k * .9), col = FIRE[Math.min(FIRE.length - 1, Math.floor(k * FIRE.length))];
        if (k > .75 && Math.floor(p.t * 24) % 2) return;
        A.disc(c, p.x, p.y, r, col);
        if (k < .4) A.disc(c, p.x, p.y, r * .5, k < .2 ? C.white : C.gold);
      });
      return alive || ring < .3;
    });
    for (i = 0; i < 40; i++) {
      a = Math.random() * 6.283; v = 300 + Math.random() * 700;
      A.particle({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 200, g: 1400, ramp: FIRE.slice(1), size: A.PX * (1 + (Math.random() * 2 | 0)), life: .5 + Math.random() * .6 });
    }
    A.halftone(x, y, R * .58, 1, 'rgba(230,72,46,.9)'); A.halftone(x, y, R * .4, 1.2, 'rgba(17,17,17,.94)');
    for (i = 0; i < 26; i++) { a = Math.random() * 6.283; v = Math.random() * R * .45;
      A.particle({ x: x + Math.cos(a) * v, y: y + Math.sin(a) * v, vx: 0, vy: -10 - Math.random() * 30, g: 0, ramp: [C.gold, C.orange, C.red, C.dark], size: A.PX, life: 1 + Math.random() * 1.5 }); }
    // read every box first, then move: one layout pass for the whole blast
    var hits = A.pieces().filter(function (p) { return !p.gone && !p.flying; }).map(function (p) { return { p: p, c: A.center(p) }; });
    hits.forEach(function (h) {
      var dx = h.c.x - x, dy = h.c.y - y, d = Math.hypot(dx, dy) || 1;
      if (d > R) return;
      var k = 1 - d / R, nx = dx / d, ny = dy / d;
      if (h.p.kind === 'panel') { if (k > .3) A.fling(h.p, nx * 260 * k, ny * 260 * k - 60 * k, (Math.random() - .5) * 30 * k, false); return; }
      var v2 = 700 + 1500 * k;
      if (k > .35) A.fling(h.p, nx * v2, ny * v2 - 350 - Math.random() * 350, (Math.random() < .5 ? -1 : 1) * (300 + Math.random() * 700) * k, true);
      else A.fling(h.p, nx * v2 * .35, ny * v2 * .35 - 80, (Math.random() - .5) * 90, false);
    });
    live.forEach(function (o) { if (!o.done && Math.hypot(o.x - x, o.y - y) < R * .7) o.t = Math.max(o.t, FUSE - .1); });
  }
  A.on('repair', function () { live = []; });
  A.tool({
    id: 'bomb', name: 'Бомба', short: 'Бомба',
    icon: function () { return A.img('ars/bomb-2x.png'); },
    desc: function () { return 'Кликните, чтобы поставить. Через секунду всё вокруг разлетается во все стороны. Бомбы рядом детонируют цепочкой.'; },
    stats: function () { return [['Фитиль', '1,2 секунды'], ['Радиус', 'треть экрана'], ['Одновременно', 'до 5 бомб']]; },
    down: function () {
      if (live.filter(function (b) { return !b.done; }).length >= 5) { A.say('Не больше пяти', A.p.x, A.p.y - 20); A.sfx('deny'); return; }
      var b = { x: A.p.x + scrollX, y: A.p.y + scrollY, t: 0, tick: 0 }; live.push(b); A.swing(); A.damage(); A.sfx('place');
      A.fx(function (c, dt) {
        if (b.done) return false;
        b.t += dt;
        if (b.t >= FUSE) { live.splice(live.indexOf(b), 1); boom(b); return false; }
        var k = b.t / FUSE, rate = 3 + k * 14;
        if (Math.floor(b.t * rate) !== b.tick) { b.tick = Math.floor(b.t * rate); A.sfx('fuse'); }
        A.particle({ x: b.x + 14, y: b.y - 26, vx: (Math.random() - .5) * 140, vy: -80 - Math.random() * 120, g: 600, ramp: [C.white, C.gold, C.orange, C.red], size: A.PX, life: .3 });
      });
      // the bomb itself at full resolution, whole-pixel scale: 18 px sprite × 3, × 4 on the last blinks
      A.top(function (c) {
        if (b.done) return false;
        var k = b.t / FUSE, big = b.tick % 2 && k > .45, sc = big ? 4 : 3, s = 18 * sc;
        var x = Math.round(b.x - scrollX - s / 2), y = Math.round(b.y - scrollY - s / 2);
        if (img.complete) c.drawImage(big && k > .7 ? white : img, x, y, s, s);
      });
    },
    draw: function (c) { A.drawHeld(c, img, 36); }
  });
})();
