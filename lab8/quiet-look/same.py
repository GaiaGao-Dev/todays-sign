"""With the switch off the page must draw what it drew before: the same frames, at the same stopped times, from the base page and from this one. Also how long the quiet look's sheets take to bake."""
import sys, hashlib
W = sys.argv[1]; look = sys.argv[2] if len(sys.argv) > 2 else ''
sys.argv = ['cap.py', W, 'same'] + (['--look', look] if look else [])
exec(compile(open('/home/claude/ts-live/out/style/cap.py').read().split("if __name__ == '__main__':")[0], 'cap.py', 'exec'))
H = """(over) => { const T = window.__TS2, c = document.getElementById('sky'), V = T.V, out = []; window.__TS_HOLD = true; V.t0 = -50; V.kinds = [0, 1, 2, 3]; V.travel = 1; V.par = [0, 0]; V.lean = [0, 0]; V.kick = null; V.pulse = null; V.transitAt = -50; V.castAt = null; V.pos = V.to; V.ign = V.ign.map(x => x === null ? null : -50); V.press = null; if (V.bead) { V.bead.on = 0; V.bead.t0 = null; V.bead.ring = null; V.bead.react = null; V.bead.trail = []; V.bead.a = V.bead.to = T.D.beadHome; V.bead.flight = 0; V.bead.say = null; V.bead.sky = null; V.bead.guide = null; V.bead.demo = null; }
  if (V.mood) { const m = V.mood; m.t0 = m.st0 = m.lvT = 10; m.hist = []; m.trail = []; m.flow = 3; m.sunA = 1; m.touched = true; m.goT = null; m.fly = null; }
  for (const t of [100.25, 103.7]) { T.drawAt(t, Object.assign({ capAt: 0, moodBead: null, bead: null }, over)); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 5381; for (let i = 0; i < d.length; i++) h = ((h * 33) ^ d[i]) >>> 0; out.push(h); } window.__TS_HOLD = false; return out; }"""
with sync_playwright() as p:
    b, page = start(p); page.wait_for_timeout(5000); r = {'chart': page.evaluate(H, {})}
    if look:
        print('bake, a mood not seen yet (the bottle): %.0f ms' % page.evaluate("() => { const T = window.__TS2, t = performance.now(); window.TSScene.readyEnergy(T.layout(), T.state(9), 'tired'); return performance.now() - t; }"))
        print('bake, a size not seen yet (room, block, one whole frame): %s ms' % page.evaluate("() => { const T = window.__TS2, c = document.createElement('canvas'); c.width = 822; c.height = 1782; const g = c.getContext('2d'); g.setTransform(2, 0, 0, 2, 0, 0); const o = []; for (let i = 0; i < 2; i++) { const t = performance.now(); window.TSScene.render(g, 411, 891, T.state(9)); g.getImageData(0, 0, 1, 1); o.push(Math.round(performance.now() - t)); } return o.join(' then '); }"))
    page.evaluate(T + '.askMood()'); page.wait_for_timeout(1700); page.evaluate(T + ".toEnergy('calm')"); page.wait_for_timeout(1700); page.evaluate(T + '.V.mood.a = ' + T + '.V.mood.aTo = 1'); r['energy'] = page.evaluate(H, {})
    print(look or 'off', json.dumps(r), errs[:2]); b.close()
srv.shutdown()
