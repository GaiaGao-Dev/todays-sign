#!/usr/bin/env python3
"""Assemble the page: every script, the style sheet and the painting go into one file, docs/index.html (the folder the site is served from)."""
import pathlib, shutil, sys
root = pathlib.Path(__file__).parent
src = root / 'src'
read = lambda n: (src / n).read_text(encoding='utf-8')
SCRIPTS = ['engine.js', 'artdata.js', 'hanzi.js', 'paint.js', 'food.js', 'places.js', 'card.js', 'looks.js', 'dusk.js', 'bazi.js', 'glass.js', 'guardian.js', 'clips.js', 'puppetdata.js', 'puppet.js', 'scene.js', 'page.js']
FONTS = ('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600'
         '&family=Instrument+Sans:wght@400..700&family=Noto+Serif+SC:wght@400;600;700&family=Noto+Sans+SC:wght@400;500;700&display=swap')
SITE = 'https://gaiagao-dev.github.io/todays-sign/'
DESC = 'A card for today: your chart, your four pillars under the gold leaf, and where to go, what to eat and what to drink.'

def page():
    js = '\n'.join('<script>\n' + read(n) + '\n</script>' for n in SCRIPTS)
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>今日签 · Today's Sign</title>
<meta name="description" content="{DESC}">
<meta name="theme-color" content="#06080C">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="今日签">
<meta property="og:type" content="website">
<meta property="og:title" content="今日签 · Today's Sign">
<meta property="og:description" content="{DESC}">
<meta property="og:image" content="{SITE}og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icon-192.png">
<link rel="apple-touch-icon" href="icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{FONTS}">
<style>
{read('page.css')}</style>
</head>
<body>
{read('page.html')}
{js}
</body>
</html>
'''

def demo(out):
    """A copy of the site to show to friends, to stand beside the public one (`python3 build.py demo <folder>`).
    It keeps what it remembers under a key of its own, so the two pages, which share one address and so one store, do not write over each other;
    search engines are asked to leave it alone; the films of the guardian, which nothing shows any more, are left out.

    The record of use (src/log.js: who came, what they filled in, what they did) goes into this copy only, and only when the
    service's PUBLIC key is given here. The key is never written into the repository; it is passed each time the copy is made:
        python3 build.py demo <folder> --log-key=phc_...       the PostHog project token (it starts with phc_)
                                       [--log-host=https://...]  where the events go: the US cloud unless another address is given
                                       [--log-birth]             also send the birthday exactly as typed (off unless given)
    Without --log-key the copy does not get the file: it keeps nothing and makes no call. The public page never gets it."""
    import argparse, json, re, subprocess
    ap = argparse.ArgumentParser(prog='build.py demo <folder>'); ap.add_argument('--log-key', default=''); ap.add_argument('--log-host', default='https://us.i.posthog.com'); ap.add_argument('--log-birth', action='store_true')
    opt = ap.parse_args(sys.argv[3:] if len(sys.argv) > 2 and sys.argv[1] == 'demo' else []); key, host = opt.log_key.strip(), opt.log_host.strip().rstrip('/')
    if key and not re.fullmatch(r'phc_[A-Za-z0-9]{20,80}', key): sys.exit('--log-key takes the PUBLIC project token, which starts with phc_. A personal key (phx_) or a secret one (phs_) must never go into a page: nothing was built.')
    if key and not re.fullmatch(r'https://[A-Za-z0-9.-]+(:\d+)?(/[\w./-]*)?|http://(127\.0\.0\.1|localhost)(:\d+)?', host): sys.exit('--log-host takes an https address (http only for a server on this machine): nothing was built.')
    out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    html = page(); marks = [("var KEY = 'todays-sign-v5'", "var KEY = 'todays-sign-demo-v1'"), ("<title>今日签 · Today's Sign</title>", "<title>今日签 · Today's Sign · demo</title>\n<meta name=\"robots\" content=\"noindex\">")]
    for a, b in marks:
        assert html.count(a) == 1, a
        html = html.replace(a, b)
    if key:  # the record of use: first of the scripts, so that it also sees a script after it fail to load
        rev = subprocess.run(['git', 'rev-parse', '--short', 'HEAD'], cwd=root, capture_output=True, text=True).stdout.strip()
        if rev and subprocess.run(['git', 'status', '--porcelain', '--untracked-files=no'], cwd=root, capture_output=True, text=True).stdout.strip(): rev += '+'
        log, mark, first = read('log.js'), 'var BUILD = null;', '<script>\n'
        assert log.count(mark) == 1 and '</script' not in log and first in html, 'log.js'
        conf = json.dumps({'build': 'demo', 'rev': rev, 'service': 'posthog', 'key': key, 'host': host, 'birth': bool(opt.log_birth)}).replace('</', '<\\/')
        html = html.replace(first, first + log.replace(mark, 'var BUILD = ' + conf + ';') + '\n</script>\n' + first, 1)
    (out / 'index.html').write_text(html, encoding='utf-8')
    for name in ('fx', 'guardian', 'guardian2', 'mood'): shutil.copytree(root / 'docs' / name, out / name, dirs_exist_ok=True)
    for name in ('icon-180.png', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'): shutil.copy(root / 'docs' / name, out / name)
    print('built the demo in', out, len(html.encode('utf-8')), 'bytes of page,', sum(f.stat().st_size for f in out.rglob('*') if f.is_file()) // 1024, 'KB in all')
    print('record of use:', 'sent to %s with the key %s…, the birthday %s' % (host, key[:8], 'exactly as typed' if opt.log_birth else 'never') if key else 'none (no --log-key): this copy keeps nothing and makes no call')

if __name__ == '__main__':
    if len(sys.argv) > 2 and sys.argv[1] == 'demo': demo(sys.argv[2]); sys.exit(0)
    out = root / 'docs'
    out.mkdir(exist_ok=True)
    html = page()
    (out / 'index.html').write_text(html, encoding='utf-8')
    print('built', out / 'index.html', len(html.encode('utf-8')), 'bytes')
