import asyncio, json, pathlib
from playwright.async_api import async_playwright
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri()
JS = """async () => { const T = window.__TS2, V = T.V, c = document.getElementById('sky'), K = window.TSCard, Sc = window.TSScene;
  const L = T.layout(), sl = Sc.slot(L, { pos: V.pos, peek: 0 }, 0), k = sl.w / K.W, p = Sc.beadXY(V.bead.a), r = c.getBoundingClientRect(), bx = r.left + sl.x + p[0] * k, by = r.top + sl.y + p[1] * k;
  const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true })); const wait = ms => new Promise(r => setTimeout(r, ms));
  ev('pointerdown', bx, by); ev('pointermove', bx + 7, by + 7); ev('pointermove', bx + 9, by + 9); ev('pointerup', bx + 9, by + 9); const a = V.bead.say && V.bead.say.l2; await wait(5600);
  return { open: T.D.open, drop: a, then: V.bead.say && [V.bead.say.l2, V.bead.say.l3], go: T.D.rows.go && [T.D.rows.go.tz, T.D.rows.go.te, T.D.rows.go.item.kind] }; }"""
async def run(lang, mood):
    st = {'lang': lang, 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': {'key': '2026-12-08', 'half': 'night', 'mood': mood, 'part': 'dinner'} if mood else None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, timezone_id='America/New_York', locale='zh-CN', has_touch=True); page = await ctx.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e))); page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-08T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(st)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000); await page.wait_for_timeout(4500)
        print(lang, mood, json.dumps(await page.evaluate(JS), ensure_ascii=False), errs[:3]); await b.close()
async def main():
    await run('zh', 'tired'); await run('both', 'great'); await run('zh', None)
asyncio.run(main())
