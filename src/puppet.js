/* Today's Sign: the one on duty as a paper theatre in the middle of the wheel.
   She is one picture (her own design for this guardian, in the card's manner: leaf, mosaic, enamel, a face left blank), and she is made to move a
   little without being cut up: the picture is laid over a fine net, each joint is a patch of that net with a pin (the head and hair at the neck,
   a forearm at its elbow, an ear-drop where it hangs), and each patch turns a degree or two about its pin, the net between stretching to follow.
   She breathes, tilts her head, her hair and what she wears swing a little; that is all. A line of beads runs from her halo to the place of the
   house being read; what that house holds is set there like one of the card's small enamels (or, when it is the thing already in her hand,
   that hand stirs). Every frame is a function of the time given; the net is redrawn only when it has moved (twelve times a second).
   A guardian is added by giving her picture and her patches in RIG. */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2, DEG = Math.PI / 180, K = root.TSCard, CS = 760, CELL = 28, SETS = {};
  function cv(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
  function P2(d) { return typeof d === 'string' ? new Path2D(d) : d; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function easeOut(x) { x = clamp(x, 0, 1); return 1 - (1 - x) * (1 - x) * (1 - x); }
  function wave(t, period, lag) { return Math.sin(TAU * (t - (lag || 0)) / period); }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function at(ctx, x, y, rot, fn, sx, sy) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (sx !== undefined) ctx.scale(sx, sy === undefined ? sx : sy); fn(); ctx.restore(); }
  function star8(g, x, y, r, a, col) { g.save(); g.globalAlpha *= a === undefined ? 1 : a; g.fillStyle = col || '#FFF3CF'; g.fill(K.star4(x, y, r, 0.1)); g.translate(x, y); g.rotate(Math.PI / 4); g.fill(K.star4(0, 0, r * 0.46, 0.16)); g.restore(); } // the painting's long thin star

  // ---- the pictures, and their patches. Measures are the picture's own pixels. (cx, cy, r): the round of it that is shown. A patch: its name, how
  // softly its edge gives (f), its pin, and its outline. Patches are turned in the order given, so what is carried comes before what carries it. ----
  var RIG = { venus: { src: 'guardian2/venus.webp', w: 1086, h: 1448, cx: 543, cy: 612, r: 566, halo: [545, 385, 342], hand: 'armR', holds: 5, glass: 'armL',
    parts: [
      { n: 'earL', f: 4, px: 437, py: 388, poly: [424, 388, 450, 388, 457, 462, 418, 462] },
      { n: 'earR', f: 4, px: 642, py: 388, poly: [629, 388, 655, 388, 662, 464, 623, 464] },
      { n: 'pend', f: 5, px: 541, py: 562, poly: [520, 584, 562, 584, 567, 668, 515, 668] },
      { n: 'lockL', f: 26, px: 410, py: 420, poly: [330, 440, 205, 470, 172, 580, 212, 706, 335, 728, 408, 664, 452, 562, 432, 470] },
      { n: 'lockR', f: 26, px: 680, py: 420, poly: [756, 440, 868, 470, 888, 572, 852, 698, 756, 728, 684, 664, 640, 562, 658, 470] },
      { n: 'head', f: 14, px: 545, py: 505, poly: [545, 128, 700, 150, 802, 232, 862, 400, 880, 562, 856, 694, 760, 726, 690, 664, 640, 562, 626, 520, 600, 474, 490, 474, 464, 520, 450, 562, 400, 664, 330, 726, 214, 704, 176, 562, 194, 400, 250, 232, 352, 150] },
      { n: 'drapeL', f: 9, px: 196, py: 960, poly: [150, 985, 228, 985, 216, 1150, 196, 1300, 150, 1300, 160, 1120] },
      { n: 'drapeR', f: 9, px: 872, py: 960, poly: [838, 985, 916, 985, 906, 1120, 894, 1300, 850, 1300, 858, 1150] },
      { n: 'armL', f: 9, px: 240, py: 952, poly: [0, 292, 70, 284, 168, 300, 226, 362, 234, 470, 196, 552, 180, 640, 204, 780, 262, 876, 272, 950, 220, 986, 150, 902, 96, 812, 56, 700, 18, 560, 0, 520] },
      { n: 'armR', f: 9, px: 820, py: 955, poly: [798, 322, 1086, 300, 1086, 452, 1042, 474, 1036, 640, 978, 722, 962, 792, 902, 950, 842, 986, 800, 934, 846, 800, 852, 722, 882, 562, 906, 474, 800, 446] },
      { n: 'body', f: 22, px: 545, py: 1040, poly: [352, 150, 250, 232, 194, 400, 140, 500, 0, 520, 0, 292, 168, 300, 226, 362, 300, 300, 545, 128, 760, 300, 798, 322, 1086, 300, 1086, 452, 1036, 640, 962, 792, 916, 985, 906, 1120, 858, 1150, 800, 934, 740, 800, 690, 1040, 400, 1040, 350, 800, 290, 934, 216, 1150, 160, 1120, 150, 985, 96, 812, 180, 640] }
    ],
    sky: [[545, 95, 34], [745, 200, 15], [896, 205, 17], [160, 226, 13], [1020, 795, 17], [9, 150, 9]], // the stars painted in it, which are made to twinkle
    pose: function (t, q) { var br = 0.5 + 0.5 * wave(t, 4.2); return {
      earL: { rot: (5 * wave(t, 3.2, 0.5) + 2 * wave(t, 1.3) - 6 * q.look) * DEG }, earR: { rot: (5 * wave(t, 3.2, 0.7) + 2 * wave(t, 1.3, 0.2) - 6 * q.look) * DEG }, pend: { rot: (2.6 * wave(t, 3.6, 0.3) - 3 * q.look) * DEG },
      lockL: { rot: 0.9 * wave(t, 6.4, 1.15) * DEG }, lockR: { rot: 0.9 * wave(t, 6.4, 1.35) * DEG }, head: { rot: (1.0 * wave(t, 6.4, 0.7) + 1.3 * q.look) * DEG },
      drapeL: { rot: 0.7 * wave(t, 5.6, 1.5) * DEG }, drapeR: { rot: 0.7 * wave(t, 5.6, 1.9) * DEG },
      armL: { rot: (0.7 * wave(t, 5.3) + 2.6 * q.raise) * DEG }, armR: { rot: (-0.7 * wave(t, 4.7, 0.3) - 2.6 * q.lift) * DEG }, body: { dy: -2.8 * br } }; } } };

  function sdPoly(poly, x, y) { // how far inside the outline a point is (negative outside)
    var n = poly.length / 2, d = 1e9, inside = false, i, j;
    for (i = 0, j = n - 1; i < n; j = i++) { var xi = poly[2 * i], yi = poly[2 * i + 1], xj = poly[2 * j], yj = poly[2 * j + 1], ex = xj - xi, ey = yj - yi, wx = x - xi, wy = y - yi, tt = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1), dx = wx - ex * tt, dy = wy - ey * tt; d = Math.min(d, dx * dx + dy * dy); if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; }
    return (inside ? 1 : -1) * Math.sqrt(d);
  }
  function setOf(who) {
    var S = SETS[who]; if (S) return S; var G = RIG[who]; S = SETS[who] = { G: G, ready: false, key: null, things: {} };
    var x0 = Math.floor((G.cx - G.r) / CELL) * CELL, y0 = Math.floor((G.cy - G.r) / CELL) * CELL, cols = Math.ceil((G.cx + G.r - x0) / CELL) + 1, rows = Math.ceil((G.cy + G.r - y0) / CELL) + 1, n = cols * rows, i, j, p;
    S.x0 = x0; S.y0 = y0; S.cols = cols; S.rows = rows; S.vx = new Float32Array(n); S.vy = new Float32Array(n); S.out = new Float32Array(n * 2); S.W = G.parts.map(function () { return new Float32Array(n); });
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) { var k = j * cols + i, x = x0 + i * CELL, y = y0 + j * CELL; S.vx[k] = x; S.vy[k] = y; for (p = 0; p < G.parts.length; p++) S.W[p][k] = smooth(-G.parts[p].f, G.parts[p].f, sdPoly(G.parts[p].poly, x, y)); }
    S.cache = cv(CS, CS); S.img = new Image(); S.img.onload = function () { S.ready = true; var t = cv(8, 8), q = t.getContext('2d'); q.drawImage(S.img, 0, 0, 8, 8); try { var d = q.getImageData(0, 0, 8, 8).data; S.edge = [d[0], d[1], d[2]]; } catch (e) { S.edge = [14, 16, 40]; } }; S.img.src = G.src; S.edge = [14, 16, 40];
    return S;
  }
  function turn(S, pose, x, y, wOf) { // where a point of the picture is carried to: wOf(p) gives how much patch p has of it
    var parts = S.G.parts, p, w, ps;
    for (p = 0; p < parts.length; p++) { w = wOf(p); if (w <= 0.001) continue; ps = pose[parts[p].n]; if (!ps) continue; if (ps.rot) { var c = Math.cos(ps.rot), s = Math.sin(ps.rot), dx = x - parts[p].px, dy = y - parts[p].py, nx = parts[p].px + dx * c - dy * s, ny = parts[p].py + dx * s + dy * c; x += w * (nx - x); y += w * (ny - y); } if (ps.dy) y += w * ps.dy; }
    return [x, y];
  }
  function point(S, pose, x, y) { var G = S.G, r = turn(S, pose, x, y, function (p) { return smooth(-G.parts[p].f, G.parts[p].f, sdPoly(G.parts[p].poly, x, y)); }); return [(r[0] - G.cx) / G.r * 500, (r[1] - G.cy) / G.r * 500]; } // a place in the picture, on the stage, as she is posed
  function lay(S, pose) { // the picture laid down over the net as it now stands
    var G = S.G, g = S.cache.getContext('2d'), sc = CS / (2 * G.r), ox = G.cx - G.r, oy = G.cy - G.r, cols = S.cols, rows = S.rows, i, j, k, r;
    for (k = 0; k < cols * rows; k++) { r = turn(S, pose, S.vx[k], S.vy[k], function (p) { return S.W[p][k]; }); S.out[2 * k] = (r[0] - ox) * sc; S.out[2 * k + 1] = (r[1] - oy) * sc; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = css(mix(S.edge, [0, 0, 0], 0.25)); g.fillRect(0, 0, CS, CS); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    for (j = 0; j < rows - 1; j++) for (i = 0; i < cols - 1; i++) {
      k = j * cols + i; var sx = S.vx[k], sy = S.vy[k], ddx = sx + CELL / 2 - G.cx, ddy = sy + CELL / 2 - G.cy; if (ddx * ddx + ddy * ddy > (G.r + CELL * 1.5) * (G.r + CELL * 1.5)) continue;
      var u0 = Math.max(0, sx), v0 = Math.max(0, sy), u1 = Math.min(G.w, sx + CELL + 1.2), v1 = Math.min(G.h, sy + CELL + 1.2); if (u1 <= u0 || v1 <= v0) continue;
      var X0 = S.out[2 * k], Y0 = S.out[2 * k + 1], X1 = S.out[2 * k + 2], Y1 = S.out[2 * k + 3], X2 = S.out[2 * (k + cols)], Y2 = S.out[2 * (k + cols) + 1];
      g.setTransform((X1 - X0) / CELL, (Y1 - Y0) / CELL, (X2 - X0) / CELL, (Y2 - Y0) / CELL, X0, Y0); g.drawImage(S.img, u0, v0, u1 - u0, v1 - v0, u0 - sx, v0 - sy, u1 - u0, v1 - v0);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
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
  function thingOf(h, rgb) { var px = 176, c = cv(px, px), g = c.getContext('2d'), acc = mix(rgb || [226, 132, 148], [40, 10, 24], 0.3); g.translate(px / 2, px / 2 + 4); g.scale(1.16, 1.16); THING[h](g, { metal: '#DDAE52', light: '#F2EAD6', halo: css(acc), glass: '#2E6F78', ground: '#1A0F1C' }); return K.wired(K.inlaid(c, px, 0.42), px); }

  function prepare(who) { if (!RIG[who]) return false; setOf(who); return true; } // her picture is sent for ahead of the moment she is wanted
  function draw(ctx, who, cx, cy, R, t, o) { // o: { rgb, house, ang, since, gone: { house, since }, still, al }
    o = o || {}; if (!RIG[who]) return false; var S = setOf(who), G = S.G; if (!S.ready) return false;
    var k = R / 500, tq = o.still ? 0 : Math.floor(t * 12) / 12, since = o.still ? 9 : (o.since === undefined ? -1 : o.since), on = o.house && since >= 0 ? easeOut(since / 0.6) : 0, i;
    var inHand = o.house === G.holds, inGlass = o.house === 1, q = { look: on * (inGlass ? -1 : inHand ? 1 : o.ang !== undefined ? clamp(Math.cos(o.ang) * 2, -1, 1) * 0.8 : 0), lift: inHand ? on : 0, raise: inGlass ? on : 0 };
    var pose = G.pose(tq, q), key = [tq, q.look.toFixed(3), q.lift.toFixed(3), q.raise.toFixed(3)].join('|'); if (S.key !== key) { lay(S, pose); S.key = key; }
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.globalAlpha *= o.al === undefined ? 1 : o.al; ctx.beginPath(); ctx.arc(0, 0, 500, 0, TAU); ctx.clip();
    ctx.drawImage(S.cache, -500, -500, 1000, 1000);
    function U(x, y) { return [(x - G.cx) / G.r * 500, (y - G.cy) / G.r * 500]; }
    for (i = 0; i < G.sky.length; i++) { var s = U(G.sky[i][0], G.sky[i][1]), tw = 0.5 + 0.5 * wave(tq, 2.4 + (i % 4) * 0.7, i * 0.83); ctx.globalCompositeOperation = 'lighter'; star8(ctx, s[0], s[1], G.sky[i][2] * (0.55 + 0.75 * tw), 0.15 + 0.55 * tw); ctx.globalCompositeOperation = 'source-over'; }
    var gl = point(S, pose, 138, 372), gt = Math.max(0, wave(tq, 5.2, 0.6)); ctx.globalCompositeOperation = 'lighter'; if (gt > 0.05 || inGlass) star8(ctx, gl[0], gl[1], 16 * gt + 26 * q.raise, 0.8 * Math.max(gt, q.raise)); // a light in her glass
    if (inHand && on > 0.01) { var mk = point(S, pose, 930, 372); for (i = 0; i < 4; i++) { var a = i * 1.7 + 0.4, t2 = Math.max(0, wave(tq, 1.5 + i * 0.4, i * 0.5)); star8(ctx, mk[0] + Math.cos(a) * 120, mk[1] + Math.sin(a) * 62, (6 + 12 * t2) * on, (0.3 + 0.6 * t2) * on); } }
    ctx.globalCompositeOperation = 'source-over';
    var vg = ctx.createRadialGradient(0, 0, 400, 0, 0, 500); vg.addColorStop(0, 'rgba(4,2,8,0)'); vg.addColorStop(1, 'rgba(4,2,8,0.5)'); ctx.fillStyle = vg; ctx.fillRect(-500, -500, 1000, 1000); // seated in the wheel
    if (o.house && o.ang !== undefined && on > 0.01) { // a line of beads from her halo to the place of the house being read, a star there, and what the house holds
      var h = U(G.halo[0], G.halo[1]), hr = G.halo[2] / G.r * 500, ex = Math.cos(o.ang) * 474, ey = Math.sin(o.ang) * 474, da = Math.atan2(ey - h[1], ex - h[0]), sx = h[0] + Math.cos(da) * hr, sy = h[1] + Math.sin(da) * hr, len = Math.hypot(ex - sx, ey - sy), nb = Math.max(2, Math.floor(len / 17));
      if ((sx * sx + sy * sy) < 474 * 474) for (i = 0; i <= nb; i++) if (i / nb <= on) { ctx.fillStyle = 'rgba(255,236,186,' + (0.5 + 0.4 * Math.max(0, wave(tq, 1.4, i * 0.12))) + ')'; ctx.beginPath(); ctx.arc(sx + (ex - sx) * i / nb, sy + (ey - sy) * i / nb, 2.2, 0, TAU); ctx.fill(); }
      if (THING[o.house] && !inHand) { var c2 = since, peak = Math.max(0, 1 - Math.abs(c2 - 0.2) / 0.09), set = easeOut((c2 - 0.2) / 0.55), tx = Math.cos(o.ang) * 372, ty = Math.sin(o.ang) * 372; if (c2 >= 0.2) { var th = S.things[o.house] || (S.things[o.house] = thingOf(o.house, o.rgb)), ks = 0.62 * (1.16 - 0.16 * set); ctx.drawImage(th, tx - 92 * ks, ty - 96 * ks, 184 * ks, 184 * ks); } if (peak > 0.01) { ctx.globalCompositeOperation = 'lighter'; star8(ctx, tx, ty, 110, peak, '#FFF6DE'); ctx.globalCompositeOperation = 'source-over'; } }
      star8(ctx, ex, ey, 30 * on * (0.86 + 0.14 * wave(tq, 1.9)), 1);
    }
    K.wire(ctx, K.circle(0, 0, 497), 2.2, 0.9, true);
    ctx.restore(); return true;
  }
  root.TSPuppet = { has: function (who) { return !!RIG[who]; }, draw: draw, prepare: prepare, RIG: RIG };
})(window);
