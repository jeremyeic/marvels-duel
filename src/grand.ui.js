// ===== GRAND TABLE: screens and one-phone play =====
// Pasted inside the duel's UI block by build.py, so the duel's helpers ($, esc, ic, coinIc, vpIc, CARDS, prefs, ui, …) are in
// scope. Everything of ours starts with gt (functions, state, data-act names, sheet kinds); CSS classes start with gx-.
// Rules engine: EG (src/grand.engine.js). Records, lobby and network: src/grand.net.js (gAct, gMine, gCanChange, gRematch, …).

const gtui = {gid:null, vs:null, wars:[], recap:null, recapT:0, recapShown:false, overSeen:false, peek:false, csel:null, setup:null, fxV:'', confV:'', cntV:''};

// ---------- look: extra CSS and icons (added once) ----------
document.head.insertAdjacentHTML('beforeend', `<style id="gx-css">
.gx-pass{display:flex;align-items:center;gap:6px;font-size:14px;color:var(--dim);margin:8px 2px 4px;line-height:1.25}
.gx-pass b{color:var(--ink)}.gx-pass .ic{width:18px;height:18px;color:var(--gold2)}.gx-pass .ic.flip{transform:scaleX(-1)}
.gx-pass span{flex:1}
.gx-link{min-height:40px;padding:0 4px;font-size:13px;color:var(--gold2);text-decoration:underline;white-space:nowrap;flex:none}
.gx-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:12px 6px;margin:10px 0 10px}
.gx-chip{position:relative;display:block;width:100%;text-align:left;border-radius:12px;padding:9px 7px 7px;min-height:68px;background:linear-gradient(180deg,rgba(255,255,255,.1),rgba(255,255,255,.03));box-shadow:inset 0 0 0 1px var(--line);font-size:13px;line-height:1.15;color:var(--ink);font-variant-numeric:lining-nums tabular-nums}
.gx-chip.me{background:linear-gradient(180deg,rgba(229,180,79,.3),rgba(229,180,79,.08));box-shadow:inset 0 0 0 2px var(--gold),0 0 14px rgba(229,180,79,.2)}
.gx-chip.nb{box-shadow:inset 0 0 0 1.5px rgba(216,101,63,.9)}
.gx-chip.out{opacity:.55}
.gx-chip .n{display:block;font:700 13px Cinzel,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:18px}
.gx-chip .n .ic{width:13px;height:13px;margin-right:3px;opacity:.8;vertical-align:-.1em}
.gx-chip .st{position:absolute;right:5px;top:7px;min-width:17px;height:17px;border-radius:9px;display:grid;place-items:center;font-size:11px;font-weight:800;line-height:1}
.gx-chip .st.ok{background:#23754a;color:#fff}
.gx-chip .st.wait{display:flex;gap:2px;padding:0 3px}.gx-chip .st.wait i{width:4px;height:4px;border-radius:50%;background:var(--gold2);animation:gxdot 1.2s ease-in-out infinite}
.gx-chip .st.wait i:nth-child(2){animation-delay:.2s}.gx-chip .st.wait i:nth-child(3){animation-delay:.4s}
.gx-chip .st.ch{background:var(--gold);color:#3d2a06;padding:0 5px;font-size:10px;animation:pip 1.6s ease-in-out infinite}
@keyframes gxdot{50%{opacity:.2;transform:translateY(-2px)}}
.gx-chip .v{display:flex;align-items:center;gap:5px;margin-top:5px;font-weight:800}
.gx-chip .v .vp{font-size:1em;width:1.75em;height:1.75em}.gx-chip .v .coin{font-size:.95em}
.gx-chip .w{display:flex;align-items:center;gap:3px;margin-top:4px;font-weight:800;font-size:14px}
.gx-chip .w .ic{width:15px;height:15px}
.gx-chip .pp{font-size:11px;letter-spacing:1px;color:var(--gold2);font-weight:400;margin-left:5px}
.gx-chip .nbt{position:absolute;left:7px;top:-8px;font:800 10px "Alegreya Sans";text-transform:uppercase;letter-spacing:.05em;background:#a8401c;color:#fff;border-radius:6px;padding:0 5px;line-height:14px}
.gx-chip .nbt.you{background:var(--gold);color:#3d2a06}
.gx-hand{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:6px 0 12px;--cw:calc((min(100vw,600px) - 44px)/4)}
.gx-hand .card{position:relative;display:block;width:100%;height:auto;aspect-ratio:1/1.38;padding:0;text-align:center;cursor:pointer;left:auto;top:auto}
.gx-hand .card:active{transform:scale(.97)}
.gx-hand .card.pk{box-shadow:0 0 0 3px var(--gold2),0 0 18px rgba(247,217,138,.8);transform:translateY(-3px)}
.gx-hand .card.dim{opacity:.5}
.gx-hand .card.sug{box-shadow:0 0 0 2px #fff8e6,0 0 12px rgba(255,248,230,.6),0 3px 8px rgba(0,0,0,.3)}
.tag.own{background:#5b5146;color:#fff}
.gx-rib{position:absolute;left:0;right:0;top:38%;font:800 11px "Alegreya Sans";background:rgba(43,32,20,.9);color:var(--gold2);padding:2px 0;letter-spacing:.04em;text-transform:uppercase}
.gx-sec{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:12px 2px 4px}
.gx-sec h2{margin:0;font-size:20px;color:var(--gold2)}.gx-sec .mini{font-size:13px;color:var(--dim);flex:1}
.gx-sec button{font-size:13px;color:var(--gold2);text-decoration:underline;min-height:40px;white-space:nowrap}
.gx-board{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:7px}
.gx-board .wmini{min-height:58px;cursor:pointer;text-align:left;width:100%;color:var(--ink)}
.gx-board .wmini .wc{align-items:center}
.gx-board .wmini.built{color:#2b1d05}
.gx-board .wmini.nx{box-shadow:inset 0 0 0 2px var(--gold2)}
.gx-bh{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:13px;color:var(--dim)}
.gx-bh b{font:700 14px Cinzel,serif;color:var(--gold2)}
.gx-trade{border-radius:var(--r);padding:8px 10px;margin:6px 0;background:rgba(0,0,0,.18);box-shadow:inset 0 0 0 1px var(--line)}
.gx-trade h3{margin:0;font-size:15px;color:var(--gold2)}
.gx-nbs{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}
.gx-nb{display:block;width:100%;text-align:left;border-radius:10px;padding:6px 8px;min-height:54px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(216,101,63,.6);color:var(--ink);font-size:14px}
.gx-nb b{display:block;font:700 13px Cinzel,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx-nb .mk{display:flex;flex-wrap:wrap;gap:2px 6px;margin-top:3px}
.gx-nb .none{color:var(--dim);font-size:13px}
.gx-price{display:flex;flex-wrap:wrap;align-items:center;gap:3px 8px;font-size:14px}
.gx-price .lbl{color:var(--dim);font-size:13px}
.gx-price .res.one{background:rgba(47,143,91,.45);border-radius:6px;padding:0 4px}
.gx-wait{display:flex;gap:10px;align-items:center;margin:8px 0;padding:10px 12px;border-radius:var(--r);background:var(--paper);color:var(--pink);box-shadow:inset 0 0 0 2px var(--gold),0 4px 14px rgba(0,0,0,.25);font-size:15px;line-height:1.35}
.gx-wait>div{flex:1}.gx-wait .sub{font-size:13px}
.gx-chg{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
.gx-gate{position:fixed;inset:0;z-index:75;background:radial-gradient(circle at 50% 40%,var(--bg),var(--deep));overflow-y:auto;display:flex;padding:calc(60px + env(safe-area-inset-top)) 14px calc(20px + env(safe-area-inset-bottom))}
.gx-gate .gx-rc ~ .gx-owl{width:64px!important;height:64px!important}
@media (max-height:640px){.gx-gate .gx-rc ~ .gx-owl{display:none}}
.gx-gate>div{margin:auto;width:min(520px,100%);text-align:center}
.gx-gate h2{font-size:30px;color:var(--gold2);margin:8px 0}
.gx-gate .btn{margin:14px auto 0;min-width:230px}
.gx-gate .pill.ghost{color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line);background:transparent}
.gx-gate .gx-gmenu{position:fixed;left:10px;top:calc(10px + env(safe-area-inset-top))}
.recap.gx-rc{max-height:60vh}
.gx-rc.ingate{max-height:none}
.gx-rr{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;padding:6px 0;border-top:1px solid #e6d5b0}
.gx-rr:first-of-type{border-top:0}
.gx-rr .rname{flex:0 0 74px;margin:0;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx-rr .rchips{flex:1}
.gx-rr .rc{font-size:13px;padding:2px 8px}
.scrim.gx-hi{z-index:78}.gx-hi ~ .toast{z-index:79}
.scrim.gx-opq{background:radial-gradient(circle at 50% 40%,var(--bg),var(--deep))}
.gx-war .sheet{text-align:left}
.gx-swords{display:flex;justify-content:center;margin:-2px 0 2px}
.gx-swords .ic{width:56px;height:56px;animation:gxclash .9s cubic-bezier(.3,1.6,.5,1) both}
@keyframes gxclash{0%{transform:scale(.2) rotate(-40deg);opacity:0}60%{transform:scale(1.15) rotate(8deg);opacity:1}100%{transform:none}}
.gx-wr{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:center;padding:7px 0;border-top:1px solid #e6d5b0;animation:gxslide .45s ease-out both}
@keyframes gxslide{from{transform:translateX(-18px);opacity:0}}
.gx-wr b{font:700 15px Cinzel,serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx-wr .shn{display:inline-flex;align-items:center;gap:2px;font-weight:800;font-size:14px;color:var(--pdim);margin-left:6px;font-family:"Alegreya Sans"}
.gx-wr .rchips{grid-column:1/-1}
.gx-wr .tot{font-weight:800;font-size:16px;min-width:38px;text-align:right}
.gx-wr .tot.up{color:#1e6b3a}.gx-wr .tot.dn{color:#a3301b}
table.gx-sc{width:100%;border-collapse:collapse;font-size:14px;margin-top:8px;table-layout:fixed}
table.gx-sc th,table.gx-sc td{padding:6px 2px;border-bottom:1px solid #e6d5b0;text-align:center}
table.gx-sc th:first-child,table.gx-sc td:first-child{text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
table.gx-sc th{font-size:12px;color:var(--pdim);font-weight:700}
table.gx-sc th .ic{width:16px;height:16px}table.gx-sc th .cc{min-width:13px;height:13px;margin:0}
table.gx-sc tr.win td{background:linear-gradient(90deg,rgba(229,180,79,.45),rgba(229,180,79,.15));font-weight:800}
table.gx-sc td.tt{font-weight:800;font-size:16px}
table.gx-sc.cols td,table.gx-sc.cols th{text-align:right}table.gx-sc.cols td:first-child,table.gx-sc.cols th:first-child{text-align:left}
table.gx-sc.cols th{font:700 13px Cinzel,serif;color:var(--pink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
table.gx-sc.cols .win{background:rgba(229,180,79,.28)}table.gx-sc.cols th.win{color:#7a4a00;background:rgba(229,180,79,.5);border-radius:8px 8px 0 0}
table.gx-sc.cols tr.tot td{font-weight:800;font-size:17px;border-bottom:0}
.gx-legend{display:flex;flex-wrap:wrap;gap:2px 10px;font-size:12px;color:var(--pdim);margin-top:6px}
.gx-legend span{display:inline-flex;align-items:center;gap:3px}.gx-legend .ic{width:14px;height:14px}.gx-legend .cc{min-width:12px;height:12px}
.gx-srow{display:flex;gap:8px;align-items:center;margin:6px 0}
.gx-srow .no{flex:none;width:22px;font:800 15px Cinzel,serif;color:var(--pdim);text-align:center}
.gx-srow input[type=text]{flex:1;min-width:0}
.gx-srow input[disabled]{background:#efe0bd;color:var(--pdim)}
.gx-who{flex:none;width:112px;min-height:46px;border-radius:12px;font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center;gap:5px;background:#2b2014;color:var(--gold2)}
.gx-who.bot{background:#efe0bd;color:var(--pink);box-shadow:inset 0 0 0 1.5px #c9b088}
.gx-who .ic{width:18px;height:18px}
.gx-n{display:grid;grid-template-columns:repeat(5,1fr)}
.gx-row{width:100%;text-align:left;color:var(--pink)}
.gx-stl{display:flex;gap:10px;align-items:flex-start;padding:8px 10px;border-radius:10px;background:#fff8e8;box-shadow:inset 4px 0 0 var(--won);margin:6px 0}
.gx-stl.b{background:linear-gradient(160deg,#f6e2a8,#e7c372)}.gx-stl.nx{box-shadow:inset 4px 0 0 var(--won),inset 0 0 0 2px var(--won)}
.gx-stl b{font-family:Cinzel,serif;display:block}.gx-stl .e{display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:2px}
.gx-stl>div{flex:1}
.gx-stats{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:15px;margin:4px 0}
.gx-stats span{display:inline-flex;align-items:center;gap:3px}
.sheet .gx-stats .res{color:var(--pink)}
.gx-opt .btn{flex-direction:column;gap:1px;line-height:1.2}
.gx-opt .btn small{display:flex;gap:4px;align-items:center;flex-wrap:wrap;justify-content:center}
.gx-why{font-size:13px;font-weight:600;opacity:.9}
.gx-toks{margin-top:10px}.gx-tl{display:flex;flex-wrap:wrap;gap:6px}
.gx-tk{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:58px;min-height:58px;padding:5px 4px;border-radius:12px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);color:var(--ink);font:700 11px "Alegreya Sans";cursor:pointer}
.gx-tk span{max-width:64px;line-height:1.1;text-align:center}
.gx-opt .btn[disabled]{opacity:1;background:#e3d8c3;color:#5f5241;box-shadow:inset 0 0 0 1.5px rgba(95,82,65,.35);border-color:transparent}
.gx-opt .btn[disabled] > span,.gx-opt .btn[disabled] small:not(.gx-why){opacity:.7}
.gx-opt .btn[disabled] .gx-why{color:#8a2a12;opacity:1}
.gx-top .sync{min-height:40px}
.gx-main .sug{min-height:44px}.gx-main .coach .x{width:44px;height:44px}
.gx-main .coach h3{padding-right:40px;overflow-wrap:anywhere}
.gx-main,.gx-chip,.gx-wr,table.gx-sc,.gx-price,.gx-nb{font-variant-numeric:lining-nums}
.gx-pend .citem,.gx-hi .citem{min-height:46px}
/* table device: every city at once */
.gx-order{display:flex;flex-wrap:wrap;gap:0 6px}.gx-order i{font-style:normal;color:var(--gold2)}
.gx-tg{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;margin:8px 0;align-items:stretch}
.gx-tp{margin:0;display:flex;flex-direction:column;gap:5px}
.gx-tp .crow1{flex-wrap:wrap;gap:3px 8px}.gx-tp .pname{flex:1 1 84px;font-size:15px}.gx-tp .pname .ic{width:14px;height:14px;margin-right:3px;opacity:.8}
.gx-tp .stat{font-size:17px;gap:2px}.gx-tp .stat>b{font-size:15px}
.gx-tp .st{flex:none;height:20px;min-width:20px;padding:0 5px;border-radius:10px;display:inline-grid;place-items:center;font-size:12px;font-weight:800;line-height:1}
.gx-tp .st.ok{background:#23754a;color:#fff}.gx-tp .st.ch{background:var(--gold);color:#3d2a06}.gx-tp .st.out{background:rgba(255,255,255,.14)}
.gx-tp .st.wait{display:inline-flex;align-items:center;justify-content:center;gap:2px;padding:0 3px;background:rgba(0,0,0,.25)}.gx-tp .st.wait i{width:4px;height:4px;border-radius:50%;background:var(--gold2);animation:gxdot 1.2s ease-in-out infinite}
.gx-tp .st.wait i:nth-child(2){animation-delay:.2s}.gx-tp .st.wait i:nth-child(3){animation-delay:.4s}
.gx-tp.on{box-shadow:inset 0 0 0 2px var(--gold)}.gx-tp.win{box-shadow:inset 0 0 0 3px var(--gold2),0 0 22px rgba(247,217,138,.4)}
.gx-tp .crow2,.gx-tp .crow3{margin-top:0;gap:3px 7px}.gx-tp .crow3:empty{display:none}
.gx-tp .gx-bh{margin-top:0;justify-content:space-between}.gx-tp .gx-bh b{font-size:12px}.gx-tp .gx-board{margin-top:0;gap:4px}.gx-tp .gx-board .wmini{min-height:46px;padding:3px 5px}
.gx-tp .lst{margin-top:auto;font-size:13px;color:var(--dim);line-height:1.2;min-height:1.2em}.gx-tp .lst b{color:var(--ink);font-weight:700}
.gx-ti{border-radius:var(--r);padding:8px 10px;background:rgba(0,0,0,.18);box-shadow:inset 0 0 0 1px var(--line)}
.gx-ti h3{margin:0 0 4px;font-size:14px;color:var(--gold2)}.gx-ti .gx-tk{min-height:52px;min-width:56px;padding:4px 3px}
.gx-ti .gx-chg{margin-top:8px}.gx-ti .pill{color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line);min-height:36px}
@media (max-width:699px){.gx-t4,.gx-t5,.gx-t6,.gx-t7{grid-template-columns:repeat(2,minmax(0,1fr))}.gx-ti{grid-column:1/-1}.gx-t4 .gx-bh,.gx-t5 .gx-bh,.gx-t6 .gx-bh,.gx-t7 .gx-bh{display:none}.gx-tg:not(.gx-t3) .lb{display:none}}
@media (min-width:700px){.gx-tg{grid-template-columns:repeat(2,minmax(0,1fr))}.gx-t4 .gx-ti,.gx-t6 .gx-ti{grid-column:1/-1}
.gx-tp .tbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:4px}.gx-tp .cnt{display:none}
.gx-t6 .tbs,.gx-t7 .tbs{display:flex;flex-wrap:wrap}.gx-t6 .tb>b,.gx-t7 .tb>b{display:none}.gx-t6 .tb,.gx-t7 .tb{min-height:26px}
.gx-t3 .gx-tp,.gx-t4 .gx-tp{min-height:calc(50vh - 200px)}.gx-t5 .gx-tp,.gx-t6 .gx-tp{min-height:calc(33vh - 72px)}.gx-t7 .gx-tp{min-height:calc(25vh - 54px)}
.gx-t3 .tb,.gx-t4 .tb,.gx-t5 .tb{min-height:27px;font-size:13px}.gx-tp .pname{font-size:17px}.gx-tp .stat{font-size:19px}.gx-tp .crow2{font-size:16px}}
@media (min-width:980px) and (orientation:landscape){.gx-t3{grid-template-columns:repeat(3,minmax(0,1fr))}.gx-t3 .gx-ti{grid-column:1/-1}.gx-t4,.gx-t6,.gx-t7{grid-template-columns:repeat(4,minmax(0,1fr))}.gx-t5{grid-template-columns:repeat(3,minmax(0,1fr))}.gx-t6 .gx-ti{grid-column:span 2}
.gx-t5 .gx-tp,.gx-t6 .gx-tp,.gx-t7 .gx-tp{min-height:calc(50vh - 108px)}.gx-t5 .tb{min-height:23px;font-size:12px}.gx-tp .pname{font-size:15px}.gx-tp .stat{font-size:17px}.gx-tp .crow1{gap:3px 6px}
.gx-t3 .gx-tp,.gx-t4 .gx-tp{min-height:calc(100vh - 300px)}.gx-t3 .gx-ti,.gx-t4 .gx-ti{display:flex;align-items:center;justify-content:center;gap:10px 18px;flex-wrap:wrap}.gx-t3 .gx-ti .gx-chg,.gx-t4 .gx-ti .gx-chg{margin-top:0}
.gx-t3 .tb{min-height:28px;font-size:14px}.gx-t3 .pname{font-size:19px}.gx-t3 .stat{font-size:21px}.gx-t3 .crow2,.gx-t3 .crow3{font-size:17px}.gx-t3 .tbs{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}}
@media (max-width:359px){.gx-wide{display:none}.gx-top .sync{padding:4px 8px;font-size:12px}.gx-hand{gap:6px;--cw:calc((100vw - 38px)/4)}.gx-chip{padding:5px 6px 6px}.gx-who{width:96px;font-size:13px}.gx-rr .rname{flex-basis:62px}}
</style>`);
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<symbol id="i-gtbot" viewBox="0 0 24 24"><rect x="4.5" y="8" width="15" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9.5" cy="13.5" r="1.7" fill="currentColor"/><circle cx="14.5" cy="13.5" r="1.7" fill="currentColor"/><path d="M12 8V4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="4" r="1.6" fill="currentColor"/></symbol>
<symbol id="i-gtperson" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4 21c0-4.4 3.6-7.5 8-7.5s8 3.1 8 7.5z" fill="currentColor"/></symbol>
<symbol id="i-gtswords" viewBox="0 0 24 24"><path d="M4 3l11.5 11.5M20 3L8.5 14.5" stroke="#cfd6dc" stroke-width="2.4" stroke-linecap="round"/><path d="M4 3l11.5 11.5M20 3L8.5 14.5" stroke="#6b7680" stroke-width=".8" stroke-linecap="round"/><path d="M13 17l4-4M11 17l-4-4" stroke="#b8862b" stroke-width="2.4" stroke-linecap="round"/><path d="M16.5 16.5l3.5 3.5M7.5 16.5L4 20" stroke="#7a4a1a" stroke-width="2.6" stroke-linecap="round"/></symbol>
<symbol id="i-gtpass" viewBox="0 0 24 24"><path d="M5 9.5h12.5M13.5 5.5l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 14.5H6.5M10.5 18.5l-4-4 4-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/></symbol>
</defs></svg>`);
document.addEventListener('input', ev => {
  const i = ev.target && ev.target.dataset ? ev.target.dataset.gtname : undefined;
  if(i != null && gtui.setup) gtui.setup.names[+i] = ev.target.value;
});
document.addEventListener('keydown', ev => {
  if((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('[data-act^=gt][role=button]')){ ev.preventDefault(); ev.target.click(); }
});

// ---------- small helpers ----------
const gtPts = n => n + (n === 1 ? ' point' : ' points');
const gtNm = s => esc((S && S.names && S.names[s]) || (G && G.names && G.names[s]) || s);
const gtIsBot = s => !!(S && S.bots && S.bots[s]);
const gtHumans = () => S ? S.seats.filter(s => !gtIsBot(s)) : [];
const gtLocal = () => !!(G && G.role === 'local');
const gtMine = s => !!s && !gtIsBot(s) && typeof gMine === 'function' && !!gMine(s);
const gtWait = () => (S ? EG.waiting(S) : []);
const gtList = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
const gtKey = () => S ? S.age + '.' + S.round + '.' + S.phase : '';
const gtPassTo = s => S.age === 2 ? EG.right(S, s) : EG.left(S, s);
const gtPassFrom = s => S.age === 2 ? EG.left(S, s) : EG.right(S, s);
const gtStages = s => EG.BOARDS[S.P[s].board].stages;
const gtW = s => WONDERS[S.P[s].board] ? WONDERS[S.P[s].board].n : 'Wonder';
const GTK = {wonder:'wonder stage', man:'grey card', raw:'brown card', mil:'red card', com:'yellow card', civ:'blue card', sci:'green card', rawman:'brown or grey card', money:'3 coins'};
function gtNext(){ if(!S || S.phase === 'over') return null; return gtWait().find(gtMine) || null; }
// one phone with 2+ people: the screen shows one person's hand; it changes hands only through the "pass the phone" gate
function gtGateSeat(){ if(!S || !gtLocal() || !prefs.gate || gtHumans().length < 2) return null; const n = gtNext(); return n && n !== gtui.vs ? n : null; }
function gtFollow(){
  if(!S || !G) return;
  if(!gtLocal()){ gtui.vs = G.mySeat && S.seats.includes(G.mySeat) ? G.mySeat : null; return; }
  const n = gtNext(), H = gtHumans();
  if(H.length < 2 || !prefs.gate){ if(n) gtui.vs = n; }
  if(!gtui.vs && !n) gtui.vs = H[0] || S.seats[0];
}
function gtReset(){
  clearTimeout(gtui.recapT);
  Object.assign(gtui, {gid:G ? G.gid : null, vs:null, wars:[], warReplay:false, warT:0, recap:null, recapT:0, recapShown:false, overSeen:!!(S && S.phase === 'over'), peek:!!(G && G.table), csel:null, fxV:'', confV:'', cntV:''});
}
function gtFresh(){ if(G && gtui.gid !== G.gid) gtReset(); gtFollow(); }
function gOnOpen(){ gtReset(); gtFollow(); }

// ---------- card and stage text (this mode's rules) ----------
function gtDescribe(c){
  const L = [];
  if(c.prod) L.push(`Makes ${resList(c.prod)} for you on every build, every round. It\u2019s never used up. Your neighbors may buy it from you, and the coins go to you.`);
  if(c.flex) L.push(`Makes one of ${[...c.flex].map(r => RN[r]).join(' or ')} on each build (picked for you). Only for you: neighbors can\u2019t buy it.`);
  if(c.sh) L.push(`${c.sh} shield${c.sh > 1 ? 's' : ''}. At the end of each age you compare shields with both neighbors.`);
  if(c.sci) L.push(`Science symbol: ${SCN[c.sci]}. Each different symbol counts: you score the number of different symbols squared. A second card with the same symbol earns a progress token.`);
  if(c.fix) L.push(`You buy ${[...c.fix].map(r => RN[r]).join(' and ')} from your neighbors for 1 coin a unit instead of 2.`);
  if(c.coins) L.push(`Take ${c.coins} coins now.`);
  if(c.per) L.push(`Take ${c.per.n} coin${c.per.n > 1 ? 's' : ''} now for each ${GTK[c.per.k]} you have${c.per.k === 'com' ? ' (this one included)' : ''}.`);
  if(c.g) L.push(c.g === 'wonder' ? 'At the end: 2 points for each wonder stage in whichever city has the most: yours or one of your two neighbors\u2019.'
    : c.g === 'money' ? 'At the end: 1 point for every 3 coins in the richest of three cities: yours and your two neighbors\u2019.'
    : `Counts the ${GTK[c.g]}s in your city and your two neighbors\u2019 and takes the biggest count. You get that many coins when you build it, and that many points at the end.`);
  if(c.vp) L.push(`Worth ${c.vp} point${c.vp > 1 ? 's' : ''} at the end.`);
  if(c.chain){ const u = unlocks(c.chain); if(u.length) L.push(`Chain: lets you build ${u.map(x => x.n + ' (Age ' + ROM[Math.min(3, x.a)] + ')').join(' or ')} for free later.`); }
  if(c.free){ const s = chainSource(c.free); if(s.length) L.push(`Free if you already own ${s.map(x => x.n).join(' or ')}.`); }
  return L;
}
function gtStEff(st){
  const p = [];
  if(st.vp) p.push(vpIc(st.vp));
  if(st.sh) p.push(ic('shield').repeat(st.sh));
  if(st.coins) p.push(coinIc(st.coins));
  if(st.steal) p.push(coinIc(st.steal, true));
  if(st.flex) p.push([...st.flex].map(r => ic(r)).join('<span style="opacity:.6">/</span>'));
  if(st.fix) p.push(coinIc(1) + '<small>each</small>');
  if(st.last) p.push(ic('cards'));
  if(st.library) p.push(ic('token'));
  if(st.maus) p.push(ic('grave'));
  if(st.mason) p.push('<i class="cc t-civ">\u22122</i>');
  if(st.wild) p.push('<span class="sci" title="Any symbol" style="font-weight:800;color:#233">?</span>');
  return p.join(' ');
}
function gtStText(st){
  const L = [];
  if(st.vp) L.push(gtPts(st.vp));
  if(st.sh) L.push(`${st.sh} shield${st.sh > 1 ? 's' : ''}`);
  if(st.coins) L.push(`take ${st.coins} coins`);
  if(st.steal) L.push(`each neighbor loses ${st.steal} coin${st.steal === 1 ? '' : 's'}`);
  if(st.flex) L.push(`makes one of ${[...st.flex].map(r => RN[r]).join(', ')} on each build (not for sale)`);
  if(st.fix) L.push('buy every resource from neighbors for 1 coin');
  if(st.last) L.push('play your last card of each age instead of throwing it away');
  if(st.library) L.push('keep 1 of 3 progress tokens drawn from the box');
  if(st.maus) L.push('build one card from the discard pile for free');
  if(st.mason) L.push('your blue cards cost 2 fewer resources');
  if(st.wild) L.push('counts as one more different science symbol');
  const t = L.join('; ');
  return t ? t[0].toUpperCase() + t.slice(1) + '.' : '';
}
const gtTokText = t => esc((EG.TOKEN_TEXT && EG.TOKEN_TEXT[t]) || (TOKENS[t] && TOKENS[t].d) || '');

// ---------- prices and payments ----------
function gtQ(s, id){ try{ return EG.quote(S, s, id); }catch(e){ return {ok:false, why:'resources', total:0, cc:0, toL:0, toR:0, buy:{L:{}, R:{}}}; } }
function gtSQ(s){ try{ return EG.stageQuote(S, s); }catch(e){ return {ok:false, why:'done', total:0, cc:0, toL:0, toR:0, buy:{L:{}, R:{}}}; } }
function gtPayText(q, s){
  const p = [];
  if(q.toL) p.push(`${q.toL} to ${gtNm(EG.left(S, s))}`);
  if(q.toR) p.push(`${q.toR} to ${gtNm(EG.right(S, s))}`);
  if(q.cc) p.push(`${q.cc} to the bank`);
  return p.join(', ');
}
function gtBuyText(q, s){
  const f = (b, o) => { const e = Object.entries(b || {}); return e.length ? e.map(([r, n]) => `${n} ${RN[r]}`).join(' + ') + ' from ' + gtNm(o) : ''; };
  return [f(q.buy && q.buy.L, EG.left(S, s)), f(q.buy && q.buy.R, EG.right(S, s))].filter(Boolean).join(', ');
}
function gtShort(s, cr){   // which resources can't be had at all, even from neighbors
  const own = EG.prodOf(S, s), lp = EG.prodOf(S, EG.left(S, s)), rp = EG.prodOf(S, EG.right(S, s)), fl = EG.flexOf(S, s), need = {};
  for(const r of cr) need[r] = (need[r] || 0) + 1;
  return Object.keys(need).filter(r => need[r] > own[r] + lp[r] + rp[r] + fl.filter(f => f.includes(r)).length).map(r => RN[r]);
}
function gtWhyNot(q, s, cr){
  if(q.why === 'owned') return 'You already own one';
  if(q.why === 'done') return 'All three stages are built';
  if(q.why === 'coins') return `Costs ${q.total} coins, you have ${S.P[s].coins}`;
  const sh = gtShort(s, cr);
  return sh.length ? `No one next to you makes enough ${gtList(sh)}` : 'Not enough resources, even buying from neighbors';
}
function gtCostLine(q, s){
  if(q.chain) return 'Free (chain)';
  if(!q.total) return 'Free';
  return `${q.total} coin${q.total > 1 ? 's' : ''}: ${gtPayText(q, s)}`;
}

// ---------- the screen ----------
function gRender(prev){
  gtFresh();
  const vs = gtui.vs, over = S.phase === 'over';
  const sub = over ? 'Game over' : `Age ${ROM[S.age]} \u00b7 ${S.round === 7 ? 'extra round' : 'round ' + S.round + '/6'}`;
  const mode = G.table ? ' \u00b7 table' : '';
  const top = `<header class="top gx-top"><button class="iconbtn" data-act="gtmenu" aria-label="Menu">${ic('menu')}</button>
    <h1>Marvels<small><span class="gx-wide">Grand table \u00b7 </span>${sub}${mode}</small></h1>${syncHTML()}<button class="iconbtn" data-act="gtrules" aria-label="Rules">${ic('book')}</button></header><div class="meander"></div>`;
  let h = top;
  if(G.warn) h += `<div class="bar2 bad"><div><b>Out of step.</b> ${esc(G.warn)}</div><button class="pill" data-act="link">Fix</button></div>`;
  if(!gtLocal() && G.net && G.net.sound && typeof SND !== 'undefined' && !SND.started) h += `<div class="bar2"><div>Sound is off on this phone.</div><button class="pill" data-act="link">Turn on</button></div>`;
  if(!gtLocal()) h += SYNC.banner(gBanner);
  if(G.table) h += gtTableHTML();
  else {
    h += gtStripHTML() + gtStatusHTML() + gtCoachHTML() + gtHandHTML();
    if(vs) h += gtCityHTML(vs) + gtTradeHTML(vs);
    h += '<div class="meander" style="margin-top:12px"></div>';
  }
  $('#app').innerHTML = `<div class="gx-main">${h}</div>`;
  gtFx(prev);
}
// The table device: every city side by side, in seat order. Only what is in the open: who has chosen and who hasn't, never
// what, and no hands (nor anything worked out from them: prices, suggestions).
function gtTableHTML(){
  const over = S.phase === 'over', n = S.seats.length;
  const ord = [S.seats[0]]; while(ord.length < n) ord.push(gtPassTo(ord[ord.length - 1]));
  const pass = over ? '<span>The final count is in.</span>' : `<span class="gx-order">Hands pass to the ${S.age === 2 ? 'right' : 'left'}: ${ord.concat(ord[0]).map(s => `<b>${gtNm(s)}</b>`).join('<i>\u2192</i>')}</span>`;
  const toks = (S.board || []).map(t => `<button class="gx-tk" data-act="gttok" data-t="${t}" aria-label="${TOKENS[t].n}">${tokIc(t)}<span>${TOKENS[t].n}</span></button>`).join('');
  return `<div class="gx-pass">${ic('gtpass', S.age === 2 ? 'flip' : '')}${pass}</div>
   <div class="gx-tg gx-t${n}">${S.seats.map(gtPanelHTML).join('')}
   <section class="gx-ti" aria-label="In the middle of the table"><div>${toks ? `<h3 class="cin">Progress tokens left</h3><div class="gx-tl">${toks}</div>` : '<h3 class="cin">No progress tokens left</h3>'}</div>
    <div class="gx-chg"><button class="pill ghost" data-act="gtdisc">Discards (${S.discard.length})</button>${S.last && Object.keys(S.last).length ? '<button class="pill ghost" data-act="gtrecap">Last round</button>' : ''}</div></section></div>`;
}
function gtLastText(s){
  const r = S.last && S.last[s]; if(!r) return '';
  if(r.act === 'b' && CARDS[r.c]) return `Built <b>${CARDS[r.c].n}</b>`;
  if(r.act === 'w') return `Built <b>wonder stage ${ROM[r.st] || ''}</b>`;
  if(r.act === 's' && CARDS[r.c]) return `Sold <b>${CARDS[r.c].n}</b>`;
  return '';
}
function gtPanelHTML(s){
  const p = S.P[s], pr = EG.prodOf(S, s), fl = EG.flexOf(S, s), sy = [...EG.symbols(S, s)], sc = EG.scoreOf(S, s), sts = gtStages(s), home = EG.BOARDS[p.board].home, w = gtWait();
  const pd = S.phase === 'pending' && S.pending[0], out = S.phase === 'pick' && !S.inRound.includes(s), win = S.phase === 'over' && ((S.winner && S.winner.who) || []).includes(s);
  const st = pd ? (pd.who === s ? '<span class="st ch">choosing</span>' : '') : S.phase !== 'pick' ? '' : out ? '<span class="st out">sits out</span>'
    : w.includes(s) ? '<span class="st wait" role="img" aria-label="still choosing"><i></i><i></i><i></i></span>' : '<span class="st ok" role="img" aria-label="has chosen">\u2713</span>';
  const last = gtLastText(s), war = p.war.reduce((a, v) => a + v, 0);
  const cnt = ['raw', 'man', 'civ', 'sci', 'com', 'mil', 'gld'].map(t => { const n = p.cards.filter(id => CARDS[id].t === t).length; return n ? `<i class="cc t-${t}">${n}</i>` : ''; }).join('');
  return `<section class="city gx-tp ${(pd ? pd.who === s : S.phase === 'pick' && w.includes(s)) ? 'on' : ''} ${win ? 'win' : ''}" data-act="gtcity" data-s="${s}" id="gtcity-${s}" aria-label="${gtNm(s)}\u2019s city">
   <div class="crow1" id="gtchip-${s}"><span class="pname">${gtIsBot(s) ? ic('gtbot') : ''}${gtNm(s)}</span>${st}<span class="stat" title="Coins" id="gtco-${s}">${coinIc(p.coins)}</span><span class="stat" title="Points so far">${vpIc(sc.total)}</span><span class="stat" title="Shields">${ic('shield')}<b>${EG.shields(S, s)}</b></span>${p.war.length ? `<span class="stat" title="Battle points">${ic('gtswords')}<b>${war > 0 ? '+' : war < 0 ? '\u2212' : ''}${Math.abs(war)}</b></span>` : ''}</div>
   <div class="crow2">${RES.map(r => pr[r] ? `<span class="res" title="${RN[r]}">${ic(r)}${pr[r]}</span>` : '').join('')}${fl.map(f => `<span class="res flex" title="one of">${[...f].map(r => ic(r)).join('')}</span>`).join('')}<span class="syms">${sy.map(sciIc).join('')}${EG.wilds(S, s) ? '<span class="sci" style="font-weight:800;color:#233">?</span>' : ''}</span>${p.tok.map(tokIc).join(' ')}</div>
   <div class="gx-bh"><b>${gtW(s)}</b><span>home ${ic(home)}</span></div>
   <div class="gx-board">${sts.map((x, k) => `<button class="wmini ${k < p.stages ? 'built' : k === p.stages ? 'nx' : ''}" data-act="gtboard" data-s="${s}" aria-label="Stage ${ROM[k + 1]}${k < p.stages ? ', built' : ''}"><b><span class="lb">Stage </span>${ROM[k + 1]}${k < p.stages ? ' \u2713' : ''}</b><div class="wc">${k < p.stages ? '' : costHTML({cc:0, cr:x.cr}) + ' \u2192 '}${gtStEff(x)}</div></button>`).join('')}</div>
   ${p.cards.length ? `<div class="crow3 cnt">${cnt}</div><div class="tbs">${builtHTML(p)}</div>` : ''}
   ${last ? `<div class="lst">${last}</div>` : ''}</section>`;
}
function gtStripHTML(){
  const vs = gtui.vs, w = gtWait(), L = vs ? EG.left(S, vs) : null, R = vs ? EG.right(S, vs) : null, pend = S.phase === 'pending' && S.pending[0];
  const dir = S.age === 2 ? 'right' : 'left';
  const pass = S.phase === 'over' ? '<span>The final count is in.</span>'
    : `<span>Age ${ROM[S.age]}: hands pass to the <b>${dir}</b>.${vs ? ` You pass to <b>${gtNm(gtPassTo(vs))}</b> and get <b>${gtNm(gtPassFrom(vs))}</b>\u2019s hand.` : ''}</span>`;
  const hasLast = S.last && Object.keys(S.last).length;
  const chips = S.seats.map(s => {
    const p = S.P[s], sc = EG.scoreOf(S, s), out = S.phase === 'pick' && !S.inRound.includes(s);
    let st = '';
    if(pend && pend.who === s) st = '<span class="st ch">choosing</span>';
    else if(S.phase === 'pick' && !out) st = w.includes(s) ? '<span class="st wait" aria-label="thinking"><i></i><i></i><i></i></span>' : '<span class="st ok" aria-label="chosen">\u2713</span>';
    const tag = s === vs ? '<span class="nbt you">you</span>' : s === L ? '<span class="nbt">left</span>' : s === R ? '<span class="nbt">right</span>' : '';
    return `<button class="gx-chip ${s === vs ? 'me' : ''} ${s === L || s === R ? 'nb' : ''} ${out ? 'out' : ''}" data-act="gtcity" data-s="${s}" id="gtchip-${s}" aria-label="${gtNm(s)}: ${p.coins} coins, ${sc.total} points">
      <span class="n">${gtIsBot(s) ? ic('gtbot') : ''}${gtNm(s)}</span>${st}
      <span class="v"><span id="gtco-${s}">${coinIc(p.coins)}</span>${vpIc(sc.total)}</span>
      <span class="w">${ic('shield')}${EG.shields(S, s)}<span class="pp" title="Wonder stages">${'\u25cf'.repeat(p.stages)}${'\u25cb'.repeat(3 - p.stages)}</span></span>${tag}</button>`;
  }).join('');
  return `<div class="gx-pass">${ic('gtpass', S.age === 2 ? 'flip' : '')}${pass}${hasLast ? '<button class="gx-link" data-act="gtrecap">Last round</button>' : ''}</div><div class="gx-strip">${chips}</div>`;
}
function gtStatusHTML(){
  const vs = gtui.vs;
  if(S.phase === 'over'){
    const w = (S.winner && S.winner.who) || [], best = w.length ? EG.scoreOf(S, w[0]).total : 0;
    return `<div class="gx-wait"><div><b>${w.length > 1 ? gtList(w.map(gtNm)) + ' share the win' : gtNm(w[0]) + ' wins'}</b> with ${gtPts(best)}.</div><button class="pill" data-act="gtscores">Scores</button></div>`;
  }
  if(S.phase === 'pending'){
    const pd = S.pending[0]; if(!pd) return '';
    const what = pd.k === 'token' ? 'a progress token' : pd.k === 'library' ? 'a token from the Great Library' : 'a card from the discard pile';
    if(pd.who === vs && gtMine(vs)) return gtui.peek ? `<div class="gx-wait"><div><b>Your choice:</b> ${what}.</div><button class="pill" data-act="gtunpeek">Choose</button></div>` : '';
    return `<div class="gx-wait"><div><b>${gtNm(pd.who)}</b> is choosing ${what}\u2026</div></div>`;
  }
  // pick: after choosing, or "change" buttons on one phone
  const w = gtWait(), chg = gtLocal() && typeof gCanChange === 'function' ? S.inRound.filter(s => !w.includes(s) && !gtIsBot(s) && gCanChange(s)) : [];
  const others = w.filter(s => s !== vs);
  if(vs && S.inRound.includes(vs) && !w.includes(vs) && S.picks[vs]){
    const pk = S.picks[vs], c = CARDS[S.hands[vs][pk.i]];
    const did = pk.act === 'b' ? `build <b>${c.n}</b>` : pk.act === 'w' ? `build wonder stage ${ROM[S.P[vs].stages + 1]} with <b>${c.n}</b>` : `sell <b>${c.n}</b> for 3 coins`;
    return `<div class="gx-wait"><div>${gtLocal() ? gtNm(vs) + ' chose' : 'You chose'} to ${did}.<div class="sub">${others.length ? 'Waiting for ' + gtList(others.map(gtNm)) + '\u2026' : 'Playing the round\u2026'}</div></div>${chg.includes(vs) ? `<button class="pill" data-act="gtchange" data-s="${vs}">Change</button>` : ''}</div>`;
  }
  const ch = chg.filter(s => s !== vs);
  if(ch.length) return `<div class="gx-wait"><div><span class="sub">Already chose: ${gtList(ch.map(gtNm))}. Before the round is played out they can still change.</span><div class="gx-chg">${ch.map(s => `<button class="pill ghost" data-act="gtchange" data-s="${s}">Change ${gtNm(s)}\u2019s pick</button>`).join('')}</div></div></div>`;
  return '';
}
function gtCoachHTML(){
  if(!prefs.coach) return '';
  const t = gtCoachText(); if(!t) return '';
  return `<section class="coach" aria-live="polite">${OWL}<div><h3 class="cin">${t.h}</h3><p>${t.p}</p>${t.sg || ''}</div><button class="x" data-act="gtcoachoff" aria-label="Hide coach">hide</button></section>`;
}
function gtCoachText(){
  const vs = gtui.vs;
  if(S.phase === 'over') return {h:'Game over', p:'Tap <b>Scores</b> to see how the points broke down. Tap any player to look back at their city.'};
  if(!vs) return null;
  if(S.phase === 'pending'){
    const pd = S.pending[0];
    if(!pd || pd.who !== vs) return {h:'One moment', p:`${pd ? gtNm(pd.who) : 'Someone'} has a choice to make before the hands pass on.`};
    return {h:'Make a choice', p: pd.k === 'maus' ? 'Pick any card from the discard pile to build for free.' : 'Progress tokens are permanent powers. Pick one that fits your plan.'};
  }
  if(!S.inRound.includes(vs)) return {h:'Sitting out', p:'This round, only players with the Hanging Gardens stage play their last card.'};
  const w = gtWait();
  if(!w.includes(vs) || !gtMine(vs)) return null;
  const L = EG.left(S, vs), R = EG.right(S, vs), tips = [];
  if(S.age === 1 && S.round === 1) tips.push(`Everyone chooses one card at the same time. Then the rest of your hand goes to ${gtNm(gtPassTo(vs))}, and you get ${gtNm(gtPassFrom(vs))}\u2019s. Brown and grey cards are best early: they make resources for every build.`);
  else if(S.age === 1 && S.round === 2) tips.push(`Missing a resource? Buy it from ${gtNm(L)} or ${gtNm(R)} if they make it: 2 coins a unit, and the coins go to them. The price tags on your cards already include that.`);
  else if(S.age === 1 && S.round === 3 && S.P[vs].stages === 0) tips.push('Any card can build your next wonder stage instead: you pay the stage\u2019s cost, not the card\u2019s. Great for a card you don\u2019t need.');
  else if(S.age === 2 && S.round === 1) tips.push('Age II: hands now pass the other way. Look for free chain builds (the link tag).');
  else if(S.age === 3 && S.round === 1) tips.push('Last age: go for points. Purple guilds count your neighbors\u2019 cities too.');
  else if(S.round === 6) tips.push('Last choice of the age: the card you don\u2019t take is thrown away.');
  if(S.round >= 4 && S.round <= 6){
    const sh = EG.shields(S, vs), ls = EG.shields(S, L), rs = EG.shields(S, R);
    if(sh < ls || sh < rs) tips.push(`<span class="warn">Battles at the end of this age: you have ${sh} shield${sh === 1 ? '' : 's'}, ${gtNm(L)} ${ls}, ${gtNm(R)} ${rs}.</span>`);
  }
  return {h:`${gtNm(vs)}, choose a card`, p:tips.join(' ') || 'Tap a card to see what it costs you and what it does.', sg:gtSugHTML(vs)};
}
function gtSuggest(vs){
  let m = null; try{ m = EG.botMove(S, vs); }catch(e){ m = null; }
  if(!m || m.type !== 'pick' || !S.hands[vs][m.i]) return null;
  return m;
}
function gtSugHTML(vs){
  const m = gtSuggest(vs); if(!m) return '';
  const c = CARDS[S.hands[vs][m.i]], p = S.P[vs];
  let lab, why;
  if(m.act === 'b'){ const q = gtQ(vs, c.id); lab = `Build ${c.n}`; why = gtWhy(vs, c, q); }
  else if(m.act === 'w'){ const st = gtStages(vs)[p.stages]; lab = `Wonder stage ${ROM[p.stages + 1]} with ${c.n}`; why = gtStText(st).replace(/\.$/, '').toLowerCase(); }
  else { lab = `Sell ${c.n}`; why = 'nothing here is worth its price right now: take 3 coins'; }
  return `<button class="sug" data-act="gtcard" data-h="${m.i}"><b>Try: ${lab}</b> \u2014 ${why}</button>`;
}
function gtWhy(vs, c, q){
  const w = [];
  if(q.chain) w.push('free through your chain');
  if(c.prod) w.push(`makes ${resList(c.prod)} for every build`);
  if(c.flex) w.push('a flexible resource');
  if(c.sci){ const has = EG.symbols(S, vs).has(c.sci); w.push(has ? 'a pair: progress token' : 'a new science symbol'); }
  if(c.sh) w.push(`${c.sh} shield${c.sh > 1 ? 's' : ''} for the battles`);
  if(c.fix) w.push('cheaper buying from neighbors');
  if(c.t === 'gld') w.push('guild points');
  else if(c.vp) w.push(gtPts(c.vp));
  if(c.coins) w.push(`${c.coins} coins`);
  if(c.per) w.push('coins now');
  if(!q.chain) w.push(q.total ? `costs ${q.total}` : 'free');
  return w.slice(0, 3).join(', ');
}
function gtHandHTML(){
  const vs = gtui.vs;
  if(!vs) return '';
  if(S.phase === 'over') return '';
  const hand = S.hands[vs] || [], w = gtWait(), live = S.phase === 'pick' && w.includes(vs) && gtMine(vs);
  const pk = S.phase === 'pick' && S.picks[vs] ? S.picks[vs] : null, sq = gtSQ(vs), sg = live && prefs.coach ? gtSuggest(vs) : null;
  const head = `<div class="gx-sec"><h2 class="cin">${gtLocal() && gtHumans().length > 1 ? gtNm(vs) + '\u2019s hand' : 'Your hand'}</h2><span class="mini">${hand.length} card${hand.length === 1 ? '' : 's'}</span><button data-act="gtdisc">Discards (${S.discard.length})</button></div>`;
  if(!hand.length) return head + '<p class="sub" style="color:var(--dim)">No cards in hand.</p>';
  const cards = hand.map((id, i) => {
    const c = CARDS[id], q = gtQ(vs, id);
    const tag = q.why === 'owned' ? '<i class="tag own">owned</i>' : q.chain ? `<i class="tag free">${ic('link')}</i>` : !q.ok ? '<i class="tag no">\u2715</i>' : q.total === 0 ? '<i class="tag free">Free</i>' : `<i class="tag pay">${q.total}</i>`;
    const chosen = pk && pk.i === i, rib = chosen ? `<span class="gx-rib">${pk.act === 'b' ? 'Build' : pk.act === 'w' ? 'Stage' : 'Sell'}</span>` : '';
    const aria = `${c.n}: ${q.why === 'owned' ? 'already owned' : q.chain ? 'free by chain' : !q.ok ? 'can\u2019t build' : q.total ? 'costs ' + q.total + ' coins' : 'free'}`;
    return `<button class="card gx-c t-${c.t} ${chosen ? 'pk' : pk ? 'dim' : ''} ${sg && sg.i === i ? 'sug' : ''}" data-act="gtcard" data-h="${i}" aria-label="${esc(aria)}">
      <div class="band">${costHTML(c)}</div><div class="eff">${effHTML(c)}</div><div class="nm">${c.n}</div>${tag}${rib}</button>`;
  }).join('');
  const foot = live ? `<p class="sub" style="color:var(--dim);margin:0 2px">Tags show what building costs you. ${sq.ok ? `Wonder stage ${ROM[S.P[vs].stages + 1]} is ${sq.total ? sq.total + ' coins' : 'free'} with any card.` : S.P[vs].stages >= 3 ? 'Your wonder is complete.' : 'Your next wonder stage isn\u2019t affordable yet.'}</p>` : '';
  return head + `<div class="gx-hand">${cards}</div>` + foot;
}
function gtCityHTML(s){
  const p = S.P[s], pr = EG.prodOf(S, s), fl = EG.flexOf(S, s), sy = [...EG.symbols(S, s)], sc = EG.scoreOf(S, s), sts = gtStages(s), home = EG.BOARDS[p.board].home;
  const wild = EG.wilds(S, s);
  const tiles = sts.map((st, k) => `<button class="wmini ${k < p.stages ? 'built' : k === p.stages ? 'nx' : ''}" data-act="gtboard" data-s="${s}" aria-label="Stage ${ROM[k + 1]}${k < p.stages ? ', built' : ''}"><b>Stage ${ROM[k + 1]}${k < p.stages ? ' \u2713' : ''}</b><div class="wc">${k < p.stages ? '' : costHTML({cc:0, cr:st.cr}) + ' \u2192 '}${gtStEff(st)}</div></button>`).join('');
  return `<div class="gx-sec"><h2 class="cin">${gtLocal() && gtHumans().length > 1 ? gtNm(s) + '\u2019s city' : 'Your city'}</h2><span class="mini"></span></div>
   <section class="city me" data-act="gtcity" data-s="${s}" id="gtcity-${s}" aria-label="${gtNm(s)}'s city">
   <div class="crow1"><span class="pname">${gtNm(s)}</span><span class="stat" title="Coins">${coinIc(p.coins)}</span><span class="stat" title="Points so far">${vpIc(sc.total)}</span><span class="stat" title="Shields">${ic('shield')}<b style="font-size:16px">${EG.shields(S, s)}</b></span></div>
   <div class="crow2"><span style="font-size:12px;color:var(--dim)">Makes</span>${RES.map(r => `<span class="res ${pr[r] ? '' : 'zero'}" title="${RN[r]}">${ic(r)}${pr[r]}</span>`).join('')}${fl.map(f => `<span class="res flex" title="one of">${[...f].map(r => ic(r)).join('')}</span>`).join('')}</div>
   <div class="crow3"><span>${['raw', 'man', 'civ', 'sci', 'com', 'mil', 'gld'].map(t => { const n = p.cards.filter(id => CARDS[id].t === t).length; return n ? `<i class="cc t-${t}">${n}</i>` : ''; }).join('') || '<span style="color:var(--dim);font-size:13px">No buildings yet</span>'}</span>
    <span class="syms">${sy.map(sciIc).join('')}${wild ? '<span class="sci" style="font-weight:800;color:#233">?</span>' : ''}</span><span>${p.tok.map(tokIc).join(' ')}</span></div>
   <div class="gx-bh"><b>${gtW(s)}</b><span>home: ${ic(home)} ${RN[home]}</span></div>
   <div class="gx-board">${tiles}</div></section>`;
}
function gtTradeHTML(s){
  const L = EG.left(S, s), R = EG.right(S, s), fx = EG.fixOf(S, s);
  const mk = o => { const pr = EG.prodOf(S, o), list = RES.filter(r => pr[r]); return list.length ? list.map(r => `<span class="res" title="${RN[r]}">${ic(r)}${pr[r]}</span>`).join('') : '<span class="none">Nothing yet</span>'; };
  const nb = (o, side) => `<button class="gx-nb" data-act="gtcity" data-s="${o}"><b>${side === 'left' ? '\u2190 ' : ''}${gtNm(o)}${side === 'right' ? ' \u2192' : ''}</b><span class="sub" style="font-size:12px;color:var(--dim)">${side} neighbor makes</span><span class="mk">${mk(o)}</span></button>`;
  return `<section class="gx-trade" aria-label="Buying from neighbors"><h3 class="cin">Neighbors</h3>
   <div class="gx-nbs">${nb(L, 'left')}${nb(R, 'right')}</div>
   <div class="gx-price"><span class="lbl">You pay them, per unit:</span>${RES.map(r => `<span class="res ${fx.includes(r) ? 'one' : ''}" title="${RN[r]}">${ic(r)}${fx.includes(r) ? 1 : 2}</span>`).join('')}</div>
   <p class="sub" style="color:var(--dim);margin:4px 0 0;font-size:13px">You can buy what your two neighbors make (not their flexible cards). Coins go to them.</p></section>
   ${(S.board || []).length ? `<section class="gx-trade gx-toks" aria-label="Progress tokens"><h3 class="cin">Progress tokens left</h3><div class="gx-tl">${S.board.map(t => `<button class="gx-tk" data-act="gttok" data-t="${t}" aria-label="${TOKENS[t].n}">${tokIc(t)}<span>${TOKENS[t].n}</span></button>`).join('')}</div><p class="sub" style="color:var(--dim);margin:6px 0 0;font-size:13px">Build a second card with the same science symbol to take one.</p></section>` : ''}`;
}

// ---------- the layer: turn bar, gate, modals, sheets ----------
function gLayer(){
  gtFresh();
  if(!G || !G.started || !S) return ui.sheet ? gtSheetFrame() : '';
  let h = gtBarHTML();
  const gate = gtGateSeat(), pd = S.phase === 'pending' && S.pending[0];
  if(gtui.wars.length){
    h += gtWarHTML(!!gate);
    // nobody may be near the table device: it moves on by itself
    if(G.table && gtui.warT !== gtui.wars[0] && !gtui.warReplay){ const a = gtui.warT = gtui.wars[0], g = G; setTimeout(() => { if(G === g && !ui.home && gtui.wars[0] === a && !gtui.warReplay) gtWarOK(); }, 12000); }
  }
  else if(S.phase === 'over' && !gtui.overSeen) h += gtOverHTML();
  else if(gate) h += gtGateHTML(gate);
  else if(pd && (G.table || pd.who === gtui.vs) && gtMine(pd.who) && !gtui.peek) h += gtPendHTML(pd);
  else if(gtui.recap && prefs.recap){
    h += gtRecapHTML(false);
    if(!gtui.recapShown){ gtui.recapShown = true; const r = gtui.recap; clearTimeout(gtui.recapT); gtui.recapT = setTimeout(() => { if(gtui.recap === r){ gtui.recap = null; renderLayer(); } }, RM ? 15000 : 11000); }
  }
  if(ui.sheet) h += gtSheetFrame();
  if(S.phase === 'over' && !gtui.overSeen && !gtui.wars.length && gtui.confV !== G.gid + S.v){ gtui.confV = G.gid + S.v; setTimeout(() => { confetti(); gtCount(); }, 80); }
  return h;
}
function gtBarHTML(){
  const vs = gtui.vs, w = gtWait(), pd = S.phase === 'pending' && S.pending[0];
  let msg = '', small = '', btn = '';
  if(S.phase === 'over'){ const win = (S.winner && S.winner.who) || []; msg = win.length > 1 ? 'Shared win: ' + gtList(win.map(gtNm)) : gtNm(win[0]) + ' wins'; small = 'Grand table finished'; btn = '<button class="pill" data-act="gtscores">Scores</button>'; }
  else if(G.table){
    const here = pd && gtMine(pd.who), what = pd && (pd.k === 'token' ? 'a progress token' : pd.k === 'library' ? 'a token from the Great Library' : 'a card from the discard pile');
    if(pd){ msg = `${gtNm(pd.who)} chooses ${what}`; small = here ? 'Here, or on their own device' : 'On their own device'; if(here && gtui.peek) btn = '<button class="pill" data-act="gtunpeek">Choose here</button>'; }
    else { msg = !w.length ? 'Playing the round' : w.length === S.inRound.filter(s => !gtIsBot(s)).length && w.length > 1 ? 'Everyone chooses a card' : 'Waiting for ' + (w.length > 3 ? w.length + ' players' : gtList(w.map(gtNm))); small = `Age ${ROM[S.age]} \u00b7 ${S.round === 7 ? 'extra round, last card' : 'round ' + S.round + ' of 6'} \u00b7 each on their own device`; }
  }
  else if(pd){ if(pd.who === vs && gtMine(vs)){ msg = `${gtNm(vs)}: make a choice`; small = pd.k === 'maus' ? 'Build a card from the discard pile' : 'Take a progress token'; if(gtui.peek) btn = '<button class="pill" data-act="gtunpeek">Choose</button>'; } else { msg = `${gtNm(pd.who)} is choosing`; small = 'Then the hands pass on'; } }
  else if(!vs){ msg = 'Watching'; small = w.length ? 'Waiting for ' + gtList(w.map(gtNm)) : ''; }
  else if(w.includes(vs) && gtMine(vs)){ msg = `${gtNm(vs)}: choose a card`; small = `Age ${ROM[S.age]} \u00b7 ${S.round === 7 ? 'extra round, last card' : 'round ' + S.round + ' of 6'} \u00b7 tap a card`; }
  else if(!S.inRound.includes(vs)){ msg = 'Sitting out this round'; small = 'Waiting for ' + gtList(w.map(gtNm)); }
  else { const o = w.filter(s => s !== vs); msg = o.length ? 'Waiting for ' + (o.length > 2 ? o.length + ' players' : gtList(o.map(gtNm))) : 'Playing the round'; small = 'Your choice is in';
    if(gtLocal() && typeof gCanChange === 'function' && gCanChange(vs)) btn = `<button class="pill" data-act="gtchange" data-s="${vs}">Change</button>`; }
  return `<div class="turnbar"><div class="in"><div class="msg">${msg}${small ? `<small>${small}</small>` : ''}</div><button class="pill ghost" data-act="gtlog">Log</button>${btn}</div></div>`;
}
function gtGateHTML(s){
  const pd = S.phase === 'pending' && S.pending[0], w = gtWait();
  const done = S.phase === 'pick' ? S.inRound.filter(x => !w.includes(x) && !gtIsBot(x)) : [];
  const chg = gtLocal() && typeof gCanChange === 'function' ? done.filter(x => gCanChange(x)) : [];
  const line = pd ? `${gtNm(s)} has a choice to make: ${pd.k === 'maus' ? 'a card from the discard pile' : 'a progress token'}.`
    : `${gtNm(s)} chooses a card for Age ${ROM[S.age]}, ${S.round === 7 ? 'the extra round' : 'round ' + S.round}.${done.length ? ' Already chosen: ' + gtList(done.map(gtNm)) + '.' : ''}`;
  return `<div class="gx-gate" role="dialog" aria-modal="true"><button class="iconbtn gx-gmenu" data-act="gtmenu" aria-label="Menu">${ic('menu')}</button><div>
    ${gtui.recap && prefs.recap ? gtRecapHTML(true) : ''}
    ${OWL.replace('class="owl"', 'class="gx-owl" style="width:84px;height:84px"')}<h2 class="cin">Pass to ${gtNm(s)}</h2><p style="color:var(--dim);margin:0">${line}</p>
    <button class="btn won" data-act="gtgate" data-s="${s}">I\u2019m ${gtNm(s)}, show my hand</button>
    ${chg.length ? `<div style="margin-top:14px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center">${chg.map(x => `<button class="pill ghost" data-act="gtchange" data-s="${x}">${gtNm(x)}: change my pick</button>`).join('')}</div>` : ''}</div></div>`;
}
function gtRecapLabel(){
  const r = gtui.recap; if(r && r.age) return `Age ${ROM[r.age]}, ${r.round === 7 ? 'extra round' : 'round ' + r.round}`;
  return 'Last round';
}
function gtRecapHTML(inGate){
  const L = S.last || {}, seats = S.seats.filter(s => L[s]);
  if(!seats.length) return inGate ? '' : `<div class="recap gx-rc" data-act="gtrecapok" role="status"><div class="rtitle cin">Last round</div><p class="sub">Nothing has been played yet.</p></div>`;
  let k = 0;
  const d = () => `style="animation-delay:${(.1 + (k++) * .06).toFixed(2)}s"`;
  const rows = seats.map(s => {
    const r = L[s], ch = [];
    if(r.act === 'b' && CARDS[r.c]){ const c = CARDS[r.c]; ch.push(`<span class="rc" ${d()}><i class="cc t-${c.t}"></i>${c.n}${r.chain ? ' ' + ic('link') : ''}</span>`); }
    else if(r.act === 'w') ch.push(`<span class="rc gold" ${d()}>${ic('pyramid')} Stage ${ROM[r.st] || ''}</span>`);
    else if(r.act === 's' && CARDS[r.c]) ch.push(`<span class="rc" ${d()}>Sold ${CARDS[r.c].n}</span>`);
    if(r.toL) ch.push(`<span class="rc bad" ${d()}>${coinIc(r.toL, true)} to ${gtNm(EG.left(S, s))}</span>`);
    if(r.toR) ch.push(`<span class="rc bad" ${d()}>${coinIc(r.toR, true)} to ${gtNm(EG.right(S, s))}</span>`);
    const bankPaid = (r.paid || 0) - (r.toL || 0) - (r.toR || 0);
    if(bankPaid > 0) ch.push(`<span class="rc bad" ${d()}>${coinIc(bankPaid, true)} bank</span>`);
    if(r.got > 0) ch.push(`<span class="rc good" ${d()}>+${coinIc(r.got)}</span>`);
    else if(r.got < 0) ch.push(`<span class="rc bad" ${d()}>${coinIc(-r.got, true)} lost</span>`);
    return `<div class="gx-rr"><div class="rname">${gtNm(s)}</div><div class="rchips">${ch.join('') || '<span class="sub">\u2014</span>'}</div></div>`;
  }).join('');
  return `<div class="recap gx-rc ${inGate ? 'ingate' : ''}" ${inGate ? '' : 'data-act="gtrecapok"'} role="status"><div class="rtitle cin">${gtRecapLabel()}: what everyone did</div>${rows}${inGate ? '' : '<div class="rtap">Tap to close</div>'}</div>`;
}
function gtWarHTML(opaque){
  const W = S.wars || {}, seats = S.seats.filter(s => W[s]);
  const age = seats.length ? W[seats[0]].age : gtui.wars[0];
  const chip = (v, o, dl) => `<span class="rc ${v > 0 ? 'good' : v < 0 ? 'bad' : ''}" style="animation-delay:${dl}s">${v > 0 ? '+' + v : v < 0 ? '\u22121' : 'Tie'} vs ${gtNm(o)}</span>`;
  const rows = seats.map((s, k) => { const r = W[s], n = r.L + r.R;
    return `<div class="gx-wr" style="animation-delay:${(.15 + k * .08).toFixed(2)}s"><b>${gtNm(s)}<span class="shn">${ic('shield')}${r.sh}</span></b><span class="tot ${n > 0 ? 'up' : n < 0 ? 'dn' : ''}">${n > 0 ? '+' : n < 0 ? '\u2212' : ''}${Math.abs(n)}</span>
      <div class="rchips">${chip(r.L, EG.left(S, s), (.5 + k * .08).toFixed(2))}${chip(r.R, EG.right(S, s), (.6 + k * .08).toFixed(2))}</div></div>`; }).join('');
  return `<div class="scrim center gx-war gx-hi ${opaque ? 'gx-opq' : ''}"><div class="sheet" role="dialog" aria-modal="true"><div class="gx-swords">${ic('gtswords')}</div>
    <h2 class="cin" style="text-align:center;padding:0">Age ${ROM[age] || ''} ends: battles</h2><p class="sub" style="text-align:center">Everyone compares shields with both neighbors. More shields: <b>+${EG.WAR_PTS[age] || 1}</b> point${(EG.WAR_PTS[age] || 1) > 1 ? 's' : ''}. Fewer: <b>\u22121</b>. Equal: nothing.</p>
    ${rows}<div class="actions"><button class="btn won" data-act="gtwarok">${gtui.warReplay ? 'Close' : S.phase === 'over' ? 'See the final scores' : 'On to Age ' + (ROM[S.age] || '')}</button></div></div></div>`;
}
function gtPendHTML(pd){
  let title = '', body = '';
  if(pd.k === 'token' || pd.k === 'library'){
    title = pd.k === 'token' ? 'Science pair! Take a progress token' : 'The Great Library: keep one';
    const list = EG.pendingOpts ? EG.pendingOpts(S, pd) : (pd.k === 'token' ? S.board : pd.opts);
    body = `<div class="pickgrid">${list.map(t => `<button class="pick" data-act="gtpickt" data-t="${t}">${tokIc(t)}<b>${TOKENS[t].n}</b><span>${gtTokText(t)}</span></button>`).join('')}</div>`;
  } else if(pd.k === 'maus'){
    title = 'Mausoleum: build one free';
    const list = EG.pendingOpts ? EG.pendingOpts(S, pd) : [...new Set(S.discard)];
    body = `<p class="sub">Tap a card to read it, then build it.</p><div class="clist">${list.map(c => { const C = CARDS[c], open = gtui.csel === c;
      return `<div><button class="citem t-${C.t}" data-act="gtcsel" data-c="${c}" aria-expanded="${open}" style="width:100%;text-align:left${open ? ';box-shadow:inset 4px 0 0 var(--c),inset 0 0 0 2px var(--c)' : ''}"><b>${C.n}</b><span class="e">${effHTML(C)}</span></button>
        ${open ? `<div class="box" style="margin:4px 0 8px"><div class="sub">${TYPES[C.t]} \u00b7 Age ${ROM[Math.min(3, C.a)]}</div><ul class="lines">${gtDescribe(C).map(l => `<li>${l}</li>`).join('')}</ul><button class="btn main" style="width:100%" data-act="gtmaus" data-c="${c}">Build ${C.n} for free</button></div>` : ''}</div>`; }).join('')}</div>`;
  }
  const skip = (EG.legal(S, pd.who) || []).some(m => m.type === 'skip');
  return `<div class="scrim center gx-pend"><div class="sheet" role="dialog" aria-modal="true"><div class="sx"><button class="close" data-act="gtpeek" aria-label="Close and look at the table">\u2715</button></div><h2 class="cin">${title}</h2><p class="sub">${gtNm(pd.who)} chooses.</p>${body}
    <div class="actions">${skip ? '<button class="btn main" data-act="gtskip">Nothing to take: continue</button>' : ''}<button class="btn alt" data-act="gtpeek">Look at the table first</button></div></div></div>`;
}
function gtOverHTML(){
  const win = (S.winner && S.winner.who) || [], sc = {};
  S.seats.forEach(s => { sc[s] = (S.score && S.score[s]) || EG.scoreOf(S, s); });
  const order = S.seats.slice().sort((a, b) => sc[b].total - sc[a].total || S.P[b].coins - S.P[a].coins);
  const best = win.length ? sc[win[0]].total : 0;
  const cats = [['mil', 'Battles', ic('shield')], ['coin', 'Coins \u00f73', coinIc('')], ['won', 'Wonder', ic('pyramid')], ['civ', 'Blue', '<i class="cc t-civ"></i>'], ['com', 'Yellow', '<i class="cc t-com"></i>'], ['gld', 'Guilds', '<i class="cc t-gld"></i>'], ['sci', 'Science', '<i class="cc t-sci"></i>'], ['tok', 'Tokens', ic('token')]];
  const cnt = v => `<span data-gtcount="${v}">${v}</span>`;
  let table;
  if(S.seats.length <= 4){
    table = `<table class="gx-sc cols"><tr><th style="width:32%"></th>${order.map(s => `<th class="${win.includes(s) ? 'win' : ''}">${gtNm(s)}</th>`).join('')}</tr>
      ${cats.map(([k, l, i]) => `<tr><td>${l}</td>${order.map(s => `<td class="${win.includes(s) ? 'win' : ''}">${cnt(sc[s][k])}</td>`).join('')}</tr>`).join('')}
      <tr class="tot"><td>Total</td>${order.map(s => `<td class="${win.includes(s) ? 'win' : ''}">${cnt(sc[s].total)}</td>`).join('')}</tr></table>`;
  } else {
    table = `<table class="gx-sc"><tr><th style="width:24%"></th>${cats.map(([k, l, i]) => `<th title="${l}">${i}</th>`).join('')}<th style="width:13%">Total</th></tr>
      ${order.map(s => `<tr class="${win.includes(s) ? 'win' : ''}"><td>${gtNm(s)}</td>${cats.map(([k]) => `<td>${cnt(sc[s][k])}</td>`).join('')}<td class="tt">${cnt(sc[s].total)}</td></tr>`).join('')}</table>
      <div class="gx-legend">${cats.map(([k, l, i]) => `<span>${i}${l}</span>`).join('')}</div>`;
  }
  const tie = win.length > 1 ? 'Equal points and equal coins.' : order.length > 1 && sc[order[1]].total === best ? 'Tied on points; more coins wins.' : `${gtPts(best)}.`;
  return `<div class="scrim center gx-hi"><div class="sheet" role="dialog" aria-modal="true"><div class="sx"><button class="close" data-act="gtoverclose" aria-label="Close">\u2715</button></div>
    <div class="banner"><svg viewBox="0 0 120 80"><g transform="translate(24 2) scale(3)">${LAUREL.replace('fill="#2f6fb5"', 'fill="#e5b44f"')}</g></svg>
    <h2 class="cin">${win.length > 1 ? gtList(win.map(gtNm)) + ' share the win!' : gtNm(win[0]) + ' wins!'}</h2><p class="sub">${tie}</p></div>${table}
    <div class="actions">${G.table ? '' : '<button class="btn won" data-act="gtrematch">Rematch</button>'}<button class="btn alt" data-act="gtoverclose">Look at the table</button><button class="btn alt" data-act="home">Home</button></div></div></div>`;
}
function gtCount(){
  if(!G || !S) return; const key = G.gid + S.v; if(gtui.cntV === key) return; gtui.cntV = key;
  document.querySelectorAll('[data-gtcount]').forEach((n, k) => { const to = +n.dataset.gtcount; if(RM || !to){ n.textContent = to; return; } n.textContent = '0'; const t0 = performance.now() + k * 18;
    const step = t => { const p = Math.min(1, Math.max(0, (t - t0) / 900)); n.textContent = Math.round(to * p * (2 - p)); if(p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
}

// ---------- sheets ----------
function gtSheetFrame(){
  const s = ui.sheet; let h = '';
  if(s.k === 'link' || String(s.k).startsWith('gl')) h = typeof gNetSheet === 'function' ? gNetSheet(s) : '';
  else if(s.k === 'confirm') h = `<h2 class="cin">${s.title}</h2><p style="padding-right:36px">${s.text}</p><div class="actions"><button class="btn main" data-act="confirmok">${s.ok}</button><button class="btn alt" data-act="close">Cancel</button></div>`;
  else if(!S) h = '';
  else if(s.k === 'gtcard') h = gtCardSheet(s);
  else if(s.k === 'gtcity') h = gtCitySheet(s.s);
  else if(s.k === 'gtcinfo') h = gtCinfoSheet(s.c, s.s);
  else if(s.k === 'gtboard') h = gtBoardSheet(s.s);
  else if(s.k === 'gttok') h = gtTokSheet(s.t);
  else if(s.k === 'gtmenu') h = gtMenuHTML();
  else if(s.k === 'gtrules') h = gtRulesHTML();
  else if(s.k === 'gtprimer') h = gtPrimerHTML(s.n || 0);
  else if(s.k === 'gtlog') h = `<h2 class="cin">Game log</h2><div>${S.log.slice().reverse().map(l => `<p style="border-bottom:1px solid #e6d5b0;padding-bottom:6px">${l.w ? '<b>' + gtNm(l.w) + '</b> ' : ''}${esc(l.t)}</p>`).join('')}</div>`;
  else if(s.k === 'gtdisc') h = `<h2 class="cin">Discard pile</h2><p class="sub">Sold cards and the last card of each age land here. The Mausoleum stage can build one for free.</p><div class="clist">${S.discard.map(c => `<div class="citem t-${CARDS[c].t}" data-act="gtcinfo" data-c="${c}" role="button" tabindex="0" style="cursor:pointer"><b>${CARDS[c].n}</b><span class="e">${effHTML(CARDS[c])}</span></div>`).join('') || '<p>Empty.</p>'}</div>`;
  const lock = !!s.lock, X = lock ? '' : '<div class="sx"><button class="close" data-act="close" aria-label="Close">\u2715</button></div>';
  const back = s.back ? '<button class="pill ghost" data-act="gtback" style="margin-bottom:8px">\u2190 Back</button>' : '';
  return `<div class="scrim gx-hi" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true">${X}${back}${h}</div></div>`;
}
function gtCardSheet(sh){
  const s = sh.s, hand = S.hands[s] || [], id = hand[sh.h];
  if(!id) return '<p>This card has moved on.</p>';
  const c = CARDS[id], p = S.P[s], live = S.phase === 'pick' && gtWait().includes(s) && gtMine(s) && s === gtui.vs;
  const q = gtQ(s, id), sq = gtSQ(s), st = gtStages(s)[p.stages];
  let box = '';
  if(q.why === 'owned') box = `<div class="box bad"><b>You already own ${c.n}.</b> You can\u2019t build a second copy, but you can still sell it or use it for your wonder.</div>`;
  else if(q.chain){ const src = p.cards.find(x => CARDS[x].chain === c.free); box = `<div class="box good">${ic('link')} <b>Free for ${gtNm(s)}</b>: you own ${src ? CARDS[src].n : 'its chain card'}, which chains into this card.${p.tok.includes('urban') ? ' Urbanism pays you 2 coins too.' : ''}</div>`; }
  else if(!c.cc && !c.cr) box = '<div class="box good"><b>Costs nothing.</b></div>';
  else {
    const lines = [], pr = EG.prodOf(S, s);
    if(c.cc) lines.push(`${c.cc} coin${c.cc > 1 ? 's' : ''} to the bank.`);
    if(c.cr){
      const have = [...c.cr].filter((r, k, a) => a.slice(0, k + 1).filter(x => x === r).length <= pr[r]);
      if(have.length) lines.push(`\u2713 Your own production covers ${resList(have.join(''))}.`);
      const buy = gtBuyText(q, s);
      if(q.ok || q.why === 'coins'){ if(buy) lines.push(`Buy ${buy}: ${[q.toL ? q.toL + ' to ' + gtNm(EG.left(S, s)) : '', q.toR ? q.toR + ' to ' + gtNm(EG.right(S, s)) : ''].filter(Boolean).join(', ')}.`); else if(!have.length || have.length < c.cr.length) lines.push('Your flexible cards cover the rest.'); }
      else lines.push(gtWhyNot(q, s, c.cr) + '.');
      if(q.disc) lines.push(`Your discounts save ${q.disc} resource${q.disc > 1 ? 's' : ''}.`);
    }
    box = `<div class="box ${q.ok ? 'good' : 'bad'}"><b>${q.ok || q.why === 'coins' ? `Building costs ${q.total} coin${q.total === 1 ? '' : 's'}` : 'Can\u2019t build it'}</b> (${gtNm(s)} has ${p.coins})<ul class="lines">${lines.map(l => `<li>${l}</li>`).join('')}</ul></div>`;
  }
  let acts = '';
  if(live){
    const bsmall = q.ok ? (q.chain ? 'free through your chain' : q.total ? gtPayText(q, s) : 'free') : gtWhyNot(q, s, c.cr);
    acts = `<div class="actions gx-opt">
      <button class="btn main" data-act="gtdo" data-h="${sh.h}" data-m="b" ${q.ok ? '' : 'disabled'}><span>Build ${c.n}${q.ok && q.total ? ' \u00b7 ' + q.total + ' coin' + (q.total > 1 ? 's' : '') : ''}</span><small>${bsmall}</small></button>
      ${st ? `<button class="btn won" data-act="gtdo" data-h="${sh.h}" data-m="w" ${sq.ok ? '' : 'disabled'}><span>Build wonder stage ${ROM[p.stages + 1]}${sq.ok && sq.total ? ' \u00b7 ' + sq.total + ' coin' + (sq.total > 1 ? 's' : '') : ''}</span><small>Cost ${costHTML({cc:0, cr:st.cr})} \u00b7 gives ${gtStEff(st)}</small><small class="gx-why">${sq.ok ? (sq.total ? gtPayText(sq, s) + '. ' : '') + 'The card is tucked under your board.' : gtWhyNot(sq, s, st.cr)}</small></button>`
        : '<button class="btn won" disabled><span>Wonder complete</span><small>All three stages are built</small></button>'}
      <button class="btn alt" data-act="gtdo" data-h="${sh.h}" data-m="s"><span>Sell for 3 coins</span><small>The card goes to the discard pile</small></button></div>`;
    if(prefs.coach){ const m = gtSuggest(s); if(m && m.i === sh.h) acts = `<p class="sub">${OWL.replace('class="owl"', 'style="width:22px;height:22px;vertical-align:-6px"')} Coach: ${m.act === 'b' ? 'build it' : m.act === 'w' ? 'use it for your wonder stage' : 'sell it'}.</p>` + acts; }
  } else if(S.phase === 'pick' && S.picks[s] && S.picks[s].i === sh.h) acts = `<p class="sub"><b>${gtNm(s)} chose this card</b> (${S.picks[s].act === 'b' ? 'build' : S.picks[s].act === 'w' ? 'wonder stage' : 'sell'}).</p>`;
  const guild = c.t === 'gld' ? (() => { const n = EG.guildCount(S, s, c.g), pts = c.g === 'wonder' ? 2 * n : c.g === 'money' ? Math.floor(n / 3) : n, coins = c.g === 'wonder' || c.g === 'money' ? 0 : n;
    return `<div class="box"><b>Right now:</b> the biggest count among ${gtNm(s)}, ${gtNm(EG.left(S, s))} and ${gtNm(EG.right(S, s))} is ${n}. Built now it pays <b>${coins} coin${coins === 1 ? '' : 's'}</b> and is worth about <b>${pts} point${pts === 1 ? '' : 's'}</b> (counted again at the end).</div>`; })() : '';
  return `<div class="shead t-${c.t}"><span class="sw"></span><div><h2 class="cin">${c.n}</h2><div class="sub">${TYPES[c.t]} \u00b7 Age ${ROM[Math.min(3, c.a)]}</div></div></div>
    <div class="big-eff">${effHTML(c)}</div><ul class="lines">${gtDescribe(c).map(l => `<li>${l}</li>`).join('')}</ul>${guild}
    <p><span class="sub">Cost:</span> ${costHTML(c) || 'free'}</p>${box}${acts}`;
}
function gtCitySheet(s){
  const p = S.P[s], sc = EG.scoreOf(S, s), pr = EG.prodOf(S, s), fl = EG.flexOf(S, s), sy = [...EG.symbols(S, s)], L = EG.left(S, s), R = EG.right(S, s);
  const order = ['raw', 'man', 'civ', 'sci', 'com', 'mil', 'gld'];
  const groups = order.map(t => { const cs = p.cards.filter(id => CARDS[id].t === t); return cs.length ? `<h3 class="cin">${TYPES[t]}s</h3><div class="clist">${cs.map(id => `<div class="citem t-${t}" data-act="gtcinfo" data-c="${id}" data-s="${s}" role="button" tabindex="0" style="cursor:pointer"><b>${CARDS[id].n}</b><span class="e">${effHTML(CARDS[id])}</span></div>`).join('')}</div>` : ''; }).join('');
  const sts = gtStages(s), home = EG.BOARDS[p.board].home;
  return `<h2 class="cin">${gtNm(s)}\u2019s city</h2><p class="sub" style="margin-top:0">${gtIsBot(s) ? 'Computer player \u00b7 ' : ''}between ${gtNm(R)} (right) and ${gtNm(L)} (left)</p>
   <div class="gx-stats"><span>${coinIc(p.coins)} coins</span><span>${vpIc(sc.total)} points so far</span><span>${ic('shield')} ${EG.shields(S, s)} shield${EG.shields(S, s) === 1 ? '' : 's'}</span></div>
   <div class="box"><b>Makes</b> (free on every build, never used up; neighbors can buy it): ${RES.map(r => `<span class="res" style="color:var(--pink)">${ic(r)}${pr[r]}</span>`).join(' ')}${fl.length ? `<br><b>Flexible</b> (only for ${gtNm(s)}): ${fl.map(f => [...f].map(r => ic(r)).join('/')).join(', ')}` : ''}</div>
   <h3 class="cin">${gtW(s)}</h3><p class="sub" style="margin-top:0">Home resource: ${ic(home)} ${RN[home]} \u00b7 ${p.stages} of 3 stages built</p>
   ${sts.map((st, k) => `<div class="gx-stl ${k < p.stages ? 'b' : k === p.stages ? 'nx' : ''}"><div><b>Stage ${ROM[k + 1]}${k < p.stages ? ' \u2713' : ''}</b><span class="e">${costHTML({cc:0, cr:st.cr})} \u2192 ${gtStEff(st)}</span><span class="sub">${gtStText(st)}</span></div></div>`).join('')}
   ${sy.length || EG.wilds(S, s) ? `<h3 class="cin">Science</h3><p>${sy.map(sciIc).join(' ')}${EG.wilds(S, s) ? ' + 1 wild' : ''} \u00b7 ${EG.sciDiff(S, s)} different = ${gtPts(EG.sciDiff(S, s) ** 2)}</p>` : ''}
   ${p.tok.length ? `<h3 class="cin">Progress tokens</h3>${p.tok.map(t => `<p>${tokIc(t)} <b>${TOKENS[t].n}</b>: ${gtTokText(t)}</p>`).join('')}` : ''}
   <h3 class="cin">Points so far</h3>
   <table class="score"><tr><td>Battles</td><td>${sc.mil}</td><td>Blue</td><td>${sc.civ}</td><td>Science</td><td>${sc.sci}</td></tr><tr><td>Coins \u00f73</td><td>${sc.coin}</td><td>Yellow</td><td>${sc.com}</td><td>Guilds</td><td>${sc.gld}</td></tr><tr><td>Wonder</td><td>${sc.won}</td><td>Tokens</td><td>${sc.tok}</td><td><b>Total</b></td><td><b>${sc.total}</b></td></tr></table>
   ${p.war.length ? `<p class="sub">Battle results: ${p.war.map(v => v > 0 ? '+' + v : '\u2212' + Math.abs(v)).join(', ')}</p>` : ''}
   ${groups || '<p>No buildings yet.</p>'}`;
}
function gtCinfoSheet(id, s){
  const c = CARDS[id], where = s ? `In ${gtNm(s)}\u2019s city` : 'In the discard pile';
  return `<div class="shead t-${c.t}"><span class="sw"></span><div><h2 class="cin">${c.n}</h2><div class="sub">${TYPES[c.t]} \u00b7 Age ${ROM[Math.min(3, c.a)]} \u00b7 ${where}</div></div></div>
    <div class="big-eff">${effHTML(c)}</div><ul class="lines">${gtDescribe(c).map(l => `<li>${l}</li>`).join('')}</ul><p><span class="sub">Cost:</span> ${costHTML(c) || 'free'}</p>`;
}
function gtBoardSheet(s){
  const p = S.P[s], sts = gtStages(s), home = EG.BOARDS[p.board].home, me = s === gtui.vs && gtMine(s), sq = gtSQ(s);
  return `<div class="shead t-won"><span class="sw"></span><div><h2 class="cin">${gtW(s)}</h2><div class="sub">${gtNm(s)}\u2019s wonder \u00b7 ${p.stages} of 3 stages</div></div></div>
   <p>Makes ${ic(home)} <b>${RN[home]}</b> from the start (neighbors can buy it). Build the three stages in order: in a round, choose <b>Build wonder stage</b> on any card in your hand. You pay the stage\u2019s cost, not the card\u2019s, and the card is tucked under the board.</p>
   ${sts.map((st, k) => `<div class="gx-stl ${k < p.stages ? 'b' : k === p.stages ? 'nx' : ''}"><div><b>Stage ${ROM[k + 1]}${k < p.stages ? ' \u2713 built' : k === p.stages ? ' \u00b7 next' : ''}</b><span class="e">${costHTML({cc:0, cr:st.cr})} \u2192 ${gtStEff(st)}</span><span class="sub">${gtStText(st)}</span></div></div>`).join('')}
   ${me && p.stages < 3 ? `<div class="box ${sq.ok ? 'good' : 'bad'}">${sq.ok ? `Stage ${ROM[p.stages + 1]} costs you <b>${sq.total ? sq.total + ' coin' + (sq.total > 1 ? 's' : '') + ' (' + gtPayText(sq, s) + ')' : 'nothing extra'}</b> right now.` : gtWhyNot(sq, s, sts[p.stages].cr) + '.'}${p.tok.includes('archi') ? ' Architecture saves 2 resources.' : ''}</div>` : ''}`;
}
function gtTokSheet(t){
  return `<div class="shead">${tokIc(t).replace('class="tk"', 'class="tk" style="width:52px;height:52px;font-size:18px"')}<div><h2 class="cin">${TOKENS[t].n}</h2><div class="sub">Progress token</div></div></div><p>${gtTokText(t)}</p><p class="sub">Earn one when you build a second card with the same science symbol.</p>`;
}
function gtMenuHTML(){
  const loc = gtLocal();
  const sw = (p, label, sub) => `<button class="row gx-row" data-act="gtpref" data-p="${p}"><span>${label}${sub ? `<br><small class="sub">${sub}</small>` : ''}</span><span class="switch ${prefs[p] ? 'on' : ''}" aria-hidden="true"></span></button>`;
  return `<h2 class="cin">Menu</h2>
   <p class="sub" style="padding-right:40px">${loc ? 'One phone: pass it around. Computer players choose on their own.' : `Table code <span class="code">${G.gid}</span> \u00b7 ${G.mySeat ? 'you are <b>' + gtNm(G.mySeat) + '</b>' : 'this device is the table: it shows every city, and choices made in the open can be made here'}`}</p>
   <div class="actions"><button class="btn alt" data-act="link">Connection</button></div>
   <h3 class="cin">Help</h3>
   ${G.table ? '' : sw('coach', 'Coach tips & suggestions') + (loc ? sw('gate', '\u201cPass the phone\u201d screen', 'Hides the last hand between players') : sw('flash', 'Flash the screen when it\u2019s my turn')) + sw('recap', 'Round recap', 'What everyone did each round')}
   <div class="actions" style="grid-template-columns:1fr 1fr">
    <button class="btn alt" data-act="gtrecap">Last round</button><button class="btn alt" data-act="gtwars" ${S.wars && Object.keys(S.wars).length ? '' : 'disabled'}>Last battles</button>
    <button class="btn alt" data-act="gtlog">Game log</button><button class="btn alt" data-act="gtdisc">Discards</button>
    <button class="btn alt" data-act="gtrules">Rules</button><button class="btn alt" data-act="gtprimer">How to play</button></div>
   <div class="actions">${G.table ? '' : '<button class="btn alt" data-act="gtrematch">Rematch: new table, same players</button>'}<button class="btn alt" data-act="home">Home: all games</button></div>`;
}
function gtRulesHTML(){
  const g = (a, b) => `<span>${a}</span><span>${b}</span>`;
  return `<h2 class="cin">Grand table rules</h2><p class="sub">3 to 7 players, three ages, everyone plays at once.</p>
  <details open><summary>A round</summary><p>Each age, everyone gets 7 cards. In each round, everyone secretly chooses one card from their hand at the same time and does one thing with it:</p>
   <ul class="lines"><li><b>Build it</b> into your city by paying its cost.</li><li><b>Build your next wonder stage</b> with it: pay the stage\u2019s cost; the card is tucked under your board.</li><li><b>Sell it</b> for 3 coins.</li></ul>
   <p>When everyone has chosen, all choices happen together. Then you pass the rest of your hand on: to the <b>left</b> in Ages I and III, to the <b>right</b> in Age II. After 6 rounds, the last card is thrown away.</p></details>
  <details><summary>Paying: resources and neighbors</summary><ul class="lines"><li>Brown and grey cards (and your board) make resources for every build. They\u2019re never used up.</li><li>Missing a resource? Buy it from a <b>neighbor</b> who makes it: <b>2 coins a unit</b>, paid to them. Some yellow cards and wonder stages make it 1 coin.</li><li>You can only buy what your two neighbors make on their brown and grey cards and boards, not their flexible yellow cards. Buying never uses it up for them.</li><li>You need all the coins up front. Coins you earn this round arrive after everyone has paid.</li><li><b>Chains:</b> some cards show a link. If you own the earlier card, the later one is free.</li><li>You can\u2019t build two copies of the same card.</li></ul></details>
  <details><summary>Battles</summary><p>At the end of each age, everyone compares shields (red cards) with both neighbors. More shields: <b>+1</b> point in Age I, <b>+3</b> in Age II, <b>+5</b> in Age III. Fewer shields: <b>\u22121</b>. Equal: nothing.</p></details>
  <details><summary>Science and progress tokens</summary><p>Green cards have science symbols. You score the number of <b>different</b> symbols squared (1, 4, 9, 16, \u2026). Your second card with the same symbol earns a progress token from the table (while any are left).</p>${Object.keys(TOKENS).map(t => `<p>${tokIc(t)} <b>${TOKENS[t].n}:</b> ${gtTokText(t)}</p>`).join('')}</details>
  <details><summary>Wonders</summary><p>Each player has a different wonder board. It makes one resource from the start and has three stages, built in order.</p>${Object.keys(EG.BOARDS).map(w => `<p><b>${WONDERS[w].n}</b> (home ${ic(EG.BOARDS[w].home)}): ${EG.BOARDS[w].stages.map((st, k) => `${ROM[k + 1]} ${costHTML({cc:0, cr:st.cr})} ${gtStText(st).replace(/\.$/, '')}`).join(' \u00b7 ')}.</p>`).join('')}</details>
  <details><summary>Guilds (purple, Age III)</summary><p>Each guild looks at your city and your two neighbors\u2019 and counts one kind of thing in whichever city has the most. Most pay that many coins when built and score that many points at the end.</p>${(EG.GUILDS || []).map(id => `<p><b>${CARDS[id].n}</b> ${costHTML(CARDS[id])}: ${gtDescribe(CARDS[id]).join(' ')}</p>`).join('')}</details>
  <details><summary>Final scoring</summary><ul class="lines"><li>Battle points</li><li>1 point for every 3 coins</li><li>Wonder stage points</li><li>Blue card points</li><li>Yellow card points</li><li>Guild points</li><li>Science: different symbols squared, plus green card points</li><li>Progress token points</li></ul><p>Most points wins. A tie goes to the player with more coins; otherwise the win is shared.</p></details>
  <details><summary>Icon guide</summary><div class="glossary">${RES.map(r => g(ic(r), RN[r])).join('')}${g(coinIc(3), 'Coins')}${g(vpIc(4), 'Points')}${g(ic('shield'), 'Shield')}${g(ic('link'), 'Free through a chain')}${g(ic('token'), 'Take a progress token')}${g(ic('grave'), 'Build from the discard pile')}${g(ic('cards'), 'Play your last card')}${g(ic('gtbot'), 'Computer player')}${Object.keys(SCN).map(s => g(sciIc(s), 'Science: ' + SCN[s])).join('')}</div></details>`;
}
const GT_PRIMER = [
  ['A big table', 'Three to seven civilizations grow side by side over three ages. Computer players can fill any seat. Most points at the end wins.'],
  ['Everyone at once', 'Each round, everyone picks one card from their hand at the same time: <b>build</b> it, use it to <b>build a wonder stage</b>, or <b>sell</b> it for 3 coins. Then the hands pass to the next player.'],
  ['Your neighbors', 'You trade with the players on your left and right. Missing a resource? Buy it from a neighbor who makes it: 2 coins a unit, and the coins go to them. The tags on your cards show what building costs you.'],
  ['Battles', 'At the end of each age you compare shields with both neighbors. Win and you score points; lose and you drop one.'],
  ['The coach helps', 'The owl suggests a move and explains the basics. Tap any card for details, and any player to look at their city.']];
function gtPrimerHTML(n){
  const [t, p] = GT_PRIMER[n];
  return `<div style="text-align:center">${OWL.replace('class="owl"', 'style="width:64px;height:64px"')}</div><h2 class="cin" style="text-align:center;padding-right:0">${t}</h2><p style="font-size:17px">${p}</p><p class="sub" style="text-align:center">${n + 1} / ${GT_PRIMER.length}</p>
   <div class="actions">${n < GT_PRIMER.length - 1 ? `<button class="btn main" data-act="gtprimer" data-n="${n + 1}">Next</button>` : '<button class="btn main" data-act="close">Let\u2019s play</button>'}${n > 0 ? `<button class="btn alt" data-act="gtprimer" data-n="${n - 1}">Back</button>` : ''}</div>`;
}

// ---------- one-phone setup ----------
function gtSetupInit(){
  const saved = LS.get('gsetup', null) || {}, bn = EG.BOT_NAMES;
  const n = Math.max(3, Math.min(7, saved.n || 4));
  const hum = Array.isArray(saved.hum) ? saved.hum.slice(0, 7) : [true];
  const names = Array.isArray(saved.names) ? saved.names.slice(0, 7) : [];
  for(let i = 0; i < 7; i++){ if(hum[i] == null) hum[i] = i === 0; if(!names[i]) names[i] = i === 0 ? (myName || 'Player 1') : 'Player ' + (i + 1); }
  if(myName) names[0] = myName;
  gtui.setup = {n, hum, names, bn};
}
function gtSetupHTML(){
  const st = gtui.setup; if(!st) return '';
  const rows = [];
  for(let i = 0; i < st.n; i++){
    const h = st.hum[i];
    rows.push(`<div class="gx-srow"><span class="no">${i + 1}</span><input type="text" maxlength="8" data-gtname="${i}" aria-label="Seat ${i + 1} name" value="${esc(h ? st.names[i] : st.bn[i])}" ${h ? '' : 'disabled'} autocomplete="off">
      <button class="gx-who ${h ? '' : 'bot'}" data-act="gttog" data-i="${i}" aria-label="Seat ${i + 1}: ${h ? 'person' : 'computer'} (tap to switch)">${ic(h ? 'gtperson' : 'gtbot')}${h ? 'Person' : 'Computer'}</button></div>`);
  }
  const nh = st.hum.slice(0, st.n).filter(Boolean).length;
  return `<div class="gx-setup"><h3 class="cin">Play on one phone</h3><p class="sub" style="margin-top:0">People pass the phone around; computer players choose on their own.</p>
   <h3 class="cin">Players</h3><div class="seg gx-n">${[3, 4, 5, 6, 7].map(k => `<button data-act="gtn" data-n="${k}" class="${st.n === k ? 'on' : ''}">${k}</button>`).join('')}</div>
   <h3 class="cin">Seats, in order around the table</h3>${rows.join('')}
   <p class="sub">${nh} ${nh === 1 ? 'person' : 'people'} and ${st.n - nh} computer${st.n - nh === 1 ? '' : 's'}. Seat 2 is on seat 1\u2019s left.</p>
   <div class="actions" style="grid-template-columns:2fr 1fr"><button class="btn won" data-act="gtgo" ${nh ? '' : 'disabled'}>${nh ? 'Start the table' : 'Add at least one person'}</button><button class="btn alt" data-act="gtsetupx">Cancel</button></div></div>`;
}
function gtSetupGo(){
  const st = gtui.setup; if(!st) return;
  const seats = EG.SEATS.slice(0, st.n), names = {}, bots = {};
  seats.forEach((s, i) => { if(st.hum[i]){ names[s] = P.cleanName(st.names[i]) || 'Player ' + (i + 1); } else { bots[s] = 1; names[s] = st.bn[i]; } });
  if(!seats.some(s => !bots[s])) return;
  LS.set('gsetup', {n:st.n, hum:st.hum, names:st.names.map((x, i) => st.hum[i] ? P.cleanName(x) || x : x)});
  gtui.setup = null; ui.sheet = null;
  gCreateLocal({n:st.n, names, bots});
  if(prefs.coach && !prefs.seen.gprimer){ prefs.seen.gprimer = 1; savePrefs(); openSheet({k:'gtprimer', n:0}); }
}

// ---------- animations after a round ----------
function gtAgeSplash(){ if(S && S.phase !== 'over') splash('Age ' + ROM[S.age], 'Hands pass ' + (S.age === 2 ? 'right' : 'left')); }
function gtFx(prev){
  if(!prev || prev === S || !S || quiet()) return;
  const key = G.gid + S.v; if(gtui.fxV === key) return; gtui.fxV = key;
  const resolved = prev.phase === 'pick' && (S.phase !== 'pick' || S.round !== prev.round || S.age !== prev.age);
  if(S.age !== prev.age && S.phase !== 'over' && !gtui.wars.length) setTimeout(gtAgeSplash, 200);
  if(!resolved || gtGateSeat()) return;
  for(const s of S.seats){
    const a = prev.P[s], b = S.P[s]; if(!a || !b) continue;
    const d = b.coins - a.coins; if(d) floatAt(document.getElementById('gtco-' + s), (d > 0 ? '+' : '\u2212') + Math.abs(d), d > 0 ? '#f7d98a' : '#ff9f86');
    if(b.stages > a.stages) sparks(document.getElementById('gtchip-' + s));
  }
  if(gtui.vs && S.P[gtui.vs].stages > prev.P[gtui.vs].stages){ const ns = document.querySelectorAll('#gtcity-' + gtui.vs + ' .wmini.built'), n = ns[ns.length - 1]; if(n){ n.classList.add('glow'); sparks(n); } }
}

// ---------- state changes ----------
function gtWarOK(){ const was = gtui.wars[0], replay = gtui.warReplay; gtui.wars = []; gtui.warReplay = false; render(); if(!replay && was && was === S.age - 1) setTimeout(gtAgeSplash, 120); }
const gtPendKey = N => N.phase === 'pending' && N.pending[0] ? N.pending[0].who + N.pending[0].k : '';
function gtResolved(P0, N){ return P0.phase === 'pick' && (N.phase !== 'pick' || N.round !== P0.round || N.age !== P0.age); }
function gSetState(N, local, back){            // back: some picks were replaced, so N may be earlier than what was on screen: no recap, battles or flash
  const same = !!(G && S && N && gtui.gid === G.gid && S.id === N.id);
  const P0 = same ? S : null;
  S = N;
  if(!same) gtReset();
  saveStore();
  const calm = quiet() || back;
  if(back){ gtui.wars = []; gtui.recap = null; clearTimeout(gtui.recapT); if(ui.sheet && ui.sheet.k === 'gtcard') ui.sheet = null; }
  if(P0){
    const ageEnd = N.age !== P0.age || (N.phase === 'over' && P0.phase !== 'over');
    if(ageEnd && !calm && N.wars && Object.keys(N.wars).length){ const a = N.wars[N.seats[0]].age; if(!gtui.wars.includes(a)){ gtui.wars = [a]; gtui.warReplay = false; } }
    if(gtResolved(P0, N)){
      gtui.csel = null;
      if(!calm && prefs.recap && !G.table){ clearTimeout(gtui.recapT); gtui.recap = {age:P0.age, round:P0.round}; gtui.recapShown = false; gtui.recapT = 0; }
    }
    if(N.phase !== P0.phase || N.round !== P0.round || gtPendKey(N) !== gtPendKey(P0)){ gtui.peek = !!G.table; gtui.csel = null; }     // (on the table a choice opens with "Choose here")
    if(N.phase === 'over' && P0.phase !== 'over') gtui.overSeen = false;
    if(!local && !calm && prefs.flash && !gtLocal() && G.mySeat && N.phase !== 'over'){
      const me = G.mySeat; if(EG.waiting(N).includes(me) && !EG.waiting(P0).includes(me)) turnFlash();
    }
  }
  const vs0 = gtui.vs;
  gtFollow();
  const sh = ui.sheet;
  if(sh && sh.k === 'gtcard' && (!P0 || sh.key !== gtKey() || sh.s !== gtui.vs || gtui.vs !== vs0 || !EG.waiting(S).includes(sh.s))) ui.sheet = null;
  if(gtGateSeat() && ui.sheet && ['gtcard', 'gtcity', 'gtcinfo', 'gtboard', 'gtdisc'].includes(ui.sheet.k)) ui.sheet = null;
  render(P0);
}

// ---------- the games list and home ----------
function gHomePanel(){
  let snd = false; try{ snd = SND.available(); }catch(e){}
  let setup = ''; try{ setup = gtui.setup ? gtSetupHTML() : ''; }catch(e){ setup = ''; }
  return `<div class="panel" style="margin-top:14px" id="gtpanel"><h3 class="cin" style="margin:0 0 4px;font-size:20px">Grand table</h3>
   <p style="margin:0 0 6px">3 to 7 players draft at the same time and pass their hands on. Computer players can fill any seat.</p>
   ${setup || '<div class="actions" style="margin-top:8px"><button class="btn won" data-act="gtsetup">Play on one phone</button></div>'}
   <div class="grid2"><button class="btn main" data-act="glhost">Host a table online</button>${snd ? '<button class="btn alt" data-act="glhostsnd">Host by sound</button>' : ''}${NEAR.on ? '<button class="btn alt" data-act="glhostnear">Host a table nearby</button>' : ''}</div>
   <p class="sub" style="margin-bottom:0">${NEAR.on ? 'To join a table, tap <b>Join nearby</b> above, or <b>Join online</b> with the host\u2019s code.' : 'To join a table, use <b>Join online</b> or <b>Join by sound</b> above with the host\u2019s code.'}</p></div>`;
}
function gTitle(g){
  try{
    const names = g.names || {}, bots = g.bots || {};
    const seats = g.started && g.n ? EG.SEATS.slice(0, g.n) : EG.SEATS.filter(s => names[s] || (g.roster || {})[s]);
    const hum = seats.filter(s => !bots[s] && !((g.roster || {})[s] && g.roster[s].bot)).map(s => names[s] || ((g.roster || {})[s] || {}).n).filter(Boolean);
    const nb = seats.length - seats.filter(s => !bots[s] && !((g.roster || {})[s] && g.roster[s].bot)).length;
    const t = (hum.length ? hum.join(', ') : 'Grand table') + (nb ? ` + ${nb} computer${nb > 1 ? 's' : ''}` : '');
    return esc(g.started ? t : 'Grand table: ' + t);
  }catch(e){ return 'Grand table'; }
}
function gSummary(g, s){
  try{
    if(!g.started){ const n = Object.keys(g.roster || g.names || {}).length; g.sum = `Lobby \u00b7 ${n} seated`; return; }
    if(!s) s = EG.replay({gid:g.gid, n:g.n, names:g.names || {}, bots:g.bots || {}, created:0, moves:g.moves || {}}).S;
    const nm2 = x => (g.names && g.names[x]) || x;
    if(s.phase === 'over'){ const w = (s.winner && s.winner.who) || []; g.sum = 'Finished: ' + (w.length > 1 ? w.map(nm2).join(' & ') + ' shared the win' : nm2(w[0]) + ' won'); return; }
    const w = EG.waiting(s).filter(x => !(s.bots || {})[x]);
    g.sum = `Age ${ROM[s.age]} \u00b7 ${s.round === 7 ? 'extra round' : 'round ' + s.round} \u00b7 ` + (w.length ? 'waiting for ' + (w.length > 2 ? w.length + ' players' : w.map(nm2).join(' & ')) : 'playing');
  }catch(e){ g.sum = g.started ? 'Grand table' : 'Lobby'; }
}

// ---------- clicks (actions starting with gt) ----------
function gClick(a, d, t, ev){
  switch(a){
    case 'gtsetup': try{ saveName(); }catch(e){} gtSetupInit(); render(); setTimeout(() => { const p = $('#gtpanel'); if(p && p.scrollIntoView) p.scrollIntoView({behavior:RM ? 'auto' : 'smooth', block:'start'}); }, 30); return true;
    case 'gtsetupx': gtui.setup = null; render(); return true;
    case 'gtn': if(gtui.setup){ gtui.setup.n = +d.n; render(); } return true;
    case 'gttog': if(gtui.setup){ const i = +d.i; gtui.setup.hum[i] = !gtui.setup.hum[i]; render(); } return true;
    case 'gtgo': gtSetupGo(); return true;
  }
  if(!G || G.kind !== 'g' || !S) return false;
  switch(a){
    case 'gtmenu': openSheet({k:'gtmenu'}); return true;
    case 'gtrules': openSheet({k:'gtrules'}); return true;
    case 'gtprimer': openSheet({k:'gtprimer', n:+(d.n || 0)}); return true;
    case 'gtlog': openSheet({k:'gtlog'}); return true;
    case 'gtdisc': openSheet({k:'gtdisc'}); return true;
    case 'gtcity': openSheet({k:'gtcity', s:d.s}); return true;
    case 'gtboard': openSheet({k:'gtboard', s:d.s, back:ui.sheet && ui.sheet.k === 'gtcity' ? ui.sheet : null}); ev && ev.stopPropagation(); return true;
    case 'gtcinfo': openSheet({k:'gtcinfo', c:d.c, s:d.s || null, back:ui.sheet && ['gtcity', 'gtdisc'].includes(ui.sheet.k) ? ui.sheet : null}); return true;
    case 'gttok': openSheet({k:'gttok', t:d.t}); return true;
    case 'gtback': if(ui.sheet && ui.sheet.back) openSheet(ui.sheet.back); else closeSheet(); return true;
    case 'gtcard': { const s = gtui.vs; if(!s || !S.hands[s] || !S.hands[s][+d.h]) return true; gtui.recap = null; openSheet({k:'gtcard', h:+d.h, s, key:gtKey()}); return true; }
    case 'gtdo': {
      const s = gtui.vs, i = +d.h, m = d.m, sh = ui.sheet;
      if(!s || !gtMine(s) || !gtWait().includes(s) || S.phase !== 'pick' || !sh || sh.k !== 'gtcard' || sh.key !== gtKey() || sh.h !== i) { closeSheet(); return true; }
      closeSheet();
      gAct({type:'pick', i, act:m}, s);
      return true; }
    case 'gtchange': { const s = d.s; if(typeof gCanChange === 'function' && gCanChange(s)){ ui.sheet = null; gChangePick(s); } return true; }
    case 'gtgate': gtui.vs = d.s || gtGateSeat() || gtui.vs; gtui.recap = null; ui.sheet = null; render(); window.scrollTo(0, 0); return true;
    case 'gtrecap': ui.sheet = null; clearTimeout(gtui.recapT); gtui.recap = {}; gtui.recapShown = false; renderLayer(); return true;
    case 'gtrecapok': gtui.recap = null; clearTimeout(gtui.recapT); renderLayer(); return true;
    case 'gtwars': ui.sheet = null; if(S.wars && Object.keys(S.wars).length){ gtui.wars = [S.wars[S.seats[0]].age]; gtui.warReplay = true; } renderLayer(); return true;
    case 'gtwarok': gtWarOK(); return true;
    case 'gtscores': gtui.overSeen = false; gtui.cntV = ''; gtui.confV = G.gid + S.v; renderLayer(); setTimeout(gtCount, 60); return true;
    case 'gtoverclose': gtui.overSeen = true; renderLayer(); return true;
    case 'gtrematch': if(G.table) return true; ui.pending = () => gRematch(); openSheet({k:'confirm', title:'Rematch?', text:gtLocal() ? 'Starts a new table with the same players on this phone. This game stays in your list.' : 'Opens a new table with you as host. The others get an invite to join it.', ok:'New table'}); return true;
    case 'gtcoachoff': prefs.coach = false; savePrefs(); render(); toastNow('Coach hidden', 'Turn it back on anytime from the menu.'); return true;
    case 'gtpref': prefs[d.p] = !prefs[d.p]; savePrefs(); gtFollow(); render(); return true;
    case 'gtpeek': gtui.peek = true; render(); return true;
    case 'gtunpeek': gtui.peek = false; render(); return true;
    case 'gtpickt': { const pd = S.pending[0]; if(pd && gtMine(pd.who)) gAct({type:'token', t:d.t}, pd.who); return true; }
    case 'gtcsel': gtui.csel = gtui.csel === d.c ? null : d.c; renderLayer(); return true;
    case 'gtmaus': { const pd = S.pending[0]; gtui.csel = null; if(pd && gtMine(pd.who)) gAct({type:'maus', c:d.c}, pd.who); return true; }
    case 'gtskip': { const pd = S.pending[0]; if(pd && gtMine(pd.who)) gAct({type:'skip'}, pd.who); return true; }
  }
  return false;
}
