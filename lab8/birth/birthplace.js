/* Where a person was born: what the hour of birth needs beside the clock time. A list of cities, each with its time zone and its place on the
   Earth, and how far the clocks there were ahead of Greenwich at a given moment. That is asked of the browser's own time-zone history (Intl), so
   past summer time is allowed for: China's of 1986 to 1991, and that of the United States and of Europe. The place gives the rising sign, which
   moves a degree for every degree east or west; hence China, one zone sixty degrees wide, has a city in nearly every province. Whoever was born
   elsewhere takes the nearest one. */
(function (root) {
  'use strict';
  // One group to a row: its heading (Chinese, English), then its cities: id, Chinese, English, degrees north, degrees east, and the zone where it
  // is not the one before. In China the four everybody names first come first, and then the provinces, region by region. All of China is on Beijing
  // time, Urumqi and Lhasa too: that is the time a birth is written down in.
  var GROUPS = [
    ['中国大陆', 'Mainland China', 'beijing,北京,Beijing,39.90,116.41,Asia/Shanghai|shanghai,上海,Shanghai,31.23,121.47|guangzhou,广州,Guangzhou,23.13,113.26|shenzhen,深圳,Shenzhen,22.54,114.06|' +
      'hangzhou,杭州,Hangzhou,30.27,120.16|nanjing,南京,Nanjing,32.06,118.80|fuzhou,福州,Fuzhou,26.07,119.30|xiamen,厦门,Xiamen,24.48,118.09|nanchang,南昌,Nanchang,28.68,115.86|' +
      'wuhan,武汉,Wuhan,30.59,114.31|changsha,长沙,Changsha,28.23,112.94|zhengzhou,郑州,Zhengzhou,34.75,113.63|xian,西安,Xi’an,34.34,108.94|' +
      'chengdu,成都,Chengdu,30.57,104.07|chongqing,重庆,Chongqing,29.56,106.55|guiyang,贵阳,Guiyang,26.65,106.63|kunming,昆明,Kunming,25.04,102.71|nanning,南宁,Nanning,22.82,108.37|haikou,海口,Haikou,20.04,110.34|' +
      'lanzhou,兰州,Lanzhou,36.06,103.83|lhasa,拉萨,Lhasa,29.65,91.14|urumqi,乌鲁木齐,Urumqi,43.83,87.62|' +
      'hohhot,呼和浩特,Hohhot,40.84,111.75|taiyuan,太原,Taiyuan,37.87,112.55|jinan,济南,Jinan,36.65,117.12|qingdao,青岛,Qingdao,36.07,120.38|tianjin,天津,Tianjin,39.08,117.20|' +
      'dalian,大连,Dalian,38.91,121.61|shenyang,沈阳,Shenyang,41.80,123.43|changchun,长春,Changchun,43.82,125.32|harbin,哈尔滨,Harbin,45.80,126.53'],
    ['香港 · 澳门 · 台湾', 'Hong Kong, Macau, Taiwan', 'hongkong,香港,Hong Kong,22.30,114.17,Asia/Hong_Kong|macau,澳门,Macau,22.20,113.55,Asia/Macau|taipei,台北,Taipei,25.04,121.56,Asia/Taipei'],
    ['亚洲其他城市', 'Asia', 'tokyo,东京,Tokyo,35.68,139.69,Asia/Tokyo|osaka,大阪,Osaka,34.69,135.50|seoul,首尔,Seoul,37.57,126.98,Asia/Seoul|singapore,新加坡,Singapore,1.29,103.85,Asia/Singapore|' +
      'kualalumpur,吉隆坡,Kuala Lumpur,3.14,101.69,Asia/Kuala_Lumpur|bangkok,曼谷,Bangkok,13.75,100.50,Asia/Bangkok|hochiminh,胡志明市,Ho Chi Minh City,10.82,106.63,Asia/Ho_Chi_Minh|jakarta,雅加达,Jakarta,-6.21,106.85,Asia/Jakarta|' +
      'manila,马尼拉,Manila,14.60,120.98,Asia/Manila|delhi,德里,Delhi,28.61,77.21,Asia/Kolkata|mumbai,孟买,Mumbai,19.08,72.88|dubai,迪拜,Dubai,25.20,55.27,Asia/Dubai|telaviv,特拉维夫,Tel Aviv,32.08,34.78,Asia/Jerusalem|istanbul,伊斯坦布尔,Istanbul,41.01,28.98,Europe/Istanbul'],
    ['大洋洲', 'Oceania', 'sydney,悉尼,Sydney,-33.87,151.21,Australia/Sydney|melbourne,墨尔本,Melbourne,-37.81,144.96,Australia/Melbourne|auckland,奥克兰,Auckland,-36.85,174.76,Pacific/Auckland'],
    ['非洲', 'Africa', 'cairo,开罗,Cairo,30.04,31.24,Africa/Cairo|nairobi,内罗毕,Nairobi,-1.29,36.82,Africa/Nairobi|johannesburg,约翰内斯堡,Johannesburg,-26.20,28.05,Africa/Johannesburg|lagos,拉各斯,Lagos,6.52,3.38,Africa/Lagos'],
    ['欧洲', 'Europe', 'moscow,莫斯科,Moscow,55.76,37.62,Europe/Moscow|athens,雅典,Athens,37.98,23.73,Europe/Athens|berlin,柏林,Berlin,52.52,13.41,Europe/Berlin|warsaw,华沙,Warsaw,52.23,21.01,Europe/Warsaw|stockholm,斯德哥尔摩,Stockholm,59.33,18.07,Europe/Stockholm|' +
      'amsterdam,阿姆斯特丹,Amsterdam,52.37,4.90,Europe/Amsterdam|rome,罗马,Rome,41.90,12.50,Europe/Rome|paris,巴黎,Paris,48.86,2.35,Europe/Paris|madrid,马德里,Madrid,40.42,-3.70,Europe/Madrid|london,伦敦,London,51.51,-0.13,Europe/London'],
    ['中南美洲', 'Central and South America', 'saopaulo,圣保罗,São Paulo,-23.55,-46.63,America/Sao_Paulo|buenosaires,布宜诺斯艾利斯,Buenos Aires,-34.60,-58.38,America/Argentina/Buenos_Aires|bogota,波哥大,Bogotá,4.71,-74.07,America/Bogota|mexicocity,墨西哥城,Mexico City,19.43,-99.13,America/Mexico_City'],
    ['北美洲', 'North America', 'honolulu,檀香山,Honolulu,21.31,-157.86,Pacific/Honolulu|phoenix,凤凰城,Phoenix,33.45,-112.07,America/Phoenix|denver,丹佛,Denver,39.74,-104.99,America/Denver|houston,休斯敦,Houston,29.76,-95.37,America/Chicago|miami,迈阿密,Miami,25.76,-80.19,America/New_York|' +
      'washington,华盛顿,Washington,38.91,-77.04|toronto,多伦多,Toronto,43.65,-79.38,America/Toronto|vancouver,温哥华,Vancouver,49.28,-123.12,America/Vancouver|seattle,西雅图,Seattle,47.61,-122.33,America/Los_Angeles|boston,波士顿,Boston,42.36,-71.06,America/New_York|' +
      'chicago,芝加哥,Chicago,41.88,-87.63,America/Chicago|sanfrancisco,旧金山,San Francisco,37.77,-122.42,America/Los_Angeles|losangeles,洛杉矶,Los Angeles,34.05,-118.24|newyork,纽约,New York,40.71,-74.01,America/New_York']
  ];
  // The wheel of cities goes round: from Beijing one way lie the other cities of China, the other way New York, Los Angeles and the rest of America.
  var LIST = [], AT = {};
  GROUPS.forEach(function (g, k) {
    var tz = '';
    g[2].split('|').forEach(function (row) {
      var c = row.split(','); tz = c[5] || tz;
      AT[c[0]] = LIST.length; LIST.push({ id: c[0], zh: c[1], en: c[2], lat: +c[3], lon: +c[4], tz: tz, group: k });
    });
  });
  function city(id) { return Object.prototype.hasOwnProperty.call(AT, id) ? LIST[AT[id]] : null; }

  // ---- the clock there ----
  var CLOCKS = {};
  function ahead(c, ms) { // hours the clock of this city was ahead of Greenwich at a moment (milliseconds, universal time)
    var f = CLOCKS[c.tz], v = {}; ms = Math.round(ms / 1000) * 1000;
    try {
      if (!f) f = CLOCKS[c.tz] = new Intl.DateTimeFormat('en-US', { timeZone: c.tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
      f.formatToParts(new Date(ms)).forEach(function (p) { v[p.type] = p.value; });
      var h = (Date.UTC(+v.year, v.month - 1, +v.day, +v.hour % 24, +v.minute, +v.second) - ms) / 3600000;
      if (isFinite(h)) return h;
    } catch (e) { /* a browser that does not know the zone */ }
    return Math.round(c.lon / 15);
  }
  // hour: what the clock there showed, as a decimal. Where the clocks went back, one hour was shown twice: the first of the two is taken, still in summer
  // time. An hour skipped in spring is read by the clock as it was before the change.
  function offset(c, y, m, d, hour) {
    var local = Date.UTC(y, m - 1, d) + Math.round(hour * 3600000), a = ahead(c, local - 86400000 - c.lon / 15 * 3600000), b = ahead(c, local + 86400000 - c.lon / 15 * 3600000);
    if (ahead(c, local - a * 3600000) === a) return a;
    return ahead(c, local - b * 3600000) === b ? b : a;
  }
  function summer(c, y, m, d, hour) { // hours of summer time in what the clock showed: the double-hour is told by the plain time
    var plain = Math.min.apply(null, [Date.UTC(y, 0, 1, 12), Date.UTC(y, 6, 15, 12), Date.UTC(y, 11, 1, 12)].map(function (ms) { return ahead(c, ms); })), more = offset(c, y, m, d, hour) - plain;
    return more > 0.4 && more < 2.1 ? more : 0; // north or south, one of the three days is on plain time
  }

  // ---- where the wheel starts ----
  function fallback(lang, zone) { // the city offered first: Beijing to a reader of Chinese, otherwise one whose clock is this device's
    var l = String(lang || '').toLowerCase(), now = Date.now(), half = now + 182 * 86400000, dev;
    if (/^zh/.test(l)) return /hk/.test(l) ? 'hongkong' : /mo$/.test(l) ? 'macau' : /tw|hant/.test(l) ? 'taipei' : 'beijing';
    function first(fits) { // the best known of them: it stands first in its group, in North America last (nearest to Beijing going the other way)
      var got = LIST.filter(fits); return got.length ? got[got[0].group === GROUPS.length - 1 ? got.length - 1 : 0].id : null;
    }
    dev = [-new Date(now).getTimezoneOffset() / 60, -new Date(half).getTimezoneOffset() / 60];
    function same(c) { return ahead(c, now) === dev[0] && ahead(c, half) === dev[1]; }
    return first(function (c) { return c.tz === zone; }) || first(function (c) { return same(c) && c.tz.split('/')[0] === String(zone).split('/')[0]; }) || first(same) || 'newyork';
  }
  root.TSBirthplace = { list: LIST, city: city, index: function (id) { return AT[id]; }, offset: offset, summer: summer, ahead: ahead, fallback: fallback,
    groups: GROUPS.map(function (g, k) { return { zh: g[0], en: g[1], cities: LIST.filter(function (c) { return c.group === k; }) }; }) };
})(typeof window !== 'undefined' ? window : module.exports);
