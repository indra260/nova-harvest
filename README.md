[![Nova Harvest](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/indra260/nova-harvest/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/indra260/nova-harvest/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

# Nova Harvest — an original arcade game

A tiny arcade game for the [make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000):
pilot the harvester moth through a collapsing nebula, scoop nova orbs, and
dodge void mines and shard asteroids.

## How it plays

- **Fly** with the mouse or with arrows / WASD. The ship chases the pointer
  and thrusts with the keys — both work at once.
- **Harvest orbs** to fill the wave quota. Orbs grabbed within 2.5 seconds of
  each other build a **combo** (up to x12) — chains pay.
- **Risk pays:** gold-ringed hot orbs hide right beside void mines and are
  worth 25 points instead of 10. Grab them if you dare.
- **Survive:** a mine or asteroid costs one of 3 lives and tells you exactly
  what killed you. A shield pickup absorbs one hit; an overdrive pickup
  doubles your score for 8 seconds.
- **Escalate:** every cleared wave adds mines and asteroids and speeds the
  drift up. Wave-clear bonus: 50 points times the wave number.
- **Game over** shows your final score, wave reached, best combo and orbs
  harvested. Press R or click to fly again — restart is instant.
- **P** pauses, **M** mutes. All sound is synthesised in the browser; there
  are no audio files and no network requests anywhere.

## Run it

Static files under `game/` — no build step. Serve the folder with any static
server and open `game/index.html`, or open the file directly in a desktop
browser. Screenshots are staged renders of the real game (`?shot=title`,
`?shot=play`, `?shot=wave`, `?shot=over`).

## Layout

- `game/index.html` — the page and canvas
- `game/src/main.js` — loop and state machine (title / playing / wave clear / paused / game over)
- `game/src/world.js` — entities, movement, collisions, events
- `game/src/render.js` — all canvas drawing: background, sprites, HUD, overlays
- `game/src/config.js` — every tuning number in one place
- `game/src/random.js` — seeded random (fixed seeds stage the screenshots)
- `game/src/audio.js` — synthesised WebAudio effects
- `game/src/input.js` — keyboard + mouse
- `game/src/shots.js` — deterministic screenshot scenes
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` with the vendored make.fun library
