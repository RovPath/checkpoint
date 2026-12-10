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
