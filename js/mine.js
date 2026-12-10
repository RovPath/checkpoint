(function () {
  var T = 48, IMG = 'img/mc/';
  var TIERS = [
    { id: 'wood', name: 'Деревянная кирка', desc: 'С неё все начинают. Один блок за удар.', area: 'square1', areaText: '1 блок', speed: 1, layers: 1, digs: 'сайт, землю, камень', cost: null },
    { id: 'stone', name: 'Каменная кирка', desc: 'Ломает квадрат 2×2 и берёт железную руду.', area: 'square2', areaText: '4 блока', speed: 1.5, layers: 1, digs: '+ железная руда', cost: ['stone', 10] },
    { id: 'iron', name: 'Железная кирка', desc: 'Квадрат 3×3. Пробивает глубинный сланец — там золото и алмазы.', area: 'square3', areaText: '9 блоков', speed: 2.2, layers: 1, digs: '+ глубинный сланец, золото, алмазы', cost: ['iron', 6] },
    { id: 'diamond', name: 'Алмазная кирка', desc: 'Сносит 21 блок за удар и сразу два слоя. Сайту конец.', area: 'round5', areaText: '21 блок, 2 слоя', speed: 3.5, layers: 2, digs: 'всё, кроме бедрока', cost: ['diamond', 3] }
  ];
  var ITEMS = { site: 'Блоки сайта', stone: 'Камень', iron: 'Железо', gold: 'Золото', diamond: 'Алмазы' };
  var ICON = { site: 'pick-diamond', stone: 't-stone', iron: 't-iron', gold: 't-deep-gold', diamond: 't-deep-diamond' };
  var GEN = { stone: 'камня', iron: 'железа', diamond: 'алмазов' };
  var LAYER = {
    site: { h: .55, tier: 0, drop: 'site' }, dirt: { h: .45, tier: 0 }, grass: { h: .45, tier: 0 }, gravel: { h: .5, tier: 0 },
    stone: { h: 1, tier: 0, drop: 'stone' }, coal: { h: 1.1, tier: 0, drop: 'stone' }, iron: { h: 1.3, tier: 1, drop: 'iron' },
    deep: { h: 1.6, tier: 2 }, 'deep-gold': { h: 1.8, tier: 2, drop: 'gold' }, 'deep-diamond': { h: 2, tier: 2, drop: 'diamond' },
    bedrock: { h: 0, tier: 99 }
  };
  var NEED = ['', 'Нужна каменная кирка.', 'Нужна железная кирка.'];
  var CODE = 'ЧЕКПОИНТ10';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var ars = $('#arsenal'), loot = $('#loot'), hud = $('[data-hud]'), say = $('[data-say]'), toastEl = $('[data-toast]'), sel = $('[data-sel]'), crack = $('[data-crack]');
  if (!ars) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var save = {};
  try { save = JSON.parse(localStorage.getItem('cp-mine') || '{}'); } catch (e) {}
  var tier = save.tier || 0, bag = save.bag || { site: 0, stone: 0, iron: 0, gold: 0, diamond: 0 }, goldFound = !!save.gold;
  var on = false, world = {};
  var ground = document.createElement('div'); ground.className = 'ground'; document.body.appendChild(ground);
  var secs = [].slice.call(document.querySelectorAll('body > section, body > footer'));
  function store() { localStorage.setItem('cp-mine', JSON.stringify({ tier: tier, bag: bag, gold: goldFound })); }

  function canUp() { var n = TIERS[tier + 1]; return !!n && bag[n.cost[0]] >= n.cost[1]; }
  function bagHTML(mini) {
    return Object.keys(ITEMS).map(function (k) {
      return '<li title="' + ITEMS[k] + '"><img class="px" src="' + IMG + ICON[k] + '.png" width="16" height="16" alt="">' + (mini ? '' : '<span>' + ITEMS[k] + '</span>') + '<b>' + bag[k] + '</b></li>';
    }).join('');
  }
  function nextText() {
    var n = TIERS[tier + 1];
    if (!n) return 'Кирка максимальная. Дальше только бедрок.';
    return n.name + ': ' + Math.min(bag[n.cost[0]], n.cost[1]) + '/' + n.cost[1] + ' ' + GEN[n.cost[0]];
  }
  function render() {
    var t = TIERS[tier];
    $('[data-tiers]').innerHTML = TIERS.map(function (x, i) {
      var st = i < tier ? 'is-done' : i === tier ? 'is-cur' : 'is-lock';
      var req = x.cost ? x.cost[1] + ' ' + GEN[x.cost[0]] : '';
      return '<li class="' + st + '"><img class="px" src="' + IMG + 'pk-' + x.id + '.png" width="48" height="48" alt=""><b>' + x.name.split(' ')[0] + '</b><span>' + (i <= tier ? x.areaText : req) + '</span></li>';
    }).join('');
    $('[data-big]', ars).src = IMG + 'pk-' + t.id + '.png';
    $('[data-name]', ars).textContent = t.name;
    $('[data-desc]', ars).textContent = t.desc;
    $('[data-area]', ars).textContent = t.areaText;
    $('[data-digs]', ars).textContent = t.digs;
    $('[data-bag]', ars).innerHTML = bagHTML(false);
    $('[data-next]', ars).textContent = nextText();
    $('[data-hud-img]').src = IMG + 'pk-' + t.id + '.png';
    $('[data-hud-name]').textContent = t.name;
    $('[data-hud-bag]').innerHTML = bagHTML(true);
    $('[data-hud-next]').textContent = nextText();
    document.querySelectorAll('[data-up]').forEach(function (b) { b.hidden = !canUp(); });
    if (on) document.documentElement.style.cursor = 'url(' + IMG + 'cur-pk-' + t.id + '.png) 24 6, crosshair';
  }
  function equip() { on = true; document.documentElement.classList.add('has-tool'); hud.hidden = false; render(); }
  function unequip() {
    stop(); on = false; held = false; sel.hidden = true;
    document.documentElement.style.cursor = ''; document.documentElement.classList.remove('has-tool'); hud.hidden = true;
  }
  function upgrade() {
    if (!canUp()) return;
    var n = TIERS[tier + 1]; bag[n.cost[0]] -= n.cost[1]; tier++; store(); render();
    toast(n.name + '! ' + n.desc);
  }
  var sayT, toastT;
  function talk(text, x, y) {
    say.textContent = text; say.style.left = x + 'px'; say.style.top = y + 'px'; say.classList.add('is-on');
    clearTimeout(sayT); sayT = setTimeout(function () { say.classList.remove('is-on'); }, 1300);
  }
  function toast(text) {
    toastEl.textContent = text; toastEl.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3200);
  }

  function rnd(c, r, s) { var x = Math.sin(c * 127.1 + r * 311.7 + s * 74.7) * 43758.5453; return x - Math.floor(x); }
  function stack(c, r) {
    var v = rnd(c, r, 1), top;
    if (r < 2) top = 'dirt'; else if (r === 2) top = 'grass';
    else if (r < 5) top = v < .45 ? 'dirt' : 'stone';
    else top = v < .12 ? 'iron' : v < .2 ? 'coal' : v < .25 ? 'gravel' : 'stone';
    var w = rnd(c, r, 2), deep = w < .06 ? 'deep-gold' : w < .13 ? 'deep-diamond' : 'deep';
    return ['site', top, deep, 'bedrock'];
  }
  function cell(c, r) {
    var k = c + ',' + r;
    if (!world[k]) world[k] = { c: c, r: r, k: k, d: 0, layers: stack(c, r), el: null };
    return world[k];
  }
  function top(w) { return w.layers[w.d]; }

  function onSite(c, r) {
    var cx = c * T + T / 2 - scrollX, cy = r * T + T / 2 - scrollY;
    if (cx < 0 || cy < 0 || cx >= innerWidth || cy >= innerHeight) return 'off';
    var el = document.elementFromPoint(cx, cy);
    if (!el) return null;
    if (el.closest('.hdr')) return 'hdr';
    if (el.closest('.hud,dialog,.toast')) return 'ui';
    return el.closest('body > section, body > footer') ? el : null;
  }
  function paint(w) {
    if (!w.el) { w.el = document.createElement('i'); w.el.className = 'ground__t'; w.el.style.left = w.c * T + 'px'; w.el.style.top = w.r * T + 'px'; ground.appendChild(w.el); }
    w.el.style.backgroundImage = 'url(' + IMG + 't-' + top(w) + '.png)';
    w.el.classList.toggle('is-deep', w.d >= 2);
  }

  function shape(id, c, r) {
    var out = [], i, j;
    if (id === 'square1') return [[c, r]];
    if (id === 'square2') return [[c, r], [c + 1, r], [c, r + 1], [c + 1, r + 1]];
    if (id === 'square3') { for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) out.push([c + i, r + j]); return out; }
    for (i = -2; i <= 2; i++) for (j = -2; j <= 2; j++) if (Math.abs(i) + Math.abs(j) < 4) out.push([c + i, r + j]);
    return out;
  }
  function breakable(w) {
    if (w.d === 0) { var s = onSite(w.c, w.r); return !!s && typeof s !== 'string'; }
    return LAYER[top(w)].tier <= tier;
  }

  var GC = { dirt: ['#a8693f', '#8a5434'], grass: ['#38c86b', '#a8693f'], gravel: ['#9aa6a6', '#c4cdcd'],
    stone: ['#8d9a9b', '#a7b3b3', '#6f7a7b'], coal: ['#8d9a9b', '#333'], iron: ['#8d9a9b', '#d08a4a'], deep: ['#3d4646', '#556060'],
    'deep-gold': ['#3d4646', '#f4c020'], 'deep-diamond': ['#3d4646', '#7fe3f0'] };
  function siteColors(w) {
    var el = onSite(w.c, w.r); if (!el || typeof el === 'string') return ['#888'];
    var out = [getComputedStyle(el).color];
    for (var n = el; n && n !== document.body; n = n.parentElement) {
      var bg = getComputedStyle(n).backgroundColor;
      if (bg && bg !== 'rgba(0, 0, 0, 0)') { out.push(bg, bg); break; }
    }
    if (el.tagName === 'IMG') {
      try {
        var cv = document.createElement('canvas'); cv.width = cv.height = 4; var x = cv.getContext('2d'); x.drawImage(el, 0, 0, 4, 4);
        var d = x.getImageData(0, 0, 4, 4).data;
        for (var i = 0; i < d.length; i += 16) if (d[i + 3] > 100) out.push('rgb(' + d[i] + ',' + d[i + 1] + ',' + d[i + 2] + ')');
      } catch (e) {}
    }
    return out;
  }
  var parts = 0;
  function burst(w, cols, n) {
    if (still || parts > 260) return;
    var cx = w.c * T + T / 2, cy = w.r * T + T / 2;
    for (var i = 0; i < n; i++) {
      var p = document.createElement('i'); p.className = 'part'; parts++;
      p.style.left = (cx + (Math.random() - .5) * T * .7) + 'px'; p.style.top = (cy + (Math.random() - .5) * T * .7) + 'px';
      p.style.background = cols[i % cols.length];
      document.body.appendChild(p);
      var dx = (Math.random() - .5) * 90, up = -30 - Math.random() * 50;
      var a = p.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + dx * .6 + 'px,' + up + 'px)', offset: .35 },
        { transform: 'translate(' + dx + 'px,' + (40 + Math.random() * 50) + 'px)', opacity: 0 }], { duration: 600 + Math.random() * 250, easing: 'cubic-bezier(.3,.6,.6,1)' });
      a.onfinish = function () { this.remove(); parts--; }.bind(p);
    }
  }
  function shake() {
    if (still) return;
    secs.concat(ground).forEach(function (el) {
      el.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-4px,2px)' }, { transform: 'translate(3px,-2px)' }, { transform: 'translate(0,0)' }], { duration: 160 });
    });
  }

  function hit(area) {
    var t = TIERS[tier], got = {}, broken = 0, wasUp = canUp();
    area.forEach(function (w) {
      for (var n = 0; n < t.layers; n++) {
        if (!breakable(w)) break;
        var name = top(w), drop = LAYER[name].drop;
        burst(w, w.d === 0 ? siteColors(w) : GC[name] || GC.stone, area.length > 4 ? 5 : 12);
        w.d++; paint(w); broken++;
        if (drop) { bag[drop]++; got[drop] = (got[drop] || 0) + 1; }
      }
    });
    if (!broken) return;
    if (tier === 3) shake();
    store(); render();
    if (got.gold && !goldFound) { goldFound = true; store(); setTimeout(function () { loot.showModal(); }, 250); }
    else if (got.diamond) toast('Алмаз! Всего: ' + bag.diamond);
    if (!wasUp && canUp()) toast('Хватает на ' + TIERS[tier + 1].name.toLowerCase() + '. Нажмите «Улучшить».');
  }

  var dig = null, raf = 0, last = 0, held = false, pos = [0, 0], idleSince = 0, told = false;
  function aim() {
    var c = Math.floor((pos[0] + scrollX) / T), r = Math.floor((pos[1] + scrollY) / T);
    return { w: cell(c, r), area: shape(TIERS[tier].area, c, r).map(function (p) { return cell(p[0], p[1]); }) };
  }
  function blockedText(w) {
    if (w.d === 0) return onSite(w.c, w.r) === 'hdr' ? 'Шапка — бедрок. Её не сломать.' : null;
    var name = top(w);
    if (name === 'bedrock') return 'Бедрок. Глубже не прокопать.';
    return NEED[LAYER[name].tier] || null;
  }
  function begin() {
    var a = aim(), list = a.area.filter(breakable);
    if (!breakable(a.w)) { dig = null; crack.hidden = true; return false; }
    dig = { k: a.w.k, area: list, p: 0, time: LAYER[top(a.w)].h / TIERS[tier].speed };
    crack.innerHTML = list.map(function (x) { return '<i style="left:' + x.c * T + 'px;top:' + x.r * T + 'px"></i>'; }).join('');
    crack.style.setProperty('--st', '0px'); crack.hidden = false;
    return true;
  }
  function stop() { dig = null; crack.hidden = true; cancelAnimationFrame(raf); }
  function loop(now) {
    if (!held) return;
    var dt = (now - last) / 1000; last = now;
    var k = aim().w.k;
    if (!dig || dig.k !== k) {
      if (begin()) { idleSince = 0; told = false; }
      else {
        if (!idleSince) idleSince = now;
        if (!told && now - idleSince > 1000) { var m = blockedText(aim().w); if (m) talk(m, pos[0], pos[1]); told = true; }
      }
    } else {
      dig.p += dt / dig.time;
      if (dig.p >= 1) { var area = dig.area; dig = null; crack.hidden = true; hit(area); outline(); }
      else crack.style.setProperty('--st', -(Math.floor(dig.p * 10) * T) + 'px');
    }
    raf = requestAnimationFrame(loop);
  }
  function outline() {
    var a = aim();
    if (!breakable(a.w)) { sel.hidden = true; return; }
    var cs = a.area.map(function (w) { return w.c; }), rs = a.area.map(function (w) { return w.r; });
    var c0 = Math.min.apply(0, cs), r0 = Math.min.apply(0, rs);
    sel.style.left = c0 * T + 'px'; sel.style.top = r0 * T + 'px';
    sel.style.width = (Math.max.apply(0, cs) - c0 + 1) * T + 'px'; sel.style.height = (Math.max.apply(0, rs) - r0 + 1) * T + 'px';
    sel.hidden = false;
  }
  addEventListener('pointerdown', function (e) {
    if (!on || e.button !== 0 || e.target.closest('.hud,dialog,[data-arsenal]')) return;
    e.preventDefault(); held = true; pos = [e.clientX, e.clientY];
    var w = aim().w;
    if (!breakable(w)) { var m = blockedText(w); if (m) talk(m, pos[0], pos[1]); told = true; idleSince = performance.now(); }
    else { told = false; idleSince = 0; }
    dig = null; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  });
  addEventListener('pointermove', function (e) { if (on) { pos = [e.clientX, e.clientY]; outline(); } });
  addEventListener('scroll', function () { if (on) outline(); }, { passive: true });
  ['pointerup', 'pointercancel', 'blur'].forEach(function (ev) { addEventListener(ev, function () { held = false; stop(); }); });
  document.addEventListener('click', function (e) {
    if (on && !e.target.closest('.hud,dialog,[data-arsenal]')) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  ['dragstart', 'selectstart', 'contextmenu'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (on) e.preventDefault(); }); });

  function fix() { stop(); world = {}; ground.innerHTML = ''; }
  var rw, lastW = innerWidth;
  addEventListener('resize', function () { clearTimeout(rw); rw = setTimeout(function () { if (innerWidth !== lastW) { lastW = innerWidth; fix(); } }, 250); });

  document.querySelectorAll('[data-arsenal]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); render(); ars.showModal(); });
  });
  ars.addEventListener('click', function (e) {
    if (e.target.closest('[data-take]')) { equip(); ars.close(); return; }
    if (e.target.closest('[data-close]') || e.target === ars) ars.close();
  });
  document.querySelectorAll('[data-up]').forEach(function (b) { b.addEventListener('click', upgrade); });
  $('[data-drop]').addEventListener('click', unequip);
  $('[data-fix]').addEventListener('click', fix);
  loot.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-copy]');
    if (btn) {
      var span = btn.querySelector('span');
      (navigator.clipboard ? navigator.clipboard.writeText(CODE) : Promise.reject()).then(function () { span.textContent = 'Скопировано'; }, function () { span.textContent = CODE; });
      return;
    }
    if (e.target.closest('[data-close]') || e.target === loot) loot.close();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && on && !ars.open && !loot.open) unequip(); });
  render();
})();
