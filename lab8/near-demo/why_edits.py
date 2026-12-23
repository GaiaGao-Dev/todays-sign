#!/usr/bin/env python3
"""python3 lab8/near-demo/why_edits.py <page in> <page out> <nearby.js>

Lays "why this shop" into the page that is up at near-demo (gh-pages 227eadd, sha256 3e5316441f3583f1): the short line under a shop's name, the whole reason on
the back of its card, the shops of the last ten days, and the mark of the nearby.js it goes with. Every piece must be found exactly once, or nothing is written.
The hooks of the nearby places themselves are laid by lab8/nearby/make_patch.py and are in that page already; this goes on top."""
import hashlib, sys

src, out, module = sys.argv[1:4]
page = open(src, encoding='utf-8').read()


def rep(old, new, times=1):
    global page
    n = page.count(old)
    if n != times:
        sys.exit('found %d times, wanted %d: %s' % (n, times, old[:120]))
    page = page.replace(old, new)


# ---------------------------------------------------------------- the module's mark: a phone must never run the new page with an old module
import re
mark = hashlib.sha1(open(module, 'rb').read()).hexdigest()[:8]
page, n = re.subn(r'nearby\.js\?v=[0-9a-f]{8}', 'nearby.js?v=' + mark, page)
if n < 1:
    sys.exit('no nearby.js?v= in this page')

# ---------------------------------------------------------------- page.js: what is kept
rep("hintBead: false, pair: null, pendingDiet: false, askedHour: false };", "hintBead: false, lately: {}, pair: null, pendingDiet: false, askedHour: false };")
rep("S.opened = null; S.hintSwipe = S.hintPic = S.hintHold = S.hintBead = false;", "S.opened = null; S.lately = {}; S.hintSwipe = S.hintPic = S.hintHold = S.hintBead = false; V.back = null;")

# a kept place says why; one kept by the page as it was before gets its words now
rep("D.card = D.open ? E.drawCard(cardInput(S.opened), n) : null; if (D.card && S.opened.near && NB) NB.overlay(", "D.card = D.open ? E.drawCard(cardInput(S.opened), n) : null; if (D.card && S.opened.near && NB) NB.explain(D.card, S.opened.near, E, D.planets); if (D.card && S.opened.near && NB) NB.overlay(")
rep("""        if (r.item.near) { D.rows[r.key].rz = r.item.near.why.zh; D.rows[r.key].re = r.item.near.why.en; D.rows[r.key].name = NB.titles(r.item.near, Z(), N()); }""",
    """        if (r.item.near) { var nr = r.item.near, rw = D.rows[r.key]; rw.name = NB.titles(nr, Z(), N()); if (nr.fit) { rw.rz = nr.fit.zh; rw.re = nr.fit.en; rw.full = nr.full; rw.split = nr.split; whyFonts(nr); } else { rw.rz = nr.why.zh; rw.re = nr.why.en; } }""")

# ---------------------------------------------------------------- the shops of the last ten days: their numbers and the day, nothing else
rep("  function nearInput(card) { return { card: card, restrictions: S.R, natal: D.planets }; }\n", """  function nearInput(card) { return { card: card, restrictions: S.R, natal: D.planets, seen: latelySeen() }; }
  /* A shop that came up on this phone in the last ten days steps back (nearby.js: REST). Kept for that: the number the map gives the shop and the day of the card, no name and no position.
     What came up today does not count, so that the same day keeps the same card. */
  function dayNo(key) { var m = /^(\\d{4})-(\\d{1,2})-(\\d{1,2})/.exec(key || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000) : 0; }
  function latelySeen() { var out = {}, today = dayNo(D.ctx.key), id, ago; if (!S.lately || typeof S.lately !== 'object') S.lately = {}; for (id in S.lately) { ago = today - dayNo(S.lately[id]); if (ago > NB.REST_DAYS || ago < 0) delete S.lately[id]; else if (ago > 0) out[id] = ago; } return out; }
  function latelyKeep(op) { if (!op.near) return; latelySeen(); SLOTS.forEach(function (k) { if (op.near[k] && op.near[k].id) S.lately[op.near[k].id] = op.key; }); }
  var whyAsked = {};
  function whyFonts(p) { // the letters of these words, in the page's own face, before they are drawn
    if (whyAsked[p.id + D.ctx.key]) return; whyAsked[p.id + D.ctx.key] = true; if (!document.fonts || !document.fonts.load) return;
    var s = '为什么选这家里次谁说了算星盘心情精力轻点翻回看英文图' + p.fit.zh + p.full.map(function (b) { return b.t.zh + b.zh; }).join(''), again = function () { Sc.forgetBacks(); resized = true; };
    try { Promise.all(['400', '600', '700'].map(function (w) { return document.fonts.load(w + ' 12px "Noto Serif SC"', s); }).concat([document.fonts.load('500 12px "Cormorant Garamond"', 'why'), document.fonts.load('600 12px "Cormorant Garamond"', 'why')])).then(again, again); } catch (err) { /* the words come in the phone's own face */ }
  }
""")
rep("SLOTS.forEach(function (k) { if (got.near[k]) op.near[k] = got.near[k]; }); save(); compute(); sync();", "SLOTS.forEach(function (k) { if (got.near[k]) op.near[k] = got.near[k]; }); latelyKeep(op); save(); compute(); sync();")
rep("    S.opened = op; save(); compute(); ownNow(D.card);", "    S.opened = op; if (NB) latelyKeep(op); save(); compute(); ownNow(D.card);")

# ---------------------------------------------------------------- the words under the card
rep("return { kick: both(r.lz, r.le), hz: r.name ? r.name[0] :", "var shop = r.full ? r : null; return { kick: shop && Z() && N() ? '' : both(r.lz, r.le), shop: !!shop, note: shop ? [Z() ? r.nz : '', N() ? r.ne : ''].filter(Boolean) : null, hz: r.name ? r.name[0] :")
rep("bz: Z() ? (why ? r.rz : r.nz) : '', be: N() ? (why ? r.re : r.ne) : '',\n", "bz: Z() ? (why || shop ? r.rz : r.nz) : '', be: N() ? (why || shop ? r.re : r.ne) : '',\n")
rep("      hint: nearCredit(r, foot ?", "      way: shop && !forExport && !nl && !(V.back && V.back.i === i && V.back.b) ? Z() ? '点图看为什么选这' + (i === 1 ? '里' : '家') : 'TAP THE PICTURE FOR WHY' : '',\n      hint: nearCredit(r, foot ?")
rep("!forExport && !nl && !S.hintPic && (r.rz || r.re) ? both('点图看理由', 'TAP THE PICTURE') : '')", "!forExport && !nl && !shop && !S.hintPic && (r.rz || r.re) ? both('点图看理由', 'TAP THE PICTURE') : '')")
rep("capUnits: Z() && N() ? 178 : 134,", "capUnits: Z() && N() ? 184 : 150,")

# ---------------------------------------------------------------- a tap on the picture turns the card over; the next tap its second page, where both languages are on; then back
rep("    if (z.zone === 'pic') { var key = SLOTS[z.win - 1]; V.why[key]", "    if (z.zone === 'pic' && turnOver(z.win)) return;\n    if (z.zone === 'pic') { var key = SLOTS[z.win - 1]; V.why[key]")
rep("  function tap(z) {\n    if (z.zone === 'bead')", """  /* The back of a card with a shop: why this one, in full. V.back: { i: the card, a: the side it turns from, b: the side it turns to (0 the picture, 1 and up its pages), t }. */
  function backPages(i) { var r = D.open && i > 0 ? D.rows[SLOTS[i - 1]] : null; if (!r || !r.full) return null; var f = r.full, s = NB.splitWords(r.split), mk = function (l) { return { lang: l, title: l === 'zh' ? '为什么选这' + (i === 1 ? '里' : '家') : i === 1 ? 'WHY THIS PLACE' : 'WHY THIS SHOP', blocks: f.map(function (b) { return [b.t[l], b[l]]; }), split: r.split, says: s ? s[l] : '', foot: l === 'zh' && N() ? '轻点看英文' : l === 'zh' ? '轻点翻回' : 'TAP TO TURN BACK' }; }; return [Z() ? mk('zh') : null, N() ? mk('en') : null].filter(Boolean); }
  function turnOver(i) {
    var pages = backPages(i), b = V.back && V.back.i === i ? V.back : null; if (!pages) return false; if (b && !reduced && clock - b.t < 0.42) return true; // let it come to rest first
    var from = b ? b.b : 0, to = from < pages.length ? from + 1 : 0; V.back = { i: i, a: from, b: to, t: clock }; V.note = null; V.selEl = null; V.selSky = false;
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* no matter */ } resized = true; canvas.setAttribute('aria-label', label()); return true;
  }
  function tap(z) {
    if (z.zone === 'back') { turnOver(z.win); return; }
    if (z.zone === 'bead')""")
rep("cap: caption(), tagToday:", "cap: caption(), back: backState(t), tagToday:")
rep("  function bzData() {", """  function backState(t) { var b = V.back; if (!b) return null; if (Math.abs(V.pos - b.i) > 0.55 || !backPages(b.i) || (b.b === 0 && t - b.t > 0.7)) { V.back = null; return null; } return { i: b.i, a: b.a, b: b.b, k: reduced ? 99 : t - b.t, pages: backPages(b.i) }; }
  function bzData() {""")
rep("st.sheen = (t - 1) / 3.6 * 1.3 - 0.15;", "st.sheen = (t - 1) / 3.6 * 1.3 - 0.15; if (st.back) { st.back.k = 99; }")
rep("drawVersion++; S.opened = null; V.bake = []; V.why = {};", "drawVersion++; S.opened = null; V.bake = []; V.why = {}; V.back = null;")
rep("    V.why = {}; V.bz.on = false; V.bz.t = -99; V.ign[1]", "    V.why = {}; V.back = null; V.bz.on = false; V.bz.t = -99; V.ign[1]")
rep("V.mood = V.flash = null; V.why = {};", "V.mood = V.flash = null; V.why = {}; V.back = null;")

# what a screen reader is told: the short line with each card, and the whole reason of the one that lies turned over
rep("concat(r.name || [Z() ? r.tz : '', N() ? r.te : '']).filter(Boolean).join(' ') + '. ' + [Z() ? r.nz : '', N() ? r.ne : '']", "concat(r.name || [Z() ? r.tz : '', N() ? r.te : '']).filter(Boolean).join(' ') + '. ' + [Z() ? r.nz : '', N() ? r.ne : ''].concat(r.full ? [Z() ? r.rz : '', N() ? r.re : ''] : []).concat(V.back && V.back.b && SLOTS[V.back.i - 1] === k ? backPages(V.back.i).map(function (p) { return p.title + ': ' + p.blocks.map(function (b) { return b.join(': '); }).join(' ') + ' ' + p.says; }) : [])")

# ---------------------------------------------------------------- scene.js: the words under a card with a shop
rep("""    if (C.kick) txt(ctx, C.kick, x, y, { font: capsFont(C.kick, u, 9.6, 8.4, '700'), color: rgb(GILT), sp: 1.9 * u });
    ctx.globalAlpha = alpha;
    y += 28 * u;""", """    if (C.kick) txt(ctx, C.kick, x, y, { font: capsFont(C.kick, u, 9.6, 8.4, '700'), color: rgb(GILT), sp: 1.9 * u });
    ctx.globalAlpha = alpha;
    if (C.shop) { shopWords(ctx, L, st, C, alpha, age, x, y + (C.kick ? 26 : 6) * u, Wd); return; }
    y += 28 * u;""")
rep("  // While another hour is being looked at: that hour, and the track it is dragged along.\n", """  // Chinese in lines that end where a clause ends, as few and as even as they come, by preference after a full stop; where the width allows no such lines, as anywhere else.
  var PHRASED = {}, PHRASES = 0;
  function phrased(ctx, str, width, most) {
    var key = [ctx.font, Math.round(width), most, str].join('|'); if (PHRASED[key]) return PHRASED[key];
    var ph = String(str).match(/[^，。；：！？]+[，。；：！？」』”’）]*/g) || [], n = ph.length, wd = ph.map(function (p) { return ctx.measureText(p).width; }), best = null, least = Infinity, m, i;
    if (n > 1 && n < 11) for (m = 0; m < 1 << n - 1; m++) {
      var lines = [ph[0]], w = [wd[0]], cost = 0; for (i = 1; i < n; i++) if (m >> i - 1 & 1) { if (!/。/.test(ph[i - 1])) cost += 0.06; lines.push(ph[i]); w.push(wd[i]); } else { lines[lines.length - 1] += ph[i]; w[w.length - 1] += wd[i]; }
      var top = Math.max.apply(null, w); if (lines.length > most || top > width) continue; cost += lines.length * 10; for (i = 0; i < w.length; i++) cost += Math.pow((top - w[i]) / width, 2); if (cost < least) { least = cost; best = lines; }
    }
    if (++PHRASES > 60) { PHRASED = {}; PHRASES = 0; } return (PHRASED[key] = best || wrapEven(ctx, str, width, most));
  }
  /* Under a card with a shop: its name (one line for each language), what it is and how far, then the line on how it goes with the person, always there; the way to the
     whole reason, and the credit the map asks for. The words keep their size; the small label goes first where both languages are on. */
  function shopWords(ctx, L, st, C, alpha, age, x, y, Wd) {
    var u = L.u, two = !!(C.bz && C.be), sz, f, lz = [], le = [], i;
    if (C.be) { ctx.font = 'italic 500 ' + (two ? 13.6 : 15) * u + 'px ' + SERIF; le = wrapEven(ctx, C.be, Wd, 4); }
    if (C.bz) { ctx.font = '400 ' + (two ? 12.8 : 13.6) * u + 'px ' + SERIF; lz = phrased(ctx, C.bz, Wd, le.length > 3 ? 2 : 3); }
    if (C.hz) { sz = fit(ctx, C.hz, '600', SERIF, 20 * u, 12.5 * u, Wd, 0.8 * u); incise(ctx, C.hz, x, y, { font: '600 ' + sz + 'px ' + SERIF, color: rgb(IVORY), sp: 0.8 * u }, age - .04, u); y += (C.he ? 20 : 19) * u; }
    if (C.he) { f = C.hz ? 'italic 500' : 'italic 600'; sz = fit(ctx, C.he, f, SERIF, (C.hz ? 16 : 22) * u, 12 * u, Wd); incise(ctx, C.he, x, y, { font: f + ' ' + sz + 'px ' + SERIF, color: rgb(IVORY, C.hz ? 0.82 : 1) }, age - (C.hz ? .27 : .04), u); y += (C.hz ? 17 : 19) * u; }
    ctx.globalAlpha = alpha * smooth(.32, .78, age);
    (C.note || []).forEach(function (l) { var zhl = isZh(l), fz = fit(ctx, l, zhl ? '600' : '500', SERIF, (zhl ? 11 : 12.4) * u, 8.5 * u, Wd, 0.4 * u); words(ctx, l, x, y, (zhl ? '600 ' : '600 ') + fz * (zhl ? 1.06 : 1) + 'px ' + SERIF, '600 ' + fz * (zhl ? 1.02 : 0.86) + 'px ' + FIGS, rgb(GILT, 0.95)); y += 15 * u; });
    y += 5 * u;
    if (C.bz) { f = '400 ' + (two ? 12.8 : 13.6) * u + 'px ' + SERIF; for (i = 0; i < lz.length; i++) { txt(ctx, lz[i], x, y, { font: f, color: rgb(IVORY, 0.95) }); y += (two ? 17 : 19.5) * u; } }
    if (C.be) { f = 'italic 500 ' + (two ? 13.6 : 15) * u + 'px ' + SERIF; for (i = 0; i < le.length; i++) { txt(ctx, le[i], x, y, { font: f, color: rgb(IVORY, two ? 0.76 : 0.95) }); y += (two ? 15 : 17) * u; } }
    ctx.globalAlpha = alpha * smooth(.55, .96, age);
    if (C.way) { f = fit(ctx, C.way, '700', CAPS, (isZh(C.way) ? 10.4 : 8.8) * u, 7 * u, L.w - 30 * u, 1.6 * u); txt(ctx, C.way, x, y + 5 * u, { font: '700 ' + f + 'px ' + CAPS, color: rgb(GILT, 0.62 + 0.36 * (0.5 + 0.5 * Math.sin(st.t * 2.1))), sp: 1.6 * u }); }
    if (C.hint) { f = fit(ctx, C.hint, '600', CAPS, (isZh(C.hint) ? 8.2 : 7.6) * u, 6.4 * u, L.w - 30 * u, 1 * u); txt(ctx, C.hint, x, y + 20 * u, { font: '600 ' + f + 'px ' + CAPS, color: rgb(GILT, 0.55), sp: 1 * u }); }
    ctx.restore();
  }
  // While another hour is being looked at: that hour, and the track it is dragged along.
""")

# ---------------------------------------------------------------- scene.js: no line begins with a comma or a closing bracket, in English either
rep("width > width && !/^[，。、；：！？）》」』”’·]/.test(toks[i])".replace('width > width', ".width > width"), ".width > width && !/^[，。、；：！？）》」』”’·,.;:!?)]/.test(toks[i])")

# ---------------------------------------------------------------- scene.js: the back of a card, and its turning
rep("  // A card in its place. The one in front leans toward the hand as a thing with depth would:", """  /* The back of a card with a shop: why this one, in four short blocks. The ground is the painting's own back, dimmed, with a dark leaf laid in it and gold wire round that; no
     flat sheet over the cards. Cut once for each page at the size it is shown at, as large as the words fit. */
  var BACKS = {}, BACK_IN = 40, SPLIT_C = [[240, 200, 119], [214, 128, 122], [104, 176, 170]], TURN = { edge: 0.17, open: 0.23, end: 0.5 };
  var FIGS = '"Noto Serif SC","Songti SC",serif';
  function runs(ctx, str) { return String(str).match(/[0-9%°]+|[^0-9%°]+/g) || []; }
  function wide(ctx, str, f, fd) { var w = 0; runs(ctx, str).forEach(function (r) { ctx.font = /^[0-9%°]/.test(r) ? fd : f; w += ctx.measureText(r).width; }); ctx.font = f; return w; }
  function words(ctx, str, x, y, f, fd, color, align) { // a line of text whose figures are set in FIGS: the letters' own face writes 1 like a small I
    var w = align === 'left' ? 0 : wide(ctx, str, f, fd), px = align === 'left' ? x : x - w / 2; ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    runs(ctx, str).forEach(function (r) { ctx.font = /^[0-9%°]/.test(r) ? fd : f; ctx.fillText(r, px, y); px += ctx.measureText(r).width; }); ctx.font = f;
  }
  function parted(ctx, str, width) {
    var toks = String(str).match(/\\d+ ?(?:分钟|公里|家|个|度)|[\\w’'\\-.,:;!?%+°]+\\s*|[^\\w\\s]\\s*|\\s+/g) || [];
    function at(w) { var lines = [], cur = ''; toks.forEach(function (t) { var next = cur + t; if (cur && ctx.measureText(next.replace(/\\s+$/, '')).width > w && !/^[，。、；：！？）》」』”’·,.;:!?)]/.test(t)) { lines.push(cur.replace(/\\s+$/, '')); cur = t; } else cur = next; }); if (cur.trim()) lines.push(cur.replace(/\\s+$/, '')); return lines; }
    var best = at(width), n = best.length, w, l; if (n > 1) for (w = width; w > width * 0.86 && ctx.measureText(best[best.length - 1]).width < width * 0.2; w -= width * 0.02) { l = at(w); if (l.length > n) break; best = l; } return best;
  }
  function backPage(st, pg, px) {
    var key = [st.ground, pg.lang, px, pg.title, pg.foot, pg.says].join('|') + pg.blocks.map(function (b) { return b.join(''); }).join(''); if (BACKS[key]) return BACKS[key];
    var w = Math.max(320, Math.min(1320, Math.round(px))), c = canvasOf(w, w * 1.5), g = c.getContext('2d'), k = w / K.W, zhl = pg.lang === 'zh', x0 = 92, wd = K.W - 2 * x0, i, size, plan, top = 74, foot = K.H - 82;
    g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(K.back({ ground: st.ground }), 0, 0);
    g.save(); g.clip(K.edgePath(0)); g.fillStyle = 'rgba(6,8,12,0.38)'; g.fillRect(0, 0, K.W, K.H);
    var leaf = roundRect(BACK_IN, BACK_IN, K.W - 2 * BACK_IN, K.H - 2 * BACK_IN, 20), lg = g.createLinearGradient(0, 0, 0, K.H); lg.addColorStop(0, 'rgba(13,13,18,0.93)'); lg.addColorStop(0.5, 'rgba(8,10,15,0.95)'); lg.addColorStop(1, 'rgba(14,12,14,0.93)'); g.fillStyle = lg; g.fill(leaf);
    if (P.pearl) { g.save(); g.clip(leaf); g.globalAlpha = 0.05; g.fillStyle = g.createPattern(P.pearl(), 'repeat'); g.fillRect(0, 0, K.W, K.H); g.restore(); }
    K.wire(g, leaf, 1.8, 0.95); K.wire(g, roundRect(BACK_IN + 9, BACK_IN + 9, K.W - 2 * BACK_IN - 18, K.H - 2 * BACK_IN - 18, 14), 0.7, 0.55, true);
    [[BACK_IN + 26, BACK_IN + 26], [K.W - BACK_IN - 26, BACK_IN + 26], [BACK_IN + 26, K.H - BACK_IN - 26], [K.W - BACK_IN - 26, K.H - BACK_IN - 26]].forEach(function (q) { K.bead(g, q[0], q[1], 3.4, 0.95); });
    function rule(y, half) { var p = new Path2D(); p.moveTo(K.W / 2 - half, y); p.lineTo(K.W / 2 - 12, y); p.moveTo(K.W / 2 + 12, y); p.lineTo(K.W / 2 + half, y); K.wire(g, p, 0.9, 0.7, true); K.bead(g, K.W / 2, y, 3, 0.95); }
    function body(s) { return zhl ? '400 ' + s + 'px ' + SERIF : '500 ' + s * 1.1 + 'px ' + SERIF; }
    function figs(s) { return '400 ' + s * (zhl ? 0.96 : 0.9) + 'px ' + FIGS; }
    function lay(s) { // how it all falls at this size: the lines of each block, and how high they stand together
      var lh = s * (zhl ? 1.5 : 1.3), h = 0, out = pg.blocks.map(function (b) { g.font = body(s); var l = parted(g, b[1], wd - (zhl ? 0 : s * 0.4)); h += s * 1.5 + l.length * lh; return l; }); return { lines: out, lh: lh, h: h, s: s };
    }
    var room = foot - top - 62 - (pg.split ? 92 : 14) - 30; for (size = 37; size > 25; size -= 0.5) { plan = lay(size); if (plan.h + 3 * 20 <= room) break; }
    var spare = Math.max(0, room - plan.h), gap = Math.min(size * 1.1, Math.max(14, spare / 3)), y = top + 36;
    g.textAlign = 'center'; txt(g, pg.title, K.W / 2, y, { font: '700 ' + (zhl ? 34 : 27) + 'px ' + CAPS, color: rgb(GILT), sp: zhl ? 6 : 4 }); rule(y + 24, 150); y += 52 + Math.max(0, (spare - 3 * gap) * 0.4);
    pg.blocks.forEach(function (b, n) {
      y += plan.s * 1.02; txt(g, b[0], x0, y, { font: '700 ' + plan.s * (zhl ? 1 : 1.08) + 'px ' + SERIF, color: rgb(GILT), align: 'left', sp: zhl ? 1.5 : 0.6 }); y += plan.s * 0.42;
      plan.lines[n].forEach(function (l) { y += plan.lh; words(g, l, x0, y - plan.lh * 0.16, body(plan.s), figs(plan.s), rgb(IVORY, 0.95), 'left'); }); y += plan.s * 0.06 + gap;
    });
    if (pg.split) { // where its lead came from: a bar in three stuffs, and the figures
      var by = foot - 70, bx = x0, sum = wd; pg.split.forEach(function (v, n) { var ww = sum * v / 100; if (ww > 0.5) { var bg = g.createLinearGradient(0, by, 0, by + 12); bg.addColorStop(0, rgb(SPLIT_C[n], 0.95)); bg.addColorStop(1, rgb(SPLIT_C[n], 0.6)); g.fillStyle = bg; g.fillRect(bx, by, ww, 12); } bx += ww; });
      var bp = new Path2D(); bp.rect(x0, by, wd, 12); K.wire(g, bp, 0.9, 0.9, true); var fz = fit(g, pg.says, '600', SERIF, zhl ? 28 : 31, 20, wd - 20); words(g, pg.says, K.W / 2, by + 45, '600 ' + fz + 'px ' + SERIF, '600 ' + fz * (zhl ? 0.94 : 0.86) + 'px ' + FIGS, rgb(IVORY, 0.92));
    }
    txt(g, pg.foot, K.W / 2, foot + 10, { font: '700 ' + (zhl ? 23 : 19) + 'px ' + CAPS, color: rgb(GILT, 0.8), sp: zhl ? 3 : 2.4 });
    g.restore(); g.save(); g.globalCompositeOperation = 'destination-in'; g.fillStyle = '#000'; g.fill(K.edgePath(0)); g.restore();
    var ks = Object.keys(BACKS); if (ks.length > 5) delete BACKS[ks[0]]; c._at = plan.s; return (BACKS[key] = c);
  }
  function forgetBacks() { BACKS = {}; }
  function sideOf(st, i) { // which side of a card that is being turned over is seen now, how far it has come round, and how bright it still is
    var b = st.back; if (!b || b.i !== i || st.reveals && st.ign && st.ign[i] > 1e8) return null; var k = st.reduced || st.still ? 99 : b.k, side = k < TURN.open ? b.a : b.b;
    return { page: side ? b.pages[side - 1] : null, fl: k >= TURN.end ? 1 : k < TURN.edge ? Math.max(0.02, Math.cos(PI / 2 * easeIn(k / TURN.edge))) : k < TURN.open ? 0.02 : Math.max(0.02, easeOut((k - TURN.open) / (TURN.end - TURN.open))), lit: k < TURN.open ? 0 : 1 - easeOut((k - TURN.open) / 0.4) };
  }
  function backSide(g, st, bk, o) {
    var f = backPage(st, bk.page, o.px); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(f, 0, 0, K.W, K.H);
    g.save(); g.clip(K.edgePath(0)); if (bk.lit > 0.01) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,236,196,' + 0.5 * bk.lit + ')'; g.fillRect(0, 0, K.W, K.H); g.globalCompositeOperation = 'source-over'; }
    if (o.dim > 0.01) { g.fillStyle = 'rgba(4,6,10,' + 0.56 * o.dim + ')'; g.fillRect(0, 0, K.W, K.H); } g.restore();
  }
  // A card in its place. The one in front leans toward the hand as a thing with depth would:""")
rep("sx = kind === 0 ? fl : 1, sy = kind === 1 ? fl : 1, turn = 1 - fl; // door and lid turn edge-on; the others stay flat", "sx = kind === 0 ? fl : 1, sy = kind === 1 ? fl : 1, turn = 1 - fl; // door and lid turn edge-on; the others stay flat\n    var bk = whole && i > 0 ? sideOf(st, i) : null; if (bk) { sx *= bk.fl; turn = Math.max(turn, 1 - bk.fl); } // turned over by a tap, like a door")
rep("g.setTransform(bw / K.W, 0, 0, bw / K.W, 0, 0); g.save(); inside(g, st, sk, i, o); g.restore();\n      var wd = sl.w * pop", "g.setTransform(bw / K.W, 0, 0, bw / K.W, 0, 0); g.save(); if (bk && bk.page) backSide(g, st, bk, o); else inside(g, st, sk, i, o); g.restore();\n      var wd = sl.w * pop")
rep("      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low';\n      for (jy = 0; jy < LEAN_NY; jy++) for (jx = 0; jx < LEAN_NX; jx++) { // each square as it would be seen there", "      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; if (bk) ctx.scale(sx, sy);\n      for (jy = 0; jy < LEAN_NY; jy++) for (jx = 0; jx < LEAN_NX; jx++) { // each square as it would be seen there")
rep("      else { inside(ctx, st, sk, i, o); if (!up && kind > 1", "      else if (bk && bk.page) backSide(ctx, st, bk, o);\n      else { inside(ctx, st, sk, i, o); if (!up && kind > 1")
rep("      if (sl.dim > 0.5) return { zone: 'side', index: i };\n", "      if (sl.dim > 0.5) return { zone: 'side', index: i };\n      if (st.back && st.back.i === i && st.back.b) return { zone: 'back', win: i, px: (x - sl.x) / (sl.w / K.W), py: (y - sl.y) / (sl.h / K.H) }; // it lies turned over: a tap anywhere on it turns it on\n")
rep("  function motes(ctx, L, st, a) {\n", "  function motes(ctx, L, st, a) {\n    if (st.back && st.back.b) a *= 0.12; // hardly any in front of what is being read\n")
rep("prepare: prepare, readyEnergy: readyEnergy,", "prepare: prepare, forgetBacks: forgetBacks, backPage: backPage, readyEnergy: readyEnergy,")

open(out, 'w', encoding='utf-8').write(page)
print('laid into', out, 'with nearby.js', mark, '· sha256', hashlib.sha256(page.encode()).hexdigest()[:16])
