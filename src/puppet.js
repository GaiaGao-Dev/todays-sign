/* Today's Sign: the one on duty as a paper theatre in the middle of the wheel.
   She is made of stiff pieces, each a picture of its own (the owner's layered drawing of this guardian: art/guardians2/<who>/, packed by
   lab8/puppet/pack_layers.py into one sheet and src/puppetdata.js). Every piece has a pin and a parent: the forearm turns at the elbow and carries
   the palm, the palm carries its fingers and what it holds; the head carries the hair, and the hair goes root, fall, curl, each a little behind
   the last. A piece turns about its pin and nothing is bent or stretched: that is the whole of the motion, twelve times a second.
   At every house she does something else (ACT): how far her open hand rises and comes in toward her, where she looks, how she leans. What that
   house holds is in that hand in place of the mask she holds by herself: it comes with a peak of light, a little too large, and settles, and it
   moves there in its own way (a lantern swings, a ship rocks, a purse is weighed). How the house stands today (well, badly, nobody home, the Moon
   in it) colours her answer. A line of beads runs from her halo to the place of the house on the rim.
   Every frame is a function of the time given; the pieces are put together again only when they have moved. A guardian is added by packing her
   pieces and giving her an entry in MOVES. */
(function (root) {
  'use strict';
  var TAU = Math.PI * 2, DEG = Math.PI / 180, K = root.TSCard, CS = 800, TPX = 320, PEAK = 2 / 12, SETS = {};
  function cv(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
  function P2(d) { return typeof d === 'string' ? new Path2D(d) : d; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function smooth(a, b, x) { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function easeOut(x) { x = clamp(x, 0, 1); return 1 - (1 - x) * (1 - x) * (1 - x); }
  function wave(t, period, lag) { return Math.sin(TAU * (t - (lag || 0)) / period); }
  function css(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function at(ctx, x, y, rot, fn, sx, sy) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); if (sx !== undefined) ctx.scale(sx, sy === undefined ? sx : sy); fn(); ctx.restore(); }
  function star8(g, x, y, r, a, col) { if (r <= 0.2 || a <= 0.003) return; g.save(); g.globalAlpha *= Math.min(1, a === undefined ? 1 : a); g.fillStyle = col || '#FFF3CF'; g.fill(K.star4(x, y, r, 0.1)); g.translate(x, y); g.rotate(Math.PI / 4); g.fill(K.star4(0, 0, r * 0.46, 0.16)); g.restore(); } // the painting's long thin star
  function mul(m, n) { return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; } // n first, then m
  function apply(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }

  // ---- how each guardian moves. pose(t, q) says, for a time and what is asked of her (q: look 1 toward her open hand, -1 toward her glass; lift and
  // reach of the open hand; raise of the glass; lean; droop of the head; calm), how far each piece is turned about its pin (r, in radians), shifted
  // (dx, dy) or stretched (sx, sy). A piece not named stays as its parent carries it. Left and right are the viewer's. GAIN makes all of it larger.
  // Beside pose: holds (the house whose thing is her own), held (that piece) and hand (the piece that carries it), heldAt, heldUp and thingH (where a house's
  // thing stands in the hand's own frame, how far straight above that, and how large, in her picture), parent (pieces hung from another parent than her pack gives), stuff (patches of her own stuffs for the things),
  // glass and glint (where a light plays), cloth and own (her clothes and their hue), and for one not painted for a card of water: native (the day master
  // she was painted for), hue, win, gwin (the hue in her that is the ground's, and how near it a hue must be, in her pieces and in her ground), dress (her
  // own table of dress colours; {} for none), keep (pieces whose colour never goes with the ground), sky (stars in her ground that twinkle). ----
  var GAIN = 1;
  var MOVES = { venus: { holds: 5, held: 'mask', hand: 'mask_palm', heldAt: [925, 338], thingH: 290, stuff: { gold: ['hair_r_fall', 681, 515, 120], ivory: ['skirt_l', 185, 1296, 142, 0.42], teal: ['skirt_center', 470, 1250, 130], red: ['halo', 400, 230, 120] }, glass: 'mirror_glass', glint: [108, 410], halo: 'halo',
    cloth: ['corset', 'neckline', 'belt', 'skirt_center', 'skirt_l', 'skirt_r', 'mirror_upperarm', 'mirror_forearm', 'mirror_cuff', 'mirror_sleeve_tail', 'mask_upperarm', 'mask_forearm', 'mask_cuff', 'mask_sleeve_tail'], own: 174, // her clothes, and the hue their colour has as she was painted
    sky: [[745, 200, 15], [896, 205, 17], [160, 226, 13], [1020, 795, 17]], // stars painted in her ground, which are made to twinkle
    pose: function (t, q) {
      var G = GAIN, calm = 1 - 0.5 * (q.calm || 0), br = 0.5 + 0.5 * wave(t, 4.2), sway = wave(t, 6.4, 0.7) * calm, w2 = wave(t, 6.4, 0.95) * calm, w3 = wave(t, 6.4, 1.25) * calm, w4 = wave(t, 6.4, 1.6) * calm;
      var bodyD = G * (1.3 * wave(t, 8.4) * calm + 3 * q.lean), body = bodyD * DEG, hd = G * (3 * sway + 5.5 * q.look + (q.droop || 0)), by = 1 + 0.012 * br, hx = 607 * Math.sin(body), plumb = -(hd + bodyD);
      var mu = G * (-1.6 * wave(t, 4.7, 0.3) * calm - 7 * q.lift - 1 * q.reach), mf = G * (-2.6 * wave(t, 4.7, 0.6) * calm - 6 * q.lift - 8 * q.reach), mp = G * (-3 * wave(t, 4.7, 0.9) * calm - 6 * q.lift + 7 * q.reach);
      var ru = G * (1.6 * wave(t, 5.3) * calm + 8 * q.raise), rf = G * (2.6 * wave(t, 5.3, 0.3) * calm + 11 * q.raise), rp = G * (3 * wave(t, 5.3, 0.6) * calm + 7 * q.raise), pop = q.pop || 1;
      return {
        corset: { sy: by, r: body }, skirt_center: { sy: 1 / by, r: -body }, skirt_l: { r: 0.5 * wave(t, 7.2, 0.4) * DEG }, skirt_r: { r: -0.5 * wave(t, 7.2, 0.9) * DEG }, // she breathes and sways from the waist; the skirt, pinned there, stays where it is
        halo: { dx: 0.7 * hx, r: 0.5 * wave(t, 9.6) * DEG }, crest_star: { r: 8 * wave(t, 5.6) * DEG, sx: 1 + 0.08 * wave(t, 2.8), sy: 1 + 0.08 * wave(t, 2.8) }, // her halo goes most of the way with her head
        neck: { r: 0.35 * hd * DEG }, head: { r: 0.65 * hd * DEG },
        hair_l_root: { r: 0.6 * w2 * DEG }, hair_r_root: { r: 0.6 * w2 * DEG }, hair_l_fall: { r: (G * 2.2 * w3 - 0.25 * hd) * DEG }, hair_r_fall: { r: (G * 2.2 * w3 - 0.25 * hd) * DEG }, hair_l_curl: { r: (G * 4.5 * w4 - 0.3 * hd) * DEG }, hair_r_curl: { r: (G * 4.5 * w4 - 0.3 * hd) * DEG },
        earring_l: { r: (G * (10 * wave(t, 3.2, 0.5) + 3 * wave(t, 1.3)) + plumb) * DEG }, earring_r: { r: (G * (10 * wave(t, 3.2, 0.7) + 3 * wave(t, 1.3, 0.2)) + plumb) * DEG }, // what hangs, hangs plumb whatever she does, and swings
        pearl_necklace: { r: 0.6 * w2 * DEG }, pendant_chain: { r: (G * 3 * wave(t, 3.6, 0.3) + 0.5 * plumb) * DEG }, pendant_venus: { r: (G * 5 * wave(t, 3.6, 0.6) + 0.3 * plumb) * DEG },
        mirror_upperarm: { r: ru * DEG }, mirror_forearm: { r: rf * DEG }, mirror_palm: { r: rp * DEG }, mirror_handle: { r: (1.6 * wave(t, 4.1, 0.2) * calm - 2 * q.raise) * DEG }, mirror_sleeve_tail: { r: -(0.8 * (ru + rf) + 2 * wave(t, 5.3, 1.1) * calm) * DEG },
        mask_upperarm: { r: mu * DEG }, mask_forearm: { r: mf * DEG }, mask_palm: { r: mp * DEG }, mask_sleeve_tail: { r: -(0.8 * (mu + mf) + 2 * wave(t, 4.7, 1.3) * calm) * DEG },
        mask: { r: (2.5 * wave(t, 3.9, 0.4) + 4 * (q.play || 0) * wave(t, 2.2)) * DEG, sx: pop, sy: pop }, mask_digit_high_tip: { r: 3 * wave(t, 3.9, 0.7) * DEG }, mask_digit_cross_tip: { r: -3 * wave(t, 3.9, 1) * DEG }, mask_thumb_tip: { r: 2.4 * wave(t, 3.9, 0.2) * DEG }
      };
    } },
    // The Sun: the solar king with a lion's head. He stands with a sceptre in the hand on our left and the other hand open; what a house holds floats over
    // that hand in place of his own crown (his thing is the tenth house's). He was painted for a card of fire: his paper, the lining of his cape and his
    // face are one wine red, and go together to the colour of another day master (hue, win, gwin: which reds count as that red); his gold stays gold.
    sun: { holds: 10, held: 'floating_crown', hand: 'right_glove_palm', heldAt: [884, 676], heldUp: 128, thingH: 236, // what he holds floats a hand's height over his palm (heldUp), straight up, however the arm is turned
      stuff: { gold: ['robe_tail_center', 512, 1262, 56], ivory: ['robe_tail_L', 362, 1316, 60, 0.3], teal: ['cape_outer_L', 60, 1330, 100], red: ['cape_lining_L', 352, 846, 80] },
      glass: 'scepter_sun_disk', glint: [236, 299], native: 'fire', hue: 355, win: [10, 18], gwin: [12, 26], dress: {}, keep: ['crown_ruby', 'belt_ruby', 'scepter_capsule', 'head_crown_jewel'], own: 0,
      cloth: ['robe_torso', 'robe_tail_L', 'robe_tail_R', 'robe_tail_center', 'collar_L', 'collar_R', 'collar_bridge', 'robe_neckline', 'left_upper_arm', 'right_upper_arm', 'left_forearm', 'right_forearm', 'cape_outer_L', 'cape_outer_R', 'cape_embroidered_L', 'cape_embroidered_R', 'cape_lining_L', 'cape_lining_R', 'cape_vent_lining_L'],
      rays: ['mane_ray_north', 'mane_ray_north_west', 'mane_ray_north_east', 'mane_ray_left_top', 'mane_ray_right_top', 'mane_ray_left_upper', 'mane_ray_right_upper', 'mane_ray_left_high', 'mane_ray_right_high', 'mane_ray_left_near_middle', 'mane_ray_right_near_middle', 'mane_ray_west', 'mane_ray_east', 'mane_ray_left_lower', 'mane_ray_right_lower', 'mane_ray_left_low', 'mane_ray_right_low', 'mane_ray_left_bottom', 'mane_ray_right_bottom'],
      inner: ['mane_inner_north_west', 'mane_inner_north_east', 'mane_inner_left_high', 'mane_inner_right_high', 'mane_inner_left_middle', 'mane_inner_right_middle', 'mane_inner_left_low', 'mane_inner_right_low', 'mane_inner_south_west', 'mane_inner_south_east'],
      front: ['mane_left_upper', 'mane_right_upper', 'mane_left_low', 'mane_right_low', 'mane_chin'],
      pose: function (t, q) {
        function turn(p, c, a) { var co = Math.cos(a * DEG), si = Math.sin(a * DEG), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * si, c[1] + x * si + y * co]; }
        var G = GAIN, M = MOVES.sun, calm = 1 - 0.5 * (q.calm || 0), br = 0.5 + 0.5 * wave(t, 5), sway = wave(t, 7.6, 0.7) * calm, pop = q.pop || 1, play = q.play || 0, o = {}, i, k;
        var bodyD = G * (0.9 * wave(t, 9.6) * calm + 2.4 * q.lean), body = bodyD * DEG, by = 1 + 0.008 * br, hd = G * (2 * sway + 4 * q.look + (q.droop || 0));
        var ru = G * (-0.8 * wave(t, 5.2, 0.3) * calm - 3 * q.lift - 2 * q.reach), rf = G * (-1.4 * wave(t, 5.2, 0.6) * calm - 6 * q.lift - 3 * q.reach), rp = G * (-1.6 * wave(t, 5.2, 0.9) * calm - 3 * q.lift + 5 * q.reach); // the arm of the open hand: negative lifts it
        var lu = G * (0.6 * wave(t, 6.1) * calm + 3 * q.raise), lf = G * (0.9 * wave(t, 6.1, 0.3) * calm + 5 * q.raise), lp = G * (0.5 * wave(t, 6.1, 0.6) * calm + 2 * q.raise); // the arm of the sceptre: positive lifts it
        o.robe_torso = { sy: by, r: body }; // he breathes and sways from the waist; what hangs below it stays where it is
        o.robe_tail_L = { sy: 1 / by, r: -body + 0.4 * wave(t, 8.2, 0.4) * DEG }; o.robe_tail_R = { sy: 1 / by, r: -body - 0.4 * wave(t, 8.2, 0.9) * DEG }; o.robe_tail_center = { sy: 1 / by, r: -body };
        o.cape_outer_L = { r: (-0.75 * bodyD + 0.5 * wave(t, 8.6, 0.5) * calm) * DEG }; o.cape_outer_R = { r: (-0.75 * bodyD - 0.5 * wave(t, 8.6, 1.1) * calm) * DEG }; o.cape_lining_L = { r: -0.85 * body }; o.cape_lining_R = { r: -0.85 * body };
        o.cape_embroidered_L = { r: 0.3 * wave(t, 8.6, 0.9) * DEG }; o.cape_embroidered_R = { r: -0.3 * wave(t, 8.6, 1.5) * DEG };
        o.lion_head = { r: hd * DEG }; o.mane_root = { r: (-0.3 * hd + 1.1 * wave(t, 11) * calm) * DEG }; // the mane comes after the head, and breathes
        for (i = 0; i < M.rays.length; i++) o[M.rays[i]] = { r: G * (2.4 * wave(t, 3.1 + (i % 5) * 0.47, i * 0.37) + 1 * wave(t, 1.3, i * 0.9)) * calm * DEG }; // his rays flicker like fire, each in its own time
        for (i = 0; i < M.inner.length; i++) o[M.inner[i]] = { r: G * 1.5 * wave(t, 3.7 + (i % 4) * 0.5, i * 0.53) * calm * DEG };
        for (i = 0; i < M.front.length; i++) o[M.front[i]] = { r: (G * 0.8 * wave(t, 5.4, i * 0.4) * calm - 0.15 * hd) * DEG };
        k = t % 5.3; k = k < 0.25 ? Math.sin(k / 0.25 * Math.PI) : 0; o.ear_left = { r: (-7 * k + 0.8 * wave(t, 4.3)) * DEG }; k = (t + 2.1) % 6.7; k = k < 0.25 ? Math.sin(k / 0.25 * Math.PI) : 0; o.ear_right = { r: (7 * k - 0.8 * wave(t, 4.3, 0.5)) * DEG }; // an ear flicks now and then
        k = 1 + 0.12 * Math.max(0, wave(t, 2.9)); o.head_crown_jewel = { sx: k, sy: k }; k = 1 + 0.1 * Math.max(0, wave(t, 3.4, 0.8)); o.belt_ruby = { sx: k, sy: k };
        o.torso_sun_emblem = { r: 3 * wave(t, 12.5) * DEG }; k = 1 + 0.05 * wave(t, 4.2); o.torso_sun_center = { sx: k, sy: k };
        o.left_upper_arm = { r: lu * DEG }; o.left_forearm = { r: lf * DEG }; o.left_glove_palm = { r: lp * DEG };
        o.scepter_shaft = { r: (-0.9 * (lu + lf + lp) + 0.5 * wave(t, 7.3) * calm - 2.5 * q.raise) * DEG }; // the sceptre keeps upright whatever the arm does
        o.scepter_sun_rays = { r: t * 9 * DEG }; k = 1 + 0.07 * wave(t, 2.6) + 0.12 * q.raise; o.scepter_sun_disk = { r: -t * 9 * DEG, sx: k, sy: k }; // the sun on it turns, slowly
        o.right_upper_arm = { r: ru * DEG }; o.right_forearm = { r: rf * DEG }; o.right_glove_palm = { r: rp * DEG };
        o.right_glove_thumb = { r: 2.4 * wave(t, 4.1, 0.2) * DEG }; o.right_glove_index = { r: -2 * wave(t, 4.1, 0.5) * DEG }; o.right_glove_middle = { r: -2.4 * wave(t, 4.1, 0.8) * DEG }; o.right_glove_outer_fingers = { r: -2.8 * wave(t, 4.1, 1.1) * DEG };
        var H = turn(turn(turn(M.heldAt, [840, 728], rp), [739, 839], rf), [724, 726], ru); // where the middle of his palm has gone: his own crown goes with it, staying upright over it
        o.floating_crown = { dx: H[0] - M.heldAt[0], dy: H[1] - M.heldAt[1] - 5 * wave(t, 3.3) - 14 * play, r: (2.5 * wave(t, 4.4, 0.4) + 5 * play * wave(t, 2.4)) * DEG, sx: pop, sy: pop };
        k = 1 + 0.14 * Math.max(0, wave(t, 2.2, 0.3)); o.crown_ruby = { sx: k, sy: k }; o.crown_finial_center = { r: 6 * wave(t, 3.1) * DEG }; o.crown_finial_L = { r: 6 * wave(t, 3.1, 0.4) * DEG }; o.crown_finial_R = { r: 6 * wave(t, 3.1, 0.8) * DEG };
        return o;
      } } };
  // Mercury: he is two (he rules Gemini): two messengers back to back, each with a body of his own (two roots: left_torso, right_torso). The one on our left
  // talks: quick, light, never long in one place: he waves the letter in his far hand, makes his point with the open near one, turns his head often. The one on
  // our right writes it down and puts it right: small exact strokes of the winged pen, a pause, a dot; he glances back over his shoulder at the other. They keep
  // one measure of time between them (C), so that one is at rest while the other is busy, and now and then both heads turn to each other and away.
  // Nothing floats over a hand here. When the bead comes to a house the writer DRAWS what the house holds, in gold line, in the air before his face (draws: see
  // LINE below), and the talker answers once it is done: he nods twice where today is kind to that house, shakes his head where it is hard, tilts it and rocks
  // his hand where nobody is home, leans to it and lifts the letter as if to read it out where the Moon is in it. At the third house, his own, the writer
  // draws a letter and the talker holds up the real one beside it. Her fine gold orbit that loops before the writer's face is the pen's own line when no house
  // is read: it is let go while a house's line stands there, and comes back after.
  // Her pack was made for light movement; what the pieces bear was tried joint by joint (lab8/puppet/pose.py), and the packer mends what showed (MEND, SCRAPS).
  // The left head turns about a point low in its collar (PIV), not about her pin at the jaw: the piece carries a part of the collar's inside at its foot.
  MOVES.mercury = (function () {
    var C = 5.6, PINS = null, PIV = [328, 434], M;
    function pin(id) { if (!PINS) { PINS = {}; root.TSPuppetData.mercury.pieces.forEach(function (p) { PINS[p.id] = p.pin; }); } return PINS[id]; }
    function turn(p, c, a) { var co = Math.cos(a * DEG), si = Math.sin(a * DEG), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * co - y * si, c[1] + x * si + y * co]; }
    function about(id, piv, a) { var p = pin(id), n = turn(p, piv, a); return { r: a * DEG, dx: n[0] - p[0], dy: n[1] - p[1] }; } // a piece turned about another point than its pin
    function keys(s, K, e) { // a value that is held, and goes quickly to the next: K = [[second of the measure, value], ...]; before the first, the last of the measure before still holds
      var n = K.length, i = n - 1, j; for (j = 0; j < n; j++) if (s >= K[j][0]) i = j; var prev = K[(i + n - 1) % n][1], dt = s >= K[i][0] ? s - K[i][0] : s + C - K[i][0]; return prev + (K[i][1] - prev) * easeOut(dt / (e || 0.22)); }
    function hold(s, a, b, up, dn) { return s < a ? 0 : s < b ? easeOut((s - a) / up) : 1 - smooth(0, dn, s - b); } // up at a, held till b, down again
    function swing(s, a, d, n) { if (s < a || s > a + d) return 0; var k = (s - a) / d; return Math.sin(k * n * TAU) * Math.sin(k * Math.PI); } // n swings in d seconds, swelling and dying away
    function dip(x) { return x < 0 || x > 0.42 ? 0 : x < 0.13 ? easeOut(x / 0.13) : 1 - smooth(0.13, 0.42, x); } // down quickly, up more slowly: one nod
    function path(s, K) { var i; if (s <= K[0][0] || s >= K[K.length - 1][0]) return [0, 0]; for (i = 1; i < K.length; i++) if (s < K[i][0]) break; var f = smooth(K[i - 1][0], K[i][0], s); return [K[i - 1][1] + (K[i][1] - K[i - 1][1]) * f, K[i - 1][2] + (K[i][2] - K[i - 1][2]) * f]; }
    function nibAt(a, b, c, d, e) { var p = turn(M.draws.tip, pin('right_pen'), e); p = turn(p, pin('right_hand'), d); p = turn(p, pin('right_cuff'), c); p = turn(p, pin('right_forearm'), b); return turn(p, pin('right_upper_arm'), a); }
    function reach(tx, ty, e) { // the pen arm so turned that the pen's point stands (tx, ty) from its place at rest: the elbow carries it across and the wrist up and down; shoulder and cuff go a part of the way with them
      var b = 0, d = 0, i, N = M.draws.tip, f, fb, fd, ex, ey, det;
      for (i = 0; i < 5; i++) { f = nibAt(0.22 * b, b, 0.3 * d, d, e); ex = N[0] + tx - f[0]; ey = N[1] + ty - f[1]; if (Math.abs(ex) + Math.abs(ey) < 0.25) break;
        fb = nibAt(0.22 * (b + 1), b + 1, 0.3 * d, d, e); fd = nibAt(0.22 * b, b, 0.3 * (d + 1), d + 1, e); det = (fb[0] - f[0]) * (fd[1] - f[1]) - (fd[0] - f[0]) * (fb[1] - f[1]); if (Math.abs(det) < 1e-6) break;
        b = clamp(b + ((fd[1] - f[1]) * ex - (fd[0] - f[0]) * ey) / det, -8, 15); d = clamp(d + ((fb[0] - f[0]) * ey - (fb[1] - f[1]) * ex) / det, -22, 22); } // as far as his sleeve and his collar bear
      return [0.22 * b, b, 0.3 * d, d]; }
    var KL = [[0, -4], [1.15, 4], [1.9, -2], [3.05, 6.5], [4.5, 1]], KR = [[0, 3], [1.45, -6.5], [2.35, 1], [2.9, 5], [4.4, 1.5]]; // where each head rests through the measure (the talker: + is back and up; the writer: - is chin up and back)
    var KF = [[0.45, 9], [1.3, 16], [2.1, 5], [3.3, 0], [5, 3]], KH = [[0.45, -12], [1.3, 16], [2.1, -4], [3.3, 0]], KG = [[0.45, 7], [1.3, -6], [2.1, 4], [3.3, 0]]; // the talker's open hand: forearm, wrist, fingers
    var KN = [[2.75, 0, 0], [3.15, 22, 14], [3.3, 6, -6], [3.4, 6, -6], [3.8, 32, 10], [3.95, 16, -10], [4.5, 16, -10], [4.62, 19, 8], [4.8, 16, -13], [5.1, 16, -13], [5.5, 0, 0]]; // the writer's pen point through the measure: a stroke, a stroke, a pause, a dot
    function talker(t, q) { // the head of the one on our left, in degrees, and how busy he is with the house: [head, attention, answer's weight, since the line was done]
      var s = ((t % C) + C) % C, n = Math.floor(t / C), h = q.house || 0, tone = q.tone || 'm', since = q.since === undefined ? 9 : q.since, ta = since - (q.done || 0), st = !!q.still;
      var busy = h ? (st ? 1 : hold(since, (q.done || 0) - 0.45, (q.done || 0) + 2.7, 0.3, 0.9)) : 0, rest = h ? (st ? 1 : smooth(0.9, 1.4, ta) * (1 - 0.65 * smooth(2.7, 3.7, ta))) : 0;
      var hd = st ? 0 : keys(s, KL) * (1 - 0.85 * busy) + (n % 3 === 2 ? 6 * hold(s, 2.45, 3.2, 0.2, 0.4) * (1 - busy) : 0); // his own business; every third measure he turns to the other
      hd += 3.2 * q.look * (h ? smooth((q.done || 0) - 0.5, (q.done || 0) - 0.1, since) : 1) - 0.5 * (q.droop || 0);
      if (h && !st && ta > 0) hd += tone === 'g' ? -9 * (dip(ta - 0.15) + 0.85 * dip(ta - 0.62)) : tone === 't' ? 7 * swing(ta, 0.12, 0.95, 2.5) : tone === 'h' ? -3 * hold(ta, 0.2, 1.6, 0.3, 0.6) : 4.5 * hold(ta, 0.15, 0.95, 0.3, 0.5);
      hd += rest * (tone === 'g' || tone === 'h' ? -3.2 : tone === 't' ? 3.4 : 1.8); // and his head rests in his answer: a little down for yes, a little turned for no
      return [clamp(hd, -11, 9), busy, rest, ta];
    }
    function writer(t, q) { // the one on our right: [head in degrees, where the pen's point is from its place at rest (x, y), the pen in his fingers, how busy he is with the house]
      var s = ((t % C) + C) % C, n = Math.floor(t / C), h = q.house || 0, since = q.since === undefined ? 9 : q.since, td = q.done || 0, st = !!q.still, pen = q.pen, ta = since - td;
      var busy = h ? (st ? 1 : hold(since, 0, td + 0.9, 0.12, 0.7)) : 0, nb = st ? [0, 0] : path(s, KN), e = 0, hd;
      hd = st ? 0 : keys(s, KR) * (1 - busy) + (n % 3 === 2 ? -6 * hold(s, 2.45, 3.2, 0.2, 0.4) * (1 - busy) : 0);
      hd += -2.4 * q.look + 0.5 * (q.droop || 0);
      if (h && !st) hd += -4.5 * hold(since, 0.05, td + 0.5, 0.25, 0.5) - 6.5 * hold(ta, 0.25, 1.05, 0.22, 0.45); // he looks up at what he draws; then back over his shoulder, to see how it is taken
      if (st && h) hd -= 2;
      nb = [nb[0] * (1 - busy), nb[1] * (1 - busy)];
      if (pen && h && !st) { var k = 0.4, on = hold(since, 0, td, 0.12, 0.01), f = pen.flick, up = hold(since, td, td + 0.75, 0.12, 0.7);
        nb[0] += on * (4 + k * pen.x) + up * (3 + 9 * Math.sin(Math.PI * f)); nb[1] += on * (-11 + k * pen.y + (pen.down ? 0 : -5) + 6 * Math.sin(Math.PI * clamp(pen.lead, 0, 1))) + up * (-17 + 5 * (1 - f)); e = pen.down ? -4 : 0; }
      else if (!st && s > 2.75 && s < 5.1) e = -3 * (1 - busy);
      return [clamp(hd, -12, 10), nb, e, busy];
    }
    M = { holds: 3, hand: 'left_scroll', heldAt: [140, 487], glass: 'left_seal', glint: [140, 487], span: 5.2,
      native: 'water', hue: 212, win: [-2, -1], gwin: [36, 66], own: 205, // navy paper, the colour of a card of water; nothing in the pieces goes with the paper (win: a window no hue is inside): their coats have a colour of their own (cloth)
      cloth: ['left_torso', 'left_coat_front', 'left_coat_back', 'left_coat_front_trim', 'left_cape_tail', 'left_flying_sash', 'left_outer_ribbon', 'left_outer_streamer', 'left_mantle', 'left_far_collar', 'left_front_placket', 'left_collar_jewel', 'left_belt',
        'left_near_upper_arm', 'left_near_forearm', 'left_near_sleeve_flare', 'left_near_cuff', 'left_far_upper_arm', 'left_far_forearm', 'left_far_cuff',
        'right_torso', 'right_hem_far', 'right_hem_outer_trim', 'right_hem_center', 'right_hem_center_trim', 'right_hem_near', 'right_mantle', 'right_mantle_feathers', 'right_collar', 'right_collar_jewel', 'right_belt', 'right_ribbon_drape', 'right_ribbon_sweep', 'right_ribbon_tip',
        'right_upper_arm', 'right_forearm', 'right_cuff', 'right_relaxed_arm', 'right_relaxed_sleeve', 'right_relaxed_tail'],
      sky: [[151, 294, 16], [981, 822, 12]], // the two stars painted in his paper
      draws: { pen: 'right_pen', tip: [848, 493], at: [905, 245], h: 168, wire: 3.3, cast: true }, // the line of a house: made by the point (tip) of the pen, standing with its middle at `at` in his picture, 120 of its measure being h high
      pose: function (t, q) { // at a change of house they pass from what they were doing into the new, in a third of a second, and do not jump
        var now = M.core(t, q), f = q.from, id, a, b, e; if (!f || q.still || q.since === undefined || q.since >= 0.34) return now;
        var was = M.core(t, { house: f.house, tone: f.tone, since: f.since + q.since, done: f.done, gone: f.house, look: q.look, lean: q.lean, lift: q.lift, reach: q.reach, raise: q.raise, droop: q.droop, calm: q.calm, play: q.play });
        e = easeOut(q.since / 0.34); for (id in now) { if (id === 'orbit_upper') continue; b = now[id]; a = was[id] || {}; b.r = (a.r || 0) + ((b.r || 0) - (a.r || 0)) * e; b.dx = (a.dx || 0) + ((b.dx || 0) - (a.dx || 0)) * e; b.dy = (a.dy || 0) + ((b.dy || 0) - (a.dy || 0)) * e; }
        return now;
      },
      core: function (t, q) {
        var o = {}, calm = 1 - 0.5 * (q.calm || 0), s = ((t % C) + C) % C, st = !!q.still, h = q.house || 0, tone = q.tone || 'm', since = q.since === undefined ? 9 : q.since, play = q.play || 0, k, i;
        var L = talker(t, q), L0 = st ? L : talker(t - 0.11, { house: q.house, tone: q.tone, since: since - 0.11, done: q.done, look: q.look, droop: q.droop }), W = writer(t, q), W0 = st ? W : writer(t - 0.1, { house: q.house, since: since - 0.1, done: q.done, look: q.look, droop: q.droop, pen: q.pen });
        var busy = L[1], rest = L[2], ta = L[3], idle = st ? 0 : 1 - 0.85 * busy, ans = h && !st && ta > 0, own = h === 3 ? 1 : 0, wind = st ? 0 : calm * (0.65 + 0.35 * wave(t, 11));
        function gust(x, per, amp) { return amp * wind * wave(t, per, x / 480) * DEG; } // a light wind crosses the picture from our left: what hangs further right answers later
        // ---- the talker ----
        var brL = st ? 0 : 0.5 + 0.5 * wave(t, 3.4), byL = 1 + 0.011 * brL, leanL = 1.2 * wave(t, 7.4) * calm * (st ? 0 : 1) + 2.2 * q.lean + (ans ? (tone === 'h' ? 2.3 * hold(ta, 0.1, 1.7, 0.35, 0.7) : tone === 't' ? -1.1 * hold(ta, 0.1, 1.1, 0.3, 0.6) : tone === 'g' ? 0.7 * hold(ta, 0.1, 1.2, 0.3, 0.6) : 0) : 0) + rest * (tone === 'h' ? 1.2 : 0), bodyL = clamp(leanL, -3, 4.5) * DEG; // as far as he bears leaning before what was mended under his arms begins to show
        o.left_torso = { sy: byL, r: bodyL };
        ['left_coat_front', 'left_coat_back', 'left_cape_tail', 'left_coat_front_trim', 'left_flying_sash', 'left_outer_ribbon'].forEach(function (id, j) { o[id] = { sy: 1 / byL, r: -bodyL + gust(pin(id)[0], 6.2 + 0.5 * j, [1.6, 1.3, 1.8, 2, 3.4, 4.2][j]) }; }); // what hangs below the waist stays where it is, and stirs
        o.left_outer_streamer = { r: gust(260, 5.2, 4.5) }; o.left_belt = { sy: 1 / byL, r: -bodyL };
        o.left_mantle = { dy: -2.6 * brL, r: 0.35 * wave(t, 3.4, 0.5) * (st ? 0 : 1) * DEG }; o.left_far_collar = { dy: -1.8 * brL }; // collar and mantle ride the breath
        o.left_head = about('left_head', PIV, L[0]); k = L0[0] - L[0]; // the hair and the wing in it come a moment after the head
        o.left_hair_top = { r: (0.3 * k + 0.6 * wave(t, 3.1, 0.2) * idle) * DEG }; o.left_hair_back = { r: (0.45 * k + 0.9 * wave(t, 3.1, 0.6) * idle) * DEG };
        o.left_wing = { r: (0.8 * k + (st ? 0 : 7 * swing(s, 0.3, 0.5, 3) + 6 * swing(s, 2.5, 0.45, 3) + 5 * swing(ta, 0.1, 0.5, 3) + 1.2 * wave(t, 1.7))) * DEG };
        // the far arm, with the letter: waved while he talks; raised to be read out where the Moon is in the house, and held up beside the drawn one at his own house
        var up = (ans ? (tone === 'h' || own ? hold(ta, 0.05, 1.9, 0.3, 0.8) : 0) : 0) + rest * (tone === 'h' || own ? 0.55 : 0) + q.raise, talk = st ? 0 : hold(s, 0.15, 1.9, 0.25, 0.6) * idle;
        var fu = 3 * talk + 3.5 * up, ff = 9 * talk + 8.5 * up - 2.5 * (ans ? hold(ta, 0, 1.4, 0.3, 0.6) * (up > 0.05 ? 0 : 1) : 0), fh = (st ? 0 : (12 * swing(s, 0.25, 0.85, 3) + 9 * swing(s, 1.55, 0.6, 2)) * idle * (1 + 0.5 * play) + (ans && (tone === 'h' || own) ? 3.5 * swing(ta, 0.6, 1.1, 3) : 0)) - 5 * up + 4 * play;
        o.left_far_upper_arm = { r: clamp(fu, -3, 5) * DEG }; o.left_far_forearm = { r: clamp(ff, -4, 12) * DEG }; o.left_far_cuff = { r: clamp(0.3 * fh, -3, 4) * DEG }; o.left_far_hand = { r: clamp(0.7 * fh, -9, 13) * DEG }; // as far as the letter can go before what was painted under it shows
        o.left_scroll = { r: (st ? 0 : 3 * swing(s, 0.33, 0.85, 3) * idle + 2 * swing(ta, 0.66, 1.1, 3) * (ans && (tone === 'h' || own) ? 1 : 0)) * DEG }; o.left_far_fingers = { r: (st ? 0 : 2 * wave(t, 2.9)) * DEG };
        k = 1 + (st ? 0 : 0.13 * Math.max(0, wave(t, 1.3)) * Math.min(1, play + q.raise + (own ? 1 : 0))); o.left_seal = { sx: k, sy: k }; // its seal flares at his own house
        // the near arm, the open hand: it makes his point as he talks, and answers for him: offered for yes, a small wave off for no, rocked for so-so
        var nf = st ? 0 : keys(s, KF) * idle, nh = st ? 0 : (keys(s, KH) + 7 * swing(s, 1.35, 0.4, 2)) * idle, ng = st ? 0 : keys(s, KG) * idle, nu = st ? 0 : 2.5 * hold(s, 0.4, 2.2, 0.3, 0.8) * idle;
        nf += 5 * q.lift + 2 * q.reach; nh += -6 * q.reach; nu += 2.5 * q.lift;
        if (ans) { if (tone === 'g') { k = hold(ta, 0.1, 1.5, 0.28, 0.7); nf += 12 * k; nh += -13 * k; ng += 9 * k; nu += 3 * k; }
          else if (tone === 't') { k = hold(ta, 0.08, 1.15, 0.22, 0.5); nf += 9 * k; nh += 20 * k + 9 * swing(ta, 0.3, 0.75, 3); ng += -4 * k; nu += 2 * k; }
          else if (tone === 'h') { k = hold(ta, 0.2, 1.7, 0.35, 0.7); nf += 8 * k; nh += -5 * k; nu += 2 * k; }
          else { k = hold(ta, 0.12, 1.3, 0.3, 0.5); nf += 7 * k; nh += 11 * swing(ta, 0.2, 1.05, 2); ng += 4 * k; } }
        nf += rest * (tone === 'g' ? 8 : tone === 't' ? 4 : tone === 'h' ? 5 : 2); nh += rest * (tone === 'g' ? -9 : tone === 't' ? 12 : 0); ng += rest * (tone === 'g' ? 6 : 0);
        o.left_near_upper_arm = { r: clamp(nu, -2, 9) * DEG }; o.left_near_forearm = { r: clamp(nf, -6, 22) * DEG }; o.left_near_cuff = { r: 0.3 * nh * DEG }; o.left_near_hand = { r: clamp(0.7 * nh, -24, 26) * DEG }; o.left_near_fingers = { r: clamp(ng, -12, 14) * DEG };
        // ---- the writer ----
        var brR = st ? 0 : 0.5 + 0.5 * wave(t, 4.6, 1.3), byR = 1 + 0.009 * brR, bodyR = (1 * wave(t, 8.6, 2) * calm * (st ? 0 : 1) + 1.8 * q.lean + (h && !st ? 0.7 * hold(since, 0.05, (q.done || 0) + 0.4, 0.3, 0.6) : 0)) * DEG;
        o.right_torso = { sy: byR, r: bodyR };
        ['right_hem_near', 'right_hem_center', 'right_hem_far'].forEach(function (id, j) { o[id] = { sy: 1 / byR, r: -bodyR + gust(pin(id)[0], 6.6 + 0.4 * j, [1.5, 1.3, 1.7][j]) }; });
        o.right_hem_center_trim = { r: gust(840, 5.8, 0.9) }; o.right_hem_outer_trim = { r: gust(900, 5.8, 1.1) }; o.right_belt = { sy: 1 / byR, r: -bodyR };
        o.right_ribbon_drape = { r: gust(860, 5.4, 3) }; o.right_ribbon_sweep = { r: gust(960, 5.4, 3.4) }; o.right_ribbon_tip = { r: gust(1060, 5.4, 3.6) }; // his ribbon: three lengths, each a little behind the last
        o.right_mantle = { dy: -2.2 * brR, r: 0.3 * wave(t, 4.6, 1.8) * (st ? 0 : 1) * DEG }; o.right_mantle_feathers = { r: (st ? 0 : 1.1 * wave(t, 4.6, 2.2) * calm) * DEG }; o.right_collar = { dy: -1.6 * brR };
        o.right_head = { r: W[0] * DEG }; k = W0[0] - W[0];
        o.right_hair_cap = { r: (0.3 * k + (st ? 0 : 0.6 * wave(t, 3.7, 0.4) * (1 - W[3]))) * DEG }; o.right_hair_tail = { r: (0.5 * k + (st ? 0 : 1 * wave(t, 3.7, 0.8))) * DEG }; o.right_hair_strand = { r: 0.25 * k * DEG };
        o.right_wing = { r: (0.8 * k + (st ? 0 : 6 * swing(s, 1.5, 0.45, 3) + 6 * swing(s, 4.3, 0.5, 3) + 1.1 * wave(t, 2.1))) * DEG };
        var A = reach(W[1][0], W[1][1], W[2]), A0 = st ? A : reach(W0[1][0], W0[1][1], W0[2]); // the pen arm carries the point; the plume comes a hair behind the pen
        o.right_upper_arm = { r: A[0] * DEG }; o.right_forearm = { r: A[1] * DEG }; o.right_cuff = { r: A[2] * DEG }; o.right_hand = { r: A[3] * DEG }; o.right_pen = { r: W[2] * DEG };
        o.right_pen_plume = { r: clamp(1.1 * ((A0[0] + A0[1] + A0[2] + A0[3] + W0[2]) - (A[0] + A[1] + A[2] + A[3] + W[2])) + (st ? 0 : 1.5 * wave(t, 2.3)), -12, 12) * DEG };
        o.right_fingers = { r: (st ? 0 : 1.5 * wave(t, 3.3, 0.4)) * DEG }; o.right_thumb = { r: (st ? 0 : -1.5 * wave(t, 3.3, 0.7)) * DEG };
        k = st ? 0 : 1; o.right_relaxed_arm = { r: 2 * k * wave(t, 6.8) * calm * DEG }; o.right_relaxed_sleeve = { r: 3.2 * k * wave(t, 6.8, 0.5) * calm * DEG }; o.right_relaxed_tail = { r: (6 * k * wave(t, 6.8, 1.1) * calm) * DEG + gust(590, 5.6, 2.5) }; // his other arm at ease, the sleeve and its tail swinging after it
        // ---- the orbits: the one before them all turns a little; the upper one is the pen's own line, and is let go while a house's line stands in its place ----
        o.orbit_foreground_rise = { r: (st ? 0 : 0.45 * wave(t, 13)) * DEG };
        var g0 = q.gone || 0, a = h ? (st || g0 ? 0 : 1 - smooth(0.02, 0.5, since)) : (st || !g0 ? 1 : smooth(0.3, 0.5, since));
        o.orbit_upper = { al: a, dy: h && !g0 && !st ? -30 * easeOut(since / 0.6) : 0, r: (st ? 0 : 0.5 * wave(t, 11, 3)) * DEG };
        return o;
      } };
    return M;
  })();

  // ---- what she does at each house: how far the open hand rises (lift) and comes in toward her (reach), where she looks, how she leans, whether she
  // raises her glass, and how what the house holds moves over her fingers (th: swing or wind in degrees about the point piv, bob in the picture's
  // own measure, per the seconds of one going and coming) ----
  var ACT = {
    1: { raise: 1, look: -1, lean: -0.5 }, // herself: the glass comes up before her and she leans to it
    2: { lift: 0.6, reach: 0.5, look: 0.8, lean: 0.3, th: { hop: 1 } }, // the purse, weighed
    3: { lift: 0.9, reach: 0.8, look: 1, lean: 0.25, th: { swing: 7, per: 1.1, piv: [0, 44] } }, // the letter, brought near to read, and fluttering
    4: { lift: 1.3, reach: 0.3, look: 0.7, lean: 0.1, th: { swing: 9, per: 2.2, piv: [0, -58], glow: 1 } }, // the lantern held high, swinging from its ring
    5: { lift: 1, reach: 0.6, look: 1, lean: 0.4 }, // her own mask, brought before her face and played with
    6: { lift: 0.5, reach: 0.6, look: 0.8, lean: 0.5, th: { wind: 14, per: 1.6 } }, // the spool, winding
    7: { lift: 0.8, reach: 0.7, look: 0.9, lean: 0.6, th: { swing: 6, per: 2.6 } }, // the two rings
    8: { lift: 0.4, reach: 0.9, look: 0.6, lean: 0.25, th: { rattle: 4, per: 2 } }, // the lock, kept close, tried now and then
    9: { lift: 1.1, reach: 0.3, look: 1, lean: -0.25, th: { swing: 7, per: 2.8, piv: [0, 50], bob: 6 } }, // the ship, held out, riding
    10: { lift: 1.35, reach: 0.5, look: 0.8, lean: 0, th: { bob: 12, per: 3.4 } }, // the crown, held highest
    11: { lift: 1, reach: 0.4, look: 0.6, lean: 0.4, th: { toast: 14, per: 2.4 } }, // the cup, raised
    12: { lift: 0.2, reach: 0.5, look: -0.2, lean: -0.35, droop: 7, calm: 1, th: { breathe: 1, per: 4.8 } } }; // the bed: everything slower, her head gone to one side
  var NONE = { look: 0, lift: 0, reach: 0, raise: 0, lean: 0, droop: 0, calm: 0, play: 0 };
  function qOf(h, tone, holds) { // what a house asks of her when she has quite come to it; the day's standing of the house colours it
    var a = ACT[h]; if (!a) return NONE; var bad = tone === 't', dull = tone === 'm', near = tone === 'h';
    return { look: (a.look || 0) * (bad ? -0.7 : dull ? 0.5 : 1), lift: (a.lift || 0) * (bad ? 0.8 : dull ? 0.8 : near ? 1.1 : 1), reach: (a.reach || 0) * (bad ? -0.3 : 1) + (near ? 0.3 : 0), raise: (a.raise || 0) * (bad ? 0.45 : dull ? 0.7 : 1),
      lean: (a.lean || 0) * (bad ? -0.9 : dull ? 0.3 : 1) + (near ? (a.raise ? -0.35 : 0.35) : 0), droop: (a.droop || 0) + (dull ? 4 : 0), calm: (a.calm || 0) + (dull ? 0.4 : 0), play: h === (holds || 5) ? 1 : 0 };
  }
  function mixq(a, b, e) { var o = {}, k; for (k in NONE) o[k] = a[k] + (b[k] - a[k]) * e; return o; }
  function thingMove(m, t, tone) { // how what a house holds moves over her fingers: [turn in degrees, across, down, size, the point it turns about]
    m = m || {}; var r = 0, dx = 0, dy = -3 * wave(t, 3.1), k = 1, p = m.per || 2.4, ph;
    if (m.swing) r += m.swing * wave(t, p);
    if (m.wind) r += m.wind * wave(t, p);
    if (m.bob) dy -= m.bob * wave(t, p, 0.4);
    if (m.hop) { ph = (t % 1.8) / 1.8; if (ph < 0.5) dy -= 16 * Math.abs(Math.sin(ph * 4 * Math.PI)) * (1 - ph); r += 3 * wave(t, 0.9); }
    if (m.rattle) { ph = t % p; if (ph < 0.7) r += m.rattle * Math.sin(ph * 36) * (1 - ph / 0.7); }
    if (m.toast) { ph = (t % p) / p; r -= m.toast * Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 3); }
    if (m.breathe) k *= 1 + 0.025 * wave(t, p);
    if (tone === 't') { r += 2.2 * Math.sin(t * 31); dx += 1.5 * Math.sin(t * 47); } else if (tone === 'm') dy += 8; else if (tone === 'h') { dy -= 6; k *= 1.05; } else if (tone === 'g') dy -= 5 * Math.max(0, wave(t, 1.2));
    return [r, dx, dy, k, m.piv || [0, 0]];
  }

  // ---- what the houses hold, drawn flat (upright, (0, 0) in the middle, about 120 high), then set in enamel like the small pictures of the card ----
  function fl(ctx, d, col) { ctx.fillStyle = col; ctx.fill(P2(d)); }
  function ln(ctx, d, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(P2(d)); }
  function disc(ctx, x, y, r, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function ring(ctx, x, y, r, col, w) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke(); }
  function star(ctx, x, y, r, col, n, k, rot) { ctx.fillStyle = col; ctx.beginPath(); for (var i = 0; i < n * 2; i++) { var a = (rot || 0) + i * Math.PI / n - Math.PI / 2, rr = i % 2 ? r * k : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }
  var THING = {
    2: function (ctx, C) { fl(ctx, 'M-30,-22 C-40,-44 -14,-50 0,-38 C14,-50 40,-44 30,-22 Z', C.halo); fl(ctx, 'M-34,-12 C-50,20 -42,52 0,54 C42,52 50,20 34,-12 C20,-4 -20,-4 -34,-12 Z', C.halo); fl(ctx, 'M-30,-24 L30,-24 L26,-10 L-26,-10 Z', C.metal); disc(ctx, 50, 40, 15, C.metal); disc(ctx, 50, 40, 6, C.light); disc(ctx, 30, 56, 15, C.metal); disc(ctx, 30, 56, 6, C.light); star(ctx, 0, 20, 14, C.metal, 4, 0.42, 0); },
    3: function (ctx, C) { at(ctx, 0, 0, -8 * DEG, function () { fl(ctx, 'M-56,-36 L56,-36 L56,36 L-56,36 Z', C.light); ln(ctx, 'M-56,-36 L0,8 L56,-36', C.metal, 5); ln(ctx, 'M-56,36 L-16,-4 M56,36 L16,-4', C.metal, 3); disc(ctx, 0, 10, 14, C.halo); star(ctx, 0, 10, 8, C.light, 4, 0.42, 0); }); },
    4: function (ctx, C) { ring(ctx, 0, -56, 11, C.metal, 6); fl(ctx, 'M-30,-40 L30,-40 L22,-28 L-22,-28 Z', C.metal); fl(ctx, 'M-24,-28 L24,-28 L30,40 L-30,40 Z', C.light); fl(ctx, 'M0,-14 C14,2 12,20 0,28 C-12,20 -14,2 0,-14 Z', C.halo); ln(ctx, 'M-24,-28 L-30,40 M24,-28 L30,40 M0,-28 L0,-18', C.metal, 6); fl(ctx, 'M-36,40 L36,40 L28,54 L-28,54 Z', C.metal); },
    5: function (ctx, C) { fl(ctx, 'M-60,-16 C-42,-38 -14,-30 0,-12 C14,-30 42,-38 60,-16 C58,18 30,32 10,12 C4,6 -4,6 -10,12 C-30,32 -58,18 -60,-16 Z', C.light); ctx.fillStyle = C.ground; ctx.beginPath(); ctx.ellipse(-29, -6, 14, 8, -0.2, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(29, -6, 14, 8, 0.2, 0, TAU); ctx.fill(); ln(ctx, 'M60,-12 C72,10 70,34 62,54', C.metal, 5); disc(ctx, 52, -34, 16, C.halo); ln(ctx, 'M58,-34 A7,7 0 1 1 51,-41', C.light, 3); fl(ctx, 'M38,-22 C30,-14 24,-14 20,-20 C28,-24 34,-26 38,-22 Z', C.glass); },
    6: function (ctx, C) { fl(ctx, 'M-32,-48 L32,-48 L26,-34 L-26,-34 Z', C.metal); fl(ctx, 'M-26,34 L26,34 L32,48 L-32,48 Z', C.metal); fl(ctx, 'M-24,-34 L24,-34 L24,34 L-24,34 Z', C.glass); ln(ctx, 'M-24,-18 L24,-30 M-24,0 L24,-12 M-24,18 L24,6 M-24,34 L24,24', C.light, 2.6); ln(ctx, 'M24,14 C52,22 42,48 66,56', C.glass, 4); },
    7: function (ctx, C) { ring(ctx, -20, 6, 32, C.metal, 11); ring(ctx, 22, -8, 32, C.metal, 11); ctx.save(); ctx.beginPath(); ctx.rect(-6, -46, 22, 30); ctx.clip(); ring(ctx, -20, 6, 32, C.metal, 11); ctx.restore(); star(ctx, 22, -44, 13, C.light, 4, 0.42, Math.PI / 4); },
    8: function (ctx, C) { ln(ctx, 'M-22,-26 C-22,-68 22,-68 22,-26', C.metal, 11); fl(ctx, 'M0,58 C-58,18 -54,-30 -25,-30 C-10,-30 0,-18 0,-8 C0,-18 10,-30 25,-30 C54,-30 58,18 0,58 Z', C.halo); disc(ctx, 0, 6, 9, C.ground); fl(ctx, 'M-5,10 L5,10 L8,30 L-8,30 Z', C.ground); at(ctx, 52, 34, 0.5, function () { ring(ctx, 0, 0, 9, C.metal, 5); ln(ctx, 'M9,0 L40,0 M30,0 L30,10 M38,0 L38,8', C.metal, 5); }); },
    9: function (ctx, C) { ln(ctx, 'M0,24 L0,-60', C.metal, 5); fl(ctx, 'M7,-54 C42,-32 46,-6 42,14 L7,14 Z', C.light); fl(ctx, 'M-7,-42 C-36,-24 -40,-4 -36,14 L-7,14 Z', C.light); fl(ctx, 'M0,-64 L24,-57 L0,-50 Z', C.halo); fl(ctx, 'M-58,22 L58,22 C48,46 22,54 0,54 C-22,54 -48,46 -58,22 Z', C.metal); ln(ctx, 'M-66,64 q11,-11 22,0 t22,0 t22,0 t22,0 t22,0 t22,0', C.glass, 4); },
    10: function (ctx, C) { fl(ctx, 'M-48,30 L-56,-30 L-28,-4 L0,-48 L28,-4 L56,-30 L48,30 Z', C.metal); fl(ctx, 'M-50,30 L50,30 L50,46 L-50,46 Z', C.metal); disc(ctx, -56, -34, 8, C.light); disc(ctx, 0, -54, 9, C.light); disc(ctx, 56, -34, 8, C.light); star(ctx, 0, 6, 13, C.halo, 4, 0.42, 0); ln(ctx, 'M-44,38 L44,38', C.ground, 3); },
    11: function (ctx, C) { fl(ctx, 'M-36,-54 L36,-54 C36,-12 20,6 0,8 C-20,6 -36,-12 -36,-54 Z', C.metal); fl(ctx, 'M-28,-46 L28,-46 C27,-36 24,-28 20,-22 L-20,-22 C-24,-28 -27,-36 -28,-46 Z', C.halo); fl(ctx, 'M-5,6 L5,6 L5,40 L-5,40 Z', C.metal); fl(ctx, 'M-28,54 C-26,42 -10,38 0,38 C10,38 26,42 28,54 Z', C.metal); disc(ctx, 0, 22, 9, C.metal); },
    12: function (ctx, C) { fl(ctx, 'M-58,-46 L58,-46 L50,-30 L-50,-30 Z', C.halo); ln(ctx, 'M-58,-30 q9.6,12 19.3,0 t19.3,0 t19.3,0 t19.3,0 t19.3,0 t19.3,0', C.metal, 3); ln(ctx, 'M-50,-30 L-50,44 M50,-30 L50,44', C.metal, 6); fl(ctx, 'M-46,-4 C-46,-16 -16,-16 -16,-4 L-16,10 L-46,10 Z', C.light); fl(ctx, 'M-54,10 L54,10 L54,32 L-54,32 Z', C.light); fl(ctx, 'M-10,8 L54,8 L54,32 L-10,32 Z', C.glass); star(ctx, 0, -64, 10, C.light, 4, 0.4, 0); }
  };
  // What a house holds is cut out of her own stuffs (MOVES.stuff: patches of her picture, laid mirrored so that they repeat without a seam). The flat
  // drawing gives the shapes, each colour of it one stuff; then a light from the upper left along its edges, a gold wire run round it, a dark seat.
  function stuffOf(S, T) {
    if (T.stuff) return T.stuff; var out = {}, name, a, b;
    for (name in S.M.stuff) { var d = S.M.stuff[name], p = S.by[d[0]], k = p.at[2] / p.box[2], w = Math.max(8, Math.round(d[3] * k)), c = cv(w * 2, w * 2), g = c.getContext('2d'), sx = p.at[0] + (d[1] - p.box[0]) * k, sy = p.at[1] + (d[2] - p.box[1]) * k;
      for (a = 0; a < 2; a++) for (b = 0; b < 2; b++) { g.save(); g.translate(a ? 2 * w : 0, b ? 2 * w : 0); g.scale(a ? -1 : 1, b ? -1 : 1); g.drawImage(T.cv, sx, sy, w, w, 0, 0, w, w); g.restore(); }
      if (d[4]) { g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgba(252,246,232,' + d[4] + ')'; g.fillRect(0, 0, w * 2, w * 2); g.globalCompositeOperation = 'source-over'; } // made paler: paper, sails and linen are whiter than her skirt
      out[name] = { cv: c, k: k }; }
    return (T.stuff = out);
  }
  function thingOf(S, h, T) {
    var px = TPX, st = stuffOf(S, T), flat = cv(px, px), g = flat.getContext('2d'), e = px / 176, SC = 1.16 * e, tk = px / S.M.thingH, c = cv(px, px), q = c.getContext('2d'), m = cv(px, px), mq = m.getContext('2d'), i;
    function pat(name) { var x = st[name], p = g.createPattern(x.cv, 'repeat'); if (p.setTransform) p.setTransform(new DOMMatrix().scaleSelf(tk / x.k / SC)); return p; } // her stuff at the size it has in her picture
    g.translate(px / 2, px / 2 + 4 * e); g.scale(SC, SC); THING[h](g, { metal: pat('gold'), light: pat('ivory'), halo: pat('red'), glass: pat('teal'), ground: '#1A0F1C' });
    for (i = 0; i < 20; i++) q.drawImage(flat, 3.5 * e * Math.cos(i * TAU / 20), 3.5 * e * Math.sin(i * TAU / 20)); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#1C0E06'; q.fillRect(0, 0, px, px); q.globalCompositeOperation = 'source-over'; // the seat
    for (i = 0; i < 20; i++) mq.drawImage(flat, 2.3 * e * Math.cos(i * TAU / 20), 2.3 * e * Math.sin(i * TAU / 20)); mq.globalCompositeOperation = 'source-in'; mq.fillStyle = K.goldFill(mq, 0, 0, px, px); mq.fillRect(0, 0, px, px); q.drawImage(m, 0, 0); // the wire
    q.drawImage(flat, 0, 0);
    function rim(dx, dy, col, al) { mq.globalCompositeOperation = 'source-over'; mq.clearRect(0, 0, px, px); mq.drawImage(flat, 0, 0); mq.globalCompositeOperation = 'destination-out'; mq.drawImage(flat, dx, dy); mq.globalCompositeOperation = 'source-in'; mq.fillStyle = col; mq.fillRect(0, 0, px, px); q.globalAlpha = al; q.drawImage(m, 0, 0); q.globalAlpha = 1; }
    rim(1.5 * e, 1.5 * e, '#FFF6DC', 0.5); rim(-1.5 * e, -1.5 * e, '#1A0C04', 0.45); // light along its upper left edges, shade along its lower right
    return c;
  }


  // ---- what a house holds, as a LINE: its outline and the two or three lines that tell what it is, in the order a pen would make them (upright, (0, 0) in the
  // middle, about 120 high, as in THING). M: go to; L: line; C, Q: curves; Z: back to where the stroke began; O: round a middle (x, y, radius, from, to, in
  // degrees). One who has `draws` in MOVES (Mercury's writer) makes this line with the point of a piece, over time, where another would hold the thing: about a
  // second for the whole of it, twelve steps to the second, then a small flourish. While the house is read it stands in the air, a light laid under it, a glint
  // running along it now and then; when the bead moves on it lifts and thins away while the next is begun. ----
  var LINE = {
    1: ['O 0 -18 33 100 460', 'M -5 15 L -7 52 Q 0 62 7 52 L 5 15', 'M -17 -29 Q -6 -42 10 -38'], // the glass
    2: ['M -26 -16 C -56 10 -50 52 -4 54 C 42 52 48 10 18 -16', 'M -26 -16 C -44 -44 -16 -50 -4 -30 C 8 -50 36 -44 18 -16', 'M -28 -16 L 20 -16', 'O 44 42 12 -90 270'], // the purse, and a coin by it
    3: ['M -54 -34 L 54 -34 L 54 34 L -54 34 Z', 'M -54 -34 L 0 8 L 54 -34', 'O 0 9 9 -90 270'], // the letter and its seal
    4: ['O 0 -52 8 90 450', 'M -26 -42 L 26 -42 L 20 -30 L 28 38 L -28 38 L -20 -30 Z', 'M -34 38 L 34 38 L 27 52 L -27 52 Z', 'M 0 -12 C 13 4 11 20 0 26 C -11 20 -13 4 0 -12'], // the lantern and its flame
    5: ['M -58 -16 C -42 -38 -14 -30 0 -12 C 14 -30 42 -38 58 -16 C 56 18 30 32 10 12 C 4 6 -4 6 -10 12 C -30 32 -56 18 -58 -16', 'M -42 -6 Q -29 -17 -16 -6 Q -29 3 -42 -6', 'M 16 -6 Q 29 -17 42 -6 Q 29 3 16 -6', 'M 56 -10 C 68 12 66 34 58 54'], // the mask on its stick
    6: ['M -50 -52 L 14 -52 L 14 -38 L 2 -38 L 2 38 L 14 38 L 14 52 L -50 52 L -50 38 L -38 38 L -38 -38 L -50 -38 Z', 'M -38 -20 L 2 -30', 'M -38 2 L 2 -8', 'M -38 24 L 2 14', 'M 2 26 C 30 34 22 -18 47 -32', 'M 30 58 L 50 -28 C 53 -42 43 -44 46 -30'], // the spool with its two rims, the thread wound on it, and the needle the thread runs to, eye up
    7: ['O -19 8 30 20 380', 'O 21 -6 30 200 560', 'M 21 -52 L 29 -42 L 21 -32 L 13 -42 Z'], // the two rings, a stone on one
    8: ['M -21 -26 C -21 -66 21 -66 21 -26', 'M 0 56 C -56 18 -52 -30 -25 -30 C -10 -30 0 -18 0 -8 C 0 -18 10 -30 25 -30 C 52 -30 56 18 0 56', 'O 0 6 7 90 450', 'M -3 12 L -6 28 L 6 28 L 3 12'], // the lock and its keyhole
    9: ['M -56 22 L 56 22 C 46 46 22 54 0 54 C -22 54 -46 46 -56 22', 'M 0 22 L 0 -60', 'M 6 -54 C 40 -32 44 -6 40 13 L 6 13 Z', 'M -6 -42 C -34 -24 -38 -4 -34 13 L -6 13 Z'], // the ship
    10: ['M -48 44 L -48 28 L -55 -28 L -28 -4 L 0 -46 L 28 -4 L 55 -28 L 48 28 L 48 44 Z', 'M -48 28 L 48 28', 'O -55 -34 5 90 450', 'O 0 -52 5 90 450', 'O 55 -34 5 90 450'], // the crown and its three pearls
    11: ['M -34 -52 L 34 -52 C 34 -12 20 6 0 8 C -20 6 -34 -12 -34 -52', 'M -31 -34 Q 0 -27 31 -34', 'M 0 8 L 0 38', 'M -26 52 C -24 42 -10 38 0 38 C 10 38 24 42 26 52 Z'], // the cup, the wine in it
    12: ['M -52 -22 L -52 46', 'M -52 12 L 52 12 L 52 46', 'M -52 30 L 52 30', 'M -44 12 C -44 -4 -14 -4 -14 12', 'M 34 -52 C 12 -46 12 -16 34 -10 C 22 -22 22 -40 34 -52'] // the bed, and the moon over it
  }, LTURN = { 3: -8 }, LINES = {}, LEAD = 2 / 12, FLICK = 3 / 12;
  function lineOf(h) { // a house's line, measured: each stroke as a run of points with how far along it each lies, and the seconds between which the pen is on it
    if (LINES[h] !== undefined) return LINES[h]; if (!LINE[h]) return (LINES[h] = null);
    var rot = (LTURN[h] || 0) * DEG, co = Math.cos(rot), si = Math.sin(rot), S = [], t = 0, i;
    LINE[h].forEach(function (d) {
      var tk = d.split(' '), k = 0, p = [], x = 0, y = 0, x0 = 0, y0 = 0, j, n, m, c, a, bx, by;
      function to(px, py) { p.push(px * co - py * si, px * si + py * co); x = px; y = py; }
      while (k < tk.length) { c = tk[k++]; a = tk.slice(k, k + 6).map(Number); bx = x; by = y;
        if (c === 'M') { to(a[0], a[1]); x0 = x; y0 = y; k += 2; } else if (c === 'L') { to(a[0], a[1]); k += 2; } else if (c === 'Z') to(x0, y0);
        else if (c === 'Q') { for (j = 1; j <= 10; j++) { n = j / 10; m = 1 - n; to(m * m * bx + 2 * n * m * a[0] + n * n * a[2], m * m * by + 2 * n * m * a[1] + n * n * a[3]); } k += 4; }
        else if (c === 'C') { for (j = 1; j <= 14; j++) { n = j / 14; m = 1 - n; to(m * m * m * bx + 3 * m * m * n * a[0] + 3 * m * n * n * a[2] + n * n * n * a[4], m * m * m * by + 3 * m * m * n * a[1] + 3 * m * n * n * a[3] + n * n * n * a[5]); } k += 6; }
        else if (c === 'O') { n = Math.max(8, Math.ceil(Math.abs(a[4] - a[3]) / 15)); for (j = 0; j <= n; j++) { m = (a[3] + (a[4] - a[3]) * j / n) * DEG; to(a[0] + a[2] * Math.cos(m), a[1] + a[2] * Math.sin(m)); } k += 5; } }
      var cum = [0]; for (j = 2; j < p.length; j += 2) cum.push(cum[cum.length - 1] + Math.hypot(p[j] - p[j - 2], p[j + 1] - p[j - 1]));
      S.push({ p: p, cum: cum, len: cum[cum.length - 1] });
    });
    for (i = 0; i < S.length; i++) { if (i) t += Math.max(0.04, Math.hypot(S[i].p[0] - S[i - 1].p[S[i - 1].p.length - 2], S[i].p[1] - S[i - 1].p[S[i - 1].p.length - 1]) / 1300); S[i].t0 = t; t += S[i].len / 520; S[i].t1 = t; } // the pen crosses to the next stroke faster than it draws
    var T = clamp(t, 0.9, 1.3); for (i = 0; i < S.length; i++) { S[i].t0 *= T / t; S[i].t1 *= T / t; }
    return (LINES[h] = { s: S, T: T });
  }
  function along(st, l) { var c = st.cum, n = c.length, i = 1; while (i < n - 1 && c[i] < l) i++; var f = c[i] > c[i - 1] ? clamp((l - c[i - 1]) / (c[i] - c[i - 1]), 0, 1) : 0; return [st.p[2 * i - 2] + (st.p[2 * i] - st.p[2 * i - 2]) * f, st.p[2 * i - 1] + (st.p[2 * i + 1] - st.p[2 * i - 1]) * f, i]; } // a point so far along a stroke, and the first of its points not yet passed
  function penAt(L, u) { // where the pen is u seconds into the strokes, and whether it is on the line (1) or crossing to the next stroke (0)
    var S = L.s, i, a, f, q; if (u <= 0) return [S[0].p[0], S[0].p[1], 0];
    for (i = 0; i < S.length; i++) { if (u < S[i].t0) { a = S[i - 1].p; f = (u - S[i - 1].t1) / (S[i].t0 - S[i - 1].t1); return [a[a.length - 2] + (S[i].p[0] - a[a.length - 2]) * f, a[a.length - 1] + (S[i].p[1] - a[a.length - 1]) * f, 0]; }
      if (u <= S[i].t1) { q = along(S[i], S[i].len * (u - S[i].t0) / (S[i].t1 - S[i].t0)); return [q[0], q[1], 1]; } }
    a = S[S.length - 1].p; return [a[a.length - 2], a[a.length - 1], 0];
  }
  function lineDrawn(L, u, X) { // the line as far as the pen has come by u, as a path; X: where a point of it stands
    var P = new Path2D(), S = L.s, i, j, a, q, st;
    for (i = 0; i < S.length && u > S[i].t0; i++) { st = S[i]; q = along(st, u >= st.t1 ? st.len : st.len * (u - st.t0) / (st.t1 - st.t0)); a = X(st.p[0], st.p[1]); P.moveTo(a[0], a[1]);
      for (j = 1; j < q[2]; j++) { a = X(st.p[2 * j], st.p[2 * j + 1]); P.lineTo(a[0], a[1]); } a = X(q[0], q[1]); P.lineTo(a[0], a[1]); }
    return P;
  }
  function drawingOf(S, h, gone, since, t, still) { // how far the line of the house being read has come (u: seconds into its strokes), when it is whole (done), and the lines let go before it
    var dr = S.M.draws, L = h ? lineOf(h) : null, lead = dr.cast ? LEAD : 1 / 12, V = S.visit, id = Math.round((t - since) * 200), u, done;
    if (still) { S.visit = null; S.shed = []; return { L: L, u: 9, done: 0, lead: lead, shed: [] }; }
    if (V && (t < V.t - 1e-6 || t - V.t > 1.5)) { V = S.visit = null; S.shed = []; } // the clock was moved: nothing is remembered
    if (!V || V.id !== id) { // the bead has come to another house: the line that stood there is let go, as far as it had come
      S.shed = (S.shed || []).filter(function (e) { return t - e.t < 0.9; });
      if (V && V.L) S.shed.push({ L: V.L, u: V.skip !== null && t - since - V.start >= V.skip ? 9 : t - since - V.start - lead, t: t - since });
      else if (!V && gone && gone.house && since < 0.9 && lineOf(gone.house)) S.shed.push({ L: lineOf(gone.house), u: 9, t: t - since }); // not seen being made: it is taken to have been whole
      S.from = V ? { since: t - since - V.start, done: V.done || 0 } : { since: 9, done: 0 }; // and what they were doing there, for the pose to pass on from
      V = S.visit = { id: id, L: L, h: h, start: t - since, skip: null, t: t };
    }
    V.t = t; V.wall = Date.now(); V.done = 0; if (!L) return { L: null, u: 0, done: 0, lead: lead, shed: S.shed, from: S.from };
    done = V.skip !== null ? Math.min(V.skip, lead + L.T) : lead + L.T; u = V.skip !== null && since >= V.skip ? L.T + (since - V.skip) : Math.max(0, since - lead); // a tap while it is being made finishes it at once
    V.done = done; return { L: L, u: u, done: done, lead: lead, shed: S.shed, from: S.from };
  }
  function showLine(ctx, S, st, t, tq, since, nib) { // the line in the air: light laid under it, then the wire as fine as the card's own; what was let go lifts and thins away
    var D = S.D, dr = S.M.draws, k = 500 / D.r, sc = dr.h / 120 * k, ax = (dr.at[0] - D.cx) * k, ay = (dr.at[1] - D.cy) * k, w = dr.wire || 3, L = st.L, i, e, g, P;
    function lay(L1, u, al, lift, grow, glow) { if (al <= 0.01) return;
      P = lineDrawn(L1, u, function (x, y) { return [ax + x * sc * grow, ay + y * sc * grow - lift]; }); ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,200,112,' + Math.min(1, 0.13 * al * glow) + ')'; ctx.lineWidth = w * 4.4; ctx.stroke(P); ctx.strokeStyle = 'rgba(255,224,160,' + Math.min(1, 0.2 * al * glow) + ')'; ctx.lineWidth = w * 2; ctx.stroke(P);
      ctx.globalCompositeOperation = 'source-over'; K.wire(ctx, P, w * (0.4 + 0.6 * al), al); ctx.restore(); }
    for (i = 0; i < st.shed.length; i++) { e = st.shed[i]; g = (t - e.t) / 0.8; if (g >= 0 && g < 1) lay(e.L, e.u, Math.pow(1 - g, 1.5), 38 * easeOut(g), 1, 1); }
    if (!L) return; var u = st.u, T = L.T, made = u >= T, f = made ? (u - T) / 0.55 : 0, peak = made ? Math.max(0, 1 - Math.abs(u - T - 1 / 12) / 0.13) : 0, grow = made ? (1 + 0.07 * (1 - easeOut(f))) * (1 + 0.012 * wave(tq, 4.1)) : 1;
    if (dr.cast && nib && since > 0 && u < T + FLICK * 1.6) { // the thread from the pen's point to where the line begins: it leaves the point first, and is let go with the flourish
      var a = L.s[0].p, bx = ax + a[0] * sc, by = ay + a[1] * sc, cx = nib[0] + (bx - nib[0]) * 0.12 - 20, cy = nib[1] + (by - nib[1]) * 0.6, n = Math.ceil(14 * clamp(since / st.lead, 0, 1)), al = made ? 1 - (u - T) / (FLICK * 1.6) : 1, j, m;
      P = new Path2D(); P.moveTo(nib[0], nib[1]); for (j = 1; j <= n; j++) { m = j / 14; P.lineTo((1 - m) * (1 - m) * nib[0] + 2 * m * (1 - m) * cx + m * m * bx, (1 - m) * (1 - m) * nib[1] + 2 * m * (1 - m) * cy + m * m * by); }
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,214,140,' + 0.16 * al + ')'; ctx.lineWidth = w * 2.6; ctx.stroke(P); ctx.globalCompositeOperation = 'source-over'; K.wire(ctx, P, w * 0.62 * (0.4 + 0.6 * al), 0.85 * al, true); ctx.restore(); }
    lay(L, u, 1, made ? 2 * wave(tq, 5.3) : 0, grow, 1 + 2.6 * peak);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (!made && u > 0) { var pt = penAt(L, u); if (pt[2]) star8(ctx, ax + pt[0] * sc, ay + pt[1] * sc, 15, 0.95); if (nib) star8(ctx, nib[0], nib[1], pt[2] ? 13 : 7, 0.8); } // a light at the point of the pen and where the line is growing
    else if (made) { if (peak > 0.01) { e = L.s[L.s.length - 1].p; star8(ctx, ax + e[e.length - 2] * sc, ay + e[e.length - 1] * sc, 60 * peak, peak, '#FFF6DE'); }
      g = ((tq + 0.9) % 3.4) / 0.75; if (g < 1 && u > T + 0.8) { var tot = 0; for (i = 0; i < L.s.length; i++) tot += L.s[i].len; var l = g * tot; for (i = 0; i < L.s.length - 1 && l > L.s[i].len; i++) l -= L.s[i].len; e = along(L.s[i], l); star8(ctx, ax + e[0] * sc * grow, ay + e[1] * sc * grow, 20 * Math.sin(Math.PI * g) + 4, 0.9); } } // now and then a glint runs along it
    ctx.restore();
  }
  function ready() { return !!(root.TSPaint && root.TSPaint.isReady && root.TSPaint.isReady()); }
  function thingFor(S, h, T) { T = T || S.plain; if (!T.things[h] && THING[h] && S.ready) T.things[h] = thingOf(S, h, T); return T.things[h] || null; }
  function bakeNext(S) { // what the houses hold is made one at a time while nothing is asked of her, never in the middle of a movement: for the sheet she will be shown in
    var T = S.want ? sheetFor(S, S.want[0], S.want[1]) : S.plain, key = S.want ? sheetKey(S.M, S.want[0], S.want[1]) : ''; if (T.key !== key) { setTimeout(function () { bakeNext(S); }, 60); return; } // her sheet is still being coloured
    if (S.warm !== T.key) { S.warm = T.key; var wg = S.cache.getContext('2d'); wg.setTransform(1, 0, 0, 1, 0, 0); wg.globalAlpha = 1; wg.drawImage(T.cv, 0, 0, 2, 2, 0, 0, 2, 2); if (S.bg) wg.drawImage(groundOf(S, S.want ? S.want[0] : null), 0, 0, 2, 2, 0, 0, 2, 2); wg.clearRect(0, 0, 2, 2); } // the sheet and the ground are unpacked now, in a corner the round stage never shows: one who has nothing to make ahead would otherwise unpack them in the first frame of coming out
    for (var h = 2; S.M.held && h <= 12; h++) if (THING[h] && !T.things[h]) { thingFor(S, h, T); setTimeout(function () { bakeNext(S); }, 40); return; }
  }
  function setOf(who) {
    var S = SETS[who]; if (S) return S; var D = root.TSPuppetData[who], n = 0, need = 1 + (D.bg ? 1 : 0);
    var M = MOVES[who], pcs = D.pieces.map(function (p) { var o = {}, k; for (k in p) o[k] = p[k]; if (M.parent && M.parent[p.id]) o.parent = M.parent[p.id]; return o; }); // a piece may be hung from another than the pack says (his crown from his hand)
    S = SETS[who] = { D: D, M: M, ready: false, key: null, sheets: {}, plain: null, last: null, grounds: {}, rgb: null, by: {}, under: {}, order: pcs.slice().sort(function (a, b) { return b.z - a.z; }), cache: cv(CS, CS), W: {} };
    pcs.forEach(function (p) { S.by[p.id] = p; });
    pcs.forEach(function (p) { for (var a = p.parent, n = 0; a && n < 20; a = S.by[a] ? S.by[a].parent : null, n++) if (a === M.held) { S.under[p.id] = 1; break; } }); // what hangs from her own thing goes away with it
    function got() { if (++n >= need) { S.plain = { key: '', cv: S.atlas, done: true, things: {}, stuff: null }; S.ready = true; if (S.want) { groundOf(S, S.want[0]); sheetFor(S, S.want[0], S.want[1]); } setTimeout(function () { bakeNext(S); }, 60); } } // her ground is coloured for this person as soon as it has come, not when she is first shown
    S.atlas = new Image(); S.atlas.onload = got; S.atlas.src = D.atlas; if (D.bg) { S.bg = new Image(); S.bg.onload = got; S.bg.src = D.bg.src; }
    return S;
  }
  // ---- her colours for this person and this mood. The card's ground takes the day master's colour, and so does hers; her clothes go to a colour that
  // sits beside it (DRESS: the hue her own dress colour is taken to, and how much richer and lighter; a water card leaves her as she was painted), and
  // the mood works on her clothes as it works on the card (TSPaint.MOOD: duller and darker on a tired or a low day). Gold, ivory, her hair, her
  // halo and her glass are not touched. The sheet is coloured piece by piece between frames, ahead of the moment she is wanted. ----
  var DRESS = { wood: [158, 1, 1, 0.6], fire: [332, 1.2, 1.08, 0.3], earth: [72, 1.05, 1.05, 0.3], metal: [208, 0.5, 1.04, 0.5] }, MOODK = 0.85; // by day master: [the hue, how much richer, how much lighter, how much of the painted variation of hue is kept]
  function moodOf(look) { var M = root.TSPaint && root.TSPaint.MOOD, m = M && look ? M[look] : null; return !m || (m[1] === 1 && m[2] === 1) ? null : [1 + (m[1] - 1) * MOODK, 1 + (m[2] - 1) * MOODK]; } // look: the mood given today, by its name
  function hdist(a, b) { var d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; } // how far apart two hues are, round the circle
  function hdiff(a, b) { return ((a - b + 540) % 360) - 180; } // one hue from another, signed
  function shifted(M, ground) { var P = root.TSPaint; return ground && ground !== (M.native || 'water') && P && P.TONE && P.TONE[ground] ? ground : ''; } // a card of another colour than the one she was painted for
  function sheetKey(M, ground, look) { var g = shifted(M, ground), m = moodOf(look) ? look : ''; return g || m ? g + '|' + m : ''; }
  function colourPiece(g, p, cloth, tone, dress, own, mood, hue, win) { // one piece of the sheet, in place
    var im = g.getImageData(p.at[0], p.at[1], p.at[2], p.at[3]), d = im.data, i, r, gg, b, mx, mn, l, dl, h, sat, w, t, n;
    for (i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue; r = d[i] / 255; gg = d[i + 1] / 255; b = d[i + 2] / 255; mx = Math.max(r, gg, b); mn = Math.min(r, gg, b); l = (mx + mn) / 2; dl = mx - mn; h = 0; sat = 0;
      if (dl > 1e-5) { sat = dl / (1 - Math.abs(2 * l - 1) + 1e-6); h = mx === r ? ((gg - b) / dl) % 6 : mx === gg ? (b - r) / dl + 2 : (r - gg) / dl + 4; h *= 60; if (h < 0) h += 360; }
      t = false;
      if (tone) { w = (1 - smooth(win[0], win[1], hdist(h, hue))) * smooth(0.05, 0.18, sat); if (w > 0.01) { n = hsl2rgb(tone[0] + hdiff(h, hue) * 0.5, clamp(sat * tone[1], 0, 1), clamp(l * tone[2], 0, 1)); r += (n[0] / 255 - r) * w; gg += (n[1] / 255 - gg) * w; b += (n[2] / 255 - b) * w; t = true; } } // what in her is of the ground's own colour (the night-blue ring of Venus's halo; the Sun's wine-red lining and face) goes with the ground
      if (cloth && dress && !t) { w = (1 - smooth(34, 54, hdist(h, own))) * smooth(0.02, 0.07, sat); if (w > 0.01) { n = hsl2rgb(dress[0] + hdiff(h, own) * (dress[3] === undefined ? 0.6 : dress[3]), clamp(sat * dress[1], 0, 1), clamp(l * dress[2], 0, 1)); r += (n[0] / 255 - r) * w; gg += (n[1] / 255 - gg) * w; b += (n[2] / 255 - b) * w; t = true; } }
      if (cloth && mood) { mx = Math.max(r, gg, b); mn = Math.min(r, gg, b); l = (mx + mn) / 2; r = (l + (r - l) * mood[0]) * mood[1]; gg = (l + (gg - l) * mood[0]) * mood[1]; b = (l + (b - l) * mood[0]) * mood[1]; t = true; } // the mood: duller (toward its own grey) and darker, or richer
      if (t) { d[i] = clamp(r, 0, 1) * 255; d[i + 1] = clamp(gg, 0, 1) * 255; d[i + 2] = clamp(b, 0, 1) * 255; }
    }
    g.putImageData(im, p.at[0], p.at[1]);
  }
  function sheetFor(S, ground, look, now) { // the sheet to cut her pieces from: coloured for this person and mood. If it is not made yet it is begun, and until it is done the last one made serves
    var key = sheetKey(S.M, ground, look); if (!key) return S.plain; var T = S.sheets[key]; if (T && T.done) return T;
    if (!T) {
      var P = root.TSPaint, c = cv(S.atlas.naturalWidth, S.atlas.naturalHeight), g = c.getContext('2d', { willReadFrequently: true }), tone = shifted(S.M, ground) ? P.TONE[ground] : null, dress = tone ? (S.M.dress || DRESS)[ground] || null : null, mood = moodOf(look), q = S.D.pieces.slice(), cl = {}, keep = {}, hue = S.M.hue === undefined ? 226 : S.M.hue, win = S.M.win || [22, 40];
      (S.M.cloth || []).forEach(function (id) { cl[id] = 1; }); (S.M.keep || []).forEach(function (id) { keep[id] = 1; }); g.drawImage(S.atlas, 0, 0); T = S.sheets[key] = { key: key, cv: c, done: false, things: {}, stuff: null };
      T.step = function (all) { var t0 = Date.now(); try { while (q.length && (all || Date.now() - t0 < 10)) { var p = q.pop(); colourPiece(g, p, !!cl[p.id], keep[p.id] ? null : tone, dress, S.M.own, mood, hue, win); } } catch (err) { q.length = 0; T.failed = true; } // where the sheet may not be read she stays as she was painted
        if (!q.length) { T.done = true; if (T.failed) T.cv = S.atlas; S.key = null; S.last = T; } else setTimeout(function () { T.step(); }, 0); };
      if (now) T.step(true); else setTimeout(function () { T.step(); }, 0);
    }
    return T.done ? T : (S.last || S.plain);
  }
  function hsl2rgb(h, s, l) { function f(n) { var k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); } h = ((h % 360) + 360) % 360; return [f(0), f(8), f(4)]; }
  function groundOf(S, ground) { // her ground in the colour of this person's card: what is of its own colour (Venus's blue, the Sun's wine red) goes to the element's, as the card's own ground does; its gold stays gold
    var P = root.TSPaint, tone = P && P.TONE ? P.TONE[ground] : null, gh = S.M.hue === undefined ? 226 : S.M.hue, gw = S.M.gwin || [36, 66]; if (!S.bg || !tone || ground === (S.M.native || 'water')) return S.bg; if (S.grounds[ground]) return S.grounds[ground];
    var c = cv(S.bg.naturalWidth, S.bg.naturalHeight), g = c.getContext('2d'), i; g.drawImage(S.bg, 0, 0);
    try {
      var im = g.getImageData(0, 0, c.width, c.height), d = im.data;
      for (i = 0; i < d.length; i += 4) { var q = P.toHsl(d[i], d[i + 1], d[i + 2]), w = (1 - smooth(gw[0], gw[1], hdist(q[0], gh))) * smooth(0.05, 0.18, q[1]); if (w < 0.01) continue;
        var n = hsl2rgb(tone[0] + hdiff(q[0], gh) * 0.5, clamp(q[1] * tone[1], 0, 1), clamp(q[2] * tone[2], 0, 1)); d[i] += (n[0] - d[i]) * w; d[i + 1] += (n[1] - d[i + 1]) * w; d[i + 2] += (n[2] - d[i + 2]) * w; }
      g.putImageData(im, 0, 0);
    } catch (err) { var m = hsl2rgb(tone[0], Math.min(1, 0.6 * tone[1]), 0.3); g.globalCompositeOperation = 'color'; g.fillStyle = css(m, 0.92); g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over'; } // where the picture may not be read, the whole of it is washed in that colour
    return (S.grounds[ground] = c);
  }
  function world(S, pose, id) { // where a piece stands: its parent's place, then its own turn about its pin
    var w = S.W[id]; if (w) return w; var p = S.by[id]; if (!p) return (S.W[id] = [1, 0, 0, 1, 0, 0]);
    var ps = pose[id], m = [1, 0, 0, 1, 0, 0];
    if (ps) { var c = Math.cos(ps.r || 0), s = Math.sin(ps.r || 0), sx = ps.sx || 1, sy = ps.sy || 1, ax = p.pin[0], ay = p.pin[1]; m = [c * sx, s * sx, -s * sy, c * sy, ax + (ps.dx || 0) - (c * sx * ax - s * sy * ay), ay + (ps.dy || 0) - (s * sx * ax + c * sy * ay)]; }
    return (S.W[id] = p.parent ? mul(world(S, pose, p.parent), m) : m);
  }
  function build(S, pose, held, ground, T) { // all the pieces laid down, from the back to the front; held: what stands over her open hand in place of her own thing
    var D = S.D, M = S.M, g = S.cache.getContext('2d'), sc = CS / (2 * D.r), V = [sc, 0, 0, sc, -(D.cx - D.r) * sc, -(D.cy - D.r) * sc], i, p, m; S.W = {}; S.pose = pose;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, CS, CS); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (S.bg) { g.setTransform(V[0], V[1], V[2], V[3], V[4], V[5]); g.drawImage(groundOf(S, ground), D.bg.box[0], D.bg.box[1], D.bg.box[2], D.bg.box[3]); }
    for (i = 0; i < S.order.length; i++) {
      p = S.order[i];
      if (held && p.id === M.held) { // it rides her hand and stays upright
        var w = world(S, pose, M.hand), r = held.r * DEG - Math.atan2(w[1], w[0]), c = Math.cos(r), s = Math.sin(r), k = held.k * M.thingH / TPX, px = held.pv[0], py = held.pv[1];
        if (M.heldUp) w = mul([1, 0, 0, 1, 0, -M.heldUp], w);
        m = mul(V, mul(w, [k * c, k * s, -k * s, k * c, M.heldAt[0] + held.dx + k * (px - (c * px - s * py)), M.heldAt[1] + held.dy + k * (py - (s * px + c * py))]));
        g.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); g.globalAlpha = held.al; g.drawImage(held.cv, -TPX / 2, -TPX / 2); g.globalAlpha = 1; continue;
      }
      if (held && S.under[p.id]) continue;
      var fa = pose[p.id] ? pose[p.id].al : undefined; if (fa !== undefined) { if (fa < 0.004) continue; g.globalAlpha = fa; } // a pose may show a piece fainter (al), or not at all
      m = mul(V, world(S, pose, p.id)); g.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); g.drawImage(T.cv, p.at[0], p.at[1], p.at[2], p.at[3], p.box[0], p.box[1], p.box[2], p.box[3]);
      if (fa !== undefined) g.globalAlpha = 1;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  function prepare(who, ground, look) { if (!MOVES[who] || !root.TSPuppetData || !root.TSPuppetData[who]) return false; var S = setOf(who); S.want = [ground, look]; if (S.ready) { if (ground) groundOf(S, ground); sheetFor(S, ground, look); setTimeout(function () { bakeNext(S); }, 80); } return true; } // her pieces are sent for ahead of the moment she is wanted
  function draw(ctx, who, cx, cy, R, t, o) { // o: { ground, look, rgb, house, tone, ang, since, gone: { house, tone, since }, still, al }
    o = o || {}; if (!MOVES[who] || !root.TSPuppetData || !root.TSPuppetData[who]) return false; var S = setOf(who), D = S.D, M = S.M; if (!S.ready) return false; if (o.rgb && !S.rgb) S.rgb = o.rgb;
    var k = R / 500, tq = o.still ? 0 : Math.floor(t * 12 + 1e-6) / 12, h = o.house || 0, tone = o.tone || '', since = o.still || o.since === undefined ? 9 : Math.max(0, Math.floor(o.since * 12 + 1e-6) / 12), i;
    if ((M.span || M.draws) && !o.still && o.since !== undefined) since = Math.max(0, tq - Math.ceil((t - o.since) * 12 - 1e-6) / 12); // one whose answer runs long (span), or who draws, counts the twelfths since the bead came on the same beat as the pieces move: the moment it came is then one number for the whole visit
    var g0 = o.gone && !o.still ? o.gone : null, h0 = g0 ? g0.house || 0 : 0, e = easeOut(since / 0.6), q = mixq(qOf(h0, g0 ? g0.tone || '' : '', M.holds), qOf(h, tone, M.holds), e);
    var T = sheetFor(S, o.ground, o.look, !!o.still);
    var Dw = M.draws ? drawingOf(S, h, g0, since, tq, !!o.still) : null; q.house = h; q.tone = tone; q.gone = h0; q.since = since; q.still = !!o.still; // what a pose may want to know beside q: the house, how it stands, how long since the bead came
    if (Dw) { q.done = Dw.done; if (g0 && Dw.from) q.from = { house: h0, tone: g0.tone || '', since: Dw.from.since, done: Dw.from.done }; if (Dw.L) { var dk = M.draws.h / 120, p1 = penAt(Dw.L, Dw.u), p0 = penAt(Dw.L, Dw.u - 1 / 12); q.pen = { x: p1[0] * dk, y: p1[1] * dk, x0: p0[0] * dk, y0: p0[1] * dk, down: Dw.u > 0 && Dw.u < Dw.L.T ? p1[2] : 0, lead: since / Dw.lead, flick: clamp((Dw.u - Dw.L.T) / FLICK, 0, 1) }; } } // where the line is growing, in her picture's measure from the line's middle, now and a twelfth of a second ago
    function inHand(x) { return M.held && x && x !== M.holds && x !== 1 && THING[x] ? x : 0; } // one who has no piece of her own to hold (held) holds nothing of a house's either
    var cur = inHand(h), prev = inHand(h0), changed = cur !== prev && !o.still, after = since >= PEAK - 1e-6 || !changed, shown = after ? cur : prev, pop = after && changed ? 1.16 - 0.16 * easeOut((since - PEAK) / 0.55) : 1, held = null;
    if (shown) { var mv = thingMove(ACT[shown].th, tq, after ? tone : ''), th = thingFor(S, shown, T); if (th) held = { cv: th, r: mv[0], dx: mv[1], dy: mv[2], k: mv[3] * pop, pv: mv[4], al: tone === 'm' && after ? 0.86 : 1 }; } else q.pop = pop; // her own mask comes back the same way
    var key = [tq, h, h0, tone, Math.min(since, M.span || 2), shown, held ? 1 : 0, o.ground || '', T.key, Dw && S.visit ? S.visit.skip : ''].join('|'); if (S.key !== key) { build(S, M.pose(tq, q), held, o.ground, T); S.key = key; }
    function U(pt) { return [(pt[0] - D.cx) / D.r * 500, (pt[1] - D.cy) / D.r * 500]; } // a place in her picture, on the stage
    function W(id) { return world(S, S.pose, id); }
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.globalAlpha *= o.al === undefined ? 1 : o.al; ctx.beginPath(); ctx.arc(0, 0, 500, 0, TAU); ctx.clip();
    ctx.drawImage(S.cache, -500, -500, 1000, 1000);
    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < (M.sky || []).length; i++) { var s = U(M.sky[i]), tw = 0.5 + 0.5 * wave(tq, 2.4 + (i % 4) * 0.7, i * 0.83); star8(ctx, s[0], s[1], M.sky[i][2] * (0.55 + 0.75 * tw), 0.15 + 0.55 * tw); }
    if (M.glass) { var gl = U(apply(W(M.glass), M.glint[0], M.glint[1])), gt = Math.max(0, wave(tq, 5.2, 0.6)); star8(ctx, gl[0], gl[1], 16 * gt + 30 * q.raise, 0.8 * Math.max(gt, Math.min(1, q.raise))); } // a light in her glass, or on his sceptre's sun
    var hp = U(apply(W(M.hand), M.heldAt[0], M.heldAt[1])), a, t2; hp[1] -= (M.heldUp || 0) / D.r * 500;
    if (changed && !after) for (i = 0; i < 5; i++) { a = i * TAU / 5 + since * 4; t2 = 92 * (1 - since / PEAK) + 16; star8(ctx, hp[0] + Math.cos(a) * t2, hp[1] + Math.sin(a) * t2, 9, 0.9); } // a gathering
    if (changed) { var pk = Math.max(0, 1 - Math.abs(since - PEAK) / 0.1); if (pk > 0.01) { star8(ctx, hp[0], hp[1], 190, pk, '#FFF6DE'); ctx.globalAlpha *= pk; ctx.fillStyle = '#FFF6DE'; ctx.beginPath(); ctx.arc(hp[0], hp[1], 58, 0, TAU); ctx.fill(); ctx.globalAlpha /= pk; } } // a peak of light, and it is there
    if ((shown || h === M.holds) && after && h) { var n = tone === 'g' ? 5 : tone === 'm' ? 1 : 3, on = easeOut(since / 0.6); for (i = 0; i < n; i++) { a = i * 2.1 + 0.4; t2 = Math.max(0, wave(tq, 1.5 + i * 0.4, i * 0.5)); star8(ctx, hp[0] + Math.cos(a) * 112, hp[1] + Math.sin(a) * 84, (6 + 13 * t2) * on, (0.3 + 0.6 * t2) * on); } }
    if (shown && after && ACT[shown].th && ACT[shown].th.glow) { var gw = ctx.createRadialGradient(hp[0], hp[1], 0, hp[0], hp[1], 120); gw.addColorStop(0, 'rgba(255,214,140,' + (0.2 + 0.1 * wave(tq, 1.7)) + ')'); gw.addColorStop(1, 'rgba(255,214,140,0)'); ctx.fillStyle = gw; ctx.fillRect(hp[0] - 120, hp[1] - 120, 240, 240); } // the lantern's light
    ctx.globalCompositeOperation = 'source-over';
    var vg = ctx.createRadialGradient(0, 0, 400, 0, 0, 500); vg.addColorStop(0, 'rgba(4,2,8,0)'); vg.addColorStop(1, 'rgba(4,2,8,0.5)'); ctx.fillStyle = vg; ctx.fillRect(-500, -500, 1000, 1000); // seated in the wheel
    if (Dw) showLine(ctx, S, Dw, tq, tq, since, M.draws.pen ? U(apply(W(M.draws.pen), M.draws.tip[0], M.draws.tip[1])) : null); // the line of the house, over all
    if (h && o.ang !== undefined) { // the place of the house being read: a star on the rim, three beads inward of it
      var on2 = easeOut(since / 0.6), ex = Math.cos(o.ang), ey = Math.sin(o.ang);
      for (i = 1; i <= 3; i++) if (i / 3 <= on2 + 0.01) { ctx.fillStyle = 'rgba(255,236,186,' + (0.55 + 0.35 * Math.max(0, wave(tq, 1.4, i * 0.15))) + ')'; ctx.beginPath(); ctx.arc(ex * (474 - i * 19), ey * (474 - i * 19), 3.4 - i * 0.6, 0, TAU); ctx.fill(); }
      star8(ctx, ex * 474, ey * 474, 30 * on2 * (0.86 + 0.14 * wave(tq, 1.9)), 1);
    }
    K.wire(ctx, K.circle(0, 0, 497), 2.2, 0.9, true);
    ctx.restore(); return true;
  }
  if (root.addEventListener) { var tap = null; root.addEventListener('pointerdown', function (e) { tap = [e.clientX, e.clientY, Date.now()]; }, true); // a tap while a line is being made finishes it at once: nothing here makes the reader wait
    root.addEventListener('pointerup', function (e) { if (!tap || Date.now() - tap[2] > 350 || Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 12) return; for (var w in SETS) { var V = SETS[w].visit; if (V && V.L && V.skip === null && V.t - V.start < V.done && Date.now() - V.wall < 400) { V.skip = V.t - V.start; SETS[w].key = null; } } }, true); } // only while it is being made, and only if it is on the screen now
  root.TSPuppet = { has: function (who) { return !!(MOVES[who] && root.TSPuppetData && root.TSPuppetData[who]); }, draw: draw, prepare: prepare, MOVES: MOVES, ACT: ACT, DRESS: DRESS, forget: function () { for (var w in SETS) { SETS[w].sheets = {}; SETS[w].last = null; SETS[w].key = null; } }, gain: function (g) { if (g !== undefined) { GAIN = g; for (var w in SETS) SETS[w].key = null; } return GAIN; } };
})(window);
