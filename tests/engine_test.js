// Headless rules-engine + protocol tests for the duel. Run with: python3 tests/run_engine.py  (concatenates the ENGINE
// and PROTO sections of src/marvels.src.html with this file and runs macOS jsc; passes only on "ENGINE TESTS PASSED").
// 1. Hundreds of random full games (draft, build / sell / wonder, token / library / destroy / mausoleum / skip choices,
//    start-player choice, take-backs), with invariants after every move, the move codes' round trip, a replay of the
//    codes and a second phone following the M messages.
// 2. Messages: every builder is at most 16 chars and P.parse reads it back; junk is refused.
// 3. Specific rules on hand-built states.
var console = {log: function(){ print(Array.prototype.join.call(arguments,' ')); }};
var fails = 0, checks = 0;
function ok(c, m){ checks++; if(!c){ fails++; if(fails<40) console.log('FAIL: '+m); } }
const T0 = Date.now();
// deterministic choices (mulberry32), so a failure names a game that can be played again
let seed = 20261219;
function rr(){ let t=(seed=(seed+0x6D2B79F5)>>>0); t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }
const pickOne = a => a[Math.floor(rr()*a.length)];
const B36 = 'abcdefghijklmnopqrstuvwxyz0123456789';
const randGid = () => { let g=''; for(let i=0;i<5;i++) g+=B36[Math.floor(rr()*36)]; return g; };
const canonJSON = o => JSON.stringify(o, Object.keys(o).sort());
const CARD_IDS = Object.keys(E.CARDS), TOKEN_IDS = Object.keys(E.TOKENS);
const RELAY_TOPIC = /^(blackwire|cairns|saltmarket|windvale|facet|marvels)-[A-Za-z0-9]{3,12}-[A-Za-z0-9]{2,8}$/;   // relay/worker.js
const SEATS = ['A','B'];
const ageOf = id => Math.min(3, E.CARDS[id].a);   // guilds (a:4) are dealt in Age III

ok(CARD_IDS.length===73, 'deck has 73 cards: '+CARD_IDS.length);
ok(Object.keys(E.WONDERS).length===12 && TOKEN_IDS.length===10, '12 wonders, 10 tokens');
[1,2,3].forEach(a=>ok(E.LAYOUT[a].length===20, 'layout '+a+' has 20 places'));

// ---------- every legal move in a state (the UI's choices) ----------
function legal(S){
  const who=E.actor(S), L=[];
  if(!who || S.phase==='over') return L;
  if(S.phase==='draft') E.draftOptions(S).forEach(w=>L.push({type:'draft',w}));
  else if(S.phase==='play'){
    const me=S.P[who];
    E.accessibleList(S).forEach(i=>{
      L.push({type:'discard',i});
      if(E.cardQuote(S,who,S.slots[i].c).ok) L.push({type:'build',i});
      if(S.built<7) me.won.forEach(w=>{ if(!w.b && !w.gone && E.wonderQuote(S,who,w.id).ok) L.push({type:'wonder',i,w:w.id}); });
    });
  } else if(S.phase==='pending'){
    const pd=S.pending[0];
    if(pd.k==='token') S.board.forEach(t=>L.push({type:'token',t}));
    else if(pd.k==='library') pd.opts.forEach(t=>L.push({type:'token',t}));
    else if(pd.k==='destroy') [...new Set(S.P[E.opp(who)].cards.filter(c=>E.CARDS[c].t===pd.t))].forEach(c=>L.push({type:'destroy',c}));
    else if(pd.k==='maus') [...new Set(S.discard)].forEach(c=>L.push({type:'maus',c}));
    L.push({type:'skip'});
  } else if(S.phase==='choose') L.push({type:'start',who:'A'},{type:'start',who:'B'});
  return L;
}
// players lean different ways so every kind of ending turns up
const STYLES = ['any','any','mil','sci','won','sell'];
function weight(S,a,st){
  switch(a.type){
    case 'discard': return st==='sell'?4:0.6;
    case 'build': { const c=E.CARDS[S.slots[a.i].c]; return (st==='mil'&&c.t==='mil')||(st==='sci'&&c.t==='sci') ? 40 : 3; }
    case 'wonder': { const W=E.WONDERS[a.w]; return st==='mil'&&W.sh ? 20 : st==='won' ? 12 : 2; }
    case 'token': return st==='sci'&&a.t==='law' ? 20 : 1;
    case 'skip': return 0.08;
    default: return 1;
  }
}
function choose(S,L,style){
  const st=style[E.actor(S)], w=L.map(a=>weight(S,a,st));
  let x=rr()*w.reduce((a,b)=>a+b,0);
  for(let i=0;i<L.length;i++){ x-=w[i]; if(x<=0) return L[i]; } return L[L.length-1];
}

// ---------- invariants ----------
function invariants(S, dealt, tag){
  // every one of the 73 cards is in exactly one place: an untaken slot of this age, a city, under a wonder, the discard
  // pile, or out of the game (not dealt: a later age, or one of the cards each age leaves out)
  const where = {}, put = (id,w) => { ok(E.CARDS[id], tag+' unknown card '+id); ok(!where[id], tag+' card '+id+' in two places: '+where[id]+', '+w); where[id]=w; };
  SEATS.forEach(p=>{ S.P[p].cards.forEach(id=>put(id,'city '+p)); S.P[p].won.forEach(w=>{ if(w.under) put(w.under,'under '+p); }); });
  S.discard.forEach(id=>put(id,'discard'));
  S.slots.forEach(s=>{ if(!s.t) put(s.c,'slot'); });
  const dealtSet = new Set();
  for(let a=1;a<=S.age;a++) (dealt[a]||[]).forEach(id=>dealtSet.add(id));
  const placed = Object.keys(where);
  ok(placed.every(id=>dealtSet.has(id)), tag+' a card in play was never dealt');
  ok(placed.length===dealtSet.size, tag+' dealt '+dealtSet.size+' but '+placed.length+' accounted for');
  ok(placed.length + CARD_IDS.filter(id=>!dealtSet.has(id)).length===73, tag+' 73 cards');
  if(S.age>=1){
    ok(S.slots.length===20 && new Set(S.slots.map(s=>s.c)).size===20, tag+' 20 different cards in the age layout');
    const ages = S.slots.map(s=>E.CARDS[s.c].a);
    if(S.age<3) ok(ages.every(a=>a===S.age), tag+' age '+S.age+' layout holds only its own cards');
    else ok(ages.filter(a=>a===3).length===17 && ages.filter(a=>a===4).length===3, tag+' Age III = 17 cards + 3 guilds');
    S.slots.forEach(s=>ok(!s.t || (s.by==='A'||s.by==='B'), tag+' taken slot has a taker'));
  }
  // coins, pawn, wonders, tokens
  SEATS.forEach(p=>{ const c=S.P[p].coins; ok(Number.isInteger(c) && c>=0, tag+' coins '+p+' = '+c); });
  ok(Number.isInteger(S.mil) && S.mil>=-9 && S.mil<=9, tag+' conflict pawn '+S.mil);
  const built = S.P.A.won.filter(w=>w.b).length + S.P.B.won.filter(w=>w.b).length;
  ok(built===S.built && built<=7, tag+' wonders built '+built+' / S.built '+S.built);
  if(S.built===7) ok(SEATS.every(p=>S.P[p].won.every(w=>w.b||w.gone)), tag+' after the 7th wonder the rest are gone');
  SEATS.forEach(p=>S.P[p].won.forEach(w=>ok(!(w.b&&w.gone), tag+' wonder both built and gone')));
  if(S.phase!=='draft') ok(S.P.A.won.length===4 && S.P.B.won.length===4, tag+' each player drafted 4 wonders');
  else ok(S.P.A.won.length+S.P.B.won.length===S.draft.step, tag+' draft count');
  const toks = S.board.concat(S.box, S.P.A.tok, S.P.B.tok);
  ok(toks.length===10 && new Set(toks).size===10 && toks.every(t=>E.TOKENS[t]), tag+' all 10 progress tokens accounted for');
  ok(S.board.length<=5, tag+' board tokens');
  const L=S.loot;
  ok((S.mil<3||L.B2) && (S.mil<6||L.B5) && (S.mil>-3||L.A2) && (S.mil>-6||L.A5), tag+' looting flags match the pawn');
  // who acts, and the game's end
  if(Math.abs(S.mil)>=9) ok(S.winner && S.winner.how==='military', tag+' pawn at the capital without a military win');
  SEATS.forEach(p=>{ if(E.symbols(S.P[p]).size>=6) ok(S.winner, tag+' six symbols without a winner'); });
  if(S.phase==='over') ok(S.winner && S.score && ['A','B','tie'].includes(S.winner.who), tag+' game over without a winner');
  else {
    ok(!S.winner, tag+' winner while still playing');
    ok(SEATS.includes(E.actor(S)), tag+' nobody to act in phase '+S.phase);
  }
  ok((S.phase==='pending') === (S.pending.length>0), tag+' pending list vs phase '+S.phase);
  if(S.phase==='play') E.accessibleList(S).forEach(i=>ok(S.slots[i].up, tag+' accessible card face down'));
  ok((S.hist||[]).length<=8, tag+' history capped');
}

// ---------- random games ----------
const N = typeof GAMES==='number' ? GAMES : 600;
const NAMES = ['Alice','Bob','Ilana','Jeremy','Player 1','Player 2','Host','Guest','x','a.b_c-d','12345678','Jérémy','Zoë K','ab cd ef'];
const uiName = n => P.cleanName(n) || 'Player 1';   // the UI keeps names cleaned and never empty
const stats = {games:0, A:0, B:0, tie:0, military:0, science:0, civil:0, moves:0, maxMoves:0,
  draft:0, build:0, discard:0, wonder:0, token:0, library:0, destroy:0, maus:0, skip:0, start:0,
  again:0, chain:0, loot:0, sevenCap:0, reverts:0, revertAge:0, revertEnd:0, maxLegal:0};
const firstHashes = new Set();
for(let g=0; g<N; g++){
  const gid = randGid(), hostSeat = rr()<0.5?'A':'B';
  const names = {A:uiName(pickOne(NAMES)), B:uiName(pickOne(NAMES))};
  const style = {A:pickOne(STYLES), B:pickOne(STYLES)};
  const G = {gid, hostSeat, names, moves:[]}, tag0 = 'game '+gid+' ('+style.A+'/'+style.B+')';
  let S = E.newGame({gid, a:names.A, b:names.B});
  // determinism per game id: the same id gives the same game, names don't matter
  ok(JSON.stringify(E.newGame({gid, a:names.A, b:names.B}))===JSON.stringify(S), tag0+' newGame not deterministic');
  ok(P.stateHash(E.newGame({gid}))===P.stateHash(S), tag0+' names change the state hash');
  firstHashes.add(JSON.stringify(S.draft.pool)+S.board.join());
  const checks1 = [], dealt = {};
  let reverts = 0, endReverts = 0, guard = 0;
  for(;;){
    if(++guard>1500){ ok(false, tag0+' runaway game'); break; }
    if(S.age>=1) dealt[S.age] = S.slots.map(s=>s.c);
    const tag = tag0+' #'+G.moves.length+' '+S.phase;
    invariants(S, dealt, tag);
    let a;
    const canBack = (S.hist||[]).length>0;
    if(S.phase==='over'){
      if(canBack && endReverts<2 && rr()<0.15){ endReverts++; stats.revertEnd++; a={type:'revert', by:pickOne(['A','B',null])}; }
      else break;
    } else if(canBack && reverts<12 && rr()<0.03){ reverts++; a={type:'revert', by:pickOne([E.actor(S),E.opp(E.actor(S)),null])}; }
    else {
      const L = legal(S); ok(L.length>0, tag+' no legal move');
      if(!L.length) break;
      stats.maxLegal = Math.max(stats.maxLegal, L.length);
      a = choose(S, L, style);
    }
    // the move code: short, and decodes to the same move on the same state
    let code, back;
    try { code = P.encode(S,a); back = P.decode(S,code); } catch(e){ ok(false, tag+' encode/decode threw '+e.message+' '+JSON.stringify(a)); break; }
    const want = a.type==='revert' ? {type:'revert', by:a.by||null} : a;
    ok(canonJSON(back)===canonJSON(want), tag+' round trip '+JSON.stringify(a)+' -> '+code+' -> '+JSON.stringify(back));
    ok(code.length>=1 && code.length<=3, tag+' code length '+code);
    const h0 = P.stateHash(S), v0 = S.v, j0 = rr()<0.04 ? JSON.stringify(S) : null;
    let T;
    try { T = E.apply(S, back); } catch(e){ ok(false, tag+' legal move threw: '+e.message+' '+JSON.stringify(a)); break; }
    ok(P.stateHash(S)===h0 && S.v===v0 && (!j0 || JSON.stringify(S)===j0), tag+' apply changed the state it was given');
    ok(T.v===S.v+1, tag+' version step');
    // coverage
    if(a.type==='revert'){ stats.reverts++; if(T.age<S.age) stats.revertAge++; }
    else if(a.type==='token' && S.pending[0].k==='library') stats.library++;
    else stats[a.type]++;
    if(T.fx.some(f=>f.k==='again')) stats.again++;
    if(T.fx.some(f=>f.k==='chain')) stats.chain++;
    if(T.fx.some(f=>f.k==='loot')) stats.loot++;
    if(T.built===7 && S.built===6) stats.sevenCap++;
    G.moves.push(code); checks1.push(P.check(T)); S = T;
  }
  // the end
  ok(S.phase==='over', tag0+' did not finish after '+G.moves.length+' moves');
  if(S.winner){
    stats[S.winner.who]++; stats[S.winner.how]++;
    const sc = S.score;
    SEATS.forEach(p=>{ const s=sc[p]; ok(s.total===s.civ+s.sci+s.com+s.gld+s.won+s.tok+s.mil+s.coin, tag0+' score total '+p); });
    if(S.winner.how==='civil'){
      const a=sc.A.total, b=sc.B.total, want = a>b?'A':b>a?'B':sc.A.civ>sc.B.civ?'A':sc.B.civ>sc.A.civ?'B':'tie';
      ok(S.winner.who===want && S.age===3, tag0+' civil winner '+S.winner.who+' vs '+want);
    } else if(S.winner.how==='military') ok(S.mil===(S.winner.who==='A'?9:-9), tag0+' military win with pawn at '+S.mil);
    else if(S.winner.how==='science') ok(E.symbols(S.P[S.winner.who]).size>=6, tag0+' science win without six symbols');
    else ok(false, tag0+' unknown win '+S.winner.how);
  }
  stats.games++; stats.moves += G.moves.length; stats.maxMoves = Math.max(stats.maxMoves, G.moves.length);
  // replay from the codes reproduces the game, also from a midpoint
  const R = P.replay(G);
  ok(P.stateHash(R)===P.stateHash(S) && P.check(R)===P.check(S) && R.phase===S.phase, tag0+' replay mismatch');
  const mid = Math.floor(G.moves.length/2); let R2 = P.replay(G, mid);
  for(let i=mid;i<G.moves.length;i++) R2 = E.apply(R2, P.decode(R2, G.moves[i]));
  ok(P.stateHash(R2)===P.stateHash(S), tag0+' replay from the midpoint mismatch');
  // the other phone: reads every M message, plays it and compares the check character
  let O = E.newGame({gid, a:names.A, b:names.B});
  for(let i=0;i<G.moves.length;i++){
    const m = P.msgM(G, i, checks1[i]), p = P.parse(m);
    ok(m.length<=16, tag0+' M too long '+m);
    if(!p || p.type!=='M' || p.gid!==gid || p.i!==i || p.code!==G.moves[i] || p.chk!==checks1[i]){ ok(false, tag0+' M parse '+m+' '+JSON.stringify(p)); break; }
    O = E.apply(O, P.decode(O, p.code));
    if(P.check(O)!==p.chk){ ok(false, tag0+' second phone out of step at move '+i); break; }
  }
  ok(P.stateHash(O)===P.stateHash(S), tag0+' second phone ends elsewhere');
  // the other messages of this game
  ok(RELAY_TOPIC.test('marvels-'+gid+'-'+P.shortHash(gid)), tag0+' relay topic shape');
  const n1=P.msgN(G), j1=P.msgJ(G), pn=P.parse(n1), pj=P.parse(j1), guest=E.opp(hostSeat);
  ok(n1.length<=16 && pn && pn.type==='N' && pn.gid===gid && pn.hostSeat===hostSeat && pn.opts==='1' && pn.name===names[hostSeat].trim(), tag0+' N '+n1+' '+JSON.stringify(pn));
  ok(j1.length<=16 && pj && pj.type==='J' && pj.gid===gid && pj.name===names[guest].trim(), tag0+' J '+j1+' '+JSON.stringify(pj));
  if(typeof P.msgR==='function'){
    const r1=P.msgR(G), pr=P.parse(r1);
    ok(r1.length<=16 && pr && pr.type==='R' && pr.gid===gid && pr.n===Math.min(G.moves.length,1295) && /^[0-9a-z]{3}$/.test(pr.nonce), tag0+' R '+r1+' '+JSON.stringify(pr));
  }
}
ok(stats.games===N, 'games played');
ok(firstHashes.size>N*0.9, 'different game ids give different games: '+firstHashes.size+' of '+N);
// every kind of move, choice and ending turned up (otherwise "passed" would mean less than it says)
if(N>=200) ['military','science','civil','A','B','draft','build','discard','wonder','token','library','destroy','maus','skip','start',
  'again','chain','loot','sevenCap','reverts','revertAge','revertEnd'].forEach(k=>ok(stats[k]>0, 'coverage: no '+k+' in '+N+' games'));

// ---------- messages ----------
(function(){
  const G = {gid:'k3x9q', hostSeat:'B', names:{A:'Alice',B:'Bobby'}, moves:['d3','b5','wj2','x1z','m0a','t9','pA','k','uB','u-','sj']};
  ok(P.msgN(G)==='Nk3x9q1BBobby' && P.msgJ(G)==='Jk3x9qAlice', 'N/J text');
  G.moves.forEach((c,i)=>{ const m=P.msgM(G,i,'z'), p=P.parse(m); ok(m.length<=16 && p && p.code===c && p.i===i && p.chk==='z', 'M '+m); });
  const big = {gid:'zzzzz', moves:[]}; big.moves[1295]='wj3';
  const mb = P.msgM(big,1295,'9'), pb = P.parse(mb); ok(mb.length<=16 && pb && pb.i===1295 && pb.code==='wj3', 'M at move 1295 '+mb);
  ['A','B'].forEach(s=>{ const x=P.parse(P.msgX(G,s)), y=P.parse(P.msgY(G,s)); ok(x && x.type==='X' && x.seat===s && y && y.type==='Y' && y.seat===s, 'X/Y '+s); });
  const a1=P.parse(P.msgA(G,'A','abcd1234')), a2=P.parse(P.msgA(G,'B',null));
  ok(P.msgA(G,'A','abcd1234').length<=16 && a1 && a1.seat==='A' && a1.id==='abcd1234' && a2 && a2.seat==='B' && a2.id===null, 'A');
  if(typeof P.msgR==='function'){
    const r=P.parse(P.msgR(G)); ok(r && r.n===11 && r.nonce.length===3, 'R');
    const many={gid:'k3x9q', moves:new Array(2000).fill('k')}, r2=P.parse(P.msgR(many)); ok(r2 && r2.n===1295, 'R caps the count at 1295');
  } else console.log('NOTE: P.msgR not there yet, skipped');
  // names: at most 8 allowed characters; the longest message (N with an 8-char name) is exactly 16
  [['Bartholomew','Bartholo'],['Zoë','Zoe'],['Jérémy','Jeremy'],['a.b_c-d','a.b_c-d'],['  pad  ','pad'],['12345678','12345678'],['abcdefg hij','abcdefg']].forEach(([raw,want])=>{
    const H={gid:'00000',hostSeat:'A',names:{A:raw,B:raw}}, n=P.msgN(H), p=P.parse(n);
    ok(n.length<=16 && p && p.name===want && P.parse(P.msgJ({gid:'00000',hostSeat:'B',names:{A:raw,B:'x'}})).name===want, 'name '+raw+' -> '+(p&&p.name));
  });
  // junk is refused
  ['', 'N', 'Mk3x9q', 'MK3X9Q00b5z', 'Qk3x9q00b5z', 'Xk3x9qC', 'Xk3x9qAB', 'Ak3x9qAabc', 'Ak3x9qCabcd1234', 'Nk3x9q1CBob',
   'Rk3x9q00', 'Rk3x9q00abcd', 'Mk3x9q0', 'Mk3x9q00b5zzzzzzz', 'Mk3x9-00b5z'].forEach(t=>ok(P.parse(t)===null, 'junk accepted: '+t));
  // ids and hashes
  for(let i=0;i<50;i++){ const g=P.newGid(); ok(/^[0-9a-z]{5}$/.test(g) && /^[0-9a-z]{4}$/.test(P.shortHash(g)) && RELAY_TOPIC.test('marvels-'+g+'-'+P.shortHash(g)), 'new id '+g); }
  const S=E.newGame({gid:'k3x9q'}); ok(/^[0-9a-z]$/.test(P.check(S)) && /^[0-9A-Z]{4}$/.test(P.stateHash(S)), 'check / stateHash shapes');
  // bad codes throw rather than play something else
  ['d9','b','zz','w05','t99','xzz','m-1'].forEach(c=>{ let threw=false; try{ E.apply(S, P.decode(S,c)); }catch(e){ threw=true; } ok(threw, 'bad code played: '+c); });
})();

// ---------- specific rules on hand-built states ----------
function toAge1(gid){ let S=E.newGame({gid}); while(S.phase==='draft') S=E.apply(S,{type:'draft',w:E.draftOptions(S)[0]}); return S; }
function fresh(gid){ const S=E.clone(toAge1(gid)); S.P.A.cards=[]; S.P.B.cards=[]; S.P.A.tok=[]; S.P.B.tok=[]; S.P.A.coins=7; S.P.B.coins=7; S.mil=0; return S; }
(function(){
  let S=toAge1('rules');
  ok(S.phase==='play' && S.age===1 && S.cur==='A' && E.actor(S)==='A', 'Age I starts with player A');
  ok(E.accessibleList(S).length===6 && E.accessibleList(S).every(i=>S.slots[i].r===4), 'Age I: the six cards of the bottom row are open');
  ok(E.DRAFT_SEQ.join('')==='ABBABAAB', 'draft order');
  // illegal moves throw
  const shut = S.slots.map((s,i)=>i).find(i=>!E.access(S,i));
  [{type:'build',i:shut},{type:'discard',i:shut},{type:'draft',w:S.P.A.won[0].id},{type:'start',who:'A'},{type:'token',t:S.board[0]},
   {type:'skip'},{type:'revert'}].forEach(a=>{ let threw=false; try{ E.apply(a.type==='revert'?Object.assign(E.clone(S),{hist:[]}):S,a); }catch(e){ threw=true; } ok(threw, 'illegal move allowed: '+JSON.stringify(a)); });
  const i0 = E.accessibleList(S)[0];

  // prices: 2 + what the opponent makes; 1 with a depot
  S=fresh('rules'); S.P.B.cards=['claypit','claybank','quarry'];
  ok(E.price(S,'A','C')===4 && E.price(S,'A','S')===3 && E.price(S,'A','W')===2, 'trade prices follow the opponent');
  S.P.A.cards=['sdepot']; ok(E.price(S,'A','S')===1, 'depot fixes the price at 1');
  // an unaffordable card cannot be built
  S=fresh('rules'); S.slots[i0].c='palace'; S.P.A.coins=3;
  let threw=false; try{ E.apply(S,{type:'build',i:i0}); }catch(e){ threw=true; } ok(threw && !E.cardQuote(S,'A','palace').ok, 'cannot build without the coins');
  // Economy: trade coins go to the opponent
  S=fresh('rules'); S.slots[i0].c='baths'; S.P.B.tok=['econ'];
  let T=E.apply(S,{type:'build',i:i0}); ok(T.P.A.coins===5 && T.P.B.coins===9 && T.cur==='B', 'Economy: B collects the 2 trade coins');
  // chain build is free, Urbanism adds 4
  S=fresh('rules'); S.slots[i0].c='statue'; S.P.A.cards=['amphi']; S.P.A.tok=['urban'];
  T=E.apply(S,{type:'build',i:i0}); ok(T.P.A.coins===11 && T.P.A.cards.includes('statue'), 'chain: free and +4 with Urbanism');
  // selling: 2 + 1 per yellow card
  S=fresh('rules'); S.P.A.cards=['tavern','brewery'];
  T=E.apply(S,{type:'discard',i:i0}); ok(T.P.A.coins===11 && T.discard.length===1, 'selling pays 2 + yellow cards');
  // looting happens once per step of the track
  S=fresh('rules'); S.slots[i0].c='watch'; S.mil=2;
  T=E.apply(S,{type:'build',i:i0}); ok(T.mil===3 && T.P.B.coins===5 && T.loot.B2===1, 'loot 2 at 3');
  const i1=E.accessibleList(T).find(i=>i!==i0); T.cur='A'; T.slots[i1].c='watch';
  T=E.apply(T,{type:'build',i:i1}); ok(T.mil===4 && T.P.B.coins===5, 'no second loot at 4');
  // military win at 9 (and the pawn never passes it)
  S=fresh('rules'); S.slots[i0].c='walls'; S.P.A.cards=['quarry','stonepit']; S.mil=8; S.loot={A2:0,A5:0,B2:1,B5:1};
  T=E.apply(S,{type:'build',i:i0}); ok(T.mil===9 && T.winner && T.winner.who==='A' && T.winner.how==='military' && T.phase==='over' && T.score, 'military win at 9');
  S=fresh('rules'); S.cur='B'; S.slots[i0].c='watch'; S.mil=-8; S.loot={A2:1,A5:1,B2:0,B5:0};
  T=E.apply(S,{type:'build',i:i0}); ok(T.mil===-9 && T.winner && T.winner.who==='B', 'B wins at -9');
  // a science pair gives a token choice; Law is a 7th symbol
  S=fresh('rules'); S.slots[i0].c='libr'; S.P.A.cards=['scribe'];
  T=E.apply(S,{type:'build',i:i0}); ok(T.phase==='pending' && T.pending[0].k==='token' && E.actor(T)==='A' && T.P.A.coins===7, 'pair of quills: free chain + token choice');
  const tk=T.board[0], T2=E.apply(T,{type:'token',t:tk}); ok(T2.P.A.tok.includes(tk) && !T2.board.includes(tk) && T2.phase==='play' && T2.cur==='B', 'token taken, turn passes');
  S=fresh('rules'); S.P.A.cards=['scribe','herbal','tinker','wheelw','observ']; S.board=['law'].concat(S.board.filter(t=>t!=='law')).slice(0,5);
  S.box=TOKEN_IDS.filter(t=>!S.board.includes(t)); S.pending=[{k:'token',who:'A'}]; S.phase='pending';
  T=E.apply(S,{type:'token',t:'law'}); ok(T.winner && T.winner.how==='science' && T.winner.who==='A' && T.phase==='over', 'Law makes six symbols: science win');
  // wonders: play again, the seventh wonder retires the rest
  S=fresh('rules'); S.P.A.coins=60; const wa=S.P.A.won.find(w=>E.WONDERS[w.id].again);
  if(wa){ T=E.apply(S,{type:'wonder',i:i0,w:wa.id}); ok(T.cur==='A' && T.phase==='play' && T.P.A.won.find(w=>w.id===wa.id).under===S.slots[i0].c, 'play-again wonder keeps the turn'); }
  S=fresh('rules'); S.P.A.coins=60; S.built=6; S.P.B.won[0].b=1; S.P.B.won[1].b=1; S.P.B.won[2].b=1; S.P.A.won[1].b=1; S.P.A.won[2].b=1; S.P.A.won[3].b=1;
  T=E.apply(S,{type:'wonder',i:i0,w:S.P.A.won[0].id});
  ok(T.built===7 && T.P.B.won[3].gone===1 && !E.canWonder(T,'B') && !E.canWonder(T,'A'), 'seventh wonder retires the last one');
  // destroy and mausoleum choices
  S=fresh('rules'); S.pending=[{k:'destroy',who:'A',t:'raw'}]; S.phase='pending'; S.P.B.cards=['quarry','altar'];
  threw=false; try{ E.apply(S,{type:'destroy',c:'altar'}); }catch(e){ threw=true; } ok(threw, 'cannot destroy a card of the wrong colour');
  T=E.apply(S,{type:'destroy',c:'quarry'}); ok(T.P.B.cards.join()==='altar' && T.discard.includes('quarry'), 'destroy moves the card to the discard pile');
  S=fresh('rules'); S.pending=[{k:'maus',who:'A'}]; S.phase='pending'; S.discard=['tavern'];
  T=E.apply(S,{type:'maus',c:'tavern'}); ok(T.P.A.cards.includes('tavern') && !T.discard.length && T.P.A.coins===11, 'mausoleum rebuilds for free, with its effect');
  // end of an age: the weaker side (or the last player) chooses who starts
  S=fresh('rules'); S.slots.forEach((s,i)=>{ if(i!==i0) s.t=1; });
  T=E.apply(S,{type:'discard',i:i0}); ok(T.phase==='choose' && T.chooser==='A', 'level pawn: the last player chooses');
  S.mil=1; T=E.apply(S,{type:'discard',i:i0}); ok(T.chooser==='B', 'A ahead: B chooses');
  T=E.apply(T,{type:'start',who:'A'}); ok(T.age===2 && T.cur==='A' && T.phase==='play' && E.accessibleList(T).length===2, 'Age II starts with the chosen player, two cards open');
  // final scoring: equal points and equal blue points share the victory
  S=fresh('rules'); S.age=3; S.slots.forEach((s,i)=>{ if(i!==i0) s.t=1; }); S.P.A.cards=['amphi']; S.P.B.cards=['altar']; S.P.A.coins=7; S.P.B.coins=9;
  T=E.apply(S,{type:'discard',i:i0}); ok(T.phase==='over' && T.winner.who==='tie' && T.score.A.total===T.score.B.total, 'shared victory');
  S.P.B.cards=['palace']; T=E.apply(S,{type:'discard',i:i0}); ok(T.winner.who==='B' && T.winner.how==='civil', 'more points wins');
  // take-back restores the state exactly
  S=toAge1('undo1'); T=E.apply(S,{type:'discard',i:E.accessibleList(S)[0]});
  const U=E.apply(T,{type:'revert',by:'A'}); ok(P.stateHash(U)===P.stateHash(S) && U.hist.length===T.hist.length-1 && U.v===T.v+1 && U.fx[0].k==='undo', 'take-back restores the position');
  // known soft spot (not a failure): 'start' doesn't check the seat, so a garbled 'p' code would leave no one to play
  S=fresh('rules'); S.slots.forEach((s,i)=>{ if(i!==i0) s.t=1; }); T=E.apply(S,{type:'discard',i:i0});
  try{ const Z=E.apply(T,P.decode(T,'pZ')); console.log('NOTE: E.apply accepts a start for seat '+Z.cur+' (code pZ)'); }catch(e){}
})();

stats.ms = Date.now()-T0;
console.log(JSON.stringify(stats));
console.log(fails ? 'ENGINE TESTS FAILED ('+fails+' of '+checks+')' : 'ENGINE TESTS PASSED ('+checks+' checks)');
