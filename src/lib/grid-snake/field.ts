import { type Cell, createRandom, type Sample, wrap } from "./snake";

export const RAMP = " .'!:;toS%X8#@";
export const LEVELS = 32;
export const FOOD = 255;
const MIN_HEAT = 0.07;
const BLOOM_RADIUS = 2;

export interface Frame {
  levels: Uint8Array;
  glyphs: Uint8Array;
  glow: Float32Array;
}

export interface FieldOptions {
  columns: number;
  rows: number;
  seed?: number;
}

export interface FieldInput {
  body: readonly Sample[];
  food: Cell | null;
  time: number;
  isAnimated: boolean;
}

export interface Field {
  readonly columns: number;
  readonly rows: number;
  readonly heat: Float32Array;
  compute: (input: FieldInput) => Frame;
}

interface Spark {
  index: number;
  glyph: number;
  until: number;
}

export function levelOf(value: number) {
  if (value < 0.03) return 0;
  return Math.min(LEVELS, Math.ceil(value * LEVELS));
}

export function glyphOf(heat: number, index: number) {
  const steps = RAMP.length - 1;
  const jitter = ((index * 2_654_435_761) >>> 30) % 3;
  const base = Math.round(heat * steps);
  return Math.max(1, Math.min(steps, base + jitter - 1));
}

export function rasterize(
  body: readonly Sample[],
  columns: number,
  rows: number,
  heat: Float32Array,
) {
  heat.fill(0);
  for (const sample of body) {
    const r = sample.radius;
    const r2 = r * r;
    const top = Math.floor(sample.y - r);
    const bottom = Math.floor(sample.y + r);
    const left = Math.floor(sample.x - r);
    const right = Math.floor(sample.x + r);
    for (let row = top; row <= bottom; row += 1) {
      const dy = row + 0.5 - sample.y;
      const offset = wrap(row, rows) * columns;
      for (let col = left; col <= right; col += 1) {
        const dx = col + 0.5 - sample.x;
        const d2 = dx * dx + dy * dy;
        if (d2 >= r2) continue;
        const value = sample.heat * Math.sqrt(1 - d2 / r2);
        const index = offset + wrap(col, columns);
        if (value > (heat[index] ?? 0)) heat[index] = value;
      }
    }
  }
}

function blurRows(
  from: Float32Array,
  to: Float32Array,
  columns: number,
  rows: number,
) {
  const width = BLOOM_RADIUS * 2 + 1;
  for (let row = 0; row < rows; row += 1) {
    const offset = row * columns;
    let sum = 0;
    for (let k = -BLOOM_RADIUS; k <= BLOOM_RADIUS; k += 1) {
      sum += from[offset + wrap(k, columns)] ?? 0;
    }
    for (let col = 0; col < columns; col += 1) {
      to[offset + col] = sum / width;
      sum -= from[offset + wrap(col - BLOOM_RADIUS, columns)] ?? 0;
      sum += from[offset + wrap(col + BLOOM_RADIUS + 1, columns)] ?? 0;
    }
  }
}

function blurColumns(
  from: Float32Array,
  to: Float32Array,
  columns: number,
  rows: number,
) {
  const width = BLOOM_RADIUS * 2 + 1;
  for (let col = 0; col < columns; col += 1) {
    let sum = 0;
    for (let k = -BLOOM_RADIUS; k <= BLOOM_RADIUS; k += 1) {
      sum += from[wrap(k, rows) * columns + col] ?? 0;
    }
    for (let row = 0; row < rows; row += 1) {
      to[row * columns + col] = sum / width;
      sum -= from[wrap(row - BLOOM_RADIUS, rows) * columns + col] ?? 0;
      sum += from[wrap(row + BLOOM_RADIUS + 1, rows) * columns + col] ?? 0;
    }
  }
}

export function createField({ columns, rows, seed }: FieldOptions): Field {
  const size = columns * rows;
  const heat = new Float32Array(size);
  const glow = new Float32Array(size);
  const scratch = new Float32Array(size);
  const levels = new Uint8Array(size);
  const glyphs = new Uint8Array(size);
  const random = createRandom(seed ?? 1);
  let sparks: Spark[] = [];

  function updateSparks(time: number) {
    sparks = sparks.filter((spark) => spark.until > time);
    const wanted = Math.max(2, Math.round(size / 260));
    while (sparks.length < wanted) {
      sparks.push({
        index: Math.floor(random() * size),
        glyph: 1 + Math.floor(random() * 4),
        until: time + 0.15 + random() * 0.9,
      });
    }
  }

  return {
    columns,
    rows,
    heat,
    compute({ body, food, time, isAnimated }) {
      rasterize(body, columns, rows, heat);
      const foodIndex = food ? food.row * columns + food.col : -1;
      if (foodIndex >= 0) {
        const pulse = isAnimated ? 0.75 + 0.25 * Math.sin(time * 6) : 0.9;
        heat[foodIndex] = Math.max(heat[foodIndex] ?? 0, pulse);
      }
      blurRows(heat, scratch, columns, rows);
      blurColumns(scratch, glow, columns, rows);
      blurRows(glow, scratch, columns, rows);
      blurColumns(scratch, glow, columns, rows);
      for (let index = 0; index < size; index += 1) {
        const value = heat[index] ?? 0;
        if (value >= MIN_HEAT) {
          levels[index] = levelOf(value);
          glyphs[index] = glyphOf(value, index);
        } else {
          levels[index] = 0;
          glyphs[index] = 0;
        }
      }
      if (isAnimated) {
        updateSparks(time);
        for (const spark of sparks) {
          if (levels[spark.index] !== 0) continue;
          glyphs[spark.index] = spark.glyph;
        }
      }
      if (foodIndex >= 0) {
        levels[foodIndex] = FOOD;
        glyphs[foodIndex] = 0;
      }
      return { levels, glyphs, glow };
    },
  };
}
