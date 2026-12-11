#!/usr/bin/env python3
"""visit.py <out dir> <scenario> [options]: a visit to the page filmed frame by frame, the page's own clock stepped by hand.

Nothing is drawn through a test hook: the page runs as it does for a person (its own frame loop, its own timers, real pointer events), but its
clock (performance.now, requestAnimationFrame, setTimeout, setInterval) is replaced before any of its scripts run, and moved on one frame at a
time. So a film is the same every time it is made, costs the machine nothing in dropped frames, and any frame of it can be made again.
Seconds are counted from the deal (the moment the cards are dealt: V.boot reaches 3).

  scenario   first        a new person (birthday given, no hint ever seen) who touches nothing
             first-tap    the same, and a tap sends the entrance away after a second and a half
             back         someone who has been before (every hint seen), who touches nothing
             sky          someone who has been before: a long press on the ring of the wheel at 14 s, held 1.3 s; left alone after
             sky-tap      the same, and a tap on the card 3 s after the finger lifts
             walk         someone who has been before takes the bead at 12 s and walks it four houses round
  options    --secs N     how long (default 25)          --fps N      frames a second (default 24)
             --from S     the first second filmed (default 0; what comes before is stepped through but not kept)
             --lang zh|en|both (default both)            --reduced    prefers-reduced-motion
             --w N --h N --dsf N   the window (default 390 844 2)
             --now ISO    the page's date and time (default 2026-12-11T19:30:00)       --guard sun|venus
             --birth YYYY-MM-DD (default 1995-06-15; made up)                           --mood calm|...  the day's cards already turned
             --png        keep frames as PNG (default JPEG)   --no-film    frames only
             --sheet A-B[:cols[:crop]]  also a sheet of every frame from second A to second B (may be given more than once);
                          crop: card (the card), wheel (the wheel), full (default card)
             --mark       print, for every frame, what the page holds (the entrance, the bead's words, the door, the sky)

Writes <out>/f0000.jpg ..., <out>/film.mp4, <out>/sheet-A-B.png, and <out>/log.txt (what the page held, four times a second).
Needs Playwright for Python, Pillow, ffmpeg and Chrome at /usr/bin/google-chrome. Build first (python3 build.py)."""
import asyncio, io, json, pathlib, subprocess, sys
from playwright.async_api import async_playwright
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'docs' / 'index.html').as_uri()
CHROME = '/usr/bin/google-chrome'

def opt(name, default=None, flag=False):
    if flag: return name in sys.argv
    if name in sys.argv: return sys.argv[sys.argv.index(name) + 1]
    return default
def opts(name):
    return [sys.argv[i + 1] for i, a in enumerate(sys.argv) if a == name]

OUT = pathlib.Path(sys.argv[1]); SCEN = sys.argv[2]
SECS = float(opt('--secs', 25)); FPS = int(opt('--fps', 24)); FROM = float(opt('--from', 0)); LANG = opt('--lang', 'both'); REDUCED = opt('--reduced', flag=True)
W = int(opt('--w', 390)); H = int(opt('--h', 844)); DSF = float(opt('--dsf', 2)); NOW = opt('--now', '2026-12-11T19:30:00'); GUARD = opt('--guard')
BIRTH = opt('--birth', '1995-06-15'); MOOD = opt('--mood'); PNG = opt('--png', flag=True); NOFILM = opt('--no-film', flag=True); MARK = opt('--mark', flag=True)
SHEETS = opts('--sheet')

# The page's clock, taken over before any of its scripts run. __step(ms) moves it on: timers that have come due run in order, then one frame.
CLOCK = """(() => { if (window.__step) return; let vt = 0, raf = [], rid = 0, timers = [], tid = 0;
  performance.now = () => vt;
  window.requestAnimationFrame = cb => { raf.push([++rid, cb]); return rid; };
  window.cancelAnimationFrame = id => { raf = raf.filter(r => r[0] !== id); };
  window.setTimeout = (fn, ms, ...a) => { timers.push({ id: ++tid, at: vt + Math.max(0, +ms || 0), fn, a }); return tid; };
  window.setInterval = (fn, ms, ...a) => { const e = Math.max(1, +ms || 0); timers.push({ id: ++tid, at: vt + e, fn, a, every: e }); return tid; };
  window.clearTimeout = window.clearInterval = id => { timers = timers.filter(t => t.id !== id); };
  window.__step = dt => { vt += dt;
    for (let n = 0; n < 48; n++) { const due = timers.filter(t => t.at <= vt).sort((a, b) => a.at - b.at || a.id - b.id)[0]; if (!due) break;
      if (due.every) due.at += due.every; else timers = timers.filter(t => t !== due);
      try { if (typeof due.fn === 'function') due.fn(...due.a); } catch (e) { console.error('timer: ' + (e && e.stack || e)); } }
    const q = raf; raf = []; q.forEach(r => { try { r[1](vt); } catch (e) { console.error('frame: ' + (e && e.stack || e)); } });
    return vt; };
})();"""

def store(seen):
    st = {'lang': LANG, 'birth': BIRTH, 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None,
          'hintSwipe': seen, 'hintPic': seen, 'hintHold': seen, 'hintBead': seen}
    if seen: st['beadSelf'] = 'x'
    if MOOD: st['opened'] = {'key': NOW[:10], 'half': 'night' if int(NOW[11:13]) >= 17 or int(NOW[11:13]) < 4 else 'day', 'mood': MOOD, 'part': 'dinner', 'energy': 0.5}
    return st

# Where things are on the screen, asked of the page at the moment they are wanted (CSS pixels).
WHERE = """(q) => { const T = window.__TS2, V = T.V, K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: V.pos, peek: 0 }, 0), k = sl.w / K.W,
  r = document.getElementById('sky').getBoundingClientRect(), at = (x, y) => [r.left + sl.x + x * k, r.top + sl.y + y * k];
  if (q[0] === 'bead') { const p = Sc.beadXY(q[1] === undefined || q[1] === null ? V.bead.a : q[1]); return at(p[0], p[1]); }
  if (q[0] === 'ring') { const R = (K.ROUT + K.RIN) / 2; return at(K.CX + R * Math.cos(q[1]), K.CY + R * Math.sin(q[1])); }   // the middle of the band of signs, at an angle
  if (q[0] === 'card') return at(q[1] * K.W, q[2] * K.H);                                                                    // a place on the card, as parts of its width and height
  if (q[0] === 'box') return [r.left + sl.x, r.top + sl.y, sl.w, sl.h];
  if (q[0] === 'wheel') return [r.left + sl.x + (K.CX - K.ROUT * 1.2) * k, r.top + sl.y + (K.CY - K.ROUT * 1.2) * k, K.ROUT * 2.4 * k, K.ROUT * 2.4 * k];
  if (q[0] === 'beadA') return V.bead.a;
  return null; }"""
EV = """([type, x, y]) => { document.getElementById('sky').dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 9, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true })); }"""
HOLDS = """() => { const T = window.__TS2, V = T.V, b = V.bead, s = b.say, n = b.niche; return { duty: !!V.duty, pos: +V.pos.toFixed(2),
  say: s ? [s.l1 || '', s.l2 || '', (s.body || []).join(' / '), s.roast || ''].filter(Boolean).join(' | ') : '', door: n ? (n.out === null ? 'open' : 'closing') + ' h' + n.house + ' ' + n.who : '',
  sky: b.sky ? 'bead-sky' : '', leaf: V.sky ? JSON.stringify(V.sky) : '', a: b.a === null ? null : +b.a.toFixed(3), demo: b.demo !== null && b.demo !== undefined, mood: !!V.mood, cap: (T.state(performance.now() / 1000).cap || {}).hint || '' }; }"""

def scenario(name):
    """What is done, and when (seconds from the deal). Each entry: (second, what, argument)."""
    seen = name not in ('first', 'first-tap'); ev = []
    if name == 'first-tap': ev = [(1.5, 'tap-duty', None)]
    elif name == 'sky': ev = [(14.0, 'down', ['ring', -2.2]), (15.3, 'up', ['ring', -2.2])]
    elif name == 'sky-tap': ev = [(14.0, 'down', ['ring', -2.2]), (15.3, 'up', ['ring', -2.2]), (18.3, 'tap', ['card', 0.5, 0.9])]
    elif name == 'walk':
        ev = [(12.0, 'down', ['bead', None])]
        for i in range(1, 33): ev.append((12.4 + i * 0.16, 'move-bead', -i * 3.14159265 / 48))   # four houses, anticlockwise, a house in about 1.3 s
        ev.append((18.5, 'up-bead', None))
    elif name not in ('first', 'back'): raise SystemExit('no such scenario: ' + name)
    return seen, ev

async def main():
    seen, events = scenario(SCEN); OUT.mkdir(parents=True, exist_ok=True); ext = 'png' if PNG else 'jpg'
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=DSF, timezone_id='America/New_York', locale='zh-CN', has_touch=True,
                                  reduced_motion='reduce' if REDUCED else 'no-preference')
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:300])); page.on('console', lambda m: errs.append(m.type + ': ' + m.text[:300]) if m.type in ('error', 'warning') else None)
        await page.add_init_script(CLOCK)
        if GUARD: await page.add_init_script("window.__TS_GUARD = '%s';" % GUARD)
        await page.add_init_script("window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % (NOW, json.dumps(json.dumps(store(seen)))))
        await page.goto(URL)
        dt = 1000.0 / FPS
        for i in range(4000):   # up to the deal: the painting is cut and the letters come in real time, the page's clock a frame at a time
            await page.evaluate('window.__step(%f)' % dt)
            if await page.evaluate('!!(window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3)'): break
            await asyncio.sleep(0.02)
        else: raise SystemExit('the page never dealt its cards: ' + str(errs[:4]))
        for i in range(30):   # what the one on duty needs is fetched in real time: a person's first seconds are long enough for it, a stepped clock is not
            await page.evaluate('window.__step(0)'); await asyncio.sleep(0.05)
        t0 = await page.evaluate('performance.now()'); n = int(round(SECS * FPS)); kept = []; log = []; done = set(); last = None
        async def where(q): return await page.evaluate(WHERE, q)
        for f in range(n):
            sec = f / FPS
            for k, (at, what, arg) in enumerate(events):
                if k in done or sec < at: continue
                done.add(k)
                if what == 'tap-duty': x, y = W / 2, H * 0.9; await page.evaluate(EV, ['pointerdown', x, y]); await page.evaluate(EV, ['pointerup', x, y])
                elif what == 'tap': x, y = await where(arg); await page.evaluate(EV, ['pointerdown', x, y]); await page.evaluate(EV, ['pointerup', x, y])
                elif what == 'down': x, y = await where(arg); last = (x, y); await page.evaluate(EV, ['pointerdown', x, y])
                elif what == 'up': x, y = await where(arg) if arg else last; await page.evaluate(EV, ['pointerup', x, y])
                elif what == 'move-bead':
                    if 'a0' not in done: done.add('a0'); events_a0[0] = await where(['beadA'])
                    x, y = await where(['bead', events_a0[0] + arg]); last = (x, y); await page.evaluate(EV, ['pointermove', x, y])
                elif what == 'up-bead': await page.evaluate(EV, ['pointerup', last[0], last[1]])
            await page.evaluate('window.__step(%f)' % dt)
            if f % max(1, FPS // 4) == 0 or MARK:
                h = await page.evaluate(HOLDS); line = '%6.2f  %s' % (sec, json.dumps(h, ensure_ascii=False)); log.append(line)
                if MARK: print(line)
            if sec >= FROM - 1e-9:
                name = OUT / ('f%04d.%s' % (len(kept), ext)); await page.screenshot(path=str(name), type='png' if PNG else 'jpeg', **({} if PNG else {'quality': 92})); kept.append((sec, name))
        (OUT / 'log.txt').write_text('\n'.join(log) + '\n', encoding='utf-8')
        boxes = {'card': await where(['box']), 'wheel': await where(['wheel']), 'full': [0, 0, W, H]}
        print(OUT, len(kept), 'frames from', FROM, 's; deal at page time %.2f s;' % (t0 / 1000), 'errors:', errs[:6] if errs else 'none'); await b.close()
    for spec in SHEETS:   # every frame between two moments, side by side
        parts = spec.split(':'); a, z = [float(x) for x in parts[0].split('-')]; cols = int(parts[1]) if len(parts) > 1 and parts[1] else 8; crop = parts[2] if len(parts) > 2 else 'card'
        bx = boxes[crop]; pad = 6 if crop != 'full' else 0; box = (max(0, int((bx[0] - pad) * DSF)), max(0, int((bx[1] - pad) * DSF)), min(int(W * DSF), int((bx[0] + bx[2] + pad) * DSF)), min(int(H * DSF), int((bx[1] + bx[3] + pad) * DSF)))
        ims = [Image.open(nm).convert('RGB').crop(box) for (s, nm) in kept if a - 1e-9 <= s <= z + 1e-9]
        if not ims: print('sheet', spec, ': no frames'); continue
        tw = min(ims[0].width, 360); th = round(tw * ims[0].height / ims[0].width); rows = (len(ims) + cols - 1) // cols; sh = Image.new('RGB', (cols * (tw + 4) - 4, rows * (th + 4) - 4), (8, 8, 10))
        for i, im in enumerate(ims): sh.paste(im.resize((tw, th), Image.LANCZOS), ((i % cols) * (tw + 4), (i // cols) * (th + 4)))
        nm = OUT / ('sheet-%s-%s-%s.png' % (parts[0].split('-')[0], parts[0].split('-')[1], crop)); sh.save(nm); print('sheet', nm, sh.size, len(ims), 'frames, %.0f ms apart' % (1000 / FPS))
    if not NOFILM and kept:
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', str(OUT / ('f%04d.' + ext)), '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'veryfast', str(OUT / 'film.mp4')], check=True)
        print('film', OUT / 'film.mp4')
events_a0 = [0.0]
asyncio.run(main())
