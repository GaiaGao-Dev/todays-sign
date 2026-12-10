#!/usr/bin/env python3
"""pack.py [who] : the clips as the page plays them. For every art/clips/<who>/*.mp4 (her on black) writes docs/clips/<who>/<name>.mp4:
her colours in the left half and, in the right half, a picture of where she is (white) and is not (black), so that a plain H.264 file, which every
browser plays, can carry what is see-through. The page puts the two halves together (src/clips.js).
What is "not her": the dark that is joined to the frame's edge. Dark inside her (the ground of her halo's ring, the lines) stays. The glow round a
floating thing thins out with its own brightness. Her foot fades into nothing over the last tenth of the height. Needs ffmpeg, numpy, scipy, Pillow."""
import pathlib, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
ROOT = pathlib.Path(__file__).resolve().parents[2]; WHO = sys.argv[1] if len(sys.argv) > 1 else 'venus'; SRC = ROOT / 'art' / 'clips' / WHO; OUT = ROOT / 'docs' / 'clips' / WHO; OUT.mkdir(parents=True, exist_ok=True)
W, H, FPS = 512, 768, 24
def disk(r): y, x = np.ogrid[-r:r + 1, -r:r + 1]; return (x * x + y * y) <= r * r
def matte(rgb):
    mx = rgb.max(axis=2).astype(np.float32); core = ndi.binary_closing(mx > 46, structure=disk(2)); lab, n = ndi.label(~core)
    edge = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])); ground = np.isin(lab, edge[edge > 0])
    a = np.where(ground, np.clip((mx - 16) / 30.0, 0, 1), 1.0); h = a.shape[0]; a *= np.clip((h - np.arange(h)) / (0.1 * h), 0, 1)[:, None]; return a
for src in sorted(SRC.glob('*.mp4')):
    w0, h0 = [int(x) for x in subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', str(src)]).decode().strip().split(',')]
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(src), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout; n = len(raw) // (w0 * h0 * 3); tmp = OUT / (src.stem + '.part.mp4')
    enc = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (2 * W, H), '-r', str(FPS), '-i', '-', '-an', '-c:v', 'libx264', '-crf', '21', '-preset', 'slow', '-g', '12', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(tmp)], stdin=subprocess.PIPE)
    for i in range(n):
        f = np.frombuffer(raw, np.uint8, w0 * h0 * 3, i * w0 * h0 * 3).reshape(h0, w0, 3); a = matte(f)
        col = Image.fromarray(f).resize((W, H), Image.LANCZOS); mat = Image.fromarray((a * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS).convert('RGB'); both = Image.new('RGB', (2 * W, H)); both.paste(col, (0, 0)); both.paste(mat, (W, 0)); enc.stdin.write(both.tobytes())
    enc.stdin.close(); enc.wait(); tmp.replace(OUT / src.name); print(src.stem, n, 'frames', (OUT / src.name).stat().st_size // 1024, 'KB')
