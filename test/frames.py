#!/usr/bin/env python3
"""Exact frames of the page's motion, laid out as contact sheets.

The scene draws any frame from the state and a time, so the clock can be stopped and a moment asked for by name:
    python3 test/frames.py reveal kinds ceremony peel stitch arc lean opening
Sheets are written to shots/ (frames are cropped to the row of cards; `opening` is the whole screen).
"""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
from PIL import Image
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots'; OUT.mkdir(exist_ok=True)
URL = (ROOT / 'docs' / 'index.html').as_uri()
T = 5000.0  # a time base far from the real clock, so nothing the page does by itself gets in the way
def store(key=None, mood='calm', gender='f', lang='both'):
    return {'lang': lang, 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': gender, 'R': {}, 'opened': {'key': key, 'half': 'day', 'mood': mood, 'part': 'lunch'} if key else None, 'hintSwipe': True, 'hintPic': True, 'hintHold': True}
async def main():
    only = sys.argv[1:]
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errors = []
        async def page_for(st=None, w=390, h=844, dsf=1, now='2026-12-02T13:00:00'):
            ctx = await browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, timezone_id='America/New_York', locale='zh-CN')
            page = await ctx.new_page()
            page.on('console', lambda m: errors.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
            seed = "window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); %s }" % (now, ("localStorage.setItem('todays-sign-v5', %s);" % json.dumps(json.dumps(st))) if st else '')
            await page.add_init_script(seed); await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
            await page.wait_for_timeout(2600); await page.evaluate('window.__TS_HOLD = true'); await page.wait_for_timeout(60)
            return ctx, page
        async def sheet(page, name, times, cols=6, over='{}', crop=(0, 60, 390, 700), each=None):
            ims = []
            for n, x in enumerate(times):
                if each: await page.evaluate(each(n, x))
                await page.evaluate('window.__TS2.drawAt(%f, %s)' % (T + x, over)); f = OUT / ('_f.png'); await page.screenshot(path=str(f)); im = Image.open(f).convert('RGB')
                ims.append(im.crop(crop) if crop else im)
            w, h = ims[0].size; rows = (len(ims) + cols - 1) // cols; s = Image.new('RGB', (cols * w, rows * h), (0, 0, 0))
            for i, im in enumerate(ims): s.paste(im, ((i % cols) * w, (i // cols) * h))
            s.save(OUT / (name + '.png')); print('sheet', name, s.size, ['%.2f' % x for x in times])
        V = 'window.__TS2.V'
        if 'reveal' in only:   # the first card turned up by light as the page opens
            ctx, page = await page_for(store()); await page.evaluate('%s.t0 = %f; %s.kick = null; %s.kickAt = null' % (V, T, V, V))
            await sheet(page, 'reveal', [0.7, 0.9, 0.98, 1.05, 1.13, 1.17, 1.22, 1.3, 1.42, 1.6, 2.0, 3.4], over='{reveals: [0, 0, 0, 0]}'); await ctx.close()
        if 'kinds' in only:    # the six ways a card can come up, one row each
            ctx, page = await page_for(store()); await page.evaluate('%s.t0 = %f; %s.kick = null; %s.kickAt = null' % (V, T, V, V)); rows = []
            for k in range(6):
                await sheet(page, 'kind-%d' % k, [0.85 + x for x in (0.12, 0.22, 0.29, 0.33, 0.38, 0.45, 0.55, 0.7, 0.95, 1.5)], 10, over='{reveals: [%d, %d, %d, %d]}' % (k, k, k, k)); rows.append(Image.open(OUT / ('kind-%d.png' % k)))
            s = Image.new('RGB', (rows[0].width, sum(r.height for r in rows))); y = 0
            for r in rows: s.paste(r, (0, y)); y += r.height
            s.save(OUT / 'kinds.png'); print('sheet kinds', s.size); await ctx.close()
        for mood in ('calm', 'great', 'low'):
            if 'ceremony' in only or 'ceremony-' + mood in only:   # the mood given: the emblem, then the first picture turned up
                ctx, page = await page_for(store()); await page.evaluate('window.__TS2.openToday("%s")' % mood)
                await page.evaluate('(() => { const V = %s; V.t0 = null; V.mood = null; V.flash.t0 = %f; V.pos = V.to = 1; V.bake = []; V.ign = [null, %f + window.TSScene.CEREMONY - 0.4, 1e9, 1e9]; V.kick = null; V.kickAt = null; })()' % (V, T, T))
                await sheet(page, 'ceremony-' + mood, [0.08, 0.25, 0.45, 0.7, 0.95, 1.1, 1.25, 1.4, 1.52, 1.62, 1.72, 1.85, 2.0, 2.2, 2.6, 3.6], 8, over='{reveals: [0, 0, 0, 0]}'); await ctx.close()
        if 'peel' in only or 'stitch' in only:   # the leaf let go by a long press, and the needle at work
            ctx, page = await page_for(store()); await page.evaluate('(() => { const V = %s; V.t0 = null; V.kick = null; V.kickAt = null; V.press = null; })()' % V)
            if 'peel' in only:
                await page.evaluate('(() => { const V = %s; V.bz.on = false; V.bz.t = -99; V.bz.x = 264; V.bz.y = 620; })()' % V)
                await sheet(page, 'hold', [0, 0, 0, 0], 4, each=lambda n, x: '%s.bz.hold = %f' % (V, [0.2, 0.5, 0.8, 1.0][n]))
                await page.evaluate('(() => { const V = %s; V.bz.on = true; V.bz.t = %f; V.bz.hold = 0; })()' % (V, T))
                await sheet(page, 'peel', [0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95, 1.1, 1.25, 1.4, 1.6, 1.9])
                await page.evaluate('(() => { const V = %s; V.bz.on = false; V.bz.t = %f; })()' % (V, T))
                await sheet(page, 'peel-back', [0.05, 0.2, 0.35, 0.5, 0.65, 0.85], 6)
            if 'stitch' in only:
                await page.evaluate('(() => { const V = %s; V.bz.on = true; V.bz.t = %f; V.bz.x = 264; V.bz.y = 620; V.bz.hold = 0; })()' % (V, T))
                await sheet(page, 'stitch', [1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3.0, 3.4, 3.8, 4.2, 4.6, 6.0])
                await sheet(page, 'stitch-near', [2.0, 2.2, 2.4, 2.6, 2.8, 3.0], 6, crop=(40, 150, 350, 470))
            await ctx.close()
        if 'arc' in only:      # the row of cards, between and at rest
            ctx, page = await page_for(store('2026-12-02')); await page.evaluate('(() => { const V = %s; V.t0 = null; V.ign = [null, null, null, null]; V.bake = []; V.kick = null; V.kickAt = null; })()' % V)
            await sheet(page, 'arc', [0] * 6, 6, crop=None, each=lambda n, x: '%s.pos = %s.to = %f' % (V, V, [0, 0.5, 1, 1.5, 2, 3][n])); await ctx.close()
        if 'lean' in only:     # the card in front, leaning with the hand
            ctx, page = await page_for(store('2026-12-02')); await page.evaluate('(() => { const V = %s; V.t0 = null; V.ign = [null, null, null, null]; V.bake = []; V.kick = null; V.kickAt = null; })()' % V)
            pars = ['[0,0]', '[-1,0]', '[1,0]', '[0,-1]', '[0,1]', '[0.8,0.7]']
            for k, pos in enumerate((0, 2)):
                await page.evaluate('%s.pos = %s.to = %d' % (V, V, pos))
                ims = []
                for n, pr in enumerate(pars):
                    await page.evaluate('window.__TS2.drawAt(%f, {par: %s})' % (T, pr)); await page.screenshot(path=str(OUT / '_f.png')); ims.append(Image.open(OUT / '_f.png').convert('RGB').crop((0, 60, 390, 700)))
                w, h = ims[0].size; s = Image.new('RGB', (len(ims) * w, h)); [s.paste(im, (i * w, 0)) for i, im in enumerate(ims)]; s.save(OUT / ('lean-%d.png' % pos)); print('sheet lean-%d' % pos, s.size)
            await ctx.close()
        if 'opening' in only:  # what the page opens on: the Moon, then the solar term, then each note of the sky, each after its own peak of light (a day with two notes; lab8/bead/opening.py has every frame, a film and other days)
            ctx, page = await page_for(store(), now='2027-02-20T19:30:00'); await page.evaluate('(() => { const V = %s; V.t0 = null; V.kick = null; V.kickAt = null; V.dutyKey = V.bead.day; V.duty = { t0: %f, skip: null }; })()' % (V, T))
            await sheet(page, 'opening', [0.2, 0.33, 0.37, 0.45, 0.7, 0.9, 0.95, 0.99, 1.05, 1.3, 1.5, 1.55, 1.59, 1.65, 1.9, 1.97, 2.01, 2.3, 3.2, 3.2], 10, crop=None, each=lambda n, x: '%s.duty.skip = %s' % (V, 'null' if n < 19 else '%f' % (T + 3.1))); await ctx.close()
        await browser.close()
        print('console:', errors[:12] if errors else 'clean')
asyncio.run(main())
