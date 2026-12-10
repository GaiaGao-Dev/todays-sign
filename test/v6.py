#!/usr/bin/env python3
"""Stained-glass windows: browser checks. Usage: python3 test/v6.py [intro] [flow] [looks] [langs] [extras]"""
import asyncio, base64, json, pathlib, sys
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots6'; OUT.mkdir(exist_ok=True)
URL = (ROOT / 'dist' / 'index.html').as_uri()
def store(key=None, half='day', part='afternoon', mood='great', birth='1998-08-07', lang='both', gender='f', hints=True):
    return {'lang': lang, 'birth': birth, 'gender': gender, 'R': {}, 'opened': {'key': key, 'half': half, 'mood': mood, 'part': part} if key else None, 'hintSwipe': hints, 'hintPic': hints}
async def main():
    only = sys.argv[1:]
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errors = []
        async def page_for(iso, st=None, w=390, h=844, dsf=2, locale='zh-CN', tz='America/New_York', wait=3600, reduced=False):
            ctx = await browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, timezone_id=tz, locale=locale, reduced_motion='reduce' if reduced else 'no-preference')
            page = await ctx.new_page()
            page.on('console', lambda m: errors.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
            seed = "window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); %s }" % (iso, ("localStorage.setItem('todays-sign-v4', %s);" % json.dumps(json.dumps(st))) if st else '')
            await page.add_init_script(seed)
            await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout()')
            if wait: await page.evaluate('document.fonts.ready'); await page.wait_for_timeout(wait)
            return ctx, page
        async def shot(page, name): await page.screenshot(path=str(OUT / (name + '.png')))
        async def lay(page): return await page.evaluate('(() => { const l = window.__TS2.layout(); return {cx: l.cx, winX: l.winX, winY: l.winY, winW: l.winW, winH: l.winH, s: l.s, u: l.u, step: l.step, capTop: l.capTop, h: l.h, w: l.w}; })()')
        def at(L, ux, uy): return (L['winX'] + ux * L['s'], L['winY'] + uy * L['s'])
        if not only or 'intro' in only:
            ctx, page = await page_for('2026-11-17T20:20:00', store(), wait=0)
            for i, ms in enumerate([350, 450, 500, 500, 700, 1500]):
                await page.wait_for_timeout(ms); await shot(page, 'i%d' % i)
            fps = await page.evaluate('''() => new Promise(res => { let n = 0, t0 = performance.now(); function f() { if (++n < 60) requestAnimationFrame(f); else res((performance.now() - t0) / n); } requestAnimationFrame(f); })''')
            print('frame interval ms', round(fps, 1)); await ctx.close()
        if not only or 'flow' in only:
            ctx, page = await page_for('2026-11-16T14:20:00')
            await shot(page, 'a1-first-run'); L = await lay(page); print('layout', {k: round(v, 1) for k, v in L.items()})
            await page.mouse.click(*at(L, 140, 164)); await page.wait_for_timeout(400)
            print('first tap opens:', await page.evaluate('window.__TS2.V.sheet'))
            await page.fill('#birth', '1998-08-07'); await page.click('#gender .chip:nth-child(1)'); await page.click('#meDone'); await page.wait_for_timeout(3600)
            await shot(page, 'a2-chart')
            await page.mouse.click(*at(L, 140 - 98, 164)); await page.wait_for_timeout(350)
            print('tap a sign:', await page.evaluate('window.__TS2.V.note && window.__TS2.V.note.kick')); await shot(page, 'a3-sign')
            await page.mouse.click(*at(L, 8 + 3 * 53.5 + 25, 400)); await page.wait_for_timeout(350)
            print('tap a lancet:', await page.evaluate('window.__TS2.V.note && window.__TS2.V.note.kick')); await shot(page, 'a4-element')
            await page.mouse.click(*at(L, 140, 164)); await page.wait_for_timeout(350)
            print('tap the moon:', await page.evaluate('window.__TS2.V.note && window.__TS2.V.note.kick'))
            # swipe to the next window: it is dark until the mood is given
            x0, y0 = at(L, 200, 300)
            await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(x0 - 60, y0, steps=4); await page.mouse.move(x0 - 150, y0 + 4, steps=6); await page.mouse.up(); await page.wait_for_timeout(900)
            print('after swipe: at', await page.evaluate('window.__TS2.V.to'), 'open', await page.evaluate('window.__TS2.D.open')); await shot(page, 'a5-sealed')
            await page.mouse.click(*at(L, 140, 164)); await page.wait_for_timeout(900)
            print('tap the dark window: mood up', await page.evaluate('!!window.__TS2.V.mood')); await shot(page, 'a6-mood')
            await page.mouse.move(L['cx'], L['h'] * 0.44); await page.mouse.down(); await page.mouse.move(L['cx'] - 50, L['h'] * 0.44, steps=4); await page.mouse.move(L['cx'] - 108, L['h'] * 0.44, steps=6); await page.mouse.up(); await page.wait_for_timeout(900)
            print('mood after one swipe:', await page.evaluate('window.__TS2.V.mood.to')); await shot(page, 'a7-mood-next')
            await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(800); await shot(page, 'a8-mood-celebrating')
            await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(800); await shot(page, 'a9-mood-restless')
            await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.wait_for_timeout(700)
            ok = await page.evaluate('(() => { const b = window.__TS2.layout().mood.ok; return [b.x + b.w / 2, b.y + b.h / 2]; })()')
            await page.mouse.click(ok[0], ok[1]); await page.wait_for_timeout(450); await shot(page, 'b1-lighting')
            await page.wait_for_timeout(2600)
            print('opened:', await page.evaluate('JSON.stringify(window.__TS2.S.opened)'), 'at', await page.evaluate('window.__TS2.V.to')); await shot(page, 'b2-go')
            await page.mouse.click(*at(L, 140, 164)); await page.wait_for_timeout(350); await shot(page, 'b3-go-why')
            await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(2600); await shot(page, 'b4-eat')
            await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(2600); await shot(page, 'b5-drink')
            await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.wait_for_timeout(900)
            # another hour
            await page.mouse.click(L['cx'], L['h'] - 30 * L['u']); await page.wait_for_timeout(700)
            print('handle: hour', await page.evaluate('window.__TS2.V.hour'), 'peekTo', await page.evaluate('window.__TS2.V.peekTo')); await shot(page, 'c1-hour')
            x0, y0 = at(L, 140, 250)
            await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(x0 + 60, y0, steps=5); await page.mouse.move(x0 + 170, y0, steps=8); await page.mouse.up(); await page.wait_for_timeout(500)
            print('after drag: hour', round(await page.evaluate('window.__TS2.V.hour'), 2)); await shot(page, 'c2-hour-late')
            await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(x0 - 100, y0, steps=5); await page.mouse.move(x0 - 290, y0, steps=10); await page.mouse.up(); await page.wait_for_timeout(500); await shot(page, 'c3-hour-morning')
            await page.click('#nowBtn'); await page.wait_for_timeout(1500)
            print('back to now: hour', await page.evaluate('window.__TS2.V.hour')); await shot(page, 'c4-back')
            await ctx.close()
        if not only or 'looks' in only:
            for name, birth, iso, half, part in [('fire-on-metal-night', '1998-08-07', '2026-11-12T21:00:00', 'night', 'dinner'), ('water-on-wood-day', '1998-08-03', '2026-11-16T10:00:00', 'day', 'morning'), ('earth-on-fire-night', '1998-08-09', '2026-11-18T23:30:00', 'night', 'late'),
                                                 ('metal-on-water-noon', '1998-08-01', '2026-11-14T12:30:00', 'day', 'lunch'), ('wood-on-earth-dusk', '1998-08-05', '2026-11-20T16:40:00', 'day', 'afternoon')]:
                ctx, page = await page_for(iso, store(iso[:10], half, part, 'celebrating', birth))
                await shot(page, 'p-' + name + '-0')
                for i in (1, 2, 3):
                    await page.evaluate('window.__TS2.goTo(%d)' % i); await page.wait_for_timeout(2700); await shot(page, 'p-%s-%d' % (name, i))
                await ctx.close()
        if not only or 'langs' in only:
            for lang in ('zh', 'en'):
                ctx, page = await page_for('2026-11-16T14:20:00', store('2026-11-16', 'day', 'afternoon', 'tired', '1998-08-07', lang), locale='zh-CN' if lang == 'zh' else 'en-US')
                await shot(page, 'l-%s-0' % lang); await page.evaluate('window.__TS2.goTo(2)'); await page.wait_for_timeout(2700); await shot(page, 'l-%s-2' % lang)
                await page.evaluate('window.__TS2.S.opened = null; window.__TS2.compute(); window.__TS2.sync(); window.__TS2.askMood()'); await page.wait_for_timeout(900); await shot(page, 'l-%s-mood' % lang)
                await ctx.close()
        if not only or 'extras' in only:
            for name, w, h in (('small', 360, 640), ('tall', 430, 932), ('desktop', 1280, 800), ('tablet', 820, 1180)):
                ctx, page = await page_for('2026-11-16T14:20:00', store('2026-11-16', 'day', 'afternoon', 'great'), w=w, h=h, dsf=1 if w > 500 else 2)
                await shot(page, 'x-%s-0' % name); await page.evaluate('window.__TS2.goTo(1)'); await page.wait_for_timeout(2700); await shot(page, 'x-%s-1' % name)
                await ctx.close()
            ctx, page = await page_for('2026-11-16T14:20:00', store('2026-11-16', 'day', 'afternoon', 'great'), reduced=True, wait=1500)
            await shot(page, 'x-reduced'); print('reduced motion: ign', await page.evaluate('JSON.stringify(window.__TS2.V.ign)'))
            await page.click('#setBtn'); await page.wait_for_timeout(400); await shot(page, 'x-settings')
            await page.click('#lang .chip:nth-child(3)'); await page.wait_for_timeout(300); print('lang now', await page.evaluate('window.__TS2.S.lang'), '| title:', await page.inner_text('#setTitle'))
            await page.click('#reseal'); await page.wait_for_timeout(500); print('after reseal: open', await page.evaluate('window.__TS2.D.open'), '| toast:', await page.inner_text('#toast'))
            await page.evaluate('window.__TS2.goTo(1)'); await page.wait_for_timeout(600); await shot(page, 'x-resealed')
            await page.reload(); await page.wait_for_function('window.__TS2 && window.__TS2.layout()'); print('after reload: lang', await page.evaluate('window.__TS2.S.lang'), 'birth', await page.evaluate('window.__TS2.S.birth'))
            await ctx.close()
            ctx, page = await page_for('2026-11-16T14:20:00', store('2026-11-16', 'day', 'afternoon', 'great'))
            await page.evaluate('window.__TS2.goTo(2)'); await page.wait_for_timeout(2700)
            await page.click('#saveBtn'); await page.wait_for_timeout(300); await page.click('#savePng'); await page.wait_for_selector('#preview img', timeout=20000); await page.wait_for_timeout(300)
            src = await page.evaluate('''async () => { const im = document.querySelector('#preview img'); if (!im) return null; const b = await (await fetch(im.src)).blob(); const r = new FileReader(); return await new Promise(res => { r.onload = () => res(r.result); r.readAsDataURL(b); }); }''')
            if src: (OUT / 'x-export.png').write_bytes(base64.b64decode(src.split(',')[1])); print('png bytes', len(base64.b64decode(src.split(',')[1])), '|', await page.inner_text('#saveStatus'))
            await page.click('#saveGif')
            try:
                await page.wait_for_function('''!document.querySelector('#saveGif').disabled && document.querySelector('#saveStatus').textContent.indexOf('/') < 0 && document.querySelector('#saveStatus').textContent.indexOf('Frame') < 0''', timeout=60000)
            except Exception as e: print('gif wait', e)
            src = await page.evaluate('''async () => { const im = document.querySelector('#preview img'); if (!im) return null; const b = await (await fetch(im.src)).blob(); const r = new FileReader(); return await new Promise(res => { r.onload = () => res(r.result); r.readAsDataURL(b); }); }''')
            if src and 'gif' in src[:30]: (OUT / 'x-export.gif').write_bytes(base64.b64decode(src.split(',')[1])); print('gif bytes', len(base64.b64decode(src.split(',')[1])), '|', await page.inner_text('#saveStatus'))
            else: print('gif:', await page.inner_text('#saveStatus'))
            await ctx.close()
        await browser.close()
        print('console issues:', len(errors)); [print('  ', e[:300]) for e in errors[:12]]
asyncio.run(main())
