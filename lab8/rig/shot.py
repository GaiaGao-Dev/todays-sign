import asyncio, pathlib, sys, io
from playwright.async_api import async_playwright
from PIL import Image
URL = pathlib.Path('/home/claude/rig/site/index.html').as_uri()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': 430, 'height': 900}, device_scale_factor=2); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type in ('error', 'warning') else None)
        await page.goto(URL); await page.wait_for_function('window.__ready', timeout=20000); await page.evaluate('window.__HOLD = true'); await page.wait_for_timeout(200)
        tiles = []
        for k, ms in [('', 3000), ('g', 4100), ('t', 4000), ('m', 5300), ('h', 3700)]:
            await page.evaluate("([k, ms]) => { window.__react(k, 2000); window.__draw(ms); }", [k, ms]); await page.wait_for_timeout(120); tiles.append(Image.open(io.BytesIO(await page.screenshot())).convert('RGB'))
        w, h = tiles[0].size; out = Image.new('RGB', (len(tiles) * (w // 2 + 4) - 4, h // 2), (0, 0, 0))
        for i, t in enumerate(tiles): out.paste(t.resize((w // 2, h // 2), Image.LANCZOS), (i * (w // 2 + 4), 0))
        out.save('/home/claude/rig/shot.png'); print(out.size, 'errors', errs[:5]); await b.close()
asyncio.run(main())
