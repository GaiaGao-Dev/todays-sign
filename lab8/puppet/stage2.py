#!/usr/bin/env python3
"""stage2.py out.png [house] [t]: the theatre in the real card, one frame (page clock held)."""
import asyncio, json, pathlib, sys, io
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs/index.html').as_uri(); OUT = sys.argv[1]; HOUSE = int(sys.argv[2]) if len(sys.argv) > 2 else 11; TT = float(sys.argv[3]) if len(sys.argv) > 3 else 3.0
ST = {'lang': 'zh', 'birth': '1995-06-10', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
DRAW = """([t, a, niche]) => { const T = window.__TS2, st = T.state(t), g = T.D.bead.guard, C = window.TSEngine.GUARD_COLOR[g.who];
  const bead = Object.assign({}, st.bead, { a: a, say: null, niche: Object.assign({ out: null, who: g.who, rgb: C ? C[2] : [200, 200, 220] }, niche) }); T.drawAt(t, { bead: bead, duty: null }); return g.who; }"""
BOX = """() => { const T = window.__TS2, K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: T.V.pos, peek: 0 }, 0), k = sl.w / K.W, c = document.getElementById('sky').getBoundingClientRect(); return [c.left + sl.x + K.CX * k, c.top + sl.y + K.CY * k, K.RCORE * k, c.left + sl.x, c.top + sl.y, sl.w, sl.h]; }"""
ANG = {0: 0, 1: 3.14, 2: 2.6, 3: 2.1, 4: 1.57, 5: 1.05, 6: 0.52, 7: 0, 8: -0.52, 9: -1.05, 10: -1.57, 11: -2.1, 12: -2.6}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:400])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(1200)
        except Exception as e: print('no entrance', str(e)[:60])
        await page.evaluate("window.__TS_HOLD = true"); box = await page.evaluate(BOX); cx, cy, R = box[:3]; T0 = 20.0
        t0 = await page.evaluate("performance.now()"); await page.evaluate(DRAW, [T0 + TT, ANG[HOUSE], {'t0': T0, 't1': T0, 'house': HOUSE, 'tone': 'm'}]); t1 = await page.evaluate("performance.now()")
        await page.evaluate(DRAW, [T0 + TT + 0.5, ANG[HOUSE], {'t0': T0, 't1': T0, 'house': HOUSE, 'tone': 'm'}]); t2 = await page.evaluate("performance.now()")
        clip = {'x': cx - R * 1.3, 'y': cy - R * 1.3, 'width': R * 2.6, 'height': R * 2.6}; im = Image.open(io.BytesIO(await page.screenshot(clip=clip))).convert('RGB'); im.save(OUT); print(OUT, im.size, 'first frame %.0f ms, next %.0f ms' % (t1 - t0, t2 - t1), 'errors:', errs[:4])
        await b.close()
asyncio.run(main())
