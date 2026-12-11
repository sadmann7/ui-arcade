import { LEVELS } from "./field";

type Rgb = [number, number, number];

export const background: Rgb = [9, 15, 26];

const stops: [number, Rgb][] = [
  [0, background],
  [0.1, [58, 12, 18]],
  [0.25, [138, 18, 14]],
  [0.4, [214, 38, 16]],
  [0.55, [242, 88, 16]],
  [0.7, [255, 150, 30]],
  [0.82, [255, 208, 72]],
  [0.92, [255, 240, 190]],
  [1, [240, 245, 255]],
];

const slate: Rgb = [44, 54, 78];
const white: Rgb = [255, 255, 255];

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

export function colorAt(value: number): Rgb {
  const clamped = Math.min(Math.max(value, 0), 1);
  for (let index = 1; index < stops.length; index += 1) {
    const [at, color] = stops[index] as [number, Rgb];
    const [before, from] = stops[index - 1] as [number, Rgb];
    if (clamped <= at)
      return mix(from, color, (clamped - before) / (at - before));
  }
  return stops.at(-1)?.[1] ?? white;
}

export function inkAt(value: number): Rgb {
  if (value >= 0.86) return slate;
  return mix(colorAt(value), white, 0.5);
}

export function css([r, g, b]: Rgb, alpha = 1) {
  return alpha === 1 ? `rgb(${r} ${g} ${b})` : `rgb(${r} ${g} ${b} / ${alpha})`;
}

export interface Swatch {
  fill: string;
  ink: string;
  glow: string | null;
}

export const swatches: Swatch[] = Array.from(
  { length: LEVELS + 1 },
  (_, level) => {
    const value = level / LEVELS;
    const color = colorAt(value);
    return {
      fill: css(color),
      ink: css(inkAt(value)),
      glow: value >= 0.8 ? css(color, 0.6) : null,
    };
  },
);

export const sparkInk = css([96, 112, 140]);
export const foodFill = css([255, 236, 170]);
export const foodInk = css([120, 54, 0]);
export const foodGlow = css([255, 196, 64], 0.9);
