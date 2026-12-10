#!/usr/bin/env python3
"""Contact sheet: python3 test/sheet.py out.png a.png b.png ... (each scaled to the same height)"""
import sys
from PIL import Image
out, names = sys.argv[1], sys.argv[2:]
H = 844
ims = []
for n in names:
    im = Image.open(n).convert('RGB'); w = round(im.width * H / im.height); ims.append(im.resize((w, H), Image.LANCZOS))
W = sum(i.width for i in ims) + 8 * (len(ims) - 1)
sheet = Image.new('RGB', (W, H), (128, 128, 128)); x = 0
for im in ims: sheet.paste(im, (x, 0)); x += im.width + 8
sheet.save(out)
