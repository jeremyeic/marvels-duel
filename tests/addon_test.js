// Tests for the duel's add-ons (src/duel.addons.js: Oracle, Council, Notables). Run with: python3 tests/run_addons.py [random games per
// set of add-ons] [greedy games]. The runner joins the ENGINE section, duel.addons.js, the PROTO section and this file for jsc.
var fails = 0, checks = 0;
function ok(c, m){ checks++; if(!c){ fails++; if(fails<40) print('FAIL: '+m); } }
let seed = 20261224;
function rr(){ let t=(seed=(seed+0x6D2B79F5)>>>0); t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }
const one = a => a[Math.floor(rr()*a.length)], AB36 = 'abcdefghijklmnopqrstuvwxyz0123456789';
const gid = () => { let g=''; for(let i=0;i<5;i++) g+=AB36[Math.floor(rr()*36)]; return g; };
const sorted = o => JSON.stringify(o, Object.keys(o).sort()), T0 = Date.now(), SEATS = ['A','B'];
const throws = (f, m) => { let t = false; try{ f(); }catch(e){ t = true; } ok(t, m); };
const GAMES_X = typeof GAMES==='number' ? GAMES : 50, GREEDY_X = typeof GREEDY==='number' ? GREEDY : 100;

// ---------- invariants ----------
function invariants(S, tag){
  const X = S.X, seen = {}, put = (id,w) => { ok(!seen[id], tag+' '+id+' twice: '+seen[id]+', '+w); seen[id] = w; };
  SEATS.forEach(w => { S.P[w].cards.forEach(id => { ok(E.CARDS[id], tag+' add-on card in a city list '+id); put(id,'city '+w); }); X[w].env.concat(X[w].sct).forEach(id => { ok(EX.CARDS[id], tag+' '+id); put(id,w); });
    ok(Number.isInteger(S.P[w].coins) && S.P[w].coins>=0, tag+' coins '+S.P[w].coins); });
  S.discard.forEach(id => { ok(E.CARDS[id], tag+' add-on card in the discard pile'); put(id,'discard'); });
  S.slots.forEach(s => { if(!s.t) put(s.c,'slot'); });
  if(S.age){ ok(S.slots.length===20 && new Set(S.slots.map(s => s.c)).size===20, tag+' 20 different cards');
    const n = t => S.slots.filter(s => (E.CARDS[s.c]||EX.CARDS[s.c]).t===t).length;
    if(S.x&2) ok(n('sci')===Object.values(E.CARDS).filter(c => c.t==='sci' && c.a===S.age).length, tag+' every green card of the age is there');
    ok(n('env')===(S.x&2 ? [4,5,4][S.age-1] : 0), tag+' envoys in the age '+n('env')); ok(n('sct')===(S.x&1 && S.age===3 ? 3 : 0) && n('gld')===(!(S.x&1) && S.age===3 ? 3 : 0), tag+' sanctuaries / guilds'); }
  if(S.x&1){
    const gods = X.sh.filter(Boolean).map(p => p.g); ok(new Set(gods).size===gods.length && gods.every(g => EX.GODS[g]), tag+' gods in the shrine');
    X.sh.forEach(p => { if(p) ok(p.o===EX.GODS[p.g].o && !!p.up===(S.age>1), tag+' place'); });
    if(S.age>1) ok(gods.length===6, tag+' six gods');
    const om = X.A.om.concat(X.B.om), left = Object.values(X.on).filter(v => typeof v==='string'); ok(!S.age || (new Set(om.concat(left)).size===5 && om.length+left.length===5), tag+' five omens'); if(S.age>1) ok(om.length===5, tag+' all omens found');
    Object.keys(X.on).forEach(i => ok(!S.slots[i].up && !S.slots[i].t, tag+' token on an open card'));
    SEATS.forEach(w => X[w].gods.forEach(g => ok(X.sh.some(p => p.g===g && p.used===w), tag+' god answered')));
  } else ok(!X.sh && !S.X.A.gods.length, tag+' no oracle');
  if(S.x&2){
    X.ch.forEach((c,n) => { const a=X.mk.A[n], b=X.mk.B[n]; ok(a>=0 && b>=0 && c.h===(a>b?'A':b>a?'B':null), tag+' holder of '+n); ok(!c.h || c.up, tag+' law up'); ok(EX.LAWS[c.l].p===EX.HALLS[n].p, tag+' law in its pair'); });
    ok(new Set(X.ch.map(c => c.l)).size===6, tag+' six laws'); const pl = X.pk.concat(X.A.plots.map(p=>p.id), X.B.plots.map(p=>p.id), X.sprung.map(p=>p.id), S.phase==='pending' && S.pending[0].k==='plot' ? S.pending[0].opts : []);
    ok(pl.length===8 && new Set(pl).size===8, tag+' eight plots '+pl); ok(X.env.map(a => a.filter(id => EX.CARDS[id].role==='speaker' && !EX.CARDS[id].p).length).join()==='0,1,1' && new Set([].concat(...X.env)).size===13, tag+' the two speakers without a pair come in Age II and in Age III');
    SEATS.forEach(w => ok(EX.held(S,w)<6 || (S.winner && S.phase==='over'), tag+' six chambers without a winner'));
  } else ok(!X.ch, tag+' no council');
  if(S.x&4){
    const M = X.meet, h = X.hire, k = S.phase==='hire' ? h.age-1 : S.phase==='draft' || S.phase==='meet' ? 0 : S.phase==='over' && h ? h.age-1 : S.age, done = w => k+(h && h.step>(w===S.cur?0:1) ? 1 : 0);
    ok(M.pool.length===8 && new Set(M.pool).size===8 && M.pool.every(id => EX.PEOPLE[id]), tag+' eight people'); ok((S.phase==='hire')===!!h || S.phase==='over' || (h && S.phase==='pending' && S.pending[0].k==='oust'), tag+' hire state');   // (a hired general may have reached a mark of the council)
    SEATS.forEach(w => { const p = X[w], mine = M.pool.filter(id => M.who[id]===w); ok(mine.length===EX.MEET_SEQ.slice(0,M.step).filter(s => s===w).length, tag+' picks of '+w); ok(p.hold.concat(p.ntb).every(id => mine.includes(id)) && new Set(p.hold.concat(p.ntb)).size===p.hold.length+p.ntb.length, tag+' people of '+w);
      if(M.step===8) ok(p.hold.length===4-done(w) && p.ntb.length<=done(w), tag+' '+w+' decided once before each age: '+p.hold.length+' '+done(w)); });
  } else ok(!X.meet && !X.A.hold, tag+' no people');
  ok(!X.stay || S.phase==='pending' || S.phase==='over', tag+' stay left behind');
  ok((S.phase==='pending')===(S.pending.length>0), tag+' pending'); if(S.phase!=='over') ok(!S.winner && SEATS.includes(E.actor(S)), tag+' actor'); else ok(S.winner && S.score, tag+' winner');
  if(S.phase==='over'){ SEATS.forEach(w => { const s = S.score[w]; ok(s.total===Object.keys(s).filter(k => k!=='total').reduce((a,k) => a+s[k],0), tag+' score total'); ok(('god' in s)===!!(S.x&1) && ('cou' in s)===!!(S.x&2) && ('ntb' in s)===!!(S.x&4), tag+' score lines'); }); }
}
// Nothing hidden from a seat may stand in the log, the effects, or anything else both screens show.
const word = (t, w) => new RegExp('(^|[^A-Za-z])'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'([^A-Za-z]|$)').test(t);
function noLeaks(S, tag){
  [null,'A','B'].forEach(seat => { const L = EX.secrets(S,seat); if(!L.length) return;
    const t = JSON.stringify(S.log.map(l => l.t))+JSON.stringify(S.fx)+JSON.stringify(EX.view(S,seat)); L.forEach(x => ok(!word(t,x.id) && !word(t,x.n), tag+' '+(seat||'the table')+' can read '+x.n)); });
}

// ---------- random games ----------
const cover = {};
for(const x of [1,2,3,4,5,6,7]) for(let g=0; g<GAMES_X; g++){
  const hostSeat = one(SEATS), G = {gid:gid(), hostSeat, names:{A:'Ann',B:'Bo'}, moves:[], x}, tag0 = 'x'+x+' '+G.gid, lean = one(['any','any','any','council','war','science']), leader = one(SEATS);      // (one player goes for something, the other plays anything)
  let S = P.start(G), chk = [], undone = false; ok(S.x===x && P.stateHash(S)!==P.stateHash(P.start({gid:G.gid,names:G.names})), tag0+' the add-ons are in the hash from the start');
  for(let guard=0; guard<900; guard++){
    const tag = tag0+' #'+G.moves.length; invariants(S,tag); if(!undone) noLeaks(S,tag);
    let a; if(S.hist.length && rr()<.02 && G.moves.length<300){ a = {type:'revert',by:one(['A','B',null])}; undone = true; }
    else if(S.phase==='over') break;
    else { const L = EX.legal(S), who = E.actor(S); ok(L.length, tag+' no legal move'); const w = L.map(m => who===leader && lean==='council' && m.type==='chamber' ? (S.X.ch[m.n].h===who ? 1 : 30) : ({discard:.5,build:3,wonder:1.6,call:2.5,tuck:1.2,spring:6}[m.type]||1)*
        (m.type==='build' && who===leader && ((lean==='council' && (EX.CARDS[S.slots[m.i].c]||{}).t==='env') || (lean==='war' && (E.CARDS[S.slots[m.i].c]||{}).sh) || (lean==='science' && (E.CARDS[S.slots[m.i].c]||{}).sci)) ? 12 : 1));
      let z = rr()*w.reduce((p,q) => p+q,0); a = L[L.length-1]; for(let i=0;i<L.length;i++) if((z -= w[i])<=0){ a = L[i]; break; } }
    const c = P.encode(S,a), back = P.decode(S,c); ok(/^[0-9a-z][0-9a-zA-Z-]{0,2}$/.test(c), tag+' code '+c);
    ok(sorted(back)===sorted(a.type==='revert' ? {type:'revert',by:a.by||null} : a), tag+' round trip '+JSON.stringify(a)+' '+c+' '+JSON.stringify(back));
    const h0 = P.stateHash(S), k = S.phase==='pending' ? a.type+'/'+S.pending[0].k : a.type; let N; try{ N = E.apply(S,back); }catch(e){ ok(false, tag+' legal move threw '+e.message+' '+JSON.stringify(a)+' '+JSON.stringify(S.pending)); break; }
    ok(P.stateHash(S)===h0, tag+' apply changed its input'); cover[k] = (cover[k]||0)+1;
    if(['build','discard','wonder','tuck','call'].includes(a.type)){ const l = N.log.find(x => x.v===N.v); ok(l && !/^finds /.test(l.t) && !N.log.some(x => x.late), tag+' the log tells the move before what it turned up: '+(l&&l.t)); }
    if(a.type==='hire') cover['hire '+S.X[E.actor(S)].hold[a.n]] = 1;
    if(a.type==='call') cover['god '+S.X.sh[a.n].g] = 1; if(a.type==='spring') cover['plot '+S.X[E.actor(S)].plots[a.j].id] = 1;
    if(a.type==='revert') cover.undo = 1; if(N.fx.some(f => f.k==='breakin')) cover.breakin = 1;
    // a code that doesn't fit has to throw, never play something else or break the state
    if(rr()<.08) for(let j=0;j<4;j++){ const junk = one('ogfherclvnqzyaij'.split(''))+one(['','0','1','5','7','9','z'])+one(['','0','3','l','r','9']); let M = null; try{ M = P.decode(S,junk); M = E.apply(S,M); }catch(e){ M = null; }
      if(M) ok(EX.legal(S).some(m => P.encode(S,m)===junk), tag+' junk code played: '+junk); }
    G.moves.push(c); chk.push(P.check(N)); S = N;
  }
  ok(S.phase==='over', tag0+' did not finish'); if(S.winner) cover['x'+x+' '+S.winner.how] = (cover['x'+x+' '+S.winner.how]||0)+1;
  ok(P.stateHash(P.replay(G))===P.stateHash(S), tag0+' replay'); const mid = Math.floor(G.moves.length/2); let R = P.replay(G,mid), O = P.start(G);
  for(let i=mid;i<G.moves.length;i++) R = E.apply(R,P.decode(R,G.moves[i])); ok(P.stateHash(R)===P.stateHash(S), tag0+' replay from the middle');
  for(let i=0;i<G.moves.length;i++){ const m = P.parse(P.msgM(G,i,chk[i])); ok(P.msgM(G,i,chk[i]).length<=16 && m && m.code===G.moves[i] && m.i===i, tag0+' M line'); O = E.apply(O,P.decode(O,m.code)); if(P.check(O)!==m.chk){ ok(false, tag0+' second device out of step at '+i); break; } }
  const n = P.msgN(G), p = P.parse(n); ok(n.length<=16 && p && p.hostSeat===hostSeat && p.x===x && !p.newer && p.name==='Ann Bo'.split(' ')[hostSeat==='A'?0:1], tag0+' N '+n);
}
if(GAMES_X>=50){ Object.keys(EX.PEOPLE).forEach(g => ok(cover['hire '+g], 'coverage: nobody hired '+g)); Object.keys(EX.GODS).forEach(g => ok(cover['god '+g], 'coverage: nobody called on '+g)); Object.keys(EX.PLOTS).forEach(g => ok(cover['plot '+g], 'coverage: nobody sprang '+g));
  ['chamber/speak','chamber/oust','chamber/swap','shift/scheme','draw/scheme','keep/plot','deed/deed','raise/raise','forge/forge','ruin/ruin','free/free','omen/omen','destroy/destroy','token/token','token/library','undo','breakin','x1 civil','x2 civil','x3 civil','x4 civil','x7 civil','meet','hire','send'].forEach(k => ok(cover[k], 'coverage: no '+k)); }
print('random games: '+7*GAMES_X+' in '+(Date.now()-T0)+' ms; '+['x1','x2','x3','x4','x5','x6','x7'].map(x => x+' '+['military','science','council','civil'].map(h => h+' '+(cover[x+' '+h]||0)).join(', ')).join(' | '));

// ---------- the invite ----------
(function(){
  const G = {gid:'k3x9q', hostSeat:'B', names:{A:'Alice',B:'Bobby'}, moves:[]};
  ok(P.msgN(G)==='Nk3x9q1BBobby', 'plain N'); G.x = 0; ok(P.msgN(G)==='Nk3x9q1BBobby', 'plain N with x 0'); G.x = 1; ok(P.msgN(G)==='Nk3x9q2DBobby', 'Oracle N'); G.x = 3; G.hostSeat = 'A'; ok(P.msgN(G)==='Nk3x9q4CAlice', 'both N'); G.x = 7; ok(P.msgN(G)==='Nk3x9q8CAlice', 'all three N');
  const old = t => /[AB]/.test(t.slice(6)[1]); ok(!old(P.msgN(G)), 'a copy from before the add-ons reads it as junk');
  let p = P.parse('Nk3x9q1ABo'); ok(p.hostSeat==='A' && !p.x && !p.newer, 'plain parse'); p = P.parse('Nk3x9q3DBo'); ok(p.x===2 && p.hostSeat==='B' && !p.newer, 'Council parse');
  p = P.parse('Nk3x9q5CBo'); ok(p.x===4 && !p.newer, 'Notables parse'); p = P.parse('Nk3x9q9CBo'); ok(p && p.newer && p.hostSeat==='A', 'an option from a newer build is flagged'); p = P.parse('NK3x9q5CBo'); ok(p===null, 'junk'); ok(P.parse('Nk3x9q1CBo')===null && P.parse('Nk3x9q0CBo')===null && P.parse('Nk3x9q!CBo')===null && P.parse('Nk3x9q2EBo')===null, 'junk N');
  throws(() => E.newGame({gid:'k3x9q',x:8}), 'an unknown add-on throws'); const S = E.newGame({gid:'k3x9q'}); ok(S.x===undefined && S.X===undefined, 'a plain state has no add-on fields');
  ['g00','f0','c0','o00','z0','q00','l','n0','v0r','y0','h0','e0','r0','a0','i0','j0'].forEach(c => throws(() => E.apply(S,P.decode(S,c)), 'plain game plays '+c));
  let T = P.start({gid:'k3x9q',names:{A:'a',B:'b'},x:3}); while(T.phase==='draft') T = E.apply(T,EX.legal(T)[0]); ok(JSON.stringify(T.P.A)===JSON.stringify(T.P.A) && T.age===1, 'draft');
  ok(JSON.stringify(E.newGame({gid:'k3x9q'}).draft)===JSON.stringify(E.newGame({gid:'k3x9q',x:3}).draft), 'the wonders of a game code are the same with add-ons');
})();

// ---------- scenes ----------
// A game with these add-ons at the start of an age, both cities empty, 20 coins each, player A to move; the card at the open
// place 0 can be set. Then whatever the scene needs.
function scene(x, age, f){
  let S = P.start({gid:'scene',names:{A:'Ann',B:'Bo'},x}); while(S.phase==='draft') S = E.apply(S,EX.legal(S)[0]);
  while(S.age<age || S.phase!=='play'){ const L = EX.legal(S); S = E.apply(S, S.phase==='play' ? L.find(m => m.type==='discard') : L[0]); }
  S = JSON.parse(JSON.stringify(S)); SEATS.forEach(w => { Object.assign(S.P[w],{coins:20,cards:[],tok:[]}); Object.assign(S.X[w],{off:[],env:[],plots:[],gods:[],sct:[]}, S.x&4?{ntb:[]}:{}); }); Object.assign(S,{cur:'A',lastTurn:'B',mil:0,discard:[],hist:[],log:[]}); S.loot = {A2:0,A5:0,B2:0,B5:0};
  if(S.x&2) SEATS.forEach(w => S.X.mk[w] = [0,0,0,0,0,0]), S.X.ch.forEach(c => { c.h = null; });
  if(f) f(S); return S;
}
const go = (S, ...as) => as.reduce((s,a) => E.apply(s,a), S), top1 = (S,id) => { const i = E.accessibleList(S)[0]; S.slots[i].c = id; return i; };
const at = (S,g,n=2) => { S.X.sh = S.X.sh.map((p,k) => k===n ? {g,o:EX.GODS[g].o,by:null,up:1,used:null} : p && p.g===g ? {g:'nike',o:'W',by:null,up:1,used:null} : p); return n; };
const callG = (g, f, n=2) => { const S = scene(1,2,s => { at(s,g,n); if(f) f(s); }); return [S, () => go(S,{type:'call',n,m:0})]; };
const total = (S,w) => E.scoreOf(S,w).total;
const setLaw = (S,l,n) => { const k = S.X.ch.findIndex(c => c.l===l); if(k>=0 && k!==n) S.X.ch[k].l = S.X.ch[n].l; S.X.ch[n].l = l; S.X.ch[n].up = 1; };
const heldBy = (S,l,w) => { const n = EX.HALLS.findIndex(h => h.p===EX.LAWS[l].p); setLaw(S,l,n); S.X.mk[w][n] = 1; S.X.ch[n].h = w; return n; };

(function oracle(){
  // omens
  let S = scene(1,1), i = +Object.keys(S.X.on)[0], o = S.X.on[i]; ok(Object.keys(S.X.on).length===5 && Object.values(S.X.on).sort().join('')==='CKSTW', 'five omens on face-down cards');
  let g = 0; while(S.X.on[i]!==undefined && g++<40){ const j = E.accessibleList(S).find(j => S.slots[j].r>S.slots[i].r) ?? E.accessibleList(S)[0]; const w = E.actor(S); S = E.apply(S,{type:'discard',i:j}); while(S.phase==='pending' && S.X.on[i]!==undefined) S = E.apply(S,EX.legal(S)[0]); if(S.X.on[i]===undefined) ok(S.X[w].om.includes(o), 'whoever turned the card up has the omen'); }
  const pd = S.pending.find(p => p.k==='omen'), W = pd.who; ok(pd && pd.opts.length===2 && pd.opts.every(x => EX.GODS[x].o===pd.o), 'two gods of the omen’s order');
  ok(EX.view(S,W).opts && !EX.view(S,E.opp(W)).opts && !EX.view(S,null).opts && !EX.open(S), 'only the finder sees them');
  const n = S.X.sh.findIndex(p => !p); let T = go(S,{type:'omen',g:1,n}); ok(T.X.sh[n].g===pd.opts[1] && !T.X.sh[n].up && EX.view(T,W).sh[n].g===pd.opts[1] && EX.view(T,E.opp(W)).sh[n].g===null && EX.view(T,null).sh[n].g===null, 'the god lies face down; only its player knows it');
  throws(() => go(S,{type:'skip'}), 'an omen can’t be skipped'); throws(() => go(T,{type:'call',n,m:0}), 'no calls in Age I');
  // prices
  ok([0,1,2,3,4,5].map(n => EX.placeCost('A',n)).join()==='3,4,5,6,7,8' && [0,1,2,3,4,5].map(n => EX.placeCost('B',n)).join()==='8,7,6,5,4,3', 'mirrored prices');
  S = scene(1,2,s => { at(s,'hestia',5); s.X.A.off = [2,4]; }); ok(Object.values(S.X.on).sort().join()==='2,3,4', 'three offerings in Age II');
  T = go(S,{type:'call',n:5,m:2}); ok(T.P.A.coins===16 && T.X.A.off.join()==='2' && T.cur==='B' && T.X.sh[5].used==='A' && T.slots.filter(s=>!s.t).length===20, 'a call costs its place less the offering, takes the turn and no card');
  throws(() => go(T,{type:'call',n:5,m:0}), 'a god answers once'); throws(() => go(S,{type:'call',n:5,m:4}), 'no such offering'); T = go(scene(1,2,s => { at(s,'hestia',0); s.X.A.off = [2,3]; }),{type:'call',n:0,m:3}); ok(T.P.A.coins===20 && !T.X.A.off.length, 'two offerings on one call, no change');
  throws(() => go(scene(1,2,s => { at(s,'hestia',5); s.P.A.coins = 7; }),{type:'call',n:5,m:0}), 'can’t pay');
  // every god
  let [A,f] = callG('thoth'); T = f(); ok(T.pending[0].k==='token', 'Thoth'); T = go(T,{type:'token',t:T.board[0]}); ok(T.P.A.tok.length===1 && T.cur==='B', 'Thoth gives a token');
  [A,f] = callG('seshat',s => s.P.A.cards = ['scribe','herbal','tinker']); T = f(); ok(T.X.A.gods[0]==='seshat' && E.scoreOf(T,'A').god===6, 'Seshat');
  [A,f] = callG('lethe',s => s.P.B.cards = ['scribe','quarry']); T = f(); ok(T.pending[0].k==='destroy', 'Lethe'); throws(() => go(T,{type:'destroy',c:'quarry'}), 'Lethe only green'); T = go(T,{type:'destroy',c:'scribe'}); ok(T.P.B.cards.join()==='quarry' && T.discard.includes('scribe'), 'Lethe discards'); [A,f] = callG('lethe'); throws(f,'Lethe needs a green card');
  [A,f] = callG('hermes'); T = f(); ok(T.P.A.coins===20-5+8 && T.P.B.coins===12, 'Hermes takes 8 at most'); [A,f] = callG('hermes',s => s.P.B.coins = 5); T = f(); ok(T.P.B.coins===3 && T.P.A.coins===17, 'Hermes takes half');
  [A,f] = callG('lakshmi'); T = f(); T = go(T,{type:'discard',i:E.accessibleList(T)[0]}); let j = top1(T,'glasskiln'), c0 = T.P.A.coins; T = go(T,{type:'build',i:j}); ok(T.P.A.coins===c0+1, 'Lakshmi pays 1 a building');
  [A,f] = callG('njord',s => s.P.B.cards = ['quarry','stonepit','cliffq']); ok(E.price(A,'A','S')===6, 'before Njord'); T = f(); ok(E.price(T,'A','S')===1 && E.price(T,'B','S')===2, 'Njord');
  [A,f] = callG('hestia',s => s.P.A.cards = ['altar','baths','amphi']); T = f(); ok(E.scoreOf(T,'A').god===6 && E.scoreOf(T,'A').civ===9, 'Hestia'); T.P.A.cards = ['altar','baths','amphi','court','statue','temple','aqueduct']; ok(E.scoreOf(T,'A').god===12, 'Hestia at most 12');
  [A,f] = callG('janus'); T = f(); ok(T.pending[0].k==='free', 'Janus'); j = top1(T,'court'); throws(() => go(T,{type:'free',i:T.slots.findIndex((s,k) => !E.access(T,k))}), 'Janus: open cards only'); T = go(T,{type:'free',i:j}); ok(T.P.A.cards.includes('court') && T.P.A.coins===15 && T.cur==='B', 'Janus builds free');
  [A,f] = callG('concordia',s => s.P.A.cards = ['altar','baths','scribe','herbal','watch','stable','tavern']); T = f(); ok(E.scoreOf(T,'A').god===3, 'Concordia one set'); T.P.A.cards.push('sdepot'); ok(E.scoreOf(T,'A').god===6, 'Concordia two sets');
  [A,f] = callG('ptah',s => s.P.A.won[0] = {id:'w_sph',b:0}); T = f(); let q = EX.ptahQuote(T,'A','w_sph'); ok(T.pending[0].k==='raise' && q.total===4, 'Ptah: two resources fewer '+q.total); T = go(T,{type:'raise',n:0}); ok(T.P.A.won[0].b===1 && T.built===1 && T.P.A.coins===11 && T.cur==='A' && T.slots.filter(s => !s.t).length===20, 'Ptah raises a wonder, and its Play again counts');
  [A,f] = callG('ptah',s => s.P.A.coins = 5); throws(f,'Ptah needs a wonder you can pay for');
  [A,f] = callG('hephaestus',s => { s.P.A.won[0] = {id:'w_col',b:1}; s.P.A.won[1] = {id:'w_pyr',b:1}; s.built = 2; }); T = f(); throws(() => go(T,{type:'forge',n:1}), 'The Pyramids have no power'); T = go(T,{type:'forge',n:0}); ok(T.mil===2 && T.built===2, 'Hephaestus');
  [A,f] = callG('poseidon'); T = f(); T = go(T,{type:'ruin',n:1}); ok(T.P.B.won[1].gone===1 && T.P.A.coins===20-5+4 && !E.canWonder({built:0,P:{B:{won:[T.P.B.won[1]]}}},'B'), 'Poseidon');
  [A,f] = callG('ares',s => s.P.A.cards = ['watch','stable','garrison','palisade']); T = f(); ok(T.mil===3, 'Ares 3 at most'); [A,f] = callG('ares'); throws(f,'Ares needs a red card');
  [A,f] = callG('nike',s => s.mil = 4); T = f(); ok(E.scoreOf(T,'A').god===5 && E.scoreOf(T,'A').mil===5, 'Nike');
  [A,f] = callG('eirene',s => s.mil = -7); T = f(); ok(T.mil===0, 'Eirene'); [A,f] = callG('eirene',s => s.mil = 2); throws(f,'Eirene only from behind');
  // sanctuaries
  S = scene(1,3); ok(S.slots.filter(s => (EX.CARDS[s.c]||{}).t==='sct').length===3, 'three sanctuaries'); j = top1(S,'s_K'); S.X.A.om = ['K']; q = E.cardQuote(S,'A','s_K'); ok(q.ok && q.total===0 && q.omen, 'free with the omen'); T = go(S,{type:'build',i:j}); ok(T.X.A.sct.join()==='s_K' && total(T,'A')===5+Math.floor(20/3), 'one sanctuary');
  T.X.A.sct = ['s_K','s_T']; ok(E.scoreOf(T,'A').sct===12, 'two'); T.X.A.sct.push('s_C'); ok(E.scoreOf(T,'A').sct===21, 'three'); S.X.A.om = []; ok(E.cardQuote(S,'A','s_K').total===10, 'without the omen it costs its resources'); T = go(S,{type:'discard',i:j}); ok(!T.discard.includes('s_K') && T.P.A.coins===22, 'a sold sanctuary leaves the game');
})();

(function council(){
  let S = scene(2,1), T, j;
  ok(S.X.ch.filter(c => !c.up).length===2 && EX.view(S,'A').ch.filter(c => !c.l).length===2, 'two laws face down');
  // speakers
  const take = (id, f) => { const s = scene(2,1,f); const i = top1(s,id); return go(s,{type:'build',i}); };
  T = take('e_tyre'); ok(T.P.A.coins===19 && T.pending[0].k==='speak' && T.X.A.env.length===1 && EX.envoyCost(T,'A')===2, 'a speaker'); throws(() => go(T,{type:'skip'}), 'no skipping');
  let U = go(T,{type:'chamber',n:3}); ok(U.X.mk.A[3]===2 && U.X.ch[3].h==='A' && U.X.ch[3].up===1 && U.cur==='B', '2 in its own pair'); U = go(T,{type:'chamber',n:0}); ok(U.X.mk.A[0]===1, '1 elsewhere');
  T = take('e_delphi'); U = go(T,{type:'chamber',n:0}); ok(U.phase==='pending' && U.pending[0].left===2, 'three chambers'); throws(() => go(U,{type:'chamber',n:0}), 'different chambers'); U = go(U,{type:'chamber',n:5},{type:'chamber',n:2}); ok(U.X.mk.A.join('')==='101001' && U.cur==='B', 'Delphi');
  // schemers
  T = take('e_samos',s => { s.X.mk.B[2] = 2; s.X.ch[2].h = 'B'; }); throws(() => go(T,{type:'shift',n:0,d:1}), 'no marker there'); U = go(T,{type:'shift',n:2,d:-1}); ok(U.X.mk.B[2]===1 && U.X.mk.B[1]===1 && U.X.ch[1].h==='B', 'moves a marker one chamber');
  U = go(T,{type:'draw'}); ok(U.pending[0].k==='plot' && U.pending[0].opts.length===2 && !EX.view(U,'B').opts && EX.view(U,'A').opts, 'two plots, for one pair of eyes'); const kept = U.pending[0].opts[0]; U = go(U,{type:'keep',g:0}); ok(U.X.A.plots[0].id===kept && EX.view(U,'B').plots.A[0].id===null && EX.view(U,null).plots.A[0].id===null && EX.view(U,'A').plots.A[0].id===kept, 'kept face down');
  throws(() => go(U,{type:'tuck',i:E.accessibleList(U)[0],j:0}), 'not the other player’s plot'); U = go(U,{type:'discard',i:E.accessibleList(U)[0]}); throws(() => go(U,{type:'spring',j:0}), 'not before it is prepared');
  j = E.accessibleList(U)[0]; const c0 = U.P.A.coins; U = go(U,{type:'tuck',i:j,j:0}); ok(U.X.A.plots[0].p===1 && U.P.A.coins===c0+2 && U.cur==='B' && !U.discard.includes(U.slots[j].c) && U.slots[j].t===1, 'prepared with a card, which pays as if sold');
  // every plot (sprung on top of the turn)
  const sp = (id, f) => { const s = scene(2,2,s2 => { s2.X.A.plots = [{id,p:1}]; s2.X.pk = s2.X.pk.filter(x => x!==id); if(f) f(s2); }); return go(s,{type:'spring',j:0}); };
  T = sp('march'); ok(T.mil===3 && T.phase==='play' && T.cur==='A' && !T.X.A.plots.length, 'Night March, and the turn goes on');
  T = sp('books',s => s.P.B.coins = 4); ok(T.P.B.coins===0 && T.P.A.coins===24 && T.cur==='A', 'Cooked Books');
  T = sp('deed',s => s.P.B.cards = ['altar','quarry']); throws(() => go(T,{type:'deed',n:0}), 'brown or grey only'); T = go(T,{type:'deed',n:1}); ok(T.P.A.cards.join()==='quarry' && T.P.B.cards.join()==='altar' && T.cur==='A' && T.phase==='play', 'Forged Deed');
  T = sp('whispers',s => { s.X.mk.B[0] = 2; s.X.ch[0].h = 'B'; }); T = go(T,{type:'chamber',n:0},{type:'chamber',n:0}); ok(!T.X.mk.B[0] && T.X.ch[0].h===null && T.phase==='play' && T.cur==='A', 'Whispers');
  T = go(sp('gallery'),{type:'chamber',n:0},{type:'chamber',n:2},{type:'chamber',n:4}); ok(EX.held(T,'A')===3 && T.cur==='A', 'Full Gallery');
  T = go(sp('double',s => { s.X.mk.B[4] = 3; s.X.mk.A[4] = 1; s.X.ch[4].h = 'B'; }),{type:'chamber',n:4}); ok(T.X.mk.A[4]===3 && T.X.mk.B[4]===1 && T.X.ch[4].h==='A', 'Double Agent');
  T = sp('pupil'); ok(T.pending[0].k==='library' && T.pending[0].opts.length===2, 'Secret Pupil'); T = go(T,{type:'token',t:T.pending[0].opts[0]}); ok(T.P.A.tok.length===1 && T.cur==='A', 'keeps one');
  T = sp('plans',s => { s.P.A.won[0] = {id:'w_sph',b:0}; s.P.A.coins = 0; }); T = go(T,{type:'raise',n:0}); ok(T.built===1 && T.cur==='A' && T.phase==='play', 'Stolen Plans'); T = go(T,{type:'discard',i:E.accessibleList(T)[0]}); ok(T.cur==='A', 'its Play again comes after the turn');
  throws(() => sp('whispers'), 'nothing to whisper about');
  T = sp('march',s => { s.P.B.coins = 9; s.X.mk.B[1] = 1; s.X.ch[1].h = 'B'; }); ok(T.phase==='pending' && T.pending[0].k==='oust' && T.pending[0].who==='A' && T.P.B.coins===9, 'a looting mark costs a marker, not coins'); T = go(T,{type:'chamber',n:1}); ok(!T.X.mk.B[1] && T.cur==='A' && T.phase==='play', 'and the turn goes on');
  T = sp('march',s => s.P.B.coins = 9); ok(T.P.B.coins===7, 'with no markers it costs coins'); T = sp('march',s => { s.mil = 3; s.loot.B2 = 1; s.X.mk.B = [0,2,0,0,2,0]; s.X.ch[1].h = s.X.ch[4].h = 'B'; }); ok(T.pending[0].left===2, 'the second mark costs two');
  T = sp('march',s => s.mil = 7); ok(T.phase==='over' && T.winner.how==='military', 'a plot can win the war');
  // laws
  const L = (l,w,f) => scene(2,2,s => { heldBy(s,l,w); if(f) f(s); });
  ok(E.wonderQuote(L('works','A'),'A','w_sph').total===6 && E.wonderQuote(L('works','B'),'A','w_sph').total===8 && E.cardQuote(L('works','A'),'A','court').total===4, 'Builders’ Law');
  S = L('letters','A'); ok(E.symbols(S.P.A,S).has('star') && !E.symbols(S.P.B,S).has('star'), 'Law of Letters');
  ok(E.scoreOf(L('crowns','A',s => s.P.A.cards = ['altar','baths']),'A').cou===4 && E.scoreOf(L('seats','A'),'A').cou===3 && E.scoreOf(L('grain','A'),'A').cou===2, 'Crowns, Seats');
  ok(E.discardValue(L('grain','A'),'A')===4 && E.discardValue(L('grain','A'),'B')===2, 'Grain Law');
  ok(E.price(L('weights','A',s => s.P.B.cards = ['quarry']),'A','S')===2 && E.price(L('weights','A',s => s.P.A.cards = ['sdepot']),'A','S')===1 && E.price(L('weights','A'),'B','S')===2, 'Law of Weights');
  ok(E.scoreOf(L('mint','A'),'A').coin===10 && E.scoreOf(L('mint','A'),'B').coin===6, 'Mint Law');
  const red = s => { const i = top1(s,'walls'); return go(s,{type:'build',i}); }; ok(red(L('levy','A')).mil===3 && red(L('ramparts','B')).mil===1 && red(L('ramparts','A')).mil===2, 'Levy, Ramparts'); S = L('spoils','A'); T = red(S); ok(T.P.A.coins===20-4+3, 'Law of Spoils '+T.P.A.coins);
  // six chambers; and a star that completes the sciences
  T = scene(2,2,s => { s.X.mk.A = [1,1,1,1,1,0]; s.X.ch.forEach((c,n) => { c.h = n<5?'A':null; c.up = 1; }); }); j = top1(T,'e_sparta'); T = go(T,{type:'build',i:j}); U = go(T,{type:'chamber',n:5}); ok(U.phase==='over' && U.winner.how==='council' && U.winner.who==='A' && U.score, 'victory by council');
  T = scene(2,2,s => { setLaw(s,'letters',0); s.P.A.cards = ['scribe','herbal','tinker','wheelw','observ']; }); j = top1(T,'e_thebes'); T = go(T,{type:'build',i:j},{type:'chamber',n:0}); ok(T.phase==='over' && T.winner.how==='science', 'the Star can win by science');
  // take-backs: of a spring, and of an envoy with its choice
  S = scene(2,2,s => { s.X.A.plots = [{id:'march',p:1}]; }); T = go(go(S,{type:'spring',j:0}),{type:'revert',by:'A'}); ok(P.stateHash(T)===P.stateHash(S), 'taking back a spring'); S = scene(2,2); j = top1(S,'e_susa'); T = go(S,{type:'build',i:j},{type:'chamber',n:0},{type:'chamber',n:1},{type:'chamber',n:4},{type:'revert',by:'B'}); ok(P.stateHash(T)===P.stateHash(S), 'taking back an envoy');
  S = scene(1,2,s => at(s,'nike',1)); T = go(S,{type:'call',n:1,m:0},{type:'revert',by:'A'}); ok(P.stateHash(T)===P.stateHash(S), 'taking back a call');
})();

(function notables(){
  // the draft: two rows of four, player 2 first in the first
  let S = P.start({gid:'scene',names:{A:'Ann',B:'Bo'},x:4}), T; ok(S.P.A.coins===9 && S.P.B.coins===9 && P.start({gid:'scene',names:{A:'Ann',B:'Bo'},x:3}).P.A.coins===7, 'nine coins to start with');
  while(S.phase==='draft') S = go(S,EX.legal(S)[0]); ok(S.phase==='meet' && S.age===0 && !S.slots.length, 'people after the wonders'); let who = '';
  throws(() => go(S,{type:'meet',n:4}), 'not from the second row yet'); throws(() => go(S,{type:'hire',n:0}), 'no hiring yet'); while(S.phase==='meet'){ who += E.actor(S); S = go(S,EX.legal(S)[0]); } ok(who==='BAABABBA', 'order of the picks '+who);
  ok(S.phase==='hire' && S.X.hire.age===1 && E.actor(S)==='A' && S.X.A.hold.length===4 && S.X.B.hold.length===4, 'player 1 decides first before Age I');
  // hiring: one or away, once each, the starter first
  const at4 = (age, ids, f, x=4) => { let s = P.start({gid:'scene',names:{A:'Ann',B:'Bo'},x}); while(s.phase!=='hire' || s.X.hire.age<age){ const L = EX.legal(s); s = go(s, s.phase==='play' ? L.find(m => m.type==='discard') : s.phase==='choose' ? {type:'start',who:'A'} : L.find(m => m.type==='send') || L[0]); }
    s = JSON.parse(JSON.stringify(s)); SEATS.forEach(w => { Object.assign(s.P[w],{coins:20,cards:[],tok:[]}); }); s.mil = 0; s.loot = {A2:0,A5:0,B2:0,B5:0}; s.hist = []; s.X.A.hold = ids.map(i => 'n_'+i); if(f) f(s); return s; };
  S = at4(2,['bank','gen','vet']); ok(E.actor(S)==='A' && S.age===1, 'whoever starts the age decides first'); T = go(S,{type:'hire',n:0}); ok(T.P.A.coins===26 && T.X.A.ntb.join()==='n_bank' && T.X.A.hold.length===2 && E.actor(T)==='B' && T.phase==='hire' && T.age===1, 'Crito');
  T = go(T,{type:'send',n:1}); ok(T.phase==='play' && T.age===2 && T.cur==='A' && T.P.B.coins===23 && T.X.B.hold.length===2 && !T.X.B.ntb.length && T.X.hire===null && T.slots.length===20, 'one sent away for 3, then the age begins');
  throws(() => go(T,{type:'hire',n:0}), 'not during an age'); throws(() => go(S,{type:'hire',n:3}), 'nobody there'); throws(() => go(S,{type:'skip'}), 'no skipping'); throws(() => go(at4(2,['gen'],s => { s.P.A.coins = 1; }),{type:'hire',n:0}), 'can’t pay');
  ok(EX.legal(at4(2,['gen','priest','cart'],s => { s.P.A.coins = 0; })).every(m => m.type==='send'), 'without coins someone can always be sent away');
  T = go(at4(2,['capt']),{type:'hire',n:0}); ok(T.mil===1, 'Tarik'); T = go(at4(2,['gen']),{type:'hire',n:0}); ok(T.mil===2 && T.P.A.coins===20-EX.PEOPLE.n_gen.cost, 'Korinna'); T = go(at4(2,['vet']),{type:'hire',n:0}); ok(T.P.A.coins===20-1+2, 'Bato pays 2'); E.kit.military(T,'B',7); ok(T.P.A.coins===21 && T.mil===-7 && T.loot.A2 && T.loot.A5, 'Bato: looting costs nothing');
  T = go(at4(2,['gen'],s => { s.mil = 7; }),{type:'hire',n:0}); ok(T.phase==='over' && T.winner.who==='A' && T.winner.how==='military' && T.score && T.age===1, 'a hired general can win the war, before the age is dealt');
  T = go(at4(2,['gen'],s => { s.mil = 7; }),{type:'send',n:0}); S = JSON.parse(JSON.stringify(T)); S.X.B.hold = ['n_gen']; S.mil = -7; ok(go(S,{type:'hire',n:0}).winner.who==='B', 'and so can the second player’s');
  T = go(at4(3,['mason','tax'],s => { heldBy(s,'mint','B'); s.X.mk.B = s.X.mk.B.map(() => 1); s.X.ch.forEach(c => { c.h = 'B'; }); s.X.mk.A = s.X.mk.A.map(() => 0); },6),{type:'hire',n:0}); ok(T.phase==='hire', 'with the Council on too');
  S = at4(2,['gen'],s => { s.mil = 2; s.X.mk.A = [0,0,0,0,0,0]; s.X.mk.B = [0,2,0,0,0,0]; s.X.ch.forEach((c,n) => { c.h = n===1?'B':null; }); },6); T = go(S,{type:'hire',n:0}); ok(T.phase==='pending' && T.pending[0].k==='oust' && T.pending[0].who==='A' && T.age===1, 'a general reaches a mark of the council: markers first');
  throws(() => go(T,{type:'send',n:0}), 'nobody decides in between'); T = go(T,{type:'chamber',n:1}); ok(T.phase==='hire' && E.actor(T)==='B' && T.X.mk.B[1]===1, 'then the other player decides'); ok(P.stateHash(go(T,{type:'revert',by:'A'}))===P.stateHash(S), 'taking back the general takes back the markers too'); T = go(T,{type:'send',n:0}); ok(T.phase==='play' && T.age===2 && T.cur==='A', 'and the age begins');
  S.X.hire.step = 1; S.cur = 'B'; T = go(S,{type:'hire',n:0},{type:'chamber',n:1}); ok(T.phase==='play' && T.age===2 && T.cur==='B' && !T.X.hire, 'the same when the second player hires the general');
  S = at4(2,['bank']); ok(P.stateHash(go(S,{type:'hire',n:0},{type:'revert',by:'A'}))===P.stateHash(S), 'taking back a hire'); T = go(S,{type:'hire',n:0}); ok(P.stateHash(go(T,{type:'send',n:0},{type:'revert',by:'B'}))===P.stateHash(T), 'and the one that dealt the age');
  // what they do: the same with and without them
  const have = (id, f, x=4, age=2) => { const s = scene(x,age,f); s.X.A.ntb = id ? id.split(' ').map(i => 'n_'+i) : []; return s; }, both = (id, f, g, x) => [f(have('',g,x)), f(have(id,g,x))];
  const card = c => s => E.cardQuote(s,'A',c).total, won = s => E.wonderQuote(s,'A','w_sph').total, eq = (r, a, b, m) => ok(r[0]===a && r[1]===b, m+' '+r);
  eq(both('mason',won),8,6,'Merit'); eq(both('build',card('court')),6,4,'Hesper'); eq(both('build',card('walls')),4,4,'Hesper only blue'); eq(both('smith',card('walls')),4,2,'Dromo'); const gr = Object.values(E.CARDS).find(c => c.t==='sci' && c.a===2 && c.cr.length>1 && !c.cc); { const r = both('tutor',card(gr.id)); ok(r[1]===r[0]-2, 'Ione '+r); }
  eq(both('build mason',card('baths'),s => { s.P.A.tok = ['mason']; }),0,0,'never less than nothing'); ok(E.cardQuote(have('build',s => { s.P.A.tok = ['mason']; }),'A','altar').total===0, 'nothing to save on a free card');
  const pay = (id, f, g, x) => { const [a,b] = both(id, s => { const c = s.P.A.coins; return f(s).P.A.coins-c; }, g, x); return b-a; }, put = (c, more) => s => { const i = top1(s,c); return go(s,Object.assign({type:'build',i},more||{})); };
  ok(pay('tax',put('forum'))===2 && pay('tax',put('court'))===0, 'Sabu'); ok(pay('fore',s => go(s,{type:'wonder',i:E.accessibleList(s)[0],w:'w_pyr'}),s => { s.P.A.won[0] = {id:'w_pyr',b:0}; s.P.A.coins = 30; })===3, 'Rekhmi');
  { const c = Object.values(E.CARDS).find(c => c.free && c.a===2 && c.t==='civ'), src = Object.values(E.CARDS).find(k => k.chain===c.free).id; ok(pay('heir',put(c.id),s => { s.P.A.cards = [src]; })===3 && pay('heir',put(c.id))===0, 'Zaria'); }
  ok(pay('sage',s => { s = put(gr.id)(s); return s.phase==='pending' ? go(s,{type:'token',t:s.board.find(t => t!=='agri' && t!=='urban')}) : s; },s => { const c = gr.id; s.P.A.cards = [Object.values(E.CARDS).find(k => k.sci===E.CARDS[c].sci && k.id!==c).id]; })===4, 'Thea');
  eq(both('auct',s => E.discardValue(s,'A')),2,3,'Gorgo'); const cliff = s => { s.P.B.cards = ['quarry','stonepit','cliffq']; };
  eq(both('carav',s => E.price(s,'A','S'),cliff),6,2,'Yarhib'); eq(both('carav',s => E.price(s,'A','G')),2,2,'Yarhib only brown'); eq(both('cloth',s => E.price(s,'A','G')+10*E.price(s,'A','P')+100*E.price(s,'A','S')),222,211,'Tabit'); eq(both('carav',s => E.price(s,'A','S'),s => { cliff(s); s.P.A.cards = ['sdepot']; }),1,1,'a depot is cheaper still');
  eq(both('carav',s => E.price(s,'A','S'),s => { cliff(s); heldBy(s,'weights','A'); },6),5,1,'and the Law of Weights adds up'); eq(both('cloth',s => E.price(s,'A','G'),s => heldBy(s,'weights','A'),6),1,1,'never less than 1');
  const q = cr => s => E.quote(s,'A',cr,0).total; eq(both('cart',q('WC')),4,2,'Obed: one of them'); eq(both('cart',q('S')),2,2,'Obed: no stone'); eq(both('artis',q('GP')),4,2,'Mahala'); eq(both('artis cart',q('GW')),4,0,'both'); ok(E.price(have('artis'),'B','G')===2, 'what people make doesn’t raise the rival’s price');
  const vp = (id, n, cards, m, f, x) => { const s = have(id,s2 => { s2.P.A.cards = cards; if(f) f(s2); },x); ok(E.scoreOf(s,'A').ntb===n && E.scoreOf(s,'B').ntb===0, m+' '+E.scoreOf(s,'A').ntb); };
  vp('orator',2,['altar','baths'],'Damaris'); vp('libr',2,['scribe','herbal'],'Selka'); vp('drum',2,['watch','stable'],'Iksos'); vp('harbor',2,['tavern','sdepot'],'Naukos'); vp('over',3,['quarry','stonepit','cliffq'],'Hori'); { const g = Object.values(E.CARDS).filter(c => c.t==='man').slice(0,2).map(c => c.id); vp('potter',4,g,'Melita'); }
  vp('priest',4,[],'Tirza',s => { s.P.A.won[0].b = 1; s.P.A.won[1].b = 1; }); const gu = Object.values(E.CARDS).filter(c => c.t==='gld').slice(0,2).map(c => c.id); vp('clerk',8,gu,'Varro'); vp('clerk',4,[],'Varro with a sanctuary',s => { s.X.A.sct = ['s_K']; },5);
  vp('paint',3,['altar','baths','scribe','tavern'],'Iris'); vp('paint',4,['altar','watch'],'Iris counts envoys and sanctuaries',s => { s.X.A.sct = ['s_K']; s.X.A.env = ['e_tyre','e_susa']; },7); vp('orator paint',4,['altar','altar2','scribe'].filter(c => E.CARDS[c]).concat('baths'),'points add up');
  ok(!E.symbols(have('sage tutor libr').P.A,have('sage tutor libr')).size, 'no science symbol from a person'); ok(EX.says('n_clerk',4)==='At the end: 4 points for each guild you have.' && EX.says('n_clerk',5)==='At the end: 4 points for each sanctuary you have.', 'Varro’s words fit the game');
  Object.values(EX.PEOPLE).forEach(m => { ok(m.cost>=0 && m.cost<=4 && m.n && m.d && !E.CARDS[m.id] && !EX.CARDS[m.id], 'person '+m.id); ok([m.less,m.sh,m.coins,m.on,m.sell,m.fix,m.make,m.vp].filter(Boolean).length===1, m.id+' does one thing'); ok(Number.isFinite(EX.prize(have(''),'A',m.id,.7)), 'the coach can judge '+m.id); });
})();
ok(!Object.keys(EX.WONDERS).length && !Object.keys(EX.TOKENS).length && Object.keys(E.CARDS).length===73 && Object.keys(E.WONDERS).length===12 && Object.keys(E.TOKENS).length===10, 'E’s own lists are untouched');
print('scenes done, '+checks+' checks so far, '+fails+' failed');

// ---------- how games end when a simple greedy player (EX.rate, a move ahead, with a little noise) plays itself ----------
let councils = 0;      // (random players never hold six chambers: the thinking one has to show that it happens)
const men = {}, MAN = id => men[id] = men[id] || {row:0,first:0,n:0,hire:0,win:0};
if(GREEDY_X) for(const x of [0,1,2,3,4,5,6,7]){
  const R = {military:0,science:0,council:0,civil:0}, sum = {calls:0,envoys:0,plots:0,sprung:0,pts:0,gap:0,held:0,moves:0,sct:0,first:0,hired:0,sent:0,ntb:0}, gods = {}; const t1 = Date.now();
  for(let g=0; g<GREEDY_X; g++){
    const G = {gid:gid(),names:{A:'Ann',B:'Bo'},x,moves:[]}; let S = P.start(G), n = 0; const by = {};
    while(S.phase!=='over' && n++<400){ const L = EX.legal(S); let a = L[0]; if(L.length>1){ let bv = -1e9; for(const m of L){ const v = EX.rate(S,m)+rr()*1.2; if(v>bv){ bv = v; a = m; } } }
      if(a.type==='meet'){ const M = S.X.meet; MAN(M.pool[a.n]).n++; if(M.step%4===0){ EX.meetOptions(S).forEach(id => MAN(id).row++); MAN(M.pool[a.n]).first++; } } if(a.type==='hire'){ sum.hired++; by[S.X[E.actor(S)].hold[a.n]] = E.actor(S); } if(a.type==='send') sum.sent++;
      if(a.type==='call'){ sum.calls++; const k = S.X.sh[a.n].g; gods[k] = (gods[k]||0)+1; } if(a.type==='keep') sum.plots++; if(a.type==='spring') sum.sprung++;
      if(S.hist.length>1) S.hist = S.hist.slice(-1); G.moves.push(P.encode(S,a)); S = E.apply(S,a); }
    if(x){ invariants(S,'greedy '+G.gid); ok(P.stateHash(P.replay(G))===P.stateHash(S), 'greedy '+G.gid+' replay'); if(S.winner.how==='council') councils++; }
    ok(S.phase==='over', 'greedy game did not finish'); R[S.winner.how]++; sum.moves += n; if(S.winner.who==='A') sum.first++;
    if(S.winner.how==='civil'){ sum.pts += (S.score.A.total+S.score.B.total)/2; sum.gap += Math.abs(S.score.A.total-S.score.B.total); }
    for(const id in by){ MAN(id).hire++; MAN(id).win += S.winner.who===by[id] ? 1 : S.winner.who==='tie' ? .5 : 0; } if(x&4 && S.winner.how==='civil') sum.ntb += (S.score.A.ntb+S.score.B.ntb)/2;
    if(x){ sum.envoys += S.X.A.env.length+S.X.B.env.length; sum.sct += S.X.A.sct.length+S.X.B.sct.length; if(x&2) sum.held += Math.max(EX.held(S,'A'),EX.held(S,'B')); } }
  const pct = k => Math.round(100*R[k]/GREEDY_X), av = k => (sum[k]/GREEDY_X).toFixed(1), c = R.civil||1;
  print('greedy x='+x+' ('+(['Oracle','Council','Notables'].filter((_,i) => x>>i&1).join(' + ')||'no add-on')+'), '+GREEDY_X+' games: points '+pct('civil')+'%, military '+pct('military')+'%, science '+pct('science')+'%, council '+pct('council')+'%; player 1 wins '+Math.round(100*sum.first/GREEDY_X)+'%; average '+(sum.pts/c).toFixed(0)+' points, gap '+(sum.gap/c).toFixed(0)+
    (x&1 ? '; calls '+av('calls')+', sanctuaries '+av('sct') : '')+(x&2 ? '; envoys '+av('envoys')+', plots kept '+av('plots')+', sprung '+av('sprung')+', most chambers held '+av('held') : '')+(x&4 ? '; hired '+av('hired')+', sent away '+av('sent')+', '+(sum.ntb/c).toFixed(1)+' points from them' : '')+' ('+Math.round((Date.now()-t1)/GREEDY_X)+' ms a game)');
  if(x&1) print('   calls by god: '+Object.keys(EX.GODS).map(g => g+' '+(gods[g]||0)).join(', '));
}
if(GREEDY_X){ const L = Object.keys(EX.PEOPLE).map(id => [id.slice(2),MAN(id)]); print('   notables, all sets together: name, first pick of the rows they lay in, hired out of times picked, games won by whoever hired them\n   '+L.sort((a,b) => b[1].win/(b[1].hire||1)-a[1].win/(a[1].hire||1)).map(([n,m]) => n+' '+Math.round(100*m.first/(m.row||1))+'% '+Math.round(100*m.hire/(m.n||1))+'% '+Math.round(100*m.win/(m.hire||1))+'%').join(' | ')); }
if(GREEDY_X>=100) ok(councils, 'coverage: no victory by council');
print(fails ? fails+' FAILED of '+checks : 'ADDON TESTS PASSED ('+checks+' checks)');
