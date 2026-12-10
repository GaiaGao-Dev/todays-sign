#!/usr/bin/env python3
"""The card for two in the real page: someone is added in what the page keeps, the bead is dragged to the seventh house. python3 pair-live.py <prefix> <now iso> [lang]"""
import asyncio, json, pathlib, sys, math
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); OUT = sys.argv[1]; NOW = sys.argv[2]; LANG = sys.argv[3] if len(sys.argv) > 3 else 'zh'
ST = {'lang': LANG, 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x', 'pair': {'name': 'Jay', 'birth': '1993-02-08'}}
XY = """(a) => { const T = window.__TS2, V = T.V, c = document.getElementById('sky'), K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: V.pos, peek: 0 }, 0), k = sl.w / K.W, p = Sc.beadXY(a === null ? V.bead.a : a), r = c.getBoundingClientRect(); return [r.left + sl.x + p[0] * k, r.top + sl.y + p[1] * k, V.bead.a]; }"""
EV = """([type, x, y]) => { document.getElementById('sky').dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 9, pointerType: 'touch', isPrimary: true, bubbles: true })); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []; shots = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % (NOW, json.dumps(json.dumps(ST))))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(600)
        except Exception as e: print('no entrance', str(e)[:60])
        info = await page.evaluate("(() => { const D = window.__TS2.D; return D.pair ? { name: D.pair.name, a: D.pair.pr.a.who, b: D.pair.pr.b.who, rel: D.pair.pr.rel, lead: D.pair.pr.lead } : null; })()"); print(json.dumps(info, ensure_ascii=False))
        await page.wait_for_function("(() => { const T = window.TSGuardian, D = window.__TS2.D; return T.sheet('fx-door-frame') && T.sheet('fx-door-leaves') && T.plain(D.bead.guard.who) && T.plain(D.pair.pr.b.who); })()", timeout=20000)
        x, y, a0 = await page.evaluate(XY, None); await page.evaluate(EV, ['pointerdown', x, y]); await page.wait_for_timeout(120)
        houses = await page.evaluate("window.__TS2.D.bead.list.slice(1).map(x => [x.house, x.rel === 'same' ? 'h' : x.tone])"); home = [h for h, tone in houses if tone == 'h'][0]; steps = (7 - home) % 12; target = a0 - steps * math.pi / 6; a = a0
        while abs(a - target) > 1e-6:
            a = max(target, a - math.pi / 24) if target < a else min(target, a + math.pi / 24); xx, yy, _ = await page.evaluate(XY, a); await page.evaluate(EV, ['pointermove', xx, yy]); await page.wait_for_timeout(45)
        await page.wait_for_timeout(1300); say = await page.evaluate("(() => { const s = window.__TS2.V.bead.say, n = window.__TS2.V.bead.niche; return { l1: s && s.l1, body: s && s.body, roast: s && s.roast, l3: s && s.l3, t0: s && s.t0, pair: n && n.pair, t1: n && n.t1 }; })()"); print(json.dumps(say, ensure_ascii=False)[:420])
        await page.evaluate("window.__TS_HOLD = true")
        for f in (1, 4, 7, 9, 11, 14, 17, 20):
            await page.evaluate("window.__TS2.drawAt(%f)" % (say['t0'] + (f + 0.5) / 8)); fn = '%s-%02d.png' % (OUT, len(shots)); await page.screenshot(path=fn, clip={'x': 0, 'y': 40, 'width': 390, 'height': 560}); shots.append(fn)
        print('errors:', errs[:6]); await b.close()
    tiles = [Image.open(f).resize((390, 560), Image.LANCZOS) for f in shots]; sheet = Image.new('RGB', (len(tiles) * 394 - 4, 560), (8, 8, 10))
    for i, t in enumerate(tiles): sheet.paste(t, (i * 394, 0))
    sheet = sheet.resize((sheet.width * 5 // 8, 350), Image.LANCZOS); sheet.save(OUT + '-sheet.png'); print(sheet.size)
asyncio.run(main())
