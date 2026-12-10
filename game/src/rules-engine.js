// Game ruleset: missions, S-U-N multiplier ladder, combo chains, dual-ramp jackpots,
// Solar Kickback, Vault Lock -> 3-Ball Grand Alignment Multiball, and plumb-bob Tilt.

import { PHYSICS, POP_BUMPERS, ROLLOVER_LANES, SCORES } from './table-geometry.js';

const MULT_LADDER = [1, 2, 3, 4, 5, 8];

function loadHighScore() {
  try {
    const raw = window.localStorage.getItem('chrono_brass_orrery_best');
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 150000 ? parsed : 150000;
  } catch {
    return 150000;
  }
}

function saveHighScore(val) {
  try {
    window.localStorage.setItem('chrono_brass_orrery_best', String(val));
  } catch {
    // Ignore storage restriction in sandboxed iframes
  }
}

export class RulesEngine {
  constructor() {
    this.highScore = loadHighScore();
    this.mode = 'title';
    this.resetMatchState();
  }

  resetMatchState() {
    this.score = 0;
    this.ballNumber = 1;
    this.totalBalls = 3;
    this.multIndex = 0;
    this.multiplier = 1;
    this.bonusBank = 0;
    this.lastEndBonus = 0;
    this.rollovers = [false, false, false];
    this.skillShotLane = 1;
    this.skillShotActive = false;
    this.ballSaveTimer = 0;
    this.kickbackLit = true;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.bestCombo = 1;
    this.lockLit = false;
    this.locksCollected = 0;
    this.multiballActive = false;
    this.multiballsStarted = 0;
    this.jackpotLit = false;
    this.jackpotsScored = 0;
    this.rampsHit = 0;
    this.orbitsHit = 0;
    this.spinnerTicks = 0;
    this.tiltMeter = 0;
    this.tilted = false;
    this.ballLaunched = false;
    this.dmdHeadline = 'SOLARIS ORRERY';
    this.dmdSubline = 'PULL PLUNGER TO LAUNCH';
    this.dmdFlash = 0;
    this.popups = [];
    this.particles = [];
    this.shockwaves = [];
    this.shake = 0;
    this.giFlash = 0;
    this.giFlashColor = '#fbbf24';
    this.pendingDropResetTimer = 0;
    this.isNewRecord = false;
  }

  startNewGame(world) {
    this.resetMatchState();
    this.mode = 'playing';
    world.balls = [];
    world.resetTableMechanisms();
    world.spawnBallInPlunger();
    this.skillShotActive = true;
    this.skillShotLane = 1;
    this.setDmd('SKILL SHOT LIT', 'PLUNGE INTO FLASHING S-U-N LANE');
  }

  prepareNextBall(world) {
    this.ballNumber += 1;
    this.multIndex = 0;
    this.multiplier = 1;
    this.bonusBank = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.tiltMeter = 0;
    this.tilted = false;
    this.ballLaunched = false;
    this.ballSaveTimer = 0;
    this.kickbackLit = true;
    this.skillShotActive = true;
    this.skillShotLane = (this.ballNumber - 1) % ROLLOVER_LANES.length;
    world.resetTableMechanisms();
    world.spawnBallInPlunger();
    this.setDmd(`BALL ${this.ballNumber} READY`, 'SOLAR KICKBACK & SKILL SHOT LIT');
  }

  setDmd(headline, subline = '') {
    this.dmdHeadline = headline;
    this.dmdSubline = subline;
    this.dmdFlash = 1.0;
  }

  triggerGiFlash(color, strength = 0.7) {
    this.giFlashColor = color;
    this.giFlash = Math.min(1, Math.max(this.giFlash, strength));
  }

  addScore(points, x, y, label = null, color = '#fde68a') {
    const mult = this.multiballActive ? this.multiplier * 2 : this.multiplier;
    const awarded = Math.round(points * mult);
    this.score += awarded;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.isNewRecord = true;
      saveHighScore(this.highScore);
    }
    if (x != null && y != null) {
      const safeX = Math.max(96, Math.min(448, x));
      let safeY = Math.max(105, Math.min(710, y));
      // Repel overlapping popups vertically so callouts stay crisp and readable
      for (const existing of this.popups) {
        if (Math.abs(existing.x - safeX) < 120 && Math.abs(existing.y - safeY) < 28) {
          safeY = Math.max(95, existing.y - 30);
        }
      }
      const text = label ? `${label} +${awarded.toLocaleString()}` : `+${awarded.toLocaleString()}`;
      this.popups.push({ x: safeX, y: safeY, text, color, life: 1.15, maxLife: 1.15 });
      if (this.popups.length > 5) this.popups.shift();
    }
    return awarded;
  }

  spawnSparks(x, y, color = '#fbbf24', count = 12, speedScale = 1) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const spd = (80 + Math.random() * 190) * speedScale;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 1.8 + Math.random() * 2.2,
        color,
        life: 0.42 + Math.random() * 0.28,
        maxLife: 0.7,
      });
    }
    if (this.particles.length > 140) {
      this.particles.splice(0, this.particles.length - 140);
    }
  }

  spawnShockwave(x, y, color, maxRadius = 64) {
    this.shockwaves.push({ x, y, color, radius: 14, maxRadius, life: 0.42, maxLife: 0.42 });
    if (this.shockwaves.length > 12) this.shockwaves.shift();
  }

  rotateRollovers(direction) {
    if (this.tilted || this.mode !== 'playing') return;
    if (direction < 0) {
      this.rollovers = [this.rollovers[1], this.rollovers[2], this.rollovers[0]];
      if (this.skillShotActive) this.skillShotLane = (this.skillShotLane + 2) % 3;
    } else {
      this.rollovers = [this.rollovers[2], this.rollovers[0], this.rollovers[1]];
      if (this.skillShotActive) this.skillShotLane = (this.skillShotLane + 1) % 3;
    }
  }

  registerNudge(world, audio, dirX, dirY) {
    if (this.mode !== 'playing' || this.tilted) return;
    world.nudge(dirX * PHYSICS.nudgeImpulseX, dirY * PHYSICS.nudgeImpulseY);
    this.shake = Math.min(11, this.shake + 5.5);
    this.tiltMeter += 1.0;
    audio.playNudge();
    if (this.tiltMeter >= PHYSICS.tiltThreshold) {
      this.tilted = true;
      this.ballSaveTimer = 0;
      this.kickbackLit = false;
      this.setDmd('TILT!', 'FLIPPERS & SOLENOIDS LOCKED');
      this.triggerGiFlash('#f43f5e', 0.9);
      audio.playTilt();
    } else if (this.tiltMeter >= PHYSICS.tiltThreshold - 1.05) {
      this.setDmd('DANGER!', 'PLUMB-BOB TILT WARNING');
      this.triggerGiFlash('#f43f5e', 0.45);
    } else {
      this.setDmd('TABLE NUDGED', 'HOLD STEADY');
    }
  }

  advanceCombo() {
    this.comboCount += 1;
    this.comboTimer = 7.0;
    if (this.comboCount > this.bestCombo) {
      this.bestCombo = this.comboCount;
    }
    return this.comboCount;
  }

  update(dt, world) {
    if (this.mode !== 'playing') return;

    if (this.ballSaveTimer > 0) this.ballSaveTimer = Math.max(0, this.ballSaveTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.comboCount = 0;
    }
    if (this.dmdFlash > 0) this.dmdFlash = Math.max(0, this.dmdFlash - dt * 1.8);
    if (this.giFlash > 0) this.giFlash = Math.max(0, this.giFlash - dt * 3.0);
    if (this.tiltMeter > 0 && !this.tilted) {
      this.tiltMeter = Math.max(0, this.tiltMeter - PHYSICS.tiltDecayPerSec * dt);
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);

    if (this.pendingDropResetTimer > 0) {
      this.pendingDropResetTimer -= dt;
      if (this.pendingDropResetTimer <= 0) {
        world.dropTargetsUp = [true, true, true];
      }
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y -= dt * 26;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 240 * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const progress = 1 - Math.max(0, sw.life / sw.maxLife);
      sw.radius = 14 + (sw.maxRadius - 14) * progress;
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    if (this.multiballActive && world.balls.length <= 1) {
      this.multiballActive = false;
      this.jackpotLit = false;
      this.setDmd('MULTIBALL COMPLETE', 'CLEAR I-II-III TO RELIGHT LOCK');
    }
  }

  handlePhysicsEvents(events, world, audio) {
    for (const ev of events) {
      switch (ev.type) {
        case 'plunger':
          if (!this.ballLaunched) {
            this.ballLaunched = true;
            this.ballSaveTimer = 15.0;
          }
          audio.playPlunger();
          this.setDmd('SPHERE LAUNCHED', 'TIMEWARDEN SAVE ACTIVE');
          break;

        case 'flipper-hit':
          audio.playFlipperHit();
          this.spawnSparks(ev.x, ev.y, '#fde68a', 5, 0.7);
          break;

        case 'kickback':
          this.kickbackLit = false;
          this.shake = Math.min(8, this.shake + 4.5);
          this.addScore(SCORES.kickbackSave, ev.x + 56, ev.y - 24, 'SOLAR KICKBACK!', '#38bdf8');
          this.spawnSparks(ev.x, ev.y, '#38bdf8', 18, 1.3);
          this.spawnShockwave(ev.x, ev.y, '#38bdf8', 70);
          this.triggerGiFlash('#38bdf8', 0.6);
          this.setDmd('SOLAR KICKBACK!', 'HIT SOL TARGET TO RELIGHT');
          audio.playKickback();
          break;

        case 'bumper':
          this.skillShotActive = false;
          this.bonusBank += 400;
          this.shake = Math.min(6.5, this.shake + 2.4);
          this.addScore(SCORES.bumper, ev.x, ev.y - 22, null, ev.color);
          this.spawnSparks(ev.x, ev.y, ev.color, 11, 1.05);
          this.spawnShockwave(ev.x, ev.y, ev.color, 64);
          this.triggerGiFlash(ev.color, 0.35);
          audio.playBumper(ev.index ?? POP_BUMPERS.findIndex((b) => b.id === ev.id));
          break;

        case 'slingshot':
          this.bonusBank += 250;
          this.shake = Math.min(5, this.shake + 2.0);
          this.addScore(SCORES.slingshot, ev.x, ev.y - 16, 'SLING', '#fbbf24');
          this.spawnSparks(ev.x, ev.y, '#fbbf24', 8, 0.9);
          audio.playSlingshot();
          break;

        case 'rollover':
          if (this.skillShotActive && ev.index === this.skillShotLane) {
            this.skillShotActive = false;
            this.multIndex = Math.min(MULT_LADDER.length - 1, this.multIndex + 1);
            this.multiplier = MULT_LADDER[this.multIndex];
            this.addScore(SCORES.skillShot, ev.x, ev.y + 24, 'SKILL SHOT!', '#34d399');
            this.spawnSparks(ev.x, ev.y, '#34d399', 16, 1.2);
            this.spawnShockwave(ev.x, ev.y, '#34d399', 72);
            this.triggerGiFlash('#10b981', 0.55);
            this.setDmd('SKILL SHOT!', `BONUS MULTIPLIER ${this.multiplier}X`);
            audio.playChime(4);
          } else {
            this.skillShotActive = false;
            this.addScore(SCORES.rollover, ev.x, ev.y + 20);
            audio.playRollover(ev.index);
          }
          this.rollovers[ev.index] = true;
          if (this.rollovers.every(Boolean)) {
            this.rollovers = [false, false, false];
            this.multIndex = Math.min(MULT_LADDER.length - 1, this.multIndex + 1);
            this.multiplier = MULT_LADDER[this.multIndex];
            this.bonusBank += 6000;
            this.addScore(SCORES.rolloverBank, 268, 148, `S-U-N ${this.multiplier}X!`, '#fbbf24');
            this.triggerGiFlash('#fbbf24', 0.65);
            this.setDmd(`S-U-N COMPLETE!`, `PLAYFIELD BONUS ${this.multiplier}X`);
            audio.playChime(5);
          }
          break;

        case 'drop-target':
          this.skillShotActive = false;
          this.bonusBank += 1800;
          this.addScore(SCORES.dropTarget, ev.x + 56, ev.y + 4, `DROP ${ev.label}`, '#fef3c7');
          this.spawnSparks(ev.x, ev.y, '#fde68a', 10, 1.0);
          audio.playDropTarget();
          if (world.dropTargetsUp.every((up) => !up)) {
            this.lockLit = true;
            this.pendingDropResetTimer = 1.6;
            if (!this.multiballActive && this.locksCollected === 0) {
              this.locksCollected = 1;
              this.addScore(SCORES.dropBankBonus, 246, 412, 'LOCK 1/2 ENGAGED!', '#34d399');
              this.setDmd('LOCK 1/2 ENGAGED', 'SHOOT VAULT FOR MULTIBALL!');
            } else {
              this.addScore(SCORES.dropBankBonus, 246, 412, 'VAULT LOCK LIT!', '#fbbf24');
              this.setDmd('CHRONO BANK CLEARED', 'ORRERY VAULT JACKPOT LIT!');
            }
            this.triggerGiFlash('#10b981', 0.65);
            audio.playChime(5);
          }
          break;

        case 'standup':
          this.skillShotActive = false;
          this.bonusBank += 1200;
          this.addScore(SCORES.standup, ev.x + (ev.id === 'sol' ? 54 : -54), ev.y - 8, ev.label, ev.color);
          this.spawnSparks(ev.x, ev.y, ev.color, 9, 0.95);
          if (ev.id === 'sol') {
            this.kickbackLit = true;
            this.ballSaveTimer = Math.max(this.ballSaveTimer, 8.0);
            this.setDmd('SOLAR KICKBACK LIT', 'LEFT OUTLANE PROTECTED');
          } else {
            this.comboTimer = Math.max(this.comboTimer, 7.0);
            this.setDmd('LUNA ALIGNMENT', 'COMBO TIMER EXTENDED');
          }
          audio.playStandup();
          break;

        case 'spinner':
          this.spinnerTicks += 1;
          this.bonusBank += 200;
          this.addScore(SCORES.spinnerTick);
          this.spawnSparks(ev.x, ev.y, '#fde68a', 3, 0.65);
          audio.playSpinnerTick();
          break;

        case 'orbit': {
          this.skillShotActive = false;
          this.orbitsHit += 1;
          const combo = this.advanceCombo();
          this.bonusBank += 3000;
          this.addScore(SCORES.orbitLoop * combo, ev.x - 36, ev.y + 8, `COMET ORBIT x${combo}`, '#38bdf8');
          this.spawnSparks(ev.x, ev.y, '#38bdf8', 14, 1.15);
          this.spawnShockwave(ev.x, ev.y, '#38bdf8', 68);
          this.setDmd(`COMET ORBIT ${combo}X`, 'CHAIN RAMP FOR SUPER COMBO');
          audio.playChime(3);
          break;
        }

        case 'ramp-enter': {
          this.skillShotActive = false;
          this.rampsHit += 1;
          const isComet = ev.rampId === 'comet';
          if (isComet) this.orbitsHit += 1;
          const combo = this.advanceCombo();
          this.bonusBank += 4500;
          const base = this.multiballActive && this.jackpotLit
            ? (combo >= 3 ? SCORES.superJackpot : SCORES.jackpot)
            : isComet
              ? SCORES.cometRamp
              : SCORES.eclipseRamp;
          const label = this.multiballActive && this.jackpotLit
            ? (combo >= 3 ? 'SUPER JACKPOT!' : 'RAMP JACKPOT!')
            : isComet
              ? `COMET RAMP x${combo}`
              : `ECLIPSE RAMP x${combo}`;
          const color = isComet ? '#38bdf8' : '#fbbf24';
          if (this.multiballActive && this.jackpotLit) this.jackpotsScored += 1;
          this.addScore(base * Math.min(combo, 4), isComet ? 350 : 210, 352, label, color);
          this.spawnSparks(ev.x, ev.y, color, 18, 1.3);
          this.spawnShockwave(ev.x, ev.y, color, 82);
          this.triggerGiFlash(color, 0.65);
          this.setDmd(label, `COMBO CHAIN ${combo}X • BONUS +4,500`);
          audio.playRampSweep(isComet);
          break;
        }

        case 'ramp-exit':
          audio.playRollover(ev.rampId === 'comet' ? 2 : 0);
          break;

        case 'vault':
          this.skillShotActive = false;
          this.spawnSparks(ev.x, ev.y, '#fbbf24', 18, 1.35);
          this.spawnShockwave(ev.x, ev.y, '#10b981', 90);
          if (this.multiballActive) {
            this.jackpotsScored += 1;
            this.addScore(SCORES.jackpot, ev.x + 44, ev.y + 16, 'ORRERY JACKPOT!', '#fbbf24');
            this.triggerGiFlash('#fbbf24', 0.85);
            this.setDmd('ORRERY JACKPOT!', 'ALL RAMPS DOUBLE JACKPOT!');
            audio.playFanfare();
          } else if (ev.lockLit || this.locksCollected > 0) {
            this.locksCollected += 1;
            if (this.locksCollected >= 2) {
              this.lockLit = false;
              this.locksCollected = 2;
              this.multiballActive = true;
              this.multiballsStarted += 1;
              this.jackpotLit = true;
              this.ballSaveTimer = Math.max(this.ballSaveTimer, 18.0);
              this.addScore(SCORES.multiballStart, 270, 442, 'GRAND ALIGNMENT!', '#34d399');
              this.triggerGiFlash('#10b981', 0.95);
              this.setDmd('GRAND ALIGNMENT!', '3-BALL MULTIBALL • 2X SCORING');
              world.spawnBallFromVault(-165, 430);
              world.spawnBallFromVault(175, 445);
              audio.playFanfare();
            } else {
              this.lockLit = true;
              this.addScore(SCORES.vaultLock, ev.x + 42, ev.y + 18, `LOCK ${this.locksCollected}/2`, '#34d399');
              this.setDmd(`SPHERE LOCKED (${this.locksCollected}/2)`, 'SHOOT VAULT FOR MULTIBALL');
              audio.playChime(5);
            }
          } else {
            this.addScore(12000, ev.x + 36, ev.y + 18, 'VAULT BONUS', '#fde68a');
            this.setDmd('ORRERY VAULT!', 'CLEAR I-II-III TO LIGHT LOCK');
            audio.playChime(2);
          }
          break;

        case 'drain':
          if (world.balls.length === 0) {
            if (this.ballSaveTimer > 0 && !this.tilted) {
              this.ballSaveTimer = 0;
              world.spawnBallFromVault(105, 370);
              this.triggerGiFlash('#10b981', 0.7);
              this.setDmd('TIMEWARDEN SAVE!', 'SPHERE RELAUNCHED FROM VAULT');
              audio.playFanfare();
            } else {
              const endBonus = this.tilted ? 0 : this.bonusBank * this.multiplier;
              this.lastEndBonus = endBonus;
              if (endBonus > 0) {
                this.score += endBonus;
                if (this.score > this.highScore) {
                  this.highScore = this.score;
                  this.isNewRecord = true;
                  saveHighScore(this.highScore);
                }
              }
              audio.playDrain();
              if (this.ballNumber < this.totalBalls) {
                this.locksCollected = Math.min(this.locksCollected, 1);
                this.setDmd(`BALL ${this.ballNumber} BONUS`, `+${endBonus.toLocaleString()} (${this.multiplier}X)`);
                this.prepareNextBall(world);
              } else {
                this.mode = 'gameover';
                this.setDmd('GAME OVER', `FINAL SCORE ${this.score.toLocaleString()}`);
              }
            }
          } else {
            audio.playDrain();
          }
          break;
      }
    }
  }
}
