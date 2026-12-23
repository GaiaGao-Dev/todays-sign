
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
  // Whole-sign houses, counted from the sign that was rising, or from the natal Sun sign where the hour is not known (person().houseSign).
  // Used for today's Moon and for the profection year.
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
  function person(y, m, d, natal, asc) { // asc: the longitude that was rising, where the hour and the place of birth are known ([stream:rising])
    var j = jdn(y, m, d), np = natalPillars(y, m, d), up = typeof asc === 'number' && isFinite(asc) ? mod(asc, 360) : null;
    // Use the same birth instant as the wheel, including a possible Sun sign change that day.
    var birthSun = natal && natal.find(function (b) { return b.name === 'sun'; });
    var birthMoon = natal && natal.find(function (b) { return b.name === 'moon'; });
    var sl = birthSun ? birthSun.lon : sunLon(j), ml = birthMoon ? birthMoon.lon : moonLon(j);
    var s0 = Math.floor(moonLon(j - 0.5) / 30), s1 = Math.floor(moonLon(j + 0.5) / 30);
    var counts = { wood: 0, fire: 0, earth: 0, metal: 0, water: 0 };
    [np.year, np.month, np.day].forEach(function (p) { counts[STEMS[p.stem].el]++; counts[BRANCHES[p.branch].el]++; });
    return {
      y: y, m: m, d: d, key: dateKey(y, m, d), jd: j, pillars: np, dm: np.day.stem, dmEl: STEMS[np.day.stem].el, counts: counts,
      lacking: ELS.filter(function (e) { return counts[e] === 0; }),
      sunLon: sl, sunSign: Math.floor(sl / 30), moonLon: ml, moonSign: s0 === s1 ? Math.floor(ml / 30) : null,
      ascLon: up, houseSign: Math.floor((up === null ? sl : up) / 30) // houseSign: the sign the twelve houses are counted from: the one that was rising; the Sun's own where the hour is not known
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
    var house = mod(ctx.moonSign - p.houseSign, 12) + 1, el = SIGNS[ctx.moonSign].el;
    var luckySign = house - 1; // the natural sign of the house the Moon is lighting up
    var yHouse = mod(ageYears, 12) + 1, ySign = mod(p.houseSign + ageYears, 12);
    return {
      system: 'west', house: house, styles: HOUSES[house].styles.slice(),
      flavorEl: el, flavor: WEST_ATTR[el].flavor, temp: WEST_ATTR[el].temp, color: WEST_ATTR[el].color,
      luckyEl: SIGNS[luckySign].el, luckyKey: 's' + luckySign, luckySign: luckySign, luckyTag: SIGNS[luckySign].color.tag, luckyFlavor: WEST_ATTR[SIGNS[luckySign].el].flavor,
      year: { house: yHouse, sign: ySign }, chapterStyles: HOUSES[yHouse].styles.slice()
    };
  }

  // Zodiac leads, five elements season it: the house the Moon is in says what kind of thing to do,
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
    if (w.taste) return tasteOf(item, w).total; /* the personal card: sixty for what they said, forty for the chart ([stream:energy]). What follows is the older sum, which the card for a table still goes by */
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
    var base = { styles: at.styles, chapter: at.chapterStyles || [], mood: moodStyles, west: at.system === 'west', share: opt.share, taste: opt.taste, energy: opt.energy, lean: opt.lean };
    function w(extra) { var o = {}; for (var k in base) o[k] = base[k]; for (var j in extra) o[j] = extra[j]; return o; }
    var eatCats = EAT_BY_PART[part], drinkCats = {}, k;
    for (k in DRINK_BY_PART[part]) drinkCats[k] = DRINK_BY_PART[part][k];
    if (drinkCats.cocktail) drinkCats.cocktail = opt.cocktailW || 3;
    // each slot keeps its lever: the flavour for food, the lucky colour for the drink, the lucky element for the outing.
    // On the personal card (opt.taste) the lever is weighed with everything else and is not a gate; the card for a table still lets through only what carries it.
    var gate = !opt.taste, mix = at.system === 'mix';
    var wEat = w({ flavor: at.flavor, flavorW: 5, temp: at.temp, color: at.color, cats: eatCats });
    var eat = best(pool.filter(function (it) { return it.kind === 'eat' && it.cat in eatCats; }), wEat, seed + '|eat', gate ? 1.6 : MARGIN.eat,
      gate && function (it) { return it.flavor.indexOf(at.flavor) >= 0; });
    var wDrink = w({ flavor: at.luckyFlavor, flavorW: 2.5, color: at.luckyTag, colorW: 4.5, cats: drinkCats });
    var drink = best(pool.filter(function (it) { return it.kind === 'drink' && it.cat in drinkCats; }), wDrink, seed + '|drink', gate ? 1.6 : MARGIN.drink,
      gate && function (it) { return it.color.indexOf(at.luckyTag) >= 0; });
    var go = null, wGo = w({ el: at.luckyEl, elW: mix ? 2 : 5, boost: opt.stayBoost ? { stay: opt.stayBoost } : null });
    if (opt.doPool) go = best(opt.doPool, wGo, seed + '|do', gate ? 2.2 : MARGIN.go,
      gate && function (it) { return (at.system === 'west' ? it.wel : it.el) === at.luckyEl; });
    if (opt.lead) { opt.lead.go = go ? leadOf(go, wGo) : null; opt.lead.eat = eat ? leadOf(eat, wEat) : null; opt.lead.drink = drink ? leadOf(drink, wDrink) : null; } // which had most say in each pick
    return { go: go, eat: eat, drink: drink };
  }

  /* ---------- the personal card ---------- */
  function drawCard(input, now) {
    var ctx = context(now || new Date());
    if (input.part && DAYPARTS[input.part]) ctx.part = input.part; // preview another time of day
    var p = person(input.y, input.m, input.d, input.natal, input.asc);
    var a = age(input.y, input.m, input.d, ctx);
    var at = input.system === 'west' ? westAttrs(p, ctx, Math.max(a, 0)) : input.system === 'mix' ? mixAttrs(p, ctx, input.gender, Math.max(a, 0)) : baziAttrs(p, ctx, input.gender);
    var mood = MOODS[input.mood] ? input.mood : 'calm';
    var R = input.restrictions || {};
    var noAlc = alcoholRule([a], R, mood, ctx.part);
    var venue = input.where === 'venue';
    var seed = [p.key, input.gender || '', ctx.key, ctx.part, at.system].join('|');
    var ok = function (it) { return it.parts.indexOf(ctx.part) >= 0 && !blocked(it, R) && !(noAlc && hasAny(it, ['alcohol'])) && (venue || shown(input.have, it)); };
    var pool = (venue ? MENU : GEN).filter(ok);
    var doPool = null, stayBoost = 0;
    if (!venue) {
      var tiredOrLow = mood === 'low' || mood === 'tired';
      var wantQuiet = at.styles.indexOf('quiet') >= 0 || tiredOrLow;
      if (tiredOrLow) stayBoost = 3;
      doPool = DO.filter(function (it) {
        if (it.parts.indexOf(ctx.part) < 0 || !shown(input.have, it)) return false;
        if (it.bar && noAlc) return false;
        if (it.kind === 'stay' && !wantQuiet) return false;
        return true;
      });
    }
    var e = energyOf(input.energy), few = energyOutings(e, ctx.part, doPool), lead = {}; /* what they have left ([stream:energy]): null when they were not asked; with little left, only the outings there is energy for */
    var picks = pickThree(pool, ctx.part, at, MOODS[mood].styles, seed, { doPool: few.pool, stayBoost: stayBoost, share: mood === 'celebrating' ? 0.5 : -1.5, cocktailW: { great: 5, celebrating: 5, restless: 5, calm: 3, tired: 1.5, low: 0 }[mood], taste: true, energy: e, lean: leanOfDay(p, ctx, input.natal), lead: lead });
    return { kind: 'solo', system: at.system, ctx: ctx, person: p, attrs: at, mood: mood, age: a, gender: input.gender || '', noAlcohol: noAlc, venue: venue, picks: picks, seed: seed, energy: e, stayIn: !!(picks.go && few.stayIn), near: !!(picks.go && few.near), lead: lead };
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
        var h = mod(ctx.moonSign - p.houseSign, 12) + 1;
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
    var ok = function (it) { return it.parts.indexOf(ctx.part) >= 0 && !blocked(it, R) && !(noAlc && hasAny(it, ['alcohol'])) && (venue || shown(input.have, it)); };
    var doPool = venue ? null : DO.filter(function (it) { return it.parts.indexOf(ctx.part) >= 0 && it.kind === 'do' && !(it.bar && noAlc) && shown(input.have, it); });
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
    if (pk.go) row('go', pk.go.kind === 'stay' ? (night ? (zh ? '今晚' : 'Tonight') : (zh ? '今天' : 'Today')) : goL, pk.go); /* with nothing left in them, staying in is said by day too */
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
      var sunS = SIGNS[p.sunSign], mS = SIGNS[ctx.moonSign], hS = houseSays(p, at.house), yS = SIGNS[at.year.sign], dmS = STEMS[p.dm], tgS = TEN[at.tenGod];
      out.identity = zh ? '太阳' + sunS.zh + ' · ' + dmS.zh + EL_ZH[dmS.el] + '日主' : sunS.en + ' Sun · ' + (dmS.yang ? 'Yang ' : 'Yin ') + EL_EN[dmS.el] + ' day master';
      out.chapter = zh ? yS.zh + '小限年 · ' + HOUSES[at.year.house].yZh : yS.en + ' profection year · ' + HOUSES[at.year.house].yEn;
      if (at.decade) { var dG = TEN[at.decade.tenGod]; out.decade = zh ? pillarZh(at.decade.pillar) + '大运 · ' + dG.dZh : pillarZh(at.decade.pillar) + ' decade · ' + dG.dEn; } else out.decade = '';
      out.today = zh ? '月亮' + mS.zh + ' · ' + PHASES[ctx.phase].zh + ' · 你的第 ' + at.house + ' 宫' : 'Moon in ' + mS.en + ' · ' + PHASES[ctx.phase].en + ' · your ' + ORD[at.house] + ' house';
      out.todayEl = zh ? pillarZh(ctx.pillar) + '日 · ' + tgS.zh : pillarZh(ctx.pillar) + ' day · ' + tgS.en;
      out.because = zh ? hS.zh : hS.en;
      out.reasons = { go: out.because, eat: flavorWhy(card, zh), drink: '' };
    } else {
      var sun = SIGNS[p.sunSign], ms = SIGNS[ctx.moonSign], ph = PHASES[ctx.phase], hs = houseSays(p, at.house), ys = SIGNS[at.year.sign];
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
    if (out.reasons && card.lead) out.reasons = heardReasons(card, zh, out.reasons); /* a reason claims the chart only where the chart had most say and the pick carries it ([stream:energy]) */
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

  /* ---------- the firefly bead on the rim of the chart: what it says in each of the twelve houses ----------
     The houses are counted from the sign that was rising at the person's birth, or from their Sun sign where the hour is not known (whole signs).
     In each house it says four plain things, in this order: which house this is and what it keeps; who is there and for how long; how
     today's Moon sits for it; and one small thing to do about that. Nothing is composed at run time beyond putting a name into a sentence: every
     sentence is in the tables below and is chosen by what the sky really holds. On a low day it takes the gentler line, and where today is hard on a house it only says to leave it. */
  var BEAD_NUM_ZH = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'], BEAD_NUM_EN = ['', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];
  var BEAD_BODIES = ['moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  // what the house keeps (as a heading), then the word for it inside a sentence
  var BEAD_HOUSE = [null,
    ['yourself', '管你自己', 'you', '你自己'], ['money and taste', '管钱和吃穿', 'money', '钱'], ['talk and messages', '管说话和消息', 'talk', '说话'], ['home', '管家里', 'home', '家里'],
    ['play and romance', '管玩和恋爱', 'play and romance', '玩和恋爱'], ['chores', '管日常琐事', 'chores', '琐事'], ['the people close to you', '管身边的人', 'the people close to you', '身边的人'], ['debts and secrets', '管欠的账和秘密', 'debts and secrets', '欠的账和秘密'],
    ['travel and study', '管出门和学习', 'travel and study', '出门和学习'], ['work and name', '管事业和名声', 'work', '工作'], ['friends and crowds', '管朋友和圈子', 'friends', '朋友'], ['time alone', '管独处和休息', 'time alone', '独处']];
  // what it means that this body is here: {T} is the house's word
  var BEAD_MEAN = {
    moon: ['So your mind is probably on {T} today.', '所以你今天心思八成都在{T}这块。'],
    sun: ['Meaning: this month is mostly about {T}.', '意思是：这个月的重点是{T}。'],
    mercury: ['Meaning: lots of news about {T}. Talk, ask.', '意思是：{T}这块最近消息多，多说多问。'],
    mercuryR: ['It is walking backward today: words about {T} go astray.', '它今天还在倒着走，{T}这块的话容易传岔。'],
    venus: ['Meaning: things go easy and sweet around {T}.', '意思是：{T}这块最近顺，有甜头。'],
    mars: ['Meaning: things run hot around {T}. Easy to fight.', '意思是：{T}这块最近急，容易吵。'],
    jupiter: ['Meaning: a lucky year for {T}.', '意思是：{T}这块这一年运气好。'],
    saturn: ['Meaning: a couple of years of real work on {T}.', '意思是：{T}这块这两三年得认真熬。'],
    uranus: ['Meaning: some years of surprises around {T}.', '意思是：{T}这块这几年常出意外。'],
    neptune: ['Meaning: some years of fog around {T}.', '意思是：{T}这块这些年容易看不清。'],
    pluto: ['Meaning: years of slow rebuilding around {T}.', '意思是：{T}这块这些年在大换血。'],
    empty: ['Meaning: nothing stirring around {T} today.', '意思是：{T}这块今天没动静。']
  };
  // its own line, last. Where the Moon is, the line belongs to the house; elsewhere to whoever speaks for the house
  // The bead is the person's own day master: the stem of the day they were born on, which in the four pillars is "I". Ten stems, ten lights; this is what it says of itself.
  var BEAD_SELF = [
    ['I am you: jia wood. A tree. Up, and no turning.', '我就是你：甲木，一棵树。往上长，不拐弯。'],
    ['I am you: yi wood. A vine. I find a way round.', '我就是你：乙木，一根藤。绕得过去就不硬碰。'],
    ['I am you: bing fire. The sun. Hard to overlook.', '我就是你：丙火，太阳。想不被看见都难。'],
    ['I am you: ding fire. A candle. Small, and still lit.', '我就是你：丁火，一点烛火。小，但是不灭。'],
    ['I am you: wu earth. A mountain. I move for no one.', '我就是你：戊土，一座山。谁来也不挪。'],
    ['I am you: ji earth. A field. Things grow on me.', '我就是你：己土，一块田。什么都能在我这儿长。'],
    ['I am you: geng metal. A blade. Cut first, ask after.', '我就是你：庚金，一把刀。先砍了再说。'],
    ['I am you: xin metal. A pearl. I took a long time.', '我就是你：辛金，一颗珠。磨了很久才成这样。'],
    ['I am you: ren water. The sea. I take it all in.', '我就是你：壬水，一片海。什么都装得下。'],
    ['I am you: gui water. Dew. Small, and I get in everywhere.', '我就是你：癸水，一滴露。小，但是哪儿都渗得进去。']];
  var BEAD_MOON = [null, // where the Moon is, the Moon herself speaks: an elder sister, a mother; she is gentle and she says a great deal
    ['Look after yourself first today. The rest can wait.', '今天先顾好你自己，别的都可以等。'],
    ['Eat what you like. Money spent on yourself is not wasted.', '想吃的就去吃。今天花在自己身上的，不算乱花。'],
    ['Say it slowly. I am listening.', '想说的话慢慢说，我听着呢。'],
    ['Come home early today. The light will be on.', '今天早点回家，灯给你留着。'],
    ['Go and play, and enjoy it. You owe no one an account.', '去玩吧，玩得开心一点，不用跟谁交代。'],
    ['One thing at a time. Each one done is one done well.', '事情一件一件来，做完一件就算一件。'],
    ['Do not eat alone today. Sit across from someone you like.', '今天别一个人吃饭，好不好？找个喜欢的人坐对面。'],
    ['What weighs on you: set a little of it down today.', '心里压着的事，今天可以放下一点点。'],
    ['Go as far as you like. Only remember the way back.', '走远一点也没关系，记得回来的路就好。'],
    ['You have done well already. Nothing to prove today.', '你已经做得很好了，今天不用再证明什么。'],
    ['Go and see your friends. They have been thinking of you too.', '去见见朋友吧，他们也在想你。'],
    ['You need see no one today. Rest.', '今天谁也不用见。好好歇着。']];
  var BEAD_RIDER = {
    sun: ['No dodging it. Accept.', '躲不掉，认了吧。'], mercury: ['Say it plainly. Don’t make them guess.', '有话直说，别让人猜。'], mercuryR: ['Read it once more before you send.', '消息发出去之前，多看一遍昂。'],
    venus: ['Take the sweet thing. Don’t be polite.', '有甜头就吃，别装客气。'], mars: ['Skip one fight. I’m asking nicely.', '少吵一架，算我求你。'], jupiter: ['Luck runs out. Don’t waste it.', '运气有限，省着点用。'],
    saturn: ['Pay what you owe. No extensions.', '该还的还，赖不掉。'], uranus: ['If it gets weird, not my fault.', '出了怪事别找我。'], neptune: ['Don’t believe your own story.', '别信自己编的故事。'], pluto: ['Mess is normal. Don’t tidy yet.', '乱是正常的，别急着收拾。']
  };
  var BEAD_ORDER = ['sun', 'mars', 'venus', 'mercury', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']; // who speaks for a house the Moon is not in: the quick ones first, they are the ones that have moved since last week
  var BEAD_SLOW = { jupiter: 1, saturn: 1, uranus: 1, neptune: 1, pluto: 1 };
  var BEAD_STILL = ['Still {P}. It isn’t leaving. Don’t rush it.', '还是{P}。它不走，你也别催。']; // a slow one is in the same house for years: now and then the bead says so
  var BEAD_EMPTY = [['No news is not a sign.', '没事就别找事。'], ['Good. One less thing.', '挺好，少一件事。'], ['You can ignore it.', '可以不管它。'], ['Keep turning. No gossip here.', '接着转，这儿没瓜。'], ['Don’t force a meaning.', '别硬找意义。']];
  var BEAD_SAY = {
    hello: ['Hold me. Take me round.', '按住我，转一圈。'],
    mood: ['Pick one. Don’t lie to me.', '选一个。别骗我。'],
    core: ['Press and hold the middle to see your four pillars.', '长按盘心，看你的八字。'],
    swipe: ['Stop staring at me. Swipe left. The cards are that way.', '别光看我。往左滑，牌在那边。'],
    home: ['This house decides where you go today. Swipe left.', '这一宫定你今天去哪。往左滑。'],
    go: ['So what you get today is: {X}.', '所以今天给你的是：{X}。'],
    stay: ['But today it tells you to stay in. Listen to it.', '不过今天让你歇着。听它的。'], // the mood asked for rest: the bead does not pretend the Moon did
    fast: ['Slower. I get dizzy.', '慢点。我晕。'],
    circle: ['That is all twelve. Your whole life, apparently.', '转完了。十二宫，就这点事。'],
    circleSoft: ['That is all twelve. They are all still here.', '转完了。十二宫都在。'],
    poke: [['Why are you poking me.', '戳我干嘛。'], ['I am a light, not a button.', '我是灯，不是按钮。'], ['Fine. Hold me and turn.', '行。按住我转。']],
    late: ['Still up. Fine.', '这个点还不睡。行吧。'],
    soft: ['No teasing today. I will keep the light on.', '今天不损你。灯我给你留着。']
  };
  // Legacy Four Pillars reading, kept separate from the daily transit reading.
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
  function beadHere(names, retro) { // who is here today, said plainly
    if (!names.length) return ['No planet is here today.', '今天没有星在这里。'];
    var span = BEAD_SPAN[names.reduce(function (a, n) { return Math.min(a, BEAD_PACE[n]); }, 9)]; // the quickest of those here sets the word: it is true of every one of them
    var en = names.slice(0, 3).map(function (n, i) { return (n === 'moon' || n === 'sun' ? (i ? 'the ' : 'The ') : '') + PLANET_EN[n] + (n === 'mercury' && retro ? ' (retrograde)' : ''); }),
      zh = names.slice(0, 3).map(function (n) { return PLANET_ZH[n] + (n === 'mercury' && retro ? '（逆行）' : ''); }), more = names.length > 3;
    return [(en.length === 1 ? en[0] + ' is' : en.slice(0, -1).join(', ') + (more ? ', ' + en[en.length - 1] + ' and others' : ' and ' + en[en.length - 1]) + ' are') + ' here ' + span[0] + '.',
      span[1] + zh.join('、') + (more ? '等' : '') + (zh.length > 1 ? '都' : '') + '在这里。'];
  }
  var BEAD_PACE = { moon: 0, mercury: 1, venus: 1, sun: 1, mars: 2, jupiter: 3, saturn: 4, uranus: 5, neptune: 5, pluto: 5 }, // how long a body keeps a house: said with its name, so that nobody takes years for a day
    BEAD_SPAN = [['today', '今天'], ['this month', '这个月'], ['these weeks', '这阵子'], ['this year', '今年'], ['these two years', '这两年'], ['these years', '这些年']];
  // What a reading says about TODAY. Most houses are kept by bodies that stay for months or years; what changes from day to day is where the Moon is,
  // and so what the Moon is to each house, counted house to house. Three tones come of it: hard on the house (across from it, or square to it), kind to it
  // (in trine, or lending a hand two houses off), and not looking (next door, or five houses off: the old books say such signs do not see each other).
  // It is said the way a friend would say it over a cup of tea, not the way an almanac would: first how things stand for this house today, hedged, and then
  // ONE small thing to do about it, of the kind that takes a minute and a phone. Each house has its own lines, written out whole: nothing is assembled from parts.
  // THE MOON IS NOT NAMED in them. It is the hand of the clock (it is the one body that moves enough to make one day differ from the next), and a reading
  // that begins "the Moon..." in eleven houses out of twelve is a reading about the clock. The subject is the house, or whoever keeps it (BEAD_KEEP).
  var BEAD_TONE = { opp: 't', sq: 't', tri: 'g', sex: 'g', bes: 'm', inc: 'm' };
  var BEAD_CHAT = [null,
    { t: [['You seem a bit off form today.', '你今天的状态似乎不咋地昂。', 'Check the mirror on the way out. Go easy on what you see.', '出门前照一眼镜子，今天别跟自己较劲。'],
        ['Today doesn’t seem to be your home game.', '今天好像不太是你的主场。', 'If you look tired, say you slept badly. Stick to the story.', '脸色不好就说没睡好，谁问都这么答。']],
      g: [['Today is your home game.', '今天是你的主场昂。', 'Good face day. Take the photo, see the people.', '今天这张脸能打，该自拍自拍，该见人见人。'],
        ['Oh. You look well today.', '诶，你今天气色不错。', 'Wear the one you like. Everything looks right today.', '想穿哪件穿哪件，今天怎么着都顺眼。']],
      m: [['Nobody is watching you today.', '今天没人盯着你。', 'Good. Do as you please today.', '正好，今天你随意。'],
        ['No scene for you today.', '今天没你什么戏。', 'So don’t perform. No audience today.', '那就素着过，今天不用表现给谁看。']] },
    { t: [['Your wallet seems to be in some danger today.', '钱包今天似乎有点危险昂。', 'Leave the cart overnight. See if you still want it tomorrow.', '购物车先别清，放一晚上，明天再看还想不想要。'],
        ['Money runs a bit loose today.', '钱这块今天有点手松。', 'Check your balance before you pay. I did warn you.', '付款之前看一眼余额，别到时候怪我没说。']],
      g: [['Money goes rather well today.', '钱这块今天还挺顺的。', 'Ask for what you’re owed: refunds, expenses, the split bill.', '该要的钱今天去要：报销、退款、AA 的都算。'],
        ['Money is being decent to you today.', '钱这块今天给面子。', 'Eat something good. Today that’s money well spent.', '想吃口好的就去吃，今天这钱花得不冤。']],
      m: [['Nothing stirring about money today.', '钱这块今天没动静。', 'A break-even sort of day. Do the sums tomorrow.', '不赚不赔的一天，账明天再算也行。'],
        ['Nobody has an eye on your wallet today.', '钱包今天没人惦记。', 'So stop checking your balance. It won’t grow.', '那就别盯着余额看了，看也不会变多。']] },
    { t: [['Words seem to come out wrong today.', '今天说话似乎容易说岔昂。', 'Type it, wait half a minute, read the tone again.', '消息打完先别发，过半分钟再看一眼语气。'],
        ['Your mouth isn’t quite obeying you today.', '今天这张嘴好像不太听使唤。', 'Text, don’t call. Fewer things to explain afterwards.', '能打字就别发语音，说岔了还得回头解释。']],
      g: [['Talk comes easily today.', '今天说话挺顺的。', 'That message you’ve been sitting on: answer it today.', '拖着没回的那条消息，趁今天回了吧。'],
        ['Whatever you say today, someone picks it up.', '今天说什么都有人接。', 'Got something to say? Today it comes out right.', '有话想说就今天说，今天说出来不难听。']],
      m: [['Nobody is waiting on your reply today.', '今天没人等你回话。', 'Let the group chat pile up. Nobody will mind.', '群消息攒着吧，今天漏看几条没人怪你。'],
        ['Nothing much about talk today.', '说话这块今天没什么事。', 'Leave them on read for a day. Talk tomorrow.', '已读不回一天也没事，明天再聊。']] },
    { t: [['Home doesn’t seem to be in a great spot today.', '家里这块今天似乎不咋地昂。', 'Check your messages early. See if family has texted.', '打开微信，提前看一眼家里人有没有给你发消息。'],
        ['Things at home seem a bit awkward today.', '家里这块今天好像有点别扭。', 'If family nags, nod along. Don’t answer back today.', '家里要是念叨你，嗯两声就行，今天别回嘴。']],
      g: [['All quiet at home today.', '家里这块今天挺太平的。', 'Call home today. Two minutes of nothing much will do.', '趁今天给家里打个电话，随便唠两句就行。'],
        ['Today is a good day to be at home.', '今天适合在家待着。', 'Nice day to be in. Tidy that one corner you keep meaning to.', '今天在家待着舒服，把想收拾的那个角落收拾了。']],
      m: [['Nothing going on at home today.', '家里今天没什么事。', 'No news is good news. No need to ask.', '没消息就是好消息，不用特意去问。'],
        ['Nobody at home is looking for you today.', '家里这块今天没人找你。', 'Home stuff can sit. It won’t go off.', '家里那点事今天不用惦记，放着不会坏。']] },
    { t: [['Romance seems to be unhelpful today.', '恋爱这块今天好像有点帮倒忙。', 'Save that text as a draft. See if you still mean it tomorrow.', '想发的那条先存草稿，明天还想发再发。'],
        ['Play seems a bit of a letdown today.', '今天玩起来好像有点扫兴。', 'If plans fall through, don’t stew. Another day works too.', '约好的局要是黄了别上火，改天也一样。']],
      g: [['Today is good for romance, and for play.', '今天适合谈恋爱，也适合玩。', 'Ask them out today. It’s easier to say than you think.', '想约谁今天就约，开口比你想的容易。'],
        ['Oh. Today you should be out having fun.', '诶，今天该出去玩。', 'Today it isn’t slacking. The sky signed the leave form.', '今天玩不算摸鱼，算天上批的假。']],
      m: [['Nothing stirring in romance today.', '恋爱这块今天没动静。', 'A slow reply means nothing. Don’t decode it.', '对方回得慢不代表什么，别琢磨。'],
        ['No plans for play today.', '玩这块今天没安排。', 'Play or lie flat. Either way nothing’s held up.', '想玩就玩，不想玩就躺着，都不耽误事。']] },
    { t: [['Chores tend to go wrong today.', '琐事这块今天容易掉链子。', 'Cross off half the list. Do the worst one left first.', '待办先划掉一半，剩下的挑最烦的那件先做。'],
        ['The small things aren’t cooperating today.', '今天的小事好像不太配合。', 'Keys, phone, badge. Pat your pockets before you leave.', '钥匙、手机、工牌，出门前摸一遍兜。']],
      g: [['Chores come easily today.', '琐事这块今天还挺顺手的。', 'That small thing you’ve put off: ten minutes today.', '拖了很久的那件小事，今天十分钟就能弄完。'],
        ['Today is a good day for tidying up.', '今天挺适合收拾东西的昂。', 'Run the wash, clear the desk. It won’t feel like work today.', '洗衣机转起来，桌面清一清，今天干这些不累。']],
      m: [['Chores are just chores today.', '琐事这块今天平平的。', 'Carry on. No surprises here today, nice or nasty.', '该干嘛干嘛，今天这块没惊喜也没惊吓。'],
        ['Nobody checks your to-do list today.', '今天没人查你的待办。', 'Skip two things. Nobody will know. I won’t tell.', '少做两件也没人知道，我不说。']] },
    { t: [['The people close to you seem a bit prickly today.', '身边人这块今天好像有点拱火。', 'If they snap, don’t snap back. Let them finish.', '对方今天要是说话冲，先别接，等人家说完。'],
        ['The one beside you seems touchy today.', '身边那位今天似乎不太好惹昂。', 'Swallow the old grievance. Start it today and it won’t end.', '想翻旧账的话咽回去，今天翻了没完。']],
      g: [['Your close ones are easy to talk to today.', '身边人这块今天挺好说话的。', 'Something to talk over? Today they’re easy to talk to.', '有事想商量就今天开口，今天好说话。'],
        ['The one beside you is on your side today.', '身边那个人今天挺向着你。', 'Eat together. You don’t need a reason.', '一起吃顿饭吧，不用找理由。']],
      m: [['Everyone close to you is busy today.', '身边人今天各忙各的。', 'Everyone’s busy. No reply doesn’t mean something’s wrong.', '各忙各的一天，别把没回消息当成有事。'],
        ['The one beside you has no time for you today.', '身边那位今天没空理你。', 'No need to make conversation. Quiet is fine today.', '不用特意找话聊，今天安静点也挺好。']] },
    { t: [['Debts don’t seem to be sparing you today.', '账这块今天似乎不太留情面。', 'Look up when the payment’s due. Don’t wait for the late fee.', '打开看一眼哪天还款，别等着扣滞纳金。'],
        ['Secrets don’t seem very safe today.', '秘密这块今天好像不太严。', 'What you’d rather keep quiet: not in the group chat today.', '不想让人知道的事，今天别往群里发。']],
      g: [['What’s owed is easy to talk about today.', '账这块今天还挺好说的。', 'Someone owes you? Mention it today. It won’t be awkward.', '别人欠你的，今天提一句，不尴尬。'],
        ['Debts are letting you off lightly today.', '欠的账这块今天给面子。', 'That thing on your chest: tell one person you trust.', '压在心里的那件事，今天找个靠谱的人说说。']],
      m: [['Nobody is checking the accounts today.', '账这块今天没人查。', 'What’s owed can stay owed. Nobody’s chasing today.', '欠着的先欠着，今天没人催。'],
        ['Nobody is going through old accounts today.', '旧账今天没人翻。', 'Don’t you either. Nothing new in there.', '你也别翻了，今天翻不出新东西。']] },
    { t: [['Going far doesn’t seem a great idea today.', '今天出远门似乎不咋地昂。', 'Check traffic and weather. Leave ten minutes early.', '出门前看一眼路况和天气，早走十分钟。'],
        ['Study is dragging its feet today.', '学习这块今天有点拖后腿。', 'If it won’t go in, switch chapters. Don’t fight one page.', '看不进去就换一章，别跟同一页死磕。']],
      g: [['Today is a good day for getting away.', '今天挺适合往外走的。', 'That place you want to go: look at tickets today.', '想去的那个地方，今天把票看了吧。'],
        ['Oh. Today is good for learning something.', '诶，今天挺适合学点东西的。', 'That thing you bookmarked ages ago: ten minutes today.', '收藏夹里吃灰的那个，今天点开看十分钟。']],
      m: [['No plans for going out today.', '出门这块今天没安排。', 'Skip the far places. Once round the block counts.', '远的地方今天先不想，楼下转一圈也算出门。'],
        ['Nobody cares whether you study today.', '今天没人管你学不学。', 'Don’t, then. It won’t count as lazy.', '不学也行，今天不算你偷懒。']] },
    { t: [['Work doesn’t seem to be in a great spot today.', '工作这块今天似乎不咋地昂。', 'Check your inbox early. Don’t wait for the boss to find you.', '邮件和群消息提前看一眼，别等老板来找你。'],
        ['Work isn’t doing you favours today.', '工作这块今天好像不太给面子。', 'Don’t be first to give an opinion. Say less in the meeting.', '今天别抢着表态，会上能少说就少说。']],
      g: [['Work goes well today.', '工作这块今天挺顺的。', 'Bring up that thing today. Someone will actually listen.', '想提的那件事今天提，今天有人听得进去。'],
        ['Oh. Today your work gets noticed.', '诶，今天干活有人看见。', 'Send what’s finished. Stop fixing it. It’s good enough.', '做完的东西今天发出去，别再改了，够好了。']],
      m: [['Nobody is watching your work today.', '工作这块今天没人盯着。', 'Coast a little. Nobody’s looking.', '摸会儿鱼吧，今天没人看你。'],
        ['Nobody is looking at your desk today.', '今天没人往你工位那边看。', 'A by-the-book day. No need to add drama.', '按部就班的一天，不用加戏。']] },
    { t: [['Friends seem a bit awkward today.', '朋友这块今天似乎有点别扭昂。', 'If the group chat blows up, stay out. Just watch.', '群里要是聊崩了别下场，看着就行。'],
        ['Things in your circle seem unsettled today.', '圈子里今天好像不太平。', 'If a friend cancels, don’t flare up. Ask first.', '朋友要是放你鸽子，先别急，问一句再说。']],
      g: [['Friends are lively today.', '朋友这块今天挺热闹的昂。', 'Whoever comes to mind, text them. It won’t seem odd today.', '想起谁就给谁发个消息，今天不突兀。'],
        ['Oh. Today you should see your friends.', '诶，今天该见见朋友。', 'If there’s a plan, go. You won’t regret it today.', '有局就去，今天去了不会后悔。']],
      m: [['Nobody is arranging anything today.', '朋友这块今天没人张罗。', 'No invitations is normal. It says nothing about you.', '没人约很正常，不是你人缘的问题。'],
        ['Nobody is waiting for you to post today.', '今天没人等你发朋友圈。', 'Don’t post. Nobody’s waiting for an update.', '不发也行，没人等着你更新。']] },
    { t: [['Rest doesn’t seem easy to come by today.', '今天想歇似乎不太容易昂。', 'No phone in bed tonight. Or it’s two a.m. again.', '今晚手机别带上床，不然又是两点。'],
        ['Time alone is noisy today.', '独处这块今天有点吵。', 'If you want to be alone, say so. Don’t keep people company.', '想一个人待着就直说，别硬撑着陪人。']],
      g: [['Today is a good day for rest.', '今天挺适合歇着的。', 'Go to bed early. Tonight you’ll actually sleep.', '今天早点睡，今晚这一觉睡得着。'],
        ['Oh. Today you should have a while to yourself.', '诶，今天该一个人待会儿。', 'Cancel one thing you dread. Nobody will hold it against you.', '推掉一件不想去的事，今天推了没人怪你。']],
      m: [['Nobody minds your rest today.', '休息这块今天没人管。', 'Sleep if you’re sleepy. If not, don’t count sheep.', '困了就睡，不困就算了，别数羊。'],
        ['Nobody cares today when you go to bed.', '今天没人管你几点睡。', 'Nor do I. But you know what you’re doing. Right?', '我也不管。但你自己心里有数昂。']] }];
  // Where a body keeps the house, it is the body that is spoken of, not the Moon: what humour it is in today. (That humour is read from where today's Moon
  // stands to it, sign to sign; the Moon is the clock here and is not named.) Each: kind (g), hard (t), not looking (m); two ways of saying each.
  var BEAD_KEEP = {
    sun: { g: [['The Sun is shining on this today.', '太阳今天正照着这块。'], ['The Sun has the light on you today.', '太阳今天给你打着光呢。']],
      t: [['The Sun is a bit glaring today.', '太阳今天有点晃眼。'], ['The Sun is too bright to look at today.', '太阳今天照得人睁不开眼。']],
      m: [['The Sun isn’t shining this way today.', '太阳今天没往这边照。'], ['The Sun is busy elsewhere today.', '太阳今天在别处忙。']] },
    mars: { g: [['Mars is unusually easy today.', '火星今天难得好说话。'], ['Mars will stand up for you today.', '火星今天肯替你出头。']],
      t: [['Mars is short-tempered today.', '火星今天火气有点大。'], ['Mars wants a fight today.', '火星今天想找人吵一架。']],
      m: [['Mars can’t be bothered today.', '火星今天懒得动。'], ['Mars is sharpening something today. Busy.', '火星今天在磨刀，没空。']] },
    venus: { g: [['Venus is in a good mood today.', '金星今天心情不错。'], ['Venus feels like spoiling you today.', '金星今天想宠你。']],
      t: [['Venus is sulking today.', '金星今天在闹脾气。'], ['Venus isn’t speaking to anyone today.', '金星今天谁也不想理。']],
      m: [['Venus is having her beauty sleep today.', '金星今天在睡美容觉。'], ['Venus only has eyes for the mirror today.', '金星今天只顾照镜子。']] },
    mercury: { g: [['Mercury has a sweet tongue today.', '水星今天嘴挺甜。'], ['Mercury brings good news today.', '水星今天带的是好消息。']],
      t: [['Mercury talks too fast today. Things slip out.', '水星今天嘴快，容易说漏。'], ['Mercury is muddling the messages today.', '水星今天传话传得有点乱。']],
      m: [['Mercury is answering someone else today.', '水星今天在回别人的消息。'], ['Mercury has nothing to pass on today.', '水星今天没什么可传的。']] },
    jupiter: { g: [['Jupiter is open-handed today.', '木星今天手挺松。'], ['Jupiter feels like treating you today.', '木星今天想请客。']],
      t: [['Jupiter is promising too much today.', '木星今天话说得有点满。'], ['Jupiter makes one wish too many today.', '木星今天容易许多了愿。']],
      m: [['Jupiter has eaten too much today. Not moving.', '木星今天吃撑了，不想动。'], ['Jupiter is dozing today.', '木星今天在打盹。']] },
    saturn: { g: [['Saturn finds no fault today, for once.', '土星今天难得不挑刺。'], ['Saturn gave a small nod today.', '土星今天点了一下头。']],
      t: [['Saturn is checking homework today.', '土星今天要查作业。'], ['Saturn looks stern today.', '土星今天脸色不太好。']],
      m: [['Saturn is doing the books today. Didn’t look up.', '土星今天在算账，没抬头。'], ['Saturn has no time for you today.', '土星今天没空管你。']] },
    uranus: { g: [['Uranus has a surprise for you today.', '天王星今天想给你个惊喜。'], ['Uranus has a new idea today.', '天王星今天有新点子。']],
      t: [['Uranus wants to make trouble today.', '天王星今天想捣乱。'], ['Uranus isn’t playing by the rules today.', '天王星今天不按套路来。']],
      m: [['Uranus has no ideas today.', '天王星今天没灵感。'], ['Uranus is staring into space today.', '天王星今天在发呆。']] },
    neptune: { g: [['Neptune had a good dream today.', '海王星今天做了个好梦。'], ['Neptune is unusually clear-headed today.', '海王星今天难得清醒。']],
      t: [['Neptune is in a fog today.', '海王星今天有点迷糊。'], ['Don’t believe all Neptune says today.', '海王星今天说的话别全信。']],
      m: [['Neptune isn’t up yet today.', '海王星今天还没醒。'], ['Neptune is staying in the dream today.', '海王星今天在梦里，不出来。']] },
    pluto: { g: [['Pluto is willing to let go today.', '冥王星今天肯松手。'], ['Pluto isn’t making it hard for you today.', '冥王星今天不为难你。']],
      t: [['Pluto is going through old accounts today.', '冥王星今天在翻旧账。'], ['Pluto’s grip is tight today.', '冥王星今天攥得有点紧。']],
      m: [['Pluto is silent today.', '冥王星今天不出声。'], ['Pluto isn’t looking up today.', '冥王星今天没往上看。']] }
  };
  // On a low day, where today is hard on a house, the small thing to do is to leave it: the first half is still said, plainly; nobody is sent to check their inbox.
  var BEAD_EASY = [['Leave this one for today. It will keep.', '这块今天先放着，放得住。'], ['Not today. Nobody is keeping score.', '今天不弄也行，没人给你记账。'], ['It can wait. You come first today.', '这块等得起，今天先顾你自己。']];
  function beadRel(h, home) { var d = mod(h - home, 12); return d === 0 ? 'same' : d === 6 ? 'opp' : d === 3 || d === 9 ? 'sq' : d === 4 || d === 8 ? 'tri' : d === 2 || d === 10 ? 'sex' : d === 1 || d === 11 ? 'bes' : 'inc'; }
  // ---- [stream:transit] ----
  // The day is read from where the planets ARE today against where yours were when you were born (transits), not from your chart by itself. For each house:
  // who is passing through it today, and which of today's bodies stands in one of the five angles to one of YOURS that lives there. Hard: a square or an
  // opposition; or Mars, Saturn, Uranus, Neptune, Pluto passing through, or sitting on one of yours. Kind: a trine or a sextile; or the Sun, Venus, Jupiter
  // passing through, or sitting on one of yours. The quick ones (Moon, Sun, Mercury, Venus, Mars) weigh most: they are what makes today today; the slow ones
  // stand in the same place for weeks. The Moon in the house itself: your mind is there (as before). Nothing: no one is looking.
  var TR_ORB = { moon: 6, sun: 3, mercury: 3, venus: 3, mars: 3, jupiter: 2, saturn: 2, uranus: 1.5, neptune: 1.5, pluto: 1.5 };
  var TR_W = { moon: 1.0, sun: 1.2, mercury: 1.0, venus: 1.3, mars: 1.5, jupiter: 0.8, saturn: 0.9, uranus: 0.5, neptune: 0.5, pluto: 0.5 };
  var TR_HERE = { sun: 1.0, mercury: 0.5, venus: 1.4, mars: -1.4, jupiter: 0.6, saturn: -0.6, uranus: -0.3, neptune: -0.2, pluto: -0.3 }; // what it is to a house to have that one passing through
  var TR_ON = { moon: 1, sun: 1, mercury: 1, venus: 1, jupiter: 1, mars: -1, saturn: -1, uranus: -1, neptune: -1, pluto: -1 }; // sitting right on one of yours: a blessing or a weight
  // A contact describes what is stirred in the natal chart. Give it a
  // concrete response. The guardian's closing line remains about the house.
  var CONTACT_ADVICE = {
    sun: {
      t: ['You owe no one a performance.', '今天不用向谁证明自己。'],
      g: ['Put your name on something you made.', '把你做的东西署上自己的名字。'],
      m: ['Name one thing you want for yourself.', '想一件你自己真想做的事。']
    },
    moon: {
      t: ['Take a breath before you answer.', '心里一紧，先别急着答应。'],
      g: ['Say what would make you feel at home.', '说说怎样才让你自在。'],
      m: ['Give yourself a few quiet minutes.', '给自己留几分钟清静。']
    },
    mercury: {
      t: ['Read that message once more before sending.', '重要的消息，发前再读一遍。'],
      g: ['Put the idea into one clear sentence.', '把想法写成一句话。'],
      m: ['Write it down while it is fresh.', '想到什么，先记下来。']
    },
    venus: {
      t: ['Let a tempting offer sit overnight.', '碰到心动的，留一晚再决定。'],
      g: ['Tell someone exactly what you liked.', '喜欢哪一点，就夸哪一点。'],
      m: ['Pick the one you actually like.', '选你自己喜欢的那个。']
    },
    mars: {
      t: ['Walk a block before you react.', '火气上来，先出去走一圈。'],
      g: ['Give the first step ten minutes.', '先拿十分钟开个头。'],
      m: ['Do one thing at a time.', '一次只动手做一件。']
    },
    jupiter: {
      t: ['Check your calendar before saying yes.', '答应之前先看一眼日程。'],
      g: ['Ask someone who has done it before.', '找个有经验的人聊两句。'],
      m: ['Leave room for another way.', '给自己留个备选。']
    },
    saturn: {
      t: ['Take one thing off your list.', '把一件不急的事留到明天。'],
      g: ['Tie up one loose end.', '把拖了很久的事收个尾。'],
      m: ['Decide when to call it a day.', '先定好今天几点收工。']
    },
    uranus: {
      t: ['Leave a little slack in your plans.', '安排别太满，给意外留点空。'],
      g: ['Try one small change in your routine.', '换个顺序试一回。'],
      m: ['Note the idea before you change the plan.', '有新念头先记下，计划照旧。']
    },
    neptune: {
      t: ['Ask what they meant before you guess.', '没听明白就问一句，别靠猜。'],
      g: ['Save a detail that caught your eye.', '把打动你的细节记下来。'],
      m: ['Make a little room to daydream.', '留一点时间发呆。']
    },
    pluto: {
      t: ['Let someone else have the last word.', '最后一句，让给对方说。'],
      g: ['Let go of one thing you have outgrown.', '放下一件早就不适合你的事。'],
      m: ['Decide what is yours to handle.', '分清哪一部分该你管。']
    }
  };
  var BEAD_DO = [null, // the plain word for a house on a hard day and on a kind one: one thing not to do, or to do
    { t: ['No haircuts today. No big changes.', '今天别剪头发，别做大改变。'], g: ['Good day for photos, and for being seen.', '今天适合拍照、见人。'] },
    { t: ['No big buys today. Don’t lend money.', '今天别买大件，别借钱出去。'], g: ['Good day to talk price, or ask for what you’re owed.', '今天适合谈价钱、要回款。'] },
    { t: ['Sign nothing today. No long posts.', '今天别签字，别发长文。'], g: ['Good day to say it, sign it, send it.', '今天适合开口、签字、发出去。'] },
    { t: ['No money talk at home today. Move nothing heavy.', '今天别跟家里谈钱，别搬东西。'], g: ['Good day to go home, or to tidy it.', '今天适合回家，或者收拾屋子。'] },
    { t: ['No stocks today. No dares either.', '今天别碰股票，也别赌气。'], g: ['Good day for a date, or just to go out and play.', '今天适合约会、出去玩。'] },
    { t: ['Don’t push through today. No extra reps.', '今天别硬撑，别加练。'], g: ['Good day to clear what you’ve put off.', '今天适合把拖着的杂事清掉。'] },
    { t: ['No contracts today. No old quarrels.', '今天别谈合同，别翻旧事。'], g: ['Good day to make a deal, or to make up.', '今天适合谈合作、说软话。'] },
    { t: ['Follow no one’s tip today. Vouch for no one.', '今天别跟投，别替人担保。'], g: ['Good day to pay back, or to come clean.', '今天适合还钱、交底。'] },
    { t: ['Book nothing you can’t cancel today.', '今天别订不能退的票。'], g: ['Good day to book, or to sign up.', '今天适合订票、报名。'] },
    { t: ['Ask nothing of the boss today.', '今天别跟上头提要求。'], g: ['Good day to hand it in, or to pitch.', '今天适合交活、提想法。'] },
    { t: ['Take no sides in the group chat today.', '今天别在群里表态。'], g: ['Good day to gather people, or to meet one.', '今天适合攒局、认识人。'] },
    { t: ['Decide nothing late at night today.', '今天别熬夜做决定。'], g: ['Good day to log off, and sleep early.', '今天适合早睡、关机。'] }];
  function transitsOf(p, ctx, natal, sky) { // for each of the twelve houses: { score, tone ('t' hard, 'g' kind, 'm' no one looking), lead: what decides it, hits: every angle found }
    sky = sky || planets(ctx.jd);
    var nat = natal || planets(p.jd), out = [null], h;
    for (h = 1; h <= 12; h++) {
      var sign = mod(p.houseSign + h - 1, 12), mine = nat.filter(function (b) { return b.sign === sign; }), ev = [], score = 0;
      sky.forEach(function (T) {
        if (T.sign === sign && TR_HERE[T.name]) ev.push({ kind: 'here', t: T.name, w: TR_HERE[T.name] });
        mine.forEach(function (N) { var sep = Math.abs(mod(T.lon - N.lon + 180, 360) - 180), best = null; [0, 60, 90, 120, 180].forEach(function (a) { var d = Math.abs(sep - a); if (d <= TR_ORB[T.name] && (!best || d < best.orb)) best = { angle: a, orb: d }; });
          if (best) { var sgn = best.angle === 0 ? TR_ON[T.name] : best.angle === 60 || best.angle === 120 ? 1 : -1; ev.push({ kind: 'angle', t: T.name, n: N.name, angle: best.angle, orb: best.orb, w: sgn * TR_W[T.name] * (1 - 0.5 * best.orb / TR_ORB[T.name]) }); } });
      });
      ev.forEach(function (e) { score += e.w; });
      var tone = transitTone(score), lead = null; ev.forEach(function (e) { if (tone !== 'm' && (e.w < 0) === (tone === 't') && (!lead || Math.abs(e.w) > Math.abs(lead.w))) lead = e; });
      out.push({ house: h, score: score, tone: tone, lead: lead, hits: ev });
    }
    return out;
  }

  function transitTone(score) { return score <= -0.8 ? 't' : score >= 0.8 ? 'g' : 'm'; }
  // A planet's mere presence adds the same total across all twelve houses
  // every day. Only actual contacts with this birth chart move the daily balance.
  function transitLuck(readings) {
    var score = 0;
    readings.slice(1).forEach(function (house) {
      house.hits.forEach(function (hit) { if (hit.kind === 'angle') score += hit.w; });
    });
    return { kind: { t: 'rough', m: 'plain', g: 'smooth' }[transitTone(score)], score: score };
  }
  function contactWords(t, n, angle) {
    var aspect = ASPECTS.find(function (a) { return a.angle === angle; });
    return [PLANET_EN[t] + ' ' + aspect.en + ' your natal ' + PLANET_EN[n],
      '行运' + PLANET_ZH[t] + '与本命' + PLANET_ZH[n] + (angle === 60 ? '成六合' : '相' + aspect.zh)];
  }
  function houseFocus(tr, names, retro) {
    // The Moon and retrograde Mercury have their own spoken line and highlight.
    if (names.indexOf('moon') >= 0) return { kind: 'here', t: 'moon' };
    if (retro) return { kind: 'here', t: 'mercury' };
    if (tr.lead) return tr.lead;
    // A balanced score can still include a real contact to a natal planet,
    // even when no moving planet currently occupies this sign.
    return tr.hits.reduce(function (best, e) {
      return !best || Math.abs(e.w) > Math.abs(best.w) ? e : best;
    }, null);
  }
  function transitWords(focus, names, sign, retro) {
    if (!focus) return ['No planets or major contacts here today.', '今天这一宫没有落星或主要相位。'];
    if (focus.kind === 'angle') return contactWords(focus.t, focus.n, focus.angle);
    var first = focus.t;
    var show = [first].concat(names.filter(function (n) { return n !== first; })).slice(0, 3);
    var more = names.length > show.length;
    return [
      show.map(function (n) { return PLANET_EN[n] + (retro && n === 'mercury' ? ' ℞' : ''); }).join(', ') +
        (more ? '…' : '') + ' in ' + SIGNS[sign].en,
      '行运' + show.map(function (n) { return PLANET_ZH[n] + (retro && n === 'mercury' ? '（逆行）' : ''); }).join('、') +
        (more ? '等' : '') + '在' + SIGNS[sign].zh + '座。'
    ];
  }

  function beadTalk(p, ctx, opts) {
    if (!p || !ctx) return null;
    opts = opts || {};
    var sky = opts.sky || planets(ctx.jd), readings = transitsOf(p, ctx, opts.natal, sky);
    var guard = guardianFromTransits(p, sky, readings, opts.guard);
    var voice = opts.voice === false ? null : GUARD_VOICE[guard.who], wear = wearOfDay(p, ctx);
    var soft = opts.mood === 'low', list = [null], h, home = mod(ctx.moonSign - p.houseSign, 12) + 1, hard = 0;
    var TR = opts.transit === false ? null : readings; // false retains the legacy Moon-only house text
    var nat = opts.natal || planets(p.jd), act; // [stream:plain]
    for (h = 1; h <= 12; h++) {
      var sign = mod(p.houseSign + h - 1, 12), here = sky.filter(function (b) { return b.sign === sign; }), names = BEAD_BODIES.filter(function (n) { return here.some(function (b) { return b.name === n; }); }),
        retro = here.some(function (b) { return b.name === 'mercury' && b.retro; }), H = BEAD_HOUSE[h], who = null, key, cheek, k, rel = beadRel(h, home), tr = TR ? TR[h] : null, tone = rel === 'same' ? '' : tr ? tr.tone : BEAD_TONE[rel] || '', chat = null;
      if (names.indexOf('moon') >= 0) { who = 'moon'; key = 'moon'; cheek = BEAD_MOON[h]; }
      else {
        if (retro) who = 'mercury'; else for (k = 0; k < BEAD_ORDER.length && !who; k++) if (names.indexOf(BEAD_ORDER[k]) >= 0) who = BEAD_ORDER[k];
        key = !who ? 'empty' : retro ? 'mercuryR' : who;
        if (!retro) chat = BEAD_CHAT[h][tone][soft ? 0 : hash(p.key + '|' + ctx.key + '|chat|' + h) % BEAD_CHAT[h][tone].length]; // one of the house's own lines for the tone today gives it; on a low day the gentler of them
        cheek = retro ? BEAD_RIDER.mercuryR : soft && tone === 't' && !voice ? BEAD_EASY[(hash(p.key + '|' + ctx.key + '|easy') + hard++) % BEAD_EASY.length] : [chat[2], chat[3]]; // only Mercury walking backward keeps a line of its own, being itself a thing of these weeks
      }
      var focus = tr ? houseFocus(tr, names, retro) : null;
      var at = tr ? transitWords(focus, names, sign, retro) : beadHere(names, retro);
      var mean = who === 'moon' || retro ? BEAD_MEAN[key] : who ? BEAD_KEEP[who][tone][soft ? 0 : hash(p.key + '|' + ctx.key + '|keep|' + h) % BEAD_KEEP[who][tone].length] : [chat[0], chat[1]]; // a kept house: its keeper's humour today; an empty one: how the house itself stands // where the Moon is, and where Mercury walks backward, the meaning is theirs; everywhere else it is what today's Moon is to the house
      if (focus && focus.kind === 'angle') mean = CONTACT_ADVICE[focus.n][tone];
      else if (tr && who === 'moon') mean = ['Today your mind turns to {T}.', '今天你最在意的是{T}。'];
      else if (tr && !retro && (tone === 't' || tone === 'g')) mean = BEAD_DO[h][tone];
      if (voice) cheek = soft && tone === 't' && voice.soft ? voice.soft[(hash(p.key + '|' + ctx.key + '|easy') + hard++) % voice.soft.length] : voice.house[h][rel === 'same' ? 'h' : tone]; // the last line is hers, at every house
      act = null; if (tr) { var pl = plainHouse(p, ctx, h, sign, names, retro, tr, focus, tone, soft, nat, cheek); at = pl.at; mean = pl.mean; act = pl.act; } // [stream:plain]: what is happening, what it means here, one thing to do
      list.push({ house: h, sign: sign, bodies: names, who: who, rel: rel, tone: tone, lead: focus, score: tr ? tr.score : 0,
        en: [BEAD_NUM_EN[h] + ' house · ' + H[0], at[0], mean[0].replace('{T}', H[2]), cheek[0]].concat(act ? [act[0]] : []),
        zh: ['第' + BEAD_NUM_ZH[h] + '宫 · ' + H[1], at[1], mean[1].replace('{T}', H[3]), cheek[1]].concat(act ? [act[1]] : []) });
    }
    var luck = transitLuck(readings), grp = opts.mood ? BEAD_MOODS[opts.mood] : null;
    var gw = guardianWords(guard), ws = voice && voice.wear ? voice.wear : WEAR_SAY;
    if (guard) { guard.voiced = !!voice; guard.hello = voice ? voice.hello[guard.tone] : null; guard.why = gw.why; guard.post = gw.post; }
    if (wear) { var gc = guard ? GUARD_COLOR[guard.who] : null, w2 = gc ? (voice && voice.wear2 ? voice.wear2 : WEAR_SAY2) : ws; // a second colour: the one on duty's own
      if (gc) wear.accent = { en: gc[0], zh: gc[1], rgb: gc[2] };
      wear.say = [w2[0].replace('{C}', wear.en.toLowerCase()).replace('{A}', gc ? gc[0] : ''), w2[1].replace('{C}', wear.zh).replace('{A}', gc ? gc[1] : '')]; }
    return { home: home, soft: soft, list: list, say: BEAD_SAY, luck: luck, react: grp ? BEAD_REACT[luck.kind][grp] : null, card: BEAD_CARD, dm: p.dm, self: BEAD_SELF[p.dm], guard: guard, wear: wear, today: TR ? plainToday(p, ctx) : null };
  }

  // Work added by a stream goes under its own mark below, and nowhere else in this stretch of the file.
  // ---- [stream:sky] ----


  // ---- [stream:bazi] ----


  // ---- [stream:drink] ----


  // ---- [stream:plate] ----
  /* Only what can be shown is offered. The page says which dishes, drinks and outings have a picture (input.have: a map of ids, on a card for one
     and on a card for a table); the lists may then hold entries whose picture is still to come, and those wait their turn. Where no map is given
     (under Node, in the tests) everything is offered, as before. The demo venue's menu is never held back: it is shown in words. Staying in is
     not held back either: it is taken straight from the list when a person has nothing left (energyOutings). */
  function shown(have, it) { return !have || !!have[it.id]; }


  // ---- [stream:energy] ----
  /* What they have left. Beside the mood, the personal card is given a second answer: how much is left in the person today, from 0 (nothing) to 1 (all of
     it). A pick is then weighed out of a hundred (WEIGHT). Sixty is what they said: how well the thing fits the mood, and how well the effort it takes
     fits what they have left; the less is left, the more of the sixty the energy takes (energyShare: half and half when there is plenty, nine tenths when
     there is nothing; with no answer about energy the sixty is all mood). Forty is the chart: fifteen for the chart they were born with (the styles the
     card already read from it), twenty-five for today (the slot's lever: the day's flavour for the dish, the lucky colour for the drink, the lucky element
     for the outing; and how today's transits lean). A lever is weighed here. It is no longer a gate: diet, alcohol and the time of day still are, and are
     never weighed. What is not taste (the kind of thing for the time of day, a partner's item, the pull toward home on a tired evening) is added on top as
     it was, in the new units. With little left there is nowhere far to go, and with nothing left nowhere at all (energyOutings). The card for a table is
     not one person's two answers, and is scored as it always was (score(), under its first line). */
  var WEIGHT = { user: 60, natal: 15, today: 25 }; // of a hundred: what they said, the chart they were born with, the chart today
  var PRIOR = 6; // one of the old units is six of the new: a perfect fit used to come to about fifteen and now comes to a hundred
  var MARGIN = { eat: 9.6, drink: 9.6, go: 13.2 }; // how far under the best a thing may stand and still be chosen from: 1.6, 1.6 and 2.2 of the old units
  var ENERGY = { stay: 0.15, near: 0.4, easy: 2 }; // with `stay` left or less: stay in. With `near` left or less: nowhere far, which is nothing that takes more than `easy`
  var EFFORT = { // what an outing takes out of a person: 1 a chair, 5 a hill. Staying in is 1 (effortOf)
    'a-amusement': 5, 'a-flower-market': 2, 'a-museum': 2, 'a-flea': 3, 'a-hike': 5, 'a-water-walk': 2, 'a-pottery': 2, 'a-picnic': 3, 'a-bookstore': 1, 'a-arcade': 3, 'a-botanical': 2,
    'a-climb': 5, 'a-aquarium': 2, 'a-thrift': 3, 'a-matinee': 1, 'a-farmers-market': 2, 'a-run': 5, 'a-gallery': 2, 'a-ferry': 2, 'a-blowout': 1, 'a-manicure': 1, 'a-sunbath': 1,
    'a-bake': 2, 'a-swim': 4, 'a-spa': 1, 'a-cocktail-bar': 2, 'a-karaoke': 4, 'a-jazz': 2, 'a-night-market': 3, 'a-late-movie': 1, 'a-comedy': 3, 'a-rooftop': 3, 'a-bathhouse': 1,
    'a-dance': 5, 'a-massage': 1, 'a-facial': 1, 'a-wine-bar': 2, 'a-bowling': 3, 'a-bridge-walk': 2, 'a-dinner-party': 4, 'a-live-show': 4, 'a-night-garden': 2, 'a-plant-shop': 1, 'a-speakeasy': 3
  };
  var EFFORT_STYLE = { bold: 1, adventurous: 1, share: 0.7, playful: 0.5, signature: 0.3, classic: 0, indulgent: -0.2, clean: -0.4, comforting: -1, quiet: -1 }; // a dish or a drink has no number of its own: it starts at 3 and its tags move it
  var TR_STYLE = { // how a house leans the day, by how it stands today (g kind, t hard, h today's Moon is in it): the kinds of thing it asks for, and those it warns off
    1: { g: { signature: 0.6, bold: 0.5 }, t: { quiet: 0.4 } }, 2: { g: { signature: 0.8, indulgent: 0.5 }, t: { signature: -1, indulgent: -0.6 } }, 3: { g: { playful: 0.5 } },
    4: { g: { comforting: 0.8 }, t: { comforting: 0.5, quiet: 0.5 }, h: { comforting: 0.6 } }, 5: { g: { playful: 1, indulgent: 0.6 }, t: { indulgent: -1, playful: -0.4 } }, 6: { g: { bold: 0.5 }, t: { clean: 1, comforting: 0.6 } },
    7: { g: { share: 1 }, t: { share: -1 } }, 8: { g: { indulgent: 0.5 }, t: { classic: 0.4 } }, 9: { g: { adventurous: 1 }, t: { adventurous: -0.6 } },
    10: { g: { classic: 0.6, signature: 0.5 }, t: { comforting: 0.4 } }, 11: { g: { share: 0.8, playful: 0.5 }, t: { share: -0.6 } }, 12: { g: { quiet: 0.6 }, t: { quiet: 1 }, h: { quiet: 0.8 } }
  };
  var HEARD = { // the reason on a picture card that went by what they said, not by the chart. {M}: the mood as they gave it; {N}: how many of five are left
    mood: ['You said {M}.', '你说{M}。'],
    both: ['You said {M}, {N} of 5 left.', '你说{M}，还剩 {N} 格劲。'],
    stay: ['You are running on empty: stay in today.', '劲见底了，今天哪也别去。'],
    near: ['Not much left in you: something near and easy.', '劲不多，挑了近的、省劲的。']
  };
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function energyOf(x) { // the answer as it is used: a number from 0 to 1, or null where none was given (what is not a number is no answer)
    var e = typeof x === 'number' ? x : typeof x === 'string' && x.trim() !== '' ? +x : NaN;
    return isFinite(e) ? clamp01(e) : null;
  }
  function energyShare(e) { e = energyOf(e); return e === null ? 0 : 0.5 + 0.4 * clamp01(1 - e / 0.4); } // how much of the sixty the energy takes from the mood
  function effortOf(item) { // 1 to 5
    if (item.kind === 'stay') return 1;
    if (item.kind === 'do' && EFFORT[item.id]) return EFFORT[item.id];
    var s = 3, i; for (i = 0; i < item.styles.length; i++) s += EFFORT_STYLE[item.styles[i]] || 0; // a dish or a drink; and an outing nobody has given a number yet
    return s < 1 ? 1 : s > 5 ? 5 : s;
  }
  function carried(item, list) { var n = 0, i; for (i = 0; i < list.length && n < 2; i++) if (item.styles.indexOf(list[i]) >= 0) n++; return n; } // how many of these styles the thing carries: two at most count
  function leverOf(item, w) { // what the slot's lever gives this thing and the most it could give anything: element, flavour, temperature, colour, each in the amount score() gives it
    var got = 0, most = 0, fw, cw;
    if (w.el) { most += (w.elW || 5); if ((w.west ? item.wel : item.el) === w.el) got += (w.elW || 5); }
    if (w.flavor) { fw = w.flavorW || 5; most += fw; if (item.flavor[0] === w.flavor) got += fw; else if (item.flavor.indexOf(w.flavor) > 0) got += fw * 0.6; }
    if (w.temp) { most += 1.5; if (item.temp === w.temp) got += 1.5; else if (TEMP_NEAR[item.temp] === w.temp) got += 0.5; }
    if (w.color) { cw = w.colorW || 1; most += cw; if (item.color.indexOf(w.color) >= 0) got += cw * (item.color[0] === w.color ? 1 : 0.7); }
    return { got: got, most: most };
  }
  function tasteOf(item, w) { // user, natal, today: each 0 to 1. taste: of a hundred. priors: what is added that is not taste. total: what a thing is chosen by
    var e = energyOf(w.energy), es = energyShare(e), mood = w.mood || [], fit = mood.length ? carried(item, mood) / Math.min(2, mood.length) : 0.5, lv = leverOf(item, w), lean = 0.5, i, sum;
    if (item.share && w.share) fit += w.share < 0 ? -0.5 : 0.25; // a thing made for company: wrong when the mood is not for company, right when it is
    fit = clamp01(fit);
    var user = e === null ? fit : (1 - es) * fit + es * (1 - Math.abs(effortOf(item) - (1 + 4 * e)) / 4);
    var natal = 0.65 * carried(item, w.styles || []) / 2 + 0.35 * carried(item, w.chapter || []) / 2;
    if (w.lean) { for (i = 0, sum = 0; i < item.styles.length; i++) sum += w.lean[item.styles[i]] || 0; lean = clamp01(0.5 + sum / 3); }
    var today = 0.6 * (lv.most ? lv.got / lv.most : 0.5) + 0.4 * lean;
    var taste = WEIGHT.user * user + WEIGHT.natal * natal + WEIGHT.today * today;
    var priors = PRIOR * ((item.partner ? 0.6 : 0) + (w.cats ? w.cats[item.cat] || 0 : 0) + (w.boost ? w.boost[item.cat] || 0 : 0));
    return { user: user, natal: natal, today: today, taste: taste, priors: priors, total: taste + priors };
  }
  function leadOf(item, w) { var t = tasteOf(item, w); return WEIGHT.user * t.user >= WEIGHT.natal * t.natal + WEIGHT.today * t.today ? 'user' : 'chart'; } // which had most say in a pick: what they said, or the chart
  function leanOfDay(p, ctx, natal) { // how today's transits lean, summed for each tag; null when they cannot be had, and then nothing leans either way
    var T, home, out = {}, h, row, k;
    try { T = transitsOf(p, ctx, natal || planets(p.jd)); home = mod(ctx.moonSign - p.houseSign, 12) + 1; } catch (err) { return null; }
    if (!T || T.length < 13) return null;
    for (h = 1; h <= 12; h++) { // the house today's Moon is in is read as the bead reads it: as hers ('h'), whatever else is passing; every other house by its tone
      row = T[h] && TR_STYLE[h] ? TR_STYLE[h][h === home ? 'h' : T[h].tone] : null;
      if (row) for (k in row) out[k] = (out[k] || 0) + row[k];
    }
    return out;
  }
  function energyOutings(e, part, pool) { // pool: the outings that the time of day, the alcohol rule and the mood have let through. Gives back the ones there is energy for
    var out = { pool: pool, stayIn: false, near: false }, stays, here, all, easy, least;
    if (e === null || e > ENERGY.near || !pool) return out;
    stays = DO.filter(function (it) { return it.kind === 'stay'; }); here = stays.filter(function (it) { return it.parts.indexOf(part) >= 0; });
    if (e <= ENERGY.stay && stays.length) { out.pool = here.length ? here : stays; out.stayIn = true; return out; } // staying in is listed for the evening; with nothing left it is said at any hour
    all = pool.filter(function (it) { return it.kind !== 'stay'; }).concat(here); // with little left, staying in is open whatever the mood, at the hours it is listed for
    easy = e > ENERGY.stay ? all.filter(function (it) { return effortOf(it) <= ENERGY.easy; }) : [];
    if (!easy.length) { least = Math.min.apply(null, all.map(function (it) { return effortOf(it); })); easy = all.filter(function (it) { return effortOf(it) === least; }); } // should the list ever hold no staying in, or nothing easy at that hour: whatever takes least
    out.pool = easy; out.near = true;
    return out;
  }
  function carriesLever(card, slot) { // does the pick carry what the chart's reason for its slot says of it
    var it = card.picks[slot], at = card.attrs;
    if (!it) return false;
    if (slot === 'eat') return it.flavor.indexOf(at.flavor) >= 0;
    if (slot === 'drink') return it.color.indexOf(at.luckyTag) >= 0;
    return card.system === 'mix' ? it.styles.some(function (s) { return at.styles.indexOf(s) >= 0; }) : (card.system === 'west' ? it.wel : it.el) === at.luckyEl; // the outing: the Moon's house where the zodiac leads, the lucky element otherwise
  }
  // What a card that went by what they said can truly say of its pick: the tags the pick shares with the mood they gave (that is why it fitted), or,
  // where it shares none, what it takes out of a person. [en, zh]: each follows "This place / dish / drink is" and "这地方 / 这道 / 这杯"; a third and fourth word, where given, are said of a dish or a drink in place of the first two.
  var WHY_STYLE = { quiet: ['quiet', '安静', 'simple', '简单、不花哨'], clean: ['light and clean', '清爽'], comforting: ['comforting', '暖和、不折腾'], bold: ['bold', '带劲'], adventurous: ['something new', '新鲜、没试过'], playful: ['playful', '好玩'],
    share: ['good with company', '适合有人一起'], indulgent: ['a treat', '是犒劳'], signature: ['a house favourite', '是招牌'], classic: ['a classic', '经典、不出错'] };
  var WHY_EFFORT = [null, ['no effort at all', '一点不费劲'], ['easy', '省劲'], null, ['worth the effort', '值得花点劲'], ['worth the trip', '值得跑一趟']]; // of an outing, by what it takes (1 to 5); three is not worth a word
  var WHY_THING = { go: ['This place is ', '这地方'], stay: ['Staying in is ', '在家'], eat: ['This dish is ', '这道'], drink: ['This drink is ', '这杯'] };
  function whyOf(card, k) { // the tags and the effort a heard reason may claim of the pick in slot k: [{ tag } or { effort }], two at most
    var it = card.picks[k], m = MOODS[card.mood] || MOODS.calm, out = [], i, ef;
    if (!it) return out;
    for (i = 0; i < m.styles.length && out.length < 2; i++) if (it.styles && it.styles.indexOf(m.styles[i]) >= 0 && WHY_STYLE[m.styles[i]]) out.push({ tag: m.styles[i] });
    if (k === 'go' && out.length < 2) { ef = Math.round(effortOf(it)); if (WHY_EFFORT[ef]) out.push({ effort: ef }); }
    if (!out.length && it.styles) for (i = 0; i < it.styles.length && !out.length; i++) if (WHY_STYLE[it.styles[i]]) out.push({ tag: it.styles[i] }); // it shares nothing with the mood: its own first word
    return out;
  }
  function heardReasons(card, zh, reasons) { // the chart's reason for a slot stands only where the chart had most say AND the pick carries what the reason claims; otherwise the card says whom it listened to, and what of the pick answers that
    var i = zh ? 1 : 0, e = card.energy === undefined ? null : card.energy, m = MOODS[card.mood] || MOODS.calm, out = {};
    var heard = (e === null ? HEARD.mood : HEARD.both)[i].replace('{M}', zh ? m.zh : m.en.toLowerCase()).replace('{N}', e === null ? '' : Math.round(1 + 4 * e));
    ['go', 'eat', 'drink'].forEach(function (k) {
      if (card.lead[k] === 'chart' && carriesLever(card, k)) { out[k] = reasons[k]; return; }
      var why = whyOf(card, k).map(function (w) { var x = w.tag ? WHY_STYLE[w.tag] : WHY_EFFORT[w.effort]; return k !== 'go' && x.length > 2 ? x[2 + i] : x[i]; }), it = card.picks[k], th = WHY_THING[k === 'go' && it && it.kind === 'stay' ? 'stay' : k][i];
      out[k] = why.length ? heard + (zh ? th + why.join('、') + '。' : ' ' + th + why.join(' and ') + '.') : heard;
    });
    if (card.stayIn) out.go = HEARD.stay[i]; else if (card.near) out.go = HEARD.near[i];
    return out;
  }


  // ---- [stream:guardian] ----
  // One speaker per card day. Rank the very same transits that inform the twelve
  // readings, relative to each moving planet's allowable orb. The speaker is
  // always the moving body (t). Its natal contact (n) can be in a different house.
  var GUARD_TONE = { 0: 'with', 60: 'kind', 120: 'kind', 90: 'hard', 180: 'hard' };
  function guardianFromTransits(p, sky, readings, preview) {
    var forced = preview && sky.some(function (b) { return b.name === preview; });
    var best = null, distance = Infinity;
    readings.slice(1).forEach(function (house) {
      house.hits.forEach(function (hit) {
        if (hit.kind !== 'angle' || (forced && hit.t !== preview)) return;
        var d = hit.orb / TR_ORB[hit.t];
        if (d < distance) { best = hit; distance = d; }
      });
    });
    // A quiet sky has a lunar guide. Never assign a made-up angle, even in art previews.
    var who = best ? best.t : forced ? preview : 'moon';
    var body = sky.find(function (b) { return b.name === who; });
    return {
      who: who, sign: body.sign, lon: body.lon, house: mod(body.sign - p.houseSign, 12) + 1,
      natal: best && best.n, angle: best && best.angle, orb: best && best.orb,
      tone: best ? GUARD_TONE[best.angle] : 'with', forced: !!forced
    };
  }
  function guardianOfDay(p, ctx, natal) {
    if (!p || !ctx) return null;
    var sky = planets(ctx.jd);
    return guardianFromTransits(p, sky, transitsOf(p, ctx, natal, sky));
  }
  function guardianWords(g) {
    if (!g) return null;
    var en = PLANET_EN[g.who], zh = PLANET_ZH[g.who], sign = SIGNS[g.sign];
    var why = plainWhy(g); // [stream:plain]
    return { why: why, post: [en + ' in ' + sign.en, zh + '在' + sign.zh + '座'] };
  }

  /* The one on duty speaks for the whole day. At every house the bead first says the plain facts (who lives there, how the house stands today), and the
     last line, the large one, is HERS: the same matter, in her own way of speaking. One voice a day, and another one tomorrow. For each house four lines:
     t (today is hard on it), g (kind to it), m (nobody is looking), h (the Moon is in it: the bead has just said that the person's mind is there today, and she answers that). hello: what she says as she
     is shown at the day's beginning, by her humour (beside you, kind, out of temper). wear: how she tells the colour of the day ({C}). soft: on a low day,
     what she says of a house today is hard on (if she has no such lines, her t lines are gentle enough already). Those not yet written speak as the bead. */
  var GUARD_VOICE = {
    saturn: { // a godmother who never smiles: few words, checks your homework, is on your side
      hello: { with: ['I am on duty today. I will be right beside you.', '今天我当班。我就在你旁边看着。'], kind: ['I am on duty today. No complaints so far.', '今天我当班。还行，没什么好挑的。'], hard: ['I am on duty today. Where is your homework.', '今天我当班。作业呢。'] },
      wear: ['Wear {C} today. Don’t ask.', '今天穿{C}。别问。'],
      wear2: ['Wear {C} today, with a little {A}. Don’t ask.', '今天穿{C}，配一点{A}。别问。'],
      soft: [['Not today. Rest. I won’t check.', '今天不查你。歇着。'], ['Leave it. It will still be here.', '这块先放着。跑不了。'], ['Enough for today. The rest tomorrow.', '今天够了。剩下的明天再说。']],
      house: [null,
        { t: ['One look in the mirror and go. No picking at yourself.', '镜子照一眼就走。今天不许嫌弃自己。'], g: ['You’re in good form. Do the hard thing first.', '今天状态不错。先把难的那件办了。'], m: ['Nobody’s watching you today. Good. Get something done.', '今天没人看你。正好，干点正事。'], h: ['Fine. Then tidy yourself up first.', '行。那就先把自己收拾利索。'] },
        { t: ['Close the cart. Still want it tomorrow? Then we’ll talk.', '购物车关了。明天还想要再说。'], g: ['Ask for the money you’re owed today. Don’t be shy.', '该要的钱今天去要。别不好意思。'], m: ['Nothing about money today. Note what you spent.', '钱这块今天没事。记一笔账就行。'], h: ['Then sit down and go through the accounts.', '那就坐下来，把账对一遍。'] },
        { t: ['Type it, wait half a minute, then send. I’m watching.', '打完字放半分钟再发。我看着呢。'], g: ['That message you owe someone: answer it now.', '欠着没回的那条，现在回。'], m: ['Say less today. Nobody will hold it against you.', '今天少说两句，没人怪你。'], h: ['Think first. Mean each word.', '想清楚再开口。说一句是一句。'] },
        { t: ['If family nags, listen. No answering back.', '家里念叨你，听着。不许回嘴。'], g: ['Call home. Five minutes. It won’t hold you up.', '给家里打个电话。五分钟，不耽误你。'], m: ['Nothing’s wrong at home. Don’t go looking for something.', '家里没事。别没事找事。'], h: ['Then deal with that thing at home.', '那就把家里那件事办了。'] },
        { t: ['Keep that text as a draft. Tomorrow, if you still mean it.', '想发的那条先存着。明天还想发，再发。'], g: ['Go and have fun. I allow it. Back by ten.', '去玩。我批的。十点前回来。'], m: ['No invitation, no matter. Finish your own things.', '没人约就没人约。把自己的事做完。'], h: ['Play, then. Duty first.', '可以玩。先把该做的做完。'] },
        { t: ['Cross off half the list. Start with the worst one left.', '待办划掉一半。剩下的，从最烦的做起。'], g: ['That small thing you’ve put off: ten minutes. Now.', '拖着的那件小事，十分钟。现在做。'], m: ['Do what there is to do. You don’t need me to say it.', '该干什么干什么。不用我说。'], h: ['Good. One at a time, crossed off as you go.', '好。一件一件来，做完一件划一件。'] },
        { t: ['If they snap, don’t snap back. Let them finish.', '对方说话冲，你别接。等人家说完。'], g: ['Something to settle with them? Speak today.', '有事要商量，今天开口。今天说得通。'], m: ['Everyone’s busy. No reply doesn’t mean trouble.', '各忙各的。没回消息不是出事了。'], h: ['Then eat together. Don’t just think about it.', '那就一起吃顿饭。别光想。'] },
        { t: ['Look up when the payment is due. Now.', '哪天还款，现在去看。别等着扣滞纳金。'], g: ['What you’re owed: mention it today. No shame in it.', '别人欠你的，今天提。不丢人。'], m: ['No going through old accounts today. Nothing new there.', '旧账今天不翻。翻也翻不出新的。'], h: ['Good. List them, one by one.', '好事。一笔一笔列出来。'] },
        { t: ['Leave ten minutes early. Check the traffic first.', '出门早走十分钟。路况先看。'], g: ['That place you want to go: look at tickets today.', '想去的地方，今天把票看了。'], m: ['You needn’t study today. I’ll pretend I didn’t see.', '今天不学也行。我当没看见。'], h: ['All right. Set the date first.', '可以。先把日子定下来。'] },
        { t: ['Read your inbox first. Don’t wait for the boss.', '邮件先看。别等老板来找你。'], g: ['Hand in what’s finished today. Stop changing it.', '做完的东西今天交。别再改了。'], m: ['Nobody’s watching today. All the same: don’t be late.', '今天没人盯着。别的不说，别迟到。'], h: ['That I like to hear.', '这我爱听。'] },
        { t: ['If the group chat turns ugly, stay out. Watch.', '群里吵起来，你别下场。看着。'], g: ['If there’s a plan, go. Don’t stay past midnight.', '有局就去。别拖到十二点。'], m: ['No invitations is normal. It isn’t about you.', '没人约很正常。不是你的问题。'], h: ['Go. Split the bill.', '去吧。记得 AA。'] },
        { t: ['No phone in bed tonight. I said so.', '今晚手机不上床。我说的。'], g: ['Early to bed. You’ll sleep, for once. Don’t waste it.', '今天早睡。难得睡得着，别浪费。'], m: ['Sleep if you’re sleepy. If not, lie down anyway.', '困了就睡。不困也躺着。'], h: ['Granted.', '准了。'] }]
    },
    moon: { // an elder sister, a mother: gentle, and she says a great deal (her h lines are BEAD_MOON, set in below)
      hello: { with: ['I am with you today. Right here.', '今天我陪着你，就在你身边。'], kind: ['I am on duty today. Come, tell me everything.', '今天我当班。来，慢慢跟我说。'], hard: ['I am on duty today. I am a little worried about you.', '今天我当班。我有点担心你。'] },
      wear: ['Wear a little {C} today. It suits you.', '今天身上带一点{C}吧，衬你。'],
      wear2: ['Wear {C} today, and a little {A}. It suits you.', '今天穿{C}，再带一点{A}吧，衬你。'],
      house: [null,
        { t: ['If you don’t like the mirror today, skip it. All right?', '今天要是看自己不顺眼，就先别照镜子了，好不好？'], g: ['You look so well today. Go out and be seen.', '今天气色真好。出门让人看看，别藏着。'], m: ['Nobody is watching you today. Be however you like.', '今天没人盯着你，想怎么待着就怎么待着。'] },
        { t: ['Leave it in the cart for now, all right? We’ll look tomorrow.', '想买的先放一放，好不好？明天再看一眼。'], g: ['The money that is yours: ask for it today. No shame in it.', '该是你的钱，今天去要回来，不丢人的。'], m: ['Don’t worry about money today. Eat, drink.', '钱的事今天不用操心，该吃吃该喝喝。'] },
        { t: ['Hold the words a moment. Say them when you’re ready.', '话到嘴边先停一停，想好了再说，不急的。'], g: ['That message you never answered: they are waiting.', '一直没回的那条消息，今天回了吧，人家在等呢。'], m: ['If you don’t feel like talking today, don’t.', '今天不想说话就不说，没人会怪你的。'] },
        { t: ['If family says something, don’t take it to heart.', '家里要是说了你什么，别往心里去，好不好？'], g: ['Call home. They won’t say so, but they are waiting.', '给家里打个电话吧。他们嘴上不说，其实在等。'], m: ['Nothing is the matter at home. Get on with your day.', '家里今天没什么事，你安心忙你的。'] },
        { t: ['Don’t send it yet. Sleep on it. Tomorrow I won’t stop you.', '那条先别发，放一晚上。明天还想发，我不拦你。'], g: ['Go and see whoever you want to. Asking is easy today.', '想见谁就去见吧，今天开口一点都不难。'], m: ['A slow reply doesn’t mean they don’t care. Don’t brood.', '对方回得慢，不是不在乎。别一个人瞎想。'] },
        { t: ['If it is too much, put half of it down.', '事情太多就先放下一半，剩下的慢慢来。'], g: ['That little thing you’ve put off almost does itself today.', '拖了很久的那件小事，今天顺手就做了。'], m: ['Do two things fewer today. I won’t tell anyone.', '今天少做两件也没关系，我不告诉别人。'] },
        { t: ['If they are sharp today, it isn’t about you. Give way a bit.', '对方今天说话冲，不是冲你。先让一让，好不好？'], g: ['Something to say to them? Today they will hear it.', '有话想跟那个人说，今天说吧，听得进去的。'], m: ['Everyone is busy today. It doesn’t mean you’re not missed.', '各忙各的一天。没回消息不是不想你。'] },
        { t: ['Look up when it falls due. Then it is less frightening.', '欠着的先看一眼哪天到期，看完就不怕了。'], g: ['That thing weighing on you: tell someone you trust.', '压在心里的那件事，今天找个信得过的人说说。'], m: ['No old accounts today, all right? They won’t shrink.', '旧账今天不翻了，好不好？翻了也不会少。'] },
        { t: ['Leave a little early today. Take the road slowly.', '今天出门早一点走，路上慢慢的，不赶。'], g: ['That place you keep wanting to go: look. Looking is free.', '一直想去的那个地方，今天看看票吧，看看不要钱。'], m: ['Don’t study if you don’t feel like it. A day off is fine.', '今天不想学就不学，歇一天不会变笨的。'] },
        { t: ['Say a little less at work today. Come home early.', '今天工作上少说一句是一句，早点回来。'], g: ['Hand it in today. It is already good. Stop changing it.', '做好的东西今天交出去吧，已经很好了。'], m: ['Nobody is watching today. Go slowly. Unfinished is fine.', '今天没人盯着你，慢慢做，做不完也没事。'] },
        { t: ['If a friend is busy, it isn’t that they don’t like you.', '朋友要是没空，不是不喜欢你。问一句就知道了。'], g: ['Whoever comes to mind, write to them. They think of you too.', '想起谁就给谁发个消息吧，对方也正想着你呢。'], m: ['No plans today is fine too. Stay in. Take it easy.', '今天没人约也好，在家待着，舒舒服服的。'] },
        { t: ['Phone far away tonight, all right? I’ll leave a light on.', '今晚手机放远一点，好不好？灯我给你留着。'], g: ['Go to bed early today. Tonight you will sleep deep.', '今天早点睡吧，今晚这一觉会很沉。'], m: ['Sleep if you’re sleepy. If not, lie down. Think of nothing.', '困了就睡，不困就躺着，什么都不用想。'] }]
    },
    sun: { // a patron who is proud of you: head up, stand tall, the light is yours
      hello: { with: ['I am on duty today. Stand by me. The light is yours.', '今天我当班。站我旁边，光都是你的。'], kind: ['I am on duty today. Head up. Let me look at you.', '今天我当班。抬头，让我好好看看你。'], hard: ['I am on duty today. You are slouching again. Up.', '今天我当班。你又驼着背。挺起来。'] },
      wear: ['Wear {C} today. You carry it well. Stand tall.', '今天穿{C}。你压得住。站直了穿。'],
      wear2: ['Wear {C} today, a touch of {A}. Stand tall.', '今天穿{C}，配一点{A}。站直了穿。'],
      soft: [['You needn’t hold your head up today. Lean back. I won’t look.', '今天不用抬头。靠着坐一会儿，我不看。'], ['I’ll hold this one up for you today. You sit down.', '这块今天我替你撑着。你坐下。'], ['Be dim today if you like. I’ll do the shining. Lie down.', '今天暗一点也没事。亮的事有我。去躺会儿。']],
      house: [null,
        { t: ['Head up. Off day or not, it’s still you. Shoulders back. Go.', '抬头。状态差一点也是你。肩膀打开，出门。'], g: ['You look splendid today. Trust my eye. Walk down the middle.', '今天你好看，我的眼光错不了。走中间，别贴墙。'], m: ['Nobody’s looking at you today. I am. Brush your hair anyway.', '今天没人看你。我看着。照样把头发梳好。'], h: ['Quite right. Then back straight, and lift your chin.', '应该的。先把背挺直，下巴抬起来。'] },
        { t: ['You don’t need it to shine. Take it out of the cart.', '你不靠那一件撑场面。把它移出购物车。'], g: ['You deserve the best. Order the dish you really want today.', '你值得好的。今天吃饭，点你真想吃的那个。'], m: ['Money’s quiet today. Be generous. Buy yourself a good tea.', '钱今天没事。大方点，请自己喝杯好茶。'], h: ['Then think about it openly. Add up this week’s spending.', '那就大大方方地想。先把这周花的加一遍。'] },
        { t: ['Words come out sharp today. Type it. Stand up straight. Send.', '今天话容易说急。打完字，先站直，再按发送。'], g: ['Head up. Send that email. It’s good, you know.', '抬头。把那封邮件发了。写得好着呢。'], m: ['No need to speak today. If you do, look them in the eye.', '今天不必开口。要开口，就看着人的眼睛说。'], h: ['Then say it. Loud enough, and clear. Send the first line.', '那就说出来。大点声，说清楚。先发第一句。'] },
        { t: ['If home scolds you today, be gracious. Say: I know.', '家里说你两句，你大气点。回一句：知道了。'], g: ['Call home. Boast a little: tell them what you’re proudest of.', '给家里打个电话。报喜，挑一件最得意的说。'], m: ['All quiet at home. Open your curtains. Let the light in.', '家里今天没事。把窗帘拉开，屋里亮堂点。'], h: ['So you should. Send home a photo. One where you look grand.', '该惦记。发张近照回去，挑你最神气的那张。'] },
        { t: ['Head up. My people don’t chase. Don’t send that today.', '抬头。我的人不追着问。那条消息，今天不发。'], g: ['Today you need only show up. Whoever you’d like to see: ask.', '今天你往那一站就够了。想约谁，开口约。'], m: ['No invitation? Their loss. Head up. Pick a film. Watch it.', '没人约，是他们没眼光。抬头，挑部电影自己看。'], h: ['Go. Dress for it. A look in the mirror at the door. Smile.', '去。打扮好了再去。出门前照一眼镜子，笑。'] },
        { t: ['No heap of chores can bend you. Do the nearest one first.', '琐事再多也压不弯你。先做手边那一件。'], g: ['Your hands are sure today. Polish the desk till it shines.', '今天手顺。把桌子擦了，擦到能照见你。'], m: ['Chores let you be today. Don’t slump. Line up your shoes.', '琐事今天不找你。也别瘫着，去把鞋摆齐。'], h: ['Very well. You do small things well too. Wash that cup first.', '也好。小事你也做得漂亮。先把那只杯子洗了。'] },
        { t: ['They’re cross today. Give way once. You lose nothing by it.', '对方今天脾气大。你让一句，不掉价。就一句。'], g: ['I praise you. You praise them. Once, to their face. Mean it.', '我夸你，你也夸夸人家。当面，一句，要真心的。'], m: ['Everyone’s busy today. Eating alone? Lay the table properly.', '身边人今天都有事。你一个人吃饭，也把桌子摆好。'], h: ['Good. Don’t keep it to yourself. Text them: thinking of you.', '好啊。别藏着，现在发一句：想你了。'] },
        { t: ['You can owe and still hold your head up. Find the due date.', '欠着钱也照样抬头。去查清哪天还，就这一步。'], g: ['Pay off one debt today, even the smallest. Then walk tall.', '欠的账今天还一笔，哪怕最小的。还完抬头走。'], m: ['Old accounts are quiet today. Don’t stoop to them. Close it.', '旧账今天没人提。你也别低头去翻。合上。'], h: ['Brave of you to look. On paper, write down the biggest one.', '敢看这个，有胆量。拿张纸，写下最大那一笔。'] },
        { t: ['Arriving at a run doesn’t suit you. Leave ten minutes early.', '跑着进门不好看。今天早十分钟出发。'], g: ['A clear head today. What you want to learn: open page one.', '今天脑子清亮。想学的那样东西，翻开第一页。'], m: ['No journeys today. Stand tall at the window. Look far.', '今天不用远行。到窗边站直了，往远处看一眼。'], h: ['Good. You belong in big places. Go and find your passport.', '好。你本来就该去大地方。先把护照找出来。'] },
        { t: ['Criticised? Head up. Hear it out. Write one thing down.', '挨了批评也别缩。抬头听完，记下一条就够。'], g: ['The light is on you today. Put your name on it. Hand it in.', '今天灯打在你身上。做好的那份，写上名字交了。'], m: ['No applause today. Do it well anyway, and tell yourself so.', '今天没人鼓掌。照样做漂亮。做完自己说声好。'], h: ['Now that is more like it. Head up. The big one: begin now.', '这才像话。抬头。最要紧的那件，现在动手。'] },
        { t: ['If someone’s snide in the group chat, eyes up. Mute it.', '群里有人说酸话，你不低头看。先静音。'], g: ['If they ask you, go. Not the corner. Sit where the light is.', '有人叫你就去。进门别站角落，往亮处坐。'], m: ['Nobody calls today. You haven’t dimmed. Text an old friend.', '今天没人叫你。不是你暗了。给老朋友发句话。'], h: ['Then you lead. Say it in the group: I’ll book the table.', '那就你来牵头。群里说一句：我来订位。'] },
        { t: ['No standing tall tonight. Phone outside the door. Lie down.', '今晚不用撑着。把手机放到门外，躺下。'], g: ['Tonight’s sleep is your reward. Lights out early.', '今晚这一觉是赏你的。早点关灯，躺好。'], m: ['Nobody comes calling today. Good. Dim the lamp. Sit a while.', '今天没人来找你。清静。把灯调暗，坐一会儿。'], h: ['Then leave the stage. You’ve shone enough. Close the door.', '想退场就退场，你今天亮够了。把门带上。'] }]
    },
    mercury: { // a messenger who knows all the gossip: talks fast, counts things off, cannot keep a secret
      hello: { with: ['Hey, listen—I’m on duty today. Where you go, I go.', '诶我跟你说——今天我当班，你走哪我跟哪。'], kind: ['I’m on duty today. Good mood, quick feet. Just shout.', '今天我当班。心情好，跑得快。有事喊我。'], hard: ['I’m on duty today. My tongue’s loose. Don’t copy me.', '今天我当班。我今天嘴快，你别学我。'] },
      wear: ['Wear {C} today. I asked around. That’s the one.', '今天穿{C}。我打听过了，就它。'],
      wear2: ['One, wear {C}. Two, a little {A}. I asked.', '一，穿{C}；二，配点{A}。我打听过了。'],
      soft: [['Hey, listen—no, never mind. Not today. Put your feet up.', '诶我跟你说——算了，今天不说。你歇会儿。'], ['I’ll sit on the news from here. It keeps till tomorrow.', '这块的消息我先压着。明天再报，不急。'], ['One, leave it. Two—there is no two. That’s the list.', '一，放着；二，没有二。就这一条。']],
      house: [null,
        { t: ['Hey, listen—the mirror tells tales today. Ignore it. Go.', '诶我跟你说——镜子今天造你的谣。别信，出门。'], g: ['You look good today. I heard—never mind who. Take a photo.', '今天气色好，我都听说了——谁说的不告诉你。拍张照。'], m: ['You’re not in the news today. Quick, change your avatar.', '今天没你的新闻。趁没人看，把头像换了。'], h: ['Fine, you’re today’s headline. Wash your face. Look alive.', '行，那今天头条就是你。先洗把脸，精神点。'] },
        { t: ['Don’t pay yet. See what it costs elsewhere—go on, I’ll wait.', '先别付款。去搜搜别家卖多少——快去，我等你。'], g: ['Hey, listen—that refund. Chase it today. One line will do.', '诶我跟你说——该退的那笔款，今天去催一句。'], m: ['Money’s quiet. Oh—that auto-renewal of yours. Go and look.', '钱这块没动静。对了，你那个自动续费——去看一眼。'], h: ['Easy. One, check your balance. Two, then plan the next meal.', '那好办。一，查余额；二，再想下顿吃什么。'] },
        { t: ['Check who it’s going to before you send. I’ve got that wrong.', '发之前看一眼发给谁。别发错群，我发错过。'], g: ['Hey, listen—today you talk better than I do. Make that call.', '诶我跟你说——今天你嘴比我顺。那通难打的电话，打。'], m: ['Nobody’s after you today. Rare. Go and clear your unread.', '今天没人找你。稀奇。趁机把未读清一清。'], h: ['Now that I know about. Read it to me before you send it.', '巧了，这我在行。要发的那条，先念给我听。'] },
        { t: ['Home has a lot to say today. Mm, yes, right. Don’t argue.', '家里今天话多。你就嗯、对、好，别抬杠。'], g: ['There’s news at home. I can smell it. Call and ask.', '家里肯定有新鲜事，我闻着了。打个电话问问。'], m: ['No word from home. So you be the news—send them a sticker.', '家里没消息。行，那你当消息——发个表情过去。'], h: ['What are you waiting for? Open the family chat. Report in.', '那还想什么。打开家里的群，报个到。'] },
        { t: ['Hey, listen—no reply yet? Don’t send three more. Wait.', '诶我跟你说——对方没回，别连发三条。等着。'], g: ['If someone asks, go. Nobody asks? You ask. It’s one line.', '有人约就去。没人约？你约啊，发一句的事。'], m: ['No gossip today. Not even yours. Anyway—watch one episode.', '今天没八卦，包括你的。不说这个——找部剧，看一集。'], h: ['Oh, there’s a story. Time and place: send them now.', '哟，有情况。时间地点，现在发过去。'] },
        { t: ['One, read the top three on your list. Two, ignore the rest.', '一，待办只看前三条；二，后面的装没看见。'], g: ['Hey, listen—errands fly today. That parcel: go and get it.', '诶我跟你说——今天跑腿特顺。那个快递，去取了。'], m: ['No new chores today. Smallest old one. Two minutes and out.', '今天没新活儿。旧的挑个最小的，两分钟完事，走人。'], h: ['Right. I’ll time you. Start with a five-minute one.', '成，我给你掐表。先来件五分钟的。'] },
        { t: ['They’re prickly today. Say fine and stop there.', '那位今天话里带刺。回个好的，完事，别展开。'], g: ['Seen something funny? Send it to them. They’ll laugh today.', '看到什么好笑的，转给那位。今天接得住。'], m: ['Not a peep from them today. Just busy. Don’t check up.', '那位今天没动静。忙着呢，不是有事。别查岗。'], h: ['Then stop talking to me. Text them: dinner tonight?', '那就别跟我聊了。发一句：晚上一起吃？'] },
        { t: ['Hey, listen—when’s that payment due again? Go and check.', '诶我跟你说——还款日是哪天来着？现在去查。'], g: ['Something on your chest? Tell someone discreet. So, not me.', '有话憋着？今天找个嘴严的说。不是我，我嘴不严。'], m: ['No scoop here today. I checked. Leave the old chats alone.', '今天没料可爆。真的，我问了一圈。聊天记录别翻。'], h: ['Oh? Which one is—no, I won’t ask. Open the statement. Look.', '哦？是哪件——算了我不问。账单打开看一眼。'] },
        { t: ['One, keys. Two, phone. Three, charger. Then you may leave.', '一，钥匙；二，手机；三，充电线。数完再出门。'], g: ['You’re quick today. That thing you never got—read it again.', '今天脑子快。那个一直没看懂的——再看一遍。'], m: ['Nothing new out there today. I ran round and looked. Stay in.', '外头今天没新鲜事，我跑过一圈了。你歇着。'], h: ['Where to? Tell me. Look up how to get there. One minute.', '想去哪？说。先搜一下怎么去，一分钟。'] },
        { t: ['Quiet in the work chat today. Say noted. No exclamation mark.', '工作群今天少接话。回个收到，别加感叹号。'], g: ['Hey, listen—they’ll hear you out today. That idea: pitch it.', '诶我跟你说——今天你说话有人听。那个想法，提。'], m: ['Nobody’s mentioned you today. That’s good. Leave on time.', '今天没人提你。别慌，这是好事。准点下班。'], h: ['Look at you. Red dot on the inbox first. Then greatness.', '行啊你。先把邮箱那个红点点掉，再谈大事。'] },
        { t: ['Whatever gossip you hear today stops with you. Don’t be me.', '今天听来的闲话，到你这儿为止。别学我。'], g: ['The group chat’s lively. Pop in. Send that meme you saved.', '群里今天热闹。冒个泡，发个你存的表情包。'], m: ['No plans today. Me neither. Go and like someone’s post.', '今天没局。我也没局。给谁的朋友圈点个赞得了。'], h: ['Simple. Shout in the group: who’s free this weekend?', '那简单。群里喊一嗓子：这周末谁有空？'] },
        { t: ['Hey, listen—I’ll take tonight’s messages. Phone off. Sleep.', '诶我跟你说——今晚的消息我替你收着。关机，睡。'], g: ['Alone is good today. I’ll hush—shut the door, play a song.', '今天一个人待着正好。我不吵你——门关上，听首歌。'], m: ['Hey, listen—no. Nothing. Not a word here today. Daydream.', '诶我跟你说——没了。这块今天真没消息。发会儿呆。'], h: ['Got it, I’m too loud. Shutting up. Phone face down.', '懂了，嫌我吵。我闭嘴。你把手机扣过去。'] }]
    },
    venus: { // lazy and lovely: pretty comes first, something sweet, lie down
      hello: { with: ['I’m on duty today. Sit by me. You photograph better.', '今天我当班呀。坐我旁边，拍照显你好看。'], kind: ['I’m on duty today. Good mood. Dinner somewhere pretty.', '今天我当班。心情好，带你去个漂亮地方吃饭。'], hard: ['I’m on duty today. Bad mood. Don’t ruin my make-up.', '今天我当班。心情不美，别惹我，妆会花。'] },
      wear: ['Wear {C} today. Pretty comes first.', '今天穿{C}嘛。好看最重要。'],
      wear2: ['Wear {C} today, a touch of {A}. Pretty comes first.', '今天穿{C}，再配一点{A}嘛。好看最重要。'],
      soft: [['Let’s not look at this one today. It only upsets you.', '这块今天不看了嘛。看了闹心，咱不看。'], ['Leave it. Eat something sweet. I can’t be bothered either.', '先搁着。吃口甜的嘛，这事我也懒得管。'], ['Nobody gets to bother you today. Not this, either. Lie down.', '今天谁也别想为难你，这块也不行。躺着嘛。']],
      house: [null,
        { t: ['Hair won’t behave? Take ten more minutes. So you’re late.', '头发不听话就多弄十分钟。迟到就迟到嘛。'], g: ['Shame to waste that face today. Take a picture. Keep it.', '今天这张脸不拍可惜了呀。拍一张，存着。'], m: ['Nobody’s looking? Look good anyway. Do your brows at least.', '没人看也要好看。至少把眉毛画了。'], h: ['Quite right. Take your time at the mirror. I won’t rush you.', '这就对了呀。镜子多照一会儿，我不催你。'] },
        { t: ['Not the pricey one today: bookmark it. The little cake, yes.', '今天花钱容易后悔。贵的先收藏，小蛋糕照买嘛。'], g: ['Good eye today. The one you keep going back to: buy it.', '今天眼光好。看了好久的那件，下单嘛。'], m: ['No sums today. Order a proper lunch. Don’t make do.', '今天不用算钱。午饭点个好的嘛，别凑合。'], h: ['Want it? Buy it. The tasty one first, then the pretty one.', '想要就买。先买那个好吃的，再买那个好看的。'] },
        { t: ['Tongue-tied today? Don’t type. Send a sticker. Cute will do.', '今天嘴笨就别打字了，发个表情包，可爱就行。'], g: ['You’re all honey today. Compliment someone. They’ll remember.', '今天嘴甜。挑个人夸一句嘛，人家能记好久。'], m: ['No messages? Put up a prettier profile picture. Let them ask.', '没人发消息？那换个好看的头像嘛，等他们来问。'], h: ['Then say it. Too lazy to type? Voice note. You sound lovely.', '那就说呀。懒得打字就发语音，你声音好听。'] },
        { t: ['Family nagging? I won’t hear it. Say mm and shut your door.', '家里说你，我可不爱听。嗯两声，回屋关门。'], g: ['Go on, be the baby: tell home you’re craving their cooking.', '跟家里撒个娇嘛：就说馋家里的菜了。'], m: ['Quiet at home. Light a candle. Make the room pretty.', '家里今天清静。点个香薰，把屋子弄好看点。'], h: ['Then make the place prettier. Buy flowers on the way home.', '那就把家里弄好看点呀。回去路上买束花。'] },
        { t: ['Don’t text first today. You’re the pretty one. Let them fret.', '今天别先发消息。你好看，该着急的不是你。'], g: ['Go out today. Ask the one who flatters you, not the killjoy.', '今天去玩嘛。约那个会夸你的人，别约扫兴的。'], m: ['Nobody’s asked? Their loss. Face mask, one episode.', '没人约？他们的损失。敷个面膜，追部剧。'], h: ['At last, something that matters. Ask them now. Don’t wait.', '总算想点正经事了呀。现在就约，别等人家开口。'] },
        { t: ['Chores are a bore today. Do one. You never saw the rest.', '今天活儿烦人。挑一件做，剩下的装没看见嘛。'], g: ['Tidy one shelf of the wardrobe today. Pretty things in front.', '今天干活不累。衣柜理一格，好看的挂前头。'], m: ['Nothing has to be done today. Go and get your nails done.', '今天没什么非做不可的。去做个指甲嘛。'], h: ['Must you? Fine. One chore done, one sweet bite.', '非想这个呀？行吧。做完一件，吃口甜的。'] },
        { t: ['If they vex you, don’t fight. Too tiring. Wait to be coaxed.', '对方今天气你？不吵，吵架累。晾一会儿，等人来哄。'], g: ['Want their company today? Say so, darling. Who’d refuse you?', '今天想让人陪就直说嘛。你开口，谁舍得不来。'], m: ['They’re busy today. Just as well. No sharing the good bits.', '今天人家都忙。也好，好吃的不用分人了。'], h: ['Say so, then. Why hold it in? Send three words: I miss you.', '想就说呀，憋着干嘛。发三个字：想你了。'] },
        { t: ['The bill isn’t pretty today. One eye shut, one quick look.', '今天账单不好看。闭一只眼看一下嘛，就一下。'], g: ['Who owes you a dinner? Collect today. Pick the pricey place.', '谁欠你一顿饭？今天去讨。挑贵的那家嘛。'], m: ['Nobody’s prying today. Keep your secret. Mystery suits you.', '今天没人套你话。秘密接着捂，捂着显得你神秘。'], h: ['How tiring. Pay off the smallest one. Then think no more.', '想这个多累呀。先还最小的那笔，还完就不想了。'] },
        { t: ['Travel’s a bother today. Take a cab. Why crease your clothes?', '今天路上不顺。打车吧，衣服挤皱了多不值。'], g: ['Book that trip today. Go on. Window seat, for the photos.', '想去的地方今天订嘛。要靠窗的，拍照好看。'], m: ['No study today, no scolding. Buy a pretty pen. Call it prep.', '今天不学也没人说你。买支好看的笔嘛，算预习。'], h: ['Then take the books out. Find a pretty coffee shop.', '那就出门学嘛。挑家漂亮的咖啡店，带上书。'] },
        { t: ['Can’t finish today? Don’t. Leave on the dot, no looking back.', '今天干不完就不干完呗。到点就走，头也别回。'], g: ['Show your work today. Name on it, large. Wait for the praise.', '做好的今天亮出来嘛。名字写大点，等着听夸。'], m: ['Nobody’s checking today. Go on, slack. Order the milk tea.', '今天没人查你。摸会儿鱼，奶茶点上。'], h: ['So ambitious. Fine. Something pretty on the desk first.', '这么上进呀。行，桌上先摆点好看的，坐得住。'] },
        { t: ['Group chat’s in a temper. Mute it. Go look at pretty things.', '群里今天火气大。静音，刷点养眼的去。'], g: ['Whoever asks you today, go. Stand in the middle of the photo.', '今天谁叫你都去。合照站中间，别躲边上。'], m: ['No plans today. One less outfit to choose. The sofa is yours.', '今天没局。省得挑衣服了呀，沙发归你。'], h: ['Then round them up. You pick the place. Pick a pretty one.', '那就攒个局嘛。地方你挑，挑个漂亮的。'] },
        { t: ['If sleep won’t come, no sheep. Plan what to wear tomorrow.', '今晚要是睡不着，别数羊。想想明天穿什么嘛。'], g: ['Sleep comes easy tonight. Bath first. Beauty is mostly sleep.', '今晚好睡。洗得香香的再躺，美人都是睡出来的。'], m: ['No one will disturb you today. Hit snooze. Ten more minutes.', '今天没人吵你。闹钟按掉嘛，再眯十分钟。'], h: ['Funny, me too. Whoever calls, we’re not going. We lie here.', '巧了，我也是。谁叫都不去，一块儿躺着嘛。'] }]
    },
    uranus: { // the contrary one: do it backwards, try it, do not ask
      hello: { with: ['I’m on duty today. Beside you. On the left. No, right.', '今天我当班。就在你旁边。左边。不，右边。'], kind: ['I’m on duty today. Surprise. Now do it all backwards.', '今天我当班。没想到吧。来，全反着来。'], hard: ['I’m on duty today. Cross. Where are your keys? Kidding.', '今天我当班。烦。你钥匙呢？逗你的。'] },
      wear: ['Wear {C} today. Somewhere nobody expects it.', '今天穿{C}。穿在没人想到的地方。'],
      wear2: ['Wear {C} today. Hide {A} where nobody expects it.', '今天穿{C}，{A}藏在没人想到的地方。'],
      soft: [['Skip this one today. Don’t ask. I won’t ask you either.', '这块今天跳过。别问。我也不问你。'], ['Other way round today: nothing to try. Just sit.', '今天反着来：什么都不用试。坐着就行。'], ['I’ve hidden this one. Back tomorrow. Or the day after.', '这事我先藏起来。明天还你。也可能后天。']],
      house: [null,
        { t: ['Mirror’s off today? Part your hair the other way. Try it.', '镜子里那位今天不对劲？头发换一边分。试试看。'], g: ['You’re on form today. That thing you never dare wear: today.', '今天状态好。那件一直不敢穿的，就今天穿。'], m: ['Nobody’s noticing you today. Odd socks. Don’t ask.', '今天没人注意你。袜子穿两只不一样的。别问。'], h: ['Fine. Do the mirror backwards: the bit you like first.', '行。照镜子反着来：先看顺眼的那处。'] },
        { t: ['Want to buy? Sell first today. List one old thing. Don’t ask.', '想买？今天先卖。挂一件旧的出去。别问。'], g: ['Eat something new today. Last line of the menu. Try it.', '今天点个没吃过的。菜单最后一行，试试看。'], m: ['Money’s quiet. See what you bought this day last year. Funny.', '钱今天没动静。翻翻去年今天买了什么。好玩。'], h: ['Then shop backwards. Bad reviews first, pictures after.', '那就反着买。先看差评，再看图。'] },
        { t: ['Texts go wrong today. Other way round: pick up and call.', '今天打字容易说拧。反着来，直接打电话。'], g: ['The message nobody expects you to answer: answer it. Boo.', '那条谁都以为你不会回的，今天回。吓他一跳。'], m: ['Quiet phone today. Send one sticker to someone from ages ago.', '今天没人找你。那你找个八百年没聊的，发个表情。'], h: ['Say it backwards. Last sentence first. No build-up.', '倒着说。最后那句先说，不铺垫。'] },
        { t: ['Family nags? Don’t argue. Say: fair point. Watch them blink.', '家里说你？不顶嘴。回一句：有道理。看他们愣不愣。'], g: ['Call home. Today you ask: what were they like at your age?', '给家里打电话。今天换你问：问件他们年轻时的事。'], m: ['Home’s quiet today. Turn your chair round. It’s a new room.', '家里今天没事。椅子换个朝向坐，屋子就新了。'], h: ['Good. Send home something they’d never expect. Small will do.', '正好。给家里寄样他们想不到的，小的就行。'] },
        { t: ['That text: send it to yourself today. Read it again tomorrow.', '憋不住要发的那条，先发给自己。明天再看像不像话。'], g: ['Go out today. Eyes shut, finger on the map: there. Don’t ask.', '今天去玩。地方闭着眼在地图上点一个。别问。'], m: ['Nobody’s asked. Put on a film you’d never pick. Ten minutes.', '今天没人约。看部你绝不会点的片子，十分钟就行。'], h: ['Then swap the order. Play first, work after. Try it.', '那顺序倒过来。先玩，再干活。试试看。'] },
        { t: ['Too much on the list? Do it backwards. Bottom one first.', '待办太多？倒着做。从最后一条开始。'], g: ['The thing you keep putting off: time it. Five minutes, I bet.', '一直拖的那件，今天掐表做。赌它不到五分钟。'], m: ['Quiet day for chores. Teeth: use the other hand. Don’t ask.', '今天琐事没人管。换只手刷牙。别问。'], h: ['Draw lots. Whichever comes up, do that one. No choosing.', '抓阄吧。抓到哪件做哪件，别挑。'] },
        { t: ['They’re prickly today? Don’t bite. Just ask: are you hungry?', '那位今天带刺？不接。反问一句：你是不是饿了。'], g: ['Trade places today. The one who never picks dinner picks.', '今天跟那位换着来。平时谁挑馆子，今天换人。'], m: ['Everyone’s busy today. Leave them a note. Handwritten.', '今天谁也顾不上谁。给那位留张纸条，手写的。'], h: ['Ask them something you’ve never asked. The odder the better.', '那就问那位一个没问过的问题。越怪越好。'] },
        { t: ['No dodging bills. Other way round: scariest one first.', '账单别躲。反着来，先看最吓人的那张。'], g: ['Some small sum you owe: send it today. No warning.', '欠人的小钱，今天突然还了。不打招呼，直接转。'], m: ['All quiet here. Change one password. The old one’s too old.', '这块今天没人碰。换个密码吧，旧的用太久了。'], h: ['Set an alarm. Think about it in an hour. Now? No.', '定个闹钟，一个钟头以后再想。现在？不想。'] },
        { t: ['The usual way is slow. Take another road today. Don’t ask.', '老路不顺。今天换条路走。别问。'], g: ['Get off one stop early today. Walk the rest. Try it.', '今天提前一站下车。剩下的走过去，试试看。'], m: ['Nothing on today. Any book, any page. Read one line only.', '今天这块没事。书随便翻一页，只读一行。'], h: ['Good. Study backwards: questions first, the book when stuck.', '好。倒着学：先做题，卡住了再翻书。'] },
        { t: ['Stuck at work today? Stop. Five minutes outside, then back.', '今天活儿卡住？停。下楼转一圈再上来，五分钟。'], g: ['The idea you thought too odd: say it out loud today. Try it.', '那个你嫌太怪的点子，今天说出来。试试看。'], m: ['Nobody’s watching. Lunch at an odd hour. Miss the crowd.', '今天没人盯你。午饭换个点儿吃，跟人错开。'], h: ['First cross off one thing you won’t do today. Yes, backwards.', '那先划掉一件今天不做的。对，反着来。'] },
        { t: ['Group chat fighting? Don’t referee. Post a cat. Try it.', '群里吵？不劝。往里扔张猫的照片。试试看。'], g: ['If anyone asks today, go. Sit by the one you don’t know.', '今天有人叫就去。挑不认识的那个旁边坐。'], m: ['Quiet today. Find a chat where you only lurk. Say one thing.', '今天没人叫你。挑个一直潜水的群，冒个泡。'], h: ['Go. Ask the one least likely to come out. You never know.', '去。约最不可能出来的那个。万一呢。'] },
        { t: ['Can’t sleep? Turn round: pillow at the foot. Don’t ask.', '睡不着？调个头睡。枕头搬到床尾。别问。'], g: ['Alone is easy today. Go and sit somewhere nobody knows you.', '今天一个人正舒服。找个没人认识你的地方坐坐。'], m: ['Rest when you like today. Standing up, even. No. Lie down.', '今天想歇就歇。站着歇也行。算了，躺着吧。'], h: ['Fine. Flight mode for an hour. You’re not in, to anyone.', '行。飞行模式开一小时。谁找都不在。'] }]
    },
    neptune: { // half asleep: dreams of you, forgets, trails off
      hello: { with: ['I’m on duty today. Right beside you… having a doze.', '今天我当班。我就挨着你……打个盹儿。'], kind: ['I’m on duty today. I think I dreamt of you… a nice one.', '今天我当班。我好像梦到你了……是个好梦。'], hard: ['I’m on duty today… foggy. Trust the alarm, not me.', '今天我当班……脑子有点糊。别信我，信闹钟。'] },
      wear: ['Wear {C} today… you wore it in my dream, I think.', '今天穿{C}吧……我梦里你好像就穿这个。'],
      wear2: ['Wear {C} today, with some… what was it? Oh. {A}.', '今天穿{C}，配一点……配什么来着？哦，{A}。'],
      soft: [['I’ll forget this one today… you forget it too.', '这块今天我就当忘了……你也忘了吧。'], ['Let it be today… go and lie down. I’ll lie down too.', '今天不管它……先去躺会儿，我陪你躺。'], ['This one… no, it’s gone. Never mind. Have something warm.', '这事儿……算了，我也想不起来了。喝点热的。']],
      house: [null,
        { t: ['The mirror’s a bit foggy today… don’t lean in. Wash and go.', '镜子今天有点雾……别凑近看。洗把脸就走。'], g: ['You look nice today. Take a picture. I’ll only forget.', '你今天挺好看的。拍一张吧，我怕我转头就忘。'], m: ['Nobody’s looking today. Skip the hairbrush. I think I did.', '今天没人看你。头发不梳也行，我好像也没梳。'], h: ['Mm… have a good stretch, then. I’ll have one too.', '嗯……那先伸个懒腰吧。我也伸一个。'] },
        { t: ['That thing in your cart: don’t you own one already? Go look.', '购物车里那个，你是不是已经有一个了？去翻翻。'], g: ['The one you keep going back to… buy it. I’ve dreamt of it now.', '看了好几回的那个……今天买吧。我都梦见它了。'], m: ['Money’s quiet today… isn’t some coupon about to run out? Look.', '钱今天没什么事……好像有张券快过期了？找找看。'], h: ['I think I dreamt of you… eating noodles. Go and have a bowl.', '我好像梦到你了……梦里你吃的是面。去吃一碗。'] },
        { t: ['Right person on that message? Mine never is… check the name.', '那条消息没发错人吧？我老发错……先看一眼名字。'], g: ['Send what you meant to say. They’ll follow it… even I did.', '想说的那句，今天发吧。人家听得懂……连我都懂了。'], m: ['Quiet today… phone face down. I’m nearly asleep as it is.', '今天没什么人说话……手机扣过去吧。我都快睡着了。'], h: ['What was it you wanted to say… try it on me. I won’t remember.', '想说什么来着……先对着我说一遍。反正我记不住。'] },
        { t: ['If they go on at you at home… just say mm. It’s what I do.', '家里要是念叨你……嗯两声就好。我一直这样。'], g: ['I think I dreamt of your home… someone was cooking. Call them.', '我好像梦到你家了……有人在炒菜。打个电话吧。'], m: ['Nothing at home today… is the laundry still out? Go and see.', '家里今天没事……阳台上是不是还晾着衣服？去瞅瞅。'], h: ['Then head home early… got your keys? Pat your pocket.', '那就早点回去……钥匙带了吧？摸摸兜。'] },
        { t: ['Don’t send that one yet… sleep on it. Sent in a dream counts.', '想发的那条先别发……睡一觉。梦里发过就算了。'], g: ['Ask them out today… where to, I forget. You choose.', '想约的人今天约……去哪儿我忘了。你定。'], m: ['No invitations today. Good, back to your show… where were we?', '今天没人约你。正好，那部剧接着看……看到哪了？'], h: ['Go on, go… take a charger. I always forget mine.', '去吧去吧……充电宝带上。我老是忘。'] },
        { t: ['Too many things… I lost count at three. Just do the first.', '事情太多了……我数到第三件就乱了。你只做第一件。'], g: ['Everything’s easy today. Change the sheets. Better dreams.', '今天干什么都顺手。把床单换了吧，晚上好做梦。'], m: ['Did you water the plant… I forget too. Go and feel the soil.', '花浇了吗……我也不记得。去摸摸土。'], h: ['Then start with whatever’s nearest… which is that? Look down.', '那就从手边那件开始……手边是哪件？低头看看。'] },
        { t: ['If they’re sharp today, assume they’re half asleep… I am.', '对方今天说话冲，你就当人家没睡醒……我就没醒。'], g: ['Take a walk with them today. Slowly, so I can keep up.', '今天跟那个人散个步吧。走慢点，我跟得上。'], m: ['No reply isn’t forgetting you… that’s my job. Stop checking.', '没回你不是忘了你……忘事的是我。别盯着屏幕等。'], h: ['Then ask if they’ve eaten… the only line I know. It works.', '那就问一句吃了吗……我只会这一句。挺管用。'] },
        { t: ['When’s that payment due… I forget. Don’t you. Look it up.', '还款是哪天来着……我忘了，你别忘。去查一下。'], g: ['That thing you lent… a book, or was it money? Ask for it back.', '借出去的那个……是书还是钱？今天要回来吧。'], m: ['Nothing here today. Keep your secret… I talk in my sleep.', '这块今天没事。秘密先别告诉我……我说梦话。'], h: ['Write it down, tear it up… I’ll do the forgetting for you.', '心里那件事……写下来，再撕了。我帮你忘。'] },
        { t: ['Going out today… haven’t you left something? Stop at the door.', '今天出门……是不是落了一样东西？门口站三秒。'], g: ['I think I dreamt of the sea… you were there. Look up the fare.', '我好像梦见海了……你也在。今天查查票吧。'], m: ['No studying today is fine. Keep the bookmark. I’ve lost mine.', '今天不看书也行。书签别弄丢就好，我的全丢了。'], h: ['Open a map… where your finger lands. It’s how I travel.', '翻翻地图吧……手指点到哪儿算哪儿。我常这么走。'] },
        { t: ['Save as you go today. I lost a whole one once. Don’t be me.', '今天记得随手保存。我丢过一整篇，别学我。'], g: ['Hand it in today… change it again and I won’t know it.', '做好的那个今天交吧……再改，我就认不出来了。'], m: ['Nobody’s watching today… stare into space. Then clock out.', '今天没人盯着……可以发会儿呆。下班记得打卡。'], h: ['Mm… I’ll be quiet. Wake me when it’s time. We’ll go together.', '嗯……那我不吵你。到点喊我一声，一起下班。'] },
        { t: ['Whatever the group chat’s on about… I’m lost. Just lurk.', '群里今天吵什么……我没看懂。你也别接，潜着。'], g: ['Whoever comes to mind, text them… I had one. Gone. Be quick.', '想起谁就约谁……我想起来一个，又忘了。你快点。'], m: ['No plans today. Run an early bath. You come out new… I think.', '今天没局，那就早点洗澡。洗完人是新的……好像。'], h: ['Bob up in the group chat. A sticker will do. Words fail me.', '在群里冒个泡吧。发个表情就行，词我也想不出来。'] },
        { t: ['Don’t think it over in bed… it’s gone by morning. Light off.', '今晚睡前别想事……想了也白想，天亮就忘。关灯。'], g: ['Bed early tonight. This I’m good at. Plump the pillow first.', '今晚早点睡，这个我在行。枕头拍松了再躺。'], m: ['Nothing here today. Have a nap, then. I’ll go fir…', '这块今天没事。睡个午觉吧，我先睡……'], h: ['Shut the door. I won’t make a sound… snoring doesn’t count.', '那就把门关上。我不出声……打呼噜不算。'] }]
    },
    pluto: { // the one who ends things: delete, throw out, settle, few words
      hello: { with: ['I am on duty today. Right beside you.', '今天我当班。就在你旁边。'], kind: ['I am on duty today. Good mood. What should go, goes.', '今天我当班。心情不错。该扔的扔。'], hard: ['I am on duty today. Up all night with old accounts.', '今天我当班。旧账翻了一夜。'] },
      wear: ['Wear {C} today. Put the rest away.', '今天穿{C}。别的收起来。'],
      wear2: ['Wear {C} today, a little {A}. Put the rest away.', '今天穿{C}，带一点{A}。别的收起来。'],
      soft: [['Nothing goes today. Keep it all.', '今天不扔。都留着。'], ['Closed today. It opens tomorrow.', '这块今天关门。明天再开。'], ['It needn’t end today. Go to sleep.', '这件不用今天了结。去睡。']],
      house: [null,
        { t: ['Bad photos: delete. Blame the light, not you.', '拍坏的，删。怪光，不怪你。'], g: ['Just right as you are. Change nothing. Go.', '这样正好。别改了。出门。'], m: ['Nobody’s looking. The old T-shirt: one last wear.', '没人看。旧T恤，最后穿一次。'], h: ['Then cut your nails. Nothing extra stays.', '那就剪指甲。多余的不留。'] },
        { t: ['Empty the cart. You won’t miss it.', '购物车清空。你不会想它的。'], g: ['The subscription you forgot: cancel. It remembers you monthly.', '你忘了的订阅，退。它每月都记得你。'], m: ['The expired jar in the fridge: out.', '冰箱里过期的那瓶酱，扔。'], h: ['Check the balance. Once.', '看一眼余额。就一眼。'] },
        { t: ['The half-typed message: delete. You know the ending.', '打了一半的那条，删。结局你知道。'], g: ['The words you owe: send them today. Then you’re even.', '欠着的那句，今天发。两清。'], m: ['The unread dots: mark all read.', '未读的红点，全标已读。'], h: ['The thing you mean to say: say it. Then stop.', '要说的那句，说。说完就停。'] },
        { t: ['If family rakes up old scores, stay out. That’s my job.', '家里翻旧账，你别翻。那是我的活。'], g: ['That drawer: today. What should go, goes.', '那个抽屉，今天清。该扔的扔。'], m: ['The boxes by the door: flatten them.', '门口的快递盒，压扁。'], h: ['Go home. Leave the rest at the door.', '回家。外面的事留在门外。'] },
        { t: ['Don’t scroll their old posts. No answers in there.', '别翻对方的旧朋友圈。里头没答案。'], g: ['Ask them. One sentence.', '想约就约。一句话。'], m: ['The game you never open: uninstall.', '不玩的那个游戏，卸了。'], h: ['Go and play. Endings are mine.', '去玩。结尾归我管。'] },
        { t: ['Trash first. The rest is optional.', '先倒垃圾。别的可以不做。'], g: ['Screenshots: clear them. You’ll never look at one.', '截图，清。你一张也不会再看。'], m: ['Those forty open tabs: close them.', '开着的四十个标签页，关。'], h: ['Start with the oldest. It has waited longest.', '从最旧的做起。它等得最久。'] },
        { t: ['Don’t fight it out today. I’ve seen the ending.', '今天别吵到底。结尾我看过。'], g: ['That business from last time: turn the page. You first.', '上回那件事，翻篇。你先翻。'], m: ['Whether they’re online: don’t watch. Lock the screen.', '对方在不在线，别盯。锁屏。'], h: ['Go and see them. Face to face needs no draft.', '去见。见了面，用不着草稿。'] },
        { t: ['Due date: set a reminder. Delete the copy in your head.', '还款日，设提醒。脑子里那份，删。'], g: ['What you borrowed: return it today. Umbrellas count.', '借了没还的，今天还。伞也算。'], m: ['The password you’ve had five years: change it.', '五年没换的密码，换。'], h: ['This part I know. I keep the secrets. You list the debts.', '这块我熟。秘密我收着。账你列。'] },
        { t: ['Empty your bag of what you won’t use. Leave lighter.', '包里没用的，拿出来。轻了再走。'], g: ['That place you saved: look at tickets. Saving isn’t going.', '收藏的那个地方，看票。收藏不算去过。'], m: ['That course you bought, never opened: off the hook. You too.', '买了没上的课，放过它。也放过你。'], h: ['Pick one. Cross out the rest.', '选一个。别的划掉。'] },
        { t: ['The angry email: don’t send. Cut it to one line.', '带火气的那封邮件，别发。删到剩一句。'], g: ['Hand in what’s finished. Then don’t open it again.', '写完的，今天交。交了别再点开。'], m: ['The files named final: keep one.', '叫最终版的文件，留一个。'], h: ['Shut the laptop on time. Work doesn’t end. I checked.', '到点合电脑。活干不完，我查过。'] },
        { t: ['Group chat’s fighting. No reply. Mute.', '群里吵。不回。开免打扰。'], g: ['If they ask, go. No goodbyes when you leave.', '有人叫就去。走的时候不用告别。'], m: ['The group chats where no one speaks: leave.', '没人说话的群，退。'], h: ['Ask one. The one you really want to see.', '约一个。真想见的那个。'] },
        { t: ['No sums at bedtime. Numbers run large at night.', '睡前别算账。夜里的数都偏大。'], g: ['Light off early. Today ends here.', '早点关灯。今天到此为止。'], m: ['No one’s after you. Rare. Phone on silent. One hour.', '没人找你。难得。静音一小时。'], h: ['Go. I’ll keep the door.', '去吧。我守门。'] }]
    },
    mars: { // a sparring partner: short orders, now, on your feet
      hello: { with: ['I’m at your side today. Who upset you? Give me a name.', '今天我跟定你了。谁惹你了？名字给我。'], kind: ['I’m on duty today. Good mood. Say the word and I’m in.', '今天我当班。心情好。有事说话，我替你上。'], hard: ['I’m on duty today. Short fuse. Count to ten with me.', '今天我当班。憋着火呢。等我数到十，你也数。'] },
      wear: ['Wear {C} today. So I can find you.', '今天穿{C}。人堆里我一眼就找着你。'],
      wear2: ['Wear {C} today, a touch of {A}. So I can find you.', '今天穿{C}，配一点{A}。人堆里我一眼就找着你。'],
      soft: [['Leave this one to me today. Go and rest.', '这块今天交给我。你歇着去。'], ['No fight today. Anyone who pushes can talk to me.', '今天不打这仗。谁来催，让他找我。'], ['Fall back today. That’s not giving up. We go again tomorrow.', '今天撤。撤不叫怂。明天我陪你再上。']],
      house: [null,
        { t: ['Who says you’re no good? You? Doesn’t count. Chin up. Go.', '谁说你不好了？你自己？那不算。抬头，走。'], g: ['You look sharp today. Take the photo. Post it. Go on.', '今天你真精神。拍一张，发出去。怕什么。'], m: ['Nobody’s looking today. Skip the hair. Go as you are.', '今天没人瞅你。头发不弄也行，就这么出门。'], h: ['Good. You first. Everyone else’s messages can queue.', '应该的。先办你自己的，别人的消息排队。'] },
        { t: ['Check the total first. Wrong? Say so. I’m right behind you.', '付钱前看一眼数。不对当场说，我在后头。'], g: ['That place you want to try: book it now. Not tomorrow again.', '想吃的那家今天去。现在订位，别又明天。'], m: ['Money’s quiet. Don’t study the menu. Order the first thing.', '钱今天消停。菜单别研究了，头一样就点。'], h: ['Then set a number. Under it, buy. Over it, walk away.', '那就定个数。数以内就买，超了走人。'] },
        { t: ['Want to snap back? So do I. We count to ten, then send.', '想怼回去？我也想。咱俩先数到十再发。'], g: ['That draft: send it now. One more edit and you never will.', '草稿箱里那条，发。现在。再改就怂了。'], m: ['Nobody’s picking a fight today, or a chat. Phone face down.', '今天没人找你吵，也没人找你聊。手机扣过去。'], h: ['Stop typing. Call. Three minutes and it’s said.', '别打字了。直接打电话，三分钟说完。'] },
        { t: ['Family had a go at you? I can’t fight family. Let one slide.', '家里说你了？自家人，我没法上。你忍一句。'], g: ['That thing broken at home for weeks: fix it today. Go.', '家里坏了好久的那样东西，今天修了它。上。'], m: ['All quiet at home. Take your keys. I’ll watch the door.', '家里今天太平。钥匙带上，门我看着。'], h: ['Thinking about them does nothing. Ring home. Now.', '光惦记没用。电话拨过去，现在。'] },
        { t: ['Left on read? I’m angrier than you. We don’t text twice.', '人家已读不回？我比你还气。别连发，咱不追。'], g: ['Ask them out. Don’t flinch. One line: are you free Saturday?', '想约的那个人，今天约。别怂，就一句：周六有空吗？'], m: ['Nobody’s asked today? Fine. Go play a round. I’ll keep score.', '今天没人约？正好。自己去打一局，我给你记分。'], h: ['Then why are you still sitting? Shoes on. Out.', '那还坐着干嘛。鞋穿上，出门玩去。'] },
        { t: ['Chores piled up? Pick the smallest. Knock it out first.', '事儿堆成山？挑最小的那件，先干掉。'], g: ['Quick hands today. That laundry pile: into the machine, now.', '今天手快。攒的那堆衣服，这就扔进洗衣机。'], m: ['No chores after you today. I’m bored. Sort out your bag.', '今天琐事不找你。我闲得慌。把包理一遍吧。'], h: ['Then skip the list. The nearest job: do first, talk later.', '那就别列清单了。手边那件，先干了再说。'] },
        { t: ['They’re snappy today? Noted. Don’t bite back. Walk it off.', '那位今天吃枪药了？我记着。你别顶，出去走十分钟。'], g: ['Go and fetch them today. Text from the street: come down.', '今天去接人。到楼下再发消息：下来。'], m: ['They’re busy today. No checking up. Get busy yourself.', '身边人今天都忙。别查岗，你也忙你的去。'], h: ['Stop guessing what they think. Ask them. Now.', '别猜人家怎么想。直接问，现在。'] },
        { t: ['Someone fishing? Give them nothing. Just say: no idea.', '有人套你话？一个字不给。就回：不清楚。'], g: ['That bit of money you owe: send it today. Feels good after.', '欠人的那点钱，今天转过去。转完痛快。'], m: ['All quiet on the debt front. Go and change an old password.', '账上今天没人来犯。趁空把旧密码换了。'], h: ['Then head on. The number you dread: look at it. I’m here.', '那就正面上。最怕看的那个数，这就看。我在。'] },
        { t: ['Stuck? Don’t throw the pen. Skip it. We’ll get it later.', '题卡住了？别摔笔。先跳过，回头再收拾它。'], g: ['That trip: book first, think later. The refundable ticket.', '想去的那趟，票先订了再说。订能退的。'], m: ['No rush today. Wait for the green. I can bear two seconds.', '今天没什么要赶的。红灯就等，那两秒我也忍。'], h: ['Then move. A place or a book: name one. Look it up now.', '那就动。地名或者书名，说一个，马上查。'] },
        { t: ['Bad day at work? I won’t ask who. Yet. Take lunch outside.', '上班受气了？我先不问是谁。午饭出去吃，离开那栋楼。'], g: ['Speak up in the meeting today. First hand up. Go.', '今天有话就在会上说。第一个举手，上。'], m: ['No battles at work today. Leave on the dot. No lingering.', '今天上班没仗打。到点就走，别磨蹭。'], h: ['Now you’re talking. The hardest bit: first bite today.', '这就对了。最硬的那块，今天先啃一口。'] },
        { t: ['Friend stood you up? Don’t block them yet. Ask what happened.', '朋友放你鸽子？先别拉黑。问一句：出啥事了？'], g: ['Rally them today. One line in the group: who’s in tonight?', '今天你带头。群里就发一句：晚上谁来？'], m: ['Nothing in the group chats. Don’t scroll back. Mark all read.', '群里今天没事。未读别一条条翻，全标已读。'], h: ['No stickers. Type it: where are you? I’m coming over.', '别发表情包。打字：在哪，我过去。'] },
        { t: ['Can’t sleep? Don’t fight the pillow. Up, water, back to bed.', '睡不着别跟枕头较劲。起来喝口水，再躺下。'], g: ['Sleep comes easy tonight. Alarm set, phone down, out.', '今晚好睡。闹钟定好，手机一扔，倒头就睡。'], m: ['No one will bother you today. Not even me. Nap for twenty.', '今天没人打扰你。我也不吵。去眯二十分钟。'], h: ['Done. Do Not Disturb on. Leave the rest to me.', '行。手机开勿扰，剩下的交给我。'] }]
    },
    jupiter: { // a generous uncle: laughs, pours another, says yes to most things
      hello: { with: ['I’m on duty today. Come, sit by me. I’ll pour the tea.', '今天我当班。来来来，挨着我坐，茶我来倒。'], kind: ['I’m on duty today. Ha. Order one more. My treat.', '今天我当班。哈哈，多点一份，我请。'], hard: ['I’m on duty today. I overpromised. Don’t say yes yet.', '今天我当班。唉，我答应多了。你可先别答应。'] },
      wear: ['Wear {C} today. Ha. Finest in town.', '今天穿{C}。哈哈，全城数你体面。'],
      wear2: ['Wear {C} today, a touch of {A}. Finest in town.', '今天穿{C}，再添一点{A}。哈哈，全城数你体面。'],
      soft: [['That’s nothing. Not today. Something warm to eat first.', '这有什么。今天不办了，先吃口热的。'], ['At worst it waits till tomorrow. Take today off. On me.', '大不了明天再说。今天算我放你假，坐着。'], ['Come, come. Put it down. The sky will hold. Have some tea.', '来来来，放下。天塌不了，喝口茶。']],
      house: [null,
        { t: ['No spark today? At worst, leave ten minutes late. I’ll wait.', '今天提不起劲？大不了晚出门十分钟，我等你。'], g: ['You’re glowing today. Go on, take a turn outside. I’ll bask.', '今天你红光满面。走，出去晃一圈，我跟着沾光。'], m: ['Nobody’s looking today. Ha. Wear the comfiest thing you own.', '今天没人瞧你，哈哈。穿最松快的那件，舒坦一天。'], h: ['Quite right. Wherever you go today, take the best seat.', '该。今天你最大。到哪儿都挑最好的位子坐。'] },
        { t: ['Don’t be me today. Leave the bill. Let someone else treat.', '今天别学我。别抢着买单，让别人请一回。'], g: ['The dish you never dare order: order it. Eyes off the price.', '平时舍不得点的那道，今天点。来来来，别看价。'], m: ['Money’s quiet today. Add an egg to your noodles. On me.', '今天钱上太平。吃面加个蛋，算我的。'], h: ['Ha, my subject. Check the balance. Then choose who to treat.', '哈哈，这我在行。先数数兜里有多少，再说请谁。'] },
        { t: ['Before you say no problem today, swallow it. I never did.', '没问题这仨字，今天先咽回去。我就栽在这上头。'], g: ['That joke you’ve been saving: tell it today. They’ll laugh.', '今天嘴顺。憋着的那个笑话，讲。准有人乐。'], m: ['Nobody’s pressing for a reply today. Go slow. A haha will do.', '今天没人催你回话。慢慢回，回个哈哈也行。'], h: ['Then don’t be stingy with words. Give them two lines more.', '那就别省字。今天回人家，多写两行。'] },
        { t: ['Family on at you? That’s nothing. Smile, say: I know, I know.', '家里说你两句？这有什么。笑着回：知道啦。'], g: ['Send some food home today. Pick the good one. Don’t wince.', '给家里寄点吃的。挑好的寄，别心疼。'], m: ['Home is fine today. Good. Send them a photo: all fine here.', '家里今天没事，没事好。拍张照片发回去，报个平安。'], h: ['Then eat at home tonight. One more dish. Save me a seat.', '那今晚回家吃。多做一个菜，给我留副筷子。'] },
        { t: ['Plans fell through? At worst you go alone. Use the ticket.', '约好的黄了？大不了自己去。票别浪费。'], g: ['Ask them out today. Buy two tickets first, then ask.', '想约的人今天约。票先买两张，买了再问。'], m: ['No date today. Ha. Peace at last. Old songs, turned up loud.', '今天没约会，哈哈，落个清闲。老歌放大声听。'], h: ['Ha, good. Forget the clock today. Play till you’re done.', '哈哈，该玩。今天别看表，玩尽兴了再回。'] },
        { t: ['Chores piling up? Small matter. Do one. The rest can wait.', '今天杂事添乱？多大点事。挑一件办了，剩下的明天。'], g: ['Taking the rubbish out today? Take next door’s bag down too.', '今天手顺。倒垃圾，把邻居门口那袋也捎上。'], m: ['Not a chore in sight today. Pull a chair to the window. Sit.', '今天没杂事找你，享福吧。椅子搬到窗边，晒着坐。'], h: ['Nothing to it. Pick three. Do them and call it a day.', '这有什么难的。就挑三件，干完就收工。'] },
        { t: ['They’re in a huff? Hand them something hot. Argue later.', '人家今天带着气？递杯热的过去，先别讲理。'], g: ['Be generous with time today. Ten more minutes. Just listen.', '今天工夫上大方点。多陪人家十分钟，光听。'], m: ['They’re busy today. Text them: carry on, no need to reply.', '今天人家忙人家的，这有什么。发一句：忙你的，不用回。'], h: ['Then don’t go empty-handed. Their favourite snack. Knock.', '那就别空着手去。带点人家爱吃的，去敲门。'] },
        { t: ['Asked for a loan today? Don’t say yes yet. Say: I’ll check.', '今天有人开口借钱，先别答应。说：我回去算算。'], g: ['That meal you owe someone: pay it today. Pick a good place.', '欠人家的那顿饭，今天还上。挑个好馆子。'], m: ['Quiet books today. The coins you’re owed: call it your treat.', '旧账今天没人提。人家欠的那点零头，就当请客了。'], h: ['At worst you pay it off slowly. Clear the smallest one today.', '欠着就欠着，大不了慢慢还。今天先清最小那笔。'] },
        { t: ['Slow roads? At worst you’re late. Text: start without me.', '今天路上慢？大不了晚到。先发一句：你们先开始。'], g: ['Book that trip today. One ticket more, and bring someone.', '想去的那地方，今天订。多订一张，叫个人同去。'], m: ['No need to study today. Open a book for fun, at any page.', '今天不念书也成。翻本闲书，翻到哪页算哪页。'], h: ['Ha, good. Open a map. Wherever your finger lands, look it up.', '哈哈，好。地图摊开，手指点到哪儿，就查哪儿。'] },
        { t: ['Given more work today? No big promises. Say: let me look.', '今天谁派活儿给你，先别拍胸脯。回一句：我排排看。'], g: ['Your work looks good today. Praise, out loud, whoever helped.', '今天活儿拿得出手。当众夸一句帮过你的那个人。'], m: ['No boss watching today. Take the full hour for lunch.', '今天上头没人盯。午饭吃足一个钟头，没人催。'], h: ['Ha, good for you. That big plan: write the first line today.', '哈哈，有出息。想干的那件大事，今天写下头一行。'] },
        { t: ['Not everyone can come? Whoever comes, comes. Keep the date.', '今天人凑不齐？这有什么。来几个算几个，不改期。'], g: ['You host today. Ask everyone you can. The more the merrier.', '今天你做东。能叫的都叫上，人越多越热闹。'], m: ['No plans in the chat today. Fine. Post an old group photo.', '今天没人张罗，也好。翻张旧合照，发到群里。'], h: ['Then go. Bring one portion extra. Somebody won’t have eaten.', '那就去。吃的多带一份，准有人没吃饭。'] },
        { t: ['Bad night? Don’t count the hours. At worst, nap tomorrow.', '今晚睡不踏实？别数钟点。大不了明天补个午觉。'], g: ['A good night ahead. One blanket more. Sleep your fill.', '今晚有好觉睡。被子多加一床，睡足。'], m: ['The day’s your own. A pot of good tea. For once, no sharing.', '今天清静，没人吵你。泡壶好茶，这回不用分。'], h: ['Rest. Cancel one thing. Say you have a date with your pillow.', '歇着，这有什么。今天的局推一个，就说跟枕头有约。'] }]
    }
  };
  (function () { for (var h = 1; h <= 12; h++) GUARD_VOICE.moon.house[h].h = BEAD_MOON[h]; })(); // where the Moon is, she has long had her line
  // The colour of the day, to wear: the element that today's stem makes lucky for this day master (the same one that already chooses the colour of the drink).
  var WEAR_RGB = { wood: [92, 168, 128], fire: [214, 66, 46], earth: [204, 156, 78], metal: [238, 238, 228], water: [58, 92, 156] };
  var GUARD_COLOR = { sun: ['gold', '金', [236, 190, 84]], moon: ['pearl white', '珠白', [238, 236, 226]], mercury: ['silver grey', '银灰', [176, 186, 190]], venus: ['rose', '玫瑰粉', [226, 132, 148]], mars: ['scarlet', '大红', [200, 40, 40]],
    jupiter: ['royal blue', '宝蓝', [52, 84, 170]], saturn: ['slate violet', '青灰紫', [110, 98, 138]], uranus: ['electric blue', '电青', [70, 196, 214]], neptune: ['sea blue', '海蓝', [46, 120, 160]], pluto: ['garnet', '石榴红', [150, 36, 52]] }; // each guardian's own colour: worn as the second colour on her day
  var WEAR_SAY = ['Today’s colour: {C}.', '今天的颜色：{C}。'], WEAR_SAY2 = ['Today’s colours: {C}, with a little {A}.', '今天的颜色：{C}，配一点{A}。']; // said by the bead when the one on duty has no way of her own to say it
  function wearOfDay(p, ctx) {
    if (!p || !ctx) return null; var ts = STEMS[ctx.pillar.stem], el = [child(p.dmEl), ts.el, child(p.dmEl), child(ts.el), p.dmEl][relation(p.dmEl, ts.el)];
    return { el: el, en: BAZI_LUCKY[el].en, zh: BAZI_LUCKY[el].zh, rgb: WEAR_RGB[el] };
  }


  var api = {
    ELS: ELS, EL_ZH: EL_ZH, EL_EN: EL_EN, STEMS: STEMS, BRANCHES: BRANCHES, SIGNS: SIGNS, PHASES: PHASES, TEN: TEN, HOUSES: HOUSES,
    MOODS: MOODS, TABLE_MOODS: TABLE_MOODS, RESTRICTIONS: RESTRICTIONS, DAYPARTS: DAYPARTS, MENU: MENU, GEN: GEN, DO: DO, VENUE: VENUE,
    BAZI_ATTR: BAZI_ATTR, WEST_ATTR: WEST_ATTR, WEST_ELS: WEST_ELS, BAZI_LUCKY: BAZI_LUCKY,
    jdn: jdn, sunLon: sunLon, moonLon: moonLon, termCrossing: termCrossing, dayPillar: dayPillar, natalPillars: natalPillars, tenGod: tenGod,
    PLANETS: PLANETS, PLANET_ZH: PLANET_ZH, PLANET_EN: PLANET_EN, planetLon: planetLon, planets: planets, ASPECTS: ASPECTS, PLANET_SAYS: PLANET_SAYS, skyAspects: skyAspects, aspectOfDay: aspectOfDay, aspectWords: aspectWords, pillarsAt: pillarsAt, luck: luck, yearPillar: yearPillar, pillar: pillar,
    context: context, person: person, decade: decade, FLAVOR: FLAVOR, blocked: blocked, alcoholRule: alcoholRule, drawCard: drawCard, drawTable: drawTable,
    words: words, hash: hash, frac: frac, relation: relation, pillarZh: pillarZh, mod: mod,
    beadTalk: beadTalk, dayLuck: dayLuck, BEAD_REACT: BEAD_REACT, BEAD_SELF: BEAD_SELF, BEAD_CHAT: BEAD_CHAT, BEAD_KEEP: BEAD_KEEP, BEAD_TONE: BEAD_TONE, BEAD_EASY: BEAD_EASY, BEAD_CARD: BEAD_CARD, BEAD_DAY: BEAD_DAY, BEAD_HOUSE: BEAD_HOUSE, BEAD_MEAN: BEAD_MEAN, BEAD_MOON: BEAD_MOON, BEAD_RIDER: BEAD_RIDER, BEAD_EMPTY: BEAD_EMPTY, BEAD_SAY: BEAD_SAY, BEAD_STILL: BEAD_STILL
  };
  // What a stream exports goes under its own mark, one line each: api.name = name;
  // ---- [stream:today] ----
  // What is shown as the day begins: the Moon as she is today, and three lucky things, all from the day's lucky element (the one wearOfDay names): its colour,
  // its quarter (wood east, fire south, metal west, water north, earth the middle) and its number (the river chart: water 1 and 6, fire 2 and 7, wood 3 and 8,
  // metal 4 and 9, earth 5 and 10; the odd one on a yang day, the even one on a yin day).
  var LUCK_DIR = { wood: ['East', '东', 0], fire: ['South', '南', 90], earth: ['Centre', '正中', null, 'stay close', '就近'], metal: ['West', '西', 180], water: ['North', '北', -90] };
  var LUCK_NUM = { water: [1, 6], fire: [7, 2], wood: [3, 8], metal: [9, 4], earth: [5, 10] }; // [odd, even]
  // A sign day has a Moon even before the visitor has entered a birthday.
  function todayPhase(ctx) {
    return { idx: ctx.phase, en: PHASES[ctx.phase].en, zh: PHASES[ctx.phase].zh, elong: ctx.elong, lit: (1 - Math.cos(ctx.elong * Math.PI / 180)) / 2 };
  }
  function todayLuck(p, ctx) {
    if (!p || !ctx) return null; var w = wearOfDay(p, ctx), yang = ctx.pillar.stem % 2 === 0, d = LUCK_DIR[w.el];
    return { phase: todayPhase(ctx), colour: w, dir: { en: d[0], zh: d[1], angle: d[2], noteEn: d[3] || '', noteZh: d[4] || '' }, num: LUCK_NUM[w.el][yang ? 0 : 1] };
  }

  // ---- [stream:pair] ----
  // A card for two. Each of the two has a guardian on duty today (as above). How those two stand to each other is the angle between the two bodies themselves,
  // yours in your chart and the other's in theirs: the closest of the five angles, if it is within twelve degrees (0 of one mind; 60, 120 get on; 90, 180 at
  // odds); otherwise they are not looking at each other today. Who calls it today: the one whose guardian the Moon stands closer to exact with. What it
  // touches: the house of YOUR chart that the other's guardian stands in. The line for the two is written by hand for each house and each humour: one small
  // thing to do together, or not to. {N} is the other person's name.
  var PAIR_REL = {
    with: ['Your {A} and {N}’s {B} seem to be of one mind today.', '你的{A}跟{N}的{B}今天好像想到一块去了。'],
    kind: ['Your {A} and {N}’s {B} get on today, it seems.', '你的{A}跟{N}的{B}今天似乎挺合得来。'],
    hard: ['Your {A} and {N}’s {B} seem to be at odds today.', '你的{A}跟{N}的{B}今天似乎不太对付昂。'],
    apart: ['Your {A} and {N}’s {B} aren’t looking at each other today.', '你的{A}跟{N}的{B}今天谁也没看谁。']
  };
  var PAIR_TOPIC = [null,
    { hard: ['Don’t ask {N} how you look today. You won’t like it.', '今天别问{N}你这身好不好看。答案你不爱听。'], kind: ['Let {N} take your picture today. It’ll be a good one.', '今天让{N}给你拍张照。拍得出好的。'], with: ['You two will dress alike today. Check before you go.', '今天你俩连穿的都像。出门前对一下。'] },
    { hard: ['No settling up with {N} today. Whoever pays, pays.', '今天别跟{N}算账。谁先掏谁掏，改天再说。'], kind: ['Eat somewhere good with {N} today. Worth it.', '今天跟{N}吃顿好的。这顿不心疼。'], with: ['You both want the same thing today. Buy one. Share.', '今天你俩想买的是同一样。买一个，分着用。'] },
    { hard: ['Texting {N} goes wrong today. If it matters, call.', '今天跟{N}打字容易拧。有事打电话。'], kind: ['Whatever you’ve been meaning to tell {N}: today.', '有话今天跟{N}说。听得进去。'], with: ['Half a sentence and {N} gets it today. Don’t explain.', '今天话说一半{N}就懂。不用解释。'] },
    { hard: ['Don’t get onto family with {N} today. It only grows.', '今天别跟{N}聊家里的事。越聊越多。'], kind: ['Go to {N}’s today, or have them over. Stay in.', '今天去{N}那儿，或者叫{N}来。在家待着就好。'], with: ['You both want to go home today. Go. Eat together.', '今天你俩都想回家。那就回，一起吃。'] },
    { hard: ['No keeping score with {N} today. Let one go.', '今天别跟{N}比输赢。让一局，不丢人。'], kind: ['Play anything with {N} today. Nobody sulks.', '今天跟{N}玩什么都行。输了也不红脸。'], with: ['What {N} wants to play is what you want. Just ask.', '今天{N}想玩的正是你想玩的。直接约。'] },
    { hard: ['Don’t do chores with {N} today. Split up. Meet after.', '今天别跟{N}一起干活。分开干，干完再见。'], kind: ['That pile of errands: do it with {N} today. Faster.', '攒着的杂事，今天拉上{N}一起办。两个人快。'], with: ['You’re equally quick today. Halve the work. Go.', '今天你俩手一样快。活分一半，同时干。'] },
    { hard: ['Don’t praise anyone else in front of {N} today.', '今天别当着{N}夸别人。'], kind: ['Just the two of you today. No third person.', '今天就你俩。别叫第三个人。'], with: ['{N} only has eyes for you today. Let them.', '今天{N}眼里只有你。受着就行。'] },
    { hard: ['No old scores with {N} today. Yours or theirs.', '今天别翻{N}的旧账。你的也别让翻。'], kind: ['Give {N} back what you borrowed. And say the thing.', '借{N}的东西今天还。心里那件事也可以说。'], with: ['{N} can tell what’s on your mind today. Don’t hide it.', '今天{N}猜得到你在想什么。别瞒了。'] },
    { hard: ['Don’t fix travel plans with {N} today. They’d change.', '今天别跟{N}定行程。定了也得改。'], kind: ['That trip you two keep mentioning: look at tickets.', '说了很久的那趟，今天跟{N}看看票。'], with: ['You both want the same place today. Ask and see.', '今天你俩想去的是同一个地方。问一句就知道。'] },
    { hard: ['No work talk with {N} today. It turns into a report.', '今天别跟{N}聊工作。聊着聊着就成了汇报。'], kind: ['Ask {N} about the work thing. Clear eyes today.', '工作上的事问问{N}。今天看得清。'], with: ['You’re both stuck on the same thing. Complain together.', '今天你俩愁的是同一件事。一起骂两句。'] },
    { hard: ['Don’t pull {N} into a crowd today. It goes sideways.', '今天别拉{N}进局。人一多就岔了。'], kind: ['Take {N} somewhere busy today. Let others be loud.', '今天带{N}去人多的地方。有人替你俩热闹。'], with: ['You both want to see the same people today. Go.', '今天你俩想见的是同一拨人。一起去。'] },
    { hard: ['{N} wants to be left alone today. Don’t keep asking.', '{N}今天想一个人待着。别追着问。'], kind: ['Do nothing with {N} today. The silence is easy.', '今天跟{N}一起发呆也行。不说话不尴尬。'], with: ['Neither of you wants to move today. Stay on call.', '今天你俩都不想动。各躺各的，开着语音。'] }];
  var PAIR_APART = [['Each to their own today. A goodnight will do.', '今天各忙各的。晚上说一声晚安就行。'], ['{N} isn’t looking your way today, nor you theirs. Fine.', '今天{N}没在看你，你也没在看{N}。没事。'], ['No need to meet today. You’d both be on your phones.', '今天不用约。约了也是各看各的手机。'], ['You two aren’t on the same channel today. Don’t force it.', '今天你俩不在一个频道。别硬聊。']];
  var PAIR_LEAD = { a: ['Today you call it.', '今天你说了算。'], b: ['Today {N} calls it.', '今天听{N}的。'] };
  var PAIR_KEY = { hard: 't', kind: 'g', apart: 'm', with: 'h' }; // which of a guardian's four lines about the person beside you (the seventh house) fits
  function pairOfDay(pa, pb, ctx, natalA, natalB) {
    if (!pa || !pb || !ctx) return null;
    var na = natalA || planets(pa.jd), nb = natalB || planets(pb.jd), ga = guardianOfDay(pa, ctx, na), gb = guardianOfDay(pb, ctx, nb), la = 0, lb = 0, best = null;
    na.forEach(function (b) { if (b.name === ga.who) la = b.lon; }); nb.forEach(function (b) { if (b.name === gb.who) lb = b.lon; });
    var sep = Math.abs(mod(la - lb + 180, 360) - 180); [0, 60, 90, 120, 180].forEach(function (a) { var d = Math.abs(sep - a); if (!best || d < best.orb - 1e-9) best = { angle: a, orb: d }; });
    return { a: ga, b: gb, rel: best.orb <= 12 ? GUARD_TONE[best.angle] : 'apart', angle: best.angle, orb: best.orb, lead: gb.orb < ga.orb - 1e-9 ? 'b' : 'a', house: mod(gb.sign - pa.houseSign, 12) + 1, pick: hash(pa.key + '|' + pb.key + '|' + ctx.key) % PAIR_APART.length };
  }
  function pairWords(pr, name) { // each as [English, Chinese]; sayA, sayB: what each one's guardian says of the other today, where that guardian has a voice
    if (!pr) return null; var N = name || ['them', 'TA'], nm = typeof N === 'string' ? [N, N] : N;
    function fill(l, x) { return [0, 1].map(function (i) { return l[i].split('{N}').join(nm[i]).split('{A}').join([PLANET_EN, PLANET_ZH][i][pr.a.who]).split('{B}').join([PLANET_EN, PLANET_ZH][i][pr.b.who]); }); }
    var k = PAIR_KEY[pr.rel], va = GUARD_VOICE[pr.a.who], vb = GUARD_VOICE[pr.b.who];
    return { rel: fill(PAIR_REL[pr.rel]), topic: fill(pr.rel === 'apart' ? PAIR_APART[pr.pick] : PAIR_TOPIC[pr.house][pr.rel]), lead: fill(PAIR_LEAD[pr.lead]), sayA: va ? va.house[7][k] : null, sayB: vb ? vb.house[7][k] : null };
  }

  // ---- [stream:plain] ----
  /* The readings of the twelve houses, said so they can be followed (the owner, 2026-12-20: they read like riddles). A house is read in four steps,
     each in both languages:
       1. what is happening, plainly: which planet is doing what to which of hers, the angle in plain words first and its name after; or who is only
          passing through, and for how long; or that nothing touches the house today (en[1], zh[1]);
       2. what that means here: what the moving planet brings, what hers stands for in her, what the angle does between them, and so what is likely in
          this part of life today; where the house is quiet, why the planet there does little today (en[2], zh[2]);
       3. one thing to do (en[4], zh[4]: appended, so that the four lines before it keep their places);
       4. the one on duty has the last word (GUARD_VOICE, en[3], zh[3], as before). Her lines are written for the house and how it stands today, and so
          are the second half of step 2 (PL_EVENT) and step 3 (PL_DO): the three are written to follow one another.
     A sentence is put together from parts written to be put together. Each part has two or three wordings, chosen by hash() of person, day and house,
     so that the same sentence does not come back day after day. Nothing is said that transitsOf() does not compute. */
  var PL_PUSH = { // what a moving planet brings, on a hard angle and on a kind one
    sun: { t: ['glare', '强光'], g: ['light', '光'] }, moon: { t: ['moodiness', '情绪'], g: ['warmth', '温柔'] }, mercury: { t: ['chatter', '杂音'], g: ['quick wit', '灵光'] },
    venus: { t: ['temptation', '诱惑'], g: ['sweetness', '甜头'] }, mars: { t: ['heat', '火气'], g: ['drive', '冲劲'] }, jupiter: { t: ['appetite for more', '大胃口'], g: ['luck', '好运'] },
    saturn: { t: ['weight', '压力'], g: ['steadiness', '定力'] }, uranus: { t: ['jolt', '变数'], g: ['spark', '新点子'] }, neptune: { t: ['haze', '迷雾'], g: ['dreaminess', '灵感'] },
    pluto: { t: ['grip', '狠劲'], g: ['depth', '韧劲'] }
  };
  var PL_MINE = { // what one of her own planets stands for in her: [en, zh as "管…的", zh as "你的X管…"]
    sun: ['your energy and confidence', '管精神头的', '精神头和自信'], moon: ['your moods and sense of safety', '管情绪的', '情绪和安全感'],
    mercury: ['how you think and talk', '管说话、想事的', '说话和想事'], venus: ['what you like and who you warm to', '管喜好和感情的', '喜好和感情'],
    mars: ['your drive and temper', '管干劲和脾气的', '干劲和脾气'], jupiter: ['your appetite and luck', '管胃口和运气的', '胃口和运气'],
    saturn: ['your duties and worries', '管责任和压力的', '责任和压力'], uranus: ['your urge to change things', '管求新求变的', '求新求变'],
    neptune: ['your hunches and imagination', '管直觉和想象的', '直觉和想象'], pluto: ['what you hold on to hardest', '管执念的', '最放不下的东西']
  };
  var PL_ANG = { // the angle in plain words, and its name; then what it does, said two ways (zh: {T} the moving one, {P} what it brings, {R}{N} hers)
    0: { f0: ['{T} sits on your {N}', '{T}叠在你的{N}上'], d: ['0°', '0 度'], a: ['a conjunction', '合相'], f1: ['sitting right on', '{T}的{P}直接叠在你{R}{N}上，'], f2: ['sits right on', '正好叠在上面'] },
    60: { f0: ['{T} lends your {N} a hand', '{T}给你的{N}搭把手'], d: ['60°', '60 度'], a: ['a sextile', '六合'], f1: ['lending a hand to', '{T}的{P}正给你{R}{N}搭把手，'], f2: ['helps', '给它搭把手'] },
    90: { f0: ['{T} pushes against your {N}', '{T}跟你的{N}顶着'], d: ['90°', '90 度'], a: ['a square', '相刑'], f1: ['grinding against', '{T}的{P}正跟你{R}{N}顶着，'], f2: ['pushes against', '跟它顶着'] },
    120: { f0: ['{T} flows with your {N}', '{T}顺着你的{N}走'], d: ['120°', '120 度'], a: ['a trine', '相拱'], f1: ['flowing with', '{T}的{P}正顺着你{R}{N}走，'], f2: ['flows with', '顺着它走'] },
    180: { f0: ['{T} pulls at your {N}', '{T}从对面拉你的{N}'], d: ['180°', '180 度'], a: ['an opposition', '相冲'], f1: ['pulling against', '{T}的{P}正跟你{R}{N}对着拉扯，'], f2: ['pulls at', '从对面拉它'] }
  };
  var PL_AT = { // step 1
    angle: [['Today {t} is {D} from your birth {N} ({A}).', '{T}今天跟你出生时的{N}成 {D}（{A}）。'],
      ['{T} is {D} from your birth {N} ({A}).', '{T}跟你出生时的{N}成 {D}（{A}）。'],
      ['{T} is {D} from the {N} you were born with, in this house ({A}).', '今天天上的{T}，跟你出生时在这宫的{N}成 {D}（{A}）。'],
      ['Your birth {N}, in this house, has {t} at {D} to it today ({A}).', '你出生时落在这宫的{N}，今天和{T}成 {D}（{A}）。']],
    on: [['Today {t} sits right on your birth {N} (a conjunction).', '{T}今天正好走到你出生时{N}的位置上（合相）。'],
      ['{T} has reached the {N} you were born with, in this house (a conjunction).', '今天{T}跟你出生时在这宫的{N}叠在了一起（合相）。'],
      ['{T} is on your birth {N} (a conjunction).', '{T}跟你出生时的{N}叠在一起（合相）。']],
    here: [['{T} is passing through {S} {W}, which is this house of yours{O}.', '{T}{W}正走在{S}座，也就在你这一宫{O}。'],
      ['{W2}, {t} has been in {S}, right in this house{O}.', '{W}{T}都在{S}座，正好落在这一宫{O}。']],
    moon: [['The Moon is in {S} today, right in this house.', '月亮今天走到{S}座，正好在你这一宫。'], ['Today the Moon is in {S}, and this is its house.', '今天月亮在{S}座，落的就是这一宫。']],
    retro: [['Mercury is retrograde in {S} these weeks, right in this house.', '水星这几周在{S}座逆行，正好在你这一宫。']],
    empty: [['No planet passes through this house today, and none touches your birth planets here.', '今天没有星经过这一宫，你出生时在这的星也没被碰到。'],
      ['This house is empty today: no planet passing, no angle to your birth planets here.', '这一宫今天是空的：没有星路过，也没有星跟你出生时在这的星成角度。'],
      ['No planet comes near {H} today, and your birth planets here are left alone.', '{H}这块今天没有星路过，你出生时在这的星也没被碰到。']],
    bare: [['No planet passes through this house today, and none of your birth planets live here.', '今天没有星经过这一宫，你出生时这里也没有星。'],
      ['This house is empty today, as it was when you were born.', '这一宫今天是空的，你出生时这里也没有星。'],
      ['No planet comes near {H} today, and there were none here when you were born.', '{H}这块今天没有星路过，你出生时这里也是空的。']]
  };
  var PL_HERE = { // step 2 where a planet passing through decides the house: what it does to any house it is in
    sun: [['the Sun lights up whatever house it passes through', '太阳照到哪宫，哪宫就更显眼、更有劲'], ['the Sun brings attention wherever it goes', '太阳带着光，经过哪宫，哪宫就有人看见']],
    mercury: [['Mercury brings messages and errands wherever it goes', '水星经过哪宫，哪宫的消息和跑腿就多'], ['Mercury sends news wherever it passes', '水星管消息，走到哪宫，哪宫的事就多些来回']],
    venus: [['Venus sweetens whatever house it passes through', '金星带着甜头，走到哪宫哪宫就顺一点'], ['Venus brings good things wherever it goes', '金星管好感和甜头，经过哪宫，哪宫就多些好事']],
    mars: [['Mars heats up whatever house it passes through', '火星带着火气，走到哪宫哪宫就急一点'], ['Mars brings haste and friction wherever it goes', '火星管冲劲和火气，经过哪宫，哪宫就容易起摩擦']],
    jupiter: [['Jupiter widens whatever house it sits in', '木星待在哪宫，哪宫就多些机会'], ['Jupiter makes more of whatever house it sits in', '木星管放大和好运，待在哪宫，哪宫就容易变大']],
    saturn: [['Saturn puts weight on whatever house it sits in', '土星待在哪宫，哪宫就多些担子和规矩'], ['Saturn brings rules and pressure wherever it sits', '土星管规矩和压力，待在哪宫，哪宫就得认真熬']],
    uranus: [['Uranus unsettles whatever house it sits in', '天王星待在哪宫，哪宫就容易出意外'], ['Uranus brings sudden change wherever it sits', '天王星管突然的变动，待在哪宫，哪宫就不按套路来']],
    neptune: [['Neptune blurs whatever house it sits in', '海王星待在哪宫，哪宫就容易看不清'], ['Neptune brings haze wherever it sits', '海王星管想象和迷雾，待在哪宫，哪宫就容易看走眼']],
    pluto: [['Pluto slowly reworks whatever house it sits in', '冥王星待在哪宫，哪宫就在慢慢翻新'], ['Pluto works slowly and deep wherever it sits', '冥王星管深处的变化，待在哪宫，哪宫就在大换血']]
  };
  var PL_WEAK = { // a planet passing through that does little today on its own: why
    jupiter: ['Jupiter moves slowly and stays all year; on its own it adds little today', '木星走得慢，一待就是一年，单靠它劲儿不大'],
    saturn: ['Saturn moves slowly and stays for years; on its own it adds little today', '土星走得慢，一待两三年，单靠它劲儿不大'],
    uranus: ['Uranus moves very slowly and has been here for years; it adds little today', '天王星走得极慢，这些年一直在这，单靠它劲儿不大'],
    neptune: ['Neptune moves very slowly and has been here for years; it adds little today', '海王星走得极慢，这些年一直在这，单靠它劲儿不大'],
    pluto: ['Pluto moves very slowly and has been here for years; it adds little today', '冥王星走得极慢，这些年一直在这，单靠它劲儿不大'],
    mercury: ['Mercury passing only brings a few more messages, a light touch', '水星路过只是多点消息和跑腿，分量轻'],
    other: ['{T} is only passing, and on its own adds little today', '{T}只是路过，单靠它劲儿不大']
  };
  var PL_WHY = { // why a contact that is there does little today
    slow: ['but {T} moves slowly: this lasts a while and stands out little today', '不过{T}走得慢，这组一挂好久，今天不突出'],
    loose: ['but it is still {d}° from exact, and faint', '不过还差 {d} 度才对准，劲儿不大'],
    mild: ['but on its own it is mild today', '不过单这一组，今天劲儿不大'],
    even: ['but {O}, and the two even out', '不过{O}，两边一抵']
  };
  var PL_MOON = [['the Moon is your feelings: wherever it goes, your mind follows, so ', '月亮管情绪，走到哪宫，心思就容易落在哪：'],
    ['the Moon carries your moods, and today it carries them here: ', '月亮带着你的情绪走，走到这儿，所以']];
  var PL_RETRO = ['Retrograde means it seems to walk backward, seen from here; Mercury runs messages, so words and plans about {H} go astray and need redoing.',
    '逆行就是从地球看它像在倒着走；水星管消息，所以{H}上的话和约定容易传岔、要返工。'];
  var PL_EMPTY = [['nothing pushes it and nothing blocks it, so ', '没什么推它，也没什么拦它：'], ['nothing is acting on it, so ', '没有哪股劲作用在这儿，所以']];
  // What is likely in each house today, by how it stands (hard, kind, quiet), two ways each; PL_DO is the thing to do that goes with each, in the same place.
  var PL_EVENT = [null,
    { t: [['you may come across a bit sharp today, and be hard on yourself.', '你今天给人的感觉可能有点冲，自己也容易嫌自己。'], ['you may feel off form today and pick at yourself in the mirror.', '今天状态可能不太在线，照镜子、见人都容易挑自己毛病。']],
      g: [['you look and feel good today; people, and cameras, will notice.', '你今天气色和状态都在线，见人、拍照都容易出彩。'], ['you have some shine today: speaking up and being seen both go well.', '今天整个人比较有劲，说想法、露个脸都占便宜。']],
      m: [['you yourself have an ordinary day.', '你自己这块今天平平常常。'], ['nobody is watching you especially today.', '今天没人特别盯着你。']] },
    { t: [['money slips easily today; what catches your eye may cost more than you think.', '花钱容易冲动，看上的东西可能比你想的贵。'], ['paying and ordering come too easily today; you may regret it in a day or two.', '付款、下单容易手松，过两天可能会后悔。']],
      g: [['money goes your way a little: refunds and a better price are easier to ask for.', '钱这块顺一点，要回款、谈价钱都比平时好开口。'], ['spending on good food or good things is money you won’t regret today.', '花在吃好的、用好的上，今天不太会后悔。']],
      m: [['money is flat today: no gain, no loss.', '钱这块今天平平，不赚不赔。'], ['your wallet is quiet today, in and out.', '钱包今天进出都平常。']] },
    { t: [['in texts and group chats, a line may come out sharp or be misread.', '回消息、在群里接话，一句话容易说冲或被听岔。'], ['words come out wrong easily today, and the tone of a text may be misread.', '今天说话容易说岔，打字的语气也容易被误会。']],
      g: [['talk flows today, and even the hard thing comes out right.', '今天说话顺，平时难开口的话也说得出口。'], ['whatever you say lands today, and replies come easily.', '今天你说什么都有人接，消息也回得顺。']],
      m: [['talk and messages are ordinary today.', '消息和聊天今天都平常。'], ['nobody is waiting on your reply today.', '今天没人急着等你回话。']] },
    { t: [['home may be a bit tense; one nagging word could start something.', '家里可能有点别扭，谁一句念叨就容易顶起来。'], ['family may want a word with you today, and not in the nicest tone.', '家里人可能会找你说事，语气不一定好听。']],
      g: [['home is peaceful today, and talk with family goes easily.', '家里挺太平，跟家里人说话也顺。'], ['being at home feels good today; even tidying up is no effort.', '在家待着舒服，收拾屋子都不觉得累。']],
      m: [['nothing is happening at home today.', '家里今天没什么事。'], ['home is quiet today.', '家里这块今天平静。']] },
    { t: [['dates and outings may fall flat, and a text may go out too soon.', '约会、出去玩容易扫兴，想发的消息也可能发得太急。'], ['you may overthink a crush today, and plans may fall through.', '心动的事容易想太多，约好的局也可能临时黄。']],
      g: [['asking someone out, or just going out to play, is easier than you think.', '约人、出去玩都顺，开口邀约比你想的容易。'], ['fun comes easily today, and romance has something sweet in it.', '今天玩得开，恋爱这块也有甜头。']],
      m: [['nothing stirs in romance or play today.', '恋爱和玩这块今天没动静。'], ['no plans today; all ordinary.', '今天没什么局，平平常常。']] },
    { t: [['small things go wrong today: keys, deadlines, the one errand you forgot.', '琐事容易掉链子，钥匙、截止时间这些小东西容易出岔。'], ['the to-do list piles up today, and the chores get on your nerves.', '待办容易越堆越多，做着做着就烦。']],
      g: [['chores go smoothly; nothing much gets stuck today.', '杂事顺手，今天做什么都不太卡。'], ['your hands are quick today; tidying and errands feel light.', '今天手顺，收拾东西、跑腿都不累。']],
      m: [['chores are just chores today: no surprises.', '琐事今天没惊喜也没惊吓。'], ['the small things are calm today; nobody is chasing.', '小事今天没人催，也不会出岔。']] },
    { t: [['the person beside you may be short with you today; small things can flare.', '身边那位今天可能说话冲，容易为小事顶起来。'], ['you and your partner may lock horns, and old grievances come up.', '跟对象或合作的人容易较劲，旧账一翻就没完。']],
      g: [['the people close to you are easy to talk to today; things get settled.', '身边的人今天好说话，有事商量容易谈拢。'], ['you and that person get on well today; just being together is easy.', '跟那个人今天挺合得来，待在一块儿都舒服。']],
      m: [['everyone close is busy with their own things today.', '身边人今天各忙各的。'], ['things with them are quiet today.', '跟身边那位今天平平淡淡。']] },
    { t: [['bills and repayments may pop up, and secrets don’t keep well.', '还款、账单这类事容易冒出来，秘密也不太守得住。'], ['what’s owed may come up today; don’t take on anyone else’s money.', '欠的、借的容易被翻出来，钱上别替人担着。']],
      g: [['money between people is easy today; talking about it costs no goodwill.', '账这块好说，谈钱今天不伤和气。'], ['what weighs on you is easier to share today.', '心里压着的事今天好开口。']],
      m: [['nothing moves in the accounts today.', '账这块今天没动静。'], ['what’s owed and what’s hidden both stay quiet today.', '欠着的、藏着的今天都没动静。']] },
    { t: [['travel may be slow or late today, and study may not sink in.', '出门路上容易堵、容易晚，书也可能看不进去。'], ['trips and bookings can go wrong today, and learning may stall.', '远行、订票容易出岔，学东西也容易卡住。']],
      g: [['it’s a good day to get away or learn something; tickets and sign-ups go smoothly.', '适合往外走、学点新东西，看票、报名都顺。'], ['your mind is open; learning goes in easily today.', '脑子开阔，学东西今天特别进得去。']],
      m: [['travel and study are ordinary today.', '出门和学习今天都平常。'], ['nothing is planned here today.', '今天这块没什么安排。']] },
    { t: [['work may find fault today; the boss or a client may come looking for you.', '工作上容易被挑刺，老板或客户可能突然来找你。'], ['it’s easy to say the wrong thing at work today, or have something sent back.', '会上、群里容易说错话，做的东西可能被打回来。']],
      g: [['work goes well today; ideas and finished work both get noticed.', '工作顺，提想法、交东西都有人看得见。'], ['your work is recognised today, and the people above you are easier to deal with.', '今天干活有人认，上头说话也比平时好商量。']],
      m: [['work is routine today; nobody is watching closely.', '工作今天按部就班，没人特别盯着。'], ['nothing big at work today.', '上班今天没什么大事。']] },
    { t: [['group chats may turn sour, and a friend may cancel on you.', '群里容易聊崩，朋友也可能临时放你鸽子。'], ['a friend may change plans at the last minute; your circle feels a bit off.', '朋友可能临时变卦，圈子里今天有点别扭。']],
      g: [['friends are lively today; reaching out won’t seem odd.', '朋友这块热闹，今天主动找人一点也不突兀。'], ['seeing friends will feel good today; talk and fun both come easily.', '今天见朋友会开心，聊得来也玩得开。']],
      m: [['your friends are quiet today.', '朋友这块今天比较安静。'], ['nothing new in the group chats today.', '群里今天没什么新鲜事。']] },
    { t: [['rest is hard to come by today, and the night may run late on your phone.', '想歇也歇不踏实，晚上容易刷手机刷到很晚。'], ['people keep wanting you today; a moment alone is hard to get.', '身边总有人找，想一个人待会儿都难。']],
      g: [['your mind can settle today, and tonight’s sleep should be deep.', '今天心能静下来，晚上这一觉会睡得沉。'], ['time alone feels good today, and your head clears.', '一个人待会儿特别舒服，脑子也清楚。']],
      m: [['nothing disturbs your rest today.', '休息这块今天没什么打扰。'], ['nobody minds when you go to bed today.', '今天没人管你几点睡。']] }];
  var PL_DO = [null,
    { t: [['Speak half a beat slower, and go easy on yourself.', '说话慢半拍，别跟自己较劲。'], ['One look in the mirror, then go. Tired? Say you slept badly.', '照一眼镜子就走，脸色不好就说没睡好。']],
      g: [['Take the photo, and see the people you want to see.', '想拍照就拍，想见的人今天去见。'], ['Say your idea today, and stand in the middle.', '有想法今天说出来，站中间别站边上。']],
      m: [['Go plain. There’s nobody to perform for.', '素着过就行，今天不用表现给谁看。'], ['Wear the comfiest thing and go at your own pace.', '穿最舒服的那件，按自己的节奏来。']] },
    { t: [['Leave the cart overnight; buy it tomorrow if you still want it.', '购物车先放一晚，明天还想要再买。'], ['Check your balance before you pay; big things can wait.', '付款前看一眼余额，大件改天再说。']],
      g: [['Ask for what you’re owed: refunds, expenses, the split bill.', '该要的钱今天去要：报销、退款、AA。'], ['Eat something good. It’s money well spent.', '想吃口好的就去，这钱花得不冤。']],
      m: [['Note what you spend; no need to watch the balance.', '记一笔账就行，不用盯着余额看。'], ['Spend as usual; the sums can wait till tomorrow.', '照常花，账明天再算也行。']] },
    { t: [['Type it, wait half a minute, read the tone again.', '消息打完先别发，过半分钟再看一眼语气。'], ['Text rather than voice notes, and reread anything important.', '能打字就别发语音，要紧的话发前再读一遍。']],
      g: [['Say the thing you’ve been holding in.', '憋着的那件事，今天说出来。'], ['Answer the message you’ve been sitting on.', '拖着没回的那条，今天回了。']],
      m: [['Let the group chat pile up; nobody will mind.', '群消息攒着看，漏几条没人怪你。'], ['Leaving them on read for a day is fine.', '已读不回一天也没事，明天再聊。']] },
    { t: [['If family nags, nod along. Don’t answer back.', '家里要是念叨你，嗯两声就行，别回嘴。'], ['Check your messages early: see if family has texted.', '打开微信，先看一眼家里人有没有找你。']],
      g: [['Call home today; two minutes of nothing much will do.', '趁今天给家里打个电话，随便唠两句。'], ['Tidy the corner you keep meaning to.', '把一直想收拾的那个角落收拾了。']],
      m: [['No news is good news; no need to ask.', '没消息就是好消息，不用特意去问。'], ['Home things can sit today; they won’t go off.', '家里那点事今天放着，不会坏。']] },
    { t: [['Save that text as a draft; send it tomorrow if you still mean it.', '想发的那条先存草稿，明天还想发再发。'], ['If plans fall through, don’t stew; another day works too.', '约好的局要是黄了，别上火，改天一样。']],
      g: [['Whoever you want to ask: send that one line today.', '想约谁，今天就发那句。'], ['Go out and play; today it isn’t slacking.', '今天出去玩不算摸鱼，去吧。']],
      m: [['A slow reply means nothing; don’t decode it.', '对方回得慢不代表什么，别琢磨。'], ['Play if you like, lie flat if you like.', '想玩就玩，想躺就躺。']] },
    { t: [['Pat your pockets before you leave: keys, phone, badge.', '出门前摸一遍兜：钥匙、手机、工牌。'], ['Cross off half the list; do the worst one left first.', '待办先划掉一半，剩下的挑最烦的先做。']],
      g: [['The small thing you put off: ten minutes today.', '拖了很久的那件小事，今天十分钟弄完。'], ['Run the wash and clear the desk.', '洗衣机转起来，桌面清一清。']],
      m: [['Carry on as usual.', '该干嘛干嘛，按部就班就行。'], ['Skip two things; nobody will know.', '少做两件也没人知道。']] },
    { t: [['If they snap, don’t snap back; let them finish.', '对方说话冲就先别接，等人家说完。'], ['Swallow the old grievance; start it today and it won’t end.', '想翻旧账的话咽回去，今天翻了没完。']],
      g: [['If there’s something to settle, bring it up today.', '有事想商量，今天开口。'], ['Eat with them; you don’t need a reason.', '约那个人一起吃顿饭，不用找理由。']],
      m: [['Don’t read a missing reply as trouble.', '别把没回消息当成有事。'], ['No need to make conversation; quiet is fine.', '不用特意找话聊，安静点也挺好。']] },
    { t: [['Look up when the payment is due; don’t wait for the late fee.', '打开看一眼哪天还款，别等滞纳金。'], ['Keep what’s private out of the group chat today.', '不想让人知道的事，今天别往群里发。']],
      g: [['Someone owes you? Mention it today.', '别人欠你的，今天提一句。'], ['Tell one person you trust what’s on your chest.', '压在心里的事，找个靠谱的人说说。']],
      m: [['What’s owed can stay owed; nobody’s chasing today.', '欠着的先欠着，今天没人催。'], ['Leave the old accounts alone; nothing new there.', '旧账今天别翻，翻不出新东西。']] },
    { t: [['Check traffic and weather; leave ten minutes early.', '出门前看一眼路况和天气，早走十分钟。'], ['If it won’t go in, switch chapters.', '看不进去就换一章，别跟一页死磕。']],
      g: [['Look up tickets for the place you want to go.', '想去的那个地方，今天把票看了。'], ['Open that old bookmark for ten minutes.', '收藏夹里吃灰的那个，点开看十分钟。']],
      m: [['Skip the far places; a walk round the block counts.', '远的先不想，楼下转一圈也算出门。'], ['Skip study today; it won’t count as lazy.', '不学也行，今天不算偷懒。']] },
    { t: [['Check email and the work chat early; don’t wait for the boss.', '邮件和工作群提前看一眼，别等老板找你。'], ['Say less in meetings; don’t rush to give a view.', '会上少说两句，别抢着表态。']],
      g: [['Bring up that idea today; someone will listen.', '想提的那件事今天提，有人听得进去。'], ['Hand in what’s finished; stop fixing it.', '做完的东西今天交，别再改了。']],
      m: [['Carry on as usual; no drama needed.', '照常做，不用加戏。'], ['Leave on time.', '到点就走，别磨蹭。']] },
    { t: [['If the group chat blows up, stay out and watch.', '群里要是聊崩了，别下场，看着就行。'], ['If a friend cancels, ask what happened first.', '朋友放你鸽子，先问一句出了什么事。']],
      g: [['Whoever comes to mind, text them.', '想起谁就给谁发个消息。'], ['If there’s a plan, go; you won’t regret it.', '有局就去，今天去了不会后悔。']],
      m: [['No invitations is normal; it says nothing about you.', '没人约很正常，不是你人缘的问题。'], ['Don’t post if you don’t want to; nobody’s waiting.', '不发朋友圈也行，没人等着。']] },
    { t: [['No phone in bed tonight, or it’s two a.m. again.', '今晚手机别带上床，不然又是两点。'], ['If you want to be alone, say so.', '想一个人待着就直说，别硬撑着陪人。']],
      g: [['Lights out early tonight.', '今晚早点关灯，别熬。'], ['Cancel one thing you dread; nobody will mind.', '推掉一件不想去的事，没人怪你。']],
      m: [['Sleep if you’re sleepy; if not, don’t count sheep.', '困了就睡，不困也别数羊。'], ['Early or late to bed: you know best.', '早睡晚睡，你自己心里有数。']] }];
  var PL_DO3 = [null, // a third thing to do, for when the one on duty has already said the other two in her own way
    { t: ['Do one small thing that makes you feel put together.', '做一件让自己利索的小事，比如洗个头。'], g: ['Post the picture you like.', '挑张喜欢的照片，发出去。'], m: ['Do something just for yourself today.', '今天做件只为自己的小事。'] },
    { t: ['Unsubscribe from one shop that keeps selling to you.', '退订一个老给你推销的店铺消息。'], g: ['Ask for the better price; it’s easier today.', '买东西问一句能不能便宜点。'], m: ['Glance at what renews this month.', '看一眼这个月有什么自动续费。'] },
    { t: ['If a call can say it, call.', '说不清的事，打个电话比打字强。'], g: ['Send the message sitting in your drafts.', '草稿箱里那条，今天发出去。'], m: ['Clear your unread in one sweep.', '未读的红点，一口气清掉。'] },
    { t: ['If home talk heats up, change the subject.', '家里聊到敏感的，换个话题。'], g: ['Send home a photo of your day.', '给家里发张你今天的照片。'], m: ['Water the plant, take out the rubbish.', '浇浇花，把垃圾带下去。'] },
    { t: ['Don’t check when they were last online.', '今天别去看对方几点在线。'], g: ['Settle where to go this weekend.', '把这周末去哪玩定下来。'], m: ['Watch an episode of something you like.', '找部喜欢的剧，看一集。'] },
    { t: ['Set a reminder for the thing you’re likeliest to forget.', '最容易忘的那件，定个提醒。'], g: ['Clear one drawer or one shelf.', '理一格抽屉或者一层架子。'], m: ['Write tomorrow’s list, and stop there.', '把明天的待办列好，就够了。'] },
    { t: ['Talk it over after dinner, not before.', '要谈的事，吃完饭再谈。'], g: ['Thank them for one particular thing.', '为一件具体的小事，跟对方说声谢谢。'], m: ['A short “busy today?” is plenty.', '发一句“今天忙吗”就够了。'] },
    { t: ['Lend no money today, not even a little.', '今天别借钱出去，小钱也别。'], g: ['Pay back one small debt today.', '欠人的小钱，今天还上。'], m: ['Change one old password.', '换一个用了很久的密码。'] },
    { t: ['Book only what can be refunded.', '要订的票，挑能退的。'], g: ['Sign up for the course you keep looking at.', '一直在看的那门课，报了。'], m: ['Take a different street home.', '回家换条街走。'] },
    { t: ['Check what you hand in once more before it goes.', '要交的东西，交之前再核一遍。'], g: ['Write your best idea down in one line.', '把最好的那个想法写成一句话。'], m: ['Take your whole lunch break.', '午休歇足，别边吃边干活。'] },
    { t: ['Mute the noisiest group for today.', '最吵的那个群，今天先静音。'], g: ['Name a time and place in the group.', '在群里定个时间地点。'], m: ['Like a friend’s post; that’s enough.', '给朋友的动态点个赞就够了。'] },
    { t: ['Do Not Disturb on, an hour before bed.', '睡前一小时开勿扰。'], g: ['A hot shower, then bed.', '洗个热水澡，然后上床。'], m: ['Ten quiet minutes, no screen.', '留十分钟，不看屏幕。'] }];
  var PL_MOONDO2 = [null, ['Do your hair properly today.', '把头发好好弄一下。'], ['Buy yourself one small treat.', '给自己买个小东西。'], ['Answer the messages you’ve left.', '没回的消息，今天回了。'],
    ['Send home a photo.', '给家里发张照片。'], ['Plan something fun for tonight.', '今晚给自己安排点好玩的。'], ['Clear one small corner.', '收拾一个小角落。'], ['Text them first today.', '今天你先给那个人发消息。'],
    ['Write it down, then close the notebook.', '把那件事写下来，再合上本子。'], ['Walk somewhere new.', '去个没去过的地方走走。'], ['Finish one piece of work properly.', '把手上一件活做完整。'],
    ['Say hello in the group chat.', '在群里冒个泡。'], ['Cancel one plan if you need to.', '不想去的局，推掉一个。']];
  var PL_STOP = '今天的了你我他她它是不也就都在这那个一要有没别把给去来说吧呢啊嘛呀哦么还再先会能着过得地很真好们人点下上里什怎样事儿就';
  function plRepeat(a, b) { // how much of b says a again: pairs of characters in common (twice over), and characters that are not little words
    function grams(x) { var c = Array.from(x.replace(/[，。、？！：；…—\s“”‘’（）]/g, '')), g = {}, i; for (i = 0; i + 1 < c.length; i++) if (c[i] + c[i + 1] !== '今天') g[c[i] + c[i + 1]] = 1; return g; }
    function chars(x) { var o = {}; Array.from(x).forEach(function (c) { if (/[\u3400-\u9fff]/.test(c) && PL_STOP.indexOf(c) < 0) o[c] = 1; }); return o; }
    var ga = grams(a), gb = grams(b), ca = chars(a), cb = chars(b), ng = 0, nc = 0, q;
    for (q in ga) if (gb[q]) ng++; for (q in ca) if (cb[q]) nc++;
    return { same: ng >= 2 || nc >= 3, k: 2 * ng + nc };
  }
  function plLeast(list, said) { // the first that does not say again what the one on duty says, else the one that repeats least
    var best = null, i, r;
    for (i = 0; i < list.length; i++) { r = plRepeat(list[i][1], said || ''); if (!r.same) return list[i]; if (!best || r.k < best.k) best = { x: list[i], k: r.k }; }
    return best.x;
  }
  var PL_MIND = [null, // where the Moon is, the mind goes: what that is likely to mean in each house
    ['today you may care more about how you look and feel.', '今天你可能更在意自己的样子和状态。'], ['today you may think about money, and what to buy or eat.', '今天你可能更惦记钱、惦记想买想吃的。'],
    ['today you may talk more, and answer messages quickly.', '今天你可能话多，消息也回得勤。'], ['today you may miss home, or just want to be in.', '今天你可能更想家、想回家待着。'],
    ['today you may want to play, and be easier to charm.', '今天你可能更想玩，也更容易心动。'], ['today your list and the small chores may be on your mind.', '今天你可能惦记着待办和那些小事。'],
    ['today you may care what the one beside you thinks.', '今天你可能更在意身边那个人怎么想。'], ['today a debt or a secret may be on your mind.', '今天你可能惦记着钱账，或者心里藏着的事。'],
    ['today you may want to get away, or learn something new.', '今天你可能想往外跑，或者想学点新东西。'], ['today work may fill your head.', '今天你可能满脑子都是工作。'],
    ['today you may want your friends around you.', '今天你可能更想见朋友、凑热闹。'], ['today you may want to be alone, and see nobody much.', '今天你可能更想一个人待着，不太想见人。']];
  var PL_MOONDO = [null, ['Wear the thing you like best today.', '出门前多照一眼镜子，挑件喜欢的穿。'], ['Go and eat the thing you’ve been wanting.', '想吃的那口今天就去吃。'],
    ['Say what you mean to say today.', '想说的话今天说，消息也回了。'], ['Go home early, or call home.', '今天早点回家，或者给家里打个电话。'], ['Ask them out today.', '想约谁今天就约。'],
    ['Do the most annoying small thing first.', '挑最烦的那件小事先做掉。'], ['Eat with someone you like.', '找个喜欢的人一起吃顿饭。'], ['Tell someone you trust what’s on your mind.', '心里那件事，找个靠谱的人说说。'],
    ['Look up tickets for the place you want to go.', '想去的地方，今天把票看了。'], ['Start on the most important thing first.', '最要紧的那件，今天先动手。'], ['Go if there’s a plan; make one if not.', '有局就去，没局就攒一个。'],
    ['Phone away tonight, and sleep early.', '今晚手机放远点，早点睡。']];
  var PL_SPAN = ['Today', 'This month', 'For some weeks now', 'This year', 'For these two years', 'For years now']; // BEAD_SPAN, to begin a sentence
  var PL_MAX = 70, PL_MAX_EN = 200; // steps 1 and 2 together, at most: characters of Chinese, characters of English
  function plLen(s) { return Array.from(s.replace(/\s+/g, '')).length; }
  function plName(t, start) { var n = (t === 'sun' || t === 'moon' ? 'the ' : '') + PLANET_EN[t]; return start ? n.charAt(0).toUpperCase() + n.slice(1) : n; }
  function plFill(pair, v) { // [en, zh] with {X} filled from v.X = [en, zh]
    return [0, 1].map(function (i) { return pair[i].replace(/\{(\w+)\}/g, function (m, k) { return v[k] ? v[k][i] : m; }); });
  }
  function plCap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function plSign(e) { return e.kind === 'here' ? (TR_HERE[e.t] < 0 ? 't' : 'g') : e.angle === 0 ? (TR_ON[e.t] < 0 ? 't' : 'g') : e.angle === 60 || e.angle === 120 ? 'g' : 't'; }
  function plOpp(e) { // another thing in the house, said short: [en, zh]
    return e.kind === 'here' ? [plName(e.t) + ' is here too', PLANET_ZH[e.t] + '也在这宫'] :
      [plName(e.t) + ' is ' + PL_ANG[e.angle].d[0] + ' from your ' + PLANET_EN[e.n], PLANET_ZH[e.t] + '跟你的' + PLANET_ZH[e.n] + '成 ' + PL_ANG[e.angle].d[1]];
  }
  function plainHouse(p, ctx, h, sign, names, retro, tr, focus, tone, soft, nat, cheek) {
    var seed = p.key + '|' + ctx.key + '|plain|' + h, S = SIGNS[sign], dt = tone === 't' || tone === 'g' ? tone : 'm', evi = hash(seed + '|ev') % 2;
    var ev = PL_EVENT[h][dt][evi], so = [' so ' + ev[0], ev[1]], s1 = [], s2 = [], s2x = [], acts = [PL_DO[h][dt][evi], PL_DO[h][dt][1 - evi], PL_DO3[h][dt]];
    function v(t, n) { return { T: [plName(t, true), PLANET_ZH[t]], t: [plName(t), PLANET_ZH[t]], N: n ? [PLANET_EN[n], PLANET_ZH[n]] : null }; }
    function then(a, why) { return [a[0] + (why ? ' ' + why[0] : '') + '. ' + plCap(ev[0]), a[1] + (why ? why[1] : '') + '：' + ev[1]]; } // a reason it is quiet, then how the house stands
    function join(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
    if (tone === '') { // the Moon is in this house
      PL_AT.moon.forEach(function (x) { s1.push(plFill(x, { S: [S.en, S.zh] })); });
      PL_MOON.forEach(function (x) { s2.push([plCap(x[0]) + PL_MIND[h][0], x[1] + PL_MIND[h][1]]); });
      acts = evi ? [PL_MOONDO2[h], PL_MOONDO[h]] : [PL_MOONDO[h], PL_MOONDO2[h]];
    } else if (retro) {
      s1.push(plFill(PL_AT.retro[0], { S: [S.en, S.zh] }));
      s2.push(plFill(PL_RETRO, { H: [BEAD_HOUSE[h][2], BEAD_HOUSE[h][3]] }));
      acts = [BEAD_RIDER.mercuryR];
    } else if (!focus) { // nothing passes, nothing touches
      var mine = nat.some(function (b) { return b.sign === sign; });
      (mine ? PL_AT.empty : PL_AT.bare).forEach(function (x) { s1.push(plFill(x, { H: [BEAD_HOUSE[h][2], BEAD_HOUSE[h][3]] })); });
      PL_EMPTY.forEach(function (x) { s2.push([plCap(x[0]) + ev[0], x[1] + ev[1]]); });
    } else {
      var t = focus.t, cls = plSign(focus), vars = v(t, focus.n), opp = tr.hits.filter(function (e) { return e !== focus && plSign(e) !== cls; }).sort(function (a, b) { return Math.abs(b.w) - Math.abs(a.w); })[0];
      var even = dt === 'm' && opp && Math.abs(opp.w) >= 0.3; // the house is quiet because something else in it pulls the other way
      if (focus.kind === 'angle') {
        var A = PL_ANG[focus.angle], P = PL_PUSH[t][cls], M = PL_MINE[focus.n];
        vars.D = A.d; vars.A = A.a; vars.P = P; vars.R = [M[0], M[1]];
        (focus.angle === 0 ? PL_AT.on : PL_AT.angle).forEach(function (x) { s1.push(plFill(x, vars)); });
        var f1 = [plName(t, true) + '’s ' + P[0] + ' is ' + A.f1[0] + ' your ' + PLANET_EN[focus.n] + ', which runs ' + M[0] + ',', plFill(['', A.f1[1]], vars)[1]],
          f2 = ['Your ' + PLANET_EN[focus.n] + ' runs ' + M[0] + '; ' + plName(t) + ' brings ' + P[0] + ' and ' + A.f2[0] + ' it,', '你的' + PLANET_ZH[focus.n] + '管' + M[2] + '，' + PLANET_ZH[t] + '带着' + P[1] + A.f2[1] + '，'],
          f2s = ['Your ' + PLANET_EN[focus.n] + ' runs ' + M[0] + '; ' + plName(t) + ' ' + A.f2[0] + ' it,', '你的' + PLANET_ZH[focus.n] + '管' + M[2] + '，' + PLANET_ZH[t] + A.f2[1] + '，'];
        var why = null;
        if (dt === 'm') why = even ? plFill(PL_WHY.even, { O: plOpp(opp) }) : BEAD_SLOW[t] ? plFill(PL_WHY.slow, { T: [plName(t), PLANET_ZH[t]] }) :
          focus.orb >= TR_ORB[t] / 2 ? plFill(PL_WHY.loose, { d: [String(Math.round(focus.orb)), String(Math.round(focus.orb))] }) : PL_WHY.mild;
        if (why) { s2.push(then(f2s, why)); s2.push(then(f1, why)); var f0 = plFill(A.f0, vars); s2x.push(then([f0[0] + ',', f0[1] + '，'], why)); } else [f1, f2].forEach(function (f) { s2.push(join(f, so)); }); // s2x: shorter, kept for when the others run long
      } else { // a planet passing through decides the house
        var others = names.filter(function (n) { return n !== t && n !== 'moon'; }).slice(0, 2), W = BEAD_SPAN[BEAD_PACE[t]];
        vars.S = [S.en, S.zh]; vars.W = [W[0], W[1]]; vars.W2 = [PL_SPAN[BEAD_PACE[t]], W[1]];
        vars.O = others.length ? [', along with ' + others.map(function (n) { return plName(n); }).join(' and '), '，' + others.map(function (n) { return PLANET_ZH[n]; }).join('和') + '也在'] : ['', ''];
        PL_AT.here.forEach(function (x) { s1.push(plFill(x, vars)); });
        if (dt !== 'm') PL_HERE[t].forEach(function (x) { s2.push([plCap(x[0]) + ',' + so[0], x[1] + '：' + so[1]]); });
        else if (even) { var P2 = PL_PUSH[t][cls]; s2.push(then([plName(t, true) + ' brings ' + P2[0] + ' here,', PLANET_ZH[t] + '带着' + P2[1] + '来这宫，'], plFill(PL_WHY.even, { O: plOpp(opp) }))); }
        else {
          var wk = plFill(PL_WEAK[t] || PL_WEAK.other, { T: [plName(t, true), PLANET_ZH[t]] }), lone = !tr.hits.some(function (e) { return e.kind === 'angle'; });
          if (lone) s2.push(then([wk[0] + ', and it touches none of your birth planets', wk[1] + '，也没碰到你出生时的星']));
          s2.push(then(wk));
        }
      }
    }
    if (soft && dt === 't' && tone !== '' && !retro) { var e0 = hash(seed + '|easy') % BEAD_EASY.length; acts = BEAD_EASY.slice(e0).concat(BEAD_EASY.slice(0, e0)); } // a low day: what is hard on a house is left for another day
    var act = plLeast(acts, cheek && cheek[1]);
    // the wording for the day; if the two steps together run long, the next that does not, and failing that the shortest
    var n = s1.length * s2.length, start = hash(seed + '|say') % n, best = null, i;
    for (i = 0; i < n; i++) {
      var j = (start + i) % n, a = s1[j % s1.length], b = s2[Math.floor(j / s1.length) % s2.length], L = plLen(a[1] + b[1]);
      if (L <= PL_MAX && (a[0] + b[0]).length <= PL_MAX_EN) { best = [a, b]; break; }
      if (!best || L < best.L) { best = [a, b]; best.L = L; }
      if (i === n - 1 && s2x.length) { s2 = s2x; s2x = []; n = s1.length; i = -1; start = 0; } // none fitted: the shorter wordings, kept back till now
    }
    return { at: best[0], mean: [best[1][0].replace(/^ /, ''), best[1][1]], act: act };
  }
  function plainToday(p, ctx) { // the line under the first card as the page opens on today's transits: where the Moon is, and what that is likely to mean
    if (!p || !ctx) return null;
    var h = mod(ctx.moonSign - p.houseSign, 12) + 1, S = SIGNS[ctx.moonSign];
    return ['The Moon is in ' + S.en + ', your house of ' + BEAD_HOUSE[h][0] + ': ' + PL_MIND[h][0],
      '月亮今天在' + S.zh + '座，落在' + BEAD_HOUSE[h][1] + '的那一宫。月亮管情绪，所以' + PL_MIND[h][1]];
  }
  function plainWhy(g) { // why this one is on duty today, plainly
    var en = plName(g.who, true), zh = PLANET_ZH[g.who];
    if (!g.natal) return g.forced ? [en + ' is on duty today: it is passing through your ' + BEAD_NUM_EN[g.house] + ' house.', '今天由' + zh + '当班：它正走在你的第' + BEAD_NUM_ZH[g.house] + '宫。'] :
      ['Nothing in today’s sky is close to your chart, so the Moon is on duty.', '今天天上没有哪颗星跟你的星盘贴得特别紧，就由月亮当班。'];
    var A = PL_ANG[g.angle], N = [PLANET_EN[g.natal], PLANET_ZH[g.natal]];
    if (g.forced) return [en + ' is on duty today (chosen to preview it): it is ' + A.d[0] + ' from your birth ' + N[0] + ' (' + A.a[0] + ').', '今天由' + zh + '当班（预览指定）：它跟你出生时的' + N[1] + '成 ' + A.d[1] + '（' + A.a[1] + '）。'];
    return g.angle === 0 ? [en + ' is on duty today: it sits right on your birth ' + N[0] + ' (a conjunction), the closest contact in your sky today.', '今天由' + zh + '当班：它正好叠在你出生时的' + N[1] + '上（合相），是今天跟你最紧的一组。'] :
      [en + ' is on duty today: it is ' + A.d[0] + ' from your birth ' + N[0] + ' (' + A.a[0] + '), the closest contact in your sky today.', '今天由' + zh + '当班：它跟你出生时的' + N[1] + '成 ' + A.d[1] + '（' + A.a[1] + '），是今天跟你最紧的一组。'];
  }

  // ---- [stream:rising] ----
  /* The sign that was coming up over the horizon at a birth (the Ascendant): it needs the moment and the place. jd: the moment, in universal time;
     lat, lon: degrees north and east. The angle of the sky's equator that stands on the meridian there is reckoned first (sidereal time), then the
     point of the zodiac on the eastern horizon. Near the poles the zodiac can lie along the horizon and the sum can give the setting side, so from
     66 degrees on nothing is given, and the houses are then counted from the Sun sign as where no hour is known. */
  var ASC_MAX = 66, HOUSE_ONE = { en: 'The Moon is in your rising sign: do the thing that is most you.', zh: '月亮走到你的上升星座，做最像你的那件事。' };
  function ascendant(jd, lat, lon) {
    if (!isFinite(jd) || !isFinite(lat) || !isFinite(lon) || Math.abs(lat) >= ASC_MAX) return null;
    var D = jd - 2451545.0, T = D / 36525, om = rad(125.04 - 1934.136 * T);
    var eps = 23.4392911 - 0.0130042 * T + 0.00256 * Math.cos(om); // the slant of the Earth's axis that day
    var ramc = rad(mod(280.46061837 + 360.98564736629 * D + 0.000387933 * T * T - 0.00478 * Math.sin(om) * Math.cos(rad(eps)) + lon, 360));
    return mod(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(rad(eps)) + Math.tan(rad(lat)) * Math.sin(rad(eps)))) * 180 / Math.PI, 360);
  }
  function houseSays(p, h) { // what today's Moon in this house asks for. The first house is the rising sign where that is known, and is then called so: the line kept for it speaks of the Sun's
    var H = HOUSES[h]; if (h !== 1 || !p || p.ascLon === null || p.ascLon === undefined) return H;
    return { styles: H.styles, en: HOUSE_ONE.en, zh: HOUSE_ONE.zh, yEn: H.yEn, yZh: H.yZh };
  }

  // ---- [exports:rising] ----
  api.ascendant = ascendant; api.houseSays = houseSays;
  // ---- [exports:guardian] ----
  api.guardianOfDay = guardianOfDay; api.guardianWords = guardianWords; api.GUARD_TONE = GUARD_TONE; api.GUARD_VOICE = GUARD_VOICE; api.wearOfDay = wearOfDay; api.WEAR_SAY = WEAR_SAY; api.GUARD_COLOR = GUARD_COLOR;
  // ---- [exports:transit] ----
  api.transitsOf = transitsOf; api.BEAD_DO = BEAD_DO; api.CONTACT_ADVICE = CONTACT_ADVICE; api.TR_ORB = TR_ORB;
  // ---- [exports:today] ----
  api.todayPhase = todayPhase; api.todayLuck = todayLuck; api.LUCK_DIR = LUCK_DIR; api.LUCK_NUM = LUCK_NUM;
  // ---- [exports:plain] ----
  api.plainToday = plainToday; api.plainWhy = plainWhy; api.PL_EVENT = PL_EVENT; api.PL_DO = PL_DO; api.PL_MIND = PL_MIND;
  // ---- [exports:pair] ----
  api.pairOfDay = pairOfDay; api.pairWords = pairWords; api.PAIR_TOPIC = PAIR_TOPIC; api.PAIR_APART = PAIR_APART; api.PAIR_REL = PAIR_REL; api.PAIR_LEAD = PAIR_LEAD;

  // ---- [exports:sky] ----


  // ---- [exports:bazi] ----


  // ---- [exports:drink] ----


  // ---- [exports:plate] ----
  api.shown = shown;


  // ---- [exports:energy] ----
  api.effortOf = effortOf; api.EFFORT = EFFORT; api.WEIGHT = WEIGHT; api.energyShare = energyShare; api.TR_STYLE = TR_STYLE;
  api.EFFORT_STYLE = EFFORT_STYLE; api.tasteOf = tasteOf; api.WHY_STYLE = WHY_STYLE; api.WHY_EFFORT = WHY_EFFORT; api.effortOf = api.effortOf || effortOf;

  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TSEngine = api;
})(typeof window !== 'undefined' ? window : this);

