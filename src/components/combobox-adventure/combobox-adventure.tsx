"use client";

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@ui-sdk/react/alert-dialog";
import { Button } from "@ui-sdk/react/button";
import { createComboboxController } from "@ui-sdk/react/combobox";
import { Newsreader } from "next/font/google";
import Link from "next/link";
import * as React from "react";

import {
  type Entry,
  useAdventure,
} from "@/hooks/combobox-adventure/use-adventure";
import { useReducedMotion } from "@/hooks/combobox-adventure/use-reduced-motion";
import { secretWord, vocabulary } from "@/lib/combobox-adventure/game";
import { createSound } from "@/lib/combobox-adventure/sound";
import { rooms } from "@/lib/combobox-adventure/world";

import { CommandBox } from "./command-box";
import { Satchel } from "./satchel";
import { StoryText } from "./story-text";

const story = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-story",
});

const css = `
@keyframes satchel-in { from { opacity: 0; transform: translateY(4px) scale(0.96); } }
@keyframes entry-in { from { opacity: 0; transform: translateY(6px); } }
@keyframes beam-turn { to { transform: rotate(360deg); } }
`;

export function ComboboxAdventure() {
  const [sound] = React.useState(createSound);
  const isMuted = React.useSyncExternalStore(
    sound.subscribe,
    sound.isMuted,
    () => false,
  );
  const [command] = React.useState(() => createComboboxController());
  const isReducedMotion = useReducedMotion();
  const { state, entries, submit, restart } = useAdventure({
    onCue: sound.play,
  });
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const storyRef = React.useRef<HTMLElement>(null);
  const lastId = entries.at(-1)?.id;
  const { flags } = state;

  React.useEffect(() => {
    for (const type of ["pointerdown", "keydown"]) {
      document.addEventListener(type, sound.unlock, true);
    }
    return () => {
      for (const type of ["pointerdown", "keydown"]) {
        document.removeEventListener(type, sound.unlock, true);
      }
      sound.close();
    };
  }, [sound]);

  React.useEffect(() => {
    if (window.matchMedia("(pointer: fine)").matches) command.focus();
  }, [command]);

  React.useLayoutEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || lastId === undefined) return;
    scroller.scrollTo({
      top: scroller.scrollHeight,
      behavior: isReducedMotion || lastId === 0 ? "auto" : "smooth",
    });
  }, [lastId, isReducedMotion]);

  const wordCount = state.known.length;

  return (
    <main
      className={`${story.variable} fixed inset-0 flex flex-col overflow-hidden bg-[#0a0e13] text-[#e9e2d2]`}
    >
      <style>{css}</style>
      {flags.isLampLit ? <Beam isTurning={flags.isClockWound} /> : null}
      <header className="relative flex h-12 shrink-0 items-center gap-3 border-b border-[#1e2833] bg-[#0d1218]/90 px-3 font-mono text-[13px] leading-5 text-[#a9b3bf] sm:px-4">
        <Link
          href="/"
          className="shrink-0 hover:text-[#e9e2d2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3b955]"
        >
          <span aria-hidden="true">←</span>
          <span className="sr-only sm:not-sr-only sm:ml-1.5">
            All experiments
          </span>
        </Link>
        <h1 className="min-w-0 truncate font-sans text-sm font-semibold text-[#e9e2d2]">
          The Lamp at Saltmarrow
          <span className="font-normal text-[#7d8896] max-md:hidden">
            {" "}
            · a combobox adventure
          </span>
        </h1>
        <dl className="ml-auto flex shrink-0 gap-3 tabular-nums">
          <div className="flex gap-1.5 max-sm:hidden">
            <dt>Moves</dt>
            <dd className="font-semibold text-[#e9e2d2]">{state.moves}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt>Words</dt>
            <dd className="font-semibold text-[#f3b955]">
              {wordCount}
              <span className="font-normal text-[#7d8896]">
                /{vocabulary.length}
              </span>
            </dd>
          </div>
        </dl>
        <RestartButton onRestart={restart} />
        <Button
          aria-label="Sound"
          aria-pressed={!isMuted}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => sound.setMuted(!isMuted)}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-[3px] border border-[#263240] text-[#e9e2d2] hover:border-[#f3b955]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3b955] aria-[pressed=false]:text-[#7d8896]"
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
        ref={scrollerRef}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#f3b955]/70"
      >
        <section
          ref={storyRef}
          aria-label="Story"
          tabIndex={-1}
          className="mx-auto flex max-w-[40rem] flex-col gap-6 px-4 pt-8 pb-10 font-[family-name:var(--font-story)] text-[19px] leading-[1.6] text-[#d9d3c4] outline-none sm:px-6 sm:text-[20px]"
        >
          {entries.map((entry) => (
            <StoryEntry key={entry.id} entry={entry} />
          ))}
          {flags.hasWon ? (
            <Ending
              moves={state.moves}
              words={wordCount}
              hasSecret={flags.isCatNamed}
              onRestart={() => {
                restart();
                if (window.matchMedia("(pointer: fine)").matches) {
                  command.focus();
                } else {
                  storyRef.current?.focus({ preventScroll: true });
                }
              }}
            />
          ) : null}
        </section>
      </div>

      <div className="relative shrink-0 border-t border-[#1e2833] bg-[#0d1218] pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-[40rem] flex-col gap-2.5 px-3 pt-3 pb-3 sm:px-6">
          <p className="flex items-baseline gap-2 font-mono text-[11px] leading-4 tracking-[0.12em] text-[#8b96a3] uppercase">
            <span className="sr-only">Location: </span>
            <span aria-hidden="true" className="text-[#f3b955]">
              ◆
            </span>
            {rooms[state.room].name}
          </p>
          <Satchel state={state} onSubmit={submit} />
          <CommandBox
            state={state}
            controller={command}
            onSubmit={submit}
            onPick={() => sound.play("pick")}
          />
        </div>
      </div>
    </main>
  );
}

function StoryEntry({ entry }: { entry: Entry }) {
  return (
    <article
      aria-label={entry.command ?? "Prologue"}
      className={`flex flex-col gap-3 ${entry.id === 0 ? "" : "motion-safe:animate-[entry-in_260ms_ease-out]"}`}
    >
      {entry.command ? (
        <p className="font-mono text-sm leading-5 text-[#8b96a3]">
          <span aria-hidden="true" className="mr-2 text-[#f3b955]">
            ›
          </span>
          {entry.command}
        </p>
      ) : null}
      {entry.lines.map((line) => (
        <p
          key={line}
          className={entry.cue === "nope" ? "text-[#a9a294] italic" : undefined}
        >
          <StoryText text={line} fresh={entry.learned} />
        </p>
      ))}
      {entry.learned.length > 0 ? (
        <p className="flex flex-wrap items-center gap-1.5 font-mono text-xs leading-4 text-[#8b96a3]">
          <span>
            New {entry.learned.length === 1 ? "word" : "words"}
            <span className="sr-only">:</span>
          </span>
          {entry.learned.map((word) => (
            <span
              key={word}
              className={`rounded-[2px] border px-1.5 py-0.5 ${
                word === secretWord
                  ? "border-[#f4a6a0]/50 text-[#f4a6a0]"
                  : "border-[#2a3644] text-[#e9e2d2]"
              }`}
            >
              {word}
            </span>
          ))}
        </p>
      ) : null}
    </article>
  );
}

interface EndingProps {
  moves: number;
  words: number;
  hasSecret: boolean;
  onRestart: () => void;
}

function Ending({ moves, words, hasSecret, onRestart }: EndingProps) {
  return (
    <section
      aria-labelledby="ending-title"
      className="mt-2 flex flex-col gap-4 rounded-[4px] border border-[#f3b955]/40 bg-[#f3b955]/[0.06] p-5 motion-safe:animate-[entry-in_600ms_ease-out]"
    >
      <h2
        id="ending-title"
        className="font-sans text-xl font-semibold tracking-[-0.01em] text-[#f6d48c]"
      >
        The light is turning
      </h2>
      <dl className="grid grid-cols-3 gap-3 font-mono text-sm">
        <div>
          <dt className="text-xs text-[#8b96a3]">Moves</dt>
          <dd className="text-lg text-[#e9e2d2]">{moves}</dd>
        </div>
        <div>
          <dt className="text-xs text-[#8b96a3]">Words</dt>
          <dd className="text-lg text-[#e9e2d2]">
            {words} of {vocabulary.length}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-[#8b96a3]">Secret</dt>
          <dd className="text-lg text-[#e9e2d2]">
            {hasSecret ? "Found" : "Missed"}
          </dd>
        </div>
      </dl>
      <p className="text-[17px] text-[#c9c2b3]">
        {hasSecret
          ? "You found the one word the list never offers."
          : "One word never appears in the list. Someone in the cottage has a name, and you have to guess it."}
      </p>
      <Button
        onClick={onRestart}
        className="self-start rounded-[3px] bg-[#f3b955] px-4 py-2 font-sans text-sm font-semibold text-[#14100a] hover:bg-[#f6c873] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6d48c]"
      >
        Play again
      </Button>
    </section>
  );
}

function RestartButton({ onRestart }: { onRestart: () => void }) {
  return (
    <AlertDialog
      onOpenChange={(isOpen, details) => {
        if (!isOpen && details.returnValue === "confirm") onRestart();
      }}
    >
      <AlertDialogTrigger className="inline-flex h-8 shrink-0 items-center rounded-[3px] border border-[#263240] px-2.5 font-sans text-xs text-[#e9e2d2] hover:border-[#f3b955]/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3b955]">
        Restart
      </AlertDialogTrigger>
      <AlertDialogBackdrop className="fixed inset-0 bg-black/70 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
      <AlertDialogContent className="fixed top-1/2 left-1/2 w-[min(24rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-[4px] border border-[#2a3644] bg-[#10161d] p-5 text-[#e9e2d2] shadow-[0_24px_80px_rgba(0,0,0,0.7)] transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none">
        <AlertDialogTitle className="font-sans text-lg font-semibold">
          Start over?
        </AlertDialogTitle>
        <AlertDialogDescription className="mt-1.5 font-sans text-sm leading-5 text-[#a9b3bf]">
          You'll be back in the rowboat with no words but the first few.
        </AlertDialogDescription>
        <div className="mt-5 flex justify-end gap-2.5">
          <AlertDialogClose className="h-10 rounded-[3px] border border-[#2a3644] px-4 font-sans text-sm hover:border-[#8b96a3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3b955]">
            Keep playing
          </AlertDialogClose>
          <AlertDialogClose
            value="confirm"
            className="h-10 rounded-[3px] bg-[#f3b955] px-4 font-sans text-sm font-semibold text-[#14100a] hover:bg-[#f6c873] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6d48c]"
          >
            Start over
          </AlertDialogClose>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Beam({ isTurning }: { isTurning: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div
        className={`absolute top-1/2 left-1/2 size-[220vmax] -translate-1/2 bg-[conic-gradient(from_0deg,transparent_0deg,rgba(243,185,85,0.10)_8deg,transparent_22deg,transparent_180deg,rgba(243,185,85,0.07)_188deg,transparent_202deg)] ${
          isTurning ? "motion-safe:animate-[beam-turn_9s_linear_infinite]" : ""
        }`}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(243,185,85,0.08),transparent_60%)]" />
    </div>
  );
}
