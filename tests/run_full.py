#!/usr/bin/env python3
"""Run the full rules engine tests with macOS jsc.
  python3 tests/run_full.py [quick]    prints FULL TESTS PASSED only when everything passes ('quick': fewer games)
Joins the duel ENGINE section of src/marvels.src.html, src/grand.engine.js and src/grand.full.js, then tests/full_test.js.
Debugging: GT=/path/to/script.js python3 tests/run_full.py runs that script instead."""
import os, re, subprocess, sys, tempfile, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda *p: open(os.path.join(ROOT, *p), encoding='utf-8').read()
engine = re.search(r'/\*@@ENGINE-BEGIN@@\*/(.*?)/\*@@ENGINE-END@@\*/', read('src', 'marvels.src.html'), re.S).group(1)
code = ("var self = this; var console = {log: function(){ print(Array.prototype.join.call(arguments, ' ')); }};\n"
        'var QUICK = %s;\n' % ('true' if 'quick' in sys.argv[1:] else 'false')
        + '\n'.join([engine, read('src', 'grand.engine.js'), read('src', 'grand.full.js'), read(os.environ.get('GT') or os.path.join('tests', 'full_test.js'))]))
with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f:
    f.write(code)
t0 = time.time()
r = subprocess.run(['/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc', f.name], capture_output=True, text=True)
os.unlink(f.name)
print(r.stdout)
if r.stderr.strip():
    print('STDERR:', r.stderr[:4000])
print('(%.1fs)' % (time.time() - t0))
sys.exit(0 if 'FULL TESTS PASSED' in r.stdout and not r.returncode else 1)
