/* node check_readings.js <engine before> <engine after>   (the first inline script of the page before the change, and of the page after it)
   1. Nobody gave an hour: every reading, card, word, guardian, card for two and table must be what it was. The two new fields of a person
      (ascLon, houseSign) are left out of the comparison, and must say "no rising sign, houses from the Sun".
   2. An hour was given: every rising sign in turn, over the same days: no empty line, no unfilled {place}, no "undefined", both languages, the
      lengths kept; the houses are counted from the rising sign everywhere; the same person and day give the same text twice.
   Made-up birthdays. */
const B = require(process.argv[2]), A = require(process.argv[3]);
const BD = [[1995,6,10],[1995,6,12],[1995,6,14],[1995,6,15],[1995,6,16],[1995,6,18],[1988,2,4],[2001,11,30],[1973,8,23]];
const bare = o => JSON.stringify(o, (k, v) => k === 'ascLon' || k === 'houseSign' ? undefined : v);
const len = s => Array.from(s.replace(/\s+/g, '')).length;
const MOODS = [null, 'great', 'calm', 'tired', 'low', 'restless', 'celebrating'];
let readings = 0, cards = 0, tables = 0, pairs = 0, diff = [], fields = 0;
function same(what, x, y) { if (x !== y && diff.length < 10) diff.push(what); else if (x !== y) diff.push(''); }
for (const b of BD) {
  const pA = A.person(...b), pB = B.person(...b), nA = A.planets(pA.jd), nB = B.planets(pB.jd);
  if (pA.ascLon !== null || pA.houseSign !== pA.sunSign) fields++;
  same('person ' + b, bare(pA), bare(pB));
  for (let d = new Date(2026, 11, 1, 12); d <= new Date(2027, 0, 31, 12); d.setDate(d.getDate() + 1)) for (const hour of [9, 13, 20, 1]) {
    const t = new Date(d.getTime()); t.setHours(hour); if (hour === 1) t.setDate(t.getDate() + 1);
    const cA = A.context(t), cB = B.context(t); same('context', bare(cA), bare(cB));
    for (const mood of MOODS.slice(0, 6).concat([])) { if (mood && mood !== 'low' && mood !== 'great') continue; const x = A.beadTalk(pA, cA, { natal: nA, mood }), y = B.beadTalk(pB, cB, { natal: nB, mood }); readings += 12; same('reading ' + cA.key, bare(x), bare(y)); same('guardian ' + cA.key, bare(A.guardianWords(x.guard)), bare(B.guardianWords(y.guard))); }
    for (const mood of MOODS.slice(1)) for (const system of ['mix', 'west', undefined]) for (const energy of [null, 0.1, 0.4, 0.8]) for (const gender of ['f', '']) {
      const i = { y: b[0], m: b[1], d: b[2], gender, mood, energy, system, where: 'anywhere', restrictions: {} }, x = A.drawCard(Object.assign({ natal: nA }, i, hour === 9 ? { asc: null } : {}), t), y = B.drawCard(Object.assign({ natal: nB }, i), t);
      cards++; same('card ' + cA.key, bare(x), bare(y)); for (const l of ['zh', 'en']) same('words ' + cA.key, bare(A.words(x, l)), bare(B.words(y, l)));
    }
    if (hour === 13) { for (const o of BD) { const x = A.pairOfDay(pA, A.person(...o), cA, nA), y = B.pairOfDay(pB, B.person(...o), cB, nB); pairs++; same('pair', bare(x), bare(y)); same('pair words', bare(A.pairWords(x, 'X')), bare(B.pairWords(y, 'X'))); }
      for (const system of ['west', 'bazi']) { const inp = { system, mood: 'catchup', members: BD.slice(0, 4).map((q, k) => ({ y: q[0], m: q[1], d: q[2], name: 'n' + k })), restrictions: {} }; tables++; same('table', bare(A.drawTable(inp, t)), bare(B.drawTable(inp, t))); } }
  }
}
console.log('no hour: %d readings, %d cards, %d cards for two, %d tables compared; different: %d%s; wrong new fields: %d', readings, cards, pairs, tables, diff.length, diff.length ? ' ' + diff.filter(Boolean).join(', ') : '', fields);

// ---- with an hour ----
let n = 0, bad = [], twice = 0, wrong = 0, one = 0, c2 = 0, home = 0; const st = { zh12: [1e9, 0], zh3: [1e9, 0], zh4: [1e9, 0], en12: [1e9, 0] }, over = { zh12: 0, en12: 0 };
const mm = (k, v) => { st[k][0] = Math.min(st[k][0], v); st[k][1] = Math.max(st[k][1], v); };
const rotten = s => typeof s !== 'string' || !s.trim() || /undefined|\{[A-Za-z0-9]+\}|NaN|null|\[object/.test(s);
for (const b of BD) for (let up = 0; up < 12; up++) {
  const asc = up * 30 + 11.3, nat = A.planets(A.jdn(...b) - 0.5 + (up * 2 + 0.7 - 8) / 24), p = A.person(...b, nat, asc);
  if (p.houseSign !== up || Math.abs(p.ascLon - asc) > 1e-9) wrong++;
  for (let d = new Date(2026, 11, 1, 12); d <= new Date(2027, 0, 31, 12); d.setDate(d.getDate() + (up % 3 + 1))) for (const mood of [null, 'low', 'great']) {
    const t = new Date(d.getTime()); t.setHours(13); const ctx = A.context(t), bt = A.beadTalk(p, ctx, { natal: nat, mood }), b2 = A.beadTalk(A.person(...b, nat, asc), ctx, { natal: nat, mood });
    if (JSON.stringify(bt) !== JSON.stringify(b2)) twice++;
    if (bt.home !== A.mod(ctx.moonSign - up, 12) + 1) home++;
    for (let h = 1; h <= 12; h++) {
      const r = bt.list[h]; n++; if (r.sign !== (up + h - 1) % 12) wrong++;
      for (const L of ['en', 'zh']) { if (r[L].length !== 5) bad.push('shape'); r[L].forEach((s, i) => { if (rotten(s)) bad.push(L + ' ' + ctx.key + ' h' + h + ' [' + i + '] ' + s); }); }
      const z = len(r.zh[1] + r.zh[2]), e = (r.en[1] + r.en[2]).length; mm('zh12', z); mm('zh3', len(r.zh[4])); mm('zh4', len(r.zh[3])); mm('en12', e); if (z > 70) over.zh12++; if (e > 200) over.en12++;
    }
    if (bt.today.some(rotten)) bad.push('today'); const gw = A.guardianWords(bt.guard); if (gw.why.some(rotten)) bad.push('why');
    if (bt.guard.house !== A.mod(bt.guard.sign - up, 12) + 1) wrong++;
    for (const m of ['great', 'calm', 'tired', 'low', 'restless', 'celebrating']) { const card = A.drawCard({ y: b[0], m: b[1], d: b[2], gender: 'f', mood: m, energy: 0.6, natal: nat, asc, system: 'mix', where: 'anywhere', restrictions: {} }, t); c2++;
      if (card.attrs.house !== bt.home || !card.picks.go || !card.picks.eat || !card.picks.drink) wrong++;
      for (const l of ['zh', 'en']) { const w = A.words(card, l); if ([w.identity, w.chapter, w.today, w.because, w.reasons.go, w.reasons.eat, w.reasons.drink].some(rotten)) bad.push('words ' + l); if (card.attrs.house === 1) { one++; if (!(l === 'zh' ? /上升/ : /rising/).test(w.because)) wrong++; } } }
  }
}
console.log('with an hour: %d readings, %d cards over every rising sign; bad lines: %d %j; not the same twice: %d; houses counted wrongly: %d; the line of the first house said %d times', n, c2, bad.length, bad.slice(0, 5), twice, wrong + home, one);
console.log('lengths (characters, least and most) %j; over the limit %j', st, over);
process.exit(diff.length || fields || bad.length || twice || wrong || home ? 1 : 0);
