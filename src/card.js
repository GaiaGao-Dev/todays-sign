/* Today's Sign: the cards.
   A card is the painting with a few things laid on it, drawn in gold wire as fine as the painting's own. The chart
   card keeps the painted wheel and sets a person's own ten planets inside it, with the four elements of the zodiac
   hung beneath. A card for somewhere to go, something to eat or something to drink sets a halo inside the same wheel
   and stands the thing itself in front of it. The back of every card is the wheel folded over on itself.
   Everything here is drawn in the picture's own measure: 880 wide, 1320 high, U one hundredth of the width. What
   moves (the Sun, the Moon, the light) is drawn by the scene over a finished face, with the helpers at the end. */
(function (root) {
  'use strict';
  var P = root.TSPaint, PI = Math.PI, TAU = PI * 2;
  var W = P.W, H = P.H, CX = P.CX, CY = P.CY, RIN = P.RIN, ROUT = P.ROUT, RCORE = P.RCORE, U = W / 100, MN = P.MARBLE_N;
  var ELS = ['wood', 'fire', 'earth', 'metal', 'water'], EL_ZH = ['木', '火', '土', '金', '水'], WEST = ['fire', 'earth', 'air', 'water'];
  var CAPS = 'Cinzel,"Cormorant Garamond","Noto Serif SC","Songti SC",serif', HAN = '"Noto Serif SC","Songti SC",serif';
  var GOLD = [232, 196, 122], PALE = [255, 241, 208], DEEP = [142, 94, 34];
  // each colour as enamel: its deep, its middle, its light
  var ENAMEL = { wood: ['#0C3A2A', '#1F7D56', '#A9E6BC'], fire: ['#4A0D12', '#A8242E', '#FFB09A'], earth: ['#3A2410', '#9A5F22', '#F2CF8C'], metal: ['#262C40', '#6E789C', '#EEF0FA'], water: ['#0B1F4A', '#2450A8', '#A9C8FF'], none: ['#0B3438', '#1F7474', '#A8E0D8'],
    air: ['#4A3A0E', '#B08E36', '#FFF0B0'], wfire: ['#4A0D12', '#A8242E', '#FFB09A'], wearth: ['#12301C', '#2E6E48', '#B4E6C0'], wwater: ['#0B1F4A', '#2450A8', '#A9C8FF'] };
  var WEST_ENAMEL = ['wfire', 'wearth', 'air', 'wwater'];
  var PLANET = { // the enamel each planet is set in
    sun: ['#3A1C04', '#8E5210', '#FFD98A'], moon: ['#161A28', '#3A4258', '#E8ECF6'], mercury: ['#14324A', '#2F6E9A', '#A9D4F2'], venus: ['#5A1F24', '#C4605A', '#FFC2B0'], mars: ['#4A0D12', '#B02A2A', '#FF9A8A'],
    jupiter: ['#4A2A0A', '#B9772E', '#F2CF8C'], saturn: ['#2E2618', '#7A6A4A', '#D9C9A0'], uranus: ['#0B3A38', '#1F8A84', '#A8E8E0'], neptune: ['#161E52', '#3A4AB0', '#B0BCFF'], pluto: ['#2A1030', '#6A2A6E', '#D8A8E0']
  };
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function canvasOf(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mod(a, n) { return ((a % n) + n) % n; }

  /* ---------- gold wire ---------- */
  function wire(g, path, w, a, flat) { // a wire lying on the picture: its shadow, the wire, the light along its back
    a = a === undefined ? 1 : a;
    if (!flat) { g.save(); g.translate(0.6, 0.9); g.lineWidth = w + 0.7; g.strokeStyle = 'rgba(12,7,3,' + 0.5 * a + ')'; g.stroke(path); g.restore(); }
    g.lineWidth = w; g.strokeStyle = rgba(GOLD, a); g.stroke(path);
    if (w >= 0.9) { g.lineWidth = w * 0.4; g.strokeStyle = rgba(PALE, 0.8 * a); g.stroke(path); }
  }
  function circle(x, y, r) { var p = new Path2D(); p.arc(x, y, r, 0, TAU); return p; }
  function bead(g, x, y, r, a) {
    a = a === undefined ? 1 : a;
    g.fillStyle = 'rgba(12,7,3,' + 0.45 * a + ')'; g.beginPath(); g.arc(x + 0.5, y + 0.8, r + 0.3, 0, TAU); g.fill();
    var rg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r); rg.addColorStop(0, rgba(PALE, a)); rg.addColorStop(0.55, rgba(GOLD, a)); rg.addColorStop(1, rgba(DEEP, a));
    g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
  function goldFill(g, x0, y0, x1, y1) { var lg = g.createLinearGradient(x0, y0, x1, y1); lg.addColorStop(0, '#FFF0C4'); lg.addColorStop(0.3, '#EFC777'); lg.addColorStop(0.62, '#C8923A'); lg.addColorStop(1, '#F1CE84'); return lg; }
  function star4(x, y, r, k) { var p = new Path2D(), i; for (i = 0; i < 8; i++) { var q = i % 2 ? r * (k || 0.22) : r, t = i * PI / 4 - PI / 2; if (i) p.lineTo(x + q * Math.cos(t), y + q * Math.sin(t)); else p.moveTo(x + q * Math.cos(t), y + q * Math.sin(t)); } p.closePath(); return p; }
  function smoothPath(a) { var p = new Path2D(), n = a.length / 2, i; p.moveTo(a[0], a[1]); for (i = 0; i < n - 1; i++) { var k0 = Math.max(0, i - 1), k3 = Math.min(n - 1, i + 2), x1 = a[2 * i], y1 = a[2 * i + 1], x2 = a[2 * i + 2], y2 = a[2 * i + 3]; p.bezierCurveTo(x1 + (x2 - a[2 * k0]) / 6, y1 + (y2 - a[2 * k0 + 1]) / 6, x2 - (a[2 * k3] - x1) / 6, y2 - (a[2 * k3 + 1] - y1) / 6, x2, y2); } return p; }
  function along(a, t) { // a point and a heading part of the way along a run of points
    var n = a.length / 2 - 1, f = clamp(t, 0, 0.9999) * n, i = Math.floor(f), u = f - i, x = a[2 * i] + (a[2 * i + 2] - a[2 * i]) * u, y = a[2 * i + 1] + (a[2 * i + 3] - a[2 * i + 1]) * u;
    return [x, y, Math.atan2(a[2 * i + 3] - a[2 * i + 1], a[2 * i + 2] - a[2 * i])];
  }

  /* ---------- lettering, spaced out the way a painter spaces a date ---------- */
  function spaced(g, parts, x, y, size, track, alpha) { // parts: [text, font family, weight, scale]; centred on x
    var runs = [], total = 0;
    parts.forEach(function (pt) { g.font = (pt[2] || '500 ') + Math.round(size * (pt[3] || 1)) + 'px ' + pt[1]; Array.from(pt[0]).forEach(function (ch) { var w = g.measureText(ch).width; runs.push([ch, g.font, w]); total += w + track; }); });
    total -= track; var cx = x - total / 2;
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    runs.forEach(function (r) { g.font = r[1]; g.fillStyle = 'rgba(10,6,3,' + 0.55 * alpha + ')'; g.fillText(r[0], cx + 0.8, y + 1.2); g.fillStyle = 'rgba(236,219,172,' + alpha + ')'; g.fillText(r[0], cx, y); cx += r[2] + track; });
    return total;
  }
  function titleLine(g, parts, size, track, plaque) { // lettering at the foot of the card, a hair-line and a bead either side
    var y = 1.375 * W, cx = 0.505 * W;
    if (plaque) { var pp = new Path2D(), px = 0.245 * W, pw = 0.52 * W, py = y - 3.5 * U, ph = 5 * U, pr = ph / 2; pp.moveTo(px + pr, py); pp.arcTo(px + pw, py, px + pw, py + ph, pr); pp.arcTo(px + pw, py + ph, px, py + ph, pr); pp.arcTo(px, py + ph, px, py, pr); pp.arcTo(px, py, px + pw, py, pr); pp.closePath(); g.save(); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 1.2 * U; g.fillStyle = 'rgba(10,6,4,0.78)'; g.fill(pp); g.restore(); wire(g, pp, 1, 0.8, true); } // on a busy ground the words get a dark plate of their own
    var tw = spaced(g, parts, cx, y, size || 2.9 * U, track === undefined ? 0.5 * U : track, 1), gap = 2.2 * U, len = Math.max(3 * U, Math.min(8.5 * U, (0.43 * W - tw) / 2 - gap));
    [-1, 1].forEach(function (s) { var p = new Path2D(), xa = cx + s * (tw / 2 + gap), xb = xa + s * len; p.moveTo(xa, y - 0.95 * U); p.lineTo(xb, y - 0.95 * U); wire(g, p, 0.9, 0.85); bead(g, xb + s * 0.7 * U, y - 0.95 * U, 0.26 * U, 0.95); });
  }

  /* ---------- the edge of a card ---------- */
  var CORNER = 3.6 * U;
  function edgePath(inset) { var p = new Path2D(), r = CORNER - inset, x = inset, y = inset, w = W - 2 * inset, h = H - 2 * inset; p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return p; }
  function finish(c) { // round the corners and run a gold edge round them
    var g = c.getContext('2d');
    g.save(); g.globalCompositeOperation = 'destination-in'; g.fillStyle = '#000'; g.fill(edgePath(0)); g.restore();
    g.save(); g.clip(edgePath(0)); shade(g); g.restore(); return c;
  }
  function shade(g) { // the darkening toward the edges and the gold line round them
    var vg = g.createRadialGradient(W / 2, H * 0.48, H * 0.3, W / 2, H * 0.48, H * 0.78); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.42)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    g.lineWidth = 5; g.strokeStyle = 'rgba(10,6,3,0.5)'; g.stroke(edgePath(2.5));
    wire(g, edgePath(1.4), 1.8, 0.95, true);
    g.lineWidth = 0.7; g.strokeStyle = rgba(GOLD, 0.5); g.stroke(edgePath(6.5));
  }

  /* ---------- signs drawn as gold wire: the ten planets, the four elements ---------- */
  // each is drawn in a box from -1 to 1; `fill` marks the few shapes that are solid
  var GLYPH = {
    sun: function (p) { p.arc(0, 0, 0.62, 0, TAU); p.moveTo(0.11, 0); p.arc(0, 0, 0.11, 0, TAU); },
    moon: function (p) { p.arc(-0.04, 0, 0.76, PI * 0.3, PI * 1.7); p.arc(0.36, 0, 0.62, PI * 1.56, PI * 0.44, true); p.closePath(); },
    mercury: function (p) { p.arc(0, -0.1, 0.33, 0, TAU); p.moveTo(0, 0.23); p.lineTo(0, 0.9); p.moveTo(-0.26, 0.58); p.lineTo(0.26, 0.58); p.moveTo(0.3, -0.84); p.arc(0, -0.84, 0.3, 0, PI); },
    venus: function (p) { p.arc(0, -0.3, 0.44, 0, TAU); p.moveTo(0, 0.14); p.lineTo(0, 0.92); p.moveTo(-0.3, 0.55); p.lineTo(0.3, 0.55); },
    mars: function (p) { p.arc(-0.18, 0.22, 0.48, 0, TAU); p.moveTo(0.16, -0.12); p.lineTo(0.74, -0.7); p.moveTo(0.3, -0.72); p.lineTo(0.76, -0.72); p.lineTo(0.76, -0.26); },
    jupiter: function (p) { p.moveTo(-0.66, -0.44); p.bezierCurveTo(-0.5, -0.98, 0.2, -0.86, 0.02, -0.34); p.bezierCurveTo(-0.1, 0, -0.4, 0.2, -0.66, 0.3); p.lineTo(0.72, 0.3); p.moveTo(0.38, -0.72); p.lineTo(0.38, 0.88); },
    saturn: function (p) { p.moveTo(-0.34, -0.9); p.lineTo(-0.34, 0.5); p.moveTo(-0.66, -0.6); p.lineTo(0.0, -0.6); p.moveTo(-0.34, -0.06); p.bezierCurveTo(0.02, -0.5, 0.56, -0.26, 0.34, 0.22); p.bezierCurveTo(0.18, 0.5, 0.26, 0.82, 0.6, 0.7); },
    uranus: function (p) { p.moveTo(-0.5, -0.82); p.lineTo(-0.5, 0.08); p.moveTo(0.5, -0.82); p.lineTo(0.5, 0.08); p.moveTo(-0.5, -0.36); p.lineTo(0.5, -0.36); p.moveTo(0, -0.82); p.lineTo(0, 0.3); p.moveTo(0.27, 0.58); p.arc(0, 0.58, 0.27, 0, TAU); },
    neptune: function (p) { p.moveTo(-0.6, -0.82); p.bezierCurveTo(-0.6, 0.06, 0.6, 0.06, 0.6, -0.82); p.moveTo(0, -0.86); p.lineTo(0, 0.9); p.moveTo(-0.3, 0.52); p.lineTo(0.3, 0.52); },
    pluto: function (p) { p.arc(0, -0.5, 0.24, 0, TAU); p.moveTo(0.54, -0.5); p.arc(0, -0.5, 0.54, 0, PI); p.moveTo(0, 0.04); p.lineTo(0, 0.9); p.moveTo(-0.3, 0.5); p.lineTo(0.3, 0.5); },
    fire: function (p) { p.moveTo(0, -0.78); p.lineTo(0.8, 0.62); p.lineTo(-0.8, 0.62); p.closePath(); },
    air: function (p) { p.moveTo(0, -0.78); p.lineTo(0.8, 0.62); p.lineTo(-0.8, 0.62); p.closePath(); p.moveTo(-0.62, -0.02); p.lineTo(0.62, -0.02); },
    water: function (p) { p.moveTo(0, 0.78); p.lineTo(0.8, -0.62); p.lineTo(-0.8, -0.62); p.closePath(); },
    earth: function (p) { p.moveTo(0, 0.78); p.lineTo(0.8, -0.62); p.lineTo(-0.8, -0.62); p.closePath(); p.moveTo(-0.62, 0.02); p.lineTo(0.62, 0.02); },
    // the five angles between planets
    conjunction: function (p) { p.arc(-0.22, 0.26, 0.44, 0, TAU); p.moveTo(0.1, -0.06); p.lineTo(0.78, -0.76); },
    sextile: function (p) { for (var i = 0; i < 3; i++) { var a = i * PI / 3 + PI / 2; p.moveTo(-0.82 * Math.cos(a), -0.82 * Math.sin(a)); p.lineTo(0.82 * Math.cos(a), 0.82 * Math.sin(a)); } },
    square: function (p) { p.rect(-0.64, -0.64, 1.28, 1.28); },
    trine: function (p) { p.moveTo(0, -0.8); p.lineTo(0.8, 0.6); p.lineTo(-0.8, 0.6); p.closePath(); },
    opposition: function (p) { p.arc(-0.5, 0.44, 0.3, 0, TAU); p.moveTo(0.8, -0.44); p.arc(0.5, -0.44, 0.3, 0, TAU); p.moveTo(-0.28, 0.24); p.lineTo(0.28, -0.24); }
  };
  function glyph(g, name, x, y, s, w) { // in gold relief: a dark line beneath, the gold, a light along it
    var p = new Path2D(); GLYPH[name](p);
    g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = 'round'; g.lineCap = 'round';
    if (name === 'moon') { var mg = g.createLinearGradient(-0.8, -0.8, 0.5, 0.8); mg.addColorStop(0, '#FFFDF2'); mg.addColorStop(1, '#B9B4A0'); g.fillStyle = mg; g.fill(p); } // the crescent is solid pearl
    if (name === 'sun') { var q = new Path2D(), i; for (i = 0; i < 12; i++) { q.moveTo(0.78 * Math.cos(i * PI / 6), 0.78 * Math.sin(i * PI / 6)); q.lineTo((i % 2 ? 0.94 : 1.06) * Math.cos(i * PI / 6), (i % 2 ? 0.94 : 1.06) * Math.sin(i * PI / 6)); } g.lineWidth = w * 0.6 / s; g.strokeStyle = 'rgba(255,226,150,0.9)'; g.stroke(q); }
    g.save(); g.translate(0.9 / s, 1.3 / s); g.lineWidth = (w + 1) / s; g.strokeStyle = 'rgba(8,5,2,0.62)'; g.stroke(p); g.restore();
    g.lineWidth = w / s; g.strokeStyle = goldFill(g, -0.8, -0.8, 0.8, 0.8); g.stroke(p);
    g.lineWidth = w * 0.34 / s; g.strokeStyle = 'rgba(255,246,214,0.75)'; g.stroke(p);
    g.restore();
  }

  /* ---------- an enamel disc in a gold rim: a charm on a chain, a planet on the wheel ---------- */
  // o: { chainFrom (y), ringed, text (a character to set on it) or glyph (a sign from GLYPH), pearl (a face of mother-of-pearl) }
  function disc(g, x, y, r, E, o) {
    o = o || {};
    var i;
    if (o.chainFrom !== undefined) {
      var ch = new Path2D(); ch.moveTo(x, o.chainFrom); ch.lineTo(x, y - r - 0.9 * U); wire(g, ch, 0.8, 0.9);
      for (var cy = o.chainFrom + 1.2 * U; cy < y - r - 1.6 * U; cy += 1.5 * U) bead(g, x, cy, 0.17 * U, 0.95);
      wire(g, circle(x, y - r - 0.45 * U, 0.5 * U), 0.9, 1);
    }
    g.save(); g.fillStyle = 'rgba(6,4,2,0.42)'; g.beginPath(); g.ellipse(x + 0.35 * U, y + 0.55 * U, r * 1.04, r * 1.04, 0, 0, TAU); g.fill(); g.restore();
    if (o.ringed) { wire(g, circle(x, y, r * 1.2), 0.8, 0.9); for (i = 0; i < 4; i++) bead(g, x + r * 1.2 * Math.cos(i * PI / 2 + PI / 4), y + r * 1.2 * Math.sin(i * PI / 2 + PI / 4), 0.2 * U, 1); }
    g.fillStyle = goldFill(g, x - r, y - r, x + r, y + r); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.lineWidth = 0.7; g.strokeStyle = 'rgba(60,34,8,0.8)'; g.stroke(circle(x, y, r)); g.stroke(circle(x, y, r * 0.83));
    g.save(); g.beginPath(); g.arc(x, y, r * 0.83, 0, TAU); g.clip();
    var eg = g.createRadialGradient(x - r * 0.2, y - r * 0.25, 0, x, y, r * 0.95); eg.addColorStop(0, E[1]); eg.addColorStop(0.55, E[1]); eg.addColorStop(1, E[0]); g.fillStyle = eg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    if (o.pearl) { g.save(); g.globalAlpha = 0.6; g.translate(x - r, y - r); g.scale(0.5, 0.5); g.fillStyle = g.createPattern(P.pearl(), 'repeat'); g.fillRect(0, 0, 4 * r, 4 * r); g.restore(); }
    else { g.save(); g.translate(x - MN, y - MN); g.globalAlpha = 0.26; g.fillStyle = g.createPattern(P.marble('none'), 'repeat'); g.fillRect(MN - r, MN - r, 2 * r, 2 * r); g.restore(); }
    var rg = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.05, x, y, r * 0.86); rg.addColorStop(0, 'rgba(255,255,255,0.3)'); rg.addColorStop(0.45, 'rgba(255,255,255,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.4)'); g.fillStyle = rg; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    g.restore();
    wire(g, circle(x, y, r * 0.72), 0.6, 0.55, true);
    if (o.glyph) glyph(g, o.glyph, x, y + (o.glyph === 'fire' || o.glyph === 'air' ? r * 0.04 : o.glyph === 'water' || o.glyph === 'earth' ? -r * 0.02 : 0), r * (o.glyphSize || 0.5), Math.max(1.6, r * 0.085));
    if (o.text) {
      g.font = '700 ' + Math.round(r * 1.02) + 'px ' + HAN; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(8,5,2,0.62)'; g.fillText(o.text, x + 0.9, y + r * 0.06 + 1.3);
      g.fillStyle = goldFill(g, x - r * 0.5, y - r * 0.5, x + r * 0.5, y + r * 0.5); g.fillText(o.text, x, y + r * 0.06);
    }
  }
  var HUNG = {};
  function hang(key, x, y, r, E, o) { // a charm on its chain from the rim of the wheel, drawn apart from the card
    if (HUNG[key]) return HUNG[key];
    var top = rimBelow(x) - 0.4 * U, len = y - top, pad = r * 0.5 + 8, w = Math.ceil(2 * (r * 1.25 + pad)), h = Math.ceil(len + r * 1.3 + pad + 4), c = canvasOf(w, h), g = c.getContext('2d');
    o.chainFrom = 4; disc(g, w / 2, 4 + len, r, E, o);
    return (HUNG[key] = { img: c, ax: x, ay: top, ox: w / 2, oy: 4, len: len, r: r });
  }
  // On a picture card two things hang under the wheel: the element of the day, and the sky of the day. The sky is two
  // planets hung from one beam, with the angle they stand at between them, read left to right like a sentence.
  var PEND = { el: { x: 0.4 * W, y: 1.232 * W, r: 3.9 * U }, sky: { x: 0.612 * W, y: 1.238 * W, r: 3.05 * U, dx: 5.8 * U }, one: { x: 0.505 * W, y: 1.232 * W, r: 3.9 * U } }; // one: where the element hangs when it hangs alone
  function yoke(key, a, b, type) {
    if (HUNG[key]) return HUNG[key];
    var S = PEND.sky, top = rimBelow(S.x) - 0.4 * U, drop = S.r + 2.7 * U, len = S.y - drop - top, pad = 10, w = Math.ceil(2 * (S.dx + S.r * 1.3) + 2 * pad), h = Math.ceil(len + drop + S.r * 1.4 + pad + 4), c = canvasOf(w, h), g = c.getContext('2d'), cx = w / 2, y0 = 4, by = y0 + len, my = by + drop, yy;
    var ch = new Path2D(); ch.moveTo(cx, y0); ch.lineTo(cx, by - 1.2 * U); wire(g, ch, 0.8, 0.9); for (yy = y0 + 1.2 * U; yy < by - 1.8 * U; yy += 1.5 * U) bead(g, cx, yy, 0.17 * U, 0.95); // the chain from the rim
    var tp = new Path2D(); tp.moveTo(cx, by); tp.lineTo(cx, my - 2.2 * U); wire(g, tp, 0.7, 0.85); // the thread the angle hangs by
    var bm = new Path2D(); bm.moveTo(cx - S.dx, by + 0.6 * U); bm.quadraticCurveTo(cx, by - 1.5 * U, cx + S.dx, by + 0.6 * U); wire(g, bm, 1.6, 1); // the beam: a shallow bow
    wire(g, circle(cx, by - 0.75 * U, 0.55 * U), 0.9, 1); bead(g, cx - S.dx, by + 0.6 * U, 0.3 * U, 1); bead(g, cx + S.dx, by + 0.6 * U, 0.3 * U, 1);
    disc(g, cx - S.dx, my, S.r, PLANET[a], { chainFrom: by + 0.8 * U, glyph: a, glyphSize: a === 'sun' ? 0.42 : 0.52 });
    disc(g, cx + S.dx, my, S.r, PLANET[b], { chainFrom: by + 0.8 * U, glyph: b, glyphSize: b === 'sun' ? 0.42 : 0.52 });
    glyph(g, type, cx, my + (type === 'trine' ? 0.2 * U : 0), 1.85 * U, 1.8);
    return (HUNG[key] = { img: c, ax: S.x, ay: top, ox: cx, oy: y0, len: len + drop, r: S.r });
  }
  function charm(g, x, y, r, el, o) { o = o || {}; disc(g, x, y, r, ENAMEL[el] || ENAMEL.none, { chainFrom: o.chainFrom, ringed: o.mine, text: EL_ZH[ELS.indexOf(el)] }); } // one of the five, with its character
  function rimBelow(x) { var dx = x - CX; return CY + Math.sqrt(Math.max(0, ROUT * ROUT - dx * dx)); }
  // where the four hang under the wheel: fire, earth, air, water, in a shallow necklace
  var CHARM = [0, 1, 2, 3].map(function (i) { var d = Math.abs(i - 1.5); return { x: (0.505 + (i - 1.5) * 0.108) * W, y: (1.258 - (d > 1 ? 0.03 : 0)) * W, r: 3.9 * U }; });

  /* ---------- a person's planets inside the wheel ---------- */
  var MED = 3.4 * U; // a medallion's radius
  // Where each medallion goes: on its own longitude, just inside the scale; when several crowd together they step inward in tiers.
  function place(planets) {
    var tiers = [RCORE - MED - 1.1 * U, RCORE - 3.25 * MED - 1.1 * U, RCORE - 5.5 * MED - 1.1 * U], order = planets.map(function (p, i) { return i; }).sort(function (a, b) { return planets[a].lon - planets[b].lon; }), out = [], used = [[], [], []];
    order.forEach(function (i) {
      var a = P.ringAngle(planets[i].lon), t, k, ok;
      for (t = 0; t < 3; t++) {
        var need = 2 * Math.asin(Math.min(1, MED * 1.06 / tiers[t])); ok = true;
        for (k = 0; k < used[t].length; k++) if (Math.abs(mod(a - used[t][k] + PI, TAU) - PI) < need) { ok = false; break; }
        if (ok) break;
      }
      if (t > 2) t = 2;
      used[t].push(a); out[i] = { name: planets[i].name, lon: planets[i].lon, a: a, r: tiers[t], x: CX + tiers[t] * Math.cos(a), y: CY + tiers[t] * Math.sin(a), tier: t };
    });
    return out;
  }
  var ASPECT = [[0, 6, 0], [60, 4, 1], [90, 5, 2], [120, 6, 1], [180, 6, 2]]; // angle, how close it must be, kind (1 easy, 2 hard)
  function aspects(planets) {
    var out = [], i, j, k;
    for (i = 0; i < planets.length; i++) for (j = i + 1; j < planets.length; j++) {
      var d = Math.abs(mod(planets[i].lon - planets[j].lon + 180, 360) - 180);
      for (k = 1; k < ASPECT.length; k++) if (Math.abs(d - ASPECT[k][0]) <= ASPECT[k][1]) out.push({ a: i, b: j, kind: ASPECT[k][2], off: Math.abs(d - ASPECT[k][0]) / ASPECT[k][1] });
    }
    out.sort(function (p, q) { return p.off - q.off; }); return out.slice(0, 9);
  }
  var RDOT = 0.19 * W; // the dotted circle the aspect lines are strung across
  function wheelLines(g, o, spots) {
    var i, a, p;
    // the twelve divisions, as hair-lines from the dotted circle out to the scale
    p = new Path2D(); for (i = 0; i < 12; i++) { a = P.ringAngle(i * 30); p.moveTo(CX + RDOT * Math.cos(a), CY + RDOT * Math.sin(a)); p.lineTo(CX + (RCORE - 0.4 * U) * Math.cos(a), CY + (RCORE - 0.4 * U) * Math.sin(a)); } wire(g, p, 0.8, 0.55);
    for (i = 0; i < 120; i++) { a = i * TAU / 120; bead(g, CX + RDOT * Math.cos(a), CY + RDOT * Math.sin(a), i % 10 === 0 ? 0.16 * U : 0.09 * U, 0.85); }
    g.lineWidth = 0.6; g.strokeStyle = rgba(GOLD, 0.26); g.stroke(circle(CX, CY, RDOT * 0.56)); g.stroke(circle(CX, CY, (RDOT + RCORE) / 2));
    // aspects, strung across the dotted circle
    aspects(o.planets || []).forEach(function (as) {
      var A = spots[as.a], B = spots[as.b], q = new Path2D(); q.moveTo(CX + RDOT * Math.cos(A.a), CY + RDOT * Math.sin(A.a)); q.lineTo(CX + RDOT * Math.cos(B.a), CY + RDOT * Math.sin(B.a));
      g.lineWidth = 1.1; g.strokeStyle = as.kind === 1 ? rgba(GOLD, 0.62 - 0.3 * as.off) : 'rgba(186,206,236,' + (0.56 - 0.26 * as.off) + ')'; g.stroke(q);
    });
    g.fillStyle = goldFill(g, CX - 2 * U, CY - 2 * U, CX + 2 * U, CY + 2 * U); g.fill(star4(CX, CY, 1.9 * U, 0.2)); g.save(); g.translate(CX, CY); g.rotate(PI / 4); g.fill(star4(0, 0, 1.05 * U, 0.26)); g.restore(); bead(g, CX, CY, 0.3 * U, 1);
    // the planets: a stem from the exact place on the scale, a foot on the dotted circle, the medallion itself
    spots.forEach(function (s) { var q = new Path2D(); q.moveTo(CX + RCORE * Math.cos(s.a), CY + RCORE * Math.sin(s.a)); q.lineTo(CX + RDOT * Math.cos(s.a), CY + RDOT * Math.sin(s.a)); wire(g, q, 0.7, 0.5, true); bead(g, CX + (RCORE - 0.2 * U) * Math.cos(s.a), CY + (RCORE - 0.2 * U) * Math.sin(s.a), 0.22 * U, 1); });
  }
  function wheelMedals(g, spots) { spots.slice().sort(function (p1, p2) { return p2.tier - p1.tier; }).forEach(function (s) { disc(g, s.x, s.y, MED, PLANET[s.name], { glyph: s.name, glyphSize: s.name === 'sun' ? 0.42 : 0.52 }); }); }

  /* ---------- a spray of leaves either side of the one charm on a picture card ---------- */
  function leafShape(len, wid, tip) { var p = new Path2D(); p.moveTo(0, 0); p.bezierCurveTo(len * 0.28, -wid, len * (0.7 + (tip || 0)), -wid * 0.6, len, 0); p.bezierCurveTo(len * (0.7 + (tip || 0)), wid * 0.6, len * 0.28, wid, 0, 0); p.closePath(); return p; }
  var SPRAY = { wood: [4.3, 1.25, 0.1, 'bud'], fire: [3.9, 1.5, 0.22, 'poppy'], earth: [3.2, 1.05, 0, 'wheat'], metal: [3.7, 0.95, 0.12, 'star'], water: [4.7, 0.9, 0.16, 'drop'], none: [4, 1.2, 0.1, 'bud'] }; // leaf length, width, tip pull, what ends the stem
  function spray(g, x, y, el, side) {
    var S = SPRAY[el] || SPRAY.none, E = ENAMEL[el] || ENAMEL.none, s = side, k, t;
    var stem = [5, 1.4, 8.6, 3.1, 12.6, 2.9, 16.4, 0.6, 19.2, -3.2, 20.6, -7.2], curl = [20.6, -7.2, 20.7, -9.3, 19.5, -10.4, 18.2, -9.7, 18.3, -8.3, 19.3, -8.1];
    var twig = [5.2, -1.2, 8.2, -2.6, 10.8, -5.4, 12, -8.6], twigCurl = [12, -8.6, 12.1, -10.1, 11, -10.7, 10.2, -9.8, 10.7, -9];
    function tr(a) { var o = []; for (var i = 0; i < a.length; i += 2) o.push(x + s * a[i] * U, y + a[i + 1] * U); return o; }
    function leafAt(run, tt, out, len, wid) {
      var q = along(tr(run), tt), ang = q[2] + out * s * 0.95;
      g.save(); g.translate(q[0], q[1]); g.rotate(ang); var lp = leafShape(len * U, wid * U, S[2]);
      g.fillStyle = E[0]; g.globalAlpha = 0.86; g.fill(lp); g.globalAlpha = 1;
      var lg = g.createLinearGradient(0, -wid * U, len * U, wid * U); lg.addColorStop(0, E[2]); lg.addColorStop(1, E[1]); g.globalAlpha = 0.55; g.fillStyle = lg; g.fill(lp); g.globalAlpha = 1;
      wire(g, lp, 0.75, 0.95); var rib = new Path2D(); rib.moveTo(0.3 * U, 0); rib.quadraticCurveTo(len * U * 0.5, -wid * U * 0.12, len * U * 0.93, 0); wire(g, rib, 0.5, 0.75, true); g.restore();
    }
    [[stem, 0.16, -1, 1], [stem, 0.33, 1, 0.94], [stem, 0.5, -1, 0.86], [stem, 0.66, 1, 0.76], [stem, 0.82, -1, 0.62], [twig, 0.3, 1, 0.66], [twig, 0.62, -1, 0.56]].forEach(function (L) { leafAt(L[0], L[1], L[2], S[0] * L[3], S[1] * L[3]); });
    wire(g, smoothPath(tr(stem.concat(curl.slice(2)))), 1, 1); wire(g, smoothPath(tr(twig.concat(twigCurl.slice(2)))), 0.8, 0.95);
    if (S[3] === 'wheat') { for (k = 0; k < 5; k++) { t = 0.58 + k * 0.09; var q = along(tr(stem), t); [-1, 1].forEach(function (o2) { g.save(); g.translate(q[0], q[1]); g.rotate(q[2] + o2 * s * 0.5); var gr = leafShape(1.5 * U, 0.42 * U, 0); g.fillStyle = goldFill(g, 0, -4, 12, 4); g.fill(gr); g.lineWidth = 0.5; g.strokeStyle = 'rgba(60,34,8,0.8)'; g.stroke(gr); g.restore(); }); } }
    var bx = x + s * 14.2 * U, by = y - 4.6 * U; // the flower rides in the crook of the stem
    if (S[3] === 'poppy' || S[3] === 'star' || S[3] === 'bud') {
      var n = S[3] === 'star' ? 6 : 5, pr = (S[3] === 'bud' ? 0.95 : 1.25) * U;
      for (k = 0; k < n; k++) { g.save(); g.translate(bx, by); g.rotate(k * TAU / n - PI / 2); var pet = S[3] === 'star' ? leafShape(pr * 1.5, pr * 0.34, 0.1) : leafShape(pr * 1.25, pr * 0.62, -0.12); g.fillStyle = S[3] === 'star' ? '#F6F1E2' : E[2]; g.globalAlpha = 0.92; g.fill(pet); g.globalAlpha = 1; wire(g, pet, 0.6, 0.95, true); g.restore(); }
      bead(g, bx, by, 0.3 * U, 1);
    } else if (S[3] === 'drop') {
      [[0, 0, 1], [-1.9, 1.5, 0.7], [1.4, 2.2, 0.6]].forEach(function (d) { var dx = bx + s * d[0] * U, dy = by + d[1] * U, r = 0.62 * U * d[2], dp = new Path2D(); dp.moveTo(dx, dy - r * 2.1); dp.bezierCurveTo(dx + r * 1.5, dy - r * 0.2, dx + r, dy + r, dx, dy + r); dp.bezierCurveTo(dx - r, dy + r, dx - r * 1.5, dy - r * 0.2, dx, dy - r * 2.1); g.fillStyle = E[2]; g.globalAlpha = 0.85; g.fill(dp); g.globalAlpha = 1; wire(g, dp, 0.6, 0.95, true); });
    }
    [[22.6, -5.2, 0.2], [23.4, -2.6, 0.15], [16.6, -10.4, 0.16], [8.2, -6.8, 0.14]].forEach(function (d) { bead(g, x + s * d[0] * U, y + d[1] * U, d[2] * U, 0.95); });
  }

  /* ---------- the halo a picture stands in front of ---------- */
  function halo(g, R, accent) {
    var E = ENAMEL[accent] || ENAMEL.none, i, a, p;
    g.save(); g.beginPath(); g.arc(0, 0, R, 0, TAU); g.clip();
    g.fillStyle = E[0]; g.fillRect(-R, -R, 2 * R, 2 * R);
    g.save(); g.globalAlpha = 0.62; g.rotate(0.5); g.scale(1.7, 1.7); g.translate(-MN * 0.37, -MN * 1.21); g.fillStyle = g.createPattern(P.marble(accent), 'repeat'); g.fillRect(-R * 2, -R * 2, 4 * R, 4 * R); g.restore();
    var rg = g.createRadialGradient(0, -R * 0.12, R * 0.08, 0, 0, R); rg.addColorStop(0, rgba(PALE, 0.2)); rg.addColorStop(0.5, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.56)'); g.fillStyle = rg; g.fillRect(-R, -R, 2 * R, 2 * R);
    g.restore();
    g.save(); g.lineWidth = 0.55; g.strokeStyle = rgba(GOLD, 0.42); // engine-turned rosette: hair circles, each touching the centre ring and the band
    for (i = 0; i < 24; i++) { a = i * TAU / 24; g.beginPath(); g.arc(0.535 * R * Math.cos(a), 0.535 * R * Math.sin(a), 0.235 * R, 0, TAU); g.stroke(); }
    g.strokeStyle = rgba(GOLD, 0.3); for (i = 0; i < 48; i++) { a = (i + 0.5) * TAU / 48; g.beginPath(); g.arc(0.66 * R * Math.cos(a), 0.66 * R * Math.sin(a), 0.11 * R, 0, TAU); g.stroke(); }
    g.restore();
    wire(g, circle(0, 0, 0.3 * R), 0.8, 0.7, true); wire(g, circle(0, 0, 0.77 * R), 1, 0.85); wire(g, circle(0, 0, 0.785 * R), 0.5, 0.6, true);
    p = new Path2D(); for (i = 0; i < 144; i++) { a = i * TAU / 144; var r0 = (i % 6 === 0 ? 0.74 : i % 2 ? 0.757 : 0.75) * R; p.moveTo(r0 * Math.cos(a), r0 * Math.sin(a)); p.lineTo(0.768 * R * Math.cos(a), 0.768 * R * Math.sin(a)); } wire(g, p, 0.5, 0.7, true);
    for (i = 0; i < 24; i++) { // the band: roundels and four-point stars turn about
      a = i * TAU / 24 - PI / 2; var x = 0.868 * R * Math.cos(a), y = 0.868 * R * Math.sin(a), rr = 0.058 * R;
      g.save(); g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fillStyle = 'rgba(6,4,3,0.34)'; g.fill(); g.restore();
      wire(g, circle(x, y, rr), 0.8, 0.9); wire(g, circle(x, y, rr * 0.72), 0.45, 0.6, true);
      if (i % 2) { p = new Path2D(); for (var k = 0; k < 6; k++) { var b = k * TAU / 6 + a; p.moveTo(x, y); p.quadraticCurveTo(x + rr * 0.5 * Math.cos(b + 0.5), y + rr * 0.5 * Math.sin(b + 0.5), x + rr * 0.66 * Math.cos(b), y + rr * 0.66 * Math.sin(b)); p.quadraticCurveTo(x + rr * 0.5 * Math.cos(b - 0.5), y + rr * 0.5 * Math.sin(b - 0.5), x, y); } g.fillStyle = E[2]; g.globalAlpha = 0.5; g.fill(p); g.globalAlpha = 1; wire(g, p, 0.45, 0.85, true); bead(g, x, y, 0.1 * rr + 0.8, 1); }
      else { g.fillStyle = goldFill(g, x - rr, y - rr, x + rr, y + rr); g.fill(star4(x, y, rr * 0.64, 0.26)); g.lineWidth = 0.4; g.strokeStyle = 'rgba(60,34,8,0.7)'; g.stroke(star4(x, y, rr * 0.64, 0.26)); }
      var am = a + TAU / 48, mx = 0.868 * R * Math.cos(am), my = 0.868 * R * Math.sin(am); bead(g, mx, my, 0.011 * R, 0.95);
      bead(g, 0.905 * R * Math.cos(am), 0.905 * R * Math.sin(am), 0.006 * R, 0.8); bead(g, 0.831 * R * Math.cos(am), 0.831 * R * Math.sin(am), 0.006 * R, 0.8);
    }
    wire(g, circle(0, 0, 0.945 * R), 0.9, 0.85); for (i = 0; i < 96; i++) { a = i * TAU / 96; bead(g, 0.968 * R * Math.cos(a), 0.968 * R * Math.sin(a), 0.0072 * R, 0.9); }
    wire(g, circle(0, 0, 0.992 * R), 2, 1);
  }
  function inlaid(pic, px, grain) { // the drawing warmed like old enamel, with the painting's own tesserae laid into it
    var c = canvasOf(px, px), g = c.getContext('2d'), t = canvasOf(px, px), q = t.getContext('2d');
    q.fillStyle = q.createPattern(P.tessera(), 'repeat'); q.fillRect(0, 0, px, px); q.globalCompositeOperation = 'destination-in'; q.drawImage(pic, 0, 0); // the grain only where the drawing is, and only as solid as the drawing is
    g.drawImage(pic, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(250,226,180,0.1)'; g.fillRect(0, 0, px, px);
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = grain; g.drawImage(t, 0, 0);
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop'; var lg = g.createLinearGradient(px * 0.15, px * 0.1, px * 0.85, px * 0.9); lg.addColorStop(0, 'rgba(255,250,236,0.1)'); lg.addColorStop(0.5, 'rgba(255,250,236,0)'); lg.addColorStop(1, 'rgba(36,16,6,0.2)'); g.fillStyle = lg; g.fillRect(0, 0, px, px); // one light over the whole of it, from the upper left like the light inside it
    g.globalCompositeOperation = 'source-over';
    return c;
  }
  function setIn(pic, px) { var pad = 4, c = canvasOf(px + pad * 2, px + pad * 2); c.getContext('2d').drawImage(pic, pad, pad); return c; } // her own picture is set as it is: it has its gold wire and its grain already
  function wired(pic, px) { // the picture with one gold wire run round its outline, as an enameller would set it
    var pad = 4, c = canvasOf(px + pad * 2, px + pad * 2), g = c.getContext('2d'), i;
    for (i = 0; i < 16; i++) g.drawImage(pic, pad + 2.1 * Math.cos(i * TAU / 16), pad + 2.1 * Math.sin(i * TAU / 16));
    g.globalCompositeOperation = 'source-in'; g.fillStyle = goldFill(g, 0, 0, px, px); g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-out'; for (i = 0; i < 9; i++) g.drawImage(pic, pad, pad); // the wire is only the rim: glass stays clear
    g.globalCompositeOperation = 'source-over'; g.drawImage(pic, pad, pad); return c;
  }

  /* ---------- faces ---------- */
  var FACE = {}, kept = 0, SPOTS = {};
  function keep(key, c) { if (++kept > 9) { FACE = {}; kept = 1; } FACE[key] = c; return c; } // a face is some megabytes: only a hand of them is held
  function planetKey(pl) { return (pl || []).map(function (p) { return p.name.slice(0, 2) + Math.round(p.lon * 10); }).join(''); }
  // o: { ground, planets [{name, lon}], today, you (which of the four elements: 0 fire, 1 earth, 2 air, 3 water), date }
  function chart(o) {
    var key = ['chart', o.ground, o.mood, o.date, o.fonts, planetKey(o.planets)].join('|'); if (FACE[key]) return FACE[key];
    var src = P.plate(o.ground, o.mood), c = canvasOf(W, H), g = c.getContext('2d'), spots = place(o.planets || []); g.drawImage(src, 0, 0);
    SPOTS[planetKey(o.planets)] = spots; wheelLines(g, o, spots);
    titleLine(g, [[o.date, CAPS, '400 ']], 2.5 * U, 0.42 * U, P.lookOf(o.mood) !== 'gold');
    var R = Math.ceil(RCORE + 2 * U), m = canvasOf(2 * R, 2 * R), mg = m.getContext('2d'); mg.translate(R - CX, R - CY); wheelMedals(mg, spots);
    c.medals = { img: m, x: CX - R, y: CY - R, w: 2 * R, h: 2 * R }; c.spots = spots; // the planets stand a little off the card: the scene sets them there
    return keep(key, finish(c));
  }
  function chartCharms(o) { // the four elements of the zodiac, hung beneath the wheel; today's a little larger, one's own ringed
    return CHARM.map(function (m, i) { var big = i === o.today; return hang(['w', i, big, i === o.you].join('|'), m.x, m.y + (big ? 0.4 * U : 0), m.r * (big ? 1.2 : 1), ENAMEL[WEST_ENAMEL[i]], { ringed: i === o.you, glyph: WEST[i], glyphSize: 0.46 }); });
  }
  function spotsOf(planets) { var k = planetKey(planets); return SPOTS[k] || (SPOTS[k] = place(planets || [])); }
  function planetAt(planets, x, y) { var s = spotsOf(planets), best = -1, bd = MED * 1.25; for (var i = 0; i < s.length; i++) { var d = Math.hypot(x - s[i].x, y - s[i].y); if (d < bd) { bd = d; best = i; } } return best; }
  // o: { ground, accent, today (which of the five), id (what to draw), kind ('go' | 'eat' | 'drink'), zh, en }
  function picture(o) {
    var own = o.own !== false && !!(root.TSPics && root.TSPics.ready(o.id)); // her own picture of the thing has come: the card is cut with it (and cut again if it comes after)
    var key = ['pic', o.ground, o.mood, o.accent, o.id, o.zh, o.en, o.gilt, o.plain, o.fonts, o.sky ? o.sky.a + o.sky.b + o.sky.type : '', own ? 'own' : ''].join('|'); if (FACE[key]) return FACE[key];
    var src = P.plate(o.ground, o.mood), c = canvasOf(W, H), g = c.getContext('2d'), R = RIN + 2; g.drawImage(src, 0, 0);
    g.save(); g.translate(CX, CY); halo(g, R, o.accent);
    var px = Math.round(R * (o.kind === 'drink' ? 1.96 : 1.86)), hers = own ? root.TSPics.get(o.id, px) : null, pic = hers || (root.TSFood && root.TSFood.has(o.id) ? root.TSFood.draw(o.id, px, o.gilt !== false) : null);
    if (pic) {
      var gl = g.createRadialGradient(0, -R * 0.06, R * 0.05, 0, 0, R * 0.8); gl.addColorStop(0, rgba(PALE, 0.5)); gl.addColorStop(0.55, rgba(PALE, 0.24)); gl.addColorStop(1, rgba(PALE, 0)); g.fillStyle = gl; g.beginPath(); g.arc(0, 0, R * 0.8, 0, TAU); g.fill(); // the halo is lightest behind the thing itself, so a dark glass still stands clear of it
      var wp = hers ? setIn(hers, px) : wired(o.plain ? pic : inlaid(pic, px, o.kind === 'drink' ? 0.2 : 0.46), px), m = Math.round(4 * U); if (!hers && pic.over) wp.getContext('2d').drawImage(pic.over, 4, 4); // steam is laid on after the wire: none is run round it
      var sub = canvasOf(wp.width + 2 * m, wp.height + 2 * m), sg = sub.getContext('2d');
      sg.shadowColor = 'rgba(0,0,0,0.6)'; sg.shadowBlur = 2.4 * U; sg.shadowOffsetX = 0.5 * U; sg.shadowOffsetY = 1.1 * U; sg.drawImage(wp, m, m);
      c.subject = { img: sub, x: CX - sub.width / 2, y: CY - sub.height / 2, w: sub.width, h: sub.height }; // the thing itself stands a little off the card: the scene sets it there
    }
    g.restore();
    var el = ELS[o.today] || 'none', sk = o.sky && PLANET[o.sky.a] && PLANET[o.sky.b] && GLYPH[o.sky.type] ? o.sky : null, at = sk ? PEND.el : PEND.one;
    if (P.lookOf(o.mood) === 'dusk') { /* on a tired day poppies stand at the foot of the card: no sprays over them */ }
    else if (sk) { spray(g, PEND.el.x, PEND.el.y, el, -1); spray(g, PEND.sky.x + 5 * U, PEND.el.y, el, 1); } else { spray(g, at.x, at.y, el, -1); spray(g, at.x, at.y, el, 1); } // the leaves stand outside whatever hangs there
    if (o.today >= 0) c.charm = hang('p|' + el + (sk ? '|l' : ''), at.x, at.y, at.r, ENAMEL[el] || ENAMEL.none, { text: EL_ZH[ELS.indexOf(el)] });
    if (sk) c.sky = yoke(['y', sk.a, sk.b, sk.type].join('|'), sk.a, sk.b, sk.type);
    c.pend = sk ? 2 : 1;
    var parts = []; if (o.zh) parts.push([o.zh, HAN, '600 ', 0.92]); if (o.zh && o.en) parts.push(['·', CAPS, '400 ']); if (o.en) parts.push([o.en, CAPS, '400 ']);
    titleLine(g, parts, 2.7 * U, 0.5 * U, P.lookOf(o.mood) !== 'gold');
    return keep(key, finish(c));
  }
  function back(o) {
    var key = ['back', o.ground].join('|'); if (FACE[key]) return FACE[key]; // the back is the same in every mood
    var c = canvasOf(W, H), g = c.getContext('2d'), i, a, R = RIN * 0.9; g.drawImage(P.back(o.ground), 0, 0);
    g.save(); g.translate(W / 2, H / 2);
    var rg = g.createRadialGradient(0, 0, 0, 0, 0, R); rg.addColorStop(0, 'rgba(0,0,0,0.5)'); rg.addColorStop(0.7, 'rgba(0,0,0,0.3)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = rg; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill();
    g.lineWidth = 0.55; g.strokeStyle = rgba(GOLD, 0.4); for (i = 0; i < 24; i++) { a = i * TAU / 24; g.beginPath(); g.arc(0.3 * R * Math.cos(a), 0.3 * R * Math.sin(a), 0.3 * R, 0, TAU); g.stroke(); }
    wire(g, circle(0, 0, 0.6 * R), 1, 0.9); wire(g, circle(0, 0, 0.63 * R), 0.5, 0.6, true);
    for (i = 0; i < 48; i++) { a = i * TAU / 48; bead(g, 0.69 * R * Math.cos(a), 0.69 * R * Math.sin(a), (i % 4 ? 0.007 : 0.013) * R, 0.9); }
    var p = new Path2D(); for (i = 0; i < 16; i++) { a = i * TAU / 16; p.moveTo(0.1 * R * Math.cos(a), 0.1 * R * Math.sin(a)); p.lineTo((i % 2 ? 0.34 : 0.52) * R * Math.cos(a), (i % 2 ? 0.34 : 0.52) * R * Math.sin(a)); } wire(g, p, 0.6, 0.7, true);
    g.fillStyle = goldFill(g, -R * 0.2, -R * 0.2, R * 0.2, R * 0.2); var st = star4(0, 0, 0.26 * R, 0.2); g.fill(st); g.lineWidth = 0.6; g.strokeStyle = 'rgba(60,34,8,0.8)'; g.stroke(st);
    g.rotate(PI / 4); var st2 = star4(0, 0, 0.15 * R, 0.24); g.fillStyle = goldFill(g, -R * 0.1, -R * 0.1, R * 0.1, R * 0.1); g.fill(st2); g.stroke(st2);
    bead(g, 0, 0, 0.03 * R, 1);
    g.restore();
    return keep(key, finish(c));
  }

  /* ---------- what moves, drawn over a face in the picture's own measure ---------- */
  var MARK = ROUT + 1.2 * U; // the Sun and the Moon of today ride on the outer rim of the ring
  function ringPoint(lon, r) { var a = P.ringAngle(lon); return [CX + r * Math.cos(a), CY + r * Math.sin(a), a]; }
  function sunMark(g, lon, lit) {
    var q = ringPoint(lon, MARK), x = q[0], y = q[1], r = 2.5 * U, i, p = new Path2D();
    var gl = g.createRadialGradient(x, y, 0, x, y, r * 3.4); gl.addColorStop(0, 'rgba(255,214,120,' + 0.55 * lit + ')'); gl.addColorStop(1, 'rgba(255,214,120,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 3.4, 0, TAU); g.fill();
    for (i = 0; i < 16; i++) { var a = i * TAU / 16, r1 = (i % 2 ? 1.5 : 1.95) * r; p.moveTo(x + 1.16 * r * Math.cos(a), y + 1.16 * r * Math.sin(a)); p.lineTo(x + r1 * Math.cos(a), y + r1 * Math.sin(a)); }
    wire(g, p, 0.9, 1);
    g.fillStyle = 'rgba(8,5,2,0.5)'; g.beginPath(); g.arc(x + 0.6, y + 1, r * 1.03, 0, TAU); g.fill();
    var rg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r); rg.addColorStop(0, '#FFF8DC'); rg.addColorStop(0.5, '#F6CE74'); rg.addColorStop(1, '#C0832A'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.lineWidth = 0.6; g.strokeStyle = 'rgba(60,34,8,0.8)'; g.stroke(circle(x, y, r)); wire(g, circle(x, y, r * 0.62), 0.5, 0.7, true);
  }
  function moonMark(g, lon, k, waxing, lit) { // k: how much of the face is lit
    var q = ringPoint(lon, MARK), x = q[0], y = q[1], r = 3.15 * U;
    var gl = g.createRadialGradient(x, y, r * 0.6, x, y, r * 3); gl.addColorStop(0, 'rgba(214,230,255,' + 0.5 * lit + ')'); gl.addColorStop(1, 'rgba(214,230,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 3, 0, TAU); g.fill();
    g.fillStyle = 'rgba(8,5,2,0.5)'; g.beginPath(); g.arc(x + 0.7, y + 1.1, r * 1.04, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
    g.fillStyle = '#131C2A'; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    var s = waxing ? 1 : -1, t = 1 - 2 * k, lp = new Path2D(); // the lit limb is a half disc, the terminator half an ellipse
    lp.moveTo(x, y - r); lp.arc(x, y, r, -PI / 2, PI / 2, s < 0); lp.ellipse(x, y, Math.abs(t) * r, r, 0, PI / 2, -PI / 2, (t > 0) === (s > 0)); lp.closePath();
    var rg = g.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r * 1.1); rg.addColorStop(0, '#FFFDF2'); rg.addColorStop(0.6, '#EDE6CE'); rg.addColorStop(1, '#BDB59C'); g.fillStyle = rg; g.fill(lp);
    g.globalAlpha = 0.22; g.fillStyle = '#8C8670'; [[-0.3, -0.25, 0.22], [0.25, 0.1, 0.3], [-0.1, 0.45, 0.18], [0.4, -0.45, 0.14]].forEach(function (m) { g.beginPath(); g.arc(x + m[0] * r, y + m[1] * r, m[2] * r, 0, TAU); g.fill(); });
    g.restore();
    wire(g, circle(x, y, r), 1, 1); wire(g, circle(x, y, r * 1.28), 0.5, 0.6, true);
    for (var i = 0; i < 4; i++) bead(g, x + r * 1.28 * Math.cos(i * PI / 2), y + r * 1.28 * Math.sin(i * PI / 2), 0.14 * U, 0.95);
  }
  function signPath(i) { var a0 = P.ringAngle(i * 30), a1 = P.ringAngle(i * 30 + 29.99), p = new Path2D(), ccw = a1 < a0; p.arc(CX, CY, ROUT - 0.5 * U, a0, a1, ccw); p.arc(CX, CY, RIN + 0.3 * U, a1, a0, !ccw); p.closePath(); return p; }
  function charmAt(x, y) { for (var i = 0; i < CHARM.length; i++) { var m = CHARM[i]; if (Math.hypot(x - m.x, y - m.y) < m.r * 1.5) return i; } return -1; }

  root.TSCard = { W: W, H: H, U: U, CX: CX, CY: CY, RIN: RIN, ROUT: ROUT, RCORE: RCORE, MED: MED, CORNER: CORNER, CHARM: CHARM, PEND: PEND, ENAMEL: ENAMEL, PLANET: PLANET, ELS: ELS, WEST: WEST, chart: chart, chartCharms: chartCharms, picture: picture, back: back, edgePath: edgePath, finish: finish, shade: shade,
    sunMark: sunMark, moonMark: moonMark, signPath: signPath, ringPoint: ringPoint, charmAt: charmAt, planetAt: planetAt, spotsOf: spotsOf, charm: charm, disc: disc, glyph: glyph, wire: wire, bead: bead, circle: circle, star4: star4, goldFill: goldFill, halo: halo, spaced: spaced, inlaid: inlaid, wired: wired,
    forget: function () { FACE = {}; kept = 0; } };
})(typeof window !== 'undefined' ? window : this);
