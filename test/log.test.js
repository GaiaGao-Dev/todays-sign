// Run: node test/log.test.js
// The pure parts of the record of use (src/log.js): how what was filled in is made coarse, and that a birthday, a name or
// anything typed cannot get into an event whatever is handed to it. Every birthday here is made up.
const L = require('../src/log.js'), E = require('../src/engine.js');
let fails = 0, passes = 0;
function ok(cond, msg) { if (cond) passes++; else { fails++; console.log('FAIL  ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + '  (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
const J = (x) => JSON.stringify(x);
L.items(E); // the engine's dishes, drinks and places: a pick is one of these or it is dropped
const NOW = new Date(2026, 11, 11, 13, 0); // the day the tests stand on
const person = (y, m, d) => E.person(y, m, d);
const S0 = { lang: 'both', birth: '1995-06-10', btime: '', btz: 'here', gender: 'f', R: {}, pair: { name: 'Jay', birth: '1993-02-08' } };

// --- the age, as one of seven ranges
eq(L.ageBand(2008, 12, 12, NOW), 'u18', 'age: seventeen until the birthday');
eq(L.ageBand(2008, 12, 11, NOW), '18-20', 'age: eighteen on the birthday');
eq(L.ageBand(2005, 12, 12, NOW), '18-20', 'age: twenty, the day before turning twenty-one');
eq(L.ageBand(2005, 12, 11, NOW), '21-24', 'age: twenty-one on the birthday');
eq(L.ageBand(2001, 12, 11, NOW), '25-29', 'age: twenty-five');
eq(L.ageBand(1996, 12, 11, NOW), '30-39', 'age: thirty');
eq(L.ageBand(1986, 12, 11, NOW), '40-49', 'age: forty');
eq(L.ageBand(1976, 12, 12, NOW), '40-49', 'age: forty-nine, the day before turning fifty');
eq(L.ageBand(1976, 12, 11, NOW), '50+', 'age: fifty');
eq(L.ageBand(1931, 1, 1, NOW), '50+', 'age: ninety-five');

// --- what was filled in, made coarse
let c = L.coarse(S0, person(1995, 6, 10), NOW, {});
eq(J(c), J({ sun: 'gemini', dm: 'water', age: '30-39', time: false, sex: 'f', lang: 'both', diet: [], nodrink: false }), 'coarse: 1995-06-10, female, nothing else given');
c = L.coarse({ lang: 'zh', birth: '1995-06-10', btime: '08:30', btz: '8', gender: '', R: { spicy: true, pork: true, alcohol: true, nonsense: true } }, person(1995, 6, 10), NOW, {});
eq(J(c), J({ sun: 'gemini', dm: 'water', age: '30-39', time: true, sex: 'none', lang: 'zh', diet: ['pork', 'spicy'], nodrink: true }), 'coarse: a time given, sex not said, three things ticked (not drinking is a field of its own)');
eq(L.coarse({ birth: '' }, null, NOW, {}), null, 'coarse: no birthday, nothing to say');
eq(L.coarse({ birth: '10 June 1995' }, person(1995, 6, 10), NOW, {}), null, 'coarse: a birthday not written as a date is not read');
ok(!/\d{3}/.test(J(L.coarse(S0, person(1995, 6, 10), NOW, {}))), 'coarse: no run of three digits anywhere in it, so no year and no date');
ok(!/Jay|1993/.test(J(L.coarse(S0, person(1995, 6, 10), NOW, {}))), 'coarse: nothing of the other person');
c = L.coarse({ lang: 'en', birth: '1995-06-10', btime: '08:30', btz: '8', gender: 'f', R: {} }, person(1995, 6, 10), NOW, { birth: true });
ok(c.birth === '1995-06-10' && c.btime === '08:30' && c.btz === '8', 'coarse: with the switch on, the birthday exactly as typed, with its time and zone');
c = L.coarse(S0, person(1995, 6, 10), NOW, { birth: 'yes' });
ok(c.birth === undefined, 'coarse: the switch is on only when it is exactly true');
eq(L.sigOf(L.coarse(S0, person(1995, 6, 10), NOW, {})), L.sigOf(L.coarse(S0, person(1995, 6, 10), new Date(2037, 0, 1), {})), 'coarse: a birthday passing (another age range) is not a change to what was filled in');
ok(L.sigOf(L.coarse(S0, person(1995, 6, 10), NOW, {})) !== L.sigOf(L.coarse(Object.assign({}, S0, { gender: 'm' }), person(1995, 6, 10), NOW, {})), 'coarse: another sex chosen is a change');

// --- what an event may hold
eq(L.clean('nonsense', { a: 1 }, {}), null, 'clean: a name that is not in the list is not an event');
eq(L.clean('constructor', {}, {}), null, 'clean: nor is a name every object has');
eq(L.clean(42, {}, {}), null, 'clean: nor a number');
eq(J(L.clean('mood', { mood: 'calm', name: 'Jay', birth: '1995-06-10', note: 'I feel fine today' }, {})), J({ mood: 'calm' }), 'clean: fields that are not in the list are left out');
eq(J(L.clean('mood', { mood: 'elated' }, {})), '{}', 'clean: a word that is not in a field’s list is left out');
eq(J(L.clean('mood', null, {})), '{}', 'clean: no fields at all is still an event');
eq(J(L.clean('energy', { e: 0.3456, level: 1 }, {})), J({ e: 0.35, level: 1 }), 'clean: a number is kept to the places its rule gives');
eq(J(L.clean('energy', { e: 1.5, level: 9 }, {})), '{}', 'clean: a number out of its range is left out');
eq(J(L.clean('energy', { e: '0.5', level: NaN }, {})), '{}', 'clean: a number written as words, or not a number, is left out');
eq(J(L.clean('pillars', { on: 'true' }, {})), '{}', 'clean: yes or no is true or false and nothing else');
eq(J(L.clean('profile', { diet: ['pork', 'pork', 'Jay', 'spicy', 1995, { a: 1 }] }, {})), J({ diet: ['pork', 'spicy'] }), 'clean: of a list, only the words in its list, once each');
eq(J(L.clean('profile', { diet: 'pork' }, {})), '{}', 'clean: a list is a list');
eq(J(L.clean('turn', { card: 'eat', pick: 'g-hand-rolls', kind: 'eat', fresh: true }, {})), J({ card: 'eat', pick: 'g-hand-rolls', kind: 'eat', fresh: true }), 'clean: a pick the engine knows is kept');
eq(J(L.clean('turn', { card: 'eat', pick: 'jay' }, {})), J({ card: 'eat' }), 'clean: a pick the engine does not know is left out');
eq(J(L.clean('open', { ref: 'www.xiaohongshu.com', nav: 'zh-hans', w: 390, h: 844, dpr: 3 }, {})), J({ nav: 'zh-hans', w: 390, h: 844, dpr: 3, ref: 'www.xiaohongshu.com' }), 'clean: where from is a host name');
eq(J(L.clean('open', { ref: 'https://www.xiaohongshu.com/explore/abc?id=1' }, {})), '{}', 'clean: a whole address is not a host name');
eq(J(L.clean('profile', { birth: '1995-06-10', btime: '08:30', btz: '8', sun: 'gemini' }, {})), J({ sun: 'gemini' }), 'clean: the birthday is left out while the switch is off');
eq(J(L.clean('profile', { birth: '1995-06-10', btime: '08:30', btz: '8', sun: 'gemini' }, { birth: true })), J({ sun: 'gemini', birth: '1995-06-10', btime: '08:30', btz: '8' }), 'clean: and kept with the switch on');
eq(J(L.clean('profile', { birth: 'the tenth of June' }, { birth: true })), '{}', 'clean: even with the switch on, only a date goes where the date goes');
eq(J(L.clean('deal', { birth: '1995-06-10' }, { birth: true })), '{}', 'clean: and only in the one event that has a place for it');

// Whatever is handed in, to any field of any event: a birthday in any of its spellings, a name, a sentence, a nested thing.
// (A host name is the one free shape there is, in `ref` and the `src` of an error; it comes from the browser, not from the keyboard.)
const BAD = ['1995-06-10', '1995/06/10', '1995.6.10', '19950610', '10/06/1995', 'June 10, 1995', '1995-06-10T08:30', 19950610, 10061995, 'Jay', 'jay', 'JAY', '高歌', 'Listy Gao', 'I was born in the morning, in Shanghai', '08:30', 'calm; DROP TABLE',
  { birth: '1995-06-10' }, ['1995-06-10'], ['Jay'], [['pork']], () => '1995-06-10', null, undefined, Infinity, -1e9, 'x'.repeat(500), '<script>', '{"birth":"1995-06-10"}', new Date(1995, 5, 10)];
let leaks = [], tried = 0;
Object.keys(L.SCHEMA).forEach((name) => Object.keys(L.SCHEMA[name]).forEach((field) => BAD.forEach((bad) => {
  tried++; const out = L.clean(name, { [field]: bad }, {}), s = J(out);
  if ((field in out && J(out[field]) !== '[]') || /1995|Jay|jay|JAY|高歌|Listy|Shanghai|born|DROP|script/.test(s)) leaks.push(name + '.' + field + ' <- ' + String(J(bad)).slice(0, 40) + ' -> ' + s);
})));
ok(leaks.length === 0, 'clean: ' + tried + ' attempts to put a birthday, a name or a sentence into each field of each event: ' + (leaks.length ? leaks.slice(0, 5).join('; ') : 'none got in'));
leaks = []; tried = 0;
Object.keys(L.SCHEMA).forEach((name) => Object.keys(L.SCHEMA[name]).forEach((field) => BAD.forEach((bad) => { // the same with the switch on: the date gets in at `profile.birth`, shaped as a date, and nowhere else
  tried++; const out = L.clean(name, { [field]: bad }, { birth: true }), s = J(out), allowed = name === 'profile' && ((field === 'birth' && bad === '1995-06-10') || (field === 'btime' && bad === '08:30'));
  if (!allowed && ((field in out && J(out[field]) !== '[]') || /1995|Jay|jay|JAY|高歌|Listy|Shanghai|born|DROP|script/.test(s))) leaks.push(name + '.' + field + ' <- ' + String(J(bad)).slice(0, 40) + ' -> ' + s);
})));
ok(leaks.length === 0, 'clean: with the switch on, ' + tried + ' attempts: ' + (leaks.length ? leaks.slice(0, 5).join('; ') : 'the birthday gets in only where it belongs, shaped as a date'));

// --- an error is one word: its text is never kept, because a browser may quote in it what it was reading
eq(L.typeOf(new TypeError('x is not a function')), 'TypeError', 'error: by its name');
eq(L.typeOf('Uncaught ReferenceError: openToday is not defined'), 'ReferenceError', 'error: from what the browser says');
eq(L.typeOf('Uncaught Error: no'), 'Error', 'error: a plain one');
eq(L.typeOf('Script error.'), 'other', 'error: one the browser will not describe');
eq(L.typeOf('Unexpected token \'J\', "Jay 1993-02-08" is not valid JSON'), 'other', 'error: words alone, quoting what was read: only that there was one');
eq(L.typeOf(new SyntaxError('Unexpected token \'1\', "1995-06-10" is not valid JSON')), 'SyntaxError', 'error: the same as an error object: its name and nothing of its words');
eq(L.typeOf({ name: '1995-06-10' }), 'other', 'error: a name that is not one of the names');
eq(L.typeOf(undefined), 'other', 'error: nothing at all');
eq(J(L.clean('error', { kind: 'error', type: 'TypeError', src: 'page', line: 1203, col: 88, msg: 'Jay was here', message: '1995-06-10', stack: 'at x' }, {})), J({ kind: 'error', type: 'TypeError', src: 'page', line: 1203, col: 88 }), 'error: there is no field for its words');

// --- the browser, read coarsely
eq(L.navOf('zh-CN'), 'zh-hans', 'language: zh-CN'); eq(L.navOf('zh-TW'), 'zh-hant', 'language: zh-TW'); eq(L.navOf('zh-Hant-HK'), 'zh-hant', 'language: zh-Hant-HK');
eq(L.navOf('en-US'), 'en', 'language: en-US'); eq(L.navOf('tlh'), 'other', 'language: one not in the list'); eq(L.navOf(undefined), 'other', 'language: none given');
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';
eq(J(L.uaOf(IPHONE, 5)), J({ os: 'ios', via: 'browser', browser: 'safari', device: 'phone' }), 'browser: Safari on an iPhone');
eq(J(L.uaOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.54(0x18003637) NetType/WIFI Language/zh_CN', 5)), J({ os: 'ios', via: 'wechat', browser: 'other', device: 'phone' }), 'browser: opened inside WeChat on an iPhone');
eq(J(L.uaOf('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', 5)), J({ os: 'android', via: 'browser', browser: 'chrome', device: 'phone' }), 'browser: Chrome on an Android phone');
eq(J(L.uaOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', 5)), J({ os: 'ios', via: 'browser', browser: 'safari', device: 'tablet' }), 'browser: an iPad, which calls itself a Mac but can be touched');
eq(J(L.uaOf('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0', 0)), J({ os: 'windows', via: 'browser', browser: 'edge', device: 'desktop' }), 'browser: Edge on Windows');
eq(L.hostOf('https://www.xiaohongshu.com/explore/abc?x=1'), 'www.xiaohongshu.com', 'where from: the host of an address and nothing after it');
eq(L.hostOf(''), '', 'where from: nothing');

// --- numbers: who, and which visit
function seeded(seed) { let x = seed >>> 0; return () => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; }; }
const T0 = Date.UTC(2026, 11, 11, 18, 0, 0), u7 = L.uuid7(T0, seeded(7)), u4 = L.uuid4(seeded(4));
ok(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(u7), 'a visit’s number is a version 7 UUID: ' + u7);
eq(parseInt(u7.replace(/-/g, '').slice(0, 12), 16), T0, 'and it begins with the time the visit began');
ok(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(u4), 'a visitor’s number is a version 4 UUID, random and nothing else: ' + u4);
ok(L.uuid4() !== L.uuid4(), 'two visitors do not get the same number');
let st = L.visitStep(null, null, T0, seeded(1));
ok(st.fresh && st.who.visits === 1 && st.sess.n === 1 && st.who.id.length === 36, 'visit: someone new: a number is made, and this is visit 1');
const id = st.who.id; st.sess.last = T0 + 60000;
let st2 = L.visitStep(st.who, st.sess, T0 + 20 * 60000, seeded(2));
ok(!st2.fresh && st2.sess.n === 1 && st2.who.visits === 1 && st2.sess.sid === st.sess.sid, 'visit: the page loaded again in the same tab twenty minutes on: the same visit');
st2 = L.visitStep(st.who, st.sess, T0 + 60000 + L.GAP + 1, seeded(3));
ok(st2.fresh && st2.sess.n === 2 && st2.who.id === id && st2.sess.sid !== st.sess.sid, 'visit: half an hour after the last thing recorded: visit 2, the same visitor');
st2 = L.visitStep(st2.who, null, T0 + 2 * 3600000, seeded(4));
ok(st2.fresh && st2.sess.n === 3 && st2.who.id === id, 'visit: a new tab (nothing kept for it yet): visit 3, the same visitor');
st2 = L.visitStep(st2.who, { sid: 'x', n: 3 }, T0 + 3 * 3600000, seeded(5));
ok(st2.fresh && st2.sess.n === 4, 'visit: a record of a visit with no times in it is not trusted');
st2 = L.visitStep('garbage', 'garbage', T0, seeded(6));
ok(st2.fresh && st2.who.visits === 1 && st2.who.id.length === 36, 'visit: what was kept cannot be read: begun again');
const ring = []; for (let i = 0; i < 260; i++) L.ringPush(ring, { i }, L.RING);
ok(ring.length === 200 && ring[0].i === 60 && ring[199].i === 259, 'the record on the device holds the last 200 and lets the oldest go');

// --- what goes to PostHog
const PH = L.adapters.posthog, CFG = { key: 'phc_TESTONLYnotarealkey0000000000', host: 'https://us.i.posthog.com', build: 'demo', rev: '625d5e5' };
ok(PH.keyOk('phc_TESTONLYnotarealkey0000000000'), 'posthog: a project token is taken');
ok(!PH.keyOk('phx_personalkeypersonalkey00000000') && !PH.keyOk('phs_secretkeysecretkey0000000000') && !PH.keyOk('') && !PH.keyOk(undefined) && !PH.keyOk('phc_short'), 'posthog: a personal key, a secret key, a short one or none is refused');
eq(PH.url(CFG), 'https://us.i.posthog.com/batch/', 'posthog: the batch address of the US cloud');
eq(PH.url({ host: 'https://eu.i.posthog.com/' }), 'https://eu.i.posthog.com/batch/', 'posthog: or of another host');
eq(PH.url({}), 'https://us.i.posthog.com/batch/', 'posthog: the US cloud when none is given');
eq(PH.type, 'text/plain', 'posthog: sent as plain text, so that the browser asks no question first');
const CTX = { id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee', now: T0 + 5000, url: 'https://example.org/todays-sign/demo/', host: 'example.org', path: '/todays-sign/demo/' };
const ent = (n, p, i) => ({ t: T0 + i * 1000, n, p: L.clean(n, p, {}), v: 2, i, sid: u7, u: L.uuid7(T0 + i, seeded(100 + i)) });
const body = PH.body([ent('open', { how: 'load', visit: 2, first: false, lang: 'both', nav: 'zh-hans', w: 390, h: 844, dpr: 3, home: false, ref: 'www.xiaohongshu.com', via: 'wechat', os: 'ios', browser: 'other', device: 'phone', profile: true, dealt: false, part: 'lunch', reduced: false, page: true }, 1),
  ent('profile', Object.assign({ how: 'new' }, L.coarse(S0, person(1995, 6, 10), NOW, {})), 2), ent('mood', { mood: 'calm' }, 3), ent('lang', { to: 'zh', from: 'both' }, 4), ent('pair', { on: true, named: true }, 5)], CFG, CTX);
eq(body.api_key, CFG.key, 'posthog: the key at the head of the batch'); eq(body.sent_at, new Date(T0 + 5000).toISOString(), 'posthog: when it was sent'); eq(body.batch.length, 5, 'posthog: one entry for each event');
const b0 = body.batch[0], b1 = body.batch[1];
eq(b0.event, '$pageview', 'posthog: the page opened goes under the service’s own name for it');
eq(b0.distinct_id, CTX.id, 'posthog: the visitor’s number is the distinct_id'); eq(b0.timestamp, new Date(T0 + 1000).toISOString(), 'posthog: each with its own time');
ok(b0.properties.$session_id === u7 && b0.properties.$current_url === CTX.url && b0.properties.visit === 2 && b0.properties.seq === 1 && b0.properties.how === 'load', 'posthog: the visit’s number, the address of the page, which visit, which step');
ok(body.batch.every((b) => b.properties.build === 'demo' && b.properties.rev === '625d5e5'), 'posthog: which copy and which state of the code, on every event');
ok(b0.properties.$os === 'iOS' && b0.properties.$device_type === 'Mobile' && b0.properties.$browser === 'wechat' && b0.properties.$referring_domain === 'www.xiaohongshu.com' && b0.properties.$viewport_width === 390, 'posthog: the device and where from, also under the names its tables look for');
ok(b0.properties.$set.visits === 2 && b0.properties.$set_once.first_ref === 'www.xiaohongshu.com', 'posthog: the number of visits stands on the person');
eq(b1.event, 'profile', 'posthog: every other event keeps its own name');
eq(J(b1.properties.$set), J(L.coarse(S0, person(1995, 6, 10), NOW, {})), 'posthog: what was filled in, made coarse, stands on the person');
eq(body.batch[3].properties.$set.lang, 'zh', 'posthog: a change of language stands on the person'); eq(body.batch[4].properties.$set.pair, true, 'posthog: so does a second person, as yes or no');
ok(!/\$ip|"ip"|geoip/i.test(J(body)), 'posthog: no address (IP) is ever written into an event: the service takes it from the call');
ok(!/1995|06-10|Jay|1993/.test(J(body)), 'posthog: no birthday and no name in what is sent');
ok(J(body).length < 4000, 'posthog: five events are a small thing to send (' + J(body).length + ' bytes)');

// --- many made-up people: nothing of the date in what is made of it
{ const rnd = seeded(20261211); let bad = 0, n = 0, seen = {};
  for (let k = 0; k < 600; k++) {
    const y = 1935 + Math.floor(rnd() * 77), m = 1 + Math.floor(rnd() * 12), d = 1 + Math.floor(rnd() * 28), iso = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    const R = {}; E.RESTRICTIONS.forEach((r) => { if (rnd() < 0.2) R[r.key] = true; });
    const S = { lang: ['both', 'zh', 'en'][Math.floor(rnd() * 3)], birth: iso, btime: rnd() < 0.5 ? '0' + Math.floor(rnd() * 10) + ':30' : '', btz: rnd() < 0.5 ? 'here' : '8', gender: ['f', 'm', ''][Math.floor(rnd() * 3)], R, pair: { name: 'Jay', birth: '1993-02-08' } };
    const co = L.coarse(S, person(y, m, d), NOW, {}), p = L.clean('profile', Object.assign({ how: 'new' }, co), {}), sent = J(PH.body([{ t: T0, n: 'profile', p, v: 1, i: 1, sid: 'sid', u: 'u' }], CFG, CTX).batch[0].properties);
    n++; seen[co.age] = 1; seen[co.sun] = 1; seen[co.dm] = 1;
    if (/\d{3}/.test(J(p)) || sent.indexOf(iso) >= 0 || sent.indexOf(String(y)) >= 0 || sent.indexOf(iso.replace(/-/g, '')) >= 0 || /Jay|:30/.test(sent) || Object.keys(p).length !== 9) bad++;
  }
  ok(bad === 0, 'made coarse: of ' + n + ' made-up people, ' + bad + ' had anything of the birthday, its time or the other person in what is sent');
  ok(Object.keys(seen).length === 7 + 12 + 5, 'made coarse: they covered every age range, sign and element (' + Object.keys(seen).length + ' of 24)'); }

// --- the list itself
{ const names = Object.keys(L.SCHEMA); let fields = 0; names.forEach((n) => { fields += Object.keys(L.SCHEMA[n]).length; });
  ok(names.every((n) => /^[a-z]{2,12}$/.test(n)) && names.length === 13, 'the list: ' + names.length + ' events (' + names.join(', ') + '), ' + fields + ' fields in all');
  ok(names.every((n) => Object.keys(L.SCHEMA[n]).every((f) => /^[a-z]{1,10}$/.test(f))), 'the list: every field has a short plain name'); }

console.log('\n' + passes + ' passed, ' + fails + ' failed');
process.exit(fails ? 1 : 0);
