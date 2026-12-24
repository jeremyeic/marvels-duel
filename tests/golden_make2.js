// Records games of the full rules (rules 2) with every mix of add-ons and sides, and duels with every mix of add-ons, as they
// were on the day they went live. tests/run_golden.py plays them again and compares, computer players' choices included.
var out = {duel:[], grand:[]};
var seed = 20261224; function rr(){ seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
var AB = 'abcdefghijklmnopqrstuvwxyz0123456789', gid = function(){ var g=''; for (var i=0;i<5;i++) g += AB[Math.floor(rr()*36)]; return g; };
var one = function(a){ return a[Math.floor(rr()*a.length)]; };
for (var x=1; x<=7; x++) for (var d=0; d<14; d++){
  var g=gid(), S=E.newGame({gid:g,a:'Ann',b:'Bo',created:0,x:x}), mv=[], chk='', hs=[], stop = d%5===4 ? 10+Math.floor(rr()*60) : 999;
  while (S.phase!=='over' && mv.length<stop){ var L=EX.legal(S), b=EX.best(S), a = b && rr()<0.4 ? b.a : one(L); if(mv.length>14 && rr()<0.015) a={type:'revert',by:null};
    var c=P.encode(S,a); S=E.apply(S,P.decode(S,c)); mv.push(c); chk+=P.check(S); if(mv.length%10===0) hs.push(P.stateHash(S)); }
  out.duel.push({gid:g, x:x, moves:mv.join(' '), chk:chk, hs:hs.join(' '), end:P.stateHash(S), over:S.phase==='over'?S.winner.who+S.winner.how:null});
}
for (var x=0; x<8; x++) for (var n=3; n<=7; n++) for (var k=0; k<3; k++){
  var o={gid:gid(), n:n, rules:2, x:x, side:'rsm'[(k+n)%3], names:{}, bots:{}, created:0, moves:{}}, hum = k===0 ? n : 1+Math.floor(rr()*n);
  EG.seatsOf(n).forEach(function(s,i){ o.names[s]='P'+i; if(i>=hum) o.bots[s]=1; else o.moves[s]=[]; });
  var S=EG.newGame(o), chk='', cnt=0, hs=[], stop = (n+k+x)%6===5 ? 8+Math.floor(rr()*60) : 9999;
  while (S.phase!=='over' && cnt<stop){ var w=EG.waiting(S)[0], L=EG.legal(S,w), m=rr()<0.5?EG.botMove(S,w):one(L), c=EG.encode(S,w,m);
    chk+=EG.check(S); S=EG.apply(S,w,EG.decode(S,w,c)); o.moves[w].push(c); cnt++; if(cnt%10===0) hs.push(EG.stateHash(S)); }
  out.grand.push({gid:o.gid, n:n, rules:2, x:x, side:o.side, bots:Object.keys(o.bots).join(''), moves:Object.keys(o.moves).map(function(s){ return s+' '+o.moves[s].join(' '); }), chk:chk, hs:hs.join(' '), end:EG.stateHash(S),
    over:S.phase==='over'?S.winner.who.join('')+' '+S.seats.map(function(s){ return S.score[s].total; }).join(','):null});
}
print(JSON.stringify(out));
