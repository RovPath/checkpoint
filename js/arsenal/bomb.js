(function () {
  var A = window.Arsenal;
  var img = A.image(A.img('ars/bomb-2x.png')), FUSE = 1.3, live = [];
  function radius() { return Math.max(220, Math.min(560, innerWidth * .4)); }
  function boom(b) {
    b.done = true;
    var x = b.x, y = b.y, R = radius();
    A.flash(.55); A.shake(12);
    A.scorch(x, y, R * .32, .8);
    var cols = ['#fff3c4', '#ffd23f', '#ff9a1f', '#e6482e', '#7a2a12'];
    for (var i = 0; i < 70; i++) {
      var a = Math.random() * 6.283, v = 200 + Math.random() * 700;
      A.particle({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 300, drag: .08, c: cols[i % cols.length], glow: i % 2 === 0, size: 4 + Math.random() * 8 | 0, shrink: true, life: .4 + Math.random() * .6 });
    }
    for (i = 0; i < 26; i++) {
      a = Math.random() * 6.283; v = 40 + Math.random() * 160;
      A.particle({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, g: -40, drag: .4, c: i % 2 ? 'rgba(60,56,58,.55)' : 'rgba(110,104,100,.45)', size: 16 + Math.random() * 18 | 0, life: 1 + Math.random() * .8 });
    }
    A.fx(function (c, dt) {
      b.ring = (b.ring || 0) + dt / .45; var k = b.ring; if (k >= 1) return false;
      c.save(); c.globalCompositeOperation = 'lighter';
      c.strokeStyle = 'rgba(255,220,160,' + (1 - k) * .8 + ')'; c.lineWidth = 14 * (1 - k) + 2;
      c.beginPath(); c.arc(x, y, R * (.15 + k * .9), 0, 7); c.stroke();
      var g = c.createRadialGradient(x, y, 0, x, y, R * .45 * (1 - k * .6));
      g.addColorStop(0, 'rgba(255,250,220,' + (1 - k) + ')'); g.addColorStop(.4, 'rgba(255,150,40,' + (1 - k) * .8 + ')'); g.addColorStop(1, 'rgba(230,72,46,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, R * .45, 0, 7); c.fill(); c.restore();
    });
    // read every box first, then move: one layout pass for the whole blast
    var hits = A.pieces().filter(function (p) { return !p.gone && !p.flying; }).map(function (p) { return { p: p, c: A.center(p) }; });
    hits.forEach(function (h) {
      var dx = h.c.x - x, dy = h.c.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (d > R) return;
      var k = 1 - d / R, nx = dx / d, ny = dy / d - .35;
      if (h.p.kind === 'panel') { if (k > .25) A.fling(h.p, nx * 220 * k, ny * 220 * k, (Math.random() - .5) * 40 * k, false); return; }
      var v = 500 + 1300 * k;
      if (k > .3) A.fling(h.p, nx * v + (Math.random() - .5) * 200, ny * v - Math.random() * 300, (Math.random() - .5) * 900 * k, true);
      else A.fling(h.p, nx * v * .45, ny * v * .45, (Math.random() - .5) * 120, false);
    });
    live.forEach(function (o) { if (!o.done && Math.hypot(o.x - x, o.y - y) < R * .7) o.t = Math.max(o.t, FUSE - .12); });
  }
  A.on('repair', function () { live = []; });
  A.tool({
    id: 'bomb', name: 'Бомба', short: 'Бомба',
    icon: function () { return A.img('ars/bomb-2x.png'); },
    desc: function () { return 'Кликните, чтобы поставить. Через секунду всё вокруг разлетается во все стороны. Бомбы рядом детонируют цепочкой.'; },
    stats: function () { return [['Фитиль', '1,3 секунды'], ['Радиус', 'пол-экрана'], ['Одновременно', 'до 5 бомб']]; },
    down: function () {
      if (live.filter(function (b) { return !b.done; }).length >= 5) { A.say('Не больше пяти', A.p.x, A.p.y - 20); return; }
      var b = { x: A.p.x + scrollX, y: A.p.y + scrollY, t: 0 }; live.push(b); A.swing(); A.damage();
      A.fx(function (c, dt) {
        if (b.done) return false;
        b.t += dt;
        if (b.t >= FUSE) { boom(b); live.splice(live.indexOf(b), 1); return false; }
        var k = b.t / FUSE, s = 44 * (1 + Math.sin(b.t * (10 + k * 30)) * .08 * (1 + k * 2));
        c.save(); c.imageSmoothingEnabled = false; c.translate(b.x, b.y); c.rotate(Math.sin(b.t * 30) * k * .15);
        if (img.complete) c.drawImage(img, -s / 2, -s / 2, s, s);
        if (Math.floor(b.t * (4 + k * 14)) % 2) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = .45; c.drawImage(img, -s / 2, -s / 2, s, s); }
        c.restore();
        A.particle({ x: b.x + s * .22, y: b.y - s * .42, vx: (Math.random() - .5) * 120, vy: -60 - Math.random() * 120, g: 400, c: Math.random() < .5 ? '#ffd27a' : '#ff6a1a', glow: true, size: 2 + Math.random() * 2, life: .3 });
      });
    },
    draw: function (c) { A.drawHeld(c, img, 32); }
  });
})();
