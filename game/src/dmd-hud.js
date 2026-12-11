// Chrono-Brass: Solaris Orrery 3D — Compact Amber Plasma DMD & Observatory Tally HUD

const SOLARIS_CHARS = ['S', 'O', 'L', 'A', 'R', 'I', 'S'];

export class AmberDmdHud {
  constructor(actions = {}) {
    this.actions = actions;
    this.rulesOpen = false;
    this.lastScoreText = '';
    this.lastCalloutKey = '';

    this.el = {
      score: document.getElementById('dmd-score'),
      hiScore: document.getElementById('dmd-hi'),
      calloutMain: document.getElementById('dmd-callout-main'),
      calloutSub: document.getElementById('dmd-callout-sub'),
      ballLabel: document.getElementById('dmd-ball'),
      multBadge: document.getElementById('dmd-mult'),
      surgeBadge: document.getElementById('dmd-surge'),
      lockOrbs: [document.getElementById('dmd-lock-1'), document.getElementById('dmd-lock-2')],
      solarisContainer: document.getElementById('dmd-solaris'),
      plungerWrap: document.getElementById('plunger-hud'),
      plungerFill: document.getElementById('plunger-fill'),
      modalBackdrop: document.getElementById('modal-backdrop'),
      modalBadge: document.getElementById('modal-badge'),
      modalTitle: document.getElementById('modal-title'),
      modalBody: document.getElementById('modal-body'),
      modalPrimaryBtn: document.getElementById('modal-primary-btn'),
      modalSecondaryBtn: document.getElementById('modal-secondary-btn'),
      btnRules: document.getElementById('btn-rules'),
      btnMute: document.getElementById('btn-mute'),
      btnReset: document.getElementById('btn-reset'),
    };

    this.solarisPills = [];
    if (this.el.solarisContainer) {
      this.el.solarisContainer.innerHTML = '';
      for (const ch of SOLARIS_CHARS) {
        const span = document.createElement('span');
        span.className = 'sol-pip';
        span.textContent = ch;
        this.el.solarisContainer.appendChild(span);
        this.solarisPills.push(span);
      }
    }
    this._bindButtons();
  }

  _bindButtons() {
    if (this.el.btnRules) this.el.btnRules.addEventListener('click', (e) => { e.stopPropagation(); this.toggleRules(); });
    if (this.el.btnMute) {
      this.el.btnMute.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.actions.onToggleMute) this.setMutedState(this.actions.onToggleMute());
      });
    }
    if (this.el.btnReset) {
      this.el.btnReset.addEventListener('click', (e) => {
        e.stopPropagation();
        this.rulesOpen = false;
        if (this.actions.onReset) this.actions.onReset();
      });
    }
    if (this.el.modalPrimaryBtn) {
      this.el.modalPrimaryBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.rulesOpen) { this.rulesOpen = false; this.hideModal(); }
        else if (this.actions.onAdvanceModal) this.actions.onAdvanceModal();
      });
    }
    if (this.el.modalSecondaryBtn) {
      this.el.modalSecondaryBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.rulesOpen) {
          this.rulesOpen = false;
          this.hideModal();
          if (this.actions.onReset) this.actions.onReset();
        } else {
          this.showRulesModal();
        }
      });
    }
  }

  setMutedState(muted) {
    if (!this.el.btnMute) return;
    this.el.btnMute.textContent = muted ? 'MUTE' : 'SFX';
    this.el.btnMute.classList.toggle('is-muted', Boolean(muted));
  }

  toggleRules(rulesEngine) {
    if (this.rulesOpen) { this.rulesOpen = false; this.hideModal(); return false; }
    this.rulesOpen = true;
    this.showRulesModal(rulesEngine);
    return true;
  }

  hideModal() {
    if (this.el.modalBackdrop) this.el.modalBackdrop.classList.add('hidden');
  }

  showRulesModal(rules = null) {
    this.rulesOpen = true;
    const score = rules ? rules.score.toLocaleString() : '0';
    const hi = rules ? rules.highScore.toLocaleString() : '185,000';
    this.el.modalBadge.textContent = 'OBSERVATORY TABLE GUIDE · CHRONO-BRASS 3D';
    this.el.modalTitle.className = 'modal-title is-guide';
    this.el.modalTitle.textContent = 'SOLARIS ORRERY — SHOT MAP & RULES';
    this.el.modalBody.innerHTML = `
      <div class="modal-grid">
        <div class="modal-card">
          <h4>3-BALL ECLIPSE MULTIBALL</h4>
          <p>Lock 2 planets via the center-left <strong>Orrery Scoop</strong>, clearing all <strong>4 Planetary Targets (I–IV)</strong>, or spelling <strong>SOLARIS</strong> to unleash 3-Ball Multiball (<strong>2× All Scores</strong> + <strong>Ramp Jackpots</strong>).</p>
        </div>
        <div class="modal-card">
          <h4>DUAL SKY-RAMP COMBOS</h4>
          <p>Launch balls up the elevated <strong>Eclipse (cyan)</strong> and <strong>Solstice (amber)</strong> Sky-Ramps from main or upper flippers. Chain ramps within 7.5s for escalating combos and <strong>Cross-Orbit bonuses</strong>.</p>
        </div>
        <div class="modal-card">
          <h4>SKILL SHOT &amp; 8× MULTIPLIER</h4>
          <p>Pull plunger into the cyan <strong>72–86% zone</strong> to drop into the pulsing top <strong>S-O-L Lane</strong> for <strong>+30,000</strong> and immediate multiplier advance (<strong>2× → 4× → 6× → 8×</strong>).</p>
        </div>
        <div class="modal-card">
          <h4>SOLAR SURGE [B] RISK-REWARD</h4>
          <p>Press <strong>B</strong> to divert scoring into <strong>30% instant + 150% volatile pool</strong> (<strong>1.8×</strong> if banked via Sky-Ramp, Lock Scoop, or <strong>B</strong> — <strong>pool lost on unsaved drain!</strong>).</p>
        </div>
      </div>
      <div class="modal-footer-strip">
        <span>SCORE: <strong>${score}</strong></span>
        <span>HIGH: <strong>${hi}</strong></span>
        <span><strong>Z/←</strong> Left · <strong>//→</strong> Right+Upper · <strong>SPACE</strong> Plunger · <strong>SHIFT</strong> Nudge</span>
      </div>
    `;
    this.el.modalPrimaryBtn.textContent = 'RESUME TABLE [H]';
    this.el.modalSecondaryBtn.textContent = 'NEW GAME [R]';
    this.el.modalBackdrop.classList.remove('hidden');
  }

  // Bold high-contrast single-column Observatory Scoreboard (crisp even at 256x160 thumbnail scale!)
  showBonusModal(summary) {
    this.rulesOpen = false;
    const isOver = summary.isGameOver;
    const stats = isOver && summary.totalStats ? summary.totalStats : summary;
    const isNewHi = summary.score >= summary.highScore && summary.score > 0;

    this.el.modalBadge.textContent = isOver
      ? 'FINAL OBSERVATORY TALLY · 3 BALLS COMPLETE'
      : `END OF BALL ${summary.ballNumber} OF ${summary.maxBalls} · BONUS COUNT`;
    this.el.modalTitle.className = 'modal-title';
    this.el.modalTitle.textContent = isOver
      ? summary.score.toLocaleString()
      : summary.tilted
        ? 'PLUMB-BOB TILT'
        : `+${summary.totalBonus.toLocaleString()} BONUS`;

    const multLine = summary.tilted
      ? '<span class="bonus-warn">TILTED · BONUS FORFEITED</span>'
      : `<span>${summary.baseBonus.toLocaleString()} × <strong>${summary.bonusMult}X</strong> = <strong>+${summary.totalBonus.toLocaleString()}</strong></span>`;

    const surgeNote = summary.lostSurge > 0
      ? `<div class="tally-sub-warn">UNBANKED SURGE LOST: -${summary.lostSurge.toLocaleString()}</div>`
      : '';

    this.el.modalBody.innerHTML = `
      <div class="tally-hero-meta">
        <span class="tally-pill">${isNewHi ? 'NEW RECORD' : 'HIGH SCORE'} · ${summary.highScore.toLocaleString()}</span>
        ${!isOver ? `<span class="tally-pill is-score">TOTAL · ${summary.score.toLocaleString()}</span>` : ''}
      </div>
      <div class="tally-metrics">
        <div class="metric-box"><small>SKY-RAMPS</small><strong>${stats.rampsCompleted}</strong><span>MAX ×${stats.maxCombo}</span></div>
        <div class="metric-box"><small>JACKPOTS</small><strong>${stats.jackpots}</strong><span>${stats.orreryLocks} LOCKS</span></div>
        <div class="metric-box"><small>TARGETS</small><strong>${stats.dropTargets}</strong><span>PLANETS</span></div>
        <div class="metric-box"><small>BUMPERS</small><strong>${stats.bumperHits}</strong><span>JEWELS</span></div>
      </div>
      <div class="bonus-row bonus-total">
        <span>Ball ${summary.ballNumber} Multiplier Bonus</span>
        ${multLine}
      </div>
      ${surgeNote}
    `;
    this.el.modalPrimaryBtn.textContent = isOver ? 'PLAY AGAIN [SPACE]' : `LAUNCH BALL ${summary.ballNumber + 1} [SPACE]`;
    this.el.modalSecondaryBtn.textContent = 'TABLE RULES [H]';
    this.el.modalBackdrop.classList.remove('hidden');
  }

  update(rules, physics, paused = false) {
    const scoreStr = rules.score.toLocaleString();
    if (scoreStr !== this.lastScoreText) {
      this.lastScoreText = scoreStr;
      this.el.score.textContent = scoreStr;
    }
    this.el.hiScore.textContent = `HI ${rules.highScore.toLocaleString()}`;
    this.el.ballLabel.textContent = `BALL ${rules.ballNumber}/${rules.maxBalls}`;

    const effMult = rules.multiplier * (rules.multiballActive ? 2 : 1);
    this.el.multBadge.textContent = `${effMult}X`;
    this.el.multBadge.classList.toggle('is-multiball', rules.multiballActive);

    if (rules.phase === 'game_over') {
      this.el.surgeBadge.textContent = 'GAME OVER';
      this.el.surgeBadge.className = 'dmd-chip is-hot';
    } else if (rules.phase === 'ball_bonus') {
      this.el.surgeBadge.textContent = 'BALL BONUS';
      this.el.surgeBadge.className = 'dmd-chip is-surge';
    } else if (rules.multiballActive) {
      const liveBalls = Math.max(2, physics.balls.length);
      this.el.surgeBadge.textContent = `${liveBalls}-BALL`;
      this.el.surgeBadge.className = 'dmd-chip is-hot';
    } else if (rules.surgeActive) {
      this.el.surgeBadge.textContent = `SURGE +${rules.surgeBank.toLocaleString()}`;
      this.el.surgeBadge.className = 'dmd-chip is-surge';
    } else if (rules.ballSaveTimer > 0) {
      this.el.surgeBadge.textContent = 'BALL SAVE';
      this.el.surgeBadge.className = 'dmd-chip is-save';
    } else {
      this.el.surgeBadge.textContent = rules.lockLit ? 'LOCK LIT' : 'BANKED';
      this.el.surgeBadge.className = 'dmd-chip';
    }

    this.el.lockOrbs[0].classList.toggle('is-lit', rules.lockedBalls >= 1 || rules.multiballActive);
    this.el.lockOrbs[1].classList.toggle('is-lit', rules.lockedBalls >= 2 || rules.multiballActive);
    for (let i = 0; i < this.solarisPills.length; i++) {
      this.solarisPills[i].classList.toggle('is-lit', rules.solarisLit[i] || rules.multiballActive);
    }

    let mainMsg = rules.calloutText;
    let subMsg = rules.calloutSub;
    if (paused) {
      mainMsg = 'PAUSED';
      subMsg = 'PRESS P TO RESUME PLAY';
    } else if (rules.calloutTimer <= 0) {
      if (rules.multiballActive) {
        mainMsg = 'ECLIPSE MULTIBALL!';
        subMsg = 'SHOOT SKY-RAMPS FOR JACKPOT · 2X ALL SCORES';
      } else if (physics.hasBallInShooter()) {
        mainMsg = 'BALL READY IN PLUNGER';
        subMsg = 'PULL 72-86% FOR SKILL SHOT (+30,000)';
      } else if (rules.rampComboCount > 0) {
        mainMsg = `SKY-RAMP COMBO x${rules.rampComboCount}`;
        subMsg = 'CHAIN OPPOSITE SKY-RAMP FOR CROSS-ORBIT BONUS!';
      } else {
        mainMsg = 'SOLARIS ORRERY 3D';
        subMsg = rules.lockLit ? 'ORRERY LOCK LIT — SHOOT CENTER-LEFT SCOOP!' : 'SHOOT SKY-RAMPS & 4 PLANETARY TARGETS';
      }
    }
    const calloutKey = `${mainMsg}|${subMsg}`;
    if (calloutKey !== this.lastCalloutKey) {
      this.lastCalloutKey = calloutKey;
      this.el.calloutMain.textContent = mainMsg;
      this.el.calloutSub.textContent = subMsg;
    }

    const showPlunger = rules.phase === 'playing' && physics.hasBallInShooter();
    this.el.plungerWrap.classList.toggle('hidden', !showPlunger);
    if (showPlunger) {
      this.el.plungerFill.style.height = `${Math.round(physics.plungerPull * 100)}%`;
    }
  }
}
