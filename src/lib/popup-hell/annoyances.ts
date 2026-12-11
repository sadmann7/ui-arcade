export type AnnoyanceKind =
  | "cookie"
  | "newsletter"
  | "confirm"
  | "rate"
  | "update"
  | "tooltip";

export interface AnnoyanceSpec {
  kind: AnnoyanceKind;
  name: string;
  bulletLabel: string;
  bulletAction?: string;
  hitTitle: string;
  hitBody: string;
  dismissLabel: string;
}

export const ANNOYANCES: Record<AnnoyanceKind, AnnoyanceSpec> = {
  cookie: {
    kind: "cookie",
    name: "Cookie banner",
    bulletLabel: "Cookies?",
    bulletAction: "Accept",
    hitTitle: "We value your privacy",
    hitBody: "Allow 412 partners to track your focus across every node?",
    dismissLabel: "Accept all",
  },
  newsletter: {
    kind: "newsletter",
    name: "Newsletter toast",
    bulletLabel: "Subscribe?",
    hitTitle: "Subscribe to our newsletter?",
    hitBody: "Get weekly popup tips delivered straight to your viewport.",
    dismissLabel: "No thanks",
  },
  confirm: {
    kind: "confirm",
    name: "Confirmation dialog",
    bulletLabel: "Are you sure?",
    hitTitle: "Are you sure?",
    hitBody: "Leaving this node may discard unsaved dodges.",
    dismissLabel: "I'm sure",
  },
  rate: {
    kind: "rate",
    name: "App rating prompt",
    bulletLabel: "Rate app",
    hitTitle: "Enjoying Popover Hell?",
    hitBody: "Take a second to leave a 5-star review right now.",
    dismissLabel: "Remind me later",
  },
  update: {
    kind: "update",
    name: "Update notice",
    bulletLabel: "Update now",
    hitTitle: "Update available",
    hitBody: "Restart immediately to apply Popup OS 9.4.2.",
    dismissLabel: "Not now",
  },
  tooltip: {
    kind: "tooltip",
    name: "Help tooltip",
    bulletLabel: "Tip",
    hitTitle: "Quick tip",
    hitBody: "Did you know? Dodging popups keeps your shields intact.",
    dismissLabel: "Got it",
  },
};

const WAVE_POOLS: readonly (readonly AnnoyanceKind[])[] = [
  ["tooltip", "newsletter", "rate", "cookie", "confirm", "newsletter"],
  [
    "tooltip",
    "update",
    "confirm",
    "cookie",
    "rate",
    "newsletter",
    "update",
    "cookie",
  ],
  [
    "tooltip",
    "confirm",
    "update",
    "cookie",
    "newsletter",
    "rate",
    "confirm",
    "cookie",
    "update",
    "rate",
  ],
  [
    "tooltip",
    "cookie",
    "confirm",
    "update",
    "newsletter",
    "rate",
    "cookie",
    "confirm",
    "update",
    "newsletter",
    "rate",
    "cookie",
  ],
];

export function pickAnnoyanceForWave(
  slot: number,
  wave: number,
): AnnoyanceKind {
  const index = Math.min(Math.max(1, wave), WAVE_POOLS.length) - 1;
  const pool = WAVE_POOLS[index] ?? WAVE_POOLS[0];
  return pool?.[slot % pool.length] ?? "cookie";
}
