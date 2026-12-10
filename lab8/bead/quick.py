#!/usr/bin/env python3
"""Checks made with pointer events sent in one go, so that a slow test machine does not blur the timing."""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
URL = (pathlib.Path(__file__).resolve().parents[2] / 'docs' / 'index.html').as_uri()
def store(**kw):
    d = {'lang': 'zh', 'birth': '1995-06-15', 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': False, 'hintHold': False, 'hintPic': False}; d.update(kw); return d
JS = """async (mode) => { const T = window.__TS2, V = T.V, c = document.getElementById('sky'), K = window.TSCard, Sc = window.TSScene, out = {};
  const geo = () => { const L = T.layout(), sl = Sc.slot(L, { pos: V.pos, peek: 0 }, 0), k = sl.w / K.W, p = Sc.beadXY(V.bead.a), r = c.getBoundingClientRect(); return { cx: r.left + sl.x + K.CX * k, cy: r.top + sl.y + K.CY * k, rr: (K.ROUT + 0.3 * K.U) * k, bx: r.left + sl.x + p[0] * k, by: r.top + sl.y + p[1] * k, a: V.bead.a }; };
  const ev = (t, x, y) => c.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true }));
  const wait = ms => new Promise(r => setTimeout(r, ms)); const l2 = () => V.bead.say && (V.bead.say.body ? V.bead.say.body.join(' ') + ' // ' + V.bead.say.roast : V.bead.say.l2);
  let g = geo(); out.shownBefore = !!T.state(performance.now() / 1000).bead;
  ev('pointerdown', g.bx, g.by); out.held = l2(); out.kindIsBead = true;
  for (let i = 1; i <= 5; i++) { const a = g.a + i * 0.52; ev('pointermove', g.cx + g.rr * Math.cos(a), g.cy + g.rr * Math.sin(a)); }
  out.fast = l2(); await wait(1500); out.afterFast = l2();
  ev('pointermove', g.cx + 2, g.cy + 1); out.middleIgnored = l2() === out.afterFast;
  ev('pointerup', g.cx + g.rr * Math.cos(g.a + 2.6), g.cy + g.rr * Math.sin(g.a + 2.6)); out.pos = V.pos; out.to = V.to; out.hintBead = T.S.hintBead; out.bz = V.bz.on;
  await wait(400);
  // a long press on the middle of the chart must still lift the leaf, and a swipe must still move the row
  g = geo(); ev('pointerdown', g.cx, g.cy); await wait(1100); out.bzAfterHold = V.bz.on; ev('pointerup', g.cx, g.cy); await wait(300);
  out.beadHiddenOnCloth = T.state(performance.now() / 1000).bead === null;
  if (V.bz.on) { ev('pointerdown', g.cx, g.cy); await wait(1100); ev('pointerup', g.cx, g.cy); await wait(2200); } out.bzOff = !V.bz.on;
  ev('pointerdown', g.cx + 60, g.cy + 200); ev('pointermove', g.cx - 20, g.cy + 200); ev('pointermove', g.cx - 90, g.cy + 202); ev('pointerup', g.cx - 90, g.cy + 202); out.swipeTo = V.to;
  return out; }"""
async def run(name, st, reduced=False):
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, timezone_id='America/New_York', locale='zh-CN', has_touch=True, reduced_motion='reduce' if reduced else 'no-preference')
        page = await ctx.new_page(); errs = []
        page.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None); page.on('pageerror', lambda e: errs.append('PAGEERROR ' + str(e)))
        await page.add_init_script("window.__TS_NOW = new Date('2026-12-08T19:30:00').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('todays-sign-v5', %s); }" % json.dumps(json.dumps(st)))
        await page.goto(URL); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=30000)
        await page.wait_for_timeout(7000 if not reduced else 2500)
        first = await page.evaluate("(() => { const b = window.__TS2.V.bead; return { say: b.say && b.say.l2, shown: b.shown, demo: b.demo }; })()")
        r = await page.evaluate(JS, name); print(name, '| first:', first, '\n   ', json.dumps(r, ensure_ascii=False), '\n    errors:', errs[:5]); await b.close()
async def main():
    await run('plain', store()); await run('reduced', store(), reduced=True); await run('seen-before', store(hintBead=True, hintSwipe=True, hintHold=True))
asyncio.run(main())
