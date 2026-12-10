// Main fixed-timestep 60 FPS game loop and wiring for Chrono-Brass: Solaris Orrery.

import { BackglassHud } from './backglass-hud.js';
import { InputController } from './input-controller.js';
import { PhysicsEngine } from './physics-engine.js';
import { RulesEngine } from './rules-engine.js';
import { SoundSynth } from './sound-synth.js';
import { PHYSICS } from './table-geometry.js';
import { TableRenderer } from './table-renderer.js';

const canvas = document.getElementById('playfield');
const world = new PhysicsEngine();
const rules = new RulesEngine();
const audio = new SoundSynth();
const renderer = new TableRenderer(canvas);
const hud = new BackglassHud();

// Spawn one resting sphere on the plunger for attract mode
world.spawnBallInPlunger();

function startMatch() {
  audio.ensureContext();
  rules.startNewGame(world);
  hud.update(rules, world, audio.muted, performance.now() / 1000);
}

function togglePause() {
  if (rules.mode === 'playing') rules.mode = 'paused';
  else if (rules.mode === 'paused') rules.mode = 'playing';
  hud.update(rules, world, audio.muted, performance.now() / 1000);
}

const input = new InputController(canvas, {
  onFlipperPress(dir) {
    if (rules.mode === 'title' || rules.mode === 'gameover') return;
    if (rules.mode === 'playing' && !rules.tilted) {
      audio.playFlipperUp();
      rules.rotateRollovers(dir);
    }
  },
  onPlungerStart() {
    if (rules.mode === 'title' || rules.mode === 'gameover') {
      startMatch();
      return;
    }
    if (rules.mode === 'playing') {
      audio.ensureContext();
      world.plungerCharging = true;
    }
  },
  onPlungerRelease() {
    if (rules.mode !== 'playing') return;
    const events = [];
    world.releasePlunger(events);
    rules.handlePhysicsEvents(events, world, audio);
  },
  onNudge(dirX, dirY) {
    rules.registerNudge(world, audio, dirX, dirY);
  },
  onTogglePause() {
    togglePause();
  },
  onRestart() {
    startMatch();
  },
  onToggleMute() {
    audio.toggleMute();
    hud.update(rules, world, audio.muted, performance.now() / 1000);
  },
});

document.getElementById('btn-start').addEventListener('click', startMatch);
document.getElementById('btn-restart').addEventListener('click', startMatch);
document.getElementById('btn-resume').addEventListener('click', togglePause);
document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-new').addEventListener('click', startMatch);
document.getElementById('btn-mute').addEventListener('click', () => {
  audio.toggleMute();
  hud.update(rules, world, audio.muted, performance.now() / 1000);
});

let lastTime = performance.now();
let accumulator = 0;

function tick(now) {
  const elapsed = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const timeSec = now / 1000;

  if (rules.mode === 'playing') {
    accumulator += elapsed;
    while (accumulator >= PHYSICS.dtFrame) {
      world.setFlipperInput(input.leftFlipper, input.rightFlipper, rules.tilted);
      const events = world.step(PHYSICS.dtFrame, {
        ballSaveActive: rules.ballSaveTimer > 0,
        lockLit: rules.lockLit,
        kickbackLit: rules.kickbackLit,
        tilted: rules.tilted,
      });
      rules.handlePhysicsEvents(events, world, audio);
      rules.update(PHYSICS.dtFrame, world);
      accumulator -= PHYSICS.dtFrame;
    }
  } else {
    world.setFlipperInput(false, false, false);
  }

  renderer.render(world, rules, timeSec);
  hud.update(rules, world, audio.muted, timeSec);
  requestAnimationFrame(tick);
}

// Read-only state inspection hook for playtesting verification
window.__PINBALL_STATE__ = () => ({
  mode: rules.mode,
  score: rules.score,
  highScore: rules.highScore,
  ballNumber: rules.ballNumber,
  balls: world.balls.map((b) => ({ id: b.id, x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, layer: b.layer })),
  rampsHit: rules.rampsHit,
  orbitsHit: rules.orbitsHit,
  spinnerTicks: rules.spinnerTicks,
  locksCollected: rules.locksCollected,
  multiballActive: rules.multiballActive,
  kickbackLit: rules.kickbackLit,
  multiplier: rules.multiplier,
});

hud.update(rules, world, audio.muted, performance.now() / 1000);
requestAnimationFrame(tick);
