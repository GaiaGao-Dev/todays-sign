"""cap.py <site folder> <name> [--look quiet] [--only chart,eat,energy] [--lang both] [--w 390 --h 844]
The pages of the sample, taken from the real page: the chart, the energy question (two moods, two levels), and the eat / drink cards with real
shops (kept map tiles, the public spot in Flushing). Made-up birthday. One browser."""
import argparse, functools, http.server, pathlib, sys, threading, time, json
sys.dont_write_bytecode = True
sys.path.insert(0, '/home/claude/ts-near/lab8/nearby')
import net
from playwright.sync_api import sync_playwright
A = argparse.ArgumentParser(); A.add_argument('folder'); A.add_argument('name'); A.add_argument('--look', default=''); A.add_argument('--gold', default=''); A.add_argument('--only', default='chart,energy,eat,drink'); A.add_argument('--lang', default='both'); A.add_argument('--w', type=int, default=390); A.add_argument('--h', type=int, default=844); A.add_argument('--reduced', action='store_true'); A.add_argument('--birth', default='1995-06-14')
O = A.parse_args(); only = O.only.split(','); out = '/home/claude/ts-live/out/style/shots/' + O.name; errs = []


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(pathlib.Path(O.folder).resolve())))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:%d/index.html%s' % (srv.server_address[1], ('?look=' + O.look + ('&gold=' + O.gold if O.gold else '')) if O.look else '')
T = 'window.__TS2'


def outside(route):
    u = route.request.url
    if u.startswith('http://127.0.0.1') or u.startswith('data:') or u.startswith('blob:'): return route.continue_()
    body, info = net.get(u)
    if not info.get('status'): return route.abort()
    route.fulfill(status=info['status'], headers={'content-type': info.get('type') or 'application/octet-stream', 'access-control-allow-origin': '*'}, body=body)


seed = {'lang': O.lang, 'birth': O.birth, 'btime': '09:30', 'btz': 'chengdu', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'pendingDiet': False, 'askedHour': True}


def start(p):
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': O.w, 'height': O.h}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN' if O.lang != 'en' else 'en-US', has_touch=True, reduced_motion='reduce' if O.reduced else 'no-preference',
                        permissions=['geolocation'], geolocation={'latitude': 40.7596, 'longitude': -73.8300, 'accuracy': 40})
    page = ctx.new_page(); page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e) + ' :: ' + str(getattr(e, 'stack', ''))[:900])); page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load' not in m.text else None)
    page.route('**/*', outside)
    page.add_init_script("window.__TS_NOW = new Date('2026-12-22T18:40:00').getTime(); if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('todays-sign-near-v1', %s); }" % json.dumps(json.dumps(seed)))
    page.goto(url); page.wait_for_function(T + ' && ' + T + '.layout() && ' + T + '.V.boot >= 2', timeout=90000); page.wait_for_timeout(500)
    if page.evaluate('!!' + T + '.V.duty'): page.evaluate("document.getElementById('moonContinue').click()")
    page.wait_for_function(T + '.V.boot >= 3', timeout=60000); return b, page


if __name__ == '__main__':
    t0 = time.time()
    with sync_playwright() as p:
        b, page = start(p)

        def snap(n): page.screenshot(path='%s-%s.png' % (out, n)); print('  ', n, round(time.time() - t0, 1), 's')

        if 'chart' in only: page.wait_for_timeout(6200); snap('chart')
        if 'energy' in only or 'eat' in only or 'drink' in only:
            moods = ['calm', 'restless'] if 'energy' in only else ['calm']
            for k, m in enumerate(reversed(moods)):
                page.evaluate(T + '.V.mood || ' + T + '.askMood()'); page.wait_for_timeout(1500); page.evaluate(T + ".toEnergy('%s')" % m); page.wait_for_timeout(1500)
                if 'energy' in only:
                    for e, n in ((.18, 'lo'), (.80, 'hi')): page.evaluate(T + '.setEnergy(' + T + '.V.mood, %s)' % e); page.wait_for_timeout(2300); snap('energy-%s-%s' % (m, n))
                if m != moods[0]: page.evaluate(T + ".V.mood.step = null; " + T + ".V.mood.go = null"); page.wait_for_timeout(300)
            if 'eat' in only or 'drink' in only:
                page.evaluate(T + '.setEnergy(' + T + '.V.mood, .55)'); page.evaluate(T + ".confirmMood('calm', .55)"); page.wait_for_function(T + '.S.opened', timeout=30000); page.wait_for_timeout(3800)
                for i, n in ((2, 'eat'), (3, 'drink')):
                    if n in only: page.evaluate(T + '.goTo(%d)' % i); page.wait_for_timeout(3000); snap(n)
        print('errors:', errs[:6], '| seconds', round(time.time() - t0)); b.close()
    srv.shutdown()
