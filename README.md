# Ring Runner — Valley Flight

[![rank](https://make.fun/badge/best-flight-game-20261219-1200/geweipengchn/ring-runner-flight-20261220/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/geweipengchn/ring-runner-flight-20261220/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)

Entry for [make.fun best flight game](https://make.fun/bounty/best-flight-game-20261219-1200).

You are in the chase seat behind a small red aircraft, low over a river
valley. Snow sits on the ridges either side, fields stripe the floor, the
river bends away to the left and Runway 09 waits at the far end. Eight
gold rings hang over the course. Thread them in order, keep an eye on
fuel and hull, then put her down gently on the strip.

The aircraft never leaves the frame and its instruments stay lit:
altitude, speed and heading on the left panel, throttle, fuel and hull
gauges on the right, the current instruction across the top.

## Flying her

- **W/S** or mouse up/down — pitch. Climbing bleeds speed; dive to get it back.
- **A/D** or mouse left/right — bank. Banking is what turns the aircraft.
- **Shift / Ctrl** — throttle up and down.
- **Space** or mouse button — boost. Fast, and it drinks fuel.
- **Enter** or click — start. **R** — fly the sortie again.

Fly too slowly and the wing stalls: nose down, add power. Arrive hard or
still banked and the hull takes the damage. Score pays for rings, time
left, fuel left and an intact airframe.

## What is in the repository

| Path | Job |
| --- | --- |
| `game/index.html` | Page shell; loads the modules, touches no network |
| `game/src/config.js` | Every shared constant: envelope, mission, palette |
| `game/src/input.js` | Keyboard and mouse fused into pilot intent |
| `game/src/world.js` | Seeded valley, ring course, fixed-step flight model |
| `game/src/render.js` | Canvas drawing: sky, ridges, river, runway, rings, aircraft, HUD |
| `game/src/main.js` | Title/flying/end modes, fixed-step loop, screenshot poses |
| `main.ts` | Hand-in: copies `game/` and `screenshots/` out, writes `dossier.json` |
| `vendor/makefun-game.ts` | The kit library, byte for byte |
| `screenshots/` | Real renders of the game code (`?shot=start\|play\|end`) |

## Running it

Serve `game/` with any static server and open it, or open the file
directly in a browser. No build step and no external assets: every pixel
is drawn in canvas from code. The hand-in program runs under Node 22:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed. Original code and art.
