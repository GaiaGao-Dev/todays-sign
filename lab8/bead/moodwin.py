#!/usr/bin/env python3
"""The six painted windows in the mood picker, each in the middle in turn: python3 moodwin.py out-prefix"""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/bead/mw'
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []; shots = []
        page.on('pageerror', lambda e: errs.append(str(e)[:200])); page.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000); await page.wait_for_timeout(4200)
        try: await page.wait_for_function("['low','tired','calm','great','celebrating','restless'].every(k => window.TSGuardian.sheet('win-' + k))", timeout=15000)
        except Exception as e: print('windows not loaded', str(e)[:80])
        await page.evaluate("window.__TS2.askMood()"); await page.wait_for_timeout(1500); n = await page.evaluate("window.__TS2.V.mood ? 6 : 0"); print('mood open', n)
        await page.evaluate("window.__TS_HOLD = true")
        for i in range(6):
            await page.evaluate("(() => { const m = window.__TS2.V.mood; m.pos = m.to = %d; m.a = m.aTo = 1; })()" % i); await page.evaluate("window.__TS2.drawAt(%f)" % (20.0 + i * 0.83)); f = '%s-%d.png' % (OUT, i); await page.screenshot(path=f); shots.append(f)
        print('errors:', errs[:5]); await b.close()
    tiles = [Image.open(f).crop((0, 100, 780, 1330)).resize((390, 615), Image.LANCZOS) for f in shots]; sheet = Image.new('RGB', (6 * 394 - 4, 615), (8, 8, 10))
    for i, t in enumerate(tiles): sheet.paste(t, (i * 394, 0))
    sheet.save(OUT + '-sheet.png'); sheet.resize((1560, 406), Image.LANCZOS).save(OUT + '-s.png'); print(sheet.size)
asyncio.run(main())
