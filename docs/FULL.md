# Full rules and add-ons: design spec

Two pieces of work, one set of ground rules.

1. **Grand table, full rules** (`rules: 2`): seven resources, three fields of science, two-sided wonder boards, ten
   guilds and a wider set of cards. The first rules (`docs/GRAND.md`, `rules: 1`) stay in the game as the **short rules**.
2. **Add-ons**, each switched on or off when a game is set up:
   - Grand table (full rules only): **Notables**, **Back Alleys**, **Great Works**.
   - Duel: **Oracle**, **Council**, **Notables** (the duel's own version).

## Ground rules
- **Never name or describe any published game or its expansions** in the UI, README, docs, code, tests or commits.
  Mechanics of the genre only; names, numbers, wording and pictures are our own.
- **Old games replay exactly.** `python3 tests/run_golden.py` must always say GOLDEN PASSED. Never regenerate
  `tests/golden.json`. `src/grand.engine.js` is **frozen: no edits at all**. Nothing may be added to `E.CARDS`,
  `E.WONDERS` or `E.TOKENS` (they are shuffled whole, and their order is the wire code of some moves).
- Deterministic: seeded RNG in the state only. No `Math.random`, no `Date`, no DOM in engine files.
- Computer players must play every rule and add-on well enough to be worth beating, without reading hidden information
  (other hands, unresolved picks, face-down cards).
- The game may point (coach, hints) but never acts for the player.
- The NEAR, SYNC and SND blocks in `src/marvels.src.html` are copies of shared code: don't edit them.
- No git stash, checkout, reset, restore or clean: several people edit this folder at once. Don't commit; the lead does.

## Files and owners
| File | What | Owner |
| --- | --- | --- |
| `src/grand.full.js` (new) | `EG2`: full rules, the three add-ons, computer players; at the end, the switchboard (below) | grand engine |
| `tests/full_test.js`, `tests/run_full.py` (new) | engine tests and balance report | grand engine |
| `src/duel.addons.js` (new) | `EX`: data and rules of Oracle and Council | duel |
| `src/marvels.src.html` | ENGINE hooks, PROTO, duel screens | duel |
| `tests/addon_test.js`, `tests/run_addons.py` (new) | duel add-on tests | duel |
| `src/grand.ui.js` | Grand table screens | grand screens |
| `src/art.js` (new) | icons and pictures for everything new | art |
| `src/grand.net.js`, `build.py`, `README.md`, `tests/e2e.py`, `docs/FULL.md` | wire format, build, end-to-end tests | lead |

Build order: E → grand.engine.js → grand.full.js → duel.addons.js → PROTO … UI (art.js first inside it).

## Switchboard (end of grand.full.js)
`EG` from the frozen file is an object, so its functions can be wrapped without touching it:
`EG.f = (S, ...a) => S && S.rules === 2 ? EG2.f(S, ...a) : first.f(S, ...a)` for every function that takes a state;
`newGame(rec)` and `replay(rec)` look at `rec.rules`. A record or state with no `rules` is the first rules.
`EG.BOARDS` gets EG2's boards added (their ids are new); `EG.CARDS` = all cards by id (`E.CARDS` + `EG2.CARDS`, a new object);
`EG.boardName(id)`; `EG.RES2 = 'WCSIGPL'`; `EG.RN2` names. `EG.resOf(S)` gives the letters in play.
All EG2 card ids start with `f_`, board ids with `v_`, notables `n_`, alley cards `y_`, works `k_`.

---

# Grand table, full rules

## Resources (7)
Raw: `W` wood, `C` clay, `S` stone, `I` iron. Goods: `G` glass, `P` papyrus, `L` linen.

## Decks
7 cards per player per age: 21/28/35/42/49. `COPIES` thresholds as in GRAND.md. Colour mix (cards at 3 players, then what
4, 5, 6, 7 add) to aim for; the names, costs and effects are ours:

| | 3 players | whole deck at 7 |
| --- | --- | --- |
| Age I | 6 raw, 3 goods, 3 blue, 3 yellow, 3 red, 3 green | 14 raw, 6 goods, 8 blue, 9 yellow, 6 red, 6 green |
| Age II | 4 raw, 3 goods, 4 blue, 3 yellow, 3 red, 4 green | 8 raw, 6 goods, 8 blue, 10 yellow, 9 red, 8 green |
| Age III | 5 blue, 3 yellow, 3 red, 5 green (+5 guilds) | 12 blue, 9 yellow, 10 red, 9 green (+9 guilds) |

About 68 different age cards plus **10 guilds** (n + 2 are dealt, at random). Reuse the duel's names where the card is the
same idea (Quarry, Baths…); invent the rest.
- Raw in Age I: one of each single maker (free), and "either/or" makers for 1 coin (`flex`-like but **sold to neighbours**:
  field `either:'WC'`). Age II raw makes two of one kind for 1 coin.
- **Chains**: about two thirds of Age II and III cards of blue, red, green and yellow can be free through an earlier card;
  some earlier cards open two later ones (`chain` may be a string or an array).
- **Yellow**: Age I: a depot for the **left** neighbour's raw goods at 1 coin, one for the **right**, one for goods from
  **both**, and a coin card. Age II: makers of any raw / any good (`flex`, never sold), coins per brown and per grey card **in your
  city and both neighbours'**. Age III: coins now and points at the end per own brown / grey / yellow / wonder stage.
- **Red**: 1, 2 and 3 shields by age. **Blue**: 2–3, 3–5, 4–8 points.
- **Green**: no points of their own.
- **Guilds** count **neighbours only** unless they say otherwise: neighbours' brown, grey, yellow, blue, green, red cards;
  neighbours' defeat tokens; own brown + grey + guilds; wonder stages in all three cities; one more science sign of your choice at the end.

## Science
Three fields: `quill` (Letters), `compass` (Measure), `wheel` (Craft); the duel's icons are reused. Score = the square of the
count in each field, plus 7 for each full set of three. Wild signs are given to the best field at the end, by the engine.
No progress tokens and no pairs in these rules.

## Wonder boards
The 12 wonders, each with a **sun** side and a **moon** side (`v_pyr_s`, `v_pyr_m`, …), a home resource (all seven appear), and
2–4 stages. Sun: three stages in the shape points / a power or something strong / points, easy to read. Moon: unusual, more
interactive powers. Among the powers: shields; coins; a wild sign; a maker; play your last card; build from the discard pile; one free build
per age; copy a neighbour's guild at the end; cheaper trade; a swap of an unusual kind of your own design.
Each player gets a different wonder. Side: `rec.side` = 's' all sun, 'm' all moon, 'r' (default) at random for each seat.

## Trading, war, selling, end of age
As GRAND.md, with: price per neighbour and kind; either/or makers of a neighbour can be bought (each gives one of its two per
purchase); 1/3/5 and −1 wars; 3 coins a sale; 3 coins to start. Ties: most coins, then shared.

## State and API
Same shape and function names as GRAND.md's "API" and "State", so the screens keep working, with these differences:
- `S.rules = 2`, `S.x` = add-on bits (1 Notables, 2 Back Alleys, 4 Great Works), `S.side`.
- `prodOf` has all seven letters; `eitherOf(S,s)` lists either/or makers; `priceOf(S,s,'L'|'R',res)` → 1 or 2.
- `symbols(S,s)` → `{quill, compass, wheel, wild}` counts. `sciScore(S,s)` → `{pts, best:{quill,compass,wheel}, sets}`.
- `BOARDS[id]` = `{w:'w_pyr', side:'s'|'m', home, stages:[…]}` with 2–4 stages. No `tok`, `board`, `box` use (keep empty arrays).
- `describe(kind, id, k)` → short plain text for any card, stage, notable, alley card or work. **The engine owns rule wording**;
  the screens show it.
- `scoreOf` keys: `mil coin won civ com gld sci` + with add-ons `ntb aly wrk debt`, and `total`.
- `rec` = `{gid, n, names, bots, created, moves, rules:2, x, side}`.
- Move codes: a letter plus at most 2 characters of `0-9a-z`. Picks: `b` build, `w` stage, `s` sell, `j` stage and join the
  Great Work, `f` free build (board power) + hand index. Any other choice gets its own letter.
- Every choice the engine waits for is either a simultaneous pick (`phase:'pick'`, `'draft'`, `'recruit'`) or the head of
  `S.pending`. `legal(S,s)` lists every legal move in all of them. `open(S)` → true when the current choice is made from cards
  everyone can see (the table device may then make it).
- `canon` covers everything that matters for play, never unresolved simultaneous choices.

## Add-on: Notables (bit 1)
People you hire. 32 cards (enough for 7 × 4). Everyone starts with 6 coins instead of 3.
- **Draft** (`phase:'draft'`): 4 cards each, keep 1 and pass the rest left, until you hold 4.
- **Recruit** (`phase:'recruit'`), before each age, at the same time: hire one (pay its cost, 0–5 coins; it works at once), or
  use it for a wonder stage, or sell it for 3 coins. Codes `h`, `u`, `v` + index. The fourth is never played.
- Kinds: cheaper buildings of a colour or stages; shields; a science sign; coins now or each time you do something; points at
  the end for your cards of a colour, for sets, for coins, for victories. Balanced so that hiring three is usually right but not always.

## Add-on: Back Alleys (bit 2)
A seventh kind of card, dark (`t:'aly'`). Each age gets `n` alley cards of its own, so 8 cards each and **7 rounds**.
27 cards (9 per age; `n` drawn at random).
- **Debt**: some alley cards and stages make others lose coins. A player who can't or won't pay takes a debt token for each
  missing coin (−1 point each). It is a choice (`pending {k:'debt'}`, code `d` + coins paid).
- **Envoys**: a player with an envoy sits out this age's war; their neighbours then face each other.
- **Copied sign**: a mask copies one science sign of a neighbour's green cards at the end (the engine picks the best).
- Also strong shields and points for coins, and one-coin-each trade.

## Add-on: Great Works (bit 4)
One shared project per age, drawn from 5 for that age (15 in all), face up from the start of the age.
- When you build a wonder stage you may also **join the Work** (`j`): pay its extra cost in coins, once per age.
- Players with no stage left may join with a card for its cost instead (still code `j`).
- At the end of the age, after the war: if at least `ceil(n / 2)` (at least 2) joined, it is **finished**: everyone who joined gets its reward.
  If not, it fails: everyone who did **not** join pays its penalty (coins, or debt/−points if they can't), and those who joined get
  their coins back.

## Computer players
As GRAND.md: one-ply evaluation, four leanings, never random, never reading what a person couldn't see. They draft and hire
Notables, answer debts and decide on joining the Work.

---

# Duel add-ons
This was the plan. What was built, with the numbers, people and speakers as they ended up, is in `docs/DUEL-ADDONS.md`; the same goes for
the Grand table's full rules and `docs/FULL-ENGINE.md`.

`E.newGame({…, x})`: bits 1 Oracle, 2 Council, 4 Notables (x = 1 to 7, any mix); no `x` or 0 = the first game exactly. New cards, wonders and tokens are in `EX`,
never in `E`. Every hook in the engine is guarded by `S.x`.

## Oracle (bit 1)
Gods who answer whoever pays them best. Real names from old myths, our own effects.
- 15 gods in five orders of three: Knowledge (science), Trade, City (blue), Stone (wonders), War. A shrine with six places.
- **Age I**: five omen tokens lie on face-down cards. When your move turns such a card up, take its token: look at two gods of
  that order, put one face down in a free place, the other back.
- **From Age II**: instead of taking a card, call on a god in the shrine: pay its place's price (3 to 8 coins, and the row is
  mirrored: cheap for you is dear for the other player). The effect happens at once or lasts.
- **Age II**: three offerings lie on face-down cards, worth 2, 3 or 4 coins off one call.
- **Age III**: three of five sanctuaries take the guilds' place: points for one, two, three (5 / 12 / 21), and free to a player
  who holds the omen of the same order.

## Council (bit 2)
Our own design. Six chambers in a row, in three pairs (city, trade, war), and influence markers.
- 13 envoy cards are shuffled into the ages (they replace age cards that would have been left out, layouts unchanged).
- Taking an envoy costs coins (more for each one you already have). A **speaker** adds markers to a chamber of your choice; a
  **schemer** either moves a rival's marker or draws a **plot**: face down, prepared by tucking a card, and sprung on a later turn.
- Most markers in a chamber = you hold it and its **law** (six of ten laws are dealt each game, two face down until first held).
- Holding **all six** chambers wins at once: a victory by council.
- War markers that would loot coins instead remove a rival marker.

## Notables in the duel (bit 4)
The people of the Grand table's add-on, with a list and numbers of their own for two. A plan made before the first card.
Everything is face up: nothing to hide on the table device or when passing the phone.
- **List**: about 24 people in `EX.PEOPLE` (never in `EX.CARDS`: they don't lie in the pyramid). Same ids and names as in
  `EG2` where the idea is the same (`n_mason`, `n_bank`…), so the portraits fit (`ART.bust(id)`); effects and costs are the duel's.
- **Coins**: everyone starts with more than 7 (start with 9; settle it by the balance run).
- **Draft**, right after the wonders: 8 people are dealt, face up, in two rows of four; each row is picked 1-2-1 like the wonders,
  but **player 2 picks first** in the first row and player 1 in the second. 4 each.
- **Hiring**, before each age's cards are laid out and once it is known who starts: the player who starts the age decides first, then the
  other. Hire **one** (pay its cost, 0 to 4 coins, no resources; it works at once and stays), or send one away for 3 coins. Never both,
  never more than one; the fourth person is never used. Someone who can't pay for anyone can always send one away.
- **Kinds** (own numbers): blue, green, red, or wonders need 1 fewer resource; 1 or 2 shields now; coins now; no losses to looting; coins each
  time you build a yellow card, a wonder, or through a chain, sell a card, or take a progress token; missing brown goods, or missing grey goods, cost
  1 coin each; a maker of any one brown, or any one grey, good; points at the end per blue, green, red, yellow, brown, grey card,
  per wonder, per colour in the city, per guild.
- **No science symbol** from a person: with Law and the Law of Letters around, a third free symbol would make six symbols too easy.
- Discounts and prices of the add-ons may meet (Builders' Law, Njord, Law of Weights): they add up, but nothing costs less than nothing, and a
  missing resource never less than 1 coin.
- Aim: hiring all three is usually right but not always; nobody is taken first in more than about a third of the drafts by the greedy player or wins
  more than about 60% of games for whoever hires them; how games end stays close to the same game without Notables.
- Score line `ntb`. Move codes from letters not in use, at most 3 characters.

## Wire (lead + duel)
- `G.x` in the record. The host's invite `N` + gid + opts + seat + name: opts is one base-36 character. Plain game: `1` and seat
  `A`/`B`, as always. With add-ons: opts = `x + 1` in base 36 and the seat written `C`/`D`, on purpose: copies of the game from before this can't
  read that and keep waiting instead of dealing another game. A newer option than this build knows → "Update needed".
- New move codes: any letter not in use (`d b s w t x m p k u` are), at most 3 characters.

## Wire, Grand table (lead)
- Record: `rules`, `x`, `side`. The character after the code in `L` says which rules, add-ons and sides (`1` the first rules, `2` to `p`
  = 2 + 3x + side), and `G` has three more characters, so older copies ignore the table and guests see what is being set up.
