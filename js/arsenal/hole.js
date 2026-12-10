(function () {
  var A = window.Arsenal;
  var img = A.image(A.img('ars/hole-2x.png')), LIFE = 3.4, live = [];
  function radius() { return Math.max(240, Math.min(620, innerWidth * .45)); }
  A.on('repair', function () { live = []; });
  A.tool({
    id: 'hole', name: 'Чёрная дыра', short: 'Дыра',
    icon: function () { return A.img('ars/hole-2x.png'); },
    desc: function () { return 'Открывает дыру на три секунды. Она закручивает и проглатывает всё, до чего дотянется.'; },
    stats: function () { return [['Время', '3,4 секунды'], ['Радиус', 'растёт, до пол-экрана'], ['Одновременно', 'одна']]; },
    down: function () {
      if (live.length) { A.say('Одна дыра за раз', A.p.x, A.p.y - 20); return; }
      var h = { x: A.p.x + scrollX, y: A.p.y + scrollY, t: 0, R: radius(), got: new Set() };
      live.push(h); A.swing(); A.damage();
      var cand = A.pieces().filter(function (p) { return !p.gone && !p.flying; }).map(function (p) { return { p: p, c: A.center(p) }; })
        .filter(function (q) { return Math.hypot(q.c.x - h.x, q.c.y - h.y) < h.R; });
      A.fx(function (c, dt) {
        h.t += dt;
        var grow = Math.min(1, h.t / .6), end = Math.max(0, (h.t - LIFE + .35) / .35), r = h.R * grow * (1 - end);
        // grab what the edge has reached
        cand.forEach(function (q) {
          if (h.got.has(q.p) || h.t > LIFE - .3) return;
          var dx = q.c.x - h.x, dy = q.c.y - h.y, d = Math.hypot(dx, dy);
          if (d > r) return;
          h.got.add(q.p);
          var ang = Math.atan2(dy, dx), dist = d, spin = 0;
          A.move(q.p, function (p, dt2) {
            spin += dt2; dist *= Math.pow(.12, dt2) ; dist -= 40 * dt2; ang += dt2 * (2 + 260 / (dist + 30));
            p.x = h.x + Math.cos(ang) * dist - q.c.x; p.y = h.y + Math.sin(ang) * dist - q.c.y;
            p.r += dt2 * 400; p.s = Math.max(0, Math.min(1, dist / Math.max(60, d)));
            if (dist < 10 || p.s < .04) { p.s = 0; return true; }
            return false;
          }) && (q.p.pull = true);
        });
        // body: swirl of particles, dark core, glowing rim
        if (r > 4) {
          for (var i = 0; i < 4; i++) {
            var a = Math.random() * 6.283, rr = r * (.6 + Math.random() * .5);
            A.particle({ x: h.x + Math.cos(a) * rr, y: h.y + Math.sin(a) * rr, vx: -Math.sin(a) * 260 - Math.cos(a) * 120, vy: Math.cos(a) * 260 - Math.sin(a) * 120, g: 0, drag: .2,
              c: Math.random() < .5 ? '#ffb020' : '#e6482e', glow: true, size: 3, life: .5 });
          }
          var core = Math.min(70, r * .22);
          c.save();
          var g = c.createRadialGradient(h.x, h.y, core * .6, h.x, h.y, core * 2.6);
          g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.35, 'rgba(10,6,8,.95)'); g.addColorStop(.5, 'rgba(255,140,40,.55)'); g.addColorStop(.62, 'rgba(230,72,46,.25)'); g.addColorStop(1, 'rgba(230,72,46,0)');
          c.fillStyle = g; c.beginPath(); c.arc(h.x, h.y, core * 2.6, 0, 7); c.fill();
          c.strokeStyle = 'rgba(255,200,120,.18)'; c.lineWidth = 2; c.setLineDash([6, 14]); c.lineDashOffset = -h.t * 120;
          c.beginPath(); c.arc(h.x, h.y, r, 0, 7); c.stroke();
          c.restore();
        }
        if (h.t >= LIFE) {
          live.splice(live.indexOf(h), 1);
          h.got.forEach(function (p) { if (!p.gone) A.kill(p); });
          A.flash(.35); A.scorch(h.x, h.y, 60, .6);
          A.burst(h.x, h.y, ['#fff3c4', '#ffb020', '#e6482e'], 40, 10, 520);
          return false;
        }
      });
    },
    draw: function (c) { A.drawHeld(c, img, 34); }
  });
})();
