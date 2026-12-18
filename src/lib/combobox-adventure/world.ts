export type RoomId =
  | "jetty"
  | "path"
  | "yard"
  | "store"
  | "cottage"
  | "clock"
  | "lantern";

export type Direction = "north" | "south" | "east" | "west" | "up" | "down";

export type ThingId =
  | "note"
  | "boat"
  | "post"
  | "tin"
  | "sprat"
  | "oar"
  | "gull"
  | "nest"
  | "key"
  | "padlock"
  | "tower"
  | "cottage"
  | "store"
  | "drum"
  | "can"
  | "stove"
  | "logbook"
  | "coat"
  | "matches"
  | "crank"
  | "jar"
  | "cat"
  | "clock"
  | "weight"
  | "stairs"
  | "lens"
  | "lamp"
  | "curtains"
  | "door"
  | "fog"
  | "sea";

export type Location = RoomId | "carried" | "nowhere" | "everywhere";

export interface Flags {
  isTinOpen: boolean;
  isGullGone: boolean;
  isStoreUnlocked: boolean;
  isCoatSearched: boolean;
  isCanFull: boolean;
  isClockWound: boolean;
  areCurtainsOpen: boolean;
  isDoorWedged: boolean;
  isLampFilled: boolean;
  isLampLit: boolean;
  isCatNamed: boolean;
  hasReadNote: boolean;
  hasWon: boolean;
}

export interface GameState {
  room: RoomId;
  locations: Record<ThingId, Location>;
  flags: Flags;
  known: string[];
  visited: RoomId[];
  moves: number;
  horns: number;
}

export interface Room {
  name: string;
  place: string;
  exits: Partial<Record<Direction, RoomId>>;
  describe: (state: GameState) => string;
}

export interface Thing {
  word: string;
  aliases: string[];
  start: Location;
  isPortable?: boolean;
  label?: (state: GameState) => string;
  describe: (state: GameState) => string;
}

export const directions: Direction[] = [
  "north",
  "south",
  "east",
  "west",
  "up",
  "down",
];

function isHere(state: GameState, id: ThingId) {
  return state.locations[id] === state.room;
}

export const rooms: Record<RoomId, Room> = {
  jetty: {
    name: "The jetty",
    place: "jetty",
    exits: { north: "path" },
    describe: (state) =>
      [
        "Stone steps climb from a jetty slick with weed. Wren's {boat} knocks against the mooring {post}",
        isHere(state, "note")
          ? ", and a {note} flaps on a nail there."
          : ", where Wren's note used to flap.",
        " Far above, the lighthouse stands dark in the fog. A path climbs {north}.",
      ].join(""),
  },
  path: {
    name: "The cliff path",
    place: "cliff path",
    exits: { south: "jetty", north: "yard" },
    describe: (state) =>
      state.flags.isGullGone
        ? "Steps cut into the rock zigzag up through the fog. On a ledge at head height sits an abandoned {nest} of rope ends and bottle caps. The path goes on {north} to the top, or back {south} to the jetty."
        : "Steps cut into the rock zigzag up through the fog. On a ledge at head height, a herring {gull} sits on a {nest} of rope ends and bottle caps, glaring at you. The path goes on {north} to the top, or back {south} to the jetty.",
  },
  yard: {
    name: "The yard",
    place: "yard",
    exits: { south: "path", north: "clock", west: "cottage", east: "store" },
    describe: (state) =>
      [
        "A walled yard at the top of the rock, scoured bare by the wind. The {tower} rises to the {north}, its door open on darkness. Wren's {cottage} crouches to the {west}.",
        state.flags.isStoreUnlocked
          ? " To the {east}, the {store} stands open."
          : " To the {east}, the {store} door is shut with a rusty {padlock}.",
        " Steps lead back {south}.",
      ].join(""),
  },
  store: {
    name: "The store",
    place: "store",
    exits: { west: "yard" },
    describe: (state) =>
      [
        "A cold stone room that smells of paraffin and paint. A big {drum} of lamp oil lies on a wooden cradle, a brass tap at one end.",
        isHere(state, "can") ? " An oil {can} hangs from a hook." : "",
        " The yard is back {west}.",
      ].join(""),
  },
  cottage: {
    name: "Wren's cottage",
    place: "cottage",
    exits: { east: "yard" },
    describe: (state) =>
      [
        "One low room. A cold {stove}, a table with a {logbook} open on it, and Wren's {coat} on a peg by the door.",
        isHere(state, "crank")
          ? " A {crank} handle hangs on a hook by the stove."
          : "",
        isHere(state, "matches")
          ? " A box of {matches} sits on the table."
          : "",
        " A shelf holds one empty {jar}.",
        state.flags.isCatNamed
          ? ""
          : " Something shifts up in the rafters: a {cat}, all eyes.",
        " The door is back {east}.",
      ].join(""),
  },
  clock: {
    name: "The tower base",
    place: "tower",
    exits: { south: "yard", up: "lantern" },
    describe: (state) =>
      state.flags.isClockWound
        ? "Inside the tower. Iron {stairs} spiral {up} into the dark. The {clock} ticks steadily in its tall case, its iron {weight} hanging high on the chain. The yard is back {south}."
        : "Inside the tower. Iron {stairs} spiral {up} into the dark. Against the wall stands the {clock}, a tall case of gears and chain. Its iron {weight} has run all the way down to the floor. The yard is back {south}.",
  },
  lantern: {
    name: "The lantern room",
    place: "lantern room",
    exits: { down: "clock" },
    describe: (state) =>
      [
        "The top of the tower. The great glass {lens} fills the room, and inside it sits the {lamp}",
        state.flags.isLampLit ? ", burning." : ", dark.",
        state.flags.areCurtainsOpen
          ? " The {curtains} are open, and fog presses grey against the windows."
          : " Heavy {curtains} are drawn all round the windows.",
        state.flags.isDoorWedged
          ? " The gallery {door} is wedged shut with an oar."
          : " The gallery {door} bangs in the wind, letting the cold in.",
        " The stairs go back {down}.",
      ].join(""),
  },
};

export const things: Record<ThingId, Thing> = {
  note: {
    word: "note",
    aliases: ["page", "paper"],
    start: "jetty",
    isPortable: true,
    label: () => "Wren's note",
    describe: () =>
      "A page torn from a logbook, in Wren's square hand. You could {read} it.",
  },
  boat: {
    word: "boat",
    aliases: ["rowboat", "dinghy"],
    start: "jetty",
    describe: (state) =>
      [
        "Wren's old clinker rowboat, more patch than plank.",
        isHere(state, "oar")
          ? " A long {oar} lies across the seats."
          : " One oar is gone, and you have it.",
        state.flags.isTinOpen
          ? " The bait {tin} sits open under the seat."
          : " A bait {tin} rattles under the seat.",
      ].join(""),
  },
  post: {
    word: "post",
    aliases: ["mooring", "nail"],
    start: "jetty",
    describe: (state) =>
      isHere(state, "note")
        ? "A mooring post worn smooth by rope. Wren has nailed a {note} to it."
        : "A mooring post worn smooth by rope. A bare nail sticks out of it.",
  },
  tin: {
    word: "tin",
    aliases: ["bait", "bait tin"],
    start: "jetty",
    describe: (state) =>
      state.flags.isTinOpen
        ? "A dented bait tin, open, smelling strongly of the sea."
        : "A dented bait tin with a tight lid, jammed under the seat. You could {open} it.",
  },
  sprat: {
    word: "sprat",
    aliases: ["fish", "bait"],
    start: "nowhere",
    isPortable: true,
    label: () => "sprat",
    describe: () => "A small salted fish. Silver, stiff, and very fragrant.",
  },
  oar: {
    word: "oar",
    aliases: ["paddle"],
    start: "jetty",
    isPortable: true,
    label: () => "oar",
    describe: () =>
      "A long ash oar, heavy and straight. Long enough to brace a door, or row a boat.",
  },
  gull: {
    word: "gull",
    aliases: ["bird", "seagull", "herring gull"],
    start: "path",
    describe: () =>
      "She's enormous, and furious about it. Now and then she shifts and something under her catches the light. Her yellow eye follows your hands, looking for anything worth {giving|give} her.",
  },
  nest: {
    word: "nest",
    aliases: ["ledge", "caps", "bottle caps"],
    start: "path",
    describe: (state) =>
      !state.flags.isGullGone
        ? "You can't see much past the gull. Something metal glints under her."
        : isHere(state, "key")
          ? "Rope ends, bottle caps, a doll's shoe, and a brass {key}."
          : "Rope ends, bottle caps and a doll's shoe. Nothing you want.",
  },
  key: {
    word: "key",
    aliases: ["brass key"],
    start: "nowhere",
    isPortable: true,
    label: () => "brass key",
    describe: () =>
      "A brass key on a paper tag. The tag says STORE in Wren's hand.",
  },
  padlock: {
    word: "padlock",
    aliases: ["lock", "door", "store door"],
    start: "yard",
    describe: (state) =>
      state.flags.isStoreUnlocked
        ? "The padlock hangs open on its hasp."
        : "Old, salt-crusted, very locked. You'd need the key to {unlock} it.",
  },
  tower: {
    word: "tower",
    aliases: ["lighthouse"],
    start: "yard",
    describe: (state) =>
      state.flags.isLampLit
        ? "Whitewashed and tall, with light pouring from the top."
        : "Whitewashed and tall, and dark at the top where the light should be.",
  },
  cottage: {
    word: "cottage",
    aliases: ["house", "home"],
    start: "yard",
    describe: () =>
      "Low and thick-walled, built to sit out storms. No smoke from the chimney.",
  },
  store: {
    word: "store",
    aliases: ["shed", "storeroom"],
    start: "yard",
    describe: (state) =>
      state.flags.isStoreUnlocked
        ? "A squat stone store, its door open."
        : "A squat stone store. Its door is shut with a {padlock}.",
  },
  drum: {
    word: "drum",
    aliases: ["barrel", "tap", "oil", "cradle"],
    start: "store",
    describe: () =>
      "A drum of lamp oil, most of it still there. Hold something under the tap and you could {fill} it.",
  },
  can: {
    word: "can",
    aliases: ["oil can", "oilcan"],
    start: "store",
    isPortable: true,
    label: (state) => (state.flags.isCanFull ? "oil can (full)" : "oil can"),
    describe: (state) =>
      state.flags.isCanFull
        ? "A long-spouted oil can, full and heavy."
        : "A long-spouted oil can. Empty.",
  },
  stove: {
    word: "stove",
    aliases: ["range", "oven"],
    start: "cottage",
    describe: () => "Cold. Wren left in a hurry.",
  },
  logbook: {
    word: "logbook",
    aliases: ["log", "book", "diary"],
    start: "cottage",
    describe: () =>
      "Wren's keeper's log, open at the latest page. You could {read} it.",
  },
  coat: {
    word: "coat",
    aliases: ["oilskin", "pocket", "peg"],
    start: "cottage",
    describe: () =>
      "Wren's spare oilskin, stiff with salt. Something rattles in the pocket.",
  },
  matches: {
    word: "matches",
    aliases: ["match", "matchbox", "box"],
    start: "nowhere",
    isPortable: true,
    label: () => "matches",
    describe: () =>
      "Storm matches, a dozen left. They'll {light} in a gale, but they won't stay lit in one.",
  },
  crank: {
    word: "crank",
    aliases: ["handle", "crank handle", "hook"],
    start: "cottage",
    isPortable: true,
    label: () => "crank handle",
    describe: () =>
      "An iron crank handle with a square end, the kind that fits a winding drum.",
  },
  jar: {
    word: "jar",
    aliases: ["shelf", "glass"],
    start: "cottage",
    describe: () =>
      "An empty jar, licked clean. Shreds of orange peel cling to the glass. The label has worn off.",
  },
  cat: {
    word: "cat",
    aliases: ["puss", "kitty", "rafters", "marmalade"],
    start: "cottage",
    describe: (state) =>
      state.flags.isCatNamed
        ? "Marmalade, orange as a lit match, keeping an eye on you."
        : "A ginger cat on a beam above the table. She looks at you as if you're late. She won't come down for 'puss', but she might if you {call} her by her name.",
  },
  clock: {
    word: "clock",
    aliases: ["clockwork", "gears", "case", "socket", "drum"],
    start: "clock",
    describe: (state) =>
      state.flags.isClockWound
        ? "The clockwork ticks, and far above, the lens turns with it."
        : "The clockwork that turns the lens, so the light flashes instead of just glowing. It has run down. A square socket in its side wants a crank, so you can {wind} it.",
  },
  weight: {
    word: "weight",
    aliases: ["chain"],
    start: "clock",
    describe: (state) =>
      state.flags.isClockWound
        ? "A lump of iron the size of a loaf, hanging high and sinking slowly."
        : "A lump of iron the size of a loaf, resting on the floor at the end of its chain.",
  },
  stairs: {
    word: "stairs",
    aliases: ["stair", "steps", "staircase"],
    start: "clock",
    describe: () => "An iron spiral, going {up}.",
  },
  lens: {
    word: "lens",
    aliases: ["prisms", "glass"],
    start: "lantern",
    describe: (state) =>
      state.flags.isClockWound
        ? "Rings of glass prisms taller than you, turning slowly on their bed."
        : "Rings of glass prisms taller than you, standing still.",
  },
  lamp: {
    word: "lamp",
    aliases: ["wick", "light", "tank", "burner"],
    start: "lantern",
    describe: (state) =>
      state.flags.isLampLit
        ? "The wick burns tall and yellow inside the lens."
        : state.flags.isLampFilled
          ? "A brass oil lamp, its tank full, its wick dark."
          : "A brass oil lamp with a thick wick. Its tank is bone dry.",
  },
  curtains: {
    word: "curtains",
    aliases: ["curtain", "windows", "window"],
    start: "lantern",
    describe: (state) =>
      state.flags.areCurtainsOpen
        ? "Pulled back. Nothing but fog beyond the glass."
        : "Heavy canvas, drawn by day so the sun can't focus through the lens and set the room alight. At night they should be {open}.",
  },
  door: {
    word: "door",
    aliases: ["gallery", "gallery door", "latch"],
    start: "lantern",
    describe: (state) =>
      state.flags.isDoorWedged
        ? "Wedged shut with the oar. It shudders, but it holds."
        : "The door out to the gallery. Its latch has rusted away, so every gust throws it open. It won't stay {shut|close}.",
  },
  fog: {
    word: "fog",
    aliases: ["mist"],
    start: "everywhere",
    describe: () => "Thick, wet and getting thicker.",
  },
  sea: {
    word: "sea",
    aliases: ["reef", "ferry", "water", "waves"],
    start: "everywhere",
    describe: () =>
      "Somewhere out there is the reef, and the night ferry coming towards it.",
  },
};

export const thingIds = Object.keys(things) as ThingId[];
