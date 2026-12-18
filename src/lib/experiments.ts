export interface Experiment {
  slug: string;
  title: string;
  description: string;
}

export const experiments: Experiment[] = [
  {
    slug: "calendar-sweeper",
    title: "Calendar Sweeper",
    description:
      "Clear your calendar in a date picker. Hidden meetings are the mines, every open day counts the busy days around it, and the board runs across months you page with the arrows.",
  },
  {
    slug: "accordion-platformer",
    title: "Accordion Ascent",
    description:
      "Ride accordion panels, squash spikes and collect gems on a six-level climb to the flag.",
  },
  {
    slug: "combobox-adventure",
    title: "Combobox Adventure",
    description:
      "A short text adventure played entirely through a combobox. Its suggestions are the words you know, your satchel is a multi-select, and one word is never suggested.",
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
    slug: "form-boss",
    title: "Form Boss",
    description:
      "Fight a sign-up form that rewrites its own rules. Submit valid fields to hit back before the validation errors take your last heart.",
  },
  {
    slug: "grid-snake",
    title: "Grid Snake",
    description:
      "Snake swims through a spreadsheet. Every cell it covers turns into a glowing character, so the body reads as a heat map.",
  },
  {
    slug: "kanban-push",
    title: "Kanban Push",
    description:
      "Push cards into Done across 12 kanban puzzles. Work around blocked cards, locked columns and WIP limits to finish on par.",
  },
  {
    slug: "menu-tetris",
    title: "Menu Tetris",
    description:
      "Tetris with toolbars, menubars and tab lists for pieces. A full row only clears once you arrow through every cell in it.",
  },
  {
    slug: "popup-storm",
    title: "Popup Storm",
    description:
      "Dodge cookie banners, newsletter prompts and “Are you sure?” popups. Your ship is the focused element, every popup is a real top-layer Popover, and three hits trap you in a modal.",
  },
  {
    slug: "slider-3d",
    title: "Slider 3D",
    description:
      "A real-time 3D raycaster rendered purely in vertical range Sliders — grab any wall's ceiling or floor thumb to crush crimson vaults open and walk through.",
  },
  {
    slug: "toast-rhythm",
    title: "Toast Rhythm",
    description:
      "A rhythm game played with toast notifications. Press each toast's button on the kick, swipe the spam away on the clap, and keep the inbox at zero.",
  },
];
