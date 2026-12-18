import { expect, it } from "vitest";

import { levels } from "./levels";
import {
  complete,
  type Level,
  lockedColumn,
  neighbor,
  obstruction,
  size,
  steps,
} from "./puzzle";

function fewestMoves(level: Level) {
  const queue = [{ cards: level.cards, moves: 0 }];
  const seen = new Set<string>();
  for (const { cards, moves } of queue) {
    if (complete(level, cards)) return moves;
    for (const from of cards) {
      for (const step of Object.values(steps)) {
        const to = neighbor(from, step);
        if (obstruction(level, cards, from, to)) continue;
        const next = cards
          .map((cell) => (cell === from ? to : cell))
          .sort((a, b) => a - b);
        const key = next.join();
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push({ cards: next, moves: moves + 1 });
      }
    }
  }
}

it.each(levels)("can solve $name at par and no faster", (level) => {
  expect(level.goals).toHaveLength(level.cards.length);
  expect(level.goals.every((cell) => cell % size === size - 1)).toBe(true);
  expect(fewestMoves(level)).toBe(level.par);
});

it("requires space in front and behind and never wraps a row", () => {
  const level = { ...levels[0], cards: [6, 8, 9], blocked: [11] };
  const push = (from: number, to: number) =>
    obstruction(level, level.cards, from, to);
  expect(push(6, 7)).toBeNull();
  expect(push(6, 1)).toMatch(/behind/);
  expect(push(8, 7)).toMatch(/behind/);
  expect(push(8, 9)).toMatch(/already/);
  expect(push(6, 11)).toMatch(/blocked/);
  expect(push(6, 8)).toMatch(/one slot/);
  expect(push(9, 8)).toMatch(/done/);
  expect(obstruction(level, [5], 5, 4)).toMatch(/one slot/);
  expect(obstruction(level, [5], 5, 6)).toMatch(/edge.*behind/);
});

it("limits entry without preventing a move inside a full column", () => {
  const level = levels[3];
  expect(obstruction(level, level.cards, 6, 7)).toMatch(/WIP/);
  expect(obstruction(level, level.cards, 12, 7)).toBeNull();
});

it("releases a locked column only after a delivery", () => {
  const level = levels[4];
  expect(lockedColumn(level, level.cards)).toBe(1);
  expect(obstruction(level, level.cards, 6, 7)).toMatch(/unlock/);
  expect(obstruction(level, [6, 14, 16], 6, 7)).toBeNull();
});
