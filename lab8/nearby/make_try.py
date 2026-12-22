#!/usr/bin/env python3
"""make_try.py: writes lab8/nearby/try.html, one self-contained page to try the nearby picks on a phone (python3 -I lab8/nearby/make_try.py).

The page carries in itself the demo's engine (engine-26a6015.js), src/nearby.js and the made-up city (test/fixtures), so it needs no build
and no other file: host it anywhere over https (geolocation needs a secure page) and open it. As the demo page does, it asks the phone's own
location dialog as soon as it has opened (TSNearby.ask: not where the browser says it is refused), asks OpenStreetMap's Overpass for real
(once: 3 km of everything, notable places out to 10 km; nothing else is sent anywhere), and lists what the card would pick for the
mood, energy, hour and diet chosen, with every place found under it and why each was set aside. Nothing is stored. The pictures are her
icons, read from the public demo's folder (https://gaiagao-dev.github.io/todays-sign/demo/pic/). Run this again after src/nearby.js changes."""
import json, pathlib

HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]
ENGINE = (HERE / 'engine-26a6015.js').read_text(encoding='utf-8')
NEARBY = (ROOT / 'src' / 'nearby.js').read_text(encoding='utf-8')
CITY = json.loads((ROOT / 'test' / 'fixtures' / 'nearby-made-up-city.json').read_text(encoding='utf-8'))
PICS = sorted(p.stem for p in (ROOT / 'docs' / 'pic').glob('*.webp'))

PAGE = r'''<!DOCTYPE html>
<html lang="zh-Hans">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>今日签 · 附近真实去处 · 试一下</title>
<style>
:root { --gold: #E3C27A; --ivory: #F7F0DC; --soft: rgba(247, 240, 220, .68); --line: rgba(235, 208, 140, .26); }
* { box-sizing: border-box; }
body { margin: 0; background: #0b0a10; color: var(--ivory); font: 15px/1.5 "Noto Serif SC", "Songti SC", Georgia, serif; padding: 18px 16px 60px; max-width: 560px; margin: 0 auto; }
h1 { font-size: 20px; color: var(--gold); margin: 4px 0 2px; font-weight: 600; } h2 { font-size: 16px; color: var(--gold); margin: 26px 0 8px; font-weight: 600; }
p.small, .small { font-size: 12.5px; color: var(--soft); margin: 4px 0; }
label { display: block; font-size: 12.5px; color: var(--soft); margin: 12px 0 4px; }
select, input[type=date], input[type=datetime-local] { width: 100%; min-height: 42px; border-radius: 10px; border: 1px solid var(--line); background: #15131b; color: var(--ivory); font: inherit; padding: 0 10px; color-scheme: dark; }
input[type=range] { width: 100%; accent-color: var(--gold); }
.row { display: flex; gap: 10px; } .row > * { flex: 1; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; } .chips label { display: inline-flex; gap: 5px; align-items: center; margin: 0; padding: 6px 10px; border: 1px solid var(--line); border-radius: 999px; font-size: 13px; color: var(--ivory); }
button { min-height: 44px; padding: 0 16px; border-radius: 999px; border: 1px solid var(--gold); background: transparent; color: var(--gold); font: inherit; cursor: pointer; margin: 10px 8px 0 0; }
button.main { background: var(--gold); color: #1a1410; font-weight: 600; }
.card { display: flex; gap: 12px; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--line); }
.card img { width: 74px; height: 74px; flex: none; } .card .k { font-size: 12px; color: var(--gold); letter-spacing: .06em; } .card .t { font-size: 17px; } .card .n, .card .w { font-size: 13px; color: var(--soft); }
table { width: 100%; border-collapse: collapse; font-size: 12px; } th, td { text-align: left; padding: 4px 4px; border-bottom: 1px solid rgba(235,208,140,.12); vertical-align: top; } th { color: var(--gold); font-weight: 500; }
td.num { text-align: right; white-space: nowrap; } .out { color: #b98b7a; } #status { min-height: 1.5em; }
</style>
</head>
<body>
<h1>附近真实去处 · 试一下</h1>
<p class="small">Real places near you, as the card would pick them. Try it on a phone.</p>
<p class="small">一打开就会弹出手机自己的定位询问；位置只用来向 OpenStreetMap 查附近的店（送出去的是约百米精度的位置），不保存、不记录。<br>The phone asks for your location as soon as the page opens; it is used only to ask OpenStreetMap what is nearby (rounded to about 100 m), and is never kept or logged.</p>

<label for="birth">生日（虚构的示例生日 · a made-up sample birthday）</label>
<input id="birth" type="date" value="1995-06-15" min="1900-01-01">
<div class="row">
  <div><label for="mood">心情 · Mood</label><select id="mood"></select></div>
  <div><label for="lang">语言 · Language</label><select id="lang"><option value="both">双语 · Both</option><option value="zh">中文</option><option value="en">English</option></select></div>
</div>
<label for="energy">还剩多少精力 · Energy left: <span id="eOut"></span></label>
<input id="energy" type="range" min="0" max="1" step="0.05" value="0.6">
<label for="when">时间（不填就是现在）· Time (empty: now)</label>
<input id="when" type="datetime-local">
<label>忌口 · Diet</label>
<div class="chips" id="diet"></div>

<button id="madeup" type="button">用虚构街区试 · Try the made-up block</button>
<p id="status" class="small"></p>

<h2>牌上会出 · What the card would say</h2>
<div id="picks"><p class="small">先定位，或者用虚构街区。· Locate first, or use the made-up block.</p></div>

<h2>找到的所有地方 · Everything found</h2>
<div id="all"></div>
<p class="small" style="margin-top:24px">数据 © OpenStreetMap 贡献者（ODbL）· Data © OpenStreetMap contributors (ODbL). 虚构街区里的店名、位置全是编的。· In the made-up block every name and position is invented.</p>

<script>
__ENGINE__
</script>
<script>
__NEARBY__
</script>
<script>
(function () {
  'use strict';
  var E = window.TSEngine, T = window.TSNearby, $ = function (id) { return document.getElementById(id); };
  var CITY = __CITY__, PICS = __PICS__, PIC = 'https://gaiagao-dev.github.io/todays-sign/demo/pic/', HAVE = {};
  PICS.forEach(function (id) { HAVE[id] = 1; });
  var MOODS = ['great', 'calm', 'tired', 'low', 'restless', 'celebrating'], DIETS = [['vegetarian', '素食', 'Vegetarian'], ['vegan', '纯素', 'Vegan'], ['pork', '不吃猪肉', 'No pork'], ['beef', '不吃牛肉', 'No beef'], ['seafood', '不吃海鲜', 'No seafood'], ['gluten', '无麸质', 'No gluten'], ['alcohol', '不喝酒', 'No alcohol']];
  var here = null, places = null, source = '';
  MOODS.forEach(function (m) { var o = document.createElement('option'); o.value = m; o.textContent = E.MOODS[m].zh + ' · ' + E.MOODS[m].en; if (m === 'calm') o.selected = true; $('mood').appendChild(o); });
  DIETS.forEach(function (d) { var l = document.createElement('label'); l.innerHTML = '<input type="checkbox" value="' + d[0] + '"> ' + d[1] + ' · ' + d[2]; $('diet').appendChild(l); });
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function L(zh, en) { var l = $('lang').value; return l === 'zh' ? zh : l === 'en' ? en : zh + ' · ' + en; }
  function when() { var v = $('when').value; return v ? new Date(v) : new Date(); }
  function R() { var o = {}; Array.prototype.forEach.call($('diet').querySelectorAll('input:checked'), function (i) { o[i.value] = true; }); return o; }
  function status(t) { $('status').textContent = t; }
  function render() {
    $('eOut').textContent = Math.round($('energy').value * 100) + '% · ' + L('看半径 ', 'radius ') + T.radiusFor(+$('energy').value) + ' m';
    if (!places) return;
    var b = /^(\d{4})-(\d{2})-(\d{2})$/.exec($('birth').value); if (!b) { status(L('生日填一下', 'Enter a birthday')); return; }
    var at = when(), mood = $('mood').value, e = +$('energy').value, diet = R();
    var card = E.drawCard({ y: +b[1], m: +b[2], d: +b[3], mood: mood, energy: e, system: 'mix', gender: '', where: 'anywhere', restrictions: diet, have: HAVE }, at);
    var r = T.pick({ card: card, restrictions: diet }, places, { at: at, engine: E, have: HAVE, debug: true }), zh = $('lang').value !== 'en', en = $('lang').value !== 'zh';
    var L0 = E.todayLuck(card.person, card.ctx), dirW = L0 ? (L0.dir.angle === null ? L('今天宜就近', 'today: stay close') : L('今天的幸运方位：' + L0.dir.zh, 'today’s lucky direction: ' + L0.dir.en.toLowerCase())) : '';
    var html = '<p class="small">' + esc(card.ctx.key + ' · ' + L(E.DAYPARTS[card.ctx.part].zh, E.DAYPARTS[card.ctx.part].en) + ' · ' + dirW + ' · ' + L('半径 ', 'radius ') + r.radius + ' m · ' + source) + '</p>';
    if (r.stayIn) html += '<p>' + esc(L('劲见底了：今天哪也别去，牌上照旧出“在家”。', 'Running on empty: the card says stay in, as it always has.')) + '</p>';
    ['go', 'eat', 'drink'].forEach(function (s) {
      var p = r[s], lab = { go: ['去哪', 'GO'], eat: ['吃', 'EAT'], drink: ['喝', 'DRINK'] }[s];
      if (!p) { var it = card.picks[s]; html += '<div class="card"><img alt="" src="' + PIC + (it ? it.id : 's-earth') + '.webp"><div><div class="k">' + esc(L(lab[0], lab[1])) + '</div><div class="t">' + esc(it ? L(it.zh, it.en) : '') + '</div><div class="w">' + esc(L('附近没有合适的，照旧用牌上原来的推荐', 'Nothing near fits: the card keeps its own pick')) + '</div></div></div>'; return; }
      var title = zh && en && p.nameZh && p.nameZh !== p.name ? p.nameZh + ' · ' + p.name : zh ? p.nameZh || p.name : p.nameEn || p.name;
      html += '<div class="card"><img alt="" src="' + PIC + p.icon + '.webp"><div><div class="k">' + esc(L(lab[0], lab[1])) + '</div><div class="t">' + esc(title) + '</div><div class="n">' + esc(L(p.note.zh, p.note.en)) + (p.open === null ? esc(L(' · 营业时间不明', ' · hours unknown')) : '') + '</div><div class="w">' + esc(L(p.why.zh, p.why.en)) + '</div><div class="n">' + esc(L('好不好（OSM 替代分，不是评分）', 'how good (an OSM stand-in, not a rating)')) + ' ' + p.quality + (p.notable ? L(' · 有名', ' · notable') : '') + ' · © OpenStreetMap</div></div></div>';
    });
    $('picks').innerHTML = html;
    var rows = ['<table><tr><th>' + L('排名', 'rank') + '</th><th>' + L('地方', 'place') + '</th><th>' + L('类', 'kind') + '</th><th class="num">m</th><th class="num">' + L('分', 'score') + '</th></tr>'];
    ['go', 'eat', 'drink'].forEach(function (s) { (r.ranked[s] || []).forEach(function (c, i) { var k = T.kind(c.kind); rows.push('<tr><td>' + s + ' ' + (i + 1) + '</td><td>' + esc(c.name) + '</td><td>' + esc(L(k.zh, k.en)) + '</td><td class="num">' + c.dist + ' ' + esc(L(T.dirWords(c.bearing).zh, T.dirWords(c.bearing).en)) + '</td><td class="num" title="' + esc(JSON.stringify(c.parts)) + '">' + c.total + '</td></tr>'); }); });
    (r.left || []).forEach(function (c) { var k = T.kind(c.kind); rows.push('<tr class="out"><td>' + L('未选', 'out') + '</td><td>' + esc(c.name) + '</td><td>' + esc(L(k.zh, k.en)) + '</td><td class="num">' + c.dist + '</td><td class="num">' + esc(c.gate) + '</td></tr>'); });
    rows.push('</table>'); $('all').innerHTML = '<p class="small">' + places.length + L(' 处有名字、能归类的地方', ' named places of a kind we know') + '</p><div style="overflow-x:auto">' + rows.join('') + '</div>';
    status('');
  }
  function locate() { // as the demo page does: the phone's own dialog, once, as soon as the page is up; nothing asked where it is refused
    status(L('在问位置（手机会弹出询问）……', 'Asking for the location (the phone will ask you)…'));
    T.ask(null, function (err, fix) {
      if (err) { status(L('没拿到位置（', 'No location (') + err + L('）。牌上会照旧推荐；可以点“用虚构街区试”。', '). The card would keep its own picks; try the made-up block.')); return; }
      here = fix; status(L('在向 OpenStreetMap 查附近（3 公里内全部，10 公里内有名的）……', 'Asking OpenStreetMap what is near (everything within 3 km, notable places within 10 km)…'));
      var t0 = Date.now();
      T.providers.overpass.search(here.lat, here.lon, T.radiusFor(1), null, { day: new Date().toDateString() }).then(function (list) { places = list; source = L('OpenStreetMap 实时 ', 'OpenStreetMap, live ') + ((Date.now() - t0) / 1000).toFixed(1) + ' s'; render(); },
        function (e2) { status(L('没查到：', 'Could not ask: ') + (e2 && e2.message || e2) + L('。牌上会照旧推荐。', '. The card would keep its own picks.')); });
    });
  }
  requestAnimationFrame(function () { setTimeout(locate, 300); });
  $('madeup').addEventListener('click', function () { here = { lat: CITY.centre.lat, lon: CITY.centre.lon }; places = T.parse(CITY, here.lat, here.lon); source = L('虚构街区（不是真的店）', 'the made-up block (not real shops)'); render(); });
  ['birth', 'mood', 'energy', 'when', 'lang'].forEach(function (id) { $(id).addEventListener('input', render); $(id).addEventListener('change', render); });
  $('diet').addEventListener('change', render);
  render();
})();
</script>
</body>
</html>
'''

out = PAGE.replace('__ENGINE__', ENGINE.replace('</script', '<\\/script')).replace('__NEARBY__', NEARBY.replace('</script', '<\\/script')) \
          .replace('__CITY__', json.dumps(CITY, ensure_ascii=False)).replace('__PICS__', json.dumps(PICS))
(HERE / 'try.html').write_text(out, encoding='utf-8')
print('try.html', len(out.encode('utf-8')) // 1024, 'KB')
