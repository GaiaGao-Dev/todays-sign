#!/usr/bin/env python3
"""frames.py [who] : the first frames for a guardian's clips, into lab8/video/v14/.
  f-plain.jpg       her painting as the app shows it (gold leaf laid on by the app's own gild(), so it is run in the built page), on black
  f-h02.jpg .. 12   the same with the thing of each house floating beside her, within reach of her free hand (house 1 is her own mirror: no thing)
Needs: python3 build.py first; playwright with Chrome (set CHROME to its path if it is not /usr/bin/google-chrome); Pillow.
The master painting is art/guardians/<who>.webp (1024 by 1536, on black). The things are cut from docs/fx/props.webp."""
import asyncio, base64, io, json, os, pathlib, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[2]; WHO = sys.argv[1] if len(sys.argv) > 1 else 'venus'; OUT = pathlib.Path(__file__).resolve().parent / 'v14'; OUT.mkdir(exist_ok=True)
URL = (ROOT / 'docs' / 'index.html').as_uri(); SRC = (ROOT / 'art' / 'guardians' / (WHO + '.webp')).as_uri(); CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
ST = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None}  # a made-up person: the page only has to load
# where each thing lies in docs/fx/props.webp: x, y, w, h, -, -, the middle of the thing (as part of h), its height (as part of h). The same table as FXC.props in src/scene.js.
CUT = [[0, 0, 130, 420, 0.496, 0.492, 0.26, 0.448], [138, 0, 150, 420, 0.49, 0.497, 0.215, 0.398], [296, 0, 125, 420, 0.492, 0.496, 0.218, 0.417], [429, 0, 117, 420, 0.487, 0.496, 0.25, 0.471], [554, 0, 189, 420, 0.397, 0.495, 0.192, 0.35], [751, 0, 161, 420, 0.41, 0.503, 0.346, 0.436],
       [920, 0, 170, 420, 0.479, 0.497, 0.145, 0.281], [1098, 0, 109, 420, 0.491, 0.495, 0.264, 0.519], [1215, 0, 157, 420, 0.538, 0.497, 0.277, 0.493], [1380, 0, 187, 420, 0.489, 0.497, 0.267, 0.329], [1575, 0, 203, 420, 0.49, 0.498, 0.199, 0.393], [1786, 0, 140, 420, 0.489, 0.496, 0.36, 0.59]]
AT = (918, 590)  # where the thing floats: on the black beside her halo, to our right

async def gilded():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox', '--allow-file-access-from-files']); page = await (await b.new_context(viewport={'width': 390, 'height': 844})).new_page()
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); localStorage.setItem('todays-sign-v5', %s);" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.TSGuardian && window.TSPaint && window.TSPaint.mat', timeout=30000); await page.wait_for_timeout(1200)
        url = await page.evaluate("""([src, who]) => new Promise((ok, no) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); window.TSGuardian.gild(c, who); ok(c.toDataURL('image/png')); }; im.onerror = no; im.src = src; })""", [SRC, WHO])
        await b.close(); return Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA')

def thing(props, h):
    if h == 11:  # one goblet out of the three
        big = props.crop((1575, 0, 1575 + 203, 200)).resize((406, 400), Image.LANCZOS); m = Image.new('L', big.size, 0)
        ImageDraw.Draw(m).polygon([(138, 44), (148, 22), (200, 12), (252, 22), (264, 44), (260, 112), (234, 168), (213, 192), (215, 300), (252, 318), (254, 338), (156, 338), (158, 318), (193, 300), (195, 192), (170, 168), (144, 112)], fill=255)
        big.putalpha(ImageChops.multiply(big.split()[3], m.filter(ImageFilter.GaussianBlur(1.2)))); return big.crop(big.getbbox())
    x, y, w, hh, _, _, cy, ht = CUT[h - 1]; c = props.crop((x, max(0, round((cy - ht / 2) * hh) - 5), x + w, min(hh, round((cy + ht / 2) * hh) + 5))); return c.crop(c.getbbox())  # by its height: the rod under it is left out

base = asyncio.run(gilded()); props = Image.open(ROOT / 'docs' / 'fx' / 'props.webp').convert('RGBA'); base.convert('RGB').save(OUT / 'f-plain.jpg', quality=95)
for h in range(2, 13):
    t = thing(props, h); k = min(235 / t.height, 190 / t.width); g = t.resize((round(t.width * k), round(t.height * k)), Image.LANCZOS); cx, cy = AT
    glow = Image.new('RGBA', base.size, (0, 0, 0, 0)); ImageDraw.Draw(glow).ellipse([cx - 130, cy - 150, cx + 130, cy + 150], fill=(255, 226, 150, 70)); out = base.copy(); out.alpha_composite(glow.filter(ImageFilter.GaussianBlur(44))); out.alpha_composite(g, (cx - g.width // 2, cy - g.height // 2))
    out.convert('RGB').save(OUT / ('f-h%02d.jpg' % h), quality=95)
print('first frames in', OUT)
