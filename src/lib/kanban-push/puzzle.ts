export const columns = ["Inbox", "Ready", "Doing", "Review", "Done"];
export const size = columns.length;
export const steps = {
  ArrowUp: -size,
  ArrowDown: size,
  ArrowLeft: -1,
  ArrowRight: 1,
};

export interface Level {
  name: string;
  par: number;
  cards: number[];
  goals: number[];
  blocked: number[];
  limits: Record<number, number>;
  lock?: number;
}

export function columnCount(cards: number[], col: number) {
  return cards.filter((cell) => cell % size === col).length;
}

export function lockedColumn(level: Level, cards: number[]) {
  return cards.some((cell) => level.goals.includes(cell))
    ? undefined
    : level.lock;
}

export function complete(level: Level, cards: number[]) {
  return cards.every((cell) => level.goals.includes(cell));
}

function adjacent(from: number, to: number) {
  if (to < 0 || to >= size * size) return false;
  const dx = Math.abs((from % size) - (to % size));
  const dy = Math.abs(Math.floor(from / size) - Math.floor(to / size));
  return dx + dy === 1;
}

export function neighbor(from: number, step: number) {
  const to = from + step;
  return adjacent(from, to) ? to : -1;
}

export function obstruction(
  level: Level,
  cards: number[],
  from: number,
  to: number,
) {
  if (!cards.includes(from)) return "Pick a card first.";
  if (level.goals.includes(from)) return "This card is already done.";
  if (to < 0 || to >= size * size)
    return "That push would send the card off the board. Try another direction or undo.";
  if (!adjacent(from, to))
    return "Push one slot at a time, straight across or up and down.";
  const col = to % size;
  const lock = lockedColumn(level, cards);
  if (from % size === lock || col === lock)
    return `Finish a card to unlock ${columns[lock]}.`;
  if (level.blocked.includes(to)) return "A blocked card is in the way.";
  if (cards.includes(to)) return "That slot already has a card.";
  const limit = level.limits[col];
  if (from % size !== col && limit && columnCount(cards, col) >= limit)
    return `${columns[col]} is at its WIP limit of ${limit}.`;
  const behind = neighbor(from, from - to);
  if (behind === -1)
    return "The card is against the edge. There’s no slot behind it to push from.";
  if (
    behind % size === lock ||
    level.blocked.includes(behind) ||
    cards.includes(behind)
  )
    return "Leave an empty slot behind the card to push from.";
  return null;
}

export function position(cell: number) {
  return { row: Math.floor(cell / size), col: cell % size };
}

export function locationName(cell: number) {
  const { row, col } = position(cell);
  return `${columns[col]}, row ${row + 1}`;
}

export function directions(level: Level, cards: number[], cell: number) {
  return Object.entries(steps)
    .filter(
      ([, step]) => !obstruction(level, cards, cell, neighbor(cell, step)),
    )
    .map(([key]) => key.slice(5).toLowerCase());
}

export function firstCard(level: Level) {
  return (
    level.cards.find((cell) => directions(level, level.cards, cell).length) ?? 0
  );
}
