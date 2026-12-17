// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { cascadeNotes, createSound, openPitch } from "./sound";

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
  sound.play("open", 1);
  expect(contexts).toBe(0);
  expect(started).toHaveLength(0);
  sound.unlock();
  sound.unlock();
  expect(contexts).toBe(1);
  sound.play("hit");
  expect(started.length).toBeGreaterThan(0);
});

it("pitches an open day by its busy count and lengthens a cascade with its size", () => {
  expect(openPitch(2)).toBeGreaterThan(openPitch(1));
  expect(openPitch(20)).toBe(openPitch(8));
  expect(cascadeNotes(2)).toHaveLength(2);
  expect(cascadeNotes(40)).toHaveLength(6);
});

it("remembers muting for the next visit", () => {
  const sound = createSound();
  const listener = vi.fn();
  sound.subscribe(listener);
  sound.unlock();
  sound.setMuted(true);
  expect(listener).toHaveBeenCalledOnce();
  sound.play("win");
  expect(started).toHaveLength(0);
  expect(createSound().isMuted()).toBe(true);
});
