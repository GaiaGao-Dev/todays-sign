# The hour and the city of birth

What the first visit asked was a date. It now asks, on the same gold drum, the hour, the minute and the city as well.
`birth-hour.patch` (one folder up) is the difference from the common base (`base-index.html`). The same change can be put
straight onto any page that does not have it yet, for instance the one with the shop names:

    ./apply.sh <page.html>      # stops, and says where, if a place it needs is not there exactly once
    python3 syntax.py <page.html>

`apply.sh` runs three scripts, one for each part of the page:

| script | what it changes |
| --- | --- |
| `edit_engine.py` | `person()` takes the rising degree and has `ascLon` and `houseSign`; every house is counted from `houseSign`; `ascendant()`, `houseSays()` under `[stream:rising]` |
| `edit_scene.py` | the drum: `drumKind()`, `drumGeo()`, `drumFace()`, `rowText()`; how it leaves (`askDrum()`, `off`); the lit line of the caption (`live`) |
| `edit_page.py` | the block of `birthplace.js`; `birthMoment()`; the step `time` in `startAsk()`, `askText()`, `updateAsk()`, `sealAsk()`, `castAsk()`, `skipHour()`, `finishAsk()`; settings; texts |

`birthplace.js` is the list of 83 cities and the clock of each (the browser's own time-zone history).

`nearby.js` counts the Moon's house by itself in one place (`home = E.mod(ctx.moonSign - p.sunSign, 12) + 1`). It has to
read `p.houseSign === undefined ? p.sunSign : p.houseSign`, or the shops lean on another house than the card does.

## Checks (made-up birthdays only)

    python3 check_sky.py <page.html>                        # against the Swiss Ephemeris (pip install pyswisseph)
    python3 check_pillars.py <page.html>                    # against lunar_python
    python3 engine_of.py <page.html> e.js                   # takes the engine out of a page
    node check_readings.js <engine before> <engine after>   # nothing changes without an hour; every reading is sound with one
    python3 check_page.py <folder>                          # the same picture to the last dot for somebody without an hour
    python3 flow.py <folder> <pictures folder> [name ...]   # plays every way through, in headless Chrome

## Decided here, to be known

- The double-hour and the hour pillar go by plain time: where summer time was in force it is taken off, and the line under the
  question says so ("辰时（已减夏令时）"). It is not true solar time.
- All of China is on Beijing time, Urumqi and Lhasa too.
- Someone who gave an hour before this, with a plain time zone, is not asked again and has no rising sign until a city is
  chosen in the settings.
- An hour given on a day whose cards are already turned makes another chart, so those cards go face down again. "I don't
  know" leaves them as they are.
- From 66 degrees north or south on, no rising sign is given and the houses are counted from the Sun sign.
