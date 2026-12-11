/* Her own pictures of the dishes, the drinks and the outings: one fine icon each, painted outside the code and filed by the entry's id
   (docs/pic/<id>.webp; which ids there are is in picdata.js, written by lab8/catalogue/pack_pics.py).
   They are not part of the page: a card's three are sent for when its picks are known, in the pause before it is turned (page.js), and the
   card is cut once they have come. One that has not come within a moment is not waited for: the card then shows the drawing made in code
   (food.js, places.js) where there is one, and takes her picture the next time it is cut. */
(function (root) {
  'use strict';
  var D = root.TSPicData || { px: 0, ids: [] }, HAS = {}, IMG = {}, ST = {}, AT = {}, WAIT = {}, CUT = {}, cuts = 0, BASE = 'pic/', AGAIN = 8000; // ST: 1 on its way, 2 here, 3 did not come (asked for again after AGAIN ms)
  D.ids.forEach(function (id) { if (id) HAS[id] = 1; });
  function has(id) { return !!HAS[id]; }
  function ready(id) { return ST[id] === 2; }
  function stale(id) { return ST[id] === 3 && Date.now() - AT[id] > AGAIN; }
  function send(id) {
    ST[id] = 1; var im = new Image();
    var end = function (ok) { if (ST[id] !== 1) return; ST[id] = ok ? 2 : 3; AT[id] = Date.now(); if (ok) IMG[id] = im; var w = WAIT[id] || []; delete WAIT[id]; w.forEach(function (f) { f(); }); };
    im.onload = function () { if (im.decode) im.decode().then(function () { end(true); }, function () { end(true); }); else end(true); }; // unpacked now, not in the middle of the turn
    im.onerror = function () { end(false); };
    im.src = BASE + id + '.webp';
  }
  function waiting(ids) { return (ids || []).filter(function (id) { return HAS[id] && ST[id] !== 2 && (ST[id] !== 3 || stale(id)); }); } // those worth waiting for
  // The pictures wanted now. done() is called once, never before load() returns: when each has come or failed, or after ms at the latest.
  function load(ids, done, ms) {
    var want = waiting(ids), left = want.length, fired = false, fire = function () { if (!fired) { fired = true; if (done) done(); } };
    if (!left) { setTimeout(fire, 0); return 0; }
    want.forEach(function (id) { (WAIT[id] = WAIT[id] || []).push(function () { if (--left === 0) fire(); }); if (ST[id] !== 1) send(id); });
    if (ms) setTimeout(fire, ms);
    return want.length;
  }
  function get(id, px) { // a square canvas px wide, her picture on a clear ground; null while it has not come
    if (ST[id] !== 2) return null; var key = id + '|' + px; if (CUT[key]) return CUT[key];
    var c = document.createElement('canvas'); c.width = c.height = px; var g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(IMG[id], 0, 0, px, px);
    if (++cuts > 12) { CUT = {}; cuts = 1; } CUT[key] = c; return c;
  }
  root.TSPics = { has: has, ready: ready, waiting: waiting, load: load, get: get, ids: function () { return D.ids.filter(Boolean); }, base: function (b) { if (b !== undefined) BASE = b; return BASE; } };
})(typeof window !== 'undefined' ? window : this);
