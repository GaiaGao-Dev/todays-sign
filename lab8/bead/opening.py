#!/usr/bin/env python3
"""opening.py : what the page opens on (the Moon, the solar term, what is special in the sky), looked at exactly, with the clock stopped.

  opening.py sheet OUT.jpg [zh|en|both] [NOW] [--reduced] [--skip]
        every frame of the first two and a half seconds at 60 a second (the gathering, each peak of light, each thing landing), then a few of the
        rest; with --skip, every frame of a tap sending it away. One picture, the frames numbered with their time.
  opening.py film OUTDIR [zh|en|both] [NOW] [--reduced]
        the opening at true speed, 30 frames a second: half a second of the page before it, the opening, a tap after five seconds, the page again.
        OUTDIR/f0000.jpg..., film.mp4, sheet.jpg (every third frame).
  opening.py stills OUTDIR
        the opening at rest on days of each kind, in Chinese, in English and in both, and one with motion reduced: OUTDIR/<name>.png and all.jpg.
  opening.py one OUT.png [zh|en|both] [NOW] [SECONDS] [--reduced] [--size WxH]
        one frame, SECONDS after it began (3.2 if not given).

NOW is what the page takes the time to be, as the clock on the wall has it in New York (the browser is set there): 2026-12-11T19:30:00 if not given.
Needs Playwright for Python, Pillow, ffmpeg (for the film) and Chrome at /usr/bin/google-chrome. The page is docs/index.html of this checkout: build
first. The hooks are window.__TS_NOW (pins the page's clock), window.__TS_HOLD (the page stops drawing by itself), __TS2.state(t) and
__TS2.drawAt(t, overrides): the opening is handed to drawAt as it stood when the page began it, so that it can be drawn for any moment, long after
the page itself has let it go. Only a made-up birthday is used.
"""
import asyncio, io, json, pathlib, subprocess, sys
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = (ROOT / 'docs/index.html').as_uri()
CHROME = '/usr/bin/google-chrome'
BIRTH = '1995-06-10'
NOW = '2026-12-11T19:30:00'
T0 = 700.0   # the film's own clock, far from the page's: the opening begins here
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
FLAGS = [a for a in sys.argv[1:] if a.startswith('--')]

DAYS = [  # name, what the page takes the time to be (New York), what the day is
    ('ordinary', '2026-12-11T19:30:00', 'an ordinary day: the Moon and the term'),
    ('term-begins', '2026-12-21T19:30:00', 'the winter solstice begins (15:50 in New York)'),
    ('full-moon', '2026-12-23T19:30:00', 'full Moon (20:28 in New York)'),
    ('new-moon', '2026-12-08T19:30:00', 'new Moon (19:52 in New York)'),
    ('mercury-turns', '2027-02-09T19:30:00', 'Mercury turns retrograde'),
    ('mercury-retrograde', '2027-02-12T19:30:00', 'Mercury retrograde, some days in'),
    ('full-moon-and-mercury', '2027-02-20T19:30:00', 'two notes: full Moon, and Mercury still retrograde'),
    ('meteors', '2026-12-13T19:30:00', 'the Geminids at their height'),
    ('eclipse-sun', '2027-08-02T05:30:00', 'a total eclipse of the Sun (the longest note there is)'),
    ('eclipse-moon-tomorrow', '2026-03-02T19:30:00', 'an eclipse of the Moon tomorrow at dawn, and Mercury retrograde'),
]


def store(lang):
    return {'lang': lang, 'birth': BIRTH, 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None,
            'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}


async def open_page(browser, lang='zh', now=NOW, reduced=False, size=(390, 844), dsf=2, errs=None):
    """The page with the made-up person on the day asked for, stopped at the moment its opening begins. Gives back the opening as the page made it."""
    ctx = await browser.new_context(viewport={'width': size[0], 'height': size[1]}, device_scale_factor=dsf, has_touch=True, locale='zh-CN',
                                    timezone_id='America/New_York', reduced_motion='reduce' if reduced else 'no-preference')
    page = await ctx.new_page()
    if errs is not None:
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)[:300]))
        page.on('console', lambda m: errs.append(m.type + ': ' + m.text[:200]) if m.type in ('error', 'warning') else None)
    await page.add_init_script("window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }"
                               % (now, json.dumps(json.dumps(store(lang)))))
    await page.goto(URL)
    await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
    await page.wait_for_function('window.__TS2.V.duty', timeout=20000)
    try: await page.wait_for_function("window.TSGuardian.sheet('fx-rays') && window.__TS2.state(0).fonts", timeout=15000)
    except Exception as e: print('!! the painted rays or the letters did not come:', str(e)[:80])
    duty = await page.evaluate("(() => { window.__TS_HOLD = true; const T = window.__TS2, d = T.state(T.V.duty.t0 + 1).duty; window.__open = d; return d; })()")
    await page.wait_for_timeout(700)   # the first card has finished coming up under it
    return ctx, page, duty


DRAW = """(o) => { const T = window.__TS2, d = window.__open; window.__TS_HOLD = true;
  T.drawAt(o.t, { duty: o.on ? Object.assign({}, d, { t0: o.t0, skip: o.skip === undefined ? null : o.skip }) : null }); return true; }"""


async def grab(page):
    return Image.open(io.BytesIO(await page.screenshot())).convert('RGB')


def face(size=14):
    for f in ('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf'):
        if pathlib.Path(f).exists(): return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def grid(ims, labels, cols, w, out, gap=3):
    tiles = []
    for im, lab in zip(ims, labels):
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); d = ImageDraw.Draw(im)
        if lab: d.rectangle((0, 0, 8 + 7 * len(lab), 15), fill=(0, 0, 0)); d.text((3, 1), lab, fill=(255, 236, 170), font=face(12))
        tiles.append(im)
    rows = (len(tiles) + cols - 1) // cols; h = tiles[0].height; sh = Image.new('RGB', (cols * (w + gap) - gap, rows * (h + gap) - gap), (0, 0, 0))
    for k, im in enumerate(tiles): sh.paste(im, ((k % cols) * (w + gap), (k // cols) * (h + gap)))
    sh.save(out, quality=90); print('wrote', out, sh.size)


async def sheet(out, lang='zh', now=NOW, reduced=False, skip=False):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files']); errs = []
        ctx, page, duty = await open_page(b, lang, now, reduced, errs=errs); print('the opening:', json.dumps({k: duty[k] for k in ('name', 'post', 'len')}, ensure_ascii=False), '| term', json.dumps(duty['term'], ensure_ascii=False), '| notes', json.dumps(duty['notes'], ensure_ascii=False))
        ims, labels = [], []
        if skip: times = [(4.0 + i / 60, 4.0) for i in range(-2, 22)]            # a tap at four seconds: every frame of its going
        elif reduced: times = [(x, None) for x in (0.0, 0.02, 0.1, 0.5, 2.0, duty['len'] - 0.02, duty['len'] + 0.02)]
        else: times = [(i / 60, None) for i in range(-2, 151)] + [(x, None) for x in (2.75, 3.0, 3.5, 4.0, 5.0, duty['len'] - 0.6, duty['len'] - 0.4, duty['len'] - 0.25, duty['len'] - 0.1, duty['len'] + 0.02)]
        for x, sk in times:
            await page.evaluate(DRAW, {'t': T0 + x, 't0': T0, 'on': True, 'skip': None if sk is None else T0 + sk}); ims.append(await grab(page)); labels.append('%.3f' % x)
        await b.close()
    grid(ims, labels, 12 if len(ims) > 30 else 8 if len(ims) > 8 else len(ims), 195 if len(ims) > 30 else 260, out); print('console:', sorted(set(errs))[:6] if errs else 'clean')


async def film(outdir, lang='zh', now=NOW, reduced=False, fps=30, width=540):
    out = pathlib.Path(outdir); out.mkdir(parents=True, exist_ok=True)
    for f in out.glob('f*.jpg'): f.unlink()
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files']); errs = []
        ctx, page, duty = await open_page(b, lang, now, reduced, errs=errs); pre, tap, post = 0.5, 5.0, 0.9; n = round((pre + tap + post) * fps); ims = []
        for i in range(n):
            x = i / fps - pre   # seconds since the opening began
            await page.evaluate(DRAW, {'t': T0 + x, 't0': T0, 'on': x >= 0 and x < tap + 0.3, 'skip': T0 + tap if x >= tap else None})
            shot = await page.screenshot(type='jpeg', quality=93); (out / ('f%04d.jpg' % i)).write_bytes(shot)
            if i % 3 == 0: ims.append((Image.open(io.BytesIO(shot)).convert('RGB'), '%.2f' % x))
        await b.close()
    print('frames:', n, '| console:', sorted(set(errs))[:6] if errs else 'clean')
    grid([im for im, l in ims], [l for im, l in ims], 10, 216, out / 'sheet.jpg')
    tmp = out / 'film.tmp.mp4'
    r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', str(out / 'f%04d.jpg'), '-vf', 'scale=%d:-2:flags=lanczos' % width, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'slow', '-movflags', '+faststart', str(tmp)])
    if r.returncode == 0: tmp.replace(out / 'film.mp4'); print('wrote', out / 'film.mp4')
    else: print('!! ffmpeg failed with', r.returncode)


async def stills(outdir):
    out = pathlib.Path(outdir); out.mkdir(parents=True, exist_ok=True); jobs = []
    for name, now, what in DAYS:
        for lang in ('zh', 'en'): jobs.append((name + '-' + lang, lang, now, False, what))
    for name in ('ordinary', 'term-begins', 'full-moon-and-mercury', 'eclipse-sun'):
        now = [d for d in DAYS if d[0] == name][0][1]; jobs.append((name + '-both', 'both', now, False, 'both languages'))
    jobs.append(('full-moon-and-mercury-reduced-zh', 'zh', [d for d in DAYS if d[0] == 'full-moon-and-mercury'][0][1], True, 'motion reduced'))
    jobs.append(('ordinary-reduced-both', 'both', NOW, True, 'motion reduced'))
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files']); errs = []; sem = asyncio.Semaphore(3)

        async def one(job):
            name, lang, now, red, what = job
            async with sem:
                ctx, page, duty = await open_page(b, lang, now, red, errs=errs)
                await page.evaluate(DRAW, {'t': T0 + 3.2, 't0': T0, 'on': True}); im = await grab(page); await ctx.close()
            im.save(out / (name + '.png')); return name, im, duty
        res = await asyncio.gather(*[one(j) for j in jobs]); await b.close()
    for name, im, duty in res: print(name, '|', duty['name'], '|', duty['term']['name'], duty['term']['l1'], '|', ' / '.join(n['l1'] for n in duty['notes']))
    grid([im for name, im, duty in res], [name for name, im, duty in res], 6, 300, out / 'all.jpg'); print('console:', sorted(set(errs))[:6] if errs else 'clean')


async def one(out, lang='zh', now=NOW, secs=3.2, reduced=False, size=(390, 844)):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files']); errs = []
        ctx, page, duty = await open_page(b, lang, now, reduced, size=size, errs=errs)
        await page.evaluate(DRAW, {'t': T0 + secs, 't0': T0, 'on': True}); (await grab(page)).save(out); await b.close()
    print('wrote', out, '|', json.dumps(duty['term'], ensure_ascii=False), '| notes', json.dumps(duty['notes'], ensure_ascii=False), '| console:', sorted(set(errs))[:6] if errs else 'clean')


if __name__ == '__main__':
    mode = ARGS[0] if ARGS else 'sheet'; red = '--reduced' in FLAGS; lang = ARGS[2] if len(ARGS) > 2 else 'zh'; now = ARGS[3] if len(ARGS) > 3 else NOW
    if mode == 'sheet': asyncio.run(sheet(ARGS[1], lang, now, red, '--skip' in FLAGS))
    elif mode == 'film': asyncio.run(film(ARGS[1], lang, now, red))
    elif mode == 'stills': asyncio.run(stills(ARGS[1]))
    elif mode == 'one':
        size = (390, 844)
        for i, a in enumerate(sys.argv):
            if a == '--size': size = tuple(int(v) for v in sys.argv[i + 1].split('x'))
        args = [a for a in ARGS if 'x' not in a or not a.replace('x', '').isdigit()]
        asyncio.run(one(args[1], args[2] if len(args) > 2 else 'zh', args[3] if len(args) > 3 else NOW, float(args[4]) if len(args) > 4 else 3.2, red, size))
    else: print(__doc__)
