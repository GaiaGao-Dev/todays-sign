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
  const cc = E.drawCard({ y: 1996, m: 1, d: 1, gender: 'f', mood: 'great', energy: 0.5, system: 'bazi' }, new Date(2026, 10, 1 + i, 20, 0)); // both answers, the same every evening: with the levers weighed and no longer gates, the mood alone no longer turns the pool over day by day ([tests:energy] counts that case)
  ['go', 'eat', 'drink'].forEach((k) => { seen[k][cc.picks[k].id] = 1; });
}
ok(Object.keys(seen.go).length >= 8, 'one person, the same two answers, 60 evenings: at least 8 different things to do (' + Object.keys(seen.go).length + ')');
ok(Object.keys(seen.eat).length >= 8, 'one person, the same two answers, 60 evenings: at least 8 different dinners (' + Object.keys(seen.eat).length + ')');
ok(Object.keys(seen.drink).length >= 6, 'one person, the same two answers, 60 evenings: at least 6 different drinks (' + Object.keys(seen.drink).length + ')');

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
    const w = E.words(cc, 'zh'); // a lever is weighed now, not a gate: a pick need not carry it, but the card may only say it does when it does
    if (!w.reasons || !w.reasons.go || !w.reasons.eat || !w.reasons.drink || !w.todayEl) { leverOk = false; continue; }
    if (!cc.picks.go.styles.some((s) => E.HOUSES[cc.attrs.house].styles.indexOf(s) >= 0) && w.reasons.go === E.HOUSES[cc.attrs.house].zh) leverOk = false;
    if (cc.picks.eat.flavor.indexOf(cc.attrs.flavor) < 0 && w.reasons.eat.indexOf('吃' + E.FLAVOR[cc.attrs.flavor].zh + '的') >= 0) flavOk = false;
    if (cc.picks.drink.color.indexOf(cc.attrs.luckyTag) < 0 && w.reasons.drink.indexOf('幸运色') >= 0) colOk = false;
    if (cc.picks.go.kind === 'stay' && !(hr === 20 && (cc.attrs.house === 4 || cc.attrs.house === 12))) stayN++;
  }
  ok(leverOk, 'mix: house from the zodiac, colour and flavour from the five elements; the outing is said to match the house only when it does');
  ok(flavOk, 'mix: the dish is said to carry the day flavour only when it does');
  ok(colOk, 'mix: the drink is said to carry the lucky colour only when it does');
  eq(Object.keys(hs).length, 12, 'mix: a month walks the Moon through all twelve houses');
  eq(stayN, 0, 'mix: in a great mood, staying in only comes up on evenings when the Moon is in the house of home or retreat (' + stayN + '/' + cnt + ')');
  let seenGo = {};
  for (let i = 0; i < 60; i++) seenGo[E.drawCard({ y: 1996, m: 1, d: 1, gender: 'f', mood: 'great', energy: 0.5, system: 'mix' }, new Date(2026, 10, 1 + i, 20, 0)).picks.go.id] = 1;
  ok(Object.keys(seenGo).length >= 8, 'mix: one person, the same two answers, 60 evenings, at least 8 different outings (' + Object.keys(seenGo).length + ')');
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

// ---- [tests:transit] ----
(function () {
  const len = (x) => Array.from(x).length, P = E.person(1995, 6, 15), bad = [], tones = { t: 0, g: 0, m: 0 }, leads = { angle: 0, here: 0 }; let whole = true, said = true, days = 0, differ = 0, prev = '';
  for (let h = 1; h <= 12; h++) ['t', 'g'].forEach(function (k) { const l = E.BEAD_DO[h][k]; if (!l || !l[0] || !l[1] || len(l[1]) > 18 || l[0].length > 56 || /['"]/.test(l[0] + l[1])) bad.push(h + k); });
  E.PLANETS.forEach(function (n) { [E.TR_HARD, E.TR_KIND].forEach(function (T, i) { const l = T[n]; if (!l || l[0].indexOf('{N}') < 0 || l[1].indexOf('{N}') < 0 || len(l[1]) > 22 || l[0].length > 60) bad.push(n + i); }); });
  eq(bad.join(' '), '', 'transit: a plain word for every house on a hard day and a kind one, and a line for every planet at odds and in favour, to fit');
  for (let d = 0; d < 120; d++) { const c = E.context(new Date(2026, 11, 9 + d, 12)), T = E.transitsOf(P, c), B = E.beadTalk(P, c), sig = T.slice(1).map(function (x) { return x.tone; }).join(''); days++; if (sig !== prev) differ++; prev = sig;
    T.slice(1).forEach(function (x) { tones[x.tone]++; if (x.lead) leads[x.lead.kind]++; if ((x.tone === 'm') !== (x.lead === null)) whole = false; if (x.lead && (x.lead.w < 0) !== (x.tone === 't')) whole = false; });
    B.list.slice(1).forEach(function (x) { const t = T[x.house]; if (x.rel !== 'same' && x.tone !== t.tone) said = false; if (x.rel !== 'same' && x.who !== 'moon' && (x.tone === 't' || x.tone === 'g') && x.zh[1].indexOf('逆行') < 0 && x.zh[2] !== E.BEAD_DO[x.house][x.tone][1]) said = false;
      if (x.lead && x.lead.kind === 'angle' && x.rel !== 'same' && x.zh[1].indexOf('逆行') < 0 && x.zh[1].indexOf(E.PLANET_ZH[x.lead.n]) < 0) said = false; if (/\{|undefined/.test(x.zh.join('') + x.en.join(''))) said = false; }); }
  ok(whole, 'transit: a house is hard or kind only when something of today decides it, and that thing pulls the way the house goes');
  ok(said, 'transit: the bead reads each house by today’s planets: it names the one of yours that is touched, then says the plain word for the house');
  ok(tones.t > 80 && tones.g > 80 && tones.m > 300 && leads.angle > 60 && leads.here > 20 && differ > 0.9 * days, 'transit: over four months houses are hard, kind and let be in fair shares, by angles and by passages, and hardly two days running read alike ' + JSON.stringify(tones) + JSON.stringify(leads) + ' ' + differ + '/' + days);
})();

// ---- [tests:today] ----
(function () {
  const P = E.person(1995, 6, 15), els = {}, nums = {}; let whole = true, right = true;
  for (let d = 0; d < 60; d++) { const c = E.context(new Date(2026, 11, 9 + d, 19)), t = E.todayLuck(P, c), w = E.wearOfDay(P, c); els[w.el] = 1; nums[t.num] = 1;
    if (!t || !t.phase.zh || !t.phase.en || !(t.phase.lit >= 0 && t.phase.lit <= 1) || !t.dir.zh || !t.dir.en || !(t.num >= 1 && t.num <= 10)) whole = false;
    if (t.colour.el !== w.el || E.LUCK_DIR[w.el][1] !== t.dir.zh || E.LUCK_NUM[w.el].indexOf(t.num) < 0 || (t.num % 2 === 1) !== (c.pillar.stem % 2 === 0)) right = false; }
  ok(whole, 'today: the Moon as she is, a colour, a quarter and a number, every day');
  ok(right, 'today: colour, quarter and number are all of the day’s lucky element; the number is the odd one on a yang day and the even one on a yin day');
  const nm = E.todayLuck(P, E.context(new Date(2026, 11, 9, 19))), fm = E.todayLuck(P, E.context(new Date(2026, 11, 23, 19)));
  ok(nm.phase.lit < 0.06 && fm.phase.lit > 0.9, 'today: the Moon is dark at new Moon and whole at full (' + nm.phase.lit.toFixed(2) + ', ' + fm.phase.lit.toFixed(2) + ')');
})();

// ---- [tests:opening] ----
(function () { // what the page opens on: the solar term, and what is special in the sky. The engine reads only ctx.jd (the noon of the card day, in universal time), so a day is made here as { jd }: none of this turns on the time zone of the machine the tests run on
  const day = (y, m, d, tz) => ({ jd: E.jdn(y, m, d) - (tz || 0) / 24 }), wrap = (x) => E.mod(x + 180, 360) - 180, len = (x) => Array.from(x).length, HAN = /[一-鿿]/;
  // the Sun at the equinoxes and solstices as the US Naval Observatory publishes them (Earth's Seasons, 2025 to 2030, universal time to the minute)
  const SEASONS = [['2025-03-20T09:01:00Z', 0], ['2025-06-21T02:42:00Z', 90], ['2025-09-22T18:19:00Z', 180], ['2025-12-21T15:03:00Z', 270], ['2026-03-20T14:46:00Z', 0], ['2026-06-21T08:24:00Z', 90], ['2026-09-23T00:05:00Z', 180], ['2026-12-21T20:50:00Z', 270], ['2027-03-20T20:25:00Z', 0], ['2027-06-21T14:11:00Z', 90], ['2027-09-23T06:02:00Z', 180], ['2027-12-22T02:42:00Z', 270],
    ['2028-03-20T02:17:00Z', 0], ['2028-06-20T20:02:00Z', 90], ['2028-09-22T11:45:00Z', 180], ['2028-12-21T08:19:00Z', 270], ['2029-03-20T08:02:00Z', 0], ['2029-06-21T01:48:00Z', 90], ['2029-09-22T17:38:00Z', 180], ['2029-12-21T14:14:00Z', 270], ['2030-03-20T13:52:00Z', 0], ['2030-06-21T07:31:00Z', 90], ['2030-09-22T23:27:00Z', 180], ['2030-12-21T20:09:00Z', 270]];
  let worst = 0; SEASONS.forEach(function (r) { worst = Math.max(worst, Math.abs(wrap(E.sunLon(jdOf(r[0])) - r[1])), Math.abs(E.sunReaches(r[1], jdOf(r[0]) + 3) - jdOf(r[0])) * 24 * 0.041); });
  ok(worst < 0.02, 'opening: at the 24 published equinoxes and solstices of 2025 to 2030 the Sun stands at 0, 90, 180 and 270 degrees to within 0.02 of a degree, which is half an hour; and the moment the engine finds for each is as near (worst ' + worst.toFixed(4) + ')');
  // the day each term begins, as the Hong Kong Observatory's calendars print it for 2026, 2027 and 2028 (its dates: UTC+8)
  const HKO = { 2026: ['01-05 xiaohan', '01-20 dahan', '02-04 lichun', '02-18 yushui', '03-05 jingzhe', '03-20 chunfen', '04-05 qingming', '04-20 guyu', '05-05 lixia', '05-21 xiaoman', '06-05 mangzhong', '06-21 xiazhi', '07-07 xiaoshu', '07-23 dashu', '08-07 liqiu', '08-23 chushu', '09-07 bailu', '09-23 qiufen', '10-08 hanlu', '10-23 shuangjiang', '11-07 lidong', '11-22 xiaoxue', '12-07 daxue', '12-22 dongzhi'],
    2027: ['01-05 xiaohan', '01-20 dahan', '02-04 lichun', '02-19 yushui', '03-06 jingzhe', '03-21 chunfen', '04-05 qingming', '04-20 guyu', '05-06 lixia', '05-21 xiaoman', '06-06 mangzhong', '06-21 xiazhi', '07-07 xiaoshu', '07-23 dashu', '08-08 liqiu', '08-23 chushu', '09-08 bailu', '09-23 qiufen', '10-08 hanlu', '10-23 shuangjiang', '11-07 lidong', '11-22 xiaoxue', '12-07 daxue', '12-22 dongzhi'],
    2028: ['01-06 xiaohan', '01-20 dahan', '02-04 lichun', '02-19 yushui', '03-05 jingzhe', '03-20 chunfen', '04-04 qingming', '04-19 guyu', '05-05 lixia', '05-20 xiaoman', '06-05 mangzhong', '06-21 xiazhi', '07-06 xiaoshu', '07-22 dashu', '08-07 liqiu', '08-22 chushu', '09-07 bailu', '09-22 qiufen', '10-08 hanlu', '10-23 shuangjiang', '11-07 lidong', '11-22 xiaoxue', '12-06 daxue', '12-21 dongzhi'] };
  { const bad = []; let n = 0;
    Object.keys(HKO).forEach(function (y) { HKO[y].forEach(function (s) { const c = day(+y, +s.slice(0, 2), +s.slice(3, 5), 8), id = s.slice(6), t = E.termOfDay(c), b4 = E.termOfDay({ jd: c.jd - 1 }), af = E.termOfDay({ jd: c.jd + 1 }); n++;
      if (!(t.begins && t.id === id && t.day === 1 && t.at >= 0 && t.at < 24 && !b4.begins && b4.next.id === id && b4.next.days === 1 && af.id === id && af.day === 2 && !af.begins)) bad.push(y + '-' + s); }); });
    eq(bad.join(' '), '', 'opening: each of the 72 terms of 2026 to 2028 begins on the day the Hong Kong Observatory prints for it; the day before says it comes tomorrow; the day after is its second day'); eq(n, 72, 'opening: 72 published term days were looked at'); }
  { const ny = E.termOfDay(day(2026, 12, 6, -5)), bj = E.termOfDay(day(2026, 12, 7, 8)), ny7 = E.termOfDay(day(2026, 12, 7, -5)); // 大雪 of 2026 began at 02:52 universal time on 7 December
    ok(ny.begins && ny.id === 'daxue' && Math.abs(ny.at - 21.87) < 0.25 && bj.begins && bj.id === 'daxue' && Math.abs(bj.at - 10.87) < 0.25 && !ny7.begins && ny7.id === 'daxue' && ny7.day === 2, 'opening: a term begins on the reader’s own calendar date: 大雪 of 2026 on the 6th in New York, at about 21:52 there, and on the 7th in Beijing, at about 10:52'); }
  { const ids = {}; let whole = true, begun = 0, prev = null; // a whole year, day by day
    for (let j = E.jdn(2027, 1, 1); j < E.jdn(2028, 1, 1); j++) { const t = E.termOfDay({ jd: j }), w = E.termWords(t); ids[t.id] = 1;
      if (!/^[a-z]+$/.test(t.id) || len(t.zh) !== 2 || !t.en || !(t.day >= 1 && t.day <= 17) || !(t.next.days >= 1 && t.next.days <= 16) || t.next.idx !== (t.idx + 1) % 24 || E.TERMS[t.idx].id !== t.id || t.lon !== t.idx * 15 || E.TERMS[t.idx].season !== t.season) whole = false;
      if (prev && !t.begins && (t.id !== prev.id || t.day !== prev.day + 1 || t.next.days !== prev.next.days - 1)) whole = false; if (prev && t.begins && (t.id !== prev.next.id || prev.next.days !== 1 || t.day !== 1)) whole = false;
      if (t.begins) { begun++; if (w.lineZh !== '今天开始' || w.lineEn !== 'Begins today') whole = false; } else if (w.lineZh.indexOf(t.next.zh) < 0 || w.lineEn.indexOf(t.next.en) < 0 || w.lineZh.indexOf(String(t.day)) < 0 || w.lineEn.indexOf(String(t.day)) < 0) whole = false;
      if (w.zh !== t.zh || w.en !== t.en || /[{}]|undefined|NaN|['"]/.test(w.zh + w.en + w.lineZh + w.lineEn)) whole = false; prev = t; }
    ok(whole && begun === 24 && Object.keys(ids).length === 24, 'opening: through 2027 every day is in one of the 24 terms and 24 begin; the days of a term count up from 1, the days to the next count down to its day; each has its words in both languages, and says plainly when it begins today (' + begun + ' begun)'); }
  eq(E.TERMS.map(function (t) { return t.id; }).join(' '), 'chunfen qingming guyu lixia xiaoman mangzhong xiazhi xiaoshu dashu liqiu chushu bailu qiufen hanlu shuangjiang lidong xiaoxue daxue dongzhi xiaohan dahan lichun yushui jingzhe', 'opening: the 24 ids, from the March equinox on. They are the names of the pictures (docs/terms/<id>.webp): not to be changed once pictures are named by them');
  eq(['lichun', 'lixia', 'liqiu', 'lidong'].map(function (id) { return E.TERMS.filter(function (t) { return t.id === id; })[0].season; }).join(' '), 'wood fire metal water', 'opening: the four seasons begin at 立春, 立夏, 立秋 and 立冬');
  // the Moon new and full, as the US Naval Observatory publishes them for 2026 and 2027 (universal time, to the minute): 0 new, 1 full
  const MOONS = [['2026-01-03T10:03:00Z', 1], ['2026-01-18T19:52:00Z', 0], ['2026-02-01T22:09:00Z', 1], ['2026-02-17T12:01:00Z', 0], ['2026-03-03T11:38:00Z', 1], ['2026-03-19T01:23:00Z', 0], ['2026-04-02T02:12:00Z', 1], ['2026-04-17T11:52:00Z', 0], ['2026-05-01T17:23:00Z', 1], ['2026-05-16T20:01:00Z', 0], ['2026-05-31T08:45:00Z', 1], ['2026-06-15T02:54:00Z', 0], ['2026-06-29T23:56:00Z', 1],
    ['2026-07-14T09:43:00Z', 0], ['2026-07-29T14:36:00Z', 1], ['2026-08-12T17:37:00Z', 0], ['2026-08-28T04:18:00Z', 1], ['2026-09-11T03:27:00Z', 0], ['2026-09-26T16:49:00Z', 1], ['2026-10-10T15:50:00Z', 0], ['2026-10-26T04:12:00Z', 1], ['2026-11-09T07:02:00Z', 0], ['2026-11-24T14:53:00Z', 1], ['2026-12-09T00:52:00Z', 0], ['2026-12-24T01:28:00Z', 1],
    ['2027-01-07T20:24:00Z', 0], ['2027-01-22T12:17:00Z', 1], ['2027-02-06T15:56:00Z', 0], ['2027-02-20T23:23:00Z', 1], ['2027-03-08T09:29:00Z', 0], ['2027-03-22T10:44:00Z', 1], ['2027-04-06T23:51:00Z', 0], ['2027-04-20T22:27:00Z', 1], ['2027-05-06T10:58:00Z', 0], ['2027-05-20T10:59:00Z', 1], ['2027-06-04T19:40:00Z', 0], ['2027-06-19T00:44:00Z', 1], ['2027-07-04T03:02:00Z', 0],
    ['2027-07-18T15:45:00Z', 1], ['2027-08-02T10:05:00Z', 0], ['2027-08-17T07:29:00Z', 1], ['2027-08-31T17:41:00Z', 0], ['2027-09-15T23:03:00Z', 1], ['2027-09-30T02:36:00Z', 0], ['2027-10-15T13:47:00Z', 1], ['2027-10-29T13:36:00Z', 0], ['2027-11-14T03:26:00Z', 1], ['2027-11-28T03:24:00Z', 0], ['2027-12-13T16:09:00Z', 1], ['2027-12-27T20:12:00Z', 0]];
  { let off = 0; const wrongDay = [];
    MOONS.forEach(function (r) { const t = jdOf(r[0]), found = E.moonMeets(t - 0.4, t + 0.4, !!r[1]), kind = r[1] ? 'full' : 'new', is = function (x) { return x.kind === kind; }; off = Math.max(off, found === null ? 99 : Math.abs(found - t) * 1440);
      const on = E.skyNotes({ jd: t }); // a day whose noon is that very moment
      if (!on.some(is) && !on.some(function (x) { return x.kind === (r[1] ? 'eclipse-moon' : 'eclipse-sun'); })) wrongDay.push(r[0] + ' not said'); if (E.skyNotes({ jd: t - 1 }).some(is) || E.skyNotes({ jd: t + 1 }).some(is)) wrongDay.push(r[0] + ' said a day off'); });
    ok(off < 10, 'opening: the engine finds the 50 new and full Moons of 2026 and 2027 within ten minutes of the published moments (worst ' + off.toFixed(1) + ' min)');
    eq(wrongDay.join('; '), '', 'opening: each new and full Moon is said on its own day (as itself, or as the eclipse it is) and on neither day beside it');
    const isFull = function (x) { return x.kind === 'full'; }; // the full Moon of 24 December 2026, 01:28 universal time
    ok(E.skyNotes(day(2026, 12, 23, -5)).some(isFull) && !E.skyNotes(day(2026, 12, 24, -5)).some(isFull) && E.skyNotes(day(2026, 12, 24, 8)).some(isFull) && !E.skyNotes(day(2026, 12, 23, 8)).some(isFull), 'opening: a full Moon is said on the reader’s own calendar date: that of 24 December 2026 on the 23rd in New York and on the 24th in Beijing'); }
  // Mercury, Venus and Mars standing still, 2026 to 2029. The moments are read off JPL Horizons (DE441: apparent geocentric longitude, hour by hour). 1: it turns backward; 0: forward again
  const TURNS = { mercury: [['2026-02-26T06:48:00Z', 1], ['2026-03-20T19:32:00Z', 0], ['2026-06-29T17:35:00Z', 1], ['2026-07-23T22:57:00Z', 0], ['2026-10-24T07:12:00Z', 1], ['2026-11-13T15:53:00Z', 0], ['2027-02-09T17:36:00Z', 1], ['2027-03-03T12:32:00Z', 0], ['2027-06-10T18:15:00Z', 1], ['2027-07-04T19:39:00Z', 0], ['2027-10-07T14:37:00Z', 1], ['2027-10-28T14:10:00Z', 0], ['2028-01-24T11:02:00Z', 1],
      ['2028-02-14T12:37:00Z', 0], ['2028-05-21T08:42:00Z', 1], ['2028-06-14T06:05:00Z', 0], ['2028-09-19T16:33:00Z', 1], ['2028-10-11T10:27:00Z', 0], ['2029-01-07T07:56:00Z', 1], ['2029-01-27T18:40:00Z', 0], ['2029-05-01T23:05:00Z', 1], ['2029-05-25T19:20:00Z', 0], ['2029-09-02T12:18:00Z', 1], ['2029-09-25T02:01:00Z', 0], ['2029-12-22T05:50:00Z', 1]],
    venus: [['2026-10-03T07:15:00Z', 1], ['2026-11-14T00:27:00Z', 0], ['2028-05-10T23:02:00Z', 1], ['2028-06-22T22:12:00Z', 0], ['2029-12-16T23:47:00Z', 1]], mars: [['2027-01-10T12:59:00Z', 1], ['2027-04-01T14:08:00Z', 0], ['2029-02-14T08:16:00Z', 1], ['2029-05-05T19:00:00Z', 0]] };
  { const bad = []; let moments = 0, between = 0;
    Object.keys(TURNS).forEach(function (name) { TURNS[name].forEach(function (r, i) { const t = jdOf(r[0]), dir = r[1] ? 'retro' : 'direct', mine = function (x) { return x.kind === 'turn' && x.body === name; }, hit = E.skyNotes({ jd: t }).filter(mine)[0], nx = TURNS[name][i + 1]; moments++;
      if (!hit || hit.dir !== dir || hit.zh.indexOf(E.PLANET_ZH[name]) < 0 || hit.en.indexOf(E.PLANET_EN[name]) < 0) bad.push(name + ' ' + r[0] + ' not said'); if (E.skyNotes({ jd: t - 1 }).some(mine) || E.skyNotes({ jd: t + 1 }).some(mine)) bad.push(name + ' ' + r[0] + ' said a day off');
      if (hit && r[1] && nx) { const want = Math.floor(jdOf(nx[0]) - (t - 0.5)); if (hit.days !== want || hit.zh.indexOf(String(want)) < 0 || hit.en.indexOf(String(want)) < 0) bad.push(name + ' ' + r[0] + ' counts ' + hit.days + ' days, not ' + want); } // seen from a day whose noon is the moment it turns: the day it turns forward again is that many days on
      if (name === 'mercury' && r[1] && nx) for (let j = t + 1; j < jdOf(nx[0]) - 0.6; j++) { const s = E.skyNotes({ jd: j }), st = s.filter(function (x) { return x.kind === 'retro' && x.body === 'mercury'; })[0], left = Math.floor(jdOf(nx[0]) - (j - 0.5)); between++;
        if (st ? (st.days !== left || st.zh.indexOf(left === 1 ? '明天' : String(left)) < 0) : s.length < 2) bad.push('mercury going backward, ' + left + ' days to go, not said so'); } // it gives way only to two things that come before it
      if (name === 'mercury' && !r[1]) [2, 5].forEach(function (d) { if (E.skyNotes({ jd: t + d }).some(function (x) { return x.body === 'mercury'; })) bad.push('mercury still spoken of after ' + r[0]); }); }); });
    eq(bad.slice(0, 5).join('; '), '', 'opening: Mercury, Venus and Mars are said to turn on the day they do (' + moments + ' moments from JPL Horizons, 2026 to 2029), with the count of days until they go forward again; on each of the ' + between + ' days between, Mercury is said to be going backward still, with the days left; once it goes forward, nothing more'); }
  // eclipses: the table is NASA's. Each row must lie at a new Moon (of the Sun) or a full one (of the Moon) as the engine itself finds them
  { const bad = []; let prev = 0;
    E.ECLIPSES.forEach(function (e) { const t = E.jdn(e[0], e[1], e[2]) - 0.5 + (e[3] + e[4] / 60) / 24, S = e[5].charAt(0) === 'S', m = E.moonMeets(t - 0.45, t + 0.45, !S), name = e.slice(0, 5).join('-'), note = E.skyNotes({ jd: t })[0];
      if (m === null || Math.abs(m - t) > 3 / 24) bad.push(name + ' is not at a ' + (S ? 'new' : 'full') + ' Moon'); if (!E.ECLIPSE_KIND[e[5]] || !HAN.test(e[6]) || !e[7] || HAN.test(e[7]) || t <= prev) bad.push(name + ' is not whole, or out of order'); prev = t;
      if (!note || note.kind !== (S ? 'eclipse-sun' : 'eclipse-moon') || note.zh.indexOf(E.ECLIPSE_KIND[e[5]][0]) < 0 || note.en.indexOf(E.ECLIPSE_KIND[e[5]][1]) < 0 || note.zh.indexOf(e[6]) < 0 || note.en.indexOf(e[7]) < 0 || len(note.zh) > 60 || note.en.length > 225) bad.push(name + ' is not said whole on its day'); });
    eq(bad.join('; '), '', 'opening: each of the ' + E.ECLIPSES.length + ' eclipses in the table falls within three hours of a new Moon (of the Sun) or a full Moon (of the Moon) as the engine finds them, in order of time, and is said on its day with its kind and its places in both languages');
    const mad = E.skyNotes(day(2026, 8, 12, 2)), es = mad[0]; // Madrid on the day of the total eclipse of 12 August 2026: 17:46 universal time, 19:46 there
    ok(es && es.kind === 'eclipse-sun' && es.zh.indexOf('日全食') >= 0 && es.zh.indexOf('今天 19:46') >= 0 && es.en.indexOf('today at about 19:46') >= 0 && es.zh.indexOf('可能看到') >= 0 && es.en.indexOf('may be visible') >= 0 && es.zh.indexOf('别直接看太阳') >= 0 && es.en.indexOf('Never look straight at the Sun') >= 0 && !mad.some(function (x) { return x.kind === 'new'; }),
      'opening: an eclipse of the Sun is said with its hour by the reader’s clock, as something that may be seen, with a word for the eyes; and the new Moon that it is, is not said beside it');
    const e1 = E.skyNotes(day(2026, 3, 1, -5)), e2 = E.skyNotes(day(2026, 3, 2, -5))[0], e3 = E.skyNotes(day(2026, 3, 3, -5))[0], e4 = E.skyNotes(day(2026, 3, 4, -5)), e8 = E.skyNotes(day(2026, 3, 3, 8))[0]; // the total eclipse of the Moon of 3 March 2026, 11:34 universal time: 06:34 in New York, 19:34 in Beijing
    ok(e2 && e2.kind === 'eclipse-moon' && e2.zh.indexOf('明早 06:34') >= 0 && e2.en.indexOf('tomorrow morning at about 06:34') >= 0 && e3 && e3.kind === 'eclipse-moon' && e3.zh.indexOf('今天 06:34') >= 0 && e8 && e8.kind === 'eclipse-moon' && e8.zh.indexOf('今晚 19:34') >= 0 && e8.en.indexOf('tonight at about 19:34') >= 0 && !e1.concat(e4).some(function (x) { return x.kind === 'eclipse-moon'; }),
      'opening: an eclipse at dawn is said the evening before as tomorrow morning’s and on its own day as today’s; one in the evening as tonight’s; and on no other day');
    eq(E.skyNotes(day(2033, 3, 30, 0)).filter(function (x) { return /eclipse/.test(x.kind); }).length, 0, 'opening: past the end of the table no eclipse is said: the table ends with 2032, and the total eclipse of the Sun of 30 March 2033 is not in it yet'); }
  // meteor showers, at the moments the International Meteor Organization prints for 2026 and 2027 (Meteor Shower Calendar; the Perseids as the first hour of the two it gives)
  { const IMO = [['quadrantids', '2027-01-04T03:25:00Z'], ['lyrids', '2026-04-22T19:40:00Z'], ['perseids', '2026-08-13T02:00:00Z'], ['perseids', '2027-08-13T08:00:00Z'], ['leonids', '2026-11-17T23:45:00Z'], ['leonids', '2027-11-18T06:00:00Z'], ['geminids', '2026-12-14T14:00:00Z']], bad = [], isG = function (x) { return x.kind === 'meteors' && x.id === 'geminids'; };
    IMO.forEach(function (r) { const s = E.SHOWERS.filter(function (x) { return x.id === r[0]; })[0], t = jdOf(r[1]), p = E.showerPeak(s, t - 20); if (Math.abs(p - t) * 24 > 0.75) bad.push(r[0] + ' ' + r[1] + ' off by ' + ((p - t) * 24).toFixed(2) + ' h'); });
    eq(bad.join('; '), '', 'opening: each shower is at its height within three quarters of an hour of the moment the IMO prints for it (most are printed to the hour)');
    const gNY = E.skyNotes(day(2026, 12, 13, -5)), g26 = gNY.filter(isG)[0], p27 = E.skyNotes(day(2027, 8, 12, -4)).filter(function (x) { return x.kind === 'meteors'; })[0];
    ok(g26 && !E.skyNotes(day(2026, 12, 14, -5)).some(isG) && E.skyNotes(day(2026, 12, 14, 8)).some(isG) && !E.skyNotes(day(2026, 12, 13, 8)).some(isG), 'opening: a shower is said on the night nearest its height: the Geminids of 2026 (14 December, 14h universal time) on the night of the 13th in New York and of the 14th in Beijing');
    ok(p27 && p27.id === 'perseids' && p27.bright && p27.zh.indexOf('月亮很亮') >= 0 && p27.en.indexOf('The Moon is bright') >= 0 && g26 && !g26.bright && g26.zh.indexOf('月亮很亮') < 0, 'opening: under a bright Moon a shower’s note says so (the Perseids of 2027, the Moon four fifths lit); under a thin one it does not (the Geminids of 2026)');
    let nights = 0; for (let j = E.jdn(2027, 1, 1); j < E.jdn(2028, 1, 1); j++) nights += E.skyNotes({ jd: j }).filter(function (x) { return x.kind === 'meteors'; }).length;
    eq(nights, E.SHOWERS.length, 'opening: in a year each shower in the table has one night'); }
  // three years of days
  { const KINDS = { 'eclipse-sun': 1, 'eclipse-moon': 1, meteors: 1, turn: 1, full: 1, 'new': 1, retro: 1 }, count = [0, 0, 0], bad = []; let days = 0;
    for (let j = E.jdn(2027, 1, 1); j < E.jdn(2030, 1, 1); j++) { const c = { jd: j + 0.2 }, ns = E.skyNotes(c), o = E.todayOpens(c); days++; count[Math.min(2, ns.length)]++;
      if (ns.length > 2 || JSON.stringify(ns) !== JSON.stringify(E.skyNotes({ jd: c.jd })) || JSON.stringify(o.notes) !== JSON.stringify(ns) || JSON.stringify(E.dayNotes(c, null)) !== JSON.stringify(ns) || !o.moon || !o.term) bad.push(j + ' not steady');
      ns.forEach(function (x) { if (!KINDS[x.kind] || !x.zh || !x.en || /[{}]|undefined|NaN|null|['"]/.test(x.zh + x.en) || !HAN.test(x.zh) || HAN.test(x.en) || len(x.zh) > 60 || x.en.length > 225) bad.push(j + ' ' + x.kind + ' not whole');
        if (/eclipse|meteors/.test(x.kind) && (x.zh.indexOf('可能看到') < 0 || x.en.indexOf(' may ') < 0)) bad.push(j + ' ' + x.kind + ' promises'); if ((x.kind === 'full' || x.kind === 'new') && (x.zh.indexOf('天晴的话') < 0 || !/if (the sky|it) is clear/.test(x.en))) bad.push(j + ' ' + x.kind + ' promises'); }); }
    eq(bad.slice(0, 4).join('; '), '', 'opening: over three years no day has more than two notes; each is whole in both languages and the same whenever it is asked for; what is there to be seen is said as something that may be seen, if the sky is clear');
    ok(count[0] > 0.6 * days && count[1] > 50 && count[2] > 0, 'opening: on most days there is nothing special in the sky (' + count[0] + ' of ' + days + ' days; ' + count[1] + ' have one thing, ' + count[2] + ' have two)'); }
  eq(E.weatherNotes(day(2026, 12, 11, 0), { rain: 1 }).length, 0, 'opening: the place kept for real weather says nothing yet');
  { const c = E.context(new Date(2026, 11, 11, 19)), o = E.todayOpens(c), l = E.todayLuck(E.person(1995, 6, 15), c);
    ok(o.moon.idx === l.phase.idx && o.moon.zh === l.phase.zh && o.moon.en === l.phase.en && Math.abs(o.moon.lit - l.phase.lit) < 1e-12 && Math.abs(o.moon.elong - l.phase.elong) < 1e-9 && o.term.id === 'daxue' && !o.term.begins && E.todayOpens(null) === null && E.termOfDay(null) === null && E.skyNotes(null).length === 0,
      'opening: the Moon shown on opening is the Moon of the card day as the lucky things had her; on 11 December 2026 the term is 大雪, wherever the reader is; and with no day there is nothing'); }
})();

// ---- [tests:pair] ----
(function () {
  const len = (x) => Array.from(x).length, bad = [], PA = E.person(1995, 6, 15), PB = E.person(1993, 2, 8), names = ['Jay', 'Jay'];
  for (let h = 1; h <= 12; h++) ['hard', 'kind', 'with'].forEach(function (k) { const l = E.PAIR_TOPIC[h][k]; if (!l || !l[0] || !l[1]) bad.push(h + k + ' missing'); else { const z = l[1].split('{N}').join('小明明'), e = l[0].split('{N}').join('Alexandra'); if (len(z) > 28 || e.length > 66) bad.push(h + k + ' too long ' + len(z) + '/' + e.length); if (/['"]/.test(l[0] + l[1])) bad.push(h + k + ' straight quote'); if (/月亮|Moon/.test(l[0] + l[1])) bad.push(h + k + ' names the Moon'); } });
  E.PAIR_APART.forEach(function (l, i) { if (!l[0] || !l[1] || len(l[1].split('{N}').join('小明明')) > 28 || l[0].split('{N}').join('Alexandra').length > 66) bad.push('apart ' + i); });
  eq(bad.join('; '), '', 'pair: a line for two for every house in each humour, both languages, to fit with a name in it');
  const rels = {}, leads = {}, houses = {}; let stable = true, whole = true, voiced = true;
  for (let d = 0; d < 120; d++) { const c = E.context(new Date(2026, 11, 9 + d, 19)), pr = E.pairOfDay(PA, PB, c), again = E.pairOfDay(PA, PB, c), w = E.pairWords(pr, names);
    rels[pr.rel] = (rels[pr.rel] || 0) + 1; leads[pr.lead] = 1; houses[pr.house] = 1; if (JSON.stringify(pr) !== JSON.stringify(again)) stable = false;
    if (pr.a.who !== E.guardianOfDay(PA, c).who || pr.b.who !== E.guardianOfDay(PB, c).who) whole = false;
    const flat = [w.rel, w.topic, w.lead, w.sayA, w.sayB].map(function (l) { return l ? l.join(' ') : 'undefined'; }).join(' '); if (/[{}]|undefined|NaN/.test(flat) || (w.topic[1].indexOf('Jay') < 0 && !/你俩|各忙各的|不用约/.test(w.topic[1])) || w.rel[1].indexOf(E.PLANET_ZH[pr.a.who]) < 0 || w.rel[1].indexOf(E.PLANET_ZH[pr.b.who]) < 0) whole = false;
    const k = { hard: 't', kind: 'g', apart: 'm', with: 'h' }[pr.rel]; if (!w.sayA || w.sayA[1] !== E.GUARD_VOICE[pr.a.who].house[7][k][1] || !w.sayB || w.sayB[1] !== E.GUARD_VOICE[pr.b.who].house[7][k][1]) voiced = false; }
  ok(stable, 'pair: the same two people on the same day are always told the same');
  ok(whole, 'pair: each side’s guardian is the one that is on duty for that person alone, and the words are whole and name both');
  ok(voiced, 'pair: each guardian says of the other what it says of the person beside you, in the humour the two are in');
  ok(rels.hard >= 3 && rels.kind >= 3 && rels.with >= 3 && rels.apart >= 10 && rels.apart <= 90 && leads.a && leads.b && Object.keys(houses).length >= 8, 'pair: over four months the two are at odds on some days, get on on others, are of one mind on others and leave each other alone on others; each calls it sometimes; ' + JSON.stringify(rels));
  const sw = E.pairOfDay(PB, PA, E.context(new Date(2026, 11, 9, 19))), fw = E.pairOfDay(PA, PB, E.context(new Date(2026, 11, 9, 19)));
  ok(sw.rel === fw.rel && sw.a.who === fw.b.who && sw.b.who === fw.a.who && sw.lead !== fw.lead, 'pair: seen from the other side it is the same day: the same humour, the two guardians changed places, and the same one of the two calls it');
})();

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

// ---------- the firefly bead: in each of twelve houses, four plain lines: the house, who is there, what it means, its own cheek ----------
{
  const P1 = E.person(1995, 6, 15), P2 = E.person(1988, 11, 2), day = new Date(2026, 11, 8, 19, 30), C = E.context(day);
  const B = E.beadTalk(P1, C, { voice: false, transit: false }), B2 = E.beadTalk(P1, C, { voice: false, transit: false }), Bo = E.beadTalk(P2, C, { voice: false, transit: false }), len = function (x) { return Array.from(x).length; };
  eq(E.beadTalk(null, C), null, 'bead: no birthday, nothing to say');
  eq(B.list.length, 13, 'bead: twelve houses and an empty first place');
  eq(JSON.stringify(B), JSON.stringify(B2), 'bead: the same person on the same day hears the same lines');
  eq(B.home, E.mod(C.moonSign - P1.sunSign, 12) + 1, 'bead: its home is the house of today’s Moon');
  ok(B.list[B.home].bodies[0] === 'moon', 'bead: the Moon is found in its own house, and named first');
  eq(B.list[B.home].zh[3], E.BEAD_MOON[B.home][1], 'bead: where the Moon is, the cheek is that house’s own');
  eq(B.list[B.home].zh[2], E.BEAD_MEAN.moon[1].replace('{T}', E.BEAD_HOUSE[B.home][3]), 'bead: where the Moon is, the meaning is the Moon’s, about that house');
  let total = 0, long = [];
  for (let h = 1; h <= 12; h++) {
    const x = B.list[h]; total += x.bodies.length;
    eq(x.sign, E.mod(P1.sunSign + h - 1, 12), 'bead: house ' + h + ' is the sign that many from the Sun’s');
    ok(x.zh.length === 4 && x.en.length === 4 && x.zh.every(Boolean) && x.en.every(Boolean), 'bead: house ' + h + ' has its four lines in both languages');
    ok(!/\{[PTX]\}/.test(x.zh.join('') + x.en.join('')), 'bead: house ' + h + ' has no unfilled name');
    ok(x.zh[0].indexOf('第') === 0 && x.zh[0].indexOf('宫 · 管') > 0, 'bead: house ' + h + ' is introduced by its number and what it keeps');
    ok(['今天', '这个月', '这阵子', '今年', '这两年', '这些年'].some(function (w) { return x.zh[1].indexOf(w) === 0; }), 'bead: house ' + h + ' says who is there and for how long');
    ok(x.zh[2].indexOf('今天') >= 0 && x.en[2].toLowerCase().indexOf('today') >= 0, 'bead: house ' + h + ' says something about TODAY, whoever lives in it');
    ok(x.who === 'moon' || x.bodies.indexOf('mercury') >= 0 && x.zh[1].indexOf('逆行') > 0 ? x.zh[2].indexOf('{T}') < 0 : E.BEAD_CHAT[h][E.BEAD_TONE[x.rel]].some(function (v) { return v[2] === x.en[3] && v[3] === x.zh[3] && (x.who ? E.BEAD_KEEP[x.who][E.BEAD_TONE[x.rel]].some(function (k) { return k[0] === x.en[2] && k[1] === x.zh[2]; }) : v[0] === x.en[2] && v[1] === x.zh[2]); }), 'bead: house ' + h + ': away from the Moon it says how the house stands today (its keeper’s humour, if it has one) and one small thing to do');
    ok(h === B.home || (x.zh[2] + x.zh[3]).indexOf('月亮') < 0 && !/moon/i.test(x.en[2] + x.en[3]), 'bead: house ' + h + ': the Moon is named only where the Moon is');
    x.bodies.slice(0, 3).forEach(function (n) { ok(x.zh[1].indexOf({ moon: '月亮', sun: '太阳', mercury: '水星', venus: '金星', mars: '火星', jupiter: '木星', saturn: '土星', uranus: '天王星', neptune: '海王星', pluto: '冥王星' }[n]) > 0, 'bead: house ' + h + ' names ' + n); });
    if (len(x.zh[0]) > 14 || len(x.zh[1]) > 20 || len(x.zh[2]) > 24 || len(x.zh[3]) > 26 || x.en[0].length > 40 || x.en[1].length > 52 || x.en[2].length > 64 || x.en[3].length > 62) long.push(h); // the last two may each run to two lines on the card
    if (!x.bodies.length) eq(x.zh[1], '今天没有星在这里。', 'bead: an empty house says it is empty');
  }
  eq(total, 10, 'bead: each of the ten bodies stands in exactly one house');
  eq(long.join(','), '', 'bead: no line is too long for the card');
  ok(B.list.slice(1).every(function (x) { var slow = x.bodies.length && x.bodies.every(function (n) { return ['uranus', 'neptune', 'pluto'].indexOf(n) >= 0; }); return !slow || x.zh[1].indexOf('这些年') === 0; }), 'bead: a house kept only by the slow planets says they have been there for years, and does not pass that off as today');
  eq(B.list.slice(1).filter(function (x) { return x.rel === 'same'; }).length, 1, 'bead: exactly one house has today’s Moon in it'); ok(B.list[B.home].rel === 'same' && B.list[(B.home + 5) % 12 + 1].rel === 'opp', 'bead: and the house across from it is told so');
  eq(B.dm, P1.dm, 'bead: it is the day master of the person it belongs to'); eq(E.BEAD_SELF.length, 10, 'bead: ten stems, ten lights');
  ok(E.BEAD_SELF.every(function (x, i) { return x[1].indexOf('我就是你：' + E.STEMS[i].zh) === 0 && x[0].indexOf('I am you: ') === 0 && len(x[1]) <= 24 && x[0].length <= 60; }), 'bead: each says which stem it is, in a line that fits');
  eq(B.self[1], E.BEAD_SELF[P1.dm][1], 'bead: and it says its own');
  ok(Bo.home !== B.home || Bo.list[1].sign !== B.list[1].sign, 'bead: another birthday counts its houses from another sign');
  const pairs = [].concat(E.BEAD_EASY, E.BEAD_MOON.slice(1), Object.keys(E.BEAD_RIDER).map(function (k) { return E.BEAD_RIDER[k]; }), E.BEAD_EMPTY, [E.BEAD_STILL], Object.keys(E.BEAD_MEAN).map(function (k) { return E.BEAD_MEAN[k]; }), Object.keys(E.BEAD_SAY).filter(function (k) { return k !== 'poke'; }).map(function (k) { return E.BEAD_SAY[k]; }), E.BEAD_SAY.poke);
  ok(pairs.every(function (l) { return l.length === 2 && l[0] && l[1] && len(l[1]) <= 24 && l[0].length <= 68; }), 'bead: every line in the tables comes in two languages and fits');
  ok(Object.keys(E.BEAD_MEAN).every(function (k) { return E.BEAD_MEAN[k][0].indexOf('{T}') > 0 && E.BEAD_MEAN[k][1].indexOf('{T}') > 0; }), 'bead: every meaning speaks of the house it is said in');
  eq(Object.keys(E.BEAD_MEAN).sort().join(), 'empty,jupiter,mars,mercury,mercuryR,moon,neptune,pluto,saturn,sun,uranus,venus', 'bead: there is a meaning for every body, for Mercury walking backward and for nobody');
  { // the chat: every house has lines of its own for each of the three tones, each line in two halves and two languages
    let bad = [], n = 0;
    for (let h = 1; h <= 12; h++) ['t', 'g', 'm'].forEach(function (k) { const V = E.BEAD_CHAT[h][k]; if (!V || V.length < 2) bad.push(h + k + ' has fewer than two'); (V || []).forEach(function (v, i) { n++;
      if (v.length !== 4 || !v.every(Boolean)) bad.push(h + k + i + ' is not four strings');
      if (v[1].indexOf('今天') < 0 || !/today/i.test(v[0])) bad.push(h + k + i + ' does not say today');
      if (v.join('').indexOf('月亮') >= 0 || /moon/i.test(v.join(''))) bad.push(h + k + i + ' names the Moon: it is the clock, not the subject');
      if (len(v[1]) > 24 || len(v[3]) > 26 || v[0].length > 64 || v[2].length > 62) bad.push(h + k + i + ' is too long: ' + len(v[1]) + ',' + len(v[3]) + ',' + v[0].length + ',' + v[2].length);
      if (/['"{}]/.test(v.join(''))) bad.push(h + k + i + ' has a straight quote or a blank left in it'); }); });
    eq(bad.join('; '), '', 'bead: all ' + n + ' lines of the chat are whole, say today, leave the Moon out and fit');
    const kb = []; ['sun', 'mars', 'venus', 'mercury', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].forEach(function (w) { ['t', 'g', 'm'].forEach(function (k) { const V = (E.BEAD_KEEP[w] || {})[k]; if (!V || V.length < 2) kb.push(w + k + ' has fewer than two'); (V || []).forEach(function (v, i) {
      if (v.length !== 2 || v[1].indexOf(E.PLANET_ZH[w]) !== 0 || v[0].indexOf(E.PLANET_EN[w]) < 0 || v[1].indexOf('今天') < 0 || !/today/i.test(v[0]) || len(v[1]) > 24 || v[0].length > 64 || /['"{}]/.test(v.join(''))) kb.push(w + k + i); }); }); });
    eq(kb.join(' '), '', 'bead: each of the nine bodies that can keep a house has its humours for today: kind, hard, not looking, two of each, by name');
    const all = []; for (let h = 1; h <= 12; h++) ['t', 'g', 'm'].forEach(function (k) { E.BEAD_CHAT[h][k].forEach(function (v) { all.push(v[1], v[3]); }); });
    eq(all.length, new Set(all).size, 'bead: no line of the chat is said in two places');
    eq(Object.keys(E.BEAD_TONE).sort().join(), 'bes,inc,opp,sex,sq,tri', 'bead: every way the Moon can stand to a house has a tone'); ok(E.BEAD_TONE.opp === 't' && E.BEAD_TONE.sq === 't' && E.BEAD_TONE.tri === 'g' && E.BEAD_TONE.sex === 'g' && E.BEAD_TONE.bes === 'm' && E.BEAD_TONE.inc === 'm', 'bead: across and square are hard, trine and sextile kind, and the two that cannot see each other are let be');
  }
  const S1 = E.beadTalk(P1, C, { mood: 'low', voice: false, transit: false });
  ok(S1.soft && S1.list.slice(1).every(function (x, i) { const h = i + 1, moonOrRetro = x.who === 'moon' || x.zh[1].indexOf('逆行') > 0;
    return x.zh.every(Boolean) && x.en.every(Boolean) && x.zh[1] === B.list[h].zh[1] && (moonOrRetro ? x.zh[3] === B.list[h].zh[3] && x.zh[2] === B.list[h].zh[2]
      : x.zh[2] === (x.who ? E.BEAD_KEEP[x.who][x.tone][0][1] : E.BEAD_CHAT[h][x.tone][0][1]) && (x.tone === 't' ? E.BEAD_EASY.some(function (e) { return e[1] === x.zh[3] && e[0] === x.en[3]; }) : x.zh[3] === E.BEAD_CHAT[h][x.tone][0][3])); }), 'bead: on a low day it still talks, takes the gentler line, and where today is hard on a house it only says to leave it');
  eq(new Set(S1.list.slice(1).filter(function (x) { return x.tone === 't' && x.who !== 'mercury'; }).map(function (x) { return x.zh[3]; })).size, S1.list.slice(1).filter(function (x) { return x.tone === 't' && x.who !== 'mercury'; }).length, 'bead: and no two houses are told to leave it in the same words');
  ok(S1.list.slice(1).some(function (x) { return x.tone === 't'; }) && B.list.slice(1).filter(function (x) { return x.tone === 't'; }).length === 3 && B.list.slice(1).filter(function (x) { return x.tone === 'g'; }).length === 4 && B.list.slice(1).filter(function (x) { return x.tone === 'm'; }).length === 4, 'bead: of the eleven houses the Moon is not in, three have a hard day, four a kind one, and four are let be');
  eq(E.beadTalk(P1, C, { mood: 'great', voice: false, transit: false }).list[B.home].zh[3], B.list[B.home].zh[3], 'bead: any other mood leaves its voice as it is');
  let retro = null, slow = 0, still = 0, many = null; // a day when Mercury walks backward in a house the Moon is not in
  for (let d = 0; d < 400 && !(retro && many); d++) {
    const c = E.context(new Date(2026, 0, 1 + d, 12)), m = E.planets(c.jd).filter(function (b) { return b.name === 'mercury'; })[0], t = E.beadTalk(P1, c, { voice: false, transit: false });
    if (m.retro && !retro) { const x = t.list.slice(1).filter(function (y) { return y.bodies.indexOf('mercury') >= 0; })[0]; if (x.bodies.indexOf('moon') < 0) retro = x; }
    if (!many) many = t.list.slice(1).filter(function (y) { return y.bodies.length > 3; })[0] || null;
  }
  ok(retro && retro.zh[3] === E.BEAD_RIDER.mercuryR[1] && retro.zh[1].indexOf('水星（逆行）') > 0 && retro.zh[2] === E.BEAD_MEAN.mercuryR[1].replace('{T}', E.BEAD_HOUSE[retro.house][3]), 'bead: Mercury walking backward is said to be walking backward, in all three lines');
  ok(many && /等都在这里。$/.test(many.zh[1]) && /and others are here (today|this month|these weeks|this year|these two years|these years)\.$/.test(many.en[1]) && len(many.zh[1]) <= 20, 'bead: a crowded house names three and says there are more');
  const seen = {};
  for (let d = 0; d < 60; d++) { const t = E.beadTalk(P1, E.context(new Date(2026, 5, 1 + d, 12)), { voice: false, transit: false }); t.list.slice(1).forEach(function (x) { if (x.who && /jupiter|saturn|uranus|neptune|pluto/.test(x.who)) { slow++; if (x.rel === 'tri') still++; seen[x.house + x.zh[2]] = 1; } }); }
  ok(slow > 0 && still > 0 && still < slow && Object.keys(seen).length >= 12, 'bead: a slow planet’s house does not say the same thing every single day: what it says turns with the Moon (' + still + ' of ' + slow + ' days in step, ' + Object.keys(seen).length + ' different readings)');
  // how the day stands to you, and what the bead makes of the mood you give
  {
    const kinds = {}, words = {}; let clash = null, join = null;
    for (let d = 0; d < 120; d++) { const c = E.context(new Date(2026, 0, 1 + d, 12)), l = E.dayLuck(P1, c); kinds[l.kind] = (kinds[l.kind] || 0) + 1; words[l.word] = 1; if (l.word === 'clash') clash = [c, l]; if (l.word === 'join') join = [c, l]; ok(l.zh && l.en, 'luck: day ' + d + ' is said in both languages'); }
    eq(Object.keys(kinds).sort().join(), 'plain,rough,smooth', 'luck: over four months there are days that help, days that press and plain days');
    ok(clash && E.mod(clash[0].pillar.branch - P1.pillars.day.branch, 12) === 6 && clash[1].kind !== 'smooth', 'luck: a day whose branch stands opposite the person’s own is a clash, and never a smooth day unless the stem makes up for it'.slice(0, 80));
    ok(join && E.mod(join[0].pillar.branch + P1.pillars.day.branch, 12) === 1 && join[1].kind !== 'rough', 'luck: a day whose branch pairs with the person’s own is a joining');
    eq(Object.keys(words).length, 7, 'luck: all seven ways a day can stand to a person turn up');
    ['smooth', 'rough', 'plain'].forEach(function (k) { ['up', 'calm', 'tired', 'low', 'restless'].forEach(function (m) { const l = E.BEAD_REACT[k][m]; ok(l && l.length === 2 && l[0] && l[1] && len(l[1]) <= 24 && l[0].length <= 68, 'react: a ' + k + ' day and a ' + m + ' mood have a line that fits'); }); });
    eq(E.beadTalk(P1, C).react, null, 'react: with no mood given it has nothing to react to');
    ['low', 'tired', 'calm', 'great', 'celebrating', 'restless'].forEach(function (m) { const t = E.beadTalk(P1, C, { mood: m }); ok(t.react && t.react === E.BEAD_REACT[t.luck.kind][{ great: 'up', celebrating: 'up' }[m] || m], 'react: mood ' + m + ' is held against the day'); });
    eq(E.BEAD_REACT.smooth.low[1], '诶？不对啊。今天明明挺顺的，你怎么 emo 了？', 'react: a day that helps and a low mood: it is surprised, as asked');
    ok(Object.keys(E.BEAD_CARD).sort().join() === 'drink,eat,go,stay' && Object.keys(E.BEAD_CARD).every(function (k) { return E.BEAD_CARD[k].every(function (l) { return l.length === 2 && l[0] && l[1] && len(l[1]) <= 24 && l[0].length <= 68; }); }), 'card: it has a word for each kind of picture card');
  }
}

// The tests of a stream go under its own mark below.
// ---- [tests:guardian] ----
{ // the guardian of the day: one of the person's own ten, by the closest angle of today's Moon
  const P1 = E.person(1995, 6, 15), P2 = E.person(1988, 11, 2), nat = E.planets(P1.jd), seen = {}, tones = {}, pairs = {}; let changes = 0, last = null, maxOrb = 0, bad = [];
  eq(E.guardianOfDay(null, E.context(new Date(2026, 11, 9, 12))), null, 'guardian: no birthday, nobody on duty');
  for (let d = 0; d < 84; d++) {
    const c = E.context(new Date(2026, 11, 9 + d, 12)), g = E.guardianOfDay(P1, c), g2 = E.guardianOfDay(P1, E.context(new Date(2026, 11, 9 + d, 21, 30))), w = E.guardianWords(g);
    if (JSON.stringify(g) !== JSON.stringify(g2)) bad.push('day ' + d + ' is not one guardian from noon to night');
    const b = nat.filter(function (x) { return x.name === g.who; })[0], sep = Math.abs(E.mod(b.lon - c.moonLon + 180, 360) - 180);
    if (!b || [0, 60, 90, 120, 180].indexOf(g.angle) < 0 || Math.abs(Math.abs(sep - g.angle) - g.orb) > 1e-6) bad.push('day ' + d + ': the angle is not the one the sky shows');
    nat.forEach(function (x) { const s2 = Math.abs(E.mod(x.lon - c.moonLon + 180, 360) - 180); [0, 60, 90, 120, 180].forEach(function (a) { if (Math.abs(s2 - a) < g.orb - 1e-6) bad.push('day ' + d + ': ' + x.name + ' stands closer'); }); });
    if (g.house !== E.mod(b.sign - P1.sunSign, 12) + 1 || g.tone !== E.GUARD_TONE[g.angle]) bad.push('day ' + d + ': house or humour is wrong');
    if (!w.why[0] || !w.why[1] || !w.post[0] || !w.post[1] || /\{[PQNK]\}/.test(w.why.join('') + w.post.join('')) || w.why[1].indexOf(E.PLANET_ZH[g.who]) < 0 || w.post[1].indexOf('住在第') < 0) bad.push('day ' + d + ': its words are not whole');
    seen[g.who] = (seen[g.who] || 0) + 1; tones[g.tone] = 1; pairs[g.who + g.house] = 1; maxOrb = Math.max(maxOrb, g.orb); if (last && last !== g.who) changes++; last = g.who;
  }
  eq(bad.slice(0, 4).join('; '), '', 'guardian: over twelve weeks, every day has one guardian, truly the closest, with its house and its words');
  eq(Object.keys(seen).length, 10, 'guardian: in twelve weeks all ten have had their day (' + JSON.stringify(seen) + ')');
  ok(changes >= 70, 'guardian: it is a different one nearly every day (' + changes + ' changes in 84 days)'); ok(maxOrb < 8, 'guardian: the one on duty is always close to an angle (worst ' + maxOrb.toFixed(1) + ' degrees)');
  eq(Object.keys(tones).sort().join(), 'hard,kind,with', 'guardian: some days beside you, some kind, some out of temper'); eq(Object.keys(pairs).length, 10, 'guardian: each of the ten keeps one house, always the same');
  const a = [], b2 = []; for (let d = 0; d < 28; d++) { const c = E.context(new Date(2026, 11, 9 + d, 12)); a.push(E.guardianOfDay(P1, c).who); b2.push(E.guardianOfDay(P2, c).who); }
  ok(a.join() !== b2.join(), 'guardian: another birthday has another roster');
  const timed = E.planets(P1.jd - 0.4), gt = E.guardianOfDay(P1, E.context(new Date(2026, 11, 9, 12)), timed); ok(gt && timed.some(function (x) { return x.name === gt.who; }), 'guardian: with the hour of birth known, the bodies of that hour are used');
}

{ // the one on duty speaks for the day: her line closes every house; the colour of the day
  const P1 = E.person(1995, 6, 15), len = function (x) { return Array.from(x).length; }, bad = [];
  Object.keys(E.GUARD_VOICE).forEach(function (w) { const V = E.GUARD_VOICE[w];
    ['with', 'kind', 'hard'].forEach(function (k) { if (!V.hello[k] || !V.hello[k][0] || !V.hello[k][1] || len(V.hello[k][1]) > 22 || V.hello[k][0].length > 56) bad.push(w + ' hello ' + k); });
    if (!V.wear || V.wear[0].indexOf('{C}') < 0 || V.wear[1].indexOf('{C}') < 0) bad.push(w + ' wear');
    (V.soft || []).forEach(function (l, i) { if (!l[0] || !l[1] || len(l[1]) > 26 || l[0].length > 62) bad.push(w + ' soft ' + i); });
    for (let h = 1; h <= 12; h++) ['t', 'g', 'm', 'h'].forEach(function (k) { const l = V.house[h][k]; if (!l || !l[0] || !l[1]) bad.push(w + h + k + ' missing'); else if (len(l[1]) > 26 || l[0].length > 62) bad.push(w + h + k + ' too long ' + len(l[1]) + '/' + l[0].length); else if (/['"{}]/.test(l[0] + l[1])) bad.push(w + h + k + ' has a straight quote'); }); });
  eq(bad.join('; '), '', 'voice: every guardian whose lines are written has all of them: a greeting for each humour, the colour, and four lines for each of twelve houses, both languages, to fit');
  let voiced = null, moonDay = null; const dayOf = {};
  for (let d = 0; d < 120; d++) { const c = E.context(new Date(2026, 11, 9 + d, 12)), g = E.guardianOfDay(P1, c); if (!dayOf[g.who]) dayOf[g.who] = c; if (g.who === 'saturn' && !voiced) voiced = c; if (g.who === 'moon' && !moonDay) moonDay = c; }
  ok(voiced && moonDay && Object.keys(dayOf).length === 10, 'voice: within four months every one of the ten takes a day');
  eq(Object.keys(E.GUARD_VOICE).sort().join(' '), 'jupiter mars mercury moon neptune pluto saturn sun uranus venus', 'voice: all ten have their lines written');
  ok(Object.keys(dayOf).every(function (w) { const B = E.beadTalk(P1, dayOf[w]); return B.guard.who === w && B.guard.voiced && B.guard.hello[1] === E.GUARD_VOICE[w].hello[B.guard.tone][1] && B.wear.say[1].indexOf(B.wear.zh) >= 0 && B.list.slice(1).every(function (x, i) { const k = x.rel === 'same' ? 'h' : x.tone; return x.zh[3] === E.GUARD_VOICE[w].house[i + 1][k][1] && x.en[3] === E.GUARD_VOICE[w].house[i + 1][k][0]; }); }), 'voice: on each one’s own day the greeting, the colour and the last line of every house are in that one’s voice');
  (function () { const said = {}; let same = 0; Object.keys(E.GUARD_VOICE).forEach(function (w) { for (let h = 1; h <= 12; h++) ['t', 'g', 'm', 'h'].forEach(function (k) { const z = E.GUARD_VOICE[w].house[h][k][1]; if (said[z] && said[z] !== w) same++; said[z] = w; }); }); eq(same, 0, 'voice: no two of them say the same line'); })();
  const A = E.beadTalk(P1, voiced), A0 = E.beadTalk(P1, voiced, { voice: false }), M = E.beadTalk(P1, moonDay);
  ok(A.guard.who === 'saturn' && A.guard.voiced && A.guard.hello[1] === E.GUARD_VOICE.saturn.hello[A.guard.tone][1] && A.guard.post[1].indexOf('住在第') > 0, 'voice: on her day Saturn is named, greets in her humour, and says where she lives');
  ok(A.list.slice(1).every(function (x, i) { const h = i + 1, k = x.rel === 'same' ? 'h' : x.tone; return x.zh[3] === E.GUARD_VOICE.saturn.house[h][k][1] && x.en[3] === E.GUARD_VOICE.saturn.house[h][k][0] && x.zh[0] === A0.list[h].zh[0] && x.zh[1] === A0.list[h].zh[1] && x.zh[2] === A0.list[h].zh[2]; }), 'voice: on her day the last line of every house is hers, and the plain lines before it are as they were');
  ok(M.list.slice(1).every(function (x, i) { const h = i + 1, k = x.rel === 'same' ? 'h' : x.tone; return x.zh[3] === E.GUARD_VOICE.moon.house[h][k][1]; }) && M.list[M.home].zh[3] === E.BEAD_MOON[M.home][1], 'voice: on the Moon’s day every house closes in her voice, and where she is she says what she has always said');
  ok(A0.guard && A0.guard.who === 'saturn' && !A0.guard.voiced && A0.guard.hello === null && A0.list.slice(1).some(function (x, i) { return x.zh[3] !== A.list[i + 1].zh[3]; }), 'voice: with the voice turned off the bead speaks as itself, and the one on duty is still named');
  let lowDay = voiced; for (let d = 0; d < 400; d++) { const c = E.context(new Date(2026, 11, 9 + d, 12)); if (E.guardianOfDay(P1, c).who === 'saturn' && (function (k) { return k >= 2 && k <= 3; })(E.beadTalk(P1, c).list.slice(1).filter(function (x) { return x.tone === 't' && x.zh[1].indexOf('逆行') < 0; }).length)) { lowDay = c; break; } } // she has three ways of saying leave it: a day with two or three hard houses
  const L = E.beadTalk(P1, lowDay, { mood: 'low' }), hardOnes = L.list.slice(1).filter(function (x) { return x.tone === 't' && x.zh[1].indexOf('逆行') < 0; });
  ok(hardOnes.length >= 2 && hardOnes.every(function (x) { return E.GUARD_VOICE.saturn.soft.some(function (l) { return l[1] === x.zh[3]; }); }) && new Set(hardOnes.map(function (x) { return x.zh[3]; })).size === hardOnes.length, 'voice: on a low day Saturn does not check: where today is hard she only says to leave it, each time in other words');
  const seen = {}; let agree = 0, days = 0;
  for (let d = 0; d < 40; d++) { const now = new Date(2026, 11, 9 + d, 19), c = E.context(now), w = E.wearOfDay(P1, c), b = E.beadTalk(P1, c); seen[w.el] = 1; days++;
    if (E.ELS.indexOf(w.el) < 0 || !w.zh || !w.en || w.rgb.length !== 3 || b.wear.el !== w.el || b.wear.say[1].indexOf(w.zh) < 0 || /\{C\}/.test(b.wear.say.join(''))) bad.push('wear day ' + d);
    const card = E.drawCard({ y: 1995, m: 6, d: 15, gender: 'f', mood: 'calm', system: 'bazi', where: 'anywhere', restrictions: {} }, now), lw = E.words(card, 'zh').lucky; if (lw && lw.name === w.zh) agree++; }
  eq(bad.join('; '), '', 'wear: every day has its colour, one of the five, and the one on duty says it'); ok(Object.keys(seen).length >= 3, 'wear: the colour changes from day to day: for one day master it is one of three (' + Object.keys(seen).join(' ') + ')');
  eq(agree, days, 'wear: the colour to wear is the same lucky colour the drink is chosen by');
}

// ---- [tests:sky] ----


// ---- [tests:bazi] ----


// ---- [tests:drink] ----


// ---- [tests:plate] ----


// ---- [tests:energy] ----
(function () { // what they have left: the second answer. Sixty for what they said, forty for the chart; with little left, nowhere far, and with nothing left, nowhere
  const TAGS = ['bold', 'playful', 'share', 'quiet', 'classic', 'adventurous', 'clean', 'comforting', 'indulgent', 'signature'];
  const me = { y: 1995, m: 6, d: 15, gender: 'f', system: 'mix', where: 'anywhere' }, HOURS = [9, 13, 16, 20, 23]; // the made-up person; one hour in each time of day
  const when = (d, hr) => new Date(2026, 11, 9 + d, hr, 0), card = (extra, d, hr) => E.drawCard(Object.assign({}, me, extra), when(d, hr));
  const ids = (c) => ['go', 'eat', 'drink'].map((k) => (c.picks[k] ? c.picks[k].id : '-')).join('/'), near0 = (a, b) => Math.abs(a - b) < 1e-9;

  // effort
  const outings = E.DO.filter((it) => it.kind === 'do'), stays = E.DO.filter((it) => it.kind === 'stay');
  eq(outings.filter((it) => !(E.EFFORT[it.id] >= 1 && E.EFFORT[it.id] <= 5 && E.EFFORT[it.id] % 1 === 0)).map((it) => it.id).join(' '), '', 'energy: every outing has an effort of its own, a whole number from 1 to 5');
  eq(Object.keys(E.EFFORT).filter((id) => !outings.some((it) => it.id === id)).join(' '), '', 'energy: no effort is kept for an outing that is not in the list');
  ok(outings.length === 44 && outings.every((it) => E.effortOf(it) === E.EFFORT[it.id]) && stays.length === 5 && stays.every((it) => E.effortOf(it) === 1), 'energy: an outing takes what the table says, and staying in takes 1');
  eq(Object.keys(E.EFFORT_STYLE).sort().join(), TAGS.slice().sort().join(), 'energy: each of the ten tags moves the effort of a dish or a drink, and nothing else does');
  ok(E.GEN.concat(E.MENU).every((it) => { const x = E.effortOf(it); return x >= 1 && x <= 5; }), 'energy: every dish and drink has an effort from 1 to 5');
  const byId = (id) => E.GEN.filter((it) => it.id === id)[0];
  ok(E.effortOf(byId('g-hot-pot')) === 5 && E.effortOf(byId('g-congee')) === 1 && near0(E.effortOf(byId('g-bagel')), 3.3) && near0(E.effortOf(byId('g-black-coffee')), 2), 'energy: a dish starts at 3 and its tags move it: hot pot 5 (share, bold, playful, held at the top), congee 1, a bagel 3.3, black coffee 2');
  ok(E.effortOf({ id: 'a-not-yet', kind: 'do', styles: ['bold', 'clean'] }) === 3.6, 'energy: an outing nobody has given a number yet gets one from its tags, as a dish does');

  // the weights
  eq(E.WEIGHT.user + E.WEIGHT.natal + E.WEIGHT.today, 100, 'energy: the weights sum to 100');
  ok(E.WEIGHT.user === 60 && E.WEIGHT.natal + E.WEIGHT.today === 40, 'energy: what they said counts 60, the chart 40');
  ok(E.energyShare(null) === 0 && E.energyShare(undefined) === 0 && near0(E.energyShare(1), 0.5) && near0(E.energyShare(0.4), 0.5) && near0(E.energyShare(0.2), 0.7) && near0(E.energyShare(0), 0.9), 'energy: its share of the sixty is nothing when it was not given, half when there is plenty, nine tenths when there is nothing left');
  ok([0, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.6, 1].every((e, i, a) => i === 0 || E.energyShare(e) <= E.energyShare(a[i - 1]) + 1e-12), 'energy: the less is left, the more of the sixty it takes');
  { // the sum itself, on a thing made up for the purpose
    const it = { id: 'x', kind: 'eat', cat: 'dinner', styles: ['quiet', 'clean'], flavor: ['salty'], color: ['dark'], temp: 'hot', has: [] };
    const all = { taste: true, mood: ['quiet', 'clean'], styles: ['quiet', 'clean'], chapter: ['clean', 'quiet'], flavor: 'salty', flavorW: 5, temp: 'hot', color: 'dark', lean: { quiet: 2 }, energy: null };
    const t = E.tasteOf(it, all);
    ok(near0(t.user, 1) && near0(t.natal, 1) && near0(t.today, 1) && near0(t.taste, 100) && t.priors === 0 && near0(t.total, 100), 'energy: a thing that fits the mood, the chart and the day in everything comes to a hundred');
    const none = E.tasteOf(it, { taste: true, mood: ['bold'], styles: ['bold'], chapter: [], flavor: 'sour', lean: { quiet: -2 }, energy: null });
    ok(none.user === 0 && none.natal === 0 && none.today === 0 && none.taste === 0, 'energy: and one that fits in nothing comes to nothing');
    const plain = E.tasteOf(it, { taste: true, mood: [], styles: [], chapter: [], energy: null });
    ok(near0(plain.user, 0.5) && near0(plain.today, 0.5) && near0(plain.taste, 60 * 0.5 + 25 * 0.5), 'energy: a mood with no styles, a slot with no lever and a day with no transits each count as half');
    const low = E.tasteOf(it, Object.assign({}, all, { energy: 0.25 })); // effort 1.6 against the 2 they have: fits 0.9; the energy takes 0.65 of the sixty
    ok(near0(low.user, 0.35 * 1 + 0.65 * 0.9), 'energy: what they said is the mood and the energy together, the energy weighing more the less of it there is (' + low.user + ')');
    const pr = E.tasteOf(Object.assign({}, it, { partner: true }), Object.assign({}, all, { cats: { dinner: 1 }, boost: { dinner: 3 } }));
    ok(near0(pr.priors, 6 * (0.6 + 1 + 3)) && near0(pr.taste, 100), 'energy: the time of day, a partner and the pull toward home are added on top, six to one of the old units, and are no part of the hundred');
    const sh = Object.assign({}, it, { share: true, styles: ['quiet'] }), alone = E.tasteOf(sh, { taste: true, mood: ['quiet', 'clean'], styles: [], chapter: [], share: -1.5, energy: null }), company = E.tasteOf(sh, { taste: true, mood: ['quiet', 'clean'], styles: [], chapter: [], share: 0.5, energy: null });
    ok(near0(alone.user, 0) && near0(company.user, 0.75), 'energy: a thing made for company loses when the mood is not for company and gains when it is');
  }
  const tones = {}; let trBad = [];
  for (let h = 1; h <= 12; h++) { if (!E.TR_STYLE[h]) { trBad.push('house ' + h); continue; } Object.keys(E.TR_STYLE[h]).forEach((k) => { tones[k] = 1; if ('gth'.indexOf(k) < 0) trBad.push(h + k); Object.keys(E.TR_STYLE[h][k]).forEach((tag) => { const v = E.TR_STYLE[h][k][tag]; if (TAGS.indexOf(tag) < 0 || !(Math.abs(v) > 0 && Math.abs(v) <= 1)) trBad.push(h + k + tag); }); }); }
  eq(trBad.join(' '), '', 'energy: every house leans the day toward tags that exist, by its tone (kind, hard, or the Moon in it)'); eq(Object.keys(tones).sort().join(''), 'ght', 'energy: all three tones lean');

  // no energy given: older callers
  const c0 = card({ mood: 'calm' }, 0, 20), cN = card({ mood: 'calm', energy: null }, 0, 20);
  ok(c0.energy === null && cN.energy === null && c0.stayIn === false && c0.near === false && ids(c0) === ids(cN) && c0.picks.go && c0.picks.eat && c0.picks.drink, 'energy: with no energy given nothing breaks: the card is whole, card.energy === null, and it is neither a stay-in nor a near one by rule');
  ok(['x', '', NaN, {}, true, Infinity].every((v) => { const c = card({ mood: 'calm', energy: v }, 0, 20); return c.energy === null && ids(c) === ids(c0); }), 'energy: what is not a number is no answer');
  ok(card({ mood: 'calm', energy: 7 }, 0, 20).energy === 1 && card({ mood: 'calm', energy: -3 }, 0, 20).energy === 0 && card({ mood: 'calm', energy: '0.5' }, 0, 20).energy === 0.5, 'energy: it is kept between 0 and 1');
  ok(['user', 'chart'].indexOf(c0.lead.go) >= 0 && ['user', 'chart'].indexOf(c0.lead.eat) >= 0 && ['user', 'chart'].indexOf(c0.lead.drink) >= 0, 'energy: the card says which had most say in each pick');

  // with nothing left: stay in. With little left: nowhere far
  const stayBad = [], nearBad = [], someBad = [], leadBad = []; let nStay = 0, dayStay = 0;
  for (const sys of systems) for (const b of [[1995, 6, 15], [2010, 6, 1], [1979, 12, 25], [2004, 2, 29]]) for (let d = 0; d < 8; d++) for (const hr of HOURS) for (const mood of moods) {
    const inp = { y: b[0], m: b[1], d: b[2], gender: 'f', mood, system: sys, where: 'anywhere' }, tag = [sys, b.join('-'), d, hr, mood].join(' ');
    const a = E.drawCard(Object.assign({ energy: 0.1 }, inp), when(d, hr)); nStay++; if (hr < 17) dayStay++;
    if (!a.picks.go || a.picks.go.kind !== 'stay' || a.stayIn !== true || a.near !== false) stayBad.push(tag);
    const n = E.drawCard(Object.assign({ energy: 0.3 }, inp), when(d, hr));
    if (!n.picks.go || E.effortOf(n.picks.go) > 2 || n.near !== true || n.stayIn !== false) nearBad.push(tag + ' ' + (n.picks.go && n.picks.go.id));
    const f = E.drawCard(Object.assign({ energy: 0.7 }, inp), when(d, hr));
    if (f.stayIn || f.near || !f.picks.go) someBad.push(tag);
    [a, n, f].forEach((c) => { ['go', 'eat', 'drink'].forEach((k) => { if (!c.picks[k] || ['user', 'chart'].indexOf(c.lead[k]) < 0) leadBad.push(tag + ' ' + k); }); });
  }
  eq(stayBad.length, 0, 'energy: with 0.1 left the outing is to stay in, on every day, at every time of day, in every mood (' + nStay + ' cards, ' + dayStay + ' of them by day); first: ' + stayBad.slice(0, 3).join(' | '));
  eq(nearBad.length, 0, 'energy: with 0.3 left the outing takes 2 or less and the card says near; first: ' + nearBad.slice(0, 3).join(' | '));
  eq(someBad.length, 0, 'energy: with 0.7 left the card is neither; first: ' + someBad.slice(0, 3).join(' | '));
  eq(leadBad.length, 0, 'energy: every pick is said to have gone by them or by the chart; first: ' + leadBad.slice(0, 3).join(' | '));
  { // the two lines, exactly
    const at15 = card({ mood: 'great', energy: 0.15 }, 1, 13), at16 = card({ mood: 'great', energy: 0.16 }, 1, 13), at40 = card({ mood: 'great', energy: 0.4 }, 1, 13), at41 = card({ mood: 'great', energy: 0.41 }, 1, 13);
    ok(at15.stayIn && !at15.near && at15.picks.go.kind === 'stay' && !at16.stayIn && at16.near && at40.near && E.effortOf(at40.picks.go) <= 2 && !at41.near && !at41.stayIn, 'energy: the lines are at 0.15 and at 0.4, and each is on the low side');
    const day = card({ mood: 'great', energy: 0.1 }, 1, 9), night = card({ mood: 'great', energy: 0.1 }, 1, 20);
    ok(E.words(day, 'zh').rows[0].label === '今天' && E.words(day, 'en').rows[0].label === 'Today' && E.words(night, 'zh').rows[0].label === '今晚' && E.words(night, 'en').rows[0].label === 'Tonight', 'energy: staying in is said for today by day, and for tonight at night');
    const venue = card({ mood: 'calm', energy: 0.1, where: 'venue' }, 1, 20);
    ok(venue.picks.go === null && venue.lead.go === null && !venue.stayIn && !venue.near && venue.picks.eat && venue.picks.drink && [E.words(venue, 'zh'), E.words(venue, 'en')].every((w) => !/undefined|NaN/.test(JSON.stringify(w)) && w.rows.length === 2 && ['go', 'eat', 'drink'].every((k) => w.reasons[k].indexOf('{') < 0)), 'energy: at a venue there is no outing to keep them from, and nothing breaks');
  }

  // the more is left, the more the outing takes
  const mean = {}, meanFood = {};
  [0.3, 0.6, 1].forEach((e) => { let s = 0, sf = 0, n = 0; for (let d = 0; d < 30; d++) for (const hr of HOURS) for (const mood of moods) { const c = card({ mood, energy: e }, d, hr); s += E.effortOf(c.picks.go); sf += E.effortOf(c.picks.eat) + E.effortOf(c.picks.drink); n++; } mean[e] = s / n; meanFood[e] = sf / (2 * n); mean.n = n; });
  ok(mean.n >= 200 && mean[0.3] < mean[0.6] && mean[0.6] < mean[1], 'energy: over ' + mean.n + ' cards each, the outing takes more the more is left: ' + mean[0.3].toFixed(2) + ' at 0.3, ' + mean[0.6].toFixed(2) + ' at 0.6, ' + mean[1].toFixed(2) + ' at 1.0');
  ok(meanFood[0.3] < meanFood[0.6] && meanFood[0.6] < meanFood[1], 'energy: and so do the dish and the drink: ' + meanFood[0.3].toFixed(2) + ', ' + meanFood[0.6].toFixed(2) + ', ' + meanFood[1].toFixed(2));

  // fixed once turned; the rules that are gates stay gates at every energy
  let same = true, alcBad = [], dietBad = [], alcSeen = 0, cards = 0;
  for (const e of [undefined, 0.1, 0.3, 0.8]) for (const sys of systems) for (const wh of wheres) for (const part of parts) for (const mood of moods) for (const b of [[1995, 6, 15], [2010, 6, 1], [2006, 3, 3]]) for (const R of [{}, { alcohol: true }, { vegan: true, gluten: true, nuts: true, spicy: true, pork: true, seafood: true }]) {
    const inp = { y: b[0], m: b[1], d: b[2], gender: 'f', mood, system: sys, where: wh, part, restrictions: R, energy: e }, c1 = E.drawCard(inp, evening), c2 = E.drawCard(inp, evening); cards++;
    if (ids(c1) !== ids(c2) || JSON.stringify(c1.lead) !== JSON.stringify(c2.lead) || c1.stayIn !== c2.stayIn || c1.near !== c2.near || c1.energy !== c2.energy || JSON.stringify(E.words(c1, 'zh')) !== JSON.stringify(E.words(c2, 'zh'))) same = false;
    const alc = hasAlc(c1), tag = [e, sys, wh, part, mood, b.join('-'), JSON.stringify(R)].join(' ');
    if (alc && (part !== 'dinner' && part !== 'late' || c1.age < 21 || mood === 'low' || R.alcohol)) alcBad.push(tag); if (alc) alcSeen++;
    ['eat', 'drink'].forEach((k) => { if (!c1.picks[k] || E.blocked(c1.picks[k], R)) dietBad.push(tag + ' ' + k); });
  }
  ok(same, 'energy: the same person, day, time of day, mood and energy always give the same card (' + cards + ' cards, each drawn twice)');
  eq(alcBad.length, 0, 'energy: at every energy, no alcohol before evening, under 21, on a low day, or for someone who does not drink; first: ' + alcBad.slice(0, 3).join(' | '));
  ok(alcSeen > 50, 'energy: and alcohol does appear where it is allowed (' + alcSeen + ' of ' + cards + ')');
  eq(dietBad.length, 0, 'energy: at every energy, no dish or drink breaks what they do not eat, and none is missing; first: ' + dietBad.slice(0, 3).join(' | '));

  // reasons: the card says whom it listened to, and claims the chart only where the chart led and the pick carries it
  const said = { heard: 0, chart: 0, stay: 0, near: 0 }, rBad = []; let nR = 0;
  for (const e of [undefined, 0.1, 0.3, 0.5, 1]) for (let d = 0; d < 20; d++) for (const hr of HOURS) for (const mood of moods) {
    const c = card({ mood, energy: e }, d, hr), z = E.words(c, 'zh'), w = E.words(c, 'en'), tag = [e, d, hr, mood].join(' '), M = E.MOODS[mood], n = e === undefined ? 0 : Math.round(1 + 4 * e); nR++;
    const heardZ = '你说' + M.zh + (e === undefined ? '。' : '，还剩 ' + n + ' 格劲。'), heardE = 'You said ' + M.en.toLowerCase() + (e === undefined ? '.' : ', ' + n + ' of 5 left.');
    ['go', 'eat', 'drink'].forEach((k) => {
      const rz = z.reasons && z.reasons[k], re = w.reasons && w.reasons[k], it = c.picks[k];
      if (!rz || !re || /[{}]|undefined|NaN/.test(rz + re)) { rBad.push(tag + ' ' + k + ' is not whole'); return; }
      const carries = k === 'eat' ? it.flavor.indexOf(c.attrs.flavor) >= 0 : k === 'drink' ? it.color.indexOf(c.attrs.luckyTag) >= 0 : it.styles.some((s) => c.attrs.styles.indexOf(s) >= 0);
      if (k === 'go' && c.stayIn) { said.stay++; if (rz !== '劲见底了，今天哪也别去。' || re !== 'You are running on empty: stay in today.') rBad.push(tag + ' stay'); }
      else if (k === 'go' && c.near) { said.near++; if (rz !== '劲不多，挑了近的、省劲的。' || re !== 'Not much left in you: something near and easy.') rBad.push(tag + ' near'); }
      else if (c.lead[k] === 'chart' && carries) { said.chart++; if (rz.indexOf(heardZ) === 0 || re.indexOf(heardE) === 0 || rz.indexOf('你说') === 0) rBad.push(tag + ' ' + k + ' should speak for the chart'); if (k === 'eat' && rz.indexOf('吃' + E.FLAVOR[c.attrs.flavor].zh + '的') < 0 || k === 'drink' && rz.indexOf('幸运色') < 0 || k === 'go' && rz !== E.HOUSES[c.attrs.house].zh) rBad.push(tag + ' ' + k + ' is not the chart’s own reason'); }
      else { said.heard++; if (rz.indexOf(heardZ) !== 0 || re.indexOf(heardE) !== 0) rBad.push(tag + ' ' + k + ' should say it listened: ' + rz + ' / ' + re);
        // and what it goes on to say of the pick must be true of the pick: a tag it carries, or (of an outing) what it takes
        const restZ = rz.slice(heardZ.length), restE = re.slice(heardE.length); let claims = 0;
        for (const t in E.WHY_STYLE) { const W = E.WHY_STYLE[t], food = k !== 'go' && W.length > 2, inZ = restZ.indexOf(W[food ? 3 : 1]) >= 0, inE = restE.indexOf(W[food ? 2 : 0]) >= 0; if (inZ !== inE) rBad.push(tag + ' ' + k + ' says ' + t + ' in one language only'); if (inZ) { claims++; if (it.styles.indexOf(t) < 0) rBad.push(tag + ' ' + k + ' claims ' + t + ' of ' + it.id); } }
        E.WHY_EFFORT.forEach((w, ef) => { if (w && restZ.indexOf(w[1]) >= 0) { claims++; if (k !== 'go' || Math.round(E.effortOf(it)) !== ef) rBad.push(tag + ' ' + k + ' claims effort ' + ef + ' of ' + it.id); } });
        if (restZ && !claims) rBad.push(tag + ' ' + k + ' says something of the pick that is no tag of it: ' + restZ); if (claims) said.told = (said.told || 0) + 1; }
    });
  }
  eq(rBad.length, 0, 'energy: every reason is whole in both languages; it is the chart’s only where the chart had most say and the pick carries what is claimed, and otherwise names the mood and how much is left; first: ' + rBad.slice(0, 3).join(' | '));
  ok(said.heard > 100 && said.chart > 100 && said.stay === nR / 5 && said.near === nR / 5, 'energy: all four kinds of reason turn up ' + JSON.stringify(said));
  ok(said.told > 0.9 * said.heard, 'energy: a card that went by what they said also says what of the pick answers it (' + said.told + ' of ' + said.heard + ')');

  // the chart's forty still shows: the dish has the day's flavour more often than one drawn blind from the same hour would
  { let hit = 0, blind = 0, n = 0; const EATS = { morning: ['breakfast'], lunch: ['lunch'], afternoon: ['snack', 'dessert'], dinner: ['dinner'], late: ['latebite', 'dessert', 'snack'] };
    for (const b of births) for (let d = 0; d < 30; d++) for (const hr of HOURS) { const c = E.drawCard({ y: b[0], m: b[1], d: b[2], gender: 'f', mood: moods[(d + hr) % moods.length], energy: 0.2 + 0.1 * (d % 9), system: 'mix' }, when(d, hr)), pool = E.GEN.filter((it) => it.kind === 'eat' && it.parts.indexOf(c.ctx.part) >= 0 && EATS[c.ctx.part].indexOf(it.cat) >= 0);
      n++; if (c.picks.eat.flavor.indexOf(c.attrs.flavor) >= 0) hit++; blind += pool.filter((it) => it.flavor.indexOf(c.attrs.flavor) >= 0).length / pool.length; }
    ok(hit > 1.3 * blind, 'energy: the day’s flavour is weighed, not dropped: ' + hit + ' of ' + n + ' dishes carry it, where a blind draw would give ' + blind.toFixed(0)); }

  // the mood alone (no energy given), the same every evening: the levers no longer turn the pool over, so one mood shows fewer things than it did. Counted here so that it is seen
  { const seenA = { go: {}, eat: {}, drink: {} };
    for (let i = 0; i < 60; i++) { const c = E.drawCard({ y: 1996, m: 1, d: 1, gender: 'f', mood: 'great', system: 'bazi' }, new Date(2026, 10, 1 + i, 20, 0)); ['go', 'eat', 'drink'].forEach((k) => { seenA[k][c.picks[k].id] = 1; }); }
    const nA = ['go', 'eat', 'drink'].map((k) => Object.keys(seenA[k]).length);
    ok(nA[0] >= 4 && nA[1] >= 4 && nA[2] >= 3, 'energy: with the mood alone, the same every evening, 60 evenings still bring a few different things (' + nA.join('/') + ' outings/dinners/drinks; it was 12/10/8 while the levers were gates)'); }
})();


console.log('\n' + passes + ' passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
