#!/usr/bin/env python3
"""Picture-first card checks. Usage: python3 test/v4.py [flow] [looks] [langs] [extras]"""
import asyncio, base64, json, pathlib, sys
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots5'; OUT.mkdir(exist_ok=True)
URL = (ROOT / 'dist' / 'index.html').as_uri()
def opened(key, half, part, mood='great', birth='1998-08-15', lang='both', gender='f'):
    return {'lang': lang, 'birth': birth, 'gender': gender, 'R': {}, 'opened': {'key': key, 'half': half, 'mood': mood, 'part': part} if key else None, 'chartOffset': 0, 'chart': '', 'hinted': True, 'hintedBack': True}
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
            seed = "window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); %s }" % (iso, ("localStorage.setItem('todays-sign-v3', %s);" % json.dumps(json.dumps(store))) if store else "localStorage.clear();")
            await page.add_init_script(seed)
            await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout()')
            await page.evaluate('document.fonts.ready'); await page.wait_for_timeout(3400)
            return ctx, page
        async def shot(page, name): await page.screenshot(path=str(OUT / (name + '.png')))
        async def lay(page): return await page.evaluate('(() => { const l = window.__TS2.layout(); return {cx: l.cx, cardX: l.cardX, cardY: l.cardY, cardH: l.cardH, cardW: l.cardW, wheelX: l.wheelX, wheelY: l.wheelY, Rw: l.Rw, elX: l.elX, elY: l.elY, Re: l.Re, h: l.h, w: l.w, c: l.c, capTop: l.capTop, capH: l.capH}; })()')
        if not only or 'flow' in only:
            ctx, page = await page_for('2026-11-16T14:20:00')
            await shot(page, 'a1-first-run')
            L = await lay(page); print('layout', {k: round(v, 1) for k, v in L.items()})
            await page.mouse.click(L['cx'] - L['cardW'] * 0.3, L['cardY'] + L['cardH'] * 0.93); await page.wait_for_timeout(400)
            print('first tap opens:', await page.evaluate('window.__TS2.V.sheet'))
            await page.fill('#birth', '1998-08-07'); await page.click('#gender .chip:nth-child(1)'); await page.click('#meDone'); await page.wait_for_timeout(3300)
            await shot(page, 'a2-front')
            await page.mouse.click(L['cx'] - L['cardW'] * 0.3, L['cardY'] + L['cardH'] * 0.93); await page.wait_for_timeout(500)
            print('second tap opens:', await page.evaluate('window.__TS2.V.sheet')); await shot(page, 'a3-mood')
            await page.click('#moods .chip:nth-child(1)'); await page.wait_for_timeout(1900)
            await shot(page, 'a4-back')
            sx, sy = L['cardX'] + 248 * L['c'], L['cardY'] + 322 * L['c']
            await page.mouse.click(sx, sy); await page.wait_for_timeout(400)
            print('picked row:', await page.evaluate('window.__TS2.V.selRow'), 'flip', await page.evaluate('window.__TS2.V.flip')); await shot(page, 'a5-back-third')
            await page.mouse.click(sx, sy); await page.wait_for_timeout(1300)
            print('tap the picked picture again -> flip', await page.evaluate('window.__TS2.V.flip'))
            await page.mouse.click(L['wheelX'] + L['Rw'] * 0.9, L['wheelY'] + L['Rw'] * 0.05); await page.wait_for_timeout(500)
            print('sign picked:', await page.evaluate('window.__TS2.V.selSign'), await page.evaluate('window.__TS2.V.note && window.__TS2.V.note.kick')); await shot(page, 'a6-sign-note')
            await page.mouse.click(L['elX'], L['elY'] - L['Re']); await page.wait_for_timeout(400); print('element picked:', await page.evaluate('window.__TS2.V.note && window.__TS2.V.note.kick'))
            # the sky: pull up from the bottom, drag to move the hour, come back
            await page.mouse.move(L['cx'], L['h'] - 30); await page.mouse.down(); await page.mouse.move(L['cx'], L['h'] - 190, steps=8); await page.mouse.up(); await page.wait_for_timeout(900)
            print('after pull: peekTo', await page.evaluate('window.__TS2.V.peekTo'), 'hour', await page.evaluate('window.__TS2.V.hour.toFixed(2)'), 'now button hidden', await page.evaluate('document.getElementById("nowBtn").hidden'))
            await shot(page, 'a7-sky-up')
            await page.mouse.move(L['cx'] - 120, L['h'] - 90); await page.mouse.down(); await page.mouse.move(L['cx'] + 150, L['h'] - 90, steps=10); await page.mouse.up(); await page.wait_for_timeout(500)
            print('after drag right: hour', await page.evaluate('window.__TS2.V.hour.toFixed(2)')); await shot(page, 'a8-sky-later')
            await page.mouse.move(L['cx'] - 150, L['h'] - 90); await page.mouse.down(); await page.mouse.move(L['cx'] + 150, L['h'] - 90, steps=10); await page.mouse.up(); await page.wait_for_timeout(500)
            await shot(page, 'a9-sky-night')
            await page.click('#nowBtn'); await page.wait_for_timeout(1600)
            print('after back to now: peek', await page.evaluate('window.__TS2.V.peek'), 'hour', await page.evaluate('window.__TS2.V.hour'), 'card still open', await page.evaluate('window.__TS2.D.open'))
            await shot(page, 'a10-back-to-now')
            print('aria:', (await page.evaluate('document.getElementById("sky").getAttribute("aria-label")'))[:300])
            await ctx.close()
        if not only or 'looks' in only:
            for name, iso, half, part, birth, back in [('p1-water-on-wood-front', '2026-11-16T14:20:00', 'day', 'afternoon', '1998-08-03', False), ('p2-water-on-wood-back', '2026-11-16T14:20:00', 'day', 'afternoon', '1998-08-03', True),
                                                      ('p3-fire-on-metal-night-back', '2026-11-12T21:00:00', 'night', 'dinner', '1998-08-07', True), ('p4-earth-on-fire-morning-back', '2026-11-18T09:30:00', 'day', 'morning', '1998-08-09', True),
                                                      ('p5-metal-late-back', '2026-11-14T23:40:00', 'night', 'late', '1998-08-01', True), ('p6-wood-lunch-back', '2026-11-20T12:20:00', 'day', 'lunch', '1998-08-05', True),
                                                      ('p7-tired-night-back', '2026-11-21T21:00:00', 'night', 'dinner', '1995-06-15', True), ('p8-fire-front-night', '2026-11-24T21:30:00', 'night', 'dinner', '1998-08-07', False)]:
                ctx, page = await page_for(iso, opened(iso[:10], half, part, birth=birth, mood='tired' if 'tired' in name else 'great'))
                if back: await page.evaluate('window.__TS2.flipTo(1)'); await page.wait_for_timeout(1300)
                await shot(page, name); await ctx.close()
        if not only or 'langs' in only:
            for lang in ('zh', 'en'):
                ctx, page = await page_for('2026-11-12T20:15:00', opened('2026-11-12', 'night', 'dinner', lang=lang, birth='1995-06-15'), locale='en-US' if lang == 'en' else 'zh-CN')
                await shot(page, 'c-' + lang + '-front'); await page.evaluate('window.__TS2.flipTo(1)'); await page.wait_for_timeout(1300); await shot(page, 'c-' + lang + '-back'); await ctx.close()
            ctx, page = await page_for('2026-11-12T20:15:00', opened('2026-11-12', 'night', 'dinner', birth='1995-06-15'), locale='en-US')
            await page.evaluate('window.__TS2.flipTo(1)'); await page.wait_for_timeout(1300)
            data = await page.evaluate("window.__TS2.still(1080, 1920, 0.6).canvas.toDataURL('image/png')")
            (OUT / 'c-export-back.png').write_bytes(base64.b64decode(data.split(',')[1])); await ctx.close()
            ctx, page = await page_for('2026-11-16T13:00:00', opened('2026-11-16', 'day', 'lunch', birth='1995-06-15'), w=1280, h=800, dsf=1, locale='en-US')
            await page.evaluate('window.__TS2.flipTo(1)'); await page.wait_for_timeout(1300); await shot(page, 'c-desktop-back'); await ctx.close()
            ctx, page = await page_for('2026-11-12T21:00:00', opened('2026-11-12', 'night', 'dinner'), w=375, h=667)
            await shot(page, 'c-small-front'); await ctx.close()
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
            await page.click('#lang .chip:nth-child(3)'); await page.wait_for_timeout(300); print('lang now', await page.evaluate('window.__TS2.S.lang'), '| title:', await page.inner_text('#setTitle'))
            await page.click('#lang .chip:nth-child(1)'); await page.click('#reseal'); await page.wait_for_timeout(500)
            print('after "ask again": open', await page.evaluate('window.__TS2.D.open'), 'flip', await page.evaluate('window.__TS2.V.flip'), 'toast:', await page.inner_text('#toast'))
            await page.focus('#flipBtn'); await page.keyboard.press('Enter'); await page.wait_for_timeout(300)
            print('keyboard on the card opens:', await page.evaluate('window.__TS2.V.sheet')); await page.keyboard.press('Escape')
            await page.focus('#skyBtn'); await page.keyboard.press('Enter'); await page.wait_for_timeout(700); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight')
            print('keyboard sky: peekTo', await page.evaluate('window.__TS2.V.peekTo'), 'hour', await page.evaluate('window.__TS2.V.hour.toFixed(2)'))
            await page.keyboard.press('Escape'); await page.wait_for_timeout(1500); print('escape: peekTo', await page.evaluate('window.__TS2.V.peekTo'), 'hour', await page.evaluate('window.__TS2.V.hour'))
            await page.reload(); await page.wait_for_function('window.__TS2 && window.__TS2.layout()'); await page.wait_for_timeout(400)
            print('after reload: lang', await page.evaluate('window.__TS2.S.lang'), 'birth kept', await page.evaluate('window.__TS2.S.birth'))
            await ctx.close()
        await browser.close()
        print('console issues:', len(errors)); [print('  ', e) for e in errors[:12]]
asyncio.run(main())
