// Full rules engine tests. Run with: python3 tests/run_full.py   (add 'quick' for a short run)
// Comes after the duel ENGINE section (E), the first Grand table engine (EG) and src/grand.full.js (EG2 and the switchboard); macOS jsc.
var fails = 0, checks = 0;
function ok(c, m){ checks++; if (!c){ fails++; if (fails < 60) console.log('FAIL: ' + m); } }
function eq(a, b, m){ ok(a === b, m + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function same(a, b, m){ eq(JSON.stringify(a), JSON.stringify(b), m); }
function throws(f, m, re){ let t = null; try { f(); } catch (e){ t = e.message; } ok(t !== null && (!re || re.test(t)), 'should throw: ' + m + ' (got ' + t + ')'); }
let seed = 20261224; function rr(){ seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
const ri = n => Math.floor(rr() * n), one = a => a[ri(a.length)];
const AB = 'abcdefghijklmnopqrstuvwxyz0123456789';
const newGid = () => { let g = ''; for (let i = 0; i < 5; i++) g += AB[ri(36)]; return g; };
const D = EG2.CARDS, T0 = Date.now(), NS = [3, 4, 5, 6, 7], XS = [0, 1, 2, 3, 4, 5, 6, 7], ALL = 'WCSIGPL';
const copy = o => JSON.parse(JSON.stringify(o)), sum = a => a.reduce((x, y) => x + y, 0);
function section(name){ console.log('--- ' + name + ' (' + ((Date.now() - T0) / 1000).toFixed(1) + 's)'); }
const allBots = n => { const b = {}; EG.seatsOf(n).forEach(s => { b[s] = 1; }); return b; };

// =============== 1. Data ===============
section('data');
{
  const deck = (a, n) => { const d = []; for (const id in EG2.COPIES) if (D[id].a === a) for (const t of EG2.COPIES[id]) if (t <= n) d.push(id); return d; };
  const MIX3 = {1:{raw:6, man:3, civ:3, com:3, mil:3, sci:3}, 2:{raw:4, man:3, civ:4, com:3, mil:3, sci:4}, 3:{civ:5, com:3, mil:3, sci:5}};
  const MIX7 = {1:{raw:14, man:6, civ:8, com:9, mil:6, sci:6}, 2:{raw:8, man:6, civ:8, com:10, mil:9, sci:8}, 3:{civ:12, com:9, mil:10, sci:9}};
  for (const a of [1, 2, 3]) for (const n of NS){
    const d = deck(a, n), m = {}; for (const id of d) m[D[id].t] = (m[D[id].t] || 0) + 1;
    eq(d.length + (a === 3 ? n + 2 : 0), 7 * n, 'deck size age ' + a + ' at ' + n);
    if (n === 3) for (const t in MIX3[a]) eq(m[t], MIX3[a][t], 'colour mix age ' + a + ' at 3: ' + t);
    if (n === 7) for (const t in MIX7[a]) eq(m[t], MIX7[a][t], 'colour mix age ' + a + ' at 7: ' + t);
    if (a < 3) for (const r of ALL) ok(d.some(id => ((D[id].prod || '') + (D[id].either || '')).includes(r)), 'age ' + a + ' at ' + n + ' makes ' + r);
    for (const sg of EG2.SIGNS) ok(d.some(id => D[id].sci === sg), 'age ' + a + ' at ' + n + ' has ' + sg);
  }
  for (const id in EG2.COPIES){ const L = EG2.COPIES[id]; ok(L.length >= 1 && L.length <= 3 && L.every((t, i) => t >= 3 && t <= 7 && (!i || t > L[i - 1])), 'copies of ' + id); }
  eq(EG2.GUILDS.length, 10, 'ten guilds'); eq(EG2.NTB.length, 32, '32 notables'); same(EG2.ALLEY.map(a => a.length), [0, 9, 9, 9], 'nine back alley cards an age');
  same([1, 2, 3].map(a => Object.values(EG2.WORKS).filter(w => w.a === a).length), [5, 5, 5], 'five Works an age');
  const ids = Object.keys(EG2.BOARDS); eq(ids.length, 24, '24 boards');
  eq(new Set(ids.map(b => EG2.BOARDS[b].home)).size, 7, 'every resource is somebody’s home');
  for (const w in E.WONDERS) ok(EG2.BOARDS['v_' + w.slice(2) + '_s'] && EG2.BOARDS['v_' + w.slice(2) + '_m'], 'both sides of ' + w);
  ok(ids.every(b => EG2.BOARDS[b].stages.length >= 2 && EG2.BOARDS[b].stages.length <= 4 && EG2.BOARDS[b].stages.every(s => /^[WCSIGPL]+$/.test(s.cr))), 'stages well formed');
  for (const id in D) ok(/^[fyn]_/.test(id) && !E.CARDS[id], 'id of ' + id);
  // chains: every sign that frees something is given by a card of an earlier age, and that at every table size where the later card is
  let free = 0, later = 0;
  for (const id in EG2.COPIES){ const c = D[id];
    if (c.a > 1 && /civ|com|mil|sci/.test(c.t)){ later++; if (c.free) free++; }
    if (c.free) for (const t of EG2.COPIES[id]) ok(EG2.openedBy(id).some(f => D[f].a < c.a && EG2.COPIES[f][0] <= t), 'someone opens ' + id + ' at ' + t); }
  ok(free / later > 0.58 && free / later < 0.75, 'about two thirds can be free: ' + free + ' of ' + later);
  // wording
  const texts = {}; for (const id in D) texts[id] = EG.describe('card', id); for (const b of ids) EG2.BOARDS[b].stages.forEach((s, k) => { texts[b + k] = EG.describe('stage', b, k); }); for (const w in EG2.WORKS) for (const k of [undefined, 'gain', 'fail']) texts[w + k] = EG.describe('work', w, k);
  for (const k in texts){ const t = texts[k]; ok(t && t.length > 8 && /^[A-Z0-9].*[.)]$/.test(t), 'text of ' + k + ': ' + t); ok(!/[\u2013\u2014]|undefined|NaN|null| {2}|\bL\b/.test(t), 'text of ' + k + ' reads badly: ' + t); }
  ok(/1 wood or clay for/.test(EG.describe('card', 'f_river')), 'either/or wording');
}

// =============== helpers for hand-built scenes ===============
// A game in Age `age` at round `round`, everybody's city empty, on boards that make S (A), C (B), W (C) and nothing else yet
const HOMES = {A:'v_pyr_s', B:'v_col_s', C:'v_lig_s', D:'v_zeu_s', E:'v_art_s', F:'v_lib_s', G:'v_mau_s'};
function scene(o){
  o = Object.assign({n:3, x:0, age:1, round:1}, o);
  const S = EG.newGame({gid:o.gid || 'scene', n:o.n, rules:2, x:o.x & 6});
  S.x = o.x; S.age = o.age; S.round = o.round; S.rounds = o.x & 2 ? 7 : 6; S.phase = 'pick'; S.inRound = S.seats.slice(); S.discard = []; S.works = [];
  if (!(o.x & 4)) S.work = null; else { const w = EG2.WORKS[o.work || 'k_wall']; S.work = {id:w.id, age:o.age, cost:w.cost, need:Math.max(2, Math.ceil(o.n / 2)), join:[]}; }
  for (const s of S.seats){
    const big = 30; S.P[s] = Object.assign(S.P[s], {coins:big, board:HOMES[s], stages:0, under:[], cards:[], war:[], ntb:[], hold:[], works:[], debt:0, truce:0, freed:0}, (o.P || {})[s]);
    const left = S.rounds + 2 - o.round; S.hands[s] = (o.hands || {})[s] || Array(left).fill(o.x & 2 ? 'y_ball' : 'f_palace').map((c, i) => ['f_palace', 'f_town', 'f_obelisk', 'f_lyceum', 'f_arsenal', 'f_circus', 'f_engine', 'f_siege'][i]).slice(0, left);
    S.picks[s] = null;
  }
  S.mint = S.seats.reduce((a, s) => a + S.P[s].coins, 0) - S.start * S.n;
  return S;
}
// Everyone picks: {A:'b0', ...}; whoever isn't named sells their last card
function play(S, codes){
  for (const s of S.inRound.slice()) S = EG.apply(S, s, EG.decode(S, s, (codes || {})[s] || 's' + (S.hands[s].length - 1)));
  return S;
}
const act = (S, s, code) => EG.apply(S, s, EG.decode(S, s, code));
const D30 = {coins:30};

// =============== 2. Prices ===============
section('prices');
{
  let S = scene(), q = EG.quote(S, 'A', 'f_wood');
  ok(q.ok && q.total === 0, 'a free card'); q = EG.quote(S, 'A', 'f_hill'); ok(q.ok && q.total === 1 && q.cc === 1 && q.trade === 0, 'coins only');
  q = EG.quote(S, 'A', 'f_amphi'); same([q.ok, q.total, q.toL, q.toR, q.buy], [true, 2, 2, 0, {L:{C:1}, R:{}}], 'clay from the left neighbour');
  q = EG.quote(S, 'A', 'f_stable'); same([q.ok, q.total, q.toL, q.toR, q.buy], [true, 2, 0, 2, {L:{}, R:{W:1}}], 'wood from the right neighbour');
  q = EG.quote(S, 'A', 'f_garr'); same([q.ok, q.why], [false, 'resources'], 'nobody makes iron');
  S.P.A.coins = 1; q = EG.quote(S, 'A', 'f_amphi'); same([q.ok, q.why, q.total], [false, 'coins', 2], 'too few coins'); S.P.A.coins = 30;
  // either/or makers: one unit per purchase, of either kind, own and next door
  S.P.B.cards = ['f_river']; S.P.C.cards = ['f_redpit'];
  q = EG.quote(S, 'A', 'f_statue'); same([q.ok, q.total, q.buy], [true, 6, {L:{C:2}, R:{I:1}}], 'a neighbour’s either/or maker sells either kind ' + JSON.stringify(q)); // C C I
  q = EG.quote(S, 'A', 'f_court'); ok(!q.ok && q.why === 'resources', 'linen is missing');
  S.P.A.cards = ['f_forge']; q = EG.quote(S, 'A', 'f_statue'); same([q.total, q.buy], [4, {L:{C:2}, R:{}}], 'your own either/or maker first');
  q = EG.quote(S, 'A', 'f_siege'); // W W W I with own W/I, left W/C, right home W and C/I: W left, W right, I right, W own
  same([q.ok, q.total], [true, 6], 'three makers that can choose, one way to share them out');
  S.P.B.cards = ['f_forum', 'f_carav']; S.P.A.cards = []; S.P.C.cards = []; q = EG.quote(S, 'A', 'f_garr'); ok(!q.ok, 'a neighbour’s private makers are not for sale'); q = EG.quote(S, 'A', 'f_wheelw'); ok(!q.ok, 'nor for goods');
  // price per neighbour and kind
  S = scene({P:{A:{cards:['f_left']}, B:{cards:['f_wood']}}});
  same(['L', 'R'].map(k => ALL.split('').map(r => EG.priceOf(S, 'A', k, r)).join('')), ['1111222', '2222222'], 'the left depot'); q = EG.quote(S, 'A', 'f_stable'); same([q.total, q.toL], [1, 1], 'the cheaper neighbour is asked first');
  S.P.A.cards = ['f_right']; q = EG.quote(S, 'A', 'f_stable'); same([q.total, q.toR], [1, 1], 'also on the right'); S.P.A.cards = ['f_customs']; same(['L', 'R'].map(k => ALL.split('').map(r => EG.priceOf(S, 'A', k, r)).join('')), ['2222111', '2222111'], 'the customs house');
  S.P.A.cards = []; q = EG.quote(S, 'A', 'f_stable'); same([q.total, q.toL, q.toR], [2, 2, 0], 'a tie goes to the left');
  // owned, chains
  S = scene({P:{A:{cards:['f_altar', 'f_right'], coins:0}}});
  same([EG.quote(S, 'A', 'f_altar').why, EG.quote(S, 'A', 'f_temple').chain, EG.quote(S, 'A', 'f_temple').total, EG.quote(S, 'A', 'f_carav').ok, EG.quote(S, 'A', 'f_aqued').ok], ['owned', true, 0, true, false], 'owned, chains and none');
  // discounts: what nobody sells first, then the dearest
  S = scene({x:1, P:{A:{ntb:['n_build']}}});
  q = EG.quote(S, 'A', 'f_aqued'); same([q.ok, q.total, q.disc], [true, 2, 2], 'Hesper takes off the second stone nobody sells, then one at 2'); // S S C W, stone at home
  q = EG.quote(S, 'A', 'f_archery'); ok(!q.ok, 'a red card has no blue discount'); S.P.B.cards = ['f_iron']; S.P.A.cards = ['f_left']; q = EG.quote(S, 'A', 'f_aqued'); same([q.total, q.disc, q.buy], [1, 2, {L:{C:1}, R:{}}], 'the dearest unit, so the clay at 1 is bought'); S.P.A.ntb = ['n_tutor']; q = EG.quote(S, 'A', 'f_lab'); ok(!q.ok, 'one unit off isn’t enough for S S G'); S.P.C.cards = ['f_glass']; q = EG.quote(S, 'A', 'f_lab'); same([q.ok, q.total, q.disc], [true, 2, 1], 'now the glass can be bought');
  S.P.A.ntb = ['n_build', 'n_mason']; q = EG.stageQuote(S, 'A'); same([q.total, q.disc], [0, 2], 'a cheaper stage (C C)');
  // the other actions
  S = scene({x:4, work:'k_wall', P:{A:{coins:5}}}); q = EG.quoteFor(S, 'A', 'j', 0); same([q.ok, q.why, q.join], [false, 'resources', 2], 'joining needs the stage');
  S.P.B.cards = ['f_clay']; q = EG.quoteFor(S, 'A', 'j', 0); same([q.ok, q.why, q.total, q.cc, q.trade], [false, 'coins', 6, 2, 4], 'and coins for both'); eq(EG.quoteFor(S, 'A', 'w', 0).total, 4, 'the stage alone');
  S.P.A.coins = 6; ok(EG.quoteFor(S, 'A', 'j', 0).ok, 'just enough'); S.P.A.stages = 3; q = EG.quoteFor(S, 'A', 'j', 0); same([q.ok, q.total, q.nostage, EG.quoteFor(S, 'A', 'w', 0).why], [true, 2, 1, 'done'], 'no stage left: only the Work');
  S.work.join = ['A']; eq(EG.quoteFor(S, 'A', 'j', 0).why, 'joined', 'once an age'); S.work = null; eq(EG.quoteFor(S, 'A', 'j', 0).why, 'nowork', 'no Work'); eq(EG.quoteFor(S, 'A', 'f', 0).why, 'nofree', 'no free build'); eq(EG.quoteFor(S, 'A', 'b', 9).why, 'none', 'no such card');
  // against a slow search that tries everything, on random cities
  const slow = (S, s, cr, cc, disc) => { // cheapest price by trying every maker for every unit
    const L = EG.left(S, s), R = EG.right(S, s), mk = [], units = cr.split('');
    const add = (o, side) => { const p = EG.prodOf(S, o); for (const r of ALL) for (let i = 0; i < p[r]; i++) mk.push([r, side]); for (const e of EG.eitherOf(S, o)) mk.push([e, side]); if (!side) for (const e of EG.flexOf(S, o)) mk.push([e, side]); };
    add(s, 0); add(L, 'L'); add(R, 'R'); let best = null; const used = mk.map(() => 0);
    const go = (i, c, l, d) => { if (best && c > best[0]) return; if (i === units.length){ if (!best || c < best[0] || (c === best[0] && l > best[1])) best = [c, l]; return; }
      mk.forEach((m, k) => { if (used[k] || !m[0].includes(units[i])) return; const p = m[1] ? EG.priceOf(S, s, m[1], units[i]) : 0; used[k] = 1; go(i + 1, c + p, l + (m[1] === 'L' ? p : 0), d); used[k] = 0; }); if (d) go(i + 1, c, l, d - 1); };
    go(0, 0, 0, disc); return best; };
  const makers = Object.keys(D).filter(c => D[c].prod || D[c].either || D[c].flex || D[c].fix || D[c].less), build = Object.keys(D).filter(c => D[c].cr.length > 0 && D[c].cr.length < 6); let n = 0;
  for (let g = 0; g < (QUICK ? 60 : 400); g++){
    const T = scene({gid:'q' + g, x:7}); for (const s of T.seats){ T.P[s].board = one(Object.keys(EG2.BOARDS)); T.P[s].stages = ri(3); for (let i = 0; i < 3; i++){ const c = one(makers); if (D[c].t === 'ntb') T.P[s].ntb = [c]; else if (!T.P[s].cards.includes(c)) T.P[s].cards.push(c); } }
    for (let i = 0; i < 6; i++){ const c = one(build); if (T.P.A.cards.includes(c) || (D[c].free && EG2.openedBy(c).some(o => T.P.A.cards.includes(o)))) continue; const a = EG.quote(T, 'A', c), b = slow(T, 'A', D[c].cr, D[c].cc, EG2.lessOf(T, 'A')[D[c].t] || 0); n++;
      if (!b) eq(a.why, 'resources', 'slow search finds nothing for ' + c); else { same([a.trade, a.toL], b, 'slow search agrees on ' + c + ' ' + JSON.stringify(T.P.A.cards)); eq(sum(Object.keys(a.buy.L).map(r => a.buy.L[r] * EG.priceOf(T, 'A', 'L', r))), a.toL, 'the list adds up on the left'); eq(sum(Object.keys(a.buy.R).map(r => a.buy.R[r] * EG.priceOf(T, 'A', 'R', r))), a.toR, 'and on the right'); eq(a.total, a.cc + a.trade, 'total'); } }
  }
  console.log('  ' + n + ' prices checked against a full search');
}

// =============== 3. Rules by hand ===============
section('rules');
const RICH = ['n_cart', 'n_cart', 'n_cart', 'n_cart', 'n_artis', 'n_artis', 'n_artis'];   // enough private makers to pay for anything, counted by nothing
const pts = (S, s, k) => EG.scoreOf(S, s)[k || 'total'];
const lastRound = o => scene(Object.assign({round:o.x & 2 ? 7 : 6}, o));
{
  // a round: paying, income, selling, passing
  let S = scene({hands:{A:['f_amphi', 'f_wood', 'f_clay', 'f_stone', 'f_iron', 'f_glass', 'f_loom']}}), N = play(S, {A:'b0', B:'s0'});
  same([N.P.A.coins, N.P.B.coins, N.P.C.coins], [28, 35, 33], 'two coins to B, three for each sale'); same(N.P.A.cards, ['f_amphi'], 'built');
  same([N.last.A.act, N.last.A.c, N.last.A.paid, N.last.A.toL, N.last.A.got, N.last.B.got], ['b', 'f_amphi', 2, 2, 0, 5], 'recap'); eq(N.round, 2, 'next round');
  same(N.hands.B, ['f_wood', 'f_clay', 'f_stone', 'f_iron', 'f_glass', 'f_loom'], 'Age I passes left'); S = play(scene({age:2, hands:{A:['f_wood', 'f_clay', 'f_stone', 'f_iron', 'f_glass', 'f_loom', 'f_press']}})); eq(S.hands.C[0], 'f_wood', 'Age II passes right');
  throws(() => act(scene({hands:{A:['f_wood', 'f_clay']}, P:{A:{cards:['f_wood']}}}), 'A', 'b0'), 'a second copy', /already own/); throws(() => act(scene(), 'A', 'h0'), 'hiring in a round', /action/); throws(() => act(scene(), 'A', 'f0'), 'no free build', /free build/);
  throws(() => act(act(scene(), 'A', 's0'), 'A', 's0'), 'choosing twice', /Already/); throws(() => act(scene(), 'A', 'k'), 'skipping a round', /card/); throws(() => EG.apply(scene(), 'A', {type:'pick', i:0, act:'constructor'}), 'a strange action');
  // coins you are paid this round can't be spent this round
  S = scene({P:{A:{coins:1}}, hands:{A:['f_amphi', 'f_wood']}}); ok(!EG.quoteFor(S, 'A', 'b', 0).ok, 'prices look at the start of the round');
  // the end of an age: left-over cards, then war 1 / 3 / 5 and −1
  for (const [age, win] of [[1, 1], [2, 3], [3, 5]]){
    S = lastRound({age, P:{A:{cards:['f_walls']}, B:{cards:['f_watch']}}, hands:{A:['f_wood', 'f_clay'], B:['f_wood', 'f_clay'], C:['f_wood', 'f_clay']}}); N = play(S);
    same([N.P.A.war, N.P.B.war, N.P.C.war], [[win, win], [win, -1], [-1, -1]], 'war of Age ' + age); same([N.wars.B.L, N.wars.B.R, N.wars.B.oL, N.wars.B.oR, N.wars.B.sh, N.wars.B.out], [win, -1, 'C', 'A', 1, 0], 'war recap');
    if (age < 3) eq(N.age, age + 1, 'the next age'); else { eq(N.phase, 'over', 'the end'); same(N.winner.who, ['A'], 'the winner'); eq(N.score.A.mil, 10, 'military points'); }
  }
  N = play(lastRound({P:{A:{cards:['f_watch']}, B:{cards:['f_stable']}, C:{cards:['f_garr']}}})); same([N.P.A.war, N.P.B.war, N.P.C.war], [[], [], []], 'ties give nothing');
  S = lastRound({age:3, hands:{A:['f_wood', 'f_clay'], B:['f_wood', 'f_clay'], C:['f_wood', 'f_clay']}}); N = play(S); same(N.winner.who, ['A', 'B', 'C'], 'level on points and coins: shared'); eq(N.discard.length, 6, 'sold and left-over cards');
  S.P.B.coins = 31; S.mint++; N = play(S); same(N.winner.who, ['B'], 'level on points: most coins'); eq(N.score.A.total, N.score.B.total, 'level indeed');
}
{
  // science
  const sci = (cards, o) => { const S = scene(Object.assign({}, o)); S.P.A.cards = cards; return EG.sciScore(S, 'A'); };
  eq(sci(['f_scribe']).pts, 1, 'one sign'); eq(sci(['f_scribe', 'f_libr', 'f_univ']).pts, 9, 'three alike'); eq(sci(['f_scribe', 'f_tinker', 'f_wheelw']).pts, 10, 'a full set: 1 + 1 + 1 + 7');
  same(sci(['f_scribe', 'f_libr', 'f_tinker', 'f_lab', 'f_wheelw', 'f_school']), {pts:26, best:{quill:2, compass:2, wheel:2}, add:{quill:0, compass:0, wheel:0}, sets:2}, 'two sets: 12 + 14');
  same(sci(['f_scribe', 'f_tinker', 'f_g_invent']), {pts:10, best:{quill:1, compass:1, wheel:1}, add:{quill:0, compass:0, wheel:1}, sets:1}, 'the wild sign completes a set'); eq(sci(['f_scribe', 'f_libr', 'f_univ', 'f_g_invent']).pts, 16, 'or grows a field');
  let S = scene({x:2, P:{A:{cards:['f_scribe', 'f_tinker', 'y_masks']}, B:{cards:['f_libr']}}}); same([EG.sciScore(S, 'A').pts, EG.sciScore(S, 'A').add.quill], [5, 1], 'a mask copies only what a neighbour has'); S.P.C.cards = ['f_wheelw']; eq(EG.sciScore(S, 'A').pts, 10, 'and picks the best'); S.P.A.cards.push('y_attic'); eq(EG.sciScore(S, 'A').pts, 13, 'two masks, two different cards: 2, 1, 1 and a set');
  S.P.B.cards = []; eq(EG.sciScore(S, 'A').pts, 10, 'a second mask finds nothing more'); same(EG.symbols(S, 'A'), {quill:1, compass:1, wheel:0, wild:0, mask:2}, 'symbols');
  S = scene({x:1, P:{A:{cards:['f_scribe', 'f_libr', 'f_tinker', 'f_g_invent'], ntb:['n_sage']}}}); same([EG.sciScore(S, 'A').best.wheel, pts(S, 'A', 'sci'), pts(S, 'A', 'ntb')], [1, 13, D.n_sage.ep.n], 'the Sage counts sets');
  // a copied guild: the best one, a science one too
  S = scene({P:{A:{board:'v_sph_m', stages:3, cards:['f_scribe', 'f_tinker']}, B:{cards:['f_g_tact', 'f_g_magis', 'f_altar']}, C:{cards:['f_baths', 'f_amphi']}}});
  same([EG2.copyOf(S, 'A').id, pts(S, 'A', 'gld')], ['f_g_magis', 3], 'three blue cards next door'); eq(pts(S, 'B', 'gld'), 2, 'its owner counts their own neighbours');
  S.P.C.cards.push('f_g_invent'); same(EG2.copyOf(S, 'A'), {id:'f_g_invent', from:'C'}, 'a wild sign is worth more'); eq(pts(S, 'A', 'gld'), 0, 'and scores as science'); S.P.A.stages = 2; eq(EG2.copyOf(S, 'A'), null, 'only once the stage is built');
}
{
  // free build, last card, discard pile, swap, both, less, toll, sell, hoard, shrug, win coins
  let S = scene({age:2, P:{A:{board:'v_zeu_s', stages:2, coins:0}}, hands:{A:['f_palace', 'f_town', 'f_wood', 'f_altar', 'f_lyceum', 'f_circus', 'f_siege']}}), N;
  ok(EG.quoteFor(S, 'A', 'f', 0).ok && !EG.quoteFor(S, 'A', 'b', 0).ok, 'the free build pays for anything'); eq(EG.quoteFor(S, 'A', 'f', 2).why, 'needless', 'not for a free card');
  N = play(S, {A:'f0'}); same([N.P.A.cards, N.P.A.coins, N.P.A.freed, N.last.A.free], [['f_palace'], 0, 2, 1], 'built for nothing'); eq(EG.quoteFor(N, 'A', 'f', 0).why, 'used', 'once an age'); N.age = 3; ok(EG.quoteFor(N, 'A', 'f', 0).why !== 'used', 'again in the next age');
  S = lastRound({P:{A:{board:'v_gar_s', stages:2}}, hands:{A:['f_wood', 'f_clay'], B:['f_wood', 'f_stone'], C:['f_wood', 'f_iron']}}); N = play(S, {A:'b0'});
  same([N.phase, N.extra, N.round, N.rounds, EG.waiting(N), N.hands.A, N.hands.B], ['pick', 1, 7, 6, ['A'], ['f_clay'], []], 'only A plays on'); eq(N.last.B.toss, 'f_wood', 'B’s last card is discarded'); N = act(N, 'A', 'b0'); same([N.age, N.extra, N.P.A.cards], [2, 0, ['f_wood', 'f_clay']], 'then the age ends');
  S = scene({x:2, round:7, P:{A:{board:'v_gar_s', stages:2}}, hands:{A:['f_wood', 'f_clay'], B:['f_wood', 'f_stone'], C:['f_wood', 'f_iron']}}); N = play(S, {A:'b0'}); same([N.round, N.rounds, N.extra], [8, 7, 1], 'with Back Alleys it is round 8');
  // the discard pile: this round's sales and the last cards are in it
  S = lastRound({P:{A:{board:'v_mau_s', stages:1, ntb:RICH, cards:['f_stone']}}, hands:{A:['f_wood', 'f_town'], B:['f_palace', 'f_iron'], C:['f_stone', 'f_glass']}}); S.discard = ['f_clay']; N = play(S, {A:'w0', B:'s0', C:'s0'});
  same([N.phase, N.pending, EG.open(N)], ['pending', [{k:'maus', who:'A'}], true], 'a choice for A'); same(EG.legal(N, 'A').map(m => m.c).sort(), ['f_clay', 'f_glass', 'f_iron', 'f_palace', 'f_town'], 'not the tucked card, not one A owns'); throws(() => act(N, 'A', 'k'), 'no skipping', /choose/); throws(() => act(N, 'B', 'k'), 'not B', /turn/);
  N = EG.apply(N, 'A', {type:'maus', c:'f_palace'}); ok(N.P.A.cards.includes('f_palace') && !N.discard.includes('f_palace') && N.age === 2, 'built from the pile');
  S = scene({P:{A:{board:'v_mau_s', stages:1, ntb:RICH}}, hands:{A:['f_wood']}}); S.round = 1; for (const s of ['B', 'C']){ S.hands[s] = ['f_wood', 'f_iron', 'f_glass']; S.P[s].cards = []; } S.hands.A = ['f_wood', 'f_iron', 'f_glass']; N = play(S, {A:'w0', B:'b0', C:'b0'}); eq(N.phase, 'pick', 'an empty pile gives no choice');
  // the swap
  S = scene({P:{A:{board:'v_pir_m', stages:1, ntb:RICH, cards:['f_wood', 'f_glass', 'f_altar']}, B:{cards:['f_loom', 'f_wood', 'f_baths']}, C:{cards:['f_glass', 'f_smelter']}}}); N = play(S, {A:'w0'});
  eq(N.pending[0].k, 'swap', 'a swap'); same(EG.legal(N, 'A').map(m => m.type === 'skip' ? 'skip' : m.from + m.give.slice(2) + '>' + m.take.slice(2)), ['Lglass>loom', 'Rwood>smelter', 'skip'], 'never a card either already has'); 
  let M = EG.apply(N, 'A', {type:'swap', give:'f_glass', take:'f_loom', from:'L'}); same([M.P.A.cards, M.P.B.cards], [['f_wood', 'f_loom', 'f_altar'], ['f_glass', 'f_wood', 'f_baths']], 'swapped in place'); M = act(N, 'A', 'k'); same(M.P.A.cards, S.P.A.cards, 'or not'); throws(() => EG.apply(N, 'A', {type:'swap', give:'f_wood', take:'f_loom', from:'L'}), 'B has wood already', /swapped/);
  // a stage that also builds its card
  S = scene({P:{A:{board:'v_gar_m', stages:1, ntb:RICH, cards:['f_wood']}}, hands:{A:['f_tavern', 'f_wood', 'f_altar']}}); N = play(S, {A:'w0'}); same([N.P.A.stages, N.P.A.cards, N.P.A.under, N.P.A.coins, N.last.A.both], [2, ['f_wood', 'f_tavern'], [], 30 + D.f_tavern.coins, 1], 'the Tavern is built as well');
  N = play(S, {A:'w1'}); same([N.P.A.cards, N.P.A.under], [['f_wood'], ['f_wood']], 'a second copy is only tucked');
  // small ones
  S = scene({P:{A:{board:'v_lig_m', stages:1, cards:['f_clay']}, B:{}, C:{}}, hands:{B:['f_garr', 'f_wood'], C:['f_amphi', 'f_wood']}}); N = play(S, {B:'s0', C:'b0'}); eq(N.P.A.coins, 30 + 3 + 2 + 1, 'the toll: one more from the bank for the clay C bought');
  S = scene({x:2, P:{A:{cards:['y_fence'], board:'v_art_m', stages:2}}}); N = play(S); eq(N.P.A.coins, 30 + 3 + D.y_fence.sell + EG2.BOARDS.v_art_m.stages[1].sell, 'better sales add up');
  S = scene({P:{A:{board:'v_art_m', stages:3, coins:11}, B:{coins:11}}}); same([pts(S, 'A', 'coin'), pts(S, 'B', 'coin')], [5, 3], 'coins for 2 and for 3');
  S = scene({P:{A:{board:'v_zeu_m', stages:2, war:[-1, 1, -1]}, B:{war:[-1, 1, -1]}}}); same([pts(S, 'A', 'mil'), pts(S, 'B', 'mil')], [1, -1], 'defeats that cost nothing');
  S = lastRound({age:2, P:{A:{board:'v_col_m', stages:1}, B:{coins:30}, C:{coins:30}}}); N = play(S); eq(N.P.A.coins, 33 + 2 * EG2.BOARDS.v_col_m.stages[0].on.win, 'coins for two victories');
  // losing coins without debt rules: down to nothing, and no choice
  S = scene({P:{A:{board:'v_app_s', stages:1, ntb:RICH}, B:{coins:0}, C:{coins:0}}, hands:{B:['f_wood', 'f_iron'], C:['f_wood', 'f_iron']}}); S.P.B.coins = 1; N = play(S, {A:'w0', B:'b0', C:'s0'}); same([N.P.B.coins, N.P.C.coins, N.P.B.debt, N.phase], [0, 1, 0, 'pick'], 'B loses its one coin, C two of three');
}
{
  // Back Alleys: debt, envoys
  let S = scene({x:2, hands:{A:['y_shark', 'f_wood'], B:['y_shark', 'f_wood'], C:['f_wood', 'f_iron']}, P:{A:{ntb:RICH}, B:{ntb:RICH}, C:{coins:5}}}), N = play(S, {A:'b0', B:'b0', C:'b0'}), n = D.y_shark.levy.n;
  same(N.pending.map(p => [p.k, p.who, p.n, p.from]), [['debt', 'A', n, [{src:'y_shark', by:'B', n}]], ['debt', 'B', n, [{src:'y_shark', by:'A', n}]], ['debt', 'C', 2 * n, [{src:'y_shark', by:'A', n}, {src:'y_shark', by:'B', n}]]], 'who asks whom'); same(EG.legal(N, 'A').map(m => m.pay), [2, 1, 0], 'pay all, some or nothing');
  same(EG.waiting(N), ['A'], 'one at a time'); N = act(N, 'A', 'd1'); N = act(N, 'B', 'd2'); throws(() => act(N, 'C', 'd5'), 'more than asked', /pay/); N = act(N, 'C', 'd0'); same([N.P.A.debt, N.P.B.debt, N.P.C.debt, N.P.C.coins, N.last.C.debt, N.last.B.got], [1, 0, 4, 5, 4, -2], 'debt tokens'); eq(pts(N, 'C', 'debt'), -4, 'a point each'); eq(N.round, 2, 'on with the game');
  S = scene({x:2, hands:{A:['y_shark', 'f_wood'], B:['f_wood', 'f_iron'], C:['f_wood', 'f_iron']}, P:{A:{ntb:RICH}, B:{coins:0}, C:{coins:1}}}); N = play(S, {A:'b0', B:'b0', C:'b0'}); same([N.P.B.debt, N.phase, EG.waiting(N), EG.legal(N, 'C').length], [2, 'pending', ['C'], 2], 'no coins: no choice; one coin: pay it or not');
  // envoys: the neighbours face each other; at 3 players on both sides; alone there is no war
  const war = (n, out, sh) => { const P = {}; EG.seatsOf(n).forEach((s, i) => { P[s] = {truce:out.includes(s) ? 1 : 0, cards:[[], ['f_watch'], ['f_walls'], ['f_fort'], ['y_army']][sh[i]]}; }); return play(lastRound({x:2, n, P})); };
  N = war(5, ['B'], [1, 4, 0, 2, 3]); same([N.wars.A.oL, N.wars.C.oR, N.wars.B.out, N.P.B.war, N.P.A.war, N.P.C.war], ['C', 'A', 1, [], [1, -1], [-1, -1]], 'A faces C over B’s head'); eq(N.P.B.truce, 0, 'only for one war');
  N = war(3, ['A'], [4, 1, 0]); same([N.P.A.war, N.P.B.war, N.P.C.war], [[], [1, 1], [-1, -1]], 'two left: they meet on both sides'); N = war(3, ['A', 'B'], [4, 1, 0]); same([N.P.A.war, N.P.B.war, N.P.C.war, N.wars.C.oL], [[], [], [], null], 'one left: no war');
  N = play(scene({x:2, hands:{A:['y_lodge', 'f_wood']}, P:{A:{ntb:RICH}}}), {A:'b0'}); eq(N.P.A.truce, 1, 'the inn’s envoy');
  N = play(scene({x:2, hands:{A:['y_pawn', 'f_wood']}}), {A:'b0'}); same([N.P.A.coins, N.P.A.debt], [30 + D.y_pawn.coins, 1], 'the pawnshop’s debt');
}
{
  // Great Works
  const all = {A:{ntb:RICH}, B:{ntb:RICH}, C:{ntb:RICH}};
  let S = lastRound({x:4, work:'k_grain', P:all}), c = EG2.WORKS.k_grain.cost, N = play(S, {A:'j0', B:'j0'}); eq(S.work.need, 2, 'two of three'); eq(scene({x:4, n:7}).work.need, 4, 'four of seven'); eq(scene({x:4, n:4}).work.need, 2, 'two of four');
  same([N.works, N.P.A.works, N.P.C.works, N.P.A.coins, N.P.C.coins, N.P.A.stages], [[{id:'k_grain', age:1, cost:c, need:2, join:['A', 'B'], done:true, pay:{}}], ['k_grain'], [], 30 - c + EG2.WORKS.k_grain.coins, 33, 1], 'finished: those who joined are paid'); eq(N.work.age, 2, 'the next Work is up'); eq(N.last.A.join, 'k_grain', 'recap');
  N = play(S, {A:'j0'}); c = EG2.WORKS.k_grain.pen.coins; same([N.works[0].done, N.P.A.coins, N.pending.map(p => [p.who, p.n, p.from])], [false, 30, [['B', c, [{src:'k_grain', by:null, n:c}]], ['C', c, [{src:'k_grain', by:null, n:c}]]]], 'it fails: the stake comes back, the others pay'); eq(N.then, 'age', 'after the war');
  N = act(act(N, 'B', 'd' + c), 'C', 'd0'); same([N.works[0].pay, N.P.C.debt, N.age], [{B:{coins:c, debt:0}, C:{coins:0, debt:c}}, c, 2], 'paid and owed, then the next age');
  S = lastRound({x:4, age:3, work:'k_gate', P:all}); N = play(S, {A:'j0'}); c = EG2.WORKS.k_gate.pen.debt; same([N.phase, N.P.B.debt, N.score.B.debt, N.works[0].pay.B], ['over', c, -c, {coins:0, debt:c}], 'a debt penalty'); N = play(S, {A:'j0', C:'j0'}); same([N.score.A.wrk, N.score.B.wrk], [EG2.WORKS.k_gate.vp, 0], 'points from a Work');
  S = scene({x:4, work:'k_grain', P:{A:{stages:3}}}); N = play(S, {A:'j0'}); same([N.P.A.stages, N.P.A.under.length, N.work.join, N.last.A.st], [3, 1, ['A'], undefined], 'no stage left: a card and the coins'); throws(() => act(N, 'A', 'j0'), 'once an age', /already joined/);
  // the reward holds from the war on: shields help in the next one
  N = play(lastRound({x:4, work:'k_wall', P:all}), {A:'j0', B:'j0'}); same([N.P.A.war, EG.shields(N, 'A')], [[], 1], 'the wall comes after this war');
}
{
  // Notables: draft, recruiting
  let S = EG.newGame({gid:'draft', n:4, rules:2, x:1}); same([S.phase, S.age, S.round, S.P.A.coins, S.hands.A.length], ['draft', 0, 1, 6, 4], 'the draft'); const h = copy(S.hands);
  S = play(S, {A:'c0', B:'c1', C:'c2', D:'c3'}); same([S.P.A.hold, S.P.B.hold, S.hands.B], [[h.A[0]], [h.B[1]], h.A.slice(1)], 'keep one, pass the rest left'); S = play(S, {A:'c0', B:'c0', C:'c0', D:'c0'}); eq(S.hands.A.length, 2, 'two left'); S = play(S, {A:'c0', B:'c0', C:'c0', D:'c0'});
  ok(S.phase === 'recruit' && S.age === 1 && S.round === 0 && S.seats.every(s => S.P[s].hold.length === 4 && !S.hands[s].length), 'then hire'); eq(new Set([].concat(...S.seats.map(s => S.P[s].hold))).size, 16, 'sixteen different people');
  S.P.A.hold = ['n_bank', 'n_gen', 'n_mason', 'n_poet']; S.P.B.hold = ['n_gen', 'n_capt', 'n_smith', 'n_auct']; S.P.C.hold = ['n_fore', 'n_tax', 'n_carav', 'n_cloth']; S.P.D.hold = ['n_heir', 'n_vet', 'n_clerk', 'n_sage']; S.P.C.board = 'v_col_s'; S.P.C.ntb = RICH; 
  let N = play(S, {A:'h0', B:'v1', C:'u0', D:'h1'}); same([N.phase, N.age, N.round, N.hands.A.length], ['pick', 1, 1, 7], 'the cards come after hiring'); same([N.P.A.ntb, N.P.A.coins, N.P.A.hold], [['n_bank'], 6 + D.n_bank.coins, ['n_gen', 'n_mason', 'n_poet']], 'hired, and works at once');
  same([N.P.B.coins, N.gone, N.last.B.act], [9, ['n_capt'], 'v'], 'sold for three'); same([N.P.C.stages, N.P.C.under, N.P.C.coins], [1, ['n_fore'], 6], 'tucked under a stage'); ok(!EG2.canon(S).includes('"picks"'), 'canon'); ok(!N.log.some(l => /Captain|Foreman/.test(l.t)), 'the log doesn’t name notables that were sold or tucked');
  S.P.A.coins = 3; eq(EG.quoteFor(S, 'A', 'h', 1).why, 'coins', 'too dear'); throws(() => act(S, 'A', 'h1'), 'too dear', /coins/); throws(() => act(S, 'A', 'b0'), 'building while hiring', /action/); eq(EG.quoteFor(S, 'A', 'h', 0).total, 0, 'the banker is free');
  // a stage with a discard choice, built while hiring
  S.P.C.board = 'v_mau_s'; S.P.C.stages = 1; S.discard = ['f_wood', 'f_altar']; N = play(S, {A:'h0', B:'v1', C:'u0', D:'h1'}); same([N.phase, N.then, N.pending], ['pending', 'deal', [{k:'maus', who:'C'}]], 'the discard pile while hiring'); N = EG.apply(N, 'C', {type:'maus', c:'f_altar'}); same([N.phase, N.round, N.P.C.cards], ['pick', 1, ['f_altar']], 'then the cards are dealt');
  // coins each time
  S = scene({x:1, P:{A:{ntb:['n_tax', 'n_heir', 'n_fore'], cards:['f_left', 'f_altar'], board:'v_pyr_s'}, B:{cards:['f_wood', 'f_clay']}}, hands:{A:['f_tavern', 'f_temple', 'f_carav', 'f_wood']}});
  eq(play(S, {A:'b0'}).P.A.coins, 30 + D.f_tavern.coins + D.n_tax.on.com, 'a yellow card'); eq(play(S, {A:'b1'}).P.A.coins, 30 + D.n_heir.on.chain, 'a chain'); eq(play(S, {A:'b2'}).P.A.coins, 30 + D.n_heir.on.chain + D.n_tax.on.com, 'both'); eq(play(S, {A:'w3'}).P.A.coins, 30 - 2 + D.n_fore.on.stage, 'a stage (two clay from B at 1)');
}

// =============== 3b. Every card, stage, notable and Work once, in one standard position, against numbers worked out by hand ===============
section('every card once');
{
  // Age III, all add-ons, A next to B (left) and C (right). Counts   A: raw 1, man 1, civ 1, com 1, mil 1, sci 1, aly 1, stage 1, wins 1, defeats 1
  // B: raw 2, man 1, civ 1, com 2, mil 0, sci 1, aly 0, stage 2, wins 3, defeats 0      C: raw 1, man 2, civ 3, com 0, mil 2, sci 2, aly 1, stage 0, wins 1, defeats 2
  const base = () => scene({x:7, age:3, round:2, gid:'table', P:{
    A:{ntb:RICH, cards:['f_wood', 'f_glass', 'f_altar', 'f_right', 'f_watch', 'f_scribe', 'y_cove'], stages:1, war:[1, -1]},
    B:{cards:['f_clay', 'f_brick', 'f_loom', 'f_baths', 'f_tavern', 'f_porters', 'f_tinker'], stages:2, war:[1, 1, 3]},
    C:{cards:['f_stone', 'f_press', 'f_kiln', 'f_amphi', 'f_fount', 'f_court', 'f_garr', 'f_walls', 'f_wheelw', 'f_school', 'y_market'], war:[-1, -1, 3]}}});
  const flat = (S, s) => { const sc = EG.scoreOf(S, s); return sc.total - sc.coin; };
  // [coins, points without coins, shields]; everything not listed: nothing at once and no points
  const WANT = {
    f_altar:null, f_baths:[0, 3], f_amphi:[0, 3], f_fount:[0, 3], f_court:[0, 4], f_statue:[0, 4], f_temple:[0, 4], f_aqued:[0, 5], f_rostrum:[0, 4],
    f_senate:[0, 5], f_garden:[0, 5], f_panth:[0, 7], f_palace:[0, 8], f_town:[0, 6], f_obelisk:[0, 5],
    f_tavern:[5, 0], f_porters:[4, 0], f_fair:[8, 0], f_lhouse:[2, 2], f_port:[1, 1], f_arena:[1, 2], f_chamber:[2, 2], f_armory:[1, 1],
    f_stable:[0, 0, 1], f_garr:[0, 0, 1], f_walls:[0, 0, 2], f_horse:[0, 0, 2], f_archery:[0, 0, 2], f_parade:[0, 0, 2], f_fort:[0, 0, 3], f_siege:[0, 0, 3], f_arsenal:[0, 0, 3], f_circus:[0, 0, 3], f_praet:[-6, 0, 3],
    f_tinker:[0, 1], f_wheelw:[0, 1], f_libr:[0, 3], f_lab:[0, 1], f_infirm:[0, 1], f_school:[0, 1], f_observ:[0, 1], f_univ:[0, 3], f_lyceum:[0, 3], f_study:[0, 1], f_engine:[0, 1],
    f_g_haul:[0, 3], f_g_weave:[0, 6], f_g_merch:[0, 2], f_g_magis:[0, 4], f_g_schol:[0, 3], f_g_tact:[0, 2], f_g_mend:[0, 2], f_g_ship:[0, 3], f_g_build:[0, 3], f_g_invent:[0, 3],
    f_hill:[-1, 0], f_redpit:[-1, 0], f_river:[-1, 0], f_cliff:[-1, 0], f_valley:[-1, 0], f_forge:[-1, 0], f_sawmill:[-1, 0], f_brick:[-1, 0], f_cliffq:[-1, 0], f_smelter:[-1, 0],
    f_left:[-1, 0], f_customs:[-1, 0], f_forum:[-2, 0], f_carav:[0, 0],
    y_dice:[5, 0], y_market:[2, 0], y_blades:[-2, 0, 2], y_lodge:[0, 2], y_masks:[-2, 1], y_beggar:[-1, 3], y_pawn:[7, -1], y_gate:[0, 1], y_shark:[-1, 3], y_knives:[-2, 0, 3], y_safe:[0, 4], y_attic:[-3, 1], y_graves:[-1, 0],
    y_fence:[-1, 2], y_black:[0, 1], y_clerk:[0, 2], y_racket:[0, 3], y_council:[-2, 4], y_army:[-3, 0, 5], y_treaty:[0, 5], y_forger:[-2, 1], y_vault:[0, 2 + 7], y_ledger:[-1, 4], y_ball:[0, 6], y_king:[-3, 1 + 4], y_rats:[-1, 2 + 1]};
  // what B and C lose in coins (they sell a card each, +3), or null
  const LOSE = {y_dice:[1, 1], y_beggar:[1, 1], y_shark:[2, 2], y_racket:[2, 0], y_council:[2, 2], y_ledger:[3, 1]};
  const payAll = S => { while (S.phase === 'pending' && S.pending[0].k === 'debt') S = EG.apply(S, S.pending[0].who, EG.legal(S, S.pending[0].who)[0]); return S; };
  let n = 0;
  for (const id in D){
    if (D[id].t === 'ntb' || WANT[id] === null) continue;
    const S = base(); if (S.P.A.cards.includes(id)) continue; S.hands.A[0] = id; const f0 = flat(S, 'A'), sh = EG.shields(S, 'A'), N = payAll(play(S, {A:'b0'})), w = WANT[id] || [0, 0]; n++;
    eq(N.P.A.coins - 30, w[0], 'coins of ' + id); eq(EG.shields(N, 'A') - sh, w[2] || 0, 'shields of ' + id);
    eq(flat(N, 'A') - f0, w[1], 'points of ' + id); // the vault: 28 coins are 7 more
    const l = LOSE[id] || [0, 0]; same([N.P.B.coins, N.P.C.coins], [33 - l[0], 33 - l[1]], 'the others and ' + id);
    eq(N.P.A.truce, /y_lodge|y_safe|y_treaty/.test(id) ? 1 : 0, 'envoy of ' + id); eq(N.phase, id === 'y_graves' ? 'pending' : 'pick', 'choice of ' + id);
    // makers and prices
    const own = D[id].t === 'raw' || D[id].t === 'man' ? D[id].prod || '' : ''; for (const r of ALL) eq(EG.prodOf(N, 'A')[r] - EG.prodOf(S, 'A')[r], own.split('').filter(q => q === r).length, 'makes ' + r + ': ' + id);
    eq(EG.eitherOf(N, 'A').length, D[id].t === 'raw' && !own ? 1 : 0, 'either/or of ' + id); eq(EG.flexOf(N, 'A').length - 7, /f_forum|f_carav|y_black/.test(id) ? 1 : 0, 'private maker of ' + id);
    const pr = k => ALL.split('').map(r => EG.priceOf(N, 'A', k, r)).join(''); // A already has the right bank depot and the smugglers' cove
    same([pr('L'), pr('R')], ['1111111', id === 'y_market' ? '1111111' : id === 'f_customs' ? '1111111' : '1111222'], 'prices with ' + id);
  }
  console.log('  ' + n + ' cards');
  // boards: each stage as the next one. [coins, points without coins, shields, what B and C lose]
  const ST = {v_pyr_s:[[0, 3], [0, 6], [0, 9]], v_pyr_m:[[0, 2], [0, 4], [0, 6], [0, 9]], v_col_s:[[0, 3], [0, 0, 2], [0, 7]], v_col_m:[[0, 2, 1], [0, 3, 2]], v_lig_s:[[0, 3], [0, 3], [0, 7]], v_lig_m:[[0, 1], [0, 1], [0, 3]],
    v_gar_s:[[0, 3], [0, 1], [0, 7]], v_gar_m:[[0, 3], [0, 1 + 8], [0, 3 + 8]], v_lib_s:[[0, 3], [0, 4], [0, 7]], v_lib_m:[[3, 1], [0, 3], [0, 2 + 1]], v_mau_s:[[0, 3], [0, 2], [0, 7]], v_mau_m:[[0, 3], [0, 2], [0, 3]],
    v_art_s:[[0, 3], [9, 0], [0, 7]], v_art_m:[[6, 1], [0, 3], [0, 5]], v_zeu_s:[[0, 3], [0, 4], [0, 7]], v_zeu_m:[[0, 3], [0, 2 + 1, 1], [0, 4 + 1]], v_cir_s:[[0, 3], [0, 3, 1], [0, 5, 1]], v_cir_m:[[0, 2, 1], [0, 3 + 4]],
    v_app_s:[[0, 3], [6, 1, 0, [2, 2]], [0, 7]], v_app_m:[[0, 2], [0, 1], [4, 2, 0, [2, 2]], [0, 8]], v_pir_s:[[0, 3], [0, 2], [0, 7]], v_pir_m:[[0, 1], [0, 3], [0, 7]], v_sph_s:[[0, 3], [0, 3], [0, 7]], v_sph_m:[[0, 3], [0, 1], [0, 2]]};
  let m = 0;
  for (const b in EG2.BOARDS) EG2.BOARDS[b].stages.forEach((sg, k) => {
    const S = base(); S.P.A.board = b; S.P.A.stages = k; const f0 = flat(S, 'A'), sh = EG.shields(S, 'A'), N = payAll(play(S, {A:'w0'})), w = ST[b][k]; m++; // the card used is the Palace (8 points)
    same([N.P.A.coins - 30, flat(N, 'A') - f0, EG.shields(N, 'A') - sh], [w[0], w[1], w[2] || 0], 'stage ' + (k + 1) + ' of ' + b); const l = w[3] || [0, 0]; same([N.P.B.coins, N.P.C.coins], [33 - l[0], 33 - l[1]], 'the others and ' + b);
    eq(N.phase, sg.maus || sg.swap ? 'pending' : 'pick', 'choice of ' + b);
  });
  console.log('  ' + m + ' stages');
  // notables, hired in the same position: [coins, points without coins, shields]
  const NW = {n_mason:[0], n_build:[0], n_smith:[2], n_tutor:[-2], n_clerk:[-1, 0], n_capt:[-1, 0, 1], n_gen:[-6, 0, 2], n_vet:[-1, 1], n_scribe:[-4, 3], n_survey:[-4, 1], n_wright:[-4, 1], n_sage:[-1, 0], n_bank:[5], n_tax:[-1], n_fore:[-1], n_quart:[-1], n_auct:[3], n_carav:[-1], n_cloth:[2], n_cart:[-5], n_artis:[-5],
    n_orator:[-1, 1], n_libr:[0, 1], n_harbor:[-1, 1], n_drum:[-1, 1], n_over:[-1, 1], n_potter:[-1, 1 + 2], n_priest:[-3, 2], n_poet:[-1, 1 + 1], n_treas:[-1, 7], n_paint:[-3, 7], n_heir:[-1]};
  for (const id of EG2.NTB){ const S = base(); S.phase = 'recruit'; S.round = 0; for (const s of S.seats){ S.hands[s] = []; S.P[s].hold = [s === 'A' ? id : 'n_auct']; } const f0 = flat(S, 'A'), sh = EG.shields(S, 'A'), N = act(act(act(S, 'A', 'h0'), 'B', 'v0'), 'C', 'v0'), w = NW[id];
    same([N.P.A.coins - 30, flat(N, 'A') - f0, EG.shields(N, 'A') - sh], [w[0], w[1] || 0, w[2] || 0], 'notable ' + id); }
  const L = o => { const S = base(); S.P.A.ntb = o; return EG2.lessOf(S, 'A'); }; same([L(['n_mason']), L(['n_build']), L(['n_smith']), L(['n_tutor']), L(['n_clerk'])], [{stage:2}, {civ:2}, {mil:2}, {sci:1}, {gld:2}], 'what each makes cheaper');
  // Works, finished by A and B at the end of the age: [coins, points without coins, shields] for A. The war itself gives A 5 and −1 or so, so compare with the same war without the Work
  const WK = {k_road:[0], k_wall:[0, 0, 1], k_grain:[6], k_fair:[0, 3], k_calend:[0, 1], k_canal:[0, 2], k_long:[0, 0, 2], k_mint:[9], k_temple:[0, 5], k_archive:[0, 3], k_gate:[0, 7], k_hall:[0, 4], k_arch:[0, 2 + 1], k_vault:[6, 3], k_forum:[0, 1 + 1]};
  for (const id in EG2.WORKS){ const S = base(); S.round = 7; for (const s of S.seats){ S.hands[s] = ['f_palace', 'f_town']; S.P[s].war = []; S.P[s].cards = S.P[s].cards.filter(c => !D[c].sh); S.P[s].ntb = RICH; S.P[s].stages = 1; } S.P.A.war = [1]; S.P.C.war = [];
    const mk = w => { const Q = copy(S); Q.work = {id, age:3, cost:EG2.WORKS[id].cost, need:2, join:w ? ['B', 'C'] : []}; Q.age = EG2.WORKS[id].a; Q.work.age = Q.age; Q.P.A.board = 'v_pyr_s'; return payAll(play(Q, {A:w ? 'j0' : 'w0', B:'s0', C:'s0'})); };
    const N = mk(1), M = mk(0), w = WK[id], back = N.works[0].pay; // M: nobody joined, so A pays the penalty; add it back
    const pen = M.works[0].pay.A || {coins:0, debt:0}; ok(N.works[0].done && !M.works[0].done && Object.keys(back).length === 0, 'finished and failed: ' + id);
    same([N.P.A.coins + EG2.WORKS[id].cost - M.P.A.coins - pen.coins, flat(N, 'A') - flat(M, 'A') - pen.debt, EG.shields(N, 'A') - EG.shields(M, 'A')], [w[0], w[1] || 0, w[2] || 0], 'Work ' + id); }
}

// =============== 4. Random legal play ===============
const WHY = 'cost trade sell card stage hire on toll work refund levy'.split(' ');
const FX_KINDS = 'age round build stage sell toss coins trade maus pass war over draft recruit hires hire letgo work join workend envoy levy debt swap'.split(' '), FXK = {}, SEEN = {};
const CODE = /^[a-z][0-9a-z]{0,2}$/;
const plain = m => { const o = Object.assign({}, m); delete o.q; return JSON.stringify(Object.keys(o).sort().map(k => [k, o[k]])); };
function cardsOf(S){ // every card and notable in play, wherever it is
  let a = S.discard.concat(S.gone); for (const s of S.seats){ const p = S.P[s]; a = a.concat(S.hands[s], p.cards, p.under, p.ntb, p.hold); } return a;
}
function invariants(S0, S, tag){
  let tot = 0;
  for (const s of S.seats){
    const p = S.P[s], sts = EG2.BOARDS[p.board].stages.length;
    ok(p.coins >= 0 && p.coins === Math.floor(p.coins), 'coins ' + tag); tot += p.coins;
    ok(p.stages >= 0 && p.stages <= sts, 'stages ' + tag); ok(new Set(p.cards).size === p.cards.length, 'two copies of a card ' + tag);
    ok(p.debt >= 0 && p.tok.length === 0 && p.extraSh === 0, 'debt and unused fields ' + tag);
  }
  eq(tot, S.start * S.n + S.mint, 'coins = start + bank ' + tag);
  eq(S.v, S0.v + 1, 'v goes up by one ' + tag);
  const d = {}; let trade = 0, mint = 0; const debt = {};
  for (const f of S.fx){
    FXK[f.k] = (FXK[f.k] || 0) + 1;
    if (f.k === 'debt') debt[f.who] = (debt[f.who] || 0) + f.n;
    if (f.k === 'coins'){ ok(WHY.includes(f.why), 'coin reason ' + f.why); d[f.who] = (d[f.who] || 0) + f.d; if (f.why === 'trade') trade += f.d; else mint += f.d; }
  }
  eq(trade, 0, 'trade only moves coins ' + tag); eq(mint, S.mint - S0.mint, 'bank coins match events ' + tag);
  for (const s of S.seats){ eq(S.P[s].coins - S0.P[s].coins, d[s] || 0, 'coin events ' + s + ' ' + tag); eq(S.P[s].debt - S0.P[s].debt, debt[s] || 0, 'debt events ' + s + ' ' + tag); }
  // cards: inside an age nothing appears or disappears; what is dealt is exactly n hands
  const n0 = cardsOf(S0).length, n1 = cardsOf(S).length, dealt = S.fx.filter(f => f.k === 'age').length;
  eq(n1 - n0, dealt * S.n * (S.x & 2 ? 8 : 7), 'cards kept ' + tag);
  if (!dealt) same(cardsOf(S).sort(), cardsOf(S0).sort(), 'the same cards ' + tag);
  ok(/^[0-9a-z]$/.test(EG.check(S)) && /^[0-9A-Z]{4}$/.test(EG.stateHash(S)) && S.log.length <= 150, 'check, hash, log');
  const w = EG.waiting(S); eq(EG.open(S), S.phase === 'pending', 'open ' + tag); if (S.phase === 'pending') eq(w.length, 1, 'one seat for a pending choice');
}
function recap(Sp, S){ // what `last` and the events say about a finished round, against prices from the state before it
  for (const s of Sp.inRound){
    const pk = Sp.picks[s], c = (Sp.phase === 'recruit' ? Sp.P[s].hold : Sp.hands[s])[pk.i], r = S.last[s], q = EG.quoteFor(Sp, s, pk.act, pk.i);
    if (!r){ ok(false, 'no recap for ' + s); continue; }
    same([r.c, r.act, r.paid, r.toL, r.toR], [c, pk.act, q.total, q.toL, q.toR], 'recap');
  }
}
function randomGame(o){
  const n = o.n, x = o.x, rec = {gid:o.gid || newGid(), n, names:{}, bots:o.bots || {}, created:0, moves:{}, rules:2, x, side:o.side || 'r'};
  let S = EG.newGame(rec), steps = 0;
  for (const s of S.seats) rec.moves[s] = [];
  while (S.phase !== 'over' && steps < 3000){
    const w = EG.waiting(S); if (!w.length || w.some(s => S.bots[s])){ ok(false, 'waits on ' + w + ' in ' + S.phase); break; }
    const s = one(w), L = EG.legal(S, s);
    ok(L.length > 0, 'something is always legal'); 
    if (o.codes){ const seen = {}; for (const m of L){ const c = EG.encode(S, s, m); ok(CODE.test(c) && !seen[c] && plain(EG.decode(S, s, c)) === plain(m), 'code ' + c); seen[c] = 1; EG.apply(S, s, m); } }
    for (const m of L) SEEN[m.act || m.type] = (SEEN[m.act || m.type] || 0) + 1;
    // plain random play sells and stalls a lot, so mostly build, and use the rarer actions when they're there
    let m = one(L); if (S.phase === 'pick' && rr() < 0.75){ const G = L.filter(y => y.act !== 's'); if (G.length) m = one(rr() < 0.4 && G.some(y => 'wjf'.includes(y.act)) ? G.filter(y => 'wjf'.includes(y.act)) : G); }
    if (o.coach) m = EG.botMove(S, s);
    const code = EG.encode(S, s, m), before = rr() < 0.05 ? JSON.stringify(S) : null, last = S.phase !== 'pending' && S.phase !== 'draft' && w.length === 1;
    let N; try { N = EG.apply(S, s, m); } catch (e){ ok(false, 'legal move threw ' + e.message + ' ' + rec.gid + ' ' + JSON.stringify(m)); break; }
    if (before) ok(JSON.stringify(S) === before, 'apply changed its input');
    rec.moves[s].push(code);
    if (!o.fast) invariants(S, N, rec.gid + ' n' + n + ' x' + x + ' #' + steps);
    if (!o.fast && last && N.fx.filter(f => f.k === 'round' || f.k === 'hires').length === 1){ const Sp = copy(S); Sp.picks[s] = {i:m.i, act:m.act}; recap(Sp, N); }
    S = N; steps++;
  }
  ok(S.phase === 'over' && S.age === 3 && S.winner && S.winner.who.length > 0, 'game over ' + rec.gid);
  if (S.score) for (const s of S.seats){ const sc = EG.scoreOf(S, s), K = EG2.scoreKeys(S); same(sc, S.score[s], 'score stable'); same(Object.keys(sc), K.concat('total'), 'score keys'); eq(sum(K.map(k => sc[k])), sc.total, 'score adds up'); }
  eq(S.works.length, x & 4 ? 3 : 0, 'three Works a game');
  for (const s of S.seats) eq(S.P[s].hold.length, x & 1 ? 1 : 0, 'the fourth notable is never played');
  return {S, rec, steps};
}
section('random games');
{
  let games = 0, applies = 0;
  for (const x of XS) for (const n of NS) for (let g = 0; g < (QUICK ? 2 : 14); g++){
    const mask = g % 3 === 0 ? 0 : ri(1 << n) & ((1 << n) - 2), bots = {}; EG.seatsOf(n).forEach((s, i) => { if (mask & (1 << i)) bots[s] = 1; });
    const r = randomGame({n, x, bots, side:one(['s', 'm', 'r']), codes:g === 0 && (!QUICK || n === 3 || n === 5)}); games++; applies += r.steps;
    const R = EG.replay(r.rec);
    ok(!R.bad, 'replay ' + JSON.stringify(R.bad)); ok(JSON.stringify(R.S) === JSON.stringify(r.S), 'replay gives the same state ' + r.rec.gid); eq(EG.stateHash(R.S), EG.stateHash(r.S), 'replay hash');
    ok(JSON.stringify(EG.replay(Object.assign({}, r.rec, {names:{A:'Zoe'}})).S.P) === JSON.stringify(r.S.P), 'names don’t matter');
    // a part of the moves, then the rest in any order
    const part = copy(r.rec), used = {}; for (const s of r.S.seats) part.moves[s] = part.moves[s].slice(0, ri(part.moves[s].length + 1));
    const P1 = EG.replay(part); ok(!P1.bad, 'partial replay'); let S = P1.S; Object.assign(used, P1.used);
    for (let k = 0; k < 3000 && S.phase !== 'over'; k++){ const w = EG.waiting(S).filter(s => used[s] < r.rec.moves[s].length); if (!w.length) break; const s = one(w); S = EG.apply(S, s, EG.decode(S, s, r.rec.moves[s][used[s]++])); }
    eq(EG.stateHash(S), EG.stateHash(r.S), 'partial replay and the rest');
  }
  console.log('  ' + games + ' games, ' + applies + ' moves, all eight add-on combinations');
  for (const k in FXK) ok(FX_KINDS.includes(k), 'undocumented event ' + k);
  for (const k of FX_KINDS) ok(FXK[k] > 0, 'event never seen: ' + k);
  for (const k of ['b', 'f', 'w', 'j', 's', 'c', 'h', 'u', 'v', 'debt', 'maus', 'swap', 'skip']) ok(SEEN[k] > 0, 'move never seen: ' + k);
  console.log('  moves on offer: ' + Object.keys(SEEN).map(k => k + ' ' + SEEN[k]).join(', '));
  const r = randomGame({n:4, x:0, fast:true}), bad = copy(r.rec); bad.moves.B[4] = 'w9';
  const R = EG.replay(bad); same(R.bad && [R.bad.seat, R.bad.k], ['B', 4], 'a bad code is reported'); ok(R.used.A >= 4, 'the others go on');
  for (const c of ['', 'z1', 'b8', 'b', 'd01', 'mzz', 'x00', 'w1a', 'constructor', 'k1', 'B1']) throws(() => EG.decode(r.S, 'A', c), 'code ' + c);
}

// =============== 5. The order of simultaneous choices ===============
section('order of choices');
{
  let tested = 0; const ph = {};
  for (let g = 0; g < (QUICK ? 8 : 32); g++){
    const n = NS[g % 5], x = XS[g % 8]; let S = EG.newGame({gid:newGid(), n, bots:g % 3 ? {} : {B:1}, rules:2, x});
    for (let k = 0; k < 600 && S.phase !== 'over'; k++){
      const w = EG.waiting(S);
      if (S.phase !== 'pending' && w.length > 1 && w.every(s => !S.picks[s]) && (S.phase !== 'pick' || rr() < 0.4)){
        const m = {}; for (const s of w) m[s] = one(EG.legal(S, s));
        const run = o => { let Q = S; for (const s of o) Q = EG.apply(Q, s, m[s]); return JSON.stringify(Q); }, a = run(w), sh = w.slice().sort(() => rr() - 0.5);
        ok(a === run(w.slice().reverse()) && a === run(sh), 'the order changes the result in ' + S.phase);
        const half = EG.apply(S, w[1], m[w[1]]); eq(EG2.canon(half), EG2.canon(S), 'unresolved choices are not in canon'); same(half.picks[w[1]], {i:m[w[1]].i, act:m[w[1]].act}, 'they are in picks');
        const strip = Q => { const c = copy(Q); delete c.picks; delete c.v; c.fx = 0; return JSON.stringify(c); }; ok(strip(half) === strip(S), 'and nowhere else (' + S.phase + ')');
        tested++; ph[S.phase] = 1; S = JSON.parse(a); continue;
      }
      const s = one(w); S = EG.apply(S, s, one(EG.legal(S, s)));
    }
  }
  ok(tested > 30 && ph.draft && ph.recruit && ph.pick, 'orders tested: ' + tested); console.log('  ' + tested + ' choices checked in 3 orders');
}

// =============== 6. Computer players ===============
section('computer players');
{
  // A bot's (and a hint's) choice may not depend on anything it can't see: other hands, other kept notables, choices made, face-down cards, the dice
  let blind = 0;
  for (let g = 0; g < (QUICK ? 8 : 40); g++){
    const n = NS[g % 5], x = XS[g % 8]; let S = EG.newGame({gid:newGid(), n, bots:g % 2 ? {} : {C:1}, rules:2, x});
    for (let k = 0; k < 700 && S.phase !== 'over'; k++){
      const w = EG.waiting(S), s = one(w), m = EG.botMove(S, s);
      ok(EG.legal(S, s).some(l => plain(l) === plain(m)), 'the hint is legal');
      if (rr() < 0.3){
        const Q = copy(S), all = Object.keys(D).filter(c => D[c].t !== 'ntb');
        for (const o of Q.seats) if (o !== s){ Q.hands[o] = Q.hands[o].map(() => one(all)); Q.P[o].hold = Q.P[o].hold.map(() => one(EG2.NTB)); Q.P[o].under = Q.P[o].under.map(() => one(all)); if (Q.picks[o] || rr() < 0.3) Q.picks[o] = {i:0, act:'s'}; }
        Q.gone = Q.gone.map(() => one(EG2.NTB)); Q.rng = 12345; Q.id = 'other';
        same(EG.botMove(Q, s), m, 'blind to what it can’t see (' + S.phase + ')'); blind++;
      }
      S = EG.apply(S, s, rr() < 0.5 ? m : one(EG.legal(S, s)));
    }
  }
  ok(blind > 200, 'blindness tests: ' + blind);
  for (const x of [0, 7]) { const a = EG.newGame({gid:'zz9zz', n:7, bots:allBots(7), rules:2, x}), b = EG.newGame({gid:'zz9zz', n:7, bots:allBots(7), rules:2, x}); ok(JSON.stringify(a) === JSON.stringify(b), 'the same game twice'); ok(a.phase === 'over', 'bots finish alone'); }
  let t = 0; const ms = []; for (let g = 0; g < (QUICK ? 12 : 40); g++){ t = Date.now(); EG.newGame({gid:'sp' + g, n:7, bots:allBots(7), rules:2, x:7}); ms.push(Date.now() - t); }
  ms.sort((a, b) => a - b); console.log('  a game of 7 computer players with all add-ons: ' + ms[ms.length >> 1] + ' ms (middle one of ' + ms.length + '), fastest ' + ms[0] + ' ms'); ok(ms[0] < 60, 'fast enough'); // the fastest, so that a busy machine doesn't fail the run
  t = Date.now(); const r = randomGame({n:7, x:7, fast:true, coach:true}), t1 = Date.now() - t; t = Date.now(); EG.replay(r.rec); console.log('  7 people following the hints: ' + r.steps + ' moves, ' + t1 + ' ms; replay ' + (Date.now() - t) + ' ms');
}

// =============== 7. Switchboard ===============
section('switchboard');
{
  const a = EG.newGame({gid:'swit1', n:4}), b = EG.newGame({gid:'swit1', n:4, rules:2, x:5});
  ok(a.rules === undefined && a.P.A.board.slice(0, 2) === 'w_', 'no rules: the first engine'); eq(b.rules, 2, 'rules 2');
  same(EG.FIRST.newGame({gid:'swit1', n:4}), a, 'the first engine is untouched'); same(EG.newGame({gid:'swit1', n:4, rules:1}), a, 'rules 1 is the first engine');
  eq(EG.resOf(a).join(''), 'WCSGP', 'five kinds'); eq(EG.resOf(b).join(''), ALL, 'seven kinds'); eq(EG.boardName('v_pyr_m'), 'The Pyramids', 'board name'); eq(EG.boardName('w_pyr'), 'The Pyramids', 'board name, first rules');
  eq(EG.open(a), false, 'open'); eq(EG.open(b), false, 'a draft is not open'); eq(EG.open(null), false, 'open(null)');
  const p = copy(a); p.phase = 'pending'; p.pending = [{k:'library', who:'A', opts:[]}]; eq(EG.open(p), false, 'the Library is secret'); p.pending = [{k:'maus', who:'A'}]; eq(EG.open(p), true, 'the discard pile is open');
  ok(EG.CARDS.quarry && EG.CARDS.f_stone && !E.CARDS.f_stone, 'all cards by id'); ok(EG.BOARDS.v_lig_s && EG.BOARDS.w_lig, 'all boards by id');
  eq(EG.priceOf(a, 'A', 'L', 'W'), 2, 'priceOf, first rules'); eq(EG.quoteFor(a, 'A', 's', 0) !== undefined, true, 'quoteFor, first rules');
}

// =============== 6. Balance report (all computer players) ===============
// Win share: wins divided by the wins a seat would have by chance (1/n each game). 1.00 is fair. Few games in the quick run, so only the full run judges it.
section('balance');
{
  const share = o => o.w / o.f, list = (M, min) => Object.keys(M).filter(k => M[k].n >= (min || 1)).sort((a, b) => share(M[b]) - share(M[a])).map(k => k.replace(/^[a-z]_/, '') + ' ' + share(M[k]).toFixed(2)).join('  ');
  const TOPS = ['mil', 'won', 'civ', 'com', 'gld', 'sci'], pool = {};
  const report = (x, games, side) => {
    const M = {board:{}, lean:{}, top:{}, ntb:{}, gld:{}, aly:{}, work:{}}, add = (k, id, n, w) => { const o = M[k][id] = M[k][id] || {n:0, w:0, f:0}; o.n++; o.w += w; o.f += 1 / n; }, wins = [], line = [];
    for (const n of [3, 4, 5, 6, 7]){
      const bots = {}; EG.seatsOf(n).forEach(s => bots[s] = 1); let win = 0, all = 0, lo = 1e9, hi = 0, up = 0, done = 0, tried = 0;
      for (let g = 0; g < games; g++){
        const S = EG.newGame({gid:'bal' + x + (side || '') + n + g, n, bots, rules:2, x, side:side || 'r'}), top = S.score[S.winner.who[0]].total; win += top; lo = Math.min(lo, top); hi = Math.max(hi, top);
        for (const w of S.works){ tried++; if (w.done) done++; }
        for (const s of S.seats){
          const sc = S.score[s], p = S.P[s], w = S.winner.who.includes(s) ? 1 / S.winner.who.length : 0; all += sc.total; up += p.stages;
          add('board', p.board, n, w); add('lean', S.style[s], n, w); let t = 'civ'; for (const k of TOPS) if (sc[k] > sc[t]) t = k; add('top', t, n, w);
          for (const c of p.ntb) add('ntb', c, n, w); for (const c of p.works) add('work', c, n, w); for (const c of p.cards) if (M[D[c].t]) add(D[c].t, c, n, w);
        }
      }
      wins.push(win / games); line.push(n + ': ' + (win / games).toFixed(1) + ' (' + lo + ' to ' + hi + '), table ' + (all / games / n).toFixed(1) + ', stages ' + (up / games / n).toFixed(1) + (tried ? ', Works ' + Math.round(100 * done / tried) + '%' : ''));
    }
    console.log('  x=' + x + (side ? ' side ' + side : '') + ', ' + games + ' games a size. Winning score by players  ' + line.join('  |  '));
    console.log('    boards   ' + list(M.board)); console.log('    leaning  ' + list(M.lean) + '    most points from  ' + list(M.top)); console.log('    guilds   ' + list(M.gld));
    if (x & 1) console.log('    notables ' + list(M.ntb, 8)); if (x & 2) console.log('    alleys   ' + list(M.aly, 8)); if (x & 4) console.log('    Works    ' + list(M.work, 8));
    return {M, wins};
  };
  const a = report(0, QUICK ? 24 : 300), b = report(7, QUICK ? 8 : 120);
  for (const v of a.wins) ok(v > 50 && v < 70, 'winning scores around 50 to 70: ' + v.toFixed(1));
  if (!QUICK){
    for (const x of [1, 2, 4]) report(x, 60);
    for (const k in EG2.BOARDS){ const v = share(a.M.board[k]); ok(v > 0.5 && v < 1.6, 'win share of ' + k + ': ' + v.toFixed(2)); }
    for (const k in b.M.lean) for (const r of [a, b]) ok(share(r.M.lean[k]) > 0.7 && share(r.M.lean[k]) < 1.35, 'win share of the ' + k + ' leaning');
  }
  // Everybody plays the hints: how many of the notables a player keeps are hired sooner or later (one of the four is never used)
  const H = {}; for (let g = 0; g < (QUICK ? 10 : 200); g++){
    let S = EG.newGame({gid:'hire' + g, n:3 + g % 5, rules:2, x:1}); while (S.phase === 'draft'){ const s = EG.waiting(S)[0]; S = EG.apply(S, s, EG.botMove(S, s)); }
    for (const s of S.seats) for (const c of S.P[s].hold) (H[c] = H[c] || [0, 0])[1]++;
    while (S.phase !== 'over'){ const s = EG.waiting(S)[0]; S = EG.apply(S, s, EG.botMove(S, s)); }
    for (const s of S.seats) for (const c of S.P[s].ntb) H[c][0]++;
  }
  const rate = k => H[k] ? H[k][0] / H[k][1] : 0; console.log('  hired of kept, following the hints: ' + EG2.NTB.slice().sort((p, q) => rate(q) - rate(p)).map(k => k.slice(2) + ' ' + Math.round(100 * rate(k)) + '%').join('  '));
  if (!QUICK) for (const k of EG2.NTB) ok(rate(k) > 0.05 && rate(k) < 0.98, 'the hints neither always nor never hire ' + k + ': ' + rate(k).toFixed(2));
}
section('done');
console.log(checks + ' checks, ' + fails + ' failures');
console.log(fails ? 'FULL TESTS FAILED (' + fails + ')' : 'FULL TESTS PASSED');
