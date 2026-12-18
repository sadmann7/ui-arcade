import type { Level } from "./puzzle";

function board(
  name: string,
  par: number,
  rows: string[],
  limits: Level["limits"] = {},
  lock?: number,
): Level {
  const cells = rows.join("").split("");
  function positions(mark: string) {
    return cells.flatMap((cell, index) => (cell === mark ? [index] : []));
  }
  return {
    name,
    par,
    cards: positions("o"),
    goals: positions("+"),
    blocked: positions("#"),
    limits,
    lock,
  };
}

export const levels = [
  board("First delivery", 5, ["..#..", ".o..+", "#..#.", "..o.+", ".#..."]),
  board("Change of plans", 6, [".#...", "..o..", "....+", ".o..+", "..#.."]),
  board("The detour", 6, ["....+", ".o.#.", ".....", "..o.+", ".#..."]),
  board("One at a time", 8, [".....", ".o..+", "..o.+", ".o..+", "...#."], {
    2: 1,
  }),
  board(
    "On hold",
    8,
    ["..#..", ".o..+", "...o+", ".o...", "....+"],
    { 3: 1 },
    1,
  ),
  board("Switch lanes", 10, ["....+", ".o.#.", "..o.+", ".o.#.", "....+"], {
    3: 1,
  }),
  board("Merge queue", 11, [".#..+", ".oo..", "....+", ".o.#.", "....+"], {
    2: 1,
    3: 1,
  }),
  board(
    "Hotfix",
    11,
    ["....+", ".o..+", "...o.", ".o..+", "..o.+"],
    { 3: 1 },
    1,
  ),
  board(
    "Code freeze",
    13,
    ["....+", ".o..+", ".o.#.", ".o.o+", "....+"],
    { 2: 1, 3: 1 },
    1,
  ),
  board("Scope creep", 13, ["....+", ".oo..", ".#..+", ".oo.+", "....+"], {
    3: 1,
  }),
  board(
    "Crunch time",
    14,
    ["....+", ".o..+", ".o.o.", ".o..+", "....+"],
    { 2: 1, 3: 1 },
    1,
  ),
  board("Release day", 15, ["....+", ".oo.+", ".o.o+", ".o..+", "....+"], {
    2: 1,
    3: 1,
  }),
] as const;
