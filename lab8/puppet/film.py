#!/usr/bin/env python3
"""[GUARD=sun] [FULL=1] [REDUCED=1] film.py <dir> <fps> <seconds> <house[tone]@sec,...> [birth] [scale] [mood]: every frame of the paper theatre in the real card, the page's clock held.
FULL=1 takes the whole of the phone's screen (390 by 844) and not the wheel alone; REDUCED=1 asks the page for reduced motion (the stills it then shows).
The plan says which house the bead is at from which second (0 = none), with the day's standing of that house after the number: g well, t badly,
m nobody home, h the Moon in it (as the house really stands today if left out). Example: film.py /tmp/f 12 8 0@0,5g@1.5,9t@4,1@6"""
import asyncio, json, pathlib, sys, os, re
from playwright.async_api import async_playwright
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs/index.html').as_uri(); OUT = sys.argv[1]; FPS = int(sys.argv[2]); SECS = float(sys.argv[3])
PLAN = [(int(re.match(r'\d+', x).group()), (re.sub(r'[\d.@]', '', x.split('@')[0]) or 'r'), float(x.split('@')[1])) for x in sys.argv[4].split(',')]
BIRTH = sys.argv[5] if len(sys.argv) > 5 else '1995-06-10'; DSF = float(sys.argv[6]) if len(sys.argv) > 6 else 3; MOOD = sys.argv[7] if len(sys.argv) > 7 else None
ST = {'lang': 'zh', 'birth': BIRTH, 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
if MOOD: ST['opened'] = {'key': '2026-12-09', 'half': 'night', 'mood': MOOD, 'part': 'dinner', 'energy': 0.5}  # the day's cards already turned in this mood
DRAW = """([t, a, niche]) => { const T = window.__TS2, E = window.TSEngine, st = T.state(t), g = T.D.bead.guard, C = E.GUARD_COLOR[g.who], h = niche.house, row = h ? T.D.bead.list[h] : null;
  const sign = h ? E.mod(T.D.person.sunSign + h - 1, 12) : st.bead.sign, ang = h ? window.TSPaint.ringAngle(sign * 30 + 15) : st.bead.a; // the bead stands in the middle of the sign that is this person's house h
  if (niche.tone === 'r') niche.tone = row ? row.tone || 'm' : 'm'; if (niche.p0 && niche.p0.tone === 'r') niche.p0.tone = (T.D.bead.list[niche.p0.house] || {}).tone || 'm'; // r: as the house really stands today
  const bead = Object.assign({}, st.bead, { a: ang, sign: sign, say: null, sky: h || niche.p0 ? { t0: niche.sky0 } : null, niche: Object.assign({ out: null, who: g.who, rgb: C ? C[2] : [200, 200, 220], lead: row ? row.lead : null }, niche) }); T.drawAt(t, { bead: bead, duty: null }); return g.who; }"""
BOX = """() => { const T = window.__TS2, K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: T.V.pos, peek: 0 }, 0), k = sl.w / K.W, c = document.getElementById('sky').getBoundingClientRect(); return [c.left + sl.x + K.CX * k, c.top + sl.y + K.CY * k, K.RCORE * k]; }"""
ANG = {0: 0, 1: 3.14, 2: 2.6, 3: 2.1, 4: 1.57, 5: 1.05, 6: 0.52, 7: 0, 8: -0.52, 9: -1.05, 10: -1.57, 11: -2.1, 12: -2.6}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=DSF, timezone_id='America/New_York', locale='zh-CN', has_touch=True, reduced_motion='reduce' if os.environ.get('REDUCED') else 'no-preference'); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:400])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        if os.environ.get('GUARD'): await page.add_init_script("window.__TS_GUARD = '%s';" % os.environ['GUARD'])  # GUARD=sun python3 film.py ...: which of the layered guardians is on duty
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(1200)
        except Exception as e: print('no entrance', str(e)[:60])
        await page.evaluate("window.__TS_HOLD = true"); cx, cy, R = await page.evaluate(BOX); T0 = 20.0; os.makedirs(OUT, exist_ok=True); clip = {'x': max(0, cx - R * 1.62), 'y': cy - R * 1.62, 'width': min(390, cx + R * 1.62) - max(0, cx - R * 1.62), 'height': R * 3.24}
        for i in range(int(round(SECS * FPS))):
            t = i / FPS; cur = None; prv = None
            for (h, tone, at) in PLAN:
                if t >= at - 1e-9: prv = cur; cur = (h, tone, at)
            if cur is None: nic = {'t0': T0, 't1': T0, 'house': 0, 'tone': 'm'}; a = ANG[PLAN[0][0]]
            else:
                nic = {'t0': T0, 't1': T0 + cur[2], 'house': cur[0], 'tone': cur[1], 'sky0': T0 + next((at for (hh, tt, at) in PLAN if hh), 0)}; a = ANG[cur[0]]
                if prv: nic['p0'] = {'house': prv[0], 'tone': prv[1], 't1': T0 + prv[2], 'sg': 1}
            await page.evaluate(DRAW, [T0 + t, a, nic]); await page.screenshot(path='%s/f%04d.png' % (OUT, i), clip=None if os.environ.get('FULL') else clip)
        cost = await page.evaluate("(() => { const P = window.TSPuppet; let n = 0, t0 = performance.now(); const c = document.createElement('canvas').getContext('2d'); for (let i = 0; i < 24; i++) { P.draw(c, '%s', 0, 0, 100, 30 + i / 12, {}); n++; } return (performance.now() - t0) / n; })()" % os.environ.get('GUARD', 'venus'))
        print(OUT, int(round(SECS * FPS)), 'frames; putting her together once: %.1f ms' % cost, 'errors:', errs[:4]); await b.close()
asyncio.run(main())
