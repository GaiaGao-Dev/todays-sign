#!/usr/bin/env python3
"""render.py [who[:variant] ...]: the flat sketches of the guardians (lab8/sketches/flat.js) written as pictures, 1086 by 1448 each, and all on one sheet, to lab8/sketches/out."""
import asyncio, pathlib, sys, base64, io
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
HERE = pathlib.Path(__file__).resolve().parent; OUT = HERE / 'out'; OUT.mkdir(exist_ok=True)
HTML = "<!doctype html><meta charset=utf-8><body style='margin:0;background:#000'><script>%s</script>" % (HERE / 'flat.js').read_text()
JS = "(a) => { const c = document.createElement('canvas'); c.width = 1086; c.height = 1448; const g = c.getContext('2d'); if (!window.TSFlat.draw(g, a[0], a[1])) return null; return c.toDataURL('image/png'); }"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); page = await b.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); await page.set_content(HTML); names = sys.argv[1:] or await page.evaluate('window.TSFlat.who'); tiles = []
        for n in names:
            who, _, var = n.partition(':'); u = await page.evaluate(JS, [who, var or None]); n = n.replace(':', '-')
            if not u: print('no such sketch:', n); continue
            im = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB'); im.save(OUT / ('demo-%s.png' % n)); t = im.resize((543, 724), Image.LANCZOS); ImageDraw.Draw(t).text((10, 8), n, fill=(255, 240, 200)); tiles.append(t)
        await b.close()
    cols = min(5, len(tiles)); rows = (len(tiles) + cols - 1) // cols; sheet = Image.new('RGB', (cols * 547, rows * 728), (0, 0, 0))
    for i, t in enumerate(tiles): sheet.paste(t, ((i % cols) * 547, (i // cols) * 728))
    sheet.save(OUT / 'sheet.jpg', quality=90); print(len(tiles), 'sketches;', sheet.size, 'errors:', errs[:3])
asyncio.run(main())
