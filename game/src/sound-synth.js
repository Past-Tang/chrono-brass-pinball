// Procedural WebAudio mechanical pinball sound synthesizer (zero external audio files).

export class SoundSynth {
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
      gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {
      // Ignore autoplay blocks prior to user interaction
    }
  }

  playFlipperUp() {
    this.tone(152, 74, 0.06, 'triangle', 0.13);
    this.tone(440, 200, 0.028, 'square', 0.045);
  }

  playFlipperHit() {
    this.tone(260, 115, 0.055, 'sawtooth', 0.085);
  }

  playPlunger() {
    this.tone(115, 360, 0.14, 'sawtooth', 0.11);
    this.tone(540, 820, 0.09, 'triangle', 0.075, 0.02);
  }

  playBumper(index = 0) {
    const bells = [587.33, 698.46, 880.0, 1046.5];
    const f = bells[index % bells.length];
    this.tone(132, 56, 0.095, 'sine', 0.19);
    this.tone(f, f * 1.015, 0.19, 'triangle', 0.13);
  }

  playSlingshot() {
    this.tone(220, 92, 0.075, 'square', 0.085);
    this.tone(490, 290, 0.06, 'triangle', 0.07);
  }

  playKickback() {
    this.tone(240, 980, 0.18, 'sawtooth', 0.12);
    this.tone(880, 1320, 0.16, 'triangle', 0.11, 0.04);
  }

  playRollover(index = 0) {
    const notes = [523.25, 659.25, 783.99];
    const n = notes[index % notes.length];
    this.tone(n, n * 1.02, 0.14, 'sine', 0.1);
  }

  playDropTarget() {
    this.tone(340, 145, 0.08, 'square', 0.085);
    this.tone(940, 640, 0.11, 'triangle', 0.09);
  }

  playStandup() {
    this.tone(490, 680, 0.1, 'triangle', 0.095);
  }

  playSpinnerTick() {
    this.tone(1180, 800, 0.024, 'triangle', 0.045);
  }

  playRampSweep(isComet = false) {
    const base = isComet ? 440 : 392;
    this.tone(base, base * 2, 0.28, 'triangle', 0.12);
    this.tone(base * 1.5, base * 3, 0.28, 'sine', 0.095, 0.07);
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
      this.tone(f, f * 1.01, 0.3, 'triangle', 0.115, idx * 0.06);
    });
  }

  playNudge() {
    this.tone(90, 44, 0.12, 'sawtooth', 0.12);
  }

  playTilt() {
    this.tone(180, 82, 0.45, 'sawtooth', 0.15);
    this.tone(136, 62, 0.45, 'square', 0.08, 0.05);
  }

  playDrain() {
    this.tone(293.66, 128, 0.35, 'triangle', 0.11);
  }
}
