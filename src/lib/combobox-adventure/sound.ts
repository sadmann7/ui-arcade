import type { Cue } from "./game";

export type Effect = Cue | "pick";

const STORAGE_KEY = "combobox-adventure:muted";

export interface Sound {
  unlock: () => void;
  play: (effect: Effect) => void;
  isMuted: () => boolean;
  setMuted: (isMuted: boolean) => void;
  subscribe: (listener: () => void) => () => void;
  close: () => void;
}

type Note = [offset: number, pitch: number, volume: number, length: number];

const tunes: Record<Exclude<Effect, "step">, Note[]> = {
  pick: [[0, 1320, 0.05, 0.05]],
  act: [[0, 392, 0.09, 0.18]],
  take: [
    [0, 523, 0.08, 0.12],
    [0.06, 659, 0.07, 0.16],
  ],
  learn: [
    [0, 784, 0.07, 0.22],
    [0.09, 1175, 0.06, 0.3],
  ],
  nope: [[0, 196, 0.08, 0.16]],
  secret: [
    [0, 659, 0.07, 0.3],
    [0.1, 784, 0.07, 0.3],
    [0.2, 988, 0.07, 0.3],
    [0.3, 1319, 0.06, 0.5],
  ],
  win: [
    [0, 196, 0.1, 1.6],
    [0, 294, 0.06, 1.6],
    [0.5, 523, 0.06, 1.2],
    [0.75, 659, 0.06, 1.2],
    [1, 784, 0.06, 1.6],
  ],
};

function readMuted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function createSound(): Sound {
  let context: AudioContext | null = null;
  let output: GainNode | null = null;
  let isMuted: boolean | null = null;
  const listeners = new Set<() => void>();

  function muted() {
    isMuted ??= readMuted();
    return isMuted;
  }

  function tone(ctx: AudioContext, out: AudioNode, at: number, note: Note) {
    const [offset, pitch, volume, length] = note;
    const start = at + offset;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(pitch, start);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(out);
    osc.start(start);
    osc.stop(start + length + 0.02);
  }

  function step(ctx: AudioContext, out: AudioNode, at: number) {
    const length = Math.floor(ctx.sampleRate * 0.08);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const channel = buffer.getChannelData(0);
    for (let index = 0; index < length; index++) {
      channel[index] = (Math.random() * 2 - 1) * (1 - index / length);
    }
    for (const offset of [0, 0.14]) {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 700;
      const gain = ctx.createGain();
      gain.gain.value = 0.12;
      source.connect(filter).connect(gain).connect(out);
      source.start(at + offset);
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
    play(effect) {
      if (muted() || !context || !output) return;
      const at = context.currentTime + 0.005;
      if (effect === "step") {
        step(context, output, at);
        return;
      }
      for (const note of tunes[effect]) tone(context, output, at, note);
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
    },
  };
}
