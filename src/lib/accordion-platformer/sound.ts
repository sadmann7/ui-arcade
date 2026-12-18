import type { GameEvent } from "./game";

const STORAGE_KEY = "accordion-platformer:muted";

const notes: Record<GameEvent | "lift" | "close", number[]> = {
  jump: [330, 494],
  land: [165],
  gem: [784, 1175],
  fall: [294, 196, 147],
  spikes: [220, 165, 110],
  lift: [392, 523, 659],
  close: [523, 392],
  win: [523, 659, 784, 1047, 1568],
  missing: [330, 294],
};

export function createSound() {
  let audio: AudioContext | undefined;
  let muted: boolean | undefined;
  const listeners = new Set<() => void>();

  function isMuted() {
    if (muted === undefined) {
      try {
        muted = localStorage.getItem(STORAGE_KEY) === "true";
      } catch {
        muted = false;
      }
    }
    return muted;
  }

  function setMuted(next: boolean) {
    muted = next;
    try {
      localStorage.setItem(STORAGE_KEY, String(next));
    } catch {}
    if (next) close();
    else {
      unlock();
      play("gem");
    }
    for (const listener of listeners) listener();
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }

  function unlock() {
    if (isMuted()) return;
    try {
      audio ??= new AudioContext();
      if (audio.state === "suspended") void audio.resume().catch(() => {});
    } catch {
      return;
    }
  }

  function play(effect: keyof typeof notes) {
    const ctx = audio;
    if (!ctx) return;
    for (const [index, note] of notes[effect].entries()) {
      const time = ctx.currentTime + index * (effect === "win" ? 0.105 : 0.055);
      const tone = ctx.createOscillator();
      const gain = ctx.createGain();
      tone.type = effect === "spikes" ? "sawtooth" : "triangle";
      tone.frequency.value = note;
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(0.13, time + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.23);
      tone.connect(gain).connect(ctx.destination);
      tone.start(time);
      tone.stop(time + 0.24);
    }
  }

  function close() {
    void audio?.close();
    audio = undefined;
  }

  return { unlock, play, close, isMuted, setMuted, subscribe };
}
