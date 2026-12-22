#!/usr/bin/env python3
"""pack_kinds.py <folder> [out folder]: her new icons for the kinds of place, made ready for the page (python3 -I lab8/nearby/pack_kinds.py <folder>).

<folder> holds the PNG files she sends back, named as in 图标清单 (k-park.png, k-burger.png, ...; 1024 square, clear ground, in any
subfolder). Each is framed exactly as lab8/catalogue/pack_pics.py frames her other icons (a tenth larger than she drew it, never past nine
tenths of the square) and written as <out folder>/<name>.webp (default docs/pic). Names that are no kind's new icon are left out and listed.

Then, on the demo page: copy the .webp files into demo/pic/, and add their names to the list of pictures the page knows (TSPicData.ids, the
<script> written by pack_pics.py). The page passes that list to TSNearby, which shows a kind's own icon once it is listed and the stand-in
before. Nothing in <folder> is executed; it is only read as pictures. Needs Pillow and node."""
import json, pathlib, subprocess, sys
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]
SRC = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / 'docs' / 'pic'
PX = 640; GROW = 1.10; MOST = 0.90  # as pack_pics.py


def wanted():
    js = "const T=require(%s);console.log(JSON.stringify(T.KINDS.filter(k=>/^k-/.test(k.icon)).map(k=>k.icon)))" % json.dumps(str(ROOT / 'src' / 'nearby.js'))
    return set(json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout))


def pack(path, out):  # the framing of lab8/catalogue/pack_pics.py, unchanged
    im = Image.open(path).convert('RGBA'); n = max(im.size)
    if im.size[0] != im.size[1]:
        sq = Image.new('RGBA', (n, n), (0, 0, 0, 0)); sq.paste(im, ((n - im.size[0]) // 2, (n - im.size[1]) // 2)); im = sq
    box = im.split()[3].point(lambda v: 255 if v > 24 else 0).getbbox()
    if not box: return False
    side = max(box[2] - box[0], box[3] - box[1]) / n; k = min(GROW, MOST / side)
    w = max(1, round(PX * k)); small = im.convert('RGBa').resize((w, w), Image.LANCZOS).convert('RGBA')
    cx = (box[0] + box[2]) / 2 / n * w; cy = (box[1] + box[3]) / 2 / n * w; bw = (box[2] - box[0]) / n * w; bh = (box[3] - box[1]) / n * w
    x = round((PX - w) / 2); y = round((PX - w) / 2)
    x += round(min(0, PX - 2 - (x + cx + bw / 2)) + max(0, 2 - (x + cx - bw / 2))); y += round(min(0, PX - 2 - (y + cy + bh / 2)) + max(0, 2 - (y + cy - bh / 2)))
    sq = Image.new('RGBA', (PX, PX), (0, 0, 0, 0)); sq.paste(small, (x, y)); sq.save(out, 'WEBP', quality=90, method=5)
    return True


def main():
    want = wanted(); OUT.mkdir(parents=True, exist_ok=True); done = []; other = []
    for p in sorted(SRC.rglob('*.png')):
        if p.stem not in want: other.append(p.stem); continue
        if pack(p, OUT / (p.stem + '.webp')): done.append(p.stem)
    print('packed:', ' '.join(done) or 'none')
    print('still to come:', ' '.join(sorted(want - set(done))) or 'none')
    if other: print('not a kind\'s new icon (left out):', ' '.join(other[:20]))


if __name__ == '__main__':
    main()
