#!/usr/bin/env python3
"""pack_pics.py <folder> [px]: her own pictures of the dishes, drinks and outings, made ready for the page.

<folder> holds PNG files named <id>.png (in any subfolders; 1024 square, clear ground), as she sends them back: the
id is the entry's id in the engine's lists. Each is set in a square of px (640) and written to docs/pic/<id>.webp;
the list of ids that now have a picture goes to src/picdata.js, which the page reads (src/pics.js) and from which it
tells the engine what may be offered. A picture is laid as she framed it, a tenth larger (her set came back a little
smaller than the drawings it replaced, and those filled the medallion better), and never so large that it would pass
nine tenths of the square.

Run again whenever she sends more: it adds to what is there (--only-new leaves files already packed alone).
Nothing in <folder> is executed; it is only read as pictures. Needs Pillow and node (for the engine's ids)."""
import json, pathlib, subprocess, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]; ONLY_NEW = '--only-new' in sys.argv
SRC = pathlib.Path(ARGS[0]); PX = int(ARGS[1]) if len(ARGS) > 1 else 640
OUT = ROOT / 'docs' / 'pic'; GROW = 1.10; MOST = 0.90

def ids_of_engine():
    js = "const E=require(%s);const a=E.TSEngine||E;console.log(JSON.stringify({gen:a.GEN.map(x=>[x.id,x.kind,x.cat]),do:a.DO.map(x=>[x.id,x.kind,x.cat]),menu:a.MENU.map(x=>x.id)}))" % json.dumps(str(ROOT / 'src' / 'engine.js'))
    return json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)

def clothes():  # the pieces of the card of what to wear are filed as w-<piece>
    if not (ROOT / 'src' / 'wear.js').is_file(): return []
    js = "console.log(JSON.stringify(Object.keys(require(%s).PIECES)))" % json.dumps(str(ROOT / 'src' / 'wear.js'))
    return ['w-' + k for k in json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)]

def pack(path, out):
    im = Image.open(path).convert('RGBA'); n = max(im.size)
    if im.size[0] != im.size[1]:  # a picture that is not square is set in the middle of one
        sq = Image.new('RGBA', (n, n), (0, 0, 0, 0)); sq.paste(im, ((n - im.size[0]) // 2, (n - im.size[1]) // 2)); im = sq
    box = im.split()[3].point(lambda v: 255 if v > 24 else 0).getbbox()
    if not box: return None
    side = max(box[2] - box[0], box[3] - box[1]) / n; k = min(GROW, MOST / side)
    w = max(1, round(PX * k)); small = im.convert('RGBa').resize((w, w), Image.LANCZOS).convert('RGBA')  # colour weighed by how solid it is, so no dark rim comes of the clear ground
    cx = (box[0] + box[2]) / 2 / n * w; cy = (box[1] + box[3]) / 2 / n * w; bw = (box[2] - box[0]) / n * w; bh = (box[3] - box[1]) / n * w
    x = round((PX - w) / 2); y = round((PX - w) / 2)
    x += round(min(0, PX - 2 - (x + cx + bw / 2)) + max(0, 2 - (x + cx - bw / 2))); y += round(min(0, PX - 2 - (y + cy + bh / 2)) + max(0, 2 - (y + cy - bh / 2)))  # the whole of it stays inside the square
    sq = Image.new('RGBA', (PX, PX), (0, 0, 0, 0)); sq.paste(small, (x, y)); sq.save(out, 'WEBP', quality=90, method=5)
    return {'side': round(side, 3), 'k': round(k, 3)}

def main():
    E = ids_of_engine(); kind = {i[0]: (i[1], i[2]) for i in E['gen'] + E['do']}; worn = clothes(); known = set(kind) | set(E['menu']) | set(worn)
    OUT.mkdir(parents=True, exist_ok=True); files = sorted(p for p in SRC.rglob('*.png')); seen = {}; unknown = []; empty = []; shrunk = []
    for p in files:
        i = p.stem
        if i not in known: unknown.append(i); continue
        if i in seen: print('twice, the later one kept:', i)
        seen[i] = p
    for i, p in sorted(seen.items()):
        out = OUT / (i + '.webp')
        if ONLY_NEW and out.exists(): continue
        r = pack(p, out)
        if r is None: empty.append(i); out.unlink(missing_ok=True)
        elif r['k'] < 1: shrunk.append((i, r['side']))
    have = sorted(p.stem for p in OUT.glob('*.webp') if p.stem in known)
    data = '/* Which dishes, drinks and outings have a picture of her own (docs/pic/<id>.webp). Written by lab8/catalogue/pack_pics.py: do not edit by hand. */\n' \
           '(function (root) { root.TSPicData = { px: %d, ids: %s.split(" ") }; })(typeof window !== "undefined" ? window : this);\n' % (PX, json.dumps(' '.join(have)))
    (ROOT / 'src' / 'picdata.js').write_text(data, encoding='utf-8')
    total = sum((OUT / (i + '.webp')).stat().st_size for i in have); by = {}
    for i in kind:
        k = 'go' if kind[i][0] in ('do', 'stay') else 'alcohol' if kind[i][1] == 'cocktail' else kind[i][0]
        by.setdefault(k, [0, 0]); by[k][1] += 1; by[k][0] += i in have
    print('packed %d of %d files; %d pictures in docs/pic, %.1f MB, %d px' % (len(seen), len(files), len(have), total / 1e6, PX))
    print('with a picture, by kind:', ', '.join('%s %d/%d' % (k, v[0], v[1]) for k, v in sorted(by.items())))
    if worn: print('clothes with a picture: %d/%d' % (sum(i in have for i in worn), len(worn)))
    without = sorted(i for i in kind if i not in have)
    print('entries without a picture: %d%s' % (len(without), (' (' + ' '.join(without[:12]) + (' ...' if len(without) > 12 else '') + ')') if without else ''))
    if unknown: print('files whose name is no entry (left out): %d: %s' % (len(unknown), ' '.join(unknown[:20])))
    if empty: print('empty pictures (left out):', ' '.join(empty))
    if shrunk: print('made smaller to stay inside the square:', ', '.join('%s (filled %.0f%%)' % (i, s * 100) for i, s in shrunk))

main()
