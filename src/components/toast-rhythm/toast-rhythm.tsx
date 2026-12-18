"use client";

import { announce, prepareAnnouncements } from "@ui-sdk/core";
import { Button } from "@ui-sdk/react/button";
import {
  Meter,
  MeterIndicator,
  MeterLabel,
  MeterTrack,
  MeterValue,
} from "@ui-sdk/react/meter";
import { createToaster, ToastRegion } from "@ui-sdk/react/toast";
import Link from "next/link";
import * as React from "react";

import { useReducedMotion } from "@/hooks/toast-rhythm/use-reduced-motion";
import { createBestScore } from "@/lib/toast-rhythm/best";
import {
  accuracyOf,
  createGame,
  type Game,
  type Grade,
  type Judgment,
  MAX_INBOX,
  type MissReason,
  multiplierOf,
  rankOf,
  type Tally,
  WINDOWS,
} from "@/lib/toast-rhythm/game";
import { messageFor } from "@/lib/toast-rhythm/messages";
import { shareScore, shareText } from "@/lib/toast-rhythm/share";
import {
  BEAT,
  LEAD,
  LENGTH,
  musicOf,
  type Note,
  type NoteKind,
  notesOf,
  sectionAt,
  sections,
  STEP,
} from "@/lib/toast-rhythm/song";
import { createSound } from "@/lib/toast-rhythm/sound";

import { type NoteData, NoteToast } from "./note-toast";
import { ResultsPanel } from "./results-panel";
import { css } from "./styles";

type Status = "ready" | "playing" | "paused" | "over";

interface Feedback {
  grade: Grade;
  reason?: MissReason;
  count: number;
}

const ACTION_KEYS = new Set(["j", "J", " ", "Enter"]);
const SWIPE_KEYS = new Set(["f", "F", "ArrowRight", "Backspace", "Delete"]);
const PAUSE_KEYS = new Set(["Escape", "p", "P"]);
// A touch only counts as a gesture that may start audio once it ends.
const UNLOCKS = ["keydown", "pointerdown", "pointerup", "touchend"] as const;
const EMPTY: Tally = {
  score: 0,
  combo: 0,
  maxCombo: 0,
  inbox: 0,
  perfect: 0,
  great: 0,
  good: 0,
  miss: 0,
};
const GRADE_LABELS: Record<Grade, string> = {
  perfect: "Perfect",
  great: "Great",
  good: "Good",
  miss: "Miss",
};
const MISS_LABELS: Record<MissReason, string> = {
  early: "Too early",
  late: "Missed",
  wrong: "Wrong move",
};

function clockOf(time: number) {
  const progress = Math.min(Math.max(time / LENGTH, 0), 1);
  const minutes = Math.floor(progress * 8 * 60);
  const hour = 9 + Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${((hour - 1) % 12) + 1}:${String(minute).padStart(2, "0")}`;
}

// Reduced motion moves toasts in eighths, on odd sixteenths, so they hold still around every hit.
function laneOf(untilHit: number, isReducedMotion: boolean) {
  const steps = untilHit / STEP;
  const shown = isReducedMotion ? 2 * Math.round(steps / 2) : steps;
  return Math.min(Math.max(shown / (LEAD / STEP), -0.25), 1).toFixed(4);
}

export function ToastRhythm() {
  const [toaster] = React.useState(() => createToaster({ duration: Infinity }));
  const [sound] = React.useState(createSound);
  const [bestScore] = React.useState(createBestScore);
  const [notes] = React.useState(notesOf);
  const [music] = React.useState(musicOf);
  const best = React.useSyncExternalStore(
    bestScore.subscribe,
    bestScore.get,
    bestScore.getServer,
  );
  const isMuted = React.useSyncExternalStore(
    sound.subscribe,
    sound.isMuted,
    () => false,
  );
  const isReducedMotion = useReducedMotion();
  const [status, setShownStatus] = React.useState<Status>("ready");
  const [tally, setTally] = React.useState<Tally>(EMPTY);
  const [hasFailed, setHasFailed] = React.useState(false);
  const [isNewBest, setIsNewBest] = React.useState(false);
  const [feedback, setFeedback] = React.useState<Feedback | null>(null);
  const [section, setSection] = React.useState(sections[0]?.name ?? "");
  const statusRef = React.useRef<Status>("ready");
  const gameRef = React.useRef<Game | null>(null);
  const toastsRef = React.useRef(new Map<string, HTMLElement>());
  const barsRef = React.useRef(new Map<string, HTMLElement>());
  const notesById = React.useMemo(
    () => new Map(notes.map((note) => [note.id, note])),
    [notes],
  );
  const shownRef = React.useRef({ action: 0, swipe: 0 });
  const sectionRef = React.useRef(section);
  const stageRef = React.useRef<HTMLDivElement>(null);
  const clockRef = React.useRef<HTMLSpanElement>(null);
  const panelButtonRef = React.useRef<HTMLButtonElement>(null);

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
      toaster.dismiss();
    };
  }, [sound, toaster]);

  const setStatus = React.useCallback((next: Status) => {
    statusRef.current = next;
    setShownStatus(next);
  }, []);

  const settle = React.useCallback(
    (judgment: Judgment, exit?: NoteKind) => {
      const game = gameRef.current;
      if (!game) return;
      const element = toastsRef.current.get(judgment.note.id);
      if (element) {
        element.dataset.result = judgment.grade;
        if (exit) element.dataset.exit = exit;
      }
      if (judgment.grade === "miss") sound.play("miss");
      else sound.play(judgment.note.kind, judgment.grade);
      const next = game.tally();
      setTally(next);
      setFeedback((previous) => ({
        grade: judgment.grade,
        reason: judgment.reason,
        count: (previous?.count ?? 0) + 1,
      }));
      if (judgment.grade === "miss" && next.inbox >= MAX_INBOX - 3) {
        if (next.inbox < MAX_INBOX) {
          announce(`Inbox ${next.inbox} of ${MAX_INBOX}.`, {
            priority: "assertive",
          });
        }
      }
    },
    [sound],
  );

  const onTouchHit = React.useCallback(
    (id: string, kind: NoteKind) => {
      const game = gameRef.current;
      if (!game || statusRef.current !== "playing") return;
      const judgment = game.hit(id, kind, sound.now());
      if (judgment) settle(judgment);
    },
    [settle, sound],
  );

  const show = React.useCallback(
    (note: Note) => {
      const message = messageFor(note.kind, shownRef.current[note.kind]++);
      const data: NoteData = { note, message };
      toaster({
        id: note.id,
        title: message.title,
        description: note.kind === "action" ? message.action : "Swipe away",
        data,
        action:
          note.kind === "action"
            ? {
                label: message.action ?? "OK",
                onAction: () => onTouchHit(note.id, "action"),
              }
            : undefined,
        onDismiss: ({ reason }) => {
          if (
            reason === "swipe" ||
            reason === "escape-key" ||
            reason === "close-press"
          ) {
            onTouchHit(note.id, "swipe");
          }
        },
      });
    },
    [onTouchHit, toaster],
  );

  const finish = React.useCallback(
    (failed: boolean) => {
      const game = gameRef.current;
      if (!game) return;
      const final = game.tally();
      setStatus("over");
      setHasFailed(failed);
      setTally(final);
      sound.stop();
      sound.play(failed ? "fail" : "clear");
      toaster.dismiss();
      setIsNewBest(final.score > bestScore.get());
      bestScore.record(final.score);
      const points = `${final.score.toLocaleString("en-US")} points`;
      announce(
        failed
          ? `Inbox overflow. ${points}, ${final.maxCombo} max combo.`
          : `Inbox zero. ${points}, rank ${rankOf(final, false)}, ${accuracyOf(final)}% on time, ${final.maxCombo} max combo.`,
      );
    },
    [bestScore, setStatus, sound, toaster],
  );

  const paint = React.useCallback(
    (now: number) => {
      for (const [id, bar] of barsRef.current) {
        const note = notesById.get(id);
        if (!note) continue;
        const left = Math.min(Math.max((note.time - now) / LEAD, 0), 1);
        bar.style.setProperty("--left", left.toFixed(4));
      }
      for (const [id, element] of toastsRef.current) {
        const note = notesById.get(id);
        if (!note) continue;
        element.style.setProperty(
          "--lane",
          laneOf(note.time - now, isReducedMotion),
        );
        element.toggleAttribute(
          "data-due",
          Math.abs(note.time - now) <= WINDOWS.good &&
            gameRef.current?.isPending(id) === true,
        );
      }
      if (clockRef.current) clockRef.current.textContent = clockOf(now);
      const stage = stageRef.current;
      if (stage && !isReducedMotion && now >= 0) {
        const phase = (now / BEAT) % 1;
        stage.style.setProperty("--pulse", (1 - phase) ** 3 + "");
      }
      const name = sectionAt(Math.max(now, 0));
      if (name !== sectionRef.current) {
        sectionRef.current = name;
        setSection(name);
      }
    },
    [isReducedMotion, notesById],
  );

  React.useEffect(() => {
    if (status !== "playing") return;
    let frame = 0;
    function tick() {
      const game = gameRef.current;
      if (!game) return;
      const now = sound.now();
      for (const note of game.spawn(now)) show(note);
      for (const judgment of game.expire(now)) {
        settle(judgment);
        toaster.dismiss(judgment.note.id);
      }
      for (const id of toastsRef.current.keys()) {
        const note = notesById.get(id);
        if (note && !game.isPending(id) && now - note.time > 0.4) {
          toaster.dismiss(id);
        }
      }
      paint(now);
      if (game.hasFailed()) {
        finish(true);
        return;
      }
      if (now >= LENGTH && game.isFinished()) {
        finish(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [status, finish, notesById, paint, settle, show, sound, toaster]);

  React.useEffect(() => {
    if (status === "playing") {
      stageRef.current?.focus({ preventScroll: true });
    } else if (status !== "ready") {
      panelButtonRef.current?.focus({ preventScroll: true });
    }
  }, [status]);

  const start = React.useCallback(() => {
    sound.unlock();
    toaster.dismiss();
    gameRef.current = createGame(notes);
    shownRef.current = { action: 0, swipe: 0 };
    sectionRef.current = sections[0]?.name ?? "";
    setSection(sectionRef.current);
    setTally(EMPTY);
    setHasFailed(false);
    setFeedback(null);
    sound.start(music);
    setStatus("playing");
    announce(
      "Clocked in. Every kick brings a toast to act on: press J or Space. Every clap brings one to swipe away: press F or Right Arrow. Escape pauses.",
    );
  }, [music, notes, setStatus, sound, toaster]);

  const pause = React.useCallback(() => {
    if (statusRef.current !== "playing") return;
    sound.pause();
    setStatus("paused");
    announce("Paused.");
  }, [setStatus, sound]);

  const resume = React.useCallback(() => {
    if (statusRef.current !== "paused") return;
    sound.resume();
    setStatus("playing");
  }, [setStatus, sound]);

  React.useEffect(() => {
    if (status !== "playing") return;
    function onVisibilityChange() {
      if (document.hidden) pause();
    }
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [status, pause]);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (statusRef.current !== "playing") return;
      if (PAUSE_KEYS.has(event.key)) {
        event.preventDefault();
        event.stopPropagation();
        pause();
        return;
      }
      const target = event.target;
      const isFree =
        target === document.body ||
        target === document.documentElement ||
        target === stageRef.current ||
        (target instanceof Element && target.matches('[data-slot="toast"]'));
      if (!isFree && (event.key === " " || event.key === "Enter")) return;
      const kind: NoteKind | null = ACTION_KEYS.has(event.key)
        ? "action"
        : SWIPE_KEYS.has(event.key)
          ? "swipe"
          : null;
      if (!kind) return;
      event.preventDefault();
      const game = gameRef.current;
      if (event.repeat || !game) return;
      const judgment = game.press(kind, sound.now());
      if (!judgment) return;
      settle(judgment, kind);
      toaster.dismiss(judgment.note.id);
    }
    // Capture, so Escape pauses before a focused toast's own Escape dismisses it.
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [pause, settle, sound, toaster]);

  const onToast = React.useCallback(
    (id: string, element: HTMLElement | null) => {
      if (element) toastsRef.current.set(id, element);
      else toastsRef.current.delete(id);
    },
    [],
  );

  const onBar = React.useCallback((id: string, element: HTMLElement | null) => {
    if (element) barsRef.current.set(id, element);
    else barsRef.current.delete(id);
  }, []);

  const shownBest = Math.max(best, status === "over" ? tally.score : 0);
  const feedbackLabel = feedback
    ? feedback.reason
      ? MISS_LABELS[feedback.reason]
      : GRADE_LABELS[feedback.grade]
    : null;

  return (
    <main
      data-toast-rhythm=""
      data-status={status}
      className="fixed inset-0 flex flex-col overflow-hidden bg-[#0b0c14] font-sans text-[#c9cbe0]"
    >
      <style>{css}</style>
      <header className="relative z-10 flex h-12 shrink-0 items-center gap-3 border-b border-white/10 bg-[#0b0c14]/80 px-3 backdrop-blur sm:px-4">
        <Link
          href="/"
          className="-m-2 inline-flex min-h-10 min-w-10 shrink-0 items-center p-2 text-sm text-[#c9cbe0] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span aria-hidden="true">←</span>
          <span className="sr-only sm:not-sr-only sm:ml-1.5">
            All experiments
          </span>
        </Link>
        <h1 className="truncate text-sm font-semibold text-white">
          Toast Rhythm
        </h1>
        {status === "playing" ? (
          <Button
            onClick={pause}
            className="ml-auto inline-flex h-8 shrink-0 items-center rounded-full border border-white/15 px-3 text-xs text-white hover:border-white/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            Pause
          </Button>
        ) : null}
        <dl
          className={`flex shrink-0 gap-3 text-xs tabular-nums sm:text-sm ${status === "playing" ? "" : "ml-auto"}`}
        >
          <div className="flex gap-1.5">
            <dt>Score</dt>
            <dd className="font-semibold text-white">
              {tally.score.toLocaleString("en-US")}
            </dd>
          </div>
          <div className="flex gap-1.5 max-sm:hidden">
            <dt>Best</dt>
            <dd className="font-semibold text-white">
              {shownBest.toLocaleString("en-US")}
            </dd>
          </div>
        </dl>
        <Button
          aria-label="Sound"
          aria-pressed={!isMuted}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => sound.setMuted(!isMuted)}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-white hover:border-white/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white aria-[pressed=false]:text-white/45"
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
        ref={stageRef}
        tabIndex={-1}
        role={status === "playing" ? "application" : undefined}
        aria-label={status === "playing" ? "Toast Rhythm" : undefined}
        className="relative flex min-h-0 flex-1 flex-col items-center outline-none"
        style={{ "--pulse": 0 } as React.CSSProperties}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_80%_at_15%_0%,#3b1f6e_0%,transparent_60%),radial-gradient(90%_70%_at_100%_30%,#0e4a5c_0%,transparent_60%),radial-gradient(80%_60%_at_40%_110%,#5c2135_0%,transparent_65%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_40%_at_50%_18%,#ffffff_0%,transparent_70%)] opacity-[calc(var(--pulse)*0.08)]"
        />
        <div className="relative flex w-full max-w-[420px] flex-col items-center px-3 pt-5 sm:pt-8">
          <p
            aria-hidden="true"
            className="text-[13px] font-medium tracking-wide text-white/70 sm:text-sm"
          >
            Wednesday · {section}
          </p>
          <p aria-hidden="true" className="mt-0.5 leading-none">
            <span
              ref={clockRef}
              className="text-[64px] font-semibold tracking-[-0.04em] text-white tabular-nums sm:text-[88px]"
            >
              9:00
            </span>
          </p>
          <div className="mt-2 flex h-6 w-full items-center justify-between gap-3 text-sm sm:mt-3">
            <p aria-hidden="true" className="flex min-w-0 items-baseline gap-2">
              {feedback && feedbackLabel ? (
                <span
                  key={feedback.count}
                  data-grade={feedback.grade}
                  className="toast-rhythm-pop font-semibold text-white data-[grade=good]:text-[#ffe08a] data-[grade=great]:text-[#9be7ff] data-[grade=miss]:text-[#ff7a6b] data-[grade=perfect]:text-[#7dffc0]"
                >
                  {feedbackLabel}
                </span>
              ) : null}
              {tally.combo > 1 ? (
                <span className="text-white/70 tabular-nums">
                  {tally.combo} combo · ×{multiplierOf(tally.combo)}
                </span>
              ) : null}
            </p>
            <Meter
              value={tally.inbox}
              max={MAX_INBOX}
              format={{ style: "decimal" }}
              getValueLabel={(value) => `${value} of ${MAX_INBOX} unread`}
              className="flex shrink-0 items-center gap-2 text-xs"
            >
              <MeterLabel className="text-white/70">Inbox</MeterLabel>
              <MeterTrack className="relative h-1.5 w-16 overflow-hidden rounded-full bg-white/15 sm:w-20">
                <MeterIndicator className="h-full rounded-full bg-[#ff7a6b] transition-[width] duration-200" />
              </MeterTrack>
              <MeterValue className="w-7 text-white tabular-nums">
                {(state) => `${state.value}/${MAX_INBOX}`}
              </MeterValue>
            </Meter>
          </div>
        </div>
        {status === "ready" ? (
          <StartPanel onStart={start} />
        ) : status === "paused" ? (
          <div className="relative mt-auto mb-8 flex flex-col items-center gap-3 rounded-[22px] border border-white/10 bg-[#14151f]/95 px-6 py-5 text-center">
            <p className="text-lg font-semibold text-white">Paused</p>
            <Button
              ref={panelButtonRef}
              onClick={resume}
              className="inline-flex h-11 items-center rounded-full bg-[#5ec8ff] px-6 text-sm font-semibold text-[#04131c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Resume
            </Button>
          </div>
        ) : status === "over" ? (
          <ResultsPanel
            tally={tally}
            hasFailed={hasFailed}
            best={shownBest}
            isNewBest={isNewBest}
            buttonRef={panelButtonRef}
            onRestart={start}
            onShare={async () => {
              const result = await shareScore(
                shareText(tally, hasFailed),
                `${window.location.origin}/toast-rhythm`,
              );
              if (result === "copied") announce("Score copied.");
              return result;
            }}
          />
        ) : null}
        {status === "playing" ? (
          <div aria-hidden="true" className="toast-rhythm-now" />
        ) : null}
        <ToastRegion
          toaster={toaster}
          side="top"
          align="end"
          expanded
          maxVisible={8}
          aria-label="Notifications"
          inert={status !== "playing"}
        >
          {(item) => (
            <NoteToast
              item={item}
              onToast={onToast}
              onBar={onBar}
              onPress={onTouchHit}
            />
          )}
        </ToastRegion>
      </div>
      <footer
        aria-hidden="true"
        className="relative z-10 flex h-10 shrink-0 items-center justify-center gap-4 border-t border-white/10 bg-[#0b0c14]/80 px-3 text-[11px] text-white/60 sm:text-xs"
      >
        <span className="pointer-coarse:hidden">
          <Key>J</Key> or <Key>Space</Key> act
        </span>
        <span className="pointer-coarse:hidden">
          <Key>F</Key> or <Key>→</Key> swipe
        </span>
        <span className="pointer-coarse:hidden">
          <Key>Esc</Key> pause
        </span>
        <span className="hidden pointer-coarse:inline">
          Tap the button · swipe the rest away
        </span>
      </footer>
    </main>
  );
}

function Key({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded-[5px] border border-white/20 bg-white/5 px-1.5 py-px font-mono text-[11px] text-white">
      {children}
    </kbd>
  );
}

function StartPanel({ onStart }: { onStart: () => void }) {
  return (
    <div className="relative mt-6 flex w-full max-w-[420px] flex-col gap-4 px-3 sm:mt-10">
      <div aria-hidden="true" className="flex flex-col gap-2">
        <SampleToast
          kind="action"
          title="Standup moved to 9:30"
          label="Accept"
        />
        <SampleToast
          kind="swipe"
          title="Rate your experience?"
          label="Dismiss ›"
        />
      </div>
      <div className="rounded-[22px] border border-white/10 bg-[#14151f]/90 p-5">
        <h2 className="text-lg font-semibold text-white">
          Clock in. Keep the inbox at zero.
        </h2>
        <p className="mt-1.5 text-sm leading-6 text-white/70">
          Notifications land on the beat. Every kick drum brings one with a
          button: press it as its timer runs out. Every clap brings spam: swipe
          it away. Miss eight and the inbox buries you.
        </p>
        <Button
          onClick={onStart}
          className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-full bg-[#5ec8ff] px-6 text-sm font-semibold text-[#04131c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Clock in
        </Button>
      </div>
    </div>
  );
}

function SampleToast({
  kind,
  title,
  label,
}: {
  kind: NoteKind;
  title: string;
  label: string;
}) {
  const isAction = kind === "action";
  return (
    <div className="flex items-center gap-3 rounded-[18px] border border-white/10 bg-[#1b1c27]/90 py-2.5 pr-2.5 pl-3">
      <span
        className="grid size-[34px] shrink-0 place-items-center rounded-[9px] text-[15px] font-bold text-[#0b0c12]"
        style={{ backgroundColor: isAction ? "#ff6b5e" : "#ffb547" }}
      >
        {isAction ? "C" : "P"}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] leading-4 font-medium tracking-[0.04em] text-white/55 uppercase">
          {isAction ? "Kick · J" : "Clap · F"}
        </span>
        <span className="block truncate text-[14px] leading-5 font-semibold text-white">
          {title}
        </span>
      </span>
      <span
        className={`inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-semibold ${isAction ? "bg-[#5ec8ff] text-[#04131c]" : "border border-[#ff7a6b]/60 text-[#ff7a6b]"}`}
      >
        {label}
      </span>
    </div>
  );
}
