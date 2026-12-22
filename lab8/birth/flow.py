"""flow.py <folder with index.html> <out folder> [name ...]: plays the first visit and the return visit in headless Chrome as a hand would (real
pointer drags, taps on the seal, keys), checks what is kept, and takes a picture at each step. Made-up birthdays only."""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *

FOLDER, OUT = sys.argv[1], pathlib.Path(sys.argv[2]); ONLY = sys.argv[3:]
OUT.mkdir(parents=True, exist_ok=True)
fails = []
SEAL = (444, 1201.6)
T = 'window.__TS2'


def check(what, ok, more=''):
    print(('  ok    ' if ok else '  FAIL  ') + what + (' | ' + str(more) if more != '' and not ok else ''))
    if not ok: fails.append(what)


def st(page):
    return json.loads(page.evaluate("""JSON.stringify((function () { const T = window.__TS2, S = T.S, a = T.V.ask, D = T.D, t = id => document.getElementById(id);
      return { step: a ? a.step : null, closing: !!(a && a.closing), birth: S.birth, btime: S.btime, btz: S.btz, asked: S.askedHour, pend: S.pendingDiet, opened: !!S.opened, open: D.open,
        zh: a && a.cap ? a.cap.hz : null, en: a && a.cap ? a.cap.he : null, vals: a && a.drum ? a.drum.list.map(d => ((d.to % d.n) + d.n) % d.n) : null, houseSign: D.person && D.person.houseSign, sunSign: D.person && D.person.sunSign,
        asc: D.asc === undefined ? null : D.asc, later: t('askLater').textContent, prev: t('askPrev').hidden ? null : t('askPrev').textContent, tools: !t('askTools').hidden, kept: JSON.parse(localStorage.getItem('todays-sign-near-v1') || 'null') }; })())"""))


def shot(page, name):
    page.screenshot(path=str(OUT / (name + '.png')))


def seal(page):
    page.mouse.click(*card_xy(page, *SEAL))


def drag(page, x, rows, wait=1500, flick=False):
    """turn the wheel at x (card measure) by this many rows, as a finger would"""
    x0, y0 = card_xy(page, x, 1062); pitch = page.evaluate(T + '.layout().s') * 61.2
    page.mouse.move(x0, y0); page.mouse.down()
    n = 3 if flick else max(6, int(abs(rows) * 3)); dist = -rows * pitch
    for i in range(1, n + 1):
        page.mouse.move(x0, y0 + dist * i / n)
        if not flick: page.wait_for_timeout(16)
    if not flick: page.wait_for_timeout(130)
    page.mouse.up(); page.wait_for_timeout(wait)


def set_wheels(page, vals):
    page.evaluate("""v => { const a = window.__TS2.V.ask; v.forEach((x, i) => { if (x !== null) { const d = a.drum.list[i]; d.p = d.to = x; d.v = 0; } }); }""", vals)
    # one key there and back, so that the page reads the wheels again
    page.evaluate("""() => { const b = document.querySelectorAll('#askChoices button'); b[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })); b[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true })); }""")
    page.wait_for_timeout(700)


def city(page, cid):
    return page.evaluate("id => window.TSBirthplace.index(id)", cid)


def to_time(page, date=(95, 5, 13)):
    leave_moon(page); page.wait_for_timeout(2400)
    check('the first question is the date', st(page)['step'] == 'birth', st(page))
    set_wheels(page, list(date)); seal(page); page.wait_for_timeout(2300)
    s = st(page); check('after the date comes the hour', s['step'] == 'time' and s['pend'] and not s['btime'], s)


def run(name):
    def deco(fn):
        if not ONLY or name in ONLY:
            print(name); fn()
        return fn
    return deco


def first(lang, w=390, h=844, tag='', locale='zh-CN', tz='America/New_York'):
    with phone(FOLDER, state={'lang': lang}, w=w, h=h, locale=locale, tz=tz) as (page, errs):
        leave_moon(page); page.wait_for_timeout(2400); shot(page, '%s%s-1-date' % (lang, tag))
        set_wheels(page, [95, 5, 13]); seal(page); page.wait_for_timeout(2300)
        s = st(page); check('hour asked after the date', s['step'] == 'time', s); shot(page, '%s%s-2-hour' % (lang, tag))
        set_wheels(page, [9, 30, city(page, 'chengdu')]); shot(page, '%s%s-3-hour-chengdu' % (lang, tag)); print('   ', st(page)['zh'], '|', st(page)['en'])
        set_wheels(page, [21, 5, city(page, 'buenosaires')]); shot(page, '%s%s-4-long-name' % (lang, tag)); print('   ', st(page)['zh'], '|', st(page)['en'])
        set_wheels(page, [21, 5, city(page, 'hochiminh')]); shot(page, '%s%s-5-long-name' % (lang, tag)); print('   ', st(page)['zh'], '|', st(page)['en'])
        check('no page errors', not errs, errs[:4])


for L in ('both', 'zh', 'en'):
    run('first-' + L)(lambda L=L: first(L, locale='en-US' if L == 'en' else 'zh-CN'))
    run('small-' + L)(lambda L=L: first(L, 360, 640, '-360', locale='en-US' if L == 'en' else 'zh-CN'))


@run('hands')
def hands():
    """everything by pointer: drag the hour, flick the cities, tap a row, seal; then the diet, then today's transits"""
    with phone(FOLDER, state={'lang': 'both'}) as (page, errs):
        to_time(page); a = st(page)
        check('noon and Beijing stand there first', a['vals'][:2] == [12, 0] and a['vals'][2] == 0, a)
        seal(page); page.wait_for_timeout(700); s = st(page); check('untouched, the seal asks again first', s['step'] == 'time' and not s['btime'] and '吗' in s['zh'], s); shot(page, 'hands-0-sure')
        x = page.evaluate("(() => { const L = window.__TS2.layout(); return 0; })()")
        drag(page, 200, -3); s = st(page); check('dragging down three rows: 9 o\'clock', s['vals'][0] == 9, s)
        check('the line follows', s['zh'].startswith('巳时') and '上升' in s['zh'], s)
        drag(page, 356, 30, wait=1800); s = st(page); check('minutes: 30', s['vals'][1] == 30, s)
        x0, y0 = card_xy(page, 600, 1062 + 50); page.mouse.click(x0, y0); page.wait_for_timeout(900); s = st(page); check('a tap under the pointer turns one row: Shanghai', s['vals'][2] == 1, s)
        # a quick throw, two rows in 80 ms, as a finger's events would come (headless Chrome draws too few frames a second to be thrown at)
        v = page.evaluate("""([x, y, pitch]) => { const c = document.getElementById('sky'), real = performance.now, t0 = performance.now(); let k = 0; performance.now = () => t0 + k * 8;
          const ev = (type, yy) => c.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: yy, buttons: type === 'pointerup' ? 0 : 1 }));
          ev('pointerdown', y); for (let i = 1; i <= 10; i++) { k++; ev('pointermove', y - 2 * pitch * i / 10); } k++; ev('pointerup', y - 2 * pitch); performance.now = real; return window.__TS2.V.ask.drum.list[2].v; }""", [*card_xy(page, 600, 1062), page.evaluate(T + '.layout().s') * 61.2])
        page.wait_for_timeout(150); shot(page, 'hands-1-flying'); page.wait_for_timeout(2600); s = st(page); moved = s['vals'][2] - 1
        check('thrown, the cities run on past the finger', moved >= 6 and v > 12, (v, s['vals'])); print('    let go at %.0f rows a second after two rows, it went %d rows' % (v, moved)); shot(page, 'hands-2-landed')
        set_wheels(page, [9, 30, city(page, 'chengdu')]); before = st(page)
        seal(page); page.wait_for_timeout(150); shot(page, 'hands-3-cast'); page.wait_for_timeout(2300); s = st(page)
        check('kept: 09:30 in Chengdu', s['btime'] == '09:30' and s['btz'] == 'chengdu' and s['asked'] and s['kept']['btz'] == 'chengdu', s)
        check('then the diet is asked', s['step'] == 'diet', s); check('houses from the rising sign', s['asc'] is not None and s['houseSign'] == int(s['asc'] // 30), s); shot(page, 'hands-4-diet')
        seal(page); page.wait_for_timeout(500); shot(page, 'hands-5-closing'); page.wait_for_timeout(5200); s = st(page); check('and then today', s['step'] is None and not s['pend'], s); shot(page, 'hands-6-today')
        check('no page errors', not errs, errs[:4])


@run('dont-know')
def dont():
    with phone(FOLDER, state={'lang': 'both'}) as (page, errs):
        to_time(page); set_wheels(page, [9, 30, city(page, 'chengdu')])
        page.click('#askLater'); page.wait_for_timeout(1900); s = st(page)
        check('"I don\'t know": on to the diet, nothing kept but that it was asked', s['step'] == 'diet' and s['btime'] == '' and s['btz'] == 'here' and s['asked'] and s['asc'] is None and s['houseSign'] == s['sunSign'], s); shot(page, 'dont-know-diet')
        seal(page); page.wait_for_timeout(4500); check('then today', st(page)['step'] is None)
        page.reload(); page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 2', timeout=60000); leave_moon(page); page.wait_for_timeout(2500); s = st(page)
        check('opened again: the hour is not asked again', s['step'] is None and s['asked'], s); check('no page errors', not errs, errs[:4])


@run('back')
def back():
    with phone(FOLDER, state={'lang': 'zh'}) as (page, errs):
        to_time(page); set_wheels(page, [9, 30, city(page, 'chengdu')])
        page.keyboard.press('Escape'); page.wait_for_timeout(900); s = st(page); check('Escape goes back to the date', s['step'] == 'birth' and s['vals'][:2] == [95, 5], s); shot(page, 'back-date')
        page.click('#askLater'); page.wait_for_timeout(900); check('and "back" there leads to the hour again', st(page)['step'] == 'time', st(page))
        page.click('#askPrev'); page.wait_for_timeout(900); check('the button too', st(page)['step'] == 'birth')
        seal(page); page.wait_for_timeout(2300); check('the date sealed again: the hour', st(page)['step'] == 'time')
        # closed here and opened again: the hour is still to be asked, then the diet
        page.reload(); page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 2', timeout=60000); leave_moon(page); page.wait_for_timeout(2600); s = st(page)
        check('closed in the middle and opened again: the hour is asked', s['step'] == 'time' and s['pend'], s)
        set_wheels(page, [23, 10, city(page, 'newyork')]); seal(page); page.wait_for_timeout(2300); s = st(page); check('sealed: the diet', s['step'] == 'diet' and s['btime'] == '23:10' and s['btz'] == 'newyork', s)
        page.click('#askLater'); page.wait_for_timeout(900); check('from the diet back to the date', st(page)['step'] == 'birth'); seal(page); page.wait_for_timeout(2300); s = st(page)
        check('the hour given before stands on the wheels', s['step'] == 'time' and s['vals'][:2] == [23, 10] and s['vals'][2] == city(page, 'newyork'), s); check('no page errors', not errs, errs[:4])


OLD = {'lang': 'both', 'birth': '1995-06-14', 'btime': '', 'btz': 'here', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'pair': None, 'pendingDiet': False}


@run('return')
def ret():
    """a birthday from before, no hour: asked once, the chart is made anew, and on to today without the diet"""
    with phone(FOLDER, state=OLD) as (page, errs):
        leave_moon(page); page.wait_for_timeout(2600); s = st(page); check('a birthday and no hour: the hour is asked', s['step'] == 'time' and not s['pend'], s); shot(page, 'return-1-asked')
        set_wheels(page, [9, 30, city(page, 'chengdu')]); seal(page)
        for k, ms in enumerate((200, 500, 500, 400, 400, 500, 900)): page.wait_for_timeout(ms); shot(page, 'return-2-%d' % k)
        page.wait_for_timeout(1500); s = st(page); check('sealed: straight on to today', s['step'] is None and s['btime'] == '09:30' and s['asc'] is not None, s); shot(page, 'return-3-today')
        page.reload(); page.wait_for_function('window.__TS2 && window.__TS2.layout() && window.__TS2.V.boot >= 2', timeout=60000); leave_moon(page); page.wait_for_timeout(2500); check('never asked again', st(page)['step'] is None)
        check('no page errors', not errs, errs[:4])
    with phone(FOLDER, state=OLD) as (page, errs):
        leave_moon(page); page.wait_for_timeout(2600); page.click('#askLater')
        for k, ms in enumerate((120, 130, 130, 200, 400)): page.wait_for_timeout(ms); shot(page, 'return-4-dont-know-%d' % k)
        page.wait_for_timeout(2600); s = st(page); check('"I don\'t know": on to today, the noon estimate as before', s['step'] is None and s['asked'] and s['btime'] == '' and s['houseSign'] == s['sunSign'], s); shot(page, 'return-5-today')
        check('no page errors', not errs, errs[:4])


@run('return-reduced')
def ret_reduced():
    """the return visit with motion turned off: every step at once"""
    for known in (True, False):
        with phone(FOLDER, state=OLD, reduced=True) as (page, errs):
            leave_moon(page); page.wait_for_timeout(900); check('asked', st(page)['step'] == 'time', st(page))
            if known: set_wheels(page, [9, 30, city(page, 'chengdu')]); seal(page)
            else: page.click('#askLater')
            page.wait_for_timeout(900); s = st(page); check('today at once', s['step'] is None and s['asked'] and (s['asc'] is not None) == known, s); shot(page, 'return-reduced-%d' % known); check('no page errors', not errs, errs[:4])


@run('return-open')
def ret_open():
    """the same, with the cards of today already turned"""
    now = '2026-12-22T13:10:00'
    o = dict(OLD, opened={'key': '2026-12-22', 'half': 'day', 'mood': 'calm', 'part': 'lunch', 'energy': 0.6})
    with phone(FOLDER, state=o, now=now) as (page, errs):
        leave_moon(page); page.wait_for_timeout(2600); s = st(page); check('asked, though the cards are turned', s['step'] == 'time' and s['open'], s); shot(page, 'open-1-asked')
        page.click('#askLater'); page.wait_for_timeout(1500); s = st(page); check('"I don\'t know": the turned cards are there as they were', s['step'] is None and s['open'] and s['opened'], s); shot(page, 'open-2-kept')
        page.evaluate(T + '.goTo(1)'); page.wait_for_timeout(2600); shot(page, 'open-3-card'); check('no page errors', not errs, errs[:4])
    with phone(FOLDER, state=o, now=now) as (page, errs):
        leave_moon(page); page.wait_for_timeout(2600); set_wheels(page, [9, 30, city(page, 'chengdu')]); seal(page); page.wait_for_timeout(5200); s = st(page)
        check('an hour given: another chart, the cards are face down again', s['step'] is None and not s['open'] and not s['opened'] and s['btime'] == '09:30', s); shot(page, 'open-4-new-chart'); check('no page errors', not errs, errs[:4])


@run('old-values')
def old_values():
    for tz in ('here', '8', '-5'):
        o = dict(OLD, btime='08:30', btz=tz)
        with phone(FOLDER, state=o) as (page, errs):
            leave_moon(page); page.wait_for_timeout(1500); s = st(page); check('an hour with btz %r: not asked, houses from the Sun as before' % tz, s['step'] is None and s['asc'] is None and s['houseSign'] == s['sunSign'], s); check('no page errors', not errs, errs[:4])


@run('keys')
def keys():
    """the controls for a keyboard and a screen reader"""
    with phone(FOLDER, state={'lang': 'both'}, reduced=True) as (page, errs):
        leave_moon(page); page.wait_for_timeout(700); set_wheels(page, [95, 5, 13]); page.keyboard.press('Enter'); page.wait_for_timeout(500)
        s = st(page); check('reduced motion: Enter seals the date, the hour is there at once', s['step'] == 'time', s); shot(page, 'keys-1-reduced')
        r = page.evaluate("[...document.querySelectorAll('#askChoices button')].map(b => [b.getAttribute('role'), b.getAttribute('aria-label'), b.getAttribute('aria-valuemin'), b.getAttribute('aria-valuemax'), b.getAttribute('aria-valuenow'), b.getAttribute('aria-valuetext'), b.textContent])"); print('   ', r)
        check('three spin buttons', len(r) == 3 and all(x[0] == 'spinbutton' for x in r), r)
        page.focus('#askChoices button:nth-child(1)'); [page.keyboard.press('ArrowUp') for _ in range(3)]; page.focus('#askChoices button:nth-child(2)'); page.keyboard.press('PageDown'); page.wait_for_timeout(100); shot(page, 'keys-2-focus')
        page.focus('#askChoices button:nth-child(3)'); page.keyboard.press('PageDown'); page.wait_for_timeout(100); s = st(page); check('arrows and pages: 09:10, next part of the world', s['vals'][0] == 9 and s['vals'][1] == 10 and s['vals'][2] == city(page, 'hongkong'), s)
        page.keyboard.press('PageUp'); page.keyboard.press('PageUp'); page.wait_for_timeout(100); s = st(page); print('    two pages up:', s['vals']); check('and back past Beijing into North America', s['vals'][2] == city(page, 'honolulu'), s)
        page.focus('#askSeal'); page.keyboard.press('Enter'); page.wait_for_timeout(400); check('the seal by key', st(page)['step'] == 'diet' and st(page)['btime'] == '09:10', st(page)); shot(page, 'keys-3-diet')
        page.focus('#askSeal'); page.keyboard.press('Enter'); page.wait_for_timeout(700); check('and on to today', st(page)['step'] is None); shot(page, 'keys-4-today')
        check('no page errors', not errs, errs[:4])


@run('settings')
def settings():
    with phone(FOLDER, state=dict(OLD, btime='09:30', btz='chengdu', lang='zh')) as (page, errs):
        leave_moon(page); page.wait_for_timeout(2500); page.click('#setBtn'); page.wait_for_timeout(500); page.evaluate("document.querySelector('#sheetSet .how').scrollIntoView({block:'start'})"); page.wait_for_timeout(300); shot(page, 'settings-1-how')
        page.evaluate("document.getElementById('sheetSet').scrollTop = 0"); page.click('#editMe'); page.wait_for_timeout(500); shot(page, 'settings-2-me')
        g = page.evaluate("[...document.getElementById('btz').children].map(o => o.tagName + ' ' + (o.label || o.textContent) + (o.children.length ? ' ' + o.children.length : ''))"); print('   ', g)
        check('the city stands in the field', page.evaluate("document.getElementById('btz').value") == 'chengdu' and page.evaluate("document.getElementById('btime').value") == '09:30')
        page.select_option('#btz', 'newyork'); page.fill('#btime', '21:05'); page.click('#meDone'); page.wait_for_timeout(3500); s = st(page); check('changed there: kept', s['btz'] == 'newyork' and s['btime'] == '21:05' and s['asc'] is not None, s)
        page.click('#setBtn'); page.click('#editMe'); page.select_option('#btz', '8'); page.click('#meDone'); page.wait_for_timeout(1200); s = st(page); check('a plain zone still works: no rising sign', s['btz'] == '8' and s['asc'] is None and s['houseSign'] == s['sunSign'], s)
        page.click('#restartBtn'); page.click('#restartYes'); page.wait_for_timeout(3000); s = st(page); check('start again: all of it forgotten', s['birth'] == '' and s['btime'] == '' and s['btz'] == 'here' and not s['asked'] and s['step'] == 'birth', s); shot(page, 'settings-3-restarted')
        check('no page errors', not errs, errs[:4])
    with phone(FOLDER, state=dict(OLD, lang='en'), locale='en-US') as (page, errs): # the hour asked, the sheet opened over it, and left without an hour
        leave_moon(page); page.wait_for_timeout(2400); page.click('#setBtn'); page.click('#editMe'); page.wait_for_timeout(500); shot(page, 'settings-4-me-en'); page.click('#meDone'); page.wait_for_timeout(1200); s = st(page)
        check('the sheet closed with no hour in it: not asked again', s['step'] is None and s['asked'], s); page.click('#setBtn'); page.evaluate("document.querySelector('#sheetSet .how').scrollIntoView({block:'start'})"); page.wait_for_timeout(300); shot(page, 'settings-5-how-en'); check('no page errors', not errs, errs[:4])


@run('captions')
def captions():
    """the first card with a rising sign: the notes on the signs, and the reading of a house by the bead"""
    for lang in ('both', 'zh', 'en'):
        with phone(FOLDER, state=dict(OLD, btime='09:30', btz='chengdu', lang=lang, opened={'key': '2026-12-22', 'half': 'day', 'mood': 'calm', 'part': 'lunch', 'energy': 0.6})) as (page, errs):
            leave_moon(page); page.wait_for_timeout(3000); shot(page, 'card-%s-0' % lang)
            s = st(page); house = s['houseSign']
            for k, i in enumerate((house, s['sunSign'], (house + 6) % 12)):
                p = page.evaluate("i => { const L = window.__TS2.layout(), a = window.TSPaint.ringAngle(i * 30 + 15), K = window.TSCard, r = (K.RCORE + K.ROUT) / 2 + 6; return [L.cardX + (K.CX + r * Math.cos(a)) * L.s, L.cardY + (K.CY + r * Math.sin(a)) * L.s]; }", i)
                page.mouse.click(*p); page.wait_for_timeout(900); shot(page, 'card-%s-%d-sign' % (lang, k + 1)); print('    sign', i, page.evaluate("JSON.stringify(window.__TS2.V.note && [window.__TS2.V.note.hz, window.__TS2.V.note.he, window.__TS2.V.note.bz, window.__TS2.V.note.be])"))
            check('no page errors', not errs, errs[:4])


@run('reading')
def reading():
    """the bead's reading: the house it names is the one counted from the rising sign"""
    with phone(FOLDER, state=dict(OLD, btime='09:30', btz='chengdu', lang='zh')) as (page, errs):
        leave_moon(page); page.wait_for_timeout(3200); s = st(page); seen = []
        a0 = page.evaluate(T + '.V.bead.a')
        P = lambda a: page.evaluate("a => { const L = window.__TS2.layout(), K = window.TSCard, r = K.ROUT + 6; return [L.cardX + (K.CX + r * Math.cos(a)) * L.s, L.cardY + (K.CY + r * Math.sin(a)) * L.s]; }", a)
        page.mouse.move(*P(a0)); page.mouse.down()
        lion = page.evaluate("window.TSPaint.ringAngle(4 * 30 + 15)")
        for k in range(1, 13): page.mouse.move(*P(a0 + (((lion - a0 + 3.14159) % 6.28318) - 3.14159) * k / 12)); page.wait_for_timeout(40)
        page.wait_for_timeout(2600); say = page.evaluate(T + '.V.bead.say && [' + T + '.V.bead.say.l1, ' + T + '.V.bead.say.house]'); print('   ', say); shot(page, 'reading-lion'); check('at the rising Lion it reads the first house', say and say[1] == 1 and '第一宫' in say[0], say)
        page.mouse.up(); check('no page errors', not errs, errs[:4])


@run('summer')
def summer():
    """born in China's summer time: the double-hour is told by the plain time, and the line says so"""
    with phone(FOLDER, state=dict(OLD, birth='1988-07-01')) as (page, errs):
        leave_moon(page); page.wait_for_timeout(2400); set_wheels(page, [9, 30, 0]); s = st(page); print('   ', s['zh'], '|', s['en']); check('09:30 by the clock was 08:30: 辰时', s['zh'].startswith('辰时（已减夏令时）'), s); shot(page, 'summer-both')
        for l in ('zh', 'en', 'both'): page.click('#quickLang [data-lang=%s]' % l); page.wait_for_timeout(900); check('language changed under the wheels: they stand as they stood', st(page)['vals'] == [9, 30, 0], st(page)); shot(page, 'summer-' + l)
        seal(page); page.wait_for_timeout(4200); page.evaluate(T + '.toggleBz()'); page.wait_for_timeout(9000); shot(page, 'summer-pillars'); b = page.evaluate("window.TSEngine.pillarZh(window.__TS2.D.bz.pillars.hour)"); print('    hour pillar', b); check('the hour pillar is a 辰 one', b.endswith('辰'), b); check('no page errors', not errs, errs[:4])


@run('noon')
def noon():
    with phone(FOLDER, state=OLD) as (page, errs):
        leave_moon(page); page.wait_for_timeout(2400); seal(page); page.wait_for_timeout(500); check('once: asked whether it is so', st(page)['btime'] == ''); seal(page); page.wait_for_timeout(3500); s = st(page); check('twice: noon in Beijing it is', s['btime'] == '12:00' and s['btz'] == 'beijing' and s['step'] is None, s); check('no page errors', not errs, errs[:4])


@run('defaults')
def defaults():
    for locale, tz, want in (('zh-CN', 'America/New_York', 'beijing'), ('en-US', 'America/New_York', 'newyork'), ('en-US', 'America/Los_Angeles', 'losangeles'), ('en-GB', 'Europe/London', 'london'), ('fr-FR', 'Europe/Paris', 'paris'), ('en-US', 'Asia/Shanghai', 'beijing'), ('ja-JP', 'Asia/Tokyo', 'tokyo'), ('en-US', 'America/Detroit', 'newyork'), ('de-DE', 'Europe/Zurich', 'berlin'), ('en-IN', 'Asia/Kolkata', 'delhi'), ('zh-TW', 'Asia/Taipei', 'taipei'), ('zh-HK', 'Asia/Hong_Kong', 'hongkong')):
        with phone(FOLDER, state=OLD, locale=locale, tz=tz, dsf=1, fonts=False) as (page, errs):
            leave_moon(page); page.wait_for_timeout(900); s = st(page); got = page.evaluate('i => window.TSBirthplace.list[i].id', s['vals'][2]) if s['vals'] else s; check('%s in %s: %s' % (locale, tz, want), got == want, got)


print('\n%s' % ('all steps passed' if not fails else '%d FAILED: %s' % (len(fails), fails)))
sys.exit(1 if fails else 0)
