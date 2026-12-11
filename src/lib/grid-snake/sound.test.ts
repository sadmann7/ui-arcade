// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { createSound, eatPitch } from "./sound";

const started: { kind: string; at: number; frequency?: number }[] = [];
let contexts = 0;

function param() {
  return {
    value: 0,
    setValueAtTime(value: number) {
      this.value = value;
    },
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  };
}

function node() {
  return {
    connect(next: unknown) {
      return next;
    },
  };
}

class FakeAudioContext {
  currentTime = 1;
  sampleRate = 8000;
  state = "running";
  destination = node();
  constructor() {
    contexts += 1;
  }
  createGain() {
    return { ...node(), gain: param() };
  }
  createBiquadFilter() {
    return { ...node(), type: "", frequency: param(), Q: param() };
  }
  createOscillator() {
    const frequency = param();
    return {
      ...node(),
      type: "",
      frequency,
      start: (at: number) =>
        started.push({ kind: "osc", at, frequency: frequency.value }),
      stop() {},
    };
  }
  createBufferSource() {
    return {
      ...node(),
      buffer: null,
      start: (at: number) => started.push({ kind: "noise", at }),
      stop() {},
    };
  }
  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }
  resume() {
    return Promise.resolve();
  }
  close() {
    return Promise.resolve();
  }
}

beforeEach(() => {
  vi.stubGlobal("AudioContext", FakeAudioContext);
});

afterEach(() => {
  vi.unstubAllGlobals();
  started.length = 0;
  contexts = 0;
  localStorage.clear();
});

it("stays silent and makes no audio context until the first unlock", () => {
  const sound = createSound();
  sound.play("eat", 1);
  sound.play("crash");
  expect(contexts).toBe(0);
  expect(started).toHaveLength(0);
  sound.unlock();
  sound.unlock();
  expect(contexts).toBe(1);
  sound.play("crash");
  expect(started.map((each) => each.kind)).toEqual(["noise", "osc"]);
});

it("raises the eating blip a semitone per point and caps it", () => {
  expect(eatPitch(2) / eatPitch(1)).toBeCloseTo(2 ** (1 / 12));
  expect(eatPitch(40)).toBe(eatPitch(25));
  const sound = createSound();
  sound.unlock();
  sound.play("eat", 1);
  sound.play("eat", 5);
  const pitches = started.map((each) => each.frequency ?? 0);
  expect(pitches[2]).toBeGreaterThan(pitches[0] ?? Infinity);
});

it("clicks at most once per 50 ms however fast the head moves", () => {
  const sound = createSound();
  sound.unlock();
  sound.play("move");
  sound.play("move");
  expect(started).toHaveLength(1);
});

it("remembers muting for the next visit", () => {
  const sound = createSound();
  const listener = vi.fn();
  sound.subscribe(listener);
  sound.unlock();
  sound.setMuted(true);
  expect(listener).toHaveBeenCalledOnce();
  sound.play("crash");
  expect(started).toHaveLength(0);
  expect(createSound().isMuted()).toBe(true);
});
