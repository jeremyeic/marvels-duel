# Marvels of the Ancients

A two-player civilization card duel across three ages. Draft wonders, build a city, and win by
conquest, by science, or on points.

**Play:** https://jeremyeic.github.io/marvels-duel/

## Ways to play
- **One phone:** pass and play.
- **Two phones online:** one phone taps *Host online* and shares the 5-character code; the other taps *Join online*.
  Moves travel through the public [ntfy.sh](https://ntfy.sh) relay. No accounts.
- **Two phones by sound:** *Host by sound* / *Join by sound*. Moves are sent as short chirps from speaker to
  microphone using [ggwave](https://github.com/ggerganov/ggwave). No internet needed. Audible and ultrasonic modes.
- Switch modes anytime from the menu: turn internet or sound on/off, switch to one phone (the other phone watches
  live), switch back, or upgrade a pass-and-play game to two phones.

## How sync works
Both phones build the same game from a seed derived from the game code, then replay the same short move codes.
Each move message (at most 16 characters) carries the game code, the move number and a checksum of the
resulting state, so a phone that falls out of step shows a warning and can ask for a resend.

The relay keeps messages for about 12 hours and allows roughly 250 messages per day per phone. After a long
break, tap *Resend everything* in the Link menu.

## Development
Everything lives in one file, `src/marvels.src.html`, split into marked sections
(`/*@@ENGINE-BEGIN@@*/` ... `/*@@UI-END@@*/`). `python3 build.py` writes the site files (index.html, sw.js, manifest, icons, README) next to it.

Build: 20261201-1335-eec86160
