#!/usr/bin/env python3
"""The card for two, exact poses: python3 pair.py <out prefix> <date iso> sheet|film [--reduced]. A made-up pair: the page's sample person and Jay (1993-02-08)."""
import asyncio, json, pathlib, sys, io
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); OUT = sys.argv[1]; NOW = sys.argv[2]; WHAT = sys.argv[3] if len(sys.argv) > 3 else 'sheet'; RED = '--reduced' in sys.argv
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
SETUP = """() => { const E = window.TSEngine, T = window.__TS2, A = T.D.person, B = E.person(1993, 2, 8), na = E.planets(E.jdn(1995, 6, 15) - 0.5 + (8.5 - 8) / 24), pr = E.pairOfDay(A, B, T.D.ctx, na), w = E.pairWords(pr, ['Jay', 'Jay']);
  window.TSGuardian.want(pr.a.who); window.TSGuardian.want(pr.b.who); window.__PAIR = { pr: pr, w: w }; return { a: pr.a.who, b: pr.b.who, rel: pr.rel, lead: pr.lead, house: pr.house, words: [w.rel[1], w.topic[1], w.lead[1]], page: T.D.bead.guard.who }; }"""
DRAW = """([t, t1]) => { const E = window.TSEngine, T = window.__TS2, st = T.state(t), P = window.__PAIR, pr = P.pr, w = P.w, C = E.GUARD_COLOR;
  const say = { l1: '你 × Jay · 今天', body: [w.rel[1]], roast: w.topic[1], l3: w.lead[1], fig: pr.a.who, tone: null, house: 0, t0: t1 - 4, out: null, grab: true, card: 0 };
  const bead = Object.assign({}, st.bead, { say: say, niche: { t0: 0, out: null, who: pr.a.who, tone: 'm', t1: t1, rgb: C[pr.a.who][2], house: 0, pair: { who: pr.b.who, rgb: C[pr.b.who][2], rel: pr.rel, lead: pr.lead } } }); T.drawAt(t, { bead: bead, duty: null }); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True, reduced_motion='reduce' if RED else 'no-preference'); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await page.add_init_script("window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % (NOW, json.dumps(json.dumps(ST))))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(600)
        except Exception as e: print('no entrance', str(e)[:60])
        info = await page.evaluate(SETUP); print(json.dumps(info, ensure_ascii=False))
        await page.wait_for_function("(() => { const T = window.TSGuardian, P = window.__PAIR.pr; return T.sheet('fx-door-frame') && T.sheet('fx-door-leaves') && T.plain(P.a.who) && T.plain(P.b.who); })()", timeout=20000)
        await page.evaluate("window.__TS_HOLD = true"); T1 = 10.0; clip = {'x': 0, 'y': 56, 'width': 390, 'height': 520}
        async def pose(f):
            await page.evaluate(DRAW, [T1 + (f + 0.5) / 8, T1]); return Image.open(io.BytesIO(await page.screenshot(clip=clip))).convert('RGB')
        if WHAT == 'sheet':
            fr = [0, 2, 4, 6, 8, 9, 10, 11, 13, 15, 17, 20]; tw, th = 300, 400; tiles = [await pose(f) for f in fr]; sheet = Image.new('RGB', (len(tiles) * (tw + 3) - 3, th), (8, 8, 10))
            for i, im in enumerate(tiles): sheet.paste(im.resize((tw, th), Image.LANCZOS), (i * (tw + 3), 0))
            sheet.save(OUT + '.png'); print(OUT + '.png', sheet.size)
        else:
            d = pathlib.Path(OUT); d.mkdir(parents=True, exist_ok=True)
            for f in range(30): (await pose(f)).resize((390, 520), Image.LANCZOS).save(d / ('f%03d.png' % f))
            print('frames', 30)
        print('errors:', errs[:5]); await b.close()
asyncio.run(main())
