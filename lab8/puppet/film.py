#!/usr/bin/env python3
"""film.py <dir> <fps> <seconds> <house[tone]@sec,...> [birth] [scale]: every frame of the paper theatre in the real card, the page's clock held.
The plan says which house the bead is at from which second (0 = none), with the day's standing of that house after the number: g well, t badly,
m nobody home, h the Moon in it (m if left out). Example: film.py /tmp/f 12 8 0@0,5g@1.5,9t@4,1@6"""
import asyncio, json, pathlib, sys, os, re
from playwright.async_api import async_playwright
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs/index.html').as_uri(); OUT = sys.argv[1]; FPS = int(sys.argv[2]); SECS = float(sys.argv[3])
PLAN = [(int(re.match(r'\d+', x).group()), (re.sub(r'[\d.@]', '', x.split('@')[0]) or 'm'), float(x.split('@')[1])) for x in sys.argv[4].split(',')]
BIRTH = sys.argv[5] if len(sys.argv) > 5 else '1995-06-10'; DSF = float(sys.argv[6]) if len(sys.argv) > 6 else 3
ST = {'lang': 'zh', 'birth': BIRTH, 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
DRAW = """([t, a, niche]) => { const T = window.__TS2, st = T.state(t), g = T.D.bead.guard, C = window.TSEngine.GUARD_COLOR[g.who];
  const bead = Object.assign({}, st.bead, { a: a, say: null, niche: Object.assign({ out: null, who: g.who, rgb: C ? C[2] : [200, 200, 220] }, niche) }); T.drawAt(t, { bead: bead, duty: null }); return g.who; }"""
BOX = """() => { const T = window.__TS2, K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: T.V.pos, peek: 0 }, 0), k = sl.w / K.W, c = document.getElementById('sky').getBoundingClientRect(); return [c.left + sl.x + K.CX * k, c.top + sl.y + K.CY * k, K.RCORE * k]; }"""
ANG = {0: 0, 1: 3.14, 2: 2.6, 3: 2.1, 4: 1.57, 5: 1.05, 6: 0.52, 7: 0, 8: -0.52, 9: -1.05, 10: -1.57, 11: -2.1, 12: -2.6}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=DSF, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:400])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(1200)
        except Exception as e: print('no entrance', str(e)[:60])
        await page.evaluate("window.__TS_HOLD = true"); cx, cy, R = await page.evaluate(BOX); T0 = 20.0; os.makedirs(OUT, exist_ok=True); clip = {'x': cx - R * 1.34, 'y': cy - R * 1.34, 'width': R * 2.68, 'height': R * 2.68}
        for i in range(int(round(SECS * FPS))):
            t = i / FPS; cur = None; prv = None
            for (h, tone, at) in PLAN:
                if t >= at - 1e-9: prv = cur; cur = (h, tone, at)
            if cur is None: nic = {'t0': T0, 't1': T0, 'house': 0, 'tone': 'm'}; a = ANG[PLAN[0][0]]
            else:
                nic = {'t0': T0, 't1': T0 + cur[2], 'house': cur[0], 'tone': cur[1]}; a = ANG[cur[0]]
                if prv: nic['p0'] = {'house': prv[0], 'tone': prv[1], 't1': T0 + prv[2], 'sg': 1}
            await page.evaluate(DRAW, [T0 + t, a, nic]); await page.screenshot(path='%s/f%04d.png' % (OUT, i), clip=clip)
        cost = await page.evaluate("(() => { const P = window.TSPuppet; let n = 0, t0 = performance.now(); const c = document.createElement('canvas').getContext('2d'); for (let i = 0; i < 24; i++) { P.draw(c, 'venus', 0, 0, 100, 30 + i / 12, {}); n++; } return (performance.now() - t0) / n; })()")
        print(OUT, int(round(SECS * FPS)), 'frames; putting her together once: %.1f ms' % cost, 'errors:', errs[:4]); await b.close()
asyncio.run(main())
