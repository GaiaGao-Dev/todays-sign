"""The scene's part of the change: the calendar's drum can carry the hour, the minute and the city as well. Run once, after edit_engine.py."""
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()


def sub(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('expected %d, found %d: %s' % (count, n, old[:140]))
    s = s.replace(old, new)


sub("""  /* The first card carries the calendar, then the dietary enamels. Once
     the seal is pressed the controls retract and the transit rim is shown.""",
    """  /* The first card carries the calendar, then on the same drum the hour and
     the city of birth, then the dietary enamels. Once the last seal is
     pressed the controls retract and the transit rim is shown.""")

# --- how a wheel comes to rest, and how much room each has ---
sub("""    if (d.held) return d.p; var s = t - d.t0; if (s <= 0) return d.p; if (s > 1.4) return d.to;
    var A = d.p - d.to, B = (d.v || 0) + DRUM_OM * A; return d.to + (A + B * s) * Math.exp(-DRUM_OM * s);""",
    """    var om = d.om || DRUM_OM; // om: a wheel of its own weight: the long one of the cities runs on further
    if (d.held) return d.p; var s = t - d.t0; if (s <= 0) return d.p; if (s > 15.4 / om) return d.to;
    var A = d.p - d.to, B = (d.v || 0) + om * A; return d.to + (A + B * s) * Math.exp(-om * s);""")
sub("""  function drumGeo(en) {
    var ws = en ? [178, 152, 118] : [216, 150, 150], cap = 22,""",
    """  var DRUM_W = { date: [216, 150, 150], dateEn: [178, 152, 118], hour: [178, 116, 306], hourEn: [116, 116, 372] }; // the room of its three wheels, for each thing it carries and each way of writing it
  function drumKind(clock, en) { return (clock ? 'hour' : 'date') + (en ? 'En' : ''); }
  function drumGeo(kind) {
    var ws = DRUM_W[kind], cap = 22,""")
sub("return { x0: ASK_X - tot / 2, x1: ASK_X + tot / 2, parts: parts, cap: cap, col: col, en: en };", "return { x0: ASK_X - tot / 2, x1: ASK_X + tot / 2, parts: parts, cap: cap, col: col };")
sub("""  function drumSprites(ground, en) { // baked once for a ground and a way of writing the date: what lies under the turning rows, and what lies over them
    var gk = P.TONE[ground] ? ground : 'none', id = 'drum|' + gk + '|' + (en ? 'en' : 'zh'); if (ASK_SPR[id]) return ASK_SPR[id];
    var G0 = drumGeo(en), E0""",
    """  function drumSprites(ground, kind) { // baked once for a ground and what the drum carries: what lies under the turning rows, and what lies over them
    var gk = P.TONE[ground] ? ground : 'none', id = 'drum|' + gk + '|' + kind; if (ASK_SPR[id]) return ASK_SPR[id];
    var G0 = drumGeo(kind), E0""")

# --- the rows ---
sub("""    var pos = st.reduced ? d.to : drumAt(d, st.t), k0 = Math.round(pos), fs = d.names ? DRUM_FS * 0.76 : DRUM_FS, top = DRUM_Y - DRUM_R, k, asc;""",
    """    var pos = st.reduced ? d.to : drumAt(d, st.t), k0 = Math.round(pos), fs = d.size || (d.names ? DRUM_FS * 0.76 : DRUM_FS), face = d.face || CAPS, x = d.side ? pt.cx - 25 : pt.cx, top = DRUM_Y - DRUM_R, k, asc;""")
sub("""    g.font = '600 ' + fs + 'px ' + CAPS; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; asc = g.measureText('0').actualBoundingBoxAscent || fs * 0.7;""",
    """    g.font = '600 ' + fs + 'px ' + face; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; asc = d.size ? midOf(g, d.latin ? 'H' : '国', fs) : g.measureText('0').actualBoundingBoxAscent || fs * 0.7;""")
sub("""g.beginPath(); g.moveTo(pt.x + 10, yb); g.lineTo(pt.x + pt.w - 10, yb); g.stroke(); } // the line ruled between one row and the next""",
    """g.beginPath(); g.moveTo(pt.x + 10, yb); g.lineTo(pt.x + pt.w - 10, yb); g.stroke(); if (d.first && d.first[idx]) { g.save(); g.translate(pt.cx, yb); g.scale(1, Math.cos(tb)); g.fillStyle = rgb(GILT, 0.8 * Math.cos(tb)); g.fill(K.star4(0, 0, 8, 0.2)); g.restore(); } } // the line ruled between one row and the next; a small star on it where another part of the world begins""")
sub("""      g.save(); g.translate(pt.cx, y); g.scale(1, sy);
      if (!there)""",
    """      g.save(); g.translate(x, y); g.scale(1, sy);
      if (!there)""")
sub("""      var str = d.names ? d.names[idx] : String(d.lo + idx).padStart(2, '0');
      g.fillStyle = 'rgba(6,4,2,' + 0.62 * sy + ')'; g.fillText(str, 0.9, asc / 2 + 1.5);
      g.fillStyle = rgb([196, 156, 92], (0.24 + 0.6 * sy) * (1 - sel)); g.fillText(str, 0, asc / 2);
      if (sel > 0.01) { g.globalAlpha = sel; g.fillStyle = K.goldFill(g, -fs, -asc / 2, fs, asc / 2 + 2); g.fillText(str, 0, asc / 2); g.globalAlpha = 0.6 * sel; g.fillStyle = 'rgba(255,248,224,1)'; g.fillText(str, 0, asc / 2); g.globalAlpha = 1; } // the one at the pointer is bright gold
      g.restore();""",
    """      var str = d.names ? d.names[idx] : String(d.lo + idx).padStart(2, '0'), f1 = fs, a1 = asc, wide = fs;
      if (d.size) { wide = g.measureText(str).width; if (wide > pt.w - 56) { f1 = fs * (pt.w - 56) / wide; a1 = asc * f1 / fs; g.font = '600 ' + f1 + 'px ' + face; wide = pt.w - 56; } wide = Math.max(fs, wide / 2); } // a long name is set smaller, and no name touches the pointers
      rowText(g, str, 0, a1, wide, sel, sy);
      if (d.side) { g.font = '600 ' + fs * 0.62 + 'px ' + SERIF; rowText(g, d.side[idx], 66, midOf(g, '国', fs * 0.62), fs * 0.4, sel, sy); g.font = '600 ' + fs + 'px ' + face; } // beside the hour, the name of the double-hour it falls in
      else if (f1 !== fs) g.font = '600 ' + fs + 'px ' + face;
      g.restore();""")
sub("""  function drumFace(g, st, d, pt, S) {""",
    """  function midOf(g, str, fs) { var m = g.measureText(str); return m.actualBoundingBoxAscent === undefined ? fs * 0.7 : m.actualBoundingBoxAscent - Math.max(0, m.actualBoundingBoxDescent || 0); } // twice the height of the middle of a letter above its foot
  function rowText(g, str, x, asc, half, sel, sy) { // one row's words: a dark edge under them, dull gold away from the pointer, bright gold at it
    g.fillStyle = 'rgba(6,4,2,' + 0.62 * sy + ')'; g.fillText(str, x + 0.9, asc / 2 + 1.5);
    g.fillStyle = rgb([196, 156, 92], (0.24 + 0.6 * sy) * (1 - sel)); g.fillText(str, x, asc / 2);
    if (sel > 0.01) { g.globalAlpha = sel; g.fillStyle = K.goldFill(g, x - half, -asc / 2, x + half, asc / 2 + 2); g.fillText(str, x, asc / 2); g.globalAlpha = 0.6 * sel; g.fillStyle = 'rgba(255,248,224,1)'; g.fillText(str, x, asc / 2); g.globalAlpha = 1; } // the one at the pointer is bright gold
  }
  function drumFace(g, st, d, pt, S) {""")

# --- the drum: which kind, and how it leaves ---
sub("""c = still ? 9 : t - D.on, S, i; if (c < -0.2) return; S = drumSprites(st.chartGround || st.ground, !!D.en);""",
    """c = still ? 9 : t - D.on, S, i, off = D.off === null || D.off === undefined ? -1 : still ? 9 : t - D.off; if (c < -0.2 || off > 0.5) return; S = drumSprites(st.chartGround || st.ground, drumKind(D.clock, D.en));""")
sub("""    g.save(); g.translate(ASK_X, DRUM_Y); g.scale(pop, pop); g.translate(-ASK_X, -DRUM_Y);
    g.drawImage(S.under, S.x, S.y);""",
    """    g.save();
    if (off > 0) { behindRim(g); [K.moonSeat(st.moonShow === undefined ? st.moonLon : st.moonShow), K.moonSeat(st.sunLon)].forEach(function (q, n) { var r = q.r * (n ? 0.82 : 1.04); g.beginPath(); g.rect(0, 0, K.W, K.H); g.moveTo(q.x + r, q.y); g.arc(q.x, q.y, r, 0, TAU); g.clip('evenodd'); }); g.globalAlpha = 1 - smooth(0.26, 0.48, off); g.translate(0, -340 * Math.pow(smooth(0, 0.46, off), 1.3)); } // answered, it is drawn up on its chains behind the wheel, and behind the Moon and the Sun that ride on its rim
    g.translate(ASK_X, DRUM_Y); g.scale(pop, pop); g.translate(-ASK_X, -DRUM_Y);
    g.drawImage(S.under, S.x, S.y);""")
sub("""< DRUM_R + 16) { G0 = drumGeo(!!en); for""", """< DRUM_R + 16 && (a.drum.off === null || a.drum.off === undefined)) { G0 = drumGeo(drumKind(a.drum.clock, en)); for""")
sub("""    warm: function (ground, en) { if (!P.isReady()) return; lightSprites(); sealSprites(); drumSprites(ground, !!en); },""",
    """    warm: function (ground, en, clock) { if (!P.isReady()) return; lightSprites(); sealSprites(); drumSprites(ground, drumKind(clock, en)); },""")

# --- the line under the question that follows the wheels ---
sub("""      sz = fit(ctx, C.bz, '400', SERIF, 13.4 * u, 11.6 * u, Wd); f = '400 ' + sz + 'px ' + SERIF; ctx.font = f; lines = wrapEven(ctx, C.bz, Wd, C.be ? 2 : 3);
      for (i = 0; i < lines.length; i++) { txt(ctx, lines[i], x, y, { font: f, color: rgb(IVORY, 0.9) }); y += 20 * u; }""",
    """      f = C.live ? '600' : '400'; sz = fit(ctx, C.bz, f, SERIF, (C.live ? 15.6 : 13.4) * u, 11.6 * u, Wd); f += ' ' + sz + 'px ' + SERIF; ctx.font = f; lines = wrapEven(ctx, C.bz, Wd, C.be ? 2 : 3); // live: it follows the wheels, and is lit
      for (i = 0; i < lines.length; i++) { txt(ctx, lines[i], x, y, { font: f, color: C.live ? rgb(GILT) : rgb(IVORY, 0.9) }); y += 20 * u; }""")
sub("""      f = 'italic 500 ' + 14.6 * u + 'px ' + SERIF; ctx.font = f; lines = wrapEven(ctx, C.be, Wd, C.bz ? 2 : 3);
      for (i = 0; i < lines.length; i++) { txt(ctx, lines[i], x, y, { font: f, color: rgb(IVORY, C.bz ? 0.72 : 0.9) }); y += 17.4 * u; }""",
    """      f = C.live ? 'italic 600 ' + 16 * u + 'px ' + SERIF : 'italic 500 ' + 14.6 * u + 'px ' + SERIF; ctx.font = f; lines = wrapEven(ctx, C.be, Wd, C.bz ? 2 : 3);
      for (i = 0; i < lines.length; i++) { txt(ctx, lines[i], x, y, { font: f, color: C.live ? rgb(GILT, C.bz ? 0.9 : 1) : rgb(IVORY, C.bz ? 0.72 : 0.9) }); y += 17.4 * u; }""")
open(path, 'w', encoding='utf-8').write(s)
print('scene: ok')
