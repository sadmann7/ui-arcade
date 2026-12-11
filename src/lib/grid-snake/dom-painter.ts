import { FOOD, type Frame, LEVELS, RAMP } from "./field";
import { foodFill, foodGlow, foodInk, sparkInk, swatches } from "./palette";

export interface Painter {
  paint: (frame: Frame) => number;
  destroy: () => void;
}

export const FOOD_GLYPH = "*";

export function painterCss(scope: string) {
  const rules = swatches.map((swatch, level) => {
    const glow = swatch.glow ? `box-shadow:0 0 10px 2px ${swatch.glow};` : "";
    return `${scope} .l${level}{background:${swatch.fill};color:${swatch.ink};${glow}}`;
  });
  return [
    `${scope} .row{display:flex;height:var(--cell);contain:size layout style}`,
    `${scope} .row>*{flex:none;width:calc(var(--cell) - 2px);margin:1px;border-radius:2px}`,
    `${scope} .l0{background:transparent;color:${sparkInk}}`,
    ...rules.slice(1),
    `${scope} .food{background:${foodFill};color:${foodInk};box-shadow:0 0 10px 3px ${foodGlow};font-weight:700;animation:grid-snake-pulse 0.9s ease-in-out infinite alternate}`,
    `@keyframes grid-snake-pulse{from{box-shadow:0 0 4px 1px ${foodGlow}}to{box-shadow:0 0 14px 5px ${foodGlow}}}`,
    `@media (prefers-reduced-motion:reduce){${scope} .food{animation:none}}`,
  ].join("\n");
}

export function createDomPainter(
  container: HTMLElement,
  columns: number,
  rows: number,
): Painter {
  const size = columns * rows;
  const cells: HTMLElement[] = [];
  const texts: Text[] = [];
  const shown = new Uint16Array(size);
  const fragment = document.createDocumentFragment();
  const classNames = Array.from(
    { length: LEVELS + 1 },
    (_, level) => `l${level}`,
  );
  for (let row = 0; row < rows; row += 1) {
    const line = document.createElement("div");
    line.className = "row";
    for (let col = 0; col < columns; col += 1) {
      const cell = document.createElement("div");
      const text = document.createTextNode("");
      cell.className = "l0";
      cell.append(text);
      line.append(cell);
      cells.push(cell);
      texts.push(text);
    }
    fragment.append(line);
  }
  container.replaceChildren(fragment);

  return {
    paint({ levels, glyphs }) {
      let changed = 0;
      for (let index = 0; index < size; index += 1) {
        const level = levels[index] ?? 0;
        const glyph = glyphs[index] ?? 0;
        const code = (level << 4) | glyph;
        if (shown[index] === code) continue;
        shown[index] = code;
        changed += 1;
        const cell = cells[index] as HTMLElement;
        const text = texts[index] as Text;
        if (level === FOOD) {
          cell.className = "food";
          text.data = FOOD_GLYPH;
          continue;
        }
        cell.className = classNames[level] ?? "l0";
        text.data = glyph === 0 ? "" : (RAMP[glyph] ?? "");
      }
      return changed;
    },
    destroy() {
      container.replaceChildren();
    },
  };
}
