/* Today's Sign — card painter.
 * Visual system "Table Almanac": two grounds (Paper by day, Ink by night), one accent per card (the lucky color),
 * flat geometric still life on an accent disc, an orbit ring with marks from the real chart. No gradients.
 * Logical canvas 1080 x 1920; every word sits inside the 950 x 1266 safe block (x 65-1015, y 270-1536). */
(function (root) {
  'use strict';
  var E = root.TSEngine;
  var W = 1080, H = 1920, BX = 65, BW = 950, BR = 1015, CX = 540, CY = 722, R = 238, RING = 284;
  var PAPER = '#F4EFE6', INK = '#1E1826';
  var SERIF = '"Fraunces","Noto Serif SC","Songti SC",Georgia,serif';
  var SANS = '"Instrument Sans","Noto Sans SC","PingFang SC",system-ui,sans-serif';
  var ACCENT = {
    wood: '#2E7D64', fire: '#E5532B', earth: '#C89B3C', metal: '#D3DEE7', water: '#3A5FA8',
    wfire: '#E5532B', wearth: '#C89B3C', wair: '#D3DEE7', wwater: '#3A5FA8',
    s0: '#D9382A', s1: '#5E7F3A', s2: '#EFCB3A', s3: '#D9D5E3', s4: '#E5A823', s5: '#80803C',
    s6: '#E58FA0', s7: '#7E1F2B', s8: '#6B4BA3', s9: '#5A5761', s10: '#2F6BFF', s11: '#7FCDB3'
  };
  var FOOD = { red: '#D8432B', yellow: '#F0B53A', green: '#4E9D5B', white: '#FBF6EA', dark: '#4A2F3A' };

  /* ---------- colour ---------- */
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

  /* ---------- text ---------- */
  function fnt(size, o) { o = o || {}; return (o.italic ? 'italic ' : '') + (o.weight || 400) + ' ' + size + 'px ' + (o.sans ? SANS : SERIF); }
  var CJK = /[⺀-鿿　-〿＀-￯]/;
  var NO_START = '，。：；、！？）」』”’·';
  function tokens(text) { return text.match(/[⺀-鿿　-〿＀-￯]|[^\s⺀-鿿　-〿＀-￯]+\s*|\s+/g) || []; }
  function wrap(ctx, text, maxW) {
    var tk = tokens(text), lines = [], cur = '';
    for (var i = 0; i < tk.length; i++) {
      var next = cur + tk[i];
      if (cur && ctx.measureText(next.replace(/\s+$/, '')).width > maxW && NO_START.indexOf(tk[i].charAt(0)) < 0) { lines.push(cur.replace(/\s+$/, '')); cur = tk[i].replace(/^\s+/, ''); }
      else cur = next;
    }
    if (cur.replace(/\s+$/, '')) lines.push(cur.replace(/\s+$/, ''));
    return lines;
  }
  function spacedWidth(ctx, text, sp) { return ctx.measureText(text).width + sp * Math.max(0, text.length - 1); }
  function spaced(ctx, text, x, y, sp) { // letter-spaced text, left aligned
    for (var i = 0; i < text.length; i++) { var ch = text.charAt(i); ctx.fillText(ch, x, y); x += ctx.measureText(ch).width + sp; }
  }
  function caps(lang, s) { return lang === 'zh' ? s : s.toUpperCase(); }
  function label(ctx, lang, text, x, y, size, right) {
    ctx.font = fnt(size, { sans: true, weight: 600 });
    var sp = lang === 'zh' ? size * 0.16 : size * 0.085, t = caps(lang, text);
    if (right) x -= spacedWidth(ctx, t, sp);
    spaced(ctx, t, x, y, sp);
    return spacedWidth(ctx, t, sp);
  }
  function labelWidth(ctx, lang, text, size) { ctx.font = fnt(size, { sans: true, weight: 600 }); return spacedWidth(ctx, caps(lang, text), lang === 'zh' ? size * 0.16 : size * 0.085); }

  /* ---------- primitives ---------- */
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
  // the Moon as it looks tonight: elong = Moon minus Sun, degrees
  function moon(ctx, x, y, r, elong, lit, dark, edge) {
    oval(ctx, x, y, r, r, dark);
    var p = E.mod(elong, 360), waning = p > 180, k = Math.cos((waning ? 360 - p : p) * Math.PI / 180), sgn = waning ? -1 : 1;
    ctx.beginPath();
    for (var i = 0; i <= 24; i++) { var a = -Math.PI / 2 + i / 24 * Math.PI; ctx[i ? 'lineTo' : 'moveTo'](x + sgn * r * Math.cos(a), y + r * Math.sin(a)); }
    for (var j = 24; j >= 0; j--) { var b = -Math.PI / 2 + j / 24 * Math.PI; ctx.lineTo(x + sgn * r * Math.cos(b) * k, y + r * Math.sin(b)); }
    ctx.closePath(); ctx.fillStyle = lit; ctx.fill();
    if (edge) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.strokeStyle = edge; ctx.lineWidth = Math.max(2, r * 0.12); ctx.stroke(); }
  }

  /* ---------- still life: every object stands on the table line at (0,0) ---------- */
  // c = { V: vessel, D: detail, F: food or liquid, A: the disc behind }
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
  function foodFill(item, c) {
    var tag = item && item.color && item.color[0] || 'yellow';
    return distinct(FOOD[tag] || FOOD.yellow, [c.V]);
  }
  function stillLife(ctx, m, t) {
    var pk = m.card.picks, base = { V: m.vessel, D: m.detail, A: m.accent };
    var tableY = CY + 92, half = 204;
    line(ctx, CX - half, tableY, CX + half, tableY, m.vessel, 7);
    var eat = pk.eat && OBJ[pk.eat.glyph] ? pk.eat : null, drink = pk.drink && OBJ[pk.drink.glyph] ? pk.drink : null;
    var oe = eat && OBJ[eat.glyph], od = drink && OBJ[drink.glyph], gap = 26;
    var total = (oe ? oe.l + oe.r : 0) + (od ? od.l + od.r : 0);
    var s = Math.min(0.8, (half * 2 - 12 - (oe && od ? gap : 0)) / Math.max(1, total));
    var x = CX - (total * s + (oe && od ? gap : 0)) / 2;
    function put(o, item) {
      var c = { V: base.V, D: base.D, A: base.A }; c.F = distinct(foodFill(item, c), [m.accent].concat(o === OBJ.plate || o === OBJ.fish || o === OBJ.oyster ? [] : []));
      ctx.save(); ctx.translate(x + o.l * s, tableY); ctx.scale(s, s); o.draw(ctx, c, t, item.temp === 'hot' || item.temp === 'warm'); ctx.restore();
      x += (o.l + o.r) * s + gap;
    }
    if (oe) put(oe, eat);
    if (od) put(od, drink);
    var go = pk.go, key = go ? go.glyph : (m.night ? 'moon' : 'sun');
    if (SKY[key]) {
      var c2 = { V: base.V, D: base.D, A: base.A };
      c2.F = distinct(go ? (FOOD[go.color[0]] || FOOD.yellow) : FOOD.yellow, [m.accent, m.vessel]);
      // keep the sign clear of a tall drink on the right
      ctx.save(); ctx.translate(CX - 64, CY - 142); ctx.scale(0.56, 0.56); SKY[key](ctx, c2, t); ctx.restore();
    }
  }

  /* ---------- model ---------- */
  function dayOfYear(ctx) { return Math.round((Date.UTC(ctx.y, ctx.m - 1, ctx.d) - Date.UTC(ctx.y, 0, 0)) / 86400000); }
  function model(card, lang, opt) {
    opt = opt || {};
    var part = card.ctx.part, night = opt.ground === 'night' || (opt.ground !== 'day' && (part === 'dinner' || part === 'late'));
    var accent = ACCENT[card.attrs.luckyKey] || ACCENT.water;
    var vessel = lum(accent) > 0.42 ? INK : PAPER;
    var alcohol = ['eat', 'drink'].some(function (k) { return card.picks[k] && card.picks[k].has.indexOf('alcohol') >= 0; }) || !!(card.picks.go && card.picks.go.bar);
    return {
      card: card, w: E.words(card, lang), lang: lang, night: night, bg: night ? INK : PAPER, fg: night ? PAPER : INK,
      accent: accent, vessel: vessel, detail: vessel === INK ? PAPER : INK, num: dayOfYear(card.ctx), alcohol: alcohol, cache: {}
    };
  }

  /* ---------- layout of the picks ---------- */
  function fitRows(ctx, m) {
    var rows = m.w.rows, top = 1108, bottom = 1466, colGap = 40;
    var big = rows[0], rest = rows.slice(1), colW = rest.length > 1 ? (BW - colGap) / 2 : BW;
    var S1 = [80, 72, 64, 58, 52], S2 = [42, 38, 34, 30], best = null;
    function lay(s1, s2, notes2, maxL1) {
      var y = top, out = { s1: s1, s2: s2, items: [] };
      ctx.font = fnt(s1, { weight: 600 });
      var l1 = big ? wrap(ctx, big.title, BW) : [];
      if (l1.length > maxL1) return null;
      y += 26; // label cap height
      var b1 = [];
      l1.forEach(function (ln, i) { b1.push(y + 18 + s1 * 0.84 + i * s1 * 1.06); });
      y = (b1.length ? b1[b1.length - 1] : y) + s1 * 0.2;
      var n1 = [];
      if (big && big.note) { ctx.font = fnt(30, { italic: true }); n1 = wrap(ctx, big.note, BW).slice(0, 2); n1 = n1.map(function (ln, i) { return { text: ln, y: y + 34 + i * 38 }; }); y = n1[n1.length - 1].y + 8; }
      if (big) out.items.push({ row: big, x: BX, labelY: top + 22, lines: l1, base: b1, size: s1, notes: n1, noteSize: 30 });
      if (rest.length) {
        y += 36;
        var maxEnd = y;
        rest.forEach(function (r, i) {
          var x = BX + i * (colW + colGap), yy = y;
          ctx.font = fnt(s2, { weight: 500 });
          var ls = wrap(ctx, r.title, colW).slice(0, 3), bs = ls.map(function (ln, k) { return yy + 26 + 14 + s2 * 0.84 + k * s2 * 1.12; });
          var end = bs[bs.length - 1] + s2 * 0.2, ns = [];
          if (notes2 && r.note) { ctx.font = fnt(26, { italic: true }); ns = wrap(ctx, r.note, colW).slice(0, 2).map(function (ln, k) { return { text: ln, y: end + 30 + k * 33 }; }); end = ns[ns.length - 1].y + 6; }
          out.items.push({ row: r, x: x, labelY: yy + 22, lines: ls, base: bs, size: s2, notes: ns, noteSize: 26, over: ls.length > 2 });
          maxEnd = Math.max(maxEnd, end);
        });
        y = maxEnd;
      }
      out.end = y;
      return out.end <= bottom && !out.items.some(function (it) { return it.over; }) ? out : null;
    }
    for (var notes2 = 1; notes2 >= 0 && !best; notes2--)
      for (var a = 0; a < S1.length && !best; a++) for (var maxL = 1; maxL <= 2 && !best; maxL++)
        for (var b = 0; b < S2.length && !best; b++) best = lay(S1[a], S2[Math.min(S2.length - 1, b + (a > 1 ? 1 : 0))], !!notes2, maxL);
    return best || lay(52, 30, false, 3) || { items: [], end: top };
  }

  /* ---------- faces ---------- */
  function orbits(ctx, m) {
    ctx.save(); ctx.globalAlpha = 0.11; ctx.strokeStyle = m.fg; ctx.lineWidth = 3;
    [372, 500, 660, 850, 1080].forEach(function (r) { ctx.beginPath(); ctx.arc(CX, CY, r, 0, Math.PI * 2); ctx.stroke(); });
    ctx.restore();
  }
  function ticks(ctx, m, t) { // the gradations stay put; a small swell travels round once per loop, like a second hand
    var n = m.card.system === 'bazi' ? 60 : 72, big = m.card.system === 'bazi' ? 5 : 6;
    for (var i = 0; i < n; i++) {
      var f = i / n, a = -Math.PI / 2 + f * Math.PI * 2, d = Math.abs(((f - t + 1.5) % 1) - 0.5);
      var len = (i % big === 0 ? 18 : 8) + Math.max(0, 1 - d * n / 4) * 13;
      line(ctx, CX + Math.cos(a) * (RING + 3), CY + Math.sin(a) * (RING + 3), CX + Math.cos(a) * (RING + len), CY + Math.sin(a) * (RING + len), m.fg, 3);
    }
  }
  function todayMark(m) { // where today's mark sits on the ring
    var f = m.card.kind === 'table' ? null : m.card.system === 'bazi' ? m.card.ctx.pillar.idx / 60 : m.card.ctx.moonLon / 360;
    if (f === null) return null;
    var an = -Math.PI / 2 + f * Math.PI * 2; return [CX + Math.cos(an) * RING, CY + Math.sin(an) * RING];
  }
  function ring(ctx, m) {
    var card = m.card;
    ctx.strokeStyle = m.fg; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(CX, CY, RING, 0, Math.PI * 2); ctx.stroke();
    function at(frac_, r) { var an = -Math.PI / 2 + frac_ * Math.PI * 2; return [CX + Math.cos(an) * (r || RING), CY + Math.sin(an) * (r || RING), an]; }
    function dot(p) { oval(ctx, p[0], p[1], 12, 12, m.fg); }
    function hollow(p) { oval(ctx, p[0], p[1], 13, 13, m.fg); oval(ctx, p[0], p[1], 7.5, 7.5, m.bg); }
    function diamond(p) { ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.PI / 4); box(ctx, -9, -9, 18, 18, m.fg); ctx.restore(); }
    if (card.kind === 'table') {
      var nm = card.members.length;
      card.members.forEach(function (mb, k) {
        var p = at((k + 0.5) / nm), q = at((k + 0.5) / nm, RING + 40), fill = ACCENT[card.system === 'west' ? 'w' + mb.el : mb.el];
        oval(ctx, p[0], p[1], 17, 17, m.fg); oval(ctx, p[0], p[1], 12, 12, fill);
        ctx.font = fnt(26, { sans: true, weight: 600 }); ctx.fillStyle = m.fg; ctx.textBaseline = 'middle';
        var left = Math.cos(p[2]) < 0; ctx.textAlign = left ? 'right' : 'left';
        var nmText = mb.name.length > 9 ? mb.name.slice(0, 8) + '…' : mb.name;
        ctx.fillText(nmText, Math.max(BX + (left ? ctx.measureText(nmText).width : 0), Math.min(BR - (left ? 0 : ctx.measureText(nmText).width), q[0])), q[1]);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      });
    } else if (card.system === 'bazi') {
      if (card.attrs.decade) diamond(at(card.attrs.decade.pillar.idx / 60));
      hollow(at(card.ctx.pillar.idx / 60)); dot(at(card.person.pillars.day.idx / 60));
    } else {
      diamond(at((card.attrs.year.sign * 30 + 15) / 360)); dot(at(card.person.sunLon / 360));
      var mp = at(card.ctx.moonLon / 360); moon(ctx, mp[0], mp[1], 16, card.ctx.elong, m.fg, m.bg, m.fg);
    }
  }
  function phaseStrip(ctx, m) { // the eight phases, tonight's one larger
    var y = 1722, step = 78, x0 = CX - step * 3.5;
    for (var i = 0; i < 8; i++) {
      var on = i === m.card.ctx.phase, r = on ? 30 : 15;
      ctx.save(); ctx.globalAlpha = on ? 1 : 0.38;
      moon(ctx, x0 + i * step, y, r, on ? m.card.ctx.elong : i * 45, m.fg, m.bg, m.fg);
      ctx.restore();
    }
  }
  function header(ctx, m, backTitle) {
    var w = m.w, lang = m.lang;
    ctx.fillStyle = m.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    var idText = backTitle || w.identity, size = 28;
    while (size > 22 && labelWidth(ctx, lang, idText, size) > BW) size--;
    label(ctx, lang, idText, BX, 312, size);
    ctx.font = fnt(34, { italic: true, weight: 500 });
    var no = 'No. ' + m.num; ctx.textAlign = 'right'; ctx.fillText(no, BR, 362); var noW = ctx.measureText(no).width; ctx.textAlign = 'left';
    return noW;
  }
  function footer(ctx, m) {
    var w = m.w, zh = m.lang === 'zh';
    box(ctx, BX, 1486, BW, 3, m.fg);
    ctx.fillStyle = m.fg; ctx.font = fnt(26, { sans: true, weight: 500 }); ctx.textBaseline = 'alphabetic';
    var alc = m.alcohol ? (zh ? '21+ · 理性饮酒' : '21+ · enjoy responsibly') : '';
    var cand = [[w.footer, alc], [alc], [w.footer], [w.partner]].map(function (a) { return a.filter(Boolean).join(' · '); }).filter(Boolean);
    var left = [w.brand + ' · ' + w.date, w.date];
    var rightText = '', leftText = left[0];
    for (var i = 0; i < cand.length && !rightText; i++) for (var j = 0; j < left.length && !rightText; j++)
      if (ctx.measureText(cand[i]).width + ctx.measureText(left[j]).width + 40 <= BW) { rightText = cand[i]; leftText = left[j]; }
    ctx.textAlign = 'left'; ctx.fillText(leftText, BX, 1526);
    if (rightText) { ctx.textAlign = 'right'; ctx.fillText(rightText, BR, 1526); ctx.textAlign = 'left'; }
  }
  function frontStatic(ctx, m) {
    var w = m.w, lang = m.lang;
    box(ctx, 0, 0, W, H, m.bg); orbits(ctx, m);
    var noW = header(ctx, m);
    ctx.fillStyle = m.fg; ctx.font = fnt(26, { sans: true, weight: 500 });
    var today = w.today; while (ctx.measureText(today).width > BW - noW - 30 && today.lastIndexOf(' · ') > 0) today = today.slice(0, today.lastIndexOf(' · '));
    ctx.fillText(today, BX, 360);
    if (w.chapter) { var ch = w.chapter; while (ctx.measureText(ch).width > BW && ch.lastIndexOf(' · ') > 0) ch = ch.slice(0, ch.lastIndexOf(' · ')); ctx.fillText(ch, BX, 402); }
    ring(ctx, m);
    // lucky colour line
    var y = 1058;
    oval(ctx, BX + 16, y - 10, 17, 17, m.fg); oval(ctx, BX + 16, y - 10, 13.5, 13.5, m.accent);
    ctx.fillStyle = m.fg;
    var lw = label(ctx, lang, w.luckyLabel, BX + 46, y, 26);
    ctx.font = fnt(40, { italic: true, weight: 500 });
    var nm = w.lucky.name + (lang !== 'zh' && m.card.system === 'bazi' && E.BAZI_LUCKY[m.card.attrs.luckyEl] ? ' ' + E.BAZI_LUCKY[m.card.attrs.luckyEl].zh : '');
    ctx.fillText(nm, BX + 46 + lw + 20, y + 2);
    // the picks
    var L = m.cache.rows || (m.cache.rows = fitRows(ctx, m));
    L.items.forEach(function (it, idx) {
      ctx.fillStyle = m.fg; label(ctx, lang, it.row.label, it.x, it.labelY, 26);
      ctx.font = fnt(it.size, { weight: idx === 0 ? 600 : 500 });
      it.lines.forEach(function (ln, i) { ctx.fillText(ln, it.x, it.base[i]); });
      ctx.font = fnt(it.noteSize, { italic: true });
      it.notes.forEach(function (n) { ctx.fillText(n.text, it.x, n.y); });
    });
    footer(ctx, m); phaseStrip(ctx, m);
  }
  function backStatic(ctx, m) {
    var w = m.w, lang = m.lang, zh = lang === 'zh';
    box(ctx, 0, 0, W, H, m.bg); orbits(ctx, m);
    header(ctx, m, zh ? '为什么是这张' : 'Why this card');
    ctx.fillStyle = m.fg; ctx.font = fnt(26, { sans: true, weight: 500 }); ctx.fillText(w.date, BX, 360);
    var secs = [];
    secs.push([zh ? '你' : 'You', w.identity]);
    if (w.chapter) secs.push([m.card.system === 'bazi' ? (zh ? '大运' : 'Your decade') : (zh ? '这一年' : 'Your year'), w.chapter]);
    secs.push([zh ? '今天' : 'Today', w.today]);
    secs.push([w.luckyLabel, w.lucky.name + (w.lucky.why ? (zh ? '。' : '. ') + w.lucky.why : '')]);
    secs.push([zh ? '解读' : 'The reading', w.because]);
    if (w.roles) secs.push([zh ? '今晚谁干什么' : 'Who does what', w.roles.map(function (r) { return r.name + (zh ? '' : ' ') + r.text; }).join(zh ? '；' : ' · ')]);
    var tail = [w.noAlcohol, m.card.venue ? w.allergy : '', zh ? '规则说了算，没有随机：同一个人同一天，是同一张卡。' : 'Rules choose, nothing is random: same person, same day, same card.'].filter(Boolean).join(zh ? ' ' : ' ');
    secs.push([zh ? '怎么来的' : 'How it is made', tail]);
    var legend = m.card.kind === 'table' ? null : m.card.system === 'bazi'
      ? [zh ? '你的日柱' : 'your day pillar', zh ? '今天' : 'today', m.card.attrs.decade ? (zh ? '大运' : 'your decade') : '']
      : [zh ? '你的太阳' : 'your Sun', zh ? '今天的月亮' : 'the Moon today', zh ? '小限年' : 'your year'];
    var limit = legend ? 1400 : 1466;
    var sizes = [36, 34, 32, 30, 28, 26], plan = null;
    for (var s = 0; s < sizes.length && !plan; s++) {
      var y = 446, out = [], sz = sizes[s];
      secs.forEach(function (sec) {
        ctx.font = fnt(sz, {}); var ls = wrap(ctx, sec[1], BW);
        out.push({ label: sec[0], y: y, lines: ls.map(function (ln, i) { return { text: ln, y: y + 16 + sz * 1.12 + i * sz * 1.3 }; }) });
        y = out[out.length - 1].lines[ls.length - 1].y + sz * 0.55 + 50;
      });
      if (y - 50 <= limit || s === sizes.length - 1) plan = { sz: sz, out: out, end: y - 50 };
    }
    plan.out.forEach(function (sec) {
      ctx.fillStyle = m.fg; label(ctx, lang, sec.label, BX, sec.y, 26);
      ctx.font = fnt(plan.sz, {}); sec.lines.forEach(function (ln) { if (ln.y < limit + 10) ctx.fillText(ln.text, BX, ln.y); });
    });
    if (legend) { // what the three marks on the ring stand for
      var lx = BX + 14, ly = 1440;
      ctx.font = fnt(26, { sans: true, weight: 500 }); ctx.textBaseline = 'middle';
      legend.forEach(function (txt, i) {
        if (!txt) return;
        if (i === 0) oval(ctx, lx, ly, 12, 12, m.fg);
        else if (i === 1) { if (m.card.system === 'bazi') { oval(ctx, lx, ly, 13, 13, m.fg); oval(ctx, lx, ly, 7.5, 7.5, m.bg); } else moon(ctx, lx, ly, 14, m.card.ctx.elong, m.fg, m.bg, m.fg); }
        else { ctx.save(); ctx.translate(lx, ly); ctx.rotate(Math.PI / 4); box(ctx, -9, -9, 18, 18, m.fg); ctx.restore(); }
        ctx.fillStyle = m.fg; ctx.fillText(txt, lx + 26, ly + 1); lx += 26 + ctx.measureText(txt).width + 56;
      });
      ctx.textBaseline = 'alphabetic';
    }
    footer(ctx, m); phaseStrip(ctx, m);
  }
  var STARS = [[120, 96, 11, 0.1, 1], [300, 190, 8, 0.45, 2], [470, 70, 9, 0.7, 1], [690, 150, 12, 0.25, 1], [880, 60, 8, 0.9, 2], [980, 210, 10, 0.55, 1],
    [90, 1600, 9, 0.35, 2], [230, 1840, 11, 0.8, 1], [990, 1610, 10, 0.15, 1], [860, 1850, 8, 0.6, 2]];
  function frontLive(ctx, m, t) {
    // twinkling marks in the margins
    STARS.forEach(function (s) { var k = 0.55 + 0.45 * Math.sin((t * s[4] + s[3]) * Math.PI * 2); ctx.save(); ctx.globalAlpha = m.night ? 0.9 : 0.5; star4(ctx, s[0], s[1], s[2] * k, m.fg); ctx.restore(); });
    ticks(ctx, m, t);
    // today's mark breathes
    var tm = todayMark(m);
    if (tm) { ctx.save(); ctx.globalAlpha = 0.55 * (1 - t); ctx.strokeStyle = m.fg; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(tm[0], tm[1], 15 + t * 22, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    // the phase of the Moon tonight, breathing
    var px = CX - 78 * 3.5 + m.card.ctx.phase * 78, pr = 36 + 5 * Math.sin(t * Math.PI * 2);
    ctx.strokeStyle = m.fg; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(px, 1722, pr, 0, Math.PI * 2); ctx.stroke();
    // the disc and what is on the table
    if (contrast(m.accent, m.bg) < 1.7) oval(ctx, CX, CY, R + 4, R + 4, m.fg);
    oval(ctx, CX, CY, R, R, m.accent);
    ctx.save(); ctx.beginPath(); ctx.arc(CX, CY, R, 0, Math.PI * 2); ctx.clip(); stillLife(ctx, m, t); ctx.restore();
    // a small body travelling the gap between the disc and the ring, once round per loop
    var a = -Math.PI / 2 + t * Math.PI * 2 + (E.hash(m.card.seed) % 360) * Math.PI / 180, gr = (R + RING) / 2;
    oval(ctx, CX + Math.cos(a) * gr, CY + Math.sin(a) * gr, 11, 11, m.fg); oval(ctx, CX + Math.cos(a) * gr, CY + Math.sin(a) * gr, 7.5, 7.5, m.accent);
  }
  function backLive(ctx, m, t) {
    STARS.forEach(function (s) { var k = 0.55 + 0.45 * Math.sin((t * s[4] + s[3]) * Math.PI * 2); ctx.save(); ctx.globalAlpha = m.night ? 0.9 : 0.5; star4(ctx, s[0], s[1], s[2] * k, m.fg); ctx.restore(); });
  }

  /* ---------- public ---------- */
  // opt: { face: 'front' | 'back', t: 0..1, k: scale, format: 'story' | 'post' }
  function render(ctx, m, opt) {
    var k = opt.k || 1, face = opt.face || 'front', post = opt.format === 'post', key = face + '|' + k;
    var st = m.cache[key];
    if (!st) {
      st = document.createElement('canvas'); st.width = Math.round(W * k); st.height = Math.round(H * k);
      var sc = st.getContext('2d'); sc.scale(k, k);
      (face === 'back' ? backStatic : frontStatic)(sc, m);
      m.cache[key] = st;
    }
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    var oy = post ? Math.round(183 * k) : 0;
    ctx.drawImage(st, 0, -oy);
    ctx.setTransform(k, 0, 0, k, 0, -oy);
    (face === 'back' ? backLive : frontLive)(ctx, m, opt.t || 0);
    ctx.restore();
  }
  // strings whose glyphs must be loaded before the first paint
  function fontJobs(m) {
    var w = m.w, all = [w.identity, w.today, w.chapter, w.because, w.lucky.name, w.lucky.why, w.luckyLabel, w.date, w.brand, w.footer].concat(w.rows.map(function (r) { return r.label + r.title + r.note; })).join(' ');
    return [[fnt(60, { weight: 600 }), all], [fnt(40, { weight: 500 }), all], [fnt(30, { italic: true }), all], [fnt(40, { italic: true, weight: 500 }), all], [fnt(30, {}), all],
      [fnt(26, { sans: true, weight: 600 }), all], [fnt(26, { sans: true, weight: 500 }), all]];
  }
  // a table's sign laid over a photograph (source: image, video or canvas)
  function photo(ctx, m, src, sw, sh) {
    var s = Math.max(W / sw, H / sh), dw = sw * s, dh = sh * s;
    box(ctx, 0, 0, W, H, INK);
    ctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
    sticker(ctx, m, 0);
  }
  function sticker(ctx, m, t, bare) {
    var w = m.w, lang = m.lang, top = 1250, dx = 232, dy = top, r = 150;
    if (!bare) box(ctx, 0, top, W, H - top, m.bg);
    oval(ctx, dx, dy, r + 46, r + 46, m.bg);
    ctx.strokeStyle = m.fg; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(dx, dy, r + 24, 0, Math.PI * 2); ctx.stroke();
    oval(ctx, dx, dy, r, r, m.accent);
    var card = m.card, n = card.kind === 'table' ? card.members.length : 0;
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (i + 0.5) / n * Math.PI * 2 + t * Math.PI * 2, mb = card.members[i];
      var px = dx + Math.cos(a) * (r + 24), py = dy + Math.sin(a) * (r + 24);
      oval(ctx, px, py, 15, 15, m.fg); oval(ctx, px, py, 10.5, 10.5, ACCENT[card.system === 'west' ? 'w' + mb.el : mb.el]);
    }
    ctx.save(); ctx.beginPath(); ctx.arc(dx, dy, r, 0, Math.PI * 2); ctx.clip();
    ctx.translate(dx - CX * 0.63, dy - CY * 0.63); ctx.scale(0.63, 0.63); stillLife(ctx, m, t); ctx.restore();
    if (bare) return;
    ctx.fillStyle = m.fg; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    var tx = dx + r + 70, tw = BR - tx;
    var idSize = 26; while (idSize > 22 && labelWidth(ctx, lang, w.luckyLabel, idSize) > tw) idSize--;
    label(ctx, lang, w.luckyLabel, tx, top + 62, idSize);
    ctx.font = fnt(56, { italic: true, weight: 500 }); ctx.fillText(w.lucky.name, tx, top + 126);
    var y = top + 226;
    ctx.font = fnt(26, { sans: true, weight: 500 }); var idl = wrap(ctx, w.identity, BW)[0]; ctx.fillText(idl, BX, y); y += 62;
    w.rows.forEach(function (rw) {
      label(ctx, lang, rw.label, BX, y, 26); y += 48;
      var sz = 44; ctx.font = fnt(sz, { weight: 600 }); while (sz > 30 && ctx.measureText(rw.title).width > BW) { sz -= 2; ctx.font = fnt(sz, { weight: 600 }); }
      ctx.fillText(wrap(ctx, rw.title, BW)[0], BX, y); y += 52;
    });
    ctx.font = fnt(26, { sans: true, weight: 500 }); ctx.fillText(w.brand + ' · ' + w.date, BX, H - 62);
    if (m.alcohol) { ctx.textAlign = 'right'; ctx.fillText(lang === 'zh' ? '21+ · 理性饮酒' : '21+ · enjoy responsibly', BR, H - 62); ctx.textAlign = 'left'; }
  }

  root.TSDraw = { W: W, H: H, model: model, render: render, fontJobs: fontJobs, photo: photo, sticker: sticker, ACCENT: ACCENT, PAPER: PAPER, INK: INK, contrast: contrast, lum: lum };
})(typeof window !== 'undefined' ? window : this);
