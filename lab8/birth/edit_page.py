"""The page's part of the change: the hour and the city are asked after the date. Run once, after edit_engine.py and edit_scene.py."""
import pathlib, sys
path = sys.argv[1]
here = pathlib.Path(__file__).resolve().parent
s = open(path, encoding='utf-8').read()


def sub(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('expected %d, found %d: %s' % (count, n, old[:160]))
    s = s.replace(old, new)


# ---------- the controls ----------
sub(""".later { position: fixed; white-space: nowrap; width: max-content; left: 50%; transform: translateX(-50%); bottom: max(1.8vh, env(safe-area-inset-bottom)); min-height: 44px;""",
    """.foot { position: fixed; left: 0; right: 0; bottom: max(1.8vh, env(safe-area-inset-bottom)); display: flex; justify-content: center; pointer-events: none; }
.later { white-space: nowrap; pointer-events: auto; min-height: 44px;""")
sub(""".later:hover { color: var(--ivory); }
@media (max-height: 640px) { .later { bottom: env(safe-area-inset-bottom, 0); font-size: 12px; } }""",
    """.later[hidden] { display: none; }
.later.back { color: rgba(227, 194, 122, .68); }
.later:hover { color: var(--ivory); }
@media (max-height: 640px) { .foot { bottom: env(safe-area-inset-bottom, 0); } .later { font-size: 12px; } }
#cityWarm { position: absolute; left: -9999px; top: 0; width: 600px; opacity: 0; pointer-events: none; font: 600 16px "Cormorant Garamond", "Noto Serif SC", serif; }""")
sub("""  <button id="askLater" class="later" type="button"></button>
</div>""", """  <div class="foot">
    <button id="askPrev" class="later back" type="button" hidden></button>
    <button id="askLater" class="later" type="button"></button>
  </div>
</div>""")
sub("""<div id="fontwarm" aria-hidden="true">""", """<div id="cityWarm" aria-hidden="true"></div>
<div id="fontwarm" aria-hidden="true">""")

# ---------- the calendar: its wheel is lent to the clock ----------
sub("""    return [wheel(1900, today.getFullYear() - 1899, parts[0], false),
            wheel(1, 12, parts[1], true), wheel(1, days(parts[0], parts[1]), parts[2], true)];
  }""", """    var day = wheel(1, days(parts[0], parts[1]), parts[2], true); day.days = true;
    return [wheel(1900, today.getFullYear() - 1899, parts[0], false), wheel(1, 12, parts[1], true), day];
  }""")
sub("""    if (index === 2) return;
    // Rebase a wrapping day wheel before changing its circumference.
    var day = list[2],""", """    var day = list[2];
    if (index === 2 || !day.days) return; // the clock's three wheels do not depend on one another
    // Rebase a wrapping day wheel before changing its circumference.
    var""")
sub("""  root.TSCalendar = { create: create, value: value,""", """  root.TSCalendar = { create: create, wheel: wheel, value: value,""")
sub("""})(typeof window !== 'undefined' ? window : module.exports);

</script>
<script>
/* Today's Sign: state, the row of four cards,""", """})(typeof window !== 'undefined' ? window : module.exports);

</script>
<script>
""" + (here / 'birthplace.js').read_text(encoding='utf-8') + """
</script>
<script>
/* Today's Sign: state, the row of four cards,""")

# ---------- what is kept ----------
sub("""btz: 'here', gender: '', R: {}, opened: null, hintSwipe: false, hintPic: false, hintHold: false, hintBead: false, pair: null, pendingDiet: false }; // pair: { name, birth } of one other person, kept on this device only""",
    """btz: 'here', gender: '', R: {}, opened: null, hintSwipe: false, hintPic: false, hintHold: false, hintBead: false, pair: null, pendingDiet: false, askedHour: false }; // pair: { name, birth } of one other person, kept on this device only. btz: a city of birthplace.js; or, from before there were cities, 'here' or hours from Greenwich. askedHour: the hour of birth has been given or declined, and is not asked for again""")

# ---------- words ----------
sub("""    btime: ['Time of birth (optional: for the Moon and the hour pillar)', '出生时间（可以不填，用来定月亮和时柱）'], btz: ['Time zone you were born in', '出生地的时区'], tzHere: ['Same as where I am now', '和我现在所在的地方一样'],""",
    """    btime: ['Time of birth (optional: for the Moon, the hour pillar and the houses)', '出生时间（可以不填，用来定月亮、时柱和十二宫）'], btz: ['City of birth, or the nearest (for the rising sign)', '出生城市，没有就选最近的（用来定上升）'],
    tzHere: ['Not given: this device’s time zone', '不填，按这台设备的时区'], tzOnly: ['Only the time zone (no rising sign)', '只知道时区（没有上升）'],""")
sub("""guides all twelve houses. The Moon guides you when no major aspect falls within range. Without a birth time we use noon. After the draw""",
    """guides all twelve houses. The Moon guides you when no major aspect falls within range. Your hour and city of birth settle three things: where your Moon stood, your hour pillar, and your rising sign, from which your twelve houses are then counted. Without them the chart is an estimate for noon: the Moon may be up to half a sign off, there is no hour pillar, and the houses are counted from your Sun sign. After the draw""")
sub("""Times are clock time, not true solar time; planets are good to about a quarter of a degree; there is no rising sign, because that needs the place of birth. A tradition, not a science.'""",
    """The hour is the clock’s at your place of birth, with summer time taken off for the hour pillar; it is not true solar time. Planets are good to about a quarter of a degree. A tradition, not a science.'""")
sub("""没填出生时间时，本命盘按所选时区的正午估算。""",
    """出生的时辰和城市定三样：月亮的准确位置、八字的时柱、上升星座，十二宫就从上升数起。没填的话，本命盘按正午估算，月亮可能差出半个星座，没有时柱，十二宫改从太阳星座数。""")
sub("""时辰按钟表时间，没有换真太阳时；行星位置精确到四分之一度左右；没有上升星座，因为那需要出生地。这是传统说法""",
    """时辰按出生地的钟表时间，时柱已经减掉夏令时，没有换真太阳时；行星位置精确到四分之一度左右。这是传统说法""")

# ---------- the moment of birth ----------
sub("""  function birthJd() { var tm = /^(\\d{2}):(\\d{2})$/.exec(S.btime || ''), hour = tm ? +tm[1] + (+tm[2]) / 60 : null, tz = S.btz === 'here' || S.btz === '' || isNaN(+S.btz) ? -new Date(D.b[0], D.b[1] - 1, D.b[2], 12).getTimezoneOffset() / 60 : +S.btz; return E.jdn(D.b[0], D.b[1], D.b[2]) - 0.5 + ((hour === null ? 12 : hour) - tz) / 24; } // the moment of birth: the clock time given, in the time zone given; without a time, noon""",
    """  // The moment of birth: the clock time given, at the place given; without a time, noon. A city brings the history of its own clock, summer time included,
  // and its place on the Earth, from which comes the sign that was rising (asc). Hours from Greenwich, or 'here' (this device's zone), are from before there
  // were cities: they place the moment and give no rising sign. hour: as the clock showed it; plain: without summer time, as the hour pillar takes it.
  var Born = window.TSBirthplace;
  function birthMoment(b, btime, btz) {
    var tm = /^(\\d{2}):(\\d{2})$/.exec(btime || ''), hour = tm ? +tm[1] + (+tm[2]) / 60 : null, city = Born.city(btz), at = hour === null ? 12 : hour;
    var tz = city ? Born.offset(city, b[0], b[1], b[2], at) : btz === 'here' || btz === '' || isNaN(+btz) ? -new Date(b[0], b[1] - 1, b[2], 12).getTimezoneOffset() / 60 : +btz;
    var jd = E.jdn(b[0], b[1], b[2]) - 0.5 + (at - tz) / 24, less = city && hour !== null ? Born.summer(city, b[0], b[1], b[2], hour) : 0;
    return { jd: jd, hour: hour, plain: hour === null ? null : Math.max(0, hour - less), summer: less, asc: city && hour !== null ? E.ascendant(jd, city.lat, city.lon) : null };
  }
  function birthJd() { return birthMoment(D.b, S.btime, S.btz).jd; }""")
sub("""var nj = n.getTime() / 86400000 + 2440587.5, bj = D.b ? birthJd() : null;""", """var nj = n.getTime() / 86400000 + 2440587.5, born = D.b ? birthMoment(D.b, S.btime, S.btz) : null, bj = born ? born.jd : null; D.asc = born ? born.asc : null;""")
sub("""D.person = D.b ? E.person(D.b[0], D.b[1], D.b[2], D.planets) : null;""", """D.person = D.b ? E.person(D.b[0], D.b[1], D.b[2], D.planets, D.asc) : null;""")
sub("""energy: op.energy === undefined ? null : op.energy, natal: D.planets, system: 'mix',""", """energy: op.energy === undefined ? null : op.energy, natal: D.planets, asc: D.asc, system: 'mix',""")
sub("""      var tm = /^(\\d{2}):(\\d{2})$/.exec(S.btime || ''), hour = tm ? +tm[1] + (+tm[2]) / 60 : null;
      var pl = E.pillarsAt(bj, D.b[0], D.b[1], D.b[2], hour), lk""", """      var pl = E.pillarsAt(bj, D.b[0], D.b[1], D.b[2], born.plain), lk""")
sub("""      D.timed = hour !== null;""", """      D.timed = born.hour !== null;""")

# ---------- the houses, counted from the rising sign ----------
sub("""    D.house = D.person ? E.mod(c.moonSign - D.person.sunSign, 12) + 1 : 0;""", """    D.house = D.person ? E.mod(c.moonSign - D.person.houseSign, 12) + 1 : 0;""")
sub("""    var bday = c.key + '|' + (D.person ? D.person.key + '|' + bj : '');""", """    var bday = c.key + '|' + (D.person ? D.person.key + '|' + bj + '|' + D.person.houseSign : '');""")
sub("""hs = D.person ? E.HOUSES[D.house] : null;""", """hs = D.person ? E.houseSays(D.person, D.house) : null;""")
sub("""h = D.person ? E.mod(i - D.person.sunSign, 12) + 1 : 0, bz = [""", """h = D.person ? E.mod(i - D.person.houseSign, 12) + 1 : 0, bz = [""")
sub("""    if (D.person && i === D.person.sunSign) { bz.push('这是你的太阳星座。'); be.push('This is your Sun sign.'); }""",
    """    var up = !!D.person && D.person.ascLon !== null && i === D.person.houseSign, busy = i === D.ctx.moonSign || i === Math.floor(D.ctx.sunLon / 30); // busy: more is to be said of this sign, and there are two lines for all of it
    if (D.person && i === D.person.sunSign) { bz.push(up ? '这是你的太阳和上升星座。' : '这是你的太阳星座。'); be.push(up ? 'Your Sun and rising sign.' : 'This is your Sun sign.'); }
    else if (up) { bz.push('这是你的上升星座' + (busy ? '。' : '，十二宫从这里数起。')); be.push('This is your rising sign' + (busy ? '.' : ': your houses start here.')); }""")
sub("""lon0: D.person ? D.person.sunSign * 30 : 0,""", """lon0: D.person ? D.person.houseSign * 30 : 0,""")
sub("""  function beadHouseOf(sign) { return E.mod(sign - D.person.sunSign, 12) + 1; }""", """  function beadHouseOf(sign) { return E.mod(sign - D.person.houseSign, 12) + 1; }""")

# ---------- when something is still to be asked ----------
sub("""  function inviting() { return !V.ask && !V.mood && !window.__TS_ASK_OFF && (!D.person || S.pendingDiet); }""",
    """  // Whoever has given a birthday and no hour is asked for the hour, once. An answer ends it, and so does saying that it is not known.
  function hourWanted() { return !!D.person && !S.btime && !S.askedHour; }
  function nextAsk() { return !D.person ? 'birth' : hourWanted() ? 'time' : 'diet'; }
  function inviting() { return !V.ask && !V.mood && !window.__TS_ASK_OFF && (!D.person || S.pendingDiet || hourWanted()); }""")
sub("""    return !!(D.person && !S.pendingDiet && !D.open && !V.ask && !window.__TS_ASK_OFF);""", """    return !!(D.person && !S.pendingDiet && !hourWanted() && !D.open && !V.ask && !window.__TS_ASK_OFF);""")
sub("""      bz: Z() ? (S.pendingDiet ? '继续选择忌口。' : '填上生日，看你的行运。') : '',
      be: N() ? (S.pendingDiet ? 'Choose what to avoid.' : 'Enter your birthday to see your transits.') : '', hint: ''""",
    """      bz: Z() ? (hourWanted() ? '补上出生的时辰。' : S.pendingDiet ? '继续选择忌口。' : '填上生日，看你的行运。') : '',
      be: N() ? (hourWanted() ? 'Add the hour you were born.' : S.pendingDiet ? 'Choose what to avoid.' : 'Enter your birthday to see your transits.') : '', hint: ''""")
sub("""      return { kick: a.say.l1, hz: Z() ? (regular ? a.say.l2 : v.hz) : '',
        he: N() ? (regular ? a.say.l3 || a.say.l2 : v.he) : '',
        bz: regular ? v.hz : v.bz, be: regular ? v.he : v.be,
        hint: b && regular ? both('仅存本机', 'ON THIS DEVICE ONLY') : '' };""",
    """      return { kick: a.say.l1, hz: Z() ? (regular ? a.say.l2 : v.hz) : '',
        he: N() ? (regular ? a.say.l3 || a.say.l2 : v.he) : '',
        bz: regular ? v.hz : v.bz, be: regular ? v.he : v.be, live: a.step === 'time' && regular,
        hint: !b || !regular ? '' : a.step === 'time' ? both('城市就近选', 'THE NEAREST CITY WILL DO') : both('仅存本机', 'ON THIS DEVICE ONLY') };""")

# ---------- the question itself ----------
sub("""  /* ---------- birthday and diet on the first card ---------- */""", """  /* ---------- birthday, hour and diet on the first card ---------- */""")
sub("""      startAsk(D.person ? 'diet' : 'birth', ready);""", """      startAsk(nextAsk(), ready);""")
sub("""    startAsk(D.person ? 'diet' : 'birth', clock);
  });""", """    startAsk(nextAsk(), clock);
  });""")
sub("""  function startAsk(step, t) {
    clearNote(); drag = V.press = V.duty = null;
    V.to = V.pos = 0; V.par = [0, 0]; V.parAt = -9; stopReading();
    var birth = step === 'birth', on = reduced ? clock : t + .08;
    var a = V.ask = { step: step, opening: on > clock, say: { t0: on }, seal: { on: on, lit: on } };
    var ground = chartGround();
    if (birth) {
      a.drum = { on: on, list: Cal.create(now(), S.birth) };
      Ask.warm(ground, S.lang === 'en');
    } else {""",
    """  function startAsk(step, t, from) { // step: birth, time or diet. from: the step it was gone back from, to which "back" leads again
    clearNote(); drag = V.press = V.duty = null;
    V.to = V.pos = 0; V.par = [0, 0]; V.parAt = -9; stopReading();
    var on = reduced ? clock : t + .08;
    var a = V.ask = { step: step, from: from || null, opening: on > clock, say: { t0: on }, seal: { on: on, lit: on } };
    var ground = chartGround();
    if (step !== 'diet') warmCities();
    if (step === 'birth') {
      a.drum = { on: on, list: Cal.create(now(), S.birth) };
      Ask.warm(ground, S.lang === 'en');
    } else if (step === 'time') {
      a.drum = { on: on, clock: true, list: hourWheels() };
      Ask.warm(ground, S.lang === 'en', true);
    } else {""")
sub("""  function askText(a) {
    var birth = !!a.drum, zh = birth ? '你是哪天出生的？' : '有什么需要忌口的？';
    var en = birth ? 'When were you born?' : 'What shall I leave off your table?';
    a.say.l1 = birth ? both('生辰', 'BIRTH DATE') : both('饮食偏好', 'FOOD PREFERENCES'); a.say.l2 = Z() ? zh : en; a.say.l3 = Z() && N() ? en : '';
    if (birth) {
      a.drum.en = S.lang === 'en';
      a.drum.list[1].names = a.drum.en ? Cal.months : null;
    } else {""",
    """  // The hour and the city, on the calendar's own drum. Noon stands there first, as it did in the estimate, and a city chosen from the language and the clock of this device.
  var NOON = '12:00', DOUBLE = E.BRANCHES.map(function (b) { return b.zh; });
  function doubleHour(h) { return DOUBLE[E.mod(Math.floor((h + 1) / 2), 12)]; } // each of the twelve holds two hours of the clock, the first of them from eleven at night
  function hourWheels() {
    var tm = /^(\\d{2}):(\\d{2})$/.exec(S.btime || NOON), zone = '', i, city, heads = {};
    try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { /* an old browser */ }
    city = Cal.wheel(0, Born.list.length, Born.index(Born.city(S.btz) ? S.btz : Born.fallback(navigator.language, zone)), true);
    city.om = 4.2; city.size = 46; // the longest of the wheels: thrown, it runs on, so that no city is far
    for (i = 0; i < Born.list.length; i++) if (Born.list[i].group !== Born.list[E.mod(i - 1, Born.list.length)].group) heads[i] = true;
    city.first = heads;
    return [Cal.wheel(0, 24, +tm[1], true), Cal.wheel(0, 60, +tm[2], true), city];
  }
  function hourGiven(a) { // what the three wheels say as they stand
    var v = a.drum.list.map(Cal.value), time = two(v[0]) + ':' + two(v[1]), c = Born.list[v[2]], m = birthMoment(D.b, time, c.id);
    return { time: time, city: c, summer: m.summer, double: doubleHour(Math.floor(m.plain)), rising: m.asc === null ? null : E.SIGNS[Math.floor(m.asc / 30)] };
  }
  function warmCities() { // the names on the wheel are asked of the web font ahead of time, in the one weight they are set in
    var w = $('cityWarm'), k = S.lang === 'en' ? 'en' : 'zh';
    if (w.getAttribute('data-s') === k) return;
    w.setAttribute('data-s', k); w.textContent = Born.list.map(function (c) { return c[k]; }).join(' ') + (k === 'en' ? '' : DOUBLE.join('') + '时上升夏令已减');
  }
  function askText(a) {
    var birth = a.step === 'birth', hour = a.step === 'time';
    var zh = birth ? '你是哪天出生的？' : hour ? '几点出生，在哪座城市？' : '有什么需要忌口的？';
    var en = birth ? 'When were you born?' : hour ? 'At what hour, and in which city?' : 'What shall I leave off your table?';
    a.say.l1 = birth ? both('生辰', 'BIRTH DATE') : hour ? both('时辰', 'BIRTH HOUR') : both('饮食偏好', 'FOOD PREFERENCES'); a.say.l2 = Z() ? zh : en; a.say.l3 = Z() && N() ? en : '';
    if (birth) {
      a.drum.en = S.lang === 'en';
      a.drum.list[1].names = a.drum.en ? Cal.months : null;
    } else if (hour) {
      a.drum.en = S.lang === 'en';
      a.drum.list[0].side = Z() ? a.drum.list[0].sides || (a.drum.list[0].sides = Array.apply(null, { length: 24 }).map(function (x, h) { return doubleHour(h); })) : null;
      a.drum.list[2].names = Born.list.map(function (c) { return a.drum.en ? c.en : c.zh; });
      a.drum.list[2].face = SERIF_FACE; a.drum.list[2].latin = a.drum.en;
    } else {""")
sub("""  function updateAsk(a) {
    var zh, en, zNote, eNote;
    if (a.drum) {""",
    """  var SERIF_FACE = Sc.SERIF;
  function updateAsk(a) {
    var zh, en, zNote, eNote;
    if (a.step === 'time') {
      var g = hourGiven(a);
      if (g.time !== NOON) a.confirmDefault = false;
      // What the wheels give, said as they turn: the double-hour, and the sign that was rising.
      zh = g.double + '时' + (g.summer ? '（已减夏令时）' : '') + (g.rising ? ' · 上升' + g.rising.zh : '');
      en = g.rising ? g.rising.en + ' rising' : g.time + ', ' + g.city.en;
      zNote = '选最近的城市，再点月印。'; eNote = 'Choose the nearest city, then tap the seal.';
      if (a.confirmDefault) {
        zh = '是中午十二点、' + g.city.zh + '吗？'; en = 'Noon, in ' + g.city.en + '?';
        zNote = '没错的话，再点一次月印。不知道就点最下面。'; eNote = 'Tap the seal again if so. If you don’t know, say so below.';
      }
      $('askSeal').textContent = a.confirmDefault ? both(zh + zNote, en + ' ' + eNote) : both('确认时辰和城市', 'Confirm the hour and city');
    } else if (a.drum) {""")
sub("""    if (a.drum && choices.length === 3) a.drum.list.forEach(function (d, i) {
      choices[i].setAttribute('aria-valuemax', d.lo + d.n - 1);
      choices[i].setAttribute('aria-valuenow', Cal.value(d));
      choices[i].textContent = choices[i].getAttribute('aria-label') + ' ' + Cal.value(d);
    });""",
    """    if (a.drum && choices.length === 3) a.drum.list.forEach(function (d, i) {
      var v = Cal.value(d), c = a.step !== 'time' ? null : i === 2 ? Born.list[v] : null, said = c ? both(c.zh, c.en) : a.step === 'time' && i === 0 && Z() ? two(v) + ' ' + doubleHour(v) + '时' : a.step === 'time' ? two(v) : String(v);
      choices[i].setAttribute('aria-valuemax', d.lo + d.n - 1);
      choices[i].setAttribute('aria-valuenow', v);
      if (a.step === 'time') choices[i].setAttribute('aria-valuetext', said);
      choices[i].textContent = choices[i].getAttribute('aria-label') + ' ' + said;
    });""")
sub("""    if (!active) {
      $('askChoices').textContent = $('askSeal').textContent = '';
      return;
    }
    var box = $('askChoices'), birth = !!a.drum;""",
    """    $('askPrev').hidden = !active || a.step !== 'time'; // the hour has two ways out: back to the date, and "I don't know"
    if (!active) {
      $('askChoices').textContent = $('askSeal').textContent = '';
      return;
    }
    var box = $('askChoices'), wheels = !!a.drum, hour = a.step === 'time';""")
sub("""    if (!birth) $('askSeal').textContent = both('确认忌口', 'Confirm preferences');
    $('askLater').textContent = birth ? (D.person ? both('返回', 'Back') : both('稍后再说', 'Maybe later')) : both('修改生日', 'Change birthday');
    (birth ? a.drum.list : a.medals.list).forEach(function (item, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'sr';
      if (birth) {
        b.setAttribute('role', 'spinbutton'); b.setAttribute('aria-valuemin', item.lo);
        b.setAttribute('aria-label', both(['年', '月', '日'][i], ['Year', 'Month', 'Day'][i]));
        b.addEventListener('keydown', function (e) {
          var delta = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[e.key];
          if (delta) { e.preventDefault(); turnAsk(a, i, delta); }
        });""",
    """    if (!wheels) $('askSeal').textContent = both('确认忌口', 'Confirm preferences');
    $('askLater').textContent = hour ? both('不知道时辰', 'I don’t know the time') : wheels ? (D.person ? both('返回', 'Back') : both('稍后再说', 'Maybe later')) : both('修改生日', 'Change birthday');
    $('askPrev').textContent = '‹ ' + (Z() ? '生日' : 'Birthday'); $('askPrev').setAttribute('aria-label', both('修改生日', 'Change birthday'));
    (wheels ? a.drum.list : a.medals.list).forEach(function (item, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'sr';
      if (wheels) {
        b.setAttribute('role', 'spinbutton'); b.setAttribute('aria-valuemin', item.lo);
        b.setAttribute('aria-label', hour ? both(['时', '分', '出生城市'][i], ['Hour', 'Minute', 'City of birth'][i]) : both(['年', '月', '日'][i], ['Year', 'Month', 'Day'][i]));
        b.addEventListener('keydown', function (e) {
          var delta = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[e.key];
          if (delta && item.first && Math.abs(delta) > 1) delta = nextHead(item, delta); // a page of the cities is a part of the world
          if (delta) { e.preventDefault(); turnAsk(a, i, delta); }
        });""")
sub("""  function turnAsk(a, i, delta) {""",
    """  function nextHead(d, way) { // how far to the first city of the next part of the world, or of the one before
    var v = Cal.value(d), k = 0, step = way > 0 ? 1 : -1;
    do k += step; while (!d.first[E.mod(v + k, d.n)] && Math.abs(k) < d.n);
    return k;
  }
  function turnAsk(a, i, delta) {""")
sub("""  function showTransits() {
    V.ask = V.duty = null;
    V.pos = V.to = 0;
    stopReading();
    V.transitAt = clock;
    V.multiplayerUntil = clock + 2.9;
    queueFlight(V.multiplayerUntil);""",
    """  function showTransits() {
    var first = !V.ask || V.ask.step === 'diet'; // the notice belongs to the first visit; one who only came back to add the hour has had it
    V.ask = V.duty = null;
    V.pos = V.to = 0;
    stopReading();
    V.transitAt = clock;
    V.multiplayerUntil = first ? clock + 2.9 : null;
    queueFlight(first ? V.multiplayerUntil : clock + (reduced ? 0 : Ask.REST) + .6);""")
sub("""  function finishAsk(a) {
    drag = null;
    if (a.drum) { V.ask = null; V.t0 = null; sync(); return; }
    S.pendingDiet = false; save();
    if (reduced) { showTransits(); return; }
    a.say.out = a.seal.go = a.seal.off = a.closing = a.medals.off = clock;
    V.castAt = clock + Ask.SHUT;
    sync();
  }
  function sealAsk() {
    var a = V.ask;
    if (!asking() || a.opening || a.cast || a.closing || drag || V.sheet) return;
    if (!a.drum) { finishAsk(a); return; }""",
    """  function finishAsk(a) {
    drag = null;
    if (a.step === 'birth') { V.ask = null; V.t0 = null; sync(); return; }
    if (a.step === 'diet') { S.pendingDiet = false; save(); }
    if (D.open) { V.ask = null; sync(); return; } // the cards of the day are turned already, and nothing has changed them: back to them
    if (reduced) { showTransits(); return; }
    a.say.out = a.seal.go = a.seal.off = a.closing = clock;
    if (a.medals) a.medals.off = clock; else a.drum.off = clock;
    V.castAt = clock + Ask.SHUT;
    sync();
  }
  // Another moment of birth is another chart: what was turned for the old one is turned face down.
  function dropCards() {
    drawVersion++; S.opened = null; V.bake = []; V.why = {}; V.ign[1] = V.ign[2] = V.ign[3] = null; V.bead.pending = null;
  }
  function skipHour() { // they do not know it: the chart stays the estimate for noon, and they are not asked again
    var a = V.ask;
    if (!asking() || a.step !== 'time' || a.opening || a.cast || a.closing || drag || V.sheet) return;
    if (S.btime) { S.btime = ''; dropCards(); }
    S.askedHour = true; save(); compute(); buzz(6);
    if (S.pendingDiet) startAsk('diet', clock); else finishAsk(a);
  }
  function sealAsk() {
    var a = V.ask;
    if (!asking() || a.opening || a.cast || a.closing || drag || V.sheet) return;
    if (!a.drum) { finishAsk(a); return; }
    if (a.step === 'time') {
      var g = hourGiven(a);
      if (!S.btime && g.time === NOON && !a.confirmDefault) { // nobody has touched the hour: is it so, or was it passed over?
        a.confirmDefault = true; updateAsk(a); return;
      }
      if (S.pendingDiet) Ask.warmMedals(chartGround());
      a.say.out = a.seal.go = clock; buzz(12);
      a.cast = { time: g.time, city: g.city.id, T: reduced ? clock : performance.now() / 1000 + Ask.GATHER };
      if (reduced) castAsk(a);
      return;
    }""")
sub("""    P.plate(el); Ask.warmMedals(el);
    a.say.out""", """    P.plate(el); Ask.warm(el, S.lang === 'en', true);
    a.say.out""")
sub("""  function castAsk(a) {
    S.birth = a.cast.birth; S.pendingDiet = true; S.opened = null;
    save(); compute();
    V.t0 = null; V.travel = 1; V.kinds[0] = 5;
    V.rebuilt = reduced ? null : clock;
    startAsk('diet', clock);
  }""",
    """  function castAsk(a) {
    var c = a.cast, hour = a.step === 'time';
    if (hour) { S.btime = c.time; S.btz = c.city; S.askedHour = true; }
    else { S.birth = c.birth; S.pendingDiet = true; S.askedHour = false; }
    dropCards();
    save(); compute();
    V.t0 = null; V.travel = 1; V.kinds[0] = 5;
    V.rebuilt = reduced ? null : clock;
    if (!hour) startAsk('time', clock);
    else if (S.pendingDiet) startAsk('diet', clock);
    else if (reduced) showTransits();
    else { // come back only to add the hour: the chart is seen for a moment as it now is, and goes on to today
      a.cast = null; a.drum.off = a.seal.off = a.say.out = clock - 9; a.closing = clock + .7;
      V.castAt = a.closing + Ask.SHUT;
      sync();
    }
  }""")
sub("""    if (!D.person) finishAsk(a);
    else startAsk(a.drum ? 'diet' : 'birth', clock);
  }
  $('askLater').addEventListener('click', askBack);""",
    """    if (a.step !== 'birth') startAsk('birth', clock, a.step);
    else if (!D.person) finishAsk(a);
    else startAsk(a.from || nextAsk(), clock);
  }
  $('askLater').addEventListener('click', function () { if (V.ask && V.ask.step === 'time') skipHour(); else askBack(); });
  $('askPrev').addEventListener('click', askBack);""")

# ---------- a long wheel is thrown further ----------
sub("""g.speed = clamp((next - g.prev) * 1000 / (ms - g.at), -36, 36);""", """g.speed = clamp((next - g.prev) * 1000 / (ms - g.at), d.om ? -84 : -36, d.om ? 84 : 36);""")
sub("""      Cal.move(a.drum.list, i, d.p + v * 0.085, clock, d.p, v); updateAsk(a);""", """      Cal.move(a.drum.list, i, d.p + v * 0.935 / (d.om || 11), clock, d.p, v); updateAsk(a); // it stops where its own speed would carry it""")

# ---------- settings ----------
sub("""    V.ask = null; S.pendingDiet = false;
    var tv""", """    V.ask = null; S.pendingDiet = false; S.askedHour = true; // the hour stood in the sheet: left empty there, it is not known
    var tv""")
sub("""    if (!$('btz').options.length || $('btz').getAttribute('data-l') !== String(ui())) { var zsel = $('btz'), keep = zsel.value || String(S.btz); zsel.textContent = ''; zsel.setAttribute('data-l', String(ui())); [['here', tr('tzHere')]].concat([-10,""",
    """    if (!$('btz').options.length || $('btz').getAttribute('data-l') !== String(ui())) { // the cities by part of the world, then the plain time zones there were before
      var zsel = $('btz'), keep = zsel.value || String(S.btz); zsel.textContent = ''; zsel.setAttribute('data-l', String(ui()));
      var option = function (box, value, text) { var op = document.createElement('option'); op.value = value; op.textContent = text; box.appendChild(op); }, heading = function (text) { var g = document.createElement('optgroup'); g.label = text; zsel.appendChild(g); return g; };
      option(zsel, 'here', tr('tzHere'));
      Born.groups.forEach(function (g) { var box = heading(ui() ? g.zh : g.en); g.cities.forEach(function (c) { option(box, c.id, ui() ? c.zh : c.en); }); });
      var zones = heading(tr('tzOnly')); [-10,""")
sub("""[String(h)] || '')]; })).forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; zsel.appendChild(op); }); zsel.value = keep; if (!zsel.value) zsel.value = 'here'; }""",
    """[String(h)] || '')]; }).forEach(function (o) { option(zones, o[0], o[1]); });
      zsel.value = keep; if (!zsel.value) zsel.value = 'here';
    }""")
sub("""    S.pair = null; S.pendingDiet = false; delete S.beadSelf;""", """    S.pair = null; S.pendingDiet = S.askedHour = false; delete S.beadSelf;""")

open(path, 'w', encoding='utf-8').write(s)
print('page: ok')
