#!/usr/bin/env python3
"""The bead by the mood window, its reaction to the mood, and a touch on a picture card: python3 mood.py <lang> <mood> <prefix>"""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
from PIL import Image
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri()
LANG = sys.argv[1] if len(sys.argv) > 1 else 'zh'; MOOD = sys.argv[2] if len(sys.argv) > 2 else 'low'; OUT = sys.argv[3] if len(sys.argv) > 3 else '/tmp/bead/m'
ST = {'lang': LANG, 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True}
SAY = "(() => { const b = window.__TS2.V.bead, s = b.say; return { say: s && (s.body ? [s.l1].concat(s.body, [s.roast]) : [s.l2, s.l3]), card: s && s.card, react: b.react !== null, pending: b.pending, luck: window.__TS2.D.bead.luck.kind + '/' + window.__TS2.D.bead.luck.word, mood: b.moodSay && b.moodSay.l2, pos: window.__TS2.V.pos }; })()"
TAP = """(() => { const T = window.__TS2, V = T.V, c = document.getElementById('sky'), K = window.TSCard, Sc = window.TSScene, L = T.layout(), sl = Sc.slot(L, { pos: V.pos, peek: 0 }, 1), k = sl.w / K.W, r = K.ROUT + 0.3 * K.U, a = -2.25, bx = c.getBoundingClientRect().left + sl.x + (K.CX + r * Math.cos(a)) * k, by = c.getBoundingClientRect().top + sl.y + (K.CY + r * Math.sin(a)) * k;
  const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerId: 9, pointerType: 'touch', isPrimary: true, bubbles: true })); ev('pointerdown', bx, by); ev('pointerup', bx, by); return [bx, by]; })()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []; shots = []
        page.on('pageerror', lambda e: errs.append(str(e))); page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-08T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(ST)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000); await page.wait_for_timeout(4200)
        async def snap(name):
            f = '%s-%02d-%s.png' % (OUT, len(shots), name); await page.screenshot(path=f); shots.append(f); print(name, '|', json.dumps(await page.evaluate(SAY), ensure_ascii=False))
        await page.evaluate("window.__TS2.askMood()"); await page.wait_for_timeout(2300); await snap('asking')
        await page.evaluate("window.__TS2.openToday('%s')" % MOOD)
        try: await page.wait_for_function('window.__TS2.V.bead.react !== null || (window.__TS2.V.bead.say && window.__TS2.V.bead.say.card >= 1)', timeout=45000)
        except Exception as e: print('no reaction seen', str(e)[:80])
        await snap('react-0'); await page.wait_for_timeout(260); await snap('react-1'); await page.wait_for_timeout(330); await snap('react-2'); await page.wait_for_timeout(1600); await snap('said')
        await page.wait_for_timeout(7500); await page.evaluate(TAP); await page.wait_for_timeout(500); await snap('touched')
        print('errors:', errs[:6]); await b.close()
    tiles = [Image.open(f).resize((390, 844), Image.LANCZOS) for f in shots]; sheet = Image.new('RGB', (len(tiles) * 394, 844), (8, 8, 10))
    for i, t in enumerate(tiles): sheet.paste(t, (i * 394, 0))
    sheet.save(OUT + '-sheet.png'); print('sheet', sheet.size)
asyncio.run(main())
