/* Today's Sign — deterministic card engine.
 * No randomness, no network. Same person + same day + same inputs = same card.
 * Rules pick the attributes; text is assembled from fixed phrases.
 *
 * Three levers, three picks:
 *   lucky element / colour (day master vs today's stem)  -> what to DO, and the colour of the DRINK
 *   today's branch vs the day master                      -> the flavour to EAT
 *   ten god of the day + the current decade + mood        -> the style of all three
 */
(function (root) {
  'use strict';

  /* ---------- tables ---------- */
  var ELS = ['wood', 'fire', 'earth', 'metal', 'water']; // generating order
  var EL_ZH = { wood: '木', fire: '火', earth: '土', metal: '金', water: '水', air: '风' };
  var EL_EN = { wood: 'Wood', fire: 'Fire', earth: 'Earth', metal: 'Metal', water: 'Water', air: 'Air' };
  var STEMS = [
    { zh: '甲', el: 'wood', yang: true }, { zh: '乙', el: 'wood', yang: false },
    { zh: '丙', el: 'fire', yang: true }, { zh: '丁', el: 'fire', yang: false },
    { zh: '戊', el: 'earth', yang: true }, { zh: '己', el: 'earth', yang: false },
    { zh: '庚', el: 'metal', yang: true }, { zh: '辛', el: 'metal', yang: false },
    { zh: '壬', el: 'water', yang: true }, { zh: '癸', el: 'water', yang: false }
  ];
  var BRANCHES = [
    { zh: '子', el: 'water', en: 'Rat' }, { zh: '丑', el: 'earth', en: 'Ox' },
    { zh: '寅', el: 'wood', en: 'Tiger' }, { zh: '卯', el: 'wood', en: 'Rabbit' },
    { zh: '辰', el: 'earth', en: 'Dragon' }, { zh: '巳', el: 'fire', en: 'Snake' },
    { zh: '午', el: 'fire', en: 'Horse' }, { zh: '未', el: 'earth', en: 'Goat' },
    { zh: '申', el: 'metal', en: 'Monkey' }, { zh: '酉', el: 'metal', en: 'Rooster' },
    { zh: '戌', el: 'earth', en: 'Dog' }, { zh: '亥', el: 'water', en: 'Pig' }
  ];
  // Five-element correspondences (traditional): taste, colour, serving temperature.
  var BAZI_ATTR = {
    wood: { flavor: 'sour', color: 'green', temp: 'cool' },
    fire: { flavor: 'bitter', color: 'red', temp: 'hot' },
    earth: { flavor: 'sweet', color: 'yellow', temp: 'warm' },
    metal: { flavor: 'spicy', color: 'white', temp: 'cool' },
    water: { flavor: 'salty', color: 'dark', temp: 'cold' }
  };
  var BAZI_LUCKY = {
    wood: { en: 'Jade green', zh: '青绿' }, fire: { en: 'Vermilion', zh: '朱红' }, earth: { en: 'Ochre', zh: '赭黄' },
    metal: { en: 'Moon white', zh: '月白' }, water: { en: 'Ink blue', zh: '墨蓝' }
  };
  // Western four elements, as used here.
  var WEST_ATTR = {
    fire: { flavor: 'spicy', color: 'red', temp: 'hot' },
    earth: { flavor: 'sweet', color: 'yellow', temp: 'warm' },
    air: { flavor: 'sour', color: 'white', temp: 'cool' },
    water: { flavor: 'salty', color: 'dark', temp: 'cold' }
  };
  var WEST_ELS = ['fire', 'earth', 'air', 'water'];
  var SIGNS = [
    { en: 'Aries', zh: '白羊', el: 'fire', ruler: 'Mars', rulerZh: '火星', color: { en: 'Signal red', zh: '正红', tag: 'red' } },
    { en: 'Taurus', zh: '金牛', el: 'earth', ruler: 'Venus', rulerZh: '金星', color: { en: 'Moss green', zh: '苔绿', tag: 'green' } },
    { en: 'Gemini', zh: '双子', el: 'air', ruler: 'Mercury', rulerZh: '水星', color: { en: 'Lemon yellow', zh: '柠黄', tag: 'yellow' } },
    { en: 'Cancer', zh: '巨蟹', el: 'water', ruler: 'the Moon', rulerZh: '月亮', color: { en: 'Pearl white', zh: '珍珠白', tag: 'white' } },
    { en: 'Leo', zh: '狮子', el: 'fire', ruler: 'the Sun', rulerZh: '太阳', color: { en: 'Sun gold', zh: '日金', tag: 'yellow' } },
    { en: 'Virgo', zh: '处女', el: 'earth', ruler: 'Mercury', rulerZh: '水星', color: { en: 'Olive', zh: '橄榄绿', tag: 'green' } },
    { en: 'Libra', zh: '天秤', el: 'air', ruler: 'Venus', rulerZh: '金星', color: { en: 'Rose', zh: '玫瑰粉', tag: 'red' } },
    { en: 'Scorpio', zh: '天蝎', el: 'water', ruler: 'Mars', rulerZh: '火星', color: { en: 'Oxblood', zh: '牛血红', tag: 'dark' } },
    { en: 'Sagittarius', zh: '射手', el: 'fire', ruler: 'Jupiter', rulerZh: '木星', color: { en: 'Violet', zh: '堇紫', tag: 'dark' } },
    { en: 'Capricorn', zh: '摩羯', el: 'earth', ruler: 'Saturn', rulerZh: '土星', color: { en: 'Charcoal', zh: '炭灰', tag: 'dark' } },
    { en: 'Aquarius', zh: '水瓶', el: 'air', ruler: 'Saturn', rulerZh: '土星', color: { en: 'Electric blue', zh: '电光蓝', tag: 'white' } },
    { en: 'Pisces', zh: '双鱼', el: 'water', ruler: 'Jupiter', rulerZh: '木星', color: { en: 'Seafoam', zh: '海沫绿', tag: 'green' } }
  ];
  var PHASES = [
    { en: 'new Moon', zh: '新月' }, { en: 'waxing crescent', zh: '蛾眉月' },
    { en: 'first quarter', zh: '上弦月' }, { en: 'waxing gibbous', zh: '盈凸月' },
    { en: 'full Moon', zh: '满月' }, { en: 'waning gibbous', zh: '亏凸月' },
    { en: 'last quarter', zh: '下弦月' }, { en: 'waning crescent', zh: '残月' }
  ];
  var FLAVOR = {
    sour: { en: 'sour and bright', zh: '酸' }, bitter: { en: 'bitter and roasted', zh: '苦' },
    sweet: { en: 'sweet and round', zh: '甘' }, spicy: { en: 'sharp and spicy', zh: '辛' },
    salty: { en: 'salty and briny', zh: '咸' }
  };
  var TEMP = {
    hot: { en: 'hot', zh: '热' }, warm: { en: 'warm', zh: '温' },
    cool: { en: 'cool', zh: '凉' }, cold: { en: 'ice cold', zh: '冰' }
  };
  // Ten gods: a heavenly stem seen from the day master. s = today's advice, d = what a decade of it means.
  var TEN = {
    bijian: { zh: '比肩', en: 'Friend', styles: ['signature', 'classic'],
      sEn: 'Your own element doubles today, the Friend star: do it your way and order your usual.', sZh: '比肩帮身，今天按自己的来，点你一贯点的。',
      dEn: 'a decade of doing it your way', dZh: '这十年靠自己' },
    jiecai: { zh: '劫财', en: 'Rob Wealth', styles: ['share', 'bold'],
      sEn: 'The Rob Wealth star sits beside you today: bring someone and split everything.', sZh: '劫财并肩，今天拉上人，什么都分着来。',
      dEn: 'a decade of sharing the table', dZh: '这十年和人分着来' },
    shishen: { zh: '食神', en: 'Eating God', styles: ['indulgent', 'comforting'],
      sEn: 'The Eating God is out today: eat well, eat slowly, enjoy it.', sZh: '食神当值，今天吃好一点、慢一点，只管享受。',
      dEn: 'a decade of good appetite', dZh: '这十年有口福' },
    shangguan: { zh: '伤官', en: 'Hurting Officer', styles: ['adventurous', 'playful'],
      sEn: 'The Hurting Officer is loud today: do the thing you would never do.', sZh: '伤官透出，今天做一件最不像你会做的事。',
      dEn: 'a decade of breaking your own rules', dZh: '这十年不按常理出牌' },
    zhengcai: { zh: '正财', en: 'Direct Wealth', styles: ['classic', 'clean'],
      sEn: 'A Direct Wealth day: choose what is always worth it.', sZh: '正财日，选那个永远不会错的。',
      dEn: 'a decade of steady gains', dZh: '这十年稳扎稳打' },
    piancai: { zh: '偏财', en: 'Indirect Wealth', styles: ['indulgent', 'playful', 'share'],
      sEn: 'An Indirect Wealth day, the windfall star: say yes to the special.', sZh: '偏财日，今天的特别款都可以点头。',
      dEn: 'a decade of windfalls', dZh: '这十年有偏财' },
    zhengguan: { zh: '正官', en: 'Direct Officer', styles: ['classic', 'clean'],
      sEn: 'The Direct Officer stands over you today: go classic, skip the experiment.', sZh: '正官当头，今天走经典路线，不做实验。',
      dEn: 'a decade of order', dZh: '这十年守规矩' },
    qisha: { zh: '七杀', en: 'Seven Killings', styles: ['bold', 'adventurous'],
      sEn: 'Seven Killings presses on you today: answer with something that bites back.', sZh: '七杀攻身，今天来点有劲的顶回去。',
      dEn: 'a decade under pressure', dZh: '这十年顶着压力上' },
    zhengyin: { zh: '正印', en: 'Direct Resource', styles: ['comforting', 'quiet'],
      sEn: 'The Direct Resource star feeds you today: choose what takes care of you.', sZh: '正印生身，今天选能照顾你的。',
      dEn: 'a decade of being looked after', dZh: '这十年有人照顾' },
    pianyin: { zh: '偏印', en: 'Indirect Resource', styles: ['quiet', 'adventurous'],
      sEn: 'The Indirect Resource star wants a corner seat and something unusual.', sZh: '偏印主静，今天找个角落，挑个少见的。',
      dEn: 'a decade of going inward', dZh: '这十年往里走' }
  };
  // Solar houses: counted from the natal Sun sign. Used for today's Moon and for the profection year.
  var HOUSES = [null,
    { styles: ['signature', 'bold'], en: 'The Moon is back in your own sign: do the thing that is most you.', zh: '月亮回到你的本位，做最像你的那件事。', yEn: 'a year about you', yZh: '这一年看自己' },
    { styles: ['indulgent', 'classic'], en: 'The Moon is in your house of taste and worth: spend on quality, not quantity.', zh: '月亮落在你的财帛宫，要好的，不要多的。', yEn: 'a year about what you value', yZh: '这一年看钱和口味' },
    { styles: ['playful', 'share'], en: 'The Moon is in your house of talk: keep it small, quick and shared.', zh: '月亮落在你的交流宫，小份的、快的、分着来。', yEn: 'a year of short trips and talk', yZh: '这一年多走动多说话' },
    { styles: ['comforting', 'quiet'], en: 'The Moon is in your house of home: choose what feels like someone made it for you.', zh: '月亮落在你的家宫，选像有人为你准备的。', yEn: 'a year about home', yZh: '这一年看家' },
    { styles: ['playful', 'indulgent'], en: 'The Moon is in your house of play: choose for fun, not for sense.', zh: '月亮落在你的玩乐宫，今天只图开心。', yEn: 'a year of play', yZh: '这一年图开心' },
    { styles: ['clean', 'classic'], en: 'The Moon is in your house of routine: keep it clean and simple.', zh: '月亮落在你的日常宫，干净简单就好。', yEn: 'a year of habits', yZh: '这一年养习惯' },
    { styles: ['share', 'classic'], en: 'The Moon is in your house of partners: pick something made for two.', zh: '月亮落在你的伴侣宫，选两个人的。', yEn: 'a year about partners', yZh: '这一年看伴侣' },
    { styles: ['bold', 'adventurous'], en: 'The Moon is in your house of depth: go strong and a little dangerous.', zh: '月亮落在你的深水宫，要浓的、烈的。', yEn: 'a year of depth', yZh: '这一年往深处去' },
    { styles: ['adventurous'], en: 'The Moon is in your house of far places: pick what you cannot pronounce.', zh: '月亮落在你的远行宫，选你念不出名字的。', yEn: 'a year of far places', yZh: '这一年往远处走' },
    { styles: ['classic', 'signature'], en: 'The Moon is in your house of reputation: go for the signature.', zh: '月亮落在你的事业宫，选招牌。', yEn: 'a year about your name', yZh: '这一年看名声' },
    { styles: ['share', 'playful'], en: 'The Moon is in your house of friends: pick what a whole group can join.', zh: '月亮落在你的朋友宫，选一群人都能加入的。', yEn: 'a year of friends', yZh: '这一年看朋友' },
    { styles: ['quiet', 'comforting'], en: 'The Moon is in your house of retreat: something soft, then an early night.', zh: '月亮落在你的隐退宫，温和一点，早点回家。', yEn: 'a year of rest', yZh: '这一年宜休整' }
  ];
  var MOODS = {
    great: { en: 'Great', zh: '很好', styles: ['signature', 'playful'] },
    calm: { en: 'Calm', zh: '平静', styles: ['quiet', 'clean'] },
    tired: { en: 'Tired', zh: '累', styles: ['comforting', 'quiet'] },
    low: { en: 'Low', zh: '低落', styles: ['comforting'] },
    restless: { en: 'Restless', zh: '躁', styles: ['bold', 'adventurous'] },
    celebrating: { en: 'Celebrating', zh: '想庆祝', styles: ['playful', 'share', 'indulgent'] }
  };
  var TABLE_MOODS = {
    celebrating: { en: 'Celebrating', zh: '庆祝', styles: ['playful', 'indulgent'] },
    catchup: { en: 'Catching up', zh: '叙旧', styles: ['quiet', 'comforting'] },
    wiped: { en: 'Wiped out', zh: '都累了', styles: ['comforting'] },
    anything: { en: 'Up for anything', zh: '随便造', styles: ['adventurous', 'bold'] }
  };
  var RESTRICTIONS = [
    { key: 'pork', en: 'No pork', zh: '不吃猪肉' }, { key: 'beef', en: 'No beef', zh: '不吃牛肉' },
    { key: 'vegetarian', en: 'Vegetarian', zh: '素食' }, { key: 'vegan', en: 'Vegan', zh: '纯素' },
    { key: 'seafood', en: 'No seafood', zh: '不吃海鲜' }, { key: 'nuts', en: 'No nuts or sesame', zh: '不吃坚果芝麻' },
    { key: 'gluten', en: 'No gluten', zh: '无麸质' }, { key: 'dairy', en: 'No dairy', zh: '不吃奶制品' },
    { key: 'spicy', en: 'No spicy', zh: '不吃辣' }, { key: 'alcohol', en: 'No alcohol', zh: '不喝酒' }
  ];
  var DAYPARTS = {
    morning: { en: 'Morning', zh: '早上' }, lunch: { en: 'Midday', zh: '中午' },
    afternoon: { en: 'Afternoon', zh: '下午' }, dinner: { en: 'Evening', zh: '晚上' }, late: { en: 'Late night', zh: '深夜' }
  };
  var DRINK_CATS = { coffee: 1, tea: 1, cocktail: 1, mocktail: 1 };
  var EAT_BY_PART = { morning: { breakfast: 1 }, lunch: { lunch: 1 }, afternoon: { snack: 1, dessert: 0.6 }, dinner: { dinner: 1 }, late: { latebite: 1, dessert: 0.9, snack: 0.6 } };
  var DRINK_BY_PART = {
    morning: { coffee: 1, tea: 0.8 }, lunch: { mocktail: 1, tea: 0.8, coffee: 0.6 }, afternoon: { coffee: 1, tea: 1, mocktail: 0.9 },
    dinner: { cocktail: 3, mocktail: 0.8, tea: 0.5 }, late: { cocktail: 3, mocktail: 0.8, tea: 0.7 }
  };

  /* ---------- catalogs ---------- */
  var M = 'morning', L = 'lunch', A = 'afternoon', D = 'dinner', N = 'late';
  function I(id, cat, en, zh, flavor, color, temp, styles, parts, has, extra) {
    var o = {
      id: id, cat: cat, kind: cat === 'do' ? 'do' : cat === 'stay' ? 'stay' : DRINK_CATS[cat] ? 'drink' : 'eat',
      en: en instanceof Array ? en[0] : en, nEn: en instanceof Array ? en[1] : '', zh: zh instanceof Array ? zh[0] : zh, nZh: zh instanceof Array ? zh[1] : '',
      flavor: flavor, color: color, temp: temp, styles: styles, parts: parts, has: has || []
    };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  var VENUE = { en: 'Paper Comet', zh: 'Paper Comet', noteEn: 'demo venue', noteZh: '示例店' };
  // Fictional venue menu (shown when the card is opened from a table code).
  var MENU = [
    I('hojicha-latte', 'coffee', 'Hojicha latte', '焙茶拿铁', ['bitter', 'sweet'], ['yellow'], 'hot', ['comforting', 'quiet', 'classic'], [M, L, A], ['dairy'], { glyph: 'cup' }),
    I('yuzu-tonic', 'coffee', 'Yuzu espresso tonic', '柚子浓缩汤力', ['sour', 'bitter'], ['yellow', 'green'], 'cold', ['adventurous', 'playful'], [M, L, A], [], { glyph: 'highball' }),
    I('ginger-jujube', 'tea', 'Ginger and jujube tea', '姜枣茶', ['sweet', 'spicy'], ['red'], 'hot', ['comforting', 'classic'], [M, L, A, D, N], [], { glyph: 'cup' }),
    I('sea-salt-cold-brew', 'coffee', 'Sea-salt cold brew', '海盐冷萃', ['salty', 'bitter'], ['dark'], 'cold', ['signature', 'clean'], [M, L, A], ['dairy'], { glyph: 'highball' }),
    I('pepper-chai', 'tea', 'White pepper chai', '白胡椒香料奶茶', ['spicy', 'sweet'], ['white'], 'hot', ['bold', 'comforting'], [M, L, A], ['dairy'], { glyph: 'cup' }),
    I('osmanthus-oolong', 'tea', 'Pot of osmanthus oolong', '桂花乌龙一壶', ['sweet', 'bitter'], ['yellow'], 'hot', ['quiet', 'classic', 'share'], [M, L, A, D, N], [], { glyph: 'teapot', share: true }),
    I('jianbing', 'breakfast', 'Scallion and egg jianbing', '葱香鸡蛋煎饼', ['salty'], ['yellow'], 'warm', ['classic', 'comforting'], [M], ['egg', 'gluten'], { glyph: 'plate' }),
    I('congee', 'breakfast', 'Century egg and pork congee', '皮蛋瘦肉粥', ['salty'], ['white'], 'hot', ['comforting', 'quiet'], [M], ['pork', 'egg'], { glyph: 'bowl' }),
    I('matcha-chia', 'breakfast', 'Matcha coconut chia bowl', '抹茶椰奶奇亚籽碗', ['bitter', 'sweet'], ['green'], 'cool', ['clean', 'quiet'], [M], [], { glyph: 'bowl' }),
    I('soy-cruller', 'breakfast', 'Warm soy milk and cruller', '热豆浆配油条', ['sweet'], ['white'], 'warm', ['classic', 'comforting'], [M], ['gluten', 'soy'], { glyph: 'cup' }),
    I('pickle-toast', 'breakfast', 'Pickled greens and tofu toast', '酸菜豆腐吐司', ['sour', 'salty'], ['green'], 'cool', ['adventurous', 'clean'], [M], ['gluten', 'soy'], { glyph: 'plate' }),
    I('chili-egg-rice', 'breakfast', 'Chili-crisp egg rice', '油泼辣子煎蛋饭', ['spicy', 'salty'], ['red'], 'hot', ['bold', 'indulgent'], [M], ['egg', 'spicy'], { glyph: 'bowl' }),
    I('egg-tarts', 'breakfast', 'Egg tart box', '蛋挞一盒', ['sweet'], ['yellow'], 'warm', ['classic', 'comforting', 'share'], [M], ['egg', 'dairy', 'gluten'], { glyph: 'tart', share: true }),
    I('chili-wontons', 'lunch', 'Chili-oil wontons', '红油抄手', ['spicy'], ['red'], 'hot', ['bold', 'indulgent', 'signature'], [L], ['pork', 'gluten', 'spicy'], { glyph: 'bowl' }),
    I('sesame-noodles', 'lunch', 'Cold sesame noodles', '麻酱凉面', ['sweet', 'salty'], ['yellow'], 'cool', ['classic', 'comforting'], [L], ['gluten', 'sesame', 'soy'], { glyph: 'noodles' }),
    I('tofu-rice', 'lunch', 'Salt and pepper tofu rice bowl', '椒盐豆腐饭', ['salty', 'spicy'], ['white'], 'warm', ['clean', 'classic'], [L], ['soy'], { glyph: 'bowl' }),
    I('chicken-sando', 'lunch', 'Sichuan fried chicken sandwich', '川味炸鸡三明治', ['spicy'], ['red'], 'hot', ['bold', 'indulgent', 'playful'], [L], ['chicken', 'gluten', 'spicy'], { glyph: 'plate' }),
    I('tomato-egg-noodles', 'lunch', 'Tomato and egg noodle soup', '番茄鸡蛋面', ['sour', 'sweet'], ['red'], 'hot', ['comforting', 'classic'], [L], ['egg', 'gluten'], { glyph: 'noodles' }),
    I('bitter-greens-bowl', 'lunch', 'Charred bitter greens grain bowl', '炙烤苦菜谷物碗', ['bitter'], ['green'], 'warm', ['clean', 'adventurous'], [L], [], { glyph: 'bowl' }),
    I('vinegar-noodles', 'lunch', 'Hot and sour glass noodles', '酸辣粉', ['sour', 'spicy'], ['red'], 'hot', ['bold', 'adventurous'], [L], ['spicy', 'nuts'], { glyph: 'noodles' }),
    I('cucumber-noodles', 'lunch', 'Smashed cucumber cold noodles', '拍黄瓜凉面', ['sour'], ['green'], 'cold', ['clean', 'classic'], [L], ['gluten'], { glyph: 'noodles' }),
    I('dumpling-flight', 'lunch', 'Dumpling flight, three fillings', '三味饺子拼盘', ['salty'], ['white'], 'hot', ['classic', 'playful', 'share'], [L, D], ['pork', 'shellfish', 'gluten'], { glyph: 'plate', share: true }),
    I('scallion-oil-noodles', 'lunch', 'Scallion-oil noodles for the table', '葱油拌面大份', ['salty', 'sweet'], ['yellow'], 'warm', ['comforting', 'classic', 'share'], [L, D], ['gluten', 'soy'], { glyph: 'noodles', share: true }),
    I('sesame-softserve', 'snack', 'Black sesame soft serve', '黑芝麻软冰淇淋', ['sweet'], ['dark'], 'cold', ['playful', 'indulgent'], [A, N], ['dairy', 'sesame'], { glyph: 'cone' }),
    I('egg-tarts-pm', 'snack', 'Egg tart box', '蛋挞一盒', ['sweet'], ['yellow'], 'warm', ['classic', 'comforting', 'share'], [A], ['egg', 'dairy', 'gluten'], { glyph: 'tart', share: true }),
    I('scallion-pancake', 'snack', 'Scallion pancake', '葱油饼', ['salty'], ['yellow'], 'hot', ['comforting', 'classic', 'share'], [A, N], ['gluten'], { glyph: 'plate', share: true }),
    I('plum-ice', 'snack', 'Sour plum shaved ice', '酸梅刨冰', ['sour', 'salty'], ['dark'], 'cold', ['adventurous', 'playful'], [A], [], { glyph: 'cone' }),
    I('chili-mango', 'snack', 'Chili-salt green mango', '辣椒盐青芒', ['spicy', 'sour'], ['green'], 'cold', ['bold', 'adventurous', 'share'], [A], ['spicy'], { glyph: 'plate', share: true }),
    I('bitter-choc-mochi', 'snack', 'Bitter chocolate mochi', '苦巧克力麻薯', ['bitter', 'sweet'], ['dark'], 'cool', ['indulgent', 'quiet'], [A, N], ['dairy'], { glyph: 'tart' }),
    I('radish-cake', 'snack', 'Pan-fried white radish cake', '煎萝卜糕', ['spicy', 'salty'], ['white'], 'hot', ['classic', 'comforting'], [A, N], [], { glyph: 'plate' }),
    I('sea-bass', 'dinner', 'Steamed sea bass, ginger and scallion', '姜葱蒸鲈鱼', ['salty'], ['white'], 'hot', ['classic', 'clean', 'share'], [D], ['fish', 'soy'], { glyph: 'fish', share: true }),
    I('dry-pot', 'dinner', 'Dry-pot cauliflower and chilies', '干锅花菜', ['spicy'], ['red'], 'hot', ['bold', 'share'], [D], ['spicy', 'soy'], { glyph: 'pot', share: true }),
    I('pork-belly', 'dinner', 'Red-braised pork belly', '红烧肉', ['sweet'], ['red'], 'hot', ['indulgent', 'comforting', 'classic', 'share'], [D], ['pork', 'soy'], { glyph: 'pot', share: true }),
    I('bitter-melon-beef', 'dinner', 'Bitter melon and black bean beef', '豉汁苦瓜牛肉', ['bitter'], ['green'], 'hot', ['adventurous', 'bold', 'share'], [D], ['beef', 'soy'], { glyph: 'plate', share: true }),
    I('oysters', 'dinner', 'Half-dozen oysters, yuzu mignonette', '生蚝半打配柚子汁', ['salty'], ['white'], 'cold', ['classic', 'indulgent'], [D], ['shellfish'], { glyph: 'oyster' }),
    I('claypot-rice', 'dinner', 'Mushroom clay-pot rice', '菌菇煲仔饭', ['sweet', 'salty'], ['yellow'], 'hot', ['comforting', 'quiet'], [D], ['soy'], { glyph: 'pot' }),
    I('sour-fish', 'dinner', 'Pickled-mustard fish stew', '酸菜鱼', ['sour', 'spicy'], ['yellow'], 'hot', ['bold', 'share', 'signature'], [D], ['fish', 'spicy'], { glyph: 'pot', share: true }),
    I('mapo-tofu', 'dinner', 'Mushroom mapo tofu', '菌菇麻婆豆腐', ['spicy'], ['red'], 'hot', ['bold', 'classic'], [D], ['soy', 'spicy'], { glyph: 'bowl' }),
    I('vinegar-ribs', 'dinner', 'Black vinegar ribs', '糖醋小排', ['sour', 'sweet'], ['dark'], 'hot', ['indulgent', 'classic', 'share'], [D], ['pork'], { glyph: 'plate', share: true }),
    I('pepper-chicken', 'dinner', 'White pepper roast chicken', '白胡椒烤鸡', ['spicy'], ['white'], 'hot', ['classic', 'comforting', 'share'], [D], ['chicken'], { glyph: 'plate', share: true }),
    I('charred-cabbage', 'dinner', 'Charred cabbage, burnt scallion', '炭烤卷心菜', ['bitter', 'sweet'], ['green'], 'warm', ['clean', 'adventurous'], [D], [], { glyph: 'plate' }),
    I('seaweed-tofu-soup', 'dinner', 'Seaweed and silken tofu soup', '紫菜豆腐汤', ['salty'], ['dark'], 'hot', ['quiet', 'clean', 'comforting'], [D], ['soy'], { glyph: 'bowl' }),
    I('cucumber', 'dinner', 'Smashed cucumber and wood-ear plate', '拍黄瓜木耳拼盘', ['sour'], ['green'], 'cold', ['clean', 'classic'], [D], [], { glyph: 'plate' }),
    I('dirty-martini', 'cocktail', 'Classic dirty martini', '经典 dirty martini', ['salty'], ['dark', 'white'], 'cold', ['classic', 'signature'], [D, N], ['alcohol'], { glyph: 'martini' }),
    I('baijiu-negroni', 'cocktail', 'Baijiu negroni', '白酒尼格罗尼', ['bitter'], ['red'], 'cold', ['adventurous', 'bold'], [D, N], ['alcohol'], { glyph: 'rocks' }),
    I('lychee-highball', 'cocktail', 'Lychee highball', '荔枝嗨棒', ['sweet'], ['white'], 'cold', ['playful', 'clean'], [D, N], ['alcohol'], { glyph: 'highball', partner: true }),
    I('pepper-margarita', 'cocktail', 'Sichuan-pepper margarita', '花椒玛格丽特', ['spicy', 'sour'], ['green'], 'cold', ['adventurous', 'bold'], [D, N], ['alcohol', 'spicy'], { glyph: 'coupe' }),
    I('plum-spritz', 'cocktail', 'Plum wine spritz, by the pitcher', '梅酒气泡一扎', ['sour', 'sweet'], ['red'], 'cold', ['playful', 'share'], [D, N], ['alcohol'], { glyph: 'carafe', share: true }),
    I('oolong-old-fashioned', 'cocktail', 'Smoked oolong old fashioned', '烟熏乌龙 old fashioned', ['bitter', 'sweet'], ['yellow'], 'cool', ['classic', 'quiet'], [D, N], ['alcohol'], { glyph: 'rocks' }),
    I('warm-sake', 'cocktail', 'Warm sake carafe', '温清酒一壶', ['sweet'], ['white'], 'warm', ['comforting', 'share', 'classic'], [D, N], ['alcohol'], { glyph: 'carafe', share: true }),
    I('ginger-mule', 'cocktail', 'Ginger and white pepper mule', '白胡椒姜汁骡子', ['spicy'], ['white'], 'cold', ['bold', 'classic'], [D, N], ['alcohol'], { glyph: 'highball' }),
    I('sesame-espresso-martini', 'cocktail', 'Black sesame espresso martini', '黑芝麻浓缩马天尼', ['bitter', 'sweet'], ['dark'], 'cold', ['indulgent', 'playful'], [D, N], ['alcohol', 'sesame'], { glyph: 'martini' }),
    I('celery-gimlet', 'cocktail', 'Celery gimlet', '芹菜 gimlet', ['sour'], ['green'], 'cold', ['clean', 'classic'], [D, N], ['alcohol'], { glyph: 'coupe' }),
    I('hot-toddy', 'cocktail', 'Aged tangerine hot toddy', '陈皮热托蒂', ['bitter', 'sweet'], ['red', 'yellow'], 'hot', ['comforting', 'quiet'], [D, N], ['alcohol'], { glyph: 'cup' }),
    I('salted-plum-soda', 'mocktail', 'Salted plum soda', '咸话梅苏打', ['salty', 'sour'], ['dark'], 'cold', ['quiet', 'adventurous'], [L, A, D, N], [], { glyph: 'highball' }),
    I('ginger-pear', 'mocktail', 'Ginger and pear tonic', '姜汁雪梨汤力', ['spicy'], ['white'], 'cold', ['clean', 'classic'], [L, A, D, N], [], { glyph: 'highball' }),
    I('chrysanthemum', 'mocktail', 'Iced chrysanthemum tea, by the pitcher', '冰菊花茶一扎', ['bitter', 'sweet'], ['yellow'], 'cold', ['quiet', 'clean', 'share'], [L, A, D, N], [], { glyph: 'carafe', share: true }),
    I('hawthorn-soda', 'mocktail', 'Hawthorn sparkling soda', '山楂气泡', ['sour', 'sweet'], ['red'], 'cold', ['playful', 'classic'], [L, A, D, N], [], { glyph: 'highball' }),
    I('cucumber-cooler', 'mocktail', 'Cucumber and mint cooler, by the pitcher', '黄瓜薄荷冷饮一扎', ['sour'], ['green'], 'cold', ['clean', 'playful', 'share'], [L, A, D, N], [], { glyph: 'carafe', share: true }),
    I('honey-pomelo', 'mocktail', 'Warm honey pomelo', '热蜂蜜柚子', ['sweet'], ['yellow'], 'warm', ['comforting', 'classic'], [L, A, D, N], [], { glyph: 'cup' }),
    I('mango-sago', 'dessert', 'Mango pomelo sago', '杨枝甘露', ['sweet', 'sour'], ['yellow'], 'cold', ['playful', 'classic'], [A, N], ['dairy'], { glyph: 'bowl' }),
    I('tangyuan', 'dessert', 'Black sesame tangyuan in sweet rice wine', '酒酿黑芝麻汤圆', ['sweet'], ['white'], 'hot', ['comforting', 'quiet'], [N], ['sesame'], { glyph: 'bowl' }),
    I('midnight-wontons', 'latebite', 'Midnight wonton soup', '深夜馄饨', ['salty'], ['white'], 'hot', ['comforting', 'classic'], [N], ['pork', 'gluten'], { glyph: 'bowl' }),
    I('late-congee', 'latebite', 'Plain congee, pickles on the side', '白粥配小菜', ['salty'], ['white'], 'hot', ['comforting', 'quiet', 'clean'], [N], [], { glyph: 'bowl' }),
    I('chili-fries', 'latebite', 'Chili-crisp fries', '辣子薯条', ['spicy', 'salty'], ['red'], 'hot', ['indulgent', 'bold', 'share'], [N], ['spicy'], { glyph: 'plate', share: true }),
    I('herbal-jelly', 'dessert', 'Herbal jelly, cold', '龟苓膏', ['bitter'], ['dark'], 'cold', ['quiet', 'adventurous', 'clean'], [A, N], [], { glyph: 'bowl' }),
    I('hawthorn-skewer', 'dessert', 'Candied hawthorn skewer', '冰糖葫芦', ['sour', 'sweet'], ['red'], 'cool', ['playful', 'classic'], [A, N], [], { glyph: 'cone' })
  ];
  // Everyday catalog (app mode, no venue): things most cities have.
  var GEN = [
    // morning
    I('g-shakshuka', 'breakfast', ['Shakshuka', 'Extra bread for the sauce.'], ['北非蛋', '多要一份面包蘸酱。'], ['sour', 'spicy'], ['red'], 'hot', ['comforting', 'share', 'bold'], [M], ['egg', 'gluten'], { glyph: 'pot' }),
    I('g-pancakes', 'breakfast', ['Lemon ricotta pancakes', 'Do not share them.'], ['柠檬乳清松饼', '这份别分给别人。'], ['sweet', 'sour'], ['yellow'], 'warm', ['indulgent', 'playful'], [M], ['egg', 'dairy', 'gluten'], { glyph: 'plate' }),
    I('g-bagel', 'breakfast', ['Smoked salmon bagel', 'Extra capers.'], ['烟熏三文鱼贝果', '多加酸豆。'], ['salty'], ['white'], 'cool', ['classic', 'signature'], [M], ['fish', 'gluten', 'dairy'], { glyph: 'plate' }),
    I('g-croissant', 'breakfast', ['One perfect croissant', 'Eat it standing at the counter.'], ['一个完美的可颂', '站在吧台边吃完。'], ['sweet'], ['yellow'], 'warm', ['classic', 'quiet'], [M], ['dairy', 'gluten'], { glyph: 'tart' }),
    I('g-breakfast-tacos', 'breakfast', ['Breakfast tacos', 'The hottest salsa they have.'], ['早餐塔可', '要店里最辣的莎莎酱。'], ['spicy'], ['red'], 'hot', ['bold', 'playful'], [M], ['egg', 'spicy'], { glyph: 'plate' }),
    I('g-avocado-toast', 'breakfast', ['Avocado toast, lots of lemon', 'Green juice on the side.'], ['牛油果吐司多挤柠檬', '旁边配一杯绿汁。'], ['sour'], ['green'], 'cool', ['clean', 'classic'], [M], ['gluten'], { glyph: 'plate' }),
    I('g-congee', 'breakfast', ['Congee with everything on top', 'Slow spoonfuls.'], ['加满料的一碗粥', '一勺一勺慢慢吃。'], ['salty'], ['white'], 'hot', ['comforting', 'quiet'], [M], [], { glyph: 'bowl' }),
    I('g-chilaquiles', 'breakfast', ['Chilaquiles verdes', 'Fried egg on top.'], ['绿酱玉米片', '上面盖个煎蛋。'], ['sour', 'spicy'], ['green'], 'hot', ['bold', 'adventurous'], [M], ['egg', 'dairy', 'spicy'], { glyph: 'plate' }),
    I('g-yogurt-figs', 'breakfast', ['Yogurt, honey and figs', 'By a window.'], ['酸奶蜂蜜无花果', '找个靠窗的位置。'], ['sweet'], ['white'], 'cold', ['clean', 'quiet'], [M], ['dairy'], { glyph: 'bowl' }),
    I('g-miso-soup-rice', 'breakfast', ['Miso soup, rice and pickles', 'A Japanese breakfast set.'], ['味噌汤配米饭小菜', '来一份日式早餐。'], ['salty'], ['dark'], 'hot', ['clean', 'quiet', 'classic'], [M], ['soy'], { glyph: 'bowl' }),
    I('g-grapefruit', 'breakfast', ['Broiled grapefruit and toast', 'Bitter first, then sweet.'], ['烤西柚配吐司', '先苦后甜。'], ['bitter', 'sour'], ['red'], 'warm', ['clean', 'adventurous'], [M], ['gluten'], { glyph: 'plate' }),
    I('g-dimsum', 'breakfast', ['Dim sum', 'Order by pointing.'], ['早茶', '看到什么指什么。'], ['salty'], ['white'], 'hot', ['share', 'playful', 'classic'], [M, L], ['pork', 'shellfish', 'gluten'], { glyph: 'plate', share: true }),
    I('g-black-coffee', 'coffee', ['Black coffee', 'No phone until it is finished.'], ['一杯黑咖啡', '喝完之前不看手机。'], ['bitter'], ['dark'], 'hot', ['classic', 'quiet'], [M, L, A], [], { glyph: 'cup' }),
    I('g-matcha', 'coffee', ['Iced matcha', 'Light ice.'], ['冰抹茶', '少冰。'], ['bitter', 'sweet'], ['green'], 'cold', ['clean', 'quiet'], [M, L, A], ['dairy'], { glyph: 'highball' }),
    I('g-flat-white', 'coffee', ['Flat white', 'For here, in a real cup.'], ['澳白', '堂食，用真杯子。'], ['sweet', 'bitter'], ['white'], 'warm', ['classic', 'comforting'], [M, L, A], ['dairy'], { glyph: 'cup' }),
    I('g-espresso-tonic', 'coffee', ['Espresso tonic', 'With an orange peel.'], ['浓缩汤力', '加一片橙皮。'], ['bitter', 'sour'], ['dark'], 'cold', ['adventurous', 'playful'], [M, L, A], [], { glyph: 'highball' }),
    I('g-chai', 'tea', ['Masala chai', 'Extra ginger.'], ['印度香料奶茶', '多加姜。'], ['spicy', 'sweet'], ['yellow', 'white'], 'hot', ['comforting', 'bold'], [M, L, A], ['dairy'], { glyph: 'cup' }),
    I('g-turmeric-latte', 'coffee', ['Turmeric latte', 'Golden and slow.'], ['姜黄拿铁', '金色的，慢慢喝。'], ['sweet', 'spicy'], ['yellow'], 'warm', ['comforting', 'quiet'], [M, L, A], ['dairy'], { glyph: 'cup' }),
    I('g-hibiscus', 'tea', ['Iced hibiscus tea', 'Tart and red.'], ['冰洛神花茶', '酸酸的一杯红。'], ['sour'], ['red'], 'cold', ['clean', 'playful'], [M, L, A], [], { glyph: 'highball' }),
    I('g-jasmine', 'tea', ['Jasmine tea, a whole pot', 'Pour for someone else first.'], ['茉莉花茶一壶', '先给别人倒。'], ['sweet', 'bitter'], ['green', 'yellow'], 'hot', ['quiet', 'classic', 'share'], [M, L, A, D, N], [], { glyph: 'teapot', share: true }),
    I('g-salted-lassi', 'tea', ['Salted lassi', 'Cold and a little strange.'], ['咸味拉西', '冰的，有点怪，但对。'], ['salty', 'sour'], ['white'], 'cold', ['adventurous', 'clean'], [M, L, A], ['dairy'], { glyph: 'highball' }),
    I('g-cold-brew-black', 'coffee', ['Cold brew, black', 'The biggest size.'], ['黑冷萃', '要最大杯。'], ['bitter'], ['dark'], 'cold', ['bold', 'clean'], [M, L, A], [], { glyph: 'highball' }),
    // midday
    I('g-pho', 'lunch', ['A bowl of pho', 'All the herbs, extra lime.'], ['一碗越南河粉', '香草全放，多挤青柠。'], ['sour', 'salty'], ['white', 'green'], 'hot', ['comforting', 'classic'], [L], ['beef'], { glyph: 'noodles' }),
    I('g-spicy-tuna', 'lunch', ['Spicy tuna rice bowl', 'Eat it outside.'], ['辣金枪鱼饭', '拿到外面吃。'], ['spicy'], ['red'], 'cool', ['bold', 'clean'], [L], ['fish', 'spicy', 'soy'], { glyph: 'bowl' }),
    I('g-chopped-salad', 'lunch', ['A chopped salad you did not make', 'Dressing on everything.'], ['一份不用自己做的沙拉', '酱汁拌匀。'], ['sour'], ['green'], 'cold', ['clean', 'classic'], [L], [], { glyph: 'bowl' }),
    I('g-soup-dumplings', 'lunch', ['Soup dumplings', 'Burn your tongue on the first one.'], ['小笼包', '第一个照例烫到舌头。'], ['salty'], ['white'], 'hot', ['playful', 'classic', 'share'], [L], ['pork', 'gluten'], { glyph: 'plate', share: true }),
    I('g-grilled-cheese', 'lunch', ['Grilled cheese and tomato soup', 'Dip every bite.'], ['烤芝士三明治配番茄汤', '每一口都蘸一下。'], ['sweet', 'sour'], ['yellow', 'red'], 'hot', ['comforting', 'indulgent'], [L], ['dairy', 'gluten'], { glyph: 'plate' }),
    I('g-falafel', 'lunch', ['Falafel plate', 'Extra tahini, extra pickles.'], ['法拉费拼盘', '多要芝麻酱和腌菜。'], ['salty', 'sour'], ['yellow'], 'warm', ['classic', 'clean'], [L], ['sesame'], { glyph: 'plate' }),
    I('g-bitter-greens', 'lunch', ['Bitter greens and burrata', 'Olive oil over all of it.'], ['苦菜配布拉塔', '整盘淋上橄榄油。'], ['bitter'], ['green'], 'cool', ['adventurous', 'indulgent'], [L], ['dairy'], { glyph: 'plate' }),
    I('g-al-pastor', 'lunch', ['Tacos al pastor', 'Pineapple on top.'], ['牧羊人塔可', '上面要有菠萝。'], ['sweet', 'spicy'], ['red', 'yellow'], 'hot', ['playful', 'bold'], [L], ['pork', 'spicy'], { glyph: 'plate' }),
    I('g-ramen', 'lunch', ['Miso ramen, soft egg', 'Slurp loudly.'], ['味噌拉面加溏心蛋', '吸得响一点。'], ['salty'], ['yellow'], 'hot', ['comforting', 'indulgent'], [L], ['pork', 'egg', 'gluten', 'soy'], { glyph: 'noodles' }),
    I('g-poke', 'lunch', ['Poke with seaweed', 'Skip the sauce on top.'], ['海藻波奇饭', '上面的酱可以不要。'], ['salty'], ['dark'], 'cold', ['clean', 'classic'], [L], ['fish', 'soy', 'sesame'], { glyph: 'bowl' }),
    I('g-pepper-noodles', 'lunch', ['Black pepper noodles', 'Whatever the shop calls its number one.'], ['黑胡椒拌面', '点店里编号第一的那款。'], ['spicy'], ['white', 'dark'], 'hot', ['bold', 'signature'], [L], ['gluten'], { glyph: 'noodles' }),
    I('g-lentil-soup', 'lunch', ['Lentil soup and warm bread', 'Slow and plain.'], ['扁豆汤配热面包', '慢一点，素一点。'], ['sweet'], ['yellow'], 'hot', ['comforting', 'quiet', 'clean'], [L], ['gluten'], { glyph: 'bowl' }),
    I('g-banh-mi', 'lunch', ['Banh mi', 'Extra pickled carrot.'], ['越南法棍', '多加腌萝卜丝。'], ['sour', 'salty'], ['green', 'white'], 'cool', ['classic', 'playful'], [L], ['pork', 'gluten'], { glyph: 'plate' }),
    I('g-kimchi-stew', 'lunch', ['Kimchi stew, bubbling', 'Rice on the side.'], ['咕嘟冒泡的泡菜锅', '旁边配一碗饭。'], ['spicy', 'sour'], ['red'], 'hot', ['bold', 'comforting'], [L], ['pork', 'spicy', 'soy'], { glyph: 'pot' }),
    I('g-dark-mole', 'lunch', ['Mole enchiladas', 'Dark, bitter, a little sweet.'], ['墨西哥黑酱卷饼', '深色的，苦里带甜。'], ['bitter', 'sweet'], ['dark'], 'hot', ['adventurous', 'indulgent'], [L], ['chicken', 'dairy'], { glyph: 'plate' }),
    I('g-lemonade', 'mocktail', ['Fresh lemonade', 'From the smallest stand you can find.'], ['现做柠檬水', '找一个最小的摊子买。'], ['sour'], ['yellow'], 'cold', ['playful', 'classic'], [L, A], [], { glyph: 'highball' }),
    I('g-ginger-beer', 'mocktail', ['Ginger beer, lots of ice', 'The kind that stings.'], ['加满冰的姜汁啤酒', '要呛口的那种。'], ['spicy'], ['white'], 'cold', ['bold', 'clean'], [L, A, D, N], [], { glyph: 'highball' }),
    I('g-salted-lime', 'mocktail', ['Salted lime soda', 'Salt on the rim.'], ['咸青柠苏打', '杯口抹一圈盐。'], ['salty', 'sour'], ['green', 'white'], 'cold', ['adventurous', 'clean'], [L, A, D, N], [], { glyph: 'highball' }),
    I('g-cherry-spritz', 'mocktail', ['Tart cherry spritz, zero proof', 'In a wine glass.'], ['无酒精酸樱桃气泡', '用红酒杯装。'], ['sour', 'sweet'], ['red'], 'cold', ['playful', 'classic'], [L, A, D, N], [], { glyph: 'coupe' }),
    I('g-tonic-bitters', 'mocktail', ['Tonic, bitters and grapefruit', 'Looks like a cocktail, is not.'], ['汤力水加苦精和西柚', '看着像酒，其实不是。'], ['bitter'], ['red', 'white'], 'cold', ['classic', 'quiet'], [L, A, D, N], [], { glyph: 'highball' }),
    I('g-chamomile', 'tea', ['Chamomile and honey', 'Both hands around the cup.'], ['洋甘菊加蜂蜜', '两只手捧着喝。'], ['sweet'], ['yellow'], 'hot', ['quiet', 'comforting'], [D, N], [], { glyph: 'cup' }),
    I('g-seaweed-broth', 'mocktail', ['A cup of hot broth', 'Salty, plain, nothing else.'], ['一杯热高汤', '咸的，素的，别的不要。'], ['salty'], ['dark', 'yellow'], 'hot', ['quiet', 'comforting', 'clean'], [L, N], [], { glyph: 'cup' }),
    I('g-black-sesame-milk', 'mocktail', ['Black sesame milk', 'Warm, in a small cup.'], ['黑芝麻奶', '热的，小杯。'], ['sweet'], ['dark'], 'warm', ['comforting', 'quiet'], [A, D, N], ['sesame'], { glyph: 'cup' }),
    // afternoon
    I('g-pistachio-gelato', 'snack', ['One scoop of pistachio gelato', 'Walk while you eat it.'], ['一球开心果冰淇淋', '边走边吃。'], ['sweet'], ['green'], 'cold', ['playful', 'classic'], [A], ['dairy', 'nuts'], { glyph: 'cone' }),
    I('g-pretzel', 'snack', ['Soft pretzel, hot mustard', 'From a cart.'], ['碱水结蘸辣芥末', '在路边摊买。'], ['spicy', 'salty'], ['yellow', 'white'], 'warm', ['classic', 'playful'], [A], ['gluten'], { glyph: 'tart' }),
    I('g-dark-chocolate', 'snack', ['Dark chocolate, the 85 percent one', 'Two squares, slowly.'], ['85% 黑巧克力', '两小块，慢慢化。'], ['bitter'], ['dark'], 'cool', ['quiet', 'indulgent'], [A, N], [], { glyph: 'tart' }),
    I('g-shortbread', 'snack', ['Shortbread and Earl Grey', 'Sit down for it.'], ['黄油酥饼配伯爵茶', '坐下来吃。'], ['sweet'], ['yellow'], 'warm', ['quiet', 'classic'], [A], ['dairy', 'gluten'], { glyph: 'tart' }),
    I('g-salted-caramel', 'snack', ['Something salted caramel', 'Whatever form it comes in.'], ['任何海盐焦糖味的东西', '什么形态都行。'], ['salty', 'sweet'], ['yellow'], 'cool', ['indulgent', 'playful'], [A], ['dairy'], { glyph: 'cone' }),
    I('g-chili-mango', 'snack', ['Mango with chili and lime', 'From a street cart.'], ['辣椒青柠芒果', '在街边小车买。'], ['spicy', 'sour'], ['yellow', 'red'], 'cold', ['bold', 'adventurous'], [A], ['spicy'], { glyph: 'cone' }),
    I('g-olives', 'snack', ['A bowl of good olives', 'And nothing else for an hour.'], ['一碗好橄榄', '接下来一小时什么都不加。'], ['salty'], ['dark', 'green'], 'cool', ['classic', 'quiet'], [A, N], [], { glyph: 'bowl' }),
    I('g-green-apple', 'snack', ['A green apple and sharp cheddar', 'Sliced, on a bench.'], ['青苹果配车达芝士', '切片，坐长椅上吃。'], ['sour'], ['green'], 'cool', ['clean', 'classic'], [A], ['dairy'], { glyph: 'plate' }),
    I('g-egg-tart', 'snack', ['A warm egg tart', 'From a bakery with a line.'], ['一个热蛋挞', '去排队的那家买。'], ['sweet'], ['yellow'], 'warm', ['classic', 'comforting'], [A], ['egg', 'dairy', 'gluten'], { glyph: 'tart' }),
    I('g-wasabi-peas', 'snack', ['Wasabi peas', 'Until your nose clears.'], ['芥末青豆', '吃到鼻子通气。'], ['spicy'], ['green', 'white'], 'cool', ['bold', 'playful'], [A, N], [], { glyph: 'bowl' }),
    // evening
    I('g-oysters', 'dinner', ['Oysters at the bar seat', 'A dozen if someone joins you.'], ['坐吧台吃生蚝', '有人来就点一打。'], ['salty'], ['white'], 'cold', ['classic', 'indulgent', 'signature'], [D], ['shellfish'], { glyph: 'oyster' }),
    I('g-hot-pot', 'dinner', ['Hot pot', 'With whoever is free tonight.'], ['火锅', '今晚谁有空就叫谁。'], ['spicy'], ['red'], 'hot', ['share', 'bold', 'playful'], [D], ['spicy'], { glyph: 'pot', share: true }),
    I('g-margherita', 'dinner', ['Wood-fired margherita', 'Tear it, do not cut it.'], ['柴火玛格丽特披萨', '用手撕，别用刀切。'], ['sour', 'sweet'], ['red'], 'hot', ['classic', 'share', 'comforting'], [D], ['dairy', 'gluten'], { glyph: 'plate', share: true }),
    I('g-steak-frites', 'dinner', ['Steak frites', 'Medium rare, extra salt.'], ['牛排配薯条', '三分熟，多撒盐。'], ['salty'], ['dark', 'red'], 'hot', ['classic', 'indulgent'], [D], ['beef'], { glyph: 'plate' }),
    I('g-omakase', 'dinner', ['Omakase', 'Let the chef choose everything.'], ['板前寿司', '全部交给师傅决定。'], ['salty'], ['white'], 'cool', ['quiet', 'indulgent', 'signature'], [D], ['fish', 'shellfish', 'soy'], { glyph: 'fish' }),
    I('g-kbbq', 'dinner', ['Korean barbecue', 'Grill it yourself.'], ['韩式烤肉', '自己动手烤。'], ['sweet', 'spicy'], ['red'], 'hot', ['share', 'playful', 'indulgent'], [D], ['beef', 'pork', 'soy'], { glyph: 'plate', share: true }),
    I('g-cacio-e-pepe', 'dinner', ['Cacio e pepe', 'More pepper than seems right.'], ['黑胡椒芝士意面', '胡椒多到你觉得过分。'], ['spicy', 'salty'], ['white'], 'hot', ['classic', 'comforting'], [D], ['dairy', 'gluten'], { glyph: 'noodles' }),
    I('g-whole-fish', 'dinner', ['Whole roasted fish with lemon', 'Eat the cheek.'], ['柠檬烤全鱼', '鱼脸颊肉记得吃。'], ['sour', 'salty'], ['white'], 'hot', ['clean', 'share', 'classic'], [D], ['fish'], { glyph: 'fish', share: true }),
    I('g-mapo', 'dinner', ['Mapo tofu, extra rice', 'Numb lips are the point.'], ['麻婆豆腐多加饭', '嘴麻才对。'], ['spicy'], ['red'], 'hot', ['bold', 'comforting'], [D], ['soy', 'spicy'], { glyph: 'bowl' }),
    I('g-broccoli-rabe', 'dinner', ['Charred broccoli rabe and white beans', 'Lemon over the top.'], ['炭烤西兰苔配白豆', '最后挤柠檬。'], ['bitter'], ['green'], 'hot', ['adventurous', 'clean'], [D], [], { glyph: 'plate' }),
    I('g-dal', 'dinner', ['Dal and warm flatbread', 'Eat with your hands.'], ['印度扁豆糊配热饼', '用手吃。'], ['sweet', 'spicy'], ['yellow'], 'hot', ['comforting', 'quiet'], [D], ['gluten'], { glyph: 'bowl' }),
    I('g-onion-soup', 'dinner', ['French onion soup', 'Break the cheese lid.'], ['法式洋葱汤', '把芝士盖敲开。'], ['sweet', 'salty'], ['yellow'], 'hot', ['comforting', 'classic'], [D], ['dairy', 'gluten'], { glyph: 'bowl' }),
    I('g-hand-rolls', 'dinner', ['Hand rolls at the counter', 'Eat each one in ten seconds.'], ['吧台手卷', '每个十秒内吃掉。'], ['salty'], ['dark'], 'cool', ['clean', 'playful'], [D], ['fish', 'soy', 'sesame'], { glyph: 'fish' }),
    I('g-green-curry', 'dinner', ['Thai green curry', 'Ask for it properly hot.'], ['泰式绿咖喱', '要正宗的辣度。'], ['spicy', 'sweet'], ['green'], 'hot', ['bold', 'comforting'], [D], ['spicy'], { glyph: 'bowl' }),
    I('g-ceviche', 'dinner', ['Ceviche and chips', 'Somewhere with the windows open.'], ['酸橘汁腌鱼配脆片', '找一家开着窗的店。'], ['sour'], ['white', 'green'], 'cold', ['clean', 'adventurous'], [D], ['fish'], { glyph: 'bowl' }),
    I('g-mushroom-risotto', 'dinner', ['Mushroom risotto', 'Stir in the butter yourself.'], ['蘑菇烩饭', '黄油自己拌进去。'], ['sweet', 'salty'], ['yellow'], 'hot', ['comforting', 'quiet', 'indulgent'], [D], ['dairy'], { glyph: 'bowl' }),
    I('g-radicchio', 'dinner', ['Radicchio salad and roast chicken', 'Bitter leaves first.'], ['红菊苣沙拉配烤鸡', '先吃苦叶子。'], ['bitter'], ['red'], 'warm', ['classic', 'clean'], [D], ['chicken'], { glyph: 'plate' }),
    I('g-squid-ink', 'dinner', ['Squid ink pasta', 'Check your teeth after.'], ['墨鱼汁意面', '吃完记得照一下牙。'], ['salty'], ['dark'], 'hot', ['adventurous', 'signature'], [D], ['shellfish', 'gluten'], { glyph: 'noodles' }),
    I('g-sour-soup', 'dinner', ['Hot and sour soup, big bowl', 'Vinegar on the table.'], ['一大碗酸辣汤', '桌上的醋再加一圈。'], ['sour', 'spicy'], ['dark', 'red'], 'hot', ['bold', 'comforting'], [D], ['egg', 'soy', 'spicy'], { glyph: 'bowl' }),
    I('g-mezze', 'dinner', ['A table of mezze', 'Order one more than you need.'], ['一桌中东小盘', '比需要的多点一个。'], ['sour', 'salty'], ['green', 'yellow'], 'cool', ['share', 'playful', 'classic'], [D], ['sesame', 'gluten', 'dairy'], { glyph: 'plate', share: true }),
    // drinks, evening
    I('g-dirty-martini', 'cocktail', ['Dirty martini', 'Extra olives.'], ['Dirty martini', '多加橄榄。'], ['salty'], ['dark', 'white'], 'cold', ['classic', 'signature'], [D, N], ['alcohol'], { glyph: 'martini' }),
    I('g-negroni', 'cocktail', ['Negroni', 'One large ice cube.'], ['尼格罗尼', '一大块冰。'], ['bitter'], ['red'], 'cold', ['classic', 'bold'], [D, N], ['alcohol'], { glyph: 'rocks' }),
    I('g-spicy-marg', 'cocktail', ['Spicy margarita', 'Salt and chili rim.'], ['辣玛格丽特', '杯口要盐和辣椒粉。'], ['spicy', 'sour'], ['green'], 'cold', ['bold', 'playful'], [D, N], ['alcohol', 'spicy'], { glyph: 'coupe' }),
    I('g-aperol', 'cocktail', ['Aperol spritz', 'Outside if you can.'], ['Aperol spritz', '能坐外面就坐外面。'], ['bitter', 'sweet'], ['red', 'yellow'], 'cold', ['playful', 'share'], [D, N], ['alcohol'], { glyph: 'coupe', share: true }),
    I('g-old-fashioned', 'cocktail', ['Old fashioned', 'Slowly.'], ['Old fashioned', '慢慢喝。'], ['sweet', 'bitter'], ['yellow'], 'cool', ['classic', 'quiet'], [D, N], ['alcohol'], { glyph: 'rocks' }),
    I('g-white-wine', 'cocktail', ['A cold, mineral white wine', 'Ask for the driest one.'], ['一杯冰的矿物感白葡萄酒', '要最干的那款。'], ['sour'], ['white'], 'cold', ['clean', 'classic'], [D, N], ['alcohol'], { glyph: 'coupe' }),
    I('g-espresso-martini', 'cocktail', ['Espresso martini', 'Three beans on top.'], ['浓缩马天尼', '上面三颗咖啡豆。'], ['bitter', 'sweet'], ['dark'], 'cold', ['indulgent', 'playful'], [D, N], ['alcohol'], { glyph: 'martini' }),
    I('g-hot-sake', 'cocktail', ['Hot sake', 'Pour for each other.'], ['热清酒', '互相倒。'], ['sweet'], ['white'], 'warm', ['comforting', 'share', 'classic'], [D, N], ['alcohol'], { glyph: 'carafe', share: true }),
    I('g-mezcal', 'cocktail', ['Mezcal, neat', 'With an orange slice.'], ['纯饮梅斯卡尔', '配一片橙子。'], ['bitter'], ['yellow'], 'warm', ['adventurous', 'quiet'], [D, N], ['alcohol'], { glyph: 'rocks' }),
    I('g-champagne', 'cocktail', ['Champagne', 'No occasion needed.'], ['香槟', '不需要理由。'], ['sour'], ['yellow', 'white'], 'cold', ['playful', 'indulgent', 'share'], [D, N], ['alcohol'], { glyph: 'coupe', share: true }),
    I('g-gin-tonic', 'cocktail', ['Gin and tonic', 'Too much lime.'], ['金汤力', '青柠多到过分。'], ['bitter', 'sour'], ['green', 'white'], 'cold', ['classic', 'clean'], [D, N], ['alcohol'], { glyph: 'highball' }),
    I('g-mule', 'cocktail', ['Moscow mule', 'In the copper mug.'], ['莫斯科骡子', '要铜杯装的。'], ['spicy'], ['white'], 'cold', ['classic', 'bold'], [D, N], ['alcohol'], { glyph: 'highball' }),
    I('g-volcano-red', 'cocktail', ['Red wine from a volcano', 'Etna, if they have it.'], ['一杯火山产区的红酒', '有埃特纳就点埃特纳。'], ['bitter', 'sour'], ['red'], 'cool', ['quiet', 'adventurous'], [D, N], ['alcohol'], { glyph: 'coupe' }),
    I('g-hot-toddy', 'cocktail', ['Hot toddy', 'Lemon, honey, a blanket after.'], ['热托蒂', '柠檬、蜂蜜，喝完盖毯子。'], ['sweet', 'sour'], ['yellow'], 'hot', ['comforting', 'quiet'], [D, N], ['alcohol'], { glyph: 'cup' }),
    I('g-stout', 'cocktail', ['A pint of stout', 'Let it settle first.'], ['一品脱世涛', '先让它静一会儿。'], ['bitter'], ['dark'], 'cool', ['classic', 'comforting'], [D, N], ['alcohol', 'gluten'], { glyph: 'highball' }),
    I('g-michelada', 'cocktail', ['Michelada', 'Salt, lime, a lot of hot sauce.'], ['墨西哥辣啤', '盐、青柠，辣酱多放。'], ['salty', 'spicy'], ['red'], 'cold', ['adventurous', 'bold'], [D, N], ['alcohol', 'spicy', 'gluten'], { glyph: 'highball' }),
    I('g-green-chartreuse', 'cocktail', ['Last Word', 'Equal parts, very green.'], ['Last Word', '等比例，一杯绿。'], ['sour', 'bitter'], ['green'], 'cold', ['adventurous', 'signature'], [D, N], ['alcohol'], { glyph: 'coupe' }),
    // late
    I('g-slice', 'latebite', ['A slice of pizza, folded', 'On the sidewalk.'], ['一片对折的披萨', '站在路边吃。'], ['salty'], ['red'], 'hot', ['classic', 'playful'], [N], ['dairy', 'gluten'], { glyph: 'plate' }),
    I('g-late-dumplings', 'latebite', ['Late-night dumplings', 'Vinegar and chili oil.'], ['深夜饺子', '醋和辣油。'], ['salty'], ['white'], 'hot', ['comforting', 'classic', 'share'], [N], ['pork', 'gluten'], { glyph: 'plate', share: true }),
    I('g-fries', 'latebite', ['Fries, extra salt', 'Share them or do not.'], ['薯条多撒盐', '分不分随你。'], ['salty'], ['yellow'], 'hot', ['indulgent', 'share', 'playful'], [N], [], { glyph: 'plate', share: true }),
    I('g-kimchi-rice', 'latebite', ['Kimchi fried rice', 'Egg on top.'], ['泡菜炒饭', '盖个蛋。'], ['spicy', 'sour'], ['red'], 'hot', ['bold', 'comforting'], [N], ['egg', 'spicy'], { glyph: 'bowl' }),
    I('g-instant-noodles', 'latebite', ['Instant noodles, upgraded', 'Scallion, egg, one slice of cheese.'], ['升级版泡面', '加葱、加蛋、加一片芝士。'], ['salty', 'spicy'], ['yellow', 'red'], 'hot', ['comforting', 'playful'], [N], ['egg', 'dairy', 'gluten'], { glyph: 'noodles' }),
    I('g-toast-jam', 'latebite', ['Toast with too much jam', 'Standing in the kitchen.'], ['果酱抹太多的吐司', '站在厨房里吃。'], ['sweet', 'sour'], ['red'], 'warm', ['comforting', 'quiet'], [N], ['gluten'], { glyph: 'plate' }),
    I('g-pickles', 'latebite', ['Pickles straight from the jar', 'Fridge door open.'], ['直接从罐子里捞酸黄瓜', '冰箱门都不用关。'], ['sour', 'salty'], ['green'], 'cold', ['adventurous', 'playful'], [N], [], { glyph: 'bowl' }),
    I('g-soft-serve', 'dessert', ['Soft serve with sprinkles', 'Before it melts.'], ['加彩针的软冰淇淋', '趁没化赶紧吃。'], ['sweet'], ['white'], 'cold', ['playful', 'classic'], [N], ['dairy'], { glyph: 'cone' }),
    I('g-chocolate-tart', 'dessert', ['Dark chocolate tart', 'One fork, no sharing.'], ['黑巧克力挞', '一把叉子，不分。'], ['bitter', 'sweet'], ['dark'], 'cool', ['indulgent', 'quiet'], [N], ['dairy', 'gluten', 'egg'], { glyph: 'tart' }),
    I('g-miso-soup-late', 'latebite', ['Miso soup', 'Then bed.'], ['一碗味噌汤', '喝完就睡。'], ['salty'], ['dark'], 'hot', ['quiet', 'clean', 'comforting'], [N], ['soy'], { glyph: 'bowl' }),
    I('g-ginger-candy', 'dessert', ['Ginger candy and hot water', 'Strange, and it works.'], ['姜糖配热水', '有点怪，但管用。'], ['spicy', 'sweet'], ['white', 'yellow'], 'hot', ['quiet', 'adventurous'], [N], [], { glyph: 'cup' })
  ];
  // Things to do. el = five elements, wel = western element.
  function A_(id, en, zh, el, wel, color, styles, parts, extra) {
    var o = I(id, 'do', en, zh, [], [color], 'warm', styles, parts, [], extra);
    o.el = el; o.wel = wel; return o;
  }
  function S_(id, en, zh, el, wel, color) {
    var o = I(id, 'stay', en, zh, [], [color], 'warm', ['quiet', 'comforting'], [D, N], [], { glyph: 'home' });
    o.el = el; o.wel = wel; return o;
  }
  var DO = [
    A_('a-amusement', ['Amusement park', 'Ride the tallest one first.'], ['游乐场', '先坐最高的那个。'], 'fire', 'fire', 'red', ['bold', 'playful', 'share'], [M, L, A], { glyph: 'wheel', share: true }),
    A_('a-flower-market', ['Flower market', 'Buy exactly one stem.'], ['花市', '只买一枝。'], 'wood', 'earth', 'green', ['quiet', 'playful'], [M, L], { glyph: 'flower' }),
    A_('a-museum', ['A museum, one wing only', 'Stay with one piece for ten minutes.'], ['博物馆，只看一个馆', '在一件作品前站十分钟。'], 'metal', 'air', 'white', ['quiet', 'classic'], [M, L, A], { glyph: 'frame' }),
    A_('a-flea', ['Flea market', 'Bring cash, buy one odd thing.'], ['跳蚤市场', '带现金，买一件怪东西。'], 'earth', 'earth', 'yellow', ['playful', 'adventurous', 'share'], [M, L], { glyph: 'vase', share: true }),
    A_('a-hike', ['Hike to the top of something', 'No headphones.'], ['爬到一个高处', '不戴耳机。'], 'wood', 'fire', 'green', ['bold', 'clean'], [M, L], { glyph: 'peak' }),
    A_('a-water-walk', ['A long walk by the water', 'Turn back only when you are hungry.'], ['沿着水边走一大圈', '饿了再往回走。'], 'water', 'water', 'dark', ['quiet', 'clean'], [M, L, A], { glyph: 'wave' }),
    A_('a-pottery', ['Pottery class', 'Get your hands dirty.'], ['陶艺课', '把手弄脏。'], 'earth', 'earth', 'yellow', ['comforting', 'playful'], [L, A], { glyph: 'vase' }),
    A_('a-picnic', ['Picnic in the park', 'Shoes off.'], ['公园野餐', '把鞋脱了。'], 'wood', 'earth', 'green', ['share', 'playful', 'comforting'], [L, A], { glyph: 'flower', share: true }),
    A_('a-bookstore', ['An hour in a bookstore', 'Phone off, buy nothing or one thing.'], ['书店待一小时', '手机关机，最多买一本。'], 'metal', 'air', 'white', ['quiet', 'classic'], [M, L, A], { glyph: 'book' }),
    A_('a-arcade', ['Arcade', 'Win something useless.'], ['电玩城', '赢一个没用的东西。'], 'fire', 'fire', 'red', ['playful', 'indulgent', 'share'], [L, A], { glyph: 'ball', share: true }),
    A_('a-botanical', ['Botanical garden', 'Greenhouse first.'], ['植物园', '先去温室。'], 'wood', 'earth', 'green', ['quiet', 'clean', 'classic'], [M, L, A], { glyph: 'flower' }),
    A_('a-climb', ['Climbing gym', 'One route above your grade.'], ['攀岩馆', '挑一条超纲的线。'], 'wood', 'fire', 'green', ['bold', 'adventurous'], [M, L, A], { glyph: 'peak' }),
    A_('a-aquarium', ['Aquarium', 'Stay at the jellyfish.'], ['水族馆', '在水母缸前多待一会儿。'], 'water', 'water', 'dark', ['quiet', 'playful'], [L, A], { glyph: 'wave' }),
    A_('a-thrift', ['Thrift three stores', 'Buy one thing.'], ['逛三家古着店', '只买一件。'], 'metal', 'air', 'white', ['adventurous', 'playful', 'signature'], [L, A], { glyph: 'mirror' }),
    A_('a-matinee', ['A matinee, alone', 'Large popcorn.'], ['一个人看午场电影', '大桶爆米花。'], 'earth', 'water', 'yellow', ['comforting', 'quiet', 'indulgent'], [L, A], { glyph: 'frame' }),
    A_('a-farmers-market', ['Farmers market', 'Taste everything they offer.'], ['农夫市集', '给试吃的都尝一口。'], 'earth', 'earth', 'yellow', ['classic', 'share', 'comforting'], [M], { glyph: 'flower', share: true }),
    A_('a-run', ['Run before breakfast', 'Leave the phone at home.'], ['早饭前跑一圈', '手机留在家。'], 'fire', 'fire', 'red', ['bold', 'clean'], [M], { glyph: 'peak' }),
    A_('a-gallery', ['Gallery hop', 'Three rooms, then stop.'], ['逛画廊', '看三间就收。'], 'metal', 'air', 'white', ['classic', 'adventurous'], [L, A], { glyph: 'frame' }),
    A_('a-ferry', ['A ferry ride', 'Upper deck, both ways.'], ['坐一趟渡轮', '坐上层，来回都坐。'], 'water', 'water', 'dark', ['adventurous', 'quiet'], [M, L, A], { glyph: 'wave' }),
    A_('a-blowout', ['A haircut or a blowout', 'Small change, loud result.'], ['剪个头发或吹个造型', '改一点点，效果很大。'], 'metal', 'air', 'white', ['signature', 'indulgent'], [L, A], { glyph: 'mirror' }),
    A_('a-manicure', ["A manicure in today's color", 'Let them talk you into it.'], ['做个今天幸运色的指甲', '让店员说服你。'], 'fire', 'air', 'red', ['indulgent', 'playful', 'signature'], [L, A], { glyph: 'mirror' }),
    A_('a-sunbath', ['A sunny bench and nothing else', 'Twenty minutes minimum.'], ['找个有太阳的长椅坐着', '至少二十分钟。'], 'fire', 'fire', 'red', ['quiet', 'comforting'], [M, L, A], { glyph: 'sun' }),
    A_('a-bake', ['Bake something from scratch', 'Give half away.'], ['从头烤一个东西', '送掉一半。'], 'earth', 'earth', 'yellow', ['comforting', 'quiet'], [M, L, A], { glyph: 'home' }),
    A_('a-swim', ['Swim laps', 'Count nothing.'], ['去游泳', '不数圈数。'], 'water', 'water', 'dark', ['clean', 'bold'], [M, L, A], { glyph: 'wave' }),
    // evening
    A_('a-spa', ['Spa night', 'Sauna, then the cold plunge.'], ['去 SPA', '先桑拿，再冷水池。'], 'water', 'water', 'dark', ['indulgent', 'comforting', 'quiet'], [A, D, N], { glyph: 'spa' }),
    A_('a-cocktail-bar', ['A cocktail bar', 'Sit at the bar, talk to the bartender.'], ['找一家鸡尾酒吧', '坐吧台，和调酒师聊两句。'], 'water', 'air', 'dark', ['classic', 'signature'], [D, N], { glyph: 'martini', bar: true }),
    A_('a-karaoke', ['Karaoke', 'The first song is yours.'], ['去 KTV', '第一首你来。'], 'fire', 'fire', 'red', ['playful', 'share', 'bold'], [D, N], { glyph: 'mic', share: true }),
    A_('a-jazz', ['Jazz club, late set', 'Front table.'], ['爵士酒吧，看晚场', '坐最前面那桌。'], 'metal', 'air', 'white', ['quiet', 'classic'], [D, N], { glyph: 'note' }),
    A_('a-night-market', ['Night market', 'Eat standing up.'], ['夜市', '站着吃。'], 'earth', 'earth', 'yellow', ['adventurous', 'share', 'playful'], [D, N], { glyph: 'lantern', share: true }),
    A_('a-late-movie', ['A late movie', 'Back row.'], ['看一场夜场电影', '坐最后一排。'], 'water', 'water', 'dark', ['quiet', 'comforting'], [D, N], { glyph: 'frame' }),
    A_('a-comedy', ['Comedy club', 'Sit near the front.'], ['脱口秀', '坐靠前的位置。'], 'fire', 'air', 'red', ['bold', 'playful', 'share'], [D, N], { glyph: 'mic', share: true }),
    A_('a-rooftop', ['A rooftop at golden hour', 'Stay until the lights come on.'], ['日落时分找个屋顶', '待到城市亮灯。'], 'fire', 'air', 'red', ['playful', 'signature', 'share'], [D], { glyph: 'sun', share: true }),
    A_('a-bathhouse', ['Bathhouse', 'Soak until your fingers wrinkle.'], ['去澡堂', '泡到手指发皱。'], 'water', 'water', 'dark', ['comforting', 'indulgent'], [A, D, N], { glyph: 'spa' }),
    A_('a-dance', ['Go dancing', 'Until your hair is wet.'], ['去跳舞', '跳到头发湿。'], 'fire', 'fire', 'red', ['bold', 'playful'], [N], { glyph: 'note' }),
    A_('a-massage', ['A massage', 'Scalp and shoulders.'], ['按摩', '头和肩。'], 'earth', 'earth', 'yellow', ['comforting', 'quiet', 'indulgent'], [A, D, N], { glyph: 'spa' }),
    A_('a-facial', ['A facial', 'Then an early night.'], ['做个脸', '然后早睡。'], 'metal', 'water', 'white', ['clean', 'quiet', 'indulgent'], [A, D], { glyph: 'mirror' }),
    A_('a-wine-bar', ['A wine bar', 'Order by the glass, ask what is open.'], ['找一家葡萄酒吧', '按杯点，问今天开了什么。'], 'wood', 'earth', 'green', ['quiet', 'classic'], [D, N], { glyph: 'martini', bar: true }),
    A_('a-bowling', ['Bowling', 'Loser buys.'], ['打保龄球', '输的人请客。'], 'earth', 'fire', 'yellow', ['playful', 'share'], [D, N], { glyph: 'ball', share: true }),
    A_('a-bridge-walk', ['A night walk across a bridge', 'Stop in the middle.'], ['夜里走过一座桥', '走到中间停一下。'], 'metal', 'air', 'white', ['quiet', 'clean'], [D, N], { glyph: 'moon' }),
    A_('a-dinner-party', ['Dinner at yours', 'Three people, one pot.'], ['在家请人吃饭', '三个人，一锅菜。'], 'earth', 'earth', 'yellow', ['share', 'comforting'], [D], { glyph: 'home', share: true }),
    A_('a-live-show', ['A live show in a small room', 'Go for the opener.'], ['小场地看一场现场', '暖场就到。'], 'fire', 'fire', 'red', ['adventurous', 'bold'], [D, N], { glyph: 'note' }),
    A_('a-night-garden', ['A walk through the park after dark', 'Find the tree you like.'], ['天黑以后去公园走走', '找到你喜欢的那棵树。'], 'wood', 'earth', 'green', ['quiet', 'clean'], [D, N], { glyph: 'flower' }),
    A_('a-plant-shop', ['Buy a plant on the way home', 'Name it.'], ['回家路上买一盆植物', '给它起个名字。'], 'wood', 'earth', 'green', ['comforting', 'playful'], [A, D], { glyph: 'flower' }),
    A_('a-speakeasy', ['A bar you have never been to', 'Order what the next seat is having.'], ['去一家没去过的酒吧', '点隔壁那位在喝的。'], 'metal', 'air', 'white', ['adventurous', 'bold'], [D, N], { glyph: 'martini', bar: true }),
    S_('s-wood', ['Stay in', 'Cook something green, lights low.'], ['宜歇逼', '炒个青菜，灯开暗一点。'], 'wood', 'earth', 'green'),
    S_('s-fire', ['Stay in', 'Candles on, call one friend.'], ['宜歇逼', '点上蜡烛，给一个朋友打电话。'], 'fire', 'fire', 'red'),
    S_('s-earth', ['Stay in', 'Tea, a blanket, bed by eleven.'], ['宜歇逼', '热茶、毯子，十一点前睡。'], 'earth', 'earth', 'yellow'),
    S_('s-metal', ['Stay in', 'Clean sheets, phone in another room.'], ['宜歇逼', '换床单，手机放另一个房间。'], 'metal', 'air', 'white'),
    S_('s-water', ['Stay in', 'A long bath, nothing else.'], ['宜歇逼', '泡个长澡，别的都不干。'], 'water', 'water', 'dark')
  ];

  /* ---------- small helpers ---------- */
  function mod(a, n) { return ((a % n) + n) % n; }
  function rad(d) { return d * Math.PI / 180; }
  function hash(str) { // FNV-1a, 32 bit
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0; }
    return h >>> 0;
  }
  function frac(str) { return hash(str) / 4294967296; }
  function elIndex(el) { return ELS.indexOf(el); }
  // 0 same, 1 a feeds b, 2 a controls b, 3 b controls a, 4 b feeds a
  function relation(a, b) { return mod(elIndex(b) - elIndex(a), 5); }
  function child(el) { return ELS[mod(elIndex(el) + 1, 5)]; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dateKey(y, m, d) { return y + '-' + pad(m) + '-' + pad(d); }

  /* ---------- calendar and sky ---------- */
  function jdn(y, m, d) { // Julian day number at noon, Gregorian calendar
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function sunLon(jd) { // apparent geocentric longitude, degrees (about 0.01 deg)
    var T = (jd - 2451545.0) / 36525;
    var L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
    var Mn = rad(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
    var C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mn) + (0.019993 - 0.000101 * T) * Math.sin(2 * Mn) + 0.000289 * Math.sin(3 * Mn);
    var om = rad(125.04 - 1934.136 * T);
    return mod(L0 + C - 0.00569 - 0.00478 * Math.sin(om), 360);
  }
  function moonLon(jd) { // geocentric longitude, degrees (truncated series, about 0.1 deg)
    var T = (jd - 2451545.0) / 36525;
    var Lp = 218.3164477 + 481267.88123421 * T;
    var Dm = rad(297.8501921 + 445267.1114034 * T), Ms = rad(357.5291092 + 35999.0502909 * T);
    var Mp = rad(134.9633964 + 477198.8675055 * T), F = rad(93.2720950 + 483202.0175233 * T);
    var s = 6.288774 * Math.sin(Mp) + 1.274027 * Math.sin(2 * Dm - Mp) + 0.658314 * Math.sin(2 * Dm) + 0.213618 * Math.sin(2 * Mp)
      - 0.185116 * Math.sin(Ms) - 0.114332 * Math.sin(2 * F) + 0.058793 * Math.sin(2 * Dm - 2 * Mp) + 0.057066 * Math.sin(2 * Dm - Ms - Mp)
      + 0.053322 * Math.sin(2 * Dm + Mp) + 0.045758 * Math.sin(2 * Dm - Ms) - 0.040923 * Math.sin(Ms - Mp) - 0.034720 * Math.sin(Dm)
      - 0.030383 * Math.sin(Ms + Mp) + 0.015327 * Math.sin(2 * Dm - 2 * F) - 0.012528 * Math.sin(Mp + 2 * F) + 0.010980 * Math.sin(Mp - 2 * F)
      + 0.010675 * Math.sin(4 * Dm - Mp) + 0.010034 * Math.sin(3 * Mp) + 0.008548 * Math.sin(4 * Dm - 2 * Mp) - 0.007888 * Math.sin(2 * Dm + Ms - Mp)
      - 0.006766 * Math.sin(2 * Dm + Ms) - 0.005163 * Math.sin(Dm - Mp) + 0.004987 * Math.sin(Dm + Ms) + 0.004036 * Math.sin(2 * Dm - Ms + Mp);
    return mod(Lp + s, 360);
  }
  // The other eight bodies, from mean orbits and their rates (Standish's elements, good from 1800 to 2050:
  // a few minutes of arc for the inner planets, up to a quarter of a degree for the outer ones).
  // Each row: semi-major axis, eccentricity, inclination, mean longitude, longitude of perihelion, of the node; then their change per century.
  var ORBIT = {
    mercury: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
    venus: [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255, 0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
    earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
    mars: [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
    jupiter: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
    saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
    uranus: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
    neptune: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
    pluto: [39.48211675, 0.24882730, 17.14001206, 238.92903833, 224.06891629, 110.30393684, -0.00031596, 0.00005170, 0.00004818, 145.20780515, -0.04062942, -0.01183482]
  };
  var PLANETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  var PLANET_ZH = { sun: '太阳', moon: '月亮', mercury: '水星', venus: '金星', mars: '火星', jupiter: '木星', saturn: '土星', uranus: '天王星', neptune: '海王星', pluto: '冥王星' };
  var PLANET_EN = { sun: 'Sun', moon: 'Moon', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune', pluto: 'Pluto' };
  function helio(name, T) { // where a planet is round the Sun, in the plane of the Earth's orbit (J2000), in astronomical units
    var o = ORBIT[name], a = o[0] + o[6] * T, e = o[1] + o[7] * T, I = rad(o[2] + o[8] * T), L = o[3] + o[9] * T, w = o[4] + o[10] * T, N = o[5] + o[11] * T;
    var M = rad(mod(L - w + 180, 360) - 180), E = M + e * Math.sin(M), i;
    for (i = 0; i < 8; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    var xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E), om = rad(w - N), No = rad(N);
    var co = Math.cos(om), so = Math.sin(om), cN = Math.cos(No), sN = Math.sin(No), cI = Math.cos(I);
    return [(co * cN - so * sN * cI) * xp + (-so * cN - co * sN * cI) * yp, (co * sN + so * cN * cI) * xp + (-so * sN + co * cN * cI) * yp];
  }
  function planetLon(name, jd) { // geocentric longitude along the zodiac of the date, degrees
    if (name === 'sun') return sunLon(jd);
    if (name === 'moon') return moonLon(jd);
    var T = (jd - 2451545.0) / 36525, p = helio(name, T), e = helio('earth', T);
    return mod(Math.atan2(p[1] - e[1], p[0] - e[0]) * 180 / Math.PI + 1.3969713 * T + 0.0003086 * T * T, 360); // carried from the equinox of 2000 to the equinox of the date
  }
  function planets(jd) { // all ten, with whether each is moving backward
    return PLANETS.map(function (n) { var lon = planetLon(n, jd), d = mod(planetLon(n, jd + 0.5) - planetLon(n, jd - 0.5) + 180, 360) - 180; return { name: n, lon: lon, sign: Math.floor(lon / 30), retro: d < 0 }; });
  }
  // Julian date of the nearest solar-term boundary that starts a month (longitude 15 + 30k), forward or back.
  function termCrossing(jd, forward) {
    var lon = sunLon(jd), delta = forward ? mod(15 - lon, 30) : mod(lon - 15, 30);
    var target = mod(forward ? lon + delta : lon - delta, 360), t = jd + (forward ? delta : -delta) / 0.98565;
    for (var i = 0; i < 6; i++) { var diff = mod(target - sunLon(t) + 180, 360) - 180; t += diff / 0.98565; }
    return t;
  }
  function pillar(idx) { idx = mod(idx, 60); return { idx: idx, stem: idx % 10, branch: idx % 12 }; }
  function pillarIndex(stem, branch) { return mod(6 * stem - 5 * branch, 60); }
  function dayPillar(y, m, d) { return pillar(jdn(y, m, d) + 49); }
  function natalPillars(y, m, d) { // year, month and day pillars from a calendar date (noon)
    var lon = sunLon(jdn(y, m, d));
    var by = (m <= 2 && lon >= 270 && lon < 315) ? y - 1 : y; // the year turns at Start of Spring (315 deg)
    var yp = pillar(by - 4);
    var k = Math.floor(mod(lon - 315, 360) / 30); // months counted from the Tiger month
    var ms = mod((yp.stem % 5) * 2 + 2 + k, 10), mb = mod(k + 2, 12);
    return { year: yp, month: pillar(pillarIndex(ms, mb)), day: dayPillar(y, m, d) };
  }
  // The pillars at an exact moment. jd: the moment in universal time; y, m, d, hour: what the clock at the birthplace showed
  // (hour as a decimal, or null when the time of day is not known). The year and month turn at the solar terms, to the minute;
  // the day turns at midnight, and the last hour of the night (23:00 on) takes its stem from the day about to begin.
  function pillarsAt(jd, y, m, d, hour) {
    var lon = sunLon(jd), by = (m <= 2 && lon >= 270 && lon < 315) ? y - 1 : (m === 12 && lon >= 315) ? y + 1 : y, yp = pillar(by - 4);
    var k = Math.floor(mod(lon - 315, 360) / 30), ms = mod((yp.stem % 5) * 2 + 2 + k, 10), mb = mod(k + 2, 12), late = hour !== null && hour !== undefined && hour >= 23;
    var dp = pillar(jdn(y, m, d) + 49), out = { year: yp, month: pillar(pillarIndex(ms, mb)), day: dp, hour: null };
    if (hour !== null && hour !== undefined) { var hb = mod(Math.floor((hour + 1) / 2), 12), ds = dp.stem + (late ? 1 : 0); out.hour = pillar(pillarIndex(mod((ds % 5) * 2 + hb, 10), hb)); }
    return out;
  }
  // The ten-year pillars of a life: eight of them, each with the age and the calendar year it begins.
  function luck(pillars, gender, jd, y) {
    if (gender !== 'f' && gender !== 'm') return null;
    var forward = (gender === 'm') === STEMS[pillars.year.stem].yang, startAge = Math.abs(termCrossing(jd, forward) - jd) / 3, list = [];
    for (var n = 0; n < 8; n++) { var pl = pillar(pillars.month.idx + (forward ? n + 1 : -(n + 1))), at = startAge + n * 10; list.push({ pillar: pl, age: at, year: Math.floor(y + (jd - jdn(y, 1, 1)) / 365.2425 + at), tenGod: tenGod(pillars.day.stem, pl.stem) }); }
    return { forward: forward, startAge: startAge, list: list };
  }
  /* ---------- the sky of the day: two planets at an angle that counts ---------- */
  // The five angles astrology reads between planets, how far from exact each still counts (degrees), and what each is taken to mean.
  var ASPECTS = [
    { key: 'conjunction', angle: 0, orb: 5, zh: '合', en: 'conjunct', lineZh: '两股力合在一处，今天这方面的事特别显眼。', lineEn: 'They act as one: loud today.' },
    { key: 'sextile', angle: 60, orb: 3, zh: '六合', en: 'sextile', lineZh: '有个顺手的机会，但得自己伸手去拿。', lineEn: 'An easy opening, if you reach for it.' },
    { key: 'square', angle: 90, orb: 4, zh: '刑', en: 'square', lineZh: '互相顶着：有摩擦，也有推力，别硬来。', lineEn: 'They push against each other: go gently.' },
    { key: 'trine', angle: 120, orb: 4, zh: '拱', en: 'trine', lineZh: '彼此顺着，事情不费力就走得动。', lineEn: 'They flow together: things move easily.' },
    { key: 'opposition', angle: 180, orb: 5, zh: '冲', en: 'opposite', lineZh: '两头拉扯，今天要的是平衡，不是选边。', lineEn: 'Pulled two ways: look for balance.' }
  ];
  var PLANET_SAYS = { // what each planet is taken to stand for, in a few words
    sun: ['自我与精力', 'self and vitality'], moon: ['情绪与需要', 'mood and needs'], mercury: ['思路与沟通', 'thought and talk'], venus: ['喜好与关系', 'love and taste'], mars: ['行动与冲劲', 'action and drive'],
    jupiter: ['扩张与好运', 'growth and luck'], saturn: ['规矩与责任', 'limits and duty'], uranus: ['变动与意外', 'sudden change'], neptune: ['想象与迷雾', 'dreams and haze'], pluto: ['深处的力量', 'what runs deep']
  };
  function aspectDef(key) { for (var i = 0; i < ASPECTS.length; i++) if (ASPECTS[i].key === key) return ASPECTS[i]; return null; }
  function skyAspects(jd) { // every pair of planets within reach of one of the five angles at this moment, the closest first; applying: still closing on it
    var ps = planets(jd), later = planets(jd + 0.25), out = [], i, j, k;
    for (i = 0; i < ps.length; i++) for (j = i + 1; j < ps.length; j++) {
      var sep = Math.abs(mod(ps[i].lon - ps[j].lon + 180, 360) - 180), sep2 = Math.abs(mod(later[i].lon - later[j].lon + 180, 360) - 180);
      for (k = 0; k < ASPECTS.length; k++) { var off = Math.abs(sep - ASPECTS[k].angle); if (off <= ASPECTS[k].orb) out.push({ a: ps[i].name, b: ps[j].name, type: ASPECTS[k].key, orb: off, applying: Math.abs(sep2 - ASPECTS[k].angle) < off }); }
    }
    return out.sort(function (x, y) { return x.orb - y.orb; });
  }
  // The one a day is named for. The closest wins, but an angle of the Moon's is over in a few hours and one between two slow
  // planets lasts a season, so both give way to anything else nearly as close. Given the noon of a card day (context().jd),
  // the answer holds for the whole of that day.
  var SLOW = { jupiter: 1, saturn: 1, uranus: 1, neptune: 1, pluto: 1 };
  function aspectOfDay(jd) {
    var all = skyAspects(jd), best = null, bw = 1e9, i;
    for (i = 0; i < all.length; i++) { var x = all[i], w = x.orb + (x.a === 'moon' || x.b === 'moon' ? 3 : 0) + (SLOW[x.a] && SLOW[x.b] ? 4 : 0); if (w < bw) { bw = w; best = x; } }
    return best;
  }
  function aspectWords(x) { // the name of it and what it is taken to mean, in both languages
    if (!x) return null; var d = aspectDef(x.type), a = PLANET_SAYS[x.a], b = PLANET_SAYS[x.b], deg = Math.round(x.orb * 10) / 10;
    return {
      zh: PLANET_ZH[x.a] + d.zh + PLANET_ZH[x.b], en: PLANET_EN[x.a] + ' ' + d.en + ' ' + PLANET_EN[x.b],
      lineZh: PLANET_ZH[x.a] + '管' + a[0] + '，' + PLANET_ZH[x.b] + '管' + b[0] + '。' + d.lineZh,
      lineEn: PLANET_EN[x.a] + ': ' + a[1] + '. ' + PLANET_EN[x.b] + ': ' + b[1] + '. ' + d.lineEn,
      orbZh: '差 ' + deg + '°，' + (x.applying ? '正在靠近' : '正在走开'), orbEn: deg + '° off, ' + (x.applying ? 'closing' : 'parting')
    };
  }

  function yearPillar(jd, y, m) { var lon = sunLon(jd); return pillar(((m <= 2 && lon >= 270 && lon < 315) ? y - 1 : y) - 4); } // the pillar of the year a moment falls in
  function tenGod(dmStem, otherStem) {
    var a = STEMS[dmStem], b = STEMS[otherStem], d = relation(a.el, b.el), same = a.yang === b.yang;
    return [same ? 'bijian' : 'jiecai', same ? 'shishen' : 'shangguan', same ? 'piancai' : 'zhengcai', same ? 'qisha' : 'zhengguan', same ? 'pianyin' : 'zhengyin'][d];
  }
  // The card day runs 04:00 to 03:59 local time.
  function context(now) {
    var d = new Date(now.getTime());
    var h = d.getHours() + d.getMinutes() / 60;
    var part = h < 4 ? 'late' : h < 11 ? 'morning' : h < 15 ? 'lunch' : h < 17.5 ? 'afternoon' : h < 22 ? 'dinner' : 'late';
    var day = new Date(d.getTime());
    if (d.getHours() < 4) day.setDate(day.getDate() - 1);
    var y = day.getFullYear(), m = day.getMonth() + 1, dd = day.getDate();
    var noon = new Date(y, m - 1, dd, 12, 0, 0);
    var jd = noon.getTime() / 86400000 + 2440587.5;
    var sl = sunLon(jd), ml = moonLon(jd);
    return {
      y: y, m: m, d: dd, key: dateKey(y, m, dd), part: part, jd: jd,
      pillar: dayPillar(y, m, dd), sunLon: sl, moonLon: ml,
      moonSign: Math.floor(ml / 30), phase: Math.floor(mod(ml - sl + 22.5, 360) / 45), elong: mod(ml - sl, 360)
    };
  }
  function age(y, m, d, ctx) {
    var a = ctx.y - y;
    if (ctx.m < m || (ctx.m === m && ctx.d < d)) a--;
    return a;
  }
  function person(y, m, d) {
    var j = jdn(y, m, d), np = natalPillars(y, m, d);
    var sl = sunLon(j), mNoon = moonLon(j), s0 = Math.floor(moonLon(j - 0.5) / 30), s1 = Math.floor(moonLon(j + 0.5) / 30);
    var counts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    [np.year, np.month, np.day].forEach(function (p) { counts[STEMS[p.stem].el]++; counts[BRANCHES[p.branch].el]++; });
    return {
      y: y, m: m, d: d, key: dateKey(y, m, d), jd: j, pillars: np, dm: np.day.stem, dmEl: STEMS[np.day.stem].el, counts: counts,
      lacking: ELS.filter(function (e) { return counts[e] === 0; }),
      sunLon: sl, sunSign: Math.floor(sl / 30), moonLon: mNoon, moonSign: s0 === s1 ? Math.floor(mNoon / 30) : null
    };
  }
  // The ten-year luck pillar in force now. Direction follows the traditional rule (year polarity and sex).
  function decade(p, gender, ctx) {
    if (gender !== 'f' && gender !== 'm') return null;
    var forward = (gender === 'm') === STEMS[p.pillars.year.stem].yang;
    var startAge = Math.abs(termCrossing(p.jd, forward) - p.jd) / 3; // three days to a year
    var years = (ctx.jd - p.jd) / 365.2425;
    if (years < startAge) return null;
    var n = Math.floor((years - startAge) / 10);
    var pl = pillar(p.pillars.month.idx + (forward ? n + 1 : -(n + 1)));
    return { pillar: pl, tenGod: tenGod(p.dm, pl.stem), forward: forward, startAge: startAge, n: n, from: startAge + n * 10 };
  }

  /* ---------- attributes from the chart ---------- */
  function baziAttrs(p, ctx, gender) {
    var tg = tenGod(p.dm, ctx.pillar.stem), ts = STEMS[ctx.pillar.stem], br = BRANCHES[ctx.pillar.branch];
    var r = relation(p.dmEl, br.el); // today's branch seen from the day master
    var flavorEl = r === 3 ? child(br.el) : br.el; // if the branch controls me, eat the element between us
    var rs = relation(p.dmEl, ts.el); // today's stem seen from the day master
    var luckyEl = [child(p.dmEl), ts.el, child(p.dmEl), child(ts.el), p.dmEl][rs];
    var dec = decade(p, gender, ctx);
    return {
      system: 'bazi', tenGod: tg, styles: TEN[tg].styles.slice(), branchRel: r, stemRel: rs,
      flavorEl: flavorEl, flavor: BAZI_ATTR[flavorEl].flavor, temp: BAZI_ATTR[flavorEl].temp, color: BAZI_ATTR[flavorEl].color,
      luckyEl: luckyEl, luckyKey: luckyEl, luckyTag: BAZI_ATTR[luckyEl].color, luckyFlavor: BAZI_ATTR[luckyEl].flavor,
      decade: dec, chapterStyles: dec ? TEN[dec.tenGod].styles.slice() : []
    };
  }
  function westAttrs(p, ctx, ageYears) {
    var house = mod(ctx.moonSign - p.sunSign, 12) + 1, el = SIGNS[ctx.moonSign].el;
    var luckySign = house - 1; // the natural sign of the house the Moon is lighting up
    var yHouse = mod(ageYears, 12) + 1, ySign = mod(p.sunSign + ageYears, 12);
    return {
      system: 'west', house: house, styles: HOUSES[house].styles.slice(),
      flavorEl: el, flavor: WEST_ATTR[el].flavor, temp: WEST_ATTR[el].temp, color: WEST_ATTR[el].color,
      luckyEl: SIGNS[luckySign].el, luckyKey: 's' + luckySign, luckySign: luckySign, luckyTag: SIGNS[luckySign].color.tag, luckyFlavor: WEST_ATTR[SIGNS[luckySign].el].flavor,
      year: { house: yHouse, sign: ySign }, chapterStyles: HOUSES[yHouse].styles.slice()
    };
  }

  // Zodiac leads, five elements season it: the Moon's solar house says what kind of thing to do,
  // the day's element (seen from the day master) gives the lucky colour and the flavour.
  function mixAttrs(p, ctx, gender, ageYears) {
    var b = baziAttrs(p, ctx, gender), w = westAttrs(p, ctx, ageYears), o = {}, k;
    for (k in b) o[k] = b[k];
    o.system = 'mix'; o.house = w.house; o.year = w.year; o.styles = w.styles; o.elStyles = b.styles;
    o.chapterStyles = b.styles.concat(w.chapterStyles, b.chapterStyles);
    return o;
  }

  /* ---------- filters ---------- */
  var MEATS = ['pork', 'beef', 'chicken', 'fish', 'shellfish'];
  function hasAny(item, list) { for (var i = 0; i < list.length; i++) if (item.has.indexOf(list[i]) >= 0) return true; return false; }
  function blocked(item, R) {
    R = R || {};
    if (R.pork && hasAny(item, ['pork'])) return true;
    if (R.beef && hasAny(item, ['beef'])) return true;
    if ((R.vegetarian || R.vegan) && hasAny(item, MEATS)) return true;
    if (R.vegan && hasAny(item, ['egg', 'dairy'])) return true;
    if (R.seafood && hasAny(item, ['fish', 'shellfish'])) return true;
    if (R.nuts && hasAny(item, ['nuts', 'sesame'])) return true;
    if (R.gluten && hasAny(item, ['gluten'])) return true;
    if (R.dairy && hasAny(item, ['dairy'])) return true;
    if (R.spicy && (hasAny(item, ['spicy']) || item.flavor[0] === 'spicy')) return true;
    if (R.alcohol && hasAny(item, ['alcohol'])) return true;
    return false;
  }
  // Alcohol only in the evening or late, for adults 21+, never when the mood is low.
  function alcoholRule(ages, R, mood, part) {
    if (part !== 'dinner' && part !== 'late') return 'time';
    for (var i = 0; i < ages.length; i++) if (ages[i] < 21) return 'age';
    if (R && R.alcohol) return 'choice';
    if (mood === 'low') return 'mood';
    return null; // allowed
  }

  /* ---------- scoring ---------- */
  var TEMP_NEAR = { hot: 'warm', warm: 'hot', cool: 'cold', cold: 'cool' };
  function score(item, w) {
    var s = 0, i, n;
    if (w.el && (w.west ? item.wel : item.el) === w.el) s += (w.elW || 5);
    if (w.flavor && item.flavor.length) {
      var fw = w.flavorW || 5;
      if (item.flavor[0] === w.flavor) s += fw; else if (item.flavor.indexOf(w.flavor) > 0) s += fw * 0.6;
    }
    if (w.temp) { if (item.temp === w.temp) s += 1.5; else if (TEMP_NEAR[item.temp] === w.temp) s += 0.5; }
    if (w.color && item.color.indexOf(w.color) >= 0) s += (w.colorW || 1) * (item.color[0] === w.color ? 1 : 0.7);
    for (i = 0, n = 0; i < w.styles.length && n < 2; i++) if (item.styles.indexOf(w.styles[i]) >= 0) { s += 2; n++; }
    for (i = 0, n = 0; i < w.chapter.length && n < 2; i++) if (item.styles.indexOf(w.chapter[i]) >= 0) { s += 1; n++; }
    for (i = 0, n = 0; i < w.mood.length && n < 2; i++) if (item.styles.indexOf(w.mood[i]) >= 0) { s += 1.2; n++; }
    if (item.partner) s += 0.6;
    if (item.share) s += w.share || 0;
    if (w.cats) s += (w.cats[item.cat] || 0);
    if (w.boost) s += (w.boost[item.cat] || 0);
    return s;
  }
  // Take everything within `margin` of the top score, then let the day choose among them.
  // Still deterministic: the choice is a hash of person + date + slot.
  function best(list, w, seed, margin, must) {
    if (must) { var kept = list.filter(must); if (kept.length) list = kept; }
    if (!list.length) return null;
    var scored = list.map(function (it) { return { it: it, s: score(it, w) }; });
    var top = Math.max.apply(null, scored.map(function (x) { return x.s; }));
    var near = scored.filter(function (x) { return x.s >= top - margin; }).sort(function (a, b) { return a.it.id < b.it.id ? -1 : 1; });
    return near[hash(seed) % near.length].it;
  }
  function pickThree(pool, part, at, moodStyles, seed, opt) {
    var base = { styles: at.styles, chapter: at.chapterStyles || [], mood: moodStyles, west: at.system === 'west', share: opt.share };
    function w(extra) { var o = {}; for (var k in base) o[k] = base[k]; for (var j in extra) o[j] = extra[j]; return o; }
    var eatCats = EAT_BY_PART[part], drinkCats = {}, k;
    for (k in DRINK_BY_PART[part]) drinkCats[k] = DRINK_BY_PART[part][k];
    if (drinkCats.cocktail) drinkCats.cocktail = opt.cocktailW || 3;
    // each slot keeps its lever: the flavour for food, the lucky colour for the drink, the lucky element for the outing
    var eat = best(pool.filter(function (it) { return it.kind === 'eat' && it.cat in eatCats; }),
      w({ flavor: at.flavor, flavorW: 5, temp: at.temp, color: at.color, cats: eatCats }), seed + '|eat', 1.6,
      function (it) { return it.flavor.indexOf(at.flavor) >= 0; });
    var drink = best(pool.filter(function (it) { return it.kind === 'drink' && it.cat in drinkCats; }),
      w({ flavor: at.luckyFlavor, flavorW: 2.5, color: at.luckyTag, colorW: 4.5, cats: drinkCats }), seed + '|drink', 1.6,
      function (it) { return it.color.indexOf(at.luckyTag) >= 0; });
    var go = null;
    var mix = at.system === 'mix';
    if (opt.doPool) go = best(opt.doPool, w({ el: at.luckyEl, elW: mix ? 2 : 5, boost: opt.stayBoost ? { stay: opt.stayBoost } : null }), seed + '|do', 2.2,
      mix ? function (it) { return (it.kind === 'stay' && opt.stayBoost) || it.styles.some(function (s) { return at.styles.indexOf(s) >= 0; }); }
        : function (it) { return (at.system === 'west' ? it.wel : it.el) === at.luckyEl; });
    return { go: go, eat: eat, drink: drink };
  }

  /* ---------- the personal card ---------- */
  function drawCard(input, now) {
    var ctx = context(now || new Date());
    if (input.part && DAYPARTS[input.part]) ctx.part = input.part; // preview another time of day
    var p = person(input.y, input.m, input.d);
    var a = age(input.y, input.m, input.d, ctx);
    var at = input.system === 'west' ? westAttrs(p, ctx, Math.max(a, 0)) : input.system === 'mix' ? mixAttrs(p, ctx, input.gender, Math.max(a, 0)) : baziAttrs(p, ctx, input.gender);
    var mood = MOODS[input.mood] ? input.mood : 'calm';
    var R = input.restrictions || {};
    var noAlc = alcoholRule([a], R, mood, ctx.part);
    var venue = input.where === 'venue';
    var seed = [p.key, input.gender || '', ctx.key, ctx.part, at.system].join('|');
    var ok = function (it) { return it.parts.indexOf(ctx.part) >= 0 && !blocked(it, R) && !(noAlc && hasAny(it, ['alcohol'])); };
    var pool = (venue ? MENU : GEN).filter(ok);
    var doPool = null, stayBoost = 0;
    if (!venue) {
      var tiredOrLow = mood === 'low' || mood === 'tired';
      var wantQuiet = at.styles.indexOf('quiet') >= 0 || tiredOrLow;
      if (tiredOrLow) stayBoost = 3;
      doPool = DO.filter(function (it) {
        if (it.parts.indexOf(ctx.part) < 0) return false;
        if (it.bar && noAlc) return false;
        if (it.kind === 'stay' && !wantQuiet) return false;
        return true;
      });
    }
    var picks = pickThree(pool, ctx.part, at, MOODS[mood].styles, seed, { doPool: doPool, stayBoost: stayBoost, share: mood === 'celebrating' ? 0.5 : -1.5, cocktailW: { great: 5, celebrating: 5, restless: 5, calm: 3, tired: 1.5, low: 0 }[mood] });
    return { kind: 'solo', system: at.system, ctx: ctx, person: p, attrs: at, mood: mood, age: a, gender: input.gender || '', noAlcohol: noAlc, venue: venue, picks: picks, seed: seed };
  }

  /* ---------- the table card (group) ---------- */
  var WEST_CLASH = { 'fire|water': 1, 'water|fire': 1, 'earth|air': 1, 'air|earth': 1 };
  var WEST_FEED = { 'fire|air': 1, 'air|fire': 1, 'earth|water': 1, 'water|earth': 1 };
  var ROLE_OF_TEN = { zhengcai: 'wealth', piancai: 'wealth', shishen: 'output', shangguan: 'output', zhengguan: 'officer', qisha: 'officer', zhengyin: 'resource', pianyin: 'resource', bijian: 'peer', jiecai: 'peer' };
  function drawTable(input, now) {
    var ctx = context(now || new Date());
    if (input.part && DAYPARTS[input.part]) ctx.part = input.part;
    var west = input.system === 'west';
    var universe = west ? WEST_ELS : ELS, ATTR = west ? WEST_ATTR : BAZI_ATTR;
    var todayEl = west ? SIGNS[ctx.moonSign].el : STEMS[ctx.pillar.stem].el;
    var members = input.members.map(function (mb, i) {
      var p = person(mb.y, mb.m, mb.d), role;
      if (west) {
        var h = mod(ctx.moonSign - p.sunSign, 12) + 1;
        role = (h === 2 || h === 8) ? 'wealth' : (h === 1 || h === 5) ? 'output' : (h === 6 || h === 10) ? 'officer' : (h === 4 || h === 12) ? 'resource' : 'peer';
      } else role = ROLE_OF_TEN[tenGod(p.dm, ctx.pillar.stem)];
      return { name: (mb.name || '').trim() || String.fromCharCode(65 + i), person: p, el: west ? SIGNS[p.sunSign].el : p.dmEl, role: role, age: age(mb.y, mb.m, mb.d, ctx) };
    });
    var counts = {}; universe.forEach(function (e) { counts[e] = 0; });
    members.forEach(function (mb) { counts[mb.el]++; });
    var missing = universe.filter(function (e) { return counts[e] === 0; });
    var links = [], clash = null;
    for (var i = 0; i < members.length; i++) for (var j = i + 1; j < members.length; j++) {
      var a = members[i].el, b = members[j].el, type, mediator = null, from = i, to = j;
      if (a === b) type = 'same';
      else if (west) type = WEST_CLASH[a + '|' + b] ? 'clash' : WEST_FEED[a + '|' + b] ? 'feed' : 'neutral';
      else {
        var r = relation(a, b);
        if (r === 1) type = 'feed';
        else if (r === 4) { type = 'feed'; from = j; to = i; }
        else if (r === 2) { type = 'clash'; mediator = child(a); }
        else { type = 'clash'; from = j; to = i; mediator = child(b); }
      }
      var link = { from: from, to: to, type: type, mediator: mediator };
      links.push(link);
      if (type === 'clash' && !clash) clash = link;
    }
    var after = function (e) { return mod(universe.indexOf(e) - universe.indexOf(todayEl) - 1, universe.length); };
    var ordered = universe.slice().sort(function (x, y) { return after(x) - after(y); });
    var pickEl, why;
    if (clash && clash.mediator && counts[clash.mediator] === 0) { pickEl = clash.mediator; why = 'bridge'; }
    else if (missing.length) { pickEl = ordered.filter(function (e) { return counts[e] === 0; })[0]; why = 'missing'; }
    else { var min = Math.min.apply(null, universe.map(function (e) { return counts[e]; })); pickEl = ordered.filter(function (e) { return counts[e] === min; })[0]; why = 'thin'; }
    var peaceKeeper = null;
    if (clash && clash.mediator && counts[clash.mediator] > 0) members.forEach(function (mb, k) { if (peaceKeeper === null && mb.el === clash.mediator) peaceKeeper = k; });
    var tmood = TABLE_MOODS[input.mood] ? input.mood : 'catchup';
    var at = {
      system: west ? 'west' : 'bazi', styles: ['share'], chapterStyles: [],
      flavorEl: pickEl, flavor: ATTR[pickEl].flavor, temp: ATTR[pickEl].temp, color: ATTR[pickEl].color,
      luckyEl: pickEl, luckyKey: west ? 'w' + pickEl : pickEl, luckyTag: ATTR[pickEl].color, luckyFlavor: ATTR[pickEl].flavor
    };
    var R = input.restrictions || {};
    var noAlc = alcoholRule(members.map(function (mb) { return mb.age; }), R, null, ctx.part);
    var venue = input.where === 'venue';
    var seed = members.map(function (mb) { return mb.person.key; }).sort().join(',') + '|' + ctx.key + '|' + ctx.part + '|' + at.system;
    var ok = function (it) { return it.parts.indexOf(ctx.part) >= 0 && !blocked(it, R) && !(noAlc && hasAny(it, ['alcohol'])); };
    var doPool = venue ? null : DO.filter(function (it) { return it.parts.indexOf(ctx.part) >= 0 && it.kind === 'do' && !(it.bar && noAlc); });
    var picks = pickThree((venue ? MENU : GEN).filter(ok), ctx.part, at, TABLE_MOODS[tmood].styles, seed, { doPool: doPool, share: 2, cocktailW: 5 });
    return {
      kind: 'table', system: at.system, ctx: ctx, members: members, counts: counts, missing: missing, links: links, clash: clash,
      peaceKeeper: peaceKeeper, todayEl: todayEl, pickEl: pickEl, why: why, attrs: at, mood: tmood, noAlcohol: noAlc, picks: picks, seed: seed, venue: venue
    };
  }

  /* ---------- words ---------- */
  var NUM_EN = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
  var NUM_ZH = ['零', '一', '两', '三', '四', '五', '六', '七', '八'];
  var ORD = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function pillarZh(p) { return STEMS[p.stem].zh + BRANCHES[p.branch].zh; }
  function dateWords(ctx, zh) {
    return zh ? ctx.y + ' 年 ' + ctx.m + ' 月 ' + ctx.d + ' 日 · ' + DAYPARTS[ctx.part].zh : MONTHS[ctx.m - 1] + ' ' + ctx.d + ', ' + ctx.y + ' · ' + DAYPARTS[ctx.part].en;
  }
  function slotWords(card, zh) {
    var part = card.ctx.part, pk = card.picks, rows = [], night = part === 'dinner' || part === 'late', table = card.kind === 'table';
    var goL = table ? (zh ? '这一桌去' : 'Go, all of you') : night ? (zh ? '今晚去' : 'Tonight, go') : (zh ? '今天去' : 'Today, go');
    var eatL = { morning: ['Eat', '早上吃'], lunch: ['Eat', '中午吃'], afternoon: ['Snack', '下午吃'], dinner: ['Eat', '晚上吃'], late: ['Late bite', '夜宵'] }[part];
    var drL = table ? ['This round', '这一轮喝'] : ['Drink', '喝'];
    function row(key, label, it) { if (it) rows.push({ key: key, label: label, title: zh ? it.zh : it.en, note: zh ? it.nZh : it.nEn, item: it }); }
    if (pk.go) row('go', pk.go.kind === 'stay' ? (zh ? '今晚' : 'Tonight') : goL, pk.go);
    if (part === 'late') { row('drink', zh ? drL[1] : drL[0], pk.drink); row('eat', zh ? eatL[1] : eatL[0], pk.eat); }
    else { row('eat', zh ? eatL[1] : eatL[0], pk.eat); row('drink', zh ? drL[1] : drL[0], pk.drink); }
    return rows;
  }
  function luckyWords(card, zh) {
    var at = card.attrs, out = {};
    if (card.system === 'bazi' || card.system === 'mix') {
      var L = BAZI_LUCKY[at.luckyEl];
      out.name = zh ? L.zh : L.en; out.el = zh ? EL_ZH[at.luckyEl] : EL_EN[at.luckyEl];
      if (card.kind === 'table') { out.why = ''; return out; }
      var dm = STEMS[card.person.dm], ts = STEMS[card.ctx.pillar.stem], X = zh ? EL_ZH[ts.el] : EL_EN[ts.el], Lz = out.el, Dz = zh ? EL_ZH[dm.el] : EL_EN[dm.el];
      out.why = zh ? [
        '今天的' + X + '和你同气，用' + Lz + '把它泄出去。', '你生今天的' + X + '，顺着它走。', '你克今天的' + X + '，用' + Lz + '通关。',
        '今天的' + X + '克你，用' + Lz + '化解。', '今天的' + X + '生你，穿自己的本色。'
      ][at.stemRel] : [
        'Today doubles your ' + Dz + '. ' + Lz + ' lets it flow out.', 'Your ' + Dz + ' feeds today’s ' + X + '. Go with it.',
        'You press on today’s ' + X + '. ' + Lz + ' turns the push into a gift.', 'Today’s ' + X + ' presses on you. ' + Lz + ' stands between.',
        'Today’s ' + X + ' feeds you. Wear your own color.'
      ][at.stemRel];
    } else if (card.kind === 'table') {
      out.name = zh ? EL_ZH[at.luckyEl] + '象' : EL_EN[at.luckyEl]; out.el = out.name; out.why = '';
    } else {
      var sg = SIGNS[at.luckySign];
      out.name = zh ? sg.color.zh : sg.color.en; out.el = zh ? sg.zh : sg.en;
      out.why = zh ? '第 ' + at.house + ' 宫是' + sg.zh + '的本宫，今天用它的颜色。' : 'The ' + ORD[at.house] + ' house belongs to ' + sg.en + '. Today you borrow its color.';
    }
    return out;
  }
  // Why this flavour: today's branch seen from the day master.
  function flavorWhy(card, zh) {
    var at = card.attrs, dm = STEMS[card.person.dm], tb = BRANCHES[card.ctx.pillar.branch], fl = FLAVOR[at.flavor], tp = TEMP[at.temp];
    if (zh) {
      var tail = '吃' + fl.zh + '的，' + tp.zh + '的。', B = tb.zh + EL_ZH[tb.el];
      return [B + '是你的根，顺着本味走：' + tail, '你生' + B + '，气往外走，顺势' + tail, B + '是你的财，把它的味道拿下：' + tail,
        B + '克你，用' + EL_ZH[at.flavorEl] + '通关：' + tail, B + '生你，接它给的：' + tail][at.branchRel];
    }
    var t2 = fl.en + ', ' + tp.en + '.', Be = 'The ' + tb.en + ' branch';
    return [Be + ' is ' + EL_EN[tb.el] + ', your home ground: eat your own flavor, ' + t2,
      'Your ' + EL_EN[dm.el] + ' pours into the ' + tb.en + ' branch: eat something ' + t2,
      'You hold the ' + tb.en + ' branch in hand: claim its flavor, ' + t2,
      Be + ' pushes against you and ' + EL_EN[at.flavorEl] + ' makes the peace: eat ' + t2,
      Be + ' feeds your ' + EL_EN[dm.el] + ': take what it gives, ' + t2][at.branchRel];
  }
  function words(card, lang) {
    var zh = lang === 'zh', at = card.attrs, ctx = card.ctx, out = {};
    if (card.kind === 'table') return tableWords(card, lang);
    var p = card.person;
    if (card.system === 'bazi') {
      var dm = STEMS[p.dm], mb = BRANCHES[p.pillars.month.branch], tb = BRANCHES[ctx.pillar.branch], ts = STEMS[ctx.pillar.stem], tg = TEN[at.tenGod];
      out.identity = zh ? dm.zh + EL_ZH[dm.el] + '日主 · 生于' + mb.zh + '月' : (dm.yang ? 'Yang ' : 'Yin ') + EL_EN[dm.el] + ' day master ' + dm.zh + ' · ' + mb.en + ' month';
      if (at.decade) { var dg = TEN[at.decade.tenGod]; out.chapter = zh ? pillarZh(at.decade.pillar) + '大运 · ' + dg.zh + ' · ' + dg.dZh : pillarZh(at.decade.pillar) + ' decade · ' + dg.en + ' · ' + dg.dEn; }
      else out.chapter = '';
      out.today = zh ? pillarZh(ctx.pillar) + '日 · ' + tg.zh : pillarZh(ctx.pillar) + ' · ' + EL_EN[ts.el] + ' ' + tb.en + ' day · ' + tg.en;
      out.because = (zh ? tg.sZh : tg.sEn) + (zh ? '' : ' ') + flavorWhy(card, zh);
    } else if (card.system === 'mix') {
      var sunS = SIGNS[p.sunSign], mS = SIGNS[ctx.moonSign], hS = HOUSES[at.house], yS = SIGNS[at.year.sign], dmS = STEMS[p.dm], tgS = TEN[at.tenGod];
      out.identity = zh ? '太阳' + sunS.zh + ' · ' + dmS.zh + EL_ZH[dmS.el] + '日主' : sunS.en + ' Sun · ' + (dmS.yang ? 'Yang ' : 'Yin ') + EL_EN[dmS.el] + ' day master';
      out.chapter = zh ? yS.zh + '小限年 · ' + HOUSES[at.year.house].yZh : yS.en + ' profection year · ' + HOUSES[at.year.house].yEn;
      if (at.decade) { var dG = TEN[at.decade.tenGod]; out.decade = zh ? pillarZh(at.decade.pillar) + '大运 · ' + dG.dZh : pillarZh(at.decade.pillar) + ' decade · ' + dG.dEn; } else out.decade = '';
      out.today = zh ? '月亮' + mS.zh + ' · ' + PHASES[ctx.phase].zh + ' · 你的第 ' + at.house + ' 宫' : 'Moon in ' + mS.en + ' · ' + PHASES[ctx.phase].en + ' · your ' + ORD[at.house] + ' house';
      out.todayEl = zh ? pillarZh(ctx.pillar) + '日 · ' + tgS.zh : pillarZh(ctx.pillar) + ' day · ' + tgS.en;
      out.because = zh ? hS.zh : hS.en;
      out.reasons = { go: out.because, eat: flavorWhy(card, zh), drink: '' };
    } else {
      var sun = SIGNS[p.sunSign], ms = SIGNS[ctx.moonSign], ph = PHASES[ctx.phase], hs = HOUSES[at.house], ys = SIGNS[at.year.sign];
      out.identity = zh ? '太阳' + sun.zh + (p.moonSign !== null ? ' · 月亮' + SIGNS[p.moonSign].zh : '') : sun.en + ' Sun' + (p.moonSign !== null ? ' · ' + SIGNS[p.moonSign].en + ' Moon' : '');
      out.chapter = zh ? ys.zh + '小限年 · ' + ys.rulerZh + '主事 · ' + HOUSES[at.year.house].yZh : ys.en + ' profection year · ' + ys.ruler + ' rules it · ' + HOUSES[at.year.house].yEn;
      out.today = zh ? '月亮' + ms.zh + ' · ' + ph.zh + ' · 你的第 ' + at.house + ' 宫' : 'Moon in ' + ms.en + ' · ' + ph.en + ' · your ' + ORD[at.house] + ' house';
      var f2 = FLAVOR[at.flavor], t3 = TEMP[at.temp];
      out.because = zh ? hs.zh + ms.zh + '是' + EL_ZH[ms.el] + '象星座：吃' + f2.zh + '的，' + t3.zh + '的。'
        : hs.en + ' ' + ms.en + ' is ' + (ms.el === 'air' || ms.el === 'earth' ? 'an ' : 'a ') + ms.el + ' sign: eat ' + f2.en + ', ' + t3.en + '.';
    }
    out.rows = slotWords(card, zh);
    out.lucky = luckyWords(card, zh);
    out.luckyLabel = zh ? '今日幸运色' : 'Lucky color today';
    if (out.reasons) out.reasons.drink = zh ? '喝今天的幸运色' + out.lucky.name + '。' + out.lucky.why : 'Drink today’s lucky color, ' + out.lucky.name + '. ' + out.lucky.why;
    var pt = card.picks.drink && card.picks.drink.partner || card.picks.eat && card.picks.eat.partner;
    out.partner = pt ? (zh ? '含合作推荐 · 示例' : 'Includes a partner pick · demo') : '';
    out.footer = card.venue ? VENUE.en + (zh ? ' · ' + VENUE.noteZh : ' · ' + VENUE.noteEn) : '';
    out.brand = zh ? '今日签' : "Today's Sign";
    out.allergy = zh ? '过敏请和店员确认' : 'Allergies? Check with staff.';
    out.noAlcohol = card.noAlcohol === 'age' ? (zh ? '未满 21 岁，不出酒' : 'Under 21: no alcohol on this card') : card.noAlcohol === 'mood' ? (zh ? '心情低落的日子不出酒' : 'Low days get no alcohol') : '';
    out.date = dateWords(ctx, zh);
    return out;
  }
  function composition(card, zh) { // "two Waters, one Fire and one Wood"
    var parts = [], universe = card.system === 'west' ? WEST_ELS : ELS;
    universe.forEach(function (e) { var c = card.counts[e]; if (c > 0) parts.push(zh ? NUM_ZH[c] + EL_ZH[e] : NUM_EN[c] + ' ' + EL_EN[e] + (c > 1 ? 's' : '')); });
    if (zh) return parts.join('');
    return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0];
  }
  var ROLES = {
    wealth: { en: 'buys the first round', zh: '请第一轮' }, output: { en: 'orders for the table', zh: '负责点菜' },
    officer: { en: 'picks the next stop', zh: '定下一站' }, resource: { en: 'gets everyone home', zh: '送大家回家' }, peer: { en: 'makes the toast', zh: '负责举杯' }
  };
  var ROLES_SPARE = [
    { en: 'takes the photos', zh: '负责拍照' }, { en: 'saves the seats', zh: '负责占座' }, { en: 'orders dessert', zh: '负责点甜品' },
    { en: 'watches the clock', zh: '负责看时间' }, { en: 'chooses the music', zh: '负责选歌' }, { en: 'tells the story', zh: '负责讲故事' }
  ];
  function tableWords(card, lang) {
    var zh = lang === 'zh', ctx = card.ctx, out = {}, west = card.system === 'west';
    var el = card.pickEl, ATTR = west ? WEST_ATTR : BAZI_ATTR, fl = FLAVOR[ATTR[el].flavor], tp = TEMP[ATTR[el].temp];
    out.identity = zh ? '这一桌：' + composition(card, zh) : 'This table: ' + composition(card, zh);
    out.chapter = '';
    out.today = west ? (zh ? '月亮' + SIGNS[ctx.moonSign].zh + ' · ' + PHASES[ctx.phase].zh : 'Moon in ' + SIGNS[ctx.moonSign].en + ' · ' + PHASES[ctx.phase].en)
      : (zh ? pillarZh(ctx.pillar) + '日 · ' + EL_ZH[card.todayEl] + '当值' : pillarZh(ctx.pillar) + ' · ' + EL_EN[card.todayEl] + ' ' + BRANCHES[ctx.pillar.branch].en + ' day');
    var s1, E = zh ? EL_ZH[el] : EL_EN[el];
    if (card.why === 'bridge') {
      var c = card.clash, A1 = card.members[c.from], B1 = card.members[c.to];
      s1 = zh ? A1.name + '的' + EL_ZH[A1.el] + '克' + B1.name + '的' + EL_ZH[B1.el] + '，桌上没有' + E + '来通关。今晚补' + E + '：' + fl.zh + '的，' + tp.zh + '的。'
        : A1.name + '’s ' + EL_EN[A1.el] + ' pushes on ' + B1.name + '’s ' + EL_EN[B1.el] + ', and nobody brought ' + E + ' to stand between them. Tonight, add ' + E + ': ' + fl.en + ', ' + tp.en + '.';
    } else if (card.why === 'missing') {
      s1 = zh ? '这一桌独缺' + E + '。今天把它补上：' + fl.zh + '的，' + tp.zh + '的。' : 'Nobody at this table brought ' + E + '. Add it today: ' + fl.en + ', ' + tp.en + '.';
    } else {
      s1 = zh ? (west ? '四象' : '五行') + '都到齐了，少见。' + E + '最薄，今天多给它一点：' + fl.zh + '的，' + tp.zh + '的。'
        : 'Every element is at this table, which is rare. ' + E + ' is thinnest, so feed it: ' + fl.en + ', ' + tp.en + '.';
    }
    var s2 = '';
    if (card.clash && card.why !== 'bridge') {
      var c2 = card.clash, A2 = card.members[c2.from], B2 = card.members[c2.to];
      if (card.peaceKeeper !== null) s2 = zh ? A2.name + '和' + B2.name + '会为去哪吵起来，让' + card.members[card.peaceKeeper].name + '定。' : A2.name + ' and ' + B2.name + ' will argue about where to go. Let ' + card.members[card.peaceKeeper].name + ' decide.';
      else s2 = zh ? A2.name + '和' + B2.name + '今天别坐对面。' : A2.name + ' and ' + B2.name + ' should not sit across from each other.';
    } else if (!card.clash) s2 = zh ? '这桌没有相克，谁定都行。' : 'No clashes at this table: anyone can decide.';
    out.because = s1 + (s2 ? (zh ? '' : ' ') + s2 : '');
    out.rows = slotWords(card, zh);
    out.lucky = luckyWords(card, zh);
    out.luckyLabel = zh ? '这一桌今天的颜色' : 'This table’s color today';
    var usedRole = {}, spare = 0;
    out.roles = card.members.map(function (mb) {
      var r = ROLES[mb.role];
      if (usedRole[mb.role]) { r = ROLES_SPARE[spare % ROLES_SPARE.length]; spare++; }
      usedRole[mb.role] = 1;
      return { name: mb.name, el: mb.el, text: zh ? r.zh : r.en };
    });
    out.partner = '';
    out.footer = card.venue ? VENUE.en + (zh ? ' · ' + VENUE.noteZh : ' · ' + VENUE.noteEn) : '';
    out.brand = zh ? '今日签' : "Today's Sign";
    out.allergy = zh ? '过敏请和店员确认' : 'Allergies? Check with staff.';
    out.noAlcohol = card.noAlcohol === 'age' ? (zh ? '桌上有人未满 21 岁，这一轮不出酒' : 'Someone here is under 21: no alcohol this round') : '';
    out.date = dateWords(ctx, zh);
    return out;
  }

  var api = {
    ELS: ELS, EL_ZH: EL_ZH, EL_EN: EL_EN, STEMS: STEMS, BRANCHES: BRANCHES, SIGNS: SIGNS, PHASES: PHASES, TEN: TEN, HOUSES: HOUSES,
    MOODS: MOODS, TABLE_MOODS: TABLE_MOODS, RESTRICTIONS: RESTRICTIONS, DAYPARTS: DAYPARTS, MENU: MENU, GEN: GEN, DO: DO, VENUE: VENUE,
    BAZI_ATTR: BAZI_ATTR, WEST_ATTR: WEST_ATTR, WEST_ELS: WEST_ELS, BAZI_LUCKY: BAZI_LUCKY,
    jdn: jdn, sunLon: sunLon, moonLon: moonLon, termCrossing: termCrossing, dayPillar: dayPillar, natalPillars: natalPillars, tenGod: tenGod,
    PLANETS: PLANETS, PLANET_ZH: PLANET_ZH, PLANET_EN: PLANET_EN, planetLon: planetLon, planets: planets, ASPECTS: ASPECTS, PLANET_SAYS: PLANET_SAYS, skyAspects: skyAspects, aspectOfDay: aspectOfDay, aspectWords: aspectWords, pillarsAt: pillarsAt, luck: luck, yearPillar: yearPillar, pillar: pillar,
    context: context, person: person, decade: decade, FLAVOR: FLAVOR, blocked: blocked, alcoholRule: alcoholRule, drawCard: drawCard, drawTable: drawTable,
    words: words, hash: hash, frac: frac, relation: relation, pillarZh: pillarZh, mod: mod
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TSEngine = api;
})(typeof window !== 'undefined' ? window : this);
