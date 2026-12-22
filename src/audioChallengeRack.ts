import type { AudioClipId } from './types';

export interface VisualizerData {
  bars: number[];
  peaks: number[];
}

interface ActiveRackClip {
  id: AudioClipId;
  startTime: number;
  duration: number;
  clipGain: GainNode;
  reverbSend: GainNode;
  delaySend: GainNode;
  sources: Array<{ stop: (when?: number) => void }>;
  nodes: AudioNode[];
  timers: number[];
}

interface VoiceSendOpts {
  pan?: number;
  reverb?: number;
  delay?: number;
  destination?: AudioNode;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createReverbImpulse(ctx: AudioContext, durationSec = 2.0, decay = 2.8): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * durationSec);
  const buffer = ctx.createBuffer(2, length, rate);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      const damp = 0.24 + (1 - t) * 0.35;
      lp = lp + damp * (white - lp);
      let sample = lp * env * 0.55;
      if (i < rate * 0.045 && i % (ch === 0 ? 431 : 509) < 8) {
        sample += white * 0.22;
      }
      data[i] = sample;
    }
  }
  return buffer;
}

function createOverdriveCurve(drive: number): Float32Array<ArrayBuffer> {
  const samples = 2048;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const k = Math.max(1, drive);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * k) * (1 + 0.08 * x);
  }
  return curve;
}

function createWhiteNoiseBuffer(ctx: AudioContext, seconds = 2.4): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export class AudioChallengeRack {
  private boundCtx: AudioContext | null = null;
  private busInput: GainNode | null = null;
  private reverbInput: GainNode | null = null;
  private delayInput: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> | null = null;

  private whiteNoise: AudioBuffer | null = null;
  private overdriveCurve: Float32Array<ArrayBuffer> | null = null;
  private growlCurve: Float32Array<ArrayBuffer> | null = null;

  private activeClip: ActiveRackClip | null = null;
  private smoothBars: number[] = [];
  private peakCaps: number[] = [];

  private ensureRack(ctx: AudioContext, destination: AudioNode): void {
    if (this.boundCtx === ctx && this.busInput) return;

    this.boundCtx = ctx;
    this.whiteNoise = createWhiteNoiseBuffer(ctx, 2.4);
    this.overdriveCurve = createOverdriveCurve(10);
    this.growlCurve = createOverdriveCurve(26);

    const busInput = ctx.createGain();
    busInput.gain.setValueAtTime(0.95, ctx.currentTime);

    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.setValueAtTime(115, ctx.currentTime);
    lowShelf.gain.setValueAtTime(2.8, ctx.currentTime);

    const highShelf = ctx.createBiquadFilter();
    highShelf.type = 'highshelf';
    highShelf.frequency.setValueAtTime(6400, ctx.currentTime);
    highShelf.gain.setValueAtTime(1.8, ctx.currentTime);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-16, ctx.currentTime);
    compressor.knee.setValueAtTime(14, ctx.currentTime);
    compressor.ratio.setValueAtTime(4.2, ctx.currentTime);
    compressor.attack.setValueAtTime(0.004, ctx.currentTime);
    compressor.release.setValueAtTime(0.14, ctx.currentTime);

    const makeup = ctx.createGain();
    makeup.gain.setValueAtTime(1.18, ctx.currentTime);

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;
    analyser.minDecibels = -88;
    analyser.maxDecibels = -18;

    busInput.connect(lowShelf);
    lowShelf.connect(highShelf);
    highShelf.connect(compressor);
    compressor.connect(makeup);
    makeup.connect(analyser);
    analyser.connect(destination);

    // Stereo Algorithmic Reverb Return
    const reverbInput = ctx.createGain();
    reverbInput.gain.setValueAtTime(1.0, ctx.currentTime);
    const convolver = ctx.createConvolver();
    convolver.buffer = createReverbImpulse(ctx, 2.2, 2.5);
    const reverbTone = ctx.createBiquadFilter();
    reverbTone.type = 'lowpass';
    reverbTone.frequency.setValueAtTime(5400, ctx.currentTime);
    const reverbReturn = ctx.createGain();
    reverbReturn.gain.setValueAtTime(0.68, ctx.currentTime);

    reverbInput.connect(convolver);
    convolver.connect(reverbTone);
    reverbTone.connect(reverbReturn);
    reverbReturn.connect(busInput);

    // Stereo Ping-Pong Tape Delay Return
    const delayInput = ctx.createGain();
    delayInput.gain.setValueAtTime(1.0, ctx.currentTime);
    const delayL = ctx.createDelay(1.5);
    const delayR = ctx.createDelay(1.5);
    delayL.delayTime.setValueAtTime(0.24, ctx.currentTime);
    delayR.delayTime.setValueAtTime(0.36, ctx.currentTime);

    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.setValueAtTime(3200, ctx.currentTime);

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.setValueAtTime(0.32, ctx.currentTime);
    fbR.gain.setValueAtTime(0.28, ctx.currentTime);

    const delayReturnL = ctx.createGain();
    const delayReturnR = ctx.createGain();
    delayReturnL.gain.setValueAtTime(0.46, ctx.currentTime);
    delayReturnR.gain.setValueAtTime(0.46, ctx.currentTime);

    delayInput.connect(delayFilter);
    delayFilter.connect(delayL);
    delayL.connect(fbL);
    fbL.connect(delayR);
    delayR.connect(fbR);
    fbR.connect(delayL);

    if (typeof ctx.createStereoPanner === 'function') {
      const panL = ctx.createStereoPanner();
      const panR = ctx.createStereoPanner();
      panL.pan.setValueAtTime(-0.68, ctx.currentTime);
      panR.pan.setValueAtTime(0.68, ctx.currentTime);
      delayL.connect(delayReturnL);
      delayReturnL.connect(panL);
      panL.connect(busInput);
      delayR.connect(delayReturnR);
      delayReturnR.connect(panR);
      panR.connect(busInput);
    } else {
      delayL.connect(delayReturnL);
      delayReturnL.connect(busInput);
      delayR.connect(delayReturnR);
      delayReturnR.connect(busInput);
    }

    this.busInput = busInput;
    this.reverbInput = reverbInput;
    this.delayInput = delayInput;
    this.analyser = analyser;
    this.freqBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
  }

  public isPlaying(ctx: AudioContext | null): boolean {
    if (!this.activeClip || !ctx) return false;
    return ctx.currentTime < this.activeClip.startTime + this.activeClip.duration;
  }

  public getProgress(ctx: AudioContext | null): number {
    if (!this.activeClip || !ctx) return 0;
    const elapsed = ctx.currentTime - this.activeClip.startTime;
    return Math.max(0, Math.min(1, elapsed / this.activeClip.duration));
  }

  public getVisualizerData(
    barCount: number,
    timeSec: number,
    ctx: AudioContext | null,
    muted: boolean,
  ): VisualizerData {
    if (this.smoothBars.length !== barCount) {
      this.smoothBars = new Array<number>(barCount).fill(0.08);
      this.peakCaps = new Array<number>(barCount).fill(0.1);
    }

    const playing = this.isPlaying(ctx);
    if (playing && !muted && this.analyser && this.freqBins) {
      this.analyser.getByteFrequencyData(this.freqBins);
      const binCount = this.freqBins.length;
      const minBin = 1;
      const maxBin = Math.min(binCount - 1, 96);

      for (let i = 0; i < barCount; i++) {
        const ratio0 = i / barCount;
        const ratio1 = (i + 1) / barCount;
        const lo = Math.floor(minBin * Math.pow(maxBin / minBin, ratio0));
        const hi = Math.max(lo + 1, Math.floor(minBin * Math.pow(maxBin / minBin, ratio1)));

        let sum = 0;
        let peak = 0;
        for (let b = lo; b < hi && b < binCount; b++) {
          const v = this.freqBins[b] / 255;
          sum += v;
          if (v > peak) peak = v;
        }
        const avg = sum / Math.max(1, hi - lo);
        const target = Math.min(1, Math.max(0.06, avg * 0.55 + peak * 0.62));

        const prev = this.smoothBars[i];
        const next = target > prev ? prev + (target - prev) * 0.65 : prev + (target - prev) * 0.24;
        this.smoothBars[i] = next;

        if (next >= this.peakCaps[i]) {
          this.peakCaps[i] = next;
        } else {
          this.peakCaps[i] = Math.max(next, this.peakCaps[i] - 0.018);
        }
      }
    } else {
      for (let i = 0; i < barCount; i++) {
        const idle = 0.08 + 0.045 * Math.sin(timeSec * 3.2 + i * 0.55);
        this.smoothBars[i] = this.smoothBars[i] * 0.86 + idle * 0.14;
        this.peakCaps[i] = Math.max(this.smoothBars[i], this.peakCaps[i] - 0.016);
      }
    }

    return {
      bars: this.smoothBars,
      peaks: this.peakCaps,
    };
  }

  public stop(ctx: AudioContext | null): void {
    const clip = this.activeClip;
    if (!clip) return;
    this.activeClip = null;

    for (const timer of clip.timers) {
      window.clearTimeout(timer);
    }

    const fadeMs = 28;
    if (ctx) {
      const now = ctx.currentTime;
      for (const g of [clip.clipGain, clip.reverbSend, clip.delaySend]) {
        try {
          g.gain.cancelScheduledValues(now);
          g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
          g.gain.linearRampToValueAtTime(0.0001, now + fadeMs / 1000);
        } catch {
          // Ignore disconnected nodes
        }
      }
    }

    window.setTimeout(() => {
      for (const src of clip.sources) {
        try {
          src.stop();
        } catch {
          // Ignore already stopped
        }
      }
      for (const node of clip.nodes) {
        try {
          node.disconnect();
        } catch {
          // Ignore already disconnected
        }
      }
    }, fadeMs + 14);
  }

  public play(
    clipId: AudioClipId,
    ctx: AudioContext,
    destination: AudioNode,
    onEnded: () => void,
  ): void {
    this.stop(ctx);
    this.ensureRack(ctx, destination);

    const now = ctx.currentTime + 0.04;
    const sources: Array<{ stop: (when?: number) => void }> = [];
    const nodes: AudioNode[] = [];
    const timers: number[] = [];

    const clipGain = ctx.createGain();
    clipGain.gain.setValueAtTime(0.0001, now);
    clipGain.gain.linearRampToValueAtTime(1.0, now + 0.015);
    clipGain.connect(this.busInput!);

    const reverbSend = ctx.createGain();
    reverbSend.gain.setValueAtTime(1.0, now);
    reverbSend.connect(this.reverbInput!);

    const delaySend = ctx.createGain();
    delaySend.gain.setValueAtTime(1.0, now);
    delaySend.connect(this.delayInput!);

    nodes.push(clipGain, reverbSend, delaySend);

    const routeVoice = (voiceOut: AudioNode, opts: VoiceSendOpts = {}): void => {
      const target = opts.destination ?? clipGain;
      let tail: AudioNode = voiceOut;

      if (opts.pan !== undefined && opts.pan !== 0 && typeof ctx.createStereoPanner === 'function') {
        const panner = ctx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, opts.pan)), now);
        voiceOut.connect(panner);
        nodes.push(panner);
        tail = panner;
      }

      tail.connect(target);

      if (opts.reverb && opts.reverb > 0) {
        const rGain = ctx.createGain();
        rGain.gain.setValueAtTime(opts.reverb, now);
        tail.connect(rGain);
        rGain.connect(reverbSend);
        nodes.push(rGain);
      }

      if (opts.delay && opts.delay > 0) {
        const dGain = ctx.createGain();
        dGain.gain.setValueAtTime(opts.delay, now);
        tail.connect(dGain);
        dGain.connect(delaySend);
        nodes.push(dGain);
      }
    };

    // ==================== STUDIO INSTRUMENT BUILDERS ====================

    const playFmVoice = (params: {
      freq: number;
      start: number;
      dur: number;
      vol: number;
      carrierType?: OscillatorType;
      modType?: OscillatorType;
      modRatio: number;
      modIndex: number;
      modDecay?: number;
      attack?: number;
      cutoff?: number;
      cutoffPeak?: number;
      pitchSlideFrom?: number;
      pitchSlideSec?: number;
      vibratoHz?: number;
      vibratoCents?: number;
      pan?: number;
      reverb?: number;
      delay?: number;
      destination?: AudioNode;
    }) => {
      const t0 = now + params.start;
      const tEnd = t0 + params.dur;
      const carrier = ctx.createOscillator();
      const mod = ctx.createOscillator();
      const modGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      carrier.type = params.carrierType ?? 'sine';
      mod.type = params.modType ?? 'sine';

      const baseFreq = params.freq;
      if (params.pitchSlideFrom !== undefined) {
        carrier.frequency.setValueAtTime(params.pitchSlideFrom, t0);
        carrier.frequency.exponentialRampToValueAtTime(
          baseFreq,
          t0 + (params.pitchSlideSec ?? 0.05),
        );
      } else {
        carrier.frequency.setValueAtTime(baseFreq, t0);
      }

      mod.frequency.setValueAtTime(baseFreq * params.modRatio, t0);
      const peakMod = baseFreq * params.modIndex;
      modGain.gain.setValueAtTime(Math.max(0.01, peakMod), t0);
      modGain.gain.exponentialRampToValueAtTime(
        Math.max(0.01, peakMod * 0.08),
        t0 + (params.modDecay ?? Math.min(0.25, params.dur * 0.7)),
      );

      if (params.vibratoHz && params.vibratoCents) {
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(params.vibratoHz, t0);
        lfoGain.gain.setValueAtTime(params.vibratoCents, t0);
        lfo.connect(lfoGain);
        lfoGain.connect(carrier.detune);
        lfo.start(t0);
        lfo.stop(tEnd + 0.06);
        sources.push(lfo);
        nodes.push(lfo, lfoGain);
      }

      filter.type = 'lowpass';
      const cutBase = params.cutoff ?? 4200;
      const cutPeak = params.cutoffPeak ?? cutBase;
      filter.frequency.setValueAtTime(cutPeak, t0);
      if (cutPeak !== cutBase) {
        filter.frequency.exponentialRampToValueAtTime(
          Math.max(120, cutBase),
          t0 + Math.min(0.28, params.dur * 0.65),
        );
      }

      const atk = params.attack ?? 0.008;
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(params.vol, t0 + Math.min(atk, params.dur * 0.35));
      env.gain.exponentialRampToValueAtTime(0.0008, tEnd);

      mod.connect(modGain);
      modGain.connect(carrier.frequency);
      carrier.connect(filter);
      filter.connect(env);
      routeVoice(env, params);

      carrier.start(t0);
      mod.start(t0);
      carrier.stop(tEnd + 0.05);
      mod.stop(tEnd + 0.05);
      sources.push(carrier, mod);
      nodes.push(carrier, mod, modGain, filter, env);
    };

    const playSupersaw = (params: {
      freq: number;
      start: number;
      dur: number;
      vol: number;
      wave?: OscillatorType;
      detuneCents?: number;
      attack?: number;
      release?: number;
      cutoffStart?: number;
      cutoffPeak?: number;
      cutoffEnd?: number;
      q?: number;
      pan?: number;
      reverb?: number;
      delay?: number;
      destination?: AudioNode;
    }) => {
      const t0 = now + params.start;
      const rel = params.release ?? 0.08;
      const tEnd = t0 + params.dur + rel;
      const spread = params.detuneCents ?? 14;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.setValueAtTime(params.q ?? 2.0, t0);
      const cStart = params.cutoffStart ?? 1400;
      const cPeak = params.cutoffPeak ?? 4800;
      const cEnd = params.cutoffEnd ?? 1800;
      filter.frequency.setValueAtTime(cStart, t0);
      filter.frequency.exponentialRampToValueAtTime(cPeak, t0 + Math.min(0.14, params.dur * 0.35));
      filter.frequency.exponentialRampToValueAtTime(Math.max(150, cEnd), tEnd);

      const env = ctx.createGain();
      const atk = params.attack ?? 0.015;
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(params.vol, t0 + Math.min(atk, params.dur * 0.45));
      env.gain.setValueAtTime(params.vol * 0.85, Math.max(t0 + atk, t0 + params.dur - 0.03));
      env.gain.exponentialRampToValueAtTime(0.0008, tEnd);

      const detunes = [-spread, 0, spread];
      const pans = [-0.48, 0, 0.48];

      detunes.forEach((dt, idx) => {
        const osc = ctx.createOscillator();
        osc.type = params.wave ?? 'sawtooth';
        osc.frequency.setValueAtTime(params.freq, t0);
        osc.detune.setValueAtTime(dt, t0);

        if (typeof ctx.createStereoPanner === 'function') {
          const p = ctx.createStereoPanner();
          p.pan.setValueAtTime(Math.max(-1, Math.min(1, pans[idx] + (params.pan ?? 0) * 0.5)), t0);
          osc.connect(p);
          p.connect(filter);
          nodes.push(p);
        } else {
          osc.connect(filter);
        }
        osc.start(t0);
        osc.stop(tEnd + 0.04);
        sources.push(osc);
        nodes.push(osc);
      });

      filter.connect(env);
      routeVoice(env, { reverb: params.reverb, delay: params.delay, destination: params.destination });
      nodes.push(filter, env);
    };

    const playChorusGuitar = (params: {
      freq: number;
      start: number;
      dur: number;
      vol: number;
      chorusHz?: number;
      chorusDepth?: number;
      cutoff?: number;
      pan?: number;
      reverb?: number;
      delay?: number;
    }) => {
      const t0 = now + params.start;
      const tEnd = t0 + params.dur;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(params.cutoff ?? 3400, t0);
      filter.frequency.exponentialRampToValueAtTime(980, tEnd);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t0);
      env.gain.linearRampToValueAtTime(params.vol, t0 + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0008, tEnd);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.setValueAtTime(params.chorusHz ?? 2.8, t0);
      lfoGain.gain.setValueAtTime(params.chorusDepth ?? 16, t0);
      lfo.connect(lfoGain);
      lfo.start(t0);
      lfo.stop(tEnd + 0.04);
      sources.push(lfo);
      nodes.push(lfo, lfoGain);

      [-9, 9].forEach((dt, idx) => {
        const osc = ctx.createOscillator();
        osc.type = idx === 0 ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(params.freq, t0);
        osc.detune.setValueAtTime(dt, t0);
        if (idx === 1) lfoGain.connect(osc.detune);
        const g = ctx.createGain();
        g.gain.setValueAtTime(idx === 0 ? 0.72 : 0.34, t0);
        osc.connect(g);
        g.connect(filter);
        osc.start(t0);
        osc.stop(tEnd + 0.04);
        sources.push(osc);
        nodes.push(osc, g);
      });

      filter.connect(env);
      routeVoice(env, {
        pan: params.pan ?? 0,
        reverb: params.reverb ?? 0.48,
        delay: params.delay ?? 0.22,
      });
      nodes.push(filter, env);
    };

    const playKick = (start: number, vol = 0.42, punchHz = 155, tailSec = 0.24) => {
      const t0 = now + start;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(punchHz, t0);
      osc.frequency.exponentialRampToValueAtTime(48, t0 + 0.065);
      osc.frequency.exponentialRampToValueAtTime(34, t0 + tailSec);

      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + tailSec);

      const click = ctx.createOscillator();
      const cGain = ctx.createGain();
      click.type = 'triangle';
      click.frequency.setValueAtTime(1600, t0);
      click.frequency.exponentialRampToValueAtTime(220, t0 + 0.018);
      cGain.gain.setValueAtTime(vol * 0.22, t0);
      cGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.02);

      osc.connect(gain);
      click.connect(cGain);
      cGain.connect(gain);
      routeVoice(gain);

      osc.start(t0);
      click.start(t0);
      osc.stop(t0 + tailSec + 0.02);
      click.stop(t0 + 0.025);
      sources.push(osc, click);
      nodes.push(osc, gain, click, cGain);
    };

    const play808Sub = (start: number, midi: number, dur: number, vol = 0.44, slideToMidi?: number) => {
      const t0 = now + start;
      const tEnd = t0 + dur;
      const osc = ctx.createOscillator();
      const shaper = ctx.createWaveShaper();
      const lp = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      const f0 = midiToFreq(midi);
      osc.frequency.setValueAtTime(f0 * 2.1, t0);
      osc.frequency.exponentialRampToValueAtTime(f0, t0 + 0.032);
      if (slideToMidi !== undefined) {
        osc.frequency.setValueAtTime(f0, t0 + dur * 0.55);
        osc.frequency.exponentialRampToValueAtTime(midiToFreq(slideToMidi), t0 + dur * 0.92);
      }

      shaper.curve = this.overdriveCurve;
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(280, t0);

      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.006);
      gain.gain.setValueAtTime(vol * 0.88, Math.max(t0 + 0.02, tEnd - 0.05));
      gain.gain.exponentialRampToValueAtTime(0.0008, tEnd);

      osc.connect(shaper);
      shaper.connect(lp);
      lp.connect(gain);
      routeVoice(gain);

      osc.start(t0);
      osc.stop(tEnd + 0.03);
      sources.push(osc);
      nodes.push(osc, shaper, lp, gain);
    };

    const playSnare = (start: number, vol = 0.28, reverb = 0.22, tight = false) => {
      const t0 = now + start;
      const dur = tight ? 0.11 : 0.22;

      const body = ctx.createOscillator();
      const bGain = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(215, t0);
      body.frequency.exponentialRampToValueAtTime(120, t0 + 0.075);
      bGain.gain.setValueAtTime(vol * 0.6, t0);
      bGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.1);
      body.connect(bGain);
      routeVoice(bGain, { reverb: reverb * 0.45 });

      const noise = ctx.createBufferSource();
      noise.buffer = this.whiteNoise;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(1250, t0);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3400, t0);
      bp.Q.setValueAtTime(0.75, t0);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(vol * 0.9, t0);
      nGain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);

      noise.connect(hp);
      hp.connect(bp);
      bp.connect(nGain);
      routeVoice(nGain, { reverb });

      body.start(t0);
      noise.start(t0);
      body.stop(t0 + 0.12);
      noise.stop(t0 + dur + 0.02);
      sources.push(body, noise);
      nodes.push(body, bGain, noise, hp, bp, nGain);
    };

    const playHat = (start: number, vol = 0.1, open = false, pan = 0.2, freqHz?: number) => {
      const t0 = now + start;
      const dur = open ? 0.2 : 0.042;
      const noise = ctx.createBufferSource();
      noise.buffer = this.whiteNoise;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(freqHz ?? (open ? 6600 : 8200), t0);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);

      noise.connect(hp);
      hp.connect(gain);
      routeVoice(gain, { pan, reverb: open ? 0.16 : 0.04 });

      noise.start(t0);
      noise.stop(t0 + dur + 0.02);
      sources.push(noise);
      nodes.push(noise, hp, gain);
    };

    const playClap = (start: number, vol = 0.26, reverb = 0.34, bigCrowd = false) => {
      const t0 = now + start;
      const offsets = bigCrowd ? [0, 0.009, 0.019, 0.031] : [0, 0.011, 0.022];
      offsets.forEach((offset, idx) => {
        const noise = ctx.createBufferSource();
        noise.buffer = this.whiteNoise;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(bigCrowd ? 1450 + idx * 140 : 1750, t0 + offset);
        bp.Q.setValueAtTime(1.0, t0 + offset);
        const gain = ctx.createGain();
        const isLast = idx === offsets.length - 1;
        const d = isLast ? (bigCrowd ? 0.22 : 0.15) : 0.028;
        gain.gain.setValueAtTime(vol * (isLast ? 0.95 : 0.62), t0 + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + offset + d);
        noise.connect(bp);
        bp.connect(gain);
        routeVoice(gain, { pan: idx % 2 === 0 ? -0.25 : 0.25, reverb });
        noise.start(t0 + offset);
        noise.stop(t0 + offset + d + 0.02);
        sources.push(noise);
        nodes.push(noise, bp, gain);
      });
    };

    const playCrash = (start: number, vol = 0.18, dur = 1.1) => {
      const t0 = now + start;
      const noise = ctx.createBufferSource();
      noise.buffer = this.whiteNoise;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(4200, t0);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      noise.connect(hp);
      hp.connect(gain);
      routeVoice(gain, { pan: -0.22, reverb: 0.45 });
      noise.start(t0);
      noise.stop(t0 + dur + 0.04);
      sources.push(noise);
      nodes.push(noise, hp, gain);
    };

    // ==================== 10 STUDIO 2010-2019 ARRANGEMENTS ====================

    let duration = 5.6;

    switch (clipId) {
      case 'stomp_clap_indie': {
        // 116 BPM Early-2010s Stomp-Clap Indie Folk — Floor-Tom Stomp + Barn Claps + Strummed Acoustic + Mandolin/Banjo Pluck
        duration = 5.6;
        const beat = 60 / 116; // ~0.517s
        const chords: number[][] = [
          [48, 55, 60, 64, 67], // C
          [48, 55, 60, 64, 67], // C
          [41, 48, 53, 57, 60], // F
          [43, 50, 55, 59, 62], // G
        ];

        for (let b = 0; b < 10; b++) {
          const t = b * beat;
          // Heavy wooden stage stomp on every beat, massive group handclap on 2 & 4
          playKick(t, b % 2 === 0 ? 0.5 : 0.34, 115, 0.24);
          if (b % 2 === 1) {
            playClap(t, 0.34, 0.45, true);
          }

          // Bright acoustic guitar down-up strum
          const chord = chords[Math.floor(b / 2.5) % chords.length];
          chord.forEach((m, idx) => {
            playFmVoice({
              freq: midiToFreq(m),
              start: t + idx * 0.011,
              dur: 0.42,
              vol: 0.082,
              carrierType: 'triangle',
              modRatio: 2.0,
              modIndex: 2.1,
              modDecay: 0.045,
              cutoff: 3800,
              pan: (idx - 2) * 0.18,
              reverb: 0.32,
            });
          });
          // Syncopated upbeat strum
          if (b % 2 === 1) {
            chord.slice(1).forEach((m, idx) => {
              playFmVoice({
                freq: midiToFreq(m),
                start: t + beat * 0.5 + idx * 0.009,
                dur: 0.24,
                vol: 0.06,
                carrierType: 'triangle',
                modRatio: 2.0,
                modIndex: 1.8,
                modDecay: 0.035,
                cutoff: 3500,
                pan: (idx - 1.5) * 0.2,
                reverb: 0.28,
              });
            });
          }
        }

        // Catchy plucky banjo / mandolin folk melody on top
        const folkLead: Array<[number, number, number]> = [
          [0, 76, 0.5], [0.5, 79, 0.5], [1, 76, 0.5], [1.5, 72, 0.5],
          [2, 74, 0.5], [2.5, 76, 0.5], [3, 72, 1.0],
          [4, 76, 0.5], [4.5, 79, 0.5], [5, 81, 0.75], [5.75, 79, 0.5],
          [6.5, 76, 0.5], [7, 74, 0.5], [7.5, 76, 0.5], [8, 79, 1.4],
        ];
        for (const [b, m, len] of folkLead) {
          playFmVoice({
            freq: midiToFreq(m),
            start: b * beat,
            dur: len * beat * 0.9,
            vol: 0.19,
            carrierType: 'triangle',
            modRatio: 3.0,
            modIndex: 2.4,
            modDecay: 0.04,
            cutoff: 4600,
            pan: 0.14,
            reverb: 0.34,
          });
        }
        break;
      }

      case 'marimba_smartphone_tone': {
        // Classic 2010s Smartphone Marimba Ringtone — crisp woody FM marimba through subtle speaker EQ + brief vibrate buzz
        duration = 5.4;
        const phoneHp = ctx.createBiquadFilter();
        phoneHp.type = 'highpass';
        phoneHp.frequency.setValueAtTime(340, now);
        const phonePeak = ctx.createBiquadFilter();
        phonePeak.type = 'peaking';
        phonePeak.frequency.setValueAtTime(2100, now);
        phonePeak.Q.setValueAtTime(1.2, now);
        phonePeak.gain.setValueAtTime(4.0, now);
        phoneHp.connect(phonePeak);
        routeVoice(phonePeak, { reverb: 0.16 });
        nodes.push(phoneHp, phonePeak);

        const step = 0.145;
        // Original bright bouncy smartphone marimba motif in F major, played twice
        const motif: Array<[number, number, number]> = [
          [0, 77, 1], [1, 81, 1], [2, 84, 1], [3, 81, 1],
          [4, 86, 1], [5, 84, 1], [6, 81, 1], [7, 79, 1],
          [8, 77, 1], [9, 81, 1], [10, 84, 1], [11, 88, 1],
          [12, 86, 1], [13, 84, 1], [14, 81, 2.2],
        ];
        const bassMarimba: Array<[number, number]> = [
          [0, 65], [4, 70], [8, 65], [12, 67], [14, 65],
        ];

        for (let rep = 0; rep < 2; rep++) {
          const offset = rep * 2.7;
          for (const [s, m, len] of motif) {
            playFmVoice({
              freq: midiToFreq(m),
              start: offset + s * step,
              dur: len * step * 1.1,
              vol: 0.27,
              carrierType: 'sine',
              modRatio: 4.0,
              modIndex: 1.5,
              modDecay: 0.038,
              cutoff: 5200,
              destination: phoneHp,
            });
          }
          for (const [s, m] of bassMarimba) {
            playFmVoice({
              freq: midiToFreq(m),
              start: offset + s * step,
              dur: 0.34,
              vol: 0.15,
              carrierType: 'sine',
              modRatio: 4.0,
              modIndex: 0.9,
              modDecay: 0.03,
              cutoff: 3200,
              destination: phoneHp,
            });
          }
          if (rep === 0) {
            // Subtle desk vibrate buzz between ring cycles
            const vib = ctx.createOscillator();
            const vGain = ctx.createGain();
            vib.type = 'sawtooth';
            vib.frequency.setValueAtTime(155, now + 2.32);
            vGain.gain.setValueAtTime(0.06, now + 2.32);
            vGain.gain.exponentialRampToValueAtTime(0.001, now + 2.6);
            vib.connect(vGain);
            routeVoice(vGain);
            vib.start(now + 2.32);
            vib.stop(now + 2.62);
            sources.push(vib);
            nodes.push(vib, vGain);
          }
        }
        break;
      }

      case 'app_notification_chime': {
        // 2010s Social App Ping & Tri-Tone Era Suite: Tri-Tone -> Vibrate -> Bubbly Pop Alerts -> Sent Swoosh -> Double-Tap Like -> Camera Snap
        duration = 5.4;

        // 1. Crisp 3-note ascending glass tri-tone (0.1s)
        [79, 83, 86].forEach((m, i) => {
          playFmVoice({
            freq: midiToFreq(m),
            start: 0.1 + i * 0.105,
            dur: 0.42,
            vol: 0.26,
            carrierType: 'sine',
            modRatio: 2.0,
            modIndex: 1.2,
            modDecay: 0.07,
            reverb: 0.4,
          });
        });

        // 2. Short haptic double-vibrate buzz (0.85s)
        [0.85, 1.05].forEach((st) => {
          const vib = ctx.createOscillator();
          const vg = ctx.createGain();
          vib.type = 'triangle';
          vib.frequency.setValueAtTime(135, now + st);
          vg.gain.setValueAtTime(0.11, now + st);
          vg.gain.exponentialRampToValueAtTime(0.001, now + st + 0.12);
          vib.connect(vg);
          routeVoice(vg);
          vib.start(now + st);
          vib.stop(now + st + 0.13);
          sources.push(vib);
          nodes.push(vib, vg);
        });

        // 3. Bubbly social chat pop-ping (1.5s & 2.15s)
        [1.5, 2.15].forEach((st, idx) => {
          const base = idx === 0 ? 74 : 76;
          playFmVoice({
            freq: midiToFreq(base + 7),
            start: st,
            dur: 0.22,
            vol: 0.28,
            carrierType: 'sine',
            modRatio: 3.0,
            modIndex: 0.7,
            pitchSlideFrom: midiToFreq(base),
            pitchSlideSec: 0.055,
            reverb: 0.32,
          });
        });

        // 4. Text-message sent airy rising swoosh + chime (2.9s)
        const swoosh = ctx.createBufferSource();
        swoosh.buffer = this.whiteNoise;
        const sBp = ctx.createBiquadFilter();
        sBp.type = 'bandpass';
        sBp.frequency.setValueAtTime(600, now + 2.88);
        sBp.frequency.exponentialRampToValueAtTime(3400, now + 3.06);
        sBp.Q.setValueAtTime(2.2, now + 2.88);
        const sGain = ctx.createGain();
        sGain.gain.setValueAtTime(0.001, now + 2.88);
        sGain.gain.linearRampToValueAtTime(0.18, now + 2.96);
        sGain.gain.exponentialRampToValueAtTime(0.001, now + 3.12);
        swoosh.connect(sBp);
        sBp.connect(sGain);
        routeVoice(sGain, { reverb: 0.25 });
        swoosh.start(now + 2.88);
        swoosh.stop(now + 3.15);
        sources.push(swoosh);
        nodes.push(swoosh, sBp, sGain);

        playFmVoice({
          freq: midiToFreq(88),
          start: 3.0,
          dur: 0.24,
          vol: 0.2,
          carrierType: 'sine',
          modRatio: 2,
          modIndex: 0.6,
          reverb: 0.35,
        });

        // 5. Crisp 2-note glossy social app ding (3.65s)
        [81, 88].forEach((m, i) => {
          playFmVoice({
            freq: midiToFreq(m),
            start: 3.65 + i * 0.085,
            dur: 0.38,
            vol: 0.25,
            carrierType: 'sine',
            modRatio: 3.5,
            modIndex: 1.5,
            modDecay: 0.06,
            reverb: 0.45,
          });
        });

        // 6. Smartphone camera shutter click-snap (4.55s)
        playSnare(4.55, 0.16, 0.08, true);
        playHat(4.61, 0.14, false, 0, 5200);
        break;
      }

      case 'trap_hi_hat_loop': {
        // 140 BPM Half-Time 2010s Trap — Booming Pitch-Sliding 808 Sub + Rolling 32nd Hi-Hats + Dark Bell Synth
        duration = 5.6;
        const sixteenth = 60 / 140 / 4; // ~0.1071s

        // Deep 808 bassline with signature late-2010s octave slides (C minor)
        play808Sub(0 * sixteenth, 36, 7 * sixteenth, 0.48);
        play808Sub(10 * sixteenth, 36, 5.5 * sixteenth, 0.46, 48);
        play808Sub(16 * sixteenth, 39, 7 * sixteenth, 0.48);
        play808Sub(26 * sixteenth, 34, 5.5 * sixteenth, 0.46, 41);
        play808Sub(32 * sixteenth, 36, 7 * sixteenth, 0.48);
        play808Sub(42 * sixteenth, 32, 8 * sixteenth, 0.48, 36);

        // Moody minor bell pluck melody
        const bellNotes: Array<[number, number, number]> = [
          [0, 72, 3], [4, 75, 3], [8, 74, 3], [12, 70, 3],
          [16, 72, 3], [20, 79, 3], [24, 75, 4], [28, 74, 3],
          [32, 72, 3], [36, 75, 3], [40, 79, 4], [44, 74, 4],
        ];
        for (const [s, m, len] of bellNotes) {
          playFmVoice({
            freq: midiToFreq(m),
            start: s * sixteenth,
            dur: len * sixteenth * 1.1,
            vol: 0.17,
            carrierType: 'sine',
            modRatio: 3.5,
            modIndex: 1.6,
            modDecay: 0.12,
            cutoff: 3600,
            pan: s % 8 === 0 ? -0.18 : 0.18,
            reverb: 0.48,
            delay: 0.26,
          });
        }

        // Half-time kick/clap + iconic skittering trap hi-hat rolls!
        for (let s = 0; s < 48; s++) {
          const t = s * sixteenth;
          const m16 = s % 16;
          if (m16 === 0 || m16 === 10) {
            playKick(t, 0.36, 145, 0.14);
          }
          if (m16 === 8) {
            playClap(t, 0.28, 0.28);
            playSnare(t, 0.22, 0.16, true);
          }
          // Steady 8th hats with 32nd-note triplet/roll bursts on steps 6-7 and 13-15
          if (s % 2 === 0) {
            playHat(t, 0.1, false, m16 % 4 === 0 ? -0.15 : 0.22, 8600);
          }
          if (m16 === 6 || m16 === 7) {
            playHat(t + sixteenth * 0.5, 0.085, false, 0.28, 9200);
          }
          if (m16 === 13 || m16 === 14 || m16 === 15) {
            playHat(t, 0.095, false, -0.22, 9600);
            playHat(t + sixteenth * 0.33, 0.08, false, 0.1, 8800);
            playHat(t + sixteenth * 0.66, 0.085, false, 0.3, 7600);
          }
        }
        break;
      }

      case 'battle_royale_lobby': {
        // 122 BPM Late-2010s Battle Royale Lobby Drop Synth — Heroic Arpeggiated Synth + Punchy Electro Drums + Soaring Chords
        duration = 5.6;
        const sixteenth = 60 / 122 / 4; // ~0.123s

        // Wide heroic supersaw chord pads (Am -> F -> C -> G)
        const pads: Array<[number, number[]]> = [
          [0, [57, 60, 64]],
          [11, [53, 57, 60]],
          [22, [60, 64, 67]],
          [33, [55, 59, 62]],
        ];
        for (const [s, chord] of pads) {
          chord.forEach((m, idx) => {
            playSupersaw({
              freq: midiToFreq(m),
              start: s * sixteenth,
              dur: 10.5 * sixteenth,
              vol: 0.085,
              detuneCents: 14,
              attack: 0.04,
              cutoffStart: 1200,
              cutoffPeak: 3800,
              cutoffEnd: 2000,
              pan: (idx - 1) * 0.32,
              reverb: 0.44,
            });
          });
        }

        // Driving 16th-note lobby synth arpeggio
        const arpSeq = [69, 72, 76, 81, 76, 72, 69, 72, 76, 79, 81, 65, 69, 72, 77, 72, 69, 65, 69, 72, 76, 77, 72, 76, 79, 84, 79, 76, 72, 76, 79, 83, 84, 71, 74, 79, 83, 79, 74, 71, 74, 79, 83, 86];
        arpSeq.forEach((m, s) => {
          playFmVoice({
            freq: midiToFreq(m),
            start: s * sixteenth,
            dur: sixteenth * 0.9,
            vol: 0.16,
            carrierType: 'sawtooth',
            modRatio: 2.0,
            modIndex: 1.1,
            modDecay: 0.05,
            cutoff: 4400,
            pan: s % 2 === 0 ? -0.28 : 0.28,
            reverb: 0.34,
            delay: 0.24,
          });
        });

        // Punchy lobby pulse bass + crisp electronic drums
        const bassRoots = [45, 41, 48, 43];
        for (let s = 0; s < 44; s++) {
          const t = s * sixteenth;
          const root = bassRoots[Math.floor(s / 11) % bassRoots.length];
          if (s % 2 === 0) {
            playFmVoice({
              freq: midiToFreq(root),
              start: t,
              dur: sixteenth * 1.5,
              vol: 0.22,
              carrierType: 'sawtooth',
              modRatio: 1,
              modIndex: 0.5,
              cutoff: 950,
            });
          }
          if (s % 4 === 0) playKick(t, 0.38, 150, 0.18);
          if (s % 8 === 4) {
            playSnare(t, 0.26, 0.28, true);
            playClap(t, 0.18, 0.24);
          }
          if (s % 2 === 1) playHat(t, 0.08, s % 8 === 7, 0.22);
        }
        break;
      }

      case 'bedroom_pop_chorus': {
        // 94 BPM Late-2010s Bedroom Pop — Lush Warbly Chorus Electric Guitar Chords + Dusty Lo-Fi Groove
        duration = 5.6;
        const beat = 60 / 94; // ~0.638s

        // Dreamy jazz-pop maj7 chords (Cmaj7 -> Am7 -> Fmaj7 -> G6)
        const chords: Array<[number, number[], number]> = [
          [0, [55, 60, 64, 71], 2.0],
          [2, [57, 60, 64, 67], 2.0],
          [4, [53, 57, 60, 64], 2.0],
          [6, [55, 59, 62, 64], 2.5],
        ];

        for (const [b, notes, len] of chords) {
          notes.forEach((m, idx) => {
            playChorusGuitar({
              freq: midiToFreq(m),
              start: b * beat + idx * 0.028,
              dur: len * beat * 0.95,
              vol: 0.135,
              chorusHz: 3.1,
              chorusDepth: 20,
              cutoff: 2900,
              pan: (idx - 1.5) * 0.24,
              reverb: 0.56,
              delay: 0.26,
            });
          });
        }

        // Lazy dreamy guitar hook
        const hook: Array<[number, number, number]> = [
          [0.5, 76, 0.7], [1.25, 79, 0.7], [2.5, 76, 0.7], [3.25, 72, 0.8],
          [4.5, 74, 0.7], [5.25, 76, 0.8], [6.5, 74, 0.8], [7.25, 72, 1.3],
        ];
        for (const [b, m, len] of hook) {
          playChorusGuitar({
            freq: midiToFreq(m),
            start: b * beat,
            dur: len * beat,
            vol: 0.17,
            chorusHz: 3.8,
            chorusDepth: 24,
            cutoff: 3200,
            pan: 0.16,
            reverb: 0.6,
            delay: 0.3,
          });
        }

        // Warm soft bass + relaxed dusty lo-fi drums
        const bass = [48, 45, 41, 43];
        for (let b = 0; b < 8; b++) {
          const t = b * beat;
          if (b % 2 === 0) {
            playFmVoice({
              freq: midiToFreq(bass[Math.floor(b / 2)]),
              start: t,
              dur: beat * 1.8,
              vol: 0.24,
              carrierType: 'sine',
              modRatio: 1,
              modIndex: 0.25,
              cutoff: 680,
            });
          }
          if (b % 2 === 0) playKick(t, 0.3, 110, 0.2);
          if (b % 2 === 1) playSnare(t, 0.18, 0.32, true);
          playHat(t, 0.055, false, -0.2, 6200);
          playHat(t + beat * 0.5, 0.045, false, 0.2, 6200);
        }
        break;
      }

      case 'sandbox_block_chime': {
        // Serene 2010s Block-Building Sandbox Ambient Piano & Soft Wooden Marimba Chimes
        duration = 5.6;

        // Gentle reverb-drenched acoustic piano chords & minimalist melody in D major
        const pianoEvents: Array<[number, number, number, number]> = [
          [0.05, 50, 2.2, 0.16],
          [0.08, 57, 2.1, 0.14],
          [0.12, 66, 2.0, 0.18],
          [0.85, 69, 1.8, 0.2],
          [1.65, 73, 1.9, 0.19],
          [2.45, 47, 2.2, 0.16],
          [2.49, 54, 2.1, 0.14],
          [2.54, 62, 2.0, 0.18],
          [3.2, 66, 1.8, 0.2],
          [3.95, 69, 1.6, 0.18],
          [4.55, 50, 1.2, 0.15],
          [4.6, 62, 1.1, 0.17],
          [4.65, 66, 1.1, 0.17],
        ];
        for (const [st, m, dur, vol] of pianoEvents) {
          playFmVoice({
            freq: midiToFreq(m),
            start: st,
            dur,
            vol,
            carrierType: 'sine',
            modRatio: 2.0,
            modIndex: 0.9,
            modDecay: 0.22,
            attack: 0.025,
            cutoff: 2400,
            pan: ((m % 5) - 2) * 0.12,
            reverb: 0.78,
            delay: 0.22,
          });
        }

        // Subtle warm wooden block-place & xp-orb shimmer chimes
        const woodChimes: Array<[number, number]> = [
          [0.45, 74], [1.25, 78], [2.1, 81], [2.9, 78], [3.65, 74], [4.35, 81],
        ];
        for (const [st, m] of woodChimes) {
          playFmVoice({
            freq: midiToFreq(m),
            start: st,
            dur: 0.45,
            vol: 0.11,
            carrierType: 'sine',
            modRatio: 4.0,
            modIndex: 1.3,
            modDecay: 0.04,
            cutoff: 3400,
            pan: st % 2 < 1 ? -0.22 : 0.22,
            reverb: 0.65,
          });
        }
        break;
      }

      case 'edm_festival_drop': {
        // 128 BPM 2010s Big-Room EDM Festival Anthem — Accelerating Snare Buildup & Riser -> Massive Supersaw Drop!
        duration = 5.6;
        const beat = 60 / 128; // 0.46875s

        // 0.0s - 2.2s: Accelerating festival snare buildup + rising synth & white noise sweep
        const buildTimes = [
          0.0, 0.47, 0.94, 1.17, 1.41, 1.52, 1.64, 1.76, 1.88, 1.94, 2.0, 2.06, 2.12, 2.18,
        ];
        buildTimes.forEach((st, idx) => {
          playSnare(st, 0.16 + idx * 0.012, 0.22, true);
        });

        // Pitch-rising hype siren & filtered noise riser
        const riser = ctx.createOscillator();
        const rGain = ctx.createGain();
        riser.type = 'sawtooth';
        riser.frequency.setValueAtTime(220, now);
        riser.frequency.exponentialRampToValueAtTime(1320, now + 2.22);
        rGain.gain.setValueAtTime(0.02, now);
        rGain.gain.linearRampToValueAtTime(0.16, now + 2.18);
        rGain.gain.exponentialRampToValueAtTime(0.001, now + 2.28);
        riser.connect(rGain);
        routeVoice(rGain, { reverb: 0.4 });
        riser.start(now);
        riser.stop(now + 2.3);
        sources.push(riser);
        nodes.push(riser, rGain);

        const nRiser = ctx.createBufferSource();
        nRiser.buffer = this.whiteNoise;
        const nHp = ctx.createBiquadFilter();
        nHp.type = 'bandpass';
        nHp.frequency.setValueAtTime(500, now);
        nHp.frequency.exponentialRampToValueAtTime(6500, now + 2.22);
        nHp.Q.setValueAtTime(1.6, now);
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.01, now);
        nGain.gain.linearRampToValueAtTime(0.2, now + 2.2);
        nGain.gain.exponentialRampToValueAtTime(0.001, now + 2.3);
        nRiser.connect(nHp);
        nHp.connect(nGain);
        routeVoice(nGain, { reverb: 0.35 });
        nRiser.start(now);
        nRiser.stop(now + 2.32);
        sources.push(nRiser);
        nodes.push(nRiser, nHp, nGain);

        // 2.34s - 5.5s: MASSIVE BIG-ROOM FESTIVAL DROP!
        const dropStart = 5 * beat; // 2.34s
        playCrash(dropStart, 0.26, 1.3);

        // Four-on-the-floor festival kicks + crisp off-beat hats & claps
        for (let b = 0; b < 7; b++) {
          const t = dropStart + b * beat;
          playKick(t, 0.5, 165, 0.26);
          if (b % 2 === 1) playClap(t, 0.28, 0.34, true);
          playHat(t + beat * 0.5, 0.11, true, 0.24);
        }

        // Euphoric pumping supersaw festival chords & lead melody (F -> G -> Am -> C)
        const dropLead: Array<[number, number, number]> = [
          [0, 76, 0.75], [0.75, 79, 0.75], [1.5, 81, 0.5], [2.0, 79, 0.75],
          [2.75, 76, 0.75], [3.5, 74, 0.5], [4.0, 76, 0.75], [4.75, 79, 0.75],
          [5.5, 84, 1.3],
        ];
        for (const [b, m, len] of dropLead) {
          playSupersaw({
            freq: midiToFreq(m),
            start: dropStart + b * beat,
            dur: len * beat * 0.9,
            vol: 0.17,
            detuneCents: 18,
            attack: 0.01,
            cutoffStart: 2200,
            cutoffPeak: 6400,
            cutoffEnd: 3200,
            reverb: 0.42,
            delay: 0.22,
          });
        }
        const dropChords: Array<[number, number[]]> = [
          [0, [53, 57, 60]],
          [2, [55, 59, 62]],
          [4, [57, 60, 64]],
          [6, [60, 64, 67]],
        ];
        for (const [b, chord] of dropChords) {
          chord.forEach((m) => {
            playSupersaw({
              freq: midiToFreq(m),
              start: dropStart + b * beat + 0.06,
              dur: 1.85 * beat,
              vol: 0.09,
              detuneCents: 16,
              attack: 0.08, // Pumping sidechain feel
              cutoffStart: 1400,
              cutoffPeak: 4200,
              cutoffEnd: 1800,
              reverb: 0.36,
            });
          });
        }
        break;
      }

      case 'tropical_house_pluck': {
        // 105 BPM Mid-2010s Tropical House — Bouncy Sunlit Marimba Plucks + Airy Pan-Flute Synth + Crisp Finger Snaps
        duration = 5.6;
        const sixteenth = 60 / 105 / 4; // ~0.1428s

        // Syncopated sunlit marimba/kalimba melody (G major)
        const plucks: Array<[number, number, number]> = [
          [0, 74, 2], [3, 79, 2], [6, 78, 2], [8, 74, 2], [11, 71, 2], [14, 74, 2],
          [16, 76, 2], [19, 79, 2], [22, 81, 2], [24, 79, 2], [27, 78, 2], [30, 74, 2],
          [32, 79, 2.5], [35, 81, 2.5],
        ];
        for (const [s, m, len] of plucks) {
          playFmVoice({
            freq: midiToFreq(m),
            start: s * sixteenth,
            dur: len * sixteenth * 1.15,
            vol: 0.25,
            carrierType: 'sine',
            modRatio: 4.0,
            modIndex: 1.8,
            modDecay: 0.04,
            cutoff: 4600,
            pan: s % 4 === 0 ? -0.18 : 0.18,
            reverb: 0.42,
            delay: 0.26,
          });
        }

        // Breezy pan-flute synth pad accent
        const fluteNotes: Array<[number, number, number]> = [
          [8, 83, 4], [24, 86, 4], [32, 83, 5],
        ];
        for (const [s, m, len] of fluteNotes) {
          playFmVoice({
            freq: midiToFreq(m),
            start: s * sixteenth,
            dur: len * sixteenth,
            vol: 0.12,
            carrierType: 'triangle',
            modRatio: 2.0,
            modIndex: 0.35,
            attack: 0.06,
            vibratoHz: 5.5,
            vibratoCents: 14,
            cutoff: 2800,
            pan: 0.24,
            reverb: 0.56,
            delay: 0.24,
          });
        }

        // Warm bouncy bass + relaxed four-on-the-floor kick & crisp snaps
        const bassSeq: Array<[number, number]> = [
          [0, 43], [6, 43], [8, 40], [14, 40], [16, 48], [22, 48], [24, 50], [30, 50], [32, 43],
        ];
        for (const [s, m] of bassSeq) {
          playFmVoice({
            freq: midiToFreq(m),
            start: s * sixteenth,
            dur: 0.36,
            vol: 0.25,
            carrierType: 'sine',
            modRatio: 1,
            modIndex: 0.4,
            cutoff: 720,
          });
        }
        for (let s = 0; s < 38; s++) {
          const t = s * sixteenth;
          if (s % 4 === 0) playKick(t, 0.36, 128, 0.2);
          if (s % 8 === 4) playClap(t, 0.24, 0.38);
          if (s % 4 === 2) playHat(t, 0.075, false, 0.24, 7200);
        }
        break;
      }

      case 'dubstep_wobble_bass': {
        // 140 BPM Half-Time Early-2010s Dubstep — Dramatic Drop into LFO-Modulated Growl Wobble Bass!
        duration = 5.6;
        const beat = 60 / 140; // ~0.4285s

        // Quick 2-beat tension intro (0.0s - 0.86s)
        playSupersaw({
          freq: midiToFreq(64),
          start: 0.02,
          dur: 0.65,
          vol: 0.14,
          detuneCents: 18,
          cutoffStart: 900,
          cutoffPeak: 3800,
          cutoffEnd: 600,
          reverb: 0.4,
        });
        playSnare(0.62, 0.22, 0.24, true);
        playSnare(0.76, 0.3, 0.32, false);

        // 0.86s - 5.5s: HEAVY LFO WOBBLE BASS DROP (E minor)
        const dropStart = 2 * beat;
        playCrash(dropStart, 0.24, 1.1);

        const playWobbleSegment = (
          startSec: number,
          durSec: number,
          midi: number,
          lfoHz: number,
          vol = 0.34,
        ) => {
          const t0 = now + startSec;
          const tEnd = t0 + durSec;

          const oscSaw = ctx.createOscillator();
          const oscSub = ctx.createOscillator();
          const shaper = ctx.createWaveShaper();
          const filter = ctx.createBiquadFilter();
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          const env = ctx.createGain();

          const baseFreq = midiToFreq(midi);
          oscSaw.type = 'sawtooth';
          oscSaw.frequency.setValueAtTime(baseFreq, t0);
          oscSub.type = 'square';
          oscSub.frequency.setValueAtTime(baseFreq * 0.5, t0);

          shaper.curve = this.growlCurve;
          shaper.oversample = '2x';

          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(720, t0);
          filter.Q.setValueAtTime(6.8, t0);

          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(lfoHz, t0);
          lfoGain.gain.setValueAtTime(620, t0);
          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);

          env.gain.setValueAtTime(0.001, t0);
          env.gain.linearRampToValueAtTime(vol, t0 + 0.015);
          env.gain.setValueAtTime(vol, Math.max(t0 + 0.02, tEnd - 0.03));
          env.gain.exponentialRampToValueAtTime(0.001, tEnd);

          const subMix = ctx.createGain();
          subMix.gain.setValueAtTime(0.55, t0);

          oscSaw.connect(shaper);
          oscSub.connect(subMix);
          subMix.connect(shaper);
          shaper.connect(filter);
          filter.connect(env);
          routeVoice(env, { reverb: 0.14 });

          oscSaw.start(t0);
          oscSub.start(t0);
          lfo.start(t0);
          oscSaw.stop(tEnd + 0.04);
          oscSub.stop(tEnd + 0.04);
          lfo.stop(tEnd + 0.04);

          sources.push(oscSaw, oscSub, lfo);
          nodes.push(oscSaw, oscSub, subMix, shaper, filter, lfo, lfoGain, env);
        };

        // Classic changing wobble rates: slow 1/2-note wubs -> fast 1/8-note wubs -> aggressive triplet growl!
        playWobbleSegment(dropStart, beat * 2.0, 40, 2.33, 0.34);
        playWobbleSegment(dropStart + beat * 2.0, beat * 1.5, 43, 4.66, 0.34);
        playWobbleSegment(dropStart + beat * 3.5, beat * 0.5, 45, 7.0, 0.32);
        playWobbleSegment(dropStart + beat * 4.0, beat * 2.0, 40, 4.66, 0.34);
        playWobbleSegment(dropStart + beat * 6.0, beat * 2.0, 38, 7.0, 0.35);
        playWobbleSegment(dropStart + beat * 8.0, beat * 2.5, 40, 3.5, 0.34);

        // Half-time dubstep drums (massive kick on 1, cavernous snare on 3)
        for (let b = 0; b < 11; b++) {
          const t = dropStart + b * beat;
          if (b % 4 === 0 || b % 4 === 3.5) {
            playKick(t, 0.52, 160, 0.24);
          }
          if (b % 4 === 2) {
            playSnare(t, 0.4, 0.42, false);
            playClap(t, 0.22, 0.32);
          }
          playHat(t + beat * 0.5, 0.09, b % 4 === 3, 0.22);
        }
        break;
      }
    }

    const active: ActiveRackClip = {
      id: clipId,
      startTime: now,
      duration,
      clipGain,
      reverbSend,
      delaySend,
      sources,
      nodes,
      timers,
    };
    this.activeClip = active;

    const endTimer = window.setTimeout(() => {
      if (this.activeClip === active) {
        this.activeClip = null;
        onEnded();
      }
      window.setTimeout(() => {
        for (const node of active.nodes) {
          try {
            node.disconnect();
          } catch {
            // Ignore already disconnected
          }
        }
      }, 1800);
    }, Math.ceil((duration + 0.08) * 1000));

    timers.push(endTimer);
  }
}
