R = '/home/claude/todays-sign-work/'
def load(p): return open(R + p, encoding='utf-8').read()
def save(p, s): open(R + p, 'w', encoding='utf-8').write(s)
def sub(s, old, new, cnt=1):
    assert s.count(old) == cnt, (s.count(old), old[:90]); return s.replace(old, new)

# ---------------- scene ----------------
s = load('src/scene.js')
a = s.index("  function beadOn(g, st, lit) {"); b = s.index("  function wrap2(ctx, str, max) {")
new = r"""  var BEAD_PERCH = -2.25; // on a picture card it keeps one place on the rim: up and to the left
  function beadLight(g, x, y, q, t, o) { // the light itself, in whatever measure it is given: q is its unit (U on a card, about a third of u on the screen)
    var al = o.al, on = o.on || 0, hot = o.hot || 0, fl = o.fl || 0, br = o.br, big = o.big || 1, still = o.still, i, gr;
    gr = g.createRadialGradient(x, y, 0, x, y, 5.2 * q * big); gr.addColorStop(0, rgb(INK, 0.6 * al)); gr.addColorStop(0.45, rgb(INK, 0.34 * al)); gr.addColorStop(1, rgb(INK, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 5.2 * q * big, 0, TAU); g.fill(); // a little dark under it: on gold a light needs something to be seen against
    g.globalCompositeOperation = 'lighter';
    if (!still) { var pk = (t * 0.4) % 1; g.strokeStyle = rgb(FLY, 0.55 * (o.fresh ? 1 : 0.5) * (1 - pk) * (1 - pk) * (o.idle === undefined ? 1 : o.idle) * al); g.lineWidth = 0.26 * q; g.beginPath(); g.arc(x, y, (2.2 + 8 * easeOut(pk)) * q, 0, TAU); g.stroke(); } // a ring going out from it, over and over, so that the eye finds it
    var R = (7 + 1.4 * br + 3.2 * fl + 3.4 * on + 8 * hot) * q * big;
    gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, rgb(FLY, (0.7 + 0.15 * br + 0.15 * fl) * al)); gr.addColorStop(0.22, rgb(FLY, (0.3 + 0.12 * fl + 0.1 * on + 0.3 * hot) * al)); gr.addColorStop(1, rgb(FLY, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    g.strokeStyle = rgb(FLY, (0.5 + 0.25 * br + 0.25 * fl) * al); g.lineWidth = 0.26 * q; g.beginPath(); // thin rays of uneven length, slowly turning
    for (i = 0; i < 8; i++) { var an = i * TAU / 8 + (still ? 0 : t * 0.35), r0 = 2.3 * q * big, r1 = (i % 2 ? 3.4 : 4.9 + 1.0 * br + 1.6 * fl + 2 * on) * q * big; g.moveTo(x + r0 * Math.cos(an), y + r0 * Math.sin(an)); g.lineTo(x + r1 * Math.cos(an), y + r1 * Math.sin(an)); }
    g.stroke();
    if (!still) for (i = 0; i < 3; i++) { // three sparks that go round it, each at its own pace
      var sa = t * (1.15 + 0.4 * i) * (i % 2 ? -1 : 1) + i * 2.1, sr = (3.0 + 0.6 * Math.sin(t * 0.8 + i * 1.7) + 1.4 * on) * q * big;
      g.fillStyle = rgb(FLY, (0.55 + 0.35 * Math.sin(t * 3.1 + i * 2)) * al); g.beginPath(); g.arc(x + sr * Math.cos(sa), y + sr * 0.82 * Math.sin(sa), 0.34 * q, 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = rgb([255, 255, 226], al); g.beginPath(); g.arc(x, y, (1.6 + 0.12 * br + 0.35 * fl + 0.25 * on + 0.5 * hot) * q * big, 0, TAU); g.fill();
  }
  function beadOn(g, st, lit, i) { // on the chart it rides the rim where it was left; on a picture card it keeps its perch
    var bd = st.bead, U = K.U, al = (bd.alpha === undefined ? 1 : bd.alpha) * lit; if (al <= 0.01) return;
    var chart = i === 0, mine = !!bd.say && (bd.say.card || 0) === i, still = !!st.reduced, t = st.t, on = chart ? bd.on || 0 : 0, idle = 1 - on, br = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.3 + i);
    var hot = !chart || still || bd.t0 === undefined || bd.t0 === null ? 0 : 1 - easeOut((t - bd.t0) / 0.5), dim = Math.max(on, mine ? 0.55 * sayAlpha(st, bd.say) : 0), fl = still ? 0 : Math.pow(Math.max(0, Math.sin(t * 1.75 + i * 0.9)), 8); // like the insect it flashes, about every three and a half seconds
    var rk = !still && bd.react !== undefined && bd.react !== null && (bd.card || 0) === i ? (t - bd.react) / 1.7 : -1, pulse = rk >= 0 && rk < 1 ? Math.pow(Math.sin(rk * Math.PI * 3.5), 2) * (1 - 0.6 * rk) : 0; // it cannot believe what it has just been told: it swells and shrinks, three or four times, a little less each time
    var a = (chart ? bd.a : BEAD_PERCH) + (still ? 0 : (0.03 * Math.sin(t * 0.9 + i) + 0.012 * Math.sin(t * 2.7 + 1)) * idle), r = K.ROUT + BEAD_OUT * U + (still ? 0 : 0.34 * U * Math.sin(t * 1.7 + 0.6 + i) * idle); // left alone it hovers: a little along the rim, a little off it
    var x = K.CX + r * Math.cos(a) + 0.5 * U * pulse * Math.sin(t * 43), y = K.CY + r * Math.sin(a) + 0.4 * U * pulse * Math.sin(t * 37 + 1);
    g.save();
    if (dim > 0.01) { g.fillStyle = rgb(INK, 0.42 * dim * al); g.fillRect(0, 0, K.W, K.H); } // the card darkens while it speaks, so that a small light can be read by
    if (chart) {
      g.globalCompositeOperation = 'lighter';
      if (bd.sign >= 0) { g.fillStyle = rgb(FLY, (0.08 + 0.05 * fl + 0.15 * on + 0.3 * hot) * al); g.fill(K.signPath(bd.sign)); } // the sign it rests on takes its light
      if (bd.ring !== undefined && bd.ring !== null && !still) { // all twelve seen: the whole ring answers, once
        var k9 = (t - bd.ring) / 0.9; if (k9 >= 0 && k9 < 1) { g.strokeStyle = rgb(FLY, (k9 < 0.07 ? 1 : 1 - easeOut(k9)) * al); g.lineWidth = (1.2 + 9 * (1 - easeOut(k9))) * U; g.beginPath(); g.arc(K.CX, K.CY, (K.ROUT + K.RCORE) / 2, 0, TAU); g.stroke(); }
      }
      if (bd.trail && !still) bd.trail.forEach(function (q) { // where it has just been: a tail that is gone in half a second
        var age = (t - q[1]) / 0.5; if (age < 0 || age >= 1) return; var p2 = beadXY(q[0]), k2 = 1 - age;
        g.fillStyle = rgb(FLY, 0.42 * k2 * k2 * al); g.beginPath(); g.arc(p2[0], p2[1], (0.35 + 1.25 * k2) * U, 0, TAU); g.fill();
      });
      g.globalCompositeOperation = 'source-over';
    }
    beadLight(g, x, y, U, t, { al: al, on: on, hot: hot, fl: Math.max(fl, pulse), br: br, big: 1 + 1.35 * pulse, fresh: chart && bd.fresh, idle: idle, still: still });
    g.restore();
  }
  function beadFloat(ctx, L, st, x, y, al, ty) { // by the window while a mood is chosen: the same light in the screen's measure, and a word under the question
    var u = L.u, t = st.t, still = !!st.reduced, say = st.moodBead && st.moodBead.say;
    ctx.save();
    beadLight(ctx, x + (still ? 0 : 3 * u * Math.sin(t * 0.9)), y + (still ? 0 : 2.4 * u * Math.sin(t * 1.7 + 0.6)), 3.3 * u, t, { al: al, br: still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.3), fl: still ? 0 : Math.pow(Math.max(0, Math.sin(t * 1.75)), 8), fresh: true, idle: 1, still: still });
    if (say && say.l2 && t >= say.t0) {
      var sa = sayAlpha(st, say) * al, hot = still ? 0 : 1 - easeOut((t - say.t0) / 0.5), str = say.l3 ? say.l2 + '  ' + say.l3 : say.l2;
      if (sa > 0.01) { ctx.globalAlpha = sa; ctx.shadowColor = rgb(FLY, 0.8); ctx.shadowBlur = (5 + 12 * hot) * u * Math.min(2, root.devicePixelRatio || 1); txt(ctx, str, L.cx, ty, { font: (isZh(str) ? '600 ' + 14 * u : 'italic 600 ' + 15 * u) + 'px ' + SERIF, color: rgb(FLY), sp: isZh(str) ? 0.8 * u : 0 }); }
    }
    ctx.restore();
  }
"""
s = s[:a] + new + s[b:]
s = sub(s, "    if (i === 0 && up && b >= o.openT && st.bead && !bz && !pre && near > 0.3) beadOn(g, st, made * o.lightUp * smooth(0.3, 0.9, near));",
        "    if (up && b >= o.openT && st.bead && near > 0.3 && !(i === 0 && (bz || pre))) beadOn(g, st, made * o.lightUp * smooth(0.3, 0.9, near), i); // it is on every card that has been turned")
# its words belong to the card it spoke on
s = sub(s, "    var front = 1 - clamp(Math.abs(st.pos) * 2.6, 0, 1), al = sayAlpha(st, say) * (bd.alpha === undefined ? 1 : bd.alpha) * front * lightUp; if (al <= 0.01) return;\n    var sl = slot(L, st, 0), u = L.u, k = sl.w / K.W, p = beadXY(bd.a),",
        "    var ci = say.card || 0, front = 1 - clamp(Math.abs(st.pos - ci) * 2.6, 0, 1), al = sayAlpha(st, say) * (bd.alpha === undefined ? 1 : bd.alpha) * front * lightUp; if (al <= 0.01) return;\n    var sl = slot(L, st, ci), u = L.u, k = sl.w / K.W, p = beadXY(ci ? BEAD_PERCH : bd.a),")
s = sub(s, "(st.mood && st.mood.a > 0.3) || st.peek > 0.3 || (st.bzAnim && st.bzAnim.on)) return;", "(st.mood && st.mood.a > 0.3) || st.peek > 0.3 || (!say.card && st.bzAnim && st.bzAnim.on)) return;")
s = sub(s, "      else if (i === 0 && beadHit(st, px, py)) z = { zone: 'bead' };",
        "      else if (i === 0 && beadHit(st, px, py)) z = { zone: 'bead' };\n      else if (i > 0 && st.beadUp && st.beadUp[i] && Math.hypot(px - beadXY(BEAD_PERCH)[0], py - beadXY(BEAD_PERCH)[1]) < 9.5 * K.U) z = { zone: 'bead' }; // on a picture card it can only be touched")
# by the window while a mood is chosen
s = sub(s, "    var cur = m.list[near], on = 1 - Math.min(1, Math.abs(near - m.pos) * 2), ly = M.cy + 158 * u;",
        "    if (st.moodBead) { var cw = M.list[near]; beadFloat(ctx, L, st, L.cx + cw.w * 0.5 - 3 * u, cw.y + 5 * u, m.a, M.cy - (m.titleZ && m.titleE ? 149 : 160) * u); ctx.globalAlpha = m.a; }\n    var cur = m.list[near], on = 1 - Math.min(1, Math.abs(near - m.pos) * 2), ly = M.cy + 158 * u;")
save('src/scene.js', s)

# ---------------- page ----------------
s = load('src/page.js')
s = sub(s, "say: V.bead.say, trail: V.bead.trail, fresh: !S.hintBead } : null,",
        "say: V.bead.say, trail: V.bead.trail, fresh: !S.hintBead, card: here(), react: V.bead.react } : null,\n      moodBead: V.mood && D.bead ? { say: V.bead.moodSay } : null,")
s = sub(s, "told: {}, day: '', sig: '', trail: [], trailA: null } };", "told: {}, day: '', sig: '', trail: [], trailA: null, react: null, pending: null, moodSay: null, taps: [0, 0, 0, 0] } };")
s = sub(s, "  function beadSay(line, hold, grab) { V.bead.say = { l1: line.l1, l2: line.l2, l3: line.l3, body: line.body, roast: line.roast, t0: clock, out: hold ? clock + hold : null, grab: !!grab }; }",
        "  function beadSay(line, hold, grab) { V.bead.say = { l1: line.l1, l2: line.l2, l3: line.l3, body: line.body, roast: line.roast, t0: clock, out: hold ? clock + hold : null, grab: !!grab, card: here() }; } // said on the card that is in front, and it stays with that card")
# what it makes of the mood, once the first of the three cards has come up
s = sub(s, "    if (b.say && b.say.out !== null && t > b.say.out + 0.4) b.say = null;\n",
        "    if (b.pending && D.open && !V.flash && !V.mood && !drag && here() >= 1 && V.ign[here()] !== null && t - V.ign[here()] > 1.2) { // the mood has been given and the first card is up: it holds the mood against the day\n"
        "      b.pending = null; if (D.bead.react) { b.react = reduced ? null : t; beadSay(beadLine(D.bead.react), 7); buzz(14); }\n"
        "    }\n"
        "    if (b.react !== null && t - b.react > 2) b.react = null;\n"
        "    if (b.say && b.say.out !== null && t > b.say.out + 0.4) b.say = null;\n")
s = sub(s, "  function beadGrab() {", "  function beadCardTap(i) { // touched on a picture card: a word about the card, a different one each time\n"
        "    var b = V.bead, key = SLOTS[i - 1], row = D.rows[key]; if (!D.bead || !row) return;\n"
        "    var lines = D.bead.card[row.item.kind === 'stay' ? 'stay' : key]; b.react = null; beadSay(beadLine(D.bead.soft ? D.bead.say.soft : lines[b.taps[i]++ % lines.length]), 3.8); buzz(6);\n"
        "  }\n  function beadGrab() {")
s = sub(s, "bead: beadShown() && V.bead.a !== null && faceUp0(clock) ? V.bead.a : null }, p.x, p.y); }",
        "bead: beadShown() && V.bead.a !== null && faceUp0(clock) ? V.bead.a : null, beadUp: beadShown() && D.open ? [false, 1, 2, 3].map(function (i) { return !!i && V.ign[i] !== null && clock - V.ign[i] > 0.9; }) : null }, p.x, p.y); }")
s = sub(s, "z.zone === 'bead' ? 'bead' : 'row';\n    drag = {", "z.zone === 'bead' && z.win === 0 ? 'bead' : 'row';\n    drag = {")
s = sub(s, "  function tap(z) {\n", "  function tap(z) {\n    if (z.zone === 'bead') { if (z.win > 0) beadCardTap(z.win); return; }\n")
s = sub(s, "    V.mood = { pos: start, to: start, a: reduced ? 1 : 0, aTo: 1 }; clearNote();",
        "    V.mood = { pos: start, to: start, a: reduced ? 1 : 0, aTo: 1 }; clearNote();\n    if (D.bead) { var ml = beadLine(D.bead.say.mood); V.bead.moodSay = { l2: ml.l2, l3: ml.l3, t0: clock + 0.7, out: clock + 5.2 }; V.bead.say = null; }")
s = sub(s, "    S.opened = { key: D.ctx.key, half: D.half, mood: mood, part: D.ctx.part }; save(); compute();", "    S.opened = { key: D.ctx.key, half: D.half, mood: mood, part: D.ctx.part }; save(); compute(); V.bead.pending = mood;")
save('src/page.js', s)
print('scene+page ok')
