import {
  createGridFocus,
  createTransfer,
  definePrimitive,
  type GridCell,
  type TransferDraft,
  type TransferLists,
} from "@ui-sdk/core";

import {
  firstCard,
  type Level,
  locationName,
  lockedColumn,
  neighbor,
  obstruction,
  position,
  size,
  steps,
} from "@/lib/kanban-push/puzzle";

export const tasks = [
  "Fix login",
  "Ship icons",
  "Add search",
  "Write docs",
  "Cut release",
];

export interface BoardController {
  focusCell: (cell: number) => void;
}

interface BoardOptions {
  controller: BoardController;
  level: Level;
  cards: number[];
  selected: number | null;
  onSelect: (cell: number | null) => void;
  onPush: (from: number, to: number) => boolean;
  onUndo: () => void;
}

interface BoardState {
  lists: TransferLists;
  moving: TransferDraft | null;
  active: GridCell | null;
  selected: number | null;
}

function lists(cards: number[]): TransferLists {
  return Object.fromEntries(
    Array.from({ length: size * size }, (_, cell) => {
      const task = tasks[cards.indexOf(cell)];
      return [String(cell), task ? [task] : []];
    }),
  );
}

export const board = definePrimitive({
  name: "kanban-push",
  options: {
    level: "value",
    cards: "list",
    selected: "value",
    onSelect: "callback",
    onPush: "action",
    onUndo: "callback",
    controller: "value",
  },
  state: ({ level, cards, selected }: BoardOptions): BoardState => ({
    lists: lists(cards),
    moving: null,
    active: position(firstCard(level)),
    selected,
  }),
  sync: ({ cards, selected }) => ({ lists: lists(cards), selected }),
  api: (context) => {
    const grid = createGridFocus(context, {
      key: "active",
      rows: () => size,
      cols: () => size,
    });

    // Transfer can report the last pointermove even when the pointer is released elsewhere.
    let release: number | undefined;
    function bindRelease(el: HTMLElement) {
      const view = el.ownerDocument.defaultView;
      function onRelease(event: PointerEvent) {
        if (!context.store.get().moving?.pointer) return;
        const hit = el.ownerDocument
          .elementFromPoint(event.clientX, event.clientY)
          ?.closest('[role="gridcell"]');
        const target = hit && grid.placeOf(hit);
        release = target ? target.row * size + target.col : undefined;
      }
      view?.addEventListener("pointerup", onRelease, true);
      return () => view?.removeEventListener("pointerup", onRelease, true);
    }

    const transfer = createTransfer(context, {
      key: "lists",
      draft: "moving",
      disabled: (key) => {
        const { level, cards } = context.options();
        const cell = cards[tasks.indexOf(key)];
        return (
          cell === undefined ||
          cell % size === lockedColumn(level, cards) ||
          level.goals.includes(cell)
        );
      },
      listLabel: (list) => locationName(Number(list)),
      message: ({ type, key, list }) => {
        if (type === "grab") return `Moving ${key}.`;
        if (type === "move") return list;
        if (type === "cancel") return "Move canceled.";
        return "";
      },
      set: (_, { from, to, reason }) => {
        const { selected, onPush } = context.options();
        const origin = Number(from);
        const destination = Number(to);
        if (reason === "drag" && release !== destination) {
          grid.focus(position(selected ?? origin));
          return false;
        }
        const moved = onPush(origin, destination);
        grid.focus(position(moved ? destination : (selected ?? origin)));
        return moved;
      },
    });

    function push(from: number, to: number) {
      const { cards, level, onPush } = context.options();
      const key = tasks[cards.indexOf(from)];
      if (!key || obstruction(level, cards, from, to)) {
        onPush(from, to);
        return;
      }
      transfer.move(key, String(to), 0);
    }

    function activate(cell: number) {
      const { selected, cards, onSelect } = context.options();
      if (selected !== null && !cards.includes(cell)) {
        push(selected, cell);
        return;
      }
      grid.focus(position(cell));
      onSelect(selected === cell ? null : cell);
    }

    function keydown(event: KeyboardEvent, cell: number) {
      const { selected, onSelect, onUndo } = context.options();
      if (event.altKey || event.ctrlKey || event.metaKey) {
        if (grid.keydown(event) && selected !== null) onSelect(null);
        return;
      }
      if (context.store.get().moving) {
        if (event.key === "Escape" || event.key === "Tab") transfer.cancel();
        return;
      }
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        if (!event.repeat) activate(cell);
      } else if (event.key.toLowerCase() === "z") {
        event.preventDefault();
        onUndo();
      } else if (selected !== null && Object.hasOwn(steps, event.key)) {
        event.preventDefault();
        const step = steps[event.key as keyof typeof steps];
        push(selected, neighbor(selected, step));
      } else {
        if (
          selected !== null &&
          (event.key === "Escape" ||
            event.key === "Tab" ||
            ["Home", "End", "PageUp", "PageDown"].includes(event.key))
        )
          onSelect(null);
        grid.keydown(event);
      }
    }

    return {
      bindRelease,
      startDrag(event: PointerEvent, key: string) {
        release = undefined;
        transfer.pointerdown(event, key);
      },
      grid,
      transfer,
      push,
      activate,
      keydown,
      focusCell: (cell: number) => grid.focus(position(cell)),
    };
  },
  slots: (slot) => ({
    root: slot({
      role: "grid",
      bind: (el, { api }) => api.bindRelease(el),
      keys: { none: "Each slot handles its own keys." },
    }),
    row: slot<{ id: string }>({ role: "row", props: { id: "string" } }),
    cell: slot<{ value: string; row: number; col: number }>({
      props: { value: "string", row: "number", col: "number" },
      role: "gridcell",
      focus: "roving",
      keys: [
        "ArrowUp",
        "ArrowRight",
        "ArrowDown",
        "ArrowLeft",
        "Home",
        "End",
        "PageUp",
        "PageDown",
        " ",
        "Enter",
        "Escape",
        "z",
      ],
      attrs: (state, { api, props, key }) => {
        const selected = state.moving
          ? Number(state.moving.from)
          : state.selected;
        const task = state.moving?.key;
        return {
          tabindex: api.grid.tabIndex(state, props),
          "aria-selected": String(selected === Number(key)),
          "data-over":
            task && state.moving?.lists[key]?.includes(task) ? "" : undefined,
        };
      },
      press: ({ api, key }) => api.activate(Number(key)),
      on: {
        keydown: (event, { api, key }) => api.keydown(event, Number(key)),
      },
      bind: (el, { api, key, props }) => {
        const stopFocus = api.grid.bind(el, props);
        const stopList = api.transfer.bindList(el, key);
        return () => {
          stopList();
          stopFocus();
        };
      },
    }),
    card: slot<{ value: string }>({
      props: { value: "string" },
      attrs: (state, { api, key }) => ({
        "data-dragging": api.transfer.dragging(state, key) ? "" : undefined,
      }),
      on: {
        pointerdown: (event, { api, key }) => api.startDrag(event, key),
      },
      bind: (el, { api, key }) => api.transfer.bindItem(el, key),
    }),
  }),
  agent: { actions: ["activate", "push"] },
});
