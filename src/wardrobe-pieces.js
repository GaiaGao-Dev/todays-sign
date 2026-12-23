/* Today's Sign: the pieces of clothing (see wardrobe.js for the hand that draws them). Each is drawn from its own neck or waist at 0,0, in one measure for all: from the
   middle to the end of a shoulder is about 80. C: { main, line (what it is lined with, or its second colour), trim: [three colours of the ornament] }, names of dyes. BOX: how
   far each reaches from its 0,0, for whoever lays them out. No figure and no face: clothes laid flat, as one puts them out for the morning. */
(function (root) {
  'use strict';
  var W = root.TSWardrobe, PI = Math.PI, TAU = PI * 2, D = W.DYE, X = W.TEX, panel = W.panel, line = W.line, stud = W.stud, seam = W.seam, withOrn = W.withOrn, border = W.border, scales = W.scales, join = W.join, sown = W.sown, PIECE = W.PIECE, BOX = W.BOX;
  function mir(d) { var i = 0; return d.replace(/-?\d+(?:\.\d+)?/g, function (n) { return i++ % 2 ? n : String(-n); }); } // the other side of a thing that has two
  function mirF(f) { return f.map(function (a) { return a.map(function (v, i) { return i > 1 && i % 2 === 0 ? -v : v; }); }); }
  function mid(c) { return D[c][1]; }
  function trimOf(C) { return [mid(C.trim[0]), mid(C.trim[1]), mid(C.trim[2])]; }
  function at(M, x, y, rot, sc) { return M.multiply(new DOMMatrix().translate(x, y).rotate(rot || 0).scale(sc || 1)); }
  function twice(S, M, d, o, f) { [0, 1].forEach(function (i) { var q = {}; for (var k in o) q[k] = o[k]; q.d = i ? mir(d) : d; q.folds = i ? mirF(f || []) : f; if (o.orn) withOrn(q, o.orn(i)); panel(S, M, q); }); }
  var FELT = X.wool(0.16);

  /* ---------- long coats ---------- */
  var SLEEVE = 'M-80 23 C-103 32 -113 60 -118 96 C-124 140 -134 190 -139 234 L-105 243 C-99 204 -88 160 -80 124 C-76 96 -74 56 -80 23 Z', SLEEVE_F = [[7, 5, -88, 40, -104, 90, -112, 150, -122, 226], [5, -4.5, -116, 116, -102, 128, -86, 126], [5, 4, -120, 134, -104, 146, -88, 146], [5, -4, -124, 158, -110, 164, -94, 158], [4, 3.4, -126, 190, -114, 200, -100, 196]], CUFF = 'M-139.6 226 L-103.4 235 L-107 259 L-144 250 Z';
  var LAP = 'M-26 -4 C-38 14 -52 36 -60 62 L-41 68 L-49 84 C-37 118 -18 152 3 176 C-4 126 -14 62 -21 2 Z', COLLAR = 'M-29 -11 C-16 -22 16 -22 29 -11 C40 6 54 28 62 58 L42 67 C35 42 24 16 14 4 C6 -3 -6 -3 -14 4 C-24 16 -35 42 -42 67 L-62 58 C-54 28 -40 6 -29 -11 Z';
  function belted(S, M, C, o) { // o: trench or not
    var T = trimOf(C), m = D[C.main];
    panel(S, M, withOrn({ d: 'M-27 -8 C-14 -15 14 -15 27 -8 L40 30 L44 396 C20 402 -20 402 -44 396 L-40 30 Z', dye: D[C.line], puff: [8, 4], folds: [[10, -7, 0, 0, 0, 120, 2, 396], [8, 5, -16, 190, -20, 396], [8, 5, 18, 190, 22, 396]] }, o.trench ? W.drops(-52, -18, 52, 400, 13, [T[1], T[2], T[0]]) : scales(-52, -18, 52, 400, 9.5, [T[0], T[1], mid(C.line), T[2]]))); // the lining
    twice(S, M, SLEEVE, { dye: m, puff: [15, 13], tex: FELT }, SLEEVE_F);
    if (o.trench) { twice(S, M, 'M-140 222 L-102 231 L-104 243 L-142 234 Z', { dye: m, puff: [4, 5], tex: FELT }); [-1, 1].forEach(function (s) { panel(S, M, { d: 'M' + s * 127 + ' 223 L' + s * 118 + ' 225 L' + s * 119 + ' 243 L' + s * 129 + ' 240 Z', dye: D.gold, puff: [3, 3], gloss: 0.6, edge: 0.8 }); }); }
    else twice(S, M, CUFF, { dye: m, puff: [7, 5], orn: function (i) { return border(i ? [105.4, 247, 141.4, 238] : [-141.4, 238, -105.4, 247], 16, i ? 5 : 3, T); } });
    var bodyL = 'M-27 -8 C-42 2 -62 11 -80 23 C-76 52 -75 88 -79 118 C-77 148 -71 172 -71 196 C-76 258 -94 330 -104 394 C-78 404 -46 409 -20 406 C-17 332 -5 252 5 178 C-2 120 -14 60 -27 -8 Z';
    var foL = [[9, 8, -62, 208, -72, 300, -88, 396], [7, -6, -54, 206, -58, 300, -68, 400], [9, 8, -42, 206, -46, 300, -52, 402], [6, -5, -32, 206, -34, 300, -38, 404], [7, 5, -72, 120, -58, 150, -50, 188], [6, -5, -78, 104, -62, 130, -58, 186], [6, 4, -40, 130, -36, 186], [6, 4, -70, 34, -62, 70, -64, 104]];
    twice(S, M, bodyL, { dye: m, puff: [13, 10], tex: FELT, orn: function (i) {
      if (o.trench) return {}; var s = i ? 1 : -1;
      return join(border(i ? [37, 398, 52, 399, 78, 394, 101, 385] : [-101, 385, -78, 394, -50, 399, -34, 398], 13, i ? 7 : 2, T), border([s * 6.5, 214, s * 12.5, 270, s * 21, 336, s * 29, 404], 15, i ? 4 : 1, T)); } }, foL);
    twice(S, M, 'M-66 236 L-49 279 L-43 276 L-60 233 Z', { dye: m, puff: [3, 3], edge: 1.1 }); // the pockets
    if (o.trench) { twice(S, M, 'M-78 24 C-72 60 -62 98 -48 120 C-34 118 -22 112 -12 104 C-18 70 -24 30 -27 -6 C-42 2 -62 11 -78 24 Z', { dye: m, puff: [6, 6], tex: FELT }, [[7, 5, -66, 30, -48, 80, -40, 112]]); twice(S, M, 'M-80 22 L-44 2 L-39 9 L-74 30 Z', { dye: m, puff: [3, 4], edge: 1.1 }); stud(S, M, -47, 9, 3); stud(S, M, 47, 9, 3); }
    twice(S, M, LAP, { dye: m, puff: [9, 8], tex: FELT }, [[7, 5, -36, 30, -34, 90, -10, 156]]);
    panel(S, M, { d: COLLAR, dye: m, puff: [8, 8], tex: FELT });
    panel(S, M, { d: 'M-73 188 C-40 196 40 196 73 188 L73 206 C40 214 -40 214 -73 206 Z', dye: m, puff: [7, 7], shade: 1.2 }); line(S, M, 'M-72 193 C-40 201 40 201 72 193 M-72 201 C-40 209 40 209 72 201', 0.7, 0.8);
    if (o.trench) { panel(S, M, { d: 'M12 200 C20 214 30 236 32 262 L19 266 C16 240 10 220 2 206 Z', dye: m, puff: [4, 5] }); [118, 150].forEach(function (y) { stud(S, M, -30, y, 4.8); stud(S, M, 30, y, 4.8); }); [232, 262].forEach(function (y) { stud(S, M, -38, y, 4.8); stud(S, M, 38, y, 4.8); }); }
    else { stud(S, M, -24, 162, 4.8); stud(S, M, 22, 162, 4.8); stud(S, M, -28, 134, 4.8); stud(S, M, 27, 134, 4.8); }
    panel(S, M, { d: 'M-13 187 L13 187 L13 214 L-13 214 Z M-7 193 L-7 208 L7 208 L7 193 Z', dye: D.gold, puff: [4, 5], gloss: 0.7 }); // its buckle
  }
  PIECE.coat = function (S, M, C) { belted(S, M, C, {}); }; BOX.coat = [-144, -22, 144, 408];
  PIECE.trench = function (S, M, C) { belted(S, M, C, { trench: true }); }; BOX.trench = [-144, -22, 144, 408];

  /* ---------- a short quilted jacket ---------- */
  PIECE.puffer = function (S, M, C) {
    var m = D[C.main], T = trimOf(C), q = 25, k, y, sl = 'M-76 26 C-108 26 -122 62 -128 104 C-134 142 -140 176 -141 206 C-130 214 -112 215 -101 209 C-96 180 -90 150 -82 124 C-74 96 -70 56 -76 26 Z', body = 'M-34 4 C-48 10 -64 16 -78 25 C-76 60 -78 90 -84 122 C-88 160 -88 196 -84 226 C-60 236 -24 238 4 236 L4 6 C-10 14 -24 12 -34 4 Z';
    twice(S, M, sl, { dye: m, puff: [17, 15], gloss: 0.42, tex: X.quilt(8, q, 9, 0.0011) }, [[6, -4, -122, 92, -104, 100, -84, 98], [5, 4, -128, 130, -110, 138, -90, 134]]);
    twice(S, M, 'M-141.6 198 C-130 206 -112 207 -100.6 201 L-101 220 C-112 226 -130 225 -141 217 Z', { dye: D[C.line], puff: [6, 5], tex: X.rib(4.4, 1.6) });
    twice(S, M, body, { dye: m, puff: [16, 13], gloss: 0.42, tex: X.quilt(10, q + 3, 10, 0.0007) }, [[7, 4, -60, 50, -62, 130, -60, 220], [6, -3, -34, 40, -32, 130, -34, 226]]);
    for (k = 1; k < 8; k++) { y = 10 + 28 * k; var e = 78 + k * 1.2; if (y < 216) line(S, M, 'M' + -e + ' ' + (y + 5) + ' C-52 ' + (y + 2) + ' -20 ' + y + ' -5 ' + y + ' M5 ' + y + ' C20 ' + y + ' 52 ' + (y + 2) + ' ' + e + ' ' + (y + 5), 0.8, 0.7); }
    panel(S, M, withOrn({ d: 'M-85 218 C-56 228 -24 230 0 230 C24 230 56 228 85 218 L85 238 C56 248 24 250 0 250 C-24 250 -56 248 -85 238 Z', dye: m, puff: [6, 6] }, border([-84, 228, -40, 238, 0, 240, 40, 238, 84, 228], 16, 2, T)));
    panel(S, M, { d: 'M-36 -26 C-14 -38 14 -38 36 -26 L38 -6 L-38 -6 Z', dye: [D[C.line][0], D[C.line][0], D[C.line][1]], puff: [4, 3] });
    panel(S, M, { d: 'M-37 -25 C-20 -14 20 -14 37 -25 C40 -10 42 2 42 14 C22 28 -22 28 -42 14 C-42 2 -40 -10 -37 -25 Z', dye: m, puff: [11, 12], gloss: 0.42 }); line(S, M, 'M-41 -4 C-20 9 20 9 41 -4', 0.8, 0.7);
    panel(S, M, { d: 'M-4 -13 L4 -13 L4 248 L-4 248 Z', dye: D.gold, puff: [2, 3], gloss: 0.5, tex: function (x, yy) { return 1.3 * Math.abs(Math.sin(yy * 0.9)); }, edge: 0.9 }); panel(S, M, { d: 'M-3.6 24 L3.6 24 L5 46 L-5 46 Z', dye: D.gold, puff: [2, 3], edge: 0.8 });
    twice(S, M, 'M-62 160 L-34 184 L-38 189 L-66 166 Z', { dye: D.gold, puff: [2, 3], edge: 0.7 });
  }; BOX.puffer = [-142, -36, 142, 250];

  /* ---------- jackets with lapels: a blazer, and a leather one zipped on the slant ---------- */
  PIECE.blazer = function (S, M, C) {
    var m = D[C.main], T = trimOf(C), sl = 'M-78 22 C-100 31 -109 58 -113 94 C-118 134 -127 176 -131 216 L-99 224 C-94 190 -84 152 -77 120 C-73 92 -72 54 -78 22 Z', f = [[7, 5, -86, 38, -100, 90, -106, 140, -116, 212], [5, -4, -111, 112, -98, 122, -82, 120], [5, 3.6, -115, 128, -100, 138, -84, 138], [4, -3.4, -118, 150, -106, 156, -90, 150]];
    panel(S, M, withOrn({ d: 'M-24 -8 C-12 -14 12 -14 24 -8 L30 40 L10 176 L-10 176 L-30 40 Z', dye: D[C.line], puff: [6, 3] }, scales(-34, -16, 34, 180, 9.5, [T[0], T[1], mid(C.line), T[2]])));
    twice(S, M, sl, { dye: m, puff: [14, 12], tex: FELT }, f); [[-112, 211, -114, 202, -116, 193], [112, 211, 114, 202, 116, 193]].forEach(function (p) { for (var i = 0; i < 6; i += 2) stud(S, M, p[i], p[i + 1], 2.6); });
    twice(S, M, 'M-25 -8 C-40 2 -60 10 -78 22 C-74 50 -73 84 -77 114 C-75 142 -69 162 -69 182 C-71 206 -76 232 -80 256 C-58 266 -24 268 2 256 C8 232 9 206 6 170 C-2 118 -14 60 -25 -8 Z', { dye: m, puff: [13, 10], tex: FELT }, [[8, 6, -58, 180, -62, 220, -66, 256], [6, -5, -44, 176, -46, 220, -46, 260], [7, 5, -70, 116, -56, 146, -46, 180], [6, -4.4, -76, 104, -60, 128, -54, 176], [6, 4, -68, 34, -60, 70, -62, 104], [5, 3.4, -28, 180, -28, 260]]);
    twice(S, M, 'M-70 196 L-32 200 L-32 214 L-71 210 Z', { dye: m, puff: [4, 5], edge: 1.2, orn: function (i) { return border(i ? [32, 207, 70, 203] : [-70, 203, -32, 207], 11, i ? 2 : 5, T); } });
    twice(S, M, 'M-25 -4 C-36 14 -50 34 -58 58 L-40 64 L-48 79 C-36 112 -17 146 4 170 C-4 122 -13 60 -20 2 Z', { dye: m, puff: [9, 8], tex: FELT }, [[7, 5, -35, 28, -33, 86, -9, 150]]);
    panel(S, M, { d: 'M-27 -10 C-15 -20 15 -20 27 -10 C38 6 51 27 59 54 L40 63 C33 40 23 15 13 4 C6 -2 -6 -2 -13 4 C-23 15 -33 40 -40 63 L-59 54 C-51 27 -38 6 -27 -10 Z', dye: m, puff: [8, 8], tex: FELT });
    panel(S, M, { d: 'M33 96 L37 80 L44 90 L52 79 L57 96 Z', dye: D[C.trim[1]], puff: [3, 4], edge: 0.9 }); line(S, M, 'M32 96 L58 96', 1.2, 0.9);
    stud(S, M, 1, 176, 5.4); stud(S, M, 2, 208, 5.4);
  }; BOX.blazer = [-132, -20, 132, 266];
  PIECE.biker = function (S, M, C) {
    var m = D[C.main], T = trimOf(C), L = { dye: m, puff: [13, 13], gloss: 0.9, grain: 0.13 }, sl = 'M-78 22 C-101 30 -111 58 -115 94 C-120 132 -128 166 -131 200 L-98 208 C-94 178 -85 146 -78 118 C-74 90 -72 54 -78 22 Z', f = [[7, 5, -88, 38, -102, 90, -108, 140, -116, 200], [5, -5, -113, 106, -99, 118, -83, 116], [5, 5, -116, 122, -101, 134, -84, 132], [4, -4, -120, 144, -106, 152, -90, 146], [4, 4, -122, 158, -108, 166, -92, 162]], teeth = function (x, y) { return 1.1 * Math.abs(Math.sin(y * 0.9)); };
    function leather(q) { for (var k in L) if (!(k in q)) q[k] = L[k]; return q; }
    panel(S, M, withOrn({ d: 'M-24 -8 C-12 -14 12 -14 24 -8 L34 60 L20 120 L-30 120 L-34 60 Z', dye: D[C.line], puff: [6, 3] }, scales(-36, -16, 36, 124, 9.5, [T[0], T[1], mid(C.line), T[2]])));
    twice(S, M, sl, L, f); twice(S, M, 'M-122 160 L-116 161 L-124 205 L-130 203 Z', { dye: D.gold, puff: [2, 3], edge: 0.7, tex: teeth });
    panel(S, M, leather({ d: 'M25 -8 C40 2 60 10 78 22 C74 50 73 82 77 110 C75 138 72 160 74 184 C50 192 20 194 -4 192 C0 130 8 60 25 -8 Z', folds: [[7, 5, 56, 60, 50, 120, 52, 186], [6, -4, 40, 80, 34, 130, 34, 188]] }));
    panel(S, M, leather({ d: 'M-25 -8 C-40 2 -60 10 -78 22 C-74 50 -73 82 -77 110 C-75 138 -72 160 -74 184 C-46 192 -10 195 14 193 C18 140 26 92 40 60 C20 40 -8 20 -25 -8 Z', folds: [[7, 5, -58, 60, -52, 120, -54, 186], [6, -4, -40, 90, -36, 130, -36, 188], [6, 4, -8, 110, -8, 190]] }));
    line(S, M, 'M39 62 C26 92 18 140 13.6 192', 3.2); line(S, M, 'M33 62 C20 92 12 140 7.6 192', 0.7, 0.7);
    twice(S, M, 'M-25 -6 C-40 12 -54 30 -64 56 L-46 66 L-52 80 C-38 92 -16 90 0 74 C-8 48 -16 24 -20 2 Z', L, [[6, 5, -40, 30, -34, 60, -20, 80]]); stud(S, M, -50, 71, 2.6); stud(S, M, 50, 71, 2.6);
    panel(S, M, leather({ d: 'M-27 -11 C-15 -21 15 -21 27 -11 C38 5 50 24 60 48 L42 58 C34 36 23 14 13 3 C6 -3 -6 -3 -13 3 C-23 14 -34 36 -42 58 L-60 48 C-50 24 -38 5 -27 -11 Z', puff: [8, 8] })); stud(S, M, -53, 46, 2.4); stud(S, M, 53, 46, 2.4);
    twice(S, M, 'M-68 126 L-38 146 L-41 151 L-71 131 Z', { dye: D.gold, puff: [2, 3], edge: 0.7 });
    panel(S, M, leather({ d: 'M-76 178 C-40 188 40 188 76 178 L77 197 C40 208 -40 208 -77 197 Z', puff: [6, 7] })); [-46, -14, 46].forEach(function (x) { panel(S, M, leather({ d: 'M' + (x - 5) + ' 178 L' + (x + 5) + ' 178 L' + (x + 5) + ' 208 L' + (x - 5) + ' 208 Z', puff: [3, 3], edge: 0.9 })); });
    panel(S, M, { d: 'M14 180 L38 180 L38 208 L14 208 Z M20 186 L20 202 L32 202 L32 186 Z', dye: D.gold, puff: [4, 5], gloss: 0.7, edge: 1 });
  }; BOX.biker = [-132, -21, 132, 208];

  /* ---------- knits: a cardigan, a roll-neck, a thick cabled one ---------- */
  function ribs(S, M, d, dye, p, a, flare) { panel(S, M, { d: d, dye: dye, puff: [7, 6], tex: X.rib(p || 5.6, a || 2, flare) }); }
  PIECE.cardigan = function (S, M, C) {
    var m = D[C.main], T = trimOf(C), K = X.knit(7, 6, 1.7), sl = 'M-76 24 C-100 34 -110 62 -114 96 C-118 134 -124 170 -125 204 L-94 208 C-90 178 -82 146 -75 114 C-72 88 -72 52 -76 24 Z', f = [[7, 5, -86, 42, -100, 94, -108, 192], [5, -4, -111, 112, -96, 122, -80, 118], [5, 3.6, -114, 130, -98, 140, -84, 138], [5, -3.4, -116, 156, -102, 162, -88, 156]];
    panel(S, M, withOrn({ d: 'M-26 -6 C-12 -12 12 -12 26 -6 L34 60 L10 150 L-10 150 L-34 60 Z', dye: D[C.line], puff: [6, 3] }, scales(-36, -14, 36, 150, 9.5, [T[0], T[1], mid(C.line), T[2]])));
    twice(S, M, sl, { dye: m, puff: [14, 12], tex: K }, f); twice(S, M, 'M-125.4 190 L-91.8 195 L-93 219 L-126 215 Z', { dye: m, puff: [6, 5], tex: X.rib(5, 1.9) });
    twice(S, M, 'M-30 -4 C-44 6 -60 14 -76 24 C-73 56 -74 88 -76 116 C-75 152 -76 190 -77 222 C-52 232 -22 234 -1 232 L1 150 C-10 112 -22 60 -30 -4 Z', { dye: m, puff: [13, 11], tex: K }, [[8, 5, -60, 116, -54, 160, -56, 222], [7, -5, -42, 120, -38, 170, -38, 226], [7, 5, -26, 140, -24, 226], [6, 4, -66, 36, -58, 72, -60, 104]]);
    twice(S, M, 'M-77.6 212 C-52 222 -22 224 0 222 L0 242 C-22 244 -52 242 -78 232 Z', { dye: m, puff: [6, 6], tex: X.rib(5.4, 2) });
    twice(S, M, 'M-68 160 L-34 164 L-34 204 L-69 200 Z', { dye: m, puff: [6, 6], tex: K, orn: function (i) { return border(i ? [34, 171, 68, 167] : [-68, 167, -34, 171], 13, i ? 3 : 1, T); } });
    panel(S, M, { d: 'M-30 -6 C-24 48 -10 108 3 146 L3 242 L-9 242 L-9 150 C-24 110 -38 52 -40 2 Z', dye: m, puff: [5, 6], tex: X.rib(4.4, 1.5) }); panel(S, M, { d: 'M30 -6 C24 48 10 108 -3 146 L-3 242 L9 242 L9 150 C24 110 38 52 40 2 Z', dye: m, puff: [5, 6], tex: X.rib(4.4, 1.5) });
    [156, 180, 204, 228].forEach(function (y) { stud(S, M, 3, y, 4.2); });
  }; BOX.cardigan = [-126, -10, 126, 244];
  PIECE.rollneck = function (S, M, C) {
    var m = D[C.main], sl = 'M-70 25 C-90 34 -98 62 -101 94 C-105 130 -109 164 -110 194 L-83 198 C-80 168 -72 138 -66 108 C-66 80 -67 50 -70 25 Z', T = X.rib(5.2, 1.5), T2 = X.rib(6.4, 2.2);
    twice(S, M, sl, { dye: m, puff: [12, 10], tex: T }, [[6, 5, -78, 40, -88, 90, -96, 186], [4, -4, -100, 104, -86, 112, -72, 108], [4, 3.4, -103, 126, -90, 134, -76, 130], [4, -3, -105, 150, -92, 156, -80, 150]]);
    twice(S, M, 'M-110.6 182 L-82 186 L-83 209 L-111 205 Z', { dye: m, puff: [6, 5], tex: X.rib(4.2, 1.7) });
    panel(S, M, { d: 'M-30 6 C-44 12 -58 16 -70 25 C-67 60 -68 90 -66 114 C-64 150 -66 176 -68 200 C-40 208 40 208 68 200 C66 176 64 150 66 114 C68 90 67 60 70 25 C58 16 44 12 30 6 C16 14 -16 14 -30 6 Z', dye: m, puff: [13, 11], folds: [[8, -5, -58, 100, -40, 124, -34, 196], [8, 5, -48, 70, -26, 130, -20, 198], [8, -5, 58, 100, 42, 124, 36, 196], [8, 5, 48, 70, 28, 130, 22, 198], [7, 4, -50, 30, -30, 60, 0, 74, 30, 60, 50, 30], [7, -3.6, -44, 24, -26, 44, 0, 54, 26, 44, 44, 24]], tex: T });
    ribs(S, M, 'M-68.4 187 C-40 195 40 195 68.4 187 L69 211 C40 220 -40 220 -69 211 Z', m, 4.4, 1.9);
    panel(S, M, { d: 'M-25 -34 C-12 -42 12 -42 25 -34 L25 -12 L-25 -12 Z', dye: [m[0], m[0], m[1]], puff: [4, 2], tex: T2 });
    panel(S, M, { d: 'M-26 -33 C-12 -24 12 -24 26 -33 C28 -18 31 -4 33 10 C16 22 -16 22 -33 10 C-31 -4 -28 -18 -26 -33 Z', dye: m, puff: [8, 9], folds: [[4, 3, -26, -4, 0, 5, 26, -4]], tex: T2 });
  }; BOX.rollneck = [-111, -40, 111, 217];
  PIECE.knit = function (S, M, C) {
    var m = D[C.main], K = X.knit(8, 6.6, 1.5), cab = [], i, s; // cables: two strands going over and under
    [-40, 0, 40].forEach(function (x) { for (s = -1; s < 2; s += 2) { var f = [4.6, 6.4]; for (i = 0; i <= 18; i++) f.push(x + s * 7.4 * Math.sin(i * PI / 3 + (x ? 0 : 0.6)), 30 + i * 9.6); cab.push(f); } cab.push([2.6, -4.4, x - 15, 34, x - 15, 200]); cab.push([2.6, -4.4, x + 15, 34, x + 15, 200]); });
    var sl = 'M-80 34 C-104 42 -114 70 -118 102 C-122 138 -126 168 -127 196 L-94 201 C-91 176 -84 150 -76 124 C-75 96 -77 62 -80 34 Z';
    twice(S, M, sl, { dye: m, puff: [15, 14], tex: K }, [[7, 5, -90, 50, -104, 100, -110, 186], [5, -4.6, -115, 116, -100, 126, -82, 122], [5, 4, -118, 136, -102, 146, -84, 142], [5, -4, -120, 162, -104, 168, -90, 160]]);
    twice(S, M, 'M-128 184 L-91 189 L-93 215 L-127 210 Z', { dye: m, puff: [7, 6], tex: X.rib(6.4, 2.4) });
    panel(S, M, { d: 'M-36 4 C-52 12 -68 22 -80 34 C-76 66 -78 96 -76 122 C-76 152 -78 176 -80 198 C-44 208 44 208 80 198 C78 176 76 152 76 122 C78 96 76 66 80 34 C68 22 52 12 36 4 C20 18 -20 18 -36 4 Z', dye: m, puff: [14, 12], folds: cab, tex: K });
    ribs(S, M, 'M-80.4 184 C-44 194 44 194 80.4 184 L79 212 C44 222 -44 222 -79 212 Z', m, 6.8, 2.6);
    panel(S, M, { d: 'M-34 0 C-16 -8 16 -8 34 0 L30 14 L-30 14 Z', dye: [m[0], m[0], m[1]], puff: [3, 2] });
    ribs(S, M, 'M-38 2 C-22 -12 22 -12 38 2 C22 24 -22 24 -38 2 Z M-27 1 C-15 12 15 12 27 1 C15 -5 -15 -5 -27 1 Z', m, 6.4, 2.2);
  }; BOX.knit = [-128, -10, 128, 220];

  /* ---------- a shirt, a tee, a hooded one, and what one wears at home ---------- */
  PIECE.shirt = function (S, M, C) {
    var m = D[C.main], T = trimOf(C), sl = 'M-72 22 C-94 30 -103 58 -106 92 C-110 132 -118 168 -120 200 L-92 205 C-88 174 -78 142 -70 112 C-68 86 -68 52 -72 22 Z';
    twice(S, M, sl, { dye: m, puff: [12, 11], grain: 0.1, gloss: 0.15 }, [[5, 6, -80, 34, -92, 86, -102, 194], [4, -5.4, -104, 100, -90, 112, -74, 108], [4, 5, -107, 116, -92, 126, -76, 124], [4, -5, -110, 136, -96, 146, -80, 140], [4, 4.6, -112, 154, -98, 162, -84, 156], [4, -4, -114, 176, -102, 180, -90, 174]]);
    twice(S, M, 'M-121 190 L-90 195 L-91 219 L-122 214 Z', { dye: m, puff: [5, 5], grain: 0.1 }); stud(S, M, -98, 207, 2.4); stud(S, M, 98, 207, 2.4);
    panel(S, M, { d: 'M-28 2 C-44 9 -60 14 -72 22 C-69 56 -70 86 -68 112 C-66 148 -68 180 -70 210 C-60 232 -30 240 0 226 C30 240 60 232 70 210 C68 180 66 148 68 112 C70 86 69 56 72 22 C60 14 44 9 28 2 C14 14 -14 14 -28 2 Z', dye: m, puff: [12, 9], grain: 0.1, gloss: 0.15, folds: [[6, 6, -60, 96, -44, 130, -40, 212], [5, -5, -66, 90, -52, 126, -50, 214], [6, 6, -26, 60, -22, 140, -24, 222], [5, -5, -14, 70, -13, 222], [6, 6, 58, 100, 44, 136, 42, 212], [5, -5, 30, 70, 28, 150, 28, 224], [5, 5, 16, 90, 16, 222], [6, 4.4, -52, 24, -40, 50, -44, 86], [6, 4.4, 52, 24, 40, 50, 44, 86]] });
    panel(S, M, { d: 'M-7 10 L7 10 L7 229 L-7 229 Z', dye: m, puff: [3, 4], grain: 0.08, edge: 1 }); [34, 62, 90, 118, 146, 174, 202].forEach(function (y) { stud(S, M, 0, y, 2.9); });
    panel(S, M, withOrn({ d: 'M22 66 L52 64 L52 96 L37 104 L22 98 Z', dye: m, puff: [3, 4], grain: 0.1, edge: 1.1 }, border([22, 71.5, 52, 69.5], 10, 2, T)));
    panel(S, M, { d: 'M-26 -13 C-12 -19 12 -19 26 -13 L22 6 L-22 6 Z', dye: [m[0], m[0], m[1]], puff: [4, 2] });
    twice(S, M, 'M-27 -14 C-30 -4 -33 6 -35 17 L-14 32 C-10 24 -4 14 0 9 C-12 6 -22 -2 -27 -14 Z', { dye: m, puff: [6, 7], grain: 0.1 });
  }; BOX.shirt = [-122, -18, 122, 236];
  PIECE.tee = function (S, M, C) {
    var m = D[C.main], T = trimOf(C);
    twice(S, M, 'M-70 22 C-90 30 -106 54 -116 86 L-82 102 C-78 88 -73 74 -68 62 Z', { dye: m, puff: [11, 10], grain: 0.12 }, [[5, 5, -80, 34, -96, 62, -100, 90], [4, -4, -76, 50, -84, 70, -88, 94]]);
    panel(S, M, withOrn({ d: 'M-32 3 C-46 10 -60 14 -70 22 C-70 54 -71 80 -68 104 C-67 142 -68 178 -70 208 C-40 217 40 217 70 208 C68 178 67 142 68 104 C71 80 70 54 70 22 C60 14 46 10 32 3 C18 24 -18 24 -32 3 Z', dye: m, puff: [13, 10], grain: 0.12, folds: [[7, 5, -56, 110, -42, 150, -38, 208], [6, -5, -44, 90, -30, 150, -26, 210], [7, 5, 56, 110, 44, 150, 40, 208], [6, -5, 46, 96, 32, 150, 28, 210], [6, 4, -58, 30, -40, 50, -44, 86], [6, 4, 58, 30, 40, 50, 44, 86], [6, 4, -10, 130, -8, 210], [5, -4, 6, 120, 8, 210]] }, W.sunburst(0, 86, 30, T)));
    panel(S, M, { d: 'M-29 1 C-14 -5 14 -5 29 1 L25 12 L-25 12 Z', dye: [m[0], m[0], m[1]], puff: [3, 2] }); panel(S, M, { d: 'M-34 1 C-18 -9 18 -9 34 1 C20 28 -20 28 -34 1 Z M-26 1 C-15 17 15 17 26 1 C14 -4 -14 -4 -26 1 Z', dye: m, puff: [4, 4], tex: X.rib(4, 1), edge: 1.1 });
    line(S, M, 'M-114 81 L-81 96 M114 81 L81 96 M-69 202 C-40 211 40 211 69 202', 0.7, 0.7);
  }; BOX.tee = [-117, -7, 117, 216];
  PIECE.hoodie = function (S, M, C) {
    var m = D[C.main], T = trimOf(C);
    panel(S, M, { d: 'M-38 12 C-54 -6 -52 -48 -26 -62 C-10 -70 10 -70 26 -62 C52 -48 54 -6 38 12 C20 26 -20 26 -38 12 Z', dye: m, puff: [14, 14], folds: [[6, 5, -40, -20, -30, -46, 0, -56, 30, -46, 40, -20], [5, -4, -34, -10, -22, -34, 0, -42, 22, -34, 34, -10]] });
    panel(S, M, withOrn({ d: 'M-26 8 C-34 -8 -28 -36 0 -40 C28 -36 34 -8 26 8 C14 22 -14 22 -26 8 Z', dye: D[C.line], puff: [6, 4] }, scales(-36, -46, 36, 24, 9.5, [T[0], T[1], mid(C.line), T[2]])));
    twice(S, M, 'M-76 26 C-100 34 -110 62 -114 96 C-118 134 -124 166 -125 196 L-92 201 C-88 172 -81 144 -74 116 C-72 88 -73 54 -76 26 Z', { dye: m, puff: [15, 13] }, [[7, 6, -86, 42, -102, 94, -108, 188], [5, -5, -112, 108, -96, 120, -78, 116], [5, 4.4, -115, 128, -98, 138, -80, 136], [5, -4.4, -117, 152, -102, 160, -86, 154]]);
    twice(S, M, 'M-126 184 L-90 189 L-91 212 L-125 207 Z', { dye: m, puff: [6, 6], tex: X.rib(5, 2) });
    panel(S, M, { d: 'M-36 8 C-50 14 -64 18 -76 26 C-73 60 -75 90 -74 114 C-74 146 -76 174 -78 200 C-44 209 44 209 78 200 C76 174 74 146 74 114 C75 90 73 60 76 26 C64 18 50 14 36 8 C24 30 -24 30 -36 8 Z', dye: m, puff: [15, 12], folds: [[8, 5, -62, 106, -48, 140, -50, 200], [7, -5, -50, 90, -36, 128, -36, 150], [8, 5, 62, 106, 48, 140, 50, 200], [7, -5, 50, 90, 38, 128, 38, 150], [7, 4.4, -40, 40, 0, 62, 40, 40]] });
    panel(S, M, withOrn({ d: 'M-34 128 L34 128 L52 164 L48 196 L-48 196 L-52 164 Z', dye: m, puff: [7, 7], folds: [[7, 5, -20, 134, -22, 192], [6, -4, 14, 134, 16, 192]] }, border([-33, 135, 33, 135], 12, 3, T)));
    ribs(S, M, 'M-78.4 188 C-44 198 44 198 78.4 188 L77 212 C44 222 -44 222 -77 212 Z', m, 5.6, 2.2);
    [-1, 1].forEach(function (s) { line(S, M, 'M' + s * 14 + ' 20 C' + s * 18 + ' 44 ' + s * 13 + ' 66 ' + s * 17 + ' 88', 2.6); panel(S, M, { d: 'M' + (s * 17 - 2.6) + ' 86 L' + (s * 17 + 2.6) + ' 86 L' + (s * 17 + 3) + ' 100 L' + (s * 17 - 3) + ' 100 Z', dye: D.gold, puff: [2, 3], edge: 0.7 }); });
  }; BOX.hoodie = [-126, -68, 126, 220];
  PIECE.pyjamas = function (S, M, C) { // a jacket and trousers of one cloth, sown with small moons and stars, edged with cord
    var m = D[C.main], T = trimOf(C), cord = D[C.line], N = at(M, 0, 190, 0, 1), leg = 'M-54 0 C-58 40 -66 100 -72 180 C-54 188 -26 188 -8 182 C-6 140 -3 110 0 78 L0 0 Z';
    twice(S, N, leg, { dye: m, puff: [13, 10], gloss: 0.3, grain: 0.1, orn: function (i) { return W.night(i ? 0 : -74, 0, i ? 74 : 0, 186, i ? 5 : 9); } }, [[8, 7, -36, 20, -40, 90, -46, 180], [6, -6, -24, 40, -26, 110, -30, 182], [6, 5, -58, 40, -62, 110, -64, 178], [5, -5, -6, 82, -22, 80, -40, 60]]);
    twice(S, N, 'M-73 170 C-54 178 -26 178 -7.6 172 L-8 184 C-26 190 -54 190 -73 183 Z', { dye: cord, puff: [4, 4], gloss: 0.3 });
    twice(S, M, 'M-74 24 C-98 32 -112 60 -118 96 C-123 130 -128 156 -130 180 L-92 187 C-88 162 -80 138 -73 114 C-71 88 -71 54 -74 24 Z', { dye: m, puff: [14, 12], gloss: 0.3, grain: 0.1, orn: function (i) { return W.night(i ? 70 : -132, 20, i ? 132 : -70, 190, i ? 15 : 19); } }, [[7, 6, -84, 40, -102, 92, -110, 176], [5, -5, -114, 108, -98, 118, -78, 114], [5, 4.6, -118, 128, -100, 138, -80, 134], [5, -4, -122, 152, -104, 158, -86, 150]]);
    twice(S, M, 'M-130.6 172 L-91 179 L-92 196 L-131 189 Z', { dye: cord, puff: [5, 5], gloss: 0.3 });
    twice(S, M, 'M-28 0 C-44 8 -60 14 -74 24 C-71 58 -73 88 -72 112 C-72 146 -76 180 -80 212 C-54 222 -22 224 4 222 L4 80 C-8 60 -20 30 -28 0 Z', { dye: m, puff: [13, 10], gloss: 0.3, grain: 0.1, orn: function (i) { return W.night(i ? 0 : -80, 10, i ? 80 : 0, 222, i ? 25 : 29); } }, [[8, 6, -60, 108, -56, 160, -62, 214], [6, -6, -44, 100, -40, 160, -44, 218], [7, 6, -26, 110, -24, 170, -24, 220], [6, 4, -62, 34, -52, 66, -56, 98]]);
    panel(S, M, withOrn({ d: 'M22 104 L54 102 L54 138 L22 140 Z', dye: m, puff: [4, 5], gloss: 0.3, edge: 1 }, W.night(20, 100, 56, 142, 3))); line(S, M, 'M22 111 L54 109', 2, 1);
    twice(S, M, 'M-28 -8 C-38 8 -48 26 -54 46 L-34 58 C-24 66 -8 76 2 82 C-8 58 -18 28 -22 2 Z', { dye: cord, puff: [7, 7], gloss: 0.3 }, [[5, 4, -34, 20, -28, 44, -10, 70]]);
    panel(S, M, { d: 'M-29 -10 C-15 -19 15 -19 29 -10 C34 -2 38 6 41 14 L26 22 C20 10 14 4 10 1 C4 -2 -4 -2 -10 1 C-14 4 -20 10 -26 22 L-41 14 C-38 6 -34 -2 -29 -10 Z', dye: cord, puff: [6, 7], gloss: 0.3 });
    line(S, M, 'M0 84 L0 222', 1.4); [104, 136, 168, 200].forEach(function (y) { stud(S, M, 0, y, 4); });
  }; BOX.pyjamas = [-131, -18, 131, 378];

  /* ---------- trousers, a skirt, a slip dress ---------- */
  function trousers(S, M, C, o) {
    var m = D[C.main], T = trimOf(C), F = X.wool(0.1); panel(S, M, { d: 'M-47 -6 C-20 -10 20 -10 47 -6 L46 6 L-46 6 Z', dye: [m[0], m[0], m[1]], puff: [3, 2] });
    twice(S, M, o.leg, { dye: m, puff: [12, 9], tex: o.tex || F, grain: o.grain, orn: o.orn ? function (i) { return o.orn(i, T); } : null }, o.folds);
    if (o.crease) line(S, M, o.crease + ' ' + mir(o.crease), 0.9, 0.85); line(S, M, 'M0 16 L0 92 C-1 98 -8 102 -14 102', 0.8, 0.8);
    if (!o.jean) { seam(S, M, 'M-50 26 C-42 40 -40 52 -42 66 M50 26 C42 40 40 52 42 66', 'rgba(20,8,2,0.5)', 1.6); line(S, M, 'M-51 26 C-43 40 -41 52 -43 66 M51 26 C43 40 41 52 43 66', 0.8, 0.8); }
    panel(S, M, { d: 'M-49.5 -5 C-20 2 20 2 49.5 -5 L50.5 14 C20 21 -20 21 -50.5 14 Z', dye: m, puff: [5, 5], tex: o.tex || F, grain: o.grain });
    (o.jean ? [-36, -14, 36, 14] : [-34, 34]).forEach(function (x) { panel(S, M, { d: 'M' + (x - 3) + ' -4 L' + (x + 3) + ' -4 L' + (x + 3) + ' 19 L' + (x - 3) + ' 19 Z', dye: m, puff: [2, 2], edge: 0.8 }); }); stud(S, M, 0, 8, 4.2);
  }
  PIECE.wide = function (S, M, C) { trousers(S, M, C, { leg: 'M-49 2 C-51 18 -57 44 -61 76 C-69 146 -84 236 -95 322 C-72 331 -40 333 -14 327 C-13 246 -8 166 -2 100 L1 2 Z', crease: 'M-30 22 C-36 110 -46 220 -56 312', folds: [[8, 7, -30, 24, -36, 110, -46, 220, -56, 326], [7, -6, -22, 60, -24, 150, -30, 250, -34, 328], [6, -5, -44, 70, -52, 170, -66, 260, -74, 324], [7, 5, -52, 90, -62, 190, -82, 320], [5, -4.4, -4, 96, -20, 92, -40, 74], [5, 4, -6, 112, -22, 112, -44, 98]], orn: function (i, T) { return border(i ? [15, 318, 42, 323, 70, 321, 93, 313] : [-93, 313, -70, 321, -42, 323, -15, 318], 12, i ? 6 : 3, T); } }); }; BOX.wide = [-95, -10, 95, 332];
  PIECE.straight = function (S, M, C) { trousers(S, M, C, { leg: 'M-49 2 C-52 20 -56 44 -57 74 C-58 150 -60 240 -62 324 C-48 330 -28 331 -12 327 C-11 246 -6 166 -2 100 L1 2 Z', crease: 'M-30 22 C-33 110 -35 220 -37 326', folds: [[7, 6, -30, 24, -33, 110, -35, 220, -37, 328], [6, -5, -20, 60, -20, 150, -22, 250, -23, 328], [6, -5, -46, 70, -48, 170, -50, 324], [5, -4.4, -4, 96, -20, 92, -40, 74], [5, 4, -6, 112, -22, 112, -44, 98], [4, 4, -58, 292, -42, 300, -24, 296], [4, -4, -58, 304, -42, 312, -22, 308]] }); }; BOX.straight = [-62, -10, 62, 330];
  PIECE.jeans = function (S, M, C) {
    var m = D[C.main];
    trousers(S, M, C, { jean: true, tex: X.twill(0.22), grain: 0.16, leg: 'M-49 2 C-53 20 -58 46 -58 76 C-59 150 -63 236 -66 316 C-50 323 -28 324 -10 319 C-10 240 -6 166 -2 100 L1 2 Z', folds: [[8, 5.4, -32, 60, -34, 150, -38, 312], [5, -5, -4, 98, -22, 90, -44, 70], [5, 5, -6, 112, -24, 108, -48, 92], [5, -4, -8, 128, -26, 128, -46, 116], [4, 4.4, -58, 176, -40, 186, -14, 178], [4, -4.4, -58, 188, -40, 198, -14, 190], [4, 4, -60, 204, -42, 212, -16, 206]] });
    var gold = 'rgba(232,180,92,0.95)'; seam(S, M, 'M-49 18 C-46 40 -34 50 -14 50 M49 18 C46 40 34 50 14 50 M-49 14.5 C-44 36 -33 45.6 -14 45.6 M49 14.5 C44 36 33 45.6 14 45.6', gold, 1.1, [3.4, 2]); seam(S, M, 'M-55 50 C-54 150 -59 236 -62 300 M55 50 C54 150 59 236 62 300 M-5 100 C-9 166 -13 240 -13.6 300 M5 100 C9 166 13 240 13.6 300 M7 18 L7 74 C7 82 4 88 0 92', gold, 1.1, [3.4, 2]); seam(S, M, 'M-48 1 C-20 8 20 8 48 1 M-49 10 C-20 17 20 17 49 10', gold, 0.9, [3, 2]);
    [[-46, 20], [-16, 47], [46, 20], [16, 47]].forEach(function (p) { stud(S, M, p[0], p[1], 2); });
    twice(S, M, 'M-65.6 296 C-48 303 -28 304 -10 299 L-9.6 320 C-28 326 -50 325 -66.6 318 Z', { dye: [m[1], m[2], '#F4FAFF'], puff: [5, 5], tex: X.twill(0.2) });
  }; BOX.jeans = [-67, -10, 67, 324];
  PIECE.skirt = function (S, M, C) { // pleats falling to the calf, a mosaic along the foot
    var m = D[C.main], T = trimOf(C), f = [], i; for (i = -5; i <= 5; i++) { f.push([6.4, 9, i * 8, 14, i * 14, 120, i * 20, 268]); if (i < 5) f.push([3.6, -8, i * 8 + 4.6, 14, i * 14 + 7.6, 120, i * 20 + 11, 268]); }
    panel(S, M, { d: 'M-44 -5 C-20 -9 20 -9 44 -5 L44 6 L-44 6 Z', dye: [m[0], m[0], m[1]], puff: [3, 2] });
    panel(S, M, withOrn({ d: 'M-46 6 C-62 60 -88 160 -112 262 C-74 280 -34 286 0 286 C34 286 74 280 112 262 C88 160 62 60 46 6 C20 12 -20 12 -46 6 Z', dye: m, puff: [11, 7], folds: f, gloss: 0.34, grain: 0.1 }, join(sown(-96, 150, 96, 252, 18, 31, T), border([-109, 252, -74, 269, -34, 275, 0, 276, 34, 275, 74, 269, 109, 252], 18, 2, T))));
    panel(S, M, { d: 'M-46 -5 C-20 2 20 2 46 -5 L48 13 C20 20 -20 20 -48 13 Z', dye: m, puff: [5, 5], gloss: 0.3 }); stud(S, M, 34, 5, 3.6);
  }; BOX.skirt = [-112, -9, 112, 286];
  PIECE.slip = function (S, M, C) { // cut on the slant, thin straps, gold sown thicker toward the foot
    var m = D[C.main], T = trimOf(C); line(S, M, 'M-38 42 C-36 14 -32 -10 -27 -30 M38 42 C36 14 32 -10 27 -30', 2.4);
    panel(S, M, { d: 'M-40 40 C-22 56 22 56 40 40 L44 80 L-44 80 Z', dye: [m[0], m[0], m[1]], puff: [4, 2] });
    panel(S, M, withOrn({ d: 'M-39 38 C-28 52 -12 66 0 70 C12 66 28 52 39 38 C46 50 52 62 56 72 C50 100 44 124 46 146 C54 210 82 290 104 364 C68 384 30 390 0 390 C-30 390 -68 384 -104 364 C-82 290 -54 210 -46 146 C-44 124 -50 100 -56 72 C-52 62 -46 50 -39 38 Z', dye: m, puff: [15, 12], gloss: 0.85, grain: 0.05, folds: [[10, 8, -30, 150, -40, 250, -72, 372], [8, -7, -18, 160, -24, 260, -46, 380], [10, 8, -2, 160, -4, 270, -18, 386], [8, -7, 14, 160, 14, 260, 14, 388], [10, 8, 28, 156, 36, 250, 46, 380], [8, -7, 38, 170, 54, 260, 72, 372], [6, 5, -34, 60, -18, 82, 4, 86, 26, 76], [6, -5, -40, 74, -18, 98, 10, 100, 36, 84], [6, 5, -44, 92, -14, 116, 18, 114, 42, 98]] }, join(sown(-86, 236, 86, 350, 20, 41, T), border([-102, 353, -68, 372, -30, 378, 0, 379, 30, 378, 68, 372, 102, 353], 19, 1, T))));
    line(S, M, 'M-37 43 C-27 57 -12 71 0 75 C12 71 27 57 37 43', 1.4); [-26, -13, 0, 13, 26].forEach(function (x) { stud(S, M, x, 75 - Math.abs(x) * 0.62 - Math.max(0, Math.abs(x) - 13) * 0.35, 1.8); });
  }; BOX.slip = [-104, -30, 104, 390];

  /* ---------- shoes, in pairs ---------- */
  function pair(fn, dx, dy, r1, r2) { return function (S, M, C) { fn(S, at(M, -dx, -dy, r1), C); fn(S, at(M, dx, dy, r2), C); }; }
  function boot(S, M, C) {
    panel(S, M, { d: 'M-37 24 L-13 26 C-13 36 -15 47 -17 57 L-37 57 C-37 46 -39 36 -37 24 Z', dye: D[C.sole || 'cocoa'], puff: [5, 5], tex: function (x, y) { return 0.5 * Math.abs(Math.sin(y * 0.8)); } });
    panel(S, M, { d: 'M-15 24 C0 31 16 43 30 48.5 L80 48.5 C84 53 79 57 74 57 L28 57 C12 51 0 41 -15 33 Z', dye: D[C.sole || 'cocoa'], puff: [3, 3], edge: 1.1 });
    panel(S, M, { d: 'M-37 -84 C-20 -90 6 -90 16 -84 C15 -58 16 -40 22 -25 C34 -4 60 12 78 29 C87 38 87 48 80 50 L30 50 C16 45 0 34 -14 28 L-38 26 C-42 0 -39 -44 -37 -84 Z', dye: D[C.main], puff: [13, 13], gloss: 0.85, grain: 0.1, folds: [[5, -4, 20, -26, 4, -16, -16, -18], [5, 4, 26, -16, 8, -6, -12, -6], [4, -3, 30, -8, 14, 4, -6, 6], [8, 5, -24, -70, -26, -20, -22, 18], [6, 4, 44, 8, 60, 22, 74, 38]] });
    var T = trimOf(C); panel(S, M, withOrn({ d: 'M-37.4 -84 C-20 -90.5 6 -90.5 16.2 -84 L16 -69 C4 -75 -20 -75 -37.6 -69 Z', dye: D[C.main], puff: [4, 4], edge: 1.2 }, border([-37, -76.5, -10, -82, 15, -76.5], 12, 2, T)));
    line(S, M, 'M-12 -73 C-10 -40 -11 -10 -14 27', 0.8, 0.75); line(S, M, 'M34 0 C28 16 22 34 30 49', 0.8, 0.75); stud(S, M, -12, -52, 2.6); stud(S, M, -11.4, -38, 2.6); stud(S, M, -11.2, -24, 2.6);
  }
  PIECE.boots = pair(boot, 23, 12, -5, 4); BOX.boots = [-64, -104, 110, 78];
  function loafer(S, M, C) {
    panel(S, M, { d: 'M-52 14 L-24 16 L-26 30 L-52 30 Z', dye: D[C.sole || 'cocoa'], puff: [3, 4] }); panel(S, M, { d: 'M-52 11 C-20 16 20 19 66 18 C72 22 68 28 60 28 L-8 28 C-20 26 -36 22 -52 20 Z', dye: D[C.sole || 'cocoa'], puff: [3, 3], edge: 1.1 });
    panel(S, M, { d: 'M-50 -24 C-40 -28 -28 -26 -20 -22 L-2 -20 L-4 4 L-48 6 Z', dye: [D[C.line][0], D[C.line][0], D[C.line][1]], puff: [4, 3] });
    panel(S, M, { d: 'M-54 -22 C-40 -18 -24 -14 -6 -12 C6 -24 16 -30 28 -28 C46 -18 62 -8 68 6 C72 14 70 20 62 20 C20 20 -20 17 -53 13 C-57 0 -57 -12 -54 -22 Z', dye: D[C.main], puff: [11, 11], gloss: 0.95, grain: 0.08, folds: [[6, 5, 30, -22, 48, -10, 60, 6], [6, -3, -44, -10, -20, 0, 6, 4]] });
    panel(S, M, { d: 'M-2 -14 C8 -26 18 -31 28 -29 C38 -22 44 -16 48 -8 C34 -10 18 -8 6 4 Z', dye: D[C.main], puff: [5, 6], gloss: 0.95, grain: 0.08 }); line(S, M, 'M6 5 C18 -7 34 -9 50 -6', 1.6);
    panel(S, M, { d: 'M-6 -13 C4 -8 16 6 18 19 L30 20 C28 2 16 -16 4 -21 Z', dye: D[C.main], puff: [4, 5], gloss: 0.9 }); panel(S, M, { d: 'M8 -6 L17 -11 L22 -2 L13 4 Z', dye: D.gold, puff: [2, 4], gloss: 0.7, edge: 0.9 });
  }
  PIECE.loafers = pair(loafer, 20, 20, -4, 3); BOX.loafers = [-80, -56, 96, 54];
  function sneaker(S, M, C) {
    panel(S, M, { d: 'M-58 10 C-30 14 30 16 72 12 C80 18 78 30 68 32 L-54 32 C-62 28 -62 16 -58 10 Z', dye: D.ivory, puff: [6, 7] }); line(S, M, 'M-60 21 C-20 25 40 25 77 20', 0.8, 0.8); seam(S, M, 'M-56 28 L68 28', 'rgba(150,110,60,0.8)', 0.9, [2, 2]);
    panel(S, M, { d: 'M-52 -34 C-42 -38 -28 -34 -20 -28 L0 -28 L-4 0 L-50 2 Z', dye: [D[C.line][0], D[C.line][0], D[C.line][1]], puff: [4, 3] });
    panel(S, M, { d: 'M-56 -34 C-44 -26 -28 -22 -14 -24 C-8 -32 0 -38 8 -38 C22 -22 40 -12 60 -8 C72 -4 78 4 76 14 C30 18 -20 17 -58 13 C-62 -4 -60 -20 -56 -34 Z', dye: D[C.main], puff: [11, 11], grain: 0.14, folds: [[6, 4, 50, -4, 62, 4, 70, 12], [5, -3, 26, -8, 34, 4, 34, 12]] });
    panel(S, M, { d: 'M44 -12 C62 -8 76 -2 76 14 C62 16 50 16 40 16 C36 4 38 -6 44 -12 Z', dye: D[C.main], puff: [7, 7] }); panel(S, M, { d: 'M-57 -32 C-50 -26 -44 -24 -38 -23 C-42 -10 -42 2 -40 15 L-58 13 C-62 -4 -60 -20 -57 -32 Z', dye: D[C.trim[1]], puff: [5, 6] });
    panel(S, M, withOrn({ d: 'M-36 -14 C-20 -12 0 -10 20 -2 C16 6 10 12 4 16 L-34 15 C-38 4 -38 -4 -36 -14 Z', dye: D[C.main], puff: [4, 4], edge: 0.9 }, W.wave(-34, 14, 18, 2)));
    [[-8, -30, 4, -22], [0, -35, 13, -24], [8, -30, 20, -18], [17, -23, 28, -12], [27, -17, 37, -7]].forEach(function (q) { line(S, M, 'M' + q[0] + ' ' + q[1] + ' L' + q[2] + ' ' + q[3], 2.4); });
  }
  PIECE.sneakers = pair(sneaker, 20, 22, -5, 3); BOX.sneakers = [-86, -64, 102, 58];
  function heel(S, M, C) {
    panel(S, M, { d: 'M-57 -20 C-50 -9 -44 -6 -37 -5 C-41 14 -45 32 -45 49 L-51 49 C-52 26 -57 2 -57 -20 Z', dye: D.gold, puff: [4, 5], gloss: 0.7 }); panel(S, M, { d: 'M-40 -8 C-16 6 8 34 30 45 L73 47 C79 48 78 53 72 53 L28 52 C4 40 -18 14 -42 -1 Z', dye: D[C.sole || 'cocoa'], puff: [3, 3], edge: 1 });
    panel(S, M, { d: 'M-46 -48 C-34 -40 -12 -14 30 4 C24 8 14 8 6 4 C-16 -6 -34 -28 -43 -44 Z', dye: [D[C.line][0], D[C.line][0], D[C.line][1]], puff: [3, 3] });
    panel(S, M, { d: 'M-54 -46 C-50 -51 -46 -50 -43 -45 C-34 -29 -16 -6 8 4 C16 7 24 6 30 3 C48 13 68 25 77 37 C82 44 78 48 70 48 L30 47 C8 36 -16 8 -40 -6 C-48 -10 -56 -14 -57 -24 C-58 -34 -57 -42 -54 -46 Z', dye: D[C.main], puff: [10, 11], gloss: 1, grain: 0.05, folds: [[6, 5, 30, 14, 50, 24, 68, 38], [5, 4, -46, -34, -30, -10, -8, 10]] });
    panel(S, M, { d: 'M12 6 L23 -3 L34 5 L24 15 Z', dye: D.gold, puff: [3, 5], gloss: 0.7, edge: 1 });
  }
  PIECE.heels = pair(heel, 20, 14, -6, 4); BOX.heels = [-84, -70, 102, 66];
  function slipper(S, M, C) { // seen from above
    panel(S, M, { d: 'M0 -62 C24 -62 32 -36 28 -8 C26 14 28 34 24 48 C18 62 -18 62 -24 48 C-28 34 -26 14 -28 -8 C-32 -36 -24 -62 0 -62 Z', dye: D[C.line], puff: [8, 8], tex: X.knit(6, 5, 1.4) });
    panel(S, M, { d: 'M0 -66 C28 -66 36 -38 33 -12 C32 -2 30 4 28 8 C12 -2 -12 -2 -28 8 C-30 4 -32 -2 -33 -12 C-36 -38 -28 -66 0 -66 Z', dye: D[C.main], puff: [12, 14], tex: X.knit(6.4, 5, 1.6) }); var T = trimOf(C); panel(S, M, withOrn({ d: 'M-29 10 C-12 -1 12 -1 29 10 L31 -4 C14 -15 -14 -15 -31 -4 Z', dye: D[C.main], puff: [5, 6] }, border([-29, 3, 0, -7, 29, 3], 12, 1, T)));
  }
  PIECE.slippers = function (S, M, C) { slipper(S, at(M, -34, 0, -8), C); slipper(S, at(M, 36, 4, 9), C); }; BOX.slippers = [-76, -68, 80, 68];

  /* ---------- a long scarf put round a neck, one turn, both ends hanging ---------- */
  function woven(g, w, y0, y1, cols, gold, seed) { // rows across the scarf, with 0,0 at the middle of its top
    var y = y0, i = 0, k, n, cw; g.lineCap = 'butt';
    while (y < y1) {
      var kind = (i + (seed || 0)) % 6, h = [15, 9, 17, 7, 13, 9][kind]; n = Math.round(w / h); cw = w / n;
      if (!gold) {
        if (kind === 0) for (k = 0; k < n; k++) { g.fillStyle = W.css(cols[k % 2 ? 0 : 1]); g.fillRect(-w / 2 + k * cw + cw * 0.16, y + h * 0.14, cw * 0.68, h * 0.72); }
        if (kind === 1) for (k = 0; k < n; k++) { g.fillStyle = W.css((k + i) % 2 ? '#1B1720' : '#F7F0DE'); g.fillRect(-w / 2 + k * cw, y, cw, h / 2); g.fillStyle = W.css((k + i) % 2 ? '#F7F0DE' : '#1B1720'); g.fillRect(-w / 2 + k * cw, y + h / 2, cw, h / 2); }
        if (kind === 2) for (k = 0; k < 5; k++) { g.save(); g.translate(-w / 2 + (k + 0.5) * w / 5, y + h / 2); g.rotate(PI / 2); g.fillStyle = W.css(k % 2 ? cols[0] : '#F7F0DE'); W.almond(g, h * 0.42, w * 0.05); g.fill(); g.restore(); }
        if (kind === 4) for (k = 0; k < n; k++) { g.fillStyle = W.css(cols[(k + 1) % 3]); g.beginPath(); g.moveTo(-w / 2 + k * cw, y + h * 0.92); g.lineTo(-w / 2 + (k + 0.5) * cw, y + h * 0.1); g.lineTo(-w / 2 + (k + 1) * cw, y + h * 0.92); g.closePath(); g.fill(); }
      } else {
        g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke();
        if (kind === 0) for (k = 0; k < n; k++) { g.lineWidth = 0.8; g.strokeRect(-w / 2 + k * cw + cw * 0.16, y + h * 0.14, cw * 0.68, h * 0.72); }
        if (kind === 2) for (k = 0; k < 5; k++) { g.save(); g.translate(-w / 2 + (k + 0.5) * w / 5, y + h / 2); g.rotate(PI / 2); g.lineWidth = 0.8; W.almond(g, h * 0.42, w * 0.05); g.stroke(); g.restore(); }
        if (kind === 3) g.fillRect(-w / 2, y, w, h); if (kind === 5) for (k = 0; k < n; k++) { g.lineWidth = 1; W.spiral(g, -w / 2 + (k + 0.5) * cw, y + h / 2, h * 0.42, 1.7, k % 2 ? 1 : -1, 0.4); }
      }
      y += h; i++;
    }
  }
  function tail(S, M, C, x, y, rot, len, w, seed) { // one hanging end
    var N = at(M, x, y, rot), T = trimOf(C), h = w / 2, i;
    for (i = 0; i < 13; i++) { var fx = -h + 2 + (w - 4) * i / 12, q = 17 + ((i * 7) % 5); panel(S, N, { d: 'M' + (fx - 1.7) + ' ' + (len - 4) + ' L' + (fx + 1.7) + ' ' + (len - 4) + ' L' + (fx + 1.1 + (i % 3 - 1)) + ' ' + (len + q) + ' L' + (fx - 1.1 + (i % 3 - 1)) + ' ' + (len + q) + ' Z', dye: i % 3 ? D[C.main] : D.gold, puff: [2, 2], edge: 0.5, shade: 0.5 }); }
    panel(S, N, { d: 'M' + (-h * 0.8) + ' 0 C' + (-h * 0.94) + ' ' + len * 0.3 + ' ' + (-h) + ' ' + len * 0.6 + ' ' + (-h) + ' ' + len + ' L' + h + ' ' + len + ' C' + h + ' ' + len * 0.6 + ' ' + h * 0.94 + ' ' + len * 0.3 + ' ' + h * 0.8 + ' 0 Z', dye: D[C.main], puff: [8, 7], folds: [[5, 5, -h * 0.4, 0, -h * 0.5, len * 0.5, -h * 0.5, len], [5, -4.4, h * 0.05, 0, 0, len * 0.5, h * 0.05, len], [5, 4.4, h * 0.5, 0, h * 0.5, len * 0.5, h * 0.56, len]], tex: X.wool(0.2),
      ink: function (g) { woven(g, w, len * 0.36, len, T, false, seed); }, gilt: function (g) { woven(g, w, len * 0.36, len, T, true, seed); } });
  }
  PIECE.scarf = function (S, M, C) {
    tail(S, M, C, 21, 26, -4, 150, 42, 0); tail(S, M, C, -17, 28, 5, 186, 42, 0);
    panel(S, M, { d: 'M-44 -14 C-46 16 -30 46 0 49 C30 46 46 16 44 -14 C36 -24 18 -28 0 -28 C-18 -28 -36 -24 -44 -14 Z M-24 -10 C-16 2 16 2 24 -10 C16 -17 -16 -17 -24 -10 Z', dye: D[C.main], puff: [10, 11], folds: [[5, 6, -40, 0, -24, 24, 0, 31, 24, 24, 40, 0], [4, -5, -36, -6, -22, 13, 0, 20, 22, 13, 36, -6], [5, 5, -30, -10, -18, 4, 0, 9, 18, 4, 30, -10]], tex: X.wool(0.2) });
  }; BOX.scarf = [-52, -28, 48, 236];

  /* ---------- the small things ---------- */
  PIECE.beanie = function (S, M, C) {
    var m = D[C.main], T = trimOf(C), i, a, q, d = ''; for (i = 0; i < 44; i++) { a = i * TAU / 44; q = i % 2 ? 24 : 19 + (i * 7) % 4; d += (i ? 'L' : 'M') + (q * Math.cos(a)).toFixed(1) + ' ' + (-78 + q * Math.sin(a)).toFixed(1) + ' '; }
    panel(S, M, { d: d + 'Z', dye: D[C.line], puff: [15, 13], edge: 0.7, tex: function (x, y) { var u = x, v = y + 78, t = Math.atan2(v, u), k = Math.hypot(u, v); return Math.min(1, k / 7) * 1.7 * Math.abs(Math.sin(t * 13 + k * 0.42 + Math.sin(t * 5))); } }); // the bobble
    panel(S, M, { d: 'M-54 14 C-58 -34 -32 -64 0 -66 C32 -64 58 -34 54 14 C30 24 -30 24 -54 14 Z', dye: m, puff: [15, 14], folds: [[5, 5, -34, 10, -30, -30, -8, -60], [5, -5, -20, 14, -18, -30, -4, -62], [5, 5, 0, 16, 0, -60], [5, -5, 20, 14, 18, -30, 4, -62], [5, 5, 34, 10, 30, -30, 8, -60]], tex: X.knit(8, 6, 1.6) });
    panel(S, M, withOrn({ d: 'M-58 6 C-30 18 30 18 58 6 L58 34 C30 48 -30 48 -58 34 Z', dye: m, puff: [8, 9], tex: X.rib(6, 2.2) }, border([-57, 20, 0, 32, 57, 20], 15, 2, T)));
  }; BOX.beanie = [-58, -100, 58, 46];
  PIECE.bag = function (S, M, C) { // a small stiff bag with a flap
    var m = D[C.main], T = trimOf(C); panel(S, M, { d: 'M-34 -28 C-34 -84 34 -84 34 -28 L25 -28 C25 -72 -25 -72 -25 -28 Z', dye: m, puff: [4, 6], gloss: 0.8, grain: 0.1 });
    panel(S, M, { d: 'M-58 -30 L58 -30 C66 -4 70 28 68 54 C44 62 -44 62 -68 54 C-70 28 -66 -4 -58 -30 Z', dye: m, puff: [11, 11], gloss: 0.8, grain: 0.1, folds: [[7, 5, -44, 20, -48, 52], [7, 5, 44, 20, 48, 52]] });
    panel(S, M, withOrn({ d: 'M-60 -34 C-20 -40 20 -40 60 -34 C62 -16 60 0 54 12 C30 26 -30 26 -54 12 C-60 0 -62 -16 -60 -34 Z', dye: m, puff: [9, 9], gloss: 0.7, grain: 0.08 }, join(W.fan(0, -44, 62, T), border([-55, 6, -30, 15, 0, 18, 30, 15, 55, 6], 13, 1, T))));
    [-30, 30].forEach(function (x) { panel(S, M, { d: 'M' + (x - 6) + ' -40 L' + (x + 6) + ' -40 L' + (x + 5) + ' -22 L' + (x - 5) + ' -22 Z', dye: D.gold, puff: [3, 4], gloss: 0.6, edge: 0.8 }); });
    panel(S, M, { d: 'M-11 12 C-11 6 11 6 11 12 L9 34 C4 38 -4 38 -9 34 Z', dye: D.gold, puff: [4, 6], gloss: 0.7, edge: 1 }); stud(S, M, 0, 22, 4, W.css(T[1]));
  }; BOX.bag = [-70, -72, 70, 60];
  PIECE.earrings = function (S, M, C) {
    var T = trimOf(C); [-24, 24].forEach(function (x, i) {
      var N = at(M, x, i * 5, i ? -5 : 5); line(S, N, 'M0 -44 C7 -58 -9 -60 -6 -48', 1.6); stud(S, N, 0, -40, 4.4); line(S, N, 'M-8 -2 C-11 4 -12 8 -12 13 M8 -2 C11 4 12 8 12 13 M0 0 L0 8', 1.1);
      panel(S, N, withOrn({ d: 'M0 -35 C20 -35 20 1 0 1 C-20 1 -20 -35 0 -35 Z', dye: D.gold, puff: [6, 8], gloss: 0.7 }, W.sunburst(0, -17, 11, T, true)));
      panel(S, N, { d: 'M0 3 C11 16 15 30 0 41 C-15 30 -11 16 0 3 Z', dye: D[C.main], puff: [7, 10], gloss: 1.1, grain: 0.02 }); stud(S, N, -12, 14, 2.4); stud(S, N, 12, 14, 2.4); stud(S, N, 0, 4, 2.6); stud(S, N, 0, 46, 3);
    });
  }; BOX.earrings = [-44, -60, 44, 56];
  PIECE.umbrella = function (S, M, C) { // rolled, point down
    var m = D[C.main], T = trimOf(C); line(S, M, 'M0 -118 L0 -40', 4); panel(S, M, { d: 'M-4 -116 C-4 -142 28 -144 28 -118 C28 -112 20 -112 20 -118 C20 -132 4 -132 4 -116 L4 -84 L-4 -84 Z', dye: D.camel, puff: [4, 6], gloss: 0.7 }); panel(S, M, { d: 'M-5 -92 L5 -92 L5 -82 L-5 -82 Z', dye: D.gold, puff: [2, 4], edge: 0.9 });
    panel(S, M, { d: 'M-15 -52 C-10 -62 10 -62 15 -52 C20 0 12 76 2 118 L-2 118 C-12 76 -20 0 -15 -52 Z', dye: m, puff: [10, 12], gloss: 0.4, folds: [[4, 6, -8, -56, -12, 20, -2, 110], [3, -6, -2, -56, -4, 20, 0, 110], [4, 6, 5, -56, 6, 20, 1, 110], [3, -5, 11, -52, 12, 20, 2, 100]] });
    panel(S, M, withOrn({ d: 'M-18 6 C-8 14 8 14 18 6 L17 22 C8 30 -8 30 -17 22 Z', dye: m, puff: [4, 6], edge: 1 }, border([-17, 14, 0, 21, 17, 14], 12, 2, T))); line(S, M, 'M0 118 L0 134', 3);
  }; BOX.umbrella = [-20, -140, 28, 134];
})(typeof window !== 'undefined' ? window : this);
