import { describe, expect, test } from "vitest";

import {
  buildResultShareUrl,
  formatRunSeconds,
  parseSharedRun,
  RUN_DURATION_MS,
} from "./run";

describe("slider-3d run helpers", () => {
  test("formats remaining and elapsed seconds cleanly", () => {
    expect(formatRunSeconds(RUN_DURATION_MS)).toBe("60.0s");
    expect(formatRunSeconds(24_340)).toBe("24.3s");
    expect(formatRunSeconds(-500)).toBe("0.0s");
  });

  test("round-trips share URLs and rejects invalid query params", () => {
    const url = buildResultShareUrl("https://arcade.example/slider-3d", {
      outcome: "won",
      elapsedMs: 28_400,
      relics: 4,
      totalRelics: 4,
      wallsCrushed: 3,
      sliderDrags: 5,
    });
    const parsed = parseSharedRun(new URL(url).search, 4);
    expect(parsed).toEqual({
      outcome: "won",
      elapsedMs: 28_400,
      relics: 4,
      totalRelics: 4,
      wallsCrushed: 3,
      sliderDrags: 5,
    });

    expect(parseSharedRun("", 4)).toBeNull();
    expect(parseSharedRun("?outcome=won", 4)).toBeNull();
    expect(
      parseSharedRun("?outcome=won&time=10&relics=1&crushed=1&drags=1", 4),
    ).toBeNull();
    expect(
      parseSharedRun("?outcome=won&time=999&relics=4&crushed=1&drags=1", 4),
    ).toBeNull();
    expect(
      parseSharedRun("?outcome=bogus&time=10&relics=4&crushed=1&drags=1", 4),
    ).toBeNull();
  });
});
