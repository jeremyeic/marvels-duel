// Records finished and unfinished games of the first rules (before rule sets and add-ons): the moves, the check character
// before every move and the state's hash along the way. tests/run_golden.py plays them again and compares.
var out = {duel:[], grand:[]};
var seed = 777; function rr(){ seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
var AB = 'abcdefghijklmnopqrstuvwxyz0123456789', gid = function(){ var g=''; for (var i=0;i<5;i++) g += AB[Math.floor(rr()*36)]; return g; };
var one = function(a){ return a[Math.floor(rr()*a.length)]; };
function duelMoves(S){
  var who=E.actor(S), L=[]; if(!who) return L;
  if(S.phase==='draft') return E.draftOptions(S).map(function(w){ return {type:'draft',w:w}; });
  if(S.phase==='choose') return [{type:'start',who:'A'},{type:'start',who:'B'}];
  if(S.phase==='play'){ var me=S.P[who];
    E.accessibleList(S).forEach(function(i){ if(E.cardQuote(S,who,S.slots[i].c).ok) L.push({type:'build',i:i},{type:'build',i:i}); L.push({type:'discard',i:i});
      if(E.canWonder(S,who)) me.won.forEach(function(w){ if(!w.b&&!w.gone&&E.wonderQuote(S,who,w.id).ok) L.push({type:'wonder',i:i,w:w.id},{type:'wonder',i:i,w:w.id}); }); });
    return L; }
  var pd=S.pending[0];
  if(pd.k==='token') return S.board.map(function(t){ return {type:'token',t:t}; });
  if(pd.k==='library') return pd.opts.map(function(t){ return {type:'token',t:t}; });
  if(pd.k==='maus') return S.discard.map(function(c){ return {type:'maus',c:c}; });
  if(pd.k==='destroy') return S.P[E.opp(who)].cards.filter(function(c){ return E.CARDS[c].t===pd.t; }).map(function(c){ return {type:'destroy',c:c}; });
  return L;
}
for (var d=0; d<120; d++){
  var g={gid:gid(), names:{A:'Ann',B:'Bo'}, created:0, moves:[]}, S=E.newGame({gid:g.gid,a:'Ann',b:'Bo',created:0}), chk='', hs=[], stop = d%4===3 ? 10+Math.floor(rr()*50) : 999;
  while (E.actor(S) && g.moves.length<stop){ var L=duelMoves(S); if(!L.length) L=[{type:'skip'}]; if(g.moves.length>12 && rr()<0.02) L=[{type:'revert',by:null}];
    var a=one(L), c=P.encode(S,a); S=E.apply(S,a); g.moves.push(c); chk+=P.check(S); if(g.moves.length%10===0) hs.push(P.stateHash(S)); }
  out.duel.push({gid:g.gid, moves:g.moves.join(' '), chk:chk, hs:hs.join(' '), end:P.stateHash(S), over:S.phase==='over'?S.winner.who+S.winner.how:null});
}
for (var n=3; n<=7; n++) for (var k=0; k<24; k++){
  var o={gid:gid(), n:n, names:{}, bots:{}, created:0, moves:{}}, hum = k%4===0 ? n : 1+Math.floor(rr()*n);
  EG.seatsOf(n).forEach(function(s,i){ o.names[s]='P'+i; if(i>=hum) o.bots[s]=1; else o.moves[s]=[]; });
  var S=EG.newGame(o), chk='', cnt=0, hs=[], stop = k%5===4 ? 6+Math.floor(rr()*40) : 9999;
  while (S.phase!=='over' && cnt<stop){ var w=EG.waiting(S)[0], L=EG.legal(S,w), m=rr()<0.5?EG.botMove(S,w):one(L), c=EG.encode(S,w,m);
    chk+=EG.check(S); S=EG.apply(S,w,m); o.moves[w].push(c); cnt++; if(cnt%10===0) hs.push(EG.stateHash(S)); }
  out.grand.push({gid:o.gid, n:n, bots:Object.keys(o.bots).join(''), moves:Object.keys(o.moves).map(function(s){ return s+' '+o.moves[s].join(' '); }), chk:chk, hs:hs.join(' '), end:EG.stateHash(S),
    over:S.phase==='over'?S.winner.who.join('')+' '+S.seats.map(function(s){ return S.score[s].total; }).join(','):null});
}
print(JSON.stringify(out));
