import numpy as np, cv2, json
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
src = Image.open('/home/claude/guardian-ai/venus-figma-1-cut.png').convert('RGBA'); im = np.array(src); H, W = im.shape[:2]
c = np.load('cls.npz'); A, hair, skin, pink, white, green, gold, dark = [c[k] for k in ('A', 'hair', 'skin', 'pink', 'white', 'green', 'gold', 'dark')]
hc = json.load(open('halo.json')); cx, cy, R = hc['cx'], hc['cy'], hc['r']; yy, xx = np.mgrid[0:H, 0:W]; dist = np.hypot(xx - cx, yy - cy); inside = dist < R + 2
def disk(r): y, x = np.ogrid[-r:r + 1, -r:r + 1]; return (x * x + y * y) <= r * r
# --- the figure where she stands in front of her halo: hair and skin and whatever they enclose, the mirror, and the ornaments in her hair
ringUp = (dist > np.where(yy < cy + 0.3 * R, 0.735, 0.795) * R) & (dist < R + 8) & (yy < cy + 0.42 * R); hair = hair & ~ringUp; skin = skin & ~ringUp # the roses of the ring are the colour of her hair, its shells the colour of her skin: up there nothing is hers
core = ndi.binary_closing(hair | skin, structure=disk(5)); lab, n = ndi.label(core); sizes = ndi.sum(core, lab, range(1, n + 1)); core = lab == (1 + int(np.argmax(sizes))); core = ndi.binary_fill_holes(core)
thin = core & ~ndi.binary_opening(core, structure=disk(7)) & (dist < R + 8) & (yy < cy + 0.3 * R) & (dist > 0.62 * R); core = core & ~thin; lab, n = ndi.label(core); sizes = ndi.sum(core, lab, range(1, n + 1)); core = lab == (1 + int(np.argmax(sizes))) # slivers of the gold rim that clung to her hair
mir = Image.new('L', (W, H), 0); d = ImageDraw.Draw(mir)
el = Image.new('L', (W, H), 0); ImageDraw.Draw(el).ellipse([265 - 88, 588 - 124, 265 + 88, 588 + 124], fill=255); el = el.rotate(8, center=(265, 588)); mir.paste(255, mask=el); d.polygon([(262, 690), (318, 678), (352, 770), (300, 790)], fill=255)
mirror = (np.array(mir) > 0) & A
orn = (pink | white | green) & (dist < 0.74 * R) & ~core & ~mirror; orn = ndi.binary_opening(orn, structure=disk(2)); lab, n = ndi.label(orn); near = ndi.binary_dilation(core, structure=disk(7)); keep = np.zeros(n + 1, bool)
for i, sl in enumerate(ndi.find_objects(lab)):
    m = lab[sl] == i + 1; ar = int(m.sum())
    if ar > 60 and (m & near[sl]).sum() > 0.04 * ar + 4: keep[i + 1] = True
orn = keep[lab]
figin = core | mirror | ndi.binary_dilation(orn, structure=disk(3)); figin = ndi.binary_fill_holes(ndi.binary_closing(figin, structure=disk(3)))
FIG = np.where(inside, figin & A, A)
# the ring of the halo is never part of her, whatever the colours say; below the ring's foot, all is figure
ring = (dist > 0.80 * R) & inside
FIG = np.where(ring, (ndi.binary_opening(hair, structure=disk(2)) | mirror | (core & (yy > cy + 0.42 * R))) & A, FIG); FIG = ndi.binary_fill_holes(ndi.binary_closing(FIG, structure=disk(3))) & A
lab, n = ndi.label(FIG); sizes = ndi.sum(FIG, lab, range(1, n + 1)); FIG = lab == (1 + int(np.argmax(sizes)))
np.save('FIG.npy', FIG); print('figure px', int(FIG.sum()), 'in halo', int((FIG & inside).sum()))
# --- the halo by itself: what shows of it, and a band painted in under her edge so that nothing gapes when she moves
halo_vis = inside & A & ~FIG; band = ndi.binary_dilation(halo_vis, structure=disk(30), iterations=2) & inside & FIG
bgr = cv2.cvtColor(im[:, :, :3], cv2.COLOR_RGB2BGR); bgr[~A] = 0; small = cv2.resize(bgr, (W // 2, H // 2), interpolation=cv2.INTER_AREA); msk = cv2.resize(((FIG | ~A) & (dist < R + 6)).astype(np.uint8) * 255, (W // 2, H // 2), interpolation=cv2.INTER_NEAREST); msk = cv2.dilate(msk, np.ones((5, 5), np.uint8)); fs = cv2.inpaint(small, msk, 6, cv2.INPAINT_TELEA); filled = cv2.resize(fs, (W, H), interpolation=cv2.INTER_CUBIC); keepo = (~FIG & A)[:, :, None]; filled = np.where(keepo, bgr, filled); filled = cv2.cvtColor(filled, cv2.COLOR_BGR2RGB)
ha = ((halo_vis | band) * 255).astype(np.uint8); ha = cv2.GaussianBlur(ha, (0, 0), 1.2); halo = np.dstack([filled, ha]); Image.fromarray(halo, 'RGBA').save('venus-halo.png')
fa = cv2.GaussianBlur((FIG * 255).astype(np.uint8), (0, 0), 1.1); fa = np.minimum(fa, im[:, :, 3]); fig = np.dstack([im[:, :, :3], fa]); Image.fromarray(fig, 'RGBA').save('venus-fig.png')
# a look: the halo alone, the figure alone, side by side on a grey ground
def on(a, col=(70, 74, 96)): bg = Image.new('RGBA', (W, H), col + (255,)); bg.alpha_composite(Image.fromarray(a, 'RGBA')); return bg.convert('RGB')
look = Image.new('RGB', (W * 2 + 8, H), (0, 0, 0)); look.paste(on(halo), (0, 0)); look.paste(on(fig), (W + 8, 0)); look.resize((W + 4, H // 2), Image.LANCZOS).crop((0, 0, W + 4, 470)).save('cut-look.png'); print('ok')
