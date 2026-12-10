#!/usr/bin/env python3
"""Render the page in headless Chrome and save card images and page screenshots to ./shots.
Usage: python3 test/shots.py [name ...]   (no names = all)"""
import asyncio, base64, pathlib, sys
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'shots'
OUT.mkdir(exist_ok=True)
URL = (ROOT / 'dist' / 'index.html').as_uri()

# name -> (iso local time, state overrides, face)
CASES = {
    'solo-evening-en': ('2026-11-12T20:00:00', {}, 'front'),
    'solo-morning-en': ('2026-11-13T09:30:00', {}, 'front'),
    'solo-afternoon-zh': ('2026-11-14T16:00:00', {'lang': 'zh'}, 'front'),
    'solo-late-low-en': ('2026-11-12T23:30:00', {'mood': 'low'}, 'front'),
    'solo-evening-back-en': ('2026-11-12T20:00:00', {}, 'back'),
    'solo-evening-back-zh': ('2026-11-12T20:00:00', {'lang': 'zh'}, 'back'),
    'west-evening-en': ('2026-11-12T20:00:00', {'system': 'west'}, 'front'),
    'venue-evening-en': ('2026-11-12T20:00:00', {'where': 'venue'}, 'front'),
    'table-evening-en': ('2026-11-12T20:00:00', {'tab': 'table'}, 'front'),
    'table-evening-zh': ('2026-11-12T20:00:00', {'tab': 'table', 'lang': 'zh'}, 'front'),
    'metal-day-en': ('2026-11-10T13:00:00', {'birth': '1995-06-15'}, 'front'),
}

CARD_JS = """
async ([face, t]) => {
  await document.fonts.ready;
  const m = window.__TS.model();
  await Promise.all(TSDraw.fontJobs(m).map(j => document.fonts.load(j[0], j[1]).catch(() => {})));
  m.cache = {};
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1920;
  TSDraw.render(c.getContext('2d'), m, { face, t, k: 1 });
  return c.toDataURL('image/png').split(',')[1];
}
"""

async def main(names):
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
        for name in names:
            when, over, face = CASES[name]
            ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='en-US', reduced_motion='reduce')
            page = await ctx.new_page()
            errors = []
            page.on('console', lambda m: errors.append(m.text) if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e: errors.append('PAGEERROR ' + str(e)))
            await page.add_init_script(f"window.__TS_NOW = new Date('{when}').getTime(); try {{ localStorage.clear(); }} catch (e) {{}}")
            await page.goto(URL)
            await page.wait_for_function('window.__TS && window.__TS.model()')
            if over:
                await page.evaluate("""(o) => { Object.assign(window.__TS.state, o); document.querySelectorAll('.seg button').forEach(() => {}); window.__TS.redraw(); }""", over)
            await page.wait_for_timeout(400)
            b64 = await page.evaluate(CARD_JS, [face, 0.12])
            (OUT / f'{name}.png').write_bytes(base64.b64decode(b64))
            info = await page.evaluate("""() => { const m = window.__TS.model(); return { rows: m.w.rows.map(r => r.label + ': ' + r.title), lucky: m.w.lucky.name, accent: m.accent, fonts: [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight + ' ' + f.style).filter((v, i, a) => a.indexOf(v) === i).length }; }""")
            print(name, info, ('ERRORS: ' + ' | '.join(errors[:4])) if errors else '')
            await ctx.close()
        await browser.close()

if __name__ == '__main__':
    asyncio.run(main(sys.argv[1:] or list(CASES)))
