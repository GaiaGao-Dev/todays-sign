// two made-up people, two cities, the real map: which one kind of food suits both best tonight, and the best shop for it in each city
const W = require(process.env.NEAR + '/weights.js'), { T, E, near } = W;
const CITY = { ny: [40.7359, -73.9911], bos: (process.argv[2] || '42.3564,-71.0624').split(',').map(Number) };
const P = [{ n: 'A', y: 1995, m: 6, d: 14, h: 9.5, tz: 8, at: [30.66, 104.06], city: 'ny', mood: 'calm', energy: 0.55 }, { n: 'B', y: 1996, m: 2, d: 15, h: 20.2, tz: -5, at: [40.71, -74.0], city: 'bos', mood: 'tired', energy: 0.55 }];
(async () => {
  const pl = { ny: await near(...CITY.ny), bos: await near(...CITY.bos) }; console.log('places', pl.ny.length, pl.bos.length);
  const at = new Date(2026, 11, 22, 19, 30), R = P.map(p => { const jd = E.jdn(p.y, p.m, p.d) + (p.h - 12 - p.tz) / 24, natal = E.planets(jd), asc = E.ascendant(jd, p.at[0], p.at[1]); const card = E.drawCard({ y: p.y, m: p.m, d: p.d, natal, asc, mood: p.mood, energy: p.energy, system: 'mix', gender: 'f', where: 'anywhere', restrictions: {} }, at);
    const born = T.bornWith(E, card, natal), sky = T.skyNow(E, card, natal), r = T.pick({ card, natal, restrictions: {} }, pl[p.city], { at, engine: E, debug: true }); return { p, card, natal, born, sky, r }; });
  R.forEach(x => console.log(x.p.n, 'signs', JSON.stringify(x.born.sign), 'asc', x.born.asc, 'pick:', ['go', 'eat', 'drink'].map(s => x.r[s] && x.r[s].name + '/' + x.r[s].kind).join(' | ')));
  for (const s of ['eat', 'drink', 'go']) { const best = R.map(x => { const o = {}; x.r.ranked[s].forEach(c => { const v = c.parts.natal + c.parts.today + c.parts.mood; if (!o[c.kind] || c.total > o[c.kind].total) o[c.kind] = { name: c.name, total: c.total, v, dist: Math.round(c.dist), id: c.id }; }); return o; });
    const mean = best.map(o => { const v = Object.values(o).map(x => x.total), m = v.reduce((a, b) => a + b, 0) / v.length; return [m, Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length)]; });
    const both = Object.keys(best[0]).filter(k => best[1][k]).map(k => { const z = best.map((o, i) => (o[k].total - mean[i][0]) / mean[i][1]); return { k, z: Math.min(...z) * 0.6 + (z[0] + z[1]) / 2 * 0.4, zz: z, a: best[0][k], b: best[1][k] }; }).sort((x, y) => y.z - x.z);
    console.log(s); both.slice(0, 7).forEach(x => console.log('  ', x.k.padEnd(12), x.z.toFixed(2), x.zz.map(v => v.toFixed(2)).join('/'), '|', x.a.name, x.a.dist + 'm', '|', x.b.name, x.b.dist + 'm')); }
  for (const k of ['ramen', 'noodles', 'dumplings', 'hotpot']) console.log(k, 'bos:', R[1].r.ranked.eat.filter(c => c.kind === k).slice(0, 4).map(c => c.name + ' ' + Math.round(c.dist)).join(', '), '| ny:', R[0].r.ranked.eat.filter(c => c.kind === k).slice(0, 4).map(c => c.name + ' ' + Math.round(c.dist)).join(', '));
  process.exit(0);
})();
