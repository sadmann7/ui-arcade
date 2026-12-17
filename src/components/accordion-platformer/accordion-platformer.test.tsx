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
import { afterEach, beforeAll, expect, it, vi } from "vitest";

import { AccordionPlatformer } from "./accordion-platformer";

const agent = createAgent();

beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    disconnect() {}
    unobserve() {}
  };
  Element.prototype.getAnimations = () => [];
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function button(name: RegExp) {
  return screen.getByRole("button", { name });
}

it("uses the same accordion triggers for shortcuts and Tab navigation", async () => {
  const user = userEvent.setup();
  render(<AccordionPlatformer />);
  const camp = button(/Camp/);
  const peak = button(/Peak/);
  expect(peak.getAttribute("aria-disabled")).toBe("true");
  fireEvent.keyDown(document, { key: "1", code: "Digit1", shiftKey: true });
  await user.keyboard("5");
  expect(camp.getAttribute("aria-expanded")).toBe("true");
  expect(peak.getAttribute("aria-expanded")).toBe("true");
  act(() => camp.focus());
  await user.keyboard(" ");
  expect(camp.getAttribute("aria-expanded")).toBe("false");
  await user.tab();
  expect(document.activeElement).toBe(button(/Brook/));
  await user.keyboard("{Enter}");
  expect(button(/Brook/).getAttribute("aria-expanded")).toBe("false");
  await user.keyboard("{Escape}");
  expect(document.activeElement).toBe(
    screen.getByRole("link", { name: "Gallery" }),
  );
});

it("switches a single accordion, opens the child and resets the level", async () => {
  const user = userEvent.setup();
  render(<AccordionPlatformer />);
  for (let i = 0; i < 5; i++) await user.click(button(/Next level/));
  expect(screen.queryByRole("button", { name: /Boost/ })).toBeNull();
  await user.keyboard("1");
  expect(button(/Thorn/).getAttribute("aria-expanded")).toBe("false");
  await user.keyboard("36");
  expect(button(/Trail/).getAttribute("aria-expanded")).toBe("false");
  expect(button(/Boost/).getAttribute("aria-expanded")).toBe("true");
  await user.keyboard("r");
  expect(button(/Thorn/).getAttribute("aria-expanded")).toBe("true");
  expect(screen.queryByRole("button", { name: /Boost/ })).toBeNull();
});

it("exposes named controls and panel actions to an agent", async () => {
  render(<AccordionPlatformer />);
  const entries = agent
    .snapshot()
    .filter(
      (item) =>
        !item.offPage &&
        item.component !== "more" &&
        item.component !== "closed",
    );
  const labels = entries.map((entry) => entry.label);
  expect(labels.every(Boolean)).toBe(true);
  expect(labels).toEqual(
    expect.arrayContaining([
      "Restart level",
      "Mute sound",
      "Next level",
      "Previous level",
      "Platforms",
      "Move left",
      "Move right",
      "Jump",
    ]),
  );
  const result = await act(() =>
    agent.act({ steps: [{ ref: "Platforms", action: "open", args: ["1"] }] }),
  );
  expect(result.ok, result.error?.message).toBe(true);
  expect(button(/Camp/).getAttribute("aria-expanded")).toBe("true");
});
