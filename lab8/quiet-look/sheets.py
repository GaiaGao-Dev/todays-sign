from PIL import Image, ImageDraw, ImageFont
import glob
D = '/home/claude/ts-live/out/style/shots/'; O = '/home/claude/ts-live/out/style/'
fp = (glob.glob('/usr/share/fonts/opentype/noto/NotoSerifCJK-Medium.ttc') + glob.glob('/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc') + glob.glob('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'))[0]
BG = (42, 40, 38); INK = (206, 198, 186)


def sheet(rows, heads, out, w, gap=36, top=86, size=34, q=93):
    ph = round(w * 844 / 390); n = max(len(r) for r in rows); W = gap + n * (w + gap); H = top + len(rows) * (ph + gap)
    s = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(s); f = ImageFont.truetype(fp, size, index=2)
    for i, h in enumerate(heads): d.text((gap + i * (w + gap) + w / 2, top / 2 + 2), h, font=f, fill=INK, anchor='mm')
    for j, r in enumerate(rows):
        for i, name in enumerate(r): s.paste(Image.open(D + name + '.png').convert('RGB').resize((w, ph), Image.LANCZOS), (gap + i * (w + gap), top + j * (ph + gap)))
    s.save(out, quality=q, subsampling=0); print(out, s.size)


sheet([['before-chart', 'after-chart'], ['before-eat', 'after-eat']], ['现在', '改后'], O + 'sheet-1-cards.jpg', 700)
sheet([['before-energy-calm-hi', 'after-energy-calm-lo', 'after-energy-calm-hi'], ['before-energy-restless-hi', 'after-energy-restless-lo', 'after-energy-restless-hi']], ['现在', '改后 · 不多了', '改后 · 还不少'], O + 'sheet-2-energy.jpg', 580, gap=30)
sheet([['before-chart', 'after-chart', 'before-eat', 'after-eat']], ['现在', '改后', '现在', '改后'], O + 'sheet-1-wide.jpg', 560, gap=30)
