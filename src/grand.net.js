// ===== GRAND TABLE: lobby, online and sound sync =====
// Picks are simultaneous, so each seat has its own list of move codes (G.moves = {A:[...], ...}, with the sender's check
// character for each in G.chk) and replay is a scheduler (EG.replay): the order picks arrive in doesn't change the result.
// Computer players never send anything: every phone works out their moves itself.
// Messages (16 chars max):
//   L host's lobby (tag, name) · Q a phone asks for a seat (tag, name) · P the host seats someone (tag+name, * computer,
//   - empty) · G the host starts (player count + computer seats) · M a move (seat, its index in that seat's list, code,
//   check of the state it was made on) · A where to push a seat's alerts · R catch-up ("I have this many moves per seat").
// The tag is one random character per phone, so two guests with the same name can be told apart.
const gB36 = (n,w) => n.toString(36).padStart(w,'0');
const gTag = () => { const a=new Uint8Array(1); (self.crypto||crypto).getRandomValues(a); return (a[0]%36).toString(36); };
const gNonce = () => { let s=''; const a=new Uint8Array(3); (self.crypto||crypto).getRandomValues(a); for(const x of a) s+=(x%36).toString(36); return s; };
const gSeatsOf = g => EG.SEATS.slice(0, g.n || 7);
const gBotName = s => EG.BOT_NAMES[EG.SEATS.indexOf(s)] || 'Computer';
const gCount = g => Object.values(g.moves||{}).reduce((a,l)=>a+l.length,0);
const gHostSeat = g => gSeatsOf(g).find(s => { const r=(g.roster||{})[s]; return r && !r.bot && r.t===g.hostTag && r.n===g.hostName; }) || null;

const gmsgL = g => 'L'+g.gid+'1'+(g.tag||'0')+P.cleanName(g.me||'Host');
const gmsgQ = g => 'Q'+g.gid+g.tag+P.cleanName(g.me||'Guest');
const gmsgP = (g,s) => { const r=(g.roster||{})[s]; return 'P'+g.gid+s+(!r?'-':r.bot?'*':r.t+P.cleanName(r.n)); };
const gmsgG = g => 'G'+g.gid+g.n+gB36(gSeatsOf(g).reduce((m,s,i)=>m|((g.bots||{})[s]?1<<i:0),0),2);
const gmsgM = (g,s,k) => 'M'+g.gid+s+gB36(k,2)+g.moves[s][k]+(((g.chk||{})[s]||[])[k]||'0');
const gmsgA = (g,s,id) => 'A'+g.gid+s+(id||'-');
const gmsgR = g => 'R'+g.gid+gSeatsOf(g).map(s=>gB36(Math.min(35,((g.moves||{})[s]||[]).length),1)).join('').slice(0, g.started?7:0)+gNonce();
function gParse(t){
  t=String(t||'').trim(); if(t.length<7||t.length>16) return null;
  const type=t[0], gid=t.slice(1,6), r=t.slice(6); if(!/^[0-9a-z]{5}$/.test(gid)) return null;
  if(type==='L'){ if(!/^1[0-9a-z]/.test(r)) return null; return {type,gid,tag:r[1],name:P.cleanName(r.slice(2))||'Host'}; }
  if(type==='Q'){ if(!/^[0-9a-z]/.test(r)) return null; return {type,gid,tag:r[0],name:P.cleanName(r.slice(1))||'Guest'}; }
  if(type==='P'){ if(!/^[A-G]([-*]$|[0-9a-z])/.test(r)) return null; const s=r[0];
    return r[1]==='-'?{type,gid,seat:s,empty:true}:r[1]==='*'?{type,gid,seat:s,bot:true}:{type,gid,seat:s,tag:r[1],name:P.cleanName(r.slice(2))||'Player'}; }
  if(type==='G'){ if(!/^[3-7][0-9a-z]{2}$/.test(r)) return null; return {type,gid,n:+r[0],mask:parseInt(r.slice(1),36)}; }
  if(type==='M'){ if(!/^[A-G][0-9a-z]{2}[a-z][0-9a-z]{0,2}[0-9a-z]$/.test(r)) return null; return {type,gid,seat:r[0],k:parseInt(r.slice(1,3),36),code:r.slice(3,-1),chk:r.slice(-1)}; }
  if(type==='A'){ if(!/^[A-G]([0-9a-z]{8}|-)$/.test(r)) return null; return {type,gid,seat:r[0],id:r[1]==='-'?null:r.slice(1)}; }
  if(type==='R'){ if(!/^[0-9a-z]{3,10}$/.test(r)) return null; return {type,gid,c:[...r.slice(0,-3)].map(ch=>parseInt(ch,36))}; }
  return null;
}

// ---------- game records and state ----------
const gRec = g => ({gid:g.gid, n:g.n, names:g.names, bots:g.bots||{}, created:0, moves:g.moves||{}});
function gFull(g){
  let r;
  for(let k=0;k<8;k++){
    r=EG.replay(gRec(g)); if(!r.bad) break;
    const b=r.bad; g.moves[b.seat].length=b.k; if(g.chk&&g.chk[b.seat]) g.chk[b.seat].length=b.k;
    g.warn=`A move from ${g.names[b.seat]||'another phone'} couldn\u2019t be played here. Tap Resend everything on their phone.`;
  }
  r.S.names=Object.assign({},g.names); return r;
}
function gMine(seat){ if(!G||G.kind!=='g'||!seat) return false; if(G.role==='local') return !(G.bots||{})[seat]; return G.mySeat===seat; }
function gCreateLocal(o){
  const g=makeGame({kind:'g', role:'local', started:true, n:o.n, names:Object.assign({},o.names), bots:Object.assign({},o.bots), moves:{}, chk:{}});
  games[g.gid]=g; openGame(g.gid);
}
function gOpenGame(gid){
  G=games[gid]; if(!G) return;
  G.moves=G.moves||{}; G.chk=G.chk||{}; G.roster=G.roster||{}; G.bots=G.bots||{};
  S=null; ui.gUsed={};
  if(G.started){ try{ const r=gFull(G); S=r.S; ui.gUsed=Object.assign({},r.used); }catch(e){ S=null; G.warn='This game couldn\u2019t be rebuilt here ('+esc(e.message)+').'; } }
  ui.home=false; ui.sheet=null; ui.gate=null; ui.recap=null; ui.overSeen=S&&S.phase==='over'?S.v:null; gSnd.reset();
  if(typeof gOnOpen==='function') gOnOpen();
  if(G.net.internet){ ui.quietUntil=Date.now()+4000; ui.quietCap=Date.now()+6000; NET.connect(G.gid); } else NET.disconnect();
  saveStore(); render();
  if(G.role!=='local'){
    const lines=[];
    if(G.role==='host') lines.push(...gHello(G));
    else if(!G.started && G.tag && !G.mySeat && !G.gLook) lines.push(gmsgQ(G));
    const al=gAlertLine(G); if(al) lines.push(al);
    lines.push(gmsgR(G));
    gSend(G, lines);
  }
  if(G.gLook) gLookLater(G);
}
// a phone's own move (picks, token choices) for a seat it plays
function gAct(move, seat){
  if(!G || G.kind!=='g' || !S) return;
  if(!gMine(seat) || !EG.waiting(S).includes(seat)) return;
  let code, N; const chk=EG.check(S);
  try{ code=EG.encode(S,seat,move); N=EG.apply(S,seat,move); }catch(e){ toastNow('Not allowed', esc(e.message)); return; }
  (G.moves[seat]=G.moves[seat]||[]).push(code); (G.chk[seat]=G.chk[seat]||[]).push(chk); ui.gUsed[seat]=(ui.gUsed[seat]||0)+1;
  N.names=Object.assign({},G.names);
  const before=S; gSetState(N,true);
  if(G.role!=='local'){
    const mv=[gmsgM(G,seat,G.moves[seat].length-1)];
    if(G.net.internet) NET.publish(G.gid, mv);
    // by sound, the last of the people to choose chirps every seat's latest move, so a phone that missed one catches up
    const last=EG.waiting(before).filter(s=>!(G.bots||{})[s]).length===1;
    if(G.net.sound && SND.started) gSnd.say(last?gLatest(G):mv, 'move');
    gAlert(before,N);
  }
  if(gGlobalPending()) gSync(false);            // moves from other phones that were waiting on this one
}
const gGlobalPending = () => gSeatsOf(G).some(s => ((G.moves||{})[s]||[]).length > (ui.gUsed[s]||0));
// one phone: take back a pick before the round is played out
function gCanChange(seat){
  if(!G || G.role!=='local' || !S || S.phase!=='pick' || !S.picks || !S.picks[seat]) return false;
  const L=G.moves[seat]||[]; return !!L.length && /^[bws]/.test(L[L.length-1]);
}
function gChangePick(seat){
  if(!gCanChange(seat)) return;
  G.moves[seat].pop(); if(G.chk[seat]) G.chk[seat].length=G.moves[seat].length;
  const r=gFull(G); ui.gUsed=Object.assign({},r.used); gSetState(r.S,true);
}
// apply moves that arrived from other phones, in the scheduler's order (first waiting seat with a move to play)
function gSync(newMoves){
  if(!G || G.kind!=='g') return;
  if(!G.started){ saveStore(); render(); return; }
  if(!S){ const r=gFull(G); ui.gUsed=Object.assign({},r.used); gSetState(r.S,false); return; }
  let N=S, changed=false; const used=ui.gUsed;
  for(let guard=0; guard<2000; guard++){
    const w=EG.waiting(N); let did=false;
    for(const s of w){
      const L=G.moves[s]||[], k=used[s]||0; if(k>=L.length) continue;
      const want=((G.chk||{})[s]||[])[k];
      if(want && want!=='0' && want!==EG.check(N)) G.warn=`${esc(G.names[s]||s)}\u2019s move ${k+1} doesn\u2019t match this phone. Tap Resend everything on either phone.`;
      else if(want && want!=='0' && G.warn && /doesn.t match/.test(G.warn)) G.warn=null;
      try{ N=EG.apply(N,s,EG.decode(N,s,L[k])); used[s]=k+1; did=changed=true; }
      catch(e){ L.length=k; if(G.chk[s]) G.chk[s].length=k; G.warn=`A move from ${esc(G.names[s]||s)}\u2019s phone couldn\u2019t be played here. Tap Resend everything on their phone.`; }
      break;
    }
    if(!did) break;
  }
  if(newMoves && !quiet()){ try{ if(navigator.userActivation && navigator.userActivation.hasBeenActive && navigator.vibrate) navigator.vibrate(30); }catch(_){} }
  if(changed){ N.names=Object.assign({},G.names); gSetState(N,false); } else { saveStore(); render(); }
}

// ---------- sending ----------
function gHello(g, short){            // short (by sound): leave out the empty seats
  if(g.role==='host') return [gmsgL(g)].concat((short?EG.SEATS.filter(s=>(g.roster||{})[s]):EG.SEATS).map(s=>gmsgP(g,s)), g.started?[gmsgG(g)]:[]);
  if(!g.started) return g.tag && !g.mySeat ? [gmsgQ(g)] : [];
  return gSeatsOf(g).map(s=>gmsgP(g,s)).concat([gmsgG(g)]);
}
function gAllMoves(g, seats, from){ const out=[]; (seats||gSeatsOf(g)).forEach((s,i)=>{ const L=(g.moves||{})[s]||[]; for(let k=(from?from[i]||0:0);k<L.length;k++) out.push(gmsgM(g,s,k)); }); return out; }
function gFullSync(g){ g=g||G; const lines=gHello(g).concat(g.started?gAllMoves(g):[]); const al=gAlertLine(g,true); if(al) lines.push(al); return lines; }
function gSend(g, lines, why){
  lines=(lines||[]).filter(Boolean); if(!lines.length || g.role==='local') return;
  if(g.net.internet) NET.publish(g.gid, lines);
  const snd=lines.filter(l=>l[0]!=='A');                  // alert addresses only matter on the relay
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
// Alerts: the player everyone is waiting for (and everyone at the end), unless they're looking at the game
function gAlert(before, N){
  if(!G.net.internet || NEAR.has(G.gid) || !G.mySeat) return;    // no ntfy alerts for nearby tables: they're for when there's no internet
  const ids=G.alertIds||{}, hum=s=>!(G.bots||{})[s], nm2=s=>N.names[s]||s;
  const push=(s,title,msg)=>{ if(s===G.mySeat || !ids[s] || NET.here(s)) return; ALERT.push(ids[s], title, `${msg} \u00b7 check ${EG.stateHash(N)}`, gAlertUrl(s)); };
  if(N.phase==='over' && before.phase!=='over'){
    const w=(N.winner&&N.winner.who)||[], sc=gSeatsOf(G).map(s=>nm2(s)+' '+EG.scoreOf(N,s).total).join(', ');
    gSeatsOf(G).filter(hum).forEach(s=>push(s,'Marvels: the grand table is over',`${w.map(nm2).join(' & ')} won. ${sc}.`));
    return;
  }
  const w=EG.waiting(N).filter(hum), wb=EG.waiting(before).filter(hum);
  if(w.length===1 && !(wb.length===1 && wb[0]===w[0])){
    const s=w[0], pend=N.phase==='pending';
    push(s, pend?'Marvels: your choice':'Marvels: everyone\u2019s waiting for you', pend?'You have a choice to make at the grand table.':`Everyone else has chosen a card (Age ${ROM[N.age]||N.age}, round ${N.round}).`);
  }
}

// ---------- incoming ----------
function gRoute(text, via, time){
  const t=String(text||'').trim(), type=t[0], gid=t.slice(1,6);
  let g=games[gid];
  if(!(g && g.kind==='g') && !['L','Q','P','G'].includes(type)) return false;
  const m=gParse(t); if(!m) return true;
  if(ui.quietUntil>Date.now()) ui.quietUntil=Math.min(ui.quietCap||0, Math.max(ui.quietUntil, Date.now()+1500));
  if(via==='sound') gSnd.heard(m);
  if(!g){
    if(m.type!=='L') return true;
    if(ui.joining && via==='sound'){
      g=games[gid]=gJoinRecord(gid,{internet:false,sound:true}); ui.joining=null; ui.sheet=null; openGame(gid);
      toastNow('Found a table', `${esc(m.name)}\u2019s grand table. Asking for a seat\u2026`); gMsg(g,m,via,time); return true;
    }
    if(G && G.role!=='local' && !ui.home && G.gid!==gid) toastNow('New table', `${esc(m.name)} opened a new grand table (code <span class="code">${gid}</span>). <button class="pill" data-act="glinv" data-g="${gid}" data-v="${via}">Join it</button>`, true);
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
  Object.assign(g,{kind:'g', started:false, n:null, roster:{}, names:{}, bots:{}, moves:{}, chk:{}, tag:gTag(), me:P.cleanName(myName)||'Guest', mySeat:null, hostSeat:null, gLook:true});
  delete LOOK[g.gid];
  if(g===G){ S=null; ui.sheet=null; render(); }
}
function gMsg(g, m, via, time){
  const cur=g===G, R=g.roster=g.roster||{}; g.names=g.names||{}; g.moves=g.moves||{}; g.chk=g.chk||{};
  let changed=false, newMoves=false, started=false;
  switch(m.type){
    case 'L':
      if(g.role==='host') break;
      if(g.hostTag!==m.tag || g.hostName!==m.name){ g.hostTag=m.tag; g.hostName=m.name; changed=true; }
      if(g.gLook) gLookLater(g);
      else if(!g.started && !g.mySeat && (!g.sentQ || Date.now()-g.sentQ>8000)) setTimeout(()=>{ if(!g.mySeat && !g.started && EG.SEATS.some(s=>!(g.roster||{})[s])) gAskSeat(g); },60);
      break;
    case 'Q': if(g.role==='host') gOnQ(g,m,via); return;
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
      gApplyStart(g,m.n,m.mask); changed=started=true;
      if(g.gLook) gLookLater(g);
      break;
    case 'M': {
      if(m.seat && g.n && EG.SEATS.indexOf(m.seat)>=g.n) break;
      const L=(g.moves[m.seat]=g.moves[m.seat]||[]), C=(g.chk[m.seat]=g.chk[m.seat]||[]);
      if(m.k<L.length){ if(L[m.k]!==m.code){ g.warn=`The phones disagree about ${esc(g.names[m.seat]||m.seat)}\u2019s move ${m.k+1}. Tap Resend everything on ${esc(g.names[m.seat]||'their')} phone.`; changed=true; } }
      else { g.gbuf=g.gbuf||{}; g.gbuf[m.seat+m.k]={code:m.code,chk:m.chk};
        while(g.gbuf[m.seat+L.length]){ const b=g.gbuf[m.seat+L.length]; delete g.gbuf[m.seat+L.length]; L.push(b.code); C.push(b.chk); changed=newMoves=true; } }
      break; }
    case 'A': if(m.seat!==g.mySeat){ g.alertIds=g.alertIds||{}; if((g.alertIds[m.seat]||null)!==m.id){ g.alertIds[m.seat]=m.id; LS.set('games',games); } } return;
    case 'R': gOnR(g,m,via,time); return;
  }
  if(!changed) return;
  if(!cur){ summarize(g); LS.set('games',games); return; }
  if(g.gLook){ saveStore(); render(); return; }
  if(started){ openGame(g.gid); toastNow('The table is set', g.mySeat?`You\u2019re playing as ${esc(g.names[g.mySeat])} with ${g.n-1} others.`:'The table started without this phone, so you\u2019re watching.'); return; }
  if(g.started) gSync(newMoves); else { saveStore(); render(); }
}
function gSeatMe(g){
  if(!g.tag) return false;
  const R=g.roster||{}, w=EG.SEATS.find(s=>R[s] && !R[s].bot && R[s].t===g.tag && R[s].n===g.me) || null;
  if(w===g.mySeat || (!w && g.started && g.mySeat)) return false;
  const first=!g.mySeat && w; g.mySeat=w;
  if(first && prefs.alerts) setTimeout(()=>{ const al=gAlertLine(g,true); if(al) gSend(g,[al]); },400);
  return true;
}
function gApplyStart(g, n, mask){
  const R=g.roster||{};
  g.n=n; g.started=true; g.names={}; g.bots={};
  EG.SEATS.slice(0,n).forEach((s,i)=>{ if(mask & (1<<i)){ g.bots[s]=1; g.names[s]=gBotName(s); } else g.names[s]=(R[s]&&!R[s].bot&&R[s].n)||('Player '+(i+1)); });
  if(g.fromLink) return;
  g.mySeat=null; gSeatMe(g);
}
function gAskSeat(g){
  if(!g.me) g.me=P.cleanName(myName)||'Guest';
  const taken=Object.values(g.roster||{}).filter(r=>!r.bot && r.n===g.me).map(r=>r.t);
  if(!g.mySeat) for(let k=0;k<40 && (!g.tag || taken.includes(g.tag));k++) g.tag=gTag();
  g.sentQ=Date.now(); gSend(g,[gmsgQ(g)],'ask');
}
function gOnQ(g, m, via){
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
  if(g.net.sound && SND.started && g===G) gSnd.answer(g, !g.started && w ? [gmsgP(g,w)] : gHello(g,true).concat(g.started?gAllMoves(g).slice(0,36):[]), true);
}
// "I have this many moves per seat": send what they lack (the host sends everything, others their own seat's moves)
function gOnR(g, m, via, time){
  if(via==='internet' && time && Date.now()/1000-time>120) return;
  if(g.role==='local' || g.gLook) return;
  if(!g.mySeat && g.role!=='host') return;
  const seats=g.started?gSeatsOf(g):[], lines=[]; let more=false;
  // Over the internet the host answers for everyone; the others only fill in for their own seat while the host is away.
  const fill = g.role==='host' || via==='sound' || !NET.here(gHostSeat(g)||'A');
  // they haven't seen the start (by sound only the host says so: the same long chirp from every phone just fills the air)
  if(!m.c.length && (g.role==='host' || (fill && g.started && via!=='sound'))) lines.push(...gHello(g, via==='sound'));
  seats.forEach((s,i)=>{ const have=((g.moves||{})[s]||[]).length, their=m.c[i]||0;
    if(their<have && (g.role==='host' || via==='sound' || (fill && s===g.mySeat))) for(let k=their;k<have && k<their+8;k++) lines.push(gmsgM(g,s,k));
    if(m.c.length && their>have && their<35) more=true; });
  if(lines.length>36) lines.length=36;               // by sound a big catch-up goes in parts: the asker asks again
  if(lines.length && via==='sound') gSnd.answer(g, lines, g.role==='host');
  else if(lines.length){ const al=gAlertLine(g,true); if(al) lines.push(al); gSend(g, lines, 'answer'); }
  if(more && Date.now()-(g.lastR||0)>30000){ g.lastR=Date.now(); gSend(g,[gmsgR(g)],'ask'); }
}

// ---------- joining by code / alert link: read the table first ----------
function gLookLater(g){ clearTimeout(g._lt); g._lt=setTimeout(()=>gDecide(g),450); }
function gDecide(g){
  if(!g.gLook) return;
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
  else g.mySeat=null;
  g.gLook=false; ui.sheet=null; summarize(g); LS.set('games',games); openGame(g.gid);
  if(s) toastNow(`You\u2019re ${esc(g.names[s])}`, `This phone plays ${esc(g.names[s])}\u2019s seat now. If another device is still open as ${esc(g.names[s])}, play on just one of them.`);
  else toastNow('Watching', 'You\u2019ll see every move as it happens.');
}

// ---------- hosting, lobby, start, rematch ----------
function gHost(via){
  saveName();
  const tag=gTag(), me=P.cleanName(myName)||'Host';
  const g=makeGame({kind:'g', role:'host', hostSeat:'A', mySeat:'A', tag, me, hostTag:tag, hostName:me, started:false, n:null, roster:{A:{t:tag,n:me}}, names:{A:me}, bots:{}, moves:{}, chk:{}, net:{internet:via!=='sound', sound:via==='sound'}});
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
  const old=G; if(!old || old.kind!=='g') return;
  if(old.role==='local'){ gCreateLocal({n:old.n, names:old.names, bots:old.bots}); return; }
  const tag=gTag(), me=P.cleanName(old.names[old.mySeat]||myName)||'Host';
  const roster={A:{t:tag,n:me}}; let i=1;
  gSeatsOf(old).forEach(s=>{ if((old.bots||{})[s]){ roster[EG.SEATS[i]]={bot:1,n:gBotName(EG.SEATS[i])}; i++; } });
  const g=makeGame({kind:'g', role:'host', hostSeat:'A', mySeat:'A', tag, me, hostTag:tag, hostName:me, started:false, n:null, roster, names:{A:me}, bots:{}, moves:{}, chk:{}, net:Object.assign({},old.net)});
  games[g.gid]=g;
  if(NEAR.has(old.gid)) NEAR.mark(g.gid, true);
  if(old.net.internet) NET.publish(old.gid,[gmsgL(g)]);           // the others are still listening on the old table
  if(old.net.sound && SND.started) gSnd.say([gmsgL(g)],'start');
  openGame(g.gid);
}
function gLobbyHTML(){
  const g=G, host=g.role==='host', R=g.roster||{}, seated=EG.SEATS.filter(s=>R[s]), humans=seated.filter(s=>!R[s].bot);
  if(g.gLook) return `<div class="home"><div class="meander"></div><h1 class="cin">Grand table</h1><div class="panel"><p style="text-align:center">Reading table <span class="code">${g.gid}</span>\u2026</p><div class="actions"><button class="btn alt" data-act="glleave">Cancel</button></div></div></div>`;
  const rows=EG.SEATS.map((s,i)=>{ const r=R[s];
    return `<div class="grow" style="${r?'':'opacity:.55'}"><div class="gi"><b>${i+1}. ${r?esc(r.n):'Open seat'}</b><span class="sub">${r?(r.bot?'Computer player':s===g.mySeat?'You':(r.t===g.hostTag&&r.n===g.hostName?'Host':'Player')):'Waiting\u2026'}</span></div>
      ${host && r && s!==g.mySeat?`<button class="pill ghost" data-act="glkick" data-s="${s}" aria-label="Remove ${esc(r.n)}">Remove</button>`:''}</div>`; }).join('');
  const via=NEAR.has(g.gid)?'Other devices open Marvels, tap <b>Join nearby</b> and pick this table.':g.net.internet&&g.net.sound?'Other phones tap <b>Join online</b> and type this code, or <b>Join by sound</b> nearby.':g.net.sound?'Other phones tap <b>Join by sound</b> and hold close to this one.':'Other phones tap <b>Join online</b> on the home screen and type this code.';
  const full=seated.length>=7;
  const status=host?`${via} Add computer players for any empty seats. 3 to 7 players.`:g.mySeat?'You have a seat. Waiting for the host to start.':full?'This table is full. Ask the host to remove someone.':'Asking the host for a seat\u2026';
  return `<div class="home"><div class="meander"></div><h1 class="cin">Grand table</h1><p class="tag2">Three to seven civilizations, one shared age of marvels.</p>
   <div class="panel"><p style="margin-top:0;text-align:center">Table code<br><span class="code" style="font-size:30px;letter-spacing:.12em">${g.gid}</span></p><p class="sub" style="text-align:center">${status}</p>
    ${g.warn?`<p class="sub" style="color:#a33">${esc(g.warn)}</p>`:''}
    ${rows}
    ${host?`<div class="actions" style="grid-template-columns:1fr 1fr"><button class="btn alt" data-act="glbot" ${full?'disabled':''}>+ Computer player</button><button class="btn main" data-act="glstart" ${seated.length>=3?'':'disabled'}>${seated.length>=3?`Start with ${seated.length}`:'Need 3 players'}</button></div>`:''}
    ${g.net.sound?`<div class="actions"><button class="btn alt" data-act="glchirp">${host?'Chirp the invite again':'Ask again by sound'}</button></div>`:''}
    <div class="actions" style="grid-template-columns:1fr 1fr"><button class="btn alt" data-act="link">Connection</button><button class="btn alt" data-act="glleave">${host?'Cancel table':'Leave'}</button></div></div>
    <p class="sub" style="text-align:center">${humans.length} ${humans.length===1?'person':'people'} \u00b7 ${seated.length-humans.length} computer${seated.length-humans.length===1?'':'s'}</p></div>`;
}

// ---------- sheets: connection, which player are you ----------
function gNetSheet(s){
  if(s.k==='glseat'){
    const g=G, R=g.roster||{}, hs=gSeatsOf(g).filter(x=>!g.bots[x]);
    return `<h2 class="cin">Found table ${g.gid}</h2><p>${g.n} players \u00b7 ${hs.length} people and ${g.n-hs.length} computer${g.n-hs.length===1?'':'s'} \u00b7 ${gCount(g)} moves so far.</p><h3 class="cin">Which player are you?</h3>
     <div class="actions" style="grid-template-columns:1fr 1fr">${hs.map(x=>`<button class="btn ${x===gHostSeat(g)?'main':'won'}" data-act="glpick" data-s="${x}">${esc(g.names[x]||(R[x]&&R[x].n)||x)}</button>`).join('')}</div>
     <p class="sub">This phone takes over that player\u2019s seat and catches up on every move. If another device is still open as the same player, play on just one of them.</p>
     <div class="actions" style="grid-template-columns:1fr 1fr"><button class="btn alt" data-act="glpick" data-s="">Just watch</button><button class="btn alt" data-act="joincancel">Cancel</button></div>`;
  }
  // Connection
  const g=G;
  if(g.role==='local') return `<h2 class="cin">One phone</h2><p>Everyone at this table plays on this phone, passing it around. Computer players choose on their own.</p><p class="sub">${NEAR.on?'To play on several devices, host a table nearby or online from the home screen.':'To play on several phones, host a table online from the home screen.'}</p>`;
  const snd=SND.available(), you=g.mySeat?esc(g.names[g.mySeat]||g.me||''):g.role==='host'?esc(g.me):'watching';
  return `<h2 class="cin">Connection</h2><p class="sub">Table code <span class="code" style="font-size:20px">${g.gid}</span> \u00b7 you are <b>${you}</b></p>
   ${S?`<div class="shash"><span><b style="font:inherit;color:inherit;letter-spacing:0">Game check</b><br><small class="sub">${gCount(g)} moves. Every phone should show the same code once a round is played out.</small></span><b id="gshash">${EG.stateHash(S)}</b></div>`:''}
   <div class="row"><span><b>${NEAR.has(g.gid)?'Nearby':'Internet'}</b><br><small class="sub" id="netst">${netLine()}</small></span>${NEAR.has(g.gid)?'':`<button class="switch ${g.net.internet?'on':''}" data-act="glnet" aria-label="Internet"></button>`}</div>
   ${g.mySeat&&!NEAR.has(g.gid)?alertsHTML(true):''}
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
    case 'glkick': { const w=d.s; if(G.role!=='host'||G.started||w===G.mySeat) return true; delete G.roster[w]; delete G.names[w]; gSend(G,[gmsgP(G,w)],'lobby'); saveStore(); render(); return true; }
    case 'glstart': gStartTable(); return true;
    case 'glleave': { const g=G; ui.pending=null; if(g){ delete games[g.gid]; } goHome(); return true; }
    case 'glchirp': gSend(G, G.role==='host'?gHello(G,true):G.mySeat?[gmsgR(G)]:[gmsgQ(G)], 'lobby'); toastNow('Sent by sound','Hold the phones close.'); return true;
    case 'glpick': gPickSeat(d.s||null); return true;
    case 'glinv': { const gid=d.g, via=d.v; ui.toastQ=[]; if(G && NEAR.has(G.gid)) NEAR.mark(gid); const net={internet:via!=='sound'||(G&&G.net.internet), sound:via==='sound'||(G&&G.net.sound)};
      if(!games[gid]){ const g=games[gid]=gJoinRecord(gid,net); g.gLook=true; } openGame(gid); return true; }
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
    case 'glresend': { const lines=gFullSync(G); G.warn=null; if(G.net.internet) NET.publish(G.gid,lines); if(G.net.sound && SND.started) gSnd.say(lines,'resend');
      saveStore(); render(); toastNow('Resent', `${lines.length} messages${G.net.sound&&SND.started?' (by sound that takes a little while)':''}.`); return true; }
  }
  return false;
}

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
  function say(lines, why, opts){ lines=lines.filter(l=>l[0]!=='A'); if(!lines.length) return; pack(lines).forEach(text=>q.push(Object.assign({text, why}, opts||{}))); pump(); }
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
