import * as React from "react";

const notes = {
  hit: [659, 988],
  combo: [659, 988, 1318, 1568],
  miss: [220, 147, 98],
  loss: [330, 294, 220, 165, 110],
  win: [523, 659, 784, 1047, 784, 1047, 1319, 1568],
  ready: [523, 784],
};

export function useSound() {
  const context = React.useRef<AudioContext | null>(null);
  const [isMuted, setMuted] = React.useState(false);
  React.useEffect(
    () => () => {
      void context.current?.close();
      context.current = null;
    },
    [],
  );

  function play(sound: keyof typeof notes) {
    if (isMuted || typeof AudioContext === "undefined") return;
    const ctx = (context.current ??= new AudioContext());
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    for (const [index, frequency] of notes[sound].entries()) {
      const t = ctx.currentTime + 0.085 * index;
      const voice = ctx.createOscillator();
      const gain = ctx.createGain();
      voice.type = sound === "miss" || sound === "loss" ? "sawtooth" : "square";
      voice.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      voice.connect(gain).connect(ctx.destination);
      voice.start(t);
      voice.stop(t + 0.18);
    }
  }

  function onMute(muted: boolean) {
    if (muted) {
      void context.current?.close();
      context.current = null;
    }
    setMuted(muted);
  }

  return { isMuted, onMute, play };
}
