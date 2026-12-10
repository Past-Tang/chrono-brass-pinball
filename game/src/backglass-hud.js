// Illuminated Art-Deco Backglass canvas art, authentic amber Dot-Matrix Display (DMD),
// compact hardware mission lamps, steel ball trough, and non-obstructive banner HUD.

export class BackglassHud {
  constructor() {
    this.backglassCanvas = document.getElementById('backglass-art');
    this.bgCtx = this.backglassCanvas.getContext('2d');
    this.dmdCanvas = document.getElementById('dmd-canvas');
    this.dmdCtx = this.dmdCanvas.getContext('2d');

    this.bestEl = document.getElementById('best-readout');
    this.bonusEl = document.getElementById('bonus-readout');
    this.rampEl = document.getElementById('ramp-readout');
    this.orbitEl = document.getElementById('orbit-readout');
    this.lockEl = document.getElementById('lock-readout');
    this.spinnerEl = document.getElementById('spinner-readout');
    this.ballNumberEl = document.getElementById('ball-number');
    this.troughRack = document.getElementById('trough-rack');

    this.lampDrop = document.getElementById('lamp-drop');
    this.lampLock = document.getElementById('lamp-lock');
    this.lampMultiball = document.getElementById('lamp-multiball');
    this.lampRamp = document.getElementById('lamp-ramp');
    this.lampKickback = document.getElementById('lamp-kickback');
    this.lampSave = document.getElementById('lamp-save');

    this.overlayTitle = document.getElementById('overlay-title');
    this.overlayGameOver = document.getElementById('overlay-gameover');
    this.overlayPause = document.getElementById('overlay-pause');
    this.finalScoreEl = document.getElementById('final-score-value');
    this.gameoverRecordEl = document.getElementById('gameover-record');
    this.gameoverStatsEl = document.getElementById('gameover-stats');
    this.btnMute = document.getElementById('btn-mute');
  }

  formatScore(n) {
    return String(Math.floor(n)).padStart(6, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  renderBackglassArt(rules, timeSec) {
    const ctx = this.bgCtx;
    const w = this.backglassCanvas.width;
    const h = this.backglassCanvas.height;
    const cx = w * 0.5;
    const cy = h * 0.46;

    ctx.save();
    // Stained-glass midnight indigo & warm sunburst backdrop
    const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, w * 0.68);
    bg.addColorStop(0, rules.multiballActive ? '#92400e' : '#312e81');
    bg.addColorStop(0.45, '#172554');
    bg.addColorStop(1, '#090e1c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Animated golden stained-glass sunburst rays
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(timeSec * (rules.multiballActive ? 0.55 : 0.12));
    for (let i = 0; i < 16; i++) {
      const a0 = (Math.PI * 2 * i) / 16;
      const a1 = a0 + Math.PI / 22;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, w * 0.72, a0, a1);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? 'rgba(251, 191, 36, 0.22)' : 'rgba(244, 63, 94, 0.14)';
      ctx.fill();
    }
    ctx.restore();

    // Subtle stained-glass constellations & Art-Deco filigree corner arches
    ctx.fillStyle = '#fef9c3';
    for (const [sx, sy, sr] of [[34, 34, 1.8], [76, 52, 1.4], [342, 32, 1.9], [296, 54, 1.4], [52, 114, 1.5], [326, 110, 1.6]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rotating golden clockwork halo behind the eclipsed sun
    ctx.save();
    ctx.translate(cx, cy - 6);
    ctx.rotate(-timeSec * (rules.multiballActive ? 0.9 : 0.22));
    ctx.strokeStyle = 'rgba(243, 203, 115, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 * i) / 24;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 51, Math.sin(a) * 51);
      ctx.lineTo(Math.cos(a) * (i % 2 === 0 ? 63 : 58), Math.sin(a) * (i % 2 === 0 ? 63 : 58));
      ctx.stroke();
    }
    ctx.restore();

    // Glowing solar eclipse halo & brass astrolabe rings
    const sunR = 44;
    const halo = ctx.createRadialGradient(cx, cy - 6, sunR * 0.5, cx, cy - 6, sunR * 2.0);
    halo.addColorStop(0, rules.multiballActive ? 'rgba(52, 211, 153, 0.85)' : 'rgba(253, 224, 71, 0.85)');
    halo.addColorStop(0.55, 'rgba(245, 158, 11, 0.28)');
    halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy - 6, sunR * 2.0, 0, Math.PI * 2);
    ctx.fill();

    // Orbital astrolabe arcs
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy - 6, 126, 44, -0.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.62)';
    ctx.beginPath();
    ctx.ellipse(cx, cy - 6, 116, 38, 0.22, 0, Math.PI * 2);
    ctx.stroke();

    // Dark eclipsed sun disc with glowing corona rim & inner crescent glint
    ctx.fillStyle = '#0c1324';
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 3.2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy - 6, 26, -0.9, 1.3);
    ctx.stroke();

    // Orbiting miniature planetary jewels
    const p1x = cx + Math.cos(timeSec * 0.9) * 122;
    const p1y = (cy - 6) + Math.sin(timeSec * 0.9) * 34;
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(p1x, p1y, 5.5, 0, Math.PI * 2);
    ctx.fill();

    const p2x = cx + Math.cos(-timeSec * 1.2 + 2) * 90;
    const p2y = (cy - 6) + Math.sin(-timeSec * 1.2 + 2) * 30;
    ctx.fillStyle = '#34d399';
    ctx.beginPath();
    ctx.arc(p2x, p2y, 4.8, 0, Math.PI * 2);
    ctx.fill();

    // Art-Deco metallic title banner across backglass
    ctx.fillStyle = 'rgba(9, 13, 24, 0.78)';
    ctx.strokeStyle = '#f3cb73';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(14, h - 64, w - 28, 52, 7);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef3c7';
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 12;
    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('CHRONO-BRASS', cx, h - 37);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 10.5px Georgia, serif';
    ctx.fillText('SOLARIS ORRERY  •  GRAND OBSERVATORY', cx, h - 19);
    ctx.restore();
  }

  renderDmd(rules, timeSec) {
    const ctx = this.dmdCtx;
    const w = this.dmdCanvas.width;
    const h = this.dmdCanvas.height;

    ctx.save();
    // Deep warm-black arcade plasma DMD recess
    ctx.fillStyle = '#0b0704';
    ctx.fillRect(0, 0, w, h);

    // Subtle LED dot-matrix phosphor grid
    ctx.fillStyle = 'rgba(255, 160, 20, 0.045)';
    for (let y = 3; y < h; y += 6) {
      for (let x = 3; x < w; x += 6) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // Top status strip inside DMD
    ctx.font = 'bold 13px Consolas, "Courier New", monospace';
    ctx.fillStyle = rules.multiballActive ? '#fde047' : '#f59e0b';
    ctx.textAlign = 'left';
    ctx.fillText(`BALL ${rules.ballNumber}/${rules.totalBalls}`, 14, 22);

    ctx.textAlign = 'center';
    ctx.fillStyle = rules.multiballActive ? '#34d399' : '#fbbf24';
    const modeTag = rules.mode === 'gameover'
      ? `BEST COMBO ${rules.bestCombo}X`
      : rules.multiballActive
        ? 'MULTIBALL 2X!'
        : rules.comboCount > 1
          ? `COMBO ${rules.comboCount}X`
          : `BONUS ${rules.multiplier}X`;
    ctx.fillText(modeTag, w * 0.5, 22);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`MULT ${rules.multiplier}X`, w - 14, 22);

    // Divider line
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, 30);
    ctx.lineTo(w - 12, 30);
    ctx.stroke();

    // HUGE Blazing Amber Plasma Score (readable even in tiny contact-sheet thumbnails!)
    const scoreStr = this.formatScore(rules.score);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 52px Consolas, "Courier New", monospace';
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#ffcf4d';
    ctx.fillText(scoreStr, w * 0.5, 76);
    ctx.shadowBlur = 0;

    // Live DMD Action Headline & Subline
    const pulse = rules.dmdFlash > 0.1 ? 0.8 + 0.2 * Math.sin(timeSec * 24) : 1;
    ctx.fillStyle = `rgba(254, 240, 138, ${pulse})`;
    ctx.font = 'bold 16px Consolas, "Courier New", monospace';
    ctx.fillText(rules.dmdHeadline, w * 0.5, 122);

    ctx.fillStyle = '#fb923c';
    ctx.font = 'bold 11.5px Consolas, "Courier New", monospace';
    ctx.fillText(rules.dmdSubline, w * 0.5, 144);

    // Crisp horizontal scanlines for authentic DMD plasma texture
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let y = 0; y < h; y += 3) {
      ctx.fillRect(0, y, w, 1);
    }
    ctx.restore();
  }

  update(rules, world, audioMuted, timeSec) {
    this.renderBackglassArt(rules, timeSec);
    this.renderDmd(rules, timeSec);

    this.bestEl.textContent = this.formatScore(rules.highScore);
    this.bonusEl.textContent = `${rules.bonusBank.toLocaleString()} ×${rules.multiplier}`;
    this.rampEl.textContent = String(rules.rampsHit);
    this.orbitEl.textContent = String(rules.orbitsHit);
    this.lockEl.textContent = `${rules.locksCollected} / 2`;
    this.spinnerEl.textContent = String(rules.spinnerTicks);
    this.ballNumberEl.textContent = `BALL ${rules.ballNumber} / ${rules.totalBalls}`;

    const orbs = this.troughRack.children;
    for (let i = 0; i < orbs.length; i++) {
      orbs[i].className = 'steel-orb';
      if (rules.mode === 'gameover' || i + 1 < rules.ballNumber) orbs[i].classList.add('spent');
      else if (i + 1 === rules.ballNumber) orbs[i].classList.add('active');
      else orbs[i].classList.add('ready');
    }

    const isPlaying = rules.mode === 'playing';
    const anyDropDown = world.dropTargetsUp.some((up) => !up);
    this.lampDrop.classList.toggle('lit-amber', isPlaying && (anyDropDown || rules.lockLit));
    this.lampLock.classList.toggle('lit-emerald', isPlaying && (rules.lockLit || rules.locksCollected > 0));
    this.lampMultiball.classList.toggle('lit-ruby', isPlaying && rules.multiballActive);
    this.lampRamp.classList.toggle('lit-cyan', isPlaying && (rules.rampsHit > 0 || rules.comboCount > 0));
    this.lampKickback.classList.toggle('lit-cyan', isPlaying && rules.kickbackLit && !rules.tilted);
    this.lampSave.classList.toggle('lit-emerald', isPlaying && rules.ballSaveTimer > 0 && !rules.tilted);

    this.overlayTitle.classList.toggle('hidden', rules.mode !== 'title');
    this.overlayPause.classList.toggle('hidden', rules.mode !== 'paused');
    this.overlayGameOver.classList.toggle('hidden', rules.mode !== 'gameover');

    if (rules.mode === 'gameover') {
      this.finalScoreEl.textContent = this.formatScore(rules.score);
      this.gameoverRecordEl.textContent = rules.isNewRecord ? 'NEW OBSERVATORY RECORD!' : `HIGH RECORD: ${this.formatScore(rules.highScore)}`;
      this.gameoverStatsEl.textContent =
        `RAMPS: ${rules.rampsHit}  •  ORBITS: ${rules.orbitsHit}  •  BEST COMBO: ${rules.bestCombo}X  •  BONUS: +${rules.lastEndBonus.toLocaleString()}`;
    }

    this.btnMute.textContent = audioMuted ? 'AUDIO OFF (M)' : 'AUDIO ON (M)';
  }
}
