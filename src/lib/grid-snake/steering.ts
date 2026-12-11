export type Direction = "up" | "down" | "left" | "right";

const VECTORS: Record<Direction, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};

export function angleOf(held: ReadonlySet<Direction>, pressed?: Direction) {
  let x = 0;
  let y = 0;
  for (const direction of held) {
    x += VECTORS[direction][0];
    y += VECTORS[direction][1];
  }
  if (x === 0 && y === 0) {
    if (!pressed) return null;
    [x, y] = VECTORS[pressed];
  }
  return Math.atan2(y, x);
}
