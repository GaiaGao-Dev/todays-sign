#!/usr/bin/env python3
"""The door in the middle of the wheel: its opening, and the one on duty answering four houses. Exact frames. python3 niche.py <lang> <out prefix> [now iso] [birth]"""
import asyncio, json, pathlib, sys, math
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); LANG = sys.argv[1] if len(sys.argv) > 1 else 'zh'; OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/bead/ni'; NOW = sys.argv[3] if len(sys.argv) > 3 else '2026-12-09T19:30:00'; BIRTH = sys.argv[4] if len(sys.argv) > 4 else '1995-06-15'
ST = {'lang': LANG, 'birth': BIRTH, 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
XY = """(a) => { const T = window.__TS2, V = T.V, c = document.getElementById('sky'), K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: V.pos, peek: 0 }, 0), k = sl.w / K.W, p = Sc.beadXY(a === null ? V.bead.a : a), r = c.getBoundingClientRect(); return [r.left + sl.x + p[0] * k, r.top + sl.y + p[1] * k, V.bead.a]; }"""
EV = """([type, x, y]) => { document.getElementById('sky').dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 9, pointerType: 'touch', isPrimary: true, bubbles: true })); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []; shots = []; notes = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % (NOW, json.dumps(json.dumps(ST))))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(600)
        except Exception as e: print('no entrance', str(e)[:60])
        try: await page.wait_for_function("window.TSGuardian.sheet('fx-door-frame') && window.TSGuardian.sheet('fx-door-leaves') && window.__TS2.D.bead.guard && window.TSGuardian.plain(window.__TS2.D.bead.guard.who)", timeout=15000)
        except Exception as e: print('door not loaded', str(e)[:80])
        async def shot(t):
            await page.evaluate("window.__TS2.drawAt(%f)" % t); f = '%s-%02d.png' % (OUT, len(shots)); await page.screenshot(path=f); shots.append(f)
        x, y, a0 = await page.evaluate(XY, None); await page.evaluate(EV, ['pointerdown', x, y]); await page.wait_for_timeout(90)
        n = await page.evaluate("window.__TS2.V.bead.niche"); print('niche', json.dumps(n)); await page.evaluate("window.__TS_HOLD = true")
        if n:
            for dt in [0.14, 0.26, 0.55, 0.9, 1.4, 2.3]: await shot(n['t0'] + dt)
        houses = await page.evaluate("window.__TS2.D.bead.list.slice(1).map(x => [x.house, x.rel === 'same' ? 'h' : x.tone])"); print(houses); want = {}; 
        for h, tone in houses:
            if tone not in want and tone != 'h': want[tone] = h
        home = [h for h, tone in houses if tone == 'h'][0]; a = a0
        for tone in ['t', 'g', 'm']:
            steps = (want[tone] - home) % 12; target = a0 - steps * math.pi / 6  # houses run counter-clockwise on the wheel
            await page.evaluate("window.__TS_HOLD = false")
            while abs(a - target) > 1e-6:
                a = max(target, a - math.pi / 24) if target < a else min(target, a + math.pi / 24); xx, yy, _ = await page.evaluate(XY, a); await page.evaluate(EV, ['pointermove', xx, yy]); await page.wait_for_timeout(45)
            await page.wait_for_timeout(1250); info = await page.evaluate("(() => { const s = window.__TS2.V.bead.say, n = window.__TS2.V.bead.niche; return { l1: s && s.l1, tone: s && s.tone, roast: s && s.roast, t0: s && s.t0, niche: n }; })()"); notes.append(info); print(tone, json.dumps(info, ensure_ascii=False)[:200])
            await page.evaluate("window.__TS_HOLD = true"); 
            for dt in (0.44, 0.81, 1.19, 1.69): await shot(info['t0'] + dt)
            home = want[tone]; a0 = a
        print('errors:', errs[:6]); await b.close()
    tiles = [Image.open(f).resize((390, 844), Image.LANCZOS).crop((0, 40, 390, 640)) for f in shots]
    for k in range(0, len(tiles), 6):
        row = tiles[k:k + 6]; sheet = Image.new('RGB', (len(row) * 394 - 4, 600), (8, 8, 10))
        for i, t in enumerate(row): sheet.paste(t, (i * 394, 0))
        sheet.save('%s-sheet%d.png' % (OUT, k // 6)); print('sheet', sheet.size)
asyncio.run(main())
