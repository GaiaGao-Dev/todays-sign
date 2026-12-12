/* Today's Sign: state, the row of four cards, the mood asked in six small windows, the pulled-up hour, the cloth under the leaf, gestures, sheets and saving. */
(function () {
  'use strict';
  var E = window.TSEngine, Sc = window.TSScene, G = window.TSGlass, P = window.TSPaint, BZ = window.TSBazi;
  function $(id) { return document.getElementById(id); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  var KEY = 'todays-sign-v5', OLD = ['todays-sign-v4', 'todays-sign-v3', 'todays-sign-v2'], boot = performance.now();
  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- what is kept on the device ---------- */
  var S = { lang: 'both', birth: '', btime: '', btz: 'here', gender: '', R: {}, opened: null, hintSwipe: false, hintPic: false, hintHold: false, hintBead: false, pair: null }; // pair: { name, birth } of one other person, kept on this device only
  try {
    var sv = JSON.parse(localStorage.getItem(KEY) || 'null'), old = null;
    if (!sv) for (var oi = 0; oi < OLD.length && !old; oi++) old = JSON.parse(localStorage.getItem(OLD[oi]) || 'null');
    if (sv && typeof sv === 'object') Object.keys(S).forEach(function (k) { if (k in sv) S[k] = sv[k]; });
    else if (old && typeof old === 'object') ['lang', 'birth', 'gender', 'R', 'opened'].forEach(function (k) { if (k in old) S[k] = old[k]; });
  } catch (e) { /* private mode: keep going without storage */ }
  if (['both', 'zh', 'en'].indexOf(S.lang) < 0) S.lang = 'both';
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* nothing to do */ } }
  function now() { return new Date(window.__TS_NOW ? window.__TS_NOW + (performance.now() - boot) : Date.now()); }

  /* ---------- words ---------- */
  // The page can speak Chinese, English or both at once. Menus use one language: the chosen one, or the browser's when both are on.
  // TEMPORARY, for the sample only: the one on duty is one of those who have a paper theatre (puppet.js), turn and turn about by the day, so that the owner
  // sees them; `?guard=sun` in the address, or window.__TS_GUARD, names one. Set TRY_GUARDS to [] to have the day decide again.
  var TRY_GUARDS = ['moon', 'sun', 'venus']; /* three now, a day each: the card day of 11 December 2026 is the Moon's, the 12th the Sun's, the 13th Venus's */
  function tryGuard(c) { var q = window.__TS_GUARD || null; try { q = q || new URLSearchParams(location.search).get('guard'); } catch (err) {} if (q && TRY_GUARDS.indexOf(q) >= 0) return q; return TRY_GUARDS.length ? TRY_GUARDS[E.mod(Math.floor(c.jd + 0.5), TRY_GUARDS.length)] : null; }
  function Z() { return S.lang !== 'en'; }
  function N() { return S.lang !== 'zh'; }
  function ui() { return S.lang === 'en' ? 0 : S.lang === 'zh' ? 1 : (/^zh/i.test(navigator.language || '') ? 1 : 0); }
  function both(zh, en, sep) { return Z() && N() ? zh + (sep || ' · ') + en : Z() ? zh : en; }
  var T = {
    meTitle: ['First, your birthday', '先告诉我你的生日'],
    meNote: ['It is used only to draw your chart and your four pillars, and it stays on this device.', '只用来排你的星盘和八字，存在这台设备上。'],
    btime: ['Time of birth (optional: for the Moon and the hour pillar)', '出生时间（可以不填，用来定月亮和时柱）'], btz: ['Time zone you were born in', '出生地的时区'], tzHere: ['Same as where I am now', '和我现在所在的地方一样'],
    birth: ['Birthday', '生日'], gender: ['Sex (sets the ten-year luck cycle, optional)', '性别（用来排大运，可以不选）'],
    diet: ['Anything you do not eat or drink', '忌口'], meDone: ['Done', '好了'],
    pairHead: ['Someone else (optional)', '另一个人（可以不填）'], pairNote: ['Add one person. Then turn the bead to the seventh house: both your guardians come out.', '加一个人。然后把珠子转到第七宫：你俩的守护者一起出来。'], pairName: ['Their name', 'TA 的名字'], pairBirth: ['Their birthday', 'TA 的生日'], pairTag: ['You × {N} · today', '你 × {N} · 今天'],
    setTitle: ['Settings', '设置'], language: ['Language', '语言'], me: ['Birthday and dietary needs', '生日和忌口'], editMe: ['Edit', '修改'],
    more: ['Reset', '重置'], reseal: ['Ask my mood again', '重新问一次心情'], wipe: ['Start over', '清空重来'], wipeSure: ['Tap again: this forgets the birthday too', '再点一次：连生日一起清掉'],
    resetNote: ['“Ask my mood again” turns the three cards face down, to draw once more today. “Start over” also forgets the birthday kept on this device, for the next person.', '「重新问一次心情」把三张牌扣回去，今天再抽一次。「清空重来」连这台设备上记的生日一起忘掉，换个人用。'],
    how: ['How it works. First card: your chart. Inside the wheel are the ten planets where they stood when you were born; the Sun and the Moon on the rim are where they are today. Today’s Moon sets the mood of the day, and the house it falls in for you decides where to go. The four charms under the wheel are fire, earth, air and water: the large bright one is today’s Moon, the ringed one is your Sun. Press and hold the chart and the gold leaf comes away: under it your four pillars are stitched, with your ten-year pillars and the pillars of this year, this month and today. The other three cards lie face down until you say how you feel. Your mood changes what the cards are made of; the element of the day sets the lucky color and the flavor; your age, the hour and anything you do not eat set the limits. Two things hang under each: the element of the day, and the sky of the day, which is the two planets standing closest to an exact angle, with that angle between them. Tap either to read it. A card is fixed once it is turned, and tomorrow’s is not shown until tomorrow. Times are clock time, not true solar time; planets are good to about a quarter of a degree; there is no rising sign, because that needs the place of birth. A tradition, not a science.',
      '怎么算的。第一张牌是你的星盘：轮盘里面是你出生那一刻的十颗行星，圈边上的太阳和月亮是它们今天真实的位置。今天的月亮给今天的心情，它落在你的第几宫决定去哪。星盘下面挂的四枚是火、土、风、水：大而亮的是今天月亮所在的那一象，带外圈的是你太阳的那一象。长按星盘，金箔会剥落，底下一针一线绣着你的八字、大运，还有今年、这个月和今天的干支。另外三张牌扣着，要你说了心情才翻开：心情决定整副牌用什么材质、什么图案；当天的五行决定幸运色和口味；年龄、时辰和忌口只管能不能。每张牌下面挂两样：当天的五行，和当天的星象，就是离正相位最近的两颗行星，中间是它们的相位，点一下有说明。一张牌翻开就不再变，明天的要到明天才给。时辰按钟表时间，没有换真太阳时；行星位置精确到四分之一度左右；没有上升星座，因为那需要出生地。这是传统说法，不是科学。'],
    close: ['Close', '关闭'], saveTitle: ['Save the card you are looking at', '保存现在这张牌'], savePng: ['Save image', '保存图片'], saveGif: ['Save GIF', '保存动图'],
    working: ['Working…', '正在生成…'], saved: ['Saved.', '已保存。'], savedAlt: ['Saved. If nothing downloaded, press and hold the image below.', '已保存。没看到的话，长按下面的图片。'],
    hold: ['Press and hold the image below to save it.', '长按下面的图片保存。'], declined: ['Not saved.', '没有保存。'],
    gifFail: ['The GIF could not be made. Save the image instead.', '动图没生成出来，先存图片吧。'], gifStep: ['Frame {i} of {n}', '第 {i} / {n} 帧'],
    badBirth: ['Enter a full date of birth.', '请填一个完整的生日。'], resealed: ['The three cards are face down again.', '三张牌重新扣上了。'], wiped: ['Cleared. This is today’s sky: add a birthday to begin.', '清空了。现在是今天的天象，填上生日再开始。'],
    share: ['Share…', '分享…'],
    aSave: ['Save this card', '保存这张牌'], aSet: ['Settings', '设置'], aNext: ['Next card', '下一张牌'], aSky: ['Look at another hour', '看别的时辰'],
    gF: ['Female', '女'], gM: ['Male', '男'], gN: ['Skip', '不说']
  };
  function tr(k) { return T[k][ui()]; }
  var ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];
  var HOUSE = [null, ['Self', '命'], ['Worth', '财帛'], ['Talk', '交流'], ['Home', '家'], ['Play', '玩乐'], ['Routine', '日常'], ['Partners', '伴侣'], ['Depth', '深水'], ['Far places', '远行'], ['Reputation', '事业'], ['Friends', '朋友'], ['Retreat', '隐退']];
  // The Moon's sign as the mood of the day (the usual reading of the Moon by sign, in a few words).
  var MOON_MOOD = [['Quick-tempered, wants to start now', '心急，想马上动手'], ['Steady, wants comfort', '稳，想吃好的用好的'], ['Chatty, attention jumps', '话多，注意力乱跳'],
    ['Tender, wants looking after', '敏感，想被照顾'], ['Wants to be seen', '想被看见'], ['Picky, wants things in order', '挑剔，想把事情理顺'], ['Wants company and a fair deal', '想有人陪，想要体面'],
    ['Runs deep, no small talk', '情绪深，不想敷衍'], ['Restless, wants out', '坐不住，想往外跑'], ['Contained, wants to finish things', '克制，想把事做完'],
    ['Wants space, or something odd', '想自己待着，或做点怪的'], ['Soft, drifts easily', '软，容易走神']];
  var REL = [['Today’s element is the same as yours.', '今天这一行和你同气。'], ['Your element feeds today’s.', '你生今天这一行。'], ['Your element keeps today’s in check.', '你克今天这一行。'],
    ['Today’s element keeps yours in check.', '今天这一行克你。'], ['Today’s element feeds yours.', '今天这一行生你。']];
  var WD = [['SUN', '周日'], ['MON', '周一'], ['TUE', '周二'], ['WED', '周三'], ['THU', '周四'], ['FRI', '周五'], ['SAT', '周六']];
  var SLOTS = ['go', 'eat', 'drink'], MOOD_ORDER = ['low', 'tired', 'calm', 'great', 'celebrating', 'restless'];
  var TAG_RAMP = { red: 'fire', yellow: 'gold', green: 'wood', white: 'slate', dark: 'lilac' }, TAG_FX = { red: 1, yellow: 2, green: 0, white: 3, dark: 4 };
  function cap1(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function two(n) { return (n < 10 ? '0' : '') + n; }

  /* ---------- today ---------- */
  /* Her own pictures of the dishes, drinks and outings (pics.js). Only what has a picture, hers or one drawn in code, is offered (HAVE goes to the
     engine with every card). A card's three are fetched in the pause before it is turned; V.own names the pictures a face may be cut with, so that
     one which comes late never changes a card in the middle of a movement: it is let in at a quiet moment (lateOwn). */
  var PX = window.TSPics || null, PIC_WAIT = 1200, HAVE = (function () { var o = {}; (window.TSFood ? window.TSFood.ids() : []).forEach(function (id) { o[id] = 1; }); (PX ? PX.ids() : []).forEach(function (id) { o[id] = 1; }); return o; })();
  function pickIds(card) { return card ? SLOTS.map(function (k) { return card.picks[k] ? card.picks[k].id : ''; }).filter(Boolean) : []; }
  function cardInput(op) { return { y: D.b[0], m: D.b[1], d: D.b[2], gender: S.gender, mood: op.mood, energy: op.energy === undefined ? null : op.energy, natal: E.planets(birthJd()), system: 'mix', where: 'anywhere', part: op.part, restrictions: S.R, have: HAVE }; }
  function ownNow(card) { if (PX) pickIds(card).forEach(function (id) { if (PX.ready(id)) V.own[id] = 1; }); }
  function lateOwn() { if (!PX || !D.card) return; var ids = pickIds(D.card); for (var i = 0; i < ids.length; i++) if (PX.ready(ids[i]) && !V.own[ids[i]]) { V.own[ids[i]] = 1; return; } } // one at a time: each means a face cut again
  var V = { pos: 0, to: 0, ign: [null, null, null, null], t0: null, bake: [], tilt: null, tiltAt: -9, selSign: null, selEl: null, selPlanet: null, selBz: null, bz: { on: false, t: -99, x: 0, y: 0, hold: 0 }, press: null, kick: null, kickAt: null, pulse: null, par: [0, 0], parAt: -9, lean: [0, 0], rebuilt: null, own: {}, picsWait: false, seed: Math.floor(Math.random() * 1e9), deals: 0, kinds: [0, 1, 2, 3], note: null, why: {}, travel: reduced ? 1 : 0, peek: 0, peekTo: 0, hour: null, homing: false, sheet: null, mood: null, flash: null, boot: 0,
    bead: { a: null, to: null, on: 0, sign: -1, t0: null, seen: 0, ring: null, say: null, demo: null, shown: false, pokes: 0, cross: [], fastUntil: 0, done: false, next: null, told: {}, day: '', sig: '', trail: [], trailA: null, react: null, pending: null, moodSay: null, taps: [0, 0, 0, 0] } };
  var D = {}, geo = Sc.geo(), L = null, fontsReady = false, clock = 0;
  function birthJd() { var tm = /^(\d{2}):(\d{2})$/.exec(S.btime || ''), hour = tm ? +tm[1] + (+tm[2]) / 60 : null, tz = S.btz === 'here' || S.btz === '' || isNaN(+S.btz) ? -new Date(D.b[0], D.b[1] - 1, D.b[2], 12).getTimezoneOffset() / 60 : +S.btz; return E.jdn(D.b[0], D.b[1], D.b[2]) - 0.5 + ((hour === null ? 12 : hour) - tz) / 24; } // the moment of birth: the clock time given, in the time zone given; without a time, noon
  function compute() {
    var n = now(), c = E.context(n), z = Z(), en = N();
    D.ctx = c; D.half = (c.part === 'dinner' || c.part === 'late') ? 'night' : 'day';
    var b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(S.birth || '');
    D.b = b ? [+b[1], +b[2], +b[3]] : null;
    D.person = D.b ? E.person(D.b[0], D.b[1], D.b[2]) : null;
    D.open = !!(D.person && S.opened && S.opened.key === c.key && S.opened.half === D.half && E.MOODS[S.opened.mood]);
    D.card = D.open ? E.drawCard(cardInput(S.opened), n) : null; if (D.card && PX) PX.load(pickIds(D.card)); // her pictures of the three are sent for as soon as the three are known
    D.house = D.person ? E.mod(c.moonSign - D.person.sunSign, 12) + 1 : 0;
    D.bead = D.person ? E.beadTalk(D.person, c, { mood: D.open ? S.opened.mood : null, natal: E.planets(birthJd()), guard: tryGuard(c) }) : null; if (D.bead && D.bead.guard && window.TSClips && window.TSClips.has(D.bead.guard.who) && !(window.TSPuppet && window.TSPuppet.has(D.bead.guard.who) && window.TS_PUPPET !== false)) window.TSClips.want(D.bead.guard.who);
    D.pair = null; (function () { var pm = S.pair && /^(\d{4})-(\d{2})-(\d{2})$/.exec(S.pair.birth || ''); if (!D.person || !pm || !E.pairOfDay) return; var other = E.person(+pm[1], +pm[2], +pm[3]), pr = E.pairOfDay(D.person, other, c, E.planets(birthJd())), nm = (S.pair.name || '').trim() || 'TA'; D.pair = { name: nm, pr: pr, words: E.pairWords(pr, [nm, nm]) }; if (window.TSGuardian && window.TSGuardian.has(pr.b.who)) window.TSGuardian.want(pr.b.who); })(); /* the card for two: the other person's guardian today, and how the two stand */
    if (window.TSGuardian) { if (D.bead) { D.bead.list.forEach(function (x) { if (x && x.who && window.TSGuardian.has(x.who)) window.TSGuardian.want(x.who); }); if (D.bead.guard && window.TSGuardian.has(D.bead.guard.who)) window.TSGuardian.want(D.bead.guard.who); } /* only the guardians who keep a house today, and the one on duty, are fetched */ MOOD_ORDER.forEach(function (k) { window.TSGuardian.want('win-' + k); }); ['flames', 'rays', 'clouds', 'poppies', 'water', 'feast', 'door-frame', 'door-leaves', 'props'].forEach(function (k) { window.TSGuardian.want('fx-' + k); }); } // what the firefly on the rim has to say in each house today
    if (D.bead) { // it rests in the sign of today's Moon, on the side of it the Moon itself is not
      D.beadHome = P.ringAngle(c.moonSign * 30 + (E.mod(c.moonLon, 30) < 15 ? 23 : 7)); var bday = c.key + '|' + D.person.key;
      if (V.bead.a === null || V.bead.day !== bday) { V.bead.a = V.bead.to = D.beadHome; V.bead.sign = c.moonSign; V.bead.day = bday; V.bead.seen = 0; V.bead.done = false; V.bead.told = {}; V.bead.ring = null; }
      var bsig = bday + '|' + S.lang + '|' + (D.open ? S.opened.mood : ''); if (V.bead.sig !== bsig) { V.bead.sig = bsig; V.bead.say = null; V.bead.next = null; } // a line already said is left alone unless the day, the language or the mood has changed under it
    }
    var ms = E.SIGNS[c.moonSign], hs = D.person ? E.HOUSES[D.house] : null;
    D.todayEl = E.ELS.indexOf(E.STEMS[c.pillar.stem].el); D.youEl = D.person ? E.ELS.indexOf(D.person.dmEl) : -1;
    D.todayW = c.moonSign % 4; D.youW = D.person ? D.person.sunSign % 4 : -1; D.look = D.open ? S.opened.mood : null;
    if (D.bead && D.bead.guard && window.TSPuppet && window.TSPuppet.has(D.bead.guard.who) && window.TS_PUPPET !== false) window.TSPuppet.prepare(D.bead.guard.who, D.youEl >= 0 ? E.ELS[D.youEl] : null, D.look); // her pieces are sent for, and coloured for this person and this mood, ahead of the moment she is wanted
    var nj = n.getTime() / 86400000 + 2440587.5; D.bz = null; D.timed = false;
    D.sky = E.aspectOfDay(c.jd); D.transit = E.planets(c.jd); /* the planets as they stand on the card day: shown on the rim while the bead is read */ D.skyWords = E.aspectWords(D.sky); // the sky of the card day: the same from its first hour to its last
    if (D.b) { // the moment of birth: the clock time given, in the time zone given; without a time, noon
      var tm = /^(\d{2}):(\d{2})$/.exec(S.btime || ''), hour = tm ? +tm[1] + (+tm[2]) / 60 : null, tz = S.btz === 'here' || S.btz === '' || isNaN(+S.btz) ? -new Date(D.b[0], D.b[1] - 1, D.b[2], 12).getTimezoneOffset() / 60 : +S.btz;
      var bj = E.jdn(D.b[0], D.b[1], D.b[2]) - 0.5 + ((hour === null ? 12 : hour) - tz) / 24, pl = E.pillarsAt(bj, D.b[0], D.b[1], D.b[2], hour), lk = E.luck(pl, S.gender, bj, D.b[0]), cur = -1, np = E.pillarsAt(nj, c.y, c.m, c.d, null);
      if (lk) lk.list.forEach(function (l, k) { if ((nj - bj) / 365.2425 >= l.age) cur = k; });
      D.timed = hour !== null; D.planets = E.planets(bj);
      D.bz = { ground: D.youEl >= 0 ? E.ELS[D.youEl] : 'none', pillars: pl, luck: lk ? { list: lk.list, cur: cur } : null, en: en,
        flow: [{ zh: '流年', en: String(np.year ? c.y : c.y), pillar: np.year }, { zh: '流月', en: 'THIS MONTH', pillar: np.month }, { zh: '今日', en: 'TODAY', pillar: c.pillar }] };
    } else D.planets = E.planets(nj); // until a birthday is given, the wheel shows the sky as it is now
    D.date = c.y + ' · ' + two(c.m) + ' · ' + two(c.d);
    var wd = new Date(c.y, c.m - 1, c.d).getDay(), pt = E.DAYPARTS[c.part];
    D.dateLine = [D.date, z ? WD[wd][1] + pt.zh : WD[wd][0] + ' ' + pt.en.toUpperCase()].join('  ·  ');
    D.capFront = {
      kick: [z ? (D.person ? '月亮在' + HOUSE[D.house][1] + '宫' : '月亮在' + ms.zh + '座') : '', en ? (D.person ? 'MOON · HOUSE OF ' + HOUSE[D.house][0].toUpperCase() : 'MOON IN ' + ms.en.toUpperCase()) : ''].filter(Boolean).join(' · '),
      hz: z ? MOON_MOOD[c.moonSign][1] : '', he: en ? MOON_MOOD[c.moonSign][0] : '',
      bz: z ? (hs ? hs.zh : '填上生日，看你自己的今天。') : '', be: en ? (hs ? hs.en : 'Add your birthday to see your own day.') : ''
    };
    D.rows = {}; D.picks = [null, null, null]; D.alc = false;
    if (D.card) {
      var wz = E.words(D.card, 'zh'), we = E.words(D.card, 'en');
      D.alc = !!(D.card.picks.drink && D.card.picks.drink.has.indexOf('alcohol') >= 0);
      wz.rows.forEach(function (r, i) {
        var e2 = we.rows[i], stay = r.item.kind === 'stay', tag = r.item.color && r.item.color[0] || 'yellow', at = SLOTS.indexOf(r.key);
        D.rows[r.key] = { key: r.key, item: r.item, lz: stay ? (/今天/.test(r.label) ? '今天歇着' : '今晚歇着') : r.label, le: stay ? 'STAY IN' : e2.label.toUpperCase(), tz: r.title, te: e2.title, nz: r.note || '', ne: e2.note || '', rz: wz.reasons[r.key] || '', re: we.reasons[r.key] || '' };
        if (at >= 0) D.picks[at] = { item: r.item, ramp: TAG_RAMP[tag] || 'gold', fx: TAG_FX[tag] === undefined ? 2 : TAG_FX[tag] };
      });
      D.lucky = { zh: wz.lucky.name, en: we.lucky.name };
    }
  }
  function here() { return clamp(Math.round(V.to), 0, 3); }
  function caption() {
    if (V.note) return V.note;
    var i = clamp(Math.round(V.pos), 0, 3), C = D.capFront;
    if (i === 0 && V.bz.on && D.bz) return bzCap();
    if (i === 0) return { kick: C.kick, hz: C.hz, he: C.he, bz: C.bz, be: C.be, hint: !D.person ? both('轻点这张牌', 'TAP THE CARD') : !S.hintSwipe ? both('向左滑，看下一张', 'SWIPE FOR THE NEXT') : !S.hintHold ? both('长按这张牌，看八字', 'PRESS AND HOLD FOR YOUR PILLARS') : '' };
    var r = D.open ? D.rows[SLOTS[i - 1]] : null, g = V.ign[i];
    if (r && g !== null && (g > 1e8 || clock - g < 0.4)) return { kick: both(r.lz, r.le), hz: '', he: '', bz: '', be: '', hint: '' }; // not until the card is face up
    if (!r) return { kick: both('今日宜', 'TODAY'), hz: Z() ? '先说说今天的心情' : '', he: N() ? 'First, how are you today?' : '', bz: Z() ? '说了，这张牌才会翻开。明天的要到明天才给。' : '', be: N() ? 'This card turns over once you say. Tomorrow’s waits for tomorrow.' : '', hint: both('轻点翻牌', 'TAP TO TURN') };
    var why = V.why[r.key] && (r.rz || r.re), foot = i === 3 && D.alc;
    return { kick: both(r.lz, r.le), hz: Z() ? r.tz : '', he: N() ? r.te : '', bz: Z() ? (why ? r.rz : r.nz) : '', be: N() ? (why ? r.re : r.ne) : '',
      hint: foot ? ['21+', Z() ? '理性饮酒' : '', N() ? 'ENJOY RESPONSIBLY' : ''].filter(Boolean).join(' · ') : !S.hintPic && (r.rz || r.re) ? both('点图看理由', 'TAP THE PICTURE') : '' };
  }
  // Tapping a sign, a lancet or the Moon puts its note where the day's words were, until the next tap.
  var NUM = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  function signCap(i) {
    var sg = E.SIGNS[i], h = D.person ? E.mod(i - D.person.sunSign, 12) + 1 : 0, bz = [E.EL_ZH[sg.el] + '象星座，' + sg.rulerZh + '主管。'], be = [cap1(sg.el) + ' sign, ruled by ' + sg.ruler + '.'];
    if (D.person && i === D.person.sunSign) { bz.push('这是你的太阳星座。'); be.push('This is your Sun sign.'); }
    if (i === D.ctx.moonSign) { bz.push('月亮今天在这里。'); be.push('The Moon is here today.'); }
    if (i === Math.floor(D.ctx.sunLon / 30)) { bz.push('太阳这个月在这里。'); be.push('The Sun is here this month.'); }
    return { kick: both(sg.zh + '座', sg.en.toUpperCase()), hz: Z() ? (h ? '你的第' + NUM[h] + '宫 · ' + HOUSE[h][1] : sg.zh + '座') : '', he: N() ? (h ? 'Your ' + ORD[h] + ' house · ' + HOUSE[h][0] : sg.en) : '', bz: Z() ? bz.join('') : '', be: N() ? be.join(' ') : '' };
  }
  var PLANET_SAYS = { sun: ['Who you are at heart.', '你是谁，想活成什么样。'], moon: ['What you need to feel safe.', '你的情绪，和你要什么才安心。'], mercury: ['How you think and talk.', '你怎么想事情，怎么说话。'], venus: ['What you love, and how.', '你喜欢什么，怎么去爱。'], mars: ['How you go after things.', '你怎么行动，怎么发火。'],
    jupiter: ['Where things come easily.', '哪里容易顺，容易做大。'], saturn: ['Where you are tested.', '哪里要下苦功，受考验。'], uranus: ['Where you break the pattern.', '哪里想打破常规。'], neptune: ['Where you dream.', '哪里爱做梦，也容易迷糊。'], pluto: ['Where you change for good.', '哪里会彻底变一个人。'] };
  var WEST_ZH = { fire: '火', earth: '土', air: '风', water: '水' }, WEST_SAYS = { fire: ['Drive, heat, wanting to act.', '行动，热情，想往前冲。'], earth: ['The body, work, what is solid.', '身体，做事，踏实的东西。'], air: ['Ideas, talk, other people.', '想法，说话，和人来往。'], water: ['Feeling, memory, closeness.', '感受，记忆，亲密。'] };
  function planetCap(i) {
    var pl = D.planets[i], sg = E.SIGNS[pl.sign], deg = Math.floor(pl.lon % 30), mine = !!D.person, zn = E.PLANET_ZH[pl.name], enn = E.PLANET_EN[pl.name], sy = PLANET_SAYS[pl.name], loose = mine && pl.name === 'moon' && !D.timed;
    return { kick: both(zn, enn.toUpperCase()), hz: Z() ? (mine ? '你的' : '此刻的') + zn + '在' + sg.zh + '座 ' + deg + '°' + (pl.retro ? '，逆行' : '') : '', he: N() ? (mine ? 'Your ' : 'The ') + enn + (mine ? ' is' : ' is now') + ' in ' + sg.en + ', ' + deg + '°' + (pl.retro ? ', retrograde' : '') : '',
      bz: Z() ? sy[1] + (loose ? '没填出生时间，月亮可能差出半个星座。' : '') : '', be: N() ? sy[0] + (loose ? ' Without a time of birth the Moon may be up to half a sign off.' : '') : '' };
  }
  function westCap(i) {
    var el = E.WEST_ELS[i], zn = WEST_ZH[el], sg = E.SIGNS.filter(function (x) { return x.el === el; }), bz = [], be = [], ms = E.SIGNS[D.ctx.moonSign];
    if (i === D.todayW) { bz.push('月亮今天在' + ms.zh + '座，今天是' + zn + '象的一天。'); be.push('The Moon is in ' + ms.en + ' today: ' + (el === 'air' || el === 'earth' ? 'an ' : 'a ') + el + ' day.'); }
    if (i === D.youW) { var ss = E.SIGNS[D.person.sunSign]; bz.push('你的太阳在' + ss.zh + '座，你是' + zn + '象。'); be.push('Your Sun is in ' + ss.en + ': you are ' + (el === 'air' || el === 'earth' ? 'an ' : 'a ') + el + ' sign.'); }
    bz.push(WEST_SAYS[el][1]); be.push(WEST_SAYS[el][0]);
    return { kick: both(zn + '象', cap1(el).toUpperCase() + ' SIGNS'), hz: Z() ? sg.map(function (x) { return x.zh; }).join(' · ') : '', he: N() ? sg.map(function (x) { return x.en; }).join(' · ') : '', bz: Z() ? bz.join('') : '', be: N() ? be.join(' ') : '' };
  }
  function pillarEn(p) { var st = E.STEMS[p.stem]; return (st.yang ? 'Yang ' : 'Yin ') + E.EL_EN[st.el] + ' ' + E.BRANCHES[p.branch].en; }
  function tenOf(p) { var k = E.tenGod(D.bz.pillars.day.stem, p.stem), t = E.TEN[k]; return [t.en, t.zh]; }
  function bzCap() {
    var b = D.bz, p = b.pillars, dm = E.STEMS[p.day.stem], cur = b.luck && b.luck.cur >= 0 ? b.luck.list[b.luck.cur] : null, fy = b.flow[0].pillar, fd = b.flow[2].pillar;
    return { kick: both('绣锦命帖', 'YOUR FOUR PILLARS'), hz: Z() ? '日主 ' + dm.zh + E.EL_ZH[dm.el] : '', he: N() ? 'Day master: ' + (dm.yang ? 'Yang ' : 'Yin ') + E.EL_EN[dm.el] : '',
      bz: Z() ? (cur ? '大运走到' + E.pillarZh(cur.pillar) + '（' + cur.year + ' 年起）。' : b.luck ? '还没起运。' : '') + '今年' + E.pillarZh(fy) + '，今天' + E.pillarZh(fd) + '。点任何一柱看说明。' : '',
      be: N() ? (cur ? 'Ten-year pillar: ' + pillarEn(cur.pillar) + ', from ' + cur.year + '. ' : '') + 'This year: ' + pillarEn(fy) + '. Tap a pillar for more.' : '', hint: both('长按，金箔回来', 'HOLD TO LAY THE LEAF BACK') };
  }
  var PIL = [['Year pillar', '年柱', 'Family and the early years.', '祖上和早年。'], ['Month pillar', '月柱', 'Parents, and the working years.', '父母，还有做事的那些年。'], ['Day pillar', '日柱', 'The stem is you; the branch is the one beside you.', '天干是你自己，地支是身边那个人。'], ['Hour pillar', '时柱', 'Children, and the later years.', '子女和晚年。']];
  function bzZoneCap(z) {
    var b = D.bz, p, t;
    if (z.kind === 'pillar') {
      var q = PIL[z.index]; p = b.pillars[['year', 'month', 'day', 'hour'][z.index]];
      if (!p) return { kick: both(q[1], q[0].toUpperCase()), hz: Z() ? '还没有时辰' : '', he: N() ? 'No hour yet' : '', bz: Z() ? '在设置里填上出生时间，这一柱才排得出来。' : '', be: N() ? 'Add your time of birth in Settings to see this pillar.' : '' };
      t = z.index === 2 ? ['Day master', '日主'] : tenOf(p);
      return { kick: both(q[1], q[0].toUpperCase()), hz: Z() ? E.pillarZh(p) + ' · ' + t[1] : '', he: N() ? pillarEn(p) + ' · ' + t[0] : '', bz: Z() ? q[3] : '', be: N() ? q[2] : '' };
    }
    if (z.kind === 'luck') { var l = b.luck.list[z.index], on = z.index === b.luck.cur; t = tenOf(l.pillar); var td = E.TEN[E.tenGod(b.pillars.day.stem, l.pillar.stem)];
      return { kick: both('大运', 'TEN-YEAR PILLAR'), hz: Z() ? E.pillarZh(l.pillar) + ' · ' + t[1] + ' · ' + l.year + '–' + (l.year + 9) : '', he: N() ? pillarEn(l.pillar) + ' · ' + t[0] + ' · ' + l.year + '–' + (l.year + 9) : '', bz: Z() ? (on ? '你现在正走这一步。' : '') + (td.dZh ? td.dZh + '。' : '') : '', be: N() ? (on ? 'You are in this one now: ' : '') + (td.dEn ? cap1(td.dEn) + '.' : '') : '' }; }
    var f = b.flow[z.index]; t = tenOf(f.pillar);
    return { kick: both(f.zh, z.index === 0 ? 'THIS YEAR' : f.en), hz: Z() ? E.pillarZh(f.pillar) + ' · ' + t[1] : '', he: N() ? pillarEn(f.pillar) + ' · ' + t[0] : '', bz: Z() ? '对你的日主来说，是' + t[1] + '。' : '', be: N() ? 'To your day master this is the ' + t[0] + ' star.' : '' };
  }
  function skyCap() { // the sky of the day, hung beside its element on the three picture cards
    var w = D.skyWords; if (!w) return null;
    return { kick: both('今日星象', 'TODAY’S SKY'), hz: Z() ? w.zh : '', he: N() ? w.en : '', bz: Z() ? w.lineZh : '', be: N() ? w.lineEn : '', hint: both(w.orbZh, w.orbEn.toUpperCase()) };
  }
  function elCap(i) {
    var el = E.ELS[i], at = E.BAZI_ATTR[el], lk = E.BAZI_LUCKY[el], fl = E.FLAVOR[at.flavor], bz = [], be = [];
    if (i === D.todayEl) { bz.push('今天（' + E.pillarZh(D.ctx.pillar) + '日）属' + E.EL_ZH[el] + '。'); be.push('Today is a ' + E.EL_EN[el] + ' day.'); }
    if (i === D.youEl) { bz.push('你的日主属' + E.EL_ZH[el] + '。'); be.push('Your day master is ' + E.EL_EN[el] + '.'); }
    if (D.youEl >= 0 && (i === D.todayEl || i === D.youEl)) { var r = REL[E.mod(D.todayEl - D.youEl, 5)]; bz.push(r[1]); be.push(r[0]); }
    if (!bz.length) { var g = E.ELS[E.mod(i + 1, 5)], k = E.ELS[E.mod(i + 2, 5)]; bz.push(E.EL_ZH[el] + '生' + E.EL_ZH[g] + '，' + E.EL_ZH[el] + '克' + E.EL_ZH[k] + '。'); be.push(E.EL_EN[el] + ' feeds ' + E.EL_EN[g] + ' and keeps ' + E.EL_EN[k] + ' in check.'); }
    return { kick: both(E.EL_ZH[el], E.EL_EN[el].toUpperCase()), hz: Z() ? lk.zh + ' · ' + fl.zh + '味' : '', he: N() ? lk.en + ' · ' + fl.en : '', bz: Z() ? bz.join('') : '', be: N() ? be.join(' ') : '' };
  }
  function moonCap() {
    var ph = Sc.moonPhase(now()), pn = E.PHASES[D.ctx.phase], sg = E.SIGNS[D.ctx.moonSign], pct = Math.round(ph.k * 100);
    return { kick: both('月亮', 'THE MOON'), hz: Z() ? pn.zh + ' · 亮面 ' + pct + '%' : '', he: N() ? cap1(pn.en) + ' · ' + pct + '% lit' : '',
      bz: Z() ? '今天在' + sg.zh + '座。圈边上那颗珍珠就是它，亮的那一面是它现在的样子。' : '', be: N() ? 'In ' + sg.en + ' today. The pearl on the rim of the ring is where it is, lit as it is now.' : '' };
  }

  /* ---------- drawing ---------- */
  var canvas = $('sky'), ctx = canvas.getContext('2d'), cw = 0, ch = 0, dpr = 1, last = 0;
  var drag = null, ticks = 0, warmedAt = 0, resized = true, nowTop = -1;
  function size() { dpr = Math.min(window.devicePixelRatio || 1, 2); cw = window.innerWidth; ch = window.innerHeight; canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); resized = true; }
  function easeOut(p) { return 1 - Math.pow(1 - p, 3); }
  function hourNow() { var n = now(); return n.getHours() + n.getMinutes() / 60 + n.getSeconds() / 3600; }
  function skyTime() { var n = now(); if (V.hour === null) return n; return new Date(new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime() + E.mod(V.hour, 24) * 3600000); }
  function moodState() {
    var m = V.mood; if (!m) return null;
    var st = { pos: m.pos, a: m.a, go: !!m.go, list: MOOD_ORDER.map(function (k) { return { key: k, zh: Z() ? E.MOODS[k].zh : '', en: N() ? E.MOODS[k].en : '' }; }),
      titleZ: Z() ? '今天心情怎么样' : '', titleE: N() ? 'How are you today?' : '', ok: both('就这个', 'THIS ONE'), hint: both('左右滑动', 'SWIPE') };
    if (m.step === 'energy') { // the second question: how much is left in her today
      var W = ENERGY_WORDS[energyLevel(m.e)];
      st.step = 'energy'; st.e = m.e; st.moodKey = m.moodKey; st.st0 = m.st0; st.touched = !!m.touched; st.wordT = m.lvT; st.trail = m.trail; st.hist = m.hist; st.flow = m.flow; st.sunA = m.sunA || 0; st.goT = m.goT; st.titleZ = Z() ? '你还剩多少精力' : ''; st.titleE = N() ? 'How much is left in you?' : '';
      st.wordZ = Z() ? W[0] : ''; st.wordE = N() ? W[1] : ''; st.lowZ = Z() ? '快见底' : ''; st.lowE = N() ? 'low' : ''; st.highZ = Z() ? '很充足' : ''; st.highE = N() ? 'full' : ''; st.hint = both('拖动那颗星', 'DRAG THE STAR');
    }
    return st;
  }
  var SHORT = [['去', 'GO'], ['吃', 'EAT'], ['喝', 'DRINK']], ENERGY_WORDS = [['见底了', 'Running on empty'], ['不多了', 'Not much'], ['还剩一半', 'About half'], ['还不少', 'A good deal'], ['很充足', 'Plenty']];
  function energyLevel(e) { return e < 0.15 ? 0 : e < 0.4 ? 1 : e < 0.6 ? 2 : e < 0.85 ? 3 : 4; } // which of the five lines of words stands over the bar
  function setEnergy(m, e, t, drawn) { // the star is moved: by a finger, a touch on the bar or a key. drawn: it is being drawn along, and throws a few sparks behind it (the scene draws them from m.trail: where, when, which way)
    var lv = energyLevel(e), n, k, dir, h = m.hist, was; t = t === undefined ? clock : t;
    if (h && !reduced && e !== m.e) { was = h[h.length - 1]; if (was && t - was[0] < 0.008) was[2] = e; else h.push([t, m.e, e]); while (h.length && (t - h[0][0] > 3.2 || h.length > 200)) h.shift(); } /* every step the star takes: when, from where, to where. The scene swings the metal and the chains from these, and lights the marks and the teeth that were passed; three seconds of them are enough */
    if (!drawn || reduced || !m.trail || m.trailE === undefined || m.trailE === null) m.trailE = e; /* where the last spark was thrown, or where the finger took hold */
    else if (Math.abs(e - m.trailE) > 0.06) { dir = e > m.trailE ? 1 : -1; n = Math.min(4, Math.floor(Math.abs(e - m.trailE) / 0.06)); for (k = 1; k <= n; k++) m.trail.push([m.trailE + dir * 0.06 * k, t, dir]); m.trailE += dir * 0.06 * n; while (m.trail.length && (t - m.trail[0][1] > 1 || m.trail.length > 14)) m.trail.shift(); }
    if (lv !== m.lv) { m.lv = lv; m.lvT = t; } // the words change: the scene gives them a flare from this moment
    m.e = e; m.touched = true;
  }
  function energyTick(m, t, dt) { // what the second question adds up from frame to frame, since a speed that changes cannot be read off the clock: how far the Sun's rays have turned (faster the nearer the star is to it), and the metal's own time (m.flow: it runs slow when little is left and fast when much is). Steps of the star that have died away are dropped
    if (reduced) return; m.sunA = (m.sunA || 0) + dt * Sc.sunSpin(m.e); m.flow = (m.flow || 0) + dt * Sc.flowRate(m.e); while (m.hist && m.hist.length && t - m.hist[0][0] > 3.2) m.hist.shift();
  }
  function dutyState() { // what is shown as the day begins: the Moon as she is today, and the day's lucky colour, quarter and number
    var t = E.todayLuck(D.person, D.ctx), z = Z(), pc = Math.round(t.phase.lit * 100), nm = t.phase.en.replace(/^[a-z]/, function (c) { return c.toUpperCase(); });
    return { t0: V.duty.t0, skip: V.duty.skip, moon: { elong: t.phase.elong, lit: t.phase.lit }, rgb: [226, 232, 250], tag: both('今日月相', 'THE MOON TODAY'), name: both(t.phase.zh, nm), post: z ? '亮面 ' + pc + '%' : pc + '% lit',
      items: [{ kind: 'colour', label: z ? '幸运色' : 'COLOUR', value: z ? t.colour.zh : t.colour.en, rgb: t.colour.rgb }, { kind: 'dir', label: z ? '幸运方位' : 'DIRECTION', value: z ? t.dir.zh : t.dir.en, note: z ? t.dir.noteZh : t.dir.noteEn, angle: t.dir.angle }, { kind: 'num', label: z ? '幸运数字' : 'NUMBER', value: String(t.num) }], hint: both('点一下继续', 'TAP TO GO ON') };
  }
  function labels() { // the two or three letters at the foot of each picture card
    return SLOTS.map(function (k, i) { var r = D.rows[k], stay = !!(r && r.item.kind === 'stay'); return [Z() ? (stay ? '歇' : SHORT[i][0]) : '', N() ? (stay ? 'STAY IN' : SHORT[i][1]) : '']; });
  }
  // Where the bar of light lies on the gold: it crosses by itself every few seconds, and follows a finger or the mouse while one is moving.
  function sheen(t) { if (V.tilt !== null && t - V.tiltAt < 1.6) return V.tilt; var c = E.mod(t, 6.5) / 2.4; return c > 1 ? 2 : c; }
  function capAlpha(t) { var i = clamp(Math.round(V.pos), 0, 3), g = V.ign[i]; return i === 0 || g === null || reduced ? 1 : g > 1e8 ? 1 : clamp((t - g - 0.45) / 0.5, 0, 1); } // the words come up after the face does
  function state(t) {
    var c = D.ctx, st = skyTime(), tm = null, ground = D.youEl >= 0 ? E.ELS[D.youEl] : 'none';
    if (V.hour !== null) { var h = E.mod(V.hour, 24), pt = E.DAYPARTS[E.context(st).part]; tm = { big: two(Math.floor(h)) + ' : ' + two(Math.floor((h - Math.floor(h)) * 60)), small: both(pt.zh, pt.en.toUpperCase()), hour: h, hint: both('左右拖动', 'DRAG SIDEWAYS') }; }
    return {
      t: t, lang: S.lang, geo: geo, sky: st, reduced: reduced, capUnits: Z() && N() ? 178 : 134,
      ground: ground, look: D.look, accent: E.ELS[D.todayEl], counter: G.COUNTER[ground], todayEl: D.todayEl, youEl: D.youEl, todayW: D.todayW, youW: D.youW, planets: D.planets, transit: D.person ? D.transit : null, aspect: D.sky, selSky: !!V.selSky, selEl: V.selEl === null ? -1 : V.selEl, selSign: V.selSign === null ? -1 : V.selSign, selPlanet: V.selPlanet === null ? -1 : V.selPlanet,
      bz: D.bz ? bzData() : null, bzAnim: { on: V.bz.on, k: t - V.bz.t, x: V.bz.x, y: V.bz.y, hold: V.bz.hold, hx: V.bz.hx, hy: V.bz.hy }, selBz: V.selBz, kick: V.kick, pulse: V.pulse, par: V.lean, rebuilt: V.rebuilt, own: V.own, reveals: V.kinds,
      moonSign: c.moonSign, sunSign: Math.floor(c.sunLon / 30), house: D.person ? c.moonSign : -1, lon0: D.person ? D.person.sunSign * 30 : 0, sunLon: c.sunLon, moonLon: c.moonLon,
      dm: D.person ? D.person.dm : -1, bead: beadShown() && V.bead.a !== null ? { a: V.bead.a, on: V.bead.on, sign: V.bead.sign, t0: V.bead.t0, ring: V.bead.ring, say: V.bead.say, trail: V.bead.trail, fresh: !S.hintBead, card: here(), react: V.bead.react, niche: V.bead.niche || null, sky: V.bead.sky || null } : null,
      moodBead: V.mood && D.bead ? { say: V.bead.moodSay } : null,
      duty: V.duty && D.bead && D.bead.guard ? dutyState() : null,
      travel: easeOut(V.travel), pos: V.pos, open: D.open, picks: D.picks, labels: labels(), date: D.date, ign: V.ign, t0: V.t0, sheen: sheen(t), fonts: fontsReady, person: !!D.person,
      capA: capAlpha(t), brandZh: Z() ? '今日签' : '', brandEn: N() ? 'TODAY’S SIGN' : '', cap: caption(), tagToday: both('今', 'TODAY', ' '), tagYou: both('你', 'YOU', ' '), tagBoth: Z() ? '今 · 你' : 'YOU · TODAY', dateLine: D.dateLine, peek: V.peek, time: tm, mood: moodState(), flash: V.flash, boot: V.boot
    };
  }
  // The six ways a card can come up (see scene.js) are shuffled anew for every deal: no two cards of a deal alike, and
  // the next deal not like this one. The seed is drawn once when the page opens; after that everything follows from it.
  function dealKinds() { var a = [0, 1, 2, 3, 4, 5], r = G.rng(V.seed + 7919 * (++V.deals)), i, j, t; for (i = a.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = a[i]; a[i] = a[j]; a[j] = t; } V.kinds = a.slice(0, 4); }
  function bzData() { D.bz.fonts = fontsReady; D.bz.en = N(); return D.bz; }
  function parNow(t) { var k = clamp(1 - (t - V.parAt - 1.2) / 0.9, 0, 1); return [V.par[0] * k, V.par[1] * k]; } // the lean of the hand, let go after a moment
  function faceUp0(t) { return here() === 0 && Math.abs(V.pos) < 0.05 && (V.t0 === null || t - V.t0 > 2.2); }
  function toggleBz(x, y) { // lift the leaf, or lay it back
    if (!D.bz) return; V.bz.on = !V.bz.on; V.bz.t = clock; V.bz.x = x === undefined ? 440 : x; V.bz.y = y === undefined ? 660 : y; V.bz.hold = 0; V.press = null; clearNote();
    if (!S.hintHold) { S.hintHold = true; save(); } try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) { /* no matter */ } sync();
  }
  var bakedAt = -9;
  function turning(t) { for (var i = 1; i < 4; i++) { var g = V.ign[i]; if (g !== null && g < 1e8 && t - g < 0.95) return true; } return V.t0 !== null && t - V.t0 < 1.8; }
  function frame(ts) {
    var t = ts / 1000, dt = Math.min(Math.max(t - last, 0), 0.05), i; last = t; clock = t;
    if (!(drag && drag.kind === 'row') && V.pos !== V.to) V.pos = reduced || Math.abs(V.to - V.pos) < 0.002 ? V.to : V.pos + (V.to - V.pos) * Math.min(1, dt * 9);
    if (V.t0 !== null && t - V.t0 > 1.5 && V.travel < 1) V.travel = Math.min(1, V.travel + dt / 2.2);
    for (i = 1; i < 4; i++) if (D.open && V.ign[i] !== null && V.ign[i] > 1e8 && V.bake.indexOf(i) < 0 && V.boot >= 3 && Math.abs(V.pos - i) < 0.08 && !(V.mood && V.mood.a > 0.5)) { V.ign[i] = V.flash && !V.flash.skip ? Math.max(t + 0.12, V.flash.t0 + Sc.CEREMONY - 0.4) : t + 0.12; V.kickAt = V.ign[i] + Sc.REVEAL; } // a card turns over the first time it is brought forward: after the ceremony, if there is one
    if (!(drag && drag.kind === 'peek') && V.peek !== V.peekTo) V.peek = reduced || Math.abs(V.peekTo - V.peek) < 0.004 ? V.peekTo : V.peek + (V.peekTo - V.peek) * Math.min(1, dt * 9);
    if (V.homing && V.hour !== null) { // let the hour run back to the present, then let go of it
      var d = E.mod(hourNow() - V.hour + 12, 24) - 12;
      if (Math.abs(d) < 0.03 || reduced) { V.hour = null; V.homing = false; } else V.hour += d * Math.min(1, dt * 7);
    }
    if (V.flash && (t - V.flash.t0 > Sc.CEREMONY + 0.05 || (V.flash.skip && t - V.flash.skip > 0.25))) V.flash = null;
    if (V.press && drag && !drag.moved && faceUp0(t)) { V.bz.hold = clamp((t - V.press.t - 0.14) / 0.5, 0, 1); V.bz.hx = V.press.x; V.bz.hy = V.press.y; V.bz.x = V.bz.on ? V.bz.x : V.press.x; V.bz.y = V.bz.on ? V.bz.y : V.press.y; if (V.bz.hold >= 1) { var pr = V.press; drag.fired = true; toggleBz(pr.x, pr.y); } }
    else if (V.bz.hold) { V.bz.hold = 0; V.press = null; }
    if (V.kickAt !== null && t >= V.kickAt) { V.kick = { t: V.kickAt, a: 0.11 }; V.kickAt = null; }
    var pn = reduced ? [0, 0] : parNow(t), pk = Math.min(1, dt * 9); V.lean[0] += (pn[0] - V.lean[0]) * pk; V.lean[1] += (pn[1] - V.lean[1]) * pk; if (Math.abs(V.lean[0]) + Math.abs(V.lean[1]) < 0.002 && !pn[0] && !pn[1]) V.lean[0] = V.lean[1] = 0; // the card follows the hand a little behind it
    beadTick(t, dt);
    var m = V.mood;
    if (m) {
      if (!(drag && drag.kind === 'mood') && m.pos !== m.to) m.pos = reduced || Math.abs(m.to - m.pos) < 0.002 ? m.to : m.pos + (m.to - m.pos) * Math.min(1, dt * 10);
      if (m.a !== m.aTo) m.a = reduced || Math.abs(m.aTo - m.a) < 0.01 ? m.aTo : m.a + (m.aTo - m.a) * Math.min(1, dt * 8);
      if (m.aTo === 0 && m.a === 0) V.mood = null;
      if (m.step === 'energy') energyTick(m, t, dt);
    }
    ticks++;
    if (window.__TS_HOLD) { requestAnimationFrame(frame); return; }
    if (reduced && V.boot >= 3 && !resized && L && !drag && !V.bake.length && V.pos === V.to && V.peek === V.peekTo && !V.homing && !V.mood && t - V.bz.t > 1 && (ticks % 20)) { requestAnimationFrame(frame); return; }
    resized = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var st = state(t);
    if (V.boot >= 3 && V.bake.length && D.open && !V.picsWait && !(drag && drag.moved) && t - bakedAt > 0.25 && !turning(t)) { Sc.prepare(st, V.bake.shift()); bakedAt = t; } // one face at a time, never while a finger is moving the row or a card is turning, and not before her pictures are in
    else if (ticks % 20 === 7 && V.boot >= 3 && !V.bake.length && !V.picsWait && !drag && !V.mood && !V.flash && V.pos === V.to && !turning(t)) lateOwn();
    L = Sc.render(ctx, cw, ch, st);
    if (V.peekTo === 1 && nowTop !== Math.round(L.capTop)) { nowTop = Math.round(L.capTop); $('nowBtn').style.setProperty('--now-top', (nowTop - 2) + 'px'); }
    if (V.boot < 3 && P.isReady() && (fontsReady || t > 3) && ++V.boot === 3) { dealKinds(); V.t0 = reduced ? null : t + 0.1; V.kickAt = reduced ? null : t + 0.1 + 0.85 + Sc.REVEAL; } // the painting and the letters are in and the faces are cut: deal the cards
    if (ticks % 30 < 2 && ticks - warmedAt > 20) { warmedAt = ticks; warm(); }
    requestAnimationFrame(frame);
  }

  /* ---------- the row of windows ---------- */
  function clearNote() { V.selSign = V.selEl = V.selPlanet = null; V.selBz = null; V.selSky = false; V.note = null; hideToast(); }
  function goTo(i) { V.to = clamp(i, 0, 3); clearNote(); if (V.to > 0 && !S.hintSwipe) { S.hintSwipe = true; save(); } sync(); }
  // The three picture windows stay dark until the mood is given: once a day, and once more after dark.
  function askMood() {
    if (!D.person) { openSheet('Me'); return; }
    var start = MOOD_ORDER.indexOf('calm');
    V.mood = { pos: start, to: start, a: reduced ? 1 : 0, aTo: 1 }; clearNote();
    if (D.bead) { var ml = beadLine(D.bead.say.mood); V.bead.moodSay = { l2: ml.l2, l3: ml.l3, t0: clock + 0.7, out: clock + 5.2 }; V.bead.say = null; }
  }
  function closeMood() { if (V.mood) V.mood.aTo = 0; }
  // The mood is given. The button answers at once; the cards are made in the pause after it (their ground, their faces,
  // where their gold lies), and only then does anything move, so that nothing stalls half way through.
  function toEnergy(mood) { // the mood is given: the button lights, and the second question takes the place of the first
    var m = V.mood; if (!m || m.go) return; m.go = mood;
    setTimeout(function () { if (V.mood !== m) return; if (L && P.isReady()) Sc.readyEnergy(L, state(clock), mood); /* its pieces are cut now, in the pause, and its clock starts after */ m.go = null; m.step = 'energy'; m.moodKey = mood; m.e = 0.5; m.touched = false; m.trail = []; m.trailE = null; m.hist = []; m.flow = 0; m.sunA = 0; m.goT = null; m.lv = energyLevel(0.5); m.st0 = m.lvT = reduced ? clock : performance.now() / 1000 + 0.02; }, reduced ? 0 : 190);
  }
  function confirmMood(mood, energy) {
    var m = V.mood; if (!m || m.go) return; m.go = mood; m.goT = clock; /* the star answers from this moment */
    requestAnimationFrame(function () { setTimeout(function () { openToday(mood, energy); }, 0); }); // one frame, so the lit button is seen first
  }
  function openToday(mood, energy) { // gives back a promise kept once the cards are cut (the page itself does not wait on it; the tools that take frames do)
    compute(); // the day may have turned while the question was up
    var op = { key: D.ctx.key, half: D.half, mood: mood, part: D.ctx.part }, done, kept = new Promise(function (r) { done = r; }); if (energy !== undefined && energy !== null) op.energy = Math.round(clamp(energy, 0, 1) * 100) / 100;
    var ids = PX && D.b ? PX.waiting(pickIds(E.drawCard(cardInput(op), now()))) : []; // her pictures of the three that this mood will bring: fetched now, while the lit button is still up, and only then is the answer taken
    if (ids.length) PX.load(ids, function () { opened(op, mood); done(); }, PIC_WAIT); else { opened(op, mood); done(); }
    return kept;
  }
  function opened(op, mood) {
    S.opened = op; save(); compute(); ownNow(D.card); V.bead.pending = mood;
    V.why = {}; V.bz.on = false; V.bz.t = -99; V.ign[1] = V.ign[2] = V.ign[3] = reduced ? null : 1e9; closeMood();
    goTo(Math.max(1, here())); V.bake = []; var keep = V.kinds[0]; dealKinds(); if (V.kinds.indexOf(keep) < 0) V.kinds[0] = keep; else { V.kinds[V.kinds.indexOf(keep)] = V.kinds[0]; V.kinds[0] = keep; } // the three to come are dealt new ways; the chart keeps the one it came by
    if (P.isReady()) { var st0 = state(clock); for (var i = 0; i < 4; i++) Sc.prepare(st0, i); }
    if (!reduced) V.flash = { t0: performance.now() / 1000 + 0.03, ramp: G.MOOD[mood].ramp, sunny: ['great', 'celebrating', 'restless'].indexOf(mood) >= 0 };
    sync();
  }

  /* ---------- another hour, pulled up from below ---------- */
  function openSky() { if (V.hour === null) V.hour = hourNow(); V.homing = false; V.peekTo = 1; clearNote(); syncSky(); }
  function closeSky() { V.peekTo = 0; V.homing = true; syncSky(); }
  function syncSky() { if (L) $('nowBtn').style.setProperty('--now-top', Math.round(L.capTop - 2) + 'px'); $('nowBtn').hidden = V.peekTo !== 1; $('skyBtn').setAttribute('aria-pressed', V.peekTo === 1 ? 'true' : 'false'); }
  $('nowBtn').addEventListener('click', closeSky);
  $('skyBtn').addEventListener('click', function () { if (V.peekTo === 1) closeSky(); else openSky(); });
  document.addEventListener('keydown', function (e) {
    if (V.sheet) return;
    if (V.flash && !V.flash.skip && (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape')) { skipCeremony(); e.preventDefault(); return; }
    var m = V.mood, dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (m && m.aTo === 1) {
      if (m.step === 'energy') { if (dir) { setEnergy(m, clamp(Math.round((m.e + dir * 0.05) * 20) / 20, 0, 1)); e.preventDefault(); } else if (e.key === 'Enter') { confirmMood(m.moodKey, m.e); e.preventDefault(); } else if (e.key === 'Escape') { m.step = null; m.go = null; } return; }
      if (dir) { m.to = clamp(Math.round(m.to) + dir, 0, MOOD_ORDER.length - 1); e.preventDefault(); } else if (e.key === 'Enter') { toEnergy(MOOD_ORDER[Math.round(m.to)]); e.preventDefault(); } else if (e.key === 'Escape') closeMood();
      return;
    }
    if (V.peekTo === 1) { if (dir) { V.hour += dir * 0.5; e.preventDefault(); } else if (e.key === 'Escape') closeSky(); return; }
    if (dir && !/^(INPUT|BUTTON|TEXTAREA|SELECT)$/.test((document.activeElement || document.body).tagName)) { goTo(here() + dir); e.preventDefault(); }
  });

  /* ---------- gestures ---------- */
  function pos(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  /* ---------- the firefly bead on the rim of the chart: held, it goes round with the finger and says a word in each house ---------- */
  function beadShown() { return !!(D.bead && !V.bz.on && !V.mood && V.peekTo !== 1 && V.boot >= 3); }
  function beadHouseOf(sign) { return E.mod(sign - D.person.sunSign, 12) + 1; }
  function beadLine(pair) { return { l1: '', l2: Z() ? pair[1] : pair[0], l3: Z() && N() ? pair[0] : '' }; }
  function beadHouseLine(h) { var x = D.bead.list[h], t = Z() ? x.zh : x.en; if (h === 7 && D.pair && D.bead.guard && window.TSGuardian && window.TSGuardian.has(D.pair.pr.b.who)) { var pw = D.pair.words, zi = Z() ? 1 : 0, pc = E.GUARD_COLOR[D.pair.pr.b.who]; return { l1: (zi ? T.pairTag[1] : T.pairTag[0].toUpperCase()).replace('{N}', zi ? D.pair.name : D.pair.name.toUpperCase()), body: [pw.rel[zi]], roast: pw.topic[zi], l3: pw.lead[zi], tone: 'm', house: 7, fig: D.bead.guard.who, pair: { who: D.pair.pr.b.who, rgb: pc ? pc[2] : null, rel: D.pair.pr.rel, lead: D.pair.pr.lead } }; } /* someone has been added: the house of the person beside you is the two of you today */ return { l1: Z() ? t[0] : t[0].toUpperCase(), body: [t[1], t[2]], roast: t[3], l3: Z() && N() ? x.en[3] : '', tone: x.rel === 'same' ? 'h' : x.tone, house: h, fig: (function (g, T) { return !T ? null : g && g.voiced && T.has(g.who) ? g.who : x.who && T.has(x.who) ? x.who : null; })(D.bead.guard, window.TSGuardian) }; } // which house and what it keeps; who is there today; what that means; and last its own cheek
  function beadWhere() {
    var say = D.bead.say, go = D.open && D.rows ? D.rows.go : null; if (!go) return beadLine(say.home);
    return beadLine(go.item.kind === 'stay' ? say.stay : [say.go[0].replace('{X}', go.te), say.go[1].replace('{X}', go.tz)]);
  }
  function beadSay(line, hold, grab) { V.bead.say = { l1: line.l1, l2: line.l2, l3: line.l3, body: line.body, roast: line.roast, fig: line.fig || null, tone: line.tone || null, house: line.house || 0, pair: line.pair || null, t0: clock, out: hold ? clock + hold : null, grab: !!grab, card: here() }; } // said on the card that is in front, and it stays with that card // hold: seconds before it goes out; none: it stays while the bead is held
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* no matter */ } }
  function beadTick(t, dt) {
    var b = V.bead; if (!D.bead || b.a === null) return;
    var grab = !!(drag && drag.kind === 'bead'), tgt = grab ? 1 : 0, say = D.bead.say;
    if (!reduced && (b.trailA === null || Math.abs(b.a - b.trailA) > 0.012)) { b.trail.push([b.a, t]); b.trailA = b.a; } // where it has just been: the scene draws a tail from this
    while (b.trail.length && (t - b.trail[0][1] > 0.55 || b.trail.length > 40)) b.trail.shift();
    b.on = reduced || Math.abs(tgt - b.on) < 0.004 ? tgt : b.on + (tgt - b.on) * Math.min(1, dt * 10);
    if (!grab && b.demo === null && b.a !== b.to) { var da = E.mod(b.to - b.a + Math.PI, 2 * Math.PI) - Math.PI; b.a = reduced || Math.abs(da) < 0.002 ? b.to : b.a + da * Math.min(1, dt * 8); } // let go, it comes to rest in the sign it was left in
    if (D.bead.guard && V.dutyKey !== b.day && !drag && beadShown() && faceUp0(t) && (V.t0 === null || t - V.t0 > 2.7)) { V.dutyKey = b.day; V.duty = { t0: t + 0.05, skip: null }; } // the day begins with the one on duty: once for each day and person, each time the page is opened
    if (V.duty && (t - V.duty.t0 > Sc.DUTY || (V.duty.skip !== null && t - V.duty.skip > 0.3))) V.duty = null;
    if (V.duty) return; // while she is shown the bead says nothing
    var dutyDue = !!(D.bead.guard && V.dutyKey !== b.day); // she has not been shown yet today: the bead's own first words wait for her
    if (!b.shown && !dutyDue && !drag && beadShown() && faceUp0(t) && (V.t0 === null || t - V.t0 > 3.4)) { // the first sight of it
      b.shown = true; var saidBefore = b.say;
      if (!S.hintBead) { if (reduced) { S.beadSelf = D.person.key; save(); beadSay(beadLine(D.bead.self), 4.4); b.next = { t: t + 5, line: beadLine(say.hello) }; } else b.demo = t; } // it has never been moved: it shows the way it wants to be moved
      else if (S.beadSelf !== D.person.key) { S.beadSelf = D.person.key; save(); beadSay(beadLine(D.bead.self), 4.6); } // it says once, to each person, who it is: their own day master
      else if (D.ctx.part === 'late') beadSay(beadLine(D.bead.soft ? say.soft : say.late), 5);
      var gd = D.bead.guard, od = gd && gd.voiced && gd.hello ? { l1: (Z() ? '今日当班 · ' + E.PLANET_ZH[gd.who] : 'ON DUTY TODAY · ' + E.PLANET_EN[gd.who].toUpperCase()), l2: Z() ? gd.hello[1] : gd.hello[0], l3: Z() && N() ? gd.hello[0] : '' } : null; /* the entrance no longer shows the one on duty: the bead names her, and she says her first word; she herself comes when the bead is turned */
      if (od && b.demo === null) { if (b.say !== saidBefore) { if (!b.next) b.next = { t: t + 5.2, line: od }; } else beadSay(od, 6); }
    }
    if (b.demo !== null) { // out along the rim and back, once
      var k = (t - b.demo) / 1.9;
      if (grab) b.demo = null;
      else if (k >= 1 || !beadShown() || !faceUp0(t)) { b.demo = null; b.a = b.to = D.beadHome; if (k >= 1) { S.beadSelf = D.person.key; save(); beadSay(beadLine(D.bead.self), 4.4); b.next = { t: t + 5, line: beadLine(say.hello) }; } }
      else b.a = D.beadHome + 0.95 * Math.pow(Math.sin(Math.PI * k), 2);
    }
    if (grab && b.fastUntil && t > b.fastUntil) { b.fastUntil = 0; beadSay(beadHouseLine(beadHouseOf(b.sign)), 0, true); }
    if (b.next && t >= b.next.t && !drag) { var nx = b.next; b.next = null; if (beadShown() && faceUp0(t)) beadSay(nx.line, 5.5); }
    if (b.pending && D.open && !V.flash && !V.mood && !drag && here() >= 1 && V.ign[here()] !== null && t - V.ign[here()] > 1.2) { // the mood has been given and the first card is up: it holds the mood against the day
      b.pending = null; if (D.bead.react) { b.react = reduced ? null : t; beadSay(beadLine(D.bead.react), 7); buzz(14); }
    }
    if (b.react !== null && t - b.react > 2) b.react = null;
    var reading = !!(b.say && b.say.body && b.say.fig && !b.say.card && beadShown() && (b.say.out === null || t < b.say.out));
    if (reading) { if (!b.niche) b.niche = { t0: t, out: null }; else if (b.niche.out !== null) { b.niche.out = null; b.niche.t0 = Math.min(b.niche.t0, t - 2); } if (b.niche.t1 !== undefined && b.niche.t1 !== b.say.t0) b.niche.p0 = { tone: b.niche.tone, t1: b.niche.t1, sg: b.niche.sg || 1, house: b.niche.house }; /* what she was answering before this: she passes from that into this without a start */ b.niche.sg = Math.max(-1, Math.min(1, Math.cos(b.a) * 3)); b.niche.who = b.say.fig; b.niche.tone = b.say.tone; b.niche.house = b.say.house; b.niche.lead = D.bead.list[b.say.house] ? D.bead.list[b.say.house].lead : null; b.niche.pair = b.say.pair || null; b.niche.t1 = b.say.t0; b.niche.rgb = E.GUARD_COLOR[b.say.fig] ? E.GUARD_COLOR[b.say.fig][2] : null; }
    else if (b.niche) { if (b.niche.out === null) b.niche.out = t; else if (t - b.niche.out > 0.7) b.niche = null; }
    if (b.sky) { if (grab || b.niche) b.sky.until = undefined; else if (b.sky.until === undefined) b.sky.until = t + 5; else if (t - b.sky.until > 0.7) b.sky = null; } // today's planets stay on the rim while the bead is held or she is out, and five seconds more // she steps back, the leaves close, the door is gone
    if (b.say && b.say.out !== null && t > b.say.out + 0.4) b.say = null;
    if (b.ring !== null && t - b.ring > 1.2) b.ring = null;
  }
  function beadCardTap(i) { // touched on a picture card: a word about the card, a different one each time
    var b = V.bead, key = SLOTS[i - 1], row = D.rows[key]; if (!D.bead || !row) return;
    var lines = D.bead.card[row.item.kind === 'stay' ? 'stay' : key]; b.react = null; beadSay(beadLine(D.bead.soft ? D.bead.say.soft : lines[b.taps[i]++ % lines.length]), 3.8); buzz(6);
  }
  function beadGrab() {
    var b = V.bead, h = beadHouseOf(b.sign); if (!b.sky) b.sky = { t0: clock }; else b.sky.until = undefined; /* a touch turns the chart to today's sky */ b.demo = null; b.next = null; b.cross = []; b.fastUntil = 0; b.t0 = clock; b.to = b.a; b.seen |= 1 << (h - 1);
    beadSay(beadHouseLine(h), 0, true); buzz(8); clearNote();
  }
  function beadMove(p) {
    var b = V.bead, K = window.TSCard, q = Sc.cardPoint(L, { pos: V.pos, peek: V.peekTo }, p.x, p.y), a = Math.atan2(q[1] - K.CY, q[0] - K.CX), sign = P.signAt(a);
    if (Math.hypot(q[0] - K.CX, q[1] - K.CY) < 0.22 * K.ROUT) return; // too near the middle to tell which way it points
    b.a = b.to = a; if (sign === b.sign) return;
    var fw = E.mod(sign - b.sign, 12), n = Math.min(fw, 12 - fw), dir = fw <= 6 ? 1 : -1, i; // a quick finger can pass more than one house between two frames
    for (i = 1; i <= n; i++) { b.cross.push(clock); if (n <= 2) b.seen |= 1 << (beadHouseOf(E.mod(b.sign + dir * i, 12)) - 1); }
    b.sign = sign; b.t0 = clock; b.seen |= 1 << (beadHouseOf(sign) - 1); buzz(6);
    while (b.cross.length && clock - b.cross[0] > 0.6) b.cross.shift();
    if (b.fastUntil) return; // it is still complaining
    if (b.cross.length >= 4 && !D.bead.soft) { b.fastUntil = clock + 1.1; b.cross = []; beadSay(beadLine(D.bead.say.fast), 0, true); } // four houses in a breath
    else beadSay(beadHouseLine(beadHouseOf(sign)), 0, true);
  }
  function beadDrop(moved) {
    var b = V.bead, say = D.bead.say, h = beadHouseOf(b.sign); b.fastUntil = 0;
    if (!moved) { beadSay(beadLine(D.bead.soft ? say.soft : say.poke[b.pokes++ % say.poke.length]), 3.2); if (!S.hintBead && b.pokes === 1) b.next = { t: clock + 3.9, line: beadLine(say.hello) }; return; } // only touched
    b.to = b.sign === D.ctx.moonSign ? D.beadHome : P.ringAngle(b.sign * 30 + 15);
    if (!S.hintBead) { S.hintBead = true; save(); }
    if (b.say) b.say.out = clock + 4.2;
    if (b.seen === 0xFFF && !b.done) { b.done = true; b.ring = clock; beadSay(beadLine(D.bead.soft ? say.circleSoft : say.circle), 5); b.say.grab = true; b.next = !S.hintHold ? { t: clock + 6.2, line: beadLine(say.core) } : !S.hintSwipe ? { t: clock + 6.2, line: beadLine(say.swipe) } : null; buzz(18); } // all twelve
    else if (h === D.bead.home && !b.told.home) { b.told.home = true; b.next = { t: clock + 4.8, line: beadWhere() }; } // the house of today's Moon is the one that chose where to go: it says so, and names the place once the cards are turned
    else if (!S.hintHold && !b.told.core) { b.told.core = true; b.next = { t: clock + 5.2, line: beadLine(say.core) }; }
    else if (!S.hintSwipe && !b.told.swipe) { b.told.swipe = true; b.next = { t: clock + 5.2, line: beadLine(say.swipe) }; }
  }

  function hitAt(p) { return Sc.hit(L, { pos: V.pos, peek: V.peekTo, mood: V.mood, moon: L && L.sk ? L.sk.moonLon : D.ctx.moonLon, planets: D.planets, bzOn: V.bz.on && !!D.bz, asp: !!D.sky, bead: beadShown() && V.bead.a !== null && faceUp0(clock) ? V.bead.a : null, beadUp: beadShown() && D.open ? [false, 1, 2, 3].map(function (i) { return !!i && V.ign[i] !== null && clock - V.ign[i] > 0.9; }) : null }, p.x, p.y); }
  function leanTo(p) { // the light on the gold, and the lean of the card, follow the pointer
    V.tilt = clamp((p.x - L.cardX) / L.cardW * 0.7 + (p.y - L.cardY) / L.cardH * 0.3, -0.1, 1.1); V.tiltAt = clock;
    V.par = [clamp((p.x - L.cardX - L.cardW / 2) / (L.cardW / 2), -1, 1), clamp((p.y - L.cardY - L.cardH / 2) / (L.cardH / 2), -1, 1)]; V.parAt = clock;
  }
  canvas.addEventListener('pointerdown', function (e) {
    if (!L) return;
    if (V.duty) { if (V.duty.skip === null && clock - V.duty.t0 > 0.6) V.duty.skip = clock; return; } // a touch lets the one on duty go, and does nothing else
    var p = pos(e), z = hitAt(p), kind = V.mood ? 'mood' : z.zone === 'grab' ? 'peek' : V.peekTo === 1 ? 'scrub' : z.zone === 'bead' && z.win === 0 ? 'bead' : 'row';
    drag = { x: p.x, y: p.y, z: z, moved: false, dx: 0, dy: 0, kind: kind, peek0: V.peek, hour0: V.hour, pos0: V.pos, mpos0: V.mood ? V.mood.pos : 0, t: performance.now() }; if (V.mood && V.mood.step === 'energy' && z.zone === 'bar' && !V.mood.go) setEnergy(V.mood, z.e);
    V.press = kind === 'row' && z.win === 0 && D.bz && z.px !== undefined ? { t: clock, x: z.px, y: z.py } : null; // a finger resting on the chart may be about to lift the leaf
    if (kind === 'bead') beadGrab();
    if (!V.mood && V.peekTo !== 1) leanTo(p);
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!L) return;
    var p = pos(e);
    leanTo(p);
    if (!drag) { var z = hitAt(p).zone; canvas.style.cursor = z === 'sky' || z === 'out' ? 'default' : z === 'time' ? 'ew-resize' : z === 'grab' ? 'ns-resize' : 'pointer'; return; }
    drag.dx = p.x - drag.x; drag.dy = p.y - drag.y;
    if (!drag.moved && drag.dx * drag.dx + drag.dy * drag.dy > 64) drag.moved = true;
    if (!drag.moved) return;
    if (drag.kind === 'mood') { if (V.mood && L.mood) { if (V.mood.step === 'energy') { if (drag.z.zone === 'bar' && !V.mood.go) setEnergy(V.mood, clamp((p.x - L.mood.bar.x) / L.mood.bar.w, 0, 1), undefined, true); } else V.mood.pos = clamp(drag.mpos0 - drag.dx / L.mood.gap, -0.35, MOOD_ORDER.length - 0.65); } }
    else if (drag.kind === 'peek') { if (V.hour === null) V.hour = hourNow(); V.homing = false; V.peek = clamp(drag.peek0 - drag.dy / (150 * L.u), 0, 1); }
    else if (drag.kind === 'scrub') { if (Math.abs(drag.dx) >= Math.abs(drag.dy) * 0.7) V.hour = drag.hour0 + drag.dx / L.winW * 12; }
    else if (drag.kind === 'bead') beadMove(p);
    else if (Math.abs(drag.dx) > Math.abs(drag.dy) * 0.8) { V.pos = clamp(drag.pos0 - drag.dx / L.step, -0.3, 3.3); V.note = null; V.selSign = V.selEl = null; V.selSky = false; }
  });
  function endDrag(e) {
    if (!drag) return;
    var d = drag, quick = performance.now() - d.t < 320; drag = null; V.press = null; V.bz.hold = 0;
    if (e && e.pointerType && e.pointerType !== 'mouse') V.parAt = Math.min(V.parAt, clock - 1.2); // a finger lifted lets the card go
    if (d.fired) return;
    if (d.kind === 'bead') { beadDrop(d.moved); return; }
    if (d.kind === 'mood') {
      var m = V.mood; if (!m) return;
      if (!d.moved) { tap(d.z); return; }
      if (m.step === 'energy') return;
      m.to = clamp(Math.round(m.pos + (quick && Math.abs(d.dx) > 30 ? (d.dx < 0 ? 0.4 : -0.4) : 0)), 0, MOOD_ORDER.length - 1); return;
    }
    if (d.kind === 'peek') { if (!d.moved) { if (V.peekTo === 1) closeSky(); else openSky(); } else if (V.peek > 0.35) openSky(); else closeSky(); return; }
    if (d.kind === 'scrub') { if (d.moved && d.dy > 70 && d.dy > Math.abs(d.dx) * 1.4) closeSky(); return; }
    if (!d.moved) { tap(d.z); return; }
    if (d.dy < -80 && Math.abs(d.dy) > Math.abs(d.dx) * 1.6 && d.z.zone === 'sky') { V.to = Math.round(d.pos0); openSky(); return; }
    var step = Math.abs(d.dx) > (quick ? 28 : L.step * 0.28) && Math.abs(d.dx) > Math.abs(d.dy) ? (d.dx < 0 ? 1 : -1) : 0;
    goTo(Math.round(d.pos0) + step); if (step) V.kick = { t: clock, a: -0.13 * step }; // what hangs from the cards swings as they are pushed along
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', function () { if (drag && drag.kind === 'bead') beadDrop(true); if (drag && drag.kind === 'peek') closeSky(); if (drag && drag.kind === 'row') V.to = Math.round(drag.pos0); if (drag && drag.kind === 'mood' && V.mood) V.mood.to = Math.round(V.mood.pos); drag = null; });
  function skipCeremony() { var f = V.flash; f.skip = clock; for (var i = 1; i < 4; i++) if (V.ign[i] !== null && V.ign[i] < 1e8 && V.ign[i] > clock + 0.08) V.ign[i] = clock + 0.08; } // nothing that makes the reader wait is forced on them
  function tap(z) {
    if (z.zone === 'bead') { if (z.win > 0) beadCardTap(z.win); return; }
    var m = V.mood;
    if (V.flash) { if (!V.flash.skip) skipCeremony(); return; }
    if (m) {
      if (m.go) return;
      if (m.step === 'energy') { if (z.zone === 'ok') confirmMood(m.moodKey, m.e); else if (z.zone === 'bar') setEnergy(m, z.e); return; }
      if (z.zone === 'ok') toEnergy(MOOD_ORDER[clamp(Math.round(m.pos), 0, MOOD_ORDER.length - 1)]);
      else if (z.zone === 'cap') { if (z.index === Math.round(m.to)) toEnergy(MOOD_ORDER[z.index]); else m.to = z.index; }
      else if (z.zone === 'out') closeMood();
      return;
    }
    if (z.zone === 'side') { goTo(z.index); V.kick = { t: clock, a: 0.1 }; return; }
    if (z.zone === 'sky' || z.zone === 'time' || z.zone === 'grab') { clearNote(); return; }
    if (!D.person) { openSheet('Me'); return; }
    if (z.win > 0 && !D.open) { askMood(); return; }
    if (z.px !== undefined && !reduced) V.pulse = { t: clock, win: z.win, x: z.px, y: z.py };
    if (z.zone === 'bz') {
      var bk = BZ.bake(bzData()); if (clock - V.bz.t < bk.total + 0.9) { V.bz.t = clock - 99; return; } // let the needle finish at once
      var zn = BZ.zoneAt(bk, z.px, z.py); V.selSign = V.selEl = V.selPlanet = null; V.selBz = zn; V.note = zn ? bzZoneCap(zn) : null; return;
    }
    V.selSky = false;
    if (z.zone === 'asp') { V.kick = { t: clock, a: 0.2 }; V.selSign = V.selEl = V.selPlanet = null; V.selSky = true; V.note = skyCap(); return; }
    if (z.zone === 'planet') { V.selPlanet = z.index; V.selSign = V.selEl = null; V.note = planetCap(z.index); return; }
    if (z.zone === 'sign') { V.selSign = z.index; V.selEl = V.selPlanet = null; V.note = signCap(z.index); return; }
    if (z.zone === 'el') { V.kick = { t: clock, a: 0.2 }; V.selSign = V.selPlanet = null; if (z.win === 0) { V.selEl = z.index; V.note = westCap(z.index); } else { V.selEl = D.todayEl; V.note = elCap(D.todayEl); } return; }
    if (z.zone === 'core') { V.selSign = V.selEl = V.selPlanet = null; V.note = moonCap(); return; }
    if (z.zone === 'pic') { var key = SLOTS[z.win - 1]; V.why[key] = !V.why[key]; V.note = null; V.selEl = null; if (!S.hintPic) { S.hintPic = true; save(); } return; }
    clearNote();
  }
  $('flipBtn').addEventListener('click', function () { var n = here() + 1; if (n > 3) n = 0; if (n > 0 && D.person && !D.open) askMood(); else if (!D.person) openSheet('Me'); else goTo(n); });

  /* ---------- sheets ---------- */
  var toastTimer = 0;
  function toast(msg, ms) { var el = $('toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, ms || 2800); }
  function hideToast() { clearTimeout(toastTimer); $('toast').classList.remove('on'); }
  function say(key, ms) { toast(tr(key), ms); }
  function openSheet(name) {
    if (V.sheet) $('sheet' + V.sheet).hidden = true;
    V.sheet = name; $('scrim').hidden = false; hideToast();
    var el = $('sheet' + name); el.hidden = false; el.scrollTop = 0;
    if (name === 'Me') { $('birth').value = S.birth || ''; $('btime').value = S.btime || ''; $('btz').value = S.btz === '' ? 'here' : String(S.btz); $('pairName').value = S.pair ? S.pair.name || '' : ''; $('pairBirth').value = S.pair ? S.pair.birth || '' : ''; }
    if (name === 'Set') wipeIdle();
    if (name === 'Save') { $('preview').textContent = ''; $('saveStatus').textContent = ''; $('shareBtn').hidden = true; }
    try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); }
  }
  function closeSheet() { if (V.sheet) $('sheet' + V.sheet).hidden = true; V.sheet = null; $('scrim').hidden = true; }
  $('scrim').addEventListener('click', closeSheet);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && V.sheet) closeSheet(); });
  Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) { b.addEventListener('click', closeSheet); });
  $('setBtn').addEventListener('click', function () { closeMood(); openSheet('Set'); });
  $('saveBtn').addEventListener('click', function () { closeMood(); openSheet('Save'); });
  $('editMe').addEventListener('click', function () { openSheet('Me'); });
  $('meDone').addEventListener('click', function () {
    var v = $('birth').value, m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (!m || +m[1] < 1900 || new Date(v + 'T12:00:00') > now()) { say('badBirth'); return; }
    var tv = /^\d{2}:\d{2}$/.test($('btime').value) ? $('btime').value : '', zv = $('btz').value || 'here', changed = v !== S.birth || tv !== S.btime || zv !== String(S.btz); S.birth = v; S.btime = tv; S.btz = zv; (function () { var pb = $('pairBirth').value, ok = /^(\d{4})-(\d{2})-(\d{2})$/.test(pb) && +pb.slice(0, 4) >= 1900 && new Date(pb + 'T12:00:00') <= now(); S.pair = ok ? { name: ($('pairName').value || '').trim().slice(0, 10), birth: pb } : null; })(); save(); compute(); sync();
    if (changed) { clearNote(); V.to = 0; V.bz.on = false; V.bz.t = -99; dealKinds(); if (!reduced) { V.t0 = clock + 0.2; V.travel = 0; V.kickAt = V.t0 + 0.85 + Sc.REVEAL; } } // the chart is yours now: deal it again in your own colour
    closeSheet();
  });
  function chips(box, list, pressed, onPick) {
    var had = box.contains(document.activeElement) ? Array.prototype.indexOf.call(box.children, document.activeElement) : -1;
    box.textContent = '';
    list.forEach(function (it) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.textContent = it.label; b.setAttribute('aria-pressed', pressed(it.key) ? 'true' : 'false');
      b.addEventListener('click', function () { onPick(it.key); }); box.appendChild(b);
    });
    if (had >= 0 && box.children[had] && !box.closest('[hidden]')) box.children[had].focus();
  }
  function label() { // what a screen reader is told the picture says
    var C = D.capFront, s = [both('今日签', 'Today’s Sign'), D.date, C.kick, C.hz, C.he, C.bz, C.be];
    SLOTS.forEach(function (k) { var r = D.rows[k]; if (r) s.push([both(r.lz, r.le), Z() ? r.tz : '', N() ? r.te : ''].filter(Boolean).join(' ') + '. ' + [Z() ? r.nz : '', N() ? r.ne : ''].filter(Boolean).join(' ')); });
    return s.filter(Boolean).join('. ');
  }
  function sync() {
    document.documentElement.lang = ui() ? 'zh-Hans' : 'en';
    Array.prototype.forEach.call(document.querySelectorAll('[data-i]'), function (el) { el.textContent = tr(el.getAttribute('data-i')); });
    if (!$('btz').options.length || $('btz').getAttribute('data-l') !== String(ui())) { var zsel = $('btz'), keep = zsel.value || String(S.btz); zsel.textContent = ''; zsel.setAttribute('data-l', String(ui())); [['here', tr('tzHere')]].concat([-10, -9, -8, -7, -6, -5, -4, -3, 0, 1, 2, 3, 3.5, 4, 5, 5.5, 6, 7, 8, 9, 9.5, 10, 12].map(function (h) { var a = Math.abs(h); return [String(h), 'UTC' + (h < 0 ? '−' : '+') + Math.floor(a) + (a % 1 ? ':30' : '') + ({ '8': ui() ? '（中国）' : ' (China)', '9': ui() ? '（日本、韩国）' : ' (Japan, Korea)', '-5': ui() ? '（美东）' : ' (US East)', '-8': ui() ? '（美西）' : ' (US West)', '0': ui() ? '（英国）' : ' (UK)', '1': ui() ? '（欧洲中部）' : ' (Central Europe)', '5.5': ui() ? '（印度）' : ' (India)' }[String(h)] || '')]; })).forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; zsel.appendChild(op); }); zsel.value = keep; if (!zsel.value) zsel.value = 'here'; }
    chips($('gender'), [{ key: 'f', label: tr('gF') }, { key: 'm', label: tr('gM') }, { key: '', label: tr('gN') }], function (k) { return S.gender === k; }, function (k) { S.gender = k; save(); compute(); sync(); });
    chips($('diet'), E.RESTRICTIONS.map(function (r) { return { key: r.key, label: ui() ? r.zh : r.en }; }), function (k) { return !!S.R[k]; }, function (k) { if (S.R[k]) delete S.R[k]; else S.R[k] = true; save(); compute(); sync(); });
    chips($('lang'), [{ key: 'both', label: ui() ? '双语' : 'Both' }, { key: 'zh', label: '中文' }, { key: 'en', label: 'English' }], function (k) { return S.lang === k; }, function (k) { S.lang = k; save(); clearNote(); compute(); sync(); $('sheetSet').scrollTop = 0; });
    $('saveBtn').hidden = !D.person; $('saveBtn').setAttribute('aria-label', tr('aSave')); $('setBtn').setAttribute('aria-label', tr('aSet'));
    $('flipBtn').textContent = tr('aNext'); $('skyBtn').textContent = tr('aSky'); $('nowBtn').textContent = both('现在', 'Now');
    canvas.setAttribute('aria-label', label());
    syncSky(); warm();
  }
  // Canvas text only uses a web font once the page has asked for those glyphs, so keep an off-screen copy of the words in play.
  function warm() {
    var C = caption(), F = D.capFront, bits = ['今日签 TODAY’S SIGN 去吃喝歇 GO EAT DRINK STAY IN 木火土金水 0123456789 : · % … 现在 Now 今日宜 轻点这张牌 TAP THE CARD 向左滑，看下一张 SWIPE FOR THE NEXT 轻点翻牌 TAP TO TURN 点图看理由 TAP THE PICTURE 左右拖动 DRAG SIDEWAYS 左右滑动 SWIPE 就这个 THIS ONE 今天心情怎么样 How are you today? 先说说今天的心情 First, how are you today? 说了，这张牌才会翻开。明天的要到明天才给。 This card turns over once you say. Tomorrow’s waits for tomorrow. 21+ 理性饮酒 ENJOY RESPONSIBLY',
      F.kick, F.hz, F.he, F.bz, F.be, C.kick, C.hz, C.he, C.bz, C.be, C.hint];
    Object.keys(E.DAYPARTS).forEach(function (k) { bits.push(E.DAYPARTS[k].zh, E.DAYPARTS[k].en.toUpperCase()); });
    Object.keys(E.MOODS).forEach(function (k) { bits.push(E.MOODS[k].zh, E.MOODS[k].en); });
    SLOTS.forEach(function (k) { var r = D.rows[k]; if (r) bits.push(r.lz, r.le, r.tz, r.te, r.nz, r.ne, r.rz, r.re); });
    bits.push('甲乙丙丁戊己庚辛壬癸子丑寅卯辰巳午未申酉戌亥年月日时大运流今未填上性别，才排得出绣锦命帖长按金箔回来');
    var s = bits.filter(Boolean).join(' '), w = $('fontwarm');
    if (w.getAttribute('data-s') !== s) { w.setAttribute('data-s', s); Array.prototype.forEach.call(w.children, function (el) { el.textContent = s; }); }
    if (!fontsReady && document.fonts && document.fonts.check) { try { fontsReady = document.fonts.check('700 12px "Noto Serif SC"', '木火土金水'); } catch (e) { fontsReady = true; } if (fontsReady) resized = true; }
  }

  /* ---------- settings ---------- */
  // Start over: forget everything kept on this device but the language, as if the page had never been opened.
  // It is asked for twice, because there is no way back.
  var wipeAt = 0, wipeTimer = 0;
  function wipeIdle() { wipeAt = 0; clearTimeout(wipeTimer); $('wipe').textContent = tr('wipe'); $('wipe').classList.remove('sure'); }
  $('wipe').addEventListener('click', function () {
    if (!wipeAt || performance.now() - wipeAt > 4000) { wipeAt = performance.now(); $('wipe').textContent = tr('wipeSure'); $('wipe').classList.add('sure'); clearTimeout(wipeTimer); wipeTimer = setTimeout(wipeIdle, 4000); return; }
    wipeIdle();
    S.birth = ''; S.btime = ''; S.btz = 'here'; S.gender = ''; S.R = {}; S.opened = null; S.hintSwipe = S.hintPic = S.hintHold = S.hintBead = false; V.bead.shown = false; V.bead.a = null; V.bead.pokes = 0; save();
    clearNote(); V.why = {}; V.ign = [null, null, null, null]; V.bake = []; V.bz.on = false; V.bz.t = -99; V.bz.hold = 0; V.press = null; V.mood = null; V.flash = null; V.to = 0; V.rebuilt = null;
    compute(); sync(); closeSky(); closeSheet(); dealKinds();
    if (!reduced) { V.t0 = clock + 0.2; V.travel = 0; V.kickAt = V.t0 + 0.85 + Sc.REVEAL; } // the cards are dealt again, on the plain ground
    say('wiped', 4200);
  });
  $('reseal').addEventListener('click', function () { S.opened = null; clearNote(); V.why = {}; V.ign[1] = V.ign[2] = V.ign[3] = null; save(); compute(); sync(); closeSheet(); dealKinds(); if (!reduced) { V.rebuilt = clock + 0.35; V.kickAt = V.rebuilt + Sc.REVEAL; } say('resealed', 3600); });

  /* ---------- saving ---------- */
  var lastUrl = '', shareFile = null;
  $('shareBtn').addEventListener('click', function () { if (shareFile) navigator.share({ files: [shareFile], title: 'Today’s Sign' }).catch(function () { /* closed without sharing */ }); });
  function status(s) { $('saveStatus').textContent = s; }
  function still(wPx, hPx, t, alive) { // the card being looked at, face up; alive: with the light still crossing it, for a moving picture
    var c = document.createElement('canvas'); c.width = wPx; c.height = hPx;
    var x = c.getContext('2d', { willReadFrequently: true }), k = wPx / 390, st = state(t);
    st.bead = null; st.pos = here(); st.ign = [null, null, null, null]; st.t0 = null; st.travel = 1; st.mood = null; st.flash = null; st.peek = 0; st.time = null; st.selSign = st.selEl = st.selPlanet = -1; st.selSky = false; st.selBz = null; st.kick = null; st.pulse = null; st.par = [0, 0]; st.rebuilt = null; st.bzAnim = { on: V.bz.on && here() === 0, k: 99, x: 0, y: 0, hold: 0 }; st.reduced = false; st.still = !alive; st.share = true; st.boot = 3; st.capA = 1; if (alive) st.sheen = (t - 1) / 3.6 * 1.3 - 0.15;
    var note = V.note; V.note = null; st.cap = caption(); V.note = note; if (st.cap.hint && !/21\+/.test(st.cap.hint)) st.cap.hint = '';
    x.setTransform(k, 0, 0, k, 0, 0); Sc.render(x, 390, hPx / k, st);
    return { canvas: c, ctx: x };
  }
  function deliver(blob, filename) {
    if (lastUrl) URL.revokeObjectURL(lastUrl);
    lastUrl = URL.createObjectURL(blob);
    var img = document.createElement('img'); img.alt = canvas.getAttribute('aria-label') || ''; img.src = lastUrl;
    $('preview').textContent = ''; $('preview').appendChild(img);
    var file = null; try { file = new File([blob], filename, { type: blob.type }); } catch (e) { file = null; }
    shareFile = file && navigator.canShare && navigator.canShare({ files: [file] }) ? file : null; $('shareBtn').hidden = !shareFile; // on a phone the share sheet is the surest way to keep a picture
    if (window.claude && typeof window.claude.use === 'function') {
      window.claude.use('downloads').then(function (dl) {
        if (!dl) { status(tr('hold')); return; }
        return dl.save({ filename: filename, data: blob }).then(function () { status(tr('saved')); }, function (err) { status(err && err.code === 'declined' ? tr('declined') : tr('hold')); });
      }, function () { status(tr('hold')); });
      return;
    }
    try { var a = document.createElement('a'); a.href = lastUrl; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); status(tr('savedAlt')); }
    catch (e) { status(tr('hold')); }
  }
  function fileName(ext) { return 'todays-sign-' + D.ctx.key + '-' + [V.bz.on ? 'pillars' : 'chart', 'go', 'eat', 'drink'][here()] + '.' + ext; }
  $('savePng').addEventListener('click', function () {
    if (!D.person) return;
    status(tr('working'));
    still(1080, 1920, 3.2).canvas.toBlob(function (blob) { if (blob) deliver(blob, fileName('png')); else status(tr('hold')); }, 'image/png');
  });
  var gifenc = null, BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function dither(data, w, h) {
    for (var y = 0, i = 0; y < h; y++) for (var x = 0; x < w; x++, i += 4) {
      var d = (BAYER[(y & 3) * 4 + (x & 3)] - 7.5) * 0.9;
      data[i] = clamp(data[i] + d, 0, 255); data[i + 1] = clamp(data[i + 1] + d, 0, 255); data[i + 2] = clamp(data[i + 2] + d, 0, 255);
    }
  }
  $('saveGif').addEventListener('click', function () {
    if (!D.person) return;
    var btn = this, N2 = 26, W = 405, H = 720; btn.disabled = true; status(tr('working'));
    (gifenc ? Promise.resolve(gifenc) : import('https://unpkg.com/gifenc@1.0.3/dist/gifenc.esm.js')).then(function (mod) {
      gifenc = mod;
      var gif = mod.GIFEncoder(), palette = null, i = 0;
      return new Promise(function (resolve) {
        (function step() {
          var s = still(W, H, 1 + 3.6 * i / N2, true), data = s.ctx.getImageData(0, 0, W, H).data;
          dither(data, W, H);
          if (!palette) palette = mod.quantize(data, 256);
          gif.writeFrame(mod.applyPalette(data, palette), W, H, i === 0 ? { palette: palette, delay: 140, repeat: 0 } : { delay: 140 });
          i++; status(tr('gifStep').replace('{i}', i).replace('{n}', N2));
          if (i < N2) setTimeout(step, 0); else { gif.finish(); resolve(new Blob([gif.bytes()], { type: 'image/gif' })); }
        })();
      });
    }).then(function (blob) { deliver(blob, fileName('gif')); }, function () { status(tr('gifFail')); }).then(function () { btn.disabled = false; });
  });

  window.addEventListener('deviceorientation', function (e) { // where the browser gives it without asking
    if (e.gamma === null || e.gamma === undefined || drag) return;
    V.tilt = clamp(0.5 + e.gamma / 46, -0.1, 1.1); V.tiltAt = clock; V.par = [clamp(e.gamma / 24, -1, 1), clamp(((e.beta || 45) - 45) / 24, -1, 1)]; V.parAt = clock;
  });

  /* ---------- start ---------- */
  size(); window.addEventListener('resize', size);
  compute();
  if (D.card && PX && PX.waiting(pickIds(D.card)).length) { V.picsWait = true; PX.load(pickIds(D.card), function () { V.picsWait = false; ownNow(D.card); }, 2500); } else ownNow(D.card);
  if (!reduced && D.open) { V.ign[1] = V.ign[2] = V.ign[3] = 1e9; V.bake = [1, 2, 3]; }
  P.load(function () { resized = true; });
  sync();
  setInterval(function () { var was = D.open, key = D.ctx.key + D.ctx.part; compute(); if (was !== D.open || key !== D.ctx.key + D.ctx.part) sync(); else warm(); }, 15000);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(warm);
  requestAnimationFrame(frame);
  function drawAt(t, over) { var st = state(t); for (var k in over || {}) st[k] = over[k]; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); L = Sc.render(ctx, cw, ch, st); return true; }
  window.__TS2 = { drawAt: drawAt, S: S, V: V, D: D, compute: compute, sync: sync, openToday: openToday, askMood: askMood, goTo: goTo, openSky: openSky, closeSky: closeSky, layout: function () { return L; }, still: still, tap: tap, hitAt: hitAt, toggleBz: toggleBz, state: state, setEnergy: setEnergy, energyTick: energyTick, toEnergy: toEnergy, confirmMood: confirmMood, pics: PX, have: HAVE };
})();
