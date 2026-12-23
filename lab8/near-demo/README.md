# near-demo：把 12-22 的三样改动放到 demo 上

`demo-to-near.patch` 对的是 `gh-pages` 上 2613729 的 `demo/index.html`（sha256 开头 0f612e0c5beda026）。它一次带三样：附近的真店名（`lab8/nearby`）、第一次进来问时辰和城市（`lab8/birth`）、守护者说人话的解读（分支 `readings-plain`）。

    cd <gh-pages 的工作副本>
    patch -p1 < demo-to-near.patch          # 改 demo/index.html
    cp <这个分支>/src/nearby.js demo/nearby.js

页面里写着 `nearby.js?v=` 加这个文件的指纹：`nearby.js` 改了，就用 `lab8/nearby/make_patch.py` 重打那一部分。

`python3 lab8/near-demo/e2e.py <页面文件夹> <输出前缀> [--spot union|flushing|nassau] [--lang zh|en|both] [--mood …] [--energy …] [--now …]`：从头走一遍第一次打开（月亮、生日、时辰和城市、忌口、今日行运、心情、精力、三张牌），用存下来的真地图，每一步截图。生日是编的，地点是公共场所。

near-demo 自己的存档名是 `todays-sign-near-v1`，补丁里保留的是 demo 的 `todays-sign-demo-v1`。

`python3 lab8/near-demo/webkit.py <页面文件夹> <输出前缀> […同上]`：同一趟，换成 WebKit（Safari 的内核，iPhone 上所有浏览器都是它）。12-22 跑过两趟（法拉盛晚上、联合广场中午），没有报错。它只是内核：没有 iOS、没有系统定位框、没有手指，真机仍要试。

## 12-22 晚：为什么选这家

`near-to-why.patch` 是 near-demo 从 227eadd 到 3cd9105 的改动（对的是 227eadd 的页面）；`why_edits.py <旧页面> <新页面> <nearby.js>` 是写它的脚本，`nearby.js` 一改就要重跑，页面里的指纹才对得上。`demo-to-near.patch` 已经重做，一次带上全部改动（`nearby.js` 用这个分支 `src/` 里的）。

`python3 lab8/near-demo/back.py <页面文件夹> <输出前缀> [--lang zh|en|both] [--cards 1,2,3] [--w 375 --h 667] [--hour none] [--old]`：直接翻到三张牌的正面和背面截图，并把每家店的话打印出来。

## 12-23：穿什么（第四张牌）和天气

`why-to-wear.patch` 是 near-demo 从 3cd9105 的页面到这一版的改动，由 `wear_edits.py <旧页面> <新页面> <nearby.js> <要写出的 wear.js> <src 文件夹>` 写出。它把 `src/wear.js`（挑衣服、说话、读天气）、`src/wardrobe.js` 和 `src/wardrobe-pieces.js`（27 件衣服的画法）拼成一个 `wear.js`，**要和 `index.html`、`nearby.js` 一起放上去**。三个文件里哪个改了都要重跑，再把新补丁存下来，`test/nearby.test.js` 会对两个指纹。星盘上行星互相盖住的修补（dev 上的 `lab8/goods/place_edit.py`）叠在它后面。

`python3 lab8/near-demo/wear.py <页面文件夹> <输出前缀> [--sky wind|cold|snow|rain|cool|mild|hot|none|slow|real] [--answer no|yes] …`：点按钮走"精力 → 衣服穿好了吗 → 翻牌 → 牌背"，打印这一身、每句话、问了天气几次、牌背字有多大。`--old <旧页面文件夹>` 用旧页面发牌、新页面打开；`--touch` 点萤火珠和五颗色珠；`--save 1,2` 用页面自己的按钮存图；`--key w` 用键盘答。用法写在文件头。天气是编的（`sky.py`），`real` 是存下来的一份真回复。

`webkit.py … --wear no|yes --sky …`：同一件事在 Safari 的内核里走一遍，从第一次打开开始。

`穿-图标清单.md`：给她画图用的 27 件清单，最后一节写了图来了以后页面要改哪三处（**还没接**）。

天气只问美国境内（api.weather.gov，不要钥匙，位置四舍五入到约一公里，最多等四秒，发一次牌问一次）；别处或没问到，就按当月和纬度估，并且在牌上说明。
