// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { ComboboxAdventure } from "./combobox-adventure";

const said = vi.hoisted(() => [] as string[]);

vi.mock("@ui-sdk/core", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ui-sdk/core")>()),
  announce: (text: string) => said.push(text),
}));

vi.mock("next/font/google", () => ({
  Newsreader: () => ({ variable: "story-font" }),
}));

beforeEach(() => {
  Element.prototype.scrollTo = () => {};
  Element.prototype.getAnimations = () => [];
  Element.prototype.scrollIntoView = function () {};
  Element.prototype.checkVisibility = () => true;
  HTMLElement.prototype.showPopover = function () {};
  HTMLElement.prototype.hidePopover = function () {};
  localStorage.clear();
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
});

function command() {
  return screen.getByRole("combobox", { name: "Command" });
}

it("builds a command one suggested word at a time", async () => {
  const user = userEvent.setup();
  render(<ComboboxAdventure />);
  await user.click(command());
  await user.keyboard("re{Enter}");
  expect(command()).toHaveProperty("value", "read ");
  expect(screen.getByRole("option", { name: /read note/ }).id).toBe(
    command().getAttribute("aria-activedescendant"),
  );
  await user.keyboard("{Enter}");
  expect(command()).toHaveProperty("value", "");
  expect(said.at(-1)).toContain("Gone across to the mainland");
  expect(said.at(-1)).toContain("New words: fill, store, key");
});

it("sends text that matches no suggestion as typed", async () => {
  const user = userEvent.setup();
  render(<ComboboxAdventure />);
  await user.click(command());
  await user.keyboard("call marmalade{Enter}");
  expect(said.at(-1)).toContain("Nobody answers");
});

it("puts what you take into the satchel as chips", async () => {
  const user = userEvent.setup();
  render(<ComboboxAdventure />);
  await user.click(command());
  await user.keyboard("take note{Enter}");
  const satchel = screen.getByRole("combobox", { name: "Satchel" });
  const chips = satchel.closest("[data-slot=combobox-chips]");
  expect(within(chips as HTMLElement).getByText("Wren's note")).toBeTruthy();
  await user.click(
    screen.getByRole("button", { name: "Put down Wren's note" }),
  );
  expect(said.at(-1)).toBe("You put down Wren's note.");
});
