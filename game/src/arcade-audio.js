/**
 * Chrono-Brass: Solaris Orrery 3D — Procedural Web Audio API Pinball Synthesizer
 * Zero external sound files! Synthesizes tactile electromechanical & celestial cues:
 *   - Crisp flipper solenoid snap-clack
 *   - Ruby/Amber/Emerald jewel pop bumper bell chimes + thump
 *   - Slingshot rubber snap + drop target mechanical thunk
 *   - Sky-Ramp brass harmonic ascension sweep & completion fanfare
 *   - Mechanical spinner clicks, spring plunger tension release, Orrery Lock chord
 *   - 3-Ball Eclipse Multiball organ fanfare, Solar Kickback zap & Drain descend
 */

export class ArcadeAudioSynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.masterGain = null;
  }

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.28;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.28, this.ctx.currentTime, 0.02);
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  _tone(freqStart, freqEnd, duration, type = 'triangle', gainPeak = 0.4, delay = 0) {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noiseClick(duration = 0.035, filterFreq = 1600, gainPeak = 0.35) {
    if (this.muted || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const bufLen = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.35));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.value = gainPeak;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  playFlipper() {
    this._noiseClick(0.038, 1250, 0.48);
    this._tone(165, 78, 0.055, 'triangle', 0.35);
  }

  playBumper(index = 0) {
    const pitches = [660, 784, 988];
    const base = pitches[index % pitches.length];
    this._noiseClick(0.03, 1900, 0.34);
    this._tone(140, 62, 0.07, 'sine', 0.48);
    this._tone(base, base * 1.08, 0.16, 'triangle', 0.34);
    this._tone(base * 2, base * 1.98, 0.14, 'sine', 0.16, 0.01);
  }

  playSlingshot() {
    this._noiseClick(0.03, 1400, 0.36);
    this._tone(240, 120, 0.08, 'sawtooth', 0.22);
  }

  playDropTarget() {
    this._noiseClick(0.045, 950, 0.42);
    this._tone(420, 260, 0.11, 'square', 0.22);
    this._tone(640, 760, 0.14, 'triangle', 0.20, 0.03);
  }

  playSpinnerTick() {
    this._noiseClick(0.014, 3400, 0.18);
    this._tone(1280, 1120, 0.025, 'sine', 0.08);
  }

  playRollover() {
    this._tone(880, 1175, 0.11, 'sine', 0.22);
  }

  playPlungerRelease(pull = 0.7) {
    this._noiseClick(0.07, 720, 0.45);
    this._tone(110 + pull * 90, 290 + pull * 220, 0.18, 'sawtooth', 0.25);
  }

  playRampEnter() {
    this._tone(330, 880, 0.34, 'triangle', 0.26);
    this._tone(495, 1320, 0.34, 'sine', 0.18, 0.04);
  }

  playRampComplete(combo = 1) {
    const shift = Math.min(combo - 1, 5) * 55;
    this._tone(523 + shift, 523 + shift, 0.14, 'triangle', 0.30, 0);
    this._tone(659 + shift, 659 + shift, 0.14, 'triangle', 0.30, 0.07);
    this._tone(784 + shift, 784 + shift, 0.18, 'triangle', 0.32, 0.14);
    this._tone(1046 + shift, 1046 + shift, 0.28, 'sine', 0.30, 0.21);
  }

  playLockChord() {
    const notes = [392, 494, 587, 784];
    notes.forEach((n, idx) => {
      this._tone(n, n, 0.38, 'triangle', 0.24, idx * 0.06);
    });
  }

  playMultiballFanfare() {
    const chord = [262, 330, 392, 523, 659, 784, 1046];
    chord.forEach((n, idx) => {
      this._tone(n, n * 1.01, 0.55, idx % 2 === 0 ? 'sawtooth' : 'triangle', 0.20, idx * 0.055);
    });
  }

  playKickback() {
    this._tone(220, 960, 0.20, 'sawtooth', 0.30);
    this._noiseClick(0.05, 2200, 0.35);
  }

  playNudge(tilted = false) {
    if (tilted) {
      this._tone(190, 68, 0.48, 'sawtooth', 0.36);
      this._tone(145, 55, 0.52, 'square', 0.24, 0.08);
    } else {
      this._noiseClick(0.05, 420, 0.45);
      this._tone(92, 58, 0.09, 'sine', 0.38);
    }
  }

  playDrain() {
    this._tone(340, 110, 0.42, 'triangle', 0.30);
    this._tone(255, 85, 0.46, 'sine', 0.24, 0.12);
  }
}
