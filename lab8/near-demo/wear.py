"""wear.py <site folder> <out prefix> [--sky wind|cold|snow|rain|cool|mild|hot|none|slow|real] [--answer no|yes] [--lang zh|en|both] [--mood calm] [--energy 0.55] [--now 2026-12-23T12:40:00]
[--w 390 --h 844] [--spot union|flushing|abroad|refused] [--gender f|m|] [--birth 1995-06-14] [--hour 09:30|none] [--reduced] [--cards 0,1,2] [--stay N: come back a second time]
The third question and the card of the clothes, for a made-up person, by taps: the page of the energy, the four cards, the backs. The weather is made up (--sky), but for real, which is
one real reply kept by net.py. Prints the outfit, its words, what was asked of the weather service, and whether words ran out of the card or the screen."""
import argparse, functools, http.server, json, pathlib, sys, threading, time
sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'nearby'))
import net
from PIL import Image
from playwright.sync_api import sync_playwright
A = argparse.ArgumentParser(); A.add_argument('folder'); A.add_argument('out')
for k, v in dict(sky='wind', answer='no', lang='zh', mood='calm', energy='0.55', now='2026-12-23T12:40:00', w='390', h='844', spot='union', gender='f', birth='1995-06-14', hour='09:30', city='chengdu', cards='1,2', again='0', scale='2').items(): A.add_argument('--' + k, default=v)
A.add_argument('--reduced', action='store_true'); A.add_argument('--backs', action='store_true'); O = A.parse_args(); errs, shots, asked = [], [], []
SPOT = {'union': (40.7359, -73.9911), 'flushing': (40.7596, -73.8300), 'abroad': (35.6595, 139.7005), 'refused': None}[O.spot]
F = {'wind': (38, 45, 19, 5, 'Partly Sunny'), 'cold': (26, 36, 8, 0, 'Mostly Sunny'), 'snow': (24, 31, 10, 80, 'Snow Likely'), 'rain': (46, 51, 12, 85, 'Rain'), 'cool': (47, 53, 7, 5, 'Mostly Cloudy'), 'mild': (60, 69, 6, 0, 'Sunny'), 'hot': (77, 88, 5, 0, 'Sunny')}


def weather(url):
    """the two replies of api.weather.gov, made up: the grid of a place, then its hours"""
    asked.append(url)
    if O.sky == 'none': return None
    if O.sky == 'real': return net.get('https://api.weather.gov/points/40.74,-73.99' if '/points/' in url else url)[0]
    if '/points/' in url: return json.dumps({'properties': {'forecastHourly': 'https://api.weather.gov/gridpoints/OKX/34,43/forecast/hourly'}}).encode()
    lo, hi, wind, pop, says = F['cool' if O.sky == 'slow' else O.sky]; t0 = time.mktime(time.strptime(O.now[:13], '%Y-%m-%dT%H')); out = []
    for i in range(30):
        s, e = t0 + 3600 * i, t0 + 3600 * (i + 1); iso = lambda t: time.strftime('%Y-%m-%dT%H:00:00', time.localtime(t)) + time.strftime('%z', time.localtime(t))[:3] + ':00'
        out.append({'startTime': iso(s), 'endTime': iso(e), 'temperature': round(lo + (hi - lo) * (0.5 + 0.5 * __import__('math').sin(i / 2.2))), 'temperatureUnit': 'F', 'probabilityOfPrecipitation': {'value': pop}, 'windSpeed': '%d mph' % wind, 'shortForecast': says, 'isDaytime': True})
    return json.dumps({'properties': {'periods': out}}).encode()


import os
os.environ['TZ'] = 'America/New_York'; time.tzset()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(pathlib.Path(O.folder).resolve()))); threading.Thread(target=srv.serve_forever, daemon=True).start()
def outside(route):
    u = route.request.url
    if u.startswith('http://127.0.0.1') or u.startswith('data:') or u.startswith('blob:'): return route.continue_()
    if 'api.weather.gov' in u:
        if O.sky == 'slow': time.sleep(6)
        body = weather(u); return route.abort() if body is None else route.fulfill(status=200, headers={'content-type': 'application/geo+json', 'access-control-allow-origin': '*'}, body=body)
    body, info = net.get(u)
    if not info.get('status'): return route.abort()
    route.fulfill(status=info['status'], headers={'content-type': info.get('type') or 'application/octet-stream', 'access-control-allow-origin': '*'}, body=body)
T = 'window.__TS2'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    kw = dict(permissions=['geolocation'], geolocation={'latitude': SPOT[0], 'longitude': SPOT[1], 'accuracy': 40}) if SPOT else {}
    ctx = b.new_context(viewport={'width': int(O.w), 'height': int(O.h)}, device_scale_factor=float(O.scale), timezone_id='America/New_York', locale='zh-CN', has_touch=True, reduced_motion='reduce' if O.reduced else 'no-preference', **kw)
    page = ctx.new_page(); page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e))); page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load' not in m.text else None); page.route('**/*', outside)
    keep = {'lang': O.lang, 'birth': O.birth, 'btime': '' if O.hour == 'none' else O.hour, 'btz': 'here' if O.hour == 'none' else O.city, 'gender': O.gender, 'R': {}, 'askedHour': True, 'hintSwipe': True, 'hintHold': True, 'hintBead': True}
    page.add_init_script("window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('todays-sign-near-v1', %s); }" % (O.now, json.dumps(json.dumps(keep))))
    def snap(name): f = '%s-%s.png' % (O.out, name); page.screenshot(path=f); shots.append(f)
    def opened():
        page.goto('http://127.0.0.1:%d/index.html' % srv.server_address[1]); page.wait_for_function(T + ' && ' + T + '.layout() && ' + T + '.V.boot >= 2', timeout=90000)
        page.evaluate("(() => { const m = document.getElementById('moonContinue'); if (m && window.__TS2.V.duty) m.click(); })()"); page.wait_for_function(T + '.V.boot >= 3', timeout=60000); page.wait_for_timeout(1200)
    opened(); page.evaluate(T + ".askMood()"); page.wait_for_timeout(900); page.evaluate(T + ".toEnergy('%s')" % O.mood); page.wait_for_timeout(900); page.evaluate("(() => { const T = window.__TS2; T.setEnergy(T.V.mood, %s); })()" % O.energy); page.wait_for_timeout(1500); snap('energy')
    at = page.evaluate("no => { const L = window.__TS2.layout(), M = L.mood, q = no ? M.ok : M.done || M.ok; return [q.x + q.w / 2, q.y + q.h / 2, !!M.done]; }", O.answer == 'no'); t0 = time.time(); page.mouse.click(at[0], at[1]); page.wait_for_timeout(160); snap('lit')
    page.wait_for_function(T + '.S.opened', timeout=40000); print('two buttons:', at[2], '| dealt after %.1f s' % (time.time() - t0)); page.wait_for_timeout(3400)
    def tap(): page.mouse.click(*page.evaluate("() => { const L = window.__TS2.layout(); return [L.cx, L.cardY + L.cardH * 0.42]; }"))
    n = page.evaluate(T + '.D.picks.length'); print('cards:', n + 1, page.evaluate('Object.keys(' + T + '.D.rows).join()'), '| in front:', page.evaluate(T + '.V.pos'))
    for i in [int(x) for x in O.cards.split(',')]:
        if i > n: continue
        page.evaluate(T + '.goTo(%d)' % i); page.wait_for_timeout(2600); snap('card%d' % i)
        if i == 1 or O.backs:
            tap(); page.wait_for_timeout(1100); snap('card%d-back' % i)
            if O.lang == 'both': tap(); page.wait_for_timeout(1100); snap('card%d-back2' % i)
            tap(); page.wait_for_timeout(1000)
    print(page.evaluate("""() => { const T = window.__TS2, w = T.S.opened.wear; if (!w) return 'no clothes'; const t = window.TSWear.words(w, window.TSEngine), L = T.layout(); T.V.pos = T.V.to = 1; return [['outer', 'top', 'dress', 'bottom', 'shoes', 'accent', 'extra', 'main', 'el', 'who'].map(k => k + ' ' + (w[k] || '-')).join(', '), JSON.stringify(w.wx), JSON.stringify(w.buy), t.name.join(' / '), t.note.join(' / '), t.fit.zh, t.fit.en].concat(t.full.map(b => b.t.zh + ': ' + b.zh)).concat(t.full.map(b => b.t.en + ': ' + b.en)).join('\\n'); }"""))
    print('size of the words on the back, in pixels:', page.evaluate("""() => { const T = window.__TS2, L = T.layout(), out = []; T.D.picks.forEach((q, k) => { const i = k + 1, was = T.V.back, pos = T.V.pos; T.V.pos = i; T.V.back = { i: i, a: 0, b: 1, t: -9 }; const st = T.state(60); (st.back ? st.back.pages : []).forEach(p => out.push(i + p.lang + ' ' + (window.TSScene.backPage(st, p, L.cardW * (window.devicePixelRatio || 1))._at * L.cardW / 880).toFixed(1))); T.V.back = was; T.V.pos = pos; }); return out.join('  '); }"""))
    for k in range(int(O.again)): # the same day, come back to
        was = page.evaluate('JSON.stringify(' + T + '.S.opened)'); page.close(); page = ctx.new_page(); page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e))); page.route('**/*', outside)
        page.add_init_script("window.__TS_NOW = new Date('%s').getTime(); localStorage.setItem('todays-sign-near-v1', %s);" % (O.now, json.dumps(json.dumps(dict(keep, opened=json.loads(was)))))); m = len(asked); opened(); page.wait_for_timeout(1500); page.evaluate(T + '.goTo(1)'); page.wait_for_timeout(2600); snap('again%d' % k)
        print('come back:', page.evaluate(T + '.D.picks.length'), 'cards,', 'same cards' if page.evaluate('JSON.stringify(' + T + '.S.opened.wear || null)') == json.dumps(json.loads(was).get('wear'), separators=(',', ':'), ensure_ascii=False) else 'NOT THE SAME', '| weather asked again:', len(asked) - m)
    print('asked of the weather:', asked); print('kept:', page.evaluate("Object.keys(localStorage).join() + ' ' + (localStorage.getItem('todays-sign-near-v1') || '').length")); print('told:', page.evaluate("document.querySelector('canvas').getAttribute('aria-label')")[:420]); print('errors:', errs[:6]); b.close()
srv.shutdown()
t = [Image.open(f).convert('RGB') for f in shots]; h = 1000; t = [x.resize((int(x.width * h / x.height), h), Image.LANCZOS) for x in t]; s = Image.new('RGB', (sum(x.width for x in t) + 10 * (len(t) - 1), h), (120, 120, 120)); q = 0
for x in t: s.paste(x, (q, 0)); q += x.width + 10
s.save(O.out + '-sheet.jpg', quality=88); print('sheet:', O.out + '-sheet.jpg', s.size)
