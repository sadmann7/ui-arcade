import type { Painter } from "./dom-painter";
import type { Field } from "./field";
import type { GlowPainter } from "./glow-painter";
import type { Cell, Snake, SnakeEvent } from "./snake";

export interface LoopStats {
  fps: number;
  frameMs: number;
  workMs: number;
  dropped: number;
  changed: number;
}

export interface LoopOptions {
  snake: Snake;
  field: Field;
  painter: Painter;
  glow: GlowPainter;
  isAnimated: boolean;
  onHead: (cell: Cell) => void;
  onEvent: (event: SnakeEvent) => void;
  onStats: (stats: LoopStats) => void;
}

const FRAME = 1000 / 60;

export function runLoop({
  snake,
  field,
  painter,
  glow,
  isAnimated,
  onHead,
  onEvent,
  onStats,
}: LoopOptions) {
  let frame = 0;
  let last = 0;
  let head = { row: -1, col: -1 };
  let windowStart = 0;
  let frames = 0;
  let work = 0;
  let dropped = 0;
  let changed = 0;

  function draw(now: number) {
    const seconds = last === 0 ? 0 : (now - last) / 1000;
    if (last !== 0 && now - last > FRAME * 1.5) dropped += 1;
    last = now;
    const started = performance.now();
    const event = snake.update(seconds);
    const status = snake.status();
    const frameData = field.compute({
      body: snake.body(),
      food: status === "over" ? null : snake.food(),
      time: snake.time(),
      isAnimated,
    });
    changed += painter.paint(frameData);
    glow.paint(frameData.glow);
    work += performance.now() - started;
    frames += 1;
    const next = snake.head();
    if (next.row !== head.row || next.col !== head.col) {
      head = next;
      onHead(next);
    }
    if (event) onEvent(event);
    if (windowStart === 0) windowStart = now;
    if (now - windowStart >= 1000) {
      const elapsed = now - windowStart;
      onStats({
        fps: (frames * 1000) / elapsed,
        frameMs: elapsed / frames,
        workMs: work / frames,
        dropped,
        changed: changed / frames,
      });
      windowStart = now;
      frames = 0;
      work = 0;
      dropped = 0;
      changed = 0;
    }
    if (status === "over") return;
    frame = requestAnimationFrame(draw);
  }

  frame = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(frame);
}
