// ===== DUEL ADD-ONS: Oracle (S.x bit 1) and Council (bit 2). Data and rules, no DOM. Design: docs/DUEL-ADDONS.md =====
// Everything the add-ons keep lies in S.X, which a plain game doesn't have; E calls in here only when S.x is set. The cards
// (envoys, sanctuaries) lie in the pyramid like any other, but never enter a city's card list, the discard pile, or E's own
// lists: E's rules for counting, chains and guilds don't see them.
const EX = (() => {
const ORACLE = 1, COUNCIL = 2, K = E.kit;
const has = (S,b) => !!(S.x & b);
const RIVAL = w => w==='A'?'B':'A';

// ---------- Oracle ----------
const ORDERS = {K:'Knowledge', T:'Trade', C:'City', S:'Stone', W:'War'};
const GODS = {}; const god = (id,o,n,d,last) => { GODS[id] = {id,o,n,d,last:!!last}; };     // last: works from now on (or at the end)
god('thoth','K','Thoth','Take one of the progress tokens on the board.');
god('seshat','K','Seshat','At the end: 2 points for each different science symbol you have.',1);
god('lethe','K','Lethe','Discard one of your rival’s green cards.');
god('hermes','T','Hermes','Your rival hands you half of their coins, rounded down, 8 at most.');
god('lakshmi','T','Lakshmi','From now on, take 1 coin each time you build a card or a wonder.',1);
god('njord','T','Njord','From now on, every resource you’re missing costs you 1 coin.',1);
god('hestia','C','Hestia','At the end: 2 points for each blue card in your city, 12 at most.',1);
god('janus','C','Janus','Take one open card and build it for free.');
god('concordia','C','Concordia','At the end: 3 points for each full set of a blue, a green, a red and a yellow card in your city.',1);
god('ptah','S','Ptah','Build one of your wonders now, without using up a card, for 2 fewer resources.');
god('hephaestus','S','Hephaestus','Use the powers of one of your built wonders again (not its points).');
god('poseidon','S','Poseidon','Choose one of your rival’s unbuilt wonders. It can never be built, and you take 4 coins.');
god('ares','W','Ares','1 shield for each red card in your city, 3 at most.');
god('nike','W','Nike','At the end: the points for your lead on the conflict track count twice.',1);
god('eirene','W','Eirene','If the conflict pawn is on your side of the track, put it back in the middle.');
const PRICE = [3,4,5,6,7,8];                       // what player 1 pays for places 1 to 6; player 2 pays the same row backwards
const OFFERS = [2,3,4], SCT_VP = [0,5,12,21];

// ---------- Council ----------
const PAIRS = {C:'City', T:'Trade', W:'War'};
const HALLS = [{n:'Works',p:'C'},{n:'Letters',p:'C'},{n:'Grain',p:'T'},{n:'Harbour',p:'T'},{n:'Walls',p:'W'},{n:'Spears',p:'W'}];
const HALL_VP = 2;
const LAWS = {}; const law = (id,p,n,d) => { LAWS[id] = {id,p,n,d}; };
law('works','C','Builders’ Law','Your blue cards and your wonders need 1 fewer resource.');
law('letters','C','Law of Letters','Counts as one more different science symbol for you: the Star.');
law('crowns','C','Law of Crowns','At the end: 1 point for each blue card in your city.');
law('seats','C','Law of Seats','At the end: each chamber you hold is worth 1 more point.');
law('grain','T','Grain Law','Selling a card pays you 2 more coins.');
law('weights','T','Law of Weights','Each resource you’re missing costs you 1 coin less, but never less than 1.');
law('mint','T','Mint Law','At the end: your coins are worth 1 point for every 2, instead of every 3.');
law('levy','W','Levy Law','Each red card you build gives 1 more shield.');
law('ramparts','W','Law of Ramparts','Each red card your rival builds gives 1 shield less.');
law('spoils','W','Law of Spoils','Take 3 coins each time you build a red card.');
const PLOTS = {}; const plot = (id,n,d) => { PLOTS[id] = {id,n,d}; };
plot('march','Night March','Move the conflict pawn 3 spaces toward your rival’s capital.');
plot('books','Cooked Books','Take 6 coins from your rival, or all they have if it’s less.');
plot('deed','Forged Deed','Take a brown or grey card out of your rival’s city and into yours.');
plot('whispers','Whispers','Remove 3 of your rival’s markers from the council.');
plot('gallery','Full Gallery','Add 1 marker to each of 3 different chambers.');
plot('double','Double Agent','In one chamber, swap your markers with your rival’s.');
plot('pupil','Secret Pupil','Look at 2 progress tokens that aren’t in play and keep one.');
plot('plans','Stolen Plans','Build one of your wonders for free, without using up a card.');

// ---------- cards that lie in the pyramid ----------
const CARDS = {};
Object.keys(ORDERS).forEach((o,i) => { CARDS['s_'+o] = {id:'s_'+o, n:'Sanctuary of '+ORDERS[o], a:4, t:'sct', o, cc:0, cr:['SGGPP','CCWWG','CCSSP','WSSGP','WWCSP'][i]}; });
const envoy = (id,n,role,p) => { CARDS['e_'+id] = {id:'e_'+id, n, a:0, t:'env', role, p, cc:0, cr:''}; };
envoy('thebes','Speaker of Thebes','speaker','C'); envoy('argos','Speaker of Argos','speaker','C');
envoy('tyre','Speaker of Tyre','speaker','T'); envoy('petra','Speaker of Petra','speaker','T');
envoy('sparta','Speaker of Sparta','speaker','W'); envoy('nineveh','Speaker of Nineveh','speaker','W');
envoy('delphi','Speaker of Delphi','speaker',''); envoy('susa','Speaker of Susa','speaker','');
['Byblos','Samos','Corinth','Sidon','Ephesus'].forEach(c => envoy(c.toLowerCase(),'Schemer of '+c,'schemer',''));
const ENVOYS = Object.keys(CARDS).filter(id => CARDS[id].t==='env'), PER_AGE = [4,5,4];

// ---------- setting up ----------
function setup(S, x){
  if(!Number.isInteger(x) || x<1 || x>3) throw new Error('Unknown add-on');
  S.x = x;
  const pl = () => ({om:[],off:[],gods:[],sct:[],env:[],plots:[]}), X = S.X = {A:pl(), B:pl()};
  if(has(S,ORACLE)){
    X.dk = {}; Object.keys(ORDERS).forEach(o => { X.dk[o] = K.shuffle(Object.keys(GODS).filter(g => GODS[g].o===o), S); });
    X.sh = [null,null,null,null,null,null]; X.on = {};
  }
  if(has(S,COUNCIL)){
    const e = K.shuffle(ENVOYS, S), laws = {}; let k = 0;
    X.env = PER_AGE.map(n => e.slice(k, k += n));
    Object.keys(PAIRS).forEach(p => { laws[p] = K.shuffle(Object.keys(LAWS).filter(l => LAWS[l].p===p), S).slice(0,2); });
    const shut = K.shuffle([0,1,2,3,4,5], S).slice(0,2);
    X.ch = HALLS.map((h,n) => ({l:laws[h.p][n%2], up:shut.includes(n)?0:1, h:null}));
    X.mk = {A:[0,0,0,0,0,0], B:[0,0,0,0,0,0]};
    X.pk = K.shuffle(Object.keys(PLOTS), S); X.sprung = []; X.stay = null;
  }
}
const ageCards = a => Object.values(E.CARDS).filter(c => c.a===a).map(c => c.id);
// the 20 cards of an age: envoys and sanctuaries take the places of cards that would have been dealt; the layout is the same.
// Envoys never take the place of a green card: with them all in the game, science stays a way to win.
function some(S, age, n){ const d = K.shuffle(ageCards(age), S); return has(S,COUNCIL) ? d.filter(c => E.CARDS[c].t==='sci').concat(d.filter(c => E.CARDS[c].t!=='sci')).slice(0,n) : d.slice(0,n); }
function deal(S, age){
  const env = has(S,COUNCIL) ? S.X.env[age-1] : [], n = env.length;
  if(age<3){ const d = some(S,age,20-n); return n ? K.shuffle(d.concat(env), S) : d; }
  const three = K.shuffle(has(S,ORACLE) ? Object.keys(ORDERS).map(o => 's_'+o) : ageCards(4), S).slice(0,3);
  return K.shuffle(some(S,3,17-n).concat(three, env), S);
}
function ageStart(S, age){
  if(!has(S,ORACLE)) return;
  const X = S.X, down = () => K.shuffle(S.slots.map((s,i) => i).filter(i => !S.slots[i].up), S);
  X.on = {};
  if(age===1){ const d = down(); K.shuffle(Object.keys(ORDERS), S).forEach((o,k) => { X.on[d[k]] = o; }); }
  if(age===2){
    const d = down(); OFFERS.forEach((v,k) => { X.on[d[k]] = v; });
    const used = X.sh.filter(Boolean).map(p => p.g), rest = K.shuffle(Object.keys(GODS).filter(g => !used.includes(g)), S);
    X.sh.forEach((p,n) => { if(!p) X.sh[n] = {g:rest[0], o:GODS[rest.shift()].o, by:null, up:1, used:null}; else p.up = 1; });
    K.log(S,null,'The shrine opens: '+X.sh.map(p => GODS[p.g].n).join(', ')+'.');
  }
}
// Cards turn up while the move that uncovered them is still being worked out: what they bring is told after it (tidy: from apply)
function late(S, w, t){ K.log(S,w,t); S.log[S.log.length-1].late = 1; }
function tidy(S){ const l = S.log.filter(x => x.late); if(!l.length) return; S.log = S.log.filter(x => !x.late).concat(l); l.forEach(x => { delete x.late; }); }
// a face-down card of the pyramid was turned up by the player who is moving
function turned(S, i){
  if(!has(S,ORACLE) || S.X.on[i]===undefined) return;
  const X = S.X, t = X.on[i], who = S.lastActor; delete X.on[i];
  if(typeof t==='number'){ X[who].off.push(t); late(S,who,'finds an offering worth '+t+' coins.'); S.fx.push({k:'offer',who,n:t,i}); return; }
  X[who].om.push(t); late(S,who,'finds the omen of '+ORDERS[t]+'.'); S.fx.push({k:'omen',who,o:t,i});
  S.pending.push({k:'omen',who,o:t,opts:X.dk[t].slice(0,2)});
}

// ---------- what lasts: E asks these when it works something out ----------
const godOf = (S,w,g) => has(S,ORACLE) && S.X[w].gods.includes(g);
const holds = (S,w,l) => has(S,COUNCIL) && S.X.ch.some(c => c.h===w && c.l===l);
const held = (S,w) => has(S,COUNCIL) ? S.X.ch.filter(c => c.h===w).length : 0;
function price(S, who, p){ if(godOf(S,who,'njord')) return 1; return holds(S,who,'weights') ? Math.max(1,p-1) : p; }
const fewer = (S,who) => holds(S,who,'works') ? 1 : 0;
const sale = (S,who) => holds(S,who,'grain') ? 2 : 0;
const redShields = (S,who) => (holds(S,who,'levy')?1:0) - (holds(S,RIVAL(who),'ramparts')?1:0);
function symbols(S, w, set){ if(holds(S,w,'letters')) set.add('star'); }
// a card or a wonder was built
function gained(S, who, c){
  if(godOf(S,who,'lakshmi')) K.addCoins(S,who,1);
  if(c.t==='mil' && holds(S,who,'spoils')) K.addCoins(S,who,3);
}
const envoyCost = (S,who) => 1 + S.X[who].env.length;
function quote(S, who, c){
  if(c.t==='env'){ const n = envoyCost(S,who); return {cc:n,trade:0,buy:{},saved:0,total:n,ok:S.P[who].coins>=n,prices:{}}; }
  if(S.X[who].om.includes(c.o)) return {cc:0,trade:0,buy:{},saved:0,total:0,ok:true,omen:true};
  return E.quote(S, who, c.cr, c.cc, 0);
}
function score(S, who, sc){
  const p = S.P[who], X = S.X[who];
  if(has(S,ORACLE)){
    sc.sct = SCT_VP[X.sct.length]; sc.god = 0;
    if(X.gods.includes('seshat')) sc.god += 2*E.symbols(p,S).size;
    if(X.gods.includes('hestia')) sc.god += Math.min(12, 2*E.ofType(p,'civ'));
    if(X.gods.includes('concordia')) sc.god += 3*Math.min(...['civ','sci','mil','com'].map(t => E.ofType(p,t)));
    if(X.gods.includes('nike')) sc.god += sc.mil;
  }
  if(has(S,COUNCIL)){
    sc.cou = held(S,who)*(HALL_VP + (holds(S,who,'seats')?1:0)) + (holds(S,who,'crowns') ? E.ofType(p,'civ') : 0);
    if(holds(S,who,'mint')) sc.coin = Math.floor(p.coins/2);
  }
}

// ---------- the council ----------
// Who holds each chamber (strictly more markers; a tie: nobody), and what follows from it
function recount(S){
  const X = S.X, up = [];
  X.ch.forEach((c,n) => { const a = X.mk.A[n], b = X.mk.B[n], h = a>b?'A':b>a?'B':null; if(h===c.h) return;
    const was = c.h; c.h = h; up.push(n); S.fx.push({k:'hall',n,h,was});
    if(h && !c.up){ c.up = 1; K.log(S,h,'takes the Chamber of '+HALLS[n].n+' and turns up its law: '+LAWS[c.l].n+'.'); }
    else K.log(S, h||was, h ? 'takes the Chamber of '+HALLS[n].n+'.' : 'no longer holds the Chamber of '+HALLS[n].n+'.'); });
  if(!up.length || S.winner) return;
  ['A','B'].forEach(w => { if(!S.winner && held(S,w)===6){ S.winner = {who:w,how:'council'}; K.log(S,w,'holds all six chambers! Victory by council.'); } });
  ['A','B'].forEach(w => K.checkSci(S,w));
}
function mark(S, w, n, d){ S.X.mk[w][n] += d; S.fx.push({k:'mark',who:w,n,d}); }
const total = (S,w) => S.X.mk[w].reduce((a,b) => a+b, 0);
// The conflict pawn reached a looting mark. With the Council it costs markers, not coins (coins if there are no markers).
function loot(S, loser, n){
  if(!has(S,COUNCIL)) return false;
  const c = Math.min(n===2?1:2, total(S,loser)); if(!c) return false;
  const who = RIVAL(loser); K.log(S,who,'breaks into the council: '+c+' marker'+(c>1?'s':'')+' of '+S.names[loser]+' must go.');
  S.pending.push({k:'oust',who,left:c}); S.fx.push({k:'breakin',who,n:c}); return true;
}

// ---------- gods ----------
const placeCost = (who,n) => PRICE[who==='A' ? n : 5-n];
function callQuote(S, who, n, mask){
  const off = S.X[who].off.reduce((a,v,k) => a + (mask>>k & 1 ? v : 0), 0), base = placeCost(who,n), tot = Math.max(0, base-off);
  return {base, off, total:tot, ok:S.P[who].coins>=tot};
}
const unbuilt = (S,w) => S.P[w].won.filter(x => !x.b && !x.gone);
const freeWonders = S => S.built<7;
const ptahQuote = (S,who,wid) => { const W = E.WONDERS[wid]; return E.quote(S, who, W.cr, W.cc, (E.hasTok(S.P[who],'archi')?2:0) + fewer(S,who) + 2); };
// has the wonder a power that can be used again?
function forgeable(S, who, wid){ const W = E.WONDERS[wid], o = S.P[RIVAL(who)];
  return !!(W.coins || W.sh || W.again || (W.steal && o.coins) || (W.destroy && o.cards.some(c => E.CARDS[c].t===W.destroy)) || (W.library && S.box.length) || (W.maus && S.discard.length)); }
// can this god do anything for this player now? (left: coins after paying). An empty string, or why not
function godStop(S, who, g, left){
  const o = RIVAL(who), me = S.P[who], T = S.P[o], ms = who==='A'?S.mil:-S.mil;
  switch(g){
    case 'thoth': return S.board.length ? '' : 'There are no progress tokens left on the board.';
    case 'lethe': return E.ofType(T,'sci') ? '' : 'Your rival has no green cards.';
    case 'hermes': return T.coins>=2 ? '' : 'Your rival has no coins to give.';
    case 'ptah': { if(!freeWonders(S) || !unbuilt(S,who).length) return 'You have no wonder left to build.';
      const was = me.coins; me.coins = left; const ok = unbuilt(S,who).some(w => ptahQuote(S,who,w.id).ok); me.coins = was; return ok ? '' : 'You couldn’t pay for a wonder afterwards.'; }
    case 'hephaestus': return me.won.some(w => w.b && forgeable(S,who,w.id)) ? '' : 'None of your built wonders has a power to use again.';
    case 'poseidon': return unbuilt(S,o).length ? '' : 'Your rival has no unbuilt wonders.';
    case 'ares': return E.ofType(me,'mil') ? '' : 'You have no red cards.';
    case 'eirene': return ms<0 ? '' : 'The pawn isn’t on your side of the track.';
  }
  return '';
}
// Why can't this player call on this place now? '' when they can.
function callStop(S, who, n, mask){
  const p = S.X.sh[n]; if(S.age<2) return 'The shrine opens in Age II.';
  if(!p || p.used) return 'This god has already answered.';
  const q = callQuote(S,who,n,mask); if(!q.ok) return 'You need '+(q.total-S.P[who].coins)+' more coin'+(q.total-S.P[who].coins===1?'':'s')+'.';
  return godStop(S, who, p.g, S.P[who].coins-q.total);
}
function answer(S, who, g){
  const o = RIVAL(who), me = S.P[who];
  switch(g){
    case 'thoth': S.pending.push({k:'token',who}); break;
    case 'lethe': S.pending.push({k:'destroy',who,t:'sci'}); break;
    case 'hermes': { const d = K.loseCoins(S,o,Math.min(8,Math.floor(S.P[o].coins/2))); K.addCoins(S,who,d); K.log(S,o,'hands over '+d+' coins.'); break; }
    case 'janus': S.pending.push({k:'free',who}); break;
    case 'ptah': S.pending.push({k:'raise',who,by:'ptah'}); break;
    case 'hephaestus': S.pending.push({k:'forge',who}); break;
    case 'poseidon': S.pending.push({k:'ruin',who}); break;
    case 'ares': K.military(S,who,Math.min(3,E.ofType(me,'mil'))); break;
    case 'eirene': { const from = S.mil; S.mil = 0; S.fx.push({k:'mil',from,to:0,who}); K.log(S,who,'brings the pawn back to the middle.'); break; }
  }
  if(g==='seshat') K.checkSci(S,who);
}

// ---------- plots ----------
function plotStop(S, who, id){
  const o = RIVAL(who), X = S.X;
  switch(id){
    case 'books': return S.P[o].coins ? '' : 'Your rival has no coins.';
    case 'deed': return S.P[o].cards.some(c => ['raw','man'].includes(E.CARDS[c].t)) ? '' : 'Your rival has no brown or grey cards.';
    case 'whispers': return total(S,o) ? '' : 'Your rival has no markers.';
    case 'double': return X.mk.A.some((a,n) => a!==X.mk.B[n]) ? '' : 'There are no markers to swap.';
    case 'pupil': return S.box.length ? '' : 'There are no progress tokens left out of play.';
    case 'plans': return freeWonders(S) && unbuilt(S,who).length ? '' : 'You have no wonder left to build.';
  }
  return '';
}
function spring(S, who, id){
  const o = RIVAL(who);
  switch(id){
    case 'march': K.military(S,who,3); break;
    case 'books': K.addCoins(S,who,K.loseCoins(S,o,6)); break;
    case 'deed': S.pending.push({k:'deed',who}); break;
    case 'whispers': S.pending.push({k:'oust',who,left:Math.min(3,total(S,o))}); break;
    case 'gallery': S.pending.push({k:'speak',who,p:'',left:3,not:[]}); break;
    case 'double': S.pending.push({k:'swap',who}); break;
    case 'pupil': S.pending.push({k:'library',who,opts:K.shuffle(S.box,S).slice(0,2)}); break;
    case 'plans': S.pending.push({k:'raise',who,by:'plans'}); break;
  }
}

// ---------- moves ----------
const bad = m => { throw new Error(m); };
// An envoy or a sanctuary was taken and paid for (E's 'build')
function gain(S, who, id, q){
  const c = CARDS[id], X = S.X[who];
  if(c.t==='sct'){ X.sct.push(id); K.log(S,who,'builds the '+c.n+(q.omen?' for free (omen)':q.total?' for '+q.total+' coins':'')+'.'); gained(S,who,c); return; }
  X.env.push(id); K.log(S,who,'welcomes the '+c.n+' for '+q.total+' coin'+(q.total===1?'':'s')+'.'); gained(S,who,c);
  S.pending.push(c.role==='schemer' ? {k:'scheme',who} : {k:'speak',who,p:c.p,left:c.p?1:2,not:[]});
}
const int = (v,n) => Number.isInteger(v) && v>=0 && v<n;
// Is the head of the pending list a choice of this kind for this player? Every add-on move checks all it is given: a move that
// doesn't fit the state has to throw (the devices' shared log is sorted out by exactly that).
const head = (S, ...ks) => { const pd = S.pending[0]; if(S.phase!=='pending' || !pd || !ks.includes(pd.k)) bad('Not now'); return pd; };
function act(S, a, who){
  const X = S.X, o = RIVAL(who), me = S.P[who];
  switch(a.type){
    case 'omen': { const pd = head(S,'omen'); if(!pd.opts[a.g] || !int(a.g,2) || !int(a.n,6) || X.sh[a.n]) bad('No such place');
      const g = pd.opts[a.g]; S.pending.shift(); X.sh[a.n] = {g, o:pd.o, by:who, up:0, used:null};
      X.dk[pd.o] = X.dk[pd.o].filter(x => !pd.opts.includes(x)).concat(pd.opts.filter(x => x!==g));
      K.log(S,who,'puts a god of '+ORDERS[pd.o]+' face down in place '+(a.n+1)+' of the shrine.'); S.fx.push({k:'enshrine',who,n:a.n}); return true; }
    case 'call': { if(S.phase!=='play' || !has(S,ORACLE) || !int(a.n,6) || !int(a.m, 1<<X[who].off.length)) bad('Not now');
      const stop = callStop(S,who,a.n,a.m); if(stop) bad(stop);
      const p = X.sh[a.n], q = callQuote(S,who,a.n,a.m);
      S.lastTurn = who; p.used = who; X[who].gods.push(p.g); X[who].off = X[who].off.filter((v,k) => !(a.m>>k & 1));
      if(q.total) K.loseCoins(S,who,q.total);
      K.log(S,who,'calls on '+GODS[p.g].n+(q.total?' for '+q.total+' coin'+(q.total===1?'':'s'):' for free')+(q.off?', with an offering':'')+'.'); S.fx.push({k:'god',who,g:p.g,n:a.n});
      answer(S,who,p.g); return true; }
    case 'free': { head(S,'free'); if(!int(a.i,S.slots.length) || !K.access(S,a.i)) bad('Card not available');
      const id = S.slots[a.i].c; S.pending.shift(); K.takeSlot(S,a.i,who,'build');
      if(E.CARDS[id]){ K.log(S,who,'builds '+E.CARDS[id].n+' for free (Janus).'); K.gainCard(S,who,id,false); }
      else gain(S,who,id,{total:0});
      return true; }
    case 'raise': { const pd = head(S,'raise'), wo = me.won[a.n]; if(!int(a.n,me.won.length) || wo.b || wo.gone || !freeWonders(S)) bad('Wonder unavailable');
      if(pd.by==='ptah'){ const q = ptahQuote(S,who,wo.id); if(!q.ok) bad('Cannot afford wonder'); S.pending.shift(); K.pay(S,who,q); } else S.pending.shift();
      wo.b = 1; K.raise(S,who,wo.id); return true; }
    case 'forge': { head(S,'forge'); const wo = me.won[a.n]; if(!int(a.n,me.won.length) || !wo.b || !forgeable(S,who,wo.id)) bad('Wonder unavailable');
      S.pending.shift(); K.log(S,who,'uses the powers of '+E.WONDERS[wo.id].n+' again.'); S.fx.push({k:'wonder',who,w:wo.id}); K.powers(S,who,wo.id); return true; }
    case 'ruin': { head(S,'ruin'); const wo = S.P[o].won[a.n]; if(!int(a.n,S.P[o].won.length) || wo.b || wo.gone) bad('Wonder unavailable');
      S.pending.shift(); wo.gone = 1; K.log(S,who,'brings down '+E.WONDERS[wo.id].n+' before it stands and takes 4 coins. It can’t be built.'); S.fx.push({k:'ruin',who,w:wo.id}); K.addCoins(S,who,4); return true; }
    case 'chamber': { const pd = head(S,'speak','oust','swap'), n = a.n; if(!int(n,6)) bad('No such chamber');
      if(pd.k==='speak'){ if(pd.not.includes(n)) bad('Choose another chamber');
        const v = pd.p && HALLS[n].p===pd.p ? 2 : 1; mark(S,who,n,v); K.log(S,who,'adds '+v+' marker'+(v>1?'s':'')+' to the Chamber of '+HALLS[n].n+'.');
        pd.not.push(n); if(!--pd.left) S.pending.shift(); }
      else if(pd.k==='oust'){ if(!X.mk[o][n]) bad('No marker there'); mark(S,o,n,-1); K.log(S,who,'removes a marker of '+S.names[o]+' from the Chamber of '+HALLS[n].n+'.');
        if(!--pd.left || !total(S,o)) S.pending.shift(); }
      else { const x = X.mk.A[n], y = X.mk.B[n]; if(x===y) bad('Nothing to swap'); mark(S,'A',n,y-x); mark(S,'B',n,x-y); S.pending.shift(); K.log(S,who,'swaps the markers in the Chamber of '+HALLS[n].n+'.'); }
      recount(S); return true; }
    case 'shift': { head(S,'scheme'); const t = a.n+a.d; if(!int(a.n,6) || Math.abs(a.d)!==1 || !int(t,6) || !X.mk[o][a.n]) bad('No such marker');
      S.pending.shift(); mark(S,o,a.n,-1); mark(S,o,t,1); K.log(S,who,'moves a marker of '+S.names[o]+' from '+HALLS[a.n].n+' to '+HALLS[t].n+'.'); recount(S); return true; }
    case 'draw': { head(S,'scheme'); if(!X.pk.length) bad('No plots left');
      S.pending[0] = {k:'plot',who,opts:X.pk.splice(0,2)}; K.log(S,who,'looks at two plots.'); return true; }
    case 'keep': { const pd = head(S,'plot'); if(!int(a.g,pd.opts.length)) bad('No such plot');
      S.pending.shift(); X[who].plots.push({id:pd.opts[a.g],p:0}); X.pk.push(...pd.opts.filter((_,k) => k!==a.g)); K.log(S,who,'keeps a plot, face down.'); S.fx.push({k:'plot',who}); return true; }
    case 'tuck': { const pl = has(S,COUNCIL) && int(a.j,X[who].plots.length) && X[who].plots[a.j]; if(S.phase!=='play' || !pl || pl.p || !int(a.i,S.slots.length) || !K.access(S,a.i)) bad('Not now');
      const id = S.slots[a.i].c, v = E.discardValue(S,who); S.lastTurn = who; K.takeSlot(S,a.i,who,'plot'); K.addCoins(S,who,v); pl.p = 1; K.log(S,who,'gives up '+K.cd(id).n+' to prepare a plot, for '+v+' coins.'); S.fx.push({k:'ready',who}); return true; }
    case 'spring': { const pl = has(S,COUNCIL) && int(a.j,X[who].plots.length) && X[who].plots[a.j]; if(S.phase!=='play' || !pl || !pl.p) bad('Not now');
      const stop = plotStop(S,who,pl.id); if(stop) bad(stop);
      X[who].plots.splice(a.j,1); X.sprung.push({w:who,id:pl.id}); X.stay = who;
      K.log(S,who,'springs a plot: '+PLOTS[pl.id].n+'.'); S.fx.push({k:'spring',who,p:pl.id}); spring(S,who,pl.id); return true; }
    case 'deed': { head(S,'deed'); const T = S.P[o], id = int(a.n,T.cards.length) && T.cards[a.n]; if(!id || !['raw','man'].includes(E.CARDS[id].t)) bad('Bad target');
      S.pending.shift(); T.cards.splice(a.n,1); me.cards.push(id); K.log(S,who,'takes '+E.CARDS[id].n+' from '+S.names[o]+'.'); S.fx.push({k:'deed',who,c:id}); return true; }
  }
  return false;
}
// Springing a plot comes on top of the turn: when everything it asked is answered, the same player goes on.
function stays(S){ if(!S.X.stay) return false; S.cur = S.X.stay; S.X.stay = null; S.phase = 'play'; return true; }
// E's 'skip' is only a way out of a choice with nothing to choose
function maySkip(S){ if(['omen','free','raise','forge','ruin','speak','oust','swap','scheme','plot','deed'].includes(S.pending[0].k) && choices(S).length) bad('You have to choose'); }

// ---------- every legal move (the whole duel's, with or without add-ons) ----------
function choices(S){
  const pd = S.pending[0], who = pd.who, o = RIVAL(who), L = [], six = [0,1,2,3,4,5], X = S.X;
  switch(pd.k){
    case 'token': S.board.forEach(t => L.push({type:'token',t})); break;
    case 'library': pd.opts.forEach(t => L.push({type:'token',t})); break;
    case 'destroy': [...new Set(S.P[o].cards.filter(c => E.CARDS[c].t===pd.t))].forEach(c => L.push({type:'destroy',c})); break;
    case 'maus': [...new Set(S.discard)].forEach(c => L.push({type:'maus',c})); break;
    case 'omen': pd.opts.forEach((_,g) => six.forEach(n => { if(!X.sh[n]) L.push({type:'omen',g,n}); })); break;
    case 'free': E.accessibleList(S).forEach(i => L.push({type:'free',i})); break;
    case 'raise': S.P[who].won.forEach((w,n) => { if(!w.b && !w.gone && freeWonders(S) && (pd.by!=='ptah' || ptahQuote(S,who,w.id).ok)) L.push({type:'raise',n}); }); break;
    case 'forge': S.P[who].won.forEach((w,n) => { if(w.b && forgeable(S,who,w.id)) L.push({type:'forge',n}); }); break;
    case 'ruin': S.P[o].won.forEach((w,n) => { if(!w.b && !w.gone) L.push({type:'ruin',n}); }); break;
    case 'speak': six.forEach(n => { if(!pd.not.includes(n)) L.push({type:'chamber',n}); }); break;
    case 'oust': six.forEach(n => { if(X.mk[o][n]) L.push({type:'chamber',n}); }); break;
    case 'swap': six.forEach(n => { if(X.mk.A[n]!==X.mk.B[n]) L.push({type:'chamber',n}); }); break;
    case 'scheme': if(X.pk.length) L.push({type:'draw'}); six.forEach(n => { if(X.mk[o][n]) [-1,1].forEach(d => { if(n+d>=0 && n+d<6) L.push({type:'shift',n,d}); }); }); break;
    case 'plot': pd.opts.forEach((_,g) => L.push({type:'keep',g})); break;
    case 'deed': S.P[o].cards.forEach((c,n) => { if(['raw','man'].includes(E.CARDS[c].t)) L.push({type:'deed',n}); }); break;
  }
  return L;
}
function legal(S){
  const who = E.actor(S), L = []; if(!who || S.phase==='over') return L;
  if(S.phase==='draft') return E.draftOptions(S).map(w => ({type:'draft',w}));
  if(S.phase==='choose') return [{type:'start',who:'A'},{type:'start',who:'B'}];
  if(S.phase==='pending'){ const c = choices(S); return c.length ? c : [{type:'skip'}]; }
  const me = S.P[who], X = S.X && S.X[who];
  E.accessibleList(S).forEach(i => {
    if(E.cardQuote(S,who,S.slots[i].c).ok) L.push({type:'build',i});
    L.push({type:'discard',i});
    if(S.built<7) me.won.forEach(w => { if(!w.b && !w.gone && E.wonderQuote(S,who,w.id).ok) L.push({type:'wonder',i,w:w.id}); });
    if(X) X.plots.forEach((p,j) => { if(!p.p) L.push({type:'tuck',i,j}); });
  });
  if(X && has(S,ORACLE) && S.age>1) S.X.sh.forEach((p,n) => { for(let m=0; m<1<<X.off.length; m++) if(!callStop(S,who,n,m)) L.push({type:'call',n,m}); });
  if(X) X.plots.forEach((p,j) => { if(p.p && !plotStop(S,who,p.id)) L.push({type:'spring',j}); });
  return L;
}

// ---------- move codes: letters the duel doesn't use, at most 3 characters ----------
const b36 = n => n.toString(36);
function encode(S, a){
  switch(a.type){
    case 'omen': return 'o'+a.g+a.n;
    case 'call': return 'g'+a.n+a.m;
    case 'free': return 'f'+b36(a.i);
    case 'raise': return 'h'+a.n;
    case 'forge': return 'e'+a.n;
    case 'ruin': return 'r'+a.n;
    case 'chamber': return 'c'+a.n;
    case 'shift': return 'v'+a.n+(a.d<0?'l':'r');
    case 'draw': return 'l';
    case 'keep': return 'n'+a.g;
    case 'tuck': return 'q'+b36(a.i)+a.j;
    case 'spring': return 'z'+a.j;
    case 'deed': return 'y'+b36(a.n);
  }
  throw new Error('Unencodable move');
}
function decode(S, c){
  const r = c.slice(1), d = k => /^\d$/.test(r[k]||'') ? +r[k] : -1, i = k => /^[0-9a-z]$/.test(r[k]||'') ? parseInt(r[k],36) : -1;
  const len = {o:2,g:2,f:1,h:1,e:1,r:1,c:1,v:2,l:0,n:1,q:2,z:1,y:1}[c[0]]; if(len===undefined || r.length!==len) throw new Error('Unknown move code '+c);
  switch(c[0]){
    case 'o': return {type:'omen',g:d(0),n:d(1)};
    case 'g': return {type:'call',n:d(0),m:d(1)};
    case 'f': return {type:'free',i:i(0)};
    case 'h': return {type:'raise',n:d(0)};
    case 'e': return {type:'forge',n:d(0)};
    case 'r': return {type:'ruin',n:d(0)};
    case 'c': return {type:'chamber',n:d(0)};
    case 'v': return {type:'shift',n:d(0),d:r[1]==='l'?-1:r[1]==='r'?1:0};
    case 'l': return {type:'draw'};
    case 'n': return {type:'keep',g:d(0)};
    case 'q': return {type:'tuck',i:i(0),j:d(1)};
    case 'z': return {type:'spring',j:d(0)};
    case 'y': return {type:'deed',n:i(0)};
  }
}
const FOLLOW = 'ofhercvlny';                       // codes that answer a choice (the others begin a turn or a spring)

// ---------- who may see what ----------
// What a seat (or nobody: null, for the table device) sees of the secrets. The state itself knows everything, on every
// device: it is worked out from the game's code. The screens draw from this, never from S.X.sh, .plots, .ch or .opts.
function view(S, seat){
  const X = S.X, over = S.phase==='over', V = {};
  if(has(S,ORACLE)) V.sh = X.sh.map((p,n) => p ? {n, o:p.o, g:p.up||over||(seat && p.by===seat) ? p.g : null, up:p.up, by:p.by, used:p.used} : {n, empty:1});
  if(has(S,COUNCIL)){
    V.ch = X.ch.map((c,n) => ({n, l:c.up||over ? c.l : null, h:c.h, A:X.mk.A[n], B:X.mk.B[n]}));
    V.plots = {}; ['A','B'].forEach(w => { V.plots[w] = X[w].plots.map((p,j) => ({j, p:p.p, id:over||(seat && w===seat) ? p.id : null})); });
  }
  const pd = S.phase==='pending' && S.pending[0]; V.opts = pd && ['omen','plot'].includes(pd.k) && seat===pd.who ? pd.opts : null;
  return V;
}
// the ids a seat must not be able to read anywhere (the tests look for them, and for their names)
function secrets(S, seat){
  if(!S.x || S.phase==='over') return [];
  const X = S.X, L = [], V = view(S,seat);
  if(V.sh) X.sh.forEach((p,n) => { if(p && !V.sh[n].g) L.push(GODS[p.g]); });
  if(V.ch){ X.ch.forEach((c,n) => { if(!V.ch[n].l) L.push(LAWS[c.l]); }); ['A','B'].forEach(w => X[w].plots.forEach((p,j) => { if(!V.plots[w][j].id) L.push(PLOTS[p.id]); })); }
  const pd = S.phase==='pending' && S.pending[0]; if(pd && !V.opts && ['omen','plot'].includes(pd.k)) pd.opts.forEach(id => L.push(GODS[id]||PLOTS[id]));
  return L;
}
// Can the choice at hand be made on a device everybody looks at? (gods and plots that only one player may see: no)
const open = S => !(S.phase==='pending' && ['omen','plot'].includes(S.pending[0].k));

// ---------- how good is it? (the coach, and the simple player of the tests) ----------
// worth(S,w): about how many points ahead w stands, from what w can see. rate(S,a): what a move adds to that for the player
// who makes it. Nothing hidden goes in: cards, gods, plots and tokens that a move would only then turn up count as an average.
const SYM_V = [0,1,2.4,4.4,7.6,15,300], MIL_V = [0,1.2,2.3,4.2,4.9,5.8,8.5,10.5,15,300], TOK_V = {econ:2,archi:4,mason:2.5,strat:3.5,theo:4.5,law:0,urban:2,agri:0,math:3,philo:0};
const LAW_V = {works:4,letters:0,crowns:2,seats:0,grain:3.5,weights:4.5,mint:1,levy:3.5,ramparts:2.5,spoils:3};
function side(S, w){
  const p = S.P[w], X = S.X && S.X[w], o = RIVAL(w), rest = S.slots.filter(s => !s.t).length + 20*(3-(S.age||0));
  const t = Math.min(1, rest/60), late = Math.min(1, rest/8), sc = E.scoreOf(S,w), pr = E.prod(p), ms = Math.max(0, w==='A'?S.mil:-S.mil);
  let v = sc.total - sc.mil - sc.coin + Math.max(sc.coin, p.coins/3) + Math.min(p.coins,9)*.3*Math.min(1,t*2);
  for(const r in pr) v += [0,3.2,4.6,5.2,5.5][Math.min(4,pr[r])]*t;
  E.flexes(p).forEach(f => { v += (1.6+f.length*.5)*t; });
  p.cards.forEach(id => { const c = E.CARDS[id]; if(c.fix) v += 1.9*t*Math.min(2,c.fix.length); if(c.chain && c.a<3) v += .9*t; });
  const sy = E.symbols(p,S), cnt = {}; p.cards.forEach(id => { const k = E.CARDS[id].sci; if(k) cnt[k] = (cnt[k]||0)+1; });
  v += sy.size>=6 ? 300 : SYM_V[sy.size]*late; if(S.board.length) for(const k in cnt) if(cnt[k]===1 && !['astro','sundial'].includes(k)) v += .7*t;
  p.tok.forEach(k => { v += (TOK_V[k]||0)*Math.min(1,t*1.4); });
  v += ms>=9 ? 300 : MIL_V[ms]*late + sc.mil*(1-late);
  if(S.built<7) v += p.won.filter(x => !x.b && !x.gone).length*2.4*Math.min(1,t*2);
  if(X){
    v += X.off.reduce((a,n) => a+n*.33, 0);
    if(has(S,ORACLE)){ if(S.age<3) v += X.om.length*1.6;
      X.gods.forEach(g => { v += ({seshat:2,lakshmi:rest*.36/3,njord:9*t,hestia:2.5,concordia:3,nike:1.5}[g]||0)*(g==='lakshmi'||g==='njord'?1:Math.min(1,t*1.5)); }); }
    if(has(S,COUNCIL)){ let h = 0;
      S.X.ch.forEach((c,n) => { const m = S.X.mk[w][n]-S.X.mk[o][n]; v += S.X.mk[w][n]*.25; if(c.h!==w) return; h++; v += (LAW_V[c.up?c.l:'levy'])*t + .5*Math.min(2,m-1)*late; });
      v += h===6 ? 300 : [0,0,0,.8,3,9][h]*late;
      X.plots.forEach(q => { v += (q.p ? 7 : 3.4)*late; }); }
  }
  return v;
}
const worth = (S, w) => side(S,w) - side(S,RIVAL(w));
const lite = S => Object.assign({}, S, {hist:[], log:[], fx:[]});
const UNSEEN = {omen:3.2, plot:3.3, library:6.5};
// the best answer to the choices that follow a move, as far as the player can see before making it
function settleBest(T, who, seen, deep){
  if(T.winner || T.phase!=='pending' || T.pending[0].who!==who) return worth(T,who);
  const pd = T.pending[0];
  if(!seen && UNSEEN[pd.k]!==undefined){ const U = lite(T); U.pending = T.pending.slice(1); U.phase = U.pending.length?'pending':'play'; return UNSEEN[pd.k] + settleBest(U,who,seen,deep); }
  if(deep>3) return worth(T,who);
  let best = -1e9; const L = choices(T); if(!L.length) return worth(T,who);
  for(const a of L){ if(L.length>12 && a.type==='maus' && !['civ','sci','mil','gld'].includes(E.CARDS[a.c].t)) continue; best = Math.max(best, settleBest(E.apply(lite(T),a),who,false,deep+1)); }
  return best;
}
function rate(S, a){
  const who = E.actor(S), o = RIVAL(who), T = E.apply(lite(S),a);
  let v = settleBest(T, who, false, 0) - worth(S,who);
  if(a.type==='omen'){ const g = S.pending[0].opts[a.g], mine = placeCost(who,a.n), theirs = placeCost(o,a.n), like = fits(S,who,g)-fits(S,o,g); v += like*.4 + (like>=0 ? theirs-mine : mine-theirs)*.12*Math.abs(like); }
  if(a.type==='keep') v += plotStop(S,who,S.pending[0].opts[a.g]) ? -1.5 : ({plans:2,double:1.2,pupil:1,deed:.6}[S.pending[0].opts[a.g]]||0);
  if(T.winner) return v;
  const again = T.again || (T.phase==='play' && T.cur===who && a.type!=='spring'); if(again) v += 3.5;
  if(S.phase==='play' && !again && a.i!==undefined){           // what the move opens for the other player (only cards that lay face up count)
    const op = E.accessibleList(T).filter(i => !E.access(S,i)); v -= op.length*.45;
    for(const i of E.accessibleList(T)){ if(!S.slots[i].up || !E.CARDS[S.slots[i].c] || !E.cardQuote(T,o,S.slots[i].c).ok) continue; const c = E.CARDS[S.slots[i].c], ms = o==='A'?T.mil:-T.mil;
      if((c.sh && ms+c.sh+(E.hasTok(T.P[o],'strat')?1:0)>=9) || (c.sci && E.symbols(T.P[o],T).size===5 && !E.symbols(T.P[o],T).has(c.sci))) { v -= 60; break; } }
  }
  if(a.type==='call' || a.type==='spring') v += a.type==='call' ? .2 : -.1;
  return v;
}
// how well a god suits a player, for choosing omens
function fits(S, w, g){ const p = S.P[w], ms = w==='A'?S.mil:-S.mil;
  return {thoth:7, seshat:4+E.symbols(p,S).size, lethe:3+E.ofType(S.P[RIVAL(w)],'sci'), hermes:5, lakshmi:5, njord:6, hestia:5+E.ofType(p,'civ'), janus:7, concordia:6, ptah:7,
    hephaestus:5+E.builtW(p), poseidon:5, ares:3+E.ofType(p,'mil'), nike:4+Math.max(0,ms), eirene:3+Math.max(0,-ms)}[g] || 5; }
function best(S){ let b = null; for(const a of legal(S)){ const v = rate(S,a); if(!b || v>b.v) b = {a,v}; } return b; }

return {worth, rate, best, ORACLE, COUNCIL, ORDERS, GODS, PRICE, OFFERS, SCT_VP, PAIRS, HALLS, HALL_VP, LAWS, PLOTS, CARDS, WONDERS:{}, TOKENS:{}, FOLLOW,
  setup, deal, ageStart, turned, tidy, price, fewer, sale, redShields, symbols, gained, quote, score, loot, gain, act, stays, maySkip, legal, encode, decode,
  has, held, holds, godOf, placeCost, callQuote, callStop, plotStop, ptahQuote, forgeable, envoyCost, view, secrets, open};
})();
