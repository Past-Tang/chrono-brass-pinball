// Main game bootstrap and fixed-timestep 60 FPS loop for Chrono-Brass Pinball.

import { PinballAudio } from './audio.js';
import { BackglassHud } from './hud.js';
import { PinballInput } from './input.js';
import { PhysicsWorld } from './physics.js';
import { PlayfieldRenderer } from './renderer.js';
import { GameRules } from './rules.js';
import { PHYSICS } from './table-config.js';

const canvas = document.getElementById('playfield');
const world = new PhysicsWorld();
const rules = new GameRules();
const audio = new PinballAudio();
const renderer = new PlayfieldRenderer(canvas);
const hud = new BackglassHud();

// Spawn one resting preview sphere on the plunger for the attract title view
world.spawnBallInPlunger();

function startMatch() {
  audio.ensureContext();
  rules.startNewGame(world);
  hud.update(rules, world, audio.muted);
}

function togglePause() {
  if (rules.mode === 'playing') {
    rules.mode = 'paused';
  } else if (rules.mode === 'paused') {
    rules.mode = 'playing';
  }
  hud.update(rules, world, audio.muted);
}

const input = new PinballInput(canvas, {
  onFlipperPress(dir) {
    if (rules.mode === 'title') return;
    if (rules.mode === 'playing' && !rules.tilted) {
      audio.playFlipperUp();
      rules.rotateRollovers(dir);
    }
  },
  onPlungerStart() {
    if (rules.mode === 'title') {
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
    hud.update(rules, world, audio.muted);
  },
});

document.getElementById('btn-start').addEventListener('click', startMatch);
document.getElementById('btn-restart').addEventListener('click', startMatch);
document.getElementById('btn-resume').addEventListener('click', togglePause);
document.getElementById('btn-pause').addEventListener('click', togglePause);
document.getElementById('btn-new').addEventListener('click', startMatch);
document.getElementById('btn-mute').addEventListener('click', () => {
  audio.toggleMute();
  hud.update(rules, world, audio.muted);
});

let lastTime = performance.now();
let accumulator = 0;

function tick(now) {
  const elapsed = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (rules.mode === 'playing') {
    accumulator += elapsed;
    while (accumulator >= PHYSICS.dtFrame) {
      world.setFlipperInput(input.leftFlipper, input.rightFlipper, rules.tilted);
      const events = world.step(PHYSICS.dtFrame, {
        ballSaveActive: rules.ballSaveTimer > 0,
        lockLit: rules.lockLit,
        tilted: rules.tilted,
      });
      rules.handlePhysicsEvents(events, world, audio);
      rules.update(PHYSICS.dtFrame, world, audio);
      accumulator -= PHYSICS.dtFrame;
    }
  } else {
    world.setFlipperInput(false, false, false);
  }

  renderer.render(world, rules, now / 1000);
  hud.update(rules, world, audio.muted);
  requestAnimationFrame(tick);
}

// Expose read-only state hook for automated playtesting inspection
window.__PINBALL_STATE__ = () => ({
  mode: rules.mode,
  score: rules.score,
  ballNumber: rules.ballNumber,
  balls: world.balls.map((b) => ({ id: b.id, x: b.x, y: b.y, vx: b.vx, vy: b.vy, layer: b.layer })),
  rampsHit: rules.rampsHit,
  orbitsHit: rules.orbitsHit,
  spinnerTicks: rules.spinnerTicks,
  locksCollected: rules.locksCollected,
  multiballActive: rules.multiballActive,
  multiplier: rules.multiplier,
});

hud.update(rules, world, audio.muted);
requestAnimationFrame(tick);
