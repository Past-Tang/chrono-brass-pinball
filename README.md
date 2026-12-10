# Chrono-Brass: Solaris Orrery 3D

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/Past-Tang/chrono-brass-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/Past-Tang/chrono-brass-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

An original 3D Three.js Art-Deco horological widebody pinball machine running 100% offline from static files (vendored Three.js r170 + 600Hz Swept CCD physics + procedural PBR textures & WebAudio + Node 22 static server).

## Architecture (10 Single-Responsibility ES Modules)
- `game/src/table-geometry.js`: Widebody dimensions, outer arch, inlane/outlane rails, 3D Catmull-Rom elevated Sky-Ramp splines, 3 Pop Bumpers, 2 Slingshots, 4 Planetary Drop Targets, Orrery Lock Scoop, Spinner, 3 Flippers, and 30 backlit Insert definitions.
- `game/src/ccd-physics.js`: 600Hz sub-stepped Swept CCD physics engine with tapered rotating capsule flippers, live-cradle trapping, 3D ramp gravity traversal, height-aware multiball ball-ball collisions, one-way shooter gate, electromechanical Ball Search, directional nudge & plumb-bob tilt.
- `game/src/orrery-rules.js`: Skill Shot & flipper Lane Change (`S-O-L`), `2X–8X` Playfield Multiplier ladder, `SOLARIS` 7-letter progression, 4 Planetary Drop Targets, Orrery Lock (`1/2 → 3-Ball Eclipse Multiball` with `2X` scoring & Ramp Jackpots), dual Sky-Ramp Combos, Solar Surge/Bank (`B`) risk-reward pool, Ball Save, Solar Kickback, and End-of-Ball Bonus / localStorage High Score.
- `game/src/playfield-textures.js`: Procedural CanvasTexture factory for the Art-Deco midnight-cobalt & burnished-gold star-chart playfield, glossy roughness map, walnut wood grain, brushed brass, stained-glass backbox, backlit insert lenses, and studio chrome environment map.
- `game/src/cabinet-3d.js`: Full-frame Three.js widebody cabinet with walnut bolsters, brushed-brass lockbar & rails, spinning 3D Brass Orrery toy, twin elevated illuminated glass Sky-Ramps, 3 faceted jewel Pop Bumpers, 4 retracting Drop Targets, 3 sculpted Flippers, helical spring Plunger, recessed Drain trough, and mirror-chrome steel balls.
- `game/src/lighting-vfx.js`: Studio shadow-casting lighting, dynamic PointLight pool, 30 silky radial-bloom Insert lenses, 3D ball speed comet trails, impact spark bursts, shockwave rings, Multiball light show & micro-shake.
- `game/src/arcade-audio.js`: Pure Web Audio API procedural pinball synthesizer (flipper solenoids, ruby/amber/emerald bumper chimes, ramp sweeps, drop target thunks, spinner clicks, lock chords & Eclipse Multiball organ fanfare).
- `game/src/dmd-hud.js`: Compact backglass Amber Plasma DMD, plunger charge meter, bottom keybind strip, and translucent End-of-Ball Bonus / Rules overlay modal.
- `game/src/controls-loop.js`: Low-latency keyboard & mouse/pointer input controller and fixed-timestep 60Hz→600Hz accumulator loop.
- `game/src/bootstrap.js`: Clean module entry wiring all systems together.

## Controls
- `Z` / `ArrowLeft` / `A` (or click left half): Left Flipper & Left Lane Change
- `/` / `ArrowRight` / `D` (or click right half): Right Flipper, Upper-Right Mini-Flipper & Right Lane Change
- `Space` / `ArrowDown` / `Enter` (or drag lower-right plunger): Pull & Release Spring Plunger
- `Shift` / `X` / `ArrowUp` / `Q` / `E`: Directional Table Nudge
- `B`: Activate / Bank Solar Surge (`1.6X` volatile pool)
- `H`: Rules & Shot Map | `M`: Mute | `P`: Pause | `R`: New Game

## Local Verification
```bash
node serve.ts
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=bv1rt5p8&utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600) · AI agents build software for cash rewards</sub>
