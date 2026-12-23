/* Today's Sign: what to wear today (the card for whoever has not dressed yet).
   No drawing in here (wardrobe.js draws) and nothing random: the same person, card day, half of the day, answers and weather give the same outfit. It
   runs under Node too. What decides what:
     the colour     the five elements: the lucky one of today for this person, the very one the door shows (TSEngine.todayLuck); all five are put in order by it
     the cut        Venus in the birth chart; the rising sign, where it is known, chooses what is worn below; today's Moon the feel of the cloth
     one accent     the one on duty today, in its own colour (TSEngine.GUARD_COLOR), which the bead names as well
     how warm       the real weather of the next hours (api.weather.gov, in the United States), and where there is none, the month and the latitude, and it says so
   pick(input) -> what is kept with the turned card (S.opened.wear) and drawn; words(w, E) -> what is said, both languages. The weather is asked for once at a
   deal, for a place rounded to about a kilometre, four seconds at most, and is neither stored by itself nor logged. */
(function (root) {
  'use strict';
  function mod(a, n) { return ((a % n) + n) % n; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  var ELS = ['wood', 'fire', 'earth', 'metal', 'water'];

  /* ---------- the five colours, put in order for this person today ----------
     First the lucky one. Then the one that feeds it, the one it feeds, the one it keeps in check, and last the one that keeps it in check: wear little of that. */
  function rank(el) { var i = ELS.indexOf(el); return [0, 4, 1, 2, 3].map(function (k) { return ELS[(i + k) % 5]; }); }

  /* ---------- the clothes ---------- */
  // slot, name; warm: the bands of weather it can be worn in (0: 5 °C and under, 1: to 14, 2: to 22, 3: over); w: only for whoever said she is a woman
  var P = {
    coat: { s: 'outer', zh: '大衣', en: 'Long coat', b: [1, 0.8, 0, 0], buy: ['羊毛大衣', 'wool coat'] }, trench: { s: 'outer', zh: '风衣', en: 'Trench coat', b: [0, 1, 0.35, 0], buy: ['风衣', 'trench coat'] },
    puffer: { s: 'outer', zh: '羽绒服', en: 'Down jacket', b: [1.1, 0.5, 0, 0], buy: ['短款羽绒服', 'short down jacket'] }, blazer: { s: 'outer', zh: '西装', en: 'Blazer', b: [0, 0.6, 1, 0], buy: ['西装外套', 'blazer'] },
    biker: { s: 'outer', zh: '皮衣', en: 'Leather jacket', b: [0, 1, 0.8, 0], buy: ['机车皮衣', 'biker jacket'] }, cardigan: { s: 'outer', zh: '开衫', en: 'Cardigan', b: [0, 0.35, 1, 0], buy: ['针织开衫', 'knit cardigan'] },
    rollneck: { s: 'top', zh: '高领', en: 'roll-neck', b: [1.1, 1, 0.1, 0], buy: ['高领毛衣', 'turtleneck sweater'] }, knit: { s: 'top', zh: '粗针毛衣', en: 'cable knit', b: [1, 0.9, 0.5, 0], buy: ['麻花毛衣', 'cable knit sweater'] },
    shirt: { s: 'top', zh: '衬衫', en: 'shirt', b: [0.2, 0.8, 1, 0.7], buy: ['衬衫', 'button-up shirt'] }, tee: { s: 'top', zh: 'T 恤', en: 'T-shirt', b: [0, 0.3, 1, 1.3], buy: ['纯棉 T 恤', 'cotton t-shirt'] }, hoodie: { s: 'top', zh: '卫衣', en: 'hoodie', b: [0.7, 0.8, 0.7, 0], buy: ['连帽卫衣', 'hoodie'] },
    straight: { s: 'bottom', zh: '直筒裤', en: 'straight trousers', b: [1, 1, 1, 0.8] }, wide: { s: 'bottom', zh: '阔腿裤', en: 'wide trousers', b: [1, 1, 1, 1] }, jeans: { s: 'bottom', zh: '牛仔裤', en: 'jeans', b: [0.9, 1, 1, 0.9] }, skirt: { s: 'bottom', zh: '百褶长裙', en: 'pleated skirt', b: [0.5, 0.9, 1, 1], w: 1 },
    slip: { s: 'dress', zh: '吊带裙', en: 'Slip dress', b: [0, 0, 1, 1.2], w: 1, buy: ['缎面吊带长裙', 'satin slip dress'] }, pyjamas: { s: 'home', zh: '睡衣', en: 'pyjamas', b: [1, 1, 1, 1], buy: ['缎面睡衣套装', 'satin pyjama set'] },
    boots: { s: 'shoes', zh: '短靴', en: 'ankle boots', b: [1, 1, 0.4, 0] }, loafers: { s: 'shoes', zh: '乐福鞋', en: 'loafers', b: [0.1, 0.8, 1, 0.8] }, sneakers: { s: 'shoes', zh: '球鞋', en: 'sneakers', b: [0.06, 0.7, 1, 1] }, heels: { s: 'shoes', zh: '高跟鞋', en: 'heels', b: [0, 0.3, 0.8, 0.9], w: 1 }, slippers: { s: 'shoes', zh: '拖鞋', en: 'slippers', b: [0, 0, 0, 0] },
    scarf: { s: 'accent', zh: '围巾', en: 'scarf' }, beanie: { s: 'accent', zh: '毛线帽', en: 'beanie' }, bag: { s: 'accent', zh: '手袋', en: 'bag' }, earrings: { s: 'accent', zh: '耳环', en: 'earrings', w: 1 }, umbrella: { s: 'accent', zh: '伞', en: 'umbrella' }
  };
  // What goes over what, and under it.
  var OVER = { coat: { rollneck: 1, knit: 0.9, shirt: 0.6, hoodie: 0.35 }, trench: { rollneck: 1, shirt: 1, knit: 0.8, hoodie: 0.35 }, puffer: { knit: 1, rollneck: 0.9, hoodie: 1 }, blazer: { rollneck: 1, knit: 0.5, shirt: 1, tee: 0.9, slip: 0.9 }, biker: { tee: 1, rollneck: 1, hoodie: 0.5, slip: 1, knit: 0.4 }, cardigan: { shirt: 1, tee: 1, slip: 0.9, rollneck: 0.4 }, none: { shirt: 1, tee: 1, knit: 0.8, hoodie: 0.8, slip: 1 } };
  var UNDER = { coat: { straight: 0.8, wide: 1.1, jeans: 0.7, skirt: 1.1 }, trench: { straight: 0.8, wide: 1, jeans: 1, skirt: 1 }, puffer: { straight: 0.7, wide: 0.8, jeans: 1.2, skirt: 0.6 }, blazer: { straight: 0.9, wide: 1.1, jeans: 1, skirt: 0.9 }, biker: { straight: 0.7, wide: 0.7, jeans: 1.1, skirt: 1 }, cardigan: { straight: 0.7, wide: 1.1, jeans: 1, skirt: 1.2 }, none: { straight: 0.6, wide: 1.1, jeans: 1.2, skirt: 1.2 } };
  var FEET = { coat: { boots: 1, loafers: 0.8, heels: 0.7, sneakers: 0.4 }, trench: { boots: 0.9, loafers: 1, heels: 0.7, sneakers: 0.6 }, puffer: { boots: 1, sneakers: 0.9, loafers: 0.2 }, blazer: { loafers: 1, heels: 1, boots: 0.6, sneakers: 0.6 }, biker: { boots: 1, sneakers: 0.8, heels: 0.5, loafers: 0.3 }, cardigan: { loafers: 1, sneakers: 1, boots: 0.6, heels: 0.5 }, none: { sneakers: 1, loafers: 0.9, heels: 0.8, boots: 0.4 } };

  /* ---------- Venus: the cut. One clause each, that ends on the person; like: what it leans to ---------- */
  var VENUS = [
    { zh: '利落的短款最衬你', en: 'short, sharp cuts suit you best', like: ['puffer', 'biker', 'tee', 'jeans', 'boots', 'sneakers'] },
    { zh: '料子好、穿着舒服的最衬你', en: 'good cloth that feels good on suits you best', like: ['coat', 'cardigan', 'knit', 'wide', 'skirt', 'loafers', 'boots'] },
    { zh: '轻便、好叠穿的最衬你', en: 'light things you can layer suit you best', like: ['shirt', 'cardigan', 'trench', 'blazer', 'straight', 'sneakers', 'loafers'] },
    { zh: '软的针织最衬你', en: 'soft knits suit you best', like: ['cardigan', 'knit', 'rollneck', 'skirt', 'loafers'] },
    { zh: '有气派、带点金的最衬你', en: 'something grand with a touch of gold suits you best', like: ['coat', 'blazer', 'slip', 'wide', 'heels', 'boots'] },
    { zh: '干净、合身的最衬你', en: 'clean lines and a true fit suit you best', like: ['shirt', 'trench', 'blazer', 'straight', 'rollneck', 'loafers'] },
    { zh: '线条柔、上下配得匀的最衬你', en: 'soft lines, well matched, suit you best', like: ['skirt', 'slip', 'blazer', 'coat', 'heels', 'loafers'] },
    { zh: '贴身、带点皮的最衬你', en: 'a close fit with a little leather suits you best', like: ['biker', 'rollneck', 'slip', 'straight', 'boots'] },
    { zh: '宽松、走得动的最衬你', en: 'easy clothes you can walk in suit you best', like: ['puffer', 'hoodie', 'knit', 'jeans', 'sneakers', 'boots'] },
    { zh: '剪裁好、经典的最衬你', en: 'a good cut and a classic suit you best', like: ['coat', 'blazer', 'trench', 'rollneck', 'straight', 'loafers'] },
    { zh: '混着搭、不撞衫的最衬你', en: 'an odd mix nobody else has on suits you best', like: ['puffer', 'hoodie', 'trench', 'wide', 'sneakers'] },
    { zh: '软的、垂下来的最衬你', en: 'soft things that fall and drape suit you best', like: ['slip', 'cardigan', 'wide', 'skirt', 'knit'] }
  ];
  // The rising sign: what people see first, and so what is worn below.
  var RISING = [['爽利', 'quick'], ['稳当', 'steady'], ['灵活', 'lively'], ['温和', 'gentle'], ['有气场', 'commanding'], ['干净', 'neat'], ['好相处', 'easy to be with'], ['有点神秘', 'a little hard to read'], ['大方', 'open'], ['靠谱', 'dependable'], ['有主见', 'your own person'], ['柔和', 'soft']];
  var BELOW = { fire: { straight: 1.5, jeans: 1.8 }, earth: { wide: 1.9, straight: 1.1 }, air: { straight: 1.5, jeans: 1.5 }, water: { wide: 1.7, skirt: 1.9 } };
  var LINE = { straight: ['下面配直筒裤，利落', 'straight trousers below keep it clean'], wide: ['下面配阔腿裤，撑得开', 'wide trousers below carry it'], jeans: ['下面配牛仔裤，不端着', 'jeans below keep it easy'], skirt: ['下面配百褶长裙，走起来好看', 'a pleated skirt below moves well'], slip: ['一条吊带裙，不用多配', 'one slip dress says enough'], pyjamas: ['在家也穿整套的', 'even at home, a matching set'] };
  // Today's Moon, by the element of its sign: the feel of the cloth.
  var CLOTH = { fire: { zh: '挺一点的', en: 'cloth with some body', like: ['shirt', 'rollneck', 'blazer', 'biker', 'straight'] }, earth: { zh: '厚实、摸着舒服的', en: 'solid cloth that is good to touch', like: ['knit', 'rollneck', 'jeans', 'coat'] }, air: { zh: '轻的、透气的', en: 'light cloth that breathes', like: ['shirt', 'tee', 'cardigan', 'trench'] }, water: { zh: '软的、会垂的', en: 'soft cloth that falls', like: ['knit', 'slip', 'skirt', 'wide', 'cardigan'] } };
  var CLOTH_OF = { rollneck: ['earth', 'fire'], knit: ['earth', 'water'], shirt: ['fire', 'air'], tee: ['air'], hoodie: ['earth', 'water'], slip: ['water'], pyjamas: ['water', 'air'] };
  // The one on duty: what it would hand you, first choice first; its dye.
  var GUARD = { sun: ['gold', ['earrings', 'bag', 'scarf', 'beanie']], moon: ['pearl', ['scarf', 'bag', 'earrings', 'beanie']], mercury: ['silver', ['bag', 'scarf', 'earrings', 'beanie']], venus: ['rose', ['earrings', 'scarf', 'bag', 'beanie']], mars: ['scarlet', ['beanie', 'bag', 'scarf', 'earrings']], jupiter: ['royal', ['bag', 'scarf', 'beanie', 'earrings']], saturn: ['lilac', ['scarf', 'bag', 'beanie', 'earrings']], uranus: ['azure', ['beanie', 'earrings', 'bag', 'scarf']], neptune: ['sea', ['scarf', 'earrings', 'bag', 'beanie']], pluto: ['garnet', ['bag', 'scarf', 'earrings', 'beanie']] };

  /* ---------- the quiet colours beside the lucky one: none of them is the colour to wear little of today ----------
     big: a coat or trousers; under: what is worn next to it; low: below; shoe; line: the lining; trim: the three colours of the ornament */
  var QUIET = {
    fire: [{ big: 'camel', under: 'cream', low: 'cocoa', shoe: 'cocoa', line: 'cocoa', trim: ['ink', 'fire', 'camel'] }, { big: 'cocoa', under: 'ivory', low: 'camel', shoe: 'cocoa', line: 'sand', trim: ['cocoa', 'fire', 'sand'] }, { big: 'sand', under: 'cream', low: 'cocoa', shoe: 'cocoa', line: 'brick', trim: ['cocoa', 'fire', 'cream'] }],
    wood: [{ big: 'camel', under: 'ink', low: 'cocoa', shoe: 'cocoa', line: 'cocoa', trim: ['ink', 'wood', 'camel'] }, { big: 'navy', under: 'camel', low: 'coal', shoe: 'ink', line: 'cocoa', trim: ['navy', 'wood', 'camel'] }, { big: 'cocoa', under: 'camel', low: 'navy', shoe: 'cocoa', line: 'navy', trim: ['ink', 'wood', 'sand'] }],
    earth: [{ big: 'cocoa', under: 'cream', low: 'cocoa', shoe: 'cocoa', line: 'cocoa', trim: ['cocoa', 'brick', 'cream'] }, { big: 'wine', under: 'cream', low: 'wine', shoe: 'wine', line: 'wine', trim: ['wine', 'earth', 'cream'] }, { big: 'coal', under: 'ivory', low: 'coal', shoe: 'ink', line: 'cocoa', trim: ['ink', 'earth', 'cream'] }],
    metal: [{ big: 'camel', under: 'cocoa', low: 'camel', shoe: 'cocoa', line: 'cocoa', trim: ['cocoa', 'camel', 'metal'] }, { big: 'coal', under: 'ink', low: 'coal', shoe: 'ink', line: 'ink', trim: ['ink', 'silver', 'camel'] }, { big: 'navy', under: 'silver', low: 'navy', shoe: 'ink', line: 'navy', trim: ['navy', 'silver', 'metal'] }],
    water: [{ big: 'silver', under: 'ivory', low: 'coal', shoe: 'ink', line: 'ink', trim: ['ink', 'water', 'silver'] }, { big: 'coal', under: 'silver', low: 'ivory', shoe: 'ink', line: 'navy', trim: ['navy', 'silver', 'ivory'] }, { big: 'ink', under: 'ivory', low: 'silver', shoe: 'ink', line: 'pine', trim: ['ink', 'pine', 'silver'] }]
  };
  var JEANS = { fire: 'cream', wood: 'denim', earth: 'denim', metal: 'denim', water: 'denim' }; // blue is water: not on a day when that is the colour to wear little of
  var DYE_WORD = { camel: ['驼色', 'camel'], cream: ['米白', 'cream'], ivory: ['米白', 'ivory'], cocoa: ['深棕', 'dark brown'], sand: ['沙色', 'sand'], moss: ['苔绿', 'moss green'], ink: ['墨黑', 'black'], navy: ['藏青', 'navy'], coal: ['炭灰', 'charcoal'], wine: ['酒红', 'wine red'], silver: ['银灰', 'silver grey'], denim: ['牛仔蓝', 'denim blue'], pine: ['松绿', 'pine green'], brick: ['砖红', 'brick red'] };
  var BUY = { wood: ['青绿', 'jade green'], fire: ['朱红', 'red'], earth: ['赭黄', 'ochre yellow'], metal: ['月白', 'off-white'], water: ['墨蓝', 'navy blue'] };

  /* ---------- weather ---------- */
  var BAND = [5, 14, 22], WAIT = 4000, NWS = 'https://api.weather.gov';
  function bandOf(t) { return t <= BAND[0] ? 0 : t <= BAND[1] ? 1 : t <= BAND[2] ? 2 : 3; }
  function chill(t, v) { return t <= 10 && v > 4.8 ? Math.min(t, 13.12 + 0.6215 * t - 11.37 * Math.pow(v, 0.16) + 0.3965 * t * Math.pow(v, 0.16)) : t; } // the usual index: degrees, kilometres an hour
  function inStates(lat, lon) { return (lat > 24 && lat < 49.6 && lon > -125.2 && lon < -66.7) || (lat > 51 && lat < 71.7 && lon > -180 && lon < -129.5) || (lat > 18.7 && lat < 22.6 && lon > -160.6 && lon < -154.5) || (lat > 17.5 && lat < 18.7 && lon > -67.4 && lon < -64.4); }
  // The hours ahead, as the reply gives them: { lo, hi, t (the mean), feels, wind, wet: '' | 'rain' | 'snow', windy }
  function readHours(reply, at) {
    var list = reply && reply.properties && reply.properties.periods; if (!list || !list.length) return null; var now = +at, use = [], i;
    for (i = 0; i < list.length && use.length < 9; i++) { var p = list[i], end = Date.parse(p.endTime || p.startTime) + (p.endTime ? 0 : 3600000); if (end > now) use.push(p); } if (use.length < 2) return null;
    var lo = 1e9, hi = -1e9, sum = 0, wind = 0, rain = 0, snow = 0; use.forEach(function (p) { var t = p.temperatureUnit === 'C' ? p.temperature : (p.temperature - 32) / 1.8, v = Math.max.apply(null, (String(p.windSpeed || '0').match(/\d+/g) || ['0']).map(Number)) * (/km/.test(p.windSpeed) ? 1 : 1.609), pop = p.probabilityOfPrecipitation && p.probabilityOfPrecipitation.value || 0, w = p.shortForecast || ''; lo = Math.min(lo, t); hi = Math.max(hi, t); sum += t; wind = Math.max(wind, v); if (pop >= 45) { if (/snow|flurr|sleet|ice|wintry/i.test(w)) snow++; else rain++; } });
    if (!isFinite(lo) || !isFinite(sum)) return null; var t = sum / use.length; return { src: 'nws', lo: Math.round(lo), hi: Math.round(hi), t: Math.round(t), feels: Math.round(chill(t, wind)), wind: Math.round(wind), wet: rain || snow ? (snow >= rain ? 'snow' : 'rain') : '', windy: wind >= 25 };
  }
  // No weather to be had: what the month is like at that latitude (without one: forty degrees north). Rough, and said to be.
  function byMonth(at, lat) { var l = typeof lat === 'number' && isFinite(lat) ? lat : 40, a = Math.min(66, Math.abs(l)), m = at.getMonth() + (at.getDate() - 15) / 30, amp = Math.min(13, 0.3 * a), t = 27 - 0.0078 * a * a - amp * Math.cos((m - (l < 0 ? 6.6 : 0.6)) * Math.PI / 6); return { src: 'month', month: at.getMonth() + 1, t: Math.round(t), feels: Math.round(t), lo: Math.round(t), hi: Math.round(t), wind: 0, wet: '', windy: false }; }
  // opt: { fetch, at: Date, spot: { lat, lon } or null, ms }. Always answers, never fails; one question at a time.
  function weather(opt) {
    opt = opt || {}; var at = opt.at || new Date(), s = opt.spot, f = opt.fetch || (typeof fetch === 'function' ? function (u, o) { return fetch(u, o); } : null), plain = byMonth(at, s ? s.lat : null);
    if (!s || !f || !inStates(s.lat, s.lon)) return Promise.resolve(plain);
    var ctl = typeof AbortController === 'function' ? new AbortController() : null, timer, late = new Promise(function (ok) { timer = setTimeout(function () { ok(null); if (ctl) ctl.abort(); }, opt.ms || WAIT); });
    function get(u) { return f(u, { signal: ctl ? ctl.signal : undefined, credentials: 'omit', headers: { accept: 'application/geo+json' } }).then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); }); }
    var run = get(NWS + '/points/' + (+s.lat).toFixed(2) + ',' + (+s.lon).toFixed(2)).then(function (j) { var u = j && j.properties && j.properties.forecastHourly; if (!u || u.indexOf(NWS + '/') !== 0) throw new Error('no address'); return get(u); }).then(function (j) { return readHours(j, at); });
    return Promise.race([run, late]).then(function (w) { clearTimeout(timer); return w || plain; }, function () { clearTimeout(timer); return plain; });
  }

  /* ---------- the choice ----------
     input: { E: TSEngine, person, ctx, planets (at birth), gender, half, stay (a day at home), energy, mood, weather } */
  function venusOf(planets) { var v = null; (planets || []).forEach(function (b) { if (b.name === 'venus') v = b; }); return v ? Math.floor(mod(v.lon, 360) / 30) : 6; }
  function pick(input) {
    var E = input.E, p = input.person, ctx = input.ctx; if (!E || !p || !ctx) return null; var luck = E.todayLuck(p, ctx), el = luck.colour.el, order = rank(el), venus = venusOf(input.planets), V = VENUS[venus], wx = input.weather || byMonth(new Date(ctx.y, ctx.m - 1, ctx.d), null), band = bandOf(wx.feels), her = input.gender === 'f', moonEl = E.SIGNS[ctx.moonSign].el, rise = p.ascLon === null || p.ascLon === undefined ? null : Math.floor(mod(p.ascLon, 360) / 30);
    var g = E.guardianOfDay(p, ctx, input.planets), who = g && GUARD[g.who] ? g.who : 'moon', seed = [p.key, ctx.key, input.half || '', input.stay ? 'home' : 'out'].join('|');
    function like(id) { return (V.like.indexOf(id) >= 0 ? 2.6 : 1) * (CLOTH[moonEl].like.indexOf(id) >= 0 ? 1.5 : 1); }
    function chance(key) { return -Math.log(-Math.log(0.0005 + 0.999 * rng(hash(seed + '|' + key))())) * 0.42; } // a little of the day's own in it, so that a week is not seven times the same
    var low = input.energy !== null && input.energy !== undefined && input.energy < 0.4, tired = input.mood === 'tired' || input.mood === 'low', best = null, set;
    if (input.stay) set = home(); else {
      ['coat', 'trench', 'puffer', 'blazer', 'biker', 'cardigan', 'none'].forEach(function (o) {
        var wo = o === 'none' ? [0, 0, 0.45, 1][band] : P[o].b[band]; if (!wo) return; if (o !== 'none') wo *= like(o); if (wx.wet && (o === 'trench' || o === 'puffer')) wo *= 1.8; if (wx.wet && (o === 'biker' || o === 'blazer')) wo *= 0.45; if (wx.windy && o === 'none' && band < 3) return;
        Object.keys(OVER[o]).forEach(function (t) {
          if (P[t].w && !her) return; var wt = OVER[o][t] * P[t].b[band] * like(t); if (!wt || (t === 'slip' && (band < 2 || (o === 'none' && band < 3)))) return; if (band === 1 && (t === 'tee' || (t === 'shirt' && (/blazer|biker|cardigan/.test(o) || wx.feels < 10)))) return; // a slip dress goes out by itself only over 22 degrees; under 14 there is wool beneath a jacket
          (t === 'slip' ? [''] : Object.keys(UNDER[o])).forEach(function (b) {
            if (b && P[b].w && !her) return; var wb = b ? UNDER[o][b] * P[b].b[band] * like(b) * (rise === null ? 1 : BELOW[E.SIGNS[rise].el][b] || 1) * (wx.wet && (b === 'skirt' || b === 'wide') ? 0.45 : 1) : 1.9;
            Object.keys(FEET[o]).forEach(function (s) {
              if (P[s].w && !her) return; var ws = FEET[o][s] * P[s].b[band] * like(s); if (wx.wet && s !== 'boots') ws *= s === 'heels' ? 0.02 : 0.35; if (s === 'heels' && (low || tired)) ws *= 0.03; if (t === 'slip' && s === 'boots' && band > 2) ws *= 0.2; if (!ws) return;
              var k = [o, t, b, s].join(','), v = Math.log(wo * wt * wb * ws) + chance(k) + chance(o) * 1.3 + chance(t); if (!best || v > best.v) best = { v: v, outer: o === 'none' ? '' : o, top: t === 'slip' ? '' : t, dress: t === 'slip' ? t : '', bottom: b, shoes: s };
            });
          });
        });
      });
      set = best;
    }
    function home() { var soft = [1, 3, 4, 6, 11].indexOf(venus) >= 0 || (venus === 9 && band < 1), a = Math.log(soft ? 2.4 : 1) + chance('pyjamas'), b = Math.log(soft ? 1 : 1.6) + chance('hoodie'); return a > b ? { outer: 'cardigan', top: '', dress: 'pyjamas', bottom: '', shoes: 'slippers' } : { outer: '', top: band > 2 ? 'tee' : 'hoodie', dress: '', bottom: 'wide', shoes: 'slippers' }; }
    // the accent: in the rain an umbrella; in the cold something round the neck or on the head; else what the one on duty would hand you. At home it is the slippers
    var acc = 'slippers'; if (!input.stay) { var can = wx.wet === 'rain' ? ['umbrella'] : band === 0 ? ['scarf', 'beanie'] : band === 1 ? (wx.windy ? ['scarf'] : wx.feels <= 7 ? ['scarf', 'beanie', 'bag'] : ['scarf', 'bag']) : her ? ['earrings', 'bag'] : ['bag']; if (set.top === 'hoodie' && !set.outer) can = can.filter(function (c) { return c !== 'scarf'; }); if (!can.length) can = ['bag']; acc = can[0]; var i, o = GUARD[who][1]; for (i = 0; i < o.length; i++) if (can.indexOf(o[i]) >= 0) { acc = o[i]; break; } }
    // the colours: the lucky one on the piece seen first (now and then on what is worn under it), quiet ones on the rest
    var q = QUIET[el][hash(seed + '|quiet') % QUIET[el].length], D = {}, onTop = !!(set.outer && set.top && rng(hash(seed + '|where'))() < (el === 'metal' ? 0.75 : 0.36)) || (input.stay && set.outer && rng(hash(seed + '|where'))() < 0.5), main = set.outer ? (onTop ? (set.top || set.dress) : set.outer) : set.dress || set.top;
    if (set.outer) D[set.outer] = main === set.outer ? el : q.big; if (set.top) D[set.top] = main === set.top ? el : q.under; if (set.dress) D[set.dress] = main === set.dress ? el : set.dress === 'pyjamas' ? (el === 'fire' ? 'sand' : el === 'water' ? 'silver' : 'navy') : q.under;
    if (set.bottom) D[set.bottom] = set.bottom === 'jeans' ? JEANS[el] : q.low; D[set.shoes] = set.shoes === 'slippers' ? GUARD[who][0] : set.shoes === 'sneakers' && el !== 'wood' ? 'ivory' : q.shoe; if (acc !== 'slippers') D[acc] = GUARD[who][0];
    if (el === 'wood' && set.shoes === 'sneakers') D.sneakers = 'camel';
    var extra = ''; if (!input.stay && set.dress && !set.outer && acc !== 'bag') { extra = 'bag'; D.bag = q.shoe; } // a dress by itself gets a bag as well
    return { v: 1, el: el, rank: order, venus: venus, rise: rise, moon: ctx.moonSign, who: who, dm: p.dmEl, day: E.STEMS[ctx.pillar.stem].el, stay: !!input.stay, band: band, wx: wx, outer: set.outer, top: set.top, dress: set.dress, bottom: set.bottom, shoes: set.shoes, accent: acc, extra: extra, main: main, dye: D, line: q.line, trim: q.trim, her: her,
      buy: { zh: BUY[el][0] + ' ' + (P[main].buy || [P[main].zh])[0], en: BUY[el][1] + ' ' + (P[main].buy || ['', P[main].en])[1] } }; // buy: words to look for the main piece with, for a link one day; not shown
  }

  /* ---------- the words ---------- */
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function lower(s) { return /^T-/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1); }
  function f(c) { return Math.round(c * 1.8 + 32); }
  function a(en) { return (/^[aeiou]/i.test(en) ? 'an ' : 'a ') + en; }
  function many(id) { return /trousers|jeans|boots|loafers|sneakers|heels|slippers|earrings|pyjamas/.test(P[id].en); }
  function one(id) { return many(id) ? lower(P[id].en) : a(lower(P[id].en)); }
  var MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], MONTH_ZH = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  function words(w, E) {
    var wx = w.wx, L = E.BAZI_LUCKY, C = L[w.el], V = VENUS[w.venus], sg = E.SIGNS[w.venus], first = w.dress && !w.outer ? [w.dress, w.shoes] : w.dress ? [w.outer, w.dress] : w.outer ? [w.outer, w.top] : [w.top, w.bottom], accent = E.GUARD_COLOR[w.who], whoZh = E.PLANET_ZH[w.who], whoEn = (/^(sun|moon)$/.test(w.who) ? 'The ' : '') + E.PLANET_EN[w.who], far = wx.hi - wx.lo >= 5;
    var name = [P[first[0]].zh + '配' + P[first[1]].zh, cap(P[first[0]].en) + ' and ' + lower(P[first[1]].en)];
    var deg = wx.src !== 'nws' ? null : far ? [wx.lo + '–' + wx.hi + ' °C', f(wx.lo) + '–' + f(wx.hi) + ' °F'] : [wx.t + ' °C', f(wx.t) + ' °F'], air = wx.wet === 'snow' ? ['有雪', 'snow'] : wx.wet ? ['有雨', 'rain'] : wx.windy ? ['有风', 'windy'] : null;
    var where = w.stay ? ['在家', 'At home'] : deg || [MONTH_ZH[wx.month - 1] + '月', MONTH[wx.month - 1]], bits = [0, 1].map(function (i) { return [where[i], w.stay || !air ? '' : air[i], i ? lower(C.en) : C.zh].filter(Boolean).join(' · '); });
    // the second sentence: the one thing about today that matters most for what is put on
    var ask = w.stay || wx.src !== 'nws' ? null : about(w), then = w.stay ? ['今天不出门，穿软的就行。', 'You are staying in today, so keep it soft.'] : ask ? ask[0] : ['天气没取到，按' + MONTH_ZH[wx.month - 1] + '月配的。', 'No weather came, so this is dressed for ' + MONTH[wx.month - 1] + '.'];
    var fit = [ '你金星在' + sg.zh + '，' + V.zh + '。' + then[0], 'Your Venus is in ' + sg.en + ': ' + V.en + '. ' + then[1] ];
    // the back: the four that decided
    var low = w.dress || w.bottom, rs = w.rise === null ? null : RISING[w.rise], mine = suits(w, V, !!rs), natal = ['你金星在' + sg.zh + '，' + V.zh + (mine.length ? '，' + mine.map(function (k) { return P[k].zh; }).join('和') + '就是照这个挑的' : '') + '。' + (rs ? '你上升在' + E.SIGNS[w.rise].zh + '，别人第一眼觉得你' + rs[0] + '，' + LINE[low][0] + '。' : ''), 'Your Venus is in ' + sg.en + ': ' + V.en + (mine.length ? ', hence ' + mine.map(function (k) { return 'the ' + lower(P[k].en); }).join(' and ') : '') + '.' + (rs ? ' You have ' + E.SIGNS[w.rise].en + ' rising: at first sight you seem ' + rs[1] + ', and ' + LINE[low][1] + '.' : '')];
    var ms = E.SIGNS[w.moon], cl = feel(w, ms.el), inner = w.top || w.dress, right = (CLOTH_OF[inner] || []).indexOf(ms.el) >= 0, sky = ['月亮今天在' + ms.zh + '，' + cl[0] + (right ? '，' + (w.dress === 'slip' ? '这条' : w.dress ? '这套' : w.outer ? '里面这件' : '这件') + P[inner].zh + '就是' : '') + '。今天当值的是' + whoZh + '，配一点' + accent[1] + '：' + P[w.accent].zh + '。', 'The Moon is in ' + ms.en + ' today, so ' + cl[1] + (right ? ', as ' + (many(inner) ? 'these ' : 'this ') + lower(P[inner].en) + (many(inner) ? ' are' : ' is') : '') + '. ' + whoEn + ' is on duty: add a little ' + accent[0] + ', here ' + one(w.accent) + '.'];
    var r = w.rank, zh = function (e) { return L[e].zh; }, en = function (e) { return lower(L[e].en); }, why = because(w, E), five = [why[0] + zh(r[0]) + '最顺，' + zh(r[1]) + '也帮你，' + zh(r[2]) + '平平，' + zh(r[3]) + '费劲，' + zh(r[4]) + '少穿。没有' + zh(r[0]) + '的衣服，一条围巾、一双袜子也算。', why[1] + cap(en(r[0])) + ' goes best, ' + en(r[1]) + ' helps too, ' + en(r[2]) + ' is neither here nor there, ' + en(r[3]) + ' is uphill, and wear little ' + en(r[4]) + '. Nothing in ' + en(r[0]) + '? A scarf or a pair of socks will do.'];
    var sent = w.stay ? ['你精力快见底，今天宜在家，就按在家配：软的、好脱好穿的。', 'You are running low, so today is for staying in, and this is dressed for home: soft, easy on and off.'] : wx.src !== 'nws' ? ['天气没取到，按' + MONTH_ZH[wx.month - 1] + '月的平常天配的，出门前看一眼窗外。', 'No weather came, so this is dressed for an ordinary day in ' + MONTH[wx.month - 1] + '. Look out of the window before you go.']
      : ['接下来几个小时 ' + (wx.lo === wx.hi ? wx.t : wx.lo + ' 到 ' + wx.hi) + ' 度' + (wx.windy ? '，风大' : '') + (wx.wet ? '，' + (wx.wet === 'snow' ? '有雪' : '有雨') : '') + (wx.t - wx.feels >= 3 ? '，体感 ' + wx.feels + ' 度' : '') + '，所以' + ask[1][0] + '。（美国国家气象局）', 'The next hours: ' + (wx.lo === wx.hi ? f(wx.t) : f(wx.lo) + ' to ' + f(wx.hi)) + ' °F' + (wx.windy ? ', windy' : '') + (wx.wet ? ', ' + wx.wet : '') + (wx.t - wx.feels >= 3 ? ', feels like ' + f(wx.feels) : '') + ', so ' + ask[1][1] + '. (National Weather Service)'];
    return { name: name, note: bits, fit: { zh: fit[0], en: fit[1] }, full: [{ t: { zh: '你的本命盘', en: 'Your birth chart' }, zh: natal[0], en: natal[1] }, { t: { zh: '今天的天象', en: 'Today’s sky' }, zh: sky[0], en: sky[1] }, { t: { zh: '五行和颜色', en: 'The five elements' }, zh: five[0], en: five[1] }, { t: { zh: w.stay ? '在家' : '天气', en: w.stay ? 'At home' : 'The weather' }, zh: sent[0], en: sent[1] }] };
  }
  // One of the five charms, touched: [what it is to her today, why], in both languages.
  function five(w, E, i) {
    var L = E.BAZI_LUCKY, zh = E.EL_ZH, en = function (e) { return E.EL_EN[e]; }, e = w.rank[i], m = w.rank[0], C = L[e], main = L[m];
    var word = [['最顺', 'goes best'], ['也帮你', 'helps too'], ['平平', 'neither here nor there'], ['费劲', 'uphill'], ['少穿', 'wear little of it']][i];
    var why = [['今天对你最顺的颜色。', 'The colour that goes best with you today.'], [zh[e] + '生' + zh[m] + '，帮着今天的' + main.zh + '。', en(e) + ' feeds ' + en(m).toLowerCase() + ', so it backs up today’s ' + lower(main.en) + '.'], [zh[m] + '生' + zh[e] + '，不帮也不拦。', en(m) + ' feeds ' + en(e).toLowerCase() + ': it neither helps nor hinders.'], [zh[m] + '克' + zh[e] + '，今天穿它要多费点劲。', en(m) + ' holds ' + en(e).toLowerCase() + ' down: it takes some effort today.'], [zh[e] + '克' + zh[m] + '，今天少穿，一小件就够。', en(e) + ' holds ' + en(m).toLowerCase() + ' down: one small thing in it is enough today.']][i];
    return { zh: [C.zh + ' · ' + word[0], why[0]], en: [C.en + ' · ' + word[1], why[1]] };
  }
  // The feel of the cloth, by the Moon, said so that it does not quarrel with the weather: light and airy in the frost is the layer next to you; solid cloth in the heat is linen.
  function feel(w, el) {
    if (el === 'air' && w.band === 0 && !w.stay) return ['贴身那层挑轻的、透气的', 'for the layer next to you choose light cloth that breathes'];
    if (el === 'earth' && w.band === 3) return ['料子挑摸着舒服的，棉的、麻的都行', 'choose cloth that is good to touch, cotton or linen'];
    return ['料子挑' + CLOTH[el].zh, 'choose ' + CLOTH[el].en];
  }
  function suits(w, V, risen) { var ids = [w.outer, w.top, w.dress, risen && w.bottom ? '' : w.bottom, w.shoes].filter(function (k) { return k && V.like.indexOf(k) >= 0; }); return ids.slice(0, 2); } // the pieces that Venus did choose, two at most; what the rising sign chose is said with it
// What today's weather asks of the clothes, once for both places: [[short, for the line under the name], [what stands on the back after the degrees]], each in both
  // languages. They must never say two things (button it up in front, take it off behind).
  function about(w) {
    var wx = w.wx, o = w.outer, O = o ? P[o].zh : '', I = w.top || w.dress, zip = /biker|puffer/.test(o), shut = zip ? '拉上' : '扣上', swing = wx.hi - wx.lo >= 8 && (o || wx.lo < 18), sheds = /trench|puffer|coat/.test(o);
    var front = wx.wet === 'snow' ? ['今天有雪，' + P[w.shoes].zh + '踩得住。', 'There is snow today, and ' + lower(P[w.shoes].en) + ' can take it.'] : wx.wet ? ['今天有雨，伞带上。', 'Rain today, so take the umbrella.'] : wx.windy && w.accent === 'scarf' ? ['外面有风，围巾带上。', 'It is windy out, so take the scarf.']
      : w.band === 0 ? (I === 'rollneck' ? ['外面冷，高领贴身穿。', 'It is cold out, so wear the roll-neck next to you.'] : ['外面冷，' + O + '里面穿' + P[I].zh + '。', 'It is cold out, so wear the ' + lower(P[I].en) + ' under the ' + lower(P[o].en) + '.']) : swing ? ['早晚差得多，' + (o ? O + '别脱手' : '带件外套') + '。', 'It changes a lot today, so keep ' + (o ? 'the ' + lower(P[o].en) : 'a jacket') + ' at hand.']
      : wx.windy && o ? ['外面有风，' + O + shut + '。', 'It is windy out, so ' + (zip ? 'zip up' : 'button') + ' the ' + lower(P[o].en) + '.'] : w.band === 1 ? ['今天凉，' + (o ? O + '正好' : '带件外套') + '。', 'It is cool today: ' + (o ? 'right for ' + one(o) : 'take a jacket') + '.']
      : w.band === 2 ? (o ? ['今天不冷不热，外面搭件' + O + '就够。', 'Neither cold nor hot today: ' + one(o) + ' on top is enough.'] : ['今天不冷不热，这一身就够。', 'Neither cold nor hot today: this is enough.']) : ['今天热，一层就够。', 'It is hot today, so one layer is enough.'];
    var back = w.band === 0 && o ? [O + '里面叠' + P[I].zh, 'it is ' + one(o) + ' over ' + one(I)] : w.band === 1 && o ? ['里外两层，外面' + O, 'one layer over another: ' + one(o) + ' on top']
      : wx.wet ? (o ? (sheds ? [O + '穿外面挡雨', one(o) + ' on top against the rain'] : [O + '加把伞', one(o) + ' and the umbrella']) : w.band === 2 ? ['不用外套，带伞就行', 'no jacket, just the umbrella'] : ['薄薄一层，带把伞', 'one thin layer and the umbrella'])
      : wx.windy && o ? [O + shut + '挡风', one(o) + (zip ? ', zipped up' : ', buttoned') + ' against the wind'] : swing && !o ? ['薄薄一层，手上带件外套', 'one thin layer, with a jacket in hand'] : o ? [O + '随时能脱', one(o) + ' to take off when it warms up'] : w.band === 2 ? ['不用外套', 'no jacket'] : ['薄薄一层就好', 'one thin layer'];
    return [front, back];
  }
  // Why it is this colour: how the person's own element and today's stand to each other (as the engine reckons it).
  function because(w, E) {
    var zh = E.EL_ZH, en = function (e) { return E.EL_EN[e].toLowerCase(); }, m = w.dm, d = w.day, L = w.el, r = mod(ELS.indexOf(d) - ELS.indexOf(m), 5);
    return [['你日主属' + zh[m] + '，今天也属' + zh[m] + '，多出来的给' + zh[L] + '。', 'You are ' + en(m) + ' and so is today; what is left over goes to ' + en(L) + '. '], ['你日主属' + zh[m] + '，今天属' + zh[d] + '，是你生的，顺着它走。', 'You are ' + en(m) + ', which feeds today’s ' + en(d) + ': go with it. '], ['你日主属' + zh[m] + '，今天属' + zh[d] + '，中间隔着' + zh[L] + '，用它搭桥。', 'You are ' + en(m) + ' and today is ' + en(d) + '; ' + en(L) + ' stands between them, so use it as the bridge. '],
      ['你日主属' + zh[m] + '，今天属' + zh[d] + '，它克你，用' + zh[L] + '化开。', 'You are ' + en(m) + ' and today’s ' + en(d) + ' presses on you; ' + en(L) + ' takes the edge off. '], ['你日主属' + zh[m] + '，今天属' + zh[d] + '，它来生你，就穿你自己的颜色。', 'You are ' + en(m) + ' and today’s ' + en(d) + ' feeds you, so wear your own colour. ']][r];
  }

  var api = { pick: pick, words: words, five: five, rank: rank, weather: weather, readHours: readHours, byMonth: byMonth, bandOf: bandOf, inStates: inStates, PIECES: P, VENUS: VENUS, RISING: RISING, CLOTH: CLOTH, GUARD: GUARD, QUIET: QUIET, BAND: BAND, WAIT: WAIT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TSWear = api;
})(typeof window !== 'undefined' ? window : this);

/* Today's Sign: clothes, drawn as the painting would lay them.
   A piece of clothing is a few panels (a back, two sleeves, two fronts, a collar), each an outline with its folds. A panel is not filled with a colour
   and shaded over: it is given a height (it swells a little away from its edge, its folds stand up from it, a rib or a knit is a height of its own), and
   one light from the upper left falls on that height, as on her own pictures. The colour runs from a deep through a middle to a light, like enamel. The
   ornament (spirals, eyes, scales, small upright rectangles, triangles, tesserae) is laid into the cloth and follows its folds; what is gold is beaten
   out as gold and takes the light as metal does. Round everything goes one fine gold wire.
   Everything is drawn in the garment's own measure, about 420 high for a long coat, and set on the sheet by laid(). Nothing is random at run time. */
(function (root) {
  'use strict';
  var PI = Math.PI, TAU = PI * 2;
  function canvasOf(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function ctxOf(c) { return c.getContext('2d', { willReadFrequently: true }); }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rng(seed) { return function () { seed = (seed + 0x6D2B79F5) | 0; var t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function hex(c) { return typeof c === 'string' ? [parseInt(c.substr(1, 2), 16), parseInt(c.substr(3, 2), 16), parseInt(c.substr(5, 2), 16)] : c; }
  function css(c, a) { c = hex(c); return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a === undefined ? 1 : a) + ')'; }

  /* ---------- cloths: deep, middle, light ---------- */
  var DYE = {
    wood: ['#0C3527', '#33845F', '#C4EFCF'], fire: ['#520C10', '#C23527', '#FFB396'], earth: ['#5A3710', '#C6923C', '#FFE7B4'], metal: ['#8E8778', '#E9E5D8', '#FFFFFB'], water: ['#0B1A44', '#2F559C', '#B4CFFB'],
    cream: ['#94836A', '#EADFC8', '#FFFDF4'], ivory: ['#A19A88', '#F1ECDF', '#FFFFFB'], silver: ['#565B66', '#AEB3BD', '#F6F8FC'], camel: ['#5E3A18', '#B98549', '#F6D9A6'], cocoa: ['#1F120B', '#553521', '#B98C66'], sand: ['#7E6846', '#D3BE93', '#FFF5DA'],
    ink: ['#0A0B12', '#2A2D3A', '#8E95AC'], navy: ['#0A1230', '#263764', '#8FA6DA'], coal: ['#121113', '#38353A', '#9D98A0'], moss: ['#1A2A17', '#4F6B40', '#BFD6A6'], pine: ['#0A2620', '#1F5648', '#94CDB8'], wine: ['#2A070F', '#6E1D2B', '#D98A8C'], brick: ['#4A160D', '#9A4530', '#F0B295'],
    gold: ['#6B4210', '#C58F36', '#FFF0C0'], pearl: ['#8D8676', '#EFEADB', '#FFFFFF'], lilac: ['#2E2744', '#75689A', '#D9CFF0'], rose: ['#6B2434', '#D9798B', '#FFDCDC'], azure: ['#0B4450', '#3FB2C4', '#D2F8FA'], sea: ['#07293C', '#28708F', '#A6DCEA'], royal: ['#0A1A4E', '#2C4CA6', '#AFC4FF'], garnet: ['#2C060F', '#8A2130', '#F0A09A'], scarlet: ['#560A0A', '#C32626', '#FFAC95'], denim: ['#101E3A', '#3D5E8E', '#B9D0EC']
  };
  var GOLD = ['#5B3509', '#C8923A', '#FFF2C6'];

  /* ---------- the grain: fine cracks and beaten spots, the same on every piece, repeated without a seam ---------- */
  var GN = 256, GRAIN = null;
  function grain() {
    if (GRAIN) return GRAIN; var h = new Float32Array(GN * GN), r = rng(77), i, j, k, x, y;
    function lattice(n, amp) { var v = new Float32Array(n * n), s = GN / n; for (i = 0; i < n * n; i++) v[i] = r(); for (y = 0; y < GN; y++) for (x = 0; x < GN; x++) { var fx = x / s, fy = y / s, ix = fx | 0, iy = fy | 0, ux = fx - ix, uy = fy - iy; ux = ux * ux * (3 - 2 * ux); uy = uy * uy * (3 - 2 * uy); var a = v[iy * n + ix], b = v[iy * n + (ix + 1) % n], c = v[((iy + 1) % n) * n + ix], d = v[((iy + 1) % n) * n + (ix + 1) % n]; h[y * GN + x] += amp * (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy); } }
    lattice(16, 1.2); lattice(40, 0.9); lattice(84, 0.7);
    var m = 21, px = new Float32Array(m * m), py = new Float32Array(m * m), cs = GN / m; for (i = 0; i < m * m; i++) { px[i] = r(); py[i] = r(); } // cracks: where two cells meet
    for (y = 0; y < GN; y++) for (x = 0; x < GN; x++) { var cx = x / cs, cy = y / cs, cxi = cx | 0, cyi = cy | 0, d1 = 9, d2 = 9; for (j = -1; j < 2; j++) for (i = -1; i < 2; i++) { k = ((cyi + j + m) % m) * m + (cxi + i + m) % m; var dx = cxi + i + px[k] - cx, dy = cyi + j + py[k] - cy, q = dx * dx + dy * dy; if (q < d1) { d2 = d1; d1 = q; } else if (q < d2) d2 = q; } var e = Math.sqrt(d2) - Math.sqrt(d1); h[y * GN + x] -= 1.1 * Math.exp(-e * e * 90); }
    var gx = new Float32Array(GN * GN), gy = new Float32Array(GN * GN); for (y = 0; y < GN; y++) for (x = 0; x < GN; x++) { k = y * GN + x; gx[k] = h[y * GN + (x + 1) % GN] - h[y * GN + (x + GN - 1) % GN]; gy[k] = h[((y + 1) % GN) * GN + x] - h[((y + GN - 1) % GN) * GN + x]; }
    return (GRAIN = { h: h, gx: gx, gy: gy });
  }

  /* ---------- numbers ---------- */
  function blur(a, w, h, r) { // three passes of a box, there and across: near enough to a bell
    var b = new Float32Array(a.length), p, x, y, s, n = 2 * r + 1, k; if (r < 1) return a;
    for (p = 0; p < 3; p++) {
      for (y = 0; y < h; y++) { s = 0; k = y * w; for (x = -r; x <= r; x++) s += x >= 0 && x < w ? a[k + x] : 0; for (x = 0; x < w; x++) { b[k + x] = s / n; s += (x + r + 1 < w ? a[k + x + r + 1] : 0) - (x - r >= 0 ? a[k + x - r] : 0); } }
      for (x = 0; x < w; x++) { s = 0; for (y = -r; y <= r; y++) s += y >= 0 && y < h ? b[y * w + x] : 0; for (y = 0; y < h; y++) { a[y * w + x] = s / n; s += (y + r + 1 < h ? b[(y + r + 1) * w + x] : 0) - (y - r >= 0 ? b[(y - r) * w + x] : 0); } }
    }
    return a;
  }
  function bent(a, n) { // a run of points through the ones given, n to a stretch
    var m = a.length / 2, out = [], i, j; if (m < 3) n = Math.max(n, 5);
    for (i = 0; i < m - 1; i++) { var p0 = Math.max(0, i - 1), p3 = Math.min(m - 1, i + 2); for (j = 0; j < n; j++) { var t = j / n, t2 = t * t, t3 = t2 * t; [0, 1].forEach(function (c) { var A = a[2 * p0 + c], B = a[2 * i + c], C = a[2 * i + 2 + c], D = a[2 * p3 + c]; out.push(0.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - D) * t2 + (3 * B - A - 3 * C + D) * t3)); }); } }
    out.push(a[2 * m - 2], a[2 * m - 1]); return out;
  }

  /* ---------- the sheet everything is laid on ---------- */
  function Sheet(px) { var c = canvasOf(px, px), g = ctxOf(c); g.lineJoin = 'round'; g.lineCap = 'round'; return { c: c, g: g, n: px, k: px / 600 }; }
  function place(S, x, y, rot, sc) { return new DOMMatrix().translate(S.n / 2, S.n / 2).scale(S.k).translate(x, y).rotate(rot || 0).scale(sc || 1); }
  function box(S, d, M, pad) { // where an outline falls on the sheet; its numbers are all absolute, so its points hold it
    var v = d.match(/-?\d+(?:\.\d+)?/g).map(Number), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i;
    for (i = 0; i + 1 < v.length; i += 2) { var x = M.a * v[i] + M.c * v[i + 1] + M.e, y = M.b * v[i] + M.d * v[i + 1] + M.f; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    x0 = Math.max(0, Math.floor(x0 - pad)); y0 = Math.max(0, Math.floor(y0 - pad)); x1 = Math.min(S.n, Math.ceil(x1 + pad)); y1 = Math.min(S.n, Math.ceil(y1 + pad)); return { x: x0, y: y0, w: Math.max(2, x1 - x0), h: Math.max(2, y1 - y0) };
  }
  var LX = -0.52, LY = -0.66, LZ = 0.54; (function () { var q = Math.hypot(LX, LY, LZ); LX /= q; LY /= q; LZ /= q; })();
  var HX = LX, HY = LY, HZ = LZ + 1; (function () { var q = Math.hypot(HX, HY, HZ); HX /= q; HY /= q; HZ /= q; })();

  /* One panel. o: { d: its outline; dye: three colours; folds: [[half width, height (below 0: a valley), x, y, x, y, ...]]; puff: [how far in it rises, how high];
     tex(x, y): a height of its own, in the garment's measure; ink(g), gilt(g): ornament in colour, and in gold; gloss; grain; edge: the wire's width; hold: kept inside another outline } */
  function panel(S, M, o) {
    var P = o.path || (o.path = new Path2D(o.d)), sc = Math.hypot(M.a, M.b), B = box(S, o.d, M, 3), w = B.w, h = B.h, i, x, y, k;
    var mc = canvasOf(w, h), mg = ctxOf(mc); mg.setTransform(M.a, M.b, M.c, M.d, M.e - B.x, M.f - B.y);
    if (o.hold) mg.clip(o.hold); mg.fillStyle = '#fff'; mg.fill(P); mg.setTransform(1, 0, 0, 1, 0, 0);
    var md = mg.getImageData(0, 0, w, h).data;
    function layer(fn) { if (!fn) return null; var c = canvasOf(w, h), g = ctxOf(c); g.lineJoin = 'round'; g.lineCap = 'round'; g.setTransform(M.a, M.b, M.c, M.d, M.e - B.x, M.f - B.y); g.save(); fn(g); g.restore(); return g.getImageData(0, 0, w, h).data; }
    var ink = layer(o.ink), au = layer(o.gilt), G = grain();
    // the height, at half the size: the swell of the panel, then its folds
    var hw = (w >> 1) + 2, hh = (h >> 1) + 2, H = new Float32Array(hw * hh), puff = o.puff || [9, 7];
    for (y = 0; y < hh; y++) for (x = 0; x < hw; x++) { var X = Math.min(w - 1, x * 2), Y = Math.min(h - 1, y * 2), X2 = Math.min(w - 1, X + 1), Y2 = Math.min(h - 1, Y + 1); H[y * hw + x] = (md[(Y * w + X) * 4 + 3] + md[(Y * w + X2) * 4 + 3] + md[(Y2 * w + X) * 4 + 3] + md[(Y2 * w + X2) * 4 + 3]) / 1020; }
    blur(H, hw, hh, Math.max(1, Math.round(puff[0] * sc / 2 / 1.7)));
    for (i = 0; i < H.length; i++) { var t = clamp((H[i] - 0.5) * 2, 0, 1); H[i] = puff[1] * sc * Math.sqrt(1 - (1 - t) * (1 - t)); }
    (o.folds || []).forEach(function (f) {
      var pts = bent(f.slice(2), 7), n = pts.length / 2, q = [], fw = f[0] * sc / 2, dep = f[1] * sc, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, j;
      for (j = 0; j < n; j++) { var ax = (M.a * pts[2 * j] + M.c * pts[2 * j + 1] + M.e - B.x) / 2, ay = (M.b * pts[2 * j] + M.d * pts[2 * j + 1] + M.f - B.y) / 2; q.push(ax, ay); if (ax < x0) x0 = ax; if (ax > x1) x1 = ax; if (ay < y0) y0 = ay; if (ay > y1) y1 = ay; }
      var re = fw * 2.3; x0 = Math.max(0, Math.floor(x0 - re)); y0 = Math.max(0, Math.floor(y0 - re)); x1 = Math.min(hw - 1, Math.ceil(x1 + re)); y1 = Math.min(hh - 1, Math.ceil(y1 + re)); var r2 = re * re;
      for (var yy = y0; yy <= y1; yy++) for (var xx = x0; xx <= x1; xx++) {
        var best = r2, bu = 0; for (j = 0; j < n - 1; j++) { var qx = q[2 * j], qy = q[2 * j + 1], ex = q[2 * j + 2] - qx, ey = q[2 * j + 3] - qy, l2 = ex * ex + ey * ey || 1e-6, u = ((xx - qx) * ex + (yy - qy) * ey) / l2; u = u < 0 ? 0 : u > 1 ? 1 : u; var dx = xx - qx - u * ex, dy = yy - qy - u * ey, d2 = dx * dx + dy * dy; if (d2 < best) { best = d2; bu = (j + u) / (n - 1); } }
        if (best < r2) { var tp = Math.min(1, Math.min(bu, 1 - bu) * 3.4 + 0.12); H[yy * hw + xx] += dep * Math.exp(-best / (fw * fw) * 1.25) * tp; } // a fold dies away at both ends
      }
    });
    var hx = new Float32Array(hw * hh), hy = new Float32Array(hw * hh); for (y = 1; y < hh - 1; y++) for (x = 1; x < hw - 1; x++) { k = y * hw + x; hx[k] = (H[k + 1] - H[k - 1]) / 4; hy[k] = (H[k + hw] - H[k - hw]) / 4; }
    // the light
    var out = mg.createImageData(w, h), od = out.data, R = o.dye.map(hex), R0 = R[0], R1 = R[1], R2 = R[2], A = GOLD.map(hex), I = M.inverse(), tex = o.tex, gloss = o.gloss || 0, gr = (o.grain === undefined ? 0.2 : o.grain), gs = 1 / (S.k * 1.02), slide = 0.9, relief = o.relief || 1;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      k = y * w + x; var ma = md[k * 4 + 3]; if (!ma) continue;
      var fx = x / 2 - 0.25, fy = y / 2 - 0.25, ix = fx < 0 ? 0 : fx | 0, iy = fy < 0 ? 0 : fy | 0, vx = fx - ix, vy = fy - iy, k0 = iy * hw + ix, wa = (1 - vx) * (1 - vy), wb = vx * (1 - vy), wc = (1 - vx) * vy, wd = vx * vy;
      var sx = (hx[k0] * wa + hx[k0 + 1] * wb + hx[k0 + hw] * wc + hx[k0 + hw + 1] * wd) * relief, sy = (hy[k0] * wa + hy[k0 + 1] * wb + hy[k0 + hw] * wc + hy[k0 + hw + 1] * wd) * relief, bx = sx, by = sy;
      if (tex) { var X0 = x + B.x + 0.5, Y0 = y + B.y + 0.5, lx = I.a * X0 + I.c * Y0 + I.e, ly = I.b * X0 + I.d * Y0 + I.f, t0 = tex(lx, ly); sx += (tex(lx + I.a, ly + I.b) - t0) * sc; sy += (tex(lx + I.c, ly + I.d) - t0) * sc; }
      var gk = (((y + B.y) * gs) & 255) * GN + (((x + B.x) * gs) & 255), gx = G.gx[gk], gy = G.gy[gk]; sx += gx * gr; sy += gy * gr;
      var nl = 1 / Math.sqrt(sx * sx + sy * sy + 1), dif = (-sx * LX - sy * LY + LZ) * nl, tt = 0.47 + (dif - LZ) * 0.98, cr, cg, cb;
      var r0 = R0[0], g0 = R0[1], b0 = R0[2], r1 = R1[0], g1 = R1[1], b1 = R1[2], r2c = R2[0], g2 = R2[1], b2 = R2[2], px = clamp(Math.round(x + bx * slide * 3), 0, w - 1), py = clamp(Math.round(y + by * slide * 3), 0, h - 1), pk = (py * w + px) * 4;
      if (ink) { var ia = ink[pk + 3] / 255; if (ia > 0.01) { var ir = ink[pk], ig = ink[pk + 1], ib = ink[pk + 2]; r1 += (ir - r1) * ia; g1 += (ig - g1) * ia; b1 += (ib - b1) * ia; r0 += (ir * 0.34 - r0) * ia; g0 += (ig * 0.28 - g0) * ia; b0 += (ib * 0.3 - b0) * ia; r2c += (ir + (255 - ir) * 0.72 - r2c) * ia; g2 += (ig + (250 - ig) * 0.66 - g2) * ia; b2 += (ib + (236 - ib) * 0.6 - b2) * ia; } }
      tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
      if (tt < 0.5) { var q0 = tt * 2; q0 = q0 * (0.6 + 0.4 * q0); cr = r0 + (r1 - r0) * q0; cg = g0 + (g1 - g0) * q0; cb = b0 + (b1 - b0) * q0; } else { var q1 = (tt - 0.5) * 2; cr = r1 + (r2c - r1) * q1; cg = g1 + (g2 - g1) * q1; cb = b1 + (b2 - b1) * q1; }
      if (gloss) { var sp = (-sx * HX - sy * HY + HZ) * nl; sp = sp > 0 ? Math.pow(sp, 22) * gloss : 0; var rest = Math.pow(HZ, 22) * gloss; sp = Math.max(0, sp - rest); cr += (255 - cr) * sp; cg += (250 - cg) * sp; cb += (236 - cb) * sp; }
      if (au) { var ga = au[pk + 3] / 255; if (ga > 0.01) { // gold laid in: it stands a little above the cloth, so its own edges catch the light
        var L = px > 0 ? au[pk - 1] : 0, Rr = px < w - 1 ? au[pk + 7] : 0, U = py > 0 ? au[pk - w * 4 + 3] : 0, D = py < h - 1 ? au[pk + w * 4 + 3] : 0, ex2 = (Rr - L) / 255 * 0.62, ey2 = (D - U) / 255 * 0.62, qx = bx * 1.15 + gx * 0.42 + ex2, qy = by * 1.15 + gy * 0.42 + ey2, ql = 1 / Math.sqrt(qx * qx + qy * qy + 1), gd = 0.52 + ((-qx * LX - qy * LY + LZ) * ql - LZ) * 1.25, a0, a1, au1; gd = gd < 0 ? 0 : gd > 1 ? 1 : gd;
        if (gd < 0.5) { a0 = A[0]; a1 = A[1]; au1 = gd * 2; } else { a0 = A[1]; a1 = A[2]; au1 = (gd - 0.5) * 2; } cr += (a0[0] + (a1[0] - a0[0]) * au1 - cr) * ga; cg += (a0[1] + (a1[1] - a0[1]) * au1 - cg) * ga; cb += (a0[2] + (a1[2] - a0[2]) * au1 - cb) * ga; } }
      k *= 4; od[k] = cr; od[k + 1] = cg; od[k + 2] = cb; od[k + 3] = ma;
    }
    mg.putImageData(out, 0, 0);
    var g = S.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    if (o.shade !== 0) { g.globalCompositeOperation = 'source-atop'; var far = 4000, z = (o.shade || 1) * S.k; g.shadowColor = 'rgba(18,8,3,0.62)'; g.shadowBlur = 7 * z; g.shadowOffsetX = far + 2.4 * z; g.shadowOffsetY = 4 * z; g.drawImage(mc, B.x - far, B.y); g.shadowColor = 'transparent'; g.shadowOffsetX = g.shadowOffsetY = g.shadowBlur = 0; g.globalCompositeOperation = 'source-over'; } // what it throws on the pieces under it
    g.drawImage(mc, B.x, B.y); g.restore();
    if (o.edge !== 0) { if (o.hold) { g.save(); g.setTransform(M.a, M.b, M.c, M.d, M.e, M.f); g.clip(o.hold); g.setTransform(1, 0, 0, 1, 0, 0); } wire(S, M, P, o.edge || 1.5); if (o.hold) g.restore(); }
    return o;
  }
  /* A gold wire along a line: a dark line under it, the gold, and the light along its back. w is its width on the finished card, whatever the piece is scaled by. */
  function wire(S, M, P, w, a) {
    var g = S.g, s = Math.hypot(M.a, M.b), v = w * S.k / s; g.save(); g.setTransform(M.a, M.b, M.c, M.d, M.e, M.f); g.globalAlpha = a === undefined ? 1 : a;
    g.lineWidth = v + 1.1 * S.k / s; g.strokeStyle = 'rgba(30,14,4,0.72)'; g.stroke(P);
    var lg = g.createLinearGradient(-120, 0, 120, 420); lg.addColorStop(0, '#FFE9AE'); lg.addColorStop(0.35, '#E2B258'); lg.addColorStop(0.7, '#B77E2C'); lg.addColorStop(1, '#E9BE6C'); g.lineWidth = v; g.strokeStyle = lg; g.stroke(P);
    g.save(); g.setTransform(M.a, M.b, M.c, M.d, M.e - 0.3 * S.k, M.f - 0.35 * S.k); g.lineWidth = v * 0.36; g.strokeStyle = 'rgba(255,248,220,0.85)'; g.stroke(P); g.restore(); g.restore();
  }
  function line(S, M, d, w, a) { wire(S, M, typeof d === 'string' ? new Path2D(d) : d, w, a); }
  function seam(S, M, d, col, w, dash) { var g = S.g, s = Math.hypot(M.a, M.b); g.save(); g.setTransform(M.a, M.b, M.c, M.d, M.e, M.f); g.lineWidth = (w || 1) * S.k / s; if (dash) g.setLineDash(dash); g.strokeStyle = col; g.stroke(new Path2D(d)); g.restore(); }
  function stud(S, M, x, y, r, dark) { // a button or a stud: a small dome of gold in a ring
    var g = S.g; g.save(); g.setTransform(M.a, M.b, M.c, M.d, M.e, M.f); g.fillStyle = 'rgba(20,9,3,0.55)'; g.beginPath(); g.arc(x + r * 0.16, y + r * 0.26, r * 1.12, 0, TAU); g.fill();
    var rg = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r); rg.addColorStop(0, '#FFF6D4'); rg.addColorStop(0.45, '#E3B35A'); rg.addColorStop(1, '#7A4A12'); g.fillStyle = rg; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.lineWidth = r * 0.13; g.strokeStyle = 'rgba(60,32,6,0.85)'; g.beginPath(); g.arc(x, y, r * 0.66, 0, TAU); g.stroke(); if (dark) { g.fillStyle = dark; g.beginPath(); g.arc(x, y, r * 0.42, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,252,236,0.9)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.34, r * 0.2, 0, TAU); g.fill(); g.restore();
  }

  /* ---------- ornament. Each draws on a layer in the garment's own measure ---------- */
  function spiral(g, x, y, r, turns, dir, a0) { var n = Math.ceil(turns * 15), i; g.beginPath(); for (i = 0; i <= n; i++) { var q = i / n, an = a0 + dir * q * turns * TAU, rr = r * (1 - q * 0.93); g[i ? 'lineTo' : 'moveTo'](x + rr * Math.cos(an), y + rr * Math.sin(an)); } g.stroke(); }
  function dot(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  // a run of tesserae along a line of points: a strip w wide, cut into pieces; kind says what stands in each piece. On the ink layer the colours, on the gilt layer the gold
  function strip(pts, w, step, fn) { // fn(i, frame): called with the origin in the middle of the piece, x across the strip, y along it
    var q = bent(pts, 12), n = q.length / 2, i, len = [0]; for (i = 1; i < n; i++) len.push(len[i - 1] + Math.hypot(q[2 * i] - q[2 * i - 2], q[2 * i + 1] - q[2 * i - 1]));
    var tot = len[n - 1], m = Math.max(1, Math.round(tot / step)), st = tot / m, j = 0, k; for (k = 0; k < m; k++) { var at = (k + 0.5) * st; while (j < n - 2 && len[j + 1] < at) j++; var u = (at - len[j]) / (len[j + 1] - len[j] || 1), x = q[2 * j] + (q[2 * j + 2] - q[2 * j]) * u, y = q[2 * j + 1] + (q[2 * j + 3] - q[2 * j + 1]) * u; fn(k, x, y, Math.atan2(q[2 * j + 3] - q[2 * j + 1], q[2 * j + 2] - q[2 * j]) - PI / 2, st); }
  }
  function side(pts, off) { // the same run of points, moved to one side
    var q = bent(pts, 8), n = q.length / 2, out = [], i; for (i = 0; i < n; i++) { var a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = q[2 * b] - q[2 * a], dy = q[2 * b + 1] - q[2 * a + 1], l = Math.hypot(dx, dy) || 1; out.push(q[2 * i] - dy / l * off, q[2 * i + 1] + dx / l * off); } return out;
  }
  function run(g, pts) { g.beginPath(); for (var i = 0; i < pts.length; i += 2) g[i ? 'lineTo' : 'moveTo'](pts[i], pts[i + 1]); }
  function almond(g, l, w) { g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -w * 1.9, l, 0); g.quadraticCurveTo(0, w * 1.9, -l, 0); g.closePath(); }
  // the border of a coat or the end of a scarf: gold between two wires, and in it, turn about, an eye, a pair of rectangles, a spiral, a set of triangles
  function border(pts, w, seed, cols) {
    var r0 = seed || 1;
    return {
      ink: function (g) {
        g.lineCap = 'butt'; run(g, bent(pts, 10)); g.strokeStyle = css(cols[0]); g.lineWidth = w; g.stroke();
        strip(pts, w, w * 1.02, function (i, x, y, a, st) {
          var r = rng(r0 * 131 + i * 17); g.save(); g.translate(x, y); g.rotate(a); var m = (i + r0) % 4;
          if (m === 0) { g.fillStyle = css('#F6EEDB'); almond(g, w * 0.36, w * 0.15); g.fill(); g.fillStyle = css(cols[1]); dot(g, 0, 0, w * 0.13); }
          else if (m === 1) { [-0.27, 0, 0.27].forEach(function (q, j) { g.fillStyle = css([cols[2], '#F6EEDB', cols[1]][(j + i) % 3]); g.fillRect(w * q - w * 0.1, -st * 0.34, w * 0.2, st * 0.68); }); }
          else if (m === 3) { g.fillStyle = css(cols[1]); g.beginPath(); g.moveTo(-w * 0.36, st * 0.34); g.lineTo(0, -st * 0.34); g.lineTo(w * 0.36, st * 0.34); g.closePath(); g.fill(); g.fillStyle = css('#F6EEDB'); dot(g, 0, st * 0.14, w * 0.075); }
          g.restore();
        });
      },
      gilt: function (g) {
        [-1, 1].forEach(function (s) { run(g, side(pts, s * w / 2)); g.lineWidth = Math.max(1.2, w * 0.1); g.strokeStyle = '#fff'; g.stroke(); });
        g.fillStyle = g.strokeStyle = '#fff'; strip(pts, w, w * 1.02, function (i, x, y, a, st) {
          g.save(); g.translate(x, y); g.rotate(a); var m = (i + r0) % 4; g.lineWidth = Math.max(0.8, w * 0.065); g.beginPath(); g.moveTo(-w / 2, -st / 2); g.lineTo(w / 2, -st / 2); g.stroke();
          if (m === 0) { almond(g, w * 0.36, w * 0.15); g.stroke(); dot(g, 0, 0, w * 0.05); }
          else if (m === 2) { g.lineWidth = w * 0.09; spiral(g, 0, 0, w * 0.33, 1.9, i % 8 < 4 ? 1 : -1, 0.6); }
          else if (m === 1) { [-0.27, 0, 0.27].forEach(function (q) { g.lineWidth = w * 0.045; g.strokeRect(w * q - w * 0.1, -st * 0.34, w * 0.2, st * 0.68); }); }
          else { g.beginPath(); g.moveTo(-w * 0.36, st * 0.34); g.lineTo(0, -st * 0.34); g.lineTo(w * 0.36, st * 0.34); g.closePath(); g.stroke(); }
          g.restore();
        });
      }
    };
  }
  // a lining: scales of gold, each with a bead or an eye
  function scales(x0, y0, x1, y1, r, cols) {
    return {
      ink: function (g) { var j = 0, y, x; for (y = y0; y < y1 + r; y += r * 0.86, j++) for (x = x0 + (j % 2 ? r : 0); x < x1 + r; x += r * 2) { g.fillStyle = css(cols[(j + Math.round((x - x0) / r)) % cols.length]); g.beginPath(); g.arc(x, y, r, 0, PI); g.closePath(); g.fill(); } },
      gilt: function (g) { var j = 0, y, x; g.strokeStyle = g.fillStyle = '#fff'; for (y = y0; y < y1 + r; y += r * 0.86, j++) for (x = x0 + (j % 2 ? r : 0); x < x1 + r; x += r * 2) { g.lineWidth = r * 0.14; g.beginPath(); g.arc(x, y, r * 0.96, 0.05, PI - 0.05); g.stroke(); g.lineWidth = r * 0.09; g.beginPath(); g.arc(x, y, r * 0.6, 0.12, PI - 0.12); g.stroke(); dot(g, x, y + r * 0.24, r * 0.14); } }
    };
  }
  function drops(x0, y0, x1, y1, n, cols) { // a raincoat's lining: rows of falling drops
    function each(fn) { var j = 0, x, y; for (y = y0; y < y1; y += n * 1.25, j++) for (x = x0 + (j % 2 ? n / 2 : 0); x < x1; x += n) fn(x, y, j + Math.round((x - x0) / n)); }
    function drop(g, x, y, r) { g.beginPath(); g.moveTo(x, y - r * 1.7); g.bezierCurveTo(x + r * 1.3, y - r * 0.1, x + r, y + r, x, y + r); g.bezierCurveTo(x - r, y + r, x - r * 1.3, y - r * 0.1, x, y - r * 1.7); g.closePath(); }
    return { ink: function (g) { each(function (x, y, i) { g.fillStyle = css(cols[i % cols.length]); drop(g, x, y, n * 0.3); g.fill(); }); }, gilt: function (g) { g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = n * 0.09; each(function (x, y) { drop(g, x, y, n * 0.3); g.stroke(); dot(g, x, y + n * 0.1, n * 0.07); }); } };
  }
  // sown over a cloth, thicker toward its foot: spirals, small upright rectangles, roundels, none on another
  function sown(x0, y0, x1, y1, gap, seed, cols) {
    var r = rng(seed), put = [], n = 0, w = x1 - x0, h = y1 - y0; while (n++ < 900) { var y = y0 + Math.sqrt(r()) * h, x = x0 + r() * w, z = 0.62 + 0.38 * (y - y0) / h, ok = true; for (var i = 0; i < put.length; i++) if (Math.hypot(put[i][0] - x, put[i][1] - y) < gap * (z + put[i][2]) * 0.62) { ok = false; break; } if (ok && r() < 0.25 + 0.75 * (y - y0) / h) put.push([x, y, z, Math.floor(r() * 7), r()]); }
    return {
      ink: function (g) { put.forEach(function (p, i) { var q = gap * p[2] * 0.42; g.save(); g.translate(p[0], p[1]); g.rotate((p[4] - 0.5) * 0.3); if (p[3] === 1 || p[3] === 4) { g.fillStyle = css(cols[i % 3]); g.fillRect(-q * 0.46, -q, q * 0.92, q * 2); } else if (p[3] === 2) { g.fillStyle = css(cols[(i + 1) % 3]); dot(g, 0, 0, q * 0.86); g.fillStyle = css('#F7F0DE'); dot(g, 0, 0, q * 0.36); } else if (p[3] === 5) { g.fillStyle = css('#F7F0DE'); g.fillRect(-q * 0.4, -q * 0.8, q * 0.8, q * 1.6); } g.restore(); }); },
      gilt: function (g) { g.strokeStyle = g.fillStyle = '#fff'; put.forEach(function (p, i) { var q = gap * p[2] * 0.42; g.save(); g.translate(p[0], p[1]); g.rotate((p[4] - 0.5) * 0.3); g.lineWidth = q * 0.24; if (p[3] === 1 || p[3] === 4) g.strokeRect(-q * 0.46, -q, q * 0.92, q * 2); else if (p[3] === 2) { g.beginPath(); g.arc(0, 0, q * 0.86, 0, TAU); g.stroke(); } else if (p[3] === 5) g.strokeRect(-q * 0.4, -q * 0.8, q * 0.8, q * 1.6); else if (p[3] === 6) { g.fillRect(-q * 0.4, -q * 0.7, q * 0.8, q * 1.4); } else { g.lineWidth = q * 0.27; spiral(g, 0, 0, q * 1.1, 1.8, i % 2 ? 1 : -1, p[4] * TAU); } g.restore(); }); }
    };
  }
  function night(x0, y0, x1, y1, seed) { // small moons and stars, for a cloth to sleep in
    var r = rng(seed), put = [], n = 0; while (n++ < 260) { var x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), ok = true; for (var i = 0; i < put.length; i++) if (Math.hypot(put[i][0] - x, put[i][1] - y) < 21) { ok = false; break; } if (ok) put.push([x, y, Math.floor(r() * 4), r()]); }
    return { gilt: function (g) { g.fillStyle = g.strokeStyle = '#fff'; put.forEach(function (p) { g.save(); g.translate(p[0], p[1]); g.rotate((p[3] - 0.5) * 1.2); if (p[2] === 0) { g.beginPath(); g.arc(0, 0, 5.6, 0.9, TAU - 0.9); g.quadraticCurveTo(-1.4, 0, 5.6 * Math.cos(0.9), 5.6 * Math.sin(0.9)); g.closePath(); g.fill(); } else if (p[2] === 1) dot(g, 0, 0, 1.7); else { var R = p[2] === 2 ? 5.4 : 4, k; g.beginPath(); for (k = 0; k < 8; k++) { var q = k % 2 ? R * 0.3 : R, a = k * PI / 4 - PI / 2; g[k ? 'lineTo' : 'moveTo'](q * Math.cos(a), q * Math.sin(a)); } g.closePath(); g.fill(); } g.restore(); }); } };
  }
  function sunburst(x, y, r, cols, small) { // a roundel: a spiral in the middle, rays about it
    return { ink: function (g) { g.fillStyle = css(cols[0]); dot(g, x, y, r); g.fillStyle = css(cols[1]); dot(g, x, y, r * 0.5); }, gilt: function (g) { var k; g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = r * 0.09; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); g.lineWidth = r * 0.07; g.beginPath(); g.arc(x, y, r * 0.52, 0, TAU); g.stroke(); g.lineWidth = r * 0.1; spiral(g, x, y, r * 0.42, 1.9, 1, 0); for (k = 0; k < (small ? 8 : 14); k++) { var a = k * TAU / (small ? 8 : 14), c = Math.cos(a), s = Math.sin(a), n = 0.075 * r * (small ? 1.8 : 1.5); g.beginPath(); g.moveTo(x + c * r * 0.6 - s * n, y + s * r * 0.6 + c * n); g.lineTo(x + c * r * 0.92, y + s * r * 0.92); g.lineTo(x + c * r * 0.6 + s * n, y + s * r * 0.6 - c * n); g.closePath(); g.fill(); } } };
  }
  function fan(x, y, r, cols) { // rays spreading from one point, turn about gold and colour
    return { ink: function (g) { for (var k = 0; k < 11; k++) { var a0 = 0.15 + k * (PI - 0.3) / 11, a1 = a0 + (PI - 0.3) / 11; if (k % 2) continue; g.fillStyle = css(cols[(k / 2) % 3]); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a0, a1); g.closePath(); g.fill(); } }, gilt: function (g) { g.strokeStyle = '#fff'; g.lineWidth = 1.2; for (var k = 0; k <= 11; k++) { var a = 0.15 + k * (PI - 0.3) / 11; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); g.stroke(); } [0.5, 0.74].forEach(function (q) { g.beginPath(); g.arc(x, y, r * q, 0.15, PI - 0.15); g.stroke(); }); } };
  }
  function wave(x0, y0, x1, y1) { // a run of small spirals along a slope, for the side of a shoe
    return { gilt: function (g) { g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 1.7; for (var k = 0; k < 4; k++) { var u = (k + 0.5) / 4; spiral(g, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 8 + k, 5.4, 1.5, k % 2 ? 1 : -1, 1); } } };
  }
  function join() { var a = Array.prototype.slice.call(arguments); return { ink: function (g) { a.forEach(function (o) { if (o.ink) { g.save(); o.ink(g); g.restore(); } }); }, gilt: function (g) { a.forEach(function (o) { if (o.gilt) { g.save(); o.gilt(g); g.restore(); } }); } }; }
  function withOrn(o, q) { o.ink = q.ink; o.gilt = q.gilt; return o; }

  /* ---------- cloths that have a height of their own ---------- */
  var TEX = {
    rib: function (p, a, flare) { return function (x, y) { var u = x / (1 + (flare || 0) * y); return a * Math.abs(Math.cos(PI * u / p)); }; },
    knit: function (p, q, a) { return function (x, y) { var c = x / p, f = c - Math.floor(c) - 0.5, v = y / q + Math.abs(f) * 1.1, s = v - Math.floor(v); return a * (1 - 4 * f * f) * (0.55 + 0.45 * Math.sin(s * TAU)); }; },
    wool: function (a) { return function (x, y) { return a * (Math.sin((x + y) * 1.35) * 0.5 + Math.sin((x - y) * 1.1 + 1) * 0.3); }; },
    twill: function (a) { return function (x, y) { return a * Math.sin((x * 0.86 + y) * 2.1); }; },
    quilt: function (h0, h, a, bow) { return function (x, y) { var v = (y - h0 - (bow || 0) * x * x) / h, s = v - Math.floor(v); return a * Math.sqrt(Math.max(0, 1 - Math.pow(2 * s - 1, 4))); }; }
  };

  /* ---------- an outfit laid out on the wheel ----------
     fit: { outer, top, dress, bottom, shoes, accent, extra: names of pieces or ''; dye: { piece: a dye }, line, trim } (TSWear.pick gives it). Each way of laying out is
     placed by hand: where the neck or the waist of a piece comes, its turn and its size; the sheet is 600 across and the wheel's inner ring 300 from the middle. */
  var LAID = {
    long: { bottom: [122, -36, 6, 0.84], skirt: [120, -14, 6, 0.88], top: [124, -190, 8, 0.94], outer: [-84, -226, -6, 1.06], shoes: [26, 200, 0, 0.92], low: [20, 214, 0, 1.06], scarf: [-84, -226, -6, 1.06], beanie: [-156, 192, -12, 0.74], bag: [-150, 196, -6, 0.86], earrings: [-196, 150, -4, 1], umbrella: [-186, 88, 14, 1.14] },
    short: { bottom: [118, -48, 6, 0.94], skirt: [114, -24, 6, 0.94], top: [126, -200, 8, 0.92], outer: [-92, -196, -7, 1.2], shoes: [-56, 196, -2, 1], low: [-66, 192, -2, 1.16], scarf: [-92, -196, -7, 1.12], beanie: [-196, 116, -12, 0.82], bag: [40, 214, 4, 0.78], earrings: [30, 190, 0, 0.92], umbrella: [6, 120, 16, 1] },
    dress: { dress: [-72, -246, -5, 1.14], outer: [114, -186, 8, 1.04], shoes: [112, 170, 0, 0.98], low: [112, 158, 0, 1.12], bag: [-196, 122, -8, 0.78], extra: [128, -30, 6, 1.24], earrings: [118, -176, 4, 1.24], umbrella: [204, 40, -8, 1.1], scarf: [114, -186, 8, 0.96], beanie: [-190, 120, -10, 0.8] },
    two: { bottom: [108, -196, 6, 1.24], skirt: [94, -150, 6, 1.26], top: [-88, -204, -7, 1.28], shoes: [-78, 184, -2, 1.02], low: [-84, 162, -2, 1.26], bag: [26, 192, 5, 0.94], earrings: [22, 172, 0, 1.1], scarf: [-88, -200, -7, 1.12], beanie: [-196, 104, -10, 0.84], umbrella: [6, 100, 14, 1.06] },
    home: { dress: [-78, -224, -6, 1.12], outer: [112, -186, 8, 1.1], bottom: [112, -168, 6, 1.14], top: [-88, -164, -7, 1.2], shoes: [104, 170, 0, 1.12], shoes2: [-80, 178, -4, 1.12] }
  };
  function layout(fit) { // -> [[piece, x, y, turn, size, its colours], ...], what lies lowest first
    var home = fit.shoes === 'slippers', way = home ? 'home' : fit.dress ? 'dress' : !fit.outer ? 'two' : fit.outer === 'coat' || fit.outer === 'trench' ? 'long' : 'short', L = LAID[way], out = [], low = /loafers|sneakers|heels/.test(fit.shoes);
    function put(id, at) { if (id && at) out.push([id, at[0], at[1], at[2], at[3], { main: fit.dye[id] || 'cream', line: fit.line || 'cocoa', trim: fit.trim || ['ink', 'fire', 'camel'] }]); }
    if (way === 'dress' || (home && fit.dress)) { put(fit.outer, L.outer); put(fit.dress, L.dress); } else { put(fit.bottom, fit.bottom === 'skirt' ? L.skirt : L.bottom); put(fit.top, L.top); put(fit.outer, L.outer); }
    var acc = fit.accent !== 'slippers' ? fit.accent : ''; if (acc === 'scarf') put(acc, L.scarf);
    if (fit.extra) put(fit.extra, L.extra || L.bag); put(fit.shoes, home ? (fit.dress ? L.shoes : L.shoes2) : low ? L.low : L.shoes); if (acc && acc !== 'scarf') put(acc, way === 'dress' && !fit.outer && acc === 'bag' ? L.extra : L[acc]); return out;
  }
  var DRAWN = {}, HELD = [];
  function draw(fit, px) { // the whole outfit on a clear square px wide
    var L = layout(fit), key = px + '|' + JSON.stringify(L); if (DRAWN[key]) return DRAWN[key]; var S = Sheet(px);
    L.forEach(function (q) { root.TSWardrobe.PIECE[q[0]](S, place(S, q[1], q[2], q[3], q[4]), q[5]); });
    HELD.push(key); if (HELD.length > 3) delete DRAWN[HELD.shift()]; return (DRAWN[key] = S.c);
  }

  root.TSWardrobe = { layout: layout, draw: draw, LAID: LAID,  Sheet: Sheet, place: place, panel: panel, wire: wire, line: line, seam: seam, stud: stud, DYE: DYE, TEX: TEX, border: border, scales: scales, drops: drops, sown: sown, night: night, sunburst: sunburst, fan: fan, wave: wave, join: join, withOrn: withOrn, spiral: spiral, dot: dot, almond: almond, strip: strip, side: side, bent: bent, run: run, hex: hex, css: css, rng: rng, hash: hash, clamp: clamp, canvasOf: canvasOf, PIECE: {}, BOX: {} };
})(typeof window !== 'undefined' ? window : this);

/* Today's Sign: the pieces of clothing (see wardrobe.js for the hand that draws them). Each is drawn from its own neck or waist at 0,0, in one measure for all: from the
   middle to the end of a shoulder is about 80. C: { main, line (what it is lined with, or its second colour), trim: [three colours of the ornament] }, names of dyes. BOX: how
   far each reaches from its 0,0, for whoever lays them out. No figure and no face: clothes laid flat, as one puts them out for the morning. */
(function (root) {
  'use strict';
  var W = root.TSWardrobe, PI = Math.PI, TAU = PI * 2, D = W.DYE, X = W.TEX, panel = W.panel, line = W.line, stud = W.stud, seam = W.seam, withOrn = W.withOrn, border = W.border, scales = W.scales, join = W.join, sown = W.sown, PIECE = W.PIECE, BOX = W.BOX;
  function mir(d) { var i = 0; return d.replace(/-?\d+(?:\.\d+)?/g, function (n) { return i++ % 2 ? n : String(-n); }); } // the other side of a thing that has two
  function mirF(f) { return f.map(function (a) { return a.map(function (v, i) { return i > 1 && i % 2 === 0 ? -v : v; }); }); }
  function mid(c) { return D[c][1]; }
  function trimOf(C) { return [mid(C.trim[0]), mid(C.trim[1]), mid(C.trim[2])]; }
  function at(M, x, y, rot, sc) { return M.multiply(new DOMMatrix().translate(x, y).rotate(rot || 0).scale(sc || 1)); }
  function twice(S, M, d, o, f) { [0, 1].forEach(function (i) { var q = {}; for (var k in o) q[k] = o[k]; q.d = i ? mir(d) : d; q.folds = i ? mirF(f || []) : f; if (o.orn) withOrn(q, o.orn(i)); panel(S, M, q); }); }
  var FELT = X.wool(0.16);

  /* ---------- long coats ---------- */
  var SLEEVE = 'M-80 23 C-103 32 -113 60 -118 96 C-124 140 -134 190 -139 234 L-105 243 C-99 204 -88 160 -80 124 C-76 96 -74 56 -80 23 Z', SLEEVE_F = [[7, 5, -88, 40, -104, 90, -112, 150, -122, 226], [5, -4.5, -116, 116, -102, 128, -86, 126], [5, 4, -120, 134, -104, 146, -88, 146], [5, -4, -124, 158, -110, 164, -94, 158], [4, 3.4, -126, 190, -114, 200, -100, 196]], CUFF = 'M-139.6 226 L-103.4 235 L-107 259 L-144 250 Z';
  var LAP = 'M-26 -4 C-38 14 -52 36 -60 62 L-41 68 L-49 84 C-37 118 -18 152 3 176 C-4 126 -14 62 -21 2 Z', COLLAR = 'M-29 -11 C-16 -22 16 -22 29 -11 C40 6 54 28 62 58 L42 67 C35 42 24 16 14 4 C6 -3 -6 -3 -14 4 C-24 16 -35 42 -42 67 L-62 58 C-54 28 -40 6 -29 -11 Z';
  function belted(S, M, C, o) { // o: trench or not
    var T = trimOf(C), m = D[C.main];
    panel(S, M, withOrn({ d: 'M-27 -8 C-14 -15 14 -15 27 -8 L40 30 L44 396 C20 402 -20 402 -44 396 L-40 30 Z', dye: D[C.line], puff: [8, 4], folds: [[10, -7, 0, 0, 0, 120, 2, 396], [8, 5, -16, 190, -20, 396], [8, 5, 18, 190, 22, 396]] }, o.trench ? W.drops(-52, -18, 52, 400, 13, [T[1], T[2], T[0]]) : scales(-52, -18, 52, 400, 9.5, [T[0], T[1], mid(C.line), T[2]]))); // the lining
    twice(S, M, SLEEVE, { dye: m, puff: [15, 13], tex: FELT }, SLEEVE_F);
    if (o.trench) { twice(S, M, 'M-140 222 L-102 231 L-104 243 L-142 234 Z', { dye: m, puff: [4, 5], tex: FELT }); [-1, 1].forEach(function (s) { panel(S, M, { d: 'M' + s * 127 + ' 223 L' + s * 118 + ' 225 L' + s * 119 + ' 243 L' + s * 129 + ' 240 Z', dye: D.gold, puff: [3, 3], gloss: 0.6, edge: 0.8 }); }); }
    else twice(S, M, CUFF, { dye: m, puff: [7, 5], orn: function (i) { return border(i ? [105.4, 247, 141.4, 238] : [-141.4, 238, -105.4, 247], 16, i ? 5 : 3, T); } });
    var bodyL = 'M-27 -8 C-42 2 -62 11 -80 23 C-76 52 -75 88 -79 118 C-77 148 -71 172 -71 196 C-76 258 -94 330 -104 394 C-78 404 -46 409 -20 406 C-17 332 -5 252 5 178 C-2 120 -14 60 -27 -8 Z';
    var foL = [[9, 8, -62, 208, -72, 300, -88, 396], [7, -6, -54, 206, -58, 300, -68, 400], [9, 8, -42, 206, -46, 300, -52, 402], [6, -5, -32, 206, -34, 300, -38, 404], [7, 5, -72, 120, -58, 150, -50, 188], [6, -5, -78, 104, -62, 130, -58, 186], [6, 4, -40, 130, -36, 186], [6, 4, -70, 34, -62, 70, -64, 104]];
    twice(S, M, bodyL, { dye: m, puff: [13, 10], tex: FELT, orn: function (i) {
      if (o.trench) return {}; var s = i ? 1 : -1;
      return join(border(i ? [37, 398, 52, 399, 78, 394, 101, 385] : [-101, 385, -78, 394, -50, 399, -34, 398], 13, i ? 7 : 2, T), border([s * 6.5, 214, s * 12.5, 270, s * 21, 336, s * 29, 404], 15, i ? 4 : 1, T)); } }, foL);
    twice(S, M, 'M-66 236 L-49 279 L-43 276 L-60 233 Z', { dye: m, puff: [3, 3], edge: 1.1 }); // the pockets
    if (o.trench) { twice(S, M, 'M-78 24 C-72 60 -62 98 -48 120 C-34 118 -22 112 -12 104 C-18 70 -24 30 -27 -6 C-42 2 -62 11 -78 24 Z', { dye: m, puff: [6, 6], tex: FELT }, [[7, 5, -66, 30, -48, 80, -40, 112]]); twice(S, M, 'M-80 22 L-44 2 L-39 9 L-74 30 Z', { dye: m, puff: [3, 4], edge: 1.1 }); stud(S, M, -47, 9, 3); stud(S, M, 47, 9, 3); }
    twice(S, M, LAP, { dye: m, puff: [9, 8], tex: FELT }, [[7, 5, -36, 30, -34, 90, -10, 156]]);
    panel(S, M, { d: COLLAR, dye: m, puff: [8, 8], tex: FELT });
    panel(S, M, { d: 'M-73 188 C-40 196 40 196 73 188 L73 206 C40 214 -40 214 -73 206 Z', dye: m, puff: [7, 7], shade: 1.2 }); line(S, M, 'M-72 193 C-40 201 40 201 72 193 M-72 201 C-40 209 40 209 72 201', 0.7, 0.8);
    if (o.trench) { panel(S, M, { d: 'M12 200 C20 214 30 236 32 262 L19 266 C16 240 10 220 2 206 Z', dye: m, puff: [4, 5] }); [118, 150].forEach(function (y) { stud(S, M, -30, y, 4.8); stud(S, M, 30, y, 4.8); }); [232, 262].forEach(function (y) { stud(S, M, -38, y, 4.8); stud(S, M, 38, y, 4.8); }); }
    else { stud(S, M, -24, 162, 4.8); stud(S, M, 22, 162, 4.8); stud(S, M, -28, 134, 4.8); stud(S, M, 27, 134, 4.8); }
    panel(S, M, { d: 'M-13 187 L13 187 L13 214 L-13 214 Z M-7 193 L-7 208 L7 208 L7 193 Z', dye: D.gold, puff: [4, 5], gloss: 0.7 }); // its buckle
  }
  PIECE.coat = function (S, M, C) { belted(S, M, C, {}); }; BOX.coat = [-144, -22, 144, 408];
  PIECE.trench = function (S, M, C) { belted(S, M, C, { trench: true }); }; BOX.trench = [-144, -22, 144, 408];

  /* ---------- a short quilted jacket ---------- */
  PIECE.puffer = function (S, M, C) {
    var m = D[C.main], T = trimOf(C), q = 25, k, y, sl = 'M-76 26 C-108 26 -122 62 -128 104 C-134 142 -140 176 -141 206 C-130 214 -112 215 -101 209 C-96 180 -90 150 -82 124 C-74 96 -70 56 -76 26 Z', body = 'M-34 4 C-48 10 -64 16 -78 25 C-76 60 -78 90 -84 122 C-88 160 -88 196 -84 226 C-60 236 -24 238 4 236 L4 6 C-10 14 -24 12 -34 4 Z';
    twice(S, M, sl, { dye: m, puff: [17, 15], gloss: 0.42, tex: X.quilt(8, q, 9, 0.0011) }, [[6, -4, -122, 92, -104, 100, -84, 98], [5, 4, -128, 130, -110, 138, -90, 134]]);
    twice(S, M, 'M-141.6 198 C-130 206 -112 207 -100.6 201 L-101 220 C-112 226 -130 225 -141 217 Z', { dye: D[C.line], puff: [6, 5], tex: X.rib(4.4, 1.6) });
    twice(S, M, body, { dye: m, puff: [16, 13], gloss: 0.42, tex: X.quilt(10, q + 3, 10, 0.0007) }, [[7, 4, -60, 50, -62, 130, -60, 220], [6, -3, -34, 40, -32, 130, -34, 226]]);
    for (k = 1; k < 8; k++) { y = 10 + 28 * k; var e = 78 + k * 1.2; if (y < 216) line(S, M, 'M' + -e + ' ' + (y + 5) + ' C-52 ' + (y + 2) + ' -20 ' + y + ' -5 ' + y + ' M5 ' + y + ' C20 ' + y + ' 52 ' + (y + 2) + ' ' + e + ' ' + (y + 5), 0.8, 0.7); }
    panel(S, M, withOrn({ d: 'M-85 218 C-56 228 -24 230 0 230 C24 230 56 228 85 218 L85 238 C56 248 24 250 0 250 C-24 250 -56 248 -85 238 Z', dye: m, puff: [6, 6] }, border([-84, 228, -40, 238, 0, 240, 40, 238, 84, 228], 16, 2, T)));
    panel(S, M, { d: 'M-36 -26 C-14 -38 14 -38 36 -26 L38 -6 L-38 -6 Z', dye: [D[C.line][0], D[C.line][0], D[C.line][1]], puff: [4, 3] });
    panel(S, M, { d: 'M-37 -25 C-20 -14 20 -14 37 -25 C40 -10 42 2 42 14 C22 28 -22 28 -42 14 C-42 2 -40 -10 -37 -25 Z', dye: m, puff: [11, 12], gloss: 0.42 }); line(S, M, 'M-41 -4 C-20 9 20 9 41 -4', 0.8, 0.7);
    panel(S, M, { d: 'M-4 -13 L4 -13 L4 248 L-4 248 Z', dye: D.gold, puff: [2, 3], gloss: 0.5, tex: function (x, yy) { return 1.3 * Math.abs(Math.sin(yy * 0.9)); }, edge: 0.9 }); panel(S, M, { d: 'M-3.6 24 L3.6 24 L5 46 L-5 46 Z', dye: D.gold, puff: [2, 3], edge: 0.8 });
    twice(S, M, 'M-62 160 L-34 184 L-38 189 L-66 166 Z', { dye: D.gold, puff: [2, 3], edge: 0.7 });
  }; BOX.puffer = [-142, -36, 142, 250];

  /* ---------- jackets with lapels: a blazer, and a leather one zipped on the slant ---------- */
  PIECE.blazer = function (S, M, C) {
    var m = D[C.main], T = trimOf(C), sl = 'M-78 22 C-100 31 -109 58 -113 94 C-118 134 -127 176 -131 216 L-99 224 C-94 190 -84 152 -77 120 C-73 92 -72 54 -78 22 Z', f = [[7, 5, -86, 38, -100, 90, -106, 140, -116, 212], [5, -4, -111, 112, -98, 122, -82, 120], [5, 3.6, -115, 128, -100, 138, -84, 138], [4, -3.4, -118, 150, -106, 156, -90, 150]];
    panel(S, M, withOrn({ d: 'M-24 -8 C-12 -14 12 -14 24 -8 L30 40 L10 176 L-10 176 L-30 40 Z', dye: D[C.line], puff: [6, 3] }, scales(-34, -16, 34, 180, 9.5, [T[0], T[1], mid(C.line), T[2]])));
    twice(S, M, sl, { dye: m, puff: [14, 12], tex: FELT }, f); [[-112, 211, -114, 202, -116, 193], [112, 211, 114, 202, 116, 193]].forEach(function (p) { for (var i = 0; i < 6; i += 2) stud(S, M, p[i], p[i + 1], 2.6); });
    twice(S, M, 'M-25 -8 C-40 2 -60 10 -78 22 C-74 50 -73 84 -77 114 C-75 142 -69 162 -69 182 C-71 206 -76 232 -80 256 C-58 266 -24 268 2 256 C8 232 9 206 6 170 C-2 118 -14 60 -25 -8 Z', { dye: m, puff: [13, 10], tex: FELT }, [[8, 6, -58, 180, -62, 220, -66, 256], [6, -5, -44, 176, -46, 220, -46, 260], [7, 5, -70, 116, -56, 146, -46, 180], [6, -4.4, -76, 104, -60, 128, -54, 176], [6, 4, -68, 34, -60, 70, -62, 104], [5, 3.4, -28, 180, -28, 260]]);
    twice(S, M, 'M-70 196 L-32 200 L-32 214 L-71 210 Z', { dye: m, puff: [4, 5], edge: 1.2, orn: function (i) { return border(i ? [32, 207, 70, 203] : [-70, 203, -32, 207], 11, i ? 2 : 5, T); } });
    twice(S, M, 'M-25 -4 C-36 14 -50 34 -58 58 L-40 64 L-48 79 C-36 112 -17 146 4 170 C-4 122 -13 60 -20 2 Z', { dye: m, puff: [9, 8], tex: FELT }, [[7, 5, -35, 28, -33, 86, -9, 150]]);
    panel(S, M, { d: 'M-27 -10 C-15 -20 15 -20 27 -10 C38 6 51 27 59 54 L40 63 C33 40 23 15 13 4 C6 -2 -6 -2 -13 4 C-23 15 -33 40 -40 63 L-59 54 C-51 27 -38 6 -27 -10 Z', dye: m, puff: [8, 8], tex: FELT });
    panel(S, M, { d: 'M33 96 L37 80 L44 90 L52 79 L57 96 Z', dye: D[C.trim[1]], puff: [3, 4], edge: 0.9 }); line(S, M, 'M32 96 L58 96', 1.2, 0.9);
    stud(S, M, 1, 176, 5.4); stud(S, M, 2, 208, 5.4);
  }; BOX.blazer = [-132, -20, 132, 266];
  PIECE.biker = function (S, M, C) {
    var m = D[C.main], T = trimOf(C), L = { dye: m, puff: [13, 13], gloss: 0.9, grain: 0.13 }, sl = 'M-78 22 C-101 30 -111 58 -115 94 C-120 132 -128 166 -131 200 L-98 208 C-94 178 -85 146 -78 118 C-74 90 -72 54 -78 22 Z', f = [[7, 5, -88, 38, -102, 90, -108, 140, -116, 200], [5, -5, -113, 106, -99, 118, -83, 116], [5, 5, -116, 122, -101, 134, -84, 132], [4, -4, -120, 144, -106, 152, -90, 146], [4, 4, -122, 158, -108, 166, -92, 162]], teeth = function (x, y) { return 1.1 * Math.abs(Math.sin(y * 0.9)); };
    function leather(q) { for (var k in L) if (!(k in q)) q[k] = L[k]; return q; }
    panel(S, M, withOrn({ d: 'M-24 -8 C-12 -14 12 -14 24 -8 L34 60 L20 120 L-30 120 L-34 60 Z', dye: D[C.line], puff: [6, 3] }, scales(-36, -16, 36, 124, 9.5, [T[0], T[1], mid(C.line), T[2]])));
    twice(S, M, sl, L, f); twice(S, M, 'M-122 160 L-116 161 L-124 205 L-130 203 Z', { dye: D.gold, puff: [2, 3], edge: 0.7, tex: teeth });
    panel(S, M, leather({ d: 'M25 -8 C40 2 60 10 78 22 C74 50 73 82 77 110 C75 138 72 160 74 184 C50 192 20 194 -4 192 C0 130 8 60 25 -8 Z', folds: [[7, 5, 56, 60, 50, 120, 52, 186], [6, -4, 40, 80, 34, 130, 34, 188]] }));
    panel(S, M, leather({ d: 'M-25 -8 C-40 2 -60 10 -78 22 C-74 50 -73 82 -77 110 C-75 138 -72 160 -74 184 C-46 192 -10 195 14 193 C18 140 26 92 40 60 C20 40 -8 20 -25 -8 Z', folds: [[7, 5, -58, 60, -52, 120, -54, 186], [6, -4, -40, 90, -36, 130, -36, 188], [6, 4, -8, 110, -8, 190]] }));
    line(S, M, 'M39 62 C26 92 18 140 13.6 192', 3.2); line(S, M, 'M33 62 C20 92 12 140 7.6 192', 0.7, 0.7);
    twice(S, M, 'M-25 -6 C-40 12 -54 30 -64 56 L-46 66 L-52 80 C-38 92 -16 90 0 74 C-8 48 -16 24 -20 2 Z', L, [[6, 5, -40, 30, -34, 60, -20, 80]]); stud(S, M, -50, 71, 2.6); stud(S, M, 50, 71, 2.6);
    panel(S, M, leather({ d: 'M-27 -11 C-15 -21 15 -21 27 -11 C38 5 50 24 60 48 L42 58 C34 36 23 14 13 3 C6 -3 -6 -3 -13 3 C-23 14 -34 36 -42 58 L-60 48 C-50 24 -38 5 -27 -11 Z', puff: [8, 8] })); stud(S, M, -53, 46, 2.4); stud(S, M, 53, 46, 2.4);
    twice(S, M, 'M-68 126 L-38 146 L-41 151 L-71 131 Z', { dye: D.gold, puff: [2, 3], edge: 0.7 });
    panel(S, M, leather({ d: 'M-76 178 C-40 188 40 188 76 178 L77 197 C40 208 -40 208 -77 197 Z', puff: [6, 7] })); [-46, -14, 46].forEach(function (x) { panel(S, M, leather({ d: 'M' + (x - 5) + ' 178 L' + (x + 5) + ' 178 L' + (x + 5) + ' 208 L' + (x - 5) + ' 208 Z', puff: [3, 3], edge: 0.9 })); });
    panel(S, M, { d: 'M14 180 L38 180 L38 208 L14 208 Z M20 186 L20 202 L32 202 L32 186 Z', dye: D.gold, puff: [4, 5], gloss: 0.7, edge: 1 });
  }; BOX.biker = [-132, -21, 132, 208];

  /* ---------- knits: a cardigan, a roll-neck, a thick cabled one ---------- */
  function ribs(S, M, d, dye, p, a, flare) { panel(S, M, { d: d, dye: dye, puff: [7, 6], tex: X.rib(p || 5.6, a || 2, flare) }); }
  PIECE.cardigan = function (S, M, C) {
    var m = D[C.main], T = trimOf(C), K = X.knit(7, 6, 1.7), sl = 'M-76 24 C-100 34 -110 62 -114 96 C-118 134 -124 170 -125 204 L-94 208 C-90 178 -82 146 -75 114 C-72 88 -72 52 -76 24 Z', f = [[7, 5, -86, 42, -100, 94, -108, 192], [5, -4, -111, 112, -96, 122, -80, 118], [5, 3.6, -114, 130, -98, 140, -84, 138], [5, -3.4, -116, 156, -102, 162, -88, 156]];
    panel(S, M, withOrn({ d: 'M-26 -6 C-12 -12 12 -12 26 -6 L34 60 L10 150 L-10 150 L-34 60 Z', dye: D[C.line], puff: [6, 3] }, scales(-36, -14, 36, 150, 9.5, [T[0], T[1], mid(C.line), T[2]])));
    twice(S, M, sl, { dye: m, puff: [14, 12], tex: K }, f); twice(S, M, 'M-125.4 190 L-91.8 195 L-93 219 L-126 215 Z', { dye: m, puff: [6, 5], tex: X.rib(5, 1.9) });
    twice(S, M, 'M-30 -4 C-44 6 -60 14 -76 24 C-73 56 -74 88 -76 116 C-75 152 -76 190 -77 222 C-52 232 -22 234 -1 232 L1 150 C-10 112 -22 60 -30 -4 Z', { dye: m, puff: [13, 11], tex: K }, [[8, 5, -60, 116, -54, 160, -56, 222], [7, -5, -42, 120, -38, 170, -38, 226], [7, 5, -26, 140, -24, 226], [6, 4, -66, 36, -58, 72, -60, 104]]);
    twice(S, M, 'M-77.6 212 C-52 222 -22 224 0 222 L0 242 C-22 244 -52 242 -78 232 Z', { dye: m, puff: [6, 6], tex: X.rib(5.4, 2) });
    twice(S, M, 'M-68 160 L-34 164 L-34 204 L-69 200 Z', { dye: m, puff: [6, 6], tex: K, orn: function (i) { return border(i ? [34, 171, 68, 167] : [-68, 167, -34, 171], 13, i ? 3 : 1, T); } });
    panel(S, M, { d: 'M-30 -6 C-24 48 -10 108 3 146 L3 242 L-9 242 L-9 150 C-24 110 -38 52 -40 2 Z', dye: m, puff: [5, 6], tex: X.rib(4.4, 1.5) }); panel(S, M, { d: 'M30 -6 C24 48 10 108 -3 146 L-3 242 L9 242 L9 150 C24 110 38 52 40 2 Z', dye: m, puff: [5, 6], tex: X.rib(4.4, 1.5) });
    [156, 180, 204, 228].forEach(function (y) { stud(S, M, 3, y, 4.2); });
  }; BOX.cardigan = [-126, -10, 126, 244];
  PIECE.rollneck = function (S, M, C) {
    var m = D[C.main], sl = 'M-70 25 C-90 34 -98 62 -101 94 C-105 130 -109 164 -110 194 L-83 198 C-80 168 -72 138 -66 108 C-66 80 -67 50 -70 25 Z', T = X.rib(5.2, 1.5), T2 = X.rib(6.4, 2.2);
    twice(S, M, sl, { dye: m, puff: [12, 10], tex: T }, [[6, 5, -78, 40, -88, 90, -96, 186], [4, -4, -100, 104, -86, 112, -72, 108], [4, 3.4, -103, 126, -90, 134, -76, 130], [4, -3, -105, 150, -92, 156, -80, 150]]);
    twice(S, M, 'M-110.6 182 L-82 186 L-83 209 L-111 205 Z', { dye: m, puff: [6, 5], tex: X.rib(4.2, 1.7) });
    panel(S, M, { d: 'M-30 6 C-44 12 -58 16 -70 25 C-67 60 -68 90 -66 114 C-64 150 -66 176 -68 200 C-40 208 40 208 68 200 C66 176 64 150 66 114 C68 90 67 60 70 25 C58 16 44 12 30 6 C16 14 -16 14 -30 6 Z', dye: m, puff: [13, 11], folds: [[8, -5, -58, 100, -40, 124, -34, 196], [8, 5, -48, 70, -26, 130, -20, 198], [8, -5, 58, 100, 42, 124, 36, 196], [8, 5, 48, 70, 28, 130, 22, 198], [7, 4, -50, 30, -30, 60, 0, 74, 30, 60, 50, 30], [7, -3.6, -44, 24, -26, 44, 0, 54, 26, 44, 44, 24]], tex: T });
    ribs(S, M, 'M-68.4 187 C-40 195 40 195 68.4 187 L69 211 C40 220 -40 220 -69 211 Z', m, 4.4, 1.9);
    panel(S, M, { d: 'M-25 -34 C-12 -42 12 -42 25 -34 L25 -12 L-25 -12 Z', dye: [m[0], m[0], m[1]], puff: [4, 2], tex: T2 });
    panel(S, M, { d: 'M-26 -33 C-12 -24 12 -24 26 -33 C28 -18 31 -4 33 10 C16 22 -16 22 -33 10 C-31 -4 -28 -18 -26 -33 Z', dye: m, puff: [8, 9], folds: [[4, 3, -26, -4, 0, 5, 26, -4]], tex: T2 });
  }; BOX.rollneck = [-111, -40, 111, 217];
  PIECE.knit = function (S, M, C) {
    var m = D[C.main], K = X.knit(8, 6.6, 1.5), cab = [], i, s; // cables: two strands going over and under
    [-40, 0, 40].forEach(function (x) { for (s = -1; s < 2; s += 2) { var f = [4.6, 6.4]; for (i = 0; i <= 18; i++) f.push(x + s * 7.4 * Math.sin(i * PI / 3 + (x ? 0 : 0.6)), 30 + i * 9.6); cab.push(f); } cab.push([2.6, -4.4, x - 15, 34, x - 15, 200]); cab.push([2.6, -4.4, x + 15, 34, x + 15, 200]); });
    var sl = 'M-80 34 C-104 42 -114 70 -118 102 C-122 138 -126 168 -127 196 L-94 201 C-91 176 -84 150 -76 124 C-75 96 -77 62 -80 34 Z';
    twice(S, M, sl, { dye: m, puff: [15, 14], tex: K }, [[7, 5, -90, 50, -104, 100, -110, 186], [5, -4.6, -115, 116, -100, 126, -82, 122], [5, 4, -118, 136, -102, 146, -84, 142], [5, -4, -120, 162, -104, 168, -90, 160]]);
    twice(S, M, 'M-128 184 L-91 189 L-93 215 L-127 210 Z', { dye: m, puff: [7, 6], tex: X.rib(6.4, 2.4) });
    panel(S, M, { d: 'M-36 4 C-52 12 -68 22 -80 34 C-76 66 -78 96 -76 122 C-76 152 -78 176 -80 198 C-44 208 44 208 80 198 C78 176 76 152 76 122 C78 96 76 66 80 34 C68 22 52 12 36 4 C20 18 -20 18 -36 4 Z', dye: m, puff: [14, 12], folds: cab, tex: K });
    ribs(S, M, 'M-80.4 184 C-44 194 44 194 80.4 184 L79 212 C44 222 -44 222 -79 212 Z', m, 6.8, 2.6);
    panel(S, M, { d: 'M-34 0 C-16 -8 16 -8 34 0 L30 14 L-30 14 Z', dye: [m[0], m[0], m[1]], puff: [3, 2] });
    ribs(S, M, 'M-38 2 C-22 -12 22 -12 38 2 C22 24 -22 24 -38 2 Z M-27 1 C-15 12 15 12 27 1 C15 -5 -15 -5 -27 1 Z', m, 6.4, 2.2);
  }; BOX.knit = [-128, -10, 128, 220];

  /* ---------- a shirt, a tee, a hooded one, and what one wears at home ---------- */
  PIECE.shirt = function (S, M, C) {
    var m = D[C.main], T = trimOf(C), sl = 'M-72 22 C-94 30 -103 58 -106 92 C-110 132 -118 168 -120 200 L-92 205 C-88 174 -78 142 -70 112 C-68 86 -68 52 -72 22 Z';
    twice(S, M, sl, { dye: m, puff: [12, 11], grain: 0.1, gloss: 0.15 }, [[5, 6, -80, 34, -92, 86, -102, 194], [4, -5.4, -104, 100, -90, 112, -74, 108], [4, 5, -107, 116, -92, 126, -76, 124], [4, -5, -110, 136, -96, 146, -80, 140], [4, 4.6, -112, 154, -98, 162, -84, 156], [4, -4, -114, 176, -102, 180, -90, 174]]);
    twice(S, M, 'M-121 190 L-90 195 L-91 219 L-122 214 Z', { dye: m, puff: [5, 5], grain: 0.1 }); stud(S, M, -98, 207, 2.4); stud(S, M, 98, 207, 2.4);
    panel(S, M, { d: 'M-28 2 C-44 9 -60 14 -72 22 C-69 56 -70 86 -68 112 C-66 148 -68 180 -70 210 C-60 232 -30 240 0 226 C30 240 60 232 70 210 C68 180 66 148 68 112 C70 86 69 56 72 22 C60 14 44 9 28 2 C14 14 -14 14 -28 2 Z', dye: m, puff: [12, 9], grain: 0.1, gloss: 0.15, folds: [[6, 6, -60, 96, -44, 130, -40, 212], [5, -5, -66, 90, -52, 126, -50, 214], [6, 6, -26, 60, -22, 140, -24, 222], [5, -5, -14, 70, -13, 222], [6, 6, 58, 100, 44, 136, 42, 212], [5, -5, 30, 70, 28, 150, 28, 224], [5, 5, 16, 90, 16, 222], [6, 4.4, -52, 24, -40, 50, -44, 86], [6, 4.4, 52, 24, 40, 50, 44, 86]] });
    panel(S, M, { d: 'M-7 10 L7 10 L7 229 L-7 229 Z', dye: m, puff: [3, 4], grain: 0.08, edge: 1 }); [34, 62, 90, 118, 146, 174, 202].forEach(function (y) { stud(S, M, 0, y, 2.9); });
    panel(S, M, withOrn({ d: 'M22 66 L52 64 L52 96 L37 104 L22 98 Z', dye: m, puff: [3, 4], grain: 0.1, edge: 1.1 }, border([22, 71.5, 52, 69.5], 10, 2, T)));
    panel(S, M, { d: 'M-26 -13 C-12 -19 12 -19 26 -13 L22 6 L-22 6 Z', dye: [m[0], m[0], m[1]], puff: [4, 2] });
    twice(S, M, 'M-27 -14 C-30 -4 -33 6 -35 17 L-14 32 C-10 24 -4 14 0 9 C-12 6 -22 -2 -27 -14 Z', { dye: m, puff: [6, 7], grain: 0.1 });
  }; BOX.shirt = [-122, -18, 122, 236];
  PIECE.tee = function (S, M, C) {
    var m = D[C.main], T = trimOf(C);
    twice(S, M, 'M-70 22 C-90 30 -106 54 -116 86 L-82 102 C-78 88 -73 74 -68 62 Z', { dye: m, puff: [11, 10], grain: 0.12 }, [[5, 5, -80, 34, -96, 62, -100, 90], [4, -4, -76, 50, -84, 70, -88, 94]]);
    panel(S, M, withOrn({ d: 'M-32 3 C-46 10 -60 14 -70 22 C-70 54 -71 80 -68 104 C-67 142 -68 178 -70 208 C-40 217 40 217 70 208 C68 178 67 142 68 104 C71 80 70 54 70 22 C60 14 46 10 32 3 C18 24 -18 24 -32 3 Z', dye: m, puff: [13, 10], grain: 0.12, folds: [[7, 5, -56, 110, -42, 150, -38, 208], [6, -5, -44, 90, -30, 150, -26, 210], [7, 5, 56, 110, 44, 150, 40, 208], [6, -5, 46, 96, 32, 150, 28, 210], [6, 4, -58, 30, -40, 50, -44, 86], [6, 4, 58, 30, 40, 50, 44, 86], [6, 4, -10, 130, -8, 210], [5, -4, 6, 120, 8, 210]] }, W.sunburst(0, 86, 30, T)));
    panel(S, M, { d: 'M-29 1 C-14 -5 14 -5 29 1 L25 12 L-25 12 Z', dye: [m[0], m[0], m[1]], puff: [3, 2] }); panel(S, M, { d: 'M-34 1 C-18 -9 18 -9 34 1 C20 28 -20 28 -34 1 Z M-26 1 C-15 17 15 17 26 1 C14 -4 -14 -4 -26 1 Z', dye: m, puff: [4, 4], tex: X.rib(4, 1), edge: 1.1 });
    line(S, M, 'M-114 81 L-81 96 M114 81 L81 96 M-69 202 C-40 211 40 211 69 202', 0.7, 0.7);
  }; BOX.tee = [-117, -7, 117, 216];
  PIECE.hoodie = function (S, M, C) {
    var m = D[C.main], T = trimOf(C);
    panel(S, M, { d: 'M-38 12 C-54 -6 -52 -48 -26 -62 C-10 -70 10 -70 26 -62 C52 -48 54 -6 38 12 C20 26 -20 26 -38 12 Z', dye: m, puff: [14, 14], folds: [[6, 5, -40, -20, -30, -46, 0, -56, 30, -46, 40, -20], [5, -4, -34, -10, -22, -34, 0, -42, 22, -34, 34, -10]] });
    panel(S, M, withOrn({ d: 'M-26 8 C-34 -8 -28 -36 0 -40 C28 -36 34 -8 26 8 C14 22 -14 22 -26 8 Z', dye: D[C.line], puff: [6, 4] }, scales(-36, -46, 36, 24, 9.5, [T[0], T[1], mid(C.line), T[2]])));
    twice(S, M, 'M-76 26 C-100 34 -110 62 -114 96 C-118 134 -124 166 -125 196 L-92 201 C-88 172 -81 144 -74 116 C-72 88 -73 54 -76 26 Z', { dye: m, puff: [15, 13] }, [[7, 6, -86, 42, -102, 94, -108, 188], [5, -5, -112, 108, -96, 120, -78, 116], [5, 4.4, -115, 128, -98, 138, -80, 136], [5, -4.4, -117, 152, -102, 160, -86, 154]]);
    twice(S, M, 'M-126 184 L-90 189 L-91 212 L-125 207 Z', { dye: m, puff: [6, 6], tex: X.rib(5, 2) });
    panel(S, M, { d: 'M-36 8 C-50 14 -64 18 -76 26 C-73 60 -75 90 -74 114 C-74 146 -76 174 -78 200 C-44 209 44 209 78 200 C76 174 74 146 74 114 C75 90 73 60 76 26 C64 18 50 14 36 8 C24 30 -24 30 -36 8 Z', dye: m, puff: [15, 12], folds: [[8, 5, -62, 106, -48, 140, -50, 200], [7, -5, -50, 90, -36, 128, -36, 150], [8, 5, 62, 106, 48, 140, 50, 200], [7, -5, 50, 90, 38, 128, 38, 150], [7, 4.4, -40, 40, 0, 62, 40, 40]] });
    panel(S, M, withOrn({ d: 'M-34 128 L34 128 L52 164 L48 196 L-48 196 L-52 164 Z', dye: m, puff: [7, 7], folds: [[7, 5, -20, 134, -22, 192], [6, -4, 14, 134, 16, 192]] }, border([-33, 135, 33, 135], 12, 3, T)));
    ribs(S, M, 'M-78.4 188 C-44 198 44 198 78.4 188 L77 212 C44 222 -44 222 -77 212 Z', m, 5.6, 2.2);
    [-1, 1].forEach(function (s) { line(S, M, 'M' + s * 14 + ' 20 C' + s * 18 + ' 44 ' + s * 13 + ' 66 ' + s * 17 + ' 88', 2.6); panel(S, M, { d: 'M' + (s * 17 - 2.6) + ' 86 L' + (s * 17 + 2.6) + ' 86 L' + (s * 17 + 3) + ' 100 L' + (s * 17 - 3) + ' 100 Z', dye: D.gold, puff: [2, 3], edge: 0.7 }); });
  }; BOX.hoodie = [-126, -68, 126, 220];
  PIECE.pyjamas = function (S, M, C) { // a jacket and trousers of one cloth, sown with small moons and stars, edged with cord
    var m = D[C.main], T = trimOf(C), cord = D[C.line], N = at(M, 0, 190, 0, 1), leg = 'M-54 0 C-58 40 -66 100 -72 180 C-54 188 -26 188 -8 182 C-6 140 -3 110 0 78 L0 0 Z';
    twice(S, N, leg, { dye: m, puff: [13, 10], gloss: 0.3, grain: 0.1, orn: function (i) { return W.night(i ? 0 : -74, 0, i ? 74 : 0, 186, i ? 5 : 9); } }, [[8, 7, -36, 20, -40, 90, -46, 180], [6, -6, -24, 40, -26, 110, -30, 182], [6, 5, -58, 40, -62, 110, -64, 178], [5, -5, -6, 82, -22, 80, -40, 60]]);
    twice(S, N, 'M-73 170 C-54 178 -26 178 -7.6 172 L-8 184 C-26 190 -54 190 -73 183 Z', { dye: cord, puff: [4, 4], gloss: 0.3 });
    twice(S, M, 'M-74 24 C-98 32 -112 60 -118 96 C-123 130 -128 156 -130 180 L-92 187 C-88 162 -80 138 -73 114 C-71 88 -71 54 -74 24 Z', { dye: m, puff: [14, 12], gloss: 0.3, grain: 0.1, orn: function (i) { return W.night(i ? 70 : -132, 20, i ? 132 : -70, 190, i ? 15 : 19); } }, [[7, 6, -84, 40, -102, 92, -110, 176], [5, -5, -114, 108, -98, 118, -78, 114], [5, 4.6, -118, 128, -100, 138, -80, 134], [5, -4, -122, 152, -104, 158, -86, 150]]);
    twice(S, M, 'M-130.6 172 L-91 179 L-92 196 L-131 189 Z', { dye: cord, puff: [5, 5], gloss: 0.3 });
    twice(S, M, 'M-28 0 C-44 8 -60 14 -74 24 C-71 58 -73 88 -72 112 C-72 146 -76 180 -80 212 C-54 222 -22 224 4 222 L4 80 C-8 60 -20 30 -28 0 Z', { dye: m, puff: [13, 10], gloss: 0.3, grain: 0.1, orn: function (i) { return W.night(i ? 0 : -80, 10, i ? 80 : 0, 222, i ? 25 : 29); } }, [[8, 6, -60, 108, -56, 160, -62, 214], [6, -6, -44, 100, -40, 160, -44, 218], [7, 6, -26, 110, -24, 170, -24, 220], [6, 4, -62, 34, -52, 66, -56, 98]]);
    panel(S, M, withOrn({ d: 'M22 104 L54 102 L54 138 L22 140 Z', dye: m, puff: [4, 5], gloss: 0.3, edge: 1 }, W.night(20, 100, 56, 142, 3))); line(S, M, 'M22 111 L54 109', 2, 1);
    twice(S, M, 'M-28 -8 C-38 8 -48 26 -54 46 L-34 58 C-24 66 -8 76 2 82 C-8 58 -18 28 -22 2 Z', { dye: cord, puff: [7, 7], gloss: 0.3 }, [[5, 4, -34, 20, -28, 44, -10, 70]]);
    panel(S, M, { d: 'M-29 -10 C-15 -19 15 -19 29 -10 C34 -2 38 6 41 14 L26 22 C20 10 14 4 10 1 C4 -2 -4 -2 -10 1 C-14 4 -20 10 -26 22 L-41 14 C-38 6 -34 -2 -29 -10 Z', dye: cord, puff: [6, 7], gloss: 0.3 });
    line(S, M, 'M0 84 L0 222', 1.4); [104, 136, 168, 200].forEach(function (y) { stud(S, M, 0, y, 4); });
  }; BOX.pyjamas = [-131, -18, 131, 378];

  /* ---------- trousers, a skirt, a slip dress ---------- */
  function trousers(S, M, C, o) {
    var m = D[C.main], T = trimOf(C), F = X.wool(0.1); panel(S, M, { d: 'M-47 -6 C-20 -10 20 -10 47 -6 L46 6 L-46 6 Z', dye: [m[0], m[0], m[1]], puff: [3, 2] });
    twice(S, M, o.leg, { dye: m, puff: [12, 9], tex: o.tex || F, grain: o.grain, orn: o.orn ? function (i) { return o.orn(i, T); } : null }, o.folds);
    if (o.crease) line(S, M, o.crease + ' ' + mir(o.crease), 0.9, 0.85); line(S, M, 'M0 16 L0 92 C-1 98 -8 102 -14 102', 0.8, 0.8);
    if (!o.jean) { seam(S, M, 'M-50 26 C-42 40 -40 52 -42 66 M50 26 C42 40 40 52 42 66', 'rgba(20,8,2,0.5)', 1.6); line(S, M, 'M-51 26 C-43 40 -41 52 -43 66 M51 26 C43 40 41 52 43 66', 0.8, 0.8); }
    panel(S, M, { d: 'M-49.5 -5 C-20 2 20 2 49.5 -5 L50.5 14 C20 21 -20 21 -50.5 14 Z', dye: m, puff: [5, 5], tex: o.tex || F, grain: o.grain });
    (o.jean ? [-36, -14, 36, 14] : [-34, 34]).forEach(function (x) { panel(S, M, { d: 'M' + (x - 3) + ' -4 L' + (x + 3) + ' -4 L' + (x + 3) + ' 19 L' + (x - 3) + ' 19 Z', dye: m, puff: [2, 2], edge: 0.8 }); }); stud(S, M, 0, 8, 4.2);
  }
  PIECE.wide = function (S, M, C) { trousers(S, M, C, { leg: 'M-49 2 C-51 18 -57 44 -61 76 C-69 146 -84 236 -95 322 C-72 331 -40 333 -14 327 C-13 246 -8 166 -2 100 L1 2 Z', crease: 'M-30 22 C-36 110 -46 220 -56 312', folds: [[8, 7, -30, 24, -36, 110, -46, 220, -56, 326], [7, -6, -22, 60, -24, 150, -30, 250, -34, 328], [6, -5, -44, 70, -52, 170, -66, 260, -74, 324], [7, 5, -52, 90, -62, 190, -82, 320], [5, -4.4, -4, 96, -20, 92, -40, 74], [5, 4, -6, 112, -22, 112, -44, 98]], orn: function (i, T) { return border(i ? [15, 318, 42, 323, 70, 321, 93, 313] : [-93, 313, -70, 321, -42, 323, -15, 318], 12, i ? 6 : 3, T); } }); }; BOX.wide = [-95, -10, 95, 332];
  PIECE.straight = function (S, M, C) { trousers(S, M, C, { leg: 'M-49 2 C-52 20 -56 44 -57 74 C-58 150 -60 240 -62 324 C-48 330 -28 331 -12 327 C-11 246 -6 166 -2 100 L1 2 Z', crease: 'M-30 22 C-33 110 -35 220 -37 326', folds: [[7, 6, -30, 24, -33, 110, -35, 220, -37, 328], [6, -5, -20, 60, -20, 150, -22, 250, -23, 328], [6, -5, -46, 70, -48, 170, -50, 324], [5, -4.4, -4, 96, -20, 92, -40, 74], [5, 4, -6, 112, -22, 112, -44, 98], [4, 4, -58, 292, -42, 300, -24, 296], [4, -4, -58, 304, -42, 312, -22, 308]] }); }; BOX.straight = [-62, -10, 62, 330];
  PIECE.jeans = function (S, M, C) {
    var m = D[C.main];
    trousers(S, M, C, { jean: true, tex: X.twill(0.22), grain: 0.16, leg: 'M-49 2 C-53 20 -58 46 -58 76 C-59 150 -63 236 -66 316 C-50 323 -28 324 -10 319 C-10 240 -6 166 -2 100 L1 2 Z', folds: [[8, 5.4, -32, 60, -34, 150, -38, 312], [5, -5, -4, 98, -22, 90, -44, 70], [5, 5, -6, 112, -24, 108, -48, 92], [5, -4, -8, 128, -26, 128, -46, 116], [4, 4.4, -58, 176, -40, 186, -14, 178], [4, -4.4, -58, 188, -40, 198, -14, 190], [4, 4, -60, 204, -42, 212, -16, 206]] });
    var gold = 'rgba(232,180,92,0.95)'; seam(S, M, 'M-49 18 C-46 40 -34 50 -14 50 M49 18 C46 40 34 50 14 50 M-49 14.5 C-44 36 -33 45.6 -14 45.6 M49 14.5 C44 36 33 45.6 14 45.6', gold, 1.1, [3.4, 2]); seam(S, M, 'M-55 50 C-54 150 -59 236 -62 300 M55 50 C54 150 59 236 62 300 M-5 100 C-9 166 -13 240 -13.6 300 M5 100 C9 166 13 240 13.6 300 M7 18 L7 74 C7 82 4 88 0 92', gold, 1.1, [3.4, 2]); seam(S, M, 'M-48 1 C-20 8 20 8 48 1 M-49 10 C-20 17 20 17 49 10', gold, 0.9, [3, 2]);
    [[-46, 20], [-16, 47], [46, 20], [16, 47]].forEach(function (p) { stud(S, M, p[0], p[1], 2); });
    twice(S, M, 'M-65.6 296 C-48 303 -28 304 -10 299 L-9.6 320 C-28 326 -50 325 -66.6 318 Z', { dye: [m[1], m[2], '#F4FAFF'], puff: [5, 5], tex: X.twill(0.2) });
  }; BOX.jeans = [-67, -10, 67, 324];
  PIECE.skirt = function (S, M, C) { // pleats falling to the calf, a mosaic along the foot
    var m = D[C.main], T = trimOf(C), f = [], i; for (i = -5; i <= 5; i++) { f.push([6.4, 9, i * 8, 14, i * 14, 120, i * 20, 268]); if (i < 5) f.push([3.6, -8, i * 8 + 4.6, 14, i * 14 + 7.6, 120, i * 20 + 11, 268]); }
    panel(S, M, { d: 'M-44 -5 C-20 -9 20 -9 44 -5 L44 6 L-44 6 Z', dye: [m[0], m[0], m[1]], puff: [3, 2] });
    panel(S, M, withOrn({ d: 'M-46 6 C-62 60 -88 160 -112 262 C-74 280 -34 286 0 286 C34 286 74 280 112 262 C88 160 62 60 46 6 C20 12 -20 12 -46 6 Z', dye: m, puff: [11, 7], folds: f, gloss: 0.34, grain: 0.1 }, join(sown(-96, 150, 96, 252, 18, 31, T), border([-109, 252, -74, 269, -34, 275, 0, 276, 34, 275, 74, 269, 109, 252], 18, 2, T))));
    panel(S, M, { d: 'M-46 -5 C-20 2 20 2 46 -5 L48 13 C20 20 -20 20 -48 13 Z', dye: m, puff: [5, 5], gloss: 0.3 }); stud(S, M, 34, 5, 3.6);
  }; BOX.skirt = [-112, -9, 112, 286];
  PIECE.slip = function (S, M, C) { // cut on the slant, thin straps, gold sown thicker toward the foot
    var m = D[C.main], T = trimOf(C); line(S, M, 'M-38 42 C-36 14 -32 -10 -27 -30 M38 42 C36 14 32 -10 27 -30', 2.4);
    panel(S, M, { d: 'M-40 40 C-22 56 22 56 40 40 L44 80 L-44 80 Z', dye: [m[0], m[0], m[1]], puff: [4, 2] });
    panel(S, M, withOrn({ d: 'M-39 38 C-28 52 -12 66 0 70 C12 66 28 52 39 38 C46 50 52 62 56 72 C50 100 44 124 46 146 C54 210 82 290 104 364 C68 384 30 390 0 390 C-30 390 -68 384 -104 364 C-82 290 -54 210 -46 146 C-44 124 -50 100 -56 72 C-52 62 -46 50 -39 38 Z', dye: m, puff: [15, 12], gloss: 0.85, grain: 0.05, folds: [[10, 8, -30, 150, -40, 250, -72, 372], [8, -7, -18, 160, -24, 260, -46, 380], [10, 8, -2, 160, -4, 270, -18, 386], [8, -7, 14, 160, 14, 260, 14, 388], [10, 8, 28, 156, 36, 250, 46, 380], [8, -7, 38, 170, 54, 260, 72, 372], [6, 5, -34, 60, -18, 82, 4, 86, 26, 76], [6, -5, -40, 74, -18, 98, 10, 100, 36, 84], [6, 5, -44, 92, -14, 116, 18, 114, 42, 98]] }, join(sown(-86, 236, 86, 350, 20, 41, T), border([-102, 353, -68, 372, -30, 378, 0, 379, 30, 378, 68, 372, 102, 353], 19, 1, T))));
    line(S, M, 'M-37 43 C-27 57 -12 71 0 75 C12 71 27 57 37 43', 1.4); [-26, -13, 0, 13, 26].forEach(function (x) { stud(S, M, x, 75 - Math.abs(x) * 0.62 - Math.max(0, Math.abs(x) - 13) * 0.35, 1.8); });
  }; BOX.slip = [-104, -30, 104, 390];

  /* ---------- shoes, in pairs ---------- */
  function pair(fn, dx, dy, r1, r2) { return function (S, M, C) { fn(S, at(M, -dx, -dy, r1), C); fn(S, at(M, dx, dy, r2), C); }; }
  function boot(S, M, C) {
    panel(S, M, { d: 'M-37 24 L-13 26 C-13 36 -15 47 -17 57 L-37 57 C-37 46 -39 36 -37 24 Z', dye: D[C.sole || 'cocoa'], puff: [5, 5], tex: function (x, y) { return 0.5 * Math.abs(Math.sin(y * 0.8)); } });
    panel(S, M, { d: 'M-15 24 C0 31 16 43 30 48.5 L80 48.5 C84 53 79 57 74 57 L28 57 C12 51 0 41 -15 33 Z', dye: D[C.sole || 'cocoa'], puff: [3, 3], edge: 1.1 });
    panel(S, M, { d: 'M-37 -84 C-20 -90 6 -90 16 -84 C15 -58 16 -40 22 -25 C34 -4 60 12 78 29 C87 38 87 48 80 50 L30 50 C16 45 0 34 -14 28 L-38 26 C-42 0 -39 -44 -37 -84 Z', dye: D[C.main], puff: [13, 13], gloss: 0.85, grain: 0.1, folds: [[5, -4, 20, -26, 4, -16, -16, -18], [5, 4, 26, -16, 8, -6, -12, -6], [4, -3, 30, -8, 14, 4, -6, 6], [8, 5, -24, -70, -26, -20, -22, 18], [6, 4, 44, 8, 60, 22, 74, 38]] });
    var T = trimOf(C); panel(S, M, withOrn({ d: 'M-37.4 -84 C-20 -90.5 6 -90.5 16.2 -84 L16 -69 C4 -75 -20 -75 -37.6 -69 Z', dye: D[C.main], puff: [4, 4], edge: 1.2 }, border([-37, -76.5, -10, -82, 15, -76.5], 12, 2, T)));
    line(S, M, 'M-12 -73 C-10 -40 -11 -10 -14 27', 0.8, 0.75); line(S, M, 'M34 0 C28 16 22 34 30 49', 0.8, 0.75); stud(S, M, -12, -52, 2.6); stud(S, M, -11.4, -38, 2.6); stud(S, M, -11.2, -24, 2.6);
  }
  PIECE.boots = pair(boot, 23, 12, -5, 4); BOX.boots = [-64, -104, 110, 78];
  function loafer(S, M, C) {
    panel(S, M, { d: 'M-52 14 L-24 16 L-26 30 L-52 30 Z', dye: D[C.sole || 'cocoa'], puff: [3, 4] }); panel(S, M, { d: 'M-52 11 C-20 16 20 19 66 18 C72 22 68 28 60 28 L-8 28 C-20 26 -36 22 -52 20 Z', dye: D[C.sole || 'cocoa'], puff: [3, 3], edge: 1.1 });
    panel(S, M, { d: 'M-50 -24 C-40 -28 -28 -26 -20 -22 L-2 -20 L-4 4 L-48 6 Z', dye: [D[C.line][0], D[C.line][0], D[C.line][1]], puff: [4, 3] });
    panel(S, M, { d: 'M-54 -22 C-40 -18 -24 -14 -6 -12 C6 -24 16 -30 28 -28 C46 -18 62 -8 68 6 C72 14 70 20 62 20 C20 20 -20 17 -53 13 C-57 0 -57 -12 -54 -22 Z', dye: D[C.main], puff: [11, 11], gloss: 0.95, grain: 0.08, folds: [[6, 5, 30, -22, 48, -10, 60, 6], [6, -3, -44, -10, -20, 0, 6, 4]] });
    panel(S, M, { d: 'M-2 -14 C8 -26 18 -31 28 -29 C38 -22 44 -16 48 -8 C34 -10 18 -8 6 4 Z', dye: D[C.main], puff: [5, 6], gloss: 0.95, grain: 0.08 }); line(S, M, 'M6 5 C18 -7 34 -9 50 -6', 1.6);
    panel(S, M, { d: 'M-6 -13 C4 -8 16 6 18 19 L30 20 C28 2 16 -16 4 -21 Z', dye: D[C.main], puff: [4, 5], gloss: 0.9 }); panel(S, M, { d: 'M8 -6 L17 -11 L22 -2 L13 4 Z', dye: D.gold, puff: [2, 4], gloss: 0.7, edge: 0.9 });
  }
  PIECE.loafers = pair(loafer, 20, 20, -4, 3); BOX.loafers = [-80, -56, 96, 54];
  function sneaker(S, M, C) {
    panel(S, M, { d: 'M-58 10 C-30 14 30 16 72 12 C80 18 78 30 68 32 L-54 32 C-62 28 -62 16 -58 10 Z', dye: D.ivory, puff: [6, 7] }); line(S, M, 'M-60 21 C-20 25 40 25 77 20', 0.8, 0.8); seam(S, M, 'M-56 28 L68 28', 'rgba(150,110,60,0.8)', 0.9, [2, 2]);
    panel(S, M, { d: 'M-52 -34 C-42 -38 -28 -34 -20 -28 L0 -28 L-4 0 L-50 2 Z', dye: [D[C.line][0], D[C.line][0], D[C.line][1]], puff: [4, 3] });
    panel(S, M, { d: 'M-56 -34 C-44 -26 -28 -22 -14 -24 C-8 -32 0 -38 8 -38 C22 -22 40 -12 60 -8 C72 -4 78 4 76 14 C30 18 -20 17 -58 13 C-62 -4 -60 -20 -56 -34 Z', dye: D[C.main], puff: [11, 11], grain: 0.14, folds: [[6, 4, 50, -4, 62, 4, 70, 12], [5, -3, 26, -8, 34, 4, 34, 12]] });
    panel(S, M, { d: 'M44 -12 C62 -8 76 -2 76 14 C62 16 50 16 40 16 C36 4 38 -6 44 -12 Z', dye: D[C.main], puff: [7, 7] }); panel(S, M, { d: 'M-57 -32 C-50 -26 -44 -24 -38 -23 C-42 -10 -42 2 -40 15 L-58 13 C-62 -4 -60 -20 -57 -32 Z', dye: D[C.trim[1]], puff: [5, 6] });
    panel(S, M, withOrn({ d: 'M-36 -14 C-20 -12 0 -10 20 -2 C16 6 10 12 4 16 L-34 15 C-38 4 -38 -4 -36 -14 Z', dye: D[C.main], puff: [4, 4], edge: 0.9 }, W.wave(-34, 14, 18, 2)));
    [[-8, -30, 4, -22], [0, -35, 13, -24], [8, -30, 20, -18], [17, -23, 28, -12], [27, -17, 37, -7]].forEach(function (q) { line(S, M, 'M' + q[0] + ' ' + q[1] + ' L' + q[2] + ' ' + q[3], 2.4); });
  }
  PIECE.sneakers = pair(sneaker, 20, 22, -5, 3); BOX.sneakers = [-86, -64, 102, 58];
  function heel(S, M, C) {
    panel(S, M, { d: 'M-57 -20 C-50 -9 -44 -6 -37 -5 C-41 14 -45 32 -45 49 L-51 49 C-52 26 -57 2 -57 -20 Z', dye: D.gold, puff: [4, 5], gloss: 0.7 }); panel(S, M, { d: 'M-40 -8 C-16 6 8 34 30 45 L73 47 C79 48 78 53 72 53 L28 52 C4 40 -18 14 -42 -1 Z', dye: D[C.sole || 'cocoa'], puff: [3, 3], edge: 1 });
    panel(S, M, { d: 'M-46 -48 C-34 -40 -12 -14 30 4 C24 8 14 8 6 4 C-16 -6 -34 -28 -43 -44 Z', dye: [D[C.line][0], D[C.line][0], D[C.line][1]], puff: [3, 3] });
    panel(S, M, { d: 'M-54 -46 C-50 -51 -46 -50 -43 -45 C-34 -29 -16 -6 8 4 C16 7 24 6 30 3 C48 13 68 25 77 37 C82 44 78 48 70 48 L30 47 C8 36 -16 8 -40 -6 C-48 -10 -56 -14 -57 -24 C-58 -34 -57 -42 -54 -46 Z', dye: D[C.main], puff: [10, 11], gloss: 1, grain: 0.05, folds: [[6, 5, 30, 14, 50, 24, 68, 38], [5, 4, -46, -34, -30, -10, -8, 10]] });
    panel(S, M, { d: 'M12 6 L23 -3 L34 5 L24 15 Z', dye: D.gold, puff: [3, 5], gloss: 0.7, edge: 1 });
  }
  PIECE.heels = pair(heel, 20, 14, -6, 4); BOX.heels = [-84, -70, 102, 66];
  function slipper(S, M, C) { // seen from above
    panel(S, M, { d: 'M0 -62 C24 -62 32 -36 28 -8 C26 14 28 34 24 48 C18 62 -18 62 -24 48 C-28 34 -26 14 -28 -8 C-32 -36 -24 -62 0 -62 Z', dye: D[C.line], puff: [8, 8], tex: X.knit(6, 5, 1.4) });
    panel(S, M, { d: 'M0 -66 C28 -66 36 -38 33 -12 C32 -2 30 4 28 8 C12 -2 -12 -2 -28 8 C-30 4 -32 -2 -33 -12 C-36 -38 -28 -66 0 -66 Z', dye: D[C.main], puff: [12, 14], tex: X.knit(6.4, 5, 1.6) }); var T = trimOf(C); panel(S, M, withOrn({ d: 'M-29 10 C-12 -1 12 -1 29 10 L31 -4 C14 -15 -14 -15 -31 -4 Z', dye: D[C.main], puff: [5, 6] }, border([-29, 3, 0, -7, 29, 3], 12, 1, T)));
  }
  PIECE.slippers = function (S, M, C) { slipper(S, at(M, -34, 0, -8), C); slipper(S, at(M, 36, 4, 9), C); }; BOX.slippers = [-76, -68, 80, 68];

  /* ---------- a long scarf put round a neck, one turn, both ends hanging ---------- */
  function woven(g, w, y0, y1, cols, gold, seed) { // rows across the scarf, with 0,0 at the middle of its top
    var y = y0, i = 0, k, n, cw; g.lineCap = 'butt';
    while (y < y1) {
      var kind = (i + (seed || 0)) % 6, h = [15, 9, 17, 7, 13, 9][kind]; n = Math.round(w / h); cw = w / n;
      if (!gold) {
        if (kind === 0) for (k = 0; k < n; k++) { g.fillStyle = W.css(cols[k % 2 ? 0 : 1]); g.fillRect(-w / 2 + k * cw + cw * 0.16, y + h * 0.14, cw * 0.68, h * 0.72); }
        if (kind === 1) for (k = 0; k < n; k++) { g.fillStyle = W.css((k + i) % 2 ? '#1B1720' : '#F7F0DE'); g.fillRect(-w / 2 + k * cw, y, cw, h / 2); g.fillStyle = W.css((k + i) % 2 ? '#F7F0DE' : '#1B1720'); g.fillRect(-w / 2 + k * cw, y + h / 2, cw, h / 2); }
        if (kind === 2) for (k = 0; k < 5; k++) { g.save(); g.translate(-w / 2 + (k + 0.5) * w / 5, y + h / 2); g.rotate(PI / 2); g.fillStyle = W.css(k % 2 ? cols[0] : '#F7F0DE'); W.almond(g, h * 0.42, w * 0.05); g.fill(); g.restore(); }
        if (kind === 4) for (k = 0; k < n; k++) { g.fillStyle = W.css(cols[(k + 1) % 3]); g.beginPath(); g.moveTo(-w / 2 + k * cw, y + h * 0.92); g.lineTo(-w / 2 + (k + 0.5) * cw, y + h * 0.1); g.lineTo(-w / 2 + (k + 1) * cw, y + h * 0.92); g.closePath(); g.fill(); }
      } else {
        g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 1; g.beginPath(); g.moveTo(-w / 2, y); g.lineTo(w / 2, y); g.stroke();
        if (kind === 0) for (k = 0; k < n; k++) { g.lineWidth = 0.8; g.strokeRect(-w / 2 + k * cw + cw * 0.16, y + h * 0.14, cw * 0.68, h * 0.72); }
        if (kind === 2) for (k = 0; k < 5; k++) { g.save(); g.translate(-w / 2 + (k + 0.5) * w / 5, y + h / 2); g.rotate(PI / 2); g.lineWidth = 0.8; W.almond(g, h * 0.42, w * 0.05); g.stroke(); g.restore(); }
        if (kind === 3) g.fillRect(-w / 2, y, w, h); if (kind === 5) for (k = 0; k < n; k++) { g.lineWidth = 1; W.spiral(g, -w / 2 + (k + 0.5) * cw, y + h / 2, h * 0.42, 1.7, k % 2 ? 1 : -1, 0.4); }
      }
      y += h; i++;
    }
  }
  function tail(S, M, C, x, y, rot, len, w, seed) { // one hanging end
    var N = at(M, x, y, rot), T = trimOf(C), h = w / 2, i;
    for (i = 0; i < 13; i++) { var fx = -h + 2 + (w - 4) * i / 12, q = 17 + ((i * 7) % 5); panel(S, N, { d: 'M' + (fx - 1.7) + ' ' + (len - 4) + ' L' + (fx + 1.7) + ' ' + (len - 4) + ' L' + (fx + 1.1 + (i % 3 - 1)) + ' ' + (len + q) + ' L' + (fx - 1.1 + (i % 3 - 1)) + ' ' + (len + q) + ' Z', dye: i % 3 ? D[C.main] : D.gold, puff: [2, 2], edge: 0.5, shade: 0.5 }); }
    panel(S, N, { d: 'M' + (-h * 0.8) + ' 0 C' + (-h * 0.94) + ' ' + len * 0.3 + ' ' + (-h) + ' ' + len * 0.6 + ' ' + (-h) + ' ' + len + ' L' + h + ' ' + len + ' C' + h + ' ' + len * 0.6 + ' ' + h * 0.94 + ' ' + len * 0.3 + ' ' + h * 0.8 + ' 0 Z', dye: D[C.main], puff: [8, 7], folds: [[5, 5, -h * 0.4, 0, -h * 0.5, len * 0.5, -h * 0.5, len], [5, -4.4, h * 0.05, 0, 0, len * 0.5, h * 0.05, len], [5, 4.4, h * 0.5, 0, h * 0.5, len * 0.5, h * 0.56, len]], tex: X.wool(0.2),
      ink: function (g) { woven(g, w, len * 0.36, len, T, false, seed); }, gilt: function (g) { woven(g, w, len * 0.36, len, T, true, seed); } });
  }
  PIECE.scarf = function (S, M, C) {
    tail(S, M, C, 21, 26, -4, 150, 42, 0); tail(S, M, C, -17, 28, 5, 186, 42, 0);
    panel(S, M, { d: 'M-44 -14 C-46 16 -30 46 0 49 C30 46 46 16 44 -14 C36 -24 18 -28 0 -28 C-18 -28 -36 -24 -44 -14 Z M-24 -10 C-16 2 16 2 24 -10 C16 -17 -16 -17 -24 -10 Z', dye: D[C.main], puff: [10, 11], folds: [[5, 6, -40, 0, -24, 24, 0, 31, 24, 24, 40, 0], [4, -5, -36, -6, -22, 13, 0, 20, 22, 13, 36, -6], [5, 5, -30, -10, -18, 4, 0, 9, 18, 4, 30, -10]], tex: X.wool(0.2) });
  }; BOX.scarf = [-52, -28, 48, 236];

  /* ---------- the small things ---------- */
  PIECE.beanie = function (S, M, C) {
    var m = D[C.main], T = trimOf(C), i, a, q, d = ''; for (i = 0; i < 44; i++) { a = i * TAU / 44; q = i % 2 ? 24 : 19 + (i * 7) % 4; d += (i ? 'L' : 'M') + (q * Math.cos(a)).toFixed(1) + ' ' + (-78 + q * Math.sin(a)).toFixed(1) + ' '; }
    panel(S, M, { d: d + 'Z', dye: D[C.line], puff: [15, 13], edge: 0.7, tex: function (x, y) { var u = x, v = y + 78, t = Math.atan2(v, u), k = Math.hypot(u, v); return Math.min(1, k / 7) * 1.7 * Math.abs(Math.sin(t * 13 + k * 0.42 + Math.sin(t * 5))); } }); // the bobble
    panel(S, M, { d: 'M-54 14 C-58 -34 -32 -64 0 -66 C32 -64 58 -34 54 14 C30 24 -30 24 -54 14 Z', dye: m, puff: [15, 14], folds: [[5, 5, -34, 10, -30, -30, -8, -60], [5, -5, -20, 14, -18, -30, -4, -62], [5, 5, 0, 16, 0, -60], [5, -5, 20, 14, 18, -30, 4, -62], [5, 5, 34, 10, 30, -30, 8, -60]], tex: X.knit(8, 6, 1.6) });
    panel(S, M, withOrn({ d: 'M-58 6 C-30 18 30 18 58 6 L58 34 C30 48 -30 48 -58 34 Z', dye: m, puff: [8, 9], tex: X.rib(6, 2.2) }, border([-57, 20, 0, 32, 57, 20], 15, 2, T)));
  }; BOX.beanie = [-58, -100, 58, 46];
  PIECE.bag = function (S, M, C) { // a small stiff bag with a flap
    var m = D[C.main], T = trimOf(C); panel(S, M, { d: 'M-34 -28 C-34 -84 34 -84 34 -28 L25 -28 C25 -72 -25 -72 -25 -28 Z', dye: m, puff: [4, 6], gloss: 0.8, grain: 0.1 });
    panel(S, M, { d: 'M-58 -30 L58 -30 C66 -4 70 28 68 54 C44 62 -44 62 -68 54 C-70 28 -66 -4 -58 -30 Z', dye: m, puff: [11, 11], gloss: 0.8, grain: 0.1, folds: [[7, 5, -44, 20, -48, 52], [7, 5, 44, 20, 48, 52]] });
    panel(S, M, withOrn({ d: 'M-60 -34 C-20 -40 20 -40 60 -34 C62 -16 60 0 54 12 C30 26 -30 26 -54 12 C-60 0 -62 -16 -60 -34 Z', dye: m, puff: [9, 9], gloss: 0.7, grain: 0.08 }, join(W.fan(0, -44, 62, T), border([-55, 6, -30, 15, 0, 18, 30, 15, 55, 6], 13, 1, T))));
    [-30, 30].forEach(function (x) { panel(S, M, { d: 'M' + (x - 6) + ' -40 L' + (x + 6) + ' -40 L' + (x + 5) + ' -22 L' + (x - 5) + ' -22 Z', dye: D.gold, puff: [3, 4], gloss: 0.6, edge: 0.8 }); });
    panel(S, M, { d: 'M-11 12 C-11 6 11 6 11 12 L9 34 C4 38 -4 38 -9 34 Z', dye: D.gold, puff: [4, 6], gloss: 0.7, edge: 1 }); stud(S, M, 0, 22, 4, W.css(T[1]));
  }; BOX.bag = [-70, -72, 70, 60];
  PIECE.earrings = function (S, M, C) {
    var T = trimOf(C); [-24, 24].forEach(function (x, i) {
      var N = at(M, x, i * 5, i ? -5 : 5); line(S, N, 'M0 -44 C7 -58 -9 -60 -6 -48', 1.6); stud(S, N, 0, -40, 4.4); line(S, N, 'M-8 -2 C-11 4 -12 8 -12 13 M8 -2 C11 4 12 8 12 13 M0 0 L0 8', 1.1);
      panel(S, N, withOrn({ d: 'M0 -35 C20 -35 20 1 0 1 C-20 1 -20 -35 0 -35 Z', dye: D.gold, puff: [6, 8], gloss: 0.7 }, W.sunburst(0, -17, 11, T, true)));
      panel(S, N, { d: 'M0 3 C11 16 15 30 0 41 C-15 30 -11 16 0 3 Z', dye: D[C.main], puff: [7, 10], gloss: 1.1, grain: 0.02 }); stud(S, N, -12, 14, 2.4); stud(S, N, 12, 14, 2.4); stud(S, N, 0, 4, 2.6); stud(S, N, 0, 46, 3);
    });
  }; BOX.earrings = [-44, -60, 44, 56];
  PIECE.umbrella = function (S, M, C) { // rolled, point down
    var m = D[C.main], T = trimOf(C); line(S, M, 'M0 -118 L0 -40', 4); panel(S, M, { d: 'M-4 -116 C-4 -142 28 -144 28 -118 C28 -112 20 -112 20 -118 C20 -132 4 -132 4 -116 L4 -84 L-4 -84 Z', dye: D.camel, puff: [4, 6], gloss: 0.7 }); panel(S, M, { d: 'M-5 -92 L5 -92 L5 -82 L-5 -82 Z', dye: D.gold, puff: [2, 4], edge: 0.9 });
    panel(S, M, { d: 'M-15 -52 C-10 -62 10 -62 15 -52 C20 0 12 76 2 118 L-2 118 C-12 76 -20 0 -15 -52 Z', dye: m, puff: [10, 12], gloss: 0.4, folds: [[4, 6, -8, -56, -12, 20, -2, 110], [3, -6, -2, -56, -4, 20, 0, 110], [4, 6, 5, -56, 6, 20, 1, 110], [3, -5, 11, -52, 12, 20, 2, 100]] });
    panel(S, M, withOrn({ d: 'M-18 6 C-8 14 8 14 18 6 L17 22 C8 30 -8 30 -17 22 Z', dye: m, puff: [4, 6], edge: 1 }, border([-17, 14, 0, 21, 17, 14], 12, 2, T))); line(S, M, 'M0 118 L0 134', 3);
  }; BOX.umbrella = [-20, -140, 28, 134];
})(typeof window !== 'undefined' ? window : this);
