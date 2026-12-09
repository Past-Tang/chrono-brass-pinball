// Game ruleset, mission progression, combos, multiball, skill shot, and tilt logic.

import { PHYSICS, POP_BUMPERS, ROLLOVER_LANES, SCORES } from './table-config.js';

const MULT_LADDER = [1, 2, 3, 4, 5, 8];

function loadHighScore() {
  try {
    const raw = window.localStorage.getItem('chrono_brass_best');
    const parsed = raw ? Number(raw) : 0;
    return Number.isFinite(parsed) && parsed > 50000 ? parsed : 50000;
  } catch {
    return 50000;
  }
}

function saveHighScore(val) {
  try {
    window.localStorage.setItem('chrono_brass_best', String(val));
  } catch {
    // Ignore storage restriction in sandboxed frames
  }
}

export class GameRules {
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
    this.rollovers = [false, false, false];
    this.skillShotLane = 1;
    this.skillShotActive = false;
    this.ballSaveTimer = 0;
    this.comboCount = 0;
    this.comboTimer = 0;
    this.bestCombo = 1;
    this.lockLit = false;
    this.locksCollected = 0;
    this.multiballActive = false;
    this.jackpotLit = false;
    this.rampsHit = 0;
    this.orbitsHit = 0;
    this.spinnerTicks = 0;
    this.tiltMeter = 0;
    this.tilted = false;
    this.ballLaunched = false;
    this.callout = 'PULL PLUNGER TO LAUNCH SPHERE';
    this.calloutTimer = 0;
    this.feedLog = ['Observatory calibrated • 3 spheres racked'];
    this.popups = [];
    this.particles = [];
    this.shake = 0;
    this.pendingDropResetTimer = 0;
  }

  startNewGame(world) {
    this.resetMatchState();
    this.mode = 'playing';
    world.balls = [];
    world.resetTableMechanisms();
    world.spawnBallInPlunger();
    this.skillShotActive = true;
    this.skillShotLane = 1;
    this.setCallout('SKILL SHOT LIT: PLUNGE INTO FLASHING LANE');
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
    this.skillShotActive = true;
    this.skillShotLane = (this.ballNumber - 1) % ROLLOVER_LANES.length;
    world.resetTableMechanisms();
    world.spawnBallInPlunger();
    this.setCallout(`BALL ${this.ballNumber} READY • SKILL SHOT LIT`);
  }

  addScore(points, x, y, label = null, color = '#fde68a') {
    const mult = this.multiballActive ? this.multiplier * 2 : this.multiplier;
    const awarded = Math.round(points * mult);
    this.score += awarded;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      saveHighScore(this.highScore);
    }
    if (x != null && y != null) {
      const safeX = Math.max(84, Math.min(430, x));
      const text = label ? `${label} +${awarded.toLocaleString()}` : `+${awarded.toLocaleString()}`;
      this.popups.push({ x: safeX, y, text, color, life: 1.0, maxLife: 1.0 });
    }
    return awarded;
  }

  setCallout(text, logIt = true) {
    this.callout = text;
    this.calloutTimer = 2.6;
    if (logIt) {
      this.feedLog.unshift(text);
      if (this.feedLog.length > 6) this.feedLog.pop();
    }
  }

  spawnSparks(x, y, color = '#fbbf24', count = 8) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.65,
      });
    }
  }

  rotateRollovers(direction) {
    if (this.tilted || this.mode !== 'playing') return;
    if (direction < 0) {
      this.rollovers = [this.rollovers[1], this.rollovers[2], this.rollovers[0]];
      if (this.skillShotActive) {
        this.skillShotLane = (this.skillShotLane + 2) % 3;
      }
    } else {
      this.rollovers = [this.rollovers[2], this.rollovers[0], this.rollovers[1]];
      if (this.skillShotActive) {
        this.skillShotLane = (this.skillShotLane + 1) % 3;
      }
    }
  }

  registerNudge(world, audio, dirX, dirY) {
    if (this.mode !== 'playing' || this.tilted) return;
    world.nudge(dirX * PHYSICS.nudgeImpulseX, dirY * PHYSICS.nudgeImpulseY);
    this.shake = Math.min(10, this.shake + 5.5);
    this.tiltMeter += 1.0;
    audio.playNudge();
    if (this.tiltMeter >= PHYSICS.tiltThreshold) {
      this.tilted = true;
      this.ballSaveTimer = 0;
      this.setCallout('TILT! FLIPPERS & SOLENOIDS LOCKED');
      audio.playTilt();
    } else if (this.tiltMeter >= PHYSICS.tiltThreshold - 1.05) {
      this.setCallout('DANGER! TILT WARNING');
    } else {
      this.setCallout('TABLE NUDGED', false);
    }
  }

  advanceCombo(world) {
    this.comboCount += 1;
    this.comboTimer = 6.5;
    if (this.comboCount > this.bestCombo) {
      this.bestCombo = this.comboCount;
    }
    return this.comboCount;
  }

  update(dt, world, audio) {
    if (this.mode !== 'playing') return;

    if (this.ballSaveTimer > 0) {
      this.ballSaveTimer = Math.max(0, this.ballSaveTimer - dt);
    }
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.comboCount = 0;
    }
    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - dt);
    }
    if (this.tiltMeter > 0 && !this.tilted) {
      this.tiltMeter = Math.max(0, this.tiltMeter - PHYSICS.tiltDecayPerSec * dt);
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 28);
    }
    if (this.pendingDropResetTimer > 0) {
      this.pendingDropResetTimer -= dt;
      if (this.pendingDropResetTimer <= 0) {
        world.dropTargetsUp = [true, true, true];
      }
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y -= dt * 30;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 220 * dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }

    // Track when multiball ends (down to 1 ball)
    if (this.multiballActive && world.balls.length <= 1) {
      this.multiballActive = false;
      this.jackpotLit = false;
      this.setCallout('MULTIBALL COMPLETE • REBUILD LOCKS');
    }
  }

  handlePhysicsEvents(events, world, audio) {
    for (const ev of events) {
      switch (ev.type) {
        case 'plunger':
          if (!this.ballLaunched) {
            this.ballLaunched = true;
            this.ballSaveTimer = 14.0;
          }
          audio.playPlunger();
          this.setCallout('SPHERE LAUNCHED • TIMEWARDEN SAVE LIT', false);
          break;

        case 'flipper-hit':
          audio.playFlipperHit();
          this.spawnSparks(ev.x, ev.y, '#e6b85c', 4);
          break;

        case 'bumper':
          this.skillShotActive = false;
          this.bonusBank += 350;
          this.shake = Math.min(6, this.shake + 2.2);
          this.addScore(SCORES.bumper, ev.x, ev.y - 18, null, ev.color);
          this.spawnSparks(ev.x, ev.y, ev.color, 7);
          audio.playBumper(POP_BUMPERS.findIndex((b) => b.id === ev.id));
          break;

        case 'slingshot':
          this.bonusBank += 200;
          this.shake = Math.min(5, this.shake + 1.8);
          this.addScore(SCORES.slingshot, ev.x, ev.y - 14, 'SLING', '#fbbf24');
          this.spawnSparks(ev.x, ev.y, '#fbbf24', 5);
          audio.playSlingshot();
          break;

        case 'rollover':
          if (this.skillShotActive && ev.index === this.skillShotLane) {
            this.skillShotActive = false;
            this.multIndex = Math.min(MULT_LADDER.length - 1, this.multIndex + 1);
            this.multiplier = MULT_LADDER[this.multIndex];
            this.addScore(SCORES.skillShot, ev.x, ev.y + 18, 'SKILL SHOT!', '#10b981');
            this.spawnSparks(ev.x, ev.y, '#10b981', 12);
            this.setCallout(`SKILL SHOT! +${SCORES.skillShot.toLocaleString()} & ${this.multiplier}X`);
            audio.playChime(3);
          } else {
            this.skillShotActive = false;
            this.addScore(SCORES.rollover, ev.x, ev.y + 16);
            audio.playRollover(ev.index);
          }
          this.rollovers[ev.index] = true;
          if (this.rollovers.every(Boolean)) {
            this.rollovers = [false, false, false];
            this.multIndex = Math.min(MULT_LADDER.length - 1, this.multIndex + 1);
            this.multiplier = MULT_LADDER[this.multIndex];
            this.bonusBank += 5000;
            this.addScore(SCORES.rolloverBank, 269, 138, `S-U-N ${this.multiplier}X!`, '#fbbf24');
            this.setCallout(`S-U-N COMPLETE • BONUS ${this.multiplier}X!`);
            audio.playChime(4);
          }
          break;

        case 'drop-target':
          this.skillShotActive = false;
          this.bonusBank += 1500;
          this.addScore(SCORES.dropTarget, ev.x + 48, ev.y + 6, `TARGET ${ev.label}`, '#f6eed9');
          this.spawnSparks(ev.x, ev.y, '#f6eed9', 8);
          audio.playDropTarget();
          if (world.dropTargetsUp.every((up) => !up)) {
            this.lockLit = true;
            this.pendingDropResetTimer = 1.6;
            if (!this.multiballActive && this.locksCollected === 0) {
              this.locksCollected = 1;
              this.addScore(SCORES.dropBankBonus, 245, 398, 'LOCK 1/2 ENGAGED!', '#10b981');
              this.setCallout('CHRONO BANK CLEARED • LOCK 1/2! SHOOT VAULT FOR MULTIBALL!');
            } else {
              this.addScore(SCORES.dropBankBonus, 245, 398, 'VAULT LOCK LIT!', '#fbbf24');
              this.setCallout('CHRONO BANK CLEARED • ORRERY VAULT JACKPOT LIT!');
            }
            audio.playChime(5);
          }
          break;

        case 'standup':
          this.skillShotActive = false;
          this.bonusBank += 1000;
          this.addScore(SCORES.standup, ev.x, ev.y - 10, ev.label, ev.color);
          this.spawnSparks(ev.x, ev.y, ev.color, 6);
          if (ev.id === 'sol') {
            this.ballSaveTimer = Math.max(this.ballSaveTimer, 8.0);
            this.setCallout('SOL TARGET: TIMEWARDEN SAVE EXTENDED');
          } else {
            this.comboTimer = Math.max(this.comboTimer, 6.0);
            this.setCallout('LUNA TARGET: COMBO TIMER EXTENDED');
          }
          audio.playStandup();
          break;

        case 'spinner':
          this.spinnerTicks += 1;
          this.bonusBank += 150;
          this.addScore(SCORES.spinnerTick);
          audio.playSpinnerTick();
          break;

        case 'orbit': {
          this.skillShotActive = false;
          this.orbitsHit += 1;
          const combo = this.advanceCombo(world);
          this.bonusBank += 2500;
          this.addScore(SCORES.orbitLoop * combo, ev.x - 24, ev.y, `COMET ORBIT x${combo}`, '#38bdf8');
          this.spawnSparks(ev.x, ev.y, '#38bdf8', 10);
          this.setCallout(`COMET ORBIT LOOP! COMBO ${combo}X`);
          audio.playChime(2);
          break;
        }

        case 'ramp-enter': {
          this.skillShotActive = false;
          this.rampsHit += 1;
          const combo = this.advanceCombo(world);
          this.bonusBank += 4000;
          const base = this.multiballActive && this.jackpotLit ? SCORES.jackpot : SCORES.rampShot;
          const label = this.multiballActive && this.jackpotLit ? 'JACKPOT!' : `RAMP x${combo}`;
          this.addScore(base * combo, 232, 372, label, '#fbbf24');
          this.spawnSparks(ev.x, ev.y, '#fbbf24', 12);
          this.setCallout(`${label} • +${(base * combo).toLocaleString()}`);
          audio.playRampSweep();
          break;
        }

        case 'ramp-exit':
          audio.playRollover(0);
          break;

        case 'vault':
          this.skillShotActive = false;
          this.spawnSparks(ev.x, ev.y, '#fbbf24', 14);
          if (this.multiballActive) {
            this.addScore(SCORES.jackpot, ev.x, ev.y + 18, 'ORRERY JACKPOT!', '#fbbf24');
            this.setCallout('ORRERY VAULT JACKPOT! +50,000');
            audio.playFanfare();
          } else if (ev.lockLit || this.locksCollected > 0) {
            this.locksCollected += 1;
            if (this.locksCollected >= 2) {
              this.lockLit = false;
              this.locksCollected = 0;
              this.multiballActive = true;
              this.jackpotLit = true;
              this.ballSaveTimer = Math.max(this.ballSaveTimer, 16.0);
              this.addScore(SCORES.multiballStart, 259, 430, 'GRAND ALIGNMENT!', '#10b981');
              this.setCallout('3-BALL GRAND ALIGNMENT MULTIBALL! 2X SCORING!');
              world.spawnBallFromVault(-160, 410);
              world.spawnBallFromVault(155, 430);
              audio.playFanfare();
            } else {
              this.lockLit = true;
              this.addScore(SCORES.vaultLock, ev.x + 28, ev.y + 18, `LOCK ${this.locksCollected}/2`, '#10b981');
              this.setCallout(`SPHERE LOCKED (${this.locksCollected}/2) • SHOOT VAULT AGAIN!`);
              audio.playChime(5);
            }
          } else {
            this.addScore(10000, ev.x, ev.y + 18, 'VAULT BONUS', '#e6b85c');
            this.setCallout('ORRERY VAULT! CLEAR I-II-III TO LIGHT LOCK');
            audio.playChime(2);
          }
          break;

        case 'drain':
          if (world.balls.length === 0) {
            if (this.ballSaveTimer > 0 && !this.tilted) {
              // Rescue ball via Timewarden Ball Save!
              this.ballSaveTimer = 0;
              world.spawnBallFromVault(95, 360);
              this.setCallout('TIMEWARDEN BALL SAVED! KEEP FLIPPING!');
              audio.playFanfare();
            } else {
              const endBonus = this.tilted ? 0 : this.bonusBank * this.multiplier;
              if (endBonus > 0) {
                this.score += endBonus;
                if (this.score > this.highScore) {
                  this.highScore = this.score;
                  saveHighScore(this.highScore);
                }
              }
              audio.playDrain();
              if (this.ballNumber < this.totalBalls) {
                this.setCallout(`BALL ${this.ballNumber} DRAINED • BONUS +${endBonus.toLocaleString()}`);
                this.prepareNextBall(world);
              } else {
                this.mode = 'gameover';
                this.setCallout(`GAME OVER • FINAL SCORE ${this.score.toLocaleString()}`);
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
