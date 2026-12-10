#!/usr/bin/env python3
"""The one on duty shown as the day begins: exact frames, clock stopped. python3 duty.py <lang> <out prefix> [birth yyyy-mm-dd] [now iso] [--reduced]"""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
from PIL import Image
A = [a for a in sys.argv[1:] if not a.startswith('--')]; RED = '--reduced' in sys.argv
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri(); LANG = A[0] if A else 'zh'; OUT = A[1] if len(A) > 1 else '/tmp/bead/duty'; BIRTH = A[2] if len(A) > 2 else '1995-06-15'; NOW = A[3] if len(A) > 3 else '2026-12-09T19:30:00'
ST = {'lang': LANG, 'birth': BIRTH, 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True, reduced_motion='reduce' if RED else 'no-preference'); page = await ctx.new_page(); errs = []; shots = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % (NOW, json.dumps(json.dumps(ST))))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function("window.__TS2.V.duty", timeout=20000)
        except Exception as e: print('no duty', str(e)[:80])
        info = await page.evaluate("(() => { const T = window.__TS2, g = T.D.bead && T.D.bead.guard; return { duty: T.V.duty, who: g && g.who, tone: g && g.tone, voiced: g && g.voiced, wear: T.D.bead && T.D.bead.wear && T.D.bead.wear.say }; })()"); print(json.dumps(info, ensure_ascii=False))
        try: await page.wait_for_function("!window.__TS2.D.bead.guard || !window.TSGuardian.has(window.__TS2.D.bead.guard.who) || (window.TSGuardian.sheet(window.__TS2.D.bead.guard.who) && window.TSGuardian.sheet('fx-rays'))", timeout=15000)
        except Exception as e: print('picture not loaded', str(e)[:80])
        await page.evaluate("window.__TS_HOLD = true"); t0 = info['duty']['t0']
        for dt in ([2.6] if RED else [0.18, 0.31, 0.38, 0.5, 1.2, 2.6]):
            await page.evaluate("window.__TS2.drawAt(%f)" % (t0 + dt)); f = '%s-%02d.png' % (OUT, len(shots)); await page.screenshot(path=f); shots.append(f)
        print('errors:', errs[:6]); await b.close()
    tiles = [Image.open(f).resize((390, 844), Image.LANCZOS) for f in shots]; sheet = Image.new('RGB', (len(tiles) * 394 - 4, 844), (8, 8, 10))
    for i, t in enumerate(tiles): sheet.paste(t, (i * 394, 0))
    sheet.save(OUT + '-sheet.png'); print('sheet', sheet.size)
asyncio.run(main())
