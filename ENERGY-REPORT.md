# Energy and the 60/40 rule: what is on this branch

Branch `energy` = `dev` + a new `src/engine.js` and `test/engine.test.js`. Nothing else differs; `docs/index.html` is
NOT rebuilt here and `page.js` does not pass an energy yet. `node test/engine.test.js` ends "752 passed, 0 failed"
(712 on `dev`: 40 new assertions under `[tests:energy]`, 7 old ones restated, none removed).

Do not merge this into `dev` as it stands. Read "Why it is not merged" first.

## The rule (her words, 12-09: "the two answers count 60, the chart 40"; "with too little energy, go nowhere, or not far")

| | |
|---|---|
| Taste of a thing | `60 * user + 15 * natal + 25 * today`, plus priors outside the hundred (`6 * (cats + partner 0.6 + boost)`) |
| `user` | `(1 - es) * moodFit + es * energyFit` |
| `es` = energy's share of the 60 | 0 when no energy was given; else `0.5 + 0.4 * clamp(1 - e / 0.4, 0, 1)` (0.9 at e = 0, 0.7 at 0.2, 0.5 from 0.4 up) |
| Energy fit | `1 - abs(effortOf(item) - (1 + 4 * e)) / 4` |
| `today` | `0.6 * lever + 0.4 * lean` (the lever is what each slot used to be gated on: the day's flavour, the lucky colour, the lucky element; the lean comes from today's transits by house, `TR_STYLE`) |
| Stay in | `e <= 0.15`: only stay-ins are offered, at any time of day; `card.stayIn = true` |
| Nowhere far | `0.15 < e <= 0.4`: only outings with `effortOf <= 2`; `card.near = true` |
| Margins | 9.6 (dish), 9.6 (drink), 13.2 (outing) |
| Who led a pick | `card.lead.{go,eat,drink}` = `'user'` when `60 * user >= 15 * natal + 25 * today`, else `'chart'` |
| Bars left, as said in a reason | `Math.round(1 + 4 * e)` |

Effort: `EFFORT` gives each of the 44 outings a whole number 1..5 (a test holds that none is missing and none is
extra); a stay-in is 1; dishes and drinks get theirs from their style tags (`EFFORT_STYLE`, ten tags).

Hard rules are untouched and still veto: diet, the four alcohol rules, the time of day. The card for a table
(`drawTable`) is untouched and still uses the old score and gates (25,600 sampled tables: same picks, same words).

## New on the card

`card.energy` (0..1, or `null`), `card.stayIn`, `card.near` (never both), `card.lead`. `words()` has no new field;
in the `mix` system its `reasons` can now be one of four new lines (`HEARD`, both languages): stay in, nothing far,
"this card mostly listens to you: <mood>, N bars left", or the old chart sentence where the chart led and the pick
carries what that sentence claims. A stay-in by day is labelled Today / 今天, at night Tonight / 今晚.

`drawCard` reads `input.energy` and `input.natal`. To wire the page: pass `energy` and `natal: E.planets(birthJd())`,
and keep the energy with the opened card as the mood is kept (or a turned card will not stay fixed).

## Functions changed

`score` (one line at the top: `if (w.taste) return tasteOf(item, w).total;`), `pickThree` (no gates for the personal
card; `MARGIN`; fills `opt.lead`), `drawCard`, `words` (one line), `slotWords` (the daytime label). `best`,
`drawTable`, `tableWords`, `transitsOf` are not changed. New code sits under `// ---- [stream:energy] ----` and
`// ---- [exports:energy] ----`.

## Tests changed

- Three in the `mix` block pinned the old gates ("every outing matches the house", and so on). They now ask that a
  reason only claims the lever when the pick carries it.
- Four counted variety (one person, mood "great", 60 evenings: at least 8 outings, 8 dinners, 6 drinks; 8 outings
  in `mix`). With mood alone they now give 6 / 5 / 4 and 7. They were kept at their thresholds but given
  `energy: 0.5` (then 11 / 13 / 11 and 11). Mood alone is counted by a new test with a low floor (4 / 4 / 3).

## Why it is not merged

Measured on `mix`, 9,000 cards (10 birthdays, 30 days, 5 times of day, 6 moods), old engine against this one:

| | Before | Now, no energy | Now, e = 0.6 |
|---|---|---|---|
| Cards with a different trio | | 96% | |
| Picks that carry a style of the mood | 52-59% | 99-100% | |
| Dish has the day's flavour (a blind draw: 28%) | 100% | 42% | 56% |
| Drink has the lucky colour (blind: 26%) | 100% | 41% | 55% |
| Outing has a style of the Moon's house (blind: 38%) | 90% | 38% | 45% |
| Outing has the lucky element (blind: 20%) | 35% | 49% | 61% |
| Pick differs from the day before (outing / dish / drink) | 87 / 80 / 66% | 59 / 53 / 55% | 70 / 68 / 74% |

Different things one person sees in 60 days with the same mood (range over the six moods):

| | Before | Now, no energy | Now, e = 0.5 |
|---|---|---|---|
| Evening: outings / dinners / drinks | 11-20 / 9-13 / 5-12 | 2-6 / 2-7 / 1-7 | 4-12 / 7-13 / 5-11 |
| Morning: outings / breakfasts / drinks | 11-14 / 8 / 5-6 | 2-6 / 1-3 / 1-4 | 4-10 / 2-7 / 3-7 |

1. **Without an energy the cards get monotonous.** Mood fit moves in steps of 30 points, the chart can rarely
   bridge a step, and only a handful of things sit in each mood's top class; the old variety came from the gates
   turning the pool over every day. So the energy question has to be on the page before this goes in, and even then
   thin spots remain (a low mood in the morning: 2 breakfasts in 60 days). One knob measured but not applied:
   margins at twice these values give 11 / 11 / 10 and 14 on the variety tests with mood alone, and the dish then
   carries the day's flavour 36% of the time instead of 42%.
2. **The reasons go flat.** The chart has most say in only 4.5 / 2.7 / 1.5% of picks with no energy (20 / 13.5 /
   13.7% at e = 1), so about nine reasons in ten read "this card mostly listens to you". They need to be written per
   pick (why this dish suits this mood and this much energy) before this goes in.
3. A small share says "listens to you" where the chart led but the pick does not carry what the slot's sentence
   claims (outing: 0.6% with no energy, 6.6% at e = 1). A third, neutral line would fix it; that is new copy.
4. The natal 15 barely shows (house styles: 38% against a blind 38%).
5. Stay-ins were written for evenings ("in bed by eleven"); with e <= 0.15 they now appear by day too. `page.js`
   labels every stay-in as tonight's and needs a daytime form.
6. `transitsOf` never returns tone `'h'`; here `h` is read as "today's Moon is in that house".
7. Cost: a card takes about 0.125 ms (0.033 before) because of the transits; the test file about 6 s (1 s before).

## A sample (made-up person 1995-06-15, female; 2026-12-09 evening; calm; `mix`)

| Energy | Outing | Dish | Drink |
|---|---|---|---|
| 0.1 | a stay-in (`s-earth`), "nothing left: go nowhere today" | dal with flatbread | old fashioned |
| 0.5 | a facial (`a-facial`) | radicchio salad with roast chicken | old fashioned |
| 1.0 | a dinner party at home (`a-dinner-party`), led by the chart (Moon in the 7th) | the same salad | old fashioned, led by the chart (the lucky colour) |

The dish and drink barely move with energy in this sample; the outing does.
