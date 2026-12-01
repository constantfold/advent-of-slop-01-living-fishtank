/**
 * The aquarium's optional ambience: filtered drifting water noise and a slow,
 * quiet chord for each site, plus a short sonar ping.
 *
 * Nothing is allocated until the page enables sound from a click, so a page
 * that never asks for audio never builds an AudioContext.
 */

type Site = 'reef' | 'kelp' | 'wreck' | 'trench';

type Voice = {
  /** Frequencies of the three slow pad partials, in Hz. */
  chord: readonly number[];
  /** Low-pass cutoff for the drifting water noise, in Hz. */
  cutoff: number;
  /** Drift rate of that cutoff, in Hz. */
  drift: number;
  /** How far the drift moves the cutoff, in Hz. */
  depth: number;
};

const VOICES: Record<Site, Voice> = {
  // Sunlit and open.
  reef: { chord: [196.0, 246.94, 293.66], cutoff: 520, drift: 0.055, depth: 150 },
  // Airy and swaying.
  kelp: { chord: [174.61, 220.0, 261.63], cutoff: 430, drift: 0.075, depth: 190 },
  // Hollow and slow.
  wreck: { chord: [146.83, 174.61, 220.0], cutoff: 340, drift: 0.045, depth: 90 },
  // Low and dark.
  trench: { chord: [73.42, 110.0, 146.83], cutoff: 240, drift: 0.032, depth: 60 },
};

/** The whole scene sits well below speech; these are background levels. */
const MASTER_LEVEL = 0.5;
const PAD_LEVEL = 0.07;
const WATER_LEVEL = 0.06;

/** Move an automation value smoothly instead of stepping it. */
function glide(param: AudioParam, value: number, now: number, seconds = 0.4): void {
  param.cancelScheduledValues(now);
  param.setTargetAtTime(value, now, seconds / 3);
}

/** Ramp a level from wherever it is now, so no transition clicks. */
function ramp(param: AudioParam, value: number, seconds: number, now: number): void {
  const from = param.value;
  param.cancelScheduledValues(now);
  param.setValueAtTime(from, now);
  param.linearRampToValueAtTime(value, now + seconds);
}

function contextClass(): typeof AudioContext | undefined {
  const legacy = (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return window.AudioContext ?? legacy;
}

/** A soft, brown-ish noise loop: water rather than hiss. */
function noiseBuffer(ctx: AudioContext): AudioBuffer {
  const frames = Math.floor(ctx.sampleRate * 3);
  const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let drift = 0;
  for (let i = 0; i < frames; i++) {
    drift = drift * 0.9 + (Math.random() * 2 - 1) * 0.1;
    data[i] = drift;
  }
  return buffer;
}

export class OceanAudio {
  private site: Site = 'reef';
  private ctx?: AudioContext;
  private graph?: {
    master: GainNode;
    pads: OscillatorNode[];
    cutoff: BiquadFilterNode;
    drift: OscillatorNode;
    driftDepth: GainNode;
  };
  private enabled = false;
  private want = false;
  /** Transitions run one at a time, so fast clicks settle on the last request. */
  private queue: Promise<void> = Promise.resolve();
  private suspendTimer?: ReturnType<typeof setTimeout>;
  private lastPing = -Infinity;

  /** Turn the ambience on or off; resolves with the state actually reached. */
  setEnabled(enabled: boolean): Promise<boolean> {
    this.want = enabled;
    const result = this.queue.then(() => this.apply());
    this.queue = result.then(
      () => undefined,
      () => undefined, // A failed transition must not wedge the queue.
    );
    return result;
  }

  setSite(site: Site): void {
    this.site = site;
    const ctx = this.ctx;
    const graph = this.graph;
    if (!ctx || !graph) return;
    const voice = VOICES[site];
    const now = ctx.currentTime;
    graph.pads.forEach((osc, index) => {
      const freq = voice.chord[index];
      if (freq !== undefined) glide(osc.frequency, freq, now);
    });
    glide(graph.cutoff.frequency, voice.cutoff, now);
    glide(graph.drift.frequency, voice.drift, now, 1.2);
    glide(graph.driftDepth.gain, voice.depth, now);
  }

  /** A short, quiet sonar answer; silent unless the ambience is on. */
  ping(): void {
    const ctx = this.ctx;
    const graph = this.graph;
    if (!this.enabled || !ctx || !graph) return;
    const now = ctx.currentTime;
    if (now - this.lastPing < 0.12) return; // Ignore a burst of triggers.
    this.lastPing = now;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.3);
    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 1400;
    tone.Q.value = 1;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
    osc.connect(tone).connect(gain).connect(graph.master);
    osc.start(now);
    osc.stop(now + 0.42);
    osc.onended = () => {
      osc.disconnect();
      tone.disconnect();
      gain.disconnect();
    };
  }

  private async apply(): Promise<boolean> {
    if (!this.want) return this.stop();
    return this.enabled ? true : this.start();
  }

  private async start(): Promise<boolean> {
    const ctx = this.open();
    if (!ctx) return false;
    if (this.suspendTimer !== undefined) {
      clearTimeout(this.suspendTimer);
      this.suspendTimer = undefined;
    }
    try {
      if (ctx.state !== 'running') await ctx.resume();
    } catch {
      return false; // Blocked by the browser or by an audio policy.
    }
    // A click may have toggled us off again while resume was pending.
    if (!this.want || ctx.state !== 'running' || !this.graph) return false;
    this.enabled = true;
    ramp(this.graph.master.gain, MASTER_LEVEL, 1.5, ctx.currentTime);
    return true;
  }

  private async stop(): Promise<boolean> {
    this.enabled = false;
    const ctx = this.ctx;
    if (!ctx) return false;
    if (this.graph) ramp(this.graph.master.gain, 0, 0.45, ctx.currentTime);
    // Let the fade finish before suspending, which parks the whole graph's CPU.
    if (this.suspendTimer === undefined) {
      this.suspendTimer = setTimeout(() => {
        this.suspendTimer = undefined;
        if (!this.want && ctx.state === 'running') void ctx.suspend().catch(() => {});
      }, 700);
    }
    return false;
  }

  private open(): AudioContext | undefined {
    if (this.ctx && this.ctx.state !== 'closed') return this.ctx;
    this.ctx = undefined;
    this.graph = undefined;
    const Ctor = contextClass();
    if (!Ctor) return undefined;
    let ctx: AudioContext;
    try {
      ctx = new Ctor();
    } catch {
      return undefined;
    }
    try {
      const now = ctx.currentTime;
      const voice = VOICES[this.site];

      const master = ctx.createGain();
      master.gain.value = 0; // Silent until the fade-in starts.
      master.connect(ctx.destination);

      const pads = ctx.createGain();
      pads.gain.value = PAD_LEVEL;
      pads.connect(master);

      const water = ctx.createGain();
      water.gain.value = WATER_LEVEL;
      water.connect(master);

      const partials: OscillatorNode[] = [];
      const weight = 1 / voice.chord.length;
      voice.chord.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = freq;
        osc.detune.value = index === 1 ? 5 : index === 2 ? -4 : 0;
        const gain = ctx.createGain();
        gain.gain.value = weight;
        osc.connect(gain).connect(pads);
        osc.start(now);
        partials.push(osc);
      });

      // Slow swell, so the chord breathes without a timer.
      const swell = ctx.createOscillator();
      swell.frequency.value = 0.06;
      const swellDepth = ctx.createGain();
      swellDepth.gain.value = PAD_LEVEL * 0.3;
      swell.connect(swellDepth).connect(pads.gain);
      swell.start(now);

      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer(ctx);
      noise.loop = true;
      const rumbleCut = ctx.createBiquadFilter();
      rumbleCut.type = 'highpass';
      rumbleCut.frequency.value = 26; // Keep DC and sub-rumble off the speakers.
      const cutoff = ctx.createBiquadFilter();
      cutoff.type = 'lowpass';
      cutoff.frequency.value = voice.cutoff;
      cutoff.Q.value = 0.55;
      const drift = ctx.createOscillator();
      drift.frequency.value = voice.drift;
      const driftDepth = ctx.createGain();
      driftDepth.gain.value = voice.depth;
      drift.connect(driftDepth).connect(cutoff.frequency);
      noise.connect(rumbleCut).connect(cutoff).connect(water);
      noise.start(now);
      drift.start(now);

      this.graph = { master, pads: partials, cutoff, drift, driftDepth };
      this.ctx = ctx;
      return ctx;
    } catch {
      void ctx.close().catch(() => {});
      this.ctx = undefined;
      this.graph = undefined;
      return undefined;
    }
  }
}
