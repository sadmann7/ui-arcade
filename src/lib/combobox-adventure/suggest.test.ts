import { describe, expect, it } from "vitest";

import { createGame, run } from "./game";
import { suggest } from "./suggest";

describe("suggest", () => {
  it("starts with known verbs and exits", () => {
    const words = suggest(createGame(), "").map((item) => item.word);
    expect(words).toContain("north");
    expect(words).toContain("take");
    expect(words).not.toContain("give");
  });

  it("completes the word being typed", () => {
    const items = suggest(createGame(), "ta");
    expect(items.map((item) => item.value)).toEqual(["take"]);
    expect(items[0]?.isComplete).toBe(false);
  });

  it("offers known things after a verb", () => {
    const values = suggest(createGame(), "take ").map((item) => item.value);
    expect(values).toContain("take note");
    expect(values).not.toContain("take sprat");
    const opened = run(createGame(), "open tin").state;
    expect(suggest(opened, "take sp").map((item) => item.value)).toEqual([
      "take sprat",
    ]);
  });

  it("maps synonyms onto the verb they stand for", () => {
    const values = suggest(createGame(), "get n").map((item) => item.value);
    expect(values).toEqual(["take note"]);
  });

  it("never suggests the cat's name before it is found", () => {
    let state = createGame();
    for (const command of ["open tin", "take sprat", "n", "feed gull"]) {
      state = run(state, command).state;
    }
    for (const command of ["take key", "n", "w", "examine cat"]) {
      state = run(state, command).state;
    }
    const names = suggest(state, "call ").map((item) => item.word);
    expect(names).toEqual(["cat"]);
    expect(suggest(state, "call m")).toEqual([]);
  });
});

describe("suggest ranking", () => {
  it("puts things that fit the verb first", () => {
    let state = createGame();
    for (const command of ["take oar", "take note"]) {
      state = run(state, command).state;
    }
    state = { ...state, known: [...state.known, "open", "tin", "oar"] };
    expect(suggest(state, "open ")[0]?.value).toBe("open tin");
    expect(suggest(state, "drop ").map((item) => item.value)).toEqual([
      "drop note",
      "drop oar",
    ]);
  });
});
