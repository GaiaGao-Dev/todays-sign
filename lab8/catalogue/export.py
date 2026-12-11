#!/usr/bin/env python3
"""export.py <outdir> [px]: every picture of the catalogue saved as a file of its own, for the owner to hand to an image model to be drawn again.

The pictures are not files anywhere in the repository: src/food.js and src/places.js draw them when a card is made. This writes each one that
has a drawing (TSFood.has) as a square PNG on a clear ground, with the gold wire it wears on a card, into four folders (where to go, what to
eat, alcohol, other drinks); a sheet of each folder on a dark ground with the names under the pictures; a list (CSV) of every entry of the
catalogue, with and without a picture; a note on what is wanted back; and one zip of all of it. Needs Playwright and Chrome."""
import asyncio, base64, csv, io, pathlib, sys, zipfile
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont
HERE = pathlib.Path(__file__).resolve().parent
OUT = pathlib.Path(sys.argv[1]).resolve(); PX = int(sys.argv[2]) if len(sys.argv) > 2 else 768
ROOT = OUT / '今日签-全部图-导出'
FOLD = {'do': '1-去处（活动）', 'eat': '2-吃', 'alcohol': '3-酒', 'soft': '4-饮料'}
CAT = {'do': '出门', 'stay': '在家', 'breakfast': '早餐', 'lunch': '午餐', 'snack': '小食', 'dinner': '晚餐', 'latebite': '夜宵', 'dessert': '甜点', 'coffee': '咖啡', 'tea': '茶', 'mocktail': '无酒精', 'cocktail': '鸡尾酒'}
def group(it): return 'do' if it['kind'] in ('do', 'stay') else 'eat' if it['kind'] == 'eat' else 'alcohol' if it['cat'] == 'cocktail' else 'soft'
def font(size):
    for f in ('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', '/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc', '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        try: return ImageFont.truetype(f, size)
        except Exception: pass
    return ImageFont.load_default()
README = """今日签 · 全部图（去处、吃、酒、饮料）导出

这些图在产品里不是图片文件，是代码现场画的（仓库里的 src/food.js 和 src/places.js）。这个包是把每一样单独画出来存成的图，给你拿去让别的工具重画。

里面有什么
- 1-去处（活动）、2-吃、3-酒、4-饮料：每样一张 PNG，透明底，正方形，带着牌面上那圈金线。文件名就是这一样在程序里的编号。
- 总览-*.jpg：每个文件夹一张（多了分几页），深色底，图下面是编号和中文名。想一次给一批就用这个。
- 名单.csv：全部条目（编号、类别、小类、中文名、英文名、那句小提示、有没有图、文件在哪）。
- 没有图的.csv：示例店菜单那一批，现在只有名字没有图。要不要也画，你定。

重画完交回来的时候
- 文件名不要变（编号.png），我按编号一张一张换进去。
- PNG，透明底，正方形，1024×1024 最好。
- 东西放在正中，四边留一点空，大小和这里的差不多；不要文字、水印、边框。
- 看的角度保持：碗、锅、杯子是从侧上方看的，盘子是从正上方看的。
- 影子要么不要，要么只贴着东西本身，别拖到外面去。
"""
async def main():
    for k in FOLD.values(): (ROOT / k).mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--allow-file-access-from-files']); page = await b.new_page(); errs = []
        page.on('pageerror', lambda e: errs.append(str(e)[:300])); await page.goto((HERE / 'export.html').as_uri()); await page.wait_for_function('window.TSFood && window.TSEngine && window.LIST')
        L = await page.evaluate('LIST()'); tiles = {k: [] for k in FOLD}; total = 0
        for it in L:
            if not it['has']: continue
            g = group(it); u = await page.evaluate('([i, px]) => SHOT(i, px, true, null)', [it['id'], PX]); raw = base64.b64decode(u.split(',')[1]); total += len(raw)
            (ROOT / FOLD[g] / (it['id'] + '.png')).write_bytes(raw)
            im = Image.open(io.BytesIO(raw)).convert('RGBA').resize((280, 280), Image.LANCZOS); t = Image.new('RGBA', (300, 340), (20, 26, 34, 255)); t.alpha_composite(im, (10, 6))
            d = ImageDraw.Draw(t); d.text((10, 290), it['id'], fill=(214, 190, 130), font=font(15)); d.text((10, 311), it['zh'], fill=(240, 236, 226), font=font(18)); tiles[g].append(t.convert('RGB'))
        await b.close()
    for g, ts in tiles.items():
        per = 36
        for pg in range(0, len(ts), per):
            part = ts[pg:pg + per]; cols = 6; rows = (len(part) + cols - 1) // cols; sheet = Image.new('RGB', (cols * 300, rows * 340), (20, 26, 34))
            for i, t in enumerate(part): sheet.paste(t, ((i % cols) * 300, (i // cols) * 340))
            sheet.save(ROOT / ('总览-%s%s.jpg' % (FOLD[g], '' if len(ts) <= per else '-第%d页' % (pg // per + 1))), quality=90)
    head = ['编号', '类别', '小类', '中文名', '英文名', '小提示（中）', '小提示（英）', '有图', '文件']
    with open(ROOT / '名单.csv', 'w', newline='', encoding='utf-8-sig') as f, open(ROOT / '没有图的.csv', 'w', newline='', encoding='utf-8-sig') as f2:
        w = csv.writer(f); w.writerow(head); w2 = csv.writer(f2); w2.writerow(head[:7])
        for it in L:
            g = group(it); row = [it['id'], FOLD[g][2:], CAT.get(it['cat'], it['cat']), it['zh'], it['en'], it['nZh'], it['nEn']]
            w.writerow(row + ['有' if it['has'] else '没有', (FOLD[g] + '/' + it['id'] + '.png') if it['has'] else ''])
            if not it['has']: w2.writerow(row)
    (ROOT / '怎么用-先看这个.txt').write_text(README, encoding='utf-8')
    z = OUT / '今日签-全部图-导出.zip'
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_STORED) as zf:
        for f in sorted(ROOT.rglob('*')):
            if f.is_file(): zf.write(f, f.relative_to(OUT))
    print({k: len(v) for k, v in tiles.items()}, 'pictures', sum(len(v) for v in tiles.values()), 'of', len(L), 'entries;', round(total / 1e6, 1), 'MB of PNG; zip', round(z.stat().st_size / 1e6, 1), 'MB; errors', errs[:3])
asyncio.run(main())
