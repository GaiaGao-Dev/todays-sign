#!/usr/bin/env python3
"""net.py: the outside world for the headless runs (shoot.py, shoot_try.py): each address is fetched once with curl, by way of the machine's own proxy and
with its certificates checked, and kept in a folder outside the repository (NEAR_CACHE, or /tmp/near-cache); after that it is answered from there. So a
day's runs ask the tile servers for some tens of files and not hundreds.

Questions to Nominatim: its rule is one a second for a whole app, all its users together, and it means it (on 12-22 six in a few seconds from one machine
were enough to be shut out). So nothing here asks it by itself: replay() answers from what it said before (HOURS=live in the environment lets a run ask
for real, one question in four seconds, MOST in all). For a place it was never asked about, replay() says that the place exists and that nobody has
written down its hours; how many of each there were is counted in `told`."""
import fcntl, hashlib, json, os, pathlib, subprocess, time

CACHE = pathlib.Path(os.environ.get('NEAR_CACHE', '/tmp/near-cache')); CACHE.mkdir(parents=True, exist_ok=True)
MOST = 12
told = {'real': 0, 'blank': 0}
AGENT = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36'  # for the web fonts, which are served by the browser's kind


def replay(url):
    """the answer to a question about opening hours, put together from the real answers kept in CACHE"""
    known = {}
    for note in CACHE.glob('*.json'):
        if 'nominatim' in json.loads(note.read_text())['url']:
            for r in json.loads(note.with_suffix('.bin').read_bytes()): known[r['osm_type'][0].upper() + str(r['osm_id'])] = r
    out = []
    for k in url.split('osm_ids=')[1].split('&')[0].split(','):
        told['real' if k in known else 'blank'] += 1
        out.append(known.get(k) or {'osm_type': {'N': 'node', 'W': 'way', 'R': 'relation'}[k[0]], 'osm_id': int(k[1:]), 'extratags': {}})
    return json.dumps(out).encode(), {'url': url, 'status': 200, 'seconds': 0.5, 'sent': 0, 'type': 'application/json; charset=utf-8'}


def get(url, referer='https://gaiagao-dev.github.io/todays-sign/near-demo/'):
    """-> (body, {status, seconds, sent, type}); status 0 where there was no answer"""
    key = hashlib.sha1(url.encode()).hexdigest()[:20]; body, note = CACHE / (key + '.bin'), CACHE / (key + '.json')
    if note.exists(): return body.read_bytes(), json.loads(note.read_text())
    if 'nominatim' in url and os.environ.get('HOURS') != 'live': return replay(url)
    if 'nominatim' in url:
        with open(CACHE / 'nominatim.log', 'a+') as log:
            fcntl.flock(log, fcntl.LOCK_EX); log.seek(0); past = [float(x) for x in log.read().split()]
            if len(past) >= MOST: return b'', {'url': url, 'status': 0, 'error': 'enough questions for one piece of work'}
            if past and time.time() - past[-1] < 4: time.sleep(4 - (time.time() - past[-1]))
            log.write('%f\n' % time.time())
    extra = ['-A', AGENT] if 'fonts.g' in url else []
    r = subprocess.run(['curl', '-sS', '-m', '40', '--compressed', '-H', 'Referer: ' + referer, *extra, '-o', str(body), '-w', '%{http_code} %{time_total} %{size_download} %{content_type}', url], capture_output=True, text=True)
    if r.returncode: return b'', {'url': url, 'status': 0, 'error': r.stderr.strip()[:200]}
    st, t, n, ct = (r.stdout.split(' ', 3) + [''])[:4]; info = {'url': url, 'status': int(st), 'seconds': float(t), 'sent': int(n), 'type': ct}
    if info['status'] == 200: note.write_text(json.dumps(info))
    return body.read_bytes(), info
