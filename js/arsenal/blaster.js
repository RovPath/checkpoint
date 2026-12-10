(function () {
  var A = window.Arsenal;
  var gun = A.image(A.img('ars/blaster-2x.png'));
  var hot = new Set(), target = null, trail = [], lastDot = null, firing = false;
  function heatStyle(p) {
    var h = Math.min(1, p.heat);
    p.el.style.filter = h > .02 ? 'brightness(' + (1 + h * .9).toFixed(2) + ') sepia(' + h.toFixed(2) + ') saturate(' + (1 + h * 4).toFixed(2) + ') hue-rotate(-' + (h * 25 | 0) + 'deg) drop-shadow(0 0 ' + (h * 10 | 0) + 'px #ff6a1a)' : '';
  }
  function burnTime(p) { var r = p.el.getBoundingClientRect(); return Math.max(.15, Math.min(.7, Math.sqrt(r.width * r.height) / 380)); }
  function burn(p) {
    var r = p.el.getBoundingClientRect(), x0 = r.left + scrollX, y0 = r.top + scrollY;
    var cols = A.colorsOf(p.el), n = Math.min(160, Math.max(14, r.width * r.height / 140 | 0));
    for (var i = 0; i < n; i++) {
      var ember = i % 3 === 0;
      A.particle({ x: x0 + Math.random() * r.width, y: y0 + Math.random() * r.height,
        vx: (Math.random() - .5) * 60, vy: -40 - Math.random() * 120, g: ember ? -60 : 160, drag: .3,
        c: ember ? (Math.random() < .5 ? '#ffb020' : '#ff5a1a') : cols[i % cols.length], glow: ember, size: ember ? 3 : 4, shrink: true, life: .6 + Math.random() * .8 });
    }
    var rad = Math.max(10, Math.min(r.width, r.height) * .55), step = rad * .9;
    for (var yy = y0 + Math.min(rad, r.height / 2); yy <= y0 + r.height - Math.min(rad, r.height / 2) + 1; yy += step)
      for (var xx = x0 + Math.min(rad, r.width / 2); xx <= x0 + r.width - Math.min(rad, r.width / 2) + 1; xx += step)
        A.scorch(xx + (Math.random() - .5) * 6, yy + (Math.random() - .5) * 6, rad * (.9 + Math.random() * .3), .3);
    hot.delete(p); A.kill(p);
  }
  function origin() { return { x: scrollX + innerWidth * (innerWidth < 700 ? .5 : .86), y: scrollY + innerHeight + 30 }; }

  A.on('repair', function () { hot.clear(); trail = []; target = null; });
  A.tool({
    id: 'blaster', name: 'Бластер', short: 'Бластер',
    icon: function () { return A.img('ars/blaster-2x.png'); },
    desc: function () { return 'Лазер выжигает всё, на что смотрит: кнопки, текст, фото. Остаются только подпалины.'; },
    stats: function () { return [['Режим', 'зажать и водить'], ['Текст', 'за долю секунды'], ['Фото', 'чуть дольше']]; },
    down: function () { firing = true; },
    up: function () { firing = false; target = null; },
    off: function () { firing = false; hot.forEach(function (p) { p.heat = 0; heatStyle(p); }); hot.clear(); },
    frame: function (dt) {
      hot.forEach(function (p) {
        if (p === target) return;
        p.heat -= dt * .5; heatStyle(p);
        if (p.heat <= 0) { p.heat = 0; hot.delete(p); }
      });
      for (var i = trail.length - 1; i >= 0; i--) { trail[i].t += dt; if (trail[i].t > .45) trail.splice(i, 1); }
      if (!firing || !A.p.down) { target = null; return; }
      var x = A.p.x + scrollX, y = A.p.y + scrollY;
      target = A.pieceAt(A.p.x, A.p.y);
      if (target) {
        if (!target.burnT) target.burnT = burnTime(target);
        target.heat += dt / target.burnT; hot.add(target); heatStyle(target);
        if (target.heat >= 1) { burn(target); target = null; }
      } else if (!lastDot || Math.abs(lastDot.x - x) + Math.abs(lastDot.y - y) > 5) {
        A.scorch(x, y, 9, .45); lastDot = { x: x, y: y };
      }
      trail.push({ x: x, y: y, t: 0 });
      for (i = 0; i < 3; i++) {
        var a = Math.random() * 6.283, v = 80 + Math.random() * 260;
        A.particle({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, g: 700, c: Math.random() < .5 ? '#ffd27a' : '#ff6a1a', glow: true, size: 2 + Math.random() * 2, life: .25 + Math.random() * .3 });
      }
    },
    draw: function (c) {
      var sx = scrollX, sy = scrollY;
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      for (var i = 1; i < trail.length; i++) {
        var k = 1 - trail[i].t / .45; if (k <= 0) continue;
        c.strokeStyle = 'rgba(255,110,30,' + (k * .5).toFixed(2) + ')'; c.lineWidth = 6 * k + 1;
        c.beginPath(); c.moveTo(trail[i - 1].x - sx, trail[i - 1].y - sy); c.lineTo(trail[i].x - sx, trail[i].y - sy); c.stroke();
      }
      if (firing && A.p.down) {
        var o = origin(), ox = o.x - sx, oy = o.y - sy, x = A.p.x, y = A.p.y, j = Math.random();
        [[18 + j * 6, 'rgba(230,72,46,.22)'], [8 + j * 3, 'rgba(255,90,40,.7)'], [3, '#fff6e0']].forEach(function (l) {
          c.strokeStyle = l[1]; c.lineWidth = l[0]; c.beginPath(); c.moveTo(ox, oy); c.lineTo(x, y); c.stroke();
        });
        var g = c.createRadialGradient(x, y, 0, x, y, 34 + j * 8);
        g.addColorStop(0, 'rgba(255,240,200,.95)'); g.addColorStop(.3, 'rgba(255,120,40,.6)'); g.addColorStop(1, 'rgba(255,60,20,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, 42, 0, 7); c.fill();
      }
      c.restore();
      if (!(firing && A.p.down)) A.drawHeld(c, gun, 36);
    }
  });
})();
