import { describe, expect, it } from "vitest";

import type { Sample } from "./snake";

import {
  createField,
  FOOD,
  glyphOf,
  levelOf,
  LEVELS,
  RAMP,
  rasterize,
} from "./field";
import { colorAt, inkAt } from "./palette";

function sample(x: number, y: number, radius = 1.5, heat = 1): Sample {
  return { x, y, radius, heat, arc: 0 };
}

describe("rasterize", () => {
  it("is hottest at the centre and cold outside the radius", () => {
    const heat = new Float32Array(10 * 10);
    rasterize([sample(5, 5)], 10, 10, heat);
    const at = (row: number, col: number) => heat[row * 10 + col] ?? 0;
    expect(at(4, 4)).toBeGreaterThan(0.8);
    expect(at(4, 4)).toBeGreaterThan(at(3, 3));
    expect(at(0, 0)).toBe(0);
    expect(at(5, 8)).toBe(0);
  });

  it("wraps a body that crosses an edge onto the other side", () => {
    const heat = new Float32Array(10 * 10);
    rasterize([sample(0.2, 5)], 10, 10, heat);
    expect(heat[5 * 10 + 9] ?? 0).toBeGreaterThan(0);
    expect(heat[5 * 10 + 0] ?? 0).toBeGreaterThan(0);
  });

  it("keeps the hottest sample where two overlap", () => {
    const heat = new Float32Array(10 * 10);
    rasterize([sample(5, 5, 1.5, 0.4), sample(5, 5, 1.5, 0.9)], 10, 10, heat);
    expect(heat[4 * 10 + 4] ?? 0).toBeGreaterThan(0.6);
  });
});

describe("ramp", () => {
  it("maps heat to more levels and denser glyphs", () => {
    expect(levelOf(0)).toBe(0);
    expect(levelOf(1)).toBe(LEVELS);
    expect(levelOf(0.5)).toBeLessThan(levelOf(0.9));
    const dim = glyphOf(0.15, 3);
    const hot = glyphOf(0.95, 3);
    expect(hot).toBeGreaterThan(dim);
    expect(RAMP[hot]).not.toBe(" ");
  });

  it("goes from red through orange and yellow to white", () => {
    const [red, orange, yellow, white] = [0.35, 0.55, 0.82, 1].map(colorAt);
    expect(red?.[0]).toBeGreaterThan((red?.[1] ?? 0) * 3);
    expect(orange?.[1]).toBeGreaterThan(red?.[1] ?? 0);
    expect(yellow?.[1]).toBeGreaterThan(orange?.[1] ?? 0);
    expect(Math.min(...(white ?? []))).toBeGreaterThan(230);
    expect(inkAt(1)).not.toEqual(inkAt(0.5));
  });
});

describe("field", () => {
  it("lights the body, marks the food and blooms past the edge", () => {
    const field = createField({ columns: 20, rows: 20 });
    const frame = field.compute({
      body: [sample(10, 10, 2)],
      food: { row: 2, col: 3 },
      time: 0,
      isAnimated: false,
    });
    expect(frame.levels[9 * 20 + 9]).toBeGreaterThan(LEVELS / 2);
    expect(frame.glyphs[9 * 20 + 9]).toBeGreaterThan(0);
    expect(frame.levels[2 * 20 + 3]).toBe(FOOD);
    const beyond = 9 * 20 + 13;
    expect(frame.levels[beyond]).toBe(0);
    expect(frame.glow[beyond] ?? 0).toBeGreaterThan(0);
    expect(frame.glow[17 * 20] ?? 0).toBe(0);
  });

  it("scatters a few dim sparks only in empty cells, and none without motion", () => {
    const field = createField({ columns: 40, rows: 40, seed: 3 });
    const input = {
      body: [sample(20, 20, 3)],
      food: null,
      time: 1,
    };
    const calm = field.compute({ ...input, isAnimated: false });
    const lit = (frame: typeof calm) =>
      [...frame.glyphs].filter(
        (glyph, index) => glyph > 0 && frame.levels[index] === 0,
      ).length;
    expect(lit(calm)).toBe(0);
    const sparkly = field.compute({ ...input, isAnimated: true });
    expect(lit(sparkly)).toBeGreaterThan(0);
    expect(lit(sparkly)).toBeLessThan(40);
  });
});
