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
      } },
    // Mars: the knight with the ram's horns (he rules Aries). SKELETON, to look at him at rest.
    mars: { hand: 'mars_hand_right', heldAt: [925, 930], heldUp: 130, thingH: 220,
      stuff: { gold: ['mars_pauldron_left_main', 330, 500, 70], ivory: ['mars_sword_blade', 306, 1000, 40, 0.3], teal: ['mars_head', 548, 330, 60], red: ['mars_cape_right', 900, 1100, 90] },
      native: 'fire', hue: 357, win: [10, 18], gwin: [12, 26], dress: {}, keep: [], own: 0, cloth: [], parent: { mars_pauldron_left_main: 'mars_torso' },
      pose: function (t, q) { return {}; } } };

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


  function ready() { return !!(root.TSPaint && root.TSPaint.isReady && root.TSPaint.isReady()); }
  function thingFor(S, h, T) { T = T || S.plain; if (!T.things[h] && THING[h] && S.ready) T.things[h] = thingOf(S, h, T); return T.things[h] || null; }
  function bakeNext(S) { // what the houses hold is made one at a time while nothing is asked of her, never in the middle of a movement: for the sheet she will be shown in
    var T = S.want ? sheetFor(S, S.want[0], S.want[1]) : S.plain, key = S.want ? sheetKey(S.M, S.want[0], S.want[1]) : ''; if (T.key !== key) { setTimeout(function () { bakeNext(S); }, 60); return; } // her sheet is still being coloured
    for (var h = 2; h <= 12; h++) if (THING[h] && !T.things[h]) { thingFor(S, h, T); setTimeout(function () { bakeNext(S); }, 40); return; }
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
    for (i = 0; i < S.order.length + (held && !S.by[M.held] ? 1 : 0); i++) {
      p = S.order[i] || { id: M.held }; // one with nothing of his own over the open hand (no `held`): what a house holds is laid down last, over all of him
      if (held && p.id === M.held) { // it rides her hand and stays upright
        var w = world(S, pose, M.hand), r = held.r * DEG - Math.atan2(w[1], w[0]), c = Math.cos(r), s = Math.sin(r), k = held.k * M.thingH / TPX, px = held.pv[0], py = held.pv[1];
        if (M.heldUp) w = mul([1, 0, 0, 1, 0, -M.heldUp], w);
        m = mul(V, mul(w, [k * c, k * s, -k * s, k * c, M.heldAt[0] + held.dx + k * (px - (c * px - s * py)), M.heldAt[1] + held.dy + k * (py - (s * px + c * py))]));
        g.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); g.globalAlpha = held.al; g.drawImage(held.cv, -TPX / 2, -TPX / 2); g.globalAlpha = 1; continue;
      }
      if (held && S.under[p.id]) continue;
      m = mul(V, world(S, pose, p.id)); g.setTransform(m[0], m[1], m[2], m[3], m[4], m[5]); g.drawImage(T.cv, p.at[0], p.at[1], p.at[2], p.at[3], p.box[0], p.box[1], p.box[2], p.box[3]);
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  function prepare(who, ground, look) { if (!MOVES[who] || !root.TSPuppetData || !root.TSPuppetData[who]) return false; var S = setOf(who); S.want = [ground, look]; if (S.ready) { if (ground) groundOf(S, ground); sheetFor(S, ground, look); setTimeout(function () { bakeNext(S); }, 80); } return true; } // her pieces are sent for ahead of the moment she is wanted
  function draw(ctx, who, cx, cy, R, t, o) { // o: { ground, look, rgb, house, tone, ang, since, gone: { house, tone, since }, still, al }
    o = o || {}; if (!MOVES[who] || !root.TSPuppetData || !root.TSPuppetData[who]) return false; var S = setOf(who), D = S.D, M = S.M; if (!S.ready) return false; if (o.rgb && !S.rgb) S.rgb = o.rgb;
    var k = R / 500, tq = o.still ? 0 : Math.floor(t * 12 + 1e-6) / 12, h = o.house || 0, tone = o.tone || '', since = o.still || o.since === undefined ? 9 : Math.max(0, Math.floor(o.since * 12 + 1e-6) / 12), i;
    var g0 = o.gone && !o.still ? o.gone : null, h0 = g0 ? g0.house || 0 : 0, e = easeOut(since / 0.6), q = mixq(qOf(h0, g0 ? g0.tone || '' : '', M.holds), qOf(h, tone, M.holds), e);
    var T = sheetFor(S, o.ground, o.look, !!o.still);
    function inHand(x) { return x && x !== M.holds && x !== 1 && THING[x] ? x : 0; }
    var cur = inHand(h), prev = inHand(h0), changed = cur !== prev && !o.still, after = since >= PEAK - 1e-6 || !changed, shown = after ? cur : prev, pop = after && changed ? 1.16 - 0.16 * easeOut((since - PEAK) / 0.55) : 1, held = null;
    if (shown) { var mv = thingMove(ACT[shown].th, tq, after ? tone : ''), th = thingFor(S, shown, T); if (th) held = { cv: th, r: mv[0], dx: mv[1], dy: mv[2], k: mv[3] * pop, pv: mv[4], al: tone === 'm' && after ? 0.86 : 1 }; } else q.pop = pop; // her own mask comes back the same way
    var key = [tq, h, h0, tone, Math.min(since, 2), shown, held ? 1 : 0, o.ground || '', T.key].join('|'); if (S.key !== key) { build(S, M.pose(tq, q), held, o.ground, T); S.key = key; }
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
    if (h && o.ang !== undefined) { // the place of the house being read: a star on the rim, three beads inward of it
      var on2 = easeOut(since / 0.6), ex = Math.cos(o.ang), ey = Math.sin(o.ang);
      for (i = 1; i <= 3; i++) if (i / 3 <= on2 + 0.01) { ctx.fillStyle = 'rgba(255,236,186,' + (0.55 + 0.35 * Math.max(0, wave(tq, 1.4, i * 0.15))) + ')'; ctx.beginPath(); ctx.arc(ex * (474 - i * 19), ey * (474 - i * 19), 3.4 - i * 0.6, 0, TAU); ctx.fill(); }
      star8(ctx, ex * 474, ey * 474, 30 * on2 * (0.86 + 0.14 * wave(tq, 1.9)), 1);
    }
    K.wire(ctx, K.circle(0, 0, 497), 2.2, 0.9, true);
    ctx.restore(); return true;
  }
  root.TSPuppet = { has: function (who) { return !!(MOVES[who] && root.TSPuppetData && root.TSPuppetData[who]); }, draw: draw, prepare: prepare, MOVES: MOVES, ACT: ACT, DRESS: DRESS, forget: function () { for (var w in SETS) { SETS[w].sheets = {}; SETS[w].last = null; SETS[w].key = null; } }, gain: function (g) { if (g !== undefined) { GAIN = g; for (var w in SETS) SETS[w].key = null; } return GAIN; } };
})(window);
