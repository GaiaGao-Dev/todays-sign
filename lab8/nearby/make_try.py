#!/usr/bin/env python3
"""make_try.py: writes lab8/nearby/try.html, one self-contained page to try the nearby picks on a phone (python3 -I lab8/nearby/make_try.py).

The page carries in itself the demo's engine (engine-26a6015.js), src/nearby.js and the made-up city (test/fixtures), so it needs no build
and no other file: host it anywhere over https (geolocation needs a secure page) and open it. As the demo page does, it asks the phone's own
location dialog as soon as it has opened, and fetches the map round the person. It then shows, in this order: whether the position was given and
what each source answered; how many places of each kind there are; the three cards. Every change of mood, energy, hour or diet picks again from
what is in hand; the button does what the real page does when the cards are dealt, and asks once about the opening hours of the places that lead
(one question a press, no more: src/nearby.js, SOURCES.nominatim, says why). Nothing is stored. The pictures are her icons, read from the public
demo's folder (https://gaiagao-dev.github.io/todays-sign/demo/pic/). Run this again after src/nearby.js changes."""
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
<p class="small">一打开就会弹出手机自己的定位询问。位置只留在这一页里，不保存、不发出去：地图服务器只看得到取了哪几格地图（每格约两公里见方），和发牌时问了哪些店的营业时间。<br>The phone asks for your location as soon as the page opens. It stays in this page, and is neither kept nor sent: the map’s servers see only which squares of the map were fetched (about two kilometres a side) and, at a deal, which shops’ opening hours were asked for.</p>

<h2>查得怎么样 · How the search stands</h2>
<div id="how"></div>
<button id="again" type="button">再查一次 · Look again</button>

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

<button id="deal" type="button" class="main">发牌（问一次营业时间）· Deal the cards</button>
<button id="madeup" type="button">用虚构街区试 · Try the made-up block</button>
<p id="status" class="small"></p>

<h2>牌上会出 · What the card would say</h2>
<div id="picks"><p class="small">先定位，或者用虚构街区。· Locate first, or use the made-up block.</p></div>

<h2>排名和没入选的 · The ranking, and what was set aside</h2>
<div id="all"></div>
<p class="small" style="margin-top:24px">数据 © OpenStreetMap 贡献者（ODbL），经 OpenFreeMap © OpenMapTiles 和 VersaTiles · Data © OpenStreetMap contributors (ODbL), by way of OpenFreeMap © OpenMapTiles and VersaTiles. 虚构街区里的店名、位置全是编的。· In the made-up block every name and position is invented.</p>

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
  var S = null, made = false, places = null, dealt = null, deals = 0, t0 = Date.now(), took = 0;
  MOODS.forEach(function (m) { var o = document.createElement('option'); o.value = m; o.textContent = E.MOODS[m].zh + ' · ' + E.MOODS[m].en; if (m === 'calm') o.selected = true; $('mood').appendChild(o); });
  DIETS.forEach(function (d) { var l = document.createElement('label'); l.innerHTML = '<input type="checkbox" value="' + d[0] + '"> ' + d[1] + ' · ' + d[2]; $('diet').appendChild(l); });
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function L(zh, en) { var l = $('lang').value; return l === 'zh' ? zh : l === 'en' ? en : zh + ' · ' + en; }
  function when() { var v = $('when').value; return v ? new Date(v) : new Date(); }
  function R() { var o = {}; Array.prototype.forEach.call($('diet').querySelectorAll('input:checked'), function (i) { o[i.value] = true; }); return o; }
  function status(t) { $('status').textContent = t; }
  function input() {
    var b = /^(\d{4})-(\d{2})-(\d{2})$/.exec($('birth').value); if (!b) return null; var diet = R();
    return { card: E.drawCard({ y: +b[1], m: +b[2], d: +b[3], mood: $('mood').value, energy: +$('energy').value, system: 'mix', gender: '', where: 'anywhere', restrictions: diet, have: HAVE }, when()), restrictions: diet };
  }
  var WHY = { denied: ['被拒绝了（在浏览器或手机设置里打开）', 'refused (allow it in the browser’s or the phone’s settings)'], timeout: ['等了 8 秒没等到', 'no fix within 8 seconds'], unavailable: ['手机没给出位置', 'the phone gave none'], none: ['这个浏览器没有定位', 'this browser has none'], silent: ['等了 25 秒手机一声不响（换 Safari 或 Chrome 打开试试）', 'the phone said nothing for 25 seconds (try Safari or Chrome)'] };
  function how() { // the position; who answered; how many of each kind: one language after the other
    var st = S.state, tried = Object.keys(S.answered).length + Object.keys(S.failed).length > 0, by = {}, near = (places || []).filter(function (p) { return p.dist <= 3000; }); near.forEach(function (p) { by[p.kind] = (by[p.kind] || 0) + 1; });
    var order = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; }), sec = took ? (took / 1000).toFixed(1) : '';
    function lines(en) {
      var l = [], t = function (zh, e) { return en ? e : zh; }, w = WHY[S.why];
      l.push(t('位置：', 'Position: ') + (made ? t('虚构街区的中心', 'the middle of the made-up block') : st === 'asking' ? t('在问手机……', 'asking the phone…') : st === 'no-position' ? (w ? t(w[0], w[1]) : S.why) : t('拿到了', 'given')));
      if (!made && (tried || st === 'looking')) l.push(t('地图：', 'Map: ') + (st === 'looking' ? t('在查…… ', 'looking… ') : st === 'no-answer' ? t('哪一家都没回应。', 'nobody answered. ') : '') + ['openfreemap', 'versatiles', 'osmf'].map(function (k) { return S.answered[k] || S.failed[k] ? k + ' ' + (S.answered[k] || 0) + t(' 格', ' squares') + (S.failed[k] ? t('，没回应 ', ', no answer ') + S.failed[k] : '') : ''; }).filter(Boolean).join(t('；', '; ')) + (sec ? t('，用了 ' + sec + ' 秒', ', ' + sec + ' s') : ''));
      if (!made && st === 'ready') l.push(t('营业时间：', 'Opening hours: ') + (S.asked ? t('问了 ' + S.asked + ' 次，最近一次', 'asked ' + S.asked + (S.asked === 1 ? ' time' : ' times') + ', the last ') + (S.hours === 'checked' ? t('有回答', 'answered') : t('没回应', 'not answered')) : t('还没问（按“发牌”才问）', 'not asked yet (only when the cards are dealt)')));
      if (places) l.push(t('找到：' + places.length + ' 处，3 公里内 ' + near.length + ' 处：', 'Found: ' + places.length + ' places, ' + near.length + ' within 3 km: ') + order.map(function (k) { return t(T.kind(k).zh, T.kind(k).en) + ' ' + by[k]; }).join(t('、', ', ')));
      return l;
    }
    var lang = $('lang').value; $('how').innerHTML = (lang === 'en' ? [] : lines(false)).concat(lang === 'zh' ? [] : lines(true)).map(function (x) { return '<p class="small">' + esc(x) + '</p>'; }).join('');
  }
  function render(got) { // got: what a real deal found; without it, a choice from what is in hand, asking nobody
    $('eOut').textContent = Math.round($('energy').value * 100) + '% · ' + L('看半径 ', 'radius ') + T.radiusFor(+$('energy').value) + ' m';
    how(); if (!places) return; var inp = input(); if (!inp) { status(L('生日填一下', 'Enter a birthday')); return; }
    var card = inp.card, at = when(), r = T.pick(inp, places, { at: at, engine: E, have: HAVE, debug: true }), zh = $('lang').value !== 'en', en = $('lang').value !== 'zh', miss = got && got.miss || {};
    var L0 = E.todayLuck(card.person, card.ctx), dirW = L0 ? (L0.dir.angle === null ? L('今天宜就近', 'today: stay close') : L('今天的幸运方位：' + L0.dir.zh, 'today’s lucky direction: ' + L0.dir.en.toLowerCase())) : '';
    var html = '<p class="small">' + esc(card.ctx.key + ' · ' + L(E.DAYPARTS[card.ctx.part].zh, E.DAYPARTS[card.ctx.part].en) + ' · ' + dirW + ' · ' + L('半径 ', 'radius ') + r.radius + ' m') + '</p>';
    if (r.stayIn) html += '<p>' + esc(L('劲见底了：今天哪也别去，牌上照旧出“在家”。', 'Running on empty: the card says stay in, as it always has.')) + '</p>';
    ['go', 'eat', 'drink'].forEach(function (s) {
      var p = r[s], lab = { go: ['去哪', 'GO'], eat: ['吃', 'EAT'], drink: ['喝', 'DRINK'] }[s], none = T.noneWords(miss[s], s, r.radius);
      if (!p) { var it = card.picks[s]; html += '<div class="card"><img alt="" src="' + PIC + (it ? it.id : 's-earth') + '.webp"><div><div class="k">' + esc(L(lab[0], lab[1])) + '</div><div class="t">' + esc(it ? L(it.zh, it.en) : '') + '</div><div class="w">' + esc(r.stayIn || (it && it.kind === 'stay') ? '' : L(none[0], none[1])) + '</div></div></div>'; return; }
      var tz = T.title(p, 'zh'), te = T.title(p, 'en'), title = zh && en && tz !== te ? tz + ' · ' + te : zh ? tz : te;
      html += '<div class="card"><img alt="" src="' + PIC + p.icon + '.webp"><div><div class="k">' + esc(L(lab[0], lab[1])) + '</div><div class="t">' + esc(title) + '</div><div class="n">' + esc(L(p.note.zh, p.note.en)) + '</div><div class="w">' + esc(L(p.why.zh, p.why.en)) + '</div><div class="n">' + esc(L('资料齐不齐（替代分，不是谁打的分）', 'how fully it is written down (a stand-in, nobody’s mark)')) + ' ' + p.quality + (p.notable ? L(' · 有名', ' · well known') : '') + ' · ' + T.CREDIT + '</div></div></div>';
    });
    $('picks').innerHTML = html;
    var rows = ['<table><tr><th>' + L('排名', 'rank') + '</th><th>' + L('地方', 'place') + '</th><th>' + L('类', 'kind') + '</th><th class="num">m</th><th class="num">' + L('分', 'score') + '</th></tr>'];
    ['go', 'eat', 'drink'].forEach(function (s) { ((r.ranked || {})[s] || []).slice(0, 40).forEach(function (c, i) { var k = T.kind(c.kind); rows.push('<tr><td>' + s + ' ' + (i + 1) + '</td><td>' + esc(c.name) + '</td><td>' + esc(L(k.zh, k.en)) + '</td><td class="num">' + c.dist + ' ' + esc(L(T.dirWords(c.bearing).zh, T.dirWords(c.bearing).en)) + '</td><td class="num" title="' + esc(JSON.stringify(c.parts)) + '">' + c.total + '</td></tr>'); }); });
    (r.left || []).slice(0, 60).forEach(function (c) { var k = T.kind(c.kind); rows.push('<tr class="out"><td>' + L('未选', 'out') + '</td><td>' + esc(c.name) + '</td><td>' + esc(L(k.zh, k.en)) + '</td><td class="num">' + c.dist + '</td><td class="num">' + esc(c.gate) + '</td></tr>'); });
    rows.push('</table>'); $('all').innerHTML = '<p class="small">' + esc(L('每张牌排在前面的 40 处，和离得最近、没入选的 60 处（右边是没入选的原因）', 'The first 40 for each card, and the 60 nearest that were set aside (with the reason on the right)')) + '</p><div style="overflow-x:auto">' + rows.join('') + '</div>';
  }
  function fresh() { places = made ? T.parse(CITY, CITY.centre.lat, CITY.centre.lon) : S.places().length ? S.places() : places; }
  function locate(again) { // as the demo page does: the phone's own dialog as soon as the page is up, and the map round the person
    made = false; t0 = Date.now(); took = 0; status(''); S = S || T.search({ now: when, tell: function () { how(); } });
    S.start(again).then(function () { took = Date.now() - t0; fresh(); render(); });
  }
  requestAnimationFrame(function () { setTimeout(function () { locate(false); }, 300); });
  $('again').addEventListener('click', function () { locate(true); });
  $('deal').addEventListener('click', function () { // what the real page does when the cards are dealt
    var inp = input(); if (!inp || !S) return; if (made) { render(); return; } status(L('在找你附近的店……', 'Looking around you…')); $('deal').disabled = true;
    S.find(inp, { at: when(), engine: E, have: HAVE, deal: ++deals }).then(function (got) { $('deal').disabled = false; fresh(); render(got); status(S.state === 'ready' ? '' : L('没查成，原因在最上面。', 'It did not work: the reason is at the top.')); });
  });
  $('madeup').addEventListener('click', function () { made = true; S = S || T.search({ now: when }); fresh(); render(); status(L('虚构街区：不是真的店', 'The made-up block: no real shops')); });
  ['birth', 'mood', 'energy', 'when', 'lang', 'diet'].forEach(function (id) { ['input', 'change'].forEach(function (ev) { $(id).addEventListener(ev, function () { if (S) render(); }); }); });
})();
</script>
</body>
</html>
'''

out = PAGE.replace('__ENGINE__', ENGINE.replace('</script', '<\\/script')).replace('__NEARBY__', NEARBY.replace('</script', '<\\/script')) \
          .replace('__CITY__', json.dumps(CITY, ensure_ascii=False)).replace('__PICS__', json.dumps(PICS))
(HERE / 'try.html').write_text(out, encoding='utf-8')
print('try.html', len(out.encode('utf-8')) // 1024, 'KB')
