import { expect, it } from "vitest";

import { center, type Game, start, step, type Surface, surfaces } from "./game";
import { levels } from "./levels";

const idle = { direction: 0, jump: false };
const flat = Array.from({ length: 5 }, () => ({
  y: 360,
  spikes: 0,
  halfWidth: 84,
}));

function cross(game: Game, ground: Surface[]) {
  const events = [];
  for (let tick = 0; tick < 130; tick++) {
    events.push(
      ...step(game, { direction: tick < 78 ? 1 : 0, jump: tick === 0 }, ground),
    );
  }
  return events;
}

it("replays the same fixed steps and changes in elevation exactly", () => {
  function replay() {
    const game = start(flat);
    const events = [];
    for (let tick = 0; tick < 100; tick++) {
      const ground = flat.map((floor, i) => ({
        ...floor,
        y: i === 0 ? 360 - Math.min(tick, 12) * 5 : 360,
      }));
      events.push(...step(game, { direction: 1, jump: tick === 12 }, ground));
    }
    return { game, events };
  }
  expect(replay()).toEqual(replay());
  expect(replay().game.x).toBe(358);
  expect(replay().events).toContain("jump");
});

it("carries a rider in either direction, including instant panel changes", () => {
  const game = start(flat);
  for (const y of [349, 301, 240, 360]) {
    step(game, idle, [{ y, spikes: 0, halfWidth: 84 }]);
    expect(game.y).toBe(y);
    expect(game.floor).toBe(0);
  }
});

it("falls through gaps, respawns and preserves collected gems", () => {
  const game = start(flat);
  expect(cross(game, flat)).toContain("gem");
  for (let i = 0; i < 40; i++) step(game, { ...idle, direction: 1 }, flat);
  expect(game.floor).toBe(-1);
  const events = Array.from({ length: 80 }, () =>
    step(game, idle, flat),
  ).flat();
  expect(events).toContain("fall");
  expect(game.x).toBe(center(0));
  expect(game.gems).toEqual([1]);
});

it("opens a gap by lifting the bridge out of a continuous walkway", () => {
  const level = levels[2];
  if (!level) throw new Error("Missing Drawbridge.");
  const walk = (lift: number) => {
    const ground = surfaces(level, [122, 0, lift]);
    const game = start(ground);
    game.floor = 1;
    game.x = center(1);
    const events = [];
    for (let tick = 0; tick < 156; tick++)
      events.push(...step(game, { direction: 1, jump: false }, ground));
    return { game, events };
  };
  expect(walk(0).game.floor).toBe(3);
  expect(walk(148).events).toContain("fall");
});

it("squashes spikes as their panel closes", () => {
  const level = levels[1];
  if (!level) throw new Error("Missing Bramble Pass.");
  const game = start(flat);
  game.floor = 1;
  game.x = center(1);
  expect(step(game, idle, surfaces(level, [0, 96]))).toEqual(["spikes"]);
  expect(game.floor).toBe(0);
  expect(cross(game, surfaces(level, []))).toContain("gem");
});

it("buffers a jump shortly before landing and allows a late jump off a ledge", () => {
  const game = start(flat);
  game.x = center(0) + 90;
  step(game, { direction: 1, jump: false }, flat);
  expect(game.floor).toBe(-1);
  expect(step(game, { ...idle, jump: true }, flat)).toContain("jump");
  game.x = center(1);
  for (let i = 0; i < 82; i++) step(game, idle, flat);
  step(game, { ...idle, jump: true }, flat);
  expect(
    Array.from({ length: 10 }, () => step(game, idle, flat)).flat(),
  ).toContain("jump");
});

it("requires the gems before finishing", () => {
  const game = start(flat);
  game.x = center(3);
  game.floor = 3;
  expect(cross(game, flat)).toContain("missing");
  expect(game.won).toBe(false);
});

const routes = [
  [[], [], [4], []],
  [[2], [3], [4], []],
  [[1], [3], [], [4]],
  [[1], [3], [], [4]],
  [[2], [3], [6], []],
  [[1], [3], [6], []],
];

it.each(levels.map((level, i) => ({ level, route: routes[i] })))(
  "can reach the flag with all gems on $level.name",
  ({ level, route }) => {
    const opened = new Set(
      level.floors.flatMap((floor, i) => (floor.isOpen ? [i + 1] : [])),
    );
    const geometry = () =>
      surfaces(
        level,
        level.floors.map((floor, i) =>
          opened.has(i + 1)
            ? floor.lift + (opened.has(6) ? (floor.boost ?? 0) : 0)
            : 0,
        ),
      );
    const game = start(geometry());
    for (const [i, keys] of (route ?? []).entries()) {
      for (const key of keys) {
        if (key === 6) expect(opened.has(3)).toBe(true);
        else expect(level.floors[key - 1]?.isLocked).toBeFalsy();
        if (opened.has(key)) opened.delete(key);
        else {
          if (level.isSingle && key !== 6) opened.clear();
          opened.add(key);
        }
        step(game, idle, geometry());
      }
      cross(game, geometry());
      expect(game.floor).toBe(i + 1);
    }
    expect(game.gems).toEqual([1, 2, 3]);
    expect(game.won).toBe(true);
  },
);
