#!/usr/bin/env python3
"""shoot.py <demo folder> <out prefix> [mode] [mood] [energy] [lang]: the demo page in headless Chrome at 390 x 844, as a phone would show it.

mode  base      the page as it is (no permission given)
      granted   the location is allowed, at a fixed made-up position (the centre of the made-up city: test/fixtures), and the Overpass
                request is answered from that fixture (the network is never asked)
      denied    the Permissions API says the location is refused: the page must not ask at all, and the cards keep their own picks
      timeout   the dialog is never answered with a fix: getCurrentPosition gives up after its timeout (code 3); the cards keep their own picks
      slow      as granted, but the Overpass answer never comes: the cards keep their own picks after waiting two seconds at most
      first     a first visit (the Moon asking the birthday), location allowed: the call must come during it and nothing may wait on it
getCurrentPosition is wrapped so that every call is logged with the time, whether the page had had a gesture (userActivation), the options
and the stack. A headless browser draws no real system dialog: the call and its answer are what can be checked here.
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
                                  permissions=['geolocation'] if MODE in ('granted', 'slow', 'first', 'timeout') else [],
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
        await page.add_init_script("""(() => { window.__geoCalls = []; const g = navigator.geolocation, orig = g.getCurrentPosition.bind(g), mode = %s;
          g.getCurrentPosition = function (ok, err, opt) {
            window.__geoCalls.push({ t: Math.round(performance.now()), gesture: !!(navigator.userActivation && navigator.userActivation.hasBeenActive), opt: opt, stack: (new Error().stack || '').split('\\n').slice(2, 10).map(s => s.trim().replace(/https?:[^ )]*\\//, '')) });
            if (mode === 'timeout') { setTimeout(() => err({ code: 3, message: 'Timeout expired' }), (opt && opt.timeout) || 8000); return; }
            return orig(ok, err, opt); };
          window.__permAsked = []; if (navigator.permissions) { const q = navigator.permissions.query.bind(navigator.permissions); navigator.permissions.query = d => { if (d && d.name === 'geolocation') window.__permAsked.push({ t: Math.round(performance.now()), gesture: !!(navigator.userActivation && navigator.userActivation.hasBeenActive), stack: (new Error().stack || '').split('\\n').slice(2, 7).map(s => s.trim().replace(/https?:[^ )]*\\//, '')) }); return mode === 'denied' && d && d.name === 'geolocation' ? Promise.resolve({ state: 'denied' }) : q(d); }; }
        })();""" % json.dumps(MODE))
        if MODE == 'first':
            await page.goto(url + '?first=1'); await page.wait_for_timeout(5000)
            f = '%s-00-first.png' % OUT; await page.screenshot(path=f); shots.append(f)
            print('location calls:', json.dumps(await page.evaluate('window.__geoCalls'), ensure_ascii=False))
            print('permission asked:', json.dumps(await page.evaluate('window.__permAsked'), ensure_ascii=False))
            print('asking the birthday:', await page.evaluate('!!(window.__TS2 && window.__TS2.V.ask)'), '| errors:', errs[:6])
            await page.wait_for_timeout(1500); f = '%s-01-first-later.png' % OUT; await page.screenshot(path=f); shots.append(f)
            await b.close(); srv.shutdown(); sheet(shots); return
        await page.goto(url)
        await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=60000); await page.wait_for_timeout(3000)
        print('location calls:', json.dumps(await page.evaluate('window.__geoCalls'), ensure_ascii=False))
        print('permission asked:', json.dumps(await page.evaluate('window.__permAsked'), ensure_ascii=False))

        async def snap(name):
            f = '%s-%02d-%s.png' % (OUT, len(shots), name); await page.screenshot(path=f); shots.append(f)
            info = await page.evaluate("(() => { const T = window.__TS2; return { calls: window.__geoCalls.length, opened: T.S.opened && { near: T.S.opened.near ? Object.keys(T.S.opened.near) : null }, rows: Object.keys(T.D.rows || {}).map(k => [k, T.D.rows[k].tz, T.D.rows[k].te, T.D.rows[k].nz]) }; })()")
            print(name, '|', json.dumps(info, ensure_ascii=False))

        await snap('chart')
        await page.evaluate('window.__TS2.askMood()'); await page.wait_for_timeout(2200); await snap('mood')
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
        print('overpass asked:', len(asked), (asked[0][:300] if asked else ''))
        print('location calls after a reload:', json.dumps(await page.evaluate('window.__geoCalls.length')))
        print('session storage:', await page.evaluate('JSON.stringify(sessionStorage)'))
        print('errors:', errs[:8])
        await b.close()
    srv.shutdown(); sheet(shots)


def sheet(shots):
    tiles = [Image.open(f).resize((390, 844), Image.LANCZOS) for f in shots]; sh = Image.new('RGB', (len(tiles) * 394, 844), (8, 8, 10))
    for i, t in enumerate(tiles): sh.paste(t, (i * 394, 0))
    sh.save(OUT + '-sheet.jpg', quality=86); print('sheet', OUT + '-sheet.jpg')

asyncio.run(main())
