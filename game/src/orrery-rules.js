// Chrono-Brass: Solaris Orrery 3D — Deep Observatory Pinball Ruleset & Simulation-Clock Scheduler

const HIGH_SCORE_KEY = 'chrono_brass_solaris_orrery_3d_hi_v3';
const SOLARIS_WORD = 'SOLARIS';
const MULTIPLIER_STEPS = [1, 2, 4, 6, 8];

export class OrreryRulesEngine {
  constructor(listeners = {}) {
    this.listeners = listeners;
    this._simTasks = [];
    this.highScore = this._loadHighScore();
    this.resetGame();
  }

  _scheduleSim(delaySec, fn, tag = 'general') {
    this._simTasks.push({ delay: delaySec, fn, tag });
  }

  _pendingSimCount(tag) {
    let n = 0;
    for (const t of this._simTasks) if (t.tag === tag) n++;
    return n;
  }

  _clearSimTasks(keepTag = null) {
    if (!keepTag) this._simTasks.length = 0;
    else this._simTasks = this._simTasks.filter((t) => t.tag === keepTag);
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
    try { window.localStorage.setItem(HIGH_SCORE_KEY, String(score)); } catch {}
  }

  resetGame() {
    this._clearSimTasks();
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

    this.lockLit = true;
    this.lockedBalls = 0;
    this.multiballActive = false;
    this.multiballJackpots = 0;

    this.rampComboCount = 0;
    this.rampComboTimer = 0;
    this.lastRampId = null;

    this.skillShotActive = true;
    this.skillShotLane = 1;
    this.skillShotBlink = 0;
    this.ballSaveTimer = 0;
    this.kickbackLit = true;

    this.surgeActive = false;
    this.surgeBank = 0;

    this.ballStats = this._emptyStats();
    this.totalStats = this._emptyStats();
    this.lastBonusSummary = null;

    this.calloutText = 'SOLARIS ORRERY 3D';
    this.calloutSub = 'HOLD SPACE TO LAUNCH · AIM LIT TOP LANE';
    this.calloutTimer = 0;
    this.calloutPriority = 0;
    this.lightShowTimer = 0;
  }

  _emptyStats() {
    return { bumperHits: 0, rampsCompleted: 0, maxCombo: 0, dropTargets: 0, orreryLocks: 0, jackpots: 0, spinTicks: 0 };
  }

  get multiplier() {
    return MULTIPLIER_STEPS[this.multiplierIdx] || 1;
  }

  // Honest scoring: in Surge mode, 30% credits immediately + 150% enters volatile pool (1.8x if banked, pool lost on unsaved drain!)
  addScore(basePoints, allowSurge = true) {
    if (this.phase !== 'playing') return { immediate: 0, surgeAdded: 0, awarded: 0 };
    const mult = this.multiplier * (this.multiballActive ? 2 : 1);
    const awarded = Math.round(basePoints * mult);
    let immediate = awarded;
    let surgeAdded = 0;
    if (this.surgeActive && allowSurge) {
      immediate = Math.round(awarded * 0.30);
      surgeAdded = Math.round(awarded * 1.50);
      this.surgeBank += surgeAdded;
      this.score += immediate;
    } else {
      this.score += immediate;
    }
    this._saveHighScore(this.score);
    return { immediate, surgeAdded, awarded };
  }

  _fmtAward(res) {
    if (res.surgeAdded > 0) return `+${res.immediate.toLocaleString()} (+${res.surgeAdded.toLocaleString()} SURGE)`;
    return `+${res.immediate.toLocaleString()}`;
  }

  pushCallout(text, sub = '', duration = 2.4, priority = 1) {
    if (this.calloutTimer > 0 && priority < this.calloutPriority) return;
    this.calloutText = text;
    this.calloutSub = sub;
    this.calloutTimer = duration;
    this.calloutPriority = priority;
  }

  update(dt) {
    if (this.phase !== 'playing') return;
    // Advance simulation-clock delayed tasks (pauses automatically when game is paused or Rules open!)
    for (let i = this._simTasks.length - 1; i >= 0; i--) {
      this._simTasks[i].delay -= dt;
      if (this._simTasks[i].delay <= 0) {
        const task = this._simTasks.splice(i, 1)[0];
        task.fn();
      }
    }
    if (this.ballSaveTimer > 0) this.ballSaveTimer = Math.max(0, this.ballSaveTimer - dt);
    if (this.rampComboTimer > 0) {
      this.rampComboTimer = Math.max(0, this.rampComboTimer - dt);
      if (this.rampComboTimer === 0) { this.rampComboCount = 0; this.lastRampId = null; }
    }
    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - dt);
      if (this.calloutTimer === 0) this.calloutPriority = 0;
    }
    if (this.lightShowTimer > 0) this.lightShowTimer = Math.max(0, this.lightShowTimer - dt);
    if (this.skillShotActive) {
      this.skillShotBlink += dt;
      if (this.skillShotBlink >= 1.05) {
        this.skillShotBlink = 0;
        this.skillShotLane = (this.skillShotLane + 1) % 3;
      }
    }
  }

  onPlungerLaunch(pull) {
    if (this.phase !== 'playing') return;
    this.ballSaveTimer = Math.max(this.ballSaveTimer, 11.0);
    this.pushCallout(
      pull > 0.88 ? 'FULL ORBIT LAUNCH!' : 'SKILL SHOT ARMED',
      'HIT FLASHING TOP S-O-L LANE FOR +30,000 & 2X',
      2.2,
      1
    );
  }

  cycleTopLanes(side) {
    if (this.phase !== 'playing') return;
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
      this.pushCallout('SOLAR SURGE ACTIVE!', '30% NOW + 150% POOL · BANK ON RAMP/LOCK OR LOSE ON DRAIN', 2.6, 2);
      if (this.listeners.onSurgeToggle) this.listeners.onSurgeToggle(true);
    } else {
      this.bankSurgePool('SURGE BANKED!');
    }
  }

  bankSurgePool(reason = 'SURGE BANKED!') {
    if (this.phase !== 'playing' || (!this.surgeActive && this.surgeBank <= 0)) return 0;
    const payout = this.surgeBank;
    this.surgeActive = false;
    this.surgeBank = 0;
    if (payout > 0) {
      this.score += payout;
      this._saveHighScore(this.score);
      this.pushCallout(`${reason} +${payout.toLocaleString()}`, 'SOLAR CAPACITOR SECURED!', 2.6, 3);
      if (this.listeners.onEvent) this.listeners.onEvent('surge-bank', payout);
    } else {
      this.pushCallout('SOLAR SURGE DISENGAGED', 'STANDARD 100% DIRECT SCORING', 1.6, 1);
    }
    return payout;
  }

  _advanceSolarisLetter(physics = null) {
    const idx = this.solarisLit.indexOf(false);
    if (idx < 0) return null;
    this.solarisLit[idx] = true;
    const ch = SOLARIS_WORD[idx];
    if (!this.solarisLit.includes(false)) {
      this.solarisCycles += 1;
      this.solarisLit.fill(false);
      this.kickbackLit = true;
      this.lockLit = true;
      this._advanceMultiplier();
      const res = this.addScore(35000, false);
      this.lightShowTimer = 2.6;
      if (physics && !this.multiballActive) {
        this._creditPlanetLock(physics, 'SOLARIS ALIGNMENT');
      } else {
        this.pushCallout(`SOLARIS COMPLETE! ${this._fmtAward(res)}`, 'MULTIPLIER UP · LOCK & KICKBACK LIT', 3.0, 4);
      }
      if (this.listeners.onEvent) this.listeners.onEvent('solaris-complete', res.immediate);
    }
    return ch;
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
      const res = this.addScore(35000, false);
      this.lightShowTimer = 4.5;
      this.pushCallout(
        'ECLIPSE MULTIBALL!',
        `3-BALL CHAOS · 2X ALL SCORES · ${this._fmtAward(res)}`,
        4.2,
        5
      );
      if (this.listeners.onMultiballStart) this.listeners.onMultiballStart();
      this._scheduleSim(0.35, () => { if (this.phase === 'playing') physics.spawnMultiballFromScoop(-4.2, 13.8); }, 'mb-serve');
      this._scheduleSim(0.78, () => { if (this.phase === 'playing') physics.spawnAutoLaunchedBall(0.88); }, 'mb-serve');
      return true;
    }
    const res = this.addScore(18000, false);
    this.lightShowTimer = 2.0;
    this.pushCallout(
      `${sourceLabel} ${this.lockedBalls}/2! ${this._fmtAward(res)}`,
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
    if (this.phase !== 'playing' || physics?.tilted) return;
    this.skillShotActive = false;
    this.ballStats.bumperHits += 1;
    this.totalStats.bumperHits += 1;
    const res = this.addScore(bumper.points + (this.multiballActive ? 1500 : 0));
    if (this.ballStats.bumperHits % 5 === 0) {
      this._advanceSolarisLetter(physics);
      this.pushCallout(`${bumper.label} SUPER BUMPER!`, `SOLARIS LETTER LIT · ${this._fmtAward(res)}`, 1.8, 1);
    } else {
      this.pushCallout(`${bumper.label} POP ${this._fmtAward(res)}`, `MULTIPLIER ${this.multiplier}X`, 1.1, 0);
    }
  }

  onSlingshotHit(physics = null) {
    if (this.phase !== 'playing' || physics?.tilted) return;
    this.skillShotActive = false;
    this.addScore(450);
  }

  onSpinnerTick(physics = null) {
    if (this.phase !== 'playing' || physics?.tilted) return;
    this.ballStats.spinTicks += 1;
    this.totalStats.spinTicks += 1;
    this.addScore(650);
  }

  onRollover(ro, physics = null) {
    if (this.phase !== 'playing' || physics?.tilted) return;
    if (ro.group === 'top') {
      const idx = ro.letter === 'S' ? 0 : ro.letter === 'O' ? 1 : 2;
      if (this.skillShotActive && idx === this.skillShotLane) {
        this.skillShotActive = false;
        // Pay Skill Shot at current multiplier BEFORE stepping up, so opening plunge pays exact +30,000!
        const res = this.addScore(30000, false);
        this._advanceMultiplier();
        this.lightShowTimer = 2.0;
        this.pushCallout(`SKILL SHOT! ${this._fmtAward(res)}`, `MULTIPLIER ADVANCED TO ${this.multiplier}X!`, 2.6, 3);
        if (this.listeners.onEvent) this.listeners.onEvent('skill-shot', res.immediate);
      } else {
        this.skillShotActive = false;
        this.addScore(2500);
      }
      this.topLanes[idx] = true;
      if (this.topLanes.every(Boolean)) {
        this.topLanes = [false, false, false];
        const stepped = this._advanceMultiplier();
        const res = this.addScore(stepped ? 12000 : 25000);
        this.pushCallout(
          stepped ? `MULTIPLIER ${this.multiplier}X!` : 'MAX 8X OVERDRIVE!',
          `S-O-L LANES CLEARED ${this._fmtAward(res)}`,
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
    if (this.phase !== 'playing' || physics?.tilted) return;
    this.skillShotActive = false;
    this.dropsCleared[idx] = true;
    this.ballStats.dropTargets += 1;
    this.totalStats.dropTargets += 1;
    const res = this.addScore(4500);
    this._advanceSolarisLetter(physics);

    if (this.dropsCleared.every(Boolean)) {
      this.dropBanksCompleted += 1;
      this.dropsCleared = [false, false, false, false];
      this.lockLit = true;
      this.kickbackLit = true;
      this._advanceMultiplier();
      const bankRes = this.addScore(25000, false);
      this.lightShowTimer = 2.2;
      if (!this.multiballActive) {
        this._creditPlanetLock(physics, 'PLANET BANK LOCK');
      } else {
        this.pushCallout(`PLANETARY BANK CLEARED! ${this._fmtAward(bankRes)}`, 'MULTIPLIER UP · KICKBACK LIT!', 2.8, 3);
      }
      this._scheduleSim(0.65, () => physics.resetDropTargets(), 'drop-reset');
      if (this.listeners.onEvent) this.listeners.onEvent('drop-bank-clear', bankRes.immediate);
    } else {
      const remaining = this.dropsCleared.filter((v) => !v).length;
      this.pushCallout(
        `${target.planet} TARGET ${target.numeral} ${this._fmtAward(res)}`,
        `${remaining} REMAINING FOR PLANET LOCK`,
        1.7,
        1
      );
    }
  }

  onRampEnter(ramp, physics = null) {
    if (this.phase !== 'playing' || physics?.tilted) return;
    this.skillShotActive = false;
    this.pushCallout(`${ramp.name}`, 'CLIMBING CELESTIAL GLASS ARC...', 1.4, 1);
  }

  onRampComplete(ramp, physics = null) {
    if (this.phase !== 'playing' || physics?.tilted) return;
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

    if (this.surgeActive && this.surgeBank > 0) this.bankSurgePool('SKY-RAMP SURGE BANK!');

    if (this.multiballActive) {
      this.multiballJackpots += 1;
      this.ballStats.jackpots += 1;
      this.totalStats.jackpots += 1;
      const isSuper = this.multiballJackpots % 3 === 0;
      const res = this.addScore(isSuper ? 50000 : 25000, false);
      this.lightShowTimer = 2.8;
      this.pushCallout(
        isSuper ? `SUPER JACKPOT! ${this._fmtAward(res)}` : `ECLIPSE JACKPOT! ${this._fmtAward(res)}`,
        `${ramp.name} · MULTIBALL 2X ACTIVE`,
        2.8,
        4
      );
      if (this.listeners.onEvent) this.listeners.onEvent(isSuper ? 'super-jackpot' : 'jackpot', res.immediate);
      return;
    }

    const base = 12000 + this.rampComboCount * 6000 + (isCrossCombo ? 5000 : 0);
    const res = this.addScore(base);
    this.lightShowTimer = 1.6;
    this.pushCallout(
      `SKY-RAMP COMBO x${this.rampComboCount} · ${this._fmtAward(res)}`,
      isCrossCombo ? 'CROSS-ORBIT BONUS · ORRERY LOCK LIT!' : `${ramp.name} COMPLETE!`,
      2.6,
      3
    );
    if (this.listeners.onEvent) this.listeners.onEvent('ramp-complete', res.immediate);
  }

  onScoopCapture(physics) {
    if (this.phase !== 'playing' || physics?.tilted) return 'eject';
    this.skillShotActive = false;
    if (this.surgeActive && this.surgeBank > 0) this.bankSurgePool('VAULT SURGE BANK!');

    if (this.multiballActive) {
      const res = this.addScore(30000, false);
      this.lightShowTimer = 2.0;
      this.pushCallout(`ORRERY VAULT ${this._fmtAward(res)}`, 'SHOOT SKY-RAMPS FOR SUPER JACKPOT!', 2.4, 3);
      if (this.listeners.onEvent) this.listeners.onEvent('scoop-bonus', res.immediate);
      return 'eject';
    }
    if (this.lockLit) {
      this._creditPlanetLock(physics, 'PLANET LOCKED');
      return 'eject';
    }
    const res = this.addScore(8000);
    this.lockLit = true;
    this.pushCallout(`ORRERY SCOOP ${this._fmtAward(res)}`, 'LOCK NOW LIT!', 2.0, 2);
    if (this.listeners.onEvent) this.listeners.onEvent('scoop-bonus', res.immediate);
    return 'eject';
  }

  shouldKickback(physics = null) {
    return this.kickbackLit && this.phase === 'playing' && !physics?.tilted;
  }

  onKickbackFire() {
    if (this.phase !== 'playing') return;
    this.kickbackLit = false;
    const res = this.addScore(6500);
    this.pushCallout(`SOLAR KICKBACK! ${this._fmtAward(res)}`, 'OUTLANE SAVED · CLEAR TARGETS TO RELIGHT', 2.2, 3);
  }

  onTilt() {
    this.surgeActive = false;
    this.surgeBank = 0;
    this.pushCallout('TILT! PLUMB-BOB TRIPPED', 'FLIPPERS & SCORING LOCKED FOR CURRENT BALL', 3.5, 5);
  }

  onTiltWarning(count) {
    this.pushCallout(`DANGER! WARNING ${count}`, 'EASY ON THE CABINET NUDGE', 1.8, 3);
  }

  // Atomic single-frame drain handler: resolves 1 or multiple simultaneous drains in exactly one transition!
  onBallsDrained(_drainedBalls, physics) {
    if (this.phase !== 'playing') return 'ignored';

    if (physics.balls.length > 0) {
      const totalActive = physics.balls.length + this._pendingSimCount('mb-serve');
      if (this.multiballActive && totalActive <= 1) {
        this.multiballActive = false;
        this.lockLit = true;
        this.pushCallout('MULTIBALL COMPLETE', 'SINGLE BALL PLAY · LOCK RELIT!', 2.4, 3);
      }
      return 'continue';
    }

    // Timewarden Ball Save rescue (preserves pending drop-reset so cleared targets never stay stuck down!)
    if (this.ballSaveTimer > 0 && !physics.tilted) {
      this.ballSaveTimer = 0;
      this.multiballActive = false;
      this.lockLit = true;
      this._clearSimTasks('drop-reset');
      if (physics.dropStates.every((d) => d.down) && this._pendingSimCount('drop-reset') === 0) {
        physics.resetDropTargets();
        this.dropsCleared = [false, false, false, false];
      }
      this.pushCallout('BALL SAVED!', 'TIMEWARDEN RESCUE · AUTO-LAUNCHING', 2.6, 4);
      if (this.listeners.onEvent) this.listeners.onEvent('ball-save', 0);
      this._scheduleSim(0.45, () => {
        if (this.phase === 'playing' && physics.balls.length === 0) physics.spawnAutoLaunchedBall(0.84);
      }, 'ball-save');
      return 'saved';
    }

    // True high-risk Surge penalty: unsaved drain forfeits 100% of unbanked Surge pool!
    const lostSurge = this.surgeActive ? this.surgeBank : 0;
    this.surgeActive = false;
    this.surgeBank = 0;
    this.multiballActive = false;
    this._clearSimTasks();
    physics.spinnerOmega = 0; // Freeze residual spinner ticks so displayed final score never drifts!

    const tilted = physics.tilted;
    const s = this.ballStats;
    const baseBonus = tilted ? 0 : (
      s.bumperHits * 1000 +
      s.rampsCompleted * 8500 +
      s.dropTargets * 3500 +
      s.orreryLocks * 10000 +
      s.jackpots * 15000
    );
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
      lostSurge,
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

  onBallDrain(physics) {
    return this.onBallsDrained([], physics);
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

    this._clearSimTasks();
    this.ballNumber += 1;
    this.phase = 'playing';
    this.multiplierIdx = 0;
    this.topLanes = [false, false, false];
    this.dropsCleared = [false, false, false, false];
    this.multiballActive = false;
    this.lockLit = true;
    this.rampComboCount = 0;
    this.rampComboTimer = 0;
    this.lastRampId = null;
    this.skillShotActive = true;
    this.kickbackLit = true;
    this.surgeActive = false;
    this.surgeBank = 0;
    this.ballStats = this._emptyStats();
    this.lastBonusSummary = null;

    physics.resetTableObjects();
    physics.balls.length = 0;
    physics.spawnBallInShooter();
    this.pushCallout(`BALL ${this.ballNumber} OF ${this.maxBalls}`, 'HOLD SPACE TO LAUNCH · SKILL SHOT READY', 2.5, 2);
    return 'next_ball';
  }
}
