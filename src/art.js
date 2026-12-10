/* Today's Sign: flat pictures of what to eat, what to drink and where to go.
   Each one is drawn from a few plain shapes; the scene then sets it in tesserae. */
(function (root) {
  'use strict';
  var INK = '#1E1826', PAPER = '#F4EFE6';
  var FOOD = { red: '#D8432B', yellow: '#F0B53A', green: '#4E9D5B', white: '#FBF6EA', dark: '#4A2F3A' };
  function rgb(hex) { var n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function hex(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function lum(h) { var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function contrast(a, b) { var la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
  function mix(a, b, t) { var x = rgb(a), y = rgb(b); return hex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]); }
  // keep a fill readable against its neighbours by nudging it toward ink or paper
  function distinct(c, others) {
    for (var i = 0; i < others.length; i++) if (contrast(c, others[i]) < 1.4) return mix(c, lum(others[i]) > 0.4 ? INK : PAPER, 0.38);
    return c;
  }


  function poly(ctx, pts, fill) { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  function oval(ctx, x, y, rx, ry, fill, rot, a0, a1) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, a0 === undefined ? 0 : a0, a1 === undefined ? Math.PI * 2 : a1); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  function box(ctx, x, y, w, h, fill, r) {
    ctx.beginPath();
    if (r) { ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
    else ctx.rect(x, y, w, h);
    ctx.fillStyle = fill; ctx.fill();
  }
  function line(ctx, x1, y1, x2, y2, color, w) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); }
  function arc(ctx, x, y, r, a0, a1, color, w) { ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); }
  function star4(ctx, x, y, r, fill) {
    ctx.beginPath();
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * 0.3 : r; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  }
  // steam: wavy strokes that rise and loop
  function steam(ctx, x, y, color, t, n, h) {
    h = h || 70;
    for (var i = 0; i < n; i++) {
      var ox = x + (i - (n - 1) / 2) * 34, ph = (t + i / n) * Math.PI * 2;
      ctx.beginPath();
      for (var s = 0; s <= 10; s++) { var yy = y - s / 10 * h, xx = ox + Math.sin(ph + s * 0.9) * 9; ctx[s ? 'lineTo' : 'moveTo'](xx, yy); }
      ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
    }
  }

  // c = { V: the vessel or main shape, D: small dark details, F: the food, the drink or the bright part, A: whatever shows through }
  var OBJ = {
    martini: { l: 92, r: 92, draw: function (ctx, c, t) {
      poly(ctx, [-92, -205, 92, -205, 0, -98], c.V); poly(ctx, [-64, -189, 64, -189, 0, -114], c.F);
      box(ctx, -5, -102, 10, 96, c.V); oval(ctx, 0, -6, 54, 9, c.V);
      var bob = Math.sin(t * Math.PI * 2) * 4; line(ctx, 66, -226 + bob, 8, -160 + bob, mark(c), 5); oval(ctx, 28, -182 + bob, 13, 13, distinct('#6F8C3A', [c.F, c.V]));
    } },
    coupe: { l: 100, r: 100, draw: function (ctx, c, t) {
      oval(ctx, 0, -188, 100, 80, c.V, 0, 0, Math.PI); oval(ctx, 0, -188, 82, 60, c.F, 0, 0, Math.PI);
      for (var i = 0; i < 3; i++) { var p = (t + i / 3) % 1; oval(ctx, -30 + i * 30, -150 - p * 32, 5, 5, c.V); }
      box(ctx, -5, -112, 10, 106, c.V); oval(ctx, 0, -6, 54, 9, c.V);
    } },
    rocks: { l: 78, r: 78, draw: function (ctx, c, t) {
      poly(ctx, [-78, -150, 78, -150, 64, 0, -64, 0], c.V); poly(ctx, [-68, -98, 68, -98, 59, -10, -59, -10], c.F);
      var bob = Math.sin(t * Math.PI * 2) * 4;
      ctx.save(); ctx.translate(-14, -62 + bob); ctx.rotate(0.3); box(ctx, -22, -22, 44, 44, c.V); ctx.restore();
      ctx.save(); ctx.translate(28, -48 - bob); ctx.rotate(-0.25); box(ctx, -17, -17, 34, 34, c.V); ctx.restore();
    } },
    highball: { l: 54, r: 66, draw: function (ctx, c, t) {
      box(ctx, -54, -236, 108, 236, c.V); box(ctx, -44, -196, 88, 186, c.F);
      for (var i = 0; i < 3; i++) { var p = (t + i / 3) % 1; oval(ctx, -22 + i * 22, -22 - p * 150, 6, 6, c.V); }
      line(ctx, 14, -206, 62, -292, contrast(c.D, c.A) < 1.6 ? c.V : c.D, 7);
    } },
    carafe: { l: 64, r: 150, draw: function (ctx, c) {
      poly(ctx, [-22, -236, 22, -236, 26, -176, 64, -118, 64, -12, 52, 0, -52, 0, -64, -12, -64, -118, -26, -176], c.V);
      box(ctx, -64, -86, 128, 30, c.F);
      poly(ctx, [88, -56, 148, -56, 140, 0, 96, 0], c.V); oval(ctx, 118, -56, 30, 7, c.F);
    } },
    cup: { l: 72, r: 112, draw: function (ctx, c, t) {
      arc(ctx, 72, -68, 34, -Math.PI / 2, Math.PI / 2, c.V, 16);
      box(ctx, -72, -132, 144, 132, c.V, 18); oval(ctx, 0, -124, 58, 12, c.F);
      steam(ctx, 0, -150, c.V, t, 2, 64);
    } },
    teapot: { l: 146, r: 138, draw: function (ctx, c, t) {
      arc(ctx, 92, -92, 44, -1.2, 1.2, c.V, 16);
      poly(ctx, [-70, -124, -146, -172, -132, -186, -58, -154], c.V);
      oval(ctx, 0, -92, 90, 90, c.V);
      ctx.save(); ctx.beginPath(); ctx.arc(0, -92, 90, 0, Math.PI * 2); ctx.clip(); box(ctx, -90, -112, 180, 34, c.F); ctx.restore();
      oval(ctx, 0, -180, 44, 12, c.V); oval(ctx, 0, -198, 11, 11, c.V);
      steam(ctx, -140, -196, c.V, t, 1, 50);
    } },
    plate: { l: 156, r: 156, draw: function (ctx, c, t, hot) {
      oval(ctx, 0, -16, 156, 34, c.V); oval(ctx, 0, -20, 112, 22, c.A);
      oval(ctx, 0, -26, 84, 62, c.F, 0, Math.PI, Math.PI * 2); oval(ctx, 0, -26, 84, 14, c.F);
      if (hot) steam(ctx, 0, -100, c.V, t, 2, 56);
    } },
    bowl: { l: 124, r: 124, draw: function (ctx, c, t) {
      ctx.beginPath(); ctx.arc(0, -120, 120, 0, Math.PI); ctx.closePath(); ctx.fillStyle = c.V; ctx.fill();
      oval(ctx, 0, -120, 120, 24, c.V); oval(ctx, 0, -120, 104, 17, c.F);
      steam(ctx, 0, -150, c.V, t, 2, 62);
    } },
    noodles: { l: 124, r: 156, draw: function (ctx, c) {
      line(ctx, 30, -150, 150, -270, c.V, 9); line(ctx, 54, -146, 172, -262, c.V, 9);
      for (var i = 0; i < 3; i++) arc(ctx, -52 + i * 46, -128, 30, Math.PI, Math.PI * 2, c.F, 13);
      ctx.beginPath(); ctx.arc(0, -120, 120, 0, Math.PI); ctx.closePath(); ctx.fillStyle = c.V; ctx.fill();
      oval(ctx, 0, -120, 120, 24, c.V); oval(ctx, 0, -120, 104, 17, c.F);
    } },
    pot: { l: 168, r: 168, draw: function (ctx, c, t) {
      box(ctx, -168, -88, 40, 18, c.V, 6); box(ctx, 128, -88, 40, 18, c.V, 6);
      box(ctx, -136, -106, 272, 106, c.V, 22); oval(ctx, 0, -104, 120, 22, c.F);
      steam(ctx, 0, -136, c.V, t, 3, 66);
    } },
    fish: { l: 166, r: 166, draw: function (ctx, c, t, hot) {
      if (hot) steam(ctx, -14, -92, c.V, t, 2, 54);
      oval(ctx, 0, -16, 166, 34, c.V); oval(ctx, 0, -20, 124, 22, c.A);
      poly(ctx, [70, -48, 128, -84, 128, -12], c.F); oval(ctx, -14, -48, 96, 34, c.F); oval(ctx, -72, -54, 7, 7, c.D);
    } },
    oyster: { l: 166, r: 166, draw: function (ctx, c) {
      oval(ctx, 0, -16, 166, 34, c.V); oval(ctx, 0, -20, 124, 22, c.A);
      var inner = mix(c.F, c.D, 0.28), sh = [[-76, -44, -0.35], [0, -56, 0], [76, -44, 0.35]];
      for (var i = 0; i < 3; i++) { oval(ctx, sh[i][0], sh[i][1], 44, 27, c.F, sh[i][2]); oval(ctx, sh[i][0], sh[i][1] + 2, 24, 12, inner, sh[i][2]); }
      oval(ctx, 0, -14, 22, 22, distinct(FOOD.yellow, [c.V, c.F]), 0, Math.PI, Math.PI * 2);
    } },
    cone: { l: 64, r: 64, draw: function (ctx, c) {
      poly(ctx, [-48, -130, 48, -130, 0, 0], c.V); oval(ctx, 0, -164, 62, 62, c.F);
      box(ctx, -26, -190, 14, 6, c.D, 3); box(ctx, 12, -200, 14, 6, c.D, 3); box(ctx, 2, -160, 14, 6, c.D, 3);
    } },
    tart: { l: 116, r: 116, draw: function (ctx, c, t, hot) {
      if (hot) steam(ctx, 0, -92, c.V, t, 2, 50);
      poly(ctx, [-96, 0, 96, 0, 116, -62, -116, -62], c.V); oval(ctx, 0, -62, 116, 22, c.V); oval(ctx, 0, -62, 98, 15, c.F); oval(ctx, 0, -68, 12, 8, c.D);
    } }
  };
  // signs in the sky above the table, centred on (0,0)
  var SKY = {
    wheel: function (ctx, c, t) {
      line(ctx, 0, 0, -54, 124, c.V, 9); line(ctx, 0, 0, 54, 124, c.V, 9);
      ctx.beginPath(); ctx.arc(0, 0, 72, 0, Math.PI * 2); ctx.strokeStyle = c.V; ctx.lineWidth = 9; ctx.stroke();
      for (var i = 0; i < 8; i++) { var a = (i + t) * Math.PI / 4; line(ctx, 0, 0, Math.cos(a) * 72, Math.sin(a) * 72, c.V, 5); oval(ctx, Math.cos(a) * 72, Math.sin(a) * 72, 12, 12, i % 2 ? c.F : c.V); }
      oval(ctx, 0, 0, 13, 13, c.V);
    },
    flower: function (ctx, c, t) {
      line(ctx, 0, 24, 0, 128, c.V, 8); oval(ctx, 24, 84, 26, 10, c.V, -0.5);
      for (var i = 0; i < 5; i++) { var a = -Math.PI / 2 + (i + t) * Math.PI * 2 / 5; oval(ctx, Math.cos(a) * 38, Math.sin(a) * 38, 28, 28, c.F); }
      oval(ctx, 0, 0, 21, 21, c.V);
    },
    frame: function (ctx, c, t) {
      box(ctx, -64, -80, 128, 160, c.V); box(ctx, -46, -62, 92, 124, c.A);
      oval(ctx, -8, -16 - Math.sin(t * Math.PI * 2) * 9, 22, 22, c.F); poly(ctx, [-32, 50, 6, -2, 36, 50], c.D);
    },
    peak: function (ctx, c, t) {
      oval(ctx, 74, -62 - Math.sin(t * Math.PI * 2) * 10, 20, 20, c.F);
      poly(ctx, [0, 72, 56, -18, 112, 72], c.D); poly(ctx, [-104, 72, -20, -74, 64, 72], c.V);
    },
    wave: function (ctx, c, t) {
      var cols = [c.V, c.F, c.V];
      for (var r = 0; r < 3; r++) {
        ctx.beginPath();
        for (var x = -104; x <= 104; x += 8) { var y = -40 + r * 40 + Math.sin(x / 104 * Math.PI * 2 + (t + r * 0.33) * Math.PI * 2) * 12; ctx[x === -104 ? 'moveTo' : 'lineTo'](x, y); }
        ctx.strokeStyle = cols[r]; ctx.lineWidth = 13; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
      }
    },
    spa: function (ctx, c, t) {
      oval(ctx, 0, 36, 92, 48, c.V, 0, 0, Math.PI); oval(ctx, 0, 36, 92, 16, c.V); oval(ctx, 0, 36, 78, 11, c.F);
      steam(ctx, 0, 6, c.V, t, 3, 78);
    },
    sun: function (ctx, c, t) {
      for (var i = 0; i < 8; i++) { var a = (i + t) * Math.PI / 4; line(ctx, Math.cos(a) * 58, Math.sin(a) * 58, Math.cos(a) * 80, Math.sin(a) * 80, c.V, 9); }
      oval(ctx, 0, 0, 42, 42, c.F);
    },
    moon: function (ctx, c, t) { oval(ctx, 0, 0, 62, 62, c.V); oval(ctx, 26, -12, 54, 54, c.A); star4(ctx, 58, -54, 16 + 5 * Math.sin(t * Math.PI * 2), c.F); },
    home: function (ctx, c, t) {
      box(ctx, 34, -80, 20, 44, c.V); poly(ctx, [-82, 62, -82, -18, 0, -86, 82, -18, 82, 62], c.V);
      box(ctx, -18, 6, 36, 56, c.F); box(ctx, 32, -8, 26, 26, c.A);
      steam(ctx, 44, -92, c.V, t, 1, 44);
    },
    note: function (ctx, c, t) {
      ctx.translate(0, Math.sin(t * Math.PI * 2) * 7);
      line(ctx, -30, -56, -30, 40, c.V, 9); line(ctx, 44, -72, 44, 26, c.V, 9);
      poly(ctx, [-34, -62, 48, -78, 48, -54, -34, -38], c.V);
      oval(ctx, -48, 44, 24, 17, c.F, -0.4); oval(ctx, 26, 30, 24, 17, c.F, -0.4);
    },
    mic: function (ctx, c, t) {
      poly(ctx, [-15, -6, 15, -6, 9, 92, -9, 92], c.V); oval(ctx, 0, -40, 38, 38, c.F);
      box(ctx, -38, -12, 76, 12, c.V, 5);
      for (var i = 0; i < 2; i++) { var p = (t + i / 2) % 1; ctx.save(); ctx.globalAlpha = 1 - p; arc(ctx, 0, -40, 52 + p * 34, -0.6, 0.6, c.V, 6); arc(ctx, 0, -40, 52 + p * 34, Math.PI - 0.6, Math.PI + 0.6, c.V, 6); ctx.restore(); }
    },
    ball: function (ctx, c, t) {
      ctx.save(); ctx.translate(78, 68); ctx.rotate(Math.sin(t * Math.PI * 2) * 0.12); ctx.translate(-78, -68);
      oval(ctx, 78, 34, 20, 34, c.F); oval(ctx, 78, -14, 13, 13, c.F); box(ctx, 68, -8, 20, 16, c.F); ctx.restore();
      oval(ctx, -14, 10, 60, 60, c.V); oval(ctx, -30, -10, 8, 8, c.A); oval(ctx, -6, -16, 8, 8, c.A); oval(ctx, -14, 10, 8, 8, c.A);
    },
    lantern: function (ctx, c, t) {
      ctx.translate(0, -104); ctx.rotate(Math.sin(t * Math.PI * 2) * 0.07); ctx.translate(0, 104);
      line(ctx, 0, -104, 0, -78, c.V, 6); line(ctx, 0, 62, 0, 100, c.V, 6);
      oval(ctx, 0, -8, 54, 64, c.F); box(ctx, -22, -80, 44, 14, c.V, 4); box(ctx, -20, 52, 40, 14, c.V, 4);
      line(ctx, 0, -62, 0, 46, mark(c), 4); arc(ctx, 60, -8, 80, Math.PI - 0.72, Math.PI + 0.72, mark(c), 4); arc(ctx, -60, -8, 80, -0.72, 0.72, mark(c), 4);
    },
    book: function (ctx, c) {
      poly(ctx, [-80, -40, 0, -22, 0, 60, -80, 42], c.V); poly(ctx, [80, -40, 0, -22, 0, 60, 80, 42], c.V);
      line(ctx, 0, -20, 0, 58, c.A, 5);
      line(ctx, -62, -12, -18, -2, c.A, 5); line(ctx, -62, 12, -18, 22, c.A, 5); line(ctx, 18, -2, 62, -12, c.A, 5);
      poly(ctx, [30, 2, 56, -4, 56, 44, 43, 34, 30, 50], c.F);
    },
    vase: function (ctx, c) {
      box(ctx, -20, -60, 40, 40, c.V); oval(ctx, 0, -60, 30, 9, c.V); oval(ctx, 0, 24, 52, 60, c.V);
      ctx.save(); ctx.beginPath(); ctx.ellipse(0, 24, 52, 60, 0, 0, Math.PI * 2); ctx.clip(); box(ctx, -52, 8, 104, 24, c.F); ctx.restore();
    },
    mirror: function (ctx, c, t) {
      box(ctx, -9, 26, 18, 70, c.V, 8); oval(ctx, 0, -24, 54, 54, c.V); oval(ctx, 0, -24, 40, 40, c.A); star4(ctx, -12, -36, 15 + 5 * Math.sin(t * Math.PI * 2), c.F);
    },
    martini: function (ctx, c) { ctx.save(); ctx.translate(0, 74); ctx.scale(0.66, 0.66); OBJ.martini.draw(ctx, c); ctx.restore(); }
  };
  function mark(c) { return contrast(c.D, c.A) < 1.6 ? c.V : c.D; }

  // A dark food on a dark ground would vanish: lighten it until it can be seen.
  function lift(col, ground) { for (var i = 0; i < 5 && contrast(col, ground) < 2.4; i++) col = mix(col, '#FFFFFF', 0.2); return col; }
  // One picture on a clear ground, size by size pixels. pal gives V, D and A; F comes from the item's own colour.
  function flat(item, size, pal) {
    var cv = document.createElement('canvas'); cv.width = cv.height = Math.max(8, Math.round(size));
    var ctx = cv.getContext('2d'), S = cv.width, o = OBJ[item.glyph], c = { V: pal.V, D: pal.D, A: pal.A }, tag = item.color && item.color[0] || 'yellow';
    if (item.kind !== 'do' && item.kind !== 'stay' && o) {
      c.F = lift(distinct(FOOD[tag] || FOOD.yellow, [c.V]), c.A);
      var k = S * 0.8 / Math.max(o.l + o.r, 300);
      ctx.translate(S / 2 + (o.l - o.r) / 2 * k, S * 0.86); ctx.scale(k, k);
      o.draw(ctx, c, 0.3, item.temp === 'hot' || item.temp === 'warm');
    } else {
      var g = SKY[item.glyph] || SKY.sun; c.F = lift(distinct(FOOD[tag] || FOOD.yellow, [c.A, c.V]), c.A);
      var k2 = S * 0.84 / 280;
      ctx.translate(S / 2, S / 2); ctx.scale(k2, k2); g(ctx, c, 0.3);
    }
    return cv;
  }
  root.TSArt = { flat: flat, FOOD: FOOD, has: function (item) { return !!(OBJ[item.glyph] || SKY[item.glyph]); } };
})(typeof window !== 'undefined' ? window : this);
