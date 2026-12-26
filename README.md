# soltide-sunken-roads

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/mroisxyz/soltide-sunken-roads/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/mroisxyz/soltide-sunken-roads/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**SOLTIDE: The Sunken Roads** is an original 3D open-world exploration game built for the [Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000) bounty on make.fun.

Every cycle the ocean breathes — receding at Low Tide (`-1.6m`) to uncover four ancient limestone Sunken Causeways and 18 Ebb-Tide Relics, then surging at High Tide (`+1.4m`) to submerge lowlands and reward Highland Ridge routes and Wind-Glider canyon thermals. Traverse nine monumental horizon landmarks seamlessly on foot, with your deployable Wind-Glider, or aboard your sail-rigged Tide-Skimmer vehicle.

## Features
- **Living Tide & Trade Wind System** — Dynamic ocean elevation and shifting winds alter which roads are dry, skimmable, or flooded in real time.
- **On-Foot, Wind-Glider & Tide-Skimmer Traversal** — Seamless transition (`E`) between weighted third-person exploration, thermal gliding (`Space`), and high-speed crosswind/hydro-skimming vehicle driving (`Shift` boost, `V` recall).
- **Exact Topographic Minimap & Interactive Tidal Atlas (`M`)** — Live heightfield-matched coastline and dual-route planner comparing Sunken Causeway shortcuts vs always-dry Highland Tracks, with tide-level preview and waystone fast travel.
- **9 Monumental Horizon Landmarks, 5 Tide-Lock Tasks, 4 NPC Contracts & 18 Ebb-Tide Relics** — All offline with custom GLSL ocean/sky shaders, procedural PBR textures, and procedural Web Audio soundscape.

## Run it

```sh
node serve.ts
# Open http://localhost:8080 in desktop Chrome
```

Generate the entry dossier locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
