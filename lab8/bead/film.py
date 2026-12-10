#!/usr/bin/env python3
"""A short film of the puppet play, a picture for each pose (eight to the second): the door opens, then four houses. python3 film.py <out dir> [who]"""
import asyncio, json, pathlib, sys, math, io
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True); WHO = sys.argv[2] if len(sys.argv) > 2 else '-'
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
DRAW = """([t, a, house, tone, who, t0, t1]) => { const T = window.__TS2, st = T.state(t), g = T.D.bead.guard, w = who === '-' ? g.who : who, C = window.TSEngine.GUARD_COLOR[w];
  const bead = Object.assign({}, st.bead, { a: a, say: null, niche: { t0: t0, out: null, who: w, tone: tone, t1: t1, rgb: C ? C[2] : [200, 200, 220], house: house } }); T.drawAt(t, { bead: bead, duty: null }); return w; }"""
BOX = """() => { const T = window.__TS2, K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: T.V.pos, peek: 0 }, 0), k = sl.w / K.W, c = document.getElementById('sky').getBoundingClientRect(); return [c.left + sl.x + K.CX * k, c.top + sl.y + K.CY * k, K.RCORE * k]; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(600)
        except Exception as e: print('no entrance', str(e)[:60])
        await page.evaluate("(w) => { if (w !== '-') window.TSGuardian.want(w); }", WHO)
        await page.wait_for_function("(w) => { const T = window.TSGuardian, g = window.__TS2.D.bead.guard; return T.sheet('fx-door-frame') && T.sheet('fx-door-leaves') && T.sheet('fx-props') && T.plain(w === '-' ? g.who : w); }", arg=WHO, timeout=20000)
        await page.evaluate("window.__TS_HOLD = true"); cx, cy, R = await page.evaluate(BOX); clip = {'x': cx - R * 1.42, 'y': cy - R * 1.3, 'width': R * 2.84, 'height': R * 2.72}; n = 0; T0 = 10.0
        async def snap(t, a, house, tone, t1):
            nonlocal n; await page.evaluate(DRAW, [t, a, house, tone, WHO, T0, t1]); png = await page.screenshot(clip=clip); Image.open(io.BytesIO(png)).convert('RGB').resize((456, 436), Image.LANCZOS).save(OUT / ('f%03d.png' % n)); n += 1
        plan = [(1, 't', -0.45), (3, 'g', -0.2), (9, 'm', 0.3), (10, 'h', math.pi + 0.5)]  # the mirror struck; the letter welcomed; the ship ignored; the crown kept
        t = T0; 
        for f in range(7): await snap(T0 + 0.02 + f / 8, plan[0][2], plan[0][0], plan[0][1], T0)  # the door
        t1 = T0
        for k, (house, tone, a) in enumerate(plan):
            base = t1 if k else T0 + 0.72 - 0.0  # the first act waits for the door
            for f in range(22): await snap((T0 + 0.72 if k == 0 else t1) + (f + 0.5) / 8, a, house, tone, t1)
            t1 = (T0 + 0.72 if k == 0 else t1) + 22 / 8
        print('frames', n, 'errors', errs[:4]); await b.close()
asyncio.run(main())
