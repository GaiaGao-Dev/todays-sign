#!/usr/bin/env python3
"""pack_layers.py <who> [scale]: the owner's layered drawing of a guardian, packed for the page.

In:  art/guardians2/<who>/pivots.json (the canvas, and for each piece its place in the pile, its pin, its parent and its bounds)
     art/guardians2/<who>/layers/*.png (every piece on the full canvas, clear around it)
Out: docs/guardian2/<who>/atlas.webp   every piece cut to what is painted of it, all on one sheet
     docs/guardian2/<who>/bg.webp      the ground (the bottom piece, which has no parent and fills the canvas), cut to the square of the stage
     src/puppetdata.js                  window.TSPuppetData[who]: where each piece is on the sheet and in the picture
The pieces are made smaller with their colour weighed by how solid it is, so no dark fringe comes at their edges."""
import json, pathlib, sys
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]; WHO = sys.argv[1]; SCALE = float(sys.argv[2]) if len(sys.argv) > 2 else 0.75
STAGE = {'venus': (543, 612, 566), 'sun': (543, 612, 566)}  # the round of the stage in her picture: its middle and how far it reaches
# What lies behind the figure and does not move (a ring, rays, gold leaf in the corners, hanging threads) is laid onto the ground, from the back to the front, and is not a piece.
BACK = {'sun': ['solar_rim', 'solar_rays', 'star_threads', 'foil_right', 'foil_lower_left', 'foil_upper_left']}
SHEET = 1400; GAP = 2
# What the pack left rough where one piece lies under another, and so is seen only when the piece above it moves far, is mended here (her files are not
# changed). 'trim_x' cuts a piece off outside two lines; 'mirror_up' continues what is below a line upward over a rough patch, as a mirror would;
# 'calm' gives pixels much redder-brighter than the piece is the piece's own colour from the other side of its pin.
MEND = {'venus': {'neckline': [('trim_x', 386, 684)], 'corset': [('mirror_up', 334, 384, 722), ('mirror_up', 688, 742, 730)], 'shoulders': [('calm', 56)]}}
def mend(l, im):
    px = im.load(); w, h = im.size
    for m in MEND.get(WHO, {}).get(l['id'], []):
        if m[0] == 'trim_x':
            for y in range(h):
                for x in list(range(0, m[1] + 4)) + list(range(m[2] - 4, w)):
                    r, g, b, a = px[x, y]
                    if a: k = max(0.0, min(1.0, (x - m[1]) / 4.0)) if x < m[1] + 4 else max(0.0, min(1.0, (m[2] - x) / 4.0)); px[x, y] = (r, g, b, int(a * k))
        elif m[0] == 'mirror_up':
            for y in range(0, m[3]):
                for x in range(m[1], m[2]):
                    if px[x, y][3]:
                        q = px[x, min(h - 1, 2 * m[3] - y)]
                        if q[3] > 200: px[x, y] = (q[0], q[1], q[2], px[x, y][3])
        elif m[0] == 'calm':
            ax = int(round(pin_of(l)[0])); good = [px[x, y] for y in range(0, h, 3) for x in range(0, w, 3) if px[x, y][3] > 250 and px[x, y][0] <= m[1]]; mean = tuple(sum(c[i] for c in good) // len(good) for i in range(3)); n = 0
            for y in range(h):
                for x in range(w):
                    r, g, b, a = px[x, y]
                    if a and r > m[1]:
                        x2 = 2 * ax - x; q = px[x2, y] if 0 <= x2 < w else (0, 0, 0, 0); px[x, y] = (q[0], q[1], q[2], a) if q[3] > 250 and q[0] <= m[1] else (mean[0], mean[1], mean[2], a); n += 1
            print('  mended', l['id'], n, 'pixels')
    return im
src = ROOT / 'art/guardians2' / WHO; piv = json.load(open(src / 'pivots.json')); W, H = piv['canvas_px']; cx, cy, r = STAGE[WHO]
out = ROOT / 'docs/guardian2' / WHO; out.mkdir(parents=True, exist_ok=True)
def pin_of(l): return l.get('anchor_px') or l['pivot_px']  # her two packs name the pin differently
def path_of(l):
    p = src / l['file']
    return p if p.exists() else src / 'layers' / pathlib.Path(l['file']).name
layers = sorted(piv['layers'], key=lambda l: l['order_top_to_bottom']); last = layers[-1]['order_top_to_bottom']; cut = []; ground = None; back = {}
for l in layers:
    im = mend(l, Image.open(path_of(l)).convert('RGBA')); assert im.size == (W, H), (l['file'], im.size); bb = im.getchannel('A').getbbox()
    if l.get('parent') is None and l['order_top_to_bottom'] == last and bb == (0, 0, W, H): ground = im; continue
    if l['id'] in BACK.get(WHO, []): back[l['id']] = im; continue
    x0, y0, x1, y1 = max(0, bb[0] - 2), max(0, bb[1] - 2), min(W, bb[2] + 2), min(H, bb[3] + 2); w2, h2 = max(1, round((x1 - x0) * SCALE)), max(1, round((y1 - y0) * SCALE))
    small = im.crop((x0, y0, x1, y1)).convert('RGBa').resize((w2, h2), Image.LANCZOS).convert('RGBA')
    cut.append({'id': l['id'], 'z': l['order_top_to_bottom'], 'parent': l.get('parent'), 'pin': [round(v, 1) for v in pin_of(l)], 'box': [x0, y0, x1 - x0, y1 - y0], 'im': small})
x = y = rowh = 0  # the tallest first, in rows
for c in sorted(cut, key=lambda c: -c['im'].height):
    w2, h2 = c['im'].size
    if x + w2 > SHEET: x = 0; y += rowh + GAP; rowh = 0
    c['at'] = [x, y, w2, h2]; x += w2 + GAP; rowh = max(rowh, h2)
sheet = Image.new('RGBA', (SHEET, y + rowh), (0, 0, 0, 0))
for c in cut: sheet.paste(c['im'], (c['at'][0], c['at'][1]))
sheet.save(out / 'atlas.webp', quality=90, alpha_quality=100, exact=True, method=6)
data = {'w': W, 'h': H, 'cx': cx, 'cy': cy, 'r': r, 'atlas': 'guardian2/%s/atlas.webp' % WHO, 'pieces': [{k: c[k] for k in ('id', 'z', 'parent', 'pin', 'box', 'at')} for c in cut]}
if ground is not None:
    for name in BACK.get(WHO, []): ground.alpha_composite(back[name])
    gx0, gy0, gx1, gy1 = max(0, cx - r), max(0, cy - r), min(W, cx + r), min(H, cy + r)
    g = ground.crop((gx0, gy0, gx1, gy1)).convert('RGB'); g = g.resize((round(g.width * SCALE), round(g.height * SCALE)), Image.LANCZOS); g.save(out / 'bg.webp', quality=86, method=6)
    data['bg'] = {'src': 'guardian2/%s/bg.webp' % WHO, 'box': [gx0, gy0, gx1 - gx0, gy1 - gy0]}
js = ROOT / 'src/puppetdata.js'; HEAD = "/* Today's Sign: where the pieces of each layered guardian are. Written by lab8/puppet/pack_layers.py from art/guardians2: not to be changed by hand. */\nwindow.TSPuppetData = "
allp = {}
if js.exists():
    t = js.read_text(); allp = json.loads(t[t.index('window.TSPuppetData = ') + len('window.TSPuppetData = '):].rstrip().rstrip(';'))
allp[WHO] = data; js.write_text(HEAD + json.dumps(allp, separators=(',', ':')) + ';\n')
print(WHO, len(cut), 'pieces; atlas', sheet.size, (out / 'atlas.webp').stat().st_size // 1024, 'KB; bg', ((out / 'bg.webp').stat().st_size // 1024 if ground is not None else 0), 'KB; data', js.stat().st_size, 'bytes')
