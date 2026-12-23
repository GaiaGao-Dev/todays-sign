/* The page where two birthdays become one picture. Everything is worked out on the device: nothing typed here is sent anywhere. */
(function () {
  'use strict';
  var E = window.TSEngine, P = window.TSPaint, Born = window.TSBirthplace, $ = function (id) { return document.getElementById(id); };
  var zh = (function () { var q = /[?&]lang=(zh|en)/.exec(location.search); return q ? q[1] === 'zh' : /^zh/i.test(navigator.language || ''); })(), art = null, made = null;
  var T = {
    title: ['Two skies, one picture', '两个人的星盘'], titleOne: ['Your sky', '一个人的星盘'],
    say: ['Your sky and theirs, on the day each of you was born, laid one over the other. The picture above is a sample.', '把你们出生那天的天空叠在一起，画成一张画。上面这张是样品。'],
    sayDone: ['The gold threads join the planets the two of you share.', '金线连着的，是你们之间有联系的行星。'], sayOne: ['The sky on the day you were born.', '你出生那天的天空。'],
    you: ['You', '你'], them: ['Them', 'TA'], date: ['Birthday', '生日'], time: ['Time, if you know it', '几点，知道就填'], city: ['City of birth, or the nearest', '出生城市，没有就选最近的'], line: ['A line to print on it, if you like', '画上印一句话，可以不填'],
    go: ['Draw it', '画出来'], busy: ['Drawing…', '正在画…'], keep: ['Save', '存图'], send: ['Send', '发出去'], again: ['Change', '改一下'],
    note: ['Nothing you type leaves this device. Without a time of birth we take noon, and the Moon may be off by a few degrees. Leave the second birthday empty and the picture is of one person.', '填的东西只在这台手机里算，不上传。没填几点就按中午算，月亮可能差几度。第二个生日空着，就画一个人的。'],
    need: ['Please put in your birthday.', '先填你的生日。'], later: ['That date has not come yet.', '这个日子还没到。'], none: ['No city', '不填城市'],
    hold: ['Or hold a finger on the picture to save it.', '也可以按住图片存。'],
    home: ['Today’s cards, free', '看今天的签，免费'],
    threads: ['What the threads join', '金线连着什么'], noThreads: ['None of your planets stand close enough to be joined, so this picture has no threads.', '你们的行星之间没有离得够近的，所以这张画上没有金线。'], fail: ['It could not be drawn here. Please try another browser.', '这个浏览器画不出来，换一个试试。']
  };
  var STAR = { sun: ['Sun', '太阳', 'who you are', '自己'], moon: ['Moon', '月亮', 'feelings', '心情'], mercury: ['Mercury', '水星', 'talk', '说话'], venus: ['Venus', '金星', 'love', '喜欢'], mars: ['Mars', '火星', 'drive', '劲头'], jupiter: ['Jupiter', '木星', 'luck', '好运'], saturn: ['Saturn', '土星', 'staying power', '长久'] };
  var ANGLE = { 0: ['stand side by side', '挨在一起'], 120: ['get along easily', '合得来'], 60: ['help each other', '互相帮'] };
  function t(k) { return T[k][zh ? 1 : 0]; }

  function cities(sel) {
    var keep = sel.value; sel.textContent = ''; var o = document.createElement('option'); o.value = ''; o.textContent = t('none'); sel.appendChild(o);
    Born.groups.forEach(function (g) { var b = document.createElement('optgroup'); b.label = zh ? g.zh : g.en; g.cities.forEach(function (c) { var p = document.createElement('option'); p.value = c.id; p.textContent = zh ? c.zh : c.en; b.appendChild(p); }); sel.appendChild(b); });
    sel.value = keep;
  }
  function words() {
    document.documentElement.lang = zh ? 'zh-CN' : 'en'; document.title = t(made && !made.two ? 'titleOne' : 'title');
    document.querySelectorAll('[data-t]').forEach(function (n) { n.textContent = t(n.getAttribute('data-t')); });
    $('tongue').textContent = zh ? 'EN' : '中文'; $('title').textContent = t(made && !made.two ? 'titleOne' : 'title'); $('say').textContent = made ? t(made.two ? 'sayDone' : 'sayOne') : t('say'); $('go').textContent = t('go'); $('note').textContent = t('note'); $('keep').textContent = t('keep'); $('send').textContent = t('send'); $('again').textContent = t('again'); $('home').textContent = t('home'); $('hold').textContent = t('hold');
    $('art').alt = made ? t(made.two ? 'sayDone' : 'sayOne') : t('say'); [$('c1'), $('c2')].forEach(cities); if (made) threads();
  }
  function threads() {
    $('threads').hidden = !made.two; $('threadsHead').textContent = t('threads'); var ul = $('threadsList'); ul.textContent = '';
    if (!made.ties.length) { var n = document.createElement('li'); n.textContent = t('noThreads'); ul.appendChild(n); }
    made.ties.forEach(function (x) { var a = STAR[x.a], b = STAR[x.b], li = document.createElement('li'); li.textContent = zh ? '你的' + a[1] + '（' + a[3] + '）和 TA 的' + b[1] + '（' + b[3] + '）' + ANGLE[x.kind][1] : 'Your ' + a[0] + ' (' + a[2] + ') and their ' + b[0] + ' (' + b[2] + ') ' + ANGLE[x.kind][0]; ul.appendChild(li); });
  }

  // a person: the ten planets at the moment of birth, and the colour his or her daily card has
  function person(date, time, city) {
    var b = date.split('-').map(Number), tm = /^(\d{2}):(\d{2})/.exec(time || ''), at = tm ? +tm[1] + tm[2] / 60 : 12, c = Born.city(city), tz = c ? Born.offset(c, b[0], b[1], b[2], at) : -new Date(b[0], b[1] - 1, b[2], 12).getTimezoneOffset() / 60;
    return { planets: E.planets(E.jdn(b[0], b[1], b[2]) - 0.5 + (at - tz) / 24), ground: E.person(b[0], b[1], b[2]).dmEl, date: b[0] + ' · ' + ('0' + b[1]).slice(-2) + ' · ' + ('0' + b[2]).slice(-2) };
  }
  function draw(d) { // d: { a: [date, time, city], b: the same or null, line }
    var a = person.apply(null, d.a), b = d.b ? person.apply(null, d.b) : null;
    if (b && b.ground === a.ground) b.ground = E.ELS[(E.ELS.indexOf(a.ground) + 1) % 5]; // two of one colour: the second takes the colour that the first one feeds, so that there are two skies to see
    return window.TSPair.draw({ a: a, b: b, line: d.line || '' });
  }
  function ready(line) {
    var f = document.fonts, wait = f && f.load ? Promise.all([f.load('600 42px Cinzel', '0123456789 ·'), f.load('italic 600 46px "Cormorant Garamond"', line || 'a'), f.load('600 42px "Noto Serif SC"', line || '一'), f.load('400 30px Cinzel', '0')]).catch(function () {}) : Promise.resolve();
    return Promise.all([Promise.race([wait, new Promise(function (ok) { setTimeout(ok, 3500); })]), new Promise(function (ok) { P.load(ok); })]);
  }

  $('tongue').addEventListener('click', function () { zh = !zh; words(); });
  $('ask').addEventListener('submit', function (ev) {
    ev.preventDefault(); var now = new Date(), today = now.getFullYear() + '-' + ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2), d1 = $('d1').value, d2 = $('d2').value;
    if (!d1) { $('wrong').textContent = t('need'); $('d1').focus(); return; } if (d1 > today || d2 > today) { $('wrong').textContent = t('later'); return; }
    $('wrong').textContent = ''; $('go').disabled = true; $('go').textContent = t('busy'); $('frame').className = 'frame busy' + ($('frame').classList.contains('tall') ? ' tall' : ''); document.activeElement.blur(); window.scrollTo({ top: 0, behavior: 'smooth' });
    var line = $('line').value.trim(), job = { a: [d1, $('t1').value, $('c1').value], b: d2 ? [d2, $('t2').value, $('c2').value] : null, line: line };
    ready(line).then(function () { return new Promise(function (ok) { setTimeout(ok, 260); }); }).then(function () {
      var c = draw(job); return new Promise(function (ok, no) { c.toBlob(function (b) { if (b) ok({ blob: b, two: !!job.b, ties: c.ties, w: c.width, h: c.height }); else no(new Error('no picture')); }, 'image/jpeg', 0.95); });
    }).then(function (m) {
      if (art) URL.revokeObjectURL(art); art = URL.createObjectURL(m.blob); made = m; var im = $('art'); im.width = m.w; im.height = m.h;
      im.onload = function () { im.onload = null; $('frame').className = 'frame lit' + (m.two ? '' : ' tall'); $('done').hidden = false; $('ask').hidden = true; words(); }; im.src = art;
    }).catch(function (e) { if (window.console) console.error(e); $('frame').className = 'frame'; $('wrong').textContent = t('fail'); }).then(function () { $('go').disabled = false; $('go').textContent = t('go'); });
  });
  function file() { return new File([made.blob], made.two ? 'two-skies.jpg' : 'one-sky.jpg', { type: 'image/jpeg' }); }
  // where the page is shown inside Claude the file is handed over there; elsewhere the browser saves it
  var saver = null; if (window.claude && window.claude.use) window.claude.use('downloads').then(function (d) { saver = d; }).catch(function () {});
  try { $('hold').hidden = !window.matchMedia('(pointer: coarse)').matches; } catch (e) { /* as it is */ }
  $('keep').addEventListener('click', function () {
    if (saver) { saver.save({ filename: file().name, data: made.blob }).catch(function (e) { if (!e || e.code !== 'declined') $('hold').hidden = false; }); return; }
    var a = document.createElement('a'); a.href = art; a.download = made.two ? 'two-skies.jpg' : 'one-sky.jpg'; document.body.appendChild(a); a.click(); a.remove();
  });
  $('send').addEventListener('click', function () { navigator.share({ files: [file()] }).catch(function () { /* put away without sending */ }); });
  $('again').addEventListener('click', function () { $('done').hidden = true; $('ask').hidden = false; $('d1').focus({ preventScroll: true }); $('ask').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  try { if (!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }))) $('send').hidden = true; } catch (e) { $('send').hidden = true; }
  if (document.documentElement.hasAttribute('data-framed')) $('send').hidden = true; // a page shown inside Claude may not open the share sheet itself
  // on the phone that has the daily card, one's own birthday is there already: it is read from the phone and stays on it
  try { var kept = JSON.parse(localStorage.getItem('todays-sign-near-v1') || localStorage.getItem('todays-sign-demo-v1') || 'null'); if (kept && /^\d{4}-\d{2}-\d{2}$/.test(kept.birth || '')) { words(); $('d1').value = kept.birth; if (/^\d{2}:\d{2}$/.test(kept.btime || '')) $('t1').value = kept.btime; if (Born.city(kept.btz)) $('c1').value = kept.btz; } } catch (e) { /* private mode */ }
  words(); P.load(function () {}); // the painting is unpacked while the birthdays are being typed
  window.__TWO = { draw: draw, person: person, ready: ready };
})();
