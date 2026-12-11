import { expect, it } from "vitest";

import { angleOf, type Direction } from "./steering";

const held = (...directions: Direction[]) => new Set(directions);

it("points where the held arrows point, diagonals included", () => {
  expect(angleOf(held("right"))).toBeCloseTo(0);
  expect(angleOf(held("up"))).toBeCloseTo(-Math.PI / 2);
  expect(angleOf(held("right", "down"))).toBeCloseTo(Math.PI / 4);
});

it("follows the arrow still held after the other half of a diagonal is let go", () => {
  expect(angleOf(held("right"))).toBeCloseTo(0);
  expect(angleOf(held())).toBeNull();
});

it("takes the newest arrow when opposite arrows cancel out", () => {
  expect(angleOf(held("left", "right"), "left")).toBeCloseTo(Math.PI);
  expect(angleOf(held("left", "right"))).toBeNull();
});
