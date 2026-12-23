"""The page of two birthdays in WebKit, the engine of Safari and of every browser on an iPhone (apt-get install webkit2gtk-driver xvfb).

usage: python3 lab8/goods/try_two_webkit.py <folder with two.html> <folder for the pictures>
"""
import base64, functools, http.server, json, os, pathlib, subprocess, sys, threading, time, urllib.request, urllib.error
OUT = pathlib.Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=sys.argv[1])); threading.Thread(target=srv.serve_forever, daemon=True).start()
env = {k: v for k, v in os.environ.items() if 'proxy' not in k.lower()}; env.update(DISPLAY=':96', GDK_SCALE='2', TZ='America/New_York', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS='1', LIBGL_ALWAYS_SOFTWARE='1')
xv = subprocess.Popen(['Xvfb', ':96', '-screen', '0', '1400x2600x24'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
drv = subprocess.Popen(['WebKitWebDriver', '--port=4496'], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
def call(method, path, data=None):
    q = urllib.request.Request('http://127.0.0.1:4496' + path, method=method, data=None if data is None else json.dumps(data).encode(), headers={'content-type': 'application/json'})
    try:
        with urllib.request.build_opener(urllib.request.ProxyHandler({})).open(q, timeout=120) as r: return json.loads(r.read())['value']
    except urllib.error.HTTPError as e: raise RuntimeError(e.read().decode()[:400])
try:
    S = '/session/' + call('POST', '/session', {'capabilities': {'alwaysMatch': {'webkitgtk:browserOptions': {'binary': '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', 'args': ['--automation']}}}})['sessionId']
    js = lambda code, *a: call('POST', S + '/execute/sync', {'script': code, 'args': list(a)})
    snap = lambda n: (OUT / n).write_bytes(base64.b64decode(call('GET', S + '/screenshot')))
    print(js('return navigator.userAgent')); call('POST', S + '/window/rect', {'width': 390, 'height': 904}); call('POST', S + '/url', {'url': 'http://127.0.0.1:%d/two.html?lang=zh' % srv.server_address[1]}); time.sleep(3); snap('webkit-1.png')
    js("window.__errs = []; window.addEventListener('error', function (e) { __errs.push(e.message); }); var o = console.error; console.error = function (e) { __errs.push(String(e && e.stack || e)); };")
    js("[['d1','1995-06-14'],['t1','09:30'],['c1','shanghai'],['d2','1996-02-15'],['t2','20:12'],['c2','newyork'],['line','the night we met']].forEach(function (x) { document.getElementById(x[0]).value = x[1]; }); document.getElementById('go').click();")
    t = time.time()
    while js("return document.getElementById('done').hidden"):
        if time.time() - t > 40: raise RuntimeError('no picture: ' + js('return JSON.stringify([window.__errs, document.getElementById("wrong").textContent])'))
        time.sleep(.3)
    print('picture after %.1f s (of which up to 3.5 s waiting for the letters, which cannot be fetched here)' % (time.time() - t)); time.sleep(1.2); snap('webkit-2.png')
    print('errors', js('return JSON.stringify(window.__errs)'), '| threads', js("return document.querySelectorAll('#threadsList li').length"), '| wider by', js('return document.documentElement.scrollWidth - innerWidth'))
    call('DELETE', S)
finally: drv.terminate(); xv.terminate(); srv.shutdown()
