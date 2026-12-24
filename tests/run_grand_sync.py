#!/usr/bin/env python3
"""Stress tests of the Grand table's sync with macOS jsc, in fake time (so the load on the Mac doesn't matter).
  python3 tests/run_grand_sync.py [tables] [first seed]   online and nearby: tests/grand_sync_fuzz.js on the simulated
                                                          devices of ../games-ios/tests/sync_fuzz.js
                                                          (even seeds: the first rules; odd seeds: the full rules, with every mix of add-ons)
  python3 tests/run_grand_sync.py air [tables]            by sound: tests/grand_air_fuzz.js
Needs the games-ios and relay folders next to this one."""
import json, os, re, subprocess, sys, tempfile, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); IOS = os.path.join(os.path.dirname(ROOT), 'games-ios')
read = lambda *p: open(os.path.join(*p), encoding='utf-8').read()
src = read(ROOT, 'src', 'marvels.src.html')
section = lambda n: re.search(r'/\*@@%s-BEGIN@@\*/(.*?)/\*@@%s-END@@\*/' % (n, n), src, re.S).group(1)
AIR = len(sys.argv) > 1 and sys.argv[1] == 'air'; args = [int(x) for x in sys.argv[2 if AIR else 1:]]
world = read(IOS, 'tests', 'sync_fuzz.js')
world = world[:world.index('// ---- the toy game')]
world = re.sub(r'const RUNS = .*\n', '', world)
may = re.search(r'\nfunction tableMay\(a\)\{.*?\n\}\n', src, re.S).group(0)
crypto = 'var self = {}; var crypto = {getRandomValues: a => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256); return a; }};\n'
engines = '(() => {' + crypto + section('ENGINE') + read(ROOT, 'src', 'grand.engine.js') + read(ROOT, 'src', 'grand.full.js') + section('PROTO') + '\nreturn {E, EG, EG2, P}; })()'
code = ('const {E, EG, EG2, P: P0} = ' + engines + ';\n' + world
        + 'const GRAND_NET = ' + json.dumps(read(ROOT, 'src', 'grand.net.js')) + ', TABLE_MAY = ' + json.dumps(may)
        + ', FUZZ_RUNS = %d, FUZZ_SEED = %d;\n' % (args[0] if args else 100, args[1] if len(args) > 1 else 1)
        + ('const SND_SRC = %s, SYNC_SRC = %s;\n' % (json.dumps(src[src.index('// Sound transport: speaker'):src.index('/*@@NEAR-BEGIN@@*/')]), json.dumps(section('SYNC'))) if AIR else '')
        + read(ROOT, 'tests', 'grand_air_fuzz.js' if AIR else 'grand_sync_fuzz.js'))
with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f: f.write(code)
t0 = time.time()
r = subprocess.run(['/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc', f.name], capture_output=True, text=True, cwd=IOS)
os.unlink(f.name)
print(r.stdout[-6000:], r.stderr[-3000:], '(%.0f s)' % (time.time() - t0))
sys.exit(0 if 'GRAND SYNC PASSED' in r.stdout or 'GRAND AIR PASSED' in r.stdout else 1)
