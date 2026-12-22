#!/usr/bin/env python3
"""shoot_try.py <out prefix> [spot]: try.html in headless Chrome at 390 x 844, at a public spot, on real map tiles (net.py; the answers about opening hours are
replayed). The page once the map has come; after 'Deal the cards'; after the made-up block, in English; and with the location refused."""
import asyncio, functools, http.server, pathlib, sys, threading, time
from playwright.async_api import async_playwright
sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import net
HERE = pathlib.Path(__file__).resolve().parent; OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/try'
SPOT = {'union': (40.7359, -73.9911), 'flushing': (40.7596, -73.8300), 'nassau': (40.3487, -74.6593), 'gap': (40.9706, -75.1283)}[sys.argv[2] if len(sys.argv) > 2 else 'union']
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
async def main():
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(HERE))); threading.Thread(target=s.serve_forever, daemon=True).start(); asked = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for mode in ('given', 'refused'):
            ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, timezone_id='America/New_York', permissions=['geolocation'] if mode == 'given' else [], geolocation={'latitude': SPOT[0], 'longitude': SPOT[1]})
            page = await ctx.new_page(); errs = []; page.on('pageerror', lambda e: errs.append(str(e)))
            async def outside(route):
                u = route.request.url
                if u.startswith('http://127.0.0.1'): return await route.continue_()
                if 'github.io' not in u: asked.append(u)
                body, info = await asyncio.to_thread(net.get, u)
                if not info['status']: return await route.abort()
                await route.fulfill(status=info['status'], headers={'content-type': info.get('type') or 'application/octet-stream', 'access-control-allow-origin': '*'}, body=body)
            await page.route('**/*', outside)
            await page.goto('http://127.0.0.1:%d/try.html' % s.server_address[1]); await page.wait_for_timeout(600)
            if mode == 'refused': await page.wait_for_timeout(1200); await page.screenshot(path=OUT + '-4-refused.png'); print('refused:', (await page.inner_text('#how')).replace('\n', ' | ')); print('errors:', errs[:5]); break
            await page.fill('#when', '2026-12-22T19:10'); await page.wait_for_timeout(5000)
            print('how:', (await page.inner_text('#how')).replace('\n', ' | ')[:700]); await page.screenshot(path=OUT + '-1-found.png', full_page=False)
            await page.tap('#deal'); await page.wait_for_timeout(3500); print('how, dealt:', (await page.inner_text('#how')).replace('\n', ' | ')[:330]); print('picks:', (await page.inner_text('#picks')).replace('\n', ' | ')[:900])
            await page.screenshot(path=OUT + '-2-dealt.png', full_page=False, clip=None); await page.evaluate("document.getElementById('picks').scrollIntoView()"); await page.wait_for_timeout(300); await page.screenshot(path=OUT + '-2b-dealt-cards.png')
            await page.select_option('#lang', 'en'); await page.select_option('#mood', 'celebrating'); await page.fill('#energy', '0.95'); await page.tap('#madeup'); await page.wait_for_timeout(700); await page.evaluate("document.getElementById('picks').scrollIntoView()"); await page.screenshot(path=OUT + '-3-madeup-en.png')
            print('made up, en:', (await page.inner_text('#picks')).replace('\n', ' | ')[:400]); print('asked outside:', len(asked), 'about hours', sum('nominatim' in u for u in asked), '| errors:', errs[:5])
        await b.close()
    s.shutdown()
asyncio.run(main())
