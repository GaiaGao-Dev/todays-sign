// node lab8/nearby/weights.js [spread|shares|both] [old|new] [people]
// What really decides which shop comes up: real map tiles round two public spots (net.py keeps them), made-up births, three days, three hours, three energies, six moods.
//   spread: the standard deviation of each of the four (birth chart, today's sky, mood, energy) among the places on one list: SPREAD in src/nearby.js
//   shares: how much of what sets one shop apart from the next each of them makes up; how often another shop comes up when one is taken out; and how often
//           two people with different charts who give the same answers get the same shop
process.env.TZ = 'America/New_York';
const cp = require('child_process'), path = require('path'), T = require(path.join(__dirname, '../../src/nearby.js')), E = require('./engine-227eadd.js');
const NET = path.join(__dirname); const what = process.argv[2] || 'both', weigh = process.argv[3] || 'new', N = +process.argv[4] || 20;
const f = url => { const o = cp.execFileSync('python3', ['-c', `
import sys; sys.dont_write_bytecode = True; sys.path.insert(0, ${JSON.stringify(NET)}); import net
b, i = net.get(sys.argv[1]); sys.stdout.buffer.write((str(i.get('status') or 0) + '\\n').encode()); sys.stdout.buffer.write(b or b'')`, url], { maxBuffer: 1e9 }); const n = o.indexOf(10), b = o.slice(n + 1), st = +o.slice(0, n); return Promise.resolve({ ok: st === 200, status: st, json: () => Promise.resolve(JSON.parse(b.toString())), arrayBuffer: () => Promise.resolve(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) }); };
const near = (la, lo) => { const S = T.search({ fetch: f, wait: { tile: 60000, list: 60000, hours: 60000, second: 60000, other: 60000 }, ask: (a, cb) => cb(null, { lat: la, lon: lo }) }); return S.start().then(() => S.places()); };
const MOODS = ['great', 'calm', 'tired', 'low', 'restless', 'celebrating'], SL = ['go', 'eat', 'drink'], SPOTS = { union: [40.7359, -73.9911], flushing: [40.7596, -73.83] };
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const people = Array.from({ length: N }, (_, i) => ({ y: 1986 + Math.floor(rnd() * 20), m: 1 + Math.floor(rnd() * 12), d: 1 + Math.floor(rnd() * 28), h: i % 4 === 3 ? null : rnd() * 24 }));
function chart(p) { const jd = E.jdn(p.y, p.m, p.d) + ((p.h === null ? 12 : p.h) - 12 - 8) / 24; return { natal: E.planets(jd), asc: p.h === null ? null : E.ascendant(jd, 31.23, 121.47) }; } // as if born in Shanghai
function deal(p, c, spot, at, mood, energy, more) { const card = E.drawCard({ y: p.y, m: p.m, d: p.d, natal: c.natal, asc: c.asc, mood, energy, system: 'mix', gender: 'f', where: 'anywhere', restrictions: {} }, at); return { card, r: T.pick(Object.assign({ card, natal: c.natal, restrictions: {} }, more && more.input), spot, Object.assign({ at, engine: E, weigh }, more && more.ctx)) }; }
module.exports = { T, E, near, SPOTS, MOODS, SL, people, chart, deal };
if (require.main === module && what === 'base') { // how each kind does over many births and days: BASE in src/nearby.js
  let q = 11; const r2 = () => (q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; for (const k in T.BASE) delete T.BASE[k]; const sum = {}, M = +process.argv[3] || 3000; T.KINDS.forEach(k => sum[k.id] = [[], [], []]);
  for (let i = 0; i < M; i++) {
    const p = { y: 1962 + Math.floor(r2() * 46), m: 1 + Math.floor(r2() * 12), d: 1 + Math.floor(r2() * 28), h: r2() * 24 }, at = new Date(2026, 6, 1 + Math.floor(r2() * 540), 13), lat = -35 + r2() * 90, lon = r2() * 360 - 180;
    const jd = E.jdn(p.y, p.m, p.d) + (p.h - 12) / 24, natal = E.planets(jd), noon = E.planets(E.jdn(p.y, p.m, p.d)), ctx = E.context(at), A = { person: E.person(p.y, p.m, p.d, natal, E.ascendant(jd, lat, lon)), ctx }, B = { person: E.person(p.y, p.m, p.d, noon), ctx };
    const a = T.bornWith(E, A, natal), b = T.bornWith(E, B, noon), s = T.skyNow(E, A, natal); T.KINDS.forEach(k => { const o = sum[k.id]; o[0].push(T.natalSay(k, k.slot, a).plain); o[1].push(T.natalSay(k, k.slot, b).plain); o[2].push(T.skySay(k, s).plain); });
  }
  console.log('  var BASE = { ' + T.KINDS.map(k => k.id + ': [' + sum[k.id].map(v => { const m = v.reduce((a, b) => a + b, 0) / M; return +m.toFixed(3) + ', ' + +Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / M).toFixed(3); }).join(', ') + ']').join(', ') + ' };'); process.exit(0);
}
if (require.main === module) (async () => {
  const spots = {}; for (const k in SPOTS) spots[k] = await near(...SPOTS[k]);
  const pct = x => (x * 100).toFixed(0).padStart(3) + '%', S0 = {}, share = {}, changed = {}, n = {}, picks = {}, kinds = {}; SL.forEach(s => { S0[s] = {}; share[s] = {}; changed[s] = {}; n[s] = 0; kinds[s] = {}; });
  const comp = { birth: x => x.parts.natal, sky: x => x.parts.today !== undefined ? x.parts.today : x.parts.lever + x.parts.dir + x.parts.lean, mood: x => x.parts.mood, energy: (x, full) => x.parts.energy + (full ? x.parts.quality : 0), 'known hours, chains, hour of day': (x, full) => x.score.priors - (full ? 0 : x.parts.quality), fame: (x, full) => full ? 0 : x.parts.quality, dice: x => x.score.tie };
  for (const sp in spots) for (const d of [22, 26, 29]) for (const h of [[12, 30], [15, 0], [19, 0]]) for (const e of [0.35, 0.55, 0.85]) for (const mood of MOODS) people.forEach((p, pi) => {
    const { r } = deal(p, chart(p), spots[sp], new Date(2026, 11, d, h[0], h[1]), mood, e, { ctx: { debug: true } }); if (!r.ranked) return; const full = e > 0.7;
    for (const s of SL) {
      const L = r.ranked[s]; if (L.length < 8) continue; n[s]++; const total = x => x.total !== undefined ? x.score.taste + x.score.priors + x.score.tie : 0, avg = g => L.reduce((a, x) => a + g(x), 0) / L.length;
      if (L[0].raw) for (const k of ['natal', 'today', 'mood', 'energy']) { const key = k === 'energy' && full ? 'full' : k, g = x => x.raw[k], m = avg(g), v = avg(x => (g(x) - m) ** 2); (S0[s][key] = S0[s][key] || []).push(v); }
      const mT = avg(total), vT = avg(x => (total(x) - mT) ** 2), win = g => { let b = L[0], bv = -1e9; for (const x of L) { const v = g(x); if (v > bv) { bv = v; b = x; } } return b; }, w0 = win(total); kinds[s][w0.kind] = (kinds[s][w0.kind] || 0) + 1;
      for (const k in comp) { const g = x => comp[k](x, full), m = avg(g); share[s][k] = (share[s][k] || 0) + (vT ? avg(x => (g(x) - m) * (total(x) - mT)) / vT : 0); if (win(x => total(x) - g(x)).id !== w0.id) changed[s][k] = (changed[s][k] || 0) + 1; }
      if (win(x => total(x) - comp.birth(x) - comp.sky(x)).id !== w0.id) changed[s].chart = (changed[s].chart || 0) + 1;
      const key = [sp, d, h[0], e, mood, s].join('|'); (picks[key] = picks[key] || []).push(w0.id);
    }
  });
  if (what !== 'shares' && weigh !== 'old') { console.log('SPREAD: ' + JSON.stringify(Object.fromEntries(SL.map(s => [s, Object.fromEntries(['natal', 'today', 'mood', 'energy', 'full'].map(k => [k, S0[s][k] ? +Math.sqrt(S0[s][k].reduce((a, b) => a + b, 0) / S0[s][k].length).toFixed(4) : null]))])))); }
  if (what !== 'spread') {
    console.log(weigh + ' weights, ' + n.eat + ' cards of each sort'); console.log('share of what sets one shop apart from the next'); for (const s of SL) { const v = share[s], t = v.birth + v.sky + v.mood + v.energy; console.log(' ' + s.padEnd(6), Object.keys(v).map(k => k + pct(v[k] / n[s])).join(' | '), ' => of the four: chart' + pct((v.birth + v.sky) / t) + ' (birth' + pct(v.birth / t) + ', sky' + pct(v.sky / t) + '), mood' + pct(v.mood / t) + ', energy' + pct(v.energy / t)); }
    console.log('another shop comes up when it is taken out'); for (const s of SL) console.log(' ' + s.padEnd(6), Object.keys(changed[s]).map(k => k + pct(changed[s][k] / n[s])).join(' | '));
    const same = {}; for (const k in picks) { const s = k.split('|')[5], v = picks[k]; same[s] = same[s] || [0, 0]; for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) { same[s][1]++; if (v[i] === v[j]) same[s][0]++; } } console.log('two people, different charts, same answers: the same shop', SL.map(s => s + pct(same[s][0] / same[s][1])).join(' | '));
    console.log('what kinds win'); for (const s of SL) console.log(' ' + s.padEnd(6), Object.entries(kinds[s]).sort((a, b) => b[1] - a[1]).slice(0, 16).map(x => x[0] + pct(x[1] / n[s])).join(' '));
  }
})();
