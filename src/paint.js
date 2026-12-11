/* Today's Sign: the painting.
   Every card is one gold-leaf chart painting, not a redrawing of it. This file loads it, turns its teal ground
   to the colour of the person's element (the gold is left alone), and cuts the other things the cards need out of the
   same picture: a symmetrical card back, a marble for the small enamels, and a map of where the gold is, so light
   can run across it. All positions come from TSArtData, as fractions of the picture's width. */
(function (root) {
  'use strict';
  var A = root.TSArtData, PI = Math.PI;
  var W = A.w, H = A.h, CX = A.cx * W, CY = A.cy * W, RIN = A.rIn * W, ROUT = A.rOut * W, RCORE = A.rCore * W;
  var img = null, base = null, ready = false, waiting = [], PLATE = {}, BACK = {}, MARBLE = {}, MASK = null, TESS = null, PEARL = null, SUNC = null, MARBLE_N = 100;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function canvasOf(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function load(done) {
    if (ready) { if (done) done(); return; }
    if (done) waiting.push(done);
    if (img) return;
    img = new Image();
    img.onload = function () {
      var c = canvasOf(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, H);
      base = g.getImageData(0, 0, W, H); ready = true; waiting.forEach(function (f) { f(); }); waiting = [];
    };
    img.src = A.chart;
  }
  function toHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255; var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, h = 0, s = 0;
    if (d > 1e-5) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s, l];
  }
  function hue(p, q, t) { t = ((t % 1) + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
  function toRgb(h, s, l) { var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; h /= 360; return [255 * hue(p, q, h + 1 / 3), 255 * hue(p, q, h), 255 * hue(p, q, h - 1 / 3)]; }
  // The ground of the painting is teal, near 185 degrees. Each element has a hue to take it to, and how rich and how light to leave it.
  var TONE = { wood: [156, 1, 1], fire: [352, 0.98, 0.92], earth: [24, 0.7, 0.86], metal: [226, 0.3, 1.05], water: [224, 1.06, 0.95] };
  // An option, off unless window.TS_WHEEL_TONE === true: the enamel of the wheel's ring is taken on to a deeper tone of the element's colour than the
  // ground has, so that the wheel stands against it (hue, richness, lightness, as in TONE), and the few cells of the ring that are greener or greyer
  // than the ground, which the first tint only half turns, are turned with the rest. Water has none: its wheel stays as it is. The gold is left alone.
  var WHEEL = { wood: [150, 1.14, 0.66], fire: [346, 1.14, 0.7], earth: [18, 1, 0.68], metal: [224, 0.26, 0.66] };
  function wheelTone(key) { return root.TS_WHEEL_TONE === true && WHEEL[key] ? WHEEL[key] : null; }
  function ringness(x, y) { var r = Math.sqrt((x - CX) * (x - CX) + (y - CY) * (y - CY)); return smooth(RIN - 9, RIN - 2, r) * (1 - smooth(ROUT + 2, ROUT + 9, r)); } // how far a place belongs to the ring of the wheel
  function enamelness(h, s) { var d = Math.abs(((h - 185 + 540) % 360) - 180); return (1 - smooth(55, 80, d)) * smooth(0.04, 0.14, s); } // groundness with a wider reach: green through blue, and paler; still nowhere near the gold
  function groundness(h, s) { var d = Math.abs(((h - 185 + 540) % 360) - 180); return (1 - smooth(40, 72, d)) * smooth(0.06, 0.22, s); }
  function goldness(h, s, l) { var d = Math.abs(((h - 40 + 540) % 360) - 180); return (1 - smooth(22, 42, d)) * smooth(0.25, 0.5, s) * smooth(0.3, 0.55, l); }
  function tint(d, tone, wheel) { // in place: teal to the element's own colour, weighed by how teal each pixel is; wheel: a second tone, for the ring of the wheel only
    for (var i = 0; i < d.length; i += 4) {
      var c = toHsl(d[i], d[i + 1], d[i + 2]), w = groundness(c[0], c[1]), t = tone;
      if (wheel) { var p = i >> 2, k = ringness(p % W, (p / W) | 0); if (k > 0.004) { w = Math.max(w, enamelness(c[0], c[1]) * k); t = [tone[0] + ((((wheel[0] - tone[0]) % 360) + 540) % 360 - 180) * k, tone[1] + (wheel[1] - tone[1]) * k, tone[2] + (wheel[2] - tone[2]) * k]; } }
      if (w < 0.01) continue;
      var n = toRgb(t[0] + (c[0] - 185) * 0.55, clamp(c[1] * t[1], 0, 1), clamp(c[2] * t[2], 0, 1));
      d[i] += (n[0] - d[i]) * w; d[i + 1] += (n[1] - d[i + 1]) * w; d[i + 2] += (n[2] - d[i + 2]) * w;
    }
  }
  // A mood changes the card: which composition it wears (see looks.js), and how rich and how light its ground is.
  var MOOD = { great: ['gold', 1, 1], celebrating: ['fete', 1.12, 1.04], calm: ['pearl', 0.8, 1.04], tired: ['dusk', 0.5, 0.8], low: ['torn', 0.62, 0.72], restless: ['blaze', 1.12, 0.82] };
  function lookOf(mood) { return MOOD[mood] ? MOOD[mood][0] : 'gold'; }
  function plate(ground, mood) { // the whole card on this ground, in this mood (with no mood: the painting as it is)
    var key = TONE[ground] ? ground : 'none', m = MOOD[mood] || null, wh = wheelTone(key), id = key + '|' + (m ? mood : '') + (wh ? '|w' : ''), api = root.TSPaint; if (PLATE[id]) return PLATE[id];
    var c = canvasOf(W, H), g = c.getContext('2d'), im = new ImageData(new Uint8ClampedArray(base.data), W, H), t = TONE[key] || [185, 1, 1];
    if (TONE[key] || (m && (m[1] !== 1 || m[2] !== 1))) tint(im.data, m ? [t[0], t[1] * m[1], t[2] * m[2]] : t, wh ? (m ? [wh[0], wh[1] * m[1], wh[2] * m[2]] : wh) : null);
    g.putImageData(im, 0, 0);
    if (m && m[0] !== 'gold' && api.looks && api.looks[m[0]]) c = api.looks[m[0]](c);
    var ids = Object.keys(PLATE); if (ids.length > 5) ids.forEach(function (k) { if (k !== 'none|' && k.split('|')[1] !== '' ) delete PLATE[k]; }); // a plate is some megabytes: moods tried and left are let go
    PLATE[id] = c; return c;
  }
  // The back of a card: the upper right quarter of the wheel, mirrored about the wheel's own centre, so the ring closes on itself.
  function back(ground) {
    var key = (TONE[ground] ? ground : 'none') + (wheelTone(ground) ? '|w' : ''); if (BACK[key]) return BACK[key];
    var src = plate(ground), c = canvasOf(W, H), g = c.getContext('2d'), qw = W - CX, qh = CY, mx = W / 2, my = H / 2;
    for (var col = -1; col <= 0; col++) for (var row = -1; row <= 2; row++) { // a mirrored tiling of that quarter, enough rows to reach the card's edges
      var fy = (row & 1) !== 0, y0 = my + (row - 1) * qh;
      g.save(); g.translate(mx, fy ? y0 + qh : y0); g.scale(col ? -1 : 1, fy ? -1 : 1); g.drawImage(src, CX, 0, qw, qh, 0, 0, qw + 0.6, qh + 0.6); g.restore();
    }
    BACK[key] = c; return c;
  }
  // A square of the wheel's own dark marble, mirrored so it repeats without a seam: the ground for every small enamel.
  function marble(ground) {
    var key = TONE[ground] ? ground : 'none'; if (MARBLE[key]) return MARBLE[key];
    var src = plate(ground), n = MARBLE_N, sx = 0.506 * W, sy = 0.562 * W, c = canvasOf(n * 2, n * 2), g = c.getContext('2d'); // a square of open ground well inside the wheel
    for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) { g.save(); g.translate(i ? 2 * n : 0, j ? 2 * n : 0); g.scale(i ? -1 : 1, j ? -1 : 1); g.drawImage(src, sx, sy, n, n, 0, 0, n, n); g.restore(); }
    MARBLE[key] = c; return c;
  }
  // The pearl mosaic at the head of the painting, as light and shade only: laid over a drawing, it gives it the same tesserae.
  function tessera() {
    if (TESS) return TESS;
    var tw = Math.round(0.14 * W), th = Math.round(0.12 * W), sx = Math.round(0.27 * W), sy = Math.round(0.015 * W), c = canvasOf(tw * 2, th * 2), g = c.getContext('2d'), t = canvasOf(tw, th), q = t.getContext('2d', { willReadFrequently: true });
    q.drawImage(plate('none'), sx, sy, tw, th, 0, 0, tw, th);
    var im = q.getImageData(0, 0, tw, th), d = im.data, sum = 0, i, n = tw * th;
    for (i = 0; i < d.length; i += 4) { d[i + 3] = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; sum += d[i + 3]; }
    var mean = sum / n;
    for (i = 0; i < d.length; i += 4) { var v = clamp(128 + (d[i + 3] - mean) * 1.55, 0, 255); d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    q.putImageData(im, 0, 0);
    for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) { g.save(); g.translate(a ? 2 * tw : 0, b ? 2 * th : 0); g.scale(a ? -1 : 1, b ? -1 : 1); g.drawImage(t, 0, 0); g.restore(); }
    TESS = c; return c;
  }
  // The same mosaic in its own colours, for the face of the Moon.
  function pearl() {
    if (PEARL) return PEARL;
    var tw = Math.round(0.14 * W), th = Math.round(0.12 * W), sx = Math.round(0.27 * W), sy = Math.round(0.015 * W), c = canvasOf(tw * 2, th * 2), g = c.getContext('2d'), src = plate('none');
    for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) { g.save(); g.translate(a ? 2 * tw : 0, b ? 2 * th : 0); g.scale(a ? -1 : 1, b ? -1 : 1); g.drawImage(src, sx, sy, tw, th, 0, 0, tw, th); g.restore(); }
    PEARL = c; return c;
  }
  // The gold sun she painted in the corner, cut out whole: the Sun that rises when the hour is turned.
  var SUN = { x: 0.878 * W, y: 1.378 * W, r: 0.1165 * W };
  function sunDisc() {
    if (SUNC) return SUNC;
    var r = Math.ceil(SUN.r), c = canvasOf(r * 2, r * 2), g = c.getContext('2d');
    g.beginPath(); g.arc(r, r, r - 0.5, 0, PI * 2); g.clip(); g.drawImage(plate('none'), SUN.x - r, SUN.y - r, r * 2, r * 2, 0, 0, r * 2, r * 2);
    SUNC = c; return c;
  }
  function goldMask(mood, ground) { // where the gold is on a card of this mood, at a third of the size: white with the gold as its alpha
    var look = lookOf(mood); MASK = MASK || {}; if (MASK[look]) return MASK[look];
    var mw = Math.round(W / 3), mh = Math.round(H / 3), small = canvasOf(mw, mh), sg = small.getContext('2d', { willReadFrequently: true });
    sg.drawImage(look === 'gold' ? plate('none') : plate(ground, mood), 0, 0, mw, mh);
    var im = sg.getImageData(0, 0, mw, mh), d = im.data;
    for (var i = 0; i < d.length; i += 4) { var c = toHsl(d[i], d[i + 1], d[i + 2]); d[i + 3] = 255 * goldness(c[0], c[1], c[2]); d[i] = d[i + 1] = d[i + 2] = 255; }
    sg.putImageData(im, 0, 0); MASK[look] = small; return small;
  }
  // Angle on the painted ring (canvas radians) for an ecliptic longitude. The centre of each sign was measured on the picture,
  // since a painter's ring is not evenly cut; in between, the angle runs straight from one centre to the next.
  function ringAngle(lon) {
    var L = ((lon % 360) + 360) % 360, i = Math.floor(L / 30), f = L / 30 - i, s = A.sign, from = f >= 0.5 ? i : (i + 11) % 12, to = (from + 1) % 12, t = f >= 0.5 ? f - 0.5 : f + 0.5, a = s[from], b = s[to];
    while (b - a > 180) b -= 360; while (b - a < -180) b += 360;
    return (a + (b - a) * t) * PI / 180;
  }
  function signAt(theta) { // which sign's centre is nearest to this canvas angle
    var deg = theta * 180 / PI, best = 0, bd = 1e9;
    for (var i = 0; i < 12; i++) { var d = Math.abs(((deg - A.sign[i] + 540) % 360) - 180); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  root.TSPaint = { W: W, H: H, CX: CX, CY: CY, RIN: RIN, ROUT: ROUT, RCORE: RCORE, load: load, isReady: function () { return ready; }, plate: plate, lookOf: lookOf, MOOD: MOOD, back: back, marble: marble, MARBLE_N: MARBLE_N, tessera: tessera, pearl: pearl, sunDisc: sunDisc, goldMask: goldMask, ringAngle: ringAngle, signAt: signAt, TONE: TONE, toHsl: toHsl, toRgb: toRgb };
})(typeof window !== 'undefined' ? window : this);
