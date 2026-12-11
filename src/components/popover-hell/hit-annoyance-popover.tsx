"use client";

import type { VirtualAnchor } from "@ui-sdk/core";
import type { RefObject } from "react";

import {
  Popover,
  PopoverArrow,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
} from "@ui-sdk/react/popover";
import * as React from "react";

import type { HitAnnoyance } from "@/lib/popover-hell/engine";

import { type AnnoyanceKind, ANNOYANCES } from "@/lib/popover-hell/annoyances";

interface HitAnnoyancePopoverProps {
  popup: HitAnnoyance;
  isOpen: boolean;
  arenaRef: RefObject<HTMLDivElement | null>;
  getShipElement: () => HTMLElement | null;
  onDismiss: (popupId: number) => void;
}

const SURFACE_CLASSES: Record<AnnoyanceKind, string> = {
  cookie: "border-[#d6b77b] bg-[#1e1812] text-foreground",
  newsletter: "border-[#f0b429] bg-[#1f1910] text-foreground",
  confirm: "border-destructive/75 bg-[#221112] text-foreground",
  rate: "border-[#f59e0b] bg-[#1e1911] text-foreground",
  update: "border-[#38bdf8]/75 bg-[#0e1d2a] text-foreground",
  tooltip: "border-primary/70 bg-[#1a1612] text-foreground",
};

const TAG_CLASSES: Record<AnnoyanceKind, string> = {
  cookie: "text-primary",
  newsletter: "text-[#f5c451]",
  confirm: "text-destructive",
  rate: "text-[#fbbf24]",
  update: "text-[#7dd3fc]",
  tooltip: "text-primary",
};

const EMPTY_RECT = {
  x: 0,
  y: 0,
  width: 1,
  height: 1,
  left: 0,
  top: 0,
  right: 1,
  bottom: 1,
};

export function HitAnnoyancePopover({
  popup,
  isOpen,
  arenaRef,
  getShipElement,
  onDismiss,
}: HitAnnoyancePopoverProps) {
  const spec = ANNOYANCES[popup.annoyance];
  const [anchor] = React.useState<VirtualAnchor>(() => {
    const anchorX = popup.x;
    const anchorY = popup.y;
    return {
      getBoundingClientRect: () => {
        const arenaEl = arenaRef.current;
        if (!arenaEl) return EMPTY_RECT;
        const box = arenaEl.getBoundingClientRect();
        const cx = box.left + anchorX;
        const cy = box.top + anchorY;
        return {
          x: cx - 1,
          y: cy - 1,
          width: 2,
          height: 2,
          left: cx - 1,
          top: cy - 1,
          right: cx + 1,
          bottom: cy + 1,
        };
      },
    };
  });

  const remainingRatio = Math.max(0, Math.min(1, popup.ttlMs / popup.maxTtlMs));

  return (
    <Popover
      open={isOpen}
      modal={false}
      dismissible
      onOpenChange={(next, details) => {
        if (next) return;
        if (
          details.reason === "window-blur" ||
          details.reason === "focus-out"
        ) {
          details.cancel();
          return;
        }
        onDismiss(popup.id);
      }}
    >
      <PopoverContent
        anchor={anchor}
        side="top"
        align="center"
        sideOffset={10}
        collisionPadding={12}
        initialFocus="none"
        finalFocus={getShipElement}
        data-hit-popup={popup.id}
        data-annoyance={popup.annoyance}
        className={`m-0 w-[236px] rounded-card border p-3 shadow-[0_14px_34px_rgba(0,0,0,0.8)] outline-none ${SURFACE_CLASSES[popup.annoyance]}`}
      >
        <PopoverArrow className="pointer-events-none absolute size-2.5 rotate-45 border border-current/30 bg-card data-[side=bottom]:-top-1.5 data-[side=bottom]:border-r-0 data-[side=bottom]:border-b-0 data-[side=left]:-right-1.5 data-[side=left]:border-b-0 data-[side=left]:border-l-0 data-[side=right]:-left-1.5 data-[side=right]:border-t-0 data-[side=right]:border-r-0 data-[side=top]:-bottom-1.5 data-[side=top]:border-t-0 data-[side=top]:border-l-0" />
        <div className="flex items-center justify-between gap-2">
          <span
            className={`font-mono text-[10px] leading-3 font-semibold tracking-[0.08em] uppercase ${TAG_CLASSES[popup.annoyance]}`}
          >
            {spec.name}
          </span>
          <span className="font-mono text-[10px] leading-3 text-muted-foreground tabular-nums">
            {(popup.ttlMs / 1000).toFixed(1)}s
          </span>
        </div>
        <PopoverTitle className="mt-1 font-display text-sm leading-4 tracking-[-0.02em] text-foreground">
          {spec.hitTitle}
        </PopoverTitle>
        <PopoverDescription className="mt-1 font-ui text-xs leading-4 text-secondary-foreground">
          {spec.hitBody}
        </PopoverDescription>
        <div className="mt-2.5 flex items-center justify-end gap-2">
          <PopoverClose className="inline-flex h-7 cursor-pointer items-center justify-center rounded-control bg-primary px-2.5 font-ui text-[11px] font-semibold text-primary-foreground hover:bg-ring">
            {spec.dismissLabel}
          </PopoverClose>
        </div>
        <div
          aria-hidden="true"
          className="mt-2 h-1 w-full overflow-hidden rounded-[2px] bg-muted"
        >
          <div
            className="h-full bg-primary transition-[width] duration-75 motion-reduce:transition-none"
            style={{ width: `${remainingRatio * 100}%` }}
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
