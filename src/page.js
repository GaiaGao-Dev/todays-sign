/* Today's Sign: state, the row of four cards, the mood asked in six small windows, the pulled-up hour, the cloth under the leaf, gestures, sheets and saving. */
(function () {
  'use strict';
  var E = window.TSEngine, Sc = window.TSScene, G = window.TSGlass, P = window.TSPaint, BZ = window.TSBazi;
  function $(id) { return document.getElementById(id); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  var KEY = 'todays-sign-v5', OLD = ['todays-sign-v4', 'todays-sign-v3', 'todays-sign-v2'], boot = performance.now();
  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- what is kept on the device ---------- */
  var S = { lang: 'both', birth: '', btime: '', btz: 'here', gender: '', R: {}, opened: null, hintSwipe: false, hintPic: false, hintHold: false };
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
  var V = { pos: 0, to: 0, ign: [null, null, null, null], t0: null, bake: [], tilt: null, tiltAt: -9, selSign: null, selEl: null, selPlanet: null, selBz: null, bz: { on: false, t: -99, x: 0, y: 0, hold: 0 }, press: null, kick: null, kickAt: null, pulse: null, par: [0, 0], parAt: -9, lean: [0, 0], rebuilt: null, seed: Math.floor(Math.random() * 1e9), deals: 0, kinds: [0, 1, 2, 3], note: null, why: {}, travel: reduced ? 1 : 0, peek: 0, peekTo: 0, hour: null, homing: false, sheet: null, mood: null, flash: null, boot: 0 };
  var D = {}, geo = Sc.geo(), L = null, fontsReady = false, clock = 0;
  function compute() {
    var n = now(), c = E.context(n), z = Z(), en = N();
    D.ctx = c; D.half = (c.part === 'dinner' || c.part === 'late') ? 'night' : 'day';
    var b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(S.birth || '');
    D.b = b ? [+b[1], +b[2], +b[3]] : null;
    D.person = D.b ? E.person(D.b[0], D.b[1], D.b[2]) : null;
    D.open = !!(D.person && S.opened && S.opened.key === c.key && S.opened.half === D.half && E.MOODS[S.opened.mood]);
    D.card = D.open ? E.drawCard({ y: D.b[0], m: D.b[1], d: D.b[2], gender: S.gender, mood: S.opened.mood, system: 'mix', where: 'anywhere', part: S.opened.part, restrictions: S.R }, n) : null;
    D.house = D.person ? E.mod(c.moonSign - D.person.sunSign, 12) + 1 : 0;
    var ms = E.SIGNS[c.moonSign], hs = D.person ? E.HOUSES[D.house] : null;
    D.todayEl = E.ELS.indexOf(E.STEMS[c.pillar.stem].el); D.youEl = D.person ? E.ELS.indexOf(D.person.dmEl) : -1;
    D.todayW = c.moonSign % 4; D.youW = D.person ? D.person.sunSign % 4 : -1; D.look = D.open ? S.opened.mood : null;
    var nj = n.getTime() / 86400000 + 2440587.5; D.bz = null; D.timed = false;
    D.sky = E.aspectOfDay(c.jd); D.skyWords = E.aspectWords(D.sky); // the sky of the card day: the same from its first hour to its last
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
        D.rows[r.key] = { key: r.key, item: r.item, lz: stay ? '今晚歇着' : r.label, le: stay ? 'STAY IN' : e2.label.toUpperCase(), tz: r.title, te: e2.title, nz: r.note || '', ne: e2.note || '', rz: wz.reasons[r.key] || '', re: we.reasons[r.key] || '' };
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
    return { pos: m.pos, a: m.a, go: !!m.go, list: MOOD_ORDER.map(function (k) { return { key: k, zh: Z() ? E.MOODS[k].zh : '', en: N() ? E.MOODS[k].en : '' }; }),
      titleZ: Z() ? '今天心情怎么样' : '', titleE: N() ? 'How are you today?' : '', ok: both('就这个', 'THIS ONE'), hint: both('左右滑动', 'SWIPE') };
  }
  var SHORT = [['去', 'GO'], ['吃', 'EAT'], ['喝', 'DRINK']];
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
      ground: ground, look: D.look, accent: E.ELS[D.todayEl], counter: G.COUNTER[ground], todayEl: D.todayEl, youEl: D.youEl, todayW: D.todayW, youW: D.youW, planets: D.planets, aspect: D.sky, selSky: !!V.selSky, selEl: V.selEl === null ? -1 : V.selEl, selSign: V.selSign === null ? -1 : V.selSign, selPlanet: V.selPlanet === null ? -1 : V.selPlanet,
      bz: D.bz ? bzData() : null, bzAnim: { on: V.bz.on, k: t - V.bz.t, x: V.bz.x, y: V.bz.y, hold: V.bz.hold, hx: V.bz.hx, hy: V.bz.hy }, selBz: V.selBz, kick: V.kick, pulse: V.pulse, par: V.lean, rebuilt: V.rebuilt, reveals: V.kinds,
      moonSign: c.moonSign, sunSign: Math.floor(c.sunLon / 30), house: D.person ? c.moonSign : -1, lon0: D.person ? D.person.sunSign * 30 : 0, sunLon: c.sunLon, moonLon: c.moonLon,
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
    var m = V.mood;
    if (m) {
      if (!(drag && drag.kind === 'mood') && m.pos !== m.to) m.pos = reduced || Math.abs(m.to - m.pos) < 0.002 ? m.to : m.pos + (m.to - m.pos) * Math.min(1, dt * 10);
      if (m.a !== m.aTo) m.a = reduced || Math.abs(m.aTo - m.a) < 0.01 ? m.aTo : m.a + (m.aTo - m.a) * Math.min(1, dt * 8);
      if (m.aTo === 0 && m.a === 0) V.mood = null;
    }
    ticks++;
    if (window.__TS_HOLD) { requestAnimationFrame(frame); return; }
    if (reduced && V.boot >= 3 && !resized && L && !drag && !V.bake.length && V.pos === V.to && V.peek === V.peekTo && !V.homing && !V.mood && t - V.bz.t > 1 && (ticks % 20)) { requestAnimationFrame(frame); return; }
    resized = false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var st = state(t);
    if (V.boot >= 3 && V.bake.length && D.open && !(drag && drag.moved) && t - bakedAt > 0.25 && !turning(t)) { Sc.prepare(st, V.bake.shift()); bakedAt = t; } // one face at a time, never while a finger is moving the row or a card is turning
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
  }
  function closeMood() { if (V.mood) V.mood.aTo = 0; }
  // The mood is given. The button answers at once; the cards are made in the pause after it (their ground, their faces,
  // where their gold lies), and only then does anything move, so that nothing stalls half way through.
  function confirmMood(mood) {
    var m = V.mood; if (!m || m.go) return; m.go = mood;
    requestAnimationFrame(function () { setTimeout(function () { openToday(mood); }, 0); }); // one frame, so the lit button is seen first
  }
  function openToday(mood) {
    compute(); // the day may have turned while the question was up
    S.opened = { key: D.ctx.key, half: D.half, mood: mood, part: D.ctx.part }; save(); compute();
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
      if (dir) { m.to = clamp(Math.round(m.to) + dir, 0, MOOD_ORDER.length - 1); e.preventDefault(); } else if (e.key === 'Enter') { confirmMood(MOOD_ORDER[Math.round(m.to)]); e.preventDefault(); } else if (e.key === 'Escape') closeMood();
      return;
    }
    if (V.peekTo === 1) { if (dir) { V.hour += dir * 0.5; e.preventDefault(); } else if (e.key === 'Escape') closeSky(); return; }
    if (dir && !/^(INPUT|BUTTON|TEXTAREA|SELECT)$/.test((document.activeElement || document.body).tagName)) { goTo(here() + dir); e.preventDefault(); }
  });

  /* ---------- gestures ---------- */
  function pos(e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function hitAt(p) { return Sc.hit(L, { pos: V.pos, peek: V.peekTo, mood: V.mood, moon: L && L.sk ? L.sk.moonLon : D.ctx.moonLon, planets: D.planets, bzOn: V.bz.on && !!D.bz, asp: !!D.sky }, p.x, p.y); }
  function leanTo(p) { // the light on the gold, and the lean of the card, follow the pointer
    V.tilt = clamp((p.x - L.cardX) / L.cardW * 0.7 + (p.y - L.cardY) / L.cardH * 0.3, -0.1, 1.1); V.tiltAt = clock;
    V.par = [clamp((p.x - L.cardX - L.cardW / 2) / (L.cardW / 2), -1, 1), clamp((p.y - L.cardY - L.cardH / 2) / (L.cardH / 2), -1, 1)]; V.parAt = clock;
  }
  canvas.addEventListener('pointerdown', function (e) {
    if (!L) return;
    var p = pos(e), z = hitAt(p), kind = V.mood ? 'mood' : z.zone === 'grab' ? 'peek' : V.peekTo === 1 ? 'scrub' : 'row';
    drag = { x: p.x, y: p.y, z: z, moved: false, dx: 0, dy: 0, kind: kind, peek0: V.peek, hour0: V.hour, pos0: V.pos, mpos0: V.mood ? V.mood.pos : 0, t: performance.now() };
    V.press = kind === 'row' && z.win === 0 && D.bz && z.px !== undefined ? { t: clock, x: z.px, y: z.py } : null; // a finger resting on the chart may be about to lift the leaf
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
    if (drag.kind === 'mood') { if (V.mood && L.mood) V.mood.pos = clamp(drag.mpos0 - drag.dx / L.mood.gap, -0.35, MOOD_ORDER.length - 0.65); }
    else if (drag.kind === 'peek') { if (V.hour === null) V.hour = hourNow(); V.homing = false; V.peek = clamp(drag.peek0 - drag.dy / (150 * L.u), 0, 1); }
    else if (drag.kind === 'scrub') { if (Math.abs(drag.dx) >= Math.abs(drag.dy) * 0.7) V.hour = drag.hour0 + drag.dx / L.winW * 12; }
    else if (Math.abs(drag.dx) > Math.abs(drag.dy) * 0.8) { V.pos = clamp(drag.pos0 - drag.dx / L.step, -0.3, 3.3); V.note = null; V.selSign = V.selEl = null; V.selSky = false; }
  });
  function endDrag(e) {
    if (!drag) return;
    var d = drag, quick = performance.now() - d.t < 320; drag = null; V.press = null; V.bz.hold = 0;
    if (e && e.pointerType && e.pointerType !== 'mouse') V.parAt = Math.min(V.parAt, clock - 1.2); // a finger lifted lets the card go
    if (d.fired) return;
    if (d.kind === 'mood') {
      var m = V.mood; if (!m) return;
      if (!d.moved) { tap(d.z); return; }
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
  canvas.addEventListener('pointercancel', function () { if (drag && drag.kind === 'peek') closeSky(); if (drag && drag.kind === 'row') V.to = Math.round(drag.pos0); if (drag && drag.kind === 'mood' && V.mood) V.mood.to = Math.round(V.mood.pos); drag = null; });
  function skipCeremony() { var f = V.flash; f.skip = clock; for (var i = 1; i < 4; i++) if (V.ign[i] !== null && V.ign[i] < 1e8 && V.ign[i] > clock + 0.08) V.ign[i] = clock + 0.08; } // nothing that makes the reader wait is forced on them
  function tap(z) {
    var m = V.mood;
    if (V.flash) { if (!V.flash.skip) skipCeremony(); return; }
    if (m) {
      if (m.go) return;
      if (z.zone === 'ok') confirmMood(MOOD_ORDER[clamp(Math.round(m.pos), 0, MOOD_ORDER.length - 1)]);
      else if (z.zone === 'cap') { if (z.index === Math.round(m.to)) confirmMood(MOOD_ORDER[z.index]); else m.to = z.index; }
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
    if (name === 'Me') { $('birth').value = S.birth || ''; $('btime').value = S.btime || ''; $('btz').value = S.btz === '' ? 'here' : String(S.btz); }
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
    var tv = /^\d{2}:\d{2}$/.test($('btime').value) ? $('btime').value : '', zv = $('btz').value || 'here', changed = v !== S.birth || tv !== S.btime || zv !== String(S.btz); S.birth = v; S.btime = tv; S.btz = zv; save(); compute(); sync();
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
    S.birth = ''; S.btime = ''; S.btz = 'here'; S.gender = ''; S.R = {}; S.opened = null; S.hintSwipe = S.hintPic = S.hintHold = false; save();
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
    st.pos = here(); st.ign = [null, null, null, null]; st.t0 = null; st.travel = 1; st.mood = null; st.flash = null; st.peek = 0; st.time = null; st.selSign = st.selEl = st.selPlanet = -1; st.selSky = false; st.selBz = null; st.kick = null; st.pulse = null; st.par = [0, 0]; st.rebuilt = null; st.bzAnim = { on: V.bz.on && here() === 0, k: 99, x: 0, y: 0, hold: 0 }; st.reduced = false; st.still = !alive; st.share = true; st.boot = 3; st.capA = 1; if (alive) st.sheen = (t - 1) / 3.6 * 1.3 - 0.15;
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
  if (!reduced && D.open) { V.ign[1] = V.ign[2] = V.ign[3] = 1e9; V.bake = [1, 2, 3]; }
  P.load(function () { resized = true; });
  sync();
  setInterval(function () { var was = D.open, key = D.ctx.key + D.ctx.part; compute(); if (was !== D.open || key !== D.ctx.key + D.ctx.part) sync(); else warm(); }, 15000);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(warm);
  requestAnimationFrame(frame);
  function drawAt(t, over) { var st = state(t); for (var k in over || {}) st[k] = over[k]; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); L = Sc.render(ctx, cw, ch, st); return true; }
  window.__TS2 = { drawAt: drawAt, S: S, V: V, D: D, compute: compute, sync: sync, openToday: openToday, askMood: askMood, goTo: goTo, openSky: openSky, closeSky: closeSky, layout: function () { return L; }, still: still, tap: tap, hitAt: hitAt, toggleBz: toggleBz, state: state };
})();
