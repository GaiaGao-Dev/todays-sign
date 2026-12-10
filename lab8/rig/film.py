import asyncio, pathlib, sys, io
from playwright.async_api import async_playwright
from PIL import Image
URL = pathlib.Path('/home/claude/rig/site/index.html').as_uri(); OUT = pathlib.Path('/home/claude/rig/film'); OUT.mkdir(exist_ok=True); FPS = 30
PLAN = [(1.6, ''), (4.4, 'g'), (4.2, 't'), (5.2, 'm'), (4.4, 'h')]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': 400, 'height': 780}, device_scale_factor=1.5); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await page.goto(URL); await page.wait_for_function('window.__ready', timeout=20000); await page.evaluate('window.__HOLD = true'); await page.wait_for_timeout(200); n = 0; t = 5000.0
        for dur, k in PLAN:
            if k: await page.evaluate("([k, ms]) => { const b = [...document.querySelectorAll('button')].find(q => q.dataset.k === k); document.getElementById('say').textContent = ({g:'今天这张脸不拍可惜了呀。拍一张，存着。',t:'头发不听话就多弄十分钟。迟到就迟到嘛。',m:'反正今天没人看。头不洗了，帽子一扣就走。',h:'这就对了呀。镜子多照一会儿，我不催你。'})[k]; [...document.querySelectorAll('button')].forEach(q => q.classList.toggle('on', q === b)); window.__react(k, ms); }", [k, t])
            for f in range(int(dur * FPS)):
                await page.evaluate("(ms) => window.__draw(ms)", t); png = await page.screenshot(); Image.open(io.BytesIO(png)).convert('RGB').resize((400, 780), Image.LANCZOS).save(OUT / ('f%04d.png' % n)); n += 1; t += 1000 / FPS
        print('frames', n, 'errors', errs[:3]); await b.close()
asyncio.run(main())
