# Today's Sign: notes for whoever works on this next

A daily card. The first card is a person's astrological chart; a long press burns its gold leaf away to show their four
pillars (BaZi) embroidered on silk; three more cards, turned over once a mood is given, say where to go, what to eat
and what to drink. It is meant to become a phone app, so the rules are kept apart from the drawing.

## Read first

- `DIRECTION.md` holds the product direction and the decisions made with Gaia (main track, 60/40 scoring, transit-based
  daily reading, entry screen, guardians, what was rejected, what is still open). Read it before starting new work.
- Do not push to `main` or `gh-pages` without Gaia's review: work on a branch and open a pull request.
- Never commit an API key (fal or any other). Read keys from the environment (`FAL_KEY`), keep them in `.env`.

## Commands

```
python3 build.py                 # assemble src/ into docs/index.html
node test/engine.test.js         # must end "N passed, 0 failed"
python3 test/browser.py open bazi mood-calm mood-low mood-great first   # the page played in real time
python3 test/frames.py reveal kinds ceremony peel stitch arc lean       # exact frames of the motion, clock stopped
```

Both write contact sheets to `test/shots`. Look at them after any change to motion: a frame that is wrong for a
twentieth of a second does not show in a screenshot taken by hand.

`docs/` is the site. GitHub Pages serves https://gaiagao-dev.github.io/todays-sign/ from the `gh-pages` branch, which
holds the contents of `docs/` and nothing else. With every change to `src/`: rebuild, commit `docs/index.html` on
`main`, push, then `git subtree push --prefix docs origin gh-pages`.

## Shape of the code

Plain scripts, concatenated in this order (see `build.py`):
`engine, artdata, hanzi, paint, food, places, card, looks, dusk, bazi, glass, scene, page`. Each attaches one object to
`window` (`TSEngine`, `TSArtData`, `TSHanzi`, `TSPaint`, `TSFood`, `TSCard`, `TSBazi`, `TSGlass`, `TSScene`). No modules, no build step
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
