#!/usr/bin/env python3
"""make_patch.py <index.html in> <index.html out>: lays the hooks for real places nearby (src/nearby.js) into the demo page.

Each change is made at a line of the page found by its exact text; if the page has moved on and a line is no longer there, it stops and
says which. lab8/nearby/page.patch is what this does to demo/index.html on gh-pages (the commit is named in README.md). Besides the patch,
the page needs src/nearby.js copied beside it as nearby.js.

What the hooks do (the owner, 12-22: the system dialog by itself on opening; and after a day's trial "没看到店名 这个得修"):
 - load nearby.js before the engine;
 - once the page has drawn its first frames, ask the phone's own location dialog, with no gesture, and fetch what is around (TSNearby.search);
 - when the cards are made (openToday), wait for the places up to seven seconds with a small line under the button ("在找你附近的店…"); a tap
   ends the wait; then choose, and keep the chosen places with the card (S.opened.near), so a card once turned stays what it was;
 - draw them through the card's own words and her pictures (TSNearby.overlay); OpenStreetMap credited in the small line under a card that shows
   a real place, and on a saved picture of it;
 - a card that has no shop of its own says why in one small line (no position, no answer, nothing that fits within the radius), and a tap on
   that line tries again;
 - a card turned before its places came, or reopened without them, is filled in when they come: what was picked stays, only a place of that
   same kind is put to it (TSNearby.lacking);
 - nothing of the position is kept; what is kept goes with the card day."""
import hashlib, pathlib, sys

SRC, DST = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
s = SRC.read_text(encoding='utf-8')


def put(old, new, what):
    global s
    n = s.count(old)
    if n != 1: sys.exit('make_patch: the line for %s is found %d times, not once: the page has moved on' % (what, n))
    s = s.replace(old, new)


# 1. the module, before the engine; its address carries a mark of what is in it, so that a phone never runs a new page with the module of the time before (Pages lets
#    a file be kept for ten minutes). So: the module changed -> lay the hooks again.
MARK = hashlib.sha1((pathlib.Path(__file__).resolve().parents[2] / 'src' / 'nearby.js').read_bytes()).hexdigest()[:8]
put("<script>\n/* Today's Sign — deterministic card engine.",
    "<script src=\"nearby.js?v=" + MARK + "\"></script>\n<script>\n/* Today's Sign — deterministic card engine.",
    'the engine')
# 2. the scene: the small line that says why a card has no shop of its own, under the words of the card; L.near says where it stands, for a tap
put("    if (C.hint) txt(ctx, C.hint, x, y + 9 * u, { font: capsFont(C.hint, u, 9.6, 8.6, '700'), color: rgb(GILT, 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(st.t * 2.1))), sp: 1.8 * u });\n",
    "    if (C.hint) txt(ctx, C.hint, x, y + 9 * u, { font: capsFont(C.hint, u, 9.6, 8.6, '700'), color: rgb(GILT, 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(st.t * 2.1))), sp: 1.8 * u });\n"
    "    if (C.near) { var ny = y + (C.hint ? 25 : 10) * u; C.near.forEach(function (l, j) { var zhl = isZh(l), sp = (zhl ? 1.4 : 0.9) * u, fz = fit(ctx, l, '700', CAPS, (zhl ? 11 : 8.8) * u, 6.6 * u, L.w - 36 * u, sp); txt(ctx, l, x, ny + j * 15 * u, { font: '700 ' + fz + 'px ' + CAPS, color: rgb(GILT, C.nearLive ? 0.55 + 0.4 * (0.5 + 0.5 * Math.sin(st.t * 2.1)) : 0.92), sp: sp }); }); L.near = { y: ny + (C.near.length - 1) * 7.5 * u - 3 * u, h: (C.near.length * 7.5 + 11) * u }; } // why this card has no shop of its own, or that one is being looked for (nearby.js)\n",
    'the caption drawn')
# 3. what is kept goes with its day; a turned card wears its places
put("    D.open = !!(D.person && S.opened && S.opened.key === c.key && S.opened.half === D.half && E.MOODS[S.opened.mood]);\n"
    "    D.card = D.open ? E.drawCard(cardInput(S.opened), n) : null; if (D.card && PX) PX.load(pickIds(D.card));",
    "    if (S.opened && S.opened.near && S.opened.key !== c.key) { delete S.opened.near; save(); } /* the places kept with a card go with its day (nearby.js) */\n"
    "    D.open = !!(D.person && S.opened && S.opened.key === c.key && S.opened.half === D.half && E.MOODS[S.opened.mood]);\n"
    "    D.card = D.open ? E.drawCard(cardInput(S.opened), n) : null; if (D.card && S.opened.near && NB) NB.overlay(D.card, S.opened.near, E, HAVE); if (D.card && PX) PX.load(pickIds(D.card));",
    'compute')
# 4. which cards are owed a shop; the reason under a near place is the place's own, and its name is said once
put("      D.alc = !!(D.card.picks.drink && D.card.picks.drink.has.indexOf('alcohol') >= 0);\n",
    "      D.alc = !!(D.card.picks.drink && D.card.picks.drink.has.indexOf('alcohol') >= 0);\n"
    "      D.lack = NB ? NB.lacking(D.card, null) : null; /* the cards that want a shop and have none (nearby.js) */\n",
    'what is lacking')
put("        if (at >= 0) D.picks[at] = { item: r.item, ramp: TAG_RAMP[tag] || 'gold', fx: TAG_FX[tag] === undefined ? 2 : TAG_FX[tag] };\n",
    "        if (at >= 0) D.picks[at] = { item: r.item, ramp: TAG_RAMP[tag] || 'gold', fx: TAG_FX[tag] === undefined ? 2 : TAG_FX[tag] };\n"
    "        if (r.item.near) { D.rows[r.key].rz = r.item.near.why.zh; D.rows[r.key].re = r.item.near.why.en; D.rows[r.key].name = NB.titles(r.item.near, Z(), N()); } /* a real place says why it was chosen; name: its two lines, the name on its sign always among them (nearby.js) */\n",
    'the rows')
# 5. the caption: OpenStreetMap credited under a card that shows a real place (its licence asks for it), or why there is none
put("    var why = V.why[r.key] && (r.rz || r.re), foot = i === 3 && D.alc;\n",
    "    var why = V.why[r.key] && (r.rz || r.re), foot = i === 3 && D.alc, nl = forExport ? null : nearLine(r.key);\n",
    'the caption, its line')
put("    return { kick: both(r.lz, r.le), hz: Z() ? r.tz : '', he: N() ? r.te : '', bz: Z() ? (why ? r.rz : r.nz) : '',",
    "    return { kick: both(r.lz, r.le), hz: r.name ? r.name[0] : Z() ? r.tz : '', he: r.name ? r.name[1] : N() ? r.te : '', bz: Z() ? (why ? r.rz : r.nz) : '',",
    'the name under the card')
put("      hint: foot ? ['21+', Z() ? '理性饮酒' : '', N() ? 'ENJOY RESPONSIBLY' : ''].filter(Boolean).join(' · ') : !S.hintPic && (r.rz || r.re) ? both('点图看理由', 'TAP THE PICTURE') : '' };",
    "      hint: nearCredit(r, foot ? ['21+', Z() ? '理性饮酒' : '', N() ? 'ENJOY RESPONSIBLY' : ''].filter(Boolean).join(' · ') : !forExport && !nl && !S.hintPic && (r.rz || r.re) ? both('点图看理由', 'TAP THE PICTURE') : ''), near: nl && nl.lines, nearLive: !!nl && nl.live };",
    'the caption')
# 6. while the places are waited for, the small line under the button of the second question says so
put("st.highE = N() ? 'full' : ''; st.hint = both('拖动那颗星', 'DRAG THE STAR');\n",
    "st.highE = N() ? 'full' : ''; st.hint = both('拖动那颗星', 'DRAG THE STAR');\n"
    "      if (NEAR.wait && clock - NEAR.wait.t > 0.35) { st.hint = both('在找你附近的店…', 'LOOKING AROUND YOU…'); st.touched = false; } /* (nearby.js) */\n",
    'the second question')
# 7. the dialog is asked for once the first frames are drawn
put("    var t = ts / 1000, dt = Math.min(Math.max(t - last, 0), 0.05), i; last = t; clock = t;\n",
    "    var t = ts / 1000, dt = Math.min(Math.max(t - last, 0), 0.05), i; last = t; clock = t;\n"
    "    if (!NEAR.asked && ticks > 2) nearStart(); /* the phone's own location dialog, once the first frames are drawn (nearby.js) */\n",
    'the frame')
# 8. the places are waited for and chosen when the cards are made, and kept with them
put("  function openToday(mood, energy) { // gives back a promise kept once the cards are cut (the page itself does not wait on it; the tools that take frames do)\n",
    "  function openToday(mood, energy, near) { // gives back a promise kept once the cards are cut (the page itself does not wait on it; the tools that take frames do); near: the places found for these cards, not given until they have been looked for (nearby.js)\n",
    'openToday')
put("    var ids = PX && D.b ? PX.waiting(pickIds(E.drawCard(cardInput(op), now()))) : [];",
    "    var c0 = D.b ? E.drawCard(cardInput(op), now()) : null;\n"
    "    if (near === undefined && NEAR.find && c0) return nearDeal(c0, request).then(function (got) { return got === false ? undefined : openToday(mood, energy, got); });\n"
    "    if (near && near.near && c0) { op.near = near.near; NB.overlay(c0, op.near, E, HAVE); } NEAR.miss = near ? near.miss : null; /* real places near the person, chosen now and kept with the card (nearby.js) */\n"
    "    var ids = PX && c0 ? PX.waiting(pickIds(c0)) : [];",
    'the pictures to wait for')
put("    S.opened = op; save(); compute(); ownNow(D.card); V.bead.pending = mood;\n",
    "    S.opened = op; save(); compute(); ownNow(D.card); V.bead.pending = mood; if (!NEAR.miss) nearFill(); /* turned while the places were still on their way (nearby.js) */\n",
    'the cards opened')
# 9. a tap: on the small line, to try again; while the places are waited for, to wait no longer
put("  function hitAt(p) { var during = readingSky();", "  function hitAt(p) { if (nearHit(p)) return { zone: 'near' }; var during = readingSky();", 'the point under a finger')
put("    if (m) {\n      if (m.go) return;\n", "    if (z.zone === 'near') { nearAgain(); return; }\n    if (m) {\n      if (m.go) { if (NEAR.wait) NEAR.wait.end(null); return; } /* a tap waits no longer (nearby.js) */\n", 'the tap')
# 10. a screen reader hears the small line too; a saved picture keeps the credit
put("s.push([both(r.lz, r.le), Z() ? r.tz : '', N() ? r.te : ''].filter(Boolean).join(' ') + '. ' + [Z() ? r.nz : '', N() ? r.ne : ''].filter(Boolean).join(' ')); });",
    "s.push([both(r.lz, r.le)].concat(r.name || [Z() ? r.tz : '', N() ? r.te : '']).filter(Boolean).join(' ') + '. ' + [Z() ? r.nz : '', N() ? r.ne : ''].concat((nearLine(k) || { lines: [] }).lines).filter(Boolean).join(' ')); });", 'the label')
put("if (st.cap.hint && !/21\\+/.test(st.cap.hint)) st.cap.hint = '';", "if (st.cap.hint && !/21\\+|OpenStreetMap/.test(st.cap.hint)) st.cap.hint = '';", 'the saved picture')
# 11. the asking, the fetching and the choosing
put("  function toEnergy(mood) {", r'''  /* ---------- real places near the person (nearby.js) ----------
     Once the page has drawn its first frames, the phone's own dialog asks whether the page may use the location (no gesture is needed), and a position, when it
     comes, is used at once to fetch what is around it, in the background. NEAR.find is that search (TSNearby.search): it lives as long as the page, holds the
     position in memory only, and says how it stands. When the cards are made they wait for it up to NEAR_WAIT, or until a tap, and choose; what is kept is the place
     chosen for a turned card, with that card, for its day. A card that was turned without one is filled in when the places come (nearFill): what was picked stays.
     Nothing fails without a word: a card that wants a shop and has none says which it was, no position, no answer, or nothing that fits (nearLine), and a tap on
     that line tries again (nearAgain). */
  var NB = window.TSNearby && window.TSNearby.search ? window.TSNearby : null, NEAR = { asked: false, find: null, wait: null, filling: false, miss: null, tries: 0 }, NEAR_WAIT = 7000;
  var NEAR_WORDS = '在找你附近的店没拿到位置轻点再试一次定不出这个浏览器给不了地图服务没回应上公里内有合适找快见底今天宜在家挑去处程序加载刷新等天黑着先不推荐户外地方';
  if (NB) { T.how[0] += ' The places near you: ' + NB.CREDIT_FULL + '. Your location is used on this page only and is not kept; the map’s servers see which squares of the map were fetched (about two kilometres a side) and which shops’ opening hours were asked for.'; T.how[1] += '附近的店来自地图数据：' + NB.CREDIT_FULL + '。你的位置只在这一页里用，不保存；地图服务器看得到取了哪几格地图（每格约两公里见方），和问了哪些店的营业时间。'; }
  function nearCtx(only) { var c = { at: now(), engine: E, have: HAVE, deal: NEAR.tries }; if (only) c.only = only; return c; } // deal: one question about the opening hours is asked for each, however often it is looked through
  function nearInput(card) { return { card: card, restrictions: S.R, natal: D.planets }; }
  function nearStart() {
    NEAR.asked = true; try { document.fonts.load('700 12px "Noto Serif SC"', NEAR_WORDS); } catch (err) { /* the words come in the phone's own face */ }
    if (!NB) return; // the module did not come with the page: the cards say so (nearLine)
    NEAR.find = NB.search({ now: now, tell: function () { resized = true; }, late: nearFill });
    NEAR.find.start().then(nearFill);
  }
  function nearDeal(card, request) { // -> what was found for the cards about to be turned (null: nothing in hand yet), or false where the person has gone back
    NEAR.tries++; var m = V.mood, go = m && m.go, end, ended = new Promise(function (r) { end = r; }), timer = setTimeout(end, NEAR_WAIT, null), input = nearInput(card), ctx = nearCtx();
    NEAR.wait = { t: clock, end: end };
    return Promise.race([NEAR.find.find(input, ctx), ended]).then(function (got) {
      clearTimeout(timer); NEAR.wait = null; if (!got) ctx.off = true; // what is still on its way is not wanted for this any more
      if (request !== drawVersion || (go && (V.mood !== m || m.go !== go))) return false;
      return got || NEAR.find.now(input, ctx);
    });
  }
  function nearFill() { // a turned card with no shop of its own is given one of the same kind; what was picked stays
    var op = S.opened, want = D.open && D.card && NB ? NB.lacking(D.card, op.near) : null; if (!want || !NEAR.find || NEAR.filling || NEAR.wait) return;
    NEAR.filling = true; resized = true; var ctx = nearCtx(want);
    NEAR.find.find(nearInput(D.card), ctx).then(function (got) {
      NEAR.filling = false; resized = true; if (S.opened !== op) return;
      NEAR.miss = got.miss; if (!got.near) { sync(); return; }
      op.near = op.near || { v: 1 }; SLOTS.forEach(function (k) { if (got.near[k]) op.near[k] = got.near[k]; }); save(); compute(); sync();
    });
  }
  function nearAgain() { // the small line was tapped: ask for the position again, fetch what did not come, and look once more
    var f = NEAR.find; if (!NB) { location.reload(); return; } if (!f || NEAR.filling || NEAR.wait) return;
    if (f.why === 'silent') toast(ui() ? '要是没有弹出定位的询问，请用 Safari 或 Chrome 打开这一页。' : 'If nothing asks for your location, open this page in Safari or Chrome.', 6200); // a browser inside another app, most likely
    NEAR.tries++; NEAR.miss = null; NEAR.filling = true; resized = true; buzz(6);
    f.start(true).then(function () {
      NEAR.filling = false; if (f.state === 'no-position' && f.why === 'denied') toast(ui() ? '这一页的定位是关着的。在浏览器或手机设置里允许它用位置，再点一次。' : 'Location is off for this page. Allow it in your browser or phone settings, then tap again.', 6200);
      nearFill(); resized = true; sync();
    });
  }
  function nearLine(k) { // -> { lines: in the languages that are on, live: still looking, tap: can be tried again }, or null where no shop is owed
    var f = NEAR.find, none, z, e, live = false, again = true;
    if (!NB) return D.open && D.rows[k] && D.rows[k].item.kind !== 'stay' ? { lines: [Z() ? '找店的程序没加载到 · 轻点刷新' : '', N() ? 'SHOPS DID NOT LOAD · TAP TO RELOAD' : ''].filter(Boolean), live: false, tap: true } : null;
    if (!f || !D.open || !D.lack || !D.lack[k]) return null;
    if (NB.radiusFor(S.opened.energy) <= 0) { z = '快见底：今天宜在家，不挑店'; e = 'RUNNING LOW: STAY IN, NO SHOP TODAY'; again = false; }
    else if (NEAR.filling || f.state === 'asking' || f.state === 'looking' || f.state === 'idle') { z = '在找你附近的店…'; e = 'LOOKING AROUND YOU…'; live = true; again = false; }
    else if (f.state === 'no-position') { if (f.why === 'none') { z = '这个浏览器给不了位置'; e = 'THIS BROWSER GIVES NO LOCATION'; again = false; } else { z = f.why === 'denied' ? '没拿到你的位置' : f.why === 'silent' ? '没等到你的位置' : '没定出你的位置'; e = f.why === 'denied' ? 'NO LOCATION GIVEN' : f.why === 'silent' ? 'STILL NO LOCATION' : 'COULD NOT PLACE YOU'; } }
    else if (f.state === 'no-answer' || (NEAR.miss && NEAR.miss[k] === 'answer')) { z = '地图服务没回应'; e = 'THE MAP DID NOT ANSWER'; }
    else { none = NB.noneWords(NEAR.miss && NEAR.miss[k], k, NB.radiusFor(S.opened.energy)); z = none[0]; e = none[1].toUpperCase(); if (none[2]) again = false; }
    return { lines: [Z() ? z + (again ? ' · 轻点再试' : '') : '', N() ? e + (again ? ' · TAP TO RETRY' : '') : ''].filter(Boolean), live: live, tap: again };
  }
  function nearHit(p) { var nl; return !!(L && L.near && !V.mood && !V.flash && !V.duty && V.peekTo !== 1 && here() > 0 && Math.abs(p.y - L.near.y) < L.near.h && (nl = nearLine(SLOTS[here() - 1])) && nl.tap); }
  function nearCredit(r, h) { return r && r.item && r.item.near ? [h, NB.CREDIT].filter(Boolean).join(' · ') : h; } /* its licence asks for the credit where its data is shown */
  function toEnergy(mood) {''',
    'toEnergy')

# 12. for the tools that take frames
put("confirmMood: confirmMood, pics: PX, have: HAVE };", "confirmMood: confirmMood, pics: PX, have: HAVE, near: function () { return NEAR; } };", 'the hooks for tools')

DST.write_text(s, encoding='utf-8')
print('hooks laid:', DST)
