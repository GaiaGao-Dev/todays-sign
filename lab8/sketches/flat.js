/* Today's Sign: flat sketches of the guardians, for the owner to paint from.
   Each is drawn the way the flat Venus was (the sketch her layered Venus was painted from): the same canvas (1086 by 1448), the same round stage
   (its middle at 543, 612, reaching 566), the same stance: seen from the waist up, no face, on our left a hand that holds what is the
   guardian's own, on our right an open hand with something of a house standing over its fingers. Flat inks only. These are sketches of who
   stands where and wears what; the painting, and the cutting into layers, is hers. `python3 lab8/sketches/render.py` writes them to lab8/sketches/out. */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2, DEG = Math.PI / 180, cache = {};
  function P(d) { return cache[d] || (cache[d] = new Path2D(d)); }
  function P2(d) { return typeof d === 'string' ? P(d) : d; }
  function fl(ctx, d, col) { ctx.fillStyle = col; ctx.fill(P2(d)); }
  function ln(ctx, d, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(P2(d)); }
  function disc(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function ring(ctx, x, y, r, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
  function star(ctx, x, y, r, col, n, k, rot) { ctx.fillStyle = col; ctx.beginPath(); for (var i = 0; i < n * 2; i++) { var a = (rot || 0) + i * Math.PI / n - Math.PI / 2, rr = i % 2 ? r * k : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
  function at(ctx, x, y, rot, fn, sx, sy) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (sx !== undefined) ctx.scale(sx, sy === undefined ? sx : sy); fn(); ctx.restore(); }
  function poly(ctx, pts, col) { ctx.fillStyle = col; ctx.beginPath(); for (var i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fill(); }
  function ell(ctx, x, y, rx, ry, rot, col, w) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU); if (w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke(); } else { ctx.fillStyle = col; ctx.fill(); } }
  function rays(ctx, x, y, r0, r1, n, half, col, rot, r1b) { ctx.fillStyle = col; for (var i = 0; i < n; i++) { var a = (rot || 0) + i * TAU / n, rr = r1b && i % 2 ? r1b : r1; ctx.beginPath(); ctx.moveTo(x + Math.cos(a - half) * r0, y + Math.sin(a - half) * r0); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); ctx.lineTo(x + Math.cos(a + half) * r0, y + Math.sin(a + half) * r0); ctx.closePath(); ctx.fill(); } }
  function fan(ctx, x, y, r, a0, a1, n, colA, colB) { for (var i = 0; i < n; i++) { var b0 = a0 + (a1 - a0) * i / n, b1 = a0 + (a1 - a0) * (i + 1) / n; ctx.fillStyle = i % 2 ? colB : colA; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, r, b0, b1); ctx.closePath(); ctx.fill(); } }
  function limb(ctx, x0, y0, w0, x1, y1, w1, col) { var a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a), ny = Math.cos(a); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x0 + nx * w0 / 2, y0 + ny * w0 / 2); ctx.lineTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); ctx.arc(x1, y1, w1 / 2, a + Math.PI / 2, a - Math.PI / 2, true); ctx.lineTo(x0 - nx * w0 / 2, y0 - ny * w0 / 2); ctx.arc(x0, y0, w0 / 2, a - Math.PI / 2, a + Math.PI / 2, true); ctx.closePath(); ctx.fill(); }
  function clipTo(ctx, d, fn) { ctx.save(); ctx.clip(P2(d)); fn(); ctx.restore(); }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  var K = null; // the things of the houses below ask for nothing of the card

  // ---- hands: the wrist is at (0, 0), the fingers point along +x, the thumb is on the upper side ----
  var HAND_OPEN = 'M0,-15 C16,-18 30,-20 42,-17 C48,-30 58,-42 69,-45 C76,-46 79,-39 74,-34 C67,-28 62,-21 60,-13 C76,-14 96,-12 110,-6 C117,-3 117,5 109,7 C95,9 80,10 64,15 C44,21 20,20 0,16 Z';
  var HAND_GRIP = 'M-4,-14 C8,-20 26,-22 36,-16 C44,-12 46,-2 44,8 C42,18 34,24 22,24 C12,24 2,20 -4,14 Z';
  function hand(ctx, C, kind) {
    if (kind === 'open') { fl(ctx, HAND_OPEN, C.skin); ln(ctx, 'M70,-4 C84,-3 96,-1 108,2', C.skinShade, 2.2); ln(ctx, 'M66,4 C80,5 92,6 104,6', C.skinShade, 2.2); }
    else { fl(ctx, HAND_GRIP, C.skin); ln(ctx, 'M10,-12 C12,-2 12,8 10,18', C.skinShade, 2.2); ln(ctx, 'M22,-13 C24,-3 24,8 22,19', C.skinShade, 2.2); ln(ctx, 'M33,-10 C35,-2 35,6 33,14', C.skinShade, 2.2); }
  }

  // ---- what the houses hold, drawn flat (upright, (0, 0) in the middle, about 120 high), then set in enamel like the small pictures of the card ----
  function fl(ctx, d, col) { ctx.fillStyle = col; ctx.fill(P2(d)); }
  function ln(ctx, d, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(P2(d)); }
  function disc(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function ring(ctx, x, y, r, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
  function star(ctx, x, y, r, col, n, k, rot) { ctx.fillStyle = col; ctx.beginPath(); for (var i = 0; i < n * 2; i++) { var a = (rot || 0) + i * Math.PI / n - Math.PI / 2, rr = i % 2 ? r * k : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
  var THING = {
    2: function (ctx, C) { fl(ctx, 'M-30,-22 C-40,-44 -14,-50 0,-38 C14,-50 40,-44 30,-22 Z', C.halo); fl(ctx, 'M-34,-12 C-50,20 -42,52 0,54 C42,52 50,20 34,-12 C20,-4 -20,-4 -34,-12 Z', C.halo); fl(ctx, 'M-30,-24 L30,-24 L26,-10 L-26,-10 Z', C.metal); disc(ctx, 50, 40, 15, C.metal); disc(ctx, 50, 40, 6, C.light); disc(ctx, 30, 56, 15, C.metal); disc(ctx, 30, 56, 6, C.light); star(ctx, 0, 20, 14, C.metal, 4, 0.42, 0); },
    3: function (ctx, C) { at(ctx, 0, 0, -8 * DEG, function () { fl(ctx, 'M-56,-36 L56,-36 L56,36 L-56,36 Z', C.light); ln(ctx, 'M-56,-36 L0,8 L56,-36', C.metal, 5); ln(ctx, 'M-56,36 L-16,-4 M56,36 L16,-4', C.metal, 3); disc(ctx, 0, 10, 14, C.halo); star(ctx, 0, 10, 8, C.light, 4, 0.42, 0); }); },
    4: function (ctx, C) { ring(ctx, 0, -56, 11, C.metal, 6); fl(ctx, 'M-30,-40 L30,-40 L22,-28 L-22,-28 Z', C.metal); fl(ctx, 'M-24,-28 L24,-28 L30,40 L-30,40 Z', C.light); fl(ctx, 'M0,-14 C14,2 12,20 0,28 C-12,20 -14,2 0,-14 Z', C.halo); ln(ctx, 'M-24,-28 L-30,40 M24,-28 L30,40 M0,-28 L0,-18', C.metal, 6); fl(ctx, 'M-36,40 L36,40 L28,54 L-28,54 Z', C.metal); },
    5: function (ctx, C) { fl(ctx, 'M-60,-16 C-42,-38 -14,-30 0,-12 C14,-30 42,-38 60,-16 C58,18 30,32 10,12 C4,6 -4,6 -10,12 C-30,32 -58,18 -60,-16 Z', C.light); ctx.fillStyle = C.ground; ctx.beginPath(); ctx.ellipse(-29, -6, 14, 8, -0.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(29, -6, 14, 8, 0.2, 0, TAU); ctx.fill(); ln(ctx, 'M60,-12 C72,10 70,34 62,54', C.metal, 5); disc(ctx, 52, -34, 16, C.halo); ln(ctx, 'M58,-34 A7,7 0 1 1 51,-41', C.light, 3); fl(ctx, 'M38,-22 C30,-14 24,-14 20,-20 C28,-24 34,-26 38,-22 Z', C.glass); },
    6: function (ctx, C) { fl(ctx, 'M-32,-48 L32,-48 L26,-34 L-26,-34 Z', C.metal); fl(ctx, 'M-26,34 L26,34 L32,48 L-32,48 Z', C.metal); fl(ctx, 'M-24,-34 L24,-34 L24,34 L-24,34 Z', C.glass); ln(ctx, 'M-24,-18 L24,-30 M-24,0 L24,-12 M-24,18 L24,6 M-24,34 L24,24', C.light, 2.6); ln(ctx, 'M24,14 C52,22 42,48 66,56', C.glass, 4); },
    7: function (ctx, C) { ring(ctx, -20, 6, 32, C.metal, 11); ring(ctx, 22, -8, 32, C.metal, 11); ctx.save(); ctx.beginPath(); ctx.rect(-6, -46, 22, 30); ctx.clip(); ring(ctx, -20, 6, 32, C.metal, 11); ctx.restore(); star(ctx, 22, -44, 13, C.light, 4, 0.42, Math.PI / 4); },
    8: function (ctx, C) { ln(ctx, 'M-22,-26 C-22,-68 22,-68 22,-26', C.metal, 11); fl(ctx, 'M0,58 C-58,18 -54,-30 -25,-30 C-10,-30 0,-18 0,-8 C0,-18 10,-30 25,-30 C54,-30 58,18 0,58 Z', C.halo); disc(ctx, 0, 6, 9, C.ground); fl(ctx, 'M-5,10 L5,10 L8,30 L-8,30 Z', C.ground); at(ctx, 52, 34, 0.5, function () { ring(ctx, 0, 0, 9, C.metal, 5); ln(ctx, 'M9,0 L40,0 M30,0 L30,10 M38,0 L38,8', C.metal, 5); }); },
    9: function (ctx, C) { ln(ctx, 'M0,24 L0,-60', C.metal, 5); fl(ctx, 'M7,-54 C42,-32 46,-6 42,14 L7,14 Z', C.light); fl(ctx, 'M-7,-42 C-36,-24 -40,-4 -36,14 L-7,14 Z', C.light); fl(ctx, 'M0,-64 L24,-57 L0,-50 Z', C.halo); fl(ctx, 'M-58,22 L58,22 C48,46 22,54 0,54 C-22,54 -48,46 -58,22 Z', C.metal); ln(ctx, 'M-66,64 q11,-11 22,0 t22,0 t22,0 t22,0 t22,0 t22,0', C.glass, 4); },
    10: function (ctx, C) { fl(ctx, 'M-48,30 L-56,-30 L-28,-4 L0,-48 L28,-4 L56,-30 L48,30 Z', C.metal); fl(ctx, 'M-50,30 L50,30 L50,46 L-50,46 Z', C.metal); disc(ctx, -56, -34, 8, C.light); disc(ctx, 0, -54, 9, C.light); disc(ctx, 56, -34, 8, C.light); star(ctx, 0, 6, 13, C.halo, 4, 0.42, 0); ln(ctx, 'M-44,38 L44,38', C.ground, 3); },
    11: function (ctx, C) { fl(ctx, 'M-36,-54 L36,-54 C36,-12 20,6 0,8 C-20,6 -36,-12 -36,-54 Z', C.metal); fl(ctx, 'M-28,-46 L28,-46 C27,-36 24,-28 20,-22 L-20,-22 C-24,-28 -27,-36 -28,-46 Z', C.halo); fl(ctx, 'M-5,6 L5,6 L5,40 L-5,40 Z', C.metal); fl(ctx, 'M-28,54 C-26,42 -10,38 0,38 C10,38 26,42 28,54 Z', C.metal); disc(ctx, 0, 22, 9, C.metal); },
    12: function (ctx, C) { fl(ctx, 'M-58,-46 L58,-46 L50,-30 L-50,-30 Z', C.halo); ln(ctx, 'M-58,-30 q9.6,12 19.3,0 t19.3,0 t19.3,0 t19.3,0 t19.3,0 t19.3,0', C.metal, 3); ln(ctx, 'M-50,-30 L-50,44 M50,-30 L50,44', C.metal, 6); fl(ctx, 'M-46,-4 C-46,-16 -16,-16 -16,-4 L-16,10 L-46,10 Z', C.light); fl(ctx, 'M-54,10 L54,10 L54,32 L-54,32 Z', C.light); fl(ctx, 'M-10,8 L54,8 L54,32 L-10,32 Z', C.glass); star(ctx, 0, -64, 10, C.light, 4, 0.4, 0); }
  };

  // ---- the measure of a figure: (0, 0) is the pit of the neck; it is set on the stage 1.62 times this size (the stage is 500 in radius) ----
  var FS = 1.62, FY = 14, EX = 50, EY = 128, HEAD = 'M0,-153 C30,-153 45,-128 45,-98 C45,-68 26,-42 0,-38 C-26,-42 -45,-68 -45,-98 C-45,-128 -30,-153 0,-153 Z';
  var SHOULDERS = 'M-17,-50 L-20,2 C-48,8 -80,16 -96,34 L-78,66 L78,66 L96,34 C80,16 48,8 20,2 L17,-50 Z', SHOULDERS_M = 'M-21,-50 L-24,0 C-54,6 -90,14 -110,34 L-90,70 L90,70 L110,34 C90,14 54,6 24,0 L21,-50 Z';
  var BODICE = 'M-78,42 C-46,56 -24,62 0,62 C24,62 46,56 78,42 C84,92 62,150 42,200 L-42,200 C-62,150 -84,92 -78,42 Z', CHEST = 'M-92,42 C-54,58 -26,62 0,62 C26,62 54,58 92,42 C96,96 80,150 64,200 L-64,200 C-80,150 -96,96 -92,42 Z';
  var SKIRT = 'M-42,196 L42,196 C70,236 150,290 250,344 L330,470 L-330,470 L-250,344 C-150,290 -70,236 -42,196 Z', KILT = 'M-64,196 L64,196 C84,240 140,300 210,350 L280,470 L-280,470 L-210,350 C-140,300 -84,240 -64,196 Z';
  var HAIRLINE = 'M0,-160 C-26,-158 -49,-136 -51,-94 C-40,-122 -18,-138 0,-140 C18,-138 40,-122 51,-94 C49,-136 26,-158 0,-160 Z';
  function stage(ctx, C) {
    ctx.fillStyle = C.ground; ctx.fillRect(-600, -620, 1200, 1400); ring(ctx, 0, 0, 474, C.rim, 5);
    for (var i = 0; i < 12; i++) { var a = i * TAU / 12 - Math.PI / 2 + TAU / 24; disc(ctx, Math.cos(a) * 474, Math.sin(a) * 474, 7, C.rim); }
    var S = [[-392, -150, 20], [392, -150, 20], [-300, -330, 13], [300, -330, 13], [-430, 40, 11], [430, 40, 11], [-356, 250, 13], [356, 250, 13]];
    for (i = 0; i < S.length; i++) star(ctx, S[i][0], S[i][1], S[i][2], i % 3 ? C.metal : C.light, 4, 0.36, 0);
  }
  // an upper arm, from the shoulder (0, 0) to the elbow; side -1 is on our left. style: sleeve (a long one hanging from the elbow), plain, puff, bell, bare, plate
  function upper(ctx, C, side, style, o) {
    o = o || {}; ctx.scale(side, 1); var col = o.col || C.sleeve, trim = o.trim || C.gownC;
    if (style === 'sleeve') at(ctx, EX, EY, 0, function () { fl(ctx, 'M-18,-16 C-19,50 -2,130 32,206 C36,130 38,50 22,-16 Z', col); ln(ctx, 'M-18,-10 C-19,50 -2,130 32,206', trim, 3); });
    if (style === 'bell') at(ctx, EX, EY, 0, function () { fl(ctx, 'M-30,-30 C-40,40 -30,120 10,190 C40,150 54,60 34,-24 Z', col); ln(ctx, 'M-30,-24 C-40,40 -30,120 10,190 C40,150 54,60 34,-20', trim, 3); });
    if (style === 'bare') { limb(ctx, 0, 0, 40, EX, EY, 28, C.sil); disc(ctx, 0, 0, 30, col); ln(ctx, 'M-22,22 C-6,34 14,36 32,26', trim, 4); ln(ctx, 'M22,92 L52,84', trim, 5); return; }
    limb(ctx, 0, 0, style === 'bell' ? 50 : 44, EX, EY, style === 'bell' ? 44 : 30, col); disc(ctx, 0, 0, style === 'puff' ? 40 : 29, col);
    if (style === 'puff') { ln(ctx, 'M-22,-30 C-34,-8 -32,14 -20,32 M-2,-38 C-10,-12 -8,14 2,36 M20,-32 C14,-10 16,12 26,30', trim, 2.6); ln(ctx, 'M-26,30 C-6,42 18,42 36,26', trim, 5); }
    else if (style === 'plate') { fl(ctx, 'M-40,6 C-42,-26 -20,-44 6,-44 C30,-44 46,-26 46,0 C46,14 40,24 30,30 C10,18 -16,14 -40,6 Z', C.gownA); ln(ctx, 'M-40,6 C-16,14 10,18 30,30', C.metal, 4); ln(ctx, 'M-34,-12 C-10,-6 16,-2 42,10', C.metal, 2.6); disc(ctx, 4, -26, 4.4, C.metal); disc(ctx, -18, -20, 3.4, C.metal); disc(ctx, 26, -18, 3.4, C.metal); }
    else ln(ctx, 'M-10,-18 C-15,-6 -15,6 -12,18 M4,-25 C0,-9 0,7 4,21 M17,-19 C15,-7 15,7 19,17', trim, 2.4);
  }
  // a forearm, turning at the elbow, and its hand. kind: grip (it holds the guardian's own thing upright) or open (something of a house stands over its fingers). style: sleeve, bare, plate
  function fore(ctx, C, side, kind, style, emblem, thing, o) {
    o = o || {}; ctx.scale(side, 1); var col = style === 'bare' ? C.sil : style === 'plate' ? C.gownA : (o.col || C.sleeve);
    at(ctx, EX, EY, 0, function () {
      var g = kind === 'grip'; limb(ctx, 0, 0, 30, g ? 26 : 28, g ? -96 : -94, 20, col);
      if (style === 'bare') { limb(ctx, g ? 20 : 21, g ? -72 : -70, 25, g ? 25 : 27, g ? -92 : -90, 24, C.metal); ln(ctx, g ? 'M8,-34 L30,-40' : 'M9,-33 L31,-39', C.metal, 3); }
      else if (style === 'plate') { limb(ctx, g ? 23 : 24, g ? -84 : -82, 28, g ? 27 : 29, g ? -99 : -97, 27, C.metal); ln(ctx, g ? 'M4,-20 L26,-26 M10,-46 L30,-52' : 'M5,-20 L27,-26 M11,-46 L31,-52', C.metal, 3); }
      else limb(ctx, g ? 23 : 24, g ? -84 : -82, 28, g ? 27 : 29, g ? -99 : -97, 27, o.cuff || C.gownC);
      if (g) at(ctx, 29, -108, -86 * DEG, function () { emblem(ctx, C); hand(ctx, C, 'grip'); });
      else { at(ctx, 31, -106, -64 * DEG, function () { hand(ctx, C, 'open'); }); if (thing) at(ctx, 62, -236, 0, function () { for (var i = 0; i < 3; i++) { var a = i * 2.1 + 0.4; star(ctx, Math.cos(a) * 78, Math.sin(a) * 70, 9, i ? C.metal : C.light, 4, 0.36, 0); } at(ctx, 0, 0, 0, function () { THING[thing](ctx, { metal: C.metal, light: C.light, halo: C.thingRed || C.halo, glass: C.glass, ground: C.ground }); }, 0.86); }); }
    });
  }
  function figure(ctx, C, F) {
    var hy = FY - 98 * FS, sh = F.male ? 108 : 96, sgn;
    stage(ctx, C); F.halo(ctx, C, hy);
    at(ctx, 0, FY, 0, function () {
      if (F.cloak) F.cloak(ctx, C);
      F.skirt(ctx, C);
      for (sgn = -1; sgn <= 1; sgn += 2) at(ctx, sgn * sh, 44, 0, function () { F.upper(ctx, C, sgn); });
      fl(ctx, F.male ? SHOULDERS_M : SHOULDERS, C.sil);
      F.torso(ctx, C);
      at(ctx, 0, 0, 0, function () { // her head: what is behind it, the face, what is over it
        if (F.hairBack) F.hairBack(ctx, C);
        fl(ctx, HEAD, C.sil); if (F.face) F.face(ctx, C);
        F.hairFront(ctx, C);
      }, F.headK || 1);
      at(ctx, -sh, 44, 0, function () { F.fore(ctx, C, -1, 'grip'); });
      at(ctx, sh, 44, 0, function () { F.fore(ctx, C, 1, 'open'); });
    }, FS);
  }
  function earrings(ctx, C, kind) { for (var s = -1; s <= 1; s += 2) at(ctx, s * 47, -84, 0, function () { disc(ctx, 0, 3, 3, C.metal); if (kind === 'long') { ln(ctx, 'M0,6 L0,30', C.metal, 2.4); poly(ctx, [0, 28, 6, 40, 0, 52, -6, 40], C.light); } else fl(ctx, 'M0,7 C7,19 7,29 0,33 C-7,29 -7,19 0,7 Z', C.light); }); }
  function pearls(ctx, C, y, n, w) { for (var p = -n; p <= n; p++) disc(ctx, p * w, y + (n * n - p * p) * 0.28 - n * n * 0.28 + Math.abs(p) * -0.0, p ? 3.4 : 4.6, C.light); }
  function gownSkirt(ctx, C, panel) { // a gown's skirt: a broad foot to stand on, and a panel down the front
    fl(ctx, SKIRT, C.gownA); var d = 'M0,214 C22,252 60,300 96,344 L150,470 L-150,470 L-96,344 C-60,300 -22,252 0,214 Z';
    clipTo(ctx, d, function () { ctx.fillStyle = C.gownB; ctx.fillRect(-160, 200, 320, 280); panel(ctx, C); }); ln(ctx, 'M0,214 C22,252 60,300 96,344 L150,470 M0,214 C-22,252 -60,300 -96,344 L-150,470', C.gownC, 3.4);
  }
  function scales(ctx, C) { ctx.strokeStyle = C.gownC; ctx.lineWidth = 2.4; for (var r = 0; r < 11; r++) for (var c = -6; c <= 6; c++) { ctx.beginPath(); ctx.arc(c * 26 + (r % 2 ? 13 : 0), 246 + r * 22, 13, Math.PI, TAU); ctx.stroke(); } }
  function stripes(ctx, C) { ctx.strokeStyle = C.gownC; ctx.lineWidth = 3; for (var i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(i * 5, 214); ctx.lineTo(i * 34, 470); ctx.stroke(); } }
  function belt(ctx, C, w) { fl(ctx, 'M-' + w + ',190 L' + w + ',190 L' + (w - 2) + ',204 L-' + (w - 2) + ',204 Z', C.gownC); }

  var INK = {
    sun:     { ground: '#1b0f08', rim: '#d8a13c', halo: '#d8a13c', sil: '#3d1a10', sleeve: '#b8701c', hair: '#f1dfae', hairLine: '#b08a3e', skin: '#f4ead2', skinShade: '#d3c3a0', gownA: '#f4ead2', gownB: '#b8701c', gownC: '#e3b048', metal: '#e3b048', light: '#fff6dc', glass: '#b5382b', thingRed: '#b5382b' },
    moon:    { ground: '#0e1320', rim: '#c9cfdf', halo: '#e2e7f0', sil: '#2b3047', sleeve: '#8190ba', hair: '#d3d9e8', hairLine: '#8f9ab8', skin: '#f1f0ea', skinShade: '#c9cad2', gownA: '#eef1f6', gownB: '#8190ba', gownC: '#c9cfdf', metal: '#d9dee9', light: '#ffffff', glass: '#f1d9a0', thingRed: '#8190ba' },
    mercury: { ground: '#10151a', rim: '#b9c3cb', halo: '#9aa6b1', sil: '#2b2530', sleeve: '#5d7381', hair: '#dfe4e8', hairLine: '#7c8792', skin: '#eee9dc', skinShade: '#c9c4b6', gownA: '#e9edf0', gownB: '#5d7381', gownC: '#e8c95a', metal: '#c9d1d8', light: '#ffffff', glass: '#5d7381', thingRed: '#b5382b' },
    mars:    { ground: '#150909', rim: '#d6ae54', halo: '#b3261e', sil: '#2f1414', sleeve: '#b3261e', hair: '#b3261e', hairLine: '#6f1510', skin: '#d5d8dc', skinShade: '#9aa0a8', gownA: '#a3a9b1', gownB: '#b3261e', gownC: '#d6ae54', metal: '#d6ae54', light: '#f4efe6', glass: '#2f5f7a', thingRed: '#b3261e' },
    jupiter: { ground: '#0b0f22', rim: '#d6ae54', halo: '#2b50aa', sil: '#2b1c25', sleeve: '#2b50aa', hair: '#ebdfc4', hairLine: '#b3a17a', skin: '#f1e7d0', skinShade: '#cfc3a4', gownA: '#f1e7d0', gownB: '#2b50aa', gownC: '#d6ae54', metal: '#d6ae54', light: '#fff8e6', glass: '#7a2f8a', thingRed: '#7a2f8a' },
    saturn:  { ground: '#121018', rim: '#b7a469', halo: '#6d6b88', sil: '#261d2a', sleeve: '#4f4b6b', hair: '#2f2c3e', hairLine: '#6d6b88', skin: '#ebe6ee', skinShade: '#c3bdcb', gownA: '#dad7e3', gownB: '#4f4b6b', gownC: '#b7a469', metal: '#b7a469', light: '#f0ebf7', glass: '#8b86a8', thingRed: '#8b86a8' },
    uranus:  { ground: '#07161a', rim: '#19c3d6', halo: '#0f7d8c', sil: '#1f2b34', sleeve: '#138a99', hair: '#eaf9fb', hairLine: '#7fd3dd', skin: '#f3f0e6', skinShade: '#cfd0c8', gownA: '#eafcff', gownB: '#19c3d6', gownC: '#f2d04a', metal: '#f2d04a', light: '#ffffff', glass: '#19c3d6', thingRed: '#ff6f9c' },
    neptune: { ground: '#06121c', rim: '#8fd0c4', halo: '#2f7fb0', sil: '#1c2b3b', sleeve: '#2f7fb0', hair: '#a6d7e2', hairLine: '#4f93ad', skin: '#eef3ee', skinShade: '#c5d0cf', gownA: '#e0f3f5', gownB: '#2f7fb0', gownC: '#8fd0c4', metal: '#d4c48a', light: '#f5feff', glass: '#2f7fb0', thingRed: '#2f7fb0' },
    pluto:   { ground: '#0c0709', rim: '#b08d57', halo: '#050304', sil: '#1e1015', sleeve: '#5d0f20', hair: '#7a1428', hairLine: '#2f0811', skin: '#e9dccf', skinShade: '#c2b3a6', gownA: '#1b1215', gownB: '#8c1c2e', gownC: '#b08d57', metal: '#b08d57', light: '#ecdfd2', glass: '#8c1c2e', thingRed: '#8c1c2e' }
  };

  var WHO = {};
  // ---- the Sun: the proud queen. A rayed disc, a tall crown, a standing collar, a sun on her breast; her sceptre; she holds out a crown ----
  WHO.sun = { thing: 10,
    halo: function (ctx, C, hy) { rays(ctx, 0, hy, 196, 318, 24, 0.07, C.halo, -Math.PI / 2, 262); disc(ctx, 0, hy, 204, C.halo); ring(ctx, 0, hy, 178, C.ground, 3); ring(ctx, 0, hy, 226, C.light, 2.4); },
    skirt: function (ctx, C) { gownSkirt(ctx, C, function () { fan(ctx, 0, 214, 320, 50 * DEG, 130 * DEG, 9, C.gownB, C.gownC); }); },
    upper: function (ctx, C, s) { upper(ctx, C, s, 'puff'); },
    torso: function (ctx, C) {
      for (var s = -1; s <= 1; s += 2) at(ctx, 0, 0, 0, function () { ctx.scale(s, 1); fl(ctx, 'M22,8 C40,-8 60,-34 66,-70 C88,-44 98,-10 92,30 L70,46 Z', C.gownC); ln(ctx, 'M66,-70 C88,-44 98,-10 92,30', C.light, 3); ln(ctx, 'M40,-6 C56,-20 66,-40 68,-58 M52,10 C68,-4 80,-22 84,-40', C.sleeve, 2.4); }); // the collar that stands behind her neck
      fl(ctx, BODICE, C.gownA); disc(ctx, 0, 124, 27, C.gownC); rays(ctx, 0, 124, 31, 52, 12, 0.11, C.gownC, 0, 42); ring(ctx, 0, 124, 17, C.gownA, 3); belt(ctx, C, 44);
      ln(ctx, 'M-34,4 Q0,40 34,4', C.metal, 10); disc(ctx, 0, 30, 8, C.glass); },
    hairBack: function (ctx, C) { for (var s = -1; s <= 1; s += 2) at(ctx, 0, -98, 0, function () { ctx.scale(s, 1); fl(ctx, 'M0,-62 C46,-64 70,-40 72,-6 C74,24 84,44 84,70 C84,92 70,104 56,100 C46,96 44,84 48,70 C52,50 46,36 44,16 L0,16 Z', C.hair); ln(ctx, 'M30,-54 C56,-46 62,-22 64,0 C66,26 76,44 76,68', C.hairLine, 3); }); },
    hairFront: function (ctx, C) { fl(ctx, HAIRLINE, C.hair); ln(ctx, 'M0,-160 L0,-141', C.hairLine, 2.6);
      for (var i = -3; i <= 3; i++) { var a = (-90 + i * 19) * DEG, x = Math.cos(a) * 52, y = -100 + Math.sin(a) * 60, h = i % 2 ? 34 : 62 - Math.abs(i) * 6; poly(ctx, [x - Math.sin(a) * 9, y + Math.cos(a) * 9, x + Math.cos(a) * h, y + Math.sin(a) * h, x + Math.sin(a) * 9, y - Math.cos(a) * 9], C.metal); if (!(i % 2)) disc(ctx, x + Math.cos(a) * h, y + Math.sin(a) * h, 4.4, C.light); }
      fl(ctx, 'M-52,-112 C-44,-146 -24,-160 0,-162 C24,-160 44,-146 52,-112 L46,-104 C40,-132 22,-148 0,-150 C-22,-148 -40,-132 -46,-104 Z', C.metal); disc(ctx, 0, -156, 6, C.glass); earrings(ctx, C); },
    fore: function (ctx, C, s, kind) { fore(ctx, C, s, kind, 'sleeve', function (ctx, C) { ln(ctx, 'M-14,0 L100,0', C.metal, 7); rays(ctx, 134, 0, 22, 46, 8, 0.2, C.metal, 0, 36); disc(ctx, 134, 0, 22, C.metal); ring(ctx, 134, 0, 13, C.ground, 2.6); }, 10); } };
  // ---- the Moon: the gentle elder sister who talks a great deal, her eyes closed. A boat of a crescent behind her, long straight hair, a wrapped robe; her crescent staff; a lantern ----
  WHO.moon = { thing: 4,
    halo: function (ctx, C, hy) { disc(ctx, 0, hy, 226, C.halo); disc(ctx, 0, hy - 74, 204, C.ground); ring(ctx, 0, hy, 246, C.rim, 2.4); for (var i = 0; i < 7; i++) { var a = (-150 + i * 20) * DEG; star(ctx, Math.cos(a) * 286, hy + Math.sin(a) * 286, i % 2 ? 9 : 14, C.light, 4, 0.36, 0); } },
    skirt: function (ctx, C) { gownSkirt(ctx, C, function () { ctx.strokeStyle = C.gownA; ctx.lineWidth = 3; for (var i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 8, 214); ctx.lineTo(i * 44, 470); ctx.stroke(); } }); },
    upper: function (ctx, C, s) { upper(ctx, C, s, 'bell', { col: C.gownA, trim: C.gownB }); },
    torso: function (ctx, C) { fl(ctx, BODICE, C.gownA); poly(ctx, [-30, 52, 0, 118, 30, 52, 0, 60], C.gownB); ln(ctx, 'M-56,48 L6,156', C.gownC, 8); ln(ctx, 'M56,48 L-6,156', C.gownC, 8);
      fl(ctx, 'M-50,156 L50,156 L44,200 L-44,200 Z', C.gownB); disc(ctx, 0, 178, 12, C.gownC); ln(ctx, 'M-6,188 L-16,236 M6,188 L16,236', C.gownC, 6);
      ln(ctx, 'M-19,-14 Q0,-5 19,-14', C.light, 5); disc(ctx, 0, 8, 9, C.light); disc(ctx, 4, 5, 8, C.sil); },
    hairBack: function (ctx, C) { for (var s = -1; s <= 1; s += 2) at(ctx, 0, 0, 0, function () { ctx.scale(s, 1); fl(ctx, 'M0,-158 C42,-160 60,-130 62,-96 C64,-30 70,60 84,176 L42,170 C42,80 46,0 46,-60 L0,-60 Z', C.hair); ln(ctx, 'M56,-96 C58,-20 62,60 72,168', C.hairLine, 2.6); ln(ctx, 'M50,-40 C50,30 52,100 56,168', C.hairLine, 2.6); }); },
    face: function (ctx, C) { ln(ctx, 'M-28,-96 Q-18,-87 -8,-96', C.hair, 2.8); ln(ctx, 'M8,-96 Q18,-87 28,-96', C.hair, 2.8); },
    hairFront: function (ctx, C) { fl(ctx, 'M0,-160 C-28,-158 -51,-136 -53,-90 C-44,-118 -22,-132 0,-126 C22,-132 44,-118 53,-90 C51,-136 28,-158 0,-160 Z', C.hair); ln(ctx, 'M0,-160 L0,-126', C.hairLine, 2.4);
      disc(ctx, 0, -138, 11, C.light); disc(ctx, 0, -143, 10, C.hair); disc(ctx, 0, -124, 3.2, C.light); earrings(ctx, C); },
    fore: function (ctx, C, s, kind) { fore(ctx, C, s, kind, 'sleeve', function (ctx, C) { ln(ctx, 'M-14,0 L96,0', C.metal, 7); disc(ctx, 126, 0, 32, C.light); disc(ctx, 140, 0, 27, C.ground); star(ctx, 142, 0, 9, C.light, 4, 0.36, 0); }, 4, { col: C.gownB }); } };
  // ---- Mercury: the quick-tongued messenger. A disc with wings, a winged hat, a short tunic with a strap across it; his staff of two snakes; a letter ----
  function wing(ctx, C, n, len) { for (var i = 0; i < n; i++) at(ctx, 0, 0, (-34 + i * 17) * DEG, function () { ell(ctx, len * (0.62 - i * 0.04), 0, len * (0.5 - i * 0.04), len * 0.1, 0, i % 2 ? C.metal : C.light); }); }
  WHO.mercury = { thing: 3, male: true,
    halo: function (ctx, C, hy) { for (var s = -1; s <= 1; s += 2) at(ctx, s * 150, hy + 30, 0, function () { ctx.scale(s, 1); wing(ctx, C, 5, 230); }); disc(ctx, 0, hy, 186, C.halo); ring(ctx, 0, hy, 204, C.rim, 3); },
    cloak: function (ctx, C) { fl(ctx, 'M-104,34 C-170,60 -230,150 -250,300 L-150,270 C-140,180 -120,110 -86,66 Z', C.gownB); ln(ctx, 'M-250,300 L-150,270', C.gownC, 4); },
    skirt: function (ctx, C) { fl(ctx, KILT, C.gownA); ctx.strokeStyle = C.gownB; ctx.lineWidth = 3; for (var i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(i * 10, 204); ctx.lineTo(i * 40, 470); ctx.stroke(); } },
    upper: function (ctx, C, s) { upper(ctx, C, s, 'bare', { col: C.gownA, trim: C.gownB }); },
    torso: function (ctx, C) { fl(ctx, CHEST, C.gownA); clipTo(ctx, CHEST, function () { poly(ctx, [-96, 40, -60, 40, 70, 204, 30, 204], C.gownB); ln(ctx, 'M80,44 L-50,204', C.gownC, 5); }); fl(ctx, 'M-66,188 L66,188 L64,204 L-64,204 Z', C.gownC); disc(ctx, 0, 196, 11, C.metal); ring(ctx, 0, 196, 6, C.ground, 2.4);
      fl(ctx, 'M-40,150 L-8,150 L-8,184 L-40,184 Z', C.gownB); ln(ctx, 'M-40,150 L-24,166 L-8,150', C.gownC, 3); ln(ctx, 'M-22,-10 Q0,2 22,-10', C.metal, 5); },
    hairFront: function (ctx, C) { fl(ctx, 'M0,-160 C-30,-160 -52,-136 -52,-98 C-44,-116 -32,-126 -16,-130 C0,-120 20,-122 38,-134 C46,-126 50,-112 52,-98 C52,-136 30,-160 0,-160 Z', C.hair);
      for (var s = -1; s <= 1; s += 2) at(ctx, s * 44, -152, 0, function () { ctx.scale(s, 1); at(ctx, 0, 0, -28 * DEG, function () { wing(ctx, C, 3, 56); }); });
      fl(ctx, 'M-42,-146 C-40,-186 40,-186 42,-146 Z', C.gownB); fl(ctx, 'M-66,-140 C-40,-154 40,-154 66,-140 C40,-132 -40,-132 -66,-140 Z', C.gownB); ln(ctx, 'M-42,-148 C-20,-154 20,-154 42,-148', C.gownC, 4); },
    fore: function (ctx, C, s, kind) { fore(ctx, C, s, kind, 'bare', function (ctx, C) { ln(ctx, 'M-14,0 L126,0', C.metal, 6); var p = new Path2D(), q = new Path2D(), i; for (i = 0; i <= 40; i++) { var x = 30 + i * 2, y = 13 * Math.sin(i / 40 * TAU * 1.5) * (1 - i / 60); p.lineTo(x, y); q.lineTo(x, -y); } ln(ctx, p, C.light, 4.4); ln(ctx, q, C.gownC, 4.4); disc(ctx, 112, 15, 5, C.light); disc(ctx, 112, -15, 5, C.gownC);
        for (var w = -1; w <= 1; w += 2) at(ctx, 118, 0, w * 90 * DEG, function () { ctx.scale(1, w); wing(ctx, C, 3, 40); }); disc(ctx, 134, 0, 9, C.metal); }, 3); } };
  // ---- Mars: the hot-tempered knight who takes your side. A spiked red disc, a helmet with its crest across, plate on breast and shoulders, a red cloak; his sword; a ship ----
  WHO.mars = { thing: 9, male: true,
    halo: function (ctx, C, hy) { rays(ctx, 0, hy, 180, 300, 8, 0.16, C.metal, -Math.PI / 2 + TAU / 16); disc(ctx, 0, hy, 198, C.halo); ring(ctx, 0, hy, 172, C.metal, 3); for (var i = 0; i < 16; i++) { var a = i * TAU / 16; disc(ctx, Math.cos(a) * 186, hy + Math.sin(a) * 186, 4, C.metal); } },
    cloak: function (ctx, C) { fl(ctx, 'M-112,30 C-170,90 -220,230 -250,470 L250,470 C220,230 170,90 112,30 Z', '#7d1712'); ln(ctx, 'M-112,30 C-170,90 -220,230 -250,470 M112,30 C170,90 220,230 250,470', C.metal, 3); },
    skirt: function (ctx, C) { fl(ctx, KILT, C.gownB); for (var i = -3; i <= 3; i++) { var x = i * 34, w = 14 + Math.abs(i); poly(ctx, [x - w, 204, x + w, 204, x * 1.9 + w * 1.5, 356, x * 1.9, 372, x * 1.9 - w * 1.5, 356], C.gownA); disc(ctx, x * 1.45, 280, 4.4, C.metal); ln(ctx, new Path2D('M' + (x - w) + ',204 L' + (x * 1.9 - w * 1.5) + ',356 L' + (x * 1.9) + ',372 L' + (x * 1.9 + w * 1.5) + ',356 L' + (x + w) + ',204'), C.metal, 2.2); } },
    upper: function (ctx, C, s) { upper(ctx, C, s, 'plate'); },
    torso: function (ctx, C) { fl(ctx, CHEST, C.gownA); ln(ctx, 'M0,62 L0,196', C.metal, 3); ln(ctx, 'M-70,86 C-50,112 -20,118 0,104 C20,118 50,112 70,86', C.metal, 3); ln(ctx, 'M-58,150 C-30,164 30,164 58,150', C.metal, 2.6);
      fl(ctx, 'M-44,26 C-24,46 24,46 44,26 L36,56 C16,68 -16,68 -36,56 Z', C.gownA); ln(ctx, 'M-44,26 C-24,46 24,46 44,26', C.metal, 4); fl(ctx, 'M-66,188 L66,188 L64,206 L-64,206 Z', C.metal); disc(ctx, 0, 197, 12, C.gownB); ring(ctx, 0, 197, 12, C.metal, 3); },
    hairFront: function (ctx, C) { fan(ctx, 0, -146, 74, -164 * DEG, -16 * DEG, 13, C.gownB, '#7d1712'); ln(ctx, 'M-66,-158 C-40,-196 40,-196 66,-158', C.metal, 0.01);
      fl(ctx, 'M0,-162 C-30,-162 -54,-136 -54,-96 L-46,-96 C-46,-112 -40,-122 -30,-126 L30,-126 C40,-122 46,-112 46,-96 L54,-96 C54,-136 30,-162 0,-162 Z', C.gownA); poly(ctx, [-6, -128, 6, -128, 5, -80, 0, -74, -5, -80], C.gownA);
      for (var s = -1; s <= 1; s += 2) at(ctx, 0, 0, 0, function () { ctx.scale(s, 1); fl(ctx, 'M54,-100 C54,-70 44,-50 28,-42 L32,-66 C38,-76 42,-88 42,-100 Z', C.gownA); ln(ctx, 'M42,-100 C42,-88 38,-76 32,-66 L28,-42', C.metal, 2.4); });
      ln(ctx, 'M-54,-98 C-52,-134 -30,-160 0,-160 C30,-160 52,-134 54,-98', C.metal, 3); ln(ctx, 'M-30,-126 L30,-126', C.metal, 3); fl(ctx, 'M-66,-148 C-40,-164 40,-164 66,-148 L62,-140 C40,-154 -40,-154 -62,-140 Z', C.metal); },
    fore: function (ctx, C, s, kind) { fore(ctx, C, s, kind, 'plate', function (ctx, C) { disc(ctx, -16, 0, 8, C.metal); ln(ctx, 'M-12,0 L46,0', C.metal, 7); poly(ctx, [52, -11, 178, -8, 206, 0, 178, 8, 52, 11], C.light); ln(ctx, 'M56,0 L176,0', C.skinShade, 2.4); ln(ctx, 'M48,-30 L48,30', C.metal, 9); disc(ctx, 48, -30, 6, C.metal); disc(ctx, 48, 30, 6, C.metal); }, 9); } };
  // ---- Jupiter: the open-handed host who promises too much. A banded blue disc with its moons, curls and a beard under a laurel wreath, a mantle over one shoulder; his orb; a cup ----
  function leaf(ctx, x, y, len, rot, col) { at(ctx, x, y, rot, function () { fl(ctx, 'M0,0 C' + len * 0.3 + ',-' + len * 0.3 + ' ' + len * 0.7 + ',-' + len * 0.3 + ' ' + len + ',0 C' + len * 0.7 + ',' + len * 0.3 + ' ' + len * 0.3 + ',' + len * 0.3 + ' 0,0 Z', col); }); }
  WHO.jupiter = { thing: 11, male: true,
    halo: function (ctx, C, hy) { disc(ctx, 0, hy, 212, C.halo); ctx.save(); ctx.beginPath(); ctx.arc(0, hy, 212, 0, TAU); ctx.clip(); ctx.fillStyle = '#3f67c4'; ctx.fillRect(-220, hy - 150, 440, 34); ctx.fillStyle = C.gownC; ctx.fillRect(-220, hy - 96, 440, 12); ctx.fillStyle = '#3f67c4'; ctx.fillRect(-220, hy + 60, 440, 46); ctx.fillStyle = C.gownC; ctx.fillRect(-220, hy + 124, 440, 10); ell(ctx, 120, hy + 84, 34, 16, 0, '#b5532b'); ctx.restore(); ring(ctx, 0, hy, 230, C.rim, 3);
      [[-290, -30, 12], [-262, 40, 8], [286, -50, 10], [268, 26, 14]].forEach(function (m) { disc(ctx, m[0], hy + m[1], m[2], C.light); }); },
    skirt: function (ctx, C) { fl(ctx, KILT, C.gownB); fl(ctx, 'M64,196 C84,240 140,300 210,350 L280,470 L-40,470 C-10,380 10,280 -20,196 Z', C.gownA); ln(ctx, 'M-20,196 C10,280 -10,380 -40,470 M30,200 C70,290 60,380 40,470 M54,198 C120,290 150,380 150,470', C.gownC, 3); },
    upper: function (ctx, C, s) { if (s < 0) upper(ctx, C, s, 'bare', { col: C.gownB, trim: C.gownC }); else upper(ctx, C, s, 'plain', { col: C.gownA, trim: C.gownC }); },
    torso: function (ctx, C) { fl(ctx, CHEST, C.gownB); clipTo(ctx, CHEST, function () { fl(ctx, 'M110,30 C70,20 40,14 16,10 L-84,204 L80,204 Z', C.gownA); ln(ctx, 'M16,10 L-84,204 M60,30 L-30,204 M92,56 L24,204', C.gownC, 3); }); disc(ctx, 76, 44, 15, C.gownC); ring(ctx, 76, 44, 8, C.gownB, 3); ln(ctx, 'M-26,-6 Q0,10 26,-6', C.metal, 6); },
    hairFront: function (ctx, C) { var i, a;
      fl(ctx, 'M-46,-92 C-50,-52 -32,-18 0,-10 C32,-18 50,-52 46,-92 C38,-68 20,-56 0,-56 C-20,-56 -38,-68 -46,-92 Z', C.hair); for (i = -3; i <= 3; i++) disc(ctx, i * 12, -16 - Math.abs(i) * Math.abs(i) * 2.4, 9, C.hair); ln(ctx, 'M-12,-36 Q0,-28 12,-36', C.hairLine, 2.6);
      fl(ctx, HAIRLINE, C.hair); for (i = 0; i < 9; i++) { a = (-170 + i * 20) * DEG; disc(ctx, Math.cos(a) * 50, -100 + Math.sin(a) * 58, 12, C.hair); }
      for (var s = -1; s <= 1; s += 2) for (i = 0; i < 5; i++) { a = (-90 + s * (20 + i * 22)) * DEG; leaf(ctx, Math.cos(a) * 56, -100 + Math.sin(a) * 64, 26, a - s * 1.9, C.metal); } disc(ctx, 0, -164, 5, C.glass); },
    fore: function (ctx, C, s, kind) { fore(ctx, C, s, kind, s < 0 ? 'bare' : 'sleeve', function (ctx, C) { ln(ctx, 'M-14,0 L100,0', C.metal, 7); disc(ctx, 128, 0, 26, C.gownB); ln(ctx, 'M128,-26 L128,26', C.metal, 4); ln(ctx, 'M104,-6 C120,2 136,2 152,-6', C.metal, 4); ring(ctx, 128, 0, 26, C.metal, 4); star(ctx, 166, 0, 12, C.metal, 4, 0.4, 0); }, 11, { col: C.gownA }); } };
  // ---- Saturn: the godmother who does not smile and asks for your homework. A small disc within tilted rings, hair drawn up tight, a high stiff collar, a row of buttons; her hourglass; needle and thread ----
  WHO.saturn = { thing: 6,
    halo: function (ctx, C, hy) { ell(ctx, 0, hy, 318, 70, -16 * DEG, C.rim, 15); ell(ctx, 0, hy, 276, 56, -16 * DEG, C.light, 3); disc(ctx, 0, hy, 182, C.halo); ctx.save(); ctx.beginPath(); ctx.rect(-340, hy, 680, 200); ctx.clip(); ell(ctx, 0, hy, 318, 70, -16 * DEG, C.rim, 15); ell(ctx, 0, hy, 276, 56, -16 * DEG, C.light, 3); ctx.restore(); },
    skirt: function (ctx, C) { fl(ctx, SKIRT, C.gownB); fl(ctx, 'M-14,200 L14,200 L52,470 L-52,470 Z', C.gownA); ln(ctx, 'M-14,200 L-52,470 M14,200 L52,470', C.gownC, 3); ln(ctx, 'M-250,344 C-150,290 -70,236 -42,196', C.gownC, 3); ln(ctx, 'M250,344 C150,290 70,236 42,196', C.gownC, 3); },
    upper: function (ctx, C, s) { upper(ctx, C, s, 'plain'); ctx.scale(1, 1); poly(ctx, [-30, -12, 36, -40, 22, 10], C.gownC); },
    torso: function (ctx, C) { for (var s = -1; s <= 1; s += 2) at(ctx, 0, 0, 0, function () { ctx.scale(s, 1); poly(ctx, [18, 14, 60, -78, 74, 18, 40, 40], C.gownA); ln(ctx, 'M60,-78 L74,18', C.gownB, 3); });
      fl(ctx, BODICE, C.gownB); ln(ctx, 'M0,62 L0,200', C.gownA, 2.4); for (var i = 0; i < 6; i++) disc(ctx, 0, 76 + i * 21, 5, C.metal); belt(ctx, C, 44);
      ring(ctx, -30, 214, 9, C.metal, 3); ln(ctx, 'M-36,222 L-40,262 M-30,224 L-30,270 M-24,222 L-20,256', C.metal, 3); fl(ctx, 'M-24,-6 L24,-6 L18,18 L-18,18 Z', C.gownA); disc(ctx, 0, 6, 7, C.glass); },
    hairFront: function (ctx, C) { ln(ctx, 'M-34,-204 L30,-150', C.metal, 4); disc(ctx, 0, -178, 27, C.hair); ring(ctx, 0, -178, 17, C.hairLine, 2.4); disc(ctx, -34, -204, 5, C.light);
      fl(ctx, 'M0,-160 C-30,-160 -53,-136 -53,-96 C-46,-120 -28,-134 0,-142 C28,-134 46,-120 53,-96 C53,-136 30,-160 0,-160 Z', C.hair); ln(ctx, 'M0,-160 L0,-142', C.hairLine, 2.4); earrings(ctx, C, 'long'); },
    fore: function (ctx, C, s, kind) { fore(ctx, C, s, kind, 'sleeve', function (ctx, C) { ln(ctx, 'M-14,0 L70,0', C.metal, 7); poly(ctx, [72, -24, 72, 24, 116, 0], C.light); poly(ctx, [160, -24, 160, 24, 116, 0], C.light); poly(ctx, [72, -16, 72, 16, 100, 0], C.glass); ln(ctx, 'M70,-30 L70,30 M162,-30 L162,30', C.metal, 7); ln(ctx, 'M70,-30 L162,-30 M70,30 L162,30', C.metal, 3); }, 6, { cuff: C.gownA }); } };
  // ---- Uranus: the odd child who does everything the other way round. A ring that stands on its side, hair cut uneven, one sleeve long and one short, zigzags; a bolt of lightning; a purse ----
  function bolt(ctx, col, k) { poly(ctx, [0, -8 * k, 70 * k, -22 * k, 58 * k, -3 * k, 116 * k, -15 * k, 160 * k, 0, 98 * k, 7 * k, 112 * k, -6 * k, 42 * k, 13 * k, 54 * k, -4 * k, 0, 8 * k], col); }
  WHO.uranus = { thing: 2, headK: 1.06,
    halo: function (ctx, C, hy) { disc(ctx, 0, hy, 176, C.halo); ell(ctx, 0, hy, 112, 286, 14 * DEG, C.rim, 9); ell(ctx, 0, hy, 142, 316, 14 * DEG, C.light, 2.6); [[-260, -90, 0.5, 0.7], [250, 20, 0.44, 2.4], [-230, 130, 0.36, 1.1]].forEach(function (b) { at(ctx, b[0], hy + b[1], b[3], function () { bolt(ctx, C.gownC, b[2]); }); }); },
    skirt: function (ctx, C) { fl(ctx, SKIRT, C.gownA); clipTo(ctx, SKIRT, function () { var p = new Path2D(), i; for (i = -9; i <= 9; i++) p.lineTo(i * 34, 300 + (i % 2 ? 26 : -26) + Math.abs(i) * 6); ln(ctx, p, C.gownB, 16); var q = new Path2D(); for (i = -9; i <= 9; i++) q.lineTo(i * 34, 350 + (i % 2 ? 26 : -26) + Math.abs(i) * 8); ln(ctx, q, C.gownC, 8); }); },
    upper: function (ctx, C, s) { if (s < 0) upper(ctx, C, s, 'plain'); else upper(ctx, C, s, 'puff', { col: C.gownC, trim: C.sleeve }); if (s > 0) { ctx.scale(1, 1); limb(ctx, 22, 56, 34, EX, EY, 28, C.sil); } },
    torso: function (ctx, C) { fl(ctx, BODICE, C.gownA); clipTo(ctx, BODICE, function () { ln(ctx, 'M-90,96 L0,150 L90,96', C.gownB, 16); ln(ctx, 'M-90,130 L0,184 L90,130', C.gownC, 8); }); fl(ctx, 'M-64,42 L0,100 L64,42 L44,34 L0,72 L-44,34 Z', C.gownB); ln(ctx, 'M-64,42 L0,100 L64,42', C.gownA, 2.6); belt(ctx, C, 44); at(ctx, -8, 44, 1.2, function () { bolt(ctx, C.gownC, 0.2); }); },
    hairBack: function (ctx, C) { fl(ctx, 'M0,-158 C-42,-160 -62,-130 -62,-96 C-62,-50 -72,-8 -90,30 L-52,34 C-46,-6 -44,-50 -44,-96 Z', C.hair); fl(ctx, 'M0,-158 C42,-160 62,-130 60,-96 C60,-76 56,-58 50,-44 L38,-52 C44,-70 44,-84 44,-96 Z', C.hair); ln(ctx, 'M-56,-96 C-56,-50 -64,-8 -78,28', C.hairLine, 2.6); },
    hairFront: function (ctx, C) { fl(ctx, 'M-53,-92 C-53,-134 -30,-160 0,-160 C30,-160 53,-134 53,-92 L41,-116 L30,-96 L18,-120 L6,-98 L-8,-122 L-20,-98 L-34,-120 L-44,-96 Z', C.hair); at(ctx, 30, -150, -0.5, function () { bolt(ctx, C.gownC, 0.2); }); at(ctx, 47, -82, 1.57, function () { bolt(ctx, C.gownC, 0.16); }); disc(ctx, -47, -81, 3.4, C.metal); },
    fore: function (ctx, C, s, kind) { fore(ctx, C, s, kind, s < 0 ? 'sleeve' : 'bare', function (ctx, C) { at(ctx, -6, 0, 0, function () { bolt(ctx, C.gownC, 1.06); }); ln(ctx, 'M10,-2 L58,-10 M66,-2 L112,-9', C.light, 2.4); }, 2); } };
  // ---- Neptune: half asleep, forgetful, her words drifting. A disc of waves with bubbles rising, hair that floats wide, a shell on her brow, scallops down her gown; her trident; a curtained bed ----
  WHO.neptune = { thing: 12,
    halo: function (ctx, C, hy) { disc(ctx, 0, hy, 210, C.halo); ctx.save(); ctx.beginPath(); ctx.arc(0, hy, 210, 0, TAU); ctx.clip(); for (var r = 0; r < 5; r++) { var p = new Path2D(); for (var i = 0; i <= 44; i++) p.lineTo(-220 + i * 10, hy - 150 + r * 62 + 13 * Math.sin(i * 0.7 + r)); ln(ctx, p, r % 2 ? C.gownC : C.light, r % 2 ? 4 : 2.6); } ctx.restore(); ring(ctx, 0, hy, 228, C.rim, 3);
      [[-270, 60, 12], [-292, -20, 7], [-250, -90, 16], [276, 40, 9], [258, -50, 14], [296, -110, 7]].forEach(function (b) { ring(ctx, b[0], hy + b[1], b[2], C.light, 2.6); }); },
    skirt: function (ctx, C) { gownSkirt(ctx, C, scales); },
    upper: function (ctx, C, s) { upper(ctx, C, s, 'sleeve'); },
    torso: function (ctx, C) { fl(ctx, BODICE, C.gownB); clipTo(ctx, BODICE, function () { ctx.strokeStyle = C.gownC; ctx.lineWidth = 3; for (var r = 0; r < 6; r++) for (var c = -4; c <= 4; c++) { ctx.beginPath(); ctx.arc(c * 30 + (r % 2 ? 15 : 0), 84 + r * 24, 15, 0, Math.PI); ctx.stroke(); } }); fl(ctx, 'M-78,42 C-46,56 -24,62 0,62 C24,62 46,56 78,42 L80,58 C46,72 24,78 0,78 C-24,78 -46,72 -80,58 Z', C.gownA); belt(ctx, C, 44);
      for (var p = -4; p <= 4; p++) disc(ctx, p * 9, -8 + (16 - p * p) * -0.5 + 8, p ? 3.4 : 5, C.light); },
    hairBack: function (ctx, C) { for (var s = -1; s <= 1; s += 2) at(ctx, 0, -98, 0, function () { ctx.scale(s, 1); fl(ctx, 'M0,-74 C60,-80 104,-50 112,-4 C118,34 150,50 162,92 C172,132 146,166 114,160 C92,156 80,134 88,112 C96,86 70,62 56,28 L0,28 Z', C.hair); ln(ctx, 'M34,-66 C76,-56 94,-24 98,4 C104,40 134,58 144,96', C.hairLine, 3); ln(ctx, 'M58,-40 C66,-10 64,24 80,52', C.hairLine, 3); ln(ctx, 'M126,20 C150,10 170,24 190,14 M150,70 C172,66 186,80 206,74', C.hair, 6); }); },
    hairFront: function (ctx, C) { fl(ctx, HAIRLINE, C.hair); ln(ctx, 'M0,-170 L0,-141', C.hairLine, 2.6); fan(ctx, 0, -148, 30, -170 * DEG, -10 * DEG, 5, C.light, C.gownC); disc(ctx, 0, -146, 6, C.metal);
      for (var p = -3; p <= 3; p++) if (p) { var a = (-90 + p * 18) * DEG; disc(ctx, Math.cos(a) * 50, -100 + Math.sin(a) * 58, 3.6, C.light); } earrings(ctx, C); },
    fore: function (ctx, C, s, kind) { fore(ctx, C, s, kind, 'sleeve', function (ctx, C) { ln(ctx, 'M-14,0 L170,0', C.metal, 7); ln(ctx, 'M112,-34 L112,34', C.metal, 7); ln(ctx, 'M112,-34 C130,-36 150,-32 168,-30 M112,34 C130,36 150,32 168,30', C.metal, 7); poly(ctx, [164, -9, 190, 0, 164, 9], C.metal); poly(ctx, [160, -38, 182, -29, 162, -21], C.metal); poly(ctx, [160, 38, 182, 29, 162, 21], C.metal); }, 12, { cuff: C.light }); } };
  // ---- Pluto: the one of fewest words, who only deletes, throws out, ends. A black disc with a thin ring of light and seeds of pomegranate, a hood, a plain dark gown; her shears; a lock and its key ----
  WHO.pluto = { thing: 8,
    halo: function (ctx, C, hy) { for (var i = 0; i < 36; i++) { var a = i * TAU / 36, r1 = 232 + (i * 37 % 5) * 16; ctx.strokeStyle = i % 3 ? C.gownB : C.light; ctx.lineWidth = i % 3 ? 3 : 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 214, hy + Math.sin(a) * 214); ctx.lineTo(Math.cos(a) * r1, hy + Math.sin(a) * r1); ctx.stroke(); }
      disc(ctx, 0, hy, 206, C.halo); ring(ctx, 0, hy, 206, C.light, 3.4); ring(ctx, 0, hy, 190, C.gownB, 2); [[-300, -60], [-276, 50], [-318, 10], [296, -80], [280, 30], [320, -20]].forEach(function (p) { fl(ctx, new Path2D('M' + p[0] + ',' + (hy + p[1] - 12) + ' c8,10 8,18 0,22 c-8,-4 -8,-12 0,-22 Z'), C.gownB); }); },
    skirt: function (ctx, C) { fl(ctx, SKIRT, C.gownA); ln(ctx, 'M-250,344 C-150,290 -70,236 -42,196 M250,344 C150,290 70,236 42,196', C.gownC, 2.6); for (var i = 0; i < 6; i++) disc(ctx, 0, 226 + i * 40, 6, C.gownB); },
    upper: function (ctx, C, s) { upper(ctx, C, s, 'sleeve', { trim: C.gownC }); },
    torso: function (ctx, C) { fl(ctx, BODICE, C.gownA); ln(ctx, 'M-78,42 C-46,56 -24,62 0,62 C24,62 46,56 78,42', C.gownC, 3); for (var i = 0; i < 6; i++) disc(ctx, 0, 84 + i * 20, 5, C.gownB); belt(ctx, C, 44); disc(ctx, 0, 8, 12, C.gownB); poly(ctx, [-6, -3, -3, -10, 0, -5, 3, -10, 6, -3], C.metal); ring(ctx, 0, 8, 12, C.metal, 2.4); },
    hairBack: function (ctx, C) { for (var s = -1; s <= 1; s += 2) at(ctx, 0, 0, 0, function () { ctx.scale(s, 1); fl(ctx, 'M0,-172 C50,-172 76,-132 76,-90 C76,-30 96,14 124,70 L58,74 C50,24 46,-30 46,-96 L0,-96 Z', C.hair); ln(ctx, 'M76,-90 C76,-30 96,14 124,70', C.gownC, 2.6); }); },
    hairFront: function (ctx, C) { fl(ctx, 'M0,-172 C-34,-172 -60,-142 -60,-98 C-60,-70 -50,-48 -36,-36 L-30,-44 C-40,-58 -46,-76 -46,-98 C-46,-130 -26,-150 0,-150 C26,-150 46,-130 46,-98 C46,-76 40,-58 30,-44 L36,-36 C50,-48 60,-70 60,-98 C60,-142 34,-172 0,-172 Z', C.hair); ln(ctx, 'M-46,-98 C-46,-130 -26,-150 0,-150 C26,-150 46,-130 46,-98', C.gownC, 2.4);
      for (var i = -1; i <= 1; i++) poly(ctx, [i * 16 - 7, -170, i * 16, -196 + Math.abs(i) * 8, i * 16 + 7, -170], C.metal); fl(ctx, new Path2D('M0,-146 c6,8 6,14 0,18 c-6,-4 -6,-10 0,-18 Z'), C.gownB); },
    fore: function (ctx, C, s, kind) { fore(ctx, C, s, kind, 'sleeve', function (ctx, C) { ring(ctx, -2, -15, 12, C.metal, 5); ring(ctx, -2, 15, 12, C.metal, 5); ln(ctx, 'M8,-10 L56,0 M8,10 L56,0', C.metal, 6); poly(ctx, [52, -4, 176, -34, 180, -26, 60, 6], C.light); poly(ctx, [52, 4, 176, 34, 180, 26, 60, -6], C.light); disc(ctx, 58, 0, 6, C.metal); }, 8); } };

  function draw(ctx, who, W, H) { // the whole canvas of a sketch: her painted Venus stands on the same one
    var C = INK[who], F = WHO[who]; if (!F) return false; ctx.save(); ctx.translate(543, 612); ctx.scale(566 / 500, 566 / 500); figure(ctx, C, F); ctx.restore(); return true;
  }
  root.TSFlat = { draw: draw, who: Object.keys(WHO), INK: INK };
})(window);
