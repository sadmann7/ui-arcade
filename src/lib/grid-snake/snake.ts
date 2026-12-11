export interface Point {
  x: number;
  y: number;
}

export interface Cell {
  row: number;
  col: number;
}

export interface Sample {
  x: number;
  y: number;
  radius: number;
  heat: number;
  arc: number;
}

export type Status = "attract" | "playing" | "over";

export interface SnakeOptions {
  columns: number;
  rows: number;
  seed?: number;
  isReducedMotion?: boolean;
}

export interface Snake {
  readonly status: () => Status;
  readonly score: () => number;
  readonly head: () => Cell;
  readonly food: () => Cell;
  readonly body: () => readonly Sample[];
  readonly time: () => number;
  readonly heading: () => number;
  update: (seconds: number) => SnakeEvent | null;
  steer: (angle: number) => void;
  start: () => void;
  resize: (columns: number, rows: number) => void;
  reduceMotion: (isReduced: boolean) => void;
}

export type SnakeEvent = "eat" | "crash";

export const START_LENGTH = 24;
export const GROWTH = 3;
export const TURN_RATE = 5;
const SPACING = 0.4;
const TRAIL_STEP = 0.25;
const STEP = 1 / 120;
const EAT_DISTANCE = 2;

export function speedFor(score: number, isReducedMotion = false) {
  const speed = Math.min(8 + score * 0.25, 14);
  return isReducedMotion ? speed * 0.6 : speed;
}

export function radiusAt(along: number) {
  const head = 0.35 * Math.exp(-(((along - 0.05) / 0.06) ** 2));
  return 0.35 + 1.45 * (1 - along) + head;
}

export function heatAt(along: number) {
  return 0.42 + 0.58 * (1 - along) ** 1.4;
}

export function wrap(value: number, size: number) {
  return ((value % size) + size) % size;
}

export function wrapDelta(delta: number, size: number) {
  return delta - size * Math.round(delta / size);
}

export function angleDelta(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function columnName(col: number) {
  let name = "";
  let rest = col + 1;
  while (rest > 0) {
    const digit = (rest - 1) % 26;
    name = String.fromCharCode(65 + digit) + name;
    rest = Math.floor((rest - 1) / 26);
  }
  return name;
}

export function cellName({ row, col }: Cell) {
  return `${columnName(col)}${row + 1}`;
}

export function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export function createSnake(options: SnakeOptions): Snake {
  const random = createRandom(options.seed ?? Date.now());
  let isReducedMotion = options.isReducedMotion ?? false;
  let columns = options.columns;
  let rows = options.rows;
  let status: Status = "attract";
  let score = 0;
  let length = START_LENGTH;
  let heading = -0.4;
  let target = heading;
  let time = 0;
  let head: Point = { x: columns * 0.3, y: rows * 0.6 };
  let trail: Point[] = [];
  let body: Sample[] = [];
  let food: Cell = { row: 0, col: 0 };

  function layTrail() {
    trail = [];
    for (let arc = 0; arc <= length + 2; arc += TRAIL_STEP) {
      trail.push({
        x: head.x - Math.cos(heading) * arc,
        y: head.y - Math.sin(heading) * arc,
      });
    }
  }

  function distance(a: Point, b: Point) {
    return Math.hypot(
      wrapDelta(a.x - b.x, columns),
      wrapDelta(a.y - b.y, rows),
    );
  }

  function sampleBody() {
    const ripple = isReducedMotion ? 0.12 : 0.32;
    const samples: Sample[] = [];
    let index = 0;
    let walked = 0;
    let from = head;
    for (let arc = 0; arc <= length; arc += SPACING) {
      while (index < trail.length) {
        const to = trail[index] as Point;
        const span = Math.hypot(to.x - from.x, to.y - from.y);
        if (walked + span >= arc) break;
        walked += span;
        from = to;
        index += 1;
      }
      const to = trail[index] ?? from;
      const span = Math.hypot(to.x - from.x, to.y - from.y);
      const t = span > 0 ? Math.min((arc - walked) / span, 1) : 0;
      const x = from.x + (to.x - from.x) * t;
      const y = from.y + (to.y - from.y) * t;
      const along = arc / Math.max(length, 1);
      const nx = span > 0 ? -(to.y - from.y) / span : 0;
      const ny = span > 0 ? (to.x - from.x) / span : 0;
      const sway =
        ripple * along ** 1.2 * Math.sin(arc * 0.55 - time * 7.5) * 1.6;
      samples.push({
        x: x + nx * sway,
        y: y + ny * sway,
        radius: radiusAt(along),
        heat: heatAt(along),
        arc,
      });
    }
    return samples;
  }

  function placeFood() {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const cell = {
        row: Math.floor(random() * rows),
        col: Math.floor(random() * columns),
      };
      const center = { x: cell.col + 0.5, y: cell.row + 0.5 };
      if (distance(center, head) < 6) continue;
      if (body.some((sample) => distance(center, sample) < sample.radius + 1.5))
        continue;
      food = cell;
      return;
    }
    food = {
      row: Math.floor(random() * rows),
      col: Math.floor(random() * columns),
    };
  }

  function isClear(angle: number, reach: number) {
    const neck = neckLength();
    const probe = {
      x: head.x + Math.cos(angle) * reach,
      y: head.y + Math.sin(angle) * reach,
    };
    return !body.some(
      (sample) =>
        sample.arc > neck && distance(probe, sample) < sample.radius + 1.2,
    );
  }

  function autopilot() {
    const goal = { x: food.col + 0.5, y: food.row + 0.5 };
    const dx = wrapDelta(goal.x - head.x, columns);
    const dy = wrapDelta(goal.y - head.y, rows);
    const wanted = Math.atan2(dy, dx) + 0.35 * Math.sin(time * 0.9);
    const turn = angleDelta(heading, wanted);
    const options = [
      wanted,
      heading + turn * 0.4,
      heading,
      heading - 0.9,
      heading + 0.9,
    ];
    target = options.find((angle) => isClear(angle, 5)) ?? heading;
  }

  function neckLength() {
    return (Math.PI * speedFor(score, isReducedMotion)) / TURN_RATE + 2;
  }

  function hasCrashed() {
    const neck = neckLength();
    return body.some(
      (sample) =>
        sample.arc > neck &&
        distance(head, sample) < sample.radius * 0.6 + 0.25,
    );
  }

  function tick(seconds: number): SnakeEvent | null {
    time += seconds;
    if (status === "attract") autopilot();
    const turn = angleDelta(heading, target);
    const limit = TURN_RATE * seconds;
    heading += Math.max(-limit, Math.min(limit, turn));
    const speed = speedFor(score, isReducedMotion);
    head = {
      x: head.x + Math.cos(heading) * speed * seconds,
      y: head.y + Math.sin(heading) * speed * seconds,
    };
    const last = trail[0];
    if (!last || Math.hypot(head.x - last.x, head.y - last.y) >= TRAIL_STEP) {
      trail.unshift(head);
      const keep = Math.ceil((length + 2) / TRAIL_STEP) + 2;
      if (trail.length > keep) trail.length = keep;
    }
    body = sampleBody();
    const center = { x: food.col + 0.5, y: food.row + 0.5 };
    if (distance(head, center) < EAT_DISTANCE) {
      if (status === "playing") {
        score += 1;
        length += GROWTH;
      }
      placeFood();
      return status === "playing" ? "eat" : null;
    }
    if (status === "playing" && hasCrashed()) {
      status = "over";
      return "crash";
    }
    return null;
  }

  layTrail();
  body = sampleBody();
  placeFood();

  return {
    status: () => status,
    score: () => score,
    head: () => ({
      row: Math.floor(wrap(head.y, rows)),
      col: Math.floor(wrap(head.x, columns)),
    }),
    food: () => food,
    body: () => body,
    time: () => time,
    heading: () => heading,
    update(seconds) {
      if (status === "over") {
        time += seconds;
        return null;
      }
      let left = Math.min(seconds, 0.1);
      let event: SnakeEvent | null = null;
      while (left > 1e-6) {
        const slice = Math.min(STEP, left);
        left -= slice;
        const next = tick(slice);
        if (next === "crash") return next;
        event ??= next;
      }
      return event;
    },
    steer(angle) {
      if (status !== "playing") return;
      target = angle;
    },
    start() {
      score = 0;
      length = START_LENGTH;
      if (status === "over") {
        head = { x: columns * 0.3, y: rows * 0.6 };
        heading = -0.4;
        layTrail();
      }
      status = "playing";
      target = heading;
      body = sampleBody();
    },
    reduceMotion(isReduced) {
      isReducedMotion = isReduced;
    },
    resize(nextColumns, nextRows) {
      if (nextColumns === columns && nextRows === rows) return;
      columns = nextColumns;
      rows = nextRows;
      head = { x: wrap(head.x, columns), y: wrap(head.y, rows) };
      layTrail();
      body = sampleBody();
      placeFood();
    },
  };
}
