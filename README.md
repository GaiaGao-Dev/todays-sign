# 今日签 · Today's Sign

一张每天开一次的牌：先看星盘和今天的心情，再翻开三张，告诉你今天去哪、吃什么、喝什么。
A card you open once a day: your chart and the mood of the day first, then three cards for where to go, what to eat and what to drink.

**打开 · Open: https://gaiagao-dev.github.io/todays-sign/**

---

## 怎么用

1. 用手机浏览器打开上面的链接，填生日。出生时间、出生地时区、性别都可以不填：不填时间就没有时柱，不填性别就排不出大运。
2. 第一张牌是你的星盘：轮盘里是你出生那一刻的十颗行星，圈边上的太阳和月亮是它们今天的位置。点行星、星座、下面的四枚吊坠，都有说明。
3. **长按星盘**：金箔从手指底下烧开，碎成金尘和箔片飘走；底下的丝绸上，针按笔顺一笔一笔绣出你的八字、大运，还有流年、流月、今日的干支。再长按，金箔回来。
4. 向左滑，说一下今天的心情，另外三张牌才会翻开（中间那段转场点一下可以跳过）。心情不同，整副牌的材质和图案也不同。每张牌下面挂两样：当天的五行，和当天的星象（两颗行星，中间是它们的相位，比如火星刑天王星），点一下有说明。牌翻开就不再变，明天的要到明天才给。
5. 想重来：右上角的设置里有「重置」。「重新问一次心情」把三张牌扣回去，今天再抽一次；「清空重来」连这台设备上记的生日一起忘掉，换个人用（要点两次才生效）。
6. 想当 app 用：iPhone 在 Safari 里点「分享 → 添加到主屏幕」；Android 在 Chrome 菜单里点「添加到主屏幕」。

## 它怎么算

- 星盘：太阳、月亮和八大行星的黄经，按出生时刻计算（行星用平均轨道根数，1900–2050 年间误差约四分之一度以内）。
- 八字：年柱、月柱按节气交接的精确时刻换；日柱在零点换；23 点以后的子时用次日的天干。大运按性别和年干阴阳顺排或逆排，三天折一年。
- 星象：取当天正午十颗行星两两之间，离五种主相位（合、六合、刑、拱、冲）最近的一组。月亮的相位几小时就过去，两颗慢行星之间的相位一挂几个月，所以这两类靠后。
- 推荐：当天日柱的五行定幸运色和口味，月亮落在你的第几宫定去哪，心情、时辰、年龄和忌口定范围。同一天同一个人，结果是固定的。

## 局限

- 时辰按钟表时间，没有换真太阳时；没有上升星座和宫位制，因为那需要出生地。
- 菜和地方是内置的一份清单，不是你附近真实的店。
- 六种心情各有一套图案（很好：原画；庆祝：烟花和彩屑；平静：贝母波带；累：落日、新月和罂粟；低落：撕开的金箔；烦躁：火焰），都是用原画里的材质在代码里拼出来的，不是另画的。
- 这是传统说法，不是科学。

## 隐私

生日和设置只存在你自己浏览器的本地存储里，不会上传。页面只向 Google Fonts 请求字体；保存动图时会从 unpkg 加载一个 GIF 编码库。

---

## How to use it

1. Open the link on a phone and enter a birthday. The time of birth, its time zone and your sex are optional: without a time there is no hour pillar, and without a sex there are no ten-year pillars.
2. The first card is your chart: inside the wheel, the ten planets at the moment you were born; on the rim, the Sun and the Moon where they are today. Tap a planet, a sign or one of the four charms to read about it.
3. **Press and hold the chart**: the gold leaf burns away from under your finger and drifts off as dust and flakes, and on the silk under it your four pillars are stitched stroke by stroke, in the order they are written, with your ten-year pillars and the pillars of this year, this month and today. Press and hold again to lay the leaf back.
4. Swipe left and say how you feel; only then do the other three cards turn over (a tap skips the short ceremony in between). A different mood changes what the whole deck is made of. Under each of the three hang two things: the element of the day, and the sky of the day (the two planets standing closest to an exact angle, and that angle between them, such as Mars square Uranus); tap either to read it. A card is fixed once it is turned, and tomorrow's is not shown until tomorrow.
5. To begin again: Settings (top right) has a Reset section. “Ask my mood again” turns the three cards face down for another draw today; “Start over” also forgets the birthday kept on this device, for the next person (it asks twice).
6. To keep it like an app: in Safari, Share → Add to Home Screen; in Chrome on Android, menu → Add to Home screen.

Limits: clock time rather than true solar time; no rising sign or houses by place; dishes and places come from a built-in list, not from what is near you; the six mood compositions are put together in code from the painting's own materials, not painted afresh. A tradition, not a science.

Privacy: your birthday and settings stay in your own browser's storage. The page asks Google Fonts for its typefaces, and loads a GIF encoder from unpkg only when you save a moving picture.

---

## Development

Plain browser JavaScript, no framework and no bundler. Everything is assembled into one file.

```
python3 build.py              # src/ -> docs/index.html (the site)
node test/engine.test.js      # the rules: calendar, planets, pillars, picks
python3 test/browser.py open bazi mood-calm mood-low first   # plays the page in headless Chrome, saves pictures to test/shots
python3 test/frames.py reveal kinds ceremony peel stitch arc lean  # exact frames of the motion, with the clock stopped
```

| File | What it does |
| --- | --- |
| `src/engine.js` | The rules. Sun, Moon and planets; four pillars and ten-year pillars; the card of the day. No drawing. |
| `src/artdata.js` | The painting, embedded, and where things are on it. |
| `src/hanzi.js` | The strokes of the characters on the cloth, in the order of writing. |
| `src/paint.js` | Tints the painting's ground per person; cuts textures out of it. |
| `src/looks.js` | What a mood does to the card: four compositions (pearl, torn, fete, blaze) besides the painting itself, and the materials they share. |
| `src/dusk.js` | The card of a tired day, drawn with a finer hand: setting Sun, new Moon, clouds, stars on threads, poppies, a moth. |
| `src/card.js` | The faces of the cards: chart, picture, back; charms, planets, lettering. |
| `src/bazi.js` | The embroidered face, and the order the needle goes in. |
| `src/food.js`, `src/places.js` | A drawing for every dish, drink and place. |
| `src/glass.js` | The six small windows the mood is chosen from. |
| `src/scene.js` | One frame: the row of cards on its arc, a card turned up by light (six ways, dealt anew each time) and leaning toward the hand, the leaf burning away, the stitching, the mood ceremony. |
| `src/page.js` | State, gestures, sheets, saving. |

The site is the `docs/` folder. GitHub Pages serves it from the `gh-pages` branch, which holds the contents of `docs/` and nothing else; after a rebuild, publish with `git subtree push --prefix docs origin gh-pages`. See `CLAUDE.md` for the conventions the code keeps to.

## Rights

© the repository owner. The painting and the code are not offered under an open-source licence; all rights reserved unless a licence file is added here.

One part is other people's work: the stroke outlines and stroke order in `src/hanzi.js` come from [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data) (the Make Me a Hanzi project), derived from Arphic Technology's fonts. That file alone is under the Arphic Public License (a copy is in `LICENSES/ARPHICPL.TXT`); the notice above does not cover it.
