#!/usr/bin/env python3
"""The ten lights of the bead, one for each day master: python3 dm.py out.png"""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/bead/dm.png'
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
WHERE = "(() => { const T = window.__TS2, V = T.V, c = document.getElementById('sky'), K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: V.pos, peek: 0 }, 0), k = sl.w / K.W, p = Sc.beadXY(V.bead.a), r = c.getBoundingClientRect(); return [r.left + sl.x + p[0] * k, r.top + sl.y + p[1] * k]; })()"
NAMES = ['jia  tree', 'yi  vine', 'bing  sun', 'ding  candle', 'wu  mountain', 'ji  field', 'geng  blade', 'xin  pearl', 'ren  sea', 'gui  dew']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e))); page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000); await page.wait_for_timeout(5200)
        x, y = await page.evaluate(WHERE); t0 = await page.evaluate("(() => { window.__TS_HOLD = true; window.__TS2.V.bead.say = null; return performance.now() / 1000; })()"); tiles = []
        clock = 9.0
        for i in range(10):
            await page.evaluate("window.__TS2.D.person.dm = %d" % i); await page.evaluate("window.__TS2.drawAt(%f)" % (clock + 0.37 + i * 0.11)); f = '/tmp/bead/dm-%d.png' % i
            await page.screenshot(path=f, clip={'x': max(0, x - 46), 'y': max(0, y - 52), 'width': 92, 'height': 104}); tiles.append(f)
        print('errors:', errs[:5]); await b.close()
    ims = [Image.open(f).resize((230, 260), Image.LANCZOS) for f in tiles]; sheet = Image.new('RGB', (5 * 236 - 6, 2 * 290), (8, 8, 10)); d = ImageDraw.Draw(sheet)
    for i, im in enumerate(ims): sheet.paste(im, ((i % 5) * 236, (i // 5) * 290)); d.text(((i % 5) * 236 + 8, (i // 5) * 290 + 266), NAMES[i], fill=(220, 210, 180))
    sheet.save(OUT); print(sheet.size)
asyncio.run(main())
