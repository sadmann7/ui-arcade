"use client";

import { announce, createController } from "@ui-sdk/core";
import { Button } from "@ui-sdk/react/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@ui-sdk/react/menu";
import { createParts } from "@ui-sdk/react/primitive";
import { Toggle } from "@ui-sdk/react/toggle";
import Link from "next/link";
import * as React from "react";

import { useSound } from "@/hooks/kanban-push/use-sound";
import { levels } from "@/lib/kanban-push/levels";
import {
  columnCount,
  columns,
  complete,
  directions,
  firstCard,
  locationName,
  lockedColumn,
  obstruction,
  size,
} from "@/lib/kanban-push/puzzle";

import { board, type BoardController, tasks } from "./board";
import styles from "./kanban-push.module.css";

const { Root, Row, Cell, Card } = createParts(board, {
  root: "div",
  row: "div",
  cell: "div",
  card: "div",
});

const button =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-[8px] border border-white/15 bg-[#22242a] px-3 text-sm font-medium text-white hover:bg-[#303239] aria-disabled:opacity-45";

export function KanbanPush() {
  const [index, setIndex] = React.useState(0);
  const [best, setBest] = React.useState<Record<number, number>>({});
  const sound = useSound();
  const [controller] = React.useState(() =>
    createController<BoardController>(),
  );
  const focusOnAdvance = React.useRef(false);
  const level = levels[index] ?? levels[0];
  const [history, setHistory] = React.useState<number[][]>([]);
  const [selected, setSelected] = React.useState<number | null>(null);
  const [notice, setNotice] = React.useState("");
  React.useLayoutEffect(() => {
    if (focusOnAdvance.current) {
      controller.focusCell(firstCard(level));
      focusOnAdvance.current = false;
    }
  }, [controller, level]);

  const { play } = sound;
  const cards = history.at(-1) ?? level.cards;
  const moves = history.length;
  const lock = lockedColumn(level, cards);
  const won = complete(level, cards);
  const last = index === levels.length - 1;
  const hint =
    lock !== undefined
      ? `Finish one card to unlock ${columns[lock]}.`
      : Object.keys(level.limits).length
        ? "A full column can’t take another card. Move one out first."
        : "Push cards one slot at a time into Done. Keep the slot behind each push empty.";

  function reject(reason: string) {
    setNotice(reason);
    play("blocked");
    announce(reason);
  }

  function onSelect(cell: number | null) {
    setNotice("");
    setSelected(null);
    if (cell === null) {
      announce("Card released.");
      return;
    }
    const task = tasks[cards.indexOf(cell)];
    if (!task || level.goals.includes(cell)) return;
    if (cell % size === lock) return reject(hint);
    const options = directions(level, cards, cell);
    setSelected(cell);
    play("pick");
    if (options.length === 0)
      return reject("No room to push this card. Try another card or undo.");
    announce(
      `${task} selected. Push ${options.join(", ")}. Escape to release.`,
    );
  }

  function onPush(from: number, to: number) {
    const reason = obstruction(level, cards, from, to);
    if (reason) {
      reject(reason);
      return false;
    }
    const next = cards.map((cell) => (cell === from ? to : cell));
    const done = level.goals.includes(to);
    const win = complete(level, next);
    setHistory([...history, next]);
    setSelected(done ? null : to);
    setNotice("");
    play(win ? "win" : done ? "done" : "push");
    const task = tasks[cards.indexOf(from)];
    const message = [`${task} to ${locationName(to)}. Move ${moves + 1}.`];
    if (win) {
      setBest({
        ...best,
        [index]: Math.min(best[index] ?? Infinity, moves + 1),
      });
      message.push(
        `Level complete. Par ${level.par}. Tab to ${last ? "play again" : "next level"}.`,
      );
    } else if (done) {
      message.push("Card finished.");
      if (lock !== undefined) message.push(`${columns[lock]} unlocked.`);
    } else {
      const options = directions(level, next, to);
      if (options.length) message.push(`Push ${options.join(", ")}.`);
      else {
        const stuck = "No room to push this card. Try another card or undo.";
        setNotice(stuck);
        message.push(stuck);
      }
    }
    announce(message.join(" "));
    return true;
  }

  function undo() {
    if (!moves) return;
    const previous = history.at(-2) ?? level.cards;
    const restored = previous.find((cell, i) => cell !== cards[i]);
    setHistory(history.slice(0, -1));
    setSelected(restored ?? null);
    setNotice("");
    play("undo");
    if (restored !== undefined) {
      controller.focusCell(restored);
      announce(
        `Undo. ${tasks[previous.indexOf(restored)]} selected at ${locationName(restored)}. Moves ${moves - 1}.`,
      );
    }
  }

  function restart() {
    setHistory([]);
    setSelected(null);
    setNotice("");
    play("undo");
    controller.focusCell(firstCard(level));
    announce("Level restarted.");
  }

  function onLevel(next: number, advance = false) {
    const destination = levels[next];
    if (!destination || next === index) return;
    setHistory([]);
    setSelected(null);
    setNotice("");
    focusOnAdvance.current = advance;
    setIndex(next);
    announce(`Level ${next + 1}. ${destination.name}. Par ${destination.par}.`);
  }

  return (
    <main className="min-h-dvh bg-[#111216] font-sans text-sm text-[#f6f6f8] selection:bg-[#e4fa77] selection:text-black">
      <header className="flex min-h-16 items-center gap-4 border-b border-white/10 px-4 sm:px-8">
        <Link
          href="/"
          className="flex min-h-10 items-center gap-2 text-[#b9bbc5] hover:text-white"
        >
          <Icon path="M20 12H4m7-7-7 7 7 7" />
          <span className="sr-only sm:not-sr-only">All experiments</span>
        </Link>
        <span className="h-5 w-px bg-white/15" />
        <h1 className="flex items-center gap-2.5 text-lg font-bold tracking-tight">
          <svg
            viewBox="0 0 26 24"
            className="size-6 fill-[#e4fa77]"
            aria-hidden="true"
          >
            <path d="M4 2h6L6 22H0zM12 2h6l-3 15H9zM20 2h6l-2 10h-6z" />
          </svg>
          Kanban Push
        </h1>
        <Toggle
          aria-label="Sound"
          pressed={!sound.isMuted}
          onPressedChange={(on) => sound.mute(!on)}
          className="ml-auto inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-[8px] text-[#c8cad3] hover:bg-white/5 hover:text-white sm:px-3"
        >
          <Icon
            path={
              sound.isMuted
                ? "M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5"
                : "M3 9h4l5-4v14l-5-4H3z M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"
            }
          />
          <span className="hidden sm:inline">
            Sound {sound.isMuted ? "off" : "on"}
          </span>
        </Toggle>
      </header>
      <section className="mx-auto flex w-full max-w-[1120px] flex-col gap-4 px-3 py-5 sm:gap-5 sm:px-8 sm:py-[clamp(24px,6vh,72px)]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-4">
          <Menu
            onAction={(value) => {
              onLevel(Number(value));
            }}
          >
            <MenuTrigger className="flex min-h-10 items-center gap-2 rounded-[8px] border border-[#e4fa77]/25 bg-[#e4fa77]/7 px-3 font-mono text-xs font-semibold tracking-wide text-[#e4fa77] uppercase hover:bg-[#e4fa77]/15">
              Level {digits(index + 1)} / {levels.length}
              <Icon path="m6 9 6 6 6-6" />
            </MenuTrigger>
            <MenuContent
              aria-label="Choose level"
              align="start"
              sideOffset={6}
              className="max-h-(--available-height) w-64 overflow-y-auto rounded-[10px] border border-white/15 bg-[#23242b] p-1.5 text-sm text-white shadow-2xl"
            >
              {levels.map((item, i) => (
                <MenuItem
                  key={item.name}
                  value={String(i)}
                  aria-current={index === i ? "step" : undefined}
                  className="flex min-h-10 cursor-pointer items-center gap-3 rounded-[6px] px-3 outline-none aria-[current=step]:text-[#e4fa77] data-highlighted:bg-white/10"
                >
                  <span className="font-mono text-xs">{digits(i + 1)}</span>
                  {item.name}
                  {best[i] ? (
                    <span className="ml-auto text-xs text-[#88edbb]">
                      ✓ {best[i]}
                    </span>
                  ) : null}
                </MenuItem>
              ))}
            </MenuContent>
          </Menu>
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">
            {level.name}
          </h2>
          <div className="flex grow items-center justify-between gap-3 sm:justify-end sm:gap-5">
            <dl className="flex items-center gap-4 text-[#afb1bd] sm:gap-6">
              {Object.entries({ Moves: moves, Par: level.par }).map(
                ([name, value]) => (
                  <div key={name} className="flex items-center gap-2">
                    <dt>{name}</dt>
                    <dd className="font-mono text-lg font-medium text-white">
                      {digits(value)}
                    </dd>
                  </div>
                ),
              )}
            </dl>
            <div className="flex gap-2">
              <Button
                className={button}
                disabled={!moves}
                focusableWhenDisabled
                onClick={undo}
              >
                <Icon path="m9 5-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2" />
                Undo
              </Button>
              <Button
                className={button}
                onClick={restart}
                aria-label="Restart level"
                title="Restart level"
              >
                <Icon path="M3 4v6h6M3.5 10a9 9 0 1 1 .5 6" />
              </Button>
            </div>
          </div>
        </div>
        <p className="sr-only" id="instructions">
          Browse with arrows. Space selects a card. Arrows push one slot if the
          slot behind is free. Escape releases. Z undoes. Goals in Done at rows{" "}
          {level.goals.map((cell) => Math.floor(cell / size) + 1).join(", ")}.
        </p>
        <Root
          key={index}
          controller={controller}
          level={level}
          cards={cards}
          selected={selected}
          onSelect={onSelect}
          onPush={onPush}
          onUndo={undo}
          aria-label="Kanban Push"
          aria-describedby="instructions"
          className={styles.board}
        >
          <Row id="headers" className={styles.row}>
            {columns.map((title, col) => {
              const count = columnCount(cards, col);
              const limit = level.limits[col];
              return (
                <div
                  role="columnheader"
                  aria-label={
                    lock === col
                      ? `${title}, locked`
                      : limit
                        ? `${title}, ${count} of ${limit} cards`
                        : undefined
                  }
                  key={title}
                  className={styles.header}
                  data-full={count === limit || undefined}
                >
                  <span className={styles.dot} />
                  {title}
                  {lock === col ? (
                    <Icon path={lockIcon} />
                  ) : (
                    <span className={styles.count}>
                      {count}
                      {limit ? `/${limit}` : null}
                    </span>
                  )}
                </div>
              );
            })}
          </Row>
          {columns.map((_, row) => (
            <Row key={row} id={`row-${row}`} className={styles.row}>
              {columns.map((title, col) => {
                const cell = row * size + col;
                const taskIndex = cards.indexOf(cell);
                const task = tasks[taskIndex];
                const goal = level.goals.includes(cell);
                const blocked = level.blocked.includes(cell);
                const locked = lock === col;
                const available =
                  selected !== null &&
                  !obstruction(level, cards, selected, cell);
                const description =
                  task ?? (blocked ? "Blocked" : goal ? "Goal" : "Empty");
                return (
                  <Cell
                    key={title}
                    value={String(cell)}
                    row={row}
                    col={col}
                    aria-label={`${description}, ${locationName(cell)}${locked ? ", locked" : ""}${task && goal ? ", finished" : ""}`}
                    className={styles.cell}
                    data-goal={goal || undefined}
                    data-locked={locked || undefined}
                    data-available={available || undefined}
                  >
                    {task ? (
                      <Card
                        key={task}
                        value={task}
                        className={styles.card}
                        data-task={taskIndex}
                        data-finished={goal || undefined}
                      >
                        <Avatar index={taskIndex} />
                        <span className={styles.info}>
                          <span className="font-mono text-[11px] font-semibold tracking-wide">
                            KP-{digits(taskIndex + 1)}
                          </span>
                          {task}
                        </span>
                        {goal ? (
                          <Icon path="m4 12 5 5L20 6" />
                        ) : locked ? (
                          <Icon path={lockIcon} />
                        ) : (
                          <span className={styles.grip} />
                        )}
                      </Card>
                    ) : blocked ? (
                      <span className={styles.blocked}>
                        <Icon path="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0m3-6 12 12" />
                        <span>Blocked</span>
                      </span>
                    ) : locked ? (
                      <Icon path={lockIcon} />
                    ) : goal ? (
                      <>
                        <Icon path="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0m5 0 3 3 5-6" />
                        <span>Done</span>
                      </>
                    ) : available ? (
                      <span className={styles.arrow} aria-hidden="true">
                        {arrow(cell - selected)}
                      </span>
                    ) : (
                      <span className={styles.point} />
                    )}
                  </Cell>
                );
              })}
            </Row>
          ))}
        </Root>
        {won ? (
          <div className={styles.win}>
            <span>
              <strong>{last ? "Release shipped!" : "Level complete!"}</strong>{" "}
              {moves === level.par
                ? "Right on par."
                : `${moves - level.par} over par.`}
            </span>
            <Button
              className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-[8px] bg-[#e4fa77] px-4 font-semibold text-black hover:bg-[#efffb6]"
              onClick={() => onLevel(last ? 0 : index + 1, true)}
            >
              {last ? "Play again" : "Next level"}
              <Icon path="M4 12h16m-7-7 7 7-7 7" />
            </Button>
          </div>
        ) : (
          <div className="flex flex-wrap justify-between gap-3 text-[#b9bbc5]">
            <p className={notice ? "text-[#ffb38e]" : ""}>{notice || hint}</p>
            <p className={styles.keys}>
              <span className="sm:hidden">
                Drag or tap a card, then tap a highlighted slot.
              </span>
              <span className="hidden sm:inline">
                Drag a card or <kbd>Space</kbd> to select <kbd>↑ ↓ ← →</kbd> to
                push <kbd>Z</kbd> to undo
              </span>
            </p>
          </div>
        )}
      </section>
    </main>
  );
}

const lockIcon = "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3";
function digits(n: number) {
  return String(n).padStart(2, "0");
}
function arrow(step: number) {
  if (step === size) return "↓";
  if (step === -size) return "↑";
  return step === 1 ? "→" : "←";
}
function Icon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-[18px] shrink-0"
      stroke="currentColor"
      strokeWidth="2"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

function Avatar({ index }: { index: number }) {
  const shapes = [
    "M3 0h3v2H3zm7 0h3v2h-3zM5 2h6v2h2v2h2v6h-2v2h-2v2H5v-2H3v-2H1V6h2V4h2zM4 6v3h2V6zm6 0v3h2V6zm-5 5v1h4v-1z",
    "M5 1h6v2h2v2h2v10h-3v-2h-2v2H6v-2H4v2H1V5h2V3h2zM4 6v3h2V6zm6 0v3h2V6z",
    "M1 2h2v2h2v1h6V4h2V2h2v10h-2v2H3v-2H1zM4 7v2h2V7zm6 0v2h2V7zM7 10v1h2v-1z",
    "M7 0h2v3h4v2h2v8h-2v2H3v-2H1V5h2V3h4zM4 6v3h2V6zm6 0v3h2V6zm-5 5v1h6v-1z",
    "M2 4h2V2h3v2h2V2h3v2h2v2h2v4h-2v2h-2v2H9v2H7v-2H4v-2H2v-2H0V6h2zM3 5v2h2V5z",
  ];
  return (
    <svg className={styles.avatar} viewBox="0 0 16 16" aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" d={shapes[index]} />
    </svg>
  );
}
