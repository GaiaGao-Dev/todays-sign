// Run: node test/wear.test.js
// What to wear (src/wear.js) and the weather's say in where to go (src/nearby.js: roughSky), against the engine of the demo page (lab8/nearby/engine-26a6015.js).
// The weathers, the people and the places are MADE UP (birthdays: 1995-06-10, -12, -14, -15, -16, -18, 1993-02-08, 1996-02-15; places: test/fixtures/nearby-made-up-*.json).
const fs = require('fs'), path = require('path');
const W = require('../src/wear.js'), N = require('../src/nearby.js'), E = require(process.env.TS_ENGINE || path.join(__dirname, '..', 'lab8', 'nearby', 'engine-26a6015.js'));
let fails = 0, passes = 0, last = '';
function ok(cond, msg) { if (cond) passes++; else { fails++; if (msg !== last || fails < 12) console.log('FAIL  ' + msg); last = msg; } }
function eq(a, b, msg) { ok(JSON.stringify(a) === JSON.stringify(b), msg + '  (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
const BORN = [[1995, 6, 10], [1995, 6, 12], [1995, 6, 14], [1995, 6, 15], [1995, 6, 16], [1995, 6, 18], [1993, 2, 8], [1996, 2, 15]], MOODS = ['great', 'calm', 'tired', 'low', 'restless', 'celebrating'];
const sky = (lo, hi, more) => Object.assign({ src: 'nws', lo: lo, hi: hi, t: Math.round((lo + hi) / 2), feels: Math.round((lo + hi) / 2), wind: 10, wet: '', windy: false }, more || {});
const SKY = { cold: sky(-2, 3, { feels: -4 }), windy: sky(4, 7, { feels: 1, wind: 31, windy: true }), cool: sky(8, 12), rain: sky(8, 11, { wet: 'rain' }), snow: sky(-3, 1, { wet: 'snow', feels: -5 }), mild: sky(15, 21), warm: sky(23, 28), hot: sky(32, 36, { feels: 35 }), month: W.byMonth(new Date(2026, 11, 23), 40.7) };
function one(b, asc) { const natal = E.planets(E.jdn(b[0], b[1], b[2])); return { natal: natal, p: E.person(b[0], b[1], b[2], natal, asc === undefined ? null : asc) }; }
function input(b, day, wx, more) { const q = one(b, more && more.asc), ctx = E.context(day); if (more && more.venus !== undefined) q.natal = q.natal.map(x => x.name === 'venus' ? Object.assign({}, x, { lon: more.venus * 30 + 15, sign: more.venus }) : x); // Venus moved by hand through all twelve signs: the made-up birthdays hold but three of them
  return Object.assign({ E: E, person: q.p, ctx: ctx, planets: q.natal, gender: 'f', half: 'day', stay: false, energy: 0.6, mood: 'calm', weather: wx }, more || {}); }
const days = []; for (let i = 0; i < 30; i++) days.push(new Date(2026, 11, 1 + i, 12, 30));
const each = fn => BORN.forEach((b, i) => days.forEach((d, j) => { if ((i + j) % 3 === 0) fn(b, d, (i * 47 + j * 13) % 360, (i * 5 + j) % 12); }));

// ---------- the same in, the same out; and the colour of the door ----------
each((b, d, asc, venus) => Object.keys(SKY).forEach(k => {
  const w = W.pick(input(b, d, SKY[k], { asc: asc, venus: venus })), again = W.pick(input(b, d, SKY[k], { asc: asc, venus: venus })), luck = E.todayLuck(one(b, asc).p, E.context(d));
  eq(w, again, 'the same person, day, half and weather give the same outfit'); eq(w.el, luck.colour.el, 'the colour is the one the door shows'); eq(w.rank[0], w.el, 'and it stands first of the five');
  eq(w.rank.slice().sort(), ['earth', 'fire', 'metal', 'water', 'wood'], 'all five are put in order'); eq(w.dye[w.main], w.el, 'the main piece wears it');
  const least = w.rank[4], BAD = { water: ['ink', 'navy', 'coal', 'denim', 'water', 'royal'], fire: ['wine', 'brick', 'fire', 'scarlet'], wood: ['moss', 'pine', 'wood'], earth: ['camel', 'cocoa', 'sand', 'earth'], metal: ['cream', 'ivory', 'silver', 'metal'] }[least];
  Object.keys(w.dye).forEach(id => { if (id !== w.accent && !(least === 'metal' && id === 'sneakers')) ok(BAD.indexOf(w.dye[id]) < 0, 'no large piece is in the colour to wear little of: ' + id + ' ' + w.dye[id] + ' on a day of little ' + least); });
  ok(w.buy.zh && w.buy.en && /[一-龥]/.test(w.buy.zh) && !/[一-龥]/.test(w.buy.en), 'words to look for the main piece with, in both languages');
}));
eq(W.rank('fire'), ['fire', 'wood', 'earth', 'metal', 'water'], 'the lucky one, what feeds it, what it feeds, what it holds down, what holds it down');

// ---------- how warm ----------
each((b, d, asc, venus) => ['f', 'm', ''].forEach(g => {
  const at = k => W.pick(input(b, d, SKY[k], { asc: asc, venus: venus, gender: g }));
  ['cold', 'windy', 'snow'].forEach(k => { const w = at(k); ok(/^(coat|puffer)$/.test(w.outer), 'a coat or a down jacket at five degrees and under'); ok(!w.dress && !/tee/.test(w.top), 'and wool under it'); });
  ['cool', 'rain'].forEach(k => { const w = at(k); ok(!!w.outer, 'something over it under fourteen'); if (/blazer|biker|cardigan/.test(w.outer)) ok(/rollneck|knit|hoodie/.test(w.top), 'under fourteen there is wool beneath a jacket, not a shirt: ' + w.outer + ' over ' + w.top); ok(w.dress !== 'slip', 'no slip dress under fourteen'); });
  const m = at('mild'); if (m.dress === 'slip') ok(!!m.outer, 'a slip dress has something over it under twenty-two'); ok(!/coat|puffer/.test(m.outer), 'no winter coat at eighteen degrees');
  ['warm', 'hot'].forEach(k => ok(!at(k).outer, 'one layer over twenty-two')); eq(at('rain').accent, 'umbrella', 'an umbrella in the rain'); ok(at('rain').shoes !== 'heels', 'no heels in the rain');
  if (g !== 'f') Object.keys(SKY).forEach(k => { const w = at(k); ok([w.bottom, w.dress, w.shoes, w.accent].every(id => !/skirt|slip|heels|earrings/.test(id)), 'no skirt, dress, heels or earrings for a man, nor for whoever did not say'); });
  const h = W.pick(input(b, d, SKY.cold, { asc: asc, venus: venus, gender: g, stay: true })); ok(h.shoes === 'slippers' && /cardigan|hoodie|^$/.test(h.outer) && (h.dress === 'pyjamas' || /hoodie|tee/.test(h.top)), 'clothes for home on a day at home'); eq(h.dye[h.main], h.el, 'in the same colour');
}));
{ let slips = 0; for (let v = 0; v < 12; v++) BORN.forEach(b => days.forEach(d => { const w = W.pick(input(b, d, SKY.mild, { venus: v })); if (w.dress) { slips++; ok(!!w.outer, 'at eighteen degrees a slip dress never goes out by itself'); } })); ok(slips > 40, 'and it does go out with something over it (' + slips + ')'); }
eq([5, 6, 14, 15, 22, 23].map(W.bandOf), [0, 1, 1, 2, 2, 3], 'the bands');
{ const seen = {}; each((b, d, asc, venus) => { const w = W.pick(input(b, d, SKY.cool, { asc: asc, venus: venus })); seen[(w.outer || '-') + '/' + (w.top || w.dress)] = 1; }); ok(Object.keys(seen).length >= 8, 'a cool day has many outfits (' + Object.keys(seen).length + ')'); }

// ---------- the words ----------
const wide = s => Array.from(s).reduce((n, c) => n + (/[　-鿿＀-￯]/.test(c) ? 2 : 1), 0); let longest = [0, 0, 0, 0];
each((b, d, asc, venus) => ['f', 'm'].forEach(g => Object.keys(SKY).concat('home').forEach(k => {
  const w = W.pick(input(b, d, SKY[k] || SKY.mild, { asc: asc % 3 ? asc : undefined, venus: venus, gender: g, stay: k === 'home' })), t = W.words(w, E), all = [t.name[0], t.note[0], t.fit.zh].concat(t.full.map(x => x.zh)).join(' '), en = [t.name[1], t.note[1], t.fit.en].concat(t.full.map(x => x.en)).join(' ');
  ok(!/undefined|NaN|null/.test(all + en), 'nothing is missing from the words: ' + (/.{12}(undefined|NaN|null).{8}/.exec(all + en) || [''])[0]); ok(!/[一-龥]/.test(en), 'no Chinese in the English'); eq(t.full.length, 4, 'four blocks on the back');
  ok((t.fit.zh.match(/。/g) || []).length === 2 && /^你金星在/.test(t.fit.zh) && /衬你。/.test(t.fit.zh), 'two sentences under the name, the first about the person'); ok(!/[!！]/.test(all), 'no shouting');
  longest = [Math.max(longest[0], wide(t.fit.zh)), Math.max(longest[1], t.fit.en.length), Math.max(longest[2], ...t.full.map(x => wide(x.zh))), Math.max(longest[3], ...t.full.map(x => x.en.length))];
  ok(t.note[0].indexOf(E.BAZI_LUCKY[w.el].zh) >= 0, 'the small line names the colour'); if (k === 'month') ok(/天气没取到/.test(t.fit.zh) && /No weather came/.test(t.fit.en) && !/°C/.test(t.note[0]), 'where no weather came it says so, and gives no degrees');
  for (let i = 0; i < 5; i++) { const f = W.five(w, E, i); ok(f.zh.join('').indexOf('undefined') < 0 && f.en.join('').indexOf('undefined') < 0, 'each of the five charms has its words'); }
})));
ok(longest[0] <= 84 && longest[1] <= 170 && longest[2] <= 190 && longest[3] <= 300, 'the words fit their places: ' + longest);

// ---------- the line under the name and the back say the same thing about the weather ----------
const MORE = { mildwind: sky(15, 17, { wind: 30, windy: true }), mildrain: sky(16, 19, { wet: 'rain' }), swing: sky(14, 24), hotwind: sky(28, 32, { wind: 33, windy: true }), hotrain: sky(24, 27, { wet: 'rain' }), hotswing: sky(16, 30), coolwind: sky(9, 12, { wind: 30, windy: true }) };
each((b, d, asc, venus) => ['f', 'm'].forEach(g => Object.keys(SKY).concat(Object.keys(MORE)).forEach(k => {
  const w = W.pick(input(b, d, SKY[k] || MORE[k], { asc: asc, venus: venus, gender: g })), t = W.words(w, E), front = t.fit.zh.split('。')[1], back = t.full[3].zh, name = k + ': ' + front + ' / ' + back;
  if (k === 'mildwind') ok(!!w.outer, 'something against the wind at sixteen degrees'); if (/扣上|拉上/.test(front)) ok(!!w.outer && !/能脱|不用外套|薄薄/.test(back), 'buttoned up in front, not taken off behind: ' + name); if (/不用外套/.test(back)) ok(!/外套/.test(front), 'no jacket is no jacket: ' + name);
  eq(/带件外套/.test(front), /带件外套/.test(back), 'a jacket to carry is said on both sides: ' + name); if (/rain/.test(k)) ok(/伞/.test(front), 'the umbrella: ' + name); if (/里面这件/.test(t.full[1].zh)) ok(!!w.outer && !!w.top, '“the one inside” only under something: ' + t.full[1].zh); if (/贴身穿/.test(front)) eq(w.top, 'rollneck', 'only a roll-neck goes next to the skin');
  ok(!/(^|[.:] )(Sun|Moon) is/.test(t.full[1].en), 'the Sun and the Moon have their article: ' + t.full[1].en);
  if (w.band === 0) ok(!/料子挑轻的/.test(t.full[1].zh), 'light and airy in the frost is only the layer next to you: ' + t.full[1].zh); if (w.band === 3) ok(!/厚实/.test(t.full[1].zh), 'no thick cloth in the heat: ' + t.full[1].zh);
  ok(!/undefined|null/.test(name + t.fit.en + t.full[1].en + t.full[3].en), 'nothing missing: ' + name + t.fit.en); })));

// ---------- the weather ----------
const period = (h, f, more) => Object.assign({ startTime: new Date(Date.UTC(2026, 11, 23, h)).toISOString(), endTime: new Date(Date.UTC(2026, 11, 23, h + 1)).toISOString(), temperature: f, temperatureUnit: 'F', probabilityOfPrecipitation: { value: 0 }, windSpeed: '5 mph', shortForecast: 'Sunny' }, more || {}), reply = l => ({ properties: { periods: l } }), noon = new Date(Date.UTC(2026, 11, 23, 12, 30));
{ const l = []; for (let h = 6; h < 23; h++) l.push(period(h, 30 + h)); const r = W.readHours(reply(l), noon); eq([r.lo, r.hi, r.t], [6, 10, 8], 'the hours from now on, nine of them, in degrees C'); }
eq(W.readHours(reply([12, 13, 14, 15].map(h => period(h, 41, { probabilityOfPrecipitation: { value: 70 }, shortForecast: 'Rain' }))), noon).wet, 'rain', 'rain'); eq(W.readHours(reply([12, 13, 14, 15].map(h => period(h, 28, { probabilityOfPrecipitation: { value: 70 }, shortForecast: 'Snow Likely' }))), noon).wet, 'snow', 'snow');
{ const r = W.readHours(reply([12, 13, 14].map(h => period(h, 41, { windSpeed: '15 to 20 mph' }))), noon); ok(r.windy && r.feels < r.t, 'a wind, and what it makes of the cold'); } eq(W.readHours(reply([]), noon), null, 'an empty reply is no weather'); eq(W.readHours({}, noon), null, 'nor is a strange one');
ok(W.byMonth(new Date(2026, 0, 15), 40.7).t <= 3 && W.byMonth(new Date(2026, 6, 15), 40.7).t >= 24 && W.byMonth(new Date(2026, 6, 15), -34).t < W.byMonth(new Date(2026, 0, 15), -34).t, 'the month and the latitude'); ok(W.inStates(40.7, -74) && W.inStates(21.3, -157.8) && !W.inStates(35.7, 139.7) && !W.inStates(51.5, -0.1), 'the United States, and not Tokyo or London');

// ---------- where to go in that weather ----------
const at0 = new Date(2026, 11, 23, 12, 40), OUT = /^(park|garden|waterfront|viewpoint|ferry|market)$/;
eq(['cold', 'windy', 'rain', 'snow', 'hot', 'month'].map(k => !!N.roughSky(SKY[k])), [true, true, true, true, true, true], 'rough days'); eq(['cool', 'mild', 'warm'].map(k => N.roughSky(SKY[k])), [null, null, null], 'days to be out'); eq(N.roughSky(null), null, 'no weather at all sets nothing aside');
eq(N.roughSky(sky(1, 1, { feels: -3 })), ['今天外面1度', 'it is 34 °F outside'], 'what is the matter, in both languages'); eq(N.roughSky(sky(7, 7, { feels: 4 }))[1], 'it feels like 39 °F', 'where it only feels that cold');
ok(!N.outOfDoors({ id: 'market' }, { name: 'The Old Market Hall', tags: {} }) && N.outOfDoors({ id: 'market' }, { name: 'Sunday Flea', tags: {} }) && !N.outOfDoors({ id: 'market' }, { name: 'Sunday Flea', tags: { covered: 'yes' } }) && !N.outOfDoors({ id: 'museum' }, { name: 'x' }), 'a market under a roof is not out of doors');
let outside = 0; ['city', 'suburb'].forEach(k => { const F = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures', 'nearby-made-up-' + k + '.json'), 'utf8')), pl = N.parse(F, F.centre.lat, F.centre.lon);
  BORN.forEach(b => MOODS.forEach(m => [0.3, 0.55, 0.95].forEach(e => { const natal = one(b).natal, c = E.drawCard({ y: b[0], m: b[1], d: b[2], mood: m, energy: e, natal: natal, system: 'mix', gender: 'f', where: 'anywhere', restrictions: {} }, at0), run = s => N.pick({ card: c, restrictions: {}, natal: natal }, pl, { at: at0, engine: E, sky: s, debug: true });
    const fair = run(SKY.mild), none = run(null); eq([fair.go && fair.go.id, fair.eat && fair.eat.id, fair.drink && fair.drink.id], [none.go && none.go.id, none.eat && none.eat.id, none.drink && none.drink.id], 'a mild day changes nothing'); if (fair.go && OUT.test(fair.go.kind)) outside++;
    ['cold', 'rain', 'hot', 'windy'].forEach(q => { const r = run(SKY[q]), t = r.tally && r.tally.go; ok(!r.go || !OUT.test(r.go.kind), 'nobody is sent out of doors when it is ' + q); eq([r.eat && r.eat.id, r.drink && r.drink.id], [none.eat && none.eat.id, none.drink && none.drink.id], 'what to eat and drink does not change'); eq(run(SKY[q]).go && run(SKY[q]).go.id, r.go && r.go.id, 'the same weather, the same place');
      if (t) { let gone = 0; Object.keys(t).forEach(x => { if (x !== 'all') gone += t[x]; }); eq(t.all - gone, r.counts.go, 'the sums of the outing add up'); }
      if (r.go && t.sky) { const z = r.go.full[3].zh.replace(/ /g, ''), n = (z.match(/(\d+)个/g) || []).map(x => parseInt(x)); ok(z.indexOf(N.roughSky(SKY[q])[0]) > 0 && z.indexOf('户外的' + t.sky + '个') > 0 && r.go.full[3].en.indexOf(t.sky + ' outdoors (' + N.roughSky(SKY[q])[1] + ')') > 0, 'and the weather is named with its number: ' + z.slice(0, 80)); const i = n.length - (/这十天/.test(z) ? 2 : 1); eq(n[0] - n.slice(1, i).reduce((a, x) => a + x, 0), n[i], 'the figures on the card add up: ' + z.slice(0, 90)); } });
  }))); });
ok(outside > 0, 'on a mild day some are sent out of doors (' + outside + ')');
{ const have = {}, inside = {}; E.DO.forEach(x => { have[x.id] = 1; if (N.OUT_ITEMS.indexOf(x.id) < 0) inside[x.id] = 1; }); N.OUT_ITEMS.forEach(id => ok(have[id], 'an outing the engine has: ' + id));
  [8, 12, 15, 19, 23].forEach(h => BORN.forEach(b => MOODS.forEach(m => [0.2, 0.55, 0.95].forEach(e => { const c = E.drawCard({ y: b[0], m: b[1], d: b[2], mood: m, energy: e, natal: one(b).natal, system: 'mix', gender: 'f', where: 'anywhere', restrictions: {}, have: Object.assign({}, inside, haveFood()) }, new Date(2026, 11, 23, h, 10)); ok(c.picks.go && N.OUT_ITEMS.indexOf(c.picks.go.id) < 0, 'and where there is no place, the card’s own outing is indoors too: ' + (c.picks.go && c.picks.go.id) + ' at ' + h); })))); }
function haveFood() { const o = {}; [E.MENU, E.GEN].forEach(g => { (Array.isArray(g) ? g : Object.values(g).flat()).forEach(x => { if (x && x.id) o[x.id] = 1; }); }); return o; }

console.log(passes + ' passed, ' + fails + ' failed'); process.exit(fails ? 1 : 0);
