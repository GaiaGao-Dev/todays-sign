// Checks of the readings over a range of days. node check.js <before engine> <after engine>
const B = require(process.argv[2]), A = require(process.argv[3]);
const BD = [[1995,6,10],[1995,6,12],[1995,6,14],[1995,6,15],[1995,6,16],[1995,6,18]];
const len = s => Array.from(s.replace(/\s+/g, '')).length;
let n = 0, bad = [], stat = { s12: [1e9, 0], s3: [1e9, 0], s4: [1e9, 0], en12: [1e9, 0], en3: [1e9, 0], en4: [1e9, 0] }, cards = 0, cardDiff = 0, det = 0;
function mm(k, v) { stat[k][0] = Math.min(stat[k][0], v); stat[k][1] = Math.max(stat[k][1], v); }
const over = { s12: 0, s3: 0, s4: 0, under: 0 };
for (const b of BD) {
  const pA = A.person(...b), pB = B.person(...b), natA = A.planets(pA.jd), natB = B.planets(pB.jd);
  for (let d = new Date(2026, 11, 1, 12); d <= new Date(2027, 0, 31, 12); d.setDate(d.getDate() + 1)) {
    for (const hour of [9, 13, 20, 1]) {
      const t = new Date(d.getTime()); t.setHours(hour); if (hour === 1) t.setDate(t.getDate() + 1);
      const ctx = A.context(t);
      for (const mood of [null, 'low', 'great']) {
        const bt = A.beadTalk(pA, ctx, { natal: natA, mood }), bt2 = A.beadTalk(pA, A.context(new Date(t.getTime() + 60000)), { natal: natA, mood });
        if (JSON.stringify(bt.list) !== JSON.stringify(bt2.list) && ctx.part === A.context(new Date(t.getTime() + 60000)).part) det++;
        for (let h = 1; h <= 12; h++) {
          const r = bt.list[h]; n++;
          for (const L of ['en', 'zh']) {
            const a = r[L]; if (a.length !== 5) bad.push('shape ' + h);
            a.forEach((s, i) => { if (typeof s !== 'string' || !s.trim() || /undefined|\{[A-Za-z0-9]+\}|NaN|null/.test(s)) bad.push(L + ' ' + ctx.key + ' h' + h + ' [' + i + '] ' + s); });
          }
          const z = r.zh, e = r.en, s12 = len(z[1] + z[2]);
          mm('s12', s12); mm('s3', len(z[4])); mm('s4', len(z[3])); mm('en12', (e[1] + e[2]).length); mm('en3', e[4].length); mm('en4', e[3].length);
          if (s12 > 70) over.s12++; if (s12 < 30) over.under++; if (len(z[4]) > 20) over.s3++; if (len(z[3]) > 26) over.s4++;
        }
        if (bt.today.some(s => !s || /undefined|\{/.test(s))) bad.push('today ' + ctx.key);
        const gw = A.guardianWords(bt.guard); if (gw.why.some(s => !s || /undefined|\{/.test(s))) bad.push('why ' + ctx.key);
      }
      // the picks must not move
      for (const mood of ['great', 'calm', 'tired', 'low', 'restless', 'celebrating']) {
        for (const system of ['mix', 'west', undefined]) for (const energy of [null, 0.1, 0.8]) {
          const inA = { y: b[0], m: b[1], d: b[2], gender: 'f', mood, energy, natal: natA, system, where: 'anywhere', restrictions: {} }, inB = Object.assign({}, inA, { natal: natB });
          const cA = A.drawCard(inA, t), cB = B.drawCard(inB, t); cards++;
          if (JSON.stringify(cA) !== JSON.stringify(cB)) cardDiff++;
          const wA = A.words(cA, 'zh'), wB = B.words(cB, 'zh'); if (JSON.stringify(wA) !== JSON.stringify(wB)) cardDiff++;
        }
      }
    }
  }
}
// repeat: same inputs, same text
const p = A.person(1995, 6, 15), ctx = A.context(new Date(2026, 11, 20, 13)), x1 = A.beadTalk(p, ctx, { natal: A.planets(p.jd) }), x2 = A.beadTalk(p, ctx, { natal: A.planets(p.jd) });
console.log(JSON.stringify({ readings: n, bad: bad.length, badSample: bad.slice(0, 8), stat, over, sameTwice: JSON.stringify(x1) === JSON.stringify(x2), changedWithinHalfDay: det, cards, cardDiff }, null, 1));
