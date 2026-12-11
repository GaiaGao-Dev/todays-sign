#!/usr/bin/env python3
"""look.py out.jpg id [id ...] [--mood=calm] [--both] [--cols=N] [--card] [--scale=K] [--birth=YYYY-MM-DD]: any dishes, drinks or outings as they stand on the card, in the real scene.

Each id is put in its own slot of an open card (go, eat or drink) and that card is drawn face up with the clock stopped. With --both, each is
drawn twice: with her own picture (docs/pic/<id>.webp) and, beneath it, with the drawing made in code. A made-up person, as in the tests."""
import asyncio, io, json, pathlib, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
ROOT = pathlib.Path(__file__).resolve().parents[2]; URL = (ROOT / 'docs' / 'index.html').as_uri()
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]; OPT = dict(a[2:].split('=', 1) if '=' in a else (a[2:], '1') for a in sys.argv[1:] if a.startswith('--'))
OUT = ARGS[0]; IDS = ARGS[1:]; MOOD = OPT.get('mood', 'calm'); BOTH = 'both' in OPT; DSF = float(OPT.get('dsf', 2)); T = 5000.0
STORE = {'lang': 'both', 'birth': OPT.get('birth', '1995-06-15'), 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintPic': True, 'hintHold': True, 'hintBead': True}
JS = """async ([ids, mood, T, both]) => { const X = window.__TS2, E = window.TSEngine, P = window.TSPics; await X.openToday(mood);
  await new Promise(r => P.load(ids, r, 15000)); const all = E.GEN.concat(E.DO), out = [], V = X.V; V.t0 = null; V.mood = null; V.flash = null; V.kick = null; V.kickAt = null; V.bake = [];
  for (const id of ids) { const it = all.find(x => x.id === id); if (!it) { out.push({ id, missing: true }); continue; }
    const slot = it.kind === 'eat' ? 1 : it.kind === 'drink' ? 2 : 0, base = X.D.picks.slice(), picks = base.slice(), labels = (X.state(T).labels || []).slice(); // the foot of the card keeps its two or three letters, as on the page
    picks[slot] = { item: it, ramp: (base[slot] || {}).ramp || 'gold', fx: (base[slot] || {}).fx || 2 };
    out.push({ id, slot, over: { pos: slot + 1, picks, labels, ign: [null, null, null, null], t0: null, mood: null, flash: null, bead: null, kick: null, pulse: null, par: [0, 0], peek: 0 }, hers: P.ready(id) }); }
  return out; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=DSF, timezone_id='America/New_York', locale='zh-CN'); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-02T13:00:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(STORE)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000); await page.wait_for_timeout(2600)
        await page.evaluate('window.__TS_HOLD = true'); await page.wait_for_timeout(60); plan = await page.evaluate(JS, [IDS, MOOD, T, BOTH]); tiles = []
        for it in plan:
            if it.get('missing'): print('no such entry:', it['id']); continue
            for own in ([True, False] if BOTH else [True]):
                over = dict(it['over']); over['own'] = {it['id']: 1} if own else {}
                await page.evaluate('window.__TS2.drawAt(%f, %s)' % (T, json.dumps(over))); await page.evaluate('window.__TS2.drawAt(%f, %s)' % (T, json.dumps(over)))
                im = Image.open(io.BytesIO(await page.screenshot())).convert('RGB'); k = DSF; im = im.crop((0, int(60 * k), int(390 * k), int((582 if 'card' in OPT else 700) * k)))  # --card: the card alone, without the words under it (they are the real card's, not this entry's)
                d = ImageDraw.Draw(im); tag = it['id'] + ('' if not BOTH else '  · hers' if own and it['hers'] else '  · hers (NOT LOADED)' if own else '  · drawn in code'); d.rectangle((0, 0, 9 * len(tag) + 14, 24), fill=(0, 0, 0)); d.text((7, 6), tag, fill=(255, 230, 150)); tiles.append((it['id'], own, im))
        await b.close()
    if not tiles: print('nothing drawn'); return
    w, h = tiles[0][2].size
    if BOTH:
        n = len(tiles) // 2; out = Image.new('RGB', (n * w + (n - 1) * 6, 2 * h + 6), (0, 0, 0))
        for i, (_, own, im) in enumerate(tiles): out.paste(im, ((i // 2) * (w + 6), 0 if own else h + 6))
    else:
        cols = int(OPT.get('cols', min(len(tiles), 6))); rows = (len(tiles) + cols - 1) // cols; out = Image.new('RGB', (cols * w + (cols - 1) * 6, rows * h + (rows - 1) * 6), (0, 0, 0))
        for i, (_, _, im) in enumerate(tiles): out.paste(im, ((i % cols) * (w + 6), (i // cols) * (h + 6)))
    scale = float(OPT.get('scale', 1)); out = out if scale == 1 else out.resize((int(out.width * scale), int(out.height * scale)), Image.LANCZOS)
    out.save(OUT, quality=90); print(OUT, out.size, 'errors:', errs[:3])
asyncio.run(main())
