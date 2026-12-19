# Grand table (3–7 players): design spec

Marvels of the Ancients started as a two-player duel. The **Grand table** is a second mode in the same app for
3–7 players: everyone drafts from passed hands at the same time. Any seat can be a computer player, so two people
can play a full table. Genre mechanics only: never name or describe any published game in the UI, README or code.
The cards, wonders and tokens are Marvels' own (the duel's content in `E`); the copy counts, wonder boards, token
rewrites, guild rules and bots below are this mode's own design.

## Content reused from the duel engine (`E`)
`E.CARDS` (ages 1–3 plus guilds `a:4`), `E.WONDERS` (names only; boards below), `E.TOKENS` (names; effects rewritten
below), `E.RES`, `E.RN`. Card fields used: `n` name, `a` age, `t` type (raw, man, civ, sci, com, mil, gld), `cc` coin
cost, `cr` resource cost string (letters W C S G P), `prod`, `flex`, `fix`, `vp`, `sh`, `sci`, `chain`, `free`,
`coins`, `per {k,n}`, `g` (guild kind).

## Seats and table
- `SEATS = ['A','B','C','D','E','F','G']`; a game with n players uses `SEATS.slice(0, n)`, n = 3..7.
- The table is a circle in seat order. `left(s)` = next seat (A→B, …, last→A); `right(s)` = previous seat.
- Hands pass to the left in Ages I and III, to the right in Age II.

## Setup (all randomness from the seeded RNG kept in the state, seed from the game id like the duel)
- Each player gets a different random wonder board (12 boards below) and 3 coins.
- Progress tokens: shuffle the 10; 5 face up on the table (`S.board`), the rest in the box (`S.box`).

## Decks
Each age deals 7 cards to every player, so an age's deck has exactly 7n cards.
- `COPIES[cardId] = [p1, p2, ...]`: the card is in the deck once for each listed player count ≤ n
  (e.g. `[3,5]`: one copy at 3–4 players, two at 5+). Thresholds are in 3..7.
- Ages I and II: 21 thresholds equal 3, and exactly 7 thresholds equal each of 4, 5, 6, 7.
- Age III: guilds are dealt in, `min(n + 2, 7)` of the 7 guilds chosen at random (5, 6, 7, 7, 7). The Age III
  non-guild cards therefore need 16 thresholds of 3, then 6, 6, 7, 7 at 4, 5, 6, 7 (decks 16/22/28/35/42).
- Design goals for COPIES: at every player count each age has producers of all five resources and every card type;
  every science symbol of that age appears at least once; extra copies at higher counts go mostly to raw, man,
  mil, civ and com cards; at most 3 copies of any card. A player may not build a second copy of a card they own.

## Wonder boards
Every board makes one resource from the start (`home`: counts as production for its owner and can be sold to
neighbors) and has three stages built in order. Building a stage tucks a card from your hand under the board.

| Wonder | Home | Stage I | Stage II | Stage III |
| --- | --- | --- | --- | --- |
| The Pyramids (`w_pyr`) | S | CC: 3 pts | SSS: 5 pts | SSSP: 8 pts |
| The Colossus (`w_col`) | C | WW: 3 pts | CCC: 2 shields | CCGG: 6 pts |
| The Great Lighthouse (`w_lig`) | W | SS: 3 pts | WWG: makes one of W/C/S each turn (flex, not for sale) | SSSP: 6 pts |
| The Hanging Gardens (`w_gar`) | C | CC: 3 pts | WWP: play your last card of each age instead of discarding it (`last`) | CCCG: 5 pts |
| The Great Library (`w_lib`) | P | WW: 3 pts | WGP: keep 1 of 3 progress tokens drawn from the box (`library`) | WWWS: 5 pts |
| The Mausoleum (`w_mau`) | G | CC: 3 pts | SSP: build one card from the discard pile for free (`maus`) | CCCW: 5 pts |
| Temple of Artemis (`w_art`) | S | SS: 6 coins | WWG: 4 pts + 4 coins | SSSP: 6 pts |
| Statue of Zeus (`w_zeu`) | W | WW: 3 pts | SSC: your blue cards cost 2 fewer resources (`mason`) | WWWG: 6 pts |
| Circus Maximus (`w_cir`) | S | CC: 2 pts + 1 shield | SSW: 2 pts + 1 shield | SSGG: 5 pts + 1 shield |
| The Appian Way (`w_app`) | C | WW: 3 pts | CCS: 5 coins, and each neighbor loses 2 coins (`steal`) | SSWP: 6 pts |
| The Piraeus (`w_pir`) | W | CC: 3 pts | WWS: buy every resource from neighbors for 1 coin (`fix:'WCSGP'`) | WWGP: 6 pts |
| The Sphinx (`w_sph`) | G | CC: 3 pts | WWS: counts as one more different science symbol (`wild`) | SSPP: 6 pts |

Wonder stage costs have no coin part.

## A round
Every player in the round secretly chooses one card from their hand and one action at the same time:
1. **Build** it: pay its coin cost and resources. Free instead if you own a card whose `chain` equals its `free`
   (a chain build). You can't build a card you already own.
2. **Build your next wonder stage** with it (tuck it; pay the stage's resource cost).
3. **Sell** it for 3 coins.

### Paying for resources (`quote`)
- Your own production: `prod` of your brown/grey cards plus your board's `home`; plus flexible makers (`flex` of
  yellow cards and the Lighthouse stage): each flex gives one of its letters per purchase.
- Discounts: Masonry token or Zeus stage II make blue cards cost 2 fewer resources each (they stack); Architecture
  makes wonder stages cost 2 fewer. A discount removes the units that would be unavailable or most expensive first.
- Missing units are bought from your two neighbors, only from what they make themselves (their `prod` plus `home`;
  never their flex). Buying doesn't use their production up: each unit of a resource they make can be bought by
  each neighbor once per purchase. Price 2 coins a unit, 1 coin if you own a card or stage whose `fix` contains that
  resource (commerce depots, Customs House, Piraeus).
- The engine picks the cheapest split; on a tie it buys from the left neighbor first.
- Everything is checked against the state at the start of the round: production, coins (you need all the coins up
  front) and neighbors' production. Coins you are paid this round can't be spent this round.

### Resolving the round (when every player in it has chosen), in this order
1. Remove the chosen cards from hands; each buyer pays coin costs to the bank and trade coins to neighbors.
2. All builds and stages are added to cities (for everyone), then their immediate effects are applied for everyone
   in seat order: coins from cards (`coins`, `per` counts, guild coins), stage coins, shields, science.
3. Trade coins are credited to the sellers (Economy token: +1 coin from the bank per unit a neighbor buys from you).
4. Sales: +3 coins each.
5. Appian Way `steal`: each neighbor of that player loses up to 2 coins (after income).
6. Pending choices are queued in seat order and resolved one at a time: progress-token picks (from pairs), Great
   Library picks, Mausoleum builds (from the discard pile, which already holds this round's sales and discards).
7. Hands pass. After round 6 each hand holds one card: players with the Gardens `last` power play a round 7 with
   it (only they choose; everyone else's last card is discarded). Then the age ends.

### End of an age: war
Each player compares shields with each neighbor. More shields: +1 / +3 / +5 points (Age I / II / III) as a victory
token; fewer: −1 point; a tie: nothing. Shields = card `sh` + stage shields + Strategy bonuses.

### Science and progress tokens
- Symbols come from green cards; Law adds Scales; the Sphinx stage adds one more different symbol (max 7 different).
- Science points = (number of different symbols)², i.e. 1, 4, 9, 16, 25, 36, 49, plus the cards' own `vp`.
- Pairs: when you gain the second card with the same symbol, you pick a progress token from the table if any are
  left (queued as a pending choice).
- Tokens in this mode:
  - Agriculture: 6 coins now; 4 points.
  - Architecture: wonder stages cost 2 fewer resources.
  - Economy: +1 coin from the bank for every resource unit a neighbor buys from you.
  - Law: counts as the Scales science symbol.
  - Masonry: blue cards cost 2 fewer resources.
  - Mathematics: 3 points for each progress token you own, this one included.
  - Philosophy: 7 points.
  - Strategy: each red card you build from now on gives 1 extra shield.
  - Theology: 2 points for each wonder stage you've built (counted at the end).
  - Urbanism: 6 coins now, plus 2 coins each time you make a chain build.

### Guilds (Age III)
Each guild looks at you and your two neighbors and takes the biggest count of its kind among the three cities:
`com` yellow cards, `rawman` brown + grey, `civ` blue, `sci` green, `mil` red, `wonder` wonder stages (2 points
each), `money` coins (1 point per 3 coins, at the end). When built, a guild pays that many coins (not `wonder` or
`money`). At the end it's worth that many points (×2 for `wonder`, coins ÷ 3 for `money`), counted then.

### Commerce cards
`coins` and `per` pay out when built (per counts your own city, `wonder` = your built stages). `vp` scores at the end.

## Final score
Military tokens + coins ÷ 3 (rounded down) + wonder stage points + blue points + yellow points + guild points +
science (different² + green cards' vp) + token points (Agriculture 4, Philosophy 7, Mathematics, Theology).
Most points wins; a tie goes to the richer player, then it's shared.

## Computer players
Deterministic: a bot's choice depends only on the game state (no Math.random), so every phone computes the same bot
moves and they never travel over the network. Bots act automatically whenever the engine waits on them (picks and
pending choices). Each bot leans a little towards one plan (builder, science, military, trader) chosen from the game
id and seat, so a table of bots doesn't all play alike. Bot names: Nefru, Tavi, Kassos, Ilka, Doros, Mira, Senna.

## Online
- Picks are simultaneous, so the duel's single running move index doesn't fit. Each seat has its own stream of move
  codes, `G.moves = {A:[...], B:[...]}`. Message: `'M' + gid + seat + b36(k,2) + code + chk` (k = index in that seat's
  stream, chk = 1 char check of the state the move was made on, without unresolved picks).
- Replay is a scheduler: start from the new game; repeatedly take the first seat (in seat order) that the engine is
  waiting on and that has an unused move, and apply it. Because a round only resolves when everyone is in, the order
  picks arrive in doesn't change the result.
- No take-backs online. On one phone, a player can change their pick until the round resolves.
- Lobby like Facet's Classic table: `L` lobby, `Q` seat request, `P` seat, `G` start (with the bot seats).

## Engine notes
The engine is `src/grand.engine.js`: one `const EG = (() => {...})()` that reads the duel's card data from `E` and
never changes it. No DOM, no `Math.random`, no `Date`. Tests: `python3 tests/run_grand.py` (add `quick` for a short
run); the runner uses a `/*@@GRAND-BEGIN@@*/ … /*@@GRAND-END@@*/` section of `src/marvels.src.html` once it exists.

### API
As specified: `SEATS`, `seatsOf`, `left`, `right`, `BOARDS`, `COPIES`, `BOT_NAMES`, `TOKEN_TEXT`, `WAR_PTS`, `newGame`,
`waiting`, `legal`, `quote`, `stageQuote`, `apply`, `encode`, `decode`, `replay`, `canon`, `check`, `stateHash`,
`scoreOf`, `shields`, `prodOf`, `flexOf`, `symbols`, `botMove`. Extras: `GUILDS`, `STYLES`, `fixOf(S,s)` (letters
bought at 1 coin), `wilds(S,s)` (0/1, the Sphinx wild, kept out of `symbols`), `sciDiff(S,s)` (different symbols incl.
Law and wild, max 7), `blueDisc(S,s)` (0/2/4), `guildCount(S,s,g)`, `hasPow(S,s,key)` (a built stage has `key`, e.g.
`'last'`), `pendingOpts(S,pd)`, `styleOf(gid,seat)`, `fnv`.
- `legal` pick moves carry the quote as `q` (ignored by `apply`/`encode`). Pending moves: `{type:'token', t}` for pair
  and Library picks, `{type:'maus', c}`.
- `quote`/`stageQuote` return `{ok, why, cc, trade, total, toL, toR, buy:{L,R}, chain, disc}`; `disc` = units removed
  by a discount; `why` is `null` when ok.
- `apply` deep-clones once, then mutates the copy (round resolution, pending choices, bot moves). `replay` clones once
  for the whole record. Bot moves are validated like human moves.
- `replay(rec).bad` is the first failing code (`{seat, k, err}`) or `null`; that seat stops, the others continue.

### State
`{v, id, n, seats, names, bots:{seat:1}, style:{seat:'builder'|'science'|'military'|'trader'} (bot seats), created,
age 1–3, round 1–7, phase 'pick'|'pending'|'over', inRound:[seats], hands:{seat:[ids]}, picks:{seat:null|{i,act}},
P:{seat:{coins, board, stages 0–3, under:[tucked ids], cards:[built ids], tok:[ids], war:[+1/+3/+5/−1 …], extraSh}},
board:[tokens up], box:[tokens], discard:[ids], pending:[{k:'token', who, sym} | {k:'library', who, opts:[3 tokens]} |
{k:'maus', who}], last, wars, log:[{w, t, v}] (150 max), fx, score:{seat:scoreOf}|null, winner:{who:[seats],
how:'points'}|null, mint, rng}`.
- `v` counts external `apply` calls only (bot moves inside an apply don't add to it). `newGame` returns `v:1`.
- `last[seat]` = `{act:'b'|'w'|'s', c, paid, toL, toR, got, chain?, st?, toss?}` for the last resolved round. `got` is
  the coin change after paying (trade received, bank income, minus Appian losses); `st` is the stage number built;
  `toss` the card discarded at the end of round 6. A seat outside the round whose coins changed (trade income in round
  7) gets `{act:null, c:null, paid:0, toL:0, toR:0, got}`. Round 7 replaces `last`; when a bot plays round 7 inside the
  same apply, `fx` holds two `round` events.
- `wars[seat]` = `{age, sh, L, R}` from the last end-of-age war (`L`/`R` = token value against that neighbor, 0 for a tie).
- `mint` = net coins the bank has created (all bank coins go through one helper); total coins always equal 3n + mint.
- `canon` (for `check` and `stateHash`) covers n, seats, bots, age, round, phase, inRound, hands, P, board, box,
  discard, pending, rng, winner. It leaves out picks, v, log, fx, names, style, last, wars, score and mint.

### fx kinds (events of the latest apply, in order)
`age {age}` · `round {age, round}` (a round resolved) · `build {who, c, chain}` · `stage {who, st, c}` · `sell {who, c}` ·
`toss {who, c}` (last card discarded after round 6) · `coins {who, d, why}` with why = cost, trade, sell, card, stage,
token, econ, urban, steal · `trade {from, to, n}` · `pair {who, sym}` · `token {who, t, src:'board'|'box'}` ·
`maus {who, c}` · `steal {who, from, d}` · `pass {dir:'L'|'R'}` · `war {age, res}` (res = the `wars` object) ·
`over {winner}`. Picks make no fx and no log line (the UI can read `picks`); the order picks arrive in leaves no trace.
`newGame`'s `fx` holds everything that happened before the first human move (the whole game at an all-bot table).

### Rule decisions
- Hands are not passed after round 6. During round 6's resolution (after sales, before the Appian Way and the pending
  choices) every seat without the Gardens power discards its last card, so a Mausoleum build in round 6 can take it.
  A Gardens seat keeps its own last card and plays it in round 7, alone. A Gardens stage built in round 6 already
  counts.
- Pending queue: all pair picks (seat order), then Great Library picks, then Mausoleum builds. A pair made by a
  Mausoleum build joins the end of the queue. A choice with no valid option (table empty, nothing to rebuild) is
  dropped automatically and logged, so `skip` is never needed in practice (it stays legal only when nothing is valid).
- Great Library: its three options are drawn from the box when it is queued; the two not kept stay in the box.
  Nothing is queued if the box is empty.
- Mausoleum: free, not a chain build (no Urbanism coins), never a card its owner already has, mandatory when there is
  a choice. It sees this round's sales and the round-6 discards.
- Tucked cards are not owned: they count for nothing and don't block building another copy.
- Quotes: own production and home first; flex letters are tried in every combination; a discount drops unbuyable
  units first, then 2-coin units (preferring ones that would come from the right), then 1-coin units. Ties: lowest
  total, then most coins to the left, then the first combination. Price depends only on your own `fix`, so the left
  neighbor's stock is always used first. Masonry and Zeus stack (blue cards 4 fewer). Discounts never touch coin costs.
- Strategy: `extraSh` +1 whenever a red card enters the city while you own Strategy (a Mausoleum rebuild counts).
- Guild coins and `per` coins count cities after every build of the round has been added. The Lighthouse counts itself.
- Economy pays +1 per unit bought from you, in step 3 with the trade coins.
- Appian Way: each neighbor loses up to 2 coins after income; nothing below 0.
- A shared win (`winner.who` with several seats) only happens when points and coins are both tied.
- Guilds are not in `COPIES`. Age III has no producer cards in the duel content, so the "producers of all five
  resources" goal applies to Ages I and II only. Missing at 3 players: Palisade, Tavern (I); Barracks, Brewery (II);
  Obelisk, Arsenal, Port, Armory (III).
- Default names: bot seats use `BOT_NAMES` by seat index, humans 'Player k'.

### Computer players
One-ply evaluation of every option (build, stage, sell for each card) from the start-of-round state: rough point value
of the card or stage (production by need and scarcity, science by the squared gain plus future potential and pair
tokens, shields by the swing against each neighbor this age plus carry-over, guild counts, coins at 0.6/0.5/0.36 points
by age) minus coins paid, plus a small bonus for denying the card to the next player. Pending choices take the best
token / card by the same measure. Ties go to the first option. Style comes from `fnv('style:'+gid+':'+seat) % 4`
and multiplies its favored categories by 1.2–1.4 (builder: stages and blue; science: green; military: red; trader:
yellow and production). Human seats get a neutral "coach" weighting when `botMove` is used as a hint. Bots never read
other seats' picks and never use the RNG.

## Balance
From `tests/run_grand.py`: 300 all-bot games for each table size (bots as above). "Win share / fair" is wins divided by
the fair share 1/n (1.00 = fair).

| n | winner avg (range) | table avg | stages | sells | coins at end |
| --- | --- | --- | --- | --- | --- |
| 3 | 65.5 (45–93) | 57.2 | 2.48 | 1.9 | 12.5 |
| 4 | 64.0 (52–87) | 55.2 | 2.59 | 1.8 | 14.3 |
| 5 | 64.0 (48–83) | 54.2 | 2.60 | 1.6 | 13.9 |
| 6 | 64.8 (53–86) | 53.7 | 2.52 | 1.9 | 13.5 |
| 7 | 66.3 (55–90) | 54.6 | 2.53 | 1.6 | 14.7 |

- Points per player (n = 5): civ 15.8, science 11.1, stages 7.7, guilds 5.6, military 5.4, coins 4.3, yellow 3.2,
  tokens 1.1. Other sizes are similar; science is higher at 3 players (15.6) where symbols are less contested.
- Styles, all sizes: builder 0.85, military 1.02, science 1.09, trader 1.04. Average totals per style are within
  2 points at 4–7 players; at 3 players builder averages 55.1 and trader 58.9.
- Boards, all sizes: Library 1.46, Sphinx 1.42, Circus 1.42, Mausoleum 1.33, Piraeus 1.04, Lighthouse 0.93,
  Colossus 0.90, Gardens 0.75, Artemis 0.74, Appian Way 0.72, Pyramids 0.66, Zeus 0.62. At a single table size the
  share is noisy (about ±0.25); the extremes are the Sphinx at 1.97 (n = 5), the Library at 1.94 (n = 7) and the Pyramids at 0.32 (n = 3).
- Bots build 2.5 stages and 14 cards each and sell under 2 cards a game; 1.5–4.3% of seats sell 5 or more. Production
  is the largest share of Age I actions (36–40%), stages the largest of Age II (25–26%), and Age III goes to blue cards,
  guilds and yellow cards. A 7-player game takes about 130 applies when every move goes through `apply`; a 7-bot game
  runs inside `newGame` in about 1.3 ms under jsc.
- Changes made for balance: bot weights; Age I/II copies of Glassblower, Press, Glass Kiln and Drying Loft moved
  earlier; Circus Maximus stage II changed from 2 shields to 2 points + 1 shield (it was the top board at about
  1.7–1.9x).
- Not balanced away: boards whose home is glass or papyrus (Library, Sphinx, Mausoleum) do best because those are
  the scarce science inputs and science scores squared. ±1–2 point changes to the stage numbers barely moved the
  results (bots simply skipped the weaker stage I), so the spec's numbers were kept. The pure-points boards (Pyramids,
  Zeus, Appian Way) are weakest at about 0.6–0.7x. The biggest category of a city is science for about a third of
  cities and those win 1.5x; yellow cards are never a main plan.
