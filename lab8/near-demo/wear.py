"""wear.py <site folder> <out prefix> [--sky wind|cold|snow|rain|cool|mild|hot|none|slow|real] [--answer no|yes] [--lang zh|en|both] [--mood calm] [--energy 0.55] [--now 2026-12-23T12:40:00]
[--w 390 --h 844] [--spot union|flushing|abroad|refused] [--gender f|m|] [--birth 1995-06-14] [--hour 09:30|none] [--reduced] [--cards 1,2] [--backs] [--again N: come back N times the same day]
[--old <folder>: the cards are dealt by that page, and this one is then opened with what it kept] [--then <time>: when it is opened] [--key w|Enter: the third question answered from the keyboard]
[--touch: the bead and the five charms of the card of the clothes, touched one by one] [--save 1,2: these cards kept as pictures, with the page's own button]
The third question and the card of the clothes, for a made-up person, by taps: the page of the energy, the cards, their backs. The weather is made up (--sky), but for real, which is one real
reply kept by net.py. Prints the outfit, its words, what was asked of the weather service, how large the words on the back are, and every error of the page; writes <out prefix>-sheet.jpg."""
import argparse, functools, http.server, json, pathlib, sys, threading, time
sys.dont_write_bytecode = True
sys.path[:0] = [str(pathlib.Path(__file__).resolve().parent), str(pathlib.Path(__file__).resolve().parents[1] / 'nearby')]
import net, sky
from PIL import Image
from playwright.sync_api import sync_playwright
A = argparse.ArgumentParser(); A.add_argument('folder'); A.add_argument('out')
for k, v in dict(sky='wind', answer='no', lang='zh', mood='calm', energy='0.55', now='2026-12-23T12:40:00', w='390', h='844', spot='union', gender='f', birth='1995-06-14', hour='09:30', city='chengdu', cards='1,2', again='0', scale='2', old='', then='', key='', save='').items(): A.add_argument('--' + k, default=v)
for k in ('reduced', 'backs', 'touch'): A.add_argument('--' + k, action='store_true')
O = A.parse_args(); errs, shots, asked, clock = [], [], [], [O.now]
SPOT = {'union': (40.7359, -73.9911), 'flushing': (40.7596, -73.8300), 'abroad': (35.6595, 139.7005), 'refused': None}[O.spot]; T = 'window.__TS2'; KEY = 'todays-sign-near-v1'


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve(folder):
    v = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(pathlib.Path(folder).resolve()))); threading.Thread(target=v.serve_forever, daemon=True).start(); return v


def outside(route):
    u = route.request.url
    if u.startswith(('http://127.0.0.1', 'data:', 'blob:')): return route.continue_()
    if 'api.weather.gov' in u:
        asked.append(u); body = sky.reply(u, O.sky, clock[0]); return route.abort() if body is None else route.fulfill(status=200, headers={'content-type': 'application/geo+json', 'access-control-allow-origin': '*'}, body=body)
    body, info = net.get(u)
    if not info.get('status'): return route.abort()
    route.fulfill(status=info['status'], headers={'content-type': info.get('type') or 'application/octet-stream', 'access-control-allow-origin': '*'}, body=body)


# every card as it stands on the page: name, small line, the line under the name, the whole back
WHAT = "(() => { const D = window.__TS2.D, o = {}; Object.keys(D.rows).forEach(k => { const r = D.rows[k], n = r.item.near; o[k] = [r.tz, r.te, r.nz, r.ne, n ? (n.fit || n.why).zh : '', r.full ? r.full.map(b => b.zh).join(' ') : '']; }); return o; })()"
WORDS = """() => { const T = window.__TS2, w = T.S.opened.wear; if (!w) return 'no clothes'; const t = window.TSWear.words(w, window.TSEngine), L = T.layout(); T.V.pos = T.V.to = 1; return [['outer', 'top', 'dress', 'bottom', 'shoes', 'accent', 'extra', 'main', 'el', 'who'].map(k => k + ' ' + (w[k] || '-')).join(', '), JSON.stringify(w.wx), JSON.stringify(w.buy), t.name.join(' / '), t.note.join(' / '), t.fit.zh, t.fit.en].concat(t.full.map(b => b.t.zh + ': ' + b.zh)).concat(t.full.map(b => b.t.en + ': ' + b.en)).join('\\n'); }"""
SIZES = """() => { const T = window.__TS2, L = T.layout(), out = []; T.D.picks.forEach((q, k) => { const i = k + 1, was = T.V.back, pos = T.V.pos; T.V.pos = i; T.V.back = { i: i, a: 0, b: 1, t: -9 }; const st = T.state(60); (st.back ? st.back.pages : []).forEach(p => out.push(i + p.lang + ' ' + (window.TSScene.backPage(st, p, L.cardW * (window.devicePixelRatio || 1))._at * L.cardW / 880).toFixed(1))); T.V.back = was; T.V.pos = pos; }); return out.join('  '); }"""
# where a thing can be touched: the middle of all the points the page itself takes for it
WHERE = """() => { const T = window.__TS2, L = T.layout(), at = {}; for (let y = L.cardY; y < L.cardY + L.cardH; y += 3) for (let x = L.cardX; x < L.cardX + L.cardW; x += 3) { const z = T.hitAt({ x: x, y: y }); if (!z) continue; const k = z.zone === 'bead' ? 'bead' : z.five !== undefined ? 'five' + z.five : ''; if (k) (at[k] = at[k] || []).push([x, y]); } Object.keys(at).forEach(k => { const n = at[k].length; at[k] = [at[k].reduce((a, p) => a + p[0], 0) / n, at[k].reduce((a, p) => a + p[1], 0) / n]; }); return at; }"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); srv = serve(O.folder)
    kw = dict(permissions=['geolocation'], geolocation={'latitude': SPOT[0], 'longitude': SPOT[1], 'accuracy': 40}) if SPOT else {}
    ctx = b.new_context(viewport={'width': int(O.w), 'height': int(O.h)}, device_scale_factor=float(O.scale), timezone_id='America/New_York', locale='zh-CN', has_touch=True, accept_downloads=True, reduced_motion='reduce' if O.reduced else 'no-preference', **kw)
    page = None

    def visit(at, stored): # a page opened at the page's clock, with this in its storage
        global page
        if page: page.close()
        page = ctx.new_page(); page.on('pageerror', lambda e: errs.append('pageerror: ' + str(e))); page.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load' not in m.text else None); page.route('**/*', outside)
        page.add_init_script("window.__TS_NOW = new Date('%s').getTime(); if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.clear(); const k = %s; Object.keys(k).forEach(x => localStorage.setItem(x, k[x])); }" % (clock[0], json.dumps(stored)))
        page.goto('http://127.0.0.1:%d/index.html' % at.server_address[1]); page.wait_for_function(T + ' && ' + T + '.layout() && ' + T + '.V.boot >= 2', timeout=90000)
        page.evaluate("(() => { const m = document.getElementById('moonContinue'); if (m && window.__TS2.V.duty) m.click(); })()"); page.wait_for_function(T + '.V.boot >= 3', timeout=60000); page.wait_for_timeout(1200)

    def snap(name): f = '%s-%s.png' % (O.out, name); page.screenshot(path=f); shots.append(f)
    def middle(js): return page.evaluate(js)
    def tap(): page.mouse.click(*middle("() => { const L = window.__TS2.layout(); return [L.cx, L.cardY + L.cardH * 0.42]; }"))
    def go(i, wait=2600): page.evaluate(T + '.goTo(%d)' % i); page.wait_for_timeout(wait)
    def stored(): return page.evaluate('() => { const o = {}; Object.keys(localStorage).forEach(k => { o[k] = localStorage.getItem(k); }); return o; }')
    def kept(all_): return json.loads(all_[KEY]).get('opened')

    def asks(): # the mood, then how much is left
        page.evaluate(T + '.askMood()'); page.wait_for_timeout(900); page.evaluate(T + ".toEnergy('%s')" % O.mood); page.wait_for_timeout(900); page.evaluate('(() => { const T = window.__TS2; T.setEnergy(T.V.mood, %s); })()' % O.energy); page.wait_for_timeout(1500)

    def answer(): # one tap on one of the two buttons (on the only one, where a page has but one), or a key
        at = middle("() => { const L = window.__TS2.layout(), M = L.mood, q = %s; return [q.x + q.w / 2, q.y + q.h / 2, !!M.done]; }" % ('M.ok' if O.answer == 'no' else 'M.done || M.ok')); t0 = time.time()
        page.keyboard.press(O.key) if O.key and at[2] else page.mouse.click(at[0], at[1]); page.wait_for_timeout(160); snap('lit')
        page.wait_for_function(T + '.S.opened', timeout=40000); print('two buttons:', at[2], '| dealt after %.1f s' % (time.time() - t0)); page.wait_for_timeout(3400)

    fresh = {KEY: json.dumps({'lang': O.lang, 'birth': O.birth, 'btime': '' if O.hour == 'none' else O.hour, 'btz': 'here' if O.hour == 'none' else O.city, 'gender': O.gender, 'R': {}, 'askedHour': True, 'hintSwipe': True, 'hintHold': True, 'hintBead': True})}
    dealt = False
    if O.old: # the page that was up before deals; this one is opened with all that it kept
        was_up = serve(O.old); visit(was_up, fresh); asks(); answer(); go(1); snap('old'); was, all_ = page.evaluate(WHAT), stored(); print('dealt by the old page:', {k: v[:2] for k, v in was.items()}); was_up.shutdown()
        clock[0] = O.then or O.now; visit(srv, all_); page.wait_for_timeout(1600); dealt = page.evaluate('!!(' + T + '.S.opened && ' + T + '.D.open)'); print('opened by the new page at', clock[0] + ':', 'the cards are there' if dealt else 'no cards of today, so the mood is asked again', '| weather asked:', len(asked))
        if dealt:
            now = page.evaluate(WHAT); print('cards:', list(now), '| word for word the same:', now == was, [(k, x, y) for k in was for x, y in zip(was[k], now.get(k, [''] * 6)) if x != y][:4], '| what is kept is unchanged:', page.evaluate(T + '.S.opened') == kept(all_))
            for i in range(len(now) + 1): go(i); snap('new%d' % i)
    else: visit(srv, fresh)
    if not dealt:
        asks(); snap('energy'); answer(); n = page.evaluate(T + '.D.picks.length'); print('cards:', n + 1, page.evaluate('Object.keys(' + T + '.D.rows).join()'), '| in front:', page.evaluate(T + '.V.pos'))
        for i in [int(x) for x in O.cards.split(',') if int(x) <= n]:
            go(i); snap('card%d' % i)
            if i == 1 or O.backs:
                tap(); page.wait_for_timeout(1100); snap('card%d-back' % i); print('card', i, 'lies on its face:', page.evaluate('!!(' + T + '.V.back && ' + T + '.V.back.b)'))
                if O.lang == 'both': tap(); page.wait_for_timeout(1100); snap('card%d-back2' % i)
                tap(); page.wait_for_timeout(1000)
        print(page.evaluate(WORDS)); print('size of the words on the back, in pixels:', page.evaluate(SIZES))
    if O.touch: # the bead twice (the first time it answers the mood), then the five charms
        go(1); at = page.evaluate(WHERE); print('can be touched:', sorted(at))
        for k in ['bead', 'bead'] + ['five%d' % i for i in range(5)]:
            if k not in at: print('  ', k, 'NOT FOUND'); continue
            page.mouse.click(*at[k]); page.wait_for_timeout(1100); print('  ', k, page.evaluate("() => { const V = window.__TS2.V, s = V.bead.say, n = V.note; return JSON.stringify([s && s.out === null || s && s.l2 ? [s.l1, s.l2, s.l3].filter(Boolean).join(' / ') : null, n ? [n.kick, n.hz, n.he, n.bz, n.be].filter(Boolean).join(' / ') : null, V.selFive]); }"))
            if k in ('bead', 'five0', 'five4'): snap('touch-' + k)
            if k == 'bead': page.wait_for_timeout(5200)
    for i in [int(x) for x in O.save.split(',') if x]: # kept as a picture, by the page's own button
        go(i); page.evaluate("document.getElementById('saveBtn').click()"); page.wait_for_timeout(500)
        with page.expect_download(timeout=60000) as d: page.click('#savePng')
        f = '%s-saved%d.png' % (O.out, i); d.value.save_as(f); print('saved card %d:' % i, d.value.suggested_filename, Image.open(f).size, '| told:', page.evaluate("document.getElementById('saveStatus').textContent")); shots.append(f); page.keyboard.press('Escape'); page.wait_for_timeout(400)
    for k in range(int(O.again)): # the same day, come back to
        was, all_, m = page.evaluate(WHAT), stored(), len(asked); visit(srv, all_); page.wait_for_timeout(1500); go(1); snap('again%d' % k)
        print('come back:', page.evaluate(T + '.D.picks.length'), 'cards | word for word the same:', page.evaluate(WHAT) == was, '| what is kept is unchanged:', page.evaluate(T + '.S.opened') == kept(all_), '| weather asked again:', len(asked) - m)
    print('asked of the weather:', asked); print('kept:', page.evaluate("Object.keys(localStorage).join() + ' ' + (localStorage.getItem('%s') || '').length" % KEY)); print('told:', page.evaluate("document.querySelector('canvas').getAttribute('aria-label')")[:420]); print('errors:', errs[:6]); b.close(); srv.shutdown()
t = [Image.open(f).convert('RGB') for f in shots]; h = 1000; t = [x.resize((int(x.width * h / x.height), h), Image.LANCZOS) for x in t]; s = Image.new('RGB', (sum(x.width for x in t) + 10 * (len(t) - 1), h), (120, 120, 120)); q = 0
for x in t: s.paste(x, (q, 0)); q += x.width + 10
s.save(O.out + '-sheet.jpg', quality=88); print('sheet:', O.out + '-sheet.jpg', s.size)
