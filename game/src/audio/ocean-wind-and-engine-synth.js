// Procedural Web Audio soundscape: coastal ocean surf, whistling trade winds,
// warm Tide-Skimmer engine hum, footsteps, and harmonic brass discovery chimes.

export class OceanWindAndEngineSynth {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.started = false;
    this.windGain = null;
    this.engineGain = null;
    this.engineOsc = null;
  }

  unlock() {
    if (this.started) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.started = true;
      this.setupAmbientNodes();
    } catch {
      this.started = false;
    }
  }

  setupAmbientNodes() {
    const ctx = this.ctx;
    // Soft filtered pink-ish noise buffer for coastal wind & ocean surf
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const out = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.04 * w) / 1.04;
      out[i] = last * 2.5;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    this.windFilter = filter;

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.05;
    noise.connect(filter).connect(this.windGain).connect(ctx.destination);
    noise.start();

    // Warm harmonic Tide-Skimmer motor hum
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'triangle';
    this.engineOsc.frequency.value = 68;
    const engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 260;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0.0;
    this.engineOsc.connect(engFilter).connect(this.engineGain).connect(ctx.destination);
    this.engineOsc.start();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.windGain) this.windGain.gain.value = this.muted ? 0 : 0.05;
    if (this.engineGain && this.muted) this.engineGain.gain.value = 0;
  }

  update(speedKnots, isVehicle, isGliding) {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const windLevel = Math.min(0.14, 0.04 + (isGliding ? 0.06 : 0) + speedKnots * 0.0014);
    this.windGain.gain.setTargetAtTime(windLevel, now, 0.12);
    this.windFilter.frequency.setTargetAtTime(isGliding ? 720 : 320 + speedKnots * 9, now, 0.12);

    const engLevel = isVehicle ? Math.min(0.11, 0.025 + speedKnots * 0.002) : 0;
    this.engineGain.gain.setTargetAtTime(engLevel, now, 0.08);
    this.engineOsc.frequency.setTargetAtTime(62 + speedKnots * 2.6, now, 0.08);
  }

  playTone(freq, duration = 0.45, type = 'sine', peak = 0.08, delay = 0) {
    if (!this.started || !this.ctx || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  playDiscoveryChime() {
    this.playTone(392.0, 0.6, 'triangle', 0.07, 0);
    this.playTone(493.88, 0.7, 'triangle', 0.07, 0.11);
    this.playTone(587.33, 0.9, 'sine', 0.08, 0.22);
  }

  playCalibrationChord() {
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((f, idx) => {
      this.playTone(f, 1.4, 'triangle', 0.065, idx * 0.08);
    });
  }

  playRelicChime() {
    this.playTone(659.25, 0.35, 'sine', 0.07, 0);
    this.playTone(880.0, 0.5, 'sine', 0.07, 0.08);
  }

  playPulsePing() {
    this.playTone(523.25, 0.55, 'sine', 0.06, 0);
    this.playTone(783.99, 0.7, 'sine', 0.04, 0.06);
  }
}
