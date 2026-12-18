// @vitest-environment jsdom
import { virtual } from "@guidepup/virtual-screen-reader";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createAgent } from "@ui-sdk/react/agent";
import { afterEach, beforeAll, expect, test } from "vitest";

import { initialFight } from "@/lib/form-boss/fight";

import { Challenge } from "./fields";
import { FormBoss } from "./form-boss";

beforeAll(() => {
  globalThis.__UI_SDK_STRICT__ = true;
  Element.prototype.getAnimations = () => [];
  Element.prototype.checkVisibility = () => true;
  Element.prototype.scrollIntoView = function () {};
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterEach(cleanup);

test("announces the terms hint once when entering the checkbox group", async () => {
  const { container } = render(
    <Challenge field="terms" fight={initialFight} onChange={() => {}} />,
  );
  await virtual.start({ container });
  try {
    await virtual.next();
    await virtual.next();
    expect(await virtual.spokenPhraseLog()).toEqual([
      "Terms and conditions",
      "group, Terms and conditions, Check only the two true claims about the final code.",
      "checkbox, The first digit is even., not checked",
    ]);
  } finally {
    await virtual.stop();
  }
});

test("announces a miss and keeps focus through the swap and correction", async () => {
  const user = userEvent.setup();
  render(<FormBoss />);
  const input = screen.getByRole("textbox", { name: "Username" });
  await user.type(input, "spoo{Enter}");
  expect(screen.getByText(/Lost one heart/).getAttribute("role")).toBe(
    "status",
  );
  expect(input.getAttribute("aria-invalid")).toBe("true");
  const error = screen.getByText(/Use four or more A–Z/, {
    selector: "[data-slot=field-error]",
  });
  expect(input.getAttribute("aria-describedby")?.split(" ")).toContain(
    error.id,
  );
  expect(document.activeElement).toBe(input);
  expect(screen.getAllByRole("textbox")[1]).toBe(input);
  await user.keyboard("ky7");
  expect(document.activeElement).toBe(input);
  expect(input.getAttribute("aria-invalid")).not.toBe("true");
  await user.keyboard("{Enter}");
  expect(screen.getByRole("meter").getAttribute("aria-valuenow")).toBe("70");
  expect(document.activeElement).toBe(
    screen.getByRole("textbox", { name: "Email address" }),
  );
  await user.keyboard("{Escape}");
  expect(document.activeElement).toBe(
    screen.getByRole("link", { name: "UI Arcade" }),
  );
});

test("losing and retrying are keyboard accessible", async () => {
  const user = userEvent.setup();
  render(<FormBoss />);
  await user.click(screen.getByRole("button", { name: "Mute sound" }));
  expect(
    screen.getByRole("button", { name: "Mute sound", pressed: true }),
  ).toBeDefined();
  await user.click(screen.getByRole("button", { name: "Submit attack" }));
  await user.keyboard("{Enter}{Enter}");
  expect(document.activeElement).toBe(screen.getByText("Access denied"));
  await user.tab();
  await user.keyboard("{Enter}");
  expect(document.activeElement).toBe(screen.getByLabelText("Username"));
});

test("the SDK can find and submit the named controls", async () => {
  const agent = createAgent();
  render(<FormBoss />);
  const snapshot = agent
    .snapshot()
    .filter((control) => !control.offPage && control.component !== "more");
  expect(snapshot.every((control) => control.label)).toBe(true);
  expect(snapshot.map((control) => control.label)).toEqual(
    expect.arrayContaining([
      "Mute sound",
      "Username",
      "Email address",
      "Submit attack",
    ]),
  );
  const result = await agent.act({
    steps: [
      { ref: "Username", action: "setValue", args: ["Spooky7"] },
      {
        ref: "Email address",
        action: "setValue",
        args: ["boo+bat@boo.test"],
      },
      { ref: "Submit attack", action: "press" },
    ],
  });
  expect(result.ok, result.error?.message).toBe(true);
  expect(screen.getByRole("combobox", { name: "Occupation" })).toBeDefined();
  expect(screen.getByRole("textbox", { name: "Date of birth" })).toBeDefined();
});
