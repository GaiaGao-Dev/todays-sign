# Writing a guardian's voice

You are writing lines for a small daily-card app (Chinese and English). Read this whole page, then write the two
files you were assigned. Nothing else is needed: do not read any code base.

## What the app does with these lines

Each user has ten "guardians": the ten bodies of their birth chart (Sun, Moon, Mercury ... Pluto), each a person
with a temper of their own. Every day ONE of them is on duty and speaks for the whole day. The user turns a bead
round the twelve houses of their chart. At each house the app first shows two small plain lines of fact (who lives
in that house; how the house stands today), and then ONE LARGE LINE: the guardian's own comment on it. You are
writing that large line, for every house, in four situations:

- `t`: today is HARD on this house (things there go a little wrong today)
- `g`: today is KIND to this house (things there go easily today)
- `m`: NOTHING is happening there today (nobody is looking at it)
- `h`: the user's MIND IS ON this house today. The app has JUST said, in the small line above, "所以你今天心思八成都在
  <这一宫的事> 这块。" ("So your mind is probably on <this> today."). Your `h` line ANSWERS that: do not say it again.

The twelve houses and what each keeps are in `houses.json`:
1 yourself (looks, mood, body) · 2 money and what you buy and eat · 3 talk and messages · 4 home and family ·
5 play and romance · 6 chores and daily routine · 7 the people close to you (partner, closest friend) ·
8 debts and secrets · 9 travel and study · 10 work and reputation · 11 friends and groups · 12 time alone, rest, sleep.

## The register (the owner is strict about this; she rejected earlier lines as "AI 味太重")

- It is CHAT, the way a person with that temper would say it across a table. Not an almanac, not a horoscope,
  not an aphorism, not advice-column prose. No "宜/忌", no "能量", no "宇宙", no "运势", no "愿你".
- Every line is, or ends in, ONE SMALL CONCRETE THING to do or not do today, of the kind that takes a minute:
  check the inbox, leave the cart overnight, call home for five minutes, put the phone away, go if there is a plan.
  Her own example of the tone: "打开微信，提前看一眼家里人有没有给你发消息。"
- The Chinese is written AS CHINESE (spoken, northern, plain), not translated from the English; the English is
  written as English (dry, short), not translated word for word. They say the same thing.
- The guardian's TEMPER shows in HOW it is said, in every line. Read the two finished examples side by side
  (`example-saturn.json`: a godmother who never smiles, few words, orders; `example-moon.json`: a gentle elder
  sister or mother who says a great deal, asks "好不好？"). The same situation, said by each:
  home, hard day → Saturn: "家里念叨你，听着。不许回嘴。" · the Moon: "家里要是说了你什么，别往心里去，好不好？"
- Never name the Moon or any planet in a line, never mention stars, signs or astrology. The guardian talks about
  the user's day, not about the sky.
- Nothing about health beyond sleep and rest; nothing medical; no alcohol; nothing about weight or dieting; no
  predictions of luck, money won, love found. Nothing that would hurt someone having a bad day: teasing is fine,
  contempt is not.
- No line may repeat another line of the same guardian. Vary the things suggested: twelve houses, twelve worlds.

## Lengths (hard limits; the line is set large and wraps to two rows at most)

- every house line and every soft line: Chinese at most 26 characters counting punctuation, English at most 62
- hello lines and `wear`: Chinese at most 22, English at most 56; `wear2`: Chinese at most 26, English at most 62
- English apostrophes are the curly one (’). No quotation marks of any kind. No emoji. No exclamation marks unless
  the temper truly calls for one.

## What to write for each guardian (one JSON file each: `/home/claude/voices/<who>.json`)

Exactly the shape of `example-saturn.json`:

```
{ "hello": { "with": [en, zh], "kind": [en, zh], "hard": [en, zh] },   what she says as she appears at the day's beginning:
                                                                         with = she is right beside you today; kind = she is in a good mood;
                                                                         hard = she is out of temper. Each begins with being on duty ("今天我当班。…")
                                                                         in her own way of saying it.
  "wear":  [en, zh],        how she tells you the colour to wear today; {C} stands for the colour ("赭黄" / "ochre")
  "wear2": [en, zh],        the same with a second colour {A} ("今天穿{C}，配一点{A}。别问。")
  "soft":  [[en, zh] x 3],  on a day the user has said they feel LOW, what she says of a house today is hard on: she lets it be, in her own way
  "house": { "1": { "t": [en, zh], "g": [en, zh], "m": [en, zh], "h": [en, zh] }, ... "12": { ... } } }
```

Each pair is [English, Chinese] in that order.

## Checking (do this before you finish; fix and run again until it is clean)

`node /home/claude/voices/check.js <who>` must print that everything is whole and fits. Then READ your Chinese lines
aloud in your head once more as that person: if a line could have been said by any of the others, rewrite it.

## Hand back

When both files pass, reply with one line per guardian: the three lines you think are best, and the one you are
least sure of. Do not paste the files.
