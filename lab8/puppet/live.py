#!/usr/bin/env python3
"""[GUARD=sun] [PACE=1] [NOTAP=1] live.py <dir>: the page running by itself (its own clock, no frame drawn by hand), the bead taken by a real pointer and carried from house to house,
pictures taken as fast as they come (l000.png ..., shots.json says when); then the bead is carried a house on and the stage tapped at once (NOTAP=1: not tapped).
PACE=1 takes no pictures, so that the page's own frames can be counted undisturbed. It prints what the theatre cost in the running page. What film.py cannot show, since it draws
every frame by hand on exact twelfths: the theatre under the page's own clock (a memory kept between frames that depends on the frame rate; the first frame of coming out)."""
import asyncio, json, pathlib, sys, os, io, math, time
from playwright.async_api import async_playwright
from PIL import Image
HERE = pathlib.Path(__file__).resolve().parent; URL = (HERE.parents[1] / 'docs/index.html').as_uri(); OUT = sys.argv[1]; GUARD = os.environ.get('GUARD', 'venus')
ST = {'lang': 'zh', 'birth': '1995-06-10', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
BOX = open(HERE / 'film.py').read().split('BOX = """')[1].split('"""')[0]
FIND = """() => { const T = window.__TS2, c = document.getElementById('sky').getBoundingClientRect(); let sx = 0, sy = 0, n = 0; for (let y = 0; y < c.height; y += 3) for (let x = 0; x < c.width; x += 3) { const z = T.hitAt({ x: x, y: y }); if (z.zone === 'bead' && z.win === 0) { sx += x; sy += y; n++; } } return n ? [c.left + sx / n, c.top + sy / n, n] : null; }"""
WRAP = """() => { const P = window.TSPuppet, d = P.draw, st = window.__cost = { n: 0, sum: 0, max: 0, over8: 0, list: [] }; P.draw = function () { const t0 = performance.now(), r = d.apply(this, arguments), dt = performance.now() - t0; st.n++; st.sum += dt; if (dt > st.max) st.max = dt; if (dt > 8) { st.over8++; st.list.push(Math.round(dt * 10) / 10); } return r; };
  const fr = window.__fr = { n: 0, last: 0, worst: 0, long: 0 }; (function loop(now) { if (fr.last) { const g = now - fr.last; if (g > fr.worst) fr.worst = g; if (g > 34) fr.long++; } fr.last = now; fr.n++; requestAnimationFrame(loop); })(0); }"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:400])); page.on('console', lambda m: errs.append(m.text[:300]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_GUARD = '%s'; window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % (GUARD, json.dumps(json.dumps(ST))))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000); await page.wait_for_timeout(1500)
        except Exception as e: print('no entrance', str(e)[:60])
        cx, cy, R = await page.evaluate(BOX); bead = await page.evaluate(FIND); print('wheel', round(cx), round(cy), round(R), 'bead', bead, 'guard', await page.evaluate('window.__TS2.D.bead.guard.who'))
        await page.evaluate(WRAP); os.makedirs(OUT, exist_ok=True); clip = {'x': max(0, cx - R * 1.3), 'y': cy - R * 1.3, 'width': min(390, cx + R * 1.3) - max(0, cx - R * 1.3), 'height': R * 2.6}; t00 = time.time(); shots = []
        async def shoot(tag, secs):
            end = time.time() + secs
            if os.environ.get('PACE'): await page.wait_for_timeout(secs * 1000); return   # PACE=1: no pictures, so that the page's own frames can be counted undisturbed
            while time.time() < end:
                t = time.time() - t00; im = Image.open(io.BytesIO(await page.screenshot(clip=clip))).convert('RGB'); shots.append((tag, t, im))
        rb = math.hypot(bead[0] - cx, bead[1] - cy); a0 = math.atan2(bead[1] - cy, bead[0] - cx)
        async def carry(a_from, a_to, ms=260):
            n = 10
            for i in range(1, n + 1): a = a_from + (a_to - a_from) * i / n; await page.mouse.move(cx + rb * math.cos(a), cy + rb * math.sin(a)); await page.wait_for_timeout(ms / n)
        await page.mouse.move(bead[0], bead[1]); await page.mouse.down(); await shoot('held at home', 2.6)   # the bead is taken: the door opens, the one on duty comes out
        a1 = a0 - math.radians(30); await carry(a0, a1); await shoot('next house', 3.4)
        a2 = a1 - math.radians(60); await carry(a1, a2); await shoot('two houses on', 3.2)
        await page.mouse.up(); await shoot('let go', 1.2)
        # a tap while a line is being made: take the bead again, carry it a house on, let go, and tap the stage at once
        bead2 = await page.evaluate(FIND)
        if bead2:
            a3 = math.atan2(bead2[1] - cy, bead2[0] - cx); await page.mouse.move(bead2[0], bead2[1]); await page.mouse.down()
            for f in (0.5, 1.0): await page.mouse.move(cx + rb * math.cos(a3 - math.radians(30) * f), cy + rb * math.sin(a3 - math.radians(30) * f))
            h0 = await page.evaluate("[window.__TS2.V.bead.say ? window.__TS2.V.bead.say.house : 0, performance.now()]"); await page.mouse.up(); await page.wait_for_timeout(int(os.environ.get('WAIT', '250')))
            if not os.environ.get('NOTAP'): await page.mouse.click(cx - R * 0.2, cy + R * 0.75)
            h1 = await page.evaluate("performance.now()"); print('house', h0[0], 'tapped %.0f ms after the bead came to it' % (h1 - h0[1])); await shoot('after the tap' if not os.environ.get('NOTAP') else 'no tap', 1.6)
        cost = await page.evaluate('window.__cost'); fr = await page.evaluate('window.__fr'); say = await page.evaluate("(() => { const b = window.__TS2.V.bead; return [b.say ? b.say.house : null, b.niche ? b.niche.house : null, !!b.sky]; })()")
        print('theatre drawn %d times in the running page; mean %.2f ms, worst %.1f ms, over 8 ms: %d %s' % (cost['n'], cost['sum'] / max(1, cost['n']), cost['max'], cost['over8'], cost['list'][:40]))
        print('frames of the page: %d, longest gap %.0f ms, gaps over 34 ms: %d' % (fr['n'], fr['worst'], fr['long']), 'state', say)
        for i, (tag, t, im) in enumerate(shots): im.save('%s/l%03d.png' % (OUT, i))
        json.dump([(tag, round(t, 2)) for (tag, t, im) in shots], open(OUT + '/shots.json', 'w')); print(len(shots), 'pictures; errors:', errs[:4]); await b.close()
asyncio.run(main())
