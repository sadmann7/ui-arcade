import {
  createController,
  definePrimitive,
  type GridCell,
  selects,
} from "@ui-sdk/core";

import type { Direction } from "@/lib/grid-snake/steering";

export interface SnakeBoardController {
  moveHead: (cell: GridCell) => void;
  focusHead: () => void;
}

export interface SnakeBoardOptions {
  rows: number;
  columns: number;
  label?: string;
  onSteer?: (direction: Direction, isPressed: boolean) => void;
  onToggle?: () => void;
  onPause?: () => void;
  controller?: SnakeBoardController;
}

interface SnakeBoardState {
  head: GridCell;
  rows: number;
  columns: number;
}

const DIRECTIONS: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};

export function createSnakeBoardController() {
  return createController<SnakeBoardController>();
}

export function directionOf(key: string): Direction | undefined {
  return DIRECTIONS[key.length === 1 ? key.toLowerCase() : key];
}

export const snakeBoard = definePrimitive({
  name: "snake-board",
  options: {
    rows: "number",
    columns: "number",
    label: "string",
    onSteer: "callback",
    onToggle: "callback",
    onPause: "callback",
    controller: "value",
  },
  state: (options: SnakeBoardOptions): SnakeBoardState => ({
    head: { row: 0, col: 0 },
    rows: options.rows,
    columns: options.columns,
  }),
  sync: (options): Partial<SnakeBoardState> => ({
    rows: options.rows,
    columns: options.columns,
  }),
  api: (context) => {
    let cell: HTMLElement | null = null;
    return {
      label: () => context.options().label ?? "Snake head",
      moveHead: (head: GridCell) => {
        const current = context.store.get().head;
        if (current.row === head.row && current.col === head.col) return;
        context.store.set({ head });
      },
      focusHead: () => cell?.focus({ preventScroll: true }),
      steer: (direction: Direction) => {
        context.options().onSteer?.(direction, true);
        context.options().onSteer?.(direction, false);
      },
      toggle: () => context.options().onToggle?.(),
      keydown: (event: KeyboardEvent) => {
        if (event.metaKey || event.ctrlKey || event.altKey) return;
        const direction = directionOf(event.key);
        const { onSteer, onToggle, onPause } = context.options();
        if (direction) {
          event.preventDefault();
          if (!event.repeat) onSteer?.(direction, true);
          return;
        }
        if (event.key === "Enter" || event.key === " " || event.key === "p") {
          event.preventDefault();
          if (!event.repeat) onToggle?.();
          return;
        }
        if (event.key === "Escape") onPause?.();
      },
      keyup: (event: KeyboardEvent) => {
        const direction = directionOf(event.key);
        if (direction) context.options().onSteer?.(direction, false);
      },
      bindCell: (el: HTMLElement) => {
        cell = el;
        return () => {
          if (cell === el) cell = null;
        };
      },
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "grid",
      keys: { none: "Focus stays on the head cell, whose keydown steers." },
      selects: selects({ rows: [], columns: [] }),
      attrs: (state) => ({
        "aria-rowcount": String(state.rows),
        "aria-colcount": String(state.columns),
      }),
    }),
    row: slot({
      role: "row",
      selects: selects({ head: [] }),
      attrs: (state) => ({ "aria-rowindex": String(state.head.row + 1) }),
    }),
    cell: slot({
      role: "gridcell",
      focus: "tab-stop",
      selects: selects({ head: [] }),
      keys: [
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "w",
        "a",
        "s",
        "d",
        "Enter",
        " ",
        "p",
        "Escape",
      ],
      attrs: (state, { api }) => ({
        tabindex: "0",
        "aria-colindex": String(state.head.col + 1),
        "aria-label": api.label(),
      }),
      on: {
        keydown: (event, { api }) => api.keydown(event),
        keyup: (event, { api }) => api.keyup(event),
      },
      bind: (el, { api }) => api.bindCell(el),
    }),
  }),
  agent: { actions: ["steer", "toggle"] },
});
