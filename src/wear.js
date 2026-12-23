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
