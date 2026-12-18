// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAgent } from "@ui-sdk/react/agent";
import { afterEach, beforeAll, expect, it } from "vitest";

import { KanbanPush } from "./kanban-push";

declare global {
  var __UI_SDK_STRICT__: boolean | undefined;
}
globalThis.__UI_SDK_STRICT__ = true;

beforeAll(() => {
  HTMLElement.prototype.showPopover = function () {};
  HTMLElement.prototype.hidePopover = function () {};
  Element.prototype.getAnimations = () => [];
  Element.prototype.scrollIntoView = function () {};
  Element.prototype.checkVisibility = () => true;
  document.elementFromPoint = () => null;
  document.elementsFromPoint = () => [];
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

const agent = createAgent();

function cell(name: RegExp) {
  return screen.getByRole("gridcell", { name });
}

it("keeps one board tab stop and carries focus through selection, undo, delivery and advance", async () => {
  const user = userEvent.setup();
  render(<KanbanPush />);
  const board = screen.getByRole("grid", { name: "Kanban Push" });
  expect(board.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
  act(() => screen.getByRole("button", { name: "Restart level" }).focus());
  await user.tab();
  expect(document.activeElement).toBe(cell(/Fix login, Ready/));
  await user.keyboard(" {ArrowRight}{ArrowUp}");
  expect(document.activeElement).toBe(cell(/Fix login, Doing/));
  expect(document.activeElement?.getAttribute("aria-selected")).toBe("true");
  expect(screen.getByText(/blocked card is in the way/)).toBeTruthy();
  expect(screen.getByText("01")).toBeTruthy();
  await user.keyboard("z");
  expect(document.activeElement).toBe(cell(/Fix login, Ready/));
  await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
  expect(document.activeElement).toBe(cell(/Fix login, Done.*finished/));
  await user.keyboard(
    "{ArrowDown}{ArrowDown}{ArrowLeft}{ArrowLeft}{Enter}{ArrowRight}{ArrowRight}",
  );
  expect(screen.getByText("Level complete!")).toBeTruthy();
  await user.tab();
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Next level" }),
  );
  await user.keyboard("{Enter}");
  expect(screen.getByText("Change of plans")).toBeTruthy();
  expect(document.activeElement).toBe(cell(/Fix login, Doing/));
});

it("distinguishes a push past the edge from a tap several slots away", async () => {
  const user = userEvent.setup();
  render(<KanbanPush />);
  await user.click(cell(/Fix login/));
  await user.keyboard("{ArrowLeft}{ArrowLeft}");
  expect(screen.getByText(/off the board/, { selector: "p" })).toBeTruthy();
  await user.click(cell(/Empty, Done, row 1/));
  expect(
    screen.getByText(/Push one slot at a time/, { selector: "p" }),
  ).toBeTruthy();
});

it("announces why a finished card can't be selected", async () => {
  const user = userEvent.setup();
  render(<KanbanPush />);
  await user.click(cell(/Fix login/));
  await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight} ");
  const message = await screen.findByText(/Fix login is already in Done/);
  expect(message.closest('[aria-live="polite"]')).toBeTruthy();
  expect(cell(/Fix login, Done/).getAttribute("aria-selected")).toBe("false");
});

it("releases with Escape or Tab and restarts after tap moves", async () => {
  const user = userEvent.setup();
  render(<KanbanPush />);
  await user.click(cell(/Ship icons/));
  await user.click(cell(/Empty, Review, row 4/));
  expect(cell(/Ship icons, Review/)).toBeTruthy();
  await user.keyboard("{Escape}{ArrowLeft}");
  expect(document.activeElement).toBe(cell(/Empty, Doing, row 4/));
  await user.keyboard("{ArrowRight} ");
  await user.tab({ shift: true });
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Restart level" }),
  );
  expect(cell(/Ship icons/).getAttribute("aria-selected")).toBe("false");
  await user.keyboard("{Enter}");
  expect(cell(/Ship icons, Doing/)).toBeTruthy();
  expect(screen.getByText("00")).toBeTruthy();
});

it("names the controls and lets an agent play, undo, restart and mute", async () => {
  render(<KanbanPush />);
  const components = agent.snapshot().filter((entry) => !entry.offPage);
  for (const entry of components) expect(entry.label).toBeTruthy();
  const labels = components.map((entry) => entry.label);
  for (const label of [
    "Kanban Push",
    "Undo",
    "Restart level",
    "Sound",
    "Level 01 / 12",
  ])
    expect(labels).toContain(label);
  async function run(ref: string, action: string, args: number[] = []) {
    await act(async () => {
      const result = await agent.act({ steps: [{ ref, action, args }] });
      expect(result.ok, result.error?.message).toBe(true);
    });
  }
  await run("Kanban Push", "push", [6, 7]);
  expect(cell(/Fix login, Doing/)).toBeTruthy();
  await run("Undo", "press");
  expect(cell(/Fix login, Ready/)).toBeTruthy();
  await run("Restart level", "press");
  await run("Sound", "toggle");
  expect(
    screen.getByRole("button", { name: "Sound" }).getAttribute("aria-pressed"),
  ).toBe("false");
});
