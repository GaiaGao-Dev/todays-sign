#!/usr/bin/env python3
"""Assemble the page: every script, the style sheet and the painting go into one file, docs/index.html (the folder the site is served from)."""
import pathlib, urllib.parse
root = pathlib.Path(__file__).parent
src = root / 'src'
read = lambda n: (src / n).read_text(encoding='utf-8')
SCRIPTS = ['engine.js', 'artdata.js', 'paint.js', 'food.js', 'places.js', 'card.js', 'looks.js', 'bazi.js', 'glass.js', 'scene.js', 'page.js']
FONTS = ('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500;1,600'
         '&family=Instrument+Sans:wght@400..700&family=Noto+Serif+SC:wght@400;600;700&family=Noto+Sans+SC:wght@400;500;700&display=swap')
# the brush hand of the embroidered face: only the characters it is ever asked to write
BRUSH_TEXT = '甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥年月日时大运流今未填上性别，才排得出'
BRUSH = 'https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&text=' + urllib.parse.quote(BRUSH_TEXT) + '&display=swap'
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
<link rel="stylesheet" href="{BRUSH}">
<style>
{read('page.css')}</style>
</head>
<body>
{read('page.html')}
{js}
</body>
</html>
'''

if __name__ == '__main__':
    out = root / 'docs'
    out.mkdir(exist_ok=True)
    html = page()
    (out / 'index.html').write_text(html, encoding='utf-8')
    print('built', out / 'index.html', len(html.encode('utf-8')), 'bytes')
