#!/usr/bin/env python3
"""python3 lab8/near-demo/wear_edits.py <page in> <page out> <nearby.js> <wear.js to write> <src folder>

Lays "what to wear" into the page that is up at near-demo (gh-pages 3cd9105, index.html sha256 e8e4db1ca0ccd1b6): a third question under the bar of energy, a card for the
clothes before the three others when the answer is "not yet", five charms at its foot, its back, the weather it is chosen by. The three files of the clothes
(src/wear.js, src/wardrobe.js, src/wardrobe-pieces.js) are put together into one, wear.js, that lies beside the page as nearby.js does.
Every piece must be found exactly once (or as often as is said), or nothing is written. A page whose wear.js did not come asks no third question and deals three."""
import hashlib, pathlib, re, sys

src, out, module, bundle, folder = sys.argv[1:6]
page = open(src, encoding='utf-8').read()


def rep(old, new, times=1):
    global page
    n = page.count(old)
    if n != times:
        sys.exit('found %d times, wanted %d: %s' % (n, times, old[:160]))
    page = page.replace(old, new)


# ---------------------------------------------------------------- the files and their marks: a phone must never run the new page with an old module
parts = [(pathlib.Path(folder) / f).read_text(encoding='utf-8') for f in ('wear.js', 'wardrobe.js', 'wardrobe-pieces.js')]
pathlib.Path(bundle).write_text('\n'.join(parts), encoding='utf-8')
mark = lambda p: hashlib.sha1(pathlib.Path(p).read_bytes()).hexdigest()[:8]
page, n = re.subn(r'<script src="nearby\.js\?v=[0-9a-f]{8}"></script>', '<script src="nearby.js?v=%s"></script>\n<script src="wear.js?v=%s"></script>' % (mark(module), mark(bundle)), page)
if n != 1:
    sys.exit('nearby.js is asked for %d times in this page' % n)

# ---------------------------------------------------------------- card.js: a card with clothes on it, and the five charms under its wheel
rep("  function yoke(key, a, b, type) {", """  // On the card of what to wear hang the five elements, from the one whose colour goes best with this person today to the one to wear little of: each a little smaller than the one before.
  var FIVE = [4.1, 3.45, 3.1, 2.8, 2.45].map(function (r, i) { return { x: (0.505 + [-0.186, -0.088, 0.002, 0.086, 0.163][i]) * W, y: (1.236 + [0, 0.012, 0.016, 0.012, 0.002][i]) * W, r: r * U }; });
  function yoke(key, a, b, type) {""")
rep("    var own = o.own !== false && !!(root.TSPics && root.TSPics.ready(o.id));", "    var fit = o.fit && root.TSWardrobe ? o.fit : null, own = !fit && o.own !== false && !!(root.TSPics && root.TSPics.ready(o.id));")
rep("o.sky ? o.sky.a + o.sky.b + o.sky.type : '', own ? 'own' : ''].join('|'); if (FACE[key]) return FACE[key];", "o.sky ? o.sky.a + o.sky.b + o.sky.type : '', own ? 'own' : '', fit ? JSON.stringify([fit.rank, root.TSWardrobe.layout(fit)]) : ''].join('|'); if (FACE[key]) return FACE[key];")
rep("var px = Math.round(R * (o.kind === 'drink' ? 1.96 : 1.86)), hers = own ? root.TSPics.get(o.id, px) : null,", "var px = Math.round(R * (o.kind === 'drink' || fit ? 1.96 : 1.86)), hers = fit ? root.TSWardrobe.draw(fit, px) : own ? root.TSPics.get(o.id, px) : null,")
rep("var el = ELS[o.today] || 'none', sk = o.sky &&", "var el = ELS[o.today] || 'none', sk = !fit && o.sky &&")
rep("    else if (sk) { spray(g, PEND.el.x, PEND.el.y, el, -1);", "    else if (fit) { spray(g, FIVE[0].x + 1.2 * U, PEND.el.y, fit.rank[0], -1); spray(g, FIVE[4].x - 1.2 * U, PEND.el.y, fit.rank[0], 1); }\n    else if (sk) { spray(g, PEND.el.x, PEND.el.y, el, -1);")
rep("    if (o.today >= 0) c.charm = hang(", "    if (fit) c.five = fit.rank.map(function (e, i) { var q = FIVE[i]; return hang('f|' + i + e, q.x, q.y, q.r, ENAMEL[e], { text: EL_ZH[ELS.indexOf(e)], ringed: i === 0 }); });\n    else if (o.today >= 0) c.charm = hang(")
rep("CHARM: CHARM, PEND: PEND,", "CHARM: CHARM, PEND: PEND, FIVE: FIVE,")

# ---------------------------------------------------------------- scene.js: as many cards as there are
rep("  function slot(L, st, i) { // where card i lies:", "  function rowOf(st) { for (var n = st.count || 4, a = [], i = 0; i < n; i++) a.push(i); return a; } // the chart and what was dealt with it: three cards, or four with the clothes\n  function slot(L, st, i) { // where card i lies:")
rep("var order = [0, 1, 2, 3].sort(function (a, b) { return Math.abs(b - st.pos) - Math.abs(a - st.pos); });", "var order = rowOf(st).sort(function (a, b) { return Math.abs(b - st.pos) - Math.abs(a - st.pos); });")
rep("var order = [0, 1, 2, 3].sort(function (a, b) { return Math.abs(a - st.pos) - Math.abs(b - st.pos); });", "var order = rowOf(st).sort(function (a, b) { return Math.abs(a - st.pos) - Math.abs(b - st.pos); });")
rep("    for (var n = 0; n < 4; n++) {\n      var i = order[n];", "    for (var n = 0; n < order.length; n++) {\n      var i = order[n];")
rep("""    for (i = 0; i < 4; i++) {
      var px = L.cx + (i - 1.5) * 15 * u,""", """    var many = st.count || 4; for (i = 0; i < many; i++) {
      var px = L.cx + (i - (many - 1) / 2) * 15 * u,""")
rep("id: pk.item.id, kind: KIND[i - 1], zh: lb[0]", "id: pk.item.id, fit: pk.item.fit, kind: pk.slot || KIND[i - 1], zh: lb[0]")
rep("hung(g, st, face.sky, i + 4, backOut((b - 0.24) / 0.5), 2); }", "hung(g, st, face.sky, i + 4, backOut((b - 0.24) / 0.5), 2); (face.five || []).forEach(function (h, j) { hung(g, st, h, i + 5 + j, backOut((b - 0.14 - 0.045 * j) / 0.5), 2); }); }")
rep("      else if (st.selEl >= 0 && st.selEl === st.todayEl && near > 0.5) {", "      else if (face.five) { var fv = K.FIVE[st.selFive]; if (fv && near > 0.5) K.wire(g, K.circle(fv.x, fv.y, fv.r * 1.42), 1.8, 1); }\n      else if (st.selEl >= 0 && st.selEl === st.todayEl && near > 0.5) {")
rep("      else if (st.asp && Math.abs(px - K.PEND.sky.x)", "      else if (st.five === i) { if (py > K.CY + K.ROUT + 3 * K.U && py < K.FIVE[2].y + 7 * K.U) K.FIVE.forEach(function (q, j) { if (Math.abs(px - q.x) < Math.max(3.9 * K.U, q.r * 1.3)) z = { zone: 'el', index: -1, five: j }; }); } // the five on the card of what to wear\n      else if (st.asp && Math.abs(px - K.PEND.sky.x)")

# an opening bracket goes to the next line with the word after it
rep(r"var toks = String(str).match(/[\w’'\-.,:;!?%+]+\s*|[^\w\s]\s*|\s+/g) || [], lines = [], cur = '', i;", r"var toks = String(str).match(/[(\[（《「『“‘]*(?:[\w’'\-.,:;!?%+]+\s*|[^\w\s]\s*)|\s+/g) || [], lines = [], cur = '', i;")

rep(r"match(/\d+ ?(?:分钟|公里|家|个|度)|[\w’'\-.,:;!?%+°]+\s*|[^\w\s]\s*|\s+/g)", r"match(/[(\[（《「『“‘]*(?:\d+ ?(?:分钟|公里|家|个|度)|[\w’'\-.,:;!?%+°]+\s*|[^\w\s]\s*)|\s+/g)") # the same on the back

# ---------------------------------------------------------------- the third question, under the bar: two buttons where there was one
rep("if (m.hint && !m.touched && since > 0.8) txt(ctx, m.hint, cx, bt.y + bt.h + 30 * u, {", "if (m.hint && !m.touched && since > 0.8) txt(ctx, m.hint, cx, m.third ? cy + 122 * u : bt.y + bt.h + 30 * u, {") # "drag the star" stays by the star, not under the question about clothes
rep("""ok: { x: L.cx - 92 * u, y: cy + 212 * u, w: 184 * u, h: 44 * u }, bar:""", """ok: m.third ? { x: L.cx - 159 * u, y: cy + 214 * u, w: 152 * u, h: 46 * u } : { x: L.cx - 92 * u, y: cy + 212 * u, w: 184 * u, h: 44 * u }, done: m.third ? { x: L.cx + 7 * u, y: cy + 214 * u, w: 152 * u, h: 46 * u } : null, bar:""")
rep("""    var bt = M.ok, r = bt.h / 2; ctx.fillStyle = m.go ?""", """    if (m.third) { // the last question stands on the two answers themselves: one tap says both how much is left and whether she is dressed
      var q3 = M.ok.y - (m.third.z && m.third.e ? 32 : 18) * u; if (m.third.z) txt(ctx, m.third.z, cx, q3, { font: '600 ' + 16 * u + 'px ' + SERIF, color: rgb(IVORY, 0.96), sp: 1.2 * u }); if (m.third.e) txt(ctx, m.third.e, cx, q3 + (m.third.z ? 18 : 0) * u, { font: 'italic 500 ' + (m.third.z ? 13.6 : 17) * u + 'px ' + SERIF, color: rgb(IVORY, m.third.z ? 0.78 : 0.96) });
      [[M.ok, m.third.a, true], [M.done, m.third.b, false]].forEach(function (q) {
        var b3 = q[0], w3 = q[1], lit = m.go && m.goW === q[2], r3 = b3.h / 2, p3 = new Path2D(); p3.moveTo(b3.x + r3, b3.y); p3.arcTo(b3.x + b3.w, b3.y, b3.x + b3.w, b3.y + b3.h, r3); p3.arcTo(b3.x + b3.w, b3.y + b3.h, b3.x, b3.y + b3.h, r3); p3.arcTo(b3.x, b3.y + b3.h, b3.x, b3.y, r3); p3.arcTo(b3.x, b3.y, b3.x + b3.w, b3.y, r3); p3.closePath();
        ctx.save(); if (m.go && !lit) ctx.globalAlpha *= 0.45; ctx.fillStyle = lit ? rgb([255, 236, 190], 0.96) : rgb(INK, 0.86); ctx.strokeStyle = rgb(GILT, 0.85); ctx.lineWidth = 1; ctx.fill(p3); ctx.stroke(p3);
        var mx3 = b3.x + b3.w / 2, my3 = b3.y + b3.h / 2, two3 = w3[0] && w3[1]; if (w3[0]) txt(ctx, w3[0], mx3, my3 + (two3 ? -1.5 : 4.5) * u, { font: '700 ' + (two3 ? 12.4 : 13.4) * u + 'px ' + CAPS, color: lit ? rgb(INK) : rgb(IVORY), sp: 1.2 * u }); if (w3[1]) txt(ctx, w3[1], mx3, my3 + (two3 ? 13 : 4) * u, { font: '700 ' + fit(ctx, w3[1], '700', CAPS, (two3 ? 8.6 : 11) * u, 7 * u, b3.w - 22 * u, 1.1 * u) + 'px ' + CAPS, color: lit ? rgb(INK, two3 ? 0.8 : 1) : rgb(IVORY, two3 ? 0.76 : 1), sp: 1.1 * u }); ctx.restore();
      });
    }
    var bt = M.ok, r = bt.h / 2; if (!m.third) { ctx.fillStyle = m.go ?""")
rep("""poly(ctx, G.star4(cx + tw2 / 2 + 13 * u, bt.y + bt.h / 2, 4.6 * u, 0.26)); ctx.fill();
    if (m.hint && !m.touched && since > 0.8)""", """poly(ctx, G.star4(cx + tw2 / 2 + 13 * u, bt.y + bt.h / 2, 4.6 * u, 0.26)); ctx.fill(); }
    if (m.hint && !m.touched && since > 0.8)""")
rep("      if (x >= b.x && x <= b.x + b.w && y >= b.y - 6 && y <= b.y + b.h + 6) return { zone: 'ok' };", "      if (M.done && x >= M.done.x && x <= M.done.x + M.done.w && y >= M.done.y - 6 && y <= M.done.y + M.done.h + 6) return { zone: 'ok', wear: false };\n      if (x >= b.x && x <= b.x + b.w && y >= b.y - 6 && y <= b.y + b.h + 6) return { zone: 'ok', wear: M.done ? true : undefined };")

# ---------------------------------------------------------------- page.js: the row
rep("  var SLOTS = ['go', 'eat', 'drink'], MOOD_ORDER =", """  /* What to wear (wear.js chooses and says why, wardrobe.js draws). Whoever says under the bar of energy that she is not dressed yet is dealt four cards, the clothes first; whoever is, three.
     The answer is kept with the cards of the day (S.opened.wear: the outfit itself), so that they stay as they were turned. ROW(): the cards after the chart, LAST(): how many. */
  function WR() { return window.TSWear && window.TSWardrobe && window.TSWardrobe.PIECE.coat ? window.TSWear : null; }
  function ROW() { return D.open && S.opened && S.opened.wear && WR() ? WEAR_ROW : SLOTS; }
  function LAST() { return ROW().length; }
  var SLOTS = ['go', 'eat', 'drink'], WEAR_ROW = ['wear', 'go', 'eat', 'drink'], MOOD_ORDER =""")
rep("var V = { pos: 0, to: 0, ign: [null, null, null, null],", "var V = { pos: 0, to: 0, ign: [null, null, null, null, null],")
rep("deals: 0, kinds: [0, 1, 2, 3], note: null,", "deals: 0, kinds: [0, 1, 2, 3, 4], selFive: -1, note: null,")
rep("trailA: null, react: null, pending: null, taps: [0, 0, 0, 0] } };", "trailA: null, react: null, pending: null, taps: [0, 0, 0, 0, 0] } };")
rep("    D.rows = {}; D.picks = [null, null, null]; D.alc = false;", "    D.rows = {}; D.picks = ROW().map(function () { return null; }); D.alc = false;")
rep("tag = r.item.color && r.item.color[0] || 'yellow', at = SLOTS.indexOf(r.key);", "tag = r.item.color && r.item.color[0] || 'yellow', at = ROW().indexOf(r.key);")
rep("if (at >= 0) D.picks[at] = { item: r.item, ramp:", "if (at >= 0) D.picks[at] = { slot: r.key, item: r.item, ramp:")
rep("""      D.lucky = { zh: wz.lucky.name, en: we.lucky.name };
    }
  }
""", """      D.lucky = { zh: wz.lucky.name, en: we.lucky.name };
      if (ROW() === WEAR_ROW) wearRow();
    }
  }
  function wearRow() { // the card of the clothes, from what was kept with it
    var w = S.opened.wear, t = WR().words(w, E), tag = { wood: 'green', fire: 'red', earth: 'yellow', metal: 'white', water: 'dark' }[w.el], night = S.opened.half === 'night';
    var r = D.rows.wear = { key: 'wear', item: { id: 'w-' + w.main, kind: 'wear', fit: w }, lz: night ? '今晚穿' : '今天穿', le: night ? 'TO WEAR TONIGHT' : 'TO WEAR TODAY', tz: t.name[0], te: t.name[1], name: [Z() ? t.name[0] : '', N() ? t.name[1] : ''], nz: t.note[0], ne: t.note[1], rz: t.fit.zh, re: t.fit.en, full: t.full, split: null };
    D.picks[0] = { slot: 'wear', item: r.item, ramp: TAG_RAMP[tag], fx: TAG_FX[tag] }; whyFonts({ id: r.item.id + w.el, fit: { zh: t.fit.zh + t.name[0] + t.note[0] + '这么穿' + [0, 1, 2, 3, 4].map(function (i) { return WR().five(w, E, i).zh.join(''); }).join('') }, full: t.full });
  }
""")
rep("  function here() { return clamp(Math.round(V.to), 0, 3); }", "  function here() { return clamp(Math.round(V.to), 0, LAST()); }")
rep("    var i = clamp(Math.round(V.pos), 0, 3), C = D.capFront;", "    var i = clamp(Math.round(V.pos), 0, LAST()), C = D.capFront;")
rep("    var r = D.open ? D.rows[SLOTS[i - 1]] : null, g = V.ign[i];", "    var r = D.open ? D.rows[ROW()[i - 1]] : null, g = V.ign[i];")
rep("foot = i === 3 && D.alc, nl = forExport ?", "foot = r.key === 'drink' && D.alc, nl = forExport ?")
rep("Z() ? '点图看为什么选这' + (i === 1 ? '里' : '家') : 'TAP THE PICTURE FOR WHY' : '',", "Z() ? r.key === 'wear' ? '点图看为什么这么穿' : '点图看为什么选这' + (r.key === 'go' ? '里' : '家') : 'TAP THE PICTURE FOR WHY' : '',")
rep("    return SLOTS.map(function (k, i) { var r = D.rows[k], stay = !!(r && r.item.kind === 'stay'); return [Z() ? (stay ? '歇' : SHORT[i][0]) : '', N() ? (stay ? 'STAY IN' : SHORT[i][1]) : '']; });", "    return ROW().map(function (k) { var r = D.rows[k], stay = !!(r && r.item.kind === 'stay'), w = SHORT[k]; return [Z() ? (stay ? '歇' : w[0]) : '', N() ? (stay ? 'STAY IN' : w[1]) : '']; });")
rep("  var SHORT = [['去', 'GO'], ['吃', 'EAT'], ['喝', 'DRINK']],", "  var SHORT = { wear: ['穿', 'WEAR'], go: ['去', 'GO'], eat: ['吃', 'EAT'], drink: ['喝', 'DRINK'] },")
rep("    var i = clamp(Math.round(V.pos), 0, 3), g = V.ign[i]; return i === 0", "    var i = clamp(Math.round(V.pos), 0, LAST()), g = V.ign[i]; return i === 0")
rep("open: D.open, picks: D.picks, labels: labels(),", "open: D.open, count: LAST() + 1, selFive: V.selFive, picks: D.picks, labels: labels(),")
rep("V.kinds = a.slice(0, 4); }", "V.kinds = a.slice(0, 5); }")
rep("  function turning(t) { for (var i = 1; i < 4; i++) {", "  function turning(t) { for (var i = 1; i <= LAST(); i++) {")
rep("    for (i = 1; i < 4; i++) if (D.open && V.ign[i] !== null", "    for (i = 1; i <= LAST(); i++) if (D.open && V.ign[i] !== null")
rep("V.back = null; V.ign[1] = V.ign[2] = V.ign[3] = null; V.bead.pending = null;", "V.back = null; V.ign[1] = V.ign[2] = V.ign[3] = V.ign[4] = null; V.bead.pending = null;")
rep("  function clearNote() { V.selSign = V.selEl = V.selPlanet = null;", "  function clearNote() { V.selFive = -1; V.selSign = V.selEl = V.selPlanet = null;")
rep("    V.to = clamp(i, 0, 3);", "    V.to = clamp(i, 0, LAST());")
rep("V.bz.t = -99; V.ign[1] = V.ign[2] = V.ign[3] = reduced ? null : 1e9; closeMood();", "V.bz.t = -99; V.ign[1] = V.ign[2] = V.ign[3] = V.ign[4] = reduced ? null : 1e9; closeMood();")
rep("var st0 = state(clock); for (var i = 0; i < 4; i++) Sc.prepare(st0, i);", "var st0 = state(clock); for (var i = 0; i <= LAST(); i++) Sc.prepare(st0, i);")
rep("(nl = nearLine(SLOTS[here() - 1])) && nl.tap);", "(nl = nearLine(ROW()[here() - 1])) && nl.tap);")
rep("    var f = NEAR.find, none, z, e, live = false, again = true;\n", "    var f = NEAR.find, none, z, e, live = false, again = true; if (k === 'wear') return null; // no shop is owed on the card of the clothes\n")
rep("var b = V.bead, key = SLOTS[i - 1], row = D.rows[key]; if (!D.bead || !row) return;", "var b = V.bead, key = ROW()[i - 1], row = D.rows[key]; if (!D.bead || !row) return;")
rep("var lines = D.bead.card[row.item.kind === 'stay' ? 'stay' : key]; b.react = null;", "var lines = key === 'wear' ? [D.bead.wear && D.bead.wear.say || D.bead.card.go[0]] : D.bead.card[row.item.kind === 'stay' ? 'stay' : key]; b.react = null;")
rep("beadUp: beadShown() && D.open ? [false, 1, 2, 3].map(", "count: LAST() + 1, five: ROW() === WEAR_ROW ? 1 : 0, beadUp: beadShown() && D.open ? [false, 1, 2, 3, 4].map(")
rep("V.pos = clamp(drag.pos0 - drag.dx / L.step, -0.3, 3.3);", "V.selFive = -1; V.pos = clamp(drag.pos0 - drag.dx / L.step, -0.3, LAST() + 0.3);")
rep("  function backPages(i) { var r = D.open && i > 0 ? D.rows[SLOTS[i - 1]] : null;", "  function backPages(i) { var r = D.open && i > 0 ? D.rows[ROW()[i - 1]] : null;")
rep("s = NB.splitWords(r.split),", "s = NB && r.split ? NB.splitWords(r.split) : null,")
rep("title: l === 'zh' ? '为什么选这' + (i === 1 ? '里' : '家') : i === 1 ? 'WHY THIS PLACE' : 'WHY THIS SHOP',", "title: r.key === 'wear' ? l === 'zh' ? '为什么这么穿' : 'WHY THESE CLOTHES' : l === 'zh' ? '为什么选这' + (r.key === 'go' ? '里' : '家') : r.key === 'go' ? 'WHY THIS PLACE' : 'WHY THIS SHOP',")
rep("var key = SLOTS[z.win - 1]; V.why[key] = !V.why[key];", "var key = ROW()[z.win - 1]; V.why[key] = !V.why[key];")
rep("else { V.selEl = D.todayEl; V.note = elCap(D.todayEl); } return; }", "else if (z.five !== undefined) { V.selEl = null; V.selFive = z.five; V.note = fiveCap(z.five); } else { V.selEl = D.todayEl; V.note = elCap(D.todayEl); } return; }")
rep("  function skyCap() { // the sky of the day,", "  function fiveCap(i) { var t = WR().five(S.opened.wear, E, i); return { kick: both('今天穿的颜色', 'COLOURS TO WEAR TODAY'), hz: Z() ? t.zh[0] : '', he: N() ? t.en[0] : '', bz: Z() ? t.zh[1] : '', be: N() ? t.en[1] : '' }; } // one of the five charms on the card of the clothes\n  function skyCap() { // the sky of the day,")
rep("    else if (D.person) goTo((here() + 1) % 4);", "    else if (D.person) goTo((here() + 1) % (LAST() + 1));")
rep("    SLOTS.forEach(function (k) { var r = D.rows[k]; if (r) s.push(", "    ROW().forEach(function (k) { var r = D.rows[k]; if (r) s.push(")
rep("V.back && V.back.b && SLOTS[V.back.i - 1] === k ?", "V.back && V.back.b && ROW()[V.back.i - 1] === k ?")
rep("    SLOTS.forEach(function (k) { var r = D.rows[k]; if (r) bits.push(", "    ROW().forEach(function (k) { var r = D.rows[k]; if (r) bits.push(")
rep("['今日签 TODAY’S SIGN 去吃喝歇 GO EAT DRINK STAY IN", "['今日签 TODAY’S SIGN 穿去吃喝歇 WEAR GO EAT DRINK STAY IN 出门在家的衣服穿换好了吗还没帮我配 Dressed to go out? Changed for a day at home? NOT YET, HELP ME DRESSED 在看外面的天气 LOOKING AT THE WEATHER")
rep("V.why = {}; V.ign = [null, null, null, null]; V.bake = [];", "V.why = {}; V.ign = [null, null, null, null, null]; V.bake = [];")
rep("    V.ign[1] = V.ign[2] = V.ign[3] = null;\n    save(); compute(); sync(); closeSheet(); dealKinds();", "    V.ign[1] = V.ign[2] = V.ign[3] = V.ign[4] = null;\n    save(); compute(); sync(); closeSheet(); dealKinds();")
rep("st.pos = here(); st.ign = [null, null, null, null];", "st.pos = here(); st.selFive = -1; st.ign = [null, null, null, null, null];")
rep("[V.bz.on ? 'pillars' : 'chart', 'go', 'eat', 'drink'][here()]", "[V.bz.on ? 'pillars' : 'chart'].concat(ROW())[here()]")
rep("  if (!reduced && D.open) { V.ign[1] = V.ign[2] = V.ign[3] = 1e9; V.bake = [1, 2, 3]; }", "  if (!reduced && D.open) { V.ign[1] = V.ign[2] = V.ign[3] = V.ign[4] = 1e9; V.bake = ROW().map(function (k, i) { return i + 1; }); }")
rep("turns the three cards face down, to draw once more today.", "turns the cards face down, to draw once more today.")
rep("「重新问一次心情」把三张牌扣回去，", "「重新问一次心情」把牌扣回去，")
rep("resealed: ['The three cards are face down again.', '三张牌重新扣上了。']", "resealed: ['The cards are face down again.', '牌重新扣上了。']")

# ---------------------------------------------------------------- the third answer, the weather, and the clothes kept with the cards
rep("st.hint = both('拖动那颗星', 'DRAG THE STAR');", """st.hint = both('拖动那颗星', 'DRAG THE STAR');
      if (WR()) { var inside = NB ? NB.radiusFor(m.e) <= 0 : m.e < 0.15; st.third = { z: Z() ? (inside ? '在家的衣服换好了吗' : '出门的衣服穿好了吗') : '', e: N() ? (inside ? 'Changed for a day at home?' : 'Dressed to go out?') : '', a: [Z() ? '还没，帮我配' : '', N() ? 'NOT YET, HELP ME' : ''], b: [Z() ? (inside ? '换好了' : '穿好了') : '', N() ? (inside ? 'CHANGED' : 'DRESSED') : ''] }; st.goW = m.goW; } /* the third question: what to wear */""")
rep("  function confirmMood(mood, energy) {\n    var m = V.mood; if (!m || m.go) return; m.go = mood; m.goT = clock;", "  function confirmMood(mood, energy, wear) { // wear: true where she asks what to put on\n    var m = V.mood; if (!m || m.go) return; m.go = mood; m.goT = clock; m.goW = wear === true;")
rep("if (V.mood === m && m.aTo === 1) openToday(mood, energy); }, 0); });", "if (V.mood === m && m.aTo === 1) openToday(mood, energy, undefined, wear === true); }, 0); });")
rep("""  function openToday(mood, energy, near) { //""", """  /* The weather: the hours to come, asked for once at a deal, for the position rounded to about a kilometre (nearby.js holds it: spot()), four seconds at most. It is asked for as the
     question of the energy comes up, so that it is mostly there when that is answered. It decides whether anything out of doors is offered (nearby.js: roughSky) and how warm the clothes
     are. Where it cannot be had (outside the United States, no position, no answer) the month and the latitude stand in for it, and the cards say so. It is kept only as part of an
     outfit, and never logged. */
  var SKY = { going: null, t: 0, due: null, wait: null, end: null };
  function askSky() {
    var f = NEAR.find, spot = null, stop, ended = new Promise(function (r) { stop = r; }); SKY.t = performance.now(); SKY.end = function () { stop(null); };
    var where = new Promise(function (ok) { (function look() { spot = f && f.spot ? f.spot() : null; if (spot || !f || f.state === 'no-position' || (SKY.due ? performance.now() - SKY.due > NEAR_WAIT - WR().WAIT : !(V.mood && (V.mood.step === 'energy' || V.mood.go)))) ok(spot); else setTimeout(look, 120); })(); });
    return (SKY.going = Promise.race([where.then(function (at) { return WR().weather({ at: now(), spot: at }); }), ended]).then(function (w) { SKY.end = null; return w || WR().byMonth(now(), spot ? spot.lat : null); }));
  }
  function skyNow() { var g = SKY.going && performance.now() - SKY.t < 900000 ? SKY.going : askSky(); SKY.due = performance.now(); SKY.wait = clock; return g.then(function (w) { SKY.going = SKY.wait = null; return w; }); }
  var HAVE_IN = null; // the entries with a picture, without the outings that are out of doors: what the engine may offer on a rough day (S.opened.inside)
  function haveOf(op) { if (!op.inside || !NB) return HAVE; if (!HAVE_IN) { HAVE_IN = {}; Object.keys(HAVE).forEach(function (k) { if (NB.OUT_ITEMS.indexOf(k) < 0) HAVE_IN[k] = HAVE[k]; }); } return HAVE_IN; }
  function atHome(op, card) { return !!(NB && op.energy !== undefined && NB.radiusFor(op.energy) <= 0) || !!(card.picks.go && card.picks.go.kind === 'stay'); }
  function openToday(mood, energy, near, wear, sky) { // wear: true where the clothes are wanted; sky: the weather, waited for before anything is picked. //""")
rep("    var op = { key: D.ctx.key, half: D.half, mood: mood, part: D.ctx.part }, done,", """    var m0 = V.mood, go0 = m0 && m0.go; function same() { return request === drawVersion && !(go0 && (V.mood !== m0 || m0.go !== go0)); } // nobody has gone back meanwhile
    if (sky === undefined && WR()) return skyNow().then(function (w) { return same() ? openToday(mood, energy, near, wear, w) : undefined; });
    var op = { key: D.ctx.key, half: D.half, mood: mood, part: D.ctx.part }, done,""")
rep("    var c0 = D.b ? E.drawCard(cardInput(op), now()) : null;", "    if (NB && sky && NB.roughSky(sky)) op.inside = 1; // nothing out of doors today\n    var c0 = D.b ? E.drawCard(cardInput(op), now()) : null;")
rep("    if (near === undefined && NEAR.find && c0) return nearDeal(c0, request).then(function (got) { return got === false ? undefined : openToday(mood, energy, got); });", "    if (near === undefined && NEAR.find && c0) return nearDeal(c0, request, sky).then(function (got) { return got === false ? undefined : openToday(mood, energy, got, wear, sky); });")
rep("    if (near && near.near && c0) { op.near = near.near; NB.overlay(c0, op.near, E, HAVE); }", "    if (wear && WR() && c0) op.wear = WR().pick({ E: E, person: D.person, ctx: D.ctx, planets: D.planets, gender: S.gender, half: D.half, stay: atHome(op, c0), energy: op.energy === undefined ? null : op.energy, mood: mood, weather: sky });\n    if (near && near.near && c0) { op.near = near.near; NB.overlay(c0, op.near, E, HAVE); }")
rep("function cardInput(op) { return {", "function cardInput(op) { return { have: haveOf(op),")
rep(" part: op.part, restrictions: S.R, have: HAVE }; }", " part: op.part, restrictions: S.R }; }")
rep("  function nearCtx(only) { var c = { at: now(), engine: E, have: HAVE, deal: NEAR.tries };", "  function nearCtx(only, sky) { var c = { at: now(), engine: E, have: HAVE, deal: NEAR.tries, sky: sky || null };")
rep("  function nearDeal(card, request) {", "  function nearDeal(card, request, sky) {")
rep("timer = setTimeout(end, NEAR_WAIT, null), input = nearInput(card), ctx = nearCtx();", "timer = setTimeout(end, Math.max(3000, NEAR_WAIT - (SKY.due ? performance.now() - SKY.due : 0)), null), input = nearInput(card), ctx = nearCtx(null, sky); SKY.due = null;")
rep("    var m = V.mood; if (!m || m.go) return; m.go = mood; m.titleOut = clock;\n", "    var m = V.mood; if (!m || m.go) return; m.go = mood; m.titleOut = clock; if (WR() && !(SKY.going && performance.now() - SKY.t < 900000)) askSky();\n")
rep("      if (NEAR.wait && clock - NEAR.wait.t > 0.35) {", "      if (SKY.wait !== null && clock - SKY.wait > 0.35) { st.hint = both('在看外面的天气…', 'LOOKING AT THE WEATHER…'); st.touched = false; }\n      if (NEAR.wait && clock - NEAR.wait.t > 0.35) {")
rep("if (current.key !== op.key || current.part !== op.part) { done(openToday(mood, energy)); return; }", "if (current.key !== op.key || current.part !== op.part) { done(openToday(mood, energy, undefined, wear)); return; }")
rep("      if (m.go) { if (NEAR.wait) NEAR.wait.end(null); return; }", "      if (m.go) { if (NEAR.wait) NEAR.wait.end(null); if (SKY.end) SKY.end(); return; }")
rep("if (z.zone === 'ok') confirmMood(m.moodKey, m.e); else if (z.zone === 'bar')", "if (z.zone === 'ok') confirmMood(m.moodKey, m.e, z.wear); else if (z.zone === 'bar')")
rep("else if (e.key === 'Enter') { confirmMood(m.moodKey, m.e); e.preventDefault(); }", "else if (e.key === 'Enter') { confirmMood(m.moodKey, m.e); e.preventDefault(); } else if (WR() && (e.key === 'w' || e.key === 'W')) { confirmMood(m.moodKey, m.e, true); e.preventDefault(); }")
rep("  function nearCtx(only, sky) {", "  if (window.TSWear) { T.how[0] += ' If you are not dressed yet there is a fourth card: the colour from the five elements, the cut from Venus in your birth chart, how warm from the weather. The weather of the next hours comes from the US National Weather Service, asked for a place rounded to about a kilometre and not kept; in rain, snow, wind, frost or great heat nothing out of doors is offered.'; T.how[1] += '还没穿好的话多一张「穿」：颜色看五行，剪裁看你本命盘的金星，冷热看天气。接下来几小时的天气来自美国国家气象局，位置只取到约一公里，不保存；下雨、下雪、风大、太冷或太热的日子，不推荐户外的地方。'; }\n  function nearCtx(only, sky) {")

open(out, 'w', encoding='utf-8').write(page)
print('laid: %s (%d characters), nearby.js %s, wear.js %s (%d bytes)' % (out, len(page), mark(module), mark(bundle), pathlib.Path(bundle).stat().st_size))
