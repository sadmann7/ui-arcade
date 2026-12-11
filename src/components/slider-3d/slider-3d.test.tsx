// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";

import { getSlider3DAgent } from "@/lib/slider-3d/agent";
import { RELICS, type WorldState } from "@/lib/slider-3d/world";

import { Slider3D } from "./slider-3d";

declare global {
  var __UI_SDK_STRICT__: boolean | undefined;
}

const said: string[] = [];
const startWorld: { current: WorldState | null } = { current: null };

vi.mock("@ui-sdk/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ui-sdk/core")>()),
  announce: (text: string) => said.push(text),
}));

vi.mock("@/lib/slider-3d/world", async (importOriginal) => {
  const world = await importOriginal<typeof import("@/lib/slider-3d/world")>();
  return {
    ...world,
    createInitialWorld: () => startWorld.current ?? world.createInitialWorld(),
  };
});

const agent = getSlider3DAgent();

beforeAll(() => {
  globalThis.__UI_SDK_STRICT__ = true;
  HTMLElement.prototype.showPopover = function () {};
  HTMLElement.prototype.hidePopover = function () {};
  Element.prototype.getAnimations = () => [];
  Element.prototype.scrollIntoView = function () {};
  Element.prototype.checkVisibility = () => true;
  Element.prototype.getClientRects = () => [] as unknown as DOMRectList;
  document.elementFromPoint = () => null;
  document.elementsFromPoint = () => [];
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  document.head.append(
    Object.assign(document.createElement("style"), {
      textContent: "[popover] { display: block !important }",
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  said.length = 0;
  startWorld.current = null;
});

function sliderValue(name: string) {
  return Number(screen.getByRole<HTMLInputElement>("slider", { name }).value);
}

function playerCoords() {
  return screen.getByText(/^\(\d+\.\d, \d+\.\d\)$/).textContent;
}

describe("Slider3D", () => {
  test("shows slider rails by default and starts the 60s clock ready", () => {
    render(<Slider3D />);

    expect(
      screen
        .getByRole("button", { name: "Slider rails" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(screen.getByText("Time left").nextElementSibling?.textContent).toBe(
      "60.0s",
    );
  });

  test("fades rails while walking and restores them when pointer enters viewport", async () => {
    const user = userEvent.setup();
    render(<Slider3D />);

    const viewport = screen.getByRole("group", {
      name: "3D raycaster viewport of 48 vertical sliders",
    });
    expect(viewport.hasAttribute("data-rails-faded")).toBe(false);

    screen.getByRole("region", { name: "3D slider viewport stage" }).focus();
    await user.keyboard("{w>}");
    expect(viewport.hasAttribute("data-rails-faded")).toBe(true);

    fireEvent.pointerEnter(viewport.parentElement as HTMLElement);
    expect(viewport.hasAttribute("data-rails-faded")).toBe(false);

    fireEvent.pointerLeave(viewport.parentElement as HTMLElement);
    expect(viewport.hasAttribute("data-rails-faded")).toBe(true);

    await user.keyboard("{/w}");
    expect(viewport.hasAttribute("data-rails-faded")).toBe(false);
  });

  test("names every control and lets an agent crush a 3D wall slider with shake and reset walls with confirm", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<Slider3D />);

    const components = agent
      .snapshot()
      .filter((entry) => !entry.offPage && entry.component !== "more");
    for (const entry of components) {
      expect(
        entry.label,
        `${entry.component} ${entry.ref} has no name`,
      ).toBeTruthy();
    }

    const labels = components.map((entry) => entry.label);
    for (const expected of [
      "Column 1",
      "Column 24",
      "Column 48",
      "Slider columns",
      "Slider rails",
      "Mute sound",
      "Reset walls",
      "Move forward",
      "Turn left",
      "Turn right",
      "Announce view",
    ]) {
      expect(labels, `${expected} missing from snapshot`).toContain(expected);
    }

    const bend = await agent.act({
      steps: [{ ref: "Column 24", action: "setValue", args: [[45, 55]] }],
    });
    expect(bend.ok, bend.error?.message).toBe(true);
    expect(said).toContain("Timer started. 60 seconds to collect 4 relics.");

    const crush = await agent.act({
      steps: [{ ref: "Column 24", action: "setValue", args: [[48, 52]] }],
    });
    expect(crush.ok, crush.error?.message).toBe(true);
    expect(
      said.some((msg) =>
        msg.startsWith("Collapsed crimson vault wall — passage opened!"),
      ),
    ).toBe(true);
    expect(said.some((msg) => msg.includes("Timer started"))).toBe(true);
    expect(said).not.toContain("Perimeter wall is bedrock");
    expect(
      screen
        .getByRole("region", { name: "3D slider viewport stage" })
        .hasAttribute("data-shaking"),
    ).toBe(true);
    expect(screen.getByText("Crushed").nextElementSibling?.textContent).toBe(
      "1",
    );
    expect([
      sliderValue("Column 24 floor"),
      sliderValue("Column 24 ceiling"),
    ]).not.toEqual([48, 52]);

    const reset = await agent.act({
      steps: [{ ref: "Reset walls", action: "press" }],
    });
    expect(reset.ok, reset.error?.message).toBe(true);
    expect(confirm).toHaveBeenCalledWith(
      "Restores all bent and collapsed walls back to solid.",
    );
    expect(said).toContain("All walls reset to solid");
    expect(screen.getByText("Crushed").nextElementSibling?.textContent).toBe(
      "0",
    );
  });

  test("stops a thumb drag at the wall it collapsed instead of bending the wall behind", async () => {
    const user = userEvent.setup();
    render(<Slider3D />);

    const floor = screen.getByRole("slider", { name: "Column 24 floor" });
    const start = sliderValue("Column 24 floor");
    floor.focus();
    await user.keyboard("{ArrowUp>10}");

    expect(
      said.some((msg) =>
        msg.startsWith("Collapsed crimson vault wall — passage opened!"),
      ),
    ).toBe(true);
    expect(said.some((msg) => msg.includes("Timer started"))).toBe(true);
    expect(said).not.toContain("Perimeter wall is bedrock");
    expect(sliderValue("Column 24 floor")).toBe(start + 7);

    await user.keyboard("{/ArrowUp}");
    expect(sliderValue("Column 24 floor")).not.toBe(start + 7);
  });

  test("keeps an unbent wall silent when a thumb is dragged outward", async () => {
    const user = userEvent.setup();
    render(<Slider3D />);

    const before = sliderValue("Column 24 floor");
    const ceiling = sliderValue("Column 24 ceiling");
    const outward = await agent.act({
      steps: [
        {
          ref: "Column 24",
          action: "setValue",
          args: [[before - 10, ceiling]],
        },
      ],
    });
    expect(outward.ok).toBe(false);
    expect(said.some((msg) => msg.startsWith("Restored"))).toBe(false);
    screen.getByRole("slider", { name: "Column 24 floor" }).focus();
    await user.keyboard("{ArrowDown}");

    expect(said.some((msg) => msg.startsWith("Restored"))).toBe(false);
    expect(sliderValue("Column 24 floor")).toBe(before);
  });

  test("walks with held keys on the stage, while arrows on a thumb only move the thumb", async () => {
    const user = userEvent.setup();
    render(<Slider3D />);

    const start = playerCoords();
    screen.getByRole("region", { name: "3D slider viewport stage" }).focus();
    await user.keyboard("{ArrowUp>}");
    await waitFor(() => expect(playerCoords()).not.toBe(start));
    await user.keyboard("{/ArrowUp}");
    const walked = playerCoords();

    const ceiling = screen.getByRole("slider", { name: "Column 24 ceiling" });
    const before = sliderValue("Column 24 ceiling");
    ceiling.focus();
    await user.keyboard("{ArrowDown}");
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(sliderValue("Column 24 ceiling")).toBe(before - 1);
    expect(playerCoords()).toBe(walked);
  });

  test("shows a result card with Copy link when the fourth relic is collected and resets on Play again", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    startWorld.current = {
      player: { x: 3.0, y: 2.5, angle: 0 },
      warps: {},
      collectedRelics: RELICS.slice(1).map((relic) => relic.id),
      hasEscaped: false,
      bentCount: 0,
      collapsedCount: 0,
    };
    render(<Slider3D />);

    await user.click(screen.getByRole("button", { name: "Move forward" }));
    expect(said.filter((msg) => msg.startsWith("Run complete!"))).toHaveLength(
      1,
    );
    expect(
      screen.getByRole("heading", { name: "All 4 relics recovered" }),
    ).toBeDefined();
    expect(
      screen
        .getByRole("group", {
          name: "3D raycaster viewport of 48 vertical sliders",
        })
        .closest("[inert]"),
    ).not.toBeNull();
    expect(
      screen
        .getByRole("heading", { name: "All 4 relics recovered" })
        .closest('[role="status"]'),
    ).toBeNull();
    expect(
      screen.getByText("Walls crushed").nextElementSibling?.textContent,
    ).toBe("0");
    expect(
      screen.getByText("Slider drags").nextElementSibling?.textContent,
    ).toBe("0");

    await user.click(screen.getByRole("button", { name: "Copy link" }));
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0]?.[0]).toContain("outcome=won");
    expect(writeText.mock.calls[0]?.[0]).toContain("relics=4");
    expect(said).toContain("Run link copied to clipboard.");

    startWorld.current = null;
    await user.click(screen.getByRole("button", { name: "Play again" }));
    expect(said).toContain("Fresh labyrinth loaded.");
    expect(screen.queryByRole("button", { name: "Play again" })).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole("region", { name: "3D slider viewport stage" }),
    );
    expect(playerCoords()).toBe("(3.5, 7.5)");
  });

  test("ends the run with a time-up result card after 60 seconds", async () => {
    vi.useFakeTimers();
    render(<Slider3D />);

    fireEvent.click(screen.getByRole("button", { name: "Move forward" }));
    expect(said).toContain("Timer started. 60 seconds to collect 4 relics.");

    act(() => {
      vi.advanceTimersByTime(50_200);
    });
    expect(said).toContain("10 seconds remaining.");

    act(() => {
      vi.advanceTimersByTime(10_200);
    });
    expect(said).toContain("Time up! Collected 0 of 4 relics.");
    expect(
      screen.getByRole("heading", { name: "0 of 4 relics recovered" }),
    ).toBeDefined();
    expect(screen.getByRole("button", { name: "Copy link" })).toBeDefined();
  });

  test("announces rails and mute once per shortcut", async () => {
    const user = userEvent.setup();
    render(
      <React.StrictMode>
        <Slider3D />
      </React.StrictMode>,
    );

    await user.keyboard("tm");
    expect(said.filter((msg) => msg === "3D wall view")).toHaveLength(1);
    expect(said.filter((msg) => msg === "Muted")).toHaveLength(1);
  });

  test("switches slider column resolution and navigates with D-pad buttons", async () => {
    const user = userEvent.setup();
    render(<Slider3D />);

    expect(screen.getAllByRole("slider")).toHaveLength(96);

    const selectRes = await agent.act({
      steps: [{ ref: "Slider columns", action: "setValue", args: ["24"] }],
    });
    expect(selectRes.ok, selectRes.error?.message).toBe(true);
    expect(screen.getAllByRole("slider")).toHaveLength(48);

    const beforeCoords = screen.getByText(/\(3\.5, 7\.5\)/);
    expect(beforeCoords).toBeDefined();
    await user.click(screen.getByRole("button", { name: "Move forward" }));
    expect(screen.queryByText(/\(3\.5, 7\.5\)/)).toBeNull();
  });

  test("supports keyboard shortcuts, Escape out of a slider thumb, and gallery link", async () => {
    const user = userEvent.setup();
    render(<Slider3D />);

    expect(
      screen
        .getByRole("link", { name: "All experiments" })
        .getAttribute("href"),
    ).toBe("/");

    await user.keyboard("tmv");
    expect(
      screen
        .getByRole("button", { name: "Slider rails" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
    expect(
      screen
        .getByRole("button", { name: "Mute sound" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(said.some((msg) => msg.startsWith("Facing "))).toBe(true);

    const floorThumb = screen.getByRole("slider", { name: "Column 24 floor" });
    floorThumb.focus();
    expect(document.activeElement).toBe(floorThumb);
    await user.keyboard("{Escape}");
    expect(document.activeElement).not.toBe(floorThumb);
    expect(said).toContain("Returned focus to viewport");

    expect(
      screen
        .getByRole("link", { name: "Skip wall sliders" })
        .getAttribute("href"),
    ).toBe("#slider-3d-controls");
  });

  test("ignores global shortcuts while Slider columns Select is open", async () => {
    const user = userEvent.setup();
    render(<Slider3D />);

    const trigger = screen.getByRole("combobox", { name: "Slider columns" });
    await user.click(trigger);
    await user.keyboard("mt");

    expect(
      screen
        .getByRole("button", { name: "Mute sound" })
        .getAttribute("aria-pressed"),
    ).toBe("false");
    expect(
      screen
        .getByRole("button", { name: "Slider rails" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
  });
});
