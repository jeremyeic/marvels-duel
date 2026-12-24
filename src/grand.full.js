// ===== GRAND TABLE, FULL RULES (docs/FULL.md, docs/FULL-ENGINE.md). Pure rules, no DOM. Depends on E and EG. =====
const EG2 = (() => {
const RES = ['W','C','S','I','G','P','L'], RAW = 'WCSI', GOODS = 'GPL', ALL7 = 'WCSIGPL';
const RN = {W:'Wood', C:'Clay', S:'Stone', I:'Iron', G:'Glass', P:'Papyrus', L:'Linen'};
const SIGNS = ['quill', 'compass', 'wheel'];
const SIGN_NAME = {quill:'Letters', compass:'Measure', wheel:'Craft'};
const TYPES = {raw:'Raw material', man:'Manufactured good', civ:'Civic building', sci:'Science', com:'Commerce', mil:'Military', gld:'Guild', aly:'Back alley', ntb:'Notable'};
const SEATS = ['A','B','C','D','E','F','G'];
const WAR_PTS = [0, 1, 3, 5];
const BOT_NAMES = ['Nefru', 'Tavi', 'Kassos', 'Ilka', 'Doros', 'Mira', 'Senna'];
const STYLES = ['builder', 'science', 'military', 'trader'];
const ROMAN = ['', 'I', 'II', 'III'];
const LOG_MAX = 150;
const NOTABLES_ON = 1, ALLEYS_ON = 2, WORKS_ON = 4;   // bits of S.x

// ================= Cards =================
// The order of CARDS is the wire code of the choices from the discard pile: only ever add at the end.
const CARDS = {}, COPIES = {};
const pc = s => { const m = /^(\d*)([WCSIGPL]*)$/.exec(s); if (!m) throw new Error('Bad cost ' + s); return {cc:+(m[1] || 0), cr:m[2]}; };
const C = (id, n, a, t, cost, o, copies) => { CARDS[id] = Object.assign({id, n, a, t}, pc(cost), o); if (copies) COPIES[id] = copies; };

// ---- Age I: 21 cards at 3 players, 7 more for each further player
C('f_wood',   'Woodcutter',        1, 'raw', '',  {prod:'W'}, [3,6]);
C('f_clay',   'Clay Pit',          1, 'raw', '',  {prod:'C'}, [3,5]);
C('f_stone',  'Quarry',            1, 'raw', '',  {prod:'S'}, [3,4]);
C('f_iron',   'Iron Mine',         1, 'raw', '',  {prod:'I'}, [3,7]);
C('f_hill',   'Hill Camp',         1, 'raw', '1', {either:'WS'}, [3]);
C('f_redpit', 'Red Earth Diggings',1, 'raw', '1', {either:'CI'}, [3]);
C('f_river',  'River Camp',        1, 'raw', '1', {either:'WC'}, [4]);
C('f_cliff',  'Cliff Face',        1, 'raw', '1', {either:'SI'}, [5]);
C('f_valley', 'Valley Works',      1, 'raw', '1', {either:'CS'}, [6]);
C('f_forge',  'Forest Forge',      1, 'raw', '1', {either:'WI'}, [7]);
C('f_glass',  'Glassblower',       1, 'man', '',  {prod:'G'}, [3,5]);
C('f_press',  'Papyrus Press',     1, 'man', '',  {prod:'P'}, [3,4]);
C('f_loom',   'Weaving Shed',      1, 'man', '',  {prod:'L'}, [3,6]);
C('f_altar',  'Altar',             1, 'civ', '',  {vp:2, chain:'moon'}, [3,5]);
C('f_baths',  'Bathhouse',         1, 'civ', 'S', {vp:3, chain:'drop'}, [3,7]);
C('f_amphi',  'Amphitheater',      1, 'civ', 'C', {vp:3, chain:'mask'}, [3,6]);
C('f_fount',  'Fountain',          1, 'civ', 'I', {vp:3}, [4,7]);
C('f_left',   'Left Bank Depot',   1, 'com', '1', {fix:{L:RAW}, chain:'jug'}, [3,7]);
C('f_right',  'Right Bank Depot',  1, 'com', '1', {fix:{R:RAW}, chain:'jug'}, [3,6]);
C('f_customs','Customs House',     1, 'com', '1', {fix:{L:GOODS, R:GOODS}, chain:'barrel'}, [3,6]);
C('f_tavern', 'Tavern',            1, 'com', '',  {coins:5}, [4,5,7]);
C('f_watch',  'Watchtower',        1, 'mil', 'C', {sh:1, chain:'tower'}, [3,6]);
C('f_stable', 'Stable',            1, 'mil', 'W', {sh:1, chain:'horse'}, [3,4]);
C('f_garr',   'Garrison',          1, 'mil', 'I', {sh:1, chain:'sword'}, [3,5]);
C('f_scribe', 'Scribe Hall',       1, 'sci', 'L', {sci:'quill', chain:'book'}, [3,5]);
C('f_tinker', 'Tinker’s Shop',     1, 'sci', 'P', {sci:'compass', chain:'gear'}, [3,4]);
C('f_wheelw', 'Wheelwright',       1, 'sci', 'G', {sci:'wheel', chain:'lamp'}, [3,7]);

// ---- Age II: 21 at 3 players, 7 more for each further player
C('f_sawmill','Sawmill',           2, 'raw', '1', {prod:'WW'}, [3,4]);
C('f_brick',  'Brickyard',         2, 'raw', '1', {prod:'CC'}, [3,6]);
C('f_cliffq', 'Cliff Quarry',      2, 'raw', '1', {prod:'SS'}, [3,7]);
C('f_smelter','Smelter',           2, 'raw', '1', {prod:'II'}, [3,5]);
C('f_kiln',   'Glass Kiln',        2, 'man', '',  {prod:'G'}, [3,6]);
C('f_loft',   'Drying Loft',       2, 'man', '',  {prod:'P'}, [3,5]);
C('f_spin',   'Spinning Hall',     2, 'man', '',  {prod:'L'}, [3,4]);
C('f_court',  'Courthouse',        2, 'civ', 'WWL',  {vp:4, free:'book', chain:'senate'}, [3,5]);
C('f_statue', 'Statue',            2, 'civ', 'CCI',  {vp:4, free:'mask', chain:'column'}, [3,6]);
C('f_temple', 'Temple',            2, 'civ', 'SPG',  {vp:4, free:'moon', chain:'sun'}, [3,7]);
C('f_aqued',  'Aqueduct',          2, 'civ', 'SSCW', {vp:5, free:'drop'}, [3]);
C('f_rostrum','Rostrum',           2, 'civ', 'SWI',  {vp:4, chain:'senate'}, [4]);
C('f_forum',  'Forum',             2, 'com', '2C',   {flex:GOODS, free:'barrel', chain:'harbor'}, [3,5,7]);
C('f_carav',  'Caravanserai',      2, 'com', '2L',   {flex:RAW, free:'jug', chain:'lantern'}, [3,4,6]);
C('f_porters','Porters’ Yard',     2, 'com', '',     {per:{k:'raw', n:1, who:'all'}}, [3,6]);
C('f_fair',   'Artisans’ Fair',    2, 'com', '',     {per:{k:'man', n:2, who:'all'}}, [4,7]);
C('f_walls',  'City Walls',        2, 'mil', 'SSC',  {sh:2, free:'tower', chain:'gate'}, [3,5]);
C('f_horse',  'Horse Breeders',    2, 'mil', 'WWC',  {sh:2, free:'horse', chain:'arena'}, [3,6]);
C('f_archery','Archery Range',     2, 'mil', 'SWI',  {sh:2, free:'gear', chain:'target'}, [3,5]);
C('f_parade', 'Parade Ground',     2, 'mil', 'CIG',  {sh:2, free:'sword', chain:'helmet'}, [4,6,7]);
C('f_libr',   'Library',           2, 'sci', 'WCP',  {sci:'quill', free:'book', chain:'scroll'}, [3,7]);
C('f_lab',    'Laboratory',        2, 'sci', 'SSG',  {sci:'compass', free:'gear', chain:'flask'}, [3,5]);
C('f_infirm', 'Infirmary',         2, 'sci', 'CIL',  {sci:'compass'}, [3,7]);
C('f_school', 'School',            2, 'sci', 'WL',   {sci:'wheel', free:'lamp', chain:'desk'}, [3,4]);

// ---- Age III: 16 at 3 players, 6 more for each further player, and n + 2 guilds
C('f_senate', 'Senate',            3, 'civ', 'CCIP',   {vp:5, free:'senate'}, [3,5]);
C('f_garden', 'Grand Gardens',     3, 'civ', 'WWCL',   {vp:5, free:'column'}, [3,4]);
C('f_panth',  'Pantheon',          3, 'civ', 'SSGIL',  {vp:7, free:'sun'}, [3,6]);
C('f_palace', 'Palace',            3, 'civ', 'SSWGPL', {vp:8}, [3,7]);
C('f_town',   'Town Hall',         3, 'civ', 'IICCW',  {vp:6}, [3,4,6]);
C('f_obelisk','Obelisk',           3, 'civ', 'SSSI',   {vp:5}, [5]);
C('f_lhouse', 'Lighthouse',        3, 'com', 'SG',     {per:{k:'com', n:1}, ep:{k:'com', n:1}, free:'harbor'}, [3,6]);
C('f_port',   'Port',              3, 'com', 'WWP',    {per:{k:'raw', n:1}, ep:{k:'raw', n:1}, free:'lantern'}, [3,5]);
C('f_arena',  'Arena',             3, 'com', 'CCSI',   {per:{k:'stage', n:1}, ep:{k:'stage', n:2}, free:'arena'}, [3,7]);
C('f_chamber','Chamber of Commerce',3,'com', 'CCP',    {per:{k:'man', n:2}, ep:{k:'man', n:2}}, [4,6]);
C('f_armory', 'Armory',            3, 'com', 'IIL',    {per:{k:'mil', n:1}, ep:{k:'mil', n:1}}, [7]);
C('f_fort',   'Fortress',          3, 'mil', 'SSSCL',  {sh:3, free:'gate'}, [3,4]);
C('f_siege',  'Siege Workshop',    3, 'mil', 'WWWI',   {sh:3, free:'target'}, [3,5,7]);
C('f_arsenal','Arsenal',           3, 'mil', 'IICCG',  {sh:3}, [3,6]);
C('f_circus', 'Circus',            3, 'mil', 'CSW',    {sh:3, free:'helmet'}, [4,5]);
C('f_praet',  'Praetorium',        3, 'mil', '6',      {sh:3}, [7]);
C('f_observ', 'Observatory',       3, 'sci', 'SSPG',   {sci:'compass', free:'flask'}, [3,4]);
C('f_univ',   'University',        3, 'sci', 'CWLG',   {sci:'quill', free:'scroll'}, [3,6]);
C('f_lyceum', 'Lyceum',            3, 'sci', 'CCSP',   {sci:'quill'}, [3,7]);
C('f_study',  'Study Hall',        3, 'sci', 'WWIL',   {sci:'wheel', free:'desk'}, [3,5]);
C('f_engine', 'Engineers’ Yard',   3, 'sci', 'IIWG',   {sci:'wheel'}, [3]);

// ---- Guilds: n + 2 of these ten are dealt into Age III at random
const G = (id, n, cost, o) => C(id, n, 4, 'gld', cost, o);
G('f_g_haul',  'Hauliers’ Guild',    'SSCGL', {ep:{k:'raw',  n:1, who:'nb'}});
G('f_g_weave', 'Weavers’ Guild',     'WWCI',  {ep:{k:'man',  n:2, who:'nb'}});
G('f_g_merch', 'Merchants’ Guild',   'CWGP',  {ep:{k:'com',  n:1, who:'nb'}});
G('f_g_magis', 'Magistrates’ Guild', 'WWCP',  {ep:{k:'civ',  n:1, who:'nb'}});
G('f_g_schol', 'Scholars’ Guild',    'IIWGL', {ep:{k:'sci',  n:1, who:'nb'}});
G('f_g_tact',  'Tacticians’ Guild',  'SSIP',  {ep:{k:'mil',  n:1, who:'nb'}});
G('f_g_mend',  'Menders’ Guild',     'CCWGL', {ep:{k:'loss', n:1, who:'nb'}});
G('f_g_ship',  'Shipwrights’ Guild', 'WWWGP', {ep:{k:'rmg',  n:1}});
G('f_g_build', 'Builders’ Guild',    'SSCCG', {ep:{k:'stage', n:1, who:'all'}});
G('f_g_invent','Inventors’ Guild',   'WWIIP', {wild:1});

// ================= Back Alleys: nine for each age, n of them dealt =================
const Y = (id, n, a, cost, o) => C(id, n, a, 'aly', cost, o);
Y('y_dice',   'Dice Cellar',        1, '',    {coins:5, levy:{n:1, who:'nb'}});
Y('y_cove',   'Smugglers’ Cove',    1, '',    {coins:2, fix:{L:ALL7}});
Y('y_market', 'Night Market',       1, '',    {coins:2, fix:{R:ALL7}});
Y('y_blades', 'Hired Blades',       1, '2L',  {sh:2});
Y('y_lodge',  'Quiet Inn',          1, '',    {vp:2, envoy:1});
Y('y_masks',  'Mask Maker',         1, '2WG', {mask:1});
Y('y_beggar', 'Beggars’ Court',     1, '1',   {vp:3, levy:{n:1, who:'all'}});
Y('y_pawn',   'Pawnshop',           1, '',    {coins:7, owe:1});
Y('y_gate',   'Back Gate',          1, '',    {toll:1, vp:1});
Y('y_shark',  'Loan Shark',         2, '1I',  {vp:3, levy:{n:2, who:'nb'}});
Y('y_knives', 'Knife Fighters',     2, '2IC', {sh:3});
Y('y_safe',   'Safe House',         2, 'WP',  {vp:4, envoy:1});
Y('y_attic',  'Copyists’ Attic',    2, '3CCPL',{mask:1});
Y('y_graves', 'Grave Robbers',      2, '1SW', {maus:1});
Y('y_fence',  'The Fence',          2, '1',   {sell:2, vp:2});
Y('y_black',  'Black Caravan',      2, 'G',   {vp:1, flex:ALL7});
Y('y_clerk',  'Bribed Clerk',       2, 'L',   {less:{stage:2}, vp:2});
Y('y_racket', 'Protection Racket',  2, 'CI',  {vp:3, levy:{n:1, who:'nb', per:'stage'}});
Y('y_council','Smugglers’ Council', 3, '2SG', {vp:4, levy:{n:2, who:'all'}});
Y('y_army',   'Shadow Army',        3, '3IWL',{sh:5});
Y('y_treaty', 'Secret Treaty',      3, 'WGP', {vp:5, envoy:1});
Y('y_forger', 'Forgers’ Den',       3, '2SSPGL', {mask:1});
Y('y_vault',  'Hidden Vault',       3, 'SSC', {vp:2, ep:{k:'coin', n:1, div:4}});
Y('y_ledger', 'Black Ledger',       3, '1CL', {vp:4, levy:{n:1, who:'nb', per:'win'}});
Y('y_ball',   'Masked Ball',        3, 'GPLC',{vp:6});
Y('y_king',   'Kingpin’s Table',    3, '3WCL',{vp:1, ep:{k:'aly', n:2}});
Y('y_rats',   'Rat Runners',        3, '1IC', {vp:2, ep:{k:'aly', n:1, who:'nb'}});

// ================= Notables: people you hire (coins only) =================
const N = (id, n, cc, o) => C(id, n, 0, 'ntb', '' + (cc || ''), o);
N('n_mason',  'Merit the Mason',          0, {less:{stage:2}});
N('n_build',  'Hesper the Builder',       0, {less:{civ:2}});
N('n_smith',  'Dromo the Armorer',        0, {coins:2, less:{mil:2}});
N('n_tutor',  'Ione the Tutor',           2, {less:{sci:1}});
N('n_clerk',  'Varro the Guild Clerk',    1, {less:{gld:2}, ep:{k:'gld', n:1}});
N('n_capt',   'Tarik the Captain',        1, {sh:1});
N('n_gen',    'Korinna the General',      6, {sh:2});
N('n_vet',    'Bato the Veteran',         1, {shrug:1});
N('n_scribe', 'Nesi the Scribe',          4, {sci:'quill'});
N('n_survey', 'Philo the Surveyor',       4, {sci:'compass'});
N('n_wright', 'Daxos the Wheelwright',    4, {sci:'wheel'});
N('n_sage',   'Thea the Sage',            1, {ep:{k:'set', n:6}});
N('n_bank',   'Crito the Banker',         0, {coins:5});
N('n_tax',    'Sabu the Tax Collector',   1, {on:{com:3}});
N('n_fore',   'Rekhmi the Foreman',       1, {on:{stage:3}});
N('n_quart',  'Lysa the Quartermaster',   1, {on:{win:3}});
N('n_auct',   'Gorgo the Auctioneer',     0, {sell:2, coins:3});
N('n_carav',  'Yarhib the Caravan Master',1, {fix:{L:RAW, R:RAW}});
N('n_cloth',  'Tabit the Cloth Merchant', 0, {coins:2, fix:{L:GOODS, R:GOODS}});
N('n_cart',   'Obed the Carter',          5, {flex:RAW});
N('n_artis',  'Mahala the Artisan',       5, {flex:GOODS});
N('n_orator', 'Damaris the Orator',       1, {ep:{k:'civ', n:1}});
N('n_libr',   'Selka the Librarian',      0, {ep:{k:'sci', n:1}});
N('n_harbor', 'Naukos the Harbor Master', 1, {ep:{k:'com', n:1}});
N('n_drum',   'Iksos the Drummer',        1, {ep:{k:'mil', n:1}});
N('n_over',   'Hori the Overseer',        1, {ep:{k:'raw', n:1}});
N('n_potter', 'Melita the Potter',        1, {vp:1, ep:{k:'man', n:2}});
N('n_priest', 'Tirza the High Priestess', 3, {ep:{k:'stage', n:2}});
N('n_poet',   'Arion the Poet',           1, {vp:1, ep:{k:'win', n:1}});
N('n_treas',  'Baruk the Treasurer',      1, {ep:{k:'coin', n:1, div:4}});
N('n_paint',  'Iris the Painter',         3, {ep:{k:'hue', n:1}});
N('n_heir',   'Zaria the Heiress',        1, {on:{chain:3}});

const CK = Object.keys(CARDS);
const GUILDS = CK.filter(id => CARDS[id].t === 'gld'), NTB = CK.filter(id => CARDS[id].t === 'ntb');
const ALLEY = [0, 1, 2, 3].map(a => CK.filter(id => CARDS[id].t === 'aly' && CARDS[id].a === a));

// ================= Great Works: five for each age, one drawn =================
// cost = coins to join; the other fields are the lasting reward of everyone who joined; pen = what the others lose if it fails
const WORKS = {};
const K = (id, n, a, cost, o, pen) => { WORKS[id] = Object.assign({id, n, a, t:'wrk', cost}, o, {pen}); };
K('k_road',   'Grand Road',           1, 2, {fix:{L:RAW, R:RAW}}, {coins:2});
K('k_wall',   'Harbor Wall',          1, 2, {sh:1},               {coins:2});
K('k_grain',  'City Granary',         1, 1, {coins:6},            {coins:2});
K('k_fair',   'Festival Grounds',     1, 1, {vp:3},               {debt:1});
K('k_calend', 'Stone Calendar',       1, 3, {sci:'compass'},      {debt:1});
K('k_canal',  'Great Canal',          2, 3, {flex:ALL7, vp:2},    {coins:4});
K('k_long',   'Long Wall',            2, 3, {sh:2},               {coins:4});
K('k_mint',   'City Mint',            2, 2, {coins:9},            {coins:3});
K('k_temple', 'Temple Quarter',       2, 3, {vp:5},               {debt:2});
K('k_archive','Royal Archive',        2, 4, {wild:1},             {debt:2});
K('k_gate',   'Colossal Gate',        3, 4, {vp:7},               {debt:3});
K('k_hall',   'Hall of Ages',         3, 3, {ep:{k:'stage', n:2}},{coins:6});
K('k_arch',   'Triumphal Arch',       3, 3, {vp:2, ep:{k:'win', n:1}}, {coins:6});
K('k_vault',  'Treasury of Nations',  3, 2, {vp:3, coins:6},      {coins:5});
K('k_forum',  'Great Assembly',       3, 3, {vp:1, ep:{k:'civ', n:1}}, {debt:3});

// ================= Wonder boards: the twelve wonders, a sun and a moon side each =================
const BOARDS = {};
const st = (cr, o) => Object.assign({cr}, o);
const B = (id, w, side, home, stages) => { BOARDS[id] = {id, w, side, home, stages}; };
const ANY = {L:ALL7, R:ALL7};
B('v_pyr_s', 'w_pyr', 's', 'S', [st('CC', {vp:3}),  st('SSS', {vp:6}),            st('SSSP', {vp:9})]);
B('v_pyr_m', 'w_pyr', 'm', 'S', [st('WW', {vp:2}),  st('CCI', {vp:4, less:{stage:1}}), st('SSSS', {vp:6}), st('SSSGL', {vp:9})]);
B('v_col_s', 'w_col', 's', 'C', [st('II', {vp:3}),  st('CCC', {sh:2}),            st('CCGL', {vp:7})]);
B('v_col_m', 'w_col', 'm', 'C', [st('WWI', {vp:2, sh:1, on:{win:1}}),             st('CCCIL', {vp:3, sh:2})]);
B('v_lig_s', 'w_lig', 's', 'W', [st('SS', {vp:3}),  st('WWG', {vp:3, flex:RAW}),  st('SSII', {vp:7})]);
B('v_lig_m', 'w_lig', 'm', 'W', [st('CC', {vp:1, toll:1}), st('WWI', {vp:1, flex:GOODS}), st('SSLP', {ep:{k:'com', n:1, who:'all'}})]);
B('v_gar_s', 'w_gar', 's', 'C', [st('WW', {vp:3}),  st('CCP', {vp:1, last:1}),    st('CCCL', {vp:7})]);
B('v_gar_m', 'w_gar', 'm', 'C', [st('II', {vp:3}),  st('CCL', {vp:1, both:1}),    st('CCWG', {vp:3, both:1})]);
B('v_lib_s', 'w_lib', 's', 'P', [st('WW', {vp:3}),  st('SS', {vp:4, less:{sci:2}}), st('WWP', {vp:7})]);
B('v_lib_m', 'w_lib', 'm', 'P', [st('CC', {vp:1, coins:3}), st('SSG', {wild:1}), st('WWLP', {vp:2, ep:{k:'sci', n:1}})]);
B('v_mau_s', 'w_mau', 's', 'G', [st('CC', {vp:3}),  st('IIL', {vp:2, maus:1}),    st('CCGP', {vp:7})]);
B('v_mau_m', 'w_mau', 'm', 'G', [st('II', {vp:3}),  st('CCP', {vp:2, maus:1}),    st('SSGL', {vp:3, maus:1})]);
B('v_art_s', 'w_art', 's', 'L', [st('SS', {vp:3}),  st('WWG', {coins:9}),         st('CCLP', {vp:7})]);
B('v_art_m', 'w_art', 'm', 'L', [st('WW', {vp:1, coins:6}), st('CCG', {vp:3, sell:2}), st('SSLP', {vp:5, hoard:1})]);
B('v_zeu_s', 'w_zeu', 's', 'I', [st('WW', {vp:3}),  st('SS', {vp:4, free1:1}),    st('IIGP', {vp:7})]);
B('v_zeu_m', 'w_zeu', 'm', 'I', [st('CC', {vp:3}),  st('SSW', {vp:2, sh:1, shrug:1}), st('IIIP', {vp:4, ep:{k:'win', n:1}})]);
B('v_cir_s', 'w_cir', 's', 'S', [st('CC', {vp:3}),  st('SSW', {vp:3, sh:1}),      st('SSGL', {vp:5, sh:1})]);
B('v_cir_m', 'w_cir', 'm', 'S', [st('CCW', {vp:2, sh:1}), st('SSSGI', {vp:3, ep:{k:'stage', n:1, who:'all'}})]);
B('v_app_s', 'w_app', 's', 'I', [st('WW', {vp:3}),  st('CCI', {vp:1, coins:6, levy:{n:2, who:'nb'}}), st('IISL', {vp:7})]);
B('v_app_m', 'w_app', 'm', 'I', [st('W', {vp:2}),   st('CC', {vp:1, fix:{L:RAW, R:RAW}}), st('SSI', {vp:2, coins:4, levy:{n:2, who:'nb'}}), st('IILG', {vp:8})]);
B('v_pir_s', 'w_pir', 's', 'W', [st('CC', {vp:3}),  st('WS', {vp:2, fix:ANY}),    st('WWGP', {vp:7})]);
B('v_pir_m', 'w_pir', 'm', 'W', [st('CC', {vp:1, flex:GOODS}), st('WWI', {vp:3, swap:1}), st('SSGP', {vp:7})]);
B('v_sph_s', 'w_sph', 's', 'G', [st('CC', {vp:3}),  st('SSI', {wild:1}),          st('SSGP', {vp:7})]);
B('v_sph_m', 'w_sph', 'm', 'G', [st('WW', {vp:3}),  st('CCS', {mask:1}),          st('SSIL', {vp:2, copyg:1})]);
const BOARD_IDS = Object.keys(BOARDS), WONDER_IDS = BOARD_IDS.filter(b => BOARDS[b].side === 's').map(b => BOARDS[b].w);
const SIDE_NAME = {s:'Sun side', m:'Moon side'};

// ================= Rule wording: made from the same fields the rules use, so the two can't disagree =================
const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
const coinsTxt = n => plural(n, 'coin');
const listTxt = (a, w) => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + w + ' ' + a[a.length - 1];
const resTxt = (f, w) => f === ALL7 ? (w === 'or' ? 'of any resource' : 'any resource') : listTxt(f.split('').map(r => RN[r].toLowerCase()), w);
const COLOR = {raw:'brown', man:'grey', civ:'blue', com:'yellow', mil:'red', sci:'green', gld:'purple', aly:'dark'};
const THING = k => COLOR[k] ? COLOR[k] + ' card' : {stage:'wonder stage', win:'victory token', loss:'defeat token', set:'full set of three different science signs',
  hue:'different color of card', rmg:'brown, grey and purple card'}[k];
const WHERE = {me:'your city', nb:'your two neighbors’ cities', all:'your city and both neighbors’ cities'};
function eachTxt(e){
  const who = e.who || 'me';
  if (e.k === 'coin') return 'for every ' + e.div + ' coins you have';
  if (e.k === 'win' || e.k === 'loss') return 'for each ' + THING(e.k) + (who === 'nb' ? ' your two neighbors have' : who === 'all' ? ' you and your two neighbors have' : ' you have');
  if (e.k === 'set') return 'for each ' + THING(e.k) + ' you have';
  if (e.k === 'stage') return 'for each wonder stage built ' + (who === 'me' ? 'on your board' : who === 'nb' ? 'by your two neighbors' : 'by you and both neighbors');
  return 'for each ' + THING(e.k) + ' in ' + WHERE[who];
}
function effects(o){
  const L = [], sold = o.t === 'raw' || o.t === 'man';
  if (o.prod){ const m = {}; for (const r of o.prod) m[r] = (m[r] || 0) + 1; L.push('Makes ' + listTxt(Object.keys(m).map(r => m[r] + ' ' + RN[r].toLowerCase()), 'and') + ' for every build.' + (sold ? ' Neighbors can buy it.' : '')); }
  if (o.either) L.push('Makes 1 ' + resTxt(o.either, 'or') + ' for every build. Neighbors can buy it.');
  if (o.flex) L.push('Makes 1 ' + resTxt(o.flex, 'or') + ' for every build. Neighbors can’t buy it.');
  if (o.fix){
    const {L:a, R:b} = o.fix;
    const from = (f, w) => { const t = resTxt(f, 'and'); return 'Buying ' + t + ' from ' + w + ' costs you 1 coin a unit.'; };
    if (a && a === b) L.push(from(a, 'either neighbor')); else { if (a) L.push(from(a, 'your left neighbor')); if (b) L.push(from(b, 'your right neighbor')); }
  }
  if (o.less) for (const k in o.less) L.push('Your ' + (k === 'stage' ? 'wonder stages' : COLOR[k] + ' cards') + ' cost ' + plural(o.less[k], 'resource') + ' less.');
  if (o.sh) L.push(plural(o.sh, 'shield') + '.');
  if (o.sci) L.push('1 ' + SIGN_NAME[o.sci] + ' science sign.');
  if (o.wild) L.push('At the end, counts as 1 more science sign of any kind. The best one is picked for you.');
  if (o.mask) L.push('At the end, copies 1 science sign from a neighbor’s green cards. The best one is picked for you.');
  if (o.coins) L.push('Take ' + coinsTxt(o.coins) + '.');
  if (o.per) L.push('Take ' + coinsTxt(o.per.n) + ' ' + eachTxt(o.per) + '.');
  if (o.on) for (const k in o.on) L.push('Take ' + coinsTxt(o.on[k]) + ' ' + (k === 'win' ? 'for each victory token you win from now on.' : 'each time you build a ' + (k === 'stage' ? 'wonder stage' : k === 'chain' ? 'card for free through another card' : COLOR[k] + ' card') + ' from now on.'));
  if (o.toll) L.push('Take ' + coinsTxt(o.toll) + ' from the bank for each resource a neighbor buys from you.');
  if (o.sell) L.push('Each sale brings you ' + o.sell + ' more coins.');
  if (o.levy){
    const v = o.levy, who = v.who === 'nb' ? 'Each neighbor' : 'Every other player';
    L.push(who + ' loses ' + coinsTxt(v.n) + (v.per ? ' for each ' + THING(v.per) + ' they have' : '') + '.' + (o.t === 'aly' ? ' For each' : ' With Back Alleys or Great Works, for each') + ' coin they don’t pay, they take a debt token (−1 point).');
  }
  if (o.owe) L.push('You take ' + plural(o.owe, 'debt token') + (o.owe > 1 ? ' (−1 point each).' : ' (−1 point).'));
  if (o.envoy) L.push('You sit out the war at the end of this age. Your two neighbors face each other instead.');
  if (o.maus) L.push('Build a card from the discard pile for free.');
  if (o.swap) L.push('You may swap one of your brown or grey cards for a brown or grey card of a neighbor.');
  if (o.both) L.push('The card you use for this stage is also put to work in your city for free.');
  if (o.last) L.push('In every age you also play your last card instead of discarding it.');
  if (o.free1) L.push('Once in every age you may build a card for free.');
  if (o.shrug) L.push('Your defeat tokens cost you no points.');
  if (o.vp) L.push('Worth ' + plural(o.vp, 'point') + '.');
  if (o.ep) L.push('At the end: ' + plural(o.ep.n, 'point') + ' ' + eachTxt(o.ep) + '.');
  if (o.hoard) L.push('At the end, your coins are worth 1 point for every 2 coins instead of every 3.');
  if (o.copyg) L.push('At the end, copies 1 purple card of a neighbor as if it were yours. The best one is picked for you.');
  return L;
}
const keysOf = v => !v ? [] : Array.isArray(v) ? v : [v];
const opens = id => { const k = keysOf(CARDS[id].chain); return k.length ? CK.filter(x => CARDS[x].free && k.indexOf(CARDS[x].free) >= 0) : []; };
const openedBy = id => { const f = CARDS[id].free; return f ? CK.filter(x => keysOf(CARDS[x].chain).indexOf(f) >= 0) : []; };
// describe('card', id) for any card, alley card or notable · ('stage', board, k) with k from 0 · ('work', id[, 'gain' | 'fail'])
function describe(kind, id, k){
  if (kind === 'stage') return effects(BOARDS[id].stages[k || 0]).join(' ');
  if (kind === 'work'){
    const w = WORKS[id], gain = effects(w).join(' '), fail = w.pen.coins ? 'loses ' + coinsTxt(w.pen.coins) + ', or takes a debt token (−1 point) for each coin not paid' : 'takes ' + plural(w.pen.debt, 'debt token') + (w.pen.debt > 1 ? ' (−1 point each)' : ' (−1 point)');
    if (k === 'gain') return gain;
    if (k === 'fail') return 'Everyone who did not join ' + fail + '.';
    return 'Joining costs ' + coinsTxt(w.cost) + '. If it is finished, everyone who joined gets this: ' + gain + ' If it fails, those who joined get their coins back and everyone else ' + fail + '.';
  }
  const L = effects(CARDS[id]), to = opens(id), from = openedBy(id);
  if (to.length) L.push('Later you can build ' + listTxt(to.map(x => CARDS[x].n), 'and') + ' for free.');
  if (from.length) L.push('Free if you have ' + listTxt(from.map(x => CARDS[x].n), 'or') + '.');
  return L.join(' ');
}

// ================= Small helpers =================
const clone = o => JSON.parse(JSON.stringify(o));
function rand(S){ let t = (S.rng = (S.rng + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
function shuffle(a, S){ a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(rand(S) * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
function fnv(str){ let h = 0x811c9dc5; for (let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
const b36 = (n, w) => n.toString(36).padStart(w || 0, '0');
const seatsOf = n => SEATS.slice(0, n);
const left = (S, s) => S.seats[(S.seats.indexOf(s) + 1) % S.seats.length];
const right = (S, s) => S.seats[(S.seats.indexOf(s) - 1 + S.seats.length) % S.seats.length];
const nm = (S, s) => S.names[s] || s;
const debtOn = S => (S.x & (ALLEYS_ON | WORKS_ON)) !== 0;
const stagesOf = p => BOARDS[p.board].stages;
const wonderName = p => E.WONDERS[BOARDS[p.board].w].n;
function log(S, who, t){ S.log.push({w:who, t, v:S.v}); if (S.log.length > LOG_MAX) S.log.splice(0, S.log.length - LOG_MAX); }
// Every bank coin goes through here (S.mint = net coins the bank has created). Never below 0; returns the change.
function bank(S, who, d, why){
  const p = S.P[who];
  if (d < 0) d = -Math.min(-d, p.coins);
  if (!d) return 0;
  p.coins += d; S.mint += d;
  S.fx.push({k:'coins', who, d, why});
  return d;
}

// ================= What a city has =================
// Everything that works for a player: cards in the city, built stages, hired notables, finished Works.
function sourcesOf(p){
  const a = [];
  for (const id of p.cards) a.push(CARDS[id]);
  const sts = stagesOf(p); for (let k = 0; k < p.stages; k++) a.push(sts[k]);
  for (const id of p.ntb) a.push(CARDS[id]);
  for (const id of p.works) a.push(WORKS[id]);
  return a;
}
const POWERS = ['last', 'free1', 'shrug', 'hoard', 'copyg'];
function factsOf(S, s){
  const p = S.P[s], f = {own:{W:0, C:0, S:0, I:0, G:0, P:0, L:0}, either:[], flex:[], fix:{L:'', R:''}, less:{}, on:{}, toll:0, sell:0, sh:0,
    sig:{quill:0, compass:0, wheel:0}, wild:0, mask:0, chains:{}, last:0, free1:0, shrug:0, hoard:0, copyg:0};
  f.own[BOARDS[p.board].home]++;
  for (const o of sourcesOf(p)){
    if (o.prod) for (let i = 0; i < o.prod.length; i++) f.own[o.prod[i]]++;
    if (o.either) f.either.push(o.either);
    if (o.flex) f.flex.push(o.flex);
    if (o.fix){ if (o.fix.L) f.fix.L += o.fix.L; if (o.fix.R) f.fix.R += o.fix.R; }
    if (o.less) for (const k in o.less) f.less[k] = (f.less[k] || 0) + o.less[k];
    if (o.on) for (const k in o.on) f.on[k] = (f.on[k] || 0) + o.on[k];
    if (o.toll) f.toll += o.toll;
    if (o.sell) f.sell += o.sell;
    if (o.sh) f.sh += o.sh;
    if (o.sci) f.sig[o.sci]++;
    if (o.wild) f.wild += o.wild;
    if (o.mask) f.mask += o.mask;
    if (o.chain) for (const k of keysOf(o.chain)) f.chains[k] = 1;
    for (const k of POWERS) if (o[k]) f[k] = 1;
  }
  return f;
}
const prodOf = (S, s) => factsOf(S, s).own, eitherOf = (S, s) => factsOf(S, s).either, flexOf = (S, s) => factsOf(S, s).flex;
const fixOf = (S, s) => factsOf(S, s).fix, lessOf = (S, s) => factsOf(S, s).less, shields = (S, s) => factsOf(S, s).sh;
const priceOf = (S, s, side, r) => fixOf(S, s)[side].indexOf(r) >= 0 ? 1 : 2;
const symbols = (S, s) => { const f = factsOf(S, s); return Object.assign({}, f.sig, {wild:f.wild, mask:f.mask}); };
const wilds = (S, s) => factsOf(S, s).wild;
function hasPow(S, s, key){ return sourcesOf(S.P[s]).some(o => !!o[key]); }
const ofType = (p, t) => { let n = 0; for (const id of p.cards) if (CARDS[id].t === t) n++; return n; };
function count1(S, s, k){ // how many of k one city has
  const p = S.P[s];
  switch (k){
    case 'stage': return p.stages;
    case 'win': { let n = 0; for (const v of p.war) if (v > 0) n++; return n; }
    case 'loss': { let n = 0; for (const v of p.war) if (v < 0) n++; return n; }
    case 'coin': return p.coins;
    case 'hue': { const h = {}; for (const id of p.cards) h[CARDS[id].t] = 1; return Object.keys(h).length; }
    case 'rmg': return ofType(p, 'raw') + ofType(p, 'man') + ofType(p, 'gld');
    case 'set': return sciAll(S, s).sets;
  }
  return ofType(p, k);
}
function countOf(S, s, e){
  const who = e.who || 'me'; let n = who === 'nb' ? 0 : count1(S, s, e.k);
  if (who !== 'me') n += count1(S, left(S, s), e.k) + count1(S, right(S, s), e.k);
  return n;
}
const epPts = (S, s, e) => Math.floor(countOf(S, s, e) / (e.div || 1)) * e.n;

// ================= Prices =================
const NOQ = () => ({ok:false, why:null, cc:0, trade:0, total:0, toL:0, toR:0, buy:{L:{}, R:{}}, chain:false, disc:0});
// What a purchase needs to know, worked out once for all the cards of a hand.
function tradeCtx(S, s){
  const L = left(S, s), R = right(S, s), f = factsOf(S, s), l = factsOf(S, L), r = factsOf(S, R);
  const price = side => RES.map(x => f.fix[side].indexOf(x) >= 0 ? 1 : 2);
  return {S, s, p:S.P[s], L, R, f, l, r, pL:price('L'), pR:price('R')};
}
// Cheapest way to pay for cr. Own fixed makers first. Then every maker that has to choose (own either/or and flex makers, the neighbours'
// either/or makers) is one step over the table of "what is still needed", so many makers cost little time. The neighbours' fixed makers
// and the discount finish it. Lowest total first, then most coins to the left neighbour, then the first way found.
const KEY = new Int32Array(1024), NIL = 1 << 28;
function costQuote(x, cr, cc, disc){
  const need = [0, 0, 0, 0, 0, 0, 0], q = NOQ();
  for (let i = 0; i < cr.length; i++) need[RES.indexOf(cr[i])]++;
  const mult = [0, 0, 0, 0, 0, 0, 0]; let size = 1, any = 0;
  for (let r = 0; r < 7; r++){ need[r] = Math.max(0, need[r] - x.f.own[RES[r]]); if (need[r]){ mult[r] = size; size *= need[r] + 1; any = 1; } }
  let best = null;
  if (!any) best = {trade:0, toL:0, toR:0, buy:{L:{}, R:{}}, disc:0};
  else {
    const mk = []; // [letters, side]
    const add = (list, side) => { for (const f of list){ const rs = []; for (let i = 0; i < f.length; i++){ const r = RES.indexOf(f[i]); if (need[r]) rs.push(r); } if (rs.length) mk.push([rs, side]); } };
    add(x.f.either, 0); add(x.f.flex, 0); add(x.l.either, 1); add(x.r.either, 2);
    for (let t = 0; t < size; t++) KEY[t] = NIL;
    KEY[size - 1] = 0;
    const how = [];
    for (const [rs, side] of mk){
      const h = new Int8Array(size).fill(-1);
      for (let t = 0; t < size; t++) for (const r of rs){
        const have = Math.floor(t / mult[r]) % (need[r] + 1);
        if (have >= need[r]) continue;
        const c = KEY[t + mult[r]]; if (c >= NIL) continue;
        const v = c + (side === 0 ? 0 : side === 1 ? x.pL[r] * 99 : x.pR[r] * 100); // coins x 100, minus coins to the left
        if (v < KEY[t]){ KEY[t] = v; h[t] = r; }
      }
      how.push(h);
    }
    let bk = NIL, bt = -1, bf = null;
    for (let t = size - 1; t >= 0; t--){
      if (KEY[t] >= NIL) continue;
      const f = fixedBuy(x, need, mult, t, disc);
      if (f && KEY[t] + f.key < bk){ bk = KEY[t] + f.key; bt = t; bf = f; }
    }
    if (bf){
      const bL = bf.bL, bR = bf.bR; let toL = bf.toL, toR = bf.toR, t = bt;
      for (let m = mk.length - 1; m >= 0; m--){
        const r = how[m][t]; if (r < 0) continue;
        if (mk[m][1] === 1){ bL[r]++; toL += x.pL[r]; } else if (mk[m][1] === 2){ bR[r]++; toR += x.pR[r]; }
        t += mult[r];
      }
      const L = {}, R = {}; for (let r = 0; r < 7; r++){ if (bL[r]) L[RES[r]] = bL[r]; if (bR[r]) R[RES[r]] = bR[r]; }
      best = {trade:toL + toR, toL, toR, buy:{L, R}, disc:bf.disc};
    }
  }
  q.cc = cc; q.total = cc;
  if (!best){ q.why = 'resources'; return q; }
  Object.assign(q, best); q.total = cc + best.trade;
  q.ok = x.p.coins >= q.total; q.why = q.ok ? null : 'coins';
  return q;
}
function fixedBuy(x, need, mult, t, disc){
  const bL = [0, 0, 0, 0, 0, 0, 0], bR = [0, 0, 0, 0, 0, 0, 0]; let d = disc, toL = 0, toR = 0, used = 0;
  for (let r = 0; r < 7; r++){
    if (!need[r]) continue;
    let m = Math.floor(t / mult[r]) % (need[r] + 1); if (!m) continue;
    const l = x.l.own[RES[r]], g = x.r.own[RES[r]], un = m - l - g;
    if (un > 0){ if (un > d) return null; d -= un; used += un; m -= un; } // nobody sells these: only a discount helps
    if (x.pL[r] <= x.pR[r]){ bL[r] = Math.min(m, l); bR[r] = m - bL[r]; } else { bR[r] = Math.min(m, g); bL[r] = m - bR[r]; }
  }
  while (d > 0){ // the rest of a discount takes the dearest units, from the right neighbour first
    let pick = -1, sd = 0, pr = 0;
    for (let r = 0; r < 7; r++){ if (bR[r] && x.pR[r] > pr){ pr = x.pR[r]; pick = r; sd = 2; } }
    for (let r = 0; r < 7; r++){ if (bL[r] && x.pL[r] > pr){ pr = x.pL[r]; pick = r; sd = 1; } }
    if (pick < 0) break;
    if (sd === 2) bR[pick]--; else bL[pick]--;
    d--; used++;
  }
  for (let r = 0; r < 7; r++){ toL += bL[r] * x.pL[r]; toR += bR[r] * x.pR[r]; }
  return {bL, bR, toL, toR, disc:used, key:100 * (toL + toR) - toL};
}
const nope = why => { const q = NOQ(); q.why = why; return q; };
const gratis = o => Object.assign(NOQ(), {ok:true}, o);
function cardQuote(x, id){
  const c = CARDS[id];
  if (!c) return nope('none');
  if (c.t === 'ntb'){ const q = NOQ(); q.cc = q.total = c.cc; q.ok = x.p.coins >= c.cc; q.why = q.ok ? null : 'coins'; return q; }
  if (x.p.cards.indexOf(id) >= 0) return nope('owned');
  if (c.free && x.f.chains[c.free]) return gratis({chain:true});
  return costQuote(x, c.cr, c.cc, x.f.less[c.t] || 0);
}
function nextStageQuote(x){
  const sts = stagesOf(x.p);
  return x.p.stages >= sts.length ? nope('done') : costQuote(x, sts[x.p.stages].cr, 0, x.f.less.stage || 0);
}
function freeQuote(x, id){ // the board's free build, once an age
  if (!x.f.free1) return nope('nofree');
  if (x.p.freed === x.S.age) return nope('used');
  const q = cardQuote(x, id);
  if (q.why === 'owned' || q.why === 'none') return q;
  return q.ok && !q.total ? nope('needless') : gratis({free:1});
}
function joinQuote(x, sq){ // a stage and the Work's cost; with no stage left, the card and the Work's cost
  const w = x.S.work;
  if (!w) return nope('nowork');
  if (w.join.indexOf(x.s) >= 0) return nope('joined');
  const q = sq.why === 'done' ? gratis({nostage:1}) : Object.assign({}, sq);
  q.join = w.cost;
  if (q.why === 'resources') return q;
  q.cc += w.cost; q.total += w.cost;
  q.ok = x.p.coins >= q.total; q.why = q.ok ? null : 'coins';
  return q;
}
function actQuote(x, act, i, sq){
  const zone = x.S.phase === 'recruit' ? x.p.hold : x.S.hands[x.s], id = zone[i];
  if (!id) return nope('none');
  switch (act){
    case 'b': case 'h': return cardQuote(x, id);
    case 'w': case 'u': return sq || nextStageQuote(x);
    case 'j': return joinQuote(x, sq || nextStageQuote(x));
    case 'f': return freeQuote(x, id);
    case 's': case 'v': case 'c': return gratis();
  }
  return nope('none');
}
const quote = (S, s, id) => cardQuote(tradeCtx(S, s), id);
const stageQuote = (S, s) => nextStageQuote(tradeCtx(S, s));
const quoteFor = (S, s, act, i) => actQuote(tradeCtx(S, s), act, i);

// ================= Science and points =================
// Counts in the three fields -> the square of each, 7 for each full set (and `extra` more for a set, from a notable).
const signPts = (a, b, c, extra) => a * a + b * b + c * c + (7 + extra) * Math.min(a, b, c);
// Places wild signs (any field) and masks (a sign on a green card next door, each card once) where they score most.
function placeSigns(sig, wild, mask, avail, extra){
  const q = sig.quill, c = sig.compass, w = sig.wheel, n = wild + mask;
  let bv = -1, b = [0, 0, 0];
  for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) for (let k = 0; i + j + k <= n; k++){
    if (Math.max(0, i - avail.quill) + Math.max(0, j - avail.compass) + Math.max(0, k - avail.wheel) > wild) continue;
    const v = signPts(q + i, c + j, w + k, extra);
    if (v > bv){ bv = v; b = [i, j, k]; }
  }
  const best = {quill:q + b[0], compass:c + b[1], wheel:w + b[2]}, sets = Math.min(best.quill, best.compass, best.wheel);
  return {pts:bv - extra * sets, val:bv, best, add:{quill:b[0], compass:b[1], wheel:b[2]}, sets};
}
function signsNextDoor(S, s){
  const a = {quill:0, compass:0, wheel:0};
  for (const o of [left(S, s), right(S, s)]) for (const id of S.P[o].cards) if (CARDS[id].t === 'sci') a[CARDS[id].sci]++;
  return a;
}
const setBonus = p => { let n = 0; for (const o of sourcesOf(p)) if (o.ep && o.ep.k === 'set') n += o.ep.n; return n; };
// Science together with a copied guild, because the copy can be the one that gives a sign.
function sciAll(S, s){
  const p = S.P[s], f = factsOf(S, s), extra = setBonus(p), av = f.mask ? signsNextDoor(S, s) : {quill:0, compass:0, wheel:0};
  const base = placeSigns(f.sig, f.wild, f.mask, av, extra);
  let r = Object.assign({copy:null, copyPts:0}, base), top = -1;
  if (f.copyg) for (const o of [left(S, s), right(S, s)]) for (const id of S.P[o].cards){
    const c = CARDS[id]; if (c.t !== 'gld') continue;
    const z = c.wild ? placeSigns(f.sig, f.wild + c.wild, f.mask, av, extra) : base, cp = c.ep ? epPts(S, s, c.ep) : 0;
    if (z.val + cp > top){ top = z.val + cp; r = Object.assign({copy:{id, from:o}, copyPts:cp}, z); }
  }
  return r;
}
const sciScore = (S, s) => { const r = sciAll(S, s); return {pts:r.pts, best:r.best, add:r.add, sets:r.sets}; };
const copyOf = (S, s) => sciAll(S, s).copy;
const scoreKeys = S => ['mil', 'coin', 'won', 'civ', 'com', 'gld', 'sci'].concat(S.x & NOTABLES_ON ? ['ntb'] : [], S.x & ALLEYS_ON ? ['aly'] : [], S.x & WORKS_ON ? ['wrk'] : [], debtOn(S) ? ['debt'] : []);
function scoreOf(S, s){
  const p = S.P[s], f = factsOf(S, s), sc = {}, keys = scoreKeys(S), sci = sciAll(S, s);
  for (const k of keys) sc[k] = 0;
  const pts = o => (o.vp || 0) + (!o.ep ? 0 : o.ep.k === 'set' ? o.ep.n * sci.sets : epPts(S, s, o.ep));
  for (const v of p.war) if (v > 0 || !f.shrug) sc.mil += v;
  sc.coin = Math.floor(p.coins / (f.hoard ? 2 : 3));
  const sts = stagesOf(p); for (let k = 0; k < p.stages; k++) sc.won += pts(sts[k]);
  for (const id of p.cards){ const c = CARDS[id], k = c.t === 'raw' || c.t === 'man' ? null : c.t; if (k) sc[k] = (sc[k] || 0) + pts(c); }
  sc.gld += sci.copyPts; sc.sci += sci.pts;
  if (S.x & NOTABLES_ON) for (const id of p.ntb) sc.ntb += pts(CARDS[id]);
  if (S.x & WORKS_ON) for (const id of p.works) sc.wrk += pts(WORKS[id]);
  if (debtOn(S)) sc.debt = p.debt ? -p.debt : 0;
  let t = 0; for (const k of keys) t += sc[k];
  sc.total = t;
  return sc;
}

// ================= Setting up =================
const styleOf = (gid, s) => STYLES[fnv('style:' + gid + ':' + s) % STYLES.length];
function newGame(o){
  o = o || {};
  const n = Math.max(3, Math.min(7, o.n | 0 || 3)), seats = seatsOf(n), x = (o.x | 0) & 7, side = o.side === 's' || o.side === 'm' ? o.side : 'r';
  const R = {rng:E.seedOf(o.gid)}, wonders = shuffle(WONDER_IDS, R).slice(0, n), flips = seats.map(() => rand(R) < 0.5 ? 's' : 'm');
  const start = x & NOTABLES_ON ? 6 : 3, names = {}, bots = {}, style = {}, P = {}, hands = {}, picks = {};
  seats.forEach((s, i) => {
    const bot = !!(o.bots && o.bots[s]);
    if (bot){ bots[s] = 1; style[s] = styleOf(o.gid, s); }
    names[s] = (o.names && o.names[s]) || (bot ? BOT_NAMES[i] : 'Player ' + (i + 1));
    P[s] = {coins:start, board:'v_' + wonders[i].slice(2) + '_' + (side === 'r' ? flips[i] : side), stages:0, under:[], cards:[], tok:[], war:[], extraSh:0,
      hold:[], ntb:[], works:[], debt:0, truce:0, freed:0};
    hands[s] = []; picks[s] = null;
  });
  const S = {v:1, rules:2, x, side, id:o.gid, n, seats, names, bots, style, created:o.created || 0, start,
    age:0, round:0, rounds:0, extra:0, phase:'pick', then:null, inRound:[], hands, picks, P, board:[], box:[], discard:[], gone:[], pending:[],
    work:null, works:[], last:{}, wars:{}, log:[], fx:[], score:null, winner:null, mint:0, rng:R.rng};
  log(S, null, 'A grand table of ' + n + ' begins.');
  if (x & NOTABLES_ON){
    const deck = shuffle(NTB, S);
    seats.forEach((s, i) => { S.hands[s] = deck.slice(4 * i, 4 * i + 4); });
    S.phase = 'draft'; S.round = 1; S.inRound = seats.slice();
    log(S, null, 'Everyone looks at four notables, keeps one and passes the rest to the left.');
  } else startAge(S, 1);
  advance(S);
  return S;
}
function startAge(S, age){
  S.age = age; S.extra = 0; S.then = null;
  if (!(S.x & NOTABLES_ON)) return deal(S);
  S.phase = 'recruit'; S.round = 0; S.rounds = 0; S.inRound = S.seats.slice();
  for (const s of S.seats){ S.hands[s] = []; S.picks[s] = null; }
  S.fx.push({k:'recruit', age});
}
function deckFor(S, age){
  let ids = [];
  for (const id of CK) if (CARDS[id].a === age && COPIES[id]) for (const th of COPIES[id]) if (th <= S.n) ids.push(id);
  if (age === 3) ids = ids.concat(shuffle(GUILDS, S).slice(0, S.n + 2));
  if (S.x & ALLEYS_ON) ids = ids.concat(shuffle(ALLEY[age], S).slice(0, S.n));
  return shuffle(ids, S);
}
function deal(S){
  const age = S.age, deck = deckFor(S, age), h = S.x & ALLEYS_ON ? 8 : 7;
  S.round = 1; S.rounds = h - 1; S.extra = 0; S.then = null;
  S.seats.forEach((s, i) => { S.hands[s] = deck.slice(h * i, h * i + h); S.picks[s] = null; });
  S.inRound = S.seats.slice(); S.phase = 'pick';
  log(S, null, 'Age ' + ROMAN[age] + ' begins. Hands pass to the ' + (age === 2 ? 'right' : 'left') + '.');
  S.fx.push({k:'age', age});
  if (S.x & WORKS_ON){
    const ids = Object.keys(WORKS).filter(id => WORKS[id].a === age), id = ids[Math.floor(rand(S) * ids.length)];
    S.work = {id, age, cost:WORKS[id].cost, need:Math.max(2, Math.ceil(S.n / 2)), join:[]};
    log(S, null, 'The Great Work of this age is the ' + WORKS[id].n + '. ' + S.work.need + ' players must join it.');
    S.fx.push({k:'work', id, age});
  }
}

// ================= Whose move, and which =================
const CHOOSING = {draft:1, recruit:1, pick:1};
function waiting(S){
  if (CHOOSING[S.phase]) return S.inRound.filter(s => !S.picks[s]);
  return S.phase === 'pending' && S.pending.length ? [S.pending[0].who] : [];
}
const open = S => S.phase === 'pending' && S.pending.length > 0;
function pendingOpts(S, pd){
  const me = S.P[pd.who], out = [];
  if (pd.k === 'debt') for (let k = Math.min(pd.n, me.coins); k >= 0; k--) out.push(k);
  if (pd.k === 'maus') for (const c of S.discard) if (me.cards.indexOf(c) < 0 && out.indexOf(c) < 0) out.push(c);
  if (pd.k === 'swap'){
    const maker = c => CARDS[c].t === 'raw' || CARDS[c].t === 'man';
    for (const from of ['L', 'R']){
      const they = S.P[from === 'L' ? left(S, pd.who) : right(S, pd.who)];
      for (const give of me.cards) if (maker(give) && they.cards.indexOf(give) < 0) for (const take of they.cards) if (maker(take) && me.cards.indexOf(take) < 0) out.push({give, take, from});
    }
  }
  return out;
}
function legal(S, s){
  if (waiting(S).indexOf(s) < 0) return [];
  const out = [];
  if (S.phase === 'draft') return S.hands[s].map((id, i) => ({type:'pick', i, act:'c', q:gratis()}));
  if (CHOOSING[S.phase]){
    const x = tradeCtx(S, s), sq = nextStageQuote(x), rec = S.phase === 'recruit', zone = rec ? x.p.hold : S.hands[s];
    zone.forEach((id, i) => { for (const act of rec ? ['h', 'u', 'v'] : ['b', 'f', 'w', 'j', 's']){ const q = actQuote(x, act, i, sq); if (q.ok) out.push({type:'pick', i, act, q}); } });
    return out;
  }
  const pd = S.pending[0], opts = pendingOpts(S, pd);
  if (pd.k === 'debt') return opts.map(pay => ({type:'debt', pay}));
  if (pd.k === 'maus') return opts.length ? opts.map(c => ({type:'maus', c})) : [{type:'skip'}];
  return opts.map(o => Object.assign({type:'swap'}, o)).concat([{type:'skip'}]);
}

// ================= Making a move =================
const WHY_TXT = {owned:'You already own that card', coins:'Not enough coins', resources:'Not enough resources', done:'All stages are built', nowork:'There is no Great Work to join',
  joined:'You already joined this Work', nofree:'You have no free build', used:'You already used your free build in this age', needless:'That card is free anyway', none:'No such card'};
const ACTS = {draft:'c', recruit:'huv', pick:'bfwjs'};
const swapIdx = (S, pd, m) => pendingOpts(S, pd).findIndex(o => o.give === m.give && o.take === m.take && o.from === m.from);
function validate(S, s, m){
  if (S.phase === 'over') throw new Error('The game is over');
  if (S.seats.indexOf(s) < 0) throw new Error('No such seat');
  if (!m || typeof m !== 'object') throw new Error('Bad move');
  if (CHOOSING[S.phase]){
    if (S.inRound.indexOf(s) < 0) throw new Error('Not playing this round');
    if (S.picks[s]) throw new Error('Already chose this round');
    if (m.type !== 'pick') throw new Error('Choose a card first');
    if (typeof m.act !== 'string' || m.act.length !== 1 || ACTS[S.phase].indexOf(m.act) < 0) throw new Error('Bad action');
    if (!(m.i >= 0 && m.i === (m.i | 0))) throw new Error('No such card');
    const q = quoteFor(S, s, m.act, m.i);
    if (!q.ok) throw new Error(WHY_TXT[q.why] || 'Not possible');
    return;
  }
  const pd = S.pending[0];
  if (!pd || pd.who !== s) throw new Error('Not your turn');
  if (m.type === 'skip'){ if (pd.k === 'debt' || (pd.k === 'maus' && pendingOpts(S, pd).length)) throw new Error('You must choose'); return; }
  if (m.type !== pd.k) throw new Error('Not the choice you were asked for');
  if (pd.k === 'debt'){ if (!(m.pay >= 0 && m.pay === (m.pay | 0) && m.pay <= Math.min(pd.n, S.P[s].coins))) throw new Error('You can’t pay that'); }
  else if (pd.k === 'maus'){ if (pendingOpts(S, pd).indexOf(m.c) < 0) throw new Error('Pick a card from the discard pile'); }
  else if (swapIdx(S, pd, m) < 0) throw new Error('These two cards can’t be swapped');
}
function step(S, s, m){ // changes S; checks before any change
  validate(S, s, m);
  S.v++; S.fx = [];
  doMove(S, s, m);
  advance(S);
  return S;
}
const apply = (S0, s, m) => step(clone(S0), s, m);
function doMove(S, s, m){
  if (CHOOSING[S.phase]){ S.picks[s] = {i:m.i, act:m.act}; return; }
  const pd = S.pending.shift(), p = S.P[s];
  if (pd.k === 'debt') return settle(S, pd, m.pay);
  if (m.type === 'skip'){ log(S, s, pd.k === 'swap' ? 'swaps nothing.' : 'has nothing to build.'); return; }
  if (pd.k === 'swap'){
    const o = m.from === 'L' ? left(S, s) : right(S, s), q = S.P[o];
    p.cards[p.cards.indexOf(m.give)] = m.take; q.cards[q.cards.indexOf(m.take)] = m.give;
    log(S, s, 'gives ' + CARDS[m.give].n + ' to ' + nm(S, o) + ' and takes ' + CARDS[m.take].n + '.');
    S.fx.push({k:'swap', who:s, from:o, give:m.give, take:m.take});
    return;
  }
  const f = factsOf(S, s), Q = newQ();
  S.discard.splice(S.discard.indexOf(m.c), 1); p.cards.push(m.c);
  log(S, s, 'builds ' + CARDS[m.c].n + ' from the discard pile for free.');
  S.fx.push({k:'maus', who:s, c:m.c});
  cardIn(S, s, m.c, false, f, Q);
  queue(S, Q);
}
function settle(S, pd, pay){ // coins asked by others: pay, and take a debt token for each coin not paid
  const s = pd.who, p = S.P[s], owe = pd.n - pay;
  const paid = -bank(S, s, -pay, 'levy');
  if (owe){ p.debt += owe; S.fx.push({k:'debt', who:s, n:owe}); }
  log(S, s, (paid ? 'pays ' + coinsTxt(paid) : 'pays nothing') + (owe ? ' and takes ' + plural(owe, 'debt token') : '') + '.');
  const w = S.works[S.works.length - 1];
  if (w && !w.done && pd.from[0].src === w.id && S.then === 'age') w.pay[s] = {coins:paid, debt:owe};
  else if (S.last[s]){ S.last[s].got -= paid; if (owe) S.last[s].debt = (S.last[s].debt || 0) + owe; }
  else S.last[s] = Object.assign({act:null, c:null, paid:0, toL:0, toR:0, got:-paid}, owe ? {debt:owe} : {});
}

// ================= The flow =================
function advance(S){
  for (let guard = 0; guard < 5000; guard++){
    if (S.phase === 'over') return;
    if (CHOOSING[S.phase]){
      for (const s of S.inRound) if (S.bots[s] && !S.picks[s]){ const m = botMove(S, s); validate(S, s, m); doMove(S, s, m); }
      if (!S.inRound.every(s => S.picks[s])) return;
      if (S.phase === 'draft') resolveDraft(S); else resolveChoices(S);
      continue;
    }
    const pd = S.pending[0];
    if (!pd){ after(S); continue; }
    if (pd.k === 'debt' ? !S.P[pd.who].coins : !pendingOpts(S, pd).length){ // nothing to choose
      if (pd.k === 'debt') settle(S, S.pending.shift(), 0); else S.pending.shift();
      continue;
    }
    if (!S.bots[pd.who]) return;
    const m = botMove(S, pd.who); validate(S, pd.who, m); doMove(S, pd.who, m);
  }
  throw new Error('Engine loop guard');
}
function resolveDraft(S){
  const nh = {};
  for (const s of S.seats){ S.P[s].hold.push(S.hands[s].splice(S.picks[s].i, 1)[0]); S.picks[s] = null; }
  for (const s of S.seats) nh[left(S, s)] = S.hands[s];
  S.hands = {}; for (const s of S.seats) S.hands[s] = nh[s];
  S.fx.push({k:'draft', round:S.round});
  if (S.round < 3){ S.round++; return; }
  for (const s of S.seats){ S.P[s].hold.push(S.hands[s][0]); S.hands[s] = []; } // the last one comes by itself
  startAge(S, 1);
}
const newQ = () => ({levy:[], maus:[], swap:[]});
// What something does the moment it is there. f = the player's facts before it arrived.
function now(S, s, o, src, why, Q){
  const p = S.P[s];
  if (o.coins) bank(S, s, o.coins, why);
  if (o.per) bank(S, s, o.per.n * countOf(S, s, o.per), why);
  if (o.owe){ p.debt += o.owe; S.fx.push({k:'debt', who:s, n:o.owe}); }
  if (o.envoy){ p.truce = 1; S.fx.push({k:'envoy', who:s}); }
  if (o.levy) Q.levy.push({by:s, src, v:o.levy});
  if (o.maus) Q.maus.push(s);
  if (o.swap) Q.swap.push(s);
}
function cardIn(S, s, id, chain, f, Q){ // the card is already in the city
  const c = CARDS[id];
  now(S, s, c, id, c.t === 'ntb' ? 'hire' : 'card', Q);
  if (f.on[c.t]) bank(S, s, f.on[c.t], 'on');
  if (chain && f.on.chain) bank(S, s, f.on.chain, 'on');
}
function queue(S, Q){ // losses first, then the discard pile, then swaps, each in seat order
  const due = {};
  for (const l of Q.levy){
    const them = l.v.who === 'nb' ? [left(S, l.by), right(S, l.by)] : S.seats.filter(s => s !== l.by), hit = [];
    for (const o of S.seats) if (them.indexOf(o) >= 0){
      const n = l.v.n * (l.v.per ? count1(S, o, l.v.per) : 1); if (!n) continue;
      hit.push(o); (due[o] = due[o] || []).push({src:l.src, by:l.by, n});
    }
    if (hit.length) S.fx.push({k:'levy', who:l.by, src:l.src, from:hit});
  }
  for (const s of S.seats) if (due[s]){
    const n = due[s].reduce((a, d) => a + d.n, 0);
    if (debtOn(S)) S.pending.push({k:'debt', who:s, n, from:due[s]});
    else { const d = -bank(S, s, -n, 'levy'); if (d) log(S, s, 'loses ' + coinsTxt(d) + ' to ' + listTxt(due[s].map(q => nm(S, q.by)), 'and') + '.'); }
  }
  for (const k of ['maus', 'swap']) for (const s of S.seats) for (const o of Q[k]) if (o === s) S.pending.push({k, who:s});
}
function resolveChoices(S){ // everyone has chosen: a round, or the hiring before an age
  const rec = S.phase === 'recruit', seats = S.inRound, A = {}, F = {}, Q = newQ();
  for (const s of S.seats) F[s] = factsOf(S, s); // everything below looks at the cities as they were when the choices were made
  for (const s of seats){
    const pk = S.picks[s], q = quoteFor(S, s, pk.act, pk.i);
    if (!q.ok) throw new Error('Choice became illegal: ' + s); // can't happen: nothing changes while people choose
    A[s] = {act:pk.act, i:pk.i, c:(rec ? S.P[s].hold : S.hands[s])[pk.i], q};
  }
  const owed = {}, units = {}, base = {};
  for (const s of S.seats){ owed[s] = 0; units[s] = 0; }
  S.last = {};
  S.fx.push(rec ? {k:'hires', age:S.age} : {k:'round', age:S.age, round:S.round});
  // 1. take the cards, pay the bank and the neighbours
  for (const s of seats){
    const a = A[s], p = S.P[s], q = a.q, L = left(S, s), R = right(S, s);
    (rec ? p.hold : S.hands[s]).splice(a.i, 1);
    const r = S.last[s] = {act:a.act, c:a.c, paid:q.total, toL:q.toL, toR:q.toR, got:0};
    if (q.chain) r.chain = 1;
    if (q.free) r.free = 1;
    if (q.cc) bank(S, s, -q.cc, a.act === 'j' ? 'work' : 'cost');
    if (q.trade){
      p.coins -= q.trade; S.fx.push({k:'coins', who:s, d:-q.trade, why:'trade'});
      if (q.toL){ owed[L] += q.toL; S.fx.push({k:'trade', from:s, to:L, n:q.toL}); }
      if (q.toR){ owed[R] += q.toR; S.fx.push({k:'trade', from:s, to:R, n:q.toR}); }
      for (const k in q.buy.L) units[L] += q.buy.L[k];
      for (const k in q.buy.R) units[R] += q.buy.R[k];
    }
  }
  for (const s of S.seats) base[s] = S.P[s].coins;
  // 2. everything built goes into the cities, then its effects in seat order
  for (const s of seats){
    const a = A[s], p = S.P[s], sts = stagesOf(p);
    if (a.act === 'b' || a.act === 'f') p.cards.push(a.c);
    else if (a.act === 'h') p.ntb.push(a.c);
    else if (a.act === 'w' || a.act === 'u' || a.act === 'j'){
      const sg = a.q.nostage ? null : sts[p.stages];
      if (sg){ a.sg = sg; p.stages++; S.last[s].st = p.stages; }
      if (sg && sg.both && p.cards.indexOf(a.c) < 0){ a.both = 1; S.last[s].both = 1; (rec ? p.ntb : p.cards).push(a.c); } else p.under.push(a.c);
      if (a.act === 'j'){ S.work.join.push(s); S.last[s].join = S.work.id; }
    }
  }
  const forTxt = n => n ? ' for ' + coinsTxt(n) : '';
  for (const s of seats){
    const a = A[s], p = S.P[s], f = F[s];
    if (a.act === 'b' || a.act === 'f' || a.act === 'h'){
      log(S, s, (a.act === 'h' ? 'hires ' : 'builds ') + CARDS[a.c].n + (a.q.chain ? ' for free (chain)' : a.q.free ? ' with a free build' : forTxt(a.q.total)) + '.');
      S.fx.push(a.act === 'h' ? {k:'hire', who:s, c:a.c} : Object.assign({k:'build', who:s, c:a.c, chain:!!a.q.chain}, a.q.free ? {free:1} : {}));
      if (a.q.free) p.freed = S.age;
      cardIn(S, s, a.c, !!a.q.chain, f, Q);
    } else if (a.act !== 's' && a.act !== 'v'){
      const w = a.act === 'j' ? S.work : null;
      if (a.sg){
        log(S, s, 'builds stage ' + p.stages + ' of ' + wonderName(p) + (w ? ' and joins the ' + WORKS[w.id].n : '') + forTxt(a.q.total) + '.');
        S.fx.push({k:'stage', who:s, st:p.stages, c:a.c});
        now(S, s, a.sg, p.board, 'stage', Q);
        if (f.on.stage) bank(S, s, f.on.stage, 'on');
        if (a.both){
          log(S, s, 'also puts ' + CARDS[a.c].n + ' to work for free.');
          S.fx.push(rec ? {k:'hire', who:s, c:a.c, both:1} : {k:'build', who:s, c:a.c, chain:false, both:1});
          cardIn(S, s, a.c, false, f, Q);
        }
      } else log(S, s, 'joins the ' + WORKS[w.id].n + forTxt(a.q.total) + '.');
      if (w) S.fx.push({k:'join', who:s, id:w.id, n:w.cost});
    }
  }
  // 3. the coins for traded goods reach the sellers
  for (const s of S.seats){
    if (owed[s]){ S.P[s].coins += owed[s]; S.fx.push({k:'coins', who:s, d:owed[s], why:'trade'}); }
    if (units[s] && F[s].toll) bank(S, s, units[s] * F[s].toll, 'toll');
  }
  // 4. sales
  for (const s of seats) if (A[s].act === 's' || A[s].act === 'v'){
    const n = 3 + F[s].sell, c = A[s].c;
    if (rec) S.gone.push(c); else S.discard.push(c);
    bank(S, s, n, 'sell');
    log(S, s, rec ? 'lets a notable go for ' + coinsTxt(n) + '.' : 'sells ' + CARDS[c].n + ' for ' + coinsTxt(n) + '.');
    S.fx.push({k:rec ? 'letgo' : 'sell', who:s, c, n});
  }
  // the last normal round: what is left in the hands goes to the discard pile, unless its owner plays it
  if (!rec && !S.extra && S.round === S.rounds) for (const s of S.seats) if (S.hands[s].length && !hasPow(S, s, 'last')){
    const c = S.hands[s].pop(); S.discard.push(c); S.last[s].toss = c; S.fx.push({k:'toss', who:s, c});
  }
  // 5. what others lose, then choices from the discard pile and swaps
  for (const s of S.seats) S.picks[s] = null;
  S.pending = []; S.phase = 'pending'; S.then = rec ? 'deal' : 'round';
  queue(S, Q);
  for (const s of S.seats){
    const got = S.P[s].coins - base[s];
    if (S.last[s]) S.last[s].got = got; else if (got) S.last[s] = {act:null, c:null, paid:0, toL:0, toR:0, got};
  }
}
function after(S){ // no choice is left open
  const t = S.then; S.then = null;
  if (t === 'deal') return deal(S);
  if (t === 'age') return S.age < 3 ? startAge(S, S.age + 1) : finish(S);
  if (!S.extra && S.round < S.rounds){
    const nh = {};
    for (const s of S.seats) nh[S.age === 2 ? right(S, s) : left(S, s)] = S.hands[s];
    S.hands = {}; for (const s of S.seats) S.hands[s] = nh[s];
    S.round++; S.inRound = S.seats.slice(); S.phase = 'pick';
    S.fx.push({k:'pass', dir:S.age === 2 ? 'R' : 'L'});
    return;
  }
  if (!S.extra){
    const g = S.seats.filter(s => S.hands[s].length && hasPow(S, s, 'last'));
    if (g.length){
      S.extra = 1; S.round++; S.inRound = g; S.phase = 'pick';
      g.forEach(s => log(S, s, 'plays one more card (' + wonderName(S.P[s]) + ').'));
      return;
    }
  }
  endAge(S);
}
function endAge(S){
  const age = S.age, pts = WAR_PTS[age], sh = {}, res = {}, inn = S.seats.filter(s => !S.P[s].truce), F = {};
  for (const s of S.seats){ F[s] = factsOf(S, s); sh[s] = F[s].sh; }
  for (const s of S.seats){
    const r = res[s] = {age, sh:sh[s], L:0, R:0, oL:null, oR:null, out:0}, i = inn.indexOf(s);
    if (i < 0){ r.out = 1; continue; }
    if (inn.length < 2) continue;
    r.oL = inn[(i + 1) % inn.length]; r.oR = inn[(i - 1 + inn.length) % inn.length];
    for (const k of ['L', 'R']){ const o = r[k === 'L' ? 'oL' : 'oR'], v = sh[s] > sh[o] ? pts : sh[s] < sh[o] ? -1 : 0; r[k] = v; }
  }
  S.wars = res; S.inRound = [];
  S.fx.push({k:'war', age, res});
  log(S, null, 'Age ' + ROMAN[age] + ' ends: the armies compare shields.');
  for (const s of S.seats){
    const r = res[s], p = S.P[s]; p.truce = 0;
    if (r.out){ log(S, s, 'sits out the war.'); continue; }
    let wins = 0; for (const v of [r.L, r.R]) if (v){ p.war.push(v); if (v > 0) wins++; }
    if (r.L || r.R){ const n = r.L + r.R; log(S, s, n ? (n > 0 ? 'gains ' : 'loses ') + plural(Math.abs(n), 'military point') + '.' : 'wins one battle and loses one.'); }
    if (wins && F[s].on.win) bank(S, s, wins * F[s].on.win, 'on');
  }
  S.pending = []; S.phase = 'pending'; S.then = 'age';
  if (S.work) endWork(S);
}
function endWork(S){
  const w = S.work, k = WORKS[w.id], done = w.join.length >= w.need, rec = {id:w.id, age:w.age, cost:w.cost, need:w.need, join:S.seats.filter(s => w.join.indexOf(s) >= 0), done, pay:{}};
  S.work = null; S.works.push(rec);
  S.fx.push({k:'workend', id:w.id, age:w.age, done, join:rec.join});
  log(S, null, 'The ' + k.n + (done ? ' is finished.' : ' fails: ' + plural(w.join.length, 'player') + ' joined, ' + w.need + ' were needed.'));
  if (done){ for (const s of rec.join){ S.P[s].works.push(w.id); now(S, s, k, w.id, 'work', newQ()); } return; }
  for (const s of rec.join) bank(S, s, w.cost, 'refund');
  for (const s of S.seats) if (rec.join.indexOf(s) < 0){
    if (k.pen.coins){ S.pending.push({k:'debt', who:s, n:k.pen.coins, from:[{src:w.id, by:null, n:k.pen.coins}]}); continue; }
    S.P[s].debt += k.pen.debt; rec.pay[s] = {coins:0, debt:k.pen.debt}; S.fx.push({k:'debt', who:s, n:k.pen.debt});
    log(S, s, 'takes ' + plural(k.pen.debt, 'debt token') + '.');
  }
}
function finish(S){
  const score = {};
  for (const s of S.seats) score[s] = scoreOf(S, s);
  let best = -1e9; for (const s of S.seats) best = Math.max(best, score[s].total);
  let top = S.seats.filter(s => score[s].total === best);
  if (top.length > 1){ let rich = -1; for (const s of top) rich = Math.max(rich, S.P[s].coins); top = top.filter(s => S.P[s].coins === rich); }
  S.score = score; S.winner = {who:top, how:'points'};
  S.phase = 'over'; S.inRound = []; S.pending = []; S.then = null;
  S.fx.push({k:'over', winner:S.winner});
  log(S, null, top.length > 1 ? top.map(s => nm(S, s)).join(' and ') + ' share the win with ' + best + ' points.' : nm(S, top[0]) + ' wins with ' + best + ' points.');
}

// ================= Move codes and replay =================
function encode(S, s, m){
  switch (m.type){
    case 'pick': return m.act + b36(m.i);
    case 'debt': return 'd' + b36(m.pay);
    case 'maus': return 'm' + b36(CK.indexOf(m.c), 2);
    case 'swap': return 'x' + b36(swapIdx(S, S.pending[0], m), 2);
    case 'skip': return 'k';
  }
  throw new Error('Unencodable move');
}
function decode(S, s, code){
  code = String(code || ''); const k = code[0], r = code.slice(1), n = parseInt(r, 36);
  if (code === 'k') return {type:'skip'};
  if (/^[0-9a-z]{1,2}$/.test(r)){
    if ('cbfwjshuv'.indexOf(k) >= 0 && /^[0-7]$/.test(r)) return {type:'pick', i:n, act:k};
    if (k === 'd' && b36(n) === r) return {type:'debt', pay:n};
    if (k === 'm' && r.length === 2 && CK[n]) return {type:'maus', c:CK[n]};
    if (k === 'x' && r.length === 2 && S.pending[0] && S.pending[0].k === 'swap'){ const o = pendingOpts(S, S.pending[0])[n]; if (o) return Object.assign({type:'swap'}, o); }
  }
  throw new Error('Unknown move code ' + code);
}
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
// What two devices compare. Unresolved choices (S.picks), v, log, fx, names, style and the recaps are left out.
function canon(S){
  return JSON.stringify([2, S.x, S.side, S.n, S.seats, S.bots, S.age, S.round, S.rounds, S.extra, S.phase, S.then, S.inRound, S.hands, S.P,
    S.discard, S.gone, S.pending, S.work, S.works, S.rng, S.winner]);
}
const check = S => (fnv(canon(S)) % 36).toString(36);
const stateHash = S => b36(fnv(canon(S)) % 1679616, 4).toUpperCase();

// ================= Computer players =================
// Every option is valued in points from what is open to everybody plus the player's own hand and notables. No randomness: ties go to the
// first option. The same function gives a person their hint ('coach' weights). It never looks at S.picks, other hands or other holds.
const BASE_W = {stage:1.05, civ:1.03, sci:0.82, mil:1.3, com:1.3, prod:1.05, gld:1.03};
const LEAN = {builder:{stage:1.15, civ:1.12, gld:1.05}, science:{sci:1.22}, military:{mil:1.3}, trader:{com:1.25, prod:1.05, gld:1.05}, coach:{}};
// With Notables or Back Alleys there are more ways to score, and a leaning that ignores them loses to everybody who takes what comes. There the
// leanings are followed only in part (MILD).
const MILD = {builder:0.5, science:0.75, military:0.35, trader:0.5, coach:1}, STYLE_W = {}, MILD_W = {};
for (const k in LEAN){ STYLE_W[k] = {}; MILD_W[k] = {}; for (const w in BASE_W){ const l = LEAN[k][w] || 1; STYLE_W[k][w] = BASE_W[w] * l; MILD_W[k][w] = BASE_W[w] * (1 + (l - 1) * MILD[k]); } }
const T = { // values in points; index = age
  coin:[0.5, 0.6, 0.48, 0.34], prod:[0, 3.1, 1.75, 0.15],
  raw:[1.5, 0.95, 0.5, 0.2], man:[1.25, 0.4, 0.1, 0.05], need:0.3,
  sciNext:[0, 3.2, 2.6, 0.3], sciGrow:0.6, milCarry:0.8, milLate:0.75, chain:1.0, less:0.95, wait:0.93, far:0.7, deny:0.12, sciX:1.25, 
  save:{civ:1, mil:0.5, sci:1.65, com:0.4, gld:1.7, stage:0.5}, noRaw:6, noGood:6.5, warSd:2.8, odd:[0, 0.8, 1, 1.1], warRec:[0, 1.25, 0.7, 0.6], lone:0.85, onx:1.12, onWin:0.85, signs:[0, 0.7, -0.2, 0.8], shrug:1.3, broke:[0, 1.45, 0.6, 0.2], tuck:-1.3, sale3:0.5, open:{sci:2.3, set:3, ep:1.2, other:0.8}, // the last line is for notables only
};
// what a city has at the end of a game on average, to look ahead
const USUAL = {raw:2.9, man:1.7, civ:4.2, com:2.6, mil:3.2, sci:3.6, gld:1, aly:2.6, stage:2.7, win:2.6, loss:2.4, coin:9, hue:6, set:0.8, rmg:5.4};
const LESS_W = {stage:0.9, civ:0.5, mil:0.65, sci:1.4, gld:1}; // from playing the same games with and without each discount: green cards cost what is hardest to get
const FADES = {raw:1, man:1, rmg:1}; // nearly all of these come in the first two ages
// What a player adds in Ages I, II and III on average, counted in games of computer players
const ADDS = {raw:[1.95, 0.6, 0], man:[0.9, 0.3, 0], civ:[0.5, 0.8, 1.4], com:[0.6, 1.1, 1], mil:[0.85, 1.1, 1.05], sci:[0.7, 0.9, 0.8], gld:[0, 0, 1.05], aly:[0.55, 0.6, 0.75],
  stage:[0.6, 1.55, 0.5], win:[0.7, 0.8, 0.9], loss:[0.7, 0.8, 0.9], chain:[0, 1.3, 1.35], rmg:[2.85, 0.9, 1.05], hue:[3.5, 1.5, 1], set:[0.3, 0.25, 0.2]};
// How many cards of a kind that player still pays for with resources (not through a chain), and how many makers of each resource are still to come
const PAID = {civ:[0.4, 0.55, 1.15], mil:[0.8, 0.65, 0.7], sci:[0.7, 0.5, 0.5], com:[0.1, 0.8, 0.7], gld:[0, 0, 1.1], stage:[0.6, 1.55, 0.5]}, GROW_RAW = [0.5, 0.25, 0], GROW_MAN = [0.3, 0.15, 0];

function ctxOf(S, s){
  const x = tradeCtx(S, s), p = x.p, age = Math.max(1, S.age), rounds = S.rounds || (S.x & ALLEYS_ON ? 7 : 6), rd = S.phase === 'pick' || S.phase === 'pending' ? S.round : 0;
  x.age = age; x.rounds = rounds; x.togo = Math.max(0, rounds - rd); // rounds of this age still to come after this one
  x.rest = Math.min(1, (3 - age + x.togo / rounds) / 3);            // share of the game still to come
  x.Wt = (S.x & (NOTABLES_ON | ALLEYS_ON) ? MILD_W : STYLE_W)[S.bots[s] ? S.style[s] || 'builder' : 'coach']; x.sciW = x.Wt.sci * (S.x & (NOTABLES_ON | ALLEYS_ON) ? T.sciX : 1); // more signs about with add-ons
  let cv = T.coin[age];
  if (p.coins < 4 && age < 3) cv += 0.12;
  if (p.coins > 13 && age < 3) cv -= 0.12;
  if (x.f.hoard) cv = Math.max(cv, 0.5);
  x.cv = cv;
  const sts = stagesOf(p), has = {};
  x.stageNeed = {W:0, C:0, S:0, I:0, G:0, P:0, L:0};
  for (let k = p.stages; k < sts.length; k++){ const m = {}; for (const r of sts[k].cr) m[r] = (m[r] || 0) + 1; for (const r in m) x.stageNeed[r] = Math.max(x.stageNeed[r], m[r]); }
  for (const r of RES) has[r] = x.f.own[r];
  for (const m of x.f.either.concat(x.f.flex)) for (const r of m) has[r] += 1 / m.length;
  x.has = has;
  x.near = signsNextDoor(S, s);
  x.sci0 = placeSigns(x.f.sig, x.f.wild, x.f.mask, x.near, setBonus(p));
  x.signs = x.f.sig.quill + x.f.sig.compass + x.f.sig.wheel + x.f.wild + x.f.mask;
  x.ahead = {}; x.now = age; x.part = S.phase === 'pick' || S.phase === 'pending' ? x.togo / rounds : 1; x.hire = {}; x.at = {}; x.rec = S.phase === 'draft' || S.phase === 'recruit';
  return x;
}
function unitVal(x, r, extra){
  const have = x.has[r] + extra, good = r === 'G' || r === 'P' || r === 'L', k = have < 0.45 ? 0 : have < 1.45 ? 1 : have < 2.45 ? 2 : 3;
  let w = (good ? T.man : T.raw)[k];
  const sold = x.l.own[r] + x.r.own[r];
  if (!sold) w *= 1.25; else if (x.f.fix.L.indexOf(r) >= 0 || x.f.fix.R.indexOf(r) >= 0) w *= 0.8;
  if (x.stageNeed[r] > have) w += T.need;
  return T.prod[x.age] * w;
}
function prodVal(x, pr){ let v = 0; const e = {}; for (const r of pr){ v += unitVal(x, r, e[r] || 0); e[r] = (e[r] || 0) + 1; } return v; }
function chooseVal(x, f, mine){ let b = 0, m = 0; for (const r of f){ const v = unitVal(x, r, 0); b = Math.max(b, v); m += v / f.length; } return (mine ? 0.9 : 0.85) * b + 0.25 * m + (f.length > 2 ? 0.2 * T.prod[x.age] / 2.5 : 0); }
function fixVal(x, fix){
  let v = 0;
  for (const side of ['L', 'R']) for (const r of new Set(fix[side] || '')){
    if (x.f.fix[side].indexOf(r) >= 0) continue;
    const n = (side === 'L' ? x.l : x.r), sells = n.own[r] + n.either.filter(e => e.indexOf(r) >= 0).length * 0.5, own = x.has[r];
    v += [0, 0.5, 0.32, 0.05][x.age] * (own >= 2 ? 0.4 : 1) * (sells >= 1 ? 1.25 : sells ? 0.9 : 0.55);
  }
  return v;
}
function milVal(x, add){
  if (!add) return 0;
  const S = x.S, carry = add * T.milCarry * (3 - x.age);
  if (x.p.truce) return carry;
  const pts = WAR_PTS[x.age] + (x.f.on.win || 0) * x.cv, o = d => d > 0 ? pts : d < 0 ? (x.f.shrug ? 0 : -1) : 0, me = x.f.sh;
  let v = 0;
  for (const f of [x.l, x.r]){
    v += o(me + add - f.sh) - o(me - f.sh);
    if (me + add < f.sh) v += 0.25 * add * Math.min(1, x.togo / 3); // closing a gap
    else if (me > f.sh) v += 0.12 * add * Math.min(1, x.togo / 3);  // a safer lead
  }
  return v * (x.togo <= 1 ? 1 : T.milLate + 0.25 * (1 - x.togo / x.rounds)) + carry;
}
function warNow(x){ // what the war of this age would bring right now
  const pts = WAR_PTS[x.age], o = d => d > 0 ? pts : d < 0 ? (x.f.shrug ? 0 : -1) : 0;
  return o(x.f.sh - x.l.sh) + o(x.f.sh - x.r.sh);
}
function signVal(x, sig, wild, mask){
  const g = Object.assign({}, x.f.sig); if (sig) g[sig]++;
  const av = mask && x.age < 3 ? {quill:x.near.quill + 1, compass:x.near.compass + 1, wheel:x.near.wheel + 1} : x.near;
  const r = placeSigns(g, x.f.wild + (wild || 0), x.f.mask + (mask || 0), av, setBonus(x.p));
  return r.val - x.sci0.val + T.sciNext[x.age] * (0.55 + 0.45 * x.togo / x.rounds) + T.sciGrow * (x.age < 3 ? 1 : 0.15) * Math.min(5, x.signs) * x.rest * 1.5 + (x.rec ? T.signs[x.age] : 0);
}
function still(x, k, s, late){ // how many of k a player will probably add from now on (`late`: only from the start of age x.age on). Who has many already goes on collecting
  const u = ADDS[k], now = x.now; let n = 0, had = 0;
  for (let a = 1; a <= 3; a++) if (a < now) had += u[a - 1]; else if (a === now){ n += late && x.age > now ? 0 : u[a - 1] * x.part; had += u[a - 1] * (1 - x.part); } else if (!late || a >= x.age) n += u[a - 1];
  if (k === 'stage' || k === 'chain') return n;
  const have = k === 'set' ? 0 : count1(x.S, s, k); return n * Math.max(0.6, Math.min(1.6, (have + 1.5) / (had + 1.5)));
}
function aheadLong(x, k, seats){ // the same for the choice of notables, from what players add age by age
  let n = 0;
  for (const s of seats){
    if (k === 'coin'){ const have = x.S.P[s].coins, end = x.S.x & ALLEYS_ON ? 10 : x.S.x & NOTABLES_ON ? 14 : 11; n += have + (end - have) * x.rest; }
    else if (k === 'set') n += (s === x.s ? x.sci0.sets : 0) + still(x, k, s) * (s === x.s ? Math.min(3, 0.5 + x.signs / 2) : 1);
    else if (k === 'hue') n += Math.min(6 + (x.S.x & ALLEYS_ON ? 1 : 0), count1(x.S, s, k) + still(x, k, s));
    else if (k === 'stage') n += Math.min(stagesOf(x.S.P[s]).length, count1(x.S, s, k) + still(x, k, s));
    else if (k === 'win' && s === x.s){ n += count1(x.S, s, k); for (let a = x.now; a <= 3; a++) n += odds(x, a, 0)[0]; }
    else n += count1(x.S, s, k) + still(x, k, s);
  }
  return n;
}
function ahead(x, k, who){ // how many of k there will probably be at the end
  const key = k + (who || 'me'); if (x.ahead[key] !== undefined) return x.ahead[key];
  const seats = who === 'nb' ? [x.L, x.R] : who === 'all' ? [x.s, x.L, x.R] : [x.s];
  if (x.rec) return x.ahead[key] = aheadLong(x, k, seats);
  let n = 0;
  for (const s of seats){
    const have = k === 'set' ? (s === x.s ? x.sci0.sets : 0) : count1(x.S, s, k), rest = FADES[k] ? Math.max(0, x.rest - 1 / 3) * 1.5 : k === 'gld' ? Math.min(1, x.rest * 3) : x.rest;
    if (k === 'coin') n += have + (USUAL.coin - have) * x.rest;
    else if (k === 'hue') n += Math.max(have, have + (USUAL.hue - have) * x.rest);
    else if (k === 'stage') n += Math.min(stagesOf(x.S.P[s]).length, have + USUAL.stage * rest);
    else n += have + USUAL[k] * rest;
  }
  return x.ahead[key] = n;
}
// What an easier way to pay saves over the cards and stages still to come, in points: every card of the ages ahead is priced twice, with
// the makers this city has (and will probably add), once without and once with the help. Used for notables, which work for the rest of the game.
const MEAN = {}; // cards a table can still see, by age and kind
function deckOf(n, a, k){ const key = n + '/' + a + k; if (!MEAN[key]){ MEAN[key] = []; for (const id of CK){ const c = CARDS[id]; if (c.t !== k || !c.cr || !c.cr.length || c.a !== (k === 'gld' ? 4 : a)) continue; const m = k === 'gld' ? 1 : COPIES[id].filter(t => t <= n).length; if (m) MEAN[key].push([c.cr, m]); } } return MEAN[key]; }
function roughCost(x, a, cr, h){ // coins (more for a unit nobody sells) to pay `cr` in age a. h = {flex:[...], less, fixL, fixR}
  const miss = [], need = {}; for (const r of cr) need[r] = (need[r] || 0) + 1;
  for (const r in need){
    const good = r === 'G' || r === 'P' || r === 'L', G = good ? GROW_MAN : GROW_RAW; let g = 0; for (let b = x.now; b <= a; b++) g += G[b - 1] * (b === x.now ? x.part : 1) * (b === a ? 0.5 : 1);
    let m = need[r] - x.f.own[r] - g; if (m <= 0) continue;
    const l = x.l.own[r] + x.l.both[r] + g, w = x.r.own[r] + x.r.both[r] + g, av = Math.min(1, (l + w) / m), pl = h.fixL.indexOf(r) >= 0 ? 1 : 2, pr = h.fixR.indexOf(r) >= 0 ? 1 : 2;
    const cheap = Math.min(pl, pr), dear = Math.max(pl, pr), first = Math.min(1, (pl <= pr ? l : w) / m), p = av * (first * cheap + (1 - first) * dear) + (1 - av) * (good ? T.noGood : T.noRaw);
    miss.push([p, m, r]);
  }
  miss.sort((q, w) => w[0] - q[0]);
  for (const f of h.flex){ let left = 1; for (const q of miss) if (left > 0 && f.indexOf(q[2]) >= 0){ const t = Math.min(left, q[1]); q[1] -= t; left -= t; } }
  let d = h.less, c = 0; for (const q of miss){ const t = Math.min(d, q[1]); d -= t; c += (q[1] - t) * q[0]; }
  return c;
}
function savings(x, o){
  if (!x.l.both) for (const q of [x.l, x.r]){ q.both = {W:0, C:0, S:0, I:0, G:0, P:0, L:0}; for (const m of q.either) for (const r of m) q.both[r] += 0.5; }
  const f = x.f, wild = f.either.concat(f.flex), fx = o.fix || {}; let v = 0;
  const h0 = k => ({flex:wild, less:f.less[k] || 0, fixL:f.fix.L, fixR:f.fix.R}), h1 = k => ({flex:o.flex ? wild.concat(o.flex) : wild, less:(f.less[k] || 0) + (o.less && o.less[k] || 0), fixL:f.fix.L + (fx.L || ''), fixR:f.fix.R + (fx.R || '')});
  for (const k in PAID){
    if (o.less && !o.flex && !o.fix && !o.less[k]) continue;
    const a0 = h0(k), a1 = h1(k); let left = k === 'stage' ? stagesOf(x.p).length - x.p.stages : 9;
    for (let a = x.age; a <= 3; a++){
      let n = PAID[k][a - 1] * (a === x.now ? x.part : 1); n = Math.min(n, left); left -= n; if (n <= 0) continue;
      const L = k === 'stage' ? stagesOf(x.p).slice(x.p.stages).map(q => [q.cr, 1]) : deckOf(x.S.n, a, k); let d = 0, m = 0;
      for (const [cr, c] of L){ m += c; d += c * (roughCost(x, a, cr, a0) - roughCost(x, a, cr, a1)); }
      if (m) v += n * d / m * T.coin[a] * T.save[k];
    }
  }
  return v;
}
// The wars still to come. How far ahead or behind each neighbour one will be then is uncertain, more so in later wars. Everybody sees the
// boards, so shields on stages a city will probably have built by then count as well.
function stageSh(x, s, a){ let n = 0, v = 0; for (let b = x.now; b <= a; b++) n += ADDS.stage[b - 1] * (b === x.now ? x.part : 1); const p = x.S.P[s]; for (const st of stagesOf(p).slice(p.stages)){ v += (st.sh || 0) * Math.max(0, Math.min(1, n)); n--; } return v; }
function odds(x, a, add){ // [expected wins, expected losses] in the war of age a with `add` more shields
  const cdf = z => 1 / (1 + Math.exp(-1.7 * z)), sg = T.warSd * Math.sqrt(a - x.now + 1); let w = 0, l = 0;
  if (a === x.now && x.p.truce) return [0, 0];
  for (const [f, s] of [[x.l, x.L], [x.r, x.R]]){ const d = x.f.sh + stageSh(x, x.s, a) + add - f.sh - stageSh(x, s, a); w += 1 - cdf((0.5 - d) / sg); l += cdf((-0.5 - d) / sg); }
  return [w * T.odd[a], l * T.odd[a]];
}
function warsAhead(x, add){
  let v = 0;
  for (let a = x.age; a <= 3; a++){ const p = odds(x, a, add), q = odds(x, a, 0); v += (p[0] - q[0]) * (WAR_PTS[a] + (x.f.on.win || 0) * T.coin[a]) + (x.f.shrug ? 0 : q[1] - p[1]); }
  return v * T.warRec[x.age] * (add > 1 ? 1 : T.lone);
}
function lasting(x, o){ // effects of a notable that go on until the end of the game
  let v = o.flex || o.fix || o.less ? savings(x, o) : 0;
  if (o.on) for (const k in o.on){
    let n = 0; if (k === 'win') for (let a = x.age; a <= 3; a++) n += odds(x, a, 0)[0] * T.onWin; else n = still(x, k, x.s, 1); if (k === 'stage') n = Math.min(n, stagesOf(x.p).length - x.p.stages);
    v += n * o.on[k] * (x.age < 3 ? (T.coin[2] + T.coin[3]) / 2 : T.coin[3]) * T.onx;
  }
  if (o.sell) v += 0.9 * x.rest * o.sell * x.cv;
  if (o.shrug){ v += count1(x.S, x.s, 'loss'); for (let a = x.now; a <= 3; a++) v += odds(x, a, 0)[1] * T.shrug; }
  return v;
}
function guildVal(x, o){ return o.wild ? signVal(x, null, 1, 0) : o.ep ? ahead(x, o.ep.k, o.ep.who) * o.ep.n : 0; }
const LATER = {}; // for each chain sign, the later cards it opens
for (const id of CK) if (CARDS[id].free) (LATER[CARDS[id].free] = LATER[CARDS[id].free] || []).push(id);
function bestDiscard(x){ // the best card in the discard pile; a second such card inside it counts as nothing much
  if (x.bestD === undefined){ x.bestD = 1; let b = 1; for (const c of new Set(x.S.discard)) if (x.p.cards.indexOf(c) < 0) b = Math.max(b, cardVal(x, c)); x.bestD = b; }
  return x.bestD;
}
// The worth of any effects, in points
function effVal(x, o){
  const S = x.S, W = x.Wt; let v = o.vp || 0;
  if (o.coins) v += o.coins * x.cv;
  if (o.per) v += o.per.n * (countOf(S, x.s, o.per) + (o.t && (!o.per.who || o.per.who !== 'nb') && o.per.k === o.t ? 1 : 0)) * x.cv;
  if (o.ep) v += o.ep.k === 'coin' ? ahead(x, 'coin') * o.ep.n / o.ep.div : o.ep.n * (ahead(x, o.ep.k, o.ep.who) + (o.t && o.ep.k === o.t && o.ep.who !== 'nb' && x.age === 3 ? 1 : 0));
  if (o.sh) v += (x.rec ? warsAhead(x, o.sh) : milVal(x, o.sh)) * W.mil;
  if (o.sci) v += signVal(x, o.sci, 0, 0) * x.sciW;
  if (o.wild) v += signVal(x, null, o.wild, 0) * x.sciW;
  if (o.mask) v += signVal(x, null, 0, o.mask) * x.sciW;
  if (o.prod) v += prodVal(x, o.prod) * W.prod;
  if (o.either) v += chooseVal(x, o.either, false) * W.prod;
  if (x.rec) v += lasting(x, o);
  else {
    if (o.flex) v += chooseVal(x, o.flex, true) * W.prod;
    if (o.fix) v += fixVal(x, o.fix);
    if (o.less) for (const k in o.less){
      const n = k === 'stage' ? Math.min(stagesOf(x.p).length - x.p.stages, 2.2) * Math.min(1, x.rest * 2) : k === 'gld' ? 1.2 * Math.min(1, x.rest * 3) : USUAL[k] * x.rest;
      v += n * (o.less[k] === 1 ? 1 : 1.7) * T.less * LESS_W[k];
    }
    if (o.on) for (const k in o.on){
      const n = k === 'win' ? 2.6 * x.rest * 1.1 : k === 'chain' ? 2.4 * x.rest : k === 'stage' ? Math.min(stagesOf(x.p).length - x.p.stages, 3 * x.rest + 0.4) : USUAL[k] * x.rest;
      v += n * o.on[k] * x.cv;
    }
    if (o.sell) v += 1.3 * x.rest * o.sell * x.cv;
    if (o.shrug) v += count1(S, x.s, 'loss') + 2 * x.rest;
  }
  if (o.toll) v += 3.2 * x.rest * o.toll * x.cv;
  if (o.levy){ const n = o.levy.who === 'nb' ? 2 : S.n - 1; v += o.levy.n * (o.levy.per ? (count1(S, x.L, o.levy.per) + count1(S, x.R, o.levy.per)) / 2 : 1) * 0.42 * (n > 2 ? 2 + (n - 2) * 0.4 : 2) * 0.5; }
  if (o.owe) v -= o.owe;
  if (o.envoy) v += x.p.truce ? 0 : Math.max(-2.5, -warNow(x) * (0.5 + 0.5 * (1 - x.togo / x.rounds)) - 0.2) ;
  if (o.maus) v += 0.95 * bestDiscard(x);
  if (o.swap) v += 0.8;
  if (o.last) v += 2.0 * (3 - x.age + 1);
  if (o.free1) v += 2.3 * (3 - x.age + Math.min(1, x.togo / 2));
  if (o.hoard) v += ahead(x, 'coin') / 6 + 1.2;
  if (o.copyg){ let b = x.age < 3 ? 4.5 : 1.5; for (const q of [x.L, x.R]) for (const id of S.P[q].cards) if (CARDS[id].t === 'gld') b = Math.max(b, guildVal(x, CARDS[id])); v += b; }
  return v;
}
function cardVal(x, id){
  const c = CARDS[id]; let v = effVal(x, c);
  for (const k of keysOf(c.chain)) for (const l of LATER[k] || []) if (!x.f.chains[k] && CARDS[l].a > x.age && COPIES[l][0] <= x.S.n) v += T.chain * (CARDS[l].a - x.age === 1 ? 1 : 0.7) * (0.7 + 0.3 * Math.min(2, COPIES[l].filter(t => t <= x.S.n).length));
  const w = {civ:x.Wt.civ, com:x.Wt.com, gld:x.Wt.gld}[c.t];
  return w ? v * w : v;
}
// The next stage, its price included. A weak stage can be the way to a strong one, so a run of stages counts with its average per card.
function stageVal(x, sq){
  const sts = stagesOf(x.p), left = x.togo + 1 + (3 - x.age) * x.rounds; let run = 0, best = -1e9;
  for (let k = x.p.stages, d = 1; k < sts.length && k - x.p.stages < left; k++, d *= T.wait){
    const q = k === x.p.stages ? sq : costQuote(x, sts[k].cr, 0, x.f.less.stage || 0), v = effVal(x, sts[k]) * x.Wt.stage;
    run += k === x.p.stages ? v - q.total * x.cv - q.trade * 0.04 : q.why === 'resources' ? d * T.far * v - 1 : d * (v + (sts[k].both ? 3 : 0)) - q.total * x.cv;
    best = Math.max(best, run / (k - x.p.stages + 1));
  }
  return best;
}
function joinVal(x){ // joining the Work of this age: its reward if enough people join, and no penalty
  const w = x.S.work, k = WORKS[w.id], short = Math.max(0, w.need - w.join.length - 1), left = x.S.n - w.join.length - 1;
  const p = !short ? 1 : short > left ? 0 : Math.pow(0.45 + 0.5 * Math.min(1, x.togo / 4), short), pen = k.pen.debt || k.pen.coins * x.cv;
  return p * (effVal(x, k) - w.cost * x.cv) + (1 - p) * pen * 0.8;
}
function denyVal(id){ const c = CARDS[id]; return T.deny * ((c.vp || 0) + (c.sh || 0) * 1.5 + (c.prod ? c.prod.length * 1.2 : 0) + (c.either ? 1.5 : 0) + (c.sci ? 2.5 : 0) + (c.t === 'gld' ? 4 : 0) + (c.ep ? 2 : 0)); }

// A notable hired at the start of age a (this one or a later one), its price included
function hireVal(x, id, a){
  const key = id + a; if (x.hire[key] !== undefined) return x.hire[key];
  const c = CARDS[id]; let y = x;
  if (a > x.now) y = x.at[a] || (x.at[a] = Object.assign({}, x, {age:a, rest:(4 - a) / 3, togo:x.rounds, cv:T.coin[a], ahead:x.ahead}));
  const broke = a === x.now && x.p.coins + (c.coins || 0) - c.cc < 1 ? T.broke[a] : 0; // nothing left to buy resources with
  return x.hire[key] = effVal(c.sci || c.wild || c.mask ? x : y, c) - c.cc * y.cv - broke;
}
function hirePlan(x, hold, a){ // the best the people in `hold` can still bring from age a on: one hired or sold in each age
  if (a > 3 || !hold.length) return 0;
  let b = -1e9; const sale = (3 + x.f.sell) * T.coin[a] + (a === 3 ? T.sale3 : 0);
  hold.forEach((id, i) => {
    const r = hirePlan(x, hold.filter((_, k) => k !== i), a + 1), c = CARDS[id], v = hireVal(x, id, a), sd = a > x.now ? (c.sci ? T.open.sci : c.ep && c.ep.k === 'set' ? T.open.set : c.ep ? T.open.ep : T.open.other) * (a - x.now > 1 ? 1 : 0.7) : 0;
    b = Math.max(b, (sd ? sale + sd * 0.55 * Math.log(1 + Math.exp((v - sale) / sd / 0.55)) : Math.max(v, sale)) + r); // by then it is known whether hiring pays
  });
  return b;
}
function botMove(S, s){
  if (waiting(S).indexOf(s) < 0) return null;
  const x = ctxOf(S, s);
  let best = null, bv = -1e9;
  const consider = (m, v) => { if (v > bv + 1e-9){ bv = v; best = m; } };
  if (S.phase === 'pending'){
    const pd = S.pending[0], opts = pendingOpts(S, pd);
    if (pd.k === 'debt') return {type:'debt', pay:opts[0]}; // a coin is worth less than the point a debt token costs
    if (pd.k === 'maus'){ for (const c of opts) consider({type:'maus', c}, cardVal(x, c)); return best || {type:'skip'}; }
    consider({type:'skip'}, 0.15);
    const seen = {}, val = c => seen[c] !== undefined ? seen[c] : seen[c] = effVal(x, CARDS[c]);
    for (const o of opts){ // giving a maker away costs what it is still worth
      const g = CARDS[o.give], was = x.has, less = Object.assign({}, was), m = g.prod || g.either;
      for (const r of m) less[r] -= g.prod ? 1 : 1 / m.length;
      x.has = less; const lost = effVal(x, g); x.has = was;
      consider(Object.assign({type:'swap'}, o), val(o.take) - lost);
    }
    return best;
  }
  if (S.phase === 'draft'){
    const hold = x.p.hold; S.hands[s].forEach((id, i) => consider({type:'pick', i, act:'c'}, hirePlan(x, hold.concat(id), 1) + 0.02 * hireVal(x, id, 1)));
    return best;
  }
  const rec = S.phase === 'recruit', zone = rec ? x.p.hold : S.hands[s], sq = nextStageQuote(x), sg = stagesOf(x.p)[x.p.stages];
  const cost = q => q.total * x.cv + q.trade * 0.04, sv = sq.ok ? stageVal(x, sq) : 0, sale = (3 + x.f.sell) * x.cv - 0.4;
  if (rec){ // now or later: each choice is worth what it brings plus the best plan for the people who are left
    zone.forEach((id, i) => {
      const rest = zone.filter((_, k) => k !== i), then = hirePlan(x, rest, x.age + 1), v = hireVal(x, id, x.age);
      if (cardQuote(x, id).ok) consider({type:'pick', i, act:'h'}, v + then);
      if (sq.ok) consider({type:'pick', i, act:'u'}, sv + T.tuck + (sg.both ? v + CARDS[id].cc * x.cv : 0) + then - (S.x & WORKS_ON && x.p.stages + 1 >= stagesOf(x.p).length - (3 - x.age) ? 1 : 0));
      consider({type:'pick', i, act:'v'}, (3 + x.f.sell) * x.cv + (x.age === 3 ? T.sale3 : 0) + then);
    });
    return best;
  }
  const jq = S.work ? joinQuote(x, sq) : null, jv = jq && jq.ok ? joinVal(x) : 0;
  zone.forEach((id, i) => {
    const dn = denyVal(id), q = cardQuote(x, id), v = q.why === 'owned' ? 0 : cardVal(x, id);
    if (q.ok) consider({type:'pick', i, act:'b'}, v - cost(q) + dn);
    if (freeQuote(x, id).ok) consider({type:'pick', i, act:'f'}, v + dn - 2.4 * Math.min(1, x.togo / 3));
    const both = sg && sg.both && q.why !== 'owned' ? v : 0;
    if (sq.ok) consider({type:'pick', i, act:'w'}, sv + both + dn);
    if (jq && jq.ok) consider({type:'pick', i, act:'j'}, (jq.nostage ? 0 : sv + both) + jv + dn);
    consider({type:'pick', i, act:'s'}, sale + dn);
  });
  return best;
}

return { RES, RN, SIGNS, SIGN_NAME, TYPES, COLOR, SIDE_NAME, SEATS, BOARDS, CARDS, COPIES, GUILDS, NTB, ALLEY, WORKS, BOT_NAMES, STYLES, WAR_PTS,
  NOTABLES_ON, ALLEYS_ON, WORKS_ON, describe, opens, openedBy, seatsOf, left, right, styleOf, fnv,
  newGame, waiting, open, legal, quote, stageQuote, quoteFor, priceOf, apply, encode, decode, replay, canon, check, stateHash, pendingOpts,
  scoreOf, scoreKeys, sciScore, symbols, wilds, copyOf, countOf, shields, prodOf, eitherOf, flexOf, fixOf, lessOf, hasPow, botMove, _tune:{T, USUAL, STYLE_W, step, ctxOf, effVal, stageVal} };
})();

// ================= Switchboard: EG answers for both rule sets, the frozen first engine stays as it is =================
(() => {
  const first = Object.assign({}, EG);
  EG.FIRST = first;
  const two = S => !!S && S.rules === 2;
  // every function that takes a state
  for (const f of ['waiting', 'legal', 'quote', 'stageQuote', 'apply', 'encode', 'decode', 'canon', 'check', 'stateHash', 'scoreOf', 'shields',
    'prodOf', 'flexOf', 'fixOf', 'symbols', 'wilds', 'hasPow', 'botMove', 'pendingOpts'])
    EG[f] = (S, ...a) => two(S) ? EG2[f](S, ...a) : first[f](S, ...a);
  EG.newGame = rec => two(rec) ? EG2.newGame(rec) : first.newGame(rec);
  EG.replay = rec => two(rec) ? EG2.replay(rec) : first.replay(rec);
  // new questions, answered for the first rules too
  EG.open = S => two(S) ? EG2.open(S) : !!S && S.phase === 'pending' && !!S.pending.length && S.pending[0].k !== 'library';
  EG.resOf = S => two(S) ? EG2.RES.slice() : E.RES.slice();
  EG.eitherOf = (S, s) => two(S) ? EG2.eitherOf(S, s) : [];
  EG.priceOf = (S, s, side, r) => two(S) ? EG2.priceOf(S, s, side, r) : first.fixOf(S, s).indexOf(r) >= 0 ? 1 : 2;
  EG.quoteFor = (S, s, act, i) => two(S) ? EG2.quoteFor(S, s, act, i) : act === 'w' ? first.stageQuote(S, s) : first.quote(S, s, S.hands[s][i]);
  EG.sciScore = (S, s) => { if (two(S)) return EG2.sciScore(S, s); const d = first.sciDiff(S, s); return {pts:d * d, best:{}, sets:0}; };
  EG.describe = EG2.describe;
  EG.RES2 = 'WCSIGPL'; EG.RN2 = EG2.RN;
  EG.CARDS = Object.assign({}, E.CARDS, EG2.CARDS);
  EG.WORKS = EG2.WORKS;
  for (const id in EG2.BOARDS) EG.BOARDS[id] = EG2.BOARDS[id];
  EG.wonderOf = id => (EG2.BOARDS[id] || {w:id}).w;
  EG.boardName = id => E.WONDERS[EG.wonderOf(id)].n;
})();
