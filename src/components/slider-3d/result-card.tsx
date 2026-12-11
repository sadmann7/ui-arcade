"use client";

import { announce } from "@ui-sdk/core";
import { Button } from "@ui-sdk/react/button";
import { cn } from "cn";
import * as React from "react";

import {
  buildResultShareUrl,
  formatRunSeconds,
  type RunSummary,
} from "@/lib/slider-3d/run";

interface ResultCardProps {
  summary: RunSummary;
  columns: number;
  onPlayAgain: () => void;
}

export function ResultCard({ summary, columns, onPlayAgain }: ResultCardProps) {
  const headingId = React.useId();
  const cardRef = React.useRef<HTMLDivElement>(null);
  const copyTimerRef = React.useRef<number | null>(null);
  const [copyState, setCopyState] = React.useState<"idle" | "copied" | "error">(
    "idle",
  );

  React.useEffect(() => {
    cardRef.current?.focus();
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  async function onCopyLink() {
    const shareUrl = buildResultShareUrl(window.location.href, summary);
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    setCopyState(copied ? "copied" : "error");
    announce(
      copied
        ? "Run link copied to clipboard."
        : "Could not copy link automatically.",
    );
    copyTimerRef.current = window.setTimeout(() => {
      copyTimerRef.current = null;
      setCopyState("idle");
    }, 2000);
  }

  const isWon = summary.outcome === "won";

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center overflow-y-auto rounded-stage bg-background/80 p-3 backdrop-blur-xs sm:p-4">
      <div
        ref={cardRef}
        tabIndex={-1}
        role="region"
        aria-labelledby={headingId}
        className={cn(
          "silk-popup my-auto w-full max-w-md rounded-sheet p-4 text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-5",
          isWon ? "border-success/55" : "border-destructive/55",
        )}
      >
        <p
          className={cn(
            "font-mono text-[11px] leading-4 font-semibold tracking-[0.12em] uppercase",
            isWon ? "text-success" : "text-destructive",
          )}
        >
          {isWon ? "Relic run complete" : "Time up"}
        </p>
        <h2
          id={headingId}
          className="mt-1 font-display text-2xl leading-7 tracking-[-0.03em] text-foreground"
        >
          {isWon
            ? `All ${summary.totalRelics} relics recovered`
            : `${summary.relics} of ${summary.totalRelics} relics recovered`}
        </h2>
        <p className="mt-1.5 font-ui text-xs leading-5 text-secondary-foreground">
          {isWon
            ? `Cleared with ${columns} vertical sliders in ${formatRunSeconds(summary.elapsedMs)}.`
            : "The 60.0s clock ran out. Drag crimson vault thumbs inward to break straight through."}
        </p>

        <dl className="mt-4 grid grid-cols-3 gap-2 rounded-card border border-border bg-background/70 p-3 font-mono tabular-nums">
          <div className="flex flex-col gap-0.5">
            <dt className="font-ui text-[10px] leading-4 text-muted-foreground uppercase">
              Time
            </dt>
            <dd className="text-base leading-5 font-semibold text-primary">
              {formatRunSeconds(summary.elapsedMs)}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 border-l border-border pl-2.5">
            <dt className="font-ui text-[10px] leading-4 text-muted-foreground uppercase">
              Walls crushed
            </dt>
            <dd className="text-base leading-5 font-semibold text-sky-300">
              {summary.wallsCrushed}
            </dd>
          </div>
          <div className="flex flex-col gap-0.5 border-l border-border pl-2.5">
            <dt className="font-ui text-[10px] leading-4 text-muted-foreground uppercase">
              Slider drags
            </dt>
            <dd className="text-base leading-5 font-semibold text-foreground">
              {summary.sliderDrags}
            </dd>
          </div>
        </dl>

        <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
          <Button
            onClick={() => void onCopyLink()}
            className="silk-glass inline-flex h-9 cursor-pointer items-center justify-center rounded-control px-3.5 font-ui text-xs font-semibold text-foreground transition-colors duration-150 hover:border-primary/60 hover:bg-foreground/10 active:scale-[0.97] motion-reduce:transition-none"
          >
            {copyState === "copied"
              ? "Link copied"
              : copyState === "error"
                ? "Copy failed"
                : "Copy link"}
          </Button>
          <Button
            onClick={onPlayAgain}
            className="inline-flex h-9 cursor-pointer items-center justify-center rounded-control bg-primary px-4 font-ui text-xs font-semibold text-primary-foreground transition-transform duration-150 hover:bg-primary/90 active:scale-[0.97] motion-reduce:transition-none"
          >
            Play again
          </Button>
        </div>
      </div>
    </div>
  );
}
