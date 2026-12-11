export interface SoundEngine {
  playStep: () => void;
  playBump: () => void;
  playWarp: (heightRatio: number) => void;
  playCollapse: () => void;
  playRelic: () => void;
  playReset: () => void;
  playVictory: () => void;
  playTimeout: () => void;
  setMuted: (muted: boolean) => void;
  destroy: () => void;
}

export function createSoundEngine(): SoundEngine {
  let ctx: AudioContext | null = null;
  let isMuted = false;
  let lastStepAt = 0;

  function ensureContext() {
    if (isMuted || typeof window === "undefined") return null;
    const AudioCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtor) return null;
    ctx ??= new AudioCtor();
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(
    frequency: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
    endFrequency?: number,
  ) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime + delaySec;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, endFrequency),
        now + durationSec,
      );
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  function noiseBurst(
    durationSec: number,
    filterFrequency: number,
    endFilterFrequency: number,
    volume: number,
    delaySec = 0,
  ) {
    const audio = ensureContext();
    if (!audio) return;
    const frameCount = Math.max(1, Math.floor(audio.sampleRate * durationSec));
    const buffer = audio.createBuffer(1, frameCount, audio.sampleRate);
    const channel = buffer.getChannelData(0);
    let seed = 0x51a7e3d1;
    for (let i = 0; i < frameCount; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const sample = (seed / 0xffffffff) * 2 - 1;
      const envelope = 1 - i / frameCount;
      channel[i] = sample * envelope;
    }

    const now = audio.currentTime + delaySec;
    const source = audio.createBufferSource();
    source.buffer = buffer;

    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.setValueAtTime(1.4, now);
    filter.frequency.setValueAtTime(filterFrequency, now);
    filter.frequency.exponentialRampToValueAtTime(
      Math.max(80, endFilterFrequency),
      now + durationSec,
    );

    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.destination);
    source.start(now);
    source.stop(now + durationSec + 0.02);
  }

  return {
    playStep() {
      const now = performance.now();
      if (now - lastStepAt < 230) return;
      lastStepAt = now;
      tone(110, 0.045, "triangle", 0.035, 0, 72);
    },
    playBump() {
      tone(95, 0.07, "sawtooth", 0.05, 0, 58);
    },
    playWarp(heightRatio: number) {
      const freq = 180 + Math.max(0, Math.min(1, heightRatio)) * 340;
      tone(freq, 0.06, "sine", 0.05, 0, freq * 0.85);
    },
    playCollapse() {
      noiseBurst(0.11, 1250, 260, 0.16, 0);
      noiseBurst(0.065, 2200, 720, 0.1, 0.025);
      tone(210, 0.12, "sawtooth", 0.09, 0, 56);
      tone(125, 0.11, "triangle", 0.08, 0.015, 44);
    },
    playRelic() {
      tone(523, 0.09, "triangle", 0.08, 0);
      tone(659, 0.09, "triangle", 0.08, 0.07);
      tone(1046, 0.18, "triangle", 0.09, 0.14);
    },
    playReset() {
      tone(280, 0.1, "triangle", 0.06, 0, 440);
    },
    playVictory() {
      tone(440, 0.1, "triangle", 0.08, 0);
      tone(554, 0.1, "triangle", 0.08, 0.09);
      tone(659, 0.12, "triangle", 0.08, 0.18);
      tone(880, 0.24, "triangle", 0.09, 0.27);
    },
    playTimeout() {
      tone(330, 0.14, "sawtooth", 0.07, 0, 220);
      tone(220, 0.22, "sawtooth", 0.07, 0.15, 130);
    },
    setMuted(muted: boolean) {
      isMuted = muted;
    },
    destroy() {
      if (ctx) {
        void ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
