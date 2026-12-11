#!/usr/bin/env python3
"""pose.py out.jpg poses.json [tile] [cols] [x0,y0,x1,y1]: the layered guardian alone, in given poses, side by side: to find how far a joint
turns before the pieces part. poses.json: [{"n": "name", "p": {"piece": {"r": degrees, "dx": .., "dy": .., "sx": .., "sy": ..}}}], or
{"n": .., "live": true, "t": seconds, "o": {what TSPuppet.draw is given: house, tone, since, gone, ang}} for a frame as the page would draw it.
On trial in a pose: "dress": a colour for the clothes on that ground; "keep": [pieces] held back from the ground's colour ([] for none more)."""
import asyncio, json, os, pathlib, sys, io, base64
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs/index.html').as_uri()
OUT = sys.argv[1]; POSES = json.load(open(sys.argv[2])); TILE = int(sys.argv[3]) if len(sys.argv) > 3 else 640; COLS = int(sys.argv[4]) if len(sys.argv) > 4 else 4
CROP = [float(v) for v in sys.argv[5].split(',')] if len(sys.argv) > 5 else None; SIZE = 1000; WHO = os.environ.get('WHO', 'venus')  # WHO=sun python3 pose.py ...
JS = """async ([poses, size, WHO]) => { const P = window.TSPuppet; P.prepare(WHO); const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); const out = [];
  for (let i = 0; i < 200; i++) { if (P.draw(g, WHO, size / 2, size / 2, size / 2, 0, {})) break; await new Promise(r => setTimeout(r, 50)); }
  for (const ps of poses) if (ps.o) P.draw(g, WHO, size / 2, size / 2, size / 2, 0, ps.o); // her colours for each person and mood asked for are begun, and given time
  await new Promise(r => setTimeout(r, 2500)); const DEG = Math.PI / 180; let n = 1; const keep = P.MOVES[WHO].pose;
  for (const ps of poses) { const pose = {}; for (const k in (ps.p || {})) { const v = ps.p[k]; pose[k] = { r: (v.r || 0) * DEG, dx: v.dx || 0, dy: v.dy || 0, sx: v.sx || 1, sy: v.sy || 1 }; }
    P.MOVES[WHO].pose = ps.live ? keep : () => pose;
    if (ps.keep !== undefined) { if (!P.MOVES[WHO].keep0) P.MOVES[WHO].keep0 = (P.MOVES[WHO].keep || []).slice(); P.MOVES[WHO].keep = P.MOVES[WHO].keep0.concat(ps.keep); P.forget(); P.draw(g, WHO, size / 2, size / 2, size / 2, 0, ps.o); await new Promise(r => setTimeout(r, 1500)); } // pieces held back from the ground's colour, on trial
    if (ps.dress) { P.DRESS[ps.o.ground] = ps.dress; P.forget(); P.draw(g, WHO, size / 2, size / 2, size / 2, 0, ps.o); await new Promise(r => setTimeout(r, 1500)); } // a colour for her clothes on trial
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#101018'; g.fillRect(0, 0, size, size);
    P.draw(g, WHO, size / 2, size / 2, size / 2 - 4, ps.t !== undefined ? ps.t : 100 + (n++), ps.o || {}); out.push(c.toDataURL('image/jpeg', 0.93)); }
  P.MOVES[WHO].pose = keep; return out; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        page = await b.new_page(viewport={'width': 500, 'height': 800}); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
        await page.goto(URL); await page.wait_for_function('window.TSPuppet && window.TSPaint && window.TSPaint.isReady()', timeout=30000)
        urls = await page.evaluate(JS, [POSES, SIZE, WHO]); await b.close()
    tiles = []
    for ps, u in zip(POSES, urls):
        im = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB')
        if CROP: im = im.crop((int(CROP[0] * SIZE), int(CROP[1] * SIZE), int(CROP[2] * SIZE), int(CROP[3] * SIZE)))
        im = im.resize((TILE, int(TILE * im.height / im.width)), Image.LANCZOS); d = ImageDraw.Draw(im); d.rectangle((0, 0, 8 * len(ps['n']) + 12, 20), fill=(0, 0, 0)); d.text((6, 4), ps['n'], fill=(255, 230, 150)); tiles.append(im)
    rows = (len(tiles) + COLS - 1) // COLS; th = tiles[0].height; out = Image.new('RGB', (COLS * TILE + (COLS - 1) * 4, rows * th + (rows - 1) * 4), (0, 0, 0))
    for i, im in enumerate(tiles): out.paste(im, ((i % COLS) * (TILE + 4), (i // COLS) * (th + 4)))
    out.save(OUT, quality=90); print(OUT, out.size, 'errors:', errs[:3])
asyncio.run(main())
