# Lullock — the bedtime puzzle that dims you to sleep

[![Lullock on make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/steady-walrus-79/makefun-lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![Reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/steady-walrus-79/makefun-lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

An entry for the [Lullock bounty on make.fun](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95): a complete, original, playable web app that runs in desktop Chrome with no install and no network.

## The game

One session is one slow rotating puzzle. Three rings of moon phases turn
around a quiet moon. Drag a ring — or pick it with keys 1–3 and turn it
with the arrow keys — until its full moon rests in the moonbeam at the
top. Each ring that settles chimes once, softly, and the room dims and
quiets a little more. When all three moons are home, the session ends on
a short breathing cue: four slow breaths, five seconds in and five
seconds out, then goodnight.

There is no score, no timer, no fail state and no fast action. The whole
point is a calm wind-down for an adult who plays to switch off.

## How to open it

Serve `game/` with any static server and open `index.html`:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

Everything the app loads is a file under `game/`; its sound is generated
with WebAudio, so it ships no audio files and makes no network request.

## The session, in three pictures

1. **Start** — the puzzle fresh and bright, three rings to turn.
2. **Play** — two moons home, the room already dimmed and quieted.
3. **End** — the closing breathing cue, a circle that grows and shrinks
   with slow breaths in and out.

## Files

- `game/index.html` — the page; `game/src/` holds one file per job:
  `main.js` (session and frame loop), `rings.js` (the puzzle),
  `render.js` (canvas drawing), `dimming.js` (light and volume),
  `audio.js` (generated pad and chime), `breathing.js` (the cue),
  `input.js` (pointer and keyboard), `shots.js` (screenshot poses),
  `calm.js` (small shared helpers).
- `main.ts` — hands the entry in: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json` with the house
  dossier library in `vendor/`.
- `screenshots/` — three real renders of the app in a browser.
