#!/usr/bin/env python3
"""make_patch.py <index.html in> <index.html out>: lays the hooks for real places nearby (src/nearby.js) into the demo page.

Each change is made at a line of the page found by its exact text; if the page has moved on and a line is no longer there, it stops and
says which. lab8/nearby/page.patch is what this does to demo/index.html on gh-pages at 26a6015 (git diff of the two). Besides the patch,
the page needs src/nearby.js copied beside it as nearby.js.

What the hooks do:
 - load nearby.js before the engine;
 - a line of small gold words at the foot of the mood question, only there and only while no card of this half-day is turned: it says
   why the location is wanted, in both languages; a tap on it is the only thing that asks for the location (enableHighAccuracy off, a
   ten-second timeout, a fix up to ten minutes old accepted). Then the places around are fetched once (rounded position) while the mood and
   the energy are being given;
 - when the cards are made (openToday), the places are chosen for that card and kept with it (S.opened.near), so a card once turned stays
   what it was; the page draws them through the card's own words and her pictures (TSNearby.overlay), with the reason on the tap that
   already shows a reason;
 - what is kept goes with the card day; the position itself is never kept;
 - anything that fails (no permission, no fix, no network, nothing near that fits) leaves the card's own picks, as today, without a word."""
import pathlib, sys

SRC, DST = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
s = SRC.read_text(encoding='utf-8')


def put(old, new, what):
    global s
    n = s.count(old)
    if n != 1: sys.exit('make_patch: the line for %s is found %d times, not once: the page has moved on' % (what, n))
    s = s.replace(old, new)


# 1. the style of the line: the same gold serif words as the page's other quiet links (.later), at the foot of the screen
put('.later:hover { color: var(--ivory); }\n',
    '.later:hover { color: var(--ivory); }\n'
    '#nearBtn { position: fixed; left: 50%; transform: translateX(-50%); bottom: max(2.2vh, calc(env(safe-area-inset-bottom) + 6px)); z-index: 2; width: min(88vw, 360px); min-height: 44px; padding: 4px 10px; border: 0; background: transparent; color: var(--gold); font: 12.5px/1.45 "Cormorant Garamond", "Noto Serif SC", "Songti SC", serif; letter-spacing: .02em; text-align: center; white-space: pre-line; cursor: pointer; touch-action: manipulation; opacity: .82; }\n'
    '#nearBtn[hidden] { display: none; } #nearBtn:disabled { cursor: default; opacity: .55; } #nearBtn:hover { color: var(--ivory); }\n',
    'the style')
# 2. the line itself
put('<button id="nowBtn" class="now" type="button" hidden></button>\n',
    '<button id="nowBtn" class="now" type="button" hidden></button>\n<button id="nearBtn" type="button" hidden></button>\n',
    'the button')
# 3. the module, before the engine
put("<script>\n/* Today's Sign — deterministic card engine.",
    "<script src=\"nearby.js\"></script>\n<script>\n/* Today's Sign — deterministic card engine.",
    'the engine')
# 4. what is kept goes with its day; a turned card wears its places
put("    D.open = !!(D.person && S.opened && S.opened.key === c.key && S.opened.half === D.half && E.MOODS[S.opened.mood]);\n"
    "    D.card = D.open ? E.drawCard(cardInput(S.opened), n) : null; if (D.card && PX) PX.load(pickIds(D.card));",
    "    if (S.opened && S.opened.near && S.opened.key !== c.key) { delete S.opened.near; save(); } /* the places kept with a card go with its day (nearby.js) */\n"
    "    D.open = !!(D.person && S.opened && S.opened.key === c.key && S.opened.half === D.half && E.MOODS[S.opened.mood]);\n"
    "    D.card = D.open ? E.drawCard(cardInput(S.opened), n) : null; if (D.card && S.opened.near && NB) NB.overlay(D.card, S.opened.near, E, HAVE); if (D.card && PX) PX.load(pickIds(D.card));",
    'compute')
# 5. the reason under a near place is the place's own
put("        if (at >= 0) D.picks[at] = { item: r.item, ramp: TAG_RAMP[tag] || 'gold', fx: TAG_FX[tag] === undefined ? 2 : TAG_FX[tag] };\n",
    "        if (at >= 0) D.picks[at] = { item: r.item, ramp: TAG_RAMP[tag] || 'gold', fx: TAG_FX[tag] === undefined ? 2 : TAG_FX[tag] };\n"
    "        if (r.item.near) { D.rows[r.key].rz = r.item.near.why.zh; D.rows[r.key].re = r.item.near.why.en; if (Z() && N() && D.rows[r.key].te === D.rows[r.key].tz) D.rows[r.key].te = ''; } /* a real place says why it was chosen, and its name is said once (nearby.js) */\n",
    'the rows')
# 6. the line is shown or hidden as the mood question comes and goes
put("    moonTick(t);\n    askTick(t);\n", "    moonTick(t);\n    askTick(t);\n    nearTick();\n", 'the frame')
put("    syncSky(); moonControls(); warm();\n  }\n", "    syncSky(); moonControls(); warm(); nearLine();\n  }\n", 'sync')
# 7. the places are chosen when the cards are made, and kept with them
put("  function openToday(mood, energy) { // gives back a promise kept once the cards are cut (the page itself does not wait on it; the tools that take frames do)\n",
    "  function openToday(mood, energy, waited) { // gives back a promise kept once the cards are cut (the page itself does not wait on it; the tools that take frames do)\n"
    "    if (!waited && NEAR.state === 'looking' && NEAR.wait) return nearWait().then(function () { return openToday(mood, energy, true); }); /* places nearby on their way: waited for, a moment at most (nearby.js) */\n",
    'openToday')
put("    var ids = PX && D.b ? PX.waiting(pickIds(E.drawCard(cardInput(op), now()))) : [];",
    "    var c0 = D.b ? E.drawCard(cardInput(op), now()) : null, nr = nearPick(c0); if (nr) { op.near = nr; NB.overlay(c0, nr, E, HAVE); } /* real places near the person, chosen now and kept with the card (nearby.js) */\n"
    "    var ids = PX && c0 ? PX.waiting(pickIds(c0)) : [];",
    'the pictures to wait for')
# 8. the asking, the fetching and the choosing
put("  function toEnergy(mood) {",
    "  /* ---------- real places near the person (nearby.js) ----------\n"
    "     The location is asked for only on a tap on the line at the foot of the mood question, which says why. The position stays in this\n"
    "     page's memory (NEAR.fix) and goes only to the place provider, rounded to about a hundred metres (TSNearby). What is kept is the place\n"
    "     chosen for a turned card, with that card, for its day. Whatever fails, the card keeps its own picks and nothing is said. */\n"
    "  var NB = window.TSNearby || null, NEAR = { state: 'idle', fix: null, places: null, wait: null }, NEAR_WAIT = 2000;\n"
    "  function nearOk() { return !!(NB && navigator.geolocation && window.isSecureContext !== false); }\n"
    "  function nearLine() { var b = $('nearBtn'); if (!b || !NEAR) return; var s = NEAR.state; b.disabled = s !== 'idle';\n"
    "    b.textContent = s === 'looking' ? both('正在看你附近有什么……', 'Looking at what is near you…') : s === 'found' ? both('这次推荐你附近真实的店 · 数据 © OpenStreetMap', 'This time: real places near you · data © OpenStreetMap contributors', '\\n')\n"
    "      : both('轻点用定位，换成附近真实的店（只用来找店，不保存）', 'Tap to use your location for real places near you (only to find them; never kept)', '\\n'); }\n"
    "  function nearTick() { var b = $('nearBtn'); if (!b || !NEAR) return; var show = nearOk() && NEAR.state !== 'off' && !!V.mood && V.mood.aTo === 1 && V.mood.step !== 'energy' && !V.oracle && !D.open; /* at the foot of the mood question only */ if (b.hidden === show) { b.hidden = !show; if (show) nearLine(); } }\n"
    "  function nearAsk() {\n"
    "    if (!nearOk() || NEAR.state !== 'idle') return; NEAR.state = 'looking'; nearLine();\n"
    "    var fail = function () { NEAR.state = 'off'; NEAR.fix = NEAR.places = null; nearTick(); }; /* quietly: the card keeps its own picks */\n"
    "    NEAR.wait = new Promise(function (done) {\n"
    "      navigator.geolocation.getCurrentPosition(function (pos) {\n"
    "        NEAR.fix = { lat: pos.coords.latitude, lon: pos.coords.longitude };\n"
    "        NB.providers.overpass.search(NEAR.fix.lat, NEAR.fix.lon, NB.radiusFor(1), null, { day: D.ctx.key }).then(function (list) { NEAR.places = list; NEAR.state = 'found'; nearLine(); done(); }, function () { fail(); done(); });\n"
    "      }, function () { fail(); done(); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });\n"
    "    });\n"
    "  }\n"
    "  $('nearBtn').addEventListener('click', nearAsk);\n"
    "  function nearWait() { return Promise.race([NEAR.wait, new Promise(function (r) { setTimeout(r, NEAR_WAIT); })]); }\n"
    "  function nearPick(card) { if (!NB || !NEAR.places || !NEAR.fix || !card) return null; try { return NB.keep(NB.pick({ card: card, restrictions: S.R, natal: D.planets }, NEAR.places, { at: now(), engine: E, have: HAVE })); } catch (err) { return null; } }\n"
    "  function toEnergy(mood) {",
    'toEnergy')

DST.write_text(s, encoding='utf-8')
print('hooks laid:', DST)
