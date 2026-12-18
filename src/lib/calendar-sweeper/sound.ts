export type Effect =
  | "open"
  | "cascade"
  | "mark"
  | "unmark"
  | "page"
  | "hit"
  | "win";

const STORAGE_KEY = "calendar-sweeper:muted";
const SEMITONE = 2 ** (1 / 12);
const MAX_NOTES = 6;

export interface Sound {
  unlock: () => void;
  play: (effect: Effect, amount?: number) => void;
  isMuted: () => boolean;
  setMuted: (isMuted: boolean) => void;
  subscribe: (listener: () => void) => () => void;
  close: () => void;
}

export function openPitch(count: number) {
  return 392 * SEMITONE ** (Math.min(Math.max(count, 0), 8) * 2);
}

export function cascadeNotes(opened: number) {
  const length = Math.min(MAX_NOTES, Math.max(2, Math.ceil(opened / 4)));
  const scale = [0, 4, 7, 12, 16, 19];
  return scale.slice(0, length).map((step) => 523 * SEMITONE ** step);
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
  gain.gain.linearRampToValueAtTime(volume, at + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  return gain;
}

function tone(
  ctx: AudioContext,
  out: AudioNode,
  at: number,
  frequency: number,
  type: OscillatorType,
  volume: number,
  length: number,
) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, at);
  const gain = envelope(ctx, at, volume, length);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.01);
}

export function createSound(): Sound {
  let context: AudioContext | null = null;
  let output: GainNode | null = null;
  let noise: AudioBuffer | null = null;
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

  function rustle(
    ctx: AudioContext,
    out: AudioNode,
    at: number,
    from: number,
    to: number,
    volume: number,
    length: number,
  ) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.9;
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    const gain = envelope(ctx, at, volume, length);
    source.connect(filter).connect(gain).connect(out);
    source.start(at);
    source.stop(at + length + 0.01);
  }

  function play(effect: Effect, amount = 0) {
    if (muted() || !context || !output) return;
    const ctx = context;
    const out = output;
    const at = ctx.currentTime + 0.005;
    if (effect === "open") {
      rustle(ctx, out, at, 3000, 1800, 0.08, 0.03);
      tone(ctx, out, at, openPitch(amount), "triangle", 0.16, 0.12);
    } else if (effect === "cascade") {
      rustle(ctx, out, at, 1200, 5000, 0.1, 0.18);
      cascadeNotes(amount).forEach((frequency, index) => {
        tone(ctx, out, at + index * 0.045, frequency, "triangle", 0.12, 0.18);
      });
    } else if (effect === "mark" || effect === "unmark") {
      const frequency = effect === "mark" ? 196 : 147;
      rustle(ctx, out, at, 900, 400, 0.16, 0.05);
      tone(ctx, out, at, frequency, "square", 0.06, 0.07);
    } else if (effect === "page") {
      rustle(ctx, out, at, 2400, 6000, 0.1, 0.16);
    } else if (effect === "hit") {
      for (const offset of [0, 0.22]) {
        tone(ctx, out, at + offset, 880, "square", 0.07, 0.16);
        tone(ctx, out, at + offset, 932, "square", 0.07, 0.16);
      }
      tone(ctx, out, at, 110, "sine", 0.3, 0.5);
    } else {
      [0, 4, 7, 12, 16].forEach((step, index) => {
        tone(
          ctx,
          out,
          at + index * 0.08,
          523 * SEMITONE ** step,
          "triangle",
          0.14,
          0.3,
        );
      });
    }
  }

  return {
    unlock() {
      if (!context) {
        if (typeof AudioContext === "undefined") return;
        try {
          context = new AudioContext();
          output = context.createGain();
          output.gain.value = 1;
          output.connect(context.destination);
        } catch {
          context = null;
          return;
        }
      }
      if (context.state === "suspended") void context.resume().catch(() => {});
    },
    play,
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
