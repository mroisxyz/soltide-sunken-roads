// Dynamic ocean tide height cycle, flooding forecast for sunken causeways,
// shifting trade winds for Tide-Skimmer sails, and golden-hour / dusk sun lighting.

export class LivingTideAndWindCycle {
  constructor() {
    this.tidePhase = 0.08;        // 0..1 cycle: 0.0 = Low Ebb (-1.6m), 0.5 = High Surge (+1.4m)
    this.cycleDuration = 220;     // Seconds for one full tide cycle
    this.timeOfDay = 16.4;        // Hours (0..24), starts in rich golden hour!
    this.dayRate = 0.025;         // Slow scenic solar progression
    this.windAngle = Math.PI * 0.28;
    this.windSpeedKnots = 14;
    this.paused = false;
  }

  getTideHeight(phaseOffset = 0) {
    const p = (this.tidePhase + phaseOffset + 10) % 1;
    // Cosine wave: p=0 -> -1.6m (Low Tide), p=0.5 -> +1.4m (High Tide)
    return -0.1 - Math.cos(p * Math.PI * 2) * 1.5;
  }

  getTideNormalized() {
    // 0 = lowest ebb (-1.6m), 1 = highest surge (+1.4m)
    return Math.max(0, Math.min(1, (this.getTideHeight() + 1.6) / 3.0));
  }

  isRising() {
    const p = this.tidePhase % 1;
    return p < 0.5;
  }

  getCausewayStatus(deckY = -0.3) {
    const waterY = this.getTideHeight();
    const depth = waterY - deckY;
    if (depth <= 0.02) {
      // Compute approximate seconds until tide reaches deckY
      const secsLeft = this.estimateSecondsUntilLevel(deckY, true);
      return { state: 'dry', depth: 0, secondsUntilChange: secsLeft, label: `DRY · ${formatShortTime(secsLeft)}` };
    }
    if (depth <= 0.55) {
      return { state: 'shallow', depth, secondsUntilChange: 25, label: `SKIMMABLE (${depth.toFixed(1)}m)` };
    }
    const secsDry = this.estimateSecondsUntilLevel(deckY, false);
    return { state: 'flooded', depth, secondsUntilChange: secsDry, label: `FLOODED · EBB ${formatShortTime(secsDry)}` };
  }

  estimateSecondsUntilLevel(targetY, lookingForFlood) {
    const step = 0.01;
    for (let i = 1; i <= 100; i++) {
      const h = this.getTideHeight(i * step);
      if (lookingForFlood && h > targetY + 0.05) {
        return Math.round(i * step * this.cycleDuration);
      }
      if (!lookingForFlood && h <= targetY) {
        return Math.round(i * step * this.cycleDuration);
      }
    }
    return Math.round(this.cycleDuration * 0.5);
  }

  getTideLabel() {
    const h = this.getTideHeight();
    const rising = this.isRising();
    if (h < -0.65) return 'LOW TIDE · CAUSEWAYS EXPOSED';
    if (h < 0.15) return rising ? 'RISING TIDE · ROADS FLOODING' : 'EBBING TIDE · ROADS EMERGING';
    return 'HIGH SURGE · USE HIGHLAND ROADS';
  }

  getWindVector() {
    return {
      x: Math.cos(this.windAngle),
      z: Math.sin(this.windAngle),
      knots: this.windSpeedKnots,
      deg: ((Math.round((this.windAngle * 180) / Math.PI) % 360) + 360) % 360,
    };
  }

  getWindCompassLabel() {
    const dirs = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];
    const idx = Math.round((((this.windAngle / (Math.PI * 2)) % 1) + 1) % 1 * 8) % 8;
    return dirs[idx];
  }

  getClockString() {
    const hrs = Math.floor(this.timeOfDay) % 24;
    const mins = Math.floor((this.timeOfDay % 1) * 60);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }

  getSunState() {
    // Rich golden-hour and twilight palette tuning
    const h = this.timeOfDay;
    const elev = Math.max(0.14, Math.sin(((h - 6) / 12) * Math.PI));
    const az = ((h - 6) / 12) * Math.PI * 1.15 - 0.65;
    const isDusk = h >= 17.5 || h < 6.8;
    return { elev, az, isDusk };
  }

  shiftTideQuarterCycle() {
    this.tidePhase = (this.tidePhase + 0.25) % 1;
  }

  setPreset(tidePhase, timeOfDay, windAngle = Math.PI * 0.28) {
    this.tidePhase = ((tidePhase % 1) + 1) % 1;
    this.timeOfDay = timeOfDay;
    this.windAngle = windAngle;
  }

  update(dt) {
    if (this.paused) return;
    this.tidePhase = (this.tidePhase + dt / this.cycleDuration) % 1;
    this.timeOfDay = (this.timeOfDay + dt * this.dayRate) % 24;
    this.windAngle += Math.sin(this.tidePhase * Math.PI * 4) * dt * 0.02;
    this.windSpeedKnots = Math.round(12 + Math.sin(this.tidePhase * Math.PI * 2) * 6);
  }
}

export function formatShortTime(seconds) {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}m ${String(r).padStart(2, '0')}s` : `${r}s`;
}
