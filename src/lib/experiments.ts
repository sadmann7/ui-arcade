export interface Experiment {
  slug: string;
  title: string;
  description: string;
}

export const experiments: Experiment[] = [
  {
    slug: "calendar-snake",
    title: "Calendar Snake",
    description:
      "Snake played in a calendar. The head is the focused date, the body is the selection, and meetings get in the way.",
  },
  {
    slug: "computer",
    title: "Computer",
    description:
      "A computer built from NAND gates, wired up in the browser: a 4-bit adder, a clock and register, a CPU, then a RISC-V core that runs Doom.",
  },
  {
    slug: "containment-breach",
    title: "Containment Breach",
    description:
      "Fight an adversarial createAgent AI over the same live reactor controls using data-agent-hidden stealth, redacted OTP codes, firewall confirm gates and details.cancel().",
  },
  {
    slug: "doom-grid",
    title: "Doom grid",
    description:
      "Play Freedoom drawn into a UI SDK grid, one cell per pixel, and see what each resolution costs.",
  },
  {
    slug: "find-dungeon",
    title: "Ctrl+F Dungeon",
    description:
      "500 sealed accordion rooms where Ctrl+F (beforematch) is your torch, greedy searches wake Mimics, and a reorderable Tree is your loot satchel.",
  },
  {
    slug: "grid-snake",
    title: "Grid Snake",
    description:
      "Snake swims through a spreadsheet. Every cell it covers turns into a glowing character, so the body reads as a heat map.",
  },
  {
    slug: "infinite-combobox",
    title: "Infinite combobox",
    description:
      "Every option opens another combobox, 400 layers deep. Escape climbs back up one at a time.",
  },
  {
    slug: "menu-tetris",
    title: "Menu Tetris",
    description:
      "Tetris with toolbars, menubars and tab lists for pieces. A full row only clears once you arrow through every cell in it.",
  },
  {
    slug: "popover-hell",
    title: "Popover Bullet Hell",
    description:
      "Bullet hell where your ship is document.activeElement moving via spatialMove(), every bullet is a top-layer Popover on a moving anchor, and Game Over is a modal AlertDialog.",
  },
  {
    slug: "slider-3d",
    title: "Slider 3D",
    description:
      "A real-time 3D raycaster rendered purely in vertical range Sliders — grab any wall's ceiling or floor thumb to crush crimson vaults open and walk through.",
  },
];
