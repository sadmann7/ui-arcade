import { expect, it } from "vitest";

import {
  CLEAR_EVERY,
  createGame,
  EARLY,
  MAX_INBOX,
  rankOf,
  WINDOWS,
} from "./game";
import { LEAD, type Note } from "./song";

function notesAt(...times: number[]): Note[] {
  return times.map((time, index) => ({
    id: `n${index}`,
    time,
    kind: index % 2 === 0 ? "action" : "swipe",
  }));
}

it("spawns each note one lead ahead of its beat", () => {
  const game = createGame(notesAt(5, 6));
  expect(game.spawn(5 - LEAD - 0.01)).toEqual([]);
  expect(game.spawn(5 - LEAD).map((note) => note.id)).toEqual(["n0"]);
  expect(game.spawn(6 - LEAD).map((note) => note.id)).toEqual(["n1"]);
});

it("grades a press by how close it lands to the beat", () => {
  const game = createGame(notesAt(2, 4, 6));
  game.spawn(10);
  expect(game.press("action", 2.03)?.grade).toBe("perfect");
  expect(game.press("swipe", 4 - 0.08)?.grade).toBe("great");
  expect(game.press("action", 6 + 0.15)?.grade).toBe("good");
  expect(game.tally()).toMatchObject({ combo: 3, maxCombo: 3, inbox: 0 });
});

it("ignores a press with nothing near, and calls a slightly early one a miss", () => {
  const game = createGame(notesAt(2));
  game.spawn(10);
  expect(game.press("action", 2 - EARLY - 0.01)).toBeNull();
  expect(game.press("action", 2 - WINDOWS.good - 0.02)).toMatchObject({
    grade: "miss",
    reason: "early",
  });
});

it("counts the wrong move as a miss", () => {
  const game = createGame(notesAt(2));
  game.spawn(10);
  expect(game.press("swipe", 2)).toMatchObject({
    grade: "miss",
    reason: "wrong",
  });
  expect(game.tally().inbox).toBe(1);
});

it("misses a note once its window passes", () => {
  const game = createGame(notesAt(2));
  game.spawn(10);
  expect(game.expire(2 + WINDOWS.good - 0.001)).toEqual([]);
  expect(game.expire(2 + WINDOWS.good + 0.01)[0]).toMatchObject({
    grade: "miss",
    reason: "late",
  });
  expect(game.isFinished()).toBe(true);
});

it("skips a note that is already past its window", () => {
  const game = createGame(notesAt(2, 2.3));
  game.spawn(10);
  expect(game.press("swipe", 2.3 - 0.07)).toMatchObject({
    note: { id: "n1" },
    grade: "great",
  });
});

it("judges a toast pressed directly, once", () => {
  const game = createGame(notesAt(2, 3));
  game.spawn(10);
  expect(game.hit("n1", "swipe", 3.01)?.grade).toBe("perfect");
  expect(game.hit("n1", "swipe", 3.01)).toBeNull();
  expect(game.isPending("n0")).toBe(true);
});

it("raises the multiplier every ten in a row", () => {
  const times = Array.from({ length: 12 }, (_, index) => index + 1);
  const game = createGame(
    times.map((time) => ({ id: `n${time}`, time, kind: "action" })),
  );
  game.spawn(100);
  for (const time of times) game.press("action", time);
  expect(game.tally().score).toBe(10 * 300 + 2 * 450);
});

it("fills the inbox on misses, clears one per streak, and fails when full", () => {
  const count = MAX_INBOX + CLEAR_EVERY + MAX_INBOX;
  const game = createGame(
    Array.from({ length: count }, (_, index) => ({
      id: `n${index}`,
      time: index + 1,
      kind: "action" as const,
    })),
  );
  game.spawn(1000);
  game.press("swipe", 1);
  game.press("swipe", 2);
  expect(game.tally().inbox).toBe(2);
  for (let index = 3; index < 3 + CLEAR_EVERY; index++) {
    game.press("action", index);
  }
  expect(game.tally().inbox).toBe(1);
  expect(game.hasFailed()).toBe(false);
  game.expire(1000);
  expect(game.hasFailed()).toBe(true);
  expect(rankOf(game.tally(), true)).toBe("F");
});
