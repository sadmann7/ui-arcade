export type Effect = "move" | "eat" | "crash";

const STORAGE_KEY = "grid-snake:muted";
const SEMITONE = 2 ** (1 / 12);
const MOVE_GAP = 0.05;
const MAX_STEP = 24;

export interface Sound {
  unlock: () => void;
  play: (effect: Effect, score?: number) => void;
  isMuted: () => boolean;
  setMuted: (isMuted: boolean) => void;
  subscribe: (listener: () => void) => () => void;
  close: () => void;
}

export function eatPitch(score: number) {
  return 523 * SEMITONE ** Math.min(Math.max(score - 1, 0), MAX_STEP);
}

function readMuted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function envelope(
  ctx: AudioContext,
  at: number,
  volume: number,
  length: number,
) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  return gain;
}

function blip(ctx: AudioContext, out: AudioNode, at: number, score: number) {
  const pitch = eatPitch(score);
  for (const [offset, from, volume] of [
    [0, pitch, 0.16],
    [0.05, pitch * 1.5, 0.1],
  ] as const) {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(from, at + offset);
    osc.frequency.exponentialRampToValueAtTime(from * 1.06, at + offset + 0.1);
    const gain = envelope(ctx, at + offset, volume, 0.12);
    osc.connect(gain).connect(out);
    osc.start(at + offset);
    osc.stop(at + offset + 0.13);
  }
}

export function createSound(): Sound {
  let context: AudioContext | null = null;
  let output: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let lastMove = -Infinity;
  let isMuted: boolean | null = null;
  const listeners = new Set<() => void>();

  function muted() {
    isMuted ??= readMuted();
    return isMuted;
  }

  function noiseBuffer(ctx: AudioContext) {
    if (noise) return noise;
    const length = Math.floor(ctx.sampleRate * 0.4);
    noise = ctx.createBuffer(1, length, ctx.sampleRate);
    const channel = noise.getChannelData(0);
    for (let index = 0; index < length; index++) {
      channel[index] = Math.random() * 2 - 1;
    }
    return noise;
  }

  function click(ctx: AudioContext, out: AudioNode, at: number) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 2400;
    filter.Q.value = 1.5;
    const gain = envelope(ctx, at, 0.05, 0.018);
    source.connect(filter).connect(gain).connect(out);
    source.start(at);
    source.stop(at + 0.02);
  }

  function crunch(ctx: AudioContext, out: AudioNode, at: number) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(3200, at);
    filter.frequency.exponentialRampToValueAtTime(160, at + 0.35);
    const gain = envelope(ctx, at, 0.4, 0.38);
    source.connect(filter).connect(gain).connect(out);
    source.start(at);
    source.stop(at + 0.4);
    const osc = ctx.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(150, at);
    osc.frequency.exponentialRampToValueAtTime(45, at + 0.3);
    const thud = envelope(ctx, at, 0.12, 0.3);
    osc.connect(thud).connect(out);
    osc.start(at);
    osc.stop(at + 0.32);
  }

  return {
    unlock() {
      if (!context) {
        if (typeof AudioContext === "undefined") return;
        try {
          context = new AudioContext();
          output = context.createGain();
          output.gain.value = 0.6;
          output.connect(context.destination);
        } catch {
          context = null;
          return;
        }
      }
      if (context.state === "suspended") void context.resume().catch(() => {});
    },
    play(effect, score = 0) {
      if (muted() || !context || !output) return;
      const at = context.currentTime + 0.005;
      if (effect === "move") {
        if (at - lastMove < MOVE_GAP) return;
        lastMove = at;
        click(context, output, at);
      } else if (effect === "eat") {
        blip(context, output, at, score);
      } else {
        crunch(context, output, at);
      }
    },
    isMuted: muted,
    setMuted(next) {
      isMuted = next;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {}
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    close() {
      void context?.close().catch(() => {});
      context = null;
      output = null;
      noise = null;
    },
  };
}
