(function () {
  var A = window.Arsenal, C = A.PAL;
  var gun = A.image(A.img('ars/blaster-2x.png'));
  var HOT = [C.white, C.gold, C.orange, C.red, C.dark];
  var firing = false, prev = null, prevDoc = null, tracks = new Map(), hot = [], trail = [], seams = [], burning = 0, MAXH = 40;

  // ---------- burning: holes through the object under the beam ----------
  function mask(p) {
    var m = p.holes.map(function (h) {
      return 'radial-gradient(circle at ' + h[0].toFixed(1) + 'px ' + h[1].toFixed(1) + 'px,transparent ' + h[2].toFixed(1) + 'px,#000 ' + (h[2] + .6).toFixed(1) + 'px)';
    }).join(',');
    var s = p.el.style;
    s.webkitMaskImage = s.maskImage = m; s.webkitMaskRepeat = s.maskRepeat = 'no-repeat';
    s.maskComposite = 'intersect'; s.webkitMaskComposite = 'source-in';
  }
  function burnAt(p, vx, vy, dt) {
    var R = p.el.getBoundingClientRect(), lx = vx - R.left, ly = vy - R.top;
    if (!p.holes) p.holes = [];
    var h = p.holes[p.holes.length - 1], cap = Math.max(10, Math.min(64, Math.min(R.width, R.height) * .5));
    if (h && Math.hypot(h[0] - lx, h[1] - ly) < 7) h[2] = Math.min(cap, h[2] + dt * 34);
    else {
      if (p.holes.length >= MAXH) { crumble(p, R); return; }
      h = [lx, ly, 5]; p.holes.push(h);
      hot.push({ p: p, h: h, ox: R.left + scrollX, oy: R.top + scrollY, t: 0 });
    }
    hot.forEach(function (o) { if (o.h === h) o.t = 0; });
    mask(p); A.touch(p); burning = 1;
    var area = 0; p.holes.forEach(function (q) { area += q[2] * q[2] * 3.14; });
    if (area > R.width * R.height * .55) crumble(p, R);
  }
  function crumble(p, R) {
    var x0 = R.left + scrollX, y0 = R.top + scrollY, cols = A.colorsOf(p.el), n = Math.min(90, Math.max(10, R.width * R.height / 260 | 0));
    for (var i = 0; i < n; i++) A.particle({ x: x0 + Math.random() * R.width, y: y0 + Math.random() * R.height, vx: (Math.random() - .5) * 80, vy: -Math.random() * 90, g: 900,
      c: i % 4 ? cols[i % cols.length] : C.ink, size: A.PX * (1 + (Math.random() * 2 | 0)), life: .5 + Math.random() * .5 });
    A.sfx('crumble'); A.kill(p);
  }

  // ---------- cutting: the beam crossed an object → two halves ----------
  function slice(p, a, b, R) {
    var w = R.width, h = R.height, ax = a[0] - R.left, ay = a[1] - R.top, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (len < 1) return false;
    var side = function (q) { return dx * (q[1] - ay) - dy * (q[0] - ax); }, box = [[0, 0], [w, 0], [w, h], [0, h]];
    function half(sg) {
      var out = [];
      for (var i = 0; i < 4; i++) {
        var P = box[i], Q = box[(i + 1) % 4], sp = side(P) * sg, sq = side(Q) * sg;
        if (sp >= 0) out.push(P);
        if ((sp >= 0) !== (sq >= 0)) { var t = sp / (sp - sq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); }
      }
      return out;
    }
    function area(pts) { var s = 0; for (var i = 0; i < pts.length; i++) { var P = pts[i], Q = pts[(i + 1) % pts.length]; s += P[0] * Q[1] - Q[0] * P[1]; } return Math.abs(s / 2); }
    var H1 = half(1), H2 = half(-1);
    if (H1.length < 3 || H2.length < 3 || area(H1) < w * h * .06 || area(H2) < w * h * .06) return false;
    var poly = function (pts) { return 'polygon(' + pts.map(function (q) { return (q[0] / w * 100).toFixed(2) + '% ' + (q[1] / h * 100).toFixed(2) + '%'; }).join(',') + ')'; };
    var q = A.twin(p);
    if (p.holes) q.holes = p.holes.map(function (x) { return x.slice(); });
    p.el.style.clipPath = poly(H1); q.el.style.clipPath = poly(H2);
    var nx = -dy / len, ny = dx / len, tx = dx / len, ty = dy / len, small = w * h < 26000, v = small ? 220 : 120, sl = (Math.random() - .5) * 160;
    A.fling(p, nx * v + tx * sl, ny * v + ty * sl - (small ? 160 : 40), (Math.random() - .5) * (small ? 400 : 30), small);
    A.fling(q, -nx * v - tx * sl, -ny * v - ty * sl - (small ? 120 : 20), (Math.random() - .5) * (small ? 400 : 30), small);
    var x0 = R.left + scrollX, y0 = R.top + scrollY, big = (w + h) * 2;
    var seg = clipSeg([x0 + ax - tx * big, y0 + ay - ty * big], [x0 + ax + tx * big, y0 + ay + ty * big], x0, y0, w, h);
    if (seg) {
      seams.push({ a: seg, t: 0 });
      for (var i = 0; i < 14; i++) {
        var k = Math.random();
        A.particle({ x: seg[0][0] + (seg[1][0] - seg[0][0]) * k, y: seg[0][1] + (seg[1][1] - seg[0][1]) * k, vx: nx * (Math.random() - .5) * 500, vy: ny * (Math.random() - .5) * 500 - 120,
          g: 900, ramp: HOT, size: A.PX, life: .35 + Math.random() * .3 });
      }
    }
    if (!p.cut) { p.cut = true; A.broke(1); }
    A.sfx('cut');
    return true;
  }
  function clipSeg(a, b, x, y, w, h) {
    var t0 = 0, t1 = 1, dx = b[0] - a[0], dy = b[1] - a[1];
    var ps = [-dx, dx, -dy, dy], qs = [a[0] - x, x + w - a[0], a[1] - y, y + h - a[1]];
    for (var i = 0; i < 4; i++) {
      if (!ps[i]) { if (qs[i] < 0) return null; continue; }
      var r = qs[i] / ps[i];
      if (ps[i] < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r);
    }
    return t0 > t1 ? null : [[a[0] + dx * t0, a[1] + dy * t0], [a[0] + dx * t1, a[1] + dy * t1]];
  }
  function finish(p, tr) {
    if (!A.still0(p)) return;
    var R = p.el.getBoundingClientRect();
    if (Math.hypot(tr.b[0] - tr.a[0], tr.b[1] - tr.a[1]) >= Math.max(10, Math.min(R.width, R.height) * .4)) slice(p, tr.a, tr.b, R);
  }
  function sweep(ax, ay, bx, by) {
    var d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / 8)), seen = new Set();
    for (var i = 0; i <= n; i++) {
      var x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n, p = A.pieceAt(x, y);
      if (!p || !A.still0(p)) continue;
      seen.add(p);
      var tr = tracks.get(p); if (!tr) { tr = { a: [x, y] }; tracks.set(p, tr); }
      tr.b = [x, y];
    }
    tracks.forEach(function (tr, p) { if (!seen.has(p)) { tracks.delete(p); finish(p, tr); } });
  }
  function release() {
    tracks.forEach(function (tr, p) { finish(p, tr); }); tracks.clear();
    firing = false; prev = prevDoc = null; A.sfx.loop('beam', 0); A.sfx.loop('sizzle', 0);
  }
  function origin() { return { x: scrollX + innerWidth * (innerWidth < 700 ? .5 : .84), y: scrollY + innerHeight + 24 }; }

  A.on('repair', function () { hot = []; trail = []; seams = []; tracks.clear(); });
  A.on('pause', function () { if (firing) release(); });
  A.tool({
    id: 'blaster', name: 'Бластер', short: 'Бластер',
    icon: function () { return A.img('ars/blaster-2x.png'); },
    desc: function () { return 'Лазер режет сайт: проведите лучом через кнопку, фото или заголовок, и они развалятся на половинки. Задержите луч, и он прожжёт дыру насквозь.'; },
    stats: function () { return [['Быстрый взмах', 'режет пополам'], ['Задержать', 'прожигает дыры'], ['По фону', 'оставляет шрам']]; },
    down: function () { firing = true; prev = [A.p.x, A.p.y]; prevDoc = [A.p.x + scrollX, A.p.y + scrollY]; },
    up: release,
    off: release,
    frame: function (dt) {
      var i;
      for (i = hot.length - 1; i >= 0; i--) { hot[i].t += dt; if (hot[i].t > .8) hot.splice(i, 1); }
      for (i = trail.length - 1; i >= 0; i--) { trail[i].t += dt; if (trail[i].t > .35) trail.splice(i, 1); }
      for (i = seams.length - 1; i >= 0; i--) { seams[i].t += dt; if (seams[i].t > .5) seams.splice(i, 1); }
      if (!firing || !A.p.down) return;
      var x = A.p.x, y = A.p.y, dx = x + scrollX, dy = y + scrollY;
      sweep(prev[0], prev[1], x, y);
      burning = 0;
      var p = A.pieceAt(x, y);
      if (p && (p.clone || A.still0(p) || p.holes)) burnAt(p, x, y, dt);
      else if (!p && prevDoc && Math.hypot(dx - prevDoc[0], dy - prevDoc[1]) > 1) {
        var a = prevDoc;
        A.decals.draw(dx, dy, Math.hypot(dx - a[0], dy - a[1]) + 6, function (c) {
          c.lineCap = 'square'; c.strokeStyle = 'rgba(17,17,17,.82)'; c.lineWidth = 4;
          c.beginPath(); c.moveTo(Math.round(a[0]), Math.round(a[1])); c.lineTo(Math.round(dx), Math.round(dy)); c.stroke();
        });
      }
      trail.push({ x: dx, y: dy, t: 0 });
      prev = [x, y]; prevDoc = [dx, dy];
      for (i = 0; i < 2; i++) {
        var ang = Math.random() * 6.283, v = 120 + Math.random() * 280;
        A.particle({ x: dx, y: dy, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v - 100, g: 1100, ramp: HOT, size: A.PX, life: .2 + Math.random() * .3 });
      }
      A.sfx.loop('beam', 1); A.sfx.loop('sizzle', burning);
    },
    drawLo: function (c) {
      var i, k;
      c.lineCap = 'round';
      for (i = 1; i < trail.length; i++) {
        k = trail[i].t / .35; c.strokeStyle = HOT[Math.min(4, 1 + Math.floor(k * 4))]; c.lineWidth = k < .5 ? 8 : 4;
        c.beginPath(); c.moveTo(trail[i - 1].x, trail[i - 1].y); c.lineTo(trail[i].x, trail[i].y); c.stroke();
      }
      seams.forEach(function (s) {
        k = s.t / .5;
        c.strokeStyle = HOT[Math.min(4, Math.floor(k * 5))]; c.lineWidth = k < .3 ? 8 : 4;
        c.beginPath(); c.moveTo(s.a[0][0], s.a[0][1]); c.lineTo(s.a[1][0], s.a[1][1]); c.stroke();
      });
      hot.forEach(function (o) {
        k = o.t / .8; A.ring(c, o.ox + o.h[0], o.oy + o.h[1], o.h[2] + 2, k < .3 ? 6 : 4, HOT[Math.min(4, Math.floor(k * 5))]);
      });
      if (firing && A.p.down) {
        var o = origin(), x = A.p.x + scrollX, y = A.p.y + scrollY, j = Math.random() < .5;
        [[j ? 20 : 16, C.red], [10, C.orange], [j ? 5 : 4, C.white]].forEach(function (l) {
          c.strokeStyle = l[1]; c.lineWidth = l[0]; c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(x, y); c.stroke();
        });
        A.disc(c, x, y, j ? 18 : 14, C.orange); A.disc(c, x, y, j ? 10 : 8, C.white);
      }
    },
    draw: function (c) { if (!(firing && A.p.down)) A.drawHeld(c, gun, 36); }
  });
})();
