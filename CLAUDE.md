# Today's Sign: notes for whoever works on this next

A daily card. The first card is a person's astrological chart; a long press burns its gold leaf away to show their four
pillars (BaZi) embroidered on silk; three more cards, turned over once a mood is given, say where to go, what to eat
and what to drink. It is meant to become a phone app, so the rules are kept apart from the drawing.

**Read `MEMORY.md` next** (it is in Chinese): what has been decided, what was tried and refused, what is in hand and
what comes next. Three rules there come before everything else: the live site (`main`, `gh-pages`) is not touched
without her word and work happens on the `dev` branch; the repository is public, so no personal data and no keys in
it; anything that costs money is quoted to her first.

## Commands

```
python3 build.py                 # assemble src/ into docs/index.html
node test/engine.test.js         # must end "N passed, 0 failed"
python3 test/smoke.py open mood-calm bazi                               # the page opened and played; must end "console: clean"
python3 test/frames.py reveal kinds ceremony peel stitch arc lean opening   # exact frames of the motion, clock stopped
```

Look at frames after any change to motion: a frame that is wrong for a twentieth of a second does not show in a
screenshot taken by hand. The scripts that draw exact frames of the bead, the door and the guardians are in
`lab8/bead/` (usage at the head of each; they need Playwright and Chrome, whose path is written into them).

`docs/` is the site. GitHub Pages serves https://gaiagao-dev.github.io/todays-sign/ from the `gh-pages` branch. That
branch holds two things: at its root, the public page (the contents of `docs/` as of the last release), and in `demo/`
a copy of the current work for her friends to look at (https://gaiagao-dev.github.io/todays-sign/demo/). Neither is
changed without her word; until then everything is committed on `dev`.

- The demo is made by `python3 build.py demo <folder>` (its own key for what it keeps, not indexed, no guardian films)
  and put on `gh-pages` by hand: `git worktree add --detach ../ts-pages origin/gh-pages`, replace `demo/` there with
  the folder just built, commit, `git push origin HEAD:gh-pages`. She says "update the demo"; the address stays.
- A release of the public page: rebuild, commit `docs/index.html` on `main`, push; then in the same kind of worktree
  copy the contents of `docs/` over the root of `gh-pages` (leave `demo/` alone), commit, push. The old way
  (`git subtree push --prefix docs origin gh-pages`) no longer works, because `gh-pages` now has commits of its own.
- After either, fetch the two addresses and compare what is served with what was built.

## Shape of the code

Plain scripts, concatenated in this order (see `build.py`):
`engine, artdata, hanzi, paint, food, places, card, looks, dusk, bazi, glass, guardian, clips, puppetdata, puppet, scene, page`. Each
attaches one object to `window` (`TSEngine`, `TSArtData`, `TSHanzi`, `TSPaint`, `TSFood`, `TSCard`, `TSBazi`, `TSGlass`,
`TSGuardian`, `TSClips`, `TSPuppet`, `TSScene`). No modules, no build step
beyond concatenation, no dependencies at run time except web fonts.

- **engine.js** has no drawing in it and runs under Node. A port to another platform starts here: `context(date)`,
  `person(y, m, d)`, `planets(jd)`, `pillarsAt(jd, y, m, d, hour)`, `luck(pillars, sex, jd, y)`, `aspectOfDay(jd)`,
  `aspectWords(aspect)`, `drawCard(input, now)`, `words(card, lang)`. Every result is a pure function of its arguments.
- **Everything drawn is in the painting's own measure**: 880 by 1320, `U` = one hundredth of the width. Faces are baked
  to canvases at that size and cached; the scene scales them to the screen.
- **scene.js is stateless**: `render(ctx, w, h, state)` draws one frame from the state `page.js` gives it. Animations
  are functions of time (`state.t` against a start time), so any frame can be drawn again, and stills for saving are
  the same code with the clock stopped. For tests, `window.__TS_HOLD = true` stops the page drawing by itself and
  `__TS2.drawAt(t, overrides)` draws the frame for a given time.
- **page.js** holds what is kept (`S`, in `localStorage` under `todays-sign-v5`) and what is only on screen (`V`).

## Rules that are easy to break

- A card is fixed once it is turned: the same person, day, half-day and mood must always give the same picks.
  Tomorrow's card is never computed ahead of time for display.
- The card day runs 04:00 to 03:59 local time.
- Alcohol is suggested only in the evening or late at night, never to anyone under 21, never to someone who has
  said they do not drink, and never when the mood given is low (`alcoholRule` in the engine; the tests check all four).
- The look comes from the painting. New ornament is drawn in gold wire as fine as the painting's own; do not add flat
  UI chrome over the cards. Words stay small: the picture is the point.
- Both languages are always supported (Chinese, English, or both at once). New text needs both.
- Motion speaks one way. Nothing is put together in front of the eye: there is a short gathering (a card turns
  edge-on, a finger rests, the room darkens), a peak of light one or two frames long, and when it clears the thing is
  already there, a little too large and too bright, and settles over a long half second. What stands off a card lands
  after it, a piece at a time. Light is added (`lighter`), never painted over. What is thrown off is gone within a
  second or so. New motion is written the same way, as a function of time, and not as a sequence of parts arriving.
- Motion must make sense with `prefers-reduced-motion` (no turning by light, no burning leaf, no ceremony, no lean:
  states switch at once), and anything that makes the reader wait can be skipped with a tap (the ceremony, the needle).
- Heavy work is never done in the middle of a movement. A mood's cards are made in the pause after the button is
  pressed (`openToday` in `page.js`), the cloth while the page is coming up; the clock of an animation starts after.
- No personal data in the repository: tests use made-up birthdays.

## Where things are

- Mood changes the card through `TSPaint.plate(ground, mood)`; the compositions are in `looks.js` (`pearl`, `torn`,
  `fete`, `dusk`, `blaze`; a good day wears the painting itself), and which mood wears which is the `MOOD` table in
  `paint.js`: each of the six moods has its own. A new composition is a function from the tinted painting to a
  finished 880 by 1320 plate, made of the painting's own materials: its ground (`ground()`), its wheel (`wheel()`),
  its pearl and gold mosaic (`pearlTile()`, `goldTile()`), its Sun (`sunSet()`), leaf beaten out here (`leafSheet()`),
  and gold wire and beads from `card.js`. Keep the middle of the foot of the card quiet: the pendants and the title
  sit there.
- In `scene.js`: a card coming up is `revealOf()`, `flare()`, `flourish()` and `card()`; everything on a card is
  `inside()`. It comes one of six ways (door, lid, iris, gild, burn, rays: the list is at the head of that section,
  `kindOf()` reads which). The page deals the ways out anew at every deal (`dealKinds()` in `page.js`), no two cards
  of a deal alike, so the same thing is not seen four times running. A seventh way is a new number there, a branch
  in `flare()`/`flourish()`, and for one that shows both sides at once, in `both()`. The lean toward the hand is in `card()`: a canvas cannot tilt a picture in depth, so the card is drawn
  flat on a sheet and laid down in small squares, each as the lean would show it there. The row is an arc (`slot()`).
  The leaf burning away is `dissolveField()`, `dissolveAt()` and `bazi()`, and what it sheds is `leafFall()`. The
  mood given is `ceremony()`.
- The characters on the cloth are stitched stroke by stroke in the order of writing: `hanChar()` in `bazi.js` reads
  the strokes from `hanzi.js`, and the needle's path is recorded while the cloth is drawn. A character the cloth has
  not used before needs its strokes added there (from hanzi-writer-data; without them it falls back to a serif face).
- The chart's planets are placed by `place()` in `card.js` (three tiers, so crowded planets step inward).
- Two things hang under the wheel of a picture card (`PEND` in `card.js`): the element of the day, and the sky of
  the day. The sky is `aspectOfDay(context().jd)` in the engine: the closest of the five angles between two planets
  at the noon of the card day, an angle of the Moon's or one between two slow planets giving way to anything else
  nearly as close. Its pendant is `yoke()`: two planet medallions on a beam, the sign of the angle between them. It
  is shown and explained; it does not change what is picked.
- A new dish, drink or place needs an entry in the engine's lists and a drawing with the same id in `food.js` or
  `places.js`.
- The card of a tired day (`dusk`) is drawn with a finer hand and has a file to itself, `dusk.js`: every form closed
  by a gold wire and filled a little below it, shade hatched with lines that follow the form, texture set piece by
  piece, light from the right. It takes what it shares with the other compositions from `P.mat` (`ground`, `wheel`,
  `pearlTile`, `goldTile`, exported by `looks.js`) and keeps its own run of random numbers, so its picture does not
  move when another composition is touched. Its poppies stand at the foot of the card, so `picture()` in `card.js`
  draws no sprays beside the pendants in this mood, and the main flower is kept clear of the first of the chart's
  four charms. A mood drawn again in this hand gets a file of its own in the same way; the clouds there are liked as
  they are.
- The pen that draws food is the `Kit` in `food.js`. `K.d()` lays a piece's shadow on what is under it (`K.shade`,
  never outside the drawing), fills it, sets it in relief (`K.relief`: light from the upper left; `-1` for a hollow,
  `0` for flat) and draws round it. What comes in a bowl or a pot is seen from the side (the `TILT` table; `K.tilt`,
  `K.up()` for what stands upright, `bowlBody()`, `wall()`); what lies on a plate is seen from above: tilted, it
  turns into a picture stuck on the plate. Ornament on rims, cups and bowls is chosen by `K.deco`, a run of numbers
  of its own, so that what is strewn on a dish stays where it was. Steam goes on a second sheet (`cv.over`) which
  the card lays on after the gold wire is run round the rest.

- The guardians. The ten bodies of a person's chart are ten guardians, each keeping the house it was born in; one is
  on duty each day (`guardianOfDay()` in the engine: the body the noon Moon is in the closest angle to). A firefly
  bead rides the ring of the first card; held and turned to a house, a door opens in the middle of the wheel and the
  one on duty comes out and speaks of that house from today's transits (`beadTalk()`, `transitsOf()`, the lines in
  `GUARD_VOICE`). In `scene.js` that is `niche()`, `soloLive()` and `pairLive()` (two, for the card for two:
  `pairOfDay()`), the thing each house keeps is `propLive()` (cut from `docs/fx/props.webp` by `FXC.props`). Their
  pictures are loaded by `guardian.js`, which also lays the card's own gold leaf into them (`gild()`). How they are
  to MOVE has been changed several times (`MEMORY.md`, sections 5 and 6). As it stands: a guardian who has a paper
  theatre is shown in it in the middle of the wheel (`staged()` and the first branch of `niche()` in the scene). The
  theatre (`puppet.js`) is the owner's own layered drawing of that guardian: stiff pieces, each a picture with a pin and
  a parent, turned about their pins twelve times a second, nothing bent or stretched; every frame a function of time.
  Her pack lies in `art/guardians2/<who>/` (layers, `pivots.json`); `lab8/puppet/pack_layers.py <who>` cuts the pieces
  onto one sheet (`docs/guardian2/<who>/atlas.webp`, ground `bg.webp`) and writes `src/puppetdata.js`; it also mends
  what her pack left rough under other pieces (`MEND`), without touching her files. `MOVES[who].pose(t, q)` says how
  far each piece turns; `ACT[house]` says what she does at each of the twelve houses (how the open hand rises and
  comes in, where she looks, how she leans, how the thing moves) and `qOf()` colours it by how the house stands today.
  What a house holds stands over her fingers in place of her own mask; the eleven things are drawn as shapes (`THING`)
  and cut out of her own stuffs (`MOVES[who].stuff`: patches of her gold, ivory, teal and red), with a gold wire round
  them (`thingOf()`). Her ground takes the colour of the person's card (`groundOf()`), her clothes a colour beside it
  (`DRESS`, by day master; `MOVES[who].cloth` says which pieces are clothes), and the mood works on her clothes as on the
  card (`TSPaint.MOOD`); the sheet is coloured ahead of time, piece by piece (`sheetFor()`, `prepare()`). How far her pieces bear turning
  was tried with `lab8/puppet/pose.py` (arms 14 degrees, head 9); `lab8/puppet/film.py` films her in the real card.
  Venus and the Sun have packs (the Sun's: `MOVES.sun`; he was painted for a card of fire, so his entry names which of his
  hues is the ground's and which pieces keep their colour; what he holds floats straight above his palm, `heldUp`); `WHO=sun`
  and `GUARD=sun` point pose.py and film.py at him, and in the sample the two take the duty turn and turn about
  (`TRY_GUARDS` in page.js, temporary). Flat sketches of the other eight, for the owner to paint and layer from, are made by
  `lab8/sketches/render.py`. They are not all women and not all people, and no two stand alike (a lion-headed Sun, a knight,
  horse, goat and ox heads, an ibis, a mermaid, a child, the Moon in her crescent: the owner asked for exactly that), so each
  will need a `pose` of its own. What the owner refused: films of the guardian (`clips.js`), one whole picture warped softly
  ("an AI video, not made by hand"), and a figure drawn flat in code ("too plain"). The old painted figure moved as
  one soft sheet (`liveFigure()`) is what the other eight still use.
- A touch on the bead turns the chart to today's sky (`transitRing()`, `trSpots()` in the scene; `V.bead.sky`,
  `D.transit` in the page): the eight planets of the card day land on the rim beside the Sun and the Moon, each with
  a peak of light, those in the house being read brighter, the one that decides how the house stands ringed with the
  sign of its angle. They stay while the bead is held or the one on duty is out, and five seconds more. The person's
  own planets are under the stage meanwhile.
- Coming in, the page shows three things, none of them the person's: today's Moon, the solar term the day is in, and
  whatever is special in the sky (`todayOpens()` in the engine: `moonOfDay()`, `termOfDay()`, `skyNotes()`; in the
  scene `duty()`, `moonFace()`, `termRoundel()`, `noteSign()`; in the page `D.opens`, `dutyState()`). They land one
  after another, each after a peak of light of its own; no guardian is shown there. The sky's notes are two at most,
  and on most days there is none: an eclipse (the `ECLIPSES` table ends with 2032: add rows from NASA's tables before
  then), a meteor shower at its height, Mercury, Venus or Mars turning, a new or full Moon, Mercury still retrograde.
  Whatever is to be seen is said as something that may be seen. Real weather has one place kept for it and nothing in
  it yet (`weatherNotes()`, marked `[weather]`): the engine never touches the network. A term's own picture is
  `docs/terms/<id>.webp` (or `.png`; the ids are `TERMS` in the engine, `lichun`, `yushui` … `dahan`): `build.py`
  lists the ones that are there, the page asks only for those, and a term whose picture has not come is a roundel of
  beads and enamel with its two characters. The lucky colour, direction and number (`todayLuck()`) stay in the engine
  for a card of their own and are no longer shown here. `lab8/bead/opening.py` takes every frame of the opening, a
  film and stills of days of each kind; `test/frames.py opening` a short sheet.
- New functions in the engine are kept under marks of their own (`[stream:…]`, `[exports:…]`, `[tests:…]`): `STREAMS.md`.

## Known limits

Clock time, not true solar time. No rising sign or houses by place of birth. Planets from mean orbital elements
(about a quarter of a degree at worst, 1900 to 2050). The mood compositions are assembled in code, not painted.
Canvas 2D only:
the lean and the burning leaf are done by hand, not on the graphics card. The card leans with the phone's own
movement only where the browser gives that without asking (not on iOS, where it leans under a finger). Not yet
tried on a wide range of phones.

## Other people's work in here

The stroke outlines and stroke order in `src/hanzi.js` are from hanzi-writer-data (the Make Me a Hanzi project),
derived from Arphic Technology's fonts under the Arphic Public License: `LICENSES/ARPHICPL.TXT`. Keep that file and
the note at the head of `hanzi.js` with the data.

The table of eclipses in `src/engine.js` (`ECLIPSES`) is taken from NASA's eclipse pages, which ask for this line with
the data: "Eclipse Predictions by Fred Espenak, NASA's GSFC". Keep it at the table. The longitudes at which the meteor
showers are at their height (`SHOWERS`) are the International Meteor Organization's working list.
