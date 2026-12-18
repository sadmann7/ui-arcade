// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAgent } from "@ui-sdk/react/agent";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { CalendarSweeper } from "./calendar-sweeper";

declare global {
  var __UI_SDK_STRICT__: boolean | undefined;
}
globalThis.__UI_SDK_STRICT__ = true;

const said = vi.hoisted(() => [] as string[]);

vi.mock("@ui-sdk/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ui-sdk/core")>()),
  announce: (text: string) => said.push(text),
}));

beforeEach(() => {
  said.length = 0;
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

function day(date: string) {
  const cell = document.querySelector<HTMLElement>(`[data-value="${date}"]`);
  if (!cell) throw new Error(`No day ${date}`);
  return cell;
}

function closedDays() {
  return [
    ...document.querySelectorAll<HTMLElement>(
      "[data-slot='calendar-day'][data-kind='closed']",
    ),
  ];
}

it("starts with today open and names each day with its busy count", () => {
  render(<CalendarSweeper today="2026-12-17" seed={1} />);
  expect(day("2026-12-17").getAttribute("aria-label")).toMatch(
    /^Thursday, December 17, 2026, free, no busy days nearby$/,
  );
  expect(day("2026-12-17").getAttribute("aria-current")).toBe("date");
  const labels = [
    ...document.querySelectorAll("[data-slot='calendar-day']"),
  ].map((cell) => cell.getAttribute("aria-label"));
  expect(
    labels.some((label) => /, \d busy days? nearby$/.test(label ?? "")),
  ).toBe(true);
  expect(labels.some((label) => label?.endsWith(", unopened"))).toBe(true);
});

it("opens with Enter and marks with M from the calendar's own focus", async () => {
  const user = userEvent.setup();
  render(<CalendarSweeper today="2026-12-17" seed={1} />);
  const target = closedDays()[0];
  if (!target) throw new Error("No closed day");
  const date = target.getAttribute("data-value") ?? "";

  act(() => target.focus());
  await user.keyboard("m");
  expect(day(date).getAttribute("aria-label")).toMatch(/, marked busy$/);
  expect(said.at(-1)).toMatch(/^Marked .*\. 3 meetings left\.$/);
  expect(
    screen.getByText("Meetings left").closest("div")?.querySelector("dd")
      ?.textContent,
  ).toBe("3");

  await user.keyboard("{Enter}");
  expect(day(date).getAttribute("aria-label")).toMatch(/, marked busy$/);

  await user.keyboard("m");
  expect(day(date).getAttribute("aria-label")).toMatch(/, unopened$/);
});

it("ends the game on a meeting and keeps the calendar browsable", async () => {
  const user = userEvent.setup();
  render(<CalendarSweeper today="2026-12-17" seed={1} />);
  for (const cell of closedDays()) {
    if (said.at(-1)?.startsWith("Double-booked")) break;
    await user.click(cell);
  }
  expect(said.at(-1)).toMatch(/^Double-booked! .* had .*\./);
  expect(document.querySelector("[data-kind='hit']")).not.toBeNull();
  expect(
    document
      .querySelector("[data-slot='calendar']")
      ?.hasAttribute("data-readonly"),
  ).toBe(true);

  await user.click(screen.getByRole("button", { name: "New game" }));
  expect(document.querySelector("[data-kind='hit']")).toBeNull();
  expect(said.at(-1)).toMatch(/^New part-time calendar: 4 meetings hidden/);
});

it("sweeps a range of days at once", async () => {
  const user = userEvent.setup();
  render(<CalendarSweeper today="2026-12-17" seed={1} />);
  await user.click(screen.getByRole("radio", { name: "Sweep" }));
  await user.click(day("2026-12-14"));
  await user.click(day("2026-12-15"));
  expect(said.at(-1)).toMatch(
    /^(Swept Mon, Dec 14 to Tue, Dec 15|Double-booked)/,
  );
});

it("spreads full-time across three months you page with the arrows", async () => {
  const user = userEvent.setup();
  render(<CalendarSweeper today="2026-12-17" seed={1} />);
  await user.click(screen.getByRole("radio", { name: "Full-time" }));
  expect(
    screen.getByRole("heading", { level: 2, name: "December 2026" }),
  ).toBeTruthy();
  await user.click(screen.getByRole("button", { name: "Next month" }));
  expect(
    screen.getByRole("heading", { level: 2, name: "January 2027" }),
  ).toBeTruthy();
  expect(
    screen.getByRole("button", {
      name: /^February: \d+ of \d+ free days open$/,
    }),
  ).toBeTruthy();
});

it("deals a fresh board on a level switch after paging to another month", async () => {
  const user = userEvent.setup();
  render(<CalendarSweeper today="2026-12-17" seed={1} />);
  await user.click(screen.getByRole("radio", { name: "Full-time" }));
  await user.click(screen.getByRole("button", { name: "Next month" }));
  await user.click(screen.getByRole("radio", { name: "Part-time" }));
  expect(
    screen.queryByRole("navigation", { name: "Months on the board" }),
  ).toBeNull();
  expect(
    screen.getByRole("heading", { level: 2, name: "December 2026" }),
  ).toBeTruthy();
});

it("opens a new game with its cascade after paging", async () => {
  const user = userEvent.setup();
  const { container } = render(<CalendarSweeper today="2026-12-17" seed={1} />);
  await user.click(screen.getByRole("radio", { name: "Full-time" }));
  await user.click(screen.getByRole("button", { name: "Next month" }));
  expect(container.querySelector("[data-fresh]")).toBeNull();
  await user.click(screen.getByRole("button", { name: "New game" }));
  expect(container.querySelector("[data-fresh]")).not.toBeNull();
});

it("never deals a part-time board that is nearly solved", () => {
  for (let seed = 1; seed <= 60; seed++) {
    render(<CalendarSweeper today="2026-12-17" seed={seed} />);
    expect(closedDays().length).toBeGreaterThanOrEqual(10);
    cleanup();
  }
});

it("mutes and unmutes the sound", async () => {
  const user = userEvent.setup();
  render(<CalendarSweeper today="2026-12-17" seed={1} />);
  const toggle = screen.getByRole("button", { name: "Sound" });
  expect(toggle.getAttribute("aria-pressed")).toBe("true");
  await user.click(toggle);
  expect(toggle.getAttribute("aria-pressed")).toBe("false");
  expect(localStorage.getItem("calendar-sweeper:muted")).toBe("true");
});

it("lets an agent find every control and open a day", async () => {
  const agent = createAgent();
  render(<CalendarSweeper today="2026-12-17" seed={1} />);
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
  for (const label of ["Level", "Tool", "New game", "Sound"]) {
    expect(labels).toContain(label);
  }
  const calendar = components.find((entry) => entry.component === "calendar");
  expect(calendar).toBeDefined();
  const target = closedDays()[0]?.getAttribute("data-value");
  const result = await agent.act({
    steps: [{ ref: calendar?.ref ?? "", action: "setValue", args: [target] }],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(said.at(-1)).toMatch(/busy days? nearby|Opened|Double-booked/);
});
