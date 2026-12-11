import { describe, expect, it } from "vitest";

import {
  angleDelta,
  cellName,
  columnName,
  createSnake,
  type Snake,
  START_LENGTH,
  TURN_RATE,
  wrap,
  wrapDelta,
} from "./snake";

function run(snake: Snake, seconds: number, each?: () => void) {
  const events: string[] = [];
  for (let time = 0; time < seconds; time += 1 / 60) {
    each?.();
    const event = snake.update(1 / 60);
    if (event) events.push(event);
    if (snake.status() === "over") break;
  }
  return events;
}

function chaseFood(snake: Snake, columns: number, rows: number) {
  return () => {
    const head = snake.body()[0];
    const food = snake.food();
    if (!head) return;
    const dx = wrapDelta(food.col + 0.5 - head.x, columns);
    const dy = wrapDelta(food.row + 0.5 - head.y, rows);
    snake.steer(Math.atan2(dy, dx));
  };
}

describe("names", () => {
  it("letters columns like a spreadsheet", () => {
    expect(
      [0, 1, 25, 26, 27, 51, 52, 701, 702].map((col) => columnName(col)),
    ).toEqual(["A", "B", "Z", "AA", "AB", "AZ", "BA", "ZZ", "AAA"]);
  });

  it("names a cell by column letters and a one-based row", () => {
    expect(cellName({ row: 13, col: 16 })).toBe("Q14");
  });
});

describe("geometry", () => {
  it("wraps values and deltas around the board", () => {
    expect(wrap(-1, 10)).toBe(9);
    expect(wrap(23, 10)).toBe(3);
    expect(wrapDelta(9, 10)).toBe(-1);
    expect(wrapDelta(-6, 10)).toBe(4);
  });

  it("turns the short way round", () => {
    expect(angleDelta(0.1, -0.1)).toBeCloseTo(-0.2);
    expect(angleDelta(Math.PI - 0.1, -Math.PI + 0.1)).toBeCloseTo(0.2);
  });
});

describe("snake", () => {
  it("swims on its own before anyone plays and ignores steering", () => {
    const snake = createSnake({ columns: 40, rows: 30, seed: 1 });
    const before = snake.heading();
    snake.steer(before + Math.PI);
    run(snake, 3);
    expect(snake.status()).toBe("attract");
    expect(snake.score()).toBe(0);
    expect(snake.body().length).toBeGreaterThan(10);
  });

  it("tapers from a bright, wide head to a thin, dim tail", () => {
    const snake = createSnake({ columns: 40, rows: 30, seed: 1 });
    run(snake, 1);
    const body = snake.body();
    const head = body[0];
    const tail = body.at(-1);
    expect(head && tail).toBeTruthy();
    expect(head?.radius ?? 0).toBeGreaterThan((tail?.radius ?? 0) * 3);
    expect(head?.heat).toBe(1);
    expect(tail?.heat ?? 1).toBeLessThan(0.5);
    expect(tail?.arc ?? 0).toBeGreaterThan(START_LENGTH - 1);
  });

  it("turns at a limited rate instead of snapping", () => {
    const snake = createSnake({ columns: 40, rows: 30, seed: 2 });
    snake.start();
    const before = snake.heading();
    snake.steer(before + Math.PI / 2);
    snake.update(0.1);
    expect(angleDelta(before, snake.heading())).toBeCloseTo(TURN_RATE * 0.1);
    run(snake, 1);
    expect(angleDelta(before, snake.heading())).toBeCloseTo(Math.PI / 2);
  });

  it("grows and scores when the head reaches the food", () => {
    const snake = createSnake({ columns: 40, rows: 30, seed: 3 });
    snake.start();
    const length = snake.body().length;
    const events = run(snake, 30, chaseFood(snake, 40, 30));
    expect(events).toContain("eat");
    expect(snake.score()).toBeGreaterThan(0);
    run(snake, 1);
    expect(snake.body().length).toBeGreaterThan(length);
  });

  it("wraps through the walls instead of ending the run", () => {
    const snake = createSnake({ columns: 40, rows: 20, seed: 4 });
    snake.start();
    snake.steer(0);
    const cols = new Set<number>();
    run(snake, 6, () => cols.add(snake.head().col));
    expect(snake.status()).toBe("playing");
    expect(cols.has(39)).toBe(true);
    expect(cols.has(0)).toBe(true);
    expect(Math.max(...cols)).toBeLessThan(40);
  });

  it("ends the run when the head turns into its own body", () => {
    const snake = createSnake({ columns: 60, rows: 60, seed: 5 });
    snake.start();
    const events = run(snake, 10, () =>
      snake.steer(snake.heading() + Math.PI / 2),
    );
    expect(events.at(-1)).toBe("crash");
    expect(snake.status()).toBe("over");
    const score = snake.score();
    snake.start();
    expect(snake.status()).toBe("playing");
    expect(snake.score()).toBe(0);
    expect(score).toBe(0);
  });

  it("keeps the head on the board after a resize", () => {
    const snake = createSnake({ columns: 60, rows: 40, seed: 6 });
    run(snake, 2);
    snake.resize(12, 10);
    const head = snake.head();
    expect(head.row).toBeLessThan(10);
    expect(head.col).toBeLessThan(12);
    const food = snake.food();
    expect(food.row).toBeLessThan(10);
    expect(food.col).toBeLessThan(12);
  });

  it("moves slower when motion is reduced", () => {
    const fast = createSnake({ columns: 60, rows: 60, seed: 7 });
    const slow = createSnake({
      columns: 60,
      rows: 60,
      seed: 7,
      isReducedMotion: true,
    });
    fast.start();
    slow.start();
    const [fastStart, slowStart] = [fast.body()[0], slow.body()[0]];
    fast.update(0.1);
    slow.update(0.1);
    const moved = (snake: Snake, start: typeof fastStart) =>
      Math.hypot(
        (snake.body()[0]?.x ?? 0) - (start?.x ?? 0),
        (snake.body()[0]?.y ?? 0) - (start?.y ?? 0),
      );
    expect(moved(slow, slowStart)).toBeLessThan(moved(fast, fastStart));
  });
});
