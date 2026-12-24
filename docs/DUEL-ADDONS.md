# Duel add-ons

Optional rules for the two-player duel. Each is a bit of `G.x` (and `S.x`), and any mix can be played:

| bit | name | in short |
|---|---|---|
| 1 | Oracle | Omens put gods in a shrine during Age I; from Age II either player may pay a god to act. Sanctuaries take the place of the guilds. |
| 2 | Council | Envoys put markers in six chambers. Whoever holds a chamber has its law. Hold all six and win. Schemers bring secret plots. |

With no add-on the duel is byte for byte the game it always was (`tests/run_golden.py` proves it).

Rules and numbers: `src/duel.addons.js` (`EX`). Screens: `src/marvels.src.html`, from the comment "the duel's add-ons" on. Tests: `tests/run_addons.py`.

## Rules: Oracle

- **Age I.** One omen of each of the five orders (Knowledge, Trade, City, Stone, War) lies on a face-down card. Turn such a card up, by taking
  what covers it, and the omen is yours: look at two gods of its order, put one face down in one of the six places of the shrine. The other goes back
  under its order's gods.
- **Prices.** The places cost player 1 3, 4, 5, 6, 7, 8 coins and player 2 the same row backwards (`PRICE`). So where a god lies is
  as much of a decision as which god it is.
- **Age II.** The shrine opens: every god turns up, and an empty place gets a god that is still in the box. Three offerings (2, 3, 4 coins: `OFFERS`)
  lie on face-down cards. An offering pays part of one call; no change is given.
- **A call.** From Age II on, instead of taking a card, a player may pay a place and use its god. Each god answers once in the game. The pyramid
  stays as it is, so a call is also a way to make the other player move.
- **Sanctuaries.** Three of five are mixed into Age III instead of guilds. 1, 2 or 3 of them are worth 5, 12 or 21 points (`SCT_VP`). Free
  for whoever found the omen of the same order.
- A god can't be called on when it could do nothing (`callStop` says why).

| order | gods |
|---|---|
| Knowledge | Thoth: a progress token from the board. Seshat: 2 points per different science symbol at the end. Lethe: discard a rival green card. |
| Trade | Hermes: half the rival's coins, 8 at most. Lakshmi: 1 coin per card or wonder built from now on. Njord: missing resources cost 1. |
| City | Hestia: 2 points per blue card, 12 at most. Janus: build an open card for free. Concordia: 3 points per set of blue, green, red, yellow. |
| Stone | Ptah: build a wonder without a card, 2 fewer resources. Hephaestus: a built wonder's powers again. Poseidon: an unbuilt rival wonder is gone, and take 4 coins. |
| War | Ares: 1 shield per red card, 3 at most. Nike: conflict points count twice. Eirene: the pawn goes back to the middle, only from behind. |

## Rules: Council

- **Six chambers in a row**: Works, Letters (City), Grain, Harbour (Trade), Walls, Spears (War). Each has a law of its pair; two of the six are
  face down until somebody holds that chamber. Most markers holds it; on a tie nobody does.
- **Envoys.** 13 cards: 4, 5 and 4 of them take places in the three ages (`PER_AGE`). They never take the place of a green card,
  so all of science is always in the game. An envoy costs 1 coin and 1 more for each envoy the player already has.
  - A **speaker** of a pair adds 2 markers to a chamber of that pair, or 1 to any other. Two speakers without a pair add 1 marker to each of 2 chambers.
  - A **schemer** moves one rival marker to the chamber next to it, or looks at 2 plots and keeps 1, face down.
- **Plots.** Prepare a plot by giving up an open card, for the coins it would sell for. At the start of a later turn, spring it: it happens on
  top of the turn.
- **Looting marks.** With the Council, the conflict pawn's marks cost the loser 1 and 2 markers (the attacker chooses) instead of 2 and 5 coins. With no
  markers left they cost coins as always.
- **The end.** Each chamber held is worth 2 points (`HALL_VP`). **Holding all six at once wins the game.**

| laws | |
|---|---|
| City | Builders' Law: blue cards and wonders need 1 fewer resource. Law of Letters: a seventh science symbol, the Star. Law of Crowns: 1 point per blue card. Law of Seats: chambers held are worth 1 more. |
| Trade | Grain Law: selling pays 2 more. Law of Weights: missing resources cost 1 less, never under 1. Mint Law: 1 point per 2 coins. |
| War | Levy Law: red cards give 1 more shield. Law of Ramparts: the rival's red cards give 1 less. Law of Spoils: 3 coins per red card. |

Plots: Night March (pawn 3 spaces), Cooked Books (6 coins), Forged Deed (a brown or grey card), Whispers (3 markers), Full Gallery (1 marker in 3
chambers), Double Agent (swap the markers of a chamber), Secret Pupil (1 of 2 progress tokens not in play), Stolen Plans (a wonder for free).

## State: `S.X`, only when `S.x` is set

- `A`, `B`: `om` omens, `off` offerings, `gods` called, `sct` sanctuaries, `env` envoys, `plots` `[{id,p}]` (`p` prepared).
- Oracle: `dk` the orders' decks, `sh` six places `{g,o,by,up,used}`, `on` what lies on which card (`{slot: 'K'|2}`).
- Council: `env` envoys per age, `ch` chambers `{l,up,h}`, `mk` markers per player, `pk` plots not in play, `sprung`, `stay` (the player who goes on after a plot).
- Choices waiting in `S.pending`: `omen free raise forge ruin speak oust swap scheme plot deed`, next to the plain game's.
- `P.canon` adds `[S.x, S.X]` only when `S.x` is set, so a plain game's check characters don't change.

Envoys and sanctuaries lie in the pyramid like cards, but never enter a city's `cards`, the discard pile, or `E.CARDS`. So nothing that counts,
chains or lists cards in the plain rules can see them.

## Where `E` calls `EX`

Every call is behind `if(S.x)`: `setup deal ageStart turned tidy price fewer sale redShields symbols quote gain gained loot score act stays maySkip encode decode`.
`tests/run_engine.py` loads the engine without `EX`; that must keep working.

A move that doesn't fit the state must **throw**. The devices sort out their shared list of moves by exactly that, so `act` checks everything it is given.

## Move codes

`o`gp omen (god, place) · `g`pm call (place, offerings as bits) · `f`i free card · `h`n raise · `e`n forge · `r`n ruin · `c`n chamber · `v`n`l|r` move a marker ·
`l` look at plots · `n`k keep a plot · `q`ij prepare plot j with card i · `z`j spring · `y`n deed. Card places are one base-36 character.

## Wire

- `N` + gid + opts + seat + name. A plain game writes opts `1` and seat `A`/`B`, as always. With add-ons opts is `x + 1` in base 36 and the seat
  `C`/`D`: a copy from before the add-ons can't read that and never joins (it would deal another game).
- More than this build knows: `newer`. The screen says "Update needed" and the device sends nothing.
- `learnX(g, N)` puts the add-ons in the record. When that changes them it calls `SYNC.reset(g)`: moves may have come before the invite did.
- A link in a turn alert carries `h=C|D` and `x`. A rematch and a saved game keep `x`. The choice is remembered on the device (`duelx`).

## Hidden things

The state knows everything on every device: it is worked out from the game's code. **Screens only.** A screen draws from `EX.view(S, eye())` and never
from `S.X.sh`, `.ch`, `.plots` or a pending choice's `opts`.

- Hidden: gods lying face down (their order is public, their player knows them), face-down laws, plots until they are sprung, the two gods or plots being
  chosen from.
- `eye()` is the seat whose secrets may be on the screen: the player's own on their phone, nobody's on the table device. On a phone that two
  share it is nobody's until the player taps "Show me", and only for that moment.
- On the table device plots are kept, prepared and sprung, and gods are chosen, on the player's own device (`EX.open`, `tableMay`).
- `EX.secrets(S, seat)` lists what a seat must not be able to read; the tests look for those names in the log, the effects and the view.

## The coach and the test player

`EX.rate(S, move)` says how many points a move is worth to whoever makes it, from what they can see; unseen cards, gods and plots count as an average.
The coach shows the best move and never makes it.

## Testing

- `python3 tests/run_addons.py`: random games for every set of add-ons (invariants, codes, replay, a second device), a scene for every god,
  envoy, law, plot and sanctuary, take-backs, and how games end when the greedy player plays itself. `run_addons.py 20 0` is a quick look.
- After any change: `python3 tests/run_golden.py` and `python3 tests/run_engine.py`.
- The numbers above are constants at the top of `src/duel.addons.js`. After changing one, look at the greedy player's report: a council victory should be in
  about 5 to 15% of games, and science and military victories should not disappear.
