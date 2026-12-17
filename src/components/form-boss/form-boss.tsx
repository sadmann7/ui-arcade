"use client";

import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Meter, MeterIndicator, MeterTrack } from "@ui-sdk/react/meter";
import { Toggle } from "@ui-sdk/react/toggle";
import Link from "next/link";
import * as React from "react";

import { useSound } from "@/hooks/form-boss/use-sound";
import {
  attack,
  change,
  damage,
  fields,
  type Fight,
  initialFight,
  maxHearts,
  maxHp,
  phases,
  retry,
  taunts,
} from "@/lib/form-boss/fight";

import { Challenge } from "./fields";
import styles from "./form-boss.module.css";
import { Boss, Heart, Sword, Trophy } from "./sprites";

export function FormBoss() {
  const [fight, setFight] = React.useState(initialFight);
  const { isMuted, onMute, play } = useSound();
  const exit = React.useRef<HTMLAnchorElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const isWin = fight.phase === phases.length;
  const isOver = isWin || !fight.hearts;
  const turns = fight.turns;

  React.useLayoutEffect(() => {
    if (!turns) return;
    const root = panel.current;
    const focus = root?.querySelector("[data-field][data-invalid]") ?? root;
    focus
      ?.querySelector<HTMLElement>(
        'input:not([type="hidden"],[tabindex="-1"]), [role="combobox"], [role="checkbox"], h2[tabindex]',
      )
      ?.focus();
  }, [turns]);

  function onSubmit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const date = event.currentTarget.querySelector<HTMLInputElement>(
      '[data-field="birthday"] input:not([type=hidden])',
    );
    const next = attack(fight, !!date && !date.validity.valid && !!date.value);
    setFight(next);
    if (next.error) play(next.hearts ? "miss" : "loss");
    else if (next.phase === phases.length) play("win");
    else play(next.hits - fight.hits === 2 ? "combo" : "hit");
  }

  function onRestart() {
    setFight(
      isWin
        ? { ...initialFight, turns: 1, notice: "Rematch! Phase 1." }
        : retry(fight),
    );
    play("ready");
  }

  return (
    <div
      className={styles.world}
      onKeyDown={(event) => {
        if (
          event.key === "Escape" &&
          !event.defaultPrevented &&
          !event.currentTarget.querySelector("[data-open]")
        )
          exit.current?.focus();
      }}
    >
      <header className="flex items-center justify-between gap-2 px-4 py-3 sm:px-8 sm:py-5">
        <Link
          ref={exit}
          href="/"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:underline"
        >
          <svg width="18" height="16" viewBox="0 0 18 16" aria-hidden="true">
            <path
              d="M17 8H2m6-6L2 8l6 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
          UI Arcade
        </Link>
        <div className="flex items-center gap-3">
          <Instructions />
          <Toggle
            aria-label="Mute sound"
            pressed={isMuted}
            onPressedChange={onMute}
            className={styles.sound}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path
                d="M3 9h4l5-5v16l-5-5H3z"
                fill="currentColor"
                strokeLinejoin="round"
              />
              <path
                d={
                  isMuted ? "m16 9 6 6m0-6-6 6" : "M16 8q4 4 0 8m3-11q7 7 0 14"
                }
              />
            </svg>
          </Toggle>
        </div>
      </header>
      <main className={styles.arena}>
        <Battle fight={fight} />
        <div className="sr-only" role="status" aria-atomic="true">
          {fight.notice}
        </div>
        <div ref={panel} className={styles.panel}>
          {isOver ? (
            <div className="flex flex-col gap-5 text-center">
              {isWin && <Trophy />}
              <h2
                tabIndex={-1}
                className="text-3xl font-extrabold tracking-tight"
              >
                {isWin ? "Form defeated!" : "Access denied"}
              </h2>
              <p>
                {isWin
                  ? "All eight fields accepted. You have successfully created absolutely nothing."
                  : `Out of hearts. Phase ${fight.phase + 1} is ready for an appeal.`}
              </p>
              <Button className={styles.submit} onClick={onRestart}>
                <Sword /> {isWin ? "Fight again" : "Retry phase"}
              </Button>
            </div>
          ) : (
            <form
              autoComplete="off"
              noValidate
              onSubmit={onSubmit}
              className="flex flex-col gap-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl leading-7 font-bold tracking-[-0.04em]">
                  Create account
                </h2>
                <span className={styles.phase}>
                  Phase {fight.phase + 1} / {phases.length}
                </span>
              </div>
              {fields(fight).map((field) => (
                <Challenge
                  key={field}
                  field={field}
                  fight={fight}
                  onChange={(value) =>
                    setFight((current) => change(current, field, value))
                  }
                />
              ))}
              <Button type="submit" className={styles.submit}>
                <Sword /> Submit attack
              </Button>
            </form>
          )}
        </div>
        <p className="mt-5 text-center text-[13px] leading-5 text-[#e4defd]">
          Make it all up. Nothing is sent or saved.
        </p>
      </main>
    </div>
  );
}

function Battle({ fight }: { fight: Fight }) {
  const hp = maxHp - fight.hits * damage;
  const taunt = !hp
    ? "Fine. You can unsubscribe."
    : !fight.hearts
      ? "Thank you for your patience."
      : fight.error
        ? "Error! I’ll take that heart."
        : fight.sealed
          ? "I liked that field. Give it back."
          : taunts[fight.phase];
  return (
    <>
      <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
        <h1 className={styles.title}>Form Boss</h1>
        <div className="flex items-center gap-2 pb-1">
          <span className="mr-0.5 font-mono text-xs font-bold tracking-wider uppercase">
            You
          </span>
          <span className="sr-only">
            {fight.hearts} of {maxHearts} hearts
          </span>
          {[1, 2, 3].map((n) => (
            <Heart key={n} filled={n <= fight.hearts} />
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3">
        <Meter
          value={hp}
          max={maxHp}
          aria-label="Form Boss health"
          className="flex-1"
        >
          <MeterTrack className={styles.track}>
            <MeterIndicator className={styles.health} />
          </MeterTrack>
        </Meter>
        <span className="font-mono text-sm font-bold tabular-nums">
          {hp}/{maxHp} HP
        </span>
      </div>
      <div className={styles.stage}>
        <div
          key={`boss-${fight.turns}`}
          className={styles.sprite}
          aria-hidden="true"
          data-impact={fight.damageDealt ? "hit" : undefined}
        >
          <Boss defeated={!hp} phase={fight.phase} />
        </div>
        <p className={styles.bubble}>{taunt}</p>
        {fight.damageDealt !== undefined && (
          <span
            key={fight.turns}
            className={styles.bolt}
            aria-hidden="true"
            data-miss={fight.damageDealt === 0 ? "" : undefined}
          >
            {fight.damageDealt
              ? `${fight.damageDealt > damage ? "COMBO " : ""}−${fight.damageDealt} HP`
              : "INVALID −1"}
          </span>
        )}
      </div>
    </>
  );
}

function Instructions() {
  return (
    <Dialog>
      <DialogTrigger className="min-h-11 cursor-pointer px-1 text-sm font-semibold hover:underline">
        How to play
      </DialogTrigger>
      <DialogContent className={styles.instructions} initialFocus="content">
        <DialogTitle className="text-2xl font-bold">How to play</DialogTitle>
        <DialogDescription>
          Beat the sign-up form in four phases. Take your time. Its only weapon
          is validation.
        </DialogDescription>
        <ul className="flex list-disc flex-col gap-3 pl-5">
          <li>
            Watch the rules change as you type. Submit one or both fields. Each
            correct field deals 10 damage.
          </li>
          <li>
            Land both hits at once to heal a heart. Miss every open field and an
            error costs you one. Fields swap after a single hit or a miss.
          </li>
          <li>
            Lose three hearts and you can retry the phase. Use made-up answers
            only.
          </li>
          <li>
            Tab moves between controls. Enter submits text, arrows navigate
            menus and Space checks a box. Escape closes a popup or focuses the
            exit.
          </li>
        </ul>
        <DialogClose className={styles.submit}>Got it</DialogClose>
      </DialogContent>
    </Dialog>
  );
}
