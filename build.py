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

A two-player civilization card duel across three ages. Draft wonders, build a city, and win by
conquest, by science, or on points.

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

## How sync works
Both phones build the same game from a seed derived from the game code, then replay the same short move codes.
Each move message (at most 16 characters) carries the game code, the move number and a checksum of the
resulting state, so a phone that falls out of step shows a warning and can ask for a resend. A phone that opens
an online game asks the other for any moves it missed.

The relay (https://game-relay.jeremyeichhorn.workers.dev) keeps a game's moves for 30 days after its last one, with no
daily limit. Turn alerts still go through ntfy.sh, which allows about 250 a day per network. If the phones ever
disagree, tap *Resend everything* in the Connection menu.

## Development
Everything lives in one file, `src/marvels.src.html`, split into marked sections
(`/*@@ENGINE-BEGIN@@*/` ... `/*@@UI-END@@*/`). `python3 build.py` writes the site files (index.html, sw.js, manifest, icons, README) next to it.

Build: {version}
"""
open(os.path.join(OUT, 'README.md'), 'w').write(readme)
print('built', version, {f: os.path.getsize(os.path.join(OUT, f)) for f in sorted(os.listdir(OUT))})
