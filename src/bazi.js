/* Today's Sign: the embroidered face.
   Under the gold leaf of the chart card is a piece of dark brocade, and on it a person's four pillars, the ten-year
   pillars of their life and the pillars of this year, this month and today, worked in thread: couched gold for the
   frames, satin stitch for the characters, clouds and water at head and foot. The characters are laid stroke by
   stroke in the order a hand writes them (hanzi.js), each stroke filled with strands across it.
   Two layers are made, in the picture's own measure (880 by 1320): the cloth, and the stitching on clear ground. With
   them comes the order the needle goes in: a list of strokes, each a run of points, a width and a time, so the scene
   can show the stitching being laid. A pen stroke follows a line; a zigzag goes back and forth over a patch, the way
   satin stitch is worked. */
(function (root) {
  'use strict';
  var K = root.TSCard, E = root.TSEngine, PI = Math.PI, TAU = PI * 2, W = K.W, H = K.H, U = K.U;
  var HZ = root.TSHanzi || {}, HAN = '"Noto Serif SC","Songti SC",serif', CAPS = 'Cinzel,"Cormorant Garamond",serif';
  // a thread is three tones: its shade, its body, the light on it
  var T = { gold: ['#5A3C10', '#C39540', '#F8E0A0'], pale: ['#6E5A2C', '#D9BE7E', '#FFF1C8'], cream: ['#8F8566', '#ECE4CA', '#FFFDF0'], sage: ['#27443A', '#6C9682', '#BCDCCB'], plum: ['#3A1C36', '#80507A', '#D2A8CA'], teal: ['#0F3A40', '#2E7E84', '#9CD4D0'], rust: ['#4A1A10', '#A8482E', '#F0A888'] };
  var CLOTH = { wood: ['#06130E', '#0F2E22'], fire: ['#16070A', '#38131C'], earth: ['#120C06', '#2F2011'], metal: ['#0A0C13', '#1D2232'], water: ['#050A17', '#111E40'], none: ['#05110F', '#0E2A28'] };
  var PANEL = { wood: ['#0C2A1F', '#1A4A38'], fire: ['#2E0E18', '#521C2C'], earth: ['#2A1C0C', '#4A3418'], metal: ['#1C2234', '#343C58'], water: ['#0E1640', '#1E2A6A'] };
  function canvasOf(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function rng(seed) { var s = seed >>> 0 || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ---------- the order of work ---------- */
  function Rec() { this.list = []; }
  function mk(pts, w, t0, dur) { var len = [0], i; for (i = 2; i < pts.length; i += 2) len.push(len[len.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1])); return { pts: pts, len: len, w: w, t0: t0, dur: dur }; }
  Rec.prototype.pen = function (pts, w, t0, dur) { this.list.push(mk(pts, w, t0, dur)); };
  Rec.prototype.zig = function (x, y, w, h, t0, dur, pitch) { // back and forth on the slant, from the upper left corner to the lower right
    var pts = [], p = pitch || 7, n = Math.ceil((w + h) / p), i;
    for (i = 0; i <= n; i++) { var c = i * p, ax = x + Math.min(c, w), ay = y + Math.max(0, c - w), bx = x + Math.max(0, c - h), by = y + Math.min(c, h); if (i % 2) pts.push(ax, ay, bx, by); else pts.push(bx, by, ax, ay); }
    this.list.push(mk(pts, p * 1.8, t0, dur));
  };

  /* ---------- cloth: silk, with a pattern woven into it that only shows where the light catches ---------- */
  var RIB = null, TILE = {};
  function rib() { if (RIB) return RIB; var c = canvasOf(2, 3), g = c.getContext('2d'); g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(0, 0, 1, 3); g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(1, 0, 1, 3); g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, 2, 2, 1); RIB = c; return c; }
  function spiral(g, x, y, r, a0, dir, turns, inner) { var k, n = Math.round(18 * turns); for (k = 0; k <= n; k++) { var t = k / n, a = a0 + dir * t * turns * TAU, q = r * (1 - (1 - (inner || 0.12)) * t); if (k) g.lineTo(x + q * Math.cos(a), y + q * Math.sin(a)); else g.moveTo(x + q * Math.cos(a), y + q * Math.sin(a)); } }
  function tile(cell) { // the repeat: two cloud heads to a tile, the second dropped by half
    if (TILE[cell]) return TILE[cell];
    var c = canvasOf(cell, Math.round(cell * 1.24)), g = c.getContext('2d'), r = cell * 0.15, pass;
    function head(cx, cy) { g.beginPath(); spiral(g, cx - r * 0.95, cy + r * 0.2, r * 0.66, 0, 1, 1.5); g.stroke(); g.beginPath(); spiral(g, cx + r * 0.95, cy + r * 0.2, r * 0.66, PI, -1, 1.5); g.stroke(); g.beginPath(); spiral(g, cx, cy - r * 0.72, r * 0.6, PI / 2, 1, 1.4); g.stroke();
      g.beginPath(); g.moveTo(cx - r * 0.2, cy + r * 0.86); g.bezierCurveTo(cx + r * 0.7, cy + r * 1.5, cx - r * 0.9, cy + r * 1.9, cx + r * 0.3, cy + r * 2.5); g.stroke(); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (pass = 0; pass < 2; pass++) { g.save(); if (pass) { g.translate(1.2, 1.4); g.strokeStyle = 'rgba(0,0,0,0.16)'; g.lineWidth = 1.2; } else { g.strokeStyle = 'rgba(255,255,255,0.062)'; g.lineWidth = cell * 0.036; } head(cell * 0.26, cell * 0.3); head(cell * 0.76, cell * 0.92); g.restore(); }
    TILE[cell] = c; return c;
  }
  function weave(g, x, y, w, h, C, seed, cell) {
    var lg = g.createLinearGradient(x, y, x + w * 0.4, y + h), i;
    lg.addColorStop(0, C[1]); lg.addColorStop(0.45, C[0]); lg.addColorStop(1, C[1]); g.fillStyle = lg; g.fillRect(x, y, w, h);
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.save(); g.translate(x + (seed % 7) * 5, y + (seed % 5) * 7); g.fillStyle = g.createPattern(tile(cell || 104), 'repeat'); g.fillRect(-60, -60, w + 120, h + 120); g.restore();
    for (i = 0; i < 3; i++) { var d = (0.12 + i * 0.36 + (seed % 9) * 0.01) * (w + h), sg = g.createLinearGradient(x + d - h * 0.5, y, x + d - h * 0.5 + w * 0.5, y + w * 0.5); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.055)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(x, y, w, h); } // the sheen of silk, in broad bands on the slant
    g.fillStyle = g.createPattern(rib(), 'repeat'); g.fillRect(x, y, w, h);
    g.restore();
  }

  /* ---------- thread ---------- */
  function thread(g, p, w, C, a) { // one twisted thread laid along a path
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.globalAlpha = a === undefined ? 1 : a;
    g.save(); g.translate(0.9, 1.7); g.lineWidth = w + 1.2; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.stroke(p); g.restore();
    g.lineWidth = w; g.strokeStyle = C[0]; g.stroke(p);
    g.lineCap = 'butt'; g.setLineDash([w * 0.72, w * 0.5]); g.lineWidth = w * 0.84; g.strokeStyle = C[1]; g.stroke(p);
    g.setLineDash([w * 0.26, w * 0.96]); g.lineDashOffset = -w * 0.22; g.lineWidth = w * 0.4; g.strokeStyle = C[2]; g.stroke(p);
    g.restore();
  }
  function hatch(q, w, h, ang, k, seed) { // strands laid side by side: the look of satin stitch
    var R = rng(seed), d = Math.hypot(w, h), i; q.save(); q.translate(w / 2, h / 2); q.rotate(ang); q.lineWidth = 1.3;
    for (i = -d / 2; i < d / 2; i += 2.3) { var v = R(); q.strokeStyle = v < 0.5 ? 'rgba(0,0,0,' + (0.08 + 0.42 * v) * k + ')' : 'rgba(255,255,255,' + (0.04 + 0.4 * (v - 0.5)) * k + ')'; q.beginPath(); q.moveTo(-d / 2, i); q.lineTo(d / 2, i); q.stroke(); }
    q.restore();
  }
  function patch(g, x, y, w, h, draw, ang, k) { // something filled with stitches, raised a little off the cloth
    x = Math.floor(x); y = Math.floor(y); var c = canvasOf(w, h), q = c.getContext('2d'); q.translate(-x, -y); draw(q); q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalCompositeOperation = 'source-atop'; hatch(q, c.width, c.height, ang === undefined ? -PI / 4 : ang, k === undefined ? 1 : k, (x * 31 + y * 17) | 0);
    var lg = q.createLinearGradient(0, 0, c.width * 0.35, c.height); lg.addColorStop(0, 'rgba(255,255,255,0.2)'); lg.addColorStop(0.5, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(0,0,0,0.26)'); q.fillStyle = lg; q.fillRect(0, 0, c.width, c.height);
    g.save(); g.shadowColor = 'rgba(0,0,0,0.7)'; g.shadowBlur = 3.4; g.shadowOffsetX = 1; g.shadowOffsetY = 2.4; g.drawImage(c, x, y); g.restore();
  }
  function word(g, S, str, cx, cy, size, C, font, t0, dur, a) { // lettering in satin stitch
    g.font = size + 'px ' + font; var tw = g.measureText(str).width, bw = Math.ceil(tw + size * 0.3), bh = Math.ceil(size * 1.3), x = cx - bw / 2, y = cy - bh / 2;
    g.save(); g.globalAlpha = a === undefined ? 1 : a;
    patch(g, x, y, bw, bh, function (q) { q.font = size + 'px ' + font; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = C[1]; q.fillText(str, cx, cy + size * 0.04); }, -PI / 4, size > 60 ? 1 : 0.6);
    g.restore();
    if (S) S.zig(x, y, bw, bh, t0, dur, size > 60 ? 8 : 6);
  }
  // One character, stroke by stroke. The needle follows the middle of each stroke in the order of writing, so the
  // character grows the way it is written; t0 and dur: when its first stroke starts and how long the whole takes.
  function hanChar(g, S, ch, cx, cy, size, C, t0, dur, a) {
    var d = HZ[ch]; if (!d) { word(g, S, ch, cx, cy, size * 0.92, C, HAN, t0, dur, a); return; }
    var k = size / 1024 * 1.05, X = function (x) { return cx + (x - 512) * k; }, Y = function (y) { return cy - (y - 388) * k; }, tot = 0, at = t0, i, big = size > 60;
    var lens = d.m.map(function (m) { var L = 90; for (i = 2; i < m.length; i += 2) L += Math.hypot(m[i] - m[i - 2], m[i + 1] - m[i - 1]); tot += L; return L; });
    g.save(); g.globalAlpha = a === undefined ? 1 : a;
    d.s.forEach(function (path, n) {
      var m = d.m[n], ang = Math.atan2(-(m[m.length - 1] - m[1]), m[m.length - 2] - m[0]) + PI / 2, p = new Path2D(path), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, pad = size * 0.17, pts = [];
      for (i = 0; i < m.length; i += 2) { var px = X(m[i]), py = Y(m[i + 1]); pts.push(px, py); x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
      patch(g, x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad, function (q) { q.save(); q.translate(cx - 512 * k, cy + 388 * k); q.scale(k, -k); q.fillStyle = C[1]; q.fill(p); q.lineJoin = 'round'; q.lineWidth = big ? 22 : 30; q.strokeStyle = C[1]; q.stroke(p); q.restore(); }, ang, big ? 1 : 0.55);
      if (S && dur) { var sd = dur * lens[n] / tot; S.pen(pts, Math.max(9, size * 0.19), at, sd); at += sd; }
    });
    g.restore();
  }
  function han(g, S, str, cx, cy, size, C, t0, dur, a) { // a run of characters, centred; a comma is a small bead
    var chars = Array.from(str), adv = size * 1.04, w = 0, x, each = dur ? dur / chars.length : 0;
    chars.forEach(function (c) { w += c === '，' ? adv * 0.5 : adv; }); x = cx - w / 2;
    chars.forEach(function (c, n) { if (c === '，') { K.bead(g, x + adv * 0.2, cy + size * 0.3, size * 0.07, a === undefined ? 1 : a); x += adv * 0.5; return; } hanChar(g, S, c, x + adv / 2, cy, size, C, t0 + n * each, each, a); x += adv; });
    return w;
  }
  function rrPts(x, y, w, h, r) { // the points of a rounded rectangle, clockwise from the top
    var out = [], i, cs = [[x + w - r, y + r, -PI / 2], [x + w - r, y + h - r, 0], [x + r, y + h - r, PI / 2], [x + r, y + r, PI]];
    out.push(x + w / 2, y); cs.forEach(function (c) { for (i = 0; i <= 6; i++) { var a = c[2] + i * PI / 12; out.push(c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)); } }); out.push(x + w / 2, y); return out;
  }
  function pathOf(pts) { var p = new Path2D(), i; p.moveTo(pts[0], pts[1]); for (i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); return p; }
  function frame(g, S, x, y, w, h, r, C, tw, t0, dur, inner) { // a couched frame: one heavy thread, a finer one inside it
    var pts = rrPts(x, y, w, h, r); thread(g, pathOf(pts), tw, C);
    if (inner) thread(g, pathOf(rrPts(x + inner, y + inner, w - 2 * inner, h - 2 * inner, Math.max(2, r - inner))), tw * 0.56, C, 0.85);
    if (S) S.pen(pts, tw * 2 + (inner || 0) * 2 + 8, t0, dur);
  }
  function ringPts(x, y, rx, ry) { var out = [], i; for (i = 0; i <= 40; i++) out.push(x + rx * Math.cos(i * TAU / 40 - PI / 2), y + ry * Math.sin(i * TAU / 40 - PI / 2)); return out; }

  /* ---------- motifs ---------- */
  function trefoil(g, x, y, s, up) { // the little cloud-head knot at the head and foot of each panel
    var d = up ? -1 : 1, p = new Path2D();
    p.arc(x - s * 1.15, y, s * 0.72, 0, TAU); p.moveTo(x + s * 1.87, y); p.arc(x + s * 1.15, y, s * 0.72, 0, TAU); p.moveTo(x + s * 0.78, y + d * s * 1.0); p.arc(x, y + d * s * 1.0, s * 0.78, 0, TAU);
    thread(g, p, 2.3, T.gold); var c = new Path2D(); c.arc(x, y + d * s * 0.2, s * 0.36, 0, TAU); thread(g, c, 2, T.pale);
  }
  function knot(g, S, x, y, s, t0) { // the endless knot: four strands each way, joined in pairs at their ends
    var a = s * 0.26, b = s * 0.86, p = new Path2D(), k;
    function stad(cx, cy, hl, hw, alongU) { var q = new Path2D(); if (alongU) { q.moveTo(cx - hl, cy - hw); q.lineTo(cx + hl, cy - hw); q.arc(cx + hl, cy, hw, -PI / 2, PI / 2); q.lineTo(cx - hl, cy + hw); q.arc(cx - hl, cy, hw, PI / 2, PI * 1.5); } else { q.moveTo(cx + hw, cy - hl); q.lineTo(cx + hw, cy + hl); q.arc(cx, cy + hl, hw, 0, PI); q.lineTo(cx - hw, cy - hl); q.arc(cx, cy - hl, hw, PI, TAU); } q.closePath(); return q; }
    g.save(); g.translate(x, y); g.rotate(PI / 4);
    for (k = -1; k <= 1; k += 2) { thread(g, stad(0, k * a, b, a / 2, true), 2.6, T.gold); }
    for (k = -1; k <= 1; k += 2) { thread(g, stad(k * a, 0, b, a / 2, false), 2.6, T.pale); }
    g.restore();
    p.arc(x, y - s * 1.52, s * 0.2, 0, TAU); thread(g, p, 2.3, T.gold);
    var drop = new Path2D(); drop.moveTo(x, y + s * 1.3); drop.lineTo(x, y + s * 1.72); thread(g, drop, 2.2, T.gold);
    patch(g, x - s * 0.3, y + s * 1.7, s * 0.6, s * 0.75, function (q) { q.fillStyle = T.gold[1]; q.beginPath(); q.moveTo(x, y + s * 1.74); q.bezierCurveTo(x + s * 0.3, y + s * 2.0, x + s * 0.18, y + s * 2.36, x, y + s * 2.4); q.bezierCurveTo(x - s * 0.18, y + s * 2.36, x - s * 0.3, y + s * 2.0, x, y + s * 1.74); q.fill(); }, PI / 2, 0.8);
    if (S) S.zig(x - s * 1.5, y - s * 1.8, s * 3, s * 4.3, t0, 0.55, 9);
  }
  // A cloud in couched gold: lobes that overlap like scales, each a coil of fine gold thread on a little darker silk,
  // and tails of three threads that part and close as they trail away.
  var CLOUD = { big: [[-3.3, 0.9, 1.35], [-1.7, -0.35, 1.9], [0.5, -1.1, 2.5], [2.9, -0.3, 2.0], [4.7, 0.8, 1.3], [1.3, 1.1, 1.75], [-0.7, 1.3, 1.4]], small: [[-1.7, 0.35, 1.15], [0, -0.35, 1.6], [1.75, 0.3, 1.2]] };
  function tail(g, x0, y0, x1, y1, bend, n) { // from the cloud out to a fine point, ending in a curl
    var k, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
    for (k = 0; k < n; k++) { var o = (k - (n - 1) / 2) * 0.5 * U, p = new Path2D(); p.moveTo(x0 + nx * o, y0 + ny * o); p.bezierCurveTo(x0 + dx * 0.35 + nx * (bend + o), y0 + dy * 0.35 + ny * (bend + o), x0 + dx * 0.7 - nx * (bend * 0.7 - o * 0.4), y0 + dy * 0.7 - ny * (bend * 0.7 - o * 0.4), x1, y1); thread(g, p, k === (n - 1) / 2 ? 1.9 : 1.4, k % 2 ? T.pale : T.gold, 0.95); }
    var c = new Path2D(), d = bend > 0 ? 1 : -1, a0 = Math.atan2(dy, dx) - d * PI / 2; spiral(c, x1 - 0.95 * U * Math.cos(a0), y1 - 0.95 * U * Math.sin(a0), 0.95 * U, a0, d, 1.5, 0.1); thread(g, c, 1.5, T.gold);
  }
  function cloud(g, S, x, y, s, flip, body, t0, dur, lobes) {
    var f = flip ? -1 : 1, L = lobes || CLOUD.big, minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    L.forEach(function (lb, i) {
      var cx = x + f * lb[0] * s, cy = y + lb[1] * s, r = lb[2] * s, turns = r > 3.4 * U ? 3.4 : r > 2.4 * U ? 2.7 : 2.1, rim = new Path2D(), coil = new Path2D();
      minx = Math.min(minx, cx - r); maxx = Math.max(maxx, cx + r); miny = Math.min(miny, cy - r); maxy = Math.max(maxy, cy + r);
      g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 5; g.shadowOffsetY = 2; var rg = g.createRadialGradient(cx - r * 0.3, cy - r * 0.45, r * 0.05, cx, cy, r); rg.addColorStop(0, body[1]); rg.addColorStop(1, body[0]); g.fillStyle = rg; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.restore();
      rim.arc(cx, cy, r, 0, TAU); thread(g, rim, 2, T.gold);
      spiral(coil, cx, cy, r * 0.78, PI * 0.7 + i, f * (i % 2 ? -1 : 1), turns, 0.07); thread(g, coil, 1.45, i % 3 === 1 ? T.pale : T.gold);
    });
    if (S) S.zig(minx - 4, miny - 4, maxx - minx + 8, maxy - miny + 8, t0, dur, 10);
  }
  // Water at the foot: rows of scales, each a fan of arcs in gold thread, and over them long ribbons that curl into crests.
  function water(g, S, y, t0) {
    var R = 3.7 * U, rows = 4, j, i, x0 = 4.3 * U, x1 = W - 4.3 * U, yb = y + 2.2 * U;
    g.save(); g.beginPath(); g.rect(x0, y - R * 1.2, x1 - x0, H - 4.3 * U - (y - R * 1.2)); g.clip();
    for (j = 0; j < rows; j++) for (i = -1; i * R * 2 < W + R * 2; i++) {
      var cx = i * R * 2 + (j % 2 ? R : 0) + 0.6 * U, cy = yb + j * R * 0.52, lg = g.createLinearGradient(cx, cy - R, cx, cy), k;
      lg.addColorStop(0, j % 2 ? '#1D5A66' : '#17485A'); lg.addColorStop(1, '#081C28'); g.fillStyle = lg; g.beginPath(); g.arc(cx, cy, R, PI, TAU); g.closePath(); g.fill();
      for (k = 0; k < 4; k++) { var p = new Path2D(); p.arc(cx, cy, R * (1 - k * 0.235), PI, TAU); thread(g, p, k ? 1.25 : 1.9, k % 2 ? T.pale : T.gold, k ? 0.85 : 1); }
    }
    g.restore();
    if (S) S.zig(x0, y - R, x1 - x0, H - 4.3 * U - y + R, t0 + 0.2, 0.6, 12);
    function at(bi, k, x) { var t = (x - x0) / (x1 - x0); return y - 2.2 * U - bi * 1.5 * U + k * 0.5 * U * (0.45 + 0.55 * Math.sin(t * 6.1 + bi * 1.9 + k * 0.3)) + Math.sin(t * TAU * (1.6 + bi * 0.5) + bi * 2.4) * 1.05 * U - 1.6 * U * Math.pow(Math.abs(2 * t - 1), 2.6); }
    [0, 1].forEach(function (bi) {
      var k, pen = [];
      for (k = 0; k < 5; k++) { var p = new Path2D(), x, first = true; for (x = x0; x <= x1 + 1; x += 6) { var yy = at(bi, k, x); if (first) { p.moveTo(x, yy); first = false; } else p.lineTo(x, yy); if (k === 2) pen.push(x, yy); } thread(g, p, k % 2 ? 1.2 : 1.7, k % 2 ? (bi ? T.sage : T.teal) : k === 2 ? T.pale : T.gold, 0.95); }
      if (S) S.pen(pen, 4 * U, t0 + bi * 0.12, 0.55);
    });
    [0.2, 0.36, 0.64, 0.8].forEach(function (t, i) { var x = x0 + t * (x1 - x0), d = t < 0.5 ? 1 : -1, yy = at(1, 0, x), c = new Path2D(); spiral(c, x + d * 0.4 * U, yy - 1.45 * U, 1.4 * U, PI / 2, d, 1.6, 0.1); thread(g, c, 1.7, i % 2 ? T.pale : T.gold); K.bead(g, x + d * 2.4 * U, yy - 3.2 * U, 0.26 * U, 1); K.bead(g, x + d * 3.5 * U, yy - 2.3 * U, 0.18 * U, 1); });
  }
  function crest(g, x, y, s, f) { // a wave standing up in a corner and curling over, with its spray
    var k, n = 3;
    for (k = 0; k < n; k++) { var q = 1 - k * 0.17, p = new Path2D(); p.moveTo(x - f * (5.6 - k * 0.9) * s, y); p.bezierCurveTo(x - f * 2.2 * s, y - 0.4 * s, x - f * (1.9 - k * 0.3) * s, y - 4.6 * s * q, x + f * 0.9 * s, y - 6.3 * s * q);
      spiral(p, x + f * 0.9 * s, y - (6.3 * q - 2.1 * q) * s, 2.1 * s * q, -PI / 2, f, 1.45, 0.1); thread(g, p, k ? 1.4 : 2.1, k === 1 ? T.pale : T.gold); }
    [[2.6, -7.6, 0.3], [3.9, -6.4, 0.22], [4.7, -4.8, 0.17], [1.1, -8.3, 0.2], [5.1, -3.2, 0.13]].forEach(function (b) { K.bead(g, x + f * b[0] * s, y + b[1] * s, b[2] * U * 1.2, 1); });
  }
  function corner(g, x, y, sx, sy) { // the flourish inside each corner of the border
    var k; for (k = 0; k < 2; k++) { var q = 1 - k * 0.3, p = new Path2D(); p.moveTo(x + sx * 9.4 * U * q, y + sy * 1.1 * U); p.bezierCurveTo(x + sx * 4.4 * U * q, y + sy * 1.3 * U, x + sx * 1.3 * U, y + sy * 4.4 * U * q, x + sx * 1.1 * U, y + sy * 9.4 * U * q); thread(g, p, k ? 1.3 : 1.9, k ? T.pale : T.gold); }
    [[9.4, 1.1, sx * sy > 0 ? 1 : -1, sy > 0 ? PI / 2 : -PI / 2], [1.1, 9.4, sx * sy > 0 ? -1 : 1, sx > 0 ? 0 : PI]].forEach(function (e) { var c = new Path2D(), ex = x + sx * e[0] * U, ey = y + sy * e[1] * U; spiral(c, ex + Math.cos(e[3]) * 1.1 * U, ey + Math.sin(e[3]) * 1.1 * U, 1.1 * U, e[3] + PI, e[2], 1.5, 0.1); thread(g, c, 1.5, T.gold); });
    var d = new Path2D(); spiral(d, x + sx * 3.6 * U, y + sy * 3.6 * U, 1.25 * U, 0, sx * sy, 2, 0.08); thread(g, d, 1.5, T.pale); K.bead(g, x + sx * 5.9 * U, y + sy * 5.9 * U, 0.3 * U, 1);
  }

  /* ---------- the face ---------- */
  var BAKED = {}, kept = 0;
  var PX = 8.3 * U, PGAP = 1.5 * U, PW = (W - 2 * PX - 3 * PGAP) / 4, PY = 30 * U, PH = 58.5 * U;
  var LY = 96 * U, LH = 15.6 * U, LGAP = 0.85 * U, LW = (W - 2 * PX - 7 * LGAP) / 8, FY = 122.6 * U, FR = 6.2 * U, FDX = 20.5 * U;
  function zh(p) { return [E.STEMS[p.stem].zh, E.BRANCHES[p.branch].zh]; }
  // o: { ground, pillars {year, month, day, hour or null}, luck { list [{pillar, age, year}], cur } or null, flow [{zh, en, pillar}], en (small Latin labels too), fonts }
  function bake(o) {
    var key = JSON.stringify([o.ground, o.pillars, o.luck && [o.luck.cur, o.luck.list.map(function (l) { return [l.pillar.idx, Math.round(l.age * 10)]; })], o.flow.map(function (f) { return [f.zh, f.pillar.idx]; }), o.en, o.fonts]);
    if (BAKED[key]) return BAKED[key];
    var C = CLOTH[o.ground] || CLOTH.none, cloth = canvasOf(W, H), cg = cloth.getContext('2d'), st = canvasOf(W, H), g = st.getContext('2d'), S = new Rec(), zones = [], i;
    // the cloth, with a panel of richer brocade for each pillar
    weave(cg, 0, 0, W, H, C, 11, 104);
    var names = ['year', 'month', 'day', 'hour'], LAB = ['年', '月', '日', '时'], LAB_EN = ['YEAR', 'MONTH', 'DAY', 'HOUR'];
    names.forEach(function (n, k) { var p = o.pillars[n], x = PX + k * (PW + PGAP), el = p ? E.STEMS[p.stem].el : null; weave(cg, x, PY, PW, PH, el ? PANEL[el] : [C[0], C[1]], 40 + k * 7, 78); var sh = cg.createLinearGradient(x, PY, x + PW, PY); sh.addColorStop(0, 'rgba(0,0,0,0.3)'); sh.addColorStop(0.12, 'rgba(0,0,0,0)'); sh.addColorStop(0.88, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.3)'); cg.fillStyle = sh; cg.fillRect(x, PY, PW, PH); });
    K.finish(cloth);
    // border
    frame(g, S, 3 * U, 3 * U, W - 6 * U, H - 6 * U, 2.2 * U, T.gold, 3, 0, 0.6, 0.95 * U);
    // head: the knot, with clouds of gold thread piled toward the two corners
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (c) { corner(g, c[0] > 0 ? 4.3 * U : W - 4.3 * U, c[1] > 0 ? 4.3 * U : H - 4.3 * U, c[0], c[1]); });
    var BODY = [['#0A1E26', '#1E5058'], ['#1C0F24', '#4A2E58']];
    [0, 1].forEach(function (m) { var f = m ? -1 : 1, X = function (u) { return m ? W - u * U : u * U; };
      tail(g, X(22), 13.4 * U, X(39.5), 9.2 * U, f * 1.6 * U * (m ? -1 : 1), 3); tail(g, X(21), 15.6 * U, X(37), 18.8 * U, -f * 1.4 * U * (m ? -1 : 1), 3); tail(g, X(12), 19.4 * U, X(24.5), 24.6 * U, -f * 1.2 * U * (m ? -1 : 1), 3);
      cloud(g, S, X(30.5), 21.2 * U, 1.05 * U, !!m, BODY[m], 0.5 + m * 0.08, 0.3, CLOUD.small);
      cloud(g, S, X(15.2), 12.6 * U, 1.9 * U, !!m, BODY[m], 0.3 + m * 0.1, 0.5, CLOUD.big);
      cloud(g, S, X(9.6), 22.2 * U, 1.2 * U, !!m, BODY[1 - m], 0.46 + m * 0.08, 0.3, CLOUD.small); });
    knot(g, S, W / 2, 12.4 * U, 5.6 * U, 0.2);
    S.pen([4 * U, 8 * U, W / 2, 20 * U, W - 4 * U, 8 * U], 13 * U, 0.55, 0.4);
    // the four pillars
    names.forEach(function (n, k) {
      var p = o.pillars[n], x = PX + k * (PW + PGAP), cx = x + PW / 2, t0 = 0.6 + k * 0.1, tc = 0.95 + k * 0.3;
      frame(g, S, x, PY, PW, PH, 1.5 * U, T.gold, 2.9, t0, 0.5, 0.85 * U);
      trefoil(g, cx, PY - 0.2 * U, 1.05 * U, true); trefoil(g, cx, PY + PH + 0.2 * U, 1.05 * U, false);
      hanChar(g, S, LAB[k], cx, PY + 7.2 * U, 5.2 * U, T.pale, tc, 0.18);
      if (o.en) word(g, null, LAB_EN[k], cx, PY + 11.9 * U, 1.75 * U, T.gold, CAPS, 0, 0, 0.9);
      if (p) {
        var z = zh(p), y1 = PY + 24.6 * U, y2 = PY + 44.6 * U;
        if (n === 'day') { var rp = ringPts(cx, y1 + 0.2 * U, 8.3 * U, 9.3 * U); thread(g, pathOf(rp), 2.4, T.gold); S.pen(rp, 16, tc + 1.2, 0.3); }
        hanChar(g, S, z[0], cx, y1, 14.2 * U, T.cream, tc + 0.2, 0.5); hanChar(g, S, z[1], cx, y2, 14.2 * U, T.cream, tc + 0.72, 0.5);
      } else { han(g, S, '未填', cx, PY + 34 * U, 4.4 * U, T.pale, tc + 0.2, 0.3, 0.55); if (o.en) word(g, null, 'NOT GIVEN', cx, PY + 39.4 * U, 1.6 * U, T.gold, CAPS, 0, 0, 0.6); }
      zones.push({ kind: 'pillar', index: k, x: x, y: PY, w: PW, h: PH });
    });
    // the ten-year pillars
    var head = function (zhs, en, y, t0) { // a small heading between two hair-lines
      var hs = 3.4 * U, wz = Array.from(zhs).length * hs * 1.04, we = 0, tw; if (o.en) { g.font = 1.7 * U + 'px ' + CAPS; we = g.measureText(en).width; } tw = wz + (o.en ? 1.4 * U + we : 0); var x0 = W / 2 - tw / 2;
      han(g, S, zhs, x0 + wz / 2, y, hs, T.pale, t0, 0.2); if (o.en) word(g, null, en, x0 + wz + 1.4 * U + we / 2, y + 0.25 * U, 1.7 * U, T.gold, CAPS, 0, 0, 0.9);
      [-1, 1].forEach(function (sd) { var p = new Path2D(), xa = W / 2 + sd * (tw / 2 + 2.2 * U), xb = W / 2 + sd * (W / 2 - PX - 0.6 * U); p.moveTo(xa, y); p.lineTo(xb, y); thread(g, p, 1.5, T.gold, 0.8); }); S.pen([PX, y, W / 2 - tw / 2 - U, y], 2 * U, t0, 0.2); S.pen([W - PX, y, W / 2 + tw / 2 + U, y], 2 * U, t0, 0.2); if (o.en) S.zig(x0 + wz, y - 2 * U, we + 3 * U, 4 * U, t0 + 0.1, 0.15, 6); };
    head('大运', 'TEN-YEAR PILLARS', LY - 3.3 * U, 2.25);
    if (o.luck) o.luck.list.forEach(function (l, j) {
      var x = PX + j * (LW + LGAP), cx = x + LW / 2, cur = j === o.luck.cur, z = zh(l.pillar), t0 = 2.4 + j * 0.08;
      if (cur) { g.save(); g.globalAlpha = 0.9; patch(g, x + 0.5 * U, LY + 0.5 * U, LW - U, LH - U, function (q) { q.fillStyle = PANEL[E.STEMS[l.pillar.stem].el][1]; q.fillRect(x, LY, LW, LH); }, PI / 2, 0.5); g.restore(); }
      frame(g, null, x, LY, LW, LH, 1 * U, cur ? T.pale : T.gold, cur ? 2.6 : 1.7, 0, 0, cur ? 0.6 * U : 0);
      hanChar(g, null, z[0], cx, LY + 3.7 * U, 4.5 * U, T.cream, 0, 0, cur ? 1 : 0.74); hanChar(g, null, z[1], cx, LY + 8.4 * U, 4.5 * U, T.cream, 0, 0, cur ? 1 : 0.74);
      word(g, null, String(l.year), cx, LY + 12.9 * U, 1.78 * U, cur ? T.pale : T.gold, CAPS, 0, 0, cur ? 1 : 0.85);
      if (cur) { g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 3; g.shadowOffsetY = 1.5; g.fillStyle = K.goldFill(g, cx - U, LY - 2.4 * U, cx + U, LY); g.fill(K.star4(cx, LY - 1.15 * U, 1.1 * U, 0.24)); g.restore(); }
      S.zig(x - 2, LY - 2.6 * U, LW + 4, LH + 3.2 * U, t0, 0.3, 9);
      zones.push({ kind: 'luck', index: j, x: x, y: LY, w: LW, h: LH });
    });
    else { han(g, S, '填上性别，才排得出大运', W / 2, LY + 6.4 * U, 3.2 * U, T.pale, 2.3, 0.7, 0.7); if (o.en) word(g, null, 'ADD YOUR SEX TO SEE THESE', W / 2, LY + 10.6 * U, 1.7 * U, T.gold, CAPS, 0, 0, 0.7); }
    // this year, this month, today
    o.flow.forEach(function (f, j) {
      var cx = W / 2 + (j - 1) * FDX, z = zh(f.pillar), t0 = 2.95 + j * 0.13, rp = ringPts(cx, FY, FR, FR);
      thread(g, pathOf(rp), 2.7, T.gold); thread(g, pathOf(ringPts(cx, FY, FR - 0.8 * U, FR - 0.8 * U)), 1.4, T.pale, 0.8);
      hanChar(g, null, z[0], cx - 2.25 * U, FY, 4.3 * U, T.cream); hanChar(g, null, z[1], cx + 2.25 * U, FY, 4.3 * U, T.cream);
      han(g, null, f.zh, cx, FY - FR - 2.6 * U, 3 * U, T.pale); if (o.en) word(g, null, f.en, cx, FY + FR + 1.9 * U, 1.55 * U, T.gold, CAPS, 0, 0, 0.9);
      S.zig(cx - FR - 4, FY - FR - 4.6 * U, 2 * FR + 8, 2 * FR + 7.6 * U, t0, 0.32, 9);
      zones.push({ kind: 'flow', index: j, x: cx - FR, y: FY - FR, w: 2 * FR, h: 2 * FR });
      if (j < 2) { var p = new Path2D(); p.moveTo(cx + FR + 1.2 * U, FY); p.lineTo(cx + FDX - FR - 1.2 * U, FY); thread(g, p, 1.4, T.gold, 0.7); K.bead(g, cx + FDX / 2, FY, 0.34 * U, 1); }
    });
    // foot: water, and a cloud in each corner
    water(g, S, 138.6 * U, 3.2);
    crest(g, 10.4 * U, 138.2 * U, 1.15 * U, 1); crest(g, W - 10.4 * U, 138.2 * U, 1.15 * U, -1);
    S.pen([6 * U, 142 * U, 6 * U, 128 * U], 13 * U, 3.45, 0.25); S.pen([W - 6 * U, 142 * U, W - 6 * U, 128 * U], 13 * U, 3.5, 0.25);
    var total = 0; S.list.forEach(function (s) { total = Math.max(total, s.t0 + s.dur); });
    if (++kept > 3) { BAKED = {}; kept = 1; }
    return (BAKED[key] = { cloth: cloth, stitch: st, strokes: S.list, total: total, zones: zones });
  }
  function zoneAt(b, x, y) { for (var i = 0; i < b.zones.length; i++) { var z = b.zones[i]; if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) return z; } return null; }

  /* ---------- the needle at work: a mask that grows as the strokes are laid ---------- */
  var MS = 0.5;
  function Work(b) { this.b = b; this.mask = canvasOf(W * MS, H * MS); this.done = new Float32Array(b.strokes.length); this.k = -1; this.heads = []; }
  Work.prototype.to = function (k) { // bring the work up to k seconds; returns where the needle is now
    var g = this.mask.getContext('2d'), L = this.b.strokes, i, heads = [];
    if (k < this.k) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.mask.width, this.mask.height); for (i = 0; i < this.done.length; i++) this.done[i] = 0; }
    g.setTransform(MS, 0, 0, MS, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#fff';
    for (i = 0; i < L.length; i++) {
      var s = L[i], p0 = this.done[i], p1 = Math.min(1, Math.max(0, (k - s.t0) / s.dur)); if (p1 <= p0) continue;
      var tot = s.len[s.len.length - 1], a = p0 * tot, b = p1 * tot, j = 1, n = s.len.length, f;
      while (j < n - 1 && s.len[j] < a) j++;
      f = (a - s.len[j - 1]) / Math.max(1e-6, s.len[j] - s.len[j - 1]); var x = s.pts[2 * j - 2] + (s.pts[2 * j] - s.pts[2 * j - 2]) * f, y = s.pts[2 * j - 1] + (s.pts[2 * j + 1] - s.pts[2 * j - 1]) * f;
      g.lineWidth = s.w; g.beginPath(); g.moveTo(x, y);
      while (j < n && s.len[j] <= b) { x = s.pts[2 * j]; y = s.pts[2 * j + 1]; g.lineTo(x, y); j++; }
      if (j < n) { f = (b - s.len[j - 1]) / Math.max(1e-6, s.len[j] - s.len[j - 1]); x = s.pts[2 * j - 2] + (s.pts[2 * j] - s.pts[2 * j - 2]) * f; y = s.pts[2 * j - 1] + (s.pts[2 * j + 1] - s.pts[2 * j - 1]) * f; g.lineTo(x, y); }
      g.stroke(); this.done[i] = p1; if (p1 < 1) heads.push([x, y]);
    }
    this.k = k; this.heads = heads; return heads;
  }
  function needle(g, x, y, t) { // the needle and the light on it
    var a = -0.9 + 0.25 * Math.sin(t * 31), L = 5.6 * U, c = Math.cos(a), s = Math.sin(a);
    var rg = g.createRadialGradient(x, y, 0, x, y, 3.4 * U); rg.addColorStop(0, 'rgba(255,244,210,0.75)'); rg.addColorStop(0.3, 'rgba(255,226,150,0.28)'); rg.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, 3.4 * U, 0, TAU); g.fill();
    g.save(); g.lineCap = 'round'; g.lineWidth = 2.6; g.strokeStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.moveTo(x + 1.5, y + 2.5); g.lineTo(x + L * c + 1.5, y + L * s + 2.5); g.stroke();
    var lg = g.createLinearGradient(x, y, x + L * c, y + L * s); lg.addColorStop(0, '#FFFFFF'); lg.addColorStop(0.6, '#C9CED6'); lg.addColorStop(1, '#F6DC9A'); g.lineWidth = 2; g.strokeStyle = lg; g.beginPath(); g.moveTo(x, y); g.lineTo(x + L * c, y + L * s); g.stroke(); g.restore();
  }
  root.TSBazi = { bake: bake, zoneAt: zoneAt, Work: Work, needle: needle, MS: MS, T: T, CLOTH: CLOTH };
})(typeof window !== 'undefined' ? window : this);
