# The halo by itself, whole: what the painting shows of it, and the rest of it (behind her head, her hair, her mirror, her shoulders) filled in from the
# halo's own repeats: its ring is eight roses and eight shells, so what is hidden at one place is in sight an eighth of a turn round. Painted-in blur only
# where no turn brings anything (the very middle, which she never leaves).
import numpy as np, cv2, json
from PIL import Image
from scipy import ndimage as ndi
src = Image.open('/home/claude/guardian-ai/venus-figma-1-cut.png').convert('RGBA'); im = np.array(src); H, W = im.shape[:2]; A = im[:, :, 3] > 128; FIG = np.load('FIG.npy')
hc = json.load(open('halo.json')); cx, cy, R = hc['cx'], hc['cy'], hc['r']; yy, xx = np.mgrid[0:H, 0:W]; dist = np.hypot(xx - cx, yy - cy); disc = dist < R + 6
def disk(r): y, x = np.ogrid[-r:r + 1, -r:r + 1]; return (x * x + y * y) <= r * r
vis = disc & A & ~FIG; vis_e = ndi.binary_erosion(vis, structure=disk(4)); rgb = im[:, :, :3].astype(np.float32); al = (im[:, :, 3].astype(np.float32)) * (~FIG)
def turned(a, ang, nearest=False): M = cv2.getRotationMatrix2D((cx, cy), ang, 1.0); return cv2.warpAffine(a, M, (W, H), flags=cv2.INTER_NEAREST if nearest else cv2.INTER_CUBIC, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
# how far is one repeat? try the turns near a seventh, and the centre a little either way, and keep what makes the ring lie best on itself
ringband = vis_e & (dist > 0.78 * R) & (dist < 0.99 * R); best = None
for ang in np.arange(41.0, 48.01, 0.25):
    r2 = turned(rgb, ang); v2 = turned(ringband.astype(np.uint8) * 255, ang, True) > 200; both = ringband & v2
    if both.sum() < 20000: continue
    err = float(np.abs(rgb[both] - r2[both]).mean())
    if best is None or err < best[0]: best = (err, ang, int(both.sum()))
print('best turn', best); STEP = best[1]
out = rgb.copy(); oa = al.copy(); have = vis_e.copy(); src_ok = vis_e
for k in (1, -1, 2, -2, 3, -3, 4):
    r2 = turned(rgb, k * STEP); a2 = turned(al, k * STEP); v2 = turned(src_ok.astype(np.uint8) * 255, k * STEP, True) > 200; take = disc & ~have & v2; out[take] = r2[take]; oa[take] = a2[take]; have |= take
left = disc & ~have; print('filled by turning', int((have & ~vis_e).sum()), 'left for paint', int(left.sum()))
bgr = cv2.cvtColor(np.clip(out, 0, 255).astype(np.uint8), cv2.COLOR_RGB2BGR); small = cv2.resize(bgr, (W // 2, H // 2), interpolation=cv2.INTER_AREA); msk = cv2.resize((left | ~disc).astype(np.uint8) * 255, (W // 2, H // 2), interpolation=cv2.INTER_NEAREST); msk = cv2.dilate(msk, np.ones((3, 3), np.uint8))
fs = cv2.inpaint(small, msk, 5, cv2.INPAINT_TELEA); filled = cv2.cvtColor(cv2.resize(fs, (W, H), interpolation=cv2.INTER_CUBIC), cv2.COLOR_BGR2RGB).astype(np.float32); out[left] = filled[left]; oa[left] = 255.0 * (dist[left] < R - 2)
# where the painting's own halo meets what was filled in, one passes into the other over a few px
soft = cv2.GaussianBlur(vis.astype(np.float32), (0, 0), 2.2)[:, :, None]; soft = np.clip((soft - 0.5) * 2, 0, 1); mix = rgb * soft + out * (1 - soft); ao = np.where(vis, im[:, :, 3].astype(np.float32), oa); ao = np.where(disc, ao, 0)
halo = np.dstack([np.clip(mix, 0, 255), np.clip(ao, 0, 255)]).astype(np.uint8); Image.fromarray(halo, 'RGBA').save('venus-halo.png')
hb = json.load(open('halo-box.json')); Image.fromarray(halo, 'RGBA').crop(tuple(hb)).save('venus-halo.webp', 'WEBP', quality=90, method=6)
bg = Image.new('RGBA', (W, H), (60, 20, 90, 255)); bg.alpha_composite(Image.fromarray(halo, 'RGBA')); bg.convert('RGB').crop((100, 40, 920, 860)).save('/tmp/bead/halo-look2.jpg', quality=88); print('ok')
