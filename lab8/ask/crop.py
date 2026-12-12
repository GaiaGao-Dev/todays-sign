#!/usr/bin/env python3
"""crop.py <in.png> <out.png> x y w h [scale]: a piece of a picture, for a closer look."""
import sys
from PIL import Image
im = Image.open(sys.argv[1]); x, y, w, h = [int(float(v)) for v in sys.argv[3:7]]; s = float(sys.argv[7]) if len(sys.argv) > 7 else 1
c = im.crop((x, y, x + w, y + h))
if s != 1: c = c.resize((int(w * s), int(h * s)), Image.LANCZOS)
c.save(sys.argv[2]); print(c.size)
