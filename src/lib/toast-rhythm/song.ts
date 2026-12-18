export type NoteKind = "action" | "swipe";

export interface Note {
  id: string;
  time: number;
  kind: NoteKind;
}

export type Voice = "kick" | "clap" | "hat" | "bass" | "pad" | "arp";

export interface MusicEvent {
  time: number;
  voice: Voice;
  frequencies: number[];
  length: number;
}

interface Section {
  name: string;
  bars: number;
  kick: string[];
  clap: string[];
  hat: string[];
  hasArp?: boolean;
}

export const BPM = 112;
export const STEPS_PER_BAR = 16;
export const STEP = 60 / BPM / 4;
export const BEAT = STEP * 4;
export const LEAD = BEAT * 3;

const REST = "................";

export const sections: Section[] = [
  {
    name: "Clocking in",
    bars: 2,
    kick: [REST],
    clap: [REST],
    hat: ["x...x...x...x...", "x...x...x.x.x.x."],
  },
  {
    name: "Morning",
    bars: 8,
    kick: ["x.......x......."],
    clap: ["....x.......x..."],
    hat: ["..x...x...x...x."],
  },
  {
    name: "Standup",
    bars: 8,
    kick: ["x.......x.x.....", "x.......x......."],
    clap: ["....x.......x...", "....x.......x.x."],
    hat: ["x.x.x.x.x.x.x.x."],
  },
  {
    name: "Lunch",
    bars: 4,
    kick: ["x...............", "x...............", "x...............", REST],
    clap: [
      "........x.......",
      "....x.......x...",
      "........x.......",
      "....x...x.x.x.x.",
    ],
    hat: ["..x...x...x...x."],
  },
  {
    name: "Crunch",
    bars: 8,
    kick: ["x.....x.x.......", "x.....x.x.....x."],
    clap: ["....x.......x...", "....x.......x..."],
    hat: ["x.x.x.x.x.x.x.x."],
    hasArp: true,
  },
  {
    name: "Inbox zero",
    bars: 8,
    kick: ["x.....x.x.....x.", "x.....x.x......."],
    clap: ["....x.......x...", "..x.x.......x.x."],
    hat: ["x.xxx.x.x.xxx.x."],
    hasArp: true,
  },
  {
    name: "Clocking out",
    bars: 2,
    kick: [REST],
    clap: [REST],
    hat: ["..x...x...x...x.", "x..............."],
  },
];

const D2 = 73.42;
interface Harmony {
  root: number;
  chord: [number, number, number];
}
const progression: [Harmony, Harmony, Harmony, Harmony] = [
  { root: D2, chord: [293.66, 349.23, 440] },
  { root: D2 * 2 ** (-4 / 12), chord: [293.66, 349.23, 466.16] },
  { root: D2 * 2 ** (3 / 12), chord: [261.63, 349.23, 440] },
  { root: D2 * 2 ** (-2 / 12), chord: [261.63, 329.63, 392] },
];
const BASS_STEPS = [0, 3, 6, 8, 11, 14];
const ARP_ORDER = [0, 1, 2, 1, 0, 2, 1, 2];

export const BARS = sections.reduce(
  (total, section) => total + section.bars,
  0,
);
export const LENGTH = BARS * STEPS_PER_BAR * STEP;

function patternAt(patterns: string[], bar: number) {
  return patterns[bar % patterns.length] ?? REST;
}

function forEachBar(
  callback: (section: Section, bar: number, sectionBar: number) => void,
) {
  let bar = 0;
  for (const section of sections) {
    for (let sectionBar = 0; sectionBar < section.bars; sectionBar++) {
      callback(section, bar, sectionBar);
      bar += 1;
    }
  }
}

export function notesOf(): Note[] {
  const notes: Note[] = [];
  forEachBar((section, bar, sectionBar) => {
    const kick = patternAt(section.kick, sectionBar);
    const clap = patternAt(section.clap, sectionBar);
    for (let step = 0; step < STEPS_PER_BAR; step++) {
      const kind: NoteKind | null =
        kick[step] === "x" ? "action" : clap[step] === "x" ? "swipe" : null;
      if (!kind) continue;
      const index = bar * STEPS_PER_BAR + step;
      notes.push({ id: `note-${index}`, time: index * STEP, kind });
    }
  });
  return notes;
}

export function musicOf(): MusicEvent[] {
  const events: MusicEvent[] = [];
  forEachBar((section, bar, sectionBar) => {
    const start = bar * STEPS_PER_BAR * STEP;
    const harmony = progression[bar % progression.length] ?? progression[0];
    const isEdge = section === sections[0] || section === sections.at(-1);
    events.push({
      time: start,
      voice: "pad",
      frequencies: harmony.chord,
      length: STEPS_PER_BAR * STEP,
    });
    const kick = patternAt(section.kick, sectionBar);
    const clap = patternAt(section.clap, sectionBar);
    const hat = patternAt(section.hat, sectionBar);
    for (let step = 0; step < STEPS_PER_BAR; step++) {
      const time = (bar * STEPS_PER_BAR + step) * STEP;
      if (kick[step] === "x") {
        events.push({ time, voice: "kick", frequencies: [], length: 0.3 });
      }
      if (clap[step] === "x") {
        events.push({ time, voice: "clap", frequencies: [], length: 0.2 });
      }
      if (hat[step] === "x") {
        events.push({ time, voice: "hat", frequencies: [], length: 0.05 });
      }
      if (!isEdge && BASS_STEPS.includes(step)) {
        events.push({
          time,
          voice: "bass",
          frequencies: [step === 8 ? harmony.root * 2 : harmony.root],
          length: STEP * 2,
        });
      }
      if (section.hasArp && step % 2 === 0) {
        const tone = harmony.chord[ARP_ORDER[(step / 2) % 8] ?? 0] ?? 0;
        events.push({
          time,
          voice: "arp",
          frequencies: [tone * 2],
          length: STEP * 1.5,
        });
      }
    }
  });
  return events.sort((a, b) => a.time - b.time);
}

export function sectionAt(time: number) {
  let end = 0;
  for (const section of sections) {
    end += section.bars * STEPS_PER_BAR * STEP;
    if (time < end) return section.name;
  }
  return sections.at(-1)?.name ?? "";
}
