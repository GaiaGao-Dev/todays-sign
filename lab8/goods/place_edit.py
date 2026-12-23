"""No planet may lie over another on the wheel.

The wheel has three tiers for its ten medallions. When a fourth planet stood on the same few degrees it was laid over one of the three, and
one planet was not to be seen: so for 18 of 100 birthdays between 1980 and 2008 (35 of 100 in 1990). Here each tier is packed: whoever finds
no room on his own degree steps aside as little as will do (half the time under 3 degrees, never more than 14 in 65 years of birthdays), and
a hair of gold leads from the medallion back to his true degree on the rim. Charts that had room are drawn exactly as they were.

usage: python3 place_edit.py <page in> <page out>      (the page: a built index.html, or src/card.js itself)
"""
import sys, pathlib

NEW_PLACE = '''  function place(planets) {
    var tiers = [RCORE - MED - 1.1 * U, RCORE - 3.25 * MED - 1.1 * U, RCORE - 5.5 * MED - 1.1 * U], need = tiers.map(function (r) { return 2 * Math.asin(Math.min(1, MED * 1.06 / r)); }), row = [[], [], []], cost = [0, 0, 0], out = [], cut = 0, wide = -1, last = -1e9;
    // the planets in their order round the wheel, beginning after the widest gap, so that nothing is packed across the start
    var L = planets.map(function (p, i) { return { i: i, a: mod(-P.ringAngle(p.lon), TAU) }; }).sort(function (a, b) { return a.a - b.a; });
    L.forEach(function (z, k) { var gap = mod(z.a - L[(k + L.length - 1) % L.length].a, TAU); if (gap > wide) { wide = gap; cut = k; } });
    L = L.slice(cut).concat(L.slice(0, cut)); L.forEach(function (z) { while (z.a < last) z.a += TAU; last = z.a; });
    // the places nearest to where they should stand (least squares) that keep a medallion's width between neighbours
    function pack(as, n) {
      var block = [], res = [];
      as.forEach(function (a, i) { block.push([a - i * n, 1]); while (block.length > 1 && block[block.length - 2][0] > block[block.length - 1][0]) { var q = block.pop(), p = block.pop(); block.push([(p[0] * p[1] + q[0] * q[1]) / (p[1] + q[1]), p[1] + q[1]]); } });
      block.forEach(function (b) { for (var k = 0; k < b[1]; k++) res.push(b[0] + res.length * n); }); return res;
    }
    // each to the tier where room is made for it with the least moving; with room everywhere, the outermost
    L.forEach(function (z) {
      var best = null, t;
      for (t = 0; t < 3; t++) { var as = row[t].map(function (y) { return y.a; }).concat(z.a), at = pack(as, need[t]), c = 0; as.forEach(function (a, k) { c += (at[k] - a) * (at[k] - a); }); if (!best || c - cost[t] < best.more - 1e-9) best = { t: t, more: c - cost[t], c: c }; }
      row[best.t].push(z); cost[best.t] = best.c;
    });
    row.forEach(function (r, t) {
      pack(r.map(function (z) { return z.a; }), need[t]).forEach(function (b, k) { // a: where the medallion stands; at: its true degree
        var i = r[k].i, own = P.ringAngle(planets[i].lon), off = b - r[k].a, a = Math.abs(off) < 1e-6 ? own : own - off;
        out[i] = { name: planets[i].name, lon: planets[i].lon, a: a, at: own, r: tiers[t], x: CX + tiers[t] * Math.cos(a), y: CY + tiers[t] * Math.sin(a), tier: t };
      });
    });
    return out;
  }
'''
NEW_LEAD = '''    // a planet that had to step aside keeps a hair of gold to its true degree
    spots.forEach(function (s) { if (Math.abs(s.a - s.at) < 0.02) return; var R1 = RCORE - 0.4 * U, x0 = CX + R1 * Math.cos(s.at), y0 = CY + R1 * Math.sin(s.at), q = new Path2D(); q.moveTo(x0, y0); q.lineTo(s.x, s.y); wire(g, q, 0.9, 0.8); bead(g, x0, y0, 0.32 * U, 1); });
'''

def once(s, old, new, what):
    n = s.count(old)
    if n != 1: raise SystemExit('%s: found %d times, not once' % (what, n))
    return s.replace(old, new, 1)

def edit(s):
    a = s.index('  function place(planets) {'); b = s.index('  var ASPECT = [[0, 6, 0]', a)
    if s.count('  function place(planets) {') != 1 or b - a > 1600: raise SystemExit('place(): not as expected')
    s = s[:a] + NEW_PLACE + s[b:]
    s = once(s, 'q.moveTo(CX + RDOT * Math.cos(A.a), CY + RDOT * Math.sin(A.a)); q.lineTo(CX + RDOT * Math.cos(B.a), CY + RDOT * Math.sin(B.a));', 'q.moveTo(CX + RDOT * Math.cos(A.at), CY + RDOT * Math.sin(A.at)); q.lineTo(CX + RDOT * Math.cos(B.at), CY + RDOT * Math.sin(B.at));', 'the aspect lines')
    return once(s, '    // aspects, strung across the dotted circle\n', NEW_LEAD + '    // aspects, strung across the dotted circle\n', 'the hair-lines')

if __name__ == '__main__':
    src, dst = map(pathlib.Path, sys.argv[1:3]); dst.write_text(edit(src.read_text(encoding='utf-8')), encoding='utf-8'); print('written', dst)
