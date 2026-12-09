// Synchronizes DOM backglass telemetry, mission lamps, overlays, and ball trough with GameRules.

export class BackglassHud {
  constructor() {
    this.scoreEl = document.getElementById('score-readout');
    this.bestEl = document.getElementById('best-readout');
    this.bonusEl = document.getElementById('bonus-readout');
    this.comboChip = document.getElementById('combo-chip');
    this.ballNumberEl = document.getElementById('ball-number');
    this.troughRack = document.getElementById('trough-rack');
    this.lockEl = document.getElementById('lock-readout');
    this.rampEl = document.getElementById('ramp-readout');
    this.spinnerEl = document.getElementById('spinner-readout');
    this.tiltEl = document.getElementById('tilt-readout');
    this.calloutEl = document.getElementById('callout-banner');
    this.feedEl = document.getElementById('event-feed');
    this.srStatusEl = document.getElementById('sr-status');

    this.missionDrop = document.getElementById('mission-drop');
    this.missionLock = document.getElementById('mission-lock');
    this.missionMultiball = document.getElementById('mission-multiball');
    this.missionRamp = document.getElementById('mission-ramp');
    this.badgeBallSave = document.getElementById('badge-ballsave');
    this.badgeSkill = document.getElementById('badge-skill');
    this.multPills = Array.from(document.querySelectorAll('#mult-lamps .mult-pill'));

    this.overlayTitle = document.getElementById('overlay-title');
    this.overlayGameOver = document.getElementById('overlay-gameover');
    this.overlayPause = document.getElementById('overlay-pause');
    this.finalScoreEl = document.getElementById('final-score-value');
    this.gameoverStatsEl = document.getElementById('gameover-stats');
    this.btnMute = document.getElementById('btn-mute');
    this.lastFeedSignature = '';
  }

  formatScore(n) {
    return String(Math.floor(n)).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  update(rules, world, audioMuted) {
    this.scoreEl.textContent = this.formatScore(rules.score);
    this.bestEl.textContent = this.formatScore(rules.highScore);
    this.bonusEl.textContent = rules.bonusBank.toLocaleString();
    this.comboChip.textContent =
      rules.multiballActive ? 'MULTIBALL 2X' : `COMBO ${Math.max(1, rules.comboCount)}X`;

    this.ballNumberEl.textContent = `BALL ${rules.ballNumber} / ${rules.totalBalls}`;
    const orbs = this.troughRack.children;
    for (let i = 0; i < orbs.length; i++) {
      orbs[i].className = 'steel-orb';
      if (rules.mode === 'gameover' || i + 1 < rules.ballNumber) orbs[i].classList.add('spent');
      else if (i + 1 === rules.ballNumber) orbs[i].classList.add('active');
      else orbs[i].classList.add('ready');
    }

    this.lockEl.textContent = `${rules.locksCollected} / 2`;
    this.rampEl.textContent = String(rules.rampsHit);
    this.spinnerEl.textContent = String(rules.spinnerTicks);
    this.tiltEl.textContent = rules.tilted
      ? 'TILT!'
      : rules.tiltMeter >= 1.9
        ? 'DANGER'
        : rules.tiltMeter >= 0.9
          ? 'WARN'
          : 'STABLE';
    this.tiltEl.style.color = rules.tilted ? '#f43f5e' : rules.tiltMeter >= 1.9 ? '#fbbf24' : '#f6eed9';

    this.calloutEl.textContent = rules.callout;
    const feedSig = rules.feedLog.join('|');
    if (feedSig !== this.lastFeedSignature) {
      this.lastFeedSignature = feedSig;
      this.feedEl.innerHTML = '';
      for (const item of rules.feedLog) {
        const li = document.createElement('li');
        li.textContent = item;
        this.feedEl.appendChild(li);
      }
      this.srStatusEl.textContent = `${rules.callout}. Score ${rules.score}. Ball ${rules.ballNumber} of ${rules.totalBalls}.`;
    }

    // Mission lamps
    const anyDropDown = world.dropTargetsUp.some((up) => !up);
    this.missionDrop.classList.toggle('lit', anyDropDown || rules.lockLit);
    this.missionLock.classList.toggle('lit', rules.lockLit || rules.locksCollected > 0);
    this.missionMultiball.classList.toggle('lit', rules.multiballActive);
    this.missionRamp.classList.toggle('lit', rules.rampsHit > 0 || rules.comboCount > 0);

    // Multiplier ladder
    for (const pill of this.multPills) {
      const m = Number(pill.dataset.mult);
      pill.classList.toggle('active', m === rules.multiplier);
    }

    this.badgeBallSave.classList.toggle('lit-emerald', rules.ballSaveTimer > 0 && !rules.tilted);
    this.badgeSkill.classList.toggle('lit-amber', rules.skillShotActive);

    // Mode overlays
    this.overlayTitle.classList.toggle('hidden', rules.mode !== 'title');
    this.overlayPause.classList.toggle('hidden', rules.mode !== 'paused');
    this.overlayGameOver.classList.toggle('hidden', rules.mode !== 'gameover');

    if (rules.mode === 'gameover') {
      this.finalScoreEl.textContent = this.formatScore(rules.score);
      this.gameoverStatsEl.textContent =
        `Ramps: ${rules.rampsHit} • Orbit Loops: ${rules.orbitsHit} • Best Combo: ${rules.bestCombo}x`;
    }

    this.btnMute.textContent = audioMuted ? 'SOUND: OFF (M)' : 'SOUND: ON (M)';
  }
}
