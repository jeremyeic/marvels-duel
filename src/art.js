// ===== Icons and pictures for the full rules and the add-ons (docs/FULL.md) =====
// One name only at the top (this file is pasted into the page's script). Symbols: 24x24 markup, no ids.
// Pictures: functions that return a whole <svg class="artp" viewBox="0 0 100 60">, the same every time for the same arguments.
//   ART.wonder('w_pyr'|'v_pyr_m', 's'|'m')   ART.bust('n_mason'|0-31, tint?)   ART.god('K'|'T'|'C'|'S'|'W', 'thoth'|0-2)   ART.work(1-3, 'k_road'|0-4)
// An id nobody has drawn yet gets a picture picked by its letters, so nothing breaks while the rules still change.
const ART = (() => {
const MIR = s => `<g transform="matrix(-1 0 0 1 24 0)">${s}</g>`;
const STAR = (x,y,r,q=.42,n=5) => { let d=''; for(let i=0;i<n*2;i++){ const a=Math.PI*(i/n-.5), k=i%2?r*q:r; d+=(i?'L':'M')+(x+k*Math.cos(a)).toFixed(1)+' '+(y+k*Math.sin(a)).toFixed(1); } return d+'z'; };
const ARROW = '<circle cx="17.2" cy="12" r="5.3" fill="#e5b44f" stroke="#6b4a0e"/><circle cx="17.2" cy="12" r="3" fill="none" stroke="#a8791f"/><path d="M1.8 12l7.4-7.2v4.4h6.6v5.6H9.2v4.4z" fill="#fff4d6" stroke="#6b4a0e" stroke-width="1.2" stroke-linejoin="round"/>';
// the five orders of gods share one medal: a disc in the order's colour with a pale emblem
const MEDAL = (c,e) => `<circle cx="12" cy="12" r="10" fill="${c}" stroke="#f7d98a" stroke-width="1.7"/><circle cx="12" cy="12" r="10.9" fill="none" stroke="#4a3208" stroke-width=".6"/>${e}`;
const LEAVES = [[3.6,16.6,-28],[2.6,12.6,-8],[3.4,8.6,14],[5.8,5.2,38]].map(([x,y,r]) => `<ellipse cx="${x}" cy="${y}" rx="1.5" ry="2.9" transform="rotate(${r} ${x} ${y})" fill="#5fae52" stroke="#2c5e2c" stroke-width=".6"/>`).join('');
const SYM = {
 I:'<path d="M1.2 7.2h5.3V5.8h15.3v4c-3.3.2-5 1.6-5 3.7v1.3h2.4v4.4h-13v-4.4h2.4v-1.3c0-3-3.2-4.3-7.4-6.3z" fill="#8296ae" stroke="#141b25" stroke-width="1.1" stroke-linejoin="round"/><path d="M7.2 7.4h13.6" stroke="#f0f6fc" stroke-width="1.6"/><path d="M7 18h11.4" stroke="#4d5f76" stroke-width="1.5"/>',
 L:'<path d="M5 6h14v12.5H5z" fill="#d287bf" stroke="#5b2450"/><path d="M5.5 10h13M5.5 15.6h13" stroke="#fff0fa" stroke-width="1.6"/><path d="M6.2 18.5v3.2M9.1 18.5v3.2M12 18.5v3.2M14.9 18.5v3.2M17.8 18.5v3.2" stroke="#d287bf" stroke-width="1.5"/><rect x="2.5" y="3.2" width="19" height="3.8" rx="1.9" fill="#a55b94" stroke="#5b2450"/>',
 xeither:'<path d="M15.6 3.6A8.6 8.6 0 0 0 5 17.2z" fill="#e5b44f" stroke="#6b4a0e" stroke-linejoin="round"/><path d="M8.4 20.4A8.6 8.6 0 0 0 19 6.8z" fill="#5b9bd8" stroke="#173c66" stroke-linejoin="round"/>',
 xleft:ARROW,
 xright:MIR(ARROW),
 xwildsci:`<circle cx="12" cy="12" r="9.6" fill="#e8f2e6" stroke="#2f8f5b" stroke-width="2"/><path d="${STAR(12,12.4,7)}" fill="#2f8f5b" stroke="#12432a" stroke-width=".9" stroke-linejoin="round"/>`,
 xdebt:'<g stroke="#5e1f12" stroke-linejoin="round"><path d="M11 3.2A8.8 8.8 0 0 0 7.6 20l2.6-4.4-2-3.4 3.4-3.4z" fill="#e5b44f"/><path d="M14.6 4A8.8 8.8 0 0 1 12 21.4l2.2-5.2-2.2-3.6 3.8-3.6z" fill="#cf9a34"/></g><path d="M5 12.5a6 6 0 0 1 2.6-4.6" stroke="#fff0c0" stroke-width="1.2" fill="none"/>',
 xenvoy:'<path d="M2 12.6l3-.4C6 9.8 8 9 10.2 9.6 9.6 6 11.4 3.4 14.6 2c.3 2.6 1 4.6 2 6.2l5.4-1.4-2.4 3 2 1.4-3.4 1c-1.2 3.4-4 5.4-8 5-2.6-.2-4.4-1.6-5-3.6z" fill="#fff" stroke="#22364f" stroke-width="1.2" stroke-linejoin="round"/><path d="M4 13.6l1.6 6.4" stroke="#3f7d3f" stroke-width="1.3"/><path d="M4.6 16.4c-2-.2-2.8 1-2.6 2.4 1.6.2 2.8-.8 2.6-2.4zM5 17.4c1.8-.8 3 0 3.4 1.4-1.6.8-3 .2-3.4-1.4z" fill="#5fae52" stroke="#2c5e2c" stroke-width=".5"/><circle cx="7" cy="11.8" r=".9" fill="#233"/>',
 xmask:'<path d="M4 4.5c5 2 11 2 16 0 .9 7.5-1.5 14.5-8 17-6.5-2.5-8.9-9.5-8-17z" fill="#f4e6c6" stroke="#5e3c1b" stroke-width="1.1" stroke-linejoin="round"/><path d="M6.4 9.6c1.6-1.2 3.2-1 4 .6-1.4 1-3 .8-4-.6zM17.6 9.6c-1.6-1.2-3.2-1-4 .6 1.4 1 3 .8 4-.6zM8 14.4c2.6 1 5.4 1 8 0-.6 3-2 4.4-4 4.4s-3.4-1.4-4-4.4z" fill="#3a1f3f"/>',
 xfree:'<path d="M2 9.5L10.5 3 19 9.5z" fill="#f7d98a" stroke="#6b4a0e" stroke-linejoin="round"/><path d="M3.5 19.5h14" stroke="#6b4a0e" stroke-width="2.2"/><path d="M5.5 10v8M10.5 10v8M15.5 10v8" stroke="#6b4a0e" stroke-width="3"/><path d="M5.5 10v8M10.5 10v8M15.5 10v8" stroke="#f6ecd5" stroke-width="1.5"/><circle cx="17.5" cy="17" r="5.5" fill="#23754a" stroke="#fff" stroke-width="1"/><path d="M14.8 17.2l2 2 3.5-4" fill="none" stroke="#fff" stroke-width="1.8"/>',
 xcopy:`<rect x="3" y="2.5" width="11.5" height="15.5" rx="2" fill="#c9a3e6" stroke="#3d2154"/><rect x="9" y="6" width="11.5" height="15.5" rx="2" fill="#7d4aa0" stroke="#3d2154"/><path d="${STAR(14.75,13.9,4.4)}" fill="#f7d98a"/>`,
 xsun:'<path d="M12 1v22M1 12h22M4.2 4.2l15.6 15.6M19.8 4.2L4.2 19.8" stroke="#e08a1e" stroke-width="2.2"/><circle cx="12" cy="12" r="6" fill="#ffd257" stroke="#a8620f" stroke-width="1.2"/>',
 xmoon:`<path d="M14.5 2.5a9.7 9.7 0 1 0 7 13.2A8.2 8.2 0 0 1 14.5 2.5z" fill="#dfe8fb" stroke="#3c4f86" stroke-width="1.2" stroke-linejoin="round"/><path d="${STAR(18.3,7.5,3.3,.4)}" fill="#ffe08a" stroke="#6b4a0e" stroke-width=".5"/>`,
 xwork:'<path d="M2.5 21.3h12" stroke="#5e3c1b" stroke-width="2.8"/><path d="M5 20.5L9.5 5.5M12.5 20.5L9 5.5M6.6 15.5h4.6M2.5 8.8l18-6.5" stroke="#5e3c1b" stroke-width="3.2"/><path d="M3.3 21.3h10.4M5 20.5L9.5 5.5M12.5 20.5L9 5.5M6.6 15.5h4.6M3.3 8.5l16.4-5.9" stroke="#dba763" stroke-width="1.7"/><path d="M18.8 3.8V11" stroke="#e8d7ae" stroke-width="1.5"/><path d="M18.8 3.8V11" stroke="#5e3c1b" stroke-width=".7"/><rect x="15" y="11" width="7.7" height="6.5" fill="#d5dade" stroke="#3e4449"/>',
 xjoin:'<path d="M11 5h11v14H11v-5l4 2V8l-4 2z" fill="#e5b44f"/><path d="M2 5h9v5l4-2v8l-4-2v5H2z" fill="#6aa8e2"/><path d="M12.5 6.5h8M3.5 6.5h6" stroke="#fff" stroke-width="1.2" opacity=".6"/><path d="M2 5h20v14H2zM11 5v5l4-2v8l-4-2v5" fill="none" stroke="#33220a" stroke-width="1.2" stroke-linejoin="round"/>',
 xntb:`<path d="M6 22.3c.2-3.4 1.9-4.6 4.1-5.1v-2h3.8v2c2.2.5 3.9 1.7 4.1 5.1z" fill="#efe6d2" stroke="#5e4a2b" stroke-linejoin="round"/><path d="M8 9.5C8 6 9.6 4 12 4s4 2 4 5.5-1.6 6.8-4 6.8-4-3.3-4-6.8z" fill="#fffaf0" stroke="#5e4a2b"/><path d="M8 9.3C8 5.5 9.5 3.5 12 3.5s4 2 4 5.8c-1-.3-1.8-1.3-2.2-2.3-1.4 1.2-3.9 1.3-5.8 2.3z" fill="#cbb88f" stroke="#5e4a2b" stroke-width=".8"/>${LEAVES+MIR(LEAVES)}`,
 xalley:'<path d="M3 22V11a9 9 0 0 1 18 0v11z" fill="#2c2438" stroke="#a99bc0" stroke-width="1.4"/><circle cx="12" cy="14" r="6" fill="#ffb93c" opacity=".35"/><path d="M12 4v4" stroke="#e8d7ae" stroke-width="1.2"/><path d="M9 10.5l1.2-2.5h3.6l1.2 2.5v6l-1 1.5h-4l-1-1.5z" fill="#ffd257" stroke="#6b4a0e"/><path d="M12 11v5.5" stroke="#fff6d0" stroke-width="1.8"/>',
 xoracle:'<path d="M12 1v4M4.5 3.2L6.8 6.6M19.5 3.2l-2.3 3.4" stroke="#e5b44f" stroke-width="2" stroke-linecap="round"/><path d="M1.5 14C5 8.5 8.5 7 12 7s7 1.5 10.5 7c-3.5 5.5-7 7-10.5 7S5 19.5 1.5 14z" fill="#fff" stroke="#3d2154" stroke-width="1.3" stroke-linejoin="round"/><circle cx="12" cy="14" r="4.8" fill="#7d4aa0" stroke="#3d2154"/><circle cx="12" cy="14" r="2" fill="#1d0f2b"/><circle cx="13.6" cy="12.4" r="1.1" fill="#fff"/>',
 xomen:`<circle cx="12" cy="12" r="10" fill="#3f3a86" stroke="#c9b8f0" stroke-width="1.5"/><path d="M4.5 17.5L12 8.5M6.8 19.5l8-6M9.5 20.5l7-5" stroke="#b9c8ff" stroke-width="1.3" stroke-linecap="round"/><path d="${STAR(15,9.5,5.4)}" fill="#ffe08a" stroke="#5a3d00" stroke-width=".7" stroke-linejoin="round"/>`,
 xoffer:'<circle cx="8.5" cy="8" r="3.2" fill="#b04a7a" stroke="#4c1733"/><circle cx="15.5" cy="8" r="3.2" fill="#e08a1e" stroke="#7a3f05"/><circle cx="12" cy="6" r="3.3" fill="#c0392b" stroke="#6e1a10"/><path d="M2.5 10h19c-.6 4.6-4 7-7.5 7.4V19.5h3v2.2H7v-2.2h3v-2.1C6.5 17 3.1 14.6 2.5 10z" fill="#e5b44f" stroke="#6b4a0e" stroke-linejoin="round"/><path d="M5 12.3h14" stroke="#fff0c0" stroke-width="1.2"/>',
 xgodK:MEDAL('#2f8f5b','<path d="M5.8 4.8c1.5 1.6 3 2 6.2 2s4.7-.4 6.2-2v9c0 3.2-2.6 5.4-6.2 5.4s-6.2-2.2-6.2-5.4z" fill="#d9b98a" stroke="#12351f" stroke-width=".9" stroke-linejoin="round"/><circle cx="9.2" cy="10.7" r="2.7" fill="#fff8df" stroke="#6b4a0e" stroke-width=".6"/><circle cx="14.8" cy="10.7" r="2.7" fill="#fff8df" stroke="#6b4a0e" stroke-width=".6"/><circle cx="9.4" cy="10.8" r="1.2" fill="#1c1408"/><circle cx="14.6" cy="10.8" r="1.2" fill="#1c1408"/><path d="M12 12.3l1.3 2.5h-2.6z" fill="#e0761e"/>'),
 xgodT:MEDAL('#c98a12','<path d="M12 6v14" stroke="#4a3208" stroke-width="2.6"/><path d="M12 6v14" stroke="#fff4d6" stroke-width="1.4"/><path d="M12 8.5C9.5 5.5 6.5 5 4.5 6c1 2.5 3.5 4 7.5 4zM12 8.5c2.5-3 5.5-3.5 7.5-2.5-1 2.5-3.5 4-7.5 4z" fill="#fff4d6" stroke="#4a3208" stroke-width=".8" stroke-linejoin="round"/><path d="M12 18.5c-5-1.5-3.5-4 0-4.5 3.5-.5 4-2.5 0-3.5" fill="none" stroke="#fff4d6" stroke-width="1.5"/><circle cx="12" cy="5" r="1.5" fill="#fff4d6" stroke="#4a3208" stroke-width=".7"/>'),
 xgodC:MEDAL('#2f6fb5','<path d="M5.5 9.5L12 5l6.5 4.5z" fill="#fff" stroke="#122f52" stroke-width=".8" stroke-linejoin="round"/><path d="M7.5 10.5v6M10.5 10.5v6M13.5 10.5v6M16.5 10.5v6" stroke="#fff" stroke-width="1.6"/><path d="M5.5 17.8h13" stroke="#fff" stroke-width="2"/>'),
 xgodS:MEDAL('#8b5a2b','<path d="M12 5l7.3 12H4.7z" fill="#f7d98a" stroke="#3b230c" stroke-linejoin="round"/><path d="M12 5l2.3 12h5z" fill="#c98f32" stroke="#3b230c" stroke-width=".6" stroke-linejoin="round"/>'),
 xgodW:MEDAL('#b3301f','<path d="M6.5 9C6 4.5 8.7 2.8 12 2.8S18 4.5 17.5 9z" fill="#ffd257" stroke="#5a1409" stroke-width=".8"/><path d="M12 3v3M9 3.7l.8 3M15 3.7l-.8 3" stroke="#a8620f" stroke-width=".9"/><path d="M6.5 12c0-4 2.4-6 5.5-6s5.5 2 5.5 6v5l-4 3L12 18l-1.5 2-4-3z" fill="#eef1f4" stroke="#3a0d06" stroke-width=".9" stroke-linejoin="round"/><path d="M7.7 11.3c1.5-.6 3-.4 4.3.5 1.3-.9 2.8-1.1 4.3-.5-.2 1.7-1.4 2.5-3 2.3v3.6L12 18.5l-1.3-1.3v-3.6c-1.6.2-2.8-.6-3-2.3z" fill="#3a0d06"/>'),
 xsanct:'<path d="M3.5 9.5C4 5.5 7.5 3.5 12 3.5s8 2 8.5 6z" fill="#9a6cc0" stroke="#3d2154" stroke-linejoin="round"/><path d="M12 3.5V1.2" stroke="#e5b44f" stroke-width="2"/><path d="M4 11h16v8H4z" fill="#3d2154"/><path d="M5.2 10.5v8.5M9 10.5v8.5M15 10.5v8.5M18.8 10.5v8.5" stroke="#f6ecd5" stroke-width="2.2"/><path d="M12 12.5c1.8 2 1.8 4 0 5.5-1.8-1.5-1.8-3.5 0-5.5z" fill="#ffb93c"/><path d="M3 10h18" stroke="#f6ecd5" stroke-width="2"/><path d="M2 20.5h20" stroke="#5e4a2b" stroke-width="3"/><path d="M2.5 20.5h19" stroke="#f6ecd5" stroke-width="1.6"/>',
 xcouncil:'<path d="M3.2 19.5a8.8 9.5 0 0 1 17.6 0" fill="none" stroke="#5e3c1b" stroke-width="5.4"/><path d="M3.2 18.6a8.8 8.6 0 0 1 17.6 0" fill="none" stroke="#f3dfae" stroke-width="3.6" stroke-dasharray="4.1 1.1"/><path d="M8 19.5a4 4.5 0 0 1 8 0" fill="none" stroke="#5e3c1b" stroke-width="4"/><path d="M8 18.7a4 4 0 0 1 8 0" fill="none" stroke="#d8653f" stroke-width="2.5" stroke-dasharray="3.3 .9"/><circle cx="12" cy="19.3" r="1.7" fill="#ffd257" stroke="#5e3c1b" stroke-width=".8"/>',
 xmark:'<path d="M12 2.5a4 4 0 0 1 2.6 7L18 18.5h1.5V21.5h-15V18.5H6L9.4 9.5a4 4 0 0 1 2.6-7z" fill="currentColor" stroke="#2b1d05" stroke-linejoin="round"/><path d="M10.2 5.6a2 2 0 0 1 1.7-1.3M10.5 11.5L8.6 17" stroke="#fff" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".55"/>',
 xspeaker:'<path d="M2 21.5c0-5 2.5-7.5 6-7.5s6 2.5 6 7.5z" fill="#f6ecd5" stroke="#5e4a2b"/><path d="M4 21l6-6.5" stroke="#c0392b" stroke-width="2.4"/><circle cx="8" cy="9.5" r="4" fill="#d9a06b" stroke="#5e3c1b"/><path d="M13 2.5h7.5a1.5 1.5 0 0 1 1.5 1.5v5.5A1.5 1.5 0 0 1 20.5 11h-3.3L14 14V11h-1a1.5 1.5 0 0 1-1.5-1.5V4A1.5 1.5 0 0 1 13 2.5z" fill="#fff" stroke="#173c66" stroke-linejoin="round"/><path d="M14 5.5h5.5M14 8h3.5" stroke="#2f6fb5" stroke-width="1.4"/>',
 xschemer:'<path d="M12 2C6.5 3 4.5 8 4.5 12.5L2.5 22h19l-2-9.5C19.5 8 17.5 3 12 2z" fill="#5a3f78" stroke="#c9b8e0" stroke-width="1.1" stroke-linejoin="round"/><path d="M12 6.5c-3 1-4.3 3.7-4.3 6.5 0 3 1.8 5 4.3 5s4.3-2 4.3-5c0-2.8-1.3-5.5-4.3-6.5z" fill="#1a1024"/><path d="M8.9 11.7l2.3 1.2M15.1 11.7l-2.3 1.2" stroke="#ffd257" stroke-width="1.7" stroke-linecap="round"/>',
 xplot:'<path d="M2.5 7.5h16v13.5h-16z" fill="#f4e6c6" stroke="#5e3c1b" stroke-linejoin="round"/><path d="M2.5 7.5l8 7 8-7" fill="none" stroke="#5e3c1b" stroke-width="1.2"/><path d="M12.3 7.2l3.5 3.5-6.3 7.3-3 1.3 1-3.2z" fill="#dfe6ec" stroke="#1f2833" stroke-linejoin="round"/><path d="M14 9L8.3 16.5" stroke="#7b8896" stroke-width=".9"/><path d="M11 5.2l7 7" stroke="#1f2833" stroke-width="3.2" stroke-linecap="round"/><path d="M11 5.2l7 7" stroke="#e5b44f" stroke-width="1.7" stroke-linecap="round"/><path d="M15 8.2L19.5 3.5" stroke="#1f2833" stroke-width="4"/><path d="M15 8.2L19.5 3.5" stroke="#b3301f" stroke-width="2.2"/><circle cx="20" cy="3.5" r="2" fill="#e5b44f" stroke="#1f2833" stroke-width=".9"/>',
 xlaw:'<path d="M5 5h14v14H5z" fill="#f4e6c6" stroke="#4a3208"/><path d="M7.5 9.3h9M7.5 12h9M7.5 14.7h5" stroke="#5e3c1b" stroke-width="1.4"/><path d="M15 16l-1 6.3 2.2-1.3 2.2 1.3-1-6.3z" fill="#7a1d10"/><circle cx="16.2" cy="16" r="2.8" fill="#c0392b" stroke="#5a1409" stroke-width=".9"/><rect x="2" y="2.5" width="20" height="4" rx="2" fill="#d9a441" stroke="#4a3208"/><path d="M4 18.5h8.5" stroke="#4a3208" stroke-width="4.2" stroke-linecap="round"/><path d="M4 18.5h8.5" stroke="#d9a441" stroke-width="2.2" stroke-linecap="round"/>'
};
// ---- drawing helpers ----
const r = (x,y,w,h,f,o='') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"${o}/>`;
const d = (p,f,o='') => `<path d="${p}" fill="${f}"${o}/>`;
const l = (p,s,w=1,o='') => `<path d="${p}" stroke="${s}"${w==1?'':` stroke-width="${w}"`}${o}/>`;   // no fill: pic() sets it to none for all
const c = (x,y,q,f,o='') => `<circle cx="${x}" cy="${y}" r="${q}" fill="${f}"${o}/>`;
const op = n => ` opacity="${n}"`, dash = (s,cap) => ` stroke-dasharray="${s}"${cap?' stroke-linecap="round"':''}`;
const cols = (a,b,n,y,h) => { let p=''; for(let i=0;i<n;i++) p+=`M${+(a+(b-a)*i/(n-1)).toFixed(1)} ${y}v${h}`; return p; };
const arch = (a,b,n,y,w,h) => { let p=''; for(let i=0;i<n;i++) p+=`M${+(a+(b-a)*(n>1?i/(n-1):0)-w/2).toFixed(1)} ${y}v${-h}a${w/2} ${w/2} 0 0 1 ${w} 0v${h}z`; return p; };
const pic = s => `<svg class="artp" viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none">${s}</g></svg>`;
const hash = v => { if(typeof v==='number' && isFinite(v)) return Math.abs(Math.floor(v)); let h=2166136261; for(const ch of String(v==null?'':v)) h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0; return h; };

// ---- light: golden day and starry night ----
const SUN = {sky:'#f4bd5c',low:'#fbdc95',disc:'#fff8dc',hill:'#dc9f55',sand:'#e2ae66',sand2:'#c98c48',l:'#fff1d0',m:'#efc98c',d:'#b27a43',k:'#5e3c1b',red:'#c9573b',water:'#58a7b5',w2:'#8fd0d6',leaf:'#7d9a3f',leaf2:'#566f2c',gold:'#f7c843',br:'#d08d3a',brd:'#8f5822',win:'#7a4a24',skin:'#e0ac78'};
const MOON = {night:1,sky:'#0e1d42',low:'#1c366f',disc:'#f6f2da',hill:'#182b5b',sand:'#2b4079',sand2:'#1c2c5a',l:'#c3d0f2',m:'#8095d0',d:'#43569a',k:'#0a1330',red:'#9a4f80',water:'#1d4c86',w2:'#4b86c4',leaf:'#35706c',leaf2:'#1f4d55',gold:'#ffd97c',br:'#9aabdb',brd:'#4f62a5',win:'#ffcb62',skin:'#a9b6de'};
const sky = (p,h=46,x=82) => r(0,0,100,60,p.sky)+d(`M0 ${h-16}q50-9 100 0v30H0z`,p.low)+(p.night
  ? c(x,12,6.5,p.disc)+c(x-3,10.6,5.6,p.sky)+l('M8 3h.1M5 24h.1M31 5h.1M36 15h.1M41 3h.1M66 7h.1M70 18h.1M96 24h.1M97 3h.1M27 22h.1',p.l,1.1,' stroke-linecap="round"')
  : c(x,12,10,p.disc,op(.35))+c(x,12,6.5,p.disc));
const cypress = (x,y,h,p) => d(`M${x} ${y-h}q${h*.3} ${h*.6} 0 ${h}q${-h*.3} ${-h*.4} 0 ${-h}z`,p.leaf2);
const dots = (s,f,w) => l(s,f,w,' stroke-linecap="round"');
const pine = (x,y,h,p) => l(`M${x} ${y}v${-h}`,p.k,h*.09)+`<ellipse cx="${x}" cy="${y-h}" rx="${+(h*.42).toFixed(1)}" ry="${+(h*.17).toFixed(1)}" fill="${p.leaf2}"/>`+(h<12?'':`<ellipse cx="${+(x-h*.05).toFixed(1)}" cy="${+(y-h*1.05).toFixed(1)}" rx="${+(h*.32).toFixed(1)}" ry="${+(h*.1).toFixed(1)}" fill="${p.leaf}"/>`);
const palm = (x,y,p) => l(`M${x} ${y}q2-8 0-14`,p.k,1.6)+l(`M${x} ${y-14}q-5-4-9 1m9-1q-2-6-8-6m8 6q5-4 9 1m-9-1q3-6 8-5`,p.leaf2,1.8,' stroke-linecap="round"');
const horse = (x,y,k,f) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 5c4-2 8-2 11-1l3-4 1-1 .4 1.2 3 2-1 1.2-2.2-.4L14 7l4 1-1 3-1-.2V9l-4.5-.3L2 9l-3 4-1-.5L0 9l-3-1z" fill="${f}"/>`;
const waves = (p,y) => r(0,y,100,60-y,p.water)+l(`M4 ${y+3}h9M30 ${y+2.5}h7M62 ${y+4}h10M88 ${y+2.5}h8M14 ${y+7}h12M46 ${y+7}h9M78 ${y+8}h12`,p.w2,.9,' stroke-linecap="round"');

const WON = {
 pyr:p => sky(p)+d('M0 45q30-4 100-2v17H0z',p.sand)+d('M83 22l24 26H62z',p.m)+d('M83 22l24 26H89z',p.d)+d('M12 31l15 17H-5z',p.m)+d('M12 31l15 17H16z',p.d)
  +d('M47 6l37 43H11z',p.l)+d('M47 6l37 43H57z',p.d)+l('M37 18h12.6M28 28.5h24M19 39h35',p.m,.8)+d('M47 6l5.2 6H41.9z',p.gold)
  +d('M0 52q25-7 52-1t48-3v12H0z',p.sand2)+palm(91,55,p)+palm(9,57,p),
 col:p => sky(p,48,16)+d('M0 40q20-8 34 0zM70 40q16-9 34 0z',p.hill)+waves(p,40)
  +d('M8 46h14q-1 5-4 5h-7q-2.5 0-3-5z',p.k)+l('M15 46V31',p.k,.9)+d('M10 32h10q2 5 0 10H10q2-5 0-10z',p.red)
  +r(34,50,15,10,p.m)+r(44,50,5,10,p.d)+r(57,50,15,10,p.m)+r(67,50,5,10,p.d)+r(32.5,48,18,3,p.l)+r(55.5,48,18,3,p.l)
  +d('M45 17q-8 8-7 27l7-3 2-22z',p.red)+d('M46 29h8L48.5 39l-1.5 9h-8q0-2 3-2.5l.5-7z',p.br)+d('M60 29h-8l5.5 10 1.5 9h8q0-2-3-2.5l-.5-7z',p.brd)
  +d('M45.5 27h15l2.5 9q-10 3-20 0z',p.m)+l('M49 28l-1.5 8M53 28v9M57 28l1.5 8',p.d,.9)+d('M44 17q9-3.5 18 0l-2 11H46z',p.br)+d('M54 15.2q5 0 8 1.8l-2 11h-6z',p.brd)
  +l('M60.5 18.5L69 10',p.brd,3.6)+l('M45.5 18.5l-5 7.5 5 4',p.br,3.4,' stroke-linejoin="round"')+l('M69.5 12V5.5',p.k,1.9)+d('M69.5-.5q4 4 0 7-4-3 0-7z',p.gold)
  +r(51.3,12,3.4,4.5,p.brd)+c(53,9.8,3.9,p.br)+d('M53 5.9a3.9 3.9 0 0 1 0 7.8z',p.brd)+l('M48.7 7.3l-2.2-2.8M51 5.7l-1-3.5M55 5.7l1-3.5M57.3 7.3l2.2-2.8',p.gold,1.2),
 lig:p => sky(p,48,86)+(p.night?d('M50 5L0-5v19zM50 5l50-9v17z','#a9c6ff33')+d('M50 5L0 0v8zM50 5l50-4v7z','#e4eeff4d'):'')+waves(p,46)
  +d('M22 58q3-8 14-9h30q11 1 14 9z',p.sand2)+d('M37 51l3-23h20l3 23z',p.l)+d('M52 28h8l3 23H52z',p.d)+r(38,26,24,2.8,p.m)
  +d('M43 26l1.5-12h11L57 26z',p.l)+d('M51 14h4.5L57 26h-6z',p.d)+r(42.5,12,15,2.5,p.m)+d('M46 12l.6-5h6.8l.6 5z',p.d)+d('M50-.5q5 4 1.8 8h-3.6q-3.2-4 1.8-8z',p.gold)
  +d(arch(45,55,2,39,2.6,3)+arch(50,50,1,51,5,5)+arch(50,50,1,22.5,2.6,3),p.win)
  +d('M6 50h16q-1 5-4 5H9q-2.5 0-3-5z',p.k)+l('M14 50V36',p.k,.9)+d('M15 37q8 4 6 11h-6z',p.l),
 gar:p => sky(p,50,87)+[[38,24,10,2],[29,42,20,4],[19,62,31,6],[8,84,42,8]].map(([x,w,y,n]) =>
   r(x,y,w,12,p.m)+r(x+w*.68,y,+(w*.32).toFixed(1),12,p.d)+dots(cols(x+6,x+w-6,n,y+7.5,6),p.win,4)+l(`M${x+1} ${y}h${w-2}`,p.leaf2,5,dash('.01 3.7',1))+l(`M${x+2} ${y-1}h${w-3}`,p.leaf,3.6,dash('.01 5.1',1))).join('')+dots([[38,24,10],[29,42,20],[19,62,31],[8,84,42]].map(([x,w,y]) => `M${x+4} ${y+2}v4m${w-9}-4v5`).join(''),p.leaf2,2)
  +d('M0 53.5h100V60H0z',p.sand)+l('M50 10v44',p.water,4)+l('M49.2 11v43',p.w2,1.2)+palm(33,21,p)+palm(67,21,p)+`<ellipse cx="50" cy="55" rx="13" ry="2.6" fill="${p.water}"/>`,
 lib:p => sky(p,48,86)+r(0,50,100,10,p.sand2)+r(36,19,28,6,p.m)+d('M34 20a16 14 0 0 1 32 0z',p.br)+d('M52 6.2A16 14 0 0 1 66 20H56q0-9-4-13.8z',p.brd)+l('M50 7V2.5',p.gold,1.8)
  +r(12,27,76,21,p.d)+l('M14 33h72M14 38h72M14 43h72',p.l,2.6,dash('1.8 .9'))+l(cols(14,86,9,28,20),p.l,3.4)+l(cols(15.2,87.2,9,28,20),p.m,1)+r(10,23.5,80,4.5,p.l)+r(10,26.5,80,1.5,p.m)
  +r(36,27,28,21,p.m)+d(arch(50,50,1,48,11,10),p.win)+l('M38.5 28v20M61.5 28v20',p.l,3.4)+d('M31 27l19-11 19 11z',p.l)+d('M37 25.3l13-7.5 13 7.5z',p.m)
  +d('M44 21.5q3-1.5 6 0 3-1.5 6 0v3.3q-3-1.5-6 0-3-1.5-6 0z',p.l)+l('M50 21.5v3.3',p.k,.6)+r(9,48,82,3,p.l)+r(6,51,88,3,p.m)+r(3,54,94,3,p.d),
 mau:p => sky(p,48,86)+d('M0 45q50-5 100 0v15H0z',p.sand)+cypress(12,54,24,p)+cypress(20,52,17,p)+cypress(90,54,24,p)+cypress(81,52,17,p)
  +r(24,51,52,4,p.m)+r(28,33,44,18,p.l)+r(58,33,14,18,p.d)+r(28,37,44,4,p.m)+l('M30 39h40',p.red,2.2,dash('1.6 1.4'))+r(26,31,48,2.5,p.m)
  +r(30,20,40,11,p.brd)+l(cols(31.5,68.5,9,20,11),p.l,2.3)+r(28,17.5,44,3,p.l)+d('M31 17.5v-1.6h3v-1.6h3v-1.6h3v-1.6h3v-1.6h14v1.6h3v1.6h3v1.6h3v1.6h3v1.6z',p.m)+d('M54 9.5h3v1.6h3v1.6h3v1.6h3v1.6h3v1.6H54z',p.d)
  +horse(49.5,3,.5,p.gold)+d('M42.5 5l4.5.6v2.4h-3.5zM44.3 5l.4-2h1.2l.5 2z',p.gold)+c(45,8,1.5,p.gold)+c(45.3,2.3,.9,p.gold)+l('M46 4.5l6 1',p.gold,.4)+d(arch(50,50,1,51,5,6),p.win),
 art:p => sky(p,48,88)+d('M0 46q50-5 100 0v14H0z',p.leaf)+cypress(6,52,22,p)+cypress(95,52,22,p)
  +r(15,25,70,22,p.brd)+d(arch(50,50,1,47,9,12),p.win)+l(cols(16,84,8,26,21),p.l,4.2)+l(cols(17.5,85.5,8,26,21),p.m,1.2)+r(11,21.5,78,4.5,p.l)+l('M13 24.5h74',p.red,1.2,dash('2 1.5'))
  +d('M9 21.5L50 4.5l41 17z',p.l)+d('M20 20L50 7.8 80 20z',p.br)+d('M50 9.5a5 5 0 1 0 4.6 7 4.6 4.6 0 0 1-4.6-7z',p.gold)+c(50,3.8,1.8,p.gold)+c(9,20,1.6,p.gold)+c(91,20,1.6,p.gold)
  +r(11,47,78,2.5,p.l)+r(8,49.5,84,2.5,p.m)+r(5,52,90,3,p.d)+d('M43 59l.6-5q3-1.5 6-.5l1.6-3.5 2.3.8-1.2 1.2-.6 3 .3 4h-1l-1-3h-4l-1.2 3z',p.k)+l('M52 50l-1-3M53 50l1.5-2.5',p.k,.7),
 zeu:p => sky(p,50,24)+r(0,50,100,10,p.sand2)+r(0,0,100,5,p.m)+r(0,5,100,1.8,p.d)+[4,85].map(x => r(x,7,11,43,p.l)+l(cols(x+2.5,x+8.5,3,8,42),p.m,1.2)+r(x-2,5.5,15,3,p.l)+r(x-2,48,15,3,p.m)).join('')
  +r(33,13,34,37,p.red)+r(31,11,38,3,p.gold)+l('M34.5 14v36M65.5 14v36',p.gold,1.8)
  +d('M40 24q10-6 20 0l-1 15H41z',p.l)+d('M52 21.2q5 .3 8 2.8l-1 15h-7z',p.m)+d('M36 38q14-5 28 0l4 13H32z',p.gold)+l('M43 38l-3 13M50 37v14M57 38l3 13',p.br,1.2)+d('M43 22l15 17h-7L40 26z',p.gold)
  +l('M59.5 25l11 1.5M40.5 25l-10 6',p.l,3.6,' stroke-linecap="round"')+l('M71 9v43',p.gold,1.6)+d('M71 9q-5-1-6-5 4 0 6 2 2-2 6-2-1 4-6 5z',p.gold)
  +d('M28.5 30l1-7 1.5-1.5L32.5 23l1 7zM29 25q-5-1-6-5 5 0 7 4zM33 25q5-1 6-5-5 0-7 4z',p.l)
  +c(50,13,6.2,p.brd)+d('M45.5 12.5q4.5-4 9 0v4q-1 4-4.5 4t-4.5-4z',p.l)+d('M45 15q1 1.5 3 1.5 2-1 4 0 2 0 3-1.5 1 9-5 10.5-6-1.5-5-10.5z',p.brd)+l('M45 11q5-3.5 10 0',p.leaf,1.7)+l('M48.7 18h2.6',p.red,.8)+c(47.9,14,.6,p.k)+c(52.1,14,.6,p.k)
  +r(29,51,42,4,p.l)+r(26,55,48,5,p.m),
 cir:p => sky(p,40,85)+d('M0 17q50-10 100 0v26H0z',p.m)+l('M0 17q50-10 100 0',p.l,2)+l('M0 23q50-10 100 0',p.win,4,dash('2.6 2.4'))+l('M0 27q50-10 100 0',p.l,1.2)+l('M0 32q50-10 100 0M0 36q50-10 100 0',p.d,4)+l('M0 32q50-10 100 0',p.red,2,dash('.01 2.7',1))+l('M1 36q50-10 100 0',p.gold,2,dash('.01 3.1',1))
  +d('M0 39q50-9 100 0v21H0z',p.sand)+d('M22 42h56l3 5H19z',p.l)+r(19,46.5,62,2.5,p.d)+d('M48.3 43l1-27 1.2-2.5 1.2 2.5 1 27z',p.red)+d('M50.5 13.5l1.2 2.5 1 27h-2.2z',p.brd)+d('M24 43l1.5-6 1.5 6zM29 43l1.5-6 1.5 6zM68 43l1.5-6 1.5 6zM73 43l1.5-6 1.5 6z',p.gold)
  +horse(50,45,1,p.k)+horse(53,46.5,1,p.brd)
  +l('M49 51H37',p.k,.8)+c(35,54,3.6,p.gold)+c(35,54,2.2,p.sand)+l('M35 50.5v7M31.5 54h7',p.gold,.8)+d('M29.5 47q5 2.5 9.5-1l1 6H31z',p.red)+d('M32.5 47l.8-5h3l.8 5z',p.leaf2)+c(35,40.5,1.9,p.brd)+l('M36 43.5l14 4',p.k,.7),
 app:p => sky(p,42,50)+d('M0 33q14-10 30-3t42-1 28 0v12H0z',p.hill)+r(0,25.5,35,9,p.m)+d(arch(3,32,8,35,2.6,5.5),p.low)+l('M0 26.5h35',p.l,.8)
  +d('M0 34q50-4 100 0v26H0z',p.leaf)+d('M47 32.5h6L88 60H12z',p.d)+d('M47.5 32.5h5L83 60H17z',p.m)
  +l('M45 35h10M41.5 38.5h17M37 43h26M31 49h38M24 55.5h52M50 33v2M47 35l-.8 3.5M53.5 35l1 3.5M50 38.5V43M43.5 43l-2.5 6M56 43l2 6M50 49v6.5M36 49l-4 6.5M64 49l4 6.5M42 55.5L41 60M59 55.5l1 4.5',p.d,.8)
  +pine(38,36,9,p)+pine(62,36,9,p)+pine(27,42,17,p)+pine(74,42,17,p)+pine(9,53,34,p)+pine(92,53,34,p)
  +d('M77 53V43a3 3 0 0 1 6 0v10z',p.l)+d('M80 40a3 3 0 0 1 3 3v10h-3z',p.m)+l('M78.5 45h3M78.5 47h3',p.k,.7)+r(76,52.5,8,2.5,p.d),
 pir:p => sky(p,42,84)+d('M0 32q16-9 32-1l68 1v8H0z',p.hill)+r(66,27,34,9,p.m)+d('M66 27l5.5-5 5.7 5 5.6-5 5.7 5 5.5-5 6 5z',p.red)+d(arch(71,97,4,36,4,3.5),p.win)+waves(p,36)
  +l('M46 9v32',p.k,1.5)+l('M27 11h38',p.k,1.4)+d('M28 11.5h36q4 11-1 21H29q4-10-1-21z',p.l)+d('M34 11.5h5.5q3.5 11-.5 21h-5q3.5-10 0-21zM46 11.5h5.5q3.5 11 0 21H46q3.5-10 0-21zM57.5 11.5H64q4 11-1 21h-5q3.5-10-.5-21z',p.red)
  +d('M9 27q-3 6 1 12 4 9 14 9.5h48l16-2.5-9-3q4-5 3-14l-3.5 1q0 8-7 9H25q-9-.5-10-6-.5-3.5 2-5-4-3-8-1z',p.brd)+l('M17 41q3 3 9 3h48',p.gold,1.2)+l('M26 40h46',p.l,2.2,dash('.01 3.8',1))+c(77,43,1.5,p.l)+c(77.3,43,.7,p.k)+d('M88 46l-9-2v3.5z',p.gold)
  +l([0,1,2,3,4,5,6,7,8].map(i => `M${28+i*5} 46l-5 9`).join(''),p.m,1.1,' stroke-linecap="round"'),
 sph:p => sky(p,46,86)+d('M20 12l33 38H-13z',p.m)+d('M20 12l33 38H29z',p.d)+d('M0 47q50-4 100 0v13H0z',p.sand)
  +d('M17 51c-3-13 4-19 15-19 9 0 14 1 20-2h12l4 13 18 1q5 1 4 7z',p.br)+d('M17 51c-1.5-7 0-13 5-16 9 2 12 8 10 16z',p.brd,op(.55))+d('M49 34h22l5 13H50z',p.br)+d('M54 45l30-1q6 .5 5.5 7H52z',p.m)+l('M84 47.5h5M83 49.5h6',p.d,.7)+l('M18 50q-7-1-6-7',p.br,2.2,' stroke-linecap="round"')
  +d('M46 40q-1-20 3-26 3-4.5 11-4.5T71 14q4 6 3 26l-7 2-2-13H55l-2 13z',p.gold)+l('M48 20l4 2M47 25l5 1.5M46.5 30l5.5 1M46.3 35l6.5.5M72 20l-4 2M73 25l-5 1.5M73.5 30l-5.5 1M73.7 35l-6.5.5M55 11.5l1.5 4M60 10.5v4M65 11.5l-1.5 4',p.water,1.5)
  +d('M52 18q8-4 16 0v7q-1 8-8 9-7-1-8-9z',p.l)+d('M60 16.5q5 0 8 1.5v7q-1 8-8 9z',p.m)+l('M54.5 21h4M61.5 21h4',p.k,1.3)+l('M60 21v4.5h1.5M57.5 29.5h5',p.k,.8)+d('M58.5 34h3l-.5 6h-2z',p.gold)+c(60,14.5,1.4,p.red)
  +r(10,51,82,4,p.l)+r(7,55,88,5,p.d)
};
const wonder = (id,side) => { const m=/^(?:[wv]_)?([a-z]{3})(?:_([sm]))?/.exec(String(id))||[], k=WON[m[1]]?m[1]:'pyr'; return pic(WON[k](/^m/i.test(String(side||m[2]||'s'))?MOON:SUN)); };


// ---- people: one head, built from parts ----
// parts: skin, hair (0 none 1 short 2 curls 3 receding 4 long 5 bun 6 cropped 7 braids 8 waves 9 tail), hair colour, beard (1 short 2 full 3 long 4 squared 5 goatee 6 stubble),
// headdress (1 laurel 2 circlet 3 striped cloth 4 helmet 5 veil 6 turban 7 soft cap 8 tall crown 9 headband a hood b sun hat c wall crown d close cap), clothes (0 toga 1 chiton 2 armour 3 collar 4 robe 5 cloak), 1 = woman, ground
const BUTT = ' stroke-linecap="butt"';
const SKIN = ['#f3cfa8','#e2b080','#c98f5e','#a86c42','#80502f','#5f3a24'], HAIR = ['#26190f','#54331d','#8a421e','#9b958d','#ece6da','#d0a04c'];
const CLOTH = ['#f3e7cc','#c9573b','#3b78bb','#5d8a47','#7d4aa0','#d9a02e','#2f8c8c','#8f3148'], GROUND = ['#8c4a34','#2d5c8f','#54703a','#6d4a86','#9a6a2a','#2f6d6a','#7a3446','#49587a'];
const LOOKS = ('11301000 47002311 03420102 14005413 21164204 28048405 05200116 36053301 31056407 12109110 56310302 05302013 21207504 14435405 34002316 0111b507 '
 +'04504211 32020000 52006412 26009303 09510504 18201115 42420106 24008417 12509101 51000310 33110502 34405114 28032403 1810b515 01224206 07509117').split(' ');
const DOT = ' stroke-linecap="round" stroke-dasharray=".01 4.6"', SHO = 'M25 64c0-14 8-18.5 19-20.5h12c11 2 19 6.5 19 20.5z', PL = n => ` pathLength="${n}" stroke-linecap="round" stroke-dasharray=".001 .999"`, LEAF = ' stroke-linecap="round" stroke-dasharray="1.3 3.1"', G1 = '#e9b84a', G2 = '#a8741f';
// k = [skin, hair, beard, headdress, clothes, woman, hair colour, cloth, second cloth, metal]
const figure = ([sk,hr,bd,hd,cl,fe,hc,c1,c2,me]) => { const hid = hd==3||hd==4||hd==5||hd=='a', INK = '#2b1a10'; let o='';
  // behind the head
  if(hd==5||hd=='a') o+=d('M34 54c-2-16-1-32 5-39 4-5 18-5 22 0 6 7 7 23 5 39z',c2)+d('M37.5 46c-1-14 0-24 4-30h17c4 6 5 16 4 30z','#0004');
  if(hd==3) o+=d('M34 47l4-26c1-8 6-11.5 12-11.5S61 13 62 21l4 26-9 2-2-15H45l-2 15z',me)+l('M36.5 32l7.5 1.5M35.7 37l7.5 1.5M35 42l7.5 1.5M63.5 32L56 33.5M64.3 37l-7.5 1.5M65 42l-7.5 1.5M37.5 27l5 1M62.5 27l-5 1',c2,1.6);
  if(!hid){
    if(hr==4) o+=d('M37 48c-1-12-1.5-22 .5-28C39 13 44 10.5 50 10.5S61 13 62.5 20c2 6 1.5 16 .5 28z',hc);
    if(hr==8) o+=d('M39 16h22l2 24H37z',hc)+l('M40 17q-4 6-2 12t-1 11',hc,6.5,PL(5))+l('M60 17q4 6 2 12t1 11',hc,6.5,PL(5));
    if(hr==5) o+=c(50,9.5,4.6,hc)+d('M40 26c-2-9 1-15 10-15s12 6 10 15z',hc);
    if(hr==7) o+=l('M39.5 20v24M36.5 23v18M60.5 20v24M63.5 23v18',hc,2.9,dash('2.8 .7')+BUTT)+l('M39.5 43v2M36.5 40.5v2M60.5 43v2M63.5 40.5v2',me,2.9);
    if(hr==9) o+=d('M58 14q10 2 8 14t-1 14q-6-6-5-14z',hc);
  } else if(hr==4||hr==8) o+=d('M39 20h22l2 27H37z',hc);
  // shoulders and clothes
  o+=d(SHO,cl==3?sk:cl==2?c2:c1)+d('M45.5 32h9v11q-4.5 5-9 0z',sk)+d('M45.5 35.5q5 3 9-1.5v4q-5 3.5-9 1z','#0003');
  if(cl==0) o+=d('M45.5 43q4.5 4.5 9 0l1 1q-5.5 5-11 0z',c2)+d('M57 43.8Q50 54 32 64h26q8-9 8-17.5z','#0002')+l('M57 43.5Q50 55 31 64',c2,2.2);
  if(cl==1) o+=d('M43.5 43.5L50 52l6.5-8.5z',sk)+l('M43 43.5q1 7 7 9 6-2 7-9',c2,1.5)+l('M37 48l2 14M44 52l1 12M56 52l-1 12M63 48l-2 14','#0003',1)+dots('M38 46.5h.01M62 46.5h.01',me,3.4);
  if(cl==2) o+=d('M36 46q14 5 28 0l-1 18H37z',me)+l('M38 52q6 4.5 12 0 6 4.5 12 0M50 49v15',G2,1.1)+d('M36.5 45l-9 7 2 7 7-3zM63.5 45l9 7-2 7-7-3z',c2)+l('M44.5 44.5q5.5 4 11 0',G2,1.6);
  if(cl==3) o+=l('M37.5 45q12.5 15 25 0',c2,4)+l('M39.7 44.5Q50 56 60.3 44.5',me,2.6)+l('M42 44q8 8 16 0',c1,2.4)+l('M35.5 47q14.5 17 29 0',me,1.7,dash('.01 2.3'));
  if(cl==4) o+=d('M44.5 43h11L53 64h-6z',c2)+l('M44.5 43L47 64M55.5 43L53 64',me,1.5)+l('M50 47v14',me,1.7,DOT);
  if(cl==5) o+=d('M45 43q5 5 10 0l3 1Q44 50 40 64H25c0-13 8-18 19-20.5z',c2)+l('M57 44Q44 50 40 64','#0003',1)+c(56.5,45.5,2.2,me)+c(56.5,45.5,1,c2);
  // face
  o+=(hid?'':dots('M40.5 24.5h19',sk,3.8))+d('M40.5 21c0-7 4-10 9.5-10s9.5 3 9.5 10c0 8-3.5 15.5-9.5 15.5S40.5 29 40.5 21z',sk);
  o+=d('M52 11.2c5 .5 7.5 3.8 7.5 9.8 0 8-3.5 15.5-9.5 15.5 5-3 6-9 6-15.5 0-5-1-8-4-9.8z','#0002');
  const bw = bd?hc:hr?hc:'#3a271a';
  if(bd==1||bd==6) o+=d('M40.8 24c.2 9 4 13.5 9.2 13.5S59 33 59.2 24q-1 4.5-4 4.7-5.2-1.7-10.4 0-3-.2-4-4.7z',hc,bd==6?op(.35):'');
  if(bd==2) o+=d('M40.5 23c-1.5 11 2 19 9.5 19.5S61 34 59.5 23q-1 5-4 5.5-5.5-2-11 0-3-.5-4-5.5z',hc);
  if(bd==3) o+=d('M40.5 23c-1 11 3 20 9.5 29C56.5 43 60.5 34 59.5 23q-1 5-4 5.5-5.5-2-11 0-3-.5-4-5.5z',hc)+l('M46.5 36l2 8M53.5 36l-2 8','#0003',.8);
  if(bd==4) o+=d('M40.5 23v20q9.5 4 19 0V23q-1 5-4 5.5-5.5-2-11 0-3-.5-4-5.5z',hc)+l('M42 35q8 3.5 16 0M42 38.5q8 3.5 16 0M42 42q8 3.5 16 0',G2,1.2,DOT.replace('4.6','2.3'));
  if(bd==5) o+=d('M45 29.3q5-2.5 10 0l-.6 1.5q-4.4-1.5-8.8 0zM48 33.3h4l-2 6z',hc);
  o+=l('M46.8 31.3q3.2 '+(fe?1.7:1)+' 6.4 0',fe?'#a83a32':'#6e2f22',fe?1.5:1.1,' stroke-linecap="round"')
    +l('M50 22.5l-1.3 5.2q1.3.7 2.6.2','#0005',.9)+l('M43.5 19.7q2.3-1.5 4.7-.2M56.5 19.7q-2.3-1.5-4.7-.2',hc=='#ece6da'?'#b9b2a4':bw,fe?.9:1.4,' stroke-linecap="round"')
    +dots('M45.3 22.8h1.4M53.3 22.8h1.4','#fff',2.6)+dots('M46.2 22.8h.01M53.8 22.8h.01',INK,2.3);
  o+=l('M43.7 22.6q2.3-2.3 4.5-.1M56.3 22.6q-2.3-2.3-4.5-.1',INK,fe?.9:.5);
  if(fe) o+=dots('M40.3 28h.01M59.7 28h.01',me,2.8);
  if(hc==HAIR[3]||hc==HAIR[4]) o+=l('M45 16.5q5-1 10 0M43 26q1.5 1 2.5.8M57 26q-1.5 1-2.5.8','#0004',.6);
  // hair in front
  if(!hid){
    if(hr==1) o+=d('M40 22.5c-2-9 2.5-13 10-13s12 4 10 13c-.8-3.5-2-5.5-4-6.3-4 1.3-8 1.3-12 0-2 .8-3.2 2.8-4 6.3z',hc);
    if(hr==2) o+=d('M41 18q9-9 18 0l-1-6-8-3-8 3z',hc)+l('M40.5 22.5a9.5 10 0 0 1 19 0',hc,6.2,PL(7));
    if(hr==3) o+=d('M40.3 25c-2.5-4-2-9 1.5-11q.5 5-.3 11zM59.7 25c2.5-4 2-9-1.5-11q-.5 5 .3 11z',hc);
    if(hr==4||hr==8||hr==5) o+=d('M40 24.5c-1-9 3-14 10-14s11 5 10 14c-1.5-4-5-5.5-10-10-5 4.5-8.5 6-10 10z',hc);
    if(hr==6) o+=d('M40.5 19c.5-5.5 4.5-8.2 9.5-8.2s9 2.7 9.5 8.2c-2.5-3.5-5-4.3-9.5-4.3s-7 .8-9.5 4.3z',hc,op(.55));
    if(hr==7||hr==9) o+=d('M40 22.5c-1.5-8 3-12.5 10-12.5s11.5 4.5 10 12.5c-1.5-4-4-6-10-6s-8.5 2-10 6z',hc)+(hr==7?l('M44 16.5l1.5-5M48.3 16v-5.5M51.7 16v-5.5M56 16.5l-1.5-5','#fff4',.5):'');
  }
  // headdress
  if(hd==1) o+=l('M41 20q-1.5-6 4.5-9.5M59 20q1.5-6-4.5-9.5','#4f8a3a',3.2,LEAF)+l('M42 18.7q8-4.5 16 0','#6fae4e',2.3,LEAF);
  if(hd==2) o+=l('M40.3 18.2q9.7-4.5 19.4 0',me,2.2)+c(50,15.5,1.9,c2)+c(50,15.5,.8,'#fff',op(.7));
  if(hd==3) o+=d('M40 20.5c0-7 4-11 10-11s10 4 10 11q-10-5.5-20 0z',me)+l('M44 11.5l1.5 5M50 10v5.5M56 11.5l-1.5 5',c2,1.5)+l('M50 16.5q-2-3 0-5.5',G2,1.8,' stroke-linecap="round"');
  if(hd==4) o+=l('M39.5 16a10.5 7 0 0 1 21 0',c2,4.5,BUTT)+l('M40 14.5a10 6.5 0 0 1 20 0','#0003',4,dash('.7 1.8')+BUTT)+d('M39.5 30c-2-13 1-18.5 10.5-18.5S62.5 17 60.5 30l-4 3q.5-7-.5-11.5-3-2-4.8-1.5L50 26l-1.2-6q-1.8-.5-4.8 1.5-1 4.5-.5 11.5z',me)+l('M41.5 17.5q8.5-3.5 17 0',G2,1.1);
  if(hd==5) o+=d('M38.5 34c-1.5-15 1-24 11.5-24s13 9 11.5 24l-2.5-1c1.5-10 0-18-9-18s-10.5 8-9 18z',c2)+l('M41 31c-1-10 1-15.5 9-15.5S60 21 59 31',me,.9);
  if(hd==6) o+=d('M38.5 20.5c-3-7 3-13.5 11.5-13.5s14.5 6.5 11.5 13.5q-11.5-6-23 0z',c2)+l('M39 17q9-1.5 14-9M42.5 17.5q10-1.5 15.5-8M49 16.7q7-1 12-5','#0003',.9)+c(50,14.7,2,me)+c(50,14.7,.9,'#c0392b');
  if(hd==7) o+=d('M39.5 20.5C38 12 43 8 50 7c5-.7 9.5 1 8.5 4-.6 1.7-2 1.5-2.5 2 3 1.5 4.5 4 4.5 7.5q-10.5-5.5-21 0z',c2)+l('M39.7 20q10.3-5.5 20.6 0',me,1.7);
  if(hd==8) o+=d('M40.5 18.5L38 8l5 2.5L46 6.8l4 3 4-3 3 3.7L62 8l-2.5 10.5q-9.5-4-19 0z',me)+l('M43 15.9q7-2.7 14 0',c2,1.9,PL(4));
  if(hd==9) o+=l('M40.2 19q9.8-4.5 19.6 0',c2,2.7)+l('M40.5 18.2q9.5-4.3 19 0',me,.7);
  if(hd=='a') o+=d('M38.5 36c-1.5-17 1-26.5 11.5-26.5S63 19 61.5 36l-3-1.5c1-10-.5-18.5-8.5-18.5s-9.5 8.5-8.5 18.5z',c2);
  if(hd=='b') o+=`<ellipse cx="50" cy="16.5" rx="17" ry="3.9" fill="${G1}"/>`+d('M41 16c0-6 3-9 9-9s9 3 9 9q-9 3.5-18 0z','#f2cb6c')+l('M41 15q9 3.5 18 0',c2,1.9);
  if(hd=='d') o+=d('M40 21.5c-1.5-8 3-12 10-12s11.5 4 10 12c-6-4.5-14-4.5-20 0z',c2)+l('M40.7 20.3q9.3-6 18.6 0',me,1.1);
  if(hd=='c') o+=d('M40 18.5V8.5h3.5V11h3V8.5h7V11h3V8.5H60v10q-10-4-20 0z',me)+l('M40 14.5q10-3 20 0',G2,.9)+d('M48.5 16.5v-3a1.5 1.5 0 0 1 3 0v3z',G2);
  return o.split(' stroke-linecap="round"').join(''); };   // the group it goes in has round ends for all
const WHO = 'poet heir survey priest capt treas potter over carav paint tax tutor wright clerk scribe cart gen harbor artis fore build orator bank auct drum libr smith sage cloth quart vet mason'.split(' ');   // whose look is whose
const looks = v => { const at=WHO.indexOf(String(v).replace(/^n_/,'')), n=at<0?hash(v):at, w=LOOKS[n<32?n:(n*7+5)%32].split('').map(x => x>'9'?x:+x), t=n<32?0:1+(n>>>5)%5;
  return {n, w, sk:SKIN[(w[0]+t)%6], hc:HAIR[(w[2]+(w[2]<3&&t?t:0))%(w[2]<3?3:6)], c1:CLOTH[[0,1,2,6,0,5,3,7][(n+t)%8]], c2:CLOTH[[7,2,5,1,4,2,1,2,1,6,7,3,1,4,6,5][(n+t*3)%16]], bg:GROUND[(w[7]+t)%8]}; };
const bust = (seed,tint) => { const k=looks(seed), w=k.w;
  return pic(`<path d="M0 0h100v60H0z" style="fill:${tint?String(tint).replace(/["<>;]/g,''):k.bg}"/>`+c(50,30,27,'#fff2',' stroke="#f7d98a88"')
   +d('M7 9h10v51H7zM83 9h10v51H83zM5 5h14v3.5H5zM81 5h14v3.5H81z','#f6ecd53d')+l(cols(9.5,14.5,3,11,49)+cols(85.5,90.5,3,11,49),'#0002')
   +`<g transform="matrix(1.25 0 0 1.25 -12.5 -7)" stroke-linecap="round">${figure([k.sk,w[1],w[3],w[4],w[5],w[6],k.hc,k.c1,k.c2,G1])}</g>`); };


// ---- gods: a figure before rays, with something of their own at the side ----
// three for each order, in the order the rules list them: name, parts as for people, what they carry, colour of the robe
const GODS = {
 K:['#1f6b45','#2f8f5b','#2b62a0',['thoth','36053300','ibis'],['seshat','34002310','rosette'],['lethe','08102110','urn']],
 T:['#9c5f10','#c98a12','#8f3148',['hermes','1210b500','staff'],['lakshmi','24008110','lotus','#c03a5e'],['njord','08230500','ship']],
 C:['#1f4f86','#2f6fb5','#c9573b',['hestia','14105110','fire'],['janus','11321000','key'],['concordia','2400c110','horn']],
 S:['#6b421c','#94612e','#2c7a78',['ptah','3005d300','block'],['hephaestus','11127500','hammer'],['poseidon','08332500','trident']],
 W:['#8a1f14','#b9382a','#27406e',['ares','22014200','spear'],['nike','15101110','wreath'],['eirene','04509110','olive']]};
const GI = '#fbe3a2', GK = '#4a2c0c', GS = ` stroke="${GK}" stroke-width=".9" stroke-linejoin="round"`, bar = (p,w=2.2,f=G1) => l(p,GK,w+1.6)+l(p,f,w);
const WING = 'M40 47Q29 40 27.5 9q5 6 8 7-1-4 0-7 5 7 7 14 2 10-2.5 24z';
const THING = {   // drawn about 0,0 in a box of 24 by 40; shapes get a dark edge from the group
 ibis:l('M-1 6v11M4 6v11M-4 17.5H8',GK,1.3)+d('M-7 1q2-9 10-8 8 2 9 11-5 4-11 4-7-1-8-7z','#fff')+d('M5 7q4-1 7-3l-2 7z',GK)+l('M-4-3q-7-4-4-9','#26190f',2.8)+c(-7,-13,2.7,'#26190f')+l('M-9-13q-5 1-5 8','#26190f',1.5),
 rosette:bar('M0-4V18')+d(STAR(0,-6,9.5,.45,7),GI)+c(0,-6,2.2,'#c9573b')+l('M-9-13q9-9 18 0',GK,3)+l('M-9-13q9-9 18 0',G1,1.6),
 urn:d('M-13-6q-2 10-1 21h6q0-12 4-19z','#7fc4e8')+d('M-15 15h20q-2 3-10 3t-10-3z','#7fc4e8')+'<g transform="translate(3 -1) rotate(-60)">'+l('M-4-9q-7 1-4 9M4-9q7 1 4 9',GK,1.5)+d('M-5-14H5l-1 3q6 4 5 11-1 7-5 9h-8q-4-2-5-9-1-7 5-11z',GI)+d('M-8.6 0q8.6 3 17.2 0l-.6 3.5q-8 3-16 0z','#c9573b')+'</g>',
 staff:bar('M0-12v30',1.6,GI)+bar('M0 16c-9-3-6-8 0-9.5s8-6 0-9',1.7)+d('M0-7q-5-7-13-5 2 7 13 8zM0-7q5-7 13-5-2 7-13 8z',GI)+c(0,-13,2.6,G1),
 lotus:d('M-14-3q10-1 14 9-10 1-14-9zM14-3q-10-1-14 9 10 1 14-9z','#f3a9bd')+d('M-9-10q9 5 9 16-10-5-9-16zM9-10q-9 5-9 16 10-5 9-16z','#f8c6d3')+d('M0-14q6 9 0 20-6-11 0-20z','#fde3ea')+[[-8,12],[8,12],[0,14]].map(([x,y]) => c(x,y,3.6,'#ffd257')).join(''),
 ship:l('M0-15V8',GK,1.5)+d('M-9-13H9q3 8 0 15H-9q3-7 0-15z',GI)+l('M-3-13q2.5 7 0 15M3-13q2.5 7 0 15',G2,1.2)+d('M-13 4q3 4 6 4H8q4 0 6-6 1 12-7 13H-6q-6-1-7-11z',G1),
 fire:d('M0-17q10 8 5 16H-5Q-10-6-3-10q2-3 3-7z','#ff9f2e')+d('M0-9q5 5 2 9h-4q-4-4 2-9z','#ffe79a',' stroke="none"')+d('M-11-1H11L7 6H-7z',GI)+d('M-4 6h8l2 11H-6z',G1),
 key:bar('M0-4v20M0 14.8h6.3M0 9h4.3',2.5)+c(0,-9,6,G1)+c(0,-9,2.7,'#1f4f86'),
 horn:d('M-11 12C-14 0-6-8 4-9l6 8C2 0 0 6-3 11q-4 6-8 1z',GI)+l('M-9 1l6 4M-4-5l4 6',G2,1.2)+c(5,-9,3.6,'#c0392b')+c(10,-6,3.2,'#7d4aa0')+c(9,-1.5,3,'#6fae4e'),
 block:d('M-12 14V2H0v12zM0 14V2h12v12zM-6 2v-12H6V2z',GI)+l('M-9 10.5h6M3 10.5h6M-3-6.5h6',G2,1.2),
 hammer:bar('M0-6v22.5',2.5)+d('M-11-15H1q3 1 10 7L1-4.5h-12z','#d5dde4')+l('M-7.5-15v10.5',GK)+r(-2.5,-17,5,2.5,G1),
 trident:bar('M0-15v33M-8-12q0 10 8 10t8-10')+d('M0-20l3 6h-6zM-8-18l3 6.5h-6zM8-18l3 6.5H5z',GI),
 spear:bar('M7-10v28',1.4)+d('M7-18l3 6-3 4-3-4z',GI)+c(-3,4,9,G1)+c(-3,4,6,'#b9382a')+d(STAR(-3,4.3,5),GI,' stroke="none"'),
 wreath:l('M-2 12A12 12 0 0 1-4-11M2 12A12 12 0 0 0 4-11','#8fc45f',6.5,PL(16))+l('M-2 12A12 12 0 0 1-4-11M2 12A12 12 0 0 0 4-11','#4f8a3a',1.3)+d('M0 11l-6 7 4-.5 2 1.5 2-1.5 4 .5z','#ffd257'),
 olive:l('M-7 17Q-4 2 7-15',GK,1.5)+d('M-6 10q-8 1-10-6 8-1 10 6zM-4 3q-8-1-9-8 8 1 9 8zM0-5q-7-2-6-9 7 2 6 9zM-5 8q3-7 11-5-3 7-11 5zM-1-1q3-7 11-5-3 7-11 5zM3-9q3-6 10-5-3 6-10 5zM7-15q-3-3-1-6 4 2 1 6z','#9cc66b')+c(-9,11,1.9,'#3c5a2a')+c(5,7,1.9,'#3c5a2a')
};
const ORD = 'KTCSW';
const god = (order,seed) => { const id=String(seed==null?order:seed).replace(/^g_/,''); let o=[...ORD].find(k => GODS[k].some(g => g[0]===id)), n=o?GODS[o].findIndex(g => g[0]===id)-3:hash(seed)%3;
  if(!o) o=typeof order==='number'?ORD[Math.abs(order|0)%5]:(/^(?:xgod)?([ktcsw])/i.exec(String(order))||[0,'K'])[1].toUpperCase();
  const G=GODS[o], [nm,w,t,robe]=G[3+n], k=w.split('').map(x => x>'9'?x:+x);
  return pic(r(0,0,100,60,G[0])+`<circle cx="62" cy="30" r="45" stroke="${G[1]}" stroke-width="90" pathLength="16" stroke-dasharray=".5 .5"/>`+c(62,26,23,GI,op(.3))+c(62,26,20,G1,op(.75))
   +`<g transform="matrix(1.2 0 0 1.2 2 -5.5)" stroke-linecap="round">${nm=='hermes'?d('M39 15q-4-8-11-9 0 8 10 12zM61 15q4-8 11-9 0 8-10 12z','#fff',GS):nm=='nike'?d(WING,'#fff')+`<g transform="matrix(-1 0 0 1 100 0)">${d(WING,'#e9dcc0')}</g>`:''}${figure([SKIN[k[0]],k[1],k[3],k[4],k[5],k[6],HAIR[k[2]],robe||'#fbf1d8',G[2],G1])}</g><g transform="matrix(1.25 0 0 1.25 21 31)"${GS}>${THING[t]}</g>`); };


// ---- Great Works: five for each age, all still being built ----
const AGE = [{sky:'#e8b36d',low:'#f8dfae'},{sky:'#86b9d6',low:'#d9ecee'},{sky:'#d9826c',low:'#f7cfae'}].map(a => Object.assign({},SUN,a));
const crane = (x,y,h,p,f=1) => `<g transform="translate(${x} ${y}) scale(${+(f*h/30).toFixed(2)} ${+(h/30).toFixed(2)})">`+l('M-5 0L0-24 5 0M-3-9H3M-7-18L17-30',p.k,2.3)+l('M15-29v9',p.k,.9)+r(11,-20,8,6,p.l,` stroke="${p.d}"`)+'</g>';
const scaf = (x,y,w,h,p) => l(cols(x,x+w,3,y,h)+`M${x-1.5} ${y+3}h${w+3}M${x-1.5} ${y+h*.4}h${w+3}M${x-1.5} ${y+h*.75}h${w+3}`,p.k,1)+l(`M${x} ${y+h*.75}L${x+w} ${y+3}`,p.k,.6);
const folk = (s,f) => d(s.map(([x,y]) => `M${x-1.5} ${y}l.5-4.5h2l.5 4.5z`).join(''),f)+dots(s.map(([x,y]) => `M${x} ${y-5.7}h.01`).join(''),SUN.k,2.4);
const crown = (x,y,w,f) => l(`M${x} ${y}h${w}`,f,3,dash('3 2'));
const WORK = [{
 road:p => sky(p,36,80)+d('M0 34q24-13 50-4t50-4v34H0z',p.hill)+d('M0 40q40-9 100-1v21H0z',p.leaf)+d('M61 29q10 2 3 6-20 6-26 9-16 7-16 16h38q-5-8 6-14 12-6 8-12-4-5-13-5z',p.d)+d('M62 29.5q8 2 1 5.5-19 6-23 9-14 7-14 16h30q-4-9 7-15 12-6 7-11-3-4-8-4.5z',p.l)
  +l('M57 38.5l9 1.5M47 41.5l12 3M36 46.5l17 3.5M28 53.5l26 2.5M56 43l-3 6M45 47.5l-5 6.5M44 54.8L43 60',p.d,.9)+d('M82 54V41a3.5 3.5 0 0 1 7 0v13z',p.m)+l('M83.5 43.5h4M83.5 46h4M83.5 48.5h4',p.k,.8)+cypress(12,46,20,p)+cypress(19,44,13,p)+folk([[69,50],[74,53]],p.red)+crane(8,58,20,p),
 wall:p => sky(p,40,16)+d('M60 34q20-14 40-10v14H60z',p.hill)+waves(p,36)+d('M0 45q8-4 19 0v7H0zM34 46q30-3 66-1v9H36z',p.sand2)
  +r(46,27,54,20,p.l)+r(46,41,54,6,p.m)+l('M52 34h9M66 38h9M80 33h9M58 44h8M88 44h8',p.d,.9)+crown(47,26,53,p.l)+[[35,14,15,34],[1,20,14,27],[80,9,14,20]].map(([x,y,w,h]) => r(x,y,w,h,p.m)+r(x+w*.66,y,+(w*.34).toFixed(1),h,p.d)+crown(x-.5,y-1,w+1,p.l)+d(arch(x+w*.4,0,1,y+11,3.5,4),p.win)).join('')
  +l('M15 41q10 7 20 0',p.k,1.1,dash('1.8 .8'))+l('M42 13V3',p.k,.9)+d('M42 3h9l-2 2.2 2 2.2h-9z',p.red)+d('M16 52h18q-1 6-5 6H21q-4 0-5-6z',p.k)+l('M25 52V34',p.k,1)+d('M26 35q9 5 7 14h-7z',p.l)+folk([[57,26],[63,26]],p.red)+crane(68,54,18,p),
 grain:p => sky(p,42,84)+d('M0 42q50-7 100 0v18H0z',p.gold)+l('M2 47h96M0 52h100M3 57h95',p.br,2.5,dash('.8 2.4'))+[[8,28,.9],[56,28,.9],[29,33,1.15]].map(([x,y,k]) => `<g transform="translate(${x} ${54-34*k}) scale(${k})">`+d('M0 34V14Q2 0 15 0t15 14v20z',p.l)+d('M18 0.2Q29 2 30 14v20H20q4-20-2-33.8z',p.d)+l('M.5 14h29M0 24h30',p.m,1.5)+r(11,18,8,7,p.win)+r(13,-3,4,4,p.red)+'</g>').join('')
  +scaf(80,24,14,30,p)+d('M36 56q-3-7 3-9l2-1 2 1q6 2 3 9zM47 57q-3-6 2.5-8l2-1 2 1q5.5 2 2.5 8z',p.br)+folk([[26,57],[64,57]],p.red),
 fair:p => sky(p,40,50)+d('M0 38q50-8 100 0v22H0z',p.leaf)+d('M0 60q22-14 50-14t50 14z',p.sand)+[[4,20,30,p.red],[66,20,30,p.water],[33,11,34,p.gold]].map(([x,y,w,f]) => r(x+3,y+14,w-6,17,p.l)+l(cols(x+6,x+w-6,4,y+14,17),f,2.5)+d(`M${x+w/2-1} ${y}h2l${w/2-1} 14H${x}z`,f)+d(`M${x+w/2} ${y}h1l${w/2-1} 14h-${w*.28}z`,p.k,op(.2))+l(`M${x} ${y+14.5}h${w}`,p.l,3,dash('.01 3.75',1))+d(`M${x+w/2-3} ${y+31}l3-11 3 11z`,p.win)+l(`M${x+w/2} ${y}v-7`,p.k,.9)+d(`M${x+w/2} ${y-7}l7 2-7 2z`,f)).join('')
  +l('M19 13Q34 14 50 4 66 14 81 13',p.k,.6)+folk([[27,55],[34,57],[64,56],[72,57],[44,56],[56,57]],p.brd),
 calend:p => sky(p,42,50).replace(/cy="12"/g,'cy="25"')+d('M0 42q50-8 100 0v18H0z',p.leaf)+`<ellipse cx="50" cy="49" rx="42" ry="9" fill="${p.sand}"/>`+[[8,34,7],[24,28,7],[37,25,6],[57,25,6],[69,25,7],[85,34,7]].map(([x,y,w]) => r(x,y,w,y*.18+14,p.m)+r(x+w*.62,y,+(w*.38).toFixed(1),y*.18+14,p.d)).join('')
  +d('M22 24h23v4.5H22zM55 21h22v4.5H55z',p.l)+d('M42 40L50 47 58 40l3 11H39z',p.k,op(.18))+`<ellipse cx="50" cy="51" rx="13" ry="3.6" fill="${p.l}"/><ellipse cx="50" cy="51" rx="9" ry="2.2" fill="none" stroke="${p.d}" stroke-width=".8"/>`+l('M50 51l4-9',p.k,1.3)+crane(33,57,19,p)+folk([[70,56],[75,57]],p.red)
},{
 canal:p => sky(p,36,82)+d('M0 34q30-10 60-3t40-2v31H0z',p.hill)+d('M0 38q50-7 100 0v22H0z',p.sand)+d('M44 34h12l32 26H12z',p.m)+d('M46 34h8l25 26H21z',p.water)+l('M48 39h4M44 44h7M52 49h9M34 54h10M50 57h14',p.w2,.9,' stroke-linecap="round"')
  +r(28,33,9,14,p.l)+r(34,33,3,14,p.d)+r(63,33,9,14,p.l)+r(69,33,3,14,p.d)+r(26.5,31,12,3,p.m)+r(61.5,31,12,3,p.m)+d('M37 36l11 3v8l-11-2zM63 36l-11 3v8l11-2z',p.br)+l('M37 41l11 2.5M63 41l-11 2.5',p.k,.8)+d('M39 53h22q-2 5-6 5H45q-4 0-6-5z',p.k)+l('M50 53V38',p.k,1)+d('M43 39.5h14l-1.5 11h-11z',p.l)+palm(12,50,p)+palm(90,52,p)+crane(82,43,20,p,-1)+folk([[20,57],[77,53]],p.red),
 long:p => sky(p,40,18)+d('M0 40L22 24l18 12L62 16l20 14 18-10v40H0z',p.hill)+d('M0 50q24-14 48-6t52-8v24H0z',p.leaf)+l('M-2 54Q14 38 30 41T58 28 80 17 102 14',p.d,11)+l('M-2 52Q14 36 30 39T58 26 80 15 102 12',p.l,8)+l('M-2 47.5Q14 31.5 30 34.5T58 21.5 80 10.5 102 7.5',p.l,3,dash('2.6 2'))+l('M-2 55Q14 39 30 42T58 29 80 18 102 15',p.m,1.2)
  +[[6,31,12,20],[43,19,11,19],[76,4,10,17]].map(([x,y,w,h]) => r(x,y,w,h,p.m)+r(x+w*.65,y,+(w*.35).toFixed(1),h,p.d)+crown(x-1,y-1,w+2,p.l)+d(arch(x+w*.4,0,1,y+h*.5,3,3),p.win)).join('')+crane(62,57,24,p)+folk([[40,56],[46,57],[84,50]],p.red),
 mint:p => sky(p,46,14)+r(0,50,100,10,p.sand2)+r(76,10,9,30,p.red)+r(82,10,3,30,p.brd)+r(74.5,8,12,3,p.m)+l('M80 6q-4-4 1-6',p.l,3,op(.7)+' stroke-linecap="round"')+r(16,24,68,26,p.m)+r(66,24,18,26,p.d)+d('M12 24L50 5l38 19z',p.l)+r(12,22.5,76,3.5,p.l)+l(cols(20,34,3,26,24)+cols(66,80,3,26,24),p.l,3.2)+d(arch(27,27,1,46,5,6)+arch(73,73,1,46,5,6),p.win)
  +c(50,34,13,p.gold)+c(50,34,13,'none',` stroke="${p.brd}" stroke-width="1.5"`)+c(50,34,10,'none',` stroke="${p.br}" stroke-width="1.2"`)+d(STAR(50,34,7.5),p.br)+r(11,49,78,3,p.l)+[[8,58,3],[17,58,5],[84,58,4],[93,58,2]].map(([x,y,n]) => l(`M${x} ${y}v${-n*2}`,p.gold,8)+l(`M${x} ${y}v${-n*2}`,p.brd,8,dash('.5 1.5'))).join('')+folk([[38,58],[62,58]],p.red),
 temple:p => sky(p,48,84)+d('M0 52Q20 40 30 28h40q10 14 30 22v10H0z',p.leaf)+d('M34 60q-2-8 6-13t2-13h14q4 8 0 14t4 12z',p.sand)+[[31,8,38,17],[3,30,30,14],[67,30,30,14]].map(([x,y,w,h],i) => r(x+2,y+8,w-4,h,p.brd)+l(cols(x+3.5,x+w-3.5,i?5:6,y+8,h),p.l,i?2.5:3)+r(x,y+7,w,2.2,p.l)+d(`M${x-1} ${y+7}L${x+w/2} ${y} ${x+w+1} ${y+7}z`,p.l)+d(`M${x+5} ${y+6}L${x+w/2} ${y+2} ${x+w-5} ${y+6}z`,[p.gold,p.red,p.water][i])+r(x-1,y+8+h,w+2,2.5,p.m)).join('')
  +cypress(37,56,14,p)+cypress(64,56,14,p)+scaf(69.5,9,5,19,p)+folk([[48,42],[52,50],[46,57]],p.red),
 archive:p => sky(p,46,86)+r(0,50,100,10,p.sand2)+r(14,10,72,40,p.m)+r(68,10,18,40,p.d)+r(11,6.5,78,4.5,p.l)+l('M14 9.5h72',p.red,1.3,dash('2 1.5'))+[19,68].map(x => r(x,14,13,32,p.win)+l(`M${x+1.5} 18.5h10M${x+1.5} 24.5h10M${x+1.5} 30.5h10M${x+1.5} 36.5h10M${x+1.5} 42.5h10`,p.l,3.4,dash('2.4 1.35'))).join('')
  +r(36,13,28,37,p.l)+d(arch(50,50,1,50,12,9),p.win)+d('M40 16h20v14H40z','#fffaf0',` stroke="${p.br}"`)+l('M43 19.5h14M43 22.5h14M43 25.5h9',p.k,1)+r(37.5,14,25,3.5,p.br,' rx="1.7"')+r(37.5,28.5,25,3.5,p.br,' rx="1.7"')+r(10,49.5,80,3,p.l)+r(7,52.5,86,3,p.m)+scaf(87,12,9,38,p)+folk([[32,58],[38,59],[64,58]],p.red)
},{
 gate:p => sky(p,48,50)+r(0,48,100,12,p.sand)+r(0,26,100,23,p.m)+crown(0,25,100,p.m)+[14,64].map(x => r(x,8,22,42,'#2f6fb5')+r(x+16,8,6,42,'#1f4f86')+l(`M${x-1} 6.5h24`,'#2f6fb5',4,dash('4 2'))+l(`M${x} 13h22M${x} 46h22`,p.gold,1.6)+l(`M${x+3} 20h16M${x+3} 29h16M${x+3} 38h16`,p.gold,3.2,dash('.01 5.3',1))).join('')+r(36,15,28,35,'#3b7fc6')+l('M36 13.5h28',"#3b7fc6",4,dash('4 2'))+l('M36 18.5h28',p.gold,1.6)
  +d(arch(50,50,1,50,18,17),p.gold)+d(arch(50,50,1,50,14.5,16.5),p.win)+l('M50 26v24M43 38h14',p.br,1)+d('M40 60l5-10h10l5 10z',p.l)+scaf(88,10,9,40,p)+folk([[34,58],[66,58],[71,59]],p.red),
 hall:p => sky(p,48,88)+r(0,50,100,10,p.sand2)+d('M12 28a38 26 0 0 1 76 0z',p.br)+d('M58 2.7A38 26 0 0 1 88 28H70q0-17-12-25.3z',p.brd)+d('M22 28a28 19 0 0 1 56 0z',p.l)+c(50,20,7,p.gold)+l('M50 9v3M41 13l2 2M59 13l-2 2M37.5 21h3.5M59 21h3.5',p.br,1.4)+c(50,20,4,p.l)+r(10,27,80,4,p.l)+r(12,31,76,18,p.brd)+l(cols(15,85,8,31,18),p.l,4)
  +[['#8b5a2b',30],['#2f6fb5',50],['#c0392b',70]].map(([f,x]) => d(`M${x-3.5} 31h7v13l-3.5-3-3.5 3z`,f)+c(x,36,1.6,p.gold)).join('')+r(9,48.5,82,3,p.l)+r(6,51.5,88,3,p.m)+crane(92,50,28,p,-1)+folk([[36,59],[42,58],[60,59]],p.red),
 arch:p => sky(p,48,86)+r(0,50,100,10,p.sand2)+r(18,18,64,33,p.l)+r(66,18,16,33,p.m)+r(15,14,70,5,p.m)+r(24,8.5,52,6,p.l)+l('M30 11.5h40',p.brd,1.6,dash('3 1.5'))+d(arch(50,50,1,51,18,17),p.win)+d(arch(28,28,1,51,9,11)+arch(72,72,1,51,9,11),p.win)+d(arch(50,50,1,51,14,16),p.low)+l('M20.5 19v32M36.5 19v32M63.5 19v32M79.5 19v32',p.m,2.6)+c(28,28.5,3.5,p.br)+c(72,28.5,3.5,p.br)
  +l('M25 28.5a3 3 0 0 0 6 0M69 28.5a3 3 0 0 0 6 0',p.leaf,1.3)+horse(52,1.5,.55,p.gold)+horse(49,2,.55,p.br)+d('M42 4l4.5.6v2.6H43zM43.5 4l.4-2.5h1.3l.5 2.5z',p.gold)+c(45,7.3,1.4,p.brd)+c(44.5,1,.9,p.gold)+scaf(84,16,10,35,p)+folk([[46,58],[52,59],[14,58]],p.red),
 vault:p => sky(p,48,14)+r(0,48,100,12,p.sand2)+r(24,20,52,29,p.m)+r(62,20,14,29,p.d)+d('M20 20L50 4l30 16z',p.l)+d('M30 18l20-10.5L70 18z',p.red)+c(50,14.5,2.7,p.gold)+r(20,19,60,3.5,p.l)+l('M27.5 22v27M72.5 22v27',p.l,4.5)+c(50,36,12.5,p.brd)+c(50,36,10.5,p.br)+c(50,36,7,'none',` stroke="${p.gold}" stroke-width="1.5"`)+l('M50 26v20M40 36h20M43 29l14 14M57 29L43 43',p.gold,1.3)+c(50,36,2.8,p.gold)
  +d('M0 60q6-13 14-13t16 13zM68 60q8-11 15-11t17 11z',p.gold)+l('M6 54h.1M11 50h.1M16 53h.1M20 57h.1M76 56h.1M82 52h.1M88 54h.1M94 58h.1M10 57h.1M84 57h.1',p.br,2.6,' stroke-linecap="round"')+r(34,51,13,7,p.brd)+d('M34 51q0-4 3-4h7q3 0 3 4z',p.br)+l('M40.5 47v11M34 51.5h13',p.gold,1.2)+crane(90,48,24,p,-1)+folk([[56,58],[62,59]],p.red),
 forum:p => sky(p,40,86)+r(18,12,64,12,p.brd)+l(cols(20,80,11,12,12),p.l,2.8)+r(16,8.5,68,4,p.l)+d('M0 60V30q50-16 100 0v30z',p.m)+[[0,33,p.l],[5,40,p.l],[12,47,p.l]].map(([x,y,f],i) => l(`M${x-4} ${y+4}Q50 ${y-12+i*1.5} ${104-x} ${y+4}`,p.d,5.5)+l(`M${x-4} ${y+2.5}Q50 ${y-13.5+i*1.5} ${104-x} ${y+2.5}`,f,2.6)+l(`M${x} ${y}Q50 ${y-15+i*1.5} ${100-x} ${y}`,[p.red,'#2f6fb5',p.leaf2][i],3,PL(24-i*3))).join('')
  +`<ellipse cx="50" cy="57" rx="30" ry="9" fill="${p.sand}"/>`+d('M43 57l1.5-6h11l1.5 6z',p.l)+folk([[50,52]],'#fff')+l('M50.5 48l4-2.5',p.skin,1)+crane(9,30,20,p)
}];
const WORKPICS = WORK.map(a => Object.keys(a));
const work = (age,seed) => { const id=String(typeof seed==='string'?seed:typeof age==='string'?age:'').replace(/^k_/,''), at=WORK.findIndex(a => a[id]), a=at>=0?at:Math.min(2,Math.max(0,(age|0||1)-1)), k=at>=0?id:WORKPICS[a][hash(seed)%5]; return pic(WORK[a][k](AGE[a])); };
return {SYM, wonder, bust, god, work, WORKPICS};
})();
