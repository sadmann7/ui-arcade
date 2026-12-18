import { expect, it } from "vitest";

import {
  BARS,
  LEAD,
  LENGTH,
  musicOf,
  notesOf,
  sectionAt,
  STEP,
  STEPS_PER_BAR,
} from "./song";

const notes = notesOf();
const music = musicOf();

it("lasts a bit under a minute and a half", () => {
  expect(BARS).toBe(40);
  expect(LENGTH).toBeGreaterThan(80);
  expect(LENGTH).toBeLessThan(90);
});

it("turns every kick into an action toast and every clap into a swipe", () => {
  const drums = music.filter(
    (event) => event.voice === "kick" || event.voice === "clap",
  );
  expect(drums.map((event) => event.time)).toEqual(
    notes.map((note) => note.time),
  );
  for (const [index, note] of notes.entries()) {
    expect(note.kind).toBe(drums[index]?.voice === "kick" ? "action" : "swipe");
  }
});

it("leaves the first and last two bars free of notes", () => {
  const bar = STEPS_PER_BAR * STEP;
  expect(notes[0]?.time).toBeCloseTo(2 * bar);
  expect(notes.at(-1)?.time).toBeLessThan(LENGTH - 2 * bar);
});

it("keeps notes at least an eighth apart", () => {
  for (let index = 1; index < notes.length; index++) {
    const gap = (notes[index]?.time ?? 0) - (notes[index - 1]?.time ?? 0);
    expect(gap).toBeGreaterThanOrEqual(2 * STEP - 1e-9);
  }
});

it("never shows more toasts at once than the region's limit", () => {
  let most = 0;
  for (const note of notes) {
    const shown = notes.filter(
      (other) => other.time - LEAD <= note.time && other.time >= note.time,
    ).length;
    most = Math.max(most, shown);
  }
  expect(most).toBeLessThanOrEqual(8);
});

it("names the section at a time", () => {
  expect(sectionAt(0)).toBe("Clocking in");
  expect(sectionAt(LENGTH - 0.01)).toBe("Clocking out");
});
