(function () {
  var T = 48, IMG = 'img/mc/';
  var TOOLS = {
    'pick-bronze': { name: 'Бронзовая кирка', desc: 'Медленная, зато ломает всё: кнопки, текст, фото и камень.', best: 'Камень', m: { img: 1, btn: 1.2, text: 1, bg: 1, stone: 1.2, ore: 1, dirt: 1 } },
    'pick-iron': { name: 'Железная кирка', desc: 'Рабочая лошадка. Добывает руду под сайтом.', best: 'Камень, руда', m: { img: 1.6, btn: 2, text: 1.6, bg: 1.6, stone: 2, ore: 2, dirt: 1.6 } },
    'pick-gold': { name: 'Золотая кирка', desc: 'Самая быстрая. Как и положено, самая бесполезная в хозяйстве.', best: 'Всё и сразу', m: { img: 3, btn: 3.6, text: 3, bg: 3, stone: 3.6, ore: 3, dirt: 3 } },
    'pick-diamond': { name: 'Алмазная кирка', desc: 'Ломает сайт быстро и аккуратно. Руда под сайтом — её.', best: 'Камень, руда', m: { img: 2.4, btn: 2.8, text: 2.4, bg: 2.4, stone: 2.8, ore: 2.8, dirt: 2.4 } },
    'axe': { name: 'Топор', desc: 'Рубит картинки и карточки. Камень не любит.', best: 'Фото', m: { img: 4, btn: 1.2, text: 1, bg: 1.6, stone: .5, ore: 0, dirt: 1 } },
    'shovel': { name: 'Лопата', desc: 'Снимает текст слоями и копает землю. Руду не берёт.', best: 'Текст, земля', m: { img: 1, btn: .6, text: 4, bg: 2.4, stone: .4, ore: 0, dirt: 4 } },
    'sword': { name: 'Меч', desc: 'Сайт мечом не ломают. Но держать его в руке приятно.', best: 'Ничего', m: {} }
  };
  var HARD = { img: 0.9, btn: 1.1, text: 0.6, bg: 0.45, stone: 1.5, ore: 2.2, dirt: 0.8 };
  var CODE = 'ЧЕКПОИНТ10';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var ars = $('#arsenal'), loot = $('#loot'), hud = $('[data-hud]'), say = $('[data-say]'), sel = $('[data-sel]'), crack = $('[data-crack]');
  if (!ars) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pick = 'pick-diamond', tool = null, count = 0, goldFound = false;
  var world = {};          // "c,r" -> {s: 1 ground shown | 2 dug out, g: ground type, el: tile node}
  var holes = new Map();   // section -> array of [x, y] local tile corners
  var under = document.createElement('div'); under.className = 'under'; document.body.prepend(under);
  var secs = [].slice.call(document.querySelectorAll('body > section, body > footer'));

  function bar(n) { var s = ''; for (var i = 0; i < 5; i++) s += i < n ? '■' : '□'; return s; }
  function show(id) {
    pick = id; var t = TOOLS[id];
    ars.querySelectorAll('[data-tool]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tool === id); });
    $('[data-big]', ars).src = IMG + id + '.png';
    $('[data-name]', ars).textContent = t.name;
    $('[data-desc]', ars).textContent = t.desc;
    $('[data-spd]', ars).textContent = bar(Math.round((t.m.bg || 0) * 1.4));
    $('[data-best]', ars).textContent = t.best;
  }
  function equip(id) {
    tool = id;
    document.documentElement.style.cursor = 'url(' + IMG + 'cur-' + id + '.png) 24 6, crosshair';
    document.documentElement.classList.add('has-tool');
    $('[data-hud-img]').src = IMG + id + '.png';
    $('[data-hud-name]').textContent = TOOLS[id].name;
    hud.hidden = false;
  }
  function unequip() {
    stop(); tool = null; sel.hidden = true;
    document.documentElement.style.cursor = ''; document.documentElement.classList.remove('has-tool'); hud.hidden = true;
  }
  var sayT;
  function talk(text, x, y) {
    say.textContent = text; say.style.left = x + 'px'; say.style.top = y + 'px'; say.classList.add('is-on');
    clearTimeout(sayT); sayT = setTimeout(function () { say.classList.remove('is-on'); }, 1300);
  }

  function rnd(c, r) { var x = Math.sin(c * 127.1 + r * 311.7) * 43758.5453; return x - Math.floor(x); }
  var goldAt = null;
  function ground(c, r) {
    if (!goldAt) { var h = $('.hero h1').getBoundingClientRect(); goldAt = [Math.floor((h.left + scrollX + h.width * 0.45) / T), Math.floor((h.top + scrollY + h.height * 0.5) / T)]; }
    if (c === goldAt[0] && r === goldAt[1]) return 'gold';
    if (r < 3) return r === 2 ? 'grass' : 'dirt';
    var v = rnd(c, r);
    if (r < 5) return v < .5 ? 'dirt' : 'stone';
    return v < .03 ? 'gold' : v < .045 ? 'diamond' : v < .09 ? 'iron' : v < .15 ? 'coal' : v < .2 ? 'gravel' : 'stone';
  }
  function matOfGround(g) { return g === 'dirt' || g === 'grass' || g === 'gravel' ? 'dirt' : g === 'stone' ? 'stone' : 'ore'; }

  function siteAt(cx, cy) {
    var el = document.elementFromPoint(cx, cy);
    if (!el || el === document.documentElement || el === document.body || el.classList.contains('under') || el.closest('.under')) return null;
    if (el.closest('.hdr')) return { bedrock: true };
    if (el.closest('.hud,dialog')) return null;
    var sec = el.closest('body > section, body > footer'); if (!sec) return null;
    var mat = el.tagName === 'IMG' ? 'img' : el.closest('button,.btn,input,select,textarea') ? 'btn'
      : (el.childNodes.length && [].some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); })) ? 'text' : 'bg';
    return { el: el, sec: sec, mat: mat };
  }
  function tileAt(px, py) { return { c: Math.floor(px / T), r: Math.floor(py / T) }; }
  function target(cx, cy) {
    var t = tileAt(cx + scrollX, cy + scrollY), k = t.c + ',' + t.r, w = world[k];
    if (w) return { c: t.c, r: t.r, k: k, w: w, mat: w.s === 1 ? matOfGround(w.g) : null };
    var s = siteAt(cx, cy);
    if (s && s.bedrock) return { c: t.c, r: t.r, k: k, bedrock: true };
    if (!s) return null;
    return { c: t.c, r: t.r, k: k, site: s, mat: s.mat };
  }

  function cut(c, r) {
    var x = c * T, y = r * T;
    secs.forEach(function (sec) {
      var b = sec.getBoundingClientRect(), L = b.left + scrollX, Tp = b.top + scrollY;
      if (x + T <= L || x >= L + b.width || y + T <= Tp || y >= Tp + b.height) return;
      var list = holes.get(sec) || []; list.push([x - L, y - Tp]); holes.set(sec, list);
      var W = Math.round(b.width), H = Math.round(b.height), d = 'M0 0H' + W + 'V' + H + 'H0Z';
      list.forEach(function (p) { d += 'M' + p[0] + ' ' + p[1] + 'h' + T + 'v' + T + 'h-' + T + 'Z'; });
      var url = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '"><path fill-rule="evenodd" d="' + d + '"/></svg>') + '")';
      sec.style.webkitMaskImage = sec.style.maskImage = url;
      sec.style.webkitMaskSize = sec.style.maskSize = W + 'px ' + H + 'px';
    });
  }
  function groundTile(c, r, g) {
    var el = document.createElement('i'); el.className = 'under__t';
    el.style.left = c * T + 'px'; el.style.top = r * T + 'px'; el.style.backgroundImage = 'url(' + IMG + 't-' + g + '.png)';
    under.appendChild(el); return el;
  }

  function colorsOf(s) {
    var out = [], el = s && s.el;
    if (!el) return ['#888', '#666'];
    var cs = getComputedStyle(el); out.push(cs.color);
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      var bg = getComputedStyle(n).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') { out.push(bg, bg); break; }
    }
    if (el.tagName === 'IMG') {
      try {
        var cv = document.createElement('canvas'); cv.width = cv.height = 4; var x = cv.getContext('2d'); x.drawImage(el, 0, 0, 4, 4);
        var d = x.getImageData(0, 0, 4, 4).data;
        for (var i = 0; i < d.length; i += 16) if (d[i + 3] > 100) out.push('rgb(' + d[i] + ',' + d[i + 1] + ',' + d[i + 2] + ')');
      } catch (e) { out.push('#bbb'); }
    }
    return out;
  }
  var GROUND_C = { stone: ['#8d9a9b', '#a7b3b3', '#6f7a7b'], dirt: ['#a8693f', '#8a5434', '#c07a4a'], grass: ['#38c86b', '#a8693f', '#8a5434'],
    gravel: ['#9aa6a6', '#c4cdcd'], coal: ['#8d9a9b', '#333'], iron: ['#8d9a9b', '#c9a27a'], gold: ['#8d9a9b', '#f4c020', '#ffe066'], diamond: ['#8d9a9b', '#7fe3f0', '#b9f4ff'] };
  function burst(c, r, cols) {
    if (still) return;
    var cx = c * T + T / 2, cy = r * T + T / 2;
    for (var i = 0; i < 14; i++) {
      var p = document.createElement('i'); p.className = 'part';
      p.style.left = (cx + (Math.random() - .5) * T * .7) + 'px'; p.style.top = (cy + (Math.random() - .5) * T * .7) + 'px';
      p.style.background = cols[i % cols.length];
      document.body.appendChild(p);
      var dx = (Math.random() - .5) * 90, up = -30 - Math.random() * 50;
      var a = p.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + dx * .6 + 'px,' + up + 'px)', offset: .35 },
        { transform: 'translate(' + dx + 'px,' + (40 + Math.random() * 50) + 'px)', opacity: 0 }], { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(.3,.6,.6,1)' });
      a.onfinish = p.remove.bind(p);
    }
  }

  var dig = null, raf = 0, last = 0;
  function place(node, c, r) { node.style.left = c * T + 'px'; node.style.top = r * T + 'px'; }
  function start(cx, cy) {
    var t = target(cx, cy);
    if (!t) return;
    if (t.bedrock) { talk('Шапка — бедрок. Её не сломать.', cx, cy); return; }
    if (t.w && t.w.s === 2) { talk('Тут уже пусто.', cx, cy); return; }
    var m = TOOLS[tool].m[t.mat] || 0;
    if (!m) { talk(tool === 'sword' ? 'Мечом не копают.' : 'Не берёт. Нужна кирка.', cx, cy); return; }
    dig = { t: t, p: 0, time: HARD[t.mat] / m };
    place(crack, t.c, t.r); crack.style.backgroundPosition = '0 0'; crack.hidden = false;
    last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
  }
  function stop() { dig = null; crack.hidden = true; cancelAnimationFrame(raf); }
  function tick(now) {
    if (!dig) return;
    dig.p += (now - last) / 1000 / dig.time; last = now;
    if (dig.p >= 1) { done(dig.t); stop(); if (held) start(pos[0], pos[1]); return; }
    crack.style.backgroundPosition = -(Math.floor(dig.p * 10) * T) + 'px 0';
    raf = requestAnimationFrame(tick);
  }
  function done(t) {
    count++; $('[data-count]').textContent = count;
    if (t.site) {
      burst(t.c, t.r, colorsOf(t.site));
      var g = ground(t.c, t.r);
      world[t.k] = { s: 1, g: g, el: groundTile(t.c, t.r, g) };
      cut(t.c, t.r);
      return;
    }
    var w = t.w; burst(t.c, t.r, GROUND_C[w.g] || GROUND_C.stone);
    w.s = 2; w.el.style.backgroundImage = ''; w.el.classList.add('is-void');
    var b = w.el.getBoundingClientRect(), x = b.left + T / 2, y = b.top;
    if (w.g === 'gold') {
      if (!goldFound) { goldFound = true; setTimeout(function () { loot.showModal(); }, 250); }
      else talk('Ещё золото. Промокод тот же.', x, y);
    } else if (w.g === 'diamond') talk('Алмаз! В корзину не положить.', x, y);
    else if (w.g === 'iron') talk('Медная руда.', x, y);
    else if (w.g === 'coal') talk('Уголь.', x, y);
  }
  var held = false, pos = [0, 0];
  addEventListener('pointerdown', function (e) {
    if (!tool || e.button !== 0 || e.target.closest('.hud,dialog,.hdr')) { if (tool && e.target.closest('.hdr') && !e.target.closest('[data-arsenal]')) talk('Шапка — бедрок. Её не сломать.', e.clientX, e.clientY); return; }
    e.preventDefault(); held = true; pos = [e.clientX, e.clientY]; start(e.clientX, e.clientY);
  });
  addEventListener('pointermove', function (e) {
    if (!tool) return;
    pos = [e.clientX, e.clientY];
    var t = target(e.clientX, e.clientY);
    if (!t || t.bedrock || (t.w && t.w.s === 2)) sel.hidden = true; else { place(sel, t.c, t.r); sel.hidden = false; }
    if (dig && held) {
      if (!t || t.k !== dig.t.k) { stop(); start(e.clientX, e.clientY); }
    }
  });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (ev) { addEventListener(ev, function () { held = false; stop(); }); });
  document.addEventListener('click', function (e) {
    if (tool && !e.target.closest('.hud,dialog,[data-arsenal]')) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  ['dragstart', 'selectstart', 'contextmenu'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (tool) e.preventDefault(); }); });

  function fix() {
    stop(); world = {}; under.innerHTML = '';
    holes.forEach(function (l, sec) { sec.style.webkitMaskImage = sec.style.maskImage = ''; }); holes.clear();
    count = 0; $('[data-count]').textContent = 0;
  }
  var rw, lastW = innerWidth;
  addEventListener('resize', function () { clearTimeout(rw); rw = setTimeout(function () { if (innerWidth !== lastW) { lastW = innerWidth; goldAt = null; fix(); } }, 250); });

  document.querySelectorAll('[data-arsenal]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); show(tool || pick); ars.showModal(); });
  });
  ars.addEventListener('click', function (e) {
    var t = e.target.closest('[data-tool]'); if (t) { show(t.dataset.tool); return; }
    if (e.target.closest('[data-take]')) { equip(pick); ars.close(); return; }
    if (e.target.closest('[data-close]') || e.target === ars) ars.close();
  });
  ars.addEventListener('dblclick', function (e) { var t = e.target.closest('[data-tool]'); if (t) { equip(t.dataset.tool); ars.close(); } });
  $('[data-drop]').addEventListener('click', unequip);
  $('[data-fix]').addEventListener('click', fix);
  loot.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy]');
    if (btn) {
      (navigator.clipboard ? navigator.clipboard.writeText(CODE) : Promise.reject()).then(function () { btn.textContent = 'Скопировано'; }, function () { btn.textContent = CODE; });
      return;
    }
    if (e.target.closest('[data-close]') || e.target === loot) loot.close();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && tool && !ars.open && !loot.open) unequip(); });
  show(pick);
})();
