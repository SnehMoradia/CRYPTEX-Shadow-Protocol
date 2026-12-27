export class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.55;

  setConfig(enabled: boolean, volume: number): void {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(): void {
    this.ensureContext();
  }

  private tone(freq: number, duration: number, type: OscillatorType, gainPeak: number, delay = 0, freqEnd?: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    const peak = Math.max(0.001, gainPeak * this.volume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  click(): void {
    const jitter = 0.96 + Math.random() * 0.08;
    this.tone(720 * jitter, 0.045, 'triangle', 0.14, 0, 420);
  }

  keyTick(): void {
    const jitter = 0.92 + Math.random() * 0.16;
    this.tone(980 * jitter, 0.028, 'square', 0.055, 0, 520);
  }

  hint(): void {
    this.tone(523.25, 0.12, 'sine', 0.16, 0);
    this.tone(659.25, 0.16, 'sine', 0.14, 0.08);
  }

  error(): void {
    this.tone(210, 0.14, 'sawtooth', 0.14, 0, 150);
    this.tone(165, 0.18, 'sawtooth', 0.13, 0.1, 110);
  }

  success(): void {
    this.tone(523.25, 0.14, 'triangle', 0.18, 0);
    this.tone(659.25, 0.14, 'triangle', 0.18, 0.07);
    this.tone(783.99, 0.22, 'triangle', 0.2, 0.14);
  }

  vaultUnlock(): void {
    this.tone(330, 0.11, 'square', 0.1, 0);
    this.tone(440, 0.11, 'square', 0.1, 0.08);
    this.tone(554.37, 0.14, 'triangle', 0.15, 0.16);
    this.tone(659.25, 0.28, 'triangle', 0.18, 0.24);
  }

  fanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, idx === 3 ? 0.42 : 0.15, 'triangle', 0.18, idx * 0.085);
    });
  }

  timerTick(urgent = false): void {
    this.tone(urgent ? 1040 : 620, 0.04, 'sine', urgent ? 0.12 : 0.06);
  }

  levelUp(): void {
    [440, 554.37, 659.25, 880].forEach((n, i) => {
      this.tone(n, 0.24, 'sine', 0.16, i * 0.07);
    });
  }
}

export const sound = new SoundEngine();
