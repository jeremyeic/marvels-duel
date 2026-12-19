#!/usr/bin/env python3
"""Run the Grand table engine tests with macOS jsc.

Pulls the duel ENGINE section out of src/marvels.src.html, then the GRAND section from the same file if it has
one (otherwise src/grand.engine.js), and runs them with tests/grand_test.js.
Usage: python3 tests/run_grand.py [quick]   ('quick' runs fewer games and a short balance report)
Debugging: GT=/path/to/script.js python3 tests/run_grand.py runs that script instead of tests/grand_test.js.
"""
import os, re, subprocess, sys, tempfile, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(os.path.join(ROOT, 'src', 'marvels.src.html'), encoding='utf-8').read()

def section(name):
    m = re.search(r'/\*@@%s-BEGIN@@\*/(.*?)/\*@@%s-END@@\*/' % (name, name), src, re.S)
    return m.group(1) if m else None

engine = section('ENGINE')
assert engine, 'ENGINE section not found in src/marvels.src.html'
grand = section('GRAND')
where = 'GRAND section of src/marvels.src.html'
if grand is None:
    grand = open(os.path.join(ROOT, 'src', 'grand.engine.js'), encoding='utf-8').read()
    where = 'src/grand.engine.js'
quick = 'quick' in sys.argv[1:]
prelude = ("var self = this; var console = {log: function(){ print(Array.prototype.join.call(arguments,' ')); }};\n"
           "var QUICK = %s;\n" % ('true' if quick else 'false'))
test = open(os.environ.get("GT") or os.path.join(ROOT, "tests", "grand_test.js"), encoding="utf-8").read()
code = prelude + engine + '\n' + grand + '\n' + test
with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False) as f:
    f.write(code)
jsc = '/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc'
print('Engine from', where)
t0 = time.time()
r = subprocess.run([jsc, f.name], capture_output=True, text=True)
os.unlink(f.name)
print(r.stdout)
if r.stderr.strip():
    print('STDERR:', r.stderr[-4000:])
print('(%.1fs)' % (time.time() - t0))
sys.exit(0 if 'GRAND TESTS PASSED' in r.stdout else 1)
