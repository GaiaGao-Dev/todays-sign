/* Today's Sign: clothes, drawn as the painting would lay them.
   A piece of clothing is a few panels (a back, two sleeves, two fronts, a collar), each an outline with its folds. A panel is not filled with a colour
   and shaded over: it is given a height (it swells a little away from its edge, its folds stand up from it, a rib or a knit is a height of its own), and
   one light from the upper left falls on that height, as on her own pictures. The colour runs from a deep through a middle to a light, like enamel. The
   ornament (spirals, eyes, scales, small upright rectangles, triangles, tesserae) is laid into the cloth and follows its folds; what is gold is beaten
   out as gold and takes the light as metal does. Round everything goes one fine gold wire.
   Everything is drawn in the garment's own measure, about 420 high for a long coat, and set on the sheet by laid(). Nothing is random at run time. */
(function (root) {
  'use strict';
  var PI = Math.PI, TAU = PI * 2;
  function canvasOf(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function ctxOf(c) { return c.getContext('2d', { willReadFrequently: true }); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function hex(c) { return typeof c === 'string' ? [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)] : c; }
  function css(c, a) { c = hex(c); return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }

  /* ---------- cloths: deep, middle, light ---------- */
  var DYE = {
    wood: ['#0C3527', '#33845F', '#C4EFCF'], fire: ['#520C10', '#C23527', '#FFB396'], earth: ['#5A3710', '#C6923C', '#FFE7B4'], metal: ['#8E8778', '#E9E5D8', '#FFFFFB'], water: ['#0B1A44', '#2F559C', '#B4CFFB'],
    cream: ['#94836A', '#EADFC8', '#FFFDF4'], ivory: ['#A19A88', '#F1ECDF', '#FFFFFB'], silver: ['#565B66', '#AEB3BD', '#F6F8FC'], camel: ['#5E3A18', '#B98549', '#F6D9A6'], cocoa: ['#1F120B', '#553521', '#B98C66'], sand: ['#7E6846', '#D3BE93', '#FFF5DA'],
    ink: ['#0A0B12', '#2A2D3A', '#8E95AC'], navy: ['#0A1230', '#263764', '#8FA6DA'], coal: ['#121113', '#38353A', '#9D98A0'], moss: ['#1A2A17', '#4F6B40', '#BFD6A6'], pine: ['#0A2620', '#1F5648', '#94CDB8'], wine: ['#2A070F', '#6E1D2B', '#D98A8C'], brick: ['#4A160D', '#9A4530', '#F0B295'],
    gold: ['#6B4210', '#C58F36', '#FFF0C0'], pearl: ['#8D8676', '#EFEADB', '#FFFFFF'], lilac: ['#2E2744', '#75689A', '#D9CFF0'], rose: ['#6B2434', '#D9798B', '#FFDCDC'], azure: ['#0B4450', '#3FB2C4', '#D2F8FA'], sea: ['#07293C', '#28708F', '#A6DCEA'], royal: ['#0A1A4E', '#2C4CA6', '#AFC4FF'], garnet: ['#2C060F', '#8A2130', '#F0A09A'], scarlet: ['#560A0A', '#C32626', '#FFAC95'], denim: ['#101E3A', '#3D5E8E', '#B9D0EC']
  };
  var GOLD = ['#5B3509', '#C8923A', '#FFF2C6'];

  /* ---------- the grain: fine cracks and beaten spots, the same on every piece, repeated without a seam ---------- */
  var GN = 256, GRAIN = null;
  function grain() {
    if (GRAIN) return GRAIN; var h = new Float32Array(GN * GN), r = rng(77), i, j, k, x, y;
    function lattice(n, amp) { var v = new Float32Array(n * n), s = GN / n; for (i = 0; i < n * n; i++) v[i] = r(); for (y = 0; y < GN; y++) for (x = 0; x < GN; x++) { var fx = x / s, fy = y / s, ix = fx | 0, iy = fy | 0, ux = fx - ix, uy = fy - iy; ux = ux * ux * (3 - 2 * ux); uy = uy * uy * (3 - 2 * uy); var a = v[iy * n + ix], b = v[iy * n + (ix + 1) % n], c = v[((iy + 1) % n) * n + ix], d = v[((iy + 1) % n) * n + (ix + 1) % n]; h[y * GN + x] += amp * (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy); } }
    lattice(16, 1.2); lattice(40, 0.9); lattice(84, 0.7);
    var m = 21, px = new Float32Array(m * m), py = new Float32Array(m * m), cs = GN / m; for (i = 0; i < m * m; i++) { px[i] = r(); py[i] = r(); } // cracks: where two cells meet
    for (y = 0; y < GN; y++) for (x = 0; x < GN; x++) { var cx = x / cs, cy = y / cs, cxi = cx | 0, cyi = cy | 0, d1 = 9, d2 = 9; for (j = -1; j < 2; j++) for (i = -1; i < 2; i++) { k = ((cyi + j + m) % m) * m + (cxi + i + m) % m; var dx = cxi + i + px[k] - cx, dy = cyi + j + py[k] - cy, q = dx * dx + dy * dy; if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; } var e = Math.sqrt(d2) - Math.sqrt(d1); h[y * GN + x] -= 1.1 * Math.exp(-e * e * 90); }
    var gx = new Float32Array(GN * GN), gy = new Float32Array(GN * GN); for (y = 0; y < GN; y++) for (x = 0; x < GN; x++) { k = y * GN + x; gx[k] = h[y * GN + (x + 1) % GN] - h[y * GN + (x + GN - 1) % GN]; gy[k] = h[((y + 1) % GN) * GN + x] - h[((y + GN - 1) % GN) * GN + x]; }
    return (GRAIN = { h: h, gx: gx, gy: gy });
  }

  /* ---------- numbers ---------- */
  function blur(a, w, h, r) { // three passes of a box, there and across: near enough to a bell
    var b = new Float32Array(a.length), p, x, y, s, n = 2 * r + 1, k; if (r < 1) return a;
    for (p = 0; p < 3; p++) {
      for (y = 0; y < h; y++) { s = 0; k = y * w; for (x = -r; x <= r; x++) s += x >= 0 && x < w ? a[k + x] : 0; for (x = 0; x < w; x++) { b[k + x] = s / n; s += (x + r + 1 < w ? a[k + x + r + 1] : 0) - (x - r >= 0 ? a[k + x - r] : 0); } }
      for (x = 0; x < w; x++) { s = 0; for (y = -r; y <= r; y++) s += y >= 0 && y < h ? b[y * w + x] : 0; for (y = 0; y < h; y++) { a[y * w + x] = s / n; s += (y + r + 1 < h ? b[(y + r + 1) * w + x] : 0) - (y - r >= 0 ? b[(y - r) * w + x] : 0); } }
    }
    return a;
  }
  function bent(a, n) { // a run of points through the ones given, n to a stretch
    var m = a.length / 2, out = [], i, j; if (m < 3) n = Math.max(n, 5);
    for (i = 0; i < m - 1; i++) { var p0 = Math.max(0, i - 1), p3 = Math.min(m - 1, i + 2); for (j = 0; j < n; j++) { var t = j / n, t2 = t * t, t3 = t2 * t; [0, 1].forEach(function (c) { var A = a[2 * p0 + c], B = a[2 * i + c], C = a[2 * i + 2 + c], D = a[2 * p3 + c]; out.push(0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t2 + (3 * B - A - 3 * C + D) * t3)); }); } }
    out.push(a[2 * m - 2], a[2 * m - 1]); return out;
  }

  /* ---------- the sheet everything is laid on ---------- */
  function Sheet(px) { var c = canvasOf(px, px), g = ctxOf(c); g.lineJoin = 'round'; g.lineCap = 'round'; return { c: c, g: g, n: px, k: px / 600 }; }
  function place(S, x, y, rot, sc) { return new DOMMatrix().translate(S.n / 2, S.n / 2).scale(S.k).translate(x, y).rotate(rot || 0).scale(sc || 1); }
  function box(S, d, M, pad) { // where an outline falls on the sheet; its numbers are all absolute, so its points hold it
    var v = d.match(/-?\d+(?:\.\d+)?/g).map(Number), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i;
    for (i = 0; i + 1 < v.length; i += 2) { var x = M.a * v[i] + M.c * v[i + 1] + M.e, y = M.b * v[i] + M.d * v[i + 1] + M.f; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    x0 = Math.max(0, Math.floor(x0 - pad)); y0 = Math.max(0, Math.floor(y0 - pad)); x1 = Math.min(S.n, Math.ceil(x1 + pad)); y1 = Math.min(S.n, Math.ceil(y1 + pad)); return { x: x0, y: y0, w: Math.max(2, x1 - x0), h: Math.max(2, y1 - y0) };
  }
  var LX = -0.52, LY = -0.66, LZ = 0.54; (function () { var q = Math.hypot(LX, LY, LZ); LX /= q; LY /= q; LZ /= q; })();
  var HX = LX, HY = LY, HZ = LZ + 1; (function () { var q = Math.hypot(HX, HY, HZ); HX /= q; HY /= q; HZ /= q; })();

  /* One panel. o: { d: its outline; dye: three colours; folds: [[half width, height (below 0: a valley), x, y, x, y, ...]]; puff: [how far in it rises, how high];
     tex(x, y): a height of its own, in the garment's measure; ink(g), gilt(g): ornament in colour, and in gold; gloss; grain; edge: the wire's width; hold: kept inside another outline } */
  function panel(S, M, o) {
    var P = o.path || (o.path = new Path2D(o.d)), sc = Math.hypot(M.a, M.b), B = box(S, o.d, M, 3), w = B.w, h = B.h, i, x, y, k;
    var mc = canvasOf(w, h), mg = ctxOf(mc); mg.setTransform(M.a, M.b, M.c, M.d, M.e - B.x, M.f - B.y);
    if (o.hold) mg.clip(o.hold); mg.fillStyle = '#fff'; mg.fill(P); mg.setTransform(1, 0, 0, 1, 0, 0);
    var md = mg.getImageData(0, 0, w, h).data;
    function layer(fn) { if (!fn) return null; var c = canvasOf(w, h), g = ctxOf(c); g.lineJoin = 'round'; g.lineCap = 'round'; g.setTransform(M.a, M.b, M.c, M.d, M.e - B.x, M.f - B.y); g.save(); fn(g); g.restore(); return g.getImageData(0, 0, w, h).data; }
    var ink = layer(o.ink), au = layer(o.gilt), G = grain();
    // the height, at half the size: the swell of the panel, then its folds
    var hw = (w >> 1) + 2, hh = (h >> 1) + 2, H = new Float32Array(hw * hh), puff = o.puff || [9, 7];
    for (y = 0; y < hh; y++) for (x = 0; x < hw; x++) { var X = Math.min(w - 1, x * 2), Y = Math.min(h - 1, y * 2), X2 = Math.min(w - 1, X + 1), Y2 = Math.min(h - 1, Y + 1); H[y * hw + x] = (md[(Y * w + X) * 4 + 3] + md[(Y * w + X2) * 4 + 3] + md[(Y2 * w + X) * 4 + 3] + md[(Y2 * w + X2) * 4 + 3]) / 1020; }
    blur(H, hw, hh, Math.max(1, Math.round(puff[0] * sc / 2 / 1.7)));
    for (i = 0; i < H.length; i++) { var t = clamp((H[i] - 0.5) * 2, 0, 1); H[i] = puff[1] * sc * Math.sqrt(1 - (1 - t) * (1 - t)); }
    (o.folds || []).forEach(function (f) {
      var pts = bent(f.slice(2), 7), n = pts.length / 2, q = [], fw = f[0] * sc / 2, dep = f[1] * sc, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, j;
      for (j = 0; j < n; j++) { var ax = (M.a * pts[2 * j] + M.c * pts[2 * j + 1] + M.e - B.x) / 2, ay = (M.b * pts[2 * j] + M.d * pts[2 * j + 1] + M.f - B.y) / 2; q.push(ax, ay); if (ax < x0) x0 = ax; if (ax > x1) x1 = ax; if (ay < y0) y0 = ay; if (ay > y1) y1 = ay; }
      var re = fw * 2.3; x0 = Math.max(0, Math.floor(x0 - re)); y0 = Math.max(0, Math.floor(y0 - re)); x1 = Math.min(hw - 1, Math.ceil(x1 + re)); y1 = Math.min(hh - 1, Math.ceil(y1 + re)); var r2 = re * re;
      for (var yy = y0; yy <= y1; yy++) for (var xx = x0; xx <= x1; xx++) {
        var best = r2, bu = 0; for (j = 0; j < n - 1; j++) { var qx = q[2 * j], qy = q[2 * j + 1], ex = q[2 * j + 2] - qx, ey = q[2 * j + 3] - qy, l2 = ex * ex + ey * ey || 1e-6, u = ((xx - qx) * ex + (yy - qy) * ey) / l2; u = u < 0 ? 0 : u > 1 ? 1 : u; var dx = xx - qx - u * ex, dy = yy - qy - u * ey, d2 = dx * dx + dy * dy; if (d2 < best) { best = d2; bu = (j + u) / (n - 1); } }
        if (best < r2) { var tp = Math.min(1, Math.min(bu, 1 - bu) * 3.4 + 0.12); H[yy * hw + xx] += dep * Math.exp(-best / (fw * fw) * 1.25) * tp; } // a fold dies away at both ends
      }
    });
    var hx = new Float32Array(hw * hh), hy = new Float32Array(hw * hh); for (y = 1; y < hh - 1; y++) for (x = 1; x < hw - 1; x++) { k = y * hw + x; hx[k] = (H[k + 1] - H[k - 1]) / 4; hy[k] = (H[k + hw] - H[k - hw]) / 4; }
    // the light
    var out = mg.createImageData(w, h), od = out.data, R = o.dye.map(hex), R0 = R[0], R1 = R[1], R2 = R[2], A = GOLD.map(hex), I = M.inverse(), tex = o.tex, gloss = o.gloss || 0, gr = (o.grain === undefined ? 0.2 : o.grain), gs = 1 / (S.k * 1.02), slide = 0.9, relief = o.relief || 1;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      k = y * w + x; var ma = md[k * 4 + 3]; if (!ma) continue;
      var fx = x / 2 - 0.25, fy = y / 2 - 0.25, ix = fx < 0 ? 0 : fx | 0, iy = fy < 0 ? 0 : fy | 0, vx = fx - ix, vy = fy - iy, k0 = iy * hw + ix, wa = (1 - vx) * (1 - vy), wb = vx * (1 - vy), wc = (1 - vx) * vy, wd = vx * vy;
      var sx = (hx[k0] * wa + hx[k0 + 1] * wb + hx[k0 + hw] * wc + hx[k0 + hw + 1] * wd) * relief, sy = (hy[k0] * wa + hy[k0 + 1] * wb + hy[k0 + hw] * wc + hy[k0 + hw + 1] * wd) * relief, bx = sx, by = sy;
      if (tex) { var X0 = x + B.x + 0.5, Y0 = y + B.y + 0.5, lx = I.a * X0 + I.c * Y0 + I.e, ly = I.b * X0 + I.d * Y0 + I.f, t0 = tex(lx, ly); sx += (tex(lx + I.a, ly + I.b) - t0) * sc; sy += (tex(lx + I.c, ly + I.d) - t0) * sc; }
      var gk = (((y + B.y) * gs) & 255) * GN + (((x + B.x) * gs) & 255), gx = G.gx[gk], gy = G.gy[gk]; sx += gx * gr; sy += gy * gr;
      var nl = 1 / Math.sqrt(sx * sx + sy * sy + 1), dif = (-sx * LX - sy * LY + LZ) * nl, tt = 0.47 + (dif - LZ) * 0.98, cr, cg, cb;
      var r0 = R0[0], g0 = R0[1], b0 = R0[2], r1 = R1[0], g1 = R1[1], b1 = R1[2], r2c = R2[0], g2 = R2[1], b2 = R2[2], px = clamp(Math.round(x + bx * slide * 3), 0, w - 1), py = clamp(Math.round(y + by * slide * 3), 0, h - 1), pk = (py * w + px) * 4;
      if (ink) { var ia = ink[pk + 3] / 255; if (ia > 0.01) { var ir = ink[pk], ig = ink[pk + 1], ib = ink[pk + 2]; r1 += (ir - r1) * ia; g1 += (ig - g1) * ia; b1 += (ib - b1) * ia; r0 += (ir * 0.34 - r0) * ia; g0 += (ig * 0.28 - g0) * ia; b0 += (ib * 0.3 - b0) * ia; r2c += (ir + (255 - ir) * 0.72 - r2c) * ia; g2 += (ig + (250 - ig) * 0.66 - g2) * ia; b2 += (ib + (236 - ib) * 0.6 - b2) * ia; } }
      tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
      if (tt < 0.5) { var q0 = tt * 2; q0 = q0 * (0.6 + 0.4 * q0); cr = r0 + (r1 - r0) * q0; cg = g0 + (g1 - g0) * q0; cb = b0 + (b1 - b0) * q0; } else { var q1 = (tt - 0.5) * 2; cr = r1 + (r2c - r1) * q1; cg = g1 + (g2 - g1) * q1; cb = b1 + (b2 - b1) * q1; }
      if (gloss) { var sp = (-sx * HX - sy * HY + HZ) * nl; sp = sp > 0 ? Math.pow(sp, 22) * gloss : 0; var rest = Math.pow(HZ, 22) * gloss; sp = Math.max(0, sp - rest); cr += (255 - cr) * sp; cg += (250 - cg) * sp; cb += (236 - cb) * sp; }
      if (au) { var ga = au[pk + 3] / 255; if (ga > 0.01) { // gold laid in: it stands a little above the cloth, so its own edges catch the light
        var L = px > 0 ? au[pk - 1] : 0, Rr = px < w - 1 ? au[pk + 7] : 0, U = py > 0 ? au[pk - w * 4 + 3] : 0, D = py < h - 1 ? au[pk + w * 4 + 3] : 0, ex2 = (Rr - L) / 255 * 0.62, ey2 = (D - U) / 255 * 0.62, qx = bx * 1.15 + gx * 0.42 + ex2, qy = by * 1.15 + gy * 0.42 + ey2, ql = 1 / Math.sqrt(qx * qx + qy * qy + 1), gd = 0.52 + ((-qx * LX - qy * LY + LZ) * ql - LZ) * 1.25, a0, a1, au1; gd = gd < 0 ? 0 : gd > 1 ? 1 : gd;
        if (gd < 0.5) { a0 = A[0]; a1 = A[1]; au1 = gd * 2; } else { a0 = A[1]; a1 = A[2]; au1 = (gd - 0.5) * 2; } cr += (a0[0] + (a1[0] - a0[0]) * au1 - cr) * ga; cg += (a0[1] + (a1[1] - a0[1]) * au1 - cg) * ga; cb += (a0[2] + (a1[2] - a0[2]) * au1 - cb) * ga; } }
      k *= 4; od[k] = cr; od[k + 1] = cg; od[k + 2] = cb; od[k + 3] = ma;
    }
    mg.putImageData(out, 0, 0);
    var g = S.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    if (o.shade !== 0) { g.globalCompositeOperation = 'source-atop'; var far = 4000, z = (o.shade || 1) * S.k; g.shadowColor = 'rgba(18,8,3,0.62)'; g.shadowBlur = 7 * z; g.shadowOffsetX = far + 2.4 * z; g.shadowOffsetY = 4 * z; g.drawImage(mc, B.x - far, B.y); g.shadowColor = 'transparent'; g.shadowOffsetX = g.shadowOffsetY = g.shadowBlur = 0; g.globalCompositeOperation = 'source-over'; } // what it throws on the pieces under it
    g.drawImage(mc, B.x, B.y); g.restore();
    if (o.edge !== 0) { if (o.hold) { g.save(); g.setTransform(M.a, M.b, M.c, M.d, M.e, M.f); g.clip(o.hold); g.setTransform(1, 0, 0, 1, 0, 0); } wire(S, M, P, o.edge || 1.5); if (o.hold) g.restore(); }
    return o;
  }
  /* A gold wire along a line: a dark line under it, the gold, and the light along its back. w is its width on the finished card, whatever the piece is scaled by. */
  function wire(S, M, P, w, a) {
    var g = S.g, s = Math.hypot(M.a, M.b), v = w * S.k / s; g.save(); g.setTransform(M.a, M.b, M.c, M.d, M.e, M.f); g.globalAlpha = a === undefined ? 1 : a;
    g.lineWidth = v + 1.1 * S.k / s; g.strokeStyle = 'rgba(30,14,4,0.72)'; g.stroke(P);
    var lg = g.createLinearGradient(-120, 0, 120, 420); lg.addColorStop(0, '#FFE9AE'); lg.addColorStop(0.35, '#E2B258'); lg.addColorStop(0.7, '#B77E2C'); lg.addColorStop(1, '#E9BE6C'); g.lineWidth = v; g.strokeStyle = lg; g.stroke(P);
    g.save(); g.setTransform(M.a, M.b, M.c, M.d, M.e - 0.3 * S.k, M.f - 0.35 * S.k); g.lineWidth = v * 0.36; g.strokeStyle = 'rgba(255,248,220,0.85)'; g.stroke(P); g.restore(); g.restore();
  }
  function line(S, M, d, w, a) { wire(S, M, typeof d === 'string' ? new Path2D(d) : d, w, a); }
  function seam(S, M, d, col, w, dash) { var g = S.g, s = Math.hypot(M.a, M.b); g.save(); g.setTransform(M.a, M.b, M.c, M.d, M.e, M.f); g.lineWidth = (w || 1) * S.k / s; if (dash) g.setLineDash(dash); g.strokeStyle = col; g.stroke(new Path2D(d)); g.restore(); }
  function stud(S, M, x, y, r, dark) { // a button or a stud: a small dome of gold in a ring
    var g = S.g; g.save(); g.setTransform(M.a, M.b, M.c, M.d, M.e, M.f); g.fillStyle = 'rgba(20,9,3,0.55)'; g.beginPath(); g.arc(x + r * 0.16, y + r * 0.26, r * 1.12, 0, TAU); g.fill();
    var rg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r); rg.addColorStop(0, '#FFF6D4'); rg.addColorStop(0.45, '#E3B35A'); rg.addColorStop(1, '#7A4A12'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.lineWidth = r * 0.13; g.strokeStyle = 'rgba(60,32,6,0.85)'; g.beginPath(); g.arc(x, y, r * 0.66, 0, TAU); g.stroke(); if (dark) { g.fillStyle = dark; g.beginPath(); g.arc(x, y, r * 0.42, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,252,236,0.9)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.34, r * 0.2, 0, TAU); g.fill(); g.restore();
  }

  /* ---------- ornament. Each draws on a layer in the garment's own measure ---------- */
  function spiral(g, x, y, r, turns, dir, a0) { var n = Math.ceil(turns * 15), i; g.beginPath(); for (i = 0; i <= n; i++) { var q = i / n, an = a0 + dir * q * turns * TAU, rr = r * (1 - q * 0.93); g[i ? 'lineTo' : 'moveTo'](x + rr * Math.cos(an), y + rr * Math.sin(an)); } g.stroke(); }
  function dot(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  // a run of tesserae along a line of points: a strip w wide, cut into pieces; kind says what stands in each piece. On the ink layer the colours, on the gilt layer the gold
  function strip(pts, w, step, fn) { // fn(i, frame): called with the origin in the middle of the piece, x across the strip, y along it
    var q = bent(pts, 12), n = q.length / 2, i, len = [0]; for (i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(q[2 * i] - q[2 * i - 2], q[2 * i + 1] - q[2 * i - 1]));
    var tot = len[n - 1], m = Math.max(1, Math.round(tot / step)), st = tot / m, j = 0, k; for (k = 0; k < m; k++) { var at = (k + 0.5) * st; while (j < n - 2 && len[j + 1] < at) j++; var u = (at - len[j]) / (len[j + 1] - len[j] || 1), x = q[2 * j] + (q[2 * j + 2] - q[2 * j]) * u, y = q[2 * j + 1] + (q[2 * j + 3] - q[2 * j + 1]) * u; fn(k, x, y, Math.atan2(q[2 * j + 3] - q[2 * j + 1], q[2 * j + 2] - q[2 * j]) - PI / 2, st); }
  }
  function side(pts, off) { // the same run of points, moved to one side
    var q = bent(pts, 8), n = q.length / 2, out = [], i; for (i = 0; i < n; i++) { var a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = q[2 * b] - q[2 * a], dy = q[2 * b + 1] - q[2 * a + 1], l = Math.hypot(dx, dy) || 1; out.push(q[2 * i] - dy / l * off, q[2 * i + 1] + dx / l * off); } return out;
  }
  function run(g, pts) { g.beginPath(); for (var i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]); }
  function almond(g, l, w) { g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w * 1.9, l, 0); g.quadraticCurveTo(0, w * 1.9, -l, 0); g.closePath(); }
  // the border of a coat or the end of a scarf: gold between two wires, and in it, turn about, an eye, a pair of rectangles, a spiral, a set of triangles
  function border(pts, w, seed, cols) {
    var r0 = seed || 1;
    return {
      ink: function (g) {
        g.lineCap = 'butt'; run(g, bent(pts, 10)); g.strokeStyle = css(cols[0]); g.lineWidth = w; g.stroke();
        strip(pts, w, w * 1.02, function (i, x, y, a, st) {
          var r = rng(r0 * 131 + i * 17); g.save(); g.translate(x, y); g.rotate(a); var m = (i + r0) % 4;
          if (m === 0) { g.fillStyle = css('#F6EEDB'); almond(g, w * 0.36, w * 0.15); g.fill(); g.fillStyle = css(cols[1]); dot(g, 0, 0, w * 0.13); }
          else if (m === 1) { [-0.27, 0, 0.27].forEach(function (q, j) { g.fillStyle = css([cols[2], '#F6EEDB', cols[1]][(j + i) % 3]); g.fillRect(w * q - w * 0.1, -st * 0.34, w * 0.2, st * 0.68); }); }
          else if (m === 3) { g.fillStyle = css(cols[1]); g.beginPath(); g.moveTo(-w * 0.36, st * 0.34); g.lineTo(0, -st * 0.34); g.lineTo(w * 0.36, st * 0.34); g.closePath(); g.fill(); g.fillStyle = css('#F6EEDB'); dot(g, 0, st * 0.14, w * 0.075); }
          g.restore();
        });
      },
      gilt: function (g) {
        [-1, 1].forEach(function (s) { run(g, side(pts, s * w / 2)); g.lineWidth = Math.max(1.2, w * 0.1); g.strokeStyle = '#fff'; g.stroke(); });
        g.fillStyle = g.strokeStyle = '#fff'; strip(pts, w, w * 1.02, function (i, x, y, a, st) {
          g.save(); g.translate(x, y); g.rotate(a); var m = (i + r0) % 4; g.lineWidth = Math.max(0.8, w * 0.065); g.beginPath(); g.moveTo(-w / 2, -st / 2); g.lineTo(w / 2, -st / 2); g.stroke();
          if (m === 0) { almond(g, w * 0.36, w * 0.15); g.stroke(); dot(g, 0, 0, w * 0.05); }
          else if (m === 2) { g.lineWidth = w * 0.09; spiral(g, 0, 0, w * 0.33, 1.9, i % 8 < 4 ? 1 : -1, 0.6); }
          else if (m === 1) { [-0.27, 0, 0.27].forEach(function (q) { g.lineWidth = w * 0.045; g.strokeRect(w * q - w * 0.1, -st * 0.34, w * 0.2, st * 0.68); }); }
          else { g.beginPath(); g.moveTo(-w * 0.36, st * 0.34); g.lineTo(0, -st * 0.34); g.lineTo(w * 0.36, st * 0.34); g.closePath(); g.stroke(); }
          g.restore();
        });
      }
    };
  }
  // a lining: scales of gold, each with a bead or an eye
  function scales(x0, y0, x1, y1, r, cols) {
    return {
      ink: function (g) { var j = 0, y, x; for (y = y0; y < y1 + r; y += r * 0.86, j++) for (x = x0 + (j % 2 ? r : 0); x < x1 + r; x += r * 2) { g.fillStyle = css(cols[(j + Math.round((x - x0) / r)) % cols.length]); g.beginPath(); g.arc(x, y, r, 0, PI); g.closePath(); g.fill(); } },
      gilt: function (g) { var j = 0, y, x; g.strokeStyle = g.fillStyle = '#fff'; for (y = y0; y < y1 + r; y += r * 0.86, j++) for (x = x0 + (j % 2 ? r : 0); x < x1 + r; x += r * 2) { g.lineWidth = r * 0.14; g.beginPath(); g.arc(x, y, r * 0.96, 0.05, PI - 0.05); g.stroke(); g.lineWidth = r * 0.09; g.beginPath(); g.arc(x, y, r * 0.6, 0.12, PI - 0.12); g.stroke(); dot(g, x, y + r * 0.24, r * 0.14); } }
    };
  }
  function drops(x0, y0, x1, y1, n, cols) { // a raincoat's lining: rows of falling drops
    function each(fn) { var j = 0, x, y; for (y = y0; y < y1; y += n * 1.25, j++) for (x = x0 + (j % 2 ? n / 2 : 0); x < x1; x += n) fn(x, y, j + Math.round((x - x0) / n)); }
    function drop(g, x, y, r) { g.beginPath(); g.moveTo(x, y - r * 1.7); g.bezierCurveTo(x + r * 1.3, y - r * 0.1, x + r, y + r, x, y + r); g.bezierCurveTo(x - r, y + r, x - r * 1.3, y - r * 0.1, x, y - r * 1.7); g.closePath(); }
    return { ink: function (g) { each(function (x, y, i) { g.fillStyle = css(cols[i % cols.length]); drop(g, x, y, n * 0.3); g.fill(); }); }, gilt: function (g) { g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = n * 0.09; each(function (x, y) { drop(g, x, y, n * 0.3); g.stroke(); dot(g, x, y + n * 0.1, n * 0.07); }); } };
  }
  // sown over a cloth, thicker toward its foot: spirals, small upright rectangles, roundels, none on another
  function sown(x0, y0, x1, y1, gap, seed, cols) {
    var r = rng(seed), put = [], n = 0, w = x1 - x0, h = y1 - y0; while (n++ < 900) { var y = y0 + Math.sqrt(r()) * h, x = x0 + r() * w, z = 0.62 + 0.38 * (y - y0) / h, ok = true; for (var i = 0; i < put.length; i++) if (Math.hypot(put[i][0] - x, put[i][1] - y) < gap * (z + put[i][2]) * 0.62) { ok = false; break; } if (ok && r() < 0.25 + 0.75 * (y - y0) / h) put.push([x, y, z, Math.floor(r() * 7), r()]); }
    return {
      ink: function (g) { put.forEach(function (p, i) { var q = gap * p[2] * 0.42; g.save(); g.translate(p[0], p[1]); g.rotate((p[4] - 0.5) * 0.3); if (p[3] === 1 || p[3] === 4) { g.fillStyle = css(cols[i % 3]); g.fillRect(-q * 0.46, -q, q * 0.92, q * 2); } else if (p[3] === 2) { g.fillStyle = css(cols[(i + 1) % 3]); dot(g, 0, 0, q * 0.86); g.fillStyle = css('#F7F0DE'); dot(g, 0, 0, q * 0.36); } else if (p[3] === 5) { g.fillStyle = css('#F7F0DE'); g.fillRect(-q * 0.4, -q * 0.8, q * 0.8, q * 1.6); } g.restore(); }); },
      gilt: function (g) { g.strokeStyle = g.fillStyle = '#fff'; put.forEach(function (p, i) { var q = gap * p[2] * 0.42; g.save(); g.translate(p[0], p[1]); g.rotate((p[4] - 0.5) * 0.3); g.lineWidth = q * 0.24; if (p[3] === 1 || p[3] === 4) g.strokeRect(-q * 0.46, -q, q * 0.92, q * 2); else if (p[3] === 2) { g.beginPath(); g.arc(0, 0, q * 0.86, 0, TAU); g.stroke(); } else if (p[3] === 5) g.strokeRect(-q * 0.4, -q * 0.8, q * 0.8, q * 1.6); else if (p[3] === 6) { g.fillRect(-q * 0.4, -q * 0.7, q * 0.8, q * 1.4); } else { g.lineWidth = q * 0.27; spiral(g, 0, 0, q * 1.1, 1.8, i % 2 ? 1 : -1, p[4] * TAU); } g.restore(); }); }
    };
  }
  function night(x0, y0, x1, y1, seed) { // small moons and stars, for a cloth to sleep in
    var r = rng(seed), put = [], n = 0; while (n++ < 260) { var x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), ok = true; for (var i = 0; i < put.length; i++) if (Math.hypot(put[i][0] - x, put[i][1] - y) < 21) { ok = false; break; } if (ok) put.push([x, y, Math.floor(r() * 4), r()]); }
    return { gilt: function (g) { g.fillStyle = g.strokeStyle = '#fff'; put.forEach(function (p) { g.save(); g.translate(p[0], p[1]); g.rotate((p[3] - 0.5) * 1.2); if (p[2] === 0) { g.beginPath(); g.arc(0, 0, 5.6, 0.9, TAU - 0.9); g.quadraticCurveTo(-1.4, 0, 5.6 * Math.cos(0.9), 5.6 * Math.sin(0.9)); g.closePath(); g.fill(); } else if (p[2] === 1) dot(g, 0, 0, 1.7); else { var R = p[2] === 2 ? 5.4 : 4, k; g.beginPath(); for (k = 0; k < 8; k++) { var q = k % 2 ? R * 0.3 : R, a = k * PI / 4 - PI / 2; g[k ? 'lineTo' : 'moveTo'](q * Math.cos(a), q * Math.sin(a)); } g.closePath(); g.fill(); } g.restore(); }); } };
  }
  function sunburst(x, y, r, cols, small) { // a roundel: a spiral in the middle, rays about it
    return { ink: function (g) { g.fillStyle = css(cols[0]); dot(g, x, y, r); g.fillStyle = css(cols[1]); dot(g, x, y, r * 0.5); }, gilt: function (g) { var k; g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = r * 0.09; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.lineWidth = r * 0.07; g.beginPath(); g.arc(x, y, r * 0.52, 0, TAU); g.stroke(); g.lineWidth = r * 0.1; spiral(g, x, y, r * 0.42, 1.9, 1, 0); for (k = 0; k < (small ? 8 : 14); k++) { var a = k * TAU / (small ? 8 : 14), c = Math.cos(a), s = Math.sin(a), n = 0.075 * r * (small ? 1.8 : 1.5); g.beginPath(); g.moveTo(x + c * r * 0.6 - s * n, y + s * r * 0.6 + c * n); g.lineTo(x + c * r * 0.92, y + s * r * 0.92); g.lineTo(x + c * r * 0.6 + s * n, y + s * r * 0.6 - c * n); g.closePath(); g.fill(); } } };
  }
  function fan(x, y, r, cols) { // rays spreading from one point, turn about gold and colour
    return { ink: function (g) { for (var k = 0; k < 11; k++) { var a0 = 0.15 + k * (PI - 0.3) / 11, a1 = a0 + (PI - 0.3) / 11; if (k % 2) continue; g.fillStyle = css(cols[(k / 2) % 3]); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a0, a1); g.closePath(); g.fill(); } }, gilt: function (g) { g.strokeStyle = '#fff'; g.lineWidth = 1.2; for (var k = 0; k <= 11; k++) { var a = 0.15 + k * (PI - 0.3) / 11; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); g.stroke(); } [0.5, 0.74].forEach(function (q) { g.beginPath(); g.arc(x, y, r * q, 0.15, PI - 0.15); g.stroke(); }); } };
  }
  function wave(x0, y0, x1, y1) { // a run of small spirals along a slope, for the side of a shoe
    return { gilt: function (g) { g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 1.7; for (var k = 0; k < 4; k++) { var u = (k + 0.5) / 4; spiral(g, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 8 + k, 5.4, 1.5, k % 2 ? 1 : -1, 1); } } };
  }
  function join() { var a = Array.prototype.slice.call(arguments); return { ink: function (g) { a.forEach(function (o) { if (o.ink) { g.save(); o.ink(g); g.restore(); } }); }, gilt: function (g) { a.forEach(function (o) { if (o.gilt) { g.save(); o.gilt(g); g.restore(); } }); } }; }
  function withOrn(o, q) { o.ink = q.ink; o.gilt = q.gilt; return o; }

  /* ---------- cloths that have a height of their own ---------- */
  var TEX = {
    rib: function (p, a, flare) { return function (x, y) { var u = x / (1 + (flare || 0) * y); return a * Math.abs(Math.cos(PI * u / p)); }; },
    knit: function (p, q, a) { return function (x, y) { var c = x / p, f = c - Math.floor(c) - 0.5, v = y / q + Math.abs(f) * 1.1, s = v - Math.floor(v); return a * (1 - 4 * f * f) * (0.55 + 0.45 * Math.sin(s * TAU)); }; },
    wool: function (a) { return function (x, y) { return a * (Math.sin((x + y) * 1.35) * 0.5 + Math.sin((x - y) * 1.1 + 1) * 0.3); }; },
    twill: function (a) { return function (x, y) { return a * Math.sin((x * 0.86 + y) * 2.1); }; },
    quilt: function (h0, h, a, bow) { return function (x, y) { var v = (y - h0 - (bow || 0) * x * x) / h, s = v - Math.floor(v); return a * Math.sqrt(Math.max(0, 1 - Math.pow(2 * s - 1, 4))); }; }
  };

  /* ---------- an outfit laid out on the wheel ----------
     fit: { outer, top, dress, bottom, shoes, accent, extra: names of pieces or ''; dye: { piece: a dye }, line, trim } (TSWear.pick gives it). Each way of laying out is
     placed by hand: where the neck or the waist of a piece comes, its turn and its size; the sheet is 600 across and the wheel's inner ring 300 from the middle. */
  var LAID = {
    long: { bottom: [122, -36, 6, 0.84], skirt: [120, -14, 6, 0.88], top: [124, -190, 8, 0.94], outer: [-84, -226, -6, 1.06], shoes: [26, 200, 0, 0.92], low: [20, 214, 0, 1.06], scarf: [-84, -226, -6, 1.06], beanie: [-156, 192, -12, 0.74], bag: [-150, 196, -6, 0.86], earrings: [-196, 150, -4, 1], umbrella: [-186, 88, 14, 1.14] },
    short: { bottom: [118, -48, 6, 0.94], skirt: [114, -24, 6, 0.94], top: [126, -200, 8, 0.92], outer: [-92, -196, -7, 1.2], shoes: [-56, 196, -2, 1], low: [-66, 192, -2, 1.16], scarf: [-92, -196, -7, 1.12], beanie: [-196, 116, -12, 0.82], bag: [40, 214, 4, 0.78], earrings: [30, 190, 0, 0.92], umbrella: [6, 120, 16, 1] },
    dress: { dress: [-72, -246, -5, 1.14], outer: [114, -186, 8, 1.04], shoes: [112, 170, 0, 0.98], low: [112, 158, 0, 1.12], bag: [-196, 122, -8, 0.78], extra: [128, -30, 6, 1.24], earrings: [118, -176, 4, 1.24], umbrella: [204, 40, -8, 1.1], scarf: [114, -186, 8, 0.96], beanie: [-190, 120, -10, 0.8] },
    two: { bottom: [108, -196, 6, 1.24], skirt: [94, -150, 6, 1.26], top: [-88, -204, -7, 1.28], shoes: [-78, 184, -2, 1.02], low: [-84, 162, -2, 1.26], bag: [26, 192, 5, 0.94], earrings: [22, 172, 0, 1.1], scarf: [-88, -200, -7, 1.12], beanie: [-196, 104, -10, 0.84], umbrella: [6, 100, 14, 1.06] },
    home: { dress: [-78, -224, -6, 1.12], outer: [112, -186, 8, 1.1], bottom: [112, -168, 6, 1.14], top: [-88, -164, -7, 1.2], shoes: [104, 170, 0, 1.12], shoes2: [-80, 178, -4, 1.12] }
  };
  function layout(fit) { // -> [[piece, x, y, turn, size, its colours], ...], what lies lowest first
    var home = fit.shoes === 'slippers', way = home ? 'home' : fit.dress ? 'dress' : !fit.outer ? 'two' : fit.outer === 'coat' || fit.outer === 'trench' ? 'long' : 'short', L = LAID[way], out = [], low = /loafers|sneakers|heels/.test(fit.shoes);
    function put(id, at) { if (id && at) out.push([id, at[0], at[1], at[2], at[3], { main: fit.dye[id] || 'cream', line: fit.line || 'cocoa', trim: fit.trim || ['ink', 'fire', 'camel'] }]); }
    if (way === 'dress' || (home && fit.dress)) { put(fit.outer, L.outer); put(fit.dress, L.dress); } else { put(fit.bottom, fit.bottom === 'skirt' ? L.skirt : L.bottom); put(fit.top, L.top); put(fit.outer, L.outer); }
    var acc = fit.accent !== 'slippers' ? fit.accent : ''; if (acc === 'scarf') put(acc, L.scarf);
    if (fit.extra) put(fit.extra, L.extra || L.bag); put(fit.shoes, home ? (fit.dress ? L.shoes : L.shoes2) : low ? L.low : L.shoes); if (acc && acc !== 'scarf') put(acc, way === 'dress' && !fit.outer && acc === 'bag' ? L.extra : L[acc]); return out;
  }
  var DRAWN = {}, HELD = [];
  function draw(fit, px) { // the whole outfit on a clear square px wide
    var L = layout(fit), key = px + '|' + JSON.stringify(L); if (DRAWN[key]) return DRAWN[key]; var S = Sheet(px);
    L.forEach(function (q) { root.TSWardrobe.PIECE[q[0]](S, place(S, q[1], q[2], q[3], q[4]), q[5]); });
    HELD.push(key); if (HELD.length > 3) delete DRAWN[HELD.shift()]; return (DRAWN[key] = S.c);
  }

  root.TSWardrobe = { layout: layout, draw: draw, LAID: LAID,  Sheet: Sheet, place: place, panel: panel, wire: wire, line: line, seam: seam, stud: stud, DYE: DYE, TEX: TEX, border: border, scales: scales, drops: drops, sown: sown, night: night, sunburst: sunburst, fan: fan, wave: wave, join: join, withOrn: withOrn, spiral: spiral, dot: dot, almond: almond, strip: strip, side: side, bent: bent, run: run, hex: hex, css: css, rng: rng, hash: hash, clamp: clamp, canvasOf: canvasOf, PIECE: {}, BOX: {} };
})(typeof window !== 'undefined' ? window : this);
