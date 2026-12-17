import {
  type Direction,
  directions,
  type GameState,
  type Location,
  type RoomId,
  rooms,
  type ThingId,
  thingIds,
  things,
} from "./world";

export type Cue = "step" | "take" | "act" | "learn" | "nope" | "secret" | "win";

export interface Turn {
  command: string;
  lines: string[];
  learned: string[];
  cue: Cue;
}

export const verbWords = [
  "look",
  "examine",
  "go",
  "take",
  "drop",
  "read",
  "open",
  "close",
  "give",
  "unlock",
  "fill",
  "light",
  "wind",
  "wedge",
  "call",
  "hint",
  "help",
] as const;

export type VerbWord = (typeof verbWords)[number];

type Verb = VerbWord | "use" | "inventory" | "wait";

export const secretWord = "marmalade";

const startingWords: string[] = [
  "look",
  "examine",
  "go",
  "take",
  "drop",
  "read",
  "hint",
  "help",
];

export const vocabulary: string[] = [
  ...verbWords,
  ...directions,
  ...thingIds
    .filter((id) => things[id].start !== "everywhere")
    .map((id) => things[id].word),
  secretWord,
];

const verbSynonyms: Record<string, Verb> = {
  l: "look",
  look: "look",
  x: "examine",
  examine: "examine",
  inspect: "examine",
  search: "examine",
  check: "examine",
  study: "examine",
  go: "go",
  walk: "go",
  run: "go",
  head: "go",
  climb: "go",
  enter: "go",
  take: "take",
  get: "take",
  grab: "take",
  pick: "take",
  collect: "take",
  steal: "take",
  drop: "drop",
  discard: "drop",
  put: "drop",
  read: "read",
  open: "open",
  pull: "open",
  close: "close",
  shut: "close",
  give: "give",
  feed: "give",
  offer: "give",
  throw: "give",
  toss: "give",
  unlock: "unlock",
  use: "use",
  fill: "fill",
  pour: "fill",
  refill: "fill",
  light: "light",
  ignite: "light",
  strike: "light",
  kindle: "light",
  wind: "wind",
  crank: "wind",
  turn: "wind",
  wedge: "wedge",
  brace: "wedge",
  jam: "wedge",
  prop: "wedge",
  block: "wedge",
  call: "call",
  say: "call",
  shout: "call",
  name: "call",
  hint: "hint",
  hints: "hint",
  help: "help",
  "?": "help",
  i: "inventory",
  inv: "inventory",
  inventory: "inventory",
  wait: "wait",
  z: "wait",
};

export function verbFor(word: string) {
  return verbSynonyms[word];
}

const directionSynonyms: Record<string, Direction> = {
  n: "north",
  north: "north",
  s: "south",
  south: "south",
  e: "east",
  east: "east",
  w: "west",
  west: "west",
  u: "up",
  up: "up",
  upstairs: "up",
  d: "down",
  down: "down",
  downstairs: "down",
};

const stopwords = new Set([
  "the",
  "a",
  "an",
  "some",
  "my",
  "her",
  "its",
  "of",
  "please",
]);

const lookFillers = new Set(["at", "in", "inside", "into", "under", "around"]);

const prepositions = new Set([
  "to",
  "with",
  "from",
  "into",
  "in",
  "on",
  "onto",
  "using",
  "under",
  "at",
]);

const nearMisses = new Set([
  "orange",
  "ginger",
  "kipper",
  "peel",
  "jam",
  "toast",
  "seville",
  "tangerine",
  "amber",
  "preserve",
  "marmite",
]);

const plainCatNames = new Set(["cat", "puss", "kitty", "pussycat", "kitten"]);

const creatures: ThingId[] = ["gull", "cat"];

const finalLines = [
  "The lens turns. A beam swings out over the fog from the top of Saltmarrow Rock: one long flash, two short. Saltmarrow's own signal.",
  "Far out, a ship's horn answers. The night ferry's lights slide past the reef, wide and safe, and fade towards the harbor.",
];

const hornLines = [
  "Out in the fog, a ship's horn sounds. The night ferry is on its way.",
  "The ferry's horn again, closer now.",
  "The horn is close enough to feel in your chest. The ferry must be nearly at the reef.",
];

export const introLines = [
  "You row out to Saltmarrow Rock with the week's post for your aunt Wren, the lighthouse keeper. The fog comes in behind you.",
  "The lighthouse should have been lit an hour ago. It's dark, and the night ferry is due past the reef before the tide turns.",
];

export function createGame(): GameState {
  const locations = {} as Record<ThingId, Location>;
  for (const id of thingIds) locations[id] = things[id].start;
  const state: GameState = {
    room: "jetty",
    locations,
    flags: {
      isTinOpen: false,
      isGullGone: false,
      isStoreUnlocked: false,
      isCoatSearched: false,
      isCanFull: false,
      isClockWound: false,
      areCurtainsOpen: false,
      isDoorWedged: false,
      isLampFilled: false,
      isLampLit: false,
      isCatNamed: false,
      hasReadNote: false,
      hasWon: false,
    },
    known: [...startingWords],
    visited: ["jetty"],
    moves: 0,
    horns: 0,
  };
  learnFrom(state, [rooms.jetty.describe(state)]);
  return state;
}

export function openingLines(state: GameState) {
  return [...introLines, roomText(state)];
}

export function roomText(state: GameState) {
  const text = rooms[state.room].describe(state);
  return state.flags.isCatNamed
    ? `${text} Marmalade sits nearby, washing a paw.`
    : text;
}

export function wordsIn(text: string) {
  return [...text.matchAll(/\{([^}|]+)(?:\|([^}]+))?\}/g)].map((match) =>
    (match[2] ?? match[1] ?? "").toLowerCase(),
  );
}

export function plainText(text: string) {
  return text.replace(/\{([^}|]+)(?:\|[^}]+)?\}/g, "$1");
}

function learnFrom(state: GameState, lines: string[]) {
  const learned: string[] = [];
  for (const line of lines) {
    for (const word of wordsIn(line)) {
      if (!vocabulary.includes(word) || state.known.includes(word)) continue;
      state.known.push(word);
      learned.push(word);
    }
  }
  return learned;
}

export function isCarried(state: GameState, id: ThingId) {
  return state.locations[id] === "carried";
}

export function carried(state: GameState) {
  return thingIds.filter((id) => isCarried(state, id));
}

export function isTakeable(state: GameState, id: ThingId) {
  if (!things[id].isPortable) return false;
  return !(id === "oar" && state.flags.isDoorWedged);
}

export function inScope(state: GameState) {
  return thingIds.filter((id) => {
    const location = state.locations[id];
    return (
      location === state.room ||
      location === "carried" ||
      location === "everywhere"
    );
  });
}

export function labelOf(state: GameState, id: ThingId) {
  return things[id].label?.(state) ?? things[id].word;
}

function theLabel(state: GameState, id: ThingId) {
  const label = labelOf(state, id);
  return label.includes("'") ? label : `the ${label}`;
}

export function exitsOf(state: GameState) {
  return directions.flatMap((direction) => {
    const to = rooms[state.room].exits[direction];
    return to ? [{ direction, to }] : [];
  });
}

function clone(state: GameState): GameState {
  return {
    ...state,
    locations: { ...state.locations },
    flags: { ...state.flags },
    known: [...state.known],
    visited: [...state.visited],
  };
}

interface Command {
  verb: Verb;
  object: string;
  target: string;
}

type Resolved =
  | { kind: "thing"; id: ThingId }
  | { kind: "absent"; word: string }
  | { kind: "unknown"; word: string }
  | { kind: "none" };

function tokenize(input: string) {
  return input
    .toLowerCase()
    .replace(/[^a-z?'\s-]/g, " ")
    .split(/\s+/)
    .filter((token) => token && !stopwords.has(token));
}

type Parsed = Command | { direction: Direction } | { unknown: string } | null;

function parse(input: string): Parsed {
  const tokens = tokenize(input);
  const first = tokens[0];
  if (!first) return null;
  const direction = directionSynonyms[first];
  if (direction && tokens.length === 1) return { direction };
  if (first === secretWord && tokens.length === 1) {
    return { verb: "call", object: secretWord, target: "" };
  }
  const verb = verbSynonyms[first];
  if (!verb) return { unknown: first };
  let rest = tokens.slice(1);
  if (verb === "look" && rest.length > 0) {
    const looked = rest.filter((token) => !lookFillers.has(token));
    if (looked.length === 0) return { verb, object: "", target: "" };
    return parse(["examine", ...looked].join(" "));
  }
  if (first === "pick" || first === "put" || first === "turn") {
    rest = rest.filter((token) => token !== "up" && token !== "down");
    if (first === "turn" && tokens.includes("on")) {
      return parse(["light", ...rest.filter((t) => t !== "on")].join(" "));
    }
  }
  if (verb === "go") {
    const way = rest.filter((token) => token !== "to");
    const named =
      way.length === 1 || way.at(-1) === "stairs"
        ? directionSynonyms[way[0] ?? ""]
        : null;
    if (named) return { direction: named };
    if (way.join(" ") === "stairs")
      return { verb, object: "stairs", target: "" };
    return { verb, object: way.join(" "), target: "" };
  }
  const split = rest.findIndex((token) => prepositions.has(token));
  const object = (split === -1 ? rest : rest.slice(0, split)).join(" ");
  const target = split === -1 ? "" : rest.slice(split + 1).join(" ");
  return { verb, object, target };
}

function resolve(state: GameState, phrase: string): Resolved {
  if (!phrase) return { kind: "none" };
  const last = phrase.split(" ").at(-1) ?? phrase;
  const matches = (id: ThingId) => {
    const thing = things[id];
    if (id === "cat" && phrase.includes(secretWord)) {
      return state.flags.isCatNamed;
    }
    const names = [thing.word, ...thing.aliases];
    return names.includes(phrase) || names.includes(last);
  };
  const scope = inScope(state);
  const exact = scope.find(
    (id) => things[id].word === phrase || things[id].word === last,
  );
  const found = exact ?? scope.find(matches);
  if (found) return { kind: "thing", id: found };
  if (thingIds.some(matches)) return { kind: "absent", word: phrase };
  return { kind: "unknown", word: phrase };
}

export function run(previous: GameState, input: string) {
  const state = clone(previous);
  const lines: string[] = [];
  let cue = "act" as Cue;
  let counts = true;
  const say = (...text: string[]) => lines.push(...text);
  const nope = (text: string) => {
    lines.push(text);
    cue = "nope";
  };

  const command = parse(input);

  if (!command) {
    nope("Say something. The fog is listening.");
    counts = false;
  } else if ("unknown" in command) {
    nope(`The word “${command.unknown}” means nothing to you. Try {help}.`);
    counts = false;
  } else if ("direction" in command) {
    cue = move(state, command.direction, say, nope);
  } else {
    const result = act(state, command, say, nope);
    if (result === "meta") counts = false;
    else if (result) cue = result;
  }

  if (cue === "nope" && lines.length === 0) lines.push("Nothing happens.");

  if (
    !state.flags.hasWon &&
    state.flags.isLampLit &&
    state.flags.isClockWound &&
    state.flags.areCurtainsOpen
  ) {
    state.flags.hasWon = true;
    lines.push(...finalLines);
    if (state.flags.isCatNamed) {
      lines.push(
        "Marmalade climbs into your lap on the top stair and watches the beam go round, purring in time with the clockwork.",
      );
    }
    lines.push(
      "At first light a small boat noses in to the jetty. Wren looks up at the tower, still turning, and laughs.",
    );
    cue = "win";
  }

  if (counts) {
    state.moves += 1;
    if (
      !state.flags.hasWon &&
      state.moves % 12 === 0 &&
      state.horns < hornLines.length
    ) {
      lines.push(hornLines[state.horns] ?? "");
      state.horns += 1;
    }
  }

  const learned = learnFrom(state, lines);
  if (learned.length > 0 && (cue === "act" || cue === "step")) cue = "learn";

  const turn: Turn = { command: input.trim(), lines, learned, cue };
  return { state, turn };
}

type Say = (...text: string[]) => void;
type Nope = (text: string) => void;

function move(
  state: GameState,
  direction: Direction,
  say: Say,
  nope: Nope,
): Cue {
  const to = rooms[state.room].exits[direction];
  if (!to) {
    nope(
      direction === "up" || direction === "down"
        ? `There's no way ${direction} from here.`
        : `You can't go ${direction} from here.`,
    );
    return "nope";
  }
  if (to === "store" && !state.flags.isStoreUnlocked) {
    nope("The store door is shut with a rusty {padlock}.");
    return "nope";
  }
  enter(state, to);
  say(roomText(state));
  return "step";
}

function enter(state: GameState, to: RoomId) {
  state.room = to;
  if (!state.visited.includes(to)) state.visited.push(to);
  if (state.flags.isCatNamed) state.locations.cat = to;
}

function act(
  state: GameState,
  command: Command,
  say: Say,
  nope: Nope,
): Cue | "meta" | void {
  const { verb } = command;
  const { flags } = state;

  if (verb === "help") {
    say(
      "Type a command, or pick words from the list as you type: a verb first, then a thing or a way to go. Words you come across in the story join the list.",
      "Your satchel holds what you carry. You can pick things up and put them down there too. Stuck? Ask for a {hint}.",
    );
    return "meta";
  }
  if (verb === "hint") {
    say(hint(state));
    return "meta";
  }
  if (verb === "inventory") {
    const items = carried(state).map((id) => labelOf(state, id));
    say(
      items.length
        ? `You're carrying: ${items.join(", ")}.`
        : "Your satchel is empty.",
    );
    return "meta";
  }
  if (verb === "wait") {
    say("You wait. The fog doesn't.");
    return;
  }
  if (verb === "look" && !command.object) {
    say(roomText(state));
    return;
  }
  if (verb === "go") {
    if (!command.object) {
      nope("Go where?");
      return "nope";
    }
    if (command.object === "stairs") {
      const way = state.room === "lantern" ? "down" : "up";
      return move(state, way, say, nope);
    }
    const exit = exitsOf(state).find(
      ({ to }) =>
        rooms[to].place === command.object ||
        rooms[to].place.split(" ").includes(command.object) ||
        to === command.object,
    );
    if (!exit) {
      nope(`You can't get to “${command.object}” from here.`);
      return "nope";
    }
    return move(state, exit.direction, say, nope);
  }
  if (verb === "call") return call(state, command.object, say, nope);
  if (verb === "fill" && command.target === "lamp") {
    return fill(state, "lamp", say, nope);
  }

  const resolved = resolve(state, command.object);
  if (resolved.kind === "absent") {
    nope(`You don't see any ${resolved.word} here.`);
    return "nope";
  }
  if (resolved.kind === "unknown") {
    nope(`The word “${resolved.word}” means nothing to you.`);
    return "nope";
  }
  const id = resolved.kind === "thing" ? resolved.id : null;
  const targetResolved = resolve(state, command.target);
  const target = targetResolved.kind === "thing" ? targetResolved.id : null;

  if (verb === "use") {
    if (!id) {
      nope("Use what?");
      return "nope";
    }
    return applyUse(state, id, say, nope);
  }

  if (!id) {
    if (verb === "examine" || verb === "look") {
      say(roomText(state));
      return;
    }
    if (verb === "read" && inScope(state).includes("note")) {
      return act(state, { ...command, object: "note" }, say, nope);
    }
    if (verb === "light" && state.room === "lantern") {
      return act(state, { ...command, object: "lamp" }, say, nope);
    }
    if (verb === "wind" && state.room === "clock") {
      return act(state, { ...command, object: "clock" }, say, nope);
    }
    nope(`${capitalize(verb)} what?`);
    return "nope";
  }

  switch (verb) {
    case "look":
    case "examine": {
      say(things[id].describe(state));
      if (id === "coat" && !flags.isCoatSearched) {
        flags.isCoatSearched = true;
        state.locations.matches = "cottage";
        say("In the pocket you find a box of {matches}.");
      }
      return;
    }
    case "take":
      return take(state, id, say, nope);
    case "drop": {
      if (!isCarried(state, id)) {
        nope("You aren't carrying that.");
        return "nope";
      }
      if (id === "sprat" && inScope(state).includes("gull")) {
        return feedGull(state, say);
      }
      state.locations[id] = state.room;
      say(`You put down ${theLabel(state, id)}.`);
      return "take";
    }
    case "read": {
      if (id === "note") {
        flags.hasReadNote = true;
        say(
          "“Gone across to the mainland with Hal, his leg again. Back by first light.",
          "The lamp's dry. {Fill|fill} it from the oil in the {store}. I keep the store locked, and the {key} is where that gull keeps all her treasures.",
          "{Wind|wind} the {clock}, or the {lamp} just sits there glowing and the ferry won't know it's us. — W.”",
        );
        return;
      }
      if (id === "logbook") {
        say(
          "“Oct 3. Fog all day. Gallery door blew open twice and put the light out. Latch rusted through. Until I fix it, it wants {wedging|wedge} shut with something long.",
          "Oct 4. Her ladyship had the kipper off the table. I named her well: the color of what was in that jar, and just as bitter before breakfast.",
          "Oct 5. Hal's leg. Going across.”",
        );
        return;
      }
      if (id === "key") {
        say("The tag says STORE.");
        return;
      }
      nope("There's nothing to read on it.");
      return "nope";
    }
    case "open":
      return open(state, id, say, nope);
    case "close": {
      if (id === "door") {
        if (flags.isDoorWedged) {
          say("It's wedged shut already.");
          return;
        }
        nope(
          "You shut it. A gust flings it open again at once. It needs {wedging|wedge} shut with something.",
        );
        return "nope";
      }
      if (id === "curtains") {
        say(
          flags.areCurtainsOpen
            ? "They're staying open tonight. That's the point."
            : "They're already drawn.",
        );
        return;
      }
      nope("That doesn't close.");
      return "nope";
    }
    case "give":
      return give(state, id, target, say, nope);
    case "unlock":
      return unlock(state, id, say, nope);
    case "fill":
      return fill(state, id, say, nope);
    case "light":
      return light(state, id, say, nope);
    case "wind":
      return wind(state, id, say, nope);
    case "wedge":
      return wedge(state, id, target, say, nope);
  }
}

function take(state: GameState, id: ThingId, say: Say, nope: Nope): Cue {
  const { flags } = state;
  if (isCarried(state, id)) {
    nope("You already have it.");
    return "nope";
  }
  if (!isTakeable(state, id)) {
    const refusals: Partial<Record<ThingId, string>> = {
      gull: "Absolutely not. She'd have your eye out.",
      cat: flags.isCatNamed
        ? "She allows one scratch behind the ear. That's all you're getting."
        : "She's well out of reach up in the rafters.",
      nest: flags.isGullGone
        ? "Most of it is rubbish."
        : "The gull jabs at your fingers. You keep your fingers.",
      drum: "It weighs more than you and the boat together.",
      tin: "It's jammed under the seat. You could {open} it, though.",
      logbook: "Better leave it where Wren will look for it.",
      coat: "It's Wren's spare. It can stay on its peg.",
      oar: "Leave it. The door would only blow open again.",
      boat: "You'll need it to get home.",
      lamp: "It's bolted inside the lens.",
    };
    nope(refusals[id] ?? "That's staying where it is.");
    return "nope";
  }
  state.locations[id] = "carried";
  const remarks: Partial<Record<ThingId, string>> = {
    sprat: "You take the sprat. Your fingers will smell of it for days.",
    key: "You take the brass key. Somewhere in the fog, a gull is plotting.",
    oar: "You heave the oar onto your shoulder.",
    can: "You unhook the oil can.",
  };
  say(remarks[id] ?? `You take ${theLabel(state, id)}.`);
  return "take";
}

function open(state: GameState, id: ThingId, say: Say, nope: Nope): Cue | void {
  const { flags } = state;
  switch (id) {
    case "tin":
      if (flags.isTinOpen) {
        say("It's already open.");
        return;
      }
      flags.isTinOpen = true;
      state.locations.sprat = "jetty";
      say(
        "You prise the lid off. Inside, packed in salt, is one silvery {sprat}.",
      );
      return "act";
    case "curtains":
      if (flags.areCurtainsOpen) {
        say("They're already open.");
        return;
      }
      flags.areCurtainsOpen = true;
      say(
        flags.isLampLit
          ? "You haul the curtains back, and light pours out into the fog."
          : "You haul the curtains back, ring by ring. Fog presses grey against the glass.",
      );
      return "act";
    case "padlock":
    case "store":
      return unlock(state, id, say, nope);
    case "coat":
      say(things.coat.describe(state));
      if (!flags.isCoatSearched) {
        flags.isCoatSearched = true;
        state.locations.matches = "cottage";
        say("In the pocket you find a box of {matches}.");
      }
      return;
    case "door":
      nope(
        flags.isDoorWedged
          ? "You'd rather it stayed shut."
          : "It's open more often than you'd like.",
      );
      return "nope";
    case "clock":
      say(
        "The case swings open on gears, chain and a square socket for a {crank}. You close it again.",
      );
      return;
    default:
      nope("That doesn't open.");
      return "nope";
  }
}

function feedGull(state: GameState, say: Say): Cue {
  state.flags.isGullGone = true;
  state.locations.gull = "nowhere";
  state.locations.sprat = "nowhere";
  state.locations.key = "path";
  say(
    "The gull snatches the sprat out of the air, gulps it whole, and lifts off into the fog, screaming as if you'd robbed her. In the abandoned nest, something glints: a brass {key}.",
  );
  return "act";
}

function give(
  state: GameState,
  id: ThingId,
  target: ThingId | null,
  say: Say,
  nope: Nope,
): Cue | void {
  if (creatures.includes(id) && target && !creatures.includes(target)) {
    return give(state, target, id, say, nope);
  }
  if (creatures.includes(id) && !target) {
    nope(
      id === "gull"
        ? "What would you give her? She looks like she'd eat anything that smells of the sea."
        : "What would you give her?",
    );
    return "nope";
  }
  if (!isCarried(state, id)) {
    nope("You aren't carrying that.");
    return "nope";
  }
  const scope = inScope(state);
  const to = target ?? creatures.find((creature) => scope.includes(creature));
  if (!to || !creatures.includes(to)) {
    nope("There's nobody here to give it to.");
    return "nope";
  }
  if (to === "gull") {
    if (id === "sprat") return feedGull(state, say);
    nope(
      `She looks at ${theLabel(state, id)}, then at you. Unimpressed. She wants something she can eat.`,
    );
    return "nope";
  }
  nope(
    id === "sprat"
      ? "She sniffs it, then gives you a look of deep contempt. She is a kipper cat."
      : "She isn't interested.",
  );
  return "nope";
}

function unlock(
  state: GameState,
  id: ThingId,
  say: Say,
  nope: Nope,
): Cue | void {
  if (id !== "padlock" && id !== "store") {
    nope("There's no lock on that.");
    return "nope";
  }
  if (state.flags.isStoreUnlocked) {
    say("It's already open.");
    return;
  }
  if (!isCarried(state, "key")) {
    nope("It's locked tight. You don't have the key.");
    return "nope";
  }
  state.flags.isStoreUnlocked = true;
  say(
    "The key turns with a gritty click and the padlock drops open. The {store} door swings in, {east} of you.",
  );
  return "act";
}

function fill(state: GameState, id: ThingId, say: Say, nope: Nope): Cue | void {
  const { flags } = state;
  if (id === "can") {
    if (flags.isCanFull) {
      say("It's already full.");
      return;
    }
    if (state.room !== "store") {
      nope("There's no oil here. The drum is in the store.");
      return "nope";
    }
    if (!isCarried(state, "can")) {
      state.locations.can = "carried";
      say("You unhook the can first.");
    }
    flags.isCanFull = true;
    say("You hold the can under the tap. Oil glugs in, gold and heavy.");
    return "act";
  }
  if (id === "lamp") {
    if (flags.isLampFilled) {
      say("It's already full.");
      return;
    }
    if (!isCarried(state, "can")) {
      nope("You've nothing to fill it with.");
      return "nope";
    }
    if (!flags.isCanFull) {
      nope("The can is empty. The oil is down in the store.");
      return "nope";
    }
    flags.isCanFull = false;
    flags.isLampFilled = true;
    say("You pour until the tank is brimming. The wick darkens as it drinks.");
    return "act";
  }
  if (id === "drum") {
    if (isCarried(state, "can")) return fill(state, "can", say, nope);
    nope("Fill what from it? You'd need something to carry the oil in.");
    return "nope";
  }
  nope("You can't fill that.");
  return "nope";
}

function light(
  state: GameState,
  id: ThingId,
  say: Say,
  nope: Nope,
): Cue | void {
  const { flags } = state;
  if (id === "matches") {
    if (state.room === "lantern") return light(state, "lamp", say, nope);
    nope("Lighting a match on its own won't help. Light something with it.");
    return "nope";
  }
  if (id === "stove") {
    nope("No time for tea. The ferry's coming.");
    return "nope";
  }
  if (id !== "lamp") {
    nope("That won't burn.");
    return "nope";
  }
  if (flags.isLampLit) {
    say("It's already burning.");
    return;
  }
  if (!isCarried(state, "matches")) {
    nope("You've nothing to light it with.");
    return "nope";
  }
  if (!flags.isLampFilled) {
    nope(
      "You strike a match and hold it to the wick. It flares, blackens and goes out. The tank is dry.",
    );
    return "nope";
  }
  if (!flags.isDoorWedged) {
    nope(
      "You strike a match. The wind through the gallery {door} snuffs it out before it reaches the wick.",
    );
    return "nope";
  }
  flags.isLampLit = true;
  say(
    "You strike a match and touch it to the wick. A blue bead of flame creeps round it, then stands up yellow and steady. Light floods the lens.",
  );
  if (!flags.areCurtainsOpen) {
    say("Behind the drawn {curtains}, though, nobody at sea will see it.");
  }
  if (!flags.isClockWound) {
    say(
      "And the lens stands still. From the sea it's a steady glow, and a steady glow means nothing to the ferry. The {clock} below needs winding.",
    );
  }
  return "act";
}

function wind(state: GameState, id: ThingId, say: Say, nope: Nope): Cue | void {
  if (id !== "clock" && id !== "weight" && id !== "crank") {
    nope("That doesn't wind.");
    return "nope";
  }
  if (state.room !== "clock") {
    nope("The clock is in the tower base.");
    return "nope";
  }
  if (state.flags.isClockWound) {
    say("It's wound. The weight will last till morning.");
    return;
  }
  if (!isCarried(state, "crank")) {
    nope(
      "You try to turn the socket with your fingers. It doesn't notice. It wants a {crank} handle.",
    );
    return "nope";
  }
  state.flags.isClockWound = true;
  say(
    "You fit the crank into the socket and wind. The weight climbs the chain, click by click, until it hangs high. Far above, something heavy begins to turn.",
  );
  return "act";
}

function wedge(
  state: GameState,
  id: ThingId,
  target: ThingId | null,
  say: Say,
  nope: Nope,
): Cue | void {
  if (id === "oar" && (!target || target === "door")) {
    return wedge(state, "door", "oar", say, nope);
  }
  if (id !== "door") {
    nope("There's nothing there to wedge.");
    return "nope";
  }
  if (state.flags.isDoorWedged) {
    say("It's already wedged shut.");
    return;
  }
  const tool = target ?? (isCarried(state, "oar") ? "oar" : null);
  if (!tool) {
    nope("You need something long and strong to brace it with.");
    return "nope";
  }
  if (tool !== "oar") {
    nope("That isn't long enough to hold it.");
    return "nope";
  }
  if (!isCarried(state, "oar")) {
    nope("You don't have the oar with you.");
    return "nope";
  }
  state.flags.isDoorWedged = true;
  state.locations.oar = "lantern";
  say(
    "You brace the oar between the door and the stair rail. The door shudders and stays shut. The room goes quiet.",
  );
  return "act";
}

function call(state: GameState, name: string, say: Say, nope: Nope): Cue {
  if (!name) {
    nope("Call who?");
    return "nope";
  }
  const word = name.split(" ").at(-1) ?? name;
  const isCatHere = inScope(state).includes("cat");
  if (word === secretWord) {
    if (!isCatHere) {
      nope("Nobody answers. Whoever you're calling isn't here.");
      return "nope";
    }
    if (state.flags.isCatNamed) {
      say("Marmalade blinks at you slowly. She's right here.");
      return "act";
    }
    state.flags.isCatNamed = true;
    say(
      "At her name, the cat pours herself down from the rafters, lands without a sound, and winds once around your ankles. {Marmalade|marmalade} has decided you'll do. She follows you, tail high.",
    );
    return "secret";
  }
  if (word === "gull" && inScope(state).includes("gull")) {
    nope("The gull screams back. She wins.");
    return "nope";
  }
  if (!isCatHere) {
    nope("Your voice disappears into the fog.");
    return "nope";
  }
  if (state.flags.isCatNamed) {
    nope("Marmalade ignores that. She has a name, and she knows you know it.");
    return "nope";
  }
  if (plainCatNames.has(word)) {
    nope("She looks at you as if you'd called her 'cat'. Which you did.");
    return "nope";
  }
  if (nearMisses.has(word)) {
    nope("One ear turns towards you. Warm, but that isn't her name.");
    return "nope";
  }
  nope("Nothing. She washes a paw.");
  return "nope";
}

function applyUse(
  state: GameState,
  id: ThingId,
  say: Say,
  nope: Nope,
): Cue | void {
  const { room } = state;
  if (id === "key" && room === "yard")
    return unlock(state, "padlock", say, nope);
  if (id === "crank" && room === "clock")
    return wind(state, "clock", say, nope);
  if (id === "matches" && room === "lantern") {
    return light(state, "lamp", say, nope);
  }
  if (id === "can" && room === "store") return fill(state, "can", say, nope);
  if (id === "can" && room === "lantern") return fill(state, "lamp", say, nope);
  if (id === "oar" && room === "lantern") {
    return wedge(state, "door", "oar", say, nope);
  }
  if (id === "sprat" && inScope(state).includes("gull")) {
    if (!isCarried(state, "sprat")) {
      nope("You aren't carrying that.");
      return "nope";
    }
    return feedGull(state, say);
  }
  nope("You can't see how to use that here.");
  return "nope";
}

export function hint(state: GameState) {
  const { flags } = state;
  const has = (id: ThingId) => isCarried(state, id);
  const leftAt = (id: ThingId, home?: RoomId) => {
    const location = state.locations[id];
    return location !== home && location in rooms
      ? `You left the ${things[id].word} at the ${rooms[location as RoomId].place}.`
      : null;
  };
  if (!flags.hasReadNote) {
    return "Wren left a note on the mooring post at the jetty. Start by reading it.";
  }
  if (!flags.isGullGone) {
    if (has("sprat"))
      return "The gull on the cliff path might trade for that sprat.";
    return flags.isTinOpen
      ? (leftAt("sprat", "jetty") ??
          "The sprat is at the jetty. Gulls love a sprat.")
      : "The gull won't move for nothing. What does the boat have that a gull would want?";
  }
  if (!flags.isStoreUnlocked) {
    return has("key")
      ? "The key fits the padlock on the store, in the yard."
      : (leftAt("key", "path") ??
          "The key is in the gull's nest now. Take it.");
  }
  if (!flags.isCanFull && !flags.isLampFilled) {
    return (
      leftAt("can", "store") ??
      "The lamp needs oil. Take the can in the store and fill it from the drum."
    );
  }
  if (!flags.isLampFilled) {
    return leftAt("can") ?? "Carry the oil up to the lamp and fill it.";
  }
  if (!has("matches") && !flags.isLampLit) {
    return (
      leftAt("matches") ??
      "You'll need a flame. Wren's coat in the cottage rattles when you look at it."
    );
  }
  if (!flags.isDoorWedged && !flags.isLampLit) {
    const oar = has("oar") ? null : leftAt("oar", "jetty");
    return oar
      ? `The gallery door will blow out any match. ${oar}`
      : "The gallery door will blow out any match. Wren's logbook says what to do, and the boat has something long.";
  }
  if (!flags.isLampLit) return "Light the lamp.";
  if (!flags.areCurtainsOpen)
    return "Open the curtains so the sea can see the light.";
  if (!flags.isClockWound) {
    return has("crank")
      ? "Wind the clock in the tower base with the crank."
      : (leftAt("crank", "cottage") ??
          "The clock in the tower base needs a crank. Wren keeps one by her stove.");
  }
  if (!flags.isCatNamed) {
    return "The light is turning. If you want more: the cat in the cottage has a name, and Wren's logbook knows it.";
  }
  return "You've done everything. Enjoy the view.";
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
