import { expect, it } from "vitest";

import {
  type Board,
  busyCount,
  createBoard,
  type Game,
  monthProgress,
  neighborsOf,
  openDay,
  startGame,
  sweepDays,
  toggleMark,
} from "./board";
import { levelOf } from "./levels";

function boardWith(meetings: string[], hasFreeWeekends = false): Board {
  return {
    first: "2026-12-01",
    last: "2027-01-31",
    today: "2026-12-17",
    meetings: new Map(meetings.map((date) => [date, "Standup"])),
    hasFreeWeekends,
  };
}

function closedGame(board: Board): Game {
  return {
    board,
    opened: new Set(),
    marked: new Set(),
    status: "playing",
    hit: null,
    waves: new Map(),
  };
}

it("counts neighbors across weeks and months but not across the week's edges", () => {
  const board = boardWith([]);
  expect(neighborsOf(board, "2026-12-16")).toEqual([
    "2026-12-08",
    "2026-12-09",
    "2026-12-10",
    "2026-12-15",
    "2026-12-17",
    "2026-12-22",
    "2026-12-23",
    "2026-12-24",
  ]);
  expect(neighborsOf(board, "2026-12-26")).toEqual([
    "2026-12-18",
    "2026-12-19",
    "2026-12-25",
    "2027-01-01",
    "2027-01-02",
  ]);
  expect(neighborsOf(board, "2026-12-01")).toEqual([
    "2026-12-02",
    "2026-12-07",
    "2026-12-08",
    "2026-12-09",
  ]);
});

it("keeps today and its neighbors free and places every meeting on the board", () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const level = levelOf("full-time");
    const board = createBoard({ level, today: "2026-12-17", seed });
    expect(board.meetings.size).toBe(level.meetings);
    expect(board.first).toBe("2026-12-01");
    expect(board.last).toBe("2027-02-28");
    for (const date of ["2026-12-17", ...neighborsOf(board, "2026-12-17")]) {
      expect(board.meetings.has(date)).toBe(false);
    }
    for (const date of board.meetings.keys()) {
      const day = new Date(`${date}T00:00:00Z`).getUTCDay();
      expect(day === 0 || day === 6).toBe(false);
    }
  }
});

it("deals the same board for the same seed", () => {
  const level = levelOf("overtime");
  const a = createBoard({ level, today: "2026-12-17", seed: 9 });
  const b = createBoard({ level, today: "2026-12-17", seed: 9 });
  expect([...a.meetings]).toEqual([...b.meetings]);
});

it("opens today and floods out from it, and opens free weekends", () => {
  const board = boardWith(["2026-12-01", "2027-01-27"], true);
  const game = startGame(board);
  expect(game.opened.has("2026-12-17")).toBe(true);
  expect(game.opened.has("2026-12-31")).toBe(true);
  expect(game.opened.has("2026-12-05")).toBe(true);
  expect(game.opened.has("2026-12-01")).toBe(false);
  expect(busyCount(board, "2026-12-02")).toBe(1);
});

it("loses on a meeting and wins once every free day is open", () => {
  const board = {
    ...boardWith(["2026-12-01", "2026-12-02", "2026-12-03"]),
    last: "2026-12-06",
  };
  let game = closedGame(board);
  const lost = openDay(game, "2026-12-02");
  expect(lost.status).toBe("lost");
  expect(lost.hit).toBe("2026-12-02");

  game = toggleMark(game, "2026-12-02");
  expect(openDay(game, "2026-12-02")).toBe(game);
  game = openDay(game, "2026-12-04");
  game = openDay(game, "2026-12-05");
  expect(game.status).toBe("playing");
  game = openDay(game, "2026-12-06");
  expect(game.status).toBe("won");
  expect([...game.marked].sort()).toEqual([
    "2026-12-01",
    "2026-12-02",
    "2026-12-03",
  ]);
});

it("sweeps a range, skipping marked days, and loses on an unmarked meeting inside it", () => {
  const board = boardWith(["2026-12-08", "2026-12-23"]);
  const game = toggleMark(closedGame(board), "2026-12-08");
  const swept = sweepDays(game, "2026-12-10", "2026-12-07");
  expect(swept.status).toBe("playing");
  expect(swept.opened.has("2026-12-07")).toBe(true);
  expect(swept.opened.has("2026-12-10")).toBe(true);
  expect(swept.opened.has("2026-12-08")).toBe(false);

  const hit = sweepDays(game, "2026-12-21", "2026-12-25");
  expect(hit.status).toBe("lost");
  expect(hit.hit).toBe("2026-12-23");
  expect(hit.opened.size).toBe(0);
});

it("does not mark an open day", () => {
  const game = startGame(boardWith(["2026-12-01"]));
  expect(toggleMark(game, "2026-12-17")).toBe(game);
});

it("reports each month's progress", () => {
  const game = startGame(boardWith(["2026-12-01"]));
  const [december, january] = monthProgress(game);
  expect(december).toMatchObject({ month: "2026-12", free: 30 });
  expect(january).toMatchObject({ month: "2027-01", free: 31 });
  expect(december?.opened).toBeGreaterThan(0);
});
