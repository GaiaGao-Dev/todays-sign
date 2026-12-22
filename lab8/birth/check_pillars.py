"""check_pillars.py <page.html>: the four pillars of births in China, with the hour and the city given, against lunar_python (pip install lunar_python),
which is told the plain time: summer time taken off, as the page takes it off. Made-up births."""
import datetime as dt, json, pathlib, random, re, subprocess, sys, tempfile
from zoneinfo import ZoneInfo
from lunar_python import Solar
page = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'); blocks = re.findall(r'<script>\n(.*?)\n</script>', page, re.S); tmp = pathlib.Path(tempfile.mkdtemp())
(tmp / 'engine.js').write_text(blocks[0], encoding='utf-8'); (tmp / 'place.js').write_text(next(b for b in blocks if 'root.TSBirthplace' in b), encoding='utf-8')
fn = re.search(r'  function birthMoment\(b, btime, btz\) \{.*?\n  \}\n', page, re.S).group(0) # the page's own function, as it stands
(tmp / 'run.js').write_text("const E = require('./engine.js'), Born = require('./place.js').TSBirthplace;\n" + fn + """
const q = JSON.parse(require('fs').readFileSync(__dirname + '/q.json'));
process.stdout.write(JSON.stringify(q.map(r => { const m = birthMoment(r.slice(0, 3), r[3], r[4]), p = E.pillarsAt(m.jd, r[0], r[1], r[2], m.plain); return [E.pillarZh(p.year), E.pillarZh(p.month), E.pillarZh(p.day), E.pillarZh(p.hour), m.summer, m.asc]; })));
""", encoding='utf-8')
random.seed(5); cities = ['beijing', 'shanghai', 'chengdu', 'urumqi', 'harbin', 'guangzhou']; Q = []
for _ in range(3000):
    d = dt.date(1949, 10, 1) + dt.timedelta(days=random.randrange(66 * 365)); Q.append([d.year, d.month, d.day, '%02d:%02d' % (random.randrange(24), random.randrange(60)), random.choice(cities)])
for _ in range(1500):
    d = dt.date(random.randrange(1986, 1992), 4, 1) + dt.timedelta(days=random.randrange(190)); Q.append([d.year, d.month, d.day, '%02d:%02d' % (random.randrange(24), random.randrange(60)), random.choice(cities)])
(tmp / 'q.json').write_text(json.dumps(Q)); R = json.loads(subprocess.check_output(['node', str(tmp / 'run.js')]))
z = ZoneInfo('Asia/Shanghai'); bad = []; dst = 0; midnight = 0
for q, r in zip(Q, R):
    h, m = map(int, q[3].split(':')); l = dt.datetime(q[0], q[1], q[2], h, m, tzinfo=z); s = l.dst().total_seconds() / 3600; dst += s > 0
    p = l.replace(tzinfo=None) - dt.timedelta(hours=s)
    if p.date() != l.date(): midnight += 1; continue # the first hour of a day in summer time: see the note printed below
    e = Solar.fromYmdHms(p.year, p.month, p.day, p.hour, p.minute, 0).getLunar().getEightChar(); e.setSect(2)
    want = [e.getYear(), e.getMonth(), e.getDay(), e.getTime()]
    if want != r[:4]: bad.append((q, 'lunar', want, 'page', r[:4]))
print('%d births in China, %d of them in summer time; four pillars different: %d; %d fell before midnight once the summer hour was taken off, and are left out' % (len(Q), dst, len(bad), midnight))
for b in bad[:12]: print('  ', b)
