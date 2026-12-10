#!/usr/bin/env python3
"""The guardian with bones, looked at.
  rigshot.py sheet <out.png> <house> <tone> [who]            the 24 drawings of one action, by themselves (no rest under them), numbered
  rigshot.py door  <out.png> <house> <tone> <t,t,...> [w]    the door scene, seconds after the door begins to open (the house is being read from the start)
  rigshot.py act   <out.png> <house> <tone> <t,t,...> [w] [prev house]   the door long open; seconds after the reading of the house begins
  rigshot.py film  <dir> <fps> <seconds> <house@sec:tone,...>           every frame of: the door opens at 0, each house is read from its second on
"""
import asyncio, json, pathlib, sys, io, base64, os
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); MODE = sys.argv[1]; OUT = sys.argv[2]
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
DRAW = """([t, a, niche]) => { const T = window.__TS2, st = T.state(t), g = T.D.bead.guard, C = window.TSEngine.GUARD_COLOR[g.who];
  const bead = Object.assign({}, st.bead, { a: a, say: null, niche: Object.assign({ out: null, who: g.who, rgb: C ? C[2] : [200, 200, 220] }, niche) }); T.drawAt(t, { bead: bead, duty: null }); return g.who; }"""
BOX = """() => { const T = window.__TS2, K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: T.V.pos, peek: 0 }, 0), k = sl.w / K.W, c = document.getElementById('sky').getBoundingClientRect(); return [c.left + sl.x + K.CX * k, c.top + sl.y + K.CY * k, K.RCORE * k]; }"""
SHEET = """([who, house, tone]) => { const R = window.TSRig, out = []; for (let f = 0; f < R.NF; f++) { const fr = R.frame(who, 100 + f / R.DPS, { house: house, tone: tone, t1: 100, toward: -1, bare: true }); out.push(fr.cv.toDataURL('image/png')); } return out; }"""
def font(sz):
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if os.path.exists(p): return ImageFont.truetype(p, sz)
    return ImageFont.load_default()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3 if MODE != 'film' else 2, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.evaluate("if (%s) { window.__NORIG = true; window.TSRig.ready = function () { return false; }; }" % ('true' if os.environ.get('NORIG') else 'false')); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(600)
        except Exception as e: print('no entrance', str(e)[:60])
        who = await page.evaluate("window.__TS2.D.bead.guard.who"); await page.evaluate("(w) => { window.TSGuardian.want(w); window.TSRig.want(w); }", who)
        await page.wait_for_function("(w) => { const T = window.TSGuardian; return T.sheet('fx-door-frame') && T.sheet('fx-door-leaves') && T.sheet('fx-props') && T.plain(w) && (window.__NORIG || window.TSRig.ready(w)); }", arg=who, timeout=20000)
        await page.evaluate("window.__TS_HOLD = true")
        if MODE == 'sheet':
            house, tone = int(sys.argv[3]), sys.argv[4]; urls = await page.evaluate(SHEET, [who, house, tone]); ims = [Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA') for u in urls]
            tw, th, cols = 300, 428, 6; rows = (len(ims) + cols - 1) // cols; sheet = Image.new('RGB', (cols * (tw + 6) + 6, rows * (th + 6) + 6), (14, 12, 18)); d = ImageDraw.Draw(sheet); f = font(26)
            for i, im in enumerate(ims):
                bg = Image.new('RGBA', im.size, (26, 22, 32, 255)); bg.alpha_composite(im); x, y = 6 + (i % cols) * (tw + 6), 6 + (i // cols) * (th + 6); sheet.paste(bg.convert('RGB').crop((40, 80, 600, 880)).resize((tw, th), Image.LANCZOS), (x, y)); d.text((x + 10, y + 8), str(i + 1), fill=(232, 196, 122), font=f)
            sheet.save(OUT); print(OUT, sheet.size, who, 'errors:', errs[:4])
        elif MODE in ('door', 'act'):
            house, tone = int(sys.argv[3]), sys.argv[4]; TS = [float(x) for x in sys.argv[5].split(',')]; TW = int(sys.argv[6]) if len(sys.argv) > 6 else 420; prev = int(sys.argv[7]) if len(sys.argv) > 7 else 0
            cx, cy, R = await page.evaluate(BOX); clip = {'x': cx - R * 1.36, 'y': cy - R * 1.3, 'width': R * 2.72, 'height': R * 2.75}; T0 = 20.0; tiles = []
            for t in TS:
                nic = {'t0': T0, 't1': T0, 'house': house, 'tone': tone} if MODE == 'door' else {'t0': 0, 't1': T0, 'house': house, 'tone': tone}
                if prev: nic['p0'] = {'house': prev, 'tone': 'm', 't1': T0 - 2.2, 'sg': 1}
                await page.evaluate(DRAW, [T0 + t, -0.45, nic]); tiles.append(Image.open(io.BytesIO(await page.screenshot(clip=clip))).convert('RGB'))
            th = round(TW * tiles[0].height / tiles[0].width); sheet = Image.new('RGB', (len(tiles) * (TW + 3) - 3, th), (8, 8, 10))
            for i, im in enumerate(tiles): sheet.paste(im.resize((TW, th), Image.LANCZOS), (i * (TW + 3), 0))
            sheet.save(OUT); print(OUT, sheet.size, who, 'errors:', errs[:4])
        else:
            fps, secs = int(sys.argv[3]), float(sys.argv[4]); plan = [(int(x.split('@')[0]), float(x.split('@')[1].split(':')[0]), x.split(':')[1]) for x in sys.argv[5].split(',')]; os.makedirs(OUT, exist_ok=True)
            cx, cy, R = await page.evaluate(BOX); clip = {'x': cx - R * 1.36, 'y': cy - R * 1.3, 'width': R * 2.72, 'height': R * 2.75}; T0 = 20.0; ANG = {1: -0.45, 2: 2.6, 3: 2.1, 4: 1.57, 5: 1.05, 6: 0.52, 7: 0, 8: -0.52, 9: -1.05, 10: -1.57, 11: -2.1, 12: -2.6}
            for i in range(int(secs * fps)):
                t = i / fps; cur = None; prv = None
                for (h, at, tone) in plan:
                    if t >= at: prv = cur; cur = (h, at, tone)
                if cur is None: cur = plan[0]
                nic = {'t0': T0, 't1': T0 + cur[1], 'house': cur[0], 'tone': cur[2], 'sg': 1 if abs(ANG[cur[0]]) < 1.57 else -1}
                if prv: nic['p0'] = {'house': prv[0], 'tone': prv[2], 't1': T0 + prv[1], 'sg': 1 if abs(ANG[prv[0]]) < 1.57 else -1}
                await page.evaluate(DRAW, [T0 + t, ANG[cur[0]], nic]); await page.screenshot(path='%s/f%04d.jpg' % (OUT, i), clip=clip, type='jpeg', quality=92)
            print(OUT, int(secs * fps), 'frames', who, 'errors:', errs[:4])
        await b.close()
asyncio.run(main())
