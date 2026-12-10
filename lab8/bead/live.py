#!/usr/bin/env python3
"""The living figure, exact moments. python3 live.py <out prefix> <who|-> <house> <tone> <t,t,t,...> [tile width] : seconds after the house's reading begins."""
import asyncio, json, pathlib, sys, io
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); OUT = sys.argv[1]; WHO = sys.argv[2]; HOUSE = int(sys.argv[3]); TONE = sys.argv[4]; TS = [float(x) for x in sys.argv[5].split(',')]; TW = int(sys.argv[6]) if len(sys.argv) > 6 else 480
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
DRAW = """([t, a, house, tone, who, t1]) => { const T = window.__TS2, st = T.state(t), g = T.D.bead.guard, w = who === '-' ? g.who : who, C = window.TSEngine.GUARD_COLOR[w];
  const bead = Object.assign({}, st.bead, { a: a, say: null, niche: { t0: 0, out: null, who: w, tone: tone, t1: t1, rgb: C ? C[2] : [200, 200, 220], house: house } }); T.drawAt(t, { bead: bead, duty: null }); return w; }"""
BOX = """() => { const T = window.__TS2, K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: T.V.pos, peek: 0 }, 0), k = sl.w / K.W, c = document.getElementById('sky').getBoundingClientRect(); return [c.left + sl.x + K.CX * k, c.top + sl.y + K.CY * k, K.RCORE * k]; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(600)
        except Exception as e: print('no entrance', str(e)[:60])
        await page.evaluate("(w) => { if (w !== '-') window.TSGuardian.want(w); }", WHO)
        await page.wait_for_function("(w) => { const T = window.TSGuardian, g = window.__TS2.D.bead.guard; return T.sheet('fx-door-frame') && T.sheet('fx-door-leaves') && T.sheet('fx-props') && T.plain(w === '-' ? g.who : w); }", arg=WHO, timeout=20000)
        await page.evaluate("window.__TS_HOLD = true"); cx, cy, R = await page.evaluate(BOX); clip = {'x': cx - R * 1.36, 'y': cy - R * 1.2, 'width': R * 2.72, 'height': R * 2.5}; T1 = 20.0; tiles = []
        for t in TS:
            await page.evaluate(DRAW, [T1 + t, -0.45, HOUSE, TONE, WHO, T1]); tiles.append(Image.open(io.BytesIO(await page.screenshot(clip=clip))).convert('RGB'))
        th = round(TW * tiles[0].height / tiles[0].width); sheet = Image.new('RGB', (len(tiles) * (TW + 3) - 3, th), (8, 8, 10))
        for i, im in enumerate(tiles): sheet.paste(im.resize((TW, th), Image.LANCZOS), (i * (TW + 3), 0))
        sheet.save(OUT + '.png'); print(OUT + '.png', sheet.size, 'errors:', errs[:4]); await b.close()
asyncio.run(main())
