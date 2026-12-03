/* Today's Sign: a row of four cards, and the light that moves over them. Canvas 2D.
   The cards are one painting (see paint.js and card.js). They stand in a row and one is in front: the chart first,
   then where to go, what to eat, what to drink. Those three lie face down until the mood is given, and each turns
   over the first time it is brought forward. On the chart the Sun and the Moon ride the painted ring where they
   really are, and a bar of light crosses the gold leaf. Pulled up from the bottom, the hour can be turned, and the
   Sun or the Moon rises there at its real height. Nothing here keeps time of its own: every frame is drawn from the
   state it is handed.

   What moves, moves one way. A thing is not put together in front of the eye: there is a short gathering (a card turns
   edge-on, a finger rests, the room darkens), a peak of light a frame or two long, and when it clears the thing is
   already there, a little too large and too bright, and settles for a long half second. What stands off a card lands
   after it, one piece at a time. Light is added, never painted over. See: a card turned up by light; under the leaf;
   the mood given. */
(function (root) {
  'use strict';
  var E = root.TSEngine, G = root.TSGlass, P = root.TSPaint, K = root.TSCard, PI = Math.PI, TAU = PI * 2, W = 280, H = 492; // W, H: the measure the sky's old light position is given in
  var SERIF = '"Cormorant Garamond","Noto Serif SC","Songti SC",serif'; // Chinese falls through to Noto Serif SC; Latin runs set in Cormorant
  var CAPS = '"Cinzel","Noto Serif SC","Songti SC",serif';
  var SANS = '"Instrument Sans","Noto Sans SC","PingFang SC",system-ui,sans-serif';
  var IVORY = [246, 239, 220], GILT = [232, 196, 122], INK = [6, 8, 12], KIND = ['go', 'eat', 'drink'];
  var LIGHT = { wood: [150, 240, 180], fire: [255, 150, 120], earth: [255, 212, 130], metal: [226, 232, 255], water: [140, 190, 255], none: [255, 226, 160] };

  /* ---------- small helpers ---------- */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function rad(d) { return d * PI / 180; }
  function mix(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function rgb(c, al) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (al === undefined ? 1 : Math.round(clamp(al, 0, 1) * 1000) / 1000) + ')'; }
  function isZh(str) { return /[㐀-鿿]/.test(str); }
  function canvasOf(w, h) { var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; }
  function rnd1(i, s) { var x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x); }
  function poly(ctx, p) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); }
  function easeOut(p) { return 1 - Math.pow(1 - clamp(p, 0, 1), 3); }

  /* ---------- where the Sun and Moon are ---------- */
  // No location permission is asked for: a time zone's main city stands in for the place.
  var ZONES = {
    'America/New_York': [40.7, -74.0], 'America/Chicago': [41.9, -87.6], 'America/Denver': [39.7, -105.0], 'America/Phoenix': [33.4, -112.1],
    'America/Los_Angeles': [34.1, -118.2], 'America/Anchorage': [61.2, -149.9], 'Pacific/Honolulu': [21.3, -157.9], 'America/Toronto': [43.7, -79.4],
    'America/Vancouver': [49.3, -123.1], 'America/Mexico_City': [19.4, -99.1], 'America/Sao_Paulo': [-23.5, -46.6], 'America/Argentina/Buenos_Aires': [-34.6, -58.4],
    'Europe/London': [51.5, -0.1], 'Europe/Dublin': [53.3, -6.3], 'Europe/Paris': [48.9, 2.3], 'Europe/Berlin': [52.5, 13.4], 'Europe/Madrid': [40.4, -3.7],
    'Europe/Rome': [41.9, 12.5], 'Europe/Amsterdam': [52.4, 4.9], 'Europe/Zurich': [47.4, 8.5], 'Europe/Stockholm': [59.3, 18.1], 'Europe/Athens': [38.0, 23.7],
    'Europe/Istanbul': [41.0, 29.0], 'Europe/Moscow': [55.8, 37.6], 'Africa/Cairo': [30.0, 31.2], 'Africa/Johannesburg': [-26.2, 28.0], 'Africa/Lagos': [6.5, 3.4],
    'Asia/Dubai': [25.2, 55.3], 'Asia/Kolkata': [28.6, 77.2], 'Asia/Bangkok': [13.8, 100.5], 'Asia/Singapore': [1.35, 103.8], 'Asia/Hong_Kong': [22.3, 114.2],
    'Asia/Shanghai': [31.2, 121.5], 'Asia/Taipei': [25.0, 121.5], 'Asia/Seoul': [37.6, 127.0], 'Asia/Tokyo': [35.7, 139.7], 'Australia/Perth': [-31.9, 115.9],
    'Australia/Sydney': [-33.9, 151.2], 'Australia/Melbourne': [-37.8, 145.0], 'Pacific/Auckland': [-36.8, 174.8]
  };
  function geo() {
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
    var g = ZONES[tz];
    if (g) return { lat: g[0], lon: g[1], tz: tz, known: true };
    var south = /^(Australia|Pacific\/Auckland|Africa\/(Johannesburg|Maputo|Harare)|America\/(Sao_Paulo|Santiago|Argentina|Lima|Montevideo))/.test(tz);
    return { lat: south ? -30 : 38, lon: -new Date().getTimezoneOffset() / 4, tz: tz, known: false };
  }
  // Height above the horizon and hour angle of the Sun and the Moon (the Moon taken as lying on the ecliptic: good to a few degrees).
  function sky(date, g) {
    var jd = date.getTime() / 86400000 + 2440587.5, eps = rad(23.44), la = rad(g.lat), lst = rad(E.mod(280.46061837 + 360.98564736629 * (jd - 2451545), 360) + g.lon);
    var body = function (lonDeg) {
      var l = rad(lonDeg), ra = Math.atan2(Math.cos(eps) * Math.sin(l), Math.cos(l)), dec = Math.asin(Math.sin(eps) * Math.sin(l)), ha = lst - ra;
      ha = Math.atan2(Math.sin(ha), Math.cos(ha));
      return { alt: Math.asin(clamp(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha), -1, 1)) * 180 / PI, ha: ha, top: Math.max(8, 90 - Math.abs(g.lat - dec * 180 / PI)) };
    };
    var sl = E.sunLon(jd), ml = E.moonLon(jd), sun = body(sl), moon = body(ml), el = E.mod(ml - sl, 360), k = (1 - Math.cos(rad(el))) / 2, south = g.lat < 0;
    var day = smooth(-7, 5, sun.alt), up = smooth(-3, 9, moon.alt) * (0.3 + 0.7 * k), b = day > 0.5 ? sun : moon, side = south ? -1 : 1;
    return { sun: sun, moon: moon, sunLon: sl, moonLon: ml, k: k, waxing: el < 180, elong: el, south: south, day: day, cool: 0.7 * (1 - day), warm: day * (1 - smooth(2, 14, sun.alt)), light: lerp(0.8 + 0.1 * up, 1, day),
      isDay: day > 0.5, lum: { x: W / 2 + side * 0.44 * W * clamp(Math.sin(b.ha), -1, 1), y: H * (0.86 - 0.66 * clamp(b.alt / b.top, 0, 1)), i: day > 0.5 ? day : up * 0.85 * (1 - day), up: b.alt > -1 } };
  }
  function moonPhase(date) { var jd = date.getTime() / 86400000 + 2440587.5, el = E.mod(E.moonLon(jd) - E.sunLon(jd), 360); return { elong: el, k: (1 - Math.cos(rad(el))) / 2, waxing: el < 180 }; }

  /* ---------- words ---------- */
  function txt(ctx, str, x, y, o) {
    ctx.font = o.font; ctx.fillStyle = o.color; ctx.textAlign = o.align || 'center'; ctx.textBaseline = o.base || 'alphabetic';
    if (!o.sp) { ctx.fillText(str, x, y); return ctx.measureText(str).width; }
    var chars = Array.from(str), sum = 0, i, ws = chars.map(function (ch) { var w = ctx.measureText(ch).width; sum += w; return w; });
    sum += o.sp * (chars.length - 1);
    var px = o.align === 'left' ? x : o.align === 'right' ? x - sum : x - sum / 2; ctx.textAlign = 'left';
    for (i = 0; i < chars.length; i++) { ctx.fillText(chars[i], px, y); px += ws[i] + o.sp; }
    return sum;
  }
  function fit(ctx, str, weight, family, max, min, width, sp) {
    var sz = max, n = Array.from(str).length - 1;
    for (; sz > min; sz -= 0.5) { ctx.font = weight + ' ' + sz + 'px ' + family; if (ctx.measureText(str).width + (sp || 0) * n <= width) break; }
    return sz;
  }
  function wrap(ctx, str, width, maxLines) {
    var toks = String(str).match(/[\w’'\-.,:;!?%+]+\s*|[^\w\s]\s*|\s+/g) || [], lines = [], cur = '', i;
    for (i = 0; i < toks.length; i++) {
      var next = cur + toks[i];
      if (cur && ctx.measureText(next.replace(/\s+$/, '')).width > width && !/^[，。、；：！？）》」』”’·]/.test(toks[i])) { lines.push(cur.replace(/\s+$/, '')); cur = toks[i]; }
      else cur = next;
    }
    if (cur.replace(/\s+$/, '')) lines.push(cur.replace(/\s+$/, ''));
    if (maxLines && lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1] = lines[maxLines - 1].replace(/.$/, '…'); }
    return lines;
  }
  // Same number of lines, but of even length: no single word or character left alone on the last one.
  function wrapEven(ctx, str, width, maxLines) {
    var lines = wrap(ctx, str, width, maxLines), n = lines.length, lo = width * 0.45, hi = width, i;
    if (n < 2 || /…$/.test(lines[n - 1])) return lines;
    for (i = 0; i < 7; i++) { var mid = (lo + hi) / 2, t = wrap(ctx, str, mid, 0); if (t.length <= n) { lines = t; hi = mid; } else lo = mid; }
    return lines;
  }
  function capsFont(str, c, zhSize, enSize, weight) { return (weight || '600') + ' ' + (isZh(str) ? zhSize : enSize) * c + 'px ' + CAPS; }

  /* ---------- layout ---------- */
  // u scales the words. A card is two wide by three high; s takes the painting's own measure (880 wide) to the screen.
  function layout(w, h, capUnits) {
    var u = clamp(Math.min(w / 390, h / 760), 0.78, 1.25), top = 58 * u, cap = (capUnits || 178) * u, foot = 40 * u, gap = 40 * u;
    var room = h - top - cap - foot - gap, ch = Math.max(150 * u, Math.min(room, (w - 56 * u) * 1.5)), cw = ch / 1.5, cy = top + Math.max(0, (room - ch) * 0.4);
    return { w: w, h: h, u: u, cx: w / 2, cardW: cw, cardH: ch, cardX: w / 2 - cw / 2, cardY: cy, winW: cw, s: cw / K.W, step: cw * 0.95, pageY: cy + ch + 19 * u, capTop: cy + ch + gap, capH: cap, fg: rgb(IVORY) };
  }
  var ARC = 0.115; // the angle from one card to the next
  function slot(L, st, i) { // where card i lies: the row is an arc turning about a point far below; the one in front is upright and full size, its neighbours lean away, lower and smaller
    var d = i - st.pos, ad = Math.abs(d), th = clamp(d, -2.4, 2.4) * ARC, Rp = L.step / Math.sin(ARC), f = 1 - 0.1 * Math.min(1, ad), x = L.cx + Rp * Math.sin(th), yc = L.cardY + L.cardH / 2 + Rp * (1 - Math.cos(th));
    return { x: x - L.cardW * f / 2, y: yc - L.cardH * f / 2, w: L.cardW * f, h: L.cardH * f, f: f, d: d, dim: Math.min(1, ad), rot: th };
  }

  /* ---------- the room: the same painting, far out of focus ---------- */
  var BLUR = {}, SHADOW = null;
  function blurOf(st) {
    var id = st.ground + '|' + (st.look || ''); if (BLUR[id]) return BLUR[id];
    var a = canvasOf(26, 39), g = a.getContext('2d'); g.drawImage(P.plate(st.ground, st.look), 0, 0, 26, 39);
    var b = canvasOf(208, 312), q = b.getContext('2d'); q.imageSmoothingEnabled = true; q.imageSmoothingQuality = 'high'; q.drawImage(a, 0, 0, 208, 312);
    BLUR[id] = b; return b;
  }
  function room(ctx, L, st) {
    ctx.fillStyle = '#06080C'; ctx.fillRect(0, 0, L.w, L.h);
    if (P.isReady()) { var b = blurOf(st), sc = Math.max(L.w / 208, L.h / 312) * 1.1, bw = 208 * sc, bh = 312 * sc; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; ctx.globalAlpha = 0.5; ctx.drawImage(b, (L.w - bw) / 2, (L.h - bh) / 2, bw, bh); ctx.globalAlpha = 1; }
    var my = L.cardY + L.cardH * 0.5, vg = ctx.createRadialGradient(L.cx, my, L.cardH * 0.2, L.cx, my, Math.max(L.w, L.h) * 0.85); vg.addColorStop(0, 'rgba(4,6,10,0.3)'); vg.addColorStop(1, 'rgba(4,6,10,0.92)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, L.w, L.h);
    var lg = ctx.createLinearGradient(0, L.capTop - 40 * L.u, 0, L.capTop + 60 * L.u); lg.addColorStop(0, 'rgba(4,6,10,0)'); lg.addColorStop(1, 'rgba(4,6,10,0.55)'); ctx.fillStyle = lg; ctx.fillRect(0, L.capTop - 40 * L.u, L.w, L.h);
  }
  function shadowSprite() { // one soft shadow, stretched under every card
    if (SHADOW) return SHADOW;
    var c = canvasOf(160, 220), g = c.getContext('2d'); g.shadowColor = 'rgba(0,0,0,0.95)'; g.shadowBlur = 24; g.fillStyle = '#000';
    g.beginPath(); g.moveTo(38, 30); g.arcTo(130, 30, 130, 190, 8); g.arcTo(130, 190, 30, 190, 8); g.arcTo(30, 190, 30, 30, 8); g.arcTo(30, 30, 130, 30, 8); g.closePath(); g.fill();
    SHADOW = c; return c;
  }
  // Dust in the air, and a few four-pointed stars: the only things in the room that drift.
  function motes(ctx, L, st, a) {
    if (a <= 0.02 || st.reduced) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 30; i++) {
      var p = E.mod(st.t * (0.012 + 0.02 * rnd1(i, 1)) + rnd1(i, 2), 1), x = L.cx + (rnd1(i, 3) - 0.5) * Math.min(L.w, L.cardW * 2.4) + Math.sin(st.t * 0.3 + i) * 8 * L.u, y = L.cardY + L.cardH * 1.12 - p * L.cardH * 1.2;
      var r = (0.5 + 1.1 * rnd1(i, 4)) * L.u, al = Math.sin(PI * p) * (0.2 + 0.5 * Math.abs(Math.sin(st.t * (0.6 + rnd1(i, 5)) + i))) * a, c = i % 4 ? GILT : LIGHT[st.accent] || GILT;
      ctx.fillStyle = rgb(c, al * 0.8);
      if (i % 6 === 0) { poly(ctx, G.star4(x, y, r * 3.4, 0.22)); ctx.fill(); } else { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
    }
    ctx.restore();
  }

  /* ---------- the gold leaf, catching light ---------- */
  var MASK = {}, SHEEN = {}, SPARK = {}, sheenAt = {};
  function maskOf(kind, st) { // where the gold is on a card of this look; on a picture card the inside of the wheel and the words are left out
    var id = kind + '|' + P.lookOf(st.look); if (MASK[id]) return MASK[id];
    var m = P.goldMask(st.look, st.ground); if (kind === 'chart') return (MASK[id] = m);
    var c = canvasOf(m.width, m.height), g = c.getContext('2d', { willReadFrequently: true }), k = m.width / K.W; g.drawImage(m, 0, 0);
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(K.CX * k, K.CY * k, (K.RIN + 3) * k, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0.505 * K.W * k, 1.368 * K.W * k, 0.2 * K.W * k, 0.03 * K.W * k, 0, 0, TAU); g.fill();
    return (MASK[id] = c);
  }
  function sheenOf(kind, ph, st) { // a bar of light lying across the card, kept only where there is gold
    var id = kind + '|' + P.lookOf(st.look), key = Math.round(ph * 400); if (sheenAt[id] === key && SHEEN[id]) return SHEEN[id]; sheenAt[id] = key;
    var m = maskOf(kind, st), c = SHEEN[id] || (SHEEN[id] = canvasOf(m.width, m.height)), g = c.getContext('2d'), w = m.width, h = m.height, d = w + h, s = -0.3 * d + ph * 1.6 * d, bw = 0.26 * d;
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
    var lg = g.createLinearGradient((s - bw) / 2, (s - bw) / 2, (s + bw) / 2, (s + bw) / 2); lg.addColorStop(0, 'rgba(255,244,214,0)'); lg.addColorStop(0.5, 'rgba(255,246,222,0.95)'); lg.addColorStop(1, 'rgba(255,244,214,0)');
    g.fillStyle = lg; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0);
    return c;
  }
  function sparksOf(kind, st) { // a handful of points that lie on gold: where a glint may show
    var id = kind + '|' + P.lookOf(st.look); if (SPARK[id]) return SPARK[id];
    var m = maskOf(kind, st), pts = [], tries = 0, r = G.rng(11 + kind.length), d;
    try { d = m.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, m.width, m.height).data; } catch (e) { return (SPARK[id] = []); }
    while (pts.length < 40 && tries++ < 8000) { var x = Math.floor(r() * m.width), y = Math.floor(r() * m.height); if (d[(y * m.width + x) * 4 + 3] > 200) pts.push([x * K.W / m.width, y * K.H / m.height]); }
    return (SPARK[id] = pts);
  }
  function glints(ctx, st, kind, a) {
    if (a <= 0.02 || st.reduced) return;
    var pts = sparksOf(kind, st); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < pts.length; i++) {
      var ph = E.mod(st.t * (0.07 + 0.06 * rnd1(i, 1)) + rnd1(i, 2), 1), b = Math.pow(Math.max(0, Math.sin(PI * ph)), 9) * a; if (b < 0.03) continue;
      var r = (9 + 13 * rnd1(i, 3)) * (0.5 + 0.5 * b), x = pts[i][0], y = pts[i][1];
      ctx.fillStyle = 'rgba(255,246,220,' + b * 0.9 + ')'; poly(ctx, G.star4(x, y, r, 0.16)); ctx.fill(); ctx.beginPath(); ctx.arc(x, y, r * 0.22, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- a card ---------- */
  // A face is cut at the painting's own size. What is laid on the screen each frame is a copy brought down once to the size it is shown at.
  function shownOf(face, px) {
    var w = Math.min(K.W, Math.max(64, Math.round(px))), d = face._shown; if (d && d.width === w) return d;
    if (w >= K.W) return face;
    var c = canvasOf(w, w * 1.5), g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(face, 0, 0, c.width, c.height); face._shown = c; return c;
  }
  function faceOf(st, i, front) {
    if (!P.isReady()) return null;
    if (!front) return K.back({ ground: st.ground });
    if (i === 0) return K.chart({ ground: st.ground, mood: st.look, planets: st.planets, date: st.date, fonts: !!st.fonts });
    var pk = st.picks && st.picks[i - 1], lb = st.labels && st.labels[i - 1] || ['', ''];
    if (!pk) return K.back({ ground: st.ground });
    return K.picture({ ground: st.ground, mood: st.look, accent: st.accent, today: st.todayEl, sky: st.aspect, id: pk.item.id, kind: KIND[i - 1], zh: lb[0], en: lb[1], fonts: !!st.fonts });
  }
  // A card is turned up by light: see flare() and card(). These are the moments, in seconds from when it begins to turn:
  // edge-on, the burst, lying open.
  var R_FLIP = 0.16, R_SLIT = 0.3, R_OPEN = 0.44;
  // A card does not always come the same way. Six ways (see "a card turned up by light"): for each, how long after the
  // peak the face takes to be whole, and how much it glares at first.
  var OPEN_T = [R_OPEN - R_SLIT, R_OPEN - R_SLIT, 0.4, 0.4, 0.62, 0], GLARE = [1, 1, 0.85, 0.7, 0.3, 1], GILD = { a: 0.5, d0: -40, dS: 120, d1: 1450 }; // GILD: the slant of the bar of light, and how far across the card it stands before, at the start of, and after its crossing
  function kindOf(st, i) { var k = st.reveals ? st.reveals[i] : 0; return k > 0 && k < 6 ? k : 0; }
  function origin(kind, i) { return kind === 4 ? [K.CX + (rnd1(i, 91) - 0.5) * K.RIN * 0.7, K.CY + (rnd1(i, 92) - 0.5) * K.RIN * 0.7] : [K.CX, K.CY]; } // where a card of this kind opens from, in the card's own measure
  function ease2(p) { p = clamp(p, 0, 1); return p * p * (3 - 2 * p); }
  function unease2(q) { q = clamp(q, 0, 1); return 0.5 - Math.sin(Math.asin(1 - 2 * q) / 3); }
  function easeIn(p) { p = clamp(p, 0, 1); return p * p * p; }
  function revealOf(st, i, intro) { // seconds since card i began to turn; null while it lies face down; large when long done
    if (st.still) return 99;
    if (i === 0) { if (st.reduced) return 99; var r = st.rebuilt; return Math.min(intro - 0.85, r === undefined || r === null ? 1e9 : st.t - r + R_SLIT); }
    if (!st.open) return null; var g = st.ign ? st.ign[i] : null; if (g === null || g === undefined) return 99; if (g > 1e8) return null; return st.reduced ? 99 : st.t - g;
  }
  // What is alive on the chart: the two signs the lights are in, the element of the day, a planet picked out, and the Sun and Moon on the rim.
  var WLIGHT = [[255, 150, 120], [170, 230, 160], [255, 232, 150], [140, 190, 255]];
  function chartLive(ctx, st, sk, lit, face) {
    var pulse = 0.5 + 0.5 * Math.sin(st.t * 1.7), ss = Math.floor(E.mod(st.sunLon, 360) / 30), ms = Math.floor(E.mod(st.moonLon, 360) / 30), c;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255,214,130,' + (0.1 + 0.05 * pulse) * lit + ')'; ctx.fill(K.signPath(ss));
    ctx.fillStyle = 'rgba(190,214,255,' + (0.12 + 0.05 * pulse) * lit + ')'; ctx.fill(K.signPath(ms));
    if (st.selSign >= 0) { ctx.fillStyle = 'rgba(255,236,180,0.2)'; ctx.fill(K.signPath(st.selSign)); }
    if (st.todayW >= 0) { c = K.CHARM[st.todayW]; var col = WLIGHT[st.todayW], gr = ctx.createRadialGradient(c.x, c.y, c.r * 0.5, c.x, c.y, c.r * 2.8); gr.addColorStop(0, rgb(col, (0.3 + 0.2 * pulse) * lit)); gr.addColorStop(1, rgb(col, 0)); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 2.8, 0, TAU); ctx.fill(); }
    ctx.restore();
    if (st.selSign >= 0) K.wire(ctx, K.signPath(st.selSign), 2.2, 1);
    if (st.selEl >= 0 && K.CHARM[st.selEl]) { c = K.CHARM[st.selEl]; K.wire(ctx, K.circle(c.x, c.y, c.r * (st.selEl === st.todayW ? 1.62 : 1.42)), 1.8, 1); }
    if (st.selPlanet >= 0 && face.spots && face.spots[st.selPlanet]) { c = face.spots[st.selPlanet]; var ln = st.lean || ZERO; K.wire(ctx, K.circle(c.x + ln[0] * 1.2 * K.U, c.y + ln[1] * 1.2 * K.U, K.MED * 1.3), 1.8, 1); var q = new Path2D(); q.moveTo(c.x, c.y); q.lineTo(K.CX + K.RCORE * Math.cos(c.a), K.CY + K.RCORE * Math.sin(c.a)); K.wire(ctx, q, 1.1, 0.9, true); }
    if (lit > 0.02) { ctx.save(); ctx.globalAlpha = lit; K.sunMark(ctx, st.sunLon, lit); K.moonMark(ctx, st.moonShow, sk.k, sk.waxing, lit); ctx.restore(); }
  }
  var ZERO = [0, 0];
  function backOut(t) { t = clamp(t, 0, 1); var c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function swing(st, j) { if (st.reduced || st.still) return 0; var k = st.kick, tau = k ? st.t - k.t : 99; return (k && tau >= 0 && tau < 7 ? k.a * Math.exp(-1.4 * tau) * Math.sin(5.6 * tau + j * 0.8) : 0) + 0.014 * Math.sin(st.t * 0.9 + j * 1.3); }
  function pulseOf(st, i) { var p = st.pulse; if (!p || p.win !== i) return 0; var tau = st.t - p.t; return tau < 0 || tau > 0.5 ? 0 : Math.sin(tau / 0.5 * PI); }
  function hung(ctx, st, h, j, drop, depth) { // a charm on its chain: it swings from where it is fixed, hangs true as the card leans, and at first is let down from behind the rim
    if (!h) return; var d = drop === undefined ? 1 : drop, ln = st.lean || ZERO, k = (depth || 0) * K.U; if (d <= 0) return;
    ctx.save(); if (d < 1) { ctx.beginPath(); ctx.rect(0, h.ay - 2, K.W, K.H); ctx.clip(); }
    ctx.translate(h.ax + ln[0] * k * 0.4, h.ay + ln[1] * k * 0.4 - (1 - d) * (h.len + 2.4 * h.r)); ctx.rotate(swing(st, j) * (d < 1 ? 0.3 : 1) + ln[0] * 0.016 * (depth || 0)); ctx.drawImage(h.img, -h.ox, -h.oy); ctx.restore();
  }
  function layer(ctx, st, s, depth, d) { // something that stands off the card: it settles a beat after the card does, and shifts as the card leans
    if (!s || d <= 0) return; var ln = st.lean || ZERO, sc = 1.14 - 0.14 * d, cx = s.x + s.w / 2, cy = s.y + s.h / 2;
    ctx.save(); ctx.globalAlpha = Math.min(1, d * 3); ctx.translate(cx + ln[0] * depth * K.U, cy + ln[1] * depth * K.U); ctx.scale(sc, sc); ctx.drawImage(s.img, -s.w / 2, -s.h / 2); ctx.restore();
  }
  function subject(ctx, st, s, i, q, live) { // the thing itself: it stands furthest off the card, drifts a little by itself, and settles when it is set down
    if (!s) return; var d = q === undefined ? 1 : q; if (d <= 0) return;
    var ln = st.lean || ZERO, sc = (1.16 - 0.16 * d) * (1 + pulseOf(st, i) * 0.05);
    ctx.save(); ctx.globalAlpha = Math.min(1, d * 3); ctx.translate(K.CX + ln[0] * 2.3 * K.U, K.CY + (Math.sin(st.t * 1.1 + i) * 0.32 * (live || 0) + ln[1] * 2.3) * K.U - (1 - d) * 8 * K.U); ctx.scale(sc, sc); ctx.drawImage(s.img, -s.w / 2, -s.h / 2); ctx.restore();
  }
  function ripple(ctx, st, i) { // gold rings going out from where the card was touched
    var p = st.pulse; if (!p || p.win !== i || st.reduced) return; var tau = (st.t - p.t) / 0.8, k; if (tau < 0 || tau > 1) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (k = 0; k < 2; k++) { var q = clamp(tau * 1.25 - k * 0.22, 0, 1); if (q <= 0 || q >= 1) continue; ctx.strokeStyle = rgb(GILT, 0.75 * (1 - q) * (1 - q)); ctx.lineWidth = (2.6 - 1.6 * q) * (k ? 0.6 : 1); ctx.beginPath(); ctx.arc(p.x, p.y, easeOut(q) * 15 * K.U, 0, TAU); ctx.stroke(); }
    for (k = 0; k < 8; k++) { var a = k * TAU / 8 + 0.4, r = easeOut(tau) * (9 + 5 * rnd1(k, 3)) * K.U; ctx.fillStyle = rgb(k % 2 ? GILT : [255, 246, 220], (1 - tau) * (1 - tau)); poly(ctx, G.star4(p.x + r * Math.cos(a), p.y + r * Math.sin(a), (1.2 - tau) * 1.3 * K.U, 0.2)); ctx.fill(); }
    ctx.restore();
  }

  /* ---------- a card turned up by light ---------- */
  // A card is not put together in front of the eye. Something gathers for a third of a second; the light peaks; and when it
  // clears the face is there, a little too large and too bright, settling. What stands off the card (the planets, the
  // dish, the charms) settles a beat later, and what is thrown off is gone within a second or so.
  // It does not always come the same way. The page deals these out so that no two cards of a deal come alike:
  //   0 door: it turns edge-on about its upright axis; the edge is a slit of light, and the face opens sideways out of it;
  //   1 lid:  the same about its level axis: a line of light across, opening like an eye;
  //   2 iris: a point of light at the middle of the wheel opens into a ring, and the face is what is inside the ring;
  //   3 gild: a bar of light crosses the card on the slant and leaves the face behind it;
  //   4 burn: the back burns away from near the middle, as the leaf does under a finger;
  //   5 rays: the back goes white behind a fan of rays, and the face is there when the eye recovers.
  function flare(ctx, L, sl, tau, col, kind, i) { // the light itself: what gathers, the peak, and its long fall
    if (tau < 0.02 || tau > R_SLIT + 0.95) return;
    var w = sl.w, h = sl.h, cx = sl.x + w / 2, cy = sl.y + h / 2, u = L.u, kk = w / K.W, b = tau - R_SLIT, g, n;
    var pk = b < -0.04 ? 0 : b < 0.05 ? smooth(-0.04, 0.05, b) : Math.pow(Math.max(0, 1 - (b - 0.05) / 0.8), 2.2);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    if (kind < 2) { // the edge of the card as a slit of light, upright or level
      var s = smooth(R_FLIP - 0.05, R_FLIP + 0.03, tau) * (1 - smooth(R_SLIT, R_SLIT + 0.16, tau));
      if (s > 0.01) {
        var grow = smooth(R_FLIP, R_SLIT, tau), hh = (kind ? w : h) * (0.52 + 0.3 * grow), ww = (1.4 + 3 * grow) * u;
        ctx.save(); ctx.translate(cx, cy); if (kind) ctx.rotate(PI / 2);
        g = ctx.createLinearGradient(0, -hh, 0, hh); g.addColorStop(0, 'rgba(255,236,190,0)'); g.addColorStop(0.2, rgb([255, 240, 200], s)); g.addColorStop(0.5, rgb([255, 255, 248], s)); g.addColorStop(0.8, rgb([255, 240, 200], s)); g.addColorStop(1, 'rgba(255,236,190,0)');
        ctx.fillStyle = g; ctx.fillRect(-ww / 2, -hh, ww, 2 * hh);
        ctx.scale(0.07 + 0.06 * grow, 1); g = ctx.createRadialGradient(0, 0, 0, 0, 0, hh); g.addColorStop(0, rgb(GILT, 0.9 * s)); g.addColorStop(1, rgb(GILT, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, hh, 0, TAU); ctx.fill(); ctx.restore();
      }
    }
    if (kind === 5) { // a fan of rays of uneven length, growing through the peak and turning a little as it goes
      var gr = easeOut(tau / (R_SLIT + 0.3)), fd = b < 0 ? smooth(0.03, 0.22, tau) : Math.pow(Math.max(0, 1 - b / 0.75), 1.5), rot = tau * 0.1;
      for (n = 0; n < 44 && fd > 0.01; n++) {
        var an = n * TAU / 44 + (rnd1(n, 71 + i) - 0.5) * 0.1 + rot, r0 = w * 0.08, r1 = w * (0.5 + 1.2 * rnd1(n, 72 + i)) * gr; if (r1 <= r0) continue;
        ctx.strokeStyle = rgb(n % 3 ? [255, 244, 214] : col, (0.3 + 0.55 * rnd1(n, 73)) * fd); ctx.lineWidth = Math.max(0.6, (0.6 + 1.6 * rnd1(n, 74)) * u); ctx.beginPath(); ctx.moveTo(cx + r0 * Math.cos(an), cy + r0 * Math.sin(an)); ctx.lineTo(cx + r1 * Math.cos(an), cy + r1 * Math.sin(an)); ctx.stroke();
      }
    }
    if (pk > 0.004 && kind !== 3) { // the peak: where the light is, and how large
      var fx = cx, fy = cy, big = 1, o;
      if (kind === 2 || kind === 4) { o = origin(kind, i); fx = sl.x + o[0] * kk; fy = sl.y + o[1] * kk; big = kind === 2 ? 0.8 : 0.5; }
      var R = w * (0.55 + 0.75 * easeOut(b / 0.5)) * big;
      g = ctx.createRadialGradient(fx, fy, 0, fx, fy, R); g.addColorStop(0, rgb([255, 252, 240], 0.95 * pk)); g.addColorStop(0.35, rgb([255, 226, 160], 0.55 * pk)); g.addColorStop(1, rgb(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, fy, R, 0, TAU); ctx.fill();
      if (kind < 2 || kind === 5) {
        ctx.save(); ctx.translate(cx, cy); ctx.scale(1, 0.028); g = ctx.createRadialGradient(0, 0, 0, 0, 0, L.w * 0.95); g.addColorStop(0, rgb([255, 250, 232], pk)); g.addColorStop(0.5, rgb([255, 226, 160], 0.5 * pk)); g.addColorStop(1, 'rgba(255,226,160,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, L.w * 0.95, 0, TAU); ctx.fill(); ctx.restore(); // the streak across
        ctx.save(); ctx.translate(cx, cy); ctx.scale(0.03, 1); g = ctx.createRadialGradient(0, 0, 0, 0, 0, h * 0.95); g.addColorStop(0, rgb([255, 250, 232], pk)); g.addColorStop(1, 'rgba(255,226,160,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, h * 0.95, 0, TAU); ctx.fill(); ctx.restore(); // and the beam up and down
        var rr = w * (0.5 + 0.6 * easeOut(b / 0.7)); // a ring with its colours pulled apart, as light through a lens
        [[255, 90, 90], [120, 255, 150], [110, 150, 255]].forEach(function (c, m) { ctx.strokeStyle = rgb(c, 0.3 * pk); ctx.lineWidth = 2.2 * u; ctx.beginPath(); ctx.arc(cx, cy, rr + m * 2.4 * u, 0, TAU); ctx.stroke(); });
      }
    }
    if (kind === 3 && b <= 0) { var ga0 = smooth(0.03, R_SLIT, tau), gd = GILD.d0 + (GILD.dS - GILD.d0) * easeOut(tau / R_SLIT), gx0 = sl.x + gd / (2 * Math.cos(GILD.a)) * kk, gy0 = sl.y + gd / (2 * Math.sin(GILD.a)) * kk; g = ctx.createRadialGradient(gx0, gy0, 0, gx0, gy0, w * 0.4); g.addColorStop(0, rgb([255, 250, 232], 0.7 * ga0)); g.addColorStop(0.4, rgb([255, 226, 160], 0.28 * ga0)); g.addColorStop(1, rgb(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(gx0, gy0, w * 0.4, 0, TAU); ctx.fill(); } // gild: light gathers in the corner the bar starts from
    if (kind === 3 && b > -0.02 && b < OPEN_T[3] + 0.3) { // gild: the light rides with the bar, a long streak lying along it
      var p = ease2(b / OPEN_T[3]), d = GILD.dS + (GILD.d1 - GILD.dS) * p, nx = Math.cos(GILD.a), ny = Math.sin(GILD.a), c0 = K.W / 2 * nx + K.H / 2 * ny, bx = sl.x + (K.W / 2 + nx * (d - c0)) * kk, by = sl.y + (K.H / 2 + ny * (d - c0)) * kk;
      var al = Math.pow(Math.max(0, Math.sin(PI * clamp(b / (OPEN_T[3] + 0.06), 0, 1))), 0.6);
      ctx.save(); ctx.translate(bx, by); ctx.rotate(GILD.a + PI / 2); ctx.scale(1, 0.022); g = ctx.createRadialGradient(0, 0, 0, 0, 0, L.w * 1.2); g.addColorStop(0, rgb([255, 252, 238], al)); g.addColorStop(0.5, rgb([255, 226, 160], 0.5 * al)); g.addColorStop(1, 'rgba(255,226,160,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, L.w * 1.2, 0, TAU); ctx.fill(); ctx.restore();
      g = ctx.createRadialGradient(bx, by, 0, bx, by, w * 0.5); g.addColorStop(0, rgb([255, 250, 232], 0.75 * al)); g.addColorStop(0.4, rgb([255, 226, 160], 0.3 * al)); g.addColorStop(1, rgb(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bx, by, w * 0.5, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function flourish(ctx, L, sl, b, i, col, kind) { // what is thrown off as the face comes up: each way of coming has its own
    if (b < 0 || b > 1.6) return; var w = sl.w, h = sl.h, cx = sl.x + w / 2, cy = sl.y + h / 2, u = L.u, kk = w / K.W, k, n;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    if (kind === 0 || kind === 5) for (k = 0; k < 3; k++) { // orbits: long thin ellipses that draw themselves and turn as they fade, a bead at the head of each
      var a = Math.pow(Math.max(0, 1 - b / (1.0 + 0.2 * k)), 2), rx = w * (0.72 + 0.26 * k) * (1 + 0.25 * easeOut(b / 1.2)), ry = rx * (0.22 + 0.1 * k), rot = (-0.5 + 0.55 * k) + (k % 2 ? -1 : 1) * b * 0.5, a0 = 2 + k * 1.9, a1 = a0 + Math.min(1, b / (0.22 + 0.06 * k)) * TAU;
      if (a < 0.01) continue; ctx.strokeStyle = rgb(k === 1 ? col : GILT, 0.8 * a); ctx.lineWidth = Math.max(0.6, (1.3 - 0.3 * k) * u); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot, a0, a1); ctx.stroke();
      ctx.fillStyle = rgb([255, 246, 220], a); ctx.beginPath(); ctx.arc(cx + rx * Math.cos(a1) * Math.cos(rot) - ry * Math.sin(a1) * Math.sin(rot), cy + rx * Math.cos(a1) * Math.sin(rot) + ry * Math.sin(a1) * Math.cos(rot), 1.8 * u, 0, TAU); ctx.fill();
    }
    if (kind === 0 || kind === 1) for (k = 0; k < 6; k++) { // constellations: a few stars joined by hair-lines, standing round the card
      var an = k * TAU / 6 + 0.5 + i, dist = w * (0.6 + 0.16 * rnd1(k, 2 + i)) + easeOut(b / 1.2) * 16 * u, ox = cx + dist * Math.cos(an), oy = cy + dist * 1.22 * Math.sin(an), al = smooth(0, 0.12, b - k * 0.03) * (1 - smooth(0.5, 1.0, b)), sz = (16 + 12 * rnd1(k, 5)) * u, pts = [];
      if (al < 0.01) continue; for (n = 0; n < 4 + (k % 2); n++) pts.push(ox + (rnd1(k * 7 + n, 1) - 0.5) * 2 * sz, oy + (rnd1(k * 7 + n, 2) - 0.5) * 1.4 * sz);
      ctx.strokeStyle = rgb([226, 232, 255], 0.5 * al); ctx.lineWidth = Math.max(0.5, 0.7 * u); ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); for (n = 2; n < pts.length; n += 2) ctx.lineTo(pts[n], pts[n + 1]); ctx.stroke();
      for (n = 0; n < pts.length; n += 2) { ctx.fillStyle = rgb([255, 250, 235], al); poly(ctx, G.star4(pts[n], pts[n + 1], (n ? 2.6 : 4.4) * u, 0.2)); ctx.fill(); }
    }
    if (kind === 1) for (k = 0; k < 30; k++) { // lid: stars falling in straight lines, each with a tail
      var ta = b - rnd1(k, 51 + i) * 0.35, lf = 0.5 + 0.4 * rnd1(k, 52); if (ta <= 0 || ta >= lf) continue;
      var sp = ta / lf, sxx = cx + (rnd1(k, 53 + i) - 0.5) * w * 1.5, syy = sl.y - 30 * u + rnd1(k, 54) * h * 0.55 + (360 + 420 * rnd1(k, 55)) * u * ta, len = (18 + 46 * rnd1(k, 56)) * u, sa = Math.sin(PI * sp);
      var lg = ctx.createLinearGradient(sxx, syy - len, sxx, syy); lg.addColorStop(0, 'rgba(255,240,200,0)'); lg.addColorStop(1, rgb([255, 246, 220], 0.8 * sa)); ctx.strokeStyle = lg; ctx.lineWidth = Math.max(0.6, (0.7 + 0.9 * rnd1(k, 57)) * u); ctx.beginPath(); ctx.moveTo(sxx, syy - len); ctx.lineTo(sxx, syy); ctx.stroke();
      ctx.fillStyle = rgb([255, 250, 235], sa); poly(ctx, G.star4(sxx, syy, (2.2 + 2.8 * rnd1(k, 58)) * u, 0.2)); ctx.fill();
    }
    if (kind === 2) { // iris: the ring goes on past the card, and others after it, fainter
      var io = origin(2, i), ix = sl.x + io[0] * kk, iy = sl.y + io[1] * kk;
      for (k = 0; k < 4; k++) {
        var ra = b - 0.16 - k * 0.1, rp = ra / 1.0; if (ra <= 0 || rp >= 1) continue; var rad = w * (0.45 + 1.05 * easeOut(rp)), rf = (1 - rp) * (1 - rp);
        ctx.strokeStyle = rgb(k % 2 ? col : GILT, (k ? 0.45 : 0.8) * rf); ctx.lineWidth = Math.max(0.5, (1.3 - 0.25 * k) * u); ctx.beginPath(); ctx.arc(ix, iy, rad, 0, TAU); ctx.stroke();
        if (!k) for (n = 0; n < 10; n++) { var ba = n * TAU / 10 + b * 0.9; ctx.fillStyle = rgb([255, 250, 235], rf); poly(ctx, G.star4(ix + rad * Math.cos(ba), iy + rad * Math.sin(ba), (n % 2 ? 2.4 : 4) * u, 0.2)); ctx.fill(); } // small lights riding the first ring
      }
    }
    if (kind === 3) { // gild: sparks struck off where the bar has just been, drifting back the way it came
      var gnx = Math.cos(GILD.a), gny = Math.sin(GILD.a);
      for (k = 0; k < 46; k++) {
        var hx = rnd1(k, 61 + i) * K.W, hy = rnd1(k, 62 + i) * K.H, ga = b - OPEN_T[3] * unease2(((hx * gnx + hy * gny) - GILD.dS) / (GILD.d1 - GILD.dS)), gl = 0.4 + 0.45 * rnd1(k, 63); if (ga <= 0 || ga >= gl) continue;
        var gp = ga / gl, gx = sl.x + (hx - gnx * (40 + 90 * rnd1(k, 64)) * ga + (rnd1(k, 65) - 0.5) * 60 * ga) * kk, gy = sl.y + (hy - gny * 40 * ga + 70 * ga * ga) * kk;
        ctx.fillStyle = rgb(k % 3 ? [255, 246, 220] : col, (1 - gp) * (0.5 + 0.5 * Math.abs(Math.sin(ga * 16 + k)))); poly(ctx, G.star4(gx, gy, (2 + 4.5 * rnd1(k, 66)) * u * (1 - 0.5 * gp), 0.18)); ctx.fill();
      }
    }
    if (kind === 5) for (k = 0; k < 16; k++) { // rays: small lights left hanging where the longest rays reached
      var tp = (b - 0.05 - rnd1(k, 81) * 0.25) / 0.8; if (tp <= 0 || tp >= 1) continue; var tn = k * TAU / 16 + rnd1(k, 82 + i), tr = w * (0.7 + 0.5 * rnd1(k, 83 + i));
      ctx.fillStyle = rgb([255, 250, 235], Math.sin(PI * tp) * (0.6 + 0.4 * Math.abs(Math.sin(b * 11 + k)))); poly(ctx, G.star4(cx + tr * Math.cos(tn), cy + tr * 1.15 * Math.sin(tn), (2.4 + 3.4 * rnd1(k, 84)) * u, 0.18)); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    if (kind === 0) for (k = 0; k < 16; k++) { // door: shards of leaf, turning over as they fly
      var p = b / (0.9 + 0.5 * rnd1(k, 3)); if (p >= 1) continue; var an2 = rnd1(k, 1) * TAU, q = easeOut(p), spd = w * (0.5 + 0.55 * rnd1(k, 2)), r = (3 + 5 * rnd1(k, 4)) * u;
      ctx.save(); ctx.globalAlpha = (1 - p) * (1 - p); ctx.translate(cx + Math.cos(an2) * (w * 0.3 + spd * q), cy + Math.sin(an2) * (w * 0.42 + spd * q) + 60 * u * p * p); ctx.rotate(rnd1(k, 5) * TAU + b * (3 + 5 * rnd1(k, 6)) * (k % 2 ? 1 : -1)); ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(b * 9 + k)));
      ctx.fillStyle = k % 3 ? '#E9BE6A' : '#FFF0C0'; ctx.beginPath(); for (var nv = 4 + k % 2, v = 0; v < nv; v++) { var va = v * TAU / nv + rnd1(k, 30 + v) * 0.8, vr = r * (0.55 + 0.45 * rnd1(k, 40 + v)); if (v) ctx.lineTo(vr * Math.cos(va), vr * Math.sin(va)); else ctx.moveTo(vr * Math.cos(va), vr * Math.sin(va)); } ctx.closePath(); ctx.fill(); ctx.restore(); // torn scraps, like the ones the leaf sheds when it burns
    }
    ctx.restore();
  }
  function gather(ctx, kind, tau, i) { // what shows on the back while the light is still gathering (iris, gild, burn, rays)
    var a = smooth(0.02, R_SLIT, tau), U = K.U, g, o; if (a <= 0) return;
    ctx.save(); ctx.clip(K.edgePath(0));
    if (kind === 5) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,244,214,' + 0.4 * easeIn(tau / R_SLIT) + ')'; ctx.fillRect(0, 0, K.W, K.H); } // it whitens, though never to a blank: the gold still shows at the peak
    else if (kind === 3) { // a line of light takes shape in the corner it will start from
      var nx = Math.cos(GILD.a), ny = Math.sin(GILD.a), d = GILD.d0 + (GILD.dS - GILD.d0) * easeOut(tau / R_SLIT); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,250,235,' + a + ')'; poly(ctx, G.star4(d / (2 * nx), d / (2 * ny), (5 + 13 * a) * U, 0.16)); ctx.fill(); // a glint where it stands
      ctx.translate(nx * d, ny * d); ctx.rotate(GILD.a);
      g = ctx.createLinearGradient(-16 * U, 0, 1.2 * U, 0); g.addColorStop(0, 'rgba(255,214,140,0)'); g.addColorStop(0.8, 'rgba(255,232,180,' + 0.55 * a + ')'); g.addColorStop(0.95, 'rgba(255,252,238,' + a + ')'); g.addColorStop(1, 'rgba(255,252,238,0)'); ctx.fillStyle = g; ctx.fillRect(-16 * U, -1800, 17.2 * U, 3600);
    } else { // a point of light where it will open
      o = origin(kind, i); var r = (4 + (kind === 2 ? 13 : 17) * a) * U;
      if (kind === 2) { ctx.fillStyle = 'rgba(4,6,10,' + 0.32 * a + ')'; ctx.fillRect(0, 0, K.W, K.H); }
      ctx.globalCompositeOperation = 'lighter'; g = ctx.createRadialGradient(o[0], o[1], 0, o[0], o[1], r); g.addColorStop(0, 'rgba(255,250,232,' + a + ')'); g.addColorStop(0.4, 'rgba(255,224,160,' + 0.5 * a + ')'); g.addColorStop(1, 'rgba(255,214,140,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o[0], o[1], r, 0, TAU); ctx.fill();
      if (kind === 2) { ctx.strokeStyle = 'rgba(255,236,190,' + 0.85 * a + ')'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(o[0], o[1], (3 + 9 * a) * U, 0, TAU); ctx.stroke(); ctx.strokeStyle = 'rgba(255,236,190,' + 0.4 * a + ')'; ctx.beginPath(); ctx.arc(o[0], o[1], (5 + 17 * a) * U, 0, TAU); ctx.stroke(); }
    }
    ctx.restore();
  }
  // Iris, gild and burn show both sides for a moment: the back still there, and the face wherever the light has been.
  function both(ctx, st, sk, i, o, kind, b) {
    var W = K.W, H = K.H, U = K.U, p = clamp(b / OPEN_T[kind], 0, 1), og = origin(kind, i), fa;
    inside(ctx, st, sk, i, { face: faceOf(st, i, false), up: false, tau: R_SLIT, b: -1, live: 0, near: o.near, lightUp: 0, dim: o.dim, turn: 0, deal: 1, sealed: false, px: o.px, openT: 0, glare: 0 });
    if (kind === 4) { // burn: the face is drawn on a sheet and kept only where the back has burned away
      dissolveField(RV, og[0], og[1]); dissolveAt(RV, 0.02 + 1.03 * Math.pow(p, 1.15));
      var bw = Math.max(64, Math.round(o.px)), bh = Math.ceil(bw * 1.5); if (!SHEET || SHEET.width !== bw || SHEET.height !== bh) SHEET = canvasOf(bw, bh);
      var g = SHEET.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, bw, bh); g.setTransform(bw / W, 0, 0, bw / W, 0, 0); g.save(); inside(g, st, sk, i, o); g.restore();
      g.globalCompositeOperation = 'destination-out'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low'; g.drawImage(RV.leaf, 0, 0, W, H); g.globalCompositeOperation = 'source-over';
      ctx.drawImage(SHEET, 0, 0, bw, bw * 1.5, 0, 0, W, H);
      ctx.save(); ctx.clip(K.edgePath(0)); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; ctx.globalAlpha = 0.75; ctx.drawImage(RV.glow, 0, 0, W, H); ctx.globalAlpha = 1; ctx.drawImage(RV.edge, 0, 0, W, H); ctx.restore();
      return;
    }
    var shape = new Path2D(), nx = Math.cos(GILD.a), ny = Math.sin(GILD.a), d = 0, rad = 0;
    if (kind === 2) { rad = 10 * U + (1 - (1 - p) * (1 - p)) * (Math.hypot(Math.max(og[0], W - og[0]), Math.max(og[1], H - og[1])) + 8 * U); shape.arc(og[0], og[1], rad, 0, TAU); }
    else { d = GILD.dS + (GILD.d1 - GILD.dS) * ease2(p); var tx = -ny, ty = nx, far = 2400; shape.moveTo(nx * d + tx * far, ny * d + ty * far); shape.lineTo(nx * d - tx * far, ny * d - ty * far); shape.lineTo(nx * (d - 3000) - tx * far, ny * (d - 3000) - ty * far); shape.lineTo(nx * (d - 3000) + tx * far, ny * (d - 3000) + ty * far); shape.closePath(); }
    ctx.save(); ctx.clip(shape); inside(ctx, st, sk, i, o); ctx.restore();
    ctx.save(); ctx.clip(K.edgePath(0)); ctx.globalCompositeOperation = 'lighter'; // and the edge of the light, where the two meet
    if (kind === 2) {
      fa = 1 - smooth(0.7, 1, p); ctx.strokeStyle = 'rgba(255,226,160,' + 0.3 * fa + ')'; ctx.lineWidth = 7 * U; ctx.beginPath(); ctx.arc(og[0], og[1], rad, 0, TAU); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,252,238,' + 0.95 * fa + ')'; ctx.lineWidth = 1.5 * U; ctx.stroke(); ctx.strokeStyle = 'rgba(255,236,190,' + 0.45 * fa + ')'; ctx.lineWidth = 0.6 * U; ctx.beginPath(); ctx.arc(og[0], og[1], Math.max(1, rad - 5 * U), 0, TAU); ctx.stroke();
    } else {
      ctx.translate(nx * d, ny * d); ctx.rotate(GILD.a); var lg = ctx.createLinearGradient(-32 * U, 0, 1.2 * U, 0); lg.addColorStop(0, 'rgba(255,214,140,0)'); lg.addColorStop(0.72, 'rgba(255,226,160,0.42)'); lg.addColorStop(0.96, 'rgba(255,252,238,0.98)'); lg.addColorStop(1, 'rgba(255,252,238,0)');
      ctx.fillStyle = lg; ctx.fillRect(-32 * U, -1800, 33.2 * U, 3600);
    }
    ctx.restore();
  }

  /* ---------- under the leaf: the embroidered pillars ---------- */
  // A long press on the chart lets the gold leaf go. It burns away from under the finger along a ragged, glowing edge,
  // and what the edge lets go of drifts off the card as gold dust and flakes of leaf. Under it is the cloth, and the
  // needle works the pillars onto it while one watches. Pressing again lays the leaf back.
  var BZW = null, BZS = null, BZU = null, PEEL_T = 1.6, PEEL_BACK = 0.8, PEEL_RUN = 1.4, HOLE = 0.05, FALL_T = PEEL_RUN + 2.3, NOISE = null, DM = { w: 220, h: 330, T: null, key: '' }, RV = { w: 220, h: 330, T: null, key: '' }; // DM: the leaf over the chart; RV: the back of a card that comes up by burning
  function dissolveField(F, x, y) { // for each small square of the card, when the fire gets there: first at the point given, then outward, and never along a straight line
    var w = F.w, h = F.h, i, j, key = Math.round(x) + '|' + Math.round(y);
    if (!NOISE) {
      var R = G.rng(17), n = new Float32Array(w * h), o, amp = 1, tot = 0;
      for (o = 0; o < 4; o++) {
        var cell = 56 / Math.pow(2.2, o), gw = Math.ceil(w / cell) + 2, gh = Math.ceil(h / cell) + 2, v = new Float32Array(gw * gh); for (i = 0; i < v.length; i++) v[i] = R();
        for (j = 0; j < h; j++) { var fy = j / cell, ky = Math.floor(fy), uy = fy - ky; uy = uy * uy * (3 - 2 * uy); for (i = 0; i < w; i++) { var fx = i / cell, kx = Math.floor(fx), ux = fx - kx; ux = ux * ux * (3 - 2 * ux); var a = v[ky * gw + kx], b = v[ky * gw + kx + 1], c = v[(ky + 1) * gw + kx], d = v[(ky + 1) * gw + kx + 1]; n[j * w + i] += (a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy) * amp; } }
        tot += amp; amp *= 0.55;
      }
      for (i = 0; i < n.length; i++) n[i] = n[i] / tot + (R() - 0.5) * 0.04;
      NOISE = n;
    }
    if (!F.T) { F.T = new Float32Array(w * h); F.leaf = canvasOf(w, h); F.edge = canvasOf(w, h); F.glow = canvasOf(w / 4, h / 4); F.li = F.leaf.getContext('2d').createImageData(w, h); F.ei = F.edge.getContext('2d').createImageData(w, h); for (i = 0; i < F.li.data.length; i++) F.li.data[i] = 255; }
    if (F.key !== key) {
      var px = x / K.W * w, py = y / K.H * h, far = Math.hypot(Math.max(px, w - px), Math.max(py, h - py)), mx = 0, T = F.T;
      for (j = 0; j < h; j++) for (i = 0; i < w; i++) { var r = Math.hypot(i - px, j - py) / far, t = 0.62 * r + 0.38 * NOISE[j * w + i] * smooth(0, 0.3, r); T[j * w + i] = t; if (t > mx) mx = t; }
      for (i = 0; i < T.length; i++) T[i] /= mx; F.key = key;
    }
  }
  function dissolveAt(F, q) { // what is left when the edge has reached q, and the edge itself, alight: white-hot where it burns, amber behind
    var T = F.T, Lf = F.li.data, Ed = F.ei.data, n = T.length, i, o;
    for (i = 0, o = 0; i < n; i++, o += 4) {
      var d = T[i] - q, e = d < -0.005 || d > 0.03 ? 0 : d < 0.004 ? (d + 0.005) / 0.009 : 1 - (d - 0.004) / 0.026;
      Lf[o + 3] = d <= 0 ? 0 : d >= 0.012 ? 255 : d / 0.012 * 255;
      Ed[o] = 255; Ed[o + 1] = 150 + 100 * e; Ed[o + 2] = 40 + 170 * e * e; Ed[o + 3] = 255 * e * Math.sqrt(e);
    }
    F.leaf.getContext('2d').putImageData(F.li, 0, 0); F.edge.getContext('2d').putImageData(F.ei, 0, 0);
    var g = F.glow.getContext('2d'); g.clearRect(0, 0, F.glow.width, F.glow.height); g.drawImage(F.edge, 0, 0, F.glow.width, F.glow.height); // the same edge, coarse: laid back large, it is the glow round it
  }
  function peelQ(kp) { return HOLE + (1.04 - HOLE) * Math.pow(clamp(kp / PEEL_RUN, 0, 1), 1.25); } // how far the edge has gone kp seconds after the leaf was let go
  function bornAt(T) { return T <= HOLE ? 0 : PEEL_RUN * Math.pow((T - HOLE) / (1.04 - HOLE), 0.8); } // and when it reaches a given place
  function bzPhase(st) { var a = st.bzAnim; if (!a || !st.bz || !root.TSBazi) return 0; if (a.on) return st.reduced || st.still || a.k > PEEL_T ? 2 : 1; return !st.reduced && !st.still && a.k < PEEL_BACK ? 1 : 0; } // 0: the chart; 1: between the two; 2: the cloth
  function holdMark(ctx, st) { // while a finger rests on the card: a ring closes round it and light is drawn in, wide enough to be seen past the finger
    var a = st.bzAnim; if (!a || !(a.hold > 0)) return; var h = a.hold, x = a.hx === undefined ? a.x : a.hx, y = a.hy === undefined ? a.y : a.hy, U = K.U, k; // where the finger is now, which is not where the leaf was last let go
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    var rg = ctx.createRadialGradient(x, y, 0, x, y, 20 * U); rg.addColorStop(0, 'rgba(255,236,190,' + 0.45 * h + ')'); rg.addColorStop(0.5, 'rgba(255,214,140,' + 0.16 * h + ')'); rg.addColorStop(1, 'rgba(255,214,140,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, 20 * U, 0, TAU); ctx.fill();
    for (k = 0; k < 18; k++) { var an = k * TAU / 18 + st.t * 0.7 + rnd1(k, 4), fr = E.mod(h * 1.3 + rnd1(k, 5), 1), r = (25 - 18 * fr) * U; ctx.fillStyle = 'rgba(255,240,200,' + 0.9 * h * Math.min(1, fr * 4) + ')'; ctx.beginPath(); ctx.arc(x + r * Math.cos(an), y + r * Math.sin(an), (1 + 2 * rnd1(k, 6)) * (0.6 + h), 0, TAU); ctx.fill(); } // motes drawn in to the finger
    ctx.strokeStyle = 'rgba(255,232,170,0.16)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, 13 * U, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,236,180,' + (0.4 + 0.6 * h) + ')'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(x, y, 13 * U, -PI / 2, -PI / 2 + h * TAU); ctx.stroke();
    ctx.restore();
  }
  function bazi(ctx, st, px, pre) { // pre: the leaf has not been let go yet, but a finger is on it (how long, 0 to 1): it begins to burn there
    var a = st.bzAnim, B = root.TSBazi, ph = pre ? 1 : bzPhase(st), W = K.W, H = K.H; if (!ph) return;
    var b = B.bake(st.bz), ks = pre ? -1 : a.on && !st.reduced && !st.still ? a.k - 0.7 : 99, heads = [];
    function under(c, w, h) { // the cloth, and as much of the stitching as the needle has done
      c.drawImage(shownOf(b.cloth, px), 0, 0, w, h);
      if (ks >= b.total + 0.15) c.drawImage(shownOf(b.stitch, px), 0, 0, w, h);
      else if (ks > 0) {
        if (!BZW || BZW.b !== b) BZW = new B.Work(b);
        heads = BZW.to(ks); var sw = Math.min(W, Math.max(64, Math.round(px))); if (!BZS || BZS.width !== sw) BZS = canvasOf(sw, sw * 1.5);
        var g = BZS.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, BZS.width, BZS.height); g.drawImage(shownOf(b.stitch, px), 0, 0, BZS.width, BZS.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(BZW.mask, 0, 0, BZS.width, BZS.height);
        c.drawImage(BZS, 0, 0, w, h);
      }
    }
    if (ph === 2) {
      under(ctx, W, H); heads.forEach(function (h) { B.needle(ctx, h[0], h[1], st.t); });
      if (st.selBz) { var z = st.selBz, zp = new Path2D(), r = Math.min(z.w, z.h) * 0.12; zp.moveTo(z.x + r, z.y); zp.arcTo(z.x + z.w, z.y, z.x + z.w, z.y + z.h, r); zp.arcTo(z.x + z.w, z.y + z.h, z.x, z.y + z.h, r); zp.arcTo(z.x, z.y + z.h, z.x, z.y, r); zp.arcTo(z.x, z.y, z.x + z.w, z.y, r); zp.closePath(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,230,160,0.12)'; ctx.fill(zp); ctx.restore(); K.wire(ctx, zp, 2.2, 1); }
      if (!st.reduced && !st.still && ks >= b.total) { var sp = E.mod(st.t, 7) / 2.6; if (sp < 1) { var d0 = (W + H) * (sp * 1.5 - 0.25), lg = ctx.createLinearGradient(d0 - 220, 0, d0 + 220, 440); lg.addColorStop(0, 'rgba(255,240,200,0)'); lg.addColorStop(0.5, 'rgba(255,240,200,0.09)'); lg.addColorStop(1, 'rgba(255,240,200,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H); ctx.restore(); } } // light moves over the silk now and then
      return;
    }
    var q = pre ? HOLE * Math.pow(pre, 1.6) : a.on ? peelQ(a.k) : -0.02 + 1.06 * Math.pow(clamp(1 - a.k / PEEL_BACK, 0, 1), 1.1); if (q <= 0) return;
    dissolveField(DM, a.x, a.y); dissolveAt(DM, q);
    var uw = Math.min(W, Math.max(64, Math.round(px))); if (!BZU || BZU.width !== uw) BZU = canvasOf(uw, uw * 1.5);
    var ug = BZU.getContext('2d'); ug.globalCompositeOperation = 'source-over'; ug.clearRect(0, 0, BZU.width, BZU.height); under(ug, BZU.width, BZU.height);
    ug.globalCompositeOperation = 'destination-out'; ug.imageSmoothingEnabled = true; ug.imageSmoothingQuality = 'low'; ug.drawImage(DM.leaf, 0, 0, BZU.width, BZU.height); // the cloth shows only where the leaf has gone
    ctx.drawImage(BZU, 0, 0, W, H);
    heads.forEach(function (h) { B.needle(ctx, h[0], h[1], st.t); });
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low'; ctx.globalAlpha = 0.75; ctx.drawImage(DM.glow, 0, 0, W, H); ctx.globalAlpha = 1; ctx.drawImage(DM.edge, 0, 0, W, H); ctx.restore(); // the edge burns
  }
  // What the burning edge lets go of: gold dust that rises, and flakes of leaf that turn over as they drift away. They are
  // not kept to the card: they leave it, over the room.
  function fall(ctx, sl, F, kp, born, ox, oy, count, seed) { // what the edge in field F has let go of, kp seconds after it began to burn from (ox, oy)
    var k = sl.w / K.W, W = K.W, H = K.H, gw = F.w, gh = F.h, T = F.T, n; if (!T) return;
    ctx.save(); ctx.translate(sl.x, sl.y); ctx.scale(k, k);
    for (n = 0; n < count; n++) {
      var i = n + seed, hx = rnd1(i, 11) * W, hy = rnd1(i, 12) * H, flake = n % 3 === 0, life = flake ? 1.5 + 0.8 * rnd1(i, 19) : 1.0 + 0.6 * rnd1(i, 19), age = kp - born(T[Math.min(gh - 1, Math.floor(hy / H * gh)) * gw + Math.min(gw - 1, Math.floor(hx / W * gw))]) - 0.02; if (age <= 0 || age >= life) continue;
      var u = age / life, dx = hx - ox, dy = hy - oy, dl = Math.hypot(dx, dy) || 1, sp = (80 + 190 * rnd1(i, 13)) * (flake ? 1.15 : 1), vx = dx / dl * 0.45 + 0.42, vy = dy / dl * 0.25 - 0.85;
      var x = hx + vx * sp * age + Math.sin(age * (3 + 3 * rnd1(i, 14)) + i) * 30 * u, y = hy + vy * sp * age + 120 * age * age * (flake ? 0.9 : 0.3), al = (u < 0.12 ? u / 0.12 : 1) * (1 - smooth(0.55, 1, u));
      if (flake) {
        var r = (9 + 17 * rnd1(i, 15)) * (1 - 0.25 * u), tw = Math.cos(age * (4 + 5 * rnd1(i, 16)) + i);
        ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y); ctx.rotate(rnd1(i, 17) * TAU + age * (1.2 + 2.6 * rnd1(i, 18)) * (i % 2 ? 1 : -1)); ctx.scale(1, Math.max(0.1, Math.abs(tw)));
        ctx.fillStyle = tw > 0 ? (i % 2 ? '#EBC873' : '#D8A94C') : '#96682A'; ctx.beginPath(); // a torn scrap of leaf: no two the same shape, gold on its face and dull behind
        for (var nv = 4 + i % 3, v = 0; v < nv; v++) { var va = v * TAU / nv + rnd1(i, 30 + v) * 0.8, vr = r * (0.5 + 0.5 * rnd1(i, 40 + v)); if (v) ctx.lineTo(vr * Math.cos(va), vr * 0.72 * Math.sin(va)); else ctx.moveTo(vr * Math.cos(va), vr * 0.72 * Math.sin(va)); }
        ctx.closePath(); ctx.fill();
        if (tw > 0.85) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,244,208,' + (tw - 0.85) * 3 + ')'; ctx.fill(); } // it flashes as it comes round to face the light
        ctx.restore();
      } else { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,226,150,' + al * (0.55 + 0.45 * Math.sin(age * 9 + i)) + ')'; ctx.beginPath(); ctx.arc(x, y, (1.6 + 3.4 * rnd1(i, 15)) * (1 - 0.5 * u), 0, TAU); ctx.fill(); ctx.restore(); }
    }
    ctx.restore();
  }
  function leafFall(ctx, L, sl, st) { var a = st.bzAnim; if (!a || !a.on || st.reduced || st.still || !st.bz || a.k > FALL_T) return; fall(ctx, sl, DM, a.k, bornAt, a.x, a.y, 300, 0); }
  function bornRv(T) { return OPEN_T[4] * Math.pow(clamp((T - 0.02) / 1.03, 0, 1), 1 / 1.15); } // when the fire of a card that comes up by burning reaches a place

  /* ---------- a card ---------- */
  // Everything on a card, drawn in the painting's own measure on g: the screen itself, or a sheet the card is drawn on
  // first when it leans (see card).
  function inside(g, st, sk, i, o) {
    var face = o.face, up = o.up, tau = o.tau, b = o.b, live = o.live, near = o.near, px = o.px, kind = i === 0 ? 'chart' : 'pic', ln = st.lean || ZERO, a = st.bzAnim;
    var made = up ? smooth(0.3, 0.8, b) : 0, bz = i === 0 && up ? bzPhase(st) : 0, pre = i === 0 && up && !bz && a && a.hold > 0 && !a.on && st.bz && root.TSBazi && !st.reduced ? a.hold : 0;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = st.still ? 'high' : 'low';
    g.drawImage(st.still ? face : shownOf(face, px), 0, 0, K.W, K.H);
    g.save(); g.clip(K.edgePath(0));
    if (up && bz < 2) { // what stands off the card lands after it, nearest last
      if (i === 0) { layer(g, st, face.medals, 1.2, backOut((b - 0.05) / 0.5)); K.chartCharms({ today: st.todayW, you: st.youW }).forEach(function (h, j) { hung(g, st, h, j, backOut((b - 0.14 - j * 0.07) / 0.5), 2); }); }
      else { subject(g, st, face.subject, i, backOut((b - 0.06) / 0.5), live); hung(g, st, face.charm, i, backOut((b - 0.16) / 0.5), 2); hung(g, st, face.sky, i + 4, backOut((b - 0.24) / 0.5), 2); }
    }
    if (up && b >= o.openT && bz < 2) {
      if (i === 0) chartLive(g, st, sk, o.lightUp * made, face);
      else if (st.selEl >= 0 && st.selEl === st.todayEl && near > 0.5) { var pe = face.pend === 2 ? K.PEND.el : K.PEND.one; K.wire(g, K.circle(pe.x, pe.y, pe.r * 1.42), 1.8, 1); }
      else if (st.selSky && face.sky && near > 0.5) { var ps = K.PEND.sky, pw = ps.dx + ps.r * 1.42, ph = ps.r * 1.42, pp = new Path2D(); pp.moveTo(ps.x - pw + ph, ps.y - ph); pp.arcTo(ps.x + pw, ps.y - ph, ps.x + pw, ps.y + ph, ph); pp.arcTo(ps.x + pw, ps.y + ph, ps.x - pw, ps.y + ph, ph); pp.arcTo(ps.x - pw, ps.y + ph, ps.x - pw, ps.y - ph, ph); pp.arcTo(ps.x - pw, ps.y - ph, ps.x + pw, ps.y - ph, ph); pp.closePath(); K.wire(g, pp, 1.8, 1); }
      if (near > 0.02 && !st.still && made > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5 * near * made; g.drawImage(sheenOf(kind, st.sheen === undefined ? 0.5 : st.sheen, st), 0, 0, K.W, K.H); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; glints(g, st, kind, near * made * (i === 0 ? o.lightUp : 1)); }
      if (ln[0] || ln[1]) { var hx = K.W * (0.5 - ln[0] * 0.36), hy = K.H * (0.45 - ln[1] * 0.32), hg = g.createRadialGradient(hx, hy, 0, hx, hy, K.W * 0.85); hg.addColorStop(0, 'rgba(255,244,214,' + 0.2 * Math.min(1, Math.hypot(ln[0], ln[1]) * 1.5) + ')'); hg.addColorStop(1, 'rgba(255,244,214,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = hg; g.fillRect(0, 0, K.W, K.H); g.globalCompositeOperation = 'source-over'; } // light lies on the side that is raised
    } else if (!up) {
      var pu = 0.5 + 0.5 * Math.sin(st.t * 1.6 + i), wait = o.sealed || (st.ign && st.ign[i] > 1e8) ? 1 : 0; // a card still face down breathes a little, to be turned
      if (wait && near > 0.02 && o.deal >= 1) { g.globalCompositeOperation = 'lighter'; var gw = g.createRadialGradient(K.W / 2, K.H / 2, 0, K.W / 2, K.H / 2, K.RIN * 1.1); gw.addColorStop(0, rgb(GILT, (0.2 + 0.2 * pu) * near)); gw.addColorStop(1, rgb(GILT, 0)); g.fillStyle = gw; g.fillRect(0, 0, K.W, K.H); g.globalCompositeOperation = 'source-over'; }
      if (tau !== null && tau > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,232,180,' + 0.45 * Math.min(1, tau / R_FLIP) + ')'; g.fillRect(0, 0, K.W, K.H); g.globalCompositeOperation = 'source-over'; } // its gold lights up as it starts to turn
    }
    if (i === 0 && up && b >= o.openT) { if (bz || pre) bazi(g, st, px, pre); holdMark(g, st); }
    if (up) ripple(g, st, i);
    if (up && b < 0.6) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,242,212,' + 0.88 * o.glare * (1 - easeOut(b / 0.55)) + ')'; g.fillRect(0, 0, K.W, K.H); g.globalCompositeOperation = 'source-over'; } // too bright at first, as the eye is after a flash
    var dark = 0.56 * o.dim + (up ? 0 : 0.3 * o.turn); if (dark > 0.01) { g.fillStyle = 'rgba(4,6,10,' + dark + ')'; g.fillRect(0, 0, K.W, K.H); }
    g.restore();
  }
  // A card in its place. The one in front leans toward the hand as a thing with depth would: the side under the finger goes
  // back and grows smaller, the far side comes forward. A canvas cannot draw that in one piece, so the card is drawn flat
  // on a sheet of its own and laid down in small squares, each as the lean would show it there.
  var SHEET = null, LEAN_A = 0.2, LEAN_D = 2.6, LEAN_NX = 5, LEAN_NY = 7;
  function card(ctx, L, st, sk, i, sl, intro, lightUp, peek) {
    var tau = revealOf(st, i, intro), kind = kindOf(st, i), up = tau !== null && tau >= R_SLIT, b = up ? tau - R_SLIT : -1, whole = up && b >= OPEN_T[kind], face = faceOf(st, i, up);
    var fl = kind > 1 || tau === null || tau <= 0 ? 1 : tau < R_FLIP ? Math.max(0.02, Math.cos(PI / 2 * easeIn(tau / R_FLIP))) : tau < R_SLIT ? 0.02 : Math.max(0.02, easeOut(b / OPEN_T[kind])), sx = kind === 0 ? fl : 1, sy = kind === 1 ? fl : 1, turn = 1 - fl; // door and lid turn edge-on; the others stay flat
    var pop = up ? 1 + 0.085 * (1 - easeOut(b / 0.6)) : tau !== null && tau > 0 ? 1 + 0.03 * Math.min(1, tau / R_FLIP) : 1; // it comes up a little too large and settles
    var deal = st.reduced ? 1 : easeOut((intro - 0.1 * i) / 0.62), dy = (1 - deal) * (L.h - sl.y + 40 * L.u), rot = (1 - deal) * (i - 1.5) * 0.16 + (sl.rot || 0);
    var near = 1 - sl.dim, live = st.reduced || st.still ? 0 : near > 0.6 ? 1 : 0, par = st.par || ZERO, bob = st.reduced || st.still ? 0 : Math.sin(st.t * 0.8 + i * 1.7) * 2 * L.u * near;
    var lw = live && whole ? smooth(0, 0.4, b - OPEN_T[kind]) * smooth(0.6, 1, near) : 0, lx = par[0] * lw, ly = par[1] * lw; // how far it leans
    var cx = sl.x + sl.w / 2, cy = sl.y + sl.h / 2 + dy + bob, k = sl.w / K.W;
    if (deal <= 0.001) return;
    st.lean = [lx, ly];
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.globalAlpha = 0.8 * (1 - 0.35 * sl.dim) * deal; ctx.drawImage(shadowSprite(), -sl.w * 0.8 * sx * pop - lx * 9 * L.u, -sl.h * 0.6875 * sy * pop + (9 + 14 * turn) * L.u - ly * 7 * L.u, sl.w * 1.6 * sx * pop, sl.h * 1.375 * sy * pop); ctx.globalAlpha = 1; // its shadow goes the other way
    if (!face) { ctx.scale(k * sx * pop, k * sy * pop); ctx.translate(-K.W / 2, -K.H / 2); ctx.fillStyle = '#0B1016'; ctx.fill(K.edgePath(0)); ctx.strokeStyle = rgb(GILT, 0.5); ctx.lineWidth = 2; ctx.stroke(K.edgePath(2)); ctx.restore(); st.lean = ZERO; return; }
    var tm = ctx.getTransform ? ctx.getTransform() : null, dp = tm ? Math.round(Math.hypot(tm.a, tm.b) * 200) / 200 : (root.devicePixelRatio || 1); // device pixels to one unit of the page, whatever the canvas is scaled or turned by
    var o = { face: face, up: up, tau: tau, b: b, live: live, near: near, lightUp: lightUp, dim: sl.dim, turn: turn, deal: deal, sealed: i > 0 && !st.open, px: st.still ? K.W : L.cardW * dp, openT: OPEN_T[kind], glare: GLARE[kind] };
    if (Math.abs(lx) > 0.003 || Math.abs(ly) > 0.003) {
      var bw = Math.max(64, Math.round(L.cardW * dp)), bh = Math.ceil(bw * 1.5); if (!SHEET || SHEET.width !== bw || SHEET.height !== bh) SHEET = canvasOf(bw, bh); // a whole card's worth, whatever size this one is shown at: nothing is made anew while the row is dragged
      var g = SHEET.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, bw, bh); g.setTransform(bw / K.W, 0, 0, bw / K.W, 0, 0); g.save(); inside(g, st, sk, i, o); g.restore();
      var wd = sl.w * pop, ht = sl.h * pop, D = LEAN_D * sl.w, sa = lx * LEAN_A, sb = ly * LEAN_A, cw = wd / LEAN_NX, ch = ht / LEAN_NY, kx = bw / wd, ky = bw * 1.5 / ht, e = 0.7, jx, jy;
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'low';
      for (jy = 0; jy < LEAN_NY; jy++) for (jx = 0; jx < LEAN_NX; jx++) { // each square as it would be seen there: x and y both shrink as the card goes back
        var xc = -wd / 2 + (jx + 0.5) * cw, yc = -ht / 2 + (jy + 0.5) * ch, s = 1 - (xc * sa + yc * sb) / D, el = jx ? e : 0, er = jx < LEAN_NX - 1 ? e : 0, et = jy ? e : 0, eb = jy < LEAN_NY - 1 ? e : 0;
        ctx.save(); ctx.transform(s - xc * sa / D, -yc * sa / D, -xc * sb / D, s - yc * sb / D, xc * s, yc * s);
        ctx.drawImage(SHEET, (jx * cw - el) * kx, (jy * ch - et) * ky, (cw + el + er) * kx, (ch + et + eb) * ky, -cw / 2 - el, -ch / 2 - et, cw + el + er, ch + et + eb); ctx.restore();
      }
    } else {
      ctx.scale(k * sx * pop, k * sy * pop); ctx.translate(-K.W / 2, -K.H / 2);
      if (up && !whole && kind > 1) both(ctx, st, sk, i, o, kind, b);
      else { inside(ctx, st, sk, i, o); if (!up && kind > 1 && tau !== null && tau > 0) gather(ctx, kind, tau, i); }
    }
    ctx.restore(); st.lean = ZERO;
  }

  // Fine gold thrown off the edge of a card as its face comes up, a little of it in the colour of the day.
  function burst(ctx, L, sl, age, col) {
    if (age < 0.34 || age > 1.74) return; // gone within a second and a half: what follows a flash does not linger
    var p = (age - 0.34) / 1.4, cx = sl.x + sl.w / 2, cy = sl.y + sl.h / 2, u = L.u, i;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < 60; i++) {
      var an = TAU * rnd1(i, 1), ex = Math.cos(an), ey = Math.sin(an), k = Math.min(sl.w / 2 / Math.max(1e-6, Math.abs(ex)), sl.h / 2 / Math.max(1e-6, Math.abs(ey))), q = easeOut(Math.min(1, p * (0.8 + 0.7 * rnd1(i, 3)))), far = sl.w * (0.08 + 0.3 * rnd1(i, 2)) * q;
      var x = cx + ex * (k + far), y = cy + ey * (k + far) + q * q * 22 * u * (rnd1(i, 4) - 0.15), al = (1 - p) * (1 - p) * (0.45 + 0.55 * Math.abs(Math.sin(age * 7 + i * 1.7))), r = (0.7 + 1.9 * rnd1(i, 5)) * u;
      ctx.fillStyle = rgb(i % 3 ? GILT : col, al);
      if (i % 4 === 0) { poly(ctx, G.star4(x, y, r * 3, 0.18)); ctx.fill(); } else { ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, TAU); ctx.fill(); }
    }
    var pad = easeOut(Math.min(1, p * 1.6)) * 22 * u, x0 = sl.x - pad, y0 = sl.y - pad, w = sl.w + 2 * pad, h = sl.h + 2 * pad, r0 = sl.w * 0.036 + pad; // and one hair-line the shape of the card, leaving it
    ctx.strokeStyle = rgb(col, 0.55 * (1 - p) * (1 - p)); ctx.lineWidth = Math.max(0.6, 1.1 * u);
    ctx.beginPath(); ctx.moveTo(x0 + r0, y0); ctx.arcTo(x0 + w, y0, x0 + w, y0 + h, r0); ctx.arcTo(x0 + w, y0 + h, x0, y0 + h, r0); ctx.arcTo(x0, y0 + h, x0, y0, r0); ctx.arcTo(x0, y0, x0 + w, y0, r0); ctx.closePath(); ctx.stroke();
    ctx.restore();
  }

  /* ---------- the Sun or the Moon, rising from the bottom while the hour is turned ---------- */
  function luminary(ctx, L, st, sk, a) {
    if (a <= 0.01 || !P.isReady()) return;
    var day = sk.isDay, b = day ? sk.sun : sk.moon, vis = smooth(-0.05, 0.95, b.alt / b.top), R = Math.min(L.w * 0.27, 126 * L.u, (L.h - L.capTop - 104 * L.u) / 1.2), side = sk.south ? -1 : 1;
    if (R < 24 * L.u) return; // no room under the hour for it on a very short screen
    var x = L.cx + side * L.w * 0.3 * clamp(Math.sin(b.ha), -1, 1), y = L.h + R * (1.12 - 1.32 * vis) + (1 - a) * R * 1.6, i;
    ctx.save(); ctx.globalAlpha = a;
    ctx.globalCompositeOperation = 'lighter'; var col = day ? [255, 200, 110] : [196, 214, 255], gl = ctx.createRadialGradient(x, y, R * 0.7, x, y, R * 2.7); gl.addColorStop(0, rgb(col, 0.36)); gl.addColorStop(1, rgb(col, 0)); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, R * 2.7, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgb(col, 0.6); ctx.lineWidth = Math.max(0.6, 0.7 * L.u); ctx.beginPath(); for (i = 0; i < 72; i++) { var an = i * TAU / 72 + st.t * 0.02, r1 = R * (i % 6 === 0 ? 1.34 : i % 2 ? 1.12 : 1.2); ctx.moveTo(x + R * 1.05 * Math.cos(an), y + R * 1.05 * Math.sin(an)); ctx.lineTo(x + r1 * Math.cos(an), y + r1 * Math.sin(an)); } ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.clip();
    if (day) { ctx.translate(x, y); ctx.rotate(st.t * 0.02); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(P.sunDisc(), -R, -R, 2 * R, 2 * R); ctx.rotate(-st.t * 0.02); ctx.translate(-x, -y); var sg = ctx.createRadialGradient(x - R * 0.3, y - R * 0.4, 0, x, y, R); sg.addColorStop(0, 'rgba(255,246,214,0.4)'); sg.addColorStop(1, 'rgba(255,200,100,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = sg; ctx.fillRect(x - R, y - R, 2 * R, 2 * R); }
    else {
      ctx.fillStyle = '#111A28'; ctx.fillRect(x - R, y - R, 2 * R, 2 * R); var pat = ctx.createPattern(P.pearl(), 'repeat'), ps = R / 150;
      ctx.save(); ctx.translate(x - R, y - R); ctx.scale(ps * 1.5, ps * 1.5); ctx.globalAlpha = a * 0.12; ctx.fillStyle = pat; ctx.fillRect(0, 0, 2 * R / (ps * 1.5), 2 * R / (ps * 1.5)); ctx.restore();
      var s = sk.waxing ? 1 : -1, t = 1 - 2 * sk.k, lp = new Path2D(); lp.moveTo(x, y - R); lp.arc(x, y, R, -PI / 2, PI / 2, s < 0); lp.ellipse(x, y, Math.abs(t) * R, R, 0, PI / 2, -PI / 2, (t > 0) === (s > 0)); lp.closePath();
      ctx.save(); ctx.clip(lp); ctx.translate(x - R, y - R); ctx.scale(ps * 1.5, ps * 1.5); ctx.fillStyle = pat; ctx.fillRect(0, 0, 2 * R / (ps * 1.5), 2 * R / (ps * 1.5)); ctx.restore();
      ctx.save(); ctx.clip(lp); var mg = ctx.createRadialGradient(x - R * 0.3, y - R * 0.4, 0, x, y, R * 1.1); mg.addColorStop(0, 'rgba(255,255,250,0.5)'); mg.addColorStop(0.6, 'rgba(240,240,250,0.12)'); mg.addColorStop(1, 'rgba(60,70,110,0.34)'); ctx.fillStyle = mg; ctx.fillRect(x - R, y - R, 2 * R, 2 * R); ctx.restore();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(12,7,3,0.6)'; ctx.lineWidth = 2.6 * L.u; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke(); ctx.strokeStyle = rgb(GILT, 0.95); ctx.lineWidth = 1.3 * L.u; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
    ctx.strokeStyle = rgb(GILT, 0.5); ctx.lineWidth = 0.7 * L.u; ctx.beginPath(); ctx.arc(x, y, R * 1.035, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  /* ---------- what an element or a mood does to the air round a card ---------- */
  // b is the box of the thing on screen; a is how strongly (0..1); every shape is flat and placed from the clock alone.
  var FX = {
    rays: function (ctx, b, t, a, name) {
      var cx = b.x + b.w / 2, cy = b.y + b.h * 0.5, rx = b.w * 0.6, ry = b.h * 0.56, n = 26, c = G.ramp(name || 'gold', 0.86);
      ctx.fillStyle = rgb(c, 0.36 * a);
      for (var i = 0; i < n; i++) {
        var an = TAU * i / n + t * 0.07, len = b.w * (0.22 + 0.16 * Math.sin(t * 1.5 + i * 2.4) + (i % 2 ? 0.14 : 0)) * a, ux = Math.cos(an), uy = Math.sin(an), x = cx + rx * ux, y = cy + ry * uy, wv = b.w * 0.03;
        ctx.beginPath(); ctx.moveTo(x - uy * wv, y + ux * wv); ctx.lineTo(x + ux * len, y + uy * len); ctx.lineTo(x + uy * wv, y - ux * wv); ctx.closePath(); ctx.fill();
      }
    },
    flames: function (ctx, b, t, a) {
      var n = 9, cx = b.x + b.w / 2, head = b.w * 0.7, i;
      for (var layer = 0; layer < 3; layer++) {
        ctx.fillStyle = rgb(G.ramp(layer === 2 ? 'gold' : 'fire', [0.52, 0.76, 0.96][layer]), [0.85, 0.9, 0.95][layer] * Math.min(1, a * 1.4));
        for (i = 0; i < n; i++) {
          var fx = b.x + b.w * (0.06 + 0.88 * (i + 0.5) / n), off = Math.abs(fx - cx) / (b.w / 2), base = b.y + head * Math.pow(off, 1.7) + b.w * 0.05;
          var hh = b.w * (0.2 + 0.24 * (0.5 + 0.5 * Math.sin(t * (3 + 2 * rnd1(i, 1)) + i * 2.1))) * a * (1.25 - 0.5 * off) * [1, 0.62, 0.32][layer];
          poly(ctx, G.tear(fx, base - hh, b.w * 0.075 * [1, 0.66, 0.36][layer], base + b.w * 0.05, b.w * 0.06 * Math.sin(t * 2.6 + i * 1.3))); ctx.fill();
        }
      }
      for (i = 0; i < 12; i++) { // sparks
        var p = E.mod(t * (0.3 + 0.25 * rnd1(i, 2)) + rnd1(i, 3), 1), x = b.x + b.w * rnd1(i, 4) + Math.sin(t * 2 + i) * b.w * 0.05, y = b.y + b.w * 0.2 - p * b.w * 0.95, r = b.w * 0.02 * (1 - p) + 0.6;
        ctx.fillStyle = rgb(G.ramp('gold', 0.95), (1 - p) * a); poly(ctx, [x, y - r * 1.6, x + r, y, x, y + r * 1.6, x - r, y]); ctx.fill();
      }
    },
    ripples: function (ctx, b, t, a, name) {
      var cx = b.x + b.w / 2, cy = b.y + b.h + b.w * 0.07, c = G.ramp(name || 'water', 0.8), i;
      for (i = 0; i < 4; i++) {
        var p = E.mod(t * 0.26 + i / 4, 1), rx = b.w * (0.4 + 0.85 * p);
        ctx.strokeStyle = rgb(c, (1 - p) * 0.8 * a); ctx.lineWidth = Math.max(0.8, b.w * 0.016 * (1 - p)); ctx.beginPath(); ctx.ellipse(cx, cy, rx, rx * 0.19, 0, 0, TAU); ctx.stroke();
      }
      for (i = 0; i < 9; i++) { // drops lifting off beside it
        p = E.mod(t * (0.16 + 0.12 * rnd1(i, 1)) + rnd1(i, 2), 1); var side = i % 2 ? 1 : -1, x = cx + side * b.w * (0.58 + 0.2 * rnd1(i, 3)), y = b.y + b.h - p * b.h * 0.9, r = b.w * (0.018 + 0.02 * rnd1(i, 4));
        ctx.fillStyle = rgb(c, Math.sin(PI * p) * 0.75 * a); poly(ctx, G.tear(x, y - r * 2.6, r, y + r, 0)); ctx.fill();
      }
    },
    rain: function (ctx, b, t, a) {
      var c = G.ramp('slate', 0.82); ctx.lineCap = 'round';
      for (var i = 0; i < 22; i++) {
        var p = E.mod(t * (0.5 + 0.3 * rnd1(i, 1)) + rnd1(i, 2), 1), x = b.x + b.w * (-0.35 + 1.7 * rnd1(i, 3)), y = b.y - b.w * 0.25 + p * (b.h + b.w * 0.5), len = b.w * 0.12;
        ctx.strokeStyle = rgb(c, Math.sin(PI * p) * 0.6 * a); ctx.lineWidth = Math.max(0.8, b.w * 0.014); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len * 0.16, y + len); ctx.stroke();
      }
      for (i = 0; i < 3; i++) { p = E.mod(t * 0.5 + i / 3, 1); ctx.strokeStyle = rgb(c, (1 - p) * 0.5 * a); ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(b.x + b.w * (0.2 + 0.3 * i), b.y + b.h + b.w * 0.08, b.w * 0.16 * p, b.w * 0.035 * p, 0, 0, TAU); ctx.stroke(); }
    },
    dusk: function (ctx, b, t, a) { // tired: small stars sinking past, slower than anything else
      var c = G.ramp('lilac', 0.9);
      for (var i = 0; i < 12; i++) {
        var p = E.mod(t * (0.05 + 0.04 * rnd1(i, 1)) + rnd1(i, 2), 1), x = b.x + b.w * (-0.3 + 1.6 * rnd1(i, 3)) + Math.sin(t * 0.5 + i) * b.w * 0.06, y = b.y - b.w * 0.1 + p * (b.h + b.w * 0.3), r = b.w * (0.03 + 0.04 * rnd1(i, 4));
        ctx.fillStyle = rgb(c, Math.sin(PI * p) * (0.4 + 0.4 * Math.sin(t * 0.9 + i)) * a); poly(ctx, G.star4(x, y, r, 0.26)); ctx.fill();
      }
    },
    confetti: function (ctx, b, t, a) {
      var cx = b.x + b.w / 2, cy = b.y + b.h * 0.3, set = ['gold', 'rose', 'teal', 'pearl', 'lilac'];
      for (var i = 0; i < 34; i++) {
        var p = E.mod(t * 0.4 + rnd1(i, 1), 1), an = -PI / 2 + (rnd1(i, 2) - 0.5) * 3.1, v = b.w * (0.9 + 1.0 * rnd1(i, 3)), x = cx + Math.cos(an) * v * p, y = cy + Math.sin(an) * v * p + b.w * 0.8 * p * p, r = b.w * (0.022 + 0.03 * rnd1(i, 4));
        ctx.fillStyle = rgb(G.ramp(set[i % 5], 0.86), Math.pow(1 - p, 0.7) * a);
        if (i % 3) { var q = t * 3 + i, co = Math.cos(q), si = Math.sin(q); poly(ctx, [x + co * r * 1.5, y + si * r * 1.5, x - si * r * 0.7, y + co * r * 0.7, x - co * r * 1.5, y - si * r * 1.5, x + si * r * 0.7, y - co * r * 0.7]); } else poly(ctx, G.star4(x, y, r * 1.9, 0.26, t + i));
        ctx.fill();
      }
    },
    leaves: function (ctx, b, t, a) {
      var cx = b.x + b.w / 2;
      for (var i = 0; i < 14; i++) {
        var p = E.mod(t * (0.1 + 0.07 * rnd1(i, 1)) + rnd1(i, 2), 1), side = i % 2 ? 1 : -1, x = cx + side * b.w * (0.54 + 0.13 * Math.sin(p * 7 + i)), y = b.y + b.h - p * (b.h + b.w * 0.2), r = Math.min(13, b.w * (0.05 + 0.04 * rnd1(i, 3))), q = Math.sin(t * 1.1 + i) * 0.9 + side * 0.7 - PI / 2;
        var tx = x + Math.cos(q) * r * 2, ty = y + Math.sin(q) * r * 2, al = Math.sin(PI * p) * a;
        ctx.fillStyle = rgb(G.ramp(i % 3 ? 'wood' : 'lime', 0.78), al); poly(ctx, G.almond(x, y, tx, ty, r * 0.62, 1)); ctx.fill();
        ctx.fillStyle = rgb(G.ramp('wood', 0.56), al); poly(ctx, G.almond(x, y, tx, ty, r * 0.62, -1)); ctx.fill();
      }
    },
    dust: function (ctx, b, t, a) {
      var c = G.ramp('gold', 0.86), i;
      for (i = 0; i < 30; i++) {
        var p = E.mod(t * (0.06 + 0.05 * rnd1(i, 1)) + rnd1(i, 2), 1), x = b.x + b.w * (-0.2 + 1.4 * rnd1(i, 3)) + Math.sin(t * 0.5 + i * 3) * b.w * 0.03, y = b.y + b.h * 0.15 + p * b.h * 0.9, r = Math.min(3.4, b.w * (0.012 + 0.02 * rnd1(i, 4)));
        ctx.fillStyle = rgb(c, Math.min(1, Math.sin(PI * p) * (0.5 + 0.9 * Math.pow(Math.abs(Math.sin(t * 2 + i)), 3)) * a * 1.6)); poly(ctx, [x, y - r * 1.5, x + r, y, x, y + r * 1.5, x - r, y]); ctx.fill();
      }
      for (i = 0; i < 2; i++) { ctx.strokeStyle = rgb(G.ramp('earth', 0.7), (0.3 + 0.2 * Math.sin(t * 0.8 + i * 2)) * a); ctx.lineWidth = Math.max(1, b.w * 0.012); ctx.beginPath(); ctx.ellipse(b.x + b.w / 2, b.y + b.h + b.w * 0.06, b.w * (0.62 + 0.2 * i), b.w * (0.1 + 0.04 * i), 0, 0, TAU); ctx.stroke(); }
    }
  };
  function fx(ctx, name, b, t, a, rampName) { if (a <= 0.02 || !FX[name]) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; FX[name](ctx, b, t, a, rampName); ctx.restore(); }

  /* ---------- words on the page ---------- */
  function header(ctx, L, st) {
    var u = L.u, x = 22 * u, y = 35 * u;
    if (st.brandZh) x += txt(ctx, st.brandZh, x, y, { font: '700 ' + 16 * u + 'px ' + SERIF, color: rgb(IVORY, 0.95), align: 'left', sp: 1.2 * u }) + 10 * u;
    if (st.brandEn) txt(ctx, st.brandEn, x, y - (st.brandZh ? 1 : 0) * u, st.brandZh ? { font: '600 ' + 8.4 * u + 'px ' + CAPS, color: rgb(IVORY, 0.7), align: 'left', sp: 1.7 * u } : { font: '700 ' + 12 * u + 'px ' + CAPS, color: rgb(IVORY, 0.95), align: 'left', sp: 1.6 * u });
    if (st.dateLine) txt(ctx, st.dateLine, 22 * u, y + 15 * u, { font: capsFont(st.dateLine, u, 8.4, 7.4, '600'), color: rgb(GILT, 0.75), align: 'left', sp: 1.6 * u });
  }
  // Where you are in the row of four.
  function pager(ctx, L, st, al) {
    if (al <= 0.01) return;
    var u = L.u, i;
    ctx.save(); ctx.globalAlpha = al;
    for (i = 0; i < 4; i++) {
      var px = L.cx + (i - 1.5) * 15 * u, on = 1 - Math.min(1, Math.abs(i - st.pos)), r = (2.6 + 1.2 * on) * u;
      poly(ctx, [px, L.pageY - r * 1.35, px + r, L.pageY, px, L.pageY + r * 1.35, px - r, L.pageY]);
      if (i && !st.open) { ctx.strokeStyle = rgb(GILT, 0.5); ctx.lineWidth = 1; ctx.stroke(); } else { ctx.fillStyle = rgb(GILT, 0.35 + 0.65 * on); ctx.fill(); }
    }
    ctx.restore();
  }
  // The words under the card: a small label, one line to read first (in one or two languages), then one sentence.
  function caption(ctx, L, st, alpha) {
    var C = st.cap;
    if (!C || alpha <= 0.01) return;
    var u = L.u, Wd = Math.min(L.w - 48 * u, 336 * u), x = L.cx, y = L.capTop + 10 * u, i, lines, sz, f;
    ctx.save(); ctx.globalAlpha = alpha; ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 12;
    if (C.kick) txt(ctx, C.kick, x, y, { font: capsFont(C.kick, u, 9.6, 8.4, '700'), color: rgb(GILT), sp: 1.9 * u });
    y += 28 * u;
    if (C.hz) { sz = fit(ctx, C.hz, '600', SERIF, 21 * u, 13 * u, Wd, 0.8 * u); txt(ctx, C.hz, x, y, { font: '600 ' + sz + 'px ' + SERIF, color: rgb(IVORY), sp: 0.8 * u }); y += (C.he ? 22 : 28) * u; }
    if (C.he) { f = C.hz ? 'italic 500' : 'italic 600'; sz = fit(ctx, C.he, f, SERIF, (C.hz ? 17 : 23) * u, 12 * u, Wd); txt(ctx, C.he, x, y, { font: f + ' ' + sz + 'px ' + SERIF, color: rgb(IVORY, C.hz ? 0.82 : 1) }); y += (C.hz ? 25 : 28) * u; }
    if (C.bz) {
      sz = fit(ctx, C.bz, '400', SERIF, 13.4 * u, 11.6 * u, Wd); f = '400 ' + sz + 'px ' + SERIF; ctx.font = f; lines = wrapEven(ctx, C.bz, Wd, C.be ? 2 : 3);
      for (i = 0; i < lines.length; i++) { txt(ctx, lines[i], x, y, { font: f, color: rgb(IVORY, 0.9) }); y += 20 * u; }
    }
    if (C.be) {
      f = 'italic 500 ' + 14.6 * u + 'px ' + SERIF; ctx.font = f; lines = wrapEven(ctx, C.be, Wd, C.bz ? 2 : 3);
      for (i = 0; i < lines.length; i++) { txt(ctx, lines[i], x, y, { font: f, color: rgb(IVORY, C.bz ? 0.72 : 0.9) }); y += 17.4 * u; }
    }
    if (C.hint) txt(ctx, C.hint, x, y + 9 * u, { font: capsFont(C.hint, u, 9.6, 8.6, '700'), color: rgb(GILT, 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(st.t * 2.1))), sp: 1.8 * u });
    ctx.restore();
  }
  // While another hour is being looked at: that hour, and the track it is dragged along.
  function timeReadout(ctx, L, st, sk, alpha) {
    if (alpha <= 0.01 || !st.time) return;
    var u = L.u, y = L.capTop + 26 * u, wd = Math.min(L.w - 80 * u, 280 * u), x0 = L.cx - wd / 2, i;
    ctx.save(); ctx.globalAlpha = alpha;
    txt(ctx, st.time.big, L.cx, y, { font: '700 ' + 26 * u + 'px ' + CAPS, color: rgb(IVORY), sp: 2.4 * u });
    txt(ctx, st.time.small, L.cx, y + 20 * u, { font: capsFont(st.time.small, u, 9.6, 8.4, '600'), color: rgb(GILT, 0.95), sp: 1.8 * u });
    var ty = y + 48 * u; ctx.strokeStyle = rgb(IVORY, 0.32); ctx.lineWidth = 1;
    for (i = 0; i <= 24; i++) { var hx = x0 + wd * i / 24, tall = i % 6 === 0; ctx.beginPath(); ctx.moveTo(hx, ty - (tall ? 6 : 3) * u); ctx.lineTo(hx, ty + (tall ? 6 : 3) * u); ctx.stroke(); }
    var px = x0 + wd * E.mod(st.time.hour, 24) / 24; ctx.fillStyle = rgb(sk.isDay ? [255, 226, 150] : [222, 232, 255]); ctx.beginPath(); ctx.arc(px, ty, 6 * u, 0, TAU); ctx.fill();
    ctx.strokeStyle = rgb(INK, 0.9); ctx.lineWidth = 1.2; ctx.stroke();
    if (st.time.hint) txt(ctx, st.time.hint, L.cx, ty + 30 * u, { font: capsFont(st.time.hint, u, 9.6, 8.4, '700'), color: rgb(GILT, 0.6 + 0.4 * Math.sin(st.t * 2.1)), sp: 1.8 * u });
    ctx.restore();
  }
  // At rest nothing shows at the bottom but this: a chevron and a small Sun or Moon, to say the hour can be pulled up.
  function grabber(ctx, L, st, sk, alpha) {
    if (alpha <= 0.01) return;
    var u = L.u, y = L.h - 28 * u, pulse = 0.5 + 0.5 * Math.sin(st.t * 2.1), up = st.peek > 0.5 ? -1 : 1;
    ctx.save(); ctx.globalAlpha = alpha * (0.55 + 0.45 * pulse);
    ctx.strokeStyle = rgb(IVORY, 0.85); ctx.lineWidth = 1.6 * u; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(L.cx - 11 * u, y - (15 - 3.5 * up) * u - pulse * 2 * u * up); ctx.lineTo(L.cx, y - (15 + 3.5 * up) * u - pulse * 2 * u * up); ctx.lineTo(L.cx + 11 * u, y - (15 - 3.5 * up) * u - pulse * 2 * u * up); ctx.stroke();
    ctx.globalAlpha = alpha;
    if (sk.isDay) { ctx.fillStyle = rgb(G.ramp('gold', 0.8)); poly(ctx, G.burst(L.cx, y + 3 * u, 5 * u, 8 * u, 8, 0)); ctx.fill(); ctx.fillStyle = rgb(G.ramp('gold', 0.96)); ctx.beginPath(); ctx.arc(L.cx, y + 3 * u, 4.4 * u, 0, TAU); ctx.fill(); }
    else { ctx.fillStyle = rgb(G.ramp('pearl', 0.98)); poly(ctx, G.crescent(L.cx, y + 3 * u, 6.5 * u, 0.3, -0.5)); ctx.fill(); }
    ctx.restore();
  }

  /* ---------- asking the mood: six small windows, the one place the glass is kept ---------- */
  var MOOD_FX = { great: ['rays', 'gold'], calm: ['ripples', 'teal'], tired: ['dusk'], low: ['rain'], restless: ['flames'], celebrating: ['confetti'] };
  function moodLayout(L, m) {
    var u = L.u, gap = 110 * u, cy = L.h * 0.43, list = [];
    for (var i = 0; i < m.list.length; i++) { var d = i - m.pos, f = lerp(1.62, 0.94, Math.min(1, Math.abs(d))), w = G.CAP.w * u * f, h = G.CAP.h * u * f; list.push({ x: L.cx + d * gap - w / 2, y: cy - h / 2 + (1 - Math.min(1, Math.abs(d))) * -6 * u, w: w, h: h, d: d, on: 1 - Math.min(1, Math.abs(d)) }); }
    return { list: list, cy: cy, gap: gap, ok: { x: L.cx - 92 * u, y: cy + 212 * u, w: 184 * u, h: 44 * u } };
  }
  function moodScreen(ctx, L, st) {
    var m = st.mood; if (!m || m.a <= 0.01) return null;
    var u = L.u, M = moodLayout(L, m), k = Math.min(3, Math.max(2, Math.round((root.devicePixelRatio || 1) * 1.62 * u))), i, near = clamp(Math.round(m.pos), 0, m.list.length - 1);
    ctx.save(); ctx.globalAlpha = m.a;
    ctx.fillStyle = rgb(mix(INK, G.ramp(G.MOOD[m.list[near].key].ramp, 0), 0.42)); ctx.fillRect(0, 0, L.w, L.h); // nothing of the page shows through: the words under it would read as ghosts
    var mv = ctx.createRadialGradient(L.cx, M.cy, 40 * u, L.cx, M.cy, Math.max(L.w, L.h) * 0.75); mv.addColorStop(0, rgb(G.ramp(G.MOOD[m.list[near].key].ramp, 0.3), 0.3)); mv.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = mv; ctx.fillRect(0, 0, L.w, L.h);
    if (m.titleZ) txt(ctx, m.titleZ, L.cx, M.cy - 196 * u, { font: '600 ' + 21 * u + 'px ' + SERIF, color: rgb(IVORY), sp: 1 * u });
    if (m.titleE) txt(ctx, m.titleE, L.cx, M.cy - (m.titleZ ? 172 : 190) * u, { font: 'italic 500 ' + (m.titleZ ? 16 : 22) * u + 'px ' + SERIF, color: rgb(IVORY, m.titleZ ? 0.8 : 1) });
    var order = M.list.map(function (c, j) { return j; }).sort(function (a, b) { return M.list[a].on - M.list[b].on; });
    order.forEach(function (j) {
      var c = M.list[j], key = m.list[j].key, win = G.capsule(key), e = { ground: win.ramp, accent: win.ramp, counter: win.counter, light: lerp(0.34, 1, c.on) };
      if (c.x > L.w + 20 || c.x + c.w < -20) return;
      var ef = MOOD_FX[key];
      fx(ctx, ef[0], c, st.t, c.on * c.on * m.a, ef[1]);
      var bm = G.bake(win, e, k, 'mood|' + key + '|' + k + '|' + Math.round(e.light * 12));
      ctx.globalAlpha = m.a * 0.5; ctx.drawImage(shadowSprite(), c.x - c.w * 0.3, c.y - c.h * 0.1875 + 8 * u, c.w * 1.6, c.h * 1.375); ctx.globalAlpha = m.a;
      ctx.strokeStyle = rgb(GILT, 0.7); ctx.lineWidth = 0.8 * u; ctx.beginPath(); ctx.moveTo(c.x + c.w / 2, 0); ctx.lineTo(c.x + c.w / 2, c.y + 2 * u); ctx.stroke(); // each hangs on a thread of gold
      for (var by = c.y - 14 * u; by > 0; by -= 22 * u) { ctx.fillStyle = rgb(GILT, 0.85); ctx.beginPath(); ctx.arc(c.x + c.w / 2, by, 1.5 * u, 0, TAU); ctx.fill(); }
      ctx.drawImage(bm, c.x, c.y, c.w, c.h);
    });
    var cur = m.list[near], on = 1 - Math.min(1, Math.abs(near - m.pos) * 2), ly = M.cy + 158 * u;
    ctx.globalAlpha = m.a * on;
    if (cur.zh) txt(ctx, cur.zh, L.cx, ly, { font: '600 ' + 24 * u + 'px ' + SERIF, color: rgb(IVORY), sp: 2 * u });
    if (cur.en) txt(ctx, cur.en, L.cx, ly + (cur.zh ? 23 : 4) * u, { font: 'italic 500 ' + (cur.zh ? 17 : 24) * u + 'px ' + SERIF, color: rgb(IVORY, cur.zh ? 0.8 : 1) });
    ctx.globalAlpha = m.a;
    var b = M.ok, r = b.h / 2; // the button: a dark plate with a gold thread and a small star at each end of the words
    ctx.fillStyle = m.go ? rgb([255, 236, 190], 0.96) : rgb(INK, 0.86); ctx.strokeStyle = rgb(GILT, 0.85); ctx.lineWidth = 1; // lit once it has been pressed
    ctx.beginPath(); ctx.moveTo(b.x + r, b.y); ctx.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, r); ctx.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, r); ctx.arcTo(b.x, b.y + b.h, b.x, b.y, r); ctx.arcTo(b.x, b.y, b.x + b.w, b.y, r); ctx.closePath(); ctx.fill(); ctx.stroke();
    var tw = txt(ctx, m.ok, L.cx, b.y + b.h / 2 + 4 * u, { font: capsFont(m.ok, u, 12.5, 11, '700'), color: m.go ? rgb(INK) : rgb(IVORY), sp: 1.8 * u });
    ctx.fillStyle = rgb(GILT); poly(ctx, G.star4(L.cx - tw / 2 - 13 * u, b.y + b.h / 2, 4.6 * u, 0.26)); ctx.fill(); poly(ctx, G.star4(L.cx + tw / 2 + 13 * u, b.y + b.h / 2, 4.6 * u, 0.26)); ctx.fill();
    if (m.hint) txt(ctx, m.hint, L.cx, b.y + b.h + 30 * u, { font: capsFont(m.hint, u, 9.6, 8.4, '700'), color: rgb(GILT, 0.5 + 0.4 * Math.sin(st.t * 2.1)), sp: 1.8 * u });
    ctx.restore();
    return M;
  }

  /* ---------- the mood given ---------- */
  // The room darkens. A light of the sky stands in the middle (the Sun for a bright mood, the Moon for a quiet one) with
  // rays of uneven length; a wheel of hair-lines draws itself round it, two small lights going round; gold washes over
  // everything, and it clears to the cards.
  var CER = 1.75;
  function ceremony(ctx, L, st) {
    var f = st.flash; if (!f) return; var c = st.t - f.t0, out = f.skip ? 1 - smooth(0, 0.2, st.t - f.skip) : 1; if (c < 0 || c > CER || out <= 0) return; // out: a touch lets it go early
    ctx.save(); ctx.globalAlpha = out;
    var u = L.u, veil = smooth(0, 0.22, c) * (1 - smooth(1.2, CER, c)), R = Math.min(L.w * 0.2, 86 * u), col = G.ramp(f.ramp, 0.82), em = backOut(c / 0.5) * (1 - smooth(1.15, 1.5, c)), spin = c * 0.35, fade = 1 - smooth(1.1, 1.45, c), dr = smooth(0.4, 0.85, c), i;
    ctx.fillStyle = rgb(INK, 0.92 * veil); ctx.fillRect(0, 0, L.w, L.h);
    ctx.save(); ctx.translate(L.cx, L.cardY + L.cardH * 0.46); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    ctx.strokeStyle = rgb(col, 0.75 * clamp(em, 0, 1)); ctx.lineWidth = Math.max(0.6, 0.9 * u); ctx.beginPath();
    for (i = 0; i < 36; i++) { var an = i * TAU / 36 + spin * 0.4, len = R * (0.3 + 1.1 * rnd1(i, 3)) * easeOut((c - 0.12 - rnd1(i, 4) * 0.2) / 0.35), r0 = R * 1.22; if (len <= 0) continue; ctx.moveTo(r0 * Math.cos(an), r0 * Math.sin(an)); ctx.lineTo((r0 + len) * Math.cos(an), (r0 + len) * Math.sin(an)); }
    ctx.stroke();
    ctx.strokeStyle = rgb(GILT, 0.55 * fade); ctx.lineWidth = Math.max(0.5, 0.7 * u);
    [2.25, 3.05].forEach(function (m, n) { var a0 = -PI / 2 + spin * (n ? -1 : 1); ctx.beginPath(); ctx.arc(0, 0, R * m, a0, a0 + dr * TAU); ctx.stroke(); });
    ctx.beginPath(); for (i = 0; i < 12; i++) { var a2 = i * TAU / 12 + spin, e2 = smooth(0.45 + i * 0.03, 0.75 + i * 0.03, c); if (e2 <= 0) continue; ctx.moveTo(R * 2.25 * Math.cos(a2), R * 2.25 * Math.sin(a2)); ctx.lineTo(R * (2.25 + 0.8 * e2) * Math.cos(a2), R * (2.25 + 0.8 * e2) * Math.sin(a2)); } ctx.stroke();
    [0, 1].forEach(function (n) { var a3 = spin * 2.2 + n * PI + 0.6; ctx.fillStyle = rgb([255, 246, 220], dr * fade); poly(ctx, G.star4(R * 3.05 * Math.cos(a3), R * 3.05 * Math.sin(a3), 6 * u, 0.2)); ctx.fill(); });
    for (i = 0; i < 9; i++) { var a4 = rnd1(i, 7) * TAU, d4 = R * (1.6 + 1.8 * rnd1(i, 8)), tw = Math.max(0, Math.sin(c * 6 + i * 1.3)) * clamp(em, 0, 1); ctx.fillStyle = rgb([255, 250, 235], 0.8 * tw); poly(ctx, G.star4(d4 * Math.cos(a4), d4 * Math.sin(a4), (2.5 + 3 * rnd1(i, 9)) * u, 0.18)); ctx.fill(); }
    var gl = ctx.createRadialGradient(0, 0, R * 0.6, 0, 0, R * 2.6); gl.addColorStop(0, rgb(col, 0.5 * clamp(em, 0, 1))); gl.addColorStop(1, rgb(col, 0)); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, R * 2.6, 0, TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    if (em > 0.01 && P.isReady()) {
      ctx.globalAlpha = out * clamp(em, 0, 1); ctx.scale(em, em);
      if (f.sunny) { ctx.rotate(spin * 0.5); ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.clip(); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(P.sunDisc(), -R, -R, 2 * R, 2 * R); }
      else { var lp = new Path2D(); lp.arc(0, 0, R, PI * 0.28, PI * 1.72); lp.arc(R * 0.42, 0, R * 0.82, PI * 1.58, PI * 0.42, true); lp.closePath(); ctx.rotate(-0.35 + spin * 0.2); ctx.save(); ctx.clip(lp); ctx.fillStyle = '#EDE6CE'; ctx.fillRect(-R, -R, 2 * R, 2 * R); ctx.globalAlpha *= 0.6; ctx.scale(R / 110, R / 110); ctx.fillStyle = ctx.createPattern(P.pearl(), 'repeat'); ctx.fillRect(-140, -140, 280, 280); ctx.restore(); ctx.lineWidth = 1.3 * u; ctx.strokeStyle = rgb(GILT, 0.95); ctx.stroke(lp); }
    }
    ctx.restore();
    var wash = smooth(0.95, 1.14, c) * (1 - smooth(1.14, 1.62, c)); // and the light of it takes the whole room for a moment
    if (wash > 0.01) {
      var bx = L.cx, by = L.cardY + L.cardH * 0.46, br = Math.max(L.w, L.h) * (0.3 + 0.9 * smooth(0.95, 1.5, c)), bg = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      bg.addColorStop(0, rgb([255, 252, 238], wash)); bg.addColorStop(0.28, rgb([255, 230, 170], 0.72 * wash)); bg.addColorStop(0.7, rgb([255, 214, 140], 0.2 * wash)); bg.addColorStop(1, 'rgba(255,214,140,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = bg; ctx.fillRect(0, 0, L.w, L.h);
      ctx.translate(bx, by); ctx.scale(1, 0.022); var sg = ctx.createRadialGradient(0, 0, 0, 0, 0, L.w * 1.1); sg.addColorStop(0, rgb([255, 252, 238], wash)); sg.addColorStop(0.5, rgb([255, 226, 160], 0.5 * wash)); sg.addColorStop(1, 'rgba(255,226,160,0)'); ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, 0, L.w * 1.1, 0, TAU); ctx.fill(); ctx.restore();
    }
    ctx.restore();
  }

  /* ---------- one frame ---------- */
  function prepare(st, i) { var f = faceOf(st, i, true), kind = i === 0 ? 'chart' : 'pic'; if (f) { sheenOf(kind, 0.5, st); sparksOf(kind, st); } return !!f; } // cut one face, and find its gold, ahead of the moment it is turned
  function render(ctx, w, h, st) {
    var L = layout(w, h, st.capUnits), sk = sky(st.sky, st.geo), i, peek = st.peek || 0;
    L.sk = sk; st.sunLon = sk.sunLon; st.moonLon = sk.moonLon; st.moonShow = sk.moonLon - 300 * (1 - (st.travel === undefined ? 1 : st.travel)); // the Moon comes round the ring to its place
    room(ctx, L, st);
    if (!P.isReady() || (st.boot !== undefined && st.boot < 3)) { // the first frames: the room and its name at once; a face is cut on each before anything moves
      header(ctx, L, st);
      if (P.isReady()) { if (st.boot === 1) faceOf(st, 0, true); else if (st.boot === 2) { faceOf(st, 1, false); if (st.bz && root.TSBazi) { root.TSBazi.bake(st.bz); dissolveField(DM, K.W / 2, K.H / 2); } } } // and the cloth under the leaf is woven now, not in the middle of a long press
      return L;
    }
    var intro = st.reduced || st.t0 === null || st.t0 === undefined ? 99 : st.t - st.t0, lightUp = st.reduced ? 1 : smooth(1.5, 2.5, intro);
    var order = [0, 1, 2, 3].sort(function (a, b) { return Math.abs(b - st.pos) - Math.abs(a - st.pos); }); // the one in front is laid last
    order.forEach(function (i) {
      var sl = slot(L, st, i); if (sl.x > w + 10 || sl.x + sl.w < -10) return;
      var el = st.todayEl >= 0 ? st.todayEl : 0, tau = revealOf(st, i, intro), kind = kindOf(st, i), col = i ? LIGHT[K.ELS[el]] || GILT : LIGHT[st.accent] || GILT;
      card(ctx, L, st, sk, i, sl, intro, lightUp, peek);
      if (tau !== null && tau > 0 && tau < 3.4 && sl.dim < 0.6) {
        flare(ctx, L, sl, tau, col, kind, i); flourish(ctx, L, sl, tau - R_SLIT, i, col, kind);
        if (kind !== 3 && kind !== 4) burst(ctx, L, sl, tau - R_SLIT + 0.34, col);
        if (kind === 4 && tau > R_SLIT) { var bo = origin(4, i); fall(ctx, sl, RV, tau - R_SLIT, bornRv, bo[0], bo[1], 150, 400 * i + 7); } // what the burning back lets go of
      }
      if (i === 0) leafFall(ctx, L, sl, st);
    });
    motes(ctx, L, st, 1 - 0.5 * peek);
    header(ctx, L, st);
    pager(ctx, L, st, st.share ? 0 : 1 - peek); // a saved picture carries no controls
    caption(ctx, L, st, (1 - peek) * (1 - clamp(Math.abs(st.pos - Math.round(st.pos)) * 2.6, 0, 1)) * (st.reduced ? 1 : smooth(0.9, 1.6, intro)) * (st.capA === undefined ? 1 : st.capA));
    luminary(ctx, L, st, sk, peek);
    timeReadout(ctx, L, st, sk, peek);
    grabber(ctx, L, st, sk, st.share || (st.mood && st.mood.a > 0.5) ? 0 : 1);
    L.mood = moodScreen(ctx, L, st);
    ceremony(ctx, L, st);
    return L;
  }
  // What is under a point: a sign, a planet, one of the charms, the middle of the wheel, the cloth, a card to bring forward, the handle, or nothing.
  function hit(L, st, x, y) {
    if (st.mood && L.mood) {
      var M = L.mood, b = M.ok;
      if (x >= b.x && x <= b.x + b.w && y >= b.y - 6 && y <= b.y + b.h + 6) return { zone: 'ok' };
      for (var j = 0; j < M.list.length; j++) { var c = M.list[j]; if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) return { zone: 'cap', index: j }; }
      return { zone: y > M.cy - 150 * L.u && y < M.cy + 170 * L.u ? 'strip' : 'out' };
    }
    if (y > L.h - 62 * L.u && Math.abs(x - L.cx) < 80 * L.u) return { zone: 'grab' };
    if (st.peek > 0.5 && y > L.capTop - 6 * L.u) return { zone: 'time' };
    var order = [0, 1, 2, 3].sort(function (a, b) { return Math.abs(a - st.pos) - Math.abs(b - st.pos); }); // the one in front is asked first
    for (var n = 0; n < 4; n++) {
      var i = order[n], sl = slot(L, st, i); if (x < sl.x || x > sl.x + sl.w || y < sl.y || y > sl.y + sl.h) continue;
      if (sl.dim > 0.5) return { zone: 'side', index: i };
      var px = (x - sl.x) / (sl.w / K.W), py = (y - sl.y) / (sl.h / K.H), dx = px - K.CX, dy = py - K.CY, r = Math.sqrt(dx * dx + dy * dy), z = null;
      if (i === 0 && st.bzOn) z = { zone: 'bz' };
      else if (i === 0 && st.moon !== undefined && Math.hypot(px - K.ringPoint(st.moon, K.ROUT + 1.2 * K.U)[0], py - K.ringPoint(st.moon, K.ROUT + 1.2 * K.U)[1]) < 5.2 * K.U) z = { zone: 'core' }; // the Moon on the rim answers for itself
      else if (i === 0) { var ci = K.charmAt(px, py), pi = ci < 0 && st.planets ? K.planetAt(st.planets, px, py) : -1; if (ci >= 0) z = { zone: 'el', index: ci }; else if (pi >= 0) z = { zone: 'planet', index: pi }; else if (r > K.RCORE && r < K.ROUT + 5 * K.U) z = { zone: 'sign', index: P.signAt(Math.atan2(dy, dx)) }; }
      else if (st.asp && Math.abs(px - K.PEND.sky.x) < K.PEND.sky.dx + K.PEND.sky.r * 1.6 && Math.abs(py - K.PEND.sky.y) < K.PEND.sky.r * 2) z = { zone: 'asp' }; // the sky of the day, hung on the right
      else if (Math.hypot(px - (st.asp ? K.PEND.el.x : K.PEND.one.x), py - K.PEND.el.y) < 7 * K.U) z = { zone: 'el', index: -1 };
      if (!z) z = { zone: r <= K.RIN ? (i === 0 ? 'core' : 'pic') : 'win' };
      z.win = i; z.px = px; z.py = py; return z;
    }
    return { zone: 'sky' };
  }

  root.TSScene = { REVEAL: R_OPEN + 0.5, CEREMONY: CER, PEEL_T: PEEL_T, PEEL_BACK: PEEL_BACK, render: render, layout: layout, hit: hit, geo: geo, sky: sky, moonPhase: moonPhase, slot: slot, prepare: prepare, SERIF: SERIF, SANS: SANS, CAPS: CAPS };
})(typeof window !== 'undefined' ? window : this);
