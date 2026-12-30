// ===== GRAND TABLE: lobby, online and sound sync =====
// Picks are simultaneous, so each seat has its own list of move codes (G.moves = {A:[...], ...}, with the sender's check
// character for each in G.chk) and replay is a scheduler (gBuild): the order picks arrive in doesn't change the result.
// Computer players never send anything: every phone works out their moves itself.
//
// Two devices may choose for the same seat (a player's phone and tablet, or the table device for a card from the discard
// pile). Every device reads one message log, so they all follow one rule, SYNC's rule kept for each seat's list:
//   THE FIRST PICK IN THE LOG FOR (seat, number) THAT FITS COUNTS. It fits when it was made on the state the game has
//   when it is that seat's turn for it (a 'B' line before the M line says which: the state's 4-character hash; an older
//   copy of the game only sends the M line's check character).
// gLog(g) holds what this page has read of the log: the state after the picks that count so far, how many of each seat's
// list those are, and picks that can't be judged yet. Anything after them in G.moves was chosen here and is on its way:
// it gives way to another one that got into the log first, and is sent again until it is there.
// Messages (16 chars max):
//   L host's lobby (tag, name) · Q a phone asks for a seat (tag, name) · P the host seats someone (tag+name, * computer,
//   - empty) · G the host starts (player count + computer seats) · M a move (seat, its index in that seat's list, code,
//   check of the state it was made on) · B before an M: its number in the seat's list and the state it was made on ·
//   A where to push a seat's alerts · R catch-up ("I have this many moves per seat"). T (a switch) is SYNC's.
// The tag is one random character per phone, so two guests with the same name can be told apart.
const gB36 = (n,w) => n.toString(36).padStart(w,'0');
const gTag = () => { const a=new Uint8Array(1); (self.crypto||crypto).getRandomValues(a); return (a[0]%36).toString(36); };
const gNonce = () => { let s=''; const a=new Uint8Array(3); (self.crypto||crypto).getRandomValues(a); for(const x of a) s+=(x%36).toString(36); return s; };
const gSeatsOf = g => EG.SEATS.slice(0, g.n || 7);
const gBotName = s => EG.BOT_NAMES[EG.SEATS.indexOf(s)] || 'Computer';
const gCount = g => Object.values(g.moves||{}).reduce((a,l)=>a+l.length,0);
const gHostSeat = g => gSeatsOf(g).find(s => { const r=(g.roster||{})[s]; return r && !r.bot && r.t===g.hostTag && r.n===g.hostName; }) || null;

// Which rules and add-ons a table has: {rules:1|2, x:add-on bits, side:'r'|'s'|'m'}. Records from before the full rules have none
// of these: the first rules. One character says it all in the L line (1: the first rules, 2 to p: the full rules with each mix of
// add-ons and sides), and the G line of a full-rules table is longer. On purpose: copies of the game from before the full rules
// read only 1 and the short G line, so they leave such a table alone instead of dealing another game.
const gOptsOf = g => ({rules:g.rules===2?2:1, x:g.rules===2?(g.x||0):0, side:g.rules===2?(g.side||'r'):'r'});
const gCleanOpts = o => { o=o||{}; const r=o.rules===1?1:2; return {rules:r, x:r===2?(o.x|0)&7:0, side:r===2 && /^[rsm]$/.test(o.side||'')?o.side:'r'}; };
const gOpts = () => gCleanOpts(LS.get('gopts', null));                        // what this device set up last
const gSaveOpts = o => LS.set('gopts', gCleanOpts(o));
const gSetOpts = (g,o) => { if(o.rules===2) Object.assign(g,{rules:2, x:o.x, side:o.side}); else { delete g.rules; delete g.x; delete g.side; } return g; };
const gOptCode = g => { const o=gOptsOf(g); return o.rules+gB36(o.x,1)+o.side; };
function gReadOpts(t){ const m=/^([0-9a-z])([0-9a-z])([a-z])$/.exec(t); if(!m) return null;
  const x=parseInt(m[2],36); return {rules:+m[1]||0, x, side:m[3], newer:!/^[12]$/.test(m[1]) || x>7 || !/[rsm]/.test(m[3])}; }
const gVer = g => { const o=gOptsOf(g); return o.rules===2 ? gB36(2+o.x*3+'rsm'.indexOf(o.side),1) : '1'; };
const gReadVer = c => { const v=parseInt(c,36); return v===1 ? {rules:1, x:0, side:'r'} : {rules:2, x:Math.floor((v-2)/3), side:'rsm'[(v-2)%3], newer:v<1 || v>25}; };
const gmsgL = g => g.role==='host' ? 'L'+g.gid+gVer(g)+(g.tag||'0')+P.cleanName(g.me||'Host') : 'L'+g.gid+gVer(g)+(g.hostTag||'0')+P.cleanName(g.hostName||'Host');
const gmsgQ = g => 'Q'+g.gid+g.tag+P.cleanName(g.me||'Guest');
const gmsgP = (g,s) => { const r=(g.roster||{})[s]; return 'P'+g.gid+s+(!r?'-':r.bot?'*':r.t+P.cleanName(r.n)); };
const gmsgG = g => 'G'+g.gid+g.n+gB36(gSeatsOf(g).reduce((m,s,i)=>m|((g.bots||{})[s]?1<<i:0),0),2)+(g.rules===2?gOptCode(g):'');
const gmsgM = (g,s,k) => 'M'+g.gid+s+gB36(k,2)+g.moves[s][k]+(((g.chk||{})[s]||[])[k]||'0');
const gmsgB = (g,s,k) => { const h=((g.hs||{})[s]||[])[k]; return h ? 'B'+g.gid+gB36(k,2)+h : null; };
const gmsgBM = (g,s,k) => [gmsgB(g,s,k), gmsgM(g,s,k)].filter(Boolean);        // a pick, and the state it was made on
const gmsgA = (g,s,id) => 'A'+g.gid+s+(id||'-');
const gmsgR = g => 'R'+g.gid+gSeatsOf(g).map(s=>gB36(Math.min(35,((g.moves||{})[s]||[]).length),1)).join('').slice(0, g.started?7:0)+gNonce();
function gParse(t){
  t=String(t||'').trim(); if(t.length<7||t.length>16) return null;
  const type=t[0], gid=t.slice(1,6), r=t.slice(6); if(!/^[0-9a-z]{5}$/.test(gid)) return null;
  if(type==='L'){ if(!/^[0-9a-z]{2}/.test(r)) return null; return {type,gid,o:gReadVer(r[0]),tag:r[1],name:P.cleanName(r.slice(2))||'Host'}; }
  if(type==='Q'){ if(!/^[0-9a-z]/.test(r)) return null; return {type,gid,tag:r[0],name:P.cleanName(r.slice(1))||'Guest'}; }
  if(type==='P'){ if(!/^[A-G]([-*]$|[0-9a-z])/.test(r)) return null; const s=r[0];
    return r[1]==='-'?{type,gid,seat:s,empty:true}:r[1]==='*'?{type,gid,seat:s,bot:true}:{type,gid,seat:s,tag:r[1],name:P.cleanName(r.slice(2))||'Player'}; }
  if(type==='G'){ if(!/^[3-9][0-9a-z]{2}([0-9a-z]{3})?$/.test(r)) return null; const o=r.length>3?gReadOpts(r.slice(3)):{rules:1,x:0,side:'r'}; return o && {type,gid,n:+r[0],mask:parseInt(r.slice(1,3),36),o:Object.assign(o,{newer:o.newer||+r[0]>7})}; }
  if(type==='M'){ if(!/^[A-G][0-9a-z]{2}[a-z][0-9a-z]{0,2}[0-9a-z]$/.test(r)) return null; return {type,gid,seat:r[0],k:parseInt(r.slice(1,3),36),code:r.slice(3,-1),chk:r.slice(-1)}; }
  if(type==='A'){ if(!/^[A-G]([0-9a-z]{8}|-)$/.test(r)) return null; return {type,gid,seat:r[0],id:r[1]==='-'?null:r.slice(1)}; }
  if(type==='R'){ if(!/^[0-9a-z]{3,10}$/.test(r)) return null; return {type,gid,c:[...r.slice(0,-3)].map(ch=>parseInt(ch,36))}; }
  return null;
}

// ---------- game records and state ----------
const gRec = g => Object.assign({gid:g.gid, n:g.n, names:g.names, bots:g.bots||{}, created:0, moves:g.moves||{}}, g.rules===2?gOptsOf(g):{});
// ---- what this page has read of a game's log (a new one after each switch between online and nearby)
const gLogs = new WeakMap();
function gLog(g){
  const v=SYNC.ver(g); let r=gLogs.get(g);
  if(!r || r.ver!==v) gLogs.set(g, r={ver:v, S:null, ok:{}, buf:{}, last:Date.now(), tries:0, stuck:0, asked:0, asks:0});
  return r;
}
const gUnsent = g => gSeatsOf(g).reduce((n,s)=>n+Math.max(0, ((g.moves||{})[s]||[]).length-(gLog(g).ok[s]||0)), 0);
const gCut = (g,s,k) => ['moves','chk','hs'].forEach(f=>{ const L=(g[f]||{})[s]; if(L && L.length>k) L.length=k; });
// A pick from the log. Null when nothing changes here; otherwise {rewrite, lost}: G.moves has changed.
function gHeard(g, m, base){
  const r=gLog(g); if(m.k<(r.ok[m.seat]||0)) return null;                        // that place is taken
  const L=r.buf[m.seat]=r.buf[m.seat]||{}, list=L[m.k]=L[m.k]||[];
  if(list.length<12 && !list.some(e=>e.code===m.code && e.h===base && e.chk===m.chk)) list.push({code:m.code, chk:m.chk, h:base});
  return gDrain(g);
}
// Settle as much as the log allows: whoever is due to choose, in seat order, takes the first pick that fits.
function gDrain(g){
  if(!g.started) return null;
  const r=gLog(g); r.S=r.S||EG.newGame(gRec(g));
  let res=null, more=true; const tell=[];
  while(more){
    more=false; let h=null, c=null;
    for(const s of EG.waiting(r.S)){
      const k=r.ok[s]||0, list=(r.buf[s]||{})[k]; if(!list) continue;
      h=h||EG.stateHash(r.S); c=c||EG.check(r.S);
      for(const e of list){
        if(e.h ? e.h!==h : e.chk!=='0' && e.chk!==c) continue;
        let N; try{ N=EG.apply(r.S,s,EG.decode(r.S,s,e.code)); }catch(_){ continue; }
        ['moves','chk','hs'].forEach(f=>{ g[f]=g[f]||{}; g[f][s]=g[f][s]||[]; });
        const M=g.moves[s];
        if(M[k]!==e.code){ res=res||{rewrite:false, lost:[]};
          if(k<M.length){ res.rewrite=true; for(let j=k;j<M.length;j++) res.lost.push(s+j); gCut(g,s,k); }
          M.push(e.code); }
        g.chk[s][k]=c; g.hs[s][k]=h; if(gTell.delete(g.gid+s+k)) tell.push([r.S,N,s]); r.S=N; r.ok[s]=k+1; delete r.buf[s][k]; more=true; break;
      }
      if(more) break;
    }
  }
  // Something is missing when a pick waits further on than we are, or one from an older copy of the game doesn't fit.
  // (One that says it was made on another state: that device had lost a race, and takes it back itself.)
  const w=EG.waiting(r.S), gap=Object.keys(r.buf).some(s=>Object.keys(r.buf[s]).some(k=>!(w.includes(s) && +k===(r.ok[s]||0) && r.buf[s][k].every(e=>e.h))));
  if(gap) r.stuck=r.stuck||Date.now(); else { r.stuck=0; r.asks=0; }
  if(!gUnsent(g)) r.tries=0;
  if(g===G) tell.forEach(x=>gAlert(...x));
  return res;
}
// Play what G.moves has beyond `used` onto N, in the scheduler's order (first waiting seat with a move to play). A move
// that was made on another state, or can't be played, goes, with everything after it in that seat's list.
function gPlay(g, N, used){
  g.hs=g.hs||{}; g.chk=g.chk||{}; const dropped=[]; let n=0;
  for(let guard=0; guard<2000; guard++){
    let did=false;
    for(const s of EG.waiting(N)){
      const L=(g.moves||{})[s]||[], k=used[s]||0; if(k>=L.length) continue;
      const H=g.hs[s]=g.hs[s]||[], C=g.chk[s]=g.chk[s]||[], h=EG.stateHash(N), c=EG.check(N), known=!!H[k];
      if(known && H[k]!==h){ dropped.push(s+k); gCut(g,s,k); continue; }
      if(!known && C[k] && C[k]!=='0' && C[k]!==c) g.warn=`${g.names[s]||s}\u2019s move ${k+1} doesn\u2019t match this device. Tap Resend everything on either device.`;
      else if(g.warn && /doesn.t match/.test(g.warn)) g.warn=null;
      try{ N=EG.apply(N,s,EG.decode(N,s,L[k])); H[k]=h; if(!C[k] || C[k]==='0') C[k]=c; used[s]=k+1; n++; did=true; }
      catch(e){ dropped.push(s+k); gCut(g,s,k); if(!known) g.warn=`A move from ${g.names[s]||'another device'} couldn\u2019t be played here. Tap Resend everything on their device.`; continue; }
      break;
    }
    if(!did) break;
  }
  return {S:N, used, dropped, n};
}
// The state now: what the log has settled, then what was chosen here and isn't in it yet.
function gBuild(g){
  const r=gLog(g), o=gPlay(g, r.S||EG.newGame(gRec(g)), Object.assign({},r.S?r.ok:{}));
  if(o.S===r.S) o.S=E.clone(o.S); o.S.names=Object.assign({},g.names); return o;
}
// May this device choose for that seat? The table device: only what is chosen in the open (tableMay).
function gMine(seat){
  if(!G||G.kind!=='g'||!seat||G.moved) return false;
  if(G.role==='local') return !(G.bots||{})[seat];
  if(G.table && G.rules===2) return !!S && S.phase==='pending' && !!S.pending[0] && S.pending[0].who===seat && !!EG.open(S);
  if(G.table){ const pd=S&&S.phase==='pending'&&S.pending[0]; return !!pd && pd.who===seat && tableMay({type:pd.k==='maus'?'maus':'token'}); }
  return G.mySeat===seat;
}
function gCreateLocal(o){
  const g=makeGame({kind:'g', role:'local', started:true, n:o.n, names:Object.assign({},o.names), bots:Object.assign({},o.bots), moves:{}, chk:{}});
  gSetOpts(g, o.rules===2?gCleanOpts(o):{rules:1});
  games[g.gid]=g; openGame(g.gid);
}
function gOpenGame(gid){
  G=games[gid]; if(!G) return;
  G.moves=G.moves||{}; G.chk=G.chk||{}; G.roster=G.roster||{}; G.bots=G.bots||{};
  if(G.role==='join' && G.started && !G.mySeat && !G.gLook) G.table=true;       // it only watched: that's the table device now
  S=null; ui.gUsed={};
  if(G.started){ try{ gDrain(G); const r=gBuild(G); S=r.S; ui.gUsed=r.used; }catch(e){ S=null; G.warn='This game couldn\u2019t be rebuilt here ('+e.message+').'; } }
  ui.home=false; ui.sheet=null; ui.gate=null; ui.recap=null; ui.overSeen=S&&S.phase==='over'?S.v:null; gSnd.reset();
  if(typeof gOnOpen==='function') gOnOpen();
  if(G.net.internet){ ui.quietUntil=Date.now()+4000; ui.quietCap=Date.now()+6000; NET.connect(G.gid); } else NET.disconnect();
  saveStore(); render();
  if(G.role!=='local') gSend(G, gOpenLines(G));
  if(G.gLook) gLookLater(G);
}
// what a device says when it opens the table (or gets to its new log after a switch)
function gOpenLines(g){
  const lines=[];
  if(g.role==='host') lines.push(...gHello(g));
  else if(!g.started && g.tag && !g.mySeat && !g.gLook && !g.out && !g.table) lines.push(gmsgQ(g));
  const al=gAlertLine(g); if(al) lines.push(al);
  lines.push(gmsgR(g)); return lines;
}
// a phone's own move (picks, token choices) for a seat it plays
function gAct(move, seat){
  if(!G || G.kind!=='g' || !S) return;
  if(!gMine(seat) || !EG.waiting(S).includes(seat) || (G.table && G.rules!==2 && !tableMay(move))) return;
  let code, N; const chk=EG.check(S), hs=EG.stateHash(S), k=ui.gUsed[seat]||0;
  try{ code=EG.encode(S,seat,move); N=EG.apply(S,seat,move); }catch(e){ toastNow('Not allowed', esc(e.message)); return; }
  gCut(G,seat,k); G.hs=G.hs||{};
  [['moves',code],['chk',chk],['hs',hs]].forEach(([f,x])=>{ (G[f][seat]=G[f][seat]||[])[k]=x; }); ui.gUsed[seat]=k+1;
  N.names=Object.assign({},G.names); gMade.add(G.gid+seat+k); gTell.add(G.gid+seat+k);
  const before=S; gSetState(N,true);
  if(G.role!=='local'){
    const mv=[gmsgM(G,seat,k)]; gLog(G).last=Date.now();
    if(G.net.internet) NET.publish(G.gid, gmsgBM(G,seat,k));
    // by sound, the last of the people to choose chirps every seat's latest move, so a phone that missed one catches up
    const last=EG.waiting(before).filter(s=>!(G.bots||{})[s]).length===1;
    if(G.net.sound && SND.started) gSnd.say(last?gLatest(G):mv, 'move');
    gAlert(before,N,seat);
  }
  if(gGlobalPending()) gSync({});               // moves from other phones that were waiting on this one
}
const gGlobalPending = () => gSeatsOf(G).some(s => ((G.moves||{})[s]||[]).length > (ui.gUsed[s]||0));
// one phone: take back a pick before the round is played out
function gCanChange(seat){
  if(!G || G.role!=='local' || !S || !/^(pick|draft|recruit)$/.test(S.phase) || !S.picks || !S.picks[seat]) return false;
  const L=G.moves[seat]||[]; return !!L.length && (G.rules===2 || /^[bws]/.test(L[L.length-1]));
}
function gChangePick(seat){
  if(!gCanChange(seat)) return;
  gCut(G,seat,G.moves[seat].length-1);
  const r=gBuild(G); ui.gUsed=r.used; gSetState(r.S,true);
}
// Moves arrived from other devices: bring the state on screen up to date. o.rewrite: some were replaced, so from the settled state.
const gMade=new Set();                         // what was chosen on this device since the page opened: gid+seat+number
function gSync(o){
  o=o||{}; if(!G || G.kind!=='g') return;
  if(!G.started || G.gLook){ saveStore(); render(); return; }
  const back=!S || o.rewrite, r=back ? gBuild(G) : gPlay(G, S, ui.gUsed); ui.gUsed=r.used;
  const lost=(o.lost||[]).concat(r.dropped).filter(x=>gMade.delete(G.gid+x));
  if(o.newMoves && !quiet()){ try{ if(navigator.userActivation && navigator.userActivation.hasBeenActive && navigator.vibrate) navigator.vibrate(30); }catch(_){} }
  if(back || r.n){ if(r.S===S) r.S=E.clone(S); r.S.names=Object.assign({},G.names); gSetState(r.S, false, back && !!S); } else { saveStore(); render(); }
  if(lost.length) toastNow('Already chosen', G.table ? `${esc(G.names[lost[0][0]]||'That player')} had just chosen on another device, so that choice counts.` : 'You had just chosen on another device, so that choice counts.');
}
// One update of the screen for everything a message brought (a table's whole game can be 150 moves).
let gDue=null;
function gSyncSoon(g, res){
  if(gDue && gDue.g===g){ gDue.rewrite=gDue.rewrite||res.rewrite; gDue.lost.push(...res.lost); return; }
  const o=gDue={g, newMoves:true, rewrite:res.rewrite, lost:res.lost.slice()};
  queueMicrotask(()=>{ if(gDue===o) gDue=null; if(g===G) gSync(o); else { summarize(g); LS.set('games',games); } });
}

// ---------- sending ----------
function gHello(g, short){            // short (by sound): leave out the empty seats
  if(g.role==='host') return [gmsgL(g)].concat((short?EG.SEATS.filter(s=>(g.roster||{})[s]):EG.SEATS).map(s=>gmsgP(g,s)), g.started?[gmsgG(g)]:[]);
  if(!g.started) return g.tag && !g.mySeat && !g.table && !g.gLook ? [gmsgQ(g)] : [];
  return (g.hostTag?[gmsgL(g)]:[]).concat(gSeatsOf(g).filter(s=>(g.roster||{})[s]).map(s=>gmsgP(g,s)), [gmsgG(g)]);      // (never "empty" for a seat this device just doesn't know)
}
function gAllMoves(g, from){ const out=[]; gSeatsOf(g).forEach(s=>{ const L=(g.moves||{})[s]||[]; for(let k=(from?from[s]||0:0);k<L.length;k++) out.push(...gmsgBM(g,s,k)); }); return out; }
function gFullSync(g){ g=g||G; const lines=gHello(g).concat(g.started?gAllMoves(g):[]); const al=gAlertLine(g,true); if(al) lines.push(al); return lines; }
function gSend(g, lines, why){
  lines=(lines||[]).filter(Boolean); if(!lines.length || g.role==='local') return;
  if(g.net.internet) NET.publish(g.gid, lines);
  const snd=lines.filter(l=>l[0]!=='A' && l[0]!=='B');    // alert addresses and which state a pick was made on only matter on the relay
  if(g.net.sound && SND.started && g===G && snd.length) gSnd.say(snd, why);
}
// every person's latest move (one line a seat): what a phone repeats by sound while the others catch up
function gLatest(g){ const out=[]; gSeatsOf(g).forEach(s=>{ if((g.bots||{})[s]) return; const L=(g.moves||{})[s]||[]; if(L.length) out.push(gmsgM(g,s,L.length-1)); }); return out; }
function gAlertLine(g, force){
  if(!g || !g.mySeat || g.role==='local') return null;
  const want=myAlert()||'-'; if(!force && g.sentA===want) return null;
  if(!force && want==='-' && !g.sentA) return null;
  g.sentA=want; return gmsgA(g,g.mySeat,myAlert());
}
function gAlertUrl(seat){ return location.origin+location.pathname+'?'+new URLSearchParams({k:'g',g:G.gid,s:seat}).toString(); }
// Alerts: the player everyone is waiting for (and everyone at the end), unless they're looking at the game. Sent by the
// device that made the last choice before that: right away when it can see that it was the last one, or else when the log
// says so (two players who chose at the same moment each still saw the other one thinking).
const gTell=new Set(), gTold=new Set();
function gAlert(before, N, by){             // by: the seat that just chose (on the table device, someone else's)
  if(!G.net.internet || !by) return;
  const ids=G.alertIds||{}, hum=s=>!(G.bots||{})[s], nm2=s=>N.names[s]||s;
  const push=(s,title,msg)=>{ const k=[G.gid,N.age,N.round,N.phase,N.pending.length,s].join(); if(gTold.has(k)) return; gTold.add(k); if(s===by || !ids[s] || NET.here(s)) return; ALERT.push(ids[s], title, `${msg} \u00b7 check ${EG.stateHash(N)}`, gAlertUrl(s)); };
  if(N.phase==='over' && before.phase!=='over'){
    const w=(N.winner&&N.winner.who)||[], sc=gSeatsOf(G).map(s=>nm2(s)+' '+EG.scoreOf(N,s).total).join(', ');
    gSeatsOf(G).filter(hum).forEach(s=>push(s,'Marvels: the grand table is over',`${w.map(nm2).join(' & ')} won. ${sc}.`));
    return;
  }
  const w=EG.waiting(N).filter(hum), wb=EG.waiting(before).filter(hum);
  if(w.length===1 && !(wb.length===1 && wb[0]===w[0])){
    const s=w[0], pend=N.phase==='pending';
    push(s, pend?'Marvels: your choice':'Marvels: everyone\u2019s waiting for you', pend?'You have a choice to make at the grand table.':N.phase==='draft'?'Everyone else has kept a notable.':N.phase==='recruit'?`Everyone else has decided on their notable (before Age ${ROM[N.age]||N.age}).`:`Everyone else has chosen a card (Age ${ROM[N.age]||N.age}, round ${N.round}).`);
  }
}

// ---------- incoming ----------
function gRoute(text, via, time){
  const t=String(text||'').trim(), type=t[0], gid=t.slice(1,6);
  let g=games[gid];
  if(!(g && g.kind==='g') && !['L','Q','P','G'].includes(type) && !/^M.{5}[A-G]/.test(t)) return false;     // (a duel's moves have a number there)
  const m=gParse(t); if(!m) return true;
  if(ui.quietUntil>Date.now()) ui.quietUntil=Math.min(ui.quietCap||0, Math.max(ui.quietUntil, Date.now()+1500));
  if(via==='sound') gSnd.heard(m);
  if(!g){
    if(m.type!=='L') return true;
    if(ui.joining && via==='sound'){
      g=games[gid]=gJoinRecord(gid,{internet:false,sound:true}); ui.joining=null; ui.sheet=null; openGame(gid);
      toastNow('Found a table', `${esc(m.name)}\u2019s grand table. Asking for a seat\u2026`); gMsg(g,m,via,time); return true;
    }
    if(tableFollows(time)) gNetClick('glinv',{g:gid,v:via});
    else if(G && G.role!=='local' && !ui.home && G.gid!==gid) toastNow('New table', `${esc(m.name)} opened a new grand table (code <span class="code">${gid}</span>). <button class="pill" data-act="glinv" data-g="${gid}" data-v="${via}">${G.table?'Show it here':'Join it'}</button>`, true);
    return true;
  }
  if(g.kind!=='g'){                          // a phone that typed the code of a grand table set it up as a duel guest
    if(g.role!=='join' || g.mySeat) return true;
    gBecome(g);
  }
  gMsg(g,m,via,time);
  return true;
}
function gJoinRecord(gid, net){
  return makeGame({gid, kind:'g', role:'join', started:false, n:null, roster:{}, names:{}, bots:{}, moves:{}, chk:{}, tag:gTag(), me:P.cleanName(myName)||'Guest', mySeat:null, net});
}
function gBecome(g){
  Object.assign(g,{kind:'g', started:false, n:null, roster:{}, names:{}, bots:{}, moves:{}, chk:{}, mySeat:null, hostSeat:null},
    g.table ? {tag:null, me:null, gLook:false} : {tag:gTag(), me:P.cleanName(myName)||'Guest', gLook:true});     // the table device never has a seat, or asks for one
  delete LOOK[g.gid];
  if(g===G){ S=null; ui.sheet=null; render(); }
}
function gMsg(g, m, via, time){
  const cur=g===G, R=g.roster=g.roster||{}; g.names=g.names||{}; g.moves=g.moves||{}; g.chk=g.chk||{};
  let changed=false, newMoves=false, started=false; const base=note.gid===g.gid && note.k===m.k ? note.h : null; if(m.type==='M') note.h=null;
  if(m.o && m.o.newer){ if(g.role!=='host' && !g.newer){ g.newer=true; if(cur){ saveStore(); render(); } else LS.set('games',games); } return; }
  switch(m.type){
    case 'L':
      if(g.role==='host') break;
      if(!g.started && gVer(gSetOpts({},m.o))!==gVer(g)){
        const told=!!g.hostTag; gSetOpts(g,m.o); changed=true;
        if(told && cur && !g.gLook && !quiet()) toastNow('The host changed the game', gOptsText(m.o));
      }
      if(g.hostTag!==m.tag || g.hostName!==m.name){ g.hostTag=m.tag; g.hostName=m.name; changed=true; }
      if(g.gLook) gLookLater(g);
      else if(!g.started && !g.mySeat && !g.table && !g.out && (!g.sentQ || Date.now()-g.sentQ>8000)) setTimeout(()=>{ if(g===G && !g.mySeat && !g.started && !g.out && EG.SEATS.some(s=>!(g.roster||{})[s])) gAskSeat(g); },60);
      break;
    case 'Q': if(g.role==='host') gOnQ(g,m,via,time); return;
    case 'P': {
      if(g.role==='host') break;
      const old=R[m.seat], nw=m.empty?null:m.bot?{bot:1,n:gBotName(m.seat)}:{t:m.tag,n:m.name};
      if(JSON.stringify(old||null)!==JSON.stringify(nw)){ if(nw) R[m.seat]=nw; else delete R[m.seat]; changed=true;
        if(g.started && nw && !nw.bot && EG.SEATS.indexOf(m.seat)<g.n){ g.names[m.seat]=nw.n; if(cur&&S) S.names=Object.assign({},g.names); } }
      if(g.fromLink && g.mySeat===m.seat && nw && !nw.bot){ g.tag=nw.t; g.me=nw.n; }
      if(!g.fromLink) changed=gSeatMe(g)||changed;
      if(g.gLook) gLookLater(g);
      break; }
    case 'G':
      if(g.role==='host' || g.started) break;
      gSetOpts(g,m.o); gApplyStart(g,m.n,m.mask); changed=started=true;
      if(g.gLook) gLookLater(g);
      break;
    case 'M': {
      if(m.seat && g.n && EG.SEATS.indexOf(m.seat)>=g.n) break;
      if(via!=='sound'){                          // it has its place in the log: the first that fits counts
        if(gStale(g,base)) break;
        const res=gHeard(g,m,base); if(res) gSyncSoon(g,res); return;
      }
      const L=(g.moves[m.seat]=g.moves[m.seat]||[]), C=(g.chk[m.seat]=g.chk[m.seat]||[]);
      if(m.k<L.length){ if(L[m.k]!==m.code && !(g.net.internet && NET.status==='online')){ g.warn=`The phones disagree about ${esc(g.names[m.seat]||m.seat)}\u2019s move ${m.k+1}. Tap Resend everything on ${esc(g.names[m.seat]||'their')} phone.`; changed=true; } }
      else { g.gbuf=g.gbuf||{}; g.gbuf[m.seat+m.k]={code:m.code,chk:m.chk};
        while(g.gbuf[m.seat+L.length]){ const b=g.gbuf[m.seat+L.length]; delete g.gbuf[m.seat+L.length]; L.push(b.code); C.push(b.chk); changed=newMoves=true; } }
      break; }
    case 'A': if(m.seat!==g.mySeat){ g.alertIds=g.alertIds||{}; if((g.alertIds[m.seat]||null)!==m.id){ g.alertIds[m.seat]=m.id; LS.set('games',games); } } return;
    case 'R': gOnR(g,m,via,time); return;
  }
  if(!changed) return;
  if(!cur){ summarize(g); LS.set('games',games); return; }
  if(g.gLook){ saveStore(); render(); return; }
  if(started){ const had=g.table; openGame(g.gid); toastNow('The table is set', g.mySeat?`You\u2019re playing as ${esc(g.names[g.mySeat])} with ${g.n-1} others.`:had?`${g.n} players. Everyone chooses on their own device.`:'The table started without a seat for this device, so it shows the table.'); return; }
  if(g.started) gSync({newMoves}); else { saveStore(); render(); }
}
// What the message being read says about itself (SYNC keeps its own notes, but not where a game's own rules can see them).
const note={gid:'', ver:'', k:-1, h:null}, gSeenVer={};
function gNote(text){
  const t=String(text||'').trim(); if(t==='='){ note.gid=note.ver=''; note.k=-1; note.h=null; return; }
  const T=/^T([0-9a-z]{5})[no]([0-9a-z]{6})$/.exec(t); if(T){ note.ver=T[2]; if(!(gSeenVer[T[1]]>T[2])) gSeenVer[T[1]]=T[2]; return; }
  const B=/^B([0-9a-z]{5})([0-9a-z]{2})([0-9A-Z]{4})$/.exec(t); if(B){ note.gid=B[1]; note.k=parseInt(B[2],36); note.h=B[3]; }
}
// SYNC drops messages from before a game's last switch, but lets an older copy of the game through (it never says which
// version it plays). Those count only from where the log reaches the version this device is on.
const gStale = (g,base) => !base && !note.ver && SYNC.ver(g)!=='000000' && gSeenVer[g.gid]!==SYNC.ver(g);
function gSeatMe(g){
  if(!g.tag || g.table || (g.started && g.mySeat)) return false;                 // seats don't change once the table has started
  // A tag is one random character: someone of the same name can have the same one. So a device that hasn't asked for a seat yet
  // (asking picks a tag that is free) has none, and one that typed the code mid-game is asked who it is.
  if(!g.mySeat && g.role!=='host' && (g.gLook || !g.sentQ)) return false;
  const R=g.roster||{}, w=EG.SEATS.find(s=>R[s] && !R[s].bot && R[s].t===g.tag && R[s].n===g.me) || null;
  if(w===g.mySeat) return false;
  g.out=!!g.mySeat && !w;                                                        // the host took this device's seat away: it doesn't ask again by itself
  const first=!g.mySeat && w; g.mySeat=w;
  if(first && prefs.alerts) setTimeout(()=>{ const al=gAlertLine(g,true); if(al) gSend(g,[al]); },400);
  return true;
}
function gApplyStart(g, n, mask){
  const R=g.roster||{};
  g.n=n; g.started=true; g.names={}; g.bots={};
  EG.SEATS.slice(0,n).forEach((s,i)=>{ if(mask & (1<<i)){ g.bots[s]=1; g.names[s]=gBotName(s); } else g.names[s]=(R[s]&&!R[s].bot&&R[s].n)||('Player '+(i+1)); });
  if(g.fromLink) return;
  g.mySeat=null; gSeatMe(g); g.out=false;
  if(!g.mySeat && !g.gLook) g.table=true;           // no seat: this device shows the table
}
function gAskSeat(g){
  if(g.table) return; g.out=false;
  if(!g.me) g.me=P.cleanName(myName)||'Guest';
  const taken=Object.values(g.roster||{}).filter(r=>!r.bot && r.n===g.me).map(r=>r.t);
  if(!g.mySeat) for(let k=0;k<40 && (!g.tag || taken.includes(g.tag));k++) g.tag=gTag();
  g.sentQ=Date.now(); gSend(g,[gmsgQ(g)],'ask');
}
function gOnQ(g, m, via, time){
  // An old request, read again from the log when this device (re)connects: it was answered then, and may be from someone
  // the host has removed since. (Whoever still waits asks again, when they hear the host's hello or after a while.)
  if(via!=='sound' && (quiet() || Date.now()-(ui.onlineAt||0)<2500) && time && Date.now()/1000-time>((g.kicked||{})[m.tag+m.name]?5:60)) return;
  if(g.kicked) delete g.kicked[m.tag+m.name];
  const R=g.roster;
  let w=EG.SEATS.find(s=>R[s] && !R[s].bot && R[s].t===m.tag && R[s].n===m.name);
  if(!w && !g.started){
    w=EG.SEATS.find(s=>!R[s]);
    if(w){ R[w]={t:m.tag,n:m.name}; g.names[w]=m.name; LS.set('games',games);
      if(g===G){ toastNow(`${esc(m.name)} joined`, 'They\u2019re at the table. Start when everyone is in.'); render(); } }
  }
  if(via!=='sound'){ gSend(g, gHello(g).concat(g.started?gAllMoves(g):[]), 'answer'); return; }
  if(g.net.internet) NET.publish(g.gid, gHello(g).concat(g.started?gAllMoves(g):[]));
  // by sound before the start, just the asker's seat: a short chirp, and the others hear it too
  if(g.net.sound && SND.started && g===G) gSnd.answer(g, !g.started && w ? [gmsgP(g,w)] : gHello(g,true).concat(g.started?gAllMoves(g).filter(l=>l[0]==='M').slice(0,36):[]), true);
}
// "I have this many moves per seat": send what they lack (the host sends everything, others their own seat's moves)
function gOnR(g, m, via, time){
  if(via==='internet' && time && Date.now()/1000-time>120) return;
  if(g.role==='local' || g.gLook) return;
  if(!g.mySeat && g.role!=='host' && !(g.table && g.started && via!=='sound')) return;
  const seats=g.started?gSeatsOf(g):[], lines=[], hs=gHostSeat(g)||'A'; let more=false;
  // Over the internet the host answers for everyone; the others only fill in for their own seat while the host is away
  // (the table device for every seat).
  const fill = g.role==='host' || via==='sound' || !(NEAR.has(g.gid) ? NEAR.here(hs) : NET.here(hs));
  // they haven't seen the start (by sound only the host says so: the same long chirp from every phone just fills the air)
  if(!m.c.length && (g.role==='host' || (fill && g.started && via!=='sound'))) lines.push(...gHello(g, via==='sound'));
  seats.forEach((s,i)=>{ const have=((g.moves||{})[s]||[]).length, their=m.c[i]||0;
    if(their<have && (g.role==='host' || via==='sound' || (fill && (g.table || s===g.mySeat)))) for(let k=their;k<have && (via!=='sound' || k<their+8);k++) lines.push(...(via==='sound'?[gmsgM(g,s,k)]:gmsgBM(g,s,k)));
    if(m.c.length && their>have && their<35) more=true; });
  if(via==='sound' && lines.length>36) lines.length=36;      // by sound a big catch-up goes in parts: the asker asks again
  if(lines.length && via==='sound') gSnd.answer(g, lines, g.role==='host');
  else if(lines.length){ const al=gAlertLine(g,true); if(al) lines.push(al); gSend(g, lines, 'answer'); }
  if(more && Date.now()-(g.lastR||0)>30000){ g.lastR=Date.now(); gSend(g,[gmsgR(g)],'ask'); }
}

// ---------- joining by code / alert link: read the table first ----------
let gLookT=0;                                   // (not kept in the saved game: after a reload its number could be another timer's)
function gLookLater(g){ clearTimeout(gLookT); gLookT=setTimeout(()=>gDecide(g),450); }
function gDecide(g){
  if(!g.gLook || g!==G) return;                 // (left since: opening it again picks this up)
  if(!g.started){
    if(!g.hostTag) return;                      // nothing from the host yet
    g.gLook=false; if(!g.mySeat) gAskSeat(g); summarize(g); LS.set('games',games); if(g===G){ saveStore(); render(); } return;
  }
  if(g.mySeat){ g.gLook=false; summarize(g); LS.set('games',games); if(g===G) openGame(g.gid); return; }
  if(g===G && !(ui.sheet && ui.sheet.k==='glseat')){ ui.sheet={k:'glseat', lock:true}; render(); }
}
function gFromLink(gid, s){
  if(!/^[0-9a-z]{5}$/.test(gid||'') || !/^[A-G]$/.test(s||'')) return false;
  if(!games[gid]){ const g=games[gid]=gJoinRecord(gid,{internet:true,sound:false}); Object.assign(g,{mySeat:s, gLook:true, fromLink:true}); }
  else games[gid].net.internet=true;
  LS.set('games',games); openGame(gid); return true;
}
function gPickSeat(s){
  const g=G; if(!g || g.kind!=='g' || !g.started) return;
  if(s){ const r=(g.roster||{})[s]; if(!r || r.bot) return; g.mySeat=s; g.tag=r.t; g.me=r.n; g.role=(r.t===g.hostTag && r.n===g.hostName)?'host':'join'; }
  else { g.mySeat=null; g.tag=null; g.table=true; }
  g.gLook=false; ui.sheet=null; summarize(g); LS.set('games',games); openGame(g.gid);
  if(s) toastNow(`You\u2019re ${esc(g.names[s])}`, `This device plays ${esc(g.names[s])}\u2019s seat now. If another one is still open as ${esc(g.names[s])}, both can play: the first choice counts.`);
  else toastNow('This device is the table', 'It shows every city. Everyone chooses on their own device.');
}

// ---------- hosting, lobby, start, rematch (see also oneRematch) ----------
function gHost(via){
  saveName();
  const tag=gTag(), me=P.cleanName(myName)||'Host';
  const g=makeGame({kind:'g', role:'host', hostSeat:'A', mySeat:'A', tag, me, hostTag:tag, hostName:me, started:false, n:null, roster:{A:{t:tag,n:me}}, names:{A:me}, bots:{}, moves:{}, chk:{}, net:{internet:via!=='sound', sound:via==='sound'}});
  gSetOpts(g, gOpts());
  if(via==='nearby') NEAR.mark(g.gid, true);   // this device keeps the table's message order for everyone
  games[g.gid]=g; openGame(g.gid);
}
function gStartTable(){
  const g=G, R=g.roster||{}, seated=EG.SEATS.filter(s=>R[s]); if(g.role!=='host' || g.started || seated.length<3) return;
  const nr={}; seated.forEach((s,i)=>{ nr[EG.SEATS[i]]=R[s].bot?{bot:1,n:gBotName(EG.SEATS[i])}:R[s]; });
  g.roster=nr; g.n=seated.length; g.started=true; g.names={}; g.bots={}; g.moves={}; g.chk={};
  Object.keys(nr).forEach(s=>{ g.names[s]=nr[s].n; if(nr[s].bot) g.bots[s]=1; });
  g.mySeat=g.hostSeat=EG.SEATS.find(s=>!nr[s].bot && nr[s].t===g.tag && nr[s].n===g.me)||'A';
  const lines=gHello(g); const al=gAlertLine(g,true); if(al) lines.push(al);
  gSend(g, lines, 'start'); if(g.net.sound && SND.started) gSnd.repeatStart(g);
  openGame(g.gid);
}
function gRematch(){
  const old=G; if(!old || old.kind!=='g' || old.table) return;
  if(old.role==='local'){ gCreateLocal(Object.assign({n:old.n, names:old.names, bots:old.bots}, gOptsOf(old))); return; }
  const tag=gTag(), me=P.cleanName(old.names[old.mySeat]||myName)||'Host';
  const roster={A:{t:tag,n:me}}; let i=1;
  gSeatsOf(old).forEach(s=>{ if((old.bots||{})[s]){ roster[EG.SEATS[i]]={bot:1,n:gBotName(EG.SEATS[i])}; i++; } });
  const g=makeGame({kind:'g', role:'host', hostSeat:'A', mySeat:'A', tag, me, hostTag:tag, hostName:me, started:false, n:null, roster, names:{A:me}, bots:{}, moves:{}, chk:{}, net:Object.assign({},old.net)});
  gSetOpts(g, gOptsOf(old));
  games[g.gid]=g;
  if(NEAR.has(old.gid)) NEAR.mark(g.gid, true);
  if(old.net.internet) NET.publish(old.gid,[gmsgL(g)]);           // the others are still listening on the old table
  if(old.net.sound && SND.started) gSnd.say([gmsgL(g)],'start');
  openGame(g.gid); oneRematch(old,g);
}
const GNEWER = 'Close Marvels and open it again to update it.';     // (games-ios/tools/sync_games.py may swap this sentence for the app: tell that side before rewording)
const gOptsText = o => typeof gtOptsText==='function' ? gtOptsText(o) : o.rules===2?'Full rules':'Short rules';
// The host changes the rules or the add-ons in the lobby: everyone waiting there sees it.
function gHostOpts(o){ const g=G; if(!g || g.role!=='host' || g.started) return; const was=gOptCode(g);
  gSetOpts(g, gCleanOpts(o)); gSaveOpts(gOptsOf(g)); if(gOptCode(g)===was) return;
  gSend(g, [gmsgL(g)], 'opts'); saveStore(); render(); }
function gLobbyHTML(){
  const g=G, host=g.role==='host', R=g.roster||{}, seated=EG.SEATS.filter(s=>R[s]), humans=seated.filter(s=>!R[s].bot);
  if(g.newer) return `<div class="home"><div class="meander"></div><h1 class="cin">Update needed</h1><div class="panel"><p>Table <span class="code">${g.gid}</span> was set up with a newer copy of Marvels than this one, so it can\u2019t be played here yet.</p><p class="sub">${GNEWER}</p><div class="actions"><button class="btn alt" data-act="glleave">Back</button></div></div></div>`;
  if(g.gLook) return `<div class="home"><div class="meander"></div><h1 class="cin">Grand table</h1><div class="panel"><p style="text-align:center">Reading table <span class="code">${g.gid}</span>\u2026</p><div class="actions"><button class="btn alt" data-act="glleave">Cancel</button></div></div></div>`;
  const rows=EG.SEATS.map((s,i)=>{ const r=R[s];
    return `<div class="grow" style="${r?'':'opacity:.55'}"><div class="gi"><b>${i+1}. ${r?esc(r.n):'Open seat'}</b><span class="sub">${r?(r.bot?'Computer player':s===g.mySeat?'You':(r.t===g.hostTag&&r.n===g.hostName?'Host':'Player')):'Waiting\u2026'}</span></div>
      ${host && r && s!==g.mySeat?`<button class="pill ghost" data-act="glkick" data-s="${s}" aria-label="Remove ${esc(r.n)}">Remove</button>`:''}</div>`; }).join('');
  const via=NEAR.has(g.gid)?'Other devices open Marvels, tap <b>Join nearby</b> and pick this table.':g.net.internet&&g.net.sound?'Other phones tap <b>Join online</b> and type this code, or <b>Join by sound</b> nearby.':g.net.sound?'Other phones tap <b>Join by sound</b> and hold close to this one.':'Other phones tap <b>Join online</b> on the home screen and type this code.';
  const full=seated.length>=7;
  const status=host?`${via} Add computer players for any empty seats. 3 to 7 players.`:g.table?`This device will show the table once the host starts it. To play, ${NEAR.has(g.gid)?'tap <b>Join nearby</b>':'tap <b>Join online</b> and type this code'} on another device.`:g.mySeat?'You have a seat. Waiting for the host to start.':g.out?'The host closed the table or removed this device.':full?'This table is full. Ask the host to remove someone.':'Asking the host for a seat\u2026';
  return `<div class="home"><div class="meander"></div><h1 class="cin">Grand table</h1><p class="tag2">Three to seven civilizations, one shared age of marvels.</p>
   ${SYNC.banner(gBanner)}<div class="panel"><p style="margin-top:0;text-align:center">Table code<br><span class="code" style="font-size:30px;letter-spacing:.12em">${g.gid}</span></p><p class="sub" style="text-align:center">${status}</p>
    ${g.warn?`<p class="sub" style="color:#a33">${esc(g.warn)}</p>`:''}
    ${rows}
    ${host?(typeof gtOptsHTML==='function'?`<div class="gx-lopts">${gtOptsHTML(gOptsOf(g))}</div>`:''):`<p class="sub gx-lopts" style="text-align:center">${gOptsText(gOptsOf(g))}</p>`}
    ${host?`<div class="actions" style="grid-template-columns:1fr 1fr"><button class="btn alt" data-act="glbot" ${full?'disabled':''}>+ Computer player</button><button class="btn main" data-act="glstart" ${seated.length>=3?'':'disabled'}>${seated.length>=3?`Start with ${seated.length}`:'Need 3 players'}</button></div>`:''}
    ${!host && g.out && !g.mySeat && !full?'<div class="actions"><button class="btn main" data-act="glseat">Ask for a seat again</button></div>':''}
    ${g.net.sound?`<div class="actions"><button class="btn alt" data-act="glchirp">${host?'Chirp the invite again':'Ask again by sound'}</button></div>`:''}
    <div class="actions" style="grid-template-columns:1fr 1fr"><button class="btn alt" data-act="link">Connection</button><button class="btn alt" data-act="glleave">${host?'Cancel table':'Leave'}</button></div>${host||g.mySeat||!g.table?'':'<p class="sub" style="text-align:center;margin-bottom:0">This device is the table: it takes no seat.</p>'}</div>
    <p class="sub" style="text-align:center">${humans.length} ${humans.length===1?'person':'people'} \u00b7 ${seated.length-humans.length} computer${seated.length-humans.length===1?'':'s'}</p>
    <p class="sub" style="text-align:center;margin-bottom:0"><button data-act="report" style="text-decoration:underline;color:var(--gold2);min-height:40px">Report a problem</button></p></div>`;
}

// ---------- sheets: connection, which player are you ----------
function gNetSheet(s){
  if(s.k==='glseat'){
    const g=G, R=g.roster||{}, hs=gSeatsOf(g).filter(x=>!g.bots[x]);
    return `<h2 class="cin">Found table ${g.gid}</h2><p>${g.n} players \u00b7 ${hs.length} people and ${g.n-hs.length} computer${g.n-hs.length===1?'':'s'} \u00b7 ${gCount(g)} moves so far.</p><h3 class="cin">Which player are you?</h3>
     <div class="actions" style="grid-template-columns:1fr 1fr">${hs.map(x=>`<button class="btn ${x===gHostSeat(g)?'main':'won'}" data-act="glpick" data-s="${x}">${esc(g.names[x]||(R[x]&&R[x].n)||x)}</button>`).join('')}</div>
     <p class="sub">This device plays that player\u2019s seat and catches up on every move. Another one may stay open as the same player: the first choice counts.</p>
     <div class="actions"><button class="btn alt tablebtn" data-act="glpick" data-s="">Nobody: use it as the table<small>shows every city for everyone</small></button><button class="btn alt" data-act="joincancel">Cancel</button></div>`;
  }
  // Connection
  const g=G;
  if(g.role==='local') return `<h2 class="cin">One phone</h2><p>Everyone at this table plays on this phone, passing it around. Computer players choose on their own.</p><p class="sub">${NEAR.on?'To play on several devices, host a table nearby or online from the home screen.':'To play on several phones, host a table online from the home screen.'}</p>`;
  const snd=SND.available() && (!g.table || g.net.sound), you=g.mySeat?`you are <b>${esc(g.names[g.mySeat]||g.me||'')}</b>`:g.table?'this device is the <b>table</b>':`you are <b>${esc(g.me||'')}</b>`;
  return `<h2 class="cin">Connection</h2><p class="sub">Table code <span class="code" style="font-size:20px">${g.gid}</span> \u00b7 ${you}</p>
   ${SYNC.modeRow()}
   ${S?`<div class="shash"><span><b style="font:inherit;color:inherit;letter-spacing:0">Game check</b><br><small class="sub">${gCount(g)} moves. Every device should show the same code once a round is played out.</small></span><b id="gshash">${EG.stateHash(S)}</b></div>`:''}
   <div class="row"><span><b>${NEAR.has(g.gid)?'Nearby':'Internet'}</b><br><small class="sub" id="netst">${netLine()}</small></span>${NEAR.has(g.gid)?'':`<button class="switch ${g.net.internet?'on':''}" data-act="glnet" aria-label="Internet"></button>`}</div>
   ${g.mySeat?alertsHTML(true):''}
   ${snd?`<div class="row"><span><b>Sound</b><br><small class="sub">Chirps from speaker to microphone. Keep the phones within a metre or so; with several phones, each one waits for quiet and repeats itself until the others have heard it.</small></span><button class="switch ${g.net.sound?'on':''}" data-act="glsnd" aria-label="Sound"></button></div>
   <details class="adv"><summary>Sound settings & diagnostics</summary>
   <label class="sub" for="sproto" style="display:block;margin-top:6px">Sound mode (each phone hears every mode automatically)</label>
   <select id="sproto">${SND.PROTOS.map(([k,l])=>`<option value="${k}" ${SND.opt.proto===k?'selected':''}>${l}</option>`).join('')}</select>
   <label class="sub" for="svol" style="display:block;margin-top:10px">Chirp volume</label><input type="range" id="svol" min="5" max="100" step="5" value="${SND.opt.vol}">
   <div class="meter"><i id="lvl"></i></div>
   <div class="actions" style="grid-template-columns:1fr 1fr"><button class="btn alt" data-act="stest" ${SND.started?'':'disabled'}>Test speaker</button><button class="btn alt" data-act="glask" ${SND.started&&g.net.sound?'':'disabled'}>Ask for missed moves</button></div>
   <p class="diag" id="diag">${esc(SND.diag(' \u00b7 '+gCount(g)+' moves'))}</p></details>`:''}
   ${g.warn?`<p class="sub" style="color:#a33">${esc(g.warn)}</p>`:''}
   <div class="actions"><button class="btn main" data-act="glresend">Resend everything</button></div>
   <p class="sub">${NEAR.has(g.gid)?'If the devices ever disagree, tap Resend everything on any of them.':'If the phones ever disagree, or after a very long break (the relay keeps a game for 30 days after its last move), tap Resend everything on any phone.'}</p>`;
}
function gRefreshLive(){
  const h=$('#gshash'); if(h&&S&&G&&G.kind==='g') h.textContent=EG.stateHash(S);
  const d=$('#diag'); if(d&&G&&G.kind==='g') d.textContent=SND.diag(' \u00b7 '+gCount(G)+' moves');
}

// ---------- clicks (actions starting with gl) ----------
function gNetClick(a, d, t, ev){
  switch(a){
    case 'glhost': gHost('internet'); return true;
    case 'glhostnear': gHost('nearby'); return true;
    case 'glhostsnd': soundStartOrWarn().then(ok=>{ if(ok) gHost('sound'); }); return true;
    case 'glbot': { if(G.role!=='host'||G.started) return true; const w=EG.SEATS.find(s=>!G.roster[s]); if(!w) return true;
      G.roster[w]={bot:1,n:gBotName(w)}; G.names[w]=gBotName(w); gSend(G,[gmsgP(G,w)],'lobby'); saveStore(); render(); return true; }
    case 'glkick': { const w=d.s, r=G.roster[w]; if(G.role!=='host'||G.started||w===G.mySeat||!r) return true; if(!r.bot) (G.kicked=G.kicked||{})[r.t+r.n]=1; delete G.roster[w]; delete G.names[w]; gSend(G,[gmsgP(G,w)],'lobby'); saveStore(); render(); return true; }
    case 'glstart': gStartTable(); return true;
    case 'glleave': { const g=G; ui.pending=null; if(g){ delete games[g.gid];
        if(g.role==='host' && !g.started){ const R=g.roster||{}, out=EG.SEATS.filter(s=>R[s] && !R[s].bot && s!==g.mySeat); out.forEach(s=>{ delete R[s]; }); gSend(g,out.map(s=>gmsgP(g,s)),'lobby'); } }      // whoever waits sees that they're out
      goHome(); return true; }
    case 'glchirp': gSend(G, G.role==='host'?gHello(G,true):G.mySeat?[gmsgR(G)]:[gmsgQ(G)], 'lobby'); toastNow('Sent by sound','Hold the phones close.'); return true;
    case 'glpick': gPickSeat(d.s||null); return true;
    case 'glseat': if(G && !G.started && !G.mySeat && !G.table){ gAskSeat(G); saveStore(); render(); } return true;
    case 'glinv': { const gid=d.g, via=d.v; ui.toastQ=[]; if(G && NEAR.has(G.gid)) NEAR.mark(gid); const net={internet:via!=='sound'||!!(G&&G.net.internet), sound:via==='sound'||!!(G&&G.net.sound)};
      if(!games[gid]){ const g=games[gid]=gJoinRecord(gid,net); if(G && G.table) Object.assign(g,{table:true,tag:null,me:null}); else g.gLook=true; } openGame(gid); return true; }
    case 'glnet': if(NEAR.has(G.gid)) return true; G.net.internet=!G.net.internet;
      if(G.net.internet){ NET.connect(G.gid); NET.publish(G.gid,gFullSync(G).concat([gmsgR(G)])); } else NET.disconnect();
      saveStore(); render(); return true;
    case 'glsnd':
      if(G.net.sound){ G.net.sound=false; SND.stop(); saveStore(); render(); }
      else soundStartOrWarn().then(ok=>{ if(ok){ G.net.sound=true; saveStore(); render(); gSnd.say([gmsgR(G)],'ask'); } });
      return true;
    case 'glqresend': {                                  // the ↻ button in the top bar: chirp my latest and ask for what I missed
      const lines = G.started ? gLatest(G).concat([gmsgR(G)]) : G.role==='host' ? gHello(G,true) : G.mySeat ? [gmsgR(G)] : [gmsgQ(G)];
      gSnd.say(lines,'resend'); toastNow('Chirping', 'Hold the phones close.'); return true; }
    case 'glask': gSnd.say([gmsgR(G)],'ask'); toastNow('Asking','Phones that have newer moves chirp them back.'); return true;
    case 'glresend': { G.warn=null; const snd=G.net.sound && SND.started; if(G.net.internet) SYNC.force(G);       // everyone takes this device's copy
      if(snd) gSnd.say(gFullSync(G),'resend');
      saveStore(); render(); toastNow(G.net.internet||snd?'Resent':'Nothing to resend with', G.net.internet||snd?`Everyone gets this device\u2019s copy of the game${snd?' (by sound that takes a little while)':''}.`:'Turn on Internet or Sound first.'); return true; }
  }
  return false;
}
const gBanner = (txt,attr,label) => `<div class="bar2"><div>${txt}</div>${label?`<button class="pill" ${attr}>${label}</button>`:''}</div>`;

// ---------- keeping up with the log ----------
// SYNC does this for games whose moves are one list; the Grand table's are a list a seat, so its own rule is kept here.
// Once a second, for the table on screen: choices made here that the log still doesn't have go out again, and when the log
// has choices that don't join on to ours, ask the others for the whole game.
setInterval(()=>{
  const g=ui.home?null:G; if(!g || g.kind!=='g' || g.role==='local' || !g.net.internet || g.moved || g.want || quiet()) return;
  if(NET.status!=='online' || NET.gid!==g.gid || NET.pending) return;
  const r=gLog(g), now=Date.now();
  if(!g.started){                                 // the host didn't hear this device ask for a seat
    if(!g.gLook && !g.mySeat && !g.table && !g.out && g.role!=='host' && g.hostTag && now-(g.sentQ||0)>12000 && (g.qAsks=(g.qAsks||0)+1)<=10 && EG.SEATS.some(s=>!(g.roster||{})[s])) gAskSeat(g);
    return;
  }
  if(gUnsent(g) && now-r.last>Math.min(60000, 4000*2**r.tries)){ r.last=now; r.tries++; NET.publish(g.gid, gAllMoves(g,r.ok)); }
  if(r.stuck && now-r.stuck>3000 && now-r.asked>20000 && r.asks<4){ r.asked=now; r.asks++; NET.publish(g.gid,['R'+g.gid+gNonce()]); }
  if(!r.stuck && g.warn && /doesn.t match/.test(g.warn)){ g.warn=null; saveStore(); render(); }
  if(r.stuck && r.asks>1 && !g.warn){              // asked, answered, and one still doesn't fit: an older copy of the game may be out of step
    const s=r.S && EG.waiting(r.S).find(s=>((r.buf[s]||{})[r.ok[s]||0]||[]).some(e=>!e.h));
    if(s){ g.warn=`${g.names[s]||s}\u2019s last choice doesn\u2019t match this device. Tap Resend everything on either device.`; saveStore(); render(); }
  }
},1000);
// SYNC counts one list of moves; for a Grand table these two answer from gLog instead.
{ const one={pending:SYNC.pending, settled:SYNC.settled};
  SYNC.pending = g => g && g.kind==='g' ? (g.started?gUnsent(g):0) : one.pending(g);
  SYNC.settled = g => g && g.kind==='g' ? Object.values(gLog(g).ok).reduce((a,n)=>a+n,0) : one.settled(g); }

// ---------- sound: several phones in one room ----------
// Chirps that overlap garble each other, so each chirp waits its turn: SND waits for quiet air and a slot (in play,
// each person's seat has its own slot; before the start, random slots, the host's replies first). With a sound
// layer that doesn't take turns itself (the tests' stand-in), a phone waits a random moment and for the room to be quiet. A phone that has chosen repeats its move now and then until it has seen the round played out; a phone stuck
// waiting asks the others ("R") for moves it may have missed. The host answers at once; other phones answer for their
// own seat after a pause, unless the host already did.
const gSnd = (() => {
  let q=[], busy=false, loud=0, floor=0.02, lastRepeat=0, repeats=0, repeatKey='', lastAsk=0, lastHeard=Date.now(), qTimer=0, waitSince=0;
  const rnd=(a,b)=>a+Math.random()*(b-a);
  function level(lv){ const now=Date.now(); floor=Math.min(0.2, floor*0.995+lv*0.005); if(lv>Math.max(0.03, floor*3)) loud=now; }
  async function pump(){
    if(busy) return; busy=true;
    while(q.length){
      const job=q.shift();
      if(!SND.turns){
        await sleep(rnd(job.min||250, job.max||2400));      // a random pause, so phones that chose together don't chirp together
        for(let k=0;k<40 && Date.now()-loud<700;k++) await sleep(150);     // wait for quiet (up to ~6 s)
      }
      if(job.skip && job.skip()) continue;
      if(!SND.started) { q=[]; break; }
      SND.send(job.text, gTurn(G, job.skip ? ()=>!job.skip() : null));
      for(let k=0;k<200 && (SND.sending || SND.queued);k++) await sleep(100);
    }
    busy=false;
  }
  // how a chirp waits its turn in SND (see "Taking turns on the air" there)
  function gTurn(g, still){
    if(!g || g.kind!=='g') return {polite:true, jitter:4200, still};
    if(!g.started) return g.role==='host' ? {polite:true, still} : {polite:true, jitter:6600, gap:2600, still};
    // In play each person's phone has its seat's slot, so two of them never chirp together (the host, seat A, first:
    // its answers usually make the others' unnecessary). A phone that only watches waits until every seat's slot has
    // passed, then takes a random slot.
    const people=gSeatsOf(g).filter(s=>!(g.bots||{})[s]), i=people.indexOf(g.mySeat), n=people.length;
    return i>=0 ? {polite:true, slot:i, frame:n, still} : {polite:true, gap:SND.GAP+n*SND.SLOT, jitter:n*SND.SLOT, still};
  }
  function pack(lines){ const out=[]; let cur=''; for(const l of lines){ if(cur && cur.length+1+l.length>120){ out.push(cur); cur=''; } cur=cur?cur+'\n'+l:l; } if(cur) out.push(cur); return out; }
  function say(lines, why, opts){ lines=lines.filter(l=>l[0]!=='A' && l[0]!=='B'); if(!lines.length) return; pack(lines).forEach(text=>q.push(Object.assign({text, why}, opts||{}))); pump(); }
  const heardAt={};                                   // seat+move number -> when another phone chirped that move
  function heard(m){ lastHeard=Date.now(); if(m.type==='M') heardAt[m.seat+gB36(m.k,2)]=Date.now(); }
  // answer a request for missed moves: the host soon, anyone else after a pause, and nobody if another phone already chirped them
  function answer(g, lines, fast){ const asked=Date.now(), ms=lines.filter(l=>l[0]==='M').map(l=>l.slice(6,9));
    say(lines,'answer',{min:fast?200:1800, max:fast?1200:5200, skip:()=>ms.length>0 && ms.every(k=>(heardAt[k]||0)>asked)}); }
  function repeatStart(g){ [9000,20000].forEach(ms=>setTimeout(()=>{ if(g===G && g.net.sound && SND.started) say([gmsgG(g)].concat(gSeatsOf(g).map(s=>gmsgP(g,s))),'start'); },ms)); }
  function reset(){ q=[]; repeats=0; repeatKey=''; lastRepeat=Date.now(); lastAsk=Date.now(); waitSince=Date.now(); }
  // every few seconds: repeat my unanswered move, ask for missed ones, re-ask for a seat. Times count from my last chirp
  // actually on the air (a chirp can wait a while for its turn), and repeats and asks wait for a quiet spell: while
  // others are chirping, the move I'm waiting for may be on its way.
  setInterval(()=>{
    const g=G; if(!g || g.kind!=='g' || !g.net.sound || !SND.started || ui.home || busy || SND.sending) return;
    if(g.net.internet && NET.status==='online') return;          // the relay has it covered
    const now=Date.now(), sent=SND.lastSentAt||0, hush=now-lastHeard>4000;
    if(!g.started){
      if(g.role!=='host' && !g.mySeat && g.tag && !g.gLook && now-Math.max(g.sentQ||0, sent)>rnd(9000,15000) && (g.qTries=(g.qTries||0)+1)<10) gAskSeat(g);
      else if(g.role!=='host' && g.mySeat && now-Math.max(lastAsk, sent)>25000){ lastAsk=now; say([gmsgR(g)],'ask'); }
      return;
    }
    if(!S || S.phase==='over') return;
    const me=g.mySeat, w=EG.waiting(S);
    if(me && !w.includes(me) && w.length){                      // I've moved; others haven't (as far as this phone knows)
      const L=g.moves[me]||[], key=me+L.length;
      if(key!==repeatKey){ repeatKey=key; repeats=0; lastRepeat=now; waitSince=now; }
      if(L.length && repeats<2 && hush && now-Math.max(lastRepeat, sent)>(repeats?rnd(10000,16000):rnd(4000,8000))){ repeats++; lastRepeat=now; say([gmsgM(g,me,L.length-1)],'repeat'); return; }
      if(hush && now-waitSince>9000 && now-Math.max(lastAsk, sent)>rnd(12000,20000)){ lastAsk=now; say([gmsgR(g)],'ask'); }   // still stuck: ask for what I missed
    } else if(!me && w.length && now-lastHeard>30000 && now-lastAsk>30000){ lastAsk=now; say([gmsgR(g)],'ask'); }
  }, 3000);
  return {say, heard, answer, level, reset, repeatStart, get busy(){ return busy || q.length>0; }};
})();
