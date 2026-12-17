import {
  addDays,
  addMonths,
  daysBetween,
  endOfMonth,
  startOfMonth,
  weekday,
} from "@ui-sdk/core/date";

import type { Level } from "./levels";

export type Status = "playing" | "won" | "lost";

export interface Board {
  first: string;
  last: string;
  today: string;
  meetings: Map<string, string>;
  hasFreeWeekends: boolean;
}

export interface Game {
  board: Board;
  opened: Set<string>;
  marked: Set<string>;
  status: Status;
  hit: string | null;
  waves: Map<string, number>;
}

const titles = [
  "Quick sync",
  "Circle back",
  "Alignment",
  "Standup",
  "Retro",
  "Kickoff",
  "1:1",
  "All-hands",
  "Roadmap review",
  "Brainstorm",
  "Status update",
  "Pre-meeting",
  "Debrief",
  "Offsite prep",
  "Lunch and learn",
  "Touch base",
  "Deep dive",
  "Town hall",
  "Planning",
  "Budget review",
  "Sync on the sync",
  "Vendor demo",
];

export function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function isWeekend(date: string) {
  const day = weekday(date);
  return day === 0 || day === 6;
}

export function daysOf(first: string, last: string) {
  const length = daysBetween(first, last) + 1;
  return Array.from({ length }, (_, index) => addDays(first, index));
}

export function isOnBoard(board: Board, date: string) {
  return date >= board.first && date <= board.last;
}

export function neighborsOf(board: Board, date: string) {
  const column = weekday(date);
  const offsets = [-7, 7];
  if (column > 0) offsets.push(-8, -1, 6);
  if (column < 6) offsets.push(-6, 1, 8);
  return offsets
    .map((offset) => addDays(date, offset))
    .filter((next) => isOnBoard(board, next))
    .sort();
}

export function busyCount(board: Board, date: string) {
  return neighborsOf(board, date).filter((next) => board.meetings.has(next))
    .length;
}

interface CreateBoardOptions {
  level: Level;
  today: string;
  seed: number;
}

export function createBoard({ level, today, seed }: CreateBoardOptions) {
  const first = startOfMonth(today);
  const last = endOfMonth(addMonths(first, level.months - 1));
  const shell: Board = {
    first,
    last,
    today,
    meetings: new Map(),
    hasFreeWeekends: level.hasFreeWeekends,
  };
  const safe = new Set([today, ...neighborsOf(shell, today)]);
  const candidates = daysOf(first, last).filter(
    (date) => !safe.has(date) && !(level.hasFreeWeekends && isWeekend(date)),
  );
  const random = createRandom(seed);
  const picked = candidates
    .map((date) => ({ date, order: random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, level.meetings)
    .map((entry) => entry.date)
    .sort();
  for (const date of picked) {
    const title = titles[Math.floor(random() * titles.length)];
    shell.meetings.set(date, title ?? "Meeting");
  }
  return shell;
}

export function freeDayCount(board: Board) {
  return daysBetween(board.first, board.last) + 1 - board.meetings.size;
}

function flood(
  board: Board,
  opened: Set<string>,
  marked: Set<string>,
  waves: Map<string, number>,
  start: string,
  startWave: number,
) {
  const queue: [string, number][] = [[start, startWave]];
  for (let item = queue.shift(); item; item = queue.shift()) {
    const [date, wave] = item;
    if (opened.has(date) || marked.has(date) || board.meetings.has(date)) {
      continue;
    }
    opened.add(date);
    waves.set(date, wave);
    if (busyCount(board, date) > 0) continue;
    for (const next of neighborsOf(board, date)) {
      if (!opened.has(next)) queue.push([next, wave + 1]);
    }
  }
}

function settle(game: Game): Game {
  if (game.status !== "playing") return game;
  if (game.opened.size < freeDayCount(game.board)) return game;
  return {
    ...game,
    status: "won",
    marked: new Set(game.board.meetings.keys()),
  };
}

export function startGame(board: Board): Game {
  const opened = new Set<string>();
  const marked = new Set<string>();
  const waves = new Map<string, number>();
  flood(board, opened, marked, waves, board.today, 0);
  if (board.hasFreeWeekends) {
    for (const date of daysOf(board.first, board.last)) {
      if (isWeekend(date) && !opened.has(date)) {
        opened.add(date);
        waves.set(date, 0);
      }
    }
  }
  return settle({
    board,
    opened,
    marked,
    status: "playing",
    hit: null,
    waves,
  });
}

export function canOpen(game: Game, date: string) {
  return (
    game.status === "playing" &&
    isOnBoard(game.board, date) &&
    !game.opened.has(date) &&
    !game.marked.has(date)
  );
}

export function openDay(game: Game, date: string): Game {
  return sweepDays(game, date, date);
}

export function sweepDays(game: Game, start: string, end: string): Game {
  const [from, to] = start <= end ? [start, end] : [end, start];
  const dates = daysOf(from, to).filter((date) => canOpen(game, date));
  if (dates.length === 0) return game;
  const hit = dates.find((date) => game.board.meetings.has(date));
  if (hit) {
    return { ...game, status: "lost", hit, waves: new Map([[hit, 0]]) };
  }
  const opened = new Set(game.opened);
  const waves = new Map<string, number>();
  dates.forEach((date, index) => {
    flood(game.board, opened, game.marked, waves, date, index);
  });
  return settle({ ...game, opened, waves });
}

export function toggleMark(game: Game, date: string): Game {
  if (
    game.status !== "playing" ||
    !isOnBoard(game.board, date) ||
    game.opened.has(date)
  ) {
    return game;
  }
  const marked = new Set(game.marked);
  if (marked.has(date)) marked.delete(date);
  else marked.add(date);
  return { ...game, marked, waves: new Map() };
}

export function meetingsLeft(game: Game) {
  return game.board.meetings.size - game.marked.size;
}

export interface MonthProgress {
  month: string;
  free: number;
  opened: number;
}

export function monthProgress(game: Game): MonthProgress[] {
  const months = new Map<string, MonthProgress>();
  for (const date of daysOf(game.board.first, game.board.last)) {
    const month = date.slice(0, 7);
    const entry = months.get(month) ?? { month, free: 0, opened: 0 };
    if (!game.board.meetings.has(date)) entry.free++;
    if (game.opened.has(date)) entry.opened++;
    months.set(month, entry);
  }
  return [...months.values()];
}
