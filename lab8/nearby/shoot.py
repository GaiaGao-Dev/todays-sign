#!/usr/bin/env python3
"""shoot.py <demo folder> <out prefix> [mode] [mood] [energy] [lang]: the demo page in headless Chrome at 390 x 844, as a phone would show it.

mode  base      the page as it is, no location asked
      granted   the location is allowed, at a fixed made-up position (the centre of the made-up city: test/fixtures), and the Overpass
                request is answered from that fixture (the network is never asked); the line is tapped, then the mood and energy are given
      denied    the location is refused: the line is tapped, the card must fall back quietly to its own picks
      slow      as granted, but the answer never comes: the card must fall back quietly
Takes a frame at each step and writes <out prefix>-NN-<step>.png and one sheet of them. The folder is served on localhost (a secure
context, as geolocation needs). The clock is fixed at 2026-12-21 19:10 New York time. Needs Playwright and Chrome."""
import asyncio, functools, http.server, json, pathlib, sys, threading
from playwright.async_api import async_playwright
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
FOLDER = pathlib.Path(sys.argv[1]).resolve(); OUT = sys.argv[2]; MODE = sys.argv[3] if len(sys.argv) > 3 else 'base'
MOOD = sys.argv[4] if len(sys.argv) > 4 else 'calm'; ENERGY = float(sys.argv[5]) if len(sys.argv) > 5 else 0.6; LANG = sys.argv[6] if len(sys.argv) > 6 else 'both'
NOW = sys.argv[7] if len(sys.argv) > 7 else '2026-12-21T19:10:00'
FIX = json.loads((ROOT / 'test' / 'fixtures' / 'nearby-made-up-city.json').read_text())
ST = {'lang': LANG, 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'pendingDiet': False}


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    h = functools.partial(Quiet, directory=str(FOLDER))
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=s.serve_forever, daemon=True).start(); return s


async def main():
    srv = serve(); url = 'http://127.0.0.1:%d/index.html' % srv.server_address[1]
    asked = []; shots = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True,
                                  permissions=['geolocation'] if MODE in ('granted', 'slow') else [],
                                  geolocation={'latitude': FIX['centre']['lat'], 'longitude': FIX['centre']['lon'], 'accuracy': 40})
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'fonts.g' not in m.text else None)

        async def overpass(route):
            asked.append(route.request.post_data or '')
            if MODE == 'slow': return  # never answered
            await route.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps(FIX))
        await page.route('**/api/interpreter', overpass)
        await page.add_init_script("window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-demo-v1', %s); }" % (NOW, json.dumps(json.dumps(ST))))
        if MODE == 'denied':
            await page.add_init_script("navigator.geolocation.getCurrentPosition = function (ok, err) { setTimeout(function () { err({ code: 1, message: 'User denied Geolocation' }); }, 300); };")
        await page.goto(url)
        await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=60000); await page.wait_for_timeout(3000)

        async def snap(name):
            f = '%s-%02d-%s.png' % (OUT, len(shots), name); await page.screenshot(path=f); shots.append(f)
            info = await page.evaluate("(() => { const n = document.getElementById('nearBtn'); const T = window.__TS2; return { near: n ? { hidden: n.hidden, text: n.textContent } : null, opened: T.S.opened && { near: T.S.opened.near ? Object.keys(T.S.opened.near) : null }, rows: Object.keys(T.D.rows || {}).map(k => [k, T.D.rows[k].tz, T.D.rows[k].te, T.D.rows[k].nz]) }; })()")
            print(name, '|', json.dumps(info, ensure_ascii=False))

        await snap('chart')
        await page.evaluate('window.__TS2.askMood()'); await page.wait_for_timeout(2200); await snap('mood')
        if MODE != 'base':
            has = await page.evaluate("!!document.getElementById('nearBtn') && !document.getElementById('nearBtn').hidden")
            if has:
                await page.tap('#nearBtn'); await page.wait_for_timeout(250); await snap('tapped'); await page.wait_for_timeout(1500); await snap('after-tap')
            else: print('no near line to tap')
        await page.evaluate("window.__TS2.toEnergy('%s')" % MOOD); await page.wait_for_timeout(1800); await snap('energy')
        await page.evaluate("window.__TS2.openToday('%s', %s)" % (MOOD, ENERGY)); await page.wait_for_timeout(4200)
        for i in (1, 2, 3):
            await page.evaluate('window.__TS2.goTo(%d)' % i); await page.wait_for_timeout(2600); await snap('card%d' % i)
        await page.evaluate("window.__TS2.goTo(1)"); await page.wait_for_timeout(1500)
        await page.evaluate("(() => { const T = window.__TS2; T.V.why.go = true; T.sync(); })()"); await page.wait_for_timeout(900); await snap('card1-why')
        # a reload on the same card day: the card must be the same
        before = await page.evaluate("JSON.stringify(Object.keys(window.__TS2.D.rows).map(k => window.__TS2.D.rows[k].tz))")
        await page.reload(); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=60000); await page.wait_for_timeout(2500)
        after = await page.evaluate("JSON.stringify(Object.keys(window.__TS2.D.rows).map(k => window.__TS2.D.rows[k].tz))")
        print('same after reload:', before == after, before)
        kept = await page.evaluate("localStorage.getItem('todays-sign-demo-v1')")
        print('kept on the device:', kept[:600] if kept else kept)
        print('overpass asked:', len(asked), (asked[0][:400] if asked else ''))
        print('errors:', errs[:8])
        await b.close()
    srv.shutdown()
    tiles = [Image.open(f).resize((390, 844), Image.LANCZOS) for f in shots]; sheet = Image.new('RGB', (len(tiles) * 394, 844), (8, 8, 10))
    for i, t in enumerate(tiles): sheet.paste(t, (i * 394, 0))
    sheet.save(OUT + '-sheet.jpg', quality=86); print('sheet', OUT + '-sheet.jpg')

asyncio.run(main())
