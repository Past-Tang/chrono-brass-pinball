/**
 * Chrono-Brass: Solaris Orrery 3D — Deep Observatory Pinball Ruleset
 * Progression loops:
 *   - Skill Shot (flashing top S-O-L lane on plunge) & flipper Lane Change
 *   - 2X -> 4X -> 6X -> 8X Playfield Multiplier ladder
 *   - SOLARIS 7-Letter celestial progression -> Solar Super Bonus
 *   - 4 Planetary Drop Targets (I-II-III-IV) -> Lights Orrery Lock & Multiplier
 *   - Orrery Lock Scoop (Lock 1 -> Lock 2 -> 3-BALL ECLIPSE MULTIBALL w/ Jackpots!)
 *   - Dual Sky-Ramp Combo chain (Eclipse <-> Solstice) with escalating multipliers
 *   - Solar Surge vs Bank risk-reward overdrive mode (B key)
 *   - Timewarden Ball Save, Left Outlane Solar Kickback, End-of-Ball Bonus & High Score
 */

const HIGH_SCORE_KEY = 'chrono_brass_solaris_orrery_3d_hi_v3';
const SOLARIS_WORD = 'SOLARIS';
const MULTIPLIER_STEPS = [1, 2, 4, 6, 8];

export class OrreryRulesEngine {
  constructor(listeners = {}) {
    this.listeners = listeners;
    this._pendingTimers = [];
    this.highScore = this._loadHighScore();
    this.resetGame();
  }

  _schedule(fn, ms) {
    const id = setTimeout(() => {
      const idx = this._pendingTimers.indexOf(id);
      if (idx >= 0) this._pendingTimers.splice(idx, 1);
      fn();
    }, ms);
    this._pendingTimers.push(id);
    return id;
  }

  _clearPendingTimers() {
    for (const id of this._pendingTimers) clearTimeout(id);
    this._pendingTimers.length = 0;
  }

  _loadHighScore() {
    try {
      const raw = window.localStorage.getItem(HIGH_SCORE_KEY);
      const val = Number.parseInt(raw || '0', 10);
      return Number.isFinite(val) && val > 0 ? val : 185000;
    } catch {
      return 185000;
    }
  }

  _saveHighScore(score) {
    if (score <= this.highScore) return;
    this.highScore = score;
    try {
      window.localStorage.setItem(HIGH_SCORE_KEY, String(score));
    } catch {
      // Ignore private-mode storage restrictions
    }
  }

  resetGame() {
    this._clearPendingTimers();
    this.phase = 'playing'; // 'playing' | 'ball_bonus' | 'game_over'
    this.score = 0;
    this.ballNumber = 1;
    this.maxBalls = 3;
    this.multiplierIdx = 0;
    this.topLanes = [false, false, false];
    this.solarisLit = [false, false, false, false, false, false, false];
    this.solarisCycles = 0;
    this.dropsCleared = [false, false, false, false];
    this.dropBanksCompleted = 0;

    // Lock & 3-Ball Eclipse Multiball
    this.lockLit = true; // First lock open via scoop or drop targets for exciting early chase
    this.lockedBalls = 0;
    this.multiballActive = false;
    this.multiballJackpots = 0;

    // Sky-Ramp Combos
    this.rampComboCount = 0;
    this.rampComboTimer = 0;
    this.lastRampId = null;

    // Skill Shot, Ball Save & Solar Kickback
    this.skillShotActive = true;
    this.skillShotLane = 1; // 0:S, 1:O, 2:L
    this.skillShotBlink = 0;
    this.ballSaveTimer = 0;
    this.kickbackLit = true;

    // Bank vs Surge Risk-Reward Mode
    this.surgeActive = false;
    this.surgeBank = 0;

    // Per-ball & total telemetry for End-of-Ball Bonus breakdown
    this.ballStats = this._emptyBallStats();
    this.totalStats = this._emptyBallStats();
    this.lastBonusSummary = null;

    // Live DMD callout queue
    this.calloutText = 'SOLARIS ORRERY 3D';
    this.calloutSub = 'HOLD SPACE TO LAUNCH · AIM LIT LANE';
    this.calloutTimer = 0;
    this.calloutPriority = 0;
    this.lightShowTimer = 0;
  }

  _emptyBallStats() {
    return {
      bumperHits: 0,
      rampsCompleted: 0,
      maxCombo: 0,
      dropTargets: 0,
      orreryLocks: 0,
      jackpots: 0,
      spinTicks: 0,
    };
  }

  get multiplier() {
    return MULTIPLIER_STEPS[this.multiplierIdx] || 1;
  }

  addScore(basePoints, allowSurge = true) {
    const mult = this.multiplier * (this.multiballActive ? 2 : 1);
    const awarded = Math.round(basePoints * mult);
    if (this.surgeActive && allowSurge) {
      // Surge mode channels 1.6x points into a volatile pool that pays big when banked!
      this.surgeBank += Math.round(awarded * 1.6);
      this.score += Math.round(awarded * 0.65);
    } else {
      this.score += awarded;
    }
    this._saveHighScore(this.score);
    return awarded;
  }

  pushCallout(text, sub = '', duration = 2.4, priority = 1) {
    if (this.calloutTimer > 0 && priority < this.calloutPriority) return;
    this.calloutText = text;
    this.calloutSub = sub;
    this.calloutTimer = duration;
    this.calloutPriority = priority;
  }

  update(dt) {
    if (this.ballSaveTimer > 0) {
      this.ballSaveTimer = Math.max(0, this.ballSaveTimer - dt);
    }
    if (this.rampComboTimer > 0) {
      this.rampComboTimer = Math.max(0, this.rampComboTimer - dt);
      if (this.rampComboTimer === 0) {
        this.rampComboCount = 0;
        this.lastRampId = null;
      }
    }
    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - dt);
      if (this.calloutTimer === 0) {
        this.calloutPriority = 0;
      }
    }
    if (this.lightShowTimer > 0) {
      this.lightShowTimer = Math.max(0, this.lightShowTimer - dt);
    }
    if (this.skillShotActive) {
      this.skillShotBlink += dt;
      if (this.skillShotBlink >= 1.05) {
        this.skillShotBlink = 0;
        this.skillShotLane = (this.skillShotLane + 1) % 3;
      }
    }
  }

  onPlungerLaunch(pull) {
    this.ballSaveTimer = Math.max(this.ballSaveTimer, 11.0);
    this.pushCallout(
      pull > 0.88 ? 'FULL ORBIT LAUNCH!' : 'SKILL SHOT ARMED',
      'HIT FLASHING TOP LANE FOR +30,000',
      2.2,
      1
    );
  }

  // Flipper Lane Change: shifts top S-O-L lights left or right like real Williams/Bally machines
  cycleTopLanes(side) {
    if (side === 'left') {
      this.topLanes = [this.topLanes[1], this.topLanes[2], this.topLanes[0]];
    } else {
      this.topLanes = [this.topLanes[2], this.topLanes[0], this.topLanes[1]];
    }
  }

  toggleSurgeMode() {
    if (this.phase !== 'playing') return;
    if (!this.surgeActive) {
      this.surgeActive = true;
      this.pushCallout('SOLAR SURGE ACTIVE!', 'HIT SKY-RAMP OR LOCK TO BANK 1.6X POOL', 2.4, 2);
      if (this.listeners.onSurgeToggle) this.listeners.onSurgeToggle(true);
    } else {
      this.bankSurgePool('MANUAL BANK');
    }
  }

  bankSurgePool(reason = 'SURGE BANKED!') {
    if (!this.surgeActive && this.surgeBank <= 0) return 0;
    const payout = this.surgeBank;
    this.surgeActive = false;
    this.surgeBank = 0;
    if (payout > 0) {
      this.score += payout;
      this._saveHighScore(this.score);
      this.pushCallout(`${reason} +${payout.toLocaleString()}`, 'SOLAR CAPACITOR SECURED', 2.6, 3);
      if (this.listeners.onEvent) this.listeners.onEvent('surge-bank', payout);
    }
    return payout;
  }

  _advanceSolarisLetter(physics = null) {
    const idx = this.solarisLit.indexOf(false);
    if (idx >= 0) {
      this.solarisLit[idx] = true;
      const ch = SOLARIS_WORD[idx];
      if (!this.solarisLit.includes(false)) {
        // Completed full SOLARIS celestial word -> advances Multiplier + locks a Planet!
        this.solarisCycles += 1;
        this.solarisLit.fill(false);
        this.kickbackLit = true;
        this.lockLit = true;
        this._advanceMultiplier();
        const bonus = this.addScore(35000, false);
        this.lightShowTimer = 2.6;
        if (physics && !this.multiballActive) {
          this._creditPlanetLock(physics, 'SOLARIS ALIGNMENT');
        } else {
          this.pushCallout(`SOLARIS COMPLETE! +${bonus.toLocaleString()}`, 'MULTIPLIER UP · LOCK & KICKBACK LIT', 3.0, 4);
        }
        if (this.listeners.onEvent) this.listeners.onEvent('solaris-complete', bonus);
      }
      return ch;
    }
    return null;
  }

  _creditPlanetLock(physics, sourceLabel = 'PLANET LOCKED') {
    this.lockedBalls += 1;
    this.ballStats.orreryLocks += 1;
    this.totalStats.orreryLocks += 1;
    if (this.lockedBalls >= 2) {
      this.lockedBalls = 0;
      this.lockLit = false;
      this.multiballActive = true;
      this.ballSaveTimer = Math.max(this.ballSaveTimer, 14.0);
      const pts = this.addScore(35000, false);
      this.lightShowTimer = 4.5;
      this.pushCallout(
        'ECLIPSE MULTIBALL!',
        `3-BALL CHAOS · 2X ALL SCORES · +${pts.toLocaleString()}`,
        4.2,
        5
      );
      if (this.listeners.onMultiballStart) this.listeners.onMultiballStart();
      this._schedule(() => { if (this.phase === 'playing') physics.spawnMultiballFromScoop(-4.2, 13.8); }, 350);
      this._schedule(() => { if (this.phase === 'playing') physics.spawnAutoLaunchedBall(0.88); }, 780);
      return true;
    }
    const pts = this.addScore(18000);
    this.lightShowTimer = 2.0;
    this.pushCallout(
      `${sourceLabel} ${this.lockedBalls}/2! +${pts.toLocaleString()}`,
      'LOCK ONE MORE FOR 3-BALL ECLIPSE MULTIBALL!',
      2.8,
      4
    );
    if (this.listeners.onEvent) this.listeners.onEvent('ball-lock', this.lockedBalls);
    return false;
  }

  _advanceMultiplier() {
    if (this.multiplierIdx < MULTIPLIER_STEPS.length - 1) {
      this.multiplierIdx += 1;
      return true;
    }
    return false;
  }

  onBumperHit(bumper, physics = null) {
    this.skillShotActive = false;
    this.ballStats.bumperHits += 1;
    this.totalStats.bumperHits += 1;
    const pts = this.addScore(bumper.points + (this.multiballActive ? 1500 : 0));
    if (this.ballStats.bumperHits % 5 === 0) {
      this._advanceSolarisLetter(physics);
      this.pushCallout(`${bumper.label} SUPER BUMPER!`, `SOLARIS LETTER LIT · +${pts.toLocaleString()}`, 1.8, 1);
    } else {
      this.pushCallout(`${bumper.label} POP +${pts.toLocaleString()}`, `MULTIPLIER ${this.multiplier}X`, 1.1, 0);
    }
  }

  onSlingshotHit() {
    this.skillShotActive = false;
    this.addScore(450);
  }

  onSpinnerTick() {
    this.ballStats.spinTicks += 1;
    this.totalStats.spinTicks += 1;
    this.addScore(650);
  }

  onRollover(ro) {
    if (ro.group === 'top') {
      const idx = ro.letter === 'S' ? 0 : ro.letter === 'O' ? 1 : 2;
      if (this.skillShotActive && idx === this.skillShotLane) {
        this.skillShotActive = false;
        this._advanceMultiplier();
        const pts = this.addScore(30000, false);
        this.lightShowTimer = 2.0;
        this.pushCallout(`SKILL SHOT! +${pts.toLocaleString()}`, `MULTIPLIER NOW ${this.multiplier}X!`, 2.6, 3);
        if (this.listeners.onEvent) this.listeners.onEvent('skill-shot', pts);
      } else {
        this.skillShotActive = false;
        this.addScore(2500);
      }
      this.topLanes[idx] = true;
      if (this.topLanes.every(Boolean)) {
        this.topLanes = [false, false, false];
        const stepped = this._advanceMultiplier();
        const bonus = this.addScore(stepped ? 12000 : 25000);
        this.pushCallout(
          stepped ? `MULTIPLIER ${this.multiplier}X!` : `MAX 8X OVERDRIVE!`,
          `S-O-L LANES CLEARED +${bonus.toLocaleString()}`,
          2.4,
          2
        );
      }
    } else if (ro.group === 'inlane') {
      this.addScore(1500);
      this.rampComboTimer = Math.max(this.rampComboTimer, 5.5);
    } else if (ro.group === 'outlane') {
      this.addScore(3000);
    }
  }

  onDropTargetHit(target, idx, physics) {
    this.skillShotActive = false;
    this.dropsCleared[idx] = true;
    this.ballStats.dropTargets += 1;
    this.totalStats.dropTargets += 1;
    const pts = this.addScore(4500);
    this._advanceSolarisLetter(physics);

    if (this.dropsCleared.every(Boolean)) {
      this.dropBanksCompleted += 1;
      this.dropsCleared = [false, false, false, false];
      this.lockLit = true;
      this.kickbackLit = true;
      this._advanceMultiplier();
      const bankPts = this.addScore(25000);
      this.lightShowTimer = 2.2;
      if (!this.multiballActive) {
        this._creditPlanetLock(physics, 'PLANET BANK LOCK');
      } else {
        this.pushCallout(`PLANETARY BANK CLEARED! +${bankPts.toLocaleString()}`, 'MULTIPLIER UP · KICKBACK LIT!', 2.8, 3);
      }
      this._schedule(() => physics.resetDropTargets(), 650);
      if (this.listeners.onEvent) this.listeners.onEvent('drop-bank-clear', bankPts);
    } else {
      const remaining = this.dropsCleared.filter((v) => !v).length;
      this.pushCallout(
        `${target.planet} TARGET ${target.numeral} +${pts.toLocaleString()}`,
        `${remaining} REMAINING FOR PLANET LOCK`,
        1.7,
        1
      );
    }
  }

  onRampEnter(ramp) {
    this.skillShotActive = false;
    this.pushCallout(`${ramp.name}`, 'CLIMBING CELESTIAL GLASS ARC...', 1.4, 1);
  }

  onRampComplete(ramp, physics = null) {
    this.ballStats.rampsCompleted += 1;
    this.totalStats.rampsCompleted += 1;
    const isCrossCombo = this.rampComboTimer > 0 && this.lastRampId && this.lastRampId !== ramp.id;
    this.rampComboCount = this.rampComboTimer > 0 ? this.rampComboCount + 1 : 1;
    this.ballStats.maxCombo = Math.max(this.ballStats.maxCombo, this.rampComboCount);
    this.totalStats.maxCombo = Math.max(this.totalStats.maxCombo, this.rampComboCount);
    this.rampComboTimer = 7.5;
    this.lastRampId = ramp.id;

    this._advanceSolarisLetter(physics);
    this.lockLit = true;

    // Bank Surge pool automatically on a clean Sky-Ramp completion!
    if (this.surgeActive && this.surgeBank > 0) {
      this.bankSurgePool('SKY-RAMP SURGE BANK!');
    }

    if (this.multiballActive) {
      this.multiballJackpots += 1;
      this.ballStats.jackpots += 1;
      this.totalStats.jackpots += 1;
      const isSuper = this.multiballJackpots % 3 === 0;
      const base = isSuper ? 50000 : 25000;
      const pts = this.addScore(base, false);
      this.lightShowTimer = 2.8;
      this.pushCallout(
        isSuper ? `SUPER JACKPOT! +${pts.toLocaleString()}` : `ECLIPSE JACKPOT! +${pts.toLocaleString()}`,
        `${ramp.name} · MULTIBALL 2X ACTIVE`,
        2.8,
        4
      );
      if (this.listeners.onEvent) this.listeners.onEvent(isSuper ? 'super-jackpot' : 'jackpot', pts);
      return;
    }

    const base = 12000 + this.rampComboCount * 6000 + (isCrossCombo ? 5000 : 0);
    const pts = this.addScore(base);
    this.lightShowTimer = 1.6;
    this.pushCallout(
      `SKY-RAMP COMBO x${this.rampComboCount} · +${pts.toLocaleString()}`,
      isCrossCombo ? 'CROSS-ORBIT BONUS · ORRERY LOCK LIT!' : `${ramp.name} COMPLETE!`,
      2.6,
      3
    );
    if (this.listeners.onEvent) this.listeners.onEvent('ramp-complete', pts);
  }

  onScoopCapture(physics) {
    this.skillShotActive = false;
    if (this.surgeActive && this.surgeBank > 0) {
      this.bankSurgePool('VAULT SURGE BANK!');
    }

    if (this.multiballActive) {
      const pts = this.addScore(30000, false);
      this.lightShowTimer = 2.0;
      this.pushCallout(`ORRERY VAULT +${pts.toLocaleString()}`, 'SHOOT SKY-RAMPS FOR SUPER JACKPOT!', 2.4, 3);
      return 'eject';
    }

    if (this.lockLit) {
      this._creditPlanetLock(physics, 'PLANET LOCKED');
      return 'eject';
    }

    const pts = this.addScore(8000);
    this.lockLit = true;
    this.pushCallout(`ORRERY SCOOP +${pts.toLocaleString()}`, 'LOCK NOW LIT!', 2.0, 2);
    return 'eject';
  }

  shouldKickback() {
    return this.kickbackLit;
  }

  onKickbackFire() {
    this.kickbackLit = false;
    const pts = this.addScore(6500);
    this.pushCallout(`SOLAR KICKBACK! +${pts.toLocaleString()}`, 'OUTLANE SAVED · CLEAR TARGETS TO RELIGHT', 2.2, 3);
  }

  onTilt() {
    this.surgeActive = false;
    this.surgeBank = 0;
    this.pushCallout('TILT! PLUMB-BOB TRIPPED', 'FLIPPERS LOCKED FOR CURRENT BALL', 3.5, 5);
  }

  onTiltWarning(count) {
    this.pushCallout(`DANGER! WARNING ${count}`, 'EASY ON THE CABINET NUDGE', 1.8, 3);
  }

  onBallDrain(physics) {
    // Still have live balls on table (Multiball continuing)
    if (physics.balls.length > 0) {
      if (this.multiballActive && physics.balls.length === 1) {
        this.multiballActive = false;
        this.lockLit = true;
        this.pushCallout('MULTIBALL COMPLETE', 'SINGLE BALL PLAY · LOCK RELIT!', 2.4, 3);
      }
      return 'continue';
    }

    // Timewarden Ball Save rescue!
    if (this.ballSaveTimer > 0 && !physics.tilted) {
      this.ballSaveTimer = 0;
      this.pushCallout('BALL SAVED!', 'TIMEWARDEN RESCUE · AUTO-LAUNCHING', 2.6, 4);
      if (this.listeners.onEvent) this.listeners.onEvent('ball-save', 0);
      this._schedule(() => {
        if (this.phase === 'playing') physics.spawnAutoLaunchedBall(0.84);
      }, 450);
      return 'saved';
    }

    // Surge risk penalty on drain
    if (this.surgeActive && this.surgeBank > 0) {
      const salvaged = Math.round(this.surgeBank * 0.5);
      this.score += salvaged;
      this._saveHighScore(this.score);
      this.surgeActive = false;
      this.surgeBank = 0;
    }

    // Compute End-of-Ball Bonus with 100% exact transparent arithmetic (no hidden constant!)
    const tilted = physics.tilted;
    const s = this.ballStats;
    const bumperBonus = s.bumperHits * 1000;
    const rampBonus = s.rampsCompleted * 8500;
    const dropBonus = s.dropTargets * 3500;
    const lockBonus = s.orreryLocks * 10000 + s.jackpots * 15000;
    const baseBonus = tilted ? 0 : bumperBonus + rampBonus + dropBonus + lockBonus;
    const bonusMult = tilted ? 1 : this.multiplier;
    const totalBonus = baseBonus * bonusMult;

    this.score += totalBonus;
    this._saveHighScore(this.score);

    const isGameOver = this.ballNumber >= this.maxBalls;
    this.phase = isGameOver ? 'game_over' : 'ball_bonus';
    this.lastBonusSummary = {
      ballNumber: this.ballNumber,
      maxBalls: this.maxBalls,
      tilted,
      bumperHits: s.bumperHits,
      rampsCompleted: s.rampsCompleted,
      maxCombo: s.maxCombo,
      dropTargets: s.dropTargets,
      orreryLocks: s.orreryLocks,
      jackpots: s.jackpots,
      totalStats: { ...this.totalStats },
      baseBonus,
      bonusMult,
      totalBonus,
      score: this.score,
      highScore: this.highScore,
      isGameOver,
    };

    this.pushCallout(
      isGameOver ? `GAME OVER · ${this.score.toLocaleString()}` : `BALL ${this.ballNumber} BONUS +${totalBonus.toLocaleString()}`,
      isGameOver ? 'PRESS SPACE OR CLICK TO PLAY AGAIN' : 'PRESS SPACE FOR NEXT BALL',
      5.0,
      5
    );
    if (this.listeners.onBallEnd) this.listeners.onBallEnd(this.lastBonusSummary);
    return isGameOver ? 'game_over' : 'ball_bonus';
  }

  advanceToNextBall(physics) {
    if (this.phase === 'game_over') {
      this.resetGame();
      physics.resetTableObjects();
      physics.balls.length = 0;
      physics.spawnBallInShooter();
      return 'new_game';
    }
    if (this.phase !== 'ball_bonus') return 'noop';

    this._clearPendingTimers();
    this.ballNumber += 1;
    this.phase = 'playing';
    this.multiplierIdx = 0;
    this.topLanes = [false, false, false];
    this.rampComboCount = 0;
    this.rampComboTimer = 0;
    this.lastRampId = null;
    this.skillShotActive = true;
    this.kickbackLit = true;
    this.surgeActive = false;
    this.surgeBank = 0;
    this.ballStats = this._emptyBallStats();
    this.lastBonusSummary = null;

    physics.resetTableObjects();
    physics.balls.length = 0;
    physics.spawnBallInShooter();
    this.pushCallout(`BALL ${this.ballNumber} OF ${this.maxBalls}`, 'HOLD SPACE TO LAUNCH · SKILL SHOT READY', 2.5, 2);
    return 'next_ball';
  }
}
