#!/usr/bin/env python3
"""The record of use (src/log.js), tried in a headless browser.

Nothing here reaches a real service. In the parts that use the real address (stub, birth) the page's own fetch and sendBeacon
are replaced by ones that only write down what they were given; in every part a request to any host but this machine's is
refused before it leaves (the fonts are answered here with an empty sheet). The key is shaped like a project token and is not one.

Usage: python3 test/log.py [public] [nokey] [stub] [birth] [server]      (all five when none is named)
  public  the public page (docs/): no record, no call of fetch or sendBeacon, no request but its own files and the fonts
  nokey   a demo copy made without --log-key: the same
  stub    a demo copy made with a key, its sender replaced: what would be sent, event by event; a second visit
  birth   the same with --log-birth: the birthday goes, exactly as typed, and the notice says so
  server  a demo copy pointed at a small server on this machine: the events really arrive, by fetch and by beacon
Must end "the record of use: N checks, 0 failed"."""
import asyncio, functools, http.server, json, pathlib, subprocess, sys, tempfile, threading
from urllib.parse import urlparse
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
KEY = 'phc_TESTONLYnotarealkey0000000000'
BIRTH, PAIR, NOW = '1995-06-10', ('Jay', '1993-02-08'), '2026-12-02T13:00:00'  # made up, all of them
CHECKS = [0, 0]
def check(ok, what):
    CHECKS[0] += 1; CHECKS[1] += 0 if ok else 1; print(('  ok    ' if ok else '  FAIL  ') + what)

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def serve(folder):
    s = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(folder))); threading.Thread(target=s.serve_forever, daemon=True).start(); return s
class Collector(http.server.BaseHTTPRequestHandler):  # stands where the service would: takes what is posted, and notes the address it came from
    got = []
    def cors(self):
        self.send_header('Access-Control-Allow-Origin', self.headers.get('Origin') or '*'); self.send_header('Access-Control-Allow-Credentials', 'true')
        self.send_header('Access-Control-Allow-Headers', self.headers.get('Access-Control-Request-Headers') or '*'); self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    def do_OPTIONS(self):
        Collector.got.append({'method': 'OPTIONS', 'path': self.path}); self.send_response(204); self.cors(); self.end_headers()
    def do_POST(self):
        body = self.rfile.read(int(self.headers.get('Content-Length') or 0)).decode('utf-8')
        Collector.got.append({'method': 'POST', 'path': self.path, 'type': self.headers.get('Content-Type'), 'origin': self.headers.get('Origin'), 'from': self.client_address[0], 'body': body})
        self.send_response(200); self.cors(); self.send_header('Content-Type', 'application/json'); self.end_headers(); self.wfile.write(b'{"status": 1}')
    def log_message(self, *a): pass

def build_demo(*args):
    out = pathlib.Path(tempfile.mkdtemp(prefix='ts-log-')); r = subprocess.run([sys.executable, str(ROOT / 'build.py'), 'demo', str(out)] + list(args), capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
    return out, r.stdout.strip().splitlines()[-1]

# Put in before the page's own scripts: every call of fetch and sendBeacon is written down; with STUB, those to the service are answered here and go nowhere.
SPY = """(() => { const STUB = %s, of = window.fetch, ob = navigator.sendBeacon && navigator.sendBeacon.bind(navigator); window.__CALLS = [];
  const note = (via, url, type, body) => { const T = window.__TS2, V = T && T.V, t = performance.now() / 1000;
    const moving = !!(V && (V.flash || V.mood || V.pos !== V.to || (V.t0 !== null && t - V.t0 < 2.2) || [1, 2, 3].some((i) => V.ign[i] !== null && V.ign[i] < 1e8 && t - V.ign[i] < 0.95)));
    const rec = { via, url: String(url), type: type || '', body: body || '', moving, hidden: document.hidden }; window.__CALLS.push(rec); };
  window.fetch = function (url, o) { const u = String(url && url.url || url); if (STUB && /posthog/.test(u)) { note('fetch', u, o && o.headers && o.headers['Content-Type'], o && o.body); return Promise.resolve(new Response('{"status": 1}', { status: 200 })); } note('fetch', u); return of.apply(this, arguments); };
  if (ob) navigator.sendBeacon = function (url, data) { const u = String(url); if (STUB && /posthog/.test(u)) { if (data && data.text) data.text().then((s) => note('beacon', u, data.type, s)); else note('beacon', u, '', String(data)); return true; } note('beacon', u); return ob(url, data); };
})();"""
BEAD = """async (plan) => { const T = window.__TS2, V = T.V, c = document.getElementById('sky'), K = window.TSCard, Sc = window.TSScene, wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const at = (a) => { const L = T.layout(), sl = Sc.slot(L, { pos: V.pos, peek: 0 }, 0), k = sl.w / K.W, p = Sc.beadXY(a), r = c.getBoundingClientRect(); return [r.left + sl.x + p[0] * k, r.top + sl.y + p[1] * k]; };
  const ev = (t, xy) => c.dispatchEvent(new PointerEvent(t, { clientX: xy[0], clientY: xy[1], pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true }));
  let a = V.bead.a; const read = []; ev('pointerdown', at(a)); await wait(80);
  for (const [da, ms] of plan) { for (let i = 1; i <= 8; i++) { ev('pointermove', at(a + da * i / 8)); await wait(30); } a += da; await wait(ms); read.push(V.bead.say && V.bead.say.house); }
  ev('pointerup', at(a)); return read; }"""
HIDE = "(() => { Object.defineProperty(document, 'hidden', { get: () => true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); })()"
T = 'window.__TS2'

async def main():
    only = [a for a in sys.argv[1:] if a in ('public', 'nokey', 'stub', 'birth', 'server')] or ['public', 'nokey', 'stub', 'birth', 'server']
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])

        async def open_in(ctx, url, stub, store_key, st=None):  # a new tab in this context: what the browser keeps for the site is shared, what it keeps for the tab is new
            page = await ctx.new_page(); page.seen, page.refused, page.said = [], [], []
            page.on('request', lambda r: page.seen.append(r.url))
            page.on('console', lambda m: page.said.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
            page.on('pageerror', lambda e: page.said.append('PAGEERROR ' + str(e)))
            seed = "window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); %s }" % (NOW, ("if (!localStorage.getItem('%s')) localStorage.setItem('%s', %s);" % (store_key, store_key, json.dumps(json.dumps(st)))) if st else '')
            await page.add_init_script(seed); await page.add_init_script(SPY % ('true' if stub else 'false'))
            await page.goto(url); await page.wait_for_function(T + ' && ' + T + '.layout() && ' + T + '.V.boot >= 3', timeout=40000)
            return page
        async def context():
            ctx = await browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1, timezone_id='America/New_York', locale='zh-CN', has_touch=True, accept_downloads=True)
            async def guard(route):  # nothing leaves this machine
                host = urlparse(route.request.url).hostname or ''
                if host in ('127.0.0.1', 'localhost'): await route.continue_()
                elif host == 'fonts.googleapis.com': await route.fulfill(status=200, content_type='text/css', body='')
                else:
                    for pg in ctx.pages: pg.refused.append(route.request.url)
                    await route.abort()
            await ctx.route('**/*', guard); return ctx
        async def calls(page): return await page.evaluate('window.__CALLS')
        async def events(page):  # what was handed to the (replaced) sender, one event after another, with how each batch went
            out = []
            for c in await calls(page):
                if '/batch/' in c['url'] and c['body']:
                    b = json.loads(c['body'])
                    for e in b['batch']: out.append(dict(e, _via=c['via'], _url=c['url'], _type=c['type'], _key=b.get('api_key'), _moving=c['moving'], _hidden=c['hidden']))
            return sorted(out, key=lambda e: (e['properties']['visit'], e['properties']['seq']))
        def show(e):
            pr = {k: v for k, v in e['properties'].items() if k not in ('$session_id', '$current_url', '$lib', 'build', 'rev')}
            return '%2d.%-2d %-9s %s' % (e['properties']['visit'], e['properties']['seq'], e['event'], json.dumps(pr, ensure_ascii=False))
        async def settle(page, ms=2600):  # long enough for the page to come to rest and for what is waiting to be handed over
            await page.wait_for_timeout(ms)
        async def fill_profile(page):
            L = await page.evaluate('(() => { const l = ' + T + '.layout(); return { x: l.cardX + l.cardW / 2, y: l.cardY + l.cardW * 0.68 }; })()')
            await page.mouse.click(L['x'], L['y']); await page.wait_for_selector('#sheetMe:not([hidden])', timeout=8000)
            await page.fill('#birth', BIRTH); await page.locator('#gender .chip').nth(0).click()
            for i in (0, 8, 9): await page.locator('#diet .chip').nth(i).click()  # no pork, no spicy, no alcohol
            await page.click('#meDone'); await page.wait_for_selector('#sheetMe', state='hidden')
        async def deal(page, mood='calm', energy=0.35):
            await page.evaluate(T + '.askMood()'); await page.wait_for_timeout(700)
            await page.evaluate(T + '.toEnergy("%s")' % mood); await page.wait_for_function(T + '.V.mood && ' + T + '.V.mood.step === "energy"'); await page.wait_for_timeout(700)
            await page.evaluate('%s.setEnergy(%s.V.mood, %s); %s.confirmMood("%s", %s)' % (T, T, energy, T, mood, energy))
            await page.wait_for_function(T + '.D.open && !' + T + '.V.mood && !' + T + '.V.flash', timeout=20000); await page.wait_for_timeout(1800)
        async def cards(page):
            for i in (2, 3):
                await page.evaluate(T + '.goTo(%d)' % i); await page.wait_for_timeout(1900)
            await page.evaluate(T + '.goTo(0)'); await page.wait_for_timeout(1200)
        async def entrance_over(page):
            await page.wait_for_function('%s.V.dutyKey && !%s.V.duty && %s.V.t0 !== null && performance.now() / 1000 - %s.V.t0 > 3' % (T, T, T, T), timeout=30000); await page.wait_for_timeout(600)
        async def journey(page):  # one visitor's first time through: fills in, answers, turns the three cards, reads two houses, looks under the leaf, saves a picture, changes the language, adds someone, and something breaks
            await fill_profile(page); await entrance_over(page)
            await deal(page); await cards(page)
            read = await page.evaluate(BEAD, [[0.62, 1300], [0.55, 1300]]); await page.wait_for_timeout(900)
            await page.evaluate(T + '.toggleBz()'); await page.wait_for_timeout(1500)
            await page.click('#saveBtn'); await page.click('#savePng'); await page.wait_for_selector('#preview img', timeout=20000); await page.keyboard.press('Escape'); await page.wait_for_timeout(300)
            await page.evaluate(T + '.toggleBz()'); await page.wait_for_timeout(900)
            await page.click('#setBtn'); await page.locator('#lang .chip').nth(2).click(); await page.wait_for_timeout(500)
            await page.click('#editMe'); await page.fill('#pairName', PAIR[0]); await page.fill('#pairBirth', PAIR[1]); await page.click('#meDone'); await page.wait_for_selector('#sheetMe', state='hidden')
            await page.evaluate('setTimeout(function () { nothingByThisName(); }, 0)'); await page.wait_for_timeout(400)
            return read
        async def no_record(name, url, store_key):  # the public page, and a demo copy without a key
            ctx = await context(); page = await open_in(ctx, url, False, store_key)
            read = await journey(page)
            await page.click('#saveBtn'); await page.click('#saveGif'); await page.wait_for_timeout(2500); await page.keyboard.press('Escape')  # the moving picture asks another site for its encoder: an old habit of the page, nothing to do with the record
            await settle(page); await page.evaluate(HIDE); await page.wait_for_timeout(600)
            hosts = {}
            for u in page.seen: h = urlparse(u).hostname or urlparse(u).scheme; hosts[h] = hosts.get(h, 0) + 1
            print('  every request the browser saw, by host:', json.dumps(hosts, sort_keys=True)); print('  refused before it left this machine:', page.refused or 'nothing')
            c = await calls(page); keys = await page.evaluate("Object.keys(localStorage).concat(Object.keys(sessionStorage)).sort()")
            check(await page.evaluate("typeof window.TSLog") == 'undefined', name + ': there is no TSLog in the page')
            check(len(c) == 0, name + ': fetch and sendBeacon were called %d times in all' % len(c))
            check(not any('log' in k for k in keys), name + ': nothing of a record is kept in the browser (what is kept: %s)' % ', '.join(keys))
            check(set(hosts) <= {'127.0.0.1', 'fonts.googleapis.com', 'fonts.gstatic.com', 'unpkg.com', 'blob'}, name + ': requests went to this machine (the page’s own files), the fonts, and for the moving picture unpkg.com: nowhere else')
            check(not any('posthog' in u for u in page.seen), name + ': no request to the service')
            check(read == [x for x in read if x] and len(read) == 2, name + ': the journey itself ran (houses read with the bead: %s)' % read)
            await ctx.close()

        if 'public' in only:
            print('\n== public: the public page, served from docs/ =='); site = serve(ROOT / 'docs')
            await no_record('public', 'http://127.0.0.1:%d/index.html' % site.server_address[1], 'todays-sign-v5'); site.shutdown()
        if 'nokey' in only:
            print('\n== nokey: a demo copy made without --log-key =='); folder, said = build_demo(); print('  build.py said:', said); site = serve(folder)
            await no_record('nokey', 'http://127.0.0.1:%d/index.html' % site.server_address[1], 'todays-sign-demo-v1'); site.shutdown()

        if 'stub' in only:
            print('\n== stub: a demo copy made with a key, to the real address, its sender replaced =='); folder, said = build_demo('--log-key=' + KEY); print('  build.py said:', said); site = serve(folder)
            url = 'http://127.0.0.1:%d/index.html' % site.server_address[1]; ctx = await context(); page = await open_in(ctx, url, True, 'todays-sign-demo-v1')
            read = await journey(page); await settle(page, 3500)
            before = await events(page); await page.evaluate(T + '.toggleBz()'); await page.wait_for_timeout(500); await page.evaluate(HIDE); await page.wait_for_timeout(700)  # one more thing done, and the page put away at once
            ev = await events(page); names = [e['event'] for e in ev]
            print('  what would have been sent, event by event (visit.step  name  fields):')
            for e in ev: print('   ' + show(e))
            want = ['$pageview', 'profile', 'mood', 'energy', 'deal', 'turn', 'turn', 'turn', 'bead', 'bead', 'pillars', 'picture', 'lang', 'pair', 'error', 'pillars']
            it = iter(names); check(all(w in it for w in want), 'stub: in this order: ' + ' '.join(want) + '   (got: ' + ' '.join(names) + ')')
            by = lambda n: [e['properties'] for e in ev if e['event'] == n]
            o = by('$pageview')[0]; check(o['how'] == 'load' and o['visit'] == 1 and o['first'] is True and o['profile'] is False and o['lang'] == 'both' and o['nav'] == 'zh-hans' and o['w'] == 390 and o['h'] == 844 and o['home'] is False and o['device'] == 'desktop' and o['page'] is True, 'stub: the page opened: first visit, nothing filled in yet, both languages, 390 by 844')
            pf = by('profile')[0]; check({k: pf[k] for k in ('how', 'sun', 'dm', 'age', 'time', 'sex', 'lang', 'diet', 'nodrink')} == {'how': 'new', 'sun': 'gemini', 'dm': 'water', 'age': '30-39', 'time': False, 'sex': 'f', 'lang': 'both', 'diet': ['pork', 'spicy'], 'nodrink': True}, 'stub: what was filled in, made coarse: ' + json.dumps({k: pf[k] for k in ('sun', 'dm', 'age', 'time', 'sex', 'diet', 'nodrink')}))
            check(by('mood')[0]['mood'] == 'calm' and by('energy')[0]['e'] == 0.35 and by('energy')[0]['level'] == 1 and by('deal')[0]['mood'] == 'calm' and by('deal')[0]['e'] == 0.35, 'stub: the mood, the energy and the deal')
            picks = await page.evaluate(T + '.D.picks.map((p) => p.item.id)'); tn = by('turn'); check([t['card'] for t in tn] == ['go', 'eat', 'drink'] and [t['pick'] for t in tn] == picks and all(t['fresh'] for t in tn), 'stub: the three cards turned, each with its pick: ' + ', '.join(picks))
            bd = [b for b in by('bead') if b['how'] == 'read']; check([b['house'] for b in bd] == read and all(b.get('guard') in ('sun', 'venus') for b in bd), 'stub: the bead read houses %s, with %s on duty' % (read, bd[0].get('guard') if bd else '?'))
            check(by('picture')[0] == dict(by('picture')[0], how='png', face='pillars') and by('lang')[0]['to'] == 'en' and by('lang')[0]['from'] == 'both' and by('pair')[0]['on'] is True and by('pair')[0]['named'] is True, 'stub: a picture saved (of the pillars), the language changed to English, a second person added')
            er = by('error')[0]; check(er['kind'] == 'error' and er['type'] == 'ReferenceError' and er['src'] == 'page' and set(er) <= {'kind', 'type', 'src', 'line', 'col', 'visit', 'seq', '$session_id', '$current_url', '$lib', 'build', 'rev'}, 'stub: the error caught: its sort and where, none of its words: ' + json.dumps({k: er[k] for k in ('kind', 'type', 'src', 'line', 'col')}))
            ids = {e['distinct_id'] for e in ev}; sids = {e['properties']['$session_id'] for e in ev}; v1 = list(ids)[0]
            check(len(ids) == 1 and len(sids) == 1 and len(v1) == 36 and v1[14] == '4' and list(sids)[0][14] == '7', 'stub: one visitor (%s) and one visit (%s) on every event' % (v1, list(sids)[0]))
            check(all(e['_url'] == 'https://us.i.posthog.com/batch/' and e['_key'] == KEY and e['_type'].startswith('text/plain') for e in ev), 'stub: all to https://us.i.posthog.com/batch/ with the key, as text/plain')
            whole = json.dumps(await calls(page), ensure_ascii=False)
            check(BIRTH not in whole and '1995' not in whole and PAIR[0] not in whole and PAIR[1] not in whole and '1993' not in whole, 'stub: no birthday (%s), no name (%s) and nothing of the other person anywhere in what would be sent' % (BIRTH, PAIR[0]))
            check('$ip' not in whole and 'geoip' not in whole, 'stub: no address (IP) is written into anything')
            check(all(e['_via'] == 'fetch' and not e['_moving'] and not e['_hidden'] for e in before) and len(before) >= 15, 'stub: while the page was open, %d events went by fetch, none of them while something was moving' % len(before))
            last = [e for e in ev if e not in before]; check(len(last) >= 1 and all(e['_via'] == 'beacon' and e['_hidden'] for e in last) and last[-1]['event'] == 'pillars', 'stub: put away, what was left (%s) went by beacon' % ' '.join(e['event'] for e in last))
            n1 = await page.evaluate("document.getElementById('logNoteSet') && !document.getElementById('logNoteSet').hidden ? document.getElementById('logNoteSet').textContent : ''"); n2 = await page.evaluate("document.getElementById('logNoteMe') ? document.getElementById('logNoteMe').textContent : ''")
            check(n1.startswith('This demo keeps a record') and 'PostHog' in n1 and n1 == n2, 'stub: the notice stands in the settings and under the birthday (English now): ' + n1[:74] + '…')
            await page.click('#setBtn'); await page.locator('#lang .chip').nth(1).click(); await page.wait_for_timeout(600); n3 = await page.evaluate("document.getElementById('logNoteSet').textContent"); await page.keyboard.press('Escape')
            check(n3.startswith('这个试用版会记录') and 'PostHog' in n3, 'stub: and in Chinese when Chinese is chosen: ' + n3[:40] + '…')
            dump = await page.evaluate('window.TSLog.dump()'); stt = await page.evaluate('window.TSLog.status()')
            check(len(dump) >= len(ev) and dump[0]['event'] == 'open' and dump[1]['sent'] == 'yes', 'stub: TSLog.dump() shows the device’s own record: %d rows, the first two: %s' % (len(dump), json.dumps(dump[:2], ensure_ascii=False)))
            check(stt['sending'] is True and stt['visitor'] == v1 and stt['visit'] == 1 and stt['host'] == 'https://us.i.posthog.com', 'stub: TSLog.status(): ' + json.dumps(stt))
            hints = [s for s in page.said if 'willReadFrequently' in s]; said = [s for s in page.said if 'nothingByThisName' not in s and s not in hints]
            check(not said, 'stub: the console is clean but for the error made on purpose' + (' and %d of Chrome’s hints about reading pixels back, which the page draws without this file too' % len(hints) if hints else '') + ': ' + (str(said[:4]) if said else 'yes')); check(not page.refused, 'stub: nothing tried to leave this machine: ' + str(page.refused or 'right'))
            page2 = await open_in(ctx, url, True, 'todays-sign-demo-v1'); await entrance_over(page2); await page2.evaluate(T + '.goTo(1)'); await page2.wait_for_timeout(2200); await settle(page2, 3200); await page2.evaluate(HIDE); await page2.wait_for_timeout(600)
            ev2 = await events(page2); print('  a second visit (another tab, the same browser):')
            for e in ev2: print('   ' + show(e))
            o2 = [e for e in ev2 if e['event'] == '$pageview']; t2 = [e for e in ev2 if e['event'] == 'turn']
            check(len(o2) == 1 and o2[0]['distinct_id'] == v1 and o2[0]['properties']['visit'] == 2 and o2[0]['properties']['first'] is False and o2[0]['properties']['profile'] is True and o2[0]['properties']['dealt'] is True and o2[0]['properties']['$set']['visits'] == 2, 'stub: the second visit carries the same visitor (%s) and visit 2, with what was filled in and dealt already there' % o2[0]['distinct_id'] if o2 else 'stub: the second visit')
            check(len(t2) == 1 and t2[0]['properties']['card'] == 'go' and t2[0]['properties']['fresh'] is False and t2[0]['properties']['$session_id'] not in sids, 'stub: and a visit number of its own; the card looked at again is marked as not newly dealt')
            await page2.reload(); await page2.wait_for_function(T + ' && ' + T + '.V.boot >= 3'); await entrance_over(page2); await settle(page2, 3200); ev3 = [e for e in await events(page2) if e['event'] == '$pageview']
            check(len(ev3) == 1 and ev3[0]['properties']['how'] == 'reload' and ev3[0]['properties']['visit'] == 2, 'stub: the page loaded again in the same tab is still visit 2 (' + (ev3[0]['properties']['how'] if ev3 else 'nothing sent') + ')')
            await ctx.close(); site.shutdown()

        if 'birth' in only:
            print('\n== birth: the same, made with --log-birth =='); folder, said = build_demo('--log-key=' + KEY, '--log-birth'); print('  build.py said:', said); site = serve(folder)
            ctx = await context(); page = await open_in(ctx, 'http://127.0.0.1:%d/index.html' % site.server_address[1], True, 'todays-sign-demo-v1')
            await fill_profile(page); await entrance_over(page); await settle(page, 3000); ev = await events(page); pf = [e['properties'] for e in ev if e['event'] == 'profile']
            for e in ev: print('   ' + show(e))
            check(len(pf) == 1 and pf[0].get('birth') == BIRTH and pf[0].get('btz') == 'here' and 'btime' not in pf[0], 'birth: with the switch on, the birthday goes exactly as typed (%s), with its zone, and no time since none was given' % (pf[0].get('birth') if pf else '?'))
            check(all(BIRTH not in json.dumps(e) for e in ev if e['event'] != 'profile'), 'birth: and only in the one event that is about what was filled in')
            n = await page.evaluate("[document.getElementById('logNoteMe').textContent, document.querySelector('#sheetMe [data-i=\"meNote\"]').hidden]")
            check('生日' in n[0] and n[1] is True, 'birth: the notice says the birthday is recorded, and the page’s own line that it stays on the device is taken down: ' + n[0][:46] + '…')
            await ctx.close(); site.shutdown()

        if 'server' in only:
            print('\n== server: a demo copy pointed at a small server on this machine =='); Collector.got = []
            col = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Collector); threading.Thread(target=col.serve_forever, daemon=True).start()
            folder, said = build_demo('--log-key=' + KEY, '--log-host=http://127.0.0.1:%d' % col.server_address[1]); print('  build.py said:', said); site = serve(folder)
            url = 'http://127.0.0.1:%d/index.html' % site.server_address[1]; ctx = await context(); page = await open_in(ctx, url, False, 'todays-sign-demo-v1')
            await fill_profile(page); await entrance_over(page); await deal(page); await settle(page, 3500)
            posts = [g for g in Collector.got if g['method'] == 'POST']; n_open = len(posts)
            await page.evaluate(T + '.goTo(2)'); await page.wait_for_timeout(1500); await page.goto('about:blank'); await page.wait_for_timeout(1200)  # a card turned, and the page left at once: what was waiting has to go with a beacon
            posts = [g for g in Collector.got if g['method'] == 'POST']; got = [dict(e, _n=i) for i, g in enumerate(posts) for e in json.loads(g['body'])['batch']]; names = [e['event'] for e in got]
            page2 = await open_in(ctx, url, False, 'todays-sign-demo-v1'); await entrance_over(page2); await settle(page2, 3500); await page2.goto('about:blank'); await page2.wait_for_timeout(1000)
            posts2 = [g for g in Collector.got if g['method'] == 'POST'][len(posts):]; got2 = [e for g in posts2 for e in json.loads(g['body'])['batch']]
            print('  the server took %d posts in the first visit and %d in the second (and %d questions asked first: OPTIONS)' % (len(posts), len(posts2), len([g for g in Collector.got if g['method'] == 'OPTIONS'])))
            print('  events as they arrived:', ' '.join(names), '|', ' '.join(e['event'] for e in got2))
            print('  three of the bodies, as the server took them:')
            for g in (posts[0], posts[-1], posts2[0]):
                print('   POST %s  Content-Type: %s  Origin: %s  from %s' % (g['path'], g['type'], g['origin'], g['from'])); print('   ' + json.dumps(json.loads(g['body']), ensure_ascii=False))
            it = iter(names); check(all(w in it for w in ['$pageview', 'profile', 'mood', 'energy', 'deal', 'turn', 'turn']), 'server: the events arrived, in order')
            check(all(g['path'] == '/batch/' and g['type'].startswith('text/plain') and g['origin'] == 'http://127.0.0.1:%d' % site.server_address[1] for g in posts + posts2) and not [g for g in Collector.got if g['method'] == 'OPTIONS'], 'server: each a plain POST to /batch/ from the page’s own address, with no question asked first')
            check(n_open >= 1 and len(posts) > n_open and got[-1]['event'] == 'turn' and got[-1]['properties']['card'] == 'eat' and got[-1]['_n'] >= n_open, 'server: the card turned just before the page was left still arrived (post %d of %d, sent as the page went)' % (got[-1]['_n'] + 1, len(posts)))
            a, b = got[0], got2[0]; check(b['event'] == '$pageview' and a['distinct_id'] == b['distinct_id'] and a['properties']['visit'] == 1 and b['properties']['visit'] == 2 and a['properties']['$session_id'] != b['properties']['$session_id'], 'server: the second visit carries the same visitor id (%s) and a higher visit count (%d then %d)' % (b['distinct_id'], a['properties']['visit'], b['properties']['visit']))
            whole = json.dumps(Collector.got); check(BIRTH not in whole and '1995' not in whole, 'server: no birthday in anything the server took')
            check(all(g['from'] == '127.0.0.1' for g in posts), 'server: the address the events came from is what the server itself saw (%s); the page sent none' % posts[0]['from'])
            check(not page.refused and not page2.refused, 'server: nothing tried to leave this machine')
            await ctx.close(); site.shutdown(); col.shutdown()
        await browser.close()
    print('\nthe record of use: %d checks, %d failed' % (CHECKS[0], CHECKS[1])); sys.exit(1 if CHECKS[1] else 0)
asyncio.run(main())
