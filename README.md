# Chrono-Brass: The Grand Observatory

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/Past-Tang/chrono-brass-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/Past-Tang/chrono-brass-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

An original 1930s horological Art-Deco pinball machine built with zero external dependencies (Canvas 2D + procedural WebAudio + Node 22 static server).

## Features
- **600 Hz Sub-Stepped 2D Physics (`game/src/physics.js`)**: 10 sub-steps per frame, tapered capsule rotating flippers with instantaneous angular velocity transfer ($\vec{v} = \vec{\omega} \times \vec{r}$), one-way shooter gate, elastic multiball collisions, coiled plunger spring compression, and elevated `layer = 1` wireform spline traversal.
- **Complete Observatory Ruleset (`game/src/rules.js`)**:
  - **Skill Shot & `S-U-N` Rollover Lanes**: Plunge into the flashing top lane for `+25,000` & instant multiplier advance; cycle lanes with flippers to build `1X -> 8X` bonus multiplier.
  - **Chronometer Drop Bank (`I-II-III`) & Orrery Vault**: Clear all 3 drop targets to engage **Lock 1/2** & light **Vault Lock**; shoot the Orrery Vault to trigger **3-Ball Grand Alignment Multiball** (`2X` scoring + `50,000` Jackpots).
  - **Eclipse Wireform Ramp & Comet Orbit**: Aim from right/left flippers for elevated wireform combos, brass spinner ticks, and orbit loops.
  - **Timewarden Ball Save & Directional Nudge**: Active center drain post + rescue timer, plus `Shift`/`W` table nudges with tilt warning & lockout.
- **Procedural WebAudio (`game/src/audio.js`)**: Synthesized solenoids, brass chimes, bumper bells, spinner ticks, and ramp sweeps with zero external audio files.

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
