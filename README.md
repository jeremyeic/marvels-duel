# Marvels of the Ancients

A civilization card game across three ages: a two-player duel (draft wonders, build a city, and win by
conquest, by science, or on points) and the **Grand table** for 3 to 7 players, where computer players can fill any seat.

**Play:** https://jeremyeic.github.io/marvels-duel/

## Ways to play
- **One phone:** pass and play.
- **Two phones online:** one phone taps *Host online* and shares the 5-character code; the other taps *Join online*.
  Moves travel through the game relay, a small Cloudflare Worker (`relay/` in the Games folder). No accounts.
  A phone that enters the code of a game already under way asks which player it is and takes over that side.
- **Two phones by sound:** *Host by sound* / *Join by sound*. Moves are sent as short chirps from speaker to
  microphone using [ggwave](https://github.com/ggerganov/ggwave). No internet needed. Ultrasonic by default (near-silent); audible modes if ultrasonic misses.
  When sound is on, a small ↻ button in the top bar re-chirps the last move.
- **Game check:** the Connection menu shows a 4-letter code for the current game state. Both phones should match.
- The screen flashes when it becomes your turn in a two-phone game (Menu → turn off).
- **Turn alerts:** turn on in Connection (or Options on the home screen), subscribe to the shown topic in the free
  [ntfy app](https://ntfy.sh), and the other phone pushes a notification when it passes the turn to you (not when you
  already have the game open in front of you). Tapping it reopens that game in the browser and catches up on every move.
- Switch modes anytime from the menu: turn internet or sound on/off, switch to one phone (the other phone watches
  live), switch back, or upgrade a pass-and-play game to two phones.

## The Grand table (3 to 7 players)
Everyone chooses a card from their hand at the same time, then the hands pass on (left in Ages I and III, right in
Age II). Build the card, use it for the next stage of your wonder, or sell it for 3 coins. Missing resources can be
bought from your two neighbours, and at the end of each age you go to war with them. Science, guilds and progress
tokens score too. The rules are in the game (Menu, Rules); the full design is in `docs/GRAND.md`.
- **One phone:** set up the table on the home screen and pass the phone around. Computer players choose on their own.
- **Online:** *Host a table*, share the code, and the others join with it (the same *Join online* box as the duel).
  The host adds computer players and starts when everyone is in. A phone that joins a table already under way asks
  which player it is (or just watches) and catches up on every move.
- **By sound:** host the table by sound. With several phones in one room they take turns: each waits for quiet,
  then for its slot (in seat order during play, the seat after the last move first), repeats its choice when the room
  goes quiet before the round is played out, and asks for anything it missed, so the phones keep in step even when
  chirps collide. Lay the phones in a circle with their bottom edges (speaker and microphone) towards the middle,
  within half a metre or so.
- **Alerts:** when everyone else has chosen, the last player gets an alert (unless they're looking at the game),
  and everyone gets one when the game ends.

## How sync works
Both phones build the same game from a seed derived from the game code, then replay the same short move codes.
Each move message (at most 16 characters) carries the game code, the move number and a checksum of the
resulting state, so a phone that falls out of step shows a warning and can ask for a resend. A phone that opens
an online game asks the other for any moves it missed.

At the Grand table each seat has its own list of moves, so picks made at the same time never clash. Every phone
applies them in the same fixed order (the first seat, in seat order, that is due to choose and has a move waiting),
which gives the same game whatever order the messages arrived in. Computer players are worked out on every phone
from the same state, so they never send anything.

The relay (https://game-relay.jeremyeichhorn.workers.dev) keeps a game's moves for 30 days after its last one, with no
daily limit. Turn alerts still go through ntfy.sh, which allows about 250 a day per network. If the phones ever
disagree, tap *Resend everything* in the Connection menu.

## Development
The game is `src/marvels.src.html`, split into marked sections (`/*@@ENGINE-BEGIN@@*/` ... `/*@@UI-END@@*/`), plus
the Grand table's three files, which the build pulls in where `/*@@INCLUDE:name@@*/` marks them:
`src/grand.engine.js` (rules and computer players), `src/grand.ui.js` (screens) and `src/grand.net.js` (lobby,
online and sound sync). `python3 build.py` (needs Pillow for the icons) writes the site files (index.html, sw.js,
manifest, icons, README) next to it.

Tests (macOS: `jsc` is built in; the end-to-end tests need Python Playwright and Google Chrome):
- `python3 tests/run_engine.py [games]`: the duel engine, 600 random games plus hand-built rule checks.
- `python3 tests/run_grand.py [quick]`: the Grand table engine, random tables of every size and a balance report.
- `python tests/e2e.py [--only name,...]`: phones in Chrome on a local copy of the relay (`tests/mock_relay.py`):
  the duel online, a game saved by the live build, the Grand table online, alerts, and sound (a simulated room, and
  real chirps into a fake microphone). `LIVE=https://jeremyeic.github.io/marvels-duel/` plays the published site
  through the real relay instead.

Build: 20261220-1439-735f6ddd
