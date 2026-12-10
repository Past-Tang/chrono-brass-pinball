/**
 * Chrono-Brass: Solaris Orrery 3D — Low-Latency Input Controller & Fixed-Step Loop
 * Controls:
 *   - Z / ArrowLeft / A : Left Main Flipper + Left Lane Change
 *   - / / ArrowRight / D : Right Main Flipper + Upper-Right Mini-Flipper + Right Lane Change
 *   - Space / ArrowDown / Enter : Pull & Release Spring Plunger (or advance modal)
 *   - Shift / X / ArrowUp / Q / E : Directional Table Nudge (with Tilt warning)
 *   - B : Activate / Bank Solar Surge Mode
 *   - H : Toggle Rules & Shot Map | M : Mute | P : Pause | R : New Game
 *   - Mouse / Touch : Left half = Left Flipper, Right half = Right Flipper, Drag lower-right = Plunger
 */

export class PinballControlsLoop {
  constructor({ canvas, physics, rules, cabinet, vfx, audio, hud }) {
    this.canvas = canvas;
    this.physics = physics;
    this.rules = rules;
    this.cabinet = cabinet;
    this.vfx = vfx;
    this.audio = audio;
    this.hud = hud;

    this.paused = false;
    this.rafId = 0;
    this.lastTime = 0;
    this.elapsed = 0;
    this.accumulator = 0;
    this.fixedDt = 1 / 60;

    this.leftKeys = new Set();
    this.rightKeys = new Set();
    this.plungerDrag = null;
    this.pointerFlipSide = null;

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => this._onKeyDown(e));
    window.addEventListener('keyup', (e) => this._onKeyUp(e));
    window.addEventListener('blur', () => this._releaseAllInputs());
    window.addEventListener('resize', () => {
      this.cabinet.resize(window.innerWidth, window.innerHeight);
    });

    // Mouse / Pointer Playability on the 3D Canvas
    this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
    window.addEventListener('pointermove', (e) => this._onPointerMove(e));
    window.addEventListener('pointerup', () => this._onPointerUp());
  }

  _isLeftKey(code) {
    return code === 'KeyZ' || code === 'ArrowLeft' || code === 'KeyA' || code === 'ShiftLeft';
  }

  _isRightKey(code) {
    return code === 'Slash' || code === 'ArrowRight' || code === 'KeyD' || code === 'Period';
  }

  _isPlungerKey(code) {
    return code === 'Space' || code === 'ArrowDown' || code === 'Enter';
  }

  _onKeyDown(e) {
    this.audio.unlock();
    const code = e.code;

    if (
      this._isLeftKey(code) ||
      this._isRightKey(code) ||
      this._isPlungerKey(code) ||
      code === 'ArrowUp'
    ) {
      e.preventDefault();
    }

    if (code === 'KeyH') {
      this.hud.toggleRules(this.rules);
      return;
    }
    if (code === 'Escape' && this.hud.rulesOpen) {
      this.hud.toggleRules(this.rules);
      return;
    }
    if (code === 'KeyM') {
      const muted = this.audio.toggleMute();
      this.hud.setMutedState(muted);
      return;
    }
    if (code === 'KeyP') {
      this.paused = !this.paused;
      return;
    }
    if (code === 'KeyR') {
      this.restartGame();
      return;
    }
    if (code === 'KeyB') {
      this.rules.toggleSurgeMode();
      return;
    }

    // Advance End-of-Ball Bonus / Game Over modal with Space / Enter
    if (this.rules.phase !== 'playing' && !this.hud.rulesOpen) {
      if (this._isPlungerKey(code) && !e.repeat) {
        this.advanceModal();
      }
      return;
    }

    if (this.paused || this.hud.rulesOpen) return;

    // Flippers + Lane Change
    if (code === 'KeyZ' || code === 'ArrowLeft' || code === 'KeyA') {
      if (!this.leftKeys.has(code)) {
        this.leftKeys.add(code);
        this.physics.setFlipperInput('left', true);
        this.rules.cycleTopLanes('left');
      }
      return;
    }
    if (this._isRightKey(code)) {
      if (!this.rightKeys.has(code)) {
        this.rightKeys.add(code);
        this.physics.setFlipperInput('right', true);
        this.rules.cycleTopLanes('right');
      }
      return;
    }

    // Spring Plunger
    if (this._isPlungerKey(code)) {
      if (!e.repeat) {
        this.physics.setPlungerCharging(true);
      }
      return;
    }

    // Directional Nudge (Shift / X / ArrowUp / Q / E)
    if (!e.repeat) {
      if (code === 'KeyQ') this._doNudge(-1, -0.45);
      else if (code === 'KeyE') this._doNudge(1, -0.45);
      else if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyX' || code === 'ArrowUp' || code === 'KeyW') {
        this._doNudge(0, -1);
      }
    }
  }

  _onKeyUp(e) {
    const code = e.code;
    if (code === 'KeyZ' || code === 'ArrowLeft' || code === 'KeyA') {
      this.leftKeys.delete(code);
      if (this.leftKeys.size === 0 && this.pointerFlipSide !== 'left') {
        this.physics.setFlipperInput('left', false);
      }
    }
    if (this._isRightKey(code)) {
      this.rightKeys.delete(code);
      if (this.rightKeys.size === 0 && this.pointerFlipSide !== 'right') {
        this.physics.setFlipperInput('right', false);
      }
    }
    if (this._isPlungerKey(code)) {
      this.physics.setPlungerCharging(false);
    }
  }

  _onPointerDown(e) {
    this.audio.unlock();
    if (this.paused || this.hud.rulesOpen || this.rules.phase !== 'playing') return;

    const rect = this.canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    // Lower-right zone drags the analog spring plunger when a ball awaits launch
    if (this.physics.hasBallInShooter() && nx > 0.68 && ny > 0.52) {
      this.plungerDrag = { startY: e.clientY };
      this.physics.setPlungerPullDirect(0.18);
      return;
    }

    if (nx < 0.5) {
      this.pointerFlipSide = 'left';
      this.physics.setFlipperInput('left', true);
      this.rules.cycleTopLanes('left');
    } else {
      this.pointerFlipSide = 'right';
      this.physics.setFlipperInput('right', true);
      this.rules.cycleTopLanes('right');
    }
  }

  _onPointerMove(e) {
    if (!this.plungerDrag) return;
    const delta = Math.max(0, e.clientY - this.plungerDrag.startY);
    this.physics.setPlungerPullDirect(Math.min(1, 0.18 + delta / 145));
  }

  _onPointerUp() {
    if (this.plungerDrag) {
      this.plungerDrag = null;
      this.physics.releasePlunger();
    }
    if (this.pointerFlipSide === 'left') {
      this.pointerFlipSide = null;
      if (this.leftKeys.size === 0) this.physics.setFlipperInput('left', false);
    } else if (this.pointerFlipSide === 'right') {
      this.pointerFlipSide = null;
      if (this.rightKeys.size === 0) this.physics.setFlipperInput('right', false);
    }
  }

  _doNudge(dx, dz) {
    if (this.physics.nudge(dx, dz)) {
      this.vfx.addShake(this.physics.tilted ? 0.36 : 0.18);
      this.audio.playNudge(this.physics.tilted);
    }
  }

  _releaseAllInputs() {
    this.leftKeys.clear();
    this.rightKeys.clear();
    this.pointerFlipSide = null;
    this.plungerDrag = null;
    this.physics.setFlipperInput('left', false);
    this.physics.setFlipperInput('right', false);
    this.physics.setPlungerCharging(false);
  }

  advanceModal() {
    this.hud.hideModal();
    this.rules.advanceToNextBall(this.physics);
  }

  restartGame() {
    this.paused = false;
    this.hud.rulesOpen = false;
    this.hud.hideModal();
    this.rules.resetGame();
    this.physics.resetTableObjects();
    this.physics.balls.length = 0;
    this.physics.spawnBallInShooter();
  }

  start() {
    this.lastTime = performance.now();
    const tick = (now) => {
      this.rafId = requestAnimationFrame(tick);
      const rawDt = Math.min(0.05, Math.max(0, (now - this.lastTime) / 1000));
      this.lastTime = now;

      if (!this.paused && !this.hud.rulesOpen) {
        this.elapsed += rawDt;
        this.accumulator += rawDt;
        let steps = 0;
        while (this.accumulator >= this.fixedDt && steps < 4) {
          this.physics.stepFrame(this.fixedDt);
          this.rules.update(this.fixedDt);
          this.vfx.update(this.fixedDt, this.elapsed, this.physics, this.rules);
          this.accumulator -= this.fixedDt;
          steps++;
        }
      } else {
        // Keep gentle idle lighting & orrery glow alive while viewing Bonus/Rules modal!
        this.elapsed += rawDt * 0.45;
        this.vfx.update(rawDt * 0.45, this.elapsed, this.physics, this.rules);
      }

      this.cabinet.sync(this.physics, this.rules, this.elapsed, this.vfx.getShakeOffset());
      this.cabinet.render();
      this.hud.update(this.rules, this.physics, this.paused);
    };
    this.rafId = requestAnimationFrame(tick);
  }
}
