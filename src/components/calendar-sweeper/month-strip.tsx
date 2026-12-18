"use client";

import { addMonths } from "@ui-sdk/core/date";
import { Button } from "@ui-sdk/react/button";

import { type Game, monthProgress } from "@/lib/calendar-sweeper/board";
import { formatMonth } from "@/lib/calendar-sweeper/labels";

interface MonthStripProps {
  game: Game;
  shownMonth: string;
  visibleMonths: number;
  onShow: (month: string) => void;
}

export function MonthStrip({
  game,
  shownMonth,
  visibleMonths,
  onShow,
}: MonthStripProps) {
  const months = monthProgress(game);
  if (months.length < 2) return null;
  const lastShown = addMonths(`${shownMonth}-01`, visibleMonths - 1).slice(
    0,
    7,
  );
  return (
    <nav aria-label="Months on the board">
      <ul
        className="grid gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${months.length}, minmax(0, 1fr))`,
        }}
      >
        {months.map((entry) => {
          const isShown = entry.month >= shownMonth && entry.month <= lastShown;
          const name = formatMonth(entry.month);
          const isDone = entry.opened === entry.free;
          return (
            <li key={entry.month}>
              <Button
                aria-label={`${name}: ${entry.opened} of ${entry.free} free days open`}
                aria-current={isShown ? "true" : undefined}
                onClick={() => onShow(entry.month)}
                className="flex w-full flex-col gap-1.5 rounded-[6px] border border-[#d8cfbd] bg-[#fffdf8] px-2 py-1.5 text-left hover:border-[#26221b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#26221b] aria-[current=true]:border-[#26221b] aria-[current=true]:shadow-[inset_0_0_0_1px_#26221b]"
              >
                <span className="flex items-baseline justify-between gap-1 text-[12px] font-semibold">
                  <span className="truncate">{name.slice(0, 3)}</span>
                  <span className="font-mono text-[11px] font-normal text-[#6b6253] tabular-nums max-sm:hidden">
                    {isDone ? "✓" : `${entry.opened}/${entry.free}`}
                  </span>
                </span>
                <span className="block h-1 overflow-hidden rounded-full bg-[#e6dfcf]">
                  <span
                    className={`block h-full rounded-full ${isDone ? "bg-[#23804f]" : "bg-[#26221b]"} motion-safe:transition-[width] motion-safe:duration-300`}
                    style={{ width: `${(entry.opened / entry.free) * 100}%` }}
                  />
                </span>
              </Button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
