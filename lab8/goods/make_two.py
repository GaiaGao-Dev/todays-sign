"""Builds the page where two birthdays become one picture, out of a built page of the daily card.

usage: python3 lab8/goods/make_two.py <folder of the built page> <out folder> [private]
With "private" it writes index.html for a private page on claude.ai instead (its own rules: no icon, a line for searching, typed fields kept over a new version).
It takes from that page's index.html only what the picture needs (the engine, the painting, the card, the birthplaces), repairs the placing of
crowded planets in it (place_edit.py) if that has not been done, and writes two.html. two-sample.jpg is made by try_two.py.
"""
import pathlib, re, sys
sys.dont_write_bytecode = True; sys.path.insert(0, str(pathlib.Path(__file__).parent)); import place_edit
HERE = pathlib.Path(__file__).parent; src = (pathlib.Path(sys.argv[1]) / 'index.html').read_text(encoding='utf-8'); out = pathlib.Path(sys.argv[2])
blocks = [m.group(1) for m in re.finditer(r'<script(?![^>]*src=)[^>]*>(.*?)</script>', src, re.S)]
def one(mark):
    got = [b for b in blocks if mark in b]
    if len(got) != 1: raise SystemExit('%s: in %d blocks' % (mark, len(got)))
    return got[0]
card = one('root.TSCard = {')
if 'at: own' not in card: card = place_edit.edit(card)
parts = [one('root.TSEngine = '), one('root.TSArtData = '), one('root.TSPaint = {'), one('root.TSInlay = '), card, one('root.TSBirthplace = {'), (HERE / 'two.js').read_text(encoding='utf-8'), (HERE / 'two_page.js').read_text(encoding='utf-8')]
page = (HERE / 'two.html').read_text(encoding='utf-8').replace('%%SCRIPTS%%', '\n'.join('<script>\n' + p + '\n</script>' for p in parts))
out.mkdir(parents=True, exist_ok=True)
if 'private' in sys.argv[3:]:
    def swap(a, b):
        global page
        if page.count(a) != 1: raise SystemExit('not once: ' + a)
        page = page.replace(a, b)
    swap('<html lang="en">', '<html lang="en" data-framed>'); swap('<meta name="robots" content="noindex">\n', ''); swap('<link rel="icon" href="icon-192.png">\n', ''); swap('<a href="./" id="home">', '<a href="https://gaiagao-dev.github.io/todays-sign/near-demo/" target="_blank" rel="noopener" id="home">')
    swap('</title>\n', '</title>\n<meta name="claude:search" content="A page that turns two birthdays into one picture: the two birth charts laid over one another in gold leaf mosaic, with gold threads between the planets that stand close. The visitor types two dates, a time and a city if known, and a line to print, then saves the picture. A couple\'s birth chart print, synastry art, in Chinese and English.">\n')
    page = page.replace('</body>', (HERE / 'keep_fields.html').read_text(encoding='utf-8').strip() + '\n</body>', 1); (out / 'index.html').write_text(page, encoding='utf-8'); print('index.html', len(page.encode()) // 1024, 'KB'); raise SystemExit
(out / 'two.html').write_text(page, encoding='utf-8'); print('two.html', len(page.encode()) // 1024, 'KB')
