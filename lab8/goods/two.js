/* Two people's skies as one picture, or one person's, drawn with the card's own painting: what could be sold as a print.
   Every measure is in the painting's own pixels (880 by 1320), so nothing is scaled up: the pair is 1500 by 1200, 5 to 4, the shape of a 20 by 16 inch frame.

   TSPair.draw({ a: { planets, ground, date }, b: { planets, ground, date } or null, line }) gives a canvas, with .ties: the planets the gold threads join.
   No filter and no letter-spacing of the canvas is used: Safari has neither. */
window.TSPair = (function () {
  'use strict';
  var K = window.TSCard, P = window.TSPaint, W = K.W, H = K.H, U = K.U, PI = Math.PI, TAU = PI * 2;
  var CAPS = 'Cinzel,"Noto Serif SC",serif', SERIF = '"Cormorant Garamond","Noto Serif SC",serif';
  function cv(w, h) { var c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; }
  function soften(src, by) { // a wide soft edge without a blur filter: made very small and drawn up again, twice
    var k = Math.max(1, by / 3), a = cv(Math.max(2, src.width / k), Math.max(2, src.height / k)), b = cv(src.width, src.height), i, z;
    a.getContext('2d').drawImage(src, 0, 0, a.width, a.height);
    for (i = 0; i < 2; i++) { z = cv(Math.max(2, a.width / 2), Math.max(2, a.height / 2)); z.getContext('2d').drawImage(a, 0, 0, z.width, z.height); a.getContext('2d').clearRect(0, 0, a.width, a.height); a.getContext('2d').drawImage(z, 0, 0, a.width, a.height); }
    b.getContext('2d').imageSmoothingQuality = 'high'; b.getContext('2d').drawImage(a, 0, 0, b.width, b.height); return b;
  }
  function wide(g, s, sp) { var w = 0, i, a = Array.from(s); for (i = 0; i < a.length; i++) w += g.measureText(a[i]).width + (i < a.length - 1 ? sp : 0); return w; }
  function gilt(g, s, x, y, font, sp, size) { // letters of gold with a dark edge under them, set one at a time
    g.save(); g.font = font; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; var w = wide(g, s, sp), px = x - w / 2, fill = K.goldFill(g, x - w / 2, y - size, x + w / 2, y + size * 0.3);
    Array.from(s).forEach(function (c) { g.fillStyle = 'rgba(6,3,2,.85)'; g.fillText(c, px + 1.5, y + 2.5); g.fillStyle = fill; g.fillText(c, px, y); px += g.measureText(c).width + sp; }); g.restore(); return w;
  }
  function pool(g, x, y, rx, ry, a) { // a quiet dark place for words to stand on
    g.save(); g.translate(x, y); g.scale(1, ry / rx); var f = g.createRadialGradient(0, 0, rx * 0.15, 0, 0, rx); f.addColorStop(0, 'rgba(5,3,8,' + a + ')'); f.addColorStop(0.55, 'rgba(5,3,8,' + a * 0.72 + ')'); f.addColorStop(1, 'rgba(5,3,8,0)'); g.fillStyle = f; g.fillRect(-rx, -rx, 2 * rx, 2 * rx); g.restore();
  }
  function sway(w, h, n) { var s = [], y; for (y = -12; y <= h + 12; y += 6) s.push([w / 2 + n * Math.sin(TAU * y / h) * (0.35 + 0.65 * Math.sin(PI * Math.min(1, Math.max(0, y / h)))), y]); return s; }
  var SLOW = /uranus|neptune|pluto/; // the slow ones stand alike in everybody of an age: a thread to one of them says nothing of the two
  function tiesOf(pa, pb) { // together, a third of the circle apart, a sixth apart
    var t = []; pa.forEach(function (p) { pb.forEach(function (q) { if (SLOW.test(p.name) || SLOW.test(q.name)) return; var d = Math.abs(((p.lon - q.lon + 540) % 360) - 180); [[0, 6], [120, 4], [60, 3]].forEach(function (k) { var off = Math.abs(d - k[0]); if (off < k[1]) t.push({ p: p, q: q, kind: k[0], off: off / k[1] }); }); }); });
    return t.sort(function (m, n) { return (m.kind === 0 ? 0 : 1) - (n.kind === 0 ? 0 : 1) || m.off - n.off; }).slice(0, 7);
  }

  function pair(o) {
    var w = 1500, h = 1200, c = cv(w, h), g = c.getContext('2d'), R = K.ROUT + 1.1 * U, dx = o.dx || 304, y0 = o.y0 || 548, xa = w / 2 - dx, xb = w / 2 + dx, top = y0 - K.CY;
    // the ground: each has the whole painting, the left one turned about, so its Suns stand at the two outer corners and the clouds meet in the middle
    var left = P.plate(o.a.ground, null), right = P.plate(o.b.ground, null), seam = sway(w, h, 60);
    g.save(); g.translate(xa + K.CX, top); g.scale(-1, 1); g.drawImage(left, 0, 0); g.restore();
    var half = cv(w, h), q = half.getContext('2d'); q.drawImage(right, xb - K.CX, top); q.globalCompositeOperation = 'destination-in'; q.fillStyle = '#000'; q.beginPath(); q.moveTo(w + 60, -60); q.lineTo(seam[0][0], -60); seam.forEach(function (p) { q.lineTo(p[0], p[1]); }); q.lineTo(w + 60, h + 60); q.closePath(); q.fill(); g.drawImage(half, 0, 0);
    var line = new Path2D(); seam.forEach(function (p, i) { if (i) line.lineTo(p[0], p[1]); else line.moveTo(p[0], p[1]); }); K.wire(g, line, 4, 1);
    var fa = K.chart({ ground: o.a.ground, mood: null, planets: o.a.planets, date: '', fonts: true }), fb = K.chart({ ground: o.b.ground, mood: null, planets: o.b.planets, date: '', fonts: true });
    function disc(src, x, al) { g.save(); g.globalAlpha = al === undefined ? 1 : al; g.beginPath(); g.arc(x, y0, R, 0, TAU); g.clip(); g.drawImage(src, x - K.CX, y0 - K.CY); g.restore(); }
    [xa, xb].forEach(function (x) { g.save(); g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 46; g.shadowOffsetY = 12; g.fillStyle = '#000'; g.beginPath(); g.arc(x, y0, R - 2, 0, TAU); g.fill(); g.restore(); });
    disc(fa, xa); disc(fb, xb);
    // where they lie over one another both show through, and it is lighter there
    g.save(); g.beginPath(); g.arc(xb, y0, R, 0, TAU); g.clip(); disc(fa, xa, 0.5); g.restore();
    g.save(); g.beginPath(); g.arc(xa, y0, R, 0, TAU); g.clip(); g.beginPath(); g.arc(xb, y0, R, 0, TAU); g.clip(); var l = g.createRadialGradient(w / 2, y0, 10, w / 2, y0, 290); l.addColorStop(0, 'rgba(255,206,120,.36)'); l.addColorStop(1, 'rgba(255,180,90,.05)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = l; g.fillRect(0, 0, w, h); g.restore();
    [xa, xb].forEach(function (x) { K.wire(g, K.circle(x, y0, R - 1), 2.8, 1); });
    function at(f, pl, x) { return pl.map(function (p, i) { var s = f.spots[i]; return { name: p.name, lon: p.lon, x: x + s.x - K.CX, y: y0 + s.y - K.CY }; }); }
    var pa = at(fa, o.a.planets, xa), pb = at(fb, o.b.planets, xb), kept = tiesOf(pa, pb);
    kept.forEach(function (t, i) { var z = new Path2D(), mx = (t.p.x + t.q.x) / 2, my = (t.p.y + t.q.y) / 2 - 26 + 9 * i; z.moveTo(t.p.x, t.p.y); z.quadraticCurveTo(mx, my, t.q.x, t.q.y); g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineWidth = 8; g.strokeStyle = 'rgba(255,190,96,.17)'; g.stroke(z); g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,224,160,.88)'; g.stroke(z); g.restore(); });
    [[fa, xa], [fb, xb]].forEach(function (z) { g.drawImage(z[0].medals.img, z[1] + z[0].medals.x - K.CX, y0 + z[0].medals.y - K.CY, z[0].medals.w, z[0].medals.h); });
    [pa, pb].forEach(function (z) { z.forEach(function (p) { if (kept.some(function (t) { return t.p === p || t.q === p; })) K.wire(g, K.circle(p.x, p.y, K.MED * 1.22), 1.5, 1); }); });
    // the words: a date under each wheel, the line of their own between
    var ty = y0 + R + 96; [[o.a.date, xa], [o.b.date, xb]].forEach(function (d) { if (!d[0]) return; pool(g, d[1], ty - 15, 280, 74, 0.8); gilt(g, d[0], d[1], ty, '600 42px ' + CAPS, 5, 42); });
    if (o.line) { var fs = 46, lw; g.save(); do { fs -= 2; g.font = 'italic 600 ' + fs + 'px ' + SERIF; lw = wide(g, o.line, 1.5); } while (lw > 860 && fs > 24); g.restore(); pool(g, w / 2, ty + 72, Math.max(260, lw * 0.8), 78, 0.86); gilt(g, o.line, w / 2, ty + 86, 'italic 600 ' + fs + 'px ' + SERIF, 1.5, fs); }
    c.ties = kept.map(function (t) { return { a: t.p.name, b: t.q.name, kind: t.kind }; });
    return c;
  }
  function one(o) {
    var c = cv(W, H), g = c.getContext('2d'), f = K.chart({ ground: o.a.ground, mood: null, planets: o.a.planets, date: o.a.date || '', fonts: true }); g.drawImage(P.plate(o.a.ground, null), 0, 0); g.drawImage(f, 0, 0); g.drawImage(f.medals.img, f.medals.x, f.medals.y, f.medals.w, f.medals.h); c.ties = [];
    if (o.line) { var fs = 42, lw; g.save(); do { fs -= 2; g.font = 'italic 600 ' + fs + 'px ' + SERIF; lw = wide(g, o.line, 1); } while (lw > 520 && fs > 18); g.restore(); pool(g, W / 2, 1106, Math.max(200, lw * 0.72), 60, 0.8); gilt(g, o.line, W / 2, 1118, 'italic 600 ' + fs + 'px ' + SERIF, 1, fs); }
    return c;
  }
  return { draw: function (o) { return o.b ? pair(o) : one(o); }, ties: tiesOf };
})();
