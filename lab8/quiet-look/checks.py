"""The quiet look in the other languages, on small screens, with motion reduced, the words asked for in the foot of the glass, a drag of the level by hand, and the moments between pages."""
import sys, subprocess
sys.argv = ['cap.py', '/home/claude/ts-live/style', 'chk', '--look', 'quiet'] + sys.argv[1:]
exec(compile(open('/home/claude/ts-live/out/style/cap.py').read().split("if __name__ == '__main__':")[0], 'cap.py', 'exec'))
t0 = time.time()
with sync_playwright() as p:
    b, page = start(p)
    def snap(n): page.screenshot(path='%s-%s.png' % (out, n)); print('  ', n, round(time.time() - t0, 1), 's')
    page.wait_for_timeout(900); snap('coming'); page.wait_for_timeout(4800)
    L = page.evaluate("(() => { const L = window.__TS2.layout(); return { cx: L.cx, table: L.table, u: L.u, h: L.h }; })()")
    page.mouse.click(L['cx'], L['table'] - 14 * L['u']); page.wait_for_timeout(900); snap('words'); print('  words asked for:', page.evaluate(T + '.V.qmore')); page.mouse.click(L['cx'], L['table'] - 14 * L['u']); page.wait_for_timeout(500); snap('chart')
    page.evaluate(T + '.askMood()'); page.wait_for_timeout(1500); snap('mood'); page.evaluate(T + ".toEnergy('celebrating')"); page.wait_for_timeout(1700); snap('asked')
    M = page.evaluate("(() => { const m = window.__TS2.layout().mood; return { y0: m.bar.y0, y1: m.bar.y1, ok: m.ok }; })()"); y = lambda e: M['y0'] + (M['y1'] - M['y0']) * e
    page.mouse.move(L['cx'] + 10, y(.5)); page.mouse.down()
    for k in range(1, 13): page.mouse.move(L['cx'] + 10, y(.5 + .4 * k / 12)); page.wait_for_timeout(22)
    snap('dragging'); page.mouse.up(); page.wait_for_timeout(1400); print('  level after the drag:', page.evaluate(T + '.V.mood.e')); snap('dragged')
    page.evaluate(T + '.setEnergy(' + T + '.V.mood, .55)'); page.wait_for_timeout(500); page.mouse.click(M['ok']['x'] + M['ok']['w'] / 2, M['ok']['y'] + 20); page.wait_for_function(T + '.S.opened', timeout=30000)
    for k in range(5): page.wait_for_timeout(420); snap('turn%d' % k)
    page.wait_for_timeout(2600); page.evaluate(T + '.goTo(2)'); page.wait_for_timeout(330); snap('swipe'); page.wait_for_timeout(2600); snap('eat')
    print('errors:', errs[:4]); b.close()
srv.shutdown()
