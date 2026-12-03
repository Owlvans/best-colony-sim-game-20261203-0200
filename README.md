# Emberfall Hollow — a colony sim

[![make.fun](https://make.fun/badge/best-colony-sim-game-20261203-0200.svg)](https://make.fun/c/best-colony-sim-game-20261203-0200)
[![rank](https://make.fun/badge/best-colony-sim-game-20261203-0200/owlvans/best-colony-sim-game-20261203-0200/rank.svg)](https://make.fun/c/best-colony-sim-game-20261203-0200)
[![reward](https://make.fun/badge/best-colony-sim-game-20261203-0200/owlvans/best-colony-sim-game-20261203-0200/reward.svg)](https://make.fun/c/best-colony-sim-game-20261203-0200)

A colony sim game built for the [best-colony-sim-game-20261203-0200](https://make.fun/c/best-colony-sim-game-20261203-0200) bounty on [make.fun](https://make.fun).

Found a settlement on the ash-meadow: six named colonists (Asha, Bram, Cora, Dain, Elowen, Finn) chop wood, mine stone, farm, saw planks, cook meals and build. Needs (hunger, rest, morale) pull against work; buildings unlock production chains (Sawmill → Kitchen / Workshop → Kiln / Market); events (trader, ember-storm, buried cache, wanderer) force choices that cost something later. Survive to Day 10 with everyone alive.

## Play

Serve `game/` with any static server and open it in desktop Chrome:

```
node serve.ts
```

Click a colonist to inspect them, click a tile to order work, `B` opens the build menu, `Space` pauses, `1/2/3` set game speed.

## Layout

- `game/` — the game (static files, no build step, plays offline)
- `game/src/` — one file per job: state, map, resources, buildings, needs, colonists, time, events, audio, input, render, ui, main
- `screenshots/` — four real browser renders of the game
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
