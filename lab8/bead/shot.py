#!/usr/bin/env python3
"""Screenshots of the working copy's page with the clock held: python3 shot.py out.png [js-before-draw] [w h dsf]"""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
ROOT = pathlib.Path('/home/claude/todays-sign-work')
URL = (ROOT / 'docs' / 'index.html').as_uri()
def store(lang='zh', key=None, mood='calm'):
    return {'lang': lang, 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True}
async def main():
    out = sys.argv[1]; pre = sys.argv[2] if len(sys.argv) > 2 else ''; w = int(sys.argv[3]) if len(sys.argv) > 3 else 390; h = int(sys.argv[4]) if len(sys.argv) > 4 else 844; dsf = float(sys.argv[5]) if len(sys.argv) > 5 else 2
    lang = sys.argv[6] if len(sys.argv) > 6 else 'zh'
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, timezone_id='America/New_York', locale='zh-CN', has_touch=True)
        page = await ctx.new_page(); errs = []
        page.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        seed = "window.__TS_NOW = new Date('2026-12-08T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(store(lang)))
        await page.add_init_script(seed); await page.goto(URL)
        await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        await page.wait_for_timeout(2600)
        if pre:
            r = await page.evaluate(pre)
            if r is not None: print('pre ->', json.dumps(r, ensure_ascii=False)[:1500])
            await page.wait_for_timeout(120)
        await page.screenshot(path=out)
        print('errors:', errs[:6]); await browser.close()
asyncio.run(main())
