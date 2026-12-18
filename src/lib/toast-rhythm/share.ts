import { accuracyOf, rankOf, type Tally } from "./game";

export function shareText(tally: Tally, hasFailed: boolean) {
  const outcome = hasFailed ? "Inbox overflow" : "Inbox zero";
  return [
    `Toast Rhythm · ${outcome}`,
    `${tally.score.toLocaleString("en-US")} points · rank ${rankOf(tally, hasFailed)}`,
    `${accuracyOf(tally)}% on time · ${tally.maxCombo} max combo`,
  ].join("\n");
}

export type ShareResult = "shared" | "copied" | "canceled" | "failed";

export async function shareScore(
  text: string,
  url: string,
): Promise<ShareResult> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share({ text, url });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "canceled";
      }
    }
  }
  try {
    await navigator.clipboard.writeText(`${text}\n${url}`);
    return "copied";
  } catch {
    return "failed";
  }
}
