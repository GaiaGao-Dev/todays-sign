"""shoot.py stills <sheet.jpg> t1,t2,...   |   shoot.py film <out.mp4> <first frame> <last frame + 1>"""
import os, base64, functools, http.server, io, pathlib, subprocess, sys, threading, time
sys.dont_write_bytecode = True; sys.path.insert(0, os.environ['NEAR']); import net
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, p): return os.environ['WORK'] + '/' + pathlib.Path(p).name if p.startswith('/film/') else super().translate_path(p)
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=os.environ['SITE'])); threading.Thread(target=srv.serve_forever, daemon=True).start()
def outside(route):
    u = route.request.url
    if u.startswith('http://127.0.0.1') or u.startswith('data:') or u.startswith('blob:'): return route.continue_()
    if 'fonts.g' not in u: return route.abort()
    b, i = net.get(u); route.fulfill(status=i['status'], headers={'content-type': i.get('type') or 'application/octet-stream', 'access-control-allow-origin': '*'}, body=b) if i.get('status') else route.abort()
FPS = 30
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); g = b.new_page(viewport={'width': 390, 'height': 844}); g.route('**/*', outside)
    g.on('pageerror', lambda e: print('error', e)); g.add_init_script("window.__TS_NOW = new Date('2026-12-22T19:10:00').getTime();")
    g.goto('http://127.0.0.1:%d/index.html' % srv.server_address[1]); g.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 2', timeout=90000); g.evaluate("window.__TS_HOLD = true")
    t0 = time.time(); g.evaluate(pathlib.Path(__file__).with_name('film.js').read_text(encoding='utf-8')); print('ready in %.1f s' % (time.time() - t0))
    if sys.argv[1] == 'stills':
        from PIL import Image
        ts = [float(x) for x in sys.argv[3].split(',')]; t0 = time.time(); im = [Image.open(io.BytesIO(base64.b64decode(g.evaluate('t => window.__film.shot(t)', t).split(',')[1]))) for t in ts]; print('%.0f ms a frame' % ((time.time() - t0) / len(ts) * 1000))
        for t, i in zip(ts, im): i.save(os.environ['WORK'] + '/st-%05.2f.jpg' % t, quality=92)
        n = min(6, len(im)); w = 420; h = round(w * 1920 / 1080); s = Image.new('RGB', (n * (w + 8) - 8, ((len(im) - 1) // n + 1) * (h + 8) - 8), (90, 90, 90))
        for k, i in enumerate(im): s.paste(i.resize((w, h), Image.LANCZOS), (k % n * (w + 8), k // n * (h + 8)))
        s.save(sys.argv[2], quality=88); print(s.size)
    else:
        a, z = int(sys.argv[3]), int(sys.argv[4]); tmp = sys.argv[2].replace('.mp4', '.part.mp4')
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-', '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', str(FPS), tmp], stdin=subprocess.PIPE); t0 = time.time()
        for f in range(a, z): ff.stdin.write(base64.b64decode(g.evaluate('t => window.__film.shot(t, .94)', f / FPS).split(',')[1]))
        ff.stdin.close(); ok = ff.wait() == 0; ok and pathlib.Path(tmp).rename(sys.argv[2]); print('frames', a, z, 'in %.0f s' % (time.time() - t0), 'ok' if ok else 'FAILED')
    b.close()
srv.shutdown()
