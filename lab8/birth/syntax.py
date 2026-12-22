import re, subprocess, sys, pathlib, tempfile
s = pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'); bad = 0
d = pathlib.Path(tempfile.mkdtemp())
for i, b in enumerate(re.findall(r'<script>\n(.*?)\n</script>', s, re.S)):
    f = d / ('%02d.js' % i); f.write_text(b, encoding='utf-8')
    r = subprocess.run(['node', '--check', str(f)], capture_output=True, text=True)
    if r.returncode: bad += 1; print('block', i, r.stderr[:1200])
print('syntax: %s' % ('ok' if not bad else '%d blocks bad' % bad))
