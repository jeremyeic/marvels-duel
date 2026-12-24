// Stress test of the Grand table's sync (src/grand.net.js) on simulated devices in fake time. The devices, the relay and the
// app's nearby layer come from ../games-ios/tests/sync_fuzz.js, which runs the real NET, NEAR and SYNC code; here the
// Grand table's own code runs on top of them. Three people and a computer player, some with a second device open for the same
// seat, and a table device: random picks, often two for one seat at once, lost connections, apps closed and reopened,
// "Resend everything" and switches between online and nearby. At the end everyone is connected again, and every
// device must have the same picks and state, with nothing left to send, and every pick must stand on the state it was made on.
// Run by tests/run_grand_sync.py, which puts the pieces together: FUZZ_RUNS and FUZZ_SEED come from there.
const makeGrand = new Function('env', `
  const {NET, NEAR, SYNC, setTimeout, clearTimeout, setInterval, Date, Math, P, E, EG, games, queueMicrotask, crypto, name} = env, self = {crypto};
  let G = null, S = null, myName = name;
  const ui = {home:false, gUsed:{}, quietUntil:0, quietCap:0, toastQ:[]}, prefs = {}, LOOK = {}, location = {origin:'', pathname:''}, ROM = ['', 'I', 'II', 'III'], navigator = {};
  const quiet = () => Date.now() < ui.quietUntil, esc = String, LS = {set(){ env.save(); }, get:(k, d) => d}, SND = {started:false, available:() => false}, ALERT = {push(){}}, sleep = () => {};
  const toastNow = t => env.toasts.push(t), render = () => {}, renderLayer = () => {}, saveStore = () => env.save(), summarize = () => {}, $ = () => null, myAlert = () => null, goHome = () => {}, oneRematch = () => {}, tableFollows = () => false, saveName = () => {};
  const canUndo = () => false;
  function openGame(gid){ gOpenGame(gid); }
  function makeGame(o){ return Object.assign({names:{}, moves:[], role:'local', net:{internet:false, sound:false}, warn:null}, o); }
  function gSetState(N, local, back){ S = N; saveStore(); }
  ${GRAND_NET}
  ${TABLE_MAY}
  function onText(text, via, time){ gNote(text); if(SYNC.line(text)) return; gRoute(text, via, time); }
  NET.onText = onText;
  SYNC.setup({games:() => games, cur:() => G, base:() => false, moves:(g) => gAllMoves(g, gLog(g).ok), full:g => gFullSync(g), ask:g => 'R' + g.gid + gNonce(),
    connect:g => { ui.quietUntil = Date.now() + 4000; ui.quietCap = Date.now() + 6000; NET.connect(g.gid); NET.publish(g.gid, gOpenLines(g)); },
    renew:g => { g.sentA = null; }, busy:() => quiet(), save:() => env.save(), refresh(){}, toast(){}});
  return {get G(){ return G; }, get S(){ return S; }, ui, gAct, gMine, openGame, gPickSeat, gStartTable, tableMay, gUnsent, gLog, gJoinRecord, gTag};`);

let W = null;
const NAMES = {A:'Ann', B:'Bo', C:'Cy', D:'Ilka'}, GID = 'abcde';
let OPT = {};                                                 // the rules and add-ons of this run's table
const table0 = () => Object.assign({gid:GID, kind:'g', role:'join', started:true, n:4, hostTag:'0', hostName:'Ann', roster:{A:{t:'0',n:'Ann'}, B:{t:'1',n:'Bo'}, C:{t:'2',n:'Cy'}, D:{bot:1,n:'Ilka'}},
  names:Object.assign({}, NAMES), bots:{D:1}, moves:{}, chk:{}, mySeat:null, net:{internet:true, sound:false}}, OPT);
function toy(d, w){
  const {NET, NEAR, SYNC} = d, games = {[GID]: d.g};
  d.save = () => { d.ls.g = JSON.stringify(games[GID]); };
  const at = (f, ms) => W.at(ms, f, d), T = () => w.T();
  d.toasts = d.toasts || [];
  d.m = makeGrand({NET, NEAR, SYNC, E, EG, games, name:d.me || d.name, save:d.save, toasts:d.toasts, P:P0,
    setTimeout:(f, ms) => at(f, ms), clearTimeout:e => { if (e) e.off = true; }, setInterval:(f, ms) => { const go = () => { f(); at(go, ms); }; at(go, ms); },
    Date:{now:T}, Math:Object.assign(Object.create(Math), {random:W.rnd, floor:Math.floor, min:Math.min, max:Math.max}), queueMicrotask:f => at(f, 0),
    crypto:{getRandomValues:a => { for (let i = 0; i < a.length; i++) a[i] = W.ri(0, 255); return a; }}});
  d.open = () => d.m.openGame(GID);
  d.rec = () => games[GID];
  d.act = rnd => { const {m} = d, G = m.G, S = m.S;
    if (G && G.gLook && G.started && d.wants) return m.gPickSeat(d.wants);
    if (!G || !S || S.phase === 'over') return;
    const w = EG.waiting(S), s = G.table ? (S.phase === 'pending' ? S.pending[0].who : null) : G.mySeat; if (!s || !w.includes(s) || !m.gMine(s)) return;
    const L = EG.legal(S, s).filter(x => !G.table || G.rules === 2 || m.tableMay(x)); if (!L.length) return;
    const b = L.filter(x => x.act !== 's'), mv = (b.length && rnd() < 0.8 ? b : L)[Math.floor(rnd() * (b.length && rnd() < 0.8 ? b : L).length)] || L[0];
    const k = (G.moves[s] || []).length, h = EG.stateHash(S); d.madeOn = d.madeOn || new Set(); m.gAct(mv, s);
    d.madeOn.add(s + k + G.moves[s][k] + h); d.made = (d.made || 0) + 1; if (G.table) stats.table++; };
}
const stats = {picks:0, made:0, switches:0, table:0, toasts:0, over:0};
let bad = 0;
for (let run = 0; run < FUZZ_RUNS && bad < 5; run++){
  const seed = FUZZ_SEED + run, kind = (seed >> 1) % 4;          // 0: a device a seat; 1: + the table device; 2: + second devices for two seats; 3: starts in the lobby
  OPT = EG2.newGame && seed % 2 ? {rules:2, x:(seed >> 1) % 8, side:'rsm'[seed % 3]} : {};
  W = World(seed, {}); const start = W.rnd() < 0.5 ? 'o' : 'n', devs = W.devs;
  const mk = (name, rec, o) => { const d = W.Device(name, [], !!(rec.table)); Object.assign(d, o || {}); d.g0 = () => JSON.parse(JSON.stringify(rec));
    if (start === 'n'){ d.ls['near.gids'] = JSON.stringify([GID]); if (name === 'A') d.ls['near.hosts'] = JSON.stringify([GID]); } devs.push(d); return d; };
  if (kind < 3){
    mk('A', Object.assign(table0(), {role:'host', mySeat:'A', hostSeat:'A', tag:'0', me:'Ann'})); mk('B', Object.assign(table0(), {mySeat:'B', tag:'1', me:'Bo'})); mk('C', Object.assign(table0(), {mySeat:'C', tag:'2', me:'Cy'}));
    if (kind) mk('T', Object.assign(table0(), {table:true}));
    if (kind === 2){ mk('B2', Object.assign(table0(), {mySeat:'B', tag:'1', me:'Bo'})); mk('A2', Object.assign(table0(), {role:'host', mySeat:'A', hostSeat:'A', tag:'0', me:'Ann'})); }
    devs.forEach(d => d.start());
  } else {                                                // the lobby: A hosts, the others come one after the other, the table before anyone
    const join = {gid:GID, role:'join', net:{internet:true, sound:false}, names:{}, moves:[], mySeat:null, warn:null};
    mk('A', Object.assign({gid:GID, kind:'g', role:'host', hostSeat:'A', mySeat:'A', tag:'0', me:'Ann', hostTag:'0', hostName:'Ann', started:false, n:null, roster:{A:{t:'0',n:'Ann'}, D:{bot:1,n:'Ilka'}}, names:{A:'Ann'}, bots:{}, moves:{}, chk:{}, net:{internet:true, sound:false}}, OPT));
    mk('T', Object.assign({table:true}, join)); mk('B', join, {me:'Bo'}); mk('C', join, {me:'Cy'});
    devs[0].start(); W.relink(); W.step(W.T + 3000);
    for (const d of devs.slice(1)){ d.start(); W.relink(); W.step(W.T + W.ri(0, 5000)); }
    W.step(W.T + 30000);
    if (Object.keys(devs[0].rec().roster).length !== 4){ bad++; print(`seed ${seed}: the lobby has ${JSON.stringify(devs[0].rec().roster)}`); continue; }
    if (devs[1].rec().mySeat || !devs[1].rec().table){ bad++; print(`seed ${seed}: the table device has a seat`); continue; }
    devs[0].m.gStartTable(); W.step(W.T + 3000);
    mk('B2', join, {me:'Bo2', wants:'BCD'[W.ri(0, 2)]}); devs[4].start();
    W.step(W.T + 3000); devs[4].wants = devs.find(d => d.name === 'B').rec().mySeat;
  }
  W.relink();
  const rough = W.rnd() < 0.7, switchy = W.rnd() < 0.6, fast = W.rnd() < 0.5;
  for (let k = 0; k < 220; k++){
    W.step(W.T + W.ri(5, W.rnd() < 0.1 ? 6000 : fast ? 120 : 900));
    const d = devs[W.ri(0, devs.length - 1)], x = W.rnd();
    if (x < 0.12) { for (const o of devs) if (o.alive) o.act(W.rnd); }                    // everyone at the same instant
    else if (x < 0.86) { if (d.alive) d.act(W.rnd); }
    else if (rough && x < 0.89) { d.internet = !d.internet; if (!d.internet && d.ws && d.alive) d.ws.fail(); else if (d.internet && d.alive) d.wake(); }
    else if (rough && x < 0.92) { d.inRange = !d.inRange; W.relink(); }
    else if (rough && x < 0.955) { if (d.alive) d.stop(); else d.start(); W.relink(); }
    else if (switchy && x > 0.98 && d.alive) { stats.switches++; const g = d.rec(); d.SYNC.go(g, W.rnd() < 0.7 ? (d.SYNC.mode(g) === 'n' ? 'o' : 'n') : d.SYNC.mode(g)); }
  }
  // everyone back and connected (as in sync_fuzz.js: people whose devices ended up apart tap what the banner offers)
  devs.forEach(d => { d.internet = true; d.inRange = true; if (!d.alive) d.start(); else d.wake(); }); W.relink();
  const vm = d => d.SYNC.mode(d.rec()) + d.SYNC.ver(d.rec());
  for (let k = 0; k < 6; k++){ W.step(W.T + 40000); if (new Set(devs.map(vm)).size > 1){ const top = devs.slice().sort((a, b) => a.SYNC.ver(a.rec()) < b.SYNC.ver(b.rec()) ? 1 : -1)[0]; for (const d of devs) if (d.SYNC.mode(d.rec()) !== top.SYNC.mode(top.rec())) d.SYNC.go(d.rec(), top.SYNC.mode(top.rec())); } }
  for (let k = 0; k < 3; k++){ const d = devs.find(d => d.SYNC.mode(d.rec()) === 'n' && !d.NEAR.hosting && d.NET.status !== 'online'); if (!d) break; d.SYNC.go(d.rec(), 'n'); W.step(W.T + 40000); }
  W.step(W.T + 90000);
  devs.forEach(d => { if (d.rec().gLook) d.act(W.rnd); }); W.step(W.T + 5000);      // someone who hasn't answered "Which player are you?" yet
  const list = d => JSON.stringify(EG.SEATS.map(s => ((d.rec().moves || {})[s] || []).join('.'))), why = [], g0 = devs[0].rec();
  if (new Set(devs.map(list)).size > 1) why.push('different picks');
  if (new Set(devs.map(d => d.m.S && EG.stateHash(d.m.S) + JSON.stringify(d.m.S.picks))).size > 1) why.push('different states');
  if (devs.some(d => d.m.gUnsent(d.rec()))) why.push('unsent: ' + devs.map(d => d.m.gUnsent(d.rec())));
  if (new Set(devs.map(vm)).size > 1) why.push('different modes');
  if (devs.some(d => d.errs.length)) why.push('errors: ' + devs.flatMap(d => d.errs).slice(0, 2));
  if (devs.some(d => JSON.stringify([d.rec().rules, d.rec().x, d.rec().side]) !== JSON.stringify([OPT.rules, OPT.x, OPT.side]))) why.push('different rules');
  if (devs.some(d => d.rec().warn)) why.push('warnings: ' + devs.map(d => d.rec().warn));
  // from the start, on an engine of its own: every pick was made by someone on this very state
  let S = EG.newGame(Object.assign({gid:GID, n:g0.n, names:g0.names, bots:g0.bots}, OPT)), used = {}, n = 0;
  for (let go = true; go;){ go = false; for (const s of EG.waiting(S)){ const k = used[s] || 0, c = ((g0.moves || {})[s] || [])[k]; if (c === undefined) continue; const h = EG.stateHash(S);
    if (!devs.some(d => d.madeOn && d.madeOn.has(s + k + c + h))) why.push(`${s}’s pick ${k + 1} was made on another state`); S = EG.apply(S, s, EG.decode(S, s, c)); used[s] = k + 1; n++; go = true; break; } }
  if (devs[0].m.S && EG.stateHash(S) !== EG.stateHash(devs[0].m.S)) why.push('the state isn’t what the picks give');
  const made = devs.reduce((a, d) => a + (d.made || 0), 0); if (kind < 2 && made !== n && !stats.table) why.push(`a pick was lost: ${made} made, ${n} in the game`);
  stats.picks += n; stats.made += made; stats.toasts += devs.reduce((a, d) => a + d.toasts.filter(t => t === 'Already chosen').length, 0); stats.over += S.phase === 'over' ? 1 : 0;
  if (why.length){ bad++; print(`seed ${seed} (kind ${kind}, starts ${start}): ${why.slice(0, 5).join('; ')}\n   ` + devs.map(d => `${d.name} ${vm(d)} ${d.NET.status} ${list(d)} settled ${d.SYNC.settled(d.rec())} on screen ${d.m.S && [EG.stateHash(d.m.S), d.m.S.age, d.m.S.round, JSON.stringify(d.m.S.picks), JSON.stringify(d.m.ui.gUsed)]} ${JSON.stringify([d.rec().n, d.rec().bots, d.rec().names])}`).join('\n   ')); }
}
print(bad ? 'GRAND SYNC FAILED' : `GRAND SYNC PASSED: ${FUZZ_RUNS} tables, ${stats.picks} picks in the games, ${stats.made} made (${stats.table} on the table device), ${stats.toasts} gave way with a notice, ${stats.switches} switches, ${stats.over} finished`);
