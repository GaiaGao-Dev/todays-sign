#!/usr/bin/env python3
"""energy.py out.jpg : the second question (energy) as the page shows it, for several moods and amounts."""
import asyncio, json, pathlib, sys, io
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs/index.html').as_uri(); OUT = sys.argv[1]; LANG = sys.argv[2] if len(sys.argv) > 2 else 'zh'
ST = {'lang': LANG, 'birth': '1995-06-10', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'beadSelf': 'x'}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files']); ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, has_touch=True, locale='zh-CN', timezone_id='America/New_York'); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); page.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-09T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        try: await page.wait_for_function('window.__TS2.V.dutyKey', timeout=12000); await page.wait_for_timeout(900); await page.mouse.click(200, 760); await page.wait_for_function('!window.__TS2.V.duty', timeout=8000)
        except Exception as e: print('no entrance')
        await page.wait_for_timeout(800); await page.evaluate("window.__TS2.askMood()"); await page.wait_for_timeout(1500); shots = []
        ok = await page.evaluate("(() => { const L = window.__TS2.layout(), b = L.mood.ok, c = document.getElementById('sky').getBoundingClientRect(); return [c.left + b.x + b.w / 2, c.top + b.y + b.h / 2]; })()")
        shots.append(Image.open(io.BytesIO(await page.screenshot())).convert('RGB'))
        await page.mouse.click(ok[0], ok[1]); await page.wait_for_timeout(1300); shots.append(Image.open(io.BytesIO(await page.screenshot())).convert('RGB'))
        bar = await page.evaluate("(() => { const L = window.__TS2.layout(), b = L.mood.bar, c = document.getElementById('sky').getBoundingClientRect(); return [c.left + b.x, c.top + b.y + b.h / 2, b.w]; })()")
        # drag the star with the mouse to a low place
        await page.mouse.move(bar[0] + bar[2] * 0.5, bar[1]); await page.mouse.down(); await page.mouse.move(bar[0] + bar[2] * 0.3, bar[1], steps=6); await page.mouse.move(bar[0] + bar[2] * 0.1, bar[1] + 3, steps=6); await page.mouse.up(); await page.wait_for_timeout(500)
        shots.append(Image.open(io.BytesIO(await page.screenshot())).convert('RGB')); e1 = await page.evaluate("window.__TS2.V.mood.e")
        for key, e in (('restless', 0.92), ('low', 0.3), ('great', 0.72)):
            await page.evaluate("([k, e]) => { const m = window.__TS2.V.mood; m.moodKey = k; m.e = e; m.touched = true; }", [key, e]); await page.wait_for_timeout(400); shots.append(Image.open(io.BytesIO(await page.screenshot())).convert('RGB'))
        # confirm, and see what the card was dealt with
        await page.evaluate("(() => { const m = window.__TS2.V.mood; m.moodKey = 'calm'; m.e = 0.1; })()"); await page.mouse.click(ok[0], ok[1]); await page.wait_for_timeout(5200); opened = await page.evaluate("JSON.stringify(window.__TS2.S.opened)"); card = await page.evaluate("(() => { const c = window.__TS2.D.card; return c ? JSON.stringify({ energy: c.energy, stayIn: c.stayIn, near: c.near, lead: c.lead, go: c.picks.go && c.picks.go.id, eat: c.picks.eat && c.picks.eat.id, drink: c.picks.drink && c.picks.drink.id }) : 'no card'; })()")
        await page.mouse.click(195, 400); await page.wait_for_timeout(2500); shots.append(Image.open(io.BytesIO(await page.screenshot())).convert('RGB'))
        w, h = shots[0].size; cols = len(shots); out = Image.new('RGB', (cols * (w // 2 + 4) - 4, h // 2), (0, 0, 0))
        for i, im in enumerate(shots): out.paste(im.resize((w // 2, h // 2), Image.LANCZOS), (i * (w // 2 + 4), 0))
        out.save(OUT, quality=90); shots[1].save(OUT.replace('.jpg', '-one.png')); print(out.size, 'dragged to e =', e1, '| opened', opened, '| card', card, '| errors:', errs[:3]); await b.close()
asyncio.run(main())
