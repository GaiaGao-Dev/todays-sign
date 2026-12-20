// Prints the twelve readings of a made-up person before and after, for one day. node compare.js <before engine> <after engine> <ISO time> [y-m-d] [lang]
const B = require(process.argv[2]), A = require(process.argv[3]);
const when = new Date(process.argv[4] || '2026-12-20T17:00:00Z'), bd = (process.argv[5] || '1995-06-15').split('-').map(Number), L = process.argv[6] === 'en' ? 'en' : 'zh';
function run(E) { const p = E.person(...bd), nat = E.planets(p.jd), ctx = E.context(when); return E.beadTalk(p, ctx, { natal: nat }); }
const b = run(B), a = run(A), g = a.guard, gw = A.guardianWords(g), gb = B.guardianWords(b.guard);
const i = L === 'en' ? 0 : 1;
console.log(JSON.stringify({ who: g.who, natal: g.natal, angle: g.angle, tone: g.tone, hello: g.hello[i], whyBefore: gb.why[i], whyAfter: gw.why[i], post: gw.post[i], today: a.today && a.today[i] }));
for (let h = 1; h <= 12; h++) { const x = b.list[h], y = a.list[h]; console.log(JSON.stringify({ h, tone: y.tone || '-', who: y.who, before: x[L], after: y[L] })); }
