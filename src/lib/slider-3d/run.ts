export const RUN_DURATION_MS = 60_000;

export type RunStatus = "ready" | "running" | "won" | "lost";

export interface RunSummary {
  outcome: "won" | "lost";
  elapsedMs: number;
  relics: number;
  totalRelics: number;
  wallsCrushed: number;
  sliderDrags: number;
}

export function formatRunSeconds(ms: number) {
  const clamped = Math.max(0, ms);
  return `${(clamped / 1000).toFixed(1)}s`;
}

export function buildResultShareUrl(baseHref: string, summary: RunSummary) {
  const url = new URL(baseHref);
  url.searchParams.set("outcome", summary.outcome);
  url.searchParams.set("time", (summary.elapsedMs / 1000).toFixed(1));
  url.searchParams.set("relics", String(summary.relics));
  url.searchParams.set("crushed", String(summary.wallsCrushed));
  url.searchParams.set("drags", String(summary.sliderDrags));
  return url.toString();
}

export function parseSharedRun(
  search: string,
  totalRelics: number,
): RunSummary | null {
  const params = new URLSearchParams(search);
  const outcome = params.get("outcome");
  if (outcome !== "won" && outcome !== "lost") return null;

  const rawTime = params.get("time");
  const rawRelics = params.get("relics");
  const rawCrushed = params.get("crushed");
  const rawDrags = params.get("drags");
  if (
    rawTime === null ||
    rawRelics === null ||
    rawCrushed === null ||
    rawDrags === null
  ) {
    return null;
  }

  const timeSec = Number(rawTime);
  const relics = Number(rawRelics);
  const wallsCrushed = Number(rawCrushed);
  const sliderDrags = Number(rawDrags);

  if (
    !Number.isFinite(timeSec) ||
    timeSec < 0 ||
    timeSec > RUN_DURATION_MS / 1000 ||
    !Number.isInteger(relics) ||
    relics < 0 ||
    relics > totalRelics ||
    (outcome === "won" && relics !== totalRelics) ||
    !Number.isInteger(wallsCrushed) ||
    wallsCrushed < 0 ||
    !Number.isInteger(sliderDrags) ||
    sliderDrags < 0
  ) {
    return null;
  }

  return {
    outcome,
    elapsedMs: Math.round(timeSec * 1000),
    relics,
    totalRelics,
    wallsCrushed,
    sliderDrags,
  };
}
