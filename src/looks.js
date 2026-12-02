/* Today's Sign: what a mood does to the card.
   The painting itself is the card of a good day. Other moods keep its wheel and its ground and lay a different
   composition round them, made of the painting's own materials:
     pearl: long calm ribbons of the pearl mosaic across head and foot, a scroll and a roundel in each corner.
     torn:  sheets of crumpled leaf and dark paper torn across on the slant, one over another.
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

  var BARE = {};
  P.bare = function (gr, mood) { var id = gr + '|' + (mood || ''); if (BARE[id]) return BARE[id]; if (Object.keys(BARE).length > 2) BARE = {}; return (BARE[id] = ground(P.plate(gr, mood))); };
  P.looks = { pearl: pearl, torn: torn };
  P.DISC = DISC;
})(typeof window !== 'undefined' ? window : this);
