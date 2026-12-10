#!/usr/bin/env python3
"""A painted window with what stands about it, four moments close up: python3 winfx.py <out prefix> mood [mood ...] [--reduced]"""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); OUT = sys.argv[1]; MOODS = [m for m in sys.argv[2:] if not m.startswith('--')]; RED = '--reduced' in sys.argv
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, timezone_id='America/New_York', locale='zh-CN', has_touch=True, reduced_motion='reduce' if RED else 'no-preference'); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000); await page.wait_for_timeout(4200)
        try: await page.wait_for_function("['fx-flames','fx-rays','fx-clouds','fx-poppies','fx-water','fx-feast','win-great','win-low','win-tired','win-calm','win-celebrating','win-restless'].every(k => window.TSGuardian.sheet(k))", timeout=20000)
        except Exception as e: print('not loaded', str(e)[:80])
        await page.evaluate("window.__TS2.askMood()"); await page.wait_for_timeout(1500); keys = ["low", "tired", "calm", "great", "celebrating", "restless"]; print(keys); await page.evaluate("window.__TS_HOLD = true")
        for mood in MOODS:
            shots = []
            for i, t in enumerate([20.0, 20.34, 20.75, 21.5]):
                await page.evaluate("(() => { const m = window.__TS2.V.mood; m.pos = m.to = %d; m.a = m.aTo = 1; })()" % keys.index(mood)); await page.evaluate("window.__TS2.drawAt(%f)" % t); f = '%s-%s-%d.png' % (OUT, mood, i); await page.screenshot(path=f); shots.append(f)
            tiles = [Image.open(f).crop((150, 200, 1020, 1760)).resize((348, 624), Image.LANCZOS) for f in shots]; sheet = Image.new('RGB', (4 * 352 - 4, 624), (8, 8, 10))
            for i, t in enumerate(tiles): sheet.paste(t, (i * 352, 0))
            sheet.save('%s-%s.png' % (OUT, mood)); print(mood, sheet.size)
        print('errors:', errs[:5]); await b.close()
asyncio.run(main())
