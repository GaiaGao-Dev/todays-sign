#!/usr/bin/env python3
"""v2 page checks: the sky at several hours, the seal, the flip, export."""
import asyncio, base64, json, pathlib, sys
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots2'; OUT.mkdir(exist_ok=True)
URL = (ROOT / 'dist' / 'index.html').as_uri()
def init(iso, store=None):
    s = "window.__TS_NOW = new Date('%s').getTime();" % iso
    if store is None: s += "try { localStorage.clear(); } catch (e) {}"
    else: s += "try { localStorage.setItem('todays-sign-v2', %s); } catch (e) {}" % json.dumps(json.dumps(store))
    return s
async def main():
    only = sys.argv[1:] 
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errors = []
        async def page_for(iso, store=None, w=390, h=844, dsf=2, locale='zh-CN', tz='America/New_York'):
            ctx = await browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, timezone_id=tz, locale=locale, has_touch=False)
            page = await ctx.new_page()
            page.on('console', lambda m: errors.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
            await page.add_init_script(init(iso, store))
            await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout()')
            await page.evaluate('document.fonts.ready'); await page.wait_for_timeout(3200)
            return ctx, page
        def opened(key, half, part, mood='great', birth='1998-08-15', lang='zh', gender='f'):
            return {'lang': lang, 'birth': birth, 'gender': gender, 'R': {}, 'opened': {'key': key, 'half': half, 'mood': mood, 'part': part}, 'chartOffset': 0, 'chart': '', 'hinted': True}
        async def shot(page, name): await page.screenshot(path=str(OUT / (name + '.png')))
        if not only or 'flow' in only:
            ctx, page = await page_for('2026-11-12T23:31:00')
            await shot(page, 'a1-night-sealed')
            L = await page.evaluate('(() => { const l = window.__TS2.layout(); return {cx: l.cx, cy: l.cy, Rd: l.Rd, h: l.h, body: l.body, alt: l.alt}; })()'); print('layout', L)
            await page.mouse.click(L['cx'], L['cy']); await page.wait_for_timeout(500)
            await shot(page, 'a2-sheet-me')
            await page.fill('#birth', '1998-08-15'); await page.click('#gender .chip:nth-child(1)'); await page.click('#meDone'); await page.wait_for_timeout(500)
            await shot(page, 'a3-sheet-mood')
            await page.click('#moods .chip:nth-child(1)'); await page.wait_for_timeout(450)
            await shot(page, 'a4-mid-flip')
            await page.wait_for_timeout(1500)
            await shot(page, 'a5-night-back')
            await page.mouse.click(L['cx'], L['cy'] + L['Rd'] * 0.42); await page.wait_for_timeout(400)
            await shot(page, 'a6-row3')
            await page.mouse.click(L['cx'], L['cy'] - L['Rd'] * 0.8); await page.wait_for_timeout(1300)
            await shot(page, 'a7-front-open')
            await page.mouse.click(L['cx'] + L['Rd'] * 0.85, L['cy']); await page.wait_for_timeout(400)
            await shot(page, 'a8-sign-tap')
            await page.mouse.click(L['cx'], L['cy'] - L['Rd'] * 0.52); await page.wait_for_timeout(400)
            await shot(page, 'a9-el-tap')
            await page.mouse.click(L['cx'], L['h'] - 30); await page.wait_for_timeout(400)
            await shot(page, 'a10-moon-tap')
            print('state', await page.evaluate('JSON.stringify({open: window.__TS2.D.open, opened: window.__TS2.S.opened, flip: window.__TS2.V.flip, aria: document.getElementById("sky").getAttribute("aria-label")})'))
            # reload: still open, lands on the back
            await page.reload(); await page.wait_for_function('window.__TS2 && window.__TS2.layout()'); await page.wait_for_timeout(600)
            print('after reload flip', await page.evaluate('window.__TS2.V.flip'), 'open', await page.evaluate('window.__TS2.D.open'))
            await ctx.close()
        if not only or 'hours' in only:
            for name, iso, half, part in [('b1-dawn', '2026-11-12T06:42:00', 'day', 'morning'), ('b2-morning', '2026-11-12T08:30:00', 'day', 'morning'), ('b3-noon', '2026-11-12T12:10:00', 'day', 'lunch'),
                                          ('b4-sunset', '2026-11-12T16:36:00', 'day', 'afternoon'), ('b5-dusk', '2026-11-12T17:08:00', 'day', 'afternoon'), ('b6-fullmoon', '2026-11-24T21:30:00', 'night', 'dinner'),
                                          ('b7-quarter', '2026-11-17T20:00:00', 'night', 'dinner'), ('b8-waning', '2026-11-30T23:00:00', 'night', 'late')]:
                key = iso[:10]
                st = opened(key, half, part) if name in ('b3-noon', 'b6-fullmoon') else {'lang': 'zh', 'birth': '1998-08-15', 'gender': 'f', 'R': {}, 'opened': None, 'chartOffset': 0, 'chart': '', 'hinted': True}
                ctx, page = await page_for(iso, st)
                await shot(page, name)
                print(name, await page.evaluate('(() => { const l = window.__TS2.layout(); return JSON.stringify({alt: +l.alt.toFixed(1), body: l.body && l.body.kind, k: +l.phase.k.toFixed(2)}); })()'))
                await ctx.close()
        if not only or 'en' in only:
            ctx, page = await page_for('2026-11-12T20:15:00', opened('2026-11-12', 'night', 'dinner', lang='en', birth='1995-06-15'), locale='en-US')
            await shot(page, 'c1-en-back')
            L = await page.evaluate('(() => { const l = window.__TS2.layout(); return {cx: l.cx, cy: l.cy, Rd: l.Rd}; })()')
            await page.mouse.click(L['cx'], L['cy'] - L['Rd'] * 0.8); await page.wait_for_timeout(1300)
            await shot(page, 'c2-en-front')
            data = await page.evaluate("window.__TS2.still(1080, 1920, 0.6).canvas.toDataURL('image/png')")
            (OUT / 'c3-export.png').write_bytes(base64.b64decode(data.split(',')[1]))
            await ctx.close()
            ctx, page = await page_for('2026-11-12T13:00:00', opened('2026-11-12', 'day', 'lunch', lang='en', birth='1995-06-15'), w=1280, h=800, dsf=1, locale='en-US')
            await shot(page, 'c4-desktop-day')
            await ctx.close()
            ctx, page = await page_for('2026-11-12T21:00:00', opened('2026-11-12', 'night', 'dinner'), w=375, h=667)
            await shot(page, 'c5-small-night')
            await ctx.close()
        if not only or 'extras' in only:
            ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', accept_downloads=True)
            page = await ctx.new_page()
            page.on('console', lambda m: errors.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
            await page.add_init_script("window.__TS_NOW = new Date('2026-11-24T21:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v2', %s); }" % json.dumps(json.dumps(opened('2026-11-24', 'night', 'dinner'))))
            await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout()'); await page.evaluate('document.fonts.ready'); await page.wait_for_timeout(2500)
            await shot(page, 'd1-fullmoon-back')
            # save image
            await page.click('#saveBtn'); await page.wait_for_timeout(300)
            async with page.expect_download(timeout=20000) as dl: await page.click('#savePng')
            d = await dl.value; await d.save_as(str(OUT / 'd2-export.png')); print('png', d.suggested_filename, (OUT / 'd2-export.png').stat().st_size, '|', await page.inner_text('#saveStatus'))
            async with page.expect_download(timeout=120000) as dl: await page.click('#saveGif')
            d = await dl.value; await d.save_as(str(OUT / 'd3-export.gif')); print('gif', d.suggested_filename, (OUT / 'd3-export.gif').stat().st_size, '|', await page.inner_text('#saveStatus'))
            await shot(page, 'd4-save-sheet')
            await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
            # settings: sky preview, language, own artwork, reseal
            await page.click('#setBtn'); await page.wait_for_timeout(300)
            await shot(page, 'd5-settings')
            await page.evaluate("(() => { const r = document.getElementById('skyHour'); r.value = 7.4; r.dispatchEvent(new Event('input', {bubbles: true})); })()")
            await page.keyboard.press('Escape'); await page.wait_for_timeout(500)
            await shot(page, 'd6-sky-preview-0724')
            print('after sky preview: open', await page.evaluate('window.__TS2.D.open'), 'rows', await page.evaluate('window.__TS2.D.words.rows.map(r => r.title).join(" | ")'), 'alt', await page.evaluate('window.__TS2.layout().alt.toFixed(1)'))
            # a made-up chart image: twelve coloured wedges, Aries (red) starting at nine o'clock, anticlockwise
            data = await page.evaluate('''(() => { const c = document.createElement('canvas'); c.width = c.height = 600; const x = c.getContext('2d'); for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(300, 300); const a0 = Math.PI - i * Math.PI / 6, a1 = a0 - Math.PI / 6; x.arc(300, 300, 300, a0, a1, true); x.closePath(); x.fillStyle = 'hsl(' + i * 30 + ',55%,' + (i % 2 ? 42 : 55) + '%)'; x.fill(); x.fillStyle = '#fff'; x.font = '700 30px sans-serif'; x.textAlign = 'center'; const am = (a0 + a1) / 2; x.fillText(String(i + 1), 300 + Math.cos(am) * 240, 310 + Math.sin(am) * 240); } return c.toDataURL('image/png'); })()''')
            (OUT / 'fake-chart.png').write_bytes(base64.b64decode(data.split(',')[1]))
            await page.click('#setBtn'); await page.wait_for_timeout(200)
            await page.set_input_files('#chartFile', str(OUT / 'fake-chart.png')); await page.wait_for_timeout(500)
            await page.click('#skyNow'); await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
            L = await page.evaluate('(() => { const l = window.__TS2.layout(); return {cx: l.cx, cy: l.cy, Rd: l.Rd}; })()')
            await page.mouse.click(L['cx'], L['cy'] - L['Rd'] * 0.8); await page.wait_for_timeout(1300)
            await shot(page, 'd7-own-chart')
            # drag the wheel
            await page.mouse.move(L['cx'] + L['Rd'] * 0.85, L['cy']); await page.mouse.down(); await page.mouse.move(L['cx'] + L['Rd'] * 0.6, L['cy'] + L['Rd'] * 0.6, steps=8); await page.mouse.up(); await page.wait_for_timeout(700)
            print('rot after drag', await page.evaluate('window.__TS2.V.rot.toFixed(2)'))
            # keyboard flip
            await page.focus('#flipBtn'); await page.keyboard.press('Enter'); await page.wait_for_timeout(1200)
            print('flip after keyboard', await page.evaluate('window.__TS2.V.flip'))
            # English
            await page.click('#setBtn'); await page.click('#lang button[data-v="en"]'); await page.wait_for_timeout(300)
            await shot(page, 'd8-settings-en')
            await page.click('#reseal'); await page.wait_for_timeout(600)
            print('after reseal: open', await page.evaluate('window.__TS2.D.open'), 'saveBtn hidden', await page.evaluate('document.getElementById("saveBtn").hidden'))
            await page.reload(); await page.wait_for_function('window.__TS2 && window.__TS2.layout()'); await page.wait_for_timeout(1200)
            print('after reload: lang', await page.evaluate('window.__TS2.S.lang'), 'chart kept', await page.evaluate('!!window.__TS2.V.chartImg'), 'open', await page.evaluate('window.__TS2.D.open'))
            await shot(page, 'd9-resealed-en')
            await ctx.close()
        await browser.close()
        print('console issues:', len(errors)); [print('  ', e) for e in errors[:12]]
asyncio.run(main())
