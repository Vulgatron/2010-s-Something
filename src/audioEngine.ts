import { AudioChallengeRack, type VisualizerData } from './audioChallengeRack';
import { createAudio, type AudioManager } from './webKitCompat';
import type { AudioClipId } from './types';

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Synthesizes an upbeat 8-bar 118 BPM 2010s synth-pop / tropical-indie studio BGM loop
 * offline so the game has authentic 2010s background music with zero external MP3s.
 */
async function renderTensBgmLoop(sampleRate: number): Promise<AudioBuffer | null> {
  const OfflineCtx =
    window.OfflineAudioContext ||
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
      .webkitOfflineAudioContext;
  if (!OfflineCtx) return null;

  const bpm = 118;
  const step = 60 / bpm / 4; // 16th note
  const totalSteps = 128; // 8 bars seamless loop
  const duration = totalSteps * step;
  const offline = new OfflineCtx(2, Math.ceil(sampleRate * duration), sampleRate);

  const master = offline.createGain();
  master.gain.setValueAtTime(0.74, 0);
  const masterLp = offline.createBiquadFilter();
  masterLp.type = 'lowpass';
  masterLp.frequency.setValueAtTime(5800, 0);
  master.connect(masterLp);
  masterLp.connect(offline.destination);

  // Reusable noise buffer for soft crisp hats and finger snaps
  const noiseBuf = offline.createBuffer(1, Math.floor(sampleRate * 0.4), sampleRate);
  const nData = noiseBuf.getChannelData(0);
  for (let i = 0; i < nData.length; i++) {
    nData[i] = Math.random() * 2 - 1;
  }

  // Progression: Fmaj7 -> G6 -> Em7 -> Am7 (warm 2010s indie-electro & sunset synth-pop groove)
  const chords: Array<{ bass: number; notes: number[] }> = [
    { bass: 41, notes: [65, 69, 72, 76] }, // Fmaj7
    { bass: 43, notes: [67, 71, 74, 76] }, // G6
    { bass: 40, notes: [64, 67, 71, 74] }, // Em7
    { bass: 45, notes: [60, 64, 67, 72] }, // Am7
  ];

  for (let bar = 0; bar < 8; bar++) {
    const ch = chords[bar % 4];
    for (let s = 0; s < 16; s++) {
      const gs = bar * 16 + s;
      const t = gs * step;

      // Smooth warm sub-synth bass on syncopated 2010s pop-house hits
      if (s === 0 || s === 6 || s === 10 || s === 14) {
        const osc = offline.createOscillator();
        const flt = offline.createBiquadFilter();
        const g = offline.createGain();
        osc.type = 'sine';
        const oct = s === 14 ? 12 : 0;
        osc.frequency.setValueAtTime(midiToFreq(ch.bass + oct), t);
        flt.type = 'lowpass';
        flt.frequency.setValueAtTime(520, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.28, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + step * 3.4);
        osc.connect(flt);
        flt.connect(g);
        g.connect(master);
        osc.start(t);
        osc.stop(t + step * 3.5);
      }

      // Warm sunset synth-pluck chords (tropical/indie-pop bounce)
      if (s === 0 || s === 3 || s === 6 || s === 10 || s === 12) {
        ch.notes.forEach((m, idx) => {
          const osc = offline.createOscillator();
          const flt = offline.createBiquadFilter();
          const g = offline.createGain();
          osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
          osc.frequency.setValueAtTime(midiToFreq(m), t);
          osc.detune.setValueAtTime((idx - 1.5) * 6, t);
          flt.type = 'lowpass';
          flt.frequency.setValueAtTime(2600, t);
          flt.frequency.exponentialRampToValueAtTime(780, t + step * 2.4);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.044, t + 0.01);
          g.gain.exponentialRampToValueAtTime(0.001, t + step * 2.5);
          osc.connect(flt);
          flt.connect(g);
          g.connect(master);
          osc.start(t);
          osc.stop(t + step * 2.6);
        });
      }

      // Clean four-on-the-floor kick
      if (s % 4 === 0) {
        const k = offline.createOscillator();
        const kg = offline.createGain();
        k.type = 'sine';
        k.frequency.setValueAtTime(128, t);
        k.frequency.exponentialRampToValueAtTime(42, t + 0.085);
        kg.gain.setValueAtTime(0.25, t);
        kg.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        k.connect(kg);
        kg.connect(master);
        k.start(t);
        k.stop(t + 0.2);
      }

      // Crisp 2010s snap/clap on beats 2 & 4
      if (s === 4 || s === 12) {
        const sn = offline.createBufferSource();
        sn.buffer = noiseBuf;
        const bp = offline.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2100, t);
        bp.Q.setValueAtTime(1.1, t);
        const sg = offline.createGain();
        sg.gain.setValueAtTime(0.11, t);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        sn.connect(bp);
        bp.connect(sg);
        sg.connect(master);
        sn.start(t);
        sn.stop(t + 0.13);
      }

      // Subtle off-beat shimmer hats
      if (s % 4 === 2 || s === 15) {
        const hh = offline.createBufferSource();
        hh.buffer = noiseBuf;
        const hp = offline.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(7600, t);
        const hg = offline.createGain();
        hg.gain.setValueAtTime(s === 15 ? 0.05 : 0.038, t);
        hg.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
        hh.connect(hp);
        hp.connect(hg);
        hg.connect(master);
        hh.start(t);
        hh.stop(t + 0.055);
      }
    }
  }

  // Sparkling marimba-like 2010s indie-pop motif in bars 4-7
  const hookNotes: Array<[number, number, number]> = [
    [64, 76, 2], [67, 79, 2], [70, 81, 2], [74, 79, 2], [76, 76, 3],
    [80, 74, 2], [83, 79, 2], [86, 83, 2], [90, 79, 2], [92, 76, 3],
    [96, 79, 2], [99, 81, 2], [102, 79, 2], [106, 76, 2],
    [112, 79, 2], [116, 81, 3], [122, 76, 4],
  ];
  for (const [s, m, len] of hookNotes) {
    const t = s * step;
    const osc = offline.createOscillator();
    const flt = offline.createBiquadFilter();
    const g = offline.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToFreq(m), t);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(2800, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + len * step * 0.95);
    osc.connect(flt);
    flt.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + len * step);
  }

  try {
    return await offline.startRendering();
  } catch {
    return null;
  }
}

export class RetroAudioEngine {
  private audio: AudioManager;
  private challengeRack = new AudioChallengeRack();
  private bgmBuffer: AudioBuffer | null = null;
  private bgmSource: AudioBufferSourceNode | null = null;
  private bgmStarted = false;
  private bgmUnlocked = false;
  private bgmVolumeBase = 0.34;
  private bgmDucked = false;
  private noiseBuffer: AudioBuffer | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: this.bgmVolumeBase,
      sfxVolume: 0.78,
      muteStorageKey: 'tens_something_muted',
      defaultSfxMinGapMs: 30,
    });
  }

  public async preload(): Promise<void> {
    this.bgmBuffer = await renderTensBgmLoop(44100);
    if (this.bgmUnlocked && !this.isMuted()) {
      this.startSynthesizedBgm();
    }
  }

  private startSynthesizedBgm(): void {
    if (this.bgmStarted || !this.bgmBuffer) return;
    const ctx = this.audio.context;
    const bgmGain = this.audio.bgmGain;
    if (!ctx || !bgmGain) return;

    try {
      const src = ctx.createBufferSource();
      src.buffer = this.bgmBuffer;
      src.loop = true;
      src.connect(bgmGain);
      bgmGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      bgmGain.gain.linearRampToValueAtTime(
        this.bgmDucked ? 0.015 : this.bgmVolumeBase,
        ctx.currentTime + 0.35,
      );
      src.start(ctx.currentTime);
      this.bgmSource = src;
      this.bgmStarted = true;
    } catch {
      // Ignore if context is not yet running
    }
  }

  public unlockAndStartBgm(): void {
    this.bgmUnlocked = true;
    this.audio.unlock();
    const ctx = this.audio.context;
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        if (!this.isMuted()) this.startSynthesizedBgm();
      });
    } else if (!this.isMuted()) {
      this.startSynthesizedBgm();
    }
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.startSynthesizedBgm();
    }
    return muted;
  }

  public isClipPlaying(): boolean {
    return this.challengeRack.isPlaying(this.audio.context);
  }

  public getClipProgress(): number {
    return this.challengeRack.getProgress(this.audio.context);
  }

  public getVisualizerData(barCount: number, timeSec: number): VisualizerData {
    return this.challengeRack.getVisualizerData(
      barCount,
      timeSec,
      this.audio.context,
      this.isMuted(),
    );
  }

  public getVisualizerBars(barCount: number, timeSec: number): number[] {
    return this.getVisualizerData(barCount, timeSec).bars;
  }

  public stopActiveClip(): void {
    this.challengeRack.stop(this.audio.context);
    this.restoreBgmVolume();
  }

  private duckBgmVolume(): void {
    this.bgmDucked = true;
    this.audio.setBgmVolume(0.015, 280);
  }

  private restoreBgmVolume(): void {
    if (!this.bgmDucked) return;
    this.bgmDucked = false;
    this.audio.setBgmVolume(this.bgmVolumeBase, 650);
  }

  private ensureContext(): { ctx: AudioContext; out: GainNode } | null {
    this.audio.unlock();
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out) return null;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    return { ctx, out };
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  public playClick(): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out } = env;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(1080, now + 0.048);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playTick(urgent: boolean): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out } = env;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = urgent ? 'square' : 'triangle';
    osc.frequency.setValueAtTime(urgent ? 1040 : 700, now);
    gain.gain.setValueAtTime(urgent ? 0.14 : 0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playCorrect(multiplier: number): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out } = env;
    const now = ctx.currentTime;

    // Bright 2010s glossy chime arpeggio scaling with streak multiplier
    const pitchBoost = 1 + (Math.min(multiplier, 4) - 1) * 0.09;
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, idx) => {
      const t = now + idx * 0.058;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(freq * pitchBoost, t);
      osc2.frequency.setValueAtTime(freq * pitchBoost * 2.0, t);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3600, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(gain);
      gain.connect(out);

      osc.start(t);
      osc2.start(t);
      osc.stop(t + 0.24);
      osc2.stop(t + 0.24);
    });
  }

  public playWrong(): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out } = env;
    const now = ctx.currentTime;

    const freqs = [165, 154];
    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 0.7, now + 0.36);

      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + 0.42);
    });

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1900, now);
    bandpass.Q.setValueAtTime(0.9, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.2, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    noise.connect(bandpass);
    bandpass.connect(nGain);
    nGain.connect(out);
    noise.start(now);
    noise.stop(now + 0.32);
  }

  public playVictory(newHighScore: boolean): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out } = env;
    const now = ctx.currentTime;

    const seq = newHighScore
      ? [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5]
      : [440, 554.37, 659.25, 880];

    seq.forEach((freq, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public playLightningStart(): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out } = env;
    const now = ctx.currentTime;

    const sweep = ctx.createOscillator();
    const sGain = ctx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(220, now);
    sweep.frequency.exponentialRampToValueAtTime(1240, now + 0.28);
    sGain.gain.setValueAtTime(0.14, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    sweep.connect(sGain);
    sGain.connect(out);
    sweep.start(now);
    sweep.stop(now + 0.34);

    const notes = [659.25, 880, 1318.5];
    notes.forEach((freq, i) => {
      const t = now + 0.14 + i * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  public playLightningHit(hitCount: number): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out } = env;
    const now = ctx.currentTime;

    const base = 587.33 * (1 + (Math.max(1, hitCount) - 1) * 0.22);
    [base, base * 1.5].forEach((freq, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.16, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  public playLightningMiss(): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out } = env;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(125, now + 0.14);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playLightningWin(): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out } = env;
    const now = ctx.currentTime;

    const seq = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98, 2093.0];
    seq.forEach((freq, idx) => {
      const t = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 1.005, t);
      const isLast = idx === seq.length - 1;
      const dur = isLast ? 0.55 : 0.22;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + dur + 0.02);
      osc2.stop(t + dur + 0.02);
    });
  }

  public playLightningTimeout(): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out } = env;
    const now = ctx.currentTime;

    const notes = [440, 349.23, 261.63, 196];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  /**
   * Plays one of the 10 studio-grade 2010-2019 synthesized audio challenges.
   */
  public playAudioChallenge(clipId: AudioClipId): void {
    const env = this.ensureContext();
    if (!env) return;
    const { ctx, out } = env;

    this.duckBgmVolume();
    this.challengeRack.play(clipId, ctx, out, () => {
      this.restoreBgmVolume();
    });
  }

  public dispose(): void {
    this.stopActiveClip();
    if (this.bgmSource) {
      try {
        this.bgmSource.stop();
      } catch {
        // Ignore already stopped
      }
      this.bgmSource = null;
    }
    this.audio.dispose();
  }
}
