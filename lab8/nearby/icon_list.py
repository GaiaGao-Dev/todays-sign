#!/usr/bin/env python3
"""icon_list.py: the list of icons for the kinds of place, for the owner to draw from (python3 -I lab8/nearby/icon_list.py).

Reads the kinds from src/nearby.js (through node) and writes, beside this file:
  图标清单.md   the list in Chinese: the kinds that need a new icon first (most common first), then those one of her 152 stands for
  图标清单.csv  the same, one row a kind
  图标对照.jpg  every kind with the picture it shows today (hers, or the one standing in until the new one comes)
Needs node and Pillow; the CJK font is Noto Sans CJK where the machine has it."""
import csv, json, pathlib, subprocess
from PIL import Image, ImageDraw, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
PIC = ROOT / 'docs' / 'pic'

# The kinds that need a new icon, most common first. The order is my estimate of how often each kind turns up near a person in a city
# (how many such places OSM holds and how often the card would choose them), not a count.
NEW_ORDER = ['park', 'restaurant', 'burger', 'chinese', 'worship', 'gym', 'bubble_tea', 'mall', 'theatre', 'yoga', 'food_hall', 'escape_room']
SLOT_ZH = {'go': '去哪', 'eat': '吃', 'drink': '喝'}


def kinds():
    js = "const T=require(%s);console.log(JSON.stringify(T.KINDS.map(k=>({id:k.id,slot:k.slot,zh:k.zh,en:k.en,icon:k.icon,stand:k.stand,draw:k.draw}))))" % json.dumps(str(ROOT / 'src' / 'nearby.js'))
    return json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)


def main():
    K = [k for k in kinds() if k['id'] != 'stay']
    new = [k for k in K if k['icon'].startswith('k-')]
    old = [k for k in K if not k['icon'].startswith('k-')]
    missing = [k['id'] for k in new if k['id'] not in NEW_ORDER]
    assert not missing, 'not placed in NEW_ORDER: %s' % missing
    new.sort(key=lambda k: NEW_ORDER.index(k['id']))
    order = {'eat': 0, 'drink': 1, 'go': 2}
    old.sort(key=lambda k: order[k['slot']])

    rows = []
    for k in new:
        rows.append({'id': k['id'], '中文名': k['zh'], 'English': k['en'], '栏': SLOT_ZH[k['slot']], '现有图标可代替': '', '要新画': '是',
                     '新图标文件名': k['icon'] + '.png', '画好之前暂用': k['stand'], '画什么': k['draw']})
    for k in old:
        rows.append({'id': k['id'], '中文名': k['zh'], 'English': k['en'], '栏': SLOT_ZH[k['slot']], '现有图标可代替': k['icon'], '要新画': '否',
                     '新图标文件名': '', '画好之前暂用': '', '画什么': ''})
    with open(HERE / '图标清单.csv', 'w', newline='', encoding='utf-8-sig') as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)

    md = ['# 今日签 · 附近真实去处的图标清单', '',
          '三张牌（去哪、吃、喝）以后推荐的是你附近真实存在的店和地方，所以图标按"哪一类地方"来出，一类一张。',
          '一共 %d 类（去哪 %d、吃 %d、喝 %d；另有"在家"，用现有的五张）。其中 **%d 类要新画**，其余 %d 类用你现有 152 张里的一张就能代表。' % (
              len(K), sum(k['slot'] == 'go' for k in K), sum(k['slot'] == 'eat' for k in K), sum(k['slot'] == 'drink' for k in K), len(new), len(old)), '',
          '## 怎么画、怎么交', '',
          '- 画风跟现有 152 张一样：一件东西居中，金线勾边、珐琅填色、旧纸纹理，1024×1024 透明底。',
          '- 文件名就是下表的"新图标文件名"（例如 `k-park.png`），打包交回即可；没交的那几类先用"画好之前暂用"那一张。',
          '- 顺序是按常见程度排的（我估的，没有实测）：越靠前，牌上出现得越多。',
          '- 对照图 `图标对照.jpg` 里是每一类现在会显示的那张图，可以直接看哪张借得不合适。', '',
          '## 要新画的 %d 类（先画这些）' % len(new), '',
          '| # | 文件名 | 类别 | English | 栏 | 画什么 | 画好之前暂用 |', '|---|---|---|---|---|---|---|']
    for i, k in enumerate(new, 1):
        md.append('| %d | `%s.png` | %s | %s | %s | %s | `%s` |' % (i, k['icon'], k['zh'], k['en'], SLOT_ZH[k['slot']], k['draw'], k['stand']))
    md += ['', '## 现有图标就能代表的 %d 类（不用画）' % len(old), '', '| 类别 | English | 栏 | 用哪一张 |', '|---|---|---|---|']
    for k in old:
        md.append('| %s | %s | %s | `%s` |' % (k['zh'], k['en'], SLOT_ZH[k['slot']], k['icon']))
    md += ['', '说明：图书馆和书店共用 `a-bookstore`（那张本来就是一整面书架）；"在家"不是地方，照旧用 `s-wood` 到 `s-water` 五张。', '']
    (HERE / '图标清单.md').write_text('\n'.join(md), encoding='utf-8')

    # the sheet: each kind and the picture it shows today
    font = None
    for path in ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc']:
        try: font = ImageFont.truetype(path, 19); small = ImageFont.truetype(path, 13); break
        except Exception: pass
    if font is None: font = small = ImageFont.load_default()
    items = new + old; cols = 8; cell = 190; lab = 52
    sheet = Image.new('RGB', (cols * cell, ((len(items) + cols - 1) // cols) * (cell + lab)), (26, 24, 30))
    d = ImageDraw.Draw(sheet)
    for i, k in enumerate(items):
        x = (i % cols) * cell; y = (i // cols) * (cell + lab)
        shown = k['stand'] if k['icon'].startswith('k-') else k['icon']
        im = Image.open(PIC / (shown + '.webp')).convert('RGBA'); im.thumbnail((cell - 24, cell - 24))
        if k['icon'].startswith('k-'):
            a = im.getchannel('A').point(lambda v: int(v * 0.4)); im = im.copy(); im.putalpha(a)  # what stands in until hers comes, faint
            d.rectangle([x + 4, y + 4, x + cell - 4, y + cell + lab - 4], outline=(214, 120, 90), width=2)
        sheet.paste(im, (x + (cell - im.size[0]) // 2, y + 10), im)
        d.text((x + 10, y + cell - 6), k['zh'], fill=(244, 228, 190), font=font)
        d.text((x + 10, y + cell + 20), ('要新画 · 暂用 ' if k['icon'].startswith('k-') else '') + shown, fill=(214, 120, 90) if k['icon'].startswith('k-') else (170, 160, 140), font=small)
    sheet.save(HERE / '图标对照.jpg', quality=84)
    print('kinds', len(K), 'new', len(new), 'old', len(old))


if __name__ == '__main__':
    main()
