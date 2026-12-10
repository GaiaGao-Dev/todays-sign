#!/usr/bin/env python3
"""The bead taken round the wheel, a house at a time, played in real time: what each reading looks like on the card. python3 read.py <lang> <out prefix> [mood]"""
import asyncio, json, pathlib, sys, math
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri()
LANG = sys.argv[1] if len(sys.argv) > 1 else 'zh'; OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/bead/r'; W = 390; NOW = sys.argv[3] if len(sys.argv) > 3 else '2026-12-09T19:30:00'
ST = {'lang': LANG, 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True}
XY = """(a) => { const T = window.__TS2, V = T.V, c = document.getElementById('sky'), K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: V.pos, peek: 0 }, 0), k = sl.w / K.W, p = Sc.beadXY(a === null ? V.bead.a : a), r = c.getBoundingClientRect(); return [r.left + sl.x + p[0] * k, r.top + sl.y + p[1] * k, V.bead.a]; }"""
EV = """([type, x, y]) => { document.getElementById('sky').dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 9, pointerType: 'touch', isPrimary: true, bubbles: true })); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': W, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []; shots = []
        page.on('pageerror', lambda e: errs.append(str(e))); page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('" + NOW + "').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000); await page.wait_for_timeout(4200)
        try: await page.wait_for_function("window.TSGuardian && window.TSGuardian.sheet('moon')", timeout=15000)
        except Exception as e: print('picture not loaded', str(e)[:80])
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(700)
        except Exception as e: print('no entrance', str(e)[:60])
        x, y, a0 = await page.evaluate(XY, None); await page.evaluate(EV, ['pointerdown', x, y]); await page.wait_for_timeout(500)
        for i in range(12):
            a = a0 + i * math.pi / 6
            for s in range(1, 5):
                x, y, _ = await page.evaluate(XY, a - math.pi / 6 + s * math.pi / 24); await page.evaluate(EV, ['pointermove', x, y]); await page.wait_for_timeout(40)
            await page.wait_for_timeout(1300)
            info = await page.evaluate("(() => { const s = window.__TS2.V.bead.say; return s ? [s.l1, (s.body || []).join(' / '), s.roast || s.l2 || ''] : null; })()"); print(i, json.dumps(info, ensure_ascii=False))
            f = '%s-%02d.png' % (OUT, i); await page.screenshot(path=f); shots.append(f)
        print('errors:', errs[:6]); await b.close()
    tiles = [Image.open(f).resize((W, 844), Image.LANCZOS) for f in shots]
    for k in range(2):
        sheet = Image.new('RGB', (6 * (W + 4), 844), (8, 8, 10))
        for i, t in enumerate(tiles[k * 6:k * 6 + 6]): sheet.paste(t, (i * (W + 4), 0))
        sheet.save('%s-sheet%d.png' % (OUT, k)); print('sheet', sheet.size)
asyncio.run(main())
