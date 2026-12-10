p = 'src/scene.js'; s = open(p, encoding='utf-8').read()

# ---------- 1. light on a figure: the halo's own light (may follow her head), and the bar of light laid into the picture before it is moved
a = s.index("  // What makes a painted figure catch the light"); b = s.index("  var DOOR = { w: 293, h: 640,")
light = r"""  // What makes a painted figure catch the light. Behind her head her halo GIVES light: a glow in her own colour, and hair-fine rays standing out from its rim,
  // turning slowly, a swell going round them (ox, oy: how far her head has moved, so the light stays behind it). Across her, every few seconds, goes a bar of
  // light that only her gold and her pearl take: it is laid into the picture itself (shineBase) before she is moved, so it moves with her. And on her halo
  // the stones and pearls glint, one after another (glintsAt). x, y, w, h: the box her picture is drawn in.
  var SHINE = null, SBASE = null;
  function haloBack(ctx, name, x, y, w, h, t, a, col, still, ox, oy) {
    var T = root.TSGuardian, m = T && T.meta ? T.meta(name) : null; if (!m || a <= 0.01) return; var hx = x + m.halo[0] * w + (ox || 0), hy = y + m.halo[1] * h + (oy || 0), hr = m.halo[2] * w, ts = still ? 0 : t, i, o = ctx.globalCompositeOperation, ga = ctx.globalAlpha;
    ctx.globalAlpha = 1; glow(ctx, hx, hy, hr * 1.6, col, (0.34 + (still ? 0 : 0.1 * Math.sin(ts * 1.4))) * a); glow(ctx, hx, hy, hr * 1.05, [255, 250, 232], 0.14 * a); ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < 32; i++) { var an = i * TAU / 32 + ts * 0.07, lg = i % 2 ? 0.16 : 0.4, wv = still ? 0.5 : 0.5 + 0.5 * Math.sin(ts * 1.5 - i * 0.8), r0 = hr * 0.98, r1 = hr * (1.03 + lg * (0.65 + 0.35 * wv)); hair(ctx, hx + r0 * Math.cos(an), hy + r0 * Math.sin(an), hx + r1 * Math.cos(an), hy + r1 * Math.sin(an), mix(col, [255, 250, 230], 0.65), 0.7 * a, 0, Math.max(0.5, w * 0.007)); }
    ctx.globalCompositeOperation = o; ctx.globalAlpha = ga;
  }
  function shineBase(sh, m, t, still) { // the picture with the bar of light on it, while the bar is crossing; otherwise the picture itself
    if (still || !m || !m.mask) return sh; var k = (t % 4.4) / 1.3; if (k >= 1) return sh; var mk = m.mask, w = sh.width, h = sh.height;
    if (!SHINE) { SHINE = document.createElement('canvas'); SBASE = document.createElement('canvas'); } if (SHINE.width !== w || SHINE.height !== h) { SHINE.width = SBASE.width = w; SHINE.height = SBASE.height = h; }
    var g = SHINE.getContext('2d'), e = k * k * (3 - 2 * k), bx = -w * 0.75 + e * w * 2.2, gr = g.createLinearGradient(bx, 0, bx + w * 0.6, h * 0.4);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.4, 'rgba(255,250,232,0.3)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,250,232,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(mk, 0, 0);
    var b2 = SBASE.getContext('2d'); b2.globalCompositeOperation = 'source-over'; b2.globalAlpha = 1; b2.clearRect(0, 0, w, h); b2.drawImage(sh, 0, 0); b2.globalCompositeOperation = 'lighter'; b2.drawImage(SHINE, 0, 0); b2.globalCompositeOperation = 'source-over'; return SBASE;
  }
"""
s = s[:a] + light + s[b:]

# ---------- 2. the living figure, in place of the paper one
a = s.index("  var SCRATCH = null;\n"); b = s.index("  function nicheReady(st) {")
live = r"""  // ---- the living figure ----
  // There is one painting of each of them, so none can lift an arm; but the whole of her can move as one soft thing, without a break: she breathes (her
  // shoulders rise, her chest widens), she floats a little, her head leans and nods (the rows above her neck are sheared and pressed, nothing is cut), and
  // what hangs at her sides (hair, veil, sleeves) swings after her, the later the lower it hangs. She is drawn in thin rows, each row below the neck in three
  // parts (side, middle, side), on a sheet of her own, every frame. Every one of the ten moves in her own way: TEMPER is how she is when nothing is asked of
  // her, REACT is how she answers a house, each as herself (Saturn hardly moves; Mars is quick and hard; Neptune sinks into sleep).
  var RIG = [], RPAD = 56, RSTRIP = 6;
  var TEMPER = { // br: breaths a second; ba: how deep; fl: how far she floats (u); sw, sr: how much and how fast what hangs on her sways; hd, hr: how far and how fast her head drifts
    sun: { br: 0.2, ba: 1.0, fl: 1.0, sw: 0.5, sr: 0.34, hd: 0.01, hr: 0.14 }, moon: { br: 0.19, ba: 1.1, fl: 1.8, sw: 1.0, sr: 0.3, hd: 0.026, hr: 0.17 }, mercury: { br: 0.32, ba: 0.8, fl: 2.0, sw: 0.9, sr: 0.62, hd: 0.02, hr: 0.5 },
    venus: { br: 0.17, ba: 1.2, fl: 1.4, sw: 1.3, sr: 0.26, hd: 0.03, hr: 0.12 }, mars: { br: 0.27, ba: 1.25, fl: 0.4, sw: 0.4, sr: 0.42, hd: 0.006, hr: 0.2 }, jupiter: { br: 0.22, ba: 1.5, fl: 1.2, sw: 0.7, sr: 0.34, hd: 0.022, hr: 0.2 },
    saturn: { br: 0.14, ba: 0.6, fl: 0.3, sw: 0.25, sr: 0.2, hd: 0.004, hr: 0.09 }, uranus: { br: 0.28, ba: 0.9, fl: 2.6, sw: 1.1, sr: 0.55, hd: 0.02, hr: 0.3 }, neptune: { br: 0.12, ba: 1.4, fl: 2.8, sw: 1.5, sr: 0.2, hd: 0.036, hr: 0.1 },
    pluto: { br: 0.11, ba: 0.5, fl: 0.2, sw: 0.2, sr: 0.16, hd: 0.003, hr: 0.07 } };
  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function eS(x) { x = c01(x); return x * x * (3 - 2 * x); } // in and out, soft at both ends
  function eB(x, k) { x = c01(x); var y = x - 1; return 1 + (k + 1) * y * y * y + k * y * y; } // out, a little past, and back
  function eW(x, a, b) { if (x <= a || x >= b) return 0; var q = Math.sin(Math.PI * (x - a) / (b - a)); return q * q; } // there and back between a and b
  function eQ(x) { var f = x - Math.floor(x); return -1 + 2 * eS(f / 0.14) - 2 * eS((f - 0.5) / 0.14); } // one side, then the other, a quick turn between
  function idleOf(who, tm, o) { // how she is when nothing is asked of her
    var T = TEMPER[who] || TEMPER.moon, b = 0.5 + 0.5 * Math.sin(TAU * T.br * tm);
    o.lift += T.ba * 9 * b; o.chest += T.ba * 0.02 * b; o.dy -= T.fl * Math.sin(TAU * T.br * 0.5 * tm + 1); o.tilt += T.hd * (Math.sin(TAU * T.hr * tm) + 0.5 * Math.sin(TAU * T.hr * 1.7 * tm + 2)); o.nod += 0.05 * Math.sin(TAU * T.hr * 0.8 * tm + 0.7) * (T.hd > 0.01 ? 1 : 0.3); o.swA = T.sw; o.swR = T.sr;
    if (who === 'mercury') o.tilt += 0.045 * eQ(tm / 1.5); // he is always glancing one way and the other
    else if (who === 'uranus') { var i = Math.floor(tm / 2.3), f = tm / 2.3 - i; o.tilt += 0.07 * ((h01(i * 7.31) * 2 - 1) * (1 - eS(f / 0.09)) + (h01((i + 1) * 7.31) * 2 - 1) * eS(f / 0.09)); } // she holds her head some odd way, then of a sudden another
    else if (who === 'neptune') { var f2 = tm / 5.2 - Math.floor(tm / 5.2); o.nod += 0.5 * eS(f2 / 0.8) * (1 - eS((f2 - 0.86) / 0.08)); } // her head sinks and sinks, and she starts awake
    else if (who === 'jupiter') { var f3 = tm - 5.6 * Math.floor(tm / 5.6); o.dy -= 1.4 * Math.abs(Math.sin(TAU * 4.2 * f3)) * eW(f3, 0, 0.8); } // now and then a chuckle shakes him
    else if (who === 'mars') o.tilt += 0.03 * eQ(tm / 4.2); // he looks to one flank, then the other
    else if (who === 'venus') o.tilt += 0.04 * Math.sin(TAU * 0.08 * tm); // her head rolls slowly from side to side
    else if (who === 'sun') o.flare += 0.22 * b; // she is brighter with every breath
    else if (who === 'moon') o.lean += 0.012 * Math.sin(TAU * 0.15 * tm); // she rocks
  }
  // How each answers. Every entry: [seconds it takes, what she does at x (0 to 1 through it; what is left at 1 she keeps)]. tilt, lean, step: toward the thing is +.
  // g today is kind to this house; t it is hard; m no one is looking; h her mind is here.
  var REACT = {
    saturn: { g: [1.5, function (x, o) { o.nod += 0.5 * eW(x, 0.08, 0.92); }], // one slow nod, and that is praise
      t: [2.0, function (x, o) { var v = (x - 0.3) / 0.7; o.nod -= 0.25 * eS(x * 2.5); o.tilt += 0.05 * Math.sin(TAU * v) * Math.sqrt(eW(v, 0, 1)); o.shade += 0.08 * eS(x); }], // her chin comes up; one slow shake of the head
      m: [1.8, function (x, o) { o.tilt -= 0.06 * eS(x); o.nod -= 0.08 * eS(x); }], // she looks away, and stays so
      h: [1.8, function (x, o) { o.lean += 0.03 * eS(x); o.nod += 0.12 * eS(x); o.flare += 0.55 * eS(x); }] }, // she bends to it a very little
    moon: { g: [1.7, function (x, o) { o.nod += 0.45 * (eW(x, 0.04, 0.5) + eW(x, 0.5, 0.96)); o.lean += 0.03 * Math.sin(Math.PI * x); o.flare += 0.3 * eW(x, 0, 1); }], // two soft nods, swaying
      t: [2.2, function (x, o) { o.tilt += 0.07 * eS(x * 2) + 0.03 * Math.sin(TAU * 2 * x) * (1 - x); o.nod += 0.35 * eS(x * 2); }], // her head goes to one side and down: she is worried for you
      m: [2.0, function (x, o) { o.tilt -= 0.05 * eS(x); o.lean -= 0.02 * eS(x); }],
      h: [1.6, function (x, o) { o.lean += 0.06 * eS(x); o.step += 4 * eS(x); o.nod += 0.2 * eS(x); o.flare += 0.8 * eS(x) * (1 - 0.4 * eS((x - 0.6) / 0.4)); }] }, // she leans close
    venus: { g: [1.5, function (x, o) { o.tilt += -0.09 * eW(x, 0, 0.5) + 0.07 * eS((x - 0.4) / 0.5); o.nod -= 0.25 * eW(x, 0.05, 0.6); o.dy -= 3 * eW(x, 0.1, 0.5); o.swA += 1.2 * eW(x, 0, 1); }], // she tosses her head; her hair goes after it
      t: [1.3, function (x, o) { o.tilt -= 0.11 * eB(x * 1.6, 1.6); o.nod -= 0.3 * eS(x * 2); o.dy -= 2 * eW(x, 0, 0.35); }], // she turns her face away, chin up
      m: [2.4, function (x, o) { o.dy += -4 * eW(x, 0, 0.45) + 4 * eS((x - 0.4) / 0.6); o.tilt += 0.1 * eS((x - 0.3) / 0.7); o.nod += 0.2 * eS((x - 0.4) / 0.6); }], // a stretch, and she sinks back, head on one side
      h: [1.4, function (x, o) { o.lean += 0.07 * eB(x, 1.3); o.step += 5 * eS(x); o.tilt += 0.05 * eS(x); o.flare += 0.7 * eS(x); }] },
    sun: { g: [1.6, function (x, o) { o.dy -= 4 * eS(x); o.nod -= 0.3 * eS(x); o.sc += 0.03 * eS(x); o.flare += 1.0 * eS(x) * (1 - 0.5 * eS((x - 0.6) / 0.4)); }], // she draws herself up, and blazes
      t: [1.8, function (x, o) { var v = (x - 0.35) / 0.65; o.dy -= 2 * eS(x * 2); o.nod -= 0.2 * eS(x * 2); o.tilt += 0.04 * Math.sin(TAU * v) * Math.sqrt(eW(v, 0, 1)); o.shade += 0.1 * eS(x); }], // taller still, looking down at it
      m: [1.6, function (x, o) { o.flare += 0.3 * eW(x, 0, 1); }], // nothing: she shines, as she does
      h: [1.5, function (x, o) { o.sc += 0.05 * eS(x); o.lean += 0.03 * eS(x); o.flare += 1.0 * eS(x); }] },
    mercury: { g: [0.75, function (x, o) { o.nod += 0.5 * (eW(x, 0, 0.5) + eW(x, 0.5, 1)); o.dy -= 3 * (eW(x, 0.05, 0.45) + eW(x, 0.55, 0.95)); }], // two quick nods, up on his toes
      t: [0.8, function (x, o) { o.tilt += 0.07 * Math.sin(TAU * 3 * x) * (1 - x); o.lean -= 0.05 * eS(x * 3) * (1 - eS((x - 0.6) / 0.4)); }], // no no no
      m: [1.1, function (x, o) { o.tilt += 0.08 * (-eW(x, 0, 0.33) + eW(x, 0.33, 0.66) - eW(x, 0.66, 1)); o.dy -= 2 * eW(x, 0.7, 1); }], // he looks left, right, left, and shrugs
      h: [0.6, function (x, o) { o.step += 8 * eB(x, 2); o.lean += 0.1 * eB(x, 2); o.tilt += 0.08 * eS(x); o.flare += 0.4 * eS(x); }] }, // he is at your ear at once
    mars: { g: [0.7, function (x, o) { o.nod += 0.6 * (eS(x / 0.18) - eS((x - 0.55) / 0.3)); }], // one hard nod
      t: [0.9, function (x, o) { var k = eS(x / 0.12) - 0.75 * eS((x - 0.5) / 0.4); o.step += 9 * k; o.lean += 0.1 * k; o.nod += 0.15 * eS(x / 0.15); o.flare += 0.8 * eS(x / 0.15) * (1 - 0.5 * eS((x - 0.5) / 0.5)); }], // he is forward in an instant, between you and it
      m: [2.2, function (x, o) { o.tilt += 0.06 * (-eW(x, 0, 0.5) + eW(x, 0.5, 1)); }], // he keeps watch: one flank, the other
      h: [0.7, function (x, o) { o.step += 6 * eB(x, 1.4); o.sc += 0.05 * eS(x); o.nod += 0.2 * eS(x); o.flare += 0.5 * eS(x); }] },
    jupiter: { g: [1.5, function (x, o) { o.nod -= 0.4 * Math.sqrt(eW(x, 0, 1)); o.dy -= 2.4 * Math.abs(Math.sin(TAU * 5 * x)) * eW(x, 0.05, 0.95); o.sc += 0.02 * eW(x, 0, 1); }], // his head goes back and he laughs: his shoulders shake
      t: [2.1, function (x, o) { o.dy += -3 * eW(x, 0, 0.45) + 3.5 * eW(x, 0.4, 1); o.tilt += 0.05 * Math.sin(TAU * 1.5 * x) * eW(x, 0.3, 1); }], // a great sigh, and a slow shake of the head
      m: [2.4, function (x, o) { o.lean += 0.04 * Math.sin(TAU * x) * Math.sqrt(eW(x, 0, 1)); }], // he sways, humming
      h: [1.2, function (x, o) { o.sc += 0.07 * eB(x, 1.6); o.dy -= 1.5 * Math.abs(Math.sin(TAU * 4 * x)) * eW(x, 0.2, 0.9); o.flare += 0.8 * eS(x); }] },
    uranus: { g: [0.85, function (x, o) { o.tilt += 0.12 * (eW(x, 0, 0.4) - eW(x, 0.35, 0.8)); o.dy -= 4 * eW(x, 0.5, 0.95); }], // head one way, then the other, then a hop, off the beat
      t: [1.0, function (x, o) { o.tilt += 0.15 * (eS(x / 0.08) - eS((x - 0.7) / 0.1)); }], // her head snaps over and stays there; then snaps back
      m: [1.7, function (x, o) { o.dy -= 6 * eS(x); o.tilt -= 0.08 * eS(x); o.lean -= 0.04 * eS(x); }], // she drifts up and off, askew
      h: [0.9, function (x, o) { o.step += 7 * eW(x, 0, 0.45) + 6 * eS((x - 0.5) / 0.35); o.flare += 0.7 * eS(x); }] }, // in, out, in again
    neptune: { g: [2.6, function (x, o) { o.nod += 0.3 * eW(x, 0, 0.35) + 0.7 * eS((x - 0.3) / 0.45) - 0.55 * eS((x - 0.85) / 0.1); }], // a nod that goes on down into a doze; she starts awake
      t: [2.6, function (x, o) { o.tilt += 0.1 * eS(x); o.nod += 0.4 * eS(x); o.lean += 0.03 * Math.sin(TAU * x); }], // her head sinks to one side
      m: [2.4, function (x, o) { o.nod += 0.8 * eS(x); }], // she is asleep
      h: [2.2, function (x, o) { o.dy -= 5 * eS(x); o.tilt += 0.06 * eS(x); o.flare += 0.7 * eS(x); }] }, // she rises, as in a dream
    pluto: { g: [1.9, function (x, o) { o.nod += 0.3 * eW(x, 0.1, 0.9); }], // the least nod, once
      t: [2.1, function (x, o) { o.shade += 0.28 * eS(x); o.flare += 0.6 * eS(x); }], // she does not move at all: she darkens, and her halo burns
      m: [2.5, function (x, o) { o.tilt -= 0.05 * eS(x); }],
      h: [2.1, function (x, o) { o.lean += 0.04 * eS(x); o.nod += 0.1 * eS(x); o.flare += 0.8 * eS(x); }] } };
  function reactOf(who, tone, sec, o) { var r = (REACT[who] || REACT.moon)[tone] || REACT.moon.m; if (sec < 0) return; r[1](c01(sec / r[0]), o); }
  // The whole of her at a moment. rx: what she is answering: { tone, t1 (when she begins), toward (the side the thing is on: -1 .. 1), p0: the answer before
  // this one, the same three, so that she passes from one to the other without a start }. A pure function of the time: the hair asks where she was a moment ago.
  function poseOf(who, tm, rx) {
    var o = { tilt: 0, nod: 0, lift: 0, chest: 0, lean: 0, step: 0, dy: 0, sc: 1, flare: 0, shade: 0, swA: 1, swR: 0.3 }, keys = ['tilt', 'nod', 'lean', 'step', 'dy', 'sc', 'flare', 'shade', 'swA'], i, q;
    idleOf(who, tm, o); if (!rx) return o;
    var a = { tilt: 0, nod: 0, lean: 0, step: 0, dy: 0, sc: 0, flare: 0, shade: 0, swA: 0 }, k = rx.p0 ? eS((tm - rx.t1) / 0.4) : 1; reactOf(who, rx.tone, tm - rx.t1, a); a.tilt *= rx.toward; a.lean *= rx.toward; a.step *= rx.toward;
    if (rx.p0 && k < 1) { var b = { tilt: 0, nod: 0, lean: 0, step: 0, dy: 0, sc: 0, flare: 0, shade: 0, swA: 0 }; reactOf(who, rx.p0.tone, tm - rx.p0.t1, b); b.tilt *= rx.p0.toward; b.lean *= rx.p0.toward; b.step *= rx.p0.toward; for (i = 0; i < keys.length; i++) { q = keys[i]; a[q] = a[q] * k + b[q] * (1 - k); } }
    for (i = 0; i < keys.length; i++) o[keys[i]] += a[keys[i]]; return o;
  }
  // The sheet she is moved on. Returns { cv, pad, hx, hy }: hx, hy how far the middle of her halo has gone (in the picture's own measure), for the light behind it.
  function rigSheet(slot, src, m, who, tm, rx, stepPx) {
    var S = RIG[slot] || (RIG[slot] = { cv: document.createElement('canvas') }), cv = S.cv, W = src.width, H = src.height, P = poseOf(who, tm, rx), i;
    if (cv.width !== W + 2 * RPAD || cv.height !== H + 2 * RPAD) { cv.width = W + 2 * RPAD; cv.height = H + 2 * RPAD; }
    var g = cv.getContext('2d'), cx = m.halo[0] * W, hy0 = m.halo[1] * H, hr = m.halo[2] * W, yn = Math.min(H * 0.62, hy0 + 0.62 * hr), yw = Math.min(H * 0.92, yn + 0.26 * H), cw = 0.17 * W, top = hy0 - hr, tn = Math.tan(P.tilt), sq = 1 - 0.085 * P.nod;
    var lag = [], hx0; for (i = 0; i < 6; i++) { var Pq = i ? poseOf(who, tm - i * 0.08, rx) : P; lag.push((yn - top) * Math.tan(Pq.tilt) + Pq.lean * H * 0.6 + Pq.step * stepPx); } hx0 = lag[0]; // where the top of her was, now and up to four tenths of a second ago
    function Y(y) { return y <= yn ? yn - P.lift - (yn - y) * sq : y < yw ? y - P.lift * (1 - (y - yn) / (yw - yn)) * (1 - (y - yn) / (yw - yn)) : y; }
    function side(y) { var d = c01((y - yn) / (H - yn)), l = (0.06 + 0.34 * d) / 0.08, li = Math.min(4, Math.floor(l)), lf = Math.min(1, l - li), was = lag[li] + (lag[li + 1] - lag[li]) * lf; return Math.pow(d, 1.1) * (P.swA * 14 * Math.sin(TAU * P.swR * tm - 2.2 * d) + 0.9 * (was - hx0)); } // what hangs sways by itself, and trails after her when she moves
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, cv.width, cv.height); g.translate(RPAD, RPAD);
    var y0 = 0, Y0 = Y(0), y1, Y1, yc, dh2;
    while (y0 < H) { y1 = Math.min(H, y0 + RSTRIP); Y1 = Y(y1); yc = (y0 + y1) / 2; dh2 = Y1 - Y0 + 0.7;
      if (yc <= yn) g.drawImage(src, 0, y0, W, y1 - y0, (yn - yc) * tn, Y0, W, dh2); // her head and halo: the row is carried sideways, more the higher it is
      else { var u2 = (yc - yn) / (yw - yn), sx = 1 + (u2 < 1 ? P.chest * Math.sin(Math.PI * Math.min(1, u2 * 1.2)) : 0), xa = cx - cw, xb = cx + cw, da = cx - cw * sx, db = cx + cw * sx, sd = side(yc);
        g.drawImage(src, 0, y0, xa, y1 - y0, sd, Y0, da - sd + 0.5, dh2); g.drawImage(src, xa, y0, xb - xa, y1 - y0, da, Y0, db - da + 0.5, dh2); g.drawImage(src, xb, y0, W - xb, y1 - y0, db, Y0, W + sd - db, dh2); }
      y0 = y1; Y0 = Y1; }
    if (P.shade > 0.01) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(10,9,22,' + P.shade.toFixed(3) + ')'; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    return { cv: cv, P: P, hx: (yn - hy0) * tn, hy: Y(hy0) - hy0, map: function (x, y) { return [x + (y <= yn ? (yn - y) * tn : 0), Y(y)]; } };
  }
  // She, drawn: X the middle of her, yf her foot, fw by fh her size. slot: a sheet of her own (two figures, two sheets).
  function liveFigure(ctx, slot, who, sh, m, X, yf, fw, fh, rx, t, A, col, still, hot, u, extra) {
    if (A <= 0.01) return null; var k = fw / sh.width, ex = extra || {};
    if (still || !m) { var Ps = { flare: 0, shade: 0 }; ctx.save(); ctx.translate(X, yf); haloBack(ctx, who, -fw / 2, -fh, fw, fh, t, A, col, true); ctx.globalAlpha = A; ctx.drawImage(sh, -fw / 2, -fh, fw, fh); ctx.restore(); return Ps; } // motion reduced: she is there, as painted
    var R = rigSheet(slot, shineBase(sh, m, t + slot * 1.7, still), m, who, t, rx, u / k), P = R.P, lit = 1 - 0.7 * P.shade, sc = P.sc * (1 + 0.05 * hot) * (ex.sc || 1), pd = RPAD * k, i;
    ctx.save(); ctx.translate(X + P.step * u + (ex.dx || 0), yf + P.dy * u); ctx.rotate(P.lean); ctx.scale(sc, sc);
    haloBack(ctx, who, -fw / 2, -fh, fw, fh, t, Math.min(1.7, A * (1 + P.flare + (ex.flare || 0))) * lit, col, false, R.hx * k, R.hy * k);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, (0.2 + 0.5 * hot + 0.45 * (P.flare + (ex.flare || 0))) * A * lit); ctx.drawImage(R.cv, -fw * 0.53 - pd * 1.06, -fh * 1.03 - pd * 1.06, (fw + 2 * pd) * 1.06, (fh + 2 * pd) * 1.06); // her light, a little larger than she is
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = A; ctx.drawImage(R.cv, -fw / 2 - pd, -fh - pd, fw + 2 * pd, fh + 2 * pd);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; for (i = 0; i < m.pts.length; i++) { var ph = (t * 0.6 + h01(i * 3.7) * 2.6) % 2.6; if (ph < 0.5) { var tw = Math.sin(ph / 0.5 * Math.PI), q = R.map(m.pts[i][0] * sh.width, m.pts[i][1] * sh.height); spark(ctx, -fw / 2 + q[0] * k, -fh + q[1] * k, fw * 0.1 * tw, [255, 252, 236], tw * A * lit, 0); } } // a stone or a pearl on her halo catches the light, then the next
    ctx.restore(); return P;
  }
  // The thing a house keeps: it is not held up on a rod any more. It comes floating in from where the bead is, with its own light, and hangs in the air
  // beside her; then, by what today is to that house: it leaps and sparkles (kind); it trembles and goes dull, a red light in it (hard); it sinks away and
  // fades (no one is looking); it comes to her and stays, warm (her mind is here). sec: seconds since it set out; ARR: how long the way takes.
  var ARR = 0.6;
  function propLive(ctx, props, pc, house, tone, sec, g, toward, rim, A, still) {
    if (!props || !pc || sec < 0 || A <= 0.01) return; var R = g.R, u = g.u, k = still ? 1 : 1 - Math.pow(1 - c01(sec / ARR), 3), r = still ? 9 : sec - ARR, x = rim[0] + (0.74 - rim[0]) * k, y = rim[1] + (0.12 - rim[1]) * k - 0.2 * Math.sin(Math.PI * k) * (1 - k * 0.3), rot = 0, sc = 1, a = eS(sec / 0.22), red = 0, warm = 0, spk = 0, i;
    if (!still) { y += 0.028 * Math.sin(TAU * 0.42 * sec); rot = 0.07 * Math.sin(TAU * 0.3 * sec + 1); }
    if (r > 0) { if (tone === 'g') { y -= 0.14 * eW(r / 0.7, 0, 1); spk = still ? 0.6 : eW(r / 1.8, 0, 1) + 0.25 * eS(r / 0.5); }
      else if (tone === 't') { x += still ? 0 : 0.014 * Math.sin(TAU * 13 * r) * (1 - eS(r / 1.1)); rot += 0.16 * eS(r / 0.6); a *= 1 - 0.3 * eS(r / 0.5); red = still ? 0.4 : eW(r / 1.0, 0, 1) + 0.3 * eS(r / 0.6); }
      else if (tone === 'm') { y += 0.1 * eS(r / 1.4); x += 0.05 * eS(r / 1.4); rot += 0.2 * eS(r / 1.6); a *= 1 - 0.5 * eS(r / 1.2); }
      else { var k2 = eS(r / 0.9); x += (0.06 - x) * k2; y += (0.3 - y) * k2; sc = 1 - 0.2 * k2; warm = k2; } }
    var X = g.cx + toward * x * R, Yp = g.cy + y * R, ph = g.dh * 0.52 * sc, top = c01(pc[6] - pc[7] / 2 - 0.02), bot = c01(pc[6] + pc[7] / 2 + 0.012), pw = ph * pc[2] / pc[3], o = ctx.globalCompositeOperation;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (!still && k < 1) for (i = 1; i <= 3; i++) { var kb = 1 - Math.pow(1 - c01((sec - i * 0.07) / ARR), 3); glow(ctx, g.cx + toward * (rim[0] + (0.74 - rim[0]) * kb) * R, g.cy + (rim[1] + (0.12 - rim[1]) * kb - 0.2 * Math.sin(Math.PI * kb) * (1 - kb * 0.3)) * R, R * 0.14, [255, 236, 190], 0.3 * A * a * (1 - k) / i); } // the way it came, still alight
    glow(ctx, X, Yp, R * (0.34 + 0.05 * warm), red > 0.01 ? [255, 110, 80] : [255, 232, 180], (0.34 + 0.3 * warm + 0.4 * red) * A * a); if (warm > 0.01) glow(ctx, X, Yp, R * 0.6, g.col, 0.3 * warm * A);
    ctx.globalCompositeOperation = 'source-over'; ctx.translate(X, Yp); ctx.scale(toward < 0 ? -1 : 1, 1); ctx.rotate(rot); ctx.globalAlpha = A * a;
    ctx.drawImage(props, pc[0], pc[1] + top * pc[3], pc[2], (bot - top) * pc[3], -pc[5] * pw, (top - pc[6]) * ph, pw, (bot - top) * ph); ctx.restore(); // the thing itself, without its rod
    if (spk > 0.01) { ctx.globalCompositeOperation = 'lighter'; for (i = 0; i < 7; i++) { var an = i * TAU / 7 + 0.4, tw2 = still ? 0.7 : Math.max(0, Math.sin(TAU * (r * 0.9 + i * 0.29))), rr = R * (0.2 + 0.1 * h01(i * 5.3)); spark(ctx, X + rr * Math.cos(an), Yp + rr * Math.sin(an) * 0.9 - R * 0.05, R * 0.14 * tw2, [255, 250, 226], tw2 * spk * A, 0); } }
    ctx.globalCompositeOperation = o; ctx.globalAlpha = 1;
  }
  // One of them in the doorway, and the thing of the house beside her.
  function soloLive(ctx, st, n, g) {
    var T = root.TSGuardian, sh = T.plain ? T.plain(n.who) : T.sheet(n.who), m = T.meta ? T.meta(n.who) : null, show = g.open * (1 - smooth(0, 0.5, g.shut)); if (show <= 0.01 || !sh) return;
    var t = g.t, still = g.still, fh = g.dh * 0.78, fw = fh * sh.width / sh.height, fb = g.dy + g.dh * 0.965, co = Math.cos(g.a), si = Math.sin(g.a), toward = Math.max(-1, Math.min(1, co * 3)) || 1, A = show * g.al, hot = 1 - g.set;
    var t1 = Math.max(n.t1 === undefined ? n.t0 : n.t1, n.t0 + 0.72), rx = { tone: n.tone || 'm', t1: t1 + ARR, toward: toward, p0: n.p0 ? { tone: n.p0.tone, t1: Math.max(n.p0.t1, n.t0 + 0.72) + ARR, toward: n.p0.sg || 1 } : null }; // the thing comes first; she answers once it has come
    liveFigure(ctx, 0, n.who, sh, m, g.cx, fb, fw, fh, rx, t, A, g.col, still, hot, g.u);
    var props = T.sheet('fx-props'), pc = props && n.house ? FXC.props[n.house - 1] : null; propLive(ctx, props, pc, n.house, n.tone || 'm', still ? 9 : t - t1, g, toward < 0 ? -1 : 1, [Math.abs(co) * 0.86, si * 0.86 + 0.08], A, still);
  }
  // Two of them: yours comes out of the door and goes to the left, the other's to the right, and each answers the other as itself: of one mind, each as
  // when its mind is on a thing, and they draw together, light between them; getting on, each as when the day is kind; at odds, each as when it is hard
  // (one turns her face away, another is forward in an instant), a flash between; not looking, each as when no one looks. The one who calls it is the brighter.
  function pairLive(ctx, st, n, g) {
    var T = root.TSGuardian, pr = n.pair, sa = T.plain(n.who), sb = T.plain(pr.who), ma = T.meta(n.who), mb = T.meta(pr.who), t = g.t, still = g.still, u = g.u, R = g.R, cx = g.cx, cy = g.cy, show = g.open * (1 - smooth(0, 0.5, g.shut)); if (show <= 0.01 || !sa || !sb) return;
    var t1 = Math.max(n.t1 === undefined ? n.t0 : n.t1, n.t0 + 0.72), s = still ? 9 : t - t1, fh = R * 1.3, foot = cy + R * 0.88, A = show * g.al, hot = 1 - g.set, tone = { with: 'h', kind: 'g', hard: 't', apart: 'm' }[pr.rel] || 'm', T0 = 1.15, near = pr.rel === 'with' ? eS((s - T0) / 1.2) : 0, lead = eS((s - T0 - 1.6) / 0.8);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R * 1.05, 0, TAU); ctx.clip(); // they stand inside the wheel: its ring is the edge of the stage
    var ka = still ? 1 : eB(s / 0.6, 1.2), kb = still ? 1 : eB((s - 0.4) / 0.6, 1.2), xa = -0.38 * ka + 0.07 * near, xb = 0.38 * kb - 0.07 * near, hy = [0, 0];
    [[sa, ma, n.who, xa, g.col, 1, 0, eS(s / 0.25), pr.lead === 'a'], [sb, mb, pr.who, xb, pr.rgb || FLY, -1, 0.35, eS((s - 0.4) / 0.25), pr.lead === 'b']].forEach(function (e, i) {
      var sh = e[0], m = e[1], fw = fh * sh.width / sh.height; hy[i] = foot - fh + (m ? m.halo[1] : 0.28) * fh;
      liveFigure(ctx, i, e[2], sh, m, cx + e[3] * R, foot, fw, fh, { tone: tone, t1: t1 + T0 + e[6], toward: e[5], p0: null }, t, A * (still ? 1 : e[7]), e[4], still, hot, u, { flare: (e[8] ? 0.7 * lead : 0) + 0.5 * near, sc: e[8] ? 1 + 0.04 * lead : 1 }); });
    var my = (hy[0] + hy[1]) / 2, r = s - T0; ctx.globalCompositeOperation = 'lighter'; // what passes between them
    if (pr.rel === 'with' && near > 0.01) { glow(ctx, cx, my, R * 0.55, [255, 246, 220], 0.45 * near * A); if (!still) { var rg = (r % 2.4) / 2.4; ctx.strokeStyle = rgb(mix(g.col, [255, 255, 255], 0.6), A * near * (1 - rg)); ctx.lineWidth = Math.max(0.8, 1.2 * u); ctx.beginPath(); ctx.arc(cx, my, R * (0.15 + 0.75 * rg), 0, TAU); ctx.stroke(); } }
    else if (pr.rel === 'kind' && r > 0.3) for (var i2 = 0; i2 < 6; i2++) { var tw = still ? 0.6 : Math.max(0, Math.sin(TAU * (r * 0.7 + i2 * 0.31))) * eS((r - 0.3) / 0.6); spark(ctx, cx + (h01(i2 * 2.9) - 0.5) * R * 0.5, my - R * (0.28 + 0.3 * h01(i2 * 6.1)), R * 0.13 * tw, [255, 248, 220], tw * A, 0); }
    else if (pr.rel === 'hard' && !still && r > 0 && r < 0.9) { var fl = eW(r / 0.9, 0, 1); glow(ctx, cx, my, R * 0.5, [255, 120, 90], 0.5 * fl * A); spark(ctx, cx, my - R * 0.05, R * 0.5 * fl, [255, 220, 200], fl * A, 0.4); }
    ctx.restore();
  }
"""
s = s[:a] + live + s[b:]

# ---------- 3. the door hands over to the living figure
a = s.index("    if (n.pair) { pairPlay(ctx, st, n, {"); b = s.index("    ctx.restore(); return true;\n  }\n", a)
tail = "    var stage = { cx: cx, cy: cy, R: R, u: u, t: t, still: still, open: open, shut: shut, set: set, al: al, col: col, dh: dh, dy: dy, dw: dw, a: bd.a };\n    if (n.pair) pairLive(ctx, st, n, stage); else soloLive(ctx, st, n, stage); // who comes out of it, and how she moves, is above\n"
s = s[:a] + tail + s[b:]
for dead in ['puppetSheet', 'playOf(', 'pairPose', 'actExtra', 'ACT[', 'PUPS', 'SCRATCH', 'shine(ctx']:
    if dead in s: print('still there:', dead, s.count(dead))
open(p, 'w', encoding='utf-8').write(s)
