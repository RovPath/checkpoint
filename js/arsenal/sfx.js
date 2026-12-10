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
