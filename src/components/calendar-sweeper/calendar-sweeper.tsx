"use client";

import { announce, prepareAnnouncements } from "@ui-sdk/core";
import { addMonths, todayDate } from "@ui-sdk/core/date";
import { Button } from "@ui-sdk/react/button";
import {
  Calendar,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  type CalendarValue,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
  createCalendarController,
} from "@ui-sdk/react/calendar";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import Link from "next/link";
import * as React from "react";

import { useMediaQuery } from "@/hooks/calendar-sweeper/use-media-query";
import {
  createBestStore,
  formatTime,
  spokenTime,
} from "@/lib/calendar-sweeper/best";
import {
  busyCount,
  createBoard,
  freeDayCount,
  type Game,
  isOnBoard,
  meetingsLeft,
  openDay,
  startGame,
  sweepDays,
  toggleMark,
} from "@/lib/calendar-sweeper/board";
import {
  busyPhrase,
  dayKind,
  dayLabel,
  formatShortDate,
} from "@/lib/calendar-sweeper/labels";
import { type LevelId, levelOf, levels } from "@/lib/calendar-sweeper/levels";
import { createSound } from "@/lib/calendar-sweeper/sound";

import { MonthStrip } from "./month-strip";
import { SweeperDay } from "./sweeper-day";

type Tool = "open" | "mark" | "sweep";

const tools: { value: Tool; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "mark", label: "Mark busy" },
  { value: "sweep", label: "Sweep" },
];

const UNLOCKS = ["keydown", "pointerdown", "pointerup", "touchend"] as const;

const css = `
@keyframes calendar-sweeper-open {
  from { transform: scale(0.82); opacity: 0.2; }
  to { transform: none; opacity: 1; }
}
@keyframes calendar-sweeper-hit {
  0%, 100% { transform: none; }
  20% { transform: translateX(-4px) rotate(-3deg); }
  40% { transform: translateX(4px) rotate(3deg); }
  60% { transform: translateX(-3px) rotate(-2deg); }
  80% { transform: translateX(2px); }
}
`;

const MIN_FREE_LEFT = 6;
const MAX_DEALS = 20;

function newGame(level: LevelId, today: string, seed: number) {
  let game = startGame(createBoard({ level: levelOf(level), today, seed }));
  for (
    let deal = 1;
    deal < MAX_DEALS && freeDaysLeft(game) < MIN_FREE_LEFT;
    deal++
  ) {
    game = startGame(
      createBoard({ level: levelOf(level), today, seed: seed + deal }),
    );
  }
  return game;
}

function freeDaysLeft(game: Game) {
  return freeDayCount(game.board) - game.opened.size;
}

function subscribeNothing() {
  return () => {};
}

function monthOf(date: string) {
  return date.slice(0, 7);
}

function dayOf(target: EventTarget | null) {
  if (!(target instanceof Element)) return null;
  return (
    target.closest("[data-slot='calendar-day']")?.getAttribute("data-value") ??
    null
  );
}

interface CalendarSweeperProps {
  today?: string;
  seed?: number;
}

export function CalendarSweeper({ today, seed }: CalendarSweeperProps) {
  const [levelId, setLevelId] = React.useState<LevelId>("part-time");
  const [tool, setTool] = React.useState<Tool>("open");
  const [picked, setPicked] = React.useState<CalendarValue>(null);
  const clientToday = React.useSyncExternalStore(
    subscribeNothing,
    todayDate,
    () => null,
  );
  const startDay = today ?? clientToday;
  const [firstSeed] = React.useState(() => seed ?? Date.now());
  const firstGame = React.useMemo(
    () => (startDay ? newGame("part-time", startDay, firstSeed) : null),
    [startDay, firstSeed],
  );
  const [playedGame, setGame] = React.useState<Game | null>(null);
  const game = playedGame ?? firstGame;
  const [pickedMonth, setMonth] = React.useState("");
  const [startedAt, setStartedAt] = React.useState<number | null>(null);
  const [endedAt, setEndedAt] = React.useState<number | null>(null);
  const [now, setNow] = React.useState(0);
  const [message, setMessage] = React.useState("");
  const [calendar] = React.useState(createCalendarController);
  const [sound] = React.useState(createSound);
  const [bestStore] = React.useState(createBestStore);
  const best = React.useSyncExternalStore(
    bestStore.subscribe,
    bestStore.get,
    bestStore.getServer,
  );
  const isMuted = React.useSyncExternalStore(
    sound.subscribe,
    sound.isMuted,
    () => false,
  );
  const isWide = useMediaQuery("(min-width: 768px)");

  React.useEffect(() => {
    prepareAnnouncements(document);
  }, []);

  React.useEffect(() => {
    for (const type of UNLOCKS) {
      document.addEventListener(type, sound.unlock, true);
    }
    return () => {
      for (const type of UNLOCKS) {
        document.removeEventListener(type, sound.unlock, true);
      }
      sound.close();
    };
  }, [sound]);

  const isTicking =
    game?.status === "playing" && startedAt !== null && endedAt === null;

  React.useEffect(() => {
    if (!isTicking) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [isTicking]);

  if (!game) {
    return (
      <main className="fixed inset-0 bg-[#f2ede2]" aria-busy="true">
        <p className="sr-only">Setting up your calendar.</p>
      </main>
    );
  }

  const level = levelOf(levelId);
  const { board } = game;
  const isPlaying = game.status === "playing";
  const visibleMonths = Math.min(level.months, isWide ? 2 : 1);
  const month = pickedMonth || monthOf(board.today);
  const shownMonth =
    month > monthOf(addMonths(board.last, 1 - visibleMonths))
      ? monthOf(addMonths(board.last, 1 - visibleMonths))
      : month < monthOf(board.first)
        ? monthOf(board.first)
        : month;
  const elapsed =
    startedAt === null
      ? 0
      : Math.max(0, Math.floor(((endedAt ?? now) - startedAt) / 1000));
  const levelBest = best[levelId];
  const mode =
    tool === "open" ? "single" : tool === "mark" ? "multiple" : "range";
  const value: CalendarValue =
    tool === "mark" ? [...game.marked].sort() : picked;

  function isUnavailable(date: string) {
    if (!game || !isOnBoard(game.board, date)) return false;
    if (game.opened.has(date)) return true;
    return tool !== "mark" && game.marked.has(date);
  }

  function commit(next: Game, describe: string) {
    if (!game || next === game) return;
    const time = Date.now();
    const started = startedAt ?? time;
    if (startedAt === null) setStartedAt(time);
    setGame(next);
    if (next.status === "lost") {
      setEndedAt(time);
      sound.play("hit");
      const title = next.board.meetings.get(next.hit ?? "");
      const text = `Double-booked! ${formatShortDate(next.hit ?? "")} had ${title}. ${next.board.meetings.size} meetings shown.`;
      setMessage(text);
      announce(`${text} Choose New game to try again.`);
      return;
    }
    if (next.status === "won") {
      setEndedAt(time);
      sound.play("win");
      const seconds = Math.max(1, Math.floor((time - started) / 1000));
      const isBest = bestStore.record(levelId, seconds);
      const text = `Calendar cleared in ${formatTime(seconds)}${isBest ? ", a new best" : ""}.`;
      setMessage(text);
      announce(
        `Calendar cleared in ${spokenTime(seconds)}${isBest ? ", a new best" : ""}.`,
      );
      return;
    }
    setMessage(describe);
    announce(describe);
  }

  function open(date: string) {
    if (!game) return;
    const next = openDay(game, date);
    const added = next.opened.size - game.opened.size;
    if (next.status === "playing" && added > 0) {
      const count = busyCount(board, date);
      sound.play(added > 1 ? "cascade" : "open", added > 1 ? added : count);
    }
    commit(
      next,
      added > 1
        ? `Free. Opened ${added} days.`
        : `${formatShortDate(date)}: ${busyPhrase(busyCount(board, date))}.`,
    );
  }

  function sweep(start: string, end: string) {
    if (!game) return;
    const next = sweepDays(game, start, end);
    const added = next.opened.size - game.opened.size;
    if (next.status === "playing" && added > 0) sound.play("cascade", added);
    commit(
      next,
      `Swept ${formatShortDate(start)} to ${formatShortDate(end)}. Opened ${added} day${added === 1 ? "" : "s"}.`,
    );
  }

  function mark(date: string) {
    if (!game) return;
    const next = toggleMark(game, date);
    if (next === game) return;
    const isMarked = next.marked.has(date);
    sound.play(isMarked ? "mark" : "unmark");
    commit(
      next,
      `${isMarked ? "Marked" : "Unmarked"} ${formatShortDate(date)}. ${meetingsLeft(next)} meetings left.`,
    );
  }

  function onValueChange(next: CalendarValue, details: { cancel: () => void }) {
    if (!game || !isPlaying) {
      details.cancel();
      return;
    }
    if (tool === "open" && typeof next === "string") {
      setPicked(next);
      open(next);
    } else if (tool === "sweep" && Array.isArray(next) && next.length === 2) {
      setPicked(next);
      sweep(next[0], next[1]);
    } else if (tool === "mark" && Array.isArray(next)) {
      const changed =
        next.find((date) => !game.marked.has(date)) ??
        [...game.marked].find((date) => !next.includes(date));
      if (changed && toggleMark(game, changed) !== game) mark(changed);
      else details.cancel();
    } else {
      details.cancel();
    }
  }

  function restart(nextLevel: LevelId = levelId) {
    const fresh = newGame(nextLevel, today ?? todayDate(), Date.now());
    setGame(fresh);
    setPicked(null);
    setStartedAt(null);
    setEndedAt(null);
    setNow(0);
    setMonth(monthOf(fresh.board.today));
    calendar.setMonth(monthOf(fresh.board.today));
    const left = fresh.board.meetings.size;
    const text = `New ${levelOf(nextLevel).label.toLowerCase()} calendar: ${left} meetings hidden. Today is open.`;
    setMessage(text);
    announce(text);
    sound.play("page");
  }

  function onCalendarKeyDown(event: React.KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key !== "m" && event.key !== "M") return;
    const date = dayOf(event.target);
    if (!date) return;
    event.preventDefault();
    mark(date);
  }

  function onCalendarContextMenu(event: React.MouseEvent) {
    const date = dayOf(event.target);
    if (!date || !isOnBoard(board, date)) return;
    event.preventDefault();
    mark(date);
  }

  const statusText =
    game.status === "playing"
      ? message || "Find every free day. Numbers count busy days around them."
      : message;

  return (
    <main className="fixed inset-0 flex flex-col overflow-y-auto bg-[#f2ede2] font-sans text-[#26221b] [color-scheme:light]">
      <style>{css}</style>
      <header className="sticky top-0 z-10 flex h-12 shrink-0 items-center gap-3 border-b border-[#d8cfbd] bg-[#f2ede2]/95 px-3 backdrop-blur sm:px-5">
        <Link
          href="/"
          className="-m-2 shrink-0 p-2 text-sm text-[#6b6253] hover:text-[#26221b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#26221b]"
        >
          <span aria-hidden="true">←</span>
          <span className="sr-only sm:not-sr-only sm:ml-1.5">
            All experiments
          </span>
        </Link>
        <h1 className="truncate text-[15px] font-semibold tracking-[-0.01em]">
          Calendar Sweeper
        </h1>
        <dl className="ml-auto flex shrink-0 items-center gap-3 font-mono text-[13px] tabular-nums sm:gap-4">
          <div className="flex items-center gap-1.5">
            <dt className="text-[#6b6253]">
              <span className="max-sm:sr-only">Meetings left</span>
              <span aria-hidden="true" className="sm:hidden">
                Left
              </span>
            </dt>
            <dd className="font-semibold text-[#c8402a]">
              {meetingsLeft(game)}
            </dd>
          </div>
          <div className="flex items-center gap-1.5">
            <dt className="text-[#6b6253]">Time</dt>
            <dd className="font-semibold">{formatTime(elapsed)}</dd>
          </div>
          <div className="flex items-center gap-1.5 max-sm:hidden">
            <dt className="text-[#6b6253]">Best</dt>
            <dd className="font-semibold">
              {levelBest ? formatTime(levelBest) : "–"}
            </dd>
          </div>
        </dl>
        <Button
          aria-label="Sound"
          aria-pressed={!isMuted}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => sound.setMuted(!isMuted)}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-[4px] border border-[#d8cfbd] text-[#26221b] hover:border-[#26221b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#26221b] aria-[pressed=false]:text-[#9a917f]"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4">
            <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
            {isMuted ? (
              <path
                d="M17 9l5 6M22 9l-5 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            )}
          </svg>
        </Button>
      </header>

      <div className="mx-auto flex w-full max-w-[880px] flex-1 flex-col gap-4 px-3 py-4 sm:gap-5 sm:px-5 sm:py-6">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <SegmentedControl
            aria-label="Level"
            value={levelId}
            onValueChange={(next) => {
              if (!next) return;
              setLevelId(next);
              restart(next);
            }}
            className="relative flex rounded-[6px] border border-[#d8cfbd] bg-[#e9e2d3] p-0.5"
          >
            <SegmentedControlIndicator className="absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-[4px] bg-[#fffdf8] shadow-[0_1px_0_#d8cfbd] motion-safe:transition-[left,width] motion-safe:duration-200" />
            {levels.map((option) => (
              <SegmentedControlItem
                key={option.id}
                value={option.id}
                className="relative z-10 h-8 rounded-[4px] px-2.5 text-[13px] font-medium text-[#6b6253] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#26221b] data-checked:text-[#26221b] sm:px-3"
              >
                {option.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <Button
            onClick={() => restart()}
            className="h-9 rounded-[6px] border border-[#26221b] bg-[#26221b] px-3 text-[13px] font-semibold text-[#fffdf8] hover:bg-[#3a342a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#26221b]"
          >
            New game
          </Button>
          <p className="text-[13px] leading-snug text-[#6b6253] max-sm:w-full">
            {level.summary}
          </p>
        </div>

        <p
          data-status={game.status}
          className="min-h-11 rounded-[6px] border border-[#d8cfbd] bg-[#fffdf8] px-3 py-2.5 text-[14px] leading-5 data-[status=lost]:border-[#c8402a] data-[status=lost]:bg-[#fbe6df] data-[status=lost]:text-[#7d2214] data-[status=won]:border-[#2c7a4f] data-[status=won]:bg-[#e3f1e6] data-[status=won]:text-[#174a2e]"
        >
          {statusText}
        </p>

        <Calendar
          controller={calendar}
          mode={mode}
          value={value}
          onValueChange={onValueChange}
          month={shownMonth}
          onMonthChange={(next, details) => {
            setMonth(next);
            setGame((prev) => {
              const current = prev ?? firstGame;
              return current === game && current
                ? { ...current, waves: new Map() }
                : prev;
            });
            if (details.reason !== "imperative") sound.play("page");
          }}
          min={board.first}
          max={board.last}
          today={board.today}
          unavailable={isUnavailable}
          allowUnavailable
          readOnly={!isPlaying}
          months={visibleMonths}
          locale="en-US"
          weekStartsOn={0}
          weekdayFormat="short"
          onKeyDown={onCalendarKeyDown}
          onContextMenu={onCalendarContextMenu}
          data-tool={tool}
          className="flex flex-col gap-3 select-none"
        >
          <div className="flex items-center gap-2">
            <CalendarPrevious className="inline-flex size-9 items-center justify-center rounded-[6px] border border-[#d8cfbd] bg-[#fffdf8] hover:border-[#26221b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#26221b] data-disabled:opacity-35">
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
                <path
                  d="M10 3 5 8l5 5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
              </svg>
            </CalendarPrevious>
            <CalendarHeading className="flex-1 text-center text-[17px] font-semibold tracking-[-0.01em]" />
            <CalendarNext className="inline-flex size-9 items-center justify-center rounded-[6px] border border-[#d8cfbd] bg-[#fffdf8] hover:border-[#26221b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#26221b] data-disabled:opacity-35">
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
                <path
                  d="m6 3 5 5-5 5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
              </svg>
            </CalendarNext>
          </div>
          <div className="grid gap-4 md:auto-cols-fr md:grid-flow-col md:gap-6">
            {Array.from({ length: visibleMonths }, (_, offset) => (
              <CalendarGrid
                key={offset}
                offset={offset}
                className="w-full table-fixed border-separate border-spacing-[3px] sm:border-spacing-1"
              >
                <CalendarWeekdays>
                  {(index) => (
                    <CalendarWeekday
                      index={index}
                      className="pb-1 text-[11px] font-medium tracking-[0.08em] text-[#8a8170] uppercase"
                    />
                  )}
                </CalendarWeekdays>
                <CalendarWeeks>
                  {(cell) => (
                    <SweeperDay
                      key={cell.date}
                      date={cell.date}
                      kind={dayKind(game, cell.date)}
                      count={busyCount(board, cell.date)}
                      title={board.meetings.get(cell.date)}
                      wave={game.waves.get(cell.date)}
                      label={dayLabel(game, cell.date)}
                    />
                  )}
                </CalendarWeeks>
              </CalendarGrid>
            ))}
          </div>
        </Calendar>

        <SegmentedControl
          aria-label="Tool"
          value={tool}
          onValueChange={(next) => {
            if (!next) return;
            setTool(next);
            setPicked(null);
          }}
          className="relative grid grid-cols-3 rounded-[8px] border border-[#d8cfbd] bg-[#e9e2d3] p-1"
        >
          <SegmentedControlIndicator className="absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width) rounded-[6px] bg-[#fffdf8] shadow-[0_1px_0_#d8cfbd] motion-safe:transition-[left,width] motion-safe:duration-200" />
          {tools.map((option) => (
            <SegmentedControlItem
              key={option.value}
              value={option.value}
              className="relative z-10 flex h-11 flex-col items-center justify-center rounded-[6px] text-[14px] font-semibold text-[#6b6253] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#26221b] data-checked:text-[#26221b]"
            >
              {option.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>

        <MonthStrip
          game={game}
          shownMonth={shownMonth}
          visibleMonths={visibleMonths}
          onShow={(next) => {
            calendar.setMonth(next);
            setMonth(next);
            sound.play("page");
          }}
        />

        <section
          aria-labelledby="calendar-sweeper-rules"
          className="grid gap-2 border-t border-[#d8cfbd] pt-4 text-[13px] leading-5 text-[#5c5447]"
        >
          <h2
            id="calendar-sweeper-rules"
            className="font-semibold text-[#26221b]"
          >
            How to play
          </h2>
          <ul className="grid gap-1 sm:grid-cols-2 sm:gap-x-6">
            <li>
              Meetings hide on some days. An open day shows how many of the
              eight days around it are busy, across weeks and months.
            </li>
            <li>
              {level.hasFreeWeekends
                ? "Weekends never hold meetings, so they start open along with today."
                : "Today starts open and opens outward from there, and weekends can hold meetings too."}{" "}
              Open a meeting and you are double-booked.
            </li>
            <li>
              Arrow keys move, Page Up and Page Down turn the month, Enter uses
              the tool, and M marks a day busy.
            </li>
            <li>
              Sweep opens every unmarked day in a range at once. Right-click
              marks a day busy too.
            </li>
          </ul>
        </section>
      </div>
    </main>
  );
}
