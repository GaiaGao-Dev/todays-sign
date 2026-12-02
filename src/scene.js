/* Today's Sign: a row of four cards, and the light that moves over them. Canvas 2D.
   The cards are one painting (see paint.js and card.js). They stand in a row and one is in front: the chart first,
   then where to go, what to eat, what to drink. Those three lie face down until the mood is given, and each turns
   over the first time it is brought forward. On the chart the Sun and the Moon ride the painted ring where they
   really are, and a bar of light crosses the gold leaf. Pulled up from the bottom, the hour can be turned, and the
   Sun or the Moon rises there at its real height. Nothing here keeps time of its own: every frame is drawn from the
   state it is handed. */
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
    return { w: w, h: h, u: u, cx: w / 2, cardW: cw, cardH: ch, cardX: w / 2 - cw / 2, cardY: cy, winW: cw, s: cw / K.W, step: cw + 12 * u, pageY: cy + ch + 19 * u, capTop: cy + ch + gap, capH: cap, fg: rgb(IVORY) };
  }
  function slot(L, st, i) { // where card i lies: the one in front full size, its neighbours a little smaller
    var d = i - st.pos, f = 1 - 0.1 * Math.min(1, Math.abs(d)), x = L.cx + d * L.step;
    return { x: x - L.cardW * f / 2, y: L.cardY + L.cardH * (1 - f) / 2, w: L.cardW * f, h: L.cardH * f, f: f, d: d, dim: Math.min(1, Math.abs(d)) };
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
    return K.picture({ ground: st.ground, mood: st.look, accent: st.accent, today: st.todayEl, id: pk.item.id, kind: KIND[i - 1], zh: lb[0], en: lb[1], fonts: !!st.fonts });
  }
  function flipOf(st, i, intro) { // 0: face down; 1: face up
    if (i === 0) return st.reduced ? 1 : smooth(0.85, 1.6, intro);
    if (!st.open) return 0;
    var g = st.ign ? st.ign[i] : null; if (g === null || g === undefined) return 1; if (g > 1e8) return 0;
    return st.reduced ? 1 : smooth(0, 0.75, st.t - g);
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
    if (st.selPlanet >= 0 && face.spots && face.spots[st.selPlanet]) { c = face.spots[st.selPlanet]; K.wire(ctx, K.circle(c.x, c.y, K.MED * 1.3), 1.8, 1); var q = new Path2D(); q.moveTo(c.x, c.y); q.lineTo(K.CX + K.RCORE * Math.cos(c.a), K.CY + K.RCORE * Math.sin(c.a)); K.wire(ctx, q, 1.1, 0.9, true); }
    if (lit > 0.02) { ctx.save(); ctx.globalAlpha = lit; K.sunMark(ctx, st.sunLon, lit); K.moonMark(ctx, st.moonShow, sk.k, sk.waxing, lit); ctx.restore(); }
  }
  function backOut(t) { t = clamp(t, 0, 1); var c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function swing(st, j) { if (st.reduced || st.still) return 0; var k = st.kick, tau = k ? st.t - k.t : 99; return (k && tau >= 0 && tau < 7 ? k.a * Math.exp(-1.4 * tau) * Math.sin(5.6 * tau + j * 0.8) : 0) + 0.014 * Math.sin(st.t * 0.9 + j * 1.3); }
  function pulseOf(st, i) { var p = st.pulse; if (!p || p.win !== i) return 0; var tau = st.t - p.t; return tau < 0 || tau > 0.5 ? 0 : Math.sin(tau / 0.5 * PI); }
  function hung(ctx, st, h, j, drop) { // a charm on its chain: it swings from where it is fixed, and at first it is let down from behind the rim
    if (!h) return; var d = drop === undefined ? 1 : drop; if (d <= 0) return;
    ctx.save(); if (d < 1) { ctx.beginPath(); ctx.rect(0, h.ay - 2, K.W, K.H); ctx.clip(); }
    ctx.translate(h.ax, h.ay - (1 - d) * (h.len + 2.4 * h.r)); ctx.rotate(swing(st, j) * (d < 1 ? 0.3 : 1)); ctx.drawImage(h.img, -h.ox, -h.oy); ctx.restore();
  }
  function subject(ctx, st, s, i, q, near) { // the thing itself: it stands a little off the card, drifts with the hand, and settles when it is set down
    if (!s) return; var d = q === undefined ? 1 : q; if (d <= 0) return;
    var live = st.reduced || st.still ? 0 : near === undefined ? 1 : near, par = st.par || [0, 0], sc = (1.16 - 0.16 * d) * (1 + pulseOf(st, i) * 0.05);
    ctx.save(); ctx.globalAlpha = Math.min(1, d * 3); ctx.translate(K.CX + par[0] * 1.5 * K.U * live, K.CY + (Math.sin(st.t * 1.1 + i) * 0.32 + par[1] * 1.5) * K.U * live - (1 - d) * 8 * K.U); ctx.scale(sc, sc); ctx.drawImage(s.img, -s.w / 2, -s.h / 2); ctx.restore();
  }
  function ripple(ctx, st, i) { // gold rings going out from where the card was touched
    var p = st.pulse; if (!p || p.win !== i || st.reduced) return; var tau = (st.t - p.t) / 0.8, k; if (tau < 0 || tau > 1) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (k = 0; k < 2; k++) { var q = clamp(tau * 1.25 - k * 0.22, 0, 1); if (q <= 0 || q >= 1) continue; ctx.strokeStyle = rgb(GILT, 0.75 * (1 - q) * (1 - q)); ctx.lineWidth = (2.6 - 1.6 * q) * (k ? 0.6 : 1); ctx.beginPath(); ctx.arc(p.x, p.y, easeOut(q) * 15 * K.U, 0, TAU); ctx.stroke(); }
    for (k = 0; k < 8; k++) { var a = k * TAU / 8 + 0.4, r = easeOut(tau) * (9 + 5 * rnd1(k, 3)) * K.U; ctx.fillStyle = rgb(k % 2 ? GILT : [255, 246, 220], (1 - tau) * (1 - tau)); poly(ctx, G.star4(p.x + r * Math.cos(a), p.y + r * Math.sin(a), (1.2 - tau) * 1.3 * K.U, 0.2)); ctx.fill(); }
    ctx.restore();
  }

  /* ---------- a card being put together ---------- */
  // When a face comes up it is not all there at once. First the bare ground; then the leaves of the card fold in from its
  // edges, the ring of the wheel is pressed on a sign at a time, the inside of the wheel opens, each planet (or the dish)
  // is set down, the charms are let down on their chains and the words come last.
  var BUILD_T = 2.7, FLAPS = null;
  function flapsOf() { // eight leaves round the wheel, each hinged where it meets the card's edge
    if (FLAPS) return FLAPS; var D = P.DISC, out = [], n = 8, j, R = K.H * 1.7;
    for (j = 0; j < n; j++) {
      var a0 = -PI / 2 + (j - 0.5) * TAU / n, a1 = a0 + TAU / n, am = (a0 + a1) / 2, c = Math.cos(am), s = Math.sin(am), tx = c > 1e-6 ? (K.W - D.x) / c : c < -1e-6 ? -D.x / c : 1e9, ty = s > 1e-6 ? (K.H - D.y) / s : s < -1e-6 ? -D.y / s : 1e9, t = Math.min(tx, ty), p = new Path2D();
      p.arc(D.x, D.y, D.r - 1, a0, a1); p.lineTo(D.x + R * Math.cos(a1), D.y + R * Math.sin(a1)); p.lineTo(D.x + R * 1.3 * Math.cos(am), D.y + R * 1.3 * Math.sin(am)); p.lineTo(D.x + R * Math.cos(a0), D.y + R * Math.sin(a0)); p.closePath();
      out.push({ path: p, am: am, hx: D.x + t * c, hy: D.y + t * s, order: [0, 4, 1, 5, 2, 6, 3, 7][j] });
    }
    return (FLAPS = out);
  }
  function buildAge(st, i, intro) { // seconds since this card's face came up; large when there is nothing left to do
    if (st.reduced || st.still || (st.skip && st.skip[i])) return 99;
    if (i === 0) { var r = st.rebuilt; return Math.min(intro - 1.25, r === undefined || r === null ? 1e9 : st.t - r); }
    var g = st.ign ? st.ign[i] : null; return g === null || g === undefined ? 99 : g > 1e8 ? -1 : st.t - g - 0.4;
  }
  function build(ctx, st, i, face, b, px) {
    var plate = shownOf(P.plate(st.ground, st.look), px), bare = shownOf(P.bare(st.ground, st.look), px), fs = shownOf(face, px), D = P.DISC, W = K.W, H = K.H, n, q, tt;
    ctx.drawImage(bare, 0, 0, W, H);
    flapsOf().forEach(function (f) {
      var t1 = (b - 0.04 - f.order * 0.085) / 0.5; if (t1 <= 0) return; var z = backOut(t1);
      ctx.save(); ctx.translate(f.hx, f.hy); ctx.rotate(f.am); ctx.scale(Math.max(0.02, z), 1); ctx.rotate(-f.am); ctx.translate(-f.hx, -f.hy); ctx.clip(f.path); ctx.drawImage(plate, 0, 0, W, H);
      if (t1 < 1) { ctx.fillStyle = 'rgba(2,3,6,' + 0.62 * (1 - t1) + ')'; ctx.fillRect(-W, -H, 3 * W, 3 * H); }
      var gl = 1 - Math.min(1, Math.abs(t1 - 1) * 3); if (gl > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,236,190,' + 0.15 * gl + ')'; ctx.fillRect(-W, -H, 3 * W, 3 * H); }
      ctx.restore();
    });
    for (n = 0; n < 12; n++) {
      tt = (b - 0.66 - n * 0.05) / 0.34; if (tt <= 0) continue; q = easeOut(Math.min(1, tt));
      var a0 = -PI / 2 + n * TAU / 12, a1 = a0 + TAU / 12 + 0.004, sc = 1 + 0.2 * (1 - q), p = new Path2D(); p.arc(D.x, D.y, D.r + 2, a0, a1); p.arc(K.CX, K.CY, K.RCORE - 2, a1, a0, true); p.closePath();
      ctx.save(); ctx.globalAlpha = Math.min(1, tt * 2.4); ctx.translate(D.x, D.y); ctx.scale(sc, sc); ctx.translate(-D.x, -D.y); ctx.clip(p); ctx.drawImage(plate, 0, 0, W, H);
      if (tt < 1.6) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,238,196,' + 0.3 * Math.max(0, 1 - tt / 1.6) + ')'; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
    }
    K.shade(ctx);
    tt = (b - 1.25) / 0.5;
    if (tt > 0) {
      q = easeOut(Math.min(1, tt));
      if (i === 0) {
        ctx.save(); ctx.beginPath(); ctx.arc(K.CX, K.CY, (K.RCORE - 1) * q, 0, TAU); ctx.clip(); ctx.drawImage(shownOf(face.under, px), 0, 0, W, H); ctx.restore();
        (face.spots || []).forEach(function (s, k) { var tm = (b - 1.55 - k * 0.055) / 0.34; if (tm <= 0) return; var z = backOut(tm); ctx.save(); ctx.translate(s.x, s.y); ctx.scale(z, z); ctx.translate(-s.x, -s.y); ctx.beginPath(); ctx.arc(s.x, s.y, K.MED * 1.16, 0, TAU); ctx.clip(); ctx.drawImage(fs, 0, 0, W, H); ctx.restore(); });
      } else {
        ctx.save(); ctx.globalAlpha = Math.min(1, tt * 1.6); ctx.translate(K.CX, K.CY); ctx.rotate(-(1 - q) * 1.2); ctx.scale(0.7 + 0.3 * q, 0.7 + 0.3 * q); ctx.translate(-K.CX, -K.CY); ctx.beginPath(); ctx.arc(K.CX, K.CY, K.RIN + 3, 0, TAU); ctx.clip(); ctx.drawImage(fs, 0, 0, W, H); ctx.restore();
        subject(ctx, st, face.subject, i, backOut((b - 1.68) / 0.5), 0);
      }
    }
    tt = (b - 1.9) / 0.55;
    if (tt > 0) { q = easeOut(Math.min(1, tt)); ctx.save(); ctx.beginPath(); ctx.rect(0.505 * W - 0.52 * W * q, 1.128 * W, 1.04 * W * q, H - 1.128 * W); ctx.clip(); ctx.drawImage(fs, 0, 0, W, H); ctx.restore(); }
    (i === 0 ? K.chartCharms({ today: st.todayW, you: st.youW }) : [face.charm]).forEach(function (h, j) { hung(ctx, st, h, j, backOut((b - 1.95 - j * 0.08) / 0.5)); });
  }

  /* ---------- under the leaf: the embroidered pillars ---------- */
  // A long press on the chart lifts the gold leaf off in flakes, from the finger outward. Under it is the cloth, and the
  // needle works the pillars onto it while one watches. Pressing again lays the leaf back.
  var FLAKES = null, BZW = null, BZS = null, PEEL_T = 2.0, PEEL_BACK = 0.9;
  function flakesOf() {
    if (FLAKES) return FLAKES; var cols = 9, rows = 13, R = G.rng(3), pts = [], i, j, out = [];
    for (j = 0; j <= rows; j++) for (i = 0; i <= cols; i++) pts.push([(i + (i && i < cols ? (R() - 0.5) * 0.86 : 0)) * K.W / cols, (j + (j && j < rows ? (R() - 0.5) * 0.86 : 0)) * K.H / rows]);
    for (j = 0; j < rows; j++) for (i = 0; i < cols; i++) { var a = pts[j * (cols + 1) + i], b = pts[j * (cols + 1) + i + 1], c = pts[(j + 1) * (cols + 1) + i + 1], d = pts[(j + 1) * (cols + 1) + i]; if (R() < 0.62) { if (R() < 0.5) { out.push([a, b, c]); out.push([a, c, d]); } else { out.push([a, b, d]); out.push([b, c, d]); } } else out.push([a, b, c, d]); }
    return (FLAKES = out.map(function (p, n) { var cx = 0, cy = 0, path = new Path2D(); p.forEach(function (q) { cx += q[0]; cy += q[1]; }); cx /= p.length; cy /= p.length; p.forEach(function (q, k) { if (k) path.lineTo(q[0], q[1]); else path.moveTo(q[0], q[1]); }); path.closePath(); return { p: p, path: path, cx: cx, cy: cy, r1: rnd1(n, 1), r2: rnd1(n, 2), r3: rnd1(n, 3) }; }));
  }
  function bzPhase(st) { var a = st.bzAnim; if (!a || !st.bz || !root.TSBazi) return 0; if (a.on) return st.reduced || st.still || a.k > PEEL_T ? 2 : 1; return !st.reduced && !st.still && a.k < PEEL_BACK ? 1 : 0; } // 0: the chart; 1: between the two; 2: the cloth
  function holdMark(ctx, st) { // while a finger rests on the leaf it begins to crack
    var a = st.bzAnim; if (!a || !(a.hold > 0)) return; var h = a.hold, x = a.x, y = a.y, k;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; var rg = ctx.createRadialGradient(x, y, 0, x, y, 9 * K.U); rg.addColorStop(0, 'rgba(255,236,180,' + 0.5 * h + ')'); rg.addColorStop(1, 'rgba(255,236,180,0)'); ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, 9 * K.U, 0, TAU); ctx.fill(); ctx.restore();
    ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(10,6,3,0.75)'; ctx.lineWidth = 1.6;
    for (k = 0; k < 9; k++) { var an = k * TAU / 9 + rnd1(k, 5) * 0.5, len = h * (5 + 9 * rnd1(k, 6)) * K.U, mx = x + len * 0.5 * Math.cos(an + 0.25), my = y + len * 0.5 * Math.sin(an + 0.25); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(mx, my); ctx.lineTo(x + len * Math.cos(an), y + len * Math.sin(an)); ctx.stroke(); }
    K.wire(ctx, (function () { var q = new Path2D(); q.arc(x, y, 5.6 * K.U, -PI / 2, -PI / 2 + h * TAU); return q; })(), 2, 1);
  }
  function bazi(ctx, st, px, face) {
    var a = st.bzAnim, B = root.TSBazi, ph = bzPhase(st), W = K.W, H = K.H, i; if (!ph) return;
    var b = B.bake(st.bz), kp = ph === 2 ? 99 : a.on ? a.k : PEEL_T * (1 - a.k / PEEL_BACK), ks = a.on && !st.reduced && !st.still ? a.k - 0.85 : 99, heads = [];
    function under() {
      ctx.drawImage(shownOf(b.cloth, px), 0, 0, W, H);
      if (ks >= b.total + 0.15) ctx.drawImage(shownOf(b.stitch, px), 0, 0, W, H);
      else if (ks > 0) {
        if (!BZW || BZW.b !== b) BZW = new B.Work(b);
        heads = BZW.to(ks); var w = Math.min(W, Math.max(64, Math.round(px))); if (!BZS || BZS.width !== w) BZS = canvasOf(w, w * 1.5);
        var g = BZS.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, BZS.width, BZS.height); g.drawImage(shownOf(b.stitch, px), 0, 0, BZS.width, BZS.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(BZW.mask, 0, 0, BZS.width, BZS.height);
        ctx.drawImage(BZS, 0, 0, W, H);
      }
      if (st.selBz) { var z = st.selBz, q = new Path2D(), r = Math.min(z.w, z.h) * 0.12; q.moveTo(z.x + r, z.y); q.arcTo(z.x + z.w, z.y, z.x + z.w, z.y + z.h, r); q.arcTo(z.x + z.w, z.y + z.h, z.x, z.y + z.h, r); q.arcTo(z.x, z.y + z.h, z.x, z.y, r); q.arcTo(z.x, z.y, z.x + z.w, z.y, r); q.closePath(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,230,160,0.12)'; ctx.fill(q); ctx.restore(); K.wire(ctx, q, 2.2, 1); }
      if (!st.reduced && !st.still && ks >= b.total) { var sp = E.mod(st.t, 7) / 2.6; if (sp < 1) { var d0 = (W + H) * (sp * 1.5 - 0.25), lg = ctx.createLinearGradient(d0 - 220, 0, d0 + 220, 440); lg.addColorStop(0, 'rgba(255,240,200,0)'); lg.addColorStop(0.5, 'rgba(255,240,200,0.09)'); lg.addColorStop(1, 'rgba(255,240,200,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H); ctx.restore(); } } // light moves over the silk now and then
    }
    if (ph === 2) { under(); heads.forEach(function (h) { B.needle(ctx, h[0], h[1], st.t); }); return; }
    var fl = flakesOf(), hole = new Path2D(), any = false, fly = [], fs = shownOf(face, px);
    for (i = 0; i < fl.length; i++) {
      var f = fl[i], u = (kp - Math.hypot(f.cx - a.x, f.cy - a.y) / 1500 - f.r1 * 0.14) / 0.8; if (u <= 0) continue; any = true;
      f.p.forEach(function (q, k) { var x = f.cx + (q[0] - f.cx) * 1.03, y = f.cy + (q[1] - f.cy) * 1.03; if (k) hole.lineTo(x, y); else hole.moveTo(x, y); }); hole.closePath();
      if (u < 1) fly.push([f, u]);
    }
    if (!any) return;
    ctx.save(); ctx.clip(hole); under(); ctx.restore();
    heads.forEach(function (h) { B.needle(ctx, h[0], h[1], st.t); });
    var LEAFS = ['#E9BE6A', '#C99538', '#F3D488', '#A9742A', '#DDAE58'];
    fly.forEach(function (it, n) { // each flake lifts, turns over as it falls, and thins away to nothing
      var f = it[0], u = it[1], flip = Math.cos(u * PI * (0.9 + 2.1 * f.r3)), dx = (f.cx - a.x) * 0.1 * u + (f.r3 - 0.5) * 130 * u + Math.sin(u * 9 + f.r1 * 6) * 14 * u, dy = 330 * u * u - 60 * u * (1 - u) + (f.r2 - 0.5) * 60 * u, sh = 1 - 0.55 * u;
      ctx.save(); ctx.globalAlpha = 1 - smooth(0.42, 0.95, u); ctx.translate(f.cx + dx, f.cy + dy); ctx.rotate((f.r2 - 0.5) * 3.4 * u); ctx.scale(Math.max(0.05, Math.abs(flip)) * sh, sh); ctx.translate(-f.cx, -f.cy); ctx.clip(f.path);
      ctx.drawImage(fs, 0, 0, W, H);
      if (flip <= 0) { ctx.globalAlpha *= 0.86; ctx.fillStyle = LEAFS[Math.floor(f.r1 * 5) % 5]; ctx.fillRect(0, 0, W, H); } // the back of the leaf is plain gold
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,226,150,' + 0.5 * (1 - u) * Math.abs(flip) + ')'; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    });
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; // and gold dust comes away with it
    for (i = 0; i < 70; i++) { var td = Math.hypot(rnd1(i, 7) * W - a.x, rnd1(i, 8) * H - a.y) / 1500 + 0.1, uu = (kp - td) / 1.1; if (uu <= 0 || uu >= 1) continue; var x = rnd1(i, 7) * W + (rnd1(i, 9) - 0.5) * 160 * uu, y = rnd1(i, 8) * H + 260 * uu * uu - 30 * uu; ctx.fillStyle = 'rgba(255,232,170,' + (1 - uu) * 0.85 + ')'; if (i % 3) { ctx.beginPath(); ctx.arc(x, y, (1 + 2.4 * rnd1(i, 4)) * (1 - 0.5 * uu), 0, TAU); ctx.fill(); } else { poly(ctx, G.star4(x, y, (5 + 7 * rnd1(i, 4)) * (1 - uu * 0.6), 0.18)); ctx.fill(); } }
    ctx.restore();
  }
  function card(ctx, L, st, sk, i, sl, intro, lightUp, peek) {
    var p = flipOf(st, i, intro), front = p > 0.5, face = faceOf(st, i, front), kind = i === 0 ? 'chart' : 'pic', turn = Math.sin(p * PI), sx = Math.max(0.02, Math.abs(Math.cos(p * PI))), lift = 1 + 0.05 * turn;
    var deal = st.reduced ? 1 : easeOut((intro - 0.1 * i) / 0.62), dy = (1 - deal) * (L.h - sl.y + 40 * L.u), rot = (1 - deal) * (i - 1.5) * 0.16;
    var cx = sl.x + sl.w / 2, cy = sl.y + sl.h / 2 + dy - turn * 9 * L.u, k = sl.w / K.W, sealed = i > 0 && !st.open, near = 1 - sl.dim;
    if (deal <= 0.001) return;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.globalAlpha = 0.8 * (1 - 0.35 * sl.dim) * deal; ctx.drawImage(shadowSprite(), -sl.w * 0.8 * sx * lift, -sl.h * 0.6875 * lift + (9 + 16 * turn) * L.u, sl.w * 1.6 * sx * lift, sl.h * 1.375 * lift); ctx.globalAlpha = 1;
    ctx.scale(k * sx * lift, k * lift); ctx.translate(-K.W / 2, -K.H / 2);
    if (!face) { ctx.fillStyle = '#0B1016'; ctx.fill(K.edgePath(0)); ctx.strokeStyle = rgb(GILT, 0.5); ctx.lineWidth = 2; ctx.stroke(K.edgePath(2)); ctx.restore(); return; }
    var tm = ctx.getTransform ? ctx.getTransform() : null, dp = tm ? Math.round(Math.hypot(tm.a, tm.b) / (k * sx * lift) * 200) / 200 : (root.devicePixelRatio || 1); // device pixels to one unit of the page, whatever the canvas is scaled or turned by
    var px = st.still ? K.W : L.cardW * dp, b = front ? buildAge(st, i, intro) : 99, making = front && b < BUILD_T, made = front ? smooth(BUILD_T - 0.35, BUILD_T + 0.25, b) : 0, bz = i === 0 && front ? bzPhase(st) : 0;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = st.still ? 'high' : 'low';
    ctx.save(); ctx.clip(K.edgePath(0));
    if (making) build(ctx, st, i, face, Math.max(0, b), px);
    else {
      ctx.drawImage(st.still ? face : shownOf(face, px), 0, 0, K.W, K.H);
      if (front && bz < 2) { if (i === 0) K.chartCharms({ today: st.todayW, you: st.youW }).forEach(function (h, j) { hung(ctx, st, h, j); }); else { subject(ctx, st, face.subject, i, 1, near > 0.6 ? 1 : 0); hung(ctx, st, face.charm, i); } }
    }
    if (front && p >= 1 && bz < 2) {
      if (i === 0) chartLive(ctx, st, sk, lightUp * made, face);
      else if (st.selEl >= 0 && st.selEl === st.todayEl && near > 0.5) K.wire(ctx, K.circle(0.505 * K.W, 1.232 * K.W, 3.9 * K.U * 1.42), 1.8, 1);
      if (near > 0.02 && !st.still && made > 0.02) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * near * made; ctx.drawImage(sheenOf(kind, st.sheen === undefined ? 0.5 : st.sheen, st), 0, 0, K.W, K.H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; glints(ctx, st, kind, near * made * (i === 0 ? lightUp : 1)); }
    } else if (!front) {
      var pu = 0.5 + 0.5 * Math.sin(st.t * 1.6 + i), wait = sealed || (st.ign && st.ign[i] > 1e8) ? 1 : 0; // a card still face down breathes a little, to be turned
      if (wait && near > 0.02 && deal >= 1) { ctx.globalCompositeOperation = 'lighter'; var gw = ctx.createRadialGradient(K.W / 2, K.H / 2, 0, K.W / 2, K.H / 2, K.RIN * 1.1); gw.addColorStop(0, rgb(GILT, (0.2 + 0.2 * pu) * near)); gw.addColorStop(1, rgb(GILT, 0)); ctx.fillStyle = gw; ctx.fillRect(0, 0, K.W, K.H); ctx.globalCompositeOperation = 'source-over'; }
    }
    if (i === 0 && front && p >= 1 && !making) { if (bz) bazi(ctx, st, px, face); if (bz < 2) holdMark(ctx, st); }
    if (front && p >= 1) ripple(ctx, st, i);
    var flash = smooth(0.5, 0.6, p) * (1 - smooth(0.6, 1, p)); // the moment a face comes up, it flares
    if (flash > 0.01 && (i > 0 || intro < 3)) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,240,206,' + 0.5 * flash + ')'; ctx.fillRect(0, 0, K.W, K.H); ctx.globalCompositeOperation = 'source-over'; }
    var dark = 0.56 * sl.dim + 0.34 * turn * (front ? 0.5 : 1); if (dark > 0.01) { ctx.fillStyle = 'rgba(4,6,10,' + dark + ')'; ctx.fillRect(0, 0, K.W, K.H); }
    ctx.restore(); ctx.restore();
  }

  // Fine gold thrown off the edge of a card as its face comes up, a little of it in the colour of the day.
  function burst(ctx, L, sl, age, col) {
    if (age < 0.34 || age > 2.7) return;
    var p = (age - 0.34) / 2.36, cx = sl.x + sl.w / 2, cy = sl.y + sl.h / 2, u = L.u, i;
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
    ctx.fillStyle = rgb(INK, 0.86); ctx.strokeStyle = rgb(GILT, 0.85); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(b.x + r, b.y); ctx.arcTo(b.x + b.w, b.y, b.x + b.w, b.y + b.h, r); ctx.arcTo(b.x + b.w, b.y + b.h, b.x, b.y + b.h, r); ctx.arcTo(b.x, b.y + b.h, b.x, b.y, r); ctx.arcTo(b.x, b.y, b.x + b.w, b.y, r); ctx.closePath(); ctx.fill(); ctx.stroke();
    var tw = txt(ctx, m.ok, L.cx, b.y + b.h / 2 + 4 * u, { font: capsFont(m.ok, u, 12.5, 11, '700'), color: rgb(IVORY), sp: 1.8 * u });
    ctx.fillStyle = rgb(GILT); poly(ctx, G.star4(L.cx - tw / 2 - 13 * u, b.y + b.h / 2, 4.6 * u, 0.26)); ctx.fill(); poly(ctx, G.star4(L.cx + tw / 2 + 13 * u, b.y + b.h / 2, 4.6 * u, 0.26)); ctx.fill();
    if (m.hint) txt(ctx, m.hint, L.cx, b.y + b.h + 30 * u, { font: capsFont(m.hint, u, 9.6, 8.4, '700'), color: rgb(GILT, 0.5 + 0.4 * Math.sin(st.t * 2.1)), sp: 1.8 * u });
    ctx.restore();
    return M;
  }

  /* ---------- one frame ---------- */
  function prepare(st, i) { return !!faceOf(st, i, true); } // cut one face ahead of the moment it is turned
  function render(ctx, w, h, st) {
    var L = layout(w, h, st.capUnits), sk = sky(st.sky, st.geo), i, peek = st.peek || 0;
    L.sk = sk; st.sunLon = sk.sunLon; st.moonLon = sk.moonLon; st.moonShow = sk.moonLon - 300 * (1 - (st.travel === undefined ? 1 : st.travel)); // the Moon comes round the ring to its place
    room(ctx, L, st);
    if (!P.isReady() || (st.boot !== undefined && st.boot < 3)) { // the first frames: the room and its name at once; a face is cut on each before anything moves
      header(ctx, L, st);
      if (P.isReady()) { if (st.boot === 1) faceOf(st, 0, true); else if (st.boot === 2) faceOf(st, 1, false); }
      return L;
    }
    var intro = st.reduced || st.t0 === null || st.t0 === undefined ? 99 : st.t - st.t0, lightUp = st.reduced ? 1 : smooth(1.5, 2.5, intro);
    L.build = BUILD_T;
    var order = [0, 1, 2, 3].sort(function (a, b) { return Math.abs(b - st.pos) - Math.abs(a - st.pos); }); // the one in front is laid last
    order.forEach(function (i) {
      var sl = slot(L, st, i); if (sl.x > w + 10 || sl.x + sl.w < -10) return;
      var el = st.todayEl >= 0 ? st.todayEl : 0, ba = buildAge(st, i, intro) - BUILD_T + 0.55;
      card(ctx, L, st, sk, i, sl, intro, lightUp, peek);
      if (ba > 0 && ba < 3 && sl.dim < 0.6 && flipOf(st, i, intro) >= 1) burst(ctx, L, sl, ba, i ? LIGHT[K.ELS[el]] || GILT : LIGHT[st.accent] || GILT);
    });
    motes(ctx, L, st, 1 - 0.5 * peek);
    header(ctx, L, st);
    pager(ctx, L, st, st.share ? 0 : 1 - peek); // a saved picture carries no controls
    caption(ctx, L, st, (1 - peek) * (1 - clamp(Math.abs(st.pos - Math.round(st.pos)) * 2.6, 0, 1)) * (st.reduced ? 1 : smooth(0.9, 1.6, intro)) * (st.capA === undefined ? 1 : st.capA));
    luminary(ctx, L, st, sk, peek);
    timeReadout(ctx, L, st, sk, peek);
    grabber(ctx, L, st, sk, st.share || (st.mood && st.mood.a > 0.5) ? 0 : 1);
    L.mood = moodScreen(ctx, L, st);
    if (st.flash) { // the mood that was chosen opens outward as a ring and is gone
      var fp = (st.t - st.flash.t0) / 0.85;
      if (fp > 0 && fp < 1) {
        var R = Math.hypot(w, h) * (0.06 + 0.94 * easeOut(fp)), fc = G.ramp(st.flash.ramp, 0.82);
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = rgb(fc, 0.42 * (1 - fp) * (1 - fp)); ctx.beginPath(); ctx.arc(st.flash.x, st.flash.y, R, 0, TAU); ctx.fill();
        ctx.strokeStyle = rgb(fc, 0.8 * (1 - fp)); ctx.lineWidth = Math.max(1, R * 0.12 * (1 - fp)); ctx.beginPath(); ctx.arc(st.flash.x, st.flash.y, R, 0, TAU); ctx.stroke();
        ctx.restore();
      }
    }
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
      else if (Math.hypot(px - 0.505 * K.W, py - 1.232 * K.W) < 7 * K.U) z = { zone: 'el', index: -1 };
      if (!z) z = { zone: r <= K.RIN ? (i === 0 ? 'core' : 'pic') : 'win' };
      z.win = i; z.px = px; z.py = py; return z;
    }
    return { zone: 'sky' };
  }

  root.TSScene = { BUILD_T: BUILD_T, PEEL_T: PEEL_T, PEEL_BACK: PEEL_BACK, render: render, layout: layout, hit: hit, geo: geo, sky: sky, moonPhase: moonPhase, slot: slot, prepare: prepare, SERIF: SERIF, SANS: SANS, CAPS: CAPS };
})(typeof window !== 'undefined' ? window : this);
