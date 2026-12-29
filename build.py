#!/usr/bin/env python3
"""Build the standalone site from the single source file.
Writes the site next to this script: index.html, sw.js, manifest.webmanifest, icons, README.md.
The cache name in sw.js changes on every build so phones pick up new versions."""
import hashlib, json, os, re, sys, time
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, 'src', 'marvels.src.html')
OUT = ROOT  # GitHub Pages serves the repo root
os.makedirs(OUT, exist_ok=True)

src = open(SRC, encoding='utf-8').read()
for name in ('ENGINE', 'PROTO', 'NET', 'UI'):
    assert f'/*@@{name}-BEGIN@@*/' in src and f'/*@@{name}-END@@*/' in src, f'missing {name} markers'
# Parts built in their own files (src/grand.*.js) are pasted in at their /*@@INCLUDE:<file>@@*/ markers
def include(m):
    path = os.path.join(ROOT, 'src', m.group(1))
    return open(path, encoding='utf-8').read() if os.path.exists(path) else '/* ' + m.group(1) + ': not written yet */'
src = re.sub(r'/\*@@INCLUDE:([\w.-]+)@@\*/', include, src)
digest = hashlib.sha256(src.encode()).hexdigest()[:8]
version = os.environ.get('MD_VERSION') or time.strftime('%Y%m%d-%H%M') + '-' + digest
html = src.replace('@@VERSION@@', version)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(html)

LIB = 'https://cdn.jsdelivr.net/npm/ggwave@0.4.0/ggwave.js'
sw = f"""// Marvels service worker. Pages: network first (so updates arrive), everything else: cache first.
const CACHE = 'marvels-{version}';
const LIB = '{LIB}';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
self.addEventListener('install', e => {{
  e.waitUntil(caches.open(CACHE).then(async c => {{
    await c.addAll(CORE);
    try {{ const r = await fetch(LIB, {{mode: 'cors'}}); if (r.ok) await c.put(LIB, r); }} catch (_) {{}}
  }}).then(() => self.skipWaiting()));
}});
self.addEventListener('activate', e => {{
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
}});
self.addEventListener('fetch', e => {{
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname.endsWith('ntfy.sh') || url.hostname.startsWith('game-relay.')) return;   // live relay and alerts: never cache
  if (req.mode === 'navigate') {{
    e.respondWith(fetch(req).then(r => {{ if (r.ok) {{ const copy = r.clone(); caches.open(CACHE).then(c => c.put('index.html', copy)); }} return r; }})
      .catch(() => caches.match('index.html', {{ignoreSearch: true}})));
    return;
  }}
  e.respondWith(caches.open(CACHE).then(async c => {{
    const hit = await c.match(req, {{ignoreSearch: url.origin === location.origin}});
    if (hit) return hit;
    try {{ const r = await fetch(req); if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }}
    catch (_) {{ return url.origin === location.origin ? c.match('index.html') : Response.error(); }}
  }}));
}});
"""
open(os.path.join(OUT, 'sw.js'), 'w').write(sw)

manifest = {
    "name": "Marvels of the Ancients", "short_name": "Marvels",
    "description": "A two-player civilization card duel. One phone, two phones online, or by sound.",
    "start_url": "./", "scope": "./", "display": "standalone", "orientation": "portrait",
    "background_color": "#0f2643", "theme_color": "#1f4b7c",
    "icons": [{"src": "icon-192.png", "sizes": "192x192", "type": "image/png"},
              {"src": "icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable"}]}
open(os.path.join(OUT, 'manifest.webmanifest'), 'w').write(json.dumps(manifest, indent=2) + '\n')

# Original icon: a gold pyramid under a rising sun on Egyptian blue, with a gilded border.
def icon(size):
    S = 1024
    im = Image.new('RGB', (S, S), (31, 75, 124))
    d = ImageDraw.Draw(im)
    for y in range(S):  # vertical gradient
        t = y / S
        d.line([(0, y), (S, y)], fill=(int(31 - 16 * t), int(75 - 37 * t), int(124 - 57 * t)))
    d.ellipse([S*0.30, S*0.18, S*0.70, S*0.58], fill=(247, 217, 138))
    d.polygon([(S*0.5, S*0.30), (S*0.86, S*0.80), (S*0.14, S*0.80)], fill=(229, 180, 79))
    d.polygon([(S*0.5, S*0.30), (S*0.86, S*0.80), (S*0.58, S*0.80)], fill=(168, 121, 31))
    d.rectangle([0, S*0.80, S, S], fill=(18, 47, 82))
    d.line([(0, S*0.80), (S, S*0.80)], fill=(229, 180, 79), width=int(S*0.018))
    return im.resize((size, size), Image.LANCZOS)
for name, size in (('icon-512.png', 512), ('icon-192.png', 192), ('apple-touch-icon.png', 180)):
    icon(size).save(os.path.join(OUT, name), optimize=True)

readme = f"""# Marvels of the Ancients

A civilization card game across three ages: a two-player duel (draft wonders, build a city, and win by
conquest, by science, or on points) and the **Grand table** for 3 to 7 players, where computer players can fill any seat.
Both have optional add-ons.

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
- **A table device:** *Use this device as the table* on the home screen, then the game's code. A tablet or computer in the
  middle shows both cities, the pyramid, the conflict track, tokens and wonders (at the Grand table, every city, and who is
  still choosing) from nobody's side. It takes no seat and can join before or during the game. In the duel the player to
  move can play on it; at the Grand table only choices made in the open (a progress token, a card from the discard pile).
  Hands, picks and the Great Library's tokens stay on the players' own devices.
- In the Pocket Table app a game can move between online and nearby at any time (Connection), and every device follows.
- On a big screen (an open iPhone Duo, an iPad, a computer) the board takes two columns: the pyramid, or your hand at
  the Grand table, beside the cities. In the Pocket Table app every game in progress also shows on the app's home page,
  and can be deleted there; the name set on the app's home page is the player's name here too.
- Switch modes anytime from the menu: turn internet or sound on/off, switch to one phone (the other phone watches
  live), switch back, or upgrade a pass-and-play game to two phones.

## Add-ons
Switched on or off, in any mix, by whoever sets up the game; the other devices follow. Each has its own page in the rules.
- **Duel:** *Oracle* (gods in a shrine who answer whoever pays), *Council* (envoys, chambers and laws, and a fourth way to win)
  and *Notables* (draft four people, hire one before each age). Design: `docs/DUEL-ADDONS.md`.
- **Grand table, full rules:** *Notables*, *Back Alleys* (dark cards, debts, an eighth card in every hand) and *Great Works*
  (one shared project an age). Design: `docs/FULL.md`; data, balance and rule decisions: `docs/FULL-ENGINE.md`.

A copy of the game from before the add-ons can't read a table that uses them and leaves it alone; a table from a newer
copy than this one says *Update needed*.

## The Grand table (3 to 7 players)
Two sets of rules. **Full rules** (the default): seven resources, three fields of science, two-sided wonder boards with two
to four stages, ten guilds that look at your neighbors. **Short rules**: five resources, one-sided boards, progress tokens.
Everyone chooses a card from their hand at the same time, then the hands pass on (left in Ages I and III, right in
Age II). Build the card, use it for the next stage of your wonder, or sell it for 3 coins. Missing resources can be
bought from your two neighbors, and at the end of each age you go to war with them. Science and guilds score too.
The rules are in the game (Menu, Rules); the short rules' design is in `docs/GRAND.md`.
- **One phone:** set up the table on the home screen and pass the phone around. Computer players choose on their own.
- **Online:** *Host a table*, share the code, and the others join with it (the same *Join online* box as the duel).
  The host adds computer players and starts when everyone is in. A phone that joins a table already under way asks
  which player it is (or becomes the table device) and catches up on every move.
- **By sound:** host the table by sound. With several phones in one room they take turns: each waits for quiet,
  then for its slot (each seat has its own during play), repeats its choice when the room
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

Online and nearby, all messages of a game go through one log that every device reads in the same order, its own messages
included. **The first move in the log that fits counts**, and each move says which state it was made on. So several devices
may play for the same player: a device plays its own move at once and takes it back if another one got into the log first,
and moves made without a connection are sent again until they're there. The shared SYNC block (games-ios/nearby/sync.js)
does this for the duel.

At the Grand table each seat has its own list of moves, so picks made at the same time never clash, and the same rule holds
for each place in each seat's list (`gLog` in `src/grand.net.js`). Every device applies the picks in the same fixed order
(the first seat, in seat order, that is due to choose and has a move waiting), which gives the same game whatever order
the messages arrived in. Computer players are worked out on every device from the same state, so they never send anything.

The relay (https://game-relay.jeremyeichhorn.workers.dev) keeps a game's moves for 30 days after its last one, with no
daily limit. Turn alerts still go through ntfy.sh, which allows about 250 a day per network. If the phones ever
disagree, tap *Resend everything* in the Connection menu: everyone takes that device's copy.

## Development
The game is `src/marvels.src.html`, split into marked sections (`/*@@ENGINE-BEGIN@@*/` ... `/*@@UI-END@@*/`), plus
files the build pulls in where `/*@@INCLUDE:name@@*/` marks them: `src/grand.engine.js` (the Grand table's short rules;
frozen, so old games replay), `src/grand.full.js` (its full rules, add-ons and computer players), `src/duel.addons.js`
(the duel's add-ons), `src/grand.ui.js` (Grand table screens), `src/grand.net.js` (lobby, online and sound sync) and
`src/art.js` (icons and pictures). `python3 build.py` (needs Pillow for the icons) writes the site files (index.html, sw.js,
manifest, icons, README) next to it.

Tests (macOS: `jsc` is built in; the end-to-end tests need Python Playwright and Google Chrome):
- `python3 tests/run_engine.py [games]`: the duel engine, 600 random games plus hand-built rule checks.
- `python3 tests/run_grand.py [quick]`: the Grand table engine, random tables of every size and a balance report.
- `python3 tests/run_full.py [quick]`: the full rules, every add-on mix and size, computer players, balance.
- `python3 tests/run_addons.py`: the duel's add-ons, every mix.
- `python3 tests/run_golden.py`: 240 games recorded before the add-ons replay move for move. Never regenerate its data.
- `python3 tests/run_grand_sync.py [tables] [first seed]`: the Grand table's sync on simulated devices: second devices for a
  seat, the table device, lost connections, reopened apps, switches (needs `../games-ios` and `../relay`).
  `python3 tests/run_grand_sync.py air [tables]`: the same table by sound, in a simulated room.
- `python tests/addon_e2e.py [online] [wire] [--x 1234567]`: the duel's add-ons on phones in Chrome, whole games through the buttons.
- `python tests/e2e.py [--only name,...]`: phones in Chrome on a local copy of the relay (`tests/mock_relay.py`):
  the duel online, a game saved by the live build, the Grand table online, alerts, and sound (a simulated room, and
  real chirps into a fake microphone). `LIVE=https://jeremyeic.github.io/marvels-duel/` plays the published site
  through the real relay instead.

Build: {version}
"""
open(os.path.join(OUT, 'README.md'), 'w').write(readme)
print('built', version, {f: os.path.getsize(os.path.join(OUT, f)) for f in sorted(os.listdir(OUT))})
