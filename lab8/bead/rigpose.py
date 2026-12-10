#!/usr/bin/env python3
"""rigpose.py <out.png> '<json list of poses>' : each pose (a dict of channel values) drawn by itself, side by side, cropped to her."""
import asyncio, json, pathlib, sys, io, base64
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); OUT = sys.argv[1]; POSES = json.loads(sys.argv[2])
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); localStorage.setItem('todays-sign-v5', %s);" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.TSRig', timeout=30000); await page.evaluate("window.TSRig.want('venus')"); await page.wait_for_function("window.TSRig.ready('venus')", timeout=20000)
        urls = await page.evaluate("""(poses) => { const R = window.TSRig; return poses.map(q => R.frame('venus', 100, { bare: true, pose: q }).cv.toDataURL('image/png')); }""", POSES)
        ims = [Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA') for u in urls]; W, H = 560, 800; out = Image.new('RGB', (len(ims) * (W + 4) - 4, H), (26, 22, 32))
        for i, im in enumerate(ims): bg = Image.new('RGBA', im.size, (26, 22, 32, 255)); bg.alpha_composite(im); out.paste(bg.convert('RGB').crop((40, 80, 600, 880)), (i * (W + 4), 0))
        out.save(OUT); print(OUT, out.size, errs[:3]); await b.close()
asyncio.run(main())
