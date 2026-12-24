# Waymark Vale

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/agetity/waymark-vale/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/agetity/waymark-vale/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An open-world travelling game with one rule: **roads you travel ink themselves
permanent and fast; uninked routes fade at dusk.** Your map only ever shows the
roads you have inked gold, plus your planned route — so every journey literally
draws the chart, and choosing a route is choosing what the Vale remembers.

- **6 districts** — Pinewood Forest, Snowbell Pass, Ember Mesa, Lantern Harbor,
  Golden Farm Vale and Reedmist Marsh, each with its own terrain and pace.
- **18 named landmarks** — from the Tidebell Lighthouse to the Sunspire Ruin,
  joined by a road graph with bridges over the river and channel.
- **24 tasks** — deliveries and discoveries in a journal; finish 12 to restore
  the Vale, all 24 to ink it in gold.
- **3 vehicles** — the Trail Cart (fastest on inked roads), the River Skiff
  (sails river, channel and lake) and the Sky Glider (launches from Sunspire).
- Plus 12 waystones, 14 wandering villagers, a day/dusk cycle, stamina,
  waypoints, synthesized WebAudio sound, and a route planner that prefers
  roads you have already made fast.

## Play

Static files, no build step, no network: serve `game/` with any static server
(or open `game/index.html`) in desktop Chrome.

- WASD / arrows — travel · Shift — sprint · E — ride, talk, accept
- T — accept next task · Click — set waypoint · M — map · J — journal
- H — help · P — pause · R — respawn · N — mute

## Hand in

`MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` via `vendor/makefun-game.ts`.

MIT licensed. Original idea, art, names and sound; no libraries.
