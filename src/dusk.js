/* Today's Sign: the card of a tired day (dusk), drawn with a finer hand than the other moods' compositions.
   What the day is: the Sun going down behind low hills on the right, the Moon already up and lit from the side the Sun
   set on, clouds laid scale on scale (gilt behind, pearl in front), stars let down on threads, and poppies, the flower
   of sleep, standing in the near corner with their heads hanging; a moth on the far side.
   The hand is the engraver's and the enameller's: every form is closed by a gold wire and filled a little below it,
   shade is hatched with lines that follow the form, texture is set piece by piece. Light comes from the right.
   Everything is made of the painting's own materials (looks.js keeps them: P.mat) and placed by hand in its measure,
   880 by 1320; the wheel overlaps what passes behind it. The numbers its random lines come from are its own (rng
   below), so that the picture does not change when another composition is touched. Made once for a ground colour
   and kept, like the rest. Picture cards do not draw their sprays in this mood (card.js): the poppies stand there. */
(function (root) {
  'use strict';
  var P = root.TSPaint, K = root.TSCard, PI = Math.PI, TAU = PI * 2, W = P.W, H = P.H, DISC = P.DISC, MAT = P.mat;
  function canvasOf(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- the hand ---------- */
  function spline(pts, seg) { // a run of points made smooth: more points along the same road
    var n = pts.length / 2, out = [], i, j; seg = seg || 12;
    for (i = 0; i < n - 1; i++) { var a = Math.max(0, i - 1), d = Math.min(n - 1, i + 2), x0 = pts[2 * a], y0 = pts[2 * a + 1], x1 = pts[2 * i], y1 = pts[2 * i + 1], x2 = pts[2 * i + 2], y2 = pts[2 * i + 3], x3 = pts[2 * d], y3 = pts[2 * d + 1];
      for (j = 0; j < seg; j++) { var t = j / seg, t2 = t * t, t3 = t2 * t; out.push(0.5 * (2 * x1 + (x2 - x0) * t + (2 * x0 - 5 * x1 + 4 * x2 - x3) * t2 + (3 * x1 - x0 - 3 * x2 + x3) * t3), 0.5 * (2 * y1 + (y2 - y0) * t + (2 * y0 - 5 * y1 + 4 * y2 - y3) * t2 + (3 * y1 - y0 - 3 * y2 + y3) * t3)); } }
    out.push(pts[2 * n - 2], pts[2 * n - 1]); return out;
  }
  function poly(pts, close) { var p = new Path2D(), i; p.moveTo(pts[0], pts[1]); for (i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); if (close) p.closePath(); return p; }
  function Hand(g) {
    var k = {};
    k.wire = function (p, w, a, flat) { K.wire(g, p, w, a === undefined ? 1 : a, flat); };
    k.hair = function (p, w, col) { g.lineWidth = w; g.strokeStyle = col; g.stroke(p); };
    k.lin = function (stops, x0, y0, x1, y1) { var lg = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(function (c, i) { lg.addColorStop(i / (stops.length - 1), c); }); return lg; };
    k.cast = function (p, blur, dx, dy, a) { g.save(); g.shadowColor = 'rgba(0,0,0,' + (a === undefined ? 0.55 : a) + ')'; g.shadowBlur = blur; g.shadowOffsetX = dx; g.shadowOffsetY = dy; g.fillStyle = '#140c08'; g.fill(p); g.restore(); }; // what a thing throws on the ground behind it
    k.sunk = function (p, d, a) { g.save(); g.clip(p); g.lineWidth = d; g.strokeStyle = 'rgba(30,14,10,' + (a || 0.2) + ')'; g.stroke(p); g.lineWidth = d * 0.45; g.stroke(p); g.restore(); };
    k.bead = function (x, y, r, a) { K.bead(g, x, y, r, a === undefined ? 1 : a); };
    k.pearl = function (x, y, r) { g.fillStyle = 'rgba(12,7,3,0.5)'; g.beginPath(); g.arc(x + 0.4, y + 0.7, r + 0.3, 0, TAU); g.fill(); var rg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r); rg.addColorStop(0, '#FFFFFF'); rg.addColorStop(0.5, '#EFE8D6'); rg.addColorStop(1, '#8E8674'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
    return k;
  }

  /* ---------- the sky ---------- */
  function dust(g, R) { // the far stars, stippled: a soft road of them from the upper left down toward the Sun
    var i; for (i = 0; i < 520; i++) { var t = R(), off = (R() + R() + R() - 1.5) * 150, x = -40 + t * 980 + off * 0.5, y = 30 + t * 360 - off, a = (0.16 + 0.5 * R() * R()) * (1 - 0.35 * t), r = 0.35 + 0.75 * R() * R();
      if (Math.hypot(x - DISC.x, y - DISC.y) < DISC.r) continue; g.fillStyle = 'rgba(244,230,196,' + a + ')'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  }
  function star(g, k, x, y, r, kind) { // a star cut from gold sheet, a pearl at its heart
    g.save(); g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 3; g.shadowOffsetY = 1.2; g.fillStyle = K.goldFill(g, x - r, y - r, x + r, y + r);
    if (kind === 1) { g.fill(K.star4(x, y, r, 0.2)); g.translate(x, y); g.rotate(PI / 4); g.fill(K.star4(0, 0, r * 0.58, 0.26)); }
    else if (kind === 2) { var p = new Path2D(); p.moveTo(x, y - r * 1.25); p.lineTo(x + r * 0.52, y); p.lineTo(x, y + r * 1.25); p.lineTo(x - r * 0.52, y); p.closePath(); g.fill(p); }
    else g.fill(K.star4(x, y, r, 0.17));
    g.restore();
    if (kind === 2) { var q = new Path2D(); q.moveTo(x, y - r * 0.9); q.lineTo(x, y + r * 0.9); k.hair(q, 0.5, 'rgba(70,40,10,0.7)'); } else if (r > 5) k.pearl(x, y, Math.max(1.1, r * 0.13));
    if (kind === 1) k.wire(K.circle(x, y, r * 0.78), 0.55, 0.5, true);
  }
  function thread(g, k, x, y0, y1, r, kind, R) { // a star let down on a thread, small beads strung on it
    var p = new Path2D(), y; p.moveTo(x, y0); p.lineTo(x, y1 - r * (kind === 2 ? 1.25 : 1)); k.wire(p, 0.7, 0.72);
    for (y = y0 + 14 + 20 * R(); y < y1 - r - 10; y += 16 + 26 * R()) k.bead(x, y, 1.1 + 1.2 * R(), 0.95);
    star(g, k, x, y1, r, kind);
  }
  function moon(g, k, x, y, r, sunAng, prl) { // the Moon a few days old: lit on the side the Sun went down on, the rest of her just seen
    var i, lit = new Path2D(), disc = K.circle(x, y, r), kk = 0.5, c = Math.cos(sunAng), s = Math.sin(sunAng);
    var gl = g.createRadialGradient(x, y, r * 0.6, x, y, r * 2.6); gl.addColorStop(0, 'rgba(206,216,240,0.16)'); gl.addColorStop(1, 'rgba(206,216,240,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 2.6, 0, TAU); g.fill(); g.restore();
    // a ring round her, divided like a dial
    k.wire(K.circle(x, y, r * 1.3), 0.7, 0.55, true); k.wire(K.circle(x, y, r * 1.43), 0.6, 0.4, true);
    for (i = 0; i < 72; i++) { var a = i * TAU / 72, big = i % 6 === 0, q = new Path2D(), r0 = r * (big ? 1.3 : 1.335), r1 = r * (big ? 1.43 : 1.395); q.moveTo(x + r0 * Math.cos(a), y + r0 * Math.sin(a)); q.lineTo(x + r1 * Math.cos(a), y + r1 * Math.sin(a)); k.hair(q, big ? 0.7 : 0.5, 'rgba(232,196,122,' + (big ? 0.7 : 0.4) + ')'); if (big) k.bead(x + r * 1.49 * Math.cos(a), y + r * 1.49 * Math.sin(a), 1.25, 0.9); }
    // the dark of her
    g.fillStyle = 'rgba(6,8,18,0.6)'; g.fill(disc); var es = g.createRadialGradient(x - r * 0.25, y - r * 0.25, 0, x, y, r); es.addColorStop(0, 'rgba(92,104,150,0.26)'); es.addColorStop(1, 'rgba(92,104,150,0)'); g.fillStyle = es; g.fill(disc); g.save(); g.clip(disc); var R = rng(404);
    for (i = 0; i < 620; i++) { var uu = R(), aa = R() * TAU, rr = r * (1 - 0.62 * uu * uu), px = x + rr * Math.cos(aa), py = y + rr * Math.sin(aa), e = rr / r; g.fillStyle = 'rgba(206,196,168,' + (0.1 + 0.34 * e * e * e) + ')'; g.beginPath(); g.arc(px, py, 0.4 + 0.4 * R(), 0, TAU); g.fill(); }
    g.restore(); k.wire(disc, 0.8, 0.5, true);
    // the lit horn
    lit.arc(x, y, r, sunAng - PI / 2, sunAng + PI / 2); lit.ellipse(x, y, r * kk, r, sunAng, PI / 2, -PI / 2, true); lit.closePath();
    k.cast(lit, 4, 0, 1.4, 0.5); g.save(); g.clip(lit); g.fillStyle = '#EFE7D2'; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 0.6; g.fillStyle = prl; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.globalAlpha = 1;
    var lg = g.createLinearGradient(x + r * kk * c, y + r * kk * s, x + r * c, y + r * s); lg.addColorStop(0, 'rgba(70,56,70,0.5)'); lg.addColorStop(0.45, 'rgba(70,56,70,0)'); lg.addColorStop(1, 'rgba(255,255,250,0.35)'); g.fillStyle = lg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    for (i = 1; i <= 6; i++) { var e2 = new Path2D(); e2.ellipse(x, y, r * (kk + i * 0.045), r, sunAng, PI / 2, -PI / 2, true); k.hair(e2, 0.55, 'rgba(76,52,58,' + (0.5 - i * 0.07) + ')'); } // shade, hatched the way the terminator runs
    g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,255,248,0.6)'; g.stroke(disc); g.restore();
    k.wire(lit, 1.2, 1);
    for (i = 1; i < 22; i++) { var th = PI / 2 - i * PI / 22, ex = r * kk * Math.cos(th), ey = r * Math.sin(th); k.bead(x + ex * c - ey * s, y + ex * s + ey * c, 1.15, 0.95); } // a row of grains along the terminator
  }
  function cloud(g, k, cx, cy, w, h, seed, prl, o) { // a cloud laid scale on scale, flat underneath, a curl at each end, drift-lines below
    o = o || {}; var R = rng(seed), n = Math.max(4, Math.round(w / (h * 0.5))), L = [], i, j, yb = cy + h * 0.5, x0 = cx - w / 2, x1 = cx + w / 2;
    for (i = 0; i < n; i++) { var t = (i + 0.5) / n, bell = Math.pow(Math.sin(PI * t), 0.8), r = h * (0.26 + 0.56 * bell) * (0.9 + 0.2 * R()), lx = x0 + r * 0.6 + t * (w - r * 1.2); L.push([lx, yb - r * (0.1 + 0.22 * R() + 0.18 * bell), r]); }
    var order = L.slice().sort(function (a, b) { return a[2] - b[2]; }), base = new Path2D(); base.rect(x0 - h, cy - h * 2, w + 2 * h, yb - (cy - h * 2)); // behind first: the small ones, then the great ones over them
    g.save(); g.clip(base);
    order.forEach(function (q, qi) { var d = K.circle(q[0], q[1], q[2]), gilt = qi < order.length * 0.45 && qi % 2 === 0; k.cast(d, 5, -1.5, 1, 0.4);
      g.save(); g.clip(d); g.fillStyle = '#D9D3C4'; g.fillRect(q[0] - q[2], q[1] - q[2], 2 * q[2], 2 * q[2]); g.globalAlpha = 0.45; g.fillStyle = prl; g.fillRect(q[0] - q[2], q[1] - q[2], 2 * q[2], 2 * q[2]); g.globalAlpha = 1;
      if (gilt) { g.fillStyle = 'rgba(204,150,62,0.62)'; g.fillRect(q[0] - q[2], q[1] - q[2], 2 * q[2], 2 * q[2]); }
      var lg = g.createLinearGradient(q[0] + q[2] * 0.5, q[1] - q[2], q[0] - q[2] * 0.4, yb); lg.addColorStop(0, 'rgba(255,255,250,0.16)'); lg.addColorStop(0.4, 'rgba(26,26,50,0.16)'); lg.addColorStop(1, 'rgba(14,14,36,0.62)'); g.fillStyle = lg; g.fillRect(q[0] - q[2], q[1] - q[2], 2 * q[2], 2 * q[2]); // moonlight along the top of each, night toward the flat of it
      for (j = 1; j <= 3; j++) { var e = new Path2D(), rr = q[2] - j * Math.max(3, q[2] * 0.12); if (rr < 4) break; e.arc(q[0], q[1], rr, -PI * 0.96 + j * 0.16, -PI * 0.04 - j * 0.16); k.hair(e, 0.65, 'rgba(160,116,52,' + (0.9 - j * 0.22) + ')'); } // lines that go round with it
      g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,250,0.5)'; var hl = new Path2D(); hl.arc(q[0], q[1], q[2] - 1.6, -PI * 0.62, -PI * 0.1); g.stroke(hl);
      g.restore(); k.wire(d, 1.05, 0.95);
    });
    g.restore();
    var bl = new Path2D(); bl.moveTo(x0 - h * 0.12, yb); bl.lineTo(x1 + h * 0.12, yb); // the flat of it, turned up into a curl at each end
    [[x0 - h * 0.12, -1], [x1 + h * 0.12, 1]].forEach(function (m) { var c0 = m[0], d = m[1], rr = h * 0.13, t, p = new Path2D(); p.moveTo(c0, yb); for (t = 0; t <= 30; t++) { var u = t / 30, a = PI / 2 - d * u * 1.25 * TAU, q = rr * (1 - 0.78 * u); p.lineTo(c0 + q * Math.cos(a), yb - rr + q * Math.sin(a)); } k.wire(p, 0.95, 0.9); });
    k.wire(bl, 1.1, 0.95);
    for (j = 1; j <= (o.drift || 3); j++) { var dl = new Path2D(), sh = (0.12 + 0.13 * j) * w, lean = (o.lean === undefined ? 0.2 : o.lean) * w * j * 0.3; dl.moveTo(x0 + sh + lean, yb + j * 4.6); dl.lineTo(x1 - sh * 0.7 + lean, yb + j * 4.6); k.wire(dl, 0.6, 0.62 - j * 0.14, true); }
  }
  function bar(g, k, x, y, w, h, prl) { // a long flat cloud across the setting Sun
    var p = new Path2D(); p.moveTo(x - w / 2, y); p.bezierCurveTo(x - w * 0.22, y - h, x + w * 0.22, y - h, x + w / 2, y); p.bezierCurveTo(x + w * 0.2, y + h * 0.5, x - w * 0.2, y + h * 0.5, x - w / 2, y); p.closePath();
    k.cast(p, 6, 0, 2, 0.5); g.save(); g.clip(p); g.fillStyle = '#CFC6AE'; g.fillRect(x - w / 2, y - h, w, 2 * h); g.globalAlpha = 0.5; g.fillStyle = prl; g.fillRect(x - w / 2, y - h, w, 2 * h); g.globalAlpha = 1; g.fillStyle = 'rgba(150,62,26,0.55)'; g.fillRect(x - w / 2, y - h, w, 2 * h); g.restore(); k.wire(p, 0.9, 0.85);
    var q = new Path2D(); q.moveTo(x - w * 0.34, y + h * 0.95); q.lineTo(x + w * 0.42, y + h * 0.95); k.wire(q, 0.6, 0.5, true);
  }

  /* ---------- the land and the Sun ---------- */
  function hills(g, k, f, x0, x1, fill, veil, sunX, n) { // a range of low hills: dark, and engraved with lines that follow the crest
    var p = new Path2D(), top = new Path2D(), x, j; p.moveTo(x0, H + 6); for (x = x0; x <= x1 + 1; x += 6) { p.lineTo(x, f(x)); if (x === x0) top.moveTo(x, f(x)); else top.lineTo(x, f(x)); } p.lineTo(x1, H + 6); p.closePath();
    k.cast(p, 12, 0, -3, 0.55); g.save(); g.clip(p); g.fillStyle = fill; g.fillRect(0, 0, W, H); g.fillStyle = veil; g.fillRect(0, 0, W, H);
    var lg = g.createLinearGradient(sunX - 520, 0, sunX + 160, 0); lg.addColorStop(0, 'rgba(232,196,122,0.2)'); lg.addColorStop(0.72, 'rgba(255,214,150,0.8)'); lg.addColorStop(1, 'rgba(232,196,122,0.4)');
    for (j = 1; j <= n; j++) { var q = new Path2D(), d = j * 3.4 + j * j * 0.42, flat = 1 - 0.035 * j; for (x = x0; x <= x1 + 1; x += 6) { var yy = f(x) * flat + (H * 0.985) * (1 - flat) + d; if (x === x0) q.moveTo(x, yy); else q.lineTo(x, yy); } g.globalAlpha = Math.max(0.2, 1 - j * 0.07); k.hair(q, 0.7, lg); }
    g.globalAlpha = 1; g.lineWidth = 9; g.strokeStyle = 'rgba(255,190,120,0.16)'; g.stroke(top); g.restore();
    k.wire(top, 1.35, 0.95);
  }
  function setSun(g, k, x, y, r, R) { // the Sun she painted, going down: reddened, its rays long and fine
    var i; for (i = 0; i < 37; i++) { var a = -PI + 0.05 + i * (PI - 0.1) / 36, cls = i % 4 === 0 ? 2 : i % 2 === 0 ? 1 : 0, r0 = r * 1.12, r1 = r * (cls === 2 ? 2.15 + 0.45 * R() : cls === 1 ? 1.62 + 0.2 * R() : 1.32), p = new Path2D(); p.moveTo(x + r0 * Math.cos(a), y + r0 * Math.sin(a)); p.lineTo(x + r1 * Math.cos(a), y + r1 * Math.sin(a)); k.wire(p, cls === 2 ? 0.9 : 0.6, cls === 2 ? 0.7 : cls === 1 ? 0.55 : 0.4, cls !== 2); if (cls === 2) k.bead(x + (r1 + 5) * Math.cos(a), y + (r1 + 5) * Math.sin(a), 1.5, 0.9); else if (cls === 1) k.bead(x + (r1 + 3) * Math.cos(a), y + (r1 + 3) * Math.sin(a), 0.9, 0.8); }
    k.cast(K.circle(x, y, r), 16, 0, 4, 0.6); g.drawImage(P.sunDisc(), x - r, y - r, 2 * r, 2 * r); g.fillStyle = 'rgba(124,36,10,0.26)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    k.wire(K.circle(x, y, r - 0.5), 1.4, 0.9, true); k.wire(K.circle(x, y, r * 1.07), 0.7, 0.7, true);
  }

  /* ---------- the poppies and the moth ---------- */
  function mapper(x, y, rot, sy) { var c = Math.cos(rot), s = Math.sin(rot); return function (lx, ly) { ly *= sy; return [x + lx * c - ly * s, y + lx * s + ly * c]; }; }
  function push(a, q) { a.push(q[0], q[1]); }

  function petal(g, k, M, o) { // a petal is a fan: narrow where it is held, broad and crinkled at the rim, veined from the throat outward. It is cut from the painting's own gold mosaic, dark at the throat and bright at the rim
    var R = rng(o.seed), n = 46, i, j, edge = [], out = [], f1 = 2 + Math.floor(R() * 3), f2 = 6 + Math.floor(R() * 5), p1 = R() * TAU, p2 = R() * TAU, lit = o.lit === undefined ? 1 : o.lit;
    function rad(u) { return o.len * (1 - 0.1 * u * u - 0.17 * Math.pow(Math.abs(u), 7)) * (1 + 0.05 * Math.sin(f1 * u * 1.7 + p1) + 0.032 * Math.sin(f2 * u * 2.1 + p2) + 0.011 * Math.sin(17 * u + p1 * 3)); }
    function at(u, s) { var th = o.ang + u * o.half, r = rad(u) * s; return M(r * Math.cos(th), r * Math.sin(th)); }
    function side(sg, t) { var th = o.ang + sg * o.half * (1 + (o.bulge === undefined ? 0.2 : o.bulge) * Math.pow(Math.sin(PI * Math.pow(t, 0.8)), 0.8)), r = rad(sg) * t; return M(r * Math.cos(th), r * Math.sin(th)); }
    for (i = 0; i <= 10; i++) push(out, side(-1, i / 10));
    for (i = 1; i <= n; i++) { var q = at(-1 + 2 * i / n, 1); push(out, q); push(edge, q); }
    for (i = 9; i >= 0; i--) push(out, side(1, i / 10));
    var p = poly(out, true), b = M(0, 0), tip = at(0, 1), L = Math.hypot(tip[0] - b[0], tip[1] - b[1]), m = o.veins || 24, lg;
    function veins(colMain, colMinor) { for (j = 0; j < m; j++) { // every one starts at the throat; every third runs nearly to the rim
      var u = -0.95 + 1.9 * (j + 0.5) / m + (R() - 0.5) * 0.03, main = j % 3 === 1, e = main ? 0.86 + 0.1 * R() : 0.5 + 0.3 * R(), v = [], s2;
      for (s2 = 0; s2 <= 7; s2++) { var ss = 0.1 + (e - 0.1) * s2 / 7; push(v, at(u * (0.82 + 0.18 * ss), ss)); }
      k.hair(poly(v), main ? 0.65 : 0.5, main ? colMain : colMinor); } }
    function creases(dark, light) { for (j = 0; j < 3; j++) { var uc = -0.6 + 0.6 * j + (R() - 0.5) * 0.3, c0 = at(uc, 1), c1 = at(uc * 0.9, 0.72 + 0.1 * R()), cr = new Path2D(); cr.moveTo(c0[0], c0[1]); cr.lineTo(c1[0], c1[1]); k.hair(cr, 0.7, dark); if (light) { cr = new Path2D(); cr.moveTo(c0[0] + 1.3, c0[1]); cr.lineTo(c1[0] + 1.3, c1[1]); k.hair(cr, 0.7, light); } } }
    k.cast(p, 6, -1.5, 2, 0.5);
    g.fillStyle = '#B98A38'; g.fill(p); g.save(); g.clip(p); g.fillStyle = g.createPattern(MAT.goldTile(), 'repeat'); g.fillRect(b[0] - L * 1.4, b[1] - L * 1.4, L * 2.8, L * 2.8);
    lg = g.createLinearGradient(b[0], b[1], tip[0], tip[1]); lg.addColorStop(0, 'rgba(40,14,6,0.95)'); lg.addColorStop(0.3, 'rgba(96,46,10,0.55)'); lg.addColorStop(0.7, 'rgba(150,90,20,0.1)'); lg.addColorStop(1, 'rgba(255,244,200,0.24)'); g.fillStyle = lg; g.fill(p);
    if (o.inner) { g.fillStyle = 'rgba(30,10,6,0.5)'; g.fill(p); }
    if (lit < 1) { g.fillStyle = 'rgba(36,12,8,' + 0.55 * (1 - lit) + ')'; g.fill(p); }
    veins('rgba(58,28,6,0.62)', 'rgba(58,28,6,0.36)');
    g.lineWidth = 2.8; g.strokeStyle = 'rgba(255,248,220,' + (0.16 + 0.5 * lit) * (o.inner ? 0.5 : 1) + ')'; g.stroke(poly(edge));
    creases('rgba(50,24,6,0.5)', 'rgba(255,246,214,0.45)'); g.restore(); k.sunk(p, 2.4, 0.2); k.wire(p, 1.05, 1); return p;
  }
  function bowl(g, k, x, y, R0, dir, seed, o) { // (x, y): where the stem holds it; dir: the way it opens. The far petals show their inside, the seed head and stamens stand before them, the near petals are lower so one looks in
    o = o || {}; var M = mapper(x, y, dir, 1), R = rng(seed), i, op = o.open || 1, fr = o.front || 0.62, st = o.stamen || [0.62, 0.9], bl = o.bulge === undefined ? 0.4 : o.bulge;
    function lit(a, inner) { var c = Math.cos(dir + a); return inner ? clamp(0.56 - 0.3 * c, 0.25, 0.9) : clamp(0.64 + 0.4 * c, 0.3, 1); } // light from the right
    petal(g, k, M, { ang: 0, len: R0, half: 0.96 * op, seed: seed + 1, lit: lit(0, true), inner: true, veins: 26, bulge: bl * 0.5 });
    petal(g, k, M, { ang: -0.72 * op, len: R0 * 0.96, half: 0.5, seed: seed + 2, lit: lit(-0.72 * op, true), inner: true, veins: 14, bulge: bl });
    petal(g, k, M, { ang: 0.74 * op, len: R0 * 0.94, half: 0.5, seed: seed + 3, lit: lit(0.74 * op, true), inner: true, veins: 14, bulge: bl });
    if (!o.shut) { var hd = [], t, hl = R0 * 0.5, hw = R0 * 0.085; for (t = 0; t < 24; t++) push(hd, M(hl + hw * 1.25 * Math.cos(t * TAU / 24), hw * Math.sin(t * TAU / 24))); var hp = poly(hd, true), h0 = M(hl, -hw), h1 = M(hl, hw); g.fillStyle = k.lin(['#F6E7B0', '#C9A050', '#7A5A22'], h1[0], h1[1], h0[0], h0[1]); g.fill(hp); k.wire(hp, 0.7, 1, true); var cr0 = M(hl + hw * 1.3, -hw * 1.25), cr1 = M(hl + hw * 1.3, hw * 1.25), cr = new Path2D(); cr.moveTo(cr0[0], cr0[1]); cr.lineTo(cr1[0], cr1[1]); k.wire(cr, 1.2, 1, true); } // the seed head, seen from the side
    for (i = 0; i < 19; i++) { var a = (i - 9) * 0.066 * op + (R() - 0.5) * 0.03, r1 = R0 * (st[0] + (st[1] - st[0]) * R()), q1 = M(r1 * Math.cos(a), r1 * Math.sin(a)), q0 = M(R0 * 0.3 * Math.cos(a), R0 * 0.3 * Math.sin(a)), f = new Path2D(); f.moveTo(q0[0], q0[1]); f.lineTo(q1[0], q1[1]); k.hair(f, 0.7, 'rgba(236,204,132,0.95)'); k.bead(q1[0], q1[1], 1.5 + 0.7 * R(), 1); }
    petal(g, k, M, { ang: -0.6 * op, len: R0 * 0.86, half: 0.46, seed: seed + 4, lit: lit(-0.6 * op), veins: 14, bulge: bl });
    petal(g, k, M, { ang: 0.62 * op, len: R0 * 0.84, half: 0.46, seed: seed + 5, lit: lit(0.62 * op), veins: 14, bulge: bl });
    petal(g, k, M, { ang: 0.03, len: R0 * fr, half: 0.64 * op, seed: seed + 6, lit: lit(0.03), veins: 18, bulge: bl * 0.7 });
    var c = M(0, 0), cb = M(-3, 0); k.bead(cb[0], cb[1], 4, 1); k.wire(K.circle(c[0], c[1], 2.8), 0.6, 0.8, true);
  }
  function stem(g, k, ctrl, w, seed) { // a stem: a gold rod, lighter down its right side, set with fine hairs
    var pts = spline(ctrl, 14), p = poly(pts), R = rng(seed), i, n = pts.length / 2;
    g.save(); g.lineCap = 'round'; g.save(); g.translate(1.4, 2); g.lineWidth = w + 1.6; g.strokeStyle = 'rgba(8,5,3,0.5)'; g.stroke(p); g.restore();
    for (i = 2; i < n - 2; i += 1) { if (R() < 0.42) continue; var x = pts[2 * i], y = pts[2 * i + 1], tx = pts[2 * i + 2] - pts[2 * i - 2], ty = pts[2 * i + 3] - pts[2 * i - 1], l = Math.hypot(tx, ty) || 1, sd = i % 2 ? 1 : -1, hl = w * 0.5 + 2.2 + 2.2 * R(), h = new Path2D(); h.moveTo(x, y); h.lineTo(x + (-ty / l * sd) * hl + tx / l * 1.2, y + (tx / l * sd) * hl + ty / l * 1.2 - 0.6); k.hair(h, 0.5, 'rgba(214,190,120,0.62)'); }
    var ww = w * 0.72; g.lineWidth = ww + 1; g.strokeStyle = '#1C1206'; g.stroke(p); g.lineWidth = ww; g.strokeStyle = '#C39642'; g.stroke(p);
    g.save(); g.translate(ww * 0.2, -ww * 0.05); g.lineWidth = ww * 0.38; g.strokeStyle = 'rgba(255,242,204,0.9)'; g.stroke(p); g.restore(); g.restore();
    return pts;
  }
  function bud(g, k, x, y, ang, L, seed) { // a bud not yet open: bristled all over, a bright line where it has begun to split
    var R = rng(seed), M = mapper(x, y, ang, 1), out = [], i, n = 48, wd = L * 0.33;
    function at(t, s) { var c = Math.cos(t), sn = Math.sin(t); return M(L * 0.5 - L * 0.5 * c, wd * sn * (1 + 0.16 * c) * s); } // t = 0 at the stem, PI at the tip; a little fuller toward the stem
    for (i = 0; i < n; i++) push(out, at(i * TAU / n, 1));
    var p = poly(out, true), a0 = M(0, 0), a1 = M(L, 0), nx = -(a1[1] - a0[1]) / L, ny = (a1[0] - a0[0]) / L, lightSide = nx > 0 ? 1 : -1; // which flank is to the right
    k.cast(p, 5, -1.2, 1.8, 0.5);
    for (i = 0; i < n; i += 1) { var q = at(i * TAU / n, 1), q2 = at(i * TAU / n, 1 + (2.6 + 2.6 * R()) / wd), q3 = M(L * 0.5 - L * 0.56 * Math.cos(i * TAU / n) - 2, 0), h = new Path2D(); h.moveTo(q[0], q[1]); h.lineTo(q2[0] + (q[0] - q3[0]) * 0.06, q2[1] + (q[1] - q3[1]) * 0.06); k.hair(h, 0.5, 'rgba(214,190,120,0.7)'); }
    var c0 = M(L * 0.5, -wd * lightSide * -1), c1 = M(L * 0.5, wd * lightSide * -1); g.fillStyle = k.lin(['#E2BC66', '#A47A30', '#5E4216', '#2E200C'], c1[0], c1[1], c0[0], c0[1]); g.fill(p);
    g.save(); g.clip(p);
    for (i = 1; i <= 5; i++) { var hsh = [], s, sc = -lightSide * (0.28 + i * 0.13); for (s = 0; s <= 12; s++) { var tt = 0.25 + (PI - 0.5) * s / 12; push(hsh, M(L * 0.5 - L * 0.5 * Math.cos(tt), wd * Math.sin(tt) * (1 + 0.16 * Math.cos(tt)) * sc)); } k.hair(poly(hsh), 0.5, 'rgba(14,18,10,' + (0.2 + i * 0.07) + ')'); } // shade down the far flank, following the swell
    var sp = [], s2; for (s2 = 0; s2 <= 14; s2++) { var u = s2 / 14; push(sp, M(L * (0.06 + 0.9 * u), wd * lightSide * (0.34 * Math.sin(u * PI * 1.1) - 0.1))); }
    var slit = poly(sp); g.lineWidth = 3; g.strokeStyle = 'rgba(20,14,10,0.6)'; g.stroke(slit); g.lineWidth = 1.7; g.strokeStyle = '#F0D48A'; g.stroke(slit); // the petal showing in the split
    g.restore(); k.wire(p, 0.95, 1); k.wire(slit, 0.5, 0.7, true); k.bead(a0[0], a0[1], 2.6, 1);
  }
  function capsule(g, k, x, y, ang, s) { // a seed head: an urn with a flat rayed crown; (x, y) is the top of the stem, ang the way it stands
    var M = mapper(x, y, ang + PI / 2, 1), prof = [[3, 0], [8.6, -3], [12, -10], [12.6, -17], [10.6, -24], [7.6, -29], [7.2, -32]], i, j, L = [], Rr = [], out = [];
    function hw(v) { var f = clamp(v, 0, 0.9999) * (prof.length - 1), a = Math.floor(f), u = f - a; return [(prof[a][0] + (prof[a + 1][0] - prof[a][0]) * u) * s, (prof[a][1] + (prof[a + 1][1] - prof[a][1]) * u) * s]; }
    for (i = 0; i <= 24; i++) { var q = hw(i / 24); push(L, M(-q[0], q[1])); Rr.unshift(M(q[0], q[1])); }
    out = L.slice(); Rr.forEach(function (q2) { push(out, q2); });
    var body = poly(out, true), cl = M(-13 * s, -16 * s), cr = M(13 * s, -16 * s); k.cast(body, 5, -1.4, 2, 0.5);
    g.fillStyle = k.lin(['#4E3410', '#9C7430', '#E0BE6C', '#F8E8B0', '#C99C4A'], cl[0], cl[1], cr[0], cr[1]); g.fill(body);
    g.save(); g.clip(body);
    for (j = -4; j <= 4; j++) { var mer = [], f = j / 5; for (i = 0; i <= 14; i++) { var q3 = hw(0.04 + 0.94 * i / 14); push(mer, M(q3[0] * Math.sin(f * PI / 2) , q3[1])); } k.hair(poly(mer), 0.5, j < 0 ? 'rgba(40,22,6,' + (0.2 + 0.09 * -j) + ')' : 'rgba(255,248,220,' + (0.12 + 0.05 * j) + ')'); } // ribs, running the way it swells
    g.restore(); k.wire(body, 1, 1);
    var cy = -33.4 * s, rx = 14.2 * s, ry = 4 * s, crown = [], n = 11; for (i = 0; i < 4 * n; i++) { var a = i * TAU / (4 * n), sc = 1 + 0.07 * Math.cos(i * PI / 2); push(crown, M(rx * sc * Math.cos(a), cy + ry * sc * Math.sin(a))); }
    var cp = poly(crown, true), cc = M(0, cy - 0.6 * s), c1 = M(-rx, cy), c2 = M(rx, cy); k.cast(cp, 3, -0.6, 1.2, 0.55); g.fillStyle = k.lin(['#7A5A22', '#D6B25E', '#FBEFC0'], c1[0], c1[1], c2[0], c2[1]); g.fill(cp);
    for (i = 0; i < n; i++) { var ar = i * TAU / n + 0.14, t1 = M(rx * 0.97 * Math.cos(ar), cy + ry * 0.97 * Math.sin(ar)), ray = new Path2D(); ray.moveTo(cc[0], cc[1]); ray.lineTo(t1[0], t1[1]); k.hair(ray, 0.6, 'rgba(70,40,10,0.7)'); }
    k.wire(cp, 0.85, 1); k.bead(cc[0], cc[1], 1.2 * s, 1);
    var co = M(0, 1.2 * s); k.bead(co[0], co[1], 2.4 * s, 1); // the collar it sits on
  }
  function leaf(g, k, ctrl, width, n, seed) { // a poppy leaf in dark bronze: cut deep into pointed lobes along a rib, each lobe hooked forward with a tooth on its back, veined, engraved beside each vein
    var R = rng(seed), mid = spline(ctrl, 16), m = mid.length / 2, i, lobes = [[], []], p = new Path2D(), D = n + 0.7;
    function at(t) { var f = clamp(t, 0, 1) * (m - 1), a = Math.min(m - 2, Math.floor(f)), u = f - a, tx = mid[2 * a + 2] - mid[2 * a], ty = mid[2 * a + 3] - mid[2 * a + 1], l = Math.hypot(tx, ty) || 1; return [mid[2 * a] + tx * u, mid[2 * a + 1] + ty * u, tx / l, ty / l]; }
    [-1, 1].forEach(function (sd, w) { for (i = 0; i < n; i++) { var t = (i + 0.95 + (w ? 0.42 : 0)) / (D + 0.3), env = Math.pow(Math.sin(PI * Math.pow(t, 0.72)), 0.75), len = width * env * (0.8 + 0.34 * R()), q = at(t), s = at(t - 0.5 / D), fw = 0.5 + 0.24 * R(), nx = -q[3] * sd, ny = q[2] * sd;
      lobes[w].push({ sx: s[0] - s[3] * sd * len * 0.16, sy: s[1] + s[2] * sd * len * 0.16, tx: q[0] + (nx * Math.cos(fw) + q[2] * Math.sin(fw)) * len, ty: q[1] + (ny * Math.cos(fw) + q[3] * Math.sin(fw)) * len, mx: q[0], my: q[1], bx: -q[2], by: -q[3], len: len }); } });
    function back(c) { return [c.sx + (c.tx - c.sx) * 0.3 + c.bx * c.len * 0.2, c.sy + (c.ty - c.sy) * 0.3 + c.by * c.len * 0.2, c.sx + (c.tx - c.sx) * 0.5 + c.bx * c.len * 0.34, c.sy + (c.ty - c.sy) * 0.5 + c.by * c.len * 0.34, c.sx + (c.tx - c.sx) * 0.6 + c.bx * c.len * 0.14, c.sy + (c.ty - c.sy) * 0.6 + c.by * c.len * 0.14, c.sx + (c.tx - c.sx) * 0.82 + c.bx * c.len * 0.14, c.sy + (c.ty - c.sy) * 0.82 + c.by * c.len * 0.14]; } // the back of a lobe: out to a tooth, in to a notch, out again to the point
    var b = at(0), apex = at(1), c, e, nx2, ny2;
    p.moveTo(b[0], b[1]);
    for (i = 0; i < n; i++) { c = lobes[0][i]; e = back(c); p.lineTo(c.sx, c.sy); p.quadraticCurveTo(e[0], e[1], e[2], e[3]); p.lineTo(e[4], e[5]); p.quadraticCurveTo(e[6], e[7], c.tx, c.ty); nx2 = i < n - 1 ? lobes[0][i + 1].sx : apex[0]; ny2 = i < n - 1 ? lobes[0][i + 1].sy : apex[1]; p.quadraticCurveTo((c.tx + nx2) / 2 + c.bx * c.len * 0.16 + (c.mx - c.tx) * 0.16, (c.ty + ny2) / 2 + c.by * c.len * 0.16 + (c.my - c.ty) * 0.16, nx2, ny2); }
    for (i = n - 1; i >= 0; i--) { c = lobes[1][i]; e = back(c); nx2 = i < n - 1 ? lobes[1][i + 1].sx : apex[0]; ny2 = i < n - 1 ? lobes[1][i + 1].sy : apex[1]; p.quadraticCurveTo((c.tx + nx2) / 2 + c.bx * c.len * 0.16 + (c.mx - c.tx) * 0.16, (c.ty + ny2) / 2 + c.by * c.len * 0.16 + (c.my - c.ty) * 0.16, c.tx, c.ty); p.quadraticCurveTo(e[6], e[7], e[4], e[5]); p.lineTo(e[2], e[3]); p.quadraticCurveTo(e[0], e[1], c.sx, c.sy); }
    p.closePath();
    k.cast(p, 5, -1.4, 2, 0.5); g.fillStyle = k.lin(['#2A1C0A', '#5C4218', '#9A742E'], b[0], b[1], apex[0], apex[1]); g.fill(p);
    var low = lobes[0].reduce(function (a, q) { return a + q.tx; }, 0) < lobes[1].reduce(function (a, q) { return a + q.tx; }, 0) ? 0 : 1, half = new Path2D(), sh = lobes[low]; // the half turned from the light (which is on the right)
    half.moveTo(b[0], b[1]); sh.forEach(function (q) { half.lineTo(q.sx + (q.sx - q.mx), q.sy + (q.sy - q.my)); half.lineTo(q.tx + (q.tx - q.mx) * 0.4 + q.bx * q.len * 0.4, q.ty + (q.ty - q.my) * 0.4 + q.by * q.len * 0.4); half.lineTo(q.tx + (q.tx - q.mx) * 0.4, q.ty + (q.ty - q.my) * 0.4); }); half.lineTo(apex[0], apex[1]); for (i = m - 1; i >= 0; i--) half.lineTo(mid[2 * i], mid[2 * i + 1]); half.closePath();
    g.save(); g.clip(p); g.fillStyle = 'rgba(8,12,8,0.5)'; g.fill(half);
    [0, 1].forEach(function (w) { lobes[w].forEach(function (q) { var j, nj = w === low ? 3 : 5; for (j = 1; j <= nj; j++) { var h = new Path2D(), ox = q.bx * j * 2.1, oy = q.by * j * 2.1, f0 = 0.16 + 0.03 * j, f1 = 0.9 - j * 0.11; h.moveTo(q.mx + (q.tx - q.mx) * f0 + ox, q.my + (q.ty - q.my) * f0 + oy); h.lineTo(q.mx + (q.tx - q.mx) * f1 + ox, q.my + (q.ty - q.my) * f1 + oy); k.hair(h, 0.5, w === low ? 'rgba(206,196,130,0.2)' : 'rgba(236,226,160,' + (0.5 - j * 0.07) + ')'); } }); }); // lines engraved beside each vein: bright where the light falls, few and faint where it does not
    g.restore();
    [0, 1].forEach(function (w) { lobes[w].forEach(function (q) { var v = new Path2D(); v.moveTo(q.mx, q.my); v.quadraticCurveTo((q.mx + q.tx) / 2 + q.bx * q.len * 0.08, (q.my + q.ty) / 2 + q.by * q.len * 0.08, q.mx + (q.tx - q.mx) * 0.92, q.my + (q.ty - q.my) * 0.92); k.wire(v, 0.6, 0.85, true); }); });
    k.wire(poly(mid), 1, 1); k.wire(p, 0.9, 1);
  }

  function far(g, k, x, y, h, kind) { // a poppy a long way off: a hair of a stem and a head, plainer and dimmer the smaller it is
    var lean = Math.sin(x * 0.37) * h * 0.22, st = new Path2D(), hx = x + lean, hy = y - h, r = h * 0.2 + 1.2, a = clamp(0.45 + h / 60, 0, 1);
    st.moveTo(x, y + 2); st.quadraticCurveTo(x + lean * 0.1, y - h * 0.6, hx, hy); k.wire(st, 0.7, 0.7 * a, true);
    g.save(); g.globalAlpha = a;
    if (kind === 0) { var cup = new Path2D(), i; cup.moveTo(hx - r, hy - r * 0.9); cup.bezierCurveTo(hx - r * 1.05, hy + r * 0.5, hx + r * 1.05, hy + r * 0.5, hx + r, hy - r * 0.9); for (i = 1; i <= 3; i++) cup.quadraticCurveTo(hx + r - (i - 0.5) * r * 2 / 3, hy - r * (i === 2 ? 1.5 : 1.25), hx + r - i * r * 2 / 3, hy - r * 0.9); cup.closePath(); // a cup seen from the side, three petals at its rim
      g.fillStyle = k.lin(['#7A5620', '#E0BC66'], hx - r, hy, hx + r, hy); g.fill(cup); k.wire(cup, 0.5, 0.85, true); if (r > 3.4) { var v = new Path2D(); v.moveTo(hx, hy + r * 0.2); v.lineTo(hx - r * 0.3, hy - r * 0.9); v.moveTo(hx, hy + r * 0.2); v.lineTo(hx + r * 0.3, hy - r * 0.9); k.hair(v, 0.4, 'rgba(92,60,62,0.6)'); } }
    else if (kind === 1) { var b = new Path2D(), rr = r * 0.62; b.ellipse(hx, hy - rr, rr * 0.82, rr, 0, 0, TAU); g.fillStyle = '#B08A40'; g.fill(b); k.wire(b, 0.5, 0.85, true); var cr = new Path2D(); cr.moveTo(hx - rr * 1.15, hy - rr * 2.05); cr.lineTo(hx + rr * 1.15, hy - rr * 2.05); k.wire(cr, 0.8, 0.9, true); }
    else { var d = new Path2D(), r2 = r * 0.6; d.ellipse(hx + r2 * 0.7, hy + r2, r2 * 0.66, r2, -0.5, 0, TAU); g.fillStyle = '#7A5A22'; g.fill(d); k.wire(d, 0.5, 0.8, true); }
    g.restore();
  }
  function moth(g, k, x, y, rot, s) { // a moth come out at dusk: pearl and dusk-brown wings, an eye on each, a fringe of grains, feathered horns
    var M = mapper(x, y, rot, 1), R = rng(909), i, sd;
    function shape(pts) { var o = [], sp = spline(pts, 10), j; for (j = 0; j < sp.length; j += 2) push(o, M(sp[j] * s, sp[j + 1] * s)); return o; }
    [-1, 1].forEach(function (d) { // hind wings first, then the fore wings over them
      var hw = shape([3 * d, 2, 14 * d, 4, 25 * d, 13, 24 * d, 24, 15 * d, 29, 6 * d, 22, 3 * d, 12, 3 * d, 2]), hp = poly(hw, true), c0 = M(3 * d * s, 6 * s), c1 = M(24 * d * s, 26 * s);
      k.cast(hp, 4, -1, 1.6, 0.5); g.fillStyle = k.lin(['#9C8E86', '#E9E0CF', '#F6EFE0'], c0[0], c0[1], c1[0], c1[1]); g.fill(hp); g.save(); g.clip(hp);
      for (i = 0; i < 9; i++) { var a = 0.25 + i * 0.16, v = new Path2D(), q0 = M(3 * d * s, 5 * s), q1 = M((3 + 30 * Math.cos(a)) * d * s, (5 + 30 * Math.sin(a)) * s); v.moveTo(q0[0], q0[1]); v.lineTo(q1[0], q1[1]); k.hair(v, 0.5, 'rgba(92,64,60,0.42)'); }
      var band = shape([27 * d, 12, 26 * d, 25, 15 * d, 31, 5 * d, 23]); g.lineWidth = 5.5 * s; g.strokeStyle = 'rgba(54,34,44,0.55)'; g.stroke(poly(band)); g.restore(); // a dark band inside the margin
      var e = M(17 * d * s, 17.5 * s); g.fillStyle = '#2A1622'; g.beginPath(); g.arc(e[0], e[1], 2.9 * s, 0, TAU); g.fill(); k.wire(K.circle(e[0], e[1], 2.9 * s), 0.6, 0.95, true); k.pearl(e[0], e[1], 1.1 * s); k.wire(hp, 0.9, 1);
    });
    [-1, 1].forEach(function (d) {
      var fw = shape([3 * d, -7, 16 * d, -17, 31 * d, -25, 39 * d, -23, 36 * d, -10, 28 * d, 2, 16 * d, 5, 4 * d, 3, 3 * d, -7]), fp = poly(fw, true), c0 = M(3 * d * s, -4 * s), c1 = M(38 * d * s, -22 * s);
      k.cast(fp, 4, -1, 1.6, 0.5); g.fillStyle = k.lin(['#5E4A44', '#A08A74', '#D9C9A8', '#8A6E5A'], c0[0], c0[1], c1[0], c1[1]); g.fill(fp); g.save(); g.clip(fp);
      for (i = 0; i < 11; i++) { var a = -0.95 + i * 0.105, v = new Path2D(), q0 = M(3 * d * s, -4 * s), q1 = M((3 + 44 * Math.cos(a)) * d * s, (-4 + 44 * Math.sin(a)) * s); v.moveTo(q0[0], q0[1]); v.lineTo(q1[0], q1[1]); k.hair(v, 0.5, 'rgba(40,24,22,0.5)'); } // veins from the root of the wing
      [[13, 0.5, '#F3EAD6', 1.3], [22, 0.9, '#F3EAD6', 1.6], [29, 0.6, '#3A2430', 2.6]].forEach(function (b) { var ln = [], t; for (t = 0; t <= 12; t++) { var a = -1.25 + t * 0.14, r = b[0] + b[1] * Math.sin(t * 2.2); push(ln, M((3 + r * Math.cos(a)) * d * s, (-4 + r * Math.sin(a)) * s)); } g.lineWidth = b[3] * s; g.strokeStyle = b[2]; g.globalAlpha = 0.72; g.stroke(poly(ln)); g.globalAlpha = 1; }); // the bands across it, each one wavering
      g.restore();
      var e = M(24.5 * d * s, -11.5 * s); g.fillStyle = '#241420'; g.beginPath(); g.arc(e[0], e[1], 3.5 * s, 0, TAU); g.fill(); k.wire(K.circle(e[0], e[1], 3.5 * s), 0.7, 1, true); k.wire(K.circle(e[0], e[1], 2.1 * s), 0.5, 0.8, true); k.pearl(e[0], e[1], 1.2 * s);
      k.wire(fp, 0.95, 1);
      for (i = 0; i <= 8; i++) { var t2 = i / 8, mx = 39 - 3 * t2 - 8 * t2 * t2, my = -23 + 13 * t2 + 12 * t2 * t2, f = M(mx * d * s, my * s); k.bead(f[0] + d * 0.8, f[1], 0.95, 0.95); } // the fringe
      var an = [], t3; for (t3 = 0; t3 <= 10; t3++) { var u = t3 / 10; push(an, M((1.5 + 9 * u + 3 * u * u) * d * s, (-11 - 15 * u + 5 * u * u) * s)); } k.wire(poly(an), 0.7, 0.95, true);
      for (i = 2; i < an.length - 2; i += 2) { var b1 = new Path2D(); b1.moveTo(an[i], an[i + 1]); b1.lineTo(an[i] + d * 2.4 * s * Math.cos(rot) + 1.2 * s * Math.sin(rot), an[i + 1] + d * 2.4 * s * Math.sin(rot) - 1.2 * s * Math.cos(rot)); k.hair(b1, 0.45, 'rgba(232,196,122,0.85)'); } // feathered
    });
    var body = shape([0, -12, 3.2, -9, 3.6, -2, 2.9, 8, 1.6, 17, 0, 21, -1.6, 17, -2.9, 8, -3.6, -2, -3.2, -9, 0, -12]), bp = poly(body, true), bl = M(-4 * s, 0), br = M(4 * s, 0);
    k.cast(bp, 3, -0.6, 1.2, 0.55); g.fillStyle = k.lin(['#4A3626', '#B79A62', '#EAD9A6'], bl[0], bl[1], br[0], br[1]); g.fill(bp); g.save(); g.clip(bp);
    for (i = 0; i < 7; i++) { var sg = new Path2D(), l0 = M(-4 * s, (1 + i * 2.9) * s), l1 = M(4 * s, (1 + i * 2.9) * s); sg.moveTo(l0[0], l0[1]); sg.lineTo(l1[0], l1[1]); k.hair(sg, 0.55, 'rgba(50,30,14,0.7)'); }
    for (i = 0; i < 40; i++) { var f2 = M((R() - 0.5) * 6 * s, (-11 + R() * 10) * s); g.fillStyle = 'rgba(255,246,214,' + (0.3 + 0.4 * R()) + ')'; g.beginPath(); g.arc(f2[0], f2[1], 0.45, 0, TAU); g.fill(); } // the fur of the thorax, stippled
    g.restore(); k.wire(bp, 0.8, 1); var hd = M(0, -12.6 * s); k.bead(hd[0], hd[1], 1.9 * s, 1);
  }

  function poppies(g, k, f2) { // the near corner: two flowers open, one hanging its head, a bud, two seed heads, the field going on behind, and a moth on the far side
    var xs = [[430, 40, 0], [455, 30, 2], [478, 36, 1], [506, 27, 0], [527, 31, 0], [552, 22, 1], [574, 25, 0], [598, 18, 2], [617, 21, 0], [640, 15, 1], [659, 17, 0], [680, 12, 0], [698, 13, 1], [716, 10, 0], [846, 11, 0], [866, 14, 1]];
    xs.forEach(function (m) { far(g, k, m[0], f2(m[0]), m[1], m[2]); }); // the field goes on toward the Sun, smaller and plainer the farther it is
    leaf(g, k, [92, 1340, 58, 1288, 26, 1236, 6, 1178], 30, 5, 21);
    leaf(g, k, [118, 1340, 112, 1292, 122, 1246, 116, 1206], 24, 4, 22);
    stem(g, k, [22, 1340, 26, 1180, 36, 1030, 34, 884], 2.6, 1);
    stem(g, k, [60, 1340, 52, 1200, 56, 1050, 70, 932, 84, 892, 98, 893, 101, 907], 2.4, 2);
    stem(g, k, [128, 1340, 126, 1210, 134, 1090, 150, 992, 164, 950, 178, 941, 181, 953], 2.3, 3);
    stem(g, k, [96, 1340, 94, 1270, 88, 1202], 2.6, 5);
    stem(g, k, [206, 1340, 205, 1290, 204, 1240], 2.2, 6);
    stem(g, k, [160, 1340, 163, 1250, 164, 1180, 164, 1130], 3.2, 4);
    capsule(g, k, 34, 882, -PI / 2 - 0.05, 1.3);
    capsule(g, k, 204, 1238, -PI / 2 + 0.06, 0.9);
    bowl(g, k, 87, 1198, 70, -1.92, 71);
    bud(g, k, 181, 953, 1.2, 46, 31);
    bowl(g, k, 101, 907, 58, 1.12, 41, { open: 0.74, front: 0.9, stamen: [0.9, 1.14], shut: true, bulge: 0.3 });
    bowl(g, k, 164, 1128, 90, -1.3, 51); // kept left of x = 255 between y = 1040 and 1125: the first of the chart's four charms hangs just beyond (card.js CHARM)
    leaf(g, k, [136, 1340, 142, 1300, 138, 1262], 18, 3, 25);
    leaf(g, k, [156, 1340, 228, 1298, 318, 1276, 414, 1284], 36, 5, 24);
    var M = mapper(452, 1300, 0.25, 0.38); petal(g, k, M, { ang: 0, len: 34, half: 0.8, seed: 61, lit: 0.85, veins: 14 }); // one petal already fallen
    moth(g, k, 822, 986, -0.62, 1.08);
  }

  function dusk(src) {
    var c = canvasOf(W, H), g = c.getContext('2d'), k = Hand(g), R = rng(7), cw = Math.cos, bare = MAT.ground(src);
    g.imageSmoothingQuality = 'high'; g.drawImage(bare, 0, 0);
    var sunX = 772, sunY = 1284, sunR = 92, moonX = 722, moonY = 140, moonR = 74, sunAng = Math.atan2(sunY - moonY, (sunX + 420) - moonX); // the Sun has gone down to the right of where it shows: the horn of the Moon leans that way
    var sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, 'rgba(3,5,14,0.66)'); sky.addColorStop(0.5, 'rgba(3,5,14,0.4)'); sky.addColorStop(0.84, 'rgba(3,5,14,0.12)'); sky.addColorStop(1, 'rgba(3,5,14,0)'); g.fillStyle = sky; g.fillRect(0, 0, W, H); // the light is going: dark above
    var warm = g.createRadialGradient(sunX, sunY, 0, sunX, sunY, 0.9 * W); warm.addColorStop(0, 'rgba(255,170,90,0.4)'); warm.addColorStop(0.3, 'rgba(255,150,80,0.15)'); warm.addColorStop(1, 'rgba(255,150,80,0)'); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = warm; g.fillRect(0, 0, W, H); g.restore(); // and a last warmth low on the right
    var prl = g.createPattern(MAT.pearlTile(), 'repeat'), barePat = g.createPattern(bare, 'repeat'); try { prl.setTransform(new DOMMatrix().rotate(24).scale(1.2)); } catch (e) { /* an older browser lays the mosaic square: no harm */ }
    dust(g, R);
    // stars on their threads, hung at different lengths: those behind the clouds first
    [[40, 318, 9, 0], [118, 246, 6, 2], [318, 196, 7.5, 0], [386, 150, 5, 2], [548, 128, 6.5, 0], [596, 78, 4.5, 2], [856, 306, 8, 0]].forEach(function (m) { thread(g, k, m[0], -6, m[1], m[2], m[3], R); });
    moon(g, k, moonX, moonY, moonR, sunAng, prl);
    cloud(g, k, 468, 70, 196, 40, 31, prl, { drift: 2 });
    cloud(g, k, 196, 128, 336, 76, 12, prl, { drift: 3 });
    cloud(g, k, 618, 226, 268, 54, 55, prl, { drift: 3, lean: -0.2 });
    cloud(g, k, 86, 244, 150, 38, 77, prl, { drift: 2 });
    [[262, 232, 10, 1]].forEach(function (m) { thread(g, k, m[0], -6, m[1], m[2], m[3], R); }); // and one in front
    [[30, 60, 3.2], [300, 44, 2.6], [356, 250, 2.4], [560, 180, 2.8], [858, 190, 3], [16, 400, 2.6], [868, 420, 2.4], [24, 760, 2.8], [862, 800, 3], [846, 930, 2.2], [14, 560, 2.2]].forEach(function (m) { g.fillStyle = 'rgba(255,244,214,0.92)'; g.fill(K.star4(m[0], m[1], m[2] * 1.7, 0.2)); });
    // the land
    var f1 = function (x) { return 1252 - 20 * cw((x / W - 0.28) * TAU) - 7 * cw((x / W) * 3 * TAU + 1); }, f2 = function (x) { return 1292 + 13 * cw((x / W - 0.62) * TAU) + 4 * cw((x / W) * 4 * TAU); };
    setSun(g, k, sunX, sunY, sunR, R);
    bar(g, k, 792, 1226, 168, 8, prl); bar(g, k, 812, 1254, 130, 6, prl);
    hills(g, k, f1, -8, W + 8, barePat, 'rgba(4,5,12,0.58)', sunX, 9);
    hills(g, k, f2, -8, W + 8, barePat, 'rgba(4,5,12,0.7)', sunX, 6);
    poppies(g, k, f2);
    MAT.wheel(g, src);
    return c;
  }
  P.looks.dusk = dusk;
})(typeof window !== 'undefined' ? window : this);
