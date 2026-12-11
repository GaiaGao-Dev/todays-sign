#!/usr/bin/env python3
"""energyfilm.py : the second question (how much is left in you), looked at exactly, with the clock stopped.

  energyfilm.py grounds OUT.jpg [zh|en|both] [mood]
                                               the screen for the five day masters side by side (half, a moment at rest)
  energyfilm.py wheel OUT.jpg                  chart cards as they are / with TS_WHEEL_TONE, and the energy screens with it
  energyfilm.py film OUTDIR [wood|fire|earth|metal|water] [mood] [zh|en|both]
                                               every frame of the step at 24 a second: the first question with its button lit, the peak of light,
                                               two seconds at rest, the star drawn slowly down to 0.1, then quickly up to 0.9 and stopped dead, two
                                               seconds at rest, the amount given.
                                               OUTDIR/f0000.jpg... (the screen) and b0000.png... (the bar alone, twice the size it has on a phone),
                                               sheet.jpg (every sixth frame), in.jpg (every frame of the coming in), slosh.jpg (every frame from the
                                               stop on), rest.jpg and rest-high.jpg (every frame of a stretch at rest), bar-in.jpg bar-idle.jpg
                                               bar-drag.jpg bar-answer.jpg (the bar alone, large), film.mp4, bar.mp4 (the bar alone: at rest, and the
                                               quick drag with what follows it)
  energyfilm.py reduced OUT.jpg                the same moments with prefers-reduced-motion: states must switch at once, nothing may move by itself,
                                               and the wheels must still stand where the star puts them
  energyfilm.py cost [OUT.json] [BASE]         what one frame of the screen costs (390x844, device scale factor 3); BASE: another checkout to set beside it
  energyfilm.py contrast [zh|en|both]          how the words stand against each of the five rooms (WCAG ratios)
  energyfilm.py same BASE                      with TS_WHEEL_TONE unset, are all plates, backs and marbles, and the first question,
                                               pixel for pixel those of the checkout at BASE?

Needs Playwright for Python, Pillow, numpy, ffmpeg (for the films) and Chrome at /usr/bin/google-chrome. The page is docs/index.html of this
checkout: build first. The hooks used are window.__TS_HOLD (the page stops drawing by itself), __TS2.drawAt(t, overrides), __TS2.state(t),
__TS2.V (what is on screen: V.mood), __TS2.setEnergy (the page's own way of moving the star: it keeps the list of the star's steps, m.hist),
__TS2.energyTick (its own way of adding up the metal's time, m.flow, and the Sun's turning) and window.__TS_NOW (pins the page's clock).
Only made-up birthdays are used, one for each colour of day master.
"""
import asyncio, io, json, pathlib, subprocess, sys
import numpy as np
from playwright.async_api import async_playwright
from PIL import Image, ImageChops, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'docs/index.html').as_uri()
CHROME = '/usr/bin/google-chrome'
BIRTH = {'wood': '1995-06-12', 'fire': '1995-06-14', 'earth': '1995-06-16', 'metal': '1995-06-18', 'water': '1995-06-10'}
ORDER = ['wood', 'fire', 'earth', 'metal', 'water']
NOW = '2026-12-09T19:30:00'
T0 = 400.0  # the film's own clock: the step begins here


def store(birth, lang='zh'):
    return {'lang': lang, 'birth': birth, 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None,
            'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}


async def open_page(browser, birth, lang='zh', dsf=2, init='', reduced=False, url=URL, errs=None):
    """The page with this made-up person, the entrance tapped away, standing at the first card."""
    ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=dsf, has_touch=True, locale='zh-CN',
                                    timezone_id='America/New_York', reduced_motion='reduce' if reduced else 'no-preference')
    page = await ctx.new_page()
    if errs is not None:
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:300]))
        page.on('console', lambda m: errs.append(m.type + ': ' + m.text[:200]) if m.type in ('error', 'warning') else None)
    await page.add_init_script("%s window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }"
                               % (init, NOW, json.dumps(json.dumps(store(birth, lang)))))
    await page.goto(url)
    await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
    try:
        await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900)
        await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000)
    except Exception:
        pass
    await page.wait_for_timeout(3200)  # the first card has come up and settled
    return ctx, page


HOLD = "window.__TS_HOLD = true;"
# One frame of the energy step, drawn for the film's time o.t.
#   mood, e: what was answered, and where the star is. since: seconds since the step began. touched, go: as the page keeps them.
#   word_t, go_t, trail, sun: when the words last changed, when the amount was given, what the star has thrown, how far the Sun's rays have turned.
DRAW = """(o) => { const T = window.__TS2, V = T.V; window.__TS_HOLD = true;
  const m = V.mood || (V.mood = {}); m.pos = m.to = 2; m.a = m.aTo = o.a === undefined ? 1 : o.a; m.step = o.step === undefined ? 'energy' : o.step; m.moodKey = o.mood || 'calm';
  m.e = o.e === undefined ? 0.5 : o.e; m.touched = !!o.touched; m.st0 = o.t - (o.since === undefined ? 60 : o.since); m.go = o.go || null;
  m.lvT = o.word_t === undefined ? m.st0 : o.word_t; m.goT = o.go_t === undefined ? null : o.go_t; m.trail = o.trail || []; m.sunA = o.sun || 0;
  m.hist = o.hist || []; m.flow = o.flow === undefined ? (o.since === undefined ? 60 : o.since) * window.TSScene.flowRate(m.e) : o.flow;
  T.drawAt(o.t, o.over || {}); return true; }"""


async def frame(page, **o):
    o.setdefault('t', T0 + 61.02); await page.evaluate(DRAW, o)   # a moment at which the hint, which breathes, stands near its mean


async def grab(page):
    """The canvas as it was just drawn, and whatever of the page lies over it."""
    return Image.open(io.BytesIO(await page.screenshot())).convert('RGB')


def face(size=15):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'):
        if pathlib.Path(f).exists(): return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def row(ims, width, gap=6, labels=None, bg=(8, 8, 10)):
    """Pictures side by side, each this wide."""
    ims = [im.resize((width, round(im.height * width / im.width)), Image.LANCZOS) for im in ims]
    h = max(im.height for im in ims); lab = 26 if labels else 0
    out = Image.new('RGB', (len(ims) * (width + gap) - gap, h + lab), bg); d = ImageDraw.Draw(out); f = face()
    for i, im in enumerate(ims):
        out.paste(im, (i * (width + gap), lab))
        if labels: d.text((i * (width + gap) + 6, 4), labels[i], fill=(226, 208, 160), font=f)
    return out


def stack(rows, gap=10, bg=(8, 8, 10)):
    w = max(r.width for r in rows); out = Image.new('RGB', (w, sum(r.height for r in rows) + gap * (len(rows) - 1)), bg); y = 0
    for r in rows: out.paste(r, (0, y)); y += r.height + gap
    return out


async def grounds(out, lang='zh', init='', mood='calm'):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files']); errs = []

        async def one(el):
            ctx, page = await open_page(b, BIRTH[el], lang, init=init, errs=errs); await frame(page, mood=mood, e=0.5); im = await grab(page)
            g = await page.evaluate('window.__TS2.state(0).ground'); await ctx.close(); return im, g
        res = await asyncio.gather(*[one(el) for el in ORDER]); await b.close()
    for el, (im, g) in zip(ORDER, res):
        if g != el: print('!! the birthday for', el, 'gives the ground', g)
    row([im for im, g in res], 390).save(out, quality=92); print('wrote', out, '| console:', errs[:6] if errs else 'clean')


async def card_of(page):
    """The first card as it stands on the page, cut out."""
    im = await grab(page); L = await page.evaluate("(() => { const l = window.__TS2.layout(), c = document.getElementById('sky').getBoundingClientRect(); return [c.left + l.cardX, c.top + l.cardY, l.cardW, l.cardH]; })()")
    k = im.width / 390; return im.crop((round((L[0] - 3) * k), round((L[1] - 3) * k), round((L[0] + L[2] + 3) * k), round((L[1] + L[3] + 3) * k)))


async def wheel(out):
    """Row 1: the chart card of each day master as it is. Row 2: with TS_WHEEL_TONE. Row 3: the energy screens with it."""
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files']); errs = []

        async def one(el, on):
            ctx, page = await open_page(b, BIRTH[el], 'zh', init='window.TS_WHEEL_TONE = true;' if on else '', errs=errs)
            await page.evaluate(HOLD + " window.__TS2.drawAt(performance.now() / 1000 + 30, { duty: null, sheen: 2 });"); c = await card_of(page); e = None
            if on: await frame(page, mood='calm', e=0.5); e = await grab(page)
            await ctx.close(); return c, e
        res = await asyncio.gather(*[one(el, on) for on in (False, True) for el in ORDER]); await b.close()
    off, on = res[:5], res[5:]
    stack([row([c for c, e in off], 390, labels=['%s  ·  as it is now' % el for el in ORDER]), row([c for c, e in on], 390, labels=['%s  ·  TS_WHEEL_TONE = true' % el for el in ORDER]),
           row([e for c, e in on], 390, labels=['%s  ·  energy screen, TS_WHEEL_TONE = true' % el for el in ORDER])]).save(out, quality=92)
    print('wrote', out, '| console:', sorted(set(errs))[:6] if errs else 'clean')


# ---- the film: every frame of the step, the clock stopped, 24 to the second ----
FPS = 24
PRE = 6                       # frames of the first question with its button lit, before the second comes
T_IDLE, T_DOWN, T_REST, T_UP, T_HOLD, T_ANSWER = 2.7, 4.3, 4.7, 5.5, 7.6, 8.5   # seconds into the step: at rest until; drawn slowly down to 0.1 by; resting until; drawn quickly up to 0.9 by, and stopped dead; the amount is given at; the film ends at
STALL = 0.3                   # the page makes the cards in the pause after the button is pressed (0.45 s in this headless Chrome): the frame that was up stays up, and the clock has gone on when the next one comes
SUB = 3                       # the star is moved this many times to a frame, as a finger's 72 moves a second would: the metal's swing is read off these steps
BAR = (0, 286, 390, 446)      # the words and the bar, in the page's own measure (390 wide): what the zoomed film shows


def ease(p): p = max(0.0, min(1.0, p)); return p * p * (3 - 2 * p)


def flick(p):
    """A quick drag: up to speed in the first third, then steady, and stopped within the last eighth: a finger that comes to a dead stop."""
    p = max(0.0, min(1.0, p)); a, z = 0.34, 0.12; area = 1 - a / 2 - z / 2
    if p < a: return p * p / (2 * a) / area
    if p < 1 - z: return (a / 2 + (p - a)) / area
    return 1 - (1 - p) ** 2 / (2 * z) / area


def star_at(since):
    """Where the star is, and whether a finger is drawing it along, at this many seconds into the step."""
    if since < T_IDLE: return 0.5, False
    if since < T_DOWN: return 0.5 - 0.4 * ease((since - T_IDLE) / (T_DOWN - T_IDLE)), True
    if since < T_REST: return 0.1, False
    if since < T_UP: return 0.1 + 0.8 * flick((since - T_REST) / (T_UP - T_REST)), True
    return 0.9, False


STEP = """(o) => { const T = window.__TS2, V = T.V, Sc = window.TSScene; window.__TS_HOLD = true;
  if (o.begin) V.mood = { pos: 2, to: 2, a: 1, aTo: 1 };
  const m = V.mood; m.a = m.aTo = o.a;
  if (o.phase === 'mood') { m.step = null; m.go = o.mood; }
  else {
    if (m.step !== 'energy') { if (o.ready) Sc.readyEnergy(T.layout(), T.state(o.t), o.mood); m.go = null; m.step = 'energy'; m.moodKey = o.mood; m.e = 0.5; m.touched = false; m.trail = []; m.trailE = null; m.hist = []; m.flow = 0; m.sunA = 0; m.goT = null; m.lv = 2; m.st0 = m.lvT = o.st0; }
    for (const s of o.moves) {                                                    // the page's own way of moving the star: the words' moment, the sparks and the list of its steps come from it
      if (s.grab) T.setEnergy(m, m.e, s.t, false);                                // the finger takes hold: where the sparks are counted from
      if (Math.abs(s.e - m.e) > 1e-9) T.setEnergy(m, s.e, s.t, s.drawn); }
    const K = window.__film || (window.__film = { flow: 0, sunA: 0 }); if (o.since0) { K.flow = 0; K.sunA = 0; }
    m.flow = K.flow; m.sunA = K.sunA; T.energyTick(m, o.t, o.dt); K.flow = m.flow; K.sunA = m.sunA;   // its own way of adding up what cannot be read off the clock; what the page's own clock has added meanwhile (it runs on while a frame is being photographed) is thrown away
    if (o.go && !m.go) { m.go = o.mood; m.goT = o.t; }
  }
  T.drawAt(o.t, o.over || {}); return { e: m.e, trail: (m.trail || []).length, hist: (m.hist || []).length, flow: m.flow, lv: m.lv }; }"""


async def film(outdir, el='water', mood='calm', lang='zh', reduced=False, width=540):
    out = pathlib.Path(outdir); out.mkdir(parents=True, exist_ok=True)
    for f in list(out.glob('f*.jpg')) + list(out.glob('b*.png')): f.unlink()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files']); errs = []
        ctx, page = await open_page(b, BIRTH[el], lang, reduced=reduced, errs=errs)
        ramp = await page.evaluate("JSON.stringify(window.TSGlass.MOOD['%s'].ramp)" % mood)
        n = PRE + round(T_ANSWER * FPS) + 1; st0 = T0 + PRE / FPS; log = []; k = 0; gone = 0.0; held = False; was = False; begun = False
        for i in range(n):
            t = T0 + i / FPS + gone; since = t - st0; o = {'t': t, 'dt': 1 / FPS, 'mood': mood, 'begin': i == 0, 'a': 1, 'st0': st0, 'ready': True}
            if since < -1e-9: o['phase'] = 'mood'
            else:
                moves = []
                for j in range(SUB):   # where the finger was at each of its moves since the last frame
                    tj = t - (SUB - 1 - j) / (FPS * SUB); e, drawn = star_at(tj - st0); moves.append({'t': tj, 'e': e, 'drawn': drawn, 'grab': drawn and not was}); was = drawn
                o.update(phase='energy', moves=moves, go=since >= T_HOLD - 1e-9, since0=not begun); begun = True
                if held: after = since - go_at - STALL; o['a'] = max(0.02, 2.718281828 ** (-8 * after)); o['over'] = {'flash': {'t0': go_at + STALL + 0.03 - 1 / FPS + st0, 'ramp': json.loads(ramp), 'sunny': mood in ('great', 'celebrating', 'restless')}}   # the cards are made, the question goes and the ceremony begins
            r = await page.evaluate(STEP, o); log.append((k, round(since, 3), r)); shot = await page.screenshot(type='jpeg', quality=93)
            bar = await page.screenshot(type='png', clip={'x': BAR[0], 'y': BAR[1], 'width': BAR[2] - BAR[0], 'height': BAR[3] - BAR[1]})
            (out / ('f%04d.jpg' % k)).write_bytes(shot); (out / ('b%04d.png' % k)).write_bytes(bar); k += 1
            if o.get('go') and not held:   # the frame with the button lit and the star answering stays up while the page is busy
                held = True; go_at = since
                for _ in range(round(STALL * FPS) - 1): (out / ('f%04d.jpg' % k)).write_bytes(shot); (out / ('b%04d.png' % k)).write_bytes(bar); k += 1
                gone = STALL - 1 / FPS
        n = k
        await b.close()
    print('frames:', n, '| step begins at frame', PRE, '| console:', sorted(set(errs))[:6] if errs else 'clean')
    sheets(out, n); video(out, width); zoom(out)
    return log


def fid(since): return PRE + round(since * FPS)


def sheets(out, n):
    """sheet.jpg: every sixth frame. in.jpg: every frame of the first second and a quarter. bar-*.jpg: the bar alone, large.
    slosh.jpg: every frame of the half second and more after the star is stopped. rest.jpg: a second and a half of the bar at rest, every frame, as it lies in the film."""
    fr = lambda i: Image.open(out / ('f%04d.jpg' % i))
    def grid(ids, cols, w, crop=None, name='sheet.jpg', src=fr):
        ims = []
        for i in ids:
            im = src(i)
            if crop: im = im.crop(crop)
            im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); d = ImageDraw.Draw(im); d.rectangle((0, 0, 58, 13), fill=(0, 0, 0)); d.text((3, 1), '%d  %.2fs' % (i, (i - PRE) / FPS), fill=(255, 236, 170)); ims.append(im)
        rows = (len(ims) + cols - 1) // cols; h = ims[0].height; sh = Image.new('RGB', (cols * (w + 3) - 3, rows * (h + 3) - 3), (0, 0, 0))
        for k, im in enumerate(ims): sh.paste(im, ((k % cols) * (w + 3), (k // cols) * (h + 3)))
        sh.save(out / name, quality=90); print('wrote', out / name, sh.size)
    grid(list(range(0, n, 6)), 8, 232)
    grid(list(range(0, min(n, PRE + 30))), 9, 206, name='in.jpg')
    bar = (0, 560, 780, 960)   # the words and the bar, at device scale factor 2
    grid(list(range(0, min(n, PRE + 30))), 4, 468, crop=bar, name='bar-in.jpg')
    grid(list(range(fid(T_IDLE) - 2, min(n, fid(T_UP) + 8), 2)), 4, 468, crop=bar, name='bar-drag.jpg')
    grid(list(range(fid(T_HOLD) - 3, n)), 4, 468, crop=bar, name='bar-answer.jpg')
    grid(list(range(PRE + 26, fid(T_IDLE), 3)), 4, 468, crop=bar, name='bar-idle.jpg')
    bz = lambda i: Image.open(out / ('b%04d.png' % i)).convert('RGB')
    only = (40, 130, 740, 250)  # the bar itself in the zoomed frame
    grid(list(range(fid(T_UP) - 3, min(n, fid(T_UP) + 21))), 3, 700, crop=only, name='slosh.jpg', src=bz)
    grid(list(range(fid(1.0), fid(2.5))), 3, 700, crop=only, name='rest.jpg', src=bz)
    grid(list(range(fid(T_UP) + 22, min(n, fid(T_UP) + 46))), 3, 700, crop=only, name='rest-high.jpg', src=bz)


def encode(pattern, dst, vf, start=None, frames=None):
    """H.264, yuv420p, written under another name and given its own only when ffmpeg has finished well."""
    tmp = dst.with_name(dst.stem + '.tmp.mp4'); cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS)]
    if start is not None: cmd += ['-start_number', str(start)]
    cmd += ['-i', str(pattern)]
    if frames is not None: cmd += ['-frames:v', str(frames)]
    cmd += ['-vf', vf, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'slow', '-movflags', '+faststart', str(tmp)]
    r = subprocess.run(cmd)
    if r.returncode == 0: tmp.replace(dst); print('wrote', dst)
    else: print('!! ffmpeg failed with', r.returncode)
    return r.returncode == 0


def video(out, width=540):
    return encode(out / 'f%04d.jpg', out / 'film.mp4', 'scale=%d:-2:flags=lanczos' % width)


def zoom(out):
    """bar.mp4: the bar alone at twice its size on a phone, two stretches end to end: at rest (from one second in until the star is taken), and from just before the quick drag to the end of the rest after it."""
    a0, a1 = fid(0.9), fid(T_IDLE); b0, b1 = fid(T_REST) - 4, fid(T_HOLD); tmp = out / 'zoom'; tmp.mkdir(exist_ok=True)
    for f in tmp.glob('z*.png'): f.unlink()
    k = 0
    for i in list(range(a0, a1)) + list(range(b0, b1)):
        im = Image.open(out / ('b%04d.png' % i)).convert('RGB'); im = im.crop((0, 0, im.width - im.width % 2, im.height - im.height % 2)); im.save(tmp / ('z%04d.png' % k)); k += 1
    return encode(tmp / 'z%04d.png', out / 'bar.mp4', 'format=yuv420p')


# ---- what a frame costs ----
def with_clocks(src):
    """A copy of the built page with two clocks in it: one round the mood screen (the energy screen is drawn there), one round the whole frame."""
    html = src.read_text(encoding='utf-8'); a = 'L.mood = moodScreen(ctx, L, st);'; b = 'L = Sc.render(ctx, cw, ch, st);'
    assert html.count(a) == 1 and html.count(b) >= 1, 'the page is not as this script expects'
    html = html.replace(a, 'if (window.__ISO) ctx.getImageData(0, 0, 1, 1); var __t0 = performance.now(); L.mood = moodScreen(ctx, L, st); if (window.__ISO) ctx.getImageData(0, 0, 1, 1); if (window.__EN) window.__EN.push(performance.now() - __t0);')   # __ISO: what lies under the question is forced out first, then the question alone is timed with its pixels
    html = html.replace(b, 'var __t1 = performance.now(); L = Sc.render(ctx, cw, ch, st); if (window.__FR) window.__FR.push(performance.now() - __t1);')
    dst = src.with_name('_cost.html'); dst.write_text(html, encoding='utf-8'); return dst


RUN = """(o) => { const T = window.__TS2, V = T.V, c = document.getElementById('sky').getContext('2d'); window.__TS_HOLD = true;
  const m = V.mood || (V.mood = {}); m.pos = m.to = 2; m.a = m.aTo = 1; m.step = 'energy'; m.moodKey = o.mood; m.touched = !!o.touched; m.go = null; m.goT = null; m.lv = 2; m.trailE = null;
  const out = { en: [], fr: [], all: [] };
  for (let i = 0; i < o.n; i++) { const t = o.t + i / 60, since = o.since + i / 60; m.st0 = m.lvT = t - since; m.e = o.e0 + (o.e1 - o.e0) * i / o.n; m.sunA = since * 0.3;
    m.trail = o.sparks ? [0, 1, 2, 3, 4, 5, 6, 7].map(k => [m.e - 0.045 * k, t - 0.07 * k, 1]) : [];
    const at = (k) => o.e0 + (o.e1 - o.e0) * Math.max(0, k) / o.n; m.flow = since * window.TSScene.flowRate(m.e);
    m.hist = []; if (o.sparks) for (let k = Math.max(1, i - 150); k <= i; k++) m.hist.push([t - (i - k) / 60, at(k - 1), at(k)]);   // two and a half seconds of a finger's moves: the metal swings, the marks and the teeth light
    window.__EN = []; window.__FR = []; window.__ISO = !!o.iso; const a = performance.now(); T.drawAt(t, {}); if (o.flush) c.getImageData(0, 0, 1, 1); out.all.push(performance.now() - a); out.en.push(window.__EN[0]); out.fr.push(window.__FR[0]); }
  return out; }"""


def stat(v):
    v = sorted(v); n = len(v); return {'median': round(v[n // 2], 2), 'mean': round(sum(v) / n, 2), 'p95': round(v[int(n * 0.95)], 2), 'max': round(v[-1], 2)}


async def cost(out=None, base=None):
    """One frame of the energy screen at 390x844, device scale factor 3 (the page keeps its canvas at twice, at most).
    calls only: the time the drawing calls take (the browser may put the pixels off till later). pixels forced: the whole frame, the cards that lie
    under the question included, with a one-pixel readback after it so that every pixel is really made. screen alone: what is under the question is
    forced out first, then the question is drawn and forced out by itself: that is what the second question costs."""
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files'])
        for name, root in (('this', ROOT),) + ((('base', pathlib.Path(base)),) if base else ()):
            src = with_clocks(root / 'docs/index.html')
            try:
                ctx, page = await open_page(b, BIRTH['water'], 'zh', dsf=3, url=src.as_uri()); r = {}
                r['canvas'] = await page.evaluate("(() => { const c = document.getElementById('sky'); return [c.width, c.height, window.devicePixelRatio]; })()")
                if name == 'this':
                    r['bake_ms'] = round(await page.evaluate("(() => { const T = window.__TS2, a = performance.now(); window.TSScene.readyEnergy(T.layout(), T.state(0), 'calm'); return performance.now() - a; })()"), 1)
                for mode in ('calls only', 'pixels forced', 'screen alone'):
                    for what, o in (('rest', dict(since=2.0, e0=0.5, e1=0.5, n=360)), ('drawn along, sparks', dict(since=30.0, e0=0.2, e1=0.9, n=240, sparks=True, touched=True)), ('coming in', dict(since=0.0, e0=0.5, e1=0.5, n=42))):
                        o = dict(o, t=T0, mood='calm', flush=mode != 'calls only', iso=mode == 'screen alone'); await page.evaluate(RUN, dict(o, n=30))   # once to warm, then for the count
                        v = await page.evaluate(RUN, o); r[what + ' | ' + mode] = {'screen': stat(v['en']), 'frame': stat(v['fr']), 'all': stat(v['all'])}
                await ctx.close(); res[name] = r
            finally:
                src.unlink()
        await b.close()
    for name, r in res.items():
        print('==', name, '| canvas', r['canvas'], '| pieces cut in', r.get('bake_ms', '-'), 'ms')
        for k, v in r.items():
            if not isinstance(v, dict): continue
            if k.endswith('screen alone'): print('  %-34s the screen alone, with its pixels: %s' % (k, v['screen']))
            elif k.endswith('pixels forced'): print('  %-34s the whole frame, with its pixels: %s' % (k, v['all']))
            else: print('  %-34s calls only: screen %s | whole frame %s' % (k, v['screen'], v['frame']))
    if out: pathlib.Path(out).write_text(json.dumps(res, indent=1))
    return res


# ---- with the option off, is every card the card it was? ----
HASH = """() => { const P = window.TSPaint, out = {}, f = (c) => { const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data; let h = 2166136261 >>> 0; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619) >>> 0; } return h.toString(16) + ':' + d.length; };
  for (const g of ['wood', 'fire', 'earth', 'metal', 'water', 'none']) { for (const m of [undefined, 'great', 'celebrating', 'calm', 'tired', 'low', 'restless']) out[g + '|' + (m || '')] = f(P.plate(g, m)); out[g + '|back'] = f(P.back(g)); out[g + '|marble'] = f(P.marble(g)); }
  return out; }"""


FIRST = """async (o) => { const T = window.__TS2, V = T.V, c = document.getElementById('sky'); window.__TS_HOLD = true; const out = {};
  const f = () => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 2166136261 >>> 0; for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619) >>> 0; } return h.toString(16); };
  for (let i = 0; i < 40 && !['win-calm', 'win-low', 'win-great'].every(k => window.TSGuardian && window.TSGuardian.sheet(k)); i++) await new Promise(r => setTimeout(r, 250));   // the painted windows have come
  for (const [name, pos, go, t] of [['calm', 2, null, o.t], ['calm, button lit', 2, 'calm', o.t], ['half way to the next', 2.5, null, o.t + 0.7], ['the first', 0, null, o.t + 1.9], ['the last', 5, null, o.t + 3.3]]) {
    V.mood = { pos: pos, to: pos, a: 1, aTo: 1, go: go }; T.drawAt(t, { moodBead: null }); out['first question: ' + name] = f(); }
  V.mood = null; return out; }"""


async def same(base):
    """Every plate, card back and marble, for every ground and mood: this checkout with TS_WHEEL_TONE unset against another checkout (the commit before).
    And the first question (the mood), drawn for the same moments in both: it is not to change."""
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files']); got = {}
        for name, url, init in (('before', (pathlib.Path(base) / 'docs/index.html').as_uri(), ''), ('now, option off', URL, ''), ('now, option on', URL, 'window.TS_WHEEL_TONE = true;')):
            ctx, page = await open_page(b, BIRTH['water'], init=init, url=url); got[name] = await page.evaluate(HASH)
            if 'on' not in name.split(', ')[-1].split() or name == 'before': got[name].update(await page.evaluate(FIRST, {'t': T0}))
            await ctx.close()
        await b.close()
    a, o, w = got['before'], got['now, option off'], got['now, option on']; bad = [k for k in a if a[k] != o[k]]; moved = [k for k in a if k in w and a[k] != w[k]]
    print('pictures compared:', len(a), '(of them the first question:', len([k for k in a if k.startswith('first')]), ') | different with the option off:', len(bad), bad[:8])
    print('different with the option on:', len(moved), '(expected: every plate and back of wood, fire, earth and metal; none of water, none; no marble)')
    print('  unchanged with it on:', sorted(k for k in a if k in w and a[k] == w[k]))
    return not bad


# ---- with motion reduced: states switch at once, and nothing drifts, turns or flies ----
async def reduced(out):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files']); errs = []
        ctx, page = await open_page(b, BIRTH['fire'], 'zh', reduced=True, errs=errs); t = T0 + 9; shots = []; names = []
        print('the page takes motion as reduced:', await page.evaluate("window.__TS2.state(0).reduced"))
        async def one(name, **o): await frame(page, t=o.pop('t', t), **o); shots.append(await grab(page)); names.append(name)
        await one('the moment it comes', since=0); await one('one second on', since=1, t=t + 1); await one('four seconds on', since=4, t=t + 4)
        await one('drawn to 0.1', since=5, e=0.1, touched=True, word_t=t - 0.02, trail=[[0.2, t - 0.1, -1], [0.15, t - 0.05, -1]])
        await one('drawn to 0.9', since=5, e=0.9, touched=True, word_t=t - 0.02, sun=2.0)
        await one('the amount given', since=6, e=0.9, touched=True, go='calm', go_t=t - 0.01)
        await ctx.close(); await b.close()
    def diff(a, b): return max(mx for mn, mx in ImageChops.difference(a, b).getextrema())
    print('largest difference between the moment it comes and one second on: %d, and four seconds on: %d (0 = nothing moves by itself)' % (diff(shots[0], shots[1]), diff(shots[0], shots[2])))
    row(shots, 320, labels=names).save(out, quality=92); print('wrote', out, '| console:', sorted(set(errs))[:4] if errs else 'clean')


# ---- how the words stand against each room ----
def lum(c):
    v = [x / 255 for x in c[:3]]; v = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v]; return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]


BLANK = "(t) => { const T = window.__TS2, m = Object.assign({}, T.state(t).mood); for (const k of ['titleZ', 'titleE', 'wordZ', 'wordE', 'lowZ', 'lowE', 'highZ', 'highE', 'hint']) m[k] = ''; T.drawAt(t, { mood: m }); return true; }"
INKS = {'title': ((246, 239, 220), 1.0), 'words': ((240, 206, 132), 1.0), 'ends': ((246, 239, 220), 0.78), 'hint, mean': ((232, 196, 122), 0.7), 'hint, dimmest': ((232, 196, 122), 0.48)}   # the scene's own inks; the hint breathes between 0.48 and 0.92


async def contrast(lang='zh'):
    """For each room: where each line of words stands (found by drawing the screen with and without its words), what lies behind it there, and the
    WCAG ratio of the words' own ink laid on the mean of that ground and on its brightest twentieth."""
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files']); worst = {}
        for el in ORDER:
            ctx, page = await open_page(b, BIRTH[el], lang); await frame(page, mood='calm', e=0.5); a = await grab(page)
            await page.evaluate(BLANK, T0 + 61.02); g = await grab(page); u = await page.evaluate("window.__TS2.layout().u"); cy = await page.evaluate("(() => { const b = window.__TS2.layout().mood.bar; return b.y + b.h / 2; })()"); ok = await page.evaluate("(() => { const b = window.__TS2.layout().mood.ok; return b.y + b.h; })()"); await ctx.close()
            k = a.width / 390; bands = {'title': (cy - 196 * u, cy - 132 * u), 'words': (cy - 100 * u, cy - 40 * u), 'ends': (cy + 30 * u, cy + 52 * u), 'hint': (ok + 16 * u, ok + 38 * u)}; line = []
            for name, (y0, y1) in bands.items():
                box = (0, round(y0 * k), a.width, round(y1 * k)); d = ImageChops.difference(a.crop(box), g.crop(box)).convert('L').point(lambda v: 255 if v > 24 else 0); bb = d.getbbox()
                if not bb: line.append('%s: not found' % name); continue
                px = [tuple(c) for c in np.asarray(g.crop(box).crop(bb)).reshape(-1, 3).tolist()]; ls = sorted(lum(c) for c in px); mean = sum(ls) / len(ls); hi = ls[int(len(ls) * 0.95)]; mc = [sum(c[i] for c in px) / len(px) for i in range(3)]
                for ink in [n for n in INKS if n.split(',')[0] == name]:
                    col, al = INKS[ink]; lt = lum([col[i] * al + mc[i] * (1 - al) for i in range(3)]); r0 = (lt + 0.05) / (mean + 0.05); r1 = (lt + 0.05) / (hi + 0.05); line.append('%s %.1f (%.1f)' % (ink, r0, r1)); worst[ink] = min(worst.get(ink, 99), r1)
            print('%-6s' % el, ' | '.join(line))
        await b.close()
    print('ratio on the mean of the ground behind the words (on its brightest twentieth). Least of all five rooms, brightest twentieth:', {k: round(v, 1) for k, v in worst.items()})


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'grounds': asyncio.run(grounds(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'zh'))
    elif cmd == 'wheel': asyncio.run(wheel(sys.argv[2]))
    elif cmd == 'cost': asyncio.run(cost(sys.argv[2] if len(sys.argv) > 2 else None, sys.argv[3] if len(sys.argv) > 3 else None))
    elif cmd == 'reduced': asyncio.run(reduced(sys.argv[2]))
    elif cmd == 'contrast': asyncio.run(contrast(sys.argv[2] if len(sys.argv) > 2 else 'zh'))
    elif cmd == 'same': sys.exit(0 if asyncio.run(same(sys.argv[2])) else 1)
    elif cmd == 'film': asyncio.run(film(sys.argv[2], *(sys.argv[3:6])))
    else: print(__doc__)
