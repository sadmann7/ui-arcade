import { describe, expect, it } from "vitest";

import type { GameState } from "./world";

import { createGame, plainText, run, vocabulary } from "./game";

const walkthrough = [
  "read note",
  "examine boat",
  "examine tin",
  "open tin",
  "take sprat",
  "take oar",
  "north",
  "examine gull",
  "give sprat",
  "take key",
  "north",
  "examine padlock",
  "unlock padlock",
  "east",
  "fill can",
  "west",
  "west",
  "examine coat",
  "examine matches",
  "take matches",
  "take crank",
  "examine cat",
  "read logbook",
  "east",
  "north",
  "wind clock",
  "up",
  "examine curtains",
  "open curtains",
  "fill lamp",
  "examine door",
  "wedge door",
  "light lamp",
];

function play(commands: string[], from: GameState = createGame()) {
  let state = from;
  const said: string[] = [];
  for (const command of commands) {
    const next = run(state, command);
    state = next.state;
    said.push(...next.turn.lines.map(plainText));
  }
  return { state, said };
}

describe("combobox adventure", () => {
  it("can be finished from the walkthrough", () => {
    const { state, said } = play(walkthrough);
    expect(state.flags.hasWon).toBe(true);
    expect(said.join(" ")).toContain("Wren looks up at the tower");
  });

  it("can be played only with words already learned", () => {
    let state = createGame();
    for (const command of walkthrough) {
      for (const word of command.split(" ")) {
        expect(state.known, command).toContain(word);
      }
      state = run(state, command).state;
    }
  });

  it("teaches every word but the secret on the way", () => {
    const { state } = play(walkthrough);
    const missing = vocabulary.filter((word) => !state.known.includes(word));
    expect(missing).toEqual(["marmalade"]);
  });

  it("names the cat only when her name is typed", () => {
    const inCottage = play([
      "read note",
      "open tin",
      "take sprat",
      "n",
      "feed gull",
      "take key",
      "n",
      "w",
    ]).state;
    const guess = run(inCottage, "call ginger");
    expect(guess.turn.lines.join(" ")).toContain("Warm");
    expect(guess.state.flags.isCatNamed).toBe(false);
    const named = run(inCottage, "call Marmalade");
    expect(named.turn.cue).toBe("secret");
    expect(named.state.known).toContain("marmalade");
    const followed = run(named.state, "east");
    expect(followed.state.locations.cat).toBe("yard");
  });

  it("blows out matches until the door is wedged", () => {
    const steps = walkthrough.filter((step) => step !== "wedge door");
    const { state } = play(steps);
    expect(state.flags.isLampLit).toBe(false);
    const lit = play(["wedge door with oar", "light lamp"], state).state;
    expect(lit.flags.hasWon).toBe(true);
  });

  it("understands synonyms and shortcuts", () => {
    const { state } = play([
      "x note",
      "pick up the note",
      "pry",
      "go to the cliff path",
    ]);
    expect(state.locations.note).toBe("carried");
    expect(state.room).toBe("path");
  });

  it("does not count unknown words as moves", () => {
    const { state, said } = play(["xyzzy"]);
    expect(state.moves).toBe(0);
    expect(said[0]).toContain("means nothing");
  });

  it("refuses the store until it is unlocked", () => {
    const { state } = play(["n", "n", "e"]);
    expect(state.room).toBe("yard");
  });

  it("understands looser phrasing", () => {
    const atJetty = play(["look around"]).said.join(" ");
    expect(atJetty).toContain("Stone steps climb");
    const { state } = play([
      "open tin",
      "take sprat",
      "north",
      "feed gull with sprat",
    ]);
    expect(state.flags.isGullGone).toBe(true);
    const upTop = walkthrough.slice(0, walkthrough.indexOf("fill lamp"));
    const poured = play([...upTop, "pour oil into lamp"]).state;
    expect(poured.flags.isLampFilled).toBe(true);
    const intoTank = play([...upTop, "pour oil into tank"]).state;
    expect(intoTank.flags.isLampFilled).toBe(true);
    const toStore = walkthrough.slice(0, walkthrough.indexOf("fill can"));
    const inStore = play([...toStore, "pour oil into lamp"]).state;
    expect(inStore.flags.isLampFilled).toBe(false);
  });

  it("points hints at where things were left", () => {
    const { state } = play([
      "read note",
      "open tin",
      "take sprat",
      "north",
      "give sprat",
      "take key",
      "north",
      "drop key",
    ]);
    expect(run(state, "hint").turn.lines[0]).toBe(
      "You left the key at the yard.",
    );
    const toStore = walkthrough.slice(0, walkthrough.indexOf("fill can"));
    const can = play([...toStore, "take can", "west", "drop can"]).state;
    expect(run(can, "hint").turn.lines[0]).toBe(
      "You left the can at the yard.",
    );
    const unwound = walkthrough.filter((step) => step !== "wind clock");
    const crank = play([...unwound, "drop crank"]).state;
    expect(run(crank, "hint").turn.lines[0]).toContain("You left the crank");
  });
});
