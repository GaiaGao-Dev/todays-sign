/* Today's Sign — page behaviour. */
(function () {
  'use strict';
  var E = window.TSEngine, Dr = window.TSDraw;
  var $ = function (id) { return document.getElementById(id); };
  var LOOP = 3000, KEY = 'todays-sign-v1';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var UI = {
    flipHint: ['Tap the card to turn it over and read why.', '点一下卡片翻面，看为什么是这张。'],
    savePng: ['Save image', '保存图片'], saveGif: ['Save GIF', '保存 GIF'], saveVideo: ['Save video', '保存视频'], copyCaption: ['Copy caption', '复制文案'],
    tabSolo: ['Just me', '只有我'], tabTable: ['A table of friends', '一桌朋友'],
    birth: ['Birthday', '生日'], gender: ['For your decade cycle', '排大运用'], female: ['Female', '女'], male: ['Male', '男'], skip: ['Skip', '跳过'],
    exampleNote: ['This is an example birthday. Change it to see your own card.', '这是示例生日，换成你的就出你自己的卡。'],
    mood: ['Mood right now', '现在的心情'], restr: ['Anything you do not eat or drink', '忌口'],
    members: ['Who is at the table (2 to 8)', '这一桌有谁（2 到 8 人）'], addMember: ['Add a person', '加一个人'],
    membersNote: ['These are example names and birthdays. Replace them with your table.', '这些是示例名字和生日，换成你们这桌的。'],
    tmood: ['The table’s energy', '这一桌的状态'], trestr: ['Anything the table does not eat or drink', '这一桌的忌口'],
    photo: ['Table photo', '合影'], liveBtn: ['Open the camera', '打开相机'], photoBtn: ['Take or choose a photo', '拍一张或选一张'],
    shutter: ['Take the picture', '拍'], closeLive: ['Close camera', '关相机'],
    photoNote: ['Your table’s sign is laid over the picture. The photo stays on this device.', '把这一桌的签叠在照片上。照片只留在这台设备上。'],
    system: ['Read me by', '用哪套看'], sysBazi: ['Five elements', '八字五行'], sysWest: ['Western sky', '西方星盘'],
    where: ['Where', '在哪'], whAny: ['Anywhere', '随便哪'], whVenue: ['Paper Comet (demo venue)', 'Paper Comet（示例店）'],
    time: ['Time of day', '时段'], tNow: ['Now', '现在'], tMorning: ['Morning', '早上'], tLunch: ['Midday', '中午'], tAfternoon: ['Afternoon', '下午'], tDinner: ['Evening', '晚上'], tLate: ['Late', '深夜'],
    ground: ['Card ground', '卡面底色'], gAuto: ['By the hour', '跟着钟点'], gDay: ['Paper', '纸白'], gNight: ['Ink', '墨黑'],
    format: ['Save as', '保存尺寸'], fStory: ['9:16 story', '9:16 竖图'], fPost: ['3:4 post', '3:4 小红书'],
    howTitle: ['How a card is made', '这张卡是怎么来的'],
    how1: ['Your lucky color comes from your day master and today’s heavenly stem. It decides where to go and the color of your drink.', '幸运色由你的日主和今天的天干算出，它决定今天去哪，也决定这杯喝的颜色。'],
    how2: ['The flavor to eat comes from today’s earthly branch and how it meets your element.', '吃什么味道，由今天的地支和你的五行关系决定。'],
    how3: ['The style of all three comes from today’s ten god, your current decade and your mood.', '三样的风格由今天的十神、你当前的大运和心情决定。'],
    how4: ['Rules choose and nothing is random: the same person on the same day gets the same card.', '规则说了算，没有随机：同一个人同一天是同一张卡。'],
    how5: ['Alcohol appears only in the evening, for adults 21 and over, and never on a low day. Paper Comet and the partner pick are fictional examples.', '酒只在晚上出现，只给满 21 岁的人，心情低落的日子不出。Paper Comet 和合作推荐都是虚构的示例。']
  };
  var MSG = {
    saved: ['Saved.', '已保存。'], hold: ['Press and hold the picture below to save it.', '长按下面的图片保存。'], declined: ['Save cancelled.', '已取消保存。'],
    gifWork: ['Drawing the GIF, frame {i} of {n}.', '正在画 GIF，第 {i} / {n} 帧。'],
    gifFail: ['The GIF encoder did not load. Save the image or the video instead.', 'GIF 编码器没加载出来，先存图片或视频。'],
    gifNote: ['A GIF plays in chats. Most feeds show only its first frame, so post the video there.', 'GIF 在聊天里会动。大多数信息流只显示第一帧，发动态用视频。'],
    rec: ['Recording six seconds.', '正在录六秒。'], noVideo: ['This browser cannot record video. Save the GIF instead.', '这个浏览器录不了视频，改存 GIF。'],
    copied: ['Caption copied.', '文案已复制。'], copyFail: ['Copy did not work here. The caption is shown below: select and copy it.', '这里复制不了，文案显示在下面，手动选中复制。'],
    noCamera: ['The camera is not available here. Take or choose a photo instead.', '这里用不了相机，改成拍一张或选一张照片。'],
    badDate: ['That birthday does not look right. Check the year.', '这个生日不太对，检查一下年份。'],
    need2: ['A table needs at least two people.', '一桌至少两个人。']
  };
  function L(pair) { return pair[S.lang === 'zh' ? 1 : 0]; }

  /* ---------- state ---------- */
  var S = {
    lang: 'en', tab: 'solo', birth: '1998-08-15', gender: 'f', mood: 'great', R: {}, system: 'bazi', where: 'anywhere', part: '', ground: 'auto', format: 'story',
    members: [{ name: 'Mia', birth: '1996-04-02' }, { name: 'Jay', birth: '1994-11-20' }, { name: 'Ana', birth: '1998-07-09' }, { name: 'Leo', birth: '1997-01-15' }],
    tmood: 'celebrating', TR: {}, touched: false, face: 'front'
  };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object') for (var k0 in S) if (k0 in saved && k0 !== 'face') S[k0] = saved[k0];
  } catch (e) { /* storage may be unavailable: carry on with defaults */ }
  function persist() { try { var c = {}; for (var k in S) if (k !== 'face') c[k] = S[k]; localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { /* ignore */ } }
  function now() { return window.__TS_NOW ? new Date(window.__TS_NOW) : new Date(); }
  function ymd(str) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str || '');
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3], dt = new Date(y, mo - 1, d);
    if (y < 1900 || y > 2100 || dt.getMonth() !== mo - 1 || dt.getDate() !== d || dt.getTime() > Date.now() + 864e5) return null;
    return { y: y, m: mo, d: d };
  }

  /* ---------- canvas ---------- */
  var canvas = $('card'), ctx = canvas.getContext('2d'), model = null, t0 = performance.now(), raf = 0, cardBtn = $('cardBtn');
  var recording = false;
  function size() {
    if (recording) return;
    var w = canvas.clientWidth || 360, dpr = Math.min(window.devicePixelRatio || 1, 3);
    var px = Math.max(360, Math.min(1080, Math.round(w * dpr)));
    if (canvas.width !== px) { canvas.width = px; canvas.height = Math.round(px * 16 / 9); }
  }
  function paint(ts) {
    if (model) Dr.render(ctx, model, { face: S.face, t: reduced ? 0.12 : ((ts - t0) % LOOP) / LOOP, k: canvas.width / Dr.W });
    if (!reduced) raf = requestAnimationFrame(paint);
  }
  function repaint() { if (reduced) paint(performance.now()); }
  function refonts() { if (model) { model.cache = {}; repaint(); } }

  /* ---------- the card ---------- */
  function draw() {
    var card = null, n = now();
    if (S.tab === 'table') {
      var ms = S.members.map(function (mb) { var b = ymd(mb.birth); return b ? { name: mb.name, y: b.y, m: b.m, d: b.d } : null; }).filter(Boolean);
      if (ms.length < 2) { status(L(MSG.need2)); return; }
      card = E.drawTable({ members: ms, mood: S.tmood, system: S.system, where: S.where, part: S.part, restrictions: S.TR }, n);
    } else {
      var b = ymd(S.birth);
      if (!b) { status(L(MSG.badDate)); return; }
      card = E.drawCard({ y: b.y, m: b.m, d: b.d, gender: S.gender, mood: S.mood, system: S.system, where: S.where, part: S.part, restrictions: S.R }, n);
    }
    model = Dr.model(card, S.lang, { ground: S.ground });
    document.documentElement.style.setProperty('--accent', model.accent);
    reading(); repaint();
    if (document.fonts && document.fonts.load) {
      var m0 = model;
      Promise.all(Dr.fontJobs(model).map(function (j) { return document.fonts.load(j[0], j[1]).catch(function () {}); })).then(function () { if (model === m0) refonts(); });
    }
    persist();
  }
  function reading() {
    var w = model.w, zh = S.lang === 'zh';
    $('readingTitle').textContent = w.luckyLabel + (zh ? '：' : ': ') + w.lucky.name;
    var dl = $('readingList'); dl.textContent = '';
    function add(dt, dd, note) {
      var a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = dt; b.textContent = dd;
      if (note) { var em = document.createElement('em'); em.textContent = ' ' + note; b.appendChild(em); }
      dl.appendChild(a); dl.appendChild(b);
    }
    w.rows.forEach(function (r) { add(r.label, r.title, r.note); });
    add(zh ? '你' : 'You', w.identity + (w.chapter ? (zh ? '；' : '; ') + w.chapter : ''));
    add(zh ? '今天' : 'Today', w.today);
    if (w.roles) add(zh ? '分工' : 'Roles', w.roles.map(function (r) { return r.name + (zh ? '' : ' ') + r.text; }).join(zh ? '；' : '; '));
    $('readingWhy').textContent = [w.lucky.why, w.because, w.noAlcohol, w.partner].filter(Boolean).join(' ');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', (zh ? '今日签卡片。' : "Today's Sign card. ") + $('readingTitle').textContent + '. ' + w.rows.map(function (r) { return r.label + ' ' + r.title; }).join('. '));
  }
  function caption() {
    var w = model.w, zh = S.lang === 'zh';
    return zh ? '今日签｜' + w.luckyLabel + '：' + w.lucky.name + '。' + w.rows.map(function (r) { return r.label + '：' + r.title; }).join('；') + '。#今日签'
      : w.luckyLabel + ': ' + w.lucky.name + '. ' + w.rows.map(function (r) { return r.label + ': ' + r.title; }).join(' / ') + ' #TodaysSign';
  }
  function status(text) { $('status').textContent = text || ''; }

  /* ---------- controls ---------- */
  function applyLang() {
    document.documentElement.lang = S.lang === 'zh' ? 'zh-Hans' : 'en';
    var nodes = document.querySelectorAll('[data-i]');
    for (var i = 0; i < nodes.length; i++) { var k = nodes[i].getAttribute('data-i'); if (UI[k]) nodes[i].textContent = L(UI[k]); }
    chips('mood', E.MOODS, function () { return S.mood; }, function (v) { S.mood = v; });
    chips('tmood', E.TABLE_MOODS, function () { return S.tmood; }, function (v) { S.tmood = v; });
    multi('restr', S.R); multi('trestr', S.TR);
    members();
  }
  function chips(id, table, get, set) {
    var el = $(id); el.textContent = '';
    Object.keys(table).forEach(function (key) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = S.lang === 'zh' ? table[key].zh : table[key].en;
      b.setAttribute('aria-pressed', String(get() === key));
      b.addEventListener('click', function () { set(key); chips(id, table, get, set); draw(); });
      el.appendChild(b);
    });
  }
  function multi(id, store) {
    var el = $(id); el.textContent = '';
    E.RESTRICTIONS.forEach(function (r) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = S.lang === 'zh' ? r.zh : r.en;
      b.setAttribute('aria-pressed', String(!!store[r.key]));
      b.addEventListener('click', function () { if (store[r.key]) delete store[r.key]; else store[r.key] = true; b.setAttribute('aria-pressed', String(!!store[r.key])); draw(); });
      el.appendChild(b);
    });
  }
  function seg(id, key, after) {
    var el = $(id), bs = el.querySelectorAll('button');
    function sync() { for (var i = 0; i < bs.length; i++) bs[i].setAttribute('aria-pressed', String(bs[i].getAttribute('data-v') === S[key])); }
    for (var i = 0; i < bs.length; i++) (function (b) { b.addEventListener('click', function () { S[key] = b.getAttribute('data-v'); sync(); if (after) after(); draw(); }); })(bs[i]);
    sync();
  }
  function members() {
    var el = $('members'); el.textContent = '';
    S.members.forEach(function (mb, i) {
      var row = document.createElement('div'); row.className = 'member';
      var nm = document.createElement('input'); nm.type = 'text'; nm.id = 'm-name-' + i; nm.value = mb.name; nm.maxLength = 12; nm.setAttribute('aria-label', (S.lang === 'zh' ? '名字 ' : 'Name ') + (i + 1)); nm.autocomplete = 'off';
      var bd = document.createElement('input'); bd.type = 'date'; bd.id = 'm-birth-' + i; bd.value = mb.birth; bd.min = '1930-01-01'; bd.max = '2026-12-31'; bd.setAttribute('aria-label', (S.lang === 'zh' ? '生日 ' : 'Birthday ') + (i + 1));
      var x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', (S.lang === 'zh' ? '移除 ' : 'Remove ') + (mb.name || i + 1)); x.disabled = S.members.length <= 2;
      nm.addEventListener('input', function () { mb.name = nm.value; draw(); });
      bd.addEventListener('change', function () { mb.birth = bd.value; draw(); });
      x.addEventListener('click', function () { S.members.splice(i, 1); members(); draw(); });
      row.appendChild(nm); row.appendChild(bd); row.appendChild(x); el.appendChild(row);
    });
    $('addMember').disabled = S.members.length >= 8;
  }
  function tabs() {
    var solo = S.tab !== 'table';
    $('tabSolo').setAttribute('aria-selected', String(solo)); $('tabTable').setAttribute('aria-selected', String(!solo));
    $('soloPane').hidden = !solo; $('tablePane').hidden = solo;
  }
  function chrome() {
    $('genderField').hidden = S.system !== 'bazi';
    $('exampleNote').hidden = !!S.touched;
  }

  /* ---------- saving ---------- */
  var lastUrl = null;
  function show(blob, kind, note) {
    var box = $('result'); box.textContent = '';
    if (lastUrl) { try { URL.revokeObjectURL(lastUrl); } catch (e) { /* ignore */ } }
    lastUrl = URL.createObjectURL(blob);
    var el;
    if (kind === 'video') { el = document.createElement('video'); el.controls = true; el.loop = true; el.muted = true; el.playsInline = true; el.src = lastUrl; }
    else { el = document.createElement('img'); el.alt = canvas.getAttribute('aria-label') || ''; el.src = lastUrl; }
    box.appendChild(el);
    if (note) { var p = document.createElement('p'); p.textContent = note; box.appendChild(p); }
    box.classList.add('on');
  }
  function deliver(blob, filename, kind, note) {
    show(blob, kind, note);
    if (window.claude && typeof window.claude.use === 'function') {
      window.claude.use('downloads').then(function (dl) {
        if (!dl) { status(L(MSG.hold)); return; }
        return dl.save({ filename: filename, data: blob }).then(function () { status(L(MSG.saved)); }, function (err) { status(err && err.code === 'declined' ? L(MSG.declined) : L(MSG.hold)); });
      }, function () { status(L(MSG.hold)); });
      return;
    }
    try { var a = document.createElement('a'); a.href = lastUrl; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); status(L(MSG.saved)); }
    catch (e) { status(L(MSG.hold)); }
  }
  function stamp() { return 'todays-sign-' + model.card.ctx.key + (model.card.kind === 'table' ? '-table' : ''); }
  function still(k) {
    var post = S.format === 'post', c = document.createElement('canvas'); c.width = Math.round(Dr.W * k); c.height = Math.round((post ? 1440 : Dr.H) * k);
    return { canvas: c, ctx: c.getContext('2d', { willReadFrequently: true }), post: post };
  }
  function savePng() {
    var s = still(1); Dr.render(s.ctx, model, { face: S.face, t: 0.12, k: 1, format: S.format });
    s.canvas.toBlob(function (blob) { if (blob) deliver(blob, stamp() + '.png', 'image'); }, 'image/png');
  }
  var gifenc = null;
  function saveGif() {
    var btn = $('saveGif'); btn.disabled = true;
    (gifenc ? Promise.resolve(gifenc) : import('https://unpkg.com/gifenc@1.0.3/dist/gifenc.esm.js')).then(function (mod) {
      gifenc = mod;
      var s = still(0.5), w = s.canvas.width, h = s.canvas.height, N = 24, gif = mod.GIFEncoder(), palette = null, i = 0;
      return new Promise(function (resolve) {
        (function step() {
          Dr.render(s.ctx, model, { face: 'front', t: i / N, k: 0.5, format: S.format });
          var data = s.ctx.getImageData(0, 0, w, h).data;
          if (!palette) palette = mod.quantize(data, 256);
          gif.writeFrame(mod.applyPalette(data, palette), w, h, i === 0 ? { palette: palette, delay: LOOP / N, repeat: 0 } : { delay: LOOP / N });
          i++; status(L(MSG.gifWork).replace('{i}', i).replace('{n}', N));
          if (i < N) setTimeout(step, 0); else { gif.finish(); resolve(new Blob([gif.bytes()], { type: 'image/gif' })); }
        })();
      });
    }).then(function (blob) { deliver(blob, stamp() + '.gif', 'image', L(MSG.gifNote)); }, function () { status(L(MSG.gifFail)); }).then(function () { btn.disabled = false; });
  }
  function saveVideo() {
    if (!window.MediaRecorder || !canvas.captureStream) { status(L(MSG.noVideo)); return; }
    var types = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'], type = '';
    for (var i = 0; i < types.length && !type; i++) if (MediaRecorder.isTypeSupported(types[i])) type = types[i];
    if (!type) { status(L(MSG.noVideo)); return; }
    var btn = $('saveVideo'); btn.disabled = true; S.face = 'front';
    recording = true; canvas.width = 720; canvas.height = 1280; t0 = performance.now();
    function done() { recording = false; btn.disabled = false; size(); repaint(); }
    var chunks = [], rec;
    try { rec = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 6e6 }); } catch (e) { done(); status(L(MSG.noVideo)); return; }
    rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
    rec.onstop = function () { done(); if (chunks.length) deliver(new Blob(chunks, { type: type.split(';')[0] }), stamp() + (type.indexOf('mp4') > 0 ? '.mp4' : '.webm'), 'video'); else status(L(MSG.noVideo)); };
    rec.start(); status(L(MSG.rec)); if (reduced) { var endAt = performance.now() + LOOP * 2; (function tick(ts) { Dr.render(ctx, model, { face: 'front', t: ((ts - t0) % LOOP) / LOOP, k: canvas.width / Dr.W }); if (ts < endAt && recording) requestAnimationFrame(tick); })(performance.now()); }
    setTimeout(function () { try { rec.stop(); } catch (e) { done(); } }, LOOP * 2);
  }
  function copyCaption() {
    var text = caption();
    function fallback() { var box = $('result'); box.textContent = ''; var p = document.createElement('p'); p.textContent = text; p.style.textAlign = 'left'; p.style.userSelect = 'all'; box.appendChild(p); box.classList.add('on'); status(L(MSG.copyFail)); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { status(L(MSG.copied)); }, fallback); else fallback();
  }

  /* ---------- table photo ---------- */
  var stream = null, liveRaf = 0;
  function composite(src, sw, sh) {
    var c = document.createElement('canvas'); c.width = Dr.W; c.height = Dr.H;
    Dr.photo(c.getContext('2d'), model, src, sw, sh);
    c.toBlob(function (blob) { if (blob) deliver(blob, stamp() + '-photo.jpg', 'image'); }, 'image/jpeg', 0.92);
  }
  function fromFile(file) {
    if (!file) return;
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () { composite(img, img.naturalWidth, img.naturalHeight); URL.revokeObjectURL(url); };
    img.onerror = function () { URL.revokeObjectURL(url); };
    img.src = url;
  }
  function closeLive() {
    if (stream) { stream.getTracks().forEach(function (tr) { tr.stop(); }); stream = null; }
    cancelAnimationFrame(liveRaf); $('live').classList.remove('on'); $('shutterRow').hidden = true;
  }
  function openLive() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { status(L(MSG.noCamera)); $('liveBtn').hidden = true; return; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }).then(function (st) {
      stream = st; var v = $('video'); v.srcObject = st; v.play().catch(function () {});
      $('live').classList.add('on'); $('shutterRow').hidden = false;
      var oc = $('liveOverlay'), octx = oc.getContext('2d');
      (function loop(ts) {
        octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, oc.width, oc.height); octx.setTransform(0.5, 0, 0, 0.5, 0, 0);
        if (model) Dr.sticker(octx, model, reduced ? 0 : (ts % 12000) / 12000);
        liveRaf = requestAnimationFrame(loop);
      })(performance.now());
    }, function () { status(L(MSG.noCamera)); $('liveBtn').hidden = true; });
  }

  /* ---------- wiring ---------- */
  var turning = false;
  cardBtn.addEventListener('click', function () {
    if (turning) return;
    if (reduced) { S.face = S.face === 'front' ? 'back' : 'front'; repaint(); return; }
    turning = true; cardBtn.style.transform = 'rotateY(90deg)';
    setTimeout(function () { S.face = S.face === 'front' ? 'back' : 'front'; cardBtn.style.transform = ''; setTimeout(function () { turning = false; }, 230); }, 220);
  });
  cardBtn.addEventListener('pointermove', function (ev) {
    if (turning || reduced || ev.pointerType !== 'mouse') return;
    var r = cardBtn.getBoundingClientRect(), dx = (ev.clientX - r.left) / r.width - 0.5, dy = (ev.clientY - r.top) / r.height - 0.5;
    cardBtn.style.transform = 'rotateY(' + (dx * 9).toFixed(2) + 'deg) rotateX(' + (-dy * 7).toFixed(2) + 'deg)';
  });
  cardBtn.addEventListener('pointerleave', function () { if (!turning) cardBtn.style.transform = ''; });

  $('birth').value = S.birth;
  $('birth').addEventListener('change', function () { S.birth = this.value; S.touched = true; status(''); chrome(); draw(); });
  seg('lang', 'lang', applyLang); seg('gender', 'gender'); seg('system', 'system', chrome); seg('where', 'where'); seg('part', 'part'); seg('ground', 'ground'); seg('format', 'format');
  $('tabSolo').addEventListener('click', function () { S.tab = 'solo'; tabs(); status(''); draw(); });
  $('tabTable').addEventListener('click', function () { S.tab = 'table'; tabs(); status(''); draw(); });
  $('addMember').addEventListener('click', function () { if (S.members.length < 8) { S.members.push({ name: '', birth: '1997-06-21' }); members(); draw(); var f = $('m-name-' + (S.members.length - 1)); if (f) f.focus(); } });
  $('savePng').addEventListener('click', savePng); $('saveGif').addEventListener('click', saveGif); $('saveVideo').addEventListener('click', saveVideo); $('copyCaption').addEventListener('click', copyCaption);
  $('photoFile').addEventListener('change', function () { fromFile(this.files && this.files[0]); this.value = ''; });
  $('liveBtn').addEventListener('click', openLive); $('closeLive').addEventListener('click', closeLive);
  $('shutter').addEventListener('click', function () { var v = $('video'); if (v.videoWidth) composite(v, v.videoWidth, v.videoHeight); });
  window.addEventListener('resize', function () { size(); repaint(); });
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', refonts);

  tabs(); chrome(); applyLang(); size(); draw();
  if (!reduced) raf = requestAnimationFrame(paint);
  window.__TS = { state: S, redraw: draw, model: function () { return model; } };
})();
