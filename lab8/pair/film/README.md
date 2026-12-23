# 双人签的片子（2026-12-22 夜，37 秒，1080×1920）

每一帧都是时间的函数，用页面自己的牌、火漆、蜻蜓画出来（`film.js`），声音一个音一个音合成（`sound.py`）。心情和精力两屏是 app 的真界面（`stills.py` 截的）。

    export NEAR=<分支 nearby 的 lab8/nearby> SITE=<near-demo 的页面文件夹> WORK=<放中间文件的空文件夹>
    python3 stills.py                                   # app 的心情页和精力页
    python3 shoot.py stills $WORK/sheet.jpg 0.9,9.5,22.8,26.2   # 先看几帧（秒）
    python3 shoot.py film $WORK/p1.mp4 0 600; python3 shoot.py film $WORK/p2.mp4 600 1109   # 可以两个一起跑，各约一分钟
    python3 sound.py                                    # $WORK/sound.wav
    ffmpeg -f concat …p1、p2… -i $WORK/sound.wav -c:v copy -c:a aac out.mp4

`two.js`：两个编的人（1995-06-14 09:30 成都，1996-02-15 20:12 纽约）、两处公共地点（联合广场、波士顿公园），用 near-demo 的算法在真地图上找两个人都最合适的一样东西。那晚是面：纽约 Bites of Xi’an（西府小厨，559 米）、波士顿 Ten Second Yunnan Rice Noodles（585 米）；两个人的月亮都在摩羯。产品里还没有双人的算法和链接，片子只是示意。
