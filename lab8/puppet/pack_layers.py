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
STAGE = {'venus': (543, 612, 566), 'sun': (543, 612, 566), 'mercury': (528, 460, 592)}  # the round of the stage in her picture: its middle and how far it reaches
# What lies behind the figure and does not move (a ring, rays, gold leaf in the corners, hanging threads) is laid onto the ground, from the back to the front, and is not a piece.
BACK = {'sun': ['solar_rim', 'solar_rays', 'star_threads', 'foil_right', 'foil_lower_left', 'foil_upper_left'],
        'mercury': ['pillar_left', 'pillar_right', 'foil_top_left', 'foil_bottom_right', 'chain_left_1', 'chain_left_2', 'chain_left_3', 'chain_right_1', 'chain_right_2', 'chain_right_3', 'star_left', 'star_right']}
# Mercury is two, and her canvas for them (1055 by 1491) is narrower than the round that holds them both with the letter and the pen: where the stage reaches past the
# canvas (left, right and above) the paper is continued as a mirror would continue it, so the chains at the top run on upward. Only for those named here.
WIDE = {'mercury'}
# Their long coats hang far below the round of the stage: the pieces are cut off a little below its foot (how far below, in her pixels), which makes the sheet a third smaller.
FOOT = {'mercury': 44}
# Her pack for Mercury keeps, for each of the two, a layer of scraps ("seam fill"): the rims of hair, faces, fingers and the letter, a wrist, the nape, left over when the pieces
# were parted. Hung from the body, they stay behind as ghosts when a head or a hand turns far. So each scrap that is seen goes to the piece it lies against and moves with it; what
# of that layer is hidden at rest is let go. At rest the picture is the same. (layer: the prefix of the names of that figure's pieces.) Needs numpy and scipy; her files are not changed.
# A scrap inside a box named here goes to the piece named with it, whatever lies nearest (the nape stays with the collar when the head turns).
SCRAPS = {'mercury': {'left_seam_fill': ('left_', {'left_mantle': [(330, 372, 430, 452)]}), 'right_seam_fill': ('right_', {})}}
SHEET = 1400; GAP = 2
# What the pack left rough where one piece lies under another, and so is seen only when the piece above it moves far, is mended here (her files are not
# changed). 'trim_x' cuts a piece off outside two lines; 'mirror_up' continues what is below a line upward over a rough patch, as a mirror would;
# 'calm' gives pixels much redder-brighter than the piece is the piece's own colour from the other side of its pin.
# 'under' lays the paint of another piece, inside a box, under this piece's own: what the other hid at rest stays covered when it turns away (a neck in its collar).
# 'cut' takes away what is inside a shape (junk painted in under another piece). 'grow': inside a box, what of this piece lies hidden at rest under the pieces named takes the colour of
# the nearest of its own paint that is seen at rest (navy: for a dark blue coat, only what is not coat-coloured there, from the nearest that is), so that when a hand is lifted its ghost is not left on the coat; 'whole' in it: a shape inside which the
# piece is made whole there (a sleeve that passes behind a hand). 'whole' (alone): the small holes in a piece are filled with what shows through them at rest. 'take': light paint of the
# pieces named that is seen at rest between this piece's own fingers (and those of the pieces named next) is laid into this piece: the sides of fingers that were left on the coat.
# 'carry': what lies hidden at rest under the pieces named is painted as what is SEEN round them goes on: the coat's colour where the coat is nearest, nothing where the paper is (a shape may say
# where the paper is for certain), softened and given the grain of the paper round it; 'peel': the coat's dark blue left round a hand when it was cut out is taken off its rim.
# The last six need numpy and scipy, and look at the other pieces as they stand when their own mending is done (from the top of the pile down).
MEND = {'venus': {'neckline': [('trim_x', 386, 684)], 'corset': [('mirror_up', 334, 384, 722), ('mirror_up', 688, 742, 730)], 'shoulders': [('calm', 56)]},
        'mercury': {'left_mantle': [('under', 'left_head', (336, 366, 424, 464))],
                    'left_near_fingers': [('whole', 3), ('peel', 6, 0.3)], 'left_near_hand': [('take', ['left_far_upper_arm', 'left_front_placket', 'left_torso'], ['left_near_fingers'], 9, 0.33), ('whole', 4), ('peel', 6, 0.3)],
                    'left_torso': [('carry', ['left_near_hand', 'left_near_fingers', 'left_near_cuff'], (150, 575, 440, 760), 0.3, [(140, 560), (214, 560), (214, 600), (219, 690), (219, 760), (140, 760)]), ('grow', ['left_near_forearm'], (150, 575, 440, 840), {'navy': 0.3})],
                    'left_front_placket': [('carry', ['left_near_hand', 'left_near_fingers', 'left_near_cuff'], (150, 575, 400, 760), 0.3, [(140, 560), (214, 560), (214, 600), (219, 690), (219, 760), (140, 760)])],
                    'left_near_forearm': [('grow', ['left_near_cuff', 'left_near_hand'], (280, 640, 420, 760), {'navy': 0.32})],
                    'left_far_forearm': [('grow', ['left_far_cuff', 'left_far_hand'], (60, 600, 160, 700), {'navy': 0.32})],
                    'left_far_collar': [('grow', ['left_scroll', 'left_far_fingers', 'left_far_hand', 'left_far_upper_arm'], (180, 380, 330, 545))],
                    'left_far_upper_arm': [('cut', [(140, 462), (198, 462), (214, 570), (140, 570)]), ('carry', ['left_near_hand', 'left_near_fingers'], (140, 560, 260, 720), 0),
                                           ('grow', ['left_far_forearm', 'left_far_cuff'], (100, 620, 200, 700), {'navy': 0.32})]}}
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
        elif m[0] == 'cut':
            from PIL import ImageDraw; k = Image.new('L', im.size, 0); ImageDraw.Draw(k).polygon(m[1], fill=255); im.paste((0, 0, 0, 0), (0, 0), k); px = im.load()
        elif m[0] in ('grow', 'whole', 'take'):
            import numpy as np; from scipy import ndimage as ndi; from PIL import ImageDraw
            A = np.array(im).astype(np.float32) / 255; ids = [k['id'] for k in layers]; me = ids.index(l['id'])
            def solid(i, r=3): return ndi.binary_fill_holes(ndi.binary_closing(np.asarray(layer_im(i).getchannel('A')) > 127, iterations=r))  # a piece hides what is under its small holes too
            def light(B): return (B[..., :3].max(2) + B[..., :3].min(2)) / 2
            if m[0] == 'grow':
                opt = m[3] if len(m) > 3 else {}; x0, y0, x1, y1 = m[2]; box = np.zeros((H, W), bool); box[y0:y1, x0:x1] = True; hid = np.zeros((H, W), bool); over = np.zeros((H, W), bool); whole = np.zeros((H, W), bool)
                for i in ids[:me]:
                    al = solid(i); over |= al
                    if i in m[1]: hid |= al
                hid = ndi.binary_dilation(hid, iterations=3) & box
                if 'whole' in opt: k = Image.new('L', im.size, 0); ImageDraw.Draw(k).polygon(opt['whole'], fill=255); whole = (np.asarray(k) > 0) & hid
                if 'navy' in opt:  # a dark blue coat: only what is not coat-coloured under there is painted again, from the nearest coat-coloured paint of the piece, seen or not
                    li = light(A); navy = (li < opt['navy']) & (li > 0.07) & (A[..., 2] > A[..., 0] + 0.025); seen = (A[..., 3] > 0.9) & ndi.binary_erosion(navy, iterations=2); tgt = hid & (((A[..., 3] > 0.03) & ~ndi.binary_opening(navy, iterations=2)) | whole)
                else: seen = (A[..., 3] > 0.9) & ~ndi.binary_dilation(over, iterations=2); tgt = hid & ((A[..., 3] > 0.03) | whole)
                if seen.any() and tgt.any(): iy, ix = ndi.distance_transform_edt(~seen, return_distances=False, return_indices=True); A[..., :3][tgt] = A[..., :3][iy[tgt], ix[tgt]]; A[..., 3][whole] = 1
                if 'navy' in opt and tgt.any():  # the patch is softened, so that it does not show as facets
                    op = (A[..., 3] > 0.5).astype(np.float32); den = np.maximum(ndi.gaussian_filter(op, 3.5), 1e-3)
                    for c in range(3): A[..., c][tgt] = (ndi.gaussian_filter(A[..., c] * op, 3.5) / den)[tgt]
                print('  grew', l['id'], int(tgt.sum()), 'px under', ', '.join(m[1]))
            elif m[0] == 'whole':
                below = np.zeros((H, W, 3), np.float32)
                for i in reversed(ids[me + 1:]): B = np.asarray(layer_im(i)).astype(np.float32) / 255; below = below * (1 - B[..., 3:]) + B[..., :3] * B[..., 3:]
                t = ndi.binary_fill_holes(ndi.binary_closing(A[..., 3] > 0.5, iterations=m[1])) & (A[..., 3] < 0.999); a1 = A[..., 3][t][:, None]
                A[..., :3][t] = A[..., :3][t] * a1 + below[t] * (1 - a1); A[..., 3][t] = 1; print('  made whole', l['id'], int(t.sum()), 'px')
            else:
                near = A[..., 3] > 0.5; n = 0
                for i in m[2]: near |= np.asarray(layer_im(i).getchannel('A')) > 127
                near = ndi.binary_dilation(ndi.binary_closing(near, iterations=m[3]), iterations=2); cover = np.zeros((H, W), np.float32); k0 = 0
                for i in m[1]:
                    for j in ids[k0:ids.index(i)]: cover += (1 - cover) * (np.asarray(layer_im(j).getchannel('A')).astype(np.float32) / 255)
                    k0 = ids.index(i); B = np.asarray(layer_im(i)).astype(np.float32) / 255; t = near & (B[..., 3] > 0.5) & (cover < 0.5) & (light(B) > m[4]) & (A[..., 3] < 0.999)
                    a1 = A[..., 3][t][:, None]; A[..., :3][t] = A[..., :3][t] * a1 + B[..., :3][t] * (1 - a1); A[..., 3][t] = 1; n += int(t.sum())
                print('  took', n, 'px into', l['id'], 'from', ', '.join(m[1]))
            im = Image.fromarray((A * 255 + 0.5).astype(np.uint8)); px = im.load()
        elif m[0] in ('peel', 'carry'):
            import numpy as np; from scipy import ndimage as ndi
            A = np.array(im).astype(np.float32) / 255; ids = [k['id'] for k in layers]
            def light(B): return (B[..., :3].max(2) + B[..., :3].min(2)) / 2
            if m[0] == 'peel':  # ('peel', how deep, how dark): the coat's dark blue left round a hand when it was cut out is taken off its rim, so that it is not carried over a letter
                li = light(A); navy = (li < m[2]) & ((A[..., 2] > A[..., 0] + 0.02) | (li < 0.1)); n = 0
                for _ in range(m[1]):
                    op = A[..., 3] > 0.03; rim = op & ~ndi.binary_erosion(op) & navy
                    if not rim.any(): break
                    A[..., 3][rim] = 0; n += int(rim.sum())
                lab, k = ndi.label(A[..., 3] > 0.03); size = ndi.sum(np.ones((H, W)), lab, range(1, k + 1)); crumbs = np.isin(lab, [j + 1 for j in range(k) if size[j] < 60]); A[..., 3][crumbs] = 0  # and the crumbs it leaves
                print('  peeled', l['id'], n, 'px of the coat from its rim,', int(crumbs.sum()), 'px of crumbs')
            else:  # ('carry', [pieces], box, how dark the coat is): what lies hidden at rest under the pieces named is painted as what is SEEN round them goes on: the coat where the coat is nearest, nothing where the paper is
                x0, y0, x1, y1 = m[2]; side = l['id'].split('_')[0] + '_'; foot = np.zeros((H, W), bool); box = np.zeros((H, W), bool); box[y0:y1, x0:x1] = True
                for i in m[1]: foot |= ndi.binary_fill_holes(ndi.binary_closing(np.asarray((PRE[i] if i in PRE else Image.open(path_of(next(k for k in layers if k['id'] == i))).convert('RGBA')).getchannel('A')) > 127, iterations=3))  # as she cut them, with the coat left round them
                hid = ndi.binary_dilation(foot, iterations=7) & box; trust = ~ndi.binary_dilation(foot, iterations=9)  # a little more than they cover: the shadow painted round a hand goes with it
                C = np.zeros((H, W, 3), np.float32); Ca = np.zeros((H, W), np.float32)  # this figure at rest without the pieces named
                for i in reversed(ids):
                    if not i.startswith(side) or i in m[1] or i in BACK.get(WHO, []): continue
                    B = A if i == l['id'] else np.asarray(layer_im(i)).astype(np.float32) / 255; C = C * (1 - B[..., 3:]) + B[..., :3] * B[..., 3:]; Ca = Ca + (1 - Ca) * B[..., 3]
                li = light(C); coat = trust & (Ca > 0.5) & (li < m[3]) & ((C[..., 2] > C[..., 0] + 0.02) | ((li < 0.09) & (C[..., 0] < C[..., 2] + 0.01))); paper = trust & (Ca < 0.5)
                dc, (jy, jx) = ndi.distance_transform_edt(~coat, return_indices=True); dp = ndi.distance_transform_edt(~paper)
                tgt = hid & (A[..., 3] > 0.03); gone = tgt & ((dp < dc) if coat.any() else True)  # (how dark: 0, and nothing of it is kept there)
                if len(m) > 4: from PIL import ImageDraw; k = Image.new('L', im.size, 0); ImageDraw.Draw(k).polygon(m[4], fill=255); gone |= tgt & (np.asarray(k) > 0)  # a shape may say where the paper is for certain (beyond the coat's edge)
                keep = tgt & ~gone
                if keep.any(): thin = keep & ~ndi.binary_opening((A[..., 3] > 0.5) & ~gone, iterations=4); gone |= thin; keep &= ~thin  # nor the ragged ends it was cut with under there
                A[..., :3][keep] = C[jy[keep], jx[keep]]; A[..., 3][gone] = 0
                op = keep.astype(np.float32); den = np.maximum(ndi.gaussian_filter(op, 4), 1e-3)
                for c in range(3): A[..., c][keep] = (ndi.gaussian_filter(A[..., c] * op, 4) / den)[keep]  # softened, so that it does not show as facets
                near = ndi.binary_erosion(coat, iterations=3) & ndi.binary_dilation(hid, iterations=40)  # well inside the coat, away from its seams
                if near.any() and keep.any():  # and given the grain of the paper round it: lighter and darker by as much as the coat there is, never a colour of its own
                    hp = (li - ndi.gaussian_filter(li, 1.5)) / np.maximum(li, 0.02); g = ndi.gaussian_filter(np.random.RandomState(7).randn(H, W).astype(np.float32), 0.8); g *= min(0.09, float(hp[near].std())) / float(g.std())
                    for c in range(3): A[..., c][keep] = np.clip(A[..., c][keep] * (1 + g[keep]), 0, 1)
                edge = ndi.binary_dilation(gone, iterations=2) & hid; A[..., 3][edge] = np.minimum(A[..., 3], ndi.gaussian_filter(A[..., 3], 1.1))[edge]
                print('  carried on under', ', '.join(m[1]), 'in', l['id'] + ':', int(keep.sum()), 'px painted as the coat round them,', int(gone.sum()), 'px taken away where the paper is')
            im = Image.fromarray((A * 255 + 0.5).astype(np.uint8)); px = im.load()
        elif m[0] == 'under':
            o = next(k for k in layers if k['id'] == m[1]); x0, y0, x1, y1 = m[2]; both = Image.new('RGBA', im.size, (0, 0, 0, 0))
            both.paste((PRE[m[1]] if m[1] in PRE else Image.open(path_of(o)).convert('RGBA')).crop((x0, y0, x1, y1)), (x0, y0)); both.alpha_composite(im); im = both; px = im.load()
    return im
src = ROOT / 'art/guardians2' / WHO; piv = json.load(open(src / 'pivots.json')); W, H = piv['canvas_px']; cx, cy, r = STAGE[WHO]
out = ROOT / 'docs/guardian2' / WHO; out.mkdir(parents=True, exist_ok=True)
def pin_of(l): return l.get('anchor_px') or l['pivot_px']  # her two packs name the pin differently
def path_of(l):
    p = src / l['file']
    return p if p.exists() else src / 'layers' / pathlib.Path(l['file']).name
layers = sorted(piv['layers'], key=lambda l: l['order_top_to_bottom']); last = layers[-1]['order_top_to_bottom']; cut = []; ground = None; back = {}
def scraps():  # see SCRAPS: each scrap that is seen at rest is laid into the nearest piece of its own figure, under that piece's paint; the rest of the scrap layer is let go
    import numpy as np; from scipy import ndimage as ndi
    A = {l['id']: np.asarray(Image.open(path_of(l)).convert('RGBA')).astype(np.float32) / 255 for l in layers}; ids = [l['id'] for l in layers]; touched = set()
    for seam, (side, fixed) in SCRAPS[WHO].items():
        s = A[seam]; cover = np.zeros((H, W), np.float32)
        for i in ids[:ids.index(seam)]: cover += (1 - cover) * A[i][..., 3]
        seen = (s[..., 3] > 0.03) & (cover < 0.5); near = np.full((H, W), 1e9, np.float32); owner = np.full((H, W), -1, np.int32)
        cand = [i for i in ids if i.startswith(side) and i != seam and i not in BACK.get(WHO, [])]
        for k, i in enumerate(cand):
            d = ndi.distance_transform_edt(A[i][..., 3] <= 0.5); m = seen & (d < near); near[m] = d[m]; owner[m] = k
        for i, boxes in fixed.items():
            for (x0, y0, x1, y1) in boxes: owner[y0:y1, x0:x1] = cand.index(i)
        for k, i in enumerate(cand):
            m = seen & (owner == k)
            if not m.any(): continue
            t = A[i]; ta = t[..., 3][m]; sa = s[..., 3][m] * (1 - ta); oa = ta + sa
            for c in range(3): t[..., c][m] = (t[..., c][m] * ta + s[..., c][m] * sa) / np.maximum(oa, 1e-6)
            t[..., 3][m] = oa; touched.add(i); print('  scraps of', seam, 'to', i, int(m.sum()), 'px, the farthest', round(float(near[m].max()), 1), 'away')
        print('  of', seam, int((s[..., 3] > 0.03).sum()), 'px:', int(seen.sum()), 'seen and handed on, the rest hidden and let go'); s[..., 3] = 0; touched.add(seam)
    return {i: Image.fromarray((A[i] * 255 + 0.5).astype(np.uint8)) for i in touched}
PRE = scraps() if WHO in SCRAPS else {}
LAY = {}
def layer_im(i):  # a layer as it stands after the scraps were handed on (for the mends that look at other pieces)
    if i not in LAY: LAY[i] = PRE[i] if i in PRE else Image.open(path_of(next(k for k in layers if k['id'] == i))).convert('RGBA')
    return LAY[i]
for l in layers:
    im = mend(l, PRE[l['id']] if l['id'] in PRE else Image.open(path_of(l)).convert('RGBA')); assert im.size == (W, H), (l['file'], im.size); bb = im.getchannel('A').getbbox()
    if WHO in SCRAPS: LAY[l['id']] = im  # the pieces below it in the pile are mended against this one as it now is
    if WHO in FOOT and l['order_top_to_bottom'] != last and l['id'] not in BACK.get(WHO, []): im.paste((0, 0, 0, 0), (0, cy + r + FOOT[WHO], W, H)); bb = im.getchannel('A').getbbox()  # what hangs below the foot of the stage is never shown
    if bb is None: continue  # nothing is left on it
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
    gx0, gy0, gx1, gy1 = max(0, cx - r), max(0, cy - r), min(W, cx + r), min(H, cy + r); ox = oy = 0
    if WHO in WIDE:
        import numpy; gx0, gy0, gx1 = cx - r, cy - r, cx + r; ox, oy = max(0, -gx0), max(0, -gy0)
        ground = Image.fromarray(numpy.pad(numpy.asarray(ground), ((oy, 0), (ox, max(0, gx1 - W)), (0, 0)), mode='symmetric'))
    g = ground.crop((gx0 + ox, gy0 + oy, gx1 + ox, gy1 + oy)).convert('RGB'); g = g.resize((round(g.width * SCALE), round(g.height * SCALE)), Image.LANCZOS); g.save(out / 'bg.webp', quality=86, method=6)
    data['bg'] = {'src': 'guardian2/%s/bg.webp' % WHO, 'box': [gx0, gy0, gx1 - gx0, gy1 - gy0]}
js = ROOT / 'src/puppetdata.js'; HEAD = "/* Today's Sign: where the pieces of each layered guardian are. Written by lab8/puppet/pack_layers.py from art/guardians2: not to be changed by hand. */\nwindow.TSPuppetData = "
allp = {}
if js.exists():
    t = js.read_text(); allp = json.loads(t[t.index('window.TSPuppetData = ') + len('window.TSPuppetData = '):].rstrip().rstrip(';'))
allp[WHO] = data; js.write_text(HEAD + json.dumps(allp, separators=(',', ':')) + ';\n')
print(WHO, len(cut), 'pieces; atlas', sheet.size, (out / 'atlas.webp').stat().st_size // 1024, 'KB; bg', ((out / 'bg.webp').stat().st_size // 1024 if ground is not None else 0), 'KB; data', js.stat().st_size, 'bytes')
