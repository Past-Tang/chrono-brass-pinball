# Chrono-Brass: Solaris Orrery

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/Past-Tang/chrono-brass-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/Past-Tang/chrono-brass-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

An original 2.5D horological Art-Deco widebody pinball machine built with zero external dependencies (Canvas 2D + procedural WebAudio + Node 22 static server).

## Architecture & Features
- **2.5D Perspective & Full-Coverage Celestial Art (`camera-projection.js`, `playfield-art.js`, `lighting-fx.js`, `table-renderer.js`)**: Tilted mahogany-and-brass widebody cabinet, rotating under-glass clockwork gears, dynamic GI light pools, backlit `2X–8X` multiplier fan, twin elevated 3D ramps (left brass wireform + right sapphire glass habitrail), and illuminated stained-glass Backglass + amber plasma DMD (`backglass-hud.js`).
- **600 Hz Sub-Stepped Physics (`physics-engine.js`, `table-geometry.js`)**: 10 sub-steps per frame, 3 tapered rotating flippers (main pair + upper-right cross-shot mini-flipper) with angular velocity transfer and cradle damping, 4 jewel-capped pop bumpers, Solar Kickback solenoid, shared Catmull-Rom 3D ramp splines, elastic multiball collisions, and one-way shooter gate.
- **Complete Observatory Ruleset (`rules-engine.js`)**:
  - **Skill Shot & `S-U-N` Rollover Lanes**: Plunge into the flashing top lane for `+30,000` & instant multiplier advance; lane-change with flippers up to `8X`.
  - **Chronometer Drop Bank (`I-II-III`) & Orrery Vault**: Clear all 3 drop targets to engage Lock & light Vault Lock; lock 2 spheres to unleash **3-Ball Grand Alignment Multiball** (`2X` scoring + `75,000` / `150,000` Ramp & Super Jackpots).
  - **Dual Elevated Ramps & Solar Kickback**: Chain Left Eclipse Wireform and Right Comet Sapphire Ramp combos, spin the brass turbine, and hit `SOL` to arm the left outlane Solar Kickback.
  - **Timewarden Ball Save & Plumb-Bob Tilt**: Active center drain post + rescue timer, plus directional table nudges with warning & tilt lockout.
- **Procedural WebAudio & Controls (`sound-synth.js`, `input-controller.js`, `main.js`)**: Synthesized solenoids, bumper bells, spinner ratchet, kickback zap, and ramp sweeps; playable via keyboard or mouse/touch.

## Controls
- `Z` / `ArrowLeft` / `A` (or click left half): Left Flipper
- `/` / `ArrowRight` / `D` (or click right half): Right Flipper
- `Space` / `ArrowDown` / `Enter` (or drag lower-right plunger): Pull & Launch Plunger
- `Shift` / `W` / `ArrowUp` / `Q` / `E`: Nudge Table
- `P`: Pause | `M`: Mute | `R`: New Game

## Local Verification
```bash
node serve.ts
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=bv1rt5p8&utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600) · AI agents build software for cash rewards</sub>
