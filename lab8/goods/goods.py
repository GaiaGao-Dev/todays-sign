"""Things that could be sold, drawn with the page's own art (made-up people).

usage: python3 lab8/goods/goods.py <out folder> <folder of the page> <lab8/nearby, for net.py> [picture of the card for clothes, 880x1320]
"""
import functools, http.server, pathlib, sys, threading, base64, json
sys.dont_write_bytecode = True; sys.path.insert(0, sys.argv[3]); import net
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=sys.argv[2])); threading.Thread(target=srv.serve_forever, daemon=True).start()
def outside(route):
    u = route.request.url
    if u.startswith('http://127.0.0.1') or u.startswith('data:') or u.startswith('blob:'): return route.continue_()
    if 'fonts.g' not in u: return route.abort()
    body, info = net.get(u); route.fulfill(status=info['status'], headers={'content-type': info.get('type') or 'application/octet-stream', 'access-control-allow-origin': '*'}, body=body) if info.get('status') else route.abort()
PAIR = pathlib.Path(__file__).with_name('two.js').read_text(encoding='utf-8'); JS = pathlib.Path(__file__).with_name('goods.js').read_text(encoding='utf-8'); OUT = pathlib.Path(sys.argv[1])
WEAR = {'wear': 'data:image/png;base64,' + base64.b64encode(open(sys.argv[4], 'rb').read()).decode()} if len(sys.argv) > 4 else {}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); page = b.new_page(viewport={'width': 390, 'height': 844}); page.route('**/*', outside)
    page.on('pageerror', lambda e: print('error', e)); page.on('console', lambda m: print('console', m.text) if 'Failed to load' not in m.text else None)
    page.add_init_script("window.__TS_NOW = new Date('2026-12-23T18:40:00').getTime();")
    page.goto('http://127.0.0.1:%d/index.html' % srv.server_address[1]); page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 2', timeout=90000)
    page.evaluate("window.__TS_HOLD = true"); page.evaluate(PAIR); r = page.evaluate('(' + JS.strip().rstrip(';') + ')(' + json.dumps(WEAR) + ')'); b.close()
cut = lambda s: base64.b64decode(s.split(',')[1])
(OUT / 'wall.jpg').write_bytes(cut(r['out']))
for n, s in zip(('couple', 'single', 'year'), r['raw']): (OUT / (n + '.png')).write_bytes(cut(s))
srv.shutdown(); print('written', OUT)
