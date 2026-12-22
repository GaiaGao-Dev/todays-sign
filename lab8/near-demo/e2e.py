"""e2e.py <site folder> <out prefix> [--spot flushing] [--lang both] [--mood calm] [--energy 0.55] [--now 2026-12-22T18:40:00] [--refuse]
One whole first visit on the merged page, by hand as far as headless Chrome allows: the Moon, the date, the hour and the city, the diet, today's
transits, the mood, the energy, and the three cards with real shops from real map tiles (net.py). Made-up birthday, public places only."""
import argparse, functools, http.server, json, pathlib, sys, threading, time
sys.dont_write_bytecode = True
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'nearby'))
import net
from PIL import Image
from playwright.sync_api import sync_playwright

A = argparse.ArgumentParser(); A.add_argument('folder'); A.add_argument('out')
for k, v in dict(spot='flushing', lang='both', mood='calm', energy='0.55', now='2026-12-22T18:40:00', city='chengdu', w='390', h='844').items(): A.add_argument('--' + k, default=v)
A.add_argument('--refuse', action='store_true'); O = A.parse_args()
SPOTS = {'union': (40.7359, -73.9911), 'flushing': (40.7596, -73.8300), 'nassau': (40.3487, -74.6593)}
LAT, LON = SPOTS[O.spot]; shots = []; asked = []; errs = []


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(pathlib.Path(O.folder).resolve())))
threading.Thread(target=srv.serve_forever, daemon=True).start()
url = 'http://127.0.0.1:%d/index.html' % srv.server_address[1]
T = 'window.__TS2'


def outside(route):
    u = route.request.url
    if u.startswith('http://127.0.0.1') or u.startswith('data:') or u.startswith('blob:'): return route.continue_()
    if 'fonts.g' not in u: asked.append(u)
    t0 = time.time(); body, info = net.get(u)
    if not info.get('status'): return route.abort()
    if 'fonts.g' not in u: time.sleep(max(0, min(1.0, info.get('seconds', .3)) - (time.time() - t0)))
    route.fulfill(status=info['status'], headers={'content-type': info.get('type') or 'application/octet-stream', 'access-control-allow-origin': '*'}, body=body)


with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    ctx = b.new_context(viewport={'width': int(O.w), 'height': int(O.h)}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN' if O.lang != 'en' else 'en-US', has_touch=True,
                        permissions=[] if O.refuse else ['geolocation'], geolocation={'latitude': LAT, 'longitude': LON, 'accuracy': 40})
    page = ctx.new_page()
    page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load' not in m.text else None)
    page.route('**/*', outside)
    page.add_init_script("window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('todays-sign-near-v1', JSON.stringify({ lang: '%s' })); }" % (O.now, O.lang))
    page.add_init_script("(() => { window.__geo = []; const g = navigator.geolocation, o = g.getCurrentPosition.bind(g); g.getCurrentPosition = function (ok, no, opt) { window.__geo.push({ at: Math.round(performance.now()), byHand: !!(navigator.userActivation && navigator.userActivation.hasBeenActive) }); return o(ok, no, opt); }; })();")
    if O.refuse: page.add_init_script("navigator.geolocation.getCurrentPosition = function (ok, no) { window.__geo.push({ refused: true }); setTimeout(() => no({ code: 1, message: 'denied' }), 5); };")

    def snap(name):
        f = '%s-%02d-%s.png' % (O.out, len(shots), name); page.screenshot(path=f); shots.append(f)

    def seal(): page.mouse.click(*page.evaluate("""() => { const L = window.__TS2.layout(); return [L.cardX + 444 * L.cardW / 880, L.cardY + 1201.6 * L.cardH / 1320]; }"""))

    def wheels(v):
        page.evaluate("""v => { const a = window.__TS2.V.ask; v.forEach((x, i) => { const d = a.drum.list[i]; d.p = d.to = x; d.v = 0; }); const b = document.querySelectorAll('#askChoices button');
          b[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })); b[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })); }""", v); page.wait_for_timeout(700)

    def step(): return page.evaluate(T + '.V.ask ? ' + T + '.V.ask.step : null')

    t0 = time.time(); page.goto(url); page.wait_for_function(T + ' && ' + T + '.layout() && ' + T + '.V.boot >= 2', timeout=90000); page.wait_for_timeout(1800); snap('moon')
    print('location asked for:', page.evaluate('JSON.stringify(window.__geo)'))
    if page.evaluate('!!' + T + '.V.duty'): page.evaluate("document.getElementById('moonContinue').click()")
    page.wait_for_function(T + '.V.boot >= 3', timeout=60000); page.wait_for_timeout(2600); print('step 1:', step())
    wheels([95, 5, 13]); snap('date'); seal(); page.wait_for_timeout(2400); print('step 2:', step())
    wheels([9, 30, page.evaluate("id => window.TSBirthplace.index(id)", O.city)]); snap('hour'); print('   the live line:', page.evaluate(T + '.V.ask.cap.bz || ' + T + '.V.ask.cap.hint || ""')); seal(); page.wait_for_timeout(2400); print('step 3:', step()); snap('diet')
    seal(); page.wait_for_timeout(5800); print('step after:', step(), '| kept:', page.evaluate("(() => { const S = %s.S, P = %s.D.person; return JSON.stringify({ btime: S.btime, btz: S.btz, askedHour: S.askedHour, houseSign: P.houseSign, sunSign: P.sunSign }); })()" % (T, T))); snap('today')
    page.evaluate(T + '.askMood()'); page.wait_for_timeout(1900); snap('mood'); page.evaluate(T + ".toEnergy('%s')" % O.mood); page.wait_for_timeout(1800)
    page.evaluate("(() => { const T = window.__TS2; T.setEnergy(T.V.mood, %s); window.__a = performance.now(); window.__z = null; const w = setInterval(() => { if (T.S.opened) { window.__z = performance.now(); clearInterval(w); } }, 16); T.confirmMood('%s', %s); })()" % (O.energy, O.mood, O.energy))
    page.wait_for_function('window.__z', timeout=30000); print('from the energy to the cards:', page.evaluate('Math.round(window.__z - window.__a)'), 'ms'); page.wait_for_timeout(3800)
    for i in (1, 2, 3):
        page.evaluate(T + '.goTo(%d)' % i); page.wait_for_timeout(2800); snap('card%d' % i)
    print('cards:'); [print('  ', x) for x in json.loads(page.evaluate("JSON.stringify(Object.keys(%s.D.rows).map(k => { const r = %s.D.rows[k]; return k + ' | ' + r.tz + ' | ' + r.te + ' | ' + r.nz + ' | ' + r.ne + ' | ' + (r.item.near ? r.item.near.why.zh : '(no shop)'); }))" % (T, T)))]
    print('state:', page.evaluate("(() => { const N = %s.near(), f = N.find; return JSON.stringify({ state: f.state, why: f.why, answered: f.answered, failed: f.failed, hours: f.hours, places: f.places().length, miss: N.miss }); })()" % T))
    page.reload(); page.wait_for_function(T + ' && ' + T + '.layout() && ' + T + '.V.boot >= 2', timeout=90000); page.wait_for_timeout(3000); print('opened again, the hour asked again?', step(), '| errors:', errs[:6], '| asked outside:', len(asked), '| seconds', round(time.time() - t0))
    b.close()
srv.shutdown()
tiles = [Image.open(f).convert('RGB') for f in shots]; h = 1000; tiles = [t.resize((int(t.width * h / t.height), h), Image.LANCZOS) for t in tiles]
for part, name in ((tiles[:5], 'a'), (tiles[5:], 'b')):
    if not part: continue
    s = Image.new('RGB', (sum(t.width for t in part) + 10 * (len(part) - 1), h), (120, 120, 120)); x = 0
    for t in part: s.paste(t, (x, 0)); x += t.width + 10
    s.save('%s-sheet-%s.jpg' % (O.out, name), quality=88)
print('sheets:', O.out + '-sheet-a.jpg', O.out + '-sheet-b.jpg')
