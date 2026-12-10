#!/usr/bin/env python3
"""The paper theatre in the real card (the page's clock is held; every frame is drawn for its time).
  pupshot.py strip <out.png> <ink> <house> <t,t,...> [w]       seconds after the stage begins to come
  pupshot.py film  <dir> <fps> <seconds> <ink> <house@sec,...>  every frame: the stage comes at 0, each house is read from its second on
"""
import asyncio, json, pathlib, sys, io, os
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs/index.html').as_uri(); MODE = sys.argv[1]; OUT = sys.argv[2]
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
DRAW = """([t, a, niche, ink]) => { window.TS_INK = ink; const T = window.__TS2, st = T.state(t), g = T.D.bead.guard, C = window.TSEngine.GUARD_COLOR[g.who];
  const bead = Object.assign({}, st.bead, { a: a, say: null, niche: Object.assign({ out: null, who: g.who, rgb: C ? C[2] : [200, 200, 220] }, niche) }); T.drawAt(t, { bead: bead, duty: null }); return g.who; }"""
BOX = """() => { const T = window.__TS2, K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: T.V.pos, peek: 0 }, 0), k = sl.w / K.W, c = document.getElementById('sky').getBoundingClientRect(); return [c.left + sl.x + K.CX * k, c.top + sl.y + K.CY * k, K.RCORE * k, c.left + sl.x, c.top + sl.y, sl.w, sl.h]; }"""
ANG = {1: 3.14, 2: 2.6, 3: 2.1, 4: 1.57, 5: 1.05, 6: 0.52, 7: 0, 8: -0.52, 9: -1.05, 10: -1.57, 11: -2.1, 12: -2.6}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(600)
        except Exception as e: print('no entrance', str(e)[:60])
        await page.evaluate("window.__TS_HOLD = true"); box = await page.evaluate(BOX); cx, cy, R = box[:3]; T0 = 20.0
        whole = MODE.endswith('+card'); clip = {'x': box[3] - 6, 'y': box[4] - 6, 'width': box[5] + 12, 'height': box[6] + 12} if whole else {'x': cx - R * 1.36, 'y': cy - R * 1.3, 'width': R * 2.72, 'height': R * 2.75}
        if MODE.startswith('strip'):
            ink, house = sys.argv[3], int(sys.argv[4]); TS = [float(x) for x in sys.argv[5].split(',')]; TW = int(sys.argv[6]) if len(sys.argv) > 6 else 420; tiles = []
            for t in TS:
                await page.evaluate(DRAW, [T0 + t, ANG.get(house, 0), {'t0': T0, 't1': T0, 'house': house, 'tone': 'm'}, ink]); tiles.append(Image.open(io.BytesIO(await page.screenshot(clip=clip))).convert('RGB'))
            th = round(TW * tiles[0].height / tiles[0].width); sheet = Image.new('RGB', (len(tiles) * (TW + 3) - 3, th), (8, 8, 10))
            for i, im in enumerate(tiles): sheet.paste(im.resize((TW, th), Image.LANCZOS), (i * (TW + 3), 0))
            sheet.save(OUT); print(OUT, sheet.size, 'errors:', errs[:4])
        else:
            fps, secs, ink = int(sys.argv[3]), float(sys.argv[4]), sys.argv[5]; plan = [(int(x.split('@')[0]), float(x.split('@')[1])) for x in sys.argv[6].split(',')]; os.makedirs(OUT, exist_ok=True)
            for i in range(int(secs * fps)):
                t = i / fps; cur = None; prv = None
                for (h, at) in plan:
                    if t >= at: prv = cur; cur = (h, at)
                if cur is None: nic = {'t0': T0, 't1': T0, 'house': 0, 'tone': 'm'}; a = ANG[plan[0][0]]
                else:
                    nic = {'t0': T0, 't1': T0 + cur[1], 'house': cur[0], 'tone': 'm'}; a = ANG[cur[0]]
                    if prv: nic['p0'] = {'house': prv[0], 'tone': 'm', 't1': T0 + prv[1], 'sg': 1}
                await page.evaluate(DRAW, [T0 + t, a, nic, ink]); await page.screenshot(path='%s/f%04d.png' % (OUT, i), clip=clip)
            print(OUT, int(secs * fps), 'frames', 'errors:', errs[:4])
        await b.close()
asyncio.run(main())
