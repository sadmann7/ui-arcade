import type { Floor, Level } from "./levels";

export const WIDTH = 1000;
export const HEIGHT = 520;
const HALF_FLOOR = 84;
const SPACING = 196;
export const STEP = 1 / 120;

export interface Surface {
  y: number;
  spikes: number;
  halfWidth: number;
}

export interface Input {
  direction: number;
  jump: boolean;
}

export function center(index: number) {
  return 108 + SPACING * index;
}

export function halfWidth(floor: Floor) {
  return floor.isBridge ? SPACING - HALF_FLOOR : HALF_FLOOR;
}

export function surfaces(level: Level, heights: number[]): Surface[] {
  return level.floors.map((floor, i) => {
    const height = heights[i] ?? 0;
    return {
      y: floor.top - height,
      halfWidth: halfWidth(floor),
      spikes: floor.hasSpikes ? Math.min(1, height / floor.lift) : 0,
    };
  });
}

export function start(ground: Surface[]) {
  return {
    x: center(0),
    y: ground[0]?.y ?? 0,
    vy: 0,
    floor: 0,
    ground,
    grace: 0,
    buffer: 0,
    facing: 1,
    gems: [] as number[],
    won: false,
  };
}

export type Game = ReturnType<typeof start>;
export type GameEvent =
  | "jump"
  | "land"
  | "gem"
  | "fall"
  | "spikes"
  | "win"
  | "missing";

export function step(game: Game, input: Input, ground: Surface[]): GameEvent[] {
  if (game.won) return [];
  const events: GameEvent[] = [];
  const previous = game.ground;
  game.ground = ground;
  const support = ground[game.floor];
  if (support) game.y = support.y;
  game.grace = support ? 10 : Math.max(0, game.grace - 1);
  game.buffer = input.jump ? 12 : Math.max(0, game.buffer - 1);
  if (game.grace && game.buffer) {
    game.vy = -606;
    game.grace = game.buffer = 0;
    game.floor = -1;
    events.push("jump");
  }

  const oldY = game.y;
  const oldFloor = game.floor;
  if (input.direction) game.facing = input.direction;
  game.x = Math.max(
    12,
    Math.min(WIDTH - 12, game.x + input.direction * 300 * STEP),
  );
  game.vy += 1620 * STEP;
  game.y += game.vy * STEP;
  game.floor = -1;

  for (const [i, floor] of ground.entries()) {
    const distance = Math.abs(game.x - center(i));
    if (distance > floor.halfWidth + 6) continue;
    if (
      game.floor === -1 &&
      game.vy >= 0 &&
      (oldFloor === i || oldY <= (previous[i]?.y ?? floor.y)) &&
      game.y >= floor.y
    ) {
      game.floor = i;
      game.y = floor.y;
      game.vy = 0;
      if (oldFloor !== i) events.push("land");
    }
    if (
      floor.spikes > 0.1 &&
      distance < floor.halfWidth &&
      game.y > floor.y - floor.spikes * 24 &&
      game.y <= floor.y + 4
    ) {
      Object.assign(game, start(ground), { gems: game.gems });
      return ["spikes"];
    }
    if (
      i > 0 &&
      i < 4 &&
      distance < 32 &&
      game.y <= floor.y &&
      game.y >= floor.y - 50 &&
      !game.gems.includes(i)
    ) {
      game.gems = [...game.gems, i];
      events.push("gem");
    }
    if (i === 4 && game.floor === i && oldFloor !== i) {
      game.won = game.gems.length === 3;
      events.push(game.won ? "win" : "missing");
    }
  }

  if (game.y > HEIGHT + 48) {
    Object.assign(game, start(ground), { gems: game.gems });
    return ["fall"];
  }
  return events;
}
