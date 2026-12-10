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
