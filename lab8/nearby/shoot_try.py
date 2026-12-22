#!/usr/bin/env python3
"""shoot_try.py <out prefix>: try.html in headless Chrome at 390 x 844, location granted at the made-up city's centre, Overpass answered
from the made-up fixture (never the network). Takes the page after 'Use my location', and after 'Try the made-up block' in English."""
import asyncio, functools, http.server, json, pathlib, sys, threading
from playwright.async_api import async_playwright
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]; OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/try'
FIX = json.loads((ROOT / 'test' / 'fixtures' / 'nearby-made-up-city.json').read_text())
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
async def main():
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(HERE))); threading.Thread(target=s.serve_forever, daemon=True).start()
    asked = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, timezone_id='America/New_York', permissions=['geolocation'], geolocation={'latitude': FIX['centre']['lat'] + 0.00012, 'longitude': FIX['centre']['lon'] - 0.00009})
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e))); page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'gaiagao-dev.github.io' not in m.text else None)
        async def over(route):
            asked.append((route.request.method, route.request.url, route.request.post_data))
            await route.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps(FIX))
        await page.route('**/api/interpreter', over)
        await page.add_init_script("(() => { window.__geoCalls = []; const g = navigator.geolocation, o = g.getCurrentPosition.bind(g); g.getCurrentPosition = function (a, b, c) { window.__geoCalls.push({ t: Math.round(performance.now()), gesture: !!(navigator.userActivation && navigator.userActivation.hasBeenActive), opt: c }); return o(a, b, c); }; })();")
        await page.route('https://gaiagao-dev.github.io/**', lambda r: r.continue_())
        await page.goto('http://127.0.0.1:%d/try.html' % s.server_address[1]); await page.wait_for_timeout(800)
        await page.wait_for_timeout(2500); await page.fill('#when', '2026-12-21T19:10'); await page.dispatch_event('#when', 'change'); await page.wait_for_timeout(600)
        print('location calls:', await page.evaluate('JSON.stringify(window.__geoCalls)'))
        await page.screenshot(path=OUT + '-1-located.png', full_page=False); await page.screenshot(path=OUT + '-2-located-full.png', full_page=True)
        print('picks:', (await page.inner_text('#picks'))[:600].replace('\n', ' | '))
        await page.select_option('#lang', 'en'); await page.select_option('#mood', 'celebrating'); await page.fill('#energy', '0.95'); await page.dispatch_event('#energy', 'input'); await page.tap('#madeup'); await page.wait_for_timeout(1200)
        await page.screenshot(path=OUT + '-3-madeup-en.png')
        print('picks en:', (await page.inner_text('#picks'))[:500].replace('\n', ' | '))
        print('overpass asked:', [(m, u, (d or '')[:120]) for m, u, d in asked]); print('errors:', errs[:6])
        await b.close()
    s.shutdown()
asyncio.run(main())
