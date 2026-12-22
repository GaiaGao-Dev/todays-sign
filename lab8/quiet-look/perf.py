import sys
look = sys.argv[1] if len(sys.argv) > 1 else ''
sys.argv = ['cap.py', '/home/claude/ts-live/style', 'perf'] + (['--look', look] if look else [])
exec(compile(open('/home/claude/ts-live/out/style/cap.py').read().split("if __name__ == '__main__':")[0], 'cap.py', 'exec'))
J = """() => { const T = window.__TS2, c = document.getElementById('sky'), g = c.getContext('2d'); window.__TS_HOLD = true; const t0 = performance.now() / 1000 + 1; T.drawAt(t0, {}); g.getImageData(0, 0, 1, 1); const a = performance.now(); for (let i = 0; i < 40; i++) { T.drawAt(t0 + i / 60, {}); g.getImageData(0, 0, 1, 1); } const r = (performance.now() - a) / 40; window.__TS_HOLD = false; return r; }"""
with sync_playwright() as p:
    b, page = start(p); page.wait_for_timeout(5200); print(look or 'now', '| chart: %.1f ms a frame' % page.evaluate(J), end=' ')
    page.evaluate(T + '.askMood()'); page.wait_for_timeout(1500); page.evaluate(T + ".toEnergy('calm')"); page.wait_for_timeout(2000); print('| energy: %.1f ms' % page.evaluate(J), end=' ')
    if look: print('| baked again from nothing: ' + page.evaluate("""() => { const S = window.TSScene, L = window.__TS2.layout(); return 'n/a'; }"""), end=' ')
    page.evaluate(T + ".confirmMood('calm', .55)"); page.wait_for_function(T + '.S.opened', timeout=30000); page.wait_for_timeout(3800); page.evaluate(T + '.goTo(2)'); page.wait_for_timeout(2800); print('| eat: %.1f ms' % page.evaluate(J), '| errors', errs[:2]); b.close()
srv.shutdown()
