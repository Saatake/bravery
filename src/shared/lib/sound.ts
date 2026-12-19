"use client";

class ArenaSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Dramatic Hextech power-up whoosh when starting a roll */
  public playRollStart() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.35);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(260, now);
    filter.frequency.exponentialRampToValueAtTime(1400, now + 0.35);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.45);
  }

  /** Crisp mechanical hextech tick as each champion passes the center reticle */
  public playTick(progress = 0.5) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Pitch subtly rises as the reel approaches the final champion
    const baseFreq = 520 + progress * 420;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.032);

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.036);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.04);
  }

  /** Epic cinematic lock-in bass impact + golden hextech chord */
  public playLockIn(playerIndex = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Sub-bass impact drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(145, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.45);
    subGain.gain.setValueAtTime(0.28, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.55);

    // 2. Hextech golden harmonic shimmer (slightly pitched per player for musicality)
    const roots = [293.66, 329.63, 392.0]; // D4, E4, G4
    const root = roots[playerIndex % roots.length];
    const chord = [root, root * 1.25, root * 1.5, root * 2];

    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = idx === 3 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.025);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2800, now);
      filter.frequency.exponentialRampToValueAtTime(600, now + 0.85);

      gain.gain.setValueAtTime(0.001, now + idx * 0.025);
      gain.gain.linearRampToValueAtTime(0.075 / (idx * 0.35 + 1), now + idx * 0.025 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.95);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.025);
      osc.stop(now + 1.0);
    });
  }

  /** Dramatic metallic forge anvil impact + prismatic brass horn for Surprise Events */
  public playSurpriseAnvil() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // 1. Massive sub-bass impact drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(120, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.75);
    subGain.gain.setValueAtTime(0.36, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
    sub.connect(subGain);
    subGain.connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.9);

    // 2. Metallic anvil strike (inharmonic ring like a forge hammer hitting steel)
    const anvilPartials = [880, 1345, 1988, 2760];
    anvilPartials.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i % 2 === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.985, now + 0.7);
      gain.gain.setValueAtTime(0.11 / (i + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.65 - i * 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.72);
    });

    // 3. Dramatic golden brass fanfare swell
    const brassChord = [146.83, 220.0, 293.66, 369.99, 587.33]; // D major epic power chord
    brassChord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now + 0.04);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(420, now + 0.04);
      filter.frequency.exponentialRampToValueAtTime(2200, now + 0.25);
      filter.frequency.exponentialRampToValueAtTime(520, now + 1.45);

      gain.gain.setValueAtTime(0.001, now + 0.04);
      gain.gain.linearRampToValueAtTime(0.055 / (idx * 0.25 + 1), now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.5);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + 0.04);
      osc.stop(now + 1.55);
    });
  }
}

export const soundEngine = new ArenaSoundEngine();
