#!/usr/bin/env python3
"""Tests of the duel's add-ons (Oracle, Council, Notables): random games with every mix of them, every god, envoy, law, plot,
sanctuary and person, the move codes, who can see what, and how games end when a simple greedy player plays itself.
    python3 tests/run_addons.py              (exit code 0 only if the output says ADDON TESTS PASSED)
    python3 tests/run_addons.py 40 0         (random games per set of add-ons, greedy games per set: 0 skips the report)"""
import os, re, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda *p: open(os.path.join(ROOT, *p), encoding='utf-8').read()
src = read('src', 'marvels.src.html')
sec = lambda n: re.search(r'/\*@@%s-BEGIN@@\*/(.*?)/\*@@%s-END@@\*/' % (n, n), src, re.S).group(1)
code = "var self = this; var crypto = {getRandomValues: function(a){ for (var i=0;i<a.length;i++) a[i]=Math.floor(Math.random()*256); return a; }};\n"
if len(sys.argv) > 1: code += 'var GAMES = %d;\n' % int(sys.argv[1])
if len(sys.argv) > 2: code += 'var GREEDY = %d;\n' % int(sys.argv[2])
code += sec('ENGINE') + read('src', 'duel.addons.js') + sec('PROTO') + read('tests', 'addon_test.js')
with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f: f.write(code)
try: r = subprocess.run(['/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc', f.name], capture_output=True, text=True)
finally: os.unlink(f.name)
print(r.stdout[-9000:], r.stderr[-3000:]); sys.exit(0 if 'ADDON TESTS PASSED' in r.stdout else 1)
