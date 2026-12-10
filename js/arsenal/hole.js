(function () {
  var A = window.Arsenal, C = A.PAL;
  var img = A.image(A.img('ars/hole-2x.png')), LIFE = 3.4, live = [];
  var RIM = [C.white, C.gold, C.orange, C.red, C.gold, C.orange];
  function radius() { return Math.max(240, Math.min(600, innerWidth * .42)); }
  A.on('repair', function () { live = []; });
  A.tool({
    id: 'hole', name: 'Чёрная дыра', short: 'Дыра',
    icon: function () { return A.img('ars/hole-2x.png'); },
    desc: function () { return 'Открывает дыру на три секунды. Всё вокруг вытягивается в нитку, закручивается и исчезает. В конце она схлопывается.'; },
    stats: function () { return [['Время', '3,4 секунды'], ['Радиус', 'растёт до трети экрана'], ['Одновременно', 'одна']]; },
    down: function () {
      if (live.length) { A.say('Одна дыра за раз', A.p.x, A.p.y - 20); A.sfx('deny'); return; }
      var h = { x: A.p.x + scrollX, y: A.p.y + scrollY, t: 0, R: radius(), got: 0, spin: 0 };
      live.push(h); A.swing(); A.damage(); A.sfx('hole');
      var cand = A.pieces().filter(function (p) { return !p.gone && !p.flying; }).map(function (p) { return { p: p, c: A.center(p) }; })
        .filter(function (q) { return Math.hypot(q.c.x - h.x, q.c.y - h.y) < h.R; })
        .sort(function (a, b) { return Math.hypot(a.c.x - h.x, a.c.y - h.y) - Math.hypot(b.c.x - h.x, b.c.y - h.y); });
      A.fx(function (c, dt) {
        h.t += dt; h.spin += dt * (2 + h.t);
        var grow = Math.min(1, h.t / .7), end = Math.max(0, (h.t - (LIFE - .3)) / .3), reach = h.R * grow * (1 - end);
        // pull in what the edge has reached
        cand.forEach(function (q) {
          if (q.taken || h.t > LIFE - .3) return;
          var dx = q.c.x - h.x, dy = q.c.y - h.y, d0 = Math.hypot(dx, dy);
          if (d0 > reach) return;
          q.taken = true;
          var ang = Math.atan2(dy, dx), dist = d0;
          A.move(q.p, function (p, t) {
            dist = Math.max(0, dist - (60 + (d0 - dist) * 2.2 + 900 / (dist + 40)) * t);
            ang += t * (1.2 + 160 / (dist + 30));
            p.x = h.x + Math.cos(ang) * dist - q.c.x; p.y = h.y + Math.sin(ang) * dist - q.c.y;
            var k = 1 - dist / Math.max(d0, 1);
            p.sa = ang; p.st = Math.min(4, k * k * 5); p.s = Math.max(0, 1 - k * k); p.r += t * 120 * k;
            if (dist < 8 || p.s < .05) { h.got++; A.sfx('gulp'); return true; }
            return false;
          });
        });
        // the hole: halftone well, black core, spinning pixel rim, matter streaming in
        var core = Math.max(6, Math.min(56, reach * .16)) * (end ? 1 - end : 1);
        for (var r = core * 3.2; r > core * 1.3; r -= 10) {
          var n = Math.max(8, r * 6.283 / 12 | 0);
          for (var i = 0; i < n; i++) {
            var a = i / n * 6.283 + h.spin * (core * 4 / r) * .4, rr = 2 + (1 - (r - core * 1.3) / (core * 1.9)) * 5;
            A.disc(c, h.x + Math.cos(a) * r, h.y + Math.sin(a) * r, rr, C.ink);
          }
        }
        A.disc(c, h.x, h.y, core * 1.25, C.ink);
        var seg = 28;
        for (i = 0; i < seg; i++) {
          a = i / seg * 6.283 + h.spin * 1.6;
          c.fillStyle = RIM[(i + Math.floor(h.t * 12)) % RIM.length];
          c.fillRect(Math.round(h.x + Math.cos(a) * core * 1.25 - 4), Math.round(h.y + Math.sin(a) * core * 1.25 - 4), 8, 8);
        }
        A.disc(c, h.x, h.y, core, '#000');
        if (reach > 20 && !end) for (i = 0; i < 3; i++) {
          a = Math.random() * 6.283; var rr2 = reach * (.5 + Math.random() * .5);
          A.particle({ x: h.x + Math.cos(a) * rr2, y: h.y + Math.sin(a) * rr2, vx: -Math.sin(a) * 320 - Math.cos(a) * 180, vy: Math.cos(a) * 320 - Math.sin(a) * 180, g: 0, drag: .25,
            ramp: [C.cream, C.gold, C.orange, C.red], size: A.PX, life: .55 });
        }
        if (h.t >= LIFE) {
          live.splice(live.indexOf(h), 1);
          cand.forEach(function (q) { if (q.taken && !q.p.gone) A.kill(q.p); });
          A.flash(.5); A.shake(8); A.sfx('pop');
          A.halftone(h.x, h.y, 70, 1);
          var t2 = 0;
          A.fx(function (c2, d2) {
            t2 += d2; if (t2 > .35) return false;
            A.ring(c2, h.x, h.y, 10 + t2 / .35 * 260, 8, t2 < .12 ? C.white : C.gold);
            c2.fillStyle = C.white; var L = 60 * (1 - t2 / .35);
            c2.fillRect(h.x - L, h.y - 4, L * 2, 8); c2.fillRect(h.x - 4, h.y - L, 8, L * 2);
          });
          A.burst(h.x, h.y, [C.white, C.gold, C.orange, C.cream], 40, 8, 620);
          return false;
        }
      });
    },
    draw: function (c) { A.drawHeld(c, img, 34); }
  });
})();
