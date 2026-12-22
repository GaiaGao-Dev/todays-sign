"""loop.py <mood> <out.mp4>: six seconds of the level drawn up and let down, the page's clock stepped by hand, thirty frames a second. Also times a frame."""
import sys, base64, subprocess, tempfile, os
mood, target = sys.argv[1], sys.argv[2]
sys.argv = ['cap.py', '/home/claude/ts-live/style', 'loop', '--look', 'quiet', '--lang', 'both']
exec(compile(open('/home/claude/ts-live/out/style/cap.py').read().split("if __name__ == '__main__':")[0], 'cap.py', 'exec'))
d = tempfile.mkdtemp(prefix='loop-'); t0 = time.time(); N = 180
with sync_playwright() as p:
    b, page = start(p); page.wait_for_timeout(3000); page.evaluate(T + '.askMood()'); page.wait_for_timeout(1500); page.evaluate(T + ".toEnergy('%s')" % mood); page.wait_for_timeout(1900)
    page.evaluate("""() => { const T = window.__TS2, s = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }; window.__TS_HOLD = true; const m = T.V.mood; T.setEnergy(m, .10); m.hist.length = 0; m.lvT = null; window.__b = performance.now() / 1000 + 5;
      window.__e = q => q < 2.7 ? .10 + .78 * s((q - .45) / 2.1) : .88 - .78 * s((q - 4.35) / 1.15);
      window.__f = i => { const q = i / 30, t = window.__b + q; if (i === 0) m.hist.length = 0; T.setEnergy(m, window.__e(q), t, true); T.energyTick(m, t, 1 / 30); T.drawAt(t, {}); return document.getElementById('sky').toDataURL('image/jpeg', .96); }; for (let i = 150; i < 180; i++) { const q = i / 30 - 6; T.setEnergy(m, window.__e(i / 30), window.__b + q, true); } }""")
    for i in range(N): open('%s/%04d.jpg' % (d, i), 'wb').write(base64.b64decode(page.evaluate('i => window.__f(i)', i).split(',')[1]))
    print('frames', N, round(time.time() - t0), 's; errors', errs[:2]); b.close()
srv.shutdown()
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '30', '-i', d + '/%04d.jpg', '-vf', 'crop=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-tune', 'grain', '-x264-params', 'aq-mode=3:aq-strength=1.0', '-movflags', '+faststart', target], check=True)
print(target, os.path.getsize(target) / 1e6, 'MB')
from PIL import Image
fr = [Image.open('%s/%04d.jpg' % (d, i)).convert('RGB') for i in (0, 30, 48, 66, 78, 90, 110, 140, 155, 178)]; h = 620; fr = [f.resize((int(f.width * h / f.height), h), Image.LANCZOS) for f in fr]; s = Image.new('RGB', (sum(f.width for f in fr) + 6 * 9, h), (120, 120, 120)); x = 0
for f in fr: s.paste(f, (x, 0)); x += f.width + 6
s.save('/tmp/style/loop-%s.jpg' % mood, quality=88); subprocess.run(['rm', '-rf', d])
