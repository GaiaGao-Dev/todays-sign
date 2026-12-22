"""check_page.py <folder with index.html and base-index.html>: somebody who has given no hour (and has said so) sees the same page as before the
change: the same words in every caption, and the same picture to the last dot, at the same instant of the page's clock."""
import json, pathlib, shutil, sys, tempfile, io
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from harness import *
from PIL import Image, ImageChops
folder = pathlib.Path(sys.argv[1]).resolve(); tmp = pathlib.Path(tempfile.mkdtemp())
for p in folder.iterdir():
    if p.name in ('index.html', 'base-index.html', '.git'): continue
    (tmp / p.name).symlink_to(p)
OPEN = {'key': '2026-12-22', 'half': 'day', 'mood': 'calm', 'part': 'lunch', 'energy': 0.6}
BASE = {'lang': 'both', 'birth': '1995-06-14', 'btime': '', 'btz': 'here', 'gender': 'f', 'R': {}, 'opened': None, 'hintSwipe': True, 'hintHold': True, 'hintPic': True, 'hintBead': True, 'pair': {'name': 'Jay', 'birth': '1993-02-08'}, 'pendingDiet': False, 'askedHour': True}
WORDS = """(() => { const T = window.__TS2, D = T.D; return JSON.stringify([D.capFront, D.rows, D.house, D.bead, D.pair, D.date, D.dateLine, D.bz && D.bz.pillars, D.timed, D.wings, D.lucky], (k, v) => k === 'ascLon' || k === 'houseSign' || k === 'person' ? undefined : v); })()"""


def look(html, state, views):
    shutil.copy(html, tmp / 'index.html'); out = {}
    with phone(tmp, state=state, fonts=False) as (page, errs):
        leave_moon(page); page.wait_for_timeout(3500)
        out['words'] = page.evaluate(WORDS); page.evaluate('window.__TS_HOLD = true'); page.wait_for_timeout(250)
        for name, js in views:
            page.evaluate("() => { const T = window.__TS2; T.V.lean = [0, 0]; T.V.par = [0, 0]; T.V.tilt = null; T.V.bead.trail = []; T.V.bead.say = null; T.V.bead.guide = null; T.V.bead.flight = 0; T.V.bead.t0 = null; T.V.bead.a = T.V.bead.to; T.V.t0 = null; T.V.travel = 1; T.V.rebuilt = null; T.V.kick = null; T.V.pulse = null; T.V.castAt = null; T.V.kinds = [0, 1, 2, 3]; T.V.ign = [null, null, null, null]; }")
            page.evaluate(js); page.evaluate('() => { const T = window.__TS2; T.drawAt(500.25, { sheen: 0.5, capAt: 400, transitAt: 300, sky: new Date(window.__TS_NOW) }); T.drawAt(500.25, { sheen: 0.5, capAt: 400, transitAt: 300, sky: new Date(window.__TS_NOW) }); }')
            png = page.evaluate("async () => { const c = document.getElementById('sky'), b = await new Promise(r => c.toBlob(r, 'image/png')); return [...new Uint8Array(await b.arrayBuffer())]; }")
            out[name] = Image.open(io.BytesIO(bytes(png))).convert('RGB')
        out['errors'] = errs[:3]
    return out


bad = 0
for title, state, views in (
    ('today, no cards turned', BASE, [('transits', '() => {}')]),
    ('today, Chinese', dict(BASE, lang='zh'), [('transits', '() => {}')]),
    ('the cards turned', dict(BASE, opened=OPEN), [('chart', '() => { window.__TS2.V.pos = window.__TS2.V.to = 0; }')] + [('card %d' % i, '() => { window.__TS2.V.pos = window.__TS2.V.to = %d; }' % i) for i in (1, 2, 3)]),
    ('an hour with a plain zone', dict(BASE, btime='08:30', btz='8', opened=OPEN), [('chart', '() => { window.__TS2.V.pos = window.__TS2.V.to = 0; }')]),
    ('the first visit: the date', {'lang': 'both'}, [('date', '() => { const a = window.__TS2.V.ask; a.drum.on = 400; a.seal.on = 400; if (a.seal.lit) a.seal.lit = 400; a.opening = false; a.say.t0 = 400; }')]),
):
    a, b = look(folder / 'base-index.html', state, views), look(folder / 'index.html', state, views)
    w = a['words'] == b['words']; bad += not w; print('%s: words %s' % (title, 'the same' if w else 'DIFFERENT'), a['errors'], b['errors'])
    for name, _ in views:
        d = ImageChops.difference(a[name], b[name]); box = d.getbbox(); n = sum(1 for p in d.convert('L').getdata() if p) if box else 0; bad += n > 0
        print('   %s: %s' % (name, 'the same picture' if not box else '%d dots differ, in %s, by %s at most' % (n, box, max(x[1] for x in d.getextrema()))))
        if box: a[name].save('/tmp/cmp-a-%s.png' % name.replace(' ', '')); b[name].save('/tmp/cmp-b-%s.png' % name.replace(' ', ''))
print('all the same' if not bad else '%d differ' % bad); sys.exit(1 if bad else 0)
