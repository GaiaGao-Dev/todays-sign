#!/usr/bin/env python3
"""Page-level checks: layout screenshots, GIF and video export, table photo."""
import asyncio, base64, pathlib, sys, json
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots'; OUT.mkdir(exist_ok=True)
URL = (ROOT / 'dist' / 'index.html').as_uri()
INIT = "window.__TS_NOW = new Date('2026-11-12T20:00:00').getTime(); try { localStorage.clear(); } catch (e) {}"
async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'])
        errors = []
        async def page_for(w, h, dsf=2, reduced=None):
            ctx = await browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dsf, timezone_id='America/New_York', locale='en-US', reduced_motion=reduced, accept_downloads=True, permissions=['camera'])
            page = await ctx.new_page()
            page.on('console', lambda m: errors.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
            await page.add_init_script(INIT)
            await page.goto(URL); await page.wait_for_function('window.__TS && window.__TS.model()'); await page.evaluate('document.fonts.ready'); await page.wait_for_timeout(900)
            return ctx, page
        # 1. mobile, full page
        ctx, page = await page_for(390, 844)
        await page.screenshot(path=str(OUT / 'page-mobile.png'), full_page=True)
        sw = await page.evaluate('[document.documentElement.scrollWidth, window.innerWidth]'); print('mobile scrollWidth/innerWidth', sw)
        # table tab
        await page.click('#tabTable'); await page.wait_for_timeout(500)
        await page.screenshot(path=str(OUT / 'page-mobile-table.png'), full_page=True)
        # 中文
        await page.click('#lang button[data-v="zh"]'); await page.wait_for_timeout(700)
        await page.screenshot(path=str(OUT / 'page-mobile-zh.png'), full_page=False)
        await ctx.close()
        # 2. desktop
        ctx, page = await page_for(1280, 900, 1)
        await page.screenshot(path=str(OUT / 'page-desktop.png'), full_page=True)
        # flip
        await page.click('#cardBtn'); await page.wait_for_timeout(700)
        face = await page.evaluate('window.__TS.state.face'); print('face after click:', face)
        await page.click('#cardBtn'); await page.wait_for_timeout(700)
        # 3. PNG download
        async with page.expect_download(timeout=15000) as dl:
            await page.click('#savePng')
        d = await dl.value; await d.save_as(str(OUT / 'export.png')); print('png', d.suggested_filename, (OUT / 'export.png').stat().st_size)
        # 3:4
        await page.click('#format button[data-v="post"]')
        async with page.expect_download(timeout=15000) as dl:
            await page.click('#savePng')
        d = await dl.value; await d.save_as(str(OUT / 'export-post.png')); print('png 3:4', (OUT / 'export-post.png').stat().st_size)
        await page.click('#format button[data-v="story"]')
        # 4. GIF
        async with page.expect_download(timeout=120000) as dl:
            await page.click('#saveGif')
        d = await dl.value; await d.save_as(str(OUT / 'export.gif')); print('gif', d.suggested_filename, (OUT / 'export.gif').stat().st_size, '| status:', await page.inner_text('#status'))
        # 5. video
        async with page.expect_download(timeout=60000) as dl:
            await page.click('#saveVideo')
        d = await dl.value; await d.save_as(str(OUT / ('export' + pathlib.Path(d.suggested_filename).suffix))); print('video', d.suggested_filename, (OUT / ('export' + pathlib.Path(d.suggested_filename).suffix)).stat().st_size)
        # 6. caption
        cap = await page.evaluate("""async () => { document.getElementById('copyCaption').click(); await new Promise(r => setTimeout(r, 400)); return document.getElementById('status').textContent + ' || ' + (document.getElementById('result').textContent || ''); }""")
        print('caption:', cap[:200])
        # 7. table photo from a file
        await page.click('#tabTable'); await page.wait_for_timeout(300)
        from PIL import Image
        im = Image.new('RGB', (1600, 1200), (150, 110, 80))
        for x in range(0, 1600, 80):
            for y in range(0, 1200, 80):
                if (x // 80 + y // 80) % 2: im.paste((120, 85, 60), (x, y, x + 80, y + 80))
        im.save(OUT / 'fake-table.jpg')
        async with page.expect_download(timeout=20000) as dl:
            await page.set_input_files('#photoFile', str(OUT / 'fake-table.jpg'))
        d = await dl.value; await d.save_as(str(OUT / 'export-photo.jpg')); print('photo', d.suggested_filename, (OUT / 'export-photo.jpg').stat().st_size)
        # 8. live camera (fake device)
        await page.click('#liveBtn'); await page.wait_for_timeout(1500)
        live = await page.evaluate("[document.getElementById('live').classList.contains('on'), document.getElementById('video').videoWidth, document.getElementById('status').textContent]")
        print('live camera:', live)
        if live[0]:
            await page.screenshot(path=str(OUT / 'page-live.png'), full_page=False)
            async with page.expect_download(timeout=20000) as dl:
                await page.click('#shutter')
            d = await dl.value; await d.save_as(str(OUT / 'export-live.jpg')); print('live shot', (OUT / 'export-live.jpg').stat().st_size)
            await page.click('#closeLive')
        await ctx.close()
        print('ERRORS:', json.dumps(errors[:10], ensure_ascii=False) if errors else 'none')
        await browser.close()
asyncio.run(main())
