# Working in a stream

Several people are working on copies of this project at the same time; each has one stream. Yours is named in your
brief (BRIEF.md in your copy). What keeps the copies mergeable:

- Work ONLY in your own copy (the folder your brief names). Never touch another folder under /home/claude. No network
  except where your brief says so. No git push. Commit locally, in small commits, as your brief says.
- Read CLAUDE.md first: the shape of the code, the commands, the rules that are easy to break.
- In src/engine.js add your functions and tables ONLY under your stream's mark (`// ---- [stream:<name>] ----`), your
  exports ONLY under `// ---- [exports:<name>] ----` as `api.x = x;` lines, and in test/engine.test.js your tests ONLY
  under `// ---- [tests:<name>] ----`. Do not edit the one long `var api = {...}` statement. Change existing lines of
  the engine or of the tests only where your brief requires it, and list every such line in your report.
- In the other files (scene.js, page.js, card.js, bazi.js...) keep what you add together in one place per file where
  you can, and change existing lines as little as the work allows: someone else is editing the same files.
- `node test/engine.test.js` must end "N passed, 0 failed" before every commit. Never loosen a test that is there.
- `python3 build.py` assembles docs/index.html; the scripts in lab8/bead/ show how frames are taken with the clock
  stopped (headless Chrome at /usr/bin/google-chrome, Playwright for Python). LOOK at the frames you take (Read the PNG).

## What the owner has said (her words, translated); these outrank your own taste

- She judges by eye, first. "Lines must be very, very fine and delicate" (工笔). Crude is the commonest reason she
  rejects work.
- Effects are DRAWN, not glows and floating dots: flat colours one inside another, a gold line round each piece,
  moving a frame at a time (twelve to the second). Light is only ever laid under a drawn thing.
- An effect belongs to the SHAPE of the thing it is on (round an arch, along a tail); never laid flat across it.
- "Not a cliché astrology app": eerie, its own. "Features must be separate": one thing does one thing. The bead
  "must explain, but not much", in plain speech.
- Every word in both languages (Chinese written as Chinese, not translated). Words on the card stay few and small.
- Motion: a short gathering, a peak of light one or two frames long, then the thing is already there, a little too
  large and bright, settling over half a second. Functions of time. `prefers-reduced-motion` switches states at once.
  Anything that makes the reader wait can be skipped with a tap.
- No personal data anywhere: made-up birthdays only (the samples use 1995-06-15 08:30 UTC+8, female).

## Handing back

REPORT.md in your copy: what you did, per commit; the pictures you took (paths) and what you saw in them; every
existing line you changed and why; what is weak or unfinished, exactly. Then a last message under 150 words.
