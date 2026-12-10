// A guardian cut into layers and moved on bones: her halo is one picture, she is another, and she is ONE mesh with bones in it (head, the arm with the
// mirror, the other arm, each mass of hanging hair as a chain of three links, the hems of her shawl), so her head really turns in front of her halo, her
// hair swings after her a link at a time, and her hand lifts what it holds; nothing inside her is cut, so nothing gapes.
//
// What she DOES is drawn the way a cel animator draws it: frame by frame. Every action is 24 drawings (NF), twelve to the second (DPS): the same painting,
// moved a little further in each. One action for each of the twelve houses (ACT), as herself; the last third of it carries her verdict on the day there
// (CODA: kind, hard, no one looking, her own mind on it); and one for stepping out of the door (ENTER). A drawing is a row of numbers (CHS): where her
// body, head, face, each arm, her hair and her shawl are in it. They are written as key drawings and the ones between are filled in (bake), and between
// two drawings the screen is given what lies between them, so that she never jerks. Under it all she breathes (IDLE). Drawn with WebGL on a sheet of its
// own, which the scene lays into the picture like any other. So far one of the ten is made this way (Venus); the rest are still moved as one soft sheet
// (scene.js, "the living figure"). Everything here is a pure function of the time it is asked for.
(function (root) {
  'use strict';
  var DATA = root.TSRigData || {}, TAU = Math.PI * 2, ST = {}, cv = null, gl = null, prog, aP, aT, uV, uA, bufQP, bufQT, CW = 640, CH = 960, BOX = [64, 96, 512, 768]; // BOX: where the painting's own frame lies on the sheet; the rest is room for her to move in
  var NF = 24, DPS = 12, HOLD = 1.5, BACK = 1.1, SILL = 7; // SILL: the drawing of ENTER in which she crosses the sill
  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function eS(x) { x = c01(x); return x * x * (3 - 2 * x); }
  // affine [a, b, c, d, e, f]: (x, y) -> (a x + c y + e, b x + d y + f)
  function mul(A, B) { return [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]]; }
  function rot(th, p) { var c = Math.cos(th), s = Math.sin(th); return [c, s, -s, c, p[0] - c * p[0] + s * p[1], p[1] - s * p[0] - c * p[1]]; }
  function tr(x, y) { return [1, 0, 0, 1, x, y]; }
  function sc(sx, sy, p) { return [sx, 0, 0, sy, p[0] - sx * p[0], p[1] - sy * p[1]]; }
  // What a drawing says. Lengths in the painting's own measure (1024 by 1536), turns in radians, clockwise as seen.
  //   bodyX, bodyY (down), bodyRot (a lean, about her feet), zoom (nearer), stretch (taller and narrower; less than 0, a squash)
  //   headRot (more than 0: upright and over to the right; less: further into her own tilt, toward the mirror), nod (chin down; less than 0, chin up),
  //   faceX, faceY (her features slide within her head: a turn of the face)
  //   armL (the arm with the mirror, about its elbow: more than 0 brings the glass in toward her face), armLx, armLy (the whole arm moved; up is less than 0)
  //   armR (the hand at her necklace: more than 0 opens it outward), armRx, armRy
  //   wind (her hair blown to the right), toss (her hair flung outward), shawl (its hems drawn in), breath, flare (her halo), flash (the glass of her mirror)
  //   and four that are turned to the side the thing of the house is on: lean (her body toward it), tilt (her head), look (her face, in px), gust (wind from it)
  var CHS = ['bodyX', 'bodyY', 'bodyRot', 'zoom', 'stretch', 'headRot', 'nod', 'faceX', 'faceY', 'armL', 'armLx', 'armLy', 'armR', 'armRx', 'armRy', 'wind', 'toss', 'shawl', 'breath', 'flare', 'flash', 'lean', 'tilt', 'look', 'gust'];
  function zero() { var o = {}, i; for (i = 0; i < CHS.length; i++) o[CHS[i]] = 0; return o; }
  // The key drawings of each action: [drawing, { what has changed in it }]. A thing not named in a key runs on through it from the key before to the key after.
  var ACT = { venus: [null,
    // 1 the mirror (yourself): she draws back a little, brings her own glass right up to her face and leans her head into it; chin up to see; a small nod: that will do
    [[3, { armL: -0.04, armLy: 6, headRot: 0.04, bodyY: 7, nod: 0.25, bodyX: 3 }], [8, { armL: 0.135, armLy: -28, headRot: -0.14, nod: 0.35, bodyY: -11, bodyX: -4, bodyRot: -0.016, faceX: -3, flare: 0 }], [9, { flash: 0 }], [10, { armL: 0.155, armLy: -32, headRot: -0.16 }], [11, { flash: 1 }], [12, { flare: 0.5 }],
      [13, { armL: 0.13, armLy: -27, headRot: -0.13, bodyY: -6, nod: 0.3, toss: 0 }], [14, { flash: 0.15 }], [17, { headRot: -0.06, nod: -0.7, bodyY: -12, toss: 0.6, armL: 0.11 }], [20, { headRot: -0.11, nod: 0.65, bodyY: -4, toss: 0 }], [23, { armL: 0.1, armLy: -20, headRot: -0.095, nod: 0.2, bodyY: -4, bodyX: -2, bodyRot: -0.01, flash: 0, flare: 0.25 }]],
    // 2 the purse (what is yours): she lifts the jewel at her throat on her fingers and weighs it, twice, looking down at it; the mirror forgotten
    [[3, { armR: 0.03, armRy: 6, headRot: -0.02 }], [7, { armR: -0.05, armRy: -17, headRot: 0.09, faceX: 9, nod: 0.6, bodyRot: 0.012, armL: -0.035, armLy: 10, breath: 0 }], [9, { armRy: -5, breath: 0.5 }], [11, { armRy: -19, breath: 0 }], [13, { armRy: -6, breath: 0.5 }], [15, { armRy: -17, breath: 0 }],
      [18, { armRy: -10, armR: -0.04, headRot: 0.07, nod: 0.45 }], [23, { armR: -0.03, armRy: -8, headRot: 0.06, faceX: 7, nod: 0.35, armL: -0.03, armLy: 8, bodyRot: 0.008 }]],
    // 3 the letter (talk, news): she leans over to it to read, and nods twice, quickly: do go on
    [[3, { lean: -0.012, bodyY: 3 }], [8, { lean: 0.04, tilt: 0.06, look: 12, bodyY: -6, nod: 0.3, armL: -0.04, armLy: 8, armR: -0.02 }], [10, { lean: 0.046 }], [13, { nod: 0.95 }], [15, { nod: 0.2 }], [17, { nod: 0.9 }], [19, { nod: 0.25 }], [23, { lean: 0.03, tilt: 0.045, look: 9, bodyY: -3, nod: 0.3, armL: -0.03, armLy: 6, armR: -0.015 }]],
    // 4 the lantern (home): a long breath in, and she sinks back into her shawl and draws it round her
    [[4, { bodyY: -7, stretch: 0.012, breath: 0.9, nod: -0.25, headRot: 0.02, flare: 0 }], [11, { bodyY: 13, stretch: -0.022, breath: 0.1, shawl: 0.9, armL: 0.045, armLy: 6, armR: -0.05, headRot: -0.1, nod: 0.75, zoom: -0.012 }], [14, { bodyY: 15, shawl: 1, headRot: -0.115, nod: 0.9, flare: 0.35 }],
      [19, { bodyY: 12, headRot: -0.1, nod: 0.7, shawl: 0.85, breath: 0.4 }], [23, { bodyY: 12.5, stretch: -0.02, shawl: 0.85, armL: 0.04, armLy: 5, armR: -0.045, headRot: -0.105, nod: 0.78, zoom: -0.01, breath: 0.15, flare: 0.3 }]],
    // 5 the mask and the rose (love, play): she winds down and flicks her head up, her hair flying; then the mirror comes up before her face and she peeps over it
    [[3, { headRot: -0.1, nod: 0.6, bodyY: 9, bodyX: -5, armL: 0.03 }], [5, { flare: 0, toss: 0.2 }], [6, { headRot: 0.11, nod: -0.75, bodyY: -14, bodyX: 7, bodyRot: 0.02, faceX: 6, toss: 1, armL: -0.07, armLy: -8, stretch: 0.02 }], [8, { headRot: 0.13, nod: -0.6, toss: 0.8, bodyY: -10, flare: 0.7 }],
      [11, { headRot: 0.03, nod: 0.1, bodyY: 2, bodyX: 2, bodyRot: 0.004, toss: 0.1, armL: 0.06, armLy: -14, stretch: 0, faceX: 0 }], [12, { flash: 0 }], [14, { headRot: -0.06, nod: 0.45, armL: 0.11, armLy: -18, faceX: -4, toss: 0 }], [15, { flash: 0.9 }], [18, { headRot: -0.02, nod: -0.15, armL: 0.085, armLy: -15 }], [19, { flash: 0 }],
      [23, { headRot: -0.045, nod: 0.25, armL: 0.08, armLy: -13, bodyY: -2, bodyX: 1, faceX: -3, flare: 0.3 }]],
    // 6 the thread (work, the daily round): her head rolls up and right over: must I? and drops with a sigh, her arms with it; then she takes it up
    [[3, { headRot: -0.07, nod: 0.5 }], [7, { headRot: 0, nod: -0.85, bodyY: -6, breath: 0.8, flare: 0 }], [11, { headRot: 0.11, nod: 0.1, bodyY: 0 }], [15, { headRot: 0.06, nod: 0.95, bodyY: 13, stretch: -0.02, breath: 0, armL: -0.06, armLy: 18, armR: 0.03, armRy: 10, flare: -0.3 }],
      [19, { headRot: 0.02, nod: 0.5, bodyY: 6, armL: -0.03, armLy: 9, armRy: 4 }], [23, { headRot: 0, nod: 0.3, bodyY: 3, stretch: -0.005, armL: -0.02, armLy: 6, armR: 0.01, armRy: 3, flare: -0.15 }]],
    // 7 the rings (the other one): she gathers herself, and opens: the glass turned out to you, her hand held out from her breast, her head bowed a little
    [[3, { armL: 0.03, armR: -0.025, zoom: -0.01, bodyY: -3 }], [6, { flare: 0 }], [8, { armL: -0.11, armLy: -6, armR: 0.11, armRy: -8, zoom: 0.035, bodyY: 7, nod: 0.5, headRot: 0.05, tilt: 0.03, breath: 0.6, flash: 0 }], [10, { armL: -0.125, armR: 0.125, flash: 1 }], [12, { flare: 0.8 }], [13, { flash: 0.2 }],
      [14, { armL: -0.1, armR: 0.1, nod: 0.75, zoom: 0.04 }], [18, { nod: 0.3 }], [23, { armL: -0.095, armLy: -5, armR: 0.095, armRy: -6, zoom: 0.035, bodyY: 6, nod: 0.4, headRot: 0.04, tilt: 0.03, breath: 0.3, flash: 0, flare: 0.5 }]],
    // 8 the lock and key (what is shared, what is kept): she clasps the glass to her and draws back into her shawl, eyes down; one quick look at it; down again
    [[3, { armL: -0.02, zoom: 0.008 }], [5, { flare: 0 }], [8, { armL: 0.13, armLy: 14, armR: -0.07, armRy: 4, zoom: -0.045, bodyY: -5, shawl: 1, nod: 0.9, headRot: -0.04, look: -6, stretch: -0.01 }], [10, { armL: 0.14, zoom: -0.05, flare: -0.4 }], [12, { nod: 0.95, look: -6, headRot: -0.04 }], [14, { nod: 0.2, look: 8, headRot: 0.01 }],
      [17, { nod: 1, look: -7, headRot: -0.05 }], [23, { armL: 0.125, armLy: 13, armR: -0.065, armRy: 4, zoom: -0.042, bodyY: -4, shawl: 0.95, nod: 0.9, headRot: -0.045, look: -6, stretch: -0.01, flare: -0.3 }]],
    // 9 the ship (far away): her chin comes up and she looks a long way off, the glass let fall; the wind from there takes her hair
    [[3, { nod: 0.4, bodyY: 5 }], [8, { flare: 0, gust: 0.1 }], [9, { nod: -1, tilt: 0.05, headRot: 0.07, look: 13, bodyY: -15, stretch: 0.022, armL: -0.045, armLy: 14, armR: 0.02, gust: 0.5, breath: 0.8 }], [12, { nod: -0.9, bodyY: -13, gust: 1 }], [14, { flare: 0.4 }], [17, { gust: 0.7, nod: -0.85 }], [20, { gust: 1 }],
      [23, { nod: -0.85, tilt: 0.045, headRot: 0.065, look: 12, bodyY: -12, stretch: 0.018, armL: -0.04, armLy: 12, armR: 0.02, gust: 0.85, breath: 0.4, flare: 0.3 }]],
    // 10 the crown (your standing): she dips and draws herself up to her full height, her head straight for once, the mirror held like a sceptre; one slow nod, as a queen gives it
    [[3, { bodyY: 6, stretch: -0.012, nod: 0.3 }], [6, { flare: 0 }], [8, { bodyY: -15, stretch: 0.03, headRot: 0.095, nod: -0.45, faceX: 3, armL: 0.035, armLy: -22, armR: -0.03, armRy: -6, breath: 1, shawl: -0.3 }], [9, { flash: 0 }], [10, { bodyY: -17, stretch: 0.034, flare: 0.9 }], [11, { flash: 0.7 }], [13, { bodyY: -13, stretch: 0.026, nod: -0.4 }], [14, { flash: 0 }],
      [17, { nod: 0.75 }], [21, { nod: -0.3 }], [23, { bodyY: -13, stretch: 0.026, headRot: 0.09, nod: -0.3, faceX: 3, armL: 0.03, armLy: -20, armR: -0.028, armRy: -5, breath: 0.5, shawl: -0.25, flare: 0.55 }]],
    // 11 the cups (friends): she waves the mirror like a fan, bobbing, her shoulders shaking with it: three times, each less
    [[2, { armL: 0.03, bodyY: 4, flash: 0, breath: 0, armR: 0 }], [3, { flare: 0 }], [5, { armL: -0.11, armLy: -10, bodyY: -9, headRot: 0.07, nod: -0.3, flash: 0.8, breath: 0.6, armR: 0.04 }], [8, { armL: 0.035, bodyY: 3, headRot: -0.02, nod: 0.2, flash: 0, breath: 0, armR: 0 }], [11, { armL: -0.1, bodyY: -8, headRot: 0.06, nod: -0.25, flash: 0.8, breath: 0.6, armR: 0.04 }], [12, { flare: 0.6 }],
      [14, { armL: 0.03, bodyY: 3, headRot: -0.015, nod: 0.2, flash: 0, breath: 0, armR: 0 }], [17, { armL: -0.07, bodyY: -5, headRot: 0.045, nod: -0.15, flash: 0.6, breath: 0.5 }], [20, { armL: 0, bodyY: 1, flash: 0, breath: 0 }], [23, { armL: -0.03, armLy: -6, bodyY: -2, headRot: 0.03, nod: 0, breath: 0.1, armR: 0.015, flare: 0.4 }]],
    // 12 the bed (rest, what is hidden): she is going: her head droops, the glass sinks; a little start; and down again, further
    [[0, { flare: 0 }], [8, { headRot: -0.09, nod: 0.95, bodyY: 11, armL: -0.03, armLy: 16, armRy: 6, stretch: -0.012, breath: 0.6 }], [13, { headRot: -0.12, nod: 1.3, bodyY: 15, armLy: 22, toss: 0, flare: -0.35 }], [15, { headRot: -0.06, nod: 0.45, bodyY: 5, armLy: 12, toss: 0.4 }], [16, { headRot: -0.05, nod: 0.4 }],
      [20, { headRot: -0.11, nod: 1.15, bodyY: 13, armLy: 20, toss: 0 }], [23, { headRot: -0.135, nod: 1.4, bodyY: 16, armL: -0.035, armLy: 24, armRy: 8, stretch: -0.016, breath: 0.2, flare: -0.45 }]]
  ] };
  // Her verdict, laid over the last of the action: g the day is kind there (a flash of the glass, two pleased nods), t it is hard (she turns her face from it,
  // chin up), m no one is looking (she lets it go, with a breath), h her own mind is on it (she comes close).
  var CODA = { venus: {
    g: [[15, { nod: 0, flash: 0, flare: 0 }], [17, { nod: 0.8, flash: 0.6 }], [19, { nod: 0, flash: 1, flare: 0.6 }], [21, { nod: 0.6, flash: 0.2 }], [23, { nod: 0.1, flash: 0, flare: 0.35 }]],
    t: [[14, { look: 0, nod: 0, flare: 0, armL: 0 }], [19, { look: -11, nod: -0.65, flare: -0.25, armL: -0.04 }], [21, { look: -9 }], [23, { look: -10, nod: -0.5, flare: -0.3, armL: -0.035 }]],
    m: [[15, { bodyY: 0, nod: 0, breath: 0, flare: 0 }], [18, { breath: 0.9, bodyY: -3 }], [23, { bodyY: 8, nod: 0.4, breath: 0, flare: -0.15 }]],
    h: [[14, { zoom: 0, bodyY: 0, flare: 0 }], [20, { zoom: 0.052, bodyY: 9, flare: 0.8 }], [23, { zoom: 0.048, bodyY: 8, flare: 0.75 }]] } };
  // Stepping out of the door. Drawings 0 to 6 she is still inside, coming on (two steps, seen through the doorway); 7 is the sill; then she lands (a squash,
  // her head dipped, her arms swung out by it), comes up out of it, and stands.
  var ENTER = { venus: [[0, { bodyY: 0, bodyRot: -0.02, headRot: 0.03, nod: 0.3 }], [2, { bodyY: -10, bodyRot: 0.02 }], [4, { bodyY: 5, bodyRot: -0.02 }], [6, { bodyY: -13, bodyRot: 0.012, stretch: 0.02, nod: -0.2, toss: 0 }], [7, { armL: 0, armLy: 0, armR: 0 }],
    [9, { bodyY: 27, bodyRot: 0, stretch: -0.038, nod: 0.95, headRot: -0.04, armL: -0.075, armLy: 11, armR: 0.055, toss: 1 }], [12, { bodyY: -9, stretch: 0.02, nod: -0.35, headRot: 0.05, armL: 0.03, armLy: -4, armR: -0.02, toss: 0.2 }], [15, { bodyY: 3, stretch: -0.006, nod: 0.15, headRot: -0.01, armL: -0.01, armLy: 0, armR: 0, toss: 0 }],
    [18, { bodyY: 0, stretch: 0, nod: 0, headRot: 0, armL: 0 }]] };
  // Under everything she is at rest in her own way.
  var IDLE = { venus: function (t, o) { var b = 0.5 + 0.5 * Math.sin(TAU * 0.17 * t); o.breath = b; o.bodyY = 9 * Math.sin(TAU * 0.085 * t); o.bodyX = 4 * Math.sin(TAU * 0.06 * t + 1); o.bodyRot = 0.008 * Math.sin(TAU * 0.06 * t + 1);
    o.headRot = 0.035 * Math.sin(TAU * 0.09 * t) + 0.012 * Math.sin(TAU * 0.23 * t + 1.3); o.nod = 0.18 * Math.sin(TAU * 0.07 * t + 0.6); o.armL = 0.014 * Math.sin(TAU * 0.11 * t + 2); o.armR = 0.007 * Math.sin(TAU * 0.13 * t + 0.4); } }; // lazy and lovely: her head rolls slowly, the mirror sways in her hand
  // From the key drawings, all 24: each thing runs through its keys on a curve, and lies flat where two keys say the same.
  function bake(keys) {
    var out = [], f; for (f = 0; f < NF; f++) out.push(zero());
    CHS.forEach(function (ch) {
      var ks = [], n, m = [], j; keys.forEach(function (k) { if (k[1][ch] !== undefined) ks.push([k[0], k[1][ch]]); }); if (!ks.length) return;
      if (ks[0][0] > 0) ks.unshift([0, 0]); if (ks[ks.length - 1][0] < NF - 1) ks.push([NF - 1, ks[ks.length - 1][1]]); n = ks.length;
      for (j = 0; j < n; j++) m.push(j === 0 || j === n - 1 || ks[j][1] === ks[j - 1][1] || ks[j][1] === ks[j + 1][1] ? 0 : (ks[j + 1][1] - ks[j - 1][1]) / (ks[j + 1][0] - ks[j - 1][0]));
      for (f = 0; f < NF; f++) { j = 0; while (j < n - 2 && f > ks[j + 1][0]) j++; var a = ks[j], b = ks[j + 1], h = b[0] - a[0], u = h > 0 ? c01((f - a[0]) / h) : 0, u2 = u * u, u3 = u2 * u;
        out[f][ch] = (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * h * m[j] + (-2 * u3 + 3 * u2) * b[1] + (u3 - u2) * h * m[j + 1]; }
    });
    return out;
  }
  var BAKED = {};
  function drawings(who, house, tone) { // the 24 drawings of her action for a house on a day of this tone
    var key = who + ':' + house + ':' + (tone || 'm'), F = BAKED[key], a, c, f, i; if (F !== undefined) return F; a = ACT[who] && ACT[who][house]; if (!a) return (BAKED[key] = null);
    F = bake(a); c = CODA[who] && CODA[who][tone] ? bake(CODA[who][tone]) : null; if (c) for (f = 0; f < NF; f++) for (i = 0; i < CHS.length; i++) F[f][CHS[i]] += c[f][CHS[i]]; return (BAKED[key] = F);
  }
  function entering(who) { var key = who + ':enter'; return BAKED[key] !== undefined ? BAKED[key] : (BAKED[key] = ENTER[who] ? bake(ENTER[who]) : null); }
  function sample(F, pos, o, k) { // what lies at pos between the drawings (0 .. 23), added to o
    var i, ch, n = CHS.length; if (pos <= 0 || pos >= NF - 1) { var E = F[pos <= 0 ? 0 : NF - 1]; for (i = 0; i < n; i++) o[CHS[i]] += k * E[CHS[i]]; return; }
    var a = Math.floor(pos), u = pos - a, u2 = u * u, u3 = u2 * u, p0 = F[Math.max(a - 1, 0)], p1 = F[a], p2 = F[a + 1], p3 = F[Math.min(a + 2, NF - 1)];
    for (i = 0; i < n; i++) { ch = CHS[i]; o[ch] += k * 0.5 * (2 * p1[ch] + (p2[ch] - p0[ch]) * u + (2 * p0[ch] - 5 * p1[ch] + 4 * p2[ch] - p3[ch]) * u2 + (3 * p1[ch] - p0[ch] - 3 * p2[ch] + p3[ch]) * u3); }
  }
  function actInto(who, a, t, o, k) { // a: { house, tone, t1: when she begins, toward: the side the thing is on }
    var F = a && a.house ? drawings(who, a.house, a.tone) : null, s, keep, q, tw, i; if (!F || k <= 0) return; s = t - a.t1; if (s < 0) return;
    keep = 1 - eS((s - (NF - 1) / DPS - HOLD) / BACK); if (keep <= 0) return; q = zero(); sample(F, s * DPS, q, 1); tw = a.toward < 0 ? -1 : 1; // she keeps the last drawing a while, and lets it go
    q.bodyRot += q.lean * tw; q.headRot += q.tilt * tw + 0.004 * q.look * tw; q.faceX += q.look * tw; q.wind -= q.gust * tw; for (i = 0; i < CHS.length; i++) o[CHS[i]] += q[CHS[i]] * k * keep;
  }
  // What she is doing at t. c: { house, tone, t1, toward, p0: the same for the house before (she passes from that into this), e0: when the door began to open, bare: no rest under it }
  function sig(who, t, c) {
    var o = zero(), k, F; c = c || {}; if (!c.bare) IDLE[who](t, o);
    if (c.house) { k = c.p0 && c.p0.house ? eS((t - c.t1) / 0.4) : 1; actInto(who, c, t, o, k); if (k < 1) actInto(who, c.p0, t, o, 1 - k); }
    if (c.e0 !== undefined && c.e0 !== null && (F = entering(who))) sample(F, (t - c.e0) * DPS, o, 1);
    if (c.pose) for (k in c.pose) o[k] += c.pose[k]; // (for trying a drawing out by hand)
    o.faceX += 46 * o.headRot; o.faceY += 5 * o.nod; return o;
  }
  function ensure() {
    if (cv) return !!gl; cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, preserveDrawingBuffer: true }); } catch (e) { gl = null; } if (!gl) return false;
    function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p; attribute vec2 t; uniform vec4 v; varying vec2 u; void main(){ u = t; gl_Position = vec4((p.x * v.z + v.x) * 2.0 - 1.0, 1.0 - (p.y * v.w + v.y) * 2.0, 0.0, 1.0); }'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision mediump float; varying vec2 u; uniform sampler2D s; uniform float a; void main(){ gl_FragColor = texture2D(s, u) * a; }')); gl.linkProgram(prog); gl.useProgram(prog);
    aP = gl.getAttribLocation(prog, 'p'); aT = gl.getAttribLocation(prog, 't'); uV = gl.getUniformLocation(prog, 'v'); uA = gl.getUniformLocation(prog, 'a'); bufQP = gl.createBuffer(); bufQT = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bufQT); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), gl.STATIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.viewport(0, 0, CW, CH); return true;
  }
  function tex(img) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
  function want(who) { // her two pictures are fetched once, when she is first needed
    var R = DATA[who]; if (!R || ST[who] || typeof document === 'undefined' || !IDLE[who]) return; if (!ensure()) { ST[who] = { dead: true }; return; }
    var S = ST[who] = { n: 0, ready: false }, NV = R.verts.length, i; S.rest = new Float32Array(NV * 2); S.pos = new Float32Array(NV * 2); var uv = new Float32Array(NV * 2); for (i = 0; i < NV; i++) { S.rest[2 * i] = R.verts[i][0]; S.rest[2 * i + 1] = R.verts[i][1]; uv[2 * i] = R.verts[i][0] / R.W; uv[2 * i + 1] = R.verts[i][1] / R.H; }
    S.bufP = gl.createBuffer(); S.bufT = gl.createBuffer(); S.bufI = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, S.bufT); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.bufI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(R.tris), gl.STATIC_DRAW);
    S.gl = R.glints.map(function (g) { var b = 0, bd = 1e9, j, d; for (j = 0; j < NV; j++) { d = (S.rest[2 * j] - g[0]) * (S.rest[2 * j] - g[0]) + (S.rest[2 * j + 1] - g[1]) * (S.rest[2 * j + 1] - g[1]); if (d < bd) { bd = d; b = j; } } return [b, g[0] - S.rest[2 * b], g[1] - S.rest[2 * b + 1]]; });
    ['fig', 'halo'].forEach(function (nm) { var im = new Image(); im.onload = function () { try { var G = root.TSGuardian, src = im; if (G && G.gild) { src = document.createElement('canvas'); src.width = im.naturalWidth; src.height = im.naturalHeight; src.getContext('2d').drawImage(im, 0, 0); G.gild(src, who, nm === 'halo' ? 'halo' : ''); } S[nm] = tex(src); if (++S.n === 2) S.ready = true; } catch (e) { S.dead = true; } }; /* a page opened from a file may not hand its pictures to WebGL: then she is moved the older way */ im.onerror = function () { S.dead = true; }; im.src = 'guardian/' + who + '-' + nm + '.webp'; });
  }
  function lim(x, a) { return x < -a ? -a : x > a ? a : x; }
  // One frame of her on the sheet. Returns { cv, box, s: what she is doing, pt(i): where pearl i is now (in the painting's own measure), n: how many pearls }.
  function frame(who, t, c) {
    var R = DATA[who], S = ST[who], P = R.piv, s = sig(who, t, c), lag = [1, 2, 3].map(function (k) { return sig(who, t - 0.11 * k, c); }), NV = R.verts.length, NB = R.names.length, i, j;
    function trail(q, side) { return -q.headRot + q.bodyX / 300 + 2.5 * q.bodyRot + side * q.bodyY / 420; } // what her hair is left behind by: she moves, and it comes after
    var body = mul(mul(mul(tr(s.bodyX, s.bodyY), rot(s.bodyRot, [540, 1420])), sc(1 + s.zoom, 1 + s.zoom, [540, 1100])), sc(1 - 0.45 * s.stretch, 1 + s.stretch, [540, 1536]));
    var head = mul(mul(body, rot(s.headRot, P.neck)), mul(sc(1, 1 - 0.05 * s.nod, P.neck), tr(0, 7 * s.nod))), M = new Array(NB);
    M[0] = body; M[1] = head; M[2] = mul(body, mul(tr(s.armLx, s.armLy), rot(s.armL, P.elbowL))); M[3] = mul(body, mul(tr(s.armRx, s.armRy), rot(s.armR, P.elbowR)));
    [['hL', 4, 1], ['hR', 8, -1]].forEach(function (h) { var m = mul(body, rot(0.55 * s.headRot, P.neck)), k; M[h[1]] = m; for (k = 1; k <= 3; k++) { // each lock of hair is a chain: every link swings a little later than the one above
      var ph = 0.024 * k * Math.sin(TAU * 0.21 * t - 0.8 * k + (h[2] > 0 ? 0 : 1.1)) + 0.85 * (trail(s, h[2]) - trail(lag[k - 1], h[2])) * (0.6 + 0.3 * k) + 0.03 * s.toss * h[2] * k - 0.03 * s.wind * (s.wind * h[2] > 0 ? 0.25 : 1) * (0.6 + 0.4 * k) + 0.01 * s.wind * Math.sin(TAU * 1.25 * t - 1.3 * k + h[2]); ph = h[2] * Math.max(-0.03, Math.min(0.085, ph * h[2])); /* out from her freely, in against her hardly at all: the wind takes the hair on the far side of her */
      m = mul(m, rot(ph, P[h[0]][k - 1])); /* no link turns far: her hair lies against her sleeves in the one picture, and what flies too far tears them */ M[h[1] + k] = m; } });
    function drag(q, side) { return q.bodyX / 300 + 2.5 * q.bodyRot + side * q.bodyY / 420; }
    function sw(side) { return side * Math.max(-0.03, Math.min(0.06, side * (0.014 * Math.sin(TAU * 0.16 * t + (side > 0 ? 0.7 : 2.2)) + 0.5 * (drag(s, side) - drag(lag[2], side)) - 0.04 * s.shawl * side - 0.012 * s.wind))); } /* the hems of her shawl: left behind by her body only, and they give far less than her hair */ M[12] = mul(body, rot(sw(1), P.swL)); M[13] = mul(body, rot(sw(-1), P.swR));
    var hc = Math.cos(s.headRot), hs = Math.sin(s.headRot), rest = S.rest, pos = S.pos;
    for (i = 0; i < NV; i++) { var x = rest[2 * i], y = rest[2 * i + 1], w = R.w[i], X = 0, Y = 0; for (j = 0; j < w.length; j++) { var m2 = M[w[j][0]], q = w[j][1]; X += q * (m2[0] * x + m2[2] * y + m2[4]); Y += q * (m2[1] * x + m2[3] * y + m2[5]); }
      var f = R.face[i], cc = R.chest[i]; pos[2 * i] = X + f * (s.faceX * hc - s.faceY * hs) + cc * (x - P.chest[0]) * 0.02 * s.breath; pos[2 * i + 1] = Y + f * (s.faceX * hs + s.faceY * hc) - cc * 12 * s.breath; }
    var kx = BOX[2] / R.W; gl.useProgram(prog); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform4f(uV, BOX[0] / CW, BOX[1] / CH, kx / CW, kx / CH); gl.uniform1f(uA, 1);
    var hb = R.hbox, hm = mul(tr(s.bodyX, s.bodyY * 0.7), sc(1 + s.zoom, 1 + s.zoom, [540, 1100])), cn = [[hb[0], hb[1]], [hb[2], hb[1]], [hb[2], hb[3]], [hb[0], hb[1]], [hb[2], hb[3]], [hb[0], hb[3]]].map(function (p2) { return [hm[0] * p2[0] + hm[2] * p2[1] + hm[4], hm[1] * p2[0] + hm[3] * p2[1] + hm[5]]; }), flat = new Float32Array(12); cn.forEach(function (p2, k) { flat[2 * k] = p2[0]; flat[2 * k + 1] = p2[1]; });
    gl.bindTexture(gl.TEXTURE_2D, S.halo); gl.bindBuffer(gl.ARRAY_BUFFER, bufQP); gl.bufferData(gl.ARRAY_BUFFER, flat, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, bufQT); gl.enableVertexAttribArray(aT); gl.vertexAttribPointer(aT, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 6); // her halo, behind her
    gl.bindTexture(gl.TEXTURE_2D, S.fig); gl.bindBuffer(gl.ARRAY_BUFFER, S.bufP); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, S.bufT); gl.vertexAttribPointer(aT, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, S.bufI); gl.drawElements(gl.TRIANGLES, R.tris.length, gl.UNSIGNED_SHORT, 0); // and she herself
    var mp = M[2], mx = P.mirror[0], my = P.mirror[1];
    return { cv: cv, box: BOX, W: R.W, H: R.H, s: s, n: S.gl.length, pt: function (k) { var g2 = S.gl[k]; return [pos[2 * g2[0]] + g2[1], pos[2 * g2[0] + 1] + g2[2]]; }, mirror: [mp[0] * mx + mp[2] * my + mp[4], mp[1] * mx + mp[3] * my + mp[5]], halo: R.halo };
  }
  root.TSRig = { NF: NF, DPS: DPS, SILL: SILL, has: function (who) { return !!(DATA[who] && IDLE[who]); }, want: want, ready: function (who) { var S = ST[who]; return !!(S && S.ready && !S.dead); }, frame: frame, sig: sig, drawings: drawings };
})(typeof window !== 'undefined' ? window : this);
