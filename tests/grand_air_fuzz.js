// The Grand table by sound, in fake time: four phones in one room run the game's own SND and gSnd code. The room is the one of
// tests/e2e.py (grand_sound_air): a chirp lasts as long as a real ultrasonic one, two at once garble each other, a phone
// hears one only if its microphone was open all through it, and a listening phone notices that the air is busy a moment
// late. In real time that moment grows with the load on the Mac, and the e2e test fails on a busy one; here it is fixed.
// Three phones that heard the invite together ask for seats, the table starts, and two rounds are played.
// Run by tests/run_grand_sync.py air [games]
const makeAir = new Function('env', co.fix(`
  const {E, EG, P, games, Date, Math, setTimeout, clearTimeout, setInterval, queueMicrotask, sleep, Promise, __co, window, localStorage, Audio, navigator, crypto, name} = env, self = {crypto};
  let G = null, S = null, myName = name;
  const ui = {home:false, gUsed:{}, quietUntil:0, quietCap:0, toastQ:[], joining:null, sheet:null}, prefs = {}, LOOK = {}, location = {origin:'', pathname:''}, ROM = ['', 'I', 'II', 'III'];
  const quiet = () => Date.now() < ui.quietUntil, esc = String, LS = {set(){}, get:(k, d) => d}, ALERT = {push(){}}, document = undefined;
  const toastNow = () => {}, render = () => {}, renderLayer = () => {}, saveStore = () => {}, summarize = () => {}, $ = () => null, myAlert = () => null, goHome = () => {}, oneRematch = () => {}, tableFollows = () => false, saveName = () => {}, canUndo = () => false;
  const NEAR = {has:() => false, here:() => false, mark(){}, unmark(){}, on:false, awake(){}};
  const NET = {publish:() => env.online(), connect:() => env.online(), disconnect(){}, history:() => Promise.resolve(null), here:() => false, status:'off', pending:0, gid:''};
  function openGame(gid){ gOpenGame(gid); }
  function makeGame(o){ return Object.assign({moves:[], role:'local', net:{internet:false, sound:false}, warn:null}, o, {gid:o.gid || P.newGid()}); }
  function gSetState(N, local, back){ S = N; }
  ${SND_SRC}
  ${SYNC_SRC}
  ${GRAND_NET}
  ${TABLE_MAY}
  function onText(text, via, time){ gNote(text); if(SYNC.line(text)) return; gRoute(text, via, time); }
  SYNC.setup({games:() => games, cur:() => G, base:() => false, moves:g => gAllMoves(g, gLog(g).ok), full:g => gFullSync(g), ask:g => 'R' + g.gid + gNonce(), connect(){}, renew(){}, busy:() => quiet(), save(){}, refresh(){}, toast(){}});
  SND.onText = onText;
  return {get G(){ return G; }, get S(){ return S; }, gAct, start:gStartTable, joinSound(){ SND.start(); ui.joining = {any:true}; }, hostSound(){ SND.start(); gHost('sound'); }, chirp(){ gSend(G, gHello(G, true), 'lobby'); }};`));
function room(seed, late){
  let r = (seed * 2654435761 + 12345) >>> 0; const rnd = () => { r ^= r << 13; r >>>= 0; r ^= r >>> 17; r ^= r << 5; r >>>= 0; return r / 4294967296; };
  let T = 1e12, seq = 0, online = 0; const q = [], txs = [], devs = [], log = [];
  const at = (ms, f) => { const e = {t: T + Math.max(0, ms || 0) + rnd() * late.timer, n: seq++, f}; q.push(e); return e; };
  const step = until => { for (;;){ let b = -1; for (let i = 0; i < q.length; i++) if (q[i].t <= until && (b < 0 || q[i].t < q[b].t || (q[i].t === q[b].t && q[i].n < q[b].n))) b = i; if (b < 0) break; const e = q.splice(b, 1)[0]; T = Math.max(T, e.t); if (!e.off) e.f(); } T = until; };
  const M = {}; for (const k of Object.getOwnPropertyNames(Math)) M[k] = Math[k]; M.random = rnd;
  const phone = name => {
    const d = {id: devs.length, mics: []}, P1 = MiniPromise(null, at); let H = null;
    d.open = (s, e) => { let on = false; for (const [t, x] of d.mics){ if (t <= s) on = x; else if (t <= e && !x) return false; } return on; };
    d.hear = t => H && H.hear(t);
    const AIR = {attach(h){ H = h; const poll = () => { if (txs.some(t => t.s <= T && T < t.e && t.src !== d.id)) at(late.busy * (0.5 + rnd()), () => h.busy()); at(50, poll); }; poll(); }, mic(on){ d.mics.push([T, on]); },
      tx(text){ const lead = 250 + rnd() * 150, dur = 600 + 55 * text.length, t = {src: d.id, s: T + lead, e: T + lead + dur}; txs.push(t);
        at(lead + dur + 50 + rnd() * 100, () => { const hit = txs.some(o => o !== t && o.s < t.e && o.e > t.s), to = hit ? [] : devs.filter(o => o !== d && o.open(t.s, t.e)); log.push({text, ok: !hit && to.length > 0}); to.forEach(o => o.hear(text)); });
        return new P1(res => at(lead + dur, res)); }};
    d.m = makeAir({E, EG, P: P0, name, games: {}, Date: {now: () => T}, Math: M, setTimeout: (f, ms) => at(ms, f), clearTimeout: e => { if (e) e.off = true; }, setInterval: (f, ms) => { const go = () => { f(); at(ms, go); }; at(ms, go); },
      queueMicrotask: f => { at(0, f).t = T; }, sleep: ms => new P1(res => at(ms, res)), Promise: P1, __co: co(P1), window: {__AIR: AIR}, localStorage: {getItem: () => null, setItem(){}}, Audio: class {}, navigator: {}, online: () => { online++; },
      crypto: {getRandomValues: a => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(rnd() * 256); return a; }}});
    devs.push(d); return d;
  };
  const until = (ms, f, each) => { const t0 = T; while (T - t0 < ms){ step(T + 100); if (each) each(); if (f()) return (T - t0) / 1000; } return null; };
  const guests = ['Bo', 'Cy', 'Di'].map(phone); guests.forEach(d => d.m.joinSound()); step(T + 1500);
  const H = phone('Ann'), o = {}; H.m.hostSound(); step(T + 300); H.m.chirp();
  o.seated = until(150000, () => guests.every(d => d.m.G && d.m.G.mySeat)); const n0 = log.length; if (o.seated === null) return o;
  until(30000, () => Object.keys(H.m.G.roster).length === 4); H.m.start(); o.start = until(120000, () => devs.every(d => d.m.S && d.m.G.started)); if (o.start === null) return o;
  const n1 = log.length, think = {};
  o.play = until(300000, () => devs.every(d => d.m.S.round > 2) && new Set(devs.map(d => EG.stateHash(d.m.S))).size === 1, () => { for (const d of devs){ const S = d.m.S, s = d.m.G.mySeat;      // each player takes 0-5 s to choose
    if (!EG.waiting(S).includes(s)) delete think[d.id]; else if (!(d.id in think)) think[d.id] = T + rnd() * 5000; else if (T >= think[d.id]){ delete think[d.id]; const L = EG.legal(S, s), m = Object.assign({}, L[Math.floor(rnd() * L.length)]); delete m.q; d.m.gAct(m, s); } } });
  const played = log.slice(n1); o.chirps = played.length; o.hits = played.filter(l => !l.ok).length;
  o.why = [online ? 'something went online' : '', log.some(l => /(^|\n)[BTA]/.test(l.text)) ? 'a line that is only for the log was chirped' : '', log.some(l => l.text.length > 120) ? 'a chirp is too long' : '', devs.map(d => d.m.G.warn).filter(Boolean)[0] || ''].filter(Boolean).join('; ');
  return o;
}
const R = []; for (let s = 1; s <= FUZZ_RUNS; s++) R.push(room(s, {busy: 60, timer: 25}));
const sum = f => R.reduce((a, x) => a + (f(x) || 0), 0), fast = sum(x => x.seated !== null && x.seated <= 120), full = sum(x => x.play !== null && x.play !== undefined), hits = sum(x => x.hits) / sum(x => x.chirps), why = R.map(x => x.why).filter(Boolean);
print(`${FUZZ_RUNS} tables by sound: everyone seated within 2 minutes at ${fast}, two rounds played in step at ${full}, ${(100 * hits).toFixed(0)}% of the chirps in play lost${why.length ? '; ' + why[0] : ''}`);
print(fast >= FUZZ_RUNS * 0.97 && full >= FUZZ_RUNS * 0.97 && hits <= 1 / 3 && !why.length ? 'GRAND AIR PASSED' : 'GRAND AIR FAILED');
