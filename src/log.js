/* Today's Sign: the record of use. Who came in, what they filled in, how often the same visitor came back and what they did.
 *
 * Only the demo copy carries this file: `python3 build.py demo <folder>` puts it in, first of the scripts, with the copy's
 * settings written into BUILD below. The public page does not have it, so it cannot keep or send anything.
 *
 * - A visitor is a random number made here and kept on this device under a key of its own. A visit is a number counted here.
 * - What is written down is a short name and a few fields. Every name and every field is listed in SCHEMA with the values it
 *   may take, nearly all of them words from fixed lists; anything else is dropped. A birthday, a name or anything typed cannot
 *   get in, because no field will hold one. (The one exception is the birthday itself, behind a switch that is off: `birth`.)
 * - A copy built without the service's key does not get this file at all: it keeps nothing and sends nothing.
 * - With the key, what happens is sent a few at a time, when nothing is moving on the page, and with a beacon when the page is
 *   put away. The service takes the address (IP) the call comes from; this file never looks one up and never writes one down.
 *   The sender for a service is an entry in ADAPTERS; another service is another entry.
 * - The last 200 are also kept on the device: TSLog.dump() in the console shows them, and whether each one went.
 * - It watches the page from outside (window.__TS2: S, what is kept; V, what is on screen; D, today). Nothing in the page
 *   calls it or waits for it, and nothing here may throw into the page.
 * The pure parts run under Node: node test/log.test.js. The whole of it against a small server: python3 test/log.py. */
(function (root) {
  'use strict';
  var BUILD = null; /* [log:built] build.py demo writes this copy's settings here: { build, rev, service, key, host, birth } */

  /* ---------- what may be written down ---------- */
  var SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
  var ELS = ['wood', 'fire', 'earth', 'metal', 'water'], AGES = ['u18', '18-20', '21-24', '25-29', '30-39', '40-49', '50+'];
  var MOODS = ['low', 'tired', 'calm', 'great', 'celebrating', 'restless'], PARTS = ['morning', 'lunch', 'afternoon', 'dinner', 'late'], LANGS = ['both', 'zh', 'en'];
  var DIET = ['pork', 'beef', 'vegetarian', 'vegan', 'seafood', 'nuts', 'gluten', 'dairy', 'spicy']; // "no alcohol" is a field of its own
  var BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
  var CARDS = ['go', 'eat', 'drink'], FACES = ['chart', 'pillars', 'go', 'eat', 'drink'];
  var NAVS = ['zh-hans', 'zh-hant', 'en', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru', 'it', 'other'];
  var VIAS = ['browser', 'wechat', 'xhs', 'weibo', 'qq', 'tiktok', 'instagram', 'facebook', 'line'], OSES = ['ios', 'android', 'mac', 'windows', 'linux', 'other'];
  var BROWSERS = ['safari', 'chrome', 'firefox', 'edge', 'other'], DEVICES = ['phone', 'tablet', 'desktop'];
  var ETYPES = ['TypeError', 'ReferenceError', 'SyntaxError', 'RangeError', 'SecurityError', 'NetworkError', 'AbortError', 'QuotaExceededError', 'NotAllowedError', 'Error', 'other'];
  var HOSTNAME = /^([a-z0-9-]{1,63}\.)+[a-z]{2,24}$/i, DATEISH = /\d{4}\D?\d{1,2}\D?\d{1,2}/, B = 'b';
  var ITEMS = Object.create(null); // every dish, drink and place the engine can pick, by id: a pick is one of these or it is not kept
  function items(E) { ['MENU', 'GEN', 'DO'].forEach(function (k) { (E && E[k] || []).forEach(function (x) { if (x && typeof x.id === 'string') ITEMS[x.id] = true; }); }); }
  function isItem(v) { return typeof v === 'string' && ITEMS[v] === true; }
  function isSrc(v) { return v === 'page' || (typeof v === 'string' && v.length <= 80 && HOSTNAME.test(v)); }
  // A field's rule is one of: B (true or false); a list of words (one of them); [[words]] (some of them); [low, high, places] (a number);
  // a pattern (a short string of that shape, and nothing shaped like a date); a function; { only: switch, re } (kept only when that switch is on).
  var SCHEMA = {
    open: { how: ['load', 'reload', 'back'], visit: [1, 99999], first: B, lang: LANGS, nav: NAVS, w: [1, 9999], h: [1, 9999], dpr: [0.5, 8, 1], home: B, ref: HOSTNAME, via: VIAS, os: OSES, browser: BROWSERS, device: DEVICES,
      profile: B, dealt: B, part: PARTS, reduced: B, page: B },
    profile: { how: ['new', 'kept', 'edit'], sun: SIGNS, dm: ELS, age: AGES, time: B, sex: ['f', 'm', 'none'], lang: LANGS, diet: [DIET], nodrink: B,
      birth: { only: 'birth', re: /^\d{4}-\d{2}-\d{2}$/ }, btime: { only: 'birth', re: /^\d{2}:\d{2}$/ }, btz: { only: 'birth', re: /^(here|[+-]?\d{1,2}(\.5)?)$/ } },
    pair: { on: B, named: B },
    lang: { to: LANGS, from: LANGS },
    mood: { mood: MOODS },
    energy: { e: [0, 1, 2], level: [0, 4] },
    deal: { mood: MOODS, e: [0, 1, 2], part: PARTS, half: ['day', 'night'], stay: B, alc: B },
    turn: { card: CARDS, pick: isItem, kind: ['do', 'eat', 'drink', 'stay'], fresh: B },
    bead: { how: ['read', 'tap', 'card'], house: [1, 12], guard: BODIES, fig: BODIES, tone: ['g', 't', 'm', 'h'], pair: B, card: CARDS },
    pillars: { on: B },
    picture: { how: ['png', 'gif', 'share'], face: FACES },
    reset: { what: ['cards', 'all'] },
    error: { kind: ['error', 'promise'], type: ETYPES, src: isSrc, line: [0, 99999], col: [0, 9999999] } // no number's range reaches eight digits: a date written as a number does not fit anywhere
  };
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function okValue(rule, v, cfg) { // the value as it may be kept, or undefined
    var i, out, k;
    if (rule === B) return typeof v === 'boolean' ? v : undefined;
    if (typeof rule === 'function') return rule(v) ? v : undefined;
    if (rule instanceof RegExp) return typeof v === 'string' && v.length <= 80 && rule.test(v) && !DATEISH.test(v) ? v : undefined;
    if (Array.isArray(rule)) {
      if (Array.isArray(rule[0])) { if (!Array.isArray(v)) return undefined; out = []; for (i = 0; i < v.length && i < 32; i++) if (typeof v[i] === 'string' && rule[0].indexOf(v[i]) >= 0 && out.indexOf(v[i]) < 0) out.push(v[i]); return out; }
      if (typeof rule[0] === 'number') { if (typeof v !== 'number' || !isFinite(v) || v < rule[0] || v > rule[1]) return undefined; k = Math.pow(10, rule[2] || 0); return Math.round(v * k) / k; }
      return typeof v === 'string' && rule.indexOf(v) >= 0 ? v : undefined;
    }
    if (rule && rule.only) return !!cfg && cfg[rule.only] === true && typeof v === 'string' && v.length <= 12 && rule.re.test(v) ? v : undefined;
    return undefined;
  }
  function clean(name, props, cfg) { // what of an event may be kept: null when the name is not in the list; fields not in the list, or holding anything else, are left out
    if (typeof name !== 'string' || !own(SCHEMA, name)) return null;
    var sch = SCHEMA[name], out = {}, k, v;
    if (props && typeof props === 'object') for (k in sch) if (own(sch, k) && own(props, k)) { v = okValue(sch[k], props[k], cfg); if (v !== undefined) out[k] = v; }
    return out;
  }

  /* ---------- what was filled in, made coarse ---------- */
  function ageBand(y, m, d, now) { // the years a person has, as one of seven ranges: the birthday itself is never kept
    var a = now.getFullYear() - y - (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d) ? 1 : 0);
    return a < 18 ? 'u18' : a < 21 ? '18-20' : a < 25 ? '21-24' : a < 30 ? '25-29' : a < 40 ? '30-39' : a < 50 ? '40-49' : '50+';
  }
  function coarse(S, person, now, cfg) { // S: what the page keeps; person: the engine's reading of the birthday (only its Sun sign and day master are used)
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(S && S.birth || ''); if (!m || !person) return null;
    var R = S.R || {}, o = { sun: SIGNS[person.sunSign], dm: person.dmEl, age: ageBand(+m[1], +m[2], +m[3], now), time: /^\d{2}:\d{2}$/.test(S.btime || ''), sex: S.gender === 'f' || S.gender === 'm' ? S.gender : 'none',
      lang: S.lang, diet: DIET.filter(function (k) { return !!R[k]; }), nodrink: !!R.alcohol };
    if (cfg && cfg.birth === true) { o.birth = m[0]; if (o.time) o.btime = S.btime; o.btz = S.btz === undefined || S.btz === '' ? 'here' : String(S.btz); } // the switch: the birthday exactly as typed
    return o;
  }
  function sigOf(c) { return c ? [c.sun, c.dm, c.time ? 1 : 0, c.sex, c.diet.join('+'), c.nodrink ? 1 : 0, c.birth || '', c.btime || '', c.btz || ''].join('|') : ''; } // changes when what was filled in changes; a birthday passing does not change it
  function navOf(s) { s = String(s || '').toLowerCase(); var two = s.slice(0, 2); if (two === 'zh') return /tw|hk|mo|hant/.test(s) ? 'zh-hant' : 'zh-hans'; return NAVS.indexOf(two) >= 0 ? two : 'other'; }
  function uaOf(ua, touch) { // the kind of device and what the page was opened in, read from the browser's own description of itself
    ua = String(ua || ''); var pad = /iPad/.test(ua) || (/Macintosh/.test(ua) && touch > 1);
    return { os: /iPhone|iPod/.test(ua) || pad ? 'ios' : /Android/.test(ua) ? 'android' : /Macintosh|Mac OS X/.test(ua) ? 'mac' : /Windows/.test(ua) ? 'windows' : /Linux|CrOS/.test(ua) ? 'linux' : 'other',
      via: /MicroMessenger/i.test(ua) ? 'wechat' : /xhsdiscover|XiaoHongShu/i.test(ua) ? 'xhs' : /Weibo/i.test(ua) ? 'weibo' : /\bQQ\//.test(ua) ? 'qq' : /musical_ly|BytedanceWebview|aweme/i.test(ua) ? 'tiktok' : /Instagram/i.test(ua) ? 'instagram' : /FBAN|FBAV/.test(ua) ? 'facebook' : /\bLine\//.test(ua) ? 'line' : 'browser',
      browser: /Edg\//.test(ua) ? 'edge' : /Firefox|FxiOS/.test(ua) ? 'firefox' : /Chrome|CriOS/.test(ua) ? 'chrome' : /Safari/.test(ua) ? 'safari' : 'other',
      device: pad || (/Android/.test(ua) && !/Mobile/.test(ua)) ? 'tablet' : /iPhone|iPod|Android|Mobile/.test(ua) ? 'phone' : 'desktop' };
  }
  function hostOf(url) { var m = /^https?:\/\/([^\/?#:@]+)/i.exec(String(url || '')); return m ? m[1].toLowerCase() : ''; }
  function typeOf(x) { // an error as one word: its text is not kept, since a browser may quote in it what it was reading
    var s = x && typeof x === 'object' && x.name ? String(x.name) : String(x && typeof x === 'object' && x.message !== undefined ? x.message : x), m = /\b((?:[A-Z][A-Za-z]{0,24})?Error)\b/.exec(s);
    s = m ? m[1] : s; return ETYPES.indexOf(s) >= 0 ? s : 'other';
  }

  /* ---------- numbers: who, and which visit ---------- */
  function rand() { try { var a = new Uint32Array(1); (root.crypto || root.msCrypto).getRandomValues(a); return a[0] / 4294967296; } catch (e) { return Math.random(); } }
  function hex(n, len) { var s = Math.floor(n).toString(16); while (s.length < len) s = '0' + s; return s.slice(-len); }
  function r16(rnd) { return Math.floor(rnd() * 65536); }
  function uuid4(rnd) { rnd = rnd || rand; var h = ''; for (var i = 0; i < 8; i++) h += hex(r16(rnd), 4); return h.slice(0, 8) + '-' + h.slice(8, 12) + '-4' + h.slice(13, 16) + '-' + hex((parseInt(h.charAt(16), 16) & 3) | 8, 1) + h.slice(17, 20) + '-' + h.slice(20); }
  function uuid7(ms, rnd) { rnd = rnd || rand; var t = hex(ms, 12); return t.slice(0, 8) + '-' + t.slice(8) + '-7' + hex(r16(rnd) & 0xfff, 3) + '-' + hex((r16(rnd) & 0x3fff) | 0x8000, 4) + '-' + hex(r16(rnd), 4) + hex(r16(rnd), 4) + hex(r16(rnd), 4); } // begins with the time: a visit's number has to, for the service to group by it
  var GAP = 30 * 60000, LONGEST = 12 * 3600000, RING = 200;
  function visitStep(who, sess, now, rnd) { // a visit is new when this tab has none yet, when half an hour has passed since the last thing recorded, or when it has run twelve hours
    who = who && typeof who === 'object' && typeof who.id === 'string' && who.id.length >= 8 ? who : { id: uuid4(rnd), visits: 0, since: now };
    var fresh = !sess || typeof sess !== 'object' || !sess.sid || !(sess.n >= 1) || !(sess.last > 0) || !(sess.t0 > 0) || now - sess.last > GAP || now < sess.last - 60000 || now - sess.t0 > LONGEST;
    if (fresh) { who.visits = (who.visits | 0) + 1; sess = { sid: uuid7(now, rnd), n: who.visits, i: 0, t0: now, last: now }; }
    return { who: who, sess: sess, fresh: fresh };
  }
  function ringPush(ring, e, cap) { ring.push(e); while (ring.length > (cap || RING)) ring.shift(); return ring; }

  /* ---------- the services: one entry each ---------- */
  // url(cfg): where to post. type: what the body is called (a plain type goes without a question asked first). body(list, cfg, ctx): what is posted,
  // for a list of entries { t, n, p, v, i, sid, u } and ctx { id, now, url, host, path }. keyOk(key): whether this is the service's PUBLIC key. name: for the notice.
  var PH_OS = { ios: 'iOS', android: 'Android', mac: 'Mac OS X', windows: 'Windows', linux: 'Linux' }, PH_DEVICE = { phone: 'Mobile', tablet: 'Tablet', desktop: 'Desktop' }, PH_BROWSER = { safari: 'Safari', chrome: 'Chrome', firefox: 'Firefox', edge: 'Microsoft Edge' };
  var ADAPTERS = {
    posthog: {
      name: 'PostHog', host: 'https://us.i.posthog.com', type: 'text/plain',
      keyOk: function (k) { return /^phc_[A-Za-z0-9]{20,80}$/.test(k || ''); }, // the project token. A personal key (phx_) or a secret one (phs_) must never be put in a page
      url: function (cfg) { return String(cfg.host || this.host).replace(/\/+$/, '') + '/batch/'; },
      body: function (list, cfg, ctx) {
        return { api_key: cfg.key, sent_at: new Date(ctx.now).toISOString(), batch: list.map(function (e) {
          var p = { $session_id: e.sid, $lib: 'todays-sign-log', $current_url: ctx.url, visit: e.v, seq: e.i, build: cfg.build, rev: cfg.rev }, k, q = e.p; // which copy, and which state of the code it was built from
          for (k in q) if (own(q, k)) p[k] = q[k];
          if (e.n === 'open') { // the service's own name for a page opened, with the fields its ready-made tables look for
            p.$host = ctx.host; p.$pathname = ctx.path; p.$referring_domain = q.ref || '$direct'; if (q.w) { p.$viewport_width = q.w; p.$viewport_height = q.h; }
            if (PH_OS[q.os]) p.$os = PH_OS[q.os]; if (PH_DEVICE[q.device]) p.$device_type = PH_DEVICE[q.device]; if (q.via && q.via !== 'browser') p.$browser = q.via; else if (PH_BROWSER[q.browser]) p.$browser = PH_BROWSER[q.browser];
            p.$set = { visits: e.v, lang: q.lang, os: q.os, device: q.device, via: q.via, home: q.home, build: cfg.build }; p.$set_once = { first_ref: q.ref || 'direct', first_rev: cfg.rev || '' };
          }
          if (e.n === 'profile') { p.$set = {}; for (k in q) if (own(q, k) && k !== 'how') p.$set[k] = q[k]; } // what they filled in stands on the person, so that the list of people shows it
          if (e.n === 'lang') p.$set = { lang: q.to };
          if (e.n === 'pair') p.$set = { pair: q.on };
          return { event: e.n === 'open' ? '$pageview' : e.n, distinct_id: ctx.id, uuid: e.u, timestamp: new Date(e.t).toISOString(), properties: p };
        }) };
      }
    }
  };

  /* ---------- from here on: the browser ---------- */
  var cfg = { build: '', rev: '', service: '', key: '', host: '', birth: false }, started = false, SEND = false, dead = false;
  var who = null, sess = null, ring = [], out = [], dirty = false, flying = false, fails = 0, retryAt = 0, down = false, timer = 0, bootAt = 0, opened = false, firstLoad = true, errs = 0, lastErr = '', faults = 0;
  var WHO_KEY = 'todays-sign-log-visitor-v1', RING_KEY = 'todays-sign-log-ring-v1', SESS_KEY = 'todays-sign-log-visit-v1';
  var W = { taps: [0, 0, 0, 0], turned: [0, 0, 0, 0] }; // what was seen of the page at the last look
  function read(kind, key) { try { return JSON.parse(root[kind].getItem(key) || 'null'); } catch (e) { return null; } }
  function write(kind, key, v) { try { root[kind].setItem(key, JSON.stringify(v)); } catch (e) { /* private mode, or full: the record lives in memory until the page is closed */ } }
  function configure(o) { // the copy's settings; the sender is off until a service, its PUBLIC key and an address are all there
    try {
      if (o && typeof o === 'object') ['build', 'rev', 'service', 'key', 'host'].forEach(function (k) { if (typeof o[k] === 'string') cfg[k] = o[k]; else if (o[k] === null) cfg[k] = ''; });
      if (!/^[a-z]{1,12}$/.test(cfg.build)) cfg.build = ''; if (!/^[0-9a-f]{6,12}\+?$/.test(cfg.rev)) cfg.rev = ''; // the copy's name, and git's short name for the state of the code it was built from
      if (o && typeof o.birth === 'boolean') cfg.birth = o.birth;
      var ad = own(ADAPTERS, cfg.service) ? ADAPTERS[cfg.service] : null; if (ad && cfg.key && !cfg.host) cfg.host = ad.host;
      SEND = !!(ad && ad.keyOk(cfg.key) && /^https:\/\/[a-z0-9.-]+(:\d+)?(\/[\w.\/-]*)?$|^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(cfg.host)); dead = false;
      if (started) notice();
    } catch (e) { SEND = false; }
    return status();
  }
  function status() { return { on: started, sending: started && SEND && !dead, build: cfg.build, rev: cfg.rev, service: SEND ? cfg.service : '', host: SEND ? cfg.host : '', birth: cfg.birth, visitor: who ? who.id : '', visit: sess ? sess.n : 0, kept: ring.length, waiting: out.length }; }
  function begin(back) { // a visit begins, or (a page loaded again inside one) goes on. What is kept of it is stored at the next quiet moment
    var st = visitStep(who, back ? null : sess, Date.now()); who = st.who; sess = st.sess; dirty = true; return st.fresh;
  }
  function event(name, props) { // one thing that happened. Never throws; true when it was written down
    try {
      if (!started || !sess) return false;
      var p = clean(name, props, cfg), now = Date.now(), e; if (!p) return false;
      if (name !== 'open' && (now - sess.last > GAP || now - sess.t0 > LONGEST)) { begin(true); openNow('back'); } // half an hour of nothing: what comes now is a new visit
      e = { t: now, n: name, p: p, v: sess.n, i: ++sess.i, s: SEND && !dead ? 1 : 0 }; sess.last = now; ringPush(ring, e, RING); dirty = true;
      if (e.s) { e.sid = sess.sid; e.u = uuid7(now); out.push(e); while (out.length > 300) out.shift().s = 3; }
      return true;
    } catch (err) { return false; }
  }
  function openNow(how) { // the page opened: with what, on what, from where, for which time
    var T = root.__TS2, S = T && T.S, D = T && T.D, n = root.navigator || {}, ua = uaOf(n.userAgent, n.maxTouchPoints | 0), home = false, red = false;
    try { home = !!(n.standalone === true || root.matchMedia('(display-mode: standalone)').matches); red = !!root.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* no matter */ }
    event('open', { how: how, visit: sess.n, first: sess.n === 1, lang: S ? S.lang : undefined, nav: navOf(n.language), w: root.innerWidth, h: root.innerHeight, dpr: root.devicePixelRatio || 1, home: home, ref: hostOf(document.referrer), via: ua.via, os: ua.os, browser: ua.browser, device: ua.device,
      profile: !!(D && D.person), dealt: !!(D && D.open), part: D && D.ctx ? D.ctx.part : undefined, reduced: red, page: !!T });
  }

  /* ---------- looking at the page: five times a second, a few comparisons ---------- */
  function clockNow() { return root.performance.now() / 1000; } // the page's own clock: the time its frames are stamped with
  function busy() { // something is moving, or a finger is down: nothing is stored or sent meanwhile
    var T = root.__TS2, V = T && T.V, t = clockNow(), i, g; if (down) return true; if (!V) return false;
    if (V.flash || V.duty || V.mood || V.homing || (V.bake && V.bake.length) || V.pos !== V.to || V.peek !== V.peekTo) return true;
    if ((V.t0 != null && t - V.t0 < 2.6) || (V.rebuilt != null && t - V.rebuilt < 2) || (V.kick && t - V.kick.t < 1.2) || (V.bz && t - V.bz.t < (V.bz.on ? 6 : 1.5))) return true; // the leaf burning and the needle at work take five seconds; laying the leaf back, one
    for (i = 1; i < 4; i++) { g = V.ign ? V.ign[i] : null; if (g != null && g < 1e8 && t - g < 1.4) return true; }
    return !!(V.bead && (V.bead.on > 0.02 || V.bead.niche || V.bead.demo != null || V.bead.react != null));
  }
  function dealSig(o) { return o ? [o.key, o.half, o.mood, o.energy === undefined ? '' : o.energy].join('|') : ''; }
  function profileSeen(S, D) { // the sheet the birthday is typed on is closed: has what was filled in changed?
    var raw = [S.birth, S.btime, S.btz, S.gender, Object.keys(S.R || {}).sort().join('+'), D.person ? 1 : 0].join('|'), c, sig, k, o; if (raw === W.raw) return; W.raw = raw; // (held in memory to compare with, never stored and never sent)
    c = coarse(S, D.person, new Date(), cfg);
    if (!c) { if (W.had) { event('reset', { what: 'all' }); who.sig = ''; dirty = true; } W.had = false; W.made = true; return; } // "Start over": the next birthday is another person on the same device
    sig = sigOf(c); W.had = true;
    if (sig !== (who.sig || '')) { o = { how: who.sig ? 'edit' : W.made ? 'new' : 'kept' }; for (k in c) if (own(c, k)) o[k] = c[k]; event('profile', o); who.sig = sig; dirty = true; }
  }
  function watch() {
    var T = root.__TS2, S, V, D, t, i, g, o, sig, m, step, b, say, bz, guard, pr;
    if (!T) { if (!opened && Date.now() - bootAt > 5000) { opened = true; openNow(firstLoad ? 'load' : 'reload'); } return; } // the page itself never came up: that is written down too
    S = T.S; V = T.V; D = T.D; t = clockNow();
    if (!opened) { // the first look: the page is written down as opened, and nothing that was already so counts as done now
      opened = true; items(root.TSEngine); W.made = !S.birth; W.had = !!D.person; openNow(firstLoad ? 'load' : 'reload'); wire();
      W.lang = S.lang; W.bz = !!V.bz.on; W.pokes = V.bead.pokes; W.taps = V.bead.taps.slice(); W.deal = D.open ? dealSig(S.opened) : ''; notice();
    }
    if (S.lang !== W.lang) { event('lang', { to: S.lang, from: W.lang }); W.lang = S.lang; notice(); }
    if (V.sheet !== 'Me') { profileSeen(S, D); pr = S.pair ? (S.pair.name ? 'n' : 'y') : ''; if (pr !== (who.pair || '')) { event('pair', { on: !!pr, named: pr === 'n' }); who.pair = pr; dirty = true; } } // of the other person only this: that there is one, and whether a name was typed
    o = S.opened; sig = D.open ? dealSig(o) : '';
    if (sig !== W.deal) { // the cards were dealt, or put back face down
      if (sig) { if (typeof o.energy === 'number') event('energy', { e: o.energy, level: o.energy < 0.15 ? 0 : o.energy < 0.4 ? 1 : o.energy < 0.6 ? 2 : o.energy < 0.85 ? 3 : 4 });
        event('deal', { mood: o.mood, e: typeof o.energy === 'number' ? o.energy : undefined, part: o.part, half: o.half, stay: !!(D.rows && D.rows.go && D.rows.go.item.kind === 'stay'), alc: !!D.alc }); W.fresh = true; }
      else if (W.deal && o === null && W.had) event('reset', { what: 'cards' });
      W.deal = sig; W.turned = [0, 0, 0, 0];
    }
    m = V.mood; step = m && m.step === 'energy' && typeof m.moodKey === 'string' ? m.moodKey : '';
    if (step !== W.step) { if (step) event('mood', { mood: step }); W.step = step; } // the first question is answered; the second is on screen
    if (D.open) for (i = 1; i < 4; i++) { g = V.ign[i]; // a card is face up and in front: once for each card of a deal, each time the page is opened
      if (!W.turned[i] && D.picks[i - 1] && Math.abs(V.pos - i) < 0.3 && (g === null || (g < 1e8 && t - g > 0.45))) { W.turned[i] = 1; event('turn', { card: CARDS[i - 1], pick: D.picks[i - 1].item.id, kind: D.picks[i - 1].item.kind, fresh: !!W.fresh }); } }
    bz = !!V.bz.on; if (bz !== W.bz) { if (bz) event('pillars', { on: true }); W.bz = bz; }
    b = V.bead; say = b.say; guard = D.bead && D.bead.guard ? D.bead.guard.who : undefined;
    if (say && say.house && say.body && say.t0 !== W.said && t - say.t0 > 0.6) { W.said = say.t0; event('bead', { how: 'read', house: say.house, guard: guard, fig: say.fig || undefined, tone: say.tone || undefined, pair: !!say.pair }); } // a house's words stood for more than half a second: it was read
    if (b.pokes !== W.pokes) { if (b.pokes > W.pokes) event('bead', { how: 'tap', guard: guard }); W.pokes = b.pokes; }
    for (i = 1; i < 4; i++) if (b.taps[i] !== W.taps[i]) { if (b.taps[i] > W.taps[i]) event('bead', { how: 'card', card: CARDS[i - 1] }); W.taps[i] = b.taps[i]; }
  }
  function faceNow() { var T = root.__TS2, V = T && T.V, i = V ? Math.max(0, Math.min(3, Math.round(V.to))) : 0; return i === 0 ? (V && V.bz && V.bz.on ? 'pillars' : 'chart') : CARDS[i - 1]; }
  function wire() { // what cannot be read off the page's state: a picture made (it appears under the buttons), and the share sheet asked for
    var by = function (id) { return document.getElementById(id); }, kind = 'png', box = by('preview');
    if (by('savePng')) by('savePng').addEventListener('click', function () { kind = 'png'; });
    if (by('saveGif')) by('saveGif').addEventListener('click', function () { kind = 'gif'; });
    if (by('shareBtn')) by('shareBtn').addEventListener('click', function () { event('picture', { how: 'share', face: faceNow() }); });
    if (box && root.MutationObserver) new root.MutationObserver(function (list) { try { for (var i = 0; i < list.length; i++) if (list[i].addedNodes && list[i].addedNodes.length) { event('picture', { how: kind, face: faceNow() }); return; } } catch (e) { /* no matter */ } }).observe(box, { childList: true });
  }

  /* ---------- the notice: in this copy only, where the settings are and where the birthday is typed, and only while something is sent ---------- */
  var NOTE = [['This demo keeps a record of how it is used: what you open and choose, and rough details such as your sun sign and age range. No name, no exact birthday. The record is kept with {S}, which also sees your IP address and roughly where you are. It is only used to improve this.',
    '这个试用版会记录大家怎么用它：点开了什么、选了什么，还有星座、年龄段这类大概的信息。不记名字，不记具体生日。记录存在 {S}，那边还会看到 IP 和大概所在的城市。只用来改进。'],
  ['This demo keeps a record of how it is used: what you open and choose, and what you fill in here, your birthday included. No name. The record is kept with {S}, which also sees your IP address and roughly where you are. It is only used to improve this.',
    '这个试用版会记录大家怎么用它：点开了什么、选了什么，还有你在这里填的内容，包括生日。不记名字。记录存在 {S}，那边还会看到 IP 和大概所在的城市。只用来改进。']];
  function notice() {
    try {
      var T = root.__TS2, lang = T && T.S ? T.S.lang : 'both', zh = lang === 'en' ? 0 : lang === 'zh' ? 1 : (/^zh/i.test((root.navigator || {}).language || '') ? 1 : 0), ad = ADAPTERS[cfg.service]; // one language, chosen as the page chooses for its sheets
      var text = SEND && !dead && ad ? NOTE[cfg.birth ? 1 : 0][zh].replace('{S}', ad.name) : '', kept = document.querySelector('#sheetMe [data-i="meNote"]');
      [['logNoteSet', 'setTitle'], ['logNoteMe', 'meTitle']].forEach(function (a) {
        var el = document.getElementById(a[0]), after = document.getElementById(a[1]);
        if (!el && text && after && after.parentNode) { el = document.createElement('p'); el.id = a[0]; el.className = 'small'; after.parentNode.insertBefore(el, a[0] === 'logNoteMe' && kept ? kept.nextSibling : after.nextSibling); }
        if (el) { el.textContent = text; el.hidden = !text; }
      });
      if (kept) kept.hidden = !!(text && cfg.birth); // with the switch on, the page's own line there ("it stays on this device") would no longer be true
    } catch (e) { /* the notice is words on a sheet: the page goes on without it */ }
  }

  /* ---------- keeping and sending: only when nothing is moving, or when the page is put away ---------- */
  function keep() { if (!dirty) return; dirty = false; write('localStorage', WHO_KEY, who); write('sessionStorage', SESS_KEY, sess); write('localStorage', RING_KEY, ring.map(function (e) { return { t: e.t, n: e.n, p: e.p, v: e.v, i: e.i, s: e.s }; })); }
  function post(url, text, type, beacon, done) {
    var n = root.navigator || {};
    try {
      if (beacon && n.sendBeacon && n.sendBeacon(url, new Blob([text], { type: type }))) return done(true, 0);
      if (typeof root.fetch === 'function') { root.fetch(url, { method: 'POST', body: text, headers: { 'Content-Type': type }, keepalive: true, credentials: 'omit', mode: 'cors', cache: 'no-store' }).then(function (r) { done(r.status >= 200 && r.status < 300, r.status); }, function () { done(false, 0); }); return; }
      if (n.sendBeacon) return done(!!n.sendBeacon(url, new Blob([text], { type: type })), 0);
    } catch (e) { /* falls through */ }
    done(false, 0);
  }
  function send(leaving) {
    if (!SEND || dead || !out.length || (flying && !leaving) || (!leaving && Date.now() < retryAt)) return;
    var ad = ADAPTERS[cfg.service], list = out.filter(function (e) { return !e.f; }).slice(0, 40), text; if (!list.length) return;
    try { text = JSON.stringify(ad.body(list, cfg, { id: who.id, now: Date.now(), url: location.origin + location.pathname, host: location.host, path: location.pathname })); } catch (e) { dead = true; return; }
    list.forEach(function (e) { e.f = 1; }); flying = true;
    post(ad.url(cfg), text, ad.type, leaving, function (ok, code) {
      flying = false; list.forEach(function (e) { e.f = 0; if (ok) e.s = 2; });
      if (ok) { out = out.filter(function (e) { return e.s !== 2; }); fails = 0; dirty = true; if (leaving && out.length) send(true); return; }
      if (code >= 400 && code < 500) { dead = true; out.forEach(function (e) { e.s = 3; }); out = []; dirty = true; notice(); return; } // the key or the address is refused: nothing more is tried from this page
      fails++; retryAt = Date.now() + Math.min(120000, 2000 * Math.pow(4, fails - 1)); if (fails > 5) { out.forEach(function (e) { e.s = 3; }); out = []; dirty = true; }
    });
  }
  function idle(f) { if (root.requestIdleCallback) root.requestIdleCallback(f, { timeout: 3000 }); else f(); }
  function tick() {
    try { watch(); faults = 0; } catch (e) { if (++faults > 25) { clearInterval(timer); timer = 0; } } // the page has changed under it: it stops looking rather than go on failing
    if ((dirty || (out.length && !flying && Date.now() >= retryAt)) && !busy()) idle(function () { try { if (!busy()) { keep(); send(false); } } catch (e) { /* no matter */ } });
  }
  function leave() { try { if (opened) watch(); } catch (e) { /* no matter */ } try { keep(); send(true); keep(); } catch (e) { /* no matter */ } }
  function fault(kind, x, file, line, col) { // an error the page did not catch: what sort, and where in this build; never its words
    try {
      var here = location.href.split('#')[0].split('?')[0], src = !file || String(file).split('#')[0].split('?')[0] === here ? 'page' : hostOf(file) || 'page', key = [kind, typeOf(x), src, line | 0, col | 0].join(':');
      if (errs >= 8 || key === lastErr) return; errs++; lastErr = key; event('error', { kind: kind, type: typeOf(x), src: src, line: line | 0, col: col | 0 });
    } catch (e) { /* no matter */ }
  }
  function start() {
    if (started || typeof document === 'undefined' || !root.addEventListener) return; started = true; bootAt = Date.now();
    var old = read('localStorage', RING_KEY); ring = Array.isArray(old) ? old.filter(function (e) { return e && typeof e.n === 'string' && typeof e.t === 'number'; }).slice(-RING) : [];
    ring.forEach(function (e) { if (e.s === 1) e.s = 3; }); // what was still waiting when the page was last closed did not go
    who = read('localStorage', WHO_KEY); sess = read('sessionStorage', SESS_KEY); firstLoad = begin(false); keep(); // the page is still coming up and nothing moves yet: who this is and which visit are stored at once
    root.addEventListener('error', function (e) { if (e && (e.message !== undefined || e.error)) fault('error', e.error || e.message, e.filename, e.lineno, e.colno); });
    root.addEventListener('unhandledrejection', function (e) { var r = e && e.reason, m = /:(\d+):(\d+)\)?\s*(\n|$)/.exec(r && r.stack ? String(r.stack).split('\n').slice(0, 3).join('\n') : ''); fault('promise', r, '', m ? +m[1] : 0, m ? +m[2] : 0); });
    document.addEventListener('pointerdown', function () { down = true; }, { capture: true, passive: true });
    ['pointerup', 'pointercancel'].forEach(function (k) { document.addEventListener(k, function () { down = false; }, { capture: true, passive: true }); });
    document.addEventListener('visibilitychange', function () { try { if (document.hidden) leave(); else if (opened && sess && Date.now() - sess.last > GAP) { begin(true); openNow('back'); } } catch (e) { /* no matter */ } });
    root.addEventListener('pagehide', leave);
    timer = setInterval(tick, 200);
  }
  function dump(n) { // the device's own record, for the console: TSLog.dump() or TSLog.dump(20)
    var list = ring.slice(n > 0 ? -n : 0).map(function (e) { return { time: new Date(e.t).toLocaleString(), visit: e.v, event: e.n, fields: JSON.stringify(e.p), sent: e.s === 2 ? 'yes' : e.s === 1 ? 'waiting' : e.s === 3 ? 'did not go' : 'kept here only' }; });
    try { if (root.console && root.console.table) root.console.table(list); } catch (e) { /* no matter */ }
    return list;
  }

  var api = { event: event, configure: configure, status: status, dump: dump, ring: function () { return ring.map(function (e) { return { t: e.t, n: e.n, p: e.p, v: e.v, i: e.i, s: e.s }; }); }, flush: function () { leave(); return status(); },
    adapters: ADAPTERS, SCHEMA: SCHEMA, clean: clean, coarse: coarse, sigOf: sigOf, ageBand: ageBand, navOf: navOf, uaOf: uaOf, hostOf: hostOf, typeOf: typeOf, uuid4: uuid4, uuid7: uuid7, visitStep: visitStep, ringPush: ringPush, items: items, GAP: GAP, RING: RING };
  Object.defineProperty(api, 'visitor', { get: function () { return who ? who.id : ''; } });
  Object.defineProperty(api, 'session', { get: function () { return sess ? sess.sid : ''; } });
  Object.defineProperty(api, 'visit', { get: function () { return sess ? sess.n : 0; } });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else { root.TSLog = api; if (BUILD) { configure(BUILD); if (SEND) start(); } } // no settings, or no key the service would take: it does nothing at all
})(typeof window !== 'undefined' ? window : this);
