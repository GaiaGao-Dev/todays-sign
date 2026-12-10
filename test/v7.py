#!/usr/bin/env python3
"""The four cards: browser checks. Usage: python3 test/v7.py [intro] [flow] [looks] [langs] [extras]"""
import asyncio, base64, json, pathlib, sys
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots7'; OUT.mkdir(exist_ok=True)
URL = (ROOT / 'dist' / 'index.html').as_uri()
SAMPLE = '1995-06-15'
def store(key=None, half='day', part='lunch', mood='calm', birth=SAMPLE, lang='both', gender='f', hints=True):
    return {'lang': lang, 'birth': birth, 'gender': gender, 'R': {}, 'opened': {'key': key, 'half': half, 'mood': mood, 'part': part} if key else None, 'hintSwipe': hints, 'hintPic': hints}
async def main():
    only = sys.argv[1:]
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errors = []
        async def page_for(iso, st=None, w=390, h=844, dsf=2, locale='zh-CN', tz='America/New_York', wait=4200, reduced=False):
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
        async def lay(page): return await page.evaluate('(() => { const l = window.__TS2.layout(); return {cx: l.cx, cardX: l.cardX, cardY: l.cardY, cardW: l.cardW, cardH: l.cardH, s: l.s, u: l.u, step: l.step, capTop: l.capTop, h: l.h, w: l.w}; })()')
        def at(L, fx, fy): return (L['cardX'] + fx * L['cardW'], L['cardY'] + fy * L['cardW'])  # a point on the front card, in fractions of its width
        V = 'window.__TS2.V'
        if not only or 'intro' in only:
            ctx, page = await page_for('2026-11-18T13:00:00', store(), wait=0)
            for i, ms in enumerate([500, 350, 350, 350, 400, 500, 700, 1400]):
                await page.wait_for_timeout(ms); await shot(page, 'i%d' % i)
            fps = await page.evaluate('''() => new Promise(res => { let n = 0, t0 = performance.now(); function f() { if (++n < 60) requestAnimationFrame(f); else res((performance.now() - t0) / n); } requestAnimationFrame(f); })''')
            print('frame interval ms', round(fps, 1)); await ctx.close()
        if not only or 'flow' in only:
            ctx, page = await page_for('2026-11-18T13:00:00')
            await shot(page, 'a1-first-run'); L = await lay(page); print('layout', {k: round(v, 1) for k, v in L.items()})
            await page.mouse.click(*at(L, 0.5, 0.68)); await page.wait_for_timeout(400)
            print('first tap opens:', await page.evaluate(V + '.sheet'))
            await page.fill('#birth', SAMPLE); await page.click('#gender .chip:nth-child(1)'); await page.click('#meDone'); await page.wait_for_timeout(4200)
            await shot(page, 'a2-chart')
            await page.mouse.click(*at(L, 0.4937 - 0.38, 0.6826)); await page.wait_for_timeout(350)
            print('tap a sign:', await page.evaluate(V + '.note && ' + V + '.note.kick')); await shot(page, 'a3-sign')
            await page.mouse.click(*at(L, 0.505 + 0.094, 1.226)); await page.wait_for_timeout(350)
            print('tap a charm:', await page.evaluate(V + '.note && ' + V + '.note.kick')); await shot(page, 'a4-element')
            await page.mouse.click(*at(L, 0.55, 0.62)); await page.wait_for_timeout(350)
            print('tap the middle:', await page.evaluate(V + '.note && ' + V + '.note.kick'))
            x0, y0 = at(L, 0.7, 0.9)
            await page.mouse.move(x0, y0); await page.mouse.down(); await page.mouse.move(x0 - 60, y0, steps=4); await page.mouse.move(x0 - 150, y0 + 4, steps=6); await page.mouse.up(); await page.wait_for_timeout(900)
            print('after swipe: at', await page.evaluate(V + '.to'), 'open', await page.evaluate('window.__TS2.D.open')); await shot(page, 'a5-sealed')
            await page.mouse.click(*at(L, 0.5, 0.68)); await page.wait_for_timeout(900)
            print('tap the face-down card: mood up', await page.evaluate('!!' + V + '.mood')); await shot(page, 'a6-mood')
            await page.mouse.move(L['cx'], L['h'] * 0.44); await page.mouse.down(); await page.mouse.move(L['cx'] - 50, L['h'] * 0.44, steps=4); await page.mouse.move(L['cx'] - 108, L['h'] * 0.44, steps=6); await page.mouse.up(); await page.wait_for_timeout(900)
            print('mood after one swipe:', await page.evaluate(V + '.mood.to')); await shot(page, 'a7-mood-next')
            await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(800); await shot(page, 'a8-mood-celebrating')
            await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.wait_for_timeout(800)
            print('mood back at:', await page.evaluate(V + '.mood.to'))
            ok = await page.evaluate('(() => { const b = window.__TS2.layout().mood.ok; return [b.x + b.w / 2, b.y + b.h / 2]; })()')
            await page.mouse.click(ok[0], ok[1])
            for i, ms in enumerate([350, 250, 250, 300, 600]):
                await page.wait_for_timeout(ms); await shot(page, 'b1-turn%d' % i)
            await page.wait_for_timeout(2400)
            print('opened:', await page.evaluate('JSON.stringify(window.__TS2.S.opened)'), 'at', await page.evaluate(V + '.to'), 'picks', await page.evaluate('JSON.stringify(window.__TS2.D.picks.map(p => p && p.item.id))'))
            await shot(page, 'b2-go')
            await page.mouse.click(*at(L, 0.5, 0.68)); await page.wait_for_timeout(400); print('tap the picture: why', await page.evaluate('JSON.stringify(' + V + '.why)')); await shot(page, 'b3-why')
            await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(600); await shot(page, 'b4-eat-turning'); await page.wait_for_timeout(2400); await shot(page, 'b5-eat')
            await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(3000); await shot(page, 'b6-drink')
            await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); await page.wait_for_timeout(1300); await shot(page, 'b7-back-to-chart')
            # pull the hour up from the bottom, drag it, let it go
            await page.mouse.move(L['cx'], L['h'] - 30); await page.mouse.down(); await page.mouse.move(L['cx'], L['h'] - 80, steps=4); await page.mouse.move(L['cx'], L['h'] - 190, steps=6); await page.mouse.up(); await page.wait_for_timeout(900)
            print('pulled up: peek', await page.evaluate(V + '.peekTo'), 'hour', round(await page.evaluate(V + '.hour'), 2)); await shot(page, 'c1-hour')
            y = L['capTop'] + 60
            await page.mouse.move(L['cx'], y); await page.mouse.down(); await page.mouse.move(L['cx'] + 60, y, steps=4); await page.mouse.move(L['cx'] + 150, y, steps=8); await page.mouse.up(); await page.wait_for_timeout(700)
            print('dragged: hour', round(await page.evaluate(V + '.hour'), 2)); await shot(page, 'c2-evening')
            await page.mouse.move(L['cx'], y); await page.mouse.down(); await page.mouse.move(L['cx'] + 60, y, steps=4); await page.mouse.move(L['cx'] + 160, y, steps=8); await page.mouse.up(); await page.wait_for_timeout(700)
            print('dragged: hour', round(await page.evaluate(V + '.hour'), 2)); await shot(page, 'c3-night')
            await page.click('#nowBtn'); await page.wait_for_timeout(1500); print('back to now: hour', await page.evaluate(V + '.hour'), 'peek', await page.evaluate(V + '.peekTo')); await shot(page, 'c4-now')
            await page.reload(); await page.wait_for_function('window.__TS2 && window.__TS2.layout()'); await page.wait_for_timeout(4200)
            print('after reload: open', await page.evaluate('window.__TS2.D.open'), 'birth', await page.evaluate('window.__TS2.S.birth')); await shot(page, 'c5-reload')
            await ctx.close()
        if not only or 'looks' in only:
            for name, birth, iso, mood, part, half in [('fire-person', '1996-07-02', '2026-11-19T19:30:00', 'celebrating', 'dinner', 'night'), ('wood-person', '1990-03-21', '2026-11-20T09:10:00', 'tired', 'morning', 'day'), ('earth-person', '1988-10-10', '2026-11-21T23:40:00', 'low', 'late', 'night'), ('metal-person', '1992-09-05', '2026-11-22T15:00:00', 'restless', 'afternoon', 'day')]:
                ctx, page = await page_for(iso, store(iso[:10], half, part, mood, birth=birth), wait=4300)
                el = await page.evaluate('[window.__TS2.D.youEl, window.__TS2.D.todayEl, window.__TS2.D.open, JSON.stringify(window.__TS2.D.picks.map(p => p && p.item.id))]'); print(name, 'you/today/open/picks', el)
                await shot(page, 'd-%s-0' % name)
                for i in (1, 2, 3):
                    await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(2300); await shot(page, 'd-%s-%d' % (name, i))
                await ctx.close()
        if not only or 'langs' in only:
            for lang in ('zh', 'en'):
                ctx, page = await page_for('2026-11-18T13:00:00', store('2026-11-18', lang=lang), locale='zh-CN' if lang == 'zh' else 'en-US', wait=4300)
                await shot(page, 'e-%s-0' % lang); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(2600); await shot(page, 'e-%s-2' % lang)
                await page.click('#setBtn'); await page.wait_for_timeout(500); await shot(page, 'e-%s-settings' % lang); await ctx.close()
        if not only or 'extras' in only:
            for name, w, h, dsf in [('small', 360, 640, 2), ('tablet', 820, 1180, 2), ('desktop', 1440, 900, 1), ('wide-short', 900, 520, 1)]:
                ctx, page = await page_for('2026-11-18T13:00:00', store('2026-11-18'), w=w, h=h, dsf=dsf, wait=4300)
                await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(2600); await shot(page, 'f-%s' % name); await ctx.close()
            ctx, page = await page_for('2026-11-18T13:00:00', store('2026-11-18'), wait=1200, reduced=True)
            await shot(page, 'f-reduced'); await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(700); await shot(page, 'f-reduced-1'); await ctx.close()
            ctx, page = await page_for('2026-11-18T13:00:00', store('2026-11-18'), wait=4300)
            await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.wait_for_timeout(2600)
            await page.click('#saveBtn'); await page.wait_for_timeout(400); await page.click('#savePng')
            try:
                await page.wait_for_selector('#preview img', timeout=15000)
                data = await page.evaluate('''async () => { const r = await fetch(document.querySelector('#preview img').src); const b = await r.blob(); return await new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); }); }''')
                (OUT / 'g-export.png').write_bytes(base64.b64decode(data.split(',')[1])); print('png export bytes', len(data) * 3 // 4, 'status:', await page.evaluate("document.getElementById('saveStatus').textContent"))
            except Exception as e: print('png export failed', e)
            await ctx.close()
        await browser.close()
        print('console errors:', len(errors)); [print('  ', e[:300]) for e in errors[:12]]
asyncio.run(main())
