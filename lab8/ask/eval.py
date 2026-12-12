#!/usr/bin/env python3
"""eval.py <js> [birth]: run a line of JS in the built page (first visit unless a birthday is given) and print what it gives. For looking into things."""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri()
ST = {'lang': 'both'}
if len(sys.argv) > 2: ST.update({'birth': sys.argv[2], 'btime': '', 'btz': 'here', 'gender': '', 'R': {}})
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:400])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-11T20:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000); await page.wait_for_timeout(1500)
        print(json.dumps(await page.evaluate(sys.argv[1]), ensure_ascii=False)[:3000]); print('errors:', errs[:4]); await b.close()
asyncio.run(main())
