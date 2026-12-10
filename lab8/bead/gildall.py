import asyncio, json, pathlib, io, base64
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); NAMES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files']); ctx = await b.new_context(viewport={'width': 390, 'height': 844}); page = await ctx.new_page()
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); localStorage.setItem('todays-sign-v5', %s);" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.TSGuardian && window.TSPaint && window.TSPaint.mat', timeout=30000); await page.wait_for_timeout(1500)
        await page.evaluate("(ns) => ns.forEach(n => window.TSGuardian.want(n))", NAMES); await page.wait_for_function("(ns) => ns.every(n => window.TSGuardian.plain(n))", arg=NAMES, timeout=40000)
        urls = await page.evaluate("(ns) => ns.map(n => { const c = window.TSGuardian.plain(n), d = document.createElement('canvas'); d.width = 384; d.height = 576; d.getContext('2d').drawImage(c, 0, 0, 384, 576); return d.toDataURL('image/png'); })", NAMES)
        out = Image.new('RGB', (5 * 388 + 4, 2 * 580 + 4), (24, 12, 18))
        for i, u in enumerate(urls): im = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'); bg = Image.new('RGBA', im.size, (40, 14, 22, 255)); bg.alpha_composite(im); out.paste(bg.convert('RGB'), (4 + (i % 5) * 388, 4 + (i // 5) * 580))
        out.save('/tmp/bead/gild-all.jpg', quality=88); print(out.size); await b.close()
asyncio.run(main())
