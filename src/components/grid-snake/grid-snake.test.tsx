// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAgent } from "@ui-sdk/react/agent";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";

import { GridSnake } from "./grid-snake";

declare global {
  var __UI_SDK_STRICT__: boolean | undefined;
}
globalThis.__UI_SDK_STRICT__ = true;

const said = vi.hoisted(() => [] as string[]);

vi.mock("@ui-sdk/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ui-sdk/core")>()),
  announce: (text: string) => said.push(text),
}));

beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = () => null;
  globalThis.ResizeObserver = class {
    constructor(private callback: ResizeObserverCallback) {}
    observe(target: Element) {
      this.callback(
        [
          {
            target,
            contentRect: { width: 825, height: 625 },
          } as unknown as ResizeObserverEntry,
        ],
        this,
      );
    }
    unobserve() {}
    disconnect() {}
  };
});

let isReduced = false;

beforeEach(() => {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)" ? isReduced : false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  said.length = 0;
  isReduced = false;
  localStorage.clear();
});

function head() {
  return screen.getByRole("gridcell", { name: "Snake head" });
}

function field() {
  const el = document.querySelector("[data-grid-snake-field]");
  if (!el) throw new Error("No field");
  return el;
}

it("fills the board with cells behind a grid whose one cell is the head", () => {
  render(<GridSnake seed={1} />);
  const grid = screen.getByRole("grid", { name: "Grid Snake" });
  expect(grid.getAttribute("aria-rowcount")).toBe("30");
  expect(grid.getAttribute("aria-colcount")).toBe("40");
  expect(field().getAttribute("aria-hidden")).toBe("true");
  expect(field().querySelectorAll(".row > *")).toHaveLength(1200);
  expect(head().getAttribute("tabindex")).toBe("0");
  expect(screen.getByText(/Arrow key or swipe to play/)).not.toBeNull();
});

it("takes over from attract mode on the first arrow and steers from the head", async () => {
  const user = userEvent.setup();
  render(<GridSnake seed={1} />);
  await user.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(head());
  expect(said.at(-1)).toMatch(/^Playing\. Food at [A-Z]+\d+\./);
  expect(screen.getByText(/Arrows, WASD or swipe steer/)).not.toBeNull();
  await user.keyboard("{w}{ArrowLeft}");
  expect(document.activeElement).toBe(head());
});

it("pauses with P and on blur, and Enter carries on", async () => {
  const user = userEvent.setup();
  render(<GridSnake seed={1} />);
  await user.keyboard("{ArrowDown}");
  await user.keyboard("p");
  expect(screen.getByRole("button", { name: "Resume" })).not.toBeNull();
  expect(said.at(-1)).toMatch(/^Paused/);
  await act(async () => head().focus());
  await user.keyboard("{Enter}");
  expect(screen.queryByRole("button", { name: "Resume" })).toBeNull();
  act(() => {
    window.dispatchEvent(new Event("blur"));
  });
  expect(screen.getByRole("button", { name: "Resume" })).not.toBeNull();
  await user.click(screen.getByRole("button", { name: "Resume" }));
  expect(screen.queryByRole("button", { name: "Resume" })).toBeNull();
  expect(document.activeElement).toBe(head());
});

it("resumes with P after a click outside the board left focus on the page", async () => {
  const user = userEvent.setup();
  render(<GridSnake seed={1} />);
  await user.keyboard("{ArrowRight}");
  act(() => head().blur());
  expect(screen.getByRole("button", { name: "Resume" })).not.toBeNull();
  expect(document.activeElement).toBe(document.body);
  await user.keyboard("p");
  expect(screen.queryByRole("button", { name: "Resume" })).toBeNull();
  expect(document.activeElement).toBe(head());
  await user.keyboard("{Escape}");
  expect(screen.getByRole("button", { name: "Resume" })).not.toBeNull();
});

it("pauses when focus leaves the board", async () => {
  const user = userEvent.setup();
  render(<GridSnake seed={1} />);
  await user.keyboard("{ArrowUp}");
  await user.tab({ shift: true });
  expect(screen.getByRole("button", { name: "Resume" })).not.toBeNull();
});

it("steers from a drag without letting the press take focus off the head", async () => {
  const user = userEvent.setup();
  render(<GridSnake seed={1} />);
  const stage = field().parentElement;
  if (!stage) throw new Error("No stage");
  stage.setPointerCapture = () => {};
  const drag = (x: number, y: number) => {
    const isDefault = fireEvent.pointerDown(stage, {
      button: 0,
      pointerId: 1,
      clientX: x,
      clientY: y,
    });
    fireEvent.pointerMove(stage, { pointerId: 1, clientX: x + 40, clientY: y });
    fireEvent.pointerUp(stage, { pointerId: 1 });
    return isDefault;
  };
  expect(drag(100, 100)).toBe(false);
  expect(said.at(-1)).toMatch(/^Playing/);
  expect(document.activeElement).toBe(head());
  expect(drag(200, 100)).toBe(false);
  expect(document.activeElement).toBe(head());
  await user.keyboard("{ArrowUp}");
  expect(screen.queryByRole("button", { name: "Resume" })).toBeNull();
});

it("mutes from the header without pausing the run, and remembers it", async () => {
  const user = userEvent.setup();
  render(<GridSnake seed={1} />);
  await user.keyboard("{ArrowRight}");
  const toggle = screen.getByRole("button", { name: "Sound" });
  expect(toggle.getAttribute("aria-pressed")).toBe("true");
  await user.click(toggle);
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
  expect(document.activeElement).toBe(head());
  expect(screen.queryByRole("button", { name: "Resume" })).toBeNull();
  expect(localStorage.getItem("grid-snake:muted")).toBe("true");
  cleanup();
  render(<GridSnake seed={1} />);
  expect(
    screen.getByRole("button", { name: "Sound" }).getAttribute("aria-pressed"),
  ).toBe("false");
});

it("starts audio when a tap ends, since a touch only counts as a gesture then", () => {
  const created = vi.fn();
  vi.stubGlobal(
    "AudioContext",
    class {
      state = "suspended";
      destination = {};
      constructor() {
        created();
      }
      createGain() {
        return { gain: { value: 0 }, connect() {} };
      }
      resume() {
        return Promise.resolve();
      }
      close() {
        return Promise.resolve();
      }
    },
  );
  render(<GridSnake seed={1} />);
  expect(created).not.toHaveBeenCalled();
  fireEvent.pointerUp(field(), { pointerId: 1, pointerType: "touch" });
  expect(created).toHaveBeenCalledOnce();
});

it("shows the best score kept from an earlier visit", () => {
  localStorage.setItem("grid-snake:best", "7");
  render(<GridSnake seed={1} />);
  const best = screen.getByText("Best").nextElementSibling;
  expect(best?.textContent).toBe("7");
});

it("stops its animation frame when it unmounts", () => {
  const cancel = vi.spyOn(window, "cancelAnimationFrame");
  const { unmount } = render(<GridSnake seed={1} />);
  unmount();
  expect(cancel).toHaveBeenCalled();
  expect(document.querySelector("[data-grid-snake-field]")).toBeNull();
});

it("lets an agent steer and pause through the board", async () => {
  const agent = createAgent();
  render(<GridSnake seed={1} />);
  const board = agent.snapshot().find((entry) => entry.label === "Grid Snake");
  expect(board).toBeDefined();
  expect(board?.actions).toEqual(expect.arrayContaining(["steer", "toggle"]));
});
