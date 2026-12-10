#!/usr/bin/env python3
"""Tarot-card page checks. Usage: python3 test/v3.py [flow] [hours] [en] [extras]"""
import asyncio, base64, json, pathlib, sys
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots3'; OUT.mkdir(exist_ok=True)
URL = (ROOT / 'dist' / 'index.html').as_uri()
def opened(key, half, part, mood='great', birth='1998-08-15', lang='zh', gender='f'):
    return {'lang': lang, 'birth': birth, 'gender': gender, 'R': {}, 'opened': {'key': key, 'half': half, 'mood': mood, 'part': part} if key else None, 'chartOffset': 0, 'chart': '', 'hinted': True}
async def main():
    only = sys.argv[1:]
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errors = []
        async def page_for(iso, store=None, w=390, h=844, dsf=2, locale='zh-CN', tz='America/New_York', downloads=False):
            ctx = await browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, timezone_id=tz, locale=locale, accept_downloads=downloads)
            page = await ctx.new_page()
            page.on('console', lambda m: errors.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
            seed = "window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); %s }" % (iso, ("localStorage.setItem('todays-sign-v2', %s);" % json.dumps(json.dumps(store))) if store else "localStorage.clear();")
            await page.add_init_script(seed)
            await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout()')
            await page.evaluate('document.fonts.ready'); await page.wait_for_timeout(3300)
            return ctx, page
        async def shot(page, name): await page.screenshot(path=str(OUT / (name + '.png')))
        async def lay(page): return await page.evaluate('(() => { const l = window.__TS2.layout(); return {cx: l.cx, cardY: l.cardY, cardH: l.cardH, cardW: l.cardW, wheelY: l.wheelY, Rw: l.Rw, elY: l.elY, Re: l.Re, h: l.h}; })()')
        if not only or 'flow' in only:
            ctx, page = await page_for('2026-11-12T23:31:00')
            await shot(page, 'a1-first-run')
            L = await lay(page); print('layout', L)
            await page.mouse.click(L['cx'], L['cardY'] + L['cardH'] * 0.8); await page.wait_for_timeout(400)
            print('sheet after first tap:', await page.evaluate('window.__TS2.V.sheet'))
            await page.fill('#birth', '1998-08-15'); await page.click('#gender .chip:nth-child(1)'); await page.click('#meDone'); await page.wait_for_timeout(3200)
            await shot(page, 'a2-front-reading')
            await page.mouse.click(L['cx'], L['cardY'] + L['cardH'] * 0.8); await page.wait_for_timeout(500)
            print('sheet after second tap:', await page.evaluate('window.__TS2.V.sheet'))
            await shot(page, 'a3-mood')
            await page.click('#moods .chip:nth-child(1)'); await page.wait_for_timeout(430)
            await shot(page, 'a4-mid-flip'); await page.wait_for_timeout(1300)
            await shot(page, 'a5-back')
            await page.mouse.click(L['cx'], L['cardY'] + L['cardH'] * 0.5); await page.wait_for_timeout(1300)
            print('flip after tapping the back:', await page.evaluate('window.__TS2.V.flip'))
            await page.mouse.click(L['cx'] + L['Rw'] * 0.86, L['wheelY']); await page.wait_for_timeout(500)
            await shot(page, 'a6-sign-note'); print('toast:', (await page.inner_text('#toast')).replace('\n', ' / '))
            await page.mouse.click(L['cx'], L['elY'] - L['Re']); await page.wait_for_timeout(500)
            print('toast:', (await page.inner_text('#toast')).replace('\n', ' / '))
            await page.mouse.click(L['cx'], L['h'] - 24); await page.wait_for_timeout(500)
            print('toast:', (await page.inner_text('#toast')).replace('\n', ' / '))
            await page.mouse.move(L['cx'] + L['Rw'] * 0.86, L['wheelY']); await page.mouse.down(); await page.mouse.move(L['cx'] + L['Rw'] * 0.6, L['wheelY'] + L['Rw'] * 0.6, steps=8); await page.mouse.up(); await page.wait_for_timeout(600)
            print('rot after drag', await page.evaluate('window.__TS2.V.rot.toFixed(2)'), '| aria:', (await page.evaluate('document.getElementById("sky").getAttribute("aria-label")'))[:260])
            await page.reload(); await page.wait_for_function('window.__TS2 && window.__TS2.layout()'); await page.wait_for_timeout(500)
            print('after reload: open', await page.evaluate('window.__TS2.D.open'), 'flip', await page.evaluate('window.__TS2.V.flip'))
            await ctx.close()
        if not only or 'hours' in only:
            for name, iso, half, part, birth, back in [('p1-fire-on-metal-day', '2026-11-12T21:00:00', 'night', 'dinner', '1998-08-07', False), ('p2-water-on-wood-day', '2026-11-16T12:10:00', 'day', 'lunch', '1998-08-03', False),
                                                      ('p3-earth-on-fire-day', '2026-11-18T16:36:00', 'day', 'afternoon', '1998-08-09', False), ('p4-metal-on-water-day', '2026-11-14T06:42:00', 'day', 'morning', '1998-08-01', False),
                                                      ('p5-wood-on-earth-day', '2026-11-20T09:30:00', 'day', 'morning', '1998-08-05', False), ('p6-back-noon', '2026-11-16T12:10:00', 'day', 'lunch', '1998-08-03', True),
                                                      ('p7-back-fullmoon', '2026-11-24T21:30:00', 'night', 'dinner', '1998-08-07', True), ('p8-fire-fullmoon', '2026-11-24T21:30:00', 'night', 'dinner', '1998-08-07', False)]:
                ctx, page = await page_for(iso, opened(iso[:10], half, part, birth=birth))
                if back: await page.evaluate('window.__TS2.flipTo(1)'); await page.wait_for_timeout(1300)
                await shot(page, name); await ctx.close()
        if not only or 'en' in only:
            ctx, page = await page_for('2026-11-12T20:15:00', opened('2026-11-12', 'night', 'dinner', lang='en', birth='1995-06-15'), locale='en-US')
            await shot(page, 'c1-en-front')
            await page.evaluate('window.__TS2.flipTo(1)'); await page.wait_for_timeout(1300)
            await shot(page, 'c2-en-back')
            data = await page.evaluate("window.__TS2.still(1080, 1920, 0.6).canvas.toDataURL('image/png')")
            (OUT / 'c3-export-back.png').write_bytes(base64.b64decode(data.split(',')[1]))
            await ctx.close()
            ctx, page = await page_for('2026-11-12T13:00:00', opened('2026-11-12', 'day', 'lunch', lang='en', birth='1995-06-15'), w=1280, h=800, dsf=1, locale='en-US')
            await shot(page, 'c4-desktop-day'); await ctx.close()
            ctx, page = await page_for('2026-11-12T21:00:00', opened('2026-11-12', 'night', 'dinner'), w=375, h=667)
            await shot(page, 'c5-small-night'); await ctx.close()
        if not only or 'extras' in only:
            ctx, page = await page_for('2026-11-24T21:30:00', opened('2026-11-24', 'night', 'dinner'), downloads=True)
            await page.click('#saveBtn'); await page.wait_for_timeout(300)
            async with page.expect_download(timeout=20000) as dl: await page.click('#savePng')
            d = await dl.value; await d.save_as(str(OUT / 'd1-export-front.png')); print('png', d.suggested_filename, (OUT / 'd1-export-front.png').stat().st_size, '|', await page.inner_text('#saveStatus'))
            await page.keyboard.press('Escape'); await page.evaluate('window.__TS2.flipTo(1)'); await page.wait_for_timeout(1200)
            await page.click('#saveBtn')
            async with page.expect_download(timeout=120000) as dl: await page.click('#saveGif')
            d = await dl.value; await d.save_as(str(OUT / 'd2-export-back.gif')); print('gif', d.suggested_filename, (OUT / 'd2-export-back.gif').stat().st_size, '|', await page.inner_text('#saveStatus'))
            await page.keyboard.press('Escape')
            await page.click('#setBtn'); await page.wait_for_timeout(300); await shot(page, 'd3-settings')
            await page.evaluate("(() => { const r = document.getElementById('skyHour'); r.value = 7.4; r.dispatchEvent(new Event('input', {bubbles: true})); })()")
            await page.click('#reseal'); await page.wait_for_timeout(500)
            print('after "ask again": open', await page.evaluate('window.__TS2.D.open'), 'flip', await page.evaluate('window.__TS2.V.flip'), 'toast:', await page.inner_text('#toast'))
            await page.focus('#flipBtn'); await page.keyboard.press('Enter'); await page.wait_for_timeout(300)
            print('keyboard on the card opens:', await page.evaluate('window.__TS2.V.sheet'))
            await ctx.close()
        await browser.close()
        print('console issues:', len(errors)); [print('  ', e) for e in errors[:12]]
asyncio.run(main())
