#!/usr/bin/env python3
"""rigkeys.py <out prefix> <tone> <h,h,h,h> [d,d,...] : for each of these houses, a row of chosen drawings of its action (bare), cropped to her."""
import asyncio, json, pathlib, sys, io, base64, os
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); OUT = sys.argv[1]; TONE = sys.argv[2]; HS = [int(x) for x in sys.argv[3].split(',')]; DS = [float(x) for x in (sys.argv[4] if len(sys.argv) > 4 else '0,4,8,11,14,17,20,23').split(',')]
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
def font(sz):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',):
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); localStorage.setItem('todays-sign-v5', %s);" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.TSRig', timeout=30000); await page.evaluate("window.TSRig.want('venus')"); await page.wait_for_function("window.TSRig.ready('venus')", timeout=20000)
        tw, th = 280, 400; sheet = Image.new('RGB', (len(DS) * (tw + 4) + 4, len(HS) * (th + 4) + 4), (14, 12, 18)); d = ImageDraw.Draw(sheet); f = font(22)
        for r, h in enumerate(HS):
            urls = await page.evaluate("""([house, tone, fs]) => { const R = window.TSRig; return fs.map(f => R.frame('venus', 100 + f / R.DPS, house ? { house: house, tone: tone, t1: 100, toward: 1, bare: true } : { e0: 100, bare: true }).cv.toDataURL('image/png')); }""", [h, TONE, DS])
            for c, u in enumerate(urls):
                im = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA'); bg = Image.new('RGBA', im.size, (26, 22, 32, 255)); bg.alpha_composite(im); x, y = 4 + c * (tw + 4), 4 + r * (th + 4)
                sheet.paste(bg.convert('RGB').crop((40, 80, 600, 880)).resize((tw, th), Image.LANCZOS), (x, y)); d.text((x + 8, y + 6), ('%d' % h if h else 'in') + ' · ' + ('%g' % (DS[c] + 1)), fill=(232, 196, 122), font=f)
        sheet.save(OUT + '.png'); print(OUT + '.png', sheet.size, errs[:3]); await b.close()
asyncio.run(main())
