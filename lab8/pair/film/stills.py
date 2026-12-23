"""the app's own mood and energy pages, zh, at 390x844 @3, for the first seconds of the film"""
import os, functools, http.server, json, pathlib, sys, threading
sys.dont_write_bytecode = True; sys.path.insert(0, os.environ['NEAR']); import net
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=os.environ['SITE'])); threading.Thread(target=srv.serve_forever, daemon=True).start()
def outside(route):
    u = route.request.url
    if u.startswith('http://127.0.0.1') or u.startswith('data:') or u.startswith('blob:'): return route.continue_()
    b, i = net.get(u); route.fulfill(status=i['status'], headers={'content-type': i.get('type') or 'application/octet-stream', 'access-control-allow-origin': '*'}, body=b) if i.get('status') else route.abort()
T = 'window.__TS2'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); c = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True, permissions=['geolocation'], geolocation={'latitude': 40.7359, 'longitude': -73.9911, 'accuracy': 40}); g = c.new_page(); g.route('**/*', outside)
    keep = {'lang': 'zh', 'birth': '1995-06-14', 'btime': '09:30', 'btz': 'chengdu', 'gender': 'f', 'R': {}, 'askedHour': True, 'hintSwipe': True, 'hintHold': True, 'hintBead': True}
    g.add_init_script("window.__TS_NOW = new Date('2026-12-22T19:10:00').getTime(); localStorage.setItem('todays-sign-near-v1', %s);" % json.dumps(json.dumps(keep)))
    g.goto('http://127.0.0.1:%d/index.html' % srv.server_address[1]); g.wait_for_function(T + ' && ' + T + '.layout() && ' + T + '.V.boot >= 2', timeout=90000)
    g.evaluate("(() => { const m = document.getElementById('moonContinue'); if (m && window.__TS2.V.duty) m.click(); })()"); g.wait_for_function(T + '.V.boot >= 3', timeout=60000); g.wait_for_timeout(1500)
    g.evaluate(T + ".askMood()"); g.wait_for_timeout(1500); print(g.evaluate("JSON.stringify(Object.keys(window.__TS2)) + JSON.stringify({m: window.__TS2.V.mood})")[:900])
    for i in range(6): g.screenshot(path=os.environ['WORK'] + '/mood%d.png' % i); g.mouse.move(330, 420); g.mouse.down(); g.mouse.move(60, 420, steps=8); g.mouse.up(); g.wait_for_timeout(900); print(i, g.evaluate("JSON.stringify(window.__TS2.V.mood)"))
    g.evaluate(T + ".toEnergy('calm')"); g.wait_for_timeout(1400); g.evaluate("(() => { const T = window.__TS2; T.setEnergy(T.V.mood, 0.55); })()"); g.wait_for_timeout(900); g.screenshot(path=os.environ['WORK'] + '/energy.png'); b.close()
srv.shutdown()
