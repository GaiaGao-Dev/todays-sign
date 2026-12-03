/* Today's Sign: what a mood does to the card.
   The painting itself is the card of a good day. Other moods keep its wheel and its ground and lay a different
   composition round them, made of the painting's own materials:
     pearl: long calm ribbons of the pearl mosaic across head and foot, a scroll and a roundel in each corner.
     torn:  sheets of crumpled leaf and dark paper torn across on the slant, one over another.
     fete:  fireworks in fine gold wire, confetti of gold and pearl, streamers, the painted Sun with its rays.
     dusk:  the Sun half gone behind low hills, long flat clouds, a thin Moon; most of the card left dark.
     blaze: tongues of gold leaf standing out from the wheel all round and leaning one way, sparks, fire along the foot.
   Each is made once for a ground colour and kept. */
(function (root) {
  'use strict';
  var P = root.TSPaint, K = root.TSCard, PI = Math.PI, TAU = PI * 2, W = P.W, H = P.H, U = W / 100;
  var DISC = { x: 0.4905 * W, y: 0.6878 * W, r: 0.4356 * W }; // the wheel with its outer rim, as it sits in the painting
  function canvasOf(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ---------- the bare ground, and the wheel set back on it ---------- */
  function ground(src) { // the open marble inside the wheel, mirrored outward until it covers the card
    var n = Math.round(0.45 * W), sx = Math.round(DISC.x - n / 2 + 0.004 * W), sy = Math.round(DISC.y - n / 2 - 0.01 * W), c = canvasOf(W, H), g = c.getContext('2d'), i, j;
    function lay(ox, oy) { for (i = -1; i * n < W + n; i++) for (j = -1; j * n < H + n; j++) { var fx = (i & 1) !== 0, fy = (j & 1) !== 0; g.save(); g.translate(ox + i * n + (fx ? n : 0), oy + j * n + (fy ? n : 0)); g.scale(fx ? -1 : 1, fy ? -1 : 1); g.drawImage(src, sx, sy, n, n, 0, 0, n + 0.5, n + 0.5); g.restore(); } }
    lay(0.11 * W, 0.2 * W); g.globalAlpha = 0.5; lay(0.33 * W, 0.47 * W); g.globalAlpha = 1; // a second laying, shifted, so the mirror lines do not show
    return c;
  }
  function wheel(g, src) { // the wheel cut out whole, with the shadow it throws
    g.save(); g.shadowColor = 'rgba(0,0,0,0.62)'; g.shadowBlur = 2.6 * U; g.shadowOffsetY = 0.8 * U; g.fillStyle = '#000'; g.beginPath(); g.arc(DISC.x, DISC.y, DISC.r - 1, 0, TAU); g.fill(); g.restore();
    g.save(); g.beginPath(); g.arc(DISC.x, DISC.y, DISC.r, 0, TAU); g.clip(); g.drawImage(src, 0, 0); g.restore();
    K.wire(g, K.circle(DISC.x, DISC.y, DISC.r - 0.4), 1.6, 0.9, true);
  }
  function chains(g, xs, y0, R) { // fine bead chains hanging in open ground, each ending in a drop
    xs.forEach(function (x) { var len = (8 + 26 * R()) * U, p = new Path2D(), y; p.moveTo(x, y0); p.lineTo(x, y0 + len); K.wire(g, p, 0.7, 0.75); for (y = y0 + (1 + 3 * R()) * U; y < y0 + len - U; y += (1.6 + 2.6 * R()) * U) K.bead(g, x, y, (0.14 + 0.16 * R()) * U, 0.95);
      var d = new Path2D(), yy = y0 + len, s = (0.5 + 0.4 * R()) * U; d.moveTo(x, yy); d.lineTo(x + s * 0.6, yy + s * 1.1); d.lineTo(x, yy + s * 2.2); d.lineTo(x - s * 0.6, yy + s * 1.1); d.closePath(); g.fillStyle = K.goldFill(g, x - s, yy, x + s, yy + 2 * s); g.fill(d); });
  }

  /* ---------- pearl: for a calm day ---------- */
  var PTILE = null;
  function pearlTile() { // the pearl mosaic made paler and crisper: mother-of-pearl, each piece with its edge
    if (PTILE) return PTILE; var src = P.pearl(), c = canvasOf(src.width, src.height), g = c.getContext('2d');
    g.drawImage(src, 0, 0); g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(214,224,226,0.42)'; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.85; g.drawImage(P.tessera(), 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; PTILE = c; return c;
  }
  function ribbon(g, f, thick, x0, x1) { // a band of pearl mosaic along a curve, wired in gold on both edges
    var top = new Path2D(), bot = new Path2D(), band = new Path2D(), x, pts = [], first = true;
    for (x = x0; x <= x1 + 1; x += 8) pts.push(x, f(x));
    for (x = 0; x < pts.length; x += 2) { if (first) { top.moveTo(pts[x], pts[x + 1] - thick / 2); band.moveTo(pts[x], pts[x + 1] - thick / 2); first = false; } else { top.lineTo(pts[x], pts[x + 1] - thick / 2); band.lineTo(pts[x], pts[x + 1] - thick / 2); } }
    for (x = pts.length - 2; x >= 0; x -= 2) band.lineTo(pts[x], pts[x + 1] + thick / 2); band.closePath();
    first = true; for (x = 0; x < pts.length; x += 2) { if (first) { bot.moveTo(pts[x], pts[x + 1] + thick / 2); first = false; } else bot.lineTo(pts[x], pts[x + 1] + thick / 2); }
    g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 1.8 * U; g.shadowOffsetY = 0.8 * U; g.fillStyle = '#E4DCC4'; g.fill(band); g.restore();
    g.save(); g.clip(band); g.fillStyle = g.createPattern(pearlTile(), 'repeat'); g.fillRect(0, 0, W, H);
    g.lineWidth = thick * 0.42; g.strokeStyle = 'rgba(255,253,244,0.22)'; g.stroke(top); g.strokeStyle = 'rgba(46,28,8,0.34)'; g.stroke(bot); g.restore();
    K.wire(g, top, 1.8, 1); K.wire(g, bot, 1.8, 1);
    return pts;
  }
  function hair(g, f, x0, x1, off, a) { var p = new Path2D(), x, first = true; for (x = x0; x <= x1 + 1; x += 8) { if (first) { p.moveTo(x, f(x) + off); first = false; } else p.lineTo(x, f(x) + off); } K.wire(g, p, 0.8, a === undefined ? 0.8 : a); }
  function spiralTo(p, x, y, r, a0, dir, turns) { var k, n = Math.round(20 * turns); for (k = 0; k <= n; k++) { var t = k / n, a = a0 + dir * t * turns * TAU, q = r * (1 - 0.9 * t); p.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); } }
  function bud(g, x, y, a, s) { // a small gold bud on a stem
    g.save(); g.translate(x, y); g.rotate(a); var p = new Path2D(); p.moveTo(0, 0); p.bezierCurveTo(s * 0.35, -s * 0.42, s * 0.8, -s * 0.3, s, 0); p.bezierCurveTo(s * 0.8, s * 0.3, s * 0.35, s * 0.42, 0, 0); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 3; g.shadowOffsetY = 1.5; g.fillStyle = K.goldFill(g, 0, -s * 0.4, s, s * 0.4); g.fill(p); g.shadowColor = 'transparent'; g.lineWidth = 0.5; g.strokeStyle = 'rgba(60,34,8,0.7)'; g.stroke(p); g.restore();
  }
  function arm(g, x0, y0, c1x, c1y, c2x, c2y, x1, y1, dir, r) { // a scroll: a long curve that ends in a curl, with a finer line beside it and buds along it
    var p = new Path2D(), a0 = Math.atan2(y1 - c2y, x1 - c2x), cx = x1 - dir * r * Math.sin(a0), cy = y1 + dir * r * Math.cos(a0), i;
    p.moveTo(x0, y0); p.bezierCurveTo(c1x, c1y, c2x, c2y, x1, y1); spiralTo(p, cx, cy, r, a0 - dir * PI / 2, dir, 1.55); K.wire(g, p, 1.5, 1);
    var q = new Path2D(); q.moveTo(x0, y0); q.bezierCurveTo(c1x + (c1y - y0) * 0.12, c1y - (c1x - x0) * 0.12, c2x + (y1 - c2y) * 0.2, c2y - (x1 - c2x) * 0.2, x1 + (y1 - c2y) * 0.25, y1 - (x1 - c2x) * 0.25); K.wire(g, q, 0.7, 0.7);
    for (i = 1; i <= 3; i++) { var t = i * 0.24, m = 1 - t, bx = m * m * m * x0 + 3 * m * m * t * c1x + 3 * m * t * t * c2x + t * t * t * x1, by = m * m * m * y0 + 3 * m * m * t * c1y + 3 * m * t * t * c2y + t * t * t * y1, tx = 3 * m * m * (c1x - x0) + 6 * m * t * (c2x - c1x) + 3 * t * t * (x1 - c2x), ty = 3 * m * m * (c1y - y0) + 6 * m * t * (c2y - c1y) + 3 * t * t * (y1 - c2y); bud(g, bx, by, Math.atan2(ty, tx) - dir * 0.75, (1.9 - i * 0.3) * U); }
  }
  function roundel(g, x, y, r) { // a small dial of the painting's own kind
    var i; K.disc(g, x, y, r, K.ENAMEL.none, {}); K.wire(g, K.circle(x, y, r * 0.52), 0.8, 0.9, true);
    for (i = 0; i < 16; i++) K.bead(g, x + r * 0.64 * Math.cos(i * TAU / 16), y + r * 0.64 * Math.sin(i * TAU / 16), r * 0.035, 0.95);
    g.fillStyle = K.goldFill(g, x - r * 0.4, y - r * 0.4, x + r * 0.4, y + r * 0.4); g.fill(K.star4(x, y, r * 0.44, 0.2)); g.save(); g.translate(x, y); g.rotate(PI / 4); g.fill(K.star4(0, 0, r * 0.24, 0.26)); g.restore(); K.bead(g, x, y, r * 0.06, 1);
    K.wire(g, K.circle(x, y, r * 1.2), 0.7, 0.7); K.wire(g, K.circle(x, y, r * 1.34), 0.5, 0.5, true);
  }
  function cornerPiece(g, x, y, sx, sy) { // a roundel in the corner, and a scroll running from it along each edge
    var X = function (u) { return x + sx * u * U; }, Y = function (v) { return y + sy * v * U; }, d = sx * sy;
    arm(g, X(12.6), Y(8.8), X(18), Y(11.5), X(22), Y(4.6), X(27.5), Y(7.2), d, 1.9 * U);
    arm(g, X(8.8), Y(12.6), X(11.5), Y(18), X(4.6), Y(22), X(7.2), Y(27.5), -d, 1.9 * U);
    arm(g, X(11.6), Y(11.6), X(15.5), Y(15.5), X(18.4), Y(12.8), X(17.4), Y(17.4), d, 1.3 * U);
    roundel(g, X(7.6), Y(7.6), 5 * U);
    K.bead(g, X(21.8), Y(13.4), 0.34 * U, 1); K.bead(g, X(13.4), Y(21.8), 0.34 * U, 1); K.bead(g, X(31.2), Y(5.2), 0.26 * U, 1); K.bead(g, X(5.2), Y(31.2), 0.26 * U, 1);
  }
  function pearl(src) {
    var c = canvasOf(W, H), g = c.getContext('2d'), cw = Math.cos, x0 = -2 * U, x1 = W + 2 * U;
    g.drawImage(ground(src), 0, 0);
    // head: two ribbons that dip toward the middle; foot: two that rise to it
    var t1 = function (x) { return 13.6 * U - 4.2 * U * cw((x / W - 0.5) * TAU); }, t2 = function (x) { return 22.6 * U - 5 * U * cw((x / W - 0.5) * TAU) + 1.2 * U * cw((x / W - 0.5) * 2 * TAU); };
    var b1 = function (x) { return 130.2 * U + 1.6 * U * cw((x / W - 0.5) * TAU) + 0.6 * U * cw((x / W - 0.5) * 3 * TAU); }, b2 = function (x) { return 143.4 * U + 3.2 * U * cw((x / W - 0.5) * TAU); };
    hair(g, t2, x0, x1, 4.4 * U, 0.6); hair(g, t2, x0, x1, 5.4 * U, 0.4); ribbon(g, t2, 3.2 * U, x0, x1); ribbon(g, t1, 6 * U, x0, x1); hair(g, t1, x0, x1, -4.2 * U, 0.6);
    hair(g, b1, x0, x1, -3.1 * U, 0.6); hair(g, b1, x0, x1, -4 * U, 0.4); ribbon(g, b1, 2.7 * U, x0, x1); ribbon(g, b2, 6.2 * U, x0, x1); hair(g, b2, x0, x1, 4.3 * U, 0.6);
    wheel(g, src);
    [3.6 * U, 5.9 * U, W - 3.6 * U, W - 5.9 * U].forEach(function (x, i) { var p = new Path2D(), y; p.moveTo(x, 36 * U); p.lineTo(x, 118 * U); K.wire(g, p, 0.8, 0.8); for (y = (i % 2 ? 46 : 40) * U; y < 116 * U; y += 13 * U) K.bead(g, x, y, (i % 2 ? 0.34 : 0.46) * U, 1); });
    [[0, 0, 1, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1, -1]].forEach(function (q) { cornerPiece(g, q[0], q[1], q[2], q[3]); });
    return c;
  }

  /* ---------- torn: for a day that is going badly ---------- */
  function noise1(n, seed, scale) { // a wandering line: n values of smooth noise, a few octaves
    var R = rng(seed), out = new Float32Array(n), o, amp = 1, i;
    for (o = 0; o < 5; o++) { var step = scale / Math.pow(2.3, o), m = Math.ceil(n / step) + 3, v = new Float32Array(m); for (i = 0; i < m; i++) v[i] = R() - 0.5; for (i = 0; i < n; i++) { var f = i / step, k = Math.floor(f), u = f - k; u = u * u * (3 - 2 * u); out[i] += (v[k] + (v[k + 1] - v[k]) * u) * amp; } amp *= 0.5; }
    return out;
  }
  // Light and shade on a sheet that has been crumpled and smoothed out again: many straight folds, each one a crease
  // with a lit side and a dark side, bent a little by a slow drift so that no crease is ruled.
  function foil(w, h, seed) { // worked at half size: w and h are half the card's
    var R = rng(seed), F = [], i, x, y, gw = Math.ceil(w / 8) + 2, gh = Math.ceil(h / 8) + 2, wx = new Float32Array(gw * gh), wy = new Float32Array(gw * gh), sh = new Float32Array(w * h), light = -PI * 0.75;
    for (i = 0; i < wx.length; i++) { wx[i] = R() - 0.5; wy[i] = R() - 0.5; }
    for (i = 0; i < 22; i++) { var cls = i < 7 ? 0 : i < 15 ? 1 : 2, lam = cls === 0 ? 110 + 190 * R() : cls === 1 ? 30 + 46 * R() : 8 + 12 * R(), th = R() * PI; F.push(Math.cos(th) / lam, Math.sin(th) / lam, R(), (cls === 0 ? 1 : cls === 1 ? 0.62 : 0.3) * Math.cos(th - light)); }
    for (y = 0; y < h; y++) { var fy = y / 8, ky = Math.floor(fy), uy = fy - ky; for (x = 0; x < w; x++) {
      var fx = x / 8, kx = Math.floor(fx), ux = fx - kx, o = ky * gw + kx, ax = wx[o] + (wx[o + 1] - wx[o]) * ux, bx = wx[o + gw] + (wx[o + gw + 1] - wx[o + gw]) * ux, ay = wy[o] + (wy[o + 1] - wy[o]) * ux, by = wy[o + gw] + (wy[o + gw + 1] - wy[o + gw]) * ux;
      var X = 2 * x + (ax + (bx - ax) * uy) * 26, Y = 2 * y + (ay + (by - ay) * uy) * 26, s = 0;
      for (i = 0; i < F.length; i += 4) { var u = X * F[i] + Y * F[i + 1] + F[i + 2]; u -= Math.floor(u); s += u < 0.5 ? F[i + 3] : -F[i + 3]; }
      sh[y * w + x] = s;
    } }
    return sh;
  }
  var LEAF = [[40, 20, 6], [150, 92, 30], [222, 164, 72], [255, 226, 150]], COPPER = [[30, 12, 6], [118, 56, 24], [198, 122, 62], [250, 208, 150]];
  function ramp(C, s, out) { var f = clamp(s, 0, 0.9999) * 3, k = Math.floor(f), u = f - k, a = C[k], b = C[k + 1]; out[0] = a[0] + (b[0] - a[0]) * u; out[1] = a[1] + (b[1] - a[1]) * u; out[2] = a[2] + (b[2] - a[2]) * u; }
  function torn(src) {
    var c = canvasOf(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(ground(src), 0, 0);
    var im = g.getImageData(0, 0, W, H), d = im.data, hw = W >> 1, hh = H >> 1, sh = foil(hw, hh, 9), nx = 0.9, ny = 0.436, NT = 1720, KN = 8, thr = [], k, x, y, i, mean = [0, 0, 0], col = [0, 0, 0];
    for (i = 0; i < d.length; i += 4 * 97) { mean[0] += d[i]; mean[1] += d[i + 1]; mean[2] += d[i + 2]; } var cnt = Math.ceil(d.length / (4 * 97)); mean = [mean[0] / cnt, mean[1] / cnt, mean[2] / cnt];
    var PAPER = [[mean[0] * 0.3, mean[1] * 0.3, mean[2] * 0.3], [mean[0] * 0.9 + 6, mean[1] * 0.9 + 4, mean[2] * 0.9 + 4], [mean[0] * 1.7 + 22, mean[1] * 1.7 + 18, mean[2] * 1.7 + 18], [mean[0] * 2.4 + 70, mean[1] * 2.4 + 62, mean[2] * 2.4 + 60]];
    var MAT = [PAPER, COPPER, LEAF, PAPER, COPPER, LEAF, PAPER, LEAF], base = [455, 545, 640, 745, 838, 940, 1046, 1168];
    for (k = 0; k < KN; k++) { var a = noise1(NT, 31 + k * 13, 520), b = noise1(NT, 77 + k * 5, 40); thr.push(new Float32Array(NT)); for (i = 0; i < NT; i++) thr[k][i] = (base[k] + a[i] * 120 + b[i] * 24 + 40 * Math.sin(i / NT * PI * 2.2 + k)) * W / 880; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var dd = x * nx + y * ny, ti = Math.round((-x * ny + y * nx) * 880 / W + 400), top = -1, e, e2, s, o = (y * W + x) * 4;
      for (k = KN - 1; k >= 0; k--) if (dd > thr[k][ti]) { top = k; break; }
      e2 = top < KN - 1 ? thr[top + 1][ti] - dd : 99; // how near the sheet above is
      if (top < 0) { var ao0 = 1 - 0.6 * (1 - smooth(0, 44, e2)); d[o] *= ao0; d[o + 1] *= ao0; d[o + 2] *= ao0; continue; }
      e = dd - thr[top][ti];
      s = sh[(((y + top * 157) >> 1) % hh) * hw + ((x + top * 131) >> 1) % hw];
      var M = MAT[top], paper = M === PAPER; s = paper ? 0.34 + s * 0.07 : clamp(0.47 + s * 0.2, 0, 1);
      ramp(M, s, col);
      if (paper) { col[0] = col[0] * 0.6 + d[o] * 0.5; col[1] = col[1] * 0.6 + d[o + 1] * 0.5; col[2] = col[2] * 0.6 + d[o + 2] * 0.5; } // the dark sheets keep the marble's veins
      var rim = 1 - smooth(0.6, 3, e), lift = 1 - smooth(2, 12, e), ao = 1 - 0.66 * (1 - smooth(0, 38, e2));
      col[0] = (col[0] * (1 + 0.25 * lift) + (paper ? 150 : 255 - col[0]) * rim * (paper ? 0.45 : 0.8)) * ao; col[1] = (col[1] * (1 + 0.25 * lift) + (paper ? 122 : 242 - col[1]) * rim * (paper ? 0.45 : 0.8)) * ao; col[2] = (col[2] * (1 + 0.25 * lift) + (paper ? 100 : 206 - col[2]) * rim * (paper ? 0.45 : 0.8)) * ao;
      d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2];
    }
    g.putImageData(im, 0, 0);
    // what is left of the painting: its two great roundels, the wheel, and a few chains in the open ground
    [[0.866, 0.103, 0.118], [0.878, 1.378, 0.1165]].forEach(function (m) { var mx = m[0] * W, my = m[1] * W, r = m[2] * W; g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 2 * U; g.shadowOffsetY = 0.6 * U; g.beginPath(); g.arc(mx, my, r, 0, TAU); g.fill(); g.restore(); g.save(); g.beginPath(); g.arc(mx, my, r, 0, TAU); g.clip(); g.drawImage(src, 0, 0); g.restore(); K.wire(g, K.circle(mx, my, r - 0.5), 1.4, 0.9, true); });
    wheel(g, src);
    var R = rng(21); chains(g, [5.5, 9.2, 12.4, 17.5, 21.8, 27, 33.5].map(function (v) { return v * U; }), -1 * U, R); chains(g, [4.2, 8, 13.6].map(function (v) { return v * U; }), 96 * U, R);
    return c;
  }

  /* ---------- three more materials, cut from the painting or beaten out here ---------- */
  var GTILE = null;
  function goldTile() { // the gold pebble mosaic at the foot of the painting, mirrored so that it repeats without a seam
    if (GTILE) return GTILE; var src = P.plate('none'), sx = Math.round(0.3455 * W), sy = Math.round(1.441 * W), tw = Math.round(0.0818 * W), th = Math.round(0.0545 * W), c = canvasOf(tw * 2, th * 2), g = c.getContext('2d');
    for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) { g.save(); g.translate(a ? 2 * tw : 0, b ? 2 * th : 0); g.scale(a ? -1 : 1, b ? -1 : 1); g.drawImage(src, sx, sy, tw, th, 0, 0, tw, th); g.restore(); }
    GTILE = c; return c;
  }
  function leafSheet(C, seed) { // a whole sheet of crumpled leaf in one metal, the size of the card
    var hw = W >> 1, hh = H >> 1, sh = foil(hw, hh, seed), small = canvasOf(hw, hh), sg = small.getContext('2d'), im = sg.createImageData(hw, hh), d = im.data, col = [0, 0, 0], i, o;
    for (i = 0, o = 0; i < sh.length; i++, o += 4) { ramp(C, clamp(0.5 + sh[i] * 0.2, 0, 1), col); d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; }
    sg.putImageData(im, 0, 0); var c = canvasOf(W, H), g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, W, H); return c;
  }
  function pt(x0, y0, cx, cy, x1, y1, t) { var m = 1 - t; return [m * m * x0 + 2 * m * t * cx + t * t * x1, m * m * y0 + 2 * m * t * cy + t * t * y1]; } // a point on a curve of one bend
  function sunSet(g, src, x, y, r, rays, R) { // the Sun she painted, set where it is wanted, with wires going out from it
    var i; for (i = 0; i < rays; i++) { var a = i * TAU / rays + (R() - 0.5) * 0.05, long = i % 2 === 0, r0 = r * 1.14, r1 = r * (long ? 1.62 + 0.5 * R() : 1.34 + 0.16 * R()), p = new Path2D(); p.moveTo(x + r0 * Math.cos(a), y + r0 * Math.sin(a)); p.lineTo(x + r1 * Math.cos(a), y + r1 * Math.sin(a)); K.wire(g, p, long ? 1.1 : 0.7, long ? 0.9 : 0.65); if (long) K.bead(g, x + (r1 + 0.7 * U) * Math.cos(a), y + (r1 + 0.7 * U) * Math.sin(a), 0.28 * U, 0.95); }
    g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 2 * U; g.shadowOffsetY = 0.6 * U; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore();
    g.drawImage(P.sunDisc(), x - r, y - r, 2 * r, 2 * r); K.wire(g, K.circle(x, y, r - 0.5), 1.4, 0.9, true); K.wire(g, K.circle(x, y, r * 1.07), 0.7, 0.7);
  }

  /* ---------- fete: for a day worth marking ---------- */
  function pearlBead(g, x, y, r) { // a bead of pearl, not of gold
    g.fillStyle = 'rgba(12,7,3,0.5)'; g.beginPath(); g.arc(x + 0.5, y + 0.8, r + 0.3, 0, TAU); g.fill();
    var rg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r); rg.addColorStop(0, '#FFFFFF'); rg.addColorStop(0.5, '#EFE8D6'); rg.addColorStop(1, '#9C927C'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  function firework(g, x, y, r, n, R, droop) { // a burst of fine gold wires from one point, long and short by turns, each ending in a bead, a star or a pearl
    var i, k, gl = g.createRadialGradient(x, y, 0, x, y, r * 1.2); gl.addColorStop(0, 'rgba(255,226,150,0.40)'); gl.addColorStop(0.45, 'rgba(255,200,120,0.14)'); gl.addColorStop(1, 'rgba(255,200,120,0)');
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 1.2, 0, TAU); g.fill(); g.restore();
    for (i = 0; i < n; i++) { // a first, shorter burst behind: hair-lines
      var a0 = (i + 0.5) * TAU / n, l0 = r * (0.3 + 0.12 * R()), q0 = new Path2D(); q0.moveTo(x + r * 0.2 * Math.cos(a0), y + r * 0.2 * Math.sin(a0)); q0.lineTo(x + l0 * Math.cos(a0), y + l0 * Math.sin(a0)); K.wire(g, q0, 0.6, 0.55, true);
    }
    for (i = 0; i < n; i++) {
      var a = i * TAU / n + (R() - 0.5) * 0.5 * TAU / n, long = i % 2 === 0, len = r * (long ? 0.8 + 0.2 * R() : 0.46 + 0.2 * R()), r0 = r * (long ? 0.13 : 0.22), dx = Math.cos(a), dy = Math.sin(a), sag = droop * len * len / r * (0.4 + 0.6 * Math.abs(dx));
      var x0 = x + r0 * dx, y0 = y + r0 * dy, mx = x + len * 0.6 * dx, my = y + len * 0.6 * dy, x1 = x + len * dx, y1 = y + len * dy + sag, p = new Path2D(); p.moveTo(x0, y0); p.quadraticCurveTo(mx, my, x1, y1);
      K.wire(g, p, long ? 1.6 : 1, long ? 1 : 0.8);
      if (long) {
        for (k = 1; k <= 2; k++) { var q = pt(x0, y0, mx, my, x1, y1, 0.42 + 0.2 * k); K.bead(g, q[0], q[1], (0.16 + 0.08 * k) * U, 0.95); }
        if (i % 4 === 0) { g.save(); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 3; g.shadowOffsetY = 1.2; g.fillStyle = K.goldFill(g, x1 - 1.9 * U, y1 - 1.9 * U, x1 + 1.9 * U, y1 + 1.9 * U); g.fill(K.star4(x1, y1, (1.6 + 0.6 * R()) * U, 0.2)); g.restore(); } else pearlBead(g, x1, y1, 0.5 * U);
      } else K.bead(g, x1, y1, 0.3 * U, 0.95);
    }
    K.wire(g, K.circle(x, y, r * 0.2), 0.8, 0.8, true);
    for (i = 0; i < 8; i++) bud(g, x + r * 0.035 * Math.cos(i * TAU / 8), y + r * 0.035 * Math.sin(i * TAU / 8), i * TAU / 8, r * 0.12); // the heart of it: a small flower of gold
    pearlBead(g, x, y, Math.max(0.55 * U, r * 0.05));
    for (i = 0; i < n; i += 2) { var b = (i + 1) * TAU / n, rr = r * (1.02 + 0.1 * R()); K.bead(g, x + rr * Math.cos(b), y + rr * Math.sin(b) + droop * r * 0.6, 0.18 * U, 0.85); } // the last sparks, beyond the wires
  }
  function swag(g, x0, x1, y, dip, R) { // a string of beads hung between two points, sagging, with a drop wherever a larger bead sits
    var p = new Path2D(), n = 34, i; p.moveTo(x0, y); p.quadraticCurveTo((x0 + x1) / 2, y + 2 * dip, x1, y); K.wire(g, p, 0.7, 0.75);
    for (i = 1; i < n; i++) { var q = pt(x0, y, (x0 + x1) / 2, y + 2 * dip, x1, y, i / n), big = i % 6 === 3; if (big) { var d = new Path2D(); d.moveTo(q[0], q[1]); d.lineTo(q[0], q[1] + 2.6 * U); K.wire(g, d, 0.6, 0.7); pearlBead(g, q[0], q[1] + 3.1 * U, 0.42 * U); } K.bead(g, q[0], q[1], (big ? 0.34 : 0.18) * U, 0.95); }
  }
  function streamer(g, x, y, len, amp, turns, R) { // a paper streamer coming down in a slow spiral: one gold wire and a finer one beside it, a curl at the end
    var p = new Path2D(), q = new Path2D(), n = 60, i, ph = R() * TAU, ex = 0, ey = 0;
    for (i = 0; i <= n; i++) { var t = i / n, a = amp * (0.35 + 0.65 * t), xx = x + a * Math.sin(t * turns * TAU + ph) + t * amp * 0.6, yy = y + t * len; if (i) { p.lineTo(xx, yy); q.lineTo(xx + 0.5 * U, yy + 0.25 * U); } else { p.moveTo(xx, yy); q.moveTo(xx + 0.5 * U, yy + 0.25 * U); } ex = xx; ey = yy; }
    spiralTo(p, ex + 0.9 * U, ey + 0.2 * U, 1.1 * U, PI, 1, 1.3); K.wire(g, q, 0.6, 0.55); K.wire(g, p, 1.2, 0.95);
  }
  function confetti(g, n, R) { // small pieces of gold mosaic and of pearl, turning as they come down: more of them high up
    var pearlP = g.createPattern(pearlTile(), 'repeat'), goldP = g.createPattern(goldTile(), 'repeat'), i;
    for (i = 0; i < n; i++) {
      var x = R() * W, y = Math.pow(R(), 1.3) * H, s = (0.5 + 1.15 * R() * R()) * U * 1.25, kind = Math.floor(R() * 4), gold = R() < 0.64, rot = R() * TAU, sq = 0.4 + 0.6 * R(); if (Math.hypot(x - DISC.x, y - DISC.y) < DISC.r + U) continue;
      g.save(); g.translate(x, y); g.rotate(rot); g.scale(1, sq); var p = new Path2D();
      if (kind === 0) p.rect(-s, -s, 2 * s, 2 * s); else if (kind === 1) { p.moveTo(0, -1.3 * s); p.lineTo(0.9 * s, 0); p.lineTo(0, 1.3 * s); p.lineTo(-0.9 * s, 0); p.closePath(); } else if (kind === 2) p.arc(0, 0, s, 0, TAU); else p.rect(-1.9 * s, -0.42 * s, 3.8 * s, 0.84 * s);
      g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 3.5; g.shadowOffsetX = 0.9; g.shadowOffsetY = 1.9; g.fillStyle = gold ? '#D9A446' : '#E6DEC8'; g.fill(p); g.restore();
      g.save(); g.clip(p); g.globalAlpha = gold ? 1 : 0.8; g.translate(-x * 0.37, -y * 0.37); g.fillStyle = gold ? goldP : pearlP; g.fillRect(-4 * s + x * 0.37, -4 * s + y * 0.37, 8 * s, 8 * s); g.restore(); // each piece takes its own bit of the mosaic
      var lg = g.createLinearGradient(-s, -s, s, s); lg.addColorStop(0, 'rgba(255,250,230,0.5)'); lg.addColorStop(0.5, 'rgba(255,250,230,0)'); lg.addColorStop(1, 'rgba(40,20,4,0.35)'); g.fillStyle = lg; g.fill(p); // and catches the light on one corner
      g.lineWidth = 0.7; g.strokeStyle = 'rgba(60,34,8,0.8)'; g.stroke(p); g.restore();
    }
    for (i = 0; i < 70; i++) { var sx = R() * W, sy = Math.pow(R(), 1.2) * H; if (Math.hypot(sx - DISC.x, sy - DISC.y) < DISC.r + U) continue; if (i % 3) K.bead(g, sx, sy, (0.12 + 0.14 * R()) * U, 0.9); else pearlBead(g, sx, sy, (0.16 + 0.12 * R()) * U); } // and sequins among them
  }
  function fete(src) {
    var c = canvasOf(W, H), g = c.getContext('2d'), R = rng(88);
    g.drawImage(ground(src), 0, 0);
    var air = g.createRadialGradient(0.5 * W, 0.06 * W, 0, 0.5 * W, 0.06 * W, 1.0 * W); air.addColorStop(0, 'rgba(255,214,140,0.16)'); air.addColorStop(1, 'rgba(255,214,140,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = air; g.fillRect(0, 0, W, H); g.restore(); // the air is lit from above
    swag(g, -2 * U, 51 * U, 1.5 * U, 5.5 * U, R); swag(g, 51 * U, 102 * U, 1.5 * U, 5.5 * U, R); swag(g, 18 * U, 84 * U, 0.5 * U, 3 * U, R); // strings of beads across the head of the card
    firework(g, 17.5 * U, 18 * U, 17 * U, 32, R, 0.1); firework(g, 83.5 * U, 14.5 * U, 14 * U, 28, R, 0.1); firework(g, 51 * U, 12.5 * U, 8.6 * U, 20, R, 0.06);
    firework(g, 10.5 * U, 131 * U, 12.5 * U, 24, R, 0.1); firework(g, 93 * U, 104 * U, 8.5 * U, 18, R, 0.08); firework(g, 4.5 * U, 62 * U, 7 * U, 16, R, 0.08);
    [[33, -1, 21, 2.4, 1.6], [67, -1, 18, 2.2, 1.5], [3.6, 84, 26, 1.7, 2], [96, 30, 30, 1.6, 2.2], [26, 113, 20, 2, 1.4], [72, 113, 16, 2, 1.3]].forEach(function (m) { streamer(g, m[0] * U, m[1] * U, m[2] * U, m[3] * U, m[4], R); });
    sunSet(g, src, 0.878 * W, 1.378 * W, 0.1165 * W, 28, R);
    confetti(g, 250, R);
    wheel(g, src);
    return c;
  }

  /* ---------- dusk: for a day one is tired on ---------- */
  function range(g, f, fill, veil, x0, x1) { // a long low range of hills: everything under the line f, in one material, with a wire along its crest
    var p = new Path2D(), top = new Path2D(), x; p.moveTo(x0, H + 4); for (x = x0; x <= x1 + 1; x += 8) { p.lineTo(x, f(x)); if (x === x0) top.moveTo(x, f(x)); else top.lineTo(x, f(x)); } p.lineTo(x1, H + 4); p.closePath();
    g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 2 * U; g.shadowOffsetY = -0.6 * U; g.fillStyle = '#1a120c'; g.fill(p); g.restore();
    g.save(); g.clip(p); g.fillStyle = fill; g.fillRect(0, 0, W, H); if (veil) { g.fillStyle = veil; g.fillRect(0, 0, W, H); }
    g.lineWidth = 1.8 * U; g.strokeStyle = 'rgba(255,200,130,0.22)'; g.stroke(top); g.restore(); // the crest catches what light is left
    K.wire(g, top, 1.6, 0.95);
  }
  function lens(g, x, y, w, h, fill) { // a long flat cloud: a lens of pearl with a wire round it and a hair-line under it
    var p = new Path2D(); p.moveTo(x - w / 2, y); p.bezierCurveTo(x - w * 0.22, y - h, x + w * 0.22, y - h, x + w / 2, y); p.bezierCurveTo(x + w * 0.2, y + h * 0.5, x - w * 0.2, y + h * 0.5, x - w / 2, y); p.closePath();
    g.save(); g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 1.6 * U; g.shadowOffsetY = 0.7 * U; g.fillStyle = '#CFC6AE'; g.fill(p); g.restore();
    g.save(); g.clip(p); g.fillStyle = fill; g.fillRect(x - w / 2, y - h, w, 2 * h); g.fillStyle = 'rgba(16,14,20,0.34)'; g.fillRect(x - w / 2, y - h, w, 2 * h); g.restore(); K.wire(g, p, 1.1, 0.9);
    var q = new Path2D(); q.moveTo(x - w * 0.36, y + h * 0.9); q.lineTo(x + w * 0.44, y + h * 0.9); K.wire(g, q, 0.6, 0.5);
  }
  function dusk(src) {
    var c = canvasOf(W, H), g = c.getContext('2d'), R = rng(52), cw = Math.cos, sx = 17.5 * U, sy = 131 * U, sr = 0.1165 * W, i;
    g.drawImage(ground(src), 0, 0);
    var sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, 'rgba(3,5,12,0.62)'); sky.addColorStop(0.55, 'rgba(3,5,12,0.34)'); sky.addColorStop(0.86, 'rgba(3,5,12,0.08)'); sky.addColorStop(1, 'rgba(3,5,12,0)'); g.fillStyle = sky; g.fillRect(0, 0, W, H); // the light is going: dark above
    var warm = g.createRadialGradient(sx, sy, 0, sx, sy, 0.95 * W); warm.addColorStop(0, 'rgba(255,170,90,0.36)'); warm.addColorStop(0.3, 'rgba(255,150,80,0.14)'); warm.addColorStop(1, 'rgba(255,150,80,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = warm; g.fillRect(0, 0, W, H); g.restore(); // and a last warmth low on the left
    for (i = 0; i < 11; i++) { var a = -PI + 0.16 + i * (PI - 0.3) / 10 + (R() - 0.5) * 0.04, r0 = sr * 1.2, r1 = sr * (2.4 + 5.2 * R()), p = new Path2D(); p.moveTo(sx + r0 * cw(a), sy + r0 * Math.sin(a)); p.lineTo(sx + r1 * cw(a), sy + r1 * Math.sin(a)); K.wire(g, p, i % 2 ? 0.6 : 0.9, i % 2 ? 0.34 : 0.5, true); } // its last rays, long and faint
    g.drawImage(P.sunDisc(), sx - sr, sy - sr, 2 * sr, 2 * sr); g.fillStyle = 'rgba(120,40,10,0.22)'; g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill(); K.wire(g, K.circle(sx, sy, sr - 0.5), 1.4, 0.9, true); // the Sun, reddened, about to be half gone
    var prl = g.createPattern(pearlTile(), 'repeat'), bare = g.createPattern(ground(src), 'repeat');
    try { prl.setTransform(new DOMMatrix().rotate(24).scale(1.2)); } catch (e) { /* an older browser lays the mosaic square: no harm */ } // turned, so that where the tile repeats does not show as a row of arches
    var f1 = function (x) { return 131.4 * U - 2.3 * U * cw((x / W - 0.3) * TAU) - 0.8 * U * cw((x / W) * 3 * TAU + 1); }, f2 = function (x) { return 137.6 * U + 1.9 * U * cw((x / W - 0.62) * TAU) + 0.5 * U * cw((x / W) * 4 * TAU); }, f3 = function (x) { return 144.2 * U - 1.5 * U * cw((x / W - 0.45) * 1.5 * TAU); };
    range(g, f1, bare, 'rgba(3,4,8,0.5)', -8, W + 8); hair(g, f1, -8, W + 8, -1.3 * U, 0.4);
    range(g, f2, g.createPattern(leafSheet(LEAF, 23), 'no-repeat'), 'rgba(30,10,6,0.3)', -8, W + 8); // the nearer hills still hold the light: a sheet of leaf, going dark
    range(g, f3, prl, 'rgba(18,14,20,0.4)', -8, W + 8); hair(g, f3, -8, W + 8, 1.6 * U, 0.5);
    lens(g, 30 * U, 9.4 * U, 46 * U, 2.6 * U, prl); lens(g, 66 * U, 15.2 * U, 38 * U, 2.1 * U, prl); lens(g, 20 * U, 20.4 * U, 26 * U, 1.6 * U, prl);
    var mx = 82.5 * U, my = 9.2 * U, mr = 4.3 * U, moon = new Path2D(); moon.arc(mx, my, mr, PI * 0.25, PI * 1.75); moon.arc(mx + mr * 0.46, my, mr * 0.84, PI * 1.6, PI * 0.4, true); moon.closePath(); // a thin Moon already up
    g.save(); g.shadowColor = 'rgba(220,230,255,0.5)'; g.shadowBlur = 2.4 * U; g.fillStyle = '#EDE8D6'; g.fill(moon); g.restore(); g.save(); g.clip(moon); g.globalAlpha = 0.55; g.fillStyle = prl; g.fillRect(mx - mr, my - mr, 2 * mr, 2 * mr); g.restore(); K.wire(g, moon, 0.9, 0.9);
    [[73, 5.4, 0.7], [91.5, 15.6, 0.9], [88, 4.2, 0.5], [76.5, 19.5, 0.55], [95, 8.6, 0.45], [58, 4.4, 0.5], [8, 6.5, 0.6], [46, 22, 0.4]].forEach(function (m) { g.fillStyle = 'rgba(255,246,220,0.9)'; g.fill(K.star4(m[0] * U, m[1] * U, m[2] * U * 1.5, 0.2)); }); // the first stars
    chains(g, [14, 24.5, 38, 57.5, 72, 83].map(function (v) { return v * U; }), 10.5 * U, R); // a few chains hang from the clouds, long and still
    wheel(g, src);
    return c;
  }

  /* ---------- blaze: for a day one cannot sit still on ---------- */
  function tongue(g, x, y, ang, len, half, lean, fill, tipDark, core) { // one tongue of flame: rooted at (x, y), standing out along ang, bending to one side as it goes, its tip flicking back
    var p = new Path2D(), L = len, b = half, s = lean;
    p.moveTo(0, -b); p.bezierCurveTo(0.28 * L, -1.35 * b, 0.6 * L, -0.75 * b + 0.5 * s * L, 0.8 * L, -0.12 * b + 0.95 * s * L); p.bezierCurveTo(0.9 * L, 0.02 * b + 1.15 * s * L, 0.97 * L, 1.1 * s * L, L, 0.84 * s * L);
    p.bezierCurveTo(0.93 * L, 0.9 * s * L + 0.25 * b, 0.86 * L, 0.75 * s * L + 0.5 * b, 0.74 * L, 0.6 * b + 0.62 * s * L); p.bezierCurveTo(0.55 * L, b + 0.3 * s * L, 0.3 * L, 1.35 * b, 0, b); p.closePath();
    g.save(); g.translate(x, y); g.rotate(ang);
    g.save(); g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 1.5 * U; g.shadowOffsetY = 0.5 * U; g.fillStyle = '#4a200c'; g.fill(p); g.restore();
    if (core) { g.fillStyle = core; g.fill(p); }
    else { g.save(); g.clip(p); g.rotate(-ang); g.translate(-x, -y); g.fillStyle = fill; g.fillRect(0, 0, W, H); g.restore(); } // the leaf lies as the card lies, whichever way the tongue points
    var lg = g.createLinearGradient(0, 0, L, s * L); lg.addColorStop(0, 'rgba(255,244,210,' + (core ? 0 : 0.36) + ')'); lg.addColorStop(0.4, 'rgba(255,220,150,0)'); lg.addColorStop(0.72, 'rgba(110,22,6,' + 0.34 * tipDark + ')'); lg.addColorStop(1, 'rgba(70,10,4,' + 0.7 * tipDark + ')'); g.fillStyle = lg; g.fill(p); // bright at the root, burnt at the tip
    K.wire(g, p, core ? 0.7 : 1.15, core ? 0.7 : 0.95, !!core);
    g.restore();
  }
  function flame(g, x, y, ang, len, half, lean, cls, leaf, copper) { // a whole flame: copper without, gold within, and in the largest a pale heart
    tongue(g, x, y, ang, len, half, lean, cls === 2 ? copper : leaf, cls === 2 ? 1 : 0.75);
    if (cls >= 1) tongue(g, x, y, ang, len * 0.64, half * 0.6, lean * 1.05, cls === 2 ? leaf : copper, 0.3);
    if (cls === 2) { var cg = g.createLinearGradient(0, 0, len * 0.36, 0); cg.addColorStop(0, '#FFF6D6'); cg.addColorStop(1, '#F3CF7E'); g.save(); g.globalAlpha = 0.92; tongue(g, x, y, ang, len * 0.36, half * 0.3, lean * 1.1, null, 0.15, cg); g.restore(); }
  }
  function blaze(src) {
    var c = canvasOf(W, H), g = c.getContext('2d'), R = rng(63), i, list = [], gap = 0.98, span = TAU - 2 * gap, n = 31;
    g.drawImage(ground(src), 0, 0);
    var heat = g.createRadialGradient(DISC.x, DISC.y - DISC.r * 0.3, DISC.r * 0.7, DISC.x, DISC.y - DISC.r * 0.3, DISC.r * 2.1); heat.addColorStop(0, 'rgba(255,120,40,0.36)'); heat.addColorStop(0.5, 'rgba(255,90,30,0.13)'); heat.addColorStop(1, 'rgba(255,90,30,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = heat; g.fillRect(0, 0, W, H); g.restore(); // the air glows above the wheel
    var leaf = g.createPattern(leafSheet(LEAF, 5), 'no-repeat'), copper = g.createPattern(leafSheet(COPPER, 12), 'no-repeat');
    // A nimbus of flame: tongues rooted all round the wheel but for its foot, every one of them rising. Those at the sides
    // sweep up along it; those at the head stand straight and lean by turns.
    for (i = 0; i < n; i++) {
      var a = PI / 2 + gap + (i + 0.5) / n * span + (R() - 0.5) * 0.05, rx = Math.cos(a), ry = Math.sin(a), dx = rx, dy = ry - 0.95, dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
      var cls = i % 4 === 1 ? 2 : i % 2 === 0 ? 1 : 0, up = Math.max(0, -ry), want = (cls === 2 ? 15 + 12 * up + 5 * R() : cls === 1 ? 9.5 + 6 * up + 3 * R() : 5.5 + 3 * R()) * U;
      var x = DISC.x + DISC.r * 0.965 * rx, y = DISC.y + DISC.r * 0.965 * ry, ang = Math.atan2(dy, dx), vy = dx, bend = -vy; // bend: which way is up, seen from the tongue
      var lean = 0.26 * bend + (i % 2 ? 0.13 : -0.13) * (0.4 + 0.6 * up) + (R() - 0.5) * 0.06;
      list.push([x, y, ang, want, (cls === 2 ? 3.6 : cls === 1 ? 2.7 : 2) * U, lean, cls]);
    }
    list.sort(function (p1, p2) { return p2[3] - p1[3]; }).forEach(function (t) { flame(g, t[0], t[1], t[2], t[3], t[4], t[5], t[6], leaf, copper); });
    // and fire coming up in the two lower corners, leaning in: the middle of the foot is left clear for what hangs there
    list = []; [[3, 1], [9.5, 2], [16, 1], [22, 0], [-3, 2], [97, 1], [90.5, 2], [84, 1], [78, 0], [103, 2]].forEach(function (m, j) { var left = m[0] < 50, cls = m[1], len = (cls === 2 ? 26 + 6 * R() : cls === 1 ? 17 + 5 * R() : 10 + 3 * R()) * U; list.push([m[0] * U, H + 3 * U, -PI / 2 + (left ? 0.1 : -0.1) + (R() - 0.5) * 0.12, len, (cls === 2 ? 4.2 : cls === 1 ? 3.2 : 2.3) * U, (left ? 1 : -1) * (j % 2 ? 0.2 : -0.08) + (left ? 0.08 : -0.08), cls]); });
    list.sort(function (p1, p2) { return p2[3] - p1[3]; }).forEach(function (t) { flame(g, t[0], t[1], t[2], t[3], t[4], t[5], t[6], leaf, copper); });
    for (i = 0; i < 90; i++) { var px = R() * W, py = Math.pow(R(), 1.6) * H * 0.9, dd = Math.hypot(px - DISC.x, py - DISC.y); if (dd < DISC.r * 1.06) continue; if (i % 6 === 0) { g.fillStyle = K.goldFill(g, px - U, py - U, px + U, py + U); g.fill(K.star4(px, py, (0.7 + 0.9 * R()) * U, 0.2)); } else K.bead(g, px, py, (0.1 + 0.2 * R()) * U, 0.9); } // sparks going up, thickest overhead
    wheel(g, src);
    return c;
  }

  var BARE = {};
  P.bare = function (gr, mood) { var id = gr + '|' + (mood || ''); if (BARE[id]) return BARE[id]; if (Object.keys(BARE).length > 2) BARE = {}; return (BARE[id] = ground(P.plate(gr, mood))); };
  P.looks = { pearl: pearl, torn: torn, fete: fete, dusk: dusk, blaze: blaze };
  P.DISC = DISC;
})(typeof window !== 'undefined' ? window : this);
