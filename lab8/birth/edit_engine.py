"""The engine's part of the change: the sign that was rising, and houses counted from it. Run once on a page; every replacement must match exactly once."""
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()


def sub(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        raise SystemExit('expected %d, found %d: %s' % (count, n, old[:120]))
    s = s.replace(old, new)


# --- the person ---
sub("""  function person(y, m, d, natal) {
    var j = jdn(y, m, d), np = natalPillars(y, m, d);""",
    """  function person(y, m, d, natal, asc) { // asc: the longitude that was rising, where the hour and the place of birth are known ([stream:rising])
    var j = jdn(y, m, d), np = natalPillars(y, m, d), up = typeof asc === 'number' && isFinite(asc) ? mod(asc, 360) : null;""")
sub("""      sunLon: sl, sunSign: Math.floor(sl / 30), moonLon: ml, moonSign: s0 === s1 ? Math.floor(ml / 30) : null
    };""",
    """      sunLon: sl, sunSign: Math.floor(sl / 30), moonLon: ml, moonSign: s0 === s1 ? Math.floor(ml / 30) : null,
      ascLon: up, houseSign: Math.floor((up === null ? sl : up) / 30) // houseSign: the sign the twelve houses are counted from: the one that was rising; the Sun's own where the hour is not known
    };""")

# --- houses, everywhere they were counted from the Sun ---
sub("var house = mod(ctx.moonSign - p.sunSign, 12) + 1, el = SIGNS[ctx.moonSign].el;", "var house = mod(ctx.moonSign - p.houseSign, 12) + 1, el = SIGNS[ctx.moonSign].el;")
sub("var yHouse = mod(ageYears, 12) + 1, ySign = mod(p.sunSign + ageYears, 12);", "var yHouse = mod(ageYears, 12) + 1, ySign = mod(p.houseSign + ageYears, 12);")
sub("        var h = mod(ctx.moonSign - p.sunSign, 12) + 1;\n        role =", "        var h = mod(ctx.moonSign - p.houseSign, 12) + 1;\n        role =")
sub("      var sign = mod(p.sunSign + h - 1, 12), mine = nat.filter(", "      var sign = mod(p.houseSign + h - 1, 12), mine = nat.filter(")
sub("h, home = mod(ctx.moonSign - p.sunSign, 12) + 1, hard = 0;", "h, home = mod(ctx.moonSign - p.houseSign, 12) + 1, hard = 0;")
sub("      var sign = mod(p.sunSign + h - 1, 12), here = sky.filter(", "      var sign = mod(p.houseSign + h - 1, 12), here = sky.filter(")
sub("T = transitsOf(p, ctx, natal || planets(p.jd)); home = mod(ctx.moonSign - p.sunSign, 12) + 1; }", "T = transitsOf(p, ctx, natal || planets(p.jd)); home = mod(ctx.moonSign - p.houseSign, 12) + 1; }")
sub("lon: body.lon, house: mod(body.sign - p.sunSign, 12) + 1,", "lon: body.lon, house: mod(body.sign - p.houseSign, 12) + 1,")
sub("house: mod(gb.sign - pa.sunSign, 12) + 1, pick:", "house: mod(gb.sign - pa.houseSign, 12) + 1, pick:")
sub("    var h = mod(ctx.moonSign - p.sunSign, 12) + 1, S = SIGNS[ctx.moonSign];\n    return ['The Moon is in '", "    var h = mod(ctx.moonSign - p.houseSign, 12) + 1, S = SIGNS[ctx.moonSign];\n    return ['The Moon is in '")

# --- the words of the first house ---
sub("  // Solar houses: counted from the natal Sun sign. Used for today's Moon and for the profection year.",
    "  // Whole-sign houses, counted from the sign that was rising, or from the natal Sun sign where the hour is not known (person().houseSign).\n  // Used for today's Moon and for the profection year.")
sub("mS = SIGNS[ctx.moonSign], hS = HOUSES[at.house], yS", "mS = SIGNS[ctx.moonSign], hS = houseSays(p, at.house), yS")
sub("ph = PHASES[ctx.phase], hs = HOUSES[at.house], ys", "ph = PHASES[ctx.phase], hs = houseSays(p, at.house), ys")
sub("     The houses are counted from the person's own Sun sign (whole signs: there is no rising sign without a place of birth).\n",
    "     The houses are counted from the sign that was rising at the person's birth, or from their Sun sign where the hour is not known (whole signs).\n")
sub("  // Zodiac leads, five elements season it: the Moon's solar house says what kind of thing to do,", "  // Zodiac leads, five elements season it: the house the Moon is in says what kind of thing to do,")

# --- the sum itself, and its exports, under marks of their own ---
sub("""  // ---- [exports:guardian] ----
""",
    """  // ---- [stream:rising] ----
  /* The sign that was coming up over the horizon at a birth (the Ascendant): it needs the moment and the place. jd: the moment, in universal time;
     lat, lon: degrees north and east. The angle of the sky's equator that stands on the meridian there is reckoned first (sidereal time), then the
     point of the zodiac on the eastern horizon. Near the poles the zodiac can lie along the horizon and the sum can give the setting side, so from
     66 degrees on nothing is given, and the houses are then counted from the Sun sign as where no hour is known. */
  var ASC_MAX = 66, HOUSE_ONE = { en: 'The Moon is in your rising sign: do the thing that is most you.', zh: '月亮走到你的上升星座，做最像你的那件事。' };
  function ascendant(jd, lat, lon) {
    if (!isFinite(jd) || !isFinite(lat) || !isFinite(lon) || Math.abs(lat) >= ASC_MAX) return null;
    var D = jd - 2451545.0, T = D / 36525, om = rad(125.04 - 1934.136 * T);
    var eps = 23.4392911 - 0.0130042 * T + 0.00256 * Math.cos(om); // the slant of the Earth's axis that day
    var ramc = rad(mod(280.46061837 + 360.98564736629 * D + 0.000387933 * T * T - 0.00478 * Math.sin(om) * Math.cos(rad(eps)) + lon, 360));
    return mod(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(rad(eps)) + Math.tan(rad(lat)) * Math.sin(rad(eps)))) * 180 / Math.PI, 360);
  }
  function houseSays(p, h) { // what today's Moon in this house asks for. The first house is the rising sign where that is known, and is then called so: the line kept for it speaks of the Sun's
    var H = HOUSES[h]; if (h !== 1 || !p || p.ascLon === null || p.ascLon === undefined) return H;
    return { styles: H.styles, en: HOUSE_ONE.en, zh: HOUSE_ONE.zh, yEn: H.yEn, yZh: H.yZh };
  }

  // ---- [exports:rising] ----
  api.ascendant = ascendant; api.houseSays = houseSays;
  // ---- [exports:guardian] ----
""")
sub("var p = person(input.y, input.m, input.d, input.natal);", "var p = person(input.y, input.m, input.d, input.natal, input.asc);")
open(path, 'w', encoding='utf-8').write(s)
print('engine: ok')
