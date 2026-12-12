"""heal.py: the larger mends of pack_layers.py (it sends here every kind of mend it does not know itself). They need numpy and scipy.

Her pack paints only a little of what one piece hides of another: under a sword arm or an open hand the cape below is rough blocks, the outline of
the thing that lay on it, sometimes the thing itself painted in. A piece that is to move far needs what is under it painted. These kinds repaint a
hidden part from what is SEEN of the same piece around it; her files are not changed, and what is seen of her picture at rest stays as it is but
for a rim a few pixels wide round the pieces named.

  ('heal', covers, rim, {opts})    what the pieces named in covers hide of this one at rest, and `rim` pixels round it, is painted again ('*', or
                                   a rim of 0: only what is quite hidden, so that her picture at rest is not changed by a single pixel): the tone
                                   of the seen part carried in (further along the fall of the cloth than across it), and over it the fine grain of
                                   a seen square of the same stuff, laid mirrored. covers: ids, '*' for all that lies on it, or None (then the box says where). opts: 'box' (x0, y0,
                                   x1, y1) to keep to; 'tex' (x, y, size) the square the grain is taken from (found if not given); 'vert' how much
                                   further the tone is carried down than across (3); 'solid': holes in the hidden part are closed; 'edge'
                                   ([(x, y), ...] from the top down, 'left' | 'right'): in the hidden part the piece ends at this line, and
                                   is kept on that side of it; 'gold': only what is gold there is painted again (a thing painted into it).
                                   'rimgold' r: with what is hidden, the gold of the covers' own edges left in this piece within r pixels of them.
  ('graft', from_id, box, 'gold')  the gold in that box of another of her layers is brought into this one (a part of it painted into the other)
  ('rim', under_ids, r)            where her picture was cut up, the bright edge of a gold piece was often left in the piece beneath it: seen at
                                   rest as its edge, left behind as a ghost when it moves. The gold of the pieces named that lies within r pixels
                                   of this one and is seen at rest is brought into it, under what it has there of its own
  ('grow_up', y0, y1, edge_of)     the piece is carried on upward from row y0 to row y1, as a mirror at y0 would show it, its right edge following
                                   the right edge of the piece edge_of; only where it is hidden at rest; its last rows fade
  ('strip_x', x0, x1, y0, y1)      the columns x0..x1 are painted over with the columns beside them, turned over (a thing's ghost in the paper)
HEAL_LOOK=<folder> saves each mended piece before and after, to look at; HEAL_KEEP=<folder> saves each mended piece whole."""
import os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

_c = {}
def _rgba(env, lid):  # one of her layers as she sent it
    if lid not in _c: l = env['by'][lid]; _c[lid] = np.asarray(Image.open(env['path'](l)).convert('RGBA'))
    return _c[lid]
def _z(env, lid): return env['pile'].get(lid, env['by'][lid]['order_top_to_bottom'])
def _on(env, lid, ids=None, quite=False):  # where other pieces lie on this one at rest: all above it in the pile, or those of them that are named; quite: where they hide it altogether
    key = ('on', lid, None if ids is None else tuple(ids), quite)
    if key not in _c:
        z = _z(env, lid); m = np.zeros(_rgba(env, lid).shape[:2], bool)
        for o in env['by']:
            if o != lid and _z(env, o) < z and (ids is None or o in ids): m |= _rgba(env, o)[..., 3] > (249 if quite else 24)
        _c[key] = m
    return _c[key]
def _gold(a): return (a[..., 3] > 40) & (a[..., 1].astype(np.float32) > 0.33 * np.maximum(a[..., 0], 1))  # gold leaf, against the reds: much more green in it
def _thing(g): return ndi.binary_dilation(ndi.binary_fill_holes(ndi.binary_closing(g, structure=np.ones((5, 5), bool))), iterations=2)  # a gold thing whole: with the dark lines drawn in it and round it
def _blur(x, sy, sx):  # a wide blur is made on a small copy
    f = 1 if max(sy, sx) < 12 else 4 if max(sy, sx) < 80 else 8
    if f == 1: return ndi.gaussian_filter(x, (sy, sx))
    h, w = x.shape; H, W = -(-h // f) * f, -(-w // f) * f; p = np.pad(x, ((0, H - h), (0, W - w)), mode='edge').reshape(H // f, f, W // f, f).mean((1, 3))
    return ndi.zoom(ndi.gaussian_filter(p, (sy / f, sx / f)), f, order=1)[:h, :w]
def _tone(rgb, seen, vert):  # the colour of the seen part carried into the rest: the nearest seen colour counts most, and what is above and below counts before what is beside
    T = seen.astype(np.float32); out = np.zeros_like(rgb); left = np.ones(T.shape, np.float32); B = None
    for s in (1.5, 3, 6, 12, 24, 48, 96, 192):
        wT = _blur(T, s * vert, s); conf = np.clip(wT * 3, 0, 1); B = np.stack([_blur(rgb[..., c] * T, s * vert, s) for c in range(3)], -1) / np.maximum(wT, 1e-5)[..., None]
        out += B * (left * conf)[..., None]; left = left * (1 - conf)
    return out + B * left[..., None]
def _grain(rgb, seen, tex, shape, at):  # the fine grain of a seen square, as a field over the whole of `shape` (which starts at `at` on the canvas), mirrored so that it has no seam
    if tex: x, y, n = tex; d = rgb[y - at[1]:y - at[1] + n, x - at[0]:x - at[0] + n]
    else:
        n = 64; ok = ndi.minimum_filter(seen.astype(np.uint8), size=n) > 0; ys, xs = np.nonzero(ok); lum = rgb.mean(2); best = None
        for k in range(0, len(xs), max(1, len(xs) // 300)):
            y, x = ys[k] - n // 2, xs[k] - n // 2
            if y < 0 or x < 0: continue
            p = lum[y:y + n, x:x + n]
            if p.shape != (n, n): continue
            v = np.percentile(np.abs(p / np.maximum(ndi.gaussian_filter(p, 5), 1.0) - 1), 99)  # the square with no line or fold across it: only the weave
            if best is None or v < best[0]: best = (v, y, x)
        if best is None: return np.ones(shape + (3,), np.float32)
        d = rgb[best[1]:best[1] + n, best[2]:best[2] + n]
    r = d / np.maximum(ndi.gaussian_filter(d, (5, 5, 0)), 1.0); r = np.clip(r, 0.75, 1.3); t = np.concatenate([np.concatenate([r, r[:, ::-1]], 1), np.concatenate([r[::-1], r[::-1, ::-1]], 1)], 0)
    return np.tile(t, (shape[0] // t.shape[0] + 2, shape[1] // t.shape[1] + 2, 1))[(at[1] % t.shape[0]):, (at[0] % t.shape[1]):][:shape[0], :shape[1]]
_first = {}
def _look(name, lid, before, after, box):  # the piece as she sent it, and as it is now
    d = os.environ.get('HEAL_LOOK')
    if not d: return
    f = _first.setdefault(lid, (before, box)); before = f[0]; box = (min(box[0], f[1][0]), min(box[1], f[1][1]), max(box[2], f[1][2]), max(box[3], f[1][3])); _first[lid] = (before, box)
    os.makedirs(d, exist_ok=True); x0, y0, x1, y1 = box; tiles = []
    for a in (before, after):
        c = a[y0:y1, x0:x1].astype(np.float32); al = c[..., 3:4] / 255; bg = np.zeros_like(c[..., :3]); bg[:] = (60, 110, 150); tiles.append(np.clip(c[..., :3] * al + bg * (1 - al), 0, 255).astype(np.uint8))
    Image.fromarray(np.concatenate([tiles[0], np.zeros((y1 - y0, 4, 3), np.uint8), tiles[1]], 1)).save(os.path.join(d, '%s.png' % lid))

def gold_of(im):  # the gold leaf of a piece of cloth, as a piece of its own to lie on it (the cloth can then take a colour and a mood, and its gold stay gold)
    a = np.asarray(im).astype(np.float32); w = np.clip((a[..., 1] / np.maximum(a[..., 0], 1) - 0.22) / 0.16, 0, 1); w = np.minimum(ndi.gaussian_filter(ndi.grey_closing(w, size=(3, 3)), 0.6) * 1.5, 1) * (a[..., 3] > 0)
    out = a.copy(); out[..., 3] = a[..., 3] * w; return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA')

def mend(m, l, im, env):
    if 'by' not in env: env['by'] = {x['id']: x for x in env['layers']}
    lid = l['id']; a = np.asarray(im).copy(); before = a.copy(); H, W = a.shape[:2]; kind = m[0]
    if kind == 'heal':
        covers, rim, o = m[1], m[2], (m[3] if len(m) > 3 else {}); alpha = a[..., 3]
        hid = np.ones(alpha.shape, bool) if covers is None else _on(env, lid, None, True) if covers == '*' else _on(env, lid, covers, not rim); hid = ndi.binary_dilation(hid, iterations=rim) if rim and covers is not None else hid
        if o.get('box'): x0, y0, x1, y1 = o['box']; keep = np.zeros_like(hid); keep[y0:y1, x0:x1] = True; hid &= keep
        if o.get('gold'): hid = ndi.binary_dilation(_thing(_gold(a) & hid), iterations=1)
        if o.get('rimgold'): hid |= ndi.binary_dilation(_gold(a) & ndi.binary_dilation(_on(env, lid, covers), iterations=o['rimgold']) & ~_on(env, lid, None, True), iterations=2)  # and the gold of their edges that was left in this one (see 'rim')
        body = alpha > 128
        if o.get('solid') or o.get('edge'): body = ndi.binary_closing(np.pad(body, 12), structure=np.ones((9, 9), bool))[12:-12, 12:-12] | body
        if o.get('edge'):  # in the hidden part the piece ends at this line
            line, side = o['edge']; ys = np.arange(H); xs = np.interp(ys, [p[1] for p in line], [p[0] for p in line]); X = np.arange(W)[None, :]; rows = ((ys >= line[0][1]) & (ys <= line[-1][1]))[:, None]
            inside = (X <= xs[:, None]) if side == 'left' else (X >= xs[:, None]); band = hid & rows; body = np.where(band, inside & (ndi.binary_dilation(body, iterations=30)), body)
        paint = hid & body; gone = hid & ~body & (alpha > 0) if o.get('edge') else np.zeros_like(hid)  # only a line given cuts anything away
        if not paint.any(): print('  heal', lid, 'nothing to paint'); return im
        seen = (alpha >= 250) & ~ndi.binary_dilation(_on(env, lid), iterations=2) & ~hid
        ys, xs = np.nonzero(paint | gone); pad = 200; bx = (max(0, xs.min() - pad), max(0, ys.min() - pad), min(W, xs.max() + pad), min(H, ys.max() + pad)); sl = (slice(bx[1], bx[3]), slice(bx[0], bx[2]))
        rgb = a[sl][..., :3].astype(np.float32); t = _tone(rgb, seen[sl], o.get('vert', 3.0)) * _grain(rgb, seen[sl], o.get('tex'), rgb.shape[:2], (bx[0], bx[1]))
        new = a[sl].copy(); p = paint[sl]; new[..., :3][p] = np.clip(t[p], 0, 255).astype(np.uint8); new[..., 3][gone[sl]] = 0
        if o.get('solid') or o.get('edge'): new[..., 3][p] = 255
        a[sl] = new; print('  heal', lid, int(paint.sum()), 'pixels painted again,', int(gone.sum()), 'cut away'); _look('heal', lid, before, a, bx)
    elif kind == 'graft':
        src = _rgba(env, m[1]); x0, y0, x1, y1 = m[2]; g = np.zeros((H, W), bool); g[y0:y1, x0:x1] = _gold(src[y0:y1, x0:x1]); g = _thing(g)
        w = g * (src[..., 3] / 255.0); w[:y0 - 3] = 0; w[y1 + 3:] = 0; w[:, :x0 - 3] = 0; w[:, x1 + 3:] = 0
        box = np.zeros((H, W), bool); box[y0 - 3:y1 + 3, x0 - 3:x1 + 3] = True; a[..., 3][box & (src[..., 3] >= 250)] = 0  # what this piece had there of its own lay hidden under the other, and was rough
        A0 = a[..., 3] / 255.0; A1 = w + A0 * (1 - w); rgbn = (src[..., :3] * w[..., None] + a[..., :3] * (A0 * (1 - w))[..., None]) / np.maximum(A1, 1e-4)[..., None]
        a[..., :3] = np.where(w[..., None] > 0, np.clip(rgbn, 0, 255), a[..., :3]).astype(np.uint8); a[..., 3] = np.clip(A1 * 255, 0, 255).astype(np.uint8)
        print('  graft', lid, 'from', m[1], int((w > 0.5).sum()), 'pixels'); _look('graft', lid, before, a, (max(0, x0 - 40), max(0, y0 - 40), min(W, x1 + 40), min(H, y1 + 60)))
    elif kind == 'rim':
        r = m[2]; foot = a[..., 3] > 24; ring = ndi.binary_dilation(foot, iterations=r) & (a[..., 3] < 250); n = 0
        for u in sorted(m[1], key=lambda i: _z(env, i)):  # the uppermost first
            U = _rgba(env, u); g = _gold(U) & (U[..., 3] > 128) & ring & ~_on(env, u, [x for x in env['by'] if x != lid], True)
            A0 = (a[..., 3:4] / 255.0)[g]; a[..., :3][g] = np.clip(a[..., :3][g] * A0 + U[..., :3][g] * (1 - A0), 0, 255).astype(np.uint8); a[..., 3][g] = 255; ring &= ~g; n += int(g.sum())
        print('  rim', lid, n, 'pixels of its own edge brought back'); ys, xs = np.nonzero(foot); _look('rim', lid, before, a, (max(0, xs.min() - 20), max(0, ys.min() - 20), min(W, xs.max() + 20), min(H, ys.max() + 20)))
    elif kind == 'grow_up':
        y0, y1, other = m[1], m[2], _rgba(env, m[3]); hid = _on(env, lid); n = 0
        def right(al, y, lim):
            xs = np.nonzero(al[y, :lim] > 128)[0]; return xs.max() if len(xs) else None
        for y in range(y1, y0):
            ys = 2 * y0 - y; xr = right(before[..., 3], ys, W); xd = right(other[..., 3], y, m[4] if len(m) > 4 else W)
            if xr is None or xd is None: continue
            sh = int(xd - xr); row = np.roll(before[ys], sh, axis=0); fade = min(1.0, (y - y1) / 14.0); al = (row[:, 3] * fade * hid[y]).astype(np.uint8); put = al > a[y, :, 3]
            a[y, put, :3] = row[put, :3]; a[y, put, 3] = al[put]; n += int(put.sum())
        print('  grow_up', lid, n, 'pixels'); _look('grow', lid, before, a, (0, max(0, y1 - 30), W, min(H, y0 + 120)))
    elif kind == 'strip_x':
        x0, x1, y0, y1 = m[1:5]; w = x1 - x0; srcx = np.arange(x0 - 1, x0 - 1 - w, -1) if x0 - w >= 0 else np.arange(x1, x1 + w)[::-1]
        a[y0:y1, x0:x1] = a[y0:y1, srcx]; print('  strip_x', lid, x0, x1); _look('strip', lid, before, a, (max(0, x0 - 60), y0, min(W, x1 + 60), y1))
    else: raise SystemExit('pack_layers: a mend it does not know: %r' % (m,))
    out = Image.fromarray(a, 'RGBA')
    if os.environ.get('HEAL_KEEP'): os.makedirs(os.environ['HEAL_KEEP'], exist_ok=True); out.save(os.path.join(os.environ['HEAL_KEEP'], lid + '.png'))  # the whole piece as mended, to look at
    return out
