"use client";

import { Button } from "@ui-sdk/react/button";
import * as React from "react";

import type { ShareResult } from "@/lib/toast-rhythm/share";

import { accuracyOf, rankOf, type Tally } from "@/lib/toast-rhythm/game";

interface ResultsPanelProps {
  tally: Tally;
  hasFailed: boolean;
  best: number;
  buttonRef: React.Ref<HTMLButtonElement>;
  onRestart: () => void;
  onShare: () => Promise<ShareResult>;
}

const shareLabels: Record<ShareResult, string> = {
  shared: "Shared",
  copied: "Copied",
  canceled: "Share score",
  failed: "Couldn't share",
};

export function ResultsPanel({
  tally,
  hasFailed,
  best,
  buttonRef,
  onRestart,
  onShare,
}: ResultsPanelProps) {
  const [shared, setShared] = React.useState<ShareResult | null>(null);
  const rank = rankOf(tally, hasFailed);
  const isBest = tally.score > 0 && tally.score >= best;
  const rows = [
    ["Perfect", tally.perfect],
    ["Great", tally.great],
    ["Good", tally.good],
    ["Missed", tally.miss],
    ["Max combo", tally.maxCombo],
    ["On time", `${accuracyOf(tally)}%`],
  ] as const;

  return (
    <section
      aria-labelledby="toast-rhythm-result"
      className="relative mt-6 w-[min(420px,calc(100%-24px))] rounded-[22px] border border-white/10 bg-[#14151f]/95 p-5 sm:mt-10"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2
            id="toast-rhythm-result"
            className="text-xl font-semibold text-white"
          >
            {hasFailed ? "Inbox overflow" : "Inbox zero"}
          </h2>
          <p className="mt-1 text-sm text-white/70">
            {hasFailed
              ? "Eight unread and the day buried you."
              : "Clocked out with every toast handled."}
          </p>
        </div>
        <p
          className="grid size-14 shrink-0 place-items-center rounded-[16px] border border-white/15 text-3xl font-bold text-white data-[rank=F]:text-[#ff7a6b] data-[rank=S]:text-[#7dffc0]"
          data-rank={rank}
        >
          <span className="sr-only">Rank </span>
          {rank}
        </p>
      </div>
      <p className="mt-4 text-4xl font-semibold tracking-[-0.03em] text-white tabular-nums">
        {tally.score.toLocaleString("en-US")}
        <span className="ml-2 text-sm font-normal tracking-normal text-white/60">
          {isBest ? "New best" : `Best ${best.toLocaleString("en-US")}`}
        </span>
      </p>
      <dl className="mt-4 grid grid-cols-3 gap-x-3 gap-y-2 text-xs">
        {rows.map(([label, value]) => (
          <div key={label} className="flex flex-col">
            <dt className="text-white/55">{label}</dt>
            <dd className="text-base font-semibold text-white tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 flex gap-2">
        <Button
          ref={buttonRef}
          onClick={onRestart}
          className="inline-flex h-11 flex-1 items-center justify-center rounded-full bg-[#5ec8ff] px-5 text-sm font-semibold text-[#04131c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Play again
        </Button>
        <Button
          onClick={async () => setShared(await onShare())}
          className="inline-flex h-11 flex-1 items-center justify-center rounded-full border border-white/20 px-5 text-sm font-semibold text-white hover:border-white/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {shared ? shareLabels[shared] : "Share score"}
        </Button>
      </div>
    </section>
  );
}
