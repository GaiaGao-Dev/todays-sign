#!/usr/bin/env python3
"""The page in a headless browser, in real time: each scenario plays a part of it and saves pictures to test/shots.
Usage: python3 test/browser.py open bazi mood-calm mood-low mood-great first   (mood-<any of the six moods>)
Needs Playwright and Pillow, and Chrome (set CHROME to its path if it is not /usr/bin/google-chrome).
For exact frames of the motion with the clock stopped, see test/frames.py."""
import asyncio, json, os, pathlib, sys
from playwright.async_api import async_playwright
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'test' / 'shots'; OUT.mkdir(exist_ok=True)
URL = (ROOT / 'docs' / 'index.html').as_uri()
BIRTH = '1995-06-15'
def store(key=None, half='day', part='lunch', mood='calm', birth=BIRTH, btime='08:30', btz='8', lang='both', gender='f', hints=True):
    return {'lang': lang, 'birth': birth, 'btime': btime, 'btz': btz, 'gender': gender, 'R': {}, 'opened': {'key': key, 'half': half, 'mood': mood, 'part': part} if key else None, 'hintSwipe': hints, 'hintPic': hints, 'hintHold': hints}
def sheet(names, out, cols=None):
    ims = [Image.open(OUT / (n + '.png')) for n in names]; w, h = ims[0].size; cols = cols or len(ims); rows = (len(ims) + cols - 1) // cols
    s = Image.new('RGB', (cols * w, rows * h), (0, 0, 0))
    for i, im in enumerate(ims): s.paste(im, ((i % cols) * w, (i // cols) * h))
    s.save(OUT / (out + '.png')); print('sheet', out, s.size)
async def main():
    only = sys.argv[1:]
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
        errors = []
        async def page_for(iso, st=None, w=390, h=844, dsf=1, wait=0, reduced=False):
            ctx = await browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, timezone_id='America/New_York', locale='zh-CN', reduced_motion='reduce' if reduced else 'no-preference')
            page = await ctx.new_page()
            page.on('console', lambda m: errors.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
            seed = "window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); %s }" % (iso, ("localStorage.setItem('todays-sign-v5', %s);" % json.dumps(json.dumps(st))) if st else '')
            await page.add_init_script(seed); await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout()')
            if wait: await page.wait_for_timeout(wait)
            return ctx, page
        async def shot(page, name): await page.screenshot(path=str(OUT / (name + '.png')))
        async def lay(page): return await page.evaluate('(() => { const l = window.__TS2.layout(); return {cx: l.cx, cardX: l.cardX, cardY: l.cardY, cardW: l.cardW, cardH: l.cardH, u: l.u, step: l.step, capTop: l.capTop, h: l.h, w: l.w}; })()')
        def at(L, fx, fy): return (L['cardX'] + fx * L['cardW'], L['cardY'] + fy * L['cardW'])
        V = 'window.__TS2.V'
        async def boot_t0(page): await page.wait_for_function(V + '.boot >= 3', timeout=20000)
        if 'open' in only:    # the cards dealt, and the first one turned up by light
            ctx, page = await page_for('2026-12-02T13:00:00', store()); await boot_t0(page); names = []
            for i, ms in enumerate([700, 250, 120, 100, 100, 150, 300, 1400]):
                await page.wait_for_timeout(ms); await shot(page, 'b%d' % i); names.append('b%d' % i)
            sheet(names, 'open', 4); await ctx.close()
        if 'bazi' in only:    # the leaf lifted by a long press, and the needle at work
            ctx, page = await page_for('2026-12-02T13:00:00', store(hints=False)); await boot_t0(page); await page.wait_for_timeout(3600); L = await lay(page); names = []
            x, y = at(L, 0.3, 0.5); await page.mouse.move(x, y); await page.mouse.down(); await page.wait_for_timeout(420); await shot(page, 'z0'); names.append('z0')
            for i, ms in enumerate([420, 350, 400, 500, 700, 900, 1300, 1800]):
                await page.wait_for_timeout(ms); await shot(page, 'z%d' % (i + 1)); names.append('z%d' % (i + 1))
                if i == 0: await page.mouse.up()
            print('bazi on:', await page.evaluate(V + '.bz.on')); sheet(names[:8], 'bazi', 4)
            await page.mouse.click(*at(L, 0.38, 0.75)); await page.wait_for_timeout(300); print('tap a pillar:', await page.evaluate(V + '.note && [' + V + '.note.kick, ' + V + '.note.hz, ' + V + '.note.he].join(" | ")')); await shot(page, 'z-pillar')
            await page.mouse.click(*at(L, 0.3, 1.07)); await page.wait_for_timeout(300); print('tap a luck tablet:', await page.evaluate(V + '.note && [' + V + '.note.kick, ' + V + '.note.hz, ' + V + '.note.bz].join(" | ")'))
            await page.mouse.move(x, y); await page.mouse.down(); await page.wait_for_timeout(1100); await shot(page, 'z-back'); await page.mouse.up(); await page.wait_for_timeout(900)
            print('bazi on after second hold:', await page.evaluate(V + '.bz.on')); await shot(page, 'z-chart-again'); await ctx.close()
        for mood in ('great', 'celebrating', 'calm', 'tired', 'low', 'restless'):
            if 'mood-' + mood in only:
                ctx, page = await page_for('2026-12-02T13:00:00', store()); await boot_t0(page); await page.wait_for_timeout(3200); names = []
                await page.evaluate('window.__TS2.openToday("%s")' % mood)
                for i, ms in enumerate([350, 450, 400, 250, 200, 150, 300, 1500]):
                    await page.wait_for_timeout(ms); await shot(page, 'm-%s-%d' % (mood, i)); names.append('m-%s-%d' % (mood, i))
                sheet(names, 'mood-' + mood, 4)
                await page.evaluate('window.__TS2.goTo(0)'); await page.wait_for_timeout(1300); await shot(page, 'm-%s-chart' % mood); await ctx.close()
        if 'first' in only:   # no birthday yet: the sky as it is
            ctx, page = await page_for('2026-12-02T13:00:00'); await boot_t0(page); await page.wait_for_timeout(3600); await shot(page, 'first'); L = await lay(page)
            await page.mouse.click(*at(L, 0.5, 0.68)); await page.wait_for_timeout(500); await shot(page, 'first-sheet'); await ctx.close()
        await browser.close()
        print('console:', errors[:12] if errors else 'clean')
asyncio.run(main())
