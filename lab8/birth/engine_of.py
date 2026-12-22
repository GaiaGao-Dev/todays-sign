"""engine_of.py <page.html> <engine.js>: takes the engine (the first inline script) out of a page"""
import re, sys
s = open(sys.argv[1], encoding='utf-8').read()
open(sys.argv[2], 'w', encoding='utf-8').write(re.findall(r'<script>\n(.*?)\n</script>', s, re.S)[0])
