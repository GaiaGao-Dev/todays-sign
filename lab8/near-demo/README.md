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
