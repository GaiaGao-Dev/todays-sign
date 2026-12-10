import asyncio, json, pathlib
from playwright.async_api import async_playwright
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri()
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-12T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000); await page.wait_for_timeout(6500); await page.mouse.click(200, 760); await page.wait_for_timeout(900)
        await page.evaluate("document.getElementById('editMe').click()"); await page.wait_for_timeout(500)
        await page.evaluate("document.getElementById('sheetMe').scrollTop = 9999"); await page.wait_for_timeout(200); await page.screenshot(path='/tmp/bead/sheet-me.png')
        await page.fill('#pairName', 'Jay'); await page.fill('#pairBirth', '1993-02-08'); await page.evaluate("document.getElementById('meDone').click()"); await page.wait_for_timeout(600)
        print(await page.evaluate("JSON.stringify([window.__TS2.S.pair, window.__TS2.D.pair && window.__TS2.D.pair.pr.rel, window.__TS2.D.pair && window.__TS2.D.pair.words.topic[1]])"), errs[:3]); await b.close()
asyncio.run(main())
