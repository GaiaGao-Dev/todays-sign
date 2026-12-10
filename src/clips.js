// The guardians as they really move. A guardian who has clips (so far one: Venus) is not a picture pushed about: every action is a short film of her,
// three seconds, made by an image-to-video model from her own painting with the thing of the house set beside her, so that she turns, reaches, takes it
// up and uses it (lab8/video). One film of her at rest, which ends as it begins and is played round and round (idle), one for each of the twelve houses
// (h01 .. h12), one for coming out (enter: kept, not yet used).
//
// A film is a plain H.264 file with her colours in its left half and, in its right half, white where she is and black where she is not (lab8/video/
// pack.py), because that is the one kind of file every browser plays; here the two halves are put together on a WebGL sheet, which the scene lays into
// the picture like any other. The files are fetched whole, so that a film starts the moment it is asked for, and played through two <video> elements
// only (her rest, her action): phones allow few.
//
// What is shown at a time t is a pure function of t and of the reading (plan): the film of the house from when its thing has come to her, its last
// picture held a while, then her rest again. The elements are brought to that by play and seek (sync). When the page's clock is held (tests, stills)
// nothing plays: every picture is sought, exactly.
(function (root) {
  'use strict';
  var SET = { venus: { base: 'clips/venus/' } }, DUR = 73 / 24, HOLD = 2.4, W = 512, H = 768, ST = {}, cv = null, gl = null, prog, tex, aP, bufQ;
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ensure() {
    if (cv) return !!gl; cv = document.createElement('canvas'); cv.width = W; cv.height = H; try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); } catch (e) { gl = null; } if (!gl) return false;
    function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 u; void main(){ u = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5); gl_Position = vec4(p, 0.0, 1.0); }'));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision mediump float; varying vec2 u; uniform sampler2D s; void main(){ float x = clamp(u.x, 0.002, 0.998) * 0.5; vec3 c = texture2D(s, vec2(x, u.y)).rgb; float a = smoothstep(0.03, 0.97, texture2D(s, vec2(x + 0.5, u.y)).g); gl_FragColor = vec4(min(c, vec3(a)), a); }')); // her colours from the left half, how much of her there is from the right
    gl.linkProgram(prog); gl.useProgram(prog); aP = gl.getAttribLocation(prog, 'p'); bufQ = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
    tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); return true;
  }
  function element(loop) { var v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.preload = 'auto'; v.loop = !!loop; return v; }
  function fetchOne(who, name, then) { // a film, whole
    var S = ST[who]; if (S.url[name] || S.busy[name]) return; S.busy[name] = true; var x = new XMLHttpRequest(); x.open('GET', SET[who].base + name + '.mp4'); x.responseType = 'blob';
    x.onload = function () { S.busy[name] = false; if (x.response && x.response.size > 1000 && (x.status === 200 || x.status === 0)) { S.url[name] = URL.createObjectURL(x.response); if (then) then(); } else S.miss[name] = true; }; x.onerror = function () { S.busy[name] = false; S.miss[name] = true; };
    try { x.send(); } catch (e) { S.busy[name] = false; S.miss[name] = true; }
  }
  function want(who) { // her rest first; then the houses, one after another, while nothing else is asked of the line
    if (!SET[who] || ST[who] || typeof document === 'undefined') return; if ((root.location && root.location.protocol === 'file:' && !root.__TS_FILES) || !ensure()) { ST[who] = { dead: true }; return; } /* a page opened from a file may not fetch its films (tests that may set __TS_FILES): she is then shown the older way */
    var S = ST[who] = { url: {}, busy: {}, miss: {}, idle: element(true), act: element(false), actName: null, drawn: false, q: [] }, i; for (i = 1; i <= 12; i++) S.q.push('h' + pad(i));
    function next() { var nm = S.q.shift(); if (nm) fetchOne(who, nm, next); }
    fetchOne(who, 'idle', function () { S.idle.src = S.url.idle; S.idle.load(); next(); });
  }
  function ok(v) { return v && v.readyState >= 2 && !v.seeking; } // it has the picture asked of it
  function ready(who) { var S = ST[who]; return !!(S && !S.dead && S.url.idle && (S.drawn || S.idle.readyState >= 2)); }
  // What she is doing at t. c: { house, t1: when her action begins, p0: the same for the reading before }. Returns { name, s: seconds into the film, held: how
  // long its last picture has been kept (if it is), since: seconds since the film changed }
  function part(a, t) { if (!a || !a.house || t < a.t1) return null; var s = t - a.t1, nm = 'h' + pad(a.house); return s < DUR - 0.05 ? { name: nm, s: s, since: s } : s < DUR + HOLD ? { name: nm, s: DUR - 0.05, held: s - DUR + 0.05, since: s } : { name: 'idle', s: s - DUR - HOLD, since: s - DUR - HOLD }; }
  function plan(who, t, c) { c = c || {}; return part(c, t) || part(c.p0, t) || { name: 'idle', s: t, since: 9 }; }
  function sync(who, P, t) { // bring the element to the picture wanted, and say which element has it
    var S = ST[who], held = !!root.__TS_HOLD, v, at;
    if (P.name !== 'idle' && !S.url[P.name]) { if (!S.miss[P.name]) { S.q = S.q.filter(function (q) { return q !== P.name; }); fetchOne(who, P.name); } P = { name: 'idle', s: t, since: 9 }; } // not here yet: she rests until it is
    if (P.name === 'idle') { v = S.idle; if (!S.act.paused) S.act.pause(); if (held) { at = Math.min(DUR - 0.06, ((P.s % DUR) + DUR) % DUR); if (!v.paused) v.pause(); if (v.readyState >= 1 && Math.abs(v.currentTime - at) > 0.02) v.currentTime = at; S.at = at; } else { S.at = null; if (v.paused && v.readyState >= 2) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } } S.asked = v; return v; }
    v = S.act; if (S.actName !== P.name) { S.actName = P.name; v.src = S.url[P.name]; v.load(); }
    S.asked = v; S.at = held || P.held !== undefined ? P.s : null;
    if (held || P.held !== undefined) { if (!v.paused) v.pause(); if (v.readyState >= 1 && Math.abs(v.currentTime - P.s) > 0.02) v.currentTime = P.s; }
    else if (v.readyState >= 1) { if (v.paused) { if (Math.abs(v.currentTime - P.s) > 0.12) v.currentTime = P.s; var p2 = v.play(); if (p2 && p2.catch) p2.catch(function () {}); } else if (Math.abs(v.currentTime - P.s) > 0.35) v.currentTime = P.s; }
    return v;
  }
  // One frame of her on the sheet: { cv, name, held, since }, or null while there is nothing to show yet.
  function frame(who, t, c) {
    var S = ST[who]; if (!S || S.dead || !S.url.idle) return null; var P = plan(who, t, c), v = sync(who, P, t);
    if (v.readyState >= 2) { try { gl.useProgram(prog); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 6); S.drawn = true; S.shown = v === S.idle ? 'idle' : S.actName; } catch (e) { S.dead = true; return null; } } // else the picture before stays on the sheet
    return S.drawn ? { cv: cv, name: P.name, held: P.held, since: P.since, shown: S.shown } : null;
  }
  // (for tests and stills) true when the picture last asked for is the one on the sheet
  function settled(who) { var S = ST[who]; if (!S || S.dead) return true; var v = S.asked; return !v || (ok(v) && (S.at === null || S.at === undefined || Math.abs(v.currentTime - S.at) < 0.03)); }
  root.TSClips = { DUR: DUR, HOLD: HOLD, has: function (who) { return !!SET[who]; }, want: want, ready: ready, frame: frame, plan: plan, settled: settled, got: function (who, name) { var S = ST[who]; return !!(S && S.url && S.url[name]); } };
})(typeof window !== 'undefined' ? window : this);
