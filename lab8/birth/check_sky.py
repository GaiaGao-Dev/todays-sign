"""check_sky.py <page.html>: the rising sign and the ten bodies as the page reckons them, against the Swiss Ephemeris (pip install pyswisseph).
Made-up births: every city of the list, 1940 to 2015, and China in the summers of 1986 to 1991. The clocks are checked against Python's own
time-zone history. Prints the largest errors and how often a sign comes out different."""
import collections, datetime as dt, json, pathlib, random, re, subprocess, sys, tempfile
from zoneinfo import ZoneInfo
import swisseph as swe

here = pathlib.Path(__file__).resolve().parent
page = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8')
blocks = re.findall(r'<script>\n(.*?)\n</script>', page, re.S)
tmp = pathlib.Path(tempfile.mkdtemp())
(tmp / 'engine.js').write_text(blocks[0], encoding='utf-8')
(tmp / 'place.js').write_text(next(b for b in blocks if 'root.TSBirthplace' in b), encoding='utf-8')
cities = json.loads(subprocess.check_output(['node', '-e', "process.stdout.write(JSON.stringify(require('%s').TSBirthplace.list))" % (tmp / 'place.js')]))
random.seed(20261222); births = []
for c in cities:
    for _ in range(40):
        d = dt.date(1940, 1, 1) + dt.timedelta(days=random.randrange(76 * 365)); births.append((c['id'], d.year, d.month, d.day, random.randrange(1440)))
    if c['tz'] == 'Asia/Shanghai':
        for _ in range(40):
            d = dt.date(random.randrange(1986, 1992), 4, 1) + dt.timedelta(days=random.randrange(190)); births.append((c['id'], d.year, d.month, d.day, random.randrange(1440)))
(tmp / 'q.json').write_text(json.dumps(births))
(tmp / 'run.js').write_text("""
const E = require('./engine.js'), B = require('./place.js').TSBirthplace;
const q = JSON.parse(require('fs').readFileSync(__dirname + '/q.json')), t0 = process.hrtime.bigint();
const out = q.map(r => { const c = B.city(r[0]), h = r[4] / 60, tz = B.offset(c, r[1], r[2], r[3], h), jd = E.jdn(r[1], r[2], r[3]) - 0.5 + (h - tz) / 24;
  return { tz: tz, jd: jd, asc: E.ascendant(jd, c.lat, c.lon), sky: E.planets(jd).map(b => b.lon) }; });
process.stdout.write(JSON.stringify(out));
""")
ours = json.loads(subprocess.check_output(['node', str(tmp / 'run.js')]))
NAMES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']
IDS = [swe.SUN, swe.MOON, swe.MERCURY, swe.VENUS, swe.MARS, swe.JUPITER, swe.SATURN, swe.URANUS, swe.NEPTUNE, swe.PLUTO]
byid = {c['id']: c for c in cities}
gap = lambda a, b: abs((a - b + 180) % 360 - 180)
asc_err, asc_sign, clock_bad, err, sign, worst = [], 0, 0, collections.defaultdict(list), collections.Counter(), None
which = []
for q, o in zip(births, ours):
    c = byid[q[0]]; l = dt.datetime(q[1], q[2], q[3], q[4] // 60, q[4] % 60, tzinfo=ZoneInfo(c['tz'])); off = l.utcoffset().total_seconds() / 3600
    if abs(off - o['tz']) > 1e-6: clock_bad += 1; which.append('%s %d' % (q[0], q[1]))
    u = l.astimezone(dt.timezone.utc); jd = swe.julday(u.year, u.month, u.day, u.hour + u.minute / 60 + u.second / 3600)
    if abs(off - o['tz']) <= 1e-6 and abs(jd - o['jd']) > 1e-6: raise SystemExit('the moment differs: %s' % (q,))
    jd = o['jd']
    asc = swe.houses(jd, c['lat'], c['lon'], b'W')[1][0]; e = gap(asc, o['asc'])
    if not asc_err or e > max(asc_err): worst = (q, round(asc, 4), round(o['asc'], 4))
    asc_err.append(e)
    if int(asc // 30) != int(o['asc'] // 30): asc_sign += 1
    for n, i, lon in zip(NAMES, IDS, o['sky']):
        x = swe.calc_ut(jd, i, swe.FLG_MOSEPH)[0][0]; err[n].append(gap(x, lon))
        if int(x // 30) != int(lon // 30): sign[n] += 1
n = len(births); print('%d births in %d cities, %d of them in China in the summers of 1986 to 1991' % (n, len(cities), sum(1 for b in births if byid[b[0]]['tz'] == 'Asia/Shanghai' and 1986 <= b[1] <= 1991 and 4 <= b[2] <= 10)))
print('clock differs from Python\'s history: %d %s' % (clock_bad, which))
north = subprocess.check_output(['node', '-e', "const E = require('%s'); console.log(JSON.stringify([E.ascendant(2450000, 65.9, 25), E.ascendant(2450000, 66, 25), E.ascendant(2450000, -78, 25), E.ascendant(2450000, 64.1, -21.9)]))" % (tmp / 'engine.js')], text=True).strip()
print('by the polar circle (65.9, 66, -78 and 64.1 degrees): %s; null: houses from the Sun sign' % north)
print('Ascendant: largest error %.4f deg (%s), mean %.4f; rising sign differs: %d of %d' % (max(asc_err), worst, sum(asc_err) / n, asc_sign, n))
for k in NAMES: print('%-8s largest error %.3f deg, mean %.3f; sign differs %d of %d' % (k, max(err[k]), sum(err[k]) / n, sign[k], n))
