"use client";

export type SoundSetId = "set1" | "set2" | "set3" | "set4";

export const SOUND_SETS: { id: SoundSetId; label: string; desc: string }[] = [
  { id: "set1", label: "Set 1", desc: "Hextech (atual)" },
  { id: "set2", label: "Set 2", desc: "Roleta / Cassino" },
  { id: "set3", label: "Set 3", desc: "Épico / Arena" },
  { id: "set4", label: "Set 4", desc: "Clean / Madeira" },
];

class ArenaSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private activeSet: SoundSetId = "set4";

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setSoundSet(setId: SoundSetId) {
    this.activeSet = setId;
  }

  public getSoundSet(): SoundSetId {
    return this.activeSet;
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

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const length = Math.floor(ctx.sampleRate * 0.5);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private playFilteredNoise(
    ctx: AudioContext,
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    volume: number,
    delay = 0
  ) {
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, now);
    filter.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.008, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    src.start(now);
    src.stop(now + duration + 0.02);
  }

  /** Som ao iniciar o giro */
  public playRollStart() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (this.activeSet === "set2") {
      // Cassino: rápido arpejo brilhante + pequeno giro mecânico
      this.playFilteredNoise(ctx, 0.16, "bandpass", 1100, 2400, 2.2, 0.09);
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.045);
        gain.gain.setValueAtTime(0.001, now + i * 0.045);
        gain.gain.linearRampToValueAtTime(0.07, now + i * 0.045 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.16);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.18);
      });
      return;
    }

    if (this.activeSet === "set3") {
      // Épico: batida de tambor de guerra (taiko) + sopro grave
      const drum = ctx.createOscillator();
      const drumGain = ctx.createGain();
      drum.type = "sine";
      drum.frequency.setValueAtTime(115, now);
      drum.frequency.exponentialRampToValueAtTime(42, now + 0.32);
      drumGain.gain.setValueAtTime(0.32, now);
      drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      drum.connect(drumGain);
      drumGain.connect(ctx.destination);
      drum.start(now);
      drum.stop(now + 0.4);
      this.playFilteredNoise(ctx, 0.22, "lowpass", 650, 180, 1.2, 0.16);
      return;
    }

    if (this.activeSet === "set4") {
      // Clean: whoosh suave de ar + toque de marimba
      this.playFilteredNoise(ctx, 0.24, "bandpass", 500, 1600, 1.4, 0.07);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(392, now);
      osc.frequency.exponentialRampToValueAtTime(523.25, now + 0.12);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
      return;
    }

    // Set 1: Hextech clássico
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

  /** Tick da roleta passando por cada campeão */
  public playTick(progress = 0.5) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (this.activeSet === "set2") {
      // Pino de roleta física (clique seco de madeira/plástico)
      const pitch = 1400 + progress * 900;
      this.playFilteredNoise(ctx, 0.022, "bandpass", pitch, pitch * 0.65, 5.5, 0.18);
      const click = ctx.createOscillator();
      const g = ctx.createGain();
      click.type = "sine";
      click.frequency.setValueAtTime(750 + progress * 250, now);
      click.frequency.exponentialRampToValueAtTime(220, now + 0.018);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.02);
      click.connect(g);
      g.connect(ctx.destination);
      click.start(now);
      click.stop(now + 0.024);
      return;
    }

    if (this.activeSet === "set3") {
      // Clique metálico curto (espada/escudo)
      const pitch = 2100 + progress * 1100;
      this.playFilteredNoise(ctx, 0.028, "highpass", pitch, pitch * 0.8, 3.0, 0.11);
      const body = ctx.createOscillator();
      const g = ctx.createGain();
      body.type = "triangle";
      body.frequency.setValueAtTime(320 + progress * 120, now);
      body.frequency.exponentialRampToValueAtTime(110, now + 0.025);
      g.gain.setValueAtTime(0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
      body.connect(g);
      g.connect(ctx.destination);
      body.start(now);
      body.stop(now + 0.032);
      return;
    }

    if (this.activeSet === "set4") {
      // Tecla mecânica / toque de madeira suave (thock)
      const freq = 340 + progress * 180;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + 0.024);
      g.gain.setValueAtTime(0.085, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.03);
      return;
    }

    // Set 1: Hextech clássico
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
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

  /** Som ao travar o campeão sorteado */
  public playLockIn(playerIndex = 0) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (this.activeSet === "set2") {
      // Cassino: sino duplo brilhante de prêmio
      const roots = [587.33, 659.25, 783.99];
      const base = roots[playerIndex % roots.length];
      [base, base * 1.5].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const g = ctx.createGain();
        const start = now + i * 0.085;
        osc.type = "sine";
        over.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        over.frequency.setValueAtTime(freq * 2.0, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.14, start + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0008, start + 0.55);
        osc.connect(g);
        over.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        over.start(start);
        osc.stop(start + 0.6);
        over.stop(start + 0.6);
      });
      return;
    }

    if (this.activeSet === "set3") {
      // Épico: impacto grave + trompa cinematográfica
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(110, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.55);
      subGain.gain.setValueAtTime(0.35, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      sub.connect(subGain);
      subGain.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.62);

      this.playFilteredNoise(ctx, 0.14, "lowpass", 900, 160, 1.5, 0.18);

      const roots = [146.83, 164.81, 196.0];
      const root = roots[playerIndex % roots.length];
      [root, root * 1.5, root * 2].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, now + 0.02);
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(350, now + 0.02);
        filter.frequency.exponentialRampToValueAtTime(1100, now + 0.18);
        filter.frequency.exponentialRampToValueAtTime(320, now + 0.85);
        g.gain.setValueAtTime(0.001, now + 0.02);
        g.gain.linearRampToValueAtTime(0.075 / (i * 0.4 + 1), now + 0.1);
        g.gain.exponentialRampToValueAtTime(0.0008, now + 0.9);
        osc.connect(filter);
        filter.connect(g);
        g.connect(ctx.destination);
        osc.start(now + 0.02);
        osc.stop(now + 0.92);
      });
      return;
    }

    if (this.activeSet === "set4") {
      // Clean: acorde quente de marimba/kalimba
      const roots = [392.0, 440.0, 523.25];
      const root = roots[playerIndex % roots.length];
      [root, root * 1.25, root * 1.5].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const start = now + idx * 0.035;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.11 / (idx * 0.25 + 1), start + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0008, start + 0.45);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.48);
      });
      return;
    }

    // Set 1: Hextech clássico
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

    const roots = [293.66, 329.63, 392.0];
    const root = roots[playerIndex % roots.length];
    [root, root * 1.25, root * 1.5, root * 2].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = idx === 3 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now + idx * 0.025);
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2800, now);
      filter.frequency.exponentialRampToValueAtTime(600, now + 0.85);
      gain.gain.setValueAtTime(0.001, now + idx * 0.025);
      gain.gain.linearRampToValueAtTime(
        0.075 / (idx * 0.35 + 1),
        now + idx * 0.025 + 0.03
      );
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.95);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.025);
      osc.stop(now + 1.0);
    });
  }

  /** Som dramático ao disparar um Evento Surpresa */
  public playSurpriseAnvil() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (this.activeSet === "set2") {
      // Cassino / Game Show: fanfarra energética de alerta
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const start = now + i * 0.075;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.14, start + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0008, start + (i === 3 ? 0.7 : 0.2));
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + (i === 3 ? 0.75 : 0.24));
      });
      return;
    }

    if (this.activeSet === "set3") {
      // Épico: gongo de bronze de arena + impacto pesado
      const sub = ctx.createOscillator();
      const subG = ctx.createGain();
      sub.type = "sine";
      sub.frequency.setValueAtTime(98, now);
      sub.frequency.exponentialRampToValueAtTime(28, now + 0.95);
      subG.gain.setValueAtTime(0.4, now);
      subG.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      sub.connect(subG);
      subG.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 1.15);

      this.playFilteredNoise(ctx, 0.35, "bandpass", 1200, 380, 2.5, 0.22);

      const gongPartials = [164.81, 249.5, 389.0, 562.0, 745.0];
      gongPartials.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.975, now + 1.6);
        g.gain.setValueAtTime(0.12 / (i * 0.6 + 1), now);
        g.gain.exponentialRampToValueAtTime(0.0006, now + 1.7 - i * 0.15);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 1.75);
      });
      return;
    }

    if (this.activeSet === "set4") {
      // Clean: tigela de cristal / sino ressonante limpo
      [392.0, 587.33, 783.99, 1174.66].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const start = now + i * 0.04;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.09 / (i * 0.35 + 1), start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0006, start + 1.1);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.15);
      });
      return;
    }

    // Set 1: Hextech clássico (bigorna + metais)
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

    const brassChord = [146.83, 220.0, 293.66, 369.99, 587.33];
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
