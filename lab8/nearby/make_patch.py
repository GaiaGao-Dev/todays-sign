#!/usr/bin/env python3
"""make_patch.py <index.html in> <index.html out>: lays the hooks for real places nearby (src/nearby.js) into the demo page.

Each change is made at a line of the page found by its exact text; if the page has moved on and a line is no longer there, it stops and
says which. lab8/nearby/page.patch is what this does to demo/index.html on gh-pages (the commit is named in README.md). Besides the patch,
the page needs src/nearby.js copied beside it as nearby.js.

What the hooks do (the owner, 12-22: "直接跳出是否 open location sharing"):
 - load nearby.js before the engine;
 - once the page has drawn its first frames, ask the phone's own location dialog once, with no gesture (TSNearby.ask: nothing is asked
   where the browser says it is refused; where it is allowed the position comes with no dialog; coarse, 8 s, a fix up to 10 minutes old).
   The first visit gets the same: nothing on the page waits on the dialog;
 - as soon as a position comes, fetch the places in the background, once, with the largest radius (3 km of everything, and notable places
   worth a trip out to 10 km); position and places stay in memory only, never in localStorage or sessionStorage;
 - when the cards are made (openToday), choose from what is in hand within the energy's radius, and keep the chosen places with the card
   (S.opened.near), so a card once turned stays what it was; if the places are still on their way, wait for them two seconds at most;
 - draw them through the card's own words and her pictures (TSNearby.overlay); the reason on the tap that already shows a reason; the
   name said once when both languages are on; OpenStreetMap credited in the small line under a card that shows a real place;
 - what is kept goes with the card day; anything that fails (refused, no fix, no answer, nothing near that fits) leaves the card's own
   picks, as today, without a word."""
import pathlib, sys

SRC, DST = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
s = SRC.read_text(encoding='utf-8')


def put(old, new, what):
    global s
    n = s.count(old)
    if n != 1: sys.exit('make_patch: the line for %s is found %d times, not once: the page has moved on' % (what, n))
    s = s.replace(old, new)


# 1. the module, before the engine
put("<script>\n/* Today's Sign — deterministic card engine.",
    "<script src=\"nearby.js\"></script>\n<script>\n/* Today's Sign — deterministic card engine.",
    'the engine')
# 2. what is kept goes with its day; a turned card wears its places
put("    D.open = !!(D.person && S.opened && S.opened.key === c.key && S.opened.half === D.half && E.MOODS[S.opened.mood]);\n"
    "    D.card = D.open ? E.drawCard(cardInput(S.opened), n) : null; if (D.card && PX) PX.load(pickIds(D.card));",
    "    if (S.opened && S.opened.near && S.opened.key !== c.key) { delete S.opened.near; save(); } /* the places kept with a card go with its day (nearby.js) */\n"
    "    D.open = !!(D.person && S.opened && S.opened.key === c.key && S.opened.half === D.half && E.MOODS[S.opened.mood]);\n"
    "    D.card = D.open ? E.drawCard(cardInput(S.opened), n) : null; if (D.card && S.opened.near && NB) NB.overlay(D.card, S.opened.near, E, HAVE); if (D.card && PX) PX.load(pickIds(D.card));",
    'compute')
# 3. the reason under a near place is the place's own, and its name is said once
put("        if (at >= 0) D.picks[at] = { item: r.item, ramp: TAG_RAMP[tag] || 'gold', fx: TAG_FX[tag] === undefined ? 2 : TAG_FX[tag] };\n",
    "        if (at >= 0) D.picks[at] = { item: r.item, ramp: TAG_RAMP[tag] || 'gold', fx: TAG_FX[tag] === undefined ? 2 : TAG_FX[tag] };\n"
    "        if (r.item.near) { D.rows[r.key].rz = r.item.near.why.zh; D.rows[r.key].re = r.item.near.why.en; if (Z() && N() && D.rows[r.key].te === D.rows[r.key].tz) D.rows[r.key].te = ''; } /* a real place says why it was chosen, and its name is said once (nearby.js) */\n",
    'the rows')
# 4. OpenStreetMap credited under a card that shows a real place (its licence asks for it)
put("      hint: foot ? ['21+', Z() ? '理性饮酒' : '', N() ? 'ENJOY RESPONSIBLY' : ''].filter(Boolean).join(' · ') : !S.hintPic && (r.rz || r.re) ? both('点图看理由', 'TAP THE PICTURE') : '' };",
    "      hint: nearCredit(r, foot ? ['21+', Z() ? '理性饮酒' : '', N() ? 'ENJOY RESPONSIBLY' : ''].filter(Boolean).join(' · ') : !S.hintPic && (r.rz || r.re) ? both('点图看理由', 'TAP THE PICTURE') : '') };",
    'the caption')
# 5. the dialog is asked for once the first frames are drawn
put("    var t = ts / 1000, dt = Math.min(Math.max(t - last, 0), 0.05), i; last = t; clock = t;\n",
    "    var t = ts / 1000, dt = Math.min(Math.max(t - last, 0), 0.05), i; last = t; clock = t;\n"
    "    if (!NEAR.asked && ticks > 2) nearStart(); /* the phone's own location dialog, once the first frames are drawn (nearby.js) */\n",
    'the frame')
# 6. the places are chosen when the cards are made, and kept with them
put("  function openToday(mood, energy) { // gives back a promise kept once the cards are cut (the page itself does not wait on it; the tools that take frames do)\n",
    "  function openToday(mood, energy, waited) { // gives back a promise kept once the cards are cut (the page itself does not wait on it; the tools that take frames do)\n"
    "    if (!waited && NEAR.state === 'looking' && NEAR.wait) return nearWait().then(function () { return openToday(mood, energy, true); }); /* places nearby on their way: waited for, a moment at most (nearby.js) */\n",
    'openToday')
put("    var ids = PX && D.b ? PX.waiting(pickIds(E.drawCard(cardInput(op), now()))) : [];",
    "    var c0 = D.b ? E.drawCard(cardInput(op), now()) : null, nr = nearPick(c0); if (nr) { op.near = nr; NB.overlay(c0, nr, E, HAVE); } /* real places near the person, chosen now and kept with the card (nearby.js) */\n"
    "    var ids = PX && c0 ? PX.waiting(pickIds(c0)) : [];",
    'the pictures to wait for')
# 7. the asking, the fetching and the choosing
put("  function toEnergy(mood) {",
    "  /* ---------- real places near the person (nearby.js) ----------\n"
    "     Once the page has drawn its first frames, the phone's own dialog asks, once, whether the page may use the location (TSNearby.ask: not\n"
    "     where the browser says it is refused; no gesture is needed). A position, when it comes, is used at once to fetch the places in the\n"
    "     background (3 km of everything, notable places out to 10 km); it is not kept, and the provider is told it only rounded to about a\n"
    "     hundred metres. The places stay in this page's memory. When the cards are made they choose from what is in hand within the energy's\n"
    "     radius; what is kept is the place chosen for a turned card, with that card, for its day. Whatever fails, the card keeps its own picks and\n"
    "     nothing is said. */\n"
    "  var NB = window.TSNearby || null, NEAR = { asked: false, state: 'idle', places: null, wait: null }, NEAR_WAIT = 2000;\n"
    "  function nearStart() {\n"
    "    NEAR.asked = true; if (!NB || !NB.ask) return; NEAR.state = 'looking';\n"
    "    NEAR.wait = new Promise(function (done) {\n"
    "      NB.ask(null, function (err, fix) {\n"
    "        if (err) { NEAR.state = 'off'; done(); return; } /* refused, no fix, no answer: quietly, the cards keep their own picks */\n"
    "        NB.providers.overpass.search(fix.lat, fix.lon, NB.radiusFor(1), null, { day: E.context(now()).key }).then(function (list) { NEAR.places = list; NEAR.state = 'found'; done(); }, function () { NEAR.state = 'off'; done(); });\n"
    "      });\n"
    "    });\n"
    "  }\n"
    "  function nearWait() { return Promise.race([NEAR.wait, new Promise(function (r) { setTimeout(r, NEAR_WAIT); })]); }\n"
    "  function nearPick(card) { if (!NB || !NEAR.places || !card) return null; try { return NB.keep(NB.pick({ card: card, restrictions: S.R, natal: D.planets }, NEAR.places, { at: now(), engine: E, have: HAVE })); } catch (err) { return null; } }\n"
    "  function nearCredit(r, h) { return r && r.item && r.item.near ? [h, '© OpenStreetMap'].filter(Boolean).join(' · ') : h; } /* its licence asks for the credit where its data is shown */\n"
    "  function toEnergy(mood) {",
    'toEnergy')

DST.write_text(s, encoding='utf-8')
print('hooks laid:', DST)
