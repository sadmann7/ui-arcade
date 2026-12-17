import type { Grade } from "./game";
import type { MusicEvent, NoteKind } from "./song";

export type Effect = NoteKind | "miss" | "fail" | "clear";

const STORAGE_KEY = "toast-rhythm:muted";
const LOOKAHEAD = 0.15;
const TICK_MS = 25;
const START_DELAY = 0.12;

export interface Sound {
  unlock: () => void;
  start: (music: readonly MusicEvent[]) => void;
  stop: () => void;
  pause: () => void;
  resume: () => void;
  now: () => number;
  play: (effect: Effect, grade?: Grade) => void;
  isMuted: () => boolean;
  setMuted: (isMuted: boolean) => void;
  subscribe: (listener: () => void) => () => void;
  close: () => void;
}

function readMuted() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function envelope(
  ctx: BaseAudioContext,
  at: number,
  volume: number,
  length: number,
  attack = 0.004,
) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  return gain;
}

function tone(
  ctx: BaseAudioContext,
  out: AudioNode,
  type: OscillatorType,
  frequency: number,
  at: number,
  volume: number,
  length: number,
  attack?: number,
) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, at);
  osc.connect(envelope(ctx, at, volume, length, attack)).connect(out);
  osc.start(at);
  osc.stop(at + length + 0.02);
  return osc;
}

export function createSound(): Sound {
  let context: AudioContext | null = null;
  let master: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let isMuted: boolean | null = null;
  let songStart = 0;
  let fallbackStart = 0;
  let pausedAt: number | null = null;
  let queue: readonly MusicEvent[] = [];
  let cursor = 0;
  let timer: ReturnType<typeof setInterval> | undefined;
  const listeners = new Set<() => void>();

  function muted() {
    isMuted ??= readMuted();
    return isMuted;
  }

  function seconds() {
    return performance.now() / 1000;
  }

  function latency() {
    if (!context) return 0;
    return (context.outputLatency || 0) + (context.baseLatency || 0);
  }

  function noiseBuffer(ctx: BaseAudioContext) {
    if (noise) return noise;
    const length = Math.floor(ctx.sampleRate * 0.5);
    noise = ctx.createBuffer(1, length, ctx.sampleRate);
    const channel = noise.getChannelData(0);
    for (let index = 0; index < length; index++) {
      channel[index] = Math.random() * 2 - 1;
    }
    return noise;
  }

  function burst(
    ctx: BaseAudioContext,
    out: AudioNode,
    at: number,
    filterType: BiquadFilterType,
    frequency: number,
    volume: number,
    length: number,
  ) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(frequency, at);
    filter.Q.value = 1.2;
    source
      .connect(filter)
      .connect(envelope(ctx, at, volume, length))
      .connect(out);
    source.start(at);
    source.stop(at + length + 0.02);
    return filter;
  }

  function voice(event: MusicEvent, at: number) {
    if (!context || !master) return;
    const ctx = context;
    const out = master;
    switch (event.voice) {
      case "kick": {
        const osc = tone(ctx, out, "sine", 150, at, 0.9, 0.32, 0.002);
        osc.frequency.exponentialRampToValueAtTime(42, at + 0.18);
        break;
      }
      case "clap":
        for (const offset of [0, 0.012, 0.024]) {
          burst(ctx, out, at + offset, "bandpass", 1500, 0.32, 0.09);
        }
        burst(ctx, out, at + 0.03, "bandpass", 1200, 0.2, 0.18);
        break;
      case "hat":
        burst(ctx, out, at, "highpass", 8000, 0.08, 0.04);
        break;
      case "bass": {
        const frequency = event.frequencies[0] ?? 73;
        const osc = ctx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(frequency, at);
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(900, at);
        filter.frequency.exponentialRampToValueAtTime(180, at + event.length);
        osc
          .connect(filter)
          .connect(envelope(ctx, at, 0.22, event.length))
          .connect(out);
        osc.start(at);
        osc.stop(at + event.length + 0.02);
        break;
      }
      case "pad":
        for (const frequency of event.frequencies) {
          for (const detune of [-4, 4]) {
            const osc = tone(
              ctx,
              out,
              "triangle",
              frequency,
              at,
              0.035,
              event.length,
              0.4,
            );
            osc.detune.value = detune;
          }
        }
        break;
      case "arp":
        tone(
          ctx,
          out,
          "square",
          event.frequencies[0] ?? 440,
          at,
          0.03,
          event.length,
        );
        break;
    }
  }

  function schedule() {
    if (!context) return;
    const horizon = context.currentTime + LOOKAHEAD;
    while (cursor < queue.length) {
      const event = queue[cursor];
      if (!event) break;
      const at = songStart + event.time;
      if (at > horizon) break;
      cursor += 1;
      if (at >= context.currentTime - 0.01) voice(event, at);
    }
  }

  function stopTimer() {
    clearInterval(timer);
    timer = undefined;
  }

  return {
    unlock() {
      if (!context) {
        if (typeof AudioContext === "undefined") return;
        try {
          context = new AudioContext({ latencyHint: "interactive" });
          master = context.createGain();
          master.gain.value = muted() ? 0 : 0.8;
          master.connect(context.destination);
        } catch {
          context = null;
          return;
        }
      }
      if (context.state === "suspended" && pausedAt === null) {
        void context.resume().catch(() => {});
      }
    },
    start(music) {
      stopTimer();
      queue = music;
      cursor = 0;
      pausedAt = null;
      fallbackStart = seconds() + START_DELAY;
      if (context) {
        songStart = context.currentTime + START_DELAY;
        schedule();
        timer = setInterval(schedule, TICK_MS);
      }
    },
    stop() {
      stopTimer();
      queue = [];
      cursor = 0;
      if (context && master) {
        const at = context.currentTime;
        master.gain.cancelScheduledValues(at);
        master.gain.setValueAtTime(0, at);
        const next = context.createGain();
        next.gain.value = muted() ? 0 : 0.8;
        next.connect(context.destination);
        master.disconnect();
        master = next;
      }
    },
    pause() {
      if (pausedAt !== null) return;
      pausedAt = seconds();
      stopTimer();
      if (context) void context.suspend().catch(() => {});
    },
    resume() {
      if (pausedAt === null) return;
      fallbackStart += seconds() - pausedAt;
      pausedAt = null;
      if (context) {
        void context.resume().catch(() => {});
        timer = setInterval(schedule, TICK_MS);
      }
    },
    now() {
      if (context) return context.currentTime - songStart - latency();
      return (pausedAt ?? seconds()) - fallbackStart;
    },
    play(effect, grade) {
      if (!context || !master || pausedAt !== null) return;
      const ctx = context;
      const out = master;
      const at = ctx.currentTime + 0.003;
      const lift = grade === "perfect" ? 1.5 : grade === "great" ? 1.335 : 1;
      switch (effect) {
        case "action":
          tone(ctx, out, "sine", 988 * lift, at, 0.16, 0.18);
          tone(ctx, out, "sine", 1319 * lift, at + 0.06, 0.12, 0.22);
          break;
        case "swipe": {
          const filter = burst(ctx, out, at, "bandpass", 600, 0.22, 0.2);
          filter.frequency.exponentialRampToValueAtTime(5000 * lift, at + 0.18);
          break;
        }
        case "miss": {
          const osc = tone(ctx, out, "square", 110, at, 0.1, 0.16);
          osc.frequency.exponentialRampToValueAtTime(70, at + 0.15);
          break;
        }
        case "fail":
          for (const [offset, frequency] of [
            [0, 392],
            [0.16, 311],
            [0.32, 233],
          ] as const) {
            tone(ctx, out, "triangle", frequency, at + offset, 0.2, 0.3);
          }
          break;
        case "clear":
          for (const [offset, frequency] of [
            [0, 587],
            [0.1, 740],
            [0.2, 880],
            [0.3, 1175],
          ] as const) {
            tone(ctx, out, "sine", frequency, at + offset, 0.16, 0.35);
          }
          break;
      }
    },
    isMuted: muted,
    setMuted(next) {
      isMuted = next;
      if (context && master) {
        master.gain.setValueAtTime(next ? 0 : 0.8, context.currentTime);
      }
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
      stopTimer();
      void context?.close().catch(() => {});
      context = null;
      master = null;
      noise = null;
    },
  };
}
