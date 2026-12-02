/* Today's Sign: stained glass.
   A window is a list of flat panes with lead between them. Nothing is blurred to make it glow: a pane is brighter
   the nearer it sits to the light, and the steps between panes do the rest. Each pane is then cut by a straight
   facet or two, hatched on its shaded side and seeded with grain, so no two pieces of glass are alike.
   The window keeps one shape (a rose over five lancets) and changes its glass: the ground takes the colour of your
   own element, the accents take today's. The five lancets are the five elements, each a small picture of itself. */
(function (root) {
  'use strict';
  var PI = Math.PI, TAU = PI * 2;
  var W = 280, H = 492, SPRING = 242, ARC = W, APEX = SPRING - Math.sqrt(ARC * ARC - (ARC - W / 2) * (ARC - W / 2));
  var WHEEL = { x: 140, y: 164, r: 112 }, TOP = { x: 140, y: 30, r: 12.5 };
  var LAN = { x0: 8, w: 50, gap: 3.5, top: 290, bottom: 484, spring: 40, arc: 45 };
  var LEAD = '#0D0A0C', STONE = '#090D11', GILT = '#DDB96E', WIRE = '#E8C47A';

  /* ---------- small helpers ---------- */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function hex(c) { c = c.replace('#', ''); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function canvasOf(w, h) { var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; }
  function lattice(ix, iy, s) { var h = Math.imul(ix * 374761393 + iy * 668265263 + s * 1274126177, 1103515245); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function noise(x, y, s) { // slow drift between 0 and 1, the same everywhere it is asked
    var ix = Math.floor(x), iy = Math.floor(y), fx = smooth(x - ix), fy = smooth(y - iy);
    return lerp(lerp(lattice(ix, iy, s), lattice(ix + 1, iy, s), fx), lerp(lattice(ix, iy + 1, s), lattice(ix + 1, iy + 1, s), fx), fy);
  }

  /* ---------- glass colours ---------- */
  // Five steps each, from glass with no light behind it to glass with the light straight through.
  // Every ramp climbs by about the same amount per step, so a window keeps its shape whichever colours it is given.
  var RAMP = {
    wood: ['#092A28', '#11584A', '#2B9A61', '#A6D85B', '#F9F7BD'], fire: ['#2B0A19', '#751627', '#D5412E', '#FF9C4B', '#FFF0B6'],
    earth: ['#2B1A0B', '#6E4116', '#CB8C2A', '#F5CB5C', '#FFF7CE'], metal: ['#1B1D30', '#474C74', '#8C94C0', '#CBCAE6', '#FBFAFF'],
    water: ['#0A1239', '#173B8C', '#2F80D8', '#8ECDF3', '#F1FBFF'], none: ['#0A2529', '#14545A', '#2A9892', '#9CDDC1', '#F5FCD9'],
    lilac: ['#211840', '#55398A', '#9976CC', '#D3B8EF', '#F8EDFF'], teal: ['#0A2A30', '#145B5F', '#2EA098', '#8CDCC8', '#E8FFF3'],
    blue: ['#0D1D40', '#1E4088', '#3F7ACE', '#9DC6F1', '#ECF6FF'], gold: ['#2E2008', '#7C5B14', '#D8A83A', '#F7DB83', '#FFF9D8'],
    rose: ['#2E0D1F', '#7C2442', '#DA5B6C', '#F8ABA2', '#FFEFE2'], slate: ['#141C2A', '#2F4460', '#5F86A8', '#A9C9DE', '#EEF7FC'],
    lime: ['#16290A', '#3F6414', '#8DB52C', '#D4E669', '#FBFBC8'], pearl: ['#2A2A3C', '#77768C', '#C9C5CF', '#F4EEDD', '#FFFDF2'],
    night: ['#070B1E', '#0F1738', '#1C2A5C', '#33478A', '#5C74B8']
  };
  var COUNTER = { wood: 'lilac', fire: 'teal', earth: 'blue', metal: 'gold', water: 'rose', none: 'gold' };
  // A ground is never one colour of glass: it drifts toward two neighbours as it crosses the window.
  var FAMILY = { wood: ['teal', 'lime'], fire: ['rose', 'earth'], earth: ['gold', 'fire'], metal: ['slate', 'lilac'], water: ['teal', 'lilac'], none: ['wood', 'blue'], gold: ['earth', 'lime'], lilac: ['rose', 'blue'], teal: ['wood', 'blue'], blue: ['teal', 'lilac'], rose: ['fire', 'lilac'] };
  var RGB = {}; Object.keys(RAMP).forEach(function (k) { RGB[k] = RAMP[k].map(hex); });
  function ramp(name, b) {
    var r = RGB[name] || RGB.none, x = clamp(b, 0, 1) * 4, i = Math.min(3, Math.floor(x)), t = x - i, p = r[i], q = r[i + 1];
    return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
  }
  function glass(name, b, n1, n2) { // the ramp, pulled toward its neighbours by two slow drifts
    var c = ramp(name, b), f = FAMILY[name];
    if (!f) return c;
    var w1 = smooth((n1 - 0.45) / 0.4) * 0.62, w2 = smooth((n2 - 0.5) / 0.38) * 0.5, a = ramp(f[0], b), d = ramp(f[1], b);
    c = [lerp(c[0], a[0], w1), lerp(c[1], a[1], w1), lerp(c[2], a[2], w1)];
    return [lerp(c[0], d[0], w2), lerp(c[1], d[1], w2), lerp(c[2], d[2], w2)];
  }

  /* ---------- geometry ---------- */
  function arc(cx, cy, r, a0, a1, out, step) { // points along an arc, both ends included
    var n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * r / (step || 3)));
    for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; out.push(cx + r * Math.cos(a), cy + r * Math.sin(a)); }
    return out;
  }
  function sector(cx, cy, r0, r1, a0, a1) { var p = arc(cx, cy, r1, a0, a1, []); return arc(cx, cy, r0, a1, a0, p); }
  function disc(cx, cy, r, n) { var p = []; n = n || 40; for (var i = 0; i < n; i++) p.push(cx + r * Math.cos(TAU * i / n), cy + r * Math.sin(TAU * i / n)); return p; }
  function pathOf(p) { var d = new Path2D(); d.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) d.lineTo(p[i], p[i + 1]); d.closePath(); return d; }
  function measure(p) { // area and centre
    var a = 0, cx = 0, cy = 0, n = p.length;
    for (var i = 0; i < n; i += 2) { var x0 = p[i], y0 = p[i + 1], x1 = p[(i + 2) % n], y1 = p[(i + 3) % n], f = x0 * y1 - x1 * y0; a += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f; }
    if (Math.abs(a) < 1e-6) return { a: 0, x: p[0], y: p[1] };
    return { a: Math.abs(a / 2), x: cx / (3 * a), y: cy / (3 * a) };
  }
  function halfPlane(p, px, py, nx, ny) { // keep the side where (q - p) . n <= 0
    var out = [], n = p.length;
    for (var i = 0; i < n; i += 2) {
      var ax = p[i], ay = p[i + 1], bx = p[(i + 2) % n], by = p[(i + 3) % n], da = (ax - px) * nx + (ay - py) * ny, db = (bx - px) * nx + (by - py) * ny;
      if (da <= 0) out.push(ax, ay);
      if ((da < 0 && db > 0) || (da > 0 && db < 0)) { var t = da / (da - db); out.push(ax + (bx - ax) * t, ay + (by - ay) * t); }
    }
    return out;
  }
  function voronoi(sites) { // one cell per site, by cutting a box with the bisector of every near neighbour; site[2] is how far to look
    return sites.map(function (s, i) {
      var reach = s[2], p = [s[0] - reach, s[1] - reach, s[0] + reach, s[1] - reach, s[0] + reach, s[1] + reach, s[0] - reach, s[1] + reach];
      for (var j = 0; j < sites.length && p.length >= 6; j++) {
        if (j === i) continue; var t = sites[j], dx = t[0] - s[0], dy = t[1] - s[1];
        if (dx * dx + dy * dy > 4 * reach * reach) continue;
        p = halfPlane(p, (s[0] + t[0]) / 2, (s[1] + t[1]) / 2, dx, dy);
      }
      return p;
    });
  }
  function pointed(x, top, w, bottom, spring, rad, step) { // a pointed arch standing on straight sides
    var p = [x, bottom, x, top + spring], up = Math.sqrt(rad * rad - (rad - w / 2) * (rad - w / 2));
    arc(x + rad, top + spring, rad, -PI, Math.atan2(-up, w / 2 - rad), p, step || 2.5);
    arc(x + w - rad, top + spring, rad, Math.atan2(-up, rad - w / 2), 0, p, step || 2.5);
    p.push(x + w, bottom); return p;
  }
  function outline() { return pointed(0, APEX, W, H, SPRING - APEX, ARC, 4); }
  function lanX(i) { return LAN.x0 + i * (LAN.w + LAN.gap); }
  function lancet(i) { return pointed(lanX(i), LAN.top, LAN.w, LAN.bottom, LAN.spring, LAN.arc); }
  function inArch(x, y, m) { // inside the head of the window, at least m from its stone
    if (y > SPRING) return x > m && x < W - m;
    var r = ARC - m, a = x - ARC, b = x - (W - ARC), c = y - SPRING; return a * a + c * c < r * r && b * b + c * c < r * r;
  }
  function almond(x0, y0, x1, y1, w, side) { // half a leaf: out along a bow on one side, back along the midrib
    var p = [], n = 8, dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy), nx = -dy / len * side, ny = dx / len * side;
    for (var i = 0; i <= n; i++) { var t = i / n, k = Math.pow(Math.sin(PI * t), 0.85) * w * (1.15 - 0.3 * t); p.push(x0 + dx * t + nx * k, y0 + dy * t + ny * k); }
    return p;
  }
  function tear(cx, tip, w, bottom, lean) { // a flame or a drop: its point at "tip", its round end at "bottom", leaning as it rises
    var p = [], n = 30, h = bottom - tip;
    for (var i = 0; i < n; i++) { var t = i / n * TAU, yn = (1 - Math.cos(t)) / 2; p.push(cx + w / 0.726 * Math.sin(t) * Math.pow(Math.sin(t / 2), 1.3) + (lean || 0) * (1 - yn) * (1 - yn), tip + h * yn); }
    return p;
  }
  function star4(cx, cy, r, waist, rot) { var p = []; for (var i = 0; i < 8; i++) { var a = (rot || 0) + PI / 4 * i - PI / 2, q = i % 2 ? r * (waist || 0.3) : r; p.push(cx + q * Math.cos(a), cy + q * Math.sin(a)); } return p; }
  function burst(cx, cy, r0, r1, n, rot) { var p = []; for (var i = 0; i < n * 2; i++) { var a = (rot || 0) + PI * i / n, q = i % 2 ? r0 : r1; p.push(cx + q * Math.cos(a), cy + q * Math.sin(a)); } return p; }
  function band(x0, x1, top, bot, n) { // the piece between two curves, each given as y for x
    var p = [], i; n = n || 14;
    for (i = 0; i <= n; i++) { var x = x0 + (x1 - x0) * i / n; p.push(x, top(x)); }
    for (i = n; i >= 0; i--) { x = x0 + (x1 - x0) * i / n; p.push(x, bot(x)); }
    return p;
  }
  function shift(p, dx, dy) { var q = []; for (var i = 0; i < p.length; i += 2) q.push(p[i] + dx, p[i + 1] + dy); return q; }

  /* ---------- building a window ---------- */
  // role says how the pane takes light; ramp says which glass it is ('g' ground, 'a' accent, 'c' counter, or a named ramp).
  // A pane marked "over" lies on top of what was laid before it, and hides their lead.
  function pane(win, pts, role, rampName, b, extra) {
    var m = measure(pts); if (m.a < 0.5) return null;
    var o = { pts: pts, path: pathOf(pts), x: m.x, y: m.y, a: m.a, role: role, ramp: rampName, b: b, j: win.rnd(), j2: win.rnd(), n1: noise(m.x / 70, m.y / 70, 3), n2: noise(m.x / 95 + 9, m.y / 95 + 4, 11) };
    if (extra) for (var k in extra) o[k] = extra[k];
    win.panes.push(o); return o;
  }
  function came(win, pts, w, clip) { win.panes.push({ line: pts, w: w, clip: clip }); }
  function field(win, rnd) { // the glory round the rose: scales that lengthen and widen as they leave it
    var sites = [], cx = WHEEL.x, cy = WHEEL.y, n = 78, du = TAU / n, dv = du * 5.2, v0 = Math.log(WHEEL.r - 16);
    for (var j = 0; j < 24; j++) {
      var r = Math.exp(v0 + (j + 0.55) * dv / 2); if (r > 430) break;
      for (var i = 0; i < n; i++) {
        var a = (i + (j % 2) * 0.5 + (rnd() - 0.5) * 0.22) * du, rr = r * (1 + (rnd() - 0.5) * 0.07), x = cx + rr * Math.cos(a), y = cy + rr * Math.sin(a);
        if (x < -40 || x > W + 40 || y < -30 || y > LAN.top + LAN.spring + 30) continue;
        sites.push([x, y, Math.max(34, rr * 0.36), rr]);
      }
    }
    var cells = voronoi(sites);
    for (var k = 0; k < cells.length; k++) {
      var odd = rnd() < 0.1;
      pane(win, cells[k], 'field', odd ? 'c' : 'g', odd ? 0.5 : 0.3, { d: sites[k][3] - WHEEL.r, clip: 'field' });
    }
    // a few stars set into it
    [[-90, 152, 5], [-63, 138, 4.2], [-117, 138, 4.2], [-48, 131, 3], [-132, 131, 3], [142, 168, 4.6], [38, 168, 4.6], [128, 150, 3], [52, 150, 3], [90, 124, 3.4]].forEach(function (s) {
      var a = s[0] * PI / 180, x = cx + s[1] * Math.cos(a), y = cy + s[1] * Math.sin(a);
      if (!inArch(x, y, 9 + s[2])) return;
      if (Math.abs(x - TOP.x) < TOP.r + 8 && Math.abs(y - TOP.y) < TOP.r + 8) return;
      pane(win, star4(x, y, s[2] * 1.5, 0.3), 'star', 'a', 0.96, { over: true, clip: 'field' });
    });
  }
  function frameBars(win) {
    win.bars.push({ pts: disc(TOP.x, TOP.y, TOP.r, 36), w: 2.4, close: true, gilt: 1 });
    win.bars.push({ pts: disc(WHEEL.x, WHEEL.y, WHEEL.r - 2, 90), w: 4.4, close: true, gilt: 1 });
    for (var i = 0; i < 5; i++) win.bars.push({ pts: lancet(i), w: 3, close: true, gilt: 1 });
    win.bars.push({ pts: outline(), w: 12, close: true, gilt: 2 });
  }
  function topRoundel(win) {
    var x = TOP.x, y = TOP.y, r = TOP.r;
    pane(win, disc(x, y, r, 30), 'trim', 'g', 0.3, { over: true });
    pane(win, burst(x, y, r * 0.42, r - 1.6, 8, PI / 8), 'trim', 'c', 0.62, { over: true });
    pane(win, star4(x, y, r - 1.4, 0.3), 'star', 'a', 0.96, { over: true });
  }
  var EL = ['wood', 'fire', 'earth', 'metal', 'water'];
  // Five small pictures. x runs 0..50 across a lancet, y runs 0 (its point) to 194 (its foot).
  var SCENES = [
    function (P, C) { // wood: a vine climbing, leaf by leaf
      var w = LAN.w, h = LAN.bottom - LAN.top, edge = [58, 86, 114, 142, 168], stem = function (y) { return 25 + 6.5 * Math.sin((y - 46) / 44); };
      for (var k = 0; k <= edge.length; k++) (function (k) {
        var t = k ? edge[k - 1] : -4, b = k < edge.length ? edge[k] : h + 4, s = k % 2 ? 5 : -5;
        P(band(-2, w + 2, function (x) { return t + s * (x / w - 0.5); }, function (x) { return b - s * (x / w - 0.5); }, 2), 0.2 + 0.12 * (k % 2), k % 3 === 1 ? 'teal' : null);
      })(k);
      var line = []; for (var y = h; y >= 50; y -= 6) line.push(stem(y), y); C(line, 1.7);
      [178, 160, 141, 122, 104, 87, 71, 57].forEach(function (y, i) {
        var s = i % 2 ? 1 : -1, k = 1 - i * 0.065, x = stem(y), tx = x + s * 17 * k, ty = y - 15 * k;
        P(almond(x, y, tx, ty, 5.6 * k, s), 0.96, i % 3 === 2 ? 'lime' : null, true); P(almond(x, y, tx, ty, 5.6 * k, -s), 0.7, null, true);
      });
      P(tear(stem(50), 40, 3.4, 51, 0), 1, 'lime', true);
    },
    function (P) { // fire: one flame inside another
      var w = LAN.w, h = LAN.bottom - LAN.top, edge = [70, 104, 138, 168];
      for (var k = 0; k <= edge.length; k++) (function (k) {
        var t = k ? edge[k - 1] : -4, b = k < edge.length ? edge[k] : h + 4, s = k % 2 ? -7 : 7;
        P(band(-2, w + 2, function (x) { return t + s * (x / w - 0.5); }, function (x) { return b - s * (x / w - 0.5); }, 2), 0.18 + 0.1 * (k % 2), k % 2 ? 'rose' : null);
      })(k);
      P(tear(9, 132, 6.5, 190, -5), 0.5, null, true); P(tear(42, 146, 5.5, 190, 5), 0.46, null, true);
      P(tear(25, 50, 21, 198, 9), 0.58, null, true); P(tear(25, 86, 15, 198, -7), 0.76, 'earth', true);
      P(tear(25, 120, 10, 198, 5), 0.9, 'gold', true); P(tear(25, 150, 5.4, 198, -2), 1, 'gold', true);
      [[13, 70, 2.6], [38, 60, 2], [35, 92, 2.3], [11, 104, 1.8]].forEach(function (s) { P(star4(s[0], s[1], s[2] * 1.7, 0.42), 0.98, 'gold', true); });
    },
    function (P) { // earth: a sun over two peaks, and the layers under them
      var w = LAN.w, h = LAN.bottom - LAN.top;
      P([-2, -4, w + 2, -4, w + 2, 74, -2, 62], 0.34); P([-2, 62, w + 2, 74, w + 2, 132, -2, 132], 0.46, 'gold');
      P(burst(33, 70, 10.5, 15, 8, 0), 0.78, 'gold', true); P(disc(33, 70, 8.5, 24), 1, 'gold', true);
      P([-2, 136, 6, 110, 17, 86, 27, 108, 30, 136], 0.6, null, true); P([17, 86, 27, 108, 30, 136, 22, 136, 15, 104], 0.4, null, true); P([17, 86, 13.4, 94, 17.5, 92, 20.8, 94], 1, 'pearl', true);
      P([24, 136, 38, 98, w + 2, 124, w + 2, 136], 0.52, 'fire', true); P([38, 98, 34.6, 107, 38.6, 105, 41.6, 106], 1, 'pearl', true);
      var base = [128, 142, 154, 165, 177, h + 4], tone = [0.78, 0.5, 0.9, 0.42, 0.62], kind = [null, 'fire', 'gold', null, 'fire'];
      for (var k = 0; k < 5; k++) (function (k) {
        var f = 0.9 + k * 0.23, ph = k * 1.7;
        P(band(-2, w + 2, function (x) { return base[k] + 3.2 * Math.sin(x / w * TAU * f + ph); }, function (x) { return k === 4 ? base[5] : base[k + 1] + 3.2 * Math.sin(x / w * TAU * (f + 0.23) + ph + 1.7); }, 16), tone[k], kind[k], true);
      })(k);
    },
    function (P) { // metal: crystals, each with a lit face and a face in shadow
      var w = LAN.w, h = LAN.bottom - LAN.top, edge = [62, 96, 130, 162];
      for (var k = 0; k <= edge.length; k++) (function (k) {
        var t = k ? edge[k - 1] : -4, b = k < edge.length ? edge[k] : h + 4;
        P(band(-2, w + 2, function (x) { return t + 16 * (x / w - 0.5); }, function (x) { return b + 16 * (x / w - 0.5); }, 2), 0.18 + 0.1 * (k % 2), k % 2 ? 'slate' : null);
      })(k);
      var shard = function (x, wd, top, lean, tone) {
        var b = h + 4, l = x - wd / 2, r = x + wd / 2, tx = x + lean, sh = top + wd * 0.9;
        P([l, b, l + lean * 0.5, sh, tx, top, tx - wd * 0.08, b], tone, null, true); P([tx - wd * 0.08, b, tx, top, r + lean * 0.5, sh, r, b], tone - 0.3, 'slate', true);
        P([l + lean * 0.5, sh, tx, top, tx - wd * 0.2 + lean * 0.4, sh + wd * 0.5], Math.min(1, tone + 0.12), 'gold', true);
      };
      shard(10, 13, 104, -4, 0.7); shard(40, 13, 88, 4, 0.74); shard(25, 18, 52, 1, 0.94); shard(16, 9.5, 146, -2, 0.86); shard(34, 9.5, 134, 2.5, 0.9);
      P(star4(26, 49, 7, 0.26), 1, 'gold', true);
    },
    function (P, C) { // water: drops above, wave over wave below
      var w = LAN.w, h = LAN.bottom - LAN.top, edge = [64, 96];
      for (var k = 0; k <= edge.length; k++) (function (k) {
        var t = k ? edge[k - 1] : -4, b = k < edge.length ? edge[k] : 132, s = k % 2 ? 6 : -6;
        P(band(-2, w + 2, function (x) { return t + s * (x / w - 0.5); }, function (x) { return b - s * (x / w - 0.5); }, 2), 0.2 + 0.1 * (k % 2), k === 1 ? 'teal' : null);
      })(k);
      [[13, 58, 3, 10], [38, 66, 3.4, 12], [10, 96, 2.6, 9], [41, 104, 2.6, 9]].forEach(function (d) { P(tear(d[0], d[1] - d[3], d[2], d[1] + d[3] * 0.4, 0), 0.82, null, true); });
      P(tear(25, 62, 8.5, 106, 0), 0.74, null, true); P(tear(23.5, 78, 4.6, 102, 0), 1, 'teal', true);
      var base = [118, 132, 146, 160, 174, h + 4], tone = [0.98, 0.56, 0.84, 0.42, 0.7], kind = ['pearl', null, 'teal', null, null];
      for (k = 0; k < 5; k++) (function (k) {
        var lam = 17 + k * 2.5, ph = k * 6.5;
        P(band(-2, w + 2, function (x) { return base[k] - 6.5 * Math.abs(Math.sin(PI * (x + ph) / lam)); }, function (x) { return k === 4 ? base[5] : base[k + 1] - 6.5 * Math.abs(Math.sin(PI * (x + ph + 6.5) / (lam + 2.5))); }, 26), tone[k], kind[k], true);
      })(k);
    }
  ];
  function lancets(win) {
    for (var i = 0; i < 5; i++) (function (i) {
      var X = lanX(i), Y = LAN.top, clip = 'lan' + i;
      var P = function (pts, b, kind, over) { return pane(win, shift(pts, X, Y), 'lan', kind || EL[i], b, { lan: i, clip: clip, over: !!over }); };
      var C = function (pts, wd) { came(win, shift(pts, X, Y), wd, clip); };
      SCENES[i](P, C);
      pane(win, disc(X + 25, Y + 27, 9.2, 26), 'label', EL[i], 0.84, { lan: i, clip: clip, over: true });
      win.lans.push({ i: i, x: X, y: Y, w: LAN.w, h: LAN.bottom - LAN.top, cx: X + 25, cy: Y + 27 });
    })(i);
  }
  function beads(win, r0, r1, n, extra) {
    for (var i = 0; i < n; i++) pane(win, sector(WHEEL.x, WHEEL.y, r0, r1, TAU * i / n, TAU * (i + 1) / n), 'bead', i % 2 ? 'g' : 'a', i % 2 ? 0.26 : 0.82, extra);
  }
  function petal(cx, cy, am, half, r0, r1, r2) { // a lancet lying along a ray: straight to r1, then drawn in to a point at r2
    var p = arc(cx, cy, r0, am - half, am + half, [], 2), n = 9, k;
    for (k = 0; k <= n; k++) { var th = PI / 3 * k / n; p.push(cx + (r1 + (r2 - r1) * Math.sin(th) / Math.sin(PI / 3)) * Math.cos(am + half * (2 * Math.cos(th) - 1)), cy + (r1 + (r2 - r1) * Math.sin(th) / Math.sin(PI / 3)) * Math.sin(am + half * (2 * Math.cos(th) - 1))); }
    for (k = n - 1; k >= 0; k--) { th = PI / 3 * k / n; p.push(cx + (r1 + (r2 - r1) * Math.sin(th) / Math.sin(PI / 3)) * Math.cos(am - half * (2 * Math.cos(th) - 1)), cy + (r1 + (r2 - r1) * Math.sin(th) / Math.sin(PI / 3)) * Math.sin(am - half * (2 * Math.cos(th) - 1))); }
    return p;
  }
  // The chart: twelve signs on the rim, twelve petals for the houses, the Moon in the middle.
  function rose(win, lon0) {
    var cx = WHEEL.x, cy = WHEEL.y, A = function (deg) { return PI - (deg - lon0) * PI / 180; }, step = PI / 6;
    for (var i = 0; i < 12; i++) {
      var a1 = A(i * 30), a0 = a1 - step, am = (a0 + a1) / 2;
      pane(win, sector(cx, cy, 88, 108, a0, a1), 'sign', 'g', i % 2 ? 0.36 : 0.44, { sign: i });
      win.signs.push({ i: i, a0: a0, a1: a1, x: cx + 98 * Math.cos(am), y: cy + 98 * Math.sin(am) });
      for (var t = 1; t < 3; t++) came(win, [cx + 104.5 * Math.cos(a0 + step * t / 3), cy + 104.5 * Math.sin(a0 + step * t / 3), cx + 108 * Math.cos(a0 + step * t / 3), cy + 108 * Math.sin(a0 + step * t / 3)], 0.7);
      pane(win, sector(cx, cy, 56, 83, a0, am), 'spandrel', 'c', 0.46); pane(win, sector(cx, cy, 56, 83, am, a1), 'spandrel', 'c', 0.54);
    }
    for (i = 0; i < 12; i++) {
      a1 = A(i * 30); a0 = a1 - step; am = (a0 + a1) / 2;
      pane(win, petal(cx, cy, am, step / 2, 34, 60, 81), 'petal', 'g', 0.62, { sign: i, over: true });
      pane(win, petal(cx, cy, am, step / 2 * 0.56, 41, 57, 72), 'eye', 'g', 0.9, { sign: i, over: true });
      pane(win, disc(cx + 49 * Math.cos(am), cy + 49 * Math.sin(am), 2.7, 14), 'pip', 'a', 1, { sign: i, over: true });
      pane(win, disc(cx + 75.5 * Math.cos(a1), cy + 75.5 * Math.sin(a1), 4.8, 18), 'oculus', 'a', 0.82, { over: true });
    }
    beads(win, 83, 88, 60); beads(win, 29.5, 34, 24, { over: true });
    win.core = { x: cx, y: cy, r: 29 };
  }
  // A picture window: rays behind, a burst of light in the middle of them, the picture on top.
  function rays(win, rnd) {
    var cx = WHEEL.x, cy = WHEEL.y, n = 24, off = rnd() * TAU, cut = [];
    for (var i = 0; i <= n; i++) cut.push(78 + rnd() * 9);
    for (i = 0; i < n; i++) {
      var a0 = off + TAU * i / n, a1 = off + TAU * (i + 1) / n, c0 = cut[i], c1 = cut[(i + 1) % n];
      pane(win, [cx, cy, cx + c0 * Math.cos(a0), cy + c0 * Math.sin(a0), cx + c1 * Math.cos(a1), cy + c1 * Math.sin(a1)], 'rayIn', 'a', i % 2 ? 0.6 : 0.5);
      var out = [cx + c0 * Math.cos(a0), cy + c0 * Math.sin(a0)]; arc(cx, cy, 100, a0, a1, out); out.push(cx + c1 * Math.cos(a1), cy + c1 * Math.sin(a1));
      pane(win, out, 'rayOut', i % 6 === 2 ? 'c' : 'a', i % 2 ? 0.32 : 0.42);
    }
    pane(win, burst(cx, cy, 52, 76, 18, off), 'aura', 'a', 0.62, { over: true });
    pane(win, burst(cx, cy, 50, 64, 18, off + PI / 18), 'aura', 'a', 0.72, { over: true });
    pane(win, disc(cx, cy, 52, 44), 'aura', 'a', 0.8, { over: true });
    beads(win, 100, 108, 60);
    win.pic = { x: cx, y: cy, r: 100 };
  }
  var BUILT = {};
  function build(kind, lon0) {
    var key = kind + '|' + (lon0 || 0);
    if (BUILT[key]) return BUILT[key];
    var win = { kind: kind, key: key, w: W, h: H, panes: [], bars: [], signs: [], lans: [], rnd: rng(hash(key)), layers: {} }, rnd = rng(hash('field' + kind));
    field(win, rnd);
    if (kind === 'chart') rose(win, lon0 || 0); else rays(win, rnd);
    topRoundel(win); lancets(win); frameBars(win);
    win.out = pathOf(outline());
    var f = new Path2D(); f.rect(-2, -2, W + 4, H + 4); f.moveTo(WHEEL.x + WHEEL.r - 2, WHEEL.y); f.arc(WHEEL.x, WHEEL.y, WHEEL.r - 2, 0, TAU); // even-odd: the window without its rose and its lancets
    win.clips = { field: f };
    for (var i = 0; i < 5; i++) { var l = lancet(i); win.clips['lan' + i] = pathOf(l); f.moveTo(l[0], l[1]); for (var k = 2; k < l.length; k += 2) f.lineTo(l[k], l[k + 1]); f.closePath(); }
    BUILT[key] = win; return win;
  }

  /* ---------- the six moods: one small window each ---------- */
  var CAP = { w: 64, h: 136, spring: 46, arc: 58 };
  function crescent(cx, cy, r, k, rot) { // a moon lit to the fraction k, turned by rot
    var p = [], n = 16, i, f, c = Math.cos(rot), s = Math.sin(rot), q = function (x, y) { p.push(cx + x * c - y * s, cy + x * s + y * c); };
    for (i = 0; i <= n; i++) { f = -PI / 2 + PI * i / n; q(r * Math.cos(f), r * Math.sin(f)); }
    for (i = n; i >= 0; i--) { f = -PI / 2 + PI * i / n; q(r * (1 - 2 * k) * Math.cos(f), r * Math.sin(f)); }
    return p;
  }
  var MOOD = {
    great: { ramp: 'gold', counter: 'fire', draw: function (P) {
      P([-2, -4, 66, -4, 66, 58, -2, 46], 0.3); P([-2, 46, 66, 58, 66, 98, -2, 104], 0.42, 'fire'); P([-2, 104, 66, 98, 66, 140, -2, 140], 0.3, 'earth');
      P(burst(32, 64, 19, 30, 12, 0), 0.8, null, true); P(burst(32, 64, 15, 22, 12, PI / 12), 0.94, null, true); P(disc(32, 64, 14, 30), 1, null, true);
      P(band(-2, 66, function (x) { return 112 + 4 * Math.sin(x / 11); }, function () { return 140; }, 14), 0.56, 'earth', true);
    } },
    calm: { ramp: 'teal', counter: 'blue', draw: function (P) {
      P([-2, -4, 66, -4, 66, 50, -2, 60], 0.26, 'blue'); P([-2, 60, 66, 50, 66, 92, -2, 92], 0.36);
      P(crescent(34, 56, 15, 0.3, -0.5), 1, 'pearl', true); P(star4(16, 40, 4.4, 0.3), 0.96, 'pearl', true); P(star4(47, 82, 3, 0.3), 0.9, 'pearl', true);
      [92, 104, 116, 128].forEach(function (y, k) { P(band(-2, 66, function (x) { return y + 1.6 * Math.sin(x / 9 + k * 2); }, function (x) { return k === 3 ? 140 : y + 12 + 1.6 * Math.sin(x / 9 + k * 2 + 2); }, 14), [0.62, 0.44, 0.56, 0.36][k], k % 2 ? 'blue' : null, true); });
      P([26, 98, 32, 95, 38, 98, 32, 101], 1, 'pearl', true); P([29, 110, 33, 108, 37, 110, 33, 112], 0.9, 'pearl', true);
    } },
    tired: { ramp: 'lilac', counter: 'blue', draw: function (P) {
      P([-2, -4, 66, -4, 66, 48, -2, 62], 0.24, 'blue'); P([-2, 62, 66, 48, 66, 100, -2, 92], 0.34); P([-2, 92, 66, 100, 66, 140, -2, 140], 0.26, 'blue');
      P(crescent(30, 84, 16, 0.26, PI * 0.62), 0.96, 'pearl', true);
      P(star4(44, 34, 5.4, 0.3), 0.98, 'pearl', true); P(star4(36, 52, 3.8, 0.3), 0.86, 'pearl', true); P(star4(46, 64, 2.6, 0.3), 0.74, 'pearl', true);
      P(band(-2, 66, function (x) { return 116 - 7 * Math.sin(x / 21); }, function () { return 140; }, 14), 0.42, null, true);
    } },
    low: { ramp: 'slate', counter: 'blue', draw: function (P) {
      P([-2, -4, 66, -4, 66, 56, -2, 44], 0.3); P([-2, 44, 66, 56, 66, 104, -2, 104], 0.22, 'blue'); P([-2, 104, 66, 104, 66, 140, -2, 140], 0.3);
      P([12, 62, 52, 62, 52, 50, 12, 50], 0.86, 'pearl', true); P(disc(20, 52, 10, 20), 0.86, 'pearl', true); P(disc(33, 44, 13, 24), 0.98, 'pearl', true); P(disc(46, 52, 9, 20), 0.8, 'pearl', true);
      [[18, 78], [32, 84], [46, 76], [25, 100], [40, 98]].forEach(function (d) { P(tear(d[0], d[1] - 8, 2.8, d[1] + 4, 0), 0.86, 'water', true); });
      P(band(-2, 66, function (x) { return 120 + 2 * Math.sin(x / 8); }, function () { return 140; }, 14), 0.5, 'water', true);
    } },
    restless: { ramp: 'fire', counter: 'gold', draw: function (P) {
      P([-2, -4, 66, -4, 66, 44, -2, 58], 0.24, 'rose'); P([-2, 58, 66, 44, 66, 96, -2, 104], 0.32); P([-2, 104, 66, 96, 66, 140, -2, 140], 0.24, 'rose');
      P(tear(18, 62, 12, 142, -8), 0.52, null, true); P(tear(46, 74, 11, 142, 8), 0.5, null, true); P(tear(32, 84, 12, 142, 3), 0.66, 'earth', true);
      P([40, 26, 22, 74, 33, 74, 24, 112, 46, 60, 35, 60], 1, 'gold', true);
    } },
    celebrating: { ramp: 'rose', counter: 'gold', draw: function (P) {
      P([-2, -4, 66, -4, 66, 60, -2, 50], 0.26, 'lilac'); P([-2, 50, 66, 60, 66, 102, -2, 110], 0.34); P([-2, 110, 66, 102, 66, 140, -2, 140], 0.26, 'lilac');
      P(burst(32, 62, 6, 25, 12, 0), 0.94, 'gold', true); P(disc(32, 62, 6.5, 18), 1, 'pearl', true);
      for (var i = 0; i < 8; i++) { var a = TAU * i / 8 + 0.2, x = 32 + 31 * Math.cos(a), y = 62 + 31 * Math.sin(a); P([x, y - 3.6, x + 2.6, y, x, y + 3.6, x - 2.6, y], 0.92, ['gold', 'teal', 'pearl', 'lilac'][i % 4], true); }
      P(burst(16, 108, 2.4, 9, 8, 0.3), 0.9, 'teal', true); P(burst(47, 116, 2, 7.5, 8, 0), 0.9, 'gold', true);
    } }
  };
  function capsule(key) {
    var id = 'mood|' + key; if (BUILT[id]) return BUILT[id];
    var m = MOOD[key], o = pointed(0, 0, CAP.w, CAP.h, CAP.spring, CAP.arc, 2);
    var win = { kind: 'mood', key: id, w: CAP.w, h: CAP.h, panes: [], bars: [{ pts: o, w: 7, close: true, gilt: 2 }], signs: [], lans: [], rnd: rng(hash(id)), layers: {}, ramp: m.ramp, counter: m.counter };
    m.draw(function (pts, b, kind, over) { return pane(win, pts, 'mood', kind || m.ramp, b, { over: !!over }); });
    win.out = pathOf(o); win.clips = {};
    BUILT[id] = win; return win;
  }

  /* ---------- the three layers of a window ---------- */
  function clipTo(g, win, name) { if (name === 'field') g.clip(win.clips.field, 'evenodd'); else if (name) g.clip(win.clips[name]); }
  // What never changes: the cuts, the hatching and the grain, kept as greys to lay over the colour.
  function modLayer(win, k) {
    var key = 'mod' + k; if (win.layers[key]) return win.layers[key];
    var W = win.w, H = win.h, cv = canvasOf(W * k, H * k), g = cv.getContext('2d'), rnd = rng(hash(win.key + 'mod'));
    g.scale(k, k); g.save(); g.clip(win.out); g.fillStyle = '#808080'; g.fillRect(0, 0, W, H);
    win.panes.forEach(function (p) {
      if (p.line) return;
      g.save(); clipTo(g, win, p.clip); g.clip(p.path);
      if (p.over) { g.fillStyle = '#808080'; g.fill(p.path); }
      var big = Math.sqrt(p.a), cuts = p.a > 500 ? 2 : p.a > 46 ? 1 : 0, ang = rnd() * PI;
      for (var c = 0; c < cuts; c++) { // one straight cut: a lighter piece on one side of it
        var a = ang + c * (PI / 2 + (rnd() - 0.5)), ox = p.x + (rnd() - 0.5) * big * 0.5, oy = p.y + (rnd() - 0.5) * big * 0.5, nx = Math.cos(a), ny = Math.sin(a), far = big * 3;
        g.beginPath(); g.moveTo(ox - ny * far, oy + nx * far); g.lineTo(ox + ny * far, oy - nx * far); g.lineTo(ox + ny * far + nx * far, oy - nx * far + ny * far); g.lineTo(ox - ny * far + nx * far, oy + nx * far + ny * far); g.closePath();
        g.fillStyle = rnd() < 0.62 ? 'rgba(255,255,255,' + (0.1 + rnd() * 0.12) + ')' : 'rgba(0,0,0,' + (0.07 + rnd() * 0.08) + ')'; g.fill();
        if (c === 0 && p.a > 46 && rnd() < 0.4) { // hatch the far side of the first cut
          g.save(); g.clip(); g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = 0.4; g.beginPath();
          var h = a + PI / 4, hx = Math.cos(h), hy = Math.sin(h);
          for (var s = -far; s < far; s += 1.9) { g.moveTo(p.x + hy * s - hx * far, p.y - hx * s - hy * far); g.lineTo(p.x + hy * s + hx * far, p.y - hx * s + hy * far); }
          g.stroke(); g.restore();
        }
      }
      g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,0.12)'; g.stroke(p.path); // glass is a little darker where it meets the lead
      g.restore();
    });
    for (var i = 0, seeds = Math.round(W * H / 222); i < seeds; i++) { // seeds in the glass
      g.fillStyle = 'rgba(255,255,255,' + (0.14 + rnd() * 0.34) + ')'; var r = 0.2 + rnd() * rnd() * 0.8;
      g.beginPath(); g.arc(rnd() * W, rnd() * H, r, 0, TAU); g.fill();
    }
    g.restore();
    var im = g.getImageData(0, 0, cv.width, cv.height), d = im.data, nr = rng(hash(win.key + 'grain'));
    for (i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; var n = (nr() - 0.5) * 20; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    g.putImageData(im, 0, 0);
    win.layers[key] = cv; return cv;
  }
  function strokePts(g, pts, close) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); if (close) g.closePath(); g.stroke(); }
  // The lead and the stone: every pane's edge in the order the panes were laid, then the heavier bars, each with a thread of gilt.
  function leadLayer(win, k) {
    var key = 'lead' + k; if (win.layers[key]) return win.layers[key];
    var cv = canvasOf(win.w * k, win.h * k), g = cv.getContext('2d'), thin = Math.max(0.85, 1 / k);
    var wire = win.kind === 'mood';
    g.scale(k, k); g.save(); g.clip(win.out); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = LEAD;
    win.panes.forEach(function (p) {
      g.save(); clipTo(g, win, p.clip);
      if (p.line) { g.lineWidth = p.w; strokePts(g, p.line, false); g.restore(); return; }
      if (p.over) { g.globalCompositeOperation = 'destination-out'; g.fill(p.path); g.globalCompositeOperation = 'source-over'; }
      g.lineWidth = p.role === 'bead' || p.role === 'pip' ? thin * 0.9 : p.role === 'field' ? thin * 1.15 : thin * 1.25;
      if (wire) { g.lineWidth = thin * 1.7; g.strokeStyle = 'rgba(20,11,4,0.9)'; g.stroke(p.path); g.lineWidth = thin * 0.8; g.strokeStyle = WIRE; g.stroke(p.path); g.strokeStyle = LEAD; } else g.stroke(p.path); // a small window is set in gold wire, not lead
      g.restore();
    });
    win.bars.forEach(function (b) { if (b.gilt === 2) return; g.strokeStyle = STONE; g.lineWidth = b.w; strokePts(g, b.pts, b.close); });
    win.bars.forEach(function (b) { if (b.gilt !== 1) return; g.strokeStyle = GILT; g.globalAlpha = 0.6; g.lineWidth = 0.5; strokePts(g, b.pts, b.close); g.globalAlpha = 1; });
    var o = win.bars[win.kind === 'mood' ? 0 : win.bars.length - 1]; // the stone frame: dark, a thread of gilt on its inner edge and another along its middle
    if (wire) { // a gold frame instead: a band of leaf with a dark groove cut along it
      var gold = g.createLinearGradient(0, 0, win.w, win.h); gold.addColorStop(0, '#FFF0C4'); gold.addColorStop(0.3, '#EFC777'); gold.addColorStop(0.62, '#C8923A'); gold.addColorStop(1, '#F1CE84');
      g.strokeStyle = 'rgba(20,11,4,0.95)'; g.lineWidth = o.w + 1.2; strokePts(g, o.pts, true); g.strokeStyle = gold; g.lineWidth = o.w; strokePts(g, o.pts, true);
      g.strokeStyle = 'rgba(60,34,8,0.85)'; g.lineWidth = o.w * 0.42; strokePts(g, o.pts, true); g.strokeStyle = gold; g.lineWidth = o.w * 0.42 - 1; strokePts(g, o.pts, true);
      g.restore(); win.layers[key] = cv; return cv;
    }
    g.strokeStyle = STONE; g.lineWidth = o.w; strokePts(g, o.pts, true);
    g.strokeStyle = GILT; g.globalAlpha = 0.55; g.lineWidth = o.w + 1; strokePts(g, o.pts, true); g.globalAlpha = 1;
    g.strokeStyle = STONE; g.lineWidth = o.w - 0.2; strokePts(g, o.pts, true);
    g.strokeStyle = GILT; g.globalAlpha = 0.34; g.lineWidth = o.w * 0.45; strokePts(g, o.pts, true); g.globalAlpha = 1;
    g.strokeStyle = STONE; g.lineWidth = o.w * 0.45 - 1; strokePts(g, o.pts, true);
    g.restore();
    win.layers[key] = cv; return cv;
  }

  /* ---------- colour for one pane, for one moment ---------- */
  // env: ground, accent, counter (ramp names); light 0..1; lum {x, y, i}: the Sun or Moon behind the glass; cool 0..1 for moonlight, warm 0..1 for a low Sun;
  //      moonSign, sunSign, house, selSign; today, you, selEl (which lancets are lit); lit(pane) -> 0..1.4 while a window is catching light
  function shade(p, env) {
    var name = p.ramp === 'g' ? env.ground : p.ramp === 'a' ? env.accent : p.ramp === 'c' ? env.counter : p.ramp, b = p.b, L = env.light;
    if (p.role === 'field') b = (p.ramp === 'c' ? 0.44 : 0.3) + 0.4 * Math.exp(-p.d / 46) + (p.j - 0.5) * 0.12;
    else if (p.role === 'sign') {
      if (p.sign === env.moonSign) { name = env.accent; b = 0.8; } else if (p.sign === env.selSign) { name = env.accent; b = 0.7; } else if (p.sign === env.sunSign) { name = 'gold'; b = 0.66; } else b += (p.j - 0.5) * 0.08;
    } else if (p.role === 'petal' || p.role === 'eye') { if (p.sign === env.house) { if (p.role === 'eye') { name = env.accent; b = 0.96; } else b += 0.14; } else b += (p.j - 0.5) * 0.1; }
    else if (p.role === 'spandrel' || p.role === 'rayOut' || p.role === 'rayIn') b += (p.j - 0.5) * 0.12;
    else if (p.role === 'mood') b += (p.j - 0.5) * 0.08;
    else if (p.lan !== undefined) {
      var on = p.lan === env.today ? 1.08 : p.lan === env.selEl ? 0.84 : p.lan === env.you ? 0.62 : 0.32;
      if (p.role === 'lan') b += (p.j - 0.5) * 0.07; L *= on;
    }
    if (env.lum && env.lum.i > 0) { var dx = p.x - env.lum.x, dy = p.y - env.lum.y; b += env.lum.i * 0.24 * Math.exp(-(dx * dx + dy * dy) / 22000); }
    if (env.lit) L *= env.lit(p);
    b = lerp(0.04 + 0.1 * b, b, clamp(L, 0, 1)) + Math.max(0, L - 1) * 0.3;
    var c = glass(name, b, p.n1, p.n2);
    if (env.cool) { c[0] *= 1 - 0.18 * env.cool; c[1] *= 1 - 0.08 * env.cool; c[2] = Math.min(255, c[2] * (1 + 0.08 * env.cool)); }
    if (env.warm) { c[0] = Math.min(255, c[0] * (1 + 0.05 * env.warm)); c[1] *= 1 - 0.04 * env.warm; c[2] *= 1 - 0.16 * env.warm; } // the low Sun: every colour leans to gold
    return c;
  }

  /* ---------- marks painted on the glass ---------- */
  var GLYPH = [
    'M-.75,-.15C-.8,-.95 -.05,-.95 0,-.1L0,.9M0,-.1C.05,-.95 .8,-.95 .75,-.15',
    'M-.7,-.9C-.5,-.25 .5,-.25 .7,-.9M-.48,.32a.48,.48 0 1,0 .96,0a.48,.48 0 1,0 -.96,0',
    'M-.38,-.68L-.38,.68M.38,-.68L.38,.68M-.82,-.88C-.3,-.6 .3,-.6 .82,-.88M-.82,.88C-.3,.6 .3,.6 .82,.88',
    'M-.82,-.2C-.6,-.75 .35,-.8 .8,-.42M-.72,-.2a.24,.24 0 1,0 .48,0a.24,.24 0 1,0 -.48,0M.82,.2C.6,.75 -.35,.8 -.8,.42M.24,.2a.24,.24 0 1,0 .48,0a.24,.24 0 1,0 -.48,0',
    'M-.62,.22a.24,.24 0 1,0 .48,0a.24,.24 0 1,0 -.48,0M-.16,.12C-.5,-.95 .75,-.95 .48,-.1C.3,.42 .3,.85 .8,.72',
    'M-.85,-.62L-.85,.6M-.85,-.3C-.7,-.75 -.38,-.75 -.38,-.3L-.38,.6M-.38,-.3C-.22,-.75 .1,-.75 .1,-.3L.1,.6M.1,-.3C.4,-.75 .8,-.4 .62,.1C.48,.5 .1,.8 -.12,.95',
    'M-.82,.62L.82,.62M-.82,.22L-.3,.22C-.72,-.2 -.5,-.82 0,-.82C.5,-.82 .72,-.2 .3,.22L.82,.22',
    'M-.85,-.62L-.85,.6M-.85,-.3C-.7,-.75 -.38,-.75 -.38,-.3L-.38,.6M-.38,-.3C-.22,-.75 .1,-.75 .1,-.3L.1,.45C.1,.75 .5,.75 .82,.4M.82,.4L.52,.36M.82,.4L.76,.7',
    'M-.72,.72L.72,-.72M.12,-.72L.72,-.72L.72,-.12M-.48,-.08L.08,.48',
    'M-.85,-.55C-.55,-.75 -.45,0 -.32,.5C-.25,-.3 .05,-.75 .28,-.1C.42,.35 .3,.75 0,.72M.28,.42a.26,.26 0 1,0 .52,0a.26,.26 0 1,0 -.52,0',
    'M-.85,-.15L-.42,-.5L0,-.15L.42,-.5L.85,-.15M-.85,.45L-.42,.1L0,.45L.42,.1L.85,.45',
    'M-.72,-.82C-.3,-.3 -.3,.3 -.72,.82M.72,-.82C.3,-.3 .3,.3 .72,.82M-.42,0L.42,0'
  ], GP = null;
  function glyph(g, i, x, y, size, color, lw) {
    if (!GP) GP = GLYPH.map(function (d) { return new Path2D(d); });
    g.save(); g.translate(x, y); g.scale(size, size); g.strokeStyle = color; g.lineWidth = lw / size; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(GP[i]); g.restore();
  }
  // The Moon in the middle of the rose: the lit part in pearl, the rest in night glass, cut by the same lead.
  function moonGlass(g, c, k01, litRight, light) {
    var r = c.r, s = litRight ? 1 : -1, n = 30, lit = [], i, f;
    for (i = 0; i <= n; i++) { f = -PI / 2 + PI * i / n; lit.push(c.x + s * r * Math.cos(f), c.y + r * Math.sin(f)); }
    for (i = n; i >= 0; i--) { f = -PI / 2 + PI * i / n; lit.push(c.x + s * r * (1 - 2 * k01) * Math.cos(f), c.y + r * Math.sin(f)); }
    g.save(); g.beginPath(); g.arc(c.x, c.y, r, 0, TAU); g.clip();
    g.fillStyle = css(ramp('night', lerp(0.08, 0.5, light))); g.fillRect(c.x - r, c.y - r, 2 * r, 2 * r);
    g.fillStyle = css(ramp('night', lerp(0.14, 0.68, light))); g.beginPath(); g.moveTo(c.x - r, c.y + r * 0.2); g.lineTo(c.x + r, c.y - r * 0.5); g.lineTo(c.x + r, c.y + r); g.lineTo(c.x - r, c.y + r); g.fill();
    g.strokeStyle = LEAD; g.lineWidth = 0.9; g.beginPath(); g.moveTo(c.x - r, c.y + r * 0.2); g.lineTo(c.x + r, c.y - r * 0.5); g.stroke();
    if (k01 > 0.02) {
      var path = pathOf(lit);
      g.fillStyle = css(ramp('pearl', lerp(0.3, 1, light))); g.fill(path);
      g.save(); g.clip(path); // three flat steps across the lit part, and two seas
      g.fillStyle = css(ramp('pearl', lerp(0.26, 0.88, light))); g.beginPath(); g.moveTo(c.x - r, c.y + r * 0.1); g.lineTo(c.x + r, c.y + r * 0.55); g.lineTo(c.x + r, c.y + r); g.lineTo(c.x - r, c.y + r); g.fill();
      g.fillStyle = css(ramp('pearl', lerp(0.22, 0.74, light))); g.beginPath(); g.arc(c.x + s * r * 0.3, c.y - r * 0.28, r * 0.2, 0, TAU); g.fill(); g.beginPath(); g.arc(c.x + s * r * 0.52, c.y + r * 0.34, r * 0.13, 0, TAU); g.fill();
      g.strokeStyle = LEAD; g.lineWidth = 0.8; g.beginPath(); g.moveTo(c.x - r, c.y + r * 0.1); g.lineTo(c.x + r, c.y + r * 0.55); g.stroke();
      g.beginPath(); g.arc(c.x + s * r * 0.3, c.y - r * 0.28, r * 0.2, 0, TAU); g.stroke(); g.beginPath(); g.arc(c.x + s * r * 0.52, c.y + r * 0.34, r * 0.13, 0, TAU); g.stroke();
      g.restore();
      g.strokeStyle = LEAD; g.lineWidth = 1.2; g.stroke(path);
    }
    g.restore();
    g.strokeStyle = STONE; g.lineWidth = 2; g.beginPath(); g.arc(c.x, c.y, r, 0, TAU); g.stroke();
    g.strokeStyle = GILT; g.globalAlpha = 0.6; g.lineWidth = 0.5; g.beginPath(); g.arc(c.x, c.y, r, 0, TAU); g.stroke(); g.globalAlpha = 1;
  }

  /* ---------- painting ---------- */
  // Fill every pane for this moment, lay the cuts and grain over, then the lead, then what is painted on the glass.
  function paint(g, win, env, k) {
    g.save(); g.clip(win.out);
    var P = win.panes, n = P.length;
    for (var i = 0; i < n; i++) {
      var p = P[i]; if (p.line) continue;
      if (p.clip) { g.save(); clipTo(g, win, p.clip); g.fillStyle = css(shade(p, env)); g.fill(p.path); g.restore(); } else { g.fillStyle = css(shade(p, env)); g.fill(p.path); }
    }
    g.restore();
    g.save(); g.globalCompositeOperation = 'overlay'; g.drawImage(modLayer(win, k), 0, 0, win.w, win.h); g.restore();
    g.drawImage(leadLayer(win, k), 0, 0, win.w, win.h);
    if (win.core) moonGlass(g, win.core, env.moonK, env.moonRight, clamp(env.light * (env.lit ? env.lit(win.core) : 1), 0, 1));
    var on = clamp(env.light, 0, 1);
    if (win.kind === 'chart') win.signs.forEach(function (s) {
      var hot = s.i === env.moonSign || s.i === env.selSign || s.i === env.sunSign;
      glyph(g, s.i, s.x, s.y, 5.9, hot ? 'rgba(20,14,26,' + (0.5 + 0.42 * on) + ')' : 'rgba(255,238,196,' + (0.3 + 0.62 * on) + ')', 1.25);
    });
    if (env.font && win.lans.length) { // the five characters, one at the head of each lancet
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 11.5px ' + env.font;
      for (i = 0; i < 5; i++) {
        var lit = i === env.today ? 1 : i === env.selEl ? 0.84 : i === env.you ? 0.62 : 0.32, l = win.lans[i];
        g.fillStyle = 'rgba(16,10,20,' + (0.4 + 0.55 * lit * on) + ')'; g.fillText('木火土金水'.charAt(i), l.cx, l.cy + 0.6);
      }
    }
  }
  var BAKED = {}, bakedN = 0;
  function bake(win, env, k, key) { // a finished window as a bitmap; kept while its key stays the same
    if (key && BAKED[key]) return BAKED[key];
    var cv = canvasOf(win.w * k, win.h * k), g = cv.getContext('2d'); g.scale(k, k); paint(g, win, env, k);
    if (key) { if (++bakedN > 24) { BAKED = {}; bakedN = 1; } BAKED[key] = cv; }
    return cv;
  }
  function forget() { BAKED = {}; bakedN = 0; }

  /* ---------- a picture, turned into glass ---------- */
  // src is a flat drawing on a clear ground. Lead goes wherever two colours meet; a few straight cuts break up the larger pieces.
  function stain(src, seed, leadPx) {
    var S = src.width, out = canvasOf(S, S), g = out.getContext('2d'), rnd = rng(hash('stain' + seed));
    g.drawImage(src, 0, 0);
    var cuts = [], i;
    for (i = 0; i < 5; i++) { var a = rnd() * PI, ox = S * (0.3 + rnd() * 0.4), oy = S * (0.3 + rnd() * 0.4); cuts.push([ox, oy, Math.cos(a), Math.sin(a), rnd() < 0.55]); }
    g.globalCompositeOperation = 'source-atop';
    cuts.forEach(function (c) {
      var far = S * 2; g.beginPath(); g.moveTo(c[0] - c[3] * far, c[1] + c[2] * far); g.lineTo(c[0] + c[3] * far, c[1] - c[2] * far); g.lineTo(c[0] + c[3] * far + c[2] * far, c[1] - c[2] * far + c[3] * far); g.lineTo(c[0] - c[3] * far + c[2] * far, c[1] + c[2] * far + c[3] * far); g.closePath();
      g.fillStyle = c[4] ? 'rgba(255,255,255,0.14)' : 'rgba(30,14,40,0.1)'; g.fill();
    });
    g.strokeStyle = 'rgba(14,11,13,0.42)'; g.lineWidth = Math.max(1, leadPx * 0.4);
    cuts.forEach(function (c) { var far = S * 2; g.beginPath(); g.moveTo(c[0] - c[3] * far, c[1] + c[2] * far); g.lineTo(c[0] + c[3] * far, c[1] - c[2] * far); g.stroke(); });
    g.globalCompositeOperation = 'source-over';
    var d = src.getContext('2d').getImageData(0, 0, S, S).data, r = leadPx / 2;
    g.fillStyle = LEAD; g.beginPath();
    for (var y = 1; y < S - 1; y++) for (var x = 1; x < S - 1; x++) {
      var p = (y * S + x) * 4, q = p + 4, w = p + S * 4, a0 = d[p + 3] > 128, a1 = d[q + 3] > 128, a2 = d[w + 3] > 128, edge = false, rim = false;
      if (a0 !== a1 || a0 !== a2) edge = rim = true;
      else if (a0 && (Math.abs(d[p] - d[q]) + Math.abs(d[p + 1] - d[q + 1]) + Math.abs(d[p + 2] - d[q + 2]) > 54 || Math.abs(d[p] - d[w]) + Math.abs(d[p + 1] - d[w + 1]) + Math.abs(d[p + 2] - d[w + 2]) > 54)) edge = true;
      if (edge) { var rr = rim ? r * 1.3 : r; g.moveTo(x + rr, y); g.arc(x, y, rr, 0, TAU); }
    }
    g.fill();
    return out;
  }

  root.TSGlass = {
    W: W, H: H, WHEEL: WHEEL, TOP: TOP, LAN: LAN, EL: EL, RAMP: RAMP, COUNTER: COUNTER, LEAD: LEAD, STONE: STONE, GILT: GILT,
    CAP: CAP, MOOD: MOOD, capsule: capsule, crescent: crescent, build: build, paint: paint, bake: bake, forget: forget, stain: stain, ramp: ramp, glass: glass, css: css, glyph: glyph, rng: rng, hash: hash, noise: noise,
    outline: outline, lancet: lancet, lanX: lanX, pointed: pointed, star4: star4, burst: burst, tear: tear, almond: almond, disc: disc, pathOf: pathOf, leadLayer: leadLayer, modLayer: modLayer
  };
})(typeof window !== 'undefined' ? window : this);
