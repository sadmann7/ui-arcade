// @vitest-environment jsdom
import { createController } from "@ui-sdk/core";
import { checkDirection, checkServer, mount } from "@ui-sdk/core/testing";
import { expect, it, vi } from "vitest";

import { levels } from "@/lib/kanban-push/levels";

import { board, type BoardController } from "./board";

const markup = `<root>
  <row id="first">
    <cell value="5" row="1" col="0"></cell>
    <cell value="6" row="1" col="1"><card value="Fix login">Fix login</card></cell>
    <cell value="7" row="1" col="2"></cell>
  </row>
  <row id="second">
    <cell value="17" row="3" col="2"><card value="Ship icons">Ship icons</card></cell>
    <cell value="18" row="3" col="3"></cell>
    <cell value="19" row="3" col="4"></cell>
  </row>
</root>`;

function options() {
  return {
    controller: createController<BoardController>(),
    cards: levels[0].cards,
    level: levels[0],
    selected: null,
    onSelect: vi.fn(),
    onUndo: vi.fn(),
    onPush: vi.fn<(from: number, to: number) => boolean>(() => false),
  };
}

it("renders a grid on the server and mirrors arrow navigation", async () => {
  expect(checkServer(board, options(), markup)).toContain('role="grid"');
  await checkDirection(board, options(), markup);
});

it("keeps selection after a rejected drag and checks where the pointer lifts", async () => {
  const props = { ...options(), selected: 6 };
  const view = mount(board, props, markup);
  const hit = document.elementFromPoint;
  try {
    const card = view.part("card", "Ship icons");
    if (!card) throw new Error("Missing task");
    const cells = [...view.root.querySelectorAll('[role="gridcell"]')];
    for (const [index, cell] of cells.entries()) {
      cell.getBoundingClientRect = () =>
        new DOMRect(index * 100, 100, 100, 100);
    }
    card.getBoundingClientRect = () => new DOMRect(300, 100, 100, 100);
    document.elementFromPoint = (x) => cells[Math.floor(x / 100)] ?? null;
    const send = (type: string, clientX: number) =>
      card.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          pointerType: "mouse",
          isPrimary: true,
          pointerId: 1,
          buttons: type === "pointerup" ? 0 : 1,
          clientX,
          clientY: 150,
        }),
      );
    send("pointerdown", 350);
    send("pointermove", 550);
    await view.settle();
    send("pointerup", 550);
    expect(props.onPush).toHaveBeenCalledWith(17, 19);
    expect(document.activeElement).toBe(view.part("cell", "6"));

    send("pointerdown", 350);
    send("pointermove", 450);
    await view.settle();
    expect(view.state.moving?.lists["18"]).toContain("Ship icons");
    send("pointerup", 700);
    expect(props.onPush).toHaveBeenCalledTimes(1);
  } finally {
    document.elementFromPoint = hit;
    view.unmount();
  }
});
