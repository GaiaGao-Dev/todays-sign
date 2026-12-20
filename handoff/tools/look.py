# Opens a local copy of the demo at 390 x 844 as a made-up person, takes the entry, then holds the bead on some houses.
# python3 -I look.py <url> <prefix> <lang zh|en|both> <open 0|1> <houses comma list>
import asyncio, json, sys
from playwright.async_api import async_playwright
URL, PRE, LANG, OPEN, HOUSES = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4] == '1', [int(x) for x in sys.argv[5].split(',') if x]
NOW = sys.argv[6] if len(sys.argv) > 6 else '2026-12-20T15:40:00-05:00'
PERSON = {'lang': LANG, 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintBead': True, 'beadSelf': None}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN')
        page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        await page.add_init_script("window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s','1'); localStorage.setItem('todays-sign-demo-v1', %s); }" % (NOW, json.dumps(json.dumps(PERSON))))
        await page.goto(URL); await page.wait_for_timeout(4500)
        # past the Moon's page, if it is there
        await page.mouse.click(195, 600); await page.wait_for_timeout(3500)
        if OPEN:
            await page.evaluate("window.__TS2.openToday('calm', 0.6)"); await page.wait_for_timeout(5000)
            await page.evaluate("window.__TS2.goTo(0)"); await page.wait_for_timeout(9000)
        await page.screenshot(path='%s-entry.png' % PRE)
        for h in HOUSES:
            pts = await page.evaluate("""(h) => { const T = window.__TS2, Sc = window.TSScene, K = window.TSCard, P = window.TSPaint, L = T.layout(), V = T.V, D = T.D;
              const sl = Sc.slot(L, V, 0), k = sl.w / K.W, at = a => { const q = Sc.beadXY(a); return [sl.x + q[0] * k, sl.y + q[1] * sl.h / K.H]; };
              const sign = (D.person.sunSign + h - 1) % 12, a0 = V.bead.a, a1 = P.ringAngle(sign * 30 + 15);
              let d = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); const out = []; for (let i = 0; i <= 24; i++) out.push(at(a0 + d * i / 24)); return out; }""", h)
            await page.mouse.move(pts[0][0], pts[0][1]); await page.mouse.down()
            for x, y in pts[1:]:
                await page.mouse.move(x, y); await page.wait_for_timeout(40)
            await page.wait_for_timeout(2600)
            await page.screenshot(path='%s-h%02d.png' % (PRE, h))
            said = await page.evaluate("(() => { const s = window.__TS2.V.bead.say; return s ? [s.l1, s.body, s.roast, s.l3] : null; })()")
            print(h, json.dumps(said, ensure_ascii=False))
            await page.mouse.up(); await page.wait_for_timeout(2500)
        print('errors:', errs[:3])
        await b.close()
asyncio.run(main())
