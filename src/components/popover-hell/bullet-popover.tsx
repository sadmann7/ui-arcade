"use client";

import type { VirtualAnchor } from "@ui-sdk/core";

import { Popover, PopoverArrow, PopoverContent } from "@ui-sdk/react/popover";
import { cn } from "cn";

import type { BulletKind, PopoverSide } from "@/lib/popover-hell/engine";

import { type AnnoyanceKind, ANNOYANCES } from "@/lib/popover-hell/annoyances";

export interface BulletPopoverView {
  slot: number;
  isActive: boolean;
  kind: BulletKind;
  annoyance: AnnoyanceKind;
  side: PopoverSide;
  width: number;
  height: number;
  isFlashing: boolean;
}

interface BulletPopoverProps {
  bullet: BulletPopoverView;
  isOpen: boolean;
  anchor: VirtualAnchor;
  onContentElement: (slot: number, el: HTMLDivElement | null) => void;
}

const CARD_CLASSES: Record<AnnoyanceKind, string> = {
  cookie:
    "rounded-[4px] border-[#d6b77b] bg-[#faf4e8] text-[#1c1610] shadow-[0_6px_18px_rgba(0,0,0,0.65)] data-flashing:ring-2 data-flashing:ring-white",
  newsletter:
    "rounded-[4px] border-[#f0b429] bg-[#fff4d6] text-[#1f1506] shadow-[0_6px_18px_rgba(0,0,0,0.65)] data-flashing:ring-2 data-flashing:ring-white",
  confirm:
    "rounded-[4px] border-[#f0645a] bg-[#2a1012] text-[#fff1f0] shadow-[0_6px_18px_rgba(224,88,78,0.45)] data-flashing:border-white data-flashing:ring-2 data-flashing:ring-white",
  rate: "rounded-[4px] border-[#f59e0b] bg-[#211a0f] text-[#fef3c7] shadow-[0_6px_18px_rgba(245,158,11,0.4)] data-flashing:border-white data-flashing:ring-2 data-flashing:ring-white",
  update:
    "rounded-[4px] border-[#38bdf8] bg-[#0e2234] text-[#e0f2fe] shadow-[0_6px_18px_rgba(56,189,248,0.4)] data-flashing:border-white data-flashing:ring-2 data-flashing:ring-white",
  tooltip:
    "rounded-[4px] border-[#c9a96a] bg-[#f4efe6] text-[#14110f] shadow-[0_6px_16px_rgba(0,0,0,0.6)] data-flashing:ring-2 data-flashing:ring-white",
};

const ARROW_CLASSES: Record<AnnoyanceKind, string> = {
  cookie: "border-[#d6b77b] bg-[#faf4e8]",
  newsletter: "border-[#f0b429] bg-[#fff4d6]",
  confirm: "border-[#f0645a] bg-[#2a1012]",
  rate: "border-[#f59e0b] bg-[#211a0f]",
  update: "border-[#38bdf8] bg-[#0e2234]",
  tooltip: "border-[#c9a96a] bg-[#f4efe6]",
};

function AnnoyanceBadge({ annoyance }: { annoyance: AnnoyanceKind }) {
  const spec = ANNOYANCES[annoyance];
  if (annoyance === "cookie") {
    return (
      <span className="flex items-center gap-1.5 px-2 py-1 font-ui text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap">
        <span
          aria-hidden="true"
          className="inline-grid size-3.5 shrink-0 place-items-center rounded-full bg-[#b46d24] text-[8px] font-bold text-[#fff8ed]"
        >
          C
        </span>
        <span>{spec.bulletLabel}</span>
        <span className="rounded-[2px] bg-[#1c1610] px-1 py-0.5 font-mono text-[8px] font-semibold text-[#faf4e8]">
          {spec.bulletAction}
        </span>
      </span>
    );
  }
  if (annoyance === "newsletter") {
    return (
      <span className="flex items-center gap-1 px-2 py-1 font-ui text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap">
        <span aria-hidden="true" className="text-[10px] leading-none">
          ✉
        </span>
        <span>{spec.bulletLabel}</span>
      </span>
    );
  }
  if (annoyance === "confirm") {
    return (
      <span className="flex items-center gap-1 px-2 py-1 font-ui text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap">
        <span
          aria-hidden="true"
          className="inline-grid size-3.5 shrink-0 place-items-center rounded-[2px] bg-[#e0584e] font-mono text-[9px] font-bold text-[#140808]"
        >
          !
        </span>
        <span>{spec.bulletLabel}</span>
      </span>
    );
  }
  if (annoyance === "rate") {
    return (
      <span className="flex items-center gap-1 px-2 py-1 font-ui text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap">
        <span aria-hidden="true" className="text-[10px] text-[#fbbf24]">
          ★
        </span>
        <span>{spec.bulletLabel}</span>
      </span>
    );
  }
  if (annoyance === "update") {
    return (
      <span className="flex items-center gap-1 px-2 py-1 font-ui text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap">
        <span
          aria-hidden="true"
          className="font-mono text-[10px] text-[#7dd3fc]"
        >
          ↻
        </span>
        <span>{spec.bulletLabel}</span>
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 px-2 py-1 font-ui text-[10px] leading-none font-semibold tracking-tight whitespace-nowrap">
      <span
        aria-hidden="true"
        className="inline-grid size-3.5 shrink-0 place-items-center rounded-full bg-[#14110f] font-mono text-[9px] font-bold text-[#f4efe6]"
      >
        ?
      </span>
      <span>{spec.bulletLabel}</span>
    </span>
  );
}

export function BulletPopover({
  bullet,
  isOpen,
  anchor,
  onContentElement,
}: BulletPopoverProps) {
  return (
    <Popover open={isOpen} modal={false} dismissible={false}>
      <PopoverContent
        ref={(el: HTMLDivElement | null) => onContentElement(bullet.slot, el)}
        anchor={anchor}
        side={bullet.side}
        align="center"
        sideOffset={4}
        collisionPadding={6}
        arrowPadding={4}
        initialFocus="none"
        finalFocus="none"
        aria-hidden="true"
        data-bullet-slot={bullet.slot}
        data-bullet-kind={bullet.kind}
        data-annoyance={bullet.annoyance}
        data-flashing={bullet.isFlashing ? "" : undefined}
        className={cn(
          "pointer-events-none m-0 flex w-max items-center justify-center overflow-visible border p-0 shadow-none outline-none select-none motion-reduce:transition-none",
          CARD_CLASSES[bullet.annoyance],
        )}
      >
        <PopoverArrow
          className={cn(
            "pointer-events-none absolute size-2.5 rotate-45 border data-[side=bottom]:-top-1.5 data-[side=bottom]:border-r-0 data-[side=bottom]:border-b-0 data-[side=left]:-right-1.5 data-[side=left]:border-b-0 data-[side=left]:border-l-0 data-[side=right]:-left-1.5 data-[side=right]:border-t-0 data-[side=right]:border-r-0 data-[side=top]:-bottom-1.5 data-[side=top]:border-t-0 data-[side=top]:border-l-0",
            ARROW_CLASSES[bullet.annoyance],
          )}
        />
        <span className="relative z-10">
          <AnnoyanceBadge annoyance={bullet.annoyance} />
        </span>
      </PopoverContent>
    </Popover>
  );
}
