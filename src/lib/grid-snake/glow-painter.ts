import { colorAt } from "./palette";

const SHADES = 64;
const STRENGTH = 1.5;

export interface GlowPainter {
  paint: (glow: Float32Array) => void;
}

const shades = Array.from({ length: SHADES + 1 }, (_, shade) => {
  const value = shade / SHADES;
  const [r, g, b] = colorAt(0.3 + value * 0.5);
  return [r, g, b, Math.round(Math.min(1, value * 1.1) * 200)] as const;
});

export function createGlowPainter(
  canvas: HTMLCanvasElement,
  columns: number,
  rows: number,
): GlowPainter {
  canvas.width = columns;
  canvas.height = rows;
  const context = canvas.getContext("2d");
  const image = context?.createImageData(columns, rows);
  return {
    paint(glow) {
      if (!context || !image) return;
      const { data } = image;
      for (let index = 0; index < glow.length; index += 1) {
        const value = Math.min(1, (glow[index] ?? 0) * STRENGTH);
        const shade = shades[Math.round(value * SHADES)] ?? shades[0];
        const offset = index * 4;
        data[offset] = shade?.[0] ?? 0;
        data[offset + 1] = shade?.[1] ?? 0;
        data[offset + 2] = shade?.[2] ?? 0;
        data[offset + 3] = shade?.[3] ?? 0;
      }
      context.putImageData(image, 0, 0);
    },
  };
}
