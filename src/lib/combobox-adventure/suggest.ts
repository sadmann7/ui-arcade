import {
  exitsOf,
  inScope,
  isTakeable,
  type VerbWord,
  verbFor,
  verbWords,
} from "./game";
import { type GameState, rooms, type ThingId, things } from "./world";

export type SuggestionKind = "verb" | "exit" | "thing" | "name";

export interface Suggestion {
  value: string;
  word: string;
  kind: SuggestionKind;
  detail: string;
  isComplete: boolean;
}

const objectless = new Set<string>(["look", "hint", "help"]);

const fits: Partial<Record<VerbWord, ThingId[]>> = {
  read: ["note", "logbook", "key"],
  open: ["tin", "curtains", "padlock", "coat", "door", "clock"],
  close: ["door", "curtains"],
  give: ["sprat"],
  unlock: ["padlock", "store"],
  fill: ["can", "lamp", "drum"],
  light: ["lamp", "matches"],
  wind: ["clock", "weight", "crank"],
  wedge: ["door", "oar"],
};

const verbDetails: Record<VerbWord, string> = {
  look: "around",
  examine: "something",
  go: "somewhere",
  take: "something",
  drop: "something",
  read: "something",
  open: "something",
  close: "something",
  give: "something",
  unlock: "something",
  fill: "something",
  light: "something",
  wind: "something",
  wedge: "something",
  call: "someone",
  hint: "if stuck",
  help: "how to play",
};

export function suggest(state: GameState, query: string): Suggestion[] {
  const tokens = query.toLowerCase().trimStart().split(/\s+/);
  const partial = tokens.pop() ?? "";
  const matches = (suggestion: Suggestion) =>
    suggestion.word.startsWith(partial);

  if (tokens.length === 0) {
    return [...exitSuggestions(state, ""), ...verbSuggestions(state)].filter(
      matches,
    );
  }
  if (tokens.length > 1) return [];
  const verb = verbFor(tokens[0] ?? "");
  if (!verb || objectless.has(verb)) return [];
  if (verb === "go") return exitSuggestions(state, "go ").filter(matches);
  const scope = inScope(state).filter(
    (id) =>
      things[id].start !== "everywhere" &&
      state.known.includes(things[id].word),
  );
  if (verb === "call") {
    const names = scope.includes("cat")
      ? state.flags.isCatNamed
        ? ["marmalade"]
        : ["cat"]
      : [];
    return names
      .map((name): Suggestion => ({
        value: `call ${name}`,
        word: name,
        kind: "name",
        detail: name === "cat" ? "in the rafters" : "her name",
        isComplete: true,
      }))
      .filter(matches);
  }
  const prefix = verbWords.includes(verb as VerbWord) ? verb : tokens[0];
  const carried = (id: ThingId) => state.locations[id] === "carried";
  const rank = (id: ThingId) => {
    if (verb === "take") return carried(id) ? 2 : isTakeable(state, id) ? 0 : 1;
    const fit = fits[verb as VerbWord]?.indexOf(id) ?? -1;
    return fit === -1 ? 10 + (carried(id) ? 1 : 0) : fit;
  };
  return scope
    .filter((id) => verb !== "drop" || carried(id))
    .sort((a, b) => rank(a) - rank(b))
    .map((id): Suggestion => ({
      value: `${prefix} ${things[id].word}`,
      word: things[id].word,
      kind: "thing",
      detail: state.locations[id] === "carried" ? "in your satchel" : "here",
      isComplete: true,
    }))
    .filter(matches);
}

function exitSuggestions(state: GameState, prefix: string) {
  return exitsOf(state)
    .filter(({ direction }) => state.known.includes(direction))
    .map(({ direction, to }): Suggestion => ({
      value: `${prefix}${direction}`,
      word: direction,
      kind: "exit",
      detail: state.visited.includes(to)
        ? `to the ${rooms[to].place}`
        : "unexplored",
      isComplete: true,
    }));
}

function verbSuggestions(state: GameState) {
  return verbWords
    .filter((verb) => state.known.includes(verb))
    .map((verb): Suggestion => ({
      value: verb,
      word: verb,
      kind: "verb",
      detail: verbDetails[verb],
      isComplete: objectless.has(verb),
    }));
}
