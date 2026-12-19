// Grand table engine tests. Run with: python3 tests/run_grand.py   (add 'quick' to skip the long balance run)
// Concatenated after the duel ENGINE section (E) and the grand engine (EG); runs under macOS jsc.
var fails = 0, checks = 0;
function ok(c, m){ checks++; if (!c){ fails++; if (fails < 60) console.log('FAIL: ' + m); } }
function eq(a, b, m){ ok(a === b, m + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function throws(f, m){ let t = false; try { f(); } catch (e){ t = true; } ok(t, 'should throw: ' + m); }
let seed = 4242; function rr(){ seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
const ri = n => Math.floor(rr() * n);
const GIDS = 'abcdefghijklmnopqrstuvwxyz0123456789';
const newGid = () => { let g = ''; for (let i = 0; i < 5; i++) g += GIDS[ri(36)]; return g; };
const C = E.CARDS, T0 = Date.now();
const sum = a => a.reduce((x, y) => x + y, 0);
const NS = [3, 4, 5, 6, 7];
const WHY = {cost:1, trade:1, sell:1, card:1, stage:1, token:1, econ:1, urban:1, steal:1};
function section(name){ console.log('--- ' + name + ' (' + ((Date.now() - T0) / 1000).toFixed(1) + 's)'); }

// =============== 1. Data: copies, decks, boards ===============
section('data');
{
  const ageOf = id => C[id].a;
  const ths = {1:{}, 2:{}, 3:{}};
  for (const id in EG.COPIES){
    const L = EG.COPIES[id];
    ok(C[id] && C[id].a >= 1 && C[id].a <= 3, 'COPIES has a non-age card ' + id);
    ok(L.length >= 1 && L.length <= 3, 'copies 1..3 for ' + id);
    ok(L.every((t, i) => t >= 3 && t <= 7 && (i === 0 || t >= L[i-1])), 'thresholds 3..7 sorted for ' + id);
    for (const t of L) ths[ageOf(id)][t] = (ths[ageOf(id)][t] || 0) + 1;
  }
  for (const id in C) if (C[id].a <= 3) ok(EG.COPIES[id], 'card missing from COPIES: ' + id);
  for (const a of [1, 2]) for (const [t, want] of [[3,21],[4,7],[5,7],[6,7],[7,7]]) eq(ths[a][t] || 0, want, 'Age ' + a + ' thresholds at ' + t);
  for (const [t, want] of [[3,16],[4,6],[5,6],[6,7],[7,7]]) eq(ths[3][t] || 0, want, 'Age III thresholds at ' + t);
  const deck = (a, n) => { const d = []; for (const id in EG.COPIES) if (C[id].a === a) for (const t of EG.COPIES[id]) if (t <= n) d.push(id); return d; };
  const allSyms = a => new Set(Object.values(C).filter(c => c.a === a && c.sci).map(c => c.sci));
  for (const n of NS){
    for (const a of [1, 2, 3]){
      const d = deck(a, n), size = d.length + (a === 3 ? Math.min(n + 2, 7) : 0);
      eq(size, 7 * n, 'deck size age ' + a + ' n=' + n);
      const types = new Set(d.map(id => C[id].t)), syms = new Set(d.filter(id => C[id].sci).map(id => C[id].sci));
      for (const t of (a < 3 ? ['raw','man','civ','sci','mil','com'] : ['civ','sci','mil','com'])) ok(types.has(t), 'age ' + a + ' n=' + n + ' has type ' + t);
      for (const sy of allSyms(a)) ok(syms.has(sy), 'age ' + a + ' n=' + n + ' has symbol ' + sy);
      if (a < 3) for (const r of E.RES) ok(d.some(id => (C[id].prod || '').includes(r)), 'age ' + a + ' n=' + n + ' makes ' + r);
    }
    // the engine deals exactly 7 per seat
    const S = EG.newGame({gid:'deck' + n, n});
    eq(S.seats.length, n, 'seats n=' + n);
    ok(S.seats.every(s => S.hands[s].length === 7), 'seven cards each n=' + n);
    ok(new Set(S.seats.map(s => S.P[s].board)).size === n, 'distinct boards n=' + n);
    ok(S.seats.every(s => S.P[s].coins === 3), '3 coins each');
    eq(S.board.length, 5, 'five tokens up'); eq(S.box.length, 5, 'five in the box');
  }
  const ids = Object.keys(EG.BOARDS);
  eq(ids.length, 12, 'twelve boards');
  ok(ids.every(w => E.WONDERS[w] && EG.BOARDS[w].stages.length === 3 && 'WCSGP'.includes(EG.BOARDS[w].home)), 'boards well formed');
  ok(new Set(ids.map(w => JSON.stringify(EG.BOARDS[w]))).size === 12, 'boards are distinct');
  ok(ids.every(w => EG.BOARDS[w].stages.every(s => /^[WCSGP]+$/.test(s.cr))), 'stage costs are resources only');
  eq(EG.BOT_NAMES.join(','), 'Nefru,Tavi,Kassos,Ilka,Doros,Mira,Senna', 'bot names');
  ok(Object.keys(E.TOKENS).every(t => EG.TOKEN_TEXT[t]), 'token text for every token');
  eq(EG.left({seats:['A','B','C']}, 'C'), 'A', 'left wraps'); eq(EG.right({seats:['A','B','C']}, 'A'), 'C', 'right wraps');
  eq(EG.seatsOf(4).join(''), 'ABCD', 'seatsOf');
}

// =============== helpers for crafted states ===============
function fresh(n, gid){ return EG.newGame({gid:gid || 'tst01', n:n || 3}); }
function city(S, s, o){ Object.assign(S.P[s], o); return S; }
// all seats sell their first card (or the given picks), returns the state after the round resolves
function playRound(S, picks){
  for (const s of S.seats) if (EG.waiting(S).includes(s)) S = EG.apply(S, s, (picks && picks[s]) || {type:'pick', i:0, act:'s'});
  return S;
}

// =============== 2. Quotes ===============
section('quotes');
{
  // A: Pyramids (home S); left B: Colossus (home C); right C: Lighthouse (home W)
  let S = fresh(3);
  city(S, 'A', {board:'w_pyr', coins:10}); city(S, 'B', {board:'w_col'}); city(S, 'C', {board:'w_lig'});
  let q = EG.quote(S, 'A', 'garrison');
  ok(q.ok && q.total === 2 && q.toL === 2 && q.toR === 0 && q.buy.L.C === 1, 'buy clay from the left neighbor ' + JSON.stringify(q));
  q = EG.quote(S, 'A', 'stable');
  ok(q.ok && q.total === 2 && q.toR === 2 && q.buy.R.W === 1, 'buy wood from the right neighbor ' + JSON.stringify(q));
  q = EG.quote(S, 'A', 'quarry'); ok(q.ok && q.total === 0, 'free card');
  q = EG.quote(S, 'A', 'logcamp'); ok(q.ok && q.total === 1 && q.cc === 1 && q.trade === 0, 'coin cost');
  q = EG.quote(S, 'A', 'forum'); ok(q.ok && q.total === 5 && q.cc === 3 && q.toL === 2, 'coins plus a bought unit');
  q = EG.quote(S, 'A', 'lab'); ok(!q.ok && q.why === 'resources', 'nobody makes glass: ' + q.why);
  // ties go left; each neighbor sells each unit once per purchase
  city(S, 'C', {cards:['claypit']});
  q = EG.quote(S, 'A', 'garrison'); ok(q.toL === 2 && q.toR === 0, 'tie goes left ' + JSON.stringify(q));
  q = EG.quote(S, 'A', 'statue'); ok(q.ok && q.toL === 2 && q.toR === 2, 'one clay from each neighbor ' + JSON.stringify(q));
  q = EG.quote(S, 'A', 'brickyard'); ok(q.ok && q.total === 2, 'brickyard is coins only');
  city(S, 'A', {cards:['cdepot']});
  q = EG.quote(S, 'A', 'statue'); ok(q.ok && q.total === 2 && q.toL === 1 && q.toR === 1, 'depot makes clay 1 coin ' + JSON.stringify(q));
  q = EG.quote(S, 'A', 'stable'); ok(q.total === 2, 'depot does not touch wood');
  city(S, 'A', {cards:['cdepot', 'caravan']});
  q = EG.quote(S, 'A', 'statue'); ok(q.ok && q.total === 1 && q.toL === 1 && q.toR === 0, 'flex covers one clay ' + JSON.stringify(q));
  q = EG.quote(S, 'A', 'stable'); ok(q.ok && q.total === 0, 'flex covers wood');
  q = EG.quote(S, 'A', 'horsebr'); ok(q.ok && q.total === 1, 'flex used where it saves most (wood 2 vs clay 1) ' + JSON.stringify(q));
  q = EG.quote(S, 'A', 'walls'); ok(q.ok && q.total === 0, 'home stone + flex stone ' + JSON.stringify(q));
  city(S, 'A', {cards:[]}); city(S, 'B', {cards:['quarry']});
  q = EG.quote(S, 'A', 'walls'); ok(q.ok && q.total === 2 && q.buy.L.S === 1 && !q.buy.R.S, 'one stone at home, buy one ' + JSON.stringify(q));
  q = EG.quote(S, 'A', 'aqueduct'); ok(!q.ok && q.why === 'resources', 'left sells its one stone once per purchase');
  city(S, 'C', {cards:['claypit', 'quarry']});
  q = EG.quote(S, 'A', 'aqueduct'); ok(q.ok && q.toL === 2 && q.toR === 2, 'one stone from each side ' + JSON.stringify(q));
  city(S, 'B', {cards:[]}); city(S, 'C', {cards:['claypit']});
  // neighbor flex is not for sale
  city(S, 'A', {cards:[], coins:10}); city(S, 'B', {cards:['forum']});
  q = EG.quote(S, 'A', 'wheelw'); ok(!q.ok && q.why === 'resources', 'neighbor flex not for sale');
  // coins
  city(S, 'A', {coins:1}); city(S, 'B', {cards:[]});
  q = EG.quote(S, 'A', 'garrison'); ok(!q.ok && q.why === 'coins' && q.total === 2, 'not enough coins');
  city(S, 'A', {coins:2}); q = EG.quote(S, 'A', 'garrison'); ok(q.ok, 'exact coins');
  // owned / chain
  city(S, 'A', {cards:['garrison'], coins:10});
  q = EG.quote(S, 'A', 'garrison'); ok(!q.ok && q.why === 'owned', 'owned');
  q = EG.quote(S, 'A', 'barracks'); ok(q.ok && q.chain && q.total === 0, 'chain build is free');
  city(S, 'A', {coins:0}); q = EG.quote(S, 'A', 'barracks'); ok(q.ok && q.chain, 'chain build needs no coins');
  // Masonry / Zeus: blue discounts drop unavailable units first, then the dearest
  city(S, 'A', {cards:[], tok:['mason'], coins:10});
  q = EG.quote(S, 'A', 'aqueduct'); ok(q.ok && q.total === 0 && q.disc === 2, 'masonry removes two unavailable stone ' + JSON.stringify(q));
  q = EG.quote(S, 'A', 'palace'); ok(q.ok && q.total === 4 && q.toL === 2 && q.toR === 2 && q.disc === 2, 'masonry drops the two unavailable glass, buys C and W ' + JSON.stringify(q));
  q = EG.quote(S, 'A', 'pantheon'); ok(q.ok && q.total === 4, 'pantheon: P P unavailable dropped ' + JSON.stringify(q));
  city(S, 'A', {tok:[]}); q = EG.quote(S, 'A', 'palace'); ok(!q.ok && q.why === 'resources', 'no discount: palace unavailable');
  city(S, 'A', {tok:['mason']}); q = EG.quote(S, 'A', 'study'); ok(!q.ok, 'discount is for blue cards only (green study)');
  city(S, 'C', {cards:['claypit', 'glassblower']});
  q = EG.quote(S, 'A', 'palace'); // needs C W G G: G 1 buyable from C, 1 unavailable; discount 2: drop unavailable G, then a 2-coin unit
  ok(q.ok && q.total === 4 && q.disc === 2, 'masonry drops unavailable first, then dearest ' + JSON.stringify(q));
  city(S, 'A', {cards:['cdepot']});
  q = EG.quote(S, 'A', 'palace'); // C costs 1 now: drop unavailable G and a 2-coin unit (W or G), keep the 1-coin clay
  ok(q.ok && q.total === 3 && q.disc === 2, 'discount keeps the cheap unit ' + JSON.stringify(q));
  city(S, 'A', {board:'w_zeu', stages:2, cards:[], tok:['mason']}); // Zeus home W; mason + Zeus = 4
  q = EG.quote(S, 'A', 'palace'); ok(q.ok && q.total === 0 && q.disc === 4, 'masonry and Zeus stack ' + JSON.stringify(q));
  q = EG.quote(S, 'A', 'walls'); ok(q.disc === 0, 'discount is for blue cards only');
  city(S, 'A', {board:'w_pyr', stages:0, tok:['archi']});
  q = EG.stageQuote(S, 'A'); ok(q.ok && q.total === 0 && q.disc === 2, 'architecture on a stage ' + JSON.stringify(q));
  city(S, 'A', {tok:[]});
  q = EG.stageQuote(S, 'A'); ok(q.ok && q.total === 4 && q.toL === 2 && q.toR === 2, 'stage I CC from both neighbors ' + JSON.stringify(q));
  city(S, 'A', {stages:3}); q = EG.stageQuote(S, 'A'); ok(!q.ok && q.why === 'done', 'no stages left');
  // Piraeus and Customs House: 1 coin per unit
  city(S, 'A', {board:'w_pir', stages:2, cards:[], tok:[], coins:10}); city(S, 'B', {board:'w_col', cards:['glassblower']}); city(S, 'C', {board:'w_lig', cards:[]});
  q = EG.quote(S, 'A', 'wheelw'); ok(q.ok && q.total === 1 && q.toL === 1, 'Piraeus: glass for 1 ' + JSON.stringify(q));
  q = EG.quote(S, 'A', 'garrison'); ok(q.ok && q.total === 1 && q.toL === 1, 'Piraeus: clay for 1 ' + JSON.stringify(q));
  eq(EG.fixOf(S, 'A'), 'WCSGP', 'fixOf Piraeus');
  city(S, 'A', {board:'w_pyr', stages:0, cards:['customs']});
  q = EG.quote(S, 'A', 'wheelw'); ok(q.ok && q.total === 1, 'Customs House: glass for 1 ' + JSON.stringify(q));
  q = EG.quote(S, 'A', 'stable'); ok(q.ok && q.total === 2 && q.toR === 2, 'Customs House: wood still 2 ' + JSON.stringify(q));
  // legal lists
  S = fresh(4, 'leg01');
  for (const s of S.seats){
    const L = EG.legal(S, s);
    eq(L.filter(m => m.act === 's').length, 7, 'sell option for every card');
    ok(L.every(m => m.type === 'pick'), 'pick moves only');
    for (const m of L) if (m.act === 'b') ok(EG.quote(S, s, S.hands[s][m.i]).ok, 'legal build is affordable');
  }
}

// =============== 3. Rules by hand ===============
section('rules');
{
  // end-of-age war
  let S = fresh(3, 'war01');
  S.age = 2; S.round = 6;
  for (const s of S.seats) S.hands[s] = S.hands[s].slice(0, 2);
  city(S, 'A', {cards:['walls']}); city(S, 'B', {cards:['watch']}); city(S, 'C', {cards:[]});
  S = playRound(S);
  eq(S.age, 3, 'next age after round 6');
  eq(JSON.stringify(S.P.A.war), '[3,3]', 'A beats both (Age II)');
  eq(JSON.stringify(S.P.B.war), '[3,-1]', 'B beats C, loses to A');
  eq(JSON.stringify(S.P.C.war), '[-1,-1]', 'C loses both');
  eq(S.wars.A.L, 3, 'wars recap'); eq(S.wars.C.R, -1, 'wars recap C vs B');
  eq(EG.scoreOf(S, 'A').mil, 6, 'military score');
  S = fresh(3, 'war02'); S.round = 6; for (const s of S.seats) S.hands[s] = S.hands[s].slice(0, 2);
  city(S, 'A', {cards:['watch']}); city(S, 'B', {cards:['stable']}); city(S, 'C', {board:'w_cir', stages:1});
  S = playRound(S);
  ok(S.seats.every(s => S.P[s].war.length === 0), 'ties give nothing (stage shields count)');
  S = fresh(3, 'war03'); S.round = 6; for (const s of S.seats) S.hands[s] = S.hands[s].slice(0, 2);
  city(S, 'A', {cards:['watch'], tok:['strat'], extraSh:1}); city(S, 'B', {cards:['stable']});
  S = playRound(S);
  eq(JSON.stringify(S.P.A.war), '[1,1]', 'Strategy shield counts in Age I');
  eq(EG.WAR_PTS.join(','), '0,1,3,5', 'WAR_PTS');
  S = fresh(3, 'war04'); S.age = 3; S.round = 6; for (const s of S.seats) S.hands[s] = S.hands[s].slice(0, 2);
  city(S, 'A', {cards:['fortress'], war:[1, 3]}); city(S, 'B', {cards:['watch']}); city(S, 'C', {cards:['watch']});
  S = playRound(S);
  eq(JSON.stringify(S.P.A.war), '[1,3,5,5]', 'Age III victories are worth 5');
  eq(JSON.stringify(S.P.B.war), '[-1]', 'B loses to A, ties C'); eq(S.phase, 'over', 'game ends after the Age III war');
  eq(S.score.A.mil, 14, 'military total');

  // science scoring incl. Law and the Sphinx wild
  S = fresh(3, 'sci01');
  city(S, 'A', {cards:['scribe','herbal','tinker','wheelw','observ','lyceum']});
  eq(EG.scoreOf(S, 'A').sci, 36 + 7, 'six symbols');
  city(S, 'A', {tok:['law']}); eq(EG.scoreOf(S, 'A').sci, 49 + 7, 'Law is a seventh');
  ok(EG.symbols(S, 'A').has('scales'), 'symbols include scales');
  city(S, 'A', {board:'w_sph', stages:2}); eq(EG.scoreOf(S, 'A').sci, 49 + 7, 'capped at seven different');
  city(S, 'A', {tok:[]}); eq(EG.scoreOf(S, 'A').sci, 49 + 7, 'Sphinx wild is the seventh');
  city(S, 'A', {board:'w_sph', stages:1}); eq(EG.scoreOf(S, 'A').sci, 36 + 7, 'wild needs stage II');
  city(S, 'A', {board:'w_sph', stages:2, cards:['scribe','libr']}); eq(EG.scoreOf(S, 'A').sci, 4 + 2, 'pair + wild = 2 different');
  eq(EG.wilds(S, 'A'), 1, 'wilds()');

  // pairs give token picks, in seat order, and stop when the table is empty
  S = fresh(3, 'pair1');
  city(S, 'A', {cards:['scribe'], coins:9}); S.hands.A[0] = 'libr';
  city(S, 'B', {cards:['herbal'], coins:9}); S.hands.B[0] = 'infirm';
  city(S, 'B', {board:'w_mau'}); city(S, 'C', {board:'w_pyr'}); city(S, 'A', {board:'w_lib'});
  ok(EG.quote(S, 'A', 'libr').chain, 'library chains from scribe');
  S.board = ['philo', 'agri'];
  S = playRound(S, {A:{type:'pick', i:0, act:'b'}, B:{type:'pick', i:0, act:'b'}});
  eq(S.phase, 'pending', 'pair -> pending');
  eq(EG.waiting(S).join(), 'A', 'A picks first');
  eq(EG.legal(S, 'A').map(m => m.t).join(), 'philo,agri', 'token options');
  throws(() => EG.apply(S, 'B', {type:'token', t:'agri'}), 'B is not first');
  throws(() => EG.apply(S, 'A', {type:'token', t:'law'}), 'token not on the table');
  throws(() => EG.apply(S, 'A', {type:'pick', i:0, act:'s'}), 'pick during pending');
  const c0 = S.P.B.coins;
  S = EG.apply(S, 'A', {type:'token', t:'philo'});
  eq(EG.waiting(S).join(), 'B', 'then B');
  S = EG.apply(S, 'B', {type:'token', t:'agri'});
  eq(S.P.B.coins, c0 + 6, 'Agriculture pays 6');
  eq(S.board.length, 0, 'table empty'); eq(S.phase, 'pick', 'back to picking'); eq(S.round, 2, 'round 2');
  eq(EG.scoreOf(S, 'A').tok, 7, 'Philosophy 7'); eq(EG.scoreOf(S, 'B').tok, 4, 'Agriculture 4');
  // second pair in the same round with one token left: the later seat gets nothing
  S = fresh(3, 'pair2');
  city(S, 'A', {cards:['scribe']}); S.hands.A[0] = 'libr';
  city(S, 'C', {cards:['tinker']}); S.hands.C[0] = 'lab'; city(S, 'C', {board:'w_lig', coins:20}); // C needs W G G
  city(S, 'A', {board:'w_mau'}); city(S, 'B', {board:'w_sph'}); // A makes G, B makes G -> C buys G from both, W at home
  ok(EG.quote(S, 'C', 'lab').ok, 'C can afford the lab ' + JSON.stringify(EG.quote(S, 'C', 'lab')));
  S.board = ['math'];
  S = playRound(S, {A:{type:'pick', i:0, act:'b'}, C:{type:'pick', i:0, act:'b'}});
  eq(EG.waiting(S).join(), 'A', 'only A picks');
  S = EG.apply(S, 'A', {type:'token', t:'math'});
  eq(S.phase, 'pick', 'C\'s pick dropped (table empty)');
  ok(S.log.some(l => l.w === 'C' && /no progress tokens/.test(l.t)), 'log says the table is empty');
  eq(EG.scoreOf(S, 'A').tok, 3, 'Mathematics counts itself');

  // Gardens: round 7 for the Gardens seat only; others' last cards are discarded
  S = fresh(3, 'gard1'); S.round = 6; for (const s of S.seats) S.hands[s] = S.hands[s].slice(0, 2);
  city(S, 'B', {board:'w_gar', stages:2});
  city(S, 'A', {board:'w_pyr'}); city(S, 'C', {board:'w_col'});
  const d0 = S.discard.length, lastA = S.hands.A[1];
  S = playRound(S);
  eq(S.round, 7, 'round 7'); eq(S.inRound.join(), 'B', 'only the Gardens seat');
  eq(S.hands.A.length, 0, 'A\'s last card discarded'); eq(S.hands.B.length, 1, 'B keeps a card');
  eq(S.discard.length, d0 + 3 + 2, 'three sales and two tossed cards');
  eq(S.last.A.toss, lastA, 'recap shows the tossed card');
  eq(EG.waiting(S).join(), 'B', 'waiting on B');
  throws(() => EG.apply(S, 'A', {type:'pick', i:0, act:'s'}), 'A is not in round 7');
  S = EG.apply(S, 'B', {type:'pick', i:0, act:'s'});
  eq(S.age, 2, 'Age II after round 7'); eq(S.round, 1, 'round 1');
  // a Gardens stage built in round 6 gives round 7 the same age
  S = fresh(3, 'gard2'); S.round = 6; for (const s of S.seats) S.hands[s] = S.hands[s].slice(0, 2);
  city(S, 'B', {board:'w_gar', stages:1, cards:['woodcutter','logcamp','press'], coins:5});
  ok(EG.stageQuote(S, 'B').ok, 'Gardens stage II affordable');
  S = playRound(S, {B:{type:'pick', i:0, act:'w'}});
  eq(S.round, 7, 'stage built in round 6 still gives round 7');

  // Mausoleum builds from the discard pile (incl. this round's sales), not cards it owns
  S = fresh(3, 'maus1');
  city(S, 'A', {board:'w_mau', stages:1, cards:['quarry','stonepit','press','watch']});
  S.discard = ['altar', 'watch', 'garrison']; S.hands.B[0] = 'claypit'; S.hands.C[0] = 'woodcutter';
  const soldB = S.hands.B[0];
  S = playRound(S, {A:{type:'pick', i:0, act:'w'}});
  eq(S.phase, 'pending', 'maus pending'); eq(S.pending[0].k, 'maus', 'maus kind');
  const mo = EG.legal(S, 'A').map(m => m.c);
  ok(mo.includes('altar') && mo.includes('garrison') && !mo.includes('watch') && mo.includes(soldB), 'maus options ' + mo.join());
  throws(() => EG.apply(S, 'A', {type:'maus', c:'watch'}), 'cannot rebuild an owned card');
  const mc = EG.encode(S, 'A', {type:'maus', c:'garrison'});
  eq(mc.length, 3, 'maus code length'); eq(EG.decode(S, 'A', mc).c, 'garrison', 'maus code round trip');
  S = EG.apply(S, 'A', EG.decode(S, 'A', mc));
  ok(S.P.A.cards.includes('garrison') && !S.discard.includes('garrison'), 'garrison rebuilt');
  eq(S.phase, 'pick', 'continue');
  // nothing to rebuild: the choice is dropped
  S = fresh(3, 'maus2');
  city(S, 'A', {board:'w_mau', stages:1, cards:['quarry','stonepit','press']}); S.discard = [];
  S.hands.B[0] = S.hands.A[1]; S.hands.C[0] = S.hands.A[2]; // sales of cards... still valid ids
  S.P.A.cards.push(S.hands.B[0]); S.P.A.cards.push(S.hands.C[0]);
  S = playRound(S, {A:{type:'pick', i:0, act:'w'}});
  eq(S.phase, 'pick', 'no valid card: maus dropped');

  // Great Library: keep 1 of 3 from the box
  S = fresh(3, 'libr1');
  city(S, 'A', {board:'w_lib', stages:1, cards:['woodcutter','glassblower']}); // home P; stage II W G P
  S = playRound(S, {A:{type:'pick', i:0, act:'w'}});
  eq(S.pending[0].k, 'library', 'library pending'); eq(S.pending[0].opts.length, 3, 'three drawn');
  const lt = EG.legal(S, 'A')[0].t, box0 = S.box.length;
  ok(S.pending[0].opts.every(t => S.box.includes(t)), 'drawn from the box');
  S = EG.apply(S, 'A', {type:'token', t:lt});
  ok(S.P.A.tok.includes(lt) && S.box.length === box0 - 1 && !S.box.includes(lt), 'library token taken from the box');

  // Appian Way: +5, each neighbor loses up to 2 after income
  S = fresh(3, 'appi1');
  city(S, 'A', {board:'w_app', stages:1, cards:['claypit','quarry'], coins:3}); // home C; stage II C C S
  city(S, 'B', {board:'w_pyr', coins:5}); city(S, 'C', {board:'w_pyr', coins:0});
  S = playRound(S, {A:{type:'pick', i:0, act:'w'}});
  eq(S.P.A.coins, 8, 'Appian +5'); eq(S.P.B.coins, 6, 'B: 5 + 3 sale - 2'); eq(S.P.C.coins, 1, 'C: 0 + 3 sale - 2');
  ok(S.fx.some(f => f.k === 'steal' && f.from === 'B' && f.d === 2), 'steal fx');
  S = fresh(3, 'appi2');
  city(S, 'A', {board:'w_app', stages:1, cards:['claypit','quarry'], coins:3});
  city(S, 'B', {board:'w_col', coins:0}); city(S, 'C', {board:'w_pyr', coins:0});
  S.hands.B[0] = 'garrison'; S.hands.C[0] = 'woodcutter'; // B builds (no sale), C builds free
  S = playRound(S, {A:{type:'pick', i:0, act:'w'}, B:{type:'pick', i:0, act:'b'}, C:{type:'pick', i:0, act:'b'}});
  eq(S.P.B.coins, 0, 'cannot go below zero'); eq(S.P.C.coins, 0, 'C zero');

  // guild counts across neighbors; guild coins when built
  S = fresh(3, 'guil1'); S.age = 3;
  city(S, 'A', {board:'w_pyr', cards:['watch','quarry','claypit','press'], coins:0});
  city(S, 'B', {cards:['watch','stable','garrison']}); city(S, 'C', {cards:['watch','stable']});
  S.hands.A[0] = 'g_tact';
  ok(EG.quote(S, 'A', 'g_tact').ok, 'tacticians affordable');
  S = playRound(S, {A:{type:'pick', i:0, act:'b'}});
  eq(S.P.A.coins, 3, 'guild pays the biggest neighbor count');
  eq(EG.guildCount(S, 'A', 'mil'), 3, 'guildCount');
  eq(EG.scoreOf(S, 'A').gld, 3, 'guild points');
  city(S, 'A', {cards:['g_build']}); city(S, 'C', {stages:2}); eq(EG.scoreOf(S, 'A').gld, 4, 'builders: 2 per stage of the best city');
  city(S, 'A', {cards:['g_money']}); city(S, 'B', {coins:11}); eq(EG.scoreOf(S, 'A').gld, 3, 'moneylenders: coins / 3');

  // commerce payouts count your own city
  S = fresh(3, 'com01'); S.age = 3;
  city(S, 'A', {board:'w_pyr', stages:2, cards:['claypit','quarry','woodcutter','sdepot'], coins:0});
  S.hands.A[0] = 'arena'; S.hands.B[0] = 'lhouse';
  city(S, 'B', {board:'w_col', cards:['tavern','glassblower','claypit'], coins:0});
  S = playRound(S, {A:{type:'pick', i:0, act:'b'}, B:{type:'pick', i:0, act:'b'}});
  eq(S.P.A.coins, 4, 'arena: 2 per stage'); eq(S.P.B.coins, 2, 'lighthouse: 1 per yellow, itself included (tavern + itself)');

  // Economy and Urbanism coins
  S = fresh(3, 'econ1');
  city(S, 'A', {board:'w_pyr', tok:['econ'], coins:0}); city(S, 'B', {board:'w_col', coins:5}); city(S, 'C', {board:'w_lig'});
  S.hands.B[0] = 'baths'; // B needs stone: only A (B's right) makes it
  S = playRound(S, {B:{type:'pick', i:0, act:'b'}});
  eq(S.last.B.toR, 2, 'B pays A'); eq(S.P.A.coins, 3 + 2 + 1, 'A: sale 3 + trade 2 + Economy 1');
  ok(S.fx.some(f => f.k === 'coins' && f.who === 'A' && f.why === 'econ' && f.d === 1), 'econ fx');
  S = fresh(3, 'urb01');
  city(S, 'A', {cards:['amphi'], tok:['urban'], coins:0}); S.hands.A[0] = 'statue';
  S = playRound(S, {A:{type:'pick', i:0, act:'b'}});
  eq(S.P.A.coins, 2, 'Urbanism +2 on a chain build');
  eq(S.last.A.chain, 1, 'recap marks the chain');
  // Strategy adds a shield per red card built
  S = fresh(3, 'str01'); city(S, 'A', {tok:['strat']}); S.hands.A[0] = 'watch';
  S = playRound(S, {A:{type:'pick', i:0, act:'b'}});
  eq(EG.shields(S, 'A'), 2, 'Strategy +1 shield');
  // Artemis stage coins, Theology
  S = fresh(3, 'art01'); city(S, 'A', {board:'w_art', cards:['quarry'], coins:0});
  S = playRound(S, {A:{type:'pick', i:0, act:'w'}});
  eq(S.P.A.coins, 6, 'Artemis stage I: 6 coins'); eq(S.P.A.under.length, 1, 'card tucked'); eq(S.last.A.st, 1, 'recap stage');
  city(S, 'A', {tok:['theo']}); eq(EG.scoreOf(S, 'A').tok, 2, 'Theology 2 per stage');
  // trade coins paid this round cannot be spent this round; quotes use the start-of-round state
  S = fresh(3, 'sor01');
  city(S, 'A', {board:'w_pyr', coins:0}); city(S, 'B', {board:'w_col', coins:2}); city(S, 'C', {board:'w_lig', coins:0});
  S.hands.B[0] = 'baths'; S.hands.A[0] = 'garrison'; S.hands.C[0] = 'claypit';
  ok(!EG.quote(S, 'A', 'garrison').ok, 'A has no coins yet');
  throws(() => EG.apply(S, 'A', {type:'pick', i:0, act:'b'}), 'cannot spend coins not yet received');
  // C builds a clay pit this round: A still cannot buy clay from it this round
  city(S, 'A', {coins:5}); city(S, 'B', {board:'w_pyr'});
  ok(!EG.quote(S, 'A', 'garrison').ok, 'no clay around yet');

  // final ties: the richer player wins; a full tie is shared
  S = fresh(3, 'tie01'); S.age = 3; S.round = 6; for (const s of S.seats) S.hands[s] = S.hands[s].slice(0, 2);
  city(S, 'A', {coins:2}); city(S, 'B', {coins:1}); city(S, 'C', {coins:1});
  S = playRound(S);
  eq(S.phase, 'over', 'game over after Age III');
  ok(S.seats.every(s => S.score[s].total === S.score.A.total), 'all tied on points');
  eq(S.winner.who.join(), 'A', 'richer player wins the tie'); eq(S.winner.how, 'points', 'how');
  ok(S.fx.some(f => f.k === 'over'), 'over fx');
  S = fresh(3, 'tie02'); S.age = 3; S.round = 6; for (const s of S.seats) S.hands[s] = S.hands[s].slice(0, 2);
  for (const s of S.seats) city(S, s, {coins:0});
  S = playRound(S);
  eq(S.winner.who.join(), 'A,B,C', 'full tie is shared');
}

// =============== 4. Move validation ===============
section('illegal moves');
{
  let S = fresh(3, 'ill01');
  throws(() => EG.apply(S, 'A', {type:'pick', i:7, act:'s'}), 'bad index');
  throws(() => EG.apply(S, 'A', {type:'pick', i:-1, act:'s'}), 'negative index');
  throws(() => EG.apply(S, 'A', {type:'pick', i:0, act:'x'}), 'bad act');
  throws(() => EG.apply(S, 'A', {type:'token', t:'philo'}), 'token in pick phase');
  throws(() => EG.apply(S, 'Z', {type:'pick', i:0, act:'s'}), 'no such seat');
  throws(() => EG.apply(S, 'D', {type:'pick', i:0, act:'s'}), 'seat not at the table');
  S.P.A.coins = 0; S.hands.A[0] = 'palace';
  throws(() => EG.apply(S, 'A', {type:'pick', i:0, act:'b'}), 'cannot afford');
  S.P.A.stages = 3;
  throws(() => EG.apply(S, 'A', {type:'pick', i:0, act:'w'}), 'no stage left');
  const S1 = EG.apply(S, 'A', {type:'pick', i:0, act:'s'});
  throws(() => EG.apply(S1, 'A', {type:'pick', i:1, act:'s'}), 'already chose');
  eq(EG.waiting(S1).join(), 'B,C', 'waiting after A');
  eq(EG.legal(S1, 'A').length, 0, 'no legal moves after choosing');
  ok(S.picks.A === null, 'input state not mutated');
  throws(() => EG.decode(S, 'A', 'b7'), 'bad code b7'); throws(() => EG.decode(S, 'A', 'q1'), 'bad code q1');
  throws(() => EG.decode(S, 'A', 'tx'), 'bad code tx');
  // bot seats are never waited on
  S = EG.newGame({gid:'ill02', n:4, bots:{B:1, D:1}});
  eq(EG.waiting(S).join(), 'A,C', 'bots already chose');
  ok(S.picks.B && S.picks.D, 'bot picks are in');
  throws(() => EG.apply(S, 'B', {type:'pick', i:0, act:'s'}), 'cannot move for a bot');
  // over
  S = EG.newGame({gid:'ill03', n:3, bots:{A:1, B:1, C:1}});
  eq(S.phase, 'over', 'all-bot game plays out in newGame');
  throws(() => EG.apply(S, 'A', {type:'pick', i:0, act:'s'}), 'game over');
  eq(EG.waiting(S).length, 0, 'nobody waits when over');
  ok(EG.botMove(S, 'A') === null, 'no bot move when over');
}

// =============== 5. Random full games with invariants ===============
function pickRandom(S, s){
  const L = EG.legal(S, s);
  if (L[0].type !== 'pick') return L[ri(L.length)];
  const w = L.map(m => m.act === 'b' ? 3 : m.act === 'w' ? 1.5 : 0.6);
  let x = rr() * sum(w);
  for (let i = 0; i < L.length; i++){ x -= w[i]; if (x <= 0) return L[i]; }
  return L[L.length - 1];
}
function cardsIn(S){
  let n = S.discard.length;
  for (const s of S.seats) n += S.hands[s].length + S.P[s].cards.length + S.P[s].under.length;
  return n;
}
function invariants(S0, S, tag){
  const n = S.n;
  eq(cardsIn(S), 7 * n * S.age, 'cards accounted ' + tag);
  let tot = 0;
  for (const s of S.seats){
    const p = S.P[s];
    ok(p.coins >= 0 && p.coins === Math.floor(p.coins), 'coins ' + tag);
    ok(p.stages >= 0 && p.stages <= 3 && p.under.length === p.stages, 'stages ' + tag);
    ok(new Set(p.cards).size === p.cards.length, 'two copies of a card ' + s + ' ' + tag);
    tot += p.coins;
  }
  eq(tot, 3 * n + S.mint, 'coins = start + bank ' + tag);
  ok(S.v === S0.v + 1, 'v increments ' + tag);
  // every coin change is explained by fx; trade coins only move between players
  const d = {}; let trade = 0, mint = 0;
  for (const f of S.fx) if (f.k === 'coins'){
    ok(WHY[f.why], 'coin reason ' + f.why + ' ' + tag);
    d[f.who] = (d[f.who] || 0) + f.d;
    if (f.why === 'trade') trade += f.d; else mint += f.d;
  }
  eq(trade, 0, 'trade coins balance ' + tag);
  eq(mint, S.mint - S0.mint, 'bank coins match fx ' + tag);
  for (const s of S.seats) eq(S.P[s].coins - S0.P[s].coins, d[s] || 0, 'coin fx ' + s + ' ' + tag);
  ok(/^[0-9a-z]$/.test(EG.check(S)) && /^[0-9A-Z]{4}$/.test(EG.stateHash(S)), 'hash format');
  ok(S.log.length <= 150, 'log capped');
}
// After a round resolves, check the recap against quotes from the start-of-round state.
function checkRecap(Sp, S){
  for (const s of Sp.inRound){
    const pk = Sp.picks[s], c = Sp.hands[s][pk.i], r = S.last[s];
    if (!r){ ok(false, 'missing recap ' + s); continue; }
    eq(r.c, c, 'recap card'); eq(r.act, pk.act, 'recap act');
    const q = pk.act === 'b' ? EG.quote(Sp, s, c) : pk.act === 'w' ? EG.stageQuote(Sp, s) : null;
    eq(r.paid, q ? q.total : 0, 'recap paid'); eq(r.toL, q ? q.toL : 0, 'recap toL'); eq(r.toR, q ? q.toR : 0, 'recap toR');
  }
  // what each seat received in trade = what its neighbors paid it
  for (const s of Sp.seats){
    const got = (S.last[EG.right(Sp, s)] || {toL:0}).toL + (S.last[EG.left(Sp, s)] || {toR:0}).toR;
    let fxIn = 0; for (const f of S.fx) if (f.k === 'coins' && f.who === s && f.why === 'trade' && f.d > 0) fxIn += f.d;
    eq(fxIn, got, 'trade income ' + s);
  }
}
const codeOK = (m, b) => m.type === b.type && (m.type !== 'pick' || (m.i === b.i && m.act === b.act)) && (m.t || null) === (b.t || null) && (m.c || null) === (b.c || null);

const FXK = {};
const FX_KINDS = ['age','round','build','stage','sell','toss','coins','trade','pair','token','maus','steal','pass','war','over'];
function randomGame(n, botMask, opts){
  opts = opts || {};
  const gid = newGid(), bots = {};
  EG.seatsOf(n).forEach((s, i) => { if (botMask & (1 << i)) bots[s] = true; });
  const rec = {gid, n, names:{}, bots, created:0, moves:{}};
  let S = EG.newGame(rec), steps = 0;
  for (const s of S.seats) rec.moves[s] = [];
  while (S.phase !== 'over' && steps < 2000){
    const w = EG.waiting(S);
    ok(w.length > 0, 'someone must be waited on');
    if (!w.length) break;
    ok(w.every(s => !S.bots[s]), 'never waits on a bot');
    const s = w[ri(w.length)];  // humans' picks arrive in random order
    if (opts.allCodes) for (const m of EG.legal(S, s)){ const c = EG.encode(S, s, m); ok(c.length <= 3 && codeOK(EG.decode(S, s, c), m), 'code round trip ' + c); }
    const m = opts.coach ? EG.botMove(S, s) : pickRandom(S, s);
    const code = EG.encode(S, s, m);
    ok(code.length <= 3 && codeOK(EG.decode(S, s, code), m), 'code round trip ' + code);
    const before = opts.noMut && rr() < 0.1 ? JSON.stringify(S) : null;
    const lastPick = S.phase === 'pick' && w.length === 1;
    let S2;
    try { S2 = EG.apply(S, s, m); } catch (e){ ok(false, 'legal move threw: ' + e.message + ' ' + gid + ' ' + JSON.stringify(m)); break; }
    if (before) ok(JSON.stringify(S) === before, 'apply mutated its input');
    rec.moves[s].push(code);
    for (const f of S2.fx) FXK[f.k] = (FXK[f.k] || 0) + 1;
    if (opts.inv !== false) invariants(S, S2, gid + ' n=' + n + ' #' + steps);
    if (lastPick && opts.inv !== false && S2.fx.filter(f => f.k === 'round').length === 1){ const Sp = JSON.parse(JSON.stringify(S)); Sp.picks[s] = {i:m.i, act:m.act}; checkRecap(Sp, S2); }
    S = S2; steps++;
  }
  ok(S.phase === 'over', 'game did not finish ' + gid);
  ok(S.age === 3 && S.score && S.winner && S.winner.who.length >= 1, 'final score ' + gid);
  if (S.score) for (const s of S.seats){ const sc = EG.scoreOf(S, s); eq(sc.total, S.score[s].total, 'score stable'); eq(sc.total, sc.mil + sc.coin + sc.won + sc.civ + sc.com + sc.gld + sc.sci + sc.tok, 'score sum'); }
  return {S, rec, steps};
}

section('random games');
{
  const per = QUICK ? 16 : 200;
  let games = 0, applies = 0;
  for (const n of NS){
    for (let g = 0; g < per; g++){
      const mask = g % 4 === 0 ? 0 : g % 4 === 1 ? (1 << n) - 2 : ri(1 << n) & ((1 << n) - 2); // all human / one human / mixed
      const r = randomGame(n, mask, {allCodes: g < 3, noMut: true});
      games++; applies += r.steps;
      // replay (per-seat streams, scheduler order) equals step-by-step play in random arrival order
      const R = EG.replay(r.rec);
      ok(!R.bad, 'replay bad ' + JSON.stringify(R.bad));
      eq(EG.stateHash(R.S), EG.stateHash(r.S), 'replay hash ' + r.rec.gid);
      ok(JSON.stringify(R.S) === JSON.stringify(r.S), 'replay full state ' + r.rec.gid);
      ok(r.S.seats.every(s => R.used[s] === r.rec.moves[s].length), 'replay used every code');
      // truncated streams, then the rest in random order
      if (g % 3 === 0){
        const cut = {}, part = JSON.parse(JSON.stringify(r.rec));
        for (const s of r.S.seats){ cut[s] = ri(part.moves[s].length + 1); part.moves[s] = part.moves[s].slice(0, cut[s]); }
        const P1 = EG.replay(part);
        ok(!P1.bad, 'partial replay bad');
        let S = P1.S; const used = P1.used;
        for (let guard = 0; guard < 3000 && S.phase !== 'over'; guard++){
          const w = EG.waiting(S).filter(s => used[s] < r.rec.moves[s].length);
          if (!w.length) break;
          const s = w[ri(w.length)];
          S = EG.apply(S, s, EG.decode(S, s, r.rec.moves[s][used[s]++]));
        }
        eq(EG.stateHash(S), EG.stateHash(r.S), 'partial replay + random continuation');
      }
    }
  }
  console.log('  ' + games + ' random games, ' + applies + ' applies');
  for (const k in FXK) ok(FX_KINDS.includes(k), 'undocumented fx kind ' + k);
  for (const k of FX_KINDS) ok(FXK[k] > 0, 'fx kind never seen in random games: ' + k);
  console.log('  fx kinds seen: ' + FX_KINDS.map(k => k + ' ' + (FXK[k] || 0)).join(', '));
  // a bad code stops that seat only
  const r = randomGame(3, 0, {inv:false});
  const rec = JSON.parse(JSON.stringify(r.rec)); rec.moves.B[4] = 'w6';
  const R = EG.replay(rec);
  ok(R.bad && R.bad.seat === 'B' && R.bad.k === 4, 'bad code reported ' + JSON.stringify(R.bad));
  eq(R.used.B, 4, 'B stopped at the bad code');
  ok(R.used.A >= 4 && R.used.C >= 4, 'others keep going in that round');
}

// =============== 6. Order independence ===============
section('order independence');
{
  let tested = 0;
  for (let g = 0; g < (QUICK ? 6 : 20); g++){
    const n = NS[g % 5], gid = newGid();
    let S = EG.newGame({gid, n, bots:g % 2 ? {B:1} : {}});
    for (let guard = 0; guard < 400 && S.phase !== 'over'; guard++){
      const w = EG.waiting(S);
      if (S.phase === 'pick' && w.length === S.inRound.filter(s => !S.bots[s]).length && w.length > 1 && rr() < 0.35){
        const picks = {}; for (const s of w) picks[s] = pickRandom(S, s);
        const run = order => { let T = S; for (const s of order) T = EG.apply(T, s, picks[s]); return T; };
        const a = run(w), b = run(w.slice().reverse());
        const sh = w.slice(); for (let i = sh.length - 1; i > 0; i--){ const j = ri(i + 1); [sh[i], sh[j]] = [sh[j], sh[i]]; }
        const c = run(sh);
        const ja = JSON.stringify(a);
        ok(ja === JSON.stringify(b) && ja === JSON.stringify(c), 'order changes the result ' + gid + ' age ' + S.age + ' round ' + S.round);
        // check() and stateHash() ignore unresolved picks
        const half = EG.apply(S, w[w.length - 1], picks[w[w.length - 1]]);
        eq(EG.check(half), EG.check(S), 'check ignores unresolved picks');
        eq(EG.stateHash(half), EG.stateHash(S), 'stateHash ignores unresolved picks');
        tested++;
        S = a; continue;
      }
      const s = w[ri(w.length)];
      S = EG.apply(S, s, pickRandom(S, s));
    }
  }
  ok(tested > 20, 'order tests ran: ' + tested);
  console.log('  ' + tested + ' rounds checked in 3 orders');
  // determinism: same id + moves -> same hash
  const a = randomGame(5, 0b00110, {inv:false}), b = EG.replay(a.rec), c = EG.replay(JSON.parse(JSON.stringify(a.rec)));
  eq(EG.stateHash(b.S), EG.stateHash(c.S), 'deterministic replay');
  const x = EG.newGame({gid:'zz9zz', n:7, bots:{A:1,B:1,C:1,D:1,E:1,F:1,G:1}}), y = EG.newGame({gid:'zz9zz', n:7, bots:{A:1,B:1,C:1,D:1,E:1,F:1,G:1}});
  ok(JSON.stringify(x) === JSON.stringify(y), 'all-bot game deterministic');
}

// =============== 7. Bots ===============
section('bots and speed');
{
  // botMove works for any waiting seat (coach hints) and is always legal
  let S = EG.newGame({gid:'coach', n:5});
  for (const s of S.seats){ const m = EG.botMove(S, s); ok(m && EG.legal(S, s).some(l => codeOK(l, m)), 'coach move legal for ' + s); }
  // a whole game played by coach hints through apply (one apply per move)
  let t = Date.now(), steps = 0;
  for (let g = 0; g < 10; g++){ const r = randomGame(7, 0, {coach:true, inv:false}); steps += r.steps; }
  const perGame = (Date.now() - t) / 10;
  console.log('  7 seats, every move through apply: ' + perGame.toFixed(1) + ' ms/game, ' + (steps / 10).toFixed(0) + ' applies');
  t = Date.now();
  for (let g = 0; g < 20; g++) EG.newGame({gid:newGid(), n:7, bots:{A:1,B:1,C:1,D:1,E:1,F:1,G:1}});
  const botGame = (Date.now() - t) / 20;
  console.log('  7-bot game inside newGame: ' + botGame.toFixed(1) + ' ms');
  ok(botGame < 250, '7-bot game should be well under a second');
  // replay speed for a 7-seat game
  const r = randomGame(7, 0b0001110, {inv:false});
  t = Date.now(); for (let i = 0; i < 10; i++) EG.replay(r.rec);
  console.log('  replay of a 7-seat game: ' + ((Date.now() - t) / 10).toFixed(1) + ' ms');
}

// =============== 8. Balance report ===============
section('balance');
const BAL = {};
function b36g(i){ return ('b' + (i * 7919 + 1013).toString(36)).slice(0, 5).padEnd(5, '0'); }
{
  const per = QUICK ? 40 : 300;
  const CATS = ['mil','coin','won','civ','com','gld','sci','tok'];
  const lines = [], ALL = {board:{}, style:{}, plan:{}};
  const bump = (M, k, n, won, pts) => { const o = M[k] = M[k] || {n:0, w:0, pts:0, fair:0}; o.n++; o.w += won; o.pts += pts; o.fair += 1 / n; };
  const share = o => (o.w / o.fair).toFixed(2);
  for (const n of NS){
    const b = {games:0, win:0, avg:0, cats:{}, board:{}, style:{}, plan:{}, sells:0, stages:0, builds:0, coins:0, lo:1e9, hi:0, ties:0, mix:{1:{}, 2:{}, 3:{}}, stuck:0};
    for (const c of CATS) b.cats[c] = 0;
    const seats = EG.seatsOf(n), bots = {}; for (const s of seats) bots[s] = true;
    for (let g = 0; g < per; g++){
      const S = EG.newGame({gid:b36g(g * 7 + n), n, bots});
      b.games++;
      if (S.winner.who.length > 1) b.ties++;
      const best = S.score[S.winner.who[0]].total;
      b.win += best; b.lo = Math.min(b.lo, best); b.hi = Math.max(b.hi, best);
      for (const s of seats){
        const sc = S.score[s], p = S.P[s], won = S.winner.who.includes(s) ? 1 / S.winner.who.length : 0;
        b.avg += sc.total; for (const c of CATS) b.cats[c] += sc[c];
        let top = 'civ'; for (const c of ['mil','won','civ','com','gld','sci']) if (sc[c] > sc[top]) top = c;
        for (const [M, k] of [[b.board, p.board], [ALL.board, p.board], [b.style, S.style[s]], [ALL.style, S.style[s]], [b.plan, top], [ALL.plan, top]]) bump(M, k, n, won, sc.total);
        b.stages += p.stages; b.builds += p.cards.length; b.coins += p.coins;
      }
      // an all-bot newGame keeps every fx event of the game (the log is capped, fx is not)
      let age = 0; const sold = {};
      for (const f of S.fx){
        if (f.k === 'age') age = f.age;
        const kind = f.k === 'sell' ? 'sell' : f.k === 'stage' ? 'stage' : f.k === 'build' ? (/raw|man/.test(E.CARDS[f.c].t) ? 'prod' : E.CARDS[f.c].t) : f.k === 'maus' ? 'maus' : null;
        if (!kind) continue;
        b.mix[age][kind] = (b.mix[age][kind] || 0) + 1;
        if (kind === 'sell'){ b.sells++; sold[f.who] = (sold[f.who] || 0) + 1; }
      }
      for (const s of seats) if ((sold[s] || 0) >= 5) b.stuck++;
    }
    const P = b.games * n;
    lines.push('n=' + n + ' (' + b.games + ' all-bot games): winner avg ' + (b.win / b.games).toFixed(1) + ' (range ' + b.lo + '-' + b.hi + '), table avg ' + (b.avg / P).toFixed(1) +
      ', shared wins ' + b.ties + '. Per player: stages ' + (b.stages / P).toFixed(2) + ', cards ' + (b.builds / P).toFixed(1) + ', sells ' + (b.sells / P).toFixed(1) + ', coins at end ' + (b.coins / P).toFixed(1));
    lines.push('   points: ' + CATS.map(c => c + ' ' + (b.cats[c] / P).toFixed(1)).join(', '));
    for (const a of [1, 2, 3]){ const m = b.mix[a], tot = sum(Object.values(m)); lines.push('   Age ' + a + ' actions: ' + Object.keys(m).sort((x, y) => m[y] - m[x]).map(k => k + ' ' + (100 * m[k] / tot).toFixed(0) + '%').join(', ')); }
    lines.push('   seats selling 5+ cards in a game: ' + (100 * b.stuck / P).toFixed(1) + '%');
    lines.push('   board win share / fair: ' + Object.keys(b.board).sort().map(w => w.slice(2) + ' ' + share(b.board[w])).join(', '));
    lines.push('   style win share / fair (avg pts): ' + Object.keys(b.style).sort().map(k => k + ' ' + share(b.style[k]) + ' (' + (b.style[k].pts / b.style[k].n).toFixed(1) + ')').join(', '));
    lines.push('   biggest category (share of cities, win share / fair): ' + Object.keys(b.plan).sort().map(k => k + ' ' + (100 * b.plan[k].n / P).toFixed(0) + '% ' + share(b.plan[k])).join(', '));
    BAL[n] = b;
  }
  lines.push('ALL n, board win share / fair (avg pts): ' + Object.keys(ALL.board).sort().map(w => w.slice(2) + ' ' + share(ALL.board[w]) + ' (' + (ALL.board[w].pts / ALL.board[w].n).toFixed(1) + ')').join(', '));
  lines.push('ALL n, style win share / fair: ' + Object.keys(ALL.style).sort().map(k => k + ' ' + share(ALL.style[k])).join(', '));
  lines.push('ALL n, biggest category win share / fair: ' + Object.keys(ALL.plan).sort().map(k => k + ' ' + share(ALL.plan[k])).join(', '));
  for (const n of NS){ let st = 0; for (let g = 0; g < 4; g++) st += randomGame(n, 0, {coach:true, inv:false}).steps; lines.push('applies per game when every seat moves through apply, n=' + n + ': ' + (st / 4).toFixed(0)); }
  console.log(lines.join('\n'));
  // sanity bounds
  for (const n of NS){ const w = BAL[n].win / BAL[n].games; ok(w >= 45 && w <= 80, 'winning score in range n=' + n + ': ' + w.toFixed(1)); ok(BAL[n].sells / (BAL[n].games * n) < 5, 'bots rarely sell'); ok(BAL[n].stages / (BAL[n].games * n) > 1.5, 'bots build stages'); }
  if (!QUICK) for (const w in ALL.board) ok(ALL.board[w].w / ALL.board[w].fair < 2, 'board win share under double: ' + w);
}
section('done');
console.log(checks + ' checks, ' + fails + ' failures');
console.log(fails ? 'GRAND TESTS FAILED (' + fails + ')' : 'GRAND TESTS PASSED');
