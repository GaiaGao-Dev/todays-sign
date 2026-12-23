/* Things that could be sold, drawn with the page's own art: a couple's two wheels, one person's wheel, the year in twelve cards. All people are made up. */
(async (cfg) => {
  const K = window.TSCard, P = window.TSPaint, E = window.TSEngine, W = K.W, H = K.H, U = K.U, PI = Math.PI, TAU = PI * 2;
  const SERIF = '"Cormorant Garamond","Noto Serif SC",serif', HAN = '"Noto Serif SC","Cormorant Garamond",serif', CAPS = 'Cinzel,"Noto Serif SC",serif';
  const SAY = '今日签每天的免费让人先认识你画穿去吃喝自己新生儿起带框空 同一张星盘能卖的三样东西，加一免费两个人的星盘年签今天每纪念日结婚情人节生新儿自己农历版印好同类电子框类度书到像网的是你画，编品图没有上架它只负责让认识画穿吃喝去我们遇见那天刀一二三四五六七八九十月';
  await Promise.all(['400', '500', '600', '700'].map(w => document.fonts.load(w + ' 40px "Noto Serif SC"', SAY)).concat(['500', '600', 'italic 500'].map(w => document.fonts.load(w + ' 40px "Cormorant Garamond"', 'The night we met 0123456789$–·')), [document.fonts.load('400 30px Cinzel', '2027 JUNE 0123456789 · FEB'), document.fonts.load('600 30px Cinzel', '2027')]));
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
  const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const natal = (y, m, d, h, tz) => E.planets(E.jdn(y, m, d) + (h - 12 - tz) / 24);
  const A = natal(1995, 6, 14, 9.5, 8), B = natal(1996, 2, 15, 20.2, -5);
  const face = (ground, planets, date) => { const f = K.chart({ ground, mood: null, planets, date: date || '', fonts: true }), c = cv(W, H), g = c.getContext('2d'); g.drawImage(f, 0, 0); if (f.medals) g.drawImage(f.medals.img, f.medals.x, f.medals.y, f.medals.w, f.medals.h); c.spots = f.spots; return c; };
  const text = (g, s, x, y, font, col, al, sp) => { g.save(); g.font = font; g.fillStyle = col; g.textAlign = al || 'center'; g.textBaseline = 'alphabetic'; if (sp) g.letterSpacing = sp + 'px'; g.fillText(s, x + (sp && (al || 'center') === 'center' ? sp / 2 : 0), y); g.restore(); };
  const gilt = (g, s, x, y, font, sp, size) => { g.save(); g.font = font; g.textAlign = 'center'; if (sp) g.letterSpacing = sp + 'px'; g.fillStyle = 'rgba(10,5,2,.7)'; g.fillText(s, x + (sp || 0) / 2 + 1, y + 2); g.fillStyle = K.goldFill(g, x - 200, y - size, x + 200, y + size * .3); g.fillText(s, x + (sp || 0) / 2, y); g.restore(); };

  /* ---------- one: two people's wheels, laid one over the other ---------- */
  const couple = () => {
    const w = 1500, h = 1000, c = cv(w, h), g = c.getContext('2d'), R0 = K.ROUT + 1.1 * U, R = 372, k = R / R0, y0 = 424, dx = 292, xa = w / 2 - dx, xb = w / 2 + dx;
    const lay = (q, src) => { q.save(); q.translate(w / 2, h / 2); q.rotate(-PI / 2); q.drawImage(src, -h / 2 * 1.02, -w / 2 * 1.02, h * 1.04, w * 1.04); q.restore(); };
    // the ground: one colour turns into the other along a line like the one in the card for two; under the words it melts
    lay(g, P.bare('fire', null)); const seam = []; for (let y = -10; y <= h + 10; y += 6) seam.push([w / 2 + 96 * Math.sin(TAU * y / h) * (.3 + .7 * Math.sin(PI * Math.min(1, Math.max(0, y / h)))), y]);
    const half = new Path2D(); half.moveTo(w + 80, -80); half.lineTo(seam[0][0], -80); seam.forEach(p => half.lineTo(p[0], p[1])); half.lineTo(seam[seam.length - 1][0], h + 80); half.lineTo(w + 80, h + 80); half.closePath();
    const over = cv(w, h), q = over.getContext('2d'), mask = cv(w, h), m = mask.getContext('2d'), cutY = y0 + R + 26;
    m.save(); m.beginPath(); m.rect(0, 0, w, cutY - 90); m.clip(); m.fillStyle = '#000'; m.fill(half); m.restore(); m.save(); m.beginPath(); m.rect(0, cutY - 90, w, h); m.clip(); m.filter = 'blur(2px)'; m.fill(half); m.restore();
    { const soft = cv(w, h), z = soft.getContext('2d'); z.filter = 'blur(70px)'; z.fill(half); const fade = z.createLinearGradient(0, cutY - 80, 0, cutY + 40); fade.addColorStop(0, 'rgba(0,0,0,1)'); fade.addColorStop(1, 'rgba(0,0,0,0)'); m.save(); m.globalCompositeOperation = 'destination-out'; m.fillStyle = (() => { const f = m.createLinearGradient(0, cutY - 80, 0, cutY + 40); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,1)'); return f; })(); m.fillRect(0, cutY - 80, w, h); m.restore(); z.filter = 'none'; z.globalCompositeOperation = 'destination-out'; z.fillStyle = fade; z.fillRect(0, 0, w, cutY + 40); m.globalCompositeOperation = 'lighter'; m.drawImage(soft, 0, 0); }
    lay(q, P.bare('water', null)); q.globalCompositeOperation = 'destination-in'; q.drawImage(mask, 0, 0); g.drawImage(over, 0, 0);
    const line = new Path2D(); seam.filter(p => p[1] < y0).forEach((p, i) => i ? line.lineTo(p[0], p[1]) : line.moveTo(p[0], p[1])); K.wire(g, line, 3, .9);
    const v = g.createRadialGradient(w / 2, y0, 200, w / 2, y0, w * .66); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(4,2,6,.55)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    const bare = (ground, pl) => K.chart({ ground, mood: null, planets: pl, date: '', fonts: true }), fa = bare('fire', A), fb = bare('water', B);
    const disc = (src, x, al) => { g.save(); g.globalAlpha = al === undefined ? 1 : al; g.beginPath(); g.arc(x, y0, R, 0, TAU); g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(src, x - K.CX * k, y0 - K.CY * k, W * k, H * k); g.restore(); };
    [xa, xb].forEach(x => { g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 40; g.shadowOffsetY = 14; g.fillStyle = '#000'; g.beginPath(); g.arc(x, y0, R - 2, 0, TAU); g.fill(); g.restore(); });
    disc(fa, xa); disc(fb, xb);
    // where they lie over one another both show through, and it is lighter there
    g.save(); g.beginPath(); g.arc(xb, y0, R, 0, TAU); g.clip(); disc(fa, xa, .5); g.restore();
    g.save(); g.beginPath(); g.arc(xa, y0, R, 0, TAU); g.clip(); g.beginPath(); g.arc(xb, y0, R, 0, TAU); g.clip(); const l = g.createRadialGradient(w / 2, y0, 10, w / 2, y0, 270); l.addColorStop(0, 'rgba(255,206,120,.34)'); l.addColorStop(1, 'rgba(255,180,90,.05)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = l; g.fillRect(0, 0, w, h); g.restore();
    [xa, xb].forEach(x => K.wire(g, K.circle(x, y0, R - 1), 2.6, 1));
    // the threads: a planet of hers and a planet of his that stand together, or a third or a sixth of the circle apart
    const at = (f, pl, x) => pl.map((p, i) => { const s = f.spots[i]; return { name: p.name, lon: p.lon, x: x + (s.x - K.CX) * k, y: y0 + (s.y - K.CY) * k }; }), pa = at(fa, A, xa), pb = at(fb, B, xb), ties = [];
    pa.forEach(p => pb.forEach(z => { const d = Math.abs(((p.lon - z.lon + 540) % 360) - 180); [[0, 5], [120, 3.4], [60, 2.4]].forEach(t => { if (Math.abs(d - t[0]) < t[1]) ties.push({ p, q: z, off: Math.abs(d - t[0]) / t[1], kind: t[0] }); }); }));
    ties.sort((m1, n1) => (m1.kind - n1.kind) || (m1.off - n1.off)); const kept = ties.filter(t => !/uranus|neptune|pluto/.test(t.p.name + t.q.name)).slice(0, 7);
    kept.forEach((t, i) => { const z = new Path2D(), mx = (t.p.x + t.q.x) / 2, my = (t.p.y + t.q.y) / 2 - 26 + 9 * i; z.moveTo(t.p.x, t.p.y); z.quadraticCurveTo(mx, my, t.q.x, t.q.y); g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = 'rgba(255,190,96,.16)'; g.stroke(z); g.lineWidth = 2.2; g.strokeStyle = 'rgba(255,224,160,.85)'; g.stroke(z); g.restore(); });
    [[fa, xa], [fb, xb]].forEach(z => g.drawImage(z[0].medals.img, z[1] + (z[0].medals.x - K.CX) * k, y0 + (z[0].medals.y - K.CY) * k, z[0].medals.w * k, z[0].medals.h * k));
    [pa, pb].forEach(z => z.forEach(p => { if (kept.some(t => t.p === p || t.q === p)) K.wire(g, K.circle(p.x, p.y, K.MED * k * 1.22), 1.4, 1); }));
    const ty = 890; gilt(g, '1995 · 06 · 14', w / 2 - 330, ty, '400 38px ' + CAPS, 5, 38); gilt(g, '1996 · 02 · 15', w / 2 + 330, ty, '400 38px ' + CAPS, 5, 38); g.fillStyle = K.goldFill(g, w / 2 - 16, ty - 30, w / 2 + 16, ty); g.fill(K.star4(w / 2, ty - 13, 20, .24));
    gilt(g, 'the night we met · Union Square', w / 2, ty + 58, 'italic 500 34px ' + SERIF, 2, 34);
    return c;
  };

  /* ---------- two: one person's wheel ---------- */
  const single = () => { const c = cv(W, H), g = c.getContext('2d'), f = face('water', A, ''); g.drawImage(P.bare('water', null), 0, 0); g.drawImage(f, 0, 0); return c; };

  /* ---------- three: the year, twelve cards ---------- */
  const YEAR = [['water', 'calm', 'g-hot-pot'], ['wood', 'celebrating', 'a-flower-market'], ['wood', 'great', 'g-matcha'], ['earth', 'calm', 'a-picnic'], ['fire', 'great', 'a-rooftop'], ['fire', 'restless', 'a-ferry'], ['earth', 'great', 'g-pistachio-gelato'], ['metal', 'calm', 'a-jazz'], ['metal', 'low', 'a-bookstore'], ['earth', 'celebrating', 'a-dinner-party'], ['water', 'tired', 'g-ramen'], ['water', 'celebrating', 'g-champagne']];
  window.TSPics.load(YEAR.map(y => y[2])); for (let i = 0; i < 160 && !YEAR.every(y => window.TSPics.ready(y[2])); i++) await new Promise(r => setTimeout(r, 60));
  const year = () => {
    const w = 1200, h = 1800, c = cv(w, h), g = c.getContext('2d'); g.drawImage(P.bare('water', null), -20, -20, w + 40, h + 40); g.fillStyle = 'rgba(4,6,20,.5)'; g.fillRect(0, 0, w, h);
    const v = g.createRadialGradient(w / 2, h * .46, 200, w / 2, h * .46, h * .66); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(2,2,8,.7)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
    const f = new Path2D(); f.roundRect(34, 34, w - 68, h - 68, 26); K.wire(g, f, 2, .9); gilt(g, '2027', w / 2, 158, '600 96px ' + CAPS, 22, 96);
    const cw = 246, ch = cw * 1.5, gx = 22, x0 = (w - 4 * cw - 3 * gx) / 2, yy = 232, step = 508;
    YEAR.forEach((q, i) => { const s = K.picture({ ground: q[0], mood: q[1], accent: 'metal', today: ['wood', 'fire', 'earth', 'metal', 'water'].indexOf(q[0]), sky: null, id: q[2], kind: q[2][0] === 'a' ? 'go' : 'eat', zh: '一二三四五六七八九十'.charAt(i) || ['十一', '十二'][i - 10], en: '', fonts: true }), x = x0 + (i % 4) * (cw + gx), y = yy + Math.floor(i / 4) * step; g.save(); g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 22; g.shadowOffsetY = 9; g.drawImage(s, x, y, cw, ch); g.restore(); { const m = cw / W, src = P.plate(q[0], q[1]), sy = 1.3 * W, sh = .135 * W; g.imageSmoothingQuality = 'high'; g.drawImage(src, .2 * W, sy, .62 * W, sh, x + .2 * W * m, y + sy * m, .62 * W * m, sh * m); } if (s.subject) { const m = cw / W; g.drawImage(s.subject.img, x + s.subject.x * m, y + s.subject.y * m, s.subject.w * m, s.subject.h * m); }
      gilt(g, 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')[i], x + cw / 2, y + ch + 56, '400 30px ' + CAPS, 6, 30); });
    return c;
  };
  const c1 = couple(), c2 = single(), c3 = year();
  if (cfg.raw) return [c1, c2, c3].map(c => c.toDataURL('image/png'));

  /* ---------- the wall ---------- */
  const OW = 2000, OH = 2690, out = cv(OW, OH), o = out.getContext('2d'); let sd = 7; const rnd = () => (sd = (sd * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const wall = o.createLinearGradient(0, 0, OW, OH); wall.addColorStop(0, '#CFC4B2'); wall.addColorStop(.5, '#BCAF9B'); wall.addColorStop(1, '#A09280'); o.fillStyle = wall; o.fillRect(0, 0, OW, OH);
  const sunl = o.createRadialGradient(OW * .3, 200, 60, OW * .3, 200, 1700); sunl.addColorStop(0, 'rgba(255,246,226,.55)'); sunl.addColorStop(1, 'rgba(255,240,214,0)'); o.fillStyle = sunl; o.fillRect(0, 0, OW, OH);
  { const n = cv(500, 500), q = n.getContext('2d'), d = q.createImageData(500, 500); for (let i = 0; i < d.data.length; i += 4) { const x = 128 + (rnd() - .5) * 60; d.data[i] = d.data[i + 1] = d.data[i + 2] = x; d.data[i + 3] = 20; } q.putImageData(d, 0, 0); o.fillStyle = o.createPattern(n, 'repeat'); o.fillRect(0, 0, OW, OH); }
  const frame = (src, x, y, w, h, b, mat) => { // a frame hung on the wall: shadow far and near, wood, a gilt lip, the paper, a little light on the glass
    const bw = b, X = x - bw - mat, Y = y - bw - mat, WW = w + 2 * (bw + mat), HH = h + 2 * (bw + mat);
    o.save(); o.shadowColor = 'rgba(30,18,8,.5)'; o.shadowBlur = 70; o.shadowOffsetX = 26; o.shadowOffsetY = 44; o.fillStyle = '#1c1310'; o.fillRect(X, Y, WW, HH); o.shadowBlur = 14; o.shadowOffsetX = 5; o.shadowOffsetY = 8; o.fillRect(X, Y, WW, HH); o.restore();
    const wd = o.createLinearGradient(X, Y, X + WW, Y + HH); wd.addColorStop(0, '#4a3526'); wd.addColorStop(.4, '#22160f'); wd.addColorStop(1, '#120b07'); o.fillStyle = wd; o.fillRect(X, Y, WW, HH); o.strokeStyle = 'rgba(255,226,180,.28)'; o.lineWidth = 1.5; o.strokeRect(X + 1.5, Y + 1.5, WW - 3, HH - 3);
    o.fillStyle = '#F1E9DA'; o.fillRect(x - mat, y - mat, w + 2 * mat, h + 2 * mat); o.save(); o.beginPath(); o.rect(x - mat, y - mat, w + 2 * mat, h + 2 * mat); o.clip(); o.shadowColor = 'rgba(0,0,0,.6)'; o.shadowBlur = 16; o.shadowOffsetX = 5; o.shadowOffsetY = 7; o.strokeStyle = '#1c1310'; o.lineWidth = 10; o.strokeRect(x - mat - 5, y - mat - 5, w + 2 * mat + 10, h + 2 * mat + 10); o.restore();
    o.lineWidth = 3; o.strokeStyle = K.goldFill(o, X, Y, X + WW, Y + HH); o.strokeRect(x - mat - 1.5, y - mat - 1.5, w + 2 * mat + 3, h + 2 * mat + 3);
    o.save(); if (mat) { o.shadowColor = 'rgba(60,40,20,.35)'; o.shadowBlur = 3; } o.imageSmoothingQuality = 'high'; o.drawImage(src, x, y, w, h); o.restore();
    o.save(); o.beginPath(); o.rect(x - mat, y - mat, w + 2 * mat, h + 2 * mat); o.clip(); const gl = o.createLinearGradient(x, y, x + w * .8, y + h); gl.addColorStop(0, 'rgba(255,255,255,.17)'); gl.addColorStop(.28, 'rgba(255,255,255,.05)'); gl.addColorStop(.281, 'rgba(255,255,255,0)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); o.fillStyle = gl; o.fillRect(x - mat, y - mat, w + 2 * mat, h + 2 * mat); o.restore(); };
  const INK = '#2a1c12', SOFT = 'rgba(42,28,18,.82)';
  text(o, '同一张星盘，三样能卖的，一样免费的', OW / 2, 122, '700 66px ' + HAN, INK, 'center', 3);
  text(o, '画是今日签自己的，人是编的。样品图，还没有上架', OW / 2, 186, '500 37px ' + HAN, SOFT, 'center', 1);
  frame(c1, 370, 320, 1260, 840, 26, 54);
  text(o, '两个人的星盘', OW / 2, 1336, '700 56px ' + HAN, INK, 'center', 3); text(o, '纪念日、结婚、情人节送人', OW / 2, 1398, '500 40px ' + HAN, SOFT, 'center', 1); text(o, '同类的星空图：电子版 $29，印好 $39 起，带框 $134', OW / 2, 1454, '500 40px ' + HAN, SOFT, 'center', 1);
  const ry = 1590, rh = 780, rw = rh / 1.5, X = [120, 740, 1360]; frame(c2, X[0], ry, rw, rh, 20, 0); frame(c3, X[1], ry, rw, rh, 20, 0);
  { // a phone, with today's four on it
    const pw = 400, ph = 806, px = X[2] + (rw - pw) / 2, py = ry - 13, p = new Path2D(); p.roundRect(px, py, pw, ph, 62); const s = new Path2D(); s.roundRect(px + 11, py + 11, pw - 22, ph - 22, 52);
    o.save(); o.shadowColor = 'rgba(30,18,8,.55)'; o.shadowBlur = 60; o.shadowOffsetX = 22; o.shadowOffsetY = 38; o.fillStyle = '#0b0a0c'; o.fill(p); o.restore(); const bz = o.createLinearGradient(px, py, px + pw, py + ph); bz.addColorStop(0, '#6d675f'); bz.addColorStop(.3, '#1d1b1c'); bz.addColorStop(1, '#3f3b38'); o.lineWidth = 4; o.strokeStyle = bz; o.stroke(p);
    o.save(); o.clip(s); o.drawImage(P.bare('water', null), px - 60, py - 20, pw + 120, (pw + 120) * 1.72); const v = o.createLinearGradient(0, py, 0, py + ph); v.addColorStop(0, 'rgba(4,5,14,.35)'); v.addColorStop(1, 'rgba(4,5,14,.72)'); o.fillStyle = v; o.fillRect(px, py, pw, ph);
    const cw = 166, ch = cw * 1.5, gx = 14, x0 = px + (pw - 2 * cw - gx) / 2, yy = py + 118, D = [['穿', null], ['去', 'a-jazz', 'go'], ['吃', 'g-hot-pot', 'eat'], ['喝', 'g-hot-toddy', 'drink']]; window.TSPics.load(D.slice(1).map(d => d[1])); for (let i = 0; i < 120 && !D.slice(1).every(d => window.TSPics.ready(d[1])); i++) await new Promise(r => setTimeout(r, 60));
    const wear = cfg.wear ? await img(cfg.wear) : null; gilt(o, '今日签', px + pw / 2, py + 82, '600 34px ' + HAN, 8, 34);
    D.forEach((d, i) => { const x = x0 + (i % 2) * (cw + gx), y = yy + Math.floor(i / 2) * (ch + 66), m = cw / W; let f = d[1] ? K.picture({ ground: 'water', mood: 'calm', accent: 'metal', today: 4, sky: null, id: d[1], kind: d[2], zh: d[0], en: '', fonts: true }) : wear || K.back({ ground: 'water' }); o.save(); o.shadowColor = 'rgba(0,0,0,.8)'; o.shadowBlur = 18; o.shadowOffsetY = 8; o.imageSmoothingQuality = 'high'; o.drawImage(f, x, y, cw, ch); o.restore(); if (f.subject) o.drawImage(f.subject.img, x + f.subject.x * m, y + f.subject.y * m, f.subject.w * m, f.subject.h * m); gilt(o, d[0], x + cw / 2, y + ch + 40, '600 30px ' + HAN, 0, 30); });
    const gl = o.createLinearGradient(px, py, px + pw, py + ph); gl.addColorStop(0, 'rgba(255,255,255,.14)'); gl.addColorStop(.3, 'rgba(255,255,255,.03)'); gl.addColorStop(.301, 'rgba(255,255,255,0)'); o.fillStyle = gl; o.fillRect(px, py, pw, ph); o.restore(); }
  [['一个人的星盘', '生日、新生儿', 'Etsy 同类 $18–70'], ['2027 年签', '新年送自己', '同类年度书 $18–77'], ['每天的签：免费', '穿、去、吃、喝', '让人先认识你的画']].forEach((t, i) => { const x = X[i] + rw / 2; text(o, t[0], x, 2494, '700 50px ' + HAN, INK, 'center', 2); text(o, t[1], x, 2554, '500 39px ' + HAN, SOFT, 'center', 1); text(o, t[2], x, 2608, '500 39px ' + HAN, SOFT, 'center', 1); });
  return { out: out.toDataURL('image/jpeg', .92), raw: [c1, c2, c3].map(c => c.toDataURL('image/png')) };
})
