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
STAGE = {'venus': (543, 612, 566)}  # the round of the stage in her picture: its middle and how far it reaches
SHEET = 1400; GAP = 2
src = ROOT / 'art/guardians2' / WHO; piv = json.load(open(src / 'pivots.json')); W, H = piv['canvas_px']; cx, cy, r = STAGE[WHO]
out = ROOT / 'docs/guardian2' / WHO; out.mkdir(parents=True, exist_ok=True)
def path_of(l):
    p = src / l['file']
    return p if p.exists() else src / 'layers' / pathlib.Path(l['file']).name
layers = sorted(piv['layers'], key=lambda l: l['order_top_to_bottom']); last = layers[-1]['order_top_to_bottom']; cut = []; ground = None
for l in layers:
    im = Image.open(path_of(l)).convert('RGBA'); assert im.size == (W, H), (l['file'], im.size); bb = im.getchannel('A').getbbox()
    if l.get('parent') is None and l['order_top_to_bottom'] == last and bb == (0, 0, W, H): ground = im; continue
    x0, y0, x1, y1 = max(0, bb[0] - 2), max(0, bb[1] - 2), min(W, bb[2] + 2), min(H, bb[3] + 2); w2, h2 = max(1, round((x1 - x0) * SCALE)), max(1, round((y1 - y0) * SCALE))
    small = im.crop((x0, y0, x1, y1)).convert('RGBa').resize((w2, h2), Image.LANCZOS).convert('RGBA')
    cut.append({'id': l['id'], 'z': l['order_top_to_bottom'], 'parent': l.get('parent'), 'pin': [round(v, 1) for v in l['anchor_px']], 'box': [x0, y0, x1 - x0, y1 - y0], 'im': small})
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
    gx0, gy0, gx1, gy1 = max(0, cx - r), max(0, cy - r), min(W, cx + r), min(H, cy + r)
    g = ground.crop((gx0, gy0, gx1, gy1)).convert('RGB'); g = g.resize((round(g.width * SCALE), round(g.height * SCALE)), Image.LANCZOS); g.save(out / 'bg.webp', quality=86, method=6)
    data['bg'] = {'src': 'guardian2/%s/bg.webp' % WHO, 'box': [gx0, gy0, gx1 - gx0, gy1 - gy0]}
js = ROOT / 'src/puppetdata.js'; HEAD = "/* Today's Sign: where the pieces of each layered guardian are. Written by lab8/puppet/pack_layers.py from art/guardians2: not to be changed by hand. */\nwindow.TSPuppetData = "
allp = {}
if js.exists():
    t = js.read_text(); allp = json.loads(t[t.index('window.TSPuppetData = ') + len('window.TSPuppetData = '):].rstrip().rstrip(';'))
allp[WHO] = data; js.write_text(HEAD + json.dumps(allp, separators=(',', ':')) + ';\n')
print(WHO, len(cut), 'pieces; atlas', sheet.size, (out / 'atlas.webp').stat().st_size // 1024, 'KB; bg', ((out / 'bg.webp').stat().st_size // 1024 if ground is not None else 0), 'KB; data', js.stat().st_size, 'bytes')
