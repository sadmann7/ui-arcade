import * as React from "react";

const notes = {
  pick: [470],
  push: [330, 440],
  blocked: [130, 97],
  undo: [440, 330],
  done: [587, 880, 1175],
  win: [523, 659, 784, 1046, 1318],
};

const key = "kanban-push:muted";
function readMuted() {
  try {
    return localStorage.getItem(key) === "true";
  } catch {
    return false;
  }
}

export function useSound() {
  const context = React.useRef<AudioContext | null>(null);
  const [isMuted, setMuted] = React.useState(readMuted);
  const hasMounted = React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  React.useEffect(
    () => () => {
      void context.current?.close().catch(() => {});
      context.current = null;
    },
    [],
  );

  function play(effect: keyof typeof notes) {
    if (isMuted || typeof AudioContext === "undefined") return;
    try {
      const audio = (context.current ??= new AudioContext());
      if (audio.state === "suspended") void audio.resume().catch(() => {});
      const long = effect === "done" || effect === "win";
      notes[effect].forEach((note, index) => {
        const at = audio.currentTime + index * (long ? 0.085 : 0.035);
        const end = at + (long ? 0.25 : 0.085);
        const tone = audio.createOscillator();
        const gain = audio.createGain();
        tone.type = "triangle";
        tone.frequency.value = note;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.linearRampToValueAtTime(0.16, at + 0.004);
        gain.gain.exponentialRampToValueAtTime(0.0001, end);
        tone.connect(gain).connect(audio.destination);
        tone.start(at);
        tone.stop(end);
      });
    } catch {}
  }

  function mute(muted: boolean) {
    setMuted(muted);
    if (muted) {
      void context.current?.close().catch(() => {});
      context.current = null;
    }
    try {
      localStorage.setItem(key, String(muted));
    } catch {}
  }
  return { isMuted: hasMounted && isMuted, mute, play };
}

function subscribe() {
  return () => {};
}
