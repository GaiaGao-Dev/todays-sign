#!/usr/bin/env python3
"""The puppet play in the doorway, exact poses. python3 puppet.py <out prefix> <who|-> acts|verdicts|mirror|one:<house>:<tone> [--reduced]
acts: every house's act (12 rows of 8 poses). verdicts: the four answers, with three different props. mirror: the bead on the left."""
import asyncio, json, pathlib, sys, math
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); OUT = sys.argv[1]; WHO = sys.argv[2] if len(sys.argv) > 2 else '-'; WHAT = sys.argv[3] if len(sys.argv) > 3 else 'acts'; RED = '--reduced' in sys.argv
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
DRAW = """([t, a, house, tone, who, t1]) => { const T = window.__TS2, st = T.state(t), g = T.D.bead.guard, w = who === '-' ? g.who : who, C = window.TSEngine.GUARD_COLOR[w]; window.TSGuardian.want(w);
  const bead = Object.assign({}, st.bead, { a: a, say: null, niche: { t0: 0, out: null, who: w, tone: tone, t1: t1, rgb: C ? C[2] : [200, 200, 220], house: house } }); T.drawAt(t, { bead: bead, duty: null }); return w; }"""
BOX = """() => { const T = window.__TS2, K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: T.V.pos, peek: 0 }, 0), k = sl.w / K.W, c = document.getElementById('sky').getBoundingClientRect(); return [c.left + sl.x + K.CX * k, c.top + sl.y + K.CY * k, K.RCORE * k]; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True, reduced_motion='reduce' if RED else 'no-preference'); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(600)
        except Exception as e: print('no entrance', str(e)[:60])
        await page.evaluate("(w) => { if (w !== '-') window.TSGuardian.want(w); }", WHO)
        await page.wait_for_function("(w) => { const T = window.TSGuardian, g = window.__TS2.D.bead.guard; return T.sheet('fx-door-frame') && T.sheet('fx-door-leaves') && T.sheet('fx-props') && T.plain(w === '-' ? g.who : w); }", arg=WHO, timeout=20000)
        await page.evaluate("window.__TS_HOLD = true"); cx, cy, R = await page.evaluate(BOX); meta = await page.evaluate("(w) => { const m = window.TSGuardian.meta(w === '-' ? window.__TS2.D.bead.guard.who : w); return m ? [!!m.mask, m.pts.length] : null; }", WHO); print('centre', round(cx), round(cy), 'R', round(R, 1), 'meta', meta)
        box = (int((cx - R * 1.36) * 2), int((cy - R * 1.2) * 2), int((cx + R * 1.36) * 2), int((cy + R * 1.3) * 2)); T1 = 10.0
        async def pose(house, tone, f, a=-0.45):
            t = T1 + (f + 0.5) / 8; w = await page.evaluate(DRAW, [t, a, house, tone, WHO, T1]); png = await page.screenshot(clip={'x': box[0] / 2, 'y': box[1] / 2, 'width': (box[2] - box[0]) / 2, 'height': (box[3] - box[1]) / 2}); import io; return Image.open(io.BytesIO(png)).convert('RGB')
        rows = []
        if WHAT == 'acts': rows = [[(h, 'g', f, -0.45) for f in range(8)] for h in range(1, 13)]
        elif WHAT == 'verdicts': rows = [[(h, tone, f, -0.45) for f in range(8, 16)] for tone in 'gtmh' for h in (2,)] + [[(h, tone, f, -0.45) for f in range(8, 16)] for tone in 'gtmh' for h in (10,)] + [[(9, tone, f, -0.45) for f in range(8, 16)] for tone in 'tmh']
        elif WHAT == 'mirror': rows = [[(h, tone, f, math.pi + 0.5) for f in (0, 1, 2, 4, 6, 9, 11, 14)] for h, tone in ((1, 'g'), (5, 't'), (9, 'm'), (11, 'h'))]
        elif WHAT.startswith('one:'): _, h, tone = WHAT.split(':'); rows = [[(int(h), tone, f, -0.45) for f in range(k, k + 8)] for k in (0, 8, 16)]
        tw = 300; n = 0
        if WHAT.startswith('big:'): _, h, tone, fr = WHAT.split(':'); rows = [[(int(h), tone, int(f), -0.45) for f in fr.split(',')]]; tw = 620
        for k in range(0, len(rows), 4):
            part = rows[k:k + 4]; tiles = [[await pose(*c) for c in row] for row in part]; th = round(tw * tiles[0][0].height / tiles[0][0].width); sheet = Image.new('RGB', (len(part[0]) * (tw + 3) - 3, len(part) * (th + 3) - 3), (8, 8, 10))
            for j, row in enumerate(tiles):
                for i, im in enumerate(row): sheet.paste(im.resize((tw, th), Image.LANCZOS), (i * (tw + 3), j * (th + 3)))
            f = '%s-%s-%d.png' % (OUT, WHAT.replace(':', '-'), n); sheet.save(f); print(f, sheet.size); n += 1
        print('errors:', errs[:6]); await b.close()
asyncio.run(main())
