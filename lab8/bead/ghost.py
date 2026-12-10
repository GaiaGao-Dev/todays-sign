#!/usr/bin/env python3
"""The guardian coming out of the bead: exact frames with the clock stopped. python3 ghost.py <lang> <out prefix> [angle]"""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri()
LANG = sys.argv[1] if len(sys.argv) > 1 else 'zh'; OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/bead/g'; ANGLES = [float(x) for x in sys.argv[3].split(',')] if len(sys.argv) > 3 else []
ST = {'lang': LANG, 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True}
DOWN = """(() => { const T = window.__TS2, V = T.V, c = document.getElementById('sky'), K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: V.pos, peek: 0 }, 0), k = sl.w / K.W, p = Sc.beadXY(V.bead.a), r = c.getBoundingClientRect(), x = r.left + sl.x + p[0] * k, y = r.top + sl.y + p[1] * k;
  c.dispatchEvent(new PointerEvent('pointerdown', { clientX: x, clientY: y, pointerId: 9, pointerType: 'touch', isPrimary: true, bubbles: true })); return [x, y]; })()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []; shots = []
        page.on('pageerror', lambda e: errs.append(str(e))); page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000); await page.wait_for_timeout(4200)
        try: await page.wait_for_function("window.TSGuardian && window.TSGuardian.sheet('moon')", timeout=15000)
        except Exception as e: print('picture not loaded', str(e)[:80])
        print('down at', await page.evaluate(DOWN)); await page.wait_for_timeout(700)
        info = await page.evaluate("(() => { const s = window.__TS2.V.bead.say; return s ? { fig: s.fig, t0: s.t0, l1: s.l1, body: s.body, grab: s.grab } : null; })()"); print(json.dumps(info, ensure_ascii=False))
        if info:
            await page.evaluate("window.__TS_HOLD = true")
            for dt in ([2.2] if ANGLES else [0.1, 0.2, 0.26, 0.45, 0.9, 2.2]):
                await page.evaluate("window.__TS2.drawAt(%f)" % (info['t0'] + dt)); f = '%s-%02d.png' % (OUT, len(shots)); await page.screenshot(path=f); shots.append(f)
            for an in ANGLES:
                await page.evaluate("window.__TS2.V.bead.a = %f" % an); await page.evaluate("window.__TS2.drawAt(%f)" % (info['t0'] + 2.2)); f = '%s-%02d.png' % (OUT, len(shots)); await page.screenshot(path=f); shots.append(f)
        print('errors:', errs[:6]); await b.close()
    if shots:
        tiles = [Image.open(f).resize((390, 844), Image.LANCZOS) for f in shots]; sheet = Image.new('RGB', (len(tiles) * 394, 844), (8, 8, 10))
        for i, t in enumerate(tiles): sheet.paste(t, (i * 394, 0))
        sheet.save(OUT + '-sheet.png'); sheet.resize((1576, 563), Image.LANCZOS).save(OUT + '-s.png'); print('sheet', sheet.size)
asyncio.run(main())
