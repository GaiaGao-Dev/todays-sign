#!/usr/bin/env python3
"""The bead played in real time with a pointer: python3 play.py <lang> <out-prefix>. Writes frames and one contact sheet."""
import asyncio, json, math, pathlib, sys
from playwright.async_api import async_playwright
from PIL import Image
ROOT = pathlib.Path('/home/claude/todays-sign-work'); URL = (ROOT / 'docs' / 'index.html').as_uri()
LANG = sys.argv[1] if len(sys.argv) > 1 else 'zh'; OUT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/bead/play'
MOOD = sys.argv[3] if len(sys.argv) > 3 else ''
W, H, DSF = 390, 844, 2
def store():
    return {'lang': LANG, 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': ({'key': '2026-12-08', 'half': 'night', 'mood': MOOD, 'part': 'dinner'} if MOOD else None), 'hintSwipe': False, 'hintHold': False, 'hintPic': False}
GEO = """(() => { const T = window.__TS2, L = T.layout(), K = window.TSCard, Sc = window.TSScene, sl = Sc.slot(L, { pos: T.V.pos, peek: 0 }, 0), k = sl.w / K.W;
  const p = Sc.beadXY(T.V.bead.a); return { cx: sl.x + K.CX * k, cy: sl.y + K.CY * k, r: (K.ROUT + 0.3 * K.U) * k, bx: sl.x + p[0] * k, by: sl.y + p[1] * k, a: T.V.bead.a, card: [sl.x, sl.y, sl.w, sl.h],
  say: T.V.bead.say && (T.V.bead.say.body ? [T.V.bead.say.l1].concat(T.V.bead.say.body, [T.V.bead.say.roast, T.V.bead.say.l3]) : [T.V.bead.say.l2, T.V.bead.say.l3]), seen: T.V.bead.seen, sign: T.V.bead.sign, hint: T.S.hintBead, home: T.D.bead.home }; })()"""
async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await browser.new_context(viewport={'width': W, 'height': H}, device_scale_factor=DSF, timezone_id='America/New_York', locale='zh-CN')
        page = await ctx.new_page(); errs = []; shots = []
        page.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
        page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        seed = "window.__TS_NOW = new Date('2026-12-08T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(store()))
        await page.add_init_script(seed); await page.goto(URL)
        await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        async def snap(name):
            f = '%s-%02d-%s.png' % (OUT, len(shots), name); await page.screenshot(path=f); g = await page.evaluate(GEO); shots.append((f, name, g)); print(name, '|', g['say'], '| sign', g['sign'], 'seen', bin(g['seen']).count('1'))
        await page.wait_for_timeout(4300); await snap('demo-mid')
        await page.wait_for_timeout(1900); await snap('hello')
        g = await page.evaluate(GEO)
        await page.mouse.move(g['bx'], g['by']); await page.mouse.down(); await page.wait_for_timeout(260); await snap('held')
        async def sweep(a0, a1, ms_per_deg=9, step=2.0):
            n = max(1, int(abs(a1 - a0) / math.radians(step)))
            for i in range(1, n + 1):
                a = a0 + (a1 - a0) * i / n; await page.mouse.move(g['cx'] + g['r'] * math.cos(a), g['cy'] + g['r'] * math.sin(a)); await page.wait_for_timeout(ms_per_deg * step)
            return a1
        a = g['a']
        for name, d in (('next', 34), ('on-2', 62), ('on-3', 58), ('on-4', 60)):
            a = await sweep(a, a + math.radians(d)); await page.wait_for_timeout(420); await snap(name)
        a = await sweep(a, a + math.radians(150), ms_per_deg=0.2, step=12.0); await page.wait_for_timeout(60); await snap('fast')
        await page.wait_for_timeout(1300); await snap('after-fast')
        a = await sweep(a, a + math.radians(70)); await page.wait_for_timeout(300); await snap('nearly')
        await page.mouse.up(); await page.wait_for_timeout(50); await snap('let-go'); await page.wait_for_timeout(900); await snap('circle')
        await page.wait_for_timeout(6200); await snap('then-hint')
        g2 = await page.evaluate(GEO); await page.mouse.move(g2['bx'], g2['by']); await page.mouse.down(); await page.wait_for_timeout(60); await page.mouse.up(); await page.wait_for_timeout(300); await snap('poke')
        print('errors:', errs[:8]); await browser.close()
    card = shots[0][2]['card']; x0, y0, x1, y1 = [int(v * DSF) for v in (card[0] - 6, card[1] - 6, card[0] + card[2] + 6, card[1] + card[3] + 6)]
    cols = 6; tiles = [Image.open(f).crop((x0, y0, x1, y1)).resize((300, int(300 * (y1 - y0) / (x1 - x0)))) for f, _, _ in shots]
    th = tiles[0].size[1]; rows = (len(tiles) + cols - 1) // cols; sheet = Image.new('RGB', (cols * 304, rows * (th + 4)), (10, 10, 12))
    for i, t in enumerate(tiles): sheet.paste(t, ((i % cols) * 304, (i // cols) * (th + 4)))
    sheet.save(OUT + '-sheet.png'); print('sheet', sheet.size)
asyncio.run(main())
