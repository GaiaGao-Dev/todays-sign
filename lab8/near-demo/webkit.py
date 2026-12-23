"""webkit.py <page folder> <out prefix> [--spot flushing] [--lang both] [--mood calm] [--energy 0.55] [--now 2026-12-22T18:40:00] [--city chengdu] [--wear no|yes] [--sky wind]
--wear: how the third question is answered, by a tap on its button (not dressed yet: the card of the clothes comes first; the weather is made up, sky.py). Without it the energy is confirmed as a page without that question would.
The same first visit as e2e.py, in WebKit, the engine of Safari and of every browser on an iPhone (apt-get install webkit2gtk-driver xvfb). It is the
engine only: no iOS, no system dialog, no touch. The page is served with a small script put before everything else, which sets the clock, answers for the
location with a public spot, and sends what goes outside through net.py (kept real map tiles). Made-up birthday."""
import argparse, base64, html, http.server, json, mimetypes, os, pathlib, re, subprocess, sys, threading, time, urllib.parse, urllib.request
sys.dont_write_bytecode = True; sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent), str(pathlib.Path(__file__).resolve().parents[1] / 'nearby')]
import net, sky
from PIL import Image

A = argparse.ArgumentParser(); A.add_argument('folder'); A.add_argument('out')
for k, v in dict(spot='flushing', lang='both', mood='calm', energy='0.55', now='2026-12-22T18:40:00-05:00', city='chengdu', w='390', h='844', wear='', sky='wind').items(): A.add_argument('--' + k, default=v)
O = A.parse_args(); ROOT = pathlib.Path(O.folder).resolve(); SPOTS = {'union': (40.7359, -73.9911), 'flushing': (40.7596, -73.8300), 'nassau': (40.3487, -74.6593)}; LAT, LON = SPOTS[O.spot]
FIRST = """<script>(function () {
  window.__TS_NOW = new Date('%s').getTime(); window.__errs = [];
  window.addEventListener('error', function (e) { __errs.push(String(e.message) + ' @' + e.lineno); }); window.addEventListener('unhandledrejection', function (e) { __errs.push('promise: ' + String(e.reason && e.reason.message || e.reason)); });
  var f = window.fetch; window.__out = []; window.fetch = function (u, o) { u = String(u && u.url || u); if (/^https?:/.test(u) && u.indexOf(location.origin) !== 0) { __out.push(u.split('?')[0]); u = '/__out?u=' + encodeURIComponent(u); } return f.call(window, u, o); };
  var g = { getCurrentPosition: function (ok) { window.__geo = (window.__geo || 0) + 1; setTimeout(function () { ok({ coords: { latitude: %f, longitude: %f, accuracy: 40 }, timestamp: Date.now() }); }, 400); }, watchPosition: function () { return 0; }, clearWatch: function () {} };
  try { Object.defineProperty(navigator, 'geolocation', { get: function () { return g; }, configurable: true }); } catch (e) { __errs.push('geo stub: ' + e.message); }
  if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.clear(); localStorage.setItem('todays-sign-near-v1', JSON.stringify({ lang: '%s' })); }
})();</script>""" % (O.now, LAT, LON, O.lang)


class H(http.server.BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def send(self, code, typ, body):
        self.send_response(code); self.send_header('content-type', typ); self.send_header('content-length', str(len(body))); self.end_headers()
        try: self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError): pass

    def do_GET(self):
        p = urllib.parse.urlsplit(self.path)
        if p.path == '/__out':
            u = urllib.parse.parse_qs(p.query)['u'][0]
            if 'api.weather.gov' in u: body = sky.reply(u, O.sky, O.now); return self.send(200, 'application/geo+json', body) if body else self.send(502, 'text/plain', b'')
            body, info = net.get(u)
            if not info.get('status'): return self.send(502, 'text/plain', b'')
            typ = info.get('type') or 'application/octet-stream'
            if 'css' in typ or 'fonts.googleapis' in u: body = body.replace(b'https://fonts.gstatic.com', b'/__out?u=https://fonts.gstatic.com'); typ = 'text/css'
            return self.send(info['status'], typ, body)
        f = ROOT / (p.path.lstrip('/') or 'index.html')
        if not f.is_file(): return self.send(404, 'text/plain', b'')
        body = f.read_bytes()
        if f.name == 'index.html': t = re.sub(r'https://fonts\.googleapis\.com/css2\?[^"\')]+', lambda m: '/__out?u=' + urllib.parse.quote(html.unescape(m.group(0)), safe=''), body.decode('utf-8')); body = (t.replace('<head>', '<head>' + FIRST, 1) if '<head>' in t else FIRST + t).encode('utf-8')
        self.send(200, mimetypes.guess_type(f.name)[0] or 'application/octet-stream', body)


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start(); URL = 'http://127.0.0.1:%d/index.html' % srv.server_address[1]
env = {k: v for k, v in os.environ.items() if 'proxy' not in k.lower()}; env.update(DISPLAY=':97', GDK_SCALE='2', TZ='America/New_York', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS='1', LIBGL_ALWAYS_SOFTWARE='1')
xv = subprocess.Popen(['Xvfb', ':97', '-screen', '0', '1400x2200x24'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
drv = subprocess.Popen(['WebKitWebDriver', '--port=4477'], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)


def call(method, path, data=None, wait=120):
    q = urllib.request.Request('http://127.0.0.1:4477' + path, method=method, data=None if data is None else json.dumps(data).encode(), headers={'content-type': 'application/json'})
    try:
        with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(q, timeout=wait) as r: return json.loads(r.read())['value']
    except urllib.error.HTTPError as e: raise RuntimeError(e.read().decode()[:400])


shots = []
try:
    s = call('POST', '/session', {'capabilities': {'alwaysMatch': {'webkitgtk:browserOptions': {'binary': '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', 'args': ['--automation']}}}}); S = '/session/' + s['sessionId']
    js = lambda code, *a: call('POST', S + '/execute/sync', {'script': code, 'args': list(a)})
    print('engine:', js('return navigator.userAgent'))
    call('POST', S + '/window/rect', {'width': int(O.w), 'height': int(O.h) + 60}); call('POST', S + '/url', {'url': URL})

    def until(cond, sec=90):
        t = time.time()
        while time.time() - t < sec:
            if js('try { return !!(%s); } catch (e) { return false; }' % cond): return round(time.time() - t, 1)
            time.sleep(.25)
        raise RuntimeError('waited %d s for %s; errors: %s' % (sec, cond, js('return JSON.stringify(window.__errs)')))

    def snap(name): f = '%s-%02d-%s.png' % (O.out, len(shots), name); open(f, 'wb').write(base64.b64decode(call('GET', S + '/screenshot'))); shots.append(f)
    def click(x, y): call('POST', S + '/actions', {'actions': [{'type': 'pointer', 'id': 'm', 'parameters': {'pointerType': 'mouse'}, 'actions': [{'type': 'pointerMove', 'x': int(x), 'y': int(y)}, {'type': 'pointerDown', 'button': 0}, {'type': 'pause', 'duration': 60}, {'type': 'pointerUp', 'button': 0}]}]})
    def seal(): click(*js('var L = window.__TS2.layout(); return [L.cardX + 444 * L.cardW / 880, L.cardY + 1201.6 * L.cardH / 1320];'))
    def wheels(v): js("""var v = arguments[0], a = window.__TS2.V.ask; v.forEach(function (x, i) { var d = a.drum.list[i]; d.p = d.to = x; d.v = 0; }); var b = document.querySelectorAll('#askChoices button');
        b[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })); b[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));""", v); time.sleep(.8)
    step = lambda: js('var a = window.__TS2.V.ask; return a ? a.step : null')

    print('drawn after', until('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 2'), 's; view', js('return innerWidth + "x" + innerHeight + " @" + devicePixelRatio')); time.sleep(2); snap('moon')
    if js('return !!window.__TS2.V.duty'): js("document.getElementById('moonContinue').click()")
    until('window.__TS2.V.boot >= 3'); time.sleep(3); print('step 1:', step(), '| location asked:', js('return window.__geo || 0'))
    wheels([95, 5, 13]); snap('date'); seal(); time.sleep(3); print('step 2:', step()); wheels([9, 30, js('return window.TSBirthplace.index(arguments[0])', O.city)]); snap('hour'); seal(); time.sleep(3); print('step 3:', step()); snap('diet')
    seal(); time.sleep(7); print('kept:', js("var S = window.__TS2.S, P = window.__TS2.D.person; return JSON.stringify({ btime: S.btime, btz: S.btz, houseSign: P.houseSign, sunSign: P.sunSign, asc: P.ascLon });")); snap('today')
    js('window.__TS2.askMood()'); time.sleep(2.5); snap('mood'); js("window.__TS2.toEnergy(arguments[0])", O.mood); time.sleep(2.5); snap('energy')
    js("var T = window.__TS2; T.setEnergy(T.V.mood, arguments[1]); if (!arguments[2]) T.confirmMood(arguments[0], arguments[1]);", O.mood, float(O.energy), O.wear)
    if O.wear: time.sleep(1); snap('third'); click(*js('var M = window.__TS2.layout().mood, q = arguments[0] ? M.ok : M.done; return [q.x + q.w / 2, q.y + q.h / 2];', O.wear == 'no'))
    print('cards after', until('window.__TS2.S.opened', 60), 's'); time.sleep(5)
    for i in range(1, js('return window.__TS2.D.picks.length') + 1):
        js('window.__TS2.goTo(arguments[0])', i); time.sleep(3.5); snap('card%d' % i)
        if js('var D = window.__TS2.D, r = D.rows[D.picks[arguments[0] - 1].slot || ["go", "eat", "drink"][arguments[0] - 1]]; return !!(r && r.full);', i): # the picture tapped: the whole reason on the back
            click(*js('var L = window.__TS2.layout(); return [L.cx, L.cardY + L.cardH * 0.42];')); time.sleep(1.2); snap('card%d-back' % i); print('   card', i, 'lies on its face:', js('return !!(window.__TS2.V.back && window.__TS2.V.back.b)'))
    for x in json.loads(js("var D = window.__TS2.D; return JSON.stringify(Object.keys(D.rows).map(function (k) { var r = D.rows[k]; return [k, r.tz, r.te, r.nz, r.ne, r.item.near ? (r.item.near.fit || r.item.near.why).zh : '(no shop)'].join(' | '); }));")): print('  ', x)
    print('state:', js("var f = window.__TS2.near().find; return JSON.stringify({ state: f.state, why: f.why, answered: f.answered, failed: f.failed, hours: f.hours, places: f.places().length });"))
    print('a frame takes', js("var T = window.__TS2, a = performance.now(); for (var i = 0; i < 6; i++) T.drawAt && T.drawAt(performance.now() / 1000 + i / 60); return Math.round((performance.now() - a) / 6);"), 'ms here (no graphics card)'); print('errors:', js('return JSON.stringify(window.__errs)'))
    call('DELETE', S)
finally:
    drv.terminate(); xv.terminate(); srv.shutdown()
h = 1000; tiles = [Image.open(f).convert('RGB') for f in shots]; tiles = [t.resize((round(t.width * h / t.height), h), Image.LANCZOS) for t in tiles]
for part, name in ((tiles[:5], 'a'), (tiles[5:], 'b')):
    if part:
        s = Image.new('RGB', (sum(t.width for t in part) + 10 * (len(part) - 1), h), (120, 120, 120)); x = 0
        for t in part: s.paste(t, (x, 0)); x += t.width + 10
        s.save('%s-sheet-%s.jpg' % (O.out, name), quality=88); print('sheet', '%s-sheet-%s.jpg' % (O.out, name))
