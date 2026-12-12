#!/usr/bin/env python3
"""pack_layers.py <who> [scale]: the owner's layered drawing of a guardian, packed for the page.

In:  art/guardians2/<who>/pivots.json (the canvas, and for each piece its place in the pile, its pin, its parent and its bounds)
     art/guardians2/<who>/layers/*.png (every piece on the full canvas, clear around it)
Out: docs/guardian2/<who>/atlas.webp   every piece cut to what is painted of it, all on one sheet
     docs/guardian2/<who>/bg.webp      the ground (the bottom piece, which has no parent and fills the canvas), cut to the square of the stage
     src/puppetdata.js                  window.TSPuppetData[who]: where each piece is on the sheet and in the picture
The pieces are made smaller with their colour weighed by how solid it is, so no dark fringe comes at their edges."""
import json, os, pathlib, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter
ROOT = pathlib.Path(__file__).resolve().parents[2]; WHO = sys.argv[1]; SCALE = float(sys.argv[2]) if len(sys.argv) > 2 else 0.75
STAGE = {'venus': (543, 612, 566), 'sun': (543, 612, 566), 'moon': (540, 591, 590)}  # the round of the stage in her picture: its middle and how far it reaches (the Moon's: the middle of her orbit ring, and a little past it, so that the ring and its beads stand whole inside the stage's own wire)
# What lies behind the figure and does not move (a ring, rays, gold leaf in the corners, hanging threads) is laid onto the ground, from the back to the front, and is not a piece.
BACK = {'sun': ['solar_rim', 'solar_rays', 'star_threads', 'foil_right', 'foil_lower_left', 'foil_upper_left'],
        'moon': ['moon_orbit'] + ['star_%02d' % i for i in range(10, 0, -1)] + ['threads_lower', 'threads_right', 'threads_left', 'foil_bottom_right', 'foil_bottom_left', 'foil_top_right', 'foil_top_left'] + ['lunar_phase_%02d' % i for i in range(4, 0, -1)]}
WIDE = ['moon']  # one whose stage reaches well past the sides of her canvas: her ground is carried on there as a mirror at the canvas's edge would show it
SHEET = 1400; GAP = 2
# What the pack left rough where one piece lies under another, and so is seen only when the piece above it moves far, is mended here (her files are not
# changed). 'trim_x' cuts a piece off outside two lines; 'mirror_up' continues what is below a line upward over a rough patch, as a mirror would;
# 'calm' gives pixels much redder-brighter than the piece is the piece's own colour from the other side of its pin.
MEND = {'venus': {'neckline': [('trim_x', 386, 684)], 'corset': [('mirror_up', 334, 384, 722), ('mirror_up', 688, 742, 730)], 'shoulders': [('calm', 56)]},
        # The Moon's pack was cut from one flat picture, and what lay under another piece was filled in roughly: smears of hair across her chest and neck, a
        # flat dark flap on each front pleat above its knee, streaks of orange behind the right pleat, a sliver of her far curl left in the paper. Mended by
        # what a piece has UNDER the pieces above it as she was painted (so nothing seen at rest is changed): 'fill_under' gives that, inside a box, one
        # colour (her skin; the dark of the gown's inside); 'trim_under' cuts it away further than so many pixels from what is seen of the piece (but not
        # inside a box given), so that what is behind shows there and not a flat patch; 'erode_under' cuts it away within so many pixels of the piece's own
        # outline (the gown's inside, which is all underneath: when a pleat swings off it, the Moon behind is seen at the skirt's edge, not a dark strip);
        # 'patch' lays over a box what is beside it (dx, dy away). Nothing seen with every piece at rest is changed, but for the three pieces of the gown's
        # inside marked 'soft': of those, the hair-fine dark edge that showed through the soft rim of the pleat above is cut too (it stayed behind as a drawn
        # line across the Moon when the pleat swung away).
        'moon': {'navy_paper': [('patch', 586, 570, 618, 646, 36, 0)], 'moon_orbit': [('fill_under', (380, 1090, 900, 1160), (176, 128, 52))],  # (her ring where it passes behind the skirt was left pale: given its own gold)
                  'torso_core': [('fill_under', (425, 380, 545, 565), (24, 13, 17)), ('trim_under', 10, (425, 380, 545, 565))],
                 'front_skirt_left': [('trim_under', 1)], 'front_skirt_right': [('trim_under', 1)], 'train_left': [('soft', 96), ('trim_under', 2)], 'train_right': [('fill_under', None, (38, 48, 56)), ('soft', 96), ('erode_under', 36)], 'gown_lining': [('soft', 96), ('erode_under', 36)],
                 'hair_back_far': [('trim_under', 8)], 'hair_curl_near': [('trim_under', 8)]}}
def boxed(size, b): m = Image.new('L', size, 0); ImageDraw.Draw(m).rectangle((b[0], b[1], b[2] - 1, b[3] - 1), fill=255); return m
def mend(l, im, cover=None):
    thr = 250  # how solid the pieces above must be over a pixel for it to count as underneath ('soft' lowers it for a piece: the hair-fine edge that showed through the soft rim of the piece above goes too)
    for m in MEND.get(WHO, {}).get(l['id'], []):  # the Moon's: by what lies under the pieces above (cover: how solid they are over each pixel)
        if m[0] == 'soft': thr = m[1]
        if m[0] == 'erode_under':
            a = im.getchannel('A'); hid = cover.point(lambda v: 255 if v >= thr else 0); core = a.point(lambda v: 255 if v > 127 else 0); n = sum(a.histogram()[128:])
            for i in range((m[1] + 3) // 4): core = core.filter(ImageFilter.MinFilter(9))
            keep = ImageChops.lighter(ImageChops.invert(hid), core).filter(ImageFilter.GaussianBlur(1.2)); im.putalpha(ImageChops.multiply(a, keep)); print('  mended', l['id'], 'eroded', n - sum(im.getchannel('A').histogram()[128:]), 'of', n, 'pixels')
        if m[0] in ('fill_under', 'trim_under'):
            a = im.getchannel('A'); hid = cover.point(lambda v: 255 if v >= thr else 0)
            if m[0] == 'fill_under':
                if m[1]: hid = ImageChops.multiply(hid, boxed(im.size, m[1]))
                im.paste(Image.new('RGBA', im.size, tuple(m[2]) + (255,)), (0, 0), hid); im.putalpha(a); print('  mended', l['id'], 'filled under', sum(ImageChops.multiply(hid, a).histogram()[128:]), 'pixels')
            else:
                seen = ImageChops.multiply(a.point(lambda v: 255 if v > 8 else 0), ImageChops.invert(hid)); keep = ImageChops.lighter(ImageChops.invert(hid), seen.filter(ImageFilter.MaxFilter(2 * m[1] + 1)))
                if len(m) > 2: keep = ImageChops.lighter(keep, boxed(im.size, m[2]))
                keep = keep.filter(ImageFilter.GaussianBlur(1.2)); n = sum(a.histogram()[128:]); im.putalpha(ImageChops.multiply(a, keep)); print('  mended', l['id'], 'trimmed', n - sum(im.getchannel('A').histogram()[128:]), 'of', n, 'pixels')
        elif m[0] == 'patch':
            x0, y0, x1, y1, dx, dy = m[1:]; mk = Image.new('L', (x1 - x0, y1 - y0), 0); ImageDraw.Draw(mk).rectangle((5, 5, x1 - x0 - 6, y1 - y0 - 6), fill=255); im.paste(im.crop((x0 + dx, y0 + dy, x1 + dx, y1 + dy)), (x0, y0), mk.filter(ImageFilter.GaussianBlur(3)))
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
layers = sorted(piv['layers'], key=lambda l: l['order_top_to_bottom']); last = layers[-1]['order_top_to_bottom']; cut = []; ground = None; back = {}; cover = Image.new('L', (W, H), 0)
for l in layers:  # from the top of the pile down: cover is how solid the pieces above are
    im = mend(l, Image.open(path_of(l)).convert('RGBA'), cover); assert im.size == (W, H), (l['file'], im.size); bb = im.getchannel('A').getbbox(); cover = ImageChops.lighter(cover, im.getchannel('A'))
    if os.environ.get('MEND_OUT') and l['id'] in MEND.get(WHO, {}): im.save(pathlib.Path(os.environ['MEND_OUT']) / (l['id'] + '.png'))  # MEND_OUT=<folder>: the mended pieces are kept there too, to be looked at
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
    pad = max(0, r - cx, cx + r - W) if WHO in WIDE else 0
    if pad:  # the bare paper first, so that nothing laid on it (her ring, her stars) is seen twice
        wide = Image.new('RGBA', (W + 2 * pad, H)); wide.paste(ground, (pad, 0)); wide.paste(ground.crop((0, 0, pad, H)).transpose(Image.FLIP_LEFT_RIGHT), (0, 0)); wide.paste(ground.crop((W - pad, 0, W, H)).transpose(Image.FLIP_LEFT_RIGHT), (W + pad, 0)); ground = wide
    for name in BACK.get(WHO, []): ground.alpha_composite(back[name], (pad, 0))
    gx0, gy0, gx1, gy1 = max(-pad, cx - r), max(0, cy - r), min(W + pad, cx + r), min(H, cy + r)
    g = ground.crop((gx0 + pad, gy0, gx1 + pad, gy1)).convert('RGB'); g = g.resize((round(g.width * SCALE), round(g.height * SCALE)), Image.LANCZOS); g.save(out / 'bg.webp', quality=86, method=6)
    data['bg'] = {'src': 'guardian2/%s/bg.webp' % WHO, 'box': [gx0, gy0, gx1 - gx0, gy1 - gy0]}
js = ROOT / 'src/puppetdata.js'; HEAD = "/* Today's Sign: where the pieces of each layered guardian are. Written by lab8/puppet/pack_layers.py from art/guardians2: not to be changed by hand. */\nwindow.TSPuppetData = "
allp = {}
if js.exists():
    t = js.read_text(); allp = json.loads(t[t.index('window.TSPuppetData = ') + len('window.TSPuppetData = '):].rstrip().rstrip(';'))
allp[WHO] = data; js.write_text(HEAD + json.dumps(allp, separators=(',', ':')) + ';\n')
print(WHO, len(cut), 'pieces; atlas', sheet.size, (out / 'atlas.webp').stat().st_size // 1024, 'KB; bg', ((out / 'bg.webp').stat().st_size // 1024 if ground is not None else 0), 'KB; data', js.stat().st_size, 'bytes')
