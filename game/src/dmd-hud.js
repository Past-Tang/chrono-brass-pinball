/**
 * Chrono-Brass: Solaris Orrery 3D — Amber Plasma DMD & Observatory Overlay HUD
 * Design discipline:
 *   - Compact top Art-Deco brass-framed Amber Plasma DMD (never obscures the 3D playfield!)
 *   - Ultra-readable high-contrast score digits, multiplier, ball counter, locks & SOLARIS orbs
 *   - Context-aware shooter lane power meter when ball rests at plunger
 *   - Translucent smoked-navy & gilded-brass End-of-Ball Bonus / Game Over & Rules modal card
 */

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
      lockOrbs: [
        document.getElementById('dmd-lock-1'),
        document.getElementById('dmd-lock-2'),
      ],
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

    // Build 7 SOLARIS letter indicator pills inside DMD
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
    if (this.el.btnRules) {
      this.el.btnRules.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleRules();
      });
    }
    if (this.el.btnMute) {
      this.el.btnMute.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.actions.onToggleMute) {
          const muted = this.actions.onToggleMute();
          this.setMutedState(muted);
        }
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
        if (this.rulesOpen) {
          this.rulesOpen = false;
          this.hideModal();
        } else if (this.actions.onAdvanceModal) {
          this.actions.onAdvanceModal();
        }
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
    if (this.rulesOpen) {
      this.rulesOpen = false;
      this.hideModal();
      return false;
    }
    this.rulesOpen = true;
    this.showRulesModal(rulesEngine);
    return true;
  }

  hideModal() {
    if (this.el.modalBackdrop) {
      this.el.modalBackdrop.classList.add('hidden');
    }
  }

  showRulesModal(rules = null) {
    this.rulesOpen = true;
    const score = rules ? rules.score.toLocaleString() : '0';
    const hi = rules ? rules.highScore.toLocaleString() : '185,000';
    this.el.modalBadge.textContent = 'OBSERVATORY TABLE GUIDE · CHRONO-BRASS 3D';
    this.el.modalTitle.textContent = 'SOLARIS ORRERY — SHOT MAP & RULES';
    this.el.modalBody.innerHTML = `
      <div class="modal-grid">
        <div class="modal-card">
          <h4>3-BALL ECLIPSE MULTIBALL</h4>
          <p>Drop all <strong>4 Planetary Targets (I–IV)</strong> or complete either <strong>Sky-Ramp</strong> to light the center-left <strong>Orrery Lock Scoop</strong>. Lock 2 balls to unleash 3-Ball Multiball (<strong>2× All Scores</strong> + <strong>50K–100K Ramp Jackpots</strong>).</p>
        </div>
        <div class="modal-card">
          <h4>DUAL SKY-RAMP COMBOS</h4>
          <p>Shoot the <strong>Left Eclipse Ramp</strong> (cyan) from the Right or Upper-Right Flipper, and the <strong>Right Solstice Ramp</strong> (amber) from the Left Flipper. Chain alternating ramps within 7.5s for escalating <strong>Combo Multipliers</strong>.</p>
        </div>
        <div class="modal-card">
          <h4>SKILL SHOT &amp; 8× MULTIPLIER</h4>
          <p>Plunge softly into the flashing top <strong>S-O-L Lane</strong> for <strong>+30,000</strong>. Flip during travel to shift lane lights (Lane Change) and advance <strong>2× → 4× → 6× → 8×</strong>.</p>
        </div>
        <div class="modal-card">
          <h4>SOLAR SURGE [B] &amp; CONTROL</h4>
          <p>Press <strong>B</strong> to activate <strong>Solar Surge (1.6× volatile pool)</strong>, then bank it via any Sky-Ramp or Lock Scoop! Hold a flipper up to <strong>Live-Cradle</strong> the steel ball and aim precision shots.</p>
        </div>
      </div>
      <div class="modal-footer-strip">
        <span>CURRENT SCORE: <strong>${score}</strong></span>
        <span>HIGH SCORE: <strong>${hi}</strong></span>
        <span>CONTROLS: <strong>Z / ←</strong> Left · <strong>/ / →</strong> Right + Upper · <strong>SPACE</strong> Plunger · <strong>SHIFT</strong> Nudge</span>
      </div>
    `;
    this.el.modalPrimaryBtn.textContent = 'RESUME TABLE [H]';
    this.el.modalSecondaryBtn.textContent = 'NEW GAME [R]';
    this.el.modalBackdrop.classList.remove('hidden');
  }

  showBonusModal(summary) {
    this.rulesOpen = false;
    const isOver = summary.isGameOver;
    const ts = summary.totalStats || summary;
    this.el.modalBadge.textContent = isOver
      ? 'FINAL OBSERVATORY TALLY · FULL GAME STATS (3 BALLS)'
      : `END OF BALL ${summary.ballNumber} OF ${summary.maxBalls} · BONUS COUNT`;
    this.el.modalTitle.textContent = isOver
      ? `FINAL SCORE: ${summary.score.toLocaleString()}`
      : summary.tilted
        ? 'PLUMB-BOB TILT — BONUS FORFEITED'
        : `BALL ${summary.ballNumber} BONUS: +${summary.totalBonus.toLocaleString()}`;

    const multLine = summary.tilted
      ? '<span class="bonus-warn">TILTED · 0 BONUS</span>'
      : `<span>${summary.baseBonus.toLocaleString()} × <strong>${summary.bonusMult}X</strong> = <strong>+${summary.totalBonus.toLocaleString()}</strong></span>`;

    // On Game Over show complete 3-ball career totals + exact Ball 3 bonus formula; on Ball 1/2 show exact Ball rows
    const rowsHtml = isOver
      ? `
          <div class="bonus-row"><span>Total Jewel Pop Bumper Hits</span><strong>${ts.bumperHits} Hits</strong></div>
          <div class="bonus-row"><span>Total Sky-Ramps (Best Combo ×${ts.maxCombo})</span><strong>${ts.rampsCompleted} Ramps</strong></div>
          <div class="bonus-row"><span>Total Planetary Drop Targets</span><strong>${ts.dropTargets} Targets</strong></div>
          <div class="bonus-row"><span>Orrery Locks &amp; Multiball Jackpots</span><strong>${ts.orreryLocks} Locks · ${ts.jackpots} JP</strong></div>
          <div class="bonus-row bonus-total"><span>Ball ${summary.ballNumber} Multiplier Bonus</span>${multLine}</div>
        `
      : `
          <div class="bonus-row"><span>Jewel Pop Bumper Hits</span><strong>${summary.bumperHits} × 1,000 = ${(summary.bumperHits * 1000).toLocaleString()}</strong></div>
          <div class="bonus-row"><span>Elevated Sky-Ramps (Max Combo ×${summary.maxCombo})</span><strong>${summary.rampsCompleted} × 8,500 = ${(summary.rampsCompleted * 8500).toLocaleString()}</strong></div>
          <div class="bonus-row"><span>Planetary Drop Targets Cleared</span><strong>${summary.dropTargets} × 3,500 = ${(summary.dropTargets * 3500).toLocaleString()}</strong></div>
          <div class="bonus-row"><span>Orrery Locks &amp; Multiball Jackpots</span><strong>${summary.orreryLocks} Locks · ${summary.jackpots} JP = ${(summary.orreryLocks * 10000 + summary.jackpots * 15000).toLocaleString()}</strong></div>
          <div class="bonus-row bonus-total"><span>Playfield Multiplier Bonus</span>${multLine}</div>
        `;

    this.el.modalBody.innerHTML = `
      <div class="bonus-layout">
        <div class="bonus-table">${rowsHtml}</div>
        <div class="bonus-tips">
          <h4>NEXT SHOT PRIORITY</h4>
          <ul>
            <li><strong>Skill Shot:</strong> 70% spring pull into the pulsing top S-O-L lane (+30K).</li>
            <li><strong>Multiball:</strong> Lock 2 planets via Scoop, Drop Bank or SOLARIS for 3-Ball Chaos!</li>
            <li><strong>Solar Surge [B]:</strong> Risk 1.6× pool &amp; bank via either Sky-Ramp!</li>
          </ul>
          <div class="bonus-score-box">
            <div><small>TOTAL SCORE</small><strong>${summary.score.toLocaleString()}</strong></div>
            <div><small>HIGH SCORE</small><strong>${summary.highScore.toLocaleString()}</strong></div>
          </div>
        </div>
      </div>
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
      this.el.surgeBadge.textContent = '3-BALL';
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

    // Lock status pips
    this.el.lockOrbs[0].classList.toggle('is-lit', rules.lockedBalls >= 1 || rules.multiballActive);
    this.el.lockOrbs[1].classList.toggle('is-lit', rules.lockedBalls >= 2 || rules.multiballActive);

    // SOLARIS 7-letter indicator strip
    for (let i = 0; i < this.solarisPills.length; i++) {
      this.solarisPills[i].classList.toggle('is-lit', rules.solarisLit[i] || rules.multiballActive);
    }

    // Live DMD Callout Marquee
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
        subMsg = 'HOLD SPACE OR DRAG PLUNGER · AIM LIT S-O-L LANE';
      } else if (rules.rampComboCount > 0) {
        mainMsg = `SKY-RAMP COMBO x${rules.rampComboCount}`;
        subMsg = 'CHAIN OPPOSITE SKY-RAMP FOR CROSS-ORBIT BONUS!';
      } else {
        mainMsg = 'SOLARIS ORRERY 3D';
        subMsg = rules.lockLit
          ? 'ORRERY LOCK LIT — SHOOT CENTER-LEFT SCOOP!'
          : 'SHOOT SKY-RAMPS & 4 PLANETARY DROP TARGETS';
      }
    }
    const calloutKey = `${mainMsg}|${subMsg}`;
    if (calloutKey !== this.lastCalloutKey) {
      this.lastCalloutKey = calloutKey;
      this.el.calloutMain.textContent = mainMsg;
      this.el.calloutSub.textContent = subMsg;
    }

    // Context-aware shooter lane power meter
    const showPlunger = rules.phase === 'playing' && physics.hasBallInShooter();
    this.el.plungerWrap.classList.toggle('hidden', !showPlunger);
    if (showPlunger) {
      const pct = Math.round(physics.plungerPull * 100);
      this.el.plungerFill.style.height = `${pct}%`;
    }
  }
}
