"""Opens the page of two birthdays as a visitor would, in Chrome, and looks at what comes out (for Safari's engine: try_two_webkit.py).

usage: python3 lab8/goods/try_two.py <folder with two.html> <lab8/nearby, for net.py> <folder for the pictures> [sample]
With "sample" it first draws two-sample.jpg (made-up people) into the page's folder.
"""
import base64, functools, http.server, pathlib, sys, threading
sys.dont_write_bytecode = True; sys.path.insert(0, sys.argv[2]); import net
from playwright.sync_api import sync_playwright
SITE, OUT = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[3]); OUT.mkdir(parents=True, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(SITE))); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = 'http://127.0.0.1:%d/two.html' % srv.server_address[1]
asked, wrong = set(), []
def outside(route):
    u = route.request.url
    if u.startswith(('http://127.0.0.1', 'data:', 'blob:')): return route.continue_()
    asked.add(u.split('/')[2])
    if 'fonts.g' not in u: return route.abort()
    body, info = net.get(u); route.fulfill(status=info['status'], headers={'content-type': info.get('type') or 'application/octet-stream', 'access-control-allow-origin': '*'}, body=body) if info.get('status') else route.abort()
def opened(b, lang='zh-CN', **k):
    c = b.new_context(viewport={'width': k.pop('w', 390), 'height': k.pop('h', 844)}, device_scale_factor=2, locale=lang, timezone_id='America/New_York', **k); p = c.new_page(); p.route('**/*', outside)
    p.on('pageerror', lambda e: wrong.append('page error: ' + str(e))); p.on('console', lambda m: wrong.append('console: ' + m.text) if m.type == 'error' else None); return p
def fill(p, a, b=None, line=''):
    p.fill('#d1', a[0]); p.fill('#t1', a[1]); p.select_option('#c1', a[2])
    if b: p.fill('#d2', b[0]); p.fill('#t2', b[1]); p.select_option('#c2', b[2])
    p.fill('#line', line); p.click('#go'); p.wait_for_selector('#done:not([hidden])', timeout=60000); p.wait_for_timeout(900)
SARA, JO = ('1995-06-14', '09:30', 'shanghai'), ('1996-02-15', '20:12', 'newyork')
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    if 'sample' in sys.argv[4:]:
        p = opened(b); p.goto(URL); p.wait_for_function('window.__TWO')
        s = p.evaluate("""async (l) => { await window.__TWO.ready(l); const s = window.__TWO.draw({ a: ['1995-06-14', '09:30', 'shanghai'], b: ['1996-02-15', '20:12', 'newyork'], line: l }), c = document.createElement('canvas'); c.width = 1000; c.height = 800; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, 1000, 800); return c.toDataURL('image/jpeg', .86); }""", 'the night we met · Union Square'); (SITE / 'two-sample.jpg').write_bytes(base64.b64decode(s.split(',')[1])); p.context.close()
    p = opened(b); p.goto(URL); p.wait_for_load_state('networkidle'); p.screenshot(path=str(OUT / 'zh-1.png')); p.screenshot(path=str(OUT / 'zh-1-full.png'), full_page=True)
    p.click('#go'); assert '生日' in p.inner_text('#wrong'); fill(p, SARA, JO, '那天晚上在 Union Square'); p.screenshot(path=str(OUT / 'zh-2.png'), full_page=True); print('threads', p.locator('#threadsList li').all_inner_texts())
    with p.expect_download() as d: p.click('#keep')
    d.value.save_as(str(OUT / 'kept.jpg')); print('kept', d.value.suggested_filename, (OUT / 'kept.jpg').stat().st_size)
    p.click('#again'); p.wait_for_timeout(500); assert p.input_value('#d1') == SARA[0]; p.fill('#d2', ''); p.fill('#line', 'born under a kind sky'); p.click('#go'); p.wait_for_selector('#done:not([hidden])', timeout=60000); p.wait_for_timeout(900); p.screenshot(path=str(OUT / 'zh-3-one.png'), full_page=True); p.context.close()
    p = opened(b, 'en-US', w=375, h=667); p.goto(URL); p.wait_for_load_state('networkidle'); p.screenshot(path=str(OUT / 'en-1.png'), full_page=True); fill(p, ('1995-06-10', '', ''), ('1993-02-08', '', ''), 'twelve years, two cities, one very patient dog'[:40]); p.screenshot(path=str(OUT / 'en-2.png'), full_page=True)
    print('wider than the screen by', p.evaluate('document.documentElement.scrollWidth - innerWidth')); p.context.close(); b.close()
srv.shutdown(); print('asked of', sorted(asked)); print('wrong:', wrong or 'nothing'); sys.exit(1 if wrong else 0)
