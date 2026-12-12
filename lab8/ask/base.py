#!/usr/bin/env python3
"""base.py <out.png> [lang]: the first visit as it is, for a look."""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300]))
        lang = sys.argv[2] if len(sys.argv) > 2 else 'both'
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-11T20:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps({'lang': lang})))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        await page.wait_for_timeout(4500); await page.screenshot(path=sys.argv[1]); print('errors', errs[:3]); await b.close()
asyncio.run(main())
