"use client";

import type * as React from "react";

import { CalendarDay } from "@ui-sdk/react/calendar";

import type { DayKind } from "@/lib/calendar-sweeper/labels";

const countColors = [
  "",
  "text-[#2f5fd0]",
  "text-[#23804f]",
  "text-[#c8402a]",
  "text-[#6d3fb8]",
  "text-[#a35a12]",
  "text-[#0f7480]",
  "text-[#26221b]",
  "text-[#6b6253]",
];

interface SweeperDayProps {
  date: string;
  kind: DayKind;
  count: number;
  title: string | undefined;
  wave: number | undefined;
  label: string;
}

export function SweeperDay({
  date,
  kind,
  count,
  title,
  wave,
  label,
}: SweeperDayProps) {
  const isFresh = wave !== undefined;
  return (
    <CalendarDay
      value={date}
      aria-label={label}
      data-kind={kind}
      data-fresh={isFresh ? "" : undefined}
      style={
        isFresh
          ? ({ "--wave": Math.min(wave, 24) } as React.CSSProperties)
          : undefined
      }
      className="group relative h-11 cursor-pointer touch-manipulation rounded-[5px] p-0 align-top outline-hidden [-webkit-tap-highlight-color:transparent] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#26221b] focus-visible:outline-solid data-outside:opacity-55 data-[kind=closed]:bg-[#fffdf8] data-[kind=closed]:shadow-[inset_0_-2px_0_#e3dac7,0_0_0_1px_#dcd2bf] data-[kind=closed]:hover:bg-white data-[kind=closed]:data-preview:bg-[#ffe27a] data-[kind=hit]:bg-[#c8402a] data-[kind=marked]:bg-[#fffdf8] data-[kind=marked]:shadow-[inset_0_-2px_0_#e3dac7,0_0_0_1px_#dcd2bf] data-[kind=marked]:data-preview:bg-[#ffe27a] data-[kind=meeting]:bg-[#3555c8] data-[kind=off-board]:cursor-default data-[kind=open]:cursor-default data-[kind=open]:bg-[#e6dfcf] data-[kind=open]:data-preview:bg-[#f3dc84] data-[kind=wrong]:bg-[#fffdf8] data-[kind=wrong]:shadow-[0_0_0_1px_#dcd2bf] motion-safe:data-fresh:animate-[calendar-sweeper-open_280ms_ease-out_both] motion-safe:data-fresh:[animation-delay:calc(var(--wave)*28ms)] motion-safe:data-[kind=hit]:animate-[calendar-sweeper-hit_460ms_ease-in-out_both] sm:h-14"
    >
      {(state) => (
        <span aria-hidden="true" className="absolute inset-0 block">
          <span className="absolute top-1 left-1.5 text-[11px] leading-none font-medium text-[#6b6253] tabular-nums group-data-today:font-bold group-data-today:text-[#c8402a] group-data-[kind=hit]:text-[#ffe9e3] group-data-[kind=meeting]:text-[#dfe6ff] group-data-[kind=off-board]:text-[#bdb4a2] group-data-[kind=open]:text-[#8a8170] sm:top-1.5 sm:left-2 sm:text-[12px]">
            {state.label}
            {state.today ? (
              <svg
                viewBox="0 0 28 22"
                className="pointer-events-none absolute top-1/2 left-1/2 h-[22px] w-7 -translate-x-1/2 -translate-y-1/2 text-[#c8402a] group-data-[kind=hit]:text-white group-data-[kind=meeting]:text-white"
              >
                <path
                  d="M5 12c0-5 5-8 10-8s9 3 9 7-5 8-11 8C8 19 3 16 4 11c1-4 6-7 12-7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            ) : null}
          </span>
          {kind === "open" && count > 0 ? (
            <span
              className={`absolute inset-0 grid place-items-center pt-1.5 font-mono text-[19px] font-bold sm:pt-2 sm:text-[24px] ${countColors[count]}`}
            >
              {count}
            </span>
          ) : null}
          {kind === "marked" || kind === "wrong" ? (
            <span
              className={`absolute inset-x-1 bottom-1.5 rotate-[-8deg] rounded-[3px] border-[1.5px] px-0.5 text-center text-[9px] leading-[13px] font-bold tracking-[0.08em] uppercase sm:bottom-2 sm:text-[10px] ${kind === "wrong" ? "border-[#9a917f] text-[#9a917f] line-through" : "border-[#c8402a] text-[#c8402a]"}`}
            >
              Busy
            </span>
          ) : null}
          {(kind === "meeting" || kind === "hit") && title ? (
            <span className="absolute inset-x-1 bottom-1 line-clamp-2 text-[9px] leading-[10px] font-semibold text-white sm:bottom-1.5 sm:left-2 sm:text-[10px] sm:leading-[11px]">
              {title}
            </span>
          ) : null}
        </span>
      )}
    </CalendarDay>
  );
}
