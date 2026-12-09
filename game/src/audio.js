// Procedural WebAudio synthesizer for horological mechanical pinball SFX (zero external assets).

export class PinballAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, endFreq, duration, type = 'triangle', gainPeak = 0.14, delay = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + duration);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {
      // Ignore audio errors when autoplay policy blocks before user gesture
    }
  }

  playFlipperUp() {
    this.tone(145, 72, 0.065, 'triangle', 0.12);
    this.tone(420, 190, 0.03, 'square', 0.04);
  }

  playFlipperHit() {
    this.tone(240, 110, 0.055, 'sawtooth', 0.08);
  }

  playPlunger() {
    this.tone(110, 340, 0.13, 'sawtooth', 0.11);
    this.tone(520, 780, 0.09, 'triangle', 0.07, 0.02);
  }

  playBumper(index = 0) {
    const bells = [587.33, 698.46, 880.0];
    const f = bells[index % bells.length];
    this.tone(135, 58, 0.09, 'sine', 0.18);
    this.tone(f, f * 1.01, 0.18, 'triangle', 0.13);
  }

  playSlingshot() {
    this.tone(210, 88, 0.08, 'square', 0.08);
    this.tone(460, 280, 0.06, 'triangle', 0.07);
  }

  playRollover(index = 0) {
    const notes = [523.25, 659.25, 783.99];
    this.tone(notes[index % notes.length], notes[index % notes.length] * 1.02, 0.14, 'sine', 0.1);
  }

  playDropTarget() {
    this.tone(330, 140, 0.08, 'square', 0.08);
    this.tone(920, 620, 0.11, 'triangle', 0.09);
  }

  playStandup() {
    this.tone(480, 660, 0.1, 'triangle', 0.09);
  }

  playSpinnerTick() {
    this.tone(1150, 780, 0.025, 'triangle', 0.045);
  }

  playRampSweep() {
    this.tone(392, 784, 0.28, 'triangle', 0.11);
    this.tone(587.33, 1174.66, 0.28, 'sine', 0.09, 0.07);
  }

  playChime(steps = 3) {
    const scale = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    for (let i = 0; i < Math.min(steps, scale.length); i++) {
      this.tone(scale[i], scale[i], 0.18, 'triangle', 0.1, i * 0.055);
    }
  }

  playFanfare() {
    const chord = [440, 554.37, 659.25, 880, 1108.73];
    chord.forEach((f, idx) => {
      this.tone(f, f * 1.01, 0.28, 'triangle', 0.11, idx * 0.065);
    });
  }

  playNudge() {
    this.tone(92, 46, 0.12, 'sawtooth', 0.12);
  }

  playTilt() {
    this.tone(185, 85, 0.45, 'sawtooth', 0.15);
    this.tone(140, 65, 0.45, 'square', 0.08, 0.05);
  }

  playDrain() {
    this.tone(293.66, 130.81, 0.35, 'triangle', 0.11);
  }
}
