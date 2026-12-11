"use client";

import { announce } from "@ui-sdk/core";
import { createSelectController } from "@ui-sdk/react/select";
import { cn } from "cn";
import * as React from "react";

import { useLabyrinth } from "@/hooks/slider-3d/use-labyrinth";
import { useMovementKeys } from "@/hooks/slider-3d/use-movement-keys";
import { parseSharedRun } from "@/lib/slider-3d/run";
import { RELICS } from "@/lib/slider-3d/world";

import { LabyrinthHeader } from "./labyrinth-header";
import { LabyrinthPanel } from "./labyrinth-panel";
import { RelicOverlay } from "./relic-overlay";
import { ResultCard } from "./result-card";
import styles from "./slider-3d.module.css";
import { SliderViewport } from "./slider-viewport";

function subscribeToNothing() {
  return () => {};
}

function readLocationSearch() {
  return window.location.search;
}

export function Slider3D() {
  const [resolutionController] = React.useState(createSelectController);
  const [showRails, setShowRails] = React.useState(true);
  const [isWalking, setIsWalking] = React.useState(false);
  const [isPointerOverViewport, setIsPointerOverViewport] =
    React.useState(false);
  const stageRef = React.useRef<HTMLElement>(null);
  const labyrinth = useLabyrinth();
  const { columns, world, telemetry } = labyrinth;
  const search = React.useSyncExternalStore(
    subscribeToNothing,
    readLocationSearch,
    () => "",
  );
  const sharedRun = parseSharedRun(search, RELICS.length);
  const isRailsFaded = isWalking && !isPointerOverViewport;

  const onPointerHoverChange = React.useCallback((isOver: boolean) => {
    setIsPointerOverViewport(isOver);
  }, []);

  function onRailsChange(next: boolean) {
    setShowRails(next);
    announce(next ? "Slider rails shown" : "3D wall view");
  }

  function onPlayAgain() {
    setIsWalking(false);
    labyrinth.onPlayAgain();
    stageRef.current?.focus();
  }

  useMovementKeys({
    stageRef,
    isSuspended: () => resolutionController.isOpen() || labyrinth.isRunEnded,
    onMove: (forward, strafe, turn) => labyrinth.move(forward, strafe, turn),
    onStop: labyrinth.onSettle,
    onWalkingChange: setIsWalking,
    onShortcut: (key) => {
      if (key === "t") onRailsChange(!showRails);
      else if (key === "r") labyrinth.onResetWalls();
      else if (key === "v") labyrinth.onAnnounceView();
      else labyrinth.onMutedChange(!labyrinth.isMuted);
    },
  });

  return (
    <main className="relative isolate flex min-h-dvh flex-col gap-4 overflow-x-clip px-4 pt-4 pb-6 sm:px-6 lg:h-dvh lg:min-h-[45rem]">
      <LabyrinthHeader
        world={world}
        remainingMs={labyrinth.remainingMs}
        runStatus={labyrinth.runStatus}
        sharedRun={sharedRun}
        columns={columns}
        resolutionController={resolutionController}
        showRails={showRails}
        isMuted={labyrinth.isMuted}
        onColumnsChange={labyrinth.onColumnsChange}
        onRailsChange={onRailsChange}
        onMutedChange={labyrinth.onMutedChange}
        onResetWalls={labyrinth.onResetWalls}
      />

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_18.5rem]">
        <section
          ref={stageRef}
          tabIndex={-1}
          aria-label="3D slider viewport stage"
          data-shaking={labyrinth.isShaking ? "" : undefined}
          className={cn(
            "silk-stage relative flex min-h-[22rem] flex-col overflow-hidden rounded-stage p-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-[28rem] sm:p-3",
            labyrinth.isShaking && styles.shaking,
          )}
        >
          <a
            href="#slider-3d-controls"
            className="sr-only focus:not-sr-only focus:mb-2 focus:inline-flex focus:h-8 focus:w-fit focus:items-center focus:rounded-control focus:bg-primary focus:px-3 focus:font-ui focus:text-xs focus:font-semibold focus:text-primary-foreground"
          >
            Skip wall sliders
          </a>

          <div
            inert={labyrinth.isRunEnded || undefined}
            className="relative min-h-0 flex-1"
          >
            <SliderViewport
              key={columns}
              columns={columns}
              showRails={showRails}
              isRailsFaded={isRailsFaded}
              paintRef={labyrinth.paintRef}
              frameColumnsRef={labyrinth.frameColumnsRef}
              onColumnWarp={labyrinth.onColumnWarp}
              onColumnCommit={labyrinth.onColumnCommit}
              onPointerHoverChange={onPointerHoverChange}
            />
            <RelicOverlay relics={labyrinth.relics} />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-control border border-divider bg-background/75 px-3 py-2 font-mono text-xs leading-4">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="rounded-[2px] border border-primary/40 bg-primary/15 px-1.5 py-0.5 text-[10px] leading-4 font-semibold whitespace-nowrap text-primary uppercase">
                {columns} sliders · {columns * 2} thumbs
              </span>
              <span className="font-semibold text-foreground">
                {telemetry.centerLabel} · {telemetry.centerDistance} ·{" "}
                {telemetry.centerHeight}%
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground sm:truncate">
              {labyrinth.statusBanner}
            </span>
          </div>

          {labyrinth.resultSummary ? (
            <ResultCard
              summary={labyrinth.resultSummary}
              columns={columns}
              onPlayAgain={onPlayAgain}
            />
          ) : null}
        </section>

        <LabyrinthPanel
          world={world}
          centerHint={telemetry.centerHint}
          onStep={(forward, strafe, turn) =>
            labyrinth.move(forward, strafe, turn, { isStep: true })
          }
          onAnnounceView={labyrinth.onAnnounceView}
        />
      </div>
    </main>
  );
}
