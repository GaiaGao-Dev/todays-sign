#!/usr/bin/env python3
"""pack_layers.py <who> [scale]: the owner's layered drawing of a guardian, packed for the page.

In:  art/guardians2/<who>/pivots.json (the canvas, and for each piece its place in the pile, its pin, its parent and its bounds)
     art/guardians2/<who>/layers/*.png (every piece on the full canvas, clear around it)
Out: docs/guardian2/<who>/atlas.webp   every piece cut to what is painted of it, all on one sheet
     docs/guardian2/<who>/bg.webp      the ground (the bottom piece, which has no parent and fills the canvas), cut to the square of the stage
     src/puppetdata.js                  window.TSPuppetData[who]: where each piece is on the sheet and in the picture
The pieces are made smaller with their colour weighed by how solid it is, so no dark fringe comes at their edges."""
import json, os, pathlib, sys
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parents[2]; WHO = sys.argv[1]; SCALE = float(sys.argv[2]) if len(sys.argv) > 2 else 0.75
STAGE = {'venus': (543, 612, 566), 'sun': (543, 612, 566), 'mars': (543, 558, 620)}  # the round of the stage in her picture: its middle and how far it reaches
# Mars: his ring of fire is his halo, high behind his head, and his open hand is low and far out; the round is the smallest about the middle of the
# canvas that holds the tips of the six flames and the fingers of that hand (both reach 601 from its middle), with a little to spare.
# What lies behind the figure and does not move (a ring, rays, gold leaf in the corners, hanging threads) is laid onto the ground, from the back to the front, and is not a piece.
BACK = {'sun': ['solar_rim', 'solar_rays', 'star_threads', 'foil_right', 'foil_lower_left', 'foil_upper_left'],
        'mars': ['mars_halo', 'chain_left_01', 'chain_left_03', 'chain_right_01', 'chain_right_03']}  # his ring (the flames ride it; a ring turned looks the same), and the four chains the round does not reach
PAST = {'mars'}  # one whose round reaches past the edge of her canvas: the paper is carried on there as a mirror at the edge would show it
PILE = {'mars': {'mars_pauldron_cape_left': 31.5,  # a piece put elsewhere in the pile than her pack has it: the fold of the cape on his shoulder lies under the sword and the arm that holds it (she had painted the top of the pommel into the fold)
                 'mars_finger_right_thumb': 0.20, 'mars_finger_right_little': 0.21, 'mars_finger_right_ring': 0.22, 'mars_finger_right_middle': 0.23, 'mars_finger_right_index': 0.24, 'mars_hand_right': 0.25,
                 'mars_cuff_right': 0.26, 'mars_armband_right': 0.28, 'mars_forearm_right': 0.30, 'mars_upperarm_right': 0.35}}  # and his open arm, in her order, lies over the pleat that hangs from his shoulder to that wrist: raised, it passes before the pleat
SHEET = 1400; GAP = 2
# What the pack left rough where one piece lies under another, and so is seen only when the piece above it moves far, is mended here (her files are not
# changed). 'trim_x' cuts a piece off outside two lines; 'mirror_up' continues what is below a line upward over a rough patch, as a mirror would;
# 'calm' gives pixels much redder-brighter than the piece is the piece's own colour from the other side of its pin.
MEND = {'venus': {'neckline': [('trim_x', 386, 684)], 'corset': [('mirror_up', 334, 384, 722), ('mirror_up', 688, 742, 730)], 'shoulders': [('calm', 56)]}}
# Mars. What is under his two arms was hardly painted (blocks, the outline of the sword's guard, the top of the pommel painted into the fold of the
# cape), and both arms are to move far: all that the arms hide of the cape and its lining is painted again from what is seen of them, and so is what
# each piece of cloth hides of the next (they swing apart). The kinds are in heal.py.
SWORD_ARM = ['mars_finger_left_index', 'mars_finger_left_middle', 'mars_finger_left_ring', 'mars_finger_left_little', 'mars_finger_left_thumb', 'mars_hand_left', 'mars_sword_finial', 'mars_sword_pommel', 'mars_sword_jewel', 'mars_sword_guard',
             'mars_sword_blade', 'mars_sword_grip', 'mars_cuff_left', 'mars_armband_left', 'mars_forearm_left', 'mars_upperarm_left']
OPEN_ARM = ['mars_finger_right_thumb', 'mars_finger_right_little', 'mars_finger_right_ring', 'mars_finger_right_middle', 'mars_finger_right_index', 'mars_hand_right', 'mars_cuff_right', 'mars_armband_right', 'mars_forearm_right', 'mars_upperarm_right']
MEND['mars'] = {
    'mars_cape_lining_left': [('heal', SWORD_ARM, 2, {'solid': 1, 'rimgold': 6}), ('heal', '*', 0, {'solid': 1})],
    'mars_cape_left': [('heal', SWORD_ARM, 2, {'edge': ([(277, 680), (268, 720), (246, 840), (248, 900)], 'left'), 'rimgold': 6}), ('heal', '*', 0, {'solid': 1})],
    'mars_sword_guard': [('rim', ['mars_cape_lining_left', 'mars_cape_left', 'mars_torso'], 6)], 'mars_sword_grip': [('rim', ['mars_cape_lining_left', 'mars_cape_left'], 5)], 'mars_sword_blade': [('rim', ['mars_cape_lining_left', 'mars_cape_left'], 4)],
    'mars_cuff_right': [('rim', ['mars_cape_right', 'mars_cape_lining_right', 'mars_torso'], 5)], 'mars_head': [('rim', ['mars_neck'], 8)],
    'mars_cape_left_border': [('grow_up', 896, 842, 'mars_cape_left', 300)],
    'mars_cape_right': [('heal', OPEN_ARM, 2, {'solid': 1, 'rimgold': 5}), ('heal', '*', 0, {'solid': 1})],
    'mars_cape_lining_right': [('heal', OPEN_ARM, 2, {'solid': 1, 'rimgold': 5}), ('heal', '*', 0, {'solid': 1})],
    'mars_torso': [('heal', '*', 0, {'solid': 1})],
    'mars_upperarm_left': [('heal', '*', 0, {'solid': 1})], 'mars_upperarm_right': [('heal', '*', 0, {'solid': 1})],
    'mars_forearm_left': [('heal', ['mars_cuff_left', 'mars_hand_left'], 0, {'solid': 1})], 'mars_forearm_right': [('heal', ['mars_cuff_right', 'mars_hand_right'], 0, {'solid': 1})],
    'mars_pauldron_cape_left': [('heal', None, 0, {'box': (262, 596, 350, 662), 'gold': 1})],  # the top of the pommel, which she painted into the fold, is taken out of it...
    'mars_sword_pommel': [('graft', 'mars_pauldron_cape_left', (262, 618, 350, 662), 'gold'), ('rim', ['mars_cape_lining_left', 'mars_cape_left'], 5)], 'mars_sword_finial': [('graft', 'mars_pauldron_cape_left', (294, 596, 320, 624), 'gold')],  # ...and given to the sword
    'mars_neck': [('heal', ['mars_head', 'mars_cheek_left', 'mars_cheek_right'], 1, {'rimgold': 8})],  # a stroke of gold at his chin is the helm's own edge, and goes with it
    'oxblood_paper': [('strip_x', 65, 79, 0, 270), ('strip_x', 1009, 1023, 0, 270)]}  # the ghosts of the two chains that sway
GOLD = {'mars': ['mars_pauldron_cape_left']}  # a piece of cloth with gold leaf on it, whose gold is given a piece of its own (<id>_gold) lying on it and going with it: the cloth then takes a colour and a mood, and the gold stays gold
HEAL = {}
if os.environ.get('PLAIN'): MEND = {}; PILE = {}  # PLAIN=1: her pieces as she sent them, unmended and in her own pile, to set beside the mended ones at rest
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
        else:  # the larger mends, which paint again what one piece hides of another: heal.py beside this file (they need numpy and scipy)
            sys.dont_write_bytecode = True; import heal; im = heal.mend(m, l, im, HEAL); px = im.load()
    return im
src = ROOT / 'art/guardians2' / WHO; piv = json.load(open(src / 'pivots.json')); W, H = piv['canvas_px']; cx, cy, r = STAGE[WHO]; HEAL.update({'layers': piv['layers'], 'pile': PILE.get(WHO, {}), 'path': lambda l: path_of(l)})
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
    z = PILE.get(WHO, {}).get(l['id'], l['order_top_to_bottom']); parts = [(l['id'], z, l.get('parent'), im)]
    if l['id'] in GOLD.get(WHO, []): sys.dont_write_bytecode = True; import heal; g = heal.gold_of(im); parts.append((l['id'] + '_gold', z - 0.01, l['id'], g))
    for pid, pz, par, pim in parts:
        bb = pim.getchannel('A').getbbox(); x0, y0, x1, y1 = max(0, bb[0] - 2), max(0, bb[1] - 2), min(W, bb[2] + 2), min(H, bb[3] + 2); w2, h2 = max(1, round((x1 - x0) * SCALE)), max(1, round((y1 - y0) * SCALE))
        small = pim.crop((x0, y0, x1, y1)).convert('RGBa').resize((w2, h2), Image.LANCZOS).convert('RGBA')
        cut.append({'id': pid, 'z': pz, 'parent': par, 'pin': [round(v, 1) for v in pin_of(l)], 'box': [x0, y0, x1 - x0, y1 - y0], 'im': small})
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
    if WHO in PAST:  # the whole square of the round: the paper, turned over at each edge of the canvas, then what lies on it
        gx0, gy0, gx1, gy1 = cx - r, cy - r, cx + r, cy + r; wide = Image.new('RGBA', (gx1 - gx0, gy1 - gy0))
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                t = ground; t = t.transpose(Image.FLIP_LEFT_RIGHT) if i else t; t = t.transpose(Image.FLIP_TOP_BOTTOM) if j else t; wide.paste(t, (i * W - gx0, j * H - gy0))
        for name in BACK.get(WHO, []): wide.alpha_composite(back[name], (-gx0, -gy0))
        ground = wide; crop = (0, 0, gx1 - gx0, gy1 - gy0)
    else:
        for name in BACK.get(WHO, []): ground.alpha_composite(back[name])
        gx0, gy0, gx1, gy1 = max(0, cx - r), max(0, cy - r), min(W, cx + r), min(H, cy + r); crop = (gx0, gy0, gx1, gy1)
    g = ground.crop(crop).convert('RGB'); g = g.resize((round(g.width * SCALE), round(g.height * SCALE)), Image.LANCZOS); g.save(out / 'bg.webp', quality=86, method=6)
    data['bg'] = {'src': 'guardian2/%s/bg.webp' % WHO, 'box': [gx0, gy0, gx1 - gx0, gy1 - gy0]}
js = ROOT / 'src/puppetdata.js'; HEAD = "/* Today's Sign: where the pieces of each layered guardian are. Written by lab8/puppet/pack_layers.py from art/guardians2: not to be changed by hand. */\nwindow.TSPuppetData = "
allp = {}
if js.exists():
    t = js.read_text(); allp = json.loads(t[t.index('window.TSPuppetData = ') + len('window.TSPuppetData = '):].rstrip().rstrip(';'))
allp[WHO] = data; js.write_text(HEAD + json.dumps(allp, separators=(',', ':')) + ';\n')
print(WHO, len(cut), 'pieces; atlas', sheet.size, (out / 'atlas.webp').stat().st_size // 1024, 'KB; bg', ((out / 'bg.webp').stat().st_size // 1024 if ground is not None else 0), 'KB; data', js.stat().st_size, 'bytes')
