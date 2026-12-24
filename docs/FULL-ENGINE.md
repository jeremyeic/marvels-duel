# Full rules engine: notes for the people using it

`src/grand.full.js` holds `EG2` (the full rules, `S.rules === 2`) and, at its end, the switchboard that makes `EG` answer for
both rule sets. This file says what is in the data and the state, every phase and choice, the move codes and the events.
Design: `docs/FULL.md`. Tests: `python3 tests/run_full.py` (add `quick` for a short run).

**Call everything through `EG`.** Lists that are the same for the whole game: `EG.CARDS[id]` (all cards of both rule sets, back
alley cards and notables too), `EG.BOARDS[id]`, `EG.WORKS[id]`, `EG2.TYPES`, `EG2.COLOR` (colour word per type), `EG2.SIGN_NAME`
(`quill` Letters, `compass` Measure, `wheel` Craft), `EG2.SIDE_NAME` (`s`, `m`), `EG.RES2` = `'WCSIGPL'`, `EG.RN2` names,
`EG.boardName(id)` (the wonder's name, without the side), `EG.wonderOf(id)` (`w_pyr` for `v_pyr_m`).

## Data fields
Cards: `{id, n name, a age, t type, cc coins, cr resources, …effects, chain, free}`. Age `a`: 1, 2, 3; guilds 4; notables 0.
`t`: `raw man civ sci com mil gld`, `aly` (back alley), `ntb` (notable: `cc` only). `free` = the chain sign that makes the card
free; `chain` = the sign it gives (one string; may become an array). `EG2.opens(id)` / `EG2.openedBy(id)` list the card ids.
Chain signs: the duel's `mask moon drop book gear horse sword tower column sun senate lamp flask target helmet barrel jug`
and six new ones: `harbor lantern gate arena scroll desk`.

Boards: `{id, w, side:'s'|'m', home, stages:[{cr, …effects}]}` with 2 to 4 stages. Works: `{id, n, a, cost, …effects, pen}`.

**Effects** have the same names wherever they stand (card, stage, notable, back alley card, Work):

| Field | Meaning |
| --- | --- |
| `prod:'WW'` | makes these every turn; neighbours can buy them (so can a board's `home`) |
| `either:'WC'` | makes one of these per build; neighbours can buy it, one unit per purchase |
| `flex:'GPL'` | makes one of these per build; never sold |
| `fix:{L:'WCSI', R:'WCSI'}` | these cost 1 coin a unit from the left / right neighbour (`L`, `R` or both present) |
| `less:{civ:1, stage:1}` | cards of that type, or wonder stages (`stage`), cost that many resources less |
| `vp`, `sh`, `coins` | points at the end, shields, coins now |
| `sci:'quill'`, `wild:1`, `mask:1` | a science sign; any sign at the end; copies a sign of a neighbour's green cards at the end |
| `per:{k, n, who}` | coins now: `n` for each `k`. `who`: missing = your city, `'nb'` = both neighbours, `'all'` = all three |
| `ep:{k, n, who, div}` | points at the end, the same way. `k:'coin'` = `n` points for every `div` coins |
| `on:{com:2, stage:3, win:2, chain:2}` | coins each time you build that type / a stage / win a victory token / build free through a chain |
| `toll:1` | coins from the bank for each unit a neighbour buys from you |
| `sell:2` | that many more coins for each sale (cards and notables) |
| `levy:{n, who:'nb'|'all', per}` | others lose `n` coins (for each `per` they have, `stage` or `win`) |
| `owe:1` | you take debt tokens |
| `envoy:1` | you sit out this age's war |
| `maus:1` | build a card from the discard pile for free |
| `swap:1` | you may swap a brown or grey card with a neighbour |
| `both:1` | the card used for this stage is also built for free |
| `last:1` | play your last card of each age |
| `free1:1` | one free build in each age |
| `shrug:1` | defeat tokens cost no points |
| `hoard:1` | coins are worth 1 point for 2 instead of 3 |
| `copyg:1` | copies a guild of a neighbour at the end |

Kinds `k`: the card types `raw man civ com mil sci gld aly`, `stage` built wonder stages, `win` / `loss` victory / defeat tokens,
`set` full sets of three signs, `hue` different colours in the city, `rmg` brown + grey + purple cards, `coin`.

**Wording.** `EG.describe('card', id)` for any card, back alley card or notable; `EG.describe('stage', boardId, k)` with `k` from 0;
`EG.describe('work', id)`, or only one part with `EG.describe('work', id, 'gain')` and `'fail'`. Plain text, made from the fields.

## State
As in `docs/GRAND.md`, plus:

| Field | |
| --- | --- |
| `rules` 2, `x`, `side` | add-on bits (1 Notables, 2 Back Alleys, 4 Great Works); `'s'`, `'m'` or `'r'` |
| `start` | coins everyone started with (3, or 6 with Notables). All coins = `start × n + mint` |
| `phase` | `'draft' 'recruit' 'pick' 'pending' 'over'` |
| `age`, `round` | drafting: age 0, round 1–3. Recruiting: the age about to start, round 0. Then 1–3 and 1–8 |
| `rounds` | normal rounds in this age: 6, or 7 with Back Alleys |
| `extra` | 1 during the extra "play your last card" round (`round` is then `rounds + 1`, `inRound` only those seats), otherwise 0 |
| `hands[s]` | card ids; in the draft the notables on offer; empty while recruiting |
| `picks[s]` | the unresolved choice `{i, act}` in **draft, recruit and pick** alike, or `null` |
| `then` | what follows the pending choices: `'round'`, `'deal'` (after recruiting) or `'age'` (after a war); otherwise `null` |
| `work` | the Work of this age while it is open: `{id, age, cost, need, join:[seats]}`, or `null` |
| `works` | the settled ones, oldest first: `{id, age, cost, need, join, done, pay}`. `done` true / false; `pay[seat] = {coins, debt}` for each player who had to pay because it failed (filled in as they pay) |
| `gone` | notables sold (face down) |
| `P[s].hold` | notables kept but not used yet (**secret**) |
| `P[s].ntb`, `P[s].works` | hired notables; Works whose reward this player has |
| `P[s].debt` | debt tokens, −1 point each |
| `P[s].truce` | 1 = an envoy keeps this player out of this age's war |
| `P[s].freed` | the last age in which the free build was used (0 = never) |
| `P[s].stages` | 0–4 |
| `P[s].under` | tucked ids: cards or notables. Also cards used to join a Work with no stage left, so it can be longer than `stages`; a card put to work by `both` is in the city instead |

`P[s].tok`, `P[s].extraSh`, `board` and `box` stay empty (0) in these rules.

**Secret** until it is played: other players' `hands` (in the draft too), `picks`, `P[s].hold`, and the ids in `under` and `gone`.
A card or notable tucked under a stage, and a notable that was sold, stay secret too: `last[seat].c` (for `act` `w`, `j`, `u`, `v`) and the events
`stage` and `letgo` carry the id, so show a card back there. Cards sold in a round (`s`, event `sell`) go to `discard`, which is open.
Everything else is open. `EG.open(S)` is true when the current choice is made from open information: every pending choice here.

### `last[seat]`: what a player did in the last resolved round (or recruiting)
`{act, c, paid, toL, toR, got}` and, when it applies: `chain:1`, `free:1` (free build), `st` (number of the stage built, from 1),
`join` (id of the Work joined), `both:1` (the card used for the stage was built too), `toss` (last card discarded), `debt` (debt
tokens taken in that round). `act` is the letter of the move (below). `paid` includes the Work's cost. `got` = all coin changes
after paying (minus coins paid for debts). A seat outside the round whose coins changed has `act:null`.

### `wars[seat]`: the last war
`{age, sh, L, R, oL, oR, out}`: `L` / `R` the token won on that side (0 = tie or nobody), `oL` / `oR` the seat actually faced
there or `null`, `out:1` for a player who sat it out with an envoy.

## Phases, choices and codes
`legal(S,s)` lists every legal move, `encode` / `decode` turn it into at most 3 characters and back. `waiting(S)` = every seat
still to choose in `draft`, `recruit` and `pick`; exactly one seat in `pending`.

| Phase | Move | Code | |
| --- | --- | --- | --- |
| `draft` | `{type:'pick', i, act:'c'}` | `c0`–`c3` | keep notable `hands[s][i]`, the rest go left; the last one comes to you by itself |
| `recruit` | `{…, act:'h'}` | `h` + index | hire notable `P[s].hold[i]` |
| | `{…, act:'u'}` | `u` + index | tuck it under your next wonder stage |
| | `{…, act:'v'}` | `v` + index | sell it for 3 coins |
| `pick` | `{…, act:'b'}` | `b` + index | build card `hands[s][i]` |
| | `{…, act:'f'}` | `f` + index | build it with the board's free build (only offered when the card isn't free anyway) |
| | `{…, act:'w'}` | `w` + index | next wonder stage |
| | `{…, act:'j'}` | `j` + index | next wonder stage **and** join the Great Work; with no stage left: give the card and join |
| | `{…, act:'s'}` | `s` + index | sell for 3 coins |
| `pending` `{k:'debt', who, n, from:[{src, by, n}]}` | `{type:'debt', pay}` | `d` + coins, base 36 | `n` coins asked in all; pay 0 to all you can, a debt token for each coin not paid. `src` = card, board or Work id, `by` = the seat that caused it or `null` (a Work). Without coins it settles itself |
| `pending` `{k:'maus', who}` | `{type:'maus', c}` | `m` + 2 | build `c` from the discard pile |
| `pending` `{k:'swap', who}` | `{type:'swap', give, take, from:'L'|'R'}` | `x` + 2 | your brown or grey card for a neighbour's. The code is the place in `pendingOpts(S, pd)` |
| | `{type:'skip'}` | `k` | swap nothing |

Order of the game: draft (with Notables) → for each age: recruit (with Notables) → pending → cards dealt and the Work turned up →
rounds → war → the Work is settled → pending → next age. Losing coins to others without Back Alleys and Great Works is not a
choice: the coins are just taken, down to 0. With either of them on, debt is in play and every loss is a `debt` choice.

## Prices
`EG.quoteFor(S, s, act, i)` answers for every action (`b f w j s`, and `h u v` while recruiting; `c` in the draft) with
`{ok, why, cc, trade, total, toL, toR, buy:{L,R}, chain, disc}`. `cc` = coins to the bank (for `j` the Work's cost), `disc` =
resources taken off by a discount. Extra fields: `free:1` for `f`, `join` = the Work's cost for `j`, `nostage:1` for `j` when the
player has no stage left (then only the Work's cost is paid and the card is tucked away). `EG.quote(S, s, cardId)` and
`EG.stageQuote(S, s)` are the plain build and stage. Every pick in `legal` carries its quote as `q`.

`why` when `ok` is false: `'owned'` you have that card · `'coins'` · `'resources'` · `'done'` no stage left · `'nowork'` no Great
Work open · `'joined'` already joined · `'nofree'` no free-build power · `'used'` free build already used this age ·
`'needless'` the card is free anyway · `'none'` no such card.

`EG.priceOf(S, s, 'L'|'R', res)` → 1 or 2 for any of the seven. `EG.prodOf(S,s)` counts the fixed makers and the home resource,
`EG.eitherOf(S,s)` lists the either/or makers (`['WC', …]`, for sale), `EG.flexOf(S,s)` the private ones. `EG2.fixOf(S,s)` →
`{L:'WCSI', R:''}`; `EG2.lessOf(S,s)` → e.g. `{civ:1, stage:1}`.

## Scores
`EG.scoreOf(S,s)`: `mil coin won civ com gld sci`, then only when in play `ntb` (Notables), `aly` (Back Alleys), `wrk` (Great
Works), `debt` (Back Alleys or Great Works; 0 or negative), and `total`. `EG2.scoreKeys(S)` lists them in order. Science signs
from anywhere score under `sci`; a copied guild under `gld`.

`EG.symbols(S,s)` → `{quill, compass, wheel, wild, mask}`: fixed signs, and how many wild signs and masks.
`EG.sciScore(S,s)` → `{pts, best:{quill, compass, wheel}, add:{quill, compass, wheel}, sets}`: `best` = the final counts with the
wild signs and masks placed where they score most, `add` = how many of them went to each field.
`EG2.copyOf(S,s)` → `{id, from}` the guild copied at the moment, or `null`. `EG2.countOf(S, s, {k, who})` counts anything.

## Events (`fx`)
As in GRAND.md: `age {age}` · `round {age, round}` · `build {who, c, chain, free, both}` · `stage {who, st, c}` · `sell {who, c, n}` ·
`toss {who, c}` · `coins {who, d, why}` · `trade {from, to, n}` · `maus {who, c}` · `pass {dir}` · `war {age, res}` · `over {winner}`.
New: `draft {round}` (everyone has kept a notable; the rest are passed) · `recruit {age}` (time to hire for that age) · `hires {age}`
(all hiring choices are shown) · `hire {who, c}` · `letgo {who, c, n}` (a notable sold) · `work {id, age}` (a Work is turned up) ·
`join {who, id, n}` · `workend {id, age, done, join}` · `envoy {who}` · `levy {who, src, from:[seats]}` (these seats lose coins) ·
`debt {who, n}` (debt tokens taken) · `swap {who, from, give, take}` (`from` = the neighbour's seat).
`coins.why`: `cost trade sell card stage hire on toll work refund levy`. Picks of any kind make no event and no log line.

## Rule decisions
Where `docs/FULL.md` left something open or it played badly.

**Rounds and cards**
- Everything in a round looks at the cities as they were when the choices were made: prices, coins for a kind of building, tolls,
  better sales. Something built this round starts working in the next one. Coins for counts (`per`) are the exception: they count
  after everybody's buildings of the round have been added, as in the first rules.
- Hands are not passed after the last normal round. Last cards go to the discard pile before the choices from it are made.
- The extra round of the Hanging Gardens comes after round 6 (round 7 with Back Alleys: then it is round 8).
- Choices after a round come in this order: losses, builds from the discard pile, swaps, each in seat order. What such a build sets
  off joins the end of the queue.
- A build from the discard pile must be made if there is one to make. A swap may be declined.
- The free build is not offered for a card that is free anyway, so it can't be wasted.
- The swap (Piraeus, moon side) trades one brown or grey card for one of a neighbour's, in place. Neither player may end up with
  two copies. It counts for guilds and stages as the cards now lie. Nobody is paid.
- The Hanging Gardens' moon side puts the card used for the stage to work for free. If its owner already has that card, it is only
  tucked. With a notable (hiring phase) the notable is hired for free.
- Prices: the cheapest way is found by itself. Between equally cheap ways, the one that pays the left neighbour most is taken, so everybody can
  work it out and a replay gives the same coins.
- Discounts take off units nobody sells first, then the dearest ones. They never lower coin costs.

**Science and guilds**
- Wild signs and masks are placed together, where they score most. A mask copies one green card next door, and two masks need two
  different cards.
- A copied guild (Sphinx, moon side) is worked out for its new owner. If it is the Inventors' Guild it gives a science sign and
  scores under `sci`. The best guild is chosen, science included.
- The Shipwrights' and the Guild Clerk's points count the guild itself; the Shipwrights' Guild counts all purple cards in the city.

**War**
- An envoy works in the age it arrives and only for that war. The players left form the circle, so at 3 players the two others meet
  on both sides, twice as in any war. With fewer than two players left there is no war.
- Coins for victories are paid right after the war, before the Work is settled.

**Debt**
- Debt tokens exist when Back Alleys **or** Great Works are on, because a failed Work can cost more than a player has. Without
  either, losing coins (the Appian Way) stops at 0 and is no choice.
- All that is asked of a player in one round is one choice. A player without coins doesn't get a choice.

**Great Works**
- The Work is turned up when the age's cards are dealt, after hiring (the design says at the start of the age). A stage built with a notable can't join it.
- With no stage left, joining costs the card (tucked away) and the Work's coins.
- `need` is half the table, rounded up, at least 2: 2, 2, 3, 3, 4 at 3 to 7 players.
- The Work is settled after the war. Its shields count from the next war on.
- If it fails, the stake comes back first, then the others pay. A penalty in coins is the same choice as any other loss: pay, or take a
  debt token for each coin not paid (the design has debt only for those who can't pay).

**Notables**
- Everybody hires (or tucks, or sells) before the cards of the age are dealt, so nobody chooses with their hand in view.
- The four that nobody drafted, the fourth notable of each player and those that were sold stay face down. The log doesn't name them.
- They cost 0 to 4 coins (the design says 0 to 5).
- Points at the end (`ep`) don't count the notable itself, and `hue` counts the colours of cards in the city only.

**Numbers and data**
- 72 different age cards, where the design says about 68. The Armory (yellow, counts red cards, only at 7 players) is a kind the design doesn't list.
- The middle stages of most sun sides give a few points besides their power. Without them the power sides lost too often.

**For tests only**: `EG2._tune` (the computer players' weights and `step`, which changes the state it is given). The screens must not use it.

## Computer players
They look one move ahead and value every option in points (points, coins, shields, signs, makers, what it opens). They read only what is on
the table and their own hand and notables; the tests change everything hidden and check that the choice stays the same. A person's hint is the same
function without a leaning. Known weak spots: with notables they rank by an
average worth, so they (and the hints) hire Obed the Carter every time they hold him, Hesper the Builder never, and Merit the Mason and Yarhib the
Caravan Master rarely, though those three are worth hiring too (see "What a notable is worth" below).

## Balance

Computer players only, sides at random unless noted, numbers as shipped. **Win share** = wins divided by the wins a seat gets by chance; 1.00 is fair.
Games a size (3 to 7 players each): 600 without add-ons, 400 with one, 500 with all three, 400 for the one-sided columns. The spread from chance alone is about ±0.08
in the first column and ±0.10 to ±0.12 in the others. `tests/run_full.py` (without `quick`) prints a smaller report of the same kind.

**Winning scores** (average, lowest to highest) and the average of the whole table

| Players | None | Notables | Back Alleys | Great Works | All three |
| --- | --- | --- | --- | --- | --- |
| 3 | 56.3 (40 to 80), table 49.8 | 71.5 (52 to 100), table 63.6 | 70.2 (53 to 97), table 62.5 | 56.6 (38 to 75), table 49.5, Works finished 51% | 81.3 (57 to 116), table 72.8, Works finished 67% |
| 4 | 56.6 (43 to 74), table 48.9 | 70.0 (57 to 94), table 61.2 | 69.8 (54 to 94), table 60.6 | 59.3 (44 to 81), table 51.0, Works finished 78% | 82.9 (61 to 123), table 72.2, Works finished 81% |
| 5 | 56.0 (43 to 78), table 46.8 | 70.2 (52 to 103), table 59.5 | 68.8 (53 to 89), table 58.1 | 58.3 (42 to 75), table 48.5, Works finished 65% | 82.3 (63 to 123), table 69.2, Works finished 69% |
| 6 | 56.4 (44 to 76), table 46.3 | 70.3 (56 to 93), table 58.4 | 69.2 (55 to 85), table 57.6 | 59.6 (43 to 82), table 48.7, Works finished 74% | 82.2 (62 to 121), table 69.2, Works finished 78% |
| 7 | 58.2 (46 to 82), table 46.9 | 71.3 (57 to 96), table 58.5 | 70.9 (57 to 98), table 57.9 | 60.5 (43 to 92), table 48.6, Works finished 65% | 84.6 (63 to 134), table 69.3, Works finished 68% |

**Boards**

| Board | None | Notables | Back Alleys | Great Works | All three | None, all sun | None, all moon |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `v_gar_m` | 1.32 | 1.17 | 1.04 | 1.21 | 1.03 |  | 1.29 |
| `v_lig_s` | 1.27 | 1.20 | 0.94 | 1.21 | 0.88 | 1.25 |  |
| `v_col_m` | 1.27 | 1.09 | 0.93 | 1.42 | 0.99 |  | 1.23 |
| `v_cir_s` | 1.27 | 0.91 | 0.87 | 1.36 | 0.90 | 1.15 |  |
| `v_pir_s` | 1.17 | 0.87 | 0.97 | 0.98 | 0.83 | 1.11 |  |
| `v_gar_s` | 1.16 | 0.95 | 1.06 | 0.86 | 1.07 | 0.99 |  |
| `v_mau_m` | 1.12 | 1.08 | 1.19 | 0.95 | 1.26 |  | 0.89 |
| `v_cir_m` | 1.10 | 1.14 | 1.09 | 1.22 | 1.04 |  | 1.19 |
| `v_pir_m` | 1.07 | 0.97 | 0.93 | 1.12 | 1.17 |  | 0.95 |
| `v_zeu_m` | 1.04 | 0.90 | 0.84 | 1.21 | 0.78 |  | 1.03 |
| `v_art_m` | 1.03 | 1.01 | 1.16 | 0.95 | 1.19 |  | 1.00 |
| `v_pyr_m` | 0.98 | 1.17 | 0.99 | 1.24 | 1.07 |  | 1.01 |
| `v_col_s` | 0.97 | 0.91 | 0.83 | 0.89 | 0.68 | 0.98 |  |
| `v_pyr_s` | 0.91 | 1.01 | 1.02 | 0.82 | 0.83 | 0.92 |  |
| `v_lig_m` | 0.90 | 1.05 | 1.09 | 1.07 | 1.01 |  | 0.88 |
| `v_sph_m` | 0.88 | 1.06 | 1.04 | 0.95 | 1.33 |  | 0.78 |
| `v_lib_m` | 0.86 | 1.05 | 1.20 | 0.84 | 1.45 |  | 0.92 |
| `v_app_m` | 0.83 | 0.95 | 0.99 | 1.18 | 1.03 |  | 0.85 |
| `v_sph_s` | 0.83 | 1.00 | 0.99 | 0.61 | 1.15 | 1.07 |  |
| `v_app_s` | 0.83 | 0.90 | 0.86 | 0.98 | 0.70 | 0.99 |  |
| `v_mau_s` | 0.81 | 1.02 | 1.05 | 0.76 | 1.12 | 1.00 |  |
| `v_zeu_s` | 0.81 | 0.90 | 0.97 | 0.78 | 0.73 | 0.94 |  |
| `v_lib_s` | 0.79 | 0.74 | 0.88 | 0.62 | 0.75 | 0.81 |  |
| `v_art_s` | 0.79 | 0.92 | 1.06 | 0.71 | 1.05 | 0.78 |  |

**Leanings** of the computer players

| Leaning | None | Notables | Back Alleys | Great Works | All three |
| --- | --- | --- | --- | --- | --- |
| science | 1.09 | 1.13 | 1.16 | 1.02 | 1.38 |
| builder | 1.09 | 0.97 | 1.02 | 1.01 | 0.90 |
| trader | 0.92 | 0.84 | 0.98 | 1.00 | 0.83 |
| military | 0.91 | 1.06 | 0.84 | 0.97 | 0.88 |

**What gave a player the most points** (how often, and the win share of those players)

| Most from | None | Notables | Back Alleys | Great Works | All three |
| --- | --- | --- | --- | --- | --- |
| red (victories) | 10% 1.63 | 7% 1.31 | 5% 1.30 | 12% 1.74 | 5% 1.03 |
| wonder | 15% 0.66 | 10% 0.63 | 10% 0.64 | 19% 0.64 | 9% 0.51 |
| blue | 47% 0.91 | 40% 0.79 | 41% 0.78 | 38% 0.89 | 37% 0.64 |
| yellow | 3% 0.84 | 3% 0.69 | 3% 0.76 | 3% 0.95 | 3% 0.60 |
| purple | 9% 1.36 | 11% 1.34 | 10% 1.34 | 9% 1.48 | 11% 1.08 |
| green | 17% 1.02 | 29% 1.24 | 31% 1.25 | 17% 0.87 | 35% 1.50 |

**Guilds** in a winning city against chance, without add-ons: Menders’ Guild 1.88, Builders’ Guild 1.53, Weavers’ Guild 1.33, Magistrates’ Guild 1.29, Shipwrights’ Guild 1.28, Merchants’ Guild 1.19, Scholars’ Guild 1.17, Hauliers’ Guild 1.15, Inventors’ Guild 1.14, Tacticians’ Guild 0.84.

**Notables hired** (all three add-ons): Nesi the Scribe 1.72, Philo the Surveyor 1.66, Daxos the Wheelwright 1.62, Tirza the High Priestess 1.23, Mahala the Artisan 1.23, Iris the Painter 1.18, Thea the Sage 1.14, Zaria the Heiress 1.07, Selka the Librarian 1.05, Rekhmi the Foreman 1.04, Bato the Veteran 1.03, Korinna the General 1.02, Tabit the Cloth Merchant 0.97, Obed the Carter 0.96, Baruk the Treasurer 0.96, Arion the Poet 0.93, Melita the Potter 0.92, Sabu the Tax Collector 0.90, Crito the Banker 0.89, Varro the Guild Clerk 0.88, Gorgo the Auctioneer 0.86, Damaris the Orator 0.85, Hori the Overseer 0.84, Merit the Mason 0.82, Tarik the Captain 0.80, Naukos the Harbor Master 0.79, Ione the Tutor 0.79, Yarhib the Caravan Master 0.79, Iksos the Drummer 0.75, Lysa the Quartermaster 0.73, Dromo the Armorer 0.73, Hesper the Builder 0.64.

**Back alley cards built** (all three): Forgers’ Den 1.71, Mask Maker 1.64, Copyists’ Attic 1.50, Black Caravan 1.37, Quiet Inn 1.31, Grave Robbers 1.30, Secret Treaty 1.27, Hired Blades 1.23, Kingpin’s Table 1.19, Beggars’ Court 1.17, Hidden Vault 1.15, Safe House 1.11, Smugglers’ Cove 1.11, Back Gate 1.11, Night Market 1.05, Knife Fighters 1.05, Protection Racket 1.00, Loan Shark 0.98, Dice Cellar 0.95, The Fence 0.94, Rat Runners 0.93, Bribed Clerk 0.92, Smugglers’ Council 0.89, Shadow Army 0.89, Masked Ball 0.88, Pawnshop 0.79, Black Ledger 0.75.

**Works joined** (all three): Royal Archive 1.11, Stone Calendar 1.11, Temple Quarter 1.07, Great Canal 1.07, City Mint 1.05, Colossal Gate 1.01, Triumphal Arch 1.00, City Granary 1.00, Festival Grounds 1.00, Long Wall 0.98, Hall of Ages 0.97, Harbor Wall 0.96, Grand Road 0.94, Treasury of Nations 0.94, Great Assembly 0.90.

**What a notable is worth**: the same 60 starts played out with that notable hired before Age I, against selling one for 3 coins. Points gained: Korinna the General 4.6, Obed the Carter 4.1, Mahala the Artisan 3.6, Tirza the High Priestess 3.6, Iris the Painter 3.6, Ione the Tutor 3.3, Philo the Surveyor 3.1, Daxos the Wheelwright 2.8, Lysa the Quartermaster 2.7, Bato the Veteran 2.6, Nesi the Scribe 2.2, Crito the Banker 2.2, Tabit the Cloth Merchant 2.2, Rekhmi the Foreman 2.1, Tarik the Captain 1.9, Sabu the Tax Collector 1.8, Varro the Guild Clerk 1.7, Zaria the Heiress 1.6, Arion the Poet 1.4, Melita the Potter 1.4, Yarhib the Caravan Master 1.3, Gorgo the Auctioneer 1.2, Merit the Mason 1.2, Baruk the Treasurer 1.1, Iksos the Drummer 1.1, Hesper the Builder 0.8, Naukos the Harbor Master 0.7, Damaris the Orator 0.6, Selka the Librarian 0.4, Hori the Overseer 0.4, Thea the Sage 0.4, Dromo the Armorer 0.1.

**How often a back alley card is built** when it has been dealt (Back Alleys only): Rat Runners 89%, Hidden Vault 85%, Smugglers’ Cove 85%, Kingpin’s Table 83%, Night Market 82%, Knife Fighters 81%, Black Caravan 80%, Masked Ball 80%, Black Ledger 77%, Hired Blades 75%, Secret Treaty 74%, Smugglers’ Council 74%, Bribed Clerk 73%, Shadow Army 72%, Mask Maker 69%, Pawnshop 68%, Grave Robbers 64%, Dice Cellar 63%, Copyists’ Attic 56%, Protection Racket 42%, Safe House 40%, Forgers’ Den 38%, Loan Shark 36%, The Fence 29%, Beggars’ Court 21%, Back Gate 18%, Quiet Inn 18%.

**The same with all three add-ons:** Masked Ball 90%, Kingpin’s Table 87%, Black Caravan 87%, Rat Runners 84%, Hidden Vault 82%, Shadow Army 79%, Smugglers’ Cove 74%, Mask Maker 73%, Night Market 73%, Black Ledger 73%, Grave Robbers 70%, Knife Fighters 69%, Smugglers’ Council 68%, Copyists’ Attic 67%, Secret Treaty 65%, Protection Racket 65%, Dice Cellar 59%, Pawnshop 57%, Hired Blades 55%, Loan Shark 55%, Bribed Clerk 55%, Forgers’ Den 43%, Safe House 42%, The Fence 38%, Quiet Inn 19%, Beggars’ Court 19%, Back Gate 19%.

**How often a notable is hired** by a player who kept it in the draft (Notables only; one of the four is never used, so three in four is the most on average): Obed the Carter 100%, Rekhmi the Foreman 94%, Iris the Painter 89%, Lysa the Quartermaster 87%, Korinna the General 85%, Mahala the Artisan 84%, Thea the Sage 78%, Melita the Potter 77%, Crito the Banker 72%, Sabu the Tax Collector 72%, Selka the Librarian 67%, Tarik the Captain 64%, Arion the Poet 54%, Varro the Guild Clerk 52%, Hori the Overseer 50%, Zaria the Heiress 50%, Tirza the High Priestess 49%, Gorgo the Auctioneer 49%, Bato the Veteran 49%, Damaris the Orator 48%, Iksos the Drummer 47%, Ione the Tutor 39%, Dromo the Armorer 39%, Naukos the Harbor Master 37%, Philo the Surveyor 36%, Tabit the Cloth Merchant 33%, Nesi the Scribe 31%, Daxos the Wheelwright 30%, Baruk the Treasurer 20%, Merit the Mason 13%, Yarhib the Caravan Master 3%, Hesper the Builder 0%.

How to read it: the reports are made on deals that were not used for tuning. Over all sizes together no board side is below 0.61 or above 1.45 in any column.
In smaller samples (60 to 120 games a size, as in the test run) single boards do land outside 0.6 to 1.5 by chance.

**Not solved**: players who lean to science win somewhat more than their share, most of all with all three add-ons (1.09 without add-ons, 1.38 with all three; table of leanings), because there are more signs about.
The leaning is dealt out before the game, so this is a real edge, not only a matter of who ends up with the cards. The mask cards and sign notables show it too. Win shares of single cards are
otherwise partly the other way round: a player who wins wars has neighbours with defeats, so the Menders’ Guild looks stronger than it is.

**Speed** in jsc: a game of 7 computer players with all add-ons: 36 ms (middle one of 12), fastest 19 ms. That was with many other programs running; over 300 games on a quieter machine it was about 9 ms, and about 3 ms without add-ons.

## Card lists (made from the data)

Copies = the player counts from which a copy is in the deck.

**Age I**

| Id | Name | Cost | Copies | |
| --- | --- | --- | --- | --- |
| `f_wood` | Woodcutter | free | 3 6 | Makes 1 wood for every build. Neighbors can buy it. |
| `f_clay` | Clay Pit | free | 3 5 | Makes 1 clay for every build. Neighbors can buy it. |
| `f_stone` | Quarry | free | 3 4 | Makes 1 stone for every build. Neighbors can buy it. |
| `f_iron` | Iron Mine | free | 3 7 | Makes 1 iron for every build. Neighbors can buy it. |
| `f_hill` | Hill Camp | 1 | 3 | Makes 1 wood or stone for every build. Neighbors can buy it. |
| `f_redpit` | Red Earth Diggings | 1 | 3 | Makes 1 clay or iron for every build. Neighbors can buy it. |
| `f_river` | River Camp | 1 | 4 | Makes 1 wood or clay for every build. Neighbors can buy it. |
| `f_cliff` | Cliff Face | 1 | 5 | Makes 1 stone or iron for every build. Neighbors can buy it. |
| `f_valley` | Valley Works | 1 | 6 | Makes 1 clay or stone for every build. Neighbors can buy it. |
| `f_forge` | Forest Forge | 1 | 7 | Makes 1 wood or iron for every build. Neighbors can buy it. |
| `f_glass` | Glassblower | free | 3 5 | Makes 1 glass for every build. Neighbors can buy it. |
| `f_press` | Papyrus Press | free | 3 4 | Makes 1 papyrus for every build. Neighbors can buy it. |
| `f_loom` | Weaving Shed | free | 3 6 | Makes 1 linen for every build. Neighbors can buy it. |
| `f_altar` | Altar | free | 3 5 | Worth 2 points. Later you can build Temple for free. |
| `f_baths` | Bathhouse | S | 3 7 | Worth 3 points. Later you can build Aqueduct for free. |
| `f_amphi` | Amphitheater | C | 3 6 | Worth 3 points. Later you can build Statue for free. |
| `f_fount` | Fountain | I | 4 7 | Worth 3 points. |
| `f_left` | Left Bank Depot | 1 | 3 7 | Buying wood, clay, stone and iron from your left neighbor costs you 1 coin a unit. Later you can build Caravanserai for free. |
| `f_right` | Right Bank Depot | 1 | 3 6 | Buying wood, clay, stone and iron from your right neighbor costs you 1 coin a unit. Later you can build Caravanserai for free. |
| `f_customs` | Customs House | 1 | 3 6 | Buying glass, papyrus and linen from either neighbor costs you 1 coin a unit. Later you can build Forum for free. |
| `f_tavern` | Tavern | free | 4 5 7 | Take 5 coins. |
| `f_watch` | Watchtower | C | 3 6 | 1 shield. Later you can build City Walls for free. |
| `f_stable` | Stable | W | 3 4 | 1 shield. Later you can build Horse Breeders for free. |
| `f_garr` | Garrison | I | 3 5 | 1 shield. Later you can build Parade Ground for free. |
| `f_scribe` | Scribe Hall | L | 3 5 | 1 Letters science sign. Later you can build Courthouse and Library for free. |
| `f_tinker` | Tinker’s Shop | P | 3 4 | 1 Measure science sign. Later you can build Archery Range and Laboratory for free. |
| `f_wheelw` | Wheelwright | G | 3 7 | 1 Craft science sign. Later you can build School for free. |

**Age II**

| Id | Name | Cost | Copies | |
| --- | --- | --- | --- | --- |
| `f_sawmill` | Sawmill | 1 | 3 4 | Makes 2 wood for every build. Neighbors can buy it. |
| `f_brick` | Brickyard | 1 | 3 6 | Makes 2 clay for every build. Neighbors can buy it. |
| `f_cliffq` | Cliff Quarry | 1 | 3 7 | Makes 2 stone for every build. Neighbors can buy it. |
| `f_smelter` | Smelter | 1 | 3 5 | Makes 2 iron for every build. Neighbors can buy it. |
| `f_kiln` | Glass Kiln | free | 3 6 | Makes 1 glass for every build. Neighbors can buy it. |
| `f_loft` | Drying Loft | free | 3 5 | Makes 1 papyrus for every build. Neighbors can buy it. |
| `f_spin` | Spinning Hall | free | 3 4 | Makes 1 linen for every build. Neighbors can buy it. |
| `f_court` | Courthouse | WWL | 3 5 | Worth 4 points. Later you can build Senate for free. Free if you have Scribe Hall. |
| `f_statue` | Statue | CCI | 3 6 | Worth 4 points. Later you can build Grand Gardens for free. Free if you have Amphitheater. |
| `f_temple` | Temple | SPG | 3 7 | Worth 4 points. Later you can build Pantheon for free. Free if you have Altar. |
| `f_aqued` | Aqueduct | SSCW | 3 | Worth 5 points. Free if you have Bathhouse. |
| `f_rostrum` | Rostrum | SWI | 4 | Worth 4 points. Later you can build Senate for free. |
| `f_forum` | Forum | 2 C | 3 5 7 | Makes 1 glass, papyrus or linen for every build. Neighbors can’t buy it. Later you can build Lighthouse for free. Free if you have Customs House. |
| `f_carav` | Caravanserai | 2 L | 3 4 6 | Makes 1 wood, clay, stone or iron for every build. Neighbors can’t buy it. Later you can build Port for free. Free if you have Left Bank Depot or Right Bank Depot. |
| `f_porters` | Porters’ Yard | free | 3 6 | Take 1 coin for each brown card in your city and both neighbors’ cities. |
| `f_fair` | Artisans’ Fair | free | 4 7 | Take 2 coins for each grey card in your city and both neighbors’ cities. |
| `f_walls` | City Walls | SSC | 3 5 | 2 shields. Later you can build Fortress for free. Free if you have Watchtower. |
| `f_horse` | Horse Breeders | WWC | 3 6 | 2 shields. Later you can build Arena for free. Free if you have Stable. |
| `f_archery` | Archery Range | SWI | 3 5 | 2 shields. Later you can build Siege Workshop for free. Free if you have Tinker’s Shop. |
| `f_parade` | Parade Ground | CIG | 4 6 7 | 2 shields. Later you can build Circus for free. Free if you have Garrison. |
| `f_libr` | Library | WCP | 3 7 | 1 Letters science sign. Later you can build University for free. Free if you have Scribe Hall. |
| `f_lab` | Laboratory | SSG | 3 5 | 1 Measure science sign. Later you can build Observatory for free. Free if you have Tinker’s Shop. |
| `f_infirm` | Infirmary | CIL | 3 7 | 1 Measure science sign. |
| `f_school` | School | WL | 3 4 | 1 Craft science sign. Later you can build Study Hall for free. Free if you have Wheelwright. |

**Age III**

| Id | Name | Cost | Copies | |
| --- | --- | --- | --- | --- |
| `f_senate` | Senate | CCIP | 3 5 | Worth 5 points. Free if you have Courthouse or Rostrum. |
| `f_garden` | Grand Gardens | WWCL | 3 4 | Worth 5 points. Free if you have Statue. |
| `f_panth` | Pantheon | SSGIL | 3 6 | Worth 7 points. Free if you have Temple. |
| `f_palace` | Palace | SSWGPL | 3 7 | Worth 8 points. |
| `f_town` | Town Hall | IICCW | 3 4 6 | Worth 6 points. |
| `f_obelisk` | Obelisk | SSSI | 5 | Worth 5 points. |
| `f_lhouse` | Lighthouse | SG | 3 6 | Take 1 coin for each yellow card in your city. At the end: 1 point for each yellow card in your city. Free if you have Forum. |
| `f_port` | Port | WWP | 3 5 | Take 1 coin for each brown card in your city. At the end: 1 point for each brown card in your city. Free if you have Caravanserai. |
| `f_arena` | Arena | CCSI | 3 7 | Take 1 coin for each wonder stage built on your board. At the end: 2 points for each wonder stage built on your board. Free if you have Horse Breeders. |
| `f_chamber` | Chamber of Commerce | CCP | 4 6 | Take 2 coins for each grey card in your city. At the end: 2 points for each grey card in your city. |
| `f_armory` | Armory | IIL | 7 | Take 1 coin for each red card in your city. At the end: 1 point for each red card in your city. |
| `f_fort` | Fortress | SSSCL | 3 4 | 3 shields. Free if you have City Walls. |
| `f_siege` | Siege Workshop | WWWI | 3 5 7 | 3 shields. Free if you have Archery Range. |
| `f_arsenal` | Arsenal | IICCG | 3 6 | 3 shields. |
| `f_circus` | Circus | CSW | 4 5 | 3 shields. Free if you have Parade Ground. |
| `f_praet` | Praetorium | 6 | 7 | 3 shields. |
| `f_observ` | Observatory | SSPG | 3 4 | 1 Measure science sign. Free if you have Laboratory. |
| `f_univ` | University | CWLG | 3 6 | 1 Letters science sign. Free if you have Library. |
| `f_lyceum` | Lyceum | CCSP | 3 7 | 1 Letters science sign. |
| `f_study` | Study Hall | WWIL | 3 5 | 1 Craft science sign. Free if you have School. |
| `f_engine` | Engineers’ Yard | IIWG | 3 | 1 Craft science sign. |

**Guilds (n + 2 dealt into Age III)**

| Id | Name | Cost | |
| --- | --- | --- | --- |
| `f_g_haul` | Hauliers’ Guild | SSCGL | At the end: 1 point for each brown card in your two neighbors’ cities. |
| `f_g_weave` | Weavers’ Guild | WWCI | At the end: 2 points for each grey card in your two neighbors’ cities. |
| `f_g_merch` | Merchants’ Guild | CWGP | At the end: 1 point for each yellow card in your two neighbors’ cities. |
| `f_g_magis` | Magistrates’ Guild | WWCP | At the end: 1 point for each blue card in your two neighbors’ cities. |
| `f_g_schol` | Scholars’ Guild | IIWGL | At the end: 1 point for each green card in your two neighbors’ cities. |
| `f_g_tact` | Tacticians’ Guild | SSIP | At the end: 1 point for each red card in your two neighbors’ cities. |
| `f_g_mend` | Menders’ Guild | CCWGL | At the end: 1 point for each defeat token your two neighbors have. |
| `f_g_ship` | Shipwrights’ Guild | WWWGP | At the end: 1 point for each brown, grey and purple card in your city. |
| `f_g_build` | Builders’ Guild | SSCCG | At the end: 1 point for each wonder stage built by you and both neighbors. |
| `f_g_invent` | Inventors’ Guild | WWIIP | At the end, counts as 1 more science sign of any kind. The best one is picked for you. |

**Back Alleys**

| Id | Name | Cost | |
| --- | --- | --- | --- |
| `y_dice` | Dice Cellar | free | Take 5 coins. Each neighbor loses 1 coin. For each coin they don’t pay, they take a debt token (−1 point). |
| `y_cove` | Smugglers’ Cove | free | Buying any resource from your left neighbor costs you 1 coin a unit. Take 2 coins. |
| `y_market` | Night Market | free | Buying any resource from your right neighbor costs you 1 coin a unit. Take 2 coins. |
| `y_blades` | Hired Blades | 2 L | 2 shields. |
| `y_lodge` | Quiet Inn | free | You sit out the war at the end of this age. Your two neighbors face each other instead. Worth 2 points. |
| `y_masks` | Mask Maker | 2 WG | At the end, copies 1 science sign from a neighbor’s green cards. The best one is picked for you. |
| `y_beggar` | Beggars’ Court | 1 | Every other player loses 1 coin. For each coin they don’t pay, they take a debt token (−1 point). Worth 3 points. |
| `y_pawn` | Pawnshop | free | Take 7 coins. You take 1 debt token (−1 point). |
| `y_gate` | Back Gate | free | Take 1 coin from the bank for each resource a neighbor buys from you. Worth 1 point. |
| `y_shark` | Loan Shark | 1 I | Each neighbor loses 2 coins. For each coin they don’t pay, they take a debt token (−1 point). Worth 3 points. |
| `y_knives` | Knife Fighters | 2 IC | 3 shields. |
| `y_safe` | Safe House | WP | You sit out the war at the end of this age. Your two neighbors face each other instead. Worth 4 points. |
| `y_attic` | Copyists’ Attic | 3 CCPL | At the end, copies 1 science sign from a neighbor’s green cards. The best one is picked for you. |
| `y_graves` | Grave Robbers | 1 SW | Build a card from the discard pile for free. |
| `y_fence` | The Fence | 1 | Each sale brings you 2 more coins. Worth 2 points. |
| `y_black` | Black Caravan | G | Makes 1 of any resource for every build. Neighbors can’t buy it. Worth 1 point. |
| `y_clerk` | Bribed Clerk | L | Your wonder stages cost 2 resources less. Worth 2 points. |
| `y_racket` | Protection Racket | CI | Each neighbor loses 1 coin for each wonder stage they have. For each coin they don’t pay, they take a debt token (−1 point). Worth 3 points. |
| `y_council` | Smugglers’ Council | 2 SG | Every other player loses 2 coins. For each coin they don’t pay, they take a debt token (−1 point). Worth 4 points. |
| `y_army` | Shadow Army | 3 IWL | 5 shields. |
| `y_treaty` | Secret Treaty | WGP | You sit out the war at the end of this age. Your two neighbors face each other instead. Worth 5 points. |
| `y_forger` | Forgers’ Den | 2 SSPGL | At the end, copies 1 science sign from a neighbor’s green cards. The best one is picked for you. |
| `y_vault` | Hidden Vault | SSC | Worth 2 points. At the end: 1 point for every 4 coins you have. |
| `y_ledger` | Black Ledger | 1 CL | Each neighbor loses 1 coin for each victory token they have. For each coin they don’t pay, they take a debt token (−1 point). Worth 4 points. |
| `y_ball` | Masked Ball | GPLC | Worth 6 points. |
| `y_king` | Kingpin’s Table | 3 WCL | Worth 1 point. At the end: 2 points for each dark card in your city. |
| `y_rats` | Rat Runners | 1 IC | Worth 2 points. At the end: 1 point for each dark card in your two neighbors’ cities. |

**Notables**

| Id | Name | Cost | |
| --- | --- | --- | --- |
| `n_mason` | Merit the Mason | 1 | Your wonder stages cost 2 resources less. |
| `n_build` | Hesper the Builder | 2 | Your blue cards cost 2 resources less. |
| `n_smith` | Dromo the Armorer | free | Your red cards cost 2 resources less. |
| `n_tutor` | Ione the Tutor | 2 | Your green cards cost 1 resource less. |
| `n_clerk` | Varro the Guild Clerk | 1 | Your purple cards cost 2 resources less. At the end: 1 point for each purple card in your city. |
| `n_capt` | Tarik the Captain | 1 | 1 shield. |
| `n_gen` | Korinna the General | 4 | 2 shields. |
| `n_vet` | Bato the Veteran | 1 | Take 2 coins. Your defeat tokens cost you no points. |
| `n_scribe` | Nesi the Scribe | 4 | 1 Letters science sign. |
| `n_survey` | Philo the Surveyor | 4 | 1 Measure science sign. |
| `n_wright` | Daxos the Wheelwright | 4 | 1 Craft science sign. |
| `n_sage` | Thea the Sage | 1 | At the end: 6 points for each full set of three different science signs you have. |
| `n_bank` | Crito the Banker | free | Take 6 coins. |
| `n_tax` | Sabu the Tax Collector | 1 | Take 3 coins each time you build a yellow card from now on. |
| `n_fore` | Rekhmi the Foreman | 1 | Take 3 coins each time you build a wonder stage from now on. |
| `n_quart` | Lysa the Quartermaster | 1 | Take 3 coins for each victory token you win from now on. |
| `n_auct` | Gorgo the Auctioneer | free | Take 3 coins. Each sale brings you 2 more coins. |
| `n_carav` | Yarhib the Caravan Master | 1 | Buying wood, clay, stone and iron from either neighbor costs you 1 coin a unit. |
| `n_cloth` | Tabit the Cloth Merchant | free | Buying glass, papyrus and linen from either neighbor costs you 1 coin a unit. Take 2 coins. |
| `n_cart` | Obed the Carter | 4 | Makes 1 wood, clay, stone or iron for every build. Neighbors can’t buy it. |
| `n_artis` | Mahala the Artisan | 4 | Makes 1 glass, papyrus or linen for every build. Neighbors can’t buy it. |
| `n_orator` | Damaris the Orator | 1 | At the end: 1 point for each blue card in your city. |
| `n_libr` | Selka the Librarian | free | At the end: 1 point for each green card in your city. |
| `n_harbor` | Naukos the Harbor Master | 1 | At the end: 1 point for each yellow card in your city. |
| `n_drum` | Iksos the Drummer | 1 | At the end: 1 point for each red card in your city. |
| `n_over` | Hori the Overseer | 1 | At the end: 1 point for each brown card in your city. |
| `n_potter` | Melita the Potter | 1 | Worth 1 point. At the end: 2 points for each grey card in your city. |
| `n_priest` | Tirza the High Priestess | 3 | At the end: 2 points for each wonder stage built on your board. |
| `n_poet` | Arion the Poet | 1 | Worth 1 point. At the end: 1 point for each victory token you have. |
| `n_treas` | Baruk the Treasurer | 1 | At the end: 1 point for every 4 coins you have. |
| `n_paint` | Iris the Painter | 3 | At the end: 1 point for each different color of card in your city. |
| `n_heir` | Zaria the Heiress | 1 | Take 3 coins each time you build a card for free through another card from now on. |

**Great Works**

| Id | Age | Name | |
| --- | --- | --- | --- |
| `k_road` | 1 | Grand Road | Joining costs 2 coins. If it is finished, everyone who joined gets this: Buying wood, clay, stone and iron from either neighbor costs you 1 coin a unit. If it fails, those who joined get their coins back and everyone else loses 2 coins, or takes a debt token (−1 point) for each coin not paid. |
| `k_wall` | 1 | Harbor Wall | Joining costs 2 coins. If it is finished, everyone who joined gets this: 1 shield. If it fails, those who joined get their coins back and everyone else loses 2 coins, or takes a debt token (−1 point) for each coin not paid. |
| `k_grain` | 1 | City Granary | Joining costs 1 coin. If it is finished, everyone who joined gets this: Take 6 coins. If it fails, those who joined get their coins back and everyone else loses 2 coins, or takes a debt token (−1 point) for each coin not paid. |
| `k_fair` | 1 | Festival Grounds | Joining costs 1 coin. If it is finished, everyone who joined gets this: Worth 3 points. If it fails, those who joined get their coins back and everyone else takes 1 debt token (−1 point). |
| `k_calend` | 1 | Stone Calendar | Joining costs 3 coins. If it is finished, everyone who joined gets this: 1 Measure science sign. If it fails, those who joined get their coins back and everyone else takes 1 debt token (−1 point). |
| `k_canal` | 2 | Great Canal | Joining costs 3 coins. If it is finished, everyone who joined gets this: Makes 1 of any resource for every build. Neighbors can’t buy it. Worth 2 points. If it fails, those who joined get their coins back and everyone else loses 4 coins, or takes a debt token (−1 point) for each coin not paid. |
| `k_long` | 2 | Long Wall | Joining costs 3 coins. If it is finished, everyone who joined gets this: 2 shields. If it fails, those who joined get their coins back and everyone else loses 4 coins, or takes a debt token (−1 point) for each coin not paid. |
| `k_mint` | 2 | City Mint | Joining costs 2 coins. If it is finished, everyone who joined gets this: Take 9 coins. If it fails, those who joined get their coins back and everyone else loses 3 coins, or takes a debt token (−1 point) for each coin not paid. |
| `k_temple` | 2 | Temple Quarter | Joining costs 3 coins. If it is finished, everyone who joined gets this: Worth 5 points. If it fails, those who joined get their coins back and everyone else takes 2 debt tokens (−1 point each). |
| `k_archive` | 2 | Royal Archive | Joining costs 4 coins. If it is finished, everyone who joined gets this: At the end, counts as 1 more science sign of any kind. The best one is picked for you. If it fails, those who joined get their coins back and everyone else takes 2 debt tokens (−1 point each). |
| `k_gate` | 3 | Colossal Gate | Joining costs 4 coins. If it is finished, everyone who joined gets this: Worth 7 points. If it fails, those who joined get their coins back and everyone else takes 3 debt tokens (−1 point each). |
| `k_hall` | 3 | Hall of Ages | Joining costs 3 coins. If it is finished, everyone who joined gets this: At the end: 2 points for each wonder stage built on your board. If it fails, those who joined get their coins back and everyone else loses 6 coins, or takes a debt token (−1 point) for each coin not paid. |
| `k_arch` | 3 | Triumphal Arch | Joining costs 3 coins. If it is finished, everyone who joined gets this: Worth 2 points. At the end: 1 point for each victory token you have. If it fails, those who joined get their coins back and everyone else loses 6 coins, or takes a debt token (−1 point) for each coin not paid. |
| `k_vault` | 3 | Treasury of Nations | Joining costs 2 coins. If it is finished, everyone who joined gets this: Take 6 coins. Worth 3 points. If it fails, those who joined get their coins back and everyone else loses 5 coins, or takes a debt token (−1 point) for each coin not paid. |
| `k_forum` | 3 | Great Assembly | Joining costs 3 coins. If it is finished, everyone who joined gets this: Worth 1 point. At the end: 1 point for each blue card in your city. If it fails, those who joined get their coins back and everyone else takes 3 debt tokens (−1 point each). |

**Boards**

| Board | Home | Stages |
| --- | --- | --- |
| `v_pyr_s` The Pyramids, sun side | S | **CC** Worth 3 points. · **SSS** Worth 6 points. · **SSSP** Worth 9 points. |
| `v_pyr_m` The Pyramids, moon side | S | **WW** Worth 2 points. · **CCI** Your wonder stages cost 1 resource less. Worth 4 points. · **SSSS** Worth 6 points. · **SSSGL** Worth 9 points. |
| `v_col_s` The Colossus, sun side | C | **II** Worth 3 points. · **CCC** 2 shields. · **CCGL** Worth 7 points. |
| `v_col_m` The Colossus, moon side | C | **WWI** 1 shield. Take 1 coin for each victory token you win from now on. Worth 2 points. · **CCCIL** 2 shields. Worth 3 points. |
| `v_lig_s` The Great Lighthouse, sun side | W | **SS** Worth 3 points. · **WWG** Makes 1 wood, clay, stone or iron for every build. Neighbors can’t buy it. Worth 3 points. · **SSII** Worth 7 points. |
| `v_lig_m` The Great Lighthouse, moon side | W | **CC** Take 1 coin from the bank for each resource a neighbor buys from you. Worth 1 point. · **WWI** Makes 1 glass, papyrus or linen for every build. Neighbors can’t buy it. Worth 1 point. · **SSLP** At the end: 1 point for each yellow card in your city and both neighbors’ cities. |
| `v_gar_s` The Hanging Gardens, sun side | C | **WW** Worth 3 points. · **CCP** In every age you also play your last card instead of discarding it. Worth 1 point. · **CCCL** Worth 7 points. |
| `v_gar_m` The Hanging Gardens, moon side | C | **II** Worth 3 points. · **CCL** The card you use for this stage is also put to work in your city for free. Worth 1 point. · **CCWG** The card you use for this stage is also put to work in your city for free. Worth 3 points. |
| `v_lib_s` The Great Library, sun side | P | **WW** Worth 3 points. · **SS** Your green cards cost 2 resources less. Worth 4 points. · **WWP** Worth 7 points. |
| `v_lib_m` The Great Library, moon side | P | **CC** Take 3 coins. Worth 1 point. · **SSG** At the end, counts as 1 more science sign of any kind. The best one is picked for you. · **WWLP** Worth 2 points. At the end: 1 point for each green card in your city. |
| `v_mau_s` The Mausoleum, sun side | G | **CC** Worth 3 points. · **IIL** Build a card from the discard pile for free. Worth 2 points. · **CCGP** Worth 7 points. |
| `v_mau_m` The Mausoleum, moon side | G | **II** Worth 3 points. · **CCP** Build a card from the discard pile for free. Worth 2 points. · **SSGL** Build a card from the discard pile for free. Worth 3 points. |
| `v_art_s` Temple of Artemis, sun side | L | **SS** Worth 3 points. · **WWG** Take 9 coins. · **CCLP** Worth 7 points. |
| `v_art_m` Temple of Artemis, moon side | L | **WW** Take 6 coins. Worth 1 point. · **CCG** Each sale brings you 2 more coins. Worth 3 points. · **SSLP** Worth 5 points. At the end, your coins are worth 1 point for every 2 coins instead of every 3. |
| `v_zeu_s` Statue of Zeus, sun side | I | **WW** Worth 3 points. · **SS** Once in every age you may build a card for free. Worth 4 points. · **IIGP** Worth 7 points. |
| `v_zeu_m` Statue of Zeus, moon side | I | **CC** Worth 3 points. · **SSW** 1 shield. Your defeat tokens cost you no points. Worth 2 points. · **IIIP** Worth 4 points. At the end: 1 point for each victory token you have. |
| `v_cir_s` Circus Maximus, sun side | S | **CC** Worth 3 points. · **SSW** 1 shield. Worth 3 points. · **SSGL** 1 shield. Worth 5 points. |
| `v_cir_m` Circus Maximus, moon side | S | **CCW** 1 shield. Worth 2 points. · **SSSGI** Worth 3 points. At the end: 1 point for each wonder stage built by you and both neighbors. |
| `v_app_s` The Appian Way, sun side | I | **WW** Worth 3 points. · **CCI** Take 6 coins. Each neighbor loses 2 coins. With Back Alleys or Great Works, for each coin they don’t pay, they take a debt token (−1 point). Worth 1 point. · **IISL** Worth 7 points. |
| `v_app_m` The Appian Way, moon side | I | **W** Worth 2 points. · **CC** Buying wood, clay, stone and iron from either neighbor costs you 1 coin a unit. Worth 1 point. · **SSI** Take 4 coins. Each neighbor loses 2 coins. With Back Alleys or Great Works, for each coin they don’t pay, they take a debt token (−1 point). Worth 2 points. · **IILG** Worth 8 points. |
| `v_pir_s` The Piraeus, sun side | W | **CC** Worth 3 points. · **WS** Buying any resource from either neighbor costs you 1 coin a unit. Worth 2 points. · **WWGP** Worth 7 points. |
| `v_pir_m` The Piraeus, moon side | W | **CC** Makes 1 glass, papyrus or linen for every build. Neighbors can’t buy it. Worth 1 point. · **WWI** You may swap one of your brown or grey cards for a brown or grey card of a neighbor. Worth 3 points. · **SSGP** Worth 7 points. |
| `v_sph_s` The Sphinx, sun side | G | **CC** Worth 3 points. · **SSI** At the end, counts as 1 more science sign of any kind. The best one is picked for you. · **SSGP** Worth 7 points. |
| `v_sph_m` The Sphinx, moon side | G | **WW** Worth 3 points. · **CCS** At the end, copies 1 science sign from a neighbor’s green cards. The best one is picked for you. · **SSIL** Worth 2 points. At the end, copies 1 purple card of a neighbor as if it were yours. The best one is picked for you. |
