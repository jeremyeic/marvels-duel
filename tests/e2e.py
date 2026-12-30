#!/usr/bin/env python3
"""End-to-end tests: Playwright (Python) driving the installed Google Chrome at phone size, one browser context per phone.
tests/mock_relay.py stands in for the game relay (POST + WebSocket) and for ntfy.sh (turn alerts land in RELAY.alerts).

Run:   <venv>/bin/python tests/e2e.py [--only duel_online,grand_online,...] [--shots DIR]
LIVE:  LIVE=https://jeremyeic.github.io/marvels-duel/ <venv>/bin/python tests/e2e.py
       plays the published site through the real game relay (alerts stay mocked; tests that need local files are skipped).
The sound tests: grand_sound_sim runs a simulated room (chirps take time, overlap garbles, some are lost);
grand_sound_air runs a room of 4 phones through the game's own sound code (turn-taking included). It runs in real time, and
on a Mac under heavy load the phones notice a busy room too late and their chirps collide: tests/run_grand_sync.py air
plays the same room in fake time, and is the one to go by then;
grand_sound_real feeds real ggwave chirps to a fake microphone (needs the ggwave script from cdn.jsdelivr.net).
app_delete: Pocket Table's list of games in progress and deleting from it, with stand-ins for the app's bridges.
report: Report a problem (from home, both menus and the Grand lobby) sent to the mock relay, kept while it is down, and in the app.
"""
import json, os, random, struct, subprocess, sys, tempfile, threading, time, shutil
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = None
if '--shots' in sys.argv: SHOTS = sys.argv[sys.argv.index('--shots') + 1]; os.makedirs(SHOTS, exist_ok=True)
ONLY = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
PHONE = {'width': 390, 'height': 844}
results = []

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mock_relay import RELAY, serve_relay

# the last build from before the full rules and the add-ons (a21bddc) is served under /old/ on the same origin: old saves, and
# copies too old for the new games (Pocket Table before build 11 has this one)
OLD = tempfile.mkdtemp(prefix='md-old-')
for ref in ('a21bddc', 'HEAD'):
    r = subprocess.run(['git', '-C', ROOT, 'show', ref + ':index.html'], capture_output=True)
    if r.returncode == 0: open(os.path.join(OLD, 'index.html'), 'wb').write(r.stdout); break
class Site(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def translate_path(self, path):
        if path.startswith('/old/'): return os.path.join(OLD, 'index.html')
        return super().translate_path(path)
def serve(handler, port):
    s = ThreadingHTTPServer(('127.0.0.1', port), handler); s.daemon_threads = True
    threading.Thread(target=s.serve_forever, daemon=True).start(); return s
_site = serve(partial(Site, directory=ROOT), int(os.environ.get('SITE_PORT') or 0)); _relay = serve_relay(int(os.environ.get('RELAY_PORT') or 0))
SITE_PORT, RELAY_PORT = _site.server_address[1], _relay.server_address[1]
LIVE = os.environ.get('LIVE')
URL = LIVE or 'http://127.0.0.1:%d/' % SITE_PORT
INIT = """(() => { const R='http://127.0.0.1:%d'; window.__RELAY=R;
  const of=window.fetch; window.fetch=(u,o)=>of(typeof u==='string'?u.replace('https://ntfy.sh',R):u,o);
  window.__hide=h=>{ Object.defineProperty(document,'visibilityState',{configurable:true,get:()=>h?'hidden':'visible'}); Object.defineProperty(document,'hidden',{configurable:true,get:()=>!!h}); document.dispatchEvent(new Event('visibilitychange')); };
})();""" % RELAY_PORT
if LIVE: INIT = INIT.replace(" window.__RELAY=R;", "").replace("window.fetch=(u,o)=>of(typeof u==='string'?u.replace('https://ntfy.sh',R):u,o);", "")
def _fake_ntfy(route, request):
    if request.method == 'POST':
        try: RELAY.alerts.append(json.loads(request.post_data or '{}'))
        except ValueError: pass
    route.fulfill(status=200, body='{}', headers={'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json'})

class Phone:
    def __init__(self, ctx, name):
        self.ctx = ctx; self.name = name; self.errors = []
        self.page = ctx.pages[0] if ctx.pages else ctx.new_page()
        self.page.on('console', lambda m: m.type == 'error' and self.errors.append(m.text))
        self.page.on('pageerror', lambda e: self.errors.append('pageerror: ' + str(e)))
    def ev(self, js, arg=None): return self.page.evaluate(js, arg) if arg is not None else self.page.evaluate(js)
    def click(self, sel, timeout=5000): self.page.locator(sel).first.click(timeout=timeout)
    def act(self, a, **d):
        """Fire a data-act action as a tap would, without needing the button on screen."""
        self.ev("""([a,d])=>{ const b=document.createElement('button'); b.dataset.act=a; Object.assign(b.dataset,d); document.body.appendChild(b); b.click(); b.remove(); }""", [a, d])
    def shot(self, n):
        if SHOTS: self.page.screenshot(path=os.path.join(SHOTS, n + '.png'))
    def close(self): self.ctx.close()

def launch(pw):
    """BROWSER=webkit plays in WebKit, the engine iPhones use (not the tests by sound, which need Chrome)."""
    import glob
    wk = pw.webkit.executable_path; wk = wk if os.path.exists(wk) else (sorted(glob.glob(os.path.expanduser('~/Library/Caches/ms-playwright/webkit-*/pw_run.sh'))) or [None])[-1]   # (any copy on this Mac)
    return pw.webkit.launch(executable_path=wk) if os.environ.get('BROWSER') == 'webkit' else pw.chromium.launch(channel='chrome', headless=True)
def new_phone(browser, name, url=None):
    ctx = browser.new_context(viewport=PHONE, device_scale_factor=2, service_workers='block')
    ctx.add_init_script(INIT)
    if LIVE: ctx.route('https://ntfy.sh/**', _fake_ntfy); ctx.route('https://game-relay.jeremyeichhorn.workers.dev/alert', _fake_ntfy)
    ph = Phone(ctx, name); ph.page.goto(url or URL)
    if ph.page.locator('#myname').count(): ph.page.fill('#myname', name)
    return ph

def check(name, cond, detail=''):
    results.append((name, bool(cond), detail)); print(('PASS ' if cond else 'FAIL ') + name + ((' :: ' + str(detail)) if detail and not cond else ''))
    return cond
def no_errors(name, *phones):
    errs = [p.name + ': ' + e for p in phones for e in p.errors]
    check(name + ': no console errors', not errs, errs[:5])
def wait(ph, js, timeout=15):
    try: ph.page.wait_for_function(js, timeout=timeout * 1000); return True
    except Exception: return False

# ---------------- duel ----------------
DUEL_MOVE = """(()=>{ const S=__MD.S, E=__MD.E; if(!S||!__MD.canAct()) return 'wait'; const a=E.actor(S);
  if(S.phase==='draft'){ __MD.act({type:'draft',w:E.draftOptions(S)[0]}); return 'd'; }
  if(S.phase==='play'){ const L=E.accessibleList(S); const i=L[Math.floor(Math.random()*L.length)]; const q=E.cardQuote(S,a,S.slots[i].c); __MD.act(q.ok&&Math.random()<0.8?{type:'build',i}:{type:'discard',i}); return 'p'; }
  if(S.phase==='choose'){ __MD.act({type:'start',who:a}); return 'c'; }
  if(S.phase==='pending'){ const pd=S.pending[0]; if(pd.k==='token') __MD.act({type:'token',t:S.board[0]}); else if(pd.k==='library') __MD.act({type:'token',t:pd.opts[0]}); else __MD.act({type:'skip'}); return 'k'; }
  return 'over'; })()"""
dmoves = lambda ph: ph.ev('__MD.G ? __MD.G.moves.length : -1')
dhash = lambda ph: ph.ev('__MD.S ? __MD.P.stateHash(__MD.S) : null')
def join_code(ph, gid):
    ph.click('[data-act=joinnet]'); ph.page.fill('#jcode', gid); ph.click('[data-act=joingo]')

def t_duel_online(browser):
    A = new_phone(browser, 'Ann'); B = new_phone(browser, 'Bo')
    A.click('[data-act=hostnet]'); gid = A.ev('__MD.G.gid')
    join_code(B, gid)
    check('duel: guest joins by code', wait(B, '__MD.G && __MD.G.mySeat==="B"'))
    check('duel: host learns the guest', wait(A, '__MD.G.joined') and A.ev('__MD.G.names.B') == 'Bo')
    for _ in range(40):
        for ph in (A, B): ph.ev(DUEL_MOVE)
        time.sleep(0.2)
    time.sleep(1.5)
    check('duel: both phones in step', dmoves(A) == dmoves(B) and dmoves(A) > 30 and dhash(A) == dhash(B), (dmoves(A), dmoves(B)))
    C = new_phone(browser, 'Cy'); join_code(C, gid)
    ok = C.page.locator('[data-act=seatpick]').first.is_visible() if wait(C, 'document.querySelector("[data-act=seatpick]")') else False
    check('duel: a third phone that types the code is asked which player it is', ok)
    C.click('[data-act=seatpick][data-s=B]'); time.sleep(1.5)
    check('duel: it catches up as that player', C.ev('__MD.G.mySeat') == 'B' and dhash(C) == dhash(A), (dhash(C), dhash(A)))
    B.close()
    for _ in range(8):
        for ph in (A, C): ph.ev(DUEL_MOVE)
        time.sleep(0.3)
    time.sleep(1.5)
    check('duel: keeps playing in step after the take-over', dmoves(A) == dmoves(C) and dhash(A) == dhash(C) and not A.ev('__MD.G.warn'), (dmoves(A), dmoves(C)))
    no_errors('duel online', A, C); A.close(); C.close()

def t_old_save(browser):
    """A game saved by the live build opens in this build with the same state and plays on."""
    old = new_phone(browser, 'Ann', 'http://127.0.0.1:%d/old/' % SITE_PORT)
    old.click('[data-act=local]')
    old.ev('Object.assign(window.__MD, {act, canAct, E})')     # the live build's own functions, for the move picker
    for _ in range(30): old.ev(DUEL_MOVE); time.sleep(0.05)
    gid, n0, h0 = old.ev('__MD.G.gid'), old.ev('__MD.G.moves.length'), old.ev('__MD.P.stateHash(__MD.S)')
    old.ev('saveStore()')
    page = old.ctx.new_page(); old.page.close(); old.page = page
    page.on('pageerror', lambda e: old.errors.append('pageerror: ' + str(e)))
    page.goto(URL)
    ok = wait(old, '__MD.G && __MD.G.gid===%r' % gid, 8) or (old.ev('!!__MD.games[%r]' % gid) and (old.ev('__MD.openGame(%r)' % gid) or True))
    check('old save: the live build\u2019s game is still listed', old.ev('!!__MD.games[%r]' % gid), gid)
    time.sleep(0.3)
    check('old save: it opens with the same state', old.ev('__MD.G && __MD.G.moves.length') == n0 and dhash(old) == h0, (n0, h0, dmoves(old), dhash(old)))
    for _ in range(6): old.ev(DUEL_MOVE); time.sleep(0.05)
    check('old save: and plays on', dmoves(old) > n0, (n0, dmoves(old)))
    # the same for a Grand table (its picks were saved without the state each was made on)
    page.goto('http://127.0.0.1:%d/old/' % SITE_PORT); time.sleep(0.5)
    if old.ev('!__MD.ui.home'): old.ev("(()=>{ const b=document.createElement('button'); b.dataset.act='home'; document.body.appendChild(b); b.click(); b.remove(); })()")
    old.click('[data-act=gtsetup]'); old.click('[data-act=gtgo]'); time.sleep(0.3)
    play = "(()=>{ const M=__MD, S=M.S, s=M.EG.waiting(S)[0]; if(!s) return; const m=Object.assign({}, M.EG.botMove(S,s)); M.gAct(m,s); })()"
    for _ in range(9): old.ev(play); time.sleep(0.05)
    g2, i0 = old.ev('__MD.G.gid'), ginfo(old)
    page.goto(URL); time.sleep(0.6)
    if old.ev('!(__MD.G && __MD.G.gid===%r)' % g2): old.ev('__MD.openGame(%r)' % g2)
    check('old save: a Grand table opens with the same picks and state', ginfo(old) and ginfo(old)['hash'] == i0['hash'] and ginfo(old)['moves'] == i0['moves'] and i0['moves'] >= 9, (i0, ginfo(old)))
    for _ in range(4): old.ev(play); time.sleep(0.05)
    check('old save: and plays on', ginfo(old)['moves'] > i0['moves'] and not ginfo(old)['warn'], ginfo(old))
    no_errors('old save', old); old.close()

# ---------------- grand table ----------------
GPLAY = """(()=>{ const M=__MD, G=M.G, S=M.S, EG=M.EG; if(!G||G.kind!=='g'||!S) return 'nos'; if(S.phase==='over') return 'over';
  const s=G.mySeat; if(!s||!EG.waiting(S).includes(s)) return 'wait';
  const L=EG.legal(S,s); const b=L.filter(m=>m.act==='b'||m.act==='w'); const pool=b.length&&Math.random()<0.8?b:L;
  const m=Object.assign({},pool[Math.floor(Math.random()*pool.length)]); delete m.q; M.gAct(m,s); return 'did'; })()"""
GINFO = """(()=>{ const M=__MD, G=M.G, S=M.S; if(!G||G.kind!=='g') return null; const c=Object.values(G.moves||{}).reduce((a,l)=>a+l.length,0);
  return {seat:G.mySeat, n:G.n, moves:c, phase:S&&S.phase, age:S&&S.age, round:S&&S.round, hash:S?M.EG.stateHash(S):null, warn:G.warn||null}; })()"""
ginfo = lambda ph: ph.ev(GINFO)
def same(phones):
    I = [ginfo(p) for p in phones]
    return all(I) and len(set((i['hash'], i['moves']) for i in I)) == 1, I

SHORT = {'rules': 1, 'x': 0, 'side': 'r'}
def set_opts(ph, o): ph.ev("o=>localStorage.setItem('marvels.gopts', JSON.stringify(o))", o)     # what this device set up last
def grand_table(browser, names=('Ann', 'Bo', 'Cy'), bots=1, alerts=(), opts=SHORT):
    phones = [new_phone(browser, n) for n in names]; set_opts(phones[0], opts)
    for i, ph in enumerate(phones):
        if i in alerts: ph.ev('__MD.prefs.alerts=true')
    H = phones[0]; H.click('[data-act=glhost]'); wait(H, '__MD.G && __MD.G.kind==="g"', 5)
    gid = H.ev('__MD.G.gid')
    for ph in phones[1:]: join_code(ph, gid)
    ok = all(wait(ph, '__MD.G && __MD.G.kind==="g" && !!__MD.G.mySeat') for ph in phones[1:])
    check('grand: guests get seats in the lobby', ok, [ph.ev('__MD.G && __MD.G.mySeat') for ph in phones])
    for _ in range(bots): H.click('[data-act=glbot]'); time.sleep(0.2)
    H.shot('grand-lobby-host'); phones[1].shot('grand-lobby-guest')
    H.click('[data-act=glstart]')
    ok = all(wait(ph, '!!(__MD.S && __MD.G.started)') for ph in phones)
    check('grand: every phone starts the table', ok and same(phones)[0], same(phones)[1])
    return phones, gid

def t_grand_online(browser):
    phones, gid = grand_table(browser)
    A, B, C = phones; D = None; W = None
    t0 = time.time()
    while time.time() - t0 < 120:
        for ph in phones: ph.ev(GPLAY)
        time.sleep(0.12)
        if D is None and (ginfo(A) or {}).get('moves', 0) >= 15:
            D = new_phone(browser, 'Cy'); join_code(D, gid)
            check('grand: a phone that types the code mid-game is asked which player it is', wait(D, '__MD.ui.sheet && __MD.ui.sheet.k==="glseat"'))
            sc = C.ev('__MD.G.mySeat'); C.close(); phones = [A, B]       # the old phone goes away; D takes over its seat
            time.sleep(0.8); D.shot('grand-seat-sheet'); D.click('[data-act=glpick][data-s="%s"]' % sc)
            time.sleep(1.5)
            check('grand: it takes over the seat and catches up', D.ev('__MD.G.mySeat') == sc and ginfo(D)['hash'] == ginfo(A)['hash'], (sc, ginfo(D), ginfo(A)))
            phones = [A, B, D]
        if all((ginfo(p) or {}).get('phase') == 'over' for p in phones): break
    time.sleep(1.5)
    ok, I = same(phones)
    check('grand: the whole game plays out in step on every phone', ok and I[0]['phase'] == 'over', I)
    check('grand: no phone warns of a mismatch', not any(i['warn'] for i in I), I)
    W = new_phone(browser, 'Wes'); join_code(W, gid)
    if wait(W, '__MD.ui.sheet && __MD.ui.sheet.k==="glseat"'): time.sleep(0.5); W.click('[data-act=glpick][data-s=""]')
    time.sleep(1.5)
    check('grand: a watcher sees the same finished game', ginfo(W) and ginfo(W)['hash'] == I[0]['hash'] and ginfo(W)['seat'] is None, ginfo(W))
    A.shot('grand-over')
    W.close()
    # the real controls: close the scores, the header pill opens Connection; Resend; internet off and on
    if A.page.locator('#layer [data-act=gtwarok]').count():
        check('grand: the last war shows before the scores', 'final scores' in A.page.inner_text('#layer [data-act=gtwarok]'))
        A.click('#layer [data-act=gtwarok]'); time.sleep(0.4)
    check('grand: then the scores', A.page.locator('#layer .gx-sc').count() > 0)
    A.click('#layer [data-act=gtoverclose]'); time.sleep(0.5)
    try: A.click('#app .sync[data-act=link]', timeout=3000)
    except Exception:
        A.page.screenshot(path=os.path.join(SHOTS or tempfile.gettempdir(), 'pill-blocked.png'))
        print('BLOCKER', A.ev('(()=>{ const b=document.querySelector("#app .sync").getBoundingClientRect(); const e=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2); return e.outerHTML.slice(0,300)+" | layer: "+document.getElementById("layer").innerHTML.slice(0,300); })()'))
        raise
    time.sleep(0.3)
    check('grand controls: the header pill opens Connection with the game check', A.page.locator('#gshash').count() and A.page.inner_text('#gshash') == I[0]['hash'])
    n0 = RELAY.posts; A.click('#layer [data-act=glresend]'); time.sleep(0.8)
    check('grand controls: Resend everything posts to the relay', RELAY.posts > n0 or LIVE)
    A.click('#layer [data-act=glnet]'); time.sleep(0.3)
    check('grand controls: internet off shows on the pill', 'Not linked' in A.page.inner_text('#app .sync') or 'off' in A.page.inner_text('#app .sync').lower(), A.page.inner_text('#app .sync'))
    A.click('#layer [data-act=glnet]')
    check('grand controls: and back on reconnects', wait(A, '__MD.NET.status==="online"', 8) and wait(A, 'document.querySelector("#app .sync").textContent.includes("Online")', 5), A.page.inner_text('#app .sync'))
    A.click('#layer .scrim [data-act=close]')
    # online rematch: the host opens a new table; the others get a "Join it" toast on the old one
    A.click('#app [data-act=gtmenu]'); A.click('#layer [data-act=gtrematch]'); A.click('#layer [data-act=confirmok]')
    wait(A, '__MD.G && __MD.G.gid!==%r && __MD.G.kind==="g"' % gid, 5); gid2 = A.ev('__MD.G.gid')
    ok = True
    for p in (B, D):
        ok = wait(p, 'document.querySelector("[data-act=glinv]")', 15) and ok
        if ok:
            time.sleep(0.4)
            check('grand rematch: the invite sits on top of the scores and war screens (%s)' % p.name, p.ev('(()=>{ const b=document.querySelector("[data-act=glinv]"), r=b.getBoundingClientRect(); return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===b; })()'))
            p.click('[data-act=glinv]')
    ok = ok and all(wait(p, '__MD.G && __MD.G.gid===%r && !!__MD.G.mySeat' % gid2) for p in (B, D))
    check('grand rematch: the others join the new table from the toast', ok, [p.ev('__MD.G && [__MD.G.gid, __MD.G.mySeat]') for p in (B, D)])
    seated = wait(A, 'Object.keys(__MD.G.roster||{}).length>=4', 10)
    check('grand rematch: the host sees everyone seated', seated, (A.ev('JSON.stringify(__MD.G.roster)'), [p.ev('JSON.stringify([__MD.G.gid,__MD.G.mySeat,__MD.G.tag,__MD.G.me,__MD.G.roster])') for p in (B, D)]))
    A.click('[data-act=glstart]')
    ok = all(wait(p, '!!(__MD.S && __MD.G.started && __MD.G.gid===%r)' % gid2) for p in (A, B, D))
    check('grand rematch: it starts on every phone with the computer player kept', ok and same([A, B, D])[0] and A.ev('__MD.G.n') == 4 and A.ev('Object.keys(__MD.G.bots).length') == 1, same([A, B, D])[1])
    # home list: reopen and delete the first table
    A.click('#app [data-act=gtmenu]'); A.click('#layer [data-act=home]'); time.sleep(0.3)
    check('grand home: both tables are listed', A.page.locator('[data-act=gopen][data-g="%s"]' % gid).count() and A.page.locator('[data-act=gopen][data-g="%s"]' % gid2).count())
    A.click('[data-act=gopen][data-g="%s"]' % gid); time.sleep(0.5)
    check('grand home: the finished table reopens as it was', ginfo(A) and ginfo(A)['hash'] == I[0]['hash'], ginfo(A))
    A.click('#app [data-act=gtmenu]'); A.click('#layer [data-act=home]'); time.sleep(0.3)
    A.click('[data-act=gdel][data-g="%s"]' % gid); A.click('#layer [data-act=confirmok]'); time.sleep(0.3)
    check('grand home: and can be deleted', not A.ev('!!__MD.games[%r]' % gid) and not A.page.locator('[data-act=gopen][data-g="%s"]' % gid).count())
    no_errors('grand online', *phones)
    for p in phones: p.close()

def t_grand_alerts(browser):
    phones, gid = grand_table(browser, alerts=(0, 1, 2), bots=0)
    A, B, C = phones
    time.sleep(1)
    check('grand alerts: every phone learned the others\u2019 alert ids', all(len(p.ev('__MD.G.alertIds||{}')) == 2 for p in phones), [p.ev('__MD.G.alertIds') for p in phones])
    C.ev('__hide(true)'); time.sleep(1)
    n0 = len(RELAY.alerts)
    A.ev(GPLAY); time.sleep(0.6); B.ev(GPLAY); time.sleep(1.2)
    new = RELAY.alerts[n0:]
    sc = C.ev('__MD.G.mySeat')
    check('grand alerts: the last player still choosing gets one alert while away', len(new) == 1 and 'k=g' in new[0].get('click', '') and ('s=' + sc) in new[0].get('click', ''), (sc, new))
    C.ev('__hide(false)'); time.sleep(1)
    C.ev(GPLAY); time.sleep(1); n1 = len(RELAY.alerts)
    A.ev(GPLAY); time.sleep(0.6); C.ev(GPLAY); time.sleep(1.2)
    new = RELAY.alerts[n1:]
    check('grand alerts: no alert for a player who is looking at the game', len(new) == 0, new)
    no_errors('grand alerts', *phones)
    for p in phones: p.close()

def t_grand_onephone(browser, n=5, humans=3):
    """A one-phone table set up and played to the end through the screens: pass-the-phone gate, card sheet, war, choices."""
    ph = new_phone(browser, 'Ann'); set_opts(ph, SHORT); rng = random.Random(11); L = ph.page.locator      # (the first rules; the full ones: t_full_*)
    ph.click('[data-act=gtsetup]'); ph.click('[data-act=gtn][data-n="%d"]' % n)
    for i in range(1, humans): ph.click('[data-act=gttog][data-i="%d"]' % i); ph.page.fill('[data-gtname="%d"]' % i, ['', 'Bo', 'Cy', 'Di'][i])
    ph.shot('grand-setup'); ph.click('[data-act=gtgo]'); time.sleep(0.4)
    check('grand one phone: the table starts with %d players, %d of them people' % (n, humans),
          ph.ev('__MD.G.kind==="g" && __MD.G.n') == n and ph.ev('Object.keys(__MD.G.bots).length') == n - humans)
    last, stuck, steps, wars, picks = None, 0, 0, 0, 0
    while steps < 700:
        steps += 1
        st = ph.ev("(()=>{const S=__MD.S; return S? [S.age,S.round,S.phase,S.v,document.getElementById('layer').innerHTML.length] : null })()")
        stuck = stuck + 1 if st == last else 0; last = st
        if stuck > 5: ph.shot('grand-stuck'); break
        if L('#layer [data-act=gtwarok]').count(): wars += 1; ph.shot('grand-war-%d' % wars); L('#layer [data-act=gtwarok]').click(); continue
        if L('#layer .gx-sc').count(): time.sleep(2); ph.shot('grand-scores'); break
        if L('#layer .scrim [data-act=close]').count() and not L('#layer [data-act=gtdo]').count(): L('#layer .scrim [data-act=close]').first.click(); continue
        if L('#layer [data-act=gtgate]').count(): L('#layer [data-act=gtgate]').click(); continue
        if L('#layer [data-act=gtpickt]').count(): L('#layer [data-act=gtpickt]').first.click(); continue
        if L('#layer [data-act=gtcsel]').count(): L('#layer [data-act=gtcsel]').first.click(); L('#layer [data-act=gtmaus]').first.click(); continue
        if L('#layer [data-act=gtskip]').count(): L('#layer [data-act=gtskip]').click(); continue
        if L('#layer [data-act=gtrecapok]').count(): L('#layer [data-act=gtrecapok]').click(); continue
        if L('#layer [data-act=gtunpeek]').count(): L('#layer [data-act=gtunpeek]').click(); continue
        cards = L('#app .gx-hand [data-act=gtcard]')
        if cards.count() and ph.ev('__MD.S.phase') == 'pick':
            if picks == 3: ph.shot('grand-table')
            cards.nth(rng.randrange(cards.count())).click()
            opts = L('#layer [data-act=gtdo]:not([disabled])'); ms = [opts.nth(j).get_attribute('data-m') for j in range(opts.count())]
            pick = 'b' if 'b' in ms and rng.random() < 0.7 else 'w' if 'w' in ms and rng.random() < 0.6 else 's'
            if pick not in ms: pick = ms[0]
            if picks == 3: ph.shot('grand-card')
            L('#layer [data-act=gtdo][data-m="%s"]' % pick).click(); picks += 1
            continue
        time.sleep(0.2)
    check('grand one phone: plays through to the scores (%d picks, %d wars shown)' % (picks, wars), ph.ev('__MD.S.phase') == 'over' and wars == 3, (steps, ph.ev('[__MD.S.age,__MD.S.round,__MD.S.phase]')))
    h = ph.ev('__MD.EG.stateHash(__MD.S)'); gid = ph.ev('__MD.G.gid')
    ph.page.reload(); time.sleep(0.6)
    check('grand one phone: reopens after a reload with the same game', ph.ev('__MD.G && __MD.G.gid') == gid and ph.ev('__MD.S && __MD.EG.stateHash(__MD.S)') == h)
    no_errors('grand one phone', ph); ph.close()

def t_full_online(browser):
    """The full rules online: the host's choices reach the lobby, a whole table with every add-on stays in step, a phone
    takes over a seat half way, and the table device joins late."""
    H = new_phone(browser, 'Ann'); set_opts(H, {'rules': 2, 'x': 0, 'side': 'r'}); H.click('[data-act=glhost]'); gid = H.ev('__MD.G.gid')
    B = new_phone(browser, 'Bo'); join_code(B, gid); wait(B, '!!__MD.G.mySeat')
    for bit in (1, 2, 4): H.click('.gx-lopts [data-act=gtopt][data-k=x][data-v="%d"]' % bit)
    check('full: the add-ons the host switches on show on a waiting phone', wait(B, '__MD.G.rules===2 && __MD.G.x===7', 8), B.ev('[__MD.G.rules,__MD.G.x,__MD.G.side]'))
    H.shot('full-lobby-host'); B.shot('full-lobby-guest')
    C = new_phone(browser, 'Cy'); join_code(C, gid); wait(C, '!!__MD.G.mySeat')
    H.click('[data-act=glbot]'); H.click('[data-act=glstart]'); phones = [H, B, C]
    ok = all(wait(p, '!!(__MD.S && __MD.G.started)') for p in phones)
    check('full: every phone starts with the same rules', ok and same(phones)[0] and all(p.ev('[__MD.S.rules,__MD.S.x]') == [2, 7] for p in phones), same(phones)[1])
    def play(until, secs=240):
        t0 = time.time()
        while time.time() - t0 < secs:
            for p in phones: p.ev(GPLAY)
            if until(): return True
            time.sleep(0.03)
        return False
    ok = play(lambda: (ginfo(H)['age'] or 0) >= 2 and ginfo(H)['round'] == 3); time.sleep(1.5)
    check('full: in step in Age II', ok and same(phones)[0], same(phones)[1])
    D = new_phone(browser, 'Cy'); join_code(D, gid); wait(D, 'document.querySelector("[data-act=glpick]")')
    sc = C.ev('__MD.G.mySeat'); C.close(); D.click('[data-act=glpick][data-s="%s"]' % sc); time.sleep(1.5); phones[2] = D
    check('full: another phone takes over a seat and has the same table', D.ev('__MD.G.mySeat') == sc and ginfo(D)['hash'] == ginfo(H)['hash'], (ginfo(D), ginfo(H)))
    T = new_phone(browser, 'Tab'); T.click('[data-act=astable]'); T.page.fill('#jcode', gid); T.click('[data-act=joingo]')
    ok = wait(T, '!!(__MD.S && __MD.G.table)', 10); time.sleep(1); T.shot('full-table-device')
    check('full: the table device shows it too', ok and ginfo(T)['hash'] == ginfo(H)['hash'], (ginfo(T), ginfo(H)))
    ok = play(lambda: ginfo(H)['phase'] == 'over'); time.sleep(2)
    check('full: played to the end in step on every device', ok and same(phones + [T])[0] and not any(ginfo(p)['warn'] for p in phones), [ginfo(p) for p in phones + [T]])
    H.shot('full-end'); no_errors('full online', H, B, D, T); [p.close() for p in (H, B, D, T)]

def t_full_old_copy(browser):
    """A phone with the build that is live now types the code of a full-rules table: it must not sit down and deal another
    game. The other way round this build plays along with an old host. And a table from a newer build says so."""
    H = new_phone(browser, 'Ann'); set_opts(H, {'rules': 2, 'x': 3, 'side': 'r'}); H.click('[data-act=glhost]'); gid = H.ev('__MD.G.gid')
    O = new_phone(browser, 'Old', 'http://127.0.0.1:%d/old/' % SITE_PORT)
    if O.ev('typeof __MD.EG.eitherOf') == 'function': print('SKIP: the live build already has the full rules'); H.close(); O.close(); return
    join_code(O, gid); time.sleep(5)
    check('old copy: it gets no seat at a full-rules table', H.ev('Object.keys(__MD.G.roster).length') == 1 and not O.ev('!!(__MD.G && __MD.G.kind==="g" && __MD.G.mySeat)'), (H.ev('JSON.stringify(__MD.G.roster)'), O.ev('__MD.G && [__MD.G.kind,__MD.G.mySeat]')))
    for _ in range(3): H.click('[data-act=glbot]')
    H.click('[data-act=glstart]'); wait(H, '!!__MD.S'); H.ev(GPLAY); time.sleep(3)
    check('old copy: and never starts a game of its own', not O.ev('!!(__MD.G && __MD.G.started)') and not O.errors, (O.ev('__MD.G && __MD.G.started'), O.errors)); O.shot('old-copy')
    O.close(); O = new_phone(browser, 'Old', 'http://127.0.0.1:%d/old/' % SITE_PORT); O.click('[data-act=glhost]'); g2 = O.ev('__MD.G.gid')
    N = new_phone(browser, 'New'); join_code(N, g2); ok = wait(N, '!!(__MD.G && __MD.G.mySeat)'); O.click('[data-act=glbot]'); O.click('[data-act=glstart]')
    ok = ok and wait(N, '!!(__MD.S && __MD.G.started)') and wait(O, '!!__MD.S'); time.sleep(1)
    for _ in range(40): O.ev(GPLAY); N.ev(GPLAY); time.sleep(0.05)
    time.sleep(2); check('old copy: this build plays along at a table an old copy hosts', ok and ginfo(N)['hash'] == ginfo(O)['hash'] and ginfo(N)['moves'] > 20 and not N.ev('__MD.S.rules'), (ginfo(N), ginfo(O)))
    F = new_phone(browser, 'Di'); RELAY.add(F.ev('__MD.NET.topicOf("zzzz9")'), 'Lzzzz9zxFay\nPzzzz9AxFay')      # a host with rules this build has never heard of
    join_code(F, 'zzzz9')
    check('newer copy: the table says Update needed', wait(F, '/Update needed/.test(document.getElementById("app").innerText)', 8), F.ev('document.getElementById("app").innerText.slice(0,200)')); F.shot('full-newer')
    no_errors('old copy', H, N, F); [p.close() for p in (H, O, N, F)]

def t_grand_lobby(browser):
    """Seats in the lobby: someone the host removed, or who left at once, doesn't come back by themselves."""
    H = new_phone(browser, 'Ann'); H.click('[data-act=glhost]'); gid = H.ev('__MD.G.gid')
    roster = lambda: sorted(H.ev('Object.values(__MD.G.roster).map(r=>r.n)'))
    B = new_phone(browser, 'Bo'); join_code(B, gid); wait(B, '!!__MD.G.mySeat')
    D = new_phone(browser, 'Di'); join_code(D, gid); wait(D, '__MD.G && __MD.G.kind==="g"'); D.act('glleave')
    time.sleep(2); check('lobby: a phone that leaves before it has a seat gets none', roster() == ['Ann', 'Bo'], roster())
    H.click('[data-act=glkick][data-s=B]'); check('lobby: a removed phone says so', wait(B, 'document.querySelector("[data-act=glseat]")', 8))
    time.sleep(8.5)                                  # past the time after which a waiting phone asks again
    C = new_phone(browser, 'Cy'); join_code(C, gid); wait(C, '!!__MD.G.mySeat'); time.sleep(2)
    check('lobby: it isn\u2019t seated again when someone else joins', roster() == ['Ann', 'Cy'], roster())
    H.page.reload(); wait(H, '__MD.G && __MD.G.kind==="g"'); time.sleep(3)
    check('lobby: or when the host opens the table again', roster() == ['Ann', 'Cy'], roster())
    B.click('[data-act=glseat]'); check('lobby: but it can ask again', wait(B, '!!__MD.G.mySeat', 8) and roster() == ['Ann', 'Bo', 'Cy'], roster())
    H.act('glleave'); check('lobby: when the host closes the table, the others see it', wait(B, '!__MD.G.mySeat && __MD.G.out', 8) and wait(C, '!__MD.G.mySeat && __MD.G.out', 8))
    no_errors('grand lobby', H, B, C, D); [p.close() for p in (H, B, C, D)]

def t_grand_same_name(browser):
    """A phone whose random tag and name happen to be a seated player's is still asked who it is, and gets a seat of its own in a lobby."""
    phones, gid = grand_table(browser, bots=1); A, B, C = phones; tag = C.ev('__MD.G.tag'); n = '0123456789abcdefghijklmnopqrstuvwxyz'.index(tag)
    same_tag = "n=>{ let first=true; const o=crypto.getRandomValues.bind(crypto); crypto.getRandomValues=a=>{ o(a); if(a.length===1 && first){ first=false; a[0]=n; } return a; }; }"
    D = new_phone(browser, 'Cy'); D.ev(same_tag, n); join_code(D, gid)
    check('same name and tag: a phone that types the code mid-game is asked which player it is', wait(D, '__MD.ui.sheet && __MD.ui.sheet.k==="glseat"', 10) and D.ev('__MD.G.tag') == tag and not D.ev('__MD.G.mySeat'), D.ev('[__MD.G.tag,__MD.G.mySeat]'))
    H = new_phone(browser, 'Ann'); H.click('[data-act=glhost]'); g2 = H.ev('__MD.G.gid'); E1 = new_phone(browser, 'Cy'); join_code(E1, g2); wait(E1, '!!__MD.G.mySeat')
    E2 = new_phone(browser, 'Cy'); E2.ev(same_tag, '0123456789abcdefghijklmnopqrstuvwxyz'.index(E1.ev('__MD.G.tag'))); join_code(E2, g2)
    check('same name and tag: in the lobby each gets a seat of their own', wait(E2, '!!__MD.G.mySeat', 10) and E1.ev('__MD.G.mySeat') != E2.ev('__MD.G.mySeat') and H.ev('Object.keys(__MD.G.roster).length') == 3, H.ev('JSON.stringify(__MD.G.roster)'))
    no_errors('same name', *phones, D, H, E1, E2); [p.close() for p in phones + [D, H, E1, E2]]

def t_grand_rematch_twice(browser):
    """Two players tap Rematch at the same moment: everyone ends up at one new table."""
    phones, gid = grand_table(browser, bots=0); A, B, C = phones
    for p in (A, B): p.ev("setTimeout(()=>{ const b=document.createElement('button'); b.dataset.act='gtrematch'; document.body.appendChild(b); b.click(); b.remove(); document.querySelector('[data-act=confirmok]').click(); },300)")
    ok = wait(A, '__MD.G.gid!==%r' % gid) and wait(B, '__MD.G.gid!==%r' % gid); time.sleep(7)
    g = [p.ev('[__MD.G.gid,__MD.G.role,__MD.G.mySeat]') for p in (A, B)]
    check('grand rematch twice at once: both are at the same new table', ok and g[0][0] == g[1][0] and {g[0][1], g[1][1]} == {'host', 'join'} and all(x[2] for x in g), g)
    no_errors('grand rematch twice', *phones); [p.close() for p in phones]

def t_duel_races(browser):
    """Small races in the duel: a second device for a seat, sheets that are open when a move arrives, two rematches at once."""
    A = new_phone(browser, 'Ann'); B = new_phone(browser, 'Bo')
    A.click('[data-act=hostnet]'); gid = A.ev('__MD.G.gid'); join_code(B, gid); wait(B, '__MD.G && __MD.G.mySeat==="B"')
    for p in (A, B): p.ev("document.querySelectorAll('[data-act=close]').forEach(b=>b.click())"); p.ev("__MD.prefs.coach=false")
    A2 = new_phone(browser, 'Ann2'); join_code(A2, gid); wait(A2, 'document.querySelector("[data-act=seatpick]")'); A2.click('[data-act=seatpick][data-s=A]')
    time.sleep(6.5)                                  # past the quiet time after opening a game
    def until(who, n=60):                            # play until it's this seat's turn in the middle of an age
        for _ in range(n):
            if A.ev('__MD.S.phase==="play" && __MD.S.cur===%r && __MD.S.slots.filter(s=>!s.t).length>2 && __MD.S.hist.length>1' % who): return True
            for p in (A, B): p.ev(DUEL_MOVE)
            time.sleep(0.25)
        return False
    ok = until('A'); wait(A2, '__MD.G.moves.length===%d' % dmoves(A)); time.sleep(0.5)
    A.act('undo'); check('duel: the take-back sheet opens', A.page.locator('#layer [data-act=vote]').count() == 1)
    A.ev("window.__n=0; new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>{ if(/turnflash|recap/.test(n.className||'')) window.__n++; }))).observe(document.body,{childList:true,subtree:true})")
    n = dmoves(A); i = A2.ev('__MD.E.accessibleList(__MD.S)[0]'); A2.ev("i=>__MD.act({type:'discard',i})", i)
    check('duel: a move made on a second device of the same player counts', ok and wait(A, '__MD.G.moves.length===%d' % (n + 1)) and wait(B, '__MD.G.moves.length===%d' % (n + 1)))
    check('duel: it closes the take-back sheet (it would now take back another turn)', A.page.locator('#layer [data-act=vote]').count() == 0)
    check('duel: and doesn\u2019t flash or recap one\u2019s own move', A.ev('window.__n') == 0, A.ev('window.__n'))
    A.act('rules'); time.sleep(0.5); A.ev("(()=>{ const s=document.querySelector('#layer .sheet'); s.querySelectorAll('details')[1].open=true; s.scrollTop=120; })()")
    n = dmoves(A); [(B.ev(DUEL_MOVE), time.sleep(0.4)) for _ in range(4) if dmoves(A) == n]; wait(A, '__MD.G.moves.length>%d' % n)
    st = A.ev("(()=>{ const s=document.querySelector('#layer .sheet'); return s && [s.scrollTop, s.querySelectorAll('details')[1].open, getComputedStyle(s).animationName]; })()")
    check('duel: an open sheet stays put when the other player moves', st and st[0] == 120 and st[1] and st[2] == 'none', st)
    A2.close(); A.ev("document.querySelectorAll('[data-act=close]').forEach(b=>b.click())")
    for p in (A, B): p.ev("setTimeout(()=>{ const b=document.createElement('button'); b.dataset.act='rematch'; document.body.appendChild(b); b.click(); b.remove(); },300)")
    ok = wait(A, '__MD.G.gid!==%r' % gid) and wait(B, '__MD.G.gid!==%r' % gid); time.sleep(7)
    g = [p.ev('[__MD.G.gid,__MD.G.role,__MD.G.mySeat,__MD.G.names]') for p in (A, B)]
    check('duel: both tap Rematch at once and end up in one game, on different sides', ok and g[0][0] == g[1][0] and {g[0][2], g[1][2]} == {'A', 'B'}, g)
    no_errors('duel races', A, B); A.close(); B.close()

def t_duel_table(browser):
    """The table device in the duel: no seat, plays for whoever is to move, takes back only what was played on it."""
    A = new_phone(browser, 'Ann'); B = new_phone(browser, 'Bo'); T = new_phone(browser, 'Tab')
    for p in (A, B): p.ev("__MD.prefs.alerts=true")
    A.click('[data-act=hostnet]'); gid = A.ev('__MD.G.gid')
    def as_table(p, g): p.click('[data-act=astable]'); p.page.fill('#jcode', g); p.click('[data-act=joingo]')
    as_table(T, gid); check('table: it finds the game before the guest is there', wait(T, '__MD.G.table && __MD.G.hostSeat==="A" && __MD.G.names.A==="Ann" && !__MD.G.mySeat'))
    time.sleep(1); check('table: the host still waits for a player', not A.ev('__MD.G.joined'))
    join_code(B, gid); wait(B, '__MD.G && __MD.G.mySeat==="B"'); wait(T, '__MD.G.names.B==="Bo"')
    check('table: the guest gets the seat, and the table learns the name', A.ev('__MD.G.names.B') == 'Bo' and T.ev('__MD.G.names.B') == 'Bo' and not T.ev('__MD.G.mySeat'))
    [p.ev("document.querySelectorAll('[data-act=close]').forEach(b=>b.click())") for p in (A, B, T)]
    in_step = lambda n: all(wait(p, '__MD.G.moves.length===%d' % n, 8) for p in (A, B, T)) and len({dhash(p) for p in (A, B, T)}) == 1
    undo = lambda p: p.page.locator('.turnbar [data-act=undo]').count()
    B.ev('__hide(true)'); time.sleep(1); n0 = len(RELAY.alerts)
    T.ev("document.querySelector('[data-act=dsel]').click(); document.querySelector('[data-act=dpick]').click()")
    check('table: a wonder picked on it counts for the player to move', in_step(1) and A.ev('__MD.S.P.A.won.length') == 1)
    time.sleep(1); new = RELAY.alerts[n0:]; check('table: and the next player gets their turn alert', len(new) == 1 and 's=B' in new[0].get('click', ''), new)
    B.ev('__hide(false)'); check('table: it can take back what was played on it', undo(T) == 1)
    T.click('.turnbar [data-act=undo]'); T.click('#layer [data-act=vote]'); check('table: every device goes back', in_step(2) and A.ev('__MD.S.P.A.won.length') == 0)
    A.ev(DUEL_MOVE); check('table: but not a move from a player\u2019s own phone', in_step(3) and undo(T) == 0 and undo(A) == 1)
    T.click('[data-act=menu]'); check('table: no seat actions in its menu', T.page.locator('#layer [data-act=onephone], #layer [data-act=takeover], #layer [data-act=askrematch]').count() == 0); T.click('#layer [data-act=close]')
    A.act('rematch'); ok = wait(T, 'document.querySelector("[data-act=invjoin]")', 10); T.click('[data-act=invjoin]')
    check('table: it follows a rematch as the table', ok and wait(T, '__MD.G.gid===%r && __MD.G.table && __MD.G.hostSeat && !__MD.G.mySeat' % A.ev('__MD.G.gid')) and not A.ev('__MD.G.joined'))
    g2 = A.ev('__MD.G.gid'); B.ev("document.querySelector('[data-act=invjoin]').click()"); wait(B, '__MD.G.gid===%r && __MD.G.mySeat' % g2)
    for _ in range(400):
        if T.ev('__MD.S.phase==="over"'): break
        for p in (A, B, T): p.ev(DUEL_MOVE)
        time.sleep(0.03)
    T.page.reload(); wait(T, '__MD.G && __MD.S.phase==="over"'); A.act('rematch')     # even just after it was opened
    check('table: once a game is over it goes along to the next one by itself', wait(T, '__MD.G.gid!==%r && __MD.G.table && __MD.G.hostSeat && !__MD.G.mySeat && __MD.S.phase==="draft"' % g2, 10) and T.ev('__MD.G.gid') == A.ev('__MD.G.gid'))
    T.act('home'); time.sleep(0.3); T.act('gopen', g=g2); time.sleep(1.5); check('table: an old finished game that is opened again stays', T.ev('__MD.G.gid') == g2)
    T.act('home'); time.sleep(0.3); join_code(T, gid); check('table: the same device can join as a player later', wait(T, 'document.querySelector("[data-act=seatpick]")', 10)); T.act('joincancel')
    as_table(T, gid); check('table: and be the table again', wait(T, '__MD.G.table && __MD.G.hostSeat && __MD.G.moves.length===3', 10))
    no_errors('duel table', A, B, T); [p.close() for p in (A, B, T)]

# ---- sound, simulated room ----
SND_MOCK = """(()=>{ const M=__MD, SND=M.SND; window.__out=[]; window.__snd={sending:false};
  const def=(k,f)=>Object.defineProperty(SND,k,{get:f,configurable:true});
  def('started',()=>true); def('sending',()=>window.__snd.sending); def('queued',()=>0);
  SND.available=()=>true; SND.start=async()=>true; SND.stop=()=>{}; SND.turns=false;
  SND.send=t=>{ window.__out.push(t); window.__snd.sending=true; setTimeout(()=>window.__snd.sending=false, 400+t.length*30); }; })()"""
class Room:
    """Chirps take 0.4 s + 30 ms a character; two at once garble both; each listener misses one now and then; a phone hears nothing while it chirps."""
    def __init__(self, phones, loss, seed=5):
        self.phones, self.loss, self.rng, self.air, self.sent, self.garbled = phones, loss, random.Random(seed), [], 0, 0
    def tick(self, dt=0.1):
        now = time.time()
        for i, pg in enumerate(self.phones):
            for t in pg.ev('window.__out.splice(0)'):
                garb = False
                for a in self.air:
                    if a[1] > now and a[2] != i: a[4] = True; garb = True
                self.air.append([now, now + (400 + len(t) * 30) / 1000, i, t, garb]); self.sent += 1
        for i, pg in enumerate(self.phones):
            pg.ev('__MD.gSnd.level(%s)' % ('0.3' if any(a[1] > now and a[2] != i for a in self.air) else '0.001'))
        for a in [a for a in self.air if a[1] <= now]:
            self.air.remove(a)
            if a[4]: self.garbled += 1; continue
            for j, pg in enumerate(self.phones):
                if j == a[2] or self.rng.random() < self.loss or pg.ev('window.__snd.sending'): continue
                for l in a[3].split('\n'): pg.ev('(t)=>__MD.onText(t,"sound")', l)
        time.sleep(dt)
    def until(self, cond, secs):
        t0 = time.time()
        while time.time() - t0 < secs:
            self.tick()
            if cond(): return time.time() - t0
        return None

def t_grand_sound_sim(browser, loss=0.1, rounds=4):
    phones = [new_phone(browser, n) for n in ('Ann', 'Bo', 'Cy')]
    for ph in phones: ph.ev(SND_MOCK)
    A, B, C = phones; room = Room(phones, loss)
    A.act('glhostsnd'); wait(A, '__MD.G && __MD.G.kind==="g"', 5)
    B.act('joinsnd'); C.act('joinsnd'); time.sleep(0.3); A.act('glchirp')
    t = room.until(lambda: all(p.ev('!!(__MD.G && __MD.G.kind==="g" && __MD.G.mySeat)') for p in (B, C)), 150)
    check('grand sound: two phones take seats by sound alone', t is not None, [p.ev('__MD.G && __MD.G.mySeat') for p in phones])
    if t is None: return [p.close() for p in phones]
    A.act('glbot'); time.sleep(0.2); A.act('glstart')
    t = room.until(lambda: all(p.ev('!!(__MD.S && __MD.G.started && __MD.G.n===4)') for p in phones), 90)
    check('grand sound: the start reaches every phone', t is not None)
    think = {}
    t0 = time.time(); done = False
    while time.time() - t0 < 360:
        for i, ph in enumerate(phones):                 # each player takes 0-5 s to choose
            st = ph.ev('(()=>{ const G=__MD.G, S=__MD.S; return !!(S && G.mySeat && __MD.EG.waiting(S).includes(G.mySeat)); })()')
            if not st: think.pop(i, None)
            elif i not in think: think[i] = time.time() + random.random() * 5
            elif time.time() >= think[i]: ph.ev(GPLAY); think.pop(i, None)
        room.tick()
        ok, I = same(phones)
        if ok and I[0]['moves'] >= rounds * 3: done = True; break
    el = time.time() - t0
    ok, I = same(phones)
    check('grand sound: %d rounds by sound stay in step (%.0f s, %d chirps, %d garbled, %.0f%% lost)' % (rounds, el, room.sent, room.garbled, loss * 100), done and ok, I)
    no_errors('grand sound', *phones)
    for p in phones: p.close()

# ---- sound, simulated room through the game's own sound code (window.__AIR) ----
# The page's SND uses window.__AIR when it exists, so its turn-taking runs for real. A chirp lasts about as long as a
# real ultrasonic one; a phone hears it only if its microphone was open the whole time and nothing else was chirping at
# any moment of it (a collision loses both; 'missed' when every other phone had its microphone closed to chirp itself,
# a near-collision). While a chirp is in the air every listening phone is told the air is busy
# (its real microphone would pick up the high-pitched energy).
AIR_INIT = r"""
window.__AIR = { _h:null, attach(h){ this._h = h; setInterval(() => window.__airBusy().then(b => { if (b) h.busy(); }), 50); }, mic(on){ window.__airMic(!!on); },
  tx(text){ return window.__airTx(text).then(ms => new Promise(r => setTimeout(r, ms))); },
  deliver(t){ this._h && this._h.hear(t); } };
"""
class Air:
    def __init__(self): self.reset()
    def reset(self): self.mics = {}; self.txs = []; self.ids = {}; self.log = []
    def pid(self, page): return self.ids.setdefault(page, len(self.ids))
    def mic(self, source, on): self.mics.setdefault(self.pid(source['page']), []).append((time.time(), on))
    def tx(self, source, text):
        # the sound starts after the chirp's silent lead-in (0.25 s) and the player's start-up (up to 0.15 s)
        lead, dur = 0.25 + random.random() * 0.15, 0.6 + 0.055 * len(text)    # ultrasonic-fast: about 1.4 s for a seat request
        s = time.time() + lead
        self.txs.append({'src': self.pid(source['page']), 'text': text, 's': s, 'e': s + dur, 'done': False})
        return int((lead + dur) * 1000)
    def busy(self, source):
        pid, now = self.pid(source['page']), time.time()
        return any(t['s'] <= now < t['e'] and t['src'] != pid for t in self.txs)
    def open_throughout(self, pid, s, e):
        state = False
        for t, on in self.mics.get(pid, []):
            if t <= s: state = on
            elif t <= e and not on: return False
        return state
    def step(self, pages):
        now = time.time(); byid = {self.ids[p]: p for p in pages if p in self.ids and not p.is_closed()}
        for t in self.txs:
            if t['done'] or now < t['e'] + 0.05: continue
            t['done'] = True
            hit = any(o is not t and o['s'] < t['e'] and o['e'] > t['s'] for o in self.txs)
            heard = []
            for pid, pg in byid.items():
                if pid == t['src'] or hit or not self.open_throughout(pid, t['s'], t['e']): continue
                try: pg.evaluate('t => window.__AIR.deliver(t)', t['text']); heard.append(pid)
                except Exception: pass
            self.log.append((t['src'], t['text'][:1], 'collision' if hit else heard or 'missed'))
    def collisions(self): return sum(1 for l in self.log if l[2] in ('collision', 'missed'))
AIR = Air()
def air_phone(browser, name):
    ctx = browser.new_context(viewport=PHONE, device_scale_factor=2, service_workers='block')
    ctx.add_init_script(INIT)
    ctx.expose_binding('__airMic', AIR.mic); ctx.expose_binding('__airTx', AIR.tx); ctx.expose_binding('__airBusy', AIR.busy); ctx.add_init_script(AIR_INIT)
    ph = Phone(ctx, name); ph.page.goto(URL)
    if ph.page.locator('#myname').count(): ph.page.fill('#myname', name)
    return ph
def air_until(phones, cond, secs, each=None):
    t0 = time.time()
    while time.time() - t0 < secs:
        phones[0].page.wait_for_timeout(100); AIR.step([p.page for p in phones])
        if each: each()
        if cond(): return round(time.time() - t0, 1)
    return None

def t_grand_sound_air(browser, rounds=2, names=('Bo', 'Cy', 'Di'), bots=0):
    """Phones listen (Join by sound), then the host opens a grand table and chirps the invite: they all hear it at
    once and must take turns to ask for seats. Then the table (with any computer players) starts and plays by sound."""
    AIR.reset()
    joiners = [air_phone(browser, n) for n in names]
    for p in joiners: p.act('joinsnd'); wait(p, '__MD.SND.started', 5)
    H = air_phone(browser, 'Ann'); H.act('glhostsnd'); wait(H, '__MD.G && __MD.G.kind==="g" && __MD.SND.started', 5); H.act('glchirp')
    phones = [H] + joiners
    seated = lambda: [p.ev('__MD.G && __MD.G.kind==="g" ? __MD.G.mySeat : null') for p in joiners]
    t = air_until(phones, lambda: all(seated()), 150)
    check('grand air: %d phones that heard the invite together all get seats within 2 minutes (%s s, %d chirps, %d collisions)' % (len(joiners), t, len(AIR.log), AIR.collisions()),
          t is not None and t <= 120, (seated(), AIR.log[-12:]))
    if t is None: return [p.close() for p in phones]
    check('grand air: different seats', len(set(seated() + ['A'])) == len(phones), seated())
    air_until(phones, lambda: len(H.ev('Object.keys(__MD.G.roster)')) == len(phones), 30)
    for _ in range(bots): H.act('glbot'); time.sleep(0.2)
    H.act('glstart'); n = len(phones) + bots
    t = air_until(phones, lambda: all(p.ev('!!(__MD.S && __MD.G.started && __MD.G.n===%d)' % n) for p in phones), 120)
    check('grand air: the start reaches every phone (%s s)' % t, t is not None, [p.ev('!!(__MD.G && __MD.G.started)') for p in phones])
    if t is None: return [p.close() for p in phones]
    think = {}
    def play():
        for i, ph in enumerate(phones):                 # each player takes 0-5 s to choose
            st = ph.ev('(()=>{ const G=__MD.G, S=__MD.S; return !!(S && G.mySeat && __MD.EG.waiting(S).includes(G.mySeat)); })()')
            if not st: think.pop(i, None)
            elif i not in think: think[i] = time.time() + random.random() * 5
            elif time.time() >= think[i]: ph.ev(GPLAY); think.pop(i, None)
    def done():
        ok, I = same(phones); return ok and (I[0]['round'] or 0) > rounds     # round counts from 1
    n0 = len(AIR.log); t = air_until(phones, done, 300, play)
    ok, I = same(phones); played = AIR.log[n0:]; hit = sum(1 for l in played if l[2] in ('collision', 'missed'))
    check('grand air: %d rounds by sound stay in step (%s s, %d chirps, %d collisions)' % (rounds, t, len(played), hit), t is not None and ok, I)
    check('grand air: at most a third of the chirps in play collide or go unheard', hit * 3 <= len(played), (hit, len(played)))
    no_errors('grand air', *phones)
    for p in phones: p.close()

# ---- sound, real ggwave chirps into a fake microphone ----
def wav_write(path, samples, rate=48000):
    data = b''.join(struct.pack('<h', max(-32767, min(32767, int(s * 32767)))) for s in samples)
    with open(path, 'wb') as f:
        f.write(b'RIFF' + struct.pack('<I', 36 + len(data)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, rate, rate * 2, 2, 16) + b'data' + struct.pack('<I', len(data)) + data)
def chirp_wav(page, texts, path, proto):
    out = []
    for t in texts:
        f = page.evaluate("""async ([t,proto]) => { const gg=await ggwave_factory(); const p=gg.getDefaultParameters(); p.sampleRateInp=48000; p.sampleRateOut=48000;
          const inst=gg.init(p); const w=gg.encode(inst,t,gg.ProtocolId[proto],50); return Array.from(new Float32Array(w.buffer.slice(w.byteOffset,w.byteOffset+w.byteLength))); }""", [t, proto])
        out += [0.0] * 24000 + f
    out += [0.0] * 48000
    wav_write(path, out)
def snd_phone(pw, d, wav, name):
    args = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--use-file-for-fake-audio-capture=' + wav, '--autoplay-policy=no-user-gesture-required']
    ctx = pw.chromium.launch_persistent_context(d, channel='chrome', headless=True, viewport=PHONE, args=args, service_workers='block', permissions=['microphone'])
    ctx.add_init_script(INIT + "\nwindow.__sndLog=[];")
    ph = Phone(ctx, name); ph.page.goto(URL); time.sleep(0.3)
    if ph.page.locator('#myname').count(): ph.page.fill('#myname', name)
    ph.ev("(()=>{ const o=__MD.SND.send; __MD.SND.send=t=>{ window.__sndLog.push(t); return o(t); }; })()")
    return ph

def t_grand_sound_real(pw, proto='GGWAVE_PROTOCOL_ULTRASOUND_FAST'):
    tmp = tempfile.mkdtemp(prefix='md-snd-'); silence = os.path.join(tmp, 'silence.wav'); wav_write(silence, [0.0] * 48000)
    A = snd_phone(pw, os.path.join(tmp, 'A'), silence, 'Ann')
    if not A.ev('typeof ggwave_factory === "function"'):
        check('grand real sound: ggwave script loaded (needs cdn.jsdelivr.net)', False); A.close(); return
    A.ev('(p)=>__MD.SND.setOpt("proto",p)', proto)
    A.act('glhostsnd')
    if not wait(A, '__MD.G && __MD.G.kind==="g" && __MD.SND.started', 15):
        check('grand real sound: host starts sound', False, A.ev('__MD.SND.diag()')); A.close(); return
    A.act('glbot'); time.sleep(0.3); A.act('glchirp')
    wait(A, '(window.__sndLog||[]).some(t=>t[0]==="L") && !__MD.SND.sending && !__MD.SND.queued', 40)
    texts = A.ev('window.__sndLog'); gid = A.ev('__MD.G.gid')
    check('grand real sound: the invite fits in chirps of at most 120 characters', texts and all(len(t) <= 120 for t in texts), [len(t) for t in texts])
    wav = os.path.join(tmp, 'toB.wav'); chirp_wav(A.page, texts, wav, proto); A.close()
    B = snd_phone(pw, os.path.join(tmp, 'B'), wav, 'Bo'); B.ev('(p)=>__MD.SND.setOpt("proto",p)', proto)
    B.click('[data-act=joinsnd]')
    ok = wait(B, '__MD.G && __MD.G.kind==="g" && __MD.G.gid===%r && __MD.G.hostName==="Ann"' % gid, 60)
    check('grand real sound: a phone hears the invite and finds the table (%s)' % proto, ok, B.ev('__MD.SND.diag()'))
    if ok:
        wait(B, '(window.__sndLog||[]).some(t=>t[0]==="Q")', 20)
        check('grand real sound: and chirps back to ask for a seat', any(t[0] == 'Q' for t in B.ev('window.__sndLog')), B.ev('window.__sndLog'))
        # the seat list rode in the same chirp as the invite (a phone can't hear while it chirps its own request, so later chirps may be missed)
        check('grand real sound: the seat list in the invite chirp was read too', B.ev('!!(__MD.G.roster.A && __MD.G.roster.A.n==="Ann")'), B.ev('JSON.stringify(__MD.G.roster)'))
    no_errors('grand real sound', B); B.close(); shutil.rmtree(tmp, ignore_errors=True)

def t_duel_sound_real(pw, proto='GGWAVE_PROTOCOL_ULTRASOUND_FAST'):
    """The duel by sound, unchanged: host's invite and moves reach a joining phone, its reply and move reach the host."""
    tmp = tempfile.mkdtemp(prefix='md-dsnd-'); dA = os.path.join(tmp, 'A'); silence = os.path.join(tmp, 'silence.wav'); wav_write(silence, [0.0] * 48000)
    A = snd_phone(pw, dA, silence, 'Ann')
    if not A.ev('typeof ggwave_factory === "function"'):
        check('duel sound: ggwave script loaded (needs cdn.jsdelivr.net)', False); A.close(); return
    A.ev('(p)=>__MD.SND.setOpt("proto",p)', proto); A.click('[data-act=hostsnd]')
    if not wait(A, '__MD.G && __MD.SND.started', 15): check('duel sound: host starts sound', False, A.ev('__MD.SND.diag()')); A.close(); return
    for _ in range(12):
        if A.ev('__MD.canAct()'): A.ev(DUEL_MOVE); time.sleep(0.1)
    nA = dmoves(A); hA = dhash(A)
    wait(A, '(window.__sndLog||[]).length>=1 && !__MD.SND.sending && !__MD.SND.queued', 40); time.sleep(0.5)
    texts = A.ev('window.__sndLog')
    check('duel sound: host chirped the invite and its moves', any(t.startswith('N') for t in texts) and sum(t.count('\nM') + t.startswith('M') for t in texts) >= nA, texts)
    wav = os.path.join(tmp, 'toB.wav'); chirp_wav(A.page, texts, wav, proto); A.close()
    B = snd_phone(pw, os.path.join(tmp, 'B'), wav, 'Bo'); B.ev('(p)=>__MD.SND.setOpt("proto",p)', proto); B.click('[data-act=joinsnd]')
    ok = wait(B, '__MD.G && __MD.G.moves.length >= %d' % nA, 90)
    check('duel sound: the guest joins by sound and gets every move', ok and dhash(B) == hA, (dmoves(B), nA, B.ev('__MD.SND.diag()')))
    if not ok: B.close(); return
    B.ev('window.__sndLog=[]')
    for _ in range(12):
        if B.ev('__MD.canAct()'): B.ev(DUEL_MOVE); time.sleep(0.1)
    nB = dmoves(B); hB = dhash(B)
    wait(B, '(window.__sndLog||[]).length>=1 && !__MD.SND.sending && !__MD.SND.queued', 40); time.sleep(0.5)
    wav2 = os.path.join(tmp, 'toA.wav'); chirp_wav(B.page, B.ev('window.__sndLog'), wav2, proto); no_errors('duel sound guest', B); B.close()
    A = snd_phone(pw, dA, wav2, 'Ann'); wait(A, '!!__MD.G', 8)
    if A.page.locator('#app [data-act=soundon]').count(): A.click('#app [data-act=soundon]')
    ok = wait(A, '__MD.G.moves.length >= %d' % nB, 60)
    check('duel sound: the host hears the guest’s reply and moves', ok and dhash(A) == hB, (dmoves(A), nB, A.ev('__MD.SND.diag()')))
    check('duel sound: the host learned the guest’s name by sound', A.ev('__MD.G.names.B') == 'Bo')
    no_errors('duel sound host', A); A.close(); shutil.rmtree(tmp, ignore_errors=True)

# ---------------- Pocket Table: the list of games in progress, and deleting from it (games-ios docs/LAYOUT.md 3 and 4) ----------------
# The page gets stand-ins for the app's bridges (window.webkit.messageHandlers.app / .nearby) that keep what it tells the app,
# and spies on what it writes, connects, plays, registers and animates.
APP_SPY = r"""(() => {
  try { const p = JSON.parse(localStorage.getItem('marvels.prefs') || '{}'); if (!(p.seen || {}).primer){ p.seen = Object.assign(p.seen || {}, {primer:1}); localStorage.setItem('marvels.prefs', JSON.stringify(p)); } } catch (e){}
  const spy = window.__spy = {set:[], del:[], ws:0, fetch:[], sw:0, play:0, audio:0, raf:0};
  const si = Storage.prototype.setItem, ri = Storage.prototype.removeItem, cl = Storage.prototype.clear;
  Storage.prototype.setItem = function(k, v){ spy.set.push(k); return si.call(this, k, v); };
  Storage.prototype.removeItem = function(k){ spy.del.push(k); return ri.call(this, k); };
  Storage.prototype.clear = function(){ spy.del.push('*'); return cl.call(this); };
  window.WebSocket = new Proxy(window.WebSocket, {construct(t, a){ spy.ws++; return new t(...a); }});
  const f = window.fetch; window.fetch = function(u, o){ spy.fetch.push(String(u)); return f.call(this, u, o); };
  if (window.ServiceWorkerContainer){ const r = ServiceWorkerContainer.prototype.register; ServiceWorkerContainer.prototype.register = function(...a){ spy.sw++; return r.apply(this, a); }; }
  const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function(){ spy.play++; return pl.call(this); };
  for (const k of ['AudioContext', 'webkitAudioContext']) if (window[k]) window[k] = new Proxy(window[k], {construct(t, a){ spy.audio++; return new t(...a); }});
  const raf = window.requestAnimationFrame; window.requestAnimationFrame = function(cb){ spy.raf++; return raf.call(window, cb); };
})();"""
APP_BRIDGE = r"""(() => {
  window.__sent = [];
  const h = n => ({postMessage: m => { try { window.__sent.push([n, JSON.parse(JSON.stringify(m))]); } catch (_){} }});
  window.webkit = {messageHandlers: {app: h('app'), nearby: h('nearby')}};
})();"""
def app_phone(browser, name, app=True, player=''):
    """app: with the app's bridges; player: the app's name for every game (window.__appPlayer), None for none."""
    ctx = browser.new_context(viewport=PHONE, service_workers='block')
    ctx.add_init_script(INIT); ctx.add_init_script(APP_SPY)
    if app: ctx.add_init_script(APP_BRIDGE)
    if player is not None: ctx.add_init_script('window.__appPlayer = {name: %s};' % json.dumps(player))
    ph = Phone(ctx, name); ph.pageerrors = []
    ph.page.on('pageerror', lambda e: ph.pageerrors.append(str(e)))
    return ph

def t_app_delete(browser):
    """canDelete on every list; __deleteSaved for a one-device duel, a table device, a hosted nearby duel and a Grand table
    against the computer (the last two open: home first), a game while another one is open (it stays open, untouched), an
    unknown code; ?appdelete for a Grand lobby online and one nearby (the list told once, nothing else written, connected,
    played or drawn; the same end as the ✕ in Your games), and for the game open last (the next load goes home); ?applist=1
    writes nothing and tells no name; one name for every game (window.__appPlayer cleaned as the name box does, used by a
    duel and Grand tables, the appplayer event, {op:'name'} for a typed name and once for a saved one while the app has
    none); the website ignores ?appdelete and __appPlayer."""
    PAGE, BLANK = URL + 'index.html', URL + 'manifest.webmanifest'
    sent = lambda ph, op=None, br=None: [m[1] for m in ph.ev('window.__sent || []') if (op is None or m[1].get('op') == op) and (br is None or m[0] == br)]
    lists = lambda ph: sent(ph, 'ongoing', 'app')
    names = lambda ph: [m.get('name') for m in sent(ph, 'name', 'app')]
    last_ids = lambda ph: [e['id'] for e in lists(ph)[-1]['list']] if lists(ph) else None
    storage = lambda ph: ph.ev('() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))')
    def seed(ph, snap): ph.page.goto(BLANK); ph.ev('s => { localStorage.clear(); for (const k in s) localStorage.setItem(k, s[k]); }', snap)
    def home(ph): ph.act('home'); check('app: back home', wait(ph, '__MD.ui.home && !__MD.G', 5))
    A = app_phone(browser, 'A'); A.page.goto(PAGE); wait(A, 'window.__MD'); A.page.fill('#myname', 'Ann')
    made = {}
    A.act('local'); made['duel'] = A.ev('__MD.G.gid'); time.sleep(0.2); home(A)
    A.act('hostnear'); made['near'] = A.ev('__MD.G.gid'); home(A)
    A.act('hostnet'); made['online'] = A.ev('__MD.G.gid'); home(A)
    set_opts(A, SHORT); A.act('gtsetup'); A.act('gtgo'); wait(A, '__MD.G && __MD.G.kind==="g" && __MD.S', 5); made['gbot'] = A.ev('__MD.G.gid')
    check('app: a Grand table against the computer', A.ev('__MD.G.role==="local" && Object.keys(__MD.G.bots||{}).length>0'), A.ev('__MD.G.bots')); home(A)
    A.act('glhost'); wait(A, '__MD.G && __MD.G.kind==="g"', 5); made['globby'] = A.ev('__MD.G.gid'); home(A)
    A.act('glhostnear'); wait(A, '__MD.G && __MD.G.kind==="g" && __MD.G.gid!==%s' % json.dumps(made['globby']), 5); made['gnear'] = A.ev('__MD.G.gid'); home(A)
    A.act('astable'); A.page.fill('#jcode', 'tbl42'); A.act('joingo'); check('app: a table device', wait(A, '__MD.G && __MD.G.table', 5)); made['table'] = 'tbl42'; home(A)
    time.sleep(1.3)
    check('app: seven games made', len(set(made.values())) == 7, made)
    L = lists(A)
    check('app: every list says canDelete', L and all(m.get('canDelete') is True for m in L), [m.get('canDelete') for m in L])
    modes = {e['id']: e['mode'] for e in L[-1]['list']}
    want = {'duel': 'One device', 'near': 'Nearby', 'online': 'Online', 'gbot': 'One device', 'globby': 'Online', 'gnear': 'Nearby', 'table': 'Table'}
    check('app: the list has each with its mode', all(modes.get(made[k]) == m for k, m in want.items()), modes)
    s = storage(A); near, hosts = json.loads(s.get('near.gids') or '[]'), json.loads(s.get('near.hosts') or '[]')
    check('app: the nearby ones are marked', all(made[k] in near and made[k] in hosts for k in ('near', 'gnear')), (near, hosts))
    # __deleteSaved: an unknown code; then two from home
    n0, before = len(lists(A)), storage(A)
    check('app: an unknown code: false', A.ev("() => window.__deleteSaved('zzzzz')") is False)
    time.sleep(0.4); check('app: an unknown code changes nothing and tells nothing', len(lists(A)) == n0 and storage(A).get('marvels.games') == before.get('marvels.games'))
    for k in ('duel', 'table'):
        n0 = len(lists(A))
        check('app: %s: deleted from home' % k, A.ev('id => window.__deleteSaved(id)', made[k]) is True)
        ids = last_ids(A)
        check('app: %s: the new list is told at once' % k, len(lists(A)) == n0 + 1 and made[k] not in ids and len(ids) == 7 - (1 if k == 'duel' else 2), ids)
        check('app: %s: gone from the saved games and from Your games' % k, made[k] not in json.loads(storage(A)['marvels.games']) and A.ev('id => !__MD.games[id] && !document.querySelector(`[data-act=gopen][data-g="${id}"]`)', made[k]))
    time.sleep(0.4); check('app: told once, not again 250 ms later', len(lists(A)) == n0 + 1, len(lists(A)) - n0)
    # __deleteSaved for the game that is open: home first; the hosted nearby duel is closed as its host
    for k in ('near', 'gbot'):
        A.act('gopen', g=made[k]); check('app: %s: open' % k, wait(A, '__MD.G && __MD.G.gid===%s && !__MD.ui.home' % json.dumps(made[k]), 5))
        A.ev('() => { window.__sent.length = 0; }'); A.act('menu'); check('app: %s: a sheet over it' % k, A.ev('!!__MD.ui.sheet'))
        check('app: %s: deleted while open' % k, A.ev('id => window.__deleteSaved(id)', made[k]) is True)
        check('app: %s: the page went home' % k, A.ev('__MD.ui.home && !__MD.G && !__MD.S && !__MD.ui.sheet && !!document.querySelector("[data-act=local]")'))
        s = storage(A)
        check('app: %s: the new list is told, gone from storage, nothing open' % k, made[k] not in (last_ids(A) or [made[k]]) and made[k] not in json.loads(s['marvels.games']) and json.loads(s['marvels.cur']) is None)
        if k == 'near':
            cl = [m for m in sent(A, 'close', 'nearby') if m.get('gid') == made[k]]
            check('app: near: closed nearby as its host', cl and cl[0].get('host') is True, cl)
            time.sleep(1.3); s = storage(A)
            check('app: near: its nearby marks go, the others stay', made[k] not in json.loads(s['near.gids']) and made[k] not in json.loads(s['near.hosts']) and made['gnear'] in json.loads(s['near.gids']), s.get('near.gids'))
    # __deleteSaved while another game is open (the usual case in the app): that one stays as it was
    A.act('local'); x = A.ev('__MD.G.gid'); time.sleep(0.2); home(A)
    y = made['gnear']; A.act('gopen', g=y); check('app: another game open (a nearby Grand lobby)', wait(A, '__MD.G && __MD.G.gid===%s && !__MD.ui.home' % json.dumps(y), 5))
    time.sleep(0.6); A.ev('() => { window.__sent.length = 0; }'); y0 = json.loads(storage(A)['marvels.games'])[y]
    check('app: deleted while another game is open', A.ev('id => window.__deleteSaved(id)', x) is True)
    time.sleep(0.4); s = storage(A)
    check('app: the open game stays open', A.ev('id => !!__MD.G && __MD.G.gid===id && !__MD.ui.home', y) and json.loads(s['marvels.cur']) == y)
    check('app: the deleted one is gone, the open one is stored as it was', x not in json.loads(s['marvels.games']) and json.dumps(json.loads(s['marvels.games'])[y]) == json.dumps(y0))
    check('app: the open nearby game is not closed', not sent(A, 'close', 'nearby'), sent(A, 'close'))
    check('app: the list is told once without it', len(lists(A)) == 1 and x not in last_ids(A) and y in last_ids(A), [[e['id'] for e in m['list']] for m in lists(A)])
    home(A)
    time.sleep(1.5)
    check('app: no page errors on the live page', not A.pageerrors and not A.errors, (A.pageerrors + A.errors)[:3])
    # ?appdelete: that one game out, nothing else touched
    snap = storage(A); left = sorted(json.loads(snap['marvels.games'])); A.close()
    check('app: three games left', left == sorted([made['online'], made['globby'], made['gnear']]), left)
    for k in ('globby', 'gnear'):
        B = app_phone(browser, 'B'); seed(B, snap)
        B.page.goto(PAGE + '?appdelete=' + made[k]); time.sleep(1.5)
        after, spy, L = storage(B), B.ev('window.__spy'), lists(B)
        check('app: %s: ?appdelete tells the new list once' % k, len(L) == 1 and L[0].get('canDelete') is True and sorted(e['id'] for e in L[0]['list']) == sorted(x for x in left if x != made[k]), [[e['id'] for e in m['list']] for m in L])
        check('app: %s: and nothing else to the app' % k, len(sent(B)) == 1, sent(B))
        g0, g1 = json.loads(snap['marvels.games']), json.loads(after['marvels.games'])
        check('app: %s: that game is gone, the others are as they were' % k, made[k] not in g1 and len(g1) == len(g0) - 1 and all(json.dumps(g0[x]) == json.dumps(g1.get(x)) for x in g0 if x != made[k]))
        nb = {x: json.loads(snap.get(x) or '[]') for x in ('near.gids', 'near.hosts')}; na = {x: json.loads(after.get(x) or '[]') for x in nb}
        check('app: %s: only its nearby marks go' % k, all(na[x] == [y for y in nb[x] if y != made[k]] for x in nb), (nb, na))
        check('app: %s: no other storage changed' % k, {x for x in set(snap) | set(after) if snap.get(x) != after.get(x)} <= {'marvels.games', 'near.gids', 'near.hosts'})
        check('app: %s: writes only the deletion' % k, set(spy['set']) <= {'marvels.games', 'near.gids', 'near.hosts'} and not spy['del'], spy)
        check('app: %s: no connection, service worker, sound or animation' % k, spy['ws'] == 0 and not spy['fetch'] and spy['sw'] == 0 and spy['play'] == 0 and spy['audio'] == 0 and spy['raf'] == 0, spy)
        check('app: %s: nothing drawn, no game opened' % k, B.ev("() => !window.__MD && !document.querySelector('#app').innerHTML.trim()"))
        check('app: %s: the page stops on purpose and only there' % k, len(B.pageerrors) == 1 and B.pageerrors[0].startswith('appdelete:'), B.pageerrors)
        C = app_phone(browser, 'C'); seed(C, snap); C.page.goto(PAGE); wait(C, 'window.__MD')
        C.click('[data-act=gdel][data-g="%s"]' % made[k]); C.click('[data-act=confirmok]'); time.sleep(1.4); c = storage(C)
        check('app: %s: the saved games end as after the ✕ in Your games' % k, json.loads(c['marvels.games']) == g1)
        check('app: %s: and so do the nearby marks' % k, all(json.loads(c.get(x) or '[]') == na[x] for x in na), (c.get('near.gids'), c.get('near.hosts')))
        check('app: %s: no page errors with the ✕' % k, not C.pageerrors and not C.errors, (C.pageerrors + C.errors)[:3])
        B.close(); C.close()
    # ?appdelete for the game that was open when the page closed (its code in marvels.cur): the next load goes home
    B = app_phone(browser, 'B'); seed(B, dict(snap, **{'marvels.cur': json.dumps(made['globby'])}))
    B.page.goto(PAGE + '?appdelete=' + made['globby']); time.sleep(1.0)
    check('app: the last open game: deleted', made['globby'] not in json.loads(storage(B)['marvels.games']))
    B.page.goto(PAGE); wait(B, 'window.__MD')
    check('app: the next load opens home, without errors', B.ev('id => __MD.ui.home && !__MD.G && !__MD.games[id]', made['globby']) and B.pageerrors == ['appdelete: the list is told, nothing else runs'], B.pageerrors); B.close()
    B = app_phone(browser, 'B'); seed(B, snap); B.page.goto(PAGE + '?appdelete=zzzzz'); time.sleep(1.2)
    check('app: ?appdelete for an unknown code: told once, nothing written', len(lists(B)) == 1 and storage(B) == snap and not B.ev('window.__spy.set')); B.close()
    B = app_phone(browser, 'B'); seed(B, snap); B.page.goto(PAGE + '?applist=1'); time.sleep(1.2); spy = B.ev('window.__spy')
    check('app: ?applist=1 tells the list once, with canDelete', len(lists(B)) == 1 and lists(B)[0].get('canDelete') is True and len(lists(B)[0]['list']) == 3)
    check('app: ?applist=1 writes nothing and connects to nothing', storage(B) == snap and not spy['set'] and not spy['del'] and spy['ws'] == 0 and not spy['fetch'] and spy['sw'] == 0, spy)
    check('app: ?applist=1 doesn\'t tell the saved name', not names(B) and json.loads(snap['marvels.name']) == 'Ann', names(B)); B.close()
    # one name for every game (games-ios docs/LAYOUT.md section 6)
    N = app_phone(browser, 'N', player=''); seed(N, snap); N.page.goto(PAGE); wait(N, 'window.__MD'); time.sleep(0.3)
    check('app: the app has no name: the saved one goes to it once', names(N) == ['Ann'], names(N)); N.close()
    N = app_phone(browser, 'N', player='Jos\u00e9 Luis'); seed(N, snap); N.page.goto(PAGE); wait(N, 'window.__MD')
    check('app: the app\'s name, cleaned and shortened as the box does it, is the name here and saved', N.page.input_value('#myname') == 'Jose Lui' and json.loads(storage(N)['marvels.name']) == 'Jose Lui', N.page.input_value('#myname'))
    check('app: nothing told back', not names(N), names(N))
    N.act('hostnet'); check('app: a duel hosted now has it', N.ev('__MD.G.names[__MD.G.mySeat]') == 'Jose Lui')
    N.ev("() => { window.__appPlayer = {name:'Bo'}; dispatchEvent(new Event('appplayer')); }")
    check('app: appplayer during a game: saved at once, the game keeps its names', N.ev('__MD.G.names[__MD.G.mySeat]') == 'Jose Lui' and json.loads(storage(N)['marvels.name']) == 'Bo')
    home(N); check('app: and the box shows it at home', N.page.input_value('#myname') == 'Bo')
    N.ev("() => { window.__appPlayer = {name:'Cyd'}; dispatchEvent(new Event('appplayer')); }")
    check('app: appplayer at home: the box changes', N.page.input_value('#myname') == 'Cyd' and json.loads(storage(N)['marvels.name']) == 'Cyd')
    N.act('glhost'); wait(N, '__MD.G && __MD.G.kind==="g"', 5); check('app: a Grand table hosted now has it', N.ev('__MD.G.me') == 'Cyd' and N.ev('__MD.G.names.A') == 'Cyd'); home(N)
    N.act('gtsetup'); check('app: a Grand table on one device starts with it in the first seat', N.page.input_value('[data-gtname="0"]') == 'Cyd')
    check('app: still nothing told back', not names(N), names(N))
    N.page.fill('#myname', 'Zo\u00eb'); N.page.locator('#myname').blur(); time.sleep(0.2)
    check('app: a name typed in the box goes to the app, cleaned as saved', names(N) == ['Zoe'] and json.loads(storage(N)['marvels.name']) == 'Zoe', names(N))
    N.ev("() => { const e = document.getElementById('name2'); e.value = 'Other'; e.dispatchEvent(new Event('change', {bubbles:true})); }"); N.act('local'); home(N)
    check('app: the other player\'s name on one device isn\'t told', names(N) == ['Zoe'] and json.loads(storage(N)['marvels.name2']) == 'Other', names(N))
    N.ev("() => { window.__appPlayer = {name:'Zoe'}; dispatchEvent(new Event('appplayer')); }"); time.sleep(0.2)
    check('app: the app\'s answer changes nothing, no page errors', names(N) == ['Zoe'] and not N.pageerrors, (names(N), N.pageerrors[:2])); N.close()
    W = app_phone(browser, 'W', app=False, player='Web'); seed(W, snap); W.page.goto(PAGE + '?appdelete=' + made['online']); wait(W, 'window.__MD')
    check('app: website: ?appdelete deletes nothing', W.ev('id => !!__MD.games[id]', made['online']) and made['online'] in json.loads(storage(W)['marvels.games']))
    check('app: website: the page starts as before (service worker registered: the spy works)', W.ev('window.__spy.sw') == 1)
    check('app: website: a __appPlayer without the app changes no name', W.page.input_value('#myname') == 'Ann' and json.loads(storage(W)['marvels.name']) == 'Ann')
    check('app: website: no page errors', not W.pageerrors, W.pageerrors[:3]); W.close()

RSHOTS = os.environ.get('RSHOTS')        # a folder for two pictures of the sheet at 393x852, if wanted
def t_report(browser):
    """Report a problem (games-ios docs/LAYOUT.md 7): from home, the duel's menu, the Grand table's menu and its lobby; with a
    picture; unticked; recent errors; keys stay in the sheet; refused, kept while offline and sent later; and in the app."""
    RELAY.reports.clear(); RELAY.report_status = 0
    try: _t_report(browser)
    finally: RELAY.report_status = 0; RELAY.come_up()
def _t_report(browser):
    ph = new_phone(browser, 'Ann'); J = ph.ev; L = ph.page.locator
    sheet = lambda: L('#report-sheet')
    say = lambda: J('() => { const h = document.querySelector("#report-sheet"); return h && h.shadowRoot ? h.shadowRoot.querySelector(".say").textContent : null; }')
    queue = lambda: json.loads(J("() => localStorage.getItem('report.queue.v1')") or '[]')
    def send(text): L('#report-sheet textarea').fill(text); L('#report-sheet .go').click()
    def got(n, t=8):
        t0 = time.time()
        while time.time() - t0 < t and len(RELAY.reports) < n: time.sleep(0.1)
        return len(RELAY.reports) >= n
    def gone(): return wait(ph, '!document.querySelector("#report-sheet")', 5)
    def menu():          # the duel's or the Grand table's menu, then Report a problem in it
        ph.click('header [data-act=menu], header [data-act=gtmenu]'); ph.click('#layer .scrim [data-act=report]')
    build = J('() => document.querySelector("meta[name=build]").content')
    # home
    ph.click('.home [data-act=report]')
    check('report: the home screen opens the sheet', sheet().count() == 1 and L('#report-sheet h2').inner_text() == 'Report a problem')
    check('report: Send waits for words', L('#report-sheet .go').is_disabled())
    L('#report-sheet input[type=file]').set_input_files(os.path.join(ROOT, 'icon-512.png'))
    ph.page.wait_for_function('() => { const i = document.querySelector("#report-sheet").shadowRoot.querySelector(".pic img"); return i && !i.hidden; }')
    send('The home screen looks odd'); ok = got(1); r = RELAY.reports[0] if ok else {}
    check('report: from home it reaches the relay', ok and r.get('game') == 'marvels' and r.get('where') == 'web' and r.get('text') == 'The home screen looks odd', {k: r.get(k) for k in ('game', 'where', 'text')})
    check('report: with the build, the screen and the picture', r.get('build') == build and r.get('device', {}).get('w') == PHONE['width'] and (r.get('shot') or '').startswith('data:image/jpeg') and len(r['shot']) < 600000, (r.get('build'), build, len(r.get('shot') or '')))
    st = r.get('state') or {}
    check('report: at home the state says so', st.get('home') is True and st.get('game') is None and st.get('kind') is None and 'prefs' in st, st)
    check('report: the sheet closes after "Sent"', gone())
    # a duel on one device, from the menu: the menu closes first, the game goes with it
    ph.click('[data-act=local]'); ph.act('close'); J(DUEL_MOVE); time.sleep(0.3)
    if L('#layer [data-act=gateok]').count(): ph.click('#layer [data-act=gateok]')
    menu(); check('report: the duel\u2019s menu closes, the sheet opens', sheet().count() == 1 and J('() => __MD.ui.sheet') is None)
    ph.page.keyboard.press('Escape'); check('report: Escape closes it', sheet().count() == 0)
    menu(); L('#report-sheet .no').click(); check('report: and so does Cancel', sheet().count() == 0)
    keep = J('() => [__MD.G.sentA === undefined ? null : __MD.G.sentA, __MD.G.sndLast || null]')
    J("() => { const G = __MD.G; G.alertIds = {B: 'alrt7k2q'}; G.xtest = {deep: [{nonce: 'nnc4w8', nonces: ['nnc5'], alertId: 'alrt9z', alertTopic: 'tp1', pushToken: 'ptk1', deviceToken: 'dtk1'}]};"
      "  G.sentA = 'mine3333'; G.sndLast = ['N' + G.gid + 'x', 'J' + G.gid + 'Bo\\nA' + G.gid + 'Bmine3333\\nM' + G.gid + '0a']; }")
    menu(); send('A move went wrong'); ok = got(2); r = RELAY.reports[1] if ok else {}
    J('k => { const G = __MD.G; delete G.alertIds; delete G.xtest; if (k[0] === null) delete G.sentA; else G.sentA = k[0]; if (k[1] === null) delete G.sndLast; else G.sndLast = k[1]; }', keep)
    st = r.get('state') or {}; g = st.get('game') or {}; dump = json.dumps(st)
    check('report: no seat or alert secrets in it, at any depth', ok and 'xtest' in g and not any(k in dump for k in ('alertIds', 'nonce', 'alertId', 'alertTopic', 'pushToken', 'deviceToken', 'alrt7k2q', 'nnc4w8', 'ptk1')), g.get('xtest'))
    check('report: nor this device\u2019s own alert id (sentA, or an A line among the last chirps)', ok and 'mine3333' not in dump and g.get('sentA') == 'set' and len(g.get('sndLast') or []) == 2 and g['sndLast'][1].split('\n')[1] == 'A' + g.get('gid', '') + 'B\u2026', (g.get('sentA'), g.get('sndLast')))
    check('report: from a duel, its record goes with it', ok and st.get('kind') == 'duel' and st.get('home') is False and g.get('gid') == J('__MD.G.gid') and g.get('moves') == J('__MD.G.moves') and len(g.get('moves', [])) >= 1 and st.get('hash') == dhash(ph), (st.get('kind'), g.get('gid'), g.get('moves')))
    check('report: with the player\u2019s name', r.get('name') == 'Ann', r.get('name'))
    gone(); menu(); L('#report-sheet input.st').uncheck(); send('No game please'); ok = got(3)
    check('report: unticked, no game goes', ok and RELAY.reports[2].get('state') is None and RELAY.reports[2].get('text') == 'No game please')
    gone()
    # keys typed into the sheet never reach the duel
    look = '() => JSON.stringify([__MD.G.moves, __MD.S.v, __MD.ui.sheet, __MD.ui.gate, __MD.ui.sel, __MD.ui.peek])'
    before = J(look); menu(); L('#report-sheet textarea').click()
    for k in ['t', 'a', 'k', 'e', 'Space', 'Enter', '1', 'Backspace', 'ArrowLeft', 'u']: ph.page.keyboard.press(k)
    typed = L('#report-sheet textarea').input_value()
    check('report: typing in the sheet stays in the sheet', typed == 'take u\n', repr(typed))
    ph.page.keyboard.press('Escape'); check('report: and the duel is as it was', J(look) == before, before)
    no_errors('report duel', ph)
    # a Grand table on one device: its own menu, its own record
    ph.act('home'); set_opts(ph, SHORT); ph.click('[data-act=gtsetup]'); ph.click('[data-act=gtn][data-n="4"]'); ph.click('[data-act=gtgo]'); time.sleep(0.4); ph.act('close')
    if L('#layer [data-act=gtgate]').count(): ph.click('#layer [data-act=gtgate]')
    ph.click('#app .gx-hand [data-act=gtcard]'); ph.click('#layer [data-act=gtdo]:not([disabled])'); time.sleep(0.6)
    for sel in ('#layer [data-act=gtrecapok]', '#layer [data-act=gtgate]'):
        if L(sel).count(): ph.click(sel)
    check('report: a Grand table is open, with a pick made', J('__MD.G.kind==="g" && __MD.G.n===4 && !!__MD.S') and J('Object.values(__MD.G.moves).flat().length') >= 1)
    J("() => { __MD.G.alertIds = {B: 'alrt3m5x'}; __MD.G.sentA = 'mine4444'; }")
    menu(); check('report: the Grand table\u2019s menu closes, the sheet opens', sheet().count() == 1 and J('() => __MD.ui.sheet') is None)
    send('The Grand table went wrong'); ok = got(4); r = RELAY.reports[3] if ok else {}
    J('() => { delete __MD.G.alertIds; delete __MD.G.sentA; }')
    st = r.get('state') or {}; g = st.get('game') or {}
    check('report: no alert addresses from the Grand table either', ok and 'alertIds' not in json.dumps(st) and 'alrt3m5x' not in json.dumps(st) and 'mine4444' not in json.dumps(st) and g.get('sentA') == 'set', g.get('sentA'))
    check('report: from a Grand table, its record goes with it', ok and st.get('kind') == 'grand' and g.get('kind') == 'g' and g.get('gid') == J('__MD.G.gid') and g.get('n') == 4 and g.get('moves') == J('__MD.G.moves') and g.get('bots') == J('__MD.G.bots') and st.get('hash') == J('__MD.EG.stateHash(__MD.S)') and 'vs' in (st.get('grand') or {}) and 'cut' not in st, (st.get('kind'), g.get('gid'), st.get('grand')))
    gone()
    look = '() => JSON.stringify([__MD.G.moves, __MD.S.v, __MD.ui.sheet, __MD.ui.gate, document.querySelectorAll("#app .gx-hand .card.pk").length])'
    before = J(look); menu(); L('#report-sheet textarea').click()
    for k in ['t', 'a', 'k', 'e', 'Space', 'Enter', '1', 'Backspace', 'ArrowLeft', 'u']: ph.page.keyboard.press(k)
    check('report: at the Grand table too, typing stays in the sheet', L('#report-sheet textarea').input_value() == 'take u\n')
    ph.page.keyboard.press('Escape'); check('report: and the Grand table is as it was', J(look) == before, before)
    # the Grand table's lobby has no menu: a link of its own
    ph.act('home'); ph.click('[data-act=glhost]'); wait(ph, '__MD.G && __MD.G.kind==="g" && !__MD.G.started && !!document.querySelector("#app [data-act=report]")')
    ph.click('#app [data-act=report]'); send('Stuck in the lobby'); ok = got(5); r = RELAY.reports[4] if ok else {}
    st = r.get('state') or {}; g = st.get('game') or {}
    check('report: from the Grand lobby, the table goes with it', ok and st.get('kind') == 'grand' and g.get('gid') == J('__MD.G.gid') and not g.get('started') and g.get('role') == 'host', (st.get('kind'), g.get('gid'), g.get('started')))
    gone(); no_errors('report grand', ph)
    ph.act('glleave'); wait(ph, '__MD.ui.home')
    # an error on the page is in the next report
    J('() => setTimeout(() => { throw new Error("boom in a test"); })'); time.sleep(0.3)
    ph.click('.home [data-act=report]'); send('After an error'); ok = got(6)
    check('report: recent errors go with it', ok and any('boom in a test' in e for e in RELAY.reports[5].get('errors', [])), RELAY.reports[5].get('errors') if ok else None)
    gone()
    # an older relay (no /report yet) refuses it: kept, never "Sent"; one that says it isn't a report: refused, dropped
    RELAY.report_status = 404
    ph.click('.home [data-act=report]'); send('An old relay')
    check('report: a relay without /report: kept, not "Sent"', wait(ph, '() => /Kept on this device/.test(document.querySelector("#report-sheet").shadowRoot.querySelector(".say").textContent)', 8) and len(queue()) == 1, say())
    gone(); RELAY.report_status = 400
    ph.click('.home [data-act=report]'); send('Not a report')
    check('report: refused as not a report: dropped, says so', wait(ph, '() => /refused/.test(document.querySelector("#report-sheet").shadowRoot.querySelector(".say").textContent)', 8) and J("() => localStorage.getItem('report.queue.v1')") is None, say())
    RELAY.report_status = 0; gone()
    # no internet: kept on the device, sent on the next load once it's back
    RELAY.go_down()
    ph.click('.home [data-act=report]'); send('Sent while offline')
    check('report: offline, it is kept', wait(ph, '() => /Kept on this device/.test(document.querySelector("#report-sheet").shadowRoot.querySelector(".say").textContent)', 8) and len(RELAY.reports) == 6 and len(queue()) == 1, say())
    RELAY.come_up(); ph.page.reload(); wait(ph, 'window.__MD'); ok = got(7, 12)
    check('report: back online, it goes by itself', ok and RELAY.reports[6].get('text') == 'Sent while offline' and J("() => localStorage.getItem('report.queue.v1')") is None)
    ph.close()
    # in the app: the app takes the picture and sends it (op snap, then op report)
    A = app_phone(browser, 'App', player='Zed'); A.page.goto(URL); wait(A, 'window.__MD')
    A.click('.home [data-act=report]')
    check('report: in the app, the app is asked for a picture', wait(A, '() => window.__sent.some(m => m[1].op === "snap")', 3))
    A.ev('() => window.__reportSnapped("data:image/jpeg;base64,/9j/4AAQ")'); A.page.wait_for_selector('#report-sheet input.sh', timeout=3000)
    check('report: in the app there is no file box, a picture box instead', A.page.locator('#report-sheet input[type=file]').count() == 0)
    A.page.locator('#report-sheet textarea').fill('From the app'); A.page.locator('#report-sheet .go').click()
    wait(A, '() => window.__sent.some(m => m[1].op === "report")', 3)
    m = ([x[1] for x in A.ev('() => window.__sent') if x[1].get('op') == 'report'] or [{}])[0]; rp = m.get('report') or {}
    check('report: the app is handed it, picture asked for', rp.get('game') == 'marvels' and rp.get('text') == 'From the app' and m.get('shot') is True and rp.get('where') == 'app' and rp.get('name') == 'Zed', m)
    check('report: nothing went to the relay from the page', len(RELAY.reports) == 7)
    A.ev('() => window.__reportDone({sent: true})')
    check('report: the app says sent: the sheet says so', wait(A, '() => /Sent/.test(document.querySelector("#report-sheet").shadowRoot.querySelector(".say").textContent)', 3))
    check('report: in the app, no page errors', not A.pageerrors, A.pageerrors[:3]); A.close()
    # with RSHOTS set, pictures at 393x852: the sheet from the duel's menu and from home
    if RSHOTS:
        os.makedirs(RSHOTS, exist_ok=True)
        ctx = browser.new_context(viewport={'width': 393, 'height': 852}, device_scale_factor=2, service_workers='block'); ctx.add_init_script(INIT)
        P2 = Phone(ctx, 'shots'); P2.page.goto(URL); wait(P2, 'window.__MD')
        P2.click('.home [data-act=report]'); P2.page.wait_for_selector('#report-sheet textarea'); time.sleep(0.4)
        P2.page.screenshot(path=os.path.join(RSHOTS, 'marvels-home.png')); P2.page.keyboard.press('Escape')
        P2.click('[data-act=local]'); P2.act('close'); time.sleep(0.3)
        P2.click('header [data-act=menu]'); P2.click('#layer .scrim [data-act=report]'); P2.page.wait_for_selector('#report-sheet textarea'); time.sleep(0.4)
        P2.page.screenshot(path=os.path.join(RSHOTS, 'marvels-menu.png')); ctx.close()

TESTS = [('report', lambda pw, b: None if LIVE else t_report(b)), ('duel_online', lambda pw, b: t_duel_online(b)), ('old_save', lambda pw, b: None if LIVE else t_old_save(b)),
         ('grand_onephone', lambda pw, b: t_grand_onephone(b)), ('grand_online', lambda pw, b: t_grand_online(b)), ('grand_alerts', lambda pw, b: t_grand_alerts(b)),
         ('full_online', lambda pw, b: t_full_online(b)), ('full_old_copy', lambda pw, b: None if LIVE else t_full_old_copy(b)),
         ('grand_lobby', lambda pw, b: None if LIVE else t_grand_lobby(b)), ('grand_same_name', lambda pw, b: None if LIVE else t_grand_same_name(b)), ('grand_rematch_twice', lambda pw, b: None if LIVE else t_grand_rematch_twice(b)), ('duel_table', lambda pw, b: None if LIVE else t_duel_table(b)), ('duel_races', lambda pw, b: None if LIVE else t_duel_races(b)),
         ('grand_sound_sim', lambda pw, b: None if LIVE else t_grand_sound_sim(b)),
         ('grand_sound_air', lambda pw, b: None if LIVE else t_grand_sound_air(b)),
         ('grand_sound_air2', lambda pw, b: None if LIVE else t_grand_sound_air(b, names=('Bo',), bots=2)),
         ('grand_sound_real', lambda pw, b: None if LIVE else t_grand_sound_real(pw)),
         ('duel_sound_real', lambda pw, b: None if LIVE else t_duel_sound_real(pw)),
         ('app_delete', lambda pw, b: None if LIVE else t_app_delete(b))]
if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = launch(pw)
        for name, fn in TESTS:
            if ONLY and name not in ONLY.split(','): continue
            print('==', name)
            try: fn(pw, browser)
            except Exception as e:
                import traceback; traceback.print_exc(); check(name + ': ran without exceptions', False, str(e)[:400])
        browser.close()
    shutil.rmtree(OLD, ignore_errors=True)
    fails = [r for r in results if not r[1]]
    print('\n%d checks, %d failed' % (len(results), len(fails)))
    for f in fails: print('  FAIL', f[0], f[2] if f[2] else '')
    sys.exit(1 if fails else 0)
