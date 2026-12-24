#!/usr/bin/env python3
"""Games recorded under the first rules must play out exactly the same forever (saved games, games under way, older phones).
  python3 tests/run_golden.py          plays both files again and compares every check character and hash
tests/golden.json was made once, from the build that was live before rule sets and add-ons (commit a21bddc), with
tests/golden_make.js. tests/golden_full.json was made on 2026-12-24 from the first release of the full rules and the add-ons,
with tests/golden_make2.js. Never make either again from newer code: that would hide exactly the change they are there to
catch. A different cost, effect, deal or computer player needs a new rules number (rules 3, or a new add-on bit) instead."""
import json, os, re, subprocess, sys, tempfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
read = lambda *p: open(os.path.join(ROOT, *p), encoding='utf-8').read()
src = read('src', 'marvels.src.html')
sec = lambda n: re.search(r'/\*@@%s-BEGIN@@\*/(.*?)/\*@@%s-END@@\*/' % (n, n), src, re.S).group(1)
def inc(name): return read('src', name) if os.path.exists(os.path.join(ROOT, 'src', name)) else ''
between = src[src.index('/*@@ENGINE-END@@*/'):src.index('/*@@PROTO-BEGIN@@*/')]            # every engine file the build pastes in
files = re.findall(r'/\*@@INCLUDE:([\w.-]+)@@\*/', between)
PRE = ("var self=this; var crypto={getRandomValues:function(a){for(var i=0;i<a.length;i++)a[i]=Math.floor(Math.random()*256);return a;}};\n"
       "var console={log:function(){print([].join.call(arguments,' '));}};\n")
PLAY = r"""
var bad=0, n=0; function eq(a,b,m){ n++; if(a!==b){ bad++; if(bad<20) print('FAIL '+m+': got '+a+', want '+b); } }
DATA.duel.forEach(function(r){ var S=E.newGame({gid:r.gid,a:'Ann',b:'Bo',created:0,x:r.x}), chk='', hs=[], mv=r.moves.split(' ');
  try{ mv.forEach(function(c,i){ S=E.apply(S,P.decode(S,c)); chk+=P.check(S); if((i+1)%10===0) hs.push(P.stateHash(S)); }); }catch(e){ eq('threw '+e.message,'','duel '+r.gid); return; }
  eq(chk,r.chk,'duel checks '+r.gid); eq(hs.join(' '),r.hs,'duel hashes '+r.gid); eq(P.stateHash(S),r.end,'duel end '+r.gid); eq(S.phase==='over'?S.winner.who+S.winner.how:null,r.over,'duel result '+r.gid);
  eq(P.stateHash(P.replay({gid:r.gid,names:{A:'Ann',B:'Bo'},created:0,moves:mv,x:r.x})),r.end,'duel replay '+r.gid); });
DATA.grand.forEach(function(r){ var rec={gid:r.gid,n:r.n,names:{},bots:{},created:0,moves:{}}; if(r.rules){ rec.rules=r.rules; rec.x=r.x; rec.side=r.side; } EG.seatsOf(r.n).forEach(function(s,i){ rec.names[s]='P'+i; }); r.bots.split('').forEach(function(s){ rec.bots[s]=1; });
  r.moves.forEach(function(l){ var a=l.split(' '); rec.moves[a[0]]=a.slice(1).filter(Boolean); });
  var S=EG.newGame(rec), used={}, chk='', cnt=0, hs=[], go=true;
  while(go){ go=false; var w=EG.waiting(S); for(var i=0;i<w.length;i++){ var s=w[i], k=used[s]||0, L=rec.moves[s]||[]; if(k<L.length){
      try{ chk+=EG.check(S); S=EG.apply(S,s,EG.decode(S,s,L[k])); }catch(e){ eq('threw '+e.message,'','grand '+r.gid); return; }
      used[s]=k+1; cnt++; if(cnt%10===0) hs.push(EG.stateHash(S)); go=true; break; } } }
  eq(chk,r.chk,'grand checks '+r.gid); eq(hs.join(' '),r.hs,'grand hashes '+r.gid); eq(EG.stateHash(S),r.end,'grand end '+r.gid);
  eq(S.phase==='over'?S.winner.who.join('')+' '+S.seats.map(function(s){ return S.score[s].total; }).join(','):null,r.over,'grand result '+r.gid);
  eq(EG.stateHash(EG.replay(rec).S),r.end,'grand replay '+r.gid); });
print(bad?bad+' of '+n+' differ':'GOLDEN PASSED ('+DATA.duel.length+' duels, '+DATA.grand.length+' tables, '+n+' checks)');
"""
def jsc(code):
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, encoding='utf-8') as f: f.write(code)
    r = subprocess.run(['/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc', f.name], capture_output=True, text=True); os.unlink(f.name)
    return r.stdout + r.stderr[-3000:]
code = PRE + sec('ENGINE') + '\n' + '\n'.join(inc(f) for f in files) + '\n' + sec('PROTO') + '\n'
bad = 0
for name, make in (('golden.json', 'golden_make.js'), ('golden_full.json', 'golden_make2.js')):
    path = os.path.join(ROOT, 'tests', name)
    if '--make' in sys.argv:
        if os.path.exists(path): print('tests/' + name + ' exists: never make it again (see above)'); continue
        data = json.loads(jsc(code + read('tests', make)))
        open(path, 'w').write(json.dumps(data, separators=(',', ':')).replace('},{', '},\n{') + '\n'); print(name, len(data['duel']), 'duels,', len(data['grand']), 'tables')
    else:
        out = jsc(code + 'var DATA=' + read('tests', name) + ';\n' + PLAY); print(name, out.strip()); bad += 'GOLDEN PASSED' not in out
sys.exit(1 if bad else 0)
