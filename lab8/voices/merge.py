#!/usr/bin/env python3
"""Put the written voices into the engine's GUARD_VOICE (after the Moon's). python3 -I merge.py : every <who>.json here that the engine does not yet have."""
import json, os, re, sys
ENG = '/home/claude/todays-sign-work/src/engine.js'; D = '/home/claude/voices'
NOTE = {'sun': 'a patron who is proud of you: head up, stand tall, the light is yours', 'mercury': 'a messenger who knows all the gossip: talks fast, counts things off, cannot keep a secret', 'venus': 'lazy and lovely: pretty comes first, something sweet, lie down',
        'mars': 'a sparring partner: short orders, now, on your feet', 'jupiter': 'a generous uncle: laughs, pours another, says yes to most things', 'uranus': 'the contrary one: do it backwards, try it, do not ask',
        'neptune': 'half asleep: dreams of you, forgets, trails off', 'pluto': 'the one who ends things: delete, throw out, settle, few words'}
ORDER = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'uranus', 'neptune', 'pluto']
def q(s): assert "'" not in s and '\\' not in s and '\n' not in s, s; return "'" + s + "'"
def pair(p): return '[' + q(p[0]) + ', ' + q(p[1]) + ']'
s = open(ENG, encoding='utf-8').read(); a = s.index('  var GUARD_VOICE = {'); b = s.index('\n  };', a); body = s[a:b]; add = []
for w in ORDER:
    f = os.path.join(D, w + '.json')
    if not os.path.exists(f) or re.search(r'\n    ' + w + r': \{', body): continue
    v = json.load(open(f, encoding='utf-8')); L = ['    ' + w + ': { // ' + NOTE[w]]
    L.append('      hello: { with: ' + pair(v['hello']['with']) + ', kind: ' + pair(v['hello']['kind']) + ', hard: ' + pair(v['hello']['hard']) + ' },')
    L.append('      wear: ' + pair(v['wear']) + ','); L.append('      wear2: ' + pair(v['wear2']) + ','); L.append('      soft: [' + ', '.join(pair(x) for x in v['soft']) + '],'); L.append('      house: [null,')
    for h in range(1, 13):
        x = v['house'][str(h)]; L.append('        { ' + ', '.join(k + ': ' + pair(x[k]) for k in 'tgmh') + ' }' + (',' if h < 12 else ']'))
    L.append('    }'); add.append('\n'.join(L)); print('adding', w)
if add:
    s = s[:b] + ',\n' + ',\n'.join(add) + s[b:]; open(ENG, 'w', encoding='utf-8').write(s)
print('done', len(add))
