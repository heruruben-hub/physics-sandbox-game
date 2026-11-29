# Tumbleworks — Physics Sandbox

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/heruruben-hub/physics-sandbox-game/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/heruruben-hub/physics-sandbox-game/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Entry for the [make.fun bounty "Make the best physics sandbox game"](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300).

Build wild structures and vehicles from blocks, beams, wheels, balls and
rope, then watch gravity, collisions and snapping joints do their thing.
Topple the tower, bridge the gap, launch the gold ball onto the flag ledge —
or just build something tall and blow it up.

## How to play

Open `game/index.html` in a desktop browser. No network needed: the game is
plain static files with a hand-written physics engine and synthesized
WebAudio sounds.

### Build tools (toolbar, keys 1–8)

| Tool | What it does |
| --- | --- |
| 1 Block | Click to place a wooden block (R rotates it 15°) |
| 2 Beam | Drag from one point to another to lay a beam |
| 3 Wheel | Click to place a wheel — put one under a beam to make a cart |
| 4 Ball | Click to drop a bouncy steel ball |
| 5 Rope | Drag between two parts to tie them with rope |
| 6 Bomb | Click to plant a bomb — it pops after a second and snaps nearby joints |
| 7 Grab | Drag any part around, fling it, shake a tower loose |
| 8 Erase | Click a part to remove it |

### Other controls

- **Space / P** — pause and resume
- **C** — clear everything and start over
- **G** — flip gravity upside down
- **M** — mute the sound
- Grid snap keeps placements tidy; beams and ropes snap only where you drag them.

### Challenges

- **Reach the Flag** — get the gold ★ ball onto the high ledge by the flag.
- **Topple the Tower** — knock at least 70% of the red crates off their perch.
- **Bridge the Gap** — span the gap and roll a ball across to the far side.

Each goal pays 500 points and a fanfare. The score panel also tracks parts
placed, joints broken (the collapse meter), best height and ball distance.

### Presets

One click builds a **Tower**, a **Cart** (wheels + beam + axles), a **Bridge**
of planks, or a **Catapult** — all ready to be broken, improved or launched.

## The physics

A small verlet engine written for this game (`game/src/physics.js`):
particles with previous positions, distance constraints for beams, rods and
ropes, circle-vs-segment and circle-vs-circle collision, ground friction,
and breakable joints — stretch a joint too far and it snaps with a spark
and a sound. Boxes are four particles held by six constraints; wheels and
balls are single particles with a radius.

## Files

- `game/index.html` — the page, toolbar and score panel
- `game/src/config.js` — constants, tools, challenges, level layout
- `game/src/physics.js` — the verlet engine
- `game/src/world.js` — bodies, tools, presets, challenges, scoring
- `game/src/render.js` — all canvas drawing
- `game/src/input.js` — mouse and keyboard input
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/shots.js` — staged scenes used for the screenshots
- `game/src/main.js` — boot, game loop and HUD wiring
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `serve.ts` — `node serve.ts` serves the game on http://localhost:8080

## License

MIT — see `LICENSE`.
