// Run: node test/nearby.test.js
// Real places near the person (src/nearby.js), checked against the engine of the demo page (lab8/nearby/engine-26a6015.js, the first
// <script> of demo/index.html on gh-pages at 26a6015). TS_ENGINE=<path to an engine .js, or to a page .html> checks it against another.
// The places are MADE UP (test/fixtures/nearby-made-up-*.json, written by lab8/nearby/make_fixtures.py): no real shop is in them.
// Birthdays are made up too, and only these: 1995-06-10, -12, -14, -15, -16, -18.
const fs = require('fs'), path = require('path'), vm = require('vm');
const T = require('../src/nearby.js');
function loadEngine(p) {
  if (!/\.html?$/.test(p)) return require(path.resolve(p));
  const html = fs.readFileSync(p, 'utf8'), m = /<script>([\s\S]*?)<\/script>/.exec(html), box = { module: { exports: {} } }; box.window = undefined;
  vm.runInNewContext(m[1], box); return box.module.exports;
}
const E = loadEngine(process.env.TS_ENGINE || path.join(__dirname, '..', 'lab8', 'nearby', 'engine-26a6015.js'));
let fails = 0, passes = 0;
function ok(cond, msg) { if (cond) { passes++; if (process.env.V && /\(\d/.test(msg)) console.log('ok    ' + msg); } else { fails++; console.log('FAIL  ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + '  (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
const FIX = {}; ['city', 'suburb', 'rural'].forEach(k => { FIX[k] = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'nearby-made-up-' + k + '.json'), 'utf8')); });
const BDAYS = [[1995, 6, 10], [1995, 6, 12], [1995, 6, 14], [1995, 6, 15], [1995, 6, 16], [1995, 6, 18]];
const MOODS = ['great', 'calm', 'tired', 'low', 'restless', 'celebrating'];
const places = k => T.parse(FIX[k], FIX[k].centre.lat, FIX[k].centre.lon);
function card(b, mood, energy, at, R) { return E.drawCard({ y: b[0], m: b[1], d: b[2], mood: mood, energy: energy, system: 'mix', gender: 'f', where: 'anywhere', restrictions: R || {} }, at); }
function pickFor(b, mood, energy, at, pl, R, extra) { const c = card(b, mood, energy, at, R); return { c: c, r: T.pick(Object.assign({ card: c, restrictions: R || {} }, extra || {}), pl, { at: at, engine: E }) }; }

// ---------- opening hours: 2026-12-21 is a Monday ----------
const d = (day, h, mi) => new Date(2026, 11, day, h, mi || 0); // 21 Mo, 22 Tu, 23 We, 24 Th, 25 Fr, 26 Sa, 27 Su
const HOURS = [
  ['24/7', d(21, 3), true],
  ['Mo-Fr 09:00-17:00', d(21, 12), true],
  ['Mo-Fr 09:00-17:00', d(21, 8, 59), false],
  ['Mo-Fr 09:00-17:00', d(21, 17), false],
  ['Mo-Fr 09:00-17:00', d(26, 12), false],
  ['Mo-Fr 09:00-17:00', d(27, 12), false],
  ['Mo-Fr 09:00-17:00; Sa 10:00-14:00', d(26, 11), true],
  ['Mo-Fr 09:00-17:00; Sa 10:00-14:00', d(26, 15), false],
  ['Sa,Su 10:00-16:00', d(27, 10, 30), true],
  ['Sa,Su 10:00-16:00', d(23, 10, 30), false],
  ['Mo,We,Fr 08:00-12:00', d(23, 9), true],
  ['Mo,We,Fr 08:00-12:00', d(22, 9), false],
  ['Mo-Fr 08:00-12:00,13:00-17:00', d(22, 12, 30), false],
  ['Mo-Fr 08:00-12:00,13:00-17:00', d(22, 13, 30), true],
  ['Mo-Fr 08:00-12:00, 13:00-17:00', d(22, 16, 59), true],
  ['Tu-Su 17:00-02:00', d(23, 1), true],          // Tuesday night, past midnight
  ['Tu-Su 17:00-02:00', d(22, 1), false],         // Monday night is not open
  ['Tu-Su 17:00-02:00', d(21, 1), true],          // Sunday night into Monday
  ['Tu-Su 17:00-02:00', d(21, 18), false],
  ['Mo-Su 11:00-24:00', d(22, 23, 59), true],
  ['Mo-Su 18:00-00:00', d(22, 23, 30), true],
  ['Mo-Su 18:00-26:00', d(23, 1, 30), true],
  ['Mo-Su 18:00-26:00', d(23, 2, 30), false],
  ['Mo-Fr 09:00-17:00; Su off', d(27, 12), false],
  ['Mo-Su 10:00-20:00; Th off', d(24, 12), false],
  ['Mo-Su 10:00-20:00; Th off', d(23, 12), true],
  ['Mo-Fr 09:00-18:00; PH off', d(21, 10), true],
  ['Sa,Su,PH 10:00-14:00', d(26, 11), true],
  ['Sa,Su,PH 10:00-14:00', d(22, 11), false],
  ['11:00-22:00', d(24, 21), true],
  ['11:00-22:00', d(24, 22, 30), false],
  ['Fr-Mo 10:00-18:00', d(27, 12), true],
  ['Fr-Mo 10:00-18:00', d(21, 12), true],
  ['Fr-Mo 10:00-18:00', d(23, 12), false],
  ['Mo-Fr 7:30-15:00', d(21, 7, 45), true],
  ['mo-fr 09:00-17:00', d(21, 9, 30), true],
  ['Mo-Fr: 09:00-17:00', d(21, 9, 30), true],
  ['Mo - Fr 09:00 - 17:00', d(21, 9, 30), true],
  ['Mo-Sa 10:00+', d(26, 15), true],
  ['Mo-Fr 09:00-17:00, Sa 10:00-12:00', d(26, 11), true],
  ['Mo-Fr 09:00-17:00, Sa 10:00-12:00', d(25, 16), true],
  ['Apr-Oct Mo-Su 10:00-18:00', d(22, 12), false],                     // December: out of season
  ['Apr-Oct Mo-Su 10:00-18:00', new Date(2026, 6, 14, 12), true],
  ['Mo-Su 10:00-20:00; Dec 25 off', d(25, 12), false],
  ['Mo-Su 10:00-20:00; Dec 25 off', d(24, 12), true],
  ['sunrise-sunset', d(22, 12), true],
  ['sunrise-sunset', d(22, 23), false],
  ['sunrise-sunset', d(22, 18, 30), null],                             // near sunset: cannot tell
  ['off', d(22, 12), false],
  ['closed', d(22, 12), false],
  ['Mo-Fr 09:00-17:00 || "by appointment"', d(21, 10), true],
  ['"by appointment"', d(21, 10), null],
  ['week 1-53 Mo 10:00-12:00', d(21, 10), null],
  ['Mo[1] 10:00-12:00', d(21, 10), null],
  ['', d(21, 10), null],
  ['Mo-Fr', d(22, 3), true],
];
HOURS.forEach(([h, t, want]) => eq(T.openAt(h, t), want, 'openAt ' + JSON.stringify(h) + ' at ' + t.toString().slice(0, 21)));
ok(HOURS.length >= 30, 'at least 30 opening-hours strings are tried (' + HOURS.length + ')');
eq(T.openAt(undefined, d(21, 10)), null, 'no hours given: cannot tell');

// ---------- kinds ----------
const PIC = new Set(fs.readdirSync(path.join(__dirname, '..', 'docs', 'pic')).map(f => f.replace(/\.webp$/, '')));
const PARTS = ['morning', 'lunch', 'afternoon', 'dinner', 'late'];
const count = { go: 0, eat: 0, drink: 0 }, ids = new Set();
T.KINDS.forEach(k => {
  count[k.slot]++; ok(!ids.has(k.id), 'kind id once: ' + k.id); ids.add(k.id);
  ok(['go', 'eat', 'drink'].includes(k.slot), 'kind slot: ' + k.id);
  ok(typeof k.zh === 'string' && /[\u4e00-\u9fff]/.test(k.zh) && typeof k.en === 'string' && /[A-Za-z]/.test(k.en), 'kind has both names: ' + k.id);
  ok(PARTS.some(p => k.parts[p] > 0), 'kind is open to some hour: ' + k.id);
  ok(k.effort >= 1 && k.effort <= 5, 'kind effort 1 to 5: ' + k.id);
  // the icon decision: one of her 152, or a new one to be drawn, with one of hers standing in and a brief of what to draw
  if (/^k-/.test(k.icon)) { ok(k.icon === 'k-' + k.id && PIC.has(k.stand) && /[\u4e00-\u9fff]/.test(k.draw), 'new icon decided, stand-in exists, brief written: ' + k.id); }
  else ok(PIC.has(k.icon), 'her icon exists for ' + k.id + ': ' + k.icon);
  if (k.id !== 'stay') { ok(k.osm.length > 0, 'kind has OSM rules: ' + k.id); ok(Array.isArray(k.google), 'kind has a Google list: ' + k.id); }
  if (k.slot === 'go' && k.id !== 'stay') ok(!!k.el && !!k.wel, 'an outing has its elements: ' + k.id);
  if (k.slot !== 'go' && k.id !== 'restaurant') ok(k.flavor.length > 0 && k.color.length > 0, 'a dish or drink kind has flavour and colour: ' + k.id);
});
ok(T.KINDS.length >= 50 && T.KINDS.length <= 72, 'about 50 to 70 kinds (' + T.KINDS.length + ': go ' + count.go + ', eat ' + count.eat + ', drink ' + count.drink + ')');
T.KINDS.filter(k => k.google.length).forEach(k => eq(T.googleKindOf([k.google[0]]) && T.googleKindOf([k.google[0]]).id, k.id, 'Google type maps back to its kind: ' + k.id));
ok(T.googleTypes('eat').length > 20 && T.googleTypes('go').length > 20, 'Google includedTypes listed for the slots');

// ---------- radius ----------
// the owner's distances (12-22): almost empty, stay in; under half, 3 km; about half, 5 km; full, 10 km and the better place leads
eq(T.radiusFor(0), 0, 'no energy: look nowhere'); eq(T.radiusFor(0.15), 0, 'energy 0.15: stay in');
eq(T.radiusFor(0.3), 3000, 'under half: within 3 km'); eq(T.radiusFor(0.4), 3000, 'energy 0.4: still under half');
eq(T.radiusFor(0.5), 5000, 'about half: within 5 km'); eq(T.radiusFor(0.7), 5000, 'energy 0.7: about half');
eq(T.radiusFor(0.95), 10000, 'full: 10 km'); eq(T.radiusFor(null), 3000, 'not asked: the circle fetched in full'); eq(T.radiusFor(7), 10000, 'out of range is clamped');
eq(T.travel(1500).walk, true, 'up to 2 km a place is a walk'); eq(T.travel(1500).min, 24, 'a walk of 1.5 km is 24 minutes');
eq(T.travel(6000).walk, false, 'past 2 km it is a ride'); eq(T.travel(6000).min, 25, 'a ride of 6 km is about 25 minutes (rough)'); eq(T.rideMinutes(10000), 40, 'a ride of 10 km is about 40 minutes');

// ---------- the request ----------
const q = T.overpassQuery(37.787961234, -122.407549876, 1500);
ok(/around:1500,37\.788,-122\.408\)/.test(q), 'coordinates leave rounded to three decimals');
ok(!/37\.78796|122\.40754/.test(q), 'the unrounded position is not in the request');
ok(/\[timeout:25\]/.test(q) && /\[out:json\]/.test(q), 'timeout and JSON');
ok(!/->\.ring/.test(q) && !/wikidata/.test(q), 'within 3 km there is no far ring');
const q10 = T.overpassQuery(37.787961234, -122.407549876, 10000);
ok(/nwr\["amenity"[^\n]*\["name"\]\(around:3000,37\.788,-122\.408\)/.test(q10), 'at 10 km every kind is still asked only within 3 km');
ok(/\["wikidata"\]\(around:10000,37\.788,-122\.408\)/.test(q10) && /\["wikipedia"\]\(around:10000,/.test(q10), 'the far ring asks only for notable places (wikidata or wikipedia) out to 10 km');
ok(/nwr\["tourism"~"\^\(museum\|gallery\|viewpoint\|aquarium\)\$"\]\["name"\]\["wikidata"\]/.test(q10) && !/\["shop"[^\n]*\["wikidata"\]/.test(q10), 'the far ring is only the kinds worth a trip');
ok(/\(\.trip; - \.all;\)->\.ring;\n\.ring out center tags 200;/.test(q10), 'the far ring leaves out what the circle has, and is bounded');
ok((q10.match(/\[out:json\]/g) || []).length === 1, 'still one request');
ok(/out center tags 300;[\s\S]*out center tags 300;/.test(q), 'two bounded outputs: near ring and the rest');
ok(/nwr\["amenity"~"\^\(/.test(q) && /nwr\["leisure"/.test(q) && /\["name"\]/.test(q), 'one request names every key, named places only');
ok((q.match(/\[out:json\]/g) || []).length === 1, 'one request for all kinds');

// ---------- reading ----------
const city = places('city');
const byName = n => city.filter(p => p.name === n);
eq(city.filter(p => !p.name).length, 0, 'no nameless place kept');
eq(byName('Lantern Ramen').length, 1, 'a place mapped twice is kept once');
eq(byName('Penthouse Pool').length, 0, 'a private pool is dropped');
eq(byName('Shut Door Bistro').length, 0, 'a place closed for good is dropped');
eq(byName('Lanternmere Mart').length, 0, 'a shop that is no kind of ours is dropped');
[['Lantern Ramen', 'ramen'], ['Pearl Cloud Boba', 'bubble_tea'], ['Via Corta', 'italian'], ['Cellar Door Wine Bar', 'wine_bar'], ['The Glass Owl', 'cocktail_bar'],
 ['Copper Tap Room', 'pub'], ['Lantern Izakaya', 'izakaya'], ['Quiet Leaf', 'vegetarian'], ['Night Spit Kebab', 'mediterranean'], ['Number Seven Kitchen', 'restaurant'],
 ['Still Point Yoga', 'yoga'], ['Iron Hour Lanternmere Gym', 'gym'], ['Sixpence Diner', 'brunch'], ['St. Lantern Church', 'worship'], ['Velvet Spoon Desserts', 'dessert']]
  .forEach(([n, k]) => eq(byName(n)[0] && byName(n)[0].kind, k, 'kind of ' + n));
ok(city.every((p, i) => i === 0 || p.dist >= city[i - 1].dist), 'places come nearest first');
ok(city.every(p => p.bearing >= 0 && p.bearing < 360 && p.dist >= 0), 'every place has a distance and a bearing');
const lr = byName('Lantern Ramen')[0]; ok(Math.abs(lr.dist - 220) < 3 && Math.abs(lr.bearing - 30) < 2, 'distance and bearing worked out right (220 m, 30 degrees)');
eq(places('rural').length, 4, 'the rural spot keeps four places');
// how good a place is: OpenStreetMap has no ratings, so a stand-in (and said to be one)
const mus = byName('Museum of Small Things')[0], nb = byName('Number Seven Kitchen')[0];
ok(mus.notable && mus.quality >= 0.85 && mus.qualityFrom === 'osm-stand-in', 'a notable museum with a website and hours counts as good (' + mus.quality + ')');
ok(!nb.notable && nb.quality <= 0.2, 'a restaurant with no cuisine and nothing else counts as little (' + nb.quality + ')');
eq(T.osmQuality({ wikidata: 'Q1', website: 'x', opening_hours: 'x', phone: 'x', cuisine: 'x', 'name:zh': 'x' }, T.kind('ramen')), 1, 'every sign present: 1');
eq(T.osmQuality({}, T.kind('restaurant')), 0, 'no sign: 0');
eq(T.providers.overpass.quality(mus), mus.quality, 'the provider gives the place\'s quality');
ok(T.providers.google.quality({ rating: 4.8, userRatingCount: 1200 }) > 0.8 && T.providers.google.quality({ rating: 3, userRatingCount: 900 }) === 0 && T.providers.google.quality({}) === 0.3, 'real ratings map to 0..1 the same way (written down, not used)');
eq(T.parse({ elements: [] }, 0, 0).length, 0, 'an empty answer gives nothing');

// ---------- gates ----------
const DAYS = []; for (let i = 0; i < 24; i++) DAYS.push(new Date(2026, 11, 1 + i));
function at(day, h, mi) { const t = new Date(day.getTime()); t.setHours(h, mi || 0, 0, 0); return t; }
const BARS = new Set(T.KINDS.filter(k => k.alcohol).map(k => k.id));
let n = 0, alcoholAtLunch = 0, alcoholLow = 0, alcoholNo = 0, alcoholUnder = 0, alcoholNight = 0;
DAYS.forEach((day, i) => BDAYS.forEach(b => {
  const pl = city;
  let r = pickFor(b, MOODS[i % 6], 0.8, at(day, 12, 30), pl).r; n++; if (r.drink && BARS.has(r.drink.kind) || r.go && BARS.has(r.go.kind)) alcoholAtLunch++;
  r = pickFor(b, 'low', 0.8, at(day, 21), pl).r; if (r.drink && BARS.has(r.drink.kind) || r.go && BARS.has(r.go.kind)) alcoholLow++;
  r = pickFor(b, 'great', 0.8, at(day, 21), pl, { alcohol: true }).r; if (r.drink && BARS.has(r.drink.kind) || r.go && BARS.has(r.go.kind)) alcoholNo++;
  r = pickFor(b, 'great', 0.8, at(day, 21), pl).r; if (r.drink && BARS.has(r.drink.kind)) alcoholNight++;
  // under 21: the same made-up birthday, on a card day of 2015, when she was twenty
  const young = new Date(2015, 5, 1 + i, 21); r = pickFor(b, 'great', 0.8, young, pl).r; if (r.drink && BARS.has(r.drink.kind) || r.go && BARS.has(r.go.kind)) alcoholUnder++;
}));
eq(alcoholAtLunch, 0, 'no drinking place by day (' + n + ' cards)');
eq(alcoholLow, 0, 'no drinking place on a low day');
eq(alcoholNo, 0, 'no drinking place for someone who does not drink');
eq(alcoholUnder, 0, 'no drinking place under 21');
ok(alcoholNight > 0, 'a drinking place does come up on a good night (' + alcoholNight + ' of ' + n + ')');
eq(E.alcoholRule([20], {}, 'great', 'dinner'), 'age', 'the engine itself says no to twenty');

// diet: across days, moods and both neighbourhoods, a picked kind never carries what the diet forbids, unless the place says it caters for it
const DIETS = [{ vegetarian: true }, { vegan: true }, { pork: true }, { beef: true }, { seafood: true }, { gluten: true }, { spicy: true }];
let dietBad = 0, dietN = 0;
['city', 'suburb'].forEach(k => { const pl = places(k); DIETS.forEach(R => DAYS.slice(0, 8).forEach((day, i) => [12, 19].forEach(h => {
  const r = pickFor(BDAYS[i % 6], MOODS[i % 6], 0.7, at(day, h), pl, R).r;
  ['eat', 'drink'].forEach(s => { if (!r[s]) return; dietN++; const kind = T.kind(r[s].kind), place = pl.find(p => p.id === r[s].id); if (T.blocked(kind, place, R)) dietBad++; });
}))); });
eq(dietBad, 0, 'no picked place breaks the diet (' + dietN + ' picks)');
eq(T.blocked(T.kind('ramen'), { tags: {} }, { pork: true }), true, 'ramen is out for no pork');
eq(T.blocked(T.kind('mediterranean'), { tags: { 'diet:halal': 'yes' } }, { pork: true }), false, 'a halal place passes no pork');
eq(T.blocked(T.kind('indian'), { tags: { 'diet:vegetarian': 'yes' } }, { vegetarian: true }), false, 'a place that serves vegetarians passes');
eq(T.blocked(T.kind('grill'), { tags: {} }, { vegetarian: true }), true, 'a steakhouse is out for a vegetarian');
eq(T.blocked(T.kind('bar'), { tags: {} }, { alcohol: true }), true, 'a bar is out for someone who does not drink');

// energy: nothing left gives staying in only, and nothing is looked up
{ const now = at(DAYS[3], 19); const { c, r } = pickFor(BDAYS[3], 'calm', 0, now, city);
  ok(r.stayIn && !r.go && !r.eat && !r.drink && r.radius === 0, 'energy zero: stay in, no place in any slot');
  ok(c.picks.go && c.picks.go.kind === 'stay', 'and the engine\'s own card says stay in'); }
{ let far = 0; DAYS.forEach((day, i) => { const r = pickFor(BDAYS[i % 6], MOODS[i % 6], 0.3, at(day, 13), city).r; SLOTS().forEach(s => { if (r[s] && r[s].dist > 3000) far++; }); if (r.go && T.kind(r.go.kind).effort > 2) far++; });
  eq(far, 0, 'under half: nothing past 3 km, no outing that takes more than two'); }
{ let far = 0; DAYS.forEach((day, i) => { const r = pickFor(BDAYS[i % 6], MOODS[i % 6], 0.55, at(day, 13), city).r; SLOTS().forEach(s => { if (r[s] && r[s].dist > 5000) far++; }); });
  eq(far, 0, 'about half: nothing past 5 km'); }
// full: how good the place is leads, distance hardly counts. Two places alike but for that: a notable one 6 km off, a bare one 1 km off.
{ const mk = (id, dist, q, notable) => ({ id: id, name: id, nameZh: '', nameEn: '', kind: 'museum', lat: 0, lon: 0, dist: dist, bearing: 90, hours: '24/7', tags: {}, quality: q, notable: notable });
  let fullWins = 0, halfNear = 0, n = 0, said = 0;
  DAYS.forEach((day, i) => BDAYS.forEach(b => { n++;
    let r = pickFor(b, 'great', 0.95, at(day, 13), [mk('famous', 6000, 0.9, true), mk('plain', 1000, 0.15, false)]).r;
    if (r.go && r.go.id === 'famous') { fullWins++; if (/有名的地方/.test(r.go.why.zh) && /坐车约 \d+ 分钟/.test(r.go.why.zh) && /粗估/.test(r.go.why.zh) && /well-known place/.test(r.go.why.en) && /by car or train/.test(r.go.why.en)) said++; }
    const sea = (id, dist, q, notable) => Object.assign(mk(id, dist, q, notable), { kind: 'seafood' });
    r = pickFor(b, 'great', 0.3, at(day, 13), [sea('famous', 2500, 0.9, true), sea('plain', 500, 0.15, false)]).r; if (r.eat && r.eat.id === 'plain') halfNear++;
  }));
  ok(fullWins / n > 0.8, 'full: the notable place 6 km off wins over a bare one 1 km off on most days (' + fullWins + ' of ' + n + ')');
  ok(said === fullWins, 'and its reason says it is well known, with a rough ride time, in both languages (' + said + ' of ' + fullWins + ')');
  ok(halfNear / n > 0.7, 'under half: distance counts as effort, the nearer dinner wins over a famous one 2.5 km off (' + halfNear + ' of ' + n + ')'); }
function SLOTS() { return ['go', 'eat', 'drink']; }

// closed places are never picked, and nothing is picked at an hour its kind is shut to, or outside the radius
{ let bad = 0, picks = 0; ['city', 'suburb', 'rural'].forEach(k => { const pl = places(k); DAYS.forEach((day, i) => [7, 9, 12, 15, 18, 21, 23, 1].forEach(h => {
    const now = at(day, h, 20), { c, r } = pickFor(BDAYS[(i + h) % 6], MOODS[(i + h) % 6], ((i * 7 + h) % 10) / 10 + 0.05, now, pl);
    SLOTS().forEach(s => { const p = r[s]; if (!p) return; picks++; const place = pl.find(x => x.id === p.id), arrive = new Date(now.getTime() + (p.walk || p.ride) * 60000);
      if (T.openAt(place.hours, arrive) === false || T.openAt(place.hours, new Date(arrive.getTime() + 30 * 60000)) === false) bad++;
      if (!(T.kind(p.kind).parts[c.ctx.part] > 0)) bad++; if (p.dist > r.radius) bad++; if (T.kind(p.kind).slot !== s) bad++; });
  })); });
  eq(bad, 0, 'never a shut place, a kind shut to the hour, a place past the radius or in the wrong slot (' + picks + ' picks)'); }

// the engine said stay in (tired evening): the go slot is left to it
{ let left = 0, tried = 0; DAYS.forEach((day, i) => BDAYS.forEach(b => { const { c, r } = pickFor(b, 'tired', 0.6, at(day, 20), city); if (c.picks.go && c.picks.go.kind === 'stay') { tried++; if (r.go) left++; } }));
  eq(left, 0, 'where the engine stays in, no outing is put over it (' + tried + ' such cards)'); }

// ---------- determinism and stability ----------
{ const now = at(DAYS[5], 19, 40), c = card(BDAYS[2], 'celebrating', 0.9, now), first = JSON.stringify(T.pick({ card: c }, city, { at: now, engine: E }));
  let same = 0; for (let i = 0; i < 1000; i++) if (JSON.stringify(T.pick({ card: card(BDAYS[2], 'celebrating', 0.9, now) }, city, { at: now, engine: E })) === first) same++;
  eq(same, 1000, 'the same input gives the same three places, 1000 times');
  const shuffled = city.slice().reverse(); eq(JSON.stringify(T.pick({ card: c }, shuffled, { at: now, engine: E })), first, 'the order the places come in does not matter'); }
{ let moved = 0, cases = 0, won = 0;
  DAYS.forEach((day, i) => [9, 13, 19, 22].forEach(h => {
    const now = at(day, h), c = card(BDAYS[i % 6], MOODS[(i + h) % 6], 0.9, now), base = T.pick({ card: c }, city, { at: now, engine: E });
    T.KINDS.filter(k => k.id !== 'stay').forEach((k, j) => {
      const extra = { id: 'n' + (8000000000 + j), name: 'Made-up Newcomer ' + j, nameZh: '', nameEn: '', kind: k.id, lat: 0, lon: 0, dist: 2000 + (j * 37) % 900, bearing: (j * 53) % 360, hours: '24/7', tags: {} };
      const r = T.pick({ card: c }, city.concat([extra]), { at: now, engine: E }); cases++;
      SLOTS().forEach(s => { if (r[s] && r[s].id === extra.id) { won++; return; } if (JSON.stringify(r[s] && r[s].id) !== JSON.stringify(base[s] && base[s].id)) moved++; });
    });
  }));
  eq(moved, 0, 'adding a far place that does not win never changes a pick (' + cases + ' additions, ' + won + ' of them won their slot)'); }

// ---------- the lucky direction ----------
// Two places alike in all but their bearing: one in today's lucky quarter, one opposite. Over many card days the lucky one wins most.
{ const b = BDAYS[3]; let days = 0, luckyWins = 0, centreDays = 0, nearWins = 0;
  for (let i = 0; i < 120; i++) {
    const day = new Date(2026, 0, 1 + i * 3), now = at(day, 13), c = card(b, 'calm', 0.6, now), L = T.luckyDir(E, c); if (!L) continue;
    const twin = (id, brg, dist) => ({ id: id, name: id, nameZh: '', nameEn: '', kind: 'cafe', lat: 0, lon: 0, dist: dist, bearing: brg, hours: '24/7', tags: {} });
    if (L.centre) { centreDays++; const r = T.pick({ card: c }, [twin('n1', 90, 300), twin('n2', 90, 1100)], { at: now, engine: E }); if (r.drink && r.drink.id === 'n1') nearWins++; continue; }
    days++; const r = T.pick({ card: c }, [twin('n1', L.b, 500), twin('n2', (L.b + 180) % 360, 500)], { at: now, engine: E }); if (r.drink && r.drink.id === 'n1') luckyWins++;
  }
  ok(days > 30 && luckyWins / days > 0.75, 'the place toward the lucky direction wins most days (' + luckyWins + ' of ' + days + ')');
  ok(centreDays > 5 && nearWins / centreDays > 0.6, 'on an earth day (stay close) the nearer wins most days (' + nearWins + ' of ' + centreDays + ')'); }
{ // and the reason names it when it is what decided
  let named = 0, decided = 0;
  for (let i = 0; i < 60; i++) { const day = new Date(2026, 1, 1 + i * 5), now = at(day, 13), c = card(BDAYS[i % 6], 'calm', 0.6, now), L = T.luckyDir(E, c); if (!L || L.centre) continue;
    const twin = (id, brg) => ({ id: id, name: id, nameZh: '', nameEn: '', kind: 'cafe', lat: 0, lon: 0, dist: 480, bearing: brg, hours: '24/7', tags: {} });
    const r = T.pick({ card: c }, [twin('n1', L.b), twin('n2', (L.b + 180) % 360), twin('n3', (L.b + 90) % 360)], { at: now, engine: E });
    if (r.drink && r.drink.id === 'n1') { decided++; if (r.drink.why.zh.indexOf('幸运方位' + L.zh) >= 0 && r.drink.why.en.indexOf('lucky direction, ' + L.en) >= 0) named++; } }
  ok(decided > 10 && named === decided, 'the reason says "toward today\'s lucky direction" in both languages when that decided it (' + named + ' of ' + decided + ')'); }

// ---------- words, keeping, overlay, fallback ----------
{ const now = at(DAYS[9], 19, 15), c = card(BDAYS[0], 'great', 0.8, now), r = T.pick({ card: c }, city, { at: now, engine: E });
  SLOTS().forEach(s => { const p = r[s]; ok(!!p, 'a dense block fills ' + s); if (!p) return;
    ok(/[\u4e00-\u9fff]/.test(p.why.zh) && /[a-z]/.test(p.why.en) && /[\u4e00-\u9fff]/.test(p.note.zh) && /[a-z]/i.test(p.note.en), 'reason and note in both languages: ' + s);
    ok((p.walk >= 1 || p.ride >= 5) && /分钟/.test(p.note.zh) && /minutes/.test(p.note.en), 'note says how far: ' + s); ok(/[东南西北]/.test(p.dir.zh) && /north|south|east|west/.test(p.dir.en), 'which way, in words: ' + s); });
  const kept = T.keep(r), txt = JSON.stringify(kept);
  ok(txt.indexOf(String(FIX.city.centre.lat)) < 0 && txt.indexOf(String(FIX.city.centre.lon)) < 0, 'what is kept does not hold the person\'s position');
  ok(!/"lat"|"lon"/.test(txt), 'what is kept holds no coordinates at all');
  const c2 = card(BDAYS[0], 'great', 0.8, now); T.overlay(c2, kept, E);
  const wz = E.words(c2, 'zh'), we = E.words(c2, 'en');
  SLOTS().forEach(s => { const row = wz.rows.find(x => x.key === s), rowE = we.rows.find(x => x.key === s); if (!kept[s]) return;
    eq(row.title, kept[s].nameZh || kept[s].name, 'the card\'s Chinese title is the place: ' + s); eq(rowE.title, kept[s].nameEn || kept[s].name, 'the English title is the place: ' + s);
    eq(row.note, kept[s].note.zh, 'the note under it: ' + s); ok(PIC.has(c2.picks[s].id), 'the card shows one of her pictures: ' + s + ' ' + c2.picks[s].id); });
  if (kept.drink && kept.drink.alcohol) ok(c2.picks.drink.has.indexOf('alcohol') >= 0, 'a drinking place still marks the card 21+');
  const have = {}; PIC.forEach(id => { have[id] = 1; }); const c3 = card(BDAYS[0], 'great', 0.8, now);
  T.overlay(c3, { go: Object.assign({}, kept.go || {}, { kind: 'park', icon: 'k-park', note: { zh: '公园', en: 'Park' }, name: 'x' }) }, E, have);
  eq(c3.picks.go.id, 'a-picnic', 'an icon not yet drawn shows its stand-in'); }
{ const now = at(DAYS[2], 12), c = card(BDAYS[1], 'calm', 0.6, now);
  const r0 = T.pick({ card: c }, [], { at: now, engine: E }); ok(!r0.go && !r0.eat && !r0.drink, 'no places: every slot keeps the card\'s own pick');
  const r1 = T.pick({ card: c }, null, { at: now, engine: E }); ok(!r1.go && !r1.eat && !r1.drink, 'no answer at all: the same');
  const r2 = T.pick({}, city, { at: now, engine: E }); ok(!r2.go && !r2.eat && !r2.drink, 'no card: nothing');
  const rr = T.pick({ card: c }, places('rural'), { at: now, engine: E }); ok(rr.eat && rr.eat.kind === 'brunch' && rr.eat.ride > 0, 'the rural spot: the diner 2.6 km off is within a calm day\'s 5 km, by car');
  ok(rr.go && rr.go.kind === 'worship', 'the rural spot: the chapel is the outing');
  const rt = T.pick({ card: card(BDAYS[1], 'calm', 0.3, now) }, places('rural'), { at: now, engine: E }); ok(rt.eat && rt.eat.dist <= 3000, 'the rural spot, under half: the diner is still within 3 km');
  const rz = T.pick({ card: card(BDAYS[1], 'calm', 0.6, at(DAYS[2], 20)) }, places('rural'), { at: at(DAYS[2], 20), engine: E }); ok(!rz.eat, 'the rural spot at night: the diner is shut, the card keeps its dish'); }

// ---------- asking for the position: the phone's own dialog, no gesture, not where it is refused ----------
function fakeNav(state, answer) {
  const calls = [];
  return { calls: calls, geolocation: { getCurrentPosition: (ok, err, opt) => { calls.push(opt); if (answer === 'fix') setTimeout(() => ok({ coords: { latitude: 1.23456, longitude: 4.56789 } }), 1); else if (answer) setTimeout(() => err({ code: answer }), 1); } },
    permissions: state === undefined ? undefined : { query: q => { calls.query = q; return state === 'throws' ? Promise.reject(new Error('no')) : Promise.resolve({ state: state }); } } };
}
const ASKS = [];
function asked(state, answer, want, msg) { ASKS.push(new Promise(res => { const nav = fakeNav(state, answer); let n = 0; T.ask(nav, (err, fix) => { n++; setTimeout(() => { want(nav, err, fix, n); res(); }, 5); }); })); }
asked('denied', 'fix', (nav, err) => { eq(err, 'denied', 'refused in the browser: no dialog is asked for'); eq(nav.calls.length, 0, 'and getCurrentPosition is never called'); });
asked('granted', 'fix', (nav, err, fix, n) => { eq(err, null, 'already allowed: the position comes'); ok(fix && fix.lat === 1.23456, 'the fix is handed over as it is, to be used at once'); eq(n, 1, 'the answer comes once');
  ok(nav.calls.length === 1 && nav.calls[0].enableHighAccuracy === false && nav.calls[0].timeout === 8000 && nav.calls[0].maximumAge === 600000, 'asked once, coarse, 8 s, a fix up to 10 minutes old'); eq(nav.calls.query && nav.calls.query.name, 'geolocation', 'the Permissions API is asked about geolocation'); });
asked('prompt', 1, (nav, err) => { eq(nav.calls.length, 1, 'not yet decided: the dialog is asked for'); eq(err, 'denied', 'and "Don\'t Allow" is told as denied'); });
asked(undefined, 3, (nav, err) => { eq(nav.calls.length, 1, 'no Permissions API (older Safari): the dialog is asked for'); eq(err, 'timeout', 'no fix in time is told as timeout'); });
asked('throws', 2, (nav, err) => { eq(nav.calls.length, 1, 'a Permissions API that fails: the dialog is still asked for'); eq(err, 'unavailable', 'no position is told as unavailable'); });
T.ask({}, err => eq(err, 'none', 'no geolocation at all: nothing asked'));
// the page hooks ask by the system dialog, on load, with no line to tap; keep nothing of the position; credit OpenStreetMap on the card
{ const patch = fs.readFileSync(path.join(__dirname, '..', 'lab8', 'nearby', 'page.patch'), 'utf8'), added = patch.split('\n').filter(l => /^\+[^+]/.test(l)).join('\n');
  ok(/NB\.ask\(/.test(added) && /nearStart\(\)/.test(added), 'the page asks through TSNearby.ask, from nearStart()');
  ok(/ticks > 2/.test(added), 'only after its first frames are drawn');
  ok(!/nearBtn|addEventListener\('click'/.test(added), 'no line to tap, no gesture: the system dialog comes by itself');
  ok(!/localStorage|sessionStorage/.test(added), 'nothing of the position or the places goes into storage');
  ok(/© OpenStreetMap/.test(added) && /nearCredit/.test(added), 'OpenStreetMap is credited on a card that shows a real place');
  ok(/NB\.radiusFor\(1\)/.test(added), 'the places are fetched at once, with the largest radius'); }

// ---------- the provider, without the network ----------
{ let sent = null; const fake = (url, o) => { sent = { url: url, body: decodeURIComponent(o.body.slice(5)), method: o.method }; return Promise.resolve({ ok: true, json: () => Promise.resolve(FIX.suburb) }); };
  T.providers.overpass.search(42.449412345, -71.230512345, 1500, null, { fetch: fake, day: 'test' }).then(list => {
    eq(sent.method, 'POST', 'Overpass is asked by POST'); ok(/around:1500,42\.449,-71\.231/.test(sent.body), 'the provider sends the position rounded');
    ok(!/42\.4494123|71\.2305123/.test(sent.body), 'and never the unrounded one');
    ok(list.length === 23 && list[0].dist < 200, 'its answer is read and measured from the unrounded position (' + list.length + ')');
    return T.providers.google.search().then(() => ok(false, 'Google must not run'), () => ok(true, 'Google is not enabled'));
  }).then(() => Promise.all(ASKS)).then(done, err => { ok(false, 'provider threw ' + err); done(); });
}
function done() {
  console.log('\n' + passes + ' passed, ' + fails + ' failed');
  process.exit(fails ? 1 : 0);
}
