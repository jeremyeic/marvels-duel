// ===== GRAND TABLE ENGINE: 3–7 players, simultaneous drafting. Pure rules, no DOM. Depends on E (duel engine). =====
const EG = (() => {
const CARDS = E.CARDS, TOKENS = E.TOKENS, RES = E.RES;
const CK = Object.keys(CARDS), TK = Object.keys(TOKENS);
const SEATS = ['A','B','C','D','E','F','G'];
const WAR_PTS = [0, 1, 3, 5];
const BOT_NAMES = ['Nefru', 'Tavi', 'Kassos', 'Ilka', 'Doros', 'Mira', 'Senna'];
const STYLES = ['builder', 'science', 'military', 'trader'];
const SCN = E.SCN;
const ROMAN = ['', 'I', 'II', 'III'];
const LOG_MAX = 150;

// ---- Wonder boards: home resource + three stages (resource cost only)
const st = (cr, o) => Object.assign({cr}, o || {});
const BOARDS = {
  w_pyr: {home:'S', stages:[st('CC',{vp:3}), st('SSS',{vp:5}), st('SSSP',{vp:8})]},
  w_col: {home:'C', stages:[st('WW',{vp:3}), st('CCC',{sh:2}), st('CCGG',{vp:6})]},
  w_lig: {home:'W', stages:[st('SS',{vp:3}), st('WWG',{flex:'WCS'}), st('SSSP',{vp:6})]},
  w_gar: {home:'C', stages:[st('CC',{vp:3}), st('WWP',{last:1}), st('CCCG',{vp:5})]},
  w_lib: {home:'P', stages:[st('WW',{vp:3}), st('WGP',{library:1}), st('WWWS',{vp:5})]},
  w_mau: {home:'G', stages:[st('CC',{vp:3}), st('SSP',{maus:1}), st('CCCW',{vp:5})]},
  w_art: {home:'S', stages:[st('SS',{coins:6}), st('WWG',{vp:4,coins:4}), st('SSSP',{vp:6})]},
  w_zeu: {home:'W', stages:[st('WW',{vp:3}), st('SSC',{mason:1}), st('WWWG',{vp:6})]},
  w_cir: {home:'S', stages:[st('CC',{vp:2,sh:1}), st('SSW',{vp:2,sh:1}), st('SSGG',{vp:5,sh:1})]},
  w_app: {home:'C', stages:[st('WW',{vp:3}), st('CCS',{coins:5,steal:2}), st('SSWP',{vp:6})]},
  w_pir: {home:'W', stages:[st('CC',{vp:3}), st('WWS',{fix:'WCSGP'}), st('WWGP',{vp:6})]},
  w_sph: {home:'G', stages:[st('CC',{vp:3}), st('WWS',{wild:1}), st('SSPP',{vp:6})]},
};
const BOARD_IDS = Object.keys(E.WONDERS).filter(w => BOARDS[w]);

// ---- Deck copies: one copy for each listed player count <= n. Guilds are not listed (dealt at random in Age III).
const COPIES = {
  // Age I: 21 at 3, then 7 each at 4, 5, 6, 7
  woodcutter:[3,4,6], logcamp:[3,5], claypit:[3,4,7], claybank:[3,5], quarry:[3,5,7], stonepit:[3,6],
  glassblower:[3,4,6], press:[3,4,5],
  amphi:[3,6], altar:[3,7], baths:[3,5],
  scribe:[3,5], herbal:[3,6], tinker:[3,7], wheelw:[3],
  watch:[3,4], stable:[3,7], garrison:[3,5], palisade:[4],
  sdepot:[3,6], cdepot:[3,7], wdepot:[3,6], tavern:[4,7],
  // Age II: 21 at 3, then 7 each at 4, 5, 6, 7
  sawmill:[3,4,6], brickyard:[3,4,7], cliffq:[3,5,6], glasskiln:[3,4,6], dryloft:[3,4,5],
  court:[3,5], statue:[3,6], temple:[3,7], aqueduct:[3,4], rostrum:[3,5],
  libr:[3,6], infirm:[3,7], school:[3,5], lab:[3,7],
  walls:[3,7], horsebr:[3,6], barracks:[4], archery:[3,5], parade:[3,7],
  forum:[3,4], caravan:[3,6], customs:[3], brewery:[5,7],
  // Age III (guilds added separately): 16 at 3, then 6, 6, 7, 7 at 4, 5, 6, 7
  senate:[3,5], ggardens:[3,6], pantheon:[3,4,7], obelisk:[4,6], palace:[3,5,7], townhall:[3,6],
  observ:[3,6], univ:[3], lyceum:[3,7], study:[3],
  fortress:[3,5], siege:[3,6], circus:[3,4,7], arsenal:[4,6], praet:[3,5],
  arena:[3,4,7], chamber:[3,7], port:[4,7], armory:[5,6], lhouse:[3,5],
};
const GUILDS = CK.filter(id => CARDS[id].t === 'gld');

const TOKEN_TEXT = {
  agri: 'Take 6 coins now. Worth 4 points.',
  archi: 'Your wonder stages cost 2 fewer resources.',
  econ: 'Take 1 coin from the bank for every resource a neighbor buys from you.',
  law: 'Counts as the Scales science symbol.',
  mason: 'Your blue buildings cost 2 fewer resources.',
  math: 'Worth 3 points for each progress token you own, this one included.',
  philo: 'Worth 7 points.',
  strat: 'Each red building you build from now on gives 1 extra shield.',
  theo: 'Worth 2 points for each wonder stage you have built.',
  urban: 'Take 6 coins now, plus 2 coins each time you build a card free through a chain.',
};

// ---- utils
const clone = o => JSON.parse(JSON.stringify(o));
function rand(S){ let t=(S.rng=(S.rng+0x6D2B79F5)>>>0); t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }
function shuffle(a, S){ a = a.slice(); for (let i = a.length-1; i > 0; i--){ const j = Math.floor(rand(S)*(i+1)); const x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function fnv(str){ let h = 0x811c9dc5; for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
const b36 = (n, w) => n.toString(36).padStart(w, '0');
const seatsOf = n => SEATS.slice(0, n);
function left(S, s){ const i = S.seats.indexOf(s); return S.seats[(i+1) % S.seats.length]; }
function right(S, s){ const i = S.seats.indexOf(s); return S.seats[(i-1+S.seats.length) % S.seats.length]; }
const hasTok = (p, t) => p.tok.indexOf(t) >= 0;
const stagesOf = p => BOARDS[p.board].stages;
function hasPow(S, s, key){ const p = S.P[s], sts = stagesOf(p); for (let k = 0; k < p.stages; k++) if (sts[k][key]) return true; return false; }
const ofType = (p, t) => { let n = 0; for (const id of p.cards) if (CARDS[id].t === t) n++; return n; };
const nm = (S, s) => S.names[s] || s;

function log(S, who, t){ S.log.push({w:who, t, v:S.v}); if (S.log.length > LOG_MAX) S.log.splice(0, S.log.length - LOG_MAX); }
// Every bank coin goes through here (S.mint = net coins the bank has created).
function bank(S, who, d, why){
  const p = S.P[who];
  if (d < 0) d = -Math.min(-d, p.coins);
  if (!d) return 0;
  p.coins += d; S.mint += d;
  S.fx.push({k:'coins', who, d, why});
  return d;
}

// ---- city facts
function prodOf(S, s){
  const p = S.P[s], r = {W:0, C:0, S:0, G:0, P:0};
  r[BOARDS[p.board].home]++;
  for (const id of p.cards){ const pr = CARDS[id].prod; if (pr) for (let i = 0; i < pr.length; i++) r[pr[i]]++; }
  return r;
}
function flexOf(S, s){
  const p = S.P[s], f = [];
  for (const id of p.cards) if (CARDS[id].flex) f.push(CARDS[id].flex);
  const sts = stagesOf(p); for (let k = 0; k < p.stages; k++) if (sts[k].flex) f.push(sts[k].flex);
  return f;
}
function fixOf(S, s){
  const p = S.P[s]; let f = '';
  for (const id of p.cards) if (CARDS[id].fix) f += CARDS[id].fix;
  const sts = stagesOf(p); for (let k = 0; k < p.stages; k++) if (sts[k].fix) f += sts[k].fix;
  return f;
}
function shields(S, s){
  const p = S.P[s]; let n = p.extraSh || 0;
  for (const id of p.cards) n += CARDS[id].sh || 0;
  const sts = stagesOf(p); for (let k = 0; k < p.stages; k++) n += sts[k].sh || 0;
  return n;
}
function symbols(S, s){
  const p = S.P[s], set = new Set();
  for (const id of p.cards) if (CARDS[id].sci) set.add(CARDS[id].sci);
  if (hasTok(p, 'law')) set.add('scales');
  return set;
}
const wilds = (S, s) => hasPow(S, s, 'wild') ? 1 : 0;
const sciDiff = (S, s) => Math.min(7, symbols(S, s).size + wilds(S, s));
const blueDisc = (S, s) => (hasTok(S.P[s], 'mason') ? 2 : 0) + (hasPow(S, s, 'mason') ? 2 : 0);
const chainsOf = p => { const c = new Set(); for (const id of p.cards) if (CARDS[id].chain) c.add(CARDS[id].chain); return c; };
function guildCount(S, s, g){
  const f = p => g === 'rawman' ? ofType(p,'raw') + ofType(p,'man') : g === 'wonder' ? p.stages : g === 'money' ? p.coins : ofType(p, g);
  return Math.max(f(S.P[s]), f(S.P[left(S, s)]), f(S.P[right(S, s)]));
}
const perCount = (S, s, k) => k === 'wonder' ? S.P[s].stages : ofType(S.P[s], k);

// ---- paying for resources
const NOQ = () => ({ok:false, why:null, cc:0, trade:0, total:0, toL:0, toR:0, buy:{L:{}, R:{}}, chain:false, disc:0});
function costQuote(S, s, cr, cc, disc){
  const me = S.P[s], own = prodOf(S, s), lp = prodOf(S, left(S, s)), rp = prodOf(S, right(S, s)), fx = fixOf(S, s);
  const price = {}; for (const r of RES) price[r] = fx.indexOf(r) >= 0 ? 1 : 2;
  const need = {W:0, C:0, S:0, G:0, P:0};
  for (let i = 0; i < cr.length; i++) need[cr[i]]++;
  let anyNeed = false;
  for (const r of RES){ need[r] = Math.max(0, need[r] - own[r]); if (need[r]) anyNeed = true; }
  let best = null;
  const evalNeed = () => {
    const m = {}; let d = disc || 0, used = 0;
    for (const r of RES){
      m[r] = need[r];
      const un = Math.max(0, m[r] - lp[r] - rp[r]);
      if (un > d) return; // cannot be bought from neighbors
      d -= un; m[r] -= un; used += un;
    }
    while (d > 0){ // discount: most expensive units next (prefer units that would come from the right)
      let pick = null;
      for (const r of RES) if (m[r] > 0){
        if (!pick || price[r] > price[pick] || (price[r] === price[pick] && m[r] > lp[r] && !(m[pick] > lp[pick]))) pick = r;
      }
      if (!pick) break;
      m[pick]--; d--; used++;
    }
    const bL = {}, bR = {}; let toL = 0, toR = 0;
    for (const r of RES) if (m[r] > 0){
      const a = Math.min(m[r], lp[r]), b = m[r] - a;
      if (a){ bL[r] = a; toL += a * price[r]; }
      if (b){ bR[r] = b; toR += b * price[r]; }
    }
    const trade = toL + toR;
    if (!best || trade < best.trade || (trade === best.trade && toL > best.toL)) best = {trade, toL, toR, buy:{L:bL, R:bR}, disc:used};
  };
  if (!anyNeed) evalNeed();
  else {
    const fl = flexOf(S, s);
    const rec = i => {
      if (i === fl.length) return evalNeed();
      let usedFlex = false;
      for (let j = 0; j < fl[i].length; j++){ const r = fl[i][j]; if (need[r] > 0){ usedFlex = true; need[r]--; rec(i+1); need[r]++; } }
      if (!usedFlex) rec(i+1);
    };
    rec(0);
  }
  const q = NOQ(); q.cc = cc; q.total = cc;
  if (!best){ q.why = 'resources'; return q; }
  Object.assign(q, best); q.total = cc + best.trade;
  q.ok = me.coins >= q.total; q.why = q.ok ? null : 'coins';
  return q;
}
function quote(S, s, id){
  const me = S.P[s], c = CARDS[id];
  if (me.cards.indexOf(id) >= 0){ const q = NOQ(); q.why = 'owned'; return q; }
  if (c.free && chainsOf(me).has(c.free)){ const q = NOQ(); q.ok = true; q.chain = true; return q; }
  return costQuote(S, s, c.cr, c.cc, c.t === 'civ' ? blueDisc(S, s) : 0);
}
function stageQuote(S, s){
  const p = S.P[s];
  if (p.stages >= 3){ const q = NOQ(); q.why = 'done'; return q; }
  return costQuote(S, s, stagesOf(p)[p.stages].cr, 0, hasTok(p, 'archi') ? 2 : 0);
}

// ---- setup
function styleOf(gid, s){ return STYLES[fnv('style:' + gid + ':' + s) % STYLES.length]; }
function newGame(o){
  o = o || {};
  const n = Math.max(3, Math.min(7, o.n | 0 || 3)), seats = seatsOf(n);
  const R = {rng: E.seedOf(o.gid)};
  const boards = shuffle(BOARD_IDS, R).slice(0, n);
  const toks = shuffle(TK, R);
  const names = {}, bots = {}, style = {}, P = {}, hands = {}, picks = {};
  seats.forEach((s, i) => {
    const bot = !!(o.bots && o.bots[s]);
    if (bot){ bots[s] = 1; style[s] = styleOf(o.gid, s); }
    names[s] = (o.names && o.names[s]) || (bot ? BOT_NAMES[i] : 'Player ' + (i+1));
    P[s] = {coins:3, board:boards[i], stages:0, under:[], cards:[], tok:[], war:[], extraSh:0};
    hands[s] = []; picks[s] = null;
  });
  const S = {v:1, id:o.gid, n, seats, names, bots, style, created:o.created || 0,
    age:0, round:0, phase:'pick', inRound:[], hands, picks, P,
    board:toks.slice(0, 5), box:toks.slice(5), discard:[], pending:[],
    last:{}, wars:{}, log:[], fx:[], score:null, winner:null, mint:0, rng:R.rng};
  log(S, null, 'A grand table of ' + n + ' begins.');
  setupAge(S, 1);
  advance(S);
  return S;
}
function deckFor(S, age){
  let ids = [];
  for (const id of CK){ const c = CARDS[id]; if (c.a !== age || !COPIES[id]) continue; for (const th of COPIES[id]) if (th <= S.n) ids.push(id); }
  if (age === 3) ids = ids.concat(shuffle(GUILDS, S).slice(0, Math.min(S.n + 2, GUILDS.length)));
  return shuffle(ids, S);
}
function setupAge(S, age){
  S.age = age; S.round = 1;
  const deck = deckFor(S, age);
  S.seats.forEach((s, i) => { S.hands[s] = deck.slice(7*i, 7*i + 7); S.picks[s] = null; });
  S.inRound = S.seats.slice(); S.phase = 'pick';
  log(S, null, 'Age ' + ROMAN[age] + ' begins. Hands pass to the ' + (age === 2 ? 'right' : 'left') + '.');
  S.fx.push({k:'age', age});
}

// ---- whose move
function waiting(S){
  if (S.phase === 'pick') return S.inRound.filter(s => !S.picks[s]);
  if (S.phase === 'pending') return S.pending.length ? [S.pending[0].who] : [];
  return [];
}
function pendingOpts(S, pd){
  if (pd.k === 'token') return S.board.slice();
  if (pd.k === 'library') return pd.opts.filter(t => S.box.indexOf(t) >= 0);
  if (pd.k === 'maus'){ const me = S.P[pd.who], out = []; for (const c of S.discard) if (me.cards.indexOf(c) < 0 && out.indexOf(c) < 0) out.push(c); return out; }
  return [];
}
function legal(S, s){
  if (waiting(S).indexOf(s) < 0) return [];
  if (S.phase === 'pick'){
    const out = [], sq = stageQuote(S, s);
    S.hands[s].forEach((id, i) => {
      const q = quote(S, s, id);
      if (q.ok) out.push({type:'pick', i, act:'b', q});
      if (sq.ok) out.push({type:'pick', i, act:'w', q:sq});
      out.push({type:'pick', i, act:'s'});
    });
    return out;
  }
  const pd = S.pending[0], opts = pendingOpts(S, pd);
  if (!opts.length) return [{type:'skip'}];
  return pd.k === 'maus' ? opts.map(c => ({type:'maus', c})) : opts.map(t => ({type:'token', t}));
}

// ---- moves
function validate(S, s, m){
  if (S.phase === 'over') throw new Error('The game is over');
  if (S.seats.indexOf(s) < 0) throw new Error('No such seat');
  if (!m || typeof m !== 'object') throw new Error('Bad move');
  if (S.phase === 'pick'){
    if (S.inRound.indexOf(s) < 0) throw new Error('Not playing this round');
    if (S.picks[s]) throw new Error('Already chose this round');
    if (m.type !== 'pick') throw new Error('Choose a card first');
    const h = S.hands[s];
    if (!(m.i >= 0 && m.i < h.length && m.i === (m.i|0))) throw new Error('No such card');
    if (m.act === 'b'){ const q = quote(S, s, h[m.i]); if (!q.ok) throw new Error(q.why === 'owned' ? 'You already own that card' : q.why === 'coins' ? 'Not enough coins' : 'Not enough resources'); }
    else if (m.act === 'w'){ const q = stageQuote(S, s); if (!q.ok) throw new Error(q.why === 'done' ? 'All stages built' : q.why === 'coins' ? 'Not enough coins' : 'Not enough resources'); }
    else if (m.act !== 's') throw new Error('Bad action');
    return;
  }
  // pending
  const pd = S.pending[0];
  if (!pd || pd.who !== s) throw new Error('Not your turn');
  const opts = pendingOpts(S, pd);
  if (m.type === 'skip'){ if (opts.length) throw new Error('You must choose'); return; }
  if (pd.k === 'maus'){ if (m.type !== 'maus' || opts.indexOf(m.c) < 0) throw new Error('Pick a card from the discard pile'); return; }
  if (m.type !== 'token' || opts.indexOf(m.t) < 0) throw new Error('Pick one of the offered tokens');
}
function step(S, s, m){ // mutates S; validates before any change
  validate(S, s, m);
  S.v++; S.fx = [];
  doMove(S, s, m);
  advance(S);
  return S;
}
function doMove(S, s, m){
  if (S.phase === 'pick'){ S.picks[s] = {i:m.i, act:m.act}; return; }
  const pd = S.pending.shift();
  if (m.type === 'skip'){ log(S, s, 'has nothing to take.'); return; }
  if (pd.k === 'maus'){
    S.discard.splice(S.discard.indexOf(m.c), 1);
    S.P[s].cards.push(m.c);
    log(S, s, 'builds ' + CARDS[m.c].n + ' from the discard pile for free.');
    S.fx.push({k:'maus', who:s, c:m.c});
    const pair = cardEffects(S, s, m.c, false);
    if (pair) S.pending.push(pair);
    return;
  }
  if (pd.k === 'token') S.board.splice(S.board.indexOf(m.t), 1); else S.box.splice(S.box.indexOf(m.t), 1);
  gainToken(S, s, m.t, pd.k === 'token' ? 'board' : 'box');
}
function gainToken(S, s, t, src){
  S.P[s].tok.push(t);
  log(S, s, 'takes the ' + TOKENS[t].n + ' progress token.');
  S.fx.push({k:'token', who:s, t, src});
  if (t === 'agri' || t === 'urban') bank(S, s, 6, 'token');
}
function apply(S0, s, m){ return step(clone(S0), s, m); }

// ---- the flow: resolve rounds, pending choices, ages, bots
function advance(S){
  for (let guard = 0; guard < 5000; guard++){
    if (S.phase === 'over') return;
    if (S.phase === 'pick'){
      for (const s of S.inRound) if (S.bots[s] && !S.picks[s]){ const m = botMove(S, s); validate(S, s, m); doMove(S, s, m); }
      if (S.inRound.every(s => S.picks[s])){ resolveRound(S); continue; }
      return;
    }
    // pending
    while (S.pending.length && !pendingOpts(S, S.pending[0]).length){
      const pd = S.pending.shift();
      if (pd.k === 'token') log(S, pd.who, 'pairs a symbol, but no progress tokens are left.');
    }
    if (!S.pending.length){ postRound(S); continue; }
    const w = S.pending[0].who;
    if (S.bots[w]){ const m = botMove(S, w); validate(S, w, m); doMove(S, w, m); continue; }
    return;
  }
  throw new Error('Engine loop guard');
}

function cardEffects(S, s, id, chain){ // the card is already in the city; returns a pending pair pick or null
  const p = S.P[s], c = CARDS[id];
  if (c.coins) bank(S, s, c.coins, 'card');
  if (c.per) bank(S, s, c.per.n * perCount(S, s, c.per.k), 'card');
  if (c.t === 'gld' && c.g !== 'wonder' && c.g !== 'money') bank(S, s, guildCount(S, s, c.g), 'card');
  if (chain && hasTok(p, 'urban')) bank(S, s, 2, 'urban');
  if (c.t === 'mil' && hasTok(p, 'strat')) p.extraSh++;
  if (c.sci){
    let k = 0; for (const x of p.cards) if (CARDS[x].sci === c.sci) k++;
    if (k === 2){
      S.fx.push({k:'pair', who:s, sym:c.sci});
      if (S.board.length){ log(S, s, 'pairs two ' + SCN[c.sci] + ' symbols and will pick a progress token.'); return {k:'token', who:s, sym:c.sci}; }
      log(S, s, 'pairs two ' + SCN[c.sci] + ' symbols, but no progress tokens are left.');
    }
  }
  return null;
}

function resolveRound(S){
  const seats = S.inRound, A = {};
  // quotes from the untouched start-of-round state
  for (const s of seats){
    const pk = S.picks[s], c = S.hands[s][pk.i];
    A[s] = {act:pk.act, i:pk.i, c, q: pk.act === 'b' ? quote(S, s, c) : pk.act === 'w' ? stageQuote(S, s) : null};
    if (A[s].q && !A[s].q.ok) throw new Error('Pick became illegal: ' + s); // cannot happen: state is frozen during picks
  }
  const owed = {}, units = {}, base = {};
  for (const s of S.seats){ owed[s] = 0; units[s] = 0; }
  S.last = {};
  S.fx.push({k:'round', age:S.age, round:S.round});
  // 1. take the cards, pay the bank and the neighbors
  for (const s of seats){
    const a = A[s], p = S.P[s], q = a.q;
    S.hands[s].splice(a.i, 1);
    const L = left(S, s), R = right(S, s);
    const rec = S.last[s] = {act:a.act, c:a.c, paid:0, toL:0, toR:0, got:0};
    if (q){
      rec.paid = q.total; rec.toL = q.toL; rec.toR = q.toR;
      if (q.chain) rec.chain = 1;
      if (q.cc) bank(S, s, -q.cc, 'cost');
      if (q.trade){
        p.coins -= q.trade; S.fx.push({k:'coins', who:s, d:-q.trade, why:'trade'});
        if (q.toL){ owed[L] += q.toL; S.fx.push({k:'trade', from:s, to:L, n:q.toL}); }
        if (q.toR){ owed[R] += q.toR; S.fx.push({k:'trade', from:s, to:R, n:q.toR}); }
        for (const r in q.buy.L) units[L] += q.buy.L[r];
        for (const r in q.buy.R) units[R] += q.buy.R[r];
      }
    }
  }
  for (const s of S.seats) base[s] = S.P[s].coins;
  // 2. add every build and stage to the cities, then their effects in seat order
  for (const s of seats){
    const a = A[s], p = S.P[s];
    if (a.act === 'b') p.cards.push(a.c);
    else if (a.act === 'w'){ p.under.push(a.c); p.stages++; S.last[s].st = p.stages; }
  }
  const pairs = [], libs = [], maus = [], steals = [];
  for (const s of seats){
    const a = A[s], p = S.P[s];
    if (a.act === 'b'){
      log(S, s, 'builds ' + CARDS[a.c].n + (a.q.chain ? ' free (chain)' : a.q.total ? ' for ' + a.q.total + ' coin' + (a.q.total > 1 ? 's' : '') : '') + '.');
      S.fx.push({k:'build', who:s, c:a.c, chain:!!a.q.chain});
      const pair = cardEffects(S, s, a.c, !!a.q.chain);
      if (pair) pairs.push(pair);
    } else if (a.act === 'w'){
      const k = p.stages - 1, sg = stagesOf(p)[k];
      log(S, s, 'builds stage ' + ROMAN[k+1] + ' of ' + E.WONDERS[p.board].n + (a.q.total ? ' for ' + a.q.total + ' coin' + (a.q.total > 1 ? 's' : '') : '') + '.');
      S.fx.push({k:'stage', who:s, st:k+1, c:a.c});
      if (sg.coins) bank(S, s, sg.coins, 'stage');
      if (sg.library && S.box.length) libs.push(s);
      if (sg.maus) maus.push(s);
      if (sg.steal) steals.push([s, sg.steal]);
    }
  }
  // 3. trade coins reach the sellers (Economy: +1 from the bank per unit bought from you)
  for (const s of S.seats){
    if (owed[s]){ S.P[s].coins += owed[s]; S.fx.push({k:'coins', who:s, d:owed[s], why:'trade'}); }
    if (units[s] && hasTok(S.P[s], 'econ')) bank(S, s, units[s], 'econ');
  }
  // 4. sales
  for (const s of seats) if (A[s].act === 's'){
    S.discard.push(A[s].c); bank(S, s, 3, 'sell');
    log(S, s, 'sells ' + CARDS[A[s].c].n + ' for 3 coins.');
    S.fx.push({k:'sell', who:s, c:A[s].c});
  }
  // 4b. end of round 6: last cards are discarded, except for seats that play a round 7
  if (S.round === 6) for (const s of S.seats){
    if (S.hands[s].length && !hasPow(S, s, 'last')){
      const c = S.hands[s].pop(); S.discard.push(c);
      if (S.last[s]) S.last[s].toss = c;
      S.fx.push({k:'toss', who:s, c});
    }
  }
  // 5. Appian Way: each neighbor loses up to 2 coins
  for (const [s, n] of steals) for (const o of [left(S, s), right(S, s)]){
    const d = -bank(S, o, -n, 'steal');
    if (!d) continue;
    log(S, o, 'loses ' + d + ' coin' + (d === 1 ? '' : 's') + ' to the Appian Way.');
    S.fx.push({k:'steal', who:s, from:o, d});
  }
  for (const s of S.seats){ // coins gained this round after paying (trade, bank income, minus Appian losses)
    const got = S.P[s].coins - base[s];
    if (S.last[s]) S.last[s].got = got; else if (got) S.last[s] = {act:null, c:null, paid:0, toL:0, toR:0, got};
  }
  // 6. pending choices: pair tokens, then Great Library, then Mausoleum (each in seat order)
  const libQ = [];
  for (const s of libs) if (S.box.length) libQ.push({k:'library', who:s, opts:shuffle(S.box, S).slice(0, 3)});
  S.pending = pairs.concat(libQ, maus.map(s => ({k:'maus', who:s})));
  for (const s of seats) S.picks[s] = null;
  S.phase = 'pending';
}

function postRound(S){
  if (S.round < 6){
    const nh = {};
    for (const s of S.seats) nh[S.age === 2 ? right(S, s) : left(S, s)] = S.hands[s];
    S.hands = nh; S.round++;
    S.inRound = S.seats.slice(); for (const s of S.seats) S.picks[s] = null;
    S.phase = 'pick'; S.fx.push({k:'pass', dir:S.age === 2 ? 'R' : 'L'});
    return;
  }
  if (S.round === 6){
    const g = S.seats.filter(s => S.hands[s].length && hasPow(S, s, 'last'));
    if (g.length){
      S.round = 7; S.inRound = g; for (const s of S.seats) S.picks[s] = null; S.phase = 'pick';
      g.forEach(s => log(S, s, 'plays a seventh card (Hanging Gardens).'));
      return;
    }
  }
  endAge(S);
}

function endAge(S){
  const age = S.age, pts = WAR_PTS[age], sh = {}, res = {};
  for (const s of S.seats) sh[s] = shields(S, s);
  for (const s of S.seats){
    const r = {age, sh:sh[s], L:0, R:0};
    for (const side of ['L', 'R']){
      const o = side === 'L' ? left(S, s) : right(S, s);
      const v = sh[s] > sh[o] ? pts : sh[s] < sh[o] ? -1 : 0;
      r[side] = v; if (v) S.P[s].war.push(v);
    }
    res[s] = r;
  }
  S.wars = res;
  S.fx.push({k:'war', age, res});
  log(S, null, 'Age ' + ROMAN[age] + ' ends: the armies compare shields.');
  for (const s of S.seats){ const n = res[s].L + res[s].R; if (res[s].L || res[s].R) log(S, s, (n >= 0 ? 'gains ' : 'loses ') + Math.abs(n) + ' military point' + (Math.abs(n) === 1 ? '' : 's') + '.'); }
  if (age < 3){ setupAge(S, age + 1); return; }
  finish(S);
}

// ---- scoring
function scoreOf(S, s){
  const p = S.P[s], sc = {mil:0, coin:0, won:0, civ:0, com:0, gld:0, sci:0, tok:0, total:0};
  for (const v of p.war) sc.mil += v;
  sc.coin = Math.floor(p.coins / 3);
  const sts = stagesOf(p); for (let k = 0; k < p.stages; k++) sc.won += sts[k].vp || 0;
  for (const id of p.cards){
    const c = CARDS[id], v = c.vp || 0;
    if (c.t === 'civ') sc.civ += v; else if (c.t === 'com') sc.com += v; else if (c.t === 'sci') sc.sci += v;
    else if (c.t === 'gld') sc.gld += c.g === 'wonder' ? 2 * guildCount(S, s, 'wonder') : c.g === 'money' ? Math.floor(guildCount(S, s, 'money') / 3) : guildCount(S, s, c.g);
  }
  const d = sciDiff(S, s); sc.sci += d * d;
  if (hasTok(p, 'agri')) sc.tok += 4;
  if (hasTok(p, 'philo')) sc.tok += 7;
  if (hasTok(p, 'math')) sc.tok += 3 * p.tok.length;
  if (hasTok(p, 'theo')) sc.tok += 2 * p.stages;
  sc.total = sc.mil + sc.coin + sc.won + sc.civ + sc.com + sc.gld + sc.sci + sc.tok;
  return sc;
}
function finish(S){
  const score = {};
  for (const s of S.seats) score[s] = scoreOf(S, s);
  let best = -1e9; for (const s of S.seats) best = Math.max(best, score[s].total);
  let top = S.seats.filter(s => score[s].total === best);
  if (top.length > 1){ let rich = -1; for (const s of top) rich = Math.max(rich, S.P[s].coins); top = top.filter(s => S.P[s].coins === rich); }
  S.score = score; S.winner = {who:top, how:'points'};
  S.phase = 'over'; S.inRound = []; S.pending = [];
  S.fx.push({k:'over', winner:S.winner});
  log(S, null, top.length > 1 ? top.map(s => nm(S, s)).join(' and ') + ' share the win with ' + best + ' points.'
                              : nm(S, top[0]) + ' wins with ' + best + ' points.');
}

// ---- move codes (at most 3 chars)
function encode(S, s, m){
  switch (m.type){
    case 'pick': return m.act + m.i;
    case 'token': return 't' + TK.indexOf(m.t);
    case 'maus': return 'm' + b36(CK.indexOf(m.c), 2);
    case 'skip': return 'k';
  }
  throw new Error('Unencodable move');
}
function decode(S, s, code){
  code = String(code || ''); const k = code[0], r = code.slice(1);
  if ((k === 'b' || k === 'w' || k === 's') && /^[0-6]$/.test(r)) return {type:'pick', i:+r, act:k};
  if (k === 't' && /^\d$/.test(r) && TK[+r]) return {type:'token', t:TK[+r]};
  if (k === 'm' && /^[0-9a-z]{2}$/.test(r) && CK[parseInt(r, 36)]) return {type:'maus', c:CK[parseInt(r, 36)]};
  if (code === 'k') return {type:'skip'};
  throw new Error('Unknown move code ' + code);
}
// rec = {gid, n, names, bots, created, moves:{A:[codes], ...}}
function replay(rec){
  const S = newGame(rec), used = {}, stop = {}, mv = rec.moves || {};
  let bad = null;
  for (const s of S.seats) used[s] = 0;
  for (let guard = 0; guard < 100000; guard++){
    const w = waiting(S);
    let did = false;
    for (const s of S.seats){
      if (w.indexOf(s) < 0 || stop[s] || !mv[s] || used[s] >= mv[s].length) continue;
      try { step(S, s, decode(S, s, mv[s][used[s]])); used[s]++; did = true; }
      catch (e){ stop[s] = 1; if (!bad) bad = {seat:s, k:used[s], err:e.message}; continue; }
      break;
    }
    if (!did) break;
  }
  return {S, used, bad};
}

// ---- sync checks (unresolved picks, v, log, fx, names and the round recap are left out)
function canon(S){
  return JSON.stringify([S.n, S.seats, S.bots, S.age, S.round, S.phase, S.inRound, S.hands, S.P, S.board, S.box,
    S.discard, S.pending, S.rng, S.winner]);
}
const check = S => (fnv(canon(S)) % 36).toString(36);
const stateHash = S => b36(fnv(canon(S)) % 1679616, 4).toUpperCase();

// ================= Computer players =================
// One-ply evaluation of every option from the start-of-round state. No randomness: ties go to the first option.
const STYLE_W = {
  builder:  {stage:1.2, civ:1.15, sci:1, mil:1, com:1, prod:1.05, gld:1.1},
  science:  {stage:1, civ:1, sci:1.25, mil:0.95, com:1, prod:1, gld:1},
  military: {stage:1, civ:1, sci:1, mil:1.4, com:1, prod:1, gld:1},
  trader:   {stage:1, civ:1.05, sci:1, mil:1, com:1.25, prod:1.1, gld:1.1},
  coach:    {stage:1.05, civ:1.05, sci:1.1, mil:1.1, com:1.05, prod:1.05, gld:1},
};
const PROD_BASE = [0, 2.6, 1.8, 0.2];
const CHAIN_NEXT = {}; for (const id of CK){ const f = CARDS[id].free; if (f) CHAIN_NEXT[f] = (CHAIN_NEXT[f] || 0) + 1; }

function ctxOf(S, s){
  const p = S.P[s], L = left(S, s), R = right(S, s);
  const style = S.bots[s] ? (S.style[s] || 'builder') : 'coach';
  let cv = [0, 0.62, 0.5, 0.36][S.age] || 0.36;
  if (p.coins < 4 && S.age < 3) cv += 0.15;
  if (p.coins > 14 && S.age < 3) cv -= 0.12;
  const sym = symbols(S, s);
  const stageNeed = {W:0, C:0, S:0, G:0, P:0};
  const sts = stagesOf(p);
  for (let k = p.stages; k < 3; k++){ const cnt = {}; for (const ch of sts[k].cr) cnt[ch] = (cnt[ch] || 0) + 1; for (const r in cnt) stageNeed[r] = Math.max(stageNeed[r], cnt[r]); }
  const flex = flexOf(S, s), flexHas = {W:0, C:0, S:0, G:0, P:0};
  for (const f of flex) for (const ch of f) flexHas[ch] += 1 / f.length;
  return {S, s, p, L, R, age:S.age, round:S.round, style, Wt:STYLE_W[style], cv,
    prod:prodOf(S, s), lp:prodOf(S, L), rp:prodOf(S, R), flexHas, fix:fixOf(S, s),
    sym, wild:wilds(S, s), sh:shields(S, s), lsh:shields(S, L), rsh:shields(S, R), chains:chainsOf(p), stageNeed};
}
function unitVal(x, r, extra){
  const have = x.prod[r] + x.flexHas[r] + extra, gp = r === 'G' || r === 'P';
  let w = gp ? (have < 0.5 ? 1.15 : have < 1.5 ? 0.45 : 0.1) : (have < 0.5 ? 1.3 : have < 1.5 ? 0.9 : have < 2.5 ? 0.5 : 0.15);
  if (x.lp[r] + x.rp[r] === 0) w *= 1.25; else if (x.fix.indexOf(r) >= 0) w *= 0.75;
  if (x.stageNeed[r] > have) w += 0.25;
  return PROD_BASE[x.age] * w;
}
function prodVal(x, pr){ let v = 0; const extra = {}; for (const r of pr){ v += unitVal(x, r, extra[r] || 0); extra[r] = (extra[r] || 0) + 1; } return v; }
function flexVal(x, f){ let b = 0; for (const r of f) b = Math.max(b, unitVal(x, r, 0)); return 0.85 * b + (f.length > 2 ? 0.3 : 0); }
function fixVal(x, f){
  let v = 0;
  for (const r of f){
    if (x.fix.indexOf(r) >= 0) continue;
    const nb = x.lp[r] + x.rp[r] > 0, own = x.prod[r];
    v += !nb ? 0.15 : own >= 2 ? 0.2 : [0, 1.3, 0.8, 0.2][x.age];
  }
  return v;
}
function milVal(x, add){
  if (!add) return 0;
  const pts = WAR_PTS[x.age], o = k => k > 0 ? pts : k < 0 ? -1 : 0, cmp = (a, b) => a > b ? 1 : a < b ? -1 : 0;
  let v = 0;
  for (const t of [x.lsh, x.rsh]){
    v += o(cmp(x.sh + add, t)) - o(cmp(x.sh, t));
    if (x.sh + add < t) v += 0.25 * add; // closing a gap
  }
  const late = x.round >= 5 ? 1 : 0.75;
  return v * late + add * 0.5 * (3 - x.age);
}
function sciVal(x, sym, vp){
  const n0 = Math.min(7, x.sym.size + x.wild), isNew = !x.sym.has(sym), n1 = isNew ? Math.min(7, n0 + 1) : n0;
  let v = n1 * n1 - n0 * n0 + (vp || 0);
  if (isNew) v += [0, 5.0, 3.6, 0.5][x.age] + (x.age < 3 ? 0.5 * n0 : 0);
  else {
    let k = 0; for (const id of x.p.cards) if (CARDS[id].sci === sym) k++;
    if (k === 1 && x.S.board.length) v += 4;
  }
  return v;
}
function tokVal(x, t){
  const p = x.p, ages = 3 - x.age;
  switch (t){
    case 'agri': return 4 + 6 * x.cv;
    case 'archi': return 1.4 * (3 - p.stages) * (x.age < 3 ? 1 : 0.6) * x.Wt.stage;
    case 'econ': return 1.0 * (ages + 1);
    case 'law': { const n0 = Math.min(7, x.sym.size + x.wild); return x.sym.has('scales') ? 0 : (Math.min(7, n0 + 1) ** 2 - n0 * n0) + (x.age < 3 ? 1.5 : 0); }
    case 'mason': return 1.8 * (ages + 0.8) * x.Wt.civ;
    case 'math': return 3 * (p.tok.length + 1) + (x.age < 3 ? 1.5 : 0.5);
    case 'philo': return 7;
    case 'strat': return 0.9 * (ages + 1) * x.Wt.mil;
    case 'theo': return 2 * p.stages + 1.4 * (3 - p.stages) * (x.age < 3 ? 1 : 0.5);
    case 'urban': { let ch = 0; for (const c of x.chains) if (CHAIN_NEXT[c]) ch++; return 6 * x.cv + 2 * x.cv * Math.min(3, ch) * (x.age < 3 ? 1 : 0.3); }
  }
  return 0;
}
function guildVal(x, c){
  const g = c.g;
  if (g === 'wonder'){ let m = 0; for (const s of [x.s, x.L, x.R]) m = Math.max(m, x.S.P[s].stages); return 2 * m + (x.round < 5 ? 1 : 0); }
  if (g === 'money') return Math.floor(guildCount(x.S, x.s, 'money') / 3);
  const n = guildCount(x.S, x.s, g);
  return n + n * x.cv + (x.round < 5 ? 0.5 : 0);
}
function cardVal(x, id){
  const c = CARDS[id], W = x.Wt;
  switch (c.t){
    case 'raw': case 'man': return prodVal(x, c.prod) * W.prod;
    case 'civ': return ((c.vp || 0) + (c.chain && x.age < 3 && CHAIN_NEXT[c.chain] ? 1.3 : 0)) * W.civ;
    case 'sci': return (sciVal(x, c.sci, c.vp) + (c.chain && x.age < 3 ? 0.8 : 0)) * W.sci;
    case 'mil': return (milVal(x, c.sh + (hasTok(x.p, 'strat') ? 1 : 0)) + (c.chain && x.age < 3 ? 0.6 : 0)) * W.mil;
    case 'com': {
      let v = (c.vp || 0) + (c.coins || 0) * x.cv;
      if (c.per){ const n = c.per.k === 'wonder' ? x.p.stages + (x.p.stages < 3 ? 1 : 0) : ofType(x.p, c.per.k) + (c.per.k === 'com' ? 1 : 0); v += c.per.n * n * x.cv; }
      if (c.fix) v += fixVal(x, c.fix);
      if (c.flex) v += flexVal(x, c.flex);
      if (c.chain && x.age < 3) v += 0.6;
      return v * W.com;
    }
    case 'gld': return guildVal(x, c) * W.gld;
  }
  return 0;
}
function stageVal(x){
  const p = x.p, sg = stagesOf(p)[p.stages], ages = 3 - x.age;
  let v = (sg.vp || 0) + (sg.coins || 0) * x.cv;
  if (sg.sh) v += milVal(x, sg.sh);
  if (sg.flex) v += flexVal(x, sg.flex);
  if (sg.last) v += 2.2 * (ages + (x.round < 7 ? 1 : 0));
  if (sg.library) v += x.S.box.length ? 5 : 0;
  if (sg.maus){ let b = 1; for (const c of pendingOpts(x.S, {k:'maus', who:x.s})) b = Math.max(b, cardVal(x, c)); v += 0.9 * b; }
  if (sg.mason) v += 1.8 * (ages + 0.7);
  if (sg.steal) v += sg.steal * 0.25;
  if (sg.fix) v += [0, 3.5, 2, 0.3][x.age];
  if (sg.wild){ const n0 = Math.min(7, x.sym.size + x.wild); v += Math.min(7, n0 + 1) ** 2 - n0 * n0 + (x.age < 3 ? 1.5 : 0); }
  if (hasTok(p, 'theo')) v += 2;
  if (p.stages < 2){ // opens the next stage
    const nx = stagesOf(p)[p.stages + 1];
    v += 0.4 * ages + (x.age < 3 || x.round <= 3 ? 0.35 * ((nx.vp || 0) + (nx.coins || 0) * 0.3 + (nx.sh ? 2 : 0) + 2) : 0);
  }
  return v * x.Wt.stage;
}
function denyVal(id){ const c = CARDS[id]; return 0.12 * ((c.vp || 0) + (c.sh || 0) * 1.5 + (c.prod ? c.prod.length * 1.2 : 0) + (c.sci ? 2 : 0) + (c.t === 'gld' ? 4 : 0)); }

function botMove(S, s){
  if (waiting(S).indexOf(s) < 0) return null;
  const x = ctxOf(S, s);
  if (S.phase === 'pending'){
    const pd = S.pending[0], opts = pendingOpts(S, pd);
    if (!opts.length) return {type:'skip'};
    let best = null, bv = -1e9;
    for (const o of opts){ const v = pd.k === 'maus' ? cardVal(x, o) : tokVal(x, o); if (v > bv){ bv = v; best = o; } }
    return pd.k === 'maus' ? {type:'maus', c:best} : {type:'token', t:best};
  }
  const hand = S.hands[s], sq = stageQuote(S, s), sv = sq.ok ? stageVal(x) - sq.total * x.cv - sq.trade * 0.05 : 0;
  let best = null, bv = -1e9;
  const consider = (m, v) => { if (v > bv + 1e-9){ bv = v; best = m; } };
  hand.forEach((id, i) => {
    const dn = denyVal(id), q = quote(S, s, id);
    if (q.ok) consider({type:'pick', i, act:'b'}, cardVal(x, id) - q.total * x.cv - q.trade * 0.05 + dn);
    if (sq.ok) consider({type:'pick', i, act:'w'}, sv + dn);
    consider({type:'pick', i, act:'s'}, 3 * x.cv + dn - 0.4);
  });
  return best;
}

return { SEATS, BOARDS, COPIES, GUILDS, BOT_NAMES, STYLES, TOKEN_TEXT, WAR_PTS, seatsOf, left, right,
  newGame, waiting, legal, quote, stageQuote, apply, encode, decode, replay, canon, check, stateHash,
  scoreOf, shields, prodOf, flexOf, fixOf, symbols, wilds, sciDiff, blueDisc, guildCount, hasPow, botMove,
  pendingOpts, styleOf, fnv };
})();
