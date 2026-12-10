#!/usr/bin/env python3
"""A film of the living figures at 30 pictures a second: several of them, each answering a house as herself. python3 livefilm.py <out dir> [fps]"""
import asyncio, json, pathlib, sys, io
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); OUT = pathlib.Path(sys.argv[1]); OUT.mkdir(parents=True, exist_ok=True); FPS = int(sys.argv[2]) if len(sys.argv) > 2 else 30
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
SEG = [('saturn', 10, 'g', '土星 · 今天顺：慢慢点一下头，这就算夸了'), ('venus', 1, 't', '金星 · 今天不顺：扭过脸去，下巴一抬'), ('mars', 7, 't', '火星 · 今天不顺：一步抢到你前面'),
       ('jupiter', 11, 'g', '木星 · 今天顺：仰头大笑，肩膀直抖'), ('neptune', 12, 'm', '海王星 · 今天没人管：头一点点垂下去，睡着了'), ('mercury', 3, 'h', '水星 · 心思在这儿：一下凑到你耳边')]
DRAW = """([t, a, house, tone, who, t1]) => { const T = window.__TS2, st = T.state(t), C = window.TSEngine.GUARD_COLOR[who];
  const bead = Object.assign({}, st.bead, { a: a, say: null, niche: { t0: 0, out: null, who: who, tone: tone, t1: t1, rgb: C[2], house: house } }); T.drawAt(t, { bead: bead, duty: null }); }"""
BOX = """() => { const T = window.__TS2, K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: T.V.pos, peek: 0 }, 0), k = sl.w / K.W, c = document.getElementById('sky').getBoundingClientRect(); return [c.left + sl.x + K.CX * k, c.top + sl.y + K.CY * k, K.RCORE * k]; }"""
async def main():
    font = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc', 19)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300]))
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(600)
        except Exception as e: print('no entrance', str(e)[:60])
        await page.evaluate("(ws) => ws.forEach(w => window.TSGuardian.want(w))", [s[0] for s in SEG])
        await page.wait_for_function("(ws) => { const T = window.TSGuardian; return T.sheet('fx-door-frame') && T.sheet('fx-door-leaves') && T.sheet('fx-props') && ws.every(w => T.plain(w)); }", arg=[s[0] for s in SEG], timeout=30000)
        await page.evaluate("window.__TS_HOLD = true"); cx, cy, R = await page.evaluate(BOX); clip = {'x': cx - R * 1.34, 'y': cy - R * 1.2, 'width': R * 2.68, 'height': R * 2.46}; n = 0; LEN = 3.5
        for k, (who, house, tone, cap) in enumerate(SEG):
            T1 = 30.0 + k * 10
            for f in range(int(LEN * FPS)):
                await page.evaluate(DRAW, [T1 - 0.25 + f / FPS, -0.45, house, tone, who, T1]); im = Image.open(io.BytesIO(await page.screenshot(clip=clip))).convert('RGB').resize((432, 396), Image.LANCZOS)
                fr = Image.new('RGB', (432, 432), (10, 9, 14)); fr.paste(im, (0, 0)); d = ImageDraw.Draw(fr); w = d.textlength(cap, font=font); d.text(((432 - w) / 2, 402), cap, fill=(232, 206, 150), font=font); fr.save(OUT / ('f%04d.png' % n)); n += 1
        print('frames', n, 'errors', errs[:4]); await b.close()
asyncio.run(main())
