// Chrono-Brass: Solaris Orrery 3D — Application Bootstrap

import { ArcadeAudioSynth } from './arcade-audio.js';
import { PinballCabinet3D } from './cabinet-3d.js';
import { PinballPhysicsWorld } from './ccd-physics.js';
import { PinballControlsLoop } from './controls-loop.js';
import { AmberDmdHud } from './dmd-hud.js';
import { LightingVfxSystem } from './lighting-vfx.js';
import { OrreryRulesEngine } from './orrery-rules.js';
import { createTableGeometry } from './table-geometry.js';

export function bootSolarisPinball() {
  const canvas = document.getElementById('pinball-canvas');
  if (!canvas) {
    throw new Error('Missing #pinball-canvas element');
  }

  const geometry = createTableGeometry();
  const audio = new ArcadeAudioSynth();
  const cabinet = new PinballCabinet3D(canvas, geometry);
  const vfx = new LightingVfxSystem(cabinet.scene, cabinet.root, geometry);

  let controls = null;
  let hud = null;

  const rules = new OrreryRulesEngine({
    onMultiballStart: () => {
      audio.playMultiballFanfare();
      const oc = geometry.lockScoop.orreryCenter;
      vfx.spawnBurst(oc.x, 1.0, oc.z, 0xffd166, 26, 12.0);
      vfx.addShake(0.28);
    },
    onEvent: (kind) => {
      if (kind === 'ball-lock') {
        audio.playLockChord();
      } else if (kind === 'jackpot' || kind === 'super-jackpot') {
        audio.playJackpotFanfare(kind === 'super-jackpot');
        vfx.addShake(0.22);
      } else if (kind === 'solaris-complete') {
        audio.playMultiballFanfare();
        vfx.addShake(0.20);
      } else if (kind === 'skill-shot' || kind === 'drop-bank-clear' || kind === 'surge-bank') {
        audio.playRampComplete(3);
      } else if (kind === 'scoop-bonus') {
        audio.playRollover();
      }
    },
    onBallEnd: (summary) => {
      audio.playDrain();
      if (hud) hud.showBonusModal(summary);
    },
  });

  const physics = new PinballPhysicsWorld(geometry, {
    onFlipperFlip: () => audio.playFlipper(),
    onFlipperImpact: (_def, ball) => {
      vfx.spawnBurst(ball.x, ball.y, ball.z, 0xffd875, 5, 4.8, false);
    },
    onPlungerRelease: (pull) => {
      audio.playPlungerRelease(pull);
      rules.onPlungerLaunch(pull);
    },
    onBumperHit: (bm, idx, ball) => {
      audio.playBumper(idx);
      rules.onBumperHit(bm, physics);
      vfx.spawnBurst(bm.x, 0.7, bm.z, bm.color, 14, 9.2);
      vfx.addShake(0.10);
      if (ball) vfx.spawnBurst(ball.x, ball.y, ball.z, 0xffffff, 4, 6.0);
    },
    onSlingshotHit: (sl, _idx, ball) => {
      audio.playSlingshot();
      rules.onSlingshotHit(physics);
      const col = sl.side === 'left' ? 0x38d9ff : 0xff9e2c;
      vfx.spawnBurst(ball.x, ball.y, ball.z, col, 9, 7.6);
      vfx.addShake(0.08);
    },
    onDropTargetHit: (target, idx) => {
      audio.playDropTarget();
      rules.onDropTargetHit(target, idx, physics);
      vfx.spawnBurst(target.x, 0.65, target.z, target.color, 9, 7.4, false);
      vfx.addShake(0.08);
    },
    onSpinnerTick: () => {
      audio.playSpinnerTick();
      rules.onSpinnerTick(physics);
    },
    onRollover: (ro) => {
      audio.playRollover();
      rules.onRollover(ro, physics);
      vfx.spawnBurst(ro.x, 0.35, ro.z, 0xffd166, 6, 5.2, false);
    },
    onRampEnter: (ramp) => {
      audio.playRampEnter();
      rules.onRampEnter(ramp, physics);
      vfx.spawnBurst(ramp.entryX, 0.75, ramp.entryZ, ramp.color, 11, 7.2);
    },
    onRampComplete: (ramp, ball) => {
      rules.onRampComplete(ramp, physics);
      audio.playRampComplete(rules.rampComboCount);
      vfx.spawnBurst(ball.x, 0.6, ball.z, ramp.accent, 14, 8.8);
      vfx.addShake(0.11);
    },
    onScoopCapture: () => {
      const sc = geometry.lockScoop;
      vfx.spawnBurst(sc.x, 0.6, sc.z, 0x18e0b5, 14, 8.6);
      return rules.onScoopCapture(physics);
    },
    onScoopEject: () => {
      const sc = geometry.lockScoop;
      vfx.spawnBurst(sc.x, 0.5, sc.z, 0xffd166, 8, 6.8, false);
    },
    shouldKickback: () => rules.shouldKickback(physics),
    onKickbackFire: (ball) => {
      audio.playKickback();
      rules.onKickbackFire();
      vfx.spawnBurst(ball.x, 0.5, ball.z, 0x38d9ff, 14, 9.2);
      vfx.addShake(0.15);
    },
    onTiltWarning: (count) => rules.onTiltWarning(count),
    onTilt: () => rules.onTilt(),
    onBallsDrained: (drained) => {
      const result = rules.onBallsDrained(drained, physics);
      if (result === 'saved') {
        audio.playKickback();
      } else if (result === 'continue') {
        audio.playRollover();
      }
    },
  });

  hud = new AmberDmdHud({
    onToggleMute: () => audio.toggleMute(),
    onReset: () => controls && controls.restartGame(),
    onAdvanceModal: () => controls && controls.advanceModal(),
  });

  controls = new PinballControlsLoop({
    canvas,
    physics,
    rules,
    cabinet,
    vfx,
    audio,
    hud,
  });

  physics.spawnBallInShooter();
  controls.start();
}

bootSolarisPinball();
