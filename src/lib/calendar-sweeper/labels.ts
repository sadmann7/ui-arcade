import { busyCount, type Game, isOnBoard } from "./board";

const fullDate = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const shortDate = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const monthName = new Intl.DateTimeFormat("en-US", {
  month: "long",
  timeZone: "UTC",
});

function toUtc(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

export function formatFullDate(date: string) {
  return fullDate.format(toUtc(date));
}

export function formatShortDate(date: string) {
  return shortDate.format(toUtc(date));
}

export function formatMonth(month: string) {
  return monthName.format(toUtc(`${month}-01`));
}

export type DayKind =
  | "off-board"
  | "closed"
  | "open"
  | "marked"
  | "meeting"
  | "hit"
  | "wrong";

export function dayKind(game: Game, date: string): DayKind {
  if (!isOnBoard(game.board, date)) return "off-board";
  const isMeeting = game.board.meetings.has(date);
  if (game.status === "lost") {
    if (date === game.hit) return "hit";
    if (isMeeting) return game.marked.has(date) ? "marked" : "meeting";
    if (game.marked.has(date)) return "wrong";
  }
  if (game.status === "won" && isMeeting) return "meeting";
  if (game.opened.has(date)) return "open";
  if (game.marked.has(date)) return "marked";
  return "closed";
}

export function busyPhrase(count: number) {
  if (count === 0) return "free, no busy days nearby";
  return `${count} busy day${count === 1 ? "" : "s"} nearby`;
}

export function dayLabel(game: Game, date: string) {
  const base = formatFullDate(date);
  const title = game.board.meetings.get(date);
  switch (dayKind(game, date)) {
    case "off-board":
      return base;
    case "closed":
      return `${base}, unopened`;
    case "open":
      return `${base}, ${busyPhrase(busyCount(game.board, date))}`;
    case "marked":
      return `${base}, marked busy`;
    case "meeting":
      return `${base}, meeting: ${title}`;
    case "hit":
      return `${base}, double-booked: ${title}`;
    case "wrong":
      return `${base}, marked busy but was free`;
  }
}
