"""Shared by the scripts beside it: serves a folder on localhost and opens the page in headless Chrome as a phone would show it.
Only made-up birthdays are used here."""
import contextlib, functools, http.server, json, os, pathlib, threading
from playwright.sync_api import sync_playwright

KEY = 'todays-sign-near-v1'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve(folder):
    h = functools.partial(Quiet, directory=str(folder))
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


@contextlib.contextmanager
def phone(folder, now='2026-12-22T13:10:00', state=None, w=390, h=844, tz='America/New_York', locale='zh-CN', reduced=False, query='', dsf=2, fonts=True, seen=None):
    """yields (page, errors). state: what the page finds in its storage; None: a first visit."""
    srv = serve(pathlib.Path(folder).resolve())
    url = 'http://127.0.0.1:%d/index.html%s' % (srv.server_address[1], query)
    proxy = os.environ.get('HTTPS_PROXY')
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'], proxy={'server': proxy, 'bypass': '127.0.0.1,localhost'} if proxy and fonts else None)
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, timezone_id=tz, locale=locale, has_touch=True, reduced_motion='reduce' if reduced else 'no-preference', permissions=[])
        page = ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'ERR_' not in m.text and 'Failed to load' not in m.text else None)
        if seen is not None: page.on('response', lambda r: seen.append((r.url, int(r.headers.get('content-length') or 0))))
        # no location, no places: this is not what is being looked at here
        page.route('**/api/interpreter', lambda r: r.abort())
        page.add_init_script("window.__TS_NOW = new Date('%s').getTime();" % now)
        page.add_init_script("if (navigator.geolocation) navigator.geolocation.getCurrentPosition = function (ok, err) { setTimeout(function () { err && err({ code: 1 }); }, 5); };")
        if state is not None:
            page.add_init_script("if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('%s', %s); }" % (KEY, json.dumps(json.dumps(state))))
        page.goto(url)
        page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 2', timeout=90000)
        try:
            yield page, errs
        finally:
            b.close(); srv.shutdown()


def leave_moon(page):
    """the page opens on today's Moon; a tap goes on to the cards"""
    page.wait_for_timeout(1200)
    if page.evaluate('!!window.__TS2.V.duty'):
        page.evaluate("document.getElementById('moonContinue').click()")
    page.wait_for_function('window.__TS2.V.boot >= 3', timeout=60000)


def card_xy(page, x, y):
    """a place on the first card, given in the painting's own measure (880 by 1320), on the screen"""
    return page.evaluate("""([x, y]) => { const L = window.__TS2.layout(); return [L.cardX + x * L.cardW / 880, L.cardY + y * L.cardH / 1320]; }""", [x, y])
