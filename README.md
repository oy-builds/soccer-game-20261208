[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/oy-builds/soccer-game-20261208/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/oy-builds/soccer-game-20261208/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Coral Coast Cup

An original 5-a-side arcade soccer game that plays offline in a desktop browser from its own static files. The Lagoon Turtles (teal, human-controlled) face the Ember Crabs (orange, AI) on a striped coastal pitch with marked boxes, two netted goals, a live scoreboard and a two-minute match clock — and the match ends, with a full-time result screen.

You steer the Lagoon player nearest the ball: move with WASD or the arrow keys, pass with SPACE (or click a team-mate), shoot with J, sprint with SHIFT while your stamina lasts, and switch player with K. Team-mates hold their shape and offer passing lanes, opponents press the carrier in pairs, keepers track the ball and boot clearances upfield, shots can rise over a keeper, and the crowd in the stands jumps when the ball crosses the line. All sound — whistle, kick thump and crowd bed — is synthesised with WebAudio; there are no audio files and no network requests.

## Layout

- `main.ts` — the hand-in program (Node 22, standard library only): copies `game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
- `game/` — the playable game: `index.html` plus ES modules under `game/src/`, one job each: `config.js` (pitch, teams, formations), `input.js` (keyboard/mouse), `physics.js` (ball), `ai.js` (pressing, support, keeper), `world.js` (possession, goals, clock, stamina), `render.js` (pitch, players, scoreboard), `audio.js` (synth sounds), `shots.js` (screenshot scenes), `main.js` (the loop).
- `screenshots/` — four real renders of the game taken in headless Chromium: kick-off, open play, a goal celebration and full time (see `shots.json`).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Play locally

```sh
node serve.ts   # serves game/ at http://localhost:8080
```

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
