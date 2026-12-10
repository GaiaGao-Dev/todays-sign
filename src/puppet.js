/* Today's Sign: the one on duty as a paper theatre in the middle of the wheel.
   Flat shapes in a handful of inks, cut out and pinned at the joints: she breathes, tilts her head, the things she wears swing a little, and that is all.
   What a house has to show appears over her open hand; the mark of that house lights on the rim.
   Everything is drawn in one measure: the disc is 500 units in radius and (0, 0) is its middle. Every frame is a function of the time given. */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2, cache = {};
  function P(d) { return cache[d] || (cache[d] = new Path2D(d)); }
  function fl(ctx, d, col) { ctx.fillStyle = col; ctx.fill(P(d)); }
  function ln(ctx, d, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(P(d)); }
  function disc(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function ring(ctx, x, y, r, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
  function star(ctx, x, y, r, col, n, k, rot) { ctx.fillStyle = col; ctx.beginPath(); for (var i = 0; i < n * 2; i++) { var a = (rot || 0) + i * Math.PI / n - Math.PI / 2, rr = i % 2 ? r * k : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
  function at(ctx, x, y, rot, fn, sx, sy) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (sx !== undefined) ctx.scale(sx, sy === undefined ? sx : sy); fn(); ctx.restore(); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function easeOut(x) { x = clamp(x, 0, 1); return 1 - (1 - x) * (1 - x) * (1 - x); }
  function wave(t, period, lag) { return Math.sin(TAU * (t - (lag || 0)) / period); }
  var DEG = Math.PI / 180;

  // The inks. A stage has a ground, one strong disc behind her head, and a few inks for her; no ink is mixed with another.
  var INKS = {
    night:  { ground: '#170b12', deep: '#24131c', halo: '#b5382b', sil: '#3a1420', sleeve: '#2f6b5e', hair: '#c99b45', hairLine: '#8a6426', skin: '#efe4cf', skinShade: '#cdbfa6', gownA: '#efe4cf', gownB: '#2f6b5e', gownC: '#c99b45', metal: '#c99b45', glass: '#2f6b5e', light: '#efe4cf', rim: '#c99b45' },
    madder: { ground: '#b5382b', deep: '#9c2e23', halo: '#efe4cf', sil: '#170b12', sleeve: '#170b12', hair: '#170b12', hairLine: '#4a2a33', skin: '#efe4cf', skinShade: '#cdbfa6', gownA: '#170b12', gownB: '#efe4cf', gownC: '#c99b45', metal: '#c99b45', glass: '#2f6b5e', light: '#efe4cf', rim: '#170b12' },
    bone:   { ground: '#ece2ce', deep: '#ddd0b8', halo: '#b5382b', sil: '#170b12', sleeve: '#170b12', hair: '#c99b45', hairLine: '#8a6426', skin: '#a99d8c', skinShade: '#8a7f70', gownA: '#170b12', gownB: '#f7f1e3', gownC: '#c99b45', metal: '#c99b45', glass: '#2f6b5e', light: '#f7f1e3', rim: '#170b12' }
  };

  // ---- hands: the wrist is at (0, 0), the fingers point along +x, the thumb is on the upper side ----
  var HAND_OPEN = 'M0,-15 C16,-18 30,-20 42,-17 C48,-30 58,-42 69,-45 C76,-46 79,-39 74,-34 C67,-28 62,-21 60,-13 C76,-14 96,-12 110,-6 C117,-3 117,5 109,7 C95,9 80,10 64,15 C44,21 20,20 0,16 Z';
  var HAND_PINCH = 'M0,-16 C20,-20 40,-27 58,-26 C76,-25 94,-15 105,-6 C108,-3 105,1 100,0 C90,-4 80,-8 70,-7 C80,-3 92,1 102,3 C107,4 106,10 100,10 C88,11 76,11 67,15 C72,23 66,33 54,31 C40,29 20,22 0,16 Z';
  var HAND_GRIP = 'M-4,-14 C8,-20 26,-22 36,-16 C44,-12 46,-2 44,8 C42,18 34,24 22,24 C12,24 2,20 -4,14 Z';
  function hand(ctx, C, kind, shade) {
    if (kind === 'open') { fl(ctx, HAND_OPEN, C.skin); if (shade !== false) { ln(ctx, 'M70,-4 C84,-3 96,-1 108,2', C.skinShade, 2.2); ln(ctx, 'M66,4 C80,5 92,6 104,6', C.skinShade, 2.2); } }
    else if (kind === 'pinch') { fl(ctx, HAND_PINCH, C.skin); ln(ctx, 'M52,12 C58,18 60,24 56,28', C.skinShade, 2.2); ln(ctx, 'M40,10 C46,16 47,22 44,27', C.skinShade, 2.2); }
    else { fl(ctx, HAND_GRIP, C.skin); ln(ctx, 'M10,-12 C12,-2 12,8 10,18', C.skinShade, 2.2); ln(ctx, 'M22,-13 C24,-3 24,8 22,19', C.skinShade, 2.2); ln(ctx, 'M33,-10 C35,-2 35,6 33,14', C.skinShade, 2.2); }
  }

  // ---- what the houses hold: upright, (0, 0) in the middle, about 120 high ----
  var THING = {
    2: function (ctx, C) { fl(ctx, 'M-30,-22 C-40,-44 -14,-50 0,-38 C14,-50 40,-44 30,-22 Z', C.halo); fl(ctx, 'M-34,-12 C-50,20 -42,52 0,54 C42,52 50,20 34,-12 C20,-4 -20,-4 -34,-12 Z', C.halo); fl(ctx, 'M-30,-24 L30,-24 L26,-10 L-26,-10 Z', C.metal); disc(ctx, 50, 40, 15, C.metal); disc(ctx, 50, 40, 6, C.light); disc(ctx, 30, 56, 15, C.metal); disc(ctx, 30, 56, 6, C.light); star(ctx, 0, 20, 14, C.metal, 4, 0.42, 0); },
    3: function (ctx, C) { at(ctx, 0, 0, -8 * DEG, function () { fl(ctx, 'M-56,-36 L56,-36 L56,36 L-56,36 Z', C.light); ln(ctx, 'M-56,-36 L0,8 L56,-36', C.metal, 5); ln(ctx, 'M-56,36 L-16,-4 M56,36 L16,-4', C.metal, 3); disc(ctx, 0, 10, 14, C.halo); star(ctx, 0, 10, 8, C.light, 4, 0.42, 0); }); },
    5: function (ctx, C) { fl(ctx, 'M-60,-16 C-42,-38 -14,-30 0,-12 C14,-30 42,-38 60,-16 C58,18 30,32 10,12 C4,6 -4,6 -10,12 C-30,32 -58,18 -60,-16 Z', C.light); ctx.fillStyle = C.ground; ctx.beginPath(); ctx.ellipse(-29, -6, 14, 8, -0.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(29, -6, 14, 8, 0.2, 0, TAU); ctx.fill(); ln(ctx, 'M60,-12 C72,10 70,34 62,54', C.metal, 5); disc(ctx, 52, -34, 16, C.halo); ln(ctx, 'M58,-34 A7,7 0 1 1 51,-41', C.light, 3); fl(ctx, 'M38,-22 C30,-14 24,-14 20,-20 C28,-24 34,-26 38,-22 Z', C.glass); },
    6: function (ctx, C) { fl(ctx, 'M-32,-48 L32,-48 L26,-34 L-26,-34 Z', C.metal); fl(ctx, 'M-26,34 L26,34 L32,48 L-32,48 Z', C.metal); fl(ctx, 'M-24,-34 L24,-34 L24,34 L-24,34 Z', C.glass); ln(ctx, 'M-24,-18 L24,-30 M-24,0 L24,-12 M-24,18 L24,6 M-24,34 L24,24', C.light, 2.6); ln(ctx, 'M24,14 C52,22 42,48 66,56', C.glass, 4); },
    8: function (ctx, C) { ln(ctx, 'M-22,-26 C-22,-68 22,-68 22,-26', C.metal, 11); fl(ctx, 'M0,58 C-58,18 -54,-30 -25,-30 C-10,-30 0,-18 0,-8 C0,-18 10,-30 25,-30 C54,-30 58,18 0,58 Z', C.halo); disc(ctx, 0, 6, 9, C.ground); fl(ctx, 'M-5,10 L5,10 L8,30 L-8,30 Z', C.ground); at(ctx, 52, 34, 0.5, function () { ring(ctx, 0, 0, 9, C.metal, 5); ln(ctx, 'M9,0 L40,0 M30,0 L30,10 M38,0 L38,8', C.metal, 5); }); },
    9: function (ctx, C) { ln(ctx, 'M0,24 L0,-60', C.metal, 5); fl(ctx, 'M7,-54 C42,-32 46,-6 42,14 L7,14 Z', C.light); fl(ctx, 'M-7,-42 C-36,-24 -40,-4 -36,14 L-7,14 Z', C.light); fl(ctx, 'M0,-64 L24,-57 L0,-50 Z', C.halo); fl(ctx, 'M-58,22 L58,22 C48,46 22,54 0,54 C-22,54 -48,46 -58,22 Z', C.metal); ln(ctx, 'M-66,64 q11,-11 22,0 t22,0 t22,0 t22,0 t22,0 t22,0', C.glass, 4); },
    12: function (ctx, C) { fl(ctx, 'M-58,-46 L58,-46 L50,-30 L-50,-30 Z', C.halo); ln(ctx, 'M-58,-30 q9.6,12 19.3,0 t19.3,0 t19.3,0 t19.3,0 t19.3,0 t19.3,0', C.metal, 3); ln(ctx, 'M-50,-30 L-50,44 M50,-30 L50,44', C.metal, 6); fl(ctx, 'M-46,-4 C-46,-16 -16,-16 -16,-4 L-16,10 L-46,10 Z', C.light); fl(ctx, 'M-54,10 L54,10 L54,32 L-54,32 Z', C.light); fl(ctx, 'M-10,8 L54,8 L54,32 L-10,32 Z', C.glass); star(ctx, 0, -64, 10, C.light, 4, 0.4, 0); },
    7: function (ctx, C) { ring(ctx, -20, 6, 32, C.metal, 11); ring(ctx, 22, -8, 32, C.metal, 11); ctx.save(); ctx.beginPath(); ctx.rect(-6, -46, 22, 30); ctx.clip(); ring(ctx, -20, 6, 32, C.metal, 11); ctx.restore(); star(ctx, 22, -44, 13, C.light, 4, 0.42, Math.PI / 4); },
    4: function (ctx, C) { ring(ctx, 0, -56, 11, C.metal, 6); fl(ctx, 'M-30,-40 L30,-40 L22,-28 L-22,-28 Z', C.metal); fl(ctx, 'M-24,-28 L24,-28 L30,40 L-30,40 Z', C.light); fl(ctx, 'M0,-14 C14,2 12,20 0,28 C-12,20 -14,2 0,-14 Z', C.halo); ln(ctx, 'M-24,-28 L-30,40 M24,-28 L30,40 M0,-28 L0,-18', C.metal, 6); fl(ctx, 'M-36,40 L36,40 L28,54 L-28,54 Z', C.metal); },
    11: function (ctx, C) { fl(ctx, 'M-36,-54 L36,-54 C36,-12 20,6 0,8 C-20,6 -36,-12 -36,-54 Z', C.metal); fl(ctx, 'M-28,-46 L28,-46 C27,-36 24,-28 20,-22 L-20,-22 C-24,-28 -27,-36 -28,-46 Z', C.halo); fl(ctx, 'M-5,6 L5,6 L5,40 L-5,40 Z', C.metal); fl(ctx, 'M-28,54 C-26,42 -10,38 0,38 C10,38 26,42 28,54 Z', C.metal); disc(ctx, 0, 22, 9, C.metal); },
    10: function (ctx, C) { fl(ctx, 'M-48,30 L-56,-30 L-28,-4 L0,-48 L28,-4 L56,-30 L48,30 Z', C.metal); fl(ctx, 'M-50,30 L50,30 L50,46 L-50,46 Z', C.metal); disc(ctx, -56, -34, 8, C.light); disc(ctx, 0, -54, 9, C.light); disc(ctx, 56, -34, 8, C.light); star(ctx, 0, 6, 13, C.halo, 4, 0.42, 0); ln(ctx, 'M-44,38 L44,38', C.ground, 3); }
  };

  // ---- the stage ----
  function grainTile() { if (grainTile.cv) return grainTile.cv; var cv = document.createElement('canvas'); cv.width = cv.height = 192; var g = cv.getContext('2d'), im = g.createImageData(192, 192), s = 7; for (var i = 0; i < im.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; var v = (s >> 8) & 255, dark = v < 128; im.data[i] = im.data[i + 1] = im.data[i + 2] = dark ? 0 : 255; im.data[i + 3] = Math.abs(v - 128) * 0.2; } g.putImageData(im, 0, 0); return (grainTile.cv = cv); }
  function stage(ctx, C, q) {
    disc(ctx, 0, 0, 500, C.ground);
    ring(ctx, 0, 0, 474, C.rim, 5);
    for (var i = 0; i < 12; i++) { var a = i * TAU / 12 - Math.PI / 2 + TAU / 24; disc(ctx, Math.cos(a) * 474, Math.sin(a) * 474, 7, C.rim); }
    if (q.ang !== null && q.on > 0.01) { var hy0 = FY - 98 * FS, ex = Math.cos(q.ang) * 474, ey = Math.sin(q.ang) * 474, da = Math.atan2(ey - hy0, ex), sx = Math.cos(da) * 256, sy = hy0 + Math.sin(da) * 256; ctx.strokeStyle = C.light; ctx.lineWidth = 3.4; ctx.setLineDash([3, 13]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (ex - sx) * q.on, sy + (ey - sy) * q.on); ctx.stroke(); ctx.setLineDash([]); disc(ctx, ex, ey, 17 * q.on, C.ground); star(ctx, ex, ey, 25 * q.on * (0.86 + 0.14 * wave(q.t, 1.9)), C.light, 4, 0.38, q.ang); }
    var S = [[-392, -150, 20], [392, -150, 20], [-300, -330, 13], [300, -330, 13], [-430, 40, 11], [430, 40, 11], [-356, 250, 13], [356, 250, 13], [-204, 400, 9], [204, 400, 9]];
    for (i = 0; i < S.length; i++) { var k = 0.72 + 0.28 * Math.max(0, wave(q.t, 2.6 + (i % 3) * 0.7, i * 0.9)); star(ctx, S[i][0], S[i][1], S[i][2] * k, i % 3 ? C.metal : C.light, 4, 0.36, 0); }
  }

  // ---- Venus ----
  // Her own measure: (0, 0) is the pit of her neck; she is set on the stage 1.62 times this size. She is seen from the waist up, so that her head and
  // her hands are large enough to read on a telephone.
  var FS = 1.62, FY = 14;
  function limb(ctx, x0, y0, w0, x1, y1, w1, col) { var a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2); ctx.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); ctx.arc(x1, y1, w1 / 2, a + Math.PI / 2, a - Math.PI / 2, true); ctx.lineTo(x0 - nx * w0 / 2, y0 - ny * w0 / 2); ctx.arc(x0, y0, w0 / 2, a - Math.PI / 2, a + Math.PI / 2, true); ctx.closePath(); ctx.fill(); }
  function venus(ctx, C, q) {
    var t = q.t, br = wave(t, 4.2), tilt = (2 * wave(t, 6.4, 0.7) + 3.6 * q.look) * DEG, lock = (2.4 * wave(t, 6.4, 1.1) + 2.4 * q.look) * DEG, ear = (8 * wave(t, 6.4, 1.3) + 3 * wave(t, 1.6) + 7 * q.look) * DEG, sgn;
    at(ctx, 0, FY, 0, function () {
      // the skirt: what shows of it is a broad foot for her to stand on, the sea's scales down the panel in front
      fl(ctx, 'M-42,196 L42,196 C70,236 150,290 250,344 L-250,344 C-150,290 -70,236 -42,196 Z', C.gownA);
      ctx.save(); ctx.clip(P('M0,214 C22,252 60,300 96,344 L-96,344 C-60,300 -22,252 0,214 Z')); ctx.fillStyle = C.gownB; ctx.fillRect(-110, 200, 220, 160); ctx.strokeStyle = C.gownC; ctx.lineWidth = 2.4; for (var r = 0; r < 6; r++) for (var c = -4; c <= 4; c++) { ctx.beginPath(); ctx.arc(c * 26 + (r % 2 ? 13 : 0), 246 + r * 22, 13, Math.PI, TAU); ctx.stroke(); } ctx.restore();
      ln(ctx, 'M0,214 C22,252 60,300 96,344 M0,214 C-22,252 -60,300 -96,344', C.gownC, 3.4);
      at(ctx, 0, 200, 0.35 * DEG * wave(t, 8.4), function () { // above the waist she rides on her breath
        ctx.translate(0, -200 - 2.2 * br);
        // both sleeves from shoulder to elbow, and what hangs from the elbows
        for (sgn = -1; sgn <= 1; sgn += 2) at(ctx, sgn * 96, 44, 0, function () { upper(ctx, C, sgn, q); });
        // shoulders and neck, in shadow like her face
        fl(ctx, 'M-17,-50 L-20,2 C-48,8 -80,16 -96,34 L-78,66 L78,66 L96,34 C80,16 48,8 20,2 L17,-50 Z', C.sil);
        // the bodice, and Venus's shell opened on it
        fl(ctx, 'M-78,42 C-46,56 -24,62 0,62 C24,62 46,56 78,42 C84,92 62,150 42,200 L-42,200 C-62,150 -84,92 -78,42 Z', C.gownA);
        ctx.save(); ctx.clip(P('M-64,58 C-40,66 -20,70 0,70 C20,70 40,66 64,58 C66,100 52,150 36,192 L-36,192 C-52,150 -66,100 -64,58 Z')); for (var w = 0; w < 7; w++) { var a0 = (-153 + w * 18) * DEG; ctx.fillStyle = w % 2 ? C.gownC : C.gownB; ctx.beginPath(); ctx.moveTo(0, 204); ctx.arc(0, 204, 170, a0, a0 + 18 * DEG); ctx.closePath(); ctx.fill(); } ctx.restore();
        fl(ctx, 'M-44,190 L44,190 L42,204 L-42,204 Z', C.gownC);
        ln(ctx, 'M-19,-14 Q0,-5 19,-14', C.light, 5); ln(ctx, 'M0,-8 L0,6', C.metal, 2.6); ring(ctx, 0, 14, 7, C.metal, 3.4); ln(ctx, 'M0,21 L0,34 M-6,28 L6,28', C.metal, 3.4);
        // her head: the hair behind, the face, the hairline over it, pearls, her star
        at(ctx, 0, 0, tilt, function () {
          for (sgn = -1; sgn <= 1; sgn += 2) at(ctx, 0, -98, lock * 0.5 * sgn, function () { ctx.scale(sgn, 1); fl(ctx, 'M0,-74 C54,-76 86,-44 90,-2 C94,36 116,58 120,96 C124,132 104,154 80,152 C62,150 54,132 58,112 C62,84 52,60 46,28 L0,28 Z', C.hair); disc(ctx, 90, 128, 30, C.hair); ln(ctx, 'M32,-64 C66,-54 76,-22 78,2 C82,38 104,60 108,94', C.hairLine, 3); ln(ctx, 'M56,-40 C62,-10 60,24 72,50', C.hairLine, 3); ln(ctx, 'M104,128 A14,14 0 1 1 90,114', C.hairLine, 3); });
          fl(ctx, 'M0,-153 C30,-153 45,-128 45,-98 C45,-68 26,-42 0,-38 C-26,-42 -45,-68 -45,-98 C-45,-128 -30,-153 0,-153 Z', C.sil);
          fl(ctx, 'M0,-160 C-26,-158 -49,-136 -51,-94 C-40,-122 -18,-138 0,-140 C18,-138 40,-122 51,-94 C49,-136 26,-158 0,-160 Z', C.hair); ln(ctx, 'M0,-170 L0,-141', C.hairLine, 2.6);
          for (var p = -3; p <= 3; p++) { var pa = (-90 + p * 16) * DEG; disc(ctx, Math.cos(pa) * 50, -100 + Math.sin(pa) * 58, p ? 3.6 : 5.4, C.light); }
          star(ctx, 0, -188, 17, C.light, 8, 0.46, 0);
          for (sgn = -1; sgn <= 1; sgn += 2) at(ctx, sgn * 47, -84, ear, function () { disc(ctx, 0, 3, 3, C.metal); fl(ctx, 'M0,7 C7,19 7,29 0,33 C-7,29 -7,19 0,7 Z', C.light); });
        });
        // the forearms come in front of her hair: on our left the glass she holds up, on our right the open hand, and what the house has set over it
        at(ctx, -96, 44, 0, function () { fore(ctx, C, -1, (1.2 * wave(t, 5.3) + 7 * q.raise) * DEG, 'grip', q); });
        at(ctx, 96, 44, 0, function () { fore(ctx, C, 1, (1.4 * wave(t, 4.7, 0.3) - 7 * q.lift) * DEG, 'open', q); });
      });
    }, FS);
  }
  var EX = 50, EY = 128; // the elbow, from the shoulder
  function upper(ctx, C, side, q) {
    ctx.scale(side, 1); var sway = (1.3 * wave(q.t, 6.4, 1.6 + (side > 0 ? 0.2 : 0)) * side + 1.4 * q.look) * DEG;
    at(ctx, EX, EY, sway * side, function () { fl(ctx, 'M-18,-16 C-19,50 -2,130 32,206 C36,130 38,50 22,-16 Z', C.sleeve); ln(ctx, 'M-18,-10 C-19,50 -2,130 32,206', C.gownC, 3); }); // the long sleeve that hangs from the elbow
    limb(ctx, 0, 0, 44, EX, EY, 30, C.sleeve); disc(ctx, 0, 0, 29, C.sleeve); ln(ctx, 'M-10,-18 C-15,-6 -15,6 -12,18 M4,-25 C0,-9 0,7 4,21 M17,-19 C15,-7 15,7 19,17', C.gownC, 2.4);
  }
  function fore(ctx, C, side, swing, kind, q) { // the forearm turns at the elbow
    ctx.scale(side, 1);
    at(ctx, EX, EY, swing, function () {
      if (kind === 'grip') {
        limb(ctx, 0, 0, 30, 26, -96, 20, C.sleeve); limb(ctx, 23, -84, 28, 27, -99, 27, C.gownC);
        at(ctx, 29, -108, (-86 + 2.4 * wave(q.t, 5.3, 0.4)) * DEG, function () { ln(ctx, 'M-10,0 L84,0', C.metal, 7); hand(ctx, C, 'grip'); at(ctx, 122, 0, 0, function () { ring(ctx, 0, 0, 41, C.metal, 9); disc(ctx, 0, 0, 35, C.glass); ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 35, 0, TAU); ctx.clip(); var gx = -90 + 420 * ((q.t / 5.2) % 1); ctx.fillStyle = C.light; ctx.beginPath(); ctx.moveTo(gx - 10, -40); ctx.lineTo(gx - 30, 40); ctx.lineTo(gx - 16, 40); ctx.lineTo(gx + 4, -40); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.moveTo(gx + 12, -40); ctx.lineTo(gx - 8, 40); ctx.lineTo(gx - 3, 40); ctx.lineTo(gx + 17, -40); ctx.closePath(); ctx.fill(); ctx.restore(); }); });
      } else {
        limb(ctx, 0, 0, 30, 28, -94, 20, C.sleeve); limb(ctx, 24, -82, 28, 29, -97, 27, C.gownC);
        at(ctx, 31, -106, (-64 + 2.6 * wave(q.t, 4.7, 0.5)) * DEG, function () { hand(ctx, C, 'open'); });
        if (q.thing) at(ctx, 62, -236 - 3 * wave(q.t, 3.1), -swing, function () { held(ctx, C, q); }); // over her fingers, not in them: it is the house's, and she only shows it
      }
    });
  }
  // What a house has to show comes the way everything here comes: a gathering, a peak of light two frames long, and it is there, a little too large, and settles.
  function held(ctx, C, q) {
    var c = q.since, peak = Math.max(0, 1 - Math.abs(c - 0.2) / 0.09), there = c >= 0.2 ? 1 : 0, set = easeOut((c - 0.2) / 0.55), k = there * (1.16 - 0.16 * set), i;
    if (c < 0.2) { for (i = 0; i < 5; i++) { var a = i * TAU / 5 + c * 4, r = 70 * (1 - c / 0.2); star(ctx, Math.cos(a) * r, Math.sin(a) * r, 7, C.light, 4, 0.36, 0); } return; }
    if (q.fade < 1) ctx.globalAlpha *= q.fade;
    for (i = 0; i < 3; i++) { var a2 = i * 2.1 + 0.4, tw = Math.max(0, wave(q.t, 1.7 + i * 0.5, i * 0.6)); star(ctx, Math.cos(a2) * 78, Math.sin(a2) * 70, 5 + 8 * tw, i ? C.metal : C.light, 4, 0.36, 0); }
    at(ctx, 0, 0, 0, function () { THING[q.thing](ctx, C); }, k * 0.86);
    if (peak > 0.01) { ctx.globalAlpha *= peak; star(ctx, 0, 0, 150, C.light, 4, 0.2, 0); star(ctx, 0, 0, 96, C.light, 4, 0.3, Math.PI / 4); disc(ctx, 0, 0, 44, C.light); }
  }

  var WHO = { venus: venus };
  function draw(ctx, who, cx, cy, R, t, o) { // o: { ink, house, ang, since, gone: { house, ang, since }, still, al, twos }
    o = o || {}; var fig = WHO[who]; if (!fig) return false; var C = INKS[o.ink || 'night'], k = R / 500, tq = o.still ? 0 : o.twos === false ? t : Math.floor(t * 12) / 12, since = o.still ? 9 : (o.since === undefined ? -1 : o.since), come = since < 0 ? 0 : easeOut(since / 0.5);
    var has = !!THING[o.house], gone = !has && o.gone && THING[o.gone.house] ? o.gone : null, on = o.house ? come : 0;
    var q = { t: tq, look: on * (o.house === 1 ? -1 : 0.8), lift: has ? on : 0, raise: o.house === 1 ? on : 0, ang: o.house && o.ang !== undefined ? o.ang : null, on: on, thing: has ? o.house : gone ? gone.house : 0, since: has ? since : 9, fade: has ? 1 : gone ? 1 - smooth(0, 0.25, gone.since) : 1 };
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.globalAlpha *= o.al === undefined ? 1 : o.al; ctx.beginPath(); ctx.arc(0, 0, 500, 0, TAU); ctx.clip();
    stage(ctx, C, q);
    var hy = FY - 98 * FS; disc(ctx, 0, hy, 204, C.halo); for (var i = 0; i < 20; i++) { var a = i * TAU / 20 + tq * 0.05; disc(ctx, Math.cos(a) * 230, hy + Math.sin(a) * 230, 5.4, C.metal); } ring(ctx, 0, hy, 252, C.metal, 3.6);
    fig(ctx, C, q);
    if (o.grain !== false) { ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha *= 0.55; ctx.fillStyle = ctx.createPattern(grainTile(), 'repeat'); ctx.save(); ctx.scale(1 / k, 1 / k); ctx.fillRect(-500 * k, -500 * k, 1000 * k, 1000 * k); ctx.restore(); }
    ctx.restore(); return true;
  }
  root.TSPuppet = { has: function (who) { return !!WHO[who]; }, draw: draw, INKS: INKS, things: function () { return Object.keys(THING).map(Number); } };
})(window);
