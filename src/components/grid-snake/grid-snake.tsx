"use client";

import { announce, prepareAnnouncements } from "@ui-sdk/core";
import { Button } from "@ui-sdk/react/button";
import Link from "next/link";
import * as React from "react";

import { useElementSize } from "@/hooks/grid-snake/use-element-size";
import { useReducedMotion } from "@/hooks/grid-snake/use-reduced-motion";
import { createBestScore } from "@/lib/grid-snake/best";
import {
  createDomPainter,
  type Painter,
  painterCss,
} from "@/lib/grid-snake/dom-painter";
import { createField, type Field } from "@/lib/grid-snake/field";
import {
  createGlowPainter,
  type GlowPainter,
} from "@/lib/grid-snake/glow-painter";
import { type LoopStats, runLoop } from "@/lib/grid-snake/loop";
import {
  type Cell,
  cellName,
  columnName,
  createSnake,
  type Snake,
} from "@/lib/grid-snake/snake";
import { createSound } from "@/lib/grid-snake/sound";
import { angleOf, type Direction } from "@/lib/grid-snake/steering";

import { createSnakeBoardController, directionOf } from "./snake-board";
import {
  SnakeBoardCell,
  SnakeBoardRoot,
  SnakeBoardRow,
} from "./snake-board-parts";

type Status = "attract" | "playing" | "paused" | "over";

const HEADER = 24;
const TOGGLES = new Set(["Enter", " ", "p", "P"]);
// A touch only counts as a gesture that may start audio once it ends.
const UNLOCKS = ["keydown", "pointerdown", "pointerup", "touchend"] as const;
const SCOPE = "[data-grid-snake-field]";
const css = painterCss(SCOPE);

function cellSizeFor(width: number) {
  return width < 640 ? 13 : 20;
}

interface GridSnakeProps {
  seed?: number;
}

export function GridSnake({ seed }: GridSnakeProps) {
  const [status, setShownStatus] = React.useState<Status>("attract");
  const [score, setScore] = React.useState(0);
  const [stats, setStats] = React.useState<LoopStats | null>(null);
  const [bestScore] = React.useState(createBestScore);
  const best = React.useSyncExternalStore(
    bestScore.subscribe,
    bestScore.get,
    bestScore.getServer,
  );
  const [board] = React.useState(createSnakeBoardController);
  const [sound] = React.useState(createSound);
  const isMuted = React.useSyncExternalStore(
    sound.subscribe,
    sound.isMuted,
    () => false,
  );
  const isReducedMotion = useReducedMotion();
  const isReducedMotionRef = React.useRef(isReducedMotion);
  const clickedRef = React.useRef<Cell | null>(null);
  const areaRef = React.useRef<HTMLDivElement>(null);
  const fieldRef = React.useRef<HTMLDivElement>(null);
  const nameRef = React.useRef<HTMLSpanElement>(null);
  const columnMarkRef = React.useRef<HTMLDivElement>(null);
  const rowMarkRef = React.useRef<HTMLDivElement>(null);
  const snakeRef = React.useRef<Snake | null>(null);
  const glowRef = React.useRef<HTMLCanvasElement>(null);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const surfaceRef = React.useRef<{
    columns: number;
    rows: number;
    field: Field;
    painter: Painter;
    glow: GlowPainter;
  } | null>(null);
  const heldRef = React.useRef(new Set<Direction>());
  const statusRef = React.useRef<Status>("attract");
  const area = useElementSize(areaRef);
  const cellSize = cellSizeFor(area.width);
  const columns = Math.max(0, Math.floor((area.width - HEADER - 1) / cellSize));
  const rows = Math.max(0, Math.floor((area.height - HEADER - 1) / cellSize));
  const isRunning = status === "attract" || status === "playing";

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

  const setStatus = React.useCallback((next: Status) => {
    statusRef.current = next;
    setShownStatus(next);
  }, []);

  const onHead = React.useCallback(
    (cell: Cell) => {
      board.moveHead(cell);
      const last = clickedRef.current;
      clickedRef.current = cell;
      const isNewCell = last?.row !== cell.row || last.col !== cell.col;
      if (
        isNewCell &&
        statusRef.current === "playing" &&
        !isReducedMotionRef.current
      ) {
        sound.play("move");
      }
      if (nameRef.current) nameRef.current.textContent = cellName(cell);
      for (const el of [stageRef.current, columnMarkRef.current]) {
        el?.style.setProperty("--col", String(cell.col));
      }
      for (const el of [stageRef.current, rowMarkRef.current]) {
        el?.style.setProperty("--row", String(cell.row));
      }
    },
    [board, sound],
  );

  React.useEffect(
    () => () => {
      surfaceRef.current?.painter.destroy();
      surfaceRef.current = null;
    },
    [],
  );

  React.useEffect(() => {
    const container = fieldRef.current;
    const canvas = glowRef.current;
    if (!container || !canvas || columns === 0 || rows === 0) return;
    isReducedMotionRef.current = isReducedMotion;
    let snake = snakeRef.current;
    if (snake) {
      snake.resize(columns, rows);
      snake.reduceMotion(isReducedMotion);
    } else {
      snake = createSnake({
        columns,
        rows,
        seed: seed ?? Date.now(),
        isReducedMotion,
      });
      snakeRef.current = snake;
    }
    let surface = surfaceRef.current;
    if (surface?.columns !== columns || surface.rows !== rows) {
      surface?.painter.destroy();
      surface = {
        columns,
        rows,
        field: createField({ columns, rows, seed: seed ?? 1 }),
        painter: createDomPainter(container, columns, rows),
        glow: createGlowPainter(canvas, columns, rows),
      };
      surfaceRef.current = surface;
      if (!isRunning) {
        const frame = surface.field.compute({
          body: snake.body(),
          food: snake.status() === "over" ? null : snake.food(),
          time: snake.time(),
          isAnimated: false,
        });
        surface.painter.paint(frame);
        surface.glow.paint(frame.glow);
        onHead(snake.head());
      }
    }
    if (!isRunning) return;
    return runLoop({
      snake,
      field: surface.field,
      painter: surface.painter,
      glow: surface.glow,
      isAnimated: !isReducedMotion,
      onHead,
      onEvent: (event) => {
        if (event === "eat") {
          const next = snake.score();
          setScore(next);
          sound.play("eat", next);
          announce(
            `Ate one. Score ${next}. Food at ${cellName(snake.food())}.`,
          );
          return;
        }
        sound.play("crash");
        bestScore.record(snake.score());
        setStatus("over");
        announce(`Game over. ${snake.score()} eaten.`);
      },
      onStats: setStats,
    });
  }, [
    columns,
    rows,
    seed,
    isRunning,
    isReducedMotion,
    onHead,
    bestScore,
    setStatus,
    sound,
  ]);

  React.useEffect(() => {
    if (status !== "playing") return;
    function pause() {
      heldRef.current.clear();
      setStatus("paused");
    }
    function onVisibilityChange() {
      if (document.hidden) pause();
    }
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [status, setStatus]);

  const start = React.useCallback(() => {
    const snake = snakeRef.current;
    if (!snake) return;
    heldRef.current.clear();
    if (statusRef.current !== "paused") {
      snake.start();
      setScore(0);
    }
    setStatus("playing");
    board.focusHead();
    announce(
      `Playing. Food at ${cellName(snake.food())}. Arrow keys steer, P pauses.`,
    );
  }, [board, setStatus]);

  const pause = React.useCallback(() => {
    if (statusRef.current !== "playing") return;
    heldRef.current.clear();
    setStatus("paused");
    announce("Paused. Press P or Enter to carry on.");
  }, [setStatus]);

  const steerTo = React.useCallback(
    (angle: number) => {
      const current = statusRef.current;
      if (current === "over" || current === "paused") return;
      if (current === "attract") start();
      snakeRef.current?.steer(angle);
    },
    [start],
  );

  const onSteer = React.useCallback(
    (direction: Direction, isPressed: boolean) => {
      const held = heldRef.current;
      if (isPressed) held.add(direction);
      else held.delete(direction);
      const angle = angleOf(held, isPressed ? direction : undefined);
      if (angle !== null) steerTo(angle);
    },
    [steerTo],
  );

  const onToggle = React.useCallback(() => {
    if (statusRef.current === "playing") pause();
    else start();
  }, [pause, start]);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (target !== document.body && target !== document.documentElement)
        return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const direction = directionOf(event.key);
      const isToggle = TOGGLES.has(event.key);
      if (!direction && !isToggle && event.key !== "Escape") return;
      event.preventDefault();
      board.focusHead();
      if (direction) onSteer(direction, true);
      else if (isToggle) onToggle();
      else pause();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [board, onSteer, onToggle, pause]);

  const dragRef = React.useRef<{ id: number; x: number; y: number } | null>(
    null,
  );

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    if (statusRef.current === "playing" || statusRef.current === "attract") {
      board.focusHead();
    }
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.hypot(dx, dy) < 12) return;
    dragRef.current = { id: drag.id, x: event.clientX, y: event.clientY };
    steerTo(Math.atan2(dy, dx));
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.id === event.pointerId) dragRef.current = null;
  }

  function onBoardBlur(event: React.FocusEvent<HTMLDivElement>) {
    const next = event.relatedTarget;
    if (next instanceof Node && event.currentTarget.contains(next)) return;
    pause();
  }

  const columnIndexes = Array.from(
    { length: Math.ceil(Math.max(0, area.width - HEADER) / cellSize) },
    (_, col) => col,
  );
  const rowIndexes = Array.from(
    { length: Math.ceil(Math.max(0, area.height - HEADER) / cellSize) },
    (_, row) => row,
  );
  const message =
    status === "attract"
      ? "Arrow key or swipe to play"
      : status === "playing"
        ? "Arrows, WASD or swipe steer · P pauses"
        : status === "paused"
          ? "Paused."
          : `Game over. ${score} eaten.`;

  return (
    <main
      className="fixed inset-0 flex flex-col bg-[#090f1a] font-mono text-[13px] leading-5 text-[#8a9bb8]"
      style={
        {
          "--cell": `${cellSize}px`,
          "--header": `${HEADER}px`,
        } as React.CSSProperties
      }
    >
      <style>{css}</style>
      <header className="flex h-10 shrink-0 items-center gap-3 border-b border-[#1c2840] bg-[#0c1424] px-3">
        <Link
          href="/"
          className="shrink-0 text-[#8a9bb8] hover:text-[#e6edf7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb547]"
        >
          <span aria-hidden="true">←</span>
          <span className="sr-only sm:not-sr-only sm:ml-1.5">
            All experiments
          </span>
        </Link>
        <h1 className="truncate font-sans text-sm font-semibold text-[#e6edf7]">
          Grid Snake
          <span className="font-normal text-[#5d6f8e]">.xlsx</span>
        </h1>
        {status === "playing" ? (
          <Button
            onClick={pause}
            className="ml-auto inline-flex h-7 shrink-0 items-center rounded-[3px] border border-[#22304a] px-2.5 font-sans text-xs text-[#e6edf7] hover:border-[#3ddc97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb547]"
          >
            Pause
          </Button>
        ) : null}
        <dl
          className={`flex shrink-0 gap-3 tabular-nums ${status === "playing" ? "" : "ml-auto"}`}
        >
          <div className="flex gap-1.5">
            <dt>Score</dt>
            <dd className="font-semibold text-[#ffd24a]">{score}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt>Best</dt>
            <dd className="font-semibold text-[#e6edf7]">
              {Math.max(best, score)}
            </dd>
          </div>
        </dl>
        <Button
          aria-label="Sound"
          aria-pressed={!isMuted}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => sound.setMuted(!isMuted)}
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-[3px] border border-[#22304a] text-[#e6edf7] hover:border-[#3ddc97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ffb547] aria-[pressed=false]:text-[#5d6f8e]"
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
      <div
        aria-hidden="true"
        className="flex h-8 shrink-0 items-stretch border-b border-[#1c2840] bg-[#0b1322]"
      >
        <span
          ref={nameRef}
          className="flex w-16 shrink-0 items-center border-r border-[#1c2840] px-2 text-[#e6edf7] sm:w-20"
        >
          A1
        </span>
        <span className="flex w-9 shrink-0 items-center justify-center border-r border-[#1c2840] font-sans text-[#5d6f8e] italic">
          fx
        </span>
        <span className="flex min-w-0 items-center gap-2 truncate px-3">
          <span className="text-[#5d6f8e]">=SNAKE(</span>
          <span className="text-[#ffd24a]">{score}</span>
          <span className="text-[#5d6f8e]">)</span>
        </span>
      </div>
      <div
        ref={areaRef}
        className="relative min-h-0 flex-1 overflow-hidden bg-[linear-gradient(to_right,#16213580_1px,transparent_1px),linear-gradient(to_bottom,#16213580_1px,transparent_1px)] bg-size-[var(--cell)_var(--cell)] bg-position-[var(--header)_var(--header)]"
      >
        <div
          aria-hidden="true"
          className="absolute top-0 right-0 left-(--header) z-10 flex h-(--header) border-b border-[#22304a] bg-[#0c1424]"
        >
          <div
            ref={columnMarkRef}
            className="absolute top-0 left-0 h-full w-(--cell) translate-x-[calc(var(--col,0)*var(--cell))] border-b-2 border-[#3ddc97] bg-[#1a2b44]"
          />
          {columnIndexes.map((col) => (
            <span
              key={col}
              className="relative w-(--cell) shrink-0 overflow-hidden text-center text-[min(10px,calc(var(--cell)*0.62))] leading-6"
            >
              {columnName(col)}
            </span>
          ))}
        </div>
        <div
          aria-hidden="true"
          className="absolute top-(--header) bottom-0 left-0 z-10 flex w-(--header) flex-col border-r border-[#22304a] bg-[#0c1424]"
        >
          <div
            ref={rowMarkRef}
            className="absolute top-0 left-0 h-(--cell) w-full translate-y-[calc(var(--row,0)*var(--cell))] border-r-2 border-[#3ddc97] bg-[#1a2b44]"
          />
          {rowIndexes.map((row) => (
            <span
              key={row}
              className="relative h-(--cell) shrink-0 text-center text-[min(10px,calc(var(--cell)*0.6))] leading-(--cell)"
            >
              {row + 1}
            </span>
          ))}
        </div>
        <div className="absolute top-0 left-0 z-10 size-(--header) border-r border-b border-[#22304a] bg-[#0c1424]" />
        <div
          className="absolute top-(--header) left-(--header) touch-none select-none"
          style={{
            width: columns * cellSize,
            height: rows * cellSize,
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <canvas
            ref={glowRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 size-full"
          />
          <div
            ref={fieldRef}
            aria-hidden="true"
            data-grid-snake-field=""
            className="relative size-full text-center text-[calc(var(--cell)*0.62)] leading-[calc(var(--cell)-2px)] font-bold"
            style={
              { "--columns": columns, "--rows": rows } as React.CSSProperties
            }
          />
          <div ref={stageRef} className="pointer-events-none absolute inset-0">
            <SnakeBoardRoot
              rows={rows}
              columns={columns}
              controller={board}
              onSteer={onSteer}
              onToggle={onToggle}
              onPause={pause}
              label="Snake head"
              aria-label="Grid Snake"
              onBlur={onBoardBlur}
              className="pointer-events-none absolute inset-0"
            >
              <SnakeBoardRow className="contents">
                <SnakeBoardCell className="absolute top-0 left-0 size-(--cell) translate-x-[calc(var(--col)*var(--cell))] translate-y-[calc(var(--row)*var(--cell))] border-2 border-[#3ddc97] outline-none after:absolute after:-right-1 after:-bottom-1 after:size-1.5 after:border after:border-[#090f1a] after:bg-[#3ddc97] focus-visible:shadow-[0_0_0_2px_#ffffff]" />
              </SnakeBoardRow>
            </SnakeBoardRoot>
          </div>
        </div>
        {status === "paused" || status === "over" ? (
          <div className="absolute inset-0 z-20 grid place-content-center justify-items-center gap-3 bg-[#090f1a]/60 p-4 text-center">
            <p className="font-sans text-xl font-semibold text-[#e6edf7]">
              {status === "paused" ? "Paused" : "Game over"}
            </p>
            {status === "over" ? (
              <p className="tabular-nums">
                {score} eaten · best {best}
              </p>
            ) : null}
            <Button
              onClick={start}
              className="inline-flex h-10 items-center rounded-[3px] bg-[#3ddc97] px-4 font-sans text-sm font-semibold text-[#06120c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e6edf7]"
            >
              {status === "paused" ? "Resume" : "Play again"}
            </Button>
          </div>
        ) : null}
      </div>
      <footer className="flex h-7 shrink-0 items-center gap-3 border-t border-[#1c2840] bg-[#0c1424] px-3 text-[11px]">
        <span className="shrink-0 border-x border-b-2 border-x-[#1c2840] border-b-[#3ddc97] bg-[#0b1322] px-2 text-[#e6edf7]">
          Sheet1
        </span>
        <p className="min-w-0 truncate">{message}</p>
        <p
          aria-hidden="true"
          className="ml-auto hidden shrink-0 tabular-nums sm:block"
        >
          {stats
            ? `${Math.round(stats.fps)} fps · ${stats.workMs.toFixed(1)} ms · ${(columns * rows).toLocaleString("en-US")} cells`
            : `${(columns * rows).toLocaleString("en-US")} cells`}
        </p>
      </footer>
    </main>
  );
}
