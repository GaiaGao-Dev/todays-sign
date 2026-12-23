"""Builds the page where two birthdays become one picture, out of a built page of the daily card.

usage: python3 lab8/goods/make_two.py <folder of the built page> <out folder>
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
out.mkdir(parents=True, exist_ok=True); (out / 'two.html').write_text(page, encoding='utf-8'); print('two.html', len(page.encode()) // 1024, 'KB')
