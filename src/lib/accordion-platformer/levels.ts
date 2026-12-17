export interface Floor {
  name: string;
  top: number;
  lift: number;
  isOpen?: boolean;
  isLocked?: boolean;
  hasSpikes?: boolean;
  boost?: number;
  isBridge?: boolean;
}

export interface Level {
  name: string;
  hint: string;
  isSingle?: boolean;
  floors: [Floor, Floor, Floor, Floor, Floor];
}

export const levels: Level[] = [
  {
    name: "First Light",
    hint: "Grab all three gems and reach the flag. Open panel 4 to climb higher.",
    floors: [
      { name: "Camp", top: 418, lift: 110 },
      { name: "Brook", top: 450, lift: 106, isOpen: true },
      { name: "Grove", top: 276, lift: 94 },
      { name: "Ridge", top: 350, lift: 142 },
      { name: "Peak", top: 268, lift: 110, isOpen: true, isLocked: true },
    ],
  },
  {
    name: "Bramble Pass",
    hint: "Close the red panels to squash their spikes. Ride panel 3 up to the pass.",
    floors: [
      { name: "Camp", top: 432, lift: 95 },
      { name: "Thorn", top: 358, lift: 96, hasSpikes: true, isOpen: true },
      { name: "Grove", top: 418, lift: 118 },
      { name: "Briar", top: 244, lift: 84, hasSpikes: true, isOpen: true },
      { name: "Pass", top: 180, lift: 50, isLocked: true },
    ],
  },
  {
    name: "Drawbridge",
    hint: "Raise panel 1. Close panel 3 to walk from the locked ledge to panel 4.",
    floors: [
      { name: "Camp", top: 440, lift: 122 },
      { name: "Ledge", top: 294, lift: 100, isLocked: true },
      { name: "Bridge", top: 294, lift: 148, isOpen: true, isBridge: true },
      { name: "Falls", top: 294, lift: 74 },
      { name: "Crest", top: 154, lift: 60, isLocked: true },
    ],
  },
  {
    name: "Switchback",
    isSingle: true,
    hint: "Only one panel can open at a time. Switch lifts as you cross.",
    floors: [
      { name: "Trail", top: 438, lift: 116 },
      { name: "Bluff", top: 244, lift: 80 },
      { name: "Vale", top: 422, lift: 146 },
      { name: "Dune", top: 286, lift: 100 },
      { name: "Peak", top: 154, lift: 80, isLocked: true },
    ],
  },
  {
    name: "Secret Spring",
    hint: "Open panel 3 to find a second accordion. Its Boost lifts you even higher.",
    floors: [
      { name: "Camp", top: 398, lift: 130 },
      { name: "Briar", top: 334, lift: 118, hasSpikes: true, isOpen: true },
      { name: "Spring", top: 442, lift: 104, boost: 114 },
      { name: "Cliff", top: 152, lift: 66, isLocked: true },
      { name: "Roost", top: 320, lift: 94, isOpen: true },
    ],
  },
  {
    name: "Moonrise",
    isSingle: true,
    hint: "Switch from panel 1 to panel 3. Ride both lifts inside 3 to the tower.",
    floors: [
      { name: "Trail", top: 442, lift: 128 },
      { name: "Thorn", top: 244, lift: 84, hasSpikes: true, isOpen: true },
      { name: "Hollow", top: 440, lift: 104, boost: 98 },
      { name: "Tower", top: 192, lift: 58 },
      { name: "Moon", top: 156, lift: 80, isLocked: true },
    ],
  },
];
