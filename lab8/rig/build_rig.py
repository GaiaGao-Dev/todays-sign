import numpy as np, cv2, json
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
im = np.array(Image.open('venus-fig.png')); H, W = im.shape[:2]; FIG = np.load('FIG.npy'); c = np.load('cls.npz'); hair, skin, pink, white, green = [c[k] for k in ('hair', 'skin', 'pink', 'white', 'green')]
hc = json.load(open('halo.json')); cx, cy, R = hc['cx'], hc['cy'], hc['r']; yy, xx = np.mgrid[0:H, 0:W]; dist = np.hypot(xx - cx, yy - cy)
def disk(r): y, x = np.ogrid[-r:r + 1, -r:r + 1]; return (x * x + y * y) <= r * r
def poly(pts): m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon(pts, fill=255); return np.array(m) > 0
el = Image.new('L', (W, H), 0); ImageDraw.Draw(el).ellipse([265 - 88, 588 - 124, 265 + 88, 588 + 124], fill=255); el = el.rotate(8, center=(265, 588)); mirror = (np.array(el) > 0) | poly([(262, 690), (318, 678), (352, 770), (300, 790)]); mirror &= FIG
armL = (ndi.binary_closing(skin & poly([(240, 690), (430, 690), (445, 900), (432, 1215), (290, 1215), (268, 900)]), structure=disk(4)) | mirror) & FIG
armR = ndi.binary_closing(skin & poly([(600, 720), (790, 720), (872, 1000), (882, 1215), (760, 1215), (700, 900), (600, 872)]), structure=disk(4)) & FIG
headcut = np.where((xx > 470) & (xx < 650), 624, 652); head = FIG & (dist < 0.80 * R) & (yy < headcut) & ~ndi.binary_dilation(mirror, structure=disk(4))
hm = ndi.binary_closing(hair, structure=disk(5)); holes = ndi.binary_fill_holes(hm) & ~hm; hl, hn = ndi.label(holes); hs = ndi.sum(holes, hl, range(1, hn + 1)); small = np.zeros(hn + 1, bool); small[1:] = hs < 5200; hm = (hm | small[hl]) & FIG & ~head & ~armL & ~armR # her hair, and what is set in it (a rose, a pearl): not what it merely goes round
hairL = hm & (xx < 500) & (yy > 596) & (yy < 1210); hairR = hm & (xx > 520) & (yy > 596) & (yy < 1230)
def big(m, keep=1):
    l, k = ndi.label(m); sz = ndi.sum(m, l, range(1, k + 1)); order = np.argsort(sz)[::-1][:keep]; out = np.zeros_like(m)
    for o2 in order:
        if sz[o2] > 9000: out |= l == o2 + 1
    return out
hairL = big(hairL, 2); hairR = big(hairR, 2)
swL = FIG & (xx < 470) & (yy > 1160) & ~armL; swR = FIG & (xx > 705) & (yy > 1160) & ~armR
def blur(m, s): return cv2.GaussianBlur(m.astype(np.float32), (0, 0), s)
grow = lambda m, r: ndi.binary_dilation(m, structure=disk(r))  # a hand and what it holds stay stiff to their very edge: the give is in what lies round them
pend = Image.new('L', (W, H), 0); ImageDraw.Draw(pend).ellipse([595 - 30, 832 - 46, 595 + 30, 832 + 46], fill=255); pend = blur(np.array(pend) > 0, 7)  # the jewel at her throat is hard: it does not give when the hand beside it moves
Wh, WaL, WaR, WhL, WhR, WsL, WsR = blur(head, 13), blur(grow(armL, 15), 13), blur(grow(armR, 6), 7) * (1 - np.clip(pend * 1.4, 0, 1)), blur(hairL, 11), blur(hairR, 11), blur(swL, 22), blur(swR, 22)
u = np.clip((yy - 620) / 185.0, 0, 3)  # how far down the hanging hair: 0 where it leaves her head, 3 at its tips
def chain(k): return np.clip(1 - np.abs(u - k), 0, 1) if k < 3 else np.clip(u - 2, 0, 1)
names = ['body', 'head', 'armL', 'armR', 'hL0', 'hL1', 'hL2', 'hL3', 'hR0', 'hR1', 'hR2', 'hR3', 'swL', 'swR']
rests = np.clip(1 - (yy - 940) / 250.0, 0.22, 1)  # low down her hair lies on her sleeves, and there it mostly stays with them: it is beside her shoulders, over the halo, that it is free
maps = [None, Wh, WaL, WaR] + [WhL * chain(k) * rests for k in range(4)] + [WhR * chain(k) * rests for k in range(4)] + [WsL * np.clip((yy - 1160) / 260.0, 0, 1), WsR * np.clip((yy - 1160) / 260.0, 0, 1)]
tot = sum(maps[1:]); scale = np.where(tot > 1, 1 / np.maximum(tot, 1e-6), 1.0); maps = [None] + [m * scale for m in maps[1:]]; maps[0] = np.clip(1 - sum(maps[1:]), 0, 1)
face = np.exp(-(((xx - 505) / 96.0) ** 2 + ((yy - 470) / 110.0) ** 2)) * Wh; chest = np.exp(-(((xx - 555) / 200.0) ** 2 + ((yy - 930) / 175.0) ** 2))
# the mesh: a grid over her, squares kept wherever she is
step = 24; gx = np.arange(0, W + step, step); gy = np.arange(0, H + step, step); nx, ny = len(gx), len(gy); occ = ndi.binary_dilation(FIG, structure=disk(6)); verts, idx, used, tris = [], {}, [], []
def vid(i, j):
    if (i, j) not in idx: idx[(i, j)] = len(verts); verts.append((int(min(gx[i], W)), int(min(gy[j], H))))
    return idx[(i, j)]
for j in range(ny - 1):
    for i in range(nx - 1):
        x0, x1, y0, y1 = gx[i], min(gx[i + 1], W), gy[j], min(gy[j + 1], H)
        if x1 <= x0 or y1 <= y0 or not occ[y0:y1, x0:x1].any(): continue
        a, b, c2, d = vid(i, j), vid(i + 1, j), vid(i + 1, j + 1), vid(i, j + 1); tris += [a, b, c2, a, c2, d]
def samp(m, x, y): return float(m[min(H - 1, y), min(W - 1, x)])
wts, fw, cw = [], [], []
for (x, y) in verts:
    row = [(k, round(samp(maps[k], x, y), 3)) for k in range(len(names))]; row = [(k, w) for k, w in row if w > 0.004]; s = sum(w for _, w in row) or 1; wts.append([[k, round(w / s, 3)] for k, w in row]); fw.append(round(samp(face, x, y), 3)); cw.append(round(samp(chest, x, y), 3))
# pearls and stones that can glint: small bright blobs on her
wl, n = ndi.label(ndi.binary_opening(white & FIG, structure=disk(2))); gl = []
for i, sl in enumerate(ndi.find_objects(wl)):
    ar = int((wl[sl] == i + 1).sum())
    if 40 < ar < 420: gl.append([int((sl[1].start + sl[1].stop) / 2), int((sl[0].start + sl[0].stop) / 2)])
rng = np.random.default_rng(7); rng.shuffle(gl); gl = gl[:70]
rig = {'W': W, 'H': H, 'names': names, 'verts': verts, 'tris': tris, 'w': wts, 'face': fw, 'chest': cw, 'halo': [cx, cy, R], 'glints': gl,
       'piv': {'neck': [548, 642], 'elbowL': [365, 1192], 'elbowR': [802, 1192], 'hL': [[330, 630], [240, 800], [186, 980]], 'hR': [[716, 640], [816, 810], [880, 990]], 'swL': [300, 1100], 'swR': [842, 1100], 'chest': [555, 930], 'face': [505, 470], 'mirror': [265, 588]}}
json.dump(rig, open('venus-rig.json', 'w'), separators=(',', ':')); print('verts', len(verts), 'tris', len(tris) // 3, 'glints', len(gl), 'json bytes', len(json.dumps(rig, separators=(',', ':'))))
Image.open('venus-fig.png').save('venus-fig.webp', 'WEBP', quality=92, method=6); hb = (int(cx - R - 6), int(cy - R - 6), int(cx + R + 6), int(cy + R + 6)); Image.open('venus-halo.png').crop(hb).save('venus-halo.webp', 'WEBP', quality=90, method=6); json.dump(hb, open('halo-box.json', 'w'))
import os; print(os.path.getsize('venus-fig.webp'), os.path.getsize('venus-halo.webp'), hb)
# a look at the parts
vis = np.zeros((H, W, 3), np.uint8); vis[FIG] = (90, 90, 90)
for m, col in [(head, (255, 200, 90)), (armL, (90, 200, 255)), (armR, (90, 255, 200)), (hairL, (255, 90, 90)), (hairR, (255, 90, 200)), (swL, (140, 255, 90)), (swR, (200, 255, 90))]: vis[m] = col
Image.fromarray(vis).resize((W // 3, H // 3), Image.NEAREST).save('parts.png')
