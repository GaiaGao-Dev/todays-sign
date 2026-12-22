#!/usr/bin/env python3
"""shoot.py <page folder> <out prefix> [--mode M] [--spot S] [--lang both|zh|en] [--mood calm] [--energy 0.6] [--now 2026-12-22T12:30:00] [--day 18]
          [--hours off] [--diet pork,alcohol]: the demo page with the nearby hooks in headless Chrome at 390 x 844, on REAL map tiles (net.py).

mode  allowed   the location is allowed, at a public spot (SPOTS: never anyone's own)
      denied    the browser says the location is refused
      nonet     the location is allowed and no outside server answers
      slow      every outside answer comes nine seconds late: the cards are turned without their shops, and get them afterwards
      silent    the dialog is up and nobody answers it until after the cards are turned; then it is allowed
      open      a card of this half day turned earlier without a shop: the page is opened again and it must get one, the same thing on the card
      first     a first visit: the location is asked for while the Moon is up, and nothing waits on it
      nomodule  nearby.js itself does not come with the page
      never     the phone never says yes or no (a browser inside another app)
--try_ fresh    someone who has not yet tapped a picture (the small line then also says that it can be)
--try_ why      the reasons, after a tap on each picture
--try_ long     the names of the three places changed to very long ones, to see that they still fit
What it prints: when the location was asked for and how, how long the deal took, the three cards as the page says them, which sources answered, the width of every
line of words under a card against the width of the screen (a name must never run off it), and any error. Frames go to <out prefix>-NN-<step>.png and one sheet.
The folder is served on localhost (geolocation wants a secure context). A headless browser draws no system dialog: its call and its answer are what is
checked here. Birthdays are made up. Needs Playwright and Chrome."""
import argparse, asyncio, functools, http.server, json, pathlib, sys, threading, time
from playwright.async_api import async_playwright
from PIL import Image
sys.dont_write_bytecode = True; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import net

A = argparse.ArgumentParser(); A.add_argument('folder'); A.add_argument('out')
for k, v in dict(mode='allowed', spot='union', lang='both', mood='calm', energy='0.6', now='2026-12-22T12:30:00', day='18', hours='on', diet='', key='todays-sign-near-v1', late='9', try_='').items(): A.add_argument('--' + k, default=v)
O = A.parse_args(); assert O.mood in 'great calm tired low restless celebrating'.split(), 'no such mood'
SPOTS = {'union': (40.7359, -73.9911), 'flushing': (40.7596, -73.8300), 'nassau': (40.3487, -74.6593), 'gap': (40.9706, -75.1283)}  # Union Square; Flushing Main St station; Nassau Hall; Kittatinny Point visitor centre, Delaware Water Gap
LAT, LON = SPOTS[O.spot]; HALF = 'day' if 4 <= int(O.now[11:13]) < 17 else 'night'
R = {k: True for k in O.diet.split(',') if k}
ST = {'lang': O.lang, 'birth': '1995-06-%02d' % int(O.day), 'btime': '08:30', 'btz': '8', 'gender': 'f', 'R': R, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'pendingDiet': False}
if O.try_ == 'fresh': ST['hintPic'] = False
if O.mode == 'open': ST['opened'] = {'key': O.now[:10], 'half': HALF, 'mood': O.mood, 'part': None, 'energy': float(O.energy)}


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(pathlib.Path(O.folder).resolve()))); threading.Thread(target=s.serve_forever, daemon=True).start(); return s


SPY = """(() => { // every call for the position, with what the page had been through; and every word drawn under the card, with where it began and ended
  window.__geoCalls = []; const g = navigator.geolocation, orig = g.getCurrentPosition.bind(g), mode = %s; window.__answer = null;
  g.getCurrentPosition = function (ok, err, opt) { window.__geoCalls.push({ t: Math.round(performance.now()), gesture: !!(navigator.userActivation && navigator.userActivation.hasBeenActive), opt: opt });
    if (mode === 'never') return; if (mode === 'silent' && !window.__let) { window.__answer = () => orig(ok, err, opt); return; }
    if (mode === 'denied') { setTimeout(() => err({ code: 1, message: 'denied' }), 5); return; } return orig(ok, err, opt); };
  if (navigator.permissions) { const q = navigator.permissions.query.bind(navigator.permissions); navigator.permissions.query = d => mode === 'denied' && d && d.name === 'geolocation' ? Promise.resolve({ state: 'denied' }) : q(d); }
  const poll = setInterval(() => { const N = window.__TS2 && window.__TS2.near && window.__TS2.near(); if (N && N.find && N.find.state === 'ready') { window.__ready = Math.round(performance.now()); clearInterval(poll); } }, 40);
  const P = CanvasRenderingContext2D.prototype, ft = P.fillText; window.__words = {}; P.fillText = function (s, x, y) { if (this.canvas.isConnected) { const w = this.measureText(s).width, l = this.textAlign === 'center' ? x - w / 2 : this.textAlign === 'right' ? x - w : x, k = Math.round(y), e = window.__words[k] || (window.__words[k] = { s: '', l: 1e9, r: -1e9 }); e.s += s; e.l = Math.min(e.l, l); e.r = Math.max(e.r, l + w); } return ft.apply(this, arguments); };
})();"""


async def main():
    srv = serve(); url = 'http://127.0.0.1:%d/index.html' % srv.server_address[1]; asked = []; shots = []; errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, timezone_id='America/New_York', locale='zh-CN', has_touch=True, permissions=['geolocation'] if O.mode != 'denied' else [], geolocation={'latitude': LAT, 'longitude': LON, 'accuracy': 40})
        page = await ctx.new_page()
        page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and not (O.mode in ('nonet', 'nomodule') and 'Failed to load' in m.text) else None)

        async def outside(route):
            u = route.request.url
            if u.startswith('http://127.0.0.1'): return await (route.abort() if O.mode == 'nomodule' and '/nearby.js' in u else route.continue_())
            font = 'fonts.g' in u
            if not font: asked.append(u)
            if O.mode == 'nonet' and not font: return await route.abort()
            if O.hours == 'off' and 'nominatim' in u: return await route.abort()
            t0 = time.time(); body, info = await asyncio.to_thread(net.get, u)
            if not font: await asyncio.sleep(max(0, (float(O.late) if O.mode == 'slow' else info.get('seconds', 0.3)) - (time.time() - t0)))  # as long as it took when it was really fetched
            if not info['status']: return await route.abort()
            await route.fulfill(status=info['status'], headers={'content-type': info.get('type') or 'application/octet-stream', 'access-control-allow-origin': '*'}, body=body)
        await page.route('**/*', outside)
        await page.add_init_script("window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); %s }" % (O.now, '' if O.mode == 'first' else "localStorage.setItem(%s, %s);" % (json.dumps(O.key), json.dumps(json.dumps(ST)))))
        await page.add_init_script(SPY % json.dumps(O.mode))

        async def snap(name):
            f = '%s-%02d-%s.png' % (O.out, len(shots), name); await page.screenshot(path=f); shots.append(f)
        SAY = "(() => { const T = window.__TS2; return JSON.stringify(Object.keys(T.D.rows || {}).map(k => { const r = T.D.rows[k]; return [k, r.tz, r.te, r.nz, r.ne, r.item.near ? r.item.near.why.zh : '', r.item.id].concat(k === 'go' && T.D.bead && T.D.bead.say && T.D.bead.say.go ? ['the guardian: ' + T.D.bead.say.go[0].replace('{X}', r.te) + ' / ' + T.D.bead.say.go[1].replace('{X}', r.tz)] : []); })); })()"
        WIDTHS = "(() => { window.__words = {}; return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => { const L = window.__TS2.layout(); r(JSON.stringify(Object.keys(window.__words).map(Number).filter(y => y > L.capTop).sort((a, b) => a - b).map(y => { const e = window.__words[y]; return [y, e.s, Math.round(e.l), Math.round(e.r)]; }))); }))); })()"

        async def words(name):
            w = json.loads(await page.evaluate(WIDTHS)); half = [[y, s[:len(s) // 2] if len(s) % 2 == 0 and s[:len(s) // 2] == s[len(s) // 2:] else s, l, r] for y, s, l, r in w]
            print('  ', name, 'OVER THE EDGE' if any(l < 4 or r > 386 for _, _, l, r in half) else 'fits', '|', ' / '.join('%s [%d-%d]' % (s, l, r) for _, s, l, r in half))

        if O.mode == 'first':
            await page.goto(url); await page.wait_for_timeout(5000); await snap('first'); print('location asked:', await page.evaluate('JSON.stringify(window.__geoCalls)'))
            await page.wait_for_timeout(4000); await snap('first-later'); print('asked outside:', len(asked), '| state', await page.evaluate('window.__TS2.near ? window.__TS2.near().find.state : "?"'), '| inviting', await page.evaluate('!window.__TS2.D.person'), '| errors:', errs[:5])
            await b.close(); srv.shutdown(); sheet(shots); return
        await page.goto(url); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=90000); await page.wait_for_timeout(2500)
        print('location asked:', await page.evaluate('JSON.stringify(window.__geoCalls)'))
        T0 = "window.__TS2"
        if O.mode == 'open':
            # what the card said before any shop came: drawn by the engine from the same record
            print('the card as it was:', await page.evaluate("(() => { const T = window.__TS2, n = T.S.opened && T.S.opened.near; return JSON.stringify({ had: !!n }); })()"))
        else:
            await page.evaluate(T0 + ".askMood()"); await page.wait_for_timeout(1800); await page.evaluate(T0 + ".toEnergy('%s')" % O.mood); await page.wait_for_timeout(1700)
            await page.evaluate("(() => { const T = window.__TS2, m = T.V.mood; T.setEnergy(m, %s); window.__t0 = performance.now(); window.__t1 = null; const w = setInterval(() => { if (T.S.opened) { window.__t1 = performance.now(); clearInterval(w); } }, 16); T.confirmMood('%s', %s); })()" % (O.energy, O.mood, O.energy))
            await page.wait_for_timeout(700)
            if not await page.evaluate('window.__t1'): await snap('waiting')
            await page.wait_for_function('window.__t1', timeout=20000)
            print('cards made after', await page.evaluate('Math.round(window.__t1 - window.__t0)'), 'ms')
            await page.wait_for_timeout(3600)
        if O.mode == 'silent':
            await page.evaluate(T0 + ".goTo(2)"); await page.wait_for_timeout(2600); await snap('before-the-answer'); await words('before'); await page.evaluate("window.__let = true; window.__answer()"); await page.wait_for_timeout(200); await snap('looking')
        if O.mode == 'slow': await page.evaluate(T0 + ".goTo(2)"); await page.wait_for_timeout(1500); await snap('still-looking'); await words('still looking')
        await page.wait_for_timeout(12000 if O.mode in ('slow', 'silent') else 26000 if O.mode == 'never' else 2500 if O.mode == 'open' else 300)
        if O.try_ == 'why': await page.evaluate("(() => { const T = window.__TS2; ['go', 'eat', 'drink'].forEach(k => { T.V.why[k] = true; }); })()")
        if O.try_ == 'long': await page.evaluate("(() => { const T = window.__TS2, n = T.S.opened.near, L = [['The Metropolitan Conservatory of Botanical Sciences and Horticultural Research', ''], ['Grandmother Wu’s Original Hand-Pulled Noodle and Dumpling House of Lanternmere', '吴奶奶正宗兰州手工牛肉拉面饺子馆灯笼湖总店二楼'], ['Coffee, Tea & Everything In Between (Second Floor)', '']]; ['go', 'eat', 'drink'].forEach((k, i) => { if (n[k]) { n[k].name = L[i][0]; n[k].nameEn = ''; n[k].nameZh = L[i][1]; } }); T.compute(); T.sync(); })()")
        for i in (1, 2, 3):
            await page.evaluate(T0 + ".goTo(%d)" % i); await page.wait_for_timeout(2700); await snap('card%d' % i); await words('card %d' % i)
        print('the first places were in hand', await page.evaluate("window.__ready && window.__geoCalls.length ? (window.__ready - window.__geoCalls[0].t) + ' ms after the location was asked for' : 'not at all'"))
        for row in json.loads(await page.evaluate(SAY)): print('  ', ' | '.join(str(x) for x in row))
        print('state', await page.evaluate("(() => { const N = window.__TS2.near && window.__TS2.near(); if (!N || !N.find) return 'none'; const f = N.find; return JSON.stringify({ state: f.state, why: f.why, answered: f.answered, failed: f.failed, hours: f.hours, asked: f.asked, places: f.places().length, miss: N.miss }); })()"))
        if O.mode in ('denied', 'nonet', 'never'):  # the small line is tapped
            at = await page.evaluate("(() => { const L = window.__TS2.layout(); return L.near ? [L.cx, L.near.y] : null; })()"); print('the small line stands at', at)
            if at: await page.mouse.click(*at); await page.wait_for_timeout(500); await snap('tapped'); print('calls after the tap:', await page.evaluate('window.__geoCalls.length'), '| toast:', await page.evaluate("document.getElementById('toast').textContent"))
        if O.mode == 'nomodule':  # a tap on the small line loads the page again
            o = await page.evaluate('performance.timeOrigin'); at = await page.evaluate("(() => { const L = window.__TS2.layout(); return [L.cx, L.near.y]; })()"); await page.mouse.click(*at); await page.wait_for_timeout(2500); print('loaded again by the tap:', await page.evaluate('performance.timeOrigin') != o)
            await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=90000)
        before = await page.evaluate("JSON.stringify(Object.keys(window.__TS2.D.rows).map(k => window.__TS2.D.rows[k].tz + '/' + window.__TS2.D.rows[k].te))"); n0 = len(asked)
        await page.reload(); await page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 3', timeout=90000); await page.wait_for_timeout(4000)
        after = await page.evaluate("JSON.stringify(Object.keys(window.__TS2.D.rows).map(k => window.__TS2.D.rows[k].tz + '/' + window.__TS2.D.rows[k].te))")
        kept = await page.evaluate("localStorage.getItem(%s)" % json.dumps(O.key)) or ''
        kept += await page.evaluate('JSON.stringify(sessionStorage)')
        print('same after a reload:', before == after, '| position kept anywhere:', any(str(x)[:7] in kept for x in (LAT, LON)), '| asked outside:', len(asked), 'of which hours', sum('nominatim' in u for u in asked), net.told, '| errors:', errs[:6])
        await b.close()
    srv.shutdown(); sheet(shots)


def sheet(shots):
    tiles = [Image.open(f).convert('RGB').resize((390, 844), Image.LANCZOS) for f in shots]; sh = Image.new('RGB', (len(tiles) * 394, 844), (8, 8, 10))
    for i, t in enumerate(tiles): sh.paste(t, (i * 394, 0))
    sh.save(O.out + '-sheet.jpg', quality=86); print('sheet', O.out + '-sheet.jpg')

asyncio.run(main())
