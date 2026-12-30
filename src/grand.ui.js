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
.gx-hand{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:6px 0 12px;--cw:calc((min(100vw,var(--wrapw,600px)) - 44px)/4)}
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
  if(c.chain){ const u = unlocks(c.chain).filter(x => E.CARDS[x.id]); if(u.length) L.push(`Chain: lets you build ${u.map(x => x.n + ' (Age ' + ROM[Math.min(3, x.a)] + ')').join(' or ')} for free later.`); }
  if(c.free){ const s = chainSource(c.free).filter(x => E.CARDS[x.id]); if(s.length) L.push(`Free if you already own ${s.map(x => x.n).join(' or ')}.`); }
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
  const sub = over ? 'Game over' : g2() ? g2SubText() : `Age ${ROM[S.age]} \u00b7 ${S.round === 7 ? 'extra round' : 'round ' + S.round + '/6'}`;
  const mode = G.table ? ' \u00b7 table' : '';
  const top = `<header class="top gx-top"><button class="iconbtn" data-act="gtmenu" aria-label="Menu">${ic('menu')}</button>
    <h1>Marvels<small><span class="gx-wide">Grand table \u00b7 </span>${sub}${mode}</small></h1>${syncHTML()}<button class="iconbtn" data-act="gtrules" aria-label="Rules">${ic('book')}</button></header><div class="meander"></div>`;
  let h = top, hd = '';
  if(G.warn) hd += `<div class="bar2 bad"><div><b>Out of step.</b> ${esc(G.warn)}</div><button class="pill" data-act="link">Fix</button></div>`;
  if(!gtLocal() && G.net && G.net.sound && typeof SND !== 'undefined' && !SND.started) hd += `<div class="bar2"><div>Sound is off on this phone.</div><button class="pill" data-act="link">Turn on</button></div>`;
  if(!gtLocal()) hd += SYNC.banner(gBanner);
  // the rows under the top bar (.head) keep clear of an iPhone Duo's clock corner; on a big screen the hand and the city side by side
  if(G.table) h += gtTableHTML(hd);
  else {
    let mid, city;
    if(g2()){ const wk = ui.wide && vs;      // a big screen: the Great Work goes above the city, so the whole hand shows
      h += `<div class="head guard">${hd}${wk ? g2PassHTML() + g2SeatsHTML() : g2TopHTML()}</div>`; mid = g2Live(vs) ? g2HandHTML() + gtCoachHTML() + gtStatusHTML() : gtStatusHTML() + g2HandHTML() + gtCoachHTML(); city = vs ? (wk ? g2WorkHTML() : '') + g2CityHTML(vs) + g2TradeHTML(vs) : ''; }
    else { h += `<div class="head guard">${hd}${gtStripHTML()}</div>`; mid = gtStatusHTML() + gtCoachHTML() + gtHandHTML(); city = vs ? gtCityHTML(vs) + gtTradeHTML(vs) : ''; }
    h += ui.wide && city ? `<div class="pg"><div class="pg-a">${mid}</div><div class="pg-b">${city}</div></div>` : mid + city;
    h += '<div class="meander" style="margin-top:12px"></div>';
  }
  $('#app').innerHTML = `<div class="gx-main${g2() ? ' g2' : ''}">${h}</div>`;
  gtFx(prev);
}
// The table device: every city side by side, in seat order. Only what is in the open: who has chosen and who hasn't, never
// what, and no hands (nor anything worked out from them: prices, suggestions).
function gtTableHTML(hd){
  if(g2()) return g2TableHTML(hd);
  const over = S.phase === 'over', n = S.seats.length;
  const ord = [S.seats[0]]; while(ord.length < n) ord.push(gtPassTo(ord[ord.length - 1]));
  const pass = over ? '<span>The final count is in.</span>' : `<span class="gx-order">Hands pass to the ${S.age === 2 ? 'right' : 'left'}: ${ord.concat(ord[0]).map(s => `<b>${gtNm(s)}</b>`).join('<i>\u2192</i>')}</span>`;
  const toks = (S.board || []).map(t => `<button class="gx-tk" data-act="gttok" data-t="${t}" aria-label="${TOKENS[t].n}">${tokIc(t)}<span>${TOKENS[t].n}</span></button>`).join('');
  return `<div class="head guard">${hd || ''}<div class="gx-pass">${ic('gtpass', S.age === 2 ? 'flip' : '')}${pass}</div></div>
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
  if(g2()) return g2StatusHTML();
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
  if(g2()) return g2CoachText();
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
  if(g2()) return g2BarHTML();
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
  if(g2()) return g2GateHTML(s);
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
  if(g2()) return g2RecapLabel();
  const r = gtui.recap; if(r && r.age) return `Age ${ROM[r.age]}, ${r.round === 7 ? 'extra round' : 'round ' + r.round}`;
  return 'Last round';
}
function gtRecapHTML(inGate){
  if(g2()) return g2RecapHTML(inGate);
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
  if(g2()) return g2WarHTML(opaque);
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
  if(g2()) return g2PendHTML(pd);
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
  if(g2()) return g2OverHTML();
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
  else if(s.k === 'gtdisc' && g2()) h = g2DiscSheet();
  else if(s.k === 'gtwork') h = g2WorkSheet();
  else if(s.k === 'gtdisc') h = `<h2 class="cin">Discard pile</h2><p class="sub">Sold cards and the last card of each age land here. The Mausoleum stage can build one for free.</p><div class="clist">${S.discard.map(c => `<div class="citem t-${CARDS[c].t}" data-act="gtcinfo" data-c="${c}" role="button" tabindex="0" style="cursor:pointer"><b>${CARDS[c].n}</b><span class="e">${effHTML(CARDS[c])}</span></div>`).join('') || '<p>Empty.</p>'}</div>`;
  const lock = !!s.lock, X = lock ? '' : '<div class="sx"><button class="close" data-act="close" aria-label="Close">\u2715</button></div>';
  const back = s.back ? '<button class="pill ghost" data-act="gtback" style="margin-bottom:8px">\u2190 Back</button>' : '';
  return `<div class="scrim gx-hi" data-act="scrim"><div class="sheet" role="dialog" aria-modal="true">${X}${back}${h}</div></div>`;
}
function gtCardSheet(sh){
  if(g2()) return g2CardSheet(sh);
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
  if(g2()) return g2CitySheet(s);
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
  if(g2()) return g2CinfoSheet(id, s);
  const c = CARDS[id], where = s ? `In ${gtNm(s)}\u2019s city` : 'In the discard pile';
  return `<div class="shead t-${c.t}"><span class="sw"></span><div><h2 class="cin">${c.n}</h2><div class="sub">${TYPES[c.t]} \u00b7 Age ${ROM[Math.min(3, c.a)]} \u00b7 ${where}</div></div></div>
    <div class="big-eff">${effHTML(c)}</div><ul class="lines">${gtDescribe(c).map(l => `<li>${l}</li>`).join('')}</ul><p><span class="sub">Cost:</span> ${costHTML(c) || 'free'}</p>`;
}
function gtBoardSheet(s){
  if(g2()) return g2BoardSheet(s);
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
   ${g2() ? `<p class="sub">${gtOptsText({rules:2, x:S.x || 0, side:S.side || 'r'})}.</p>` : ''}<div class="actions"><button class="btn alt" data-act="link">Connection</button></div>
   <h3 class="cin">Help</h3>
   ${G.table ? '' : sw('coach', 'Coach tips & suggestions') + (loc ? sw('gate', '\u201cPass the phone\u201d screen', 'Hides the last hand between players') : sw('flash', 'Flash the screen when it\u2019s my turn')) + sw('recap', 'Round recap', 'What everyone did each round')}
   <div class="actions" style="grid-template-columns:1fr 1fr">
    <button class="btn alt" data-act="gtrecap">Last round</button><button class="btn alt" data-act="gtwars" ${S.wars && Object.keys(S.wars).length ? '' : 'disabled'}>Last battles</button>
    <button class="btn alt" data-act="gtlog">Game log</button><button class="btn alt" data-act="gtdisc">Discards</button>
    <button class="btn alt" data-act="gtrules">Rules</button><button class="btn alt" data-act="gtprimer">How to play</button></div>
   <div class="actions">${G.table ? '' : '<button class="btn alt" data-act="gtrematch">Rematch: new table, same players</button>'}<button class="btn alt" data-act="home">Home: all games</button><button class="btn alt" data-act="report">Report a problem</button></div>`;
}
function gtRulesHTML(){
  if(g2()) return g2RulesHTML();
  const g = (a, b) => `<span>${a}</span><span>${b}</span>`;
  return `<h2 class="cin">Grand table rules</h2><p class="sub">3 to 7 players, three ages, everyone plays at once.</p>
  <details open><summary>A round</summary><p>Each age, everyone gets 7 cards. In each round, everyone secretly chooses one card from their hand at the same time and does one thing with it:</p>
   <ul class="lines"><li><b>Build it</b> into your city by paying its cost.</li><li><b>Build your next wonder stage</b> with it: pay the stage\u2019s cost; the card is tucked under your board.</li><li><b>Sell it</b> for 3 coins.</li></ul>
   <p>When everyone has chosen, all choices happen together. Then you pass the rest of your hand on: to the <b>left</b> in Ages I and III, to the <b>right</b> in Age II. After 6 rounds, the last card is thrown away.</p></details>
  <details><summary>Paying: resources and neighbors</summary><ul class="lines"><li>Brown and grey cards (and your board) make resources for every build. They\u2019re never used up.</li><li>Missing a resource? Buy it from a <b>neighbor</b> who makes it: <b>2 coins a unit</b>, paid to them. Some yellow cards and wonder stages make it 1 coin.</li><li>You can only buy what your two neighbors make on their brown and grey cards and boards, not their flexible yellow cards. Buying never uses it up for them.</li><li>You need all the coins up front. Coins you earn this round arrive after everyone has paid.</li><li><b>Chains:</b> some cards show a link. If you own the earlier card, the later one is free.</li><li>You can\u2019t build two copies of the same card.</li></ul></details>
  <details><summary>Battles</summary><p>At the end of each age, everyone compares shields (red cards) with both neighbors. More shields: <b>+1</b> point in Age I, <b>+3</b> in Age II, <b>+5</b> in Age III. Fewer shields: <b>\u22121</b>. Equal: nothing.</p></details>
  <details><summary>Science and progress tokens</summary><p>Green cards have science symbols. You score the number of <b>different</b> symbols squared (1, 4, 9, 16, \u2026). Your second card with the same symbol earns a progress token from the table (while any are left).</p>${Object.keys(E.TOKENS).map(t => `<p>${tokIc(t)} <b>${TOKENS[t].n}:</b> ${gtTokText(t)}</p>`).join('')}</details>
  <details><summary>Wonders</summary><p>Each player has a different wonder board. It makes one resource from the start and has three stages, built in order.</p>${Object.keys(EG.BOARDS).filter(w => E.WONDERS[w]).map(w => `<p><b>${WONDERS[w].n}</b> (home ${ic(EG.BOARDS[w].home)}): ${EG.BOARDS[w].stages.map((st, k) => `${ROM[k + 1]} ${costHTML({cc:0, cr:st.cr})} ${gtStText(st).replace(/\.$/, '')}`).join(' \u00b7 ')}.</p>`).join('')}</details>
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
  if(g2()) return g2PrimerHTML(n);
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
  gtui.setup = {n, hum, names, bn, opts:gOpts()};
}
// The choices about the rules, on the one-phone setup and in the online lobby (gLobbyHTML). o = {rules:1|2, x:bits, side:'r'|'s'|'m'}
const gtFullOn = () => typeof EG.resOf === 'function' && typeof EG2 === 'object' && typeof EG2.newGame === 'function';
const GT_ADDONS = [[1, 'Notables', 'xntb', 'Hire people with their own talents, one before each age.'],
  [2, 'Back Alleys', 'xalley', 'Dark cards: debts, envoys who avoid battles, copied signs. One more round each age.'],
  [4, 'Great Works', 'xwork', 'A shared project each age. Enough helpers and they all gain; too few and the others pay.']];
const GT_SIDES = [['r', 'Mixed', ''], ['s', 'Sun', 'xsun'], ['m', 'Moon', 'xmoon']];
const gtIcIf = k => SYM[k] ? ic(k) : '';
function gtOptsHTML(o){
  const full = o.rules === 2, b = (k, v, on, h) => `<button type="button" class="${on ? 'on' : ''}" data-act="gtopt" data-k="${k}" data-v="${v}" aria-pressed="${!!on}">${h}</button>`;
  return `<div class="gx-opts"><h3 class="cin">Rules</h3><div class="seg">${b('rules', 2, full, 'Full')}${b('rules', 1, !full, 'Short')}</div>
   <p class="sub">${full ? 'Seven resources, two-sided wonders and more cards. Matching science signs score most. The add-ons need these rules.' : 'Five resources, shorter costs and progress tokens. Good for a first game.'}</p>
   ${full ? `<h3 class="cin">Wonder sides</h3><div class="seg gx-seg3">${GT_SIDES.map(([v, n, i]) => b('side', v, o.side === v, gtIcIf(i) + n)).join('')}</div>
   <p class="sub">${o.side === 's' ? 'Everyone plays the sun side: three stages, easy to read.' : o.side === 'm' ? 'Everyone plays the moon side: two to four stages with unusual powers.' : 'Each wonder is dealt sun side up (simpler) or moon side up (unusual powers).'}</p>
   <h3 class="cin">Add-ons</h3>${GT_ADDONS.map(([bit, n, i, t]) => `<button type="button" class="row gx-row gx-add" data-act="gtopt" data-k="x" data-v="${bit}" role="switch" aria-checked="${!!(o.x & bit)}">${SYM[i] ? `<span class="gx-ai">${ic(i)}</span>` : ''}<span class="tx"><b>${n}</b><small class="sub">${t}</small></span><span class="switch ${o.x & bit ? 'on' : ''}" aria-hidden="true"></span></button>`).join('')}` : ''}</div>`;
}
function gtOptsText(o){
  if(o.rules !== 2) return 'Short rules';
  const a = GT_ADDONS.filter(([b]) => o.x & b).map(x => x[1]);
  return 'Full rules, ' + (o.side === 's' ? 'sun sides' : o.side === 'm' ? 'moon sides' : 'mixed wonder sides') + (a.length ? ', with ' + gtList(a) : ', no add-ons');
}
function gtOptsSet(o, k, v){
  const n = Object.assign({}, o);
  if(k === 'rules') n.rules = +v; else if(k === 'side') n.side = v; else if(k === 'x') n.x = (n.x || 0) ^ +v;
  return n;
}
function gtOptClick(k, v){
  if(G && G.kind === 'g' && !G.started && G.role === 'host' && !ui.home){ gHostOpts(gtOptsSet(gOptsOf(G), k, v)); return; }
  const st = gtui.setup; if(!st) return;
  // the short rules have no add-ons; going back to the full rules in the same setup brings the choices back
  if(k === 'rules' && +v === 1 && st.opts.rules === 2) st.had = st.opts;
  st.opts = gCleanOpts(k === 'rules' && +v === 2 && st.opts.rules !== 2 && st.had ? st.had : gtOptsSet(st.opts, k, v));
  gSaveOpts(st.opts); render();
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
   ${gtFullOn() ? gtOptsHTML(st.opts) : ''}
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
  gCreateLocal(Object.assign({n:st.n, names, bots}, gtFullOn() ? st.opts : {rules:1}));
  const pk = g2() ? 'gprimer2' : 'gprimer'; if(prefs.coach && !prefs.seen[pk]){ prefs.seen[pk] = 1; savePrefs(); openSheet({k:'gtprimer', n:0}); }
}

// ---------- animations after a round ----------
function gtAgeSplash(){
  if(g2()) return g2Splash(); if(S && S.phase !== 'over') splash('Age ' + ROM[S.age], 'Hands pass ' + (S.age === 2 ? 'right' : 'left')); }
function gtFx(prev){
  if(!prev || prev === S || !S || quiet()) return;
  const key = G.gid + S.v; if(gtui.fxV === key) return; gtui.fxV = key;
  const resolved = (prev.phase === 'pick' || (g2() && prev.phase === 'recruit')) && (S.phase !== 'pick' || S.round !== prev.round || S.age !== prev.age);
  if((S.age !== prev.age || (g2() && prev.phase === 'recruit' && S.phase === 'pick')) && S.phase !== 'over' && !gtui.wars.length) setTimeout(gtAgeSplash, 200);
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
function gtResolved(P0, N){ if(N.rules === 2) return g2SimPhase(P0.phase) && (N.phase !== P0.phase || N.round !== P0.round || N.age !== P0.age); return P0.phase === 'pick' && (N.phase !== 'pick' || N.round !== P0.round || N.age !== P0.age); }
function gSetState(N, local, back){            // back: some picks were replaced, so N may be earlier than what was on screen: no recap, battles or flash
  const same = !!(G && S && N && gtui.gid === G.gid && S.id === N.id);
  const P0 = same ? S : null;
  S = N;
  if(!same) gtReset();
  saveStore();
  const calm = quiet() || back;
  if(back){ gtui.wars = []; gtui.recap = null; clearTimeout(gtui.recapT); if(ui.sheet && ui.sheet.k === 'gtcard') ui.sheet = null; }
  if(P0){
    const ageEnd = N.rules === 2 ? g2WarAge(N) !== g2WarAge(P0) : N.age !== P0.age || (N.phase === 'over' && P0.phase !== 'over');
    if(ageEnd && !calm && N.wars && Object.keys(N.wars).length){ const a = N.rules === 2 ? g2WarAge(N) : N.wars[N.seats[0]].age; if(!gtui.wars.includes(a)){ gtui.wars = [a]; gtui.warReplay = false; } }
    if(gtResolved(P0, N)){
      gtui.csel = null;
      if(!calm && prefs.recap && !G.table && P0.phase !== 'draft'){ clearTimeout(gtui.recapT); gtui.recap = {age:P0.age, round:P0.round, phase:P0.phase, extra:P0.extra}; gtui.recapShown = false; gtui.recapT = 0; }
    }
    if(N.phase !== P0.phase || N.round !== P0.round || gtPendKey(N) !== gtPendKey(P0)){ gtui.peek = !!G.table; gtui.csel = gtui.swap = null; }     // (on the table a choice opens with "Choose here")
    if(N.phase === 'over' && P0.phase !== 'over') gtui.overSeen = false;
    if(!local && !calm && prefs.flash && !gtLocal() && G.mySeat && N.phase !== 'over'){
      const me = G.mySeat; if(EG.waiting(N).includes(me) && !EG.waiting(P0).includes(me)) turnFlash();
    }
  }
  const vs0 = gtui.vs;
  gtFollow();
  const sh = ui.sheet;
  if(sh && sh.k === 'gtcard' && (!P0 || sh.key !== gtKey() || sh.s !== gtui.vs || gtui.vs !== vs0 || !EG.waiting(S).includes(sh.s))) ui.sheet = null;
  if(gtGateSeat() && ui.sheet && ['gtcard', 'gtcity', 'gtcinfo', 'gtboard', 'gtdisc', 'gtwork'].includes(ui.sheet.k)) ui.sheet = null;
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
    if(!g.started){ const n = Object.keys(g.roster || g.names || {}).length; g.sum = `Lobby \u00b7 ${n} seated`; g.over = false; g.wait = []; return; }
    if(!s && g.rules === 2) s = EG.replay(gRec(g)).S;
    if(!s) s = EG.replay({gid:g.gid, n:g.n, names:g.names || {}, bots:g.bots || {}, created:0, moves:g.moves || {}}).S;
    const nm2 = x => (g.names && g.names[x]) || x;
    g.over = s.phase === 'over'; g.wait = g.over ? [] : EG.waiting(s).filter(x => !(s.bots || {})[x]);
    if(s.phase === 'over'){ const w = (s.winner && s.winner.who) || []; g.sum = 'Finished: ' + (w.length > 1 ? w.map(nm2).join(' & ') + ' shared the win' : nm2(w[0]) + ' won'); return; }
    const w = EG.waiting(s).filter(x => !(s.bots || {})[x]);
    const wait = w.length ? 'waiting for ' + (w.length > 2 ? w.length + ' players' : w.map(nm2).join(' & ')) : 'playing';
    if(s.rules === 2){ g.sum = (s.phase === 'draft' ? 'Choosing Notables' : s.phase === 'recruit' ? `Before Age ${ROM[s.age]}` : `Age ${ROM[s.age]} \u00b7 ${s.extra ? 'extra round' : 'round ' + s.round}`) + ' \u00b7 ' + wait; return; }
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
    case 'gtopt': gtOptClick(d.k, d.v); return true;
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
    case 'gtcard': { const s = gtui.vs; if(!s || !(g2() ? g2Hand(s) : S.hands[s] || [])[+d.h]) return true; gtui.recap = null; openSheet({k:'gtcard', h:+d.h, s, key:gtKey()}); return true; }
    case 'gtdo': {
      const s = gtui.vs, i = +d.h, m = d.m, sh = ui.sheet;
      if(!s || !gtMine(s) || !gtWait().includes(s) || (g2() ? !g2Sim() : S.phase !== 'pick') || !sh || sh.k !== 'gtcard' || sh.key !== gtKey() || sh.h !== i) { closeSheet(); return true; }
      closeSheet();
      gAct({type:'pick', i, act:m}, s);
      return true; }
    case 'gtchange': { const s = d.s; if(typeof gCanChange === 'function' && gCanChange(s)){ ui.sheet = null; gChangePick(s); } return true; }
    case 'gtgate': gtui.vs = d.s || gtGateSeat() || gtui.vs; gtui.recap = null; ui.sheet = null; render(); window.scrollTo(0, 0); return true;
    case 'gtrecap': ui.sheet = null; clearTimeout(gtui.recapT); gtui.recap = {}; gtui.recapShown = false; renderLayer(); return true;
    case 'gtrecapok': gtui.recap = null; clearTimeout(gtui.recapT); renderLayer(); return true;
    case 'gtwars': ui.sheet = null; if(S.wars && Object.keys(S.wars).length){ gtui.wars = [g2() ? g2WarAge(S) : S.wars[S.seats[0]].age]; gtui.warReplay = true; } renderLayer(); return true;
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
    case 'gtwork': openSheet({k:'gtwork'}); return true;
    case 'gtdebt': { const pd = S.pending[0]; if(pd && gtMine(pd.who)) gAct({type:'debt', pay:+d.p}, pd.who); return true; }
    case 'gtswapg': gtui.swap = Object.assign({}, gtui.swap, {give:d.c}); renderLayer(); return true;
    case 'gtswapt': gtui.swap = Object.assign({}, gtui.swap, {take:d.c, from:d.d}); renderLayer(); return true;
    case 'gtswap': { const pd = S.pending[0], o = gtui.swap || {}; if(pd && o.give && o.take && gtMine(pd.who)) gAct({type:'swap', give:o.give, take:o.take, from:o.from}, pd.who); return true; }
    case 'gtskip': { const pd = S.pending[0]; if(pd && gtMine(pd.who)) gAct({type:'skip'}, pd.who); return true; }
  }
  return false;
}

// ===== GRAND TABLE, FULL RULES (S.rules === 2): screens =====
// The short rules keep every function above as it is; each of those hands over to its g2 twin when the table has the full rules.
// Everything read from the engine that is particular to the full rules goes through this first block (docs/FULL-ENGINE.md).
const g2 = () => !!S && S.rules === 2;
const g2x = b => !!(S && S.x & b);                         // 1 Notables, 2 Back Alleys, 4 Great Works
const G2RES = () => [...EG.resOf(S)];
const g2Desc = (kind, id, k) => { try{ return esc(EG.describe(kind, id, k)); }catch(e){ return ''; } };
const g2Board = s => EG.BOARDS[S.P[s].board];
const g2W = s => { try{ return EG.boardName(S.P[s].board); }catch(e){ return 'Wonder'; } };
const g2Extra = () => S.phase === 'pick' && !!S.extra;       // the round for a last card, for those who may play it
const g2SimPhase = p => p === 'pick' || p === 'draft' || p === 'recruit';
const g2Sim = () => g2SimPhase(S.phase);
const g2Work = () => S.work ? EG.WORKS[S.work.id] : null;
const g2Hand = s => (S.phase === 'recruit' ? S.P[s].hold : S.hands[s]) || [];      // what this player chooses from right now
const g2Q = (s, act, i) => { try{ return EG.quoteFor(S, s, act, i); }catch(e){ return {ok:false, why:'none', total:0, cc:0, toL:0, toR:0, buy:{L:{}, R:{}}}; } };
const g2Cost = (id, k) => EG.BOARDS[id].stages[k].cr;
const g2Coins = n => n + (n === 1 ? ' coin' : ' coins');
const g2Lines = t => (t.match(/[^.]+\.(?:\s|$)/g) || [t]).map(x => x.trim());
// the points of a sentence that matter when choosing (without "Later you can build...")
const g2Gist = t => g2Lines(t).filter(x => !/^(Later you can|Free if you)/.test(x)).join(' ');

// ---------- pictures (drawn once each) ----------
const g2Pics = new Map();
function g2Art(fn, ...a){
  const k = fn + '|' + a.join('|'); if(g2Pics.has(k)) return g2Pics.get(k);
  let h = ''; try{ h = typeof ART[fn] === 'function' ? ART[fn](...a) : ''; }catch(e){ h = ''; }
  h = h.replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" '); g2Pics.set(k, h); return h;
}
const g2Pic = (h, cls = '') => `<span class="g2-pic ${cls}">${h}</span>`;
const g2WPic = s => g2Pic(g2Art('wonder', EG.BOARDS[S.P[s].board].w, EG.BOARDS[S.P[s].board].side));
const g2WorkPic = w => g2Pic(g2Art('work', w.age, w.id));
const g2Bust = id => g2Pic(g2Art('bust', id, ''));
const g2Side = side => side === 'm' ? `${gtIcIf('xmoon')} Moon side` : `${gtIcIf('xsun')} Sun side`;
// a faint building behind each card, by its kind
const G2BACK = {
 raw:'<path d="M4 58L26 26l14 14 16-26 40 44z"/>', man:'<path d="M12 58V30l16-10v10l16-10v10l16-10v38z"/><path d="M68 58V10h12v48z"/>',
 civ:'<path d="M8 24L50 4l42 20v5H8zM12 53h76v5H12z"/><path d="M16 31h8v20h-8zM34 31h8v20h-8zM58 31h8v20h-8zM76 31h8v20h-8z"/>',
 sci:'<path d="M18 58V38a32 32 0 0 1 64 0v20z"/><path d="M47 2h6v10h-6z"/>', com:'<path d="M8 26L20 8h60l12 18z"/><path d="M14 30h6v28h-6zM80 30h6v28h-6zM24 44h52v14H24z"/>',
 mil:'<path d="M14 58V14h10v8h8v-8h10v8h16v-8h10v8h8v-8h10v44H58V44a8 8 0 0 0-16 0v14z"/>', gld:'<path d="M50 4l36 14v40H14V18z"/>',
 aly:'<path d="M4 58V20l18-12 18 12v38zM60 58V20l18-12 18 12v38zM40 30c0-8 20-8 20 0v6c0-6-20-6-20 0z"/>'};
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(G2BACK).map(([k, v]) => `<symbol id="i-gtb-${k}" viewBox="0 0 100 60"><g fill="currentColor">${v}</g></symbol>`).join('')}</defs></svg>`);
const g2Back = t => G2BACK[t] ? `<span class="bk"><svg viewBox="0 0 100 60" aria-hidden="true"><use href="#i-gtb-${t}"/></svg></span>` : '';

// ---------- seats around the table ----------
// You in the middle, your left neighbour on your left: the hands really travel the way the arrow points.
function g2Order(){
  const n = S.seats.length, vs = gtui.vs; if(!vs) return S.seats.slice();
  const L = Math.floor((n - 1) / 2), out = [vs]; let a = vs, b = vs;
  for(let k = 0; k < L; k++){ a = EG.left(S, a); out.unshift(a); }
  while(out.length < n){ b = EG.right(S, b); out.push(b); }
  return out;
}
const g2Pips = (have, all) => '<i class="on"></i>'.repeat(have) + '<i></i>'.repeat(Math.max(0, all - have));
function g2State(s){                                       // the little badge on a seat
  const pd = S.phase === 'pending' && S.pending[0];
  if(pd) return pd.who === s ? '<span class="st ch" role="img" aria-label="is choosing">\u2026</span>' : '';
  if(!g2Sim() || !g2In(s)) return '';
  return gtWait().includes(s) ? '<span class="st wait" role="img" aria-label="still choosing"><i></i><i></i><i></i></span>' : '<span class="st ok" role="img" aria-label="has chosen">\u2713</span>';
}
const g2In = s => S.phase !== 'pick' || S.inRound.includes(s);
function g2Flags(s){                                       // what the add-ons put in front of a player
  const p = S.P[s], f = [];
  if(g2x(4) && S.work && S.work.join.includes(s)) f.push(`<span title="Joined the Work">${ic('xjoin')}</span>`);
  if(g2x(2) && p.truce) f.push(`<span title="Envoy: sits out the next battles">${ic('xenvoy')}</span>`);
  if(g2x(2) && p.debt) f.push(`<span title="Debt">${ic('xdebt')}${p.debt}</span>`);
  return f.join('');
}
let g2Pen = null;
function g2Wide(t, font){                                  // how wide a name gets
  try{ g2Pen = g2Pen || document.createElement('canvas').getContext('2d'); g2Pen.font = font; return g2Pen.measureText(t).width; }catch(e){ return t.length * 7; }
}
const g2Small = '800 11px "Alegreya Sans"';
const g2Nm = (s, px, w) => g2Wide(gtNm(s), `700 ${px}px Cinzel`) > w - 2 ? `<span class="g2-sn">${gtNm(s)}</span>` : gtNm(s);   // a name in w pixels, in the narrow letters if it needs them
function g2SeatsHTML(){
  const gap = innerWidth < 360 ? 3 : 5, cw = (($('#app') ? $('#app').clientWidth : Math.min(600, innerWidth)) - 20 - crPx() + gap) / S.seats.length - gap, big = `700 ${S.seats.length < 5 ? 14 : 12}px Cinzel`, small = S.seats.some(s => g2Wide(gtNm(s).toUpperCase(), big) > cw - 4);
  const xs = S.seats.length > 4 && S.seats.some(s => g2Wide(gtNm(s), g2Small) - gtNm(s).length * .2 > cw);
  const vs = gtui.vs, n = S.seats.length, L = vs && EG.left(S, vs), R = vs && EG.right(S, vs);
  const flags = S.seats.some(s => g2Flags(s)), chips = g2Order().map(s => {
    const p = S.P[s], sc = EG.scoreOf(S, s), sts = g2Board(s).stages.length, out = !g2In(s);
    const tag = s === vs ? '<span class="nbt you">you</span>' : s === L ? '<span class="nbt">left</span>' : s === R ? '<span class="nbt">right</span>' : '';
    return `<button class="g2-seat ${s === vs ? 'me' : ''} ${s === L || s === R ? 'nb' : ''} ${out ? 'out' : ''}" data-act="gtcity" data-s="${s}" id="gtchip-${s}" aria-label="${gtNm(s)}: ${p.coins} coins, ${sc.total} points, ${EG.shields(S, s)} shields, ${p.stages} of ${sts} stages">
      ${g2WPic(s)}${gtIsBot(s) ? `<span class="bot">${ic('gtbot')}</span>` : ''}${g2State(s)}<span class="n">${gtNm(s)}</span>
      <span class="v"><span id="gtco-${s}">${coinIc(p.coins)}</span>${vpIc(sc.total)}</span><span class="v">${ic('shield')}${EG.shields(S, s)}</span>
      <span class="pp">${g2Pips(p.stages, sts)}</span>${flags ? `<span class="fl">${g2Flags(s)}</span>` : ''}${tag}</button>`;
  }).join('');
  return `<div class="g2-seats ${n < 5 ? 'few' : ''} ${small ? xs ? 'sn xs' : 'sn' : ''}" style="--n:${n}">${chips}</div>`;
}
function g2PassHTML(){
  const vs = gtui.vs, left = S.phase === 'draft' || S.age !== 2, to = vs && (left ? EG.left(S, vs) : EG.right(S, vs)), from = vs && (left ? EG.right(S, vs) : EG.left(S, vs));
  const last = S.last && Object.keys(S.last).length ? '<button class="gx-link" data-act="gtrecap">Last round</button>' : '';
  if(S.phase === 'over') return `<div class="g2-pass"><span>The final count is in. Tap a player to see their city.</span>${last}</div>`;
  const go = left ? 'left' : 'right';
  const txt = S.phase === 'recruit' ? `Hands will pass <b>${go}</b> in Age ${ROM[S.age]}` : vs ? `${S.phase === 'draft' ? 'People' : 'Hands'} pass <b>${go}</b>: to <b>${gtNm(to)}</b>, from <b>${gtNm(from)}</b>` : `${S.phase === 'draft' ? 'People' : 'Hands'} pass <b>${go}</b>`;
  return `<div class="g2-pass"><span class="arr ${left ? '' : 'r'}" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 12H5M11 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>${txt}</span>${last}</div>`;
}

// ---------- effects as icons, words from the engine ----------
const G2RAW = 'WCSI', G2MAN = 'GPL';
const g2Or = l => l.length > 4 ? '<b class="g2-any">any</b>' : [...l].map(r => ic(r)).join('<em>/</em>');
const g2Ei = l => `<span class="g2-ei${l.length > 3 && l.length < 5 ? ' f4' : ''}">${g2Or(l)}</span>`;                                       // either/or, neighbours can buy it
const g2Fl = l => `<span class="g2-ei own${l.length === 4 ? ' f4' : ''}" title="Only for the owner">${g2Or(l)}</span>`;               // either/or, only its owner
const g2Sw = (t, x = '') => `<i class="cc t-${t}">${x}</i>`;
const g2Kind = k => k === 'stage' ? ic('pyramid') : k === 'win' ? `<span class="g2-vs up">${ic('gtswords')}</span>` : k === 'loss' ? `<span class="g2-vs dn">${ic('gtswords')}</span>`
  : k === 'set' ? '<i class="cc t-sci">3</i>' : k === 'hue' ? '<i class="cc g2-hue"></i>' : k === 'rmg' ? g2Sw('raw') + g2Sw('man') + g2Sw('gld') : k === 'coin' ? coinIc('') : g2Sw(k);
const g2Who = w => w === 'nb' ? '<small class="g2-who" title="both neighbors">\u25c2\u25b8</small>' : w === 'all' ? '<small class="g2-who" title="you and both neighbors">\u25c2\u25cf\u25b8</small>' : '';
const g2Goods = l => l.length === 7 ? g2Sw('raw') + g2Sw('man') : l === G2RAW ? g2Sw('raw') : l === G2MAN ? g2Sw('man') : [...l].map(r => ic(r)).join('');
const g2Each = (e, face) => `<span class="g2-per">${face}<em>/</em>${e.div ? coinIc(e.div) : g2Kind(e.k)}${g2Who(e.who)}</span>`;
function g2Eff(o){
  const p = [];
  if(o.prod) p.push([...o.prod].map(r => ic(r)).join(''));
  if(o.either) p.push(g2Ei(o.either));
  if(o.flex) p.push(g2Fl(o.flex));
  if(o.fix) p.push(`<span class="g2-per">${o.fix.L ? ic('xleft') : ''}${o.fix.R ? ic('xright') : ''}${g2Goods(o.fix.L || o.fix.R)}</span>`);
  if(o.less) p.push(Object.entries(o.less).map(([k, n]) => k === 'stage' ? `<span class="g2-per">${ic('pyramid')}<b>\u2212${n}</b></span>` : g2Sw(k, '\u2212' + n)).join(''));
  if(o.sh) p.push(o.sh > 3 ? `<span class="g2-per">${ic('shield')}<b>\u00d7${o.sh}</b></span>` : ic('shield').repeat(o.sh));
  if(o.sci) p.push(sciIc(o.sci));
  if(o.wild) p.push(ic('xwildsci'));
  if(o.mask) p.push(ic('xmask'));
  if(o.coins) p.push(coinIc(o.coins));
  if(o.per) p.push(g2Each(o.per, coinIc(o.per.n)));
  if(o.on) p.push(Object.entries(o.on).map(([k, n]) => `<span class="g2-per">${k === 'chain' ? ic('link') : g2Kind(k)}<em>\u2192</em>${coinIc(n)}</span>`).join(''));
  if(o.toll) p.push(`<span class="g2-per">${ic('xleft')}${ic('xright')}<em>\u2192</em>${coinIc('+' + o.toll)}</span>`);
  if(o.sell) p.push(`<span class="g2-per">${ic('cards')}<em>\u2192</em>${coinIc('+' + o.sell)}</span>`);
  if(o.levy) p.push(`<span class="g2-per">${coinIc(o.levy.n, true)}${o.levy.per ? '<em>/</em>' + g2Kind(o.levy.per) : ''}${o.levy.who === 'nb' ? g2Who('nb') : '<small class="g2-who">all</small>'}</span>`);
  if(o.owe) p.push(ic('xdebt').repeat(o.owe));
  if(o.envoy) p.push(ic('xenvoy'));
  if(o.maus) p.push(ic('grave'));
  if(o.swap) p.push(`<span class="g2-per">${g2Sw('raw')}<em>\u21c4</em>${g2Sw('raw')}</span>`);
  if(o.both) p.push(`<span class="g2-per">${ic('cards')}<em>\u2192</em>${ic('xfree')}</span>`);
  if(o.last) p.push(`<span class="g2-per">${ic('cards')}<b>7</b></span>`.replace('<b>7</b>', '<b>+1</b>'));
  if(o.free1) p.push(ic('xfree'));
  if(o.shrug) p.push(`<span class="g2-per">${ic('gtswords')}<b>0</b></span>`);
  if(o.hoard) p.push(`<span class="g2-per">${vpIc(1)}<em>/</em>${coinIc(2)}</span>`);
  if(o.copyg) p.push(ic('xcopy'));
  if(o.vp) p.push(vpIc(o.vp));
  if(o.ep) p.push(g2Each(o.ep, vpIc(o.ep.n)));
  return p.join(' ');
}
const g2Two = o => {                                       // a wide effect and something beside it: smaller icons on a small card
  const wide = ['per', 'ep', 'toll', 'sell', 'fix', 'on'].filter(k => o[k]).length + (o.levy && o.levy.per ? 1 : 0) + ['either', 'flex'].filter(k => o[k] && o[k].length < 5).length + (o.sh === 3 ? 1 : 0);
  const more = ['vp', 'coins', 'sci', 'wild', 'mask', 'less', 'envoy', 'maus', 'owe', 'prod', 'swap'].filter(k => o[k]).length + (o.levy && !o.levy.per ? 1 : 0) + (o.sh && o.sh !== 3 ? 1 : 0);
  return wide > 1 || wide === 1 && more > 0;
};
const g2CostHTML = c => (c.cc ? coinIc(c.cc) : '') + [...(c.cr || '')].map(r => ic(r)).join('');
const g2TypeName = c => (c.t === 'aly' ? 'Dark card' : c.t === 'ntb' ? 'Notable' : TYPES[c.t]) + (c.t === 'ntb' ? '' : ' \u00b7 Age ' + ROM[Math.min(3, c.a)]);
const G2ORDER = ['raw', 'man', 'civ', 'sci', 'com', 'mil', 'gld', 'aly'];
const G2TN = {raw:'Raw materials', man:'Goods', civ:'Blue: civic', sci:'Green: science', com:'Yellow: trade', mil:'Red: military', gld:'Purple: guilds', aly:'Dark cards'};
const g2Built = p => G2ORDER.map(t => p.cards.filter(id => CARDS[id].t === t).map(id => `<span class="tb t-${t}" title="${CARDS[id].n}"><b>${CARDS[id].n}</b><i>${g2Eff(CARDS[id])}</i></span>`).join('')).join('');
const g2Counts = p => G2ORDER.map(t => { const n = p.cards.filter(id => CARDS[id].t === t).length; return n ? g2Sw(t, n) : ''; }).join('');
function g2MakesHTML(s, all){                              // what a city makes: fixed, either/or, and what only its owner may use
  const pr = EG.prodOf(S, s), ei = EG.eitherOf(S, s), fl = EG.flexOf(S, s), r = G2RES().filter(x => all || pr[x]);
  return r.map(x => `<span class="res ${pr[x] ? '' : 'zero'}" title="${RN[x]}">${ic(x)}${pr[x] || 0}</span>`).join('') + ei.map(g2Ei).join('') + fl.map(g2Fl).join('');
}
function g2SciHTML(s, big){                                // three fields: how many, and what they score together
  const y = EG.symbols(S, s), sc = EG.scoreOf(S, s).sci, extra = (y.wild || 0) + (y.mask || 0);
  if(!big && !['quill', 'compass', 'wheel'].some(k => y[k]) && !extra) return '';
  return `<span class="g2-sci">${['quill', 'compass', 'wheel'].map(k => `<span class="g2-sc ${y[k] ? '' : 'zero'}" title="${EG2.SIGN_NAME[k]}">${sciIc(k)}${y[k] || 0}</span>`).join('')}${y.wild ? `<span class="g2-sc" title="Any sign">${ic('xwildsci')}${y.wild}</span>` : ''}${y.mask ? `<span class="g2-sc" title="Copied sign">${ic('xmask')}${y.mask}</span>` : ''}<span class="g2-sc tot">= ${vpIc(sc)}</span></span>`;
}

// ---------- prices and reasons ----------
function g2Lack(s, cr){                                    // resources nobody at hand can supply enough of
  const L = EG.left(S, s), R = EG.right(S, s), pr = [s, L, R].map(x => EG.prodOf(S, x)), mk = EG.flexOf(S, s).concat(...[s, L, R].map(x => EG.eitherOf(S, x))), need = {};
  for(const r of cr) need[r] = (need[r] || 0) + 1;
  return Object.keys(need).filter(r => need[r] > pr.reduce((a, x) => a + (x[r] || 0), 0) + mk.filter(m => m.includes(r)).length).map(r => RN[r].toLowerCase());
}
function g2Why(q, s, cr){
  switch(q.why){
    case 'owned': return 'You already have this card';
    case 'done': return 'All stages are built';
    case 'nowork': return 'No Great Work is open';
    case 'joined': return 'You already joined this Work';
    case 'used': return 'Free build already used in this age';
    case 'coins': return `Costs ${g2Coins(q.total)}, you have ${S.P[s].coins}`;
    case 'resources': { const l = g2Lack(s, cr || ''); return l.length ? `You and your neighbors don\u2019t make enough ${gtList(l)}` : 'Not enough resources, even with your neighbors\u2019'; }
  }
  return 'Not possible now';
}
const g2Total = q => q.total ? g2Coins(q.total) : 'free';
function g2PayLine(q, s){                                  // who gets what, and for what
  const p = [], b = (o, x, n) => { const e = Object.entries(x || {}); if(n) p.push(`${n} to ${gtNm(o)}${e.length ? ' for ' + e.map(([r, k]) => (k > 1 ? k + ' ' : '') + RN[r].toLowerCase()).join(' and ') : ''}`); };
  b(EG.left(S, s), q.buy && q.buy.L, q.toL); b(EG.right(S, s), q.buy && q.buy.R, q.toR);
  if(q.cc) p.push(`${q.cc} to the bank`);
  return p.join(', ');
}

// ---------- the top of the screen ----------
function g2SubText(){
  if(S.phase === 'draft') return `Notables ${Math.min(3, S.round)}/3`;
  if(S.phase === 'recruit') return `Before Age ${ROM[S.age]}`;
  return `Age ${ROM[S.age]} \u00b7 ${S.extra ? 'extra round' : 'round ' + S.round + '/' + S.rounds}`;
}
const g2TopHTML = () => g2PassHTML() + g2SeatsHTML() + g2WorkHTML();
function g2WorkHTML(){
  if(!g2x(4) || !S.work) return '';
  const w = g2Work(), j = S.work.join, vs = gtui.vs, inIt = vs && j.includes(vs), done = j.length >= S.work.need;
  return `<button class="g2-work ${done ? 'done' : ''}" data-act="gtwork" aria-label="Great Work: ${w.n}, ${j.length} of ${S.work.need} have joined">${g2WorkPic(S.work)}<span class="tx"><b>${w.n}</b><small class="ef">${g2Eff(w)}<span class="jc">${ic('xjoin')}${coinIc(S.work.cost)}</span></small></span>
    <span class="cnt"><span class="g2-pips">${g2Pips(Math.min(j.length, S.work.need), S.work.need)}</span>${inIt ? 'you joined' : j.length + ' of ' + S.work.need}</span></button>`;
}

// ---------- the choices: hand, draft, hiring ----------
const g2SugMemo = {S:null, s:null, m:null};
function g2Suggest(s){                                     // the coach's idea, worked out once per position
  if(g2SugMemo.S === S && g2SugMemo.s === s) return g2SugMemo.m;
  let m = null; try{ m = EG.botMove(S, s); }catch(e){ m = null; }
  if(m && g2Sim() && (m.type !== 'pick' || !g2Hand(s)[m.i])) m = null;
  Object.assign(g2SugMemo, {S, s, m}); return m;
}
const g2Live = s => !!s && g2Sim() && gtWait().includes(s) && gtMine(s);
function g2HandHTML(){
  const vs = gtui.vs; if(!vs || S.phase === 'over' || gtGateSeat()) return '';
  if(S.phase === 'draft' || S.phase === 'recruit') return g2PeopleHTML(vs);
  const hand = S.hands[vs] || [], live = g2Live(vs), pk = S.phase === 'pick' ? S.picks[vs] : null, sq = g2Q(vs, 'w', 0), sg = live && prefs.coach ? g2Suggest(vs) : null, B = g2Board(vs), k = S.P[vs].stages;
  const own = gtLocal() && gtHumans().length > 1;
  const note = S.phase !== 'pick' || !hand.length ? '' : k >= B.stages.length ? 'Wonder complete' : `Stage ${ROM[k + 1] || 'IV'}: ${sq.ok ? g2Total(sq) : 'can\u2019t build yet'}`;
  const head = `<div class="gx-sec"><h2 class="cin">${own ? gtNm(vs) + '\u2019s hand' : 'Your hand'}</h2><span class="mini">${note}</span><button data-act="gtdisc">Discards (${S.discard.length})</button></div>`;
  if(!hand.length) return head + '<p class="sub" style="color:var(--dim);margin:0 2px 8px">No cards in hand.</p>';
  return head + `<div class="gx-hand g2-hand ${hand.length < 4 ? 'c' + Math.max(2, hand.length) : hand.length < 7 && hand.length > 4 ? (hand.length === 5 ? 'c5' : 'c3') : ''}">${hand.map((id, i) => {
    const c = CARDS[id], q = g2Q(vs, 'b', i), f = q.ok && !q.total ? null : g2Q(vs, 'f', i);
    const tag = q.why === 'owned' ? '<i class="tag own">have it</i>' : q.ok && !q.total ? `<i class="tag free">${q.chain ? ic('link') : 'Free'}</i>` : q.ok ? `<i class="tag pay">${q.total}</i>` : '<i class="tag no">\u2715</i>';
    const on = pk && pk.i === i, act = pk && {b:'Build', f:'Free build', w:'Stage', j:'Join', s:'Sell'}[pk.act];
    return `<button class="card gx-c t-${c.t} ${on ? 'pk' : pk ? 'dim' : ''} ${sg && sg.i === i ? 'sug' : ''}" data-act="gtcard" data-h="${i}" aria-label="${esc(`${c.n}: ${q.why === 'owned' ? 'you have it' : q.ok ? (q.chain ? 'free by chain' : g2Total(q)) : 'can\u2019t build'}`)}">
      <span class="band ${(c.cr || '').length + (c.cc ? 1 : 0) > 4 ? 'many' + ((c.cr || '').length + (c.cc ? 1 : 0) > 5 ? ' max' : '') : ''}">${g2CostHTML(c)}</span><span class="eff">${g2Back(c.t)}<span class="ei ${g2Two(c) ? 'two' : ''}">${g2Eff(c)}</span></span><span class="nm">${c.n}</span>${f && f.ok ? `<span class="tag2" title="Free build">${ic('xfree')}</span>` : ''}${tag}${on ? `<span class="gx-rib">${act}</span>` : ''}</button>`; }).join('')}</div>`;
}
const g2NtbCard = (id, i, cls, foot = '') => `<button class="g2-ntb ${cls}" data-act="gtcard" data-h="${i}" aria-label="${esc(CARDS[id].n)}">${g2Bust(id)}<span class="fee">${coinIc(CARDS[id].cc || 0)}</span><span class="tx"><b>${CARDS[id].n}</b><span class="ef">${g2Eff(CARDS[id])}</span><span class="p">${g2Desc('card', id)}</span>${foot}</span></button>`;
function g2PeopleHTML(vs){
  const draft = S.phase === 'draft', list = g2Hand(vs), pk = S.picks[vs], live = g2Live(vs), sg = live && prefs.coach ? g2Suggest(vs) : null, kept = draft ? S.P[vs].hold : [];
  const who = gtLocal() && gtHumans().length > 1 ? gtNm(vs) + ': ' : '';
  const step = draft ? `Keep one of these. The others go to ${gtNm(EG.left(S, vs))}. You\u2019ll have four in the end and can use three.` : `Hire one, tuck one under your wonder, or sell one for coins. Then the cards for Age ${ROM[S.age]} are dealt.`;
  return `<div class="gx-sec"><h2 class="cin">${who}${draft ? 'Keep a Notable' : 'Hire a Notable'}</h2><span class="mini"></span>${draft ? '' : `<span class="mini" style="flex:none">You have ${coinIc(S.P[vs].coins)}</span>`}</div><p class="g2-step">${step}</p>
   <div class="g2-ntbs">${list.map((id, i) => g2NtbCard(id, i, (pk ? (pk.i === i ? 'pk' : 'dim') : '') + (sg && sg.i === i ? ' sug' : ''), !draft && live ? (q => `<span class="fo ${q.ok ? 'ok' : 'no'}">${q.ok ? 'Hire: ' + g2Total(q) : g2Why(q, vs)}</span>`)(g2Q(vs, 'h', i)) : '')).join('')}</div>
   ${kept.length ? `<div class="g2-step" style="margin-top:0">Kept so far (only you see this):</div><div class="g2-ppl" style="margin:4px 0 8px">${kept.map(id => g2Person(id, vs)).join('')}</div>` : ''}`;
}
const g2Person = (id, s) => `<button class="g2-pp" data-act="gtcinfo" data-c="${id}" data-s="${s}">${g2Bust(id)}<span>${CARDS[id].n}</span></button>`;

// ---------- a city and its neighbours ----------
const g2StageTiles = (s, cls = '') => { const p = S.P[s], sts = g2Board(s).stages;
  return `<div class="g2-stages k${sts.length} ${cls}" style="--k:${sts.length}">${sts.map((st, k) => `<button class="wmini ${k < p.stages ? 'built' : k === p.stages ? 'nx' : ''}" data-act="gtboard" data-s="${s}" aria-label="Stage ${k + 1}${k < p.stages ? ', built' : ''}: ${esc(EG.describe('stage', p.board, k))}"><b>${ROM[k + 1] || 'IV'}${k < p.stages ? ' \u2713' : ''}</b>${k < p.stages ? '' : `<span class="cst">${g2CostHTML(st)}</span>`}<span class="ef">${g2Eff(st)}</span></button>`).join('')}</div>`; };
const g2Hero = s => { const p = S.P[s], B = g2Board(s); return `<div class="g2-hero">${g2WPic(s)}<div class="hd"><div><b>${g2W(s)}</b><small>${g2Side(B.side)} \u00b7 makes ${ic(B.home)}</small></div><span class="stat">${coinIc(p.coins)}</span><span class="stat">${vpIc(EG.scoreOf(S, s).total)}</span><span class="stat">${ic('shield')}${EG.shields(S, s)}</span></div></div>`; };
function g2PeopleLine(s){
  const p = S.P[s], h = p.ntb || [], w = p.works || [];
  return (h.length ? `<div class="g2-ppl g2-gap">${h.map(id => g2Person(id, s)).join('')}</div>` : '')
    + (w.length ? `<div class="g2-line"><span class="lb">Works</span>${w.map(id => `<span class="g2-wk">${ic('xwork')}${EG.WORKS[id].n}</span>`).join('')}</div>` : '')
    + (p.debt || p.truce ? `<div class="g2-line">${p.debt ? `<span>${ic('xdebt')} ${p.debt} debt: \u2212${p.debt} point${p.debt > 1 ? 's' : ''}</span>` : ''}${p.truce ? `<span>${ic('xenvoy')} sits out the next battles</span>` : ''}</div>` : '');
}
function g2CityHTML(s){
  const p = S.P[s], cnt = g2Counts(p), sci = g2SciHTML(s);
  return `<div class="gx-sec"><h2 class="cin">${gtLocal() && gtHumans().length > 1 ? gtNm(s) + '\u2019s city' : 'Your city'}</h2><span class="mini"></span><button data-act="gtcity" data-s="${s}">Everything</button></div>
   <section class="city me g2-city" data-act="gtcity" data-s="${s}" id="gtcity-${s}" aria-label="${gtNm(s)}\u2019s city">${g2Hero(s)}<div class="bd">${g2StageTiles(s)}
   <div class="g2-line"><span class="lb">Makes</span>${g2MakesHTML(s)}</div>
   ${sci ? `<div class="g2-line"><span class="lb">Science</span>${sci}</div>` : ''}
   ${cnt ? `<div class="g2-line"><span class="lb">Cards</span><span>${cnt}</span></div>` : ''}${g2PeopleLine(s)}</div></section>`;
}
function g2TradeHTML(s){                                   // what each neighbour sells, by what it costs you there
  const nb = (o, side) => {
    const pr = EG.prodOf(S, o), ei = EG.eitherOf(S, o), by = {1:[], 2:[]};
    G2RES().forEach(r => { if(pr[r]) by[EG.priceOf(S, s, side, r)].push(`<span class="res" title="${RN[r]}">${ic(r)}${pr[r]}</span>`); });
    ei.forEach(e => { const c = [...e].map(r => EG.priceOf(S, s, side, r)); by[Math.min(...c)].push(g2Ei(e)); });
    const rows = [1, 2].filter(c => by[c].length).map(c => `<div class="pr">${coinIc(c)}<div>${by[c].join('')}</div></div>`).join('');
    return `<button class="g2-nb" data-act="gtcity" data-s="${o}" aria-label="${gtNm(o)}, your ${side === 'L' ? 'left' : 'right'} neighbor">${g2Pic(g2Art('wonder', g2Board(o).w, g2Board(o).side) + `<span class="nn">${side === 'L' ? '\u2190 ' : ''}${gtNm(o)}${side === 'R' ? ' \u2192' : ''}</span>`)}${rows || '<div class="none">Sells nothing yet</div>'}</button>`; };
  return `<section class="gx-trade" aria-label="Buying from neighbors"><h3 class="cin">Buy from your neighbors</h3><div class="g2-nbs">${nb(EG.left(S, s), 'L')}${nb(EG.right(S, s), 'R')}</div>
   <p class="sub" style="color:var(--dim);margin:7px 0 0;font-size:13px">The coin is your price for one unit. A framed pair is one maker: each build, buy one of the two. Buying takes nothing away from them.</p></section>`;
}

// ---------- what is going on: status, bar, gate, coach ----------
const g2Cause = f => { const o = CARDS[f.src] || EG.WORKS[f.src], b = EG.BOARDS[f.src]; return (f.by ? gtNm(f.by) + '\u2019s ' : 'the ') + (o ? o.n : b ? EG.boardName(f.src).replace(/^The /, '') : 'table'); };
const g2PendWhat = pd => pd.k === 'debt' ? `how to pay ${g2Coins(pd.n)}` : pd.k === 'maus' ? 'a card from the discard pile' : pd.k === 'swap' ? 'a swap with a neighbor' : 'what to do';
function g2PickText(s, pk){                                // only for the player's own eyes
  const id = g2Hand(s)[pk.i], c = CARDS[id], n = c ? c.n : 'a card', k = S.P[s].stages, st = ROM[k + 1] || 'IV';
  switch(pk.act){
    case 'c': return `keep <b>${n}</b>`;
    case 'h': return `hire <b>${n}</b>`;
    case 'b': return `build <b>${n}</b>`;
    case 'f': return `build <b>${n}</b> for free`;
    case 'u': case 'w': return `build wonder stage ${st} with <b>${n}</b>`;
    case 'j': return k < g2Board(s).stages.length ? `build wonder stage ${st} with <b>${n}</b> and join the ${g2Work() ? g2Work().n : 'Work'}` : `join the ${g2Work() ? g2Work().n : 'Work'} with <b>${n}</b>`;
  }
  return `sell <b>${n}</b>`;
}
function g2StatusHTML(){
  const vs = gtui.vs;
  if(S.phase === 'over'){
    const w = (S.winner && S.winner.who) || [];
    return `<div class="gx-wait"><div><b>${w.length > 1 ? gtList(w.map(gtNm)) + ' share the win' : gtNm(w[0]) + ' wins'}</b> with ${gtPts(w.length ? EG.scoreOf(S, w[0]).total : 0)}.</div><button class="pill" data-act="gtscores">Scores</button></div>`;
  }
  if(S.phase === 'pending'){
    const pd = S.pending[0]; if(!pd) return '';
    if(pd.who === vs && gtMine(vs)) return gtui.peek ? `<div class="gx-wait"><div><b>Your choice:</b> ${g2PendWhat(pd)}.</div><button class="pill" data-act="gtunpeek">Choose</button></div>` : '';
    return `<div class="gx-wait"><div><b>${gtNm(pd.who)}</b> is choosing ${g2PendWhat(pd)}\u2026</div></div>`;
  }
  const w = gtWait(), can = s => gtLocal() && typeof gCanChange === 'function' && gCanChange(s), others = w.filter(s => s !== vs);
  if(vs && g2In(vs) && !w.includes(vs) && S.picks[vs] && !gtGateSeat())
    return `<div class="gx-wait"><div>${gtLocal() ? gtNm(vs) + ' chose' : 'You chose'} to ${g2PickText(vs, S.picks[vs])}.<div class="sub">${others.length ? 'Waiting for ' + gtList(others.map(gtNm)) + '\u2026' : 'Playing it out\u2026'}</div></div>${can(vs) ? `<button class="pill" data-act="gtchange" data-s="${vs}">Change</button>` : ''}</div>`;
  const ch = S.seats.filter(s => s !== vs && !w.includes(s) && !gtIsBot(s) && can(s));
  if(ch.length) return `<div class="gx-wait"><div><span class="sub">Already chose: ${gtList(ch.map(gtNm))}. Until everyone has chosen they can still change.</span><div class="gx-chg">${ch.map(s => `<button class="pill ghost" data-act="gtchange" data-s="${s}">Change ${gtNm(s)}\u2019s pick</button>`).join('')}</div></div></div>`;
  return '';
}
const g2Verb = () => S.phase === 'draft' ? 'keep a Notable' : S.phase === 'recruit' ? 'hire a Notable' : 'choose a card';
const g2When = () => S.phase === 'draft' ? `Before Age I \u00b7 choice ${S.round} of 3` : S.phase === 'recruit' ? `Before Age ${ROM[S.age]}` : `Age ${ROM[S.age]} \u00b7 ${S.extra ? 'extra round, last card' : 'round ' + S.round + ' of ' + S.rounds}`;
function g2BarHTML(){
  const vs = gtui.vs, w = gtWait(), pd = S.phase === 'pending' && S.pending[0];
  let msg = '', small = '', btn = '';
  if(S.phase === 'over'){ const win = (S.winner && S.winner.who) || []; msg = win.length > 1 ? 'Shared win: ' + gtList(win.map(gtNm)) : gtNm(win[0]) + ' wins'; small = 'Grand table finished'; btn = '<button class="pill" data-act="gtscores">Scores</button>'; }
  else if(G.table){
    if(pd){ const here = gtMine(pd.who); msg = `${gtNm(pd.who)} chooses ${g2PendWhat(pd)}`; small = here ? 'Here, or on their own device' : 'On their own device'; if(here && gtui.peek) btn = '<button class="pill" data-act="gtunpeek">Choose here</button>'; }
    else { const all = S.seats.filter(s => g2In(s) && !gtIsBot(s)).length; msg = !w.length ? 'Playing it out' : w.length === all && all > 1 ? 'Everyone: ' + g2Verb() : 'Waiting for ' + (w.length > 3 ? w.length + ' players' : gtList(w.map(gtNm))); small = `${g2When()} \u00b7 each on their own device`; }
  }
  else if(pd){ if(pd.who === vs && gtMine(vs)){ msg = `${gtNm(vs)}: make a choice`; small = g2PendWhat(pd)[0].toUpperCase() + g2PendWhat(pd).slice(1); if(gtui.peek) btn = '<button class="pill" data-act="gtunpeek">Choose</button>'; } else { msg = `${gtNm(pd.who)} is choosing`; small = 'Then the game goes on'; } }
  else if(!vs){ msg = 'Watching'; small = w.length ? 'Waiting for ' + gtList(w.map(gtNm)) : ''; }
  else if(g2Live(vs)){ msg = `${gtNm(vs)}: ${g2Verb()}`; small = `${g2When()} \u00b7 tap a card`; }
  else if(!g2In(vs)){ msg = 'Sitting out this round'; small = w.length ? 'Waiting for ' + gtList(w.map(gtNm)) : ''; }
  else { const o = w.filter(s => s !== vs); msg = o.length ? 'Waiting for ' + (o.length > 2 ? o.length + ' players' : gtList(o.map(gtNm))) : 'Playing it out'; small = 'Your choice is in';
    if(gtLocal() && typeof gCanChange === 'function' && gCanChange(vs)) btn = `<button class="pill" data-act="gtchange" data-s="${vs}">Change</button>`; }
  return `<div class="turnbar"><div class="in"><div class="msg">${msg}${small ? `<small>${small}</small>` : ''}</div><button class="pill ghost" data-act="gtlog">Log</button>${btn}</div></div>`;
}
function g2GateHTML(s){
  const pd = S.phase === 'pending' && S.pending[0], w = gtWait(), done = g2Sim() ? S.seats.filter(x => g2In(x) && !w.includes(x) && !gtIsBot(x)) : [];
  const chg = gtLocal() && typeof gCanChange === 'function' ? done.filter(x => gCanChange(x)) : [];
  const line = pd ? `${gtNm(s)} has a choice to make: ${g2PendWhat(pd)}.`
    : `${gtNm(s)} ${S.phase === 'draft' ? 'keeps a Notable' : S.phase === 'recruit' ? `hires for Age ${ROM[S.age]}` : `chooses a card for Age ${ROM[S.age]}, ${S.extra ? 'the extra round' : 'round ' + S.round}`}.${done.length ? ' Already chosen: ' + gtList(done.map(gtNm)) + '.' : ''}`;
  return `<div class="gx-gate" role="dialog" aria-modal="true"><button class="iconbtn gx-gmenu" data-act="gtmenu" aria-label="Menu">${ic('menu')}</button><div>
    ${gtui.recap && prefs.recap ? gtRecapHTML(true) : ''}
    ${OWL.replace('class="owl"', 'class="gx-owl" style="width:84px;height:84px"')}<h2 class="cin">Pass to ${gtNm(s)}</h2><p style="color:var(--dim);margin:0">${line}</p>
    <button class="btn won" data-act="gtgate" data-s="${s}">I\u2019m ${gtNm(s)}, show ${pd ? 'my choice' : S.phase === 'pick' ? 'my hand' : 'my Notables'}</button>
    ${chg.length ? `<div style="margin-top:14px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center">${chg.map(x => `<button class="pill ghost" data-act="gtchange" data-s="${x}">${gtNm(x)}: change my pick</button>`).join('')}</div>` : ''}</div></div>`;
}
function g2Splash(){
  if(!S || S.phase === 'over') return;
  if(S.phase === 'recruit') splash('Age ' + ROM[S.age], 'Time to hire'); else if(S.phase !== 'draft' && S.age) splash('Age ' + ROM[S.age], 'Hands pass ' + (S.age === 2 ? 'right' : 'left'));
}
function g2CoachText(){
  const vs = gtui.vs, me = vs && S.P[vs];
  if(S.phase === 'over') return {h:'Game over', p:'Tap <b>Scores</b> to see how the points broke down. Tap any player to look back at their city.'};
  if(!vs || gtGateSeat()) return null;
  if(S.phase === 'pending'){
    const pd = S.pending[0];
    if(!pd || pd.who !== vs) return {h:'One moment', p:`${pd ? gtNm(pd.who) : 'Someone'} has a choice to make before the game goes on.`};
    return {h:'Make a choice', p:pd.k === 'debt' ? 'At the end three coins are worth 1 point, and each debt token costs you 1. Paying is usually better, unless you need the coins now.' : pd.k === 'swap' ? 'Swap for a resource you still have to buy, and give away one you have twice.' : 'Pick any card from the discard pile. It costs nothing.'};
  }
  if(!g2In(vs)) return {h:'Sitting out', p:'Only players whose wonder lets them play their last card choose in this round.'};
  if(!g2Live(vs)) return null;
  const tips = [], L = EG.left(S, vs), R = EG.right(S, vs), sg = g2SugHTML(vs), name = gtNm(vs);
  if(S.phase === 'draft') return {h:`${name}, keep a Notable`, p:S.round === 1 ? 'You\u2019ll hold four people and can use three, one before each age. The number is the price for hiring. A mix is good: someone cheap for Age I, someone who scores for Age III.' : 'Think of who works well with the people you already have.', sg};
  if(S.phase === 'recruit') return {h:`${name}, hire for Age ${ROM[S.age]}`, p:S.age === 1 ? 'People who save resources or coins pay off most when they start early. Keep a few coins for building.' : S.age === 2 ? 'Two ages left: helpers still pay off, and points for a color show you what to build.' : 'Last hire: take whoever scores most for the city you have.', sg};
  if(S.age === 1 && S.round === 1) tips.push(`Everyone chooses one card at the same time, then hands go ${S.age === 2 ? 'right' : 'left'}. Brown and grey cards are best early: they make resources for every build.`);
  else if(S.age === 1 && S.round === 2) tips.push(`Missing a resource? If ${gtNm(L)} or ${gtNm(R)} makes it, you buy it from them. The numbers on your cards already include that.`);
  else if(S.age === 1 && S.round === 3 && !me.stages) tips.push('Any card can build your next wonder stage instead: you pay for the stage, not for the card. Good for a card you don\u2019t want to pass on.');
  else if(S.age === 1 && S.round === 4) tips.push('Science: two of the same sign score 4, three score 9. A set of three different signs is worth 7 more.');
  else if(S.age === 2 && S.round === 1) tips.push('Age II: hands go the other way now. A link on a card means it\u2019s free for you.');
  else if(S.age === 3 && S.round === 1) tips.push('Last age: go for points. Purple guilds score from your neighbors\u2019 cities.');
  else if(S.round === S.rounds && !S.extra) tips.push('Last choice of the age: the card you don\u2019t take is thrown away.');
  if(g2x(4) && S.work && !S.work.join.includes(vs) && (S.round === 2 || S.round >= S.rounds - 2)){ const j = S.work.join.length, miss = S.work.need - j;
    tips.push(miss > 0 ? `<span class="warn">The ${g2Work().n} still needs ${miss} more. If it fails, everyone who didn\u2019t join pays.</span>` : `The ${g2Work().n} has enough helpers. Join for ${g2Coins(S.work.cost)} and you share the reward.`); }
  if(g2x(2) && S.round >= 4 && me.truce) tips.push('Your envoy keeps you out of the battles of this age.');
  else if(S.round >= 4 && !S.extra){ const sh = EG.shields(S, vs), ls = EG.shields(S, L), rs = EG.shields(S, R);
    if((sh < ls && !S.P[L].truce) || (sh < rs && !S.P[R].truce)) tips.push(`<span class="warn">Battles after this age: you have ${sh} shield${sh === 1 ? '' : 's'}, ${gtNm(L)} ${ls}, ${gtNm(R)} ${rs}.</span>`); }
  return {h:`${name}, choose a card`, p:tips.slice(0, 2).join(' ') || 'Tap a card to see what it costs you and what it does.', sg};
}
function g2SugHTML(vs){
  const m = g2Suggest(vs); if(!m) return '';
  const id = g2Hand(vs)[m.i], c = CARDS[id], k = S.P[vs].stages, st = ROM[k + 1] || 'IV', B = S.P[vs].board, q = g2Q(vs, m.act, m.i), W = g2Work();
  const gist = g2Gist(g2Desc('card', id)), sgist = k < g2Board(vs).stages.length ? g2Gist(g2Desc('stage', B, k)) : '';
  const [lab, why] = {
    c:() => [`Keep ${c.n}`, gist], h:() => [`Hire ${c.n}`, `${gist} (${g2Total(q)})`],
    b:() => [`Build ${c.n}`, `${gist} (${q.chain ? 'free through your chain' : g2Total(q)})`], f:() => [`Build ${c.n} for free`, gist],
    w:() => [`Wonder stage ${st} with ${c.n}`, `${sgist} (${g2Total(q)})`], u:() => [`Wonder stage ${st} with ${c.n}`, `${sgist} (${g2Total(q)})`],
    j:() => [sgist ? `Stage ${st} and join the Work, with ${c.n}` : `Join the Work with ${c.n}`, `${W ? g2Gist(g2Desc('work', S.work.id, 'gain')) : ''} (${g2Total(q)})`],
    s:() => [`Sell ${c.n}`, 'Nothing here is worth its price right now.'], v:() => [`Sell ${c.n}`, 'The coins are worth more to you now.']}[m.act]();
  return `<button class="sug" data-act="gtcard" data-h="${m.i}"><b>Try: ${lab}.</b> ${why}</button>`;
}

// ---------- after a round: recap, war, the Work's outcome ----------
function g2RecapLabel(){
  const r = gtui.recap; if(!r || r.age == null) return 'Last round';
  return r.phase === 'recruit' ? `Before Age ${ROM[r.age]}` : `Age ${ROM[r.age]}, ${r.extra ? 'extra round' : 'round ' + r.round}`;
}
function g2RecapHTML(inGate){
  const L = S.last || {}, seats = S.seats.filter(s => L[s]);
  if(!seats.length) return inGate ? '' : '<div class="recap gx-rc" data-act="gtrecapok" role="status"><div class="rtitle cin">Last round</div><p class="sub">Nothing has been played yet.</p></div>';
  let k = 0; const d = () => `style="animation-delay:${(.1 + (k++) * .05).toFixed(2)}s"`, rows = seats.map(s => {
    const r = L[s], c = CARDS[r.c], ch = [], add = (cls, h) => ch.push(`<span class="rc ${cls}" ${d()}>${h}</span>`);
    if(r.act === 'b' || r.act === 'f') add('', `${g2Sw(c.t)}${c.n}${r.chain ? ' ' + ic('link') : r.free ? ' ' + ic('xfree') : ''}`);
    else if(r.act === 'h') add('gold', `${ic('xntb')}${c.n}`);
    else if(r.st) add('gold', `${ic('pyramid')} Stage ${ROM[r.st] || 'IV'}${r.both && c ? ' + ' + c.n : ''}`);
    if(r.act === 's') add('', `Sold ${c.n}`); else if(r.act === 'v') add('', 'Sold a Notable');
    if(r.join) add('gold', `${ic('xjoin')} Joined the Work`);
    if(r.toL) add('bad', `${coinIc(r.toL, true)} to ${gtNm(EG.left(S, s))}`);
    if(r.toR) add('bad', `${coinIc(r.toR, true)} to ${gtNm(EG.right(S, s))}`);
    const bank = (r.paid || 0) - (r.toL || 0) - (r.toR || 0); if(bank > 0) add('bad', `${coinIc(bank, true)} bank`);
    if(r.got > 0) add('good', `+${coinIc(r.got)}`); else if(r.got < 0) add('bad', `${coinIc(-r.got, true)} lost`);
    if(r.debt) add('bad', `${ic('xdebt')} ${r.debt} debt`);
    return `<div class="gx-rr"><div class="rname">${g2Nm(s, 13, innerWidth < 360 ? 62 : 74)}</div><div class="rchips">${ch.join('') || '<span class="sub">Nothing</span>'}</div></div>`;
  }).join('');
  return `<div class="recap gx-rc g2-rc ${inGate ? 'ingate' : ''}" ${inGate ? '' : 'data-act="gtrecapok"'} role="status"><div class="rtitle cin">${gtRecapLabel()}: what everyone did</div>${rows}${inGate ? '' : '<div class="rtap">Tap to close</div>'}</div>`;
}
const g2WarAge = N => { const W = (N && N.wars) || {}, s = N && N.seats.find(x => W[x]); return s ? W[s].age : 0; };
function g2WorkOut(age){                                   // how the Great Work of an age ended
  const w = (S.works || []).find(x => x.age === age); if(!w) return '';
  const W = EG.WORKS[w.id], out = S.seats.filter(s => !w.join.includes(s)), pay = w.pay || {};
  const paid = out.map(s => pay[s] ? `${gtNm(s)} ${[pay[s].coins ? '\u2212' + g2Coins(pay[s].coins) : '', pay[s].debt ? pay[s].debt + ' debt' : ''].filter(Boolean).join(', ') || 'nothing'}` : '').filter(Boolean);
  return `<div class="g2-out ${w.done ? 'good' : 'bad'}">${g2WorkPic(w)}<div><b>${W.n}: ${w.done ? 'finished' : 'failed'}</b><br>${w.done ? `${gtList(w.join.map(gtNm))} joined and get${w.join.length === 1 ? 's' : ''}: ${g2Desc('work', w.id, 'gain')}`
    : `Only ${w.join.length} of the ${w.need} needed. ${w.join.length ? `${gtList(w.join.map(gtNm))} got ${w.join.length === 1 ? 'the' : 'their'} coins back. ` : ''}${paid.length ? 'Paid: ' + paid.join('; ') + '.' : g2Desc('work', w.id, 'fail')}`}</div></div>`;
}
function g2WarHTML(opaque){
  const W = S.wars || {}, seats = S.seats.filter(s => W[s]), age = seats.length ? W[seats[0]].age : gtui.wars[0], pts = EG.WAR_PTS[age] || 1;
  const chip = (v, o, dl) => o ? `<span class="rc ${v > 0 ? 'good' : v < 0 ? 'bad' : ''}" style="animation-delay:${dl}s">${v > 0 ? '+' + v : v < 0 ? '\u2212' + Math.abs(v) : '='} ${gtNm(o)}</span>` : '';
  const rows = seats.map((s, k) => { const r = W[s], n = r.L + r.R, dl = (.4 + k * .07).toFixed(2);
    return `<div class="gx-wr" style="animation-delay:${(.1 + k * .07).toFixed(2)}s"><b>${innerWidth < 360 ? g2Nm(s, 13, 66) : g2Nm(s, 15, 78)}</b><span class="shn">${ic('shield')}${r.sh}</span><div class="rchips">${r.out ? `<span class="rc" style="animation-delay:${dl}s">${ic('xenvoy')} Envoy: sat out</span>` : (chip(r.L, r.oL, dl) + chip(r.R, r.oR, dl)) || '<span class="sub">Nobody to face</span>'}</div><span class="tot ${n > 0 ? 'up' : n < 0 ? 'dn' : ''}">${r.out ? '' : (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n)}</span></div>`; }).join('');
  const over = S.phase === 'over', next = gtui.warReplay ? 'Close' : over ? 'See the final scores' : S.phase === 'pending' && S.then === 'age' ? 'Go on' : 'On to Age ' + (ROM[Math.max(age + 1, S.age)] || '');
  return `<div class="scrim center gx-war g2-war gx-hi ${opaque ? 'gx-opq' : ''}"><div class="sheet" role="dialog" aria-modal="true"><div class="gx-swords">${ic('gtswords')}</div>
    <h2 class="cin" style="text-align:center;padding:0">Age ${ROM[age] || ''} ends</h2><p class="sub" style="text-align:center">Your shields against each neighbor. More: <b>+${pts}</b>, fewer: <b>\u22121</b>, equal: nothing.</p>
    ${rows}${g2WorkOut(age)}<div class="actions"><button class="btn won" data-act="gtwarok">${next}</button></div></div></div>`;
}

// ---------- choices that wait for one player ----------
function g2PendHTML(pd){
  const s = pd.who, p = S.P[s], M = EG.legal(S, s) || []; let title = 'Make a choice', body = '', foot = '';
  const row = (C, sel, act, attrs) => `<button class="citem t-${C.t}" data-act="${act}" ${attrs} aria-pressed="${sel}" style="width:100%;text-align:left${sel ? ';box-shadow:inset 4px 0 0 var(--c),inset 0 0 0 2.5px var(--c)' : ''}"><b>${C.n}</b><span class="e">${g2Eff(C)}</span></button>`;
  if(pd.k === 'debt'){
    title = `${gtNm(s)}: ${g2Coins(pd.n)} to pay`;
    body = `<ul class="lines">${(pd.from || []).map(f => `<li><b>${g2Coins(f.n)}</b> because of ${g2Cause(f)}</li>`).join('')}</ul><p class="sub">You have ${g2Coins(p.coins)}. For each coin you don\u2019t pay you take a debt token: \u22121 point at the end.</p>
     <div class="g2-pay">${M.filter(m => m.type === 'debt').sort((a, b) => b.pay - a.pay).map(m => { const o = pd.n - m.pay; return `<button class="btn ${o ? 'alt' : 'main'}" data-act="gtdebt" data-p="${m.pay}"><span>${m.pay ? 'Pay ' + g2Coins(m.pay) : 'Pay nothing'}</span><span>${o ? `${ic('xdebt')} ${o} debt, \u2212${gtPts(o)}` : `keep ${coinIc(p.coins - m.pay)}`}</span></button>`; }).join('')}</div>`;
  } else if(pd.k === 'maus'){
    title = 'Build one from the discard pile';
    body = `<p class="sub">It costs nothing. Tap a card to read it, then build it.</p><div class="clist">${[...new Set(M.filter(m => m.type === 'maus').map(m => m.c))].map(c => { const C = CARDS[c], on = gtui.csel === c;
      return `<div>${row(C, on, 'gtcsel', `data-c="${c}"`)}${on ? `<div class="box" style="margin:4px 0 8px"><div class="sub">${g2TypeName(C)}</div><p class="g2-txt">${g2Desc('card', c)}</p><button class="btn main" style="width:100%" data-act="gtmaus" data-c="${c}">Build ${C.n} for free</button></div>` : ''}</div>`; }).join('')}</div>`;
  } else if(pd.k === 'swap'){
    title = 'Swap a brown or grey card'; const o = gtui.swap || (gtui.swap = {}), sw = M.filter(m => m.type === 'swap'), uniq = a => [...new Set(a)];
    const fits = m => (!o.give || m.give === o.give) && (!o.take || (m.take === o.take && m.from === o.from)), hit = o.give && o.take && sw.find(fits);
    const gives = uniq(sw.map(m => m.give)), takes = uniq(sw.map(m => m.from + m.take));
    body = `<h3 class="cin">Give one of yours</h3><div class="clist">${gives.map(c => row(CARDS[c], o.give === c, 'gtswapg', `data-c="${c}"`)).join('')}</div>
     ${['L', 'R'].map(d => { const l = takes.filter(t => t[0] === d).map(t => t.slice(1)); return l.length ? `<h3 class="cin">Take one from ${gtNm(d === 'L' ? EG.left(S, s) : EG.right(S, s))}</h3><div class="clist">${l.map(c => row(CARDS[c], o.take === c && o.from === d, 'gtswapt', `data-c="${c}" data-d="${d}"`)).join('')}</div>` : ''; }).join('')}`;
    foot = `<button class="btn main" data-act="gtswap" ${hit ? '' : 'disabled'}>${hit ? `Give ${CARDS[o.give].n}, take ${CARDS[o.take].n}` : o.give && o.take ? 'You can\u2019t swap these two' : 'Choose one of each'}</button>`;
  }
  const skip = M.some(m => m.type === 'skip');
  return `<div class="scrim center gx-pend"><div class="sheet" role="dialog" aria-modal="true"><div class="sx"><button class="close" data-act="gtpeek" aria-label="Close and look at the table">\u2715</button></div><h2 class="cin">${title}</h2>${pd.k === 'debt' ? '' : `<p class="sub">${gtNm(s)} chooses.</p>`}${body}
    <div class="actions">${foot}${skip ? `<button class="btn ${pd.k === 'swap' ? 'alt' : 'main'}" data-act="gtskip">${pd.k === 'swap' ? 'Swap nothing' : 'Go on'}</button>` : ''}<button class="btn alt" data-act="gtpeek">Look at the table first</button></div></div></div>`;
}

// ---------- the final scores: only what was in play ----------
const G2SC = {mil:['Battles', () => ic('shield')], coin:['Coins', () => coinIc('')], won:['Wonder', () => ic('pyramid')], civ:['Blue', () => g2Sw('civ')], com:['Yellow', () => g2Sw('com')], gld:['Guilds', () => g2Sw('gld')], sci:['Science', () => g2Sw('sci')],
  ntb:['Notables', () => ic('xntb')], aly:['Dark cards', () => g2Sw('aly')], wrk:['Works', () => ic('xwork')], debt:['Debt', () => ic('xdebt')]};
const g2Neg = v => v < 0 ? '\u2212' + -v : v;
const g2Keys = () => (EG2.scoreKeys ? EG2.scoreKeys(S) : Object.keys(EG.scoreOf(S, S.seats[0]))).filter(k => G2SC[k]);
function g2OverHTML(){
  const win = (S.winner && S.winner.who) || [], sc = {}; S.seats.forEach(s => { sc[s] = (S.score && S.score[s]) || EG.scoreOf(S, s); });
  const order = S.seats.slice().sort((a, b) => sc[b].total - sc[a].total || S.P[b].coins - S.P[a].coins), best = win.length ? sc[win[0]].total : 0, cnt = v => v < 0 ? g2Neg(v) : `<span data-gtcount="${v}">${v}</span>`, w = s => win.includes(s) ? 'win' : '';
  // names that don't fit above their column get the small letters, and stand upright if that isn't enough
  const cw = (Math.min(440, innerWidth - 32) - 32) * .7 / S.seats.length - 3, fit = f => S.seats.every(s => g2Wide(f[0] === '7' ? gtNm(s).toUpperCase() : gtNm(s), f) <= cw), nc = S.seats.length < 6 && fit('700 13px Cinzel') ? '' : fit(g2Small) ? 'sn' : 'sn vn';
  const table = `<table class="gx-sc cols g2-sctab ${S.seats.length > 4 ? 'many' : ''} ${nc}"><tr class="pics"><th class="lb"></th>${order.map(s => `<th class="${w(s)}">${g2WPic(s)}<span class="nn">${gtNm(s)}</span></th>`).join('')}</tr>
    ${g2Keys().map(k => `<tr><td>${G2SC[k][1]()} ${G2SC[k][0]}</td>${order.map(s => `<td class="${w(s)} ${sc[s][k] ? '' : 'z'}">${cnt(sc[s][k] || 0)}</td>`).join('')}</tr>`).join('')}
    <tr class="tot"><td>Total</td>${order.map(s => `<td class="${w(s)}">${cnt(sc[s].total)}</td>`).join('')}</tr></table>`;
  const tie = win.length > 1 ? 'Equal points and equal coins.' : order.length > 1 && sc[order[1]].total === best ? 'Tied on points; more coins wins.' : `${gtPts(best)}.`;
  return `<div class="scrim center gx-hi"><div class="sheet g2-over" role="dialog" aria-modal="true"><div class="sx"><button class="close" data-act="gtoverclose" aria-label="Close">\u2715</button></div>
    <div class="banner"><svg viewBox="0 0 120 80"><g transform="translate(24 2) scale(3)">${LAUREL.replace('fill="#2f6fb5"', 'fill="#e5b44f"')}</g></svg>
    <h2 class="cin">${win.length > 1 ? gtList(win.map(gtNm)) + ' share the win!' : gtNm(win[0]) + ' wins!'}</h2><p class="sub">${tie}</p></div>${table}
    <div class="actions">${G.table ? '' : '<button class="btn won" data-act="gtrematch">Rematch</button>'}<button class="btn alt" data-act="gtoverclose">Look at the table</button><button class="btn alt" data-act="home">Home</button></div></div></div>`;
}

// ---------- sheets ----------
const g2Tile = t => `<span class="tile t-${t}"><svg viewBox="0 0 100 60" aria-hidden="true"><use href="#i-gtb-${t}"/></svg></span>`;
const g2Head = (c, sub) => `<div class="g2-head t-${c.t}">${c.t === 'ntb' ? g2Bust(c.id) : g2Tile(c.t)}<div><h2 class="cin">${c.n}</h2><div class="sub">${sub}</div></div></div>`;
function g2Money(q, s, cr){                                // what building it takes, in one box
  const p = S.P[s];
  if(q.why === 'owned') return `<div class="box bad"><b>You already have this card.</b> You can\u2019t build a second one, but you can use it for your wonder or sell it.</div>`;
  if(q.chain) return `<div class="box good">${ic('link')} <b>Free for you</b> through a card you already have.</div>`;
  if(!q.ok) return `<div class="box bad"><b>${g2Why(q, s, cr)}.</b></div>`;
  const pay = g2PayLine(q, s), ds = q.disc ? ` Your discounts save ${q.disc} resource${q.disc > 1 ? 's' : ''}.` : '';
  if(!cr && !q.total) return '';
  return `<div class="box good">${q.total ? `<b>You pay ${g2Coins(q.total)}</b> of your ${p.coins}: ${pay}.` : cr ? '<b>Free:</b> your own city makes everything it needs.' : '<b>Costs nothing.</b>'}${ds}</div>`;
}
function g2CardSheet(sh){
  const s = sh.s, i = sh.h, id = g2Hand(s)[i]; if(!id) return '<p>This card has moved on.</p>';
  const c = CARDS[id], p = S.P[s], live = g2Live(s) && s === gtui.vs, B = g2Board(s), k = p.stages, st = B.stages[k], W = g2Work();
  const people = c.t === 'ntb', desc = `<p class="g2-txt">${g2Desc('card', id)}</p>`, m = live && prefs.coach ? g2Suggest(s) : null;
  const btn = (act, cls, title, q, small, cr) => `<button class="btn ${cls}" data-act="gtdo" data-h="${i}" data-m="${act}" ${q.ok ? '' : 'disabled'}><span>${title}${q.ok && q.total ? ' \u00b7 ' + coinIc(q.total) : ''}</span><small class="${q.ok ? '' : 'why'}">${q.ok ? small : g2Why(q, s, cr)}</small></button>`;
  const stageName = `Wonder stage ${ROM[k + 1] || 'IV'}`; let acts = '', box = '';
  if(S.phase === 'draft') acts = live ? `<div class="g2-acts"><button class="btn main w2" data-act="gtdo" data-h="${i}" data-m="c"><span>Keep ${c.n}</span><small>The other${g2Hand(s).length > 2 ? 's go' : ' goes'} to ${gtNm(EG.left(S, s))}</small></button></div>` : '';
  else {
    const Q = a => g2Q(s, a, i), sale = a => { const q = Q(a), n = q.gain != null ? q.gain : 3 + g2SellMore(s); return `<button class="btn alt w2" data-act="gtdo" data-h="${i}" data-m="${a}"><span>Sell for ${coinIc(n)}</span><small>${a === 'v' ? 'Nobody sees who it was' : 'The card goes to the discard pile'}</small></button>`; };
    const stage = (a, cls) => { const q = Q(a); return btn(a, cls, stageName, q, q.total ? g2PayLine(q, s) : 'your city makes it all', st ? st.cr : ''); };
    const steff = st ? `<div class="g2-stl"><b>${stageName}</b> <span class="cst">${g2CostHTML(st)}</span><em>\u2192</em><span class="ef">${g2Eff(st)}</span></div>` : '<div class="g2-stl"><b>Your wonder is complete.</b></div>';
    if(people){
      const q = Q('h'); box = `<div class="g2-cost"><span class="sub">Price:</span>${coinIc(c.cc || 0)}<span class="sub">You have</span>${coinIc(p.coins)}</div>`;
      acts = live ? `<div class="g2-acts">${btn('h', 'main w2', `Hire ${c.n}`, q, q.total ? '' : 'costs nothing').replace('<small class=""></small>', '')}${steff}${st ? stage('u', 'won w2') : ''}${sale('v')}</div>` : '';
    } else {
      const q = Q('b'), f = Q('f'); box = `<div class="g2-cost"><span class="sub">Cost:</span>${g2CostHTML(c) || 'nothing'}</div>${g2Money(q, s, c.cr)}`;
      if(live){
        acts = btn('b', 'main w2', `Build ${c.n}`, q, q.chain ? 'free through your chain' : q.total ? g2PayLine(q, s) : 'costs you nothing', c.cr);
        if(f.ok || f.why === 'used') acts += btn('f', 'g2-free w2', `${gtIcIf('xfree')} Build it for free`, f, 'your wonder allows this once in each age');
        const joinable = g2x(4) && W && !S.work.join.includes(s), jq = joinable ? Q('j') : null;
        acts += steff + (st ? stage('w', 'won' + (joinable ? '' : ' w2')) : '');
        if(joinable) acts += btn('j', 'g2-join' + (st ? '' : ' w2'), st ? `${ic('xjoin')} Stage + Work` : `${ic('xjoin')} Join the ${W.n}`, jq, st ? `with ${coinIc(S.work.cost)} for the ${W.n}` : 'gives this card and pays the Work', st ? st.cr : '');
        acts = `<div class="g2-acts">${acts}${sale('s')}</div>`;
      }
    }
  }
  if(!live && S.picks[s] && S.picks[s].i === i) acts = `<p class="sub"><b>${gtNm(s)} chose</b> to ${g2PickText(s, S.picks[s])}.</p>`;
  const tip = m && m.i === i ? `<p class="g2-tip">${OWL.replace('class="owl"', '')}<span>Coach: ${({b:'build it', f:'build it for free', w:'use it for your wonder', u:'tuck it under your wonder', j:st ? 'build the stage and join the Work' : 'join the Work with it', s:'sell it', v:'sell it', h:'hire', c:'keep'})[m.act]}.</span></p>` : '';
  const g = c.t === 'gld' && c.ep ? g2NowWorth(s, c) : '';
  return `${g2Head(c, g2TypeName(c))}<div class="g2-eff">${g2Eff(c)}</div>${desc}${g}${box}${tip}${acts}`;
}
const g2SellMore = s => S.P[s].cards.map(id => CARDS[id]).concat((S.P[s].ntb || []).map(id => CARDS[id]), g2Board(s).stages.slice(0, S.P[s].stages), (S.P[s].works || []).map(id => EG.WORKS[id])).reduce((a, o) => a + (o.sell || 0), 0);
function g2NowWorth(s, c){                                 // a guild: what it would score with the cities as they are
  try{ const n = EG2.countOf(S, s, c.ep), v = c.ep.div ? Math.floor(n / c.ep.div) * c.ep.n : n * c.ep.n; return `<div class="box"><b>Right now that is ${gtPts(v)}</b> (counted at the end).</div>`; }catch(e){ return ''; }
}
const g2StageRows = s => { const p = S.P[s]; return g2Board(s).stages.map((st, k) => `<div class="gx-stl ${k < p.stages ? 'b' : k === p.stages ? 'nx' : ''}"><div><b>Stage ${ROM[k + 1] || 'IV'}${k < p.stages ? ' \u2713' : k === p.stages ? ' \u00b7 next' : ''}</b><span class="e">${g2CostHTML(st)} \u2192 ${g2Eff(st)}</span><span class="sub">${g2Desc('stage', p.board, k)}</span></div></div>`).join(''); };
function g2CitySheet(s){
  const p = S.P[s], sc = EG.scoreOf(S, s), L = EG.left(S, s), R = EG.right(S, s), B = g2Board(s), sci = EG.sciScore(S, s), y = EG.symbols(S, s), keys = g2Keys();
  const item = id => `<div class="citem t-${CARDS[id].t}" data-act="gtcinfo" data-c="${id}" data-s="${s}" role="button" tabindex="0" style="cursor:pointer"><b>${CARDS[id].n}</b><span class="e">${g2Eff(CARDS[id])}</span></div>`;
  const groups = G2ORDER.map(t => { const cs = p.cards.filter(id => CARDS[id].t === t); return cs.length ? `<h3 class="cin">${G2TN[t]} (${cs.length})</h3><div class="clist">${cs.map(item).join('')}</div>` : ''; }).join('');
  const mine = s === gtui.vs && gtMine(s) && !gtGateSeat(), hold = p.hold || [];
  const cells = keys.map(k => `<span class="g2-pt">${G2SC[k][1]()}<i>${G2SC[k][0]}</i><b>${g2Neg(sc[k] || 0)}</b></span>`).join('');
  return `<div class="g2-shero">${g2WPic(s)}<div><h2 class="cin">${gtNm(s)}\u2019s city</h2><p>${gtIsBot(s) ? 'Computer player \u00b7 ' : ''}between ${gtNm(L)} (left) and ${gtNm(R)} (right)</p></div></div>
   <div class="gx-stats"><span>${coinIc(p.coins)} coins</span><span>${vpIc(sc.total)} points so far</span><span>${ic('shield')} ${EG.shields(S, s)} shields</span></div>
   ${g2PeopleLine(s)}${hold.length ? `<p class="sub">${mine ? 'Still in your hand: ' + hold.map(id => CARDS[id].n).join(', ') + '. Only you see this.' : `${hold.length} Notable${hold.length > 1 ? 's' : ''} kept face down.`}</p>` : ''}
   <h3 class="cin">Makes for every build</h3><div class="g2-line" style="margin-top:0">${g2MakesHTML(s, true)}</div><p class="sub">Framed: one of these for each build. ${EG.flexOf(S, s).length ? 'A dashed frame is only for ' + gtNm(s) + '; neighbors can\u2019t buy it.' : ''}</p>
   <h3 class="cin">${g2W(s)} \u00b7 ${g2Side(B.side)}</h3>${g2StageRows(s)}
   <h3 class="cin">Science: ${gtPts(sci.pts)}</h3>${g2SciHTML(s, true)}<p class="sub">${['quill', 'compass', 'wheel'].filter(k => sci.best[k]).map(k => `${EG2.SIGN_NAME[k]} ${sci.best[k]} \u00d7 ${sci.best[k]}`).join(' + ') || 'No signs yet'}${sci.sets ? ` + 7 \u00d7 ${sci.sets} for ${sci.sets === 1 ? 'a full set' : 'full sets'}` : ''}${y.wild || y.mask ? '. Wild and copied signs are placed where they score most.' : '.'}</p>
   <h3 class="cin">Points so far: ${sc.total}</h3><div class="g2-pts">${cells}</div>
   ${p.war.length ? `<p class="sub">Battle results: ${p.war.map(v => v > 0 ? '+' + v : '\u2212' + Math.abs(v)).join(', ')}</p>` : ''}${groups || '<p>No buildings yet.</p>'}`;
}
function g2CinfoSheet(id, s){
  const c = CARDS[id], held = c.t === 'ntb' && s && !(S.P[s].ntb || []).includes(id);
  const where = c.t === 'ntb' ? (held ? 'kept by you, not hired yet' : `works for ${gtNm(s)}`) : s ? `In ${gtNm(s)}\u2019s city` : 'In the discard pile';
  return `${g2Head(c, g2TypeName(c) + ' \u00b7 ' + where)}<div class="g2-eff">${g2Eff(c)}</div><p class="g2-txt">${g2Desc('card', id)}</p><div class="g2-cost"><span class="sub">${c.t === 'ntb' ? 'Price:' : 'Cost:'}</span>${g2CostHTML(c) || 'nothing'}</div>`;
}
function g2BoardSheet(s){
  const p = S.P[s], B = g2Board(s), me = s === gtui.vs && gtMine(s) && !gtGateSeat(), st = B.stages[p.stages], q = me && st && S.phase === 'pick' ? g2Q(s, 'w', 0) : null;
  return `<div class="g2-shero">${g2WPic(s)}<div><h2 class="cin">${g2W(s)}</h2><p>${g2Side(B.side)} \u00b7 ${gtNm(s)}\u2019s wonder, ${p.stages} of ${B.stages.length} stages</p></div></div>
   <p>Makes ${ic(B.home)} <b>${RN[B.home]}</b> from the start; neighbors can buy it. Build the stages in order. In a round, use any card from your hand for the next stage: you pay for the stage, not for the card.</p>${g2StageRows(s)}
   ${q ? `<div class="box ${q.ok ? 'good' : 'bad'}">${q.ok ? `The next stage costs you <b>${q.total ? g2Coins(q.total) + '</b>: ' + g2PayLine(q, s) : 'nothing</b>'} right now.` : g2Why(q, s, st.cr) + '.'}</div>` : ''}`;
}
function g2WorkSheet(){
  const w = S.work, past = (S.works || []).map(x => g2WorkOut(x.age)).join('');
  if(!w) return `<h2 class="cin">Great Works</h2>${past || '<p>No Work has been turned up yet.</p>'}`;
  const W = EG.WORKS[w.id], j = w.join, half = `${w.need} of ${S.seats.length} players`;
  return `<div class="g2-shero">${g2WorkPic(w)}<div><h2 class="cin">${W.n}</h2><p>Great Work of Age ${ROM[w.age]}</p></div></div>
   <div class="g2-eff">${g2Eff(W)}</div><p class="g2-txt"><b>If it is finished,</b> everyone who joined gets this: ${g2Desc('work', w.id, 'gain')}</p><p class="g2-txt"><b>If it fails:</b> ${g2Desc('work', w.id, 'fail')}</p>
   <div class="box"><b>To join:</b> build a wonder stage and pay ${g2Coins(w.cost)} more. When your wonder is complete, give any card from your hand and pay ${g2Coins(w.cost)}. It needs ${half}.</div>
   <h3 class="cin">Joined: ${j.length} of ${w.need}</h3><p>${j.length ? gtList(j.map(gtNm)) : 'Nobody yet.'}</p>${past ? `<h3 class="cin">Earlier</h3>${past}` : ''}`;
}
function g2DiscSheet(){
  return `<h2 class="cin">Discard pile</h2><p class="sub">Sold cards and the last cards of each age land here. Some wonders and dark cards build one of them for free.</p><div class="clist">${S.discard.map(c => `<div class="citem t-${CARDS[c].t}" data-act="gtcinfo" data-c="${c}" role="button" tabindex="0" style="cursor:pointer"><b>${CARDS[c].n}</b><span class="e">${g2Eff(CARDS[c])}</span></div>`).join('') || '<p>Empty.</p>'}</div>`;
}

// ---------- the table device: every city side by side, only what is in the open ----------
function g2TableHTML(hd){
  const n = S.seats.length, ord = [S.seats[0]], step = s => S.age === 2 ? EG.right(S, s) : EG.left(S, s); while(ord.length < n) ord.push(step(ord[ord.length - 1]));
  const pass = S.phase === 'over' ? '<span>The final count is in.</span>' : `<span class="gx-order">${S.phase === 'draft' ? 'Notables' : 'Hands'} pass to the ${S.age === 2 ? 'right' : 'left'}: ${ord.concat(ord[0]).map(s => `<b>${gtNm(s)}</b>`).join('<i>\u2192</i>')}</span>`;
  return `<div class="head guard">${hd || ''}<div class="gx-pass">${ic('gtpass', S.age === 2 ? 'flip' : '')}${pass}<button class="pill ghost" data-act="gtdisc">Discards (${S.discard.length})</button>${S.last && Object.keys(S.last).length ? '<button class="pill ghost" data-act="gtrecap">Last round</button>' : ''}</div>
   ${g2WorkHTML()}</div><div class="gx-tg g2-tg gx-t${n} ${n > 4 ? 'g2-t67' : ''}">${S.seats.map(g2PanelHTML).join('')}</div>`;
}
function g2LastText(s){
  const r = S.last && S.last[s], c = r && CARDS[r.c]; if(!r || !r.act) return '';
  const j = r.join ? ', joined the Work' : '', t = r.act === 'h' ? `Hired <b>${c.n}</b>` : r.act === 'b' || r.act === 'f' ? `Built <b>${c.n}</b>` : r.st ? `Built <b>stage ${ROM[r.st] || 'IV'}</b>${j}` : r.act === 'j' ? '<b>Joined the Work</b>' : r.act === 'v' ? 'Sold a Notable' : r.act === 's' ? `Sold <b>${c.n}</b>` : '';
  return t + (r.debt ? `, ${r.debt} debt` : '');
}
function g2PanelHTML(s){
  const p = S.P[s], sc = EG.scoreOf(S, s), pd = S.phase === 'pending' && S.pending[0], w = gtWait(), win = S.phase === 'over' && ((S.winner && S.winner.who) || []).includes(s), war = p.war.reduce((a, v) => a + v, 0), last = g2LastText(s), sci = g2SciHTML(s);
  const tight = S.seats.length > 4, first = n => tight ? n.replace(/ the .*$/, '') : n;     // five or more cities: totals and counts only, so that they all fit; a tap shows every card
  const st = !g2In(s) && !pd ? '<span class="st out">sits out</span>' : g2State(s), join = g2x(4) && S.work && S.work.join.includes(s);
  return `<section class="city gx-tp g2-tp ${(pd ? pd.who === s : g2Sim() && w.includes(s)) ? 'on' : ''} ${win ? 'win' : ''}" data-act="gtcity" data-s="${s}" id="gtcity-${s}" aria-label="${gtNm(s)}\u2019s city">
   <div class="g2-hero">${g2WPic(s)}<div class="hd" id="gtchip-${s}"><div><b>${gtIsBot(s) ? ic('gtbot') : ''}${gtNm(s)}</b><small>${g2W(s)} ${ic(g2Board(s).side === 'm' ? 'xmoon' : 'xsun')}</small></div>${st}<span class="stat" id="gtco-${s}">${coinIc(p.coins)}</span><span class="stat">${vpIc(sc.total)}</span><span class="stat">${ic('shield')}${EG.shields(S, s)}</span>${p.war.length ? `<span class="stat">${ic('gtswords')}${war > 0 ? '+' : ''}${g2Neg(war)}</span>` : ''}</div></div>
   ${g2StageTiles(s)}<div class="g2-line">${g2MakesHTML(s)}${tight ? sci : ''}</div>${sci && !tight ? `<div class="g2-line">${sci}</div>` : ''}
   ${(p.ntb || []).length || (p.works || []).length || p.debt || p.truce || join ? `<div class="g2-line g2-xl">${tight ? ((p.ntb || []).length ? `<span>${ic('xntb')}${p.ntb.map(id => first(CARDS[id].n)).join(', ')}</span>` : '') : (p.ntb || []).map(id => `<span>${ic('xntb')}${CARDS[id].n}</span>`).join('')}${(p.works || []).map(id => `<span>${ic('xwork')}${EG.WORKS[id].n}</span>`).join('')}${join ? `<span>${ic('xjoin')}joined</span>` : ''}${p.truce ? `<span>${ic('xenvoy')}envoy</span>` : ''}${p.debt ? `<span>${ic('xdebt')}${p.debt} debt</span>` : ''}</div>` : ''}
   ${p.cards.length ? `<div class="crow3 cnt">${g2Counts(p)}</div>${tight ? '' : `<div class="tbs">${g2Built(p)}</div>`}` : ''}${last ? `<div class="lst">${last}</div>` : ''}</section>`;
}

// ---------- the rules, by chapter, and the first-game pages ----------
function g2RulesHTML(){
  const g = (a, b) => `<span>${a}</span><span>${b}</span>`, w = EG.WAR_PTS, L = o => `<ul class="lines">${o.map(x => `<li>${x}</li>`).join('')}</ul>`, all = f => Object.values(CARDS).filter(f);
  const row = c => `<p><b>${c.n}</b> ${g2CostHTML(c) || (c.t === 'ntb' ? coinIc(0) : '')} <span class="sub">${g2Desc('card', c.id)}</span></p>`, has = b => S.x & b ? '' : ' <small class="g2-off">not in this game</small>';
  const ch = {
    1:`<details><summary><span>${ic('xntb')} Notables${has(1)}</span></summary><p>Four people work for you, and you can use three of them. Everyone starts with 6 coins instead of 3.</p>${L(['<b>Before the game</b> everyone gets four Notables, keeps one and passes the rest to the left, until each player has four. Nobody else sees yours.', '<b>Before each age</b>, all at the same time, use one: <b>hire</b> it for its price (it works at once and stays), <b>tuck it</b> under your next wonder stage by paying for the stage, or <b>sell</b> it for 3 coins.', 'The fourth one is never used.', 'Points from hired Notables count at the end.'])}<details><summary>All Notables</summary>${all(c => c.t === 'ntb').map(row).join('')}</details></details>`,
    2:`<details><summary><span>${ic('xalley')} Back Alleys${has(2)}</span></summary><p>Dark cards join the deck of each age. Hands start with 8 cards and an age has 7 rounds.</p>${L(['<b>Debt:</b> some cards and wonder stages make others lose coins. You choose how much you pay. For each coin you don\u2019t pay you take a debt token, \u22121 point at the end.', '<b>Envoys:</b> you sit out the battles at the end of this age. Your two neighbors face each other instead.', '<b>Masks:</b> at the end, a mask copies one science sign from a neighbor\u2019s green cards. The best one is picked for you.', 'Dark cards are a kind of their own. Discounts and guilds for other colors don\u2019t count them.'])}<details><summary>All dark cards</summary>${all(c => c.t === 'aly').map(row).join('')}</details></details>`,
    4:`<details><summary><span>${ic('xwork')} Great Works${has(4)}</span></summary><p>One shared project lies open in each age.</p>${L(['When you build a wonder stage you may also <b>join the Work</b> by paying its extra coins, once in each age. With a complete wonder you join by giving a card from your hand and paying the coins.', `At least half the players must join, and never fewer than two: here ${Math.max(2, Math.ceil(S.seats.length / 2))} of ${S.seats.length}.`, 'After the battles the Work is settled. <b>Finished:</b> everyone who joined gets its reward. <b>Failed:</b> those who joined get their coins back, and everyone who didn\u2019t join pays the penalty. Coins you can\u2019t or won\u2019t pay become debt tokens, \u22121 point each.', 'Shields from a finished Work count from the next battles on.'].concat(g2x(1) && g2x(4) ? ['The Work is turned up after the Notables are used, so a stage built with a Notable can\u2019t join it.'] : []))}<details><summary>All Works</summary>${Object.values(EG.WORKS).map(k => `<p><b>${k.n}</b> <span class="sub">Age ${ROM[k.a]}. ${g2Desc('work', k.id)}</span></p>`).join('')}</details></details>`};
  const inPlay = [1, 2, 4].filter(b => S.x & b), rest = [1, 2, 4].filter(b => !(S.x & b));
  return `<div class="g2-rules"><h2 class="cin">Grand table rules</h2><p class="sub">${gtOptsText({rules:2, x:S.x || 0, side:S.side || 'r'})}. Three ages, everyone plays at once.</p>
  <details open><summary>A round</summary><p>In each age everyone gets ${g2x(2) ? 8 : 7} cards. Each round, everyone secretly chooses one card from their hand and does one thing with it:</p>${L(['<b>Build it</b> into your city by paying its cost.', '<b>Build your next wonder stage</b> with it: you pay for the stage, and the card goes under your board.', '<b>Sell it</b> for 3 coins.'])}<p>Then all choices happen together and the hands move on: to the <b>left</b> in Ages I and III, to the <b>right</b> in Age II. After ${g2x(2) ? 7 : 6} rounds the last card is thrown away.</p></details>
  <details><summary>Paying</summary>${L([`There are seven resources: ${G2RES().map(r => `${ic(r)} ${RN[r].toLowerCase()}`).join(', ')}.`, 'Your brown and grey cards and your board make resources for every build. They\u2019re never used up.', 'Some makers give <b>one of two</b> resources for each build. They are shown in a frame.', 'What you\u2019re missing you buy from a <b>neighbor</b> who makes it: 2 coins a unit, paid to them. Some cards make it 1 coin, often only on one side.', 'Makers with a dashed frame work only for their owner. Neighbors can\u2019t buy from them.', 'You need all the coins at the start of the round. What you earn in a round comes after everyone has paid.', 'A building starts to work in the round after you build it: only then can its resources pay for something.', '<b>Chains:</b> many cards are free if you have an earlier card. The card\u2019s text names both.', 'You can\u2019t have the same card twice.'])}</details>
  <details><summary>Battles</summary><p>At the end of each age everyone compares shields with both neighbors. More shields win <b>+${w[1]}</b> in Age I, <b>+${w[2]}</b> in Age II and <b>+${w[3]}</b> in Age III. Fewer: <b>\u22121</b>. Equal: nothing.</p></details>
  <details><summary>Science</summary><p>Green cards have signs from three fields: ${['quill', 'compass', 'wheel'].map(k => `${sciIc(k)} ${EG2.SIGN_NAME[k]}`).join(', ')}.</p>${L(['Each field scores the <b>square</b> of its signs: 1, 4, 9, 16, 25\u2026', 'Each set of three different signs scores <b>7 more</b>.', 'A wild sign counts for any field. It\u2019s placed at the end where it scores most.'])}<p>Example: three of one sign and one of each other: 9 + 1 + 1 + 7 = 18.</p></details>
  <details><summary>Wonders</summary><p>Every player has a different wonder. It makes one resource from the start and has two to four stages, built in order. The <b>sun</b> side is simpler, the <b>moon</b> side has unusual powers.</p>${Object.keys(EG2.BOARDS).map(id => { const B = EG.BOARDS[id]; return `<details><summary><span>${ic(B.side === 'm' ? 'xmoon' : 'xsun')} ${EG.boardName(id)} ${ic(B.home)}</span></summary>${B.stages.map((st, k) => `<p>${ROM[k + 1] || 'IV'}: ${g2CostHTML(st)} <span class="sub">${g2Desc('stage', id, k)}</span></p>`).join('')}</details>`; }).join('')}</details>
  <details><summary>Guilds</summary><p>${S.seats.length + 2} of the ${all(c => EG2.CARDS[c.id] && c.t === 'gld').length} purple cards are in Age III. Most of them count your two neighbors\u2019 cities, not your own.</p>${all(c => EG2.CARDS[c.id] && c.t === 'gld').map(row).join('')}</details>
  ${inPlay.map(b => ch[b]).join('')}
  <details><summary>Final scoring</summary>${L(['Battle points', '1 point for every 3 coins', 'Points on your wonder stages, blue, yellow and purple cards', 'Science'].concat(g2x(1) ? ['Hired Notables'] : [], g2x(2) ? ['Dark cards'] : [], g2x(4) ? ['Great Works you joined that were finished'] : [], S.x & 6 ? ['\u22121 for each debt token'] : []))}<p>Most points wins. A tie goes to the player with more coins; otherwise the win is shared.</p></details>
  <details><summary>Icon guide</summary><div class="glossary">${G2RES().map(r => g(ic(r), RN[r])).join('')}${g(g2Ei('WC'), 'One of these for each build; neighbors can buy it')}${g(g2Fl('GPL'), 'One of these for each build, only for the owner')}${g(coinIc(3), 'Coins')}${g(vpIc(4), 'Points')}${g(ic('shield'), 'Shield')}${g(ic('link'), 'Free through an earlier card')}${g(ic('xleft') + g2Sw('raw'), 'Raw materials from the left neighbor cost 1 coin')}${g(ic('xright') + g2Sw('man'), 'Goods from the right neighbor cost 1 coin')}${['quill', 'compass', 'wheel'].map(k => g(sciIc(k), 'Science: ' + EG2.SIGN_NAME[k])).join('')}${g(ic('xwildsci'), 'Any science sign')}${g(ic('pyramid'), 'Wonder stage')}${g(ic('xfree'), 'A free build')}${g(ic('grave'), 'Build from the discard pile')}${g(ic('xcopy'), 'Copies a neighbor\u2019s guild')}${g(g2Who('nb'), 'Counts both neighbors')}${g(g2Who('all'), 'Counts you and both neighbors')}${S.x & 6 ? g(ic('xdebt'), 'Debt token') : ''}${g2x(2) ? g(ic('xenvoy'), 'Envoy: no battles in this age') + g(ic('xmask'), 'Copies a neighbor\u2019s science sign') : ''}${g2x(4) ? g(ic('xjoin'), 'Joined the Great Work') : ''}${g(ic('gtbot'), 'Computer player')}</div></details>
  ${rest.length ? `<h3 class="cin">Add-ons for another game</h3>${rest.map(b => ch[b]).join('')}` : ''}</div>`;
}
function g2Primer(){
  const P2 = [
    ['A big table', 'Three to seven cities grow side by side over three ages. Computer players can fill any seat. Most points at the end wins.', 'pyramid'],
    ['Everyone at once', 'Each round everyone picks one card from their hand: <b>build</b> it, use it for your <b>next wonder stage</b>, or <b>sell</b> it for 3 coins. Then the hands move on to the next player.', 'cards'],
    ['Seven resources', 'What your city makes is there for every build. If something is missing you buy it from the neighbor who makes it. The number on a card is what building it costs you right now.', 'I'],
    ['Science and battles', 'Two of the same green sign score 4, three score 9, and a set of three different signs adds 7. At the end of each age you compare shields with both neighbors.', 'wheel']];
  if(g2x(1)) P2.push(['Notables', 'First you choose four people. Before each age you hire one, tuck one under your wonder, or sell one.', 'xntb']);
  if(g2x(2)) P2.push(['Back Alleys', 'Dark cards make others lose coins. You may pay less, but each missing coin becomes a debt token: \u22121 point. An envoy keeps you out of the battles.', 'xalley']);
  if(g2x(4)) P2.push(['Great Works', 'When you build a wonder stage you can join the Work of the age for a few coins. If enough players join, they all gain. If not, the others pay.', 'xwork']);
  P2.push(['The coach helps', 'The owl suggests a move and explains the basics. Tap any card for details, and any player to look at their city.', null]);
  return P2;
}
function g2PrimerHTML(n){
  const P2 = g2Primer(), [t, p, i] = P2[Math.min(n, P2.length - 1)];
  return `<div style="text-align:center">${i ? `<span class="gx-ai g2-big">${ic(i)}</span>` : OWL.replace('class="owl"', 'style="width:64px;height:64px"')}</div><h2 class="cin" style="text-align:center;padding-right:0">${t}</h2><p style="font-size:17px">${p}</p><p class="sub" style="text-align:center">${n + 1} / ${P2.length}</p>
   <div class="actions">${n < P2.length - 1 ? `<button class="btn main" data-act="gtprimer" data-n="${n + 1}">Next</button>` : '<button class="btn main" data-act="close">Let\u2019s play</button>'}${n > 0 ? `<button class="btn alt" data-act="gtprimer" data-n="${n - 1}">Back</button>` : ''}</div>`;
}
document.head.insertAdjacentHTML('beforeend', `<style id="g2-css">
/* setup: rules, wonder sides, add-ons */
.gx-setup h3.cin,.gx-lopts h3.cin{margin:14px 0 5px;font-size:17px;line-height:1.2}.gx-setup>h3.cin:first-child{margin-top:6px}
.gx-opts .seg,.gx-lopts .seg{margin-top:2px}.gx-opts .sub{margin:6px 0 0}.gx-seg3{grid-template-columns:repeat(3,1fr)}
.gx-seg3 button{display:flex;align-items:center;justify-content:center;gap:6px}.gx-seg3 .ic{width:20px;height:20px}
.gx-add{min-height:62px;gap:12px;padding:8px 0}.gx-add .tx{flex:1;line-height:1.25}.gx-add .tx small{display:block;margin-top:1px}
.gx-ai{flex:none;width:42px;height:42px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(180deg,#1f4b7c,#122f52);box-shadow:inset 0 0 0 1.5px var(--gold)}.gx-ai .ic{width:26px;height:26px}
.gx-lopts{margin:10px 0;padding:4px 12px 10px;border-radius:14px;background:rgba(107,74,14,.08)}p.gx-lopts{padding:8px 12px}
/* the table: seats around you, the hand, the work of the age */
.artp{display:block;width:100%;height:auto}
.g2-pic{display:block;position:relative;overflow:hidden;background:#e9d3a1}
.g2-pic>svg{position:absolute;inset:0;width:100%;height:100%}
.g2-pass{display:flex;align-items:center;gap:6px;min-height:40px;font-size:14px;line-height:1.2;color:var(--dim);margin:0 2px}
.g2-pass b{color:var(--ink)}.g2-pass .gx-link{white-space:nowrap}.g2 .gx-sec h2,.g2 .gx-sec .mini,.g2 .gx-sec button{white-space:nowrap}.g2-pass>span{flex:1}.g2-pass .ic{width:20px;height:20px;color:var(--gold2)}
.g2-pass .arr{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--gold);color:#3d2a06}.g2-pass .arr svg{width:17px;height:17px}.g2-pass .arr.r svg{transform:scaleX(-1)}
.g2-seats{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:9px 5px;margin:4px 0 8px}
.g2-seat{position:relative;display:block;width:100%;padding:0 0 4px;border-radius:11px;text-align:center;color:var(--ink);background:linear-gradient(180deg,rgba(255,255,255,.13),rgba(255,255,255,.04));box-shadow:inset 0 0 0 1px var(--line);font-variant-numeric:lining-nums tabular-nums;line-height:1.1}
.g2-seat .g2-pic{height:30px;border-radius:11px 11px 0 0}.g2-seat .g2-pic::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 45%,rgba(18,47,82,.75))}
.g2-seat.me{background:linear-gradient(180deg,rgba(229,180,79,.38),rgba(229,180,79,.1));box-shadow:inset 0 0 0 2px var(--gold),0 0 14px rgba(229,180,79,.25)}
.g2-seat.nb{box-shadow:inset 0 0 0 1.5px rgba(238,140,102,.95)}.g2-seat.out{opacity:.6}
.g2-seat .n{display:block;font:700 12px Cinzel,serif;white-space:nowrap;overflow:hidden;text-overflow:clip;padding:3px 2px 0}
.g2-seat .v{display:flex;align-items:center;justify-content:center;gap:2px;margin-top:2px;font-size:14px;font-weight:800}
.g2-seat .v .coin{font-size:12px}.g2-seat .v .vp{font-size:13px;width:1.7em;height:1.7em}.g2-seat .v .ic{width:14px;height:14px}
.g2-seat .st{position:absolute;right:3px;top:3px;z-index:1;min-width:18px;height:18px;border-radius:9px;display:grid;place-items:center;font-size:11px;font-weight:800;line-height:1;box-shadow:0 1px 3px rgba(0,0,0,.5)}
.g2-seat .st.ok{background:#23754a;color:#fff}.g2-seat .st.wait{display:flex;align-items:center;justify-content:center;gap:2px;padding:0 3px;background:rgba(10,28,50,.85)}
.g2-seat .st.wait i,.g2-tp .st.wait i{width:4px;height:4px;border-radius:50%;background:var(--gold2);animation:gxdot 1.2s ease-in-out infinite}.g2-seat .st.wait i:nth-child(2){animation-delay:.2s}.g2-seat .st.wait i:nth-child(3){animation-delay:.4s}
.g2-seat .st.ch{background:var(--gold);color:#3d2a06}
.g2-seat .nbt{position:absolute;left:50%;transform:translateX(-50%);top:-7px;z-index:2;font:800 10px "Alegreya Sans";text-transform:uppercase;letter-spacing:.04em;background:#a8401c;color:#fff;border-radius:6px;padding:0 5px;line-height:14px;white-space:nowrap}
.g2-seat .nbt.you{background:var(--gold);color:#3d2a06}
.g2-seat .bot{position:absolute;left:3px;top:3px;z-index:1;width:16px;height:16px;border-radius:50%;background:rgba(10,28,50,.75);display:grid;place-items:center}.g2-seat .bot .ic{width:11px;height:11px}
.g2-seat .pp{display:flex;justify-content:center;gap:3px;margin-top:3px;min-height:7px}.g2-seat .pp i,.g2-pips i{width:7px;height:7px;border-radius:2px;transform:rotate(45deg);box-shadow:inset 0 0 0 1.3px var(--gold2)}.g2-seat .pp i.on,.g2-pips i.on{background:var(--gold2)}
.g2-seat .fl{display:flex;justify-content:center;align-items:center;gap:2px;margin-top:3px;font-size:11px;font-weight:800;min-height:15px}.g2-seat .fl .ic{width:14px;height:14px}.g2-seat .fl>span{display:inline-flex;align-items:center}
.g2-seats.few .g2-seat .n{font-size:14px}.g2-seats.sn .g2-seat .n{font:800 11px 'Alegreya Sans';letter-spacing:-.2px;padding:4px 0 1px;text-overflow:clip}.g2-seats.xs .g2-seat .n{font-size:10px;letter-spacing:-.4px;text-overflow:ellipsis}.g2-seats.few.sn .g2-seat .n{font-size:13px}.g2-seats.few .g2-seat .v{gap:6px;font-size:15px}.g2-seats.few .g2-seat .g2-pic{height:36px}
.g2-work{display:flex;align-items:stretch;gap:10px;width:100%;min-height:56px;text-align:left;border-radius:12px;overflow:hidden;margin:0 0 8px;background:linear-gradient(90deg,rgba(229,180,79,.26),rgba(255,255,255,.06));box-shadow:inset 0 0 0 1.5px var(--gold);color:var(--ink);line-height:1.2;padding:0}
.g2-work .g2-pic{flex:none;width:84px}.g2-work .tx{flex:1;padding:6px 0;align-self:center}.g2-work b{display:block;font:700 14px Cinzel,serif;color:var(--gold2)}.g2-work .ef{display:flex!important;align-items:center;gap:5px;flex-wrap:wrap;font-size:15px!important;margin-top:2px}.g2-work .jc{display:inline-flex;align-items:center;gap:3px;margin-left:4px;padding-left:8px;border-left:1px solid var(--line)}.g2-work .cnt{white-space:nowrap}.g2-work small{display:block;font-size:13px;color:var(--ink);opacity:.9}
.g2-work .cnt{flex:none;align-self:center;padding-right:10px;text-align:center;font-size:12px;color:var(--dim)}.g2-work .cnt b{font:800 18px "Alegreya Sans";color:var(--ink)}
.g2-work.done{box-shadow:inset 0 0 0 1.5px #5fe08a}
.g2-pips{display:flex;gap:4px;justify-content:center;margin:2px 0 3px}
.g2 .gx-sec{margin:6px 2px 2px;align-items:center}.g2 .gx-sec h2{font-size:18px}
.g2-hand{gap:7px;margin:2px 0 8px;--cw:calc((min(100vw,var(--wrapw,600px)) - 41px)/4)}.g2-hand.c3{grid-template-columns:repeat(3,var(--cw));justify-content:center}.g2-hand.c2{grid-template-columns:repeat(2,var(--cw));justify-content:center}.g2-hand.c5{grid-template-columns:repeat(6,calc((var(--cw) - 7px)/2));justify-content:center}.g2-hand.c5>*{grid-column:span 2}.g2-hand.c5>:nth-child(4){grid-column:2/span 2}
.g2-hand .card{aspect-ratio:1/1.3;border-radius:9px;background:linear-gradient(180deg,#fdf7e6,#ecdcb6);display:flex;flex-direction:column}
.g2-hand .card .band{height:21%;flex:none;align-items:center;padding:0 4%;flex-wrap:nowrap;overflow:hidden}
.g2-hand .card .band .ic{width:.95em;height:.95em}.g2-hand .card .band.many .ic{width:.74em;height:.74em}.g2-hand .card .band.max .ic{width:.62em;height:.62em}
.g2-hand .card .eff{position:relative;height:auto;flex:1;padding:2px 3%;font-size:1.02em}
.g2-hand .card .eff .ei{position:relative;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:2px 3px;padding-top:13px}.g2-hand .card .eff{min-height:0}.g2-hand .card .ei.two{font-size:.8em;padding-top:15px;gap:0 3px}.g2-hand .card .ei.two .vp{width:1.6em;height:1.6em}.g2-hand .card .ei.two+*{min-height:0}.g2-hand .card .g2-ei.f4{font-size:.66em}.g2-stages .g2-ei.f4,.g2-work .g2-ei.f4{font-size:.8em}.g2-hand .card .band{display:flex}.g2-hand .card .bk{display:block}.g2-hand .card .eff .coin{font-size:.8em}.g2-hand .card .eff .vp{font-size:.85em}
.g2-hand .card .bk{position:absolute;left:0;right:0;bottom:22%;height:52%;color:var(--c);opacity:.2;pointer-events:none}.g2-hand .card .bk svg{width:100%;height:100%}
.g2-hand .card .nm{position:relative;height:auto;flex:none;padding:0 3px 3px!important;font-size:max(11px,.6em);line-height:1.05;min-height:2.3em;display:flex;align-items:center;justify-content:center}
.g2-hand .card .tag{right:3px;top:calc(21% + 3px);bottom:auto;font-size:max(11px,.6em);padding:1px 5px}
.g2-hand .card .tag2{position:absolute;left:3px;top:calc(21% + 3px);width:17px;height:17px;border-radius:50%;background:#23754a;color:#fff;display:grid;place-items:center}.g2-hand .card .tag2 .ic{width:12px;height:12px}
.t-aly{--c:#4a3763}.t-ntb{--c:#a8541f}.t-wrk{--c:#8a6420}
.card.t-aly{background:linear-gradient(180deg,#efe6f5,#cdbde0)!important}
/* a mixed maker: one or the other */
.g2-ei{display:inline-flex;align-items:center;padding:0 2px;border-radius:7px;background:rgba(255,255,255,.14);box-shadow:inset 0 0 0 1px rgba(247,217,138,.55)}.g2-ei em{font-style:normal;opacity:.6;margin:0 -1px}
.sheet .g2-ei,.card .g2-ei{background:rgba(107,74,14,.1);box-shadow:inset 0 0 0 1px rgba(107,74,14,.45)}
/* the city */
.g2-city{padding:0 0 10px;overflow:hidden}
.g2-hero{position:relative;height:104px;overflow:hidden;border-radius:var(--r) var(--r) 0 0}
.g2-hero .g2-pic{position:absolute;inset:0}.g2-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,28,50,.15) 20%,rgba(14,36,64,.92))}
.g2-hero .hd{position:absolute;left:10px;right:10px;bottom:6px;z-index:1;display:flex;align-items:flex-end;gap:10px}
.g2-hero .hd>div{flex:1;line-height:1.15;text-shadow:0 1px 4px #000}.g2-hero .hd b{display:block;font:700 17px Cinzel,serif;color:#fff}.g2-hero .hd small{display:flex;align-items:center;gap:4px;font-size:13px;color:#fbeccb}
.g2-hero .stat{font-size:18px;text-shadow:0 1px 4px #000;font-weight:800;gap:2px}
.g2-city .bd{padding:0 10px}
.g2-stages{display:grid;grid-template-columns:repeat(var(--k,3),minmax(0,1fr));gap:6px;margin-top:8px}
.g2-stages .wmini{min-height:62px;text-align:left;width:100%;color:var(--ink);cursor:pointer;padding:5px 6px}
.g2-stages .wmini .cst{display:flex;flex-wrap:wrap;gap:1px;margin-top:3px;font-size:12px;min-height:15px}.g2-stages .wmini .ef{display:flex;flex-wrap:wrap;align-items:center;gap:2px;margin-top:3px;font-size:14px}
.g2-stages .wmini.built{color:#2b1d05}.g2-stages .wmini.nx{box-shadow:inset 0 0 0 2px var(--gold2);background:rgba(229,180,79,.16)}
.g2-stages.k4 .wmini{padding:4px}.g2-stages.k4 .wmini .cst{font-size:11px}
.g2-line{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-top:8px;font-size:16px}.g2-line .lb{flex:none;min-width:44px;font-size:13px;color:var(--dim)}
.g2-sci{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.g2-sc{display:inline-flex;align-items:center;gap:3px;padding:2px 7px 2px 3px;border-radius:9px;background:rgba(47,143,91,.28);font-weight:800;font-size:15px;box-shadow:inset 0 0 0 1px rgba(95,224,138,.3)}.g2-sc.zero{opacity:.5}
.g2-sc.tot{background:none;box-shadow:none;padding:0}
.sheet .g2-sc{background:#dcefdf;box-shadow:inset 0 0 0 1px #8cc3a0}
.g2-ppl{display:flex;gap:6px;flex-wrap:wrap}
.g2-pp{display:flex;align-items:center;gap:6px;min-height:42px;padding:3px 9px 3px 3px;border-radius:10px;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(247,217,138,.45);font-size:13px;font-weight:700;color:inherit;text-align:left;line-height:1.1}
.g2-pp .g2-pic{flex:none;width:44px;height:36px;border-radius:8px}
.g2-any{font:800 .8em "Alegreya Sans";text-transform:uppercase;letter-spacing:.03em}
.g2-ei em,.g2-per em{font-style:normal;opacity:.65;font-size:.8em;margin:0 1px}.g2-ei.own{box-shadow:none;outline:1.5px dashed rgba(247,217,138,.75);outline-offset:-1px}.sheet .g2-ei.own,.card .g2-ei.own,.g2-ntb .g2-ei.own{outline-color:rgba(107,74,14,.7)}
.g2-per{display:inline-flex;align-items:center;gap:1px;white-space:nowrap}.g2-per b{font-size:.85em;font-weight:800}.g2-per .cc,.g2 .eff .cc{min-width:1.05em;height:1.05em;font-size:.72em;margin:0 1px;padding:0 2px}
.g2-who{font-size:.85em;line-height:1;letter-spacing:-1px;margin-left:1px;opacity:.85}.g2-hand .card .g2-who{font-size:.72em}.glossary .g2-who{font-size:1.3em}.g2-hue{background:linear-gradient(90deg,var(--mil) 0 25%,var(--com) 25% 50%,var(--sci) 50% 75%,var(--civ) 75%)!important}
.g2-vs{position:relative}.g2-vs::after{content:"+";position:absolute;right:-3px;top:-5px;font:800 .8em "Alegreya Sans";color:#1e8a4a}.g2-vs.dn::after{content:"\u2212";color:#c0392b}
.g2-gap{margin-top:8px}.g2-wk{display:inline-flex;align-items:center;gap:4px;font-size:14px;font-weight:700}
.sheet .g2-pp{background:#fff8e8;box-shadow:inset 0 0 0 1px #d9c08f}.sheet .g2-line .lb{color:var(--pdim)}
/* neighbours */
.g2-nbs{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:6px}
.g2-nb{display:block;width:100%;text-align:left;border-radius:11px;overflow:hidden;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(238,140,102,.75);color:var(--ink);padding:0 0 7px;font-size:15px}
.g2-nb .g2-pic{height:34px}.g2-nb .g2-pic::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,28,50,.1),rgba(14,36,64,.85))}
.g2-nb .nn{position:absolute;left:8px;right:8px;bottom:3px;z-index:1;font:700 14px Cinzel,serif;color:#fff;text-shadow:0 1px 3px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.g2-nb .pr{display:flex;align-items:flex-start;gap:7px;padding:5px 8px 0;min-height:27px}.g2-nb .pr>.coin{flex:none;margin-top:1px;font-size:13px}.g2-nb .pr>div{display:flex;flex-wrap:wrap;gap:2px 7px;align-items:center}
.g2-nb .none{padding:6px 8px 0;color:var(--dim);font-size:13px}
/* card sheet */
.g2-shero~.gx-stats .coin,.g2-shero~.gx-stats .vp{display:inline-grid}
.g2-head{display:flex;gap:12px;align-items:center;margin:0 44px 6px 0}.g2-head .g2-pic{flex:none;width:92px;height:62px;border-radius:12px;box-shadow:0 2px 6px rgba(0,0,0,.25)}
.g2-head .tile{flex:none;width:62px;height:62px;border-radius:12px;background:linear-gradient(180deg,#fff,#ecdcb6);box-shadow:inset 0 0 0 2px var(--c),inset 0 14px 0 var(--c);position:relative;overflow:hidden;color:var(--c);display:grid;place-items:end center;padding-bottom:4px}.g2-head .tile svg{width:44px;height:40px}
.g2-head h2{padding:0}
.g2-eff{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:24px;margin:4px 0}
.g2-txt{font-size:16px;line-height:1.35;margin:4px 0 8px}
.g2-cost{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;margin:4px 0;font-size:17px}.g2-cost .sub{margin-right:2px}
.g2-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.g2-acts .w2{grid-column:1/-1}
.g2-acts .btn{flex-direction:column;gap:1px;line-height:1.2;min-height:54px;padding:7px 8px}
.g2-acts .btn>span{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:5px}
.g2-acts .btn small{display:flex;gap:4px;align-items:center;flex-wrap:wrap;justify-content:center;font-weight:600}
.g2-acts .btn[disabled]{opacity:1;background:#e3d8c3;color:#5f5241;box-shadow:inset 0 0 0 1.5px rgba(95,82,65,.35)}.g2-acts .btn[disabled] small.why{color:#8a2a12}
.btn.g2-join{background:linear-gradient(160deg,#ffe9a8,#d9872f);color:#2b1d05}.btn.g2-free{background:linear-gradient(#2f8f5b,#1c6b40);color:#fff}
.g2-stl{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin:4px 2px -3px;font-size:15px}.g2-stl .ef,.g2-stl .cst{display:inline-flex;align-items:center;flex-wrap:wrap;gap:3px 5px}.g2-stl em{font-style:normal;opacity:.6}.g2-stl>b{color:#7a4a00}
.g2-tip{display:flex;align-items:center;gap:7px;margin:6px 0;color:var(--pdim);font-size:15px}.g2-tip svg{width:24px;height:24px;flex:none}
.g2-shero{position:relative;height:120px;margin:-16px -16px 10px;overflow:hidden;color:#fff}.g2-shero .g2-pic{position:absolute;inset:0}.g2-shero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,28,50,.05) 25%,rgba(14,36,64,.93))}
.g2-shero>div{position:absolute;left:16px;right:16px;bottom:9px;z-index:1;text-shadow:0 1px 4px #000}.g2-shero h2{color:#fff;padding:0}.g2-shero p{margin:2px 0 0;font-size:14px;color:#fbeccb}
.g2-pts{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:5px}.g2-pt{display:flex;align-items:center;gap:4px;padding:5px 8px;border-radius:9px;background:#fff8e8;font-size:14px}.g2-pt i:not(.cc){flex:1;font-style:normal;color:var(--pdim)}.g2-pt .ic{width:16px;height:16px}.g2-pt .cc{min-width:14px;height:14px}
.g2-off{font:600 12px "Alegreya Sans";color:var(--pdim);margin-left:4px}.g2-rules details details summary{font-size:14px;min-height:40px}.g2-rules summary .ic{margin-right:3px}
.gx-ai.g2-big{display:inline-grid;width:68px;height:68px;border-radius:18px}.g2-big .ic{width:42px;height:42px}
/* war: one line a player, so that seven fit with the button */
.g2-war .gx-swords .ic{width:44px;height:44px}.g2-war .gx-wr{grid-template-columns:78px 34px minmax(0,1fr) auto;gap:4px 6px;padding:5px 0;min-height:36px}.g2-war .gx-wr .rchips{grid-column:auto;flex-wrap:nowrap;gap:4px}.g2-war .gx-wr .rc{white-space:nowrap;padding:3px 7px;font-size:13px}.g2-war .gx-wr .shn{margin:0}.g2-war .gx-wr .tot{min-width:24px}
/* final scores */
table.g2-sctab{font-size:15px}table.g2-sctab .lb{width:31%}table.g2-sctab td{padding:4px 2px!important}table.g2-sctab td:first-child{font-size:14px}table.g2-sctab td:first-child .ic,table.g2-sctab td:first-child .cc{width:15px;min-width:15px;height:15px;margin-right:2px;vertical-align:-2px}table.g2-sctab td:first-child .coin{font-size:10px;vertical-align:1px}
table.g2-sctab td:not(:first-child),table.g2-sctab th:not(:first-child){text-align:center!important}table.g2-sctab td.z{color:#b7a583}table.g2-sctab .g2-pic{height:26px;border-radius:7px 7px 0 0;margin-bottom:2px}table.g2-sctab th{padding:0 1px 3px!important}
table.g2-sctab th:not(.lb){font-size:13px;letter-spacing:0;text-overflow:clip}table.g2-sctab.sn th:not(.lb){font:800 11px 'Alegreya Sans'}table.g2-sctab.vn th:not(.lb){vertical-align:top}table.g2-sctab.vn .nn{display:inline-block;writing-mode:vertical-rl;transform:rotate(180deg);font-size:13px;line-height:1.1;padding:3px 0;max-height:80px}table.g2-sctab.many .lb{width:27%}table.g2-sctab.many td:first-child{font-size:13px}
.g2-over .banner svg{width:78px;height:50px}.g2-over .banner{padding:0}.g2-over .banner h2{font-size:24px;padding:0 44px}
/* people: draft and hiring */
.g2-ntb .ef{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:18px;min-height:26px}.g2-ntb .p{font-size:13.5px;line-height:1.25}.g2-ntb .fo{margin-top:auto;padding-top:4px;font-size:13px;font-weight:800}.g2-ntb .fo.ok{color:#1e6b3a}.g2-ntb .fo.no{color:#8a2a12}
.g2-ntbs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;margin:6px 0 10px}
.g2-ntb.sug{margin:0;border-radius:13px;font-size:inherit}.g2-ntb{position:relative;display:flex;flex-direction:column;text-align:left;width:100%;border-radius:13px;overflow:hidden;background:linear-gradient(180deg,#fdf7e6,#ecdcb6);color:var(--pink);box-shadow:0 3px 9px rgba(0,0,0,.35);padding:0}
.g2-ntb .g2-pic{height:72px}.g2-ntb .tx{padding:5px 9px 9px;display:flex;flex-direction:column;gap:2px;flex:1}.g2-ntb b{font:700 15px/1.1 Cinzel,serif}.g2-ntb p{margin:0;font-size:13.5px;line-height:1.25}
.g2-ntb .fee{position:absolute;right:7px;top:7px;z-index:1;font-size:18px}.g2-ntb.pk{box-shadow:0 0 0 3px var(--gold2),0 0 18px rgba(247,217,138,.8)}.g2-ntb.dim{opacity:.55}.g2-ntb.sug .tx>b{color:inherit}.g2-ntb.sug .vp b,.g2-hand .card.sug .vp b{color:#fff}.g2-hand .card.sug .g2-per>b{color:inherit}.g2-ntb.sug .g2-per>b{color:inherit}.g2-ntb.sug{box-shadow:0 0 0 2.5px #fff8e6,0 0 12px rgba(255,248,230,.6)}
.g2-step{display:flex;align-items:center;gap:8px;margin:8px 2px 2px;font-size:14px;color:var(--dim);line-height:1.3}
/* war, work and recap */
.g2-out{display:flex;gap:10px;align-items:center;border-radius:12px;overflow:hidden;background:#fff8e8;margin:10px 0;box-shadow:inset 0 0 0 1.5px var(--won)}.g2-out .g2-pic{flex:none;width:72px;align-self:stretch;min-height:64px}.g2-out>div{padding:7px 10px 7px 0;line-height:1.25;font-size:14px}.g2-out b{font-family:Cinzel,serif}
.g2-out.good{box-shadow:inset 0 0 0 2px #2f8f5b}.g2-out.bad{box-shadow:inset 0 0 0 2px #b3402a}
.g2-rc .rc .ic{width:1.05em;height:1.05em}@media (prefers-reduced-motion:reduce){.g2 ::after,.g2 ::before,.g2-stages .wmini::after{animation:none!important}}.g2-stages .wmini.built .g2-per>.cc,.g2-stages .wmini.built .ef>.cc{box-shadow:0 0 0 1.5px rgba(61,42,6,.55)}.g2-sn{font:800 13px 'Alegreya Sans';letter-spacing:-.2px}@media (max-width:359px){.g2-rc .g2-sn{font-size:12px}.g2-war .gx-wr{grid-template-columns:66px 30px minmax(0,1fr) auto;gap:4px}.g2-war .gx-wr b{font-size:13px}.g2-war .gx-wr .g2-sn{font-size:12px}.g2-war .gx-wr .rchips{gap:3px}.g2-war .gx-wr .rc{font-size:12px;padding:3px 5px;letter-spacing:-.2px;flex:none}.g2-war .gx-wr .tot{min-width:20px}}
.g2-pay{display:grid;gap:8px;margin-top:10px}.g2-pay .btn{justify-content:space-between;text-align:left}.g2-pay .btn>span:last-child{display:flex;gap:6px;align-items:center}
/* the table device */
.g2 .gx-pass .pill{color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line);min-height:40px;font-size:13px}
.g2-tp .g2-hero .hd{gap:8px}.g2-tp .hd>div{min-width:0}.g2-tp .g2-hero .hd b,.g2-tp .g2-hero .hd small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.g2-tp .g2-hero .hd small .ic{width:13px;height:13px;vertical-align:-2px}.g2-tp .hd .st{position:absolute;right:-2px;bottom:43px}.g2-t67 .g2-hero .stat{font-size:15px}.g2-t67 .g2-hero .hd{gap:6px}.g2-t67 .g2-tp .g2-hero{height:66px}.g2-t67 .g2-tp{min-height:0!important}.g2-t67 .g2-tp .hd .st{bottom:35px}.g2-t67 .cnt{display:flex!important}.g2-t67 .g2-line{font-size:14px}.g2-t67 .g2-sc{font-size:13px}.g2-t67 .g2-sc .sci{font-size:.8em}.g2-xl{font-size:13px;font-weight:700}.g2-xl span{display:inline-flex;align-items:center;gap:3px}.g2-tp .g2-line{margin-top:2px;font-size:15px}

.g2-tp .g2-hero{height:74px;margin:-8px -10px 4px;border-radius:var(--r) var(--r) 0 0}
.g2-tp .g2-stages{margin-top:2px;gap:4px}.g2-tp .g2-stages .wmini{min-height:44px;padding:3px 5px}
@media (max-width:359px){.g2-hand{--cw:calc((100vw - 38px)/4);gap:6px}.g2-seats{gap:9px 3px}.g2-seat .n{font-size:10.5px;padding:3px 1px 0}.g2-seat .v{gap:0}.g2-seat .v .coin{font-size:11px}.g2-seat .v .vp{font-size:12px}.g2-work .g2-pic{width:62px}.g2-pass{font-size:13px}.g2-ntb .g2-pic{height:60px}.g2-ntb p{font-size:13px}.g2-pass .gx-link{white-space:normal;max-width:52px;line-height:1.1}}
@media (max-width:359px){.g2-ntb .g2-pic{height:48px}.g2-ntb b{font-size:14px}.g2-ntb .p,.g2-ntb p{font-size:12.5px;line-height:1.2}.g2-ntb .tx{padding:4px 7px 6px}.g2-seat .g2-pic{height:18px}.g2-work{min-height:44px;margin-bottom:2px}.g2-work .g2-pic{width:58px}.g2-hand .card{aspect-ratio:1/1.17}.g2-hand .card .ei.two{font-size:.68em;padding-top:14px}.g2 .gx-sec h2{font-size:16px}.g2 .gx-sec .mini{font-size:12px}.g2 .gx-sec{margin:2px 2px 0}.g2-hand{gap:6px}table.g2-sctab .lb{width:33%}table.g2-sctab td:first-child{font-size:13px}table.g2-sctab.many .lb{width:29%}table.g2-sctab.many td:first-child{font-size:12px;letter-spacing:-.2px}table.g2-sctab.many td{font-size:14px}}
/* Pocket Table on an iPhone Duo: the pass-the-device screen starts below the clock corner when its middle reaches it (games-ios/docs/LAYOUT.md) */
.gx-gate{padding-top:max(calc(60px + env(safe-area-inset-top)),min(var(--sbox-h,0px),calc(max(0px,var(--sbox-r,0px) - max(14px,(100vw - 520px) / 2)) * 999)))}
/* big screens: the hand beside the city (.pg, from 900px), its cards sized by their column */
@media (min-width:900px){.pg-a .gx-hand{--cw:calc((100cqw - 24px)/4)}.pg-a .g2-hand{--cw:calc((100cqw - 21px)/4)}}
</style>`);
