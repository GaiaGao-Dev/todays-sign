import numpy as np, cv2, json
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
im = np.array(Image.open('/home/claude/guardian-ai/venus-figma-1-cut.png').convert('RGBA')); H, W = im.shape[:2]; A = im[:, :, 3] > 40
R, G, B = [im[:, :, i].astype(np.float32) for i in range(3)]; mx = np.maximum(np.maximum(R, G), B); mn = np.minimum(np.minimum(R, G), B); V = mx; S = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
hue = np.zeros_like(R); d = np.maximum(mx - mn, 1e-3); m = mx == R; hue[m] = (60 * ((G - B) / d) % 360)[m]; m = mx == G; hue[m] = (60 * ((B - R) / d) + 120)[m]; m = (mx == B) & (mx != R) & (mx != G); hue[m] = (60 * ((R - G) / d) + 240)[m]
yy, xx = np.mgrid[0:H, 0:W]
# the halo's circle: fit to the outline of the picture above y = 380
edge = A & ~ndi.binary_erosion(A, iterations=2); pts = np.argwhere(edge & (yy < 380)); y, x = pts[:, 0].astype(float), pts[:, 1].astype(float)
Am = np.c_[2 * x, 2 * y, np.ones(len(x))]; sol = np.linalg.lstsq(Am, x * x + y * y, rcond=None)[0]; cx, cy = sol[0], sol[1]; rad = float(np.sqrt(sol[2] + cx * cx + cy * cy)); print('halo circle', round(cx, 1), round(cy, 1), round(rad, 1))
dist = np.hypot(xx - cx, yy - cy)
hair = A & (S > 0.68) & (hue > 6) & (hue < 34) & (V > 28) & (B < 0.52 * R + 6)
skin = A & (V > 188) & (S > 0.16) & (S < 0.44) & (hue > 22) & (hue < 42)
dark = A & (V < 40)
gold = A & (hue > 34) & (hue < 54) & (S > 0.5) & (V > 150)
pink = A & ((hue > 330) | (hue < 14)) & (S > 0.2) & (S < 0.68) & (V > 110) & ~hair
green = A & (hue > 90) & (hue < 175) & (S > 0.3)
white = A & (V > 185) & (S < 0.2)
np.savez_compressed('cls.npz', skin=skin, hair=hair, dark=dark, gold=gold, pink=pink, green=green, white=white, A=A)
json.dump({'cx': cx, 'cy': cy, 'r': rad}, open('halo.json', 'w'))
vis = np.zeros((H, W, 3), np.uint8); vis[A] = (70, 70, 70)
for mk, c in [(dark, (15, 15, 30)), (green, (40, 160, 80)), (gold, (230, 190, 60)), (white, (235, 235, 245)), (pink, (250, 120, 200)), (skin, (255, 215, 175)), (hair, (190, 50, 20))]: vis[mk] = c
v = Image.fromarray(vis); dr = ImageDraw.Draw(v)
for rr in (rad, rad * 0.81): dr.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(0, 255, 255), width=3)
v.resize((W // 2, H // 2), Image.NEAREST).save('cls.png')
