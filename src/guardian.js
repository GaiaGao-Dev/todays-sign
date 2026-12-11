/* Today's Sign: the pictures that are painted, not drawn here. Each is a painting kept beside the page (clear ground),
   fetched once the page is up, set to the size it is used at, and handed to scene.js when asked for.
   - The guardians of the chart (docs/guardian/<body>.webp): each body of the sky is a person; the firefly bead speaks
     for whichever of them keeps the house it rests on, and throws her outward, as light, for as long as it speaks
     (ghostOut()), or stands in the door in the middle of the wheel (niche()). All ten are painted.
   - The six windows of the mood (docs/mood/<mood>.webp), hung in the picker (moodScreen()); what moves in each is
     drawn over it there (WINFX).
   - Painted effects (docs/fx/<name>.webp): a thing painted once, in the windows' own hand, which the scene then moves
     (paintedFire()): the painting is the painter's, only the motion is code. */
(function (root) {
  'use strict';
  var FIGURES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'], SRC = {}, IMG = {}, SHEET = {}, PLAIN = {}; FIGURES.forEach(function (k) { SRC[k] = ['guardian/' + k + '.webp', 512, 768, 1]; }); // file, width (0: by its own proportion), height, whether its foot fades out
  ['low', 'tired', 'calm', 'great', 'celebrating', 'restless'].forEach(function (k) { SRC['win-' + k] = ['mood/' + k + '.webp', 0, 768, 0]; });
  SRC['fx-flames'] = ['fx/flames.webp', 0, 512, 0]; // painted pieces that scene.js makes move (the fire over the restless window)
  [['rays', 511], ['clouds', 264], ['poppies', 510], ['water', 512], ['feast', 412]].forEach(function (f) { SRC['fx-' + f[0]] = ['fx/' + f[0] + '.webp', 0, f[1], 0]; }); // and what stands about the other five (around() in scene.js): kept at the size they were cut at, since the scene knows each piece by its place on the sheet
  // Where each guardian's halo sits in her picture: centre (parts of the width and the height) and radius (parts of the width). Measured from the paintings.
  var HALO = { sun: [0.5, 0.315, 0.405], moon: [0.498, 0.289, 0.386], mercury: [0.499, 0.292, 0.373], venus: [0.497, 0.296, 0.376], mars: [0.499, 0.241, 0.33], jupiter: [0.499, 0.294, 0.379], saturn: [0.498, 0.257, 0.342], uranus: [0.499, 0.257, 0.337], neptune: [0.498, 0.28, 0.348], pluto: [0.499, 0.286, 0.38] }, META = {};
  function shineOf(c, halo) { // what in her can catch the light: her gold and her pearl, as a sheet of their own; and a ring of places on her halo where a stone or a pearl will glint
    try {
      var w = c.width, h = c.height, p = c.getContext('2d').getImageData(0, 0, w, h).data, m = document.createElement('canvas'); m.width = w; m.height = h; var mg = m.getContext('2d'), md = mg.createImageData(w, h), q = md.data, pts = [], i, k;
      for (i = 0; i < p.length; i += 4) { var r = p[i], g = p[i + 1], b = p[i + 2], gold = r > 150 && g > 100 && b < g * 0.78 && r - b > 55 ? Math.min(1, (r - b) / 120) : 0, pearl = Math.min(r, g, b) > 196 ? 0.85 : 0; q[i] = 255; q[i + 1] = 250; q[i + 2] = 232; q[i + 3] = Math.round(Math.max(gold, pearl) * p[i + 3]); }
      mg.putImageData(md, 0, 0);
      var hx = halo[0] * w, hy = halo[1] * h, hr = halo[2] * w;
      for (k = 0; k < 20; k++) { var an = Math.PI * (0.94 + 1.12 * (k + 0.5) / 20), best = 0, bx = 0, by = 0, d; for (d = 1.02; d > 0.74; d -= 0.02) { var x = Math.round(hx + hr * d * Math.cos(an)), y = Math.round(hy + hr * d * Math.sin(an)); if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue; var v = q[(y * w + x) * 4 + 3] * (Math.min(p[(y * w + x) * 4], p[(y * w + x) * 4 + 1], p[(y * w + x) * 4 + 2]) > 190 ? 1.3 : 1); if (v > best) { best = v; bx = x; by = y; } } if (best > 90) pts.push([bx / w, by / h]); }
      return { mask: m, pts: pts };
    } catch (e) { return { mask: null, pts: [] }; } // a browser that will not let the picture be read: she is shown without the glints
  }
  // Real leaf where the painting only says "gold". The card's own crumpled leaf (foil and LEAF in looks.js) is laid into every piece of gold paint in her,
  // under the painted line and shade, with the seams leaf is laid in; and (disc) the dark ground inside her halo is laid with old leaf too, dim, as the
  // ground of an icon is. root.TS_GILD: 0 none, 1 her gold, 2 her gold and the ground of her halo. So she is of one metal with the card she stands on.
  var GILD = 2; // which of the three she chose (15:46 on 9 December: "leaf all over, of course"): her gold in leaf, and the dark ground of her halo too
  function gild(c, name, part) { // part: 'halo' for a picture that is only her halo (its middle is the picture's middle)
    try {
      var mode = root.TS_GILD === undefined ? GILD : root.TS_GILD, M = root.TSPaint && root.TSPaint.mat; if (!mode || !M || !M.foil) return c;
      var w = c.width, h = c.height, g = c.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data, hw = Math.ceil(w / 2), hh = Math.ceil(h / 2), seed = part ? 77 : 5, i, f, col = [0, 0, 0], x, y, o, H = HALO[name]; for (i = 0; i < name.length; i++) seed = (seed * 31 + name.charCodeAt(i)) >>> 0; f = M.foil(hw, hh, seed);
      var hx = part === 'halo' ? w / 2 : H ? H[0] * w : -1, hy = part === 'halo' ? h / 2 : H ? H[1] * h : -1, hr = part === 'halo' ? w / 2 * 0.985 : H ? H[2] * w : 0;
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        o = (y * w + x) * 4; if (d[o + 3] < 8) continue; var r = d[o], gg = d[o + 1], b = d[o + 2], s = Math.max(0, Math.min(1, 0.5 + f[(y >> 1) * hw + (x >> 1)] * 0.17)), seam = x % 59 === 0 || y % 59 === 0 ? 0.86 : 1, k;
        var mx = Math.max(r, gg, b), sat = mx ? (mx - Math.min(r, gg, b)) / mx : 0, gold = r > 132 && r >= gg && gg > r * 0.6 && gg < r * 0.92 && b < gg * 0.72 ? Math.max(0, Math.min(1, (sat - 0.46) / 0.12)) : 0; // gold paint is yellow and strong: her skin is paler than that, her hair redder
        if (gold) { var lum = (0.3 * r + 0.59 * gg + 0.11 * b) / 255; M.ramp(M.leaf, Math.max(0, Math.min(1, (0.36 + 0.52 * s) * (0.5 + 0.72 * lum) * seam)), col); k = 0.86 * gold; d[o] = r + (col[0] - r) * k; d[o + 1] = gg + (col[1] - gg) * k; d[o + 2] = b + (col[2] - b) * k; }
        else if (mode > 1 && hr && Math.max(r, gg, b) < 64) { var dd = Math.sqrt((x - hx) * (x - hx) + (y - hy) * (y - hy)) / hr; if (dd < 0.79) { M.ramp(M.leaf, (0.1 + 0.3 * s) * seam, col); k = 0.8 * Math.min(1, (0.79 - dd) / 0.03); d[o] = r + (col[0] - r) * k; d[o + 1] = gg + (col[1] - gg) * k; d[o + 2] = b + (col[2] - b) * k; } }
      }
      g.putImageData(im, 0, 0); return c;
    } catch (e) { return c; }
  }
  function bake(im, spec, plain) { // plain: as she is painted (she stands in the door); otherwise with a little of the bead's light in her (she is thrown from it)
    var h = spec[2], w = spec[1] || Math.round(im.width * h / im.height), c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h);
    if (spec[3] && plain) { g.globalCompositeOperation = 'destination-in'; var gp = g.createLinearGradient(0, h * 0.8, 0, h * 0.995); gp.addColorStop(0, 'rgba(0,0,0,1)'); gp.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gp; g.fillRect(0, 0, w, h); return c; }
    if (spec[3]) { // a guardian: her foot fades out, a thing seen and not held; and a little of the bead's light is in her
      g.globalCompositeOperation = 'destination-in'; var gr = g.createLinearGradient(0, h * 0.7, 0, h * 0.985); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(214,255,150,0.14)'; g.fillRect(0, 0, w, h);
    }
    return c;
  }
  function want(name) { // begin fetching; asked for as often as one likes
    var spec = SRC[name]; if (!spec || IMG[name] || typeof Image === 'undefined') return; var im = new Image(); IMG[name] = im; im.decoding = 'async';
    im.onload = function () { try { SHEET[name] = bake(im, spec); if (spec[3]) { PLAIN[name] = gild(bake(im, spec, true), name); if (HALO[name]) { var sm = shineOf(PLAIN[name], HALO[name]); META[name] = { halo: HALO[name], mask: sm.mask, pts: sm.pts }; } } } catch (e) { SHEET[name] = null; } };
    im.onerror = function () { SHEET[name] = null; };
    im.src = (root.TS_ASSETS || '') + spec[0];
  }
  function sheet(name) { return SHEET[name] || null; }
  function has(name) { return !!SRC[name]; }
  SRC['fx-door-frame'] = ['fx/door-frame.webp', 0, 640, 0]; SRC['fx-door-leaves'] = ['fx/door-leaves.webp', 0, 640, 0]; SRC['fx-props'] = ['fx/props.webp', 0, 420, 0]; // the door in the middle of the wheel (niche() in scene.js)
  Object.keys(root.TS_TERM_ICONS || {}).forEach(function (id) { SRC['term-' + id] = ['terms/' + root.TS_TERM_ICONS[id], 0, 360, 0]; }); // the owner's pictures of the 24 solar terms (docs/terms/<id>.webp or .png), shown as the day begins (termRoundel() in scene.js). Only those build.py found there are known here, so a term without a picture is never asked for
  root.TSGuardian = { want: want, sheet: sheet, plain: function (name) { return PLAIN[name] || null; }, meta: function (name) { return META[name] || null; }, has: has, gild: gild, figures: FIGURES }; // figures: the guardians painted so far
})(typeof window !== 'undefined' ? window : this);
