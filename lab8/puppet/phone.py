#!/usr/bin/env python3
"""[GUARD=mars] [REDUCED=1] phone.py <out.png> <house[tone]> [birth] [seconds] [mood]: the whole of a 390 by 844 phone with the one on duty out in her paper
theatre, the page's clock held: one still. The house is given as for film.py (0 = none; g well, t badly, m nobody home, h the Moon in it). seconds: how long
she has been at that house (3 if left out). REDUCED=1 asks the page for reduced motion, where she is simply there (the theatre's `still`)."""
import asyncio, json, pathlib, sys, os, re
from playwright.async_api import async_playwright
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs/index.html').as_uri(); OUT = sys.argv[1]; H = int(re.match(r'\d+', sys.argv[2]).group()); TONE = re.sub(r'\d', '', sys.argv[2]) or 'r'
BIRTH = sys.argv[3] if len(sys.argv) > 3 else '1995-06-10'; SECS = float(sys.argv[4]) if len(sys.argv) > 4 else 3.0; MOOD = sys.argv[5] if len(sys.argv) > 5 else None
ST = {'lang': 'zh', 'birth': BIRTH, 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
if MOOD: ST['opened'] = {'key': '2026-12-09', 'half': 'night', 'mood': MOOD, 'part': 'dinner', 'energy': 0.5}
DRAW = """([t, niche]) => { const T = window.__TS2, E = window.TSEngine, st = T.state(t), g = T.D.bead.guard, C = E.GUARD_COLOR[g.who], h = niche.house, row = h ? T.D.bead.list[h] : null;
  const sign = h ? E.mod(T.D.person.sunSign + h - 1, 12) : st.bead.sign, ang = h ? window.TSPaint.ringAngle(sign * 30 + 15) : st.bead.a;
  if (niche.tone === 'r') niche.tone = row ? row.tone || 'm' : 'm';
  const bead = Object.assign({}, st.bead, { a: ang, sign: sign, say: null, sky: h ? { t0: niche.t1 } : null, niche: Object.assign({ out: null, who: g.who, rgb: C ? C[2] : [200, 200, 220], lead: row ? row.lead : null }, niche) }); T.drawAt(t, { bead: bead, duty: null }); return [g.who, !!st.reduced]; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3, timezone_id='America/New_York', locale='zh-CN', has_touch=True, reduced_motion='reduce' if os.environ.get('REDUCED') else 'no-preference'); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:400])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        if os.environ.get('GUARD'): await page.add_init_script("window.__TS_GUARD = '%s';" % os.environ['GUARD'])
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(1200)
        except Exception as e: print('no entrance', str(e)[:60])
        await page.wait_for_timeout(2500)  # her colours for this person are made between frames: give them time
        await page.evaluate("window.__TS_HOLD = true"); T0 = 20.0
        who = await page.evaluate(DRAW, [T0 + 1 + SECS, {'t0': T0, 't1': T0 + 1, 'house': H, 'tone': TONE}]); await page.wait_for_timeout(300); who = await page.evaluate(DRAW, [T0 + 1 + SECS, {'t0': T0, 't1': T0 + 1, 'house': H, 'tone': TONE}])
        await page.screenshot(path=OUT); print(OUT, 'on duty:', who[0], 'reduced motion:', who[1], 'errors:', errs[:4]); await b.close()
asyncio.run(main())
