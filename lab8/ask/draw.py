#!/usr/bin/env python3
"""draw.py <out.png> <state> [lang] [birth] [dsf] [crop]: one exact frame of what she sets on the card, the clock stopped, the state given by hand
(for trying the drawing; the page's own flow is filmed by film.py). state: a JS expression giving st.ask from `t` (now) and the helpers W (a wheel) and
M (ten enamels). birth: a made-up birthday to give the card its colour (none: the plain card of a first visit). crop: x,y,w,h in CSS px."""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri()
OUT = sys.argv[1]; STATE = sys.argv[2]; LANG = sys.argv[3] if len(sys.argv) > 3 else 'both'; BIRTH = sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] != '-' else ''; DSF = float(sys.argv[5]) if len(sys.argv) > 5 else 2
CROP = [float(v) for v in sys.argv[6].split(',')] if len(sys.argv) > 6 else None
ST = {'lang': LANG, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True}
if BIRTH: ST.update({'birth': BIRTH, 'btime': '', 'btz': 'here', 'gender': '', 'R': {}, 'beadSelf': 'x'})
JS = """([expr, en]) => { const T = window.__TS2, t = performance.now() / 1000;
  const W = (n, v, o) => Object.assign({ n: n, lo: 1, cyc: false, p: v, v: 0, t0: -9, to: v, held: false }, o || {});
  const M = (on) => window.TSScene.ask.MEDALS.map((k, i) => ({ key: k, on: !!(on && on.indexOf(k) >= 0), t: null }));
  const ask = eval('(' + expr + ')'); if (ask && ask.drum) ask.drum.en = en;
  T.drawAt(t, { ask: ask, todayW: -1, date: ask && ask.dated ? T.D.date : '', bead: null, duty: null, cap: ask && ask.cap ? ask.cap : { kick: '', hz: '', he: '', bz: '', be: '', hint: '' } }); return true; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=DSF, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:400])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-11T20:30:00').getTime(); window.__TS_ASK_OFF = true; if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        await page.evaluate("window.TSPuppet.prepare('moon', window.__TS2.D.person ? window.__TS2.D.person.dmEl : null, null)"); await page.wait_for_timeout(3800)
        if BIRTH:
            try: await page.mouse.click(200, 760); await page.wait_for_timeout(900)
            except Exception: pass
        await page.evaluate("window.__TS_HOLD = true"); await page.wait_for_timeout(120)
        await page.evaluate(JS, [STATE, LANG == 'en']); await page.wait_for_timeout(60); await page.evaluate(JS, [STATE, LANG == 'en'])
        kw = {'clip': {'x': CROP[0], 'y': CROP[1], 'width': CROP[2], 'height': CROP[3]}} if CROP else {}
        await page.screenshot(path=OUT, **kw); print(OUT, 'errors:', errs[:4]); await b.close()
asyncio.run(main())
