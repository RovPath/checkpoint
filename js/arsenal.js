(function () {
  var A = window.Arsenal = window.Arsenal || {};
  var cfg = A.cfg = Object.assign({ base: '', coupon: 'ЧЕКПОИНТ10', rewardAt: 25 }, window.ARSENAL_CFG || {});
  A.img = function (p) { return cfg.base + 'img/' + p; };
  A.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  A.tools = {}; A.order = []; A.cur = null;
  A.p = { x: -999, y: -999, down: false, mouse: true };
  A.PAL = { white: '#fffaf0', cream: '#cfc6b8', gold: '#f4b41b', orange: '#f47e1b', red: '#e6482e', dark: '#7a2a12', plum: '#472d3c', ink: '#111111', smoke: '#3b3236' };
  var $ = A.$ = function (s, r) { return (r || document).querySelector(s); };
  var root = document.documentElement, PX = A.PX = 4;

  var save = {};
  try { save = JSON.parse(localStorage.getItem('cp-arsenal') || '{}'); } catch (e) {}
  A.save = save;
  A.store = function () { try { localStorage.setItem('cp-arsenal', JSON.stringify(save)); } catch (e) {} };

  var bus = {};
  A.on = function (ev, fn) { (bus[ev] = bus[ev] || []).push(fn); };
  A.emit = function (ev, a) { (bus[ev] || []).forEach(function (fn) { fn(a); }); };
  A.sfx = function () {}; A.sfx.loop = function () {}; A.sfx.on = function () { return false; };

  A.tool = function (t) { A.tools[t.id] = t; A.order.push(t.id); };

  // ---------- UI shell ----------
  var ui = document.createElement('div'); ui.className = 'ars-ui';
  ui.innerHTML =
    '<canvas class="fx" aria-hidden="true"></canvas>' +
    '<div class="hb" data-hb hidden><p class="hb__name" data-hb-name></p><button class="hb__up" type="button" data-up hidden></button>' +
    '<div class="hb__row" data-hb-row></div></div>' +
    '<button class="reset" type="button" data-reset hidden><span>Вернуть сайт</span></button>' +
    '<p class="say" data-say role="status"></p><p class="toast" data-toast role="status"></p><i class="flash" data-flash></i>';
  document.body.appendChild(ui);
  A.ui = ui;
  var cv = $('canvas', ui), ctx = cv.getContext('2d'), DPR = Math.min(devicePixelRatio || 1, 2);
  // low-resolution layer: everything drawn here comes out as real pixels (PX css px each)
  var loCv = document.createElement('canvas'), lo = loCv.getContext('2d');
  function size() {
    cv.width = innerWidth * DPR; cv.height = innerHeight * DPR; cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    loCv.width = Math.ceil(innerWidth / PX) + 1; loCv.height = Math.ceil(innerHeight / PX) + 1;
  }
  size();
  var hb = $('[data-hb]', ui), resetBtn = $('[data-reset]', ui), sayEl = $('[data-say]', ui), toastEl = $('[data-toast]', ui), flashEl = $('[data-flash]', ui);

  function buildBar() {
    $('[data-hb-row]', ui).innerHTML = A.order.map(function (id, i) {
      return '<button class="hb__s" type="button" data-slot="' + id + '" aria-label="' + A.tools[id].name + '"><img class="px" alt="" width="40" height="40"><i class="hb__k">' + (i + 1) + '</i><i class="hb__bar"><b></b></i></button>';
    }).join('') + '<button class="hb__x hb__snd" type="button" data-sound aria-label="Звук"><img alt="" width="24" height="24"></button>' +
      '<button class="hb__x" type="button" data-put aria-label="Убрать оружие">×</button>';
    A.paintBar();
  }
  A.paintBar = function () {
    ui.querySelectorAll('[data-slot]').forEach(function (b) {
      var t = A.tools[b.dataset.slot];
      b.querySelector('img').src = t.icon();
      b.classList.toggle('is-on', A.cur === t.id);
      var pr = t.progress ? t.progress() : null, bar = b.querySelector('.hb__bar');
      bar.hidden = pr === null; if (pr !== null) bar.firstChild.style.width = Math.round(pr * 100) + '%';
    });
    var pk = A.tools.pickaxe, up = $('[data-up]', ui);
    up.hidden = !(pk && pk.canUp());
    if (!up.hidden) up.textContent = '↑ ' + pk.nextName();
    soundIcons();
    if (ars.open) A.dlgRender();
  };
  function soundIcons() {
    document.querySelectorAll('[data-sound]').forEach(function (b) {
      var on = A.sfx.on();
      b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Выключить звук' : 'Включить звук');
      var im = b.querySelector('img'); if (im) im.src = A.img('icons/' + (on ? 'volume' : 'volume-off') + '.svg');
      var tx = b.querySelector('span'); if (tx) tx.textContent = on ? 'Звук включён' : 'Звук выключен';
    });
  }

  var sayT, toastT, nameT;
  A.say = function (text, x, y) {
    sayEl.textContent = text; sayEl.style.left = Math.max(90, Math.min(innerWidth - 90, x)) + 'px'; sayEl.style.top = Math.max(60, y) + 'px'; sayEl.classList.add('is-on');
    clearTimeout(sayT); sayT = setTimeout(function () { sayEl.classList.remove('is-on'); }, 1400);
  };
  A.toast = function (text) {
    toastEl.textContent = text; toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3000);
  };
  A.flash = function (a, col) {
    if (A.still) return;
    flashEl.style.background = col || '#fffaf0';
    flashEl.animate([{ opacity: a || .6 }, { opacity: a || .6, offset: .3 }, { opacity: 0 }], { duration: 160, easing: 'steps(3)' });
  };
  var shakeEls = null;
  A.shake = function (px) {
    if (A.still) return;
    shakeEls = shakeEls || [].slice.call(document.querySelectorAll('body > section, main > section, body > footer, body > header')).concat(A.decals.box);
    var k = [];
    for (var i = 0; i < 6; i++) { var m = px * (1 - i / 6); k.push({ translate: Math.round((Math.random() - .5) * 2 * m) + 'px ' + Math.round((Math.random() - .5) * 2 * m) + 'px' }); }
    k.push({ translate: '0 0' });
    shakeEls.forEach(function (el) { el.animate(k, { duration: 300, easing: 'steps(7)' }); });
  };

  // ---------- equip ----------
  A.equip = function (id) {
    if (!A.tools[id]) return;
    if (A.cur && A.tools[A.cur].off) A.tools[A.cur].off();
    A.cur = id; A.p.down = false;
    pieces();
    root.classList.add('has-tool'); hb.hidden = false;
    var t = A.tools[id];
    if (t.on) t.on();
    var nm = $('[data-hb-name]', ui); nm.textContent = t.title ? t.title() : t.name; nm.classList.add('is-on');
    clearTimeout(nameT); nameT = setTimeout(function () { nm.classList.remove('is-on'); }, 1600);
    A.sfx('equip'); A.paintBar(); kick();
  };
  A.unequip = function () {
    if (A.cur && A.tools[A.cur].off) A.tools[A.cur].off();
    A.cur = null; A.p.down = false;
    root.classList.remove('has-tool'); hb.hidden = true; kick();
  };

  // ---------- decals: scorch, scars, ground tiles; document coords, canvases in 512 px bands ----------
  var BAND = 512;
  A.decals = {
    box: (function () { var d = document.createElement('div'); d.className = 'decals'; document.body.appendChild(d); return d; })(),
    bands: {},
    get: function (i) {
      var b = this.bands[i];
      if (!b) {
        var c = document.createElement('canvas'); c.width = document.documentElement.clientWidth; c.height = BAND;
        c.style.top = i * BAND + 'px'; this.box.appendChild(c);
        b = this.bands[i] = c.getContext('2d'); b.imageSmoothingEnabled = false;
      }
      return b;
    },
    draw: function (x, y, r, fn) {
      for (var i = Math.max(0, Math.floor((y - r) / BAND)); i <= Math.floor((y + r) / BAND); i++) {
        var c = this.get(i); c.save(); c.translate(0, -i * BAND); fn(c); c.restore();
      }
      A.damage();
    },
    clear: function (fade) {
      var old = [].slice.call(this.box.children);
      this.bands = {};
      old.forEach(function (c) {
        if (fade && !A.still) c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'steps(4)' }).onfinish = function () { c.remove(); };
        else c.remove();
      });
    }
  };
  // burn mark in the site's own halftone: 9 px grid, dots grow towards the centre
  A.halftone = function (x, y, R, k, col) {
    A.decals.draw(x, y, R, function (c) {
      c.fillStyle = col || 'rgba(17,17,17,.88)';
      var g = 9, x0 = Math.floor((x - R) / g) * g, y0 = Math.floor((y - R) / g) * g;
      for (var gx = x0; gx <= x + R; gx += g) for (var gy = y0; gy <= y + R; gy += g) {
        var d = Math.hypot(gx + 4.5 - x, gy + 4.5 - y) / R; if (d >= 1) continue;
        var r = Math.min(6.4, 6.4 * (k || 1) * Math.pow(1 - d, .55)); if (r < .8) continue;
        c.beginPath(); c.arc(gx + 4.5, gy + 4.5, r, 0, 7); c.fill();
      }
    });
  };

  // ---------- pieces: every object on the page that can be cut, burnt, thrown or swallowed ----------
  var SKIP = '.ars-ui,dialog,[data-arsenal],script,style,noscript,.sr,.decals,[data-solid],[aria-hidden="true"]:not(svg):not(img):not(.dots)';
  var LEAF = 'img,svg,input,button,select,textarea,.btn,label,.pc-w';
  var list = null, map = new WeakMap(), touched = new Set(), clones = [];
  function splitWords(el) {
    if (el.dataset.split) return; el.dataset.split = 1;
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      var f = document.createDocumentFragment();
      t.nodeValue.split(/([ \n\t]+)/).forEach(function (s) {
        if (!s) return;
        if (/^[ \n\t]+$/.test(s)) f.appendChild(document.createTextNode(s));
        else { var sp = document.createElement('span'); sp.className = 'pc-w'; sp.textContent = s; f.appendChild(sp); }
      });
      t.parentNode.replaceChild(f, t);
    });
  }
  function ownText(el) {
    for (var c = el.firstChild; c; c = c.nextSibling) if (c.nodeType === 3 && c.nodeValue.trim()) return true;
    return false;
  }
  function pieces() {
    if (list) return list;
    list = [];
    document.querySelectorAll('body > section h1, body > section h2, main > section h1, main > section h2').forEach(splitWords);
    document.querySelectorAll('body > header, body > section, main > section, body > footer').forEach(function (r) {
      (function walk(el) {
        for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
          if (c.matches(SKIP)) continue;
          var cs = getComputedStyle(c);
          if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          if (c.matches('.dots')) { add(c, r, 'panel'); walk(c); continue; }
          if (c.matches(LEAF) || (ownText(c) && !c.querySelector('div,p,ul,ol,h1,h2,h3,img,button,form'))) { add(c, r, 'leaf'); continue; }
          var bg = cs.backgroundColor, boxed = (bg && bg !== 'rgba(0, 0, 0, 0)') || parseFloat(cs.borderTopWidth) > 0;
          if (boxed && c.offsetWidth * c.offsetHeight < innerWidth * innerHeight * .3 && c.querySelector('img,p,h3,a,button')) add(c, r, 'panel');
          walk(c);
        }
      })(r);
    });
    return list;
  }
  function add(el, sec, kind) { var p = { el: el, sec: sec, kind: kind, heat: 0, gone: false, x: 0, y: 0, r: 0, s: 1, st: 0, sa: 0 }; list.push(p); map.set(el, p); return p; }
  A.pieces = pieces;
  // object under a point; withPanels: a card or a background block when no smaller object is there
  A.pieceAt = function (vx, vy, withPanels) {
    pieces();
    var el = document.elementFromPoint(vx, vy), panel = null;
    while (el && el !== document.body) {
      var p = map.get(el);
      if (p && !p.gone) { if (p.kind === 'leaf') return p; if (withPanels && !panel) panel = p; }
      el = el.parentElement;
    }
    return panel;
  };
  A.center = function (p) { var b = p.el.getBoundingClientRect(); return { x: b.left + b.width / 2 + scrollX - p.x, y: b.top + b.height / 2 + scrollY - p.y, w: b.width, h: b.height }; };
  A.still0 = function (p) { return !p.gone && !p.flying && !p.x && !p.y && !p.r && p.s === 1; };

  // copy of a piece laid exactly over it (for cut halves)
  A.twin = function (p) {
    var el = p.el, cl = el.cloneNode(true), cs = getComputedStyle(el);
    cl.removeAttribute('id'); cl.setAttribute('aria-hidden', 'true'); cl.setAttribute('tabindex', '-1');
    ['data-buy', 'data-arsenal', 'data-cart', 'name', 'for'].forEach(function (a) { cl.removeAttribute(a); });
    var s = cl.style;
    s.position = 'absolute'; s.margin = '0'; s.boxSizing = 'border-box';
    s.left = el.offsetLeft + 'px'; s.top = el.offsetTop + 'px'; s.width = el.offsetWidth + 'px'; s.height = el.offsetHeight + 'px';
    if (cs.display === 'inline') s.display = 'inline-block';
    el.after(cl);
    var q = add(cl, p.sec, 'leaf'); q.clone = true; clones.push(q); touched.add(q);
    return q;
  };

  // let a piece leave its box: unclip ancestors, lift above the following sections
  var unclipped = [];
  function lift(p) {
    if (p.lifted) return; p.lifted = true; touched.add(p);
    for (var a = p.el.parentElement; a && a !== document.body; a = a.parentElement) {
      if (a.dataset.unclip) continue;
      if (getComputedStyle(a).overflow !== 'visible') { a.dataset.unclip = 1; a.style.overflow = 'visible'; unclipped.push(a); }
    }
    if (getComputedStyle(p.el).position === 'static') p.el.style.position = 'relative';
    p.el.style.zIndex = 22;
  }
  A.lift = lift;
  function apply(p) {
    var t = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)';
    if (p.st) t += ' rotate(' + p.sa.toFixed(3) + 'rad) scale(' + (1 + p.st).toFixed(3) + ',' + (1 / (1 + p.st)).toFixed(3) + ') rotate(' + (-p.sa).toFixed(3) + 'rad)';
    p.el.style.transform = t + ' rotate(' + p.r.toFixed(1) + 'deg) scale(' + p.s.toFixed(3) + ')';
  }
  A.apply = apply;
  A.touch = function (p) { touched.add(p); A.damage(); };
  A.kill = function (p) {
    if (p.gone) return; p.gone = true; touched.add(p);
    p.el.style.visibility = 'hidden'; p.el.style.willChange = '';
    if (!p.clone) A.broke(1);
  };

  var bodies = [];
  A.fling = function (p, vx, vy, vr, gone) {
    if (p.gone || p.flying) return;
    if (A.still) { if (gone) A.kill(p); return; }
    lift(p); p.flying = true; p.el.style.willChange = 'transform';
    bodies.push({ p: p, vx: vx, vy: vy, vr: vr, gone: gone, t: 0 });
    A.damage(); kick();
  };
  A.move = function (p, fn) {
    if (p.gone || p.flying) return false;
    lift(p); p.flying = true; p.el.style.willChange = 'transform';
    bodies.push({ p: p, fn: fn, t: 0, kill: true }); A.damage(); kick(); return true;
  };
  function stepBodies(dt) {
    var H = innerHeight + scrollY;
    for (var i = bodies.length - 1; i >= 0; i--) {
      var b = bodies[i], p = b.p, done; b.t += dt;
      if (b.fn) done = b.fn(p, dt, b);
      else {
        if (b.gone) b.vy += 1800 * dt;
        if (!b.gone) { var d = Math.pow(.015, dt); b.vx *= d; b.vy *= d; b.vr *= d; }
        p.x += b.vx * dt; p.y += b.vy * dt; p.r += b.vr * dt;
        done = b.gone ? b.t > 2.2 : b.t > .45 && Math.abs(b.vx) + Math.abs(b.vy) < 25;
      }
      apply(p);
      if (done) {
        bodies.splice(i, 1); p.flying = false; p.el.style.willChange = '';
        if (b.gone || b.kill) A.kill(p);
      }
    }
  }

  // ---------- particles (pixel layer, document coords) ----------
  var parts = [];
  A.particle = function (o) {
    if (A.still || parts.length > 1200) return;
    o.t = 0; o.life = o.life || .8; o.g = o.g === undefined ? 900 : o.g; o.size = o.size || PX;
    parts.push(o); kick();
  };
  A.burst = function (x, y, cols, n, spread, power) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.283, v = (power || 260) * (.3 + Math.random());
      A.particle({ x: x + (Math.random() - .5) * (spread || 20), y: y + (Math.random() - .5) * (spread || 20), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 140,
        c: cols[i % cols.length], size: PX * (1 + (Math.random() * 2 | 0)), life: .5 + Math.random() * .6 });
    }
  };
  A.colorsOf = function (el) {
    var out = [];
    if (el.tagName !== 'IMG') out.push(getComputedStyle(el).color);
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      var bg = getComputedStyle(n).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)') { out.push(bg); break; }
    }
    if (el.tagName === 'IMG') {
      try {
        var c = document.createElement('canvas'); c.width = c.height = 6; var x = c.getContext('2d'); x.drawImage(el, 0, 0, 6, 6);
        var d = x.getImageData(0, 0, 6, 6).data;
        for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 120) out.push('rgb(' + d[i] + ',' + d[i + 1] + ',' + d[i + 2] + ')');
      } catch (e) {}
    }
    return out.length ? out : ['#888'];
  };

  // effects drawn on the pixel layer in document coords; fn(lo, dt) returns false when finished
  var fx = [], tops = [];
  A.fx = function (fn) { fx.push(fn); kick(); };
  // sprites drawn at full resolution in viewport coords (placed bombs); fn(ctx) returns false when finished
  A.top = function (fn) { tops.push(fn); kick(); };

  // ---------- frame loop: sleeps when nothing moves and no weapon is in hand ----------
  var raf = 0, last = 0, freeze = 0;
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }
  A.kick = kick;
  A.hitstop = function (ms) { freeze = performance.now() + ms; };
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    if (now < freeze) dt = 0;
    var t = A.cur && A.tools[A.cur];
    if (t && t.frame) t.frame(dt, now);
    stepBodies(dt);
    lo.setTransform(1, 0, 0, 1, 0, 0); lo.clearRect(0, 0, loCv.width, loCv.height);
    lo.setTransform(1 / PX, 0, 0, 1 / PX, -scrollX / PX, -scrollY / PX);
    for (var i = fx.length - 1; i >= 0; i--) if (fx[i](lo, dt) === false) fx.splice(i, 1);
    for (i = parts.length - 1; i >= 0; i--) {
      var q = parts[i]; q.t += dt;
      if (q.t >= q.life) { parts.splice(i, 1); continue; }
      q.vy += q.g * dt; if (q.drag) { var d = Math.pow(q.drag, dt); q.vx *= d; q.vy *= d; }
      q.x += q.vx * dt; q.y += q.vy * dt;
      var k = 1 - q.t / q.life;
      lo.globalCompositeOperation = q.glow ? 'lighter' : 'source-over';
      lo.fillStyle = q.ramp ? q.ramp[Math.min(q.ramp.length - 1, Math.floor((1 - k) * q.ramp.length))] : q.c;
      var s = q.shrink ? Math.max(PX, Math.round(q.size * k / PX) * PX) : q.size;
      if (k > .25 || Math.floor(q.t * 30) % 2) lo.fillRect(Math.round(q.x / PX) * PX - s / 2, Math.round(q.y / PX) * PX - s / 2, s, s);
    }
    lo.globalCompositeOperation = 'source-over';
    if (t && t.drawLo) t.drawLo(lo);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.imageSmoothingEnabled = false;
    var ox = -(scrollX % PX), oy = -(scrollY % PX);
    ctx.drawImage(loCv, ox, oy, loCv.width * PX, loCv.height * PX);
    ctx.imageSmoothingEnabled = false;
    for (i = tops.length - 1; i >= 0; i--) if (tops[i](ctx) === false) tops.splice(i, 1);
    if (t && t.draw && A.p.x > -900) t.draw(ctx);
    if (t || fx.length || tops.length || parts.length || bodies.length) raf = requestAnimationFrame(frame);
    else raf = 0;
  }
  var swingT = 0;
  A.swing = function () { swingT = performance.now(); };
  A.drawHeld = function (c, img, size) {
    if (!img.complete || !A.p.mouse) return;
    var k = Math.max(0, 1 - (performance.now() - swingT) / 160);
    c.save(); c.imageSmoothingEnabled = false;
    c.translate(A.p.x + 6, A.p.y + 4); c.rotate(-k * .9);
    c.drawImage(img, 0, 0, size, size); c.restore();
  };
  A.image = function (src) { var i = new Image(); i.src = src; return i; };
  // filled pixel circle / ring on the pixel layer
  A.disc = function (c, x, y, r, col) { if (r <= 0) return; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  A.ring = function (c, x, y, r, w, col) { if (r <= 0) return; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };

  // ---------- damage, score, reward ----------
  var broken = 0;
  A.damage = function () { resetBtn.hidden = false; };
  A.broke = function (n) {
    broken += n; A.damage();
    if (!save.prize && broken >= cfg.rewardAt) A.reward('ruin');
  };
  A.reward = function (why) {
    if (save.prize) return; save.prize = why; A.store();
    var l = $('#loot'); if (!l) return;
    $('[data-loot-img]', l).src = why === 'gold' ? A.img('mc/t-deep-gold.png') : A.img('ars/bomb-2x.png');
    $('[data-loot-title]', l).textContent = why === 'gold' ? 'Золото!' : 'Сайт сломан!';
    setTimeout(function () { A.p.down = false; A.emit('pause'); A.sfx('reward'); l.showModal(); }, 600);
  };

  // ---------- repair: everything flies back ----------
  A.repair = function () {
    A.p.down = false; A.emit('pause');
    bodies.length = 0; parts.length = 0; fx.length = 0; tops.length = 0;
    clones.forEach(function (q) { q.el.remove(); map.delete(q.el); touched.delete(q); });
    if (list) list = list.filter(function (q) { return !q.clone; });
    clones = [];
    var i = 0;
    touched.forEach(function (p) {
      var el = p.el, from = el.style.transform || 'none', wasGone = p.gone;
      p.gone = false; p.flying = false; p.heat = 0; p.lifted = false; p.x = p.y = p.r = p.st = p.sa = 0; p.s = 1; p.holes = null;
      el.style.visibility = ''; el.style.willChange = ''; el.style.clipPath = ''; el.style.maskImage = el.style.webkitMaskImage = '';
      el.style.maskComposite = el.style.webkitMaskComposite = '';
      var done = function () { el.style.transform = ''; el.style.zIndex = ''; el.style.position = ''; };
      if (A.still) { done(); return; }
      el.style.transform = '';
      el.animate(wasGone ? [{ transform: 'scale(0)', opacity: 0 }, { transform: 'none', opacity: 1 }] : [{ transform: from }, { transform: 'none' }],
        { duration: 420, delay: Math.min(500, (i++ % 40) * 12), easing: 'cubic-bezier(.2,1.4,.4,1)', fill: 'backwards' }).onfinish = done;
    });
    touched.clear();
    unclipped.forEach(function (a) { a.style.overflow = ''; delete a.dataset.unclip; }); unclipped = [];
    A.decals.clear(true);
    A.emit('repair'); A.sfx('repair');
    broken = 0; resetBtn.hidden = true; kick();
  };
  A.reset = function () { A.unequip(); A.repair(); };

  // ---------- input ----------
  function inUi(t) { return t.closest && t.closest('.ars-ui button,dialog,[data-arsenal]'); }
  addEventListener('pointerdown', function (e) {
    A.p.mouse = e.pointerType === 'mouse'; A.p.x = e.clientX; A.p.y = e.clientY;
    if (!A.cur || e.button !== 0 || inUi(e.target)) return;
    if (A.p.mouse) e.preventDefault();
    A.p.down = true; var t = A.tools[A.cur]; if (t.down) t.down(e); kick();
  });
  addEventListener('pointermove', function (e) {
    A.p.mouse = e.pointerType === 'mouse'; A.p.x = e.clientX; A.p.y = e.clientY;
    if (A.cur) { var t = A.tools[A.cur]; if (t.move) t.move(e); kick(); }
  }, { passive: true });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (ev) {
    addEventListener(ev, function () { if (!A.p.down) return; A.p.down = false; var t = A.cur && A.tools[A.cur]; if (t && t.up) t.up(); });
  });
  document.addEventListener('mouseleave', function () { A.p.x = -999; kick(); });
  document.addEventListener('click', function (e) { if (A.cur && !inUi(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
  ['dragstart', 'selectstart', 'contextmenu'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (A.cur && !inUi(e.target)) e.preventDefault(); }); });
  addEventListener('keydown', function (e) {
    if (e.target.closest && e.target.closest('input,textarea,select') || document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape' && A.cur) A.unequip();
    var n = +e.key; if (A.cur && n >= 1 && n <= A.order.length) A.equip(A.order[n - 1]);
  });
  var rw, lastW = innerWidth;
  addEventListener('resize', function () {
    size(); kick();
    clearTimeout(rw); rw = setTimeout(function () { if (innerWidth !== lastW) { lastW = innerWidth; A.repair(); list = null; shakeEls = null; } }, 250);
  });
  addEventListener('scroll', function () { if (A.cur || parts.length || fx.length) kick(); }, { passive: true });
  document.addEventListener('visibilitychange', function () { if (document.hidden) { A.p.down = false; A.emit('pause'); } });

  function toggleSound() { A.sfx.set(!A.sfx.on()); soundIcons(); A.sfx('equip'); }
  ui.addEventListener('click', function (e) {
    var s = e.target.closest('[data-slot]'); if (s) { A.equip(s.dataset.slot); return; }
    if (e.target.closest('[data-put]')) A.unequip();
    if (e.target.closest('[data-sound]')) toggleSound();
    if (e.target.closest('[data-reset]')) A.reset();
    if (e.target.closest('[data-up]')) A.tools.pickaxe.upgrade();
  });

  // ---------- arsenal dialog ----------
  var ars = $('#arsenal'), sel = save.sel || 'blaster';
  A.dlgRender = function () {
    if (!A.tools[sel]) sel = A.order[0];
    var t = A.tools[sel];
    $('[data-inv]', ars).innerHTML = A.order.map(function (id) {
      var x = A.tools[id];
      return '<li><button type="button" role="option" data-pick="' + id + '" aria-selected="' + (id === sel) + '"><img class="px" src="' + x.icon() + '" width="48" height="48" alt=""><span>' + x.short + '</span></button></li>';
    }).join('') + new Array(9 - A.order.length).join('<li aria-hidden="true"></li>');
    $('[data-big]', ars).src = t.icon();
    $('[data-name]', ars).textContent = t.title ? t.title() : t.name;
    $('[data-desc]', ars).textContent = t.desc();
    $('[data-stats]', ars).innerHTML = t.stats().map(function (s) { return '<dt>' + s[0] + '</dt><dd>' + s[1] + '</dd>'; }).join('');
    var up = $('[data-dlg-up]', ars), pk = A.tools.pickaxe;
    up.hidden = !(sel === 'pickaxe' && pk.nextName());
    if (!up.hidden) { up.disabled = !pk.canUp(); up.textContent = 'Улучшить · ' + pk.costText(); }
    soundIcons();
  };
  A.open = function () { A.emit('pause'); A.dlgRender(); ars.showModal(); };
  ars.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pick]');
    if (b) { sel = b.dataset.pick; save.sel = sel; A.store(); A.sfx('equip'); A.dlgRender(); return; }
    if (e.target.closest('[data-take]')) { ars.close(); A.equip(sel); return; }
    if (e.target.closest('[data-dlg-up]')) { A.tools.pickaxe.upgrade(); return; }
    if (e.target.closest('[data-sound]')) { toggleSound(); return; }
    if (e.target.closest('[data-close]') || e.target === ars) ars.close();
  });
  var loot = $('#loot');
  loot.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy]');
    if (btn) {
      var span = btn.querySelector('span');
      (navigator.clipboard ? navigator.clipboard.writeText(cfg.coupon) : Promise.reject()).then(function () { span.textContent = 'Скопировано'; }, function () { span.textContent = cfg.coupon; });
      return;
    }
    if (e.target.closest('[data-close]') || e.target === loot) loot.close();
  });
  A.ready = function () { buildBar(); };
})();
(function () {
  var A = window.Arsenal, save = A.save;
  var ac = null, out = null, noiseBuf = null, on = save.sound !== false, lastAt = {}, loops = {};
  function ctx() {
    if (!ac) {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      ac = new C(); out = ac.createGain(); out.gain.value = .32;
      var comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }
  function env(g, t, a, dur, vol) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0008, t + dur); }
  function tone(type, f0, f1, dur, vol, delay) {
    var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    env(g, t, .004, dur, vol); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .05);
  }
  function noise(dur, vol, f0, f1, kind, q, delay) {
    var t = ac.currentTime + (delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = kind || 'lowpass'; f.Q.value = q || 1;
    f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    env(g, t, .003, dur, vol); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + .05);
  }
  var SND = {
    equip: [30, function () { tone('square', 660, 990, .05, .12); }],
    hit: [60, function () { noise(.05, .35, 2400, 900, 'bandpass', 1.5); tone('square', 160, 90, .04, .1); }],
    'break': [40, function () { noise(.16, .5, 3000, 300); tone('square', 200, 55, .12, .16); }],
    cut: [70, function () { tone('sawtooth', 1800, 260, .14, .16); noise(.09, .25, 5000, 1500, 'highpass'); }],
    crumble: [60, function () { noise(.25, .4, 1800, 200); tone('triangle', 140, 50, .2, .18); }],
    fuse: [90, function () { tone('square', 1320, 1320, .025, .06); }],
    place: [40, function () { tone('square', 220, 180, .06, .14); noise(.04, .2, 1200, 600); }],
    boom: [80, function () {
      noise(1.1, 1, 4000, 70); tone('sine', 110, 28, .7, .9); tone('square', 80, 30, .35, .25);
      noise(.5, .35, 900, 120, 'lowpass', 1, .12);
    }],
    hole: [200, function () { tone('sine', 70, 32, 3.4, .55); tone('sawtooth', 50, 40, 3.2, .06); noise(3.2, .18, 200, 2200, 'bandpass', 4); }],
    gulp: [70, function () { tone('square', 900 + Math.random() * 400, 120, .09, .07); }],
    pop: [100, function () { tone('square', 120, 1400, .12, .2); noise(.3, .5, 3000, 200); }],
    up: [200, function () { [523, 659, 784, 1046].forEach(function (f, i) { tone('square', f, f, .09, .12, i * .07); }); }],
    reward: [300, function () { tone('square', 988, 988, .08, .14); tone('square', 1319, 1319, .35, .14, .08); }],
    repair: [300, function () { [262, 330, 392, 523, 659].forEach(function (f, i) { tone('triangle', f, f, .12, .16, i * .05); }); noise(.4, .12, 300, 4000, 'bandpass', 2); }],
    deny: [250, function () { tone('square', 200, 150, .12, .1); }]
  };
  A.sfx = function (name) {
    if (!on || !SND[name]) return;
    var now = performance.now(); if (now - (lastAt[name] || 0) < SND[name][0]) return; lastAt[name] = now;
    if (!ctx()) return; SND[name][1]();
  };
  // continuous sounds: beam hum and sizzle; level 0 stops
  A.sfx.loop = function (name, level) {
    var L = loops[name];
    if (!on || !level) { if (L) { L.g.gain.setTargetAtTime(0, ac.currentTime, .03); } return; }
    if (!ctx()) return;
    if (!L) {
      L = loops[name] = { g: ac.createGain() }; L.g.gain.value = 0; L.g.connect(out);
      if (name === 'beam') {
        var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400; f.connect(L.g);
        [110, 165.5, 221].forEach(function (hz) { var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz; o.connect(f); o.start(); });
        var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 9; lg.gain.value = 300; lfo.connect(lg); lg.connect(f.frequency); lfo.start();
      } else {
        var s = ac.createBufferSource(), bf = ac.createBiquadFilter(); s.buffer = noiseBuf; s.loop = true; bf.type = 'bandpass'; bf.frequency.value = 3200; bf.Q.value = .8;
        s.connect(bf); bf.connect(L.g); s.start();
      }
    }
    L.g.gain.setTargetAtTime(level * (name === 'beam' ? .07 : .2), ac.currentTime, .03);
  };
  A.sfx.on = function () { return on; };
  A.sfx.set = function (v) { on = v; save.sound = v; A.store(); if (!v) Object.keys(loops).forEach(function (k) { A.sfx.loop(k, 0); }); };
  A.on('pause', function () { Object.keys(loops).forEach(function (k) { A.sfx.loop(k, 0); }); });
})();
(function () {
  var A = window.Arsenal, T = 48, save = A.save;
  var TIERS = [
    { id: 'wood', name: 'Деревянная кирка', area: 1, areaText: '1 блок', speed: 1.4, layers: 1, cost: null },
    { id: 'stone', name: 'Каменная кирка', area: 2, areaText: '4 блока', speed: 2, layers: 1, cost: ['stone', 10] },
    { id: 'iron', name: 'Железная кирка', area: 3, areaText: '9 блоков', speed: 2.8, layers: 1, cost: ['iron', 6] },
    { id: 'diamond', name: 'Алмазная кирка', area: 5, areaText: '21 блок, 2 слоя', speed: 4, layers: 2, cost: ['diamond', 3] }
  ];
  var GEN = { stone: 'камня', iron: 'железа', diamond: 'алмазов' };
  var LAYER = {
    site: { h: .45, tier: 0, drop: 'site' }, dirt: { h: .35, tier: 0 }, grass: { h: .35, tier: 0 }, gravel: { h: .4, tier: 0 },
    stone: { h: .8, tier: 0, drop: 'stone' }, coal: { h: .9, tier: 0, drop: 'stone' }, iron: { h: 1.1, tier: 1, drop: 'iron' },
    deep: { h: 1.3, tier: 2 }, 'deep-gold': { h: 1.5, tier: 2, drop: 'gold' }, 'deep-diamond': { h: 1.6, tier: 2, drop: 'diamond' },
    bedrock: { h: 0, tier: 99 }
  };
  var NEED = ['', 'Нужна каменная кирка', 'Нужна железная кирка'];
  var pk = save.pk = save.pk || { tier: 0, bag: { site: 0, stone: 0, iron: 0, gold: 0, diamond: 0 } };
  var bag = pk.bag, world = {};
  var tex = {}, held = {}, crackImg = A.image(A.img('mc/crack.png'));
  Object.keys(LAYER).forEach(function (k) { if (k !== 'site') tex[k] = A.image(A.img('mc/t-' + k + '.png')); });
  TIERS.forEach(function (t) { held[t.id] = A.image(A.img('mc/pk-' + t.id + '.png')); });
  var tier = function () { return TIERS[pk.tier]; };

  function rnd(c, r, s) { var x = Math.sin(c * 127.1 + r * 311.7 + s * 74.7) * 43758.5453; return x - Math.floor(x); }
  function stack(c, r) {
    var v = rnd(c, r, 1), top;
    if (r < 2) top = 'dirt'; else if (r === 2) top = 'grass';
    else if (r < 5) top = v < .45 ? 'dirt' : 'stone';
    else top = v < .12 ? 'iron' : v < .2 ? 'coal' : v < .25 ? 'gravel' : 'stone';
    var w = rnd(c, r, 2);
    return ['site', top, w < .06 ? 'deep-gold' : w < .13 ? 'deep-diamond' : 'deep', 'bedrock'];
  }
  function cell(c, r) { var k = c + ',' + r; return world[k] || (world[k] = { c: c, r: r, k: k, d: 0, layers: stack(c, r) }); }
  function top(w) { return w.layers[w.d]; }
  function onSite(c, r) {
    var x = c * T + T / 2 - scrollX, y = r * T + T / 2 - scrollY;
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return 'off';
    var el = document.elementFromPoint(x, y);
    if (!el) return null;
    if (el.closest('.ars-ui')) return 'ui';
    if (el.closest('body > header')) return 'hdr';
    return el.closest('body > section, main > section, body > footer') ? el : null;
  }
  function breakable(w) {
    if (w.d === 0) { var s = onSite(w.c, w.r); return !!s && typeof s !== 'string'; }
    return LAYER[top(w)].tier <= pk.tier;
  }
  function paint(w) {
    var x = w.c * T, y = w.r * T, im = tex[top(w)];
    A.decals.draw(x, y + T / 2, T, function (c) {
      if (im.complete) c.drawImage(im, x, y, T, T);
      if (w.d >= 2) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(x, y, T, T); }
    });
  }
  function shape(n, c, r) {
    var out = [], i, j;
    if (n === 1) return [[c, r]];
    if (n === 2) return [[c, r], [c + 1, r], [c, r + 1], [c + 1, r + 1]];
    if (n === 3) { for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) out.push([c + i, r + j]); return out; }
    for (i = -2; i <= 2; i++) for (j = -2; j <= 2; j++) if (Math.abs(i) + Math.abs(j) < 4) out.push([c + i, r + j]);
    return out;
  }
  var GC = { dirt: ['#a8693f', '#8a5434'], grass: ['#38c86b', '#a8693f'], gravel: ['#9aa6a6', '#c4cdcd'],
    stone: ['#8d9a9b', '#a7b3b3', '#6f7a7b'], coal: ['#8d9a9b', '#333'], iron: ['#8d9a9b', '#d08a4a'], deep: ['#3d4646', '#556060'],
    'deep-gold': ['#3d4646', '#f4c020'], 'deep-diamond': ['#3d4646', '#7fe3f0'] };

  function canUp() { var n = TIERS[pk.tier + 1]; return !!n && bag[n.cost[0]] >= n.cost[1]; }
  function upgrade() {
    if (!canUp()) return;
    var n = TIERS[pk.tier + 1]; bag[n.cost[0]] -= n.cost[1]; pk.tier++; A.store(); A.sfx('up');
    A.toast(n.name + ': ' + n.areaText + ' за удар');
    if (A.cur === 'pickaxe') A.equip('pickaxe'); else A.paintBar();
  }

  function hit(area) {
    var t = tier(), got = {}, n = 0, wasUp = canUp();
    area.forEach(function (w) {
      for (var i = 0; i < t.layers; i++) {
        if (!breakable(w)) break;
        var name = top(w), drop = LAYER[name].drop, cx = w.c * T + T / 2, cy = w.r * T + T / 2;
        if (w.d === 0) { var el = onSite(w.c, w.r); A.burst(cx, cy, el && el.nodeType ? A.colorsOf(el) : ['#888'], area.length > 4 ? 4 : 10, T * .7, 200); }
        else A.burst(cx, cy, GC[name] || GC.stone, area.length > 4 ? 4 : 10, T * .7, 200);
        w.d++; paint(w); n++;
        if (drop) { bag[drop]++; got[drop] = (got[drop] || 0) + 1; }
      }
    });
    if (!n) return;
    A.swing(); A.sfx('break'); if (pk.tier === 3) A.shake(5);
    A.store(); A.paintBar();
    if (got.gold) A.reward('gold');
    if (got.diamond) A.toast('Алмаз! Всего: ' + bag.diamond);
    if (!wasUp && canUp()) A.toast('Хватает на ' + TIERS[pk.tier + 1].name.toLowerCase() + ' — кнопка над панелью');
  }

  var dig = null, idle = 0, told = false;
  function aim() {
    var c = Math.floor((A.p.x + scrollX) / T), r = Math.floor((A.p.y + scrollY) / T);
    return { w: cell(c, r), area: shape(tier().area, c, r).map(function (p) { return cell(p[0], p[1]); }) };
  }
  function blocked(w) {
    if (w.d === 0) return onSite(w.c, w.r) === 'hdr' ? 'Шапку не сломать' : null;
    if (top(w) === 'bedrock') return 'Бедрок. Глубже никак';
    return NEED[LAYER[top(w)].tier] || null;
  }

  A.on('repair', function () { world = {}; dig = null; });
  A.tool({
    id: 'pickaxe', name: 'Кирка', short: 'Кирка',
    title: function () { return tier().name; },
    icon: function () { return A.img('mc/pk-' + tier().id + '.png'); },
    desc: function () { return 'Рубит сайт блоками. Под сайтом земля и камень, глубже сланец с золотом и алмазами. Добытое идёт на улучшение кирки.'; },
    stats: function () {
      var n = TIERS[pk.tier + 1];
      return [['За удар', tier().areaText], ['Добыто', 'камень ' + bag.stone + ' · железо ' + bag.iron + ' · алмазы ' + bag.diamond],
        ['Дальше', n ? n.name + ', ' + n.cost[1] + ' ' + GEN[n.cost[0]] : 'максимум']];
    },
    progress: function () { var n = TIERS[pk.tier + 1]; return n ? Math.min(1, bag[n.cost[0]] / n.cost[1]) : null; },
    canUp: canUp, upgrade: upgrade,
    nextName: function () { var n = TIERS[pk.tier + 1]; return n ? n.name : ''; },
    costText: function () { var n = TIERS[pk.tier + 1]; return n ? Math.min(bag[n.cost[0]], n.cost[1]) + '/' + n.cost[1] + ' ' + GEN[n.cost[0]] : ''; },
    down: function () {
      var w = aim().w; dig = null;
      if (!breakable(w)) { var m = blocked(w); if (m) A.say(m, A.p.x, A.p.y - 20); A.sfx('deny'); told = true; idle = performance.now(); }
      else { told = false; idle = 0; }
    },
    up: function () { dig = null; },
    off: function () { dig = null; },
    frame: function (dt, now) {
      if (!A.p.down) return;
      var a = aim();
      if (!dig || dig.k !== a.w.k) {
        if (breakable(a.w)) {
          var list = a.area.filter(breakable);
          dig = { k: a.w.k, area: list, p: 0, time: LAYER[top(a.w)].h / tier().speed }; idle = 0; told = false;
        } else {
          dig = null; if (!idle) idle = now;
          if (!told && now - idle > 1000) { var m = blocked(a.w); if (m) A.say(m, A.p.x, A.p.y - 20); told = true; }
        }
        return;
      }
      dig.p += dt / dig.time; dig.sw = (dig.sw || 0) + dt;
      if (dig.sw > .22) { dig.sw = 0; A.swing(); A.sfx('hit'); }
      if (dig.p >= 1) { var area = dig.area; dig = null; hit(area); }
    },
    draw: function (c) {
      var a = aim(), sx = scrollX, sy = scrollY;
      if (breakable(a.w)) {
        var cs = a.area.map(function (w) { return w.c; }), rs = a.area.map(function (w) { return w.r; });
        var c0 = Math.min.apply(0, cs), r0 = Math.min.apply(0, rs);
        c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = 2;
        c.strokeRect(c0 * T - sx + 1, r0 * T - sy + 1, (Math.max.apply(0, cs) - c0 + 1) * T - 2, (Math.max.apply(0, rs) - r0 + 1) * T - 2);
        c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1;
        c.strokeRect(c0 * T - sx + 3, r0 * T - sy + 3, (Math.max.apply(0, cs) - c0 + 1) * T - 6, (Math.max.apply(0, rs) - r0 + 1) * T - 6);
      }
      if (dig && crackImg.complete) {
        var st = Math.min(9, Math.floor(dig.p * 10));
        c.imageSmoothingEnabled = false;
        dig.area.forEach(function (w) { c.drawImage(crackImg, st * 24, 0, 24, 24, w.c * T - sx, w.r * T - sy, T, T); });
      }
      A.drawHeld(c, held[tier().id], 32);
    }
  });
})();
(function () {
  var A = window.Arsenal, C = A.PAL;
  var gun = A.image(A.img('ars/blaster-2x.png'));
  var HOT = [C.white, C.gold, C.orange, C.red, C.dark];
  var firing = false, prev = null, prevDoc = null, tracks = new Map(), hot = [], trail = [], seams = [], burning = 0, MAXH = 24;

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
    var now = performance.now();
    if (h && Math.hypot(h[0] - lx, h[1] - ly) < 9) {
      h[2] = Math.min(cap, h[2] + dt * 34);
      if (now - (p.maskT || 0) < 60) { burning = 1; return; }
    } else {
      if (p.holes.length >= MAXH) { crumble(p, R); return; }
      h = [lx, ly, 5]; p.holes.push(h);
      hot.push({ p: p, h: h, ox: R.left + scrollX, oy: R.top + scrollY, t: 0 });
    }
    hot.forEach(function (o) { if (o.h === h) o.t = 0; });
    p.maskT = now; mask(p); A.touch(p); burning = 1;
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
    var d = Math.hypot(bx - ax, by - ay), n = Math.min(24, Math.max(1, Math.ceil(d / 14))), seen = new Set();
    for (var i = 0; i <= n; i++) {
      var x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n, p = A.pieceAt(x, y, true);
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
      var p = A.pieceAt(x, y, true);
      if (p && (p.clone || A.still0(p) || p.holes)) burnAt(p, x, y, dt);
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
(function () {
  var A = window.Arsenal, C = A.PAL;
  var img = A.image(A.img('ars/hole.png')), LIFE = 3.4, live = [];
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
    draw: function (c) { A.drawHeld(c, img, 32); }
  });
})();
