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
    return K.picture({ ground: st.ground, mood: st.look, accent: st.accent, today: st.todayEl, sky: st.aspect, id: pk.item.id, kind: KIND[i - 1], zh: lb[0], en: lb[1], fonts: !!st.fonts, own: st.own ? !!st.own[pk.item.id] : undefined }); // own: whether this face may be cut with her picture of the thing (the page says; where it says nothing, whenever the picture has come)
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
  // Today's sky on the rim. The chart is the person's own until the bead is touched. From then, and for a few seconds after it is let alone, it is read as the day's: beside the
  // Sun and the Moon the other eight planets stand on the rim where they are today, each landing after the stage, a piece at a time. Those in the
  // house being read burn brighter; the one that decides how that house stands today is ringed, with the sign of its angle beside it.
  var TR_R = 3, TRSPR = {}, TRSPOT = {}, TR_ANGLE = { 0: 'conjunction', 60: 'sextile', 90: 'square', 120: 'trine', 180: 'opposition' };
  function trSprite(name) { var s = TRSPR[name]; if (s) return s; var r = TR_R * K.U, w = Math.ceil(r * 2.7), c = canvasOf(w * 2, w * 2), g = c.getContext('2d'); g.scale(2, 2); K.disc(g, w / 2, w / 2, r, K.PLANET[name], { glyph: name, glyphSize: 0.52 }); return (TRSPR[name] = { cv: c, w: w }); }
  function trSpots(list) { // where each of today's planets stands: on the outer rim, stepping inward where two would touch (the Sun and the Moon keep the rim)
    var key = list.map(function (p) { return Math.round(p.lon * 2); }).join(','); if (TRSPOT[key]) return TRSPOT[key];
    var r = TR_R * K.U, R0 = K.ROUT + 1.2 * K.U, tiers = [R0, R0 - 2.3 * r, R0 - 4.6 * r], used = [[], [], []], out = [];
    function lum(p) { return p.name === 'sun' || p.name === 'moon' ? 0 : 1; }
    list.map(function (p, i) { return i; }).sort(function (a, b) { return lum(list[a]) - lum(list[b]) || list[a].lon - list[b].lon; }).forEach(function (i) {
      var p = list[i], a = P.ringAngle(p.lon), t, k, ok;
      for (t = 0; t < 3; t++) { ok = true; for (k = 0; k < used[t].length; k++) if (Math.abs(E.mod(a - used[t][k] + PI, TAU) - PI) * tiers[t] < 2.5 * r) { ok = false; break; } if (ok || !lum(p)) break; }
      if (t > 2) t = 2; used[t].push(a); out[i] = { name: p.name, a: a, r: tiers[t], x: K.CX + tiers[t] * Math.cos(a), y: K.CY + tiers[t] * Math.sin(a), sign: Math.floor(E.mod(p.lon, 360) / 30), tier: t };
    });
    return (TRSPOT[key] = out);
  }
  function transitRing(ctx, st, lit) {
    var bd = st.bead, sky = bd && bd.sky, n = bd && bd.niche; if (!sky || !st.transit) return; // sky: { t0, until }: from the touch that called it up to a few seconds after the bead is let alone
    var still = !!st.reduced, c = still ? 9 : st.t - sky.t0, shut = sky.until === undefined || sky.until === null ? 0 : smooth(0, 0.5, st.t - sky.until), al = (1 - shut) * lit; if (al <= 0.01) return;
    var spots = trSpots(st.transit), lead = n && n.lead || null, bad = !!n && n.tone === 't', pulse = 0.5 + 0.5 * Math.sin(st.t * 2.6), r = TR_R * K.U, j = 0;
    ctx.save();
    spots.forEach(function (s) {
      if (s.name === 'sun' || s.name === 'moon') return; var c0 = c - 0.3 - (j++) * 0.07; if (c0 < 0) return;
      var k = still ? 1 : 1.34 - 0.34 * easeOut(c0 / 0.55), peak = still ? 0 : Math.max(0, 1 - c0 / 0.1), here = bd.sign === s.sign, led = !!(lead && lead.t === s.name), sp = trSprite(s.name), w = sp.w * k;
      if (s.tier) { var q = new Path2D(), R0 = K.ROUT + 1.2 * K.U; q.moveTo(K.CX + R0 * Math.cos(s.a), K.CY + R0 * Math.sin(s.a)); q.lineTo(s.x, s.y); ctx.globalAlpha = al; K.wire(ctx, q, 0.7, 0.6, true); } // one that has stepped inward keeps a thread to its place on the rim
      if (here || led) { ctx.globalCompositeOperation = 'lighter'; var col = led && bad ? [255, 128, 112] : [255, 226, 160], gr = ctx.createRadialGradient(s.x, s.y, r * 0.7, s.x, s.y, r * 2.8); gr.addColorStop(0, rgb(col, (0.36 + 0.24 * pulse) * al)); gr.addColorStop(1, rgb(col, 0)); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(s.x, s.y, r * 2.8, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
      ctx.globalAlpha = al * (here || led ? 1 : 0.9); ctx.drawImage(sp.cv, s.x - w / 2, s.y - w / 2, w, w); ctx.globalAlpha = al;
      if (led) { K.wire(ctx, K.circle(s.x, s.y, r * 1.36 * k), 1.3, 1); if (lead.kind === 'angle' && TR_ANGLE[lead.angle]) { var gx = K.CX + (s.r - 2.5 * r) * Math.cos(s.a), gy = K.CY + (s.r - 2.5 * r) * Math.sin(s.a); K.glyph(ctx, TR_ANGLE[lead.angle], gx, gy, r * 0.62, 1.5); } }
      if (peak > 0.01) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * peak; ctx.fillStyle = '#FFF4D8'; ctx.fill(K.star4(s.x, s.y, r * 3.4, 0.1)); ctx.beginPath(); ctx.arc(s.x, s.y, r * 1.2, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = al; }
    });
    ctx.restore();
  }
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
    if (lit > 0.02 && st.transit) transitRing(ctx, st, lit);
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
      if (i === 0) { layer(g, st, face.medals, 1.2, backOut((b - 0.05) / 0.5)); K.chartCharms({ today: st.todayW, you: st.youW }).forEach(function (h, j) { hung(g, st, h, j, charmDrop(st, j, b), 2); }); }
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
    if (up && b >= o.openT && st.bead && near > 0.3 && !(i === 0 && (bz || pre))) beadOn(g, st, made * o.lightUp * smooth(0.3, 0.9, near), i); // it is on every card that has been turned
    if (i === 0 && up && b >= o.openT) { if (bz || pre) bazi(g, st, px, pre); holdMark(g, st); }
    if (i === 0 && up && b >= o.openT && bz < 2 && st.ask) askOn(g, st, o); // she asks: her stage in the wheel, the calendar drum, the seal, the ten enamels (the last section of this file)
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
  // What moves in each painted window: light laid on the picture where the thing is, kept inside the arch. b: the window's box on the screen; places are fractions of it.
  function h01(n) { var s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
  function archClip(ctx, b) { var x0 = b.x + 0.07 * b.w, x1 = b.x + 0.93 * b.w, yb = b.y + 0.975 * b.h, ys = b.y + 0.3 * b.h, cx = b.x + b.w / 2; ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x0, ys); ctx.bezierCurveTo(x0, b.y + 0.17 * b.h, b.x + 0.3 * b.w, b.y + 0.07 * b.h, cx, b.y + 0.025 * b.h); ctx.bezierCurveTo(b.x + 0.7 * b.w, b.y + 0.07 * b.h, x1, b.y + 0.17 * b.h, x1, ys); ctx.lineTo(x1, yb); ctx.closePath(); ctx.clip(); }
  function glow(ctx, x, y, r, col, al) { if (al <= 0.004) return; var o = ctx.globalCompositeOperation, g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgb(col, al)); g.addColorStop(1, rgb(col, 0)); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = o; }
  function hair(ctx, x0, y0, x1, y1, col, a0, a1, w) { var g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, rgb(col, a0)); g.addColorStop(1, rgb(col, a1)); ctx.strokeStyle = g; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); } // a hair of light, fading along its length
  function spark(ctx, x, y, r, col, al, rot) { // a point of light as a jeweller cuts it: two hairs crossed, the upright one longer, each dying toward its tip, and a grain at the heart
    if (al <= 0.01 || r <= 0.2) return; var i, an, w = Math.max(0.7, r * 0.08), ln;
    for (i = 0; i < 4; i++) { an = (rot || 0) + i * Math.PI / 2; ln = r * (i % 2 ? 1 : 0.58); hair(ctx, x, y, x + ln * Math.cos(an), y + ln * Math.sin(an), col, al, 0, w); }
    ctx.fillStyle = rgb([255, 255, 255], al); ctx.beginPath(); ctx.arc(x, y, Math.max(0.6, r * 0.1), 0, TAU); ctx.fill();
  }
  function tear(ctx, x, y, r, col, al) { // a drop: pointed above, round below, a light in it
    ctx.fillStyle = rgb(col, al); ctx.beginPath(); ctx.moveTo(x, y - 2.3 * r); ctx.bezierCurveTo(x + 0.3 * r, y - 1.1 * r, x + r, y - 0.5 * r, x + r, y); ctx.arc(x, y, r, 0, Math.PI); ctx.bezierCurveTo(x - r, y - 0.5 * r, x - 0.3 * r, y - 1.1 * r, x, y - 2.3 * r); ctx.fill();
    ctx.fillStyle = rgb([255, 255, 255], al); ctx.beginPath(); ctx.arc(x - 0.3 * r, y - 0.15 * r, 0.3 * r, 0, TAU); ctx.fill();
  }
  function sheen(ctx, b, t, a) { // light crossing the glass, as when a cloud leaves the sun: one narrow band, seldom
    var k = (t % 7.5) / 2.4; if (k >= 1) return; var e = k * k * (3 - 2 * k), x = b.x - b.w * 1.1 + e * b.w * 2.6, g = ctx.createLinearGradient(x, b.y, x + b.w * 0.8, b.y + b.w * 0.5);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.44, rgb([255, 250, 232], 0.1 * a)); g.addColorStop(0.5, rgb([255, 255, 255], 0.26 * a)); g.addColorStop(0.56, rgb([255, 250, 232], 0.1 * a)); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(b.x, b.y, b.w, b.h);
  }
  function onFrame(s) { // a place on the window's frame: s from 0, the foot of its left side, up over the point, to 1, the foot of its right
    if (s < 0.33) return [0.045, 0.96 - s / 0.33 * 0.66]; if (s > 0.67) return [0.955, 0.3 + (s - 0.67) / 0.33 * 0.66];
    var k = (s - 0.33) / 0.34, right = k > 0.5, v, x, y; k = right ? (1 - k) * 2 : k * 2; v = 1 - k; x = v * v * v * 0.045 + 3 * v * v * k * 0.045 + 3 * v * k * k * 0.3 + k * k * k * 0.5; y = v * v * v * 0.3 + 3 * v * v * k * 0.17 + 3 * v * k * k * 0.06 + k * k * k * 0.012; return [right ? 1 - x : x, y];
  }
  /* What moves in a window is DRAWN, as the window is: flat colours one inside another, a line of gold round each piece, and it moves as drawings move,
     a frame at a time (twelve to the second), its shape a little different in every frame. Light (glow) is only ever laid under a drawn thing, never used instead of one. */
  function st12(t) { return Math.floor(t * 12) / 12; }
  function inkFill(ctx, pts, fill, al, line, lw) { poly(ctx, pts); ctx.fillStyle = rgb(fill, al); ctx.fill(); if (lw) { ctx.strokeStyle = rgb(line || GILT, al); ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); } } // a drawn piece: its colour, and the line round it
  function flameDrawn(ctx, x, base, h, w, lean, al, lw) { // a tongue of fire: dark red, orange in it, yellow in that, gold round the outside
    inkFill(ctx, G.tear(x, base - h, w, base, lean), [186, 44, 30], al, [255, 208, 130], lw); inkFill(ctx, G.tear(x + lean * 0.25, base - h * 0.68, w * 0.62, base, lean * 0.7), [246, 136, 42], al); inkFill(ctx, G.tear(x + lean * 0.1, base - h * 0.38, w * 0.3, base, lean * 0.4), [255, 232, 140], al);
  }
  function starDrawn(ctx, x, y, r, rot, fill, al, lw) { if (r < 0.3 || al <= 0.01) return; var p = [], i, an, q; for (i = 0; i < 8; i++) { an = rot - Math.PI / 2 + i * TAU / 8; q = i % 2 ? r * 0.24 : (i % 4 ? r * 0.6 : r); p.push(x + q * Math.cos(an), y + q * Math.sin(an)); } inkFill(ctx, p, fill, al, GILT, lw); } // a star cut from leaf: four points, the upright two longer
  function popDrawn(ctx, x, y, r, k, col, al, lw) { // a burst as an animator draws one: strokes flying out from a point, thinning, gone
    if (k <= 0 || k >= 1 || al <= 0.01) return; var i, an, q, r0 = r * (0.22 + 0.62 * k), r1 = r * Math.min(1, 0.5 + 0.8 * k);
    ctx.strokeStyle = rgb(col, al * (1 - k * k)); ctx.lineWidth = Math.max(0.6, lw * 2.4 * (1 - k)); ctx.lineCap = 'round'; ctx.beginPath(); for (i = 0; i < 8; i++) { an = i * TAU / 8 + 0.2; q = i % 2 ? 0.7 : 1; ctx.moveTo(x + r0 * q * Math.cos(an), y + r0 * q * Math.sin(an)); ctx.lineTo(x + r1 * q * Math.cos(an), y + r1 * q * Math.sin(an)); } ctx.stroke();
  }
  function ringDrawn(ctx, cx, cy, rx, ry, turn, col, al, lw) { // a ripple as the brush leaves it: three strokes of a round with gaps between, the middle one heavier
    if (al <= 0.01) return; ctx.strokeStyle = rgb(col, al); ctx.lineCap = 'round'; for (var i = 0; i < 3; i++) { var a0 = turn + i * TAU / 3 + 0.25; ctx.lineWidth = lw * (i === 1 ? 1.7 : 1.1); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, a0, a0 + TAU / 3 - 0.5); ctx.stroke(); }
  }
  function petalDrawn(ctx, x, y, sz, rot, flip, fill, al, lw) { // a petal coming down: it turns, and turning shows its edge
    if (al <= 0.01) return; var f = Math.max(0.2, Math.abs(flip)); ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(f, 1); ctx.beginPath(); ctx.moveTo(0, -sz); ctx.bezierCurveTo(sz * 0.9, -sz * 0.5, sz * 0.8, sz * 0.6, 0, sz); ctx.bezierCurveTo(-sz * 0.8, sz * 0.6, -sz * 0.9, -sz * 0.5, 0, -sz);
    ctx.fillStyle = rgb(fill, al); ctx.fill(); ctx.strokeStyle = rgb(GILT, al); ctx.lineWidth = lw; ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, -sz * 0.6); ctx.lineTo(0, sz * 0.75); ctx.stroke(); ctx.restore();
  }
  function curlDrawn(ctx, x, y, r, turns, dir, col, al, lw) { if (al <= 0.01) return; ctx.strokeStyle = rgb(col, al); ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.beginPath(); var n = Math.ceil(turns * 14), i, an, rr; for (i = 0; i <= n; i++) { an = dir * i / 14 * TAU - Math.PI / 2; rr = r * (1 - 0.86 * i / n); if (i) ctx.lineTo(x + rr * Math.cos(an), y + rr * Math.sin(an)); else ctx.moveTo(x + rr * Math.cos(an), y + rr * Math.sin(an)); } ctx.stroke(); } // a curl: of smoke, of breath
  var WINFX = {
    low: function (ctx, b, t, a, still) {
      var i, pass, lw = Math.max(0.7, b.w * 0.008), ts = still ? 0 : st12(t), fx0 = b.x + 0.52 * b.w, fy0 = b.y + 0.567 * b.h, n1 = Math.sin(ts * 9.1) * Math.sin(ts * 3.3), n2 = Math.sin(ts * 5.2) * Math.sin(ts * 1.9);
      glow(ctx, fx0, fy0 - b.h * 0.03, b.w * 0.24, [255, 196, 120], (0.2 + 0.08 * n1) * a);
      var fim = root.TSGuardian && root.TSGuardian.sheet('fx-flames');
      if (fim) fireTongue(ctx, fim, 3, fx0, fy0 + b.h * 0.004, b.h * 0.085 * (1 + 0.16 * n1), 0.1 * n2, ts, a, false, still ? 0 : b.w * 0.016); else flameDrawn(ctx, fx0, fy0, b.h * 0.064 * (1 + 0.2 * n1), b.w * 0.05, b.w * 0.032 * n2, a, lw); // the candle's flame: the painted one when it has come; it leans and lengthens a frame at a time
      if (still) return;
      var k = (t % 2.6) / 0.9; if (k < 1) flameDrawn(ctx, fx0 + b.w * 0.02 * Math.sin(ts * 7), fy0 - b.h * (0.062 + 0.05 * k), b.h * 0.024 * (1 - k), b.w * 0.022 * (1 - k), 0, a * (1 - k), lw * 0.8); // now and then a lick of it comes away and goes up
      var road = [[0.53, 0.5], [0.5, 0.42], [0.47, 0.34], [0.55, 0.27], [0.52, 0.2], [0.5, 0.14]], ph = (ts * 0.11) % 1, fade = 1 - ph * ph, N = 14; // smoke: a ribbon with a curl at its head, climbing the painted smoke
      var pos = function (s2) { var at = clamp(s2, 0, 1) * (road.length - 1), j = Math.min(road.length - 2, Math.floor(at)), f = at - j; return [b.x + (road[j][0] + (road[j + 1][0] - road[j][0]) * f) * b.w, b.y + (road[j][1] + (road[j + 1][1] - road[j][1]) * f) * b.h]; };
      ctx.lineCap = 'round';
      for (pass = 0; pass < 2; pass++) for (i = 0; i < N; i++) { var s0 = ph - 0.32 + 0.32 * i / N, s1 = ph - 0.32 + 0.32 * (i + 1) / N; if (s1 <= 0) continue; var p0 = pos(s0), p1 = pos(s1), wd = b.w * 0.036 * Math.sin((i + 0.5) / N * Math.PI * 0.8 + 0.3); ctx.strokeStyle = pass ? rgb([210, 210, 240], 0.9 * a * fade) : rgb([64, 62, 104], 0.85 * a * fade); ctx.lineWidth = wd + (pass ? 0 : lw * 2); ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke(); }
      var hp = pos(ph); curlDrawn(ctx, hp[0] + b.w * 0.04, hp[1], b.w * 0.05, 1.3, -1, [210, 210, 240], 0.9 * a * fade, lw * 1.6);
      for (i = 0; i < 7; i++) { // pearls: each a drawn drop with a light in it; where it meets the water a small crown, and one ring
        var per = 3.6 + 2.2 * h01(i * 3.7), p = ((t + h01(i * 7.3) * 9) % per) / per, x2 = b.x + (0.13 + 0.74 * h01(i * 1.9)) * b.w, y0 = b.y + (0.17 + 0.1 * h01(i * 4.1)) * b.h, y1 = b.y + (0.6 + 0.05 * h01(i * 2.7)) * b.h, r = b.w * 0.014;
        if (p < 0.8) { var e = p / 0.8, y2 = y0 + (y1 - y0) * e * e, al = Math.min(1, e * 6) * a; inkFill(ctx, G.tear(x2, y2 - r * 2.6, r, y2 + r, 0), [240, 240, 255], al, [214, 190, 130], lw * 0.8); ctx.fillStyle = rgb([255, 255, 255], al); ctx.beginPath(); ctx.arc(x2 - r * 0.3, y2 - r * 0.2, r * 0.3, 0, TAU); ctx.fill(); }
        else { var e2 = (p - 0.8) / 0.2; popDrawn(ctx, x2, y1, b.w * 0.06, e2, [236, 238, 255], a, lw * 0.8); ringDrawn(ctx, x2, y1, b.w * 0.08 * e2, b.w * 0.02 * e2, i, [226, 230, 255], 0.8 * (1 - e2) * a, lw); }
      }
    },
    tired: function (ctx, b, t, a, still) {
      var i, lw = Math.max(0.7, b.w * 0.008), ts = still ? 0 : st12(t), br = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.25); glow(ctx, b.x + 0.44 * b.w, b.y + 0.335 * b.h, b.w * (0.36 + 0.06 * br), [236, 226, 255], (0.1 + 0.14 * br) * a); // the moon breathes in its sleep
      [[0.5, 0.175, 0.07], [0.63, 0.275, 0.055], [0.78, 0.33, 0.045], [0.3, 0.2, 0.04]].forEach(function (s, j) { var tw = still ? 0.6 : Math.pow(Math.max(0, Math.sin(ts * 0.9 + j * 1.9)), 2); starDrawn(ctx, b.x + s[0] * b.w, b.y + s[1] * b.h, b.w * s[2] * (0.6 + 0.9 * tw), (j % 2 ? 1 : -1) * 0.14 * Math.sin(ts * 2 + j), [255, 244, 206], (0.3 + 0.7 * tw) * a, lw * 0.8); }); // its stars, cut from pale leaf, swell and settle in turn
      if (still) return;
      var k = (t % 3.8) / 2.6; if (k < 1) curlDrawn(ctx, b.x + (0.57 + 0.17 * k) * b.w, b.y + (0.33 - 0.075 * k) * b.h, b.w * (0.028 + 0.034 * k), 1.4, 1, [238, 228, 250], 0.9 * Math.sin(k * Math.PI) * a, lw * 1.5); // its breath: a small curl let out, drifting up and away
      for (i = 0; i < 5; i++) { var per = 7 + 4 * h01(i * 2.3), p = ((t + h01(i * 5.1) * 11) % per) / per; petalDrawn(ctx, b.x + (0.2 + 0.6 * h01(i * 8.7) + 0.05 * Math.sin(ts * 0.9 + i * 1.3)) * b.w, b.y + (0.45 + 0.47 * p) * b.h, b.w * 0.036, ts * 0.8 + i * 2, Math.cos(ts * 1.7 + i), [150, 34, 44], Math.sin(p * Math.PI) * a, lw * 0.8); } // petals of the poppies coming down, turning over
    },
    calm: function (ctx, b, t, a, still) {
      var i, lw = Math.max(0.7, b.w * 0.008), t8 = still ? 0 : Math.floor(t * 8) / 8, cx = b.x + 0.5 * b.w, cy = b.y + 0.566 * b.h, px = b.x + 0.455 * b.w, py = b.y + 0.517 * b.h;
      for (i = 0; i < 4; i++) { var p = still ? (i + 0.5) / 4 : (t8 * 0.12 + i / 4) % 1, e = 1 - (1 - p) * (1 - p); ringDrawn(ctx, cx, cy, b.w * (0.13 + 0.33 * e), b.w * (0.034 + 0.1 * e), i * 1.3 + p * 1.5, [232, 255, 244], 0.9 * (1 - p) * a, lw * (1.5 - 0.6 * p)); } // rings from the pearl, each three strokes of the brush, widening
      ctx.lineCap = 'round'; for (i = 0; i < 8; i++) { var wd = b.w * (0.05 + 0.06 * Math.sin(i * 0.45 + 0.3)), al = still ? 0.4 : Math.max(0, Math.sin(t8 * 1.6 - i * 0.7)), y = b.y + (0.632 + i * 0.0205) * b.h; if (al < 0.02) continue; ctx.strokeStyle = rgb([255, 252, 236], 0.9 * al * a); ctx.lineWidth = lw * 1.8; ctx.beginPath(); ctx.moveTo(cx - wd, y); ctx.lineTo(cx + wd, y); ctx.stroke(); } // the moon's road on the water: short strokes, a tremor going down them
      if (still) return;
      var k = (t % 5.2) / 0.8; if (k < 1) { popDrawn(ctx, px, py, b.w * 0.22, k, [255, 255, 244], a, lw); starDrawn(ctx, px, py, b.w * 0.1 * Math.sin(k * Math.PI), 0, [255, 255, 255], a, lw * 0.7); } // now and then the pearl catches the light
      var k2 = ((t + 2.6) % 5.2) / 1.6; if (k2 < 1) ringDrawn(ctx, cx, b.y + 0.22 * b.h, b.w * (0.17 + 0.11 * k2), b.w * (0.17 + 0.11 * k2), k2 * 2, [240, 255, 244], 0.75 * (1 - k2) * a, lw); // and the moon lets go a ring of its own
    },
    great: function (ctx, b, t, a, still) {
      var i, lw = Math.max(0.7, b.w * 0.008), ts = still ? 0 : st12(t), cx = b.x + 0.5 * b.w, cy = b.y + 0.425 * b.h;
      for (i = 0; i < 12; i++) { var an = i * TAU / 12 + TAU / 24 + ts * 0.05, wv = still ? 0.5 : 0.5 + 0.5 * Math.sin(ts * 1.6 - i * 1.05), r0 = b.w * 0.225, r1 = r0 + b.w * (0.09 + 0.2 * wv), hw = 0.085; inkFill(ctx, [cx + r0 * Math.cos(an - hw), cy + r0 * Math.sin(an - hw), cx + r1 * Math.cos(an), cy + r1 * Math.sin(an), cx + r0 * Math.cos(an + hw), cy + r0 * Math.sin(an + hw)], i % 2 ? [255, 238, 176] : [255, 206, 96], (0.5 + 0.45 * wv) * a, [255, 250, 220], lw * 0.8); } // shards of gold leaf standing out from the disc and drawing back, one after another round it
      for (i = 0; i < 8; i++) { var sa = i * TAU / 8 + TAU / 16, tw = still ? 0.3 : Math.pow(Math.max(0, Math.sin(ts * 1.4 - i * TAU / 8)), 4); starDrawn(ctx, cx + b.w * 0.335 * Math.cos(sa), cy + b.w * 0.335 * Math.sin(sa), b.w * (0.03 + 0.07 * tw), 0, [226, 255, 160], tw * a, lw * 0.7); } // the green stones flash in turn, round the clock
      if (still) return;
      popDrawn(ctx, cx, cy, b.w * 0.44, (t % 3.4) / 0.9, [255, 246, 206], a, lw * 1.2); // the disc strikes, like a gong
      for (i = 0; i < 7; i++) { var per = 5 + 3 * h01(i * 2.9), p = ((t + h01(i * 6.3) * 8) % per) / per, x = b.x + (0.16 + 0.68 * h01(i * 1.3) + 0.02 * Math.sin(ts * 1.2 + i)) * b.w, y = b.y + (0.9 - 0.62 * p) * b.h, sz = b.w * 0.016; inkFill(ctx, [x, y - sz * 1.6, x + sz, y, x, y + sz * 1.6, x - sz, y], [255, 236, 170], Math.sin(p * Math.PI) * a, [255, 252, 230], lw * 0.6); } // grains of gold going up
    },
    celebrating: function (ctx, b, t, a, still) {
      var i, j, pass, lw = Math.max(0.7, b.w * 0.008), ts = still ? 0 : st12(t);
      for (i = 0; i < 5; i++) { var tw = still ? 0.4 : Math.pow(Math.max(0, Math.sin(ts * 1.8 - i * 0.9)), 3); starDrawn(ctx, b.x + (0.3 + i * 0.1) * b.w, b.y + 0.552 * b.h, b.w * (0.025 + 0.06 * tw), 0, [255, 250, 232], tw * a, lw * 0.7); } // light running along the rim of the glass
      if (still) return;
      [[0.3, 0.26, [255, 226, 150]], [0.7, 0.31, [255, 150, 156]], [0.5, 0.18, [255, 246, 220]]].forEach(function (s, n) { // three places above the glass where a burst opens, each in its turn: strokes flying out, a ring of grains after them, falling a little
        var k = ((t + n * 0.9) % 2.7) / 0.85, x = b.x + s[0] * b.w, y = b.y + s[1] * b.h; if (k >= 1) return; popDrawn(ctx, x, y, b.w * 0.2, k, s[2], a, lw * 1.3);
        for (var q = 0; q < 8; q++) { var an = q * TAU / 8 + 0.6, r = b.w * 0.25 * (1 - (1 - k) * (1 - k)); ctx.fillStyle = rgb(s[2], (1 - k) * a); ctx.beginPath(); ctx.arc(x + r * Math.cos(an), y + r * Math.sin(an) + b.w * 0.07 * k * k, b.w * 0.013 * (1 - k * 0.5), 0, TAU); ctx.fill(); }
      });
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (i = 0; i < 3; i++) { var x0 = b.x + (0.24 + 0.26 * i) * b.w, p = (ts * 0.15 + i * 0.37) % 1, y0 = b.y + (0.14 + 0.5 * p) * b.h, al = Math.sin(p * Math.PI) * a; // streamers: a ribbon each, coming down in bends
        for (pass = 0; pass < 2; pass++) { ctx.strokeStyle = pass ? rgb(i === 1 ? [240, 122, 132] : [255, 222, 140], al) : rgb([58, 18, 14], 0.85 * al); ctx.lineWidth = b.w * 0.022 + (pass ? 0 : lw * 1.6); ctx.beginPath(); for (j = 0; j <= 12; j++) { var s2 = j / 12, x = x0 + b.w * 0.05 * Math.sin(s2 * 7 + ts * 3 + i), y = y0 + b.h * 0.11 * s2; if (j) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); } }
      for (i = 0; i < 6; i++) { var per = 2.6 + 1.5 * h01(i * 3.1), p2 = ((t + h01(i * 4.9) * 4) % per) / per, bx = b.x + (0.36 + 0.28 * h01(i * 7.1) + 0.012 * Math.sin(ts * 4 + i)) * b.w, by = b.y + (0.545 - 0.11 * p2) * b.h, br = b.w * (0.012 + 0.012 * h01(i * 1.3)); ctx.strokeStyle = rgb([255, 244, 214], Math.sin(p2 * Math.PI) * a); ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(bx, by, br, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(bx, by, br * 0.55, -2.4, -1.2); ctx.stroke(); } // the wine sends up its beads, each with a light on its shoulder
      for (i = 0; i < 6; i++) { var pr = 4.5 + 2 * h01(i * 6.6), p3 = ((t + h01(i * 3.9) * 7) % pr) / pr, fx2 = b.x + (0.16 + 0.68 * h01(i * 1.7) + 0.04 * Math.sin(ts * 1.1 + i)) * b.w, fy2 = b.y + (0.2 + 0.62 * p3) * b.h, fw = Math.cos(ts * 3.1 + i * 2), sz = b.w * 0.022; inkFill(ctx, [fx2, fy2 - sz * 1.5, fx2 + sz * fw, fy2, fx2, fy2 + sz * 1.5, fx2 - sz * fw, fy2], [255, 226, 150], Math.sin(p3 * Math.PI) * a, [255, 250, 226], lw * 0.6); } // flakes of gold leaf turning over as they come down
    },
    restless: function (ctx, b, t, a, still) {
      var i, lw = Math.max(0.7, b.w * 0.008), ts = still ? 0 : st12(t), hx = b.x + 0.78 * b.w, hy = b.y + 0.565 * b.h, tx = b.x + 0.14 * b.w, ty = b.y + 0.2 * b.h, dx = hx - tx, dy = hy - ty, dl = Math.hypot(dx, dy), nx = -dy / dl, ny = dx / dl, back = Math.atan2(-dy, -dx);
      glow(ctx, hx, hy, b.w * 0.3, [255, 190, 110], 0.3 * a);
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(back + Math.PI / 2); // the comet burns: tongues of drawn fire streaming back from its head along its road
      var fim = root.TSGuardian && root.TSGuardian.sheet('fx-flames');
      [[-0.55, 0.26], [0.55, 0.26], [-0.27, 0.4], [0.27, 0.4], [0, 0.56]].forEach(function (f, j) { var fh = b.w * f[1] * (1 + (still ? 0 : 0.24 * Math.sin(ts * 8.3 + j * 1.7))), fr = f[0] + (still ? 0 : 0.1 * Math.sin(ts * 6 + j * 2)); if (fim) fireTongue(ctx, fim, j + 1, 0, b.w * 0.03, fh, fr, ts, a, j % 2 === 1, still ? 0 : b.w * 0.03); else { ctx.save(); ctx.rotate(fr); flameDrawn(ctx, 0, b.w * 0.02, fh * 0.8, b.w * 0.062, still ? 0 : b.w * 0.03 * Math.sin(ts * 5.1 + j), a, lw); ctx.restore(); } });
      ctx.restore();
      starDrawn(ctx, hx, hy, b.w * 0.13, still ? 0 : ts * 1.5, [255, 246, 214], a, lw); if (still) return;
      ctx.lineCap = 'round';
      for (i = 0; i < 6; i++) { var off = (h01(i * 4.7) - 0.5) * b.w * 0.2, sp = 0.5 + 0.5 * h01(i * 2.9), p = (ts * sp + h01(i * 8.3)) % 1, k = p * p, x1 = tx + dx * k + nx * off * (1 - k * 0.6), y1 = ty + dy * k + ny * off * (1 - k * 0.6), ln = 0.07 + 0.1 * p; ctx.strokeStyle = rgb([255, 228, 160], 0.9 * Math.sin(p * Math.PI) * a); ctx.lineWidth = b.w * 0.012 * (0.6 + p); ctx.beginPath(); ctx.moveTo(x1 - dx * ln, y1 - dy * ln); ctx.lineTo(x1, y1); ctx.stroke(); } // strokes of speed down its tail, quickening as they near the head
      for (i = 0; i < 9; i++) { var life = 0.8 + 0.5 * h01(i * 3.3), p2 = ((t + h01(i * 6.1) * 3) % life) / life, an = back + (h01(i * 2.9) - 0.5) * 1.6, d = b.w * (0.14 + 0.5 * h01(i * 7.7)) * p2, sx = hx + Math.cos(an) * d, sy = hy + Math.sin(an) * d, sz = b.w * 0.016 * (1 - p2 * 0.5); inkFill(ctx, [sx, sy - sz * 1.6, sx + sz, sy, sx, sy + sz * 1.6, sx - sz, sy], i % 2 ? [255, 190, 110] : [255, 240, 190], (1 - p2) * a, [255, 250, 226], lw * 0.5); } // sparks struck off it: small lozenges of leaf
    }
  };
  var FIRE_CUTS = [[0, 0, 98, 512], [150, 44, 109, 468], [321, 131, 132, 381], [494, 232, 144, 280], [684, 100, 127, 412], [844, 284, 92, 228]]; // where each painted tongue of fire stands on its sheet (docs/fx/flames.webp, 936 by 512): x, y, w, h
  function fireTongue(ctx, im, k, x, y, hh, rot, ts, a, flip, sway) { // one painted tongue, standing on (x, y), hh high, leaning by rot; moved as fire moves: laid down in bands, each carried sideways the more the higher it stands
    var c = FIRE_CUTS[k % FIRE_CUTS.length], n = 7, sh = c[3] / n, dh = hh / n, ww = hh * c[2] / c[3], i; if (a <= 0.01 || hh < 1) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); if (flip) ctx.scale(-1, 1); ctx.globalAlpha = a;
    for (i = 0; i < n; i++) { var v = 1 - (i + 0.5) / n, off = sway * v * v * Math.sin(ts * 5.1 + k * 1.3 - v * 3.5) + sway * 0.4 * v * Math.sin(ts * 8.7 + k * 2.9 + v * 6.1); ctx.drawImage(im, c[0], c[1] + i * sh, c[2], sh + 0.5, -ww / 2 + off, -hh + i * dh, ww, dh + 0.7); }
    ctx.restore();
  }
  function paintedFire(ctx, im, b, t, a, still) { // the fire about the restless window. It FOLLOWS THE ARCH, as fire climbing a frame does: tall and upright at the point, shorter and leaning outward down the shoulders and the sides; a second rank behind, larger and dimmer. Drawn before the window, so every tongue comes out from behind the frame
    var ts = still ? 0 : st12(t), row, i;
    ctx.save(); ctx.globalCompositeOperation = 'source-over';
    for (row = 0; row < 2; row++) {
      var n = row ? 15 : 10, list = []; for (i = 0; i < n; i++) list.push(i); list.sort(function (p, q) { return Math.abs(q / (n - 1) - 0.5) - Math.abs(p / (n - 1) - 0.5); }); // the outermost first, the middle ones over them
      list.forEach(function (k) {
        var u2 = k / (n - 1), P = onFrame(0.2 + 0.6 * u2), x = b.x + P[0] * b.w + (0.5 - P[0]) * b.w * 0.1, y = b.y + P[1] * b.h + b.w * 0.05, id = k * 5 + row * 3, c = FIRE_CUTS[id % FIRE_CUTS.length], prof = Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * u2)), 1.3);
        var hh = b.w * (0.2 + 0.4 * prof) * (0.6 + 0.4 * c[3] / 512) * (row ? 1 : 1.18) * (1 + (still ? 0 : 0.13 * Math.sin(ts * 7.3 + id * 1.9)));
        fireTongue(ctx, im, id, x, y, hh, (u2 - 0.5) * 1.5 + (still ? 0 : 0.07 * Math.sin(ts * 4.3 + id)), ts + row * 0.7, a * (row ? 1 : 0.55), k % 2 === 1, still ? 0 : b.w * 0.035);
      });
    }
    if (!still) for (i = 0; i < 10; i++) { var p = (t * (0.28 + 0.2 * h01(i * 2.7)) + h01(i * 5.9)) % 1, P2 = onFrame(0.26 + 0.48 * h01(i * 1.4)), sx = b.x + P2[0] * b.w + b.w * 0.05 * Math.sin(ts * 2 + i), sy = b.y + P2[1] * b.h - p * b.w * 0.9, sz = b.w * 0.016 * (1 - p * 0.6); inkFill(ctx, [sx, sy - sz * 1.7, sx + sz, sy, sx, sy + sz * 1.7, sx - sz, sy], i % 2 ? [255, 214, 130] : [255, 246, 214], (1 - p) * a, [255, 250, 226], Math.max(0.5, b.w * 0.005)); } // lozenges of leaf going up off it
    ctx.restore();
  }
  /* ---------- what stands about each painted window ----------
     Painted once (docs/fx/*.webp: rays, clouds, poppies, the water garden, the feast), in the windows' own hand, and set ROUND the window the way a border
     is set round a panel: a glory of rays behind the arch, clouds resting on its shoulders, flowers standing at the corners of its foot, ribbons hung from
     its shoulders. Never laid flat across it. The painting is the painter's; only the motion is code, and it moves as drawings move: twelve steps to the second. */
  var FXC = { // where each piece stands on its sheet: x, y, w, h; then where its foot is and where its top, as parts of its width
    props: [[0, 0, 130, 420, 0.496, 0.492, 0.26, 0.448], [138, 0, 150, 420, 0.49, 0.497, 0.215, 0.398], [296, 0, 125, 420, 0.492, 0.496, 0.218, 0.417], [429, 0, 117, 420, 0.487, 0.496, 0.25, 0.471], [554, 0, 189, 420, 0.397, 0.495, 0.192, 0.35], [751, 0, 161, 420, 0.41, 0.503, 0.346, 0.436], [920, 0, 170, 420, 0.479, 0.497, 0.145, 0.281], [1098, 0, 109, 420, 0.491, 0.495, 0.264, 0.519], [1215, 0, 157, 420, 0.538, 0.497, 0.277, 0.493], [1380, 0, 187, 420, 0.489, 0.497, 0.267, 0.329], [1575, 0, 203, 420, 0.49, 0.498, 0.199, 0.393], [1786, 0, 140, 420, 0.489, 0.496, 0.36, 0.59]], // the thing each of the twelve houses keeps, on a rod (docs/fx/props.webp): mirror, purse, letter, lantern, mask and rose, thread, rings, lock and key, ship, crown, cups, bed. x, y, w, h; where the rod's foot is; the middle of the thing itself (x, y); its height: as parts of the piece
    rays: [[0, 0, 61, 511, 0.492, 0.525], [69, 3, 60, 508, 0.492, 0.467], [137, 2, 69, 509, 0.486, 0.5], [214, 100, 71, 411, 0.486, 0.5], [293, 13, 61, 498, 0.492, 0.508], [362, 36, 76, 475, 0.48, 0.487]], // 0 2 4 straight and jewelled, 1 waved like a flame, 3 a dagger, 5 three together
    clouds: [[0, 183, 231, 81, 0.413, 0.374], [239, 0, 122, 264, 0.52, 0.627], [369, 141, 65, 123, 0.438, 0.7], [442, 94, 296, 170, 0.988, 0.275], [746, 4, 152, 260, 0.503, 0.503]], // 0 lying flat, 1 a column, 2 a wisp, 3 wide with a tail to its right, 4 one that rains pearls
    poppies: [[0, 0, 182, 510, 0.569, 0.673], [190, 42, 143, 468, 0.332, 0.381], [341, 2, 80, 508, 0.45, 0.5], [429, 127, 121, 383, 0.26, 0.754], [558, 380, 166, 130, 0.368, 0.56], [732, 397, 115, 113, 0.122, 0.379]], // 0 in flower, head to the left; 1 nodding, head to the right; 2 3 seed-heads; 4 5 petals
    water: [[0, 0, 169, 512, 0.278, 0.778], [177, 40, 91, 472, 0.099, 0.824], [276, 142, 55, 370, 0.355, 0.564], [339, 385, 194, 127, 0.631, 0.433], [541, 378, 225, 134, 0.431, 0.518], [774, 277, 87, 235, 0.498, 0.448]], // 0 a reed, plume to the right; 1 a cattail; 2 a lotus in bud; 3 a lotus open; 4 a leaf with a pearl on it; 5 a tuft
    feast: [[0, 119, 216, 293, 0.5, 0.5], [224, 148, 177, 264, 0.503, 0.506], [409, 268, 115, 144, 0.5, 0.5], [532, 0, 83, 412, 0.494, 0.639], [623, 24, 86, 388, 0.471, 0.628], [717, 156, 120, 256, 0.408, 0.508]] // 0 1 2 bursts: gold, red, a small pale one; 3 4 ribbons, gold and red; 5 a sprig of pomegranates
  };
  // One painted piece, moved by hand: laid down in bands across its height, each band carried sideways the more the farther it is from where the piece is held.
  // o: x, y where it is held; h its height on the screen; rot; a; flip; sway: how far its free end is carried; ts: the stepped clock; seed; rate; curl: how the
  // bend lags along its length; hang: held by its top (a ribbon) and not by its foot; mid: held by its middle (a cloud, a burst): then it only boils a little.
  function piece(ctx, im, c, o) {
    var hh = o.h, a = o.a; if (!(a > 0.01) || hh < 1) return;
    var sw = o.sway || 0, n = sw ? Math.max(6, Math.min(44, Math.round(hh / 5))) : 1, sh = c[3] / n, dh = hh / n, ww = hh * c[2] / c[3], ax = (o.mid ? 0.5 : o.hang ? c[5] : c[4]) * ww, y0 = o.mid ? -hh / 2 : o.hang ? 0 : -hh,
      rate = o.rate || 1, lag = o.curl === undefined ? 2.2 : o.curl, sd = o.seed || 0, i, v, off;
    ctx.save(); ctx.translate(o.x, o.y); if (o.rot) ctx.rotate(o.rot); if (o.flip) ctx.scale(-1, 1); ctx.globalAlpha = Math.min(1, a);
    for (i = 0; i < n; i++) {
      v = o.mid ? 1 : o.hang ? (i + 0.5) / n : 1 - (i + 0.5) / n;
      off = !sw ? 0 : o.mid ? sw * Math.sin(o.ts * rate + sd + i / n * lag) : sw * v * v * Math.sin(o.ts * rate + sd - v * lag) + sw * 0.22 * v * Math.sin(o.ts * rate * 2.3 + sd * 1.7 + v * 4.1);
      ctx.drawImage(im, c[0], c[1] + i * sh, c[2], sh + (n > 1 ? 0.5 : 0), -ax + off, y0 + i * dh, ww, dh + (n > 1 ? 0.6 : 0));
    }
    ctx.restore();
  }
  function framePt(b, s) { // a place on the window's frame, and which way is out from it there
    var P = onFrame(s), Q = onFrame(Math.min(1, s + 0.012)), R = onFrame(Math.max(0, s - 0.012)), tx = (Q[0] - R[0]) * b.w, ty = (Q[1] - R[1]) * b.h, l = Math.hypot(tx, ty) || 1; return { x: b.x + P[0] * b.w, y: b.y + P[1] * b.h, nx: ty / l, ny: -tx / l };
  }
  function lozenge(ctx, x, y, sz, turn, fill, al, lw) { inkFill(ctx, [x, y - sz * 1.6, x + sz * turn, y, x, y + sz * 1.6, x - sz * turn, y], fill, al, [255, 250, 226], lw); } // a flake of leaf, seen more or less edge-on as it turns
  var AROUND = {
    // A good day: a glory. Rays stand out from behind the whole frame, long ones and between them short ones, the longest over the point; a swell runs round them, and a light runs round their tips.
    great: { sheets: ['fx-rays'], back: function (ctx, S, b, t, a, still) {
      var im = S['fx-rays'], C = FXC.rays, ts = still ? 0 : st12(t), n = 27, mid = (n - 1) / 2, k, pass, lw = Math.max(0.5, b.w * 0.006);
      glow(ctx, b.x + b.w / 2, b.y + b.h * 0.34, b.w * 1.35, [255, 206, 120], (0.2 + (still ? 0 : 0.06 * Math.sin(ts * 1.3))) * a);
      for (pass = 0; pass < 2; pass++) for (k = 0; k < n; k++) {
        var long = (k - mid) % 2 === 0; if (long !== (pass === 1)) continue; // the short ones first, the long ones over them
        var u2 = k / (n - 1), F = framePt(b, 0.13 + 0.74 * u2), prof = 0.34 + 0.66 * Math.pow(Math.sin(Math.PI * u2), 1.15), wave = still ? 0.5 : 0.5 + 0.5 * Math.sin(ts * 2.4 - k * 0.55),
          wavy = !long && (k - mid + 1) % 4 === 0, c = long ? C[[0, 2, 4][Math.abs(k - mid) / 2 % 3]] : C[wavy ? 1 : Math.abs(k - mid) % 8 === 3 ? 5 : 3],
          len = b.w * (long ? 0.78 : wavy ? 0.54 : 0.42) * prof * (0.84 + 0.16 * wave), fx0 = F.x - F.nx * b.w * 0.07, fy0 = F.y - F.ny * b.w * 0.07;
        piece(ctx, im, c, { x: fx0, y: fy0, h: len, rot: Math.atan2(F.nx, -F.ny), a: a, sway: wavy && !still ? b.w * 0.016 : 0, ts: ts, seed: k, rate: 7, curl: 5 });
        if (long && !still && wave > 0.84) starDrawn(ctx, fx0 + F.nx * len, fy0 + F.ny * len, b.w * 0.075 * (wave - 0.84) / 0.16, 0, [255, 250, 226], a, lw);
      }
    } },
    // A low day: weather. A column of cloud stands behind each side; clouds rest on the shoulders of the arch, one of them raining pearls; pearls come down outside the glass; mist lies across the foot.
    low: { sheets: ['fx-clouds'], back: function (ctx, S, b, t, a, still) {
      var im = S['fx-clouds'], C = FXC.clouds, ts = still ? 0 : st12(t), dr = function (sd, amp) { return still ? 0 : b.w * amp * Math.sin(ts * 0.33 + sd); };
      piece(ctx, im, C[1], { x: b.x - b.w * 0.1 + dr(1, 0.03), y: b.y + b.h * 0.47, h: b.h * 0.4, a: a * 0.9, mid: 1, sway: still ? 0 : b.w * 0.012, ts: ts, seed: 1, rate: 1.1, curl: 5 });
      piece(ctx, im, C[1], { x: b.x + b.w * 1.12 + dr(2.6, 0.03), y: b.y + b.h * 0.6, h: b.h * 0.34, a: a * 0.8, mid: 1, flip: 1, sway: still ? 0 : b.w * 0.012, ts: ts, seed: 4, rate: 0.9, curl: 5 });
    }, front: function (ctx, S, b, t, a, still) {
      var im = S['fx-clouds'], C = FXC.clouds, ts = still ? 0 : st12(t), i, lw = Math.max(0.6, b.w * 0.007), dr = function (sd, amp) { return still ? 0 : b.w * amp * Math.sin(ts * 0.42 + sd); }, bob = function (sd) { return still ? 0 : b.h * 0.004 * Math.sin(ts * 0.9 + sd); };
      if (!still) for (i = 0; i < 12; i++) { // pearls of rain, outside the glass on either hand: each a drawn drop with a light in it; where it lands, a small crown and one ring
        var left = i % 2 === 0, per = 2.6 + 1.8 * h01(i * 3.7), p = ((t + h01(i * 7.3) * 9) % per) / per, x = left ? b.x - b.w * (0.06 + 0.42 * h01(i * 1.9)) : b.x + b.w * (1.06 + 0.42 * h01(i * 2.3)), y0 = b.y + b.h * (0.2 + 0.1 * h01(i * 4.1)), y1 = b.y + b.h * (0.985 + 0.03 * h01(i * 2.7)), r = b.w * 0.016;
        if (p < 0.82) { var e = p / 0.82, y = y0 + (y1 - y0) * e * e, al = Math.min(1, e * 7) * a; inkFill(ctx, G.tear(x, y - r * 2.6, r, y + r, 0), [240, 240, 255], al, [214, 190, 130], lw * 0.8); ctx.fillStyle = rgb([255, 255, 255], al); ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.2, r * 0.3, 0, TAU); ctx.fill(); }
        else { var e2 = (p - 0.82) / 0.18; popDrawn(ctx, x, y1, b.w * 0.07, e2, [236, 238, 255], a, lw * 0.8); ringDrawn(ctx, x, y1, b.w * 0.1 * e2, b.w * 0.024 * e2, i, [226, 230, 255], 0.8 * (1 - e2) * a, lw); }
      }
      piece(ctx, im, C[0], { x: b.x + b.w * 0.06 + dr(0.4, 0.035), y: b.y + b.h * 0.972 + bob(1), h: b.w * 0.36, a: a, mid: 1, sway: still ? 0 : b.w * 0.008, ts: ts, seed: 2, rate: 1.3, curl: 4 }); // mist across the foot
      piece(ctx, im, C[0], { x: b.x + b.w * 0.98 + dr(2.2, 0.035), y: b.y + b.h * 0.982 + bob(2), h: b.w * 0.3, a: a * 0.95, mid: 1, flip: 1, sway: still ? 0 : b.w * 0.008, ts: ts, seed: 5, rate: 1.1, curl: 4 });
      piece(ctx, im, C[3], { x: b.x + b.w * 0.02 + dr(1.3, 0.03), y: b.y + b.h * 0.17 + bob(3), h: b.w * 0.56, a: a, mid: 1, flip: 1, sway: still ? 0 : b.w * 0.009, ts: ts, seed: 7, rate: 1.2, curl: 5 }); // on the left shoulder, its tail blowing away from the glass
      piece(ctx, im, C[4], { x: b.x + b.w * 1.0 + dr(3.1, 0.03), y: b.y + b.h * 0.215 + bob(4), h: b.w * 0.98, a: a, mid: 1, sway: still ? 0 : b.w * 0.007, ts: ts, seed: 9, rate: 1.4, curl: 3 }); // on the right shoulder, the one that rains pearls: they hang down the side of the frame
      if (!still) { var k = (t % 4.6) / 3.2; if (k < 1) piece(ctx, im, C[2], { x: b.x + b.w * (0.5 + 0.1 * Math.sin(ts * 0.7)), y: b.y - b.w * (0.1 + 0.34 * k), h: b.w * (0.3 + 0.12 * k), a: a * Math.sin(k * Math.PI) * 0.9, mid: 1, sway: b.w * 0.012, ts: ts, seed: 3, rate: 2, curl: 5 }); } // a wisp leaves the point of the arch now and then
    } },
    // A tired day: poppies. Seed-heads stand behind the foot, a poppy in flower at each corner nodding outward, a cloud lying low; petals come down, turning; small stars about the point, swelling and settling in turn.
    tired: { sheets: ['fx-poppies', 'fx-clouds'], back: function (ctx, S, b, t, a, still) {
      var im = S['fx-poppies'], C = FXC.poppies, ts = still ? 0 : st12(t), sw = still ? 0 : b.w * 0.045, lw = Math.max(0.5, b.w * 0.007);
      [[0.2, 0.06, 0.1], [0.33, 0.045, 1.7], [0.5, 0.075, 3.1], [0.66, 0.05, 4.4], [0.8, 0.06, 5.9]].forEach(function (s, j) { var F = framePt(b, s[0]), tw = still ? 0.6 : Math.pow(Math.max(0, Math.sin(ts * 0.8 + s[2])), 2), d = b.w * (0.16 + 0.05 * (j % 2)); starDrawn(ctx, F.x + F.nx * d, F.y + F.ny * d, b.w * s[1] * (0.6 + 0.9 * tw), 0.12 * Math.sin(ts * 2 + j), [255, 244, 206], (0.3 + 0.7 * tw) * a, lw); });
      piece(ctx, S['fx-clouds'], FXC.clouds[0], { x: b.x + b.w * 0.5 + (still ? 0 : b.w * 0.05 * Math.sin(ts * 0.3)), y: b.y + b.h * 0.965, h: b.w * 0.62, a: a * 0.85, mid: 1, sway: still ? 0 : b.w * 0.008, ts: ts, seed: 2, rate: 1, curl: 4 });
      piece(ctx, im, C[2], { x: b.x + b.w * 0.0, y: b.y + b.h * 1.0, h: b.h * 0.5, rot: -0.13, a: a, sway: sw, ts: ts, seed: 1.2, rate: 1.0 });
      piece(ctx, im, C[3], { x: b.x + b.w * 1.0, y: b.y + b.h * 1.0, h: b.h * 0.4, rot: 0.16, a: a, flip: 0, sway: sw, ts: ts, seed: 3.4, rate: 1.2 });
    }, front: function (ctx, S, b, t, a, still) {
      var im = S['fx-poppies'], C = FXC.poppies, ts = still ? 0 : st12(t), sw = still ? 0 : b.w * 0.05, i;
      piece(ctx, im, C[0], { x: b.x - b.w * 0.06, y: b.y + b.h * 1.03, h: b.h * 0.6, rot: -0.07, a: a, sway: sw, ts: ts, seed: 0.3, rate: 0.9 }); // in flower, at the left corner, its head hanging out and away
      piece(ctx, im, C[1], { x: b.x + b.w * 1.08, y: b.y + b.h * 1.03, h: b.h * 0.5, rot: 0.06, a: a, sway: sw, ts: ts, seed: 2.2, rate: 1.05 }); // nodding, at the right
      if (!still) for (i = 0; i < 6; i++) { // petals let go: each comes down past the glass, turning over as it comes
        var left = i % 2 === 0, per = 6 + 3.5 * h01(i * 2.3), p = ((t + h01(i * 5.1) * 11) % per) / per, x = left ? b.x - b.w * (0.5 - 0.42 * h01(i * 8.7)) : b.x + b.w * (1.08 + 0.42 * h01(i * 6.1)), y = b.y + b.h * (left ? 0.44 : 0.56) + b.h * (left ? 0.56 : 0.44) * p, turn = Math.cos(ts * 1.6 + i * 2.1);
        ctx.save(); ctx.translate(x + b.w * 0.07 * Math.sin(ts * 0.9 + i * 1.3), y); ctx.rotate(ts * 0.7 + i * 2); ctx.scale(Math.max(0.25, Math.abs(turn)) * (turn < 0 ? -1 : 1), 1); piece(ctx, im, C[4 + i % 2], { x: 0, y: 0, h: b.w * (0.15 + 0.05 * h01(i * 3.3)), a: a * Math.sin(p * Math.PI), mid: 1 }); ctx.restore();
      }
    } },
    // A calm day: still water. Reeds and cattails stand behind either side, leaning out; a lotus open at one corner of the foot, a leaf with its pearl and a bud at the other; rings go out on the water under them; small lights wander among the reeds.
    calm: { sheets: ['fx-water'], back: function (ctx, S, b, t, a, still) {
      var im = S['fx-water'], C = FXC.water, ts = still ? 0 : st12(t), sw = still ? 0 : b.w * 0.05;
      piece(ctx, im, C[0], { x: b.x + b.w * 0.02, y: b.y + b.h * 1.0, h: b.h * 0.66, rot: -0.05, a: a, flip: 1, sway: sw, ts: ts, seed: 0.5, rate: 0.8, curl: 1.8 });
      piece(ctx, im, C[1], { x: b.x - b.w * 0.02, y: b.y + b.h * 1.0, h: b.h * 0.44, rot: -0.16, a: a, flip: 1, sway: sw * 0.7, ts: ts, seed: 1.9, rate: 0.9, curl: 1.6 });
      piece(ctx, im, C[0], { x: b.x + b.w * 0.98, y: b.y + b.h * 1.0, h: b.h * 0.56, rot: 0.07, a: a, sway: sw, ts: ts, seed: 3.2, rate: 0.75, curl: 1.8 });
      piece(ctx, im, C[1], { x: b.x + b.w * 1.03, y: b.y + b.h * 1.0, h: b.h * 0.5, rot: 0.12, a: a, sway: sw * 0.7, ts: ts, seed: 4.4, rate: 0.85, curl: 1.6 });
    }, front: function (ctx, S, b, t, a, still) {
      var im = S['fx-water'], C = FXC.water, ts = still ? 0 : st12(t), t8 = still ? 0 : Math.floor(t * 8) / 8, i, lw = Math.max(0.6, b.w * 0.008), yf = b.y + b.h * 1.0, lx = b.x + b.w * 0.02, px = b.x + b.w * 1.0;
      [[lx, 0.2], [px, 0.62]].forEach(function (q, j) { for (i = 0; i < 3; i++) { var p = still ? (i + 0.5) / 3 : (t8 * 0.11 + i / 3 + q[1]) % 1, e = 1 - (1 - p) * (1 - p); ringDrawn(ctx, q[0], yf + b.w * 0.03, b.w * (0.3 + 0.42 * e), b.w * (0.06 + 0.085 * e), i * 1.3 + j + p * 1.5, [232, 255, 244], 0.8 * (1 - p) * a, lw * (1.4 - 0.6 * p)); } }); // rings on the water, each three strokes of the brush, widening from where the flower and the leaf sit
      piece(ctx, im, C[5], { x: b.x - b.w * 0.36, y: yf + b.w * 0.07, h: b.h * 0.2, a: a, sway: still ? 0 : b.w * 0.03, ts: ts, seed: 6, rate: 1.1 });
      piece(ctx, im, C[2], { x: b.x + b.w * 1.3, y: yf + b.w * 0.09, h: b.h * 0.3, rot: 0.08, a: a, sway: still ? 0 : b.w * 0.035, ts: ts, seed: 2.7, rate: 0.9, curl: 1.6 });
      piece(ctx, im, C[4], { x: px + (still ? 0 : b.w * 0.008 * Math.sin(ts * 0.8)), y: yf + b.w * 0.02 + (still ? 0 : b.w * 0.006 * Math.sin(ts * 1.1)), h: b.w * 0.42, a: a, mid: 1 });
      piece(ctx, im, C[3], { x: lx + (still ? 0 : b.w * 0.008 * Math.sin(ts * 0.7 + 2)), y: yf + (still ? 0 : b.w * 0.007 * Math.sin(ts * 1.0 + 1)), h: b.w * 0.44, a: a, mid: 1 });
      if (!still) for (i = 0; i < 6; i++) { // small lights among the reeds: each wanders, shows, and goes out
        var left = i % 2 === 0, per = 4.2 + 2.4 * h01(i * 3.1), p2 = ((t + h01(i * 4.7) * 7) % per) / per, fx2 = (left ? b.x - b.w * 0.3 : b.x + b.w * 1.3) + b.w * 0.22 * Math.sin(ts * 0.5 + i * 2.1), fy2 = b.y + b.h * (0.46 + 0.36 * h01(i * 2.9)) + b.w * 0.1 * Math.sin(ts * 0.8 + i), al = Math.pow(Math.sin(p2 * Math.PI), 2) * a;
        glow(ctx, fx2, fy2, b.w * 0.12, [214, 255, 170], 0.5 * al); starDrawn(ctx, fx2, fy2, b.w * 0.032, 0, [240, 255, 214], al, lw * 0.6);
      }
    } },
    // A day to celebrate: a feast. Bursts open behind the arch, one after another round it, each too large and too bright at first; ribbons hang from its shoulders and its sides and will not hang still; a sprig of pomegranates at either corner; leaf comes down.
    celebrating: { sheets: ['fx-feast'], back: function (ctx, S, b, t, a, still) {
      var im = S['fx-feast'], C = FXC.feast, ts = still ? 0 : st12(t);
      [[-0.5, 0.36, 0], [0.0, -0.16, 1], [0.5, -0.34, 2], [1.0, -0.1, 0], [1.5, 0.36, 1], [-0.34, -0.2, 2], [1.36, -0.24, 2]].forEach(function (s, j) { // seven places in the open sky over the arch and above the windows beside it; each bursts in its turn
        var x = b.x + b.w * s[0], y = b.y + b.w * s[1], big = b.w * (s[2] === 2 ? 0.42 : s[2] ? 0.76 : 0.88), k = still ? 0.4 : ((t + j * 0.47 + h01(j * 3.3) * 0.3) % 3.29) / 1.7; if (k >= 1 || (still && (j < 1 || j > 3))) return; // held still, three of them stand open
        var grow = k < 0.1 ? 0.3 + 0.9 * k / 0.1 : 1.2 - 0.2 * easeOut((k - 0.1) / 0.3), al = k < 0.55 ? 1 : 1 - (k - 0.55) / 0.45;
        if (!still && k < 0.16) glow(ctx, x, y, big * 0.9, [255, 236, 190], 0.5 * (1 - k / 0.16) * a);
        piece(ctx, im, C[s[2]], { x: x, y: y + (still ? 0 : b.w * 0.05 * k * k), h: big * grow, rot: (j % 2 ? 1 : -1) * 0.25 * Math.floor(k * 6) / 6, a: a * al, mid: 1 });
      });
    }, front: function (ctx, S, b, t, a, still) {
      var im = S['fx-feast'], C = FXC.feast, ts = still ? 0 : st12(t), i, lw = Math.max(0.5, b.w * 0.006);
      [[0.31, 3, 0.4, 0.3], [0.69, 4, 0.4, 2.1]].forEach(function (r) { var F = framePt(b, r[0]); piece(ctx, im, C[r[1]], { x: F.x + (r[0] < 0.5 ? -1 : 1) * b.w * 0.2, y: F.y + b.w * 0.02, h: b.h * r[2], a: a, hang: 1, flip: r[0] > 0.5, sway: still ? 0 : b.w * 0.06, ts: ts, seed: r[3], rate: 2.3, curl: 3.2 }); }); // ribbons: hung by the top, the free end let go
      piece(ctx, im, C[5], { x: b.x - b.w * 0.02, y: b.y + b.h * 1.02, h: b.h * 0.26, rot: -0.5, a: a, flip: 1, sway: still ? 0 : b.w * 0.025, ts: ts, seed: 1, rate: 1.3 });
      piece(ctx, im, C[5], { x: b.x + b.w * 1.02, y: b.y + b.h * 1.02, h: b.h * 0.26, rot: 0.5, a: a, sway: still ? 0 : b.w * 0.025, ts: ts, seed: 4, rate: 1.2 });
      if (!still) for (i = 0; i < 10; i++) { var left = i % 2 === 0, per = 3.6 + 2 * h01(i * 6.6), p = ((t + h01(i * 3.9) * 7) % per) / per, x = (left ? b.x - b.w * (0.08 + 0.45 * h01(i * 1.7)) : b.x + b.w * (1.08 + 0.45 * h01(i * 2.9))) + b.w * 0.04 * Math.sin(ts * 1.1 + i), y = b.y + b.h * (0.08 + 0.9 * p); lozenge(ctx, x, y, b.w * 0.024, Math.cos(ts * 3.1 + i * 2), i % 3 ? [255, 226, 150] : [240, 122, 132], Math.sin(p * Math.PI) * a, lw); } // flakes of leaf turning over as they come down on either hand
    } }
  };
  function around(ctx, key, b, t, a, still, front) { // what stands about a window: behind it (front: false) or before it. Says whether this window has its painted pieces yet
    var A = AROUND[key], T = root.TSGuardian, S = {}, i; if (!A || !T) return false;
    for (i = 0; i < A.sheets.length; i++) { S[A.sheets[i]] = T.sheet(A.sheets[i]); if (!S[A.sheets[i]]) return false; }
    var fn = A[front ? 'front' : 'back']; if (fn && a > 0.02) { ctx.save(); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.lineCap = 'round'; fn(ctx, S, b, t, a, still); ctx.restore(); }
    return true;
  }
  function winFx(ctx, key, b, t, a, still) {
    if (a <= 0.02 || !WINFX[key]) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; ctx.lineCap = 'round';
    if (!still) { var n = Math.floor(t / 0.85), k = t / 0.85 - n, p = onFrame(h01(n * 3.17 + 1)), e = Math.sin(k * Math.PI); spark(ctx, b.x + p[0] * b.w, b.y + p[1] * b.h, b.w * 0.09 * e, [255, 244, 214], 0.9 * e * a, 0); } // a pearl on the frame catches the light: one at a time, never the same one twice running
    archClip(ctx, b); if (!still) sheen(ctx, b, t, a); ctx.globalCompositeOperation = 'source-over'; WINFX[key](ctx, b, t, a, still); ctx.restore(); // what is in the window is drawn on it, as the window is drawn
  }
  /* ---------- how much is left: the second question, asked on a bar built of the card's own stuff ---------- */
  // A long bed between two gold wires, the Moon at its low end and the Sun at its high; leaf lies in it as far as a star set in enamel, which is
  // dragged. The leaf's metal is the mood's that was just given. All the rest is the person's own, as the card is: the room is the card's marble in
  // the colour of the day master, the bed and the star's enamel are cut from the same stone, and the arcs in the corners are the card's own wheel.
  // Nothing is worked out while it moves. Every piece is baked once (energySprites, energyRoom, cornerSprites: readyEnergy makes them in the pause
  // after the button is pressed) and a frame is those pieces laid down where the time says: st.t, against m.st0, when the question came.
  //
  // The metal is alive. It is molten, and the star is the stop that holds it in the bed: it has a top, which is never quite still (surface());
  // bands of light and shade and a few flakes of leaf go along it toward the star, and now and then a bead of light runs its whole length; it
  // breathes, and its glow on the wires and on the room breathes with it. Drawn along, it hangs back and then runs on (slosh()). How fast all of
  // this goes, and how bright it is, is the amount itself: little left is slow, dim and heavy, much is bright and quick (flowRate()).
  // The two wheels in the corners are geared to the bar: a whole run of the star turns them five twelfths of a turn, one tooth to each mark of
  // the scale, the two against each other, as a rack would turn a wheel on either side of it (gearTurn(), corners()).
  var EN_RUN = 108, EN_LH = 120, EN_HH = 12, EN_SPR = {}, EN_METAL = { calm: [[52, 50, 44], [150, 146, 134], [222, 218, 204], [255, 252, 240]], celebrating: [[58, 22, 16], [176, 96, 62], [236, 170, 120], [255, 230, 196]], restless: [[50, 14, 6], [164, 66, 26], [232, 128, 62], [255, 208, 150]], tired: [[38, 24, 12], [128, 92, 44], [196, 152, 86], [240, 214, 160]], low: [[18, 24, 38], [88, 108, 138], [168, 188, 214], [236, 244, 255]] };
  var EN_IN = { moon: 0.12, sun: 0.21, knob: 0.3 }, EN_LEAF = 480, EN_ROOM = null, EN_CORNER = null, EN_LIGHT = null, EN_BED = null; // EN_IN: when each piece lands after the bar has come, in seconds. EN_LEAF: how far the leaf runs before it repeats, in the bar's measure
  var EN_YT = -EN_HH + 1.3, EN_YB = EN_HH - 1.3, EN_GAP = 5, EN_STEP = 4, EN_BREATH = 1.5, EN_BEAD = 3.6, EN_YS = new Float32Array(64), EN_SL = new Float32Array(64), EN_TK = new Float64Array(41), EN_FX = new Float32Array(12), EN_FY = new Float32Array(12), EN_FL = new Float32Array(12); // the bed's own top and foot; how far below its top the metal lies at rest; the top of the metal is worked out every EN_STEP along it
  var EN_FA = 216, EN_FS = 184, EN_FB = 152, EN_MELT = 0.72, EN_STUD = [[-108, -19.5], [108, -19.5], [140.5, 0], [108, 19.5], [-108, 19.5], [-140.5, 0]]; // how far each of the two sheets that go along the metal runs before it comes round; the six studs of the frame, in the order a light goes round them
  var EN_OM = 10, EN_AL = 2.1, EN_C = 300, EN_GAIN = 0.5, EN_JUMP = 40; // the metal's swing: how fast (radians a second), how soon it dies (a second or so), how fast it runs along the bar, how much of it is seen, and the most one step of the star may throw it
  var EN_GEAR = TAU * 5 / 12, EN_NT = 96, EN_T0 = rad(28.9), EN_DRIFT = 0.012, EN_ROLL = TAU * 1.25; // the wheels: how far a whole run of the star turns them; their teeth (eight to a sign, and forty pass for the forty marks of the scale); where the first tooth stands (on a line between two signs of the painted ring); how fast they turn by themselves; how far the star itself rolls over a whole run
  function capsule(hl, hh) { var p = new Path2D(); p.moveTo(-hl + hh, -hh); p.lineTo(hl - hh, -hh); p.arc(hl - hh, 0, hh, -PI / 2, PI / 2); p.lineTo(-hl + hh, hh); p.arc(-hl + hh, 0, hh, PI / 2, PI * 1.5); p.closePath(); return p; }
  function toneOf(ground, s, l) { var T = P.TONE[ground] || [185, 1, 1]; return P.toRgb(T[0], clamp(s * T[1], 0, 1), clamp(l * T[2], 0, 1)); } // the day master's colour, this rich and this light: as paint.js turns the ground to it
  function crescent(r, bx, by, br) { // a disc with a bite out of it, as one path, so that a wire can be run round it
    var d = Math.sqrt(bx * bx + by * by), a = (r * r - br * br + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r * r - a * a)), ux = bx / d, uy = by / d, x1 = a * ux - h * uy, y1 = a * uy + h * ux, x2 = a * ux + h * uy, y2 = a * uy - h * ux, a1 = Math.atan2(y1, x1), a2 = Math.atan2(y2, x2), p = new Path2D();
    p.arc(0, 0, r, a1, a2 < a1 ? a2 + TAU : a2); p.arc(bx, by, br, Math.atan2(y2 - by, x2 - bx), Math.atan2(y1 - by, x1 - bx), true); p.closePath(); return p;
  }
  function lightSprites() { // light to lay under a drawn thing, warm and cool, and the long cross a jeweller's cut throws: made once
    if (EN_LIGHT) return EN_LIGHT;
    function soft(c0, c1) { var c = canvasOf(128, 128), g = c.getContext('2d'), rg = g.createRadialGradient(64, 64, 0, 64, 64, 64); rg.addColorStop(0, rgb(c0, 1)); rg.addColorStop(0.3, rgb(c1, 0.5)); rg.addColorStop(0.62, rgb(c1, 0.14)); rg.addColorStop(1, rgb(c1, 0)); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); return c; }
    var x = canvasOf(256, 256), g = x.getContext('2d'); g.translate(128, 128); var rg = g.createRadialGradient(0, 0, 0, 0, 0, 128); rg.addColorStop(0, 'rgba(255,255,250,1)'); rg.addColorStop(0.22, 'rgba(255,240,200,0.85)'); rg.addColorStop(1, 'rgba(255,226,160,0)');
    g.fillStyle = rg; g.fill(K.star4(0, 0, 126, 0.045)); g.rotate(PI / 4); g.fill(K.star4(0, 0, 58, 0.07));
    return (EN_LIGHT = { warm: soft([255, 252, 238], [255, 226, 160]), cool: soft([244, 250, 255], [196, 218, 255]), cross: x });
  }
  function energySprites(key, u, s, ground) { // baked once for a mood, a ground and a size
    var gk = P.TONE[ground] ? ground : 'none', id = key + '|' + gk + '|' + Math.round(u * 100) + '|' + s; if (EN_SPR[id]) return EN_SPR[id];
    if (Object.keys(EN_SPR).length > 5) EN_SPR = {};
    var M = P.mat, col = toneOf(gk, 0.82, 0.36), q = u * s, FW = 2 * EN_LH + 124, FH = 80, bed = capsule(EN_LH, EN_HH), i;
    function sheet(wu, hu, fn) { var c = document.createElement('canvas'); c.width = Math.ceil(wu * q); c.height = Math.ceil(hu * q); var g = c.getContext('2d'); g.scale(q, q); g.translate(wu / 2, hu / 2); fn(g); return c; }
    function lozenge(g, x, y, w, h) { g.fillStyle = K.goldFill(g, x - w, y - h, x + w, y + h); g.beginPath(); g.moveTo(x, y - h); g.lineTo(x + w, y); g.lineTo(x, y + h); g.lineTo(x - w, y); g.closePath(); g.fill(); }
    function stone(g, path, k, dark) { var mp = g.createPattern(P.marble(gk), 'repeat'); mp.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0])); g.fillStyle = mp; g.fill(path); if (dark) { g.fillStyle = rgb(INK, dark); g.fill(path); } } // the wheel's own marble, in the day master's colour
    var frame = sheet(FW, FH, function (g) {
      stone(g, bed, 0.34, 0.4); g.save(); g.clip(bed); // the bed: a hollow of that marble between the wires, shade under the upper one and a thread of light along the lower
      var hg = g.createLinearGradient(0, -EN_HH, 0, EN_HH); hg.addColorStop(0, 'rgba(2,2,4,0.72)'); hg.addColorStop(0.42, 'rgba(2,2,4,0.1)'); hg.addColorStop(0.84, 'rgba(2,2,4,0)'); hg.addColorStop(1, rgb(mix(col, IVORY, 0.4), 0.3)); g.fillStyle = hg; g.fillRect(-EN_LH, -EN_HH, 2 * EN_LH, 2 * EN_HH);
      g.strokeStyle = rgb(mix(col, IVORY, 0.45), 0.24); g.lineWidth = 0.5; for (i = 0; i < 5; i++) { g.beginPath(); for (var x = -EN_LH; x <= EN_LH; x += 6) g.lineTo(x, -8 + i * 4 + 2.2 * Math.sin(x * 0.045 + i * 1.3)); g.stroke(); } g.restore(); // fine lines lying in it like water
      g.strokeStyle = rgb(GILT, 0.62); g.lineWidth = 0.5; for (i = 0; i <= 40; i++) { var tx = -EN_RUN + i * 2 * EN_RUN / 40, tl = i % 10 === 0 ? 4.4 : i % 5 === 0 ? 3.2 : 1.9; g.beginPath(); g.moveTo(tx, -EN_HH - 1.5); g.lineTo(tx, -EN_HH - 1.5 - tl); g.moveTo(tx, EN_HH + 1.5); g.lineTo(tx, EN_HH + 1.5 + tl); g.stroke(); } // a scale between the two wires
      K.wire(g, bed, 0.9, 0.95); K.wire(g, capsule(EN_LH + 7.5, EN_HH + 7.5), 1.15, 0.95);
      [-0.5, 0.5].forEach(function (f) { [-1, 1].forEach(function (sg) { lozenge(g, f * 2 * EN_RUN, sg * (EN_HH + 7.5), 2.4, 4.2); }); });
      [-1, 1].forEach(function (sg) { var x = sg * (EN_LH + 7.5); g.fillStyle = K.goldFill(g, x - 8, -7, x + 8, 7); g.beginPath(); g.moveTo(x, -6.4); g.lineTo(x + sg * 9.5, 0); g.lineTo(x, 6.4); g.lineTo(x - sg * 3, 0); g.closePath(); g.fill(); K.bead(g, x + sg * 13, 0, 1.5, 1); }); // a point at either end
    });
    var cres = crescent(11, 5.6, -2.4, 9.4);
    var moon = sheet(34, 34, function (g) { g.fillStyle = 'rgba(8,5,2,0.5)'; g.save(); g.translate(0.6, 1); g.fill(cres); g.restore(); g.fillStyle = K.goldFill(g, -11, -11, 11, 11); g.fill(cres); K.wire(g, cres, 0.5, 0.9, true); }); // the Moon at the low end: a disc with a bite out of it
    var moonLit = sheet(34, 34, function (g) { g.save(); g.clip(cres); var pp = g.createPattern(M.pearlTile(), 'repeat'); pp.setTransform(new DOMMatrix([0.11, 0, 0, 0.11, 3, 5])); g.fillStyle = pp; g.fillRect(-12, -12, 24, 24); var rg = g.createRadialGradient(-5, -4, 0, -2, 0, 13); rg.addColorStop(0, 'rgba(255,255,250,0.5)'); rg.addColorStop(1, 'rgba(190,200,220,0.1)'); g.fillStyle = rg; g.fillRect(-12, -12, 24, 24); g.restore(); K.wire(g, cres, 0.55, 0.95, true); }); // and the same Moon lit: the painting's pearl laid in it
    var rays = sheet(38, 38, function (g) { g.fillStyle = K.goldFill(g, -12, -12, 12, 12); for (i = 0; i < 16; i++) { var a = i * TAU / 16, r0 = 8.6, r1 = i % 2 ? 12.4 : 15.2, wd = 0.11; g.beginPath(); g.moveTo(r0 * Math.cos(a - wd), r0 * Math.sin(a - wd)); g.lineTo(r1 * Math.cos(a), r1 * Math.sin(a)); g.lineTo(r0 * Math.cos(a + wd), r0 * Math.sin(a + wd)); g.closePath(); g.fill(); } }); // the Sun at the high end: its rays, which turn
    var sun = sheet(18, 18, function (g) { g.fillStyle = 'rgba(8,5,2,0.5)'; g.beginPath(); g.arc(0.5, 0.8, 6.8, 0, TAU); g.fill(); var rg = g.createRadialGradient(-2.3, -2.6, 0, 0, 0, 6.6); rg.addColorStop(0, '#FFF8DC'); rg.addColorStop(0.5, '#F6CE74'); rg.addColorStop(1, '#C0832A'); g.fillStyle = rg; g.beginPath(); g.arc(0, 0, 6.6, 0, TAU); g.fill(); g.lineWidth = 0.4; g.strokeStyle = 'rgba(60,34,8,0.8)'; g.stroke(K.circle(0, 0, 6.6)); K.wire(g, K.circle(0, 0, 4.1), 0.4, 0.7, true); K.bead(g, 0, 0, 1.2, 1); }); // and its face, made as the card makes the Sun that rides its rim
    var C = EN_METAL[key] || M.leaf, fw = 396, fh = 32, f = M.foil(fw, fh, 911 + key.length * 13), half = canvasOf(fw, fh), hx = half.getContext('2d'), im = hx.createImageData(fw, fh), d = im.data, c3 = [0, 0, 0], o;
    for (i = 0, o = 0; i < f.length; i++, o += 4) { M.ramp(C, clamp(0.52 + f[i] * 0.2, 0, 1), c3); d[o] = c3[0]; d[o + 1] = c3[1]; d[o + 2] = c3[2]; d[o + 3] = 255; } hx.putImageData(im, 0, 0);
    var leaf = canvasOf(2 * fw, fh), lg = leaf.getContext('2d'); lg.drawImage(half, 0, 0); lg.save(); lg.translate(2 * fw, 0); lg.scale(-1, 1); lg.drawImage(half, 0, 0); lg.restore(); // laid twice, the second time turned over: it can run on along the bar without a seam
    if (key === 'calm') { var pt = M.pearlTile(), pk = 2 * fw / (Math.round(2 * fw / (pt.width * 0.62)) * pt.width), pp = lg.createPattern(pt, 'repeat'); pp.setTransform(new DOMMatrix([pk, 0, 0, pk, 0, 0])); lg.fillStyle = pp; lg.fillRect(0, 0, 2 * fw, fh); } // a calm day lays pearl in the bed, not leaf: a whole number of its tiles to the run
    var soft = canvasOf(2 * fw / 6, fh / 4), sx = soft.getContext('2d'); sx.imageSmoothingQuality = 'high'; sx.drawImage(leaf, 0, 0, soft.width, soft.height); lg.imageSmoothingQuality = 'high'; lg.globalAlpha = EN_MELT; lg.drawImage(soft, 0, 0, 2 * fw, fh); lg.globalAlpha = 1; // it is molten: the creases of the leaf, the seams of the pearl, have run together, all but a memory of them
    var gl = lg.createLinearGradient(0, 0, 0, fh); gl.addColorStop(0.12, 'rgba(255,250,232,0.3)'); gl.addColorStop(0.5, 'rgba(255,250,232,0)'); gl.addColorStop(1, 'rgba(30,14,4,0.38)'); lg.fillStyle = gl; lg.fillRect(0, 0, 2 * fw, fh); // light on its back, shade along its foot
    var sheen = sheet(72, 2 * EN_HH, function (g) { g.transform(1, 0, -0.55, 1, 0, 0); var sg = g.createLinearGradient(-20, 0, 20, 0); sg.addColorStop(0, 'rgba(255,244,214,0)'); sg.addColorStop(0.36, 'rgba(255,246,222,0.14)'); sg.addColorStop(0.5, 'rgba(255,252,240,0.62)'); sg.addColorStop(0.64, 'rgba(255,246,222,0.14)'); sg.addColorStop(1, 'rgba(255,244,214,0)'); g.fillStyle = sg; g.fillRect(-22, -EN_HH, 44, 2 * EN_HH); }); // the bar of light that crosses the metal, on the slant
    var lip = sheet(18, 2 * EN_HH, function (g) { g.translate(23, 0); var rg = g.createRadialGradient(0, 0, 19.2, 0, 0, 27); rg.addColorStop(0, 'rgba(255,252,238,0.95)'); rg.addColorStop(0.22, 'rgba(255,240,200,0.34)'); rg.addColorStop(1, 'rgba(255,236,190,0)'); g.fillStyle = rg; g.fillRect(-32, -EN_HH, 18, 2 * EN_HH); }); // light along the edge of the metal where it runs in under the star: an arc, as the star's ring is round
    var ring = sheet(60, 66, function (g) {
      var sh = g.createRadialGradient(0.8, 2.4, 10, 0.8, 2.4, 25); sh.addColorStop(0, 'rgba(4,2,2,0.6)'); sh.addColorStop(1, 'rgba(4,2,2,0)'); g.fillStyle = sh; g.fillRect(-30, -33, 60, 66);
      [-1, 1].forEach(function (sg) { lozenge(g, 0, sg * 22.6, 3, 4.6); K.bead(g, 0, sg * 28.6, 1.5, 1); K.bead(g, -4.6, sg * 22.2, 0.9, 1); K.bead(g, 4.6, sg * 22.2, 0.9, 1); }); // a small crest above and below
      var rp = new Path2D(); rp.arc(0, 0, 19.5, 0, TAU); rp.moveTo(14, 0); rp.arc(0, 0, 14, 0, TAU, true); g.fillStyle = K.goldFill(g, -18, -18, 18, 18); g.fill(rp);
      var en = K.circle(0, 0, 14); stone(g, en, 0.26, 0); g.save(); g.clip(en); g.globalCompositeOperation = 'screen'; g.fillStyle = rgb(col, 0.42); g.fillRect(-14, -14, 28, 28); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.4; var tp = g.createPattern(P.tessera(), 'repeat'); tp.setTransform(new DOMMatrix([0.16, 0, 0, 0.16, 0, 0])); g.fillStyle = tp; g.fillRect(-14, -14, 28, 28); g.restore(); // enamel of the day master's colour, cut from the same marble, with the card's grain in it
      K.wire(g, K.circle(0, 0, 19.5), 0.9, 0.95); K.wire(g, K.circle(0, 0, 14), 0.75, 0.95); for (i = 0; i < 14; i++) K.bead(g, 16.75 * Math.cos(i * TAU / 14), 16.75 * Math.sin(i * TAU / 14), 0.85, 1);
    });
    var star = sheet(28, 28, function (g) { g.fillStyle = K.goldFill(g, -11, -11, 11, 11); g.fill(K.star4(0, 0, 12, 0.2)); g.save(); g.rotate(PI / 4); g.fill(K.star4(0, 0, 6.8, 0.26)); g.restore(); K.bead(g, 0, 0, 1.4, 1); }); // the star that is dragged: it turns, so it has a sheet to itself
    var spark = sheet(14, 14, function (g) { var p = K.star4(0, 0, 6, 0.22); g.fillStyle = '#FFF3CF'; g.fill(p); g.lineWidth = 0.5; g.lineJoin = 'round'; g.strokeStyle = rgb([206, 150, 60]); g.stroke(p); g.fillStyle = '#FFFFFF'; g.fill(K.star4(0, 0, 2.6, 0.3)); }); // what the star throws off when it is drawn along: a flake of leaf, pale inside a gold line
    var glint = sheet(14, 14, function (g) { g.fillStyle = '#FFF6DC'; g.fill(K.star4(0, 0, 6.5, 0.2)); }); // a glint on the metal
    // What makes the metal molten. Two sheets that go along it, each coming round on itself: broad bands of its own light and its own shade lying on the slant, and fine veins of
    // light, as the lines in the empty bed are, but bright. Both are read off a soft noise (field()), the bands where it is high or low, the veins where it crosses its middle.
    var hi = C[3], lo = C[0];
    function field(w, h, seed, nx, ny, slant) { // w by h values between 0 and 1 that come round along the length; slant: how far the top runs ahead of the foot
      var R = M.rng(seed), lat = [], o, x, y, out = new Float32Array(w * h);
      for (o = 0; o < 3; o++) { var a = new Float32Array((nx << o) * ((ny << o) + 1)); for (i = 0; i < a.length; i++) a[i] = R(); lat.push(a); }
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) { var v = 0, amp = 1, tot = 0;
        for (o = 0; o < 3; o++) { var ax = nx << o, ay = ny << o, fx = (x + slant * (y - h / 2)) / w * ax, fy = y / h * ay, kx = Math.floor(fx), ky = Math.min(ay - 1, Math.floor(fy)), ux = fx - kx, uy = fy - ky, T = lat[o]; ux = ux * ux * (3 - 2 * ux); uy = uy * uy * (3 - 2 * uy); kx = ((kx % ax) + ax) % ax; var k1 = (kx + 1) % ax, r0 = ky * ax, r1 = (ky + 1) * ax;
          v += amp * ((T[r0 + kx] * (1 - ux) + T[r0 + k1] * ux) * (1 - uy) + (T[r1 + kx] * (1 - ux) + T[r1 + k1] * ux) * uy); tot += amp; amp *= 0.5; }
        out[y * w + x] = v / tot; }
      return out;
    }
    function bands(len, seed, nx, ny, slant, fn) { var w = len * 2, h = 48, f = field(w, h, seed, nx, ny, slant), c = canvasOf(w, h), g = c.getContext('2d'), bi = g.createImageData(w, h), bd = bi.data; for (i = 0, o = 0; i < f.length; i++, o += 4) fn(f[i], bd, o); g.putImageData(bi, 0, 0); return c; }
    var dk = key === 'calm' ? [108, 110, 134] : mix(lo, C[1], 0.3), add = clamp(1.7 - 1.5 * (0.3 * C[2][0] + 0.59 * C[2][1] + 0.11 * C[2][2]) / 255, 0.42, 1); // the shade of this metal (a pearl's is cool); add: how much light can still be laid on it before it burns out, less for a pale metal
    var shade = bands(EN_FA, 77 + key.length * 7, 6, 2, 1.1, function (v, bd, o) { var k = smooth(0.48, 0.27, v); bd[o] = dk[0]; bd[o + 1] = dk[1]; bd[o + 2] = dk[2]; bd[o + 3] = 150 * k; }); // where the metal is deep
    var shine = bands(EN_FS, 53 + key.length * 5, 5, 2, 1.3, function (v, bd, o) { var l = smooth(0.54, 0.74, v), c = key === 'calm' ? mix([255, 226, 232], [220, 248, 244], smooth(0.6, 0.8, v)) : hi; bd[o] = c[0]; bd[o + 1] = c[1]; bd[o + 2] = c[2]; bd[o + 3] = 170 * l; }); // where the light lies on it (on pearl it goes from rose to the green of water, as it does in a shell)
    var flowB = bands(EN_FB, 131 + key.length * 3, 5, 3, 1.5, function (v, bd, o) { var r = 1 - Math.abs(v - 0.5) / 0.03; r = r > 0 ? r * r : 0; bd[o] = hi[0]; bd[o + 1] = hi[1]; bd[o + 2] = hi[2]; bd[o + 3] = 235 * r; });
    var dusk = canvasOf(64, 64), dg = dusk.getContext('2d'), dr = dg.createRadialGradient(32, 32, 0, 32, 32, 32); dr.addColorStop(0, rgb(dk, 0.85)); dr.addColorStop(0.5, rgb(dk, 0.4)); dr.addColorStop(1, rgb(dk, 0)); dg.fillStyle = dr; dg.fillRect(0, 0, 64, 64); // shade to lay in the metal where it is thin: under the hollow of a wave
    var flake = sheet(8, 8, function (g) { var p = new Path2D(); p.moveTo(-3.2, 0.3); p.lineTo(-0.4, -2.3); p.lineTo(3.3, -0.5); p.lineTo(0.6, 2.4); p.closePath(); g.fillStyle = key === 'calm' ? K.goldFill(g, -3, -3, 3, 3) : rgb(mix(hi, [255, 255, 255], 0.55)); g.fill(p); g.lineWidth = 0.4; g.lineJoin = 'round'; g.strokeStyle = key === 'calm' ? 'rgba(96,58,14,0.9)' : rgb(mix(C[1], lo, 0.4), 0.9); g.stroke(p); }); // a flake of leaf that rides the metal: gold on pearl, pale on any other metal
    var glow = canvasOf(128, 128), gg = glow.getContext('2d'), gr = gg.createRadialGradient(64, 64, 0, 64, 64, 64), gc = mix(C[2], hi, 0.5); gr.addColorStop(0, rgb(mix(hi, [255, 255, 255], 0.4), 1)); gr.addColorStop(0.3, rgb(gc, 0.5)); gr.addColorStop(0.62, rgb(gc, 0.14)); gr.addColorStop(1, rgb(gc, 0)); gg.fillStyle = gr; gg.fillRect(0, 0, 128, 128); // the metal's own light, to lay under it on the room and in its heart
    var ticks = sheet(FW, FH, function (g) { g.strokeStyle = 'rgba(255,246,218,0.95)'; g.lineWidth = 0.62; g.shadowColor = 'rgba(255,208,120,0.95)'; g.shadowBlur = 2.4 * q; for (i = 0; i <= 40; i++) { var tx = -EN_RUN + i * 2 * EN_RUN / 40, tl = i % 10 === 0 ? 4.4 : i % 5 === 0 ? 3.2 : 1.9; g.beginPath(); g.moveTo(tx, -EN_HH - 1.5); g.lineTo(tx, -EN_HH - 1.5 - tl); g.moveTo(tx, EN_HH + 1.5); g.lineTo(tx, EN_HH + 1.5 + tl); g.stroke(); } }); // the same scale, lit: laid over the marks the metal has passed
    var tickHot = sheet(8, 18, function (g) { g.scale(0.36, 1); var rg = g.createRadialGradient(0, 0, 0, 0, 0, 8.6); rg.addColorStop(0, 'rgba(255,255,250,1)'); rg.addColorStop(0.35, 'rgba(255,238,196,0.85)'); rg.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = rg; g.fill(K.star4(0, 0, 8.6, 0.16)); }); // the light a mark throws as the star crosses it: a sliver, upright
    return (EN_SPR[id] = { frame: frame, moon: moon, moonLit: moonLit, rays: rays, sun: sun, leaf: leaf, sheen: sheen, lip: lip, ring: ring, star: star, spark: spark, glint: glint, shade: shade, shine: shine, flowB: flowB, dusk: dusk, lo: dk, add: add, flake: flake, glow: glow, ticks: ticks, tickHot: tickHot, hi: hi, FW: FW, FH: FH });
  }
  function energyRoom(L, st) { // the room of the second question: the card's own marble in the colour of the day master, nearer and darker. Baked once for a ground and a size
    if (!P.isReady || !P.isReady()) return null;
    var key = P.TONE[st.ground] ? st.ground : 'none', q = Math.min(2, root.devicePixelRatio || 1, Math.sqrt(2.6e6 / (L.w * L.h))), id = key + '|' + Math.round(L.w) + 'x' + Math.round(L.h) + '|' + q; if (EN_ROOM && EN_ROOM.id === id) return EN_ROOM.c; // on a very large window the sheet is kept to a few megabytes: marble this far out of focus can be stretched
    var c = canvasOf(L.w * q, L.h * q), g = c.getContext('2d'), w = c.width, h = c.height, f = P.bare(st.ground), k = Math.max(w / f.width, h / f.height) * 1.3, by = (L.h * 0.43 + 16 * L.u) * q;
    g.fillStyle = rgb(INK); g.fillRect(0, 0, w, h); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.globalAlpha = key === 'none' ? 0.3 : 0.94; g.drawImage(f, (w - f.width * k) / 2, (h - f.height * k) * 0.45, f.width * k, f.height * k); g.globalAlpha = 1; // with no day master the room keeps to a neutral dark
    var vg = g.createRadialGradient(w / 2, by, Math.min(w, h) * 0.18, w / 2, by, Math.max(w, h) * 0.82); vg.addColorStop(0, 'rgba(4,5,8,0.1)'); vg.addColorStop(0.5, 'rgba(4,5,8,0.46)'); vg.addColorStop(1, 'rgba(4,5,8,0.88)'); g.fillStyle = vg; g.fillRect(0, 0, w, h); // lightest where the bar lies, dark toward the corners
    EN_ROOM = { id: id, c: c }; return c;
  }
  function cornerSprites(L, st) { // the ring of the card's own wheel, whole, so that it can turn, and five bead chains, each on a sheet of its own, so that it can sway: baked once for a ground and a size
    var id = (st.ground || 'none') + '|' + Math.round(L.w) + 'x' + Math.round(L.h) + (root.TS_WHEEL_TONE === true ? '|w' : ''); if (EN_CORNER && EN_CORNER.id === id) return EN_CORNER;
    var u = L.u, plate = P.plate(st.ground), R1 = P.ROUT * 1.035, R0 = P.RIN * 0.985, rad = Math.min(L.w, L.h * 0.56) * 0.6, kk = rad / R1, out = rad + 25 * u, dp = Math.min(2, root.devicePixelRatio || 1), q = Math.min(dp, 620 / out), n = Math.ceil(2 * out * q), ring = canvasOf(n, n), g = ring.getContext('2d');
    g.translate(n / 2, n / 2); g.scale(q, q); g.save(); var rp = new Path2D(); rp.arc(0, 0, rad, 0, TAU); rp.moveTo(R0 * kk, 0); rp.arc(0, 0, R0 * kk, 0, TAU, true); g.clip(rp); g.drawImage(plate, P.CX - R1, P.CY - R1, 2 * R1, 2 * R1, -rad, -rad, 2 * rad, 2 * rad); g.restore(); // only the ring of it: the dark middle would be a hole in the page
    var r2 = rad + 22 * u, nd = Math.round(TAU * r2 / (6.2 * u)), per = TAU * r2 / nd; g.strokeStyle = rgb(GILT, 0.5); g.lineWidth = 0.6 * u; g.setLineDash([1.2 * u, per - 1.2 * u]); g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, r2, 0, TAU); g.stroke(); g.setLineDash([]); g.lineCap = 'butt'; // a dotted hair-line outside everything: a whole number of dots, so that no gap comes round
    var rb = rad + 9 * u, rt = rad + 15.5 * u, tp = TAU / EN_NT, ti, TONE = [[232, 190, 106], [216, 168, 80], [242, 211, 144], [204, 152, 64]]; // the crown: teeth of gold all the way round, each a little tessera of its own tone, a taller one with a bead on it between every two signs, so that the wheel is seen to be one of a train
    function pol(r, a) { return [r * Math.cos(a), r * Math.sin(a)]; }
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (ti = 0; ti < EN_NT; ti++) { var ta = EN_T0 + ti * tp, r1 = ti % 8 ? rt : rt + 2.4 * u, w0 = 0.27 * tp, w1 = 0.15 * tp, tooth = new Path2D(), A0 = pol(rb, ta - w0), A1 = pol(r1 - 1.5 * u, ta - w1), A2 = pol(r1 + 0.2 * u, ta - w1 * 0.8), A3 = pol(r1, ta), A4 = pol(r1 + 0.2 * u, ta + w1 * 0.8), A5 = pol(r1 - 1.5 * u, ta + w1), A6 = pol(rb, ta + w0), tn = TONE[Math.floor(rnd1(ti, 91) * 4)], tr = pol(rb, ta), tt = pol(r1, ta);
      tooth.moveTo(A0[0], A0[1]); tooth.lineTo(A1[0], A1[1]); tooth.quadraticCurveTo(A2[0], A2[1], A3[0], A3[1]); tooth.quadraticCurveTo(A4[0], A4[1], A5[0], A5[1]); tooth.lineTo(A6[0], A6[1]); tooth.closePath(); // a foot on the wire, two flanks leaning in, a round head
      var tg = g.createLinearGradient(tr[0], tr[1], tt[0], tt[1]); tg.addColorStop(0, rgb(mix(tn, [96, 58, 14], 0.42))); tg.addColorStop(0.55, rgb(tn)); tg.addColorStop(1, rgb(mix(tn, [255, 246, 214], 0.6))); g.fillStyle = tg; g.fill(tooth); g.lineWidth = 0.36 * u; g.strokeStyle = 'rgba(36,20,6,0.82)'; g.stroke(tooth);
      g.beginPath(); g.moveTo(A0[0], A0[1]); g.lineTo(A1[0], A1[1]); g.lineWidth = 0.3 * u; g.strokeStyle = 'rgba(255,244,210,0.55)'; g.stroke(); } // and a hair of light down one flank
    g.save(); g.scale(u, u); K.wire(g, K.circle(0, 0, rb / u), 0.9, 0.9); for (ti = 0; ti < EN_NT; ti += 8) K.bead(g, (rt / u + 4.1) * Math.cos(EN_T0 + ti * tp), (rt / u + 4.1) * Math.sin(EN_T0 + ti * tp), 1.15, 1); g.restore(); // the wire the teeth stand on
    var R = G.rng(20261210), k = u * 1.1, sx = L.w / k, chains = [];
    [18, 30, 46, sx - 74, sx - 58].forEach(function (x, j) { // the same five chains as P.mat.chains would hang in one go, the numbers drawn in the same order
      var first = -1, big = canvasOf(18 * k * dp, 336 * k * dp), bg = big.getContext('2d'); bg.scale(k * dp, k * dp); P.mat.chains(bg, [9], 4, function () { var v = R(); if (first < 0) first = v; return v; });
      var len = (8 + 26 * first) * K.U, hu = len + 26, c = canvasOf(18 * k * dp, hu * k * dp); c.getContext('2d').drawImage(big, 0, 0); // cut to its own length: a sheet is not carried about longer than its chain
      chains.push({ img: c, x: x * k, y: -4 * k, ox: 9 * k, oy: 4 * k, w: c.width / dp, h: c.height / dp, amp: (0.02 + 0.014 * rnd1(j, 31)) * (0.6 + 0.4 * Math.min(1, 160 / len)), rate: 2.1 / Math.sqrt(len / 60), ph: j * 1.9 }); // a longer chain swings more slowly
    });
    return (EN_CORNER = { id: id, ring: ring, out: out, rt: rt, chains: chains }); // rad: on a phone, six tenths of the width, as it was; on a window wider than it is tall the wheels are held to its height, or they would lie across the words
  }
  function gearTurn(e, since, still) { return (still ? 0 : since * EN_DRIFT) - EN_GEAR * (clamp(e, 0, 1) - 0.5); } // how far the wheels stand turned: by the star, exactly and at once, as a wheel in mesh is, and a very little by themselves
  function flowRate(e) { return 0.42 + 1.2 * clamp(e, 0, 1); } // how fast the metal's own time runs for this much, against the clock's: the page adds it up (m.flow), as it does the Sun's turning
  function corners(ctx, L, st, al, since, m, by) { // an arc of the card's own wheel in the upper right and the lower left, dim. They are geared to the bar: the star turns them, the two against each other, and left alone they turn very slowly. Bead chains from the top, swaying a degree or two, and swung when the wheels start and stop
    if (!P.isReady || !P.isReady()) return; var c = cornerSprites(L, st), LS = lightSprites(), still = !!st.reduced, t = st.t, u = L.u, e = clamp(m.e === undefined ? 0.5 : m.e, 0, 1), a = gearTurn(e, since, still), hist = still ? null : m.hist, tp = TAU / EN_NT, act = 0, j, k;
    var W = [[L.w * 1.1, -L.h * 0.035, 1], [-L.w * 0.1, L.h * 1.035, -1]]; // where each wheel turns, and which way
    W.forEach(function (w) { var dx = L.cx - w[0], dy = by - w[1], d = Math.sqrt(dx * dx + dy * dy); w[3] = Math.atan2(dy, dx); w[4] = w[0] + dx / d * (c.rt - 1.5 * u); w[5] = w[1] + dy / d * (c.rt - 1.5 * u); w[6] = 0; w[7] = 0; }); // w[3]: the bearing of the bar from the wheel; w[4], w[5]: the tooth that stands nearest the bar, where a wheel in mesh would be touched; w[6], w[7]: the light there
    function tooth(w, turn) { return (w[3] - w[2] * turn - EN_T0) / tp; } // which tooth stands at that place when the wheels are turned this far, and how far it is past it
    if (hist) for (k = hist.length - 1; k >= 0; k--) { var h = hist[k], age = t - h[0]; if (age > 0.5) break; if (age < 0) continue; act += Math.abs(h[2] - h[1]) * Math.exp(-age / 0.16);
      var s0 = h[0] - (m.st0 || 0), f = age < 0.045 ? 1 : Math.pow(Math.max(0, 1 - (age - 0.045) / 0.32), 2); if (f < 0.01) continue;
      W.forEach(function (w) { var n0 = Math.round(tooth(w, gearTurn(h[1], s0, false))), n1 = Math.round(tooth(w, gearTurn(h[2], s0, false))); if (n0 === n1) return; var lo = Math.min(n0, n1), hi = Math.max(n0, n1), sign = Math.floor(hi / 8) * 8 > lo ? 1 : 0.55; if (f * sign > w[6]) { w[6] = f * sign; w[7] = sign; } }); } // a tooth passed the bar in this step of the star: a catch of light there, a frame or two long, and its fall; more of it for the tall tooth between two signs
    ctx.save(); ctx.globalAlpha = al * (0.62 + 0.2 * clamp(act * 9, 0, 1)); // they wake a little while they are driven
    W.forEach(function (w) { ctx.save(); ctx.translate(w[0], w[1]); ctx.rotate(w[2] * a); ctx.drawImage(c.ring, -c.out, -c.out, 2 * c.out, 2 * c.out); ctx.restore(); });
    ctx.globalCompositeOperation = 'lighter';
    W.forEach(function (w) { var ph = tooth(w, a), near = Math.abs(ph - Math.round(ph)), tall = ((Math.round(ph) % 8) + 8) % 8 === 0, idle = still ? 0 : Math.max(0, 1 - near / 0.045) * (tall ? 1 : 0.6), lt = Math.max(w[6], 0.75 * idle); if (lt < 0.02) return; // left alone, each tooth catches the light for a moment as its point comes round to the bar: the room ticks, slowly
      var z = (w[7] === 1 || (tall && idle > w[6]) ? 46 : 30) * u * (0.72 + 0.28 * lt); lay(ctx, LS.warm, w[4], w[5], z * 0.62, z * 0.62, 0, al * 0.55 * lt); lay(ctx, LS.cross, w[4], w[5], z, z, w[3], al * lt); });
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = al * 0.62;
    for (j = 0; j < c.chains.length; j++) { var ch = c.chains[j], sw = 0;
      if (!still) { sw = ch.amp * (Math.sin(t * ch.rate + ch.ph) + 0.3 * Math.sin(t * ch.rate * 2.3 + ch.ph * 1.7));
        if (hist) { var om = ch.rate * 2.6, s = 0; for (k = hist.length - 1; k >= 0; k--) { var g = t - hist[k][0]; if (g > 3.2) break; if (g >= 0) s += (hist[k][2] - hist[k][1]) * Math.exp(-1.1 * g) * (Math.cos(om * g) + 1.1 / om * Math.sin(om * g)); } sw += (ch.x > L.w / 2 ? -1 : 1) * 0.07 * Math.tanh(s * 10); } } // each step of the star swings it, as the slosh swings the metal: so the chains hang back when the wheels start, and swing on when they stop
      ctx.save(); ctx.translate(ch.x, ch.y); if (sw) ctx.rotate(sw); ctx.drawImage(ch.img, -ch.ox, -ch.oy, ch.w, ch.h); ctx.restore(); }
    ctx.restore();
  }
  function readyEnergy(L, st, key) { if (!P.isReady || !P.isReady()) return; lightSprites(); energySprites(key || 'calm', L.u, Math.min(3, Math.max(2, Math.round(root.devicePixelRatio || 1))), st.ground); energyRoom(L, st); cornerSprites(L, st); } // everything the second question is made of, cut ahead: called in the pause after the first is answered
  function sunSpin(e) { return 0.5 * smooth(0.55, 0.9, e); } // how fast the Sun's rays turn for this much, in radians a second: the page adds it up (m.sunA), since a speed that changes cannot be read off the clock
  function lay(ctx, img, x, y, w, h, rot, al) { ctx.globalAlpha = al > 1 ? 1 : al < 0 ? 0 : al; if (rot) { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.restore(); } else ctx.drawImage(img, x - w / 2, y - h / 2, w, h); } // one baked piece, centred where it is wanted
  function landing(since, at) { return since < at ? -1 : clamp((since - at) / 0.45, 0, 1); } // what stands off the bar is not there, and then it is: -1 before, then 0 to 1 as it settles
  // The metal is carried by the star, and is heavy. Every step the star has taken (hist: when, from where, to where) leaves the metal behind by as much, and it swings back as a
  // weight on a spring does, dying in a second or so: so while the star is drawn along the metal hangs back from it, when the star stops the metal runs on and stands up against
  // it, and then it lies still. That is the swing at the star; further back along the bar it comes later (it runs at EN_C) and weaker. Worked out anew for every frame from the
  // list of steps, which the page keeps: so a frame is still a function of what it is handed.
  function slosh(hist, t, n, out) { // out[j]: how far the metal is thrown, in the bar's measure, j * EN_STEP behind the star
    var be = EN_AL / EN_OM, p = 0, zr = 0, zi = 0, m = hist ? hist.length : 0, j;
    for (j = n - 1; j >= 0; j--) { var dl = j * EN_STEP / EN_C, s = t - dl;
      while (p < m && hist[p][0] <= s) { var h = hist[p++], age = t - h[0], g = clamp((h[2] - h[1]) * 2 * EN_RUN, -EN_JUMP, EN_JUMP) * Math.exp(-EN_AL * age); zr += g * Math.cos(EN_OM * age); zi += g * Math.sin(EN_OM * age); }
      var eg = Math.exp(EN_AL * dl), cr = eg * Math.cos(EN_OM * dl), ci = -eg * Math.sin(EN_OM * dl); out[j] = -((zr * cr - zi * ci) + be * (zr * ci + zi * cr)); }
  }
  function surface(hist, t, tau, e, ke, still) { // the top of the metal, from the star back to the Moon's end: EN_YS[j] is where it stands j * EN_STEP behind the star. Says how many places
    var n = Math.min(63, Math.ceil((ke + EN_LH) / EN_STEP) + 1), amp = 0.6 + 0.9 * e, rest = EN_YT + EN_GAP - (still ? 0 : 0.8 * Math.sin(tau * EN_BREATH)), sl = !still && hist && hist.length > 0, j; // it breathes: the whole of it swells and sinks a hair
    if (sl) slosh(hist, t, n, EN_SL);
    for (j = 0; j < n; j++) { var d = j * EN_STEP, w, s = 0;
      if (still) w = 0.6 * Math.cos(d * 0.0982);
      else { w = (0.5 + 0.5 * Math.exp(-d / 55)) * amp * (Math.cos(d * 0.0982) * Math.cos(tau * 3.6) + 0.65 * Math.cos(d * 0.1653 + 0.8) * Math.cos(tau * 5.6 + 1.1) + 0.25 * Math.cos(d * 0.2618 + tau * 7.5)); // a wave that stands in it, highest against the star, and never the same twice: two that stand, and a ripple that runs to the star
        if (sl) s = 7.5 * Math.tanh(EN_GAIN * EN_SL[j] * (1.25 * Math.exp(-d / 70) - 0.25) / 7.5); } // and the swing: most against the star, and the other way far behind it, where what the star leaves piles up
      EN_YS[j] = clamp(rest - w - s, EN_YT + 0.35, EN_YB - 3); }
    return n;
  }
  function energyScreen(ctx, L, st, m, M) {
    var u = L.u, b = M.bar, e = clamp(m.e === undefined ? 0.5 : m.e, 0, 1), key = m.moodKey || 'calm', s = Math.min(3, Math.max(2, Math.round(root.devicePixelRatio || 1))), sp = energySprites(key, u, s, st.ground), LS = lightSprites(), cx = L.cx, cy = b.y + b.h / 2, still = !!st.reduced, t = st.t, A = m.a,
      since = still ? 99 : Math.max(0, t - (m.st0 || 0)), late = m.touched ? 99 : since, set = easeOut(since / 0.55), sc = 1 + 0.045 * (1 - set), kx = b.x + e * b.w, ke = (kx - cx) / u, lo = 1 - smooth(0.1, 0.45, e), hi = smooth(0.55, 0.9, e), i; // lo, hi: how far the star is toward the Moon's end, toward the Sun's; between them both are 0 and both lights rest
    var rm = energyRoom(L, st); ctx.globalAlpha = A; if (rm) ctx.drawImage(rm, 0, 0, L.w, L.h); else { ctx.fillStyle = rgb(INK); ctx.fillRect(0, 0, L.w, L.h); }
    corners(ctx, L, st, A, since, m, cy);
    ctx.globalAlpha = A;
    if (m.titleZ) txt(ctx, m.titleZ, cx, cy - 168 * u, { font: '600 ' + 21 * u + 'px ' + SERIF, color: rgb(IVORY), sp: 1 * u });
    if (m.titleE) txt(ctx, m.titleE, cx, cy - (m.titleZ ? 144 : 160) * u, { font: 'italic 500 ' + (m.titleZ ? 16 : 22) * u + 'px ' + SERIF, color: rgb(IVORY, m.titleZ ? 0.8 : 1) });
    var wa = still || m.wordT === undefined || m.wordT === null ? 99 : t - m.wordT, wk = wa < 0 || wa > 0.6 ? 0 : 1 - easeOut(wa / 0.5), wf = wa < 0 || wa > 0.3 ? 0 : wa < 0.09 ? 1 : Math.pow(1 - (wa - 0.09) / 0.21, 2), wy = cy - 62 * u; // the words that say how much: when they change there is a flare two frames long, and they are there, a little too large, and settle
    function words(col, al) { if (m.wordZ) txt(ctx, m.wordZ, cx, cy - (m.wordE ? 74 : 62) * u, { font: '600 ' + 27 * u + 'px ' + SERIF, color: rgb(col, al), sp: 3 * u }); if (m.wordE) txt(ctx, m.wordE, cx, cy - (m.wordZ ? 50 : 60) * u, { font: 'italic 500 ' + (m.wordZ ? 18 : 26) * u + 'px ' + SERIF, color: rgb(col, al * (m.wordZ ? 0.85 : 1)) }); }
    ctx.save(); if (wk > 0.001) { ctx.translate(cx, wy); ctx.scale(1 + 0.07 * wk, 1 + 0.07 * wk); ctx.translate(-cx, -wy); }
    words([240, 206, 132], 1);
    if (wf > 0.004) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = A; words([255, 246, 220], 0.9 * wf); ctx.globalAlpha = A * 0.85 * wf; ctx.drawImage(LS.warm, cx - 120 * u, cy - (m.wordZ && m.wordE ? 46 : 56) * u, 240 * u, 6 * u); } // the flare: the words themselves too bright, and a thread of light under them, where a line would be ruled
    ctx.restore(); ctx.globalAlpha = A;

    ctx.save(); ctx.translate(cx, cy); ctx.scale(sc * u, sc * u); // from here in the bar's own measure, the middle of the bar at 0, 0
    // ---- the metal: its own time, its top, how hard it breathes ----
    var tau = still ? 0 : m.flow === undefined ? since * flowRate(e) : m.flow, hist = still ? null : m.hist, len = ke + EN_LH, lum = 0.5 + 0.65 * e, breath = still ? 0 : Math.sin(tau * EN_BREATH), n = surface(hist, t, tau, e, ke, still), rest = EN_YT + EN_GAP, j;
    function topAt(x) { var f = clamp((ke - x) / EN_STEP, 0, n - 1), k = Math.min(n - 2, Math.floor(f)); return n < 2 ? EN_YS[0] : lerp(EN_YS[k], EN_YS[k + 1], f - k); } // how high the metal stands at this place
    if (len > 8) { ctx.globalCompositeOperation = 'lighter'; lay(ctx, sp.glow, ke - len / 2, 8, len * 1.1 + 48, 64, 0, A * set * (0.1 + 0.34 * e) * (0.62 + 0.38 * breath)); ctx.globalCompositeOperation = 'source-over'; } // its light on the room, under the bar: more of it the more there is, and it swells as the metal does
    lay(ctx, sp.frame, 0, 0, sp.FW, sp.FH, 0, A);
    if (set < 0.995) { ctx.globalCompositeOperation = 'lighter'; lay(ctx, sp.frame, 0, 0, sp.FW, sp.FH, 0, A * 0.55 * (1 - set)); ctx.globalCompositeOperation = 'source-over'; } // too bright at first
    if (len > 8) { var fq = sp.frame.width / sp.FW, cw = Math.min(sp.FW, ke + sp.FW / 2); ctx.globalCompositeOperation = 'lighter'; // the wires beside the metal are lit by it as far as it reaches, and the marks of the scale it has passed are lit
      ctx.globalAlpha = A * (0.08 + 0.22 * e) * (0.7 + 0.3 * breath); ctx.drawImage(sp.frame, 0, 0, cw * fq, sp.frame.height, -sp.FW / 2, -sp.FH / 2, cw, sp.FH);
      ctx.globalAlpha = A * (0.42 + 0.4 * e); ctx.drawImage(sp.ticks, 0, (sp.FH / 2 - 20) * fq, cw * fq, 8.5 * fq, -sp.FW / 2, -20, cw, 8.5); ctx.drawImage(sp.ticks, 0, (sp.FH / 2 + 11.5) * fq, cw * fq, 8.5 * fq, -sp.FW / 2, 11.5, cw, 8.5); ctx.globalCompositeOperation = 'source-over'; } // (only the two rows of the sheet that have marks in them)
    ctx.save(); ctx.clip(EN_BED || (EN_BED = capsule(EN_LH - 1.3, EN_HH - 1.3)));
    ctx.beginPath(); ctx.moveTo(ke, EN_YB + 1.4); ctx.lineTo(ke, EN_YS[0]); var px = ke, py = EN_YS[0]; // its shape: the foot of the bed, the star, and its own top
    for (j = 1; j < n; j++) { var qx = ke - j * EN_STEP, qy = EN_YS[j]; ctx.quadraticCurveTo(px, py, (px + qx) / 2, (py + qy) / 2); px = qx; py = qy; } ctx.lineTo(px, py); ctx.lineTo(px, EN_YB + 1.4); ctx.closePath();
    ctx.save(); ctx.clip();
    function along(img, T, off, al) { ctx.globalAlpha = al > 1 ? 1 : al; for (var x0 = -EN_LH + E.mod(off, T) - T; x0 < ke; x0 += T) ctx.drawImage(img, x0, -EN_HH, T, 2 * EN_HH); }
    var run = E.mod(tau * 9, EN_LEAF); ctx.globalAlpha = A; ctx.drawImage(sp.leaf, -EN_LH + run - EN_LEAF, -EN_HH, EN_LEAF, 2 * EN_HH); if (run < 2 * EN_LH) ctx.drawImage(sp.leaf, -EN_LH + run, -EN_HH, EN_LEAF, 2 * EN_HH); // the metal itself goes toward the star, slowly
    if (e < 0.98) { ctx.globalAlpha = A; ctx.fillStyle = rgb(sp.lo, 0.34 * Math.pow(1 - e, 1.4)); ctx.fillRect(-EN_LH, -EN_HH, len, 2 * EN_HH); } // with little left it is dull
    along(sp.shade, EN_FA, tau * 20, A * (0.75 + 0.2 * e)); // bands of its own shade go along it, faster than it does
    for (j = 0; j * 16 < len - 4; j++) { var wy = rest - EN_YS[Math.min(n - 1, j * 4 + 2)]; if (wy < -0.25) lay(ctx, sp.dusk, ke - 8 - j * 16, 1, 34, 30, 0, A * Math.min(1, -wy / 2.6) * 0.62); } // where its top is hollow the metal is thin, and darker
    var bx = null, be = 0, ba = 0; if (!still && tau > 1.3 && len > 34) { var bk = E.mod(tau - 1.3, EN_BEAD) / 1.25; if (bk < 1) { bx = -EN_LH - 4 + bk * bk * (3 - 2 * bk) * (len - 14); be = Math.min(1, bk / 0.12) * (bk > 0.9 ? (1 - bk) / 0.1 : 1); } ba = bk < 1 ? smooth(0.8, 1, bk) : Math.max(0, 1 - (bk - 1) / 0.36); } // now and then a bead of light runs the whole length of it, to the star. bx: where it is; ba: the moment it gets there
    var nf = Math.min(11, Math.round(4 + 7 * e)), fw = 2 * EN_LH + 18; // flakes of leaf ride it: each lies at its own depth, turns over as it goes, and is gone under the star
    for (i = 0; i < nf; i++) { var fx = -EN_LH - 6 + E.mod(rnd1(i, 41) * fw + tau * (24 + 20 * rnd1(i, 43)), fw), fade = clamp((ke - 17 - fx) / 8, 0, 1) * clamp((fx + EN_LH + 4) / 8, 0, 1); EN_FL[i] = 0; if (fade <= 0) continue;
      var fy = lerp(topAt(fx), EN_YB, 0.16 + 0.7 * rnd1(i, 42)), tn = Math.cos(tau * (1.5 + 2.3 * rnd1(i, 44)) + i * 2.1), face = tn * tn, fz = 5 + 2.4 * rnd1(i, 45), lit = bx !== null ? Math.max(0, 1 - Math.abs(fx - bx) / 16) : 0;
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(rnd1(i, 46) * 3 + 0.25 * Math.sin(tau * 1.3 + i)); ctx.scale(0.22 + 0.78 * Math.abs(tn), 1); ctx.globalAlpha = Math.min(1, A * fade * (0.5 + 0.5 * face) * (0.55 + 0.45 * e + lit)); ctx.drawImage(sp.flake, -fz / 2, -fz / 2, fz, fz); ctx.restore();
      EN_FX[i] = fx; EN_FY[i] = fy; EN_FL[i] = fade * Math.max(lit, still ? 0 : Math.pow(face, 6) * lum); }
    ctx.globalCompositeOperation = 'lighter';
    along(sp.shine, EN_FS, tau * 36, A * sp.add * (0.34 + 0.66 * e)); // and bands of its light, faster again
    along(sp.flowB, EN_FB, tau * 56, A * (0.25 + 0.65 * e) * (0.5 + 0.5 * sp.add)); // and veins of light, fastest of all
    for (j = 0; j * 16 < len - 4; j++) { var wz = rest - EN_YS[Math.min(n - 1, j * 4 + 2)]; if (wz > 0.25) lay(ctx, sp.glow, ke - 8 - j * 16, 0, 40, 34, 0, A * Math.min(1, wz / 2.6) * 0.4 * lum * sp.add); } // and where its top stands high there is more of it, and it is brighter: so a wave is seen in the body of the metal as well as along its top
    if (len > 8) lay(ctx, sp.glow, ke - len / 2, 3, len * 1.25, 30, 0, A * sp.add * (0.05 + 0.22 * e) * (0.6 + 0.4 * breath)); // it glows from within, and that breathes too
    if (bx !== null) lay(ctx, sp.sheen, bx - 6, 0, 72, 2 * EN_HH, 0, A * 0.5 * be); // the light the bead throws down into the metal as it goes
    for (i = 0; i < nf; i++) if (EN_FL[i] > 0.05) { var gz = 9 * Math.min(1, EN_FL[i]); lay(ctx, sp.glint, EN_FX[i], EN_FY[i], gz, gz, 0, A * Math.min(1, EN_FL[i])); } // a flake catches the light as it turns its face up, and as the bead goes over it
    var surge = clamp((rest - EN_YS[0]) / 3, -1, 1); // how far the metal stands up against the star (or has sunk from it)
    if (ke > -EN_LH + 6 && (still || late >= EN_IN.knob)) lay(ctx, sp.lip, ke - 23, 0, 18, 2 * EN_HH, 0, A * (still ? 0.36 : 0.36 + 0.4 * surge + 0.6 * ba)); // its edge, where it stands against the star: brighter as it rises there, and when the bead arrives
    ctx.restore(); // out of its shape, still within the bed
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = A; ctx.lineJoin = 'round'; ctx.strokeStyle = rgb(sp.hi, 0.3 * lum); ctx.lineWidth = 3.4; ctx.stroke(); ctx.strokeStyle = rgb(sp.hi, 0.55 + 0.4 * lum); ctx.lineWidth = 0.9; ctx.stroke(); // its top is a bright lip
    if (bx !== null) { var yb = topAt(bx); lay(ctx, sp.glow, bx, yb, 24, 24, 0, A * 0.9 * be); lay(ctx, sp.glint, bx, yb, 10.5, 10.5, 0, A * be); for (j = 1; j < 4; j++) lay(ctx, sp.glow, bx - j * 6, topAt(bx - j * 6), 15 - 3 * j, 15 - 3 * j, 0, A * be * (0.5 - 0.13 * j)); } // the bead rides the top of the metal, a short tail behind it
    ctx.restore(); ctx.globalCompositeOperation = 'source-over';
    if (hist) { for (i = 0; i <= 40; i++) EN_TK[i] = -1e9; // the marks the star has just crossed each throw a sliver of light, a frame or two long, and its fall: read off the star's last steps
      for (j = hist.length - 1; j >= 0; j--) { var hh = hist[j], ha = t - hh[0]; if (ha > 0.45) break; if (ha < 0) continue; var i1 = Math.floor(Math.max(hh[1], hh[2]) * 40 + 1e-6); for (i = Math.floor(Math.min(hh[1], hh[2]) * 40 + 1e-6) + 1; i <= i1; i++) if (EN_TK[i] < hh[0]) EN_TK[i] = hh[0]; }
      ctx.globalCompositeOperation = 'lighter';
      for (i = 0; i <= 40; i++) { var ta = t - EN_TK[i]; if (ta > 0.45) continue; var tf = ta < 0.05 ? 1 : Math.pow(1 - (ta - 0.05) / 0.4, 2), tz = (i % 10 === 0 ? 1.7 : i % 5 === 0 ? 1.35 : 1) * (0.75 + 0.45 * tf), tx = -EN_RUN + i * 2 * EN_RUN / 40; lay(ctx, sp.tickHot, tx, -(EN_HH + 5), 8 * tz, 18 * tz, 0, A * tf); lay(ctx, sp.tickHot, tx, EN_HH + 5, 8 * tz, 18 * tz, 0, A * tf); }
      ctx.globalCompositeOperation = 'source-over'; }
    if (!still && since > 1.1) { var gn = Math.floor(tau / 0.66), gk = (tau / 0.66 - gn) / 0.6, sd = EN_STUD[gn % 6]; // the studs of the frame glint in turn, round and round
      if (gk < 1) { var ge = Math.sin(PI * gk), gl = A * ge * (0.45 + 0.55 * e); ctx.globalCompositeOperation = 'lighter'; lay(ctx, LS.warm, sd[0], sd[1], 15 * ge, 15 * ge, 0, 0.5 * gl); lay(ctx, sp.glint, sd[0], sd[1], 10 * ge, 10 * ge, 0, gl); ctx.globalCompositeOperation = 'source-over'; } }

    function lands(at) { var q = still ? 1 : landing(late, at), w = still || q < 0 ? 0 : 1 - easeOut(q); return q < 0 ? null : { s: 1 + 0.18 * w, hot: w, tick: still || q > 0.16 ? 0 : 1 - q / 0.16 }; } // a piece that stands off the bar. Not there; then, on a point of light, there: a little too large (s) and too bright (hot), settling. tick: the point of light, a frame or two long
    var mn = lands(EN_IN.moon), sn = lands(EN_IN.sun), kn = lands(EN_IN.knob);
    if (mn) { var mx = -(EN_LH + 35), br = still ? 1 : 0.86 + 0.14 * Math.sin(t * 1.3), mw = 34 * mn.s; // the Moon: it rests as gold; toward its end of the bar it is the painting's pearl, with light under it and two small stars out beside it
      ctx.globalCompositeOperation = 'lighter'; if (lo > 0.01 || mn.hot > 0.01) lay(ctx, LS.cool, mx, 0, 64 * mn.s, 64 * mn.s, 0, A * (0.45 * lo * br + 0.6 * mn.hot)); ctx.globalCompositeOperation = 'source-over';
      lay(ctx, sp.moon, mx, 0, mw, mw, 0, A); if (lo > 0.01) lay(ctx, sp.moonLit, mx, 0, mw, mw, 0, A * lo);
      ctx.globalCompositeOperation = 'lighter'; if (mn.hot > 0.01) lay(ctx, sp.moon, mx, 0, mw, mw, 0, A * 0.85 * mn.hot); if (lo > 0.01) lay(ctx, sp.moonLit, mx, 0, mw, mw, 0, A * 0.16 * lo * br); if (mn.tick > 0) lay(ctx, LS.cross, mx, 0, 58, 58, 0, A * mn.tick); ctx.globalCompositeOperation = 'source-over';
      if (lo > 0.05) for (i = 0; i < 2; i++) { var tw = still ? 1 : 0.7 + 0.3 * Math.sin(st12(t) * (2.3 + i) + i * 2), sz = (i ? 6 : 8) * lo * tw; lay(ctx, sp.spark, mx + (i ? 12 : -10), i ? 12.5 : -13, sz, sz, 0, A * lo); } }
    if (sn) { var sx = EN_LH + 37, sbr = still ? 1 : 0.86 + 0.14 * Math.sin(t * 1.9), rr = 38 * sn.s * (1 + 0.1 * hi), sw = 18 * sn.s, spin = still ? 0 : (m.sunA || 0); // the Sun: it rests; toward its end of the bar its rays turn, reach a little further and brighten, with light under them
      ctx.globalCompositeOperation = 'lighter'; if (hi > 0.01 || sn.hot > 0.01) lay(ctx, LS.warm, sx, 0, 76 * sn.s, 76 * sn.s, 0, A * (0.5 * hi * sbr + 0.6 * sn.hot)); ctx.globalCompositeOperation = 'source-over';
      lay(ctx, sp.rays, sx, 0, rr, rr, spin, A); lay(ctx, sp.sun, sx, 0, sw, sw, 0, A);
      ctx.globalCompositeOperation = 'lighter'; if (hi > 0.01 || sn.hot > 0.01) { lay(ctx, sp.rays, sx, 0, rr, rr, spin, A * (0.5 * hi * sbr + 0.8 * sn.hot)); lay(ctx, sp.sun, sx, 0, sw, sw, 0, A * (0.25 * hi * sbr + 0.7 * sn.hot)); } if (sn.tick > 0) lay(ctx, LS.cross, sx, 0, 58, 58, 0, A * sn.tick); ctx.globalCompositeOperation = 'source-over'; }

    if (!still && m.trail) for (i = 0; i < m.trail.length; i++) { // what the star throws behind it while it is drawn along: a few flakes of leaf, struck off backward and outward over the wires, moving a frame at a time and gone within a second
      var tr = m.trail[i], age = t - tr[1]; if (age < 0 || age >= 0.8) continue;
      var n1 = Math.round(tr[1] * 1000 + tr[0] * 7919) % 9973, h1 = rnd1(n1, 5), h2 = rnd1(n1, 6), h3 = rnd1(n1, 7), side = rnd1(n1, 8) < 0.5 ? -1 : 1, life = 0.44 + 0.34 * h1, ag = st12(age), p = ag / life; if (p >= 1) continue;
      var z = (10 - 5.4 * p) * (0.75 + 0.4 * h3); lay(ctx, sp.spark, (tr[0] - 0.5) * 2 * EN_RUN - tr[2] * (15 + (22 + 26 * h1) * (1 - Math.exp(-3.5 * ag))), side * (6 + (15 + 13 * h2) * (1 - Math.exp(-4 * ag))) + 22 * ag * ag, z, z, side * Math.floor(ag * 12) * 0.45 + h3 * 3, A * (p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4));
    }
    var ga = m.go && m.goT !== undefined && m.goT !== null && !still ? Math.max(0, t - m.goT) : -1, gp = ga < 0 ? 0 : ga < 0.07 ? 1 : Math.pow(Math.max(0, 1 - (ga - 0.07) / 0.55), 2.2); // the answer, when the amount is given: one peak of light at the star, and its long fall
    if (kn) { var ks = kn.s * (m.touched || still ? 1 : 1 + 0.035 * Math.sin(t * 3.2)), turn = (still ? 0 : since * 0.16) + (e - 0.5) * EN_ROLL, zs = ks * (1 + 0.28 * gp), xs = 124 * (0.64 + 0.36 * easeOut(ga / 0.1)), ky = still ? 0 : -clamp((EN_YT + EN_GAP - EN_YS[0]) * 0.2, -0.8, 0.8); // the star in its ring, the last to land. Until it is touched it stirs a little, to say it can be moved; it turns, slowly, and rolls along the scale as it is drawn, as the pinion of the train; and it rides the metal, a hair up and down with it
      if (kn.hot > 0.01 || gp > 0.01) { ctx.globalCompositeOperation = 'lighter'; lay(ctx, LS.warm, ke, ky, 90 * (1 + 0.35 * gp), 90 * (1 + 0.35 * gp), 0, A * (0.6 * kn.hot + 0.75 * gp)); ctx.globalCompositeOperation = 'source-over'; }
      lay(ctx, sp.ring, ke, ky, 60 * ks, 66 * ks, 0, A); lay(ctx, sp.star, ke, ky, 28 * zs, 28 * zs, turn, A);
      ctx.globalCompositeOperation = 'lighter';
      if (kn.hot > 0.01) { lay(ctx, sp.ring, ke, ky, 60 * ks, 66 * ks, 0, A * 0.6 * kn.hot); lay(ctx, sp.star, ke, ky, 28 * zs, 28 * zs, turn, A * 0.8 * kn.hot); } if (kn.tick > 0) lay(ctx, LS.cross, ke, ky, 84, 84, 0, A * kn.tick); if (ba > 0.02) lay(ctx, LS.cross, ke - 19, topAt(ke - 19), 34 * ba, 34 * ba, 0, A * 0.9 * ba); // the bead of light has run the length of the metal and breaks on the star's ring
      if (gp > 0.01) { lay(ctx, sp.star, ke, ky, 28 * zs, 28 * zs, turn, A * gp); lay(ctx, LS.cross, ke, ky, xs, xs, 0, A * gp); lay(ctx, LS.cross, ke, ky, xs * 0.6, xs * 0.6, PI / 4, A * 0.7 * gp); } else if (m.go && still) lay(ctx, sp.star, ke, ky, 28 * zs, 28 * zs, turn, A * 0.6); // with motion reduced the star is simply lit once the amount is given
      ctx.globalCompositeOperation = 'source-over'; }
    ctx.restore(); ctx.globalAlpha = A;

    var ly = cy + 44 * u, lx = (EN_LH + 30) * u; // what the two ends mean
    if (m.lowZ || m.lowE) txt(ctx, m.lowZ || m.lowE, cx - lx, ly, { font: (m.lowZ ? '500 ' + 12.5 * u : 'italic 500 ' + 14 * u) + 'px ' + SERIF, color: rgb(IVORY, 0.78), sp: (m.lowZ ? 1.4 : 0.4) * u });
    if (m.highZ || m.highE) txt(ctx, m.highZ || m.highE, cx + lx, ly, { font: (m.highZ ? '500 ' + 12.5 * u : 'italic 500 ' + 14 * u) + 'px ' + SERIF, color: rgb(IVORY, 0.78), sp: (m.highZ ? 1.4 : 0.4) * u });
    var bt = M.ok, r = bt.h / 2; ctx.fillStyle = m.go ? rgb([255, 236, 190], 0.96) : rgb(INK, 0.86); ctx.strokeStyle = rgb(GILT, 0.85); ctx.lineWidth = 1; // the same button as the first question's
    ctx.beginPath(); ctx.moveTo(bt.x + r, bt.y); ctx.arcTo(bt.x + bt.w, bt.y, bt.x + bt.w, bt.y + bt.h, r); ctx.arcTo(bt.x + bt.w, bt.y + bt.h, bt.x, bt.y + bt.h, r); ctx.arcTo(bt.x, bt.y + bt.h, bt.x, bt.y, r); ctx.arcTo(bt.x, bt.y, bt.x + bt.w, bt.y, r); ctx.closePath(); ctx.fill(); ctx.stroke();
    var tw2 = txt(ctx, m.ok, cx, bt.y + bt.h / 2 + 4 * u, { font: capsFont(m.ok, u, 12.5, 11, '700'), color: m.go ? rgb(INK) : rgb(IVORY), sp: 1.8 * u });
    ctx.fillStyle = rgb(GILT); poly(ctx, G.star4(cx - tw2 / 2 - 13 * u, bt.y + bt.h / 2, 4.6 * u, 0.26)); ctx.fill(); poly(ctx, G.star4(cx + tw2 / 2 + 13 * u, bt.y + bt.h / 2, 4.6 * u, 0.26)); ctx.fill();
    if (m.hint && !m.touched && since > 0.8) txt(ctx, m.hint, cx, bt.y + bt.h + 30 * u, { font: capsFont(m.hint, u, 9.6, 8.4, '700'), color: rgb(GILT, (still ? 0.82 : 0.7 + 0.22 * Math.sin(t * 2.1)) * smooth(0.8, 1.3, since)), sp: 1.8 * u }); // said once everything has landed; it breathes, but never so low that it cannot be read
    if (since < 0.7) { // it comes the way everything here comes: a peak of light a frame or two long, and when it clears the bar is there, a little too large, and settles
      var pk = since < 0.05 ? 1 : Math.pow(Math.max(0, 1 - (since - 0.05) / 0.6), 2.4), fl = since < 0.05 ? 1 : Math.exp(-(since - 0.05) / 0.045), R = L.w * (0.36 + 0.22 * easeOut(since / 0.5)), F = Math.max(L.w, L.h) * 1.5;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; if (fl > 0.01) { ctx.globalAlpha = A * fl; ctx.drawImage(LS.warm, cx - F, cy - F, 2 * F, 2 * F); } // the peak: it fills the room, and is gone in a frame or two
      ctx.globalAlpha = A * 0.9 * pk; ctx.drawImage(LS.warm, cx - R, cy - R, 2 * R, 2 * R); ctx.drawImage(LS.warm, cx - L.w * 0.95, cy - L.w * 0.03, L.w * 1.9, L.w * 0.06); ctx.restore(); // what is left of it lies on the bar, with the streak it throws along it, and falls slowly
    }
  }

  function moodLayout(L, m) {
    var u = L.u, gap = 110 * u, cy = L.h * 0.43, list = [];
    for (var i = 0; i < m.list.length; i++) { var d = i - m.pos, f = lerp(1.62, 0.94, Math.min(1, Math.abs(d))), w = G.CAP.w * u * f, h = G.CAP.h * u * f; list.push({ x: L.cx + d * gap - w / 2, y: cy - h / 2 + (1 - Math.min(1, Math.abs(d))) * -6 * u, w: w, h: h, d: d, on: 1 - Math.min(1, Math.abs(d)) }); }
    return { list: list, cy: cy, gap: gap, ok: { x: L.cx - 92 * u, y: cy + 212 * u, w: 184 * u, h: 44 * u }, bar: { x: L.cx - EN_RUN * u, y: cy + 4 * u, w: 2 * EN_RUN * u, h: 24 * u } }; // bar: the run of the star along the energy bar, from empty to full
  }
  function moodScreen(ctx, L, st) {
    var m = st.mood; if (!m || m.a <= 0.01) return null;
    var u = L.u, M = moodLayout(L, m), k = Math.min(3, Math.max(2, Math.round((root.devicePixelRatio || 1) * 1.62 * u))), i, near = clamp(Math.round(m.pos), 0, m.list.length - 1);
    ctx.save(); ctx.globalAlpha = m.a;
    if (m.step === 'energy') { energyScreen(ctx, L, st, m, M); ctx.restore(); return M; } // the second question stands in a room of its own: the day master's colour, not the mood's
    ctx.fillStyle = rgb(mix(INK, G.ramp(G.MOOD[m.list[near].key].ramp, 0), 0.42)); ctx.fillRect(0, 0, L.w, L.h); // nothing of the page shows through: the words under it would read as ghosts
    var mv = ctx.createRadialGradient(L.cx, M.cy, 40 * u, L.cx, M.cy, Math.max(L.w, L.h) * 0.75); mv.addColorStop(0, rgb(G.ramp(G.MOOD[m.list[near].key].ramp, 0.3), 0.3)); mv.addColorStop(1, 'rgba(0,0,0,0.5)'); ctx.fillStyle = mv; ctx.fillRect(0, 0, L.w, L.h);
    var lift = root.TSGuardian && root.TSGuardian.sheet('win-' + m.list[near].key) ? 30 * u : 0; // the painted windows hang longer and one of them burns: the question stands higher
    if (m.titleZ) txt(ctx, m.titleZ, L.cx, M.cy - 196 * u - lift, { font: '600 ' + 21 * u + 'px ' + SERIF, color: rgb(IVORY), sp: 1 * u });
    if (m.titleE) txt(ctx, m.titleE, L.cx, M.cy - (m.titleZ ? 172 : 190) * u - lift, { font: 'italic 500 ' + (m.titleZ ? 16 : 22) * u + 'px ' + SERIF, color: rgb(IVORY, m.titleZ ? 0.8 : 1) });
    var order = M.list.map(function (c, j) { return j; }).sort(function (a, b) { return M.list[a].on - M.list[b].on; });
    order.forEach(function (j) { // first, what stands BEHIND each painted window: laid down before any window, so that a glory of rays or a column of cloud goes behind the windows beside it and not across them
      var c = M.list[j], key = m.list[j].key, pic = root.TSGuardian && root.TSGuardian.sheet('win-' + key); if (!pic || c.x > L.w + 20 || c.x + c.w < -20) return;
      var ph = c.h * 1.4, pw = ph * pic.width / pic.height; c.painted = around(ctx, key, { x: c.x + c.w / 2 - pw / 2, y: c.y + c.h / 2 - ph / 2, w: pw, h: ph }, st.t, c.on * c.on * m.a, !!st.reduced, false);
    });
    ctx.globalAlpha = m.a;
    order.forEach(function (j) {
      var c = M.list[j], key = m.list[j].key, win = G.capsule(key), e = { ground: win.ramp, accent: win.ramp, counter: win.counter, light: lerp(0.34, 1, c.on) };
      if (c.x > L.w + 20 || c.x + c.w < -20) return;
      var ef = MOOD_FX[key], pic = root.TSGuardian && root.TSGuardian.sheet('win-' + key);
      if (pic) { // the window as it is painted: set by its height, hung on the same thread, brighter as it comes to the middle, and alive with what is in it
        var ph = c.h * 1.4, pw = ph * pic.width / pic.height, shv = key === 'restless' && !st.reduced && c.on > 0.6 ? (function (q) { return q < 0.32 ? Math.sin(st.t * 74) * 1.3 * u * Math.sin(q / 0.32 * Math.PI) : 0; })(st.t % 2.9) : 0, bx = { x: c.x + c.w / 2 - pw / 2 + shv, y: c.y + c.h / 2 - ph / 2, w: pw, h: ph }; // the comet's window cannot hang still
        var fire = ef[0] === 'flames' ? root.TSGuardian.sheet('fx-flames') : null;
        if (fire) paintedFire(ctx, fire, bx, st.t, c.on * c.on * m.a, !!st.reduced); else if (!c.painted) fx(ctx, ef[0], bx, st.t, c.on * c.on * m.a * (ef[0] === 'flames' ? 1 : 0.6), ef[1]); // what goes on about the window, a little quieter now that the window has a life of its own; the fire over the restless one is painted, and until its painting has come, drawn
        ctx.globalAlpha = m.a * 0.5; ctx.drawImage(shadowSprite(), bx.x - bx.w * 0.3, bx.y - bx.h * 0.1 + 8 * u, bx.w * 1.6, bx.h * 1.25); ctx.globalAlpha = m.a;
        ctx.strokeStyle = rgb(GILT, 0.7); ctx.lineWidth = 0.8 * u; ctx.beginPath(); ctx.moveTo(bx.x + bx.w / 2, 0); ctx.lineTo(bx.x + bx.w / 2, bx.y + 4 * u); ctx.stroke();
        for (var b2 = bx.y - 12 * u; b2 > 0; b2 -= 22 * u) { ctx.fillStyle = rgb(GILT, 0.85); ctx.beginPath(); ctx.arc(bx.x + bx.w / 2, b2, 1.5 * u, 0, TAU); ctx.fill(); }
        ctx.globalAlpha = m.a * lerp(0.4, 1, c.on); ctx.drawImage(pic, bx.x, bx.y, bx.w, bx.h); ctx.globalAlpha = m.a;
        winFx(ctx, key, bx, st.t, c.on * c.on * m.a, !!st.reduced);
        around(ctx, key, bx, st.t, c.on * c.on * m.a, !!st.reduced, true); ctx.globalAlpha = m.a; // and what stands before it: flowers at its foot, clouds on its shoulders, ribbons
        return;
      }
      fx(ctx, ef[0], c, st.t, c.on * c.on * m.a, ef[1]);
      var bm = G.bake(win, e, k, 'mood|' + key + '|' + k + '|' + Math.round(e.light * 12));
      ctx.globalAlpha = m.a * 0.5; ctx.drawImage(shadowSprite(), c.x - c.w * 0.3, c.y - c.h * 0.1875 + 8 * u, c.w * 1.6, c.h * 1.375); ctx.globalAlpha = m.a;
      ctx.strokeStyle = rgb(GILT, 0.7); ctx.lineWidth = 0.8 * u; ctx.beginPath(); ctx.moveTo(c.x + c.w / 2, 0); ctx.lineTo(c.x + c.w / 2, c.y + 2 * u); ctx.stroke(); // each hangs on a thread of gold
      for (var by = c.y - 14 * u; by > 0; by -= 22 * u) { ctx.fillStyle = rgb(GILT, 0.85); ctx.beginPath(); ctx.arc(c.x + c.w / 2, by, 1.5 * u, 0, TAU); ctx.fill(); }
      ctx.drawImage(bm, c.x, c.y, c.w, c.h);
    });
    if (st.moodBead) { var cw = M.list[near]; beadFloat(ctx, L, st, L.cx + (root.TSGuardian && root.TSGuardian.sheet('win-' + m.list[near].key) ? 46 * u : cw.w * 0.5 - 3 * u), cw.y + 5 * u, m.a, M.cy - (m.titleZ && m.titleE ? 149 : 160) * u); ctx.globalAlpha = m.a; }
    var cur = m.list[near], on = 1 - Math.min(1, Math.abs(near - m.pos) * 2), ly = M.cy + (root.TSGuardian && root.TSGuardian.sheet('win-' + cur.key) ? 174 : 158) * u; // the painted windows hang longer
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
    LIGHT = STEMLIGHT[st.dm >= 0 && st.dm < 10 ? st.dm : 1]; FLY = LIGHT.col; // the bead's light is the day master's own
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
    if (st.bead && !st.share) { if (!niche(ctx, L, st, lightUp)) ghostOut(ctx, L, st, lightUp); beadWords(ctx, L, st, lightUp); } // the one who speaks stands in the door in the middle of the wheel; until the door has come, she is thrown from the bead as before
    if (st.ask && !st.share) askOver(ctx, L, st, lightUp); // she asks: her words over the top of the wheel, and the light that gathers when the seal is pressed
    motes(ctx, L, st, 1 - 0.5 * peek);
    var hush = st.bead ? beadReading(st) : 0; if (hush > 0.01) { ctx.save(); ctx.globalAlpha = 1 - 0.94 * hush; header(ctx, L, st); ctx.restore(); } else header(ctx, L, st); // the bead's reading is set where the name and the date are: they give way to it
    pager(ctx, L, st, st.share ? 0 : 1 - peek); // a saved picture carries no controls
    caption(ctx, L, st, (1 - peek) * (1 - clamp(Math.abs(st.pos - Math.round(st.pos)) * 2.6, 0, 1)) * (st.reduced ? 1 : smooth(0.9, 1.6, intro)) * (st.capA === undefined ? 1 : st.capA));
    luminary(ctx, L, st, sk, peek);
    timeReadout(ctx, L, st, sk, peek);
    grabber(ctx, L, st, sk, st.share || (st.mood && st.mood.a > 0.5) ? 0 : 1);
    L.mood = moodScreen(ctx, L, st);
    ceremony(ctx, L, st);
    duty(ctx, L, st);
    return L;
  }
  /* ---------- the door in the middle of the wheel ----------
     When the bead is taken hold of, a door stands in the middle of the wheel (painted once: docs/fx/door-*.webp), its seam fills with light, a peak, the
     leaves are open and the one on duty is standing in the doorway. She is not a picture hung there: she turns toward wherever the bead is, and at each
     house she answers it with her body, by what today is to that house: she nods (kind), shakes her head (hard), turns away (nobody is looking), or
     comes forward (the mind is here); a small sign in gold stands by her head for a moment. All of it moves as drawings move, twelve steps to the second.
     Let go of, the bead keeps its reading a few seconds; then she steps back and the leaves close. */
  // What makes a painted figure catch the light. Behind her head her halo GIVES light: a glow in her own colour, and hair-fine rays standing out from its rim,
  // turning slowly, a swell going round them (ox, oy: how far her head has moved, so the light stays behind it). Across her, every few seconds, goes a bar of
  // light that only her gold and her pearl take: it is laid into the picture itself (shineBase) before she is moved, so it moves with her. And on her halo
  // the stones and pearls glint, one after another (glintsAt). x, y, w, h: the box her picture is drawn in.
  var SHINE = null, SBASE = null;
  function haloBack(ctx, name, x, y, w, h, t, a, col, still, ox, oy) {
    var T = root.TSGuardian, m = T && T.meta ? T.meta(name) : null; if (!m || a <= 0.01) return; var hx = x + m.halo[0] * w + (ox || 0), hy = y + m.halo[1] * h + (oy || 0), hr = m.halo[2] * w, ts = still ? 0 : t, i, o = ctx.globalCompositeOperation, ga = ctx.globalAlpha;
    ctx.globalAlpha = 1; glow(ctx, hx, hy, hr * 1.6, col, (0.34 + (still ? 0 : 0.1 * Math.sin(ts * 1.4))) * a); glow(ctx, hx, hy, hr * 1.05, [255, 250, 232], 0.14 * a); ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < 32; i++) { var an = i * TAU / 32 + ts * 0.07, lg = i % 2 ? 0.16 : 0.4, wv = still ? 0.5 : 0.5 + 0.5 * Math.sin(ts * 1.5 - i * 0.8), r0 = hr * 0.98, r1 = hr * (1.03 + lg * (0.65 + 0.35 * wv)); hair(ctx, hx + r0 * Math.cos(an), hy + r0 * Math.sin(an), hx + r1 * Math.cos(an), hy + r1 * Math.sin(an), mix(col, [255, 250, 230], 0.65), 0.7 * a, 0, Math.max(0.5, w * 0.007)); }
    ctx.globalCompositeOperation = o; ctx.globalAlpha = ga;
  }
  function shineBase(sh, m, t, still) { // the picture with the bar of light on it, while the bar is crossing; otherwise the picture itself
    if (still || !m || !m.mask) return sh; var k = (t % 4.4) / 1.3; if (k >= 1) return sh; var mk = m.mask, w = sh.width, h = sh.height;
    if (!SHINE) { SHINE = document.createElement('canvas'); SBASE = document.createElement('canvas'); } if (SHINE.width !== w || SHINE.height !== h) { SHINE.width = SBASE.width = w; SHINE.height = SBASE.height = h; }
    var g = SHINE.getContext('2d'), e = k * k * (3 - 2 * k), bx = -w * 0.75 + e * w * 2.2, gr = g.createLinearGradient(bx, 0, bx + w * 0.6, h * 0.4);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.4, 'rgba(255,250,232,0.3)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,250,232,0.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-in'; g.drawImage(mk, 0, 0);
    var b2 = SBASE.getContext('2d'); b2.globalCompositeOperation = 'source-over'; b2.globalAlpha = 1; b2.clearRect(0, 0, w, h); b2.drawImage(sh, 0, 0); b2.globalCompositeOperation = 'lighter'; b2.drawImage(SHINE, 0, 0); b2.globalCompositeOperation = 'source-over'; return SBASE;
  }
  var DOOR = { w: 293, h: 640, xl: 0.185, xr: 0.815, ys: 0.37, ya: 0.15, yb: 0.957, seam: 0.4954 }; // the opening as the door was cut: a lancet arch, as parts of the sprite's box
  function doorPath(ctx, x, y, w, h) {
    var xl = x + DOOR.xl * w, xr = x + DOOR.xr * w, ys = y + DOOR.ys * h, ya = y + DOOR.ya * h, yb = y + DOOR.yb * h, a = (xr - xl) / 2, hh = ys - ya, dd = (hh * hh - a * a) / (2 * a), R = a + dd, cx = (xl + xr) / 2, th = Math.atan2(hh, dd);
    ctx.beginPath(); ctx.moveTo(xl, yb); ctx.lineTo(xl, ys); ctx.arc(cx + dd, ys, R, Math.PI, Math.PI + th); ctx.arc(cx - dd, ys, R, -th, 0); ctx.lineTo(xr, yb); ctx.closePath();
  }
  // ---- the living figure ----
  // There is one painting of each of them, so none can lift an arm; but the whole of her can move as one soft thing, without a break: she breathes (her
  // shoulders rise, her chest widens), she floats a little, her head leans and nods (the rows above her neck are sheared and pressed, nothing is cut), and
  // what hangs at her sides (hair, veil, sleeves) swings after her, the later the lower it hangs. She is drawn in thin rows, each row below the neck in three
  // parts (side, middle, side), on a sheet of her own, every frame. Every one of the ten moves in her own way: TEMPER is how she is when nothing is asked of
  // her, REACT is how she answers a house, each as herself (Saturn hardly moves; Mars is quick and hard; Neptune sinks into sleep).
  var RIG = [], RPAD = 96, RSTRIP = 6;
  var TEMPER = { // br: breaths a second; ba: how deep; fl: how far she floats (u); sw, sr: how much and how fast what hangs on her sways; hd, hr: how far and how fast her head drifts
    sun: { br: 0.2, ba: 1.0, fl: 1.0, sw: 0.5, sr: 0.34, hd: 0.01, hr: 0.14 }, moon: { br: 0.19, ba: 1.1, fl: 1.8, sw: 1.0, sr: 0.3, hd: 0.026, hr: 0.17 }, mercury: { br: 0.32, ba: 0.8, fl: 2.0, sw: 0.9, sr: 0.62, hd: 0.02, hr: 0.5 },
    venus: { br: 0.17, ba: 1.2, fl: 1.4, sw: 1.3, sr: 0.26, hd: 0.03, hr: 0.12 }, mars: { br: 0.27, ba: 1.25, fl: 0.4, sw: 0.4, sr: 0.42, hd: 0.006, hr: 0.2 }, jupiter: { br: 0.22, ba: 1.5, fl: 1.2, sw: 0.7, sr: 0.34, hd: 0.022, hr: 0.2 },
    saturn: { br: 0.14, ba: 0.6, fl: 0.3, sw: 0.25, sr: 0.2, hd: 0.004, hr: 0.09 }, uranus: { br: 0.28, ba: 0.9, fl: 2.6, sw: 1.1, sr: 0.55, hd: 0.02, hr: 0.3 }, neptune: { br: 0.12, ba: 1.4, fl: 2.8, sw: 1.5, sr: 0.2, hd: 0.036, hr: 0.1 },
    pluto: { br: 0.11, ba: 0.5, fl: 0.2, sw: 0.2, sr: 0.16, hd: 0.003, hr: 0.07 } };
  function c01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function eS(x) { x = c01(x); return x * x * (3 - 2 * x); } // in and out, soft at both ends
  function eB(x, k) { x = c01(x); var y = x - 1; return 1 + (k + 1) * y * y * y + k * y * y; } // out, a little past, and back
  function eW(x, a, b) { if (x <= a || x >= b) return 0; var q = Math.sin(Math.PI * (x - a) / (b - a)); return q * q; } // there and back between a and b
  function eQ(x) { var f = x - Math.floor(x); return -1 + 2 * eS(f / 0.14) - 2 * eS((f - 0.5) / 0.14); } // one side, then the other, a quick turn between
  function idleOf(who, tm, o) { // how she is when nothing is asked of her
    var T = TEMPER[who] || TEMPER.moon, b = 0.5 + 0.5 * Math.sin(TAU * T.br * tm);
    o.lift += T.ba * 11 * b; o.chest += T.ba * 0.024 * b; o.dy -= T.fl * Math.sin(TAU * T.br * 0.5 * tm + 1); o.tilt += T.hd * (Math.sin(TAU * T.hr * tm) + 0.5 * Math.sin(TAU * T.hr * 1.7 * tm + 2)); o.nod += 0.05 * Math.sin(TAU * T.hr * 0.8 * tm + 0.7) * (T.hd > 0.01 ? 1 : 0.3); o.swA = T.sw; o.swR = T.sr;
    if (who === 'mercury') o.tilt += 0.045 * eQ(tm / 1.5); // he is always glancing one way and the other
    else if (who === 'uranus') { var i = Math.floor(tm / 2.3), f = tm / 2.3 - i; o.tilt += 0.07 * ((h01(i * 7.31) * 2 - 1) * (1 - eS(f / 0.09)) + (h01((i + 1) * 7.31) * 2 - 1) * eS(f / 0.09)); } // she holds her head some odd way, then of a sudden another
    else if (who === 'neptune') { var f2 = tm / 5.2 - Math.floor(tm / 5.2); o.nod += 0.5 * eS(f2 / 0.8) * (1 - eS((f2 - 0.86) / 0.08)); } // her head sinks and sinks, and she starts awake
    else if (who === 'jupiter') { var f3 = tm - 5.6 * Math.floor(tm / 5.6); o.dy -= 1.4 * Math.abs(Math.sin(TAU * 4.2 * f3)) * eW(f3, 0, 0.8); } // now and then a chuckle shakes him
    else if (who === 'mars') o.tilt += 0.03 * eQ(tm / 4.2); // he looks to one flank, then the other
    else if (who === 'venus') o.tilt += 0.04 * Math.sin(TAU * 0.08 * tm); // her head rolls slowly from side to side
    else if (who === 'sun') o.flare += 0.22 * b; // she is brighter with every breath
    else if (who === 'moon') o.lean += 0.012 * Math.sin(TAU * 0.15 * tm); // she rocks
  }
  // How each answers. Every entry: [seconds it takes, what she does at x (0 to 1 through it; what is left at 1 she keeps)]. tilt, lean, step: toward the thing is +.
  // g today is kind to this house; t it is hard; m no one is looking; h her mind is here.
  var REACT = {
    saturn: { g: [1.5, function (x, o) { o.nod += 0.5 * eW(x, 0.08, 0.92); }], // one slow nod, and that is praise
      t: [2.0, function (x, o) { var v = (x - 0.3) / 0.7; o.nod -= 0.25 * eS(x * 2.5); o.tilt += 0.05 * Math.sin(TAU * v) * Math.sqrt(eW(v, 0, 1)); o.shade += 0.08 * eS(x); }], // her chin comes up; one slow shake of the head
      m: [1.8, function (x, o) { o.tilt -= 0.06 * eS(x); o.nod -= 0.08 * eS(x); }], // she looks away, and stays so
      h: [1.8, function (x, o) { o.lean += 0.03 * eS(x); o.nod += 0.12 * eS(x); o.flare += 0.55 * eS(x); }] }, // she bends to it a very little
    moon: { g: [1.7, function (x, o) { o.nod += 0.45 * (eW(x, 0.04, 0.5) + eW(x, 0.5, 0.96)); o.lean += 0.03 * Math.sin(Math.PI * x); o.flare += 0.3 * eW(x, 0, 1); }], // two soft nods, swaying
      t: [2.2, function (x, o) { o.tilt += 0.07 * eS(x * 2) + 0.03 * Math.sin(TAU * 2 * x) * (1 - x); o.nod += 0.35 * eS(x * 2); }], // her head goes to one side and down: she is worried for you
      m: [2.0, function (x, o) { o.tilt -= 0.05 * eS(x); o.lean -= 0.02 * eS(x); }],
      h: [1.6, function (x, o) { o.lean += 0.06 * eS(x); o.step += 4 * eS(x); o.nod += 0.2 * eS(x); o.flare += 0.8 * eS(x) * (1 - 0.4 * eS((x - 0.6) / 0.4)); }] }, // she leans close
    venus: { g: [1.5, function (x, o) { o.tilt += -0.09 * eW(x, 0, 0.5) + 0.07 * eS((x - 0.4) / 0.5); o.nod -= 0.25 * eW(x, 0.05, 0.6); o.dy -= 3 * eW(x, 0.1, 0.5); o.swA += 1.2 * eW(x, 0, 1); }], // she tosses her head; her hair goes after it
      t: [1.3, function (x, o) { o.tilt -= 0.11 * eB(x * 1.6, 1.6); o.nod -= 0.3 * eS(x * 2); o.dy -= 2 * eW(x, 0, 0.35); }], // she turns her face away, chin up
      m: [2.4, function (x, o) { o.dy += -4 * eW(x, 0, 0.45) + 4 * eS((x - 0.4) / 0.6); o.tilt += 0.1 * eS((x - 0.3) / 0.7); o.nod += 0.2 * eS((x - 0.4) / 0.6); }], // a stretch, and she sinks back, head on one side
      h: [1.4, function (x, o) { o.lean += 0.07 * eB(x, 1.3); o.step += 5 * eS(x); o.tilt += 0.05 * eS(x); o.flare += 0.7 * eS(x); }] },
    sun: { g: [1.6, function (x, o) { o.dy -= 4 * eS(x); o.nod -= 0.3 * eS(x); o.sc += 0.03 * eS(x); o.flare += 1.0 * eS(x) * (1 - 0.5 * eS((x - 0.6) / 0.4)); }], // she draws herself up, and blazes
      t: [1.8, function (x, o) { var v = (x - 0.35) / 0.65; o.dy -= 2 * eS(x * 2); o.nod -= 0.2 * eS(x * 2); o.tilt += 0.04 * Math.sin(TAU * v) * Math.sqrt(eW(v, 0, 1)); o.shade += 0.1 * eS(x); }], // taller still, looking down at it
      m: [1.6, function (x, o) { o.flare += 0.3 * eW(x, 0, 1); }], // nothing: she shines, as she does
      h: [1.5, function (x, o) { o.sc += 0.05 * eS(x); o.lean += 0.03 * eS(x); o.flare += 1.0 * eS(x); }] },
    mercury: { g: [0.75, function (x, o) { o.nod += 0.5 * (eW(x, 0, 0.5) + eW(x, 0.5, 1)); o.dy -= 3 * (eW(x, 0.05, 0.45) + eW(x, 0.55, 0.95)); }], // two quick nods, up on his toes
      t: [0.8, function (x, o) { o.tilt += 0.07 * Math.sin(TAU * 3 * x) * (1 - x); o.lean -= 0.05 * eS(x * 3) * (1 - eS((x - 0.6) / 0.4)); }], // no no no
      m: [1.1, function (x, o) { o.tilt += 0.08 * (-eW(x, 0, 0.33) + eW(x, 0.33, 0.66) - eW(x, 0.66, 1)); o.dy -= 2 * eW(x, 0.7, 1); }], // he looks left, right, left, and shrugs
      h: [0.6, function (x, o) { o.step += 8 * eB(x, 2); o.lean += 0.1 * eB(x, 2); o.tilt += 0.08 * eS(x); o.flare += 0.4 * eS(x); }] }, // he is at your ear at once
    mars: { g: [0.7, function (x, o) { o.nod += 0.6 * (eS(x / 0.18) - eS((x - 0.55) / 0.3)); }], // one hard nod
      t: [0.9, function (x, o) { var k = eS(x / 0.12) - 0.75 * eS((x - 0.5) / 0.4); o.step += 9 * k; o.lean += 0.1 * k; o.nod += 0.15 * eS(x / 0.15); o.flare += 0.8 * eS(x / 0.15) * (1 - 0.5 * eS((x - 0.5) / 0.5)); }], // he is forward in an instant, between you and it
      m: [2.2, function (x, o) { o.tilt += 0.06 * (-eW(x, 0, 0.5) + eW(x, 0.5, 1)); }], // he keeps watch: one flank, the other
      h: [0.7, function (x, o) { o.step += 6 * eB(x, 1.4); o.sc += 0.05 * eS(x); o.nod += 0.2 * eS(x); o.flare += 0.5 * eS(x); }] },
    jupiter: { g: [1.5, function (x, o) { o.nod -= 0.4 * Math.sqrt(eW(x, 0, 1)); o.dy -= 2.4 * Math.abs(Math.sin(TAU * 5 * x)) * eW(x, 0.05, 0.95); o.sc += 0.02 * eW(x, 0, 1); }], // his head goes back and he laughs: his shoulders shake
      t: [2.1, function (x, o) { o.dy += -3 * eW(x, 0, 0.45) + 3.5 * eW(x, 0.4, 1); o.tilt += 0.05 * Math.sin(TAU * 1.5 * x) * eW(x, 0.3, 1); }], // a great sigh, and a slow shake of the head
      m: [2.4, function (x, o) { o.lean += 0.04 * Math.sin(TAU * x) * Math.sqrt(eW(x, 0, 1)); }], // he sways, humming
      h: [1.2, function (x, o) { o.sc += 0.07 * eB(x, 1.6); o.dy -= 1.5 * Math.abs(Math.sin(TAU * 4 * x)) * eW(x, 0.2, 0.9); o.flare += 0.8 * eS(x); }] },
    uranus: { g: [0.85, function (x, o) { o.tilt += 0.12 * (eW(x, 0, 0.4) - eW(x, 0.35, 0.8)); o.dy -= 4 * eW(x, 0.5, 0.95); }], // head one way, then the other, then a hop, off the beat
      t: [1.0, function (x, o) { o.tilt += 0.15 * (eS(x / 0.08) - eS((x - 0.7) / 0.1)); }], // her head snaps over and stays there; then snaps back
      m: [1.7, function (x, o) { o.dy -= 6 * eS(x); o.tilt -= 0.08 * eS(x); o.lean -= 0.04 * eS(x); }], // she drifts up and off, askew
      h: [0.9, function (x, o) { o.step += 7 * eW(x, 0, 0.45) + 6 * eS((x - 0.5) / 0.35); o.flare += 0.7 * eS(x); }] }, // in, out, in again
    neptune: { g: [2.6, function (x, o) { o.nod += 0.3 * eW(x, 0, 0.35) + 0.7 * eS((x - 0.3) / 0.45) - 0.55 * eS((x - 0.85) / 0.1); }], // a nod that goes on down into a doze; she starts awake
      t: [2.6, function (x, o) { o.tilt += 0.1 * eS(x); o.nod += 0.4 * eS(x); o.lean += 0.03 * Math.sin(TAU * x); }], // her head sinks to one side
      m: [2.4, function (x, o) { o.nod += 0.8 * eS(x); }], // she is asleep
      h: [2.2, function (x, o) { o.dy -= 5 * eS(x); o.tilt += 0.06 * eS(x); o.flare += 0.7 * eS(x); }] }, // she rises, as in a dream
    pluto: { g: [1.9, function (x, o) { o.nod += 0.3 * eW(x, 0.1, 0.9); }], // the least nod, once
      t: [2.1, function (x, o) { o.shade += 0.28 * eS(x); o.flare += 0.6 * eS(x); }], // she does not move at all: she darkens, and her halo burns
      m: [2.5, function (x, o) { o.tilt -= 0.05 * eS(x); }],
      h: [2.1, function (x, o) { o.lean += 0.04 * eS(x); o.nod += 0.1 * eS(x); o.flare += 0.8 * eS(x); }] } };
  function reactOf(who, tone, sec, o) { var r = (REACT[who] || REACT.moon)[tone] || REACT.moon.m; if (sec < 0) return; r[1](c01(sec / r[0]), o); }
  // The whole of her at a moment. rx: what she is answering: { tone, t1 (when she begins), toward (the side the thing is on: -1 .. 1), p0: the answer before
  // this one, the same three, so that she passes from one to the other without a start }. A pure function of the time: the hair asks where she was a moment ago.
  function poseOf(who, tm, rx) {
    var o = { tilt: 0, nod: 0, lift: 0, chest: 0, lean: 0, step: 0, dy: 0, sc: 1, flare: 0, shade: 0, swA: 1, swR: 0.3 }, keys = ['tilt', 'nod', 'lean', 'step', 'dy', 'sc', 'flare', 'shade', 'swA'], i, q;
    idleOf(who, tm, o); if (!rx) return o;
    var a = { tilt: 0, nod: 0, lean: 0, step: 0, dy: 0, sc: 0, flare: 0, shade: 0, swA: 0 }, k = rx.p0 ? eS((tm - rx.t1) / 0.4) : 1; reactOf(who, rx.tone, tm - rx.t1, a); a.tilt *= rx.toward; a.lean *= rx.toward; a.step *= rx.toward;
    if (rx.p0 && k < 1) { var b = { tilt: 0, nod: 0, lean: 0, step: 0, dy: 0, sc: 0, flare: 0, shade: 0, swA: 0 }; reactOf(who, rx.p0.tone, tm - rx.p0.t1, b); b.tilt *= rx.p0.toward; b.lean *= rx.p0.toward; b.step *= rx.p0.toward; for (i = 0; i < keys.length; i++) { q = keys[i]; a[q] = a[q] * k + b[q] * (1 - k); } }
    for (i = 0; i < keys.length; i++) o[keys[i]] += a[keys[i]]; return o;
  }
  // The sheet she is moved on. Returns { cv, pad, hx, hy }: hx, hy how far the middle of her halo has gone (in the picture's own measure), for the light behind it.
  function rigSheet(slot, src, m, who, tm, rx, stepPx) {
    var S = RIG[slot] || (RIG[slot] = { cv: document.createElement('canvas') }), cv = S.cv, W = src.width, H = src.height, P = poseOf(who, tm, rx), i;
    if (cv.width !== W + 2 * RPAD || cv.height !== H + 2 * RPAD) { cv.width = W + 2 * RPAD; cv.height = H + 2 * RPAD; }
    var g = cv.getContext('2d'), cx = m.halo[0] * W, hy0 = m.halo[1] * H, hr = m.halo[2] * W, yn = Math.min(H * 0.62, hy0 + 0.62 * hr), yw = Math.min(H * 0.92, yn + 0.26 * H), cw = 0.17 * W, top = hy0 - hr, tn = Math.tan(P.tilt), sq = 1 - 0.11 * P.nod;
    var lag = [], hx0; for (i = 0; i < 6; i++) { var Pq = i ? poseOf(who, tm - i * 0.08, rx) : P; lag.push((yn - top) * Math.tan(Pq.tilt) + Pq.lean * H * 0.6 + Pq.step * stepPx); } hx0 = lag[0]; // where the top of her was, now and up to four tenths of a second ago
    function Y(y) { return y <= yn ? yn - P.lift - (yn - y) * sq : y < yw ? y - P.lift * (1 - (y - yn) / (yw - yn)) * (1 - (y - yn) / (yw - yn)) : y; }
    function side(y) { var d = c01((y - yn) / (H - yn)), l = (0.06 + 0.34 * d) / 0.08, li = Math.min(4, Math.floor(l)), lf = Math.min(1, l - li), was = lag[li] + (lag[li + 1] - lag[li]) * lf; return Math.pow(d, 1.1) * (P.swA * 17 * Math.sin(TAU * P.swR * tm - 2.2 * d) + 1.0 * (was - hx0)); } // what hangs sways by itself, and trails after her when she moves
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, cv.width, cv.height); g.translate(RPAD, RPAD);
    var y0 = 0, Y0 = Y(0), y1, Y1, yc, dh2;
    while (y0 < H) { y1 = Math.min(H, y0 + RSTRIP); Y1 = Y(y1); yc = (y0 + y1) / 2; dh2 = Y1 - Y0 + 0.7;
      if (yc <= yn) g.drawImage(src, 0, y0, W, y1 - y0, (yn - yc) * tn, Y0, W, dh2); // her head and halo: the row is carried sideways, more the higher it is
      else { var u2 = (yc - yn) / (yw - yn), sx = 1 + (u2 < 1 ? P.chest * Math.sin(Math.PI * Math.min(1, u2 * 1.2)) : 0), xa = cx - cw, xb = cx + cw, da = cx - cw * sx, db = cx + cw * sx, sd = side(yc);
        g.drawImage(src, 0, y0, xa, y1 - y0, sd, Y0, da - sd + 0.5, dh2); g.drawImage(src, xa, y0, xb - xa, y1 - y0, da, Y0, db - da + 0.5, dh2); g.drawImage(src, xb, y0, W - xb, y1 - y0, db, Y0, W + sd - db, dh2); }
      y0 = y1; Y0 = Y1; }
    if (P.shade > 0.01) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(10,9,22,' + P.shade.toFixed(3) + ')'; g.fillRect(0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-over'; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    return { cv: cv, P: P, hx: (yn - hy0) * tn, hy: Y(hy0) - hy0, map: function (x, y) { return [x + (y <= yn ? (yn - y) * tn : 0), Y(y)]; } };
  }
  // She, drawn: X the middle of her, yf her foot, fw by fh her size. slot: a sheet of her own (two figures, two sheets).
  function liveFigure(ctx, slot, who, sh, m, X, yf, fw, fh, rx, t, A, col, still, hot, u, extra) {
    if (A <= 0.01) return null; var k = fw / sh.width, ex = extra || {};
    if (still || !m) { var Ps = { flare: 0, shade: 0 }; ctx.save(); ctx.translate(X, yf); haloBack(ctx, who, -fw / 2, -fh, fw, fh, t, A, col, true); ctx.globalAlpha = A; ctx.drawImage(sh, -fw / 2, -fh, fw, fh); ctx.restore(); return Ps; } // motion reduced: she is there, as painted
    var R = rigSheet(slot, shineBase(sh, m, t + slot * 1.7, still), m, who, t, rx, u / k), P = R.P, lit = 1 - 0.7 * P.shade, sc = P.sc * (1 + 0.05 * hot) * (ex.sc || 1), pd = RPAD * k, i;
    ctx.save(); ctx.translate(X + P.step * u + (ex.dx || 0), yf + P.dy * u); ctx.rotate(P.lean); ctx.scale(sc, sc);
    haloBack(ctx, who, -fw / 2, -fh, fw, fh, t, Math.min(1.7, A * (1 + P.flare + (ex.flare || 0))) * lit, col, false, R.hx * k, R.hy * k);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, (0.2 + 0.5 * hot + 0.45 * (P.flare + (ex.flare || 0))) * A * lit); ctx.drawImage(R.cv, -fw * 0.53 - pd * 1.06, -fh * 1.03 - pd * 1.06, (fw + 2 * pd) * 1.06, (fh + 2 * pd) * 1.06); // her light, a little larger than she is
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = A; ctx.drawImage(R.cv, -fw / 2 - pd, -fh - pd, fw + 2 * pd, fh + 2 * pd);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; for (i = 0; i < m.pts.length; i++) { var ph = (t * 0.6 + h01(i * 3.7) * 2.6) % 2.6; if (ph < 0.5) { var tw = Math.sin(ph / 0.5 * Math.PI), q = R.map(m.pts[i][0] * sh.width, m.pts[i][1] * sh.height); spark(ctx, -fw / 2 + q[0] * k, -fh + q[1] * k, fw * 0.1 * tw, [255, 252, 236], tw * A * lit, 0); } } // a stone or a pearl on her halo catches the light, then the next
    ctx.restore(); return P;
  }
  // The thing a house keeps: it is not held up on a rod any more. It comes floating in from where the bead is, with its own light, and hangs in the air
  // beside her; then, by what today is to that house: it leaps and sparkles (kind); it trembles and goes dull, a red light in it (hard); it sinks away and
  // fades (no one is looking); it comes to her and stays, warm (her mind is here). sec: seconds since it set out; ARR: how long the way takes.
  var ARR = 0.6;
  function propLive(ctx, props, pc, house, tone, sec, g, toward, rim, A, still, dock) { // dock: { x, y, h, w }: where it comes to rest when she has a film (the film has it in that very place, and takes over there)
    if (!props || !pc || sec < 0 || A <= 0.01) return; var R = g.R, u = g.u, k = still ? 1 : 1 - Math.pow(1 - c01(sec / ARR), 3), r = still ? 9 : sec - ARR, x = rim[0] + (0.74 - rim[0]) * k, y = rim[1] + (0.12 - rim[1]) * k - 0.2 * Math.sin(Math.PI * k) * (1 - k * 0.3), rot = 0, sc = 1, a = eS(sec / 0.22), red = 0, warm = 0, spk = 0, i;
    if (!still) { y += 0.028 * Math.sin(TAU * 0.42 * sec); rot = 0.07 * Math.sin(TAU * 0.3 * sec + 1); }
    if (r > 0 && !dock) { if (tone === 'g') { y -= 0.14 * eW(r / 0.7, 0, 1); spk = still ? 0.6 : eW(r / 1.8, 0, 1) + 0.25 * eS(r / 0.5); }
      else if (tone === 't') { x += still ? 0 : 0.014 * Math.sin(TAU * 13 * r) * (1 - eS(r / 1.1)); rot += 0.16 * eS(r / 0.6); a *= 1 - 0.3 * eS(r / 0.5); red = still ? 0.4 : eW(r / 1.0, 0, 1) + 0.3 * eS(r / 0.6); }
      else if (tone === 'm') { y += 0.1 * eS(r / 1.4); x += 0.05 * eS(r / 1.4); rot += 0.2 * eS(r / 1.6); a *= 1 - 0.5 * eS(r / 1.2); }
      else { var k2 = eS(r / 0.9); x += (0.06 - x) * k2; y += (0.3 - y) * k2; sc = 1 - 0.2 * k2; warm = k2; } }
    var X = g.cx + toward * x * R, Yp = g.cy + y * R, ph = g.dh * 0.52 * sc, top = c01(pc[6] - pc[7] / 2 - 0.02), bot = c01(pc[6] + pc[7] / 2 + 0.012), pw = ph * pc[2] / pc[3], o = ctx.globalCompositeOperation;
    if (dock) { var sx = g.cx + toward * rim[0] * R, sy = g.cy + rim[1] * R; X = sx + (dock.x - sx) * k; Yp = sy + (dock.y - sy) * k - 0.2 * R * Math.sin(Math.PI * k) * (1 - k * 0.3); rot *= 1 - k; ph = Math.min(dock.h / pc[7], dock.w * pc[3] / pc[2]); pw = ph * pc[2] / pc[3]; a *= 1 - eS((sec - ARR + 0.05) / 0.1); if (a <= 0.01) return; }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (!still && k < 1 && !dock) for (i = 1; i <= 3; i++) { var kb = 1 - Math.pow(1 - c01((sec - i * 0.07) / ARR), 3); glow(ctx, g.cx + toward * (rim[0] + (0.74 - rim[0]) * kb) * R, g.cy + (rim[1] + (0.12 - rim[1]) * kb - 0.2 * Math.sin(Math.PI * kb) * (1 - kb * 0.3)) * R, R * 0.14, [255, 236, 190], 0.3 * A * a * (1 - k) / i); } // the way it came, still alight
    glow(ctx, X, Yp, R * (0.34 + 0.05 * warm), red > 0.01 ? [255, 110, 80] : [255, 232, 180], (0.34 + 0.3 * warm + 0.4 * red) * A * a); if (warm > 0.01) glow(ctx, X, Yp, R * 0.6, g.col, 0.3 * warm * A);
    ctx.globalCompositeOperation = 'source-over'; ctx.translate(X, Yp); ctx.scale(toward < 0 && !dock ? -1 : 1, 1); ctx.rotate(rot); ctx.globalAlpha = A * a;
    ctx.drawImage(props, pc[0], pc[1] + top * pc[3], pc[2], (bot - top) * pc[3], -pc[5] * pw, (top - pc[6]) * ph, pw, (bot - top) * ph); ctx.restore(); // the thing itself, without its rod
    if (spk > 0.01) { ctx.globalCompositeOperation = 'lighter'; for (i = 0; i < 7; i++) { var an = i * TAU / 7 + 0.4, tw2 = still ? 0.7 : Math.max(0, Math.sin(TAU * (r * 0.9 + i * 0.29))), rr = R * (0.2 + 0.1 * h01(i * 5.3)); spark(ctx, X + rr * Math.cos(an), Yp + rr * Math.sin(an) * 0.9 - R * 0.05, R * 0.14 * tw2, [255, 250, 226], tw2 * spk * A, 0); } }
    ctx.globalCompositeOperation = o; ctx.globalAlpha = 1;
  }
  // One who has films of herself (clips.js) in the door. As everything here: a gathering (she is seen inside the doorway, small and in shadow, coming on),
  // a peak of light as she crosses the sill, and when it clears she is already out, a little too large and too bright, and settles, larger than the door.
  // Then the film of each house in turn: its thing comes to her side, and in the film she takes it up. A change of film is under one flash of light.
  function clipped(ctx, Cl, n, g, rx, fb, fw, fh, A, t) {
    var e0 = n.t0 + 0.3, e = t - e0, OUT = 0.58, out = e - OUT, fr = Cl.frame(n.who, t, { house: rx.house, t1: rx.t1, p0: rx.p0 }); if (!fr) return false;
    var grow = 1.16, set = easeOut(clamp(out / 0.75, 0, 1)), sc = out < 0 ? 0.5 + 0.3 * smooth(0, OUT, e) : grow * (1 + 0.07 * (1 - set)), X = g.cx, yf = out < 0 ? fb - fh * 0.05 * (1 - smooth(0, OUT, e)) : fb + fh * 0.05;
    var peak = Math.max(0, 1 - Math.abs(out) / 0.07), cut = fr.since < 0.16 && out > 0.3 ? 1 - fr.since / 0.16 : 0, o = ctx.globalCompositeOperation; if (fr.held !== undefined) sc *= 1 + 0.004 * Math.sin(TAU * 0.3 * t); /* her last picture, kept: it still breathes */
    var w = fw * sc, h = fh * sc, x0 = X - w / 2, y0 = yf - h;
    ctx.save();
    if (out < 0) { doorPath(ctx, g.cx - g.dw / 2, g.dy, g.dw, g.dh); ctx.clip(); ctx.globalAlpha = A * smooth(0, 0.2, e); ctx.drawImage(fr.cv, x0, y0, w, h); ctx.globalCompositeOperation = 'source-atop'; ctx.globalAlpha = 1; ctx.fillStyle = rgb(INK, 0.55 * (1 - smooth(0, OUT, e)) * A); ctx.fillRect(g.cx - g.dw / 2, g.dy, g.dw, g.dh); } // still inside: seen through the doorway, in its shadow
    else { var hot = 1 - set; haloBack(ctx, n.who, x0, y0, w, h, t, Math.min(1.7, A * (1 + 0.6 * hot + 0.5 * cut)), g.col, false, 0, 0);
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = clamp((0.1 + 0.6 * hot + 0.5 * cut) * A, 0, 1); ctx.drawImage(fr.cv, x0 - w * 0.03, y0 - h * 0.03, w * 1.06, h * 1.06); // her light, a little larger than she is
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = A; ctx.drawImage(fr.cv, x0, y0, w, h); }
    ctx.restore(); ctx.globalCompositeOperation = o; ctx.globalAlpha = 1;
    if (peak > 0.01 || cut > 0.01) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, g.cx, g.cy, g.R * 1.5, [255, 252, 236], (0.85 * peak + 0.4 * cut) * A); glow(ctx, g.cx, g.cy, g.R * 0.8, g.col, (0.5 * peak + 0.2 * cut) * A); ctx.globalCompositeOperation = o; } // the sill, or a change of film: one flash, and it is done
    return true;
  }
  // One of them in the doorway, and the thing of the house beside her.
  function soloLive(ctx, st, n, g) {
    var T = root.TSGuardian, sh = T.plain ? T.plain(n.who) : T.sheet(n.who), m = T.meta ? T.meta(n.who) : null, show = g.open * (1 - smooth(0, 0.5, g.shut)); if (show <= 0.01 || !sh) return;
    var t = g.t, still = g.still, fh = g.dh * 0.78, fw = fh * sh.width / sh.height, fb = g.dy + g.dh * 0.965, co = Math.cos(g.a), si = Math.sin(g.a), toward = Math.max(-1, Math.min(1, co * 3)) || 1, A = show * g.al, hot = 1 - g.set;
    var t1 = Math.max(n.t1 === undefined ? n.t0 : n.t1, n.t0 + 0.72), rx = { house: n.house, tone: n.tone || 'm', t1: t1 + ARR, toward: toward, p0: n.p0 ? { house: n.p0.house, tone: n.p0.tone, t1: Math.max(n.p0.t1, n.t0 + 0.72) + ARR, toward: n.p0.sg || 1 } : null }; // the thing comes first; she answers once it has come
    var Cl = root.TSClips, film = !still && Cl && Cl.ready && Cl.ready(n.who) && clipped(ctx, Cl, n, g, rx, fb, fw, fh, A, t), fs = 1.16, dock = film ? { x: g.cx + (0.8965 - 0.5) * fw * fs, y: fb + fh * 0.05 - (1 - 0.3841) * fh * fs, h: 0.153 * fh * fs, w: 0.1855 * fw * fs } : null; /* where her films have the thing: (918, 590) of 1024 by 1536, 235 high at most and 190 wide (lab8/video/frames.py) */
    if (!film) liveFigure(ctx, 0, n.who, sh, m, g.cx, fb, fw, fh, rx, t, A, g.col, still, hot, g.u); // one who has films of herself is shown in them; the others as one soft sheet
    var props = T.sheet('fx-props'), pc = props && n.house && !(film && n.house === 1) ? FXC.props[n.house - 1] : null; propLive(ctx, props, pc, n.house, n.tone || 'm', still ? 9 : t - t1, g, toward < 0 ? -1 : 1, [Math.abs(co) * 0.86, si * 0.86 + 0.08], A, still, dock); /* the first house's thing is a mirror, and she has her own */
  }
  // Two of them: yours comes out of the door and goes to the left, the other's to the right, and each answers the other as itself: of one mind, each as
  // when its mind is on a thing, and they draw together, light between them; getting on, each as when the day is kind; at odds, each as when it is hard
  // (one turns her face away, another is forward in an instant), a flash between; not looking, each as when no one looks. The one who calls it is the brighter.
  function pairLive(ctx, st, n, g) {
    var T = root.TSGuardian, pr = n.pair, sa = T.plain(n.who), sb = T.plain(pr.who), ma = T.meta(n.who), mb = T.meta(pr.who), t = g.t, still = g.still, u = g.u, R = g.R, cx = g.cx, cy = g.cy, show = g.open * (1 - smooth(0, 0.5, g.shut)); if (show <= 0.01 || !sa || !sb) return;
    var t1 = Math.max(n.t1 === undefined ? n.t0 : n.t1, n.t0 + 0.72), s = still ? 9 : t - t1, fh = R * 1.3, foot = cy + R * 0.88, A = show * g.al, hot = 1 - g.set, tone = { with: 'h', kind: 'g', hard: 't', apart: 'm' }[pr.rel] || 'm', T0 = 1.15, near = pr.rel === 'with' ? eS((s - T0) / 1.2) : 0, lead = eS((s - T0 - 1.6) / 0.8);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R * 1.05, 0, TAU); ctx.clip(); // they stand inside the wheel: its ring is the edge of the stage
    var ka = still ? 1 : eB(s / 0.6, 1.2), kb = still ? 1 : eB((s - 0.4) / 0.6, 1.2), xa = -0.38 * ka + 0.07 * near, xb = 0.38 * kb - 0.07 * near, hy = [0, 0];
    [[sa, ma, n.who, xa, g.col, 1, 0, eS(s / 0.25), pr.lead === 'a'], [sb, mb, pr.who, xb, pr.rgb || FLY, -1, 0.35, eS((s - 0.4) / 0.25), pr.lead === 'b']].forEach(function (e, i) {
      var sh = e[0], m = e[1], fw = fh * sh.width / sh.height; hy[i] = foot - fh + (m ? m.halo[1] : 0.28) * fh;
      liveFigure(ctx, i, e[2], sh, m, cx + e[3] * R, foot, fw, fh, { tone: tone, t1: t1 + T0 + e[6], toward: e[5], p0: null }, t, A * (still ? 1 : e[7]), e[4], still, hot, u, { flare: (e[8] ? 0.7 * lead : 0) + 0.5 * near, sc: e[8] ? 1 + 0.04 * lead : 1 }); });
    var my = (hy[0] + hy[1]) / 2, r = s - T0; ctx.globalCompositeOperation = 'lighter'; // what passes between them
    if (pr.rel === 'with' && near > 0.01) { glow(ctx, cx, my, R * 0.55, [255, 246, 220], 0.45 * near * A); if (!still) { var rg = (r % 2.4) / 2.4; ctx.strokeStyle = rgb(mix(g.col, [255, 255, 255], 0.6), A * near * (1 - rg)); ctx.lineWidth = Math.max(0.8, 1.2 * u); ctx.beginPath(); ctx.arc(cx, my, R * (0.15 + 0.75 * rg), 0, TAU); ctx.stroke(); } }
    else if (pr.rel === 'kind' && r > 0.3) for (var i2 = 0; i2 < 6; i2++) { var tw = still ? 0.6 : Math.max(0, Math.sin(TAU * (r * 0.7 + i2 * 0.31))) * eS((r - 0.3) / 0.6); spark(ctx, cx + (h01(i2 * 2.9) - 0.5) * R * 0.5, my - R * (0.28 + 0.3 * h01(i2 * 6.1)), R * 0.13 * tw, [255, 248, 220], tw * A, 0); }
    else if (pr.rel === 'hard' && !still && r > 0 && r < 0.9) { var fl = eW(r / 0.9, 0, 1); glow(ctx, cx, my, R * 0.5, [255, 120, 90], 0.5 * fl * A); spark(ctx, cx, my - R * 0.05, R * 0.5 * fl, [255, 220, 200], fl * A, 0.4); }
    ctx.restore();
  }
  function staged(who) { var Pp = root.TSPuppet; return !!(Pp && Pp.has(who) && root.TS_PUPPET !== false); } // one who has a paper theatre is shown in it, and needs no painted door
  function nicheReady(st) { var bd = st.bead, n = bd && bd.niche, T = root.TSGuardian; if (n && staged(n.who)) return true; return !!(n && T && T.sheet('fx-door-frame') && T.sheet('fx-door-leaves') && (T.plain ? T.plain(n.who) : T.sheet(n.who))); }
  function niche(ctx, L, st, lightUp) {
    if (!nicheReady(st) || (st.mood && st.mood.a > 0.3) || st.peek > 0.3 || (st.bzAnim && st.bzAnim.on)) return false;
    var bd = st.bead, n = bd.niche, T = root.TSGuardian, fr = T.sheet('fx-door-frame'), lv = T.sheet('fx-door-leaves'), sh = T.plain ? T.plain(n.who) : T.sheet(n.who);
    var still = !!st.reduced, t = st.t, c = still ? 9 : t - n.t0, shut = n.out === null ? 0 : smooth(0, 0.4, t - n.out), front = 1 - clamp(Math.abs(st.pos) * 2.6, 0, 1), al = (1 - smooth(0.55, 1, shut)) * front * lightUp; if (al <= 0.01) return true;
    var sl = slot(L, st, 0), k = sl.w / K.W, u = L.u, cx = sl.x + K.CX * k, cy = sl.y + K.CY * k, R = K.RCORE * k, dh = R * 2.04, dw = dh * DOOR.w / DOOR.h, dx = cx - dw / 2, dy = cy - dh * 0.5, col = n.rgb || FLY;
    var come = still ? 1 : smooth(0, 0.22, c), peak = still ? 0 : Math.max(0, 1 - Math.abs(c - 0.26) / 0.06), open = (still ? 1 : easeOut(clamp((c - 0.25) / 0.42, 0, 1))) * (1 - smooth(0, 0.7, shut)), set = still ? 1 : easeOut(clamp((c - 0.25) / 0.65, 0, 1)), ts = still ? 0 : st12(t), i;
    ctx.save();
    var dk = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.03); dk.addColorStop(0, rgb(INK, 0.9 * come * al)); dk.addColorStop(0.82, rgb(INK, 0.74 * come * al)); dk.addColorStop(1, rgb(INK, 0)); ctx.fillStyle = dk; ctx.beginPath(); ctx.arc(cx, cy, R * 1.03, 0, TAU); ctx.fill(); // the middle of the wheel darkens to receive it
    if (staged(n.who)) { // the paper theatre: the wheel's middle darkens, a peak of light, and the stage is there, a little too large, and settles
      var th = still || c >= 0.26, t1h = Math.max(n.t1 === undefined ? n.t0 : n.t1, n.t0 + 0.9), gone = n.p0 ? { house: n.p0.house, tone: n.p0.tone, since: t - t1h } : null;
      if (th) root.TSPuppet.draw(ctx, n.who, cx, cy, R * (1 + 0.05 * (1 - set)), t, { ground: st.ground, look: st.look, rgb: n.rgb, house: n.house, tone: n.tone || 'm', ang: bd.a, since: still ? 9 : t - t1h, gone: gone, still: still, al: al * (1 - smooth(0, 0.8, shut)) });
      if (!still && peak > 0.01 && n.out === null) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, cx, cy, R * 1.15, [255, 250, 230], 0.85 * peak * al); ctx.globalCompositeOperation = 'source-over'; }
      else if (!still && !th) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, cx, cy, R * 0.5 * come, [255, 246, 220], 0.5 * come * al); ctx.globalCompositeOperation = 'source-over'; }
      ctx.restore(); return true;
    }
    var s0 = 0.95 + 0.05 * come; ctx.translate(cx, cy); ctx.scale(s0, s0); ctx.translate(-cx, -cy);
    ctx.save(); doorPath(ctx, dx, dy, dw, dh); ctx.clip(); // through the doorway: dark, her own light in it, and the two leaves swung in against the sides
    ctx.globalAlpha = come * al; ctx.fillStyle = 'rgb(9,9,20)'; ctx.fillRect(dx, dy, dw, dh); glow(ctx, cx, dy + dh * 0.44, dw * 0.62, col, 0.55 * open * al); glow(ctx, cx, dy + dh * 0.44, dw * 0.3, [255, 250, 230], 0.3 * open * al);
    var seam = DOOR.seam, lw = dw * seam * (1 - 0.86 * open), rw = dw * (1 - seam) * (1 - 0.86 * open), xl = dx + DOOR.xl * dw, xr = dx + DOOR.xr * dw, shade = 0.5 * open;
    ctx.globalAlpha = come * al; ctx.drawImage(lv, 0, 0, lv.width * seam, lv.height, xl - (DOOR.xl * dw) * (1 - 0.86 * open), dy, lw, dh); ctx.drawImage(lv, lv.width * seam, 0, lv.width * (1 - seam), lv.height, xr + (1 - DOOR.xr) * dw * (1 - 0.86 * open) - rw, dy, rw, dh);
    if (shade > 0.01) { ctx.fillStyle = rgb(INK, shade * come * al); ctx.fillRect(dx, dy, lw + (xl - dx), dh); ctx.fillRect(xr - rw, dy, rw + (dx + dw - xr), dh); } // a leaf turned edge-on takes less light
    ctx.restore();
    ctx.globalAlpha = come * al; ctx.drawImage(fr, dx, dy, dw, dh); // the frame over it all
    if (!still && (come < 1 || open < 0.25) && n.out === null) { ctx.globalCompositeOperation = 'lighter'; var sx = dx + seam * dw, sa = (come * (1 - open * 4 < 0 ? 0 : 1 - open * 4) * 0.8 + peak) * al; hair(ctx, sx, dy + DOOR.ya * dh, sx, dy + DOOR.yb * dh, [255, 250, 226], sa, sa * 0.7, Math.max(1, (1.2 + 3 * peak) * u)); if (peak > 0.01) glow(ctx, cx, cy, R * 0.9, [255, 250, 230], 0.7 * peak * al); ctx.globalCompositeOperation = 'source-over'; } // light down the seam, and the peak
    var stage = { cx: cx, cy: cy, R: R, u: u, t: t, still: still, open: open, shut: shut, set: set, al: al, col: col, dh: dh, dy: dy, dw: dw, a: bd.a };
    if (n.pair) pairLive(ctx, st, n, stage); else soloLive(ctx, st, n, stage); // who comes out of it, and how she moves, is above
    ctx.restore(); return true;
  }
  /* ---------- the one on duty, shown as the day begins ----------
     Each day one of the person's own ten keeps the day (guardianOfDay in the engine), and the whole day is said in her voice. Before the bead says anything
     she is shown: the room darkens, her own star on the wheel gathers light, a peak one or two frames long, and she is there, thrown large over the card as
     light (never solid), a glory behind her head, standing in the colour of the day. Under her: who she is, where she lives, her greeting, what to wear.
     A touch lets it go. With motion reduced she is simply there. One not yet painted is shown as her star. */
  var DUTY = 5.6;
  // The Moon as she is today, in the painting's own materials: the dark of her in night enamel, the lit part in pearl, a hair of gold where light ends, a
  // gold wire and a ring of small pearls round her. elong: how far she stands from the Sun (0 new, 90 first quarter, 180 full, 270 last quarter).
  function moonFace(ctx, x, y, r, elong, a, u) {
    var e = ((elong % 360) + 360) % 360, wan = e > 180, ee = wan ? 360 - e : e, tx = r * Math.cos(ee * Math.PI / 180), lit = (1 - Math.cos(ee * Math.PI / 180)) / 2, i, lw = Math.max(0.6, 0.8 * u);
    ctx.save(); ctx.translate(x, y); if (wan) ctx.scale(-1, 1); ctx.globalAlpha = a;
    var dk = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r); dk.addColorStop(0, 'rgb(34,40,70)'); dk.addColorStop(1, 'rgb(10,12,28)'); ctx.fillStyle = dk; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
    if (lit > 0.004) {
      ctx.save(); ctx.beginPath(); ctx.moveTo(0, -r); ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); ctx.ellipse(0, 0, Math.max(0.01, Math.abs(tx)), r, 0, Math.PI / 2, tx > 0 ? -Math.PI / 2 : Math.PI * 1.5, tx > 0); ctx.closePath(); ctx.clip();
      var pg = ctx.createLinearGradient(r, -r * 0.3, -r * 0.6, r * 0.4); pg.addColorStop(0, 'rgb(255,253,242)'); pg.addColorStop(0.55, 'rgb(236,230,214)'); pg.addColorStop(1, 'rgb(202,196,184)'); ctx.fillStyle = pg; ctx.fillRect(-r, -r, 2 * r, 2 * r);
      ctx.globalCompositeOperation = 'lighter'; [[0.3, -0.45, 0.5, [255, 214, 226]], [0.55, 0.3, 0.42, [206, 226, 255]], [-0.1, 0.1, 0.5, [226, 255, 236]]].forEach(function (q) { glow(ctx, q[0] * r, q[1] * r, q[2] * r, q[3], 0.16 * a); }); ctx.globalCompositeOperation = 'source-over'; // mother-of-pearl: faint rose, blue and green in the white
      ctx.globalAlpha = a; [[0.38, -0.3, 0.17], [0.6, 0.22, 0.11], [0.12, 0.42, 0.2], [0.1, -0.62, 0.09], [-0.3, -0.05, 0.14], [-0.42, 0.5, 0.1], [0.74, -0.2, 0.06]].forEach(function (q) { ctx.fillStyle = 'rgba(150,146,150,0.22)'; ctx.beginPath(); ctx.arc(q[0] * r, q[1] * r, q[2] * r, 0, TAU); ctx.fill(); ctx.strokeStyle = rgb([176, 140, 78], 0.5 * a); ctx.lineWidth = lw * 0.7; ctx.stroke(); }); // her seas, each closed by a wire
      ctx.restore();
      if (lit < 0.985) { ctx.strokeStyle = rgb(GILT, 0.9 * a); ctx.lineWidth = lw; ctx.beginPath(); ctx.ellipse(0, 0, Math.max(0.01, Math.abs(tx)), r, 0, Math.PI / 2, tx > 0 ? -Math.PI / 2 : Math.PI * 1.5, tx > 0); ctx.stroke(); } // where the light ends
    }
    ctx.globalAlpha = a; ctx.strokeStyle = rgb(GILT, 1); ctx.lineWidth = Math.max(0.9, 1.3 * u); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.strokeStyle = rgb([120, 84, 30], 0.9); ctx.lineWidth = lw * 0.6; ctx.beginPath(); ctx.arc(0, 0, r + 2.2 * u, 0, TAU); ctx.stroke();
    for (i = 0; i < 36; i++) { var an = i * TAU / 36, px = (r + 6 * u) * Math.cos(an), py = (r + 6 * u) * Math.sin(an), pr = (i % 3 === 0 ? 1.9 : 1.2) * u; ctx.fillStyle = 'rgb(240,234,220)'; ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(px - pr * 0.3, py - pr * 0.3, pr * 0.35, 0, TAU); ctx.fill(); } // a string of pearls round her
    ctx.restore();
  }
  // As the day begins: the Moon as she is today, and under her the day's three lucky things: its colour, its quarter, its number. (The one on duty is not
  // shown here: she comes when the bead is turned and the door opens.) The room darkens, light gathers where the Moon will be, a peak, and when it clears
  // she is there, a little too large and too bright, and settles; the three land after her, one at a time. A tap sends it all away.
  function duty(ctx, L, st) {
    var d = st.duty; if (!d || st.t < d.t0) return; var still = !!st.reduced, c = still ? 9 : st.t - d.t0, out = (d.skip !== null && d.skip !== undefined ? 1 - smooth(0, 0.25, st.t - d.skip) : 1) * (1 - smooth(DUTY - 0.5, DUTY, st.t - d.t0)); if (out <= 0.004) return;
    var u = L.u, T = root.TSGuardian, rays = T ? T.sheet('fx-rays') : null, G0 = 0.34, gather = smooth(0, G0, c), peak = still ? 0 : Math.max(0, 1 - Math.abs(c - G0 - 0.03) / 0.07), there = c >= G0, set = easeOut(clamp((c - G0) / 0.65, 0, 1)), col = d.rgb || [226, 232, 250];
    var mx = L.cx, my = L.h * 0.25, mr = Math.min(L.w * 0.185, L.h * 0.095), lit = d.moon ? d.moon.lit : 0.5, i, tt = still ? 0 : st.t;
    ctx.save(); ctx.globalAlpha = 1; ctx.fillStyle = rgb(INK, (0.86 + 0.12 * (there ? set : 0)) * gather * out); ctx.fillRect(0, 0, L.w, L.h); // the room darkens, nearly to black once she is there
    ctx.globalCompositeOperation = 'lighter';
    if (!there) { for (i = 0; i < 16; i++) { var an = i * TAU / 16 + 0.2, r1 = (70 - 50 * gather) * u, r0 = r1 + (26 + 20 * h01(i * 3.1)) * u * (1 - gather * 0.5); hair(ctx, mx + r0 * Math.cos(an), my + r0 * Math.sin(an), mx + r1 * Math.cos(an), my + r1 * Math.sin(an), col, 0, 0.85 * gather * out, Math.max(0.6, 0.9 * u)); } glow(ctx, mx, my, (10 + 26 * gather) * u, [255, 250, 230], 0.8 * gather * out); } // light is drawn in to where she will be
    if (peak > 0.01) { glow(ctx, mx, my, L.w * 0.9, [255, 252, 236], 0.85 * peak * out); ctx.fillStyle = rgb(col, 0.2 * peak * out); ctx.fillRect(0, 0, L.w, L.h); }
    if (there) {
      var sc = 1 + 0.08 * (1 - set), hot = 1 - set, br = still ? 0 : Math.sin(tt * 1.1);
      glow(ctx, mx, my, mr * (2.5 + 0.12 * br), col, (0.16 + 0.34 * lit + 0.25 * hot) * out); glow(ctx, mx, my, mr * 1.5, [255, 250, 236], (0.1 + 0.24 * lit) * out);
      if (rays) for (i = 0; i < 24; i++) { var a2 = i * TAU / 24 + (still ? 0 : tt * 0.05), long = i % 2 === 1, wv = still ? 0.5 : 0.5 + 0.5 * Math.sin(tt * 1.6 - i * 0.52), len = mr * (long ? 0.95 : 0.6) * (0.84 + 0.16 * wv) * (0.4 + 0.6 * set), rr = mr * 1.16; // a glory round her: the painted rays, turning slowly, a swell running round them
        piece(ctx, rays, FXC.rays[long ? [0, 2, 4][((i - 1) / 2) % 3] : (i % 4 === 0 ? 1 : 3)], { x: mx + rr * Math.cos(a2), y: my + rr * Math.sin(a2), h: len, rot: a2 + Math.PI / 2, a: (0.5 + 0.4 * lit) * out * set }); }
      ctx.globalCompositeOperation = 'source-over'; moonFace(ctx, mx, my, mr * sc, d.moon ? d.moon.elong : 90, out, u);
      if (hot > 0.01) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, mx, my, mr * 1.3, [255, 252, 240], 0.7 * hot * out); }
    }
    ctx.globalCompositeOperation = 'source-over'; // the words under her: each is there at once, none assembled
    var y = my + mr * 2.12 + 16 * u, wa = function (t0) { return (still ? 1 : smooth(t0, t0 + 0.22, c)) * out; }; // under the reach of her rays
    var line = function (s, size, weight, colr, a, gap, gl) { if (!s || a <= 0.01) return; y += gap * u; var z = isZh(s), f = (z ? weight + ' ' + size * u : 'italic ' + weight + ' ' + (size + 1) * u) + 'px ' + SERIF; ctx.font = f; ctx.globalAlpha = a; ctx.shadowColor = rgb(col, 0.85); ctx.shadowBlur = (gl || 0) * u * Math.min(2, root.devicePixelRatio || 1); wrap2(ctx, s, L.w - 40 * u).forEach(function (q, j) { if (j) y += (size + 7) * u; txt(ctx, q, L.cx, y, { font: f, color: colr, sp: z ? 0.6 * u : 0 }); }); ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)'; };
    ctx.globalAlpha = wa(G0 + 0.12); txt(ctx, d.tag, L.cx, y, { font: capsFont(d.tag, u, 10.5, 9.4, '700'), color: rgb(GILT, 0.95), sp: 2.2 * u });
    line(d.name, 29, '600', rgb(IVORY), wa(G0 + 0.18), 38, 10); line(d.post, 13, '500', rgb(IVORY, 0.78), wa(G0 + 0.4), 24, 0);
    var iy = y + 74 * u, gap = Math.min(L.w * 0.3, 112 * u), R0 = 21 * u; // the three lucky things: each in a gold wire, its name over it and what it is under it
    (d.items || []).forEach(function (it, j) {
      var t0 = G0 + 0.6 + j * 0.2, a = wa(t0), x = L.cx + (j - 1) * gap, pop = still ? 1 : 1 + 0.16 * (1 - easeOut(clamp((c - t0) / 0.55, 0, 1))), R = R0 * pop, q; if (a <= 0.01) return;
      ctx.globalAlpha = a; txt(ctx, it.label, x, iy - R0 - 12 * u, { font: capsFont(it.label, u, 9.8, 8.6, '700'), color: rgb(GILT, 0.95), sp: 1.6 * u });
      if (pop > 1.01) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, iy, R * 2, it.rgb || [255, 240, 200], 0.5 * (pop - 1) / 0.16 * a); ctx.globalCompositeOperation = 'source-over'; }
      ctx.globalAlpha = a; ctx.fillStyle = 'rgba(12,12,26,0.86)'; ctx.beginPath(); ctx.arc(x, iy, R, 0, TAU); ctx.fill(); ctx.strokeStyle = rgb(GILT, 1); ctx.lineWidth = Math.max(0.9, 1.2 * u); ctx.stroke(); ctx.strokeStyle = rgb([120, 84, 30], 0.9); ctx.lineWidth = Math.max(0.5, 0.6 * u); ctx.beginPath(); ctx.arc(x, iy, R + 2.4 * u, 0, TAU); ctx.stroke();
      if (it.kind === 'colour') { var qd = R * 0.6; inkFill(ctx, [x, iy - qd, x + qd, iy, x, iy + qd, x - qd, iy], it.rgb, a, GILT, Math.max(0.7, 0.9 * u)); hair(ctx, x - qd * 0.45, iy - qd * 0.1, x - qd * 0.05, iy - qd * 0.5, [255, 255, 255], 0.7 * a, 0, Math.max(0.6, 0.8 * u)); } // a lozenge of enamel in the colour itself
      else if (it.kind === 'dir') { for (q = 0; q < 8; q++) { var aq = q * TAU / 8, r0 = R * (q % 2 ? 0.8 : 0.68); hair(ctx, x + r0 * Math.cos(aq), iy + r0 * Math.sin(aq), x + R * 0.94 * Math.cos(aq), iy + R * 0.94 * Math.sin(aq), GILT, 0.8 * a, 0, Math.max(0.5, 0.7 * u)); }
        if (it.angle === null || it.angle === undefined) { ctx.strokeStyle = rgb(GILT, a); ctx.lineWidth = Math.max(0.6, 0.8 * u); ctx.beginPath(); ctx.arc(x, iy, R * 0.34, 0, TAU); ctx.stroke(); } // the middle: no needle, a ring round the pearl
        else { var na = it.angle * Math.PI / 180, cs = Math.cos(na), sn = Math.sin(na), nl = R * 0.62, nw = R * 0.16; inkFill(ctx, [x + nl * cs, iy + nl * sn, x - nw * sn, iy + nw * cs, x - nl * 0.34 * cs, iy - nl * 0.34 * sn, x + nw * sn, iy - nw * cs], [214, 66, 46], a, GILT, Math.max(0.6, 0.8 * u)); } // a needle of red enamel, north at the top
        ctx.fillStyle = rgb([240, 234, 220], a); ctx.beginPath(); ctx.arc(x, iy, 2.4 * u, 0, TAU); ctx.fill(); }
      else { ctx.shadowColor = rgb([255, 214, 120], 0.8); ctx.shadowBlur = 6 * u; txt(ctx, it.value, x, iy + 7.5 * u, { font: '700 ' + 22 * u + 'px ' + SERIF, color: rgb([255, 236, 184], a) }); ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)'; }
      if (it.kind !== 'num') { var zv = isZh(it.value); ctx.globalAlpha = a; txt(ctx, it.value, x, iy + R0 + 22 * u, { font: (zv ? '600 ' + 15.5 * u : 'italic 600 ' + 15 * u) + 'px ' + SERIF, color: rgb(IVORY, 0.96), sp: zv ? 0.6 * u : 0 }); if (it.note) txt(ctx, it.note, x, iy + R0 + 39 * u, { font: (isZh(it.note) ? '500 ' + 11.5 * u : 'italic 500 ' + 12 * u) + 'px ' + SERIF, color: rgb(IVORY, 0.7) }); }
    });
    if (d.hint && !still) { ctx.globalAlpha = wa(G0 + 2.0) * (0.45 + 0.35 * Math.sin(st.t * 2.1)); txt(ctx, d.hint, L.cx, L.h - 34 * u, { font: capsFont(d.hint, u, 9.6, 8.4, '700'), color: rgb(GILT), sp: 1.8 * u }); }
    ctx.restore();
  }
  /* ---------- the firefly bead: a small light threaded on the rim of the chart ----------
     It rests in the house of today's Moon and lights the sign it rests on. Taken hold of, it goes round the rim with the finger; the card
     darkens round it, and at each house it says two short lines: which house this is, and who is there today. Like everything else here
     the words are not put together in front of the eye: the bead flares for a frame or two and the line is there, a little too large and
     too bright, and settles. The bead is drawn on the card (so it leans with it); the words are drawn on the screen (so they stay sharp). */
  var FLY = [208, 255, 118], BEAD_OUT = 0.3; // its light; how far outside the edge of the ring it rides, in U
  var STEMLIGHT = [ // the bead is the day master of whoever it belongs to: ten stems, ten lights. Each has its colour, the shape of its heart, its rays, and what goes about it
    { col: [150, 255, 140], core: 'leaf', rays: 5, sparks: 'rise' },   // jia: a tree
    { col: [208, 255, 118], core: 'round', rays: 8, sparks: 'orbit' }, // yi: a vine; the firefly's own green
    { col: [255, 214, 110], core: 'sun', rays: 12, sparks: 'orbit' },  // bing: the sun
    { col: [255, 172, 98], core: 'flame', rays: 0, sparks: 'rise' },   // ding: a candle
    { col: [240, 200, 140], core: 'peak', rays: 6, sparks: 'none' },   // wu: a mountain
    { col: [236, 226, 150], core: 'field', rays: 4, sparks: 'orbit' }, // ji: a field
    { col: [220, 236, 255], core: 'blade', rays: 4, sparks: 'none' },  // geng: a blade
    { col: [255, 226, 240], core: 'pearl', rays: 0, sparks: 'orbit' }, // xin: a pearl
    { col: [110, 200, 255], core: 'round', rays: 0, sparks: 'wave' },  // ren: the sea
    { col: [170, 236, 255], core: 'drop', rays: 6, sparks: 'fall' }    // gui: dew
  ], LIGHT = STEMLIGHT[1];
  function beadCore(g, kind, x, y, r, t, still) { // the heart of the light, in the shape of what it is
    var p = new Path2D(), i, a, rr;
    if (kind === 'drop' || kind === 'flame') { var sw = kind === 'flame' && !still ? 0.3 * r * Math.sin(t * 7.3) : 0, top = kind === 'flame' ? 2.6 : 2.1; p.moveTo(x + sw, y - top * r); p.bezierCurveTo(x + 0.25 * r, y - 1.1 * r, x + 1.05 * r, y - 0.35 * r, x + r, y + 0.25 * r); p.arc(x, y + 0.25 * r, r, 0, Math.PI); p.bezierCurveTo(x - 1.05 * r, y - 0.35 * r, x - 0.25 * r, y - 1.1 * r, x + sw, y - top * r); }
    else if (kind === 'leaf') { p.moveTo(x, y - 2.1 * r); p.quadraticCurveTo(x + 1.6 * r, y - 0.2 * r, x, y + 1.5 * r); p.quadraticCurveTo(x - 1.6 * r, y - 0.2 * r, x, y - 2.1 * r); }
    else if (kind === 'peak') { p.moveTo(x, y - 1.8 * r); p.lineTo(x + 1.7 * r, y + 1.1 * r); p.lineTo(x - 1.7 * r, y + 1.1 * r); p.closePath(); }
    else if (kind === 'field') { p.moveTo(x, y - 1.5 * r); p.lineTo(x + 1.5 * r, y); p.lineTo(x, y + 1.5 * r); p.lineTo(x - 1.5 * r, y); p.closePath(); }
    else if (kind === 'blade') { p.moveTo(x, y - 2.8 * r); p.lineTo(x + 0.42 * r, y - 0.42 * r); p.lineTo(x + 1.5 * r, y); p.lineTo(x + 0.42 * r, y + 0.42 * r); p.lineTo(x, y + 2.8 * r); p.lineTo(x - 0.42 * r, y + 0.42 * r); p.lineTo(x - 1.5 * r, y); p.lineTo(x - 0.42 * r, y - 0.42 * r); p.closePath(); }
    else if (kind === 'sun') { for (i = 0; i < 24; i++) { a = i * TAU / 24 + (still ? 0 : t * 0.25); rr = i % 2 ? 1.02 * r : 1.66 * r; if (i) p.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); else p.moveTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); } p.closePath(); }
    else p.arc(x, y, kind === 'pearl' ? 1.18 * r : r, 0, TAU);
    g.fill(p);
    if (kind === 'pearl') { g.fillStyle = 'rgba(255,255,255,0.95)'; g.beginPath(); g.arc(x - 0.42 * r, y - 0.44 * r, 0.3 * r, 0, TAU); g.fill(); }
  }
  function beadXY(a) { var r = K.ROUT + BEAD_OUT * K.U; return [K.CX + r * Math.cos(a), K.CY + r * Math.sin(a)]; }
  function sayAlpha(st, say) { return !say ? 0 : say.out === null || say.out === undefined ? 1 : 1 - clamp((st.t - say.out) / 0.3, 0, 1); }
  function beadHit(st, px, py) {
    if (st.bead === undefined || st.bead === null) return false;
    var p = beadXY(st.bead), d = Math.hypot(px - p[0], py - p[1]), m = st.moon !== undefined ? K.ringPoint(st.moon, K.ROUT + 1.2 * K.U) : null;
    return d < 9.5 * K.U && (!m || d <= Math.hypot(px - m[0], py - m[1])); // the Moon beside it still answers for itself
  }
  var BEAD_PERCH = -2.25; // on a picture card it keeps one place on the rim: up and to the left
  function beadLight(g, x, y, q, t, o) { // the light itself, in whatever measure it is given: q is its unit (U on a card, about a third of u on the screen)
    var al = o.al, on = o.on || 0, hot = o.hot || 0, fl = o.fl || 0, br = o.br, big = o.big || 1, still = o.still, i, gr;
    gr = g.createRadialGradient(x, y, 0, x, y, 5.2 * q * big); gr.addColorStop(0, rgb(INK, 0.6 * al)); gr.addColorStop(0.45, rgb(INK, 0.34 * al)); gr.addColorStop(1, rgb(INK, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 5.2 * q * big, 0, TAU); g.fill(); // a little dark under it: on gold a light needs something to be seen against
    g.globalCompositeOperation = 'lighter';
    if (!still) { var pk = (t * 0.4) % 1; g.strokeStyle = rgb(FLY, 0.55 * (o.fresh ? 1 : 0.5) * (1 - pk) * (1 - pk) * (o.idle === undefined ? 1 : o.idle) * al); g.lineWidth = 0.26 * q; g.beginPath(); g.arc(x, y, (2.2 + 8 * easeOut(pk)) * q, 0, TAU); g.stroke(); } // a ring going out from it, over and over, so that the eye finds it
    var R = (7 + 1.4 * br + 3.2 * fl + 3.4 * on + 8 * hot) * q * big;
    gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, rgb(FLY, (0.7 + 0.15 * br + 0.15 * fl) * al)); gr.addColorStop(0.22, rgb(FLY, (0.3 + 0.12 * fl + 0.1 * on + 0.3 * hot) * al)); gr.addColorStop(1, rgb(FLY, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
    var nr = LIGHT.rays, sp = LIGHT.sparks, kd = LIGHT.core;
    if (nr) { // thin rays of uneven length: a tree's go up like branches, a blade's and a field's keep still, the rest turn slowly
      g.strokeStyle = rgb(FLY, (0.5 + 0.25 * br + 0.25 * fl) * al); g.lineWidth = 0.26 * q; g.beginPath();
      for (i = 0; i < nr; i++) { var an = kd === 'leaf' ? -Math.PI * 5 / 6 + i * Math.PI * 2 / 3 / (nr - 1) : i * TAU / nr + (kd === 'blade' || kd === 'field' ? Math.PI / 4 : still ? 0 : t * 0.35), r0 = 2.5 * q * big, r1 = (i % 2 ? 3.5 : 4.9 + 1.0 * br + 1.6 * fl + 2 * on) * q * big; g.moveTo(x + r0 * Math.cos(an), y + r0 * Math.sin(an)); g.lineTo(x + r1 * Math.cos(an), y + r1 * Math.sin(an)); }
      g.stroke();
    }
    if (kd === 'pearl') { g.strokeStyle = rgb(FLY, 0.55 * al); g.lineWidth = 0.2 * q; g.beginPath(); g.arc(x, y, 2.9 * q * big, 0, TAU); g.stroke(); }
    if (!still && sp !== 'none') for (i = 0; i < 3; i++) { // what goes about it: sparks circling; or rising, as from a flame or a tree; or one drop falling; or rings going out over water
      var sx, sy, sal = 0.55 + 0.35 * Math.sin(t * 3.1 + i * 2), srad = 0.34 * q;
      if (sp === 'rise') { var ph = (t * 0.42 + i / 3) % 1; sx = x + 1.5 * q * Math.sin(t * 1.3 + i * 2.1); sy = y - (2.2 + 5.4 * ph) * q * big; sal = 0.95 * (1 - ph); }
      else if (sp === 'fall') { if (i) continue; var pf = (t * 0.45) % 1; if (pf > 0.7) continue; pf /= 0.7; sx = x; sy = y + (1.9 + 6.5 * pf * pf) * q * big; sal = 1 - pf; srad = 0.44 * q; }
      else if (sp === 'wave') { if (i > 1) continue; var pw = (t * 0.33 + i * 0.5) % 1; g.strokeStyle = rgb(FLY, 0.6 * (1 - pw) * al); g.lineWidth = 0.24 * q; g.beginPath(); g.ellipse(x, y, (2.3 + 5.6 * pw) * q * big, (2.3 + 5.6 * pw) * q * big * 0.62, 0, 0, TAU); g.stroke(); continue; }
      else { var sa = t * (1.15 + 0.4 * i) * (i % 2 ? -1 : 1) + i * 2.1, sr = (3.0 + 0.6 * Math.sin(t * 0.8 + i * 1.7) + 1.4 * on) * q * big; sx = x + sr * Math.cos(sa); sy = y + sr * 0.82 * Math.sin(sa); }
      g.fillStyle = rgb(FLY, sal * al); g.beginPath(); g.arc(sx, sy, srad, 0, TAU); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = rgb([(FLY[0] + 765) / 4, (FLY[1] + 765) / 4, (FLY[2] + 765) / 4], al); beadCore(g, kd, x, y, (1.6 + 0.12 * br + 0.35 * fl + 0.25 * on + 0.5 * hot) * q * big, t, still);
  }
  function beadOn(g, st, lit, i) { // on the chart it rides the rim where it was left; on a picture card it keeps its perch
    var bd = st.bead, U = K.U, al = (bd.alpha === undefined ? 1 : bd.alpha) * lit; if (al <= 0.01) return;
    var chart = i === 0, mine = !!bd.say && (bd.say.card || 0) === i, still = !!st.reduced, t = st.t, on = chart ? bd.on || 0 : 0, idle = 1 - on, br = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.3 + i);
    var hot = !chart || still || bd.t0 === undefined || bd.t0 === null ? 0 : 1 - easeOut((t - bd.t0) / 0.5), dim = Math.max(on, mine ? 0.55 * sayAlpha(st, bd.say) : 0), fl = still ? 0 : Math.pow(Math.max(0, Math.sin(t * 1.75 + i * 0.9)), 8); // like the insect it flashes, about every three and a half seconds
    var rk = !still && bd.react !== undefined && bd.react !== null && (bd.card || 0) === i ? (t - bd.react) / 1.7 : -1, pulse = rk >= 0 && rk < 1 ? Math.pow(Math.sin(rk * Math.PI * 3.5), 2) * (1 - 0.6 * rk) : 0; // it cannot believe what it has just been told: it swells and shrinks, three or four times, a little less each time
    var a = (chart ? bd.a : BEAD_PERCH) + (still ? 0 : (0.03 * Math.sin(t * 0.9 + i) + 0.012 * Math.sin(t * 2.7 + 1)) * idle), r = K.ROUT + BEAD_OUT * U + (still ? 0 : 0.34 * U * Math.sin(t * 1.7 + 0.6 + i) * idle); // left alone it hovers: a little along the rim, a little off it
    var x = K.CX + r * Math.cos(a) + 0.5 * U * pulse * Math.sin(t * 43), y = K.CY + r * Math.sin(a) + 0.4 * U * pulse * Math.sin(t * 37 + 1);
    g.save();
    if (dim > 0.01) { g.fillStyle = rgb(INK, 0.42 * dim * al); g.fillRect(0, 0, K.W, K.H); } // the card darkens while it speaks, so that a small light can be read by
    if (chart) {
      g.globalCompositeOperation = 'lighter';
      if (bd.sign >= 0) { g.fillStyle = rgb(FLY, (0.08 + 0.05 * fl + 0.15 * on + 0.3 * hot) * al); g.fill(K.signPath(bd.sign)); } // the sign it rests on takes its light
      if (bd.ring !== undefined && bd.ring !== null && !still) { // all twelve seen: the whole ring answers, once
        var k9 = (t - bd.ring) / 0.9; if (k9 >= 0 && k9 < 1) { g.strokeStyle = rgb(FLY, (k9 < 0.07 ? 1 : 1 - easeOut(k9)) * al); g.lineWidth = (1.2 + 9 * (1 - easeOut(k9))) * U; g.beginPath(); g.arc(K.CX, K.CY, (K.ROUT + K.RCORE) / 2, 0, TAU); g.stroke(); }
      }
      if (bd.trail && !still) bd.trail.forEach(function (q) { // where it has just been: a tail that is gone in half a second
        var age = (t - q[1]) / 0.5; if (age < 0 || age >= 1) return; var p2 = beadXY(q[0]), k2 = 1 - age;
        g.fillStyle = rgb(FLY, 0.42 * k2 * k2 * al); g.beginPath(); g.arc(p2[0], p2[1], (0.35 + 1.25 * k2) * U, 0, TAU); g.fill();
      });
      g.globalCompositeOperation = 'source-over';
    }
    beadLight(g, x, y, U, t, { al: al, on: on, hot: hot, fl: Math.max(fl, pulse), br: br, big: 1 + 1.35 * pulse, fresh: chart && bd.fresh, idle: idle, still: still });
    g.restore();
  }
  function ghostPlace(L, st) { // where the keeper of the house is thrown: outward from the bead, never into the wheel; and whether the words must give her the top of the screen
    var bd = st.bead, say = bd && bd.say, G = root.TSGuardian; if (!say || !say.fig || say.card || !G || nicheReady(st)) return null; var sh = G.sheet(say.fig); if (!sh) return null; // when she stands in the door, nothing is thrown
    var sl = slot(L, st, 0), u = L.u, k = sl.w / K.W, p = beadXY(bd.a), bx = sl.x + p[0] * k, by = sl.y + p[1] * k, co = Math.cos(bd.a), si = Math.sin(bd.a);
    var w = (92 + 40 * Math.max(0, si)) * u, h = w * sh.height / sh.width, low = si < -0.7, x = bx + co * (0.42 * w + 8 * u), y = by + si * (0.5 * h + 8 * u), floor = sl.y + (K.CY - K.ROUT) * k + 36 * u; // there is more room under the wheel than beside it; floor: the foot of the words when they are set over the top
    x = clamp(x, w / 2 - 12 * u, L.w - w / 2 + 12 * u); y = clamp(y, h / 2 + 46 * u, L.h - h / 2 - 64 * u); if (!low && y - h / 2 < floor) y = floor + h / 2;
    return { sh: sh, x: x, y: y, w: w, h: h, bx: bx, by: by, co: co, si: si, low: low };
  }
  function ghostOut(ctx, L, st, lightUp) { // the bead throws her as a lantern throws a picture: she is light, seen through, and what is left of her goes on outward
    var bd = st.bead, say = bd && bd.say, q = ghostPlace(L, st); if (!q || (st.mood && st.mood.a > 0.3) || st.peek > 0.3 || (st.bzAnim && st.bzAnim.on)) return;
    var front = 1 - clamp(Math.abs(st.pos) * 2.6, 0, 1), al = sayAlpha(st, say) * (bd.alpha === undefined ? 1 : bd.alpha) * front * lightUp; if (al <= 0.01) return;
    var u = L.u, t = st.t, still = !!st.reduced, k = still ? 9 : t - say.t0, come = easeOut(clamp(k / 0.2, 0, 1)), peak = still ? 0 : Math.max(0, 1 - Math.abs(k - 0.2) / 0.07), set = easeOut(clamp((k - 0.2) / 0.6, 0, 1)), sc = 1 + 0.08 * (1 - set), j;
    var fl = still ? 1 : 0.9 + 0.1 * Math.sin(t * 5.3) * Math.sin(t * 1.7), x = q.x + (still ? 0 : 1.2 * u * Math.sin(t * 0.9)), y = q.y + (still ? 0 : 1.6 * u * Math.sin(t * 1.3 + 1)); // she wavers a little, as a thrown light does
    var dx = x - q.bx, dy = y - q.by, dl = Math.hypot(dx, dy) || 1, ex = q.bx + dx * come, ey = q.by + dy * come, half = q.w * 0.5 * come, nx = -dy / dl, ny = dx / dl;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var bm = ctx.createLinearGradient(q.bx, q.by, ex, ey); bm.addColorStop(0, rgb(FLY, 0.36 * al * (k < 0.2 ? 1 : 0.55 + 0.45 * (1 - set)))); bm.addColorStop(1, rgb(FLY, 0.03 * al)); // the beam: from the bead, widening to where she is
    ctx.fillStyle = bm; ctx.beginPath(); ctx.moveTo(q.bx, q.by); ctx.lineTo(ex + nx * half, ey + ny * half); ctx.lineTo(ex - nx * half, ey - ny * half); ctx.closePath(); ctx.fill();
    if (k >= 0.2) {
      ctx.globalCompositeOperation = 'source-over'; var dk = ctx.createRadialGradient(x, y, q.w * 0.1, x, y, q.w * 0.95); dk.addColorStop(0, rgb(INK, 0.46 * al)); dk.addColorStop(1, rgb(INK, 0)); ctx.fillStyle = dk; ctx.fillRect(x - q.w, y - q.h * 0.7, 2 * q.w, q.h * 1.4); // a little dark where she falls: light laid on gold is lost
      ctx.globalCompositeOperation = 'lighter';
      for (j = 2; j >= 1; j--) { var d = j * 9 * u * set, s2 = sc * (1 + 0.1 * j * set); ctx.globalAlpha = (0.2 / j) * al * fl; ctx.drawImage(q.sh, x + d * q.co - q.w * s2 / 2, y + d * q.si - q.h * s2 / 2, q.w * s2, q.h * s2); } // farther out, larger, fainter
      ctx.globalAlpha = Math.min(1, (0.8 + 0.5 * (1 - set)) * al * fl); ctx.drawImage(q.sh, x - q.w * sc / 2, y - q.h * sc / 2, q.w * sc, q.h * sc);
    }
    if (peak > 0.01) { ctx.globalAlpha = 1; var fg = ctx.createRadialGradient(x, y, 0, x, y, q.w * 0.9); fg.addColorStop(0, rgb([255, 255, 236], 0.9 * peak * al)); fg.addColorStop(0.4, rgb(FLY, 0.45 * peak * al)); fg.addColorStop(1, rgb(FLY, 0)); ctx.fillStyle = fg; ctx.fillRect(x - q.w, y - q.h, 2 * q.w, 2 * q.h); }
    ctx.restore();
  }
  function beadFloat(ctx, L, st, x, y, al, ty) { // by the window while a mood is chosen: the same light in the screen's measure, and a word under the question
    var u = L.u, t = st.t, still = !!st.reduced, say = st.moodBead && st.moodBead.say;
    ctx.save();
    beadLight(ctx, x + (still ? 0 : 3 * u * Math.sin(t * 0.9)), y + (still ? 0 : 2.4 * u * Math.sin(t * 1.7 + 0.6)), 3.3 * u, t, { al: al, br: still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.3), fl: still ? 0 : Math.pow(Math.max(0, Math.sin(t * 1.75)), 8), fresh: true, idle: 1, still: still });
    if (say && say.l2 && t >= say.t0) {
      var sa = sayAlpha(st, say) * al, hot = still ? 0 : 1 - easeOut((t - say.t0) / 0.5), str = say.l3 ? say.l2 + '  ' + say.l3 : say.l2;
      if (sa > 0.01) { ctx.globalAlpha = sa; ctx.shadowColor = rgb(FLY, 0.8); ctx.shadowBlur = (5 + 12 * hot) * u * Math.min(2, root.devicePixelRatio || 1); txt(ctx, str, L.cx, ty, { font: (isZh(str) ? '600 ' + 14 * u : 'italic 600 ' + 15 * u) + 'px ' + SERIF, color: rgb(FLY), sp: isZh(str) ? 0.8 * u : 0 }); }
    }
    ctx.restore();
  }
  function wrap2(ctx, str, max) { // one line, or two: broken after the stop, or at the space, nearest the middle
    if (ctx.measureText(str).width <= max) return [str];
    var ch = Array.from(str), zh = isZh(str), mid = ch.length / 2, best = -1, bd = 1e9, i;
    for (i = 1; i < ch.length; i++) if (zh ? /[。，！？、；：]/.test(ch[i - 1]) : ch[i] === ' ') { var d = Math.abs(i - mid); if (d < bd) { bd = d; best = i; } }
    if (best < 0) best = Math.ceil(mid);
    return [ch.slice(0, best).join('').trim(), ch.slice(best).join('').trim()];
  }
  function beadReading(st) { var bd = st.bead; return bd && bd.say && bd.say.body ? sayAlpha(st, bd.say) * (1 - clamp(Math.abs(st.pos) * 2.6, 0, 1)) : 0; } // how much of a house's reading is showing: the header gives way to it
  function beadWords(ctx, L, st, lightUp) {
    var bd = st.bead, say = bd.say; if (!say || !(say.l2 || say.body) || (st.mood && st.mood.a > 0.3) || st.peek > 0.3 || (!say.card && st.bzAnim && st.bzAnim.on)) return;
    var ci = say.card || 0, front = 1 - clamp(Math.abs(st.pos - ci) * 2.6, 0, 1), al = sayAlpha(st, say) * (bd.alpha === undefined ? 1 : bd.alpha) * front * lightUp; if (al <= 0.01) return;
    var sl = slot(L, st, ci), u = L.u, k = sl.w / K.W, p = beadXY(ci ? BEAD_PERCH : bd.a), bx = sl.x + p[0] * k, by = sl.y + p[1] * k, hot = st.reduced ? 0 : 1 - easeOut((st.t - say.t0) / 0.5), sc = 1 + 0.05 * hot, dpx = Math.min(2, root.devicePixelRatio || 1);
    var read = !!say.body, max = sl.w - (read ? 16 : 30) * u, lines = [], w = 0, h = 0, cx, top;
    if (say.l1) lines.push({ s: say.l1, f: capsFont(say.l1, u, 11, 9.4, '700'), c: rgb(FLY, 0.95), sp: 1.5 * u, lh: 19 * u, glow: 5 });
    if (read) { // a house: two plain lines, then its own line set apart and in its own light
      var zb = isZh(say.body[0] || ''), fb = '500 ' + (zb ? 14.6 : 15.4) * u + 'px ' + SERIF; ctx.font = fb;
      say.body.forEach(function (b) { if (b) wrap2(ctx, b, max).forEach(function (s) { lines.push({ s: s, f: fb, c: rgb([250, 248, 236], 0.97), sp: zb ? 0.4 * u : 0, lh: 20.5 * u, glow: 2.5 }); }); });
      if (say.roast) { var zr = isZh(say.roast), fr = (zr ? '700 ' + 17.5 * u : 'italic 700 ' + 18.5 * u) + 'px ' + SERIF; ctx.font = fr; wrap2(ctx, say.roast, max).forEach(function (s, i) { lines.push({ s: s, f: fr, c: rgb(FLY), sp: zr ? 0.8 * u : 0, lh: (i ? 23 : 29) * u, glow: 9, cheek: 1 }); }); }
    } else {
      var z2 = isZh(say.l2), f2 = z2 ? '600 ' + 16 * u + 'px ' + SERIF : 'italic 600 ' + 17 * u + 'px ' + SERIF; ctx.font = f2;
      wrap2(ctx, say.l2, max).forEach(function (s) { lines.push({ s: s, f: f2, c: rgb([253, 253, 236]), sp: z2 ? 0.6 * u : 0, lh: 22 * u, glow: 6 }); });
    }
    if (say.l3) { var f3 = 'italic 500 ' + 13 * u + 'px ' + SERIF; ctx.font = f3; wrap2(ctx, say.l3, max).forEach(function (s) { lines.push({ s: s, f: f3, c: rgb([244, 246, 220], 0.86), sp: 0, lh: 17 * u, glow: 2.5 }); }); }
    lines.forEach(function (l) { ctx.font = l.f; l.w = ctx.measureText(l.s).width + (l.sp ? l.sp * (Array.from(l.s).length - 1) : 0); w = Math.max(w, l.w); h += l.lh; });
    if (read) { var gp = ghostPlace(L, st); cx = sl.x + sl.w / 2; top = gp && gp.low ? Math.min(sl.y + (K.CY + K.ROUT) * k + 12 * u, L.h - 70 * u - h) : Math.max(50 * u, sl.y + (K.CY - K.ROUT) * k - 24 * u - h); } // where the keeper of the house needs the top of the screen, the words go under the wheel // a reading is set over the top of the wheel, where no hand coming from below can cover it
    else { var off = (say.grab ? 42 : 24) * u; cx = clamp(bx, sl.x + 15 * u + w / 2, sl.x + sl.w - 15 * u - w / 2); top = by - off - h; if (top < sl.y + 8 * u) top = by + off * 0.8; } // a remark stays by the bead: above it, or under it where the card has no room above
    var cy = top + h / 2, rr = w / 2 + 30 * u, y = top;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, (h / 2 + 20 * u) / rr); var sm = ctx.createRadialGradient(0, 0, rr * 0.15, 0, 0, rr); sm.addColorStop(0, rgb(INK, (read ? 0.86 : 0.8) * al)); sm.addColorStop(0.66, rgb(INK, (read ? 0.62 : 0.52) * al)); sm.addColorStop(1, rgb(INK, 0)); ctx.fillStyle = sm; ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.fill(); ctx.restore(); // a little dark for the light to be read against, with no edge to it
    ctx.globalAlpha = al;
    lines.forEach(function (l) { y += l.lh; ctx.shadowColor = rgb(FLY, l.cheek ? 0.85 : 0.6); ctx.shadowBlur = (l.glow + 12 * hot) * u * dpx; txt(ctx, l.s, cx, y - l.lh * 0.28, { font: l.f, color: l.c, sp: l.sp }); });
    ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)';
    if (hot > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * hot * 0.6; y = top; lines.forEach(function (l) { y += l.lh; txt(ctx, l.s, cx, y - l.lh * 0.28, { font: l.f, color: rgb(FLY), sp: l.sp }); }); } // too bright at first
    ctx.restore();
  }

  // What is under a point: a sign, a planet, one of the charms, the middle of the wheel, the cloth, a card to bring forward, the handle, or nothing.
  function hit(L, st, x, y) {
    if (st.mood && L.mood) {
      var M = L.mood, b = M.ok;
      if (x >= b.x && x <= b.x + b.w && y >= b.y - 6 && y <= b.y + b.h + 6) return { zone: 'ok' };
      if (st.mood.step === 'energy') { var br = M.bar; return x >= br.x - 34 * L.u && x <= br.x + br.w + 34 * L.u && Math.abs(y - (br.y + br.h / 2)) < 40 * L.u ? { zone: 'bar', e: clamp((x - br.x) / br.w, 0, 1) } : { zone: 'out' }; }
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
      else if (i === 0 && beadHit(st, px, py)) z = { zone: 'bead' };
      else if (i > 0 && st.beadUp && st.beadUp[i] && Math.hypot(px - beadXY(BEAD_PERCH)[0], py - beadXY(BEAD_PERCH)[1]) < 9.5 * K.U) z = { zone: 'bead' }; // on a picture card it can only be touched
      else if (i === 0 && st.moon !== undefined && Math.hypot(px - K.ringPoint(st.moon, K.ROUT + 1.2 * K.U)[0], py - K.ringPoint(st.moon, K.ROUT + 1.2 * K.U)[1]) < 5.2 * K.U) z = { zone: 'core' }; // the Moon on the rim answers for itself
      else if (i === 0) { var ci = K.charmAt(px, py), pi = ci < 0 && st.planets ? K.planetAt(st.planets, px, py) : -1; if (ci >= 0) z = { zone: 'el', index: ci }; else if (pi >= 0) z = { zone: 'planet', index: pi }; else if (r > K.RCORE && r < K.ROUT + 5 * K.U) z = { zone: 'sign', index: P.signAt(Math.atan2(dy, dx)) }; }
      else if (st.asp && Math.abs(px - K.PEND.sky.x) < K.PEND.sky.dx + K.PEND.sky.r * 1.6 && Math.abs(py - K.PEND.sky.y) < K.PEND.sky.r * 2) z = { zone: 'asp' }; // the sky of the day, hung on the right
      else if (Math.hypot(px - (st.asp ? K.PEND.el.x : K.PEND.one.x), py - K.PEND.el.y) < 7 * K.U) z = { zone: 'el', index: -1 };
      if (!z) z = { zone: r <= K.RIN ? (i === 0 ? 'core' : 'pic') : 'win' };
      z.win = i; z.px = px; z.py = py; return z;
    }
    return { zone: 'sky' };
  }

  root.TSScene = { REVEAL: R_OPEN + 0.5, CEREMONY: CER, DUTY: DUTY, PEEL_T: PEEL_T, PEEL_BACK: PEEL_BACK, render: render, layout: layout, hit: hit, geo: geo, sky: sky, moonPhase: moonPhase, slot: slot, prepare: prepare, readyEnergy: readyEnergy, sunSpin: sunSpin, flowRate: flowRate, gearTurn: gearTurn, beadXY: beadXY, cardPoint: function (L, st, x, y) { var sl = slot(L, st, 0); return [(x - sl.x) / (sl.w / K.W), (y - sl.y) / (sl.h / K.H)]; }, SERIF: SERIF, SANS: SANS, CAPS: CAPS };
  // ---- [she asks: begin] ----
  /* ---------- she asks: the first visit ----------
     Until a birthday is kept there is no chart, and so nobody on duty. Once the first card has come up the Moon comes out in the middle of its wheel, in
     her paper theatre, and asks for it herself: nothing on the page is a form. Her words stand where a guardian's do, over the top of the wheel. The
     answer is given on the card, in the card's own stuff. A calendar drum hangs under the wheel on two bead chains: three wheels on one axle (the year,
     the month, the day), each turned by the finger as the date wheels of an old clock are, and each able to stand only where a real day is. Under it, on
     the ruled line at the foot of the card where the date is written, lies one gold seal, the only thing here that is pressed. Pressed, it casts the
     chart: light gathers, peaks, and when it clears the card is the person's own, their planets in the wheel. Then she asks one thing more, once: what is
     not eaten. Ten small enamels are let down from the rim on their chains, each with a thing drawn on it in gold wire; touched, one turns over and shows
     its other face, lit and struck through; the same seal ends it.
     All of it is drawn from st.ask, which the page makes (page.js, "she asks"). What is on the card is drawn in the card's own measure by askOn(), called
     from inside(), so that it leans, settles and is dealt with the card; her words and the light of the casting are drawn on the screen by askOver().
     Every piece is baked once (drumSprites, sealSprites, medalSprites). A wheel's place at any moment is drumAt(): where the finger holds it, or a run
     to its rest that is a function of the time since it was let go. Like everything else here, a thing is not put together in front of the eye: a short
     gathering, a peak of light, and it is there, a little too large and too bright, and settles. With motion reduced, states change at once. */
  var ASK_X = 0.505 * K.W, DRUM_Y = 1062, DRUM_R = 68, DRUM_STEP = 0.9, DRUM_PITCH = DRUM_R * DRUM_STEP, DRUM_OM = 11, DRUM_FS = 50; // the axis the foot of the card is built on; the drum's axle, its radius, the angle and the distance from one row to the next, how fast a wheel comes to rest, the size of its numbers
  var SEAL = { x: ASK_X, y: 1.375 * K.W - 0.95 * K.U, r: 47 }, ASK_SPR = {}, ASK_PEARL = [240, 238, 228], ASK_GATHER = R_SLIT; // the seal lies on the ruled line of the title; ASK_GATHER: how long light gathers before the chart is cast
  var MEDAL_R = 45, MEDAL_AT = [[-2.5, 1030], [-1.5, 1046], [-0.5, 1054], [0.5, 1054], [1.5, 1046], [2.5, 1030], [-2, 1150], [-1, 1172], [1, 1172], [2, 1150]].map(function (q) { return { x: ASK_X + q[0] * 126, y: q[1] }; }); // ten enamels in two rows, the lower set in the gaps of the upper, the seal in the middle of the lower
  function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function rimUnder(x) { var dx = x - K.CX; return K.CY + Math.sqrt(Math.max(0, K.ROUT * K.ROUT - dx * dx)); } // the foot of the wheel's rim above a place: what hangs, hangs from here
  function roundRect(x, y, w, h, r) { var p = new Path2D(); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); return p; }
  function chainTo(g, x, y0, y1, heavy) { var p = new Path2D(), y; p.moveTo(x, y0); p.lineTo(x, y1); K.wire(g, p, heavy ? 1.2 : 0.8, heavy ? 1 : 0.9); for (y = y0 + 1.2 * K.U; y < y1 - 0.7 * K.U; y += 1.5 * K.U) K.bead(g, x, y, (heavy ? 0.24 : 0.17) * K.U, heavy ? 1 : 0.95); } // a bead chain, as the charms have
  function leafPatch(n, seed) { // a square of beaten gold leaf
    var M = P.mat, f = M.foil(n, n, seed), c = canvasOf(n, n), g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, col = [0, 0, 0], i, o;
    for (i = 0, o = 0; i < f.length; i++, o += 4) { M.ramp(M.leaf, clamp(0.6 + f[i] * 0.17, 0, 1), col); d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; }
    g.putImageData(im, 0, 0); return c;
  }
  function charmDrop(st, j, b) { // how far each of the four charms under the wheel is let down: as the card comes up; not at all while she asks (the drum and the enamels hang there); and again, one at a time, when she has done
    var a = st.ask; if (!a || st.share || st.still) return backOut((b - 0.14 - j * 0.07) / 0.5); if (a.step !== 'gone') return 0;
    return st.reduced ? 1 : backOut((st.t - a.end - 0.12 - j * 0.07) / 0.5);
  }

  // ---- the calendar drum ----
  function drumAt(d, t) { // where a wheel stands: under the finger, or on its way to rest: a run that sets out at the finger's own speed and dies away
    if (d.held) return d.p; var s = t - d.t0; if (s <= 0) return d.p; if (s > 1.4) return d.to;
    var A = d.p - d.to, B = (d.v || 0) + DRUM_OM * A; return d.to + (A + B * s) * Math.exp(-DRUM_OM * s);
  }
  function drumGeo(en) { // the three wheels on their axle: where each begins and how wide it is. Chinese sets the unit on a small plate beside each number (年 月 日); English names the month, and needs none
    var ws = en ? [178, 152, 118] : [216, 150, 150], cap = 22, col = 16, tot = ws[0] + ws[1] + ws[2] + 2 * col + 2 * cap, x = ASK_X - tot / 2 + cap, parts = [], i;
    for (i = 0; i < 3; i++) { parts.push({ x: x, w: ws[i], cx: en ? x + ws[i] / 2 : x + (ws[i] - 44) / 2 + 3 }); x += ws[i] + col; } // cx: the middle of the room its numbers have
    return { x0: ASK_X - tot / 2, x1: ASK_X + tot / 2, parts: parts, cap: cap, col: col, en: en };
  }
  function drumSprites(ground, en) { // baked once for a ground and a way of writing the date: what lies under the turning rows, and what lies over them
    var gk = P.TONE[ground] ? ground : 'none', id = 'drum|' + gk + '|' + (en ? 'en' : 'zh'); if (ASK_SPR[id]) return ASK_SPR[id];
    var G0 = drumGeo(en), E0 = K.ENAMEL[gk] || K.ENAMEL.none, e0 = hexRgb(E0[0]), e1 = hexRgb(E0[1]), U = K.U, top = DRUM_Y - DRUM_R, bot = DRUM_Y + DRUM_R, xl = G0.x0 + 17, xr = G0.x1 - 17, i;
    var bx = Math.floor(G0.x0 - 30), by = Math.floor(Math.min(rimUnder(xl), rimUnder(xr)) - 8), bw = Math.ceil(G0.x1 + 30) - bx, bh = Math.ceil(bot + 36) - by;
    function sheet(fn) { var c = canvasOf(bw, bh), g = c.getContext('2d'); g.translate(-bx, -by); g.lineJoin = 'round'; g.lineCap = 'round'; fn(g); return c; }
    function round(g, x, w, a) { var lg = g.createLinearGradient(0, top - 5, 0, bot + 5); lg.addColorStop(0, 'rgba(4,2,2,' + 0.9 * a + ')'); lg.addColorStop(0.14, 'rgba(4,2,2,' + 0.56 * a + ')'); lg.addColorStop(0.34, 'rgba(4,2,2,0)'); lg.addColorStop(0.64, 'rgba(4,2,2,0)'); lg.addColorStop(0.85, 'rgba(4,2,2,' + 0.6 * a + ')'); lg.addColorStop(1, 'rgba(4,2,2,' + 0.92 * a + ')'); g.fillStyle = lg; g.fillRect(x, top - 6, w, 2 * DRUM_R + 12); } // the shade that makes a thing round about a level axis: dark above and below
    var under = sheet(function (g) {
      g.save(); g.shadowColor = 'rgba(0,0,0,0.62)'; g.shadowBlur = 2.4 * U; g.shadowOffsetX = 0.5 * U; g.shadowOffsetY = 1.3 * U; g.fillStyle = 'rgba(0,0,0,0.9)'; g.fill(roundRect(G0.x0 + 8, top + 6, G0.x1 - G0.x0 - 16, 2 * DRUM_R - 12, 12)); g.restore(); // its shadow on the card
      G0.parts.forEach(function (pt) { // each wheel: enamel cut from the card's own stone, and round
        g.save(); g.beginPath(); g.rect(pt.x, top, pt.w, 2 * DRUM_R); g.clip();
        g.fillStyle = rgb(mix(e0, e1, 0.34)); g.fillRect(pt.x, top, pt.w, 2 * DRUM_R);
        var mp = g.createPattern(P.marble(gk), 'repeat'); mp.setTransform(new DOMMatrix([0.8, 0, 0, 0.8, pt.x * 0.37, 11])); g.globalAlpha = 0.5; g.fillStyle = mp; g.fillRect(pt.x, top, pt.w, 2 * DRUM_R); g.globalAlpha = 1;
        var hl = g.createLinearGradient(0, top, 0, bot); hl.addColorStop(0.2, rgb(e1, 0)); hl.addColorStop(0.4, rgb(mix(e1, IVORY, 0.25), 0.34)); hl.addColorStop(0.58, rgb(e1, 0)); g.fillStyle = hl; g.fillRect(pt.x, top, pt.w, 2 * DRUM_R); // the light lies along it a little above the middle
        round(g, pt.x, pt.w, 1); g.restore();
      });
    });
    var over = sheet(function (g) {
      function collar(x, w) { // a gold band round the axle, beaded: the beads grow small toward its top and its foot, as they would going round
        var p = roundRect(x, top - 5, w, 2 * DRUM_R + 10, 3.5), lg = g.createLinearGradient(x, 0, x + w, 0), th;
        lg.addColorStop(0, '#8A5A20'); lg.addColorStop(0.3, '#F3D089'); lg.addColorStop(0.5, '#FFF2CC'); lg.addColorStop(0.74, '#C8923A'); lg.addColorStop(1, '#7A4C18'); g.fillStyle = lg; g.fill(p);
        g.save(); g.clip(p); round(g, x, w, 0.82); g.restore(); g.lineWidth = 0.6; g.strokeStyle = 'rgba(52,28,6,0.85)'; g.stroke(p);
        for (th = -72; th <= 72; th += 18) { var cs = Math.cos(rad(th)); K.bead(g, x + w / 2, DRUM_Y + (DRUM_R + 3.4) * Math.sin(rad(th)), w * 0.2 * cs + 0.5, 0.35 + 0.65 * cs); }
      }
      function point(x, s) { var p = new Path2D(); p.moveTo(x, DRUM_Y - 6.5); p.lineTo(x + s * 10.5, DRUM_Y); p.lineTo(x, DRUM_Y + 6.5); p.closePath(); g.fillStyle = 'rgba(6,4,2,0.55)'; g.save(); g.translate(0.7, 1.1); g.fill(p); g.restore(); g.fillStyle = K.goldFill(g, x - 6, DRUM_Y - 7, x + 6, DRUM_Y + 7); g.fill(p); g.lineWidth = 0.5; g.strokeStyle = 'rgba(52,28,6,0.85)'; g.stroke(p); } // the pointer: a small gold point at the row that counts
      G0.parts.forEach(function (pt, k) {
        g.save(); g.beginPath(); g.rect(pt.x, top, pt.w, 2 * DRUM_R); g.clip(); round(g, pt.x, pt.w, 0.72); // the rows that have turned away are in its shade
        var sh = g.createLinearGradient(pt.x, 0, pt.x + 12, 0); sh.addColorStop(0, 'rgba(4,2,2,0.5)'); sh.addColorStop(1, 'rgba(4,2,2,0)'); g.fillStyle = sh; g.fillRect(pt.x, top, 12, 2 * DRUM_R); sh = g.createLinearGradient(pt.x + pt.w, 0, pt.x + pt.w - 12, 0); sh.addColorStop(0, 'rgba(4,2,2,0.5)'); sh.addColorStop(1, 'rgba(4,2,2,0)'); g.fillStyle = sh; g.fillRect(pt.x + pt.w - 12, top, 12, 2 * DRUM_R); g.restore(); // and the bands stand a little proud of it
        var fr = new Path2D(), fy = DRUM_PITCH / 2 + 1; fr.moveTo(pt.x + 13, DRUM_Y - fy); fr.lineTo(pt.x + pt.w - 13, DRUM_Y - fy); fr.moveTo(pt.x + 13, DRUM_Y + fy); fr.lineTo(pt.x + pt.w - 13, DRUM_Y + fy); K.wire(g, fr, 0.7, 0.62, true); // two hair-lines: the row between them is the one that counts
        point(pt.x + 1.5, 1);
        if (en) point(pt.x + pt.w - 1.5, -1);
        else { // the unit, on a small plate of its own beside the pointer: it does not turn
          var px = pt.x + pt.w - 45, pp = roundRect(px, DRUM_Y - 22, 38, 44, 6); g.save(); g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 0.8 * U; g.shadowOffsetY = 0.3 * U; g.fillStyle = rgb(mix(e0, INK, 0.5)); g.fill(pp); g.restore();
          var pg = g.createLinearGradient(0, DRUM_Y - 22, 0, DRUM_Y + 22); pg.addColorStop(0, rgb(mix(e1, IVORY, 0.2), 0.3)); pg.addColorStop(0.5, rgb(e1, 0)); pg.addColorStop(1, 'rgba(0,0,0,0.3)'); g.fillStyle = pg; g.fill(pp); K.wire(g, pp, 0.9, 0.95);
          g.font = '700 27px "Noto Serif SC","Songti SC",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(8,5,2,0.7)'; g.fillText('年月日'.charAt(k), px + 19.8, DRUM_Y + 2.2); g.fillStyle = K.goldFill(g, px + 6, DRUM_Y - 14, px + 32, DRUM_Y + 14); g.fillText('年月日'.charAt(k), px + 19, DRUM_Y + 1);
        }
      });
      [[G0.x0 - 4, 1], [G0.x1 + 4, -1]].forEach(function (q) { // each end of the axle: a shallow boss of leaf, and a bead on its point
        var x = q[0], s = q[1], p = new Path2D(); p.moveTo(x + s * 16, top + 9); p.bezierCurveTo(x - s * 5, top + 26, x - s * 5, bot - 26, x + s * 16, bot - 9); p.closePath();
        g.fillStyle = K.goldFill(g, x, top, x + s * 16, bot); g.fill(p); g.save(); g.clip(p); round(g, x - 8, 32, 0.7); g.restore(); g.lineWidth = 0.6; g.strokeStyle = 'rgba(52,28,6,0.85)'; g.stroke(p);
        K.bead(g, x - s * 2.5, DRUM_Y, 4.4, 1); K.bead(g, x - s * 9.2, DRUM_Y, 2, 1);
      });
      collar(G0.x0 + 12, 10); collar(G0.x1 - 22, 10); collar(G0.parts[1].x - G0.col, G0.col); collar(G0.parts[2].x - G0.col, G0.col);
      [xl, xr].forEach(function (x) { K.wire(g, K.circle(x, top - 10.5, 5.4), 1, 1); chainTo(g, x, rimUnder(x) - 0.4 * U, top - 15.5, true); }); // it hangs from the rim of the wheel by two chains
    });
    return (ASK_SPR[id] = { under: under, over: over, geo: G0, x: bx, y: by });
  }
  function drumFace(g, st, d, pt, S) { // the face of one wheel as it stands at this moment: the rows near the pointer, each as a cylinder turned that far shows it
    var pos = st.reduced ? d.to : drumAt(d, st.t), k0 = Math.round(pos), fs = d.names ? DRUM_FS * 0.76 : DRUM_FS, top = DRUM_Y - DRUM_R, k, asc;
    g.save(); g.beginPath(); g.rect(pt.x, top, pt.w, 2 * DRUM_R); g.clip();
    g.save(); g.globalCompositeOperation = 'lighter'; g.translate(pt.cx, DRUM_Y); g.scale(pt.w * 0.46 / 30, 1); var lg = g.createRadialGradient(0, 0, 0, 0, 0, 30); lg.addColorStop(0, 'rgba(255,226,160,0.2)'); lg.addColorStop(1, 'rgba(255,226,160,0)'); g.fillStyle = lg; g.fillRect(-30, -30, 60, 60); g.restore(); // a little light under the number that counts
    g.font = '600 ' + fs + 'px ' + CAPS; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; asc = g.measureText('0').actualBoundingBoxAscent || fs * 0.7;
    for (k = k0 - 2; k <= k0 + 2; k++) {
      var th = (k - pos) * DRUM_STEP, tb = th - DRUM_STEP / 2, idx = d.cyc ? E.mod(k, d.n) : k, there = d.cyc || (idx >= 0 && idx < d.n);
      if (Math.abs(tb) < PI / 2 && (there || idx === d.n)) { var yb = DRUM_Y + DRUM_R * Math.sin(tb); g.strokeStyle = rgb(GILT, 0.3 * Math.cos(tb)); g.lineWidth = 0.7; g.beginPath(); g.moveTo(pt.x + 10, yb); g.lineTo(pt.x + pt.w - 10, yb); g.stroke(); } // the line ruled between one row and the next
      if (Math.abs(th) >= PI / 2 - 0.05) continue;
      var y = DRUM_Y + DRUM_R * Math.sin(th), sy = Math.cos(th), sel = 1 - Math.min(1, Math.abs(k - pos));
      g.save(); g.translate(pt.cx, y); g.scale(1, sy);
      if (!there) { if (idx === -1 || idx === d.n) { g.fillStyle = rgb(GILT, 0.5 * sy); g.fill(K.star4(0, 0, 9, 0.22)); } g.restore(); continue; } // past the first or the last there is nothing: a small star marks the end of the scale
      var str = d.names ? d.names[idx] : String(d.lo + idx);
      g.fillStyle = 'rgba(6,4,2,' + 0.62 * sy + ')'; g.fillText(str, 0.9, asc / 2 + 1.5);
      g.fillStyle = rgb([196, 156, 92], (0.24 + 0.6 * sy) * (1 - sel)); g.fillText(str, 0, asc / 2);
      if (sel > 0.01) { g.globalAlpha = sel; g.fillStyle = K.goldFill(g, -fs, -asc / 2, fs, asc / 2 + 2); g.fillText(str, 0, asc / 2); g.globalAlpha = 0.6 * sel; g.fillStyle = 'rgba(255,248,224,1)'; g.fillText(str, 0, asc / 2); g.globalAlpha = 1; } // the one at the pointer is bright gold
      g.restore();
    }
    g.restore();
  }
  function askDrum(g, st, D) {
    var still = !!st.reduced, t = st.t, c = still ? 9 : t - D.on, S, i; if (c < -0.2) return; S = drumSprites(st.ground, !!D.en);
    var G0 = S.geo, half = (G0.x1 - G0.x0) / 2;
    if (c < 0) { var ga = smooth(-0.2, 0, c), hw = half * (0.25 + 0.75 * ga); g.save(); g.globalCompositeOperation = 'lighter'; hair(g, ASK_X, DRUM_Y, ASK_X - hw, DRUM_Y, [255, 244, 214], 0.9 * ga, 0, 1.6); hair(g, ASK_X, DRUM_Y, ASK_X + hw, DRUM_Y, [255, 244, 214], 0.9 * ga, 0, 1.6); glow(g, ASK_X, DRUM_Y, 60 * ga, [255, 240, 200], 0.5 * ga); g.restore(); return; } // a line of light where its axle will lie
    var set = still ? 1 : easeOut(c / 0.55), pop = 1 + 0.055 * (1 - set), hot = 1 - set, peak = still ? 0 : Math.max(0, 1 - c / 0.08);
    g.save(); g.translate(ASK_X, DRUM_Y); g.scale(pop, pop); g.translate(-ASK_X, -DRUM_Y);
    g.drawImage(S.under, S.x, S.y); for (i = 0; i < 3; i++) drumFace(g, st, D.list[i], G0.parts[i], S); g.drawImage(S.over, S.x, S.y);
    if (hot > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6 * hot; g.drawImage(S.over, S.x, S.y); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } // too bright at first
    if (peak > 0.01) { g.globalCompositeOperation = 'lighter'; g.save(); g.translate(ASK_X, DRUM_Y); g.scale(1, 0.2); var pg = g.createRadialGradient(0, 0, 0, 0, 0, half * 1.25); pg.addColorStop(0, rgb([255, 252, 238], 0.95 * peak)); pg.addColorStop(0.5, rgb([255, 226, 160], 0.5 * peak)); pg.addColorStop(1, 'rgba(255,226,160,0)'); g.fillStyle = pg; g.beginPath(); g.arc(0, 0, half * 1.25, 0, TAU); g.fill(); g.restore(); g.globalCompositeOperation = 'source-over'; }
    g.restore();
  }

  // ---- the seal ----
  function sealSprites() { // one gold seal, its edge pinked as a seal's is, her crescent struck in it: once unlit, once lit
    if (ASK_SPR.seal) return ASK_SPR.seal; var r = SEAL.r, n = 2 * Math.ceil(r * 1.24), c0 = n / 2, leaf = leafPatch(112, 4711);
    function make(lit) {
      var c = canvasOf(n, n), g = c.getContext('2d'), i, a, p = new Path2D(), q, s = r * 0.42; g.translate(c0, c0); g.lineJoin = 'round'; g.lineCap = 'round';
      g.fillStyle = 'rgba(6,4,2,0.5)'; g.beginPath(); g.arc(0.4 * K.U, 0.7 * K.U, r * 1.04, 0, TAU); g.fill();
      for (i = 0; i < 80; i++) { a = i * TAU / 80; q = i % 2 ? r * 0.945 : r * 1.045; if (i) p.lineTo(q * Math.cos(a), q * Math.sin(a)); else p.moveTo(q, 0); } p.closePath();
      g.fillStyle = K.goldFill(g, -r, -r, r, r); g.fill(p); g.lineWidth = 0.6; g.strokeStyle = 'rgba(52,28,6,0.85)'; g.stroke(p);
      g.save(); g.beginPath(); g.arc(0, 0, r * 0.87, 0, TAU); g.clip(); g.fillStyle = K.goldFill(g, -r, -r, r, r); g.fillRect(-r, -r, 2 * r, 2 * r); g.globalAlpha = 0.5; g.drawImage(leaf, -r, -r, 2 * r, 2 * r); g.globalAlpha = 1;
      var rg = g.createRadialGradient(-r * 0.32, -r * 0.38, r * 0.05, 0, 0, r * 0.9); rg.addColorStop(0, 'rgba(255,252,236,0.5)'); rg.addColorStop(0.45, 'rgba(255,240,200,0)'); rg.addColorStop(1, 'rgba(44,20,2,0.5)'); g.fillStyle = rg; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); // a boss: light on its shoulder, shade under it
      K.wire(g, K.circle(0, 0, r * 0.87), 1.3, 1); K.wire(g, K.circle(0, 0, r * 0.64), 0.6, 0.8, true);
      for (i = 0; i < 30; i++) { a = i * TAU / 30; K.bead(g, r * 0.755 * Math.cos(a), r * 0.755 * Math.sin(a), i % 5 ? 1.25 : 1.9, 1); }
      var cr = new Path2D(); cr.arc(-0.1 * s, 0, 0.78 * s, PI * 0.3, PI * 1.7); cr.arc(0.3 * s, 0, 0.62 * s, PI * 1.56, PI * 0.44, true); cr.closePath(); // her mark: the crescent, a star in its arms
      g.save(); g.translate(-0.1 * s, 0); g.rotate(-0.3); g.fillStyle = 'rgba(44,20,2,0.6)'; g.save(); g.translate(0.9, 1.4); g.fill(cr); g.restore(); var mg = g.createLinearGradient(-s, -s, s * 0.6, s); mg.addColorStop(0, '#FFFBEA'); mg.addColorStop(1, '#E2B866'); g.fillStyle = mg; g.fill(cr); g.lineWidth = 0.7; g.strokeStyle = 'rgba(70,40,8,0.9)'; g.stroke(cr);
      g.fillStyle = 'rgba(44,20,2,0.6)'; g.fill(K.star4(0.62 * s + 0.8, -0.04 * s + 1.2, 0.34 * s, 0.22)); g.fillStyle = '#FFF6DA'; g.fill(K.star4(0.62 * s, -0.04 * s, 0.34 * s, 0.22)); g.restore();
      if (!lit) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(20,12,10,0.36)'; g.fillRect(-c0, -c0, n, n); g.globalCompositeOperation = 'source-over'; } // unlit, it waits in the shade
      return c;
    }
    return (ASK_SPR.seal = { dim: make(false), lit: make(true), c: c0 });
  }
  function askSeal(g, st, S) {
    var still = !!st.reduced, t = st.t, none = function (v) { return v === null || v === undefined; }, c = still ? 9 : t - S.on; if (c < 0) return;
    var off = none(S.off) ? -1 : still ? (t >= S.off ? 9 : -1) : t - S.off; if (off > 0.22) return;
    var sp = sealSprites(), set = still ? 1 : easeOut(c / 0.5), lit = none(S.lit) || t < S.lit ? 0 : still ? 1 : smooth(0, 0.3, t - S.lit), wake = none(S.lit) || still ? 0 : Math.max(0, 1 - Math.abs(t - S.lit - 0.04) / 0.07);
    var press = Math.max(none(S.down) ? 0 : still ? 1 : smooth(0, 0.07, t - S.down), none(S.go) ? 0 : 1), br = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.1), al = off > 0 ? 1 - off / 0.22 : 1, sc = (1 + 0.12 * (1 - set)) * (1 - 0.06 * press) * (off > 0 ? 1 + 0.5 * off : 1), land = still ? 0 : Math.max(0, 1 - c / 0.08);
    g.save(); g.globalAlpha = al;
    if (lit > 0.01) { var Lt = lightSprites(), gr = SEAL.r * (2.7 + 0.25 * br); g.globalCompositeOperation = 'lighter'; g.globalAlpha = al * lit * (0.5 + 0.22 * br) * (1 - 0.35 * press); g.drawImage(Lt.warm, SEAL.x - gr, SEAL.y - gr, 2 * gr, 2 * gr); g.globalCompositeOperation = 'source-over'; g.globalAlpha = al; } // lit, its light lies under it on the card, and breathes
    g.translate(SEAL.x, SEAL.y); g.scale(sc, sc); g.drawImage(sp.dim, -sp.c, -sp.c); if (lit > 0.01) { g.globalAlpha = al * lit; g.drawImage(sp.lit, -sp.c, -sp.c); g.globalAlpha = al; }
    if (press > 0.01) { g.fillStyle = 'rgba(30,14,4,' + 0.24 * press + ')'; g.beginPath(); g.arc(0, 0, SEAL.r * 0.87, 0, TAU); g.fill(); } // pressed, it goes down into the card
    var hot = Math.max(1 - set, wake * 0.9); if (hot > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = al * 0.55 * hot; g.drawImage(sp.lit, -sp.c, -sp.c); g.globalAlpha = al; }
    if (land > 0.01 || wake > 0.01) { var pk = Math.max(land, wake); g.globalCompositeOperation = 'lighter'; glow(g, 0, 0, SEAL.r * 2.3, [255, 250, 232], 0.8 * pk); spark(g, 0, 0, SEAL.r * 2.6 * pk, [255, 246, 220], pk, 0); }
    g.restore();
  }

  // ---- the ten enamels ----
  // What each shows, drawn as the planets' signs are: in a box from -1 to 1, as gold wire. s: lines; f: the few small shapes that are solid gold; w: one that is filled white (milk).
  var ASK_GLYPH = {
    pork: function (s, f) { s.arc(0, 0.1, 0.62, 0, TAU); s.moveTo(-0.5, -0.27); s.quadraticCurveTo(-0.84, -0.82, -0.22, -0.48); s.moveTo(0.5, -0.27); s.quadraticCurveTo(0.84, -0.82, 0.22, -0.48); s.moveTo(0.3, 0.32); s.ellipse(0, 0.32, 0.3, 0.2, 0, 0, TAU); f.arc(-0.11, 0.32, 0.05, 0, TAU); f.moveTo(0.16, 0.32); f.arc(0.11, 0.32, 0.05, 0, TAU); f.moveTo(-0.2, -0.08); f.arc(-0.25, -0.08, 0.05, 0, TAU); f.moveTo(0.3, -0.08); f.arc(0.25, -0.08, 0.05, 0, TAU); },
    beef: function (s, f) { s.moveTo(-0.4, -0.34); s.bezierCurveTo(-0.46, 0.2, -0.32, 0.74, 0, 0.78); s.bezierCurveTo(0.32, 0.74, 0.46, 0.2, 0.4, -0.34); s.quadraticCurveTo(0, -0.52, -0.4, -0.34); s.moveTo(-0.36, -0.4); s.bezierCurveTo(-0.72, -0.4, -0.94, -0.62, -0.8, -0.96); s.bezierCurveTo(-0.74, -0.72, -0.56, -0.6, -0.26, -0.5); s.moveTo(0.36, -0.4); s.bezierCurveTo(0.72, -0.4, 0.94, -0.62, 0.8, -0.96); s.bezierCurveTo(0.74, -0.72, 0.56, -0.6, 0.26, -0.5);
      s.moveTo(-0.43, -0.2); s.quadraticCurveTo(-0.82, -0.3, -0.86, -0.04); s.quadraticCurveTo(-0.62, 0.02, -0.44, -0.06); s.moveTo(0.43, -0.2); s.quadraticCurveTo(0.82, -0.3, 0.86, -0.04); s.quadraticCurveTo(0.62, 0.02, 0.44, -0.06); s.moveTo(-0.32, 0.36); s.quadraticCurveTo(0, 0.22, 0.32, 0.36); f.arc(-0.13, 0.54, 0.05, 0, TAU); f.moveTo(0.18, 0.54); f.arc(0.13, 0.54, 0.05, 0, TAU); f.moveTo(-0.15, -0.04); f.arc(-0.2, -0.04, 0.05, 0, TAU); f.moveTo(0.25, -0.04); f.arc(0.2, -0.04, 0.05, 0, TAU); },
    vegetarian: function (s) { s.moveTo(-0.6, 0.64); s.bezierCurveTo(-0.74, -0.14, -0.1, -0.74, 0.72, -0.72); s.bezierCurveTo(0.74, 0.1, 0.14, 0.74, -0.6, 0.64); s.moveTo(-0.84, 0.88); s.lineTo(-0.6, 0.64); s.quadraticCurveTo(-0.02, 0.08, 0.5, -0.5); s.moveTo(-0.32, 0.36); s.quadraticCurveTo(-0.4, 0.04, -0.36, -0.14); s.moveTo(-0.32, 0.36); s.quadraticCurveTo(0, 0.42, 0.18, 0.36); s.moveTo(0.0, 0.04); s.quadraticCurveTo(-0.06, -0.26, 0, -0.44); s.moveTo(0.0, 0.04); s.quadraticCurveTo(0.3, 0.08, 0.46, 0.0); s.moveTo(0.28, -0.26); s.quadraticCurveTo(0.26, -0.48, 0.32, -0.62); s.moveTo(0.28, -0.26); s.quadraticCurveTo(0.5, -0.24, 0.64, -0.3); },
    vegan: function (s) { s.moveTo(0, 0.74); s.bezierCurveTo(0.02, 0.4, -0.06, 0.12, 0, -0.14); s.bezierCurveTo(-0.2, -0.62, -0.7, -0.7, -0.86, -0.52); s.bezierCurveTo(-0.7, -0.14, -0.32, -0.04, 0, -0.14); s.bezierCurveTo(0.14, -0.74, 0.62, -0.92, 0.86, -0.76); s.bezierCurveTo(0.8, -0.32, 0.38, -0.08, 0, -0.14); s.moveTo(-0.56, 0.8); s.quadraticCurveTo(0, 0.58, 0.56, 0.8); s.moveTo(-0.12, -0.2); s.quadraticCurveTo(-0.44, -0.4, -0.68, -0.48); s.moveTo(0.12, -0.24); s.quadraticCurveTo(0.42, -0.5, 0.7, -0.68); },
    seafood: function (s, f) { s.moveTo(-0.86, 0.04); s.bezierCurveTo(-0.52, -0.52, 0.1, -0.52, 0.42, 0.02); s.bezierCurveTo(0.1, 0.54, -0.52, 0.56, -0.86, 0.04); s.moveTo(0.42, 0.02); s.lineTo(0.88, -0.4); s.quadraticCurveTo(0.7, 0.02, 0.88, 0.44); s.closePath(); s.moveTo(-0.42, -0.27); s.quadraticCurveTo(-0.27, 0.02, -0.42, 0.31); s.moveTo(-0.22, -0.4); s.quadraticCurveTo(0, -0.7, 0.2, -0.3); s.moveTo(-0.14, 0.08); s.quadraticCurveTo(-0.04, 0.2, -0.14, 0.32); s.moveTo(0.08, -0.12); s.quadraticCurveTo(0.18, 0.02, 0.08, 0.16); f.arc(-0.62, -0.07, 0.055, 0, TAU); },
    nuts: function (s) { s.moveTo(-0.52, -0.1); s.bezierCurveTo(-0.54, -0.64, 0.54, -0.64, 0.52, -0.1); s.closePath(); s.moveTo(-0.45, -0.1); s.bezierCurveTo(-0.46, 0.5, -0.14, 0.8, 0, 0.88); s.bezierCurveTo(0.14, 0.8, 0.46, 0.5, 0.45, -0.1); s.moveTo(0, -0.51); s.quadraticCurveTo(0.02, -0.76, 0.2, -0.88); s.moveTo(-0.3, -0.12); s.quadraticCurveTo(-0.26, -0.36, -0.12, -0.5); s.moveTo(-0.02, -0.12); s.quadraticCurveTo(0.04, -0.36, 0.2, -0.47); s.moveTo(0.26, -0.12); s.quadraticCurveTo(0.3, -0.26, 0.4, -0.36); s.moveTo(-0.2, 0.14); s.quadraticCurveTo(-0.2, 0.42, -0.06, 0.6); },
    gluten: function (s) { var y; s.moveTo(0, 0.92); s.lineTo(0, -0.44); for (y = 0.36; y > -0.3; y -= 0.3) { s.moveTo(0, y); s.quadraticCurveTo(-0.5, y - 0.06, -0.42, y - 0.42); s.quadraticCurveTo(-0.08, y - 0.3, 0, y); s.quadraticCurveTo(0.5, y - 0.06, 0.42, y - 0.42); s.quadraticCurveTo(0.08, y - 0.3, 0, y); } s.moveTo(0, -0.44); s.quadraticCurveTo(-0.2, -0.7, 0, -0.96); s.quadraticCurveTo(0.2, -0.7, 0, -0.44); s.moveTo(0, 0.7); s.quadraticCurveTo(0.34, 0.62, 0.44, 0.4); },
    dairy: function (s, f, w) { w.moveTo(0, -0.92); w.bezierCurveTo(0.1, -0.52, 0.42, -0.26, 0.42, 0.02); w.arc(0, 0.02, 0.42, 0, PI); w.bezierCurveTo(-0.42, -0.26, -0.1, -0.52, 0, -0.92); s.moveTo(-0.74, 0.5); s.quadraticCurveTo(-0.5, 0.86, 0, 0.86); s.quadraticCurveTo(0.5, 0.86, 0.74, 0.5); s.moveTo(-0.44, 0.62); s.quadraticCurveTo(0, 0.74, 0.44, 0.62); f.arc(-0.84, 0.32, 0.055, 0, TAU); f.moveTo(0.9, 0.32); f.arc(0.84, 0.32, 0.055, 0, TAU); },
    spicy: function (s) { s.moveTo(-0.5, -0.46); s.bezierCurveTo(-0.06, -0.5, 0.56, -0.08, 0.74, 0.82); s.bezierCurveTo(0.2, 0.36, -0.36, 0.26, -0.64, -0.12); s.bezierCurveTo(-0.74, -0.28, -0.66, -0.44, -0.5, -0.46); s.moveTo(-0.6, -0.4); s.quadraticCurveTo(-0.78, -0.66, -0.6, -0.92); s.moveTo(-0.72, -0.3); s.quadraticCurveTo(-0.5, -0.24, -0.38, -0.46); s.moveTo(-0.3, -0.24); s.bezierCurveTo(0.0, -0.18, 0.3, 0.06, 0.46, 0.4); },
    alcohol: function (s) { s.moveTo(-0.52, -0.84); s.bezierCurveTo(-0.52, -0.12, -0.2, 0.08, 0, 0.08); s.bezierCurveTo(0.2, 0.08, 0.52, -0.12, 0.52, -0.84); s.closePath(); s.moveTo(-0.46, -0.44); s.quadraticCurveTo(0, -0.34, 0.46, -0.44); s.moveTo(0, 0.08); s.lineTo(0, 0.72); s.moveTo(-0.36, 0.84); s.quadraticCurveTo(0, 0.6, 0.36, 0.84); }
  };
  function askGlyph(g, key, x, y, sc, w, lit) { // in gold relief, as the card draws a planet's sign: a dark line beneath, the gold, a light along it
    var s = new Path2D(), f = new Path2D(), wh = new Path2D(); if (!ASK_GLYPH[key]) return; ASK_GLYPH[key](s, f, wh);
    g.save(); g.translate(x, y); g.scale(sc, sc); g.lineJoin = 'round'; g.lineCap = 'round';
    g.save(); g.translate(0.9 / sc, 1.3 / sc); g.lineWidth = (w + 1) / sc; g.strokeStyle = 'rgba(8,5,2,0.62)'; g.fillStyle = 'rgba(8,5,2,0.62)'; g.stroke(s); g.fill(f); g.fill(wh); g.stroke(wh); g.restore();
    var mg = g.createLinearGradient(-0.5, -0.9, 0.4, 0.5); mg.addColorStop(0, '#FFFDF2'); mg.addColorStop(1, '#C9C2AC'); g.fillStyle = mg; g.fill(wh); // milk is white: pearl, as the Moon's crescent is
    g.lineWidth = w / sc; g.strokeStyle = lit ? '#FFE9B4' : K.goldFill(g, -0.8, -0.8, 0.8, 0.8); g.stroke(s); g.stroke(wh); g.fillStyle = lit ? '#FFE9B4' : '#EFC777'; g.fill(f);
    g.lineWidth = w * 0.34 / sc; g.strokeStyle = 'rgba(255,246,214,' + (lit ? 0.9 : 0.7) + ')'; g.stroke(s);
    g.restore();
  }
  function medalSprites(ground) { // baked once for a ground: each of the ten twice (as it hangs, and turned over: lit, in cinnabar, struck through), and its chain
    var gk = P.TONE[ground] ? ground : 'none', id = 'medal|' + gk; if (ASK_SPR[id]) return ASK_SPR[id];
    var E0 = K.ENAMEL[gk] || K.ENAMEL.none, e0 = hexRgb(E0[0]), e1 = hexRgb(E0[1]), dim = [rgb(mix(e0, INK, 0.25)), rgb(mix(e0, e1, 0.42)), E0[2]], hot = gk === 'fire' ? ['#4A1804', '#D2581E', '#FFD0A0'] : ['#520C10', '#C02A2C', '#FFB09A'];
    var r = MEDAL_R, n = 2 * Math.ceil(r * 1.3 + 4), c0 = n / 2, face = {}, chain = [], k;
    for (k in ASK_GLYPH) face[k] = [0, 1].map(function (lit) {
      var c = canvasOf(n, n), g = c.getContext('2d'); K.disc(g, c0, c0, r, lit ? hot : dim, { ringed: !!lit }); askGlyph(g, k, c0, c0, r * 0.5, 2.3, !!lit);
      if (lit) { var a = r * 0.6, p = new Path2D(); p.moveTo(c0 - a, c0 - a); p.lineTo(c0 + a, c0 + a); g.lineCap = 'round'; g.save(); g.translate(0.9, 1.4); g.lineWidth = 6.2; g.strokeStyle = 'rgba(30,6,4,0.75)'; g.stroke(p); g.restore(); g.lineWidth = 4.2; g.strokeStyle = K.goldFill(g, c0 - a, c0 - a, c0 + a, c0 + a); g.stroke(p); g.lineWidth = 1.3; g.strokeStyle = 'rgba(255,248,222,0.9)'; g.stroke(p); } // struck through: one stroke of gold across it
      return c; });
    MEDAL_AT.forEach(function (m) { var top = rimUnder(m.x) - 0.4 * K.U, len = m.y - top, c = canvasOf(14, Math.ceil(len)), g = c.getContext('2d'); chainTo(g, 7, 0, len - r - 0.9 * K.U); K.wire(g, K.circle(7, len - r - 0.45 * K.U, 0.5 * K.U), 0.9, 1); chain.push({ img: c, top: top, len: len }); });
    return (ASK_SPR[id] = { face: face, chain: chain, c: c0 });
  }
  function turnOf(st, m) { // an enamel turned over: edge-on in a tenth of a second, a spark, and its other face is up, a little too large, and settles
    var s = st.reduced || m.t === null || m.t === undefined ? 9 : st.t - m.t, T1 = 0.1, b = s - T1; if (s >= 0.75 || s < 0) return { lit: m.on, sx: 1, pop: 1, peak: 0, hot: 0 };
    if (b < 0) return { lit: !m.on, sx: Math.max(0.04, Math.cos(PI / 2 * easeIn(s / T1))), pop: 1 + 0.04 * s / T1, peak: 0, hot: 0 };
    return { lit: m.on, sx: Math.max(0.04, easeOut(b / 0.13)), pop: 1 + (m.on ? 0.15 : 0.06) * (1 - easeOut(b / 0.5)), peak: m.on ? Math.max(0, 1 - Math.abs(b - 0.02) / 0.05) : 0, hot: m.on ? 1 - easeOut(b / 0.5) : 0 };
  }
  function askMedals(g, st, md) {
    var still = !!st.reduced, t = st.t, S = medalSprites(st.ground), Lt = lightSprites(), none = function (v) { return v === null || v === undefined; };
    md.list.forEach(function (m, j) {
      var at = MEDAL_AT[j], ch = S.chain[j], f = S.face[m.key], drop = still ? (t >= md.on ? 1 : 0) : backOut((t - md.on - j * 0.055) / 0.5), q, br; if (!f || !at) return;
      if (!none(md.off)) drop = still ? (t >= md.off ? 0 : 1) : Math.min(drop, 1 - easeIn((t - md.off - (9 - j) * 0.018) / 0.3)); if (drop <= 0) return; // when she has done they are drawn up again behind the rim
      q = turnOf(st, m); br = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.9 + j * 1.3);
      g.save(); if (drop < 1) { g.beginPath(); g.rect(0, ch.top - 2, K.W, K.H); g.clip(); }
      g.translate(at.x, ch.top - (1 - drop) * (ch.len + 2.6 * MEDAL_R)); g.rotate(swing(st, j + 5) * (drop < 1 ? 0.3 : 0.6)); g.drawImage(ch.img, -7, 0); g.translate(0, ch.len);
      if (q.lit && drop >= 1) { var gr = MEDAL_R * (2.2 + 0.2 * br); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (0.34 + 0.12 * br) * q.sx; g.drawImage(Lt.warm, -gr, -gr, 2 * gr, 2 * gr); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } // turned over, its light lies under it
      g.save(); g.scale(q.sx * q.pop, q.pop); g.drawImage(f[q.lit ? 1 : 0], -S.c, -S.c); if (q.hot > 0.02) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.6 * q.hot; g.drawImage(f[1], -S.c, -S.c); } g.restore();
      if (q.peak > 0.01) { g.globalCompositeOperation = 'lighter'; glow(g, 0, 0, MEDAL_R * 2.1, [255, 250, 232], 0.75 * q.peak); spark(g, 0, 0, MEDAL_R * 2.7 * q.peak, [255, 246, 220], q.peak, 0); }
      g.restore();
    });
  }

  // ---- her stage, and the whole of it on the card ----
  function askStage(g, st, M) { // her paper theatre in the middle of the wheel: the middle darkens, a peak, and she is there, a little too large, and settles (as the door does for the one on duty)
    var Pp = root.TSPuppet, still = !!st.reduced, t = st.t, c = still ? (t >= M.t0 ? 9 : -1) : t - M.t0, none = M.out === null || M.out === undefined; if (c < 0) return;
    var shut = none ? 0 : still ? (t >= M.out ? 1 : 0) : smooth(0, 0.5, t - M.out), al = 1 - smooth(0.5, 1, shut); if (al <= 0.01) return;
    var come = still ? 1 : smooth(0, 0.22, c), peak = still ? 0 : Math.max(0, 1 - Math.abs(c - 0.26) / 0.06), set = still ? 1 : easeOut(clamp((c - 0.25) / 0.65, 0, 1)), R = K.RCORE, dk;
    g.save();
    dk = g.createRadialGradient(K.CX, K.CY, R * 0.2, K.CX, K.CY, R * 1.03); dk.addColorStop(0, rgb(INK, 0.9 * come * al)); dk.addColorStop(0.82, rgb(INK, 0.74 * come * al)); dk.addColorStop(1, rgb(INK, 0)); g.fillStyle = dk; g.beginPath(); g.arc(K.CX, K.CY, R * 1.03, 0, TAU); g.fill(); // the middle of the wheel darkens to receive her
    if ((still || c >= 0.26) && Pp) Pp.draw(g, 'moon', K.CX, K.CY, R * (1 + 0.05 * (1 - set)), t, { ground: st.ground, look: st.look, rgb: ASK_PEARL, house: 0, tone: '', since: 9, still: still, al: al * (1 - smooth(0, 0.8, shut)) });
    if (peak > 0.01 && none) glow(g, K.CX, K.CY, R * 1.15, [255, 250, 230], 0.85 * peak * al); else if (!still && c < 0.26) glow(g, K.CX, K.CY, R * 0.5 * come, [255, 246, 220], 0.5 * come * al);
    g.restore();
  }
  function askOn(g, st, o) { // what she has set on the card, in the card's own measure (called from inside())
    var a = st.ask; if (!a || a.step === 'gone' || st.share || st.still) return;
    if (a.moon) askStage(g, st, a.moon);
    if (a.medals) askMedals(g, st, a.medals);
    if (a.drum) askDrum(g, st, a.drum);
    if (a.seal) askSeal(g, st, a.seal);
    if (a.cast && !st.reduced) { var tau = st.t - a.cast.T + ASK_GATHER; if (tau > 0 && tau < ASK_GATHER) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,244,214,' + 0.42 * easeIn(tau / ASK_GATHER) + ')'; g.fillRect(0, 0, K.W, K.H); glow(g, K.CX, K.CY, K.RCORE * (0.3 + 0.9 * tau / ASK_GATHER), [255, 248, 226], 0.5 * smooth(0, ASK_GATHER, tau)); g.restore(); } } // the seal is pressed: the card whitens, light gathers in the wheel
  }

  // ---- on the screen: her words, and the light of the casting ----
  function askWords(ctx, L, st, lightUp) { // her words, set where a guardian's reading is: over the top of the wheel, small, in her own light
    var a = st.ask, say = a.say; if (!say || !(say.l2 || say.l1) || st.t < say.t0 || (st.mood && st.mood.a > 0.3) || st.peek > 0.3) return;
    var front = 1 - clamp(Math.abs(st.pos) * 2.6, 0, 1), al = sayAlpha(st, say) * front * lightUp; if (al <= 0.01) return;
    var sl = slot(L, st, 0), u = L.u, k = sl.w / K.W, hot = st.reduced ? 0 : 1 - easeOut((st.t - say.t0) / 0.5), sc = 1 + 0.05 * hot, dpx = Math.min(2, root.devicePixelRatio || 1), max = sl.w - 26 * u, lines = [], w = 0, h = 0, cx = sl.x + sl.w / 2, top, y;
    if (say.l1) lines.push({ s: say.l1, f: capsFont(say.l1, u, 10.4, 8.8, '700'), c: rgb(GILT, 0.95), sp: 1.9 * u, lh: 18 * u, glow: 3 });
    if (say.l2) { var z2 = isZh(say.l2), f2 = z2 ? '600 ' + 16.4 * u + 'px ' + SERIF : 'italic 600 ' + 17.6 * u + 'px ' + SERIF; ctx.font = f2; wrap2(ctx, say.l2, max).forEach(function (s) { lines.push({ s: s, f: f2, c: rgb(ASK_PEARL), sp: z2 ? 0.7 * u : 0, lh: 23 * u, glow: 6 }); }); }
    if (say.l3) { var f3 = 'italic 500 ' + 13.6 * u + 'px ' + SERIF; ctx.font = f3; wrap2(ctx, say.l3, max).forEach(function (s) { lines.push({ s: s, f: f3, c: rgb(ASK_PEARL, 0.84), sp: 0, lh: 17.5 * u, glow: 2.5 }); }); }
    lines.forEach(function (l) { ctx.font = l.f; l.w = ctx.measureText(l.s).width + (l.sp ? l.sp * (Array.from(l.s).length - 1) : 0); w = Math.max(w, l.w); h += l.lh; });
    top = Math.max(50 * u, sl.y + (K.CY - K.ROUT) * k - 20 * u - h); var cy = top + h / 2, rr = w / 2 + 30 * u; y = top;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, (h / 2 + 20 * u) / rr); var sm = ctx.createRadialGradient(0, 0, rr * 0.15, 0, 0, rr); sm.addColorStop(0, rgb(INK, 0.84 * al)); sm.addColorStop(0.66, rgb(INK, 0.58 * al)); sm.addColorStop(1, rgb(INK, 0)); ctx.fillStyle = sm; ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.fill(); ctx.restore(); // a little dark for the light to be read against, with no edge to it
    ctx.globalAlpha = al; lines.forEach(function (l) { y += l.lh; ctx.shadowColor = 'rgba(206,220,255,0.7)'; ctx.shadowBlur = (l.glow + 12 * hot) * u * dpx; txt(ctx, l.s, cx, y - l.lh * 0.28, { font: l.f, color: l.c, sp: l.sp }); });
    ctx.shadowBlur = 0; ctx.shadowColor = 'rgba(0,0,0,0)';
    if (hot > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = al * hot * 0.6; y = top; lines.forEach(function (l) { y += l.lh; txt(ctx, l.s, cx, y - l.lh * 0.28, { font: l.f, color: rgb([236, 240, 255]), sp: l.sp }); }); } // too bright at first
    ctx.restore();
  }
  function askOver(ctx, L, st, lightUp) {
    var a = st.ask; if (!a || a.step === 'gone') return;
    askWords(ctx, L, st, lightUp);
    if (a.cast && !st.reduced) { var tau = st.t - a.cast.T + ASK_GATHER; if (tau > 0 && tau < ASK_GATHER) flare(ctx, L, slot(L, st, 0), tau, GILT, 5, 0); } // the fan of rays grows through the peak; from the peak on the card itself carries it (it is turned up the "rays" way)
  }
  function askHit(a, px, py, t, en) { // what of hers is under a place on the card (in the card's own measure): a wheel of the drum, the seal, an enamel
    var i, m, best = null, bd = MEDAL_R * 1.3, G0;
    if (!a) return null;
    if (a.seal && t >= a.seal.on && (a.seal.off === null || a.seal.off === undefined) && Math.hypot(px - SEAL.x, py - SEAL.y) < SEAL.r * 1.3) return { part: 'seal' };
    if (a.drum && t >= a.drum.on && Math.abs(py - DRUM_Y) < DRUM_R + 16) { G0 = drumGeo(!!en); for (i = 0; i < 3; i++) { var pt = G0.parts[i], x0 = i ? pt.x - G0.col / 2 : G0.x0 - 8, x1 = i < 2 ? pt.x + pt.w + G0.col / 2 : G0.x1 + 8; if (px >= x0 && px < x1) return { part: 'drum', index: i, up: py < DRUM_Y }; } }
    if (a.medals && t >= a.medals.on + 0.4 && (a.medals.off === null || a.medals.off === undefined)) for (i = 0; i < a.medals.list.length && i < MEDAL_AT.length; i++) { m = Math.hypot(px - MEDAL_AT[i].x, py - MEDAL_AT[i].y); if (m < bd) { bd = m; best = { part: 'medal', index: i }; } }
    return best;
  }
  root.TSScene.ask = { drumAt: drumAt, hit: askHit, PITCH: DRUM_PITCH, GATHER: ASK_GATHER, MEDALS: ['pork', 'beef', 'seafood', 'nuts', 'gluten', 'dairy', 'vegetarian', 'vegan', 'spicy', 'alcohol'], // MEDALS: the order they hang in: six things above, and below them two ways of eating, then heat and drink
    warm: function (ground, en) { if (!P.isReady()) return; lightSprites(); sealSprites(); drumSprites(ground, !!en); }, warmMedals: function (ground) { if (P.isReady()) { lightSprites(); sealSprites(); medalSprites(ground); } } }; // warm: the pieces are baked ahead of the moment they are wanted
  // ---- [she asks: end] ----
})(typeof window !== 'undefined' ? window : this);
