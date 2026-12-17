// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { LEAD, notesOf } from "@/lib/toast-rhythm/song";

import { ToastRhythm } from "./toast-rhythm";

const START_DELAY = 0.12;
const notes = notesOf();
const first = notes[0];
const second = notes[1];

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      "setTimeout",
      "clearTimeout",
      "setInterval",
      "clearInterval",
      "requestAnimationFrame",
      "cancelAnimationFrame",
      "performance",
      "Date",
    ],
  });
  Element.prototype.getAnimations ??= () => [];
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  window.matchMedia ??= () =>
    ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }) as unknown as MediaQueryList;
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
});

function advanceTo(seconds: number) {
  const target = (seconds + START_DELAY) * 1000;
  act(() => {
    vi.advanceTimersByTime(Math.max(0, target - performance.now()));
  });
}

function start() {
  render(<ToastRhythm />);
  fireEvent.click(screen.getByRole("button", { name: "Clock in" }));
  return performance.now() / 1000;
}

it("shows each note as a real toast before its beat, then judges the key press", () => {
  if (!first || !second) throw new Error("The song has no notes.");
  const startedAt = start();
  advanceTo(startedAt + first.time - LEAD + 0.02);
  const region = screen.getByRole("region", { name: "Notifications" });
  const toast = within(region).getByRole("button", { name: "Accept" });
  expect(toast).not.toBeNull();
  expect(screen.getByRole("meter", { name: "Inbox" })).not.toBeNull();

  advanceTo(startedAt + first.time);
  fireEvent.keyDown(document.body, { key: "j" });
  expect(screen.getByText("Perfect")).not.toBeNull();
  expect(screen.getByText("Score").nextElementSibling?.textContent).toBe("300");

  advanceTo(startedAt + second.time + 0.01);
  const spam = within(region).getByRole("listitem", {
    name: "Rate your experience?",
  });
  fireEvent.click(within(spam).getByRole("button", { name: /Dismiss/ }));
  expect(screen.getByText("Score").nextElementSibling?.textContent).toBe("600");
});

it("buries the player once eight toasts go unanswered", () => {
  const startedAt = start();
  const eighth = notes[7];
  if (!eighth) throw new Error("The song is too short.");
  for (let time = 0; time <= eighth.time + 0.5; time += 0.1) {
    advanceTo(startedAt + time);
  }
  expect(
    screen.getByRole("heading", { name: "Inbox overflow" }),
  ).not.toBeNull();
  expect(screen.getByRole("button", { name: "Play again" })).toBe(
    document.activeElement,
  );
});

it("pauses on Escape, even from a focused toast, and resumes", () => {
  if (!first) throw new Error("The song has no notes.");
  const startedAt = start();
  advanceTo(startedAt + first.time - LEAD + 0.02);
  const toast = within(
    screen.getByRole("region", { name: "Notifications" }),
  ).getByRole("listitem");
  toast.focus();
  fireEvent.keyDown(toast, { key: "Escape" });
  expect(screen.getByRole("button", { name: "Resume" })).toBe(
    document.activeElement,
  );
  fireEvent.click(screen.getByRole("button", { name: "Resume" }));
  expect(screen.getByRole("button", { name: "Pause" })).not.toBeNull();
});
