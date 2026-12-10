import json
rig = open('venus-rig.json').read(); hb = json.load(open('halo-box.json'))
html = r"""<!DOCTYPE html>
<html lang="zh"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>金星 · 拆层试样</title>
<style>
  :root { --gold: #e3c27a; --ivory: #f3ecdc; --ink: #0b0a10; }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html, body { margin: 0; height: 100%; background: var(--ink); color: var(--ivory); font-family: "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", "STSong", Georgia, serif; overflow: hidden; }
  body { display: flex; flex-direction: column; align-items: center; background: radial-gradient(120% 80% at 50% 30%, #2a1420 0%, #140c14 46%, #0b0a10 100%); }
  header { padding: 12px 16px 0; text-align: center; letter-spacing: .28em; font-size: 11px; color: var(--gold); opacity: .9; }
  #stage { position: relative; flex: 1 1 auto; width: 100%; min-height: 0; }
  #stage canvas { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); }
  #fx { mix-blend-mode: screen; pointer-events: none; }
  #say { min-height: 3.2em; padding: 4px 22px 0; text-align: center; font-size: 17px; font-weight: 700; line-height: 1.5; color: #fde9bd; text-shadow: 0 0 14px rgba(255, 190, 120, .55); text-wrap: balance; }
  nav { display: flex; gap: 8px; padding: 10px 12px calc(14px + env(safe-area-inset-bottom)); flex-wrap: wrap; justify-content: center; }
  button { font: inherit; font-size: 14px; color: var(--ivory); background: rgba(20, 14, 22, .7); border: 1px solid rgba(227, 194, 122, .7); border-radius: 999px; padding: 9px 16px; letter-spacing: .08em; cursor: pointer; transition: background .2s, color .2s; }
  button:hover, button:focus-visible { background: rgba(227, 194, 122, .16); outline: none; } button.on { background: var(--gold); color: #1b1014; }
  #note { font-size: 11px; opacity: .55; padding: 0 16px 6px; text-align: center; letter-spacing: .06em; }
</style></head>
<body>
<header>金星 · 拆层试样</header>
<div id="stage"><canvas id="bg"></canvas><canvas id="gl"></canvas><canvas id="fx"></canvas></div>
<div id="say"></div>
<nav><button data-k="g">今天顺</button><button data-k="t">今天不顺</button><button data-k="m">没人管</button><button data-k="h">心思在这儿</button></nav>
<div id="note">这一宫是第一宫（管你自己）· 点按钮看她怎么答</div>
<script>
const RIG = __RIG__, HB = __HB__;
const SAY = { g: '今天这张脸不拍可惜了呀。拍一张，存着。', t: '头发不听话就多弄十分钟。迟到就迟到嘛。', m: '反正今天没人看。头不洗了，帽子一扣就走。', h: '这就对了呀。镜子多照一会儿，我不催你。', '': '' };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2;
const c01 = (x) => x < 0 ? 0 : x > 1 ? 1 : x, eS = (x) => { x = c01(x); return x * x * (3 - 2 * x); }, eB = (x, k) => { x = c01(x); const y = x - 1; return 1 + (k + 1) * y * y * y + k * y * y; }, eW = (x, a, b) => { if (x <= a || x >= b) return 0; const q = Math.sin(Math.PI * (x - a) / (b - a)); return q * q; };
// ---- affine: [a, b, c, d, e, f] takes (x, y) to (a x + c y + e, b x + d y + f)
const I = () => [1, 0, 0, 1, 0, 0], mul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
const rot = (th, p) => { const c = Math.cos(th), s = Math.sin(th); return [c, s, -s, c, p[0] - c * p[0] + s * p[1], p[1] - s * p[0] - c * p[1]]; }, tr = (x, y) => [1, 0, 0, 1, x, y], sc = (sx, sy, p) => [sx, 0, 0, sy, p[0] - sx * p[0], p[1] - sy * p[1]];
// ---- what she is asked, and when
let react = { k: '', t0: -99 };
const DUR = { g: 2.4, t: 2.1, m: 3.0, h: 2.3 };
function answer(k, s, o) { // how Venus answers, as herself: lazy, lovely, a little spoiled. x: 0 to 1 through it; then she keeps the end a while and lets it go
  const d = DUR[k]; if (!d || s < 0) return; const x = c01(s / d), keep = 1 - eS((s - d - 1.5) / 1.0);
  if (k === 'g') { const up = eS(x * 2.2) * (1 - eS((x - 0.72) / 0.28)); o.armL += 0.05 * up; o.headRot += -0.085 * eS(x * 2.4) * (1 - 0.75 * eS((x - 0.7) / 0.3)) * keep; o.faceX += -7 * up; o.nod += 0.25 * eW(x, 0.2, 0.9); o.bodyY += -7 * eW(x, 0, 0.5); o.flash = eW(x, 0.3, 0.62); o.flare += 0.5 * eW(x, 0.1, 1); } // she brings the mirror up and leans her head to it: yes, lovely
  else if (k === 't') { const aw = eB(x * 1.7, 1.5) * keep; o.headRot += 0.12 * aw; o.faceX += 8 * aw; o.nod += -0.45 * eS(x * 2) * keep; o.armL += -0.055 * eS(x * 2.2) * keep; o.bodyY += -6 * eW(x, 0, 0.32); o.toss = eW(x, 0, 0.5); } // she turns her face away, chin up, and pushes the mirror off
  else if (k === 'm') { o.bodyY += -12 * eW(x, 0, 0.46) + 7 * eS((x - 0.4) / 0.5) * keep; o.headRot += -0.05 * eW(x, 0, 0.42) + 0.1 * eS((x - 0.34) / 0.5) * keep; o.nod += -0.3 * eW(x, 0, 0.42) + 0.55 * eS((x - 0.45) / 0.5) * keep; o.armL += -0.035 * eS((x - 0.3) / 0.5) * keep; o.breath += 0.8 * eW(x, 0, 0.6); } // a long stretch, and she sinks back with her head on one side
  else if (k === 'h') { const inn = eS(x * 1.6) * keep; o.zoom += 0.05 * inn; o.bodyY += 10 * inn; o.headRot += -0.045 * inn; o.nod += 0.3 * inn; o.armL += 0.022 * inn; o.flare += 0.9 * inn; o.faceX += -3 * inn; } // she leans in close
}
function sig(t) { // the whole of her at a moment: a pure function of the time, so her hair can ask where she was a moment ago
  const o = { bodyX: 0, bodyY: 0, bodyRot: 0, breath: 0, headRot: 0, nod: 0, faceX: 0, faceY: 0, armL: 0, armR: 0, zoom: 0, flare: 0, flash: 0, toss: 0 }; if (still) return o;
  const b = 0.5 + 0.5 * Math.sin(TAU * 0.17 * t); o.breath = b; o.bodyY = 11 * Math.sin(TAU * 0.085 * t); o.bodyX = 4 * Math.sin(TAU * 0.06 * t + 1); o.bodyRot = 0.009 * Math.sin(TAU * 0.06 * t + 1);
  o.headRot = 0.05 * Math.sin(TAU * 0.09 * t) + 0.016 * Math.sin(TAU * 0.23 * t + 1.3); o.nod = 0.2 * Math.sin(TAU * 0.07 * t + 0.6); o.armL = 0.016 * Math.sin(TAU * 0.11 * t + 2); o.armR = 0.008 * Math.sin(TAU * 0.13 * t + 0.4);
  answer(react.k, t - react.t0, o); o.faceX += 46 * o.headRot; return o;
}
// ---- the mesh
const NV = RIG.verts.length, rest = new Float32Array(NV * 2), pos = new Float32Array(NV * 2), uv = new Float32Array(NV * 2); RIG.verts.forEach((v, i) => { rest[2 * i] = v[0]; rest[2 * i + 1] = v[1]; uv[2 * i] = v[0] / RIG.W; uv[2 * i + 1] = v[1] / RIG.H; });
const P = RIG.piv, NB = RIG.names.length;
function pose(t) {
  const s = sig(t), lagged = [1, 2, 3].map((k) => sig(t - 0.13 * k)), drive = (q) => q.headRot + q.bodyX / 260 + q.bodyRot * 2 - q.bodyY / 900;
  const body = mul(mul(tr(s.bodyX, s.bodyY), rot(s.bodyRot, [540, 1420])), sc(1 + s.zoom, 1 + s.zoom, [540, 1100]));
  const head = mul(mul(body, rot(s.headRot, P.neck)), mul(sc(1, 1 - 0.05 * s.nod, P.neck), tr(0, 7 * s.nod)));
  const M = new Array(NB); M[0] = body; M[1] = head; M[2] = mul(body, rot(s.armL, P.elbowL)); M[3] = mul(body, rot(s.armR, P.elbowR));
  [['hL', 4, 1], ['hR', 8, -1]].forEach(([nm, at, side]) => { let m = mul(body, rot(0.55 * s.headRot, P.neck)); M[at] = m;
    for (let k = 1; k <= 3; k++) { const ph = 0.026 * k * Math.sin(TAU * 0.21 * t - 0.8 * k + (side > 0 ? 0 : 1.1)) * (still ? 0 : 1) + 1.5 * (drive(lagged[k - 1]) - drive(s)) * (0.6 + 0.3 * k) + 0.05 * s.toss * side * k; m = mul(m, rot(ph, P[nm][k - 1])); M[at + k] = m; } }); // each lock is a chain: every link swings a little later than the one above
  const sw = (side) => 0.016 * Math.sin(TAU * 0.16 * t + (side > 0 ? 0.7 : 2.2)) * (still ? 0 : 1) + 1.1 * (drive(lagged[2]) - drive(s)); M[12] = mul(body, rot(sw(1), P.swL)); M[13] = mul(body, rot(sw(-1), P.swR));
  const hc = Math.cos(s.headRot), hs = Math.sin(s.headRot);
  for (let i = 0; i < NV; i++) { const x = rest[2 * i], y = rest[2 * i + 1], w = RIG.w[i]; let X = 0, Y = 0;
    for (let j = 0; j < w.length; j++) { const m = M[w[j][0]], q = w[j][1]; X += q * (m[0] * x + m[2] * y + m[4]); Y += q * (m[1] * x + m[3] * y + m[5]); }
    const f = RIG.face[i], c = RIG.chest[i]; X += f * (s.faceX * hc - s.faceY * hs) + c * (x - P.chest[0]) * 0.02 * s.breath; Y += f * (s.faceX * hs + s.faceY * hc) - c * 12 * s.breath; pos[2 * i] = X; pos[2 * i + 1] = Y; }
  return s;
}
// ---- drawing
const stage = document.getElementById('stage'), cg = document.getElementById('gl'), cb = document.getElementById('bg'), cf = document.getElementById('fx'), gl = cg.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
if (!gl) { Promise.all(['venus-halo.webp', 'venus-fig.webp'].map((u) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = u; }))).then(([h, a]) => { const r = stage.getBoundingClientRect(), w = Math.min(r.width, r.height * 2 / 3), c = cb; c.width = w * 2; c.height = w * 3; c.style.width = w + 'px'; c.style.height = w * 1.5 + 'px'; const g = c.getContext('2d'), k = w * 2 / RIG.W; g.drawImage(h, HB[0] * k, HB[1] * k, (HB[2] - HB[0]) * k, (HB[3] - HB[1]) * k); g.drawImage(a, 0, 0, w * 2, w * 3); document.getElementById('note').textContent = '这个浏览器开不了 WebGL，只能看到不动的画。换个浏览器再试。'; }); throw new Error('no WebGL'); }
const VS = 'attribute vec2 p; attribute vec2 t; uniform vec4 v; varying vec2 u; void main(){ u = t; gl_Position = vec4((p.x * v.z + v.x) * 2.0 - 1.0, 1.0 - (p.y * v.w + v.y) * 2.0, 0.0, 1.0); }', FS = 'precision mediump float; varying vec2 u; uniform sampler2D s; uniform float a; void main(){ gl_FragColor = texture2D(s, u) * a; }';
function sh(type, src) { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
const prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
const aP = gl.getAttribLocation(prog, 'p'), aT = gl.getAttribLocation(prog, 't'), uV = gl.getUniformLocation(prog, 'v'), uA = gl.getUniformLocation(prog, 'a');
const bufP = gl.createBuffer(), bufT = gl.createBuffer(), bufI = gl.createBuffer(), bufQP = gl.createBuffer(), bufQT = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, bufT); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(RIG.tris), gl.STATIC_DRAW);
gl.bindBuffer(gl.ARRAY_BUFFER, bufQT); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), gl.STATIC_DRAW);
gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
function tex(img) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
let texFig = null, texHalo = null, VW = 300, VH = 450, dpr = 1, view = [0, 0, 1, 1];
function size() { const r = stage.getBoundingClientRect(), h = Math.max(120, r.height), w = Math.min(r.width, h * RIG.W / RIG.H); VW = w; VH = w * RIG.H / RIG.W; dpr = Math.min(2.5, window.devicePixelRatio || 1); [cg, cb, cf].forEach((c) => { c.width = Math.round(VW * dpr); c.height = Math.round(VH * dpr); c.style.width = VW + 'px'; c.style.height = VH + 'px'; }); gl.viewport(0, 0, cg.width, cg.height); const m = 0.035; view = [m, m * 0.6, (1 - 2 * m) / RIG.W, (1 - 2 * m) / RIG.W * (VW / VH)]; }
const wx = (x) => (x * view[2] + view[0]) * VW * dpr, wy = (y) => (y * view[3] + view[1]) * VH * dpr;
const glintV = RIG.glints.map((g) => { let b = 0, bd = 1e9; for (let i = 0; i < NV; i++) { const d = (rest[2 * i] - g[0]) ** 2 + (rest[2 * i + 1] - g[1]) ** 2; if (d < bd) { bd = d; b = i; } } return [b, g[0] - rest[2 * b], g[1] - rest[2 * b + 1]]; });
const motes = Array.from({ length: 26 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, s: 0.5 + ((i * 7) % 10) / 10, p: i * 1.7 }));
function spark(g, x, y, r, a) { if (r < 0.4 || a <= 0.01) return; const gr = g.createRadialGradient(x, y, 0, x, y, r * 0.5); gr.addColorStop(0, 'rgba(255,252,236,' + a + ')'); gr.addColorStop(1, 'rgba(255,252,236,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 0.5, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,250,230,' + a + ')'; g.lineWidth = Math.max(0.6, r * 0.06); g.beginPath(); g.moveTo(x, y - r); g.lineTo(x, y + r); g.moveTo(x - r * 0.7, y); g.lineTo(x + r * 0.7, y); g.stroke(); }
function frame(now) {
  const t = now / 1000, s = pose(t), k = VW * dpr / RIG.W;
  // behind her: the light of her halo, breathing with her, and hair-fine rays turning slowly
  const b = cb.getContext('2d'); b.clearRect(0, 0, cb.width, cb.height); const hx = wx(RIG.halo[0] + s.bodyX), hy = wy(RIG.halo[1] + s.bodyY * 0.6), hr = RIG.halo[2] * k * (1 - 0.07), fl = 0.5 + 0.2 * s.breath + 0.5 * s.flare;
  let gr = b.createRadialGradient(hx, hy, hr * 0.5, hx, hy, hr * 1.9); gr.addColorStop(0, 'rgba(255,170,170,' + 0.5 * fl + ')'); gr.addColorStop(0.5, 'rgba(226,132,148,' + 0.22 * fl + ')'); gr.addColorStop(1, 'rgba(226,132,148,0)'); b.fillStyle = gr; b.fillRect(0, 0, cb.width, cb.height);
  b.lineCap = 'round'; for (let i = 0; i < 40; i++) { const an = i * TAU / 40 + (still ? 0 : t * 0.05), lg = i % 2 ? 0.14 : 0.34, wv = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 1.3 - i * 0.7), r0 = hr * 1.04, r1 = hr * (1.08 + lg * (0.6 + 0.4 * wv) * (1 + 0.5 * s.flare)); const g2 = b.createLinearGradient(hx + r0 * Math.cos(an), hy + r0 * Math.sin(an), hx + r1 * Math.cos(an), hy + r1 * Math.sin(an)); g2.addColorStop(0, 'rgba(255,236,196,' + 0.75 * fl + ')'); g2.addColorStop(1, 'rgba(255,236,196,0)'); b.strokeStyle = g2; b.lineWidth = Math.max(0.8, 1.3 * dpr); b.beginPath(); b.moveTo(hx + r0 * Math.cos(an), hy + r0 * Math.sin(an)); b.lineTo(hx + r1 * Math.cos(an), hy + r1 * Math.sin(an)); b.stroke(); }
  // her halo, then herself
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  if (texHalo) { const x0 = HB[0] + s.bodyX, y0 = HB[1] + s.bodyY * 0.6, x1 = HB[2] + s.bodyX, y1 = HB[3] + s.bodyY * 0.6; gl.bindTexture(gl.TEXTURE_2D, texHalo); gl.bindBuffer(gl.ARRAY_BUFFER, bufQP); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([x0, y0, x1, y0, x1, y1, x0, y0, x1, y1, x0, y1]), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, bufQT); gl.enableVertexAttribArray(aT); gl.vertexAttribPointer(aT, 2, gl.FLOAT, false, 0, 0); gl.uniform4f(uV, view[0], view[1], view[2], view[3]); gl.uniform1f(uA, 1); gl.drawArrays(gl.TRIANGLES, 0, 6); }
  if (texFig) { gl.bindTexture(gl.TEXTURE_2D, texFig); gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, bufT); gl.enableVertexAttribArray(aT); gl.vertexAttribPointer(aT, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufI); gl.uniform4f(uV, view[0], view[1], view[2], view[3]); gl.uniform1f(uA, 1); gl.drawElements(gl.TRIANGLES, RIG.tris.length, gl.UNSIGNED_SHORT, 0); }
  // over her: pearls catching the light one after another, the mirror's flash, motes going up
  const f = cf.getContext('2d'); f.clearRect(0, 0, cf.width, cf.height);
  glintV.forEach((g, i) => { const ph = still ? (i % 5 ? 9 : 0.25) : (t * 0.55 + ((i * 0.618) % 1) * 3.1) % 3.1; if (ph < 0.5) { const tw = Math.sin(ph / 0.5 * Math.PI); spark(f, wx(pos[2 * g[0]] + g[1]), wy(pos[2 * g[0] + 1] + g[2]), 13 * k * tw, 0.95 * tw); } });
  if (s.flash > 0.01) { let b2 = 0, bd = 1e9; for (let i = 0; i < NV; i++) { const d = (rest[2 * i] - P.mirror[0]) ** 2 + (rest[2 * i + 1] - P.mirror[1]) ** 2; if (d < bd) { bd = d; b2 = i; } } const mx = wx(pos[2 * b2]), my = wy(pos[2 * b2 + 1]); const g3 = f.createRadialGradient(mx, my, 0, mx, my, 150 * k); g3.addColorStop(0, 'rgba(255,250,236,' + 0.85 * s.flash + ')'); g3.addColorStop(1, 'rgba(255,250,236,0)'); f.fillStyle = g3; f.fillRect(0, 0, cf.width, cf.height); spark(f, mx, my, 110 * k * s.flash, s.flash); }
  if (!still) motes.forEach((m) => { const yy2 = ((m.y - t * 0.012 * m.s) % 1 + 1) % 1, xx2 = m.x + 0.02 * Math.sin(t * 0.4 + m.p), a = 0.5 * Math.sin(yy2 * Math.PI) * (0.5 + 0.5 * Math.sin(t * 1.3 + m.p)); spark(f, xx2 * cf.width, yy2 * cf.height, 5 * dpr * m.s, a); });
  window.__drawn = (window.__drawn || 0) + 1; if (!window.__HOLD) requestAnimationFrame(frame);
}
window.__draw = (ms) => frame(ms); window.__react = (k, ms) => { react = { k: k, t0: ms / 1000 }; };
function load(src) { return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; }); }
Promise.all([load('venus-fig.webp'), load('venus-halo.webp')]).then(([a, h]) => { texFig = tex(a); texHalo = tex(h); window.__ready = true; });
const say = document.getElementById('say'), btns = [...document.querySelectorAll('button')];
btns.forEach((bn) => bn.addEventListener('click', () => { react = { k: bn.dataset.k, t0: performance.now() / 1000 }; say.textContent = SAY[bn.dataset.k]; btns.forEach((q) => q.classList.toggle('on', q === bn)); }));
addEventListener('resize', size); size(); requestAnimationFrame(frame);
</script></body></html>
"""
open('site/index.html', 'w', encoding='utf-8').write(html.replace('__RIG__', rig).replace('__HB__', json.dumps(hb)))
import shutil; shutil.copy('venus-fig.webp', 'site/venus-fig.webp'); shutil.copy('venus-halo.webp', 'site/venus-halo.webp'); print('page bytes', len(html) + len(rig))
