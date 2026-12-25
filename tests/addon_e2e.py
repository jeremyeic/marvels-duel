"""The duel's add-ons on phones in Chrome, through the real buttons, on the built index.html (run build.py first).

  <venv>/bin/python tests/addon_e2e.py [online] [wire] [--x 1234567] [--shots DIR]

online: for each mix of add-ons (1 Oracle, 2 Council, 4 Notables, added up) a whole game between two phones with a table device:
        joining while people are picked and mid-game, reload, take-back, rematch, and nothing hidden on the wrong screen.
wire:   old copies stay out, "Update needed" for newer ones, alert links, moves that come before the invite, by sound, one phone.
Uses tests/e2e.py's phones and stand-in relay."""
import os, random, sys, time
ARGS = sys.argv[1:]; sys.argv = ['e2e.py']; sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import e2e
from playwright.sync_api import sync_playwright
SHOTS = ARGS[ARGS.index('--shots') + 1] if '--shots' in ARGS else None
XS = [int(c) for c in (ARGS[ARGS.index('--x') + 1] if '--x' in ARGS else '1234567')]
WHAT = [a for a in ARGS if a in ('online', 'wire')] or ['online', 'wire']
if SHOTS: os.makedirs(SHOTS, exist_ok=True)
def shot(ph, n, full=False):
    if SHOTS: ph.page.screenshot(path=os.path.join(SHOTS, n + '.png'), full_page=full)
def quiet(ph): ph.ev("(()=>{ __MD.prefs.seen=new Proxy({}, {get:()=>1,set:()=>true}); document.querySelectorAll('[data-act=close],[data-act=toastok]').forEach(b=>b.click()); })()")
check=e2e.check; wait=e2e.wait; RELAY=e2e.RELAY
LEAK="""()=>{ const S=__MD.S,G=__MD.G; if(!S||!S.x) return []; const seat=G.table?null:G.mySeat; const h=document.querySelector('#app').innerHTML+document.querySelector('#layer').innerHTML+[...document.querySelectorAll('.fx,.toast,.turnflash,.recap')].map(e=>e.outerHTML).join('');
  if(/class="rules|data-k="xrules" open/.test(h)) return []; return EX.secrets(S,seat).filter(x=>h.includes(x.n)||h.includes('"'+x.id+'"')).map(x=>x.n); }"""
def leak(ph): return ph.page.evaluate(LEAK)
def tap(ph,sel,**k):
    ph.page.locator(sel).first.click(timeout=4000)
def pick(ph,rnd):
    return ph.page.evaluate("""r=>{ const S=__MD.S; const L=EX.legal(S), b=EX.best(S); let a=b&&r[0]<0.72?b.a:L[Math.floor(r[1]*L.length)]; if(S.phase==='draft'||!a) a=L[0]; const o=Object.assign({},a); o.code=P.encode(S,a); o.phase=S.phase; o.pk=S.phase==='pending'?S.pending[0].k:null; return o; }""",[rnd.random(),rnd.random()])
CLEAR="document.querySelectorAll('.toast [data-act=toastok],#layer [data-act=recapok],#layer .sheet [data-act=close]').forEach(b=>b.click())"
DRAWN="""()=>{ const S=__MD.S; if(!S||['draft','meet','hire','over'].includes(S.phase)||__MD.ui.home) return ''; const d=[...document.querySelectorAll('#pyr .card')].map(n=>+n.dataset.i).sort((a,b)=>a-b).join(), w=S.slots.map((s,i)=>s.t?-1:i).filter(i=>i>=0).join(); return d===w?'':'drawn '+d+' / really there '+w; }"""
undrawn=[]; slow=[]
def go(ph,a):
    """Make move a by tapping what a person would tap."""
    t=a['type']; X='#layer [data-act=xgo][data-m="%s"]'%a['code']
    for q in ('#layer .sheet [data-act=close]',):
        if ph.page.locator(q).count(): tap(ph,q)
    ph.ev(CLEAR)      # (they may go by themselves at any moment)
    if t=='draft': tap(ph,'[data-act=dsel][data-w=%s]'%a['w']); tap(ph,'[data-act=dpick]')
    elif t in ('build','discard','wonder','tuck'):
        tap(ph,'#pyr .card[data-i="%d"]'%a['i'])
        tap(ph, X if t=='tuck' else '#layer [data-act=%s]'%t+('[data-w=%s]'%a['w'] if t=='wonder' else ''))
    elif t=='call':
        tap(ph,'.xsh .xc >> nth=%d'%a['n'])
        for k in range(4):
            if a['m']>>k&1: tap(ph,'#layer [data-act=xoffm][data-k="%d"]'%k)
        tap(ph,X)
    elif t=='meet': tap(ph,'.xmeet [data-act=xman][data-g=%s]'%ph.ev('__MD.S.X.meet.pool[%d]'%a['n'])); tap(ph,'.turnbar [data-act=xgo][data-m="%s"]'%a['code'])
    elif t in ('hire','send'): tap(ph,'.xhire [data-act=xgo][data-m="%s"]'%a['code'])
    elif t=='spring': tap(ph,'.xco .xq'); tap(ph,X)
    elif t=='omen': tap(ph,'#layer [data-act=xpk][data-g="%d"]'%a['g']); tap(ph,'#layer [data-act=xpk][data-n="%d"]'%a['n']); tap(ph,X)
    elif t=='token': tap(ph,'#layer [data-act=pickt][data-t=%s]'%a['t'])
    elif t in ('destroy','maus'): tap(ph,'#layer [data-act=csel][data-c=%s]'%a['c']); tap(ph,'#layer [data-act=%s][data-c=%s]'%(t,a['c']))
    elif t=='start': tap(ph,'#layer [data-act=start][data-s=%s]'%a['who'])
    elif t=='free': tap(ph,'#layer [data-act=csel][data-c=i%d]'%a['i']); tap(ph,X)
    else: tap(ph,X)
n=lambda ph: ph.ev('__MD.G?__MD.G.moves.length:-1')
h=lambda ph: ph.ev('__MD.S?__MD.P.stateHash(__MD.S):null')
def same(phs,m=None,t=8):
    m=m if m is not None else max(n(p) for p in phs)
    return all(wait(p,'__MD.G.moves.length===%d'%m,t) for p in phs) and len({h(p) for p in phs})==1
def play(A,B,rnd,until=None,watch=(),log=None,limit=200,seen=None,snap=''):
    """A holds seat a, B the other; watch: more devices that must stay in step. Returns the leaks seen."""
    leaks=[]; k=0; seats={p.ev('__MD.G.mySeat'):p for p in (A,B)}
    while k<limit:
        s=A.ev('({ph:__MD.S.phase,step:__MD.S.X&&__MD.S.X.meet?__MD.S.X.meet.step:-1,act:__MD.E.actor(__MD.S),age:__MD.S.age,left:__MD.S.slots.filter(s=>!s.t).length})')
        if s['ph']=='over' or (until and until(s)): break
        p=seats[s['act']]; q=A if p is B else B
        for d in (q,p)+tuple(watch):
            l=leak(d)
            if l: leaks.append((k,d.name,l))
        a=pick(p,rnd); c=a['phase']+':'+str(a['pk']) if a['pk'] else a['type']
        if seen is not None and c not in seen:
            seen.add(c)
            if snap:
                q.page.wait_for_timeout(250); shot(q,snap+'-rival-'+c.replace(':','-'))
                for w in watch: shot(w,snap+'-table-'+c.replace(':','-'))
        m=n(p)
        at=watch[0] if watch and a['type'] in ('meet','hire','send') and watch[0].ev('!!__MD.G.table') and k%3==0 else p      # (nothing is secret there: the table device may choose too)
        try: go(at,a); t0=time.time()
        except Exception as e: shot(p,'FAIL'); print('could not tap',a,str(e)[:300]); raise
        if not wait(p,'__MD.G.moves.length===%d'%(m+1),4): shot(p,'FAIL'); print('move did not count',a); raise SystemExit(1)
        if not same((A,B)+tuple(watch),m+1): shot(p,'FAIL'); shot(q,'FAIL2'); print('out of step',a,[(d.name,n(d),h(d)) for d in (A,B)+tuple(watch)]); raise SystemExit(1)
        if time.time()-t0>2: slow.append((k,a['code'],'%.1f s'%(time.time()-t0)))       # (4 s: SYNC sent it again because the game hadn't)
        for d in (A,B)+tuple(watch):
            w=d.page.evaluate(DRAWN)
            if w: undrawn.append((k,d.name,a['code'],w))
        if log is not None: log.append(a['code'])
        k+=1
    return leaks
def settle(ph):
    """Every setting stays as a new player has it (the recap after each turn, tips, the coach): a test that switches one off can't
    see it break. (On 2026-12-25 the recap threw with the Oracle alone, so moves were neither drawn nor sent.)"""
    ph.ev(CLEAR)
def setx(ph,x):
    for b in (1,2,4):
        on=ph.page.locator('[data-act=xadd][data-b="%d"]'%b).get_attribute('aria-checked')
        if (on=='true')!=bool(x&b): tap(ph,'[data-act=xadd][data-b="%d"]'%b)
def pair(b,x,names=('Ann','Bo')):
    A=e2e.new_phone(b,names[0]); B=e2e.new_phone(b,names[1]); setx(A,x); A.click('[data-act=hostnet]'); gid=A.ev('__MD.G.gid'); return A,B,gid

def t_online(b, xs):
    for x in xs:
        rnd=random.Random(40+x); A,B,gid=pair(b,x); T=e2e.new_phone(b,'Tab')
        check('x=%d host plays with the add-ons'%x, A.ev('__MD.G.x')==x and A.ev('__MD.S.x')==x)
        T.click('[data-act=astable]'); T.page.fill('#jcode',gid); T.click('[data-act=joingo]'); check('x=%d the table learns them'%x, wait(T,'__MD.G.table&&__MD.G.x===%d&&__MD.S.x===%d'%(x,x)))
        e2e.join_code(B,gid); check('x=%d the guest learns them'%x, wait(B,'__MD.G&&__MD.G.mySeat&&__MD.G.x===%d&&__MD.S&&__MD.S.x===%d'%(x,x))); wait(A,'__MD.G.joined')
        for p in (A,B,T): settle(p)
        if x&4:
            L=play(A,B,rnd,until=lambda s:s['ph']=='meet' and s['step']==3,watch=(T,)); C=e2e.new_phone(b,'Cy'); e2e.join_code(C,gid); ok=wait(C,'document.querySelector("[data-act=seatpick]")',10); C.click('[data-act=seatpick][data-s=%s]'%B.ev('__MD.G.mySeat')); check('x=%d joining while people are picked: same state'%x, ok and wait(C,'__MD.S&&__MD.S.phase==="meet"') and h(C)==h(A)); C.close()
            hh=h(A); B.page.reload(); check('x=%d reload while people are picked'%x, wait(B,'__MD.G&&__MD.S') and h(B)==hh); settle(B)
            for ph in ('meet','hire'):
                L+=play(A,B,rnd,until=lambda s:s['ph']==ph and (ph=='hire' or s['step']==5),watch=(T,)); k=play(A,B,rnd,limit=1,watch=(T,)); m=n(A); last=A if A.page.locator('.turnbar [data-act=undo]').count() else B; oth=B if last is A else A; h0=h(A)
                tap(last,'.turnbar [data-act=undo]'); tap(last,'#layer [data-act=vote]'); last.page.wait_for_timeout(700); check('x=%d take-back while in %s'%(x,ph), same((A,B,T),t=6) and n(A)>m and h(A)!=h0, [n(p) for p in (A,B,T)])
        seen=set(); L=play(A,B,rnd,until=lambda s:s['age']==2 and s['left']==12,watch=(T,),seen=seen,snap='o%d'%x)
        # take back, asked for and agreed
        m=n(A); last=A if A.page.locator('.turnbar [data-act=undo]').count() else B; oth=B if last is A else A
        code=A.ev('__MD.G.moves[__MD.G.moves.length-1]'); last.page.wait_for_timeout(1500 if A.ev('__MD.S.phase')=='over' else 0); print('ended early:',A.ev('__MD.S.winner'),'age',A.ev('__MD.S.age')) if A.ev('__MD.S.phase')=='over' else None; [last.page.locator(q).count() and tap(last,q) for q in ('#layer [data-act=closeover]','#layer .sheet [data-act=close]','#layer [data-act=peek]')]; tap(last,'.turnbar [data-act=undo]'); tap(last,'#layer [data-act=vote]'); last.page.wait_for_timeout(700)
        print('take back after',code,'moves',[n(p) for p in (A,B,T)])
        check('x=%d take-back: all three devices in step'%x, same((A,B,T),t=6) and n(A)>m, [n(p) for p in (A,B,T)])
        # reload of both phones
        hh=h(A); A.page.reload(); B.page.reload(); check('x=%d after a reload both have the same state'%x, wait(A,'__MD.G&&__MD.S') and wait(B,'__MD.G&&__MD.S') and h(A)==hh and h(B)==hh and A.ev('__MD.S.x')==x)
        for p in (A,B): settle(p)
        # a third phone joins mid-game and is asked who it is
        C=e2e.new_phone(b,'Cy'); e2e.join_code(C,gid); ok=wait(C,'document.querySelector("[data-act=seatpick]")',10); C.click('[data-act=seatpick][data-s=%s]'%B.ev('__MD.G.mySeat')); check('x=%d joining mid-game: same state'%x, ok and wait(C,'__MD.S&&__MD.G.moves.length===%d'%n(A)) and h(C)==h(A) and C.ev('__MD.G.x')==x)
        settle(C); L+=play(A,B,rnd,until=lambda s:s['age']==3 and s['left']==14,watch=(T,C),seen=seen,snap='o%d'%x); C.close()
        L+=play(A,B,rnd,watch=(T,),seen=seen,snap='o%d'%x)
        w=A.ev('__MD.S.winner'); print('x',x,'ended',w,'moves',n(A),'seen',sorted(seen)); check('x=%d played to the end, all in step'%x, A.ev('__MD.S.phase')=='over' and same((A,B,T)))
        check('x=%d nothing hidden was on the wrong screen'%x, not L, L[:6]); A.page.wait_for_timeout(1500); shot(A,'o%d-over'%x); shot(T,'o%d-over-table'%x)
        A.click('#layer [data-act=rematch]'); g2=A.ev('__MD.G.gid'); B.page.wait_for_timeout(500); wait(B,'document.querySelector("[data-act=invjoin]")',8); B.ev("(document.querySelector('[data-act=invjoin]')||{click(){}}).click()")
        check('x=%d rematch keeps the add-ons'%x, g2!=gid and wait(B,'__MD.G.gid===%r&&__MD.G.mySeat&&__MD.G.x===%d&&__MD.S.x===%d'%(g2,x,x),10) and A.ev('__MD.S.x')==x and wait(T,'__MD.G.gid===%r&&__MD.G.x===%d'%(g2,x),10))
        for p in (A,B,T): settle(p)
        play(A,B,rnd,limit=14,watch=(T,)); check('x=%d and plays on in step'%x, same((A,B,T)))
        check('x=%d every move is drawn on every device'%x, not undrawn, undrawn[:3]); check('x=%d and arrives at once'%x, not slow, slow[:5]); undrawn.clear(); slow.clear()
        e2e.no_errors('x=%d'%x,A,B,T); [p.close() for p in (A,B,T)]

txt=lambda p: p.page.locator('#app').inner_text()+p.page.locator('#layer').inner_text()
def t_wire(b):
    OLD='http://127.0.0.1:%d/old/'%e2e.SITE_PORT; rnd=random.Random(7)
    # 1. an old copy types the code of a game with add-ons: it must never join, and never disturb the game
    A,B,gid=pair(b,7); O=e2e.new_phone(b,'Old',OLD); e2e.join_code(O,gid); O.page.wait_for_timeout(2500)
    check('old copy: doesn’t join a game with add-ons', not A.ev('__MD.G.joined') and not O.ev('!!(window.__MD&&__MD.S&&__MD.G&&__MD.G.mySeat)'), [A.ev('__MD.G.joined'),txt(O)[:200]]); shot(O,'w-old-copy')
    e2e.join_code(B,gid); check('old copy: a new one still can', wait(B,'__MD.G&&__MD.G.mySeat==="B"') and wait(A,'__MD.G.joined')); [settle(p) for p in (A,B)]; O.close()
    # 2. moves that come before the invite: the joiner has worked them out without add-ons
    play(A,B,rnd,limit=26); C=e2e.new_phone(b,'Cy'); msgs=[m['message'] for m in RELAY.msgs[[k for k in RELAY.msgs if gid in k][0]]]
    lines=[l for m in msgs for l in m.split('\n')]; N=[l for l in lines if l[0]=='N'][0]; M=[l for l in lines if l[0] in 'MB=']; print('wire',N,M[:4])
    C.ev("""()=>{ const M=__MD; const g=M.games['zzzzz']; }""")
    C.click('[data-act=joinnet]'); C.page.fill('#jcode',gid)
    C.ev("()=>{ __MD.NET.pause&&0; }"); e2e.RELAY.go_down(); C.click('[data-act=joingo]'); C.page.wait_for_timeout(300)
    C.ev("([M,N])=>{ for(const m of M) __MD.onText(m,'internet'); window.__pre=[__MD.G.x||0,__MD.G.moves.length]; __MD.onText(N,'internet'); }",[M,N]); C.page.wait_for_timeout(400)
    print('before the invite',C.ev('window.__pre'),'after',C.ev('[__MD.G.x,__MD.G.moves.length,__MD.G.mySeat,__MD.G.warn||null]')); check('moves before the invite: worked out again', C.ev('__MD.G.x')==7 and n(C)==n(A) and h(C)==h(A), [n(C),n(A),h(C),h(A)])
    e2e.RELAY.come_up(); C.close(); A.page.wait_for_timeout(1500); [p.errors.clear() for p in (A,B)]
    # 3. alert link: other phone of Bo opens it
    u=A.ev("location.origin+location.pathname")+"?g=%s&s=B&h=C&a=Ann&b=Bo&x=7"%gid; D=e2e.new_phone(b,'Dee',u); check('alert link with add-ons', wait(D,'__MD.G&&__MD.S&&__MD.G.x===7&&__MD.G.mySeat==="B"&&__MD.G.moves.length===%d'%n(A)) and h(D)==h(A), D.ev('__MD.G&&[__MD.G.x,__MD.G.mySeat,__MD.G.moves.length]')); D.close()
    u2=u.replace('x=7','x=64'); D=e2e.new_phone(b,'Dee',u2); D.page.wait_for_timeout(500); check('alert link from a newer copy: Update needed','Update needed' in txt(D),txt(D)[:200]); D.close()
    # real alert: Bo away, Ann moves
    A.ev("__MD.prefs.alerts=true"); B.ev("__MD.prefs.alerts=true"); 
    # 4. a newer invite by code, toast, table, seat picker
    ng='q%04d'%rnd.randrange(10000); RELAY_T=[k for k in RELAY.msgs if gid in k][0]; topic='marvels-'+ng+'-'+A.ev("g=>__MD.P.shortHash(g)",ng); assert RELAY_T=='marvels-'+gid+'-'+A.ev("g=>__MD.P.shortHash(g)",gid) 
    RELAY.add(topic,'N%szCNew'%ng)
    for how in ('code','table'):
        D=e2e.new_phone(b,'Dee'); D.click('[data-act=joinnet]' if how=='code' else '[data-act=astable]'); D.page.fill('#jcode',ng); posts=len(RELAY.msgs[topic]); D.click('[data-act=joingo]'); D.page.wait_for_timeout(1500)
        t=txt(D); check('newer invite by %s: Update needed'%how,'Update needed' in t,t[:300]); sent=[m['message'] for m in RELAY.msgs[topic][posts:]]; check('newer invite by %s: sends no J or moves'%how, not any(l[0] in 'JMN' for m in sent for l in m.split('\n')), sent)
        shot(D,'w-newer-'+how); D.page.reload(); D.page.wait_for_timeout(700); print('AFTER RELOAD',txt(D)[:600].replace('\n',' | ')); check('newer invite by %s: still says so after a reload, or is at home'%how,'Update needed' in txt(D) or D.page.locator('[data-act=local]').count()==1); D.page.locator('[data-act=home]').count() and D.click('[data-act=home]'); D.page.wait_for_timeout(300); check('newer invite by %s: Back works'%how, D.page.locator('[data-act=local]').count()==1); e2e.no_errors('newer '+how,D); D.close()
    B.ev("t=>__MD.onText(t,'internet')",'Nq9999zCNew'); 
    if wait(B,'document.querySelector("[data-act=invjoin]")',4): B.click('[data-act=invjoin]'); B.page.wait_for_timeout(600); check('newer invite by toast: Update needed','Update needed' in txt(B),txt(B)[:200])
    else: check('newer invite by toast: shows',False,B.ev('JSON.stringify(__MD.ui.invite||null)'))
    e2e.no_errors('wire',A,B); A.close(); B.close()
    # 5. by sound: every chirp carried over by hand
    A=e2e.new_phone(b,'Ann'); B=e2e.new_phone(b,'Bo'); [p.ev(e2e.SND_MOCK) for p in (A,B)]; setx(A,7); A.click('[data-act=hostsnd]'); B.click('[data-act=joinsnd]'); room=e2e.Room([A,B],0)
    A.ev("()=>{ const g=__MD.G; }"); t=room.until(lambda: bool(B.ev('!!(__MD.G&&__MD.G.mySeat&&__MD.S)')),8)
    if t is None: A.act('resend'); t=room.until(lambda: bool(B.ev('!!(__MD.G&&__MD.G.mySeat&&__MD.S)')),20)
    check('by sound: the guest learns the add-ons', t is not None and B.ev('__MD.G.x')==7, [B.ev('__MD.G&&[__MD.G.x,__MD.G.mySeat]')]); settle(A); settle(B)
    k=0
    while k<22:
        s=A.ev('__MD.E.actor(__MD.S)'); p=[q for q in (A,B) if q.ev('__MD.G.mySeat')==s][0]; m=n(p); go(p,pick(p,rnd)); room.until(lambda: n(A)==m+1 and n(B)==m+1,15); k+=1
        if n(A)!=n(B): break
    check('by sound: 22 moves in step', n(A)==n(B)==22 and h(A)==h(B),[n(A),n(B)]); e2e.no_errors('sound',A,B)
    print('nearby label:', A.ev("(()=>{ return typeof nearDescribe==='function'?nearDescribe(__MD.G.gid):NEARX })()") if False else ''); A.close(); B.close()
    # 6. one phone: nothing hidden before "Show me", and only for that moment
    p=e2e.new_phone(b,'Ann'); setx(p,7); p.click('[data-act=local]'); settle(p); p.ev('__MD.prefs.gate=false'); leaks=[]; shown=0
    SEC="()=>{ const S=__MD.S; const h=document.querySelector('#app').innerHTML+document.querySelector('#layer').innerHTML; return EX.secrets(S,null).filter(x=>h.includes(x.n)).map(x=>x.n); }"
    for k in range(200):
        if p.ev('__MD.S.phase')=='over': break
        l=p.page.evaluate(SEC); p.ev(CLEAR)
        if l: leaks.append((k,l))
        a=pick(p,rnd)
        if a['type'] in ('omen','keep','spring','tuck'):
            for q in ('#layer .sheet [data-act=close]',):
                if p.page.locator(q).count(): tap(p,q)
            if a['type']=='spring': tap(p,'.xco .xq')
            if a['type']=='tuck': tap(p,'#pyr .card[data-i="%d"]'%a['i'])
            tap(p,'#layer [data-act=xlook]'); shown+=1; p.page.wait_for_timeout(60)
            if a['type']!='tuck' or True:
                got=p.page.evaluate(SEC); 
                if not got: leaks.append((k,'the control found nothing after Show me',a['type']))
            if a['type'] in('omen','keep'): go2=a; X='#layer [data-act=xgo][data-m="%s"]'%a['code']; 
            X='#layer [data-act=xgo][data-m="%s"]'%a['code']
            if a['type']=='omen': tap(p,'#layer [data-act=xpk][data-g="%d"]'%a['g']); tap(p,'#layer [data-act=xpk][data-n="%d"]'%a['n'])
            tap(p,X)
        else: go(p,a)
        p.page.wait_for_timeout(30)
    check('one phone: nothing hidden before Show me; the check does see it afterwards (%d times)'%shown, not leaks and shown>4, leaks[:6]); e2e.no_errors('one phone',p); print('ended',p.ev('JSON.stringify(__MD.S.winner)')); p.close()

if __name__ == '__main__':
    with sync_playwright() as pw:
        b = e2e.launch(pw)
        if 'online' in WHAT: t_online(b, XS)
        if 'wire' in WHAT: t_wire(b)
        b.close()
    bad = [r for r in e2e.results if not r[1]]
    print('ADD-ON PHONES', 'PASSED' if not bad else 'FAILED', len(e2e.results), 'checks', bad); sys.exit(1 if bad else 0)
