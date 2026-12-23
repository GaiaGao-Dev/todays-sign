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

// ---------- map tiles ----------
// The tiles here are MADE UP and encoded on the spot by tile() below, from invented shops: none is a copy of a downloaded one.
function pb() { // a very small protobuf writer
  const out = [];
  const w = { varint(n) { n = BigInt(n); while (n > 127n) { out.push(Number(n & 127n) | 128); n >>= 7n; } out.push(Number(n)); return w; }, key(f, t) { return w.varint(f * 8 + t); }, bytes(f, b) { w.key(f, 2).varint(b.length); for (const x of b) out.push(x); return w; }, str(f, s) { return w.bytes(f, Buffer.from(s, 'utf8')); }, num(f, n) { return w.key(f, 0).varint(n); }, done: () => Uint8Array.from(out) };
  return w;
}
const zig = n => n < 0 ? -n * 2 - 1 : n * 2;
function tile(layers, extra) { // { name: [{ id, x, y, t, type }] } -> the bytes of a tile; x and y from 0 to 1 within it
  const T0 = pb();
  Object.keys(layers).forEach(name => {
    const L = pb(), keys = [], vals = [], feats = layers[name].map(f => { const tags = []; Object.keys(f.t).forEach(k => { let i = keys.indexOf(k); if (i < 0) i = keys.push(k) - 1; let j = vals.findIndex(v => v === f.t[k]); if (j < 0) j = vals.push(f.t[k]) - 1; tags.push(i, j); }); return { f, tags }; });
    L.num(15, 2).str(1, name);
    feats.forEach(({ f, tags }) => { const F = pb(), t = pb(), g = pb(); if (f.id) F.num(1, f.id); tags.forEach(x => t.varint(x)); F.bytes(2, t.done()).num(3, f.type || 1); g.varint(9).varint(zig(Math.round(f.x * 4096))).varint(zig(Math.round(f.y * 4096))); F.bytes(4, g.done()); L.bytes(2, F.done()); });
    keys.forEach(k => L.str(3, k));
    vals.forEach(v => { const V = pb(); if (typeof v === 'string') V.str(1, v); else if (typeof v === 'boolean') V.num(7, v ? 1 : 0); else if (Number.isInteger(v) && v >= 0) V.num(5, v); else if (Number.isInteger(v)) V.num(6, zig(v)); else { const d = Buffer.alloc(8); d.writeDoubleLE(v); V.key(3, 1); const head = V.done(); L.bytes(4, Uint8Array.from([...head, ...d])); return; } L.bytes(4, V.done()); });
    L.num(5, 4096); T0.bytes(3, L.done());
  });
  return Uint8Array.from([...T0.done(), ...(extra || [])]);
}
{ const bytes = tile({ streets: [{ id: 5, x: 0.1, y: 0.1, t: { name: 'Lantern Street' } }], poi: [{ id: 123456789011, x: 0.25, y: 0.75, t: { name: 'Café Ämne 灯笼', 'class': 'cafe', subclass: 'cafe', rank: 7, layer: -2, open: true, w: 1.5 } }, { id: 22, x: -0.125, y: 1.125, t: { name: 'Over the Edge', subclass: 'bar' } }, { id: 31, x: 0.5, y: 0.5, t: { subclass: 'bar' } }, { id: 42, x: 0.5, y: 0.5, type: 3, t: { name: 'An area' } }] });
  const r = T.readTile(bytes, ['poi']), q = r.poi;
  eq(Object.keys(r).join(), 'poi', 'only the layer asked for is read'); eq(q.length, 2, 'only named points are kept (not a nameless one, not an area)');
  eq(q[0].id, 123456789011, 'a number past 32 bits is read whole'); eq(q[0].t.name, 'Café Ämne 灯笼', 'names in any script'); eq(q[0].x + ',' + q[0].y, '0.25,0.75', 'where it stands in the square');
  eq([q[0].t.rank, q[0].t.layer, q[0].t.open, q[0].t.w].join(), '7,-2,true,1.5', 'numbers, negative ones, booleans and fractions'); eq(q[1].x + ',' + q[1].y, '-0.125,1.125', 'a point a little outside its square');
  eq(Object.keys(T.readTile(new Uint8Array(0), ['poi'])).length, 0, 'an empty tile is no tile of ours, and no error');
  eq(T.readTile(tile({ poi: [{ id: 11, x: 0, y: 0, t: { name: 'A' } }] }, [40, 1]), ['poi']).poi.length, 1, 'fields it does not know are stepped over');
  let threw = 0; [bytes.slice(0, bytes.length - 9), Uint8Array.from(Buffer.from('<html>429 Too Many Requests</html>')), Uint8Array.from([26, 200, 1, 2])].forEach(b => { try { T.readTile(b, ['poi']); } catch (e) { threw++; } }); eq(threw, 3, 'a tile cut short, or a page of HTML in its place, is refused and never half believed'); }
{ const u = [40.7359, -73.9911], t = T.tileAt(u[0], u[1]); eq(Math.floor(t.x) + '/' + Math.floor(t.y), '4824/6158', 'the square Union Square in New York stands in'); ok(Math.abs(T.latAt(t.y) - u[0]) < 1e-9 && Math.abs(T.lonAt(t.x) - u[1]) < 1e-9, 'and back again');
  eq(JSON.stringify(T.ownSquares(u[0], u[1])), '[[4824,6158],[4825,6158],[4824,6159],[4825,6159]]', 'its own square first, then the three nearest (it stands in the lower right of its square)');
  eq(T.ringSquares(u[0], u[1], 1).length, 8, 'the ring round it is eight squares'); eq(T.ringSquares(u[0], u[1], 2).length, 16, 'the next is sixteen');
  const p = T.towards(u[0], u[1], 90, 4000); ok(Math.abs(T.distance(u[0], u[1], p.lat, p.lon) - 4000) < 1 && Math.abs(T.bearing(u[0], u[1], p.lat, p.lon) - 90) < 0.1, 'four kilometres east is four kilometres east');
  eq(T.luckySquares(u[0], u[1], { b: 0 }, 3000).length, 0, 'within 3 km no square is fetched far out'); eq(T.luckySquares(u[0], u[1], { b: 0 }, 5000).length, 1, 'for 5 km, one along the lucky direction');
  const far = T.luckySquares(u[0], u[1], { b: 0 }, 10000); eq(far.length, 3, 'for 10 km, three'); ok(far.every(q => q[0] === 4824 && q[1] < 6157), 'all of them to the north when the direction is north');
  eq(T.luckySquares(u[0], u[1], { centre: true }, 10000).length, 0, 'on a day that says stay close, none'); eq(T.ownSquares(10, 179.9999).map(q => q[0]).join(), '16383,0,16383,0', 'across the date line the squares go on'); }
// the two sources put together
const SHOP = (n, x, y, t) => ({ id: n * 10 + 1, x, y, t }), P0 = [4824, 6158], NEARBY = q => { const la = T.latAt(P0[1] + q.y), lo = T.lonAt(P0[0] + q.x); return [la, lo]; };
{ const st = new T.Store(), at0 = NEARBY({ x: 0.5, y: 0.5 });
  st.add('openfreemap', P0[0], P0[1], { poi: [
    SHOP(1, 0.5, 0.52, { name: 'Lantern Table', 'class': 'restaurant', subclass: 'restaurant', name_en: 'Lantern Table', 'name:zh': '灯笼食堂', 'name:latin': 'Lantern Table' }), SHOP(2, 0.52, 0.5, { name: 'Museum of Doors', 'class': 'museum', subclass: 'museum', 'name:fr': 'Musée des portes', 'name:de': 'Türenmuseum', 'name:ja': 'ドアの博物館', 'name:ru': 'Музей дверей', 'name:es': 'Museo de las puertas' }),
    SHOP(3, 0.51, 0.51, { name: 'A Bank', 'class': 'bank', subclass: 'bank' }), SHOP(4, 0.49, 0.5, { name: 'Lantern Chapel', 'class': 'place_of_worship', subclass: 'christian' }), SHOP(5, 0.5, 0.49, { name: 'Page and Lamp', 'class': 'library', subclass: 'books' }), SHOP(6, 0.48, 0.49, { name: 'Tai Lantern Sichuan Cuisine', 'class': 'restaurant', subclass: 'restaurant' }),
    SHOP(9, 0.53, 0.5, { name: '7 Lantern Alley', 'class': 'restaurant', subclass: 'restaurant' })], park: [SHOP(7, 0.45, 0.45, { name: 'Lantern Woods', 'class': 'nature_reserve' }), SHOP(8, 0.45, 0.46, { name: 'Lantern Historic District', 'class': 'historic_district' })] });
  st.add('versatiles', P0[0], P0[1], { pois: [SHOP(1, 0.5, 0.52, { name: 'Lantern Table', name_en: 'Lantern Table', amenity: 'restaurant', cuisine: 'japanese;ramen', housenumber: '12' }), SHOP(50, 0.5, 0.5, { name: 'Closed Since October', amenity: 'cafe' }), SHOP(51, 0.5, 0.5, { name: 'A School', amenity: 'school' })] });
  const pl = T.parse(st.elements(), at0[0], at0[1]), by = n => pl.find(p => p.name === n);
  eq(by('Lantern Table').kind, 'ramen', 'the cuisine from the one joins the name from the other, by their OSM number'); eq(by('Lantern Table').id, 'n1', 'and the place keeps that number'); eq(by('Lantern Table').nameZh, '灯笼食堂', 'its Chinese name'); eq(by('Lantern Table').nameEn, '', 'an English name that only repeats the name is not one');
  ok(!by('Closed Since October'), 'a shop only the older tiles still show has gone'); ok(!by('A Bank') && !by('A School') && !by('Lantern Historic District'), 'what is no kind of ours is left out');
  eq(by('Lantern Chapel').kind, 'worship', 'a chapel'); eq(by('Page and Lamp').kind, 'bookstore', 'a bookshop'); eq(by('Lantern Woods').kind, 'park', 'a nature reserve is a park'); eq(by('Tai Lantern Sichuan Cuisine').kind, 'chinese', 'a cuisine that is missing is taken from a name that says it outright'); eq(by('7 Lantern Alley').kind, 'restaurant', 'and not from one that does not');
  ok(by('Museum of Doors').notable && by('Museum of Doors').langs === 5, 'a museum named in five languages is well known'); ok(!by('Lantern Table').notable, 'a restaurant with one Chinese name is not');
  // what the question about the hours teaches
  st.learn([{ osm_type: 'node', osm_id: 1, extratags: { opening_hours: 'Mo-Su 11:00-22:00', website: 'https://lantern.example', 'roof:shape': 'flat' } }, { osm_type: 'node', osm_id: 9, extratags: { cuisine: 'pizza' } }], ['n1', 'n9', 'n5']);
  const p2 = T.parse(st.elements(), at0[0], at0[1]), b2 = n => p2.find(p => p.name === n);
  eq(b2('Lantern Table').hours, 'Mo-Su 11:00-22:00', 'the hours are learnt'); eq(b2('Lantern Table').tags['roof:shape'], undefined, 'and nothing that is of no use'); eq(b2('7 Lantern Alley').kind, 'pizza', 'a cuisine learnt so gives the place its kind'); ok(!b2('Page and Lamp'), 'a place asked about that the map no longer has is dropped'); ok(b2('Museum of Doors'), 'one that was not asked about stays');
  // the fallback's points have no number
  const s3 = new T.Store(); s3.add('openfreemap', P0[0], P0[1], { poi: [SHOP(1, 0.5, 0.52, { name: 'Lantern Table', 'class': 'restaurant', subclass: 'restaurant' })] });
  s3.add('osmf', P0[0], P0[1], { pois: [{ id: 0, x: 0.5001, y: 0.52, t: { name: 'Lantern Table', amenity: 'restaurant', cuisine: 'korean' } }, { id: 0, x: 0.9, y: 0.9, t: { name: 'Only There', amenity: 'cafe' } }] });
  const p3 = T.parse(s3.elements(), at0[0], at0[1]); eq(p3.length, 1, 'a square the fresher source has answered for is held to it'); eq(p3[0].kind, 'korean', 'a point with no number gives its cuisine to the place of the same name on the same spot');
  const s4 = new T.Store(); s4.add('osmf', P0[0], P0[1], { pois: [{ id: 0, x: 0.9, y: 0.9, t: { name: 'Only There', amenity: 'cafe' } }] }); const p4 = T.parse(s4.elements(), at0[0], at0[1]); eq(p4.length, 1, 'and where nothing else answered, it stands for itself'); eq(p4[0].id, 'x1', 'with a number that is not OSM\'s, so that nobody is asked about it');
}
// kinds the tiles cannot tell apart by their tags alone
[[{ shop: 'beauty', name: 'Pearl Nails' }, 'nails'], [{ shop: 'beauty', name: 'Stillwater Day Spa' }, 'spa'], [{ shop: 'beauty', name: 'Lash and Brow Club' }, null], [{ amenity: 'bar', name: 'Five Lantern Karaoke Lounge' }, 'karaoke'], [{ amenity: 'nightclub', name: 'The Lantern Jazz Club' }, 'live_music'], [{ amenity: 'bar', name: 'The Lantern' }, 'bar'],
 [{ leisure: 'park', name: 'Lantern Green' }, 'park'], [{ leisure: 'park', name: 'Lantern Playground' }, null], [{ leisure: 'park', name: 'Lantern Dog Run' }, null], [{ shop: 'chocolate', name: 'Cacao Lantern' }, 'dessert'], [{ amenity: 'fast_food', name: 'Lantern Express' }, null]]
  .forEach(([t, k]) => eq(T.kindOf(t) && T.kindOf(t).id, k, 'kind of "' + t.name + '"'));
// the name says more than the map's tag
[['Gong Cha', 'bubble_tea'], ['Heytea', 'bubble_tea'], ['Machi machi', 'bubble_tea'], ['一芳水果茶', 'bubble_tea'], ['Molly\u2019s Cupcakes', 'dessert'], ['Mango Mango', 'dessert'], ['Maxin Bakery', 'bakery'], ['12 Matcha', 'tea_house'], ['Kolkata Chai Co', 'tea_house'],
  ['Brooklyn Bagel & Coffee Company', 'cafe'], ['The Daily Grind', 'cafe'], ['Sweet Cake Coffee', 'cafe']].forEach(([n, k]) => eq((T.kindOf({ name: n, amenity: 'cafe' }) || {}).id, k, 'a café by the map, by its name: "' + n + '"'));
eq(T.kindOf({ name: 'Hindu Temple Canteen', amenity: 'food_court' }), null, 'a temple\u2019s canteen is no food hall'); eq((T.kindOf({ name: 'Canal Street Market Food Hall', amenity: 'food_court' }) || {}).id, 'food_hall', 'a food hall is one');
eq((T.kindOf({ name: 'Gong Cha', amenity: 'cafe', cuisine: 'bubble_tea' }) || {}).id, 'bubble_tea', 'a tea chain the map knows for one');
// counters behind an airport's gates, and a stadium's bars
{ const o = NEARBY({ x: 0.5, y: 0.5 }), m = (dx, dy) => ({ lat: o[0] + dy / 111320, lon: o[1] + dx / (111320 * Math.cos(o[0] * Math.PI / 180)) }), el = (id, d, tags) => Object.assign({ type: 'node', id, tags }, d);
  const list = T.parse({ elements: [el(1, m(3000, 0), { name: 'Lantern International', aeroway: 'aerodrome', iata: 'LNT' }), el(2, m(3400, 0), { name: 'Gate Nine Burger', amenity: 'fast_food', cuisine: 'burger' }), el(3, m(0, 900), { name: 'Lantern Arena', leisure: 'stadium' }), el(4, m(50, 950), { name: 'Section 12 Bar', amenity: 'bar' }), el(5, m(60, 960), { name: 'Arena Diner', amenity: 'restaurant', cuisine: 'diner', opening_hours: '24/7' }), el(6, m(0, 1300), { name: 'Corner Bar', amenity: 'bar' })] }, o[0], o[1]).map(p => p.name).sort().join();
  eq(list, 'Arena Diner,Corner Bar', 'no counter inside an airport, no bar of a stadium unless it keeps hours of its own'); }
// names
eq(JSON.stringify(T.namesOf({ name: '南灯包子铺 Nan Deng Dumplings' })), JSON.stringify({ name: '南灯包子铺 Nan Deng Dumplings', zh: '南灯包子铺', en: 'Nan Deng Dumplings' }), 'a name written in both is taken apart');
eq(T.namesOf({ name: 'Lantern House', 'name:zh': '灯笼楼' }).zh, '灯笼楼', 'the map\'s own Chinese name comes first'); eq(T.namesOf({ name: '灯笼楼', 'name:latin': 'Deng Long Lou' }).en, 'Deng Long Lou', 'a name with no Latin letters has a Latin form for the English card');
eq(T.namesOf({ name: '7茶 Seven' }).zh, '', 'one Chinese character is no Chinese name');
eq(T.namesOf({ name: 'Lantern Playhouse', 'name:zh': '灯笼剧院 (灯笼湖)' }).zh, '灯笼剧院', 'what an encyclopedia puts in brackets behind a name is left out'); eq(T.namesOf({ name: 'M', 'name:zh': '(灯)' }).zh, '(灯)', 'but a name that is all brackets stays');
{ const el = (id, t) => ({ type: 'node', id, lat: 40.7359, lon: -73.9911 + id / 1e3, tags: t }), got = {}; T.parse({ elements: [el(1, { name: "Lantern Gentlemen's Club", amenity: 'nightclub' }), el(2, { name: 'Museum of Sex', tourism: 'museum' }), el(3, { name: 'Lantern Burial Ground', leisure: 'park' }), el(4, { name: 'Lantern Memorial Park', leisure: 'park' }), el(5, { name: 'Sussex Lantern', amenity: 'pub' }), el(6, { name: 'Lantern Deli;La Linterna', amenity: 'fast_food', cuisine: 'sandwich' }),
  el(7, { name: 'Lantern Nail & Spa', shop: 'beauty' }), el(8, { name: 'Lantern Day Spa', shop: 'beauty' }), el(9, { name: 'Lantern Concert Hall', amenity: 'arts_centre' }), el(10, { name: 'Lantern Arts House', amenity: 'arts_centre' })] }, 40.7359, -73.9911).forEach(p => { got[p.id] = p.kind + '/' + p.name; });
  ok(!got.n1 && !got.n2, 'what is for adults only is offered to nobody'); ok(!got.n3 && got.n4, 'and a burial ground is no place for a picnic, though a memorial park is a park'); ok(/^pub/.test(got.n5), 'a county in a name is no harm'); eq(got.n6, 'deli/Lantern Deli', 'of two names in one the first');
  ok(/^nails/.test(got.n7) && /^spa/.test(got.n8), 'a nail salon that calls itself a spa is a nail salon'); ok(/^theatre/.test(got.n9) && /^gallery/.test(got.n10), 'a concert hall is no gallery, whatever the map calls it'); }
{ const el = (id, t) => ({ type: 'node', id, lat: 40.7359, lon: -73.9911 + 0.004 + id / 1e5, tags: t }), now = new Date(2026, 11, 2, 13, 0), two = T.parse({ elements: [el(1, { name: 'Taco Bell', amenity: 'fast_food', cuisine: 'mexican' }), el(2, { name: 'Lantern Taqueria', amenity: 'fast_food', cuisine: 'mexican' })] }, 40.7359, -73.9911), one = two.filter(p => p.name === 'Taco Bell'); let own = 0, any = 0, n = 0;
  BDAYS.forEach(b => ['calm', 'great', 'restless'].forEach(m => { const c = card(b, m, 0.6, now), r = T.pick({ card: c }, two, { at: now, engine: E }), q = T.pick({ card: c }, one, { at: now, engine: E }); n++; if (r.eat && r.eat.name === 'Lantern Taqueria') own++; if (q.eat) any++; }));
  ok(one[0].chain && one[0].big && !two.find(p => p.id === 'n2').chain, 'a big chain is known by its name, though it has one branch about'); ok(own > n * 0.8, 'and a place of its own goes before it (' + own + ' of ' + n + ')'); eq(any, n, 'but where there is nothing else it is let through'); }
{ const many = { 'name:de': 'x', 'name:fr': 'x', 'name:ru': 'x', 'name:ja': 'x', 'name:ko': 'x' }, el = (id, t) => ({ type: 'node', id, lat: 40.7359, lon: -73.9911 + id / 1e3, tags: t }), by = {};
  T.parse({ elements: [el(1, Object.assign({ name: 'The Last Lantern', amenity: 'bar', 'name:zh': '最后一盏灯' }, many)), el(2, { name: 'Lantern Noodles', amenity: 'restaurant', cuisine: 'noodle', 'name:zh': '灯笼面馆', 'name:en': 'Lantern Noodles' }), el(3, Object.assign({ name: 'Museum of Lanterns', tourism: 'museum', 'name:zh': '灯笼博物馆' }, many)), el(4, Object.assign({ name: '灯笼酒家 Lantern Hall', amenity: 'restaurant', 'name:zh': '灯笼酒家' }, many))] }, 40.7359, -73.9911).forEach(p => { by[p.id] = p.nameZh; });
  eq(by.n1, '', 'a bar named in many languages goes by the name on its sign, not by an encyclopedia\'s'); eq(by.n2, '灯笼面馆', 'the Chinese name a shop has of its own is used'); eq(by.n3, '灯笼博物馆', 'a museum keeps the name it is known by in Chinese'); eq(by.n4, '灯笼酒家', 'and what is on the sign always counts'); }
 eq(T.namesOf({ name: 'ラーメン 灯 Tomori' }).zh, '', 'a Japanese name is not taken for a Chinese one');
eq(T.shortName('Lantern Books'), 'Lantern Books', 'a short name is left alone'); eq(T.shortName('Coffee, Tea and Everything In Between - Lanternmere Square'), 'Coffee, Tea and Everything In Between', 'a long one first loses what trails it');
{ const l = T.shortName('The Metropolitan Conservatory of Botanical Sciences and Horticultural Research'); ok(l.length <= 46 && /[a-z]…$/.test(l) && !/ …$/.test(l), 'then it is cut at a word (' + l + ')'); }
eq(T.title({ name: 'Orthodox Cathedral of the Holy Lantern of Lanternmere' }, 'en'), 'Orthodox Cathedral of the Holy Lantern of Lanternmere', 'in the guardian\'s sentence a name is never cut');
{ const t = (p, z, n) => JSON.stringify(T.titles(p, z, n)), one = { name: 'Lantern Books' }, two = { name: 'Lantern Tea', nameZh: '灯笼茶' }, both = { name: '灯笼面馆 Lantern Noodles', nameZh: '灯笼面馆', nameEn: 'Lantern Noodles' }, zh = { name: '灯笼面馆' };
  eq(t(one, true, true), '["Lantern Books",""]', 'one name is said once'); eq(t(one, true, false), '["Lantern Books",""]', 'in Chinese only'); eq(t(one, false, true), '["","Lantern Books"]', 'and in English only');
  eq(t(two, true, true), '["灯笼茶","Lantern Tea"]', 'the Chinese name over the one on the sign'); eq(t(two, true, false), '["灯笼茶","Lantern Tea"]', 'in Chinese only too, for the sign is what one looks for'); eq(t(two, false, true), '["","Lantern Tea"]', 'in English only the sign alone');
  eq(t(both, true, false), '["灯笼面馆","Lantern Noodles"]', 'a sign in two languages gives both its halves'); eq(t(zh, false, true), '["","灯笼面馆"]', 'a sign in Chinese alone is shown as it is, in English too');
  const long = 'Orthodox Cathedral of the Holy Lantern of Lanternmere', l = T.titles({ name: long }, true, true), e = T.titles({ name: long }, false, true); eq(l.join(' '), long, 'a single long name goes on in the second line, whole'); eq(JSON.stringify(e), JSON.stringify(l), 'in English only too'); ok(l.every(x => x.length <= 46 && x.length > 12), 'and neither line is too long (' + l.join(' / ') + ')');
  const han = '灯笼湖'.repeat(10), h = T.titles({ name: han }, true, true); eq(h.join(''), han, 'and so does a long Chinese one'); ok(h.every(x => x.length <= 23), 'cut where a line ends');
  const huge = T.titles({ name: 'Lantern '.repeat(30).trim() }, true, true); ok(huge.every(x => x.length <= 46) && /…$/.test(huge[1]), 'a name longer than two lines is cut at the end of the second'); eq(T.titles({ name: 'The Lantern Lake Coffee Roasting Company of Old Town (Main Street)' }, true, true).join(' '), 'The Lantern Lake Coffee Roasting Company of Old Town', 'what trails it goes first'); }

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
ok(mus.quality >= 0.4 && mus.qualityFrom === 'osm-stand-in', 'a museum with an entry, a website and hours counts for something (' + mus.quality + ')');
ok(!nb.notable && nb.quality <= 0.2, 'a restaurant with no cuisine and nothing else counts as little (' + nb.quality + ')');
{ const all = { wikidata: 'Q1', website: 'x', opening_hours: 'x', phone: 'x', cuisine: 'x' }; 'zh en ja ko fr de es it pt ru ar he nl pl sv'.split(' ').forEach(l => { all['name:' + l] = 'x'; }); eq(T.osmQuality(all, T.kind('ramen')), 1, 'every sign present and a name in fifteen languages: 1'); eq(T.langCount({ 'name:zh': 'x', 'name:zh-Hans': 'x', 'name:zh-Hant': 'x', 'name:en': 'x', 'name:latin': 'x', 'name:etymology': 'x' }), 2, 'the three ways of writing Chinese are one language, and a Latin form is none');
  ok(T.osmQuality(all, T.kind('ramen'), true) < 0.75, 'a chain is written down fully for being a chain: that half counts less'); ok(T.osmQuality({ 'name:zh': 'x', 'name:ja': 'x', 'name:ko': 'x' }, T.kind('restaurant')) > T.osmQuality({ website: 'x', phone: 'x' }, T.kind('restaurant')), 'a place named in three more languages counts for more than a website and a phone'); }
eq(T.osmQuality({}, T.kind('restaurant')), 0, 'no sign: 0');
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
  ok(moved <= cases * 0.04, 'adding a far place that does not win hardly ever changes a pick (' + moved + ' of ' + cases + ' additions; ' + won + ' of them won their slot): the floors look at the whole list, so it can happen where a list stands on their edge'); }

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
    ok((p.walk >= 1 || p.ride >= 5) && /分钟/.test(p.note.zh) && /-minute (walk|ride)/.test(p.note.en), 'note says how far: ' + s); ok(/[东南西北]/.test(p.dir.zh) && /north|south|east|west/.test(p.dir.en), 'which way, in words: ' + s); });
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
  ok(!rr.go, 'the rural spot: a chapel nobody has written about is no outing for a stranger, and the card keeps its own');
  const rt = T.pick({ card: card(BDAYS[1], 'calm', 0.3, now) }, places('rural'), { at: now, engine: E }); ok(rt.eat && rt.eat.dist <= 3000, 'the rural spot, under half: the diner is still within 3 km');
  const rz = T.pick({ card: card(BDAYS[1], 'calm', 0.6, at(DAYS[2], 20)) }, places('rural'), { at: at(DAYS[2], 20), engine: E }); ok(!rz.eat, 'the rural spot at night: the diner is shut, the card keeps its dish'); }

// ---------- a card turned before its shop was known ----------
{ const all = E.GEN.concat(E.DO).filter(i => i.kind !== 'stay'), miss = all.filter(i => !(i.id in T.ITEM_KINDS)), odd = [];
  eq(miss.map(i => i.id).join(), '', 'every dish, drink and outing of the engine says which kinds of place it is had at (' + all.length + ')');
  Object.keys(T.ITEM_KINDS).forEach(id => (T.ITEM_KINDS[id] || []).forEach(k => { if (!T.kind(k.split('~')[0])) odd.push(id + ':' + k); })); eq(odd.join(), '', 'and every kind it names is one of ours');
  const alc = all.filter(i => i.kind === 'drink' && i.has.indexOf('alcohol') < 0 && (T.ITEM_KINDS[i.id] || []).some(k => T.kind(k.split('~')[0]).alcohol)); eq(alc.map(i => i.id).join(), '', 'a drink without alcohol never leads to a drinking place');
  let filled = 0, kept = 0, wrong = 0, moved = 0, none = 0, home = 0;
  DAYS.forEach((day, i) => [9, 13, 16, 19, 22].forEach(h => { const now = at(day, h), b = BDAYS[(i + h) % 6], mood = MOODS[(i + h) % 6], c = card(b, mood, 0.6, now), was = JSON.stringify(SLOTS().map(s => c.picks[s] && [c.picks[s].id, c.picks[s].color, c.picks[s].el])), want = T.lacking(c, null);
    SLOTS().forEach(s => { const it = c.picks[s]; if (it.kind === 'stay' || (T.ITEM_KINDS[it.id] && !T.ITEM_KINDS[it.id].length)) { home++; if (want && want[s]) wrong++; } }); if (!want) return;
    const r = T.pick({ card: c }, city, { at: now, engine: E, only: want }); SLOTS().forEach(s => { if (!want[s]) { if (r[s]) wrong++; return; } if (!r[s]) { none++; return; } filled++; const pl = city.find(p => p.id === r[s].id); if (!want[s].some(k => T.fits(k, pl))) wrong++; if (r[s].item !== c.picks[s].id) wrong++; });
    const titles = SLOTS().map(s => c.picks[s] && c.picks[s].zh), k = T.keep(r); T.overlay(c, k, E); if (JSON.stringify(SLOTS().map(s => c.picks[s] && [c.picks[s].id, c.picks[s].color, c.picks[s].el])) !== was) moved++;
    SLOTS().forEach((s, j) => { if (k && k[s]) { if (c.picks[s].zh === (k[s].nameZh || k[s].name) && c.picks[s].nZh.indexOf(titles[j]) === 0) kept++; else wrong++; } }); }));
  { const up = n => T.ITEM_KINDS['a-hike'].some(k => T.fits(k, { kind: 'park', name: n })); ok(up('Lantern Hill') && up('Blue Ridge Preserve') && up('灯笼山公园') && !up('Lantern Square Park') && !up('Lantern Bridge Park'), 'a climb to the top of something is not given a flat square'); }
  ok(filled > 100 && wrong === 0, 'a card turned without its shops gets one of the same kind, and only where a shop is owed (' + filled + ' filled, ' + none + ' with none near, ' + home + ' things of one\'s own home left alone)');
  eq(moved, 0, 'the picture, its colours and its element stay as they were turned'); eq(kept, filled, 'the name becomes the shop\'s, and the note begins with what was picked');
  const c = card(BDAYS[3], 'calm', 0.6, at(DAYS[1], 13)); c.picks.eat = Object.assign({}, c.picks.eat, { id: 'g-hot-pot', kind: 'eat' }); const w = T.lacking(c, null); eq(w.eat.join(), 'hotpot', 'hot pot wants a hot pot house');
  eq(T.lacking(c, { go: {}, eat: {}, drink: {} }), null, 'nothing is wanted where every card has its place'); c.picks.eat = Object.assign({}, c.picks.eat, { id: 'g-toast-jam' }); ok(!(T.lacking(c, null) || {}).eat, 'toast with jam is had at home');
  const v = T.pick({ card: c, restrictions: { vegetarian: true } }, city, { at: at(DAYS[1], 19), engine: E, only: { eat: ['grill'] } }); ok(!v.eat, 'the diet still shuts the door in a late filling');
  const y = T.pick({ card: Object.assign({}, c, { noAlcohol: 'age' }) }, city, { at: at(DAYS[1], 19), engine: E, only: { drink: ['pub', 'bar'] } }); ok(!y.drink, 'and so does the alcohol rule');
  eq(T.noneWords('none:garden~', 'go', 5000).join(' / '), '地图上 5 公里内没有合适的植物园 / no botanical garden found within 5 km', 'where only some of a kind will do, it is called by its own name'); eq(T.noneWords('none:garden', 'go', 5000)[1], 'no ' + T.kind('garden').en.toLowerCase() + ' found within 5 km', 'and the kind by the kind\'s');
  { const f = (id, kind, n) => T.ITEM_KINDS[id].some(k => T.fits(k, { kind, name: n })); ok(f('a-botanical', 'garden', 'Lantern Botanic Garden') && !f('a-botanical', 'garden', 'Lantern Street Community Garden'), 'a botanical garden is not the garden round the corner'); ok(!f('a-flea', 'market', 'Lantern Square Greenmarket') && f('a-flea', 'market', 'Lantern Flea') && !f('a-night-market', 'market', 'Lantern Square Greenmarket'), 'nor a flea market or a night market the farmers\' one'); }
  eq(T.noneWords('none:ramen', 'eat', 3000).join(' / '), '地图上 3 公里内没有合适的拉面店 / no ramen shop found within 3 km', 'and where there is none, the words say of what'); eq(T.noneWords('none', 'drink', 5000)[1], 'nothing to drink found within 5 km', 'or of anything'); eq(T.noneWords('none:thai', 'eat', 10000)[1], 'no thai place found within 10 km', 'in English that can be read'); }
// hours that nobody has written down, and great holidays
{ const now = at(DAYS[7], 12, 30), c = card(BDAYS[3], 'calm', 0.6, now), mk = (id, hours, dist) => ({ id, name: id, nameZh: '', nameEn: '', kind: 'cafe', lat: 0, lon: 0, dist: dist || 400, bearing: 90, hours, tags: {}, quality: 0.2 });
  let r = T.pick({ card: c }, [mk('n1', '')], { at: now, engine: E }); eq(r.drink.open, null, 'no hours: not said to be open'); ok(/营业时间没查到/.test(r.drink.note.zh) && /hours not found/.test(r.drink.note.en), 'and the card says so in both languages');
  r = T.pick({ card: c }, [mk('n1', 'Mo-Su 08:00-18:00')], { at: now, engine: E }); eq(r.drink.open, true, 'open when they get there'); ok(!/没查到/.test(r.drink.note.zh), 'then nothing is said');
  let sure = 0; for (let i = 0; i < 40; i++) { const t = at(DAYS[i % 24], 12, 30), cc = card(BDAYS[i % 6], 'calm', 0.6, t); r = T.pick({ card: cc }, [mk('n' + (100 + i), ''), mk('n' + (200 + i), 'Mo-Su 08:00-18:00')], { at: t, engine: E }); if (r.drink.open) sure++; } ok(sure >= 30, 'of two alike, the one known to be open nearly always comes first (' + sure + ' of 40)');
  const xmas = new Date(2026, 11, 25, 12, 30), cx = card(BDAYS[3], 'calm', 0.6, xmas); r = T.pick({ card: cx }, [mk('n1', 'Mo-Su 08:00-18:00')], { at: xmas, engine: E }); eq(r.drink.open, null, 'on Christmas Day the usual hours are not taken for granted'); ok(/节日/.test(r.drink.note.zh) && /holiday/.test(r.drink.note.en), 'and the card says so');
  r = T.pick({ card: cx }, [mk('n1', 'Mo-Su 08:00-18:00; Dec 25 off')], { at: xmas, engine: E }); ok(!r.drink, 'a place that says it is shut that day is out'); r = T.pick({ card: cx }, [mk('n1', 'Mo-Su 08:00-18:00; Dec 25 10:00-16:00')], { at: xmas, engine: E }); eq(r.drink.open, true, 'one that says it is open that day is open');
  eq(T.openAt('Mo-Fr 07:00-18:00; Sa-Su 08:30-17:00; Jan 01 off; Nov Th[4] off; Dec 25 off', d(22, 12)), true, 'a rule that cannot be read, about another month, does not spoil the rest'); eq(T.openAt('Mo-Fr 07:00-18:00; Nov Th[4] off', new Date(2026, 10, 24, 12)), null, 'in its own month it does'); }

// ---------- out of doors only while there is light ----------
{ const h = (iso, la, lo) => T.sunHeight(new Date(iso), la, lo), near0 = (x, msg) => ok(Math.abs(x + 0.83) < 0.35, msg + '  (' + x.toFixed(2) + ')'); // as the Sun rises or sets its middle stands 0.83 degrees under the horizon
  near0(h('2026-12-22T21:32:00Z', 40.71, -74.01), 'sunset in New York, 16:32 on the 22nd of December'); near0(h('2026-12-22T12:17:00Z', 40.71, -74.01), 'and sunrise, 07:17'); near0(h('2026-06-21T11:01:00Z', 31.23, 121.47), 'sunset in Shanghai, 19:01 at midsummer'); near0(h('2026-12-22T09:05:00Z', -33.87, 151.21), 'sunset in Sydney, 20:05 in December');
  const mk = kind => ({ id: 'n1' + kind, name: 'Lantern ' + kind, nameZh: '', nameEn: '', kind, lat: 40.7359, lon: -73.9911, dist: 400, bearing: 90, hours: '', tags: {}, quality: 0.5 });
  const go = (kind, iso, part) => { const c = card(BDAYS[2], 'calm', 0.6, at(DAYS[1], 13)); c.ctx.part = part || 'dinner'; c.stayIn = false; c.picks.go = Object.assign({}, c.picks.go, { id: 'a-sunbath', kind: 'do' }); return T.pick({ card: c }, [mk(kind)], { at: new Date(iso), engine: E, debug: true }); };
  ['park', 'garden', 'waterfront', 'viewpoint'].forEach(k => { const night = go(k, '2026-12-22T23:40:00Z'); ok(!night.go && night.left.length === 1 && night.left[0].gate === 'dark', 'at 18:40 in December nobody is sent to a ' + k); ok(go(k, '2026-12-22T17:30:00Z', 'lunch').go, 'at half past twelve they are'); ok(go(k, '2026-06-22T22:40:00Z').go, 'and at 18:40 in June'); });
  ok(!go('park', '2026-12-22T21:30:00Z').go, 'nor where it will be dark half an hour after they get there'); ok(go('bookstore', '2026-12-22T23:40:00Z').go, 'a bookshop has its lamps on'); eq(T.noneWords('dark', 'go', 5000)[2], true, 'the card says it is dark out, and there is nothing to try again'); }

// ---------- what a week's look at real places taught ----------
{ const one = t => { const r = T.parse({ elements: [{ type: 'node', id: 1, lat: 40.7359, lon: -73.9911, tags: t }] }, 40.7359, -73.9911); return r[0] || {}; }, sat = new Date(2026, 11, 26, 11), sun = new Date(2026, 11, 27, 11), mk = hours => ({ id: 'n1', name: 'Lantern Stalls', nameZh: '', nameEn: '', kind: 'market', lat: 40.7359, lon: -73.9911, dist: 400, bearing: 90, hours, tags: {}, quality: 0.3 });
  const go = (hours, when, more) => { const c = card(BDAYS[2], 'great', 0.6, sat); c.ctx.part = 'lunch'; c.stayIn = false; c.picks.go = Object.assign({}, c.picks.go, { id: 'a-flea', kind: 'do' }); return T.pick({ card: c }, [mk(hours)], Object.assign({ at: when, engine: E, debug: true }, more)); };
  ok(go('Sa 08:00-14:00', sat).go, 'a Saturday market on a Saturday'); ok(!go('Sa 08:00-14:00', sun).go, 'and not on a Sunday'); const u = go('', sat); ok(!u.go && u.left[0].gate === 'not its day', 'a market whose days nobody has written down is not sent to'); eq(go('', sat, { asking: true }).ranked.go.length, 1, 'but its hours are asked for');
  eq(one({ amenity: 'cafe', name: 'Lantern Coffee and Tea' }).kind, 'cafe', 'coffee and tea is a café'); eq(one({ amenity: 'cafe', name: 'Lantern Tea' }).kind, 'tea_house', 'tea alone is a tea house');
  const wd = { leisure: 'park', wikidata: 'Q1', website: 'x', 'name:fr': 'a', 'name:de': 'b', 'name:ja': 'c' }, q = n => one(Object.assign({ name: n }, wd)).quality; ok(q('Lantern Square') < 0.5 * q('Lantern Square Park') && q('Lantern Hill') === q('Lantern Square Park'), 'a square among the traffic does not lead for its fame (' + q('Lantern Square') + ' against ' + q('Lantern Square Park') + ')');
  const at_ = (kind, name, more, ctx) => { const c = card(BDAYS[2], 'tired', 0.6, sat); c.ctx.part = 'afternoon'; c.stayIn = false; c.picks.go = Object.assign({}, c.picks.go, { id: 'a-sunbath', kind: 'do' }); return !!T.pick({ card: c }, [Object.assign({}, mk(''), { kind, name, dist: 300 }, more)], Object.assign({ at: new Date('2026-12-26T16:00:00Z'), engine: E }, ctx)).go; };
  ok(!at_('park', 'Lantern Triangle') && !at_('park', 'Captain Lantern Mall') && at_('park', 'Lantern Mall', { notable: true }) && at_('park', 'Lantern Green'), 'a strip of grass between two lanes is no outing, unless it is a famous one');
  ok(!at_('worship', 'Lantern Chapel') && at_('worship', 'Lantern Cathedral', { notable: true }), 'a place of worship is a sight or it is nothing');
  ok(!at_('mall', 'Target') && !at_('flowers', 'The Home Depot') && at_('mall', 'The Shops at Lantern Row'), 'an errand is no outing');
  ok(!at_('massage', 'Lantern Massage', { tags: { website: 'x' }, notable: true }), 'a massage parlour is never suggested'); ok(!at_('spa', 'Lantern Spa') && at_('spa', 'Lantern Spa', { tags: { website: 'x' } }), 'and a spa only where it has a site to look at first'); }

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
{ const nav = fakeNav('denied', 1); ASKS.push(new Promise(res => T.ask(nav, err => { eq(nav.calls.length, 1, 'refused before, and the person taps to try again: the phone is asked once more'); eq(err, 'denied', 'and its answer is told'); res(); }, true))); }
asked('throws', 2, (nav, err) => { eq(nav.calls.length, 1, 'a Permissions API that fails: the dialog is still asked for'); eq(err, 'unavailable', 'no position is told as unavailable'); });
T.ask({}, err => eq(err, 'none', 'no geolocation at all: nothing asked'));
{ const c = card(BDAYS[0], 'calm', 0.6, at(DAYS[1], 13)), city = places('city'), pk = () => T.pick({ card: c }, city, { at: at(DAYS[1], 13), engine: E, debug: true }), a = pk(); c.person.houseSign = c.person.sunSign; const b = pk(); eq(JSON.stringify(b.ranked), JSON.stringify(a.ranked), 'houses counted from the Sun sign: as before'); c.person.houseSign = (c.person.sunSign + 5) % 12; ok(SLOTS().every(s => !a[s] === !pk()[s]), 'and from another sign, the three cards are still filled'); }
// ---------- the chart leads (2026-12-22): the weights, the shops that step back, and the words ----------
const E2 = loadEngine(path.join(__dirname, '..', 'lab8', 'nearby', 'engine-227eadd.js')); // the engine of the page these go into: it knows the hour of birth
const BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
function born(b, hour) { const jd = E2.jdn(b[0], b[1], b[2]) + ((hour === null ? 12 : hour) - 12 + 5) / 24; return { natal: E2.planets(jd), asc: hour === null ? null : E2.ascendant(jd, 40.7, -74) }; } // as if born in New York
function dealt2(b, hour, mood, energy, when, pl, more, R) { const c = born(b, hour), cd = E2.drawCard({ y: b[0], m: b[1], d: b[2], natal: c.natal, asc: c.asc, mood, energy, system: 'mix', gender: 'f', where: 'anywhere', restrictions: R || {} }, when); return { card: cd, natal: c.natal, r: T.pick(Object.assign({ card: cd, natal: c.natal, restrictions: R || {} }, more && more.input), pl, Object.assign({ at: when, engine: E2 }, more && more.ctx)) }; }
{ const H = T.SHARE; eq(H.natal + '/' + H.today + '/' + H.mood + '/' + H.energy, '30/30/20/20', 'the chart sixty (birth 30, today 30), mood twenty, energy twenty');
  T.KINDS.forEach(k => { const t = T.TIES[k.id], is = T.IS[k.id], b = T.BASE[k.id]; ok(t && is && b && b.length === 6 && b.every(isFinite), k.id + ' has its ties, its words and its average');
    ok(Object.keys(t.p).every(x => BODIES.includes(x) && is[x] && is[x][0] && is[x][1]) && Object.keys(t.h).every(h => h >= 1 && h <= 12), k.id + ': a clause for each body it is tied to'); ok(is.n[0] && is.n[1] && is.t[0] && is.t[1], k.id + ': what it is, in both languages'); });
  BODIES.forEach(b => ['eat', 'drink', 'go'].forEach(sl => ok(T.RULE[b][sl][0] && T.RULE[b][sl][1], b + ' rules something to ' + sl)));
  ['moon', 'venus', 'mars'].forEach(w => T.LIKES[w].forEach((row, i) => ok(T.SAYS_LIKE[w][i].length === row.s.length && T.SAYS_LIKE[w][i].every(x => x[0] && x[1]), w + ' in sign ' + i + ': a saying for each tag'))); }
{ // measured, on a town of made-up places: the chart really is what sets one place apart from the next, and it was not before
  const city = places('city'), S = { new: {}, old: {} };
  ['new', 'old'].forEach(w => BDAYS.forEach((b, bi) => [11, 23].forEach((dd, di) => [13, 19].forEach(h => [0.35, 0.55, 0.85].forEach(e => MOODS.forEach(m => { const { r } = dealt2(b, bi % 3 ? 3 + bi * 4 : null, m, e, at(new Date(2026, 11, dd), h), city, { ctx: { debug: true, weigh: w } }), full = e > 0.7;
    ['go', 'eat', 'drink'].forEach(sl => { const L = r.ranked[sl]; if (L.length < 6) return; const avg = g => L.reduce((a, x) => a + g(x), 0) / L.length, P = { chart: x => x.parts.natal + (x.parts.today !== undefined ? x.parts.today : x.parts.lever + x.parts.dir + x.parts.lean), mood: x => x.parts.mood, energy: x => x.parts.energy + (full ? x.parts.quality : 0) }, tot = x => P.chart(x) + P.mood(x) + P.energy(x), mt = avg(tot), v = avg(x => (tot(x) - mt) ** 2); if (!v) return; const o = S[w][sl] = S[w][sl] || { n: 0, chart: 0, mood: 0, energy: 0 }; o.n++; for (const k in P) { const mk = avg(P[k]); o[k] += avg(x => (P[k](x) - mk) * (tot(x) - mt)) / v; } }); }))))));
  ['go', 'eat', 'drink'].forEach(sl => { const n = S.new[sl], o = S.old[sl], pc = (x, k) => Math.round(100 * x[k] / x.n); ok(pc(n, 'chart') >= 45 && pc(n, 'chart') <= 78, sl + ': the chart decides more than half or near it (' + pc(n, 'chart') + '%, mood ' + pc(n, 'mood') + '%, energy ' + pc(n, 'energy') + '%)'); ok(pc(n, 'chart') > pc(o, 'chart') + 8, sl + ': more than with the old weights (' + pc(o, 'chart') + '%)'); }); }
{ // the birth chart itself: with Cancer rising the Moon leads, and what is the Moon's gains
  const mk = (asc, sun, moon) => ({ card: { person: { sunSign: sun, moonSign: moon, houseSign: asc, ascLon: asc * 30 + 10 } }, natal: BODIES.map((n, i) => ({ name: n, sign: n === 'sun' ? sun : n === 'moon' ? moon : (sun + 5 + i) % 12 })) }), a = mk(3, 6, 3), b = mk(0, 9, 10), k = id => T.kind(id);
  const A = T.bornWith(E2, a.card, a.natal), B = T.bornWith(E2, b.card, b.natal); eq(A.why.moon[0].k, 'asc', 'Cancer rising: the Moon leads the chart'); eq(A.s.moon, 1, 'and is the strongest body in it'); ok(T.natalSay(k('ramen'), 'eat', A).v > T.natalSay(k('ramen'), 'eat', B).v + 0.1, 'ramen, which is the Moon’s, says more to that chart than to one led by Mars'); ok(T.natalSay(k('gym'), 'go', B).v > T.natalSay(k('gym'), 'go', A).v + 0.1, 'and the gym the other way round');
  const u = mk(3, 6, 3); u.card.person = { sunSign: 6, moonSign: null }; const U = T.bornWith(E2, u.card, u.natal); ok(!U.timed && U.asc === null && U.sign.moon === null && !U.why.moon.some(r => /^h\d|asc/.test(r.k)), 'no hour: no rising sign, no houses, and a Moon that changed sign that day is not used'); }
{ // a shop that came up lately steps back
  const city = places('city'), when = at(new Date(2026, 11, 23), 13); let moved = 0, n = 0;
  BDAYS.forEach(b => MOODS.forEach(m => { const one = dealt2(b, 9, m, 0.6, when, city).r; if (!one.eat) return; n++; const seen = {}; seen[one.eat.id] = 1; const two = dealt2(b, 9, m, 0.6, when, city, { input: { seen } }).r; if (two.eat.id !== one.eat.id) moved++; seen[one.eat.id] = 11; eq(dealt2(b, 9, m, 0.6, when, city, { input: { seen } }).r.eat.id, one.eat.id, 'after ten days it may lead again'); seen[one.eat.id] = 0; eq(dealt2(b, 9, m, 0.6, when, city, { input: { seen } }).r.eat.id, one.eat.id, 'and what came up today does not count: the same day keeps the same shop'); }));
  ok(moved >= n * 0.7, 'yesterday’s shop gives way to another, mostly (' + moved + ' of ' + n + ')'); }
{ // the words: every kind, many births, days, moods and energies, with the hour and without
  const all = places('city').concat(places('suburb'), places('rural')), bad = [], seenFit = {}; let n = 0, plain = 0; const say = (why, t) => { if (bad.length < 12) bad.push(why + ': ' + t); else bad.length++; };
  const PRAISE = /好吃|美味|最好|便宜|实惠|服务|味道好|值得信赖|delicious|tasty|the best|cheap|friendly|excellent|amazing|must-try/i, ODD = /undefined|null|NaN|\[object|。。|，，|，。|；。|：。|、。|\(\)|（）|  | ,| \.|\.\.|;;|::/;
  function check(x, sl, D, hour) { n++;
    const f = x.fit, sg = b => E2.SIGNS[D.B.sign[b]]; ok(!!(f && f.zh && f.en && x.full && x.full.length === 4), x.kind + ' has its short line and its four blocks'); if (/没有特别的偏好|没法替它说话/.test(f.zh)) plain++;
    [f.zh].concat(x.full.map(b => b.zh)).forEach(t => { if (ODD.test(t) || PRAISE.test(t) || !/。$/.test(t) || /[a-z]{3,}/.test(t) || /[,;:!?]/.test(t)) say('zh', t); if (/[\u4e00-\u9fff][0-9A-Z]|[0-9A-Z%][\u4e00-\u9fff]/.test(t)) say('zh gap', t); });
    [f.en].concat(x.full.map(b => b.en)).forEach(t => { if (ODD.test(t) || PRAISE.test(t) || !/\.$/.test(t) || !/^[A-Z0-9]/.test(t) || /[\u3000-\u9fff\uff00-\uffef]/.test(t)) say('en', t); if (/\ba [aeiou]/i.test(t.replace(/\ba (one|uni)/gi, '')) || /\ban [^aeiou81hKx]/i.test(t.replace(/an? (hour|1[18])/gi, ''))) say('a/an', t); (t.match(/\. [a-z]/) || []).forEach(() => say('en capital', t)); });
    if ((f.zh.match(/。/g) || []).length > 2 || (f.en.match(/\.( |$)/g) || []).length > 2) say('more than two sentences', f.zh + ' ' + f.en);
    if (f.zh.length > 58 || f.en.length > 176) say('too long', f.zh.length + '/' + f.en.length + ' ' + f.zh + ' ' + f.en); x.full.forEach(b => { let w = 0; for (const ch of b.zh) w += ch.charCodeAt(0) >= 0x2e80 ? 2 : 1; if (w > T.ROOM[0] + 12 || b.en.length > T.ROOM[1] + 14) say('block too long', w + '/' + b.en.length + ' ' + b.zh); });
    let m; if ((m = /你上升(..)/.exec(f.zh)) && m[1] !== E2.SIGNS[D.B.asc].zh.slice(0, 2)) say('rising', f.zh); if ((m = /你月亮在(..)/.exec(f.zh)) && m[1] !== sg('moon').zh.slice(0, 2)) say('Moon', f.zh); if ((m = /你金星在(..)/.exec(f.zh)) && m[1] !== sg('venus').zh.slice(0, 2)) say('Venus', f.zh); if ((m = /你火星在(..)/.exec(f.zh)) && m[1] !== sg('mars').zh.slice(0, 2)) say('Mars', f.zh); if ((m = /你太阳在(..)/.exec(f.zh)) && m[1] !== sg('sun').zh.slice(0, 2)) say('Sun', f.zh);
    if (hour === null && (/上升|宫/.test(f.zh) || /rising|your \w+ house/.test(f.en) || /上升..，/.test(x.full[0].zh))) say('no hour, yet', f.zh + x.full[0].zh);
    if (!f.zh.includes(T.IS[x.kind].n[0]) && !/这一类|没法替它说话/.test(f.zh)) say('names another thing', x.kind + ' ' + f.zh);
    if (x.split) { if (x.split.length !== 3 || x.split[0] + x.split[1] + x.split[2] !== 100 || x.split.some(v => v < 0 || v > 100)) say('split', JSON.stringify(x.split)); } (seenFit[sl] = seenFit[sl] || {})[f.zh] = 1; }
  let q = 5; const rnd = () => (q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  T.KINDS.forEach(k => { if (k.id === 'stay' || k.id === 'massage') return; const pl = all.filter(p => p.kind === k.id).slice(0, 3); if (!pl.length) return; // one kind at a time, so that each of them gets to speak
    const hours = [9, 13, 16, 19, 23].filter(h => k.parts[{ 9: 'morning', 13: 'lunch', 16: 'afternoon', 19: 'dinner', 23: 'late' }[h]]); if (!hours.length) return; const near = pl.map((p, i) => Object.assign({}, p, { dist: 300 + 900 * i, bearing: 100 * i, notable: true, tags: Object.assign({ website: 'x' }, p.tags) }));
    for (let i = 0; i < 26; i++) { const b = [1980 + Math.floor(rnd() * 26), 1 + Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 28)], hour = rnd() < 0.3 ? null : rnd() * 24, h = hours[i % hours.length], D = dealt2(b, hour, MOODS[i % 6], [0.35, 0.55, 0.85, null][i % 4], new Date(2026, 5, 1 + Math.floor(rnd() * 200), h), near); D.B = T.bornWith(E2, D.card, D.natal); const x = D.r[k.slot]; if (x) check(x, k.slot, D, hour); } });
  ok(n > 900, 'the words were read on ' + n + ' cards'); eq(bad.length, 0, 'none blank, cut, wrongly joined, over long, in praise of a shop, or untrue of the chart' + (bad.length ? '\n      ' + bad.slice(0, 12).join('\n      ') : '')); ok(plain < n * 0.16, 'seldom has the birth chart nothing to say (' + plain + ' of ' + n + ')');
  ['go', 'eat', 'drink'].forEach(sl => ok(Object.keys(seenFit[sl]).length > 90, sl + ': the short line comes in many wordings (' + Object.keys(seenFit[sl]).length + ')')); }
{ // the short line is about her: what a planet rules is said as what suits her; three cards on one table do not end alike; and nobody who is celebrating is sent to the hairdresser
  eq(T.answers(T.kind('hair'), 'celebrating'), 0, 'a haircut is not a celebration'); const city = places('city'), ends = Object.keys(T.SUITS).map(k => T.SUITS[k].map(e => e[0])); eq(new Set([].concat.apply([], ends)).size, 9, 'nine endings, all different'); eq(new Set([].concat.apply([], Object.keys(T.SUITS).map(k => T.SUITS[k].map(e => e[1])))).size, 9, 'in English too');
  let n = 0, bad = []; BDAYS.forEach((b, bi) => [5, 6, 7, 8, 9, 10].forEach(dd => MOODS.forEach(m => { const { r } = dealt2(b, bi % 3 ? 4 + bi * 3 : null, m, 0.6, at(new Date(2026, 11, dd), 13), city), tail = []; ['go', 'eat', 'drink'].forEach(sl => { const f = r[sl] && r[sl].fit; if (!f) return; n++; const one = f.zh.split('。')[0], two = f.en.split('. ')[0]; if (!/你/.test(one) || !/\b(you|your|You|Your)\b/.test(two)) bad.push(f.zh + ' ' + f.en); if (/归它管|都归它|它管的是|it rules/.test(f.zh + f.en)) bad.push(f.zh + ' ' + f.en); const e = T.SUITS[sl].find(x => one.endsWith(x[0])); if (e) { tail.push(e[0]); if (!new RegExp('(' + e[1] + '|' + e[2] + ')$').test(two)) bad.push('endings differ: ' + one + ' / ' + two); } }); if (new Set(tail).size !== tail.length) bad.push('alike: ' + tail); }))); eq(bad.length, 0, 'every short line speaks of the person, in both languages (' + n + ' read)' + (bad.length ? '\n      ' + bad.slice(0, 6).join('\n      ') : '')); }
{ // seven days running, one person: the short lines do not read alike
  const city = places('city'); let worst = 7, twice = 0; BDAYS.forEach((b, bi) => ['go', 'eat', 'drink'].forEach(sl => { const seen = {}, lines = []; for (let i = 0; i < 7; i++) { const s = {}; for (const id in seen) s[id] = i - seen[id]; const x = dealt2(b, bi % 3 ? 7 : null, MOODS[(bi + i) % 6], 0.6, at(new Date(2026, 11, 7 + i), 13), city, { input: { seen: s } }).r[sl]; if (!x) continue; seen[x.id] = i; if (lines[lines.length - 1] === x.fit.zh) twice++; lines.push(x.fit.zh); } const d = new Set(lines).size; if (lines.length === 7 && d < worst) worst = d; }));
  ok(worst >= 4, 'of seven days at least four or five read differently (at worst ' + worst + ')'); eq(twice, 0, 'and never the same line two days running'); }
{ // the same answers, the same words; a card filled late; a place kept by an older page
  const city = places('city'), when = at(new Date(2026, 11, 23), 13), a = dealt2(BDAYS[2], 9, 'calm', 0.6, when, city), b = dealt2(BDAYS[2], 9, 'calm', 0.6, when, city.slice().reverse()); eq(JSON.stringify([a.r.eat.fit, a.r.eat.split]), JSON.stringify([b.r.eat.fit, b.r.eat.split]), 'the same person, day and answers: the same words, whatever order the places came in');
  const kept = T.keep(a.r); ok(kept.eat.fit.zh && kept.eat.full.length === 4 && kept.eat.split.length === 3, 'the words are kept with the card'); ok(!/"(lat|lon)"/.test(JSON.stringify(kept)), 'and no position');
  const late = T.pick({ card: Object.assign({}, a.card, { picks: Object.assign({}, a.card.picks, { eat: { id: 'g-ramen', en: 'Tonkotsu ramen', zh: '豚骨拉面' } }) }), natal: a.natal }, city, { at: when, engine: E2, only: { eat: ['ramen'] } }); ok(late.eat && /先抽到了豚骨拉面/.test(late.eat.full[3].zh) && late.eat.split === null, 'filled late: it says that the dish came first, and gives no shares');
  const old = JSON.parse(JSON.stringify(kept)); ['go', 'eat', 'drink'].forEach(sl => { if (old[sl]) { delete old[sl].fit; delete old[sl].full; delete old[sl].split; } }); T.explain(a.card, old, E2, a.natal); ok(old.eat.fit.zh && old.eat.full.length === 4 && old.eat.split === null && !/家吃的/.test(old.eat.full[3].zh), 'kept by an older page: the words are made then, without counts'); const same = JSON.stringify(old); T.explain(a.card, old, E2, a.natal); eq(JSON.stringify(old), same, 'once');
  const t = a.r.eat.full[3].zh, m = /公里内 (\d+) 家吃的/.exec(t); ok(m && +m[1] === city.filter(p => T.kind(p.kind).slot === 'eat' && p.dist <= 5000).length, 'the number it says was looked at is the number that was'); }
{ // mood and energy draw the circle: what does not answer the mood is not in the running, a full tank keeps the better part, and then the chart chooses
  const city = places('city'); let n = 0, off = 0, kindsLeft = {}; BDAYS.forEach((b, bi) => MOODS.forEach(m => [0.35, 0.6, 0.9].forEach(e => [13, 19].forEach(h => { const { r } = dealt2(b, bi % 2 ? 7 : null, m, e, at(new Date(2026, 11, 23), h), city, { ctx: { debug: true } }); ['go', 'eat', 'drink'].forEach(sl => { const x = r[sl]; if (!x) return; n++; const L = r.ranked[sl], could = new Set(r.left.filter(l => l.gate === 'mood' && T.kind(l.kind).slot === sl).map(l => l.kind)); if (T.answers(T.kind(x.kind), m) === 0) { off++; ok(could.size === 0, 'a kind that misses the mood comes up only where the floor had to go down'); } const ks = new Set(L.map(l => l.kind)).size; if (could.size) ok(L.length >= T.NEED[sl][0] && ks >= T.NEED[sl][1], sl + ': the floor leaves enough to choose from (' + L.length + ' places of ' + ks + ' kinds)'); }); }))));
  ok(off < n * 0.12, 'hardly ever is somewhere suggested that misses the mood (' + off + ' of ' + n + ')');
  T.KINDS.forEach(k => ok(/^[012]{6}$/.test(T.ANSWERS[k.id]), k.id + ' says how far it answers each of the six moods')); [['gym', 'celebrating'], ['library', 'great'], ['deli', 'restless'], ['karaoke', 'low'], ['nightclub', 'tired'], ['hotpot', 'calm']].forEach(x => eq(T.answers(T.kind(x[0]), x[1]), 0, x[0] + ' is not for ' + x[1]));
  const L = dealt2(BDAYS[1], 9, 'great', 0.9, at(new Date(2026, 11, 23), 13), city, { ctx: { debug: true } }).r, gone = L.left.filter(l => l.gate === 'plain'); ok((gone.length > 0 || new Date(2026, 11, 23).getTimezoneOffset() > 480 || new Date(2026, 11, 23).getTimezoneOffset() < 300) && Math.min.apply(null, L.ranked.eat.map(x => x.quality)) >= 0.05, 'a full tank sets aside what the map knows too little about, and chains (' + gone.length + ')');
  T.KINDS.forEach(k => Object.keys(T.TIES[k.id].h).forEach(h => ok(T.AT_HOME[k.id] && T.AT_HOME[k.id][h] && T.AT_HOME[k.id][h][0] && T.AT_HOME[k.id][h][1], k.id + ' in house ' + h + ': the reason can be said'))); }
{ // card by card: the share the chart had in putting the winner ahead
  const city = places('city'), v = []; BDAYS.forEach((b, bi) => [4, 11, 23].forEach(dd => MOODS.forEach(m => [0.35, 0.6, 0.9].forEach(e => { const { r } = dealt2(b, bi % 3 ? 5 + bi * 3 : null, m, e, at(new Date(2026, 11, dd), 13), city); ['go', 'eat', 'drink'].forEach(sl => { if (r[sl] && r.counts[sl] >= 12) v.push(r[sl].split[0]); }); })))); const low = v.filter(x => x < 40).length; ok(low <= v.length * 0.2, 'the chart seldom has less than forty of a hundred on a card (' + low + ' of ' + v.length + ' in this small town)'); }
// the page hooks: the system dialog on load, nothing of the position kept, the credit shown, nothing failing without a word
{ const patch = fs.readFileSync(path.join(__dirname, '..', 'lab8', 'nearby', 'page.patch'), 'utf8'), added = patch.split('\n').filter(l => /^\+[^+]/.test(l)).join('\n');
  ok(/NB\.search\(/.test(added) && /nearStart\(\)/.test(added), 'the page looks through TSNearby.search, from nearStart()'); ok(/ticks > 2/.test(added), 'only after its first frames are drawn');
  ok(!/localStorage|sessionStorage/.test(added), 'nothing of the position or the places goes into storage by itself'); ok(/NB\.CREDIT/.test(added) && T.CREDIT === '© OpenStreetMap', 'OpenStreetMap is credited on a card that shows a real place');
  ok(/在找你附近的店…/.test(added) && /LOOKING AROUND YOU…/.test(added), 'the wait is said, in both languages'); ok(/没拿到你的位置/.test(added) && /地图服务没回应/.test(added) && /noneWords/.test(added), 'no position, no answer, nothing suitable: each is said'); ok(/nearAgain\(\)/.test(added), 'and a tap tries again');
  { const plus = f => fs.readFileSync(path.join(__dirname, '..', 'lab8', 'near-demo', f), 'utf8').split('\n').filter(l => /^\+[^+]/.test(l)).join('\n'), near = plus('near-to-why.patch'), wear = plus('why-to-wear.patch'), sha = t => require('crypto').createHash('sha1').update(t).digest('hex').slice(0, 8), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f)), mark = f => (new RegExp(f + '\\.js\\?v=([0-9a-f]{8})"').exec(wear) || [])[1];
    eq(mark('nearby'), sha(src('nearby.js')), 'the page asks for this very module, so a phone never runs a new page with an old one (module changed: run lab8/near-demo/wear_edits.py again and keep its patch)'); eq(mark('wear'), sha(['wear.js', 'wardrobe.js', 'wardrobe-pieces.js'].map(f => src(f).toString('utf8')).join('\n')), 'and for these very clothes');
    ok(/turnOver\(z\.win\)/.test(near) && /backPage\(/.test(near) && /shopWords\(/.test(near), 'the page shows the short line under the name and the whole reason on the back of the card'); ok(/latelySeen\(\)/.test(near) && /S\.lately = \{\};/.test(near), 'it keeps the shops of the last ten days by number and day, and forgets them with everything else'); ok(/NB\.explain\(/.test(near), 'and a place kept by an older page is given its words'); }
  ok(/没等到你的位置/.test(added) && /late: nearFill/.test(added), 'a phone that never answers: said, and a late answer still fills the cards');
  ok(/找店的程序没加载到/.test(added) && /window\.TSNearby\.search \?/.test(added), 'and where the module itself did not come, that is said too');
  ok(/NB\.titles\(r\.item\.near, Z\(\), N\(\)\)/.test(added) && !/\.te = ''/.test(added), 'the name under a card is made by titles(), and the card keeps its title in both languages for the guardian\'s line');
  ok(/NEAR_WAIT = 7000/.test(added), 'the cards wait seven seconds at most'); ok(!/overpass/i.test(added) && !/overpass-api|OVERPASS/.test(fs.readFileSync(path.join(__dirname, '..', 'src', 'nearby.js'), 'utf8')), 'the overloaded server is not asked any more'); }

// ---------- one person's search, with a made-up network ----------
// a made-up town round Lanternmere Square (the square of the map is a real one, everything on it is invented): in each square the same few shops, numbered by the square
const TOWN = [['restaurant', 'Lantern Table'], ['restaurant', 'Brass Whistle Kitchen'], ['cafe', 'Small Hours Coffee'], ['cafe', 'Paper Boat Café'], ['bar', 'The Lantern'], ['park', 'Lantern Green'], ['museum', 'Museum of Doors'], ['library', 'Lantern Library'], ['bakery', 'Quiet Loaf'], ['florist', 'Stem and Root'], ['cinema', 'The Little Screen'], ['fast_food', 'Lantern Pizza']];
function townTile(x, y, n, kind) { const base = ((x % 1000) * 1000 + (y % 1000)) * 100; return tile(kind === 'pois' ? { pois: TOWN.slice(0, n).map(([sub, name], i) => ({ id: (base + i + 1) * 10 + 1, x: 0.1 + 0.07 * i, y: 0.15 + 0.06 * i, t: Object.assign({ name: name + ' ' + (x % 100) + (y % 100) }, sub === 'park' ? { leisure: 'park' } : sub === 'bakery' || sub === 'florist' ? { shop: sub } : { amenity: sub }, sub === 'restaurant' ? { cuisine: i ? 'italian' : 'ramen' } : {}) })) }
  : { poi: TOWN.slice(0, n).map(([sub, name], i) => ({ id: (base + i + 1) * 10 + 1, x: 0.1 + 0.07 * i, y: 0.15 + 0.06 * i, t: { name: name + ' ' + (x % 100) + (y % 100), 'class': sub, subclass: sub } })) }); }
function network(o) { // o: what each source does: 'ok', 'fail' (an error page), 'never'; n: shops a square; hours: (ids) -> rows, or 'fail', 'never'
  const log = []; const ans = (buf, json) => ({ ok: true, status: 200, json: () => Promise.resolve(json), arrayBuffer: () => Promise.resolve(buf && buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)) });
  const f = (url, opt) => { log.push(url); f.opts.push(opt); const src = /openfreemap/.test(url) ? 'ofm' : /versatiles/.test(url) ? 'versa' : /vector\.openstreetmap/.test(url) ? 'osmf' : /nominatim/.test(url) ? 'hours' : '?', does = o[src] === undefined ? 'ok' : o[src];
    if (does === 'never') return new Promise((_, no) => { if (opt && opt.signal) opt.signal.addEventListener('abort', () => no(new Error('aborted'))); }); if (does === 'fail') return Promise.resolve({ ok: false, status: 429 }); if (does === 'html') return Promise.resolve(ans(Uint8Array.from(Buffer.from('<html>sorry</html>'))));
    if (/\/planet$/.test(url)) return Promise.resolve(ans(null, { tiles: ['https://tiles.openfreemap.org/planet/week/{z}/{x}/{y}.pbf'] }));
    if (src === 'hours') { const ids = new URL(url).searchParams.get('osm_ids').split(','); return Promise.resolve(ans(null, typeof o.hours === 'function' ? o.hours(ids) : ids.map(k => ({ osm_type: 'node', osm_id: +k.slice(1), extratags: { opening_hours: 'Mo-Su 00:00-24:00' } })))); }
    const m = /\/14\/(\d+)\/(\d+)/.exec(url); return Promise.resolve(ans(townTile(+m[1], +m[2], o.n === undefined ? 12 : typeof o.n === 'function' ? o.n(+m[1], +m[2]) : o.n, src === 'ofm' ? 'poi' : 'pois'))); };
  f.opts = []; f.log = log; f.count = r => log.filter(u => r.test(u)).length; return f;
}
const SQ = [40.7359, -73.9911], QUICK = { tile: 60, list: 60, hours: 60, second: 10, other: 15 };
function person(net, o) { o = o || {}; let n = 0; return Object.assign(T.search({ fetch: net, wait: o.wait || QUICK, now: () => o.at || at(DAYS[1], 13), ask: (again, cb) => { n++; const e = o.err && (typeof o.err === 'function' ? o.err(n) : o.err); setTimeout(() => e ? cb(e) : cb(null, { lat: SQ[0], lon: SQ[1] }), 1); } }), { asks: () => n }); }
const thirteen = at(DAYS[1], 13), dealt = (e, mood, bd) => ({ card: card(bd || BDAYS[3], mood || 'calm', e, thirteen), restrictions: {} }), CTX = more => Object.assign({ at: thirteen, engine: E }, more);
async function searches() {
  { const net = network({}), S = person(net), seen = []; eq(await S.start(), 'ready', 'a position and an answer: ready'); ok(net.count(/openfreemap.*pbf/) === 4 && net.count(/versatiles/) === 4, 'four squares from each of the two sources (own, and the three nearest)'); eq(net.count(/nominatim/), 0, 'nobody is asked about opening hours before the person asks for cards'); eq(net.count(/vector\.openstreetmap/), 0, 'the fallback is left alone while it is not needed');
    ok(/\/14\/4824\/6158/.test(net.log.find(u => /14\//.test(u))), 'the square stood in comes first');
    const r = await S.find(dealt(0.6), CTX({ deal: 1 })); ok(r.near && r.near.go && r.near.eat && r.near.drink && !Object.keys(r.miss).length, 'three real places for three cards'); eq(net.count(/nominatim/), 1, 'one question about the hours'); eq(S.hours, 'checked', 'and it was answered');
    const q = net.log.find(u => /nominatim/.test(u)), ids = new URL(q).searchParams.get('osm_ids').split(','); ok(ids.length > 5 && ids.length <= 50 && ids.every(k => /^[NWR]\d+$/.test(k)), 'with at most fifty numbers in it (' + ids.length + ')'); ok(/extratags=1/.test(q), 'for the opening hours');
    ok(SLOTS().every(s => r.near[s].open === true || !T.kind(r.near[s].kind).inside), 'so the shops on the cards are known to be open');
    await S.find(dealt(0.6), CTX({ deal: 1, only: { drink: ['cafe'] } })); eq(net.count(/nominatim/), 1, 'the same deal asks no second time');
    ok(net.log.every(u => !/40\.7|73\.99/.test(u)) && !/40\.73|73\.99/.test(JSON.stringify(r.near)), 'the position is in no address, and in nothing that is kept'); ok(net.opts.every(x => x.credentials === 'omit' && !x.body && !x.headers), 'nothing about the person goes with a request');
    ok(S.places().every((p, i, a) => i === 0 || p.dist >= a[i - 1].dist), 'what is in hand is given nearest first'); }
  { const net = network({ hours: 'fail' }), S = person(net), r = await S.find(dealt(0.6), CTX({ deal: 1 })); ok(r.near && r.near.eat && r.near.eat.open === null && /没查到/.test(r.near.eat.note.zh), 'the question about the hours refused: the cards still have their shops, and say the hours were not found'); eq(net.count(/nominatim/), 1, 'and it is not asked again'); eq(S.hours, 'not checked', 'the search knows it'); }
  { const net = network({ hours: 'never' }), S = person(net), t = Date.now(), r = await S.find(dealt(0.6), CTX()); ok(r.near && r.near.eat && Date.now() - t < 2000, 'no answer about the hours in time: the cards go on without it'); }
  { const first = {}, net = network({ hours: ids => ids.filter((k, i) => i % 3).map((k, i) => ({ osm_type: 'node', osm_id: +k.slice(1), extratags: { opening_hours: i % 2 ? 'Mo-Su 22:00-23:00' : '24/7' } })) }), S = person(net), r = await S.find(dealt(0.6), CTX()); const asked = new URL(net.log.find(u => /nominatim/.test(u))).searchParams.get('osm_ids').split(','), gone = asked.filter((k, i) => !(i % 3)).map(k => k.toLowerCase());
    ok(SLOTS().every(s => !r.near[s] || gone.indexOf(r.near[s].id) < 0), 'a place the map no longer has is not picked'); ok(SLOTS().every(s => !r.near[s] || r.near[s].open !== false), 'nor one that is shut'); }
  { const net = network({ ofm: 'fail' }), S = person(net); eq(await S.start(), 'ready', 'the first source down: the second carries it'); ok(S.places().some(p => p.kind === 'ramen'), 'with its cuisines'); }
  { const net = network({ versa: 'fail' }), S = person(net); await S.start(); eq(net.count(/vector\.openstreetmap/), 4, 'the second source down: OpenStreetMap\'s own tiles stand in for it'); ok(S.failed.versatiles === 4 && S.answered.osmf === 4, 'and the search says who answered'); }
  { const net = network({ versa: 'html' }), S = person(net); await S.start(); eq(S.answered.osmf, 4, 'a page of HTML in place of a tile counts as no answer'); }
  { const net = network({ versa: 'never', osmf: 'never' }), S = person(net, { wait: Object.assign({}, QUICK, { tile: 5000 }) }), t = Date.now(); eq(await S.start(), 'ready', 'the second source hanging'); ok(Date.now() - t < 1500, 'does not hold up the names'); }
  { const net = network({ ofm: 'fail', versa: 'fail', osmf: 'fail' }), S = person(net), r = await S.find(dealt(0.6), CTX()); eq(S.state, 'no-answer', 'no source answers: that is what it says'); eq(JSON.stringify(r.miss), JSON.stringify({ go: 'answer', eat: 'answer', drink: 'answer' }), 'for each of the three cards'); eq(r.near, null, 'and nothing is made up'); eq(net.count(/nominatim/), 0, 'nor is anyone asked about hours'); }
  { const net = network({}), S = person(net, { err: 'denied' }), r = await S.find(dealt(0.6), CTX()); eq(S.state + ' ' + S.why, 'no-position denied', 'the location refused: that is what it says'); eq(r.miss.eat, 'position', 'for the cards too'); eq(net.count(/14\//), 0, 'and no square of any map is fetched'); await S.find(dealt(0.6), CTX()); eq(S.asks(), 1, 'a deal does not ask again where it was refused'); await S.start(true); eq(S.asks(), 2, 'a tap does'); }
  { const net = network({}); let answer, n = 0, came = 0; const S = T.search({ fetch: net, wait: Object.assign({ dialog: 25 }, QUICK), now: () => thirteen, ask: (again, cb) => { n++; answer = cb; }, late: () => { came++; } });
    eq(await S.start(), 'no-position', 'a phone that says nothing at all is not waited for for ever'); eq(S.why, 'silent', 'and that is told apart from a refusal'); eq(net.count(/14\//), 0, 'no map is fetched meanwhile');
    answer(null, { lat: SQ[0], lon: SQ[1] }); await new Promise(r => setTimeout(r, 200)); eq(S.state + ' ' + came, 'ready 1', 'the dialog answered after all: the places come, and the page is told'); eq(n, 1, 'without asking a second time'); const r = await S.find(dealt(0.6), CTX()); ok(r.near && r.near.eat, 'and the cards can be filled'); }
  { let answer; const S = T.search({ fetch: network({}), wait: Object.assign({ dialog: 25 }, QUICK), ask: (again, cb) => { answer = cb; } }); await S.start(); answer('denied'); eq(S.why, 'denied', 'a refusal that comes late is a refusal'); }
  { const net = network({}), S = person(net, { err: n => n === 1 ? 'timeout' : null }); await S.start(); eq(S.why, 'timeout', 'no fix in time'); const r = await S.find(dealt(0.6), CTX()); ok(r.near && S.asks() === 2, 'asked for once more when the person asks for cards, and then it comes'); }
  { const net = network({}), S = person(net); T.SOURCES.nominatim.on = false; const r = await S.find(dealt(0.6), CTX()); T.SOURCES.nominatim.on = true; ok(r.near && net.count(/nominatim/) === 0, 'the question about the hours can be switched off'); T.SOURCES.versatiles.on = false; const n2 = network({}), S2 = person(n2); await S2.start(); T.SOURCES.versatiles.on = true; eq(n2.count(/versatiles/), 0, 'and so can each source'); }
  { const net = network({ n: 1 }), S = person(net); await S.start(); ok(net.count(/openfreemap.*pbf/) === 25, 'where there is little about it looks one ring wider, and one more (' + net.count(/openfreemap.*pbf/) + ' squares)'); ok(net.count(/versatiles/) <= 9, 'the far ring for its names only (' + net.count(/versatiles/) + ')'); }
  { const net = network({ n: 0 }), S = person(net), r = await S.find(dealt(0.6), CTX()); eq(S.state, 'ready', 'an empty country: the map did answer'); eq(JSON.stringify(r.miss), JSON.stringify({ go: 'none', eat: 'none', drink: 'none' }), 'there is just nothing there, and that is what it says'); const l = await S.find(dealt(0.6), CTX({ only: { eat: ['ramen'] } })); eq(JSON.stringify(l.miss), '{"eat":"none:ramen"}', 'of the very kind that was wanted'); }
  { const net = network({}), S = person(net), r = await S.find(dealt(0), CTX()); ok(r.stay && !r.near && net.count(/14\//) === 0, 'nothing left in them: nothing is looked up'); }
  { const net = network({}), S = person(net); await S.start(); const c = dealt(0.95, 'calm', BDAYS[1]), L = T.luckyDir(E, c.card), n = net.count(/openfreemap.*pbf/); await S.find(c, CTX()); const far = net.count(/openfreemap.*pbf/) - n; ok(L.centre ? far === 0 || far === 5 : far >= 1 && far <= 3, 'a full tank: a few squares along the lucky direction (' + L.en + ', ' + far + ' more)'); }
  { const net = network({}), S = person(net); eq(S.now(dealt(0.6), CTX()), null, 'nothing in hand yet: nothing to choose from'); await S.start(); const r = S.now(dealt(0.6), CTX()); ok(r && r.near && r.near.eat, 'what is in hand can be chosen from at once'); eq(net.count(/nominatim/), 0, 'asking nobody'); }
  { const net = network({}), S = person(net), a = S.start(), b = S.start(); ok(a === b, 'asked twice at once, it looks once'); await a; const c = CTX({ off: true }); await S.find(dealt(0.6), c); eq(net.count(/nominatim/), 0, 'a deal that is no longer wanted asks nobody'); }
  { const night = new Date('2026-12-22T23:40:00Z'), S = person(network({}), { at: night }), c = dealt(0.6), r = await S.find(c, CTX({ at: night, only: { go: ['park'] } })), day = await S.find(c, CTX({ at: new Date('2026-12-22T17:30:00Z'), only: { go: ['park'] } })); eq(JSON.stringify(r.miss), '{"go":"dark"}', 'a turned card that wants a park, after dark: it says that it is dark'); ok(day.near && day.near.go.kind === 'park', 'by day it gets one');
    const none = await person(network({ n: 0 }), { at: night }).find(c, CTX({ at: night, only: { go: ['park'] } })); eq(JSON.stringify(none.miss), '{"go":"none:park"}', 'and where there is no park at all it says that instead'); }
  { const net = network({}), S = person(net), one = JSON.stringify((await S.find(dealt(0.6), CTX())).near), S2 = person(network({})), two = JSON.stringify((await S2.find(dealt(0.6), CTX())).near); eq(one, two, 'the same person, day, mood and town: the same three places'); }
}
T.providers.google.search().then(() => ok(false, 'Google must not run'), () => ok(true, 'Google is not enabled')).then(searches).then(() => Promise.all(ASKS)).then(done, err => { ok(false, 'a search threw ' + (err && err.stack || err)); done(); });
function done() {
  console.log('\n' + passes + ' passed, ' + fails + ' failed');
  process.exit(fails ? 1 : 0);
}
