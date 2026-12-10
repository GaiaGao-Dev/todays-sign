import re
R = '/home/claude/todays-sign-work/'
def load(p): return open(R + p, encoding='utf-8').read()
def save(p, s): open(R + p, 'w', encoding='utf-8').write(s)
def sub(s, old, new, cnt=1):
    assert s.count(old) == cnt, (s.count(old), old[:90]); return s.replace(old, new)

# ---------------- engine: how the day stands to you, what the bead makes of your mood, what it says on a picture card ----------------
s = load('src/engine.js')
new = r"""  // How today's day stands to the person's own day. This is what the bead holds a mood up against: a day that helps and a low mood do not match, and it says so.
  var BEAD_DAY = { feed: ['The day feeds you.', '今天这一天是来帮你的。'], same: ['The day is your own kind.', '今天这一天跟你是一路的。'], out: ['The day asks you to give.', '今天这一天要你往外掏力气。'],
    gain: ['The day is yours to take from.', '今天这一天是你拿得住的。'], press: ['The day leans on you.', '今天这一天是压着你的。'], clash: ['The day runs against your own.', '今天这一天跟你对着冲。'], join: ['The day takes your hand.', '今天这一天跟你合得来。'] };
  function dayLuck(p, ctx) {
    var rs = relation(p.dmEl, STEMS[ctx.pillar.stem].el), mine = p.pillars.day.branch, its = ctx.pillar.branch, clash = mod(its - mine, 12) === 6, join = mod(its + mine, 12) === 1; // the six clashes stand opposite; the six harmonies are the pairs that add up to one past the ring
    var score = (rs === 4 || rs === 0 ? 1 : rs === 3 ? -1 : 0) + (join ? 1 : 0) - (clash ? 1 : 0), word = clash ? 'clash' : join ? 'join' : ['same', 'out', 'gain', 'press', 'feed'][rs];
    return { kind: score > 0 ? 'smooth' : score < 0 ? 'rough' : 'plain', word: word, en: BEAD_DAY[word][0], zh: BEAD_DAY[word][1] };
  }
  var BEAD_MOODS = { great: 'up', celebrating: 'up', calm: 'calm', tired: 'tired', low: 'low', restless: 'restless' };
  var BEAD_REACT = {
    smooth: { up: ['Good day, and you know it. Don’t float off.', '今天顺，你也知道。别飘。'], calm: ['Good day and you stay this calm. Nothing to add.', '今天顺，你还这么稳。没什么好说的。'],
      tired: ['The day is on your side and you are tired. Fine. Win lying down.', '今天明明是帮你的，你却累了。行，躺着赢。'], low: ['Wait. No. Today is on your side. Why so down?', '诶？不对啊。今天明明挺顺的，你怎么 emo 了？'],
      restless: ['Today is on your side. What is there to be cross about?', '今天挺顺的，你烦什么？出去走走。'] },
    rough: { up: ['The day is not helping and you are happy anyway. Keep it.', '今天不太帮你，你倒挺高兴。挺好，保持。'], calm: ['A rough day and you hold steady. Respect.', '今天不太顺，你还稳得住。厉害。'],
      tired: ['The day leans on you. Of course you are tired. Stop early.', '今天压着你，累是应该的。早点收工。'], low: ['It is a rough day. Not your fault.', '今天确实不太顺。不怪你。'],
      restless: ['The day runs hot and so do you. Say less.', '今天容易上火，你也确实火大。少说两句。'] },
    plain: { up: ['An ordinary day and you made it a good one. Show-off.', '今天平平，你自己过成了好日子。厉害了。'], calm: ['Ordinary day, steady you. We match.', '今天平平，你也平平。对上了。'],
      tired: ['Nothing is pushing you today and you are tired anyway. Rest.', '今天没什么压你，你还是累了。那就歇。'], low: ['An ordinary day. If you are down, you don’t have to hold up.', '今天平平。你不开心，就不用撑着。'],
      restless: ['Nothing is poking you today. Who was it? Go walk it off.', '今天没什么惹你。谁惹的？出去走走。'] }
  };
  // touched on a picture card, it has a word about the card
  var BEAD_CARD = {
    go: [['Go. Don’t lie down again.', '去吧。别又躺回去。'], ['It is closer than your excuses.', '没你想的那么远，去。'], ['Take someone. Or don’t. Go.', '带个人，或者不带。去。']],
    eat: [['Eat this. The stars said so, don’t ask me.', '吃这个。星星说的，别问我。'], ['Order it before you start comparing.', '先点了再说，别比来比去。'], ['Yes, all of it.', '对，吃完。']],
    drink: [['One is plenty.', '一杯就够。'], ['Sip. It is not a race.', '慢慢喝，没人跟你抢。'], ['Drink it and go home early.', '喝完早点回。']],
    stay: [['Staying in is a plan. I approve.', '不出门也是安排。我批准了。'], ['Phone down. Lie flat properly.', '手机放下，好好躺。']]
  };
  function beadHere(names, retro) {"""
s = sub(s, "  function beadHere(names, retro) {", new)
s = sub(s, "    hello: ['Hold me. Take me round.', '按住我，转一圈。'],", "    hello: ['Hold me. Take me round.', '按住我，转一圈。'],\n    mood: ['Pick one. Don’t lie to me.', '选一个。别骗我。'],")
s = sub(s, "    return { home: mod(ctx.moonSign - p.sunSign, 12) + 1, soft: soft, list: list, say: BEAD_SAY };",
        "    var luck = dayLuck(p, ctx), grp = opts && opts.mood ? BEAD_MOODS[opts.mood] : null;\n    return { home: mod(ctx.moonSign - p.sunSign, 12) + 1, soft: soft, list: list, say: BEAD_SAY, luck: luck, react: grp ? BEAD_REACT[luck.kind][grp] : null, card: BEAD_CARD };")
s = sub(s, "beadTalk: beadTalk, BEAD_HOUSE: BEAD_HOUSE,", "beadTalk: beadTalk, dayLuck: dayLuck, BEAD_REACT: BEAD_REACT, BEAD_CARD: BEAD_CARD, BEAD_DAY: BEAD_DAY, BEAD_HOUSE: BEAD_HOUSE,")
save('src/engine.js', s)

# ---------------- tests ----------------
s = load('test/engine.test.js')
new = r"""  // how the day stands to you, and what the bead makes of the mood you give
  {
    const kinds = {}, words = {}; let clash = null, join = null;
    for (let d = 0; d < 120; d++) { const c = E.context(new Date(2026, 0, 1 + d, 12)), l = E.dayLuck(P1, c); kinds[l.kind] = (kinds[l.kind] || 0) + 1; words[l.word] = 1; if (l.word === 'clash') clash = [c, l]; if (l.word === 'join') join = [c, l]; ok(l.zh && l.en, 'luck: day ' + d + ' is said in both languages'); }
    eq(Object.keys(kinds).sort().join(), 'plain,rough,smooth', 'luck: over four months there are days that help, days that press and plain days');
    ok(clash && E.mod(clash[0].pillar.branch - P1.pillars.day.branch, 12) === 6 && clash[1].kind !== 'smooth', 'luck: a day whose branch stands opposite the person’s own is a clash, and never a smooth day unless the stem makes up for it'.slice(0, 80));
    ok(join && E.mod(join[0].pillar.branch + P1.pillars.day.branch, 12) === 1 && join[1].kind !== 'rough', 'luck: a day whose branch pairs with the person’s own is a joining');
    eq(Object.keys(words).length, 7, 'luck: all seven ways a day can stand to a person turn up');
    ['smooth', 'rough', 'plain'].forEach(function (k) { ['up', 'calm', 'tired', 'low', 'restless'].forEach(function (m) { const l = E.BEAD_REACT[k][m]; ok(l && l.length === 2 && l[0] && l[1] && len(l[1]) <= 24 && l[0].length <= 68, 'react: a ' + k + ' day and a ' + m + ' mood have a line that fits'); }); });
    eq(E.beadTalk(P1, C).react, null, 'react: with no mood given it has nothing to react to');
    ['low', 'tired', 'calm', 'great', 'celebrating', 'restless'].forEach(function (m) { const t = E.beadTalk(P1, C, { mood: m }); ok(t.react && t.react === E.BEAD_REACT[t.luck.kind][{ great: 'up', celebrating: 'up' }[m] || m], 'react: mood ' + m + ' is held against the day'); });
    eq(E.BEAD_REACT.smooth.low[1], '诶？不对啊。今天明明挺顺的，你怎么 emo 了？', 'react: a day that helps and a low mood: it is surprised, as asked');
    ok(Object.keys(E.BEAD_CARD).sort().join() === 'drink,eat,go,stay' && Object.keys(E.BEAD_CARD).every(function (k) { return E.BEAD_CARD[k].every(function (l) { return l.length === 2 && l[0] && l[1] && len(l[1]) <= 24 && l[0].length <= 68; }); }), 'card: it has a word for each kind of picture card');
  }
}

"""
i = s.rindex("}\n\nconsole.log('\\n' + passes + ' passed, ' + fails + ' failed');")
s = s[:i] + new + s[i + 3:]
save('test/engine.test.js', s)
print('engine+tests ok')
