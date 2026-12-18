import type { LevelId } from "./levels";

const STORAGE_KEY = "calendar-sweeper:best";

export type BestTimes = Partial<Record<LevelId, number>>;

const empty: BestTimes = {};

function read(): BestTimes {
  try {
    const parsed: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "{}",
    );
    if (!parsed || typeof parsed !== "object") return empty;
    return Object.fromEntries(
      Object.entries(parsed).filter(
        ([, value]) => Number.isInteger(value) && value > 0,
      ),
    );
  } catch {
    return empty;
  }
}

export interface BestStore {
  get: () => BestTimes;
  getServer: () => BestTimes;
  record: (level: LevelId, seconds: number) => boolean;
  subscribe: (listener: () => void) => () => void;
}

export function createBestStore(): BestStore {
  let best: BestTimes | null = null;
  const listeners = new Set<() => void>();

  function get() {
    best ??= read();
    return best;
  }

  return {
    get,
    getServer: () => empty,
    record(level, seconds) {
      const current = get()[level];
      if (current !== undefined && current <= seconds) return false;
      best = { ...get(), [level]: seconds };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(best));
      } catch {}
      for (const listener of listeners) listener();
      return true;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${String(seconds % 60).padStart(2, "0")}`;
}

export function spokenTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  const parts = [];
  if (minutes > 0) parts.push(`${minutes} minute${minutes === 1 ? "" : "s"}`);
  if (rest > 0 || minutes === 0) {
    parts.push(`${rest} second${rest === 1 ? "" : "s"}`);
  }
  return parts.join(" ");
}
