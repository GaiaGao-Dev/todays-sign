// Run: node test/engine.test.js
const E = require('../src/engine.js');
let fails = 0, passes = 0;
function ok(cond, msg) { if (cond) passes++; else { fails++; console.log('FAIL  ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + '  (got ' + a + ', want ' + b + ')'); }
const pz = (p) => E.pillarZh(p);

// --- sexagenary day pillars against known anchors
eq(pz(E.dayPillar(2000, 1, 1)), '戊午', 'day pillar 2000-01-01');
eq(pz(E.dayPillar(1949, 10, 1)), '甲子', 'day pillar 1949-10-01');
eq(pz(E.dayPillar(1995, 6, 15)), '丁丑', 'day pillar 1995-06-15');
eq(pz(E.dayPillar(2026, 11, 10)), '戊子', 'day pillar 2026-11-10');
eq(pz(E.dayPillar(2026, 11, 12)), '庚寅', 'day pillar 2026-11-12');

// --- natal pillars
let np = E.natalPillars(1995, 6, 15);
eq(pz(np.year) + pz(np.month) + pz(np.day), '乙亥壬午丁丑', 'natal pillars 1995-06-15');
np = E.natalPillars(1990, 6, 15);
eq(pz(np.year) + pz(np.month), '庚午壬午', 'natal year/month 1990-06-15');
np = E.natalPillars(2024, 1, 20); // before Start of Spring: still the Rabbit year, Ox month
eq(pz(np.year) + pz(np.month), '癸卯乙丑', 'natal year/month 2024-01-20');
np = E.natalPillars(2024, 2, 10); // after Start of Spring: Dragon year, Tiger month
eq(pz(np.year) + pz(np.month), '甲辰丙寅', 'natal year/month 2024-02-10');

// --- ten gods
eq(E.tenGod(9, 4), 'zhengguan', '癸 sees 戊 as Direct Officer');
eq(E.tenGod(9, 8), 'jiecai', '癸 sees 壬 as Rob Wealth');
eq(E.tenGod(0, 2), 'shishen', '甲 sees 丙 as Eating God');
eq(E.tenGod(0, 6), 'qisha', '甲 sees 庚 as Seven Killings');
eq(E.tenGod(3, 0), 'zhengyin', '丁 sees 甲 as Direct Resource');
eq(E.tenGod(4, 9), 'zhengcai', '戊 sees 癸 as Direct Wealth');

// --- sky
const jdOf = (iso) => new Date(iso).getTime() / 86400000 + 2440587.5;
ok(Math.abs(E.sunLon(2451545.0) - 280.37) < 0.1, 'Sun longitude at J2000 ~280.37, got ' + E.sunLon(2451545.0).toFixed(3));
ok(Math.abs(E.moonLon(2451545.0) - 223.32) < 0.5, 'Moon longitude at J2000 ~223.3, got ' + E.moonLon(2451545.0).toFixed(3));
let jd = jdOf('2026-08-12T17:46:00Z'); // total solar eclipse: Sun and Moon share a longitude
let el = E.mod(E.moonLon(jd) - E.sunLon(jd) + 180, 360) - 180;
ok(Math.abs(el) < 0.6, 'elongation at the 2026-08-12 eclipse ~0, got ' + el.toFixed(3));
jd = jdOf('2024-04-08T18:18:00Z'); // total solar eclipse
el = E.mod(E.moonLon(jd) - E.sunLon(jd) + 180, 360) - 180;
ok(Math.abs(el) < 0.6, 'elongation at the 2024-04-08 eclipse ~0, got ' + el.toFixed(3));
jd = jdOf('2025-03-20T09:01:00Z'); // March equinox 2025
ok(Math.min(E.sunLon(jd), 360 - E.sunLon(jd)) < 0.05, 'Sun at 0 Aries on the 2025 equinox, got ' + E.sunLon(jd).toFixed(4));
eq(E.SIGNS[E.person(1995, 6, 15).sunSign].en, 'Gemini', 'Sun sign 1995-06-15');
eq(E.SIGNS[E.person(1995, 3, 30).sunSign].en, 'Aries', 'Sun sign 1995-03-30');
eq(E.SIGNS[E.person(1998, 8, 15).sunSign].en, 'Leo', 'Sun sign 1998-08-15');

// --- decade luck
const ctxNow = E.context(new Date(2026, 10, 12, 22, 30));
let dec = E.decade(E.person(1995, 6, 15), 'f', ctxNow); // yin year, female: runs forward from 壬午, starting at the next term (Minor Heat, 7 July)
eq(pz(dec.pillar), '乙酉', 'decade for 1995-06-15 female in Nov 2026');
ok(dec.forward === true && dec.startAge > 7.1 && dec.startAge < 7.7, 'decade start age ~7.4, got ' + dec.startAge.toFixed(2));
dec = E.decade(E.person(1990, 6, 15), 'm', ctxNow);
eq(pz(dec.pillar), '乙酉', 'decade for 1990-06-15 male in Nov 2026');
dec = E.decade(E.person(1990, 6, 15), 'f', ctxNow); // yang year, female: runs backward from 壬午
ok(dec.forward === false, 'yang-year female runs backward');
eq(E.decade(E.person(1995, 6, 15), '', ctxNow), null, 'no gender, no decade');

// --- the ten planets, against an independent ephemeris (PyEphem: geocentric longitude along the ecliptic of date)
const REF = [[2451545.0, [280.379, 223.328, 271.899, 241.574, 327.971, 25.256, 40.397, 314.818, 303.202, 251.463]], [2449883.5208, [83.478, 289.844, 70.005, 65.286, 159.852, 248.817, 354.371, 299.828, 294.97, 238.548]], [2433282.5, [280.012, 61.416, 299.454, 316.985, 182.211, 306.511, 169.436, 92.678, 197.268, 137.795]], [2461377.25, [250.569, 178.877, 234.61, 209.017, 152.571, 146.848, 7.988, 63.382, 1.639, 303.594]], [2466000.5, [127.702, 247.576, 110.0, 141.156, 59.699, 154.478, 175.977, 119.622, 33.615, 324.909]]];
const TOL = { sun: 0.03, moon: 0.06, mercury: 0.05, venus: 0.05, mars: 0.08, jupiter: 0.25, saturn: 0.3, uranus: 0.08, neptune: 0.05, pluto: 0.05 };
REF.forEach(([jd, row]) => { const got = E.planets(jd); got.forEach((pl, i) => { const d = Math.abs(((pl.lon - row[i] + 540) % 360) - 180); ok(d < TOL[pl.name], pl.name + ' at JD ' + jd + ': ' + pl.lon.toFixed(3) + ' against ' + row[i] + ' (off by ' + d.toFixed(3) + ')'); }); });
eq(E.planets(2451545.0).map((p) => p.name).join(' '), 'sun moon mercury venus mars jupiter saturn uranus neptune pluto', 'ten bodies, in order');
ok(E.planets(2451545.0)[6].retro === true && E.planets(2451545.0)[4].retro === false, 'Saturn was retrograde and Mars direct on 1 Jan 2000');
ok(E.planets(2451545.0).every((p) => p.sign === Math.floor(p.lon / 30)), 'each planet carries its sign');

// --- the four pillars at an exact moment
const at = (y, m, d, h, min, tz) => { const jd = E.jdn(y, m, d) - 0.5 + (h + min / 60 - tz) / 24; return [jd, E.pillarsAt(jd, y, m, d, h + min / 60)]; };
const four = (P) => [P.year, P.month, P.day, P.hour].map((x) => (x ? pz(x) : '--')).join(' ');
eq(four(at(2000, 1, 1, 12, 0, 8)[1]), '己卯 丙子 戊午 戊午', 'four pillars, noon on 1 Jan 2000 in Beijing');
eq(four(at(2024, 2, 4, 16, 0, 8)[1]), '癸卯 乙丑 戊戌 庚申', 'half an hour before Start of Spring 2024 (16:27 in Beijing): still the old year');
eq(four(at(2024, 2, 4, 17, 0, 8)[1]), '甲辰 丙寅 戊戌 辛酉', 'half an hour after it: the new year and the Tiger month');
eq(four(at(1990, 6, 15, 22, 30, 8)[1]), '庚午 壬午 辛亥 己亥', 'a late evening birth');
eq(four(at(1990, 6, 15, 23, 30, 8)[1]), '庚午 壬午 辛亥 庚子', 'after 23:00 the day stays, and the hour takes its stem from the day to come');
eq(pz(E.pillarsAt(E.jdn(1995, 6, 15), 1995, 6, 15, null).day) + (E.pillarsAt(E.jdn(1995, 6, 15), 1995, 6, 15, null).hour === null ? ' no hour' : ''), '丁丑 no hour', 'no time of birth, no hour pillar');
// --- the ten-year pillars
let [bj, bp] = at(1995, 6, 15, 8, 30, 8), lk = E.luck(bp, 'f', bj, 1995);
ok(lk.forward === true && lk.list.length === 8, 'yin year, female: eight pillars running forward');
eq(lk.list.slice(0, 4).map((l) => pz(l.pillar)).join(' '), '癸未 甲申 乙酉 丙戌', 'they run on from the month pillar 壬午');
ok(lk.startAge > 7.2 && lk.startAge < 7.6 && lk.list[0].year === 2002 && lk.list[2].year === 2022, 'the first begins about seven and a half years in (2002), got ' + lk.startAge.toFixed(2) + ' / ' + lk.list[0].year);
eq(E.luck(bp, 'm', bj, 1995).list[0] && pz(E.luck(bp, 'm', bj, 1995).list[0].pillar), '辛巳', 'the same birth for a man runs backward');
eq(E.luck(bp, '', bj, 1995), null, 'no sex given, no ten-year pillars');
eq(pz(E.yearPillar(E.jdn(2026, 12, 2), 2026, 12)), '丙午', '2026 is a 丙午 year');
eq(pz(E.yearPillar(E.jdn(2027, 1, 20), 2027, 1)), '丙午', 'and still is on 20 Jan 2027, before Start of Spring');

// --- context: the day turns at 4am, parts of the day
eq(E.context(new Date(2026, 10, 13, 1, 30)).key, '2026-11-12', '1:30am belongs to the previous card day');
eq(E.context(new Date(2026, 10, 13, 1, 30)).part, 'late', '1:30am is late night');
eq(E.context(new Date(2026, 10, 13, 9, 0)).part, 'morning', '9am is morning');
eq(E.context(new Date(2026, 10, 13, 19, 0)).part, 'dinner', '7pm is evening');
eq(E.PHASES[ctxNow.phase].en, 'waxing crescent', 'Moon phase on 2026-11-12');

// --- the worked example: 癸 day master on 戊子
let c = E.drawCard({ y: 2000, m: 1, d: 6, gender: 'f', mood: 'calm', system: 'bazi' }, new Date(2026, 10, 10, 19, 0)); // 2000-01-06 is a 癸亥 day
eq(c.attrs.tenGod, 'zhengguan', 'example: ten god');
eq(c.attrs.flavor, 'salty', 'example: eat salty (Rat branch is Water, home ground)');
eq(c.attrs.luckyEl, 'metal', 'example: lucky element is Metal (bridges Earth and Water)');
ok(c.picks.go && c.picks.eat && c.picks.drink, 'example: three picks');

// --- rules
const base = { y: 1995, m: 3, d: 30, gender: 'f', mood: 'great', system: 'bazi' };
const evening = new Date(2026, 10, 12, 20, 0), morning = new Date(2026, 10, 12, 9, 0), late = new Date(2026, 10, 12, 23, 30);
const hasAlc = (card) => ['eat', 'drink'].some((k) => card.picks[k] && card.picks[k].has.indexOf('alcohol') >= 0) || !!(card.picks.go && card.picks.go.bar);
let same = true, alcMorning = false, alcMinor = false, alcLow = false, alcChoice = false, missing = [], blockedHit = [];
const systems = ['bazi', 'west', 'mix'], wheres = ['anywhere', 'venue'], parts = Object.keys(E.DAYPARTS), moods = Object.keys(E.MOODS);
const births = [[1995, 3, 30], [2000, 1, 6], [1988, 7, 4], [1979, 12, 25], [2004, 2, 29], [1999, 9, 9], [1992, 5, 17], [2010, 6, 1], [1966, 1, 1], [1985, 10, 31]];
const restrictionSets = [{}, { vegan: true }, { vegetarian: true, gluten: true }, { pork: true, alcohol: true }, { seafood: true, nuts: true, dairy: true }, { spicy: true }, { vegan: true, gluten: true, nuts: true, spicy: true, alcohol: true }];
let n = 0, alcAllowedSeen = 0;
for (const sys of systems) for (const wh of wheres) for (const part of parts) for (const mood of moods) for (const b of births) for (const R of restrictionSets) {
  const inp = { y: b[0], m: b[1], d: b[2], gender: n % 2 ? 'f' : 'm', mood, system: sys, where: wh, part, restrictions: R };
  const c1 = E.drawCard(inp, evening), c2 = E.drawCard(inp, evening);
  n++;
  ['go', 'eat', 'drink'].forEach((k) => { if ((c1.picks[k] && c1.picks[k].id) !== (c2.picks[k] && c2.picks[k].id)) same = false; });
  if (!c1.picks.eat || !c1.picks.drink || (wh === 'anywhere' && !c1.picks.go)) missing.push([sys, wh, part, mood, b.join('-'), JSON.stringify(R)].join(' '));
  ['eat', 'drink'].forEach((k) => { if (c1.picks[k] && E.blocked(c1.picks[k], R)) blockedHit.push(c1.picks[k].id); });
  const alc = hasAlc(c1);
  if (alc && part !== 'dinner' && part !== 'late') alcMorning = true;
  if (alc && c1.age < 21) alcMinor = true;
  if (alc && mood === 'low') alcLow = true;
  if (alc && R.alcohol) alcChoice = true;
  if (alc) alcAllowedSeen++;
  const w = E.words(c1, 'en'), z = E.words(c1, 'zh');
  if (!w.identity || !w.today || !w.because || !w.rows.length || !z.because || /undefined|NaN/.test(JSON.stringify(w) + JSON.stringify(z))) missing.push('words ' + sys + ' ' + part);
}
ok(same, 'same inputs give the same card');
eq(missing.length, 0, 'every combination yields a full card; first gaps: ' + missing.slice(0, 5).join(' || '));
eq(blockedHit.length, 0, 'no pick violates a dietary restriction: ' + blockedHit.slice(0, 5).join(','));
ok(!alcMorning, 'no alcohol before evening');
ok(!alcMinor, 'no alcohol under 21');
ok(!alcLow, 'no alcohol when the mood is low');
ok(!alcChoice, 'no alcohol when the person opted out');
ok(alcAllowedSeen > 50, 'alcohol does appear when allowed (' + alcAllowedSeen + ' of ' + n + ' cards)');

// --- variety: across people on one evening, and across days for one person
const names = (card) => ['go', 'eat', 'drink'].map((k) => card.picks[k] ? card.picks[k].id : '-').join(' / ');
let seen = { go: {}, eat: {}, drink: {} };
for (let i = 0; i < 60; i++) {
  const cc = E.drawCard({ y: 1996, m: 1, d: 1, gender: 'f', mood: 'great', system: 'bazi' }, new Date(2026, 10, 1 + i, 20, 0));
  ['go', 'eat', 'drink'].forEach((k) => { seen[k][cc.picks[k].id] = 1; });
}
ok(Object.keys(seen.go).length >= 8, 'one person, 60 evenings: at least 8 different things to do (' + Object.keys(seen.go).length + ')');
ok(Object.keys(seen.eat).length >= 8, 'one person, 60 evenings: at least 8 different dinners (' + Object.keys(seen.eat).length + ')');
ok(Object.keys(seen.drink).length >= 6, 'one person, 60 evenings: at least 6 different drinks (' + Object.keys(seen.drink).length + ')');

// --- a tired, low evening leans to staying in; daytime never does
let stay = 0, total = 0;
for (const b of births) for (let dday = 1; dday <= 20; dday++) {
  const cc = E.drawCard({ y: b[0], m: b[1], d: b[2], gender: 'f', mood: 'low', system: 'bazi' }, new Date(2026, 10, dday, 21, 0));
  total++; if (cc.picks.go.kind === 'stay') stay++;
  const dd = E.drawCard({ y: b[0], m: b[1], d: b[2], gender: 'f', mood: 'low', system: 'bazi' }, new Date(2026, 10, dday, 13, 0));
  ok(dd.picks.go.kind !== 'stay', 'no stay-in card at midday');
}
ok(stay / total > 0.3, 'low evenings often say stay in (' + stay + '/' + total + ')');

// --- mix: the Moon's house chooses the outing, the five elements choose colour and flavour
{
  const hs = {}; let leverOk = true, flavOk = true, colOk = true, stayN = 0, cnt = 0;
  for (const b of births) for (let dday = 1; dday <= 28; dday++) for (const hr of [10, 20]) {
    const cc = E.drawCard({ y: b[0], m: b[1], d: b[2], gender: 'f', mood: 'great', system: 'mix' }, new Date(2026, 10, dday, hr, 0));
    const bz = E.drawCard({ y: b[0], m: b[1], d: b[2], gender: 'f', mood: 'great', system: 'bazi' }, new Date(2026, 10, dday, hr, 0));
    const ws = E.drawCard({ y: b[0], m: b[1], d: b[2], gender: 'f', mood: 'great', system: 'west' }, new Date(2026, 10, dday, hr, 0));
    cnt++; hs[cc.attrs.house] = 1;
    if (cc.attrs.house !== ws.attrs.house || cc.attrs.luckyEl !== bz.attrs.luckyEl || cc.attrs.flavor !== bz.attrs.flavor) leverOk = false;
    if (!cc.picks.go.styles.some((s) => E.HOUSES[cc.attrs.house].styles.indexOf(s) >= 0)) leverOk = false;
    if (cc.picks.eat.flavor.indexOf(cc.attrs.flavor) < 0) flavOk = false;
    if (cc.picks.drink.color.indexOf(cc.attrs.luckyTag) < 0) colOk = false;
    if (cc.picks.go.kind === 'stay' && !(hr === 20 && (cc.attrs.house === 4 || cc.attrs.house === 12))) stayN++;
    const w = E.words(cc, 'zh');
    if (!w.reasons || !w.reasons.go || !w.reasons.eat || !w.reasons.drink || !w.todayEl) leverOk = false;
  }
  ok(leverOk, 'mix: house from the zodiac, colour and flavour from the five elements, outing matches the house');
  ok(flavOk, 'mix: the dish carries the day flavour');
  ok(colOk, 'mix: the drink carries the lucky colour');
  eq(Object.keys(hs).length, 12, 'mix: a month walks the Moon through all twelve houses');
  eq(stayN, 0, 'mix: in a great mood, staying in only comes up on evenings when the Moon is in the house of home or retreat (' + stayN + '/' + cnt + ')');
  let seenGo = {};
  for (let i = 0; i < 60; i++) seenGo[E.drawCard({ y: 1996, m: 1, d: 1, gender: 'f', mood: 'great', system: 'mix' }, new Date(2026, 10, 1 + i, 20, 0)).picks.go.id] = 1;
  ok(Object.keys(seenGo).length >= 8, 'mix: one person, 60 evenings, at least 8 different outings (' + Object.keys(seenGo).length + ')');
}

// --- table card
const table = { members: [{ name: 'Mia', y: 1996, m: 4, d: 2 }, { name: 'Jay', y: 1994, m: 11, d: 20 }, { name: 'Ana', y: 1998, m: 7, d: 9 }, { name: 'Leo', y: 1997, m: 1, d: 15 }], mood: 'celebrating', system: 'bazi' };
let t = E.drawTable(table, evening), tw = E.words(t, 'en'), tz = E.words(t, 'zh');
ok(t.picks.go && t.picks.eat && t.picks.drink, 'table card has three picks');
eq(tw.roles.length, 4, 'table card names a role for everyone');
ok(!/undefined|NaN/.test(JSON.stringify(tw) + JSON.stringify(tz)), 'table words are complete');
t = E.drawTable(Object.assign({}, table, { members: table.members.concat([{ name: 'Kid', y: 2008, m: 5, d: 5 }]) }), evening);
ok(!hasAlc(t), 'a minor at the table removes alcohol for the round');
eq(t.noAlcohol, 'age', 'and the card says why');
for (const sys of systems) for (const part of parts) for (const wh of wheres) {
  const tt = E.drawTable(Object.assign({}, table, { system: sys, part, where: wh }), evening);
  ok(tt.picks.eat && tt.picks.drink, 'table card complete: ' + sys + ' ' + part + ' ' + wh);
}

// --- print a few cards to read
function show(label, card) {
  const w = E.words(card, 'en'), z = E.words(card, 'zh');
  console.log('\n— ' + label + ' —');
  console.log(w.identity + (w.chapter ? '\n' + w.chapter : '') + '\n' + w.today + '\n' + w.luckyLabel + ': ' + w.lucky.name + ' (' + w.lucky.el + ') ' + w.lucky.why);
  w.rows.forEach((r) => console.log('  ' + r.label.toUpperCase() + ': ' + r.title + (r.note ? ' — ' + r.note : '')));
  console.log(w.because);
  if (w.roles) console.log(w.roles.map((r) => r.name + ' ' + r.text).join('; '));
  console.log(z.identity + ' | ' + (z.chapter || '') + ' | ' + z.today + ' | ' + z.lucky.name + ' ' + z.lucky.why);
  z.rows.forEach((r) => console.log('  ' + r.label + '：' + r.title + (r.note ? '，' + r.note : '')));
  console.log(z.because);
}
const me = { y: 2000, m: 1, d: 6, gender: 'f', mood: 'great', system: 'bazi' };
show('bazi, morning', E.drawCard(me, morning));
show('bazi, evening', E.drawCard(me, evening));
show('bazi, late, low mood', E.drawCard(Object.assign({}, me, { mood: 'low' }), late));
show('west, evening', E.drawCard(Object.assign({}, me, { system: 'west' }), evening));
show('mix, morning', E.drawCard(Object.assign({}, me, { system: 'mix' }), morning));
show('mix, evening', E.drawCard(Object.assign({}, me, { system: 'mix' }), evening));
show('venue, evening', E.drawCard(Object.assign({}, me, { where: 'venue' }), evening));
show('table, evening', E.drawTable(table, evening));

// --- the sky of the day: two planets at an angle that counts
{
  const noonUT = (y, m, d) => Date.UTC(y, m - 1, d, 12) / 86400000 + 2440587.5;
  const has = (jd, a, b, type) => E.skyAspects(jd).find((x) => x.a === a && x.b === b && x.type === type);
  // dates on which the sky is known to have held these, to well under a degree
  [[2020, 12, 21, 'jupiter', 'saturn', 'conjunction', 'the great conjunction of 2020'], [2022, 4, 12, 'jupiter', 'neptune', 'conjunction', 'Jupiter with Neptune, April 2022'],
    [2022, 5, 29, 'mars', 'jupiter', 'conjunction', 'Mars with Jupiter, May 2022'], [2022, 9, 26, 'sun', 'jupiter', 'opposition', 'Jupiter at opposition, September 2022'],
    [2021, 2, 17, 'saturn', 'uranus', 'square', 'Saturn square Uranus, February 2021']].forEach((c) => {
    const x = has(noonUT(c[0], c[1], c[2]), c[3], c[4], c[5]); ok(!!x && x.orb < 0.6, c[6] + ' is found, close' + (x ? '  (orb ' + x.orb.toFixed(2) + ')' : ''));
  });
  let none = 0, bad = 0, wide = 0, moonOnly = 0, changes = 0, last = '';
  for (let k = 0; k < 2000; k++) {
    const jd = noonUT(2024, 1, 1) + k, x = E.aspectOfDay(jd); if (!x) { none++; continue; }
    const def = E.ASPECTS.find((a) => a.key === x.type), ps = E.planets(jd), la = ps.find((p) => p.name === x.a).lon, lb = ps.find((p) => p.name === x.b).lon, sep = Math.abs(E.mod(la - lb + 180, 360) - 180);
    if (!def || Math.abs(Math.abs(sep - def.angle) - x.orb) > 1e-9) bad++; if (x.orb > def.orb) wide++; if (x.a === 'moon' || x.b === 'moon') moonOnly++;
    const id = x.a + x.b + x.type; if (id !== last) changes++; last = id;
  }
  eq(none, 0, 'every day has a sky to name'); eq(bad, 0, 'the angle named is the angle the planets stand at'); eq(wide, 0, 'and it is within reach');
  ok(moonOnly < 40, 'the Moon is named only when nothing else is near  (' + moonOnly + ' days in 2000)'); ok(changes > 500, 'and the sky named changes every few days  (' + changes + ' changes)');
  const a1 = E.aspectOfDay(noonUT(2026, 12, 2)), a2 = E.aspectOfDay(noonUT(2026, 12, 2)); eq(JSON.stringify(a1), JSON.stringify(a2), 'the same moment gives the same sky');
  const w = E.aspectWords({ a: 'mars', b: 'jupiter', type: 'trine', orb: 1.24, applying: true });
  eq(w.zh, '火星拱木星', 'its name in Chinese'); eq(w.en, 'Mars trine Jupiter', 'its name in English'); ok(/1\.2°/.test(w.orbZh) && /靠近/.test(w.orbZh) && /closing/.test(w.orbEn), 'how near it is, and that it is closing');
  E.ASPECTS.forEach((a) => ok(a.zh && a.en && a.lineZh && a.lineEn, 'aspect ' + a.key + ' has its words in both languages'));
  E.PLANETS.forEach((n) => ok(E.PLANET_SAYS[n] && E.PLANET_SAYS[n][0] && E.PLANET_SAYS[n][1], 'planet ' + n + ' has its words in both languages'));
  eq(E.aspectWords(null), null, 'no sky, no words');
}

console.log('\n' + passes + ' passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
