# Today's Sign: notes for whoever works on this next

A daily card. The first card is a person's astrological chart; a long press peels its gold leaf to show their four
pillars (BaZi) embroidered on silk; three more cards, turned over once a mood is given, say where to go, what to eat
and what to drink. It is meant to become a phone app, so the rules are kept apart from the drawing.

## Commands

```
python3 build.py                 # assemble src/ into docs/index.html
node test/engine.test.js         # must end "N passed, 0 failed"
python3 test/browser.py build bazi mood-calm mood-low mood-great first
```

`docs/` is the site. GitHub Pages serves https://gaiagao-dev.github.io/todays-sign/ from the `gh-pages` branch, which
holds the contents of `docs/` and nothing else. With every change to `src/`: rebuild, commit `docs/index.html` on
`main`, push, then `git subtree push --prefix docs origin gh-pages`.

## Shape of the code

Plain scripts, concatenated in this order (see `build.py`):
`engine, artdata, paint, food, places, card, looks, bazi, glass, scene, page`. Each attaches one object to `window`
(`TSEngine`, `TSArtData`, `TSPaint`, `TSFood`, `TSCard`, `TSBazi`, `TSGlass`, `TSScene`). No modules, no build step
beyond concatenation, no dependencies at run time except web fonts.

- **engine.js** has no drawing in it and runs under Node. A port to another platform starts here: `context(date)`,
  `person(y, m, d)`, `planets(jd)`, `pillarsAt(jd, y, m, d, hour)`, `luck(pillars, sex, jd, y)`, `drawCard(input, now)`,
  `words(card, lang)`. Every result is a pure function of its arguments.
- **Everything drawn is in the painting's own measure**: 880 by 1320, `U` = one hundredth of the width. Faces are baked
  to canvases at that size and cached; the scene scales them to the screen.
- **scene.js is stateless**: `render(ctx, w, h, state)` draws one frame from the state `page.js` gives it. Animations
  are functions of time (`state.t` against a start time), so any frame can be drawn again, and stills for saving are
  the same code with the clock stopped.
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
- Motion: everything must make sense with `prefers-reduced-motion` (no assembly, no peel: states switch at once), and
  any animation that makes the reader wait can be skipped with a tap.
- No personal data in the repository: tests use made-up birthdays.

## Where things are

- Mood changes the card through `TSPaint.plate(ground, mood)`; the compositions are in `looks.js` (`pearl`, `torn`),
  and which mood wears which is the `MOOD` table in `paint.js`. A new composition is a function from the tinted
  painting to a finished 880 by 1320 plate.
- The assembly of a card as its face comes up is `build()` in `scene.js`; the peel and the stitching are `bazi()`
  there, with the stroke order recorded by `bazi.js` while it draws.
- The chart's planets are placed by `place()` in `card.js` (three tiers, so crowded planets step inward).
- A new dish, drink or place needs an entry in the engine's lists and a drawing with the same id in `food.js` or
  `places.js`.

## Known limits

Clock time, not true solar time. No rising sign or houses by place of birth. Planets from mean orbital elements
(about a quarter of a degree at worst, 1900 to 2050). Three mood compositions shared by six moods. Not yet tried on
a wide range of phones.
