#!/usr/bin/env python3
"""The restless window with its painted fire, four moments close up: python3 fire.py out.png"""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/bead/fire.png'
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []; shots = []
        page.on('pageerror', lambda e: errs.append(str(e)[:200])); page.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000); await page.wait_for_timeout(4200)
        try: await page.wait_for_function("window.TSGuardian.sheet('win-restless') && window.TSGuardian.sheet('fx-flames')", timeout=15000)
        except Exception as e: print('not loaded', str(e)[:80])
        await page.evaluate("window.__TS2.askMood()"); await page.wait_for_timeout(1500); await page.evaluate("window.__TS_HOLD = true")
        for i, t in enumerate([20.0, 20.25, 20.5, 20.92]):
            await page.evaluate("(() => { const m = window.__TS2.V.mood; m.pos = m.to = 5; m.a = m.aTo = 1; })()"); await page.evaluate("window.__TS2.drawAt(%f)" % t); f = '/tmp/bead/fire-%d.png' % i; await page.screenshot(path=f); shots.append(f)
        print('errors:', errs[:5]); await b.close()
    tiles = [Image.open(f).crop((270, 250, 900, 1570)).resize((315, 660), Image.LANCZOS) for f in shots]; sheet = Image.new('RGB', (4 * 319 - 4, 660), (8, 8, 10))
    for i, t in enumerate(tiles): sheet.paste(t, (i * 319, 0))
    sheet.save(OUT); print(sheet.size)
asyncio.run(main())
