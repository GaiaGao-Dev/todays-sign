/* Today's Sign: flat sketches of the guardians, for the owner to paint from.
   Her layered Venus was painted from a sketch like these. Each stands on the same canvas (1086 by 1448) and the same round stage (its middle at
   543, 612, reaching 566; only what is inside the round shows in the card). They are not all women and not all people, and no two stand alike:
   a lion-headed Sun, the Moon sitting in her crescent, a falcon-headed Mercury in stride, Mars a knight, a horse-headed Jupiter, a goat-headed
   Saturn, the child Uranus in a hoop, Neptune of the sea people, an ox-headed Pluto. What they share is what the theatre needs: one hand keeps
   what is the guardian's own, the other is open with something of a house standing over it (a layer to itself). Flat inks only. These are
   sketches of who stands how and wears what; the painting, and the cutting into layers, is hers. `python3 lab8/sketches/render.py` writes them
   to lab8/sketches/out. */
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

  // ---- the measure of a figure: (0, 0) is the pit of the neck; it is set on the stage 1.62 times this size (the stage is 500 in radius), times its own k ----
  var FS = 1.62, FY = 14, KNOW = 1, LEAN = 0, VARIANT = null; // KNOW, LEAN: the size and the lean of the figure being drawn, so that what a house holds is as large, and as upright, in every sketch
  var HEAD = 'M0,-153 C30,-153 45,-128 45,-98 C45,-68 26,-42 0,-38 C-26,-42 -45,-68 -45,-98 C-45,-128 -30,-153 0,-153 Z', HAIRLINE = 'M0,-160 C-26,-158 -49,-136 -51,-94 C-40,-122 -18,-138 0,-140 C18,-138 40,-122 51,-94 C49,-136 26,-158 0,-160 Z';
  var SHOULDERS = 'M-17,-50 L-20,2 C-48,8 -80,16 -96,34 L-78,66 L78,66 L96,34 C80,16 48,8 20,2 L17,-50 Z', SHOULDERS_M = 'M-21,-50 L-24,0 C-54,6 -90,14 -110,34 L-90,70 L90,70 L110,34 C90,14 54,6 24,0 L21,-50 Z';
  var BODICE = 'M-78,42 C-46,56 -24,62 0,62 C24,62 46,56 78,42 C84,92 62,150 42,200 L-42,200 C-62,150 -84,92 -78,42 Z', CHEST = 'M-92,42 C-54,58 -26,62 0,62 C26,62 54,58 92,42 C96,96 80,150 64,200 L-64,200 C-80,150 -96,96 -92,42 Z';
  var SKIRT = 'M-42,196 L42,196 C70,236 150,290 250,344 L330,470 L-330,470 L-250,344 C-150,290 -70,236 -42,196 Z';
  function stage(ctx, C) {
    ctx.fillStyle = C.ground; ctx.fillRect(-600, -620, 1200, 1400); ring(ctx, 0, 0, 474, C.rim, 5);
    for (var i = 0; i < 12; i++) { var a = i * TAU / 12 - Math.PI / 2 + TAU / 24; disc(ctx, Math.cos(a) * 474, Math.sin(a) * 474, 7, C.rim); }
    var S = [[-392, -150, 20], [392, -150, 20], [-300, -330, 13], [300, -330, 13], [-430, 40, 11], [430, 40, 11], [-356, 250, 13], [356, 250, 13]];
    for (i = 0; i < S.length; i++) star(ctx, S[i][0], S[i][1], S[i][2], i % 3 ? C.metal : C.light, 4, 0.36, 0);
  }
  function seg(ctx, a, b, w0, w1, col) { limb(ctx, a[0], a[1], w0, b[0], b[1], w1, col); }
  function about(ctx, x, y, rot, fn) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.translate(-x, -y); fn(); ctx.restore(); }
  function grow(ctx, x, y, k, rot, fn) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(k, k); ctx.translate(-x, -y); fn(); ctx.restore(); }
  function mirror(ctx, fn) { for (var s = -1; s <= 1; s += 2) { ctx.save(); ctx.scale(s, 1); fn(s); ctx.restore(); } }
  function halo(ctx, x, y, fn) { at(ctx, x, y, 0, fn, 1 / FS); } // what stands behind a head, in the measure of the stage
  function band(ctx, a, b, t, w, col, lw) { var x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, d = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, c = Math.cos(d) * w / 2, s = Math.sin(d) * w / 2; ctx.strokeStyle = col; ctx.lineWidth = lw || 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - c, y - s); ctx.lineTo(x + c, y + s); ctx.stroke(); }
  function leaf(ctx, x, y, len, rot, col) { at(ctx, x, y, rot, function () { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(len * 0.3, -len * 0.3, len * 0.7, -len * 0.3, len, 0); ctx.bezierCurveTo(len * 0.7, len * 0.3, len * 0.3, len * 0.3, 0, 0); ctx.fill(); }); }
  function horn(ctx, cx, cy, r0, r1, a0, sweep, w0, w1, col, rib) { // a horn that curls: a run of discs along a spiral, and ribs across it
    var n = Math.ceil(Math.abs(sweep) * (r0 + r1) / 2 / 2.5), i, t, a, r, h;
    for (i = 0; i <= n; i++) { t = i / n; a = a0 + sweep * t; r = r0 + (r1 - r0) * t; disc(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, (w0 + (w1 - w0) * t) / 2, col); }
    ctx.strokeStyle = rib; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
    for (i = 1; i < 18; i++) { t = i / 18; a = a0 + sweep * t; r = r0 + (r1 - r0) * t; h = (w0 + (w1 - w0) * t) / 2 - 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r - h), cy + Math.sin(a) * (r - h)); ctx.lineTo(cx + Math.cos(a) * (r + h), cy + Math.sin(a) * (r + h)); ctx.stroke(); }
  }
  function glove(C, o) { return o && o.skin ? { skin: o.skin, skinShade: o.skinShade || C.skinShade } : C; }
  // a fist at the wrist W, turned hrot, and what it holds: that is drawn about the middle of the fist, running along its own +x, turned erot
  function grip(ctx, C, W, hrot, erot, emblem, o) {
    at(ctx, W[0] + Math.cos(hrot) * 20, W[1] + Math.sin(hrot) * 20, erot, function () { emblem(ctx, C); });
    at(ctx, W[0], W[1], hrot, function () { if (o && o.flip) ctx.scale(1, -1); hand(ctx, glove(C, o), 'grip'); });
  }
  // an open hand at the wrist W (side -1: one that points to our left), and the thing of a house standing over it, always upright and always the same size
  function open(ctx, C, W, rot, side, thing, tx, ty, o) {
    at(ctx, W[0], W[1], 0, function () { ctx.scale(side, 1); ctx.rotate(rot); hand(ctx, glove(C, o), 'open'); });
    if (!thing) return;
    at(ctx, W[0] + tx, W[1] + ty, -LEAN * DEG, function () {
      for (var i = 0; i < 3; i++) { var a = i * 2.1 + 0.4; star(ctx, Math.cos(a) * 78, Math.sin(a) * 70, 9, i ? C.metal : C.light, 4, 0.36, 0); }
      ctx.scale(0.86, 0.86); THING[thing](ctx, { metal: C.metal, light: C.light, halo: C.thingRed || C.halo, glass: C.glass, ground: C.ground });
    }, 1 / KNOW);
  }
  function figure(ctx, C, F) {
    stage(ctx, C); KNOW = F.k || 1; LEAN = F.lean || 0;
    at(ctx, F.ox || 0, FY + (F.oy || 0), LEAN * DEG, function () { F.draw(ctx, C); }, FS * KNOW);
  }

  var INK = {
    sun:     { ground: '#1b0f08', rim: '#d8a13c', halo: '#d8a13c', sil: '#3d1a10', sleeve: '#b8701c', hair: '#f1dfae', hairLine: '#b08a3e', skin: '#f4ead2', skinShade: '#d3c3a0', gownA: '#f4ead2', gownB: '#b8701c', gownC: '#e3b048', metal: '#e3b048', light: '#fff6dc', glass: '#b5382b', thingRed: '#b5382b' },
    moon:    { ground: '#0e1320', rim: '#c9cfdf', halo: '#e2e7f0', sil: '#2b3047', sleeve: '#8190ba', hair: '#d3d9e8', hairLine: '#8f9ab8', skin: '#f1f0ea', skinShade: '#c9cad2', gownA: '#eef1f6', gownB: '#8190ba', gownC: '#c9cfdf', metal: '#d9dee9', light: '#ffffff', glass: '#f1d9a0', thingRed: '#8190ba', moon: '#f2e6bf', crater: '#e0d1a0' },
    mercury: { ground: '#10151a', rim: '#b9c3cb', halo: '#9aa6b1', sil: '#2b2530', sleeve: '#5d7381', hair: '#dfe4e8', hairLine: '#7c8792', skin: '#eee9dc', skinShade: '#c9c4b6', gownA: '#e9edf0', gownB: '#5d7381', gownC: '#e8c95a', metal: '#c9d1d8', light: '#ffffff', glass: '#5d7381', thingRed: '#b5382b' },
    mars:    { ground: '#150909', rim: '#d6ae54', halo: '#b3261e', sil: '#2f1414', sleeve: '#b3261e', hair: '#b3261e', hairLine: '#6f1510', skin: '#d5d8dc', skinShade: '#9aa0a8', gownA: '#a3a9b1', gownB: '#b3261e', gownC: '#d6ae54', metal: '#d6ae54', light: '#f4efe6', glass: '#2f5f7a', thingRed: '#b3261e' },
    jupiter: { ground: '#0b0f22', rim: '#d6ae54', halo: '#2b50aa', sil: '#2b1c25', sleeve: '#2b50aa', hair: '#ebdfc4', hairLine: '#b3a17a', skin: '#f1e7d0', skinShade: '#cfc3a4', gownA: '#f1e7d0', gownB: '#2b50aa', gownC: '#d6ae54', metal: '#d6ae54', light: '#fff8e6', glass: '#7a2f8a', thingRed: '#7a2f8a' },
    saturn:  { ground: '#121018', rim: '#b7a469', halo: '#6d6b88', sil: '#261d2a', sleeve: '#4f4b6b', hair: '#2f2c3e', hairLine: '#6d6b88', skin: '#ebe6ee', skinShade: '#c3bdcb', gownA: '#dad7e3', gownB: '#4f4b6b', gownC: '#b7a469', metal: '#b7a469', light: '#f0ebf7', glass: '#8b86a8', thingRed: '#8b86a8' },
    uranus:  { ground: '#07161a', rim: '#19c3d6', halo: '#0f7d8c', sil: '#1f2b34', sleeve: '#138a99', hair: '#eaf9fb', hairLine: '#7fd3dd', skin: '#f3f0e6', skinShade: '#cfd0c8', gownA: '#eafcff', gownB: '#19c3d6', gownC: '#f2d04a', metal: '#f2d04a', light: '#ffffff', glass: '#19c3d6', thingRed: '#ff6f9c' },
    neptune: { ground: '#06121c', rim: '#8fd0c4', halo: '#2f7fb0', sil: '#1c2b3b', sleeve: '#2f7fb0', hair: '#a6d7e2', hairLine: '#4f93ad', skin: '#eef3ee', skinShade: '#c5d0cf', gownA: '#e0f3f5', gownB: '#2f7fb0', gownC: '#8fd0c4', metal: '#d4c48a', light: '#f5feff', glass: '#2f7fb0', thingRed: '#2f7fb0' },
    pluto:   { ground: '#0c0709', rim: '#b08d57', halo: '#050304', sil: '#1e1015', sleeve: '#5d0f20', hair: '#7a1428', hairLine: '#2f0811', skin: '#e9dccf', skinShade: '#c2b3a6', gownA: '#1b1215', gownB: '#8c1c2e', gownC: '#b08d57', metal: '#b08d57', light: '#ecdfd2', glass: '#8c1c2e', thingRed: '#8c1c2e', fur: '#8c1c2e', muzzle: '#c9aa9c' }
  };

  var WHO = {};
  // ---- the Sun: the proud sovereign, with the head of a lion (the lion is the Sun's own sign): the mane is the rays. A crown between his ears, ermine on his shoulders; one hand on a tall sceptre that stands on the ground, the other held out level, a crown over it ----
  WHO.sun = { thing: 10, draw: function (ctx, C) {
    var gold = C.metal, amber = C.sleeve, cream = C.gownA, tawny = C.hair, umber = '#8a4712', i;
    halo(ctx, 0, -98, function () { rays(ctx, 0, 0, 196, 318, 24, 0.07, C.halo, -Math.PI / 2, 262); disc(ctx, 0, 0, 204, C.halo); ring(ctx, 0, 0, 178, C.ground, 3); ring(ctx, 0, 0, 226, C.light, 2.4); });
    fl(ctx, 'M-120,30 C-182,100 -228,240 -258,470 L258,470 C228,240 182,100 120,30 Z', amber); ln(ctx, 'M-120,30 C-182,100 -228,240 -258,470 M120,30 C182,100 228,240 258,470', gold, 3);
    fl(ctx, 'M-66,198 L66,198 C82,280 104,380 122,470 L-122,470 C-104,380 -82,280 -66,198 Z', cream);
    clipTo(ctx, 'M-22,206 L22,206 L58,470 L-58,470 Z', function () { fan(ctx, 0, 150, 340, 60 * DEG, 120 * DEG, 7, C.gownB, gold); }); ln(ctx, 'M-22,206 L-58,470 M22,206 L58,470', gold, 3);
    seg(ctx, [-108, 48], [-168, 158], 46, 34, amber); band(ctx, [-108, 48], [-168, 158], 0.5, 40, gold, 3); band(ctx, [-108, 48], [-168, 158], 0.72, 37, gold, 3);
    seg(ctx, [108, 48], [150, 122], 46, 34, amber); band(ctx, [108, 48], [150, 122], 0.5, 40, gold, 3); band(ctx, [108, 48], [150, 122], 0.76, 37, gold, 3);
    fl(ctx, SHOULDERS_M, C.sil); fl(ctx, CHEST, cream);
    disc(ctx, 0, 134, 26, gold); rays(ctx, 0, 134, 30, 50, 12, 0.11, gold, 0, 41); ring(ctx, 0, 134, 16, cream, 3);
    fl(ctx, 'M-66,188 L66,188 L64,206 L-64,206 Z', gold); disc(ctx, 0, 197, 9, C.glass);
    fl(ctx, 'M-130,24 C-84,-6 -42,-14 0,-14 C42,-14 84,-6 130,24 L116,78 C78,58 40,50 0,50 C-40,50 -78,58 -116,78 Z', C.light); ln(ctx, 'M-116,78 C-78,58 -40,50 0,50 C40,50 78,58 116,78', gold, 3);
    for (i = -5; i <= 5; i++) { var ex = i * 21, ey = 34 + i * i * 0.9; poly(ctx, [ex, ey - 8, ex + 3.6, ey, ex, ey + 8, ex - 3.6, ey], C.sil); }
    // the mane, the ears, the face
    rays(ctx, 0, -92, 64, 136, 18, 0.2, umber, 0); disc(ctx, 0, -92, 74, umber); rays(ctx, 0, -92, 58, 110, 18, 0.2, amber, TAU / 36); disc(ctx, 0, -92, 66, amber);
    fl(ctx, 'M-66,-58 C-56,-14 -28,22 0,44 C28,22 56,-14 66,-58 Z', amber); ln(ctx, 'M-30,-30 C-22,-6 -10,12 0,24 M30,-30 C22,-6 10,12 0,24 M0,-30 L0,16', umber, 2.6);
    mirror(ctx, function () { disc(ctx, 46, -150, 17, tawny); disc(ctx, 46, -150, 9, amber); });
    fl(ctx, 'M-42,-142 C-26,-154 26,-154 42,-142 C52,-120 50,-92 42,-74 C34,-56 18,-42 0,-42 C-18,-42 -34,-56 -42,-74 C-50,-92 -52,-120 -42,-142 Z', tawny);
    ell(ctx, -13, -68, 16, 13, 0, C.light); ell(ctx, 13, -68, 16, 13, 0, C.light); ell(ctx, 0, -54, 12, 9, 0, C.light);
    poly(ctx, [-11, -91, 11, -91, 0, -77], C.sil); ln(ctx, 'M0,-77 L0,-68 M0,-68 C-6,-60 -14,-60 -19,-66 M0,-68 C6,-60 14,-60 19,-66', C.sil, 2.6);
    mirror(ctx, function () { ln(ctx, 'M11,-91 C13,-108 15,-124 22,-136', amber, 2.6); ln(ctx, 'M14,-107 L34,-113', C.sil, 3.6); disc(ctx, 13, -70, 1.6, C.hairLine); disc(ctx, 20, -73, 1.6, C.hairLine); disc(ctx, 19, -65, 1.6, C.hairLine); });
    poly(ctx, [-32, -152, -35, -190, -17, -174, 0, -202, 17, -174, 35, -190, 32, -152], gold); ln(ctx, 'M-32,-154 C-16,-160 16,-160 32,-154', C.light, 3); disc(ctx, 0, -202, 4.4, C.light); disc(ctx, -35, -190, 3.6, C.light); disc(ctx, 35, -190, 3.6, C.light); disc(ctx, 0, -170, 5, C.glass);
    // the hand on the sceptre that stands on the ground
    seg(ctx, [-168, 158], [-152, 98], 32, 24, amber); seg(ctx, [-156, 114], [-152, 98], 31, 30, gold);
    grip(ctx, C, [-152, 98], -75 * DEG, -90 * DEG, function (ctx, C) { ln(ctx, 'M-392,0 L232,0', gold, 8); rays(ctx, 266, 0, 22, 46, 8, 0.2, gold, 0, 36); disc(ctx, 266, 0, 23, gold); ring(ctx, 266, 0, 13, C.ground, 2.6); disc(ctx, 234, 0, 7, C.glass); });
    // the hand held out level
    seg(ctx, [150, 122], [184, 72], 32, 24, amber); seg(ctx, [175, 85], [184, 72], 31, 30, gold);
    open(ctx, C, [184, 72], -30 * DEG, 1, 10, 22, -114);
  } };
  // ---- the Moon: the gentle elder sister who talks a great deal, her eyes closed. Seen whole, sitting sideways in the hollow of a great crescent, her feet hanging down, her hair falling behind her onto it; one hand rests on the Moon, the other is held out with a lantern over it; a hare sits on the horn beside her ----
  WHO.moon = { thing: 4, k: 0.72, ox: -30, oy: -70, draw: function (ctx, C) {
    var pale = C.gownA, blue = C.gownB, i;
    ctx.save(); ctx.beginPath(); ctx.arc(30, 40, 320, 0, TAU); ctx.clip(); ctx.beginPath(); ctx.rect(-500, -500, 1100, 1100); ctx.arc(84, -6, 275, 0, TAU, true); ctx.fillStyle = C.moon; ctx.fill('evenodd');
    ring(ctx, -150, 236, 24, C.crater, 5); disc(ctx, -216, 128, 13, C.crater); ring(ctx, -60, 316, 15, C.crater, 4); disc(ctx, 96, 318, 9, C.crater); ring(ctx, -238, 10, 11, C.crater, 4); ctx.restore();
    [[150, -150, 13], [210, -40, 9], [120, 40, 7], [-110, -170, 9], [250, 60, 11], [60, -220, 7]].forEach(function (s, i) { star(ctx, s[0], s[1], s[2], i % 2 ? C.metal : C.light, 4, 0.36, 0); });
    // her hair, down her back and onto the Moon
    fl(ctx, 'M0,-158 C-46,-160 -66,-128 -66,-92 C-68,-20 -90,60 -130,130 C-150,170 -190,210 -238,232 C-200,240 -160,232 -130,214 C-120,234 -96,248 -70,250 L-44,170 C-50,90 -48,0 -46,-60 Z', C.hair);
    ln(ctx, 'M-58,-96 C-60,-20 -82,60 -120,128 C-140,166 -176,204 -216,226 M-50,-40 C-54,40 -72,110 -104,168 C-112,190 -112,216 -96,238', C.hairLine, 2.8);
    // her skirt over her lap and down, her feet
    ell(ctx, 124, 410, 22, 10, -0.2, C.light); ell(ctx, 160, 408, 22, 10, -0.1, C.light);
    fl(ctx, 'M-46,192 L46,192 C100,198 150,212 176,240 C190,290 188,346 182,404 L98,408 C102,354 98,306 72,282 L-72,270 C-80,240 -70,214 -46,192 Z', blue);
    ln(ctx, 'M30,206 C80,214 124,232 144,262 C152,310 150,360 146,404 M-30,214 C20,222 60,240 96,276 M182,404 L98,408', pale, 2.8);
    seg(ctx, [-80, 44], [-124, 124], 40, 34, blue); seg(ctx, [80, 44], [142, 98], 40, 34, blue);
    fl(ctx, SHOULDERS, C.sil); fl(ctx, BODICE, pale); poly(ctx, [-30, 52, 0, 118, 30, 52, 0, 60], blue); ln(ctx, 'M-56,48 L6,156', C.gownC, 8); ln(ctx, 'M56,48 L-6,156', C.gownC, 8);
    fl(ctx, 'M-50,156 L50,156 L46,200 L-46,200 Z', blue); disc(ctx, 0, 178, 12, C.gownC); ln(ctx, 'M-6,188 L-18,238 M6,188 L14,240', C.gownC, 6);
    ln(ctx, 'M-19,-14 Q0,-5 19,-14', C.light, 5); disc(ctx, 0, 8, 9, C.light); disc(ctx, 4, 5, 8, C.sil);
    about(ctx, 0, -40, 7 * DEG, function () {
      fl(ctx, 'M0,-158 C42,-160 62,-130 62,-96 C64,-40 66,20 74,92 L46,98 C44,40 46,-10 46,-60 Z', C.hair); ln(ctx, 'M56,-96 C58,-30 60,30 66,88', C.hairLine, 2.6);
      fl(ctx, HEAD, C.sil); ln(ctx, 'M-28,-96 Q-18,-87 -8,-96', C.hair, 2.8); ln(ctx, 'M8,-96 Q18,-87 28,-96', C.hair, 2.8);
      fl(ctx, 'M0,-160 C-28,-158 -51,-136 -53,-90 C-44,-118 -22,-132 0,-126 C22,-132 44,-118 53,-90 C51,-136 28,-158 0,-160 Z', C.hair); ln(ctx, 'M0,-160 L0,-126', C.hairLine, 2.4);
      disc(ctx, 0, -138, 11, C.light); disc(ctx, 0, -143, 10, C.hair); disc(ctx, 0, -124, 3.2, C.light);
      mirror(ctx, function () { disc(ctx, 47, -81, 3, C.metal); fl(ctx, 'M47,-77 C54,-65 54,-55 47,-51 C40,-55 40,-65 47,-77 Z', C.light); });
    });
    // the hand that rests on the Moon
    seg(ctx, [-124, 124], [-104, 184], 34, 40, blue); ln(ctx, 'M-124,196 C-110,204 -96,202 -86,192', pale, 3);
    at(ctx, -104, 190, 100 * DEG, function () { hand(ctx, C, 'grip'); });
    // the hand with the lantern over it
    seg(ctx, [142, 98], [200, 54], 34, 42, blue); ln(ctx, 'M186,36 C200,42 212,56 214,72', pale, 3);
    open(ctx, C, [204, 50], -26 * DEG, 1, 4, 30, -114);
    // the hare on the horn
    at(ctx, 24, -22, 0, function () { ell(ctx, 268, 182, 34, 25, -0.2, C.light); disc(ctx, 298, 194, 9, C.light); disc(ctx, 242, 154, 19, C.light);
      fl(ctx, 'M236,140 C228,120 230,100 238,88 C246,102 248,122 247,140 Z', C.light); fl(ctx, 'M249,140 C247,120 252,102 262,92 C267,108 265,126 259,142 Z', C.light); ln(ctx, 'M240,132 C237,118 237,106 240,98', C.gownB, 2.4); disc(ctx, 234, 152, 2.6, C.sil); });
  } };
  // ---- Mercury: the quick-tongued messenger, with the head of a bird. The first sketch gave him an ibis, which the owner found ugly; now it is a falcon (the quickest thing that flies), and two others are kept here to choose from (BIRD: an owl, a crane). Seen whole and in mid stride: a short tunic, a cloak that flies behind, a collar of feathers, wings at his heels and at his temple; the staff of two snakes held high, a letter held out ahead ----
  var SLIM = 'M-72,40 C-42,54 -20,58 0,58 C20,58 42,54 72,40 C76,100 64,150 52,196 L-52,196 C-64,150 -76,100 -72,40 Z';
  function wing(ctx, C, n, len) { for (var i = 0; i < n; i++) at(ctx, 0, 0, (-34 + i * 17) * DEG, function () { ell(ctx, len * (0.62 - i * 0.04), 0, len * (0.5 - i * 0.04), len * 0.1, 0, i % 2 ? C.metal : C.light); }); }
  function ruff(ctx, C) { for (var i = -4; i <= 4; i++) leaf(ctx, i * 12, 2 + Math.abs(i) * 2.4, 36, (90 - i * 13) * DEG, i % 2 ? C.gownB : C.hair); ln(ctx, 'M-26,5 Q0,15 26,5', C.gownC, 5); disc(ctx, 0, 11, 5, C.thingRed); }
  var FALCON = 'M-34,-64 C-46,-92 -46,-128 -24,-146 C-6,-158 26,-159 44,-148 C52,-143 55,-136 55,-126 L54,-102 C50,-90 44,-76 34,-60 Z';
  var OWLFACE = 'M0,-148 C-20,-166 -54,-154 -55,-116 C-55,-82 -28,-56 0,-44 C28,-56 55,-82 55,-116 C54,-154 20,-166 0,-148 Z';
  var BIRD = {
    // a falcon, seen from the side: a dark hood, the stripe under the eye, a hooked bill, a wing at the temple
    falcon: function (ctx, C) { var pale = C.hair, slate = '#3b4856', dark = C.sil, yellow = C.gownC;
      fl(ctx, 'M-30,12 C-34,-20 -36,-44 -34,-64 L34,-60 C36,-40 34,-14 30,12 Z', pale); ln(ctx, 'M-12,-42 L0,-35 L12,-42 M-13,-25 L0,-18 L13,-25', slate, 2.6);
      grow(ctx, 0, -64, 1.06, -5 * DEG, function () {
        fl(ctx, FALCON, pale);
        fl(ctx, 'M-34,-64 C-46,-92 -46,-128 -24,-146 C-6,-158 26,-159 44,-148 C50,-144 54,-139 55,-133 C44,-142 28,-146 14,-140 C0,-134 -8,-116 -8,-92 C-8,-78 -16,-68 -34,-64 Z', slate);
        fl(ctx, 'M27,-120 C37,-106 37,-86 26,-68 C18,-84 16,-102 19,-118 Z', slate); ln(ctx, 'M22,-122 C8,-116 -4,-106 -10,-92', yellow, 2.6);
        fl(ctx, 'M52,-137 C63,-140 76,-133 82,-121 C86,-111 84,-100 77,-93 C77,-101 73,-107 65,-110 L54,-110 Z', dark);
        fl(ctx, 'M52,-137 C59,-139 66,-136 70,-130 L65,-112 L54,-110 Z', yellow); disc(ctx, 61, -126, 2.2, dark);
        fl(ctx, 'M54,-110 L68,-109 C66,-103 60,-100 54,-100 Z', slate);
        disc(ctx, 34, -128, 11, yellow); disc(ctx, 34, -128, 8, dark); disc(ctx, 36.6, -130.6, 2.2, C.light);
        fl(ctx, 'M10,-140 C26,-147 44,-145 55,-136 C44,-139 30,-139 15,-134 Z', dark);
        at(ctx, -8, -134, -158 * DEG, function () { wing(ctx, C, 4, 82); });
        ln(ctx, 'M-8,-136 C8,-153 30,-157 47,-146', yellow, 4); disc(ctx, -8, -134, 7.4, yellow); disc(ctx, -8, -134, 3, dark);
      });
      ruff(ctx, C); },
    // an owl, seen from the front: a pale face shaped like a heart, dark eyes, small wings where the ears would be
    owl: function (ctx, C) { var pale = C.hair, slate = C.gownB, dark = C.sil, yellow = C.gownC;
      fl(ctx, 'M-30,12 C-34,-10 -34,-30 -30,-48 L30,-48 C34,-30 34,-10 30,12 Z', slate);
      mirror(ctx, function () { at(ctx, 50, -138, -46 * DEG, function () { wing(ctx, C, 4, 58); }); });
      fl(ctx, 'M0,-172 C-46,-172 -68,-142 -64,-100 C-60,-64 -34,-40 0,-30 C34,-40 60,-64 64,-100 C68,-142 46,-172 0,-172 Z', slate);
      [[-30, -158], [-12, -165], [10, -166], [30, -158], [-46, -142], [46, -142], [-58, -112], [58, -112], [-52, -82], [52, -82]].forEach(function (p) { disc(ctx, p[0], p[1], 2.6, pale); });
      fl(ctx, OWLFACE, pale); ln(ctx, OWLFACE, yellow, 2.6); ln(ctx, 'M0,-148 L0,-106', C.skinShade, 2);
      mirror(ctx, function () { disc(ctx, 24, -112, 14, C.skinShade); disc(ctx, 24, -112, 10.4, dark); disc(ctx, 27, -115.4, 2.8, C.light); ln(ctx, 'M10,-128 C20,-134 34,-132 42,-124', slate, 2.6); });
      fl(ctx, 'M-7,-101 C-5,-87 -2,-77 0,-70 C2,-77 5,-87 7,-101 C3,-106 -3,-106 -7,-101 Z', yellow);
      ruff(ctx, C); },
    // a crane, seen from the side: a long neck with black down its front, a red crown, a long straight bill
    crane: function (ctx, C) { var pale = C.light, dark = C.sil, red = C.thingRed, yellow = C.gownC;
      fl(ctx, 'M-18,12 C-22,-30 -20,-70 -6,-108 C0,-126 8,-140 14,-150 L38,-142 C30,-128 23,-112 21,-92 C17,-56 18,-22 18,12 Z', pale);
      fl(ctx, 'M18,12 C18,-22 17,-56 21,-92 C23,-112 30,-128 38,-142 L27,-146 C17,-128 11,-108 9,-88 C5,-52 6,-20 6,12 Z', dark);
      at(ctx, 8, -164, -166 * DEG, function () { wing(ctx, C, 3, 62); });
      ell(ctx, 26, -160, 25, 19, -0.2, pale); fl(ctx, 'M5,-171 C13,-187 39,-187 47,-171 C37,-177 15,-177 5,-171 Z', red);
      fl(ctx, 'M30,-148 C40,-148 47,-153 48,-161 L46,-151 C41,-145 35,-145 30,-148 Z', dark);
      fl(ctx, 'M45,-169 L138,-150 L45,-152 Z', yellow); ln(ctx, 'M47,-161 L130,-150', dark, 1.6);
      disc(ctx, 33, -163, 5, yellow); disc(ctx, 33, -163, 3.2, dark);
      ruff(ctx, C); }
  };
  WHO.mercury = { thing: 3, k: 0.76, oy: -82, lean: 5, head: 'falcon', draw: function (ctx, C) {
    var cream = C.gownA, blue = C.gownB, yellow = C.gownC;
    halo(ctx, 0, -104, function () { mirror(ctx, function () { at(ctx, 150, 30, 0, function () { wing(ctx, C, 5, 230); }); }); disc(ctx, 0, 0, 186, C.halo); ring(ctx, 0, 0, 204, C.rim, 3); });
    fl(ctx, 'M-66,34 C-130,14 -222,34 -298,98 C-248,106 -216,138 -206,196 C-166,152 -112,132 -62,124 Z', blue); ln(ctx, 'M-298,98 C-248,106 -216,138 -206,196', yellow, 3.4); ln(ctx, 'M-80,60 C-140,56 -200,76 -246,110 M-76,92 C-124,96 -170,120 -198,160', C.sil, 2.6);
    // the leg behind, the leg in front, a wing at each heel
    seg(ctx, [-14, 206], [-58, 300], 42, 30, blue); seg(ctx, [-58, 300], [-128, 366], 30, 20, blue); seg(ctx, [-108, 348], [-128, 366], 26, 24, cream);
    fl(ctx, 'M-138,354 C-150,372 -164,388 -178,396 C-164,402 -146,398 -132,386 C-122,378 -118,366 -122,356 Z', cream); at(ctx, -122, 356, -146 * DEG, function () { wing(ctx, C, 3, 46); });
    seg(ctx, [16, 206], [78, 292], 42, 30, blue); seg(ctx, [78, 292], [62, 392], 30, 20, blue); seg(ctx, [66, 364], [62, 392], 26, 24, cream);
    fl(ctx, 'M49,384 L75,384 C94,392 110,400 118,412 L49,412 Z', cream); at(ctx, 54, 382, -160 * DEG, function () { wing(ctx, C, 3, 46); });
    fl(ctx, 'M-54,188 L54,188 L92,264 C40,284 -46,288 -104,258 Z', cream); ln(ctx, 'M92,264 C40,284 -46,288 -104,258', yellow, 4); ln(ctx, 'M-20,198 L-46,272 M12,198 L18,280 M36,196 L64,272', C.skinShade, 2.6);
    seg(ctx, [-84, 44], [-146, -16], 36, 28, blue); seg(ctx, [84, 44], [150, 92], 36, 28, blue);
    fl(ctx, SHOULDERS, C.sil); fl(ctx, SLIM, cream);
    clipTo(ctx, SLIM, function () { poly(ctx, [-80, 40, -50, 40, 64, 200, 28, 200], blue); ln(ctx, 'M-50,40 L64,200', yellow, 3); });
    fl(ctx, 'M-54,184 L54,184 L52,200 L-52,200 Z', yellow); disc(ctx, 0, 192, 10, C.metal); ring(ctx, 0, 192, 5, C.ground, 2.2);
    poly(ctx, [40, 182, 66, 176, 72, 200, 44, 204], C.light); fl(ctx, 'M30,198 L80,198 L82,248 L32,248 Z', blue); ln(ctx, 'M30,198 L55,222 L80,198', yellow, 3);
    BIRD[VARIANT && BIRD[VARIANT] ? VARIANT : this.head](ctx, C); // his neck and head
    // the hand that holds the staff high
    seg(ctx, [-146, -16], [-136, -112], 28, 20, blue); seg(ctx, [-138, -92], [-136, -112], 26, 25, yellow);
    grip(ctx, C, [-136, -112], -84 * DEG, -90 * DEG, function (ctx, C) { var p = new Path2D(), q = new Path2D(), i, x, y; ln(ctx, 'M-40,0 L112,0', C.metal, 6); for (i = 0; i <= 40; i++) { x = 14 + i * 2; y = 13 * Math.sin(i / 40 * TAU * 1.5) * (1 - i / 60); p.lineTo(x, y); q.lineTo(x, -y); } ln(ctx, p, C.light, 4.4); ln(ctx, q, yellow, 4.4); disc(ctx, 96, 15, 5, C.light); disc(ctx, 96, -15, 5, yellow);
      for (var w = -1; w <= 1; w += 2) at(ctx, 102, 0, w * 90 * DEG, function () { ctx.scale(1, w); wing(ctx, C, 3, 42); }); disc(ctx, 120, 0, 9, C.metal); });
    // the hand that holds the letter out
    seg(ctx, [150, 92], [226, 74], 28, 20, blue); seg(ctx, [208, 78], [226, 74], 26, 25, yellow);
    open(ctx, C, [226, 74], -14 * DEG, 1, 3, 36, -106);
  } };
  // ---- Mars: the knight, hot-tempered, who takes your side. Plate from head to foot and a helm with its visor shut; his sword stands point down before him, one hand on it; the other holds out a ship ----
  WHO.mars = { thing: 9, draw: function (ctx, C) {
    var steel = C.gownA, shade = '#868d97', red = C.gownB, deep = '#7d1712', gold = C.metal, j;
    halo(ctx, 0, -98, function () { rays(ctx, 0, 0, 180, 300, 8, 0.16, gold, -Math.PI / 2 + TAU / 16); disc(ctx, 0, 0, 198, C.halo); ring(ctx, 0, 0, 172, gold, 3); for (var i = 0; i < 16; i++) { var a = i * TAU / 16; disc(ctx, Math.cos(a) * 186, Math.sin(a) * 186, 4, gold); } });
    fl(ctx, 'M-118,26 C-176,90 -222,230 -250,470 L250,470 C222,230 176,90 118,26 Z', deep); ln(ctx, 'M-118,26 C-176,90 -222,230 -250,470 M118,26 C176,90 222,230 250,470', gold, 3);
    mirror(ctx, function () { fl(ctx, 'M10,262 L98,262 L106,470 L18,470 Z', steel); ln(ctx, 'M58,272 L62,470', shade, 3); });
    fl(ctx, 'M-34,200 L34,200 L44,470 L-44,470 Z', red); ln(ctx, 'M-34,200 L-44,470 M34,200 L44,470', gold, 3);
    mirror(ctx, function () { fl(ctx, 'M34,262 L102,262 L108,338 L72,368 L36,340 Z', steel); ln(ctx, 'M36,340 L72,368 L108,338', gold, 3); disc(ctx, 70, 304, 4.4, gold); });
    fl(ctx, 'M-74,196 L74,196 L102,272 L-102,272 Z', steel); ln(ctx, 'M-84,222 C-40,236 40,236 84,222 M-94,250 C-44,266 44,266 94,250', gold, 2.6);
    seg(ctx, [-116, 50], [-136, 156], 46, 36, steel); seg(ctx, [116, 50], [164, 140], 46, 36, steel);
    fl(ctx, SHOULDERS_M, C.sil); fl(ctx, CHEST, steel);
    ln(ctx, 'M0,62 L0,196', gold, 3); ln(ctx, 'M-76,88 C-54,118 -20,124 0,106 C20,124 54,118 76,88', gold, 3); ln(ctx, 'M-62,156 C-30,172 30,172 62,156', gold, 2.6);
    fl(ctx, 'M-68,190 L68,190 L66,208 L-66,208 Z', gold);
    fl(ctx, 'M-42,-30 C-20,-22 20,-22 42,-30 L60,24 C24,44 -24,44 -60,24 Z', steel); ln(ctx, 'M-60,24 C-24,44 24,44 60,24', gold, 4); ln(ctx, 'M-50,-4 C-20,8 20,8 50,-4', shade, 2.6);
    mirror(ctx, function () { // the plate on each shoulder, and the fin that guards the neck
      poly(ctx, [76, 16, 96, -46, 132, 8], steel); ln(ctx, 'M76,16 L96,-46 L132,8', gold, 3);
      ell(ctx, 120, 48, 60, 46, 0.28, steel); ln(ctx, 'M64,58 C84,90 142,98 178,66', gold, 4); ln(ctx, 'M70,36 C92,64 142,72 174,46', shade, 2.6); disc(ctx, 96, 24, 4, gold); disc(ctx, 126, 18, 4, gold); disc(ctx, 154, 30, 4, gold);
    });
    // the helm: a plume, the skull of it, the visor with its two slits and its breaths
    fl(ctx, 'M-9,-160 C-14,-208 20,-246 72,-242 C120,-238 156,-204 166,-156 C146,-182 116,-194 86,-186 C56,-178 32,-166 12,-150 Z', C.light);
    ln(ctx, 'M2,-172 C12,-208 40,-228 76,-228 M18,-164 C40,-192 76,-206 116,-200 M70,-190 C100,-196 130,-188 152,-170', gold, 3);
    fl(ctx, 'M0,-168 C-36,-168 -55,-140 -55,-104 C-55,-74 -43,-52 -25,-38 L0,-20 L25,-38 C43,-52 55,-74 55,-104 C55,-140 36,-168 0,-168 Z', steel);
    fl(ctx, 'M-55,-106 C-32,-114 -12,-110 0,-100 C12,-110 32,-114 55,-106 C55,-76 43,-52 25,-38 L0,-20 L-25,-38 C-43,-52 -55,-76 -55,-106 Z', shade);
    ln(ctx, 'M-55,-106 C-32,-114 -12,-110 0,-100 C12,-110 32,-114 55,-106', gold, 3); ln(ctx, 'M0,-168 L0,-20', gold, 2.6);
    mirror(ctx, function () { poly(ctx, [8, -92, 46, -98, 46, -90, 8, -85], C.sil); for (j = 0; j < 6; j++) disc(ctx, 14 + (j % 3) * 9, -66 + Math.floor(j / 3) * 10 + (j % 3) * 2, 2.2, C.sil); disc(ctx, 50, -112, 3, gold); });
    disc(ctx, 0, -166, 8, gold);
    // his sword, point down before him
    poly(ctx, [-13, 186, 13, 186, 9, 470, -9, 470], C.light); ln(ctx, 'M0,192 L0,470', C.skinShade, 2.4);
    ln(ctx, 'M-56,182 L56,182', gold, 11); disc(ctx, -56, 182, 7.5, gold); disc(ctx, 56, 182, 7.5, gold); ln(ctx, 'M0,142 L0,178', deep, 13); ln(ctx, 'M-6,154 L6,150 M-6,166 L6,162', gold, 2); disc(ctx, 0, 128, 15, gold); disc(ctx, 0, 128, 6, red);
    // the arm that rests on it
    seg(ctx, [-136, 156], [-22, 124], 34, 26, steel); band(ctx, [-136, 156], [-22, 124], 0.36, 30, gold, 3); band(ctx, [-136, 156], [-22, 124], 0.74, 26, gold, 3); disc(ctx, -136, 156, 21, steel); ring(ctx, -136, 156, 21, gold, 3); disc(ctx, -136, 156, 5, gold);
    at(ctx, -22, 124, -0.27, function () { hand(ctx, C, 'grip'); });
    // the arm that holds out the ship
    seg(ctx, [164, 140], [190, 48], 34, 26, steel); band(ctx, [164, 140], [190, 48], 0.36, 30, gold, 3); band(ctx, [164, 140], [190, 48], 0.74, 26, gold, 3); disc(ctx, 164, 140, 21, steel); ring(ctx, 164, 140, 21, gold, 3); disc(ctx, 164, 140, 5, gold);
    open(ctx, C, [190, 48], -60 * DEG, 1, 9, 26, -126);
  } };
  // ---- Jupiter: the open-handed host who promises too much, with the head of a horse (the archer he rules is half horse). A banded disc with its moons, laurel between his ears, a mantle over one shoulder; a sceptre with an orb leans on his chest; the other hand is raised high with a cup ----
  var BELLY = 'M-104,40 C-60,58 -28,62 0,62 C28,62 60,58 104,40 C120,100 122,160 104,212 L-104,212 C-122,160 -120,100 -104,40 Z';
  WHO.jupiter = { thing: 11, ox: -16, draw: function (ctx, C) {
    var cream = C.gownA, blue = C.gownB, gold = C.gownC, shade = C.skinShade, i;
    halo(ctx, 26, -104, function () { disc(ctx, 0, 0, 212, C.halo); ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 212, 0, TAU); ctx.clip(); ctx.fillStyle = '#3f67c4'; ctx.fillRect(-220, -150, 440, 34); ctx.fillStyle = gold; ctx.fillRect(-220, -96, 440, 12); ctx.fillStyle = '#3f67c4'; ctx.fillRect(-220, 60, 440, 46); ctx.fillStyle = gold; ctx.fillRect(-220, 124, 440, 10); ell(ctx, -110, 84, 34, 16, 0, '#b5532b'); ctx.restore(); ring(ctx, 0, 0, 230, C.rim, 3);
      [[-284, -96, 12], [-312, -30, 8], [300, 96, 10]].forEach(function (m) { disc(ctx, m[0], m[1], m[2], C.light); }); });
    seg(ctx, [-112, 46], [-154, 146], 42, 30, C.sil); disc(ctx, -112, 46, 32, blue); ln(ctx, 'M-140,58 C-126,74 -104,78 -84,68', gold, 4); band(ctx, [-112, 46], [-154, 146], 0.64, 34, gold);
    fl(ctx, 'M96,36 L192,30 C188,92 164,130 118,152 Z', cream); ln(ctx, 'M192,30 C188,92 164,130 118,152 M156,34 C156,86 140,118 112,140', gold, 3); // the mantle hangs from the arm he raises
    seg(ctx, [112, 46], [184, 36], 46, 36, cream);
    fl(ctx, SHOULDERS_M, C.sil); fl(ctx, BELLY, blue);
    clipTo(ctx, BELLY, function () { fl(ctx, 'M130,26 C84,18 46,12 18,8 L-98,216 L112,216 Z', cream); ln(ctx, 'M18,8 L-98,216 M66,26 L-36,216 M102,52 L26,216', gold, 3); });
    fl(ctx, 'M-104,204 L104,204 C116,250 150,310 214,352 L284,470 L-284,470 L-214,352 C-150,310 -116,250 -104,204 Z', blue);
    fl(ctx, 'M104,204 C116,250 150,310 214,352 L284,470 L-50,470 C-16,380 6,284 -26,204 Z', cream); ln(ctx, 'M-26,204 C6,284 -16,380 -50,470 M34,206 C74,292 64,382 42,470 M72,204 C130,292 160,382 160,470', gold, 3);
    ln(ctx, 'M-106,178 C-40,200 40,200 106,178', gold, 7); disc(ctx, 84, 42, 15, gold); ring(ctx, 84, 42, 8, blue, 3);
    // the mane down the back of his neck, the neck, and the head seen from the side
    fl(ctx, 'M-10,-172 C-52,-172 -88,-140 -96,-94 C-80,-112 -66,-116 -54,-112 C-80,-90 -96,-52 -92,-10 C-78,-38 -64,-50 -50,-50 C-66,-26 -70,6 -60,36 L-30,22 C-38,-40 -32,-110 -10,-150 Z', gold);
    ln(ctx, 'M-22,-160 C-52,-150 -72,-126 -80,-104 M-36,-104 C-58,-84 -72,-56 -76,-30 M-38,-46 C-50,-26 -54,-4 -50,18', C.hairLine, 2.6);
    fl(ctx, 'M-52,26 C-52,-24 -44,-84 -30,-140 L34,-104 C42,-66 52,-24 60,26 C30,44 -26,44 -52,26 Z', cream); ln(ctx, 'M-54,22 C-26,42 30,42 60,22', gold, 9); disc(ctx, 2, 38, 7, C.glass);
    grow(ctx, -8, -146, 1.2, -3 * DEG, function () {
      fl(ctx, 'M-32,-160 C-40,-186 -34,-206 -24,-214 C-14,-198 -12,-178 -16,-160 Z', shade);
      fl(ctx, 'M-16,-164 C0,-174 24,-168 38,-152 C56,-134 84,-110 112,-84 C126,-76 134,-64 131,-52 C128,-40 116,-34 104,-36 C92,-38 84,-46 72,-48 C58,-50 46,-40 30,-42 C12,-46 2,-62 0,-84 C-4,-110 -12,-140 -16,-164 Z', cream);
      fl(ctx, 'M-12,-166 C-16,-192 -8,-212 4,-220 C14,-204 14,-182 8,-164 Z', cream); ln(ctx, 'M-2,-172 C-4,-188 0,-202 4,-210', shade, 2.4);
      fl(ctx, 'M-6,-170 C16,-178 40,-166 48,-142 C32,-152 16,-152 2,-146 Z', gold); // the lock between his ears
      for (i = 0; i < 5; i++) { leaf(ctx, 42 - i * 14, -146 - (i < 3 ? i * 5 : 10 - (i - 2) * 2), 26, (-152 - i * 5) * DEG, gold); leaf(ctx, 40 - i * 14, -138 - (i < 3 ? i * 5 : 10 - (i - 2) * 2), 22, (172 - i * 5) * DEG, C.hairLine); }
      ell(ctx, 46, -124, 7, 4.2, 0.5, C.sil); ln(ctx, 'M36,-130 C44,-134 52,-132 56,-126', C.sil, 2.2);
      ell(ctx, 118, -62, 5.4, 3.4, 0.7, C.hairLine); ln(ctx, 'M129,-46 C118,-44 106,-46 98,-52', C.hairLine, 2.4); ln(ctx, 'M34,-54 C52,-58 62,-78 56,-100', shade, 2.4);
    });
    // the hand at his belt, and the sceptre it leans on his shoulder
    seg(ctx, [-154, 146], [-104, 186], 30, 22, C.sil); band(ctx, [-154, 146], [-104, 186], 0.7, 24, gold);
    grip(ctx, C, [-104, 186], 0.66, -104 * DEG, function (ctx, C) { ln(ctx, 'M-46,0 L176,0', gold, 7); disc(ctx, 200, 0, 24, blue); ln(ctx, 'M200,-24 L200,24', gold, 4); ln(ctx, 'M178,-6 C192,2 208,2 222,-6', gold, 4); ring(ctx, 200, 0, 24, gold, 4); star(ctx, 238, 0, 12, gold, 4, 0.4, 0); });
    // the hand he raises to drink to you
    seg(ctx, [184, 36], [216, -30], 30, 22, C.sil); band(ctx, [184, 36], [216, -30], 0.7, 24, gold);
    open(ctx, C, [216, -30], -68 * DEG, 1, 11, 8, -106);
  } };
  // ---- Saturn: the godmother who does not smile and asks for your homework, with the head of a goat (the sea-goat is hers). A small disc inside tilted rings, great curled horns, a beard, a high stiff collar and a row of buttons; she holds her hourglass to her chest and puts the other hand out flat: hand it over ----
  WHO.saturn = { thing: 6, draw: function (ctx, C) {
    var pale = C.skin, dark = C.hair, coat = C.gownB, gold = C.metal, i;
    halo(ctx, 0, -98, function () { ell(ctx, 0, 0, 318, 70, -16 * DEG, C.rim, 15); ell(ctx, 0, 0, 276, 56, -16 * DEG, C.light, 3); disc(ctx, 0, 0, 182, C.halo); ctx.save(); ctx.beginPath(); ctx.rect(-340, 0, 680, 200); ctx.clip(); ell(ctx, 0, 0, 318, 70, -16 * DEG, C.rim, 15); ell(ctx, 0, 0, 276, 56, -16 * DEG, C.light, 3); ctx.restore(); });
    fl(ctx, SKIRT, coat); fl(ctx, 'M-14,200 L14,200 L52,470 L-52,470 Z', C.gownA); ln(ctx, 'M-14,200 L-52,470 M14,200 L52,470', gold, 3); ln(ctx, 'M-250,344 C-150,290 -70,236 -42,196 M250,344 C150,290 70,236 42,196', gold, 3);
    seg(ctx, [-92, 46], [-120, 160], 40, 30, C.sleeve); seg(ctx, [92, 46], [106, 152], 40, 30, C.sleeve);
    mirror(ctx, function () { poly(ctx, [60, 34, 132, 2, 116, 58], gold); ln(ctx, 'M92,48 L88,76 M104,48 L104,80 M116,50 L120,78', gold, 3); });
    fl(ctx, SHOULDERS, C.sil);
    mirror(ctx, function () { poly(ctx, [18, 14, 62, -80, 76, 18, 40, 40], C.glass); ln(ctx, 'M18,14 L62,-80 L76,18', C.gownA, 3); });
    fl(ctx, BODICE, coat); ln(ctx, 'M0,62 L0,200', C.gownA, 2.4); for (i = 0; i < 6; i++) disc(ctx, 0, 76 + i * 21, 5, gold);
    fl(ctx, 'M-44,190 L44,190 L42,204 L-42,204 Z', gold); ring(ctx, 30, 214, 9, gold, 3); ln(ctx, 'M24,222 L20,262 M30,224 L30,270 M36,222 L40,256', gold, 3);
    fl(ctx, 'M-24,-6 L24,-6 L18,18 L-18,18 Z', C.gownA); disc(ctx, 0, 6, 7, C.glass);
    // her head: the long face, the beard, the two horns that curl round the ears, the band between them
    fl(ctx, 'M-20,-52 L20,-52 L24,4 L-24,4 Z', pale);
    fl(ctx, 'M-36,-152 C-20,-164 20,-164 36,-152 C42,-122 36,-90 25,-62 C19,-44 11,-33 0,-33 C-11,-33 -19,-44 -25,-62 C-36,-90 -42,-122 -36,-152 Z', pale);
    fl(ctx, 'M-13,-40 C-9,-8 -3,12 0,26 C3,12 9,-8 13,-40 C6,-34 -6,-34 -13,-40 Z', pale); ln(ctx, 'M-5,-30 C-3,-12 -1,4 0,16 M5,-30 C3,-12 1,4 0,16', C.skinShade, 2);
    mirror(ctx, function () { ln(ctx, 'M10,-120 L31,-127', dark, 3.4); ln(ctx, 'M13,-110 L29,-112', gold, 4); ln(ctx, 'M17,-110 L25,-111', dark, 2); });
    ln(ctx, 'M-8,-54 L0,-47 L8,-54 M0,-47 L0,-40', dark, 2.6); ln(ctx, 'M-9,-90 C-11,-76 -11,-66 -8,-56 M9,-90 C11,-76 11,-66 8,-56', C.skinShade, 2);
    mirror(ctx, function () { horn(ctx, 70, -120, 58, 15, Math.PI + 0.59, 7.0, 31, 7, dark, gold); });
    ln(ctx, 'M-22,-146 C-10,-140 10,-140 22,-146', gold, 6); poly(ctx, [0, -150, 7, -140, 0, -128, -7, -140], C.light);
    // the hand that holds the hourglass to her chest
    seg(ctx, [-120, 160], [-66, 148], 30, 22, C.sleeve); seg(ctx, [-84, 152], [-66, 148], 30, 29, C.gownA);
    grip(ctx, C, [-66, 148], -0.22, -90 * DEG, function (ctx, C) { ln(ctx, 'M-14,0 L40,0', gold, 7); poly(ctx, [42, -24, 42, 24, 84, 0], C.light); poly(ctx, [126, -24, 126, 24, 84, 0], C.light); poly(ctx, [42, -16, 42, 16, 68, 0], C.glass); ln(ctx, 'M84,0 L112,0', C.glass, 2); ln(ctx, 'M40,-30 L40,30 M128,-30 L128,30', gold, 7); ln(ctx, 'M40,-30 L128,-30 M40,30 L128,30', gold, 3); });
    // the hand put out flat
    seg(ctx, [106, 152], [142, 142], 30, 22, C.sleeve); seg(ctx, [128, 146], [142, 142], 30, 29, C.gownA);
    open(ctx, C, [142, 142], -8 * DEG, 1, 6, 46, -106);
  } };
  // ---- Uranus: the odd child who does everything the other way round. Seen whole: cross-legged in the air inside a hoop that stands on its side, leaning; hair cut uneven, one sleeve long and one short, one boot and one bare foot; a bolt of lightning held up, a purse over the other hand ----
  function bolt(ctx, col, k) { poly(ctx, [0, -8 * k, 70 * k, -22 * k, 58 * k, -3 * k, 116 * k, -15 * k, 160 * k, 0, 98 * k, 7 * k, 112 * k, -6 * k, 42 * k, 13 * k, 54 * k, -4 * k, 0, 8 * k], col); }
  var VEST = 'M-62,36 C-36,48 -16,52 0,52 C16,52 36,48 62,36 C66,80 60,120 50,156 L-50,156 C-60,120 -66,80 -62,36 Z';
  WHO.uranus = { thing: 2, k: 0.88, oy: -34, lean: 9, draw: function (ctx, C) {
    var cyan = C.gownB, yellow = C.gownC, cream = C.gownA, teal = C.sleeve, i;
    halo(ctx, 0, -112, function () { disc(ctx, 0, 0, 176, C.halo); [[-270, -90, 0.5, 0.7], [262, -150, 0.44, 2.4], [-250, 150, 0.36, 1.1]].forEach(function (b) { at(ctx, b[0], b[1], b[3], function () { bolt(ctx, yellow, b[2]); }); }); });
    ell(ctx, 0, 14, 136, 252, 0, C.rim, 9); ell(ctx, 0, 14, 152, 268, 0, C.light, 2);
    // the legs, crossed
    seg(ctx, [-30, 166], [-118, 208], 52, 42, cyan); seg(ctx, [30, 166], [118, 208], 52, 42, cyan);
    mirror(ctx, function () { ln(ctx, 'M96,180 L108,196 L92,206 L104,222 L92,232', yellow, 4); });
    seg(ctx, [118, 208], [-38, 250], 32, 24, teal); fl(ctx, 'M-30,238 C-52,232 -80,240 -90,256 C-74,268 -46,268 -28,262 Z', yellow);
    seg(ctx, [-118, 208], [38, 250], 32, 24, cream); for (i = 1; i < 6; i++) band(ctx, [-118, 208], [38, 250], i / 6.4, 30 - i, cyan, 5); ell(ctx, 62, 254, 27, 13, 0.1, C.skin); ln(ctx, 'M70,246 L74,262 M78,246 L83,260', C.skinShade, 2);
    fl(ctx, 'M-52,148 L52,148 L58,188 L-58,188 Z', cyan);
    seg(ctx, [-70, 40], [-112, -34], 34, 26, teal); seg(ctx, [70, 40], [128, 96], 34, 26, cream); for (i = 1; i < 4; i++) band(ctx, [70, 40], [128, 96], 0.3 + i / 5, 30, cyan, 5);
    fl(ctx, 'M-14,-46 L-16,2 C-40,8 -62,14 -74,30 L-62,56 L62,56 L74,30 C62,14 40,8 16,2 L14,-46 Z', C.sil); fl(ctx, VEST, cream);
    clipTo(ctx, VEST, function () { ln(ctx, 'M-80,84 L0,132 L80,84', cyan, 15); ln(ctx, 'M-80,112 L0,160 L80,112', yellow, 8); }); fl(ctx, 'M-54,36 L0,86 L54,36 L38,30 L0,62 L-38,30 Z', cyan); disc(ctx, 70, 40, 27, yellow); ln(ctx, 'M52,24 C46,40 50,54 60,62 M70,14 C64,34 66,52 74,66', teal, 2.6);
    grow(ctx, 0, -40, 1.16, 0, function () {
      fl(ctx, 'M0,-158 C-42,-160 -62,-130 -62,-96 C-62,-50 -72,-8 -90,30 L-52,34 C-46,-6 -44,-50 -44,-96 Z', C.hair); fl(ctx, 'M0,-158 C42,-160 62,-130 60,-96 C60,-76 56,-58 50,-44 L38,-52 C44,-70 44,-84 44,-96 Z', C.hair); ln(ctx, 'M-56,-96 C-56,-50 -64,-8 -78,28', C.hairLine, 2.6);
      fl(ctx, HEAD, C.sil);
      fl(ctx, 'M-53,-92 C-53,-134 -30,-160 0,-160 C30,-160 53,-134 53,-92 L41,-116 L30,-96 L18,-120 L6,-98 L-8,-122 L-20,-98 L-34,-120 L-44,-96 Z', C.hair); at(ctx, 30, -150, -0.5, function () { bolt(ctx, yellow, 0.2); }); disc(ctx, -47, -81, 3.4, C.metal);
      ln(ctx, 'M6,-160 C10,-180 22,-192 36,-196', C.hair, 5); star(ctx, 40, -198, 9, yellow, 4, 0.4, 0);
    });
    ctx.strokeStyle = C.rim; ctx.lineWidth = 9; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.ellipse(0, 14, 136, 252, 0, 0.16 * Math.PI, 0.84 * Math.PI); ctx.stroke(); // the hoop comes round in front of his legs
    // the hand that holds the lightning up
    seg(ctx, [-112, -34], [-100, -128], 26, 20, teal); seg(ctx, [-102, -110], [-100, -128], 25, 24, yellow);
    grip(ctx, C, [-100, -128], -82 * DEG, -86 * DEG, function (ctx, C) { at(ctx, -34, 0, 0, function () { bolt(ctx, yellow, 1.06); }); ln(ctx, 'M-18,-2 L30,-10 M38,-2 L84,-9', C.light, 2.4); });
    // the hand with the purse over it
    seg(ctx, [128, 96], [196, 76], 26, 20, cream); band(ctx, [128, 96], [196, 76], 0.3, 23, cyan, 5); band(ctx, [128, 96], [196, 76], 0.55, 22, yellow, 5); band(ctx, [128, 96], [196, 76], 0.8, 20, cyan, 5);
    open(ctx, C, [196, 76], -18 * DEG, 1, 2, 34, -108);
  } };
  // ---- Neptune: half asleep, forgetful, her words drifting; one of the sea people (the fishes are hers). Seen whole, lying back in the water: hair that floats wide, a shell on her brow, a long tail that curls up at the end; her trident leans on her arm; the other hand drifts out with a curtained bed over it ----
  var TAIL = 'M-52,190 C-60,250 -36,316 24,360 C76,398 150,404 204,372 C228,356 244,334 252,308 L226,298 C216,326 196,344 170,352 C130,362 92,344 70,308 C50,274 48,236 52,190 Z';
  WHO.neptune = { thing: 12, k: 0.7, ox: -28, oy: -84, lean: -14, draw: function (ctx, C) {
    var sea = C.gownB, foam = C.gownC, pale = C.gownA, r, c, p;
    halo(ctx, 0, -98, function () { disc(ctx, 0, 0, 210, C.halo); ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 210, 0, TAU); ctx.clip(); for (var r = 0; r < 5; r++) { var p = new Path2D(); for (var i = 0; i <= 44; i++) p.lineTo(-220 + i * 10, -150 + r * 62 + 13 * Math.sin(i * 0.7 + r)); ln(ctx, p, r % 2 ? foam : C.light, r % 2 ? 4 : 2.6); } ctx.restore(); ring(ctx, 0, 0, 228, C.rim, 3);
      [[-300, 90, 12], [-322, 10, 7], [-290, -120, 16], [316, 150, 9], [300, -150, 14], [336, -60, 7]].forEach(function (b) { ring(ctx, b[0], b[1], b[2], C.light, 2.6); }); });
    mirror(ctx, function () { fl(ctx, 'M0,-172 C50,-192 112,-202 152,-252 C152,-202 138,-168 112,-148 C152,-152 188,-172 212,-212 C206,-152 172,-112 126,-98 C152,-86 178,-90 198,-106 C178,-62 132,-42 86,-54 C72,-32 62,-12 60,14 L0,14 Z', C.hair); ln(ctx, 'M30,-160 C70,-170 110,-190 136,-222 M60,-120 C110,-124 160,-150 190,-184 M70,-80 C110,-76 150,-82 176,-96', C.hairLine, 3); });
    // the tail and its fin
    fl(ctx, 'M238,306 C222,272 228,232 258,210 C262,240 270,260 288,272 C306,262 320,244 326,220 C342,254 328,292 294,310 C274,318 254,316 238,306 Z', foam); ln(ctx, 'M246,300 C244,274 248,250 256,232 M262,304 C268,290 276,280 286,276 M282,308 C300,296 314,276 322,250', sea, 2.6);
    fl(ctx, TAIL, sea); clipTo(ctx, TAIL, function () { ctx.strokeStyle = foam; ctx.lineWidth = 2.4; for (r = 0; r < 12; r++) for (c = 0; c < 14; c++) { ctx.beginPath(); ctx.arc(-80 + c * 26 + (r % 2 ? 13 : 0), 206 + r * 19, 13, 0, Math.PI); ctx.stroke(); } });
    mirror(ctx, function () { fl(ctx, 'M48,196 C88,204 112,234 108,270 C90,250 70,240 50,238 Z', foam); ln(ctx, 'M56,206 C80,216 96,236 102,256', sea, 2.4); });
    seg(ctx, [-84, 44], [-128, 128], 36, 28, sea); seg(ctx, [84, 44], [146, 112], 36, 28, sea);
    fl(ctx, SHOULDERS, C.sil); fl(ctx, BODICE, pale);
    mirror(ctx, function () { fan(ctx, 34, 112, 36, -172 * DEG, -8 * DEG, 5, C.light, foam); disc(ctx, 34, 112, 6, C.metal); });
    for (p = -4; p <= 4; p++) disc(ctx, p * 10, 196 - Math.abs(p) * 1.2, 5.4, C.light);
    for (p = -4; p <= 4; p++) disc(ctx, p * 9, 2 + (16 - p * p) * 0.5, p ? 3.4 : 5, C.light);
    fl(ctx, HEAD, C.sil); fl(ctx, HAIRLINE, C.hair); ln(ctx, 'M0,-170 L0,-141', C.hairLine, 2.6); fan(ctx, 0, -148, 30, -170 * DEG, -10 * DEG, 5, C.light, foam); disc(ctx, 0, -146, 6, C.metal);
    for (p = -3; p <= 3; p++) if (p) { var a = (-90 + p * 18) * DEG; disc(ctx, Math.cos(a) * 50, -100 + Math.sin(a) * 58, 3.6, C.light); }
    // the hand the trident leans on
    seg(ctx, [-128, 128], [-84, 168], 28, 20, sea); seg(ctx, [-96, 157], [-84, 168], 26, 25, C.light);
    grip(ctx, C, [-84, 168], 0.74, -100 * DEG, function (ctx, C) { ln(ctx, 'M-150,0 L212,0', C.metal, 7); ln(ctx, 'M154,-34 L154,34', C.metal, 7); ln(ctx, 'M154,-34 C172,-36 192,-32 210,-30 M154,34 C172,36 192,32 210,30', C.metal, 7); poly(ctx, [206, -9, 232, 0, 206, 9], C.metal); poly(ctx, [202, -38, 224, -29, 204, -21], C.metal); poly(ctx, [202, 38, 224, 29, 204, 21], C.metal); });
    // the hand that drifts out
    seg(ctx, [146, 112], [212, 76], 28, 20, sea); seg(ctx, [196, 85], [212, 76], 26, 25, C.light);
    open(ctx, C, [212, 76], -22 * DEG, 1, 12, 34, -110);
  } };
  // ---- Pluto: the one of fewest words, who only deletes, throws out, ends; the ox-head who keeps the gate below. The largest of them: a black disc with a thin ring of light, wide horns, a ring in his nose, a heavy cloak with fur on the shoulders; both hands before him, the shears in one, a lock over the other ----
  WHO.pluto = { thing: 8, k: 1.08, oy: 26, draw: function (ctx, C) {
    var fur = C.fur, bone = C.light, gold = C.metal, red = C.gownB, cloak = C.gownA, i;
    halo(ctx, 0, -84, function () { for (var i = 0; i < 36; i++) { var a = i * TAU / 36, r1 = 232 + (i * 37 % 5) * 16; ctx.strokeStyle = i % 3 ? red : C.light; ctx.lineWidth = i % 3 ? 3 : 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 214, Math.sin(a) * 214); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
      disc(ctx, 0, 0, 206, C.halo); ring(ctx, 0, 0, 206, C.light, 3.4); ring(ctx, 0, 0, 190, red, 2); });
    fl(ctx, 'M-168,22 C-140,-8 -84,-28 0,-32 C84,-28 140,-8 168,22 C206,120 230,300 244,470 L-244,470 C-230,300 -206,120 -168,22 Z', cloak);
    ln(ctx, 'M-168,22 C-206,120 -230,300 -244,470 M168,22 C206,120 230,300 244,470', gold, 2.6); ln(ctx, 'M-16,60 L-30,470 M16,60 L30,470', gold, 2.6); for (i = 0; i < 7; i++) disc(ctx, 0, 250 + i * 34, 5.4, red);
    fl(ctx, 'M-176,30 C-150,-12 -88,-36 0,-40 C88,-36 150,-12 176,30 C150,62 120,76 96,70 C84,92 60,100 40,88 C28,104 -28,104 -40,88 C-60,100 -84,92 -96,70 C-120,76 -150,62 -176,30 Z', '#36191f'); // fur on his shoulders
    for (i = -7; i <= 7; i++) ln(ctx, 'M' + (i * 22) + ',' + (40 - Math.abs(i) * 2) + ' l' + (i * 1.6) + ',26', '#6d4a3c', 3);
    ln(ctx, 'M-70,4 C-40,40 40,40 70,4', gold, 8);
    // his head: the horns, the ears, the skull, the lock of hair, the soft nose and the ring in it
    grow(ctx, 0, -40, 1.12, 0, function () {
    mirror(ctx, function () { fl(ctx, 'M40,-152 C86,-156 140,-164 164,-206 C162,-156 122,-118 52,-114 Z', bone); ln(ctx, 'M64,-152 L70,-120 M84,-155 L93,-126', gold, 3.4); ln(ctx, 'M106,-156 C130,-164 150,-180 162,-200', C.skinShade, 2.4); });
    mirror(ctx, function () { fl(ctx, 'M52,-108 C84,-120 118,-110 132,-90 C112,-76 78,-80 52,-90 Z', fur); fl(ctx, 'M64,-102 C86,-108 106,-102 118,-92 C104,-86 82,-88 64,-94 Z', C.sleeve); });
    fl(ctx, 'M-56,-152 C-30,-166 30,-166 56,-152 C66,-114 58,-74 46,-42 C38,-18 22,-4 0,-4 C-22,-4 -38,-18 -46,-42 C-58,-74 -66,-114 -56,-152 Z', fur);
    fl(ctx, 'M-24,-160 C-12,-180 12,-180 24,-160 C14,-146 6,-142 0,-132 C-6,-142 -14,-146 -24,-160 Z', C.sleeve);
    ell(ctx, 0, -34, 40, 30, 0, C.muzzle); ell(ctx, -15, -32, 6.4, 4.4, 0.4, C.sil); ell(ctx, 15, -32, 6.4, 4.4, -0.4, C.sil); 
    ctx.strokeStyle = gold; ctx.lineWidth = 4.6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(0, -16, 15, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
    mirror(ctx, function () { ln(ctx, 'M16,-104 L46,-114', C.sil, 4.4); ln(ctx, 'M18,-92 C24,-86 34,-86 40,-92', gold, 3.4); });
    ln(ctx, 'M-40,-136 C-20,-128 20,-128 40,-136', gold, 5); fl(ctx, 'M0,-134 c7,9 7,16 0,20 c-7,-4 -7,-11 0,-20 Z', C.light);
    });
    // the hand with the shears
    seg(ctx, [-140, 60], [-166, 172], 46, 34, cloak); ln(ctx, 'M-161,70 L-186,170', gold, 2.6);
    seg(ctx, [-166, 172], [-108, 140], 34, 24, C.sleeve); seg(ctx, [-124, 149], [-108, 140], 32, 31, gold);
    grip(ctx, C, [-108, 140], -0.5, -97 * DEG, function (ctx, C) { ring(ctx, -34, -15, 13, gold, 5.4); ring(ctx, -34, 15, 13, gold, 5.4); ln(ctx, 'M-22,-10 L30,0 M-22,10 L30,0', gold, 6.4); poly(ctx, [26, -4, 168, -36, 172, -27, 34, 7], bone); poly(ctx, [26, 4, 168, 36, 172, 27, 34, -7], bone); disc(ctx, 32, 0, 6.4, gold); });
    // the hand that holds what is locked
    seg(ctx, [140, 60], [162, 184], 46, 34, cloak); ln(ctx, 'M161,70 L184,180', gold, 2.6);
    seg(ctx, [162, 184], [92, 176], 34, 24, C.sleeve); seg(ctx, [112, 178], [92, 176], 32, 31, gold);
    open(ctx, C, [92, 176], -22 * DEG, -1, 8, -38, -112);
  } };

  function draw(ctx, who, variant) { // the whole canvas of a sketch: her painted Venus stands on the same one. variant: another head to try on one who has several (Mercury)
    var C = INK[who], F = WHO[who]; if (!F) return false; VARIANT = variant || null; ctx.save(); ctx.translate(543, 612); ctx.scale(566 / 500, 566 / 500); figure(ctx, C, F); ctx.restore(); return true;
  }
  root.TSFlat = { draw: draw, who: Object.keys(WHO), INK: INK };
})(window);
