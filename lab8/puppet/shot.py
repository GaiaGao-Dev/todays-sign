#!/usr/bin/env python3
"""shot.py out.png '<json opts>' : draws the paper theatre alone (test.html beside this file) and saves the canvas.
  opts: {"W":800,"H":800,"items":[{"x":400,"y":400,"R":390,"t":2.2,"o":{"ink":"night","house":11,"ang":-2.1,"since":3}}]}"""
import asyncio, json, sys, base64, pathlib
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files']); page = await b.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
        await page.goto((pathlib.Path(__file__).resolve().parent / 'test.html').as_uri()); await page.wait_for_function('window.TSPuppet', timeout=8000)
        await page.evaluate('o => window.render(o)', json.loads(sys.argv[2])); data = await page.evaluate("document.getElementById('c').toDataURL('image/png')")
        open(sys.argv[1], 'wb').write(base64.b64decode(data.split(',')[1])); print('errors:', errs[:3]); await b.close()
asyncio.run(main())
