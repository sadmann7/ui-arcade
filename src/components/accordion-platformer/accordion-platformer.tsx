"use client";

import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "@ui-sdk/react/accordion";
import { Button } from "@ui-sdk/react/button";
import { Toggle } from "@ui-sdk/react/toggle";
import Link from "next/link";
import * as React from "react";

import { useGame } from "@/hooks/accordion-platformer/use-game";
import {
  center,
  halfWidth,
  HEIGHT,
  WIDTH,
} from "@/lib/accordion-platformer/game";
import { type Level, levels } from "@/lib/accordion-platformer/levels";
import { createSound } from "@/lib/accordion-platformer/sound";

import { Flag, Gem, Landscape, Pip } from "./art";
import styles from "./ascent.module.css";

export function AccordionPlatformer() {
  const [index, setIndex] = React.useState(0);
  const [attempt, setAttempt] = React.useState(0);
  const [sound] = React.useState(createSound);
  const isMuted = React.useSyncExternalStore(
    sound.subscribe,
    sound.isMuted,
    () => false,
  );
  const level = levels[index];

  React.useEffect(() => sound.close, [sound]);

  function onStart(i: number) {
    setIndex(i);
    setAttempt((value) => value + 1);
  }

  if (!level) return null;

  return (
    <main className={styles.page}>
      <div className={styles.shell}>
        <Link href="/" className={styles.back} data-gallery>
          <Icon path="M20 12H4m7-7-7 7 7 7" /> Gallery
        </Link>
        <header className={styles.header}>
          <h1>Accordion Ascent</h1>
          <div className={styles.actions}>
            <Button
              aria-label="Restart level"
              title="Restart level (R)"
              onClick={() => onStart(index)}
            >
              <Icon path="M3 11a9 9 0 1 1 2 7M3 5v6h6" />
              <span>Restart</span>
            </Button>
            <Toggle
              aria-label="Mute sound"
              title={isMuted ? "Unmute sound" : "Mute sound"}
              pressed={isMuted}
              onPressedChange={sound.setMuted}
            >
              <Icon
                path={
                  "M3 9h4l5-4v14l-5-4H3z " +
                  (isMuted
                    ? "M16 10l5 5m0-5-5 5"
                    : "M16 9q3 3 0 6m3-9q6 6 0 12")
                }
              />
            </Toggle>
          </div>
        </header>
        <Course
          key={attempt}
          focusLevel={attempt > 0}
          level={level}
          index={index}
          onStart={onStart}
          sound={sound}
        />
        <div className={styles.legend}>
          <span>
            <kbd>←</kbd>
            <kbd>→</kbd> Move
          </span>
          <span>
            <kbd>↑</kbd> Jump
          </span>
          <span>
            <kbd>1</kbd>–
            <kbd>{level.floors.some((floor) => floor.boost) ? 6 : 5}</kbd>{" "}
            Toggle panels
          </span>
          <span>
            <kbd>R</kbd> Restart
          </span>
          <span>
            <kbd>S</kbd> Read layout
          </span>
        </div>
      </div>
    </main>
  );
}

interface CourseProps {
  focusLevel: boolean;
  level: Level;
  index: number;
  onStart: (index: number) => void;
  sound: ReturnType<typeof createSound>;
}

function Course({ level, index, onStart, sound, focusLevel }: CourseProps) {
  const { stage, player, press, release, gems, won, message, announce } =
    useGame({ level, onRestart: () => onStart(index), sound });
  const hintId = React.useId();
  const panelChanges = React.useRef<string[]>([]);
  const title = React.useRef<HTMLHeadingElement>(null);
  const next = React.useRef<HTMLButtonElement>(null);
  const first = level.floors[0];
  const isLast = index === levels.length - 1;

  React.useEffect(() => {
    if (won) next.current?.focus({ preventScroll: true });
    else if (focusLevel) title.current?.focus({ preventScroll: true });
  }, [won, focusLevel]);

  function onPanelChange(name: string, open: boolean, hasSpikes = false) {
    sound.play(open ? "lift" : "close");
    panelChanges.current.push(
      `${name} ${open ? "raised" : "lowered"}.${hasSpikes ? (open ? " Spikes up." : " Spikes crushed.") : ""}`,
    );
  }

  function announcePanels() {
    announce(panelChanges.current.join(" "));
    panelChanges.current = [];
  }

  return (
    <>
      <div className={styles.stage} ref={stage}>
        <Landscape />
        <svg
          aria-hidden
          className={styles.moon}
          viewBox="0 0 18 18"
          shapeRendering="crispEdges"
        >
          <path
            fill="#ffda9a"
            d="M7 0h3v2H8v3H7v3h1v2h2v1h2v1h4v-1h2v2h-2v2h-2v2H5v-1H3v-2H1v-3H0V6h1V4h2V2h2V1h2z"
          />
          <path
            fill="#fff4c3"
            d="M7 0h3v2H8v3H7v3h1v2h2v1h2v1h4v-1h2v2h-3v1H6v-1H4v-2H2V5h1V3h2V1h2z"
          />
        </svg>
        <div className={styles.hud} inert={won}>
          <div>
            <div className={styles.picker}>
              <Button
                aria-label="Previous level"
                disabled={index === 0}
                onClick={() => onStart(index - 1)}
              >
                <Icon path="m15 5-7 7 7 7" />
              </Button>
              Level {index + 1} / {levels.length}
              <Button
                aria-label="Next level"
                disabled={isLast}
                onClick={() => onStart(index + 1)}
              >
                <Icon path="m9 5 7 7-7 7" />
              </Button>
            </div>
            <h2 tabIndex={-1} ref={title} aria-describedby={hintId}>
              <span className="sr-only">Level {index + 1}. </span>
              {level.name}
            </h2>
          </div>
          <span className={styles.counter}>
            <Gem />
            <span className="sr-only">Gems collected</span> {gems.length} / 3
          </span>
        </div>
        <p className="sr-only">
          Move left or right with the arrow keys. Up jumps. Press a panel number
          to toggle it, or Tab to its heading and press Enter or Space. Press S
          to hear the layout and R to restart. Escape focuses Gallery. Collect
          the three gems and reach the flag on panel 5.
        </p>
        <Accordion
          aria-label="Platforms"
          multiple={!level.isSingle}
          inert={won}
          onValueChange={announcePanels}
          defaultValue={level.floors.flatMap((floor, i) =>
            floor.isOpen ? [String(i + 1)] : [],
          )}
        >
          {level.floors.map((floor, i) => (
            <AccordionItem
              key={floor.name}
              value={String(i + 1)}
              data-floor={i + 1}
              disabled={floor.isLocked}
              className={styles.floor}
              data-hazard={floor.hasSpikes || undefined}
              onOpenChange={(open) =>
                onPanelChange(floor.name, open, floor.hasSpikes)
              }
              style={{
                bottom: `${100 - (100 * floor.top) / HEIGHT}%`,
                left: `${((center(i) - halfWidth(floor)) / WIDTH) * 100}%`,
                width: `${((2 * halfWidth(floor)) / WIDTH) * 100}%`,
              }}
            >
              {i === 4 && <Flag />}
              {i > 0 && i < 4 && !gems.includes(i) && (
                <span className={styles.gem}>
                  <Gem />
                </span>
              )}
              {floor.hasSpikes && <div aria-hidden className={styles.spikes} />}
              <AccordionHeader>
                <AccordionTrigger
                  className={styles.trigger}
                  data-key={i + 1}
                  aria-keyshortcuts={String(i + 1)}
                >
                  <kbd>{i + 1}</kbd>
                  <span>{floor.name}</span>
                  <Icon
                    path={
                      floor.isLocked
                        ? "M5 10h14v10H5zM8 10V7a4 4 0 0 1 8 0v3"
                        : "m6 9 6 6 6-6"
                    }
                  />
                  {floor.hasSpikes && (
                    <span className="sr-only">Spikes when open</span>
                  )}
                </AccordionTrigger>
              </AccordionHeader>
              <AccordionPanel className={styles.panel}>
                <div
                  className={styles.bellows}
                  style={{ minHeight: `${(100 * floor.lift) / HEIGHT}cqh` }}
                >
                  <span className="sr-only">Raised {floor.lift} units.</span>
                  {floor.boost && (
                    <Accordion
                      aria-label="Extra lift"
                      onValueChange={announcePanels}
                      className={styles.inner}
                      style={{
                        paddingBlockStart: `calc(${(100 * floor.lift) / HEIGHT}cqh - var(--row))`,
                      }}
                    >
                      <AccordionItem
                        value="6"
                        onOpenChange={(open) => onPanelChange("Boost", open)}
                      >
                        <AccordionHeader render={<h4 />}>
                          <AccordionTrigger
                            className={styles.trigger}
                            data-key="6"
                            aria-keyshortcuts="6"
                          >
                            <kbd>6</kbd>
                            <span>Boost</span>
                            <Icon path="m6 9 6 6 6-6" />
                          </AccordionTrigger>
                        </AccordionHeader>
                        <AccordionPanel className={styles.panel}>
                          <div
                            className={styles.bellows}
                            style={{
                              height: `${(100 * floor.boost) / HEIGHT}cqh`,
                            }}
                          >
                            <span className="sr-only">
                              Raised {floor.boost} more units.
                            </span>
                          </div>
                        </AccordionPanel>
                      </AccordionItem>
                    </Accordion>
                  )}
                </div>
              </AccordionPanel>
            </AccordionItem>
          ))}
        </Accordion>
        <div
          aria-hidden
          ref={player}
          className={styles.player}
          style={{
            left: `${(100 * center(0)) / WIDTH}%`,
            top: `${(100 * first.top) / HEIGHT}%`,
          }}
        >
          <Pip />
        </div>
        {won && (
          <div className={styles.complete}>
            <Gem />
            <h2>{isLast ? "Summit reached!" : "Level complete!"}</h2>
            <Button ref={next} onClick={() => onStart(isLast ? 0 : index + 1)}>
              {isLast ? "Play again" : "Continue"}{" "}
              <Icon path="M4 12h16m-7-7 7 7-7 7" />
            </Button>
          </div>
        )}
      </div>
      <p className={styles.hint} id={hintId}>
        <Icon path="M9 18h6m-5 3h4M9 15v-1a6 6 0 1 1 6 0v1z" />
        {won
          ? "All three gems collected!"
          : message.startsWith("Collect")
            ? message
            : level.hint}
      </p>
      <div role="status" className="sr-only" aria-atomic="true">
        {message}
      </div>
      <div className={styles.pad} inert={won}>
        {(["arrowleft", "arrowright", "jump"] as const).map((key) => (
          <Button
            key={key}
            aria-label={
              key === "jump"
                ? "Jump"
                : key === "arrowleft"
                  ? "Move left"
                  : "Move right"
            }
            disabled={won}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              press(key);
            }}
            onLostPointerCapture={() => release(key)}
            onClick={(event) => {
              if (event.detail === 0) {
                press(key);
                if (key !== "jump") requestAnimationFrame(() => release(key));
              }
            }}
          >
            <Icon
              path={
                key === "jump"
                  ? "M12 20V4m-7 7 7-7 7 7"
                  : key === "arrowleft"
                    ? "M20 12H4m7-7-7 7 7 7"
                    : "M4 12h16m-7-7 7 7-7 7"
              }
            />
            {key === "jump" && "Jump"}
          </Button>
        ))}
      </div>
    </>
  );
}

function Icon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden
      width="18"
      height="18"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <path d={path} />
    </svg>
  );
}
