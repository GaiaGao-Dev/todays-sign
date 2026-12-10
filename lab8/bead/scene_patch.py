p = '/home/claude/todays-sign-work/src/scene.js'; s = open(p, encoding='utf-8').read()
a = s.index("  var FLY = ["); b = s.index("  // What is under a point:")
new = r"""  var FLY = [208, 255, 118], BEAD_OUT = 0.3; // its light; how far outside the edge of the ring it rides, in U
  function beadXY(a) { var r = K.ROUT + BEAD_OUT * K.U; return [K.CX + r * Math.cos(a), K.CY + r * Math.sin(a)]; }
  function sayAlpha(st, say) { return !say ? 0 : say.out === null || say.out === undefined ? 1 : 1 - clamp((st.t - say.out) / 0.3, 0, 1); }
  function beadHit(st, px, py) {
    if (st.bead === undefined || st.bead === null) return false;
    var p = beadXY(st.bead), d = Math.hypot(px - p[0], py - p[1]), m = st.moon !== undefined ? K.ringPoint(st.moon, K.ROUT + 1.2 * K.U) : null;
    return d < 9.5 * K.U && (!m || d <= Math.hypot(px - m[0], py - m[1])); // the Moon beside it still answers for itself
  }
  function beadOn(g, st, lit) {
    var bd = st.bead, U = K.U, al = (bd.alpha === undefined ? 1 : bd.alpha) * lit; if (al <= 0.01) return;
    var still = !!st.reduced, t = st.t, on = bd.on || 0, idle = 1 - on, br = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.3), hot = still || bd.t0 === undefined || bd.t0 === null ? 0 : 1 - easeOut((t - bd.t0) / 0.5), dim = Math.max(on, 0.55 * sayAlpha(st, bd.say)), i, gr;
    var fl = still ? 0 : Math.pow(Math.max(0, Math.sin(t * 1.75)), 8), fresh = bd.fresh ? 1 : 0.5; // like the insect it flashes, about every three and a half seconds; one that has never been moved calls louder
    var a = bd.a + (still ? 0 : (0.03 * Math.sin(t * 0.9) + 0.012 * Math.sin(t * 2.7 + 1)) * idle), r = K.ROUT + BEAD_OUT * U + (still ? 0 : 0.34 * U * Math.sin(t * 1.7 + 0.6) * idle), x = K.CX + r * Math.cos(a), y = K.CY + r * Math.sin(a); // left alone it hovers: a little along the rim, a little off it
    g.save();
    if (dim > 0.01) { g.fillStyle = rgb(INK, 0.42 * dim * al); g.fillRect(0, 0, K.W, K.H); } // the card darkens while it speaks, so that a small light can be read by
    gr = g.createRadialGradient(x, y, 0, x, y, 5.2 * U); gr.addColorStop(0, rgb(INK, 0.6 * al)); gr.addColorStop(0.45, rgb(INK, 0.34 * al)); gr.addColorStop(1, rgb(INK, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 5.2 * U, 0, TAU); g.fill(); // a little dark under it: on a gold rim a light needs something to be seen against
    g.globalCompositeOperation = 'lighter';
    if (bd.sign >= 0) { g.fillStyle = rgb(FLY, (0.08 + 0.05 * fl + 0.15 * on + 0.3 * hot) * al); g.fill(K.signPath(bd.sign)); } // the sign it rests on takes its light
    if (bd.ring !== undefined && bd.ring !== null && !still) { // all twelve seen: the whole ring answers, once
      var rk = (t - bd.ring) / 0.9; if (rk >= 0 && rk < 1) { g.strokeStyle = rgb(FLY, (rk < 0.07 ? 1 : 1 - easeOut(rk)) * al); g.lineWidth = (1.2 + 9 * (1 - easeOut(rk))) * U; g.beginPath(); g.arc(K.CX, K.CY, (K.ROUT + K.RCORE) / 2, 0, TAU); g.stroke(); }
    }
    if (bd.trail && !still) bd.trail.forEach(function (q) { // where it has just been: a tail that is gone in half a second
      var age = (t - q[1]) / 0.5; if (age < 0 || age >= 1) return; var p2 = beadXY(q[0]), k2 = 1 - age;
      g.fillStyle = rgb(FLY, 0.42 * k2 * k2 * al); g.beginPath(); g.arc(p2[0], p2[1], (0.35 + 1.25 * k2) * U, 0, TAU); g.fill();
    });
    if (!still) { var pk = (t * 0.4) % 1; g.strokeStyle = rgb(FLY, 0.55 * fresh * (1 - pk) * (1 - pk) * idle * al); g.lineWidth = 0.26 * U; g.beginPath(); g.arc(x, y, (2.2 + 8 * easeOut(pk)) * U, 0, TAU); g.stroke(); } // a ring going out from it, over and over, so that the eye finds it
    var R = (7 + 1.4 * br + 3.2 * fl + 3.4 * on + 8 * hot) * U;
    gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, rgb(FLY, (0.7 + 0.15 * br + 0.15 * fl) * al)); gr.addColorStop(0.22, rgb(FLY, (0.3 + 0.12 * fl + 0.1 * on + 0.3 * hot) * al)); gr.addColorStop(1, rgb(FLY, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    g.strokeStyle = rgb(FLY, (0.5 + 0.25 * br + 0.25 * fl) * al); g.lineWidth = 0.26 * U; g.beginPath(); // thin rays of uneven length, slowly turning
    for (i = 0; i < 8; i++) { var an = i * TAU / 8 + (still ? 0 : t * 0.35), r0 = 2.3 * U, r1 = (i % 2 ? 3.4 : 4.9 + 1.0 * br + 1.6 * fl + 2 * on) * U; g.moveTo(x + r0 * Math.cos(an), y + r0 * Math.sin(an)); g.lineTo(x + r1 * Math.cos(an), y + r1 * Math.sin(an)); }
    g.stroke();
    if (!still) for (i = 0; i < 3; i++) { // three sparks that go round it, each at its own pace
      var sa = t * (1.15 + 0.4 * i) * (i % 2 ? -1 : 1) + i * 2.1, sr = (3.0 + 0.6 * Math.sin(t * 0.8 + i * 1.7) + 1.4 * on) * U;
      g.fillStyle = rgb(FLY, (0.55 + 0.35 * Math.sin(t * 3.1 + i * 2)) * al); g.beginPath(); g.arc(x + sr * Math.cos(sa), y + sr * 0.82 * Math.sin(sa), 0.34 * U, 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = rgb([255, 255, 226], al); g.beginPath(); g.arc(x, y, (1.6 + 0.12 * br + 0.35 * fl + 0.25 * on + 0.5 * hot) * U, 0, TAU); g.fill();
    g.restore();
  }
  function wrap2(ctx, str, max) { // one line, or two: broken after the stop, or at the space, nearest the middle
    if (ctx.measureText(str).width <= max) return [str];
    var ch = Array.from(str), zh = isZh(str), mid = ch.length / 2, best = -1, bd = 1e9, i;
    for (i = 1; i < ch.length; i++) if (zh ? /[。，！？、；：]/.test(ch[i - 1]) : ch[i] === ' ') { var d = Math.abs(i - mid); if (d < bd) { bd = d; best = i; } }
    if (best < 0) best = Math.ceil(mid);
    return [ch.slice(0, best).join('').trim(), ch.slice(best).join('').trim()];
  }
  function beadReading(st) { var bd = st.bead; return bd && bd.say && bd.say.body ? sayAlpha(st, bd.say) * (1 - clamp(Math.abs(st.pos) * 2.6, 0, 1)) : 0; } // how much of a house's reading is showing: the header gives way to it
  function beadWords(ctx, L, st, lightUp) {
    var bd = st.bead, say = bd.say; if (!say || !(say.l2 || say.body) || (st.mood && st.mood.a > 0.3) || st.peek > 0.3 || (st.bzAnim && st.bzAnim.on)) return;
    var front = 1 - clamp(Math.abs(st.pos) * 2.6, 0, 1), al = sayAlpha(st, say) * (bd.alpha === undefined ? 1 : bd.alpha) * front * lightUp; if (al <= 0.01) return;
    var sl = slot(L, st, 0), u = L.u, k = sl.w / K.W, p = beadXY(bd.a), bx = sl.x + p[0] * k, by = sl.y + p[1] * k, hot = st.reduced ? 0 : 1 - easeOut((st.t - say.t0) / 0.5), sc = 1 + 0.05 * hot, dpx = Math.min(2, root.devicePixelRatio || 1);
    var read = !!say.body, max = sl.w - (read ? 16 : 30) * u, lines = [], w = 0, h = 0, cx, top;
    if (say.l1) lines.push({ s: say.l1, f: capsFont(say.l1, u, 11, 9.4, '700'), c: rgb(FLY, 0.95), sp: 1.5 * u, lh: 19 * u, glow: 5 });
    if (read) { // a house: two plain lines, then its own line set apart and in its own light
      var zb = isZh(say.body[0] || ''), fb = '500 ' + (zb ? 14.6 : 15.4) * u + 'px ' + SERIF; ctx.font = fb;
      say.body.forEach(function (b) { if (b) wrap2(ctx, b, max).forEach(function (s) { lines.push({ s: s, f: fb, c: rgb([250, 248, 236], 0.97), sp: zb ? 0.4 * u : 0, lh: 20.5 * u, glow: 2.5 }); }); });
      if (say.roast) { var zr = isZh(say.roast), fr = (zr ? '700 ' + 17.5 * u : 'italic 700 ' + 18.5 * u) + 'px ' + SERIF; ctx.font = fr; wrap2(ctx, say.roast, max).forEach(function (s, i) { lines.push({ s: s, f: fr, c: rgb(FLY), sp: zr ? 0.8 * u : 0, lh: (i ? 23 : 29) * u, glow: 9, cheek: 1 }); }); }
    } else {
      var z2 = isZh(say.l2), f2 = z2 ? '600 ' + 16 * u + 'px ' + SERIF : 'italic 600 ' + 17 * u + 'px ' + SERIF; ctx.font = f2;
      wrap2(ctx, say.l2, max).forEach(function (s) { lines.push({ s: s, f: f2, c: rgb([253, 253, 236]), sp: z2 ? 0.6 * u : 0, lh: 22 * u, glow: 6 }); });
    }
    if (say.l3) { var f3 = 'italic 500 ' + 13 * u + 'px ' + SERIF; ctx.font = f3; wrap2(ctx, say.l3, max).forEach(function (s) { lines.push({ s: s, f: f3, c: rgb([244, 246, 220], 0.86), sp: 0, lh: 17 * u, glow: 2.5 }); }); }
    lines.forEach(function (l) { ctx.font = l.f; l.w = ctx.measureText(l.s).width + (l.sp ? l.sp * (Array.from(l.s).length - 1) : 0); w = Math.max(w, l.w); h += l.lh; });
    if (read) { cx = sl.x + sl.w / 2; top = Math.max(50 * u, sl.y + (K.CY - K.ROUT) * k - 24 * u - h); } // a reading is set over the top of the wheel, where no hand coming from below can cover it
    else { var off = (say.grab ? 42 : 24) * u; cx = clamp(bx, sl.x + 15 * u + w / 2, sl.x + sl.w - 15 * u - w / 2); top = by - off - h; if (top < sl.y + 8 * u) top = by + off * 0.8; } // a remark stays by the bead: above it, or under it where the card has no room above
    var cy = top + h / 2, rr = w / 2 + 30 * u, y = top;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, (h / 2 + 20 * u) / rr); var sm = ctx.createRadialGradient(0, 0, rr * 0.15, 0, 0, rr); sm.addColorStop(0, rgb(INK, (read ? 0.86 : 0.8) * al)); sm.addColorStop(0.66, rgb(INK, (read ? 0.62 : 0.52) * al)); sm.addColorStop(1, rgb(INK, 0)); ctx.fillStyle = sm; ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.fill(); ctx.restore(); // a little dark for the light to be read against, with no edge to it
    ctx.globalAlpha = al;
    lines.forEach(function (l) { y += l.lh; ctx.shadowColor = rgb(FLY, l.cheek ? 0.85 : 0.6); ctx.shadowBlur = (l.glow + 12 * hot) * u * dpx; txt(ctx, l.s, cx, y - l.lh * 0.28, { font: l.f, color: l.c, sp: l.sp }); });
    ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)';
    if (hot > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * hot * 0.6; y = top; lines.forEach(function (l) { y += l.lh; txt(ctx, l.s, cx, y - l.lh * 0.28, { font: l.f, color: rgb(FLY), sp: l.sp }); }); } // too bright at first
    ctx.restore();
  }

"""
s = s[:a] + new + s[b:]
old = "\n    header(ctx, L, st);\n"; assert s.count(old) == 1, s.count(old)
s = s.replace(old, "\n    var hush = st.bead ? beadReading(st) : 0; if (hush > 0.01) { ctx.save(); ctx.globalAlpha = 1 - 0.94 * hush; header(ctx, L, st); ctx.restore(); } else header(ctx, L, st); // the bead's reading is set where the name and the date are: they give way to it\n")
open(p, 'w', encoding='utf-8').write(s); print('scene ok')
