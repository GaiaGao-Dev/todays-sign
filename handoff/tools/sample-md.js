// Writes the before/after sample as markdown. node sample-md.js <before engine> <after engine> <out.md> <ISO time>...
const B = require(process.argv[2]), A = require(process.argv[3]), out = process.argv[4], times = process.argv.slice(5);
const bd = [1995, 6, 15], L = [];
function run(E, when) { const p = E.person(...bd), nat = E.planets(p.jd), ctx = E.context(new Date(when)); return { p, ctx, bt: E.beadTalk(p, ctx, { natal: nat }) }; }
const TONE = { t: '这一宫今天不顺', g: '这一宫今天顺', m: '这一宫今天平', '': '月亮在这一宫' };
L.push('# 守护者解读：前后对照（样例）', '',
  '虚构生日 1995-06-15，不带出生时间（引擎按出生那天中午算本命盘；页面上填了出生时间时本命月亮会挪一点，个别宫的读法因此不同）。每天按纽约时间中午取盘，就是页面用的那一刻。“前”是现在 demo 里的引擎（gh-pages 626c688），“后”是这次改过的。',
  '每一宫“后”的四行依次是：1 发生了什么，2 对你这一块意味着什么，3 做一件事，4 当班守护者的最后一句。', '');
for (const when of times) {
  const b = run(B, when), a = run(A, when), g = a.bt.guard, gwb = B.guardianWords(b.bt.guard), gwa = A.guardianWords(g);
  const h0 = B.mod(a.ctx.moonSign - a.p.sunSign, 12) + 1;
  L.push('## ' + a.ctx.key + '（当班：' + A.PLANET_ZH[g.who] + ' / ' + A.PLANET_EN[g.who] + '）', '');
  L.push('**打开时“今日行运”下面那行**', '', '- 前：' + B.HOUSES[h0].zh + ' / ' + B.HOUSES[h0].en, '- 后：' + a.bt.today[1], '- after: ' + a.bt.today[0], '');
  const hb = b.bt.guard.hello, same = hb && hb[1] === g.hello[1];
  L.push('**当班守护者**', '', same ? '- 开场白（hello，没改）：' + g.hello[1] + ' / ' + g.hello[0] : '- 开场白 前：' + (hb ? hb[1] : '') + ' ／ 后：' + g.hello[1] + ' / ' + g.hello[0], '- 为什么是它（why）前：' + gwb.why[1] + ' / ' + gwb.why[0], '- 后：' + gwa.why[1], '- after: ' + gwa.why[0], '');
  for (let h = 1; h <= 12; h++) {
    const x = b.bt.list[h], y = a.bt.list[h];
    L.push('### ' + y.zh[0] + '（' + TONE[y.tone] + '）', '');
    L.push('前：' + x.zh.slice(1).join(' ｜ '), '');
    L.push('后：', '', '1. ' + y.zh[1], '2. ' + y.zh[2], '3. ' + y.zh[4], '4. ' + y.zh[3], '');
    L.push('Before: ' + x.en.slice(1).join(' | '), '');
    L.push('After:', '', '1. ' + y.en[1], '2. ' + y.en[2], '3. ' + y.en[4], '4. ' + y.en[3], '');
  }
}
require('fs').writeFileSync(out, L.join('\n'));
