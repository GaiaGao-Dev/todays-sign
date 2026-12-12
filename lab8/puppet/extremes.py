#!/usr/bin/env python3
"""[WHO=sun] extremes.py out.json [minutes]: the theatre played for some minutes as the page would play it (twelve steps a second, the bead going from house to house,
every standing of a house, pauses with no house), and for every piece the furthest it turned either way, with the whole pose of that moment.
So the sheet of joints at their furthest shows frames that really occur, not numbers put together by hand."""
import asyncio, json, pathlib, sys, os
from playwright.async_api import async_playwright
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs/index.html').as_uri(); OUT = sys.argv[1]; MIN = float(sys.argv[2]) if len(sys.argv) > 2 else 6; WHO = os.environ.get('WHO', 'venus')
JS = """async ([WHO, steps]) => { const P = window.TSPuppet, M = P.MOVES[WHO], keep = M.pose, DEG = Math.PI / 180, c = document.createElement('canvas'); c.width = c.height = 300; const g = c.getContext('2d');
  P.prepare(WHO); for (let i = 0; i < 200; i++) { if (P.draw(g, WHO, 150, 150, 150, 0, {})) break; await new Promise(r => setTimeout(r, 50)); }
  let seed = 20261211; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const ext = {}; let last = null, now = null;
  M.pose = function (t, q) { const o = keep.call(M, t, q); last = o;
    for (const id in o) { const v = o[id], r = (v.r || 0) / DEG, e = ext[id] || (ext[id] = { min: 1e9, max: -1e9, dy: [0, 0], sy: [1, 1], lo: null, hi: null });
      if (r < e.min) { e.min = r; e.lo = [now, snap(o)]; } if (r > e.max) { e.max = r; e.hi = [now, snap(o)]; }
      if (v.dy !== undefined) { e.dy[0] = Math.min(e.dy[0], v.dy); e.dy[1] = Math.max(e.dy[1], v.dy); } if (v.sy !== undefined) { e.sy[0] = Math.min(e.sy[0], v.sy); e.sy[1] = Math.max(e.sy[1], v.sy); } }
    return o; };
  function snap(o) { const p = {}; for (const id in o) { const v = o[id], w = {}; if (v.r) w.r = Math.round(v.r / DEG * 100) / 100; for (const k of ['dx', 'dy', 'sx', 'sy']) if (v[k] !== undefined && v[k] !== (k[0] === 's' ? 1 : 0)) w[k] = Math.round(v[k] * 1000) / 1000; if (Object.keys(w).length) p[id] = w; } return p; }
  let t = 100, cur = { house: 0, tone: 'm', t1: 100 }, prev = null, until = 104; const tones = ['g', 't', 'm', 'h'];
  for (let i = 0; i < steps; i++) { t = 100 + i / 12;
    if (t >= until - 1e-9) { prev = cur; const none = rnd() < 0.18; cur = { house: none ? 0 : 1 + Math.floor(rnd() * 12), tone: tones[Math.floor(rnd() * 4)], t1: t }; until = t + (none ? 5 + rnd() * 9 : rnd() < 0.25 ? 0.4 + rnd() * 1.2 : 2.2 + rnd() * 5); }
    now = { t: Math.round(t * 100) / 100, house: cur.house, tone: cur.tone, since: Math.round((t - cur.t1) * 100) / 100, from: prev ? prev.house : 0 };
    P.draw(g, WHO, 150, 150, 150, t, { house: cur.house, tone: cur.tone, since: t - cur.t1, ang: 1, gone: prev && prev.house !== undefined && t - cur.t1 < 30 ? { house: prev.house, tone: prev.tone, since: t - cur.t1 } : null });
    if (i % 600 === 599) await new Promise(r => setTimeout(r, 0)); }
  M.pose = keep; return ext; }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        page = await b.new_page(viewport={'width': 500, 'height': 800}); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
        await page.goto(URL); await page.wait_for_function('window.TSPuppet && window.TSPaint && window.TSPaint.isReady()', timeout=30000)
        ext = await page.evaluate(JS, [WHO, int(MIN * 60 * 12)]); await b.close()
    json.dump(ext, open(OUT, 'w')); print(OUT, len(ext), 'pieces; errors:', errs[:3])
    for id in sorted(ext, key=lambda k: -(ext[k]['max'] - ext[k]['min'])):
        e = ext[id]; print('%-26s %6.1f .. %5.1f   dy %5.1f..%4.1f  sy %.3f..%.3f' % (id, e['min'], e['max'], e['dy'][0], e['dy'][1], e['sy'][0], e['sy'][1]))
asyncio.run(main())
