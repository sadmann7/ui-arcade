import type { SliderValueChangeReason } from "@ui-sdk/react/slider";

import { announce, prepareAnnouncements } from "@ui-sdk/core";
import * as React from "react";

import { registerSlider3DWebMcp } from "@/lib/slider-3d/agent";
import {
  castFrame,
  DEFAULT_COLUMNS,
  type ProjectedRelic,
  type RayColumn,
  type ResolutionColumns,
} from "@/lib/slider-3d/raycaster";
import {
  formatRunSeconds,
  RUN_DURATION_MS,
  type RunStatus,
  type RunSummary,
} from "@/lib/slider-3d/run";
import { createSoundEngine, type SoundEngine } from "@/lib/slider-3d/sound";
import {
  applyWallWarp,
  createInitialWorld,
  describeMove,
  movePlayer,
  nearestObjective,
  PORTAL_MATERIAL,
  RELICS,
  resetAllWarps,
  turnPlayer,
  VAULT_MATERIAL,
  WALL_MATERIALS,
  type WorldState,
} from "@/lib/slider-3d/world";

export type RangeValue = [number, number];
export type PaintColumns = (columns: RayColumn[], skipIndex?: number) => void;

interface HudTelemetry {
  centerLabel: string;
  centerDistance: string;
  centerHeight: number;
  centerHint: string;
}

const HUD_SYNC_MS = 90;
const CRUSH_SHAKE_MS = 120;
const LOW_TIME_WARNING_MS = 10_000;

const INITIAL_TELEMETRY: HudTelemetry = {
  centerLabel: "Crimson vault",
  centerDistance: "6.5m",
  centerHeight: 14,
  centerHint: "Crimson vault — drag top or bottom thumb inward to crush open",
};

const INITIAL_BANNER =
  "Drag wall thumbs to crush crimson vaults. W/S walk, Q/E turn.";

function centerHint(center: RayColumn) {
  if (center.isBedrock) return "Bedrock perimeter — uncrushable";
  if (center.material === PORTAL_MATERIAL) {
    return `Vault landmark — collect all ${RELICS.length} relics to finish`;
  }
  if (center.isWarped) {
    return "Warped wall — squish below 35% height to crush";
  }
  if (center.material === VAULT_MATERIAL) {
    return "Crimson vault — drag top or bottom thumb inward to crush open";
  }
  return "Grab top or bottom thumb to bend or crush this wall";
}

export function useLabyrinth() {
  const [initialFrame] = React.useState(() =>
    castFrame(createInitialWorld(), DEFAULT_COLUMNS),
  );
  const [columns, setColumns] =
    React.useState<ResolutionColumns>(DEFAULT_COLUMNS);
  const [isMuted, setIsMuted] = React.useState(false);
  const [world, setWorld] = React.useState<WorldState>(createInitialWorld);
  const [relics, setRelics] = React.useState<ProjectedRelic[]>(
    initialFrame.relics,
  );
  const [telemetry, setTelemetry] =
    React.useState<HudTelemetry>(INITIAL_TELEMETRY);
  const [statusBanner, setStatusBanner] = React.useState(INITIAL_BANNER);
  const [runStatus, setRunStatus] = React.useState<RunStatus>("ready");
  const [remainingMs, setRemainingMs] = React.useState(RUN_DURATION_MS);
  const [elapsedMs, setElapsedMs] = React.useState(0);
  const [sliderDrags, setSliderDrags] = React.useState(0);
  const [wallsCrushed, setWallsCrushed] = React.useState(0);
  const [isShaking, setIsShaking] = React.useState(false);

  const worldRef = React.useRef(world);
  const columnsRef = React.useRef(columns);
  const frameColumnsRef = React.useRef<RayColumn[]>(initialFrame.columns);
  const paintRef = React.useRef<PaintColumns | null>(null);
  const soundRef = React.useRef<SoundEngine | null>(null);
  const lastHudSyncRef = React.useRef(0);
  const spentColumnRef = React.useRef<number | null>(null);
  const didWarpInDragRef = React.useRef(false);
  const runStatusRef = React.useRef<RunStatus>("ready");
  const runStartAtRef = React.useRef<number | null>(null);
  const warnedLowTimeRef = React.useRef(false);
  const shakeTimerRef = React.useRef<number | null>(null);

  const triggerShake = React.useCallback(() => {
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }
    setIsShaking(true);
    shakeTimerRef.current = window.setTimeout(() => {
      shakeTimerRef.current = null;
      setIsShaking(false);
    }, CRUSH_SHAKE_MS);
  }, []);

  const startRunIfReady = React.useCallback((shouldAnnounce: boolean) => {
    if (runStatusRef.current !== "ready") return;
    runStatusRef.current = "running";
    runStartAtRef.current = performance.now();
    warnedLowTimeRef.current = false;
    setRunStatus("running");
    if (shouldAnnounce) {
      announce("Timer started. 60 seconds to collect 4 relics.");
    }
  }, []);

  const renderFrame = React.useCallback(
    (
      nextWorld: WorldState,
      options?: {
        skipIndex?: number;
        isSkippedHeld?: boolean;
        syncHudNow?: boolean;
        columnCount?: number;
      },
    ) => {
      const frame = castFrame(
        nextWorld,
        options?.columnCount ?? columnsRef.current,
      );
      const skipIndex = options?.skipIndex;
      const held =
        skipIndex !== undefined && options?.isSkippedHeld
          ? frameColumnsRef.current[skipIndex]
          : undefined;
      if (held && skipIndex !== undefined) frame.columns[skipIndex] = held;
      frameColumnsRef.current = frame.columns;
      paintRef.current?.(frame.columns, skipIndex);

      const now = performance.now();
      if (!options?.syncHudNow && now - lastHudSyncRef.current < HUD_SYNC_MS) {
        return;
      }
      lastHudSyncRef.current = now;
      setRelics(frame.relics);
      setWorld(nextWorld);
      const center = frame.centerHit;
      if (center) {
        setTelemetry({
          centerLabel: center.materialName,
          centerDistance: `${center.perpDist.toFixed(1)}m`,
          centerHeight: center.top - center.bottom,
          centerHint: centerHint(center),
        });
      }
    },
    [],
  );

  const onColumnWarp = React.useCallback(
    (
      columnIndex: number,
      nextRange: RangeValue,
      reason: SliderValueChangeReason,
    ) => {
      if (runStatusRef.current === "won" || runStatusRef.current === "lost") {
        return false;
      }
      if (columnIndex === spentColumnRef.current) return false;
      const hit = frameColumnsRef.current[columnIndex];
      if (!hit) return false;

      const result = applyWallWarp(
        worldRef.current,
        hit.mapX,
        hit.mapY,
        hit.perpDist,
        nextRange,
      );

      if (result.outcome === "bedrock" || result.outcome === "portal") {
        soundRef.current?.playBump();
        if (result.outcome === "bedrock") {
          setStatusBanner(
            "Perimeter wall is bedrock — try bending an interior crimson or brass wall.",
          );
          announce("Perimeter wall is bedrock");
        } else {
          setStatusBanner("Vault landmark cannot be crushed.");
          announce("Vault landmark cannot be crushed");
        }
        return false;
      }
      if (result.outcome === "unchanged") return false;

      const didStartRun = runStatusRef.current === "ready";
      startRunIfReady(false);
      if (reason === "imperative") {
        setSliderDrags((count) => count + 1);
      } else if (!didWarpInDragRef.current) {
        didWarpInDragRef.current = true;
        setSliderDrags((count) => count + 1);
      }

      worldRef.current = result.world;
      const name = WALL_MATERIALS[hit.material].name.toLowerCase();
      const timerNote = didStartRun
        ? ` Timer started, 60 seconds to collect ${RELICS.length} relics.`
        : "";

      if (result.outcome === "collapsed") {
        soundRef.current?.playCollapse();
        triggerShake();
        setWallsCrushed((count) => count + 1);
        const message = `Collapsed ${name} wall — passage opened!`;
        setStatusBanner(message);
        announce(`${message}${timerNote}`);
        if (reason !== "imperative") spentColumnRef.current = columnIndex;
      } else if (result.outcome === "restored") {
        soundRef.current?.playReset();
        const message = `Restored ${name} wall.`;
        setStatusBanner(message);
        announce(`${message}${timerNote}`);
      } else {
        const height = nextRange[1] - nextRange[0];
        soundRef.current?.playWarp(height / 100);
        setStatusBanner(
          `Bending ${name} (${height}% height) — squish further to collapse.`,
        );
        if (didStartRun) {
          announce(
            `Timer started. 60 seconds to collect ${RELICS.length} relics.`,
          );
        }
      }
      renderFrame(result.world, {
        skipIndex: columnIndex,
        isSkippedHeld: result.outcome === "collapsed",
        syncHudNow: true,
      });
      return true;
    },
    [renderFrame, startRunIfReady, triggerShake],
  );

  const onColumnCommit = React.useCallback(() => {
    spentColumnRef.current = null;
    didWarpInDragRef.current = false;
    renderFrame(worldRef.current, { syncHudNow: true });
  }, [renderFrame]);

  function move(
    forward: number,
    strafe: number,
    turn: number,
    options: { isStep?: boolean } = {},
  ) {
    if (runStatusRef.current === "won" || runStatusRef.current === "lost") {
      return;
    }

    if (
      runStatusRef.current === "running" &&
      runStartAtRef.current !== null &&
      performance.now() - runStartAtRef.current >= RUN_DURATION_MS
    ) {
      runStatusRef.current = "lost";
      setRunStatus("lost");
      setElapsedMs(RUN_DURATION_MS);
      setRemainingMs(0);
      soundRef.current?.playTimeout();
      const found = worldRef.current.collectedRelics.length;
      const message = `Time up! Collected ${found} of ${RELICS.length} relics.`;
      setStatusBanner(message);
      announce(message);
      return;
    }

    let next =
      turn !== 0 ? turnPlayer(worldRef.current, turn) : worldRef.current;
    let message: string | null = null;
    const wasReady = runStatusRef.current === "ready";
    let didStartNow = false;

    if (turn !== 0) {
      startRunIfReady(true);
      didStartNow = wasReady;
    }

    if (forward !== 0 || strafe !== 0) {
      const result = movePlayer(next, forward, strafe);
      next = result.world;
      if (result.moved || result.bumped) {
        startRunIfReady(
          !didStartNow && !result.pickedRelic && !result.escapedNow,
        );
      }
      if (result.moved) {
        soundRef.current?.playStep();
      } else if (options.isStep && result.bumped) {
        soundRef.current?.playBump();
      }
      if (result.escapedNow) {
        const rawElapsed =
          runStartAtRef.current !== null
            ? performance.now() - runStartAtRef.current
            : 0;
        if (rawElapsed >= RUN_DURATION_MS) {
          runStatusRef.current = "lost";
          setRunStatus("lost");
          setElapsedMs(RUN_DURATION_MS);
          setRemainingMs(0);
          soundRef.current?.playTimeout();
          const found = worldRef.current.collectedRelics.length;
          message = `Time up! Collected ${found} of ${RELICS.length} relics.`;
        } else {
          runStatusRef.current = "won";
          setRunStatus("won");
          setElapsedMs(rawElapsed);
          setRemainingMs(Math.max(0, RUN_DURATION_MS - rawElapsed));
          soundRef.current?.playVictory();
          message = `Run complete! All ${RELICS.length} relics recovered in ${formatRunSeconds(rawElapsed)}.`;
        }
      } else if (result.pickedRelic) {
        soundRef.current?.playRelic();
        message = describeMove(result);
      }
      if (message) {
        setStatusBanner(message);
        announce(message);
      }
    }
    worldRef.current = next;
    renderFrame(next, { syncHudNow: options.isStep || message !== null });
  }

  function onSettle() {
    renderFrame(worldRef.current, { syncHudNow: true });
  }

  function onResetWalls() {
    if (runStatusRef.current === "won" || runStatusRef.current === "lost") {
      return;
    }
    const restored = resetAllWarps(worldRef.current);
    worldRef.current = restored;
    soundRef.current?.playReset();
    setStatusBanner("All bent and collapsed walls snapped back to solid.");
    announce("All walls reset to solid");
    renderFrame(restored, { syncHudNow: true });
  }

  function onPlayAgain() {
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
    const fresh = createInitialWorld();
    worldRef.current = fresh;
    spentColumnRef.current = null;
    didWarpInDragRef.current = false;
    runStatusRef.current = "ready";
    runStartAtRef.current = null;
    warnedLowTimeRef.current = false;
    setRunStatus("ready");
    setRemainingMs(RUN_DURATION_MS);
    setElapsedMs(0);
    setSliderDrags(0);
    setWallsCrushed(0);
    setIsShaking(false);
    setStatusBanner("Fresh labyrinth loaded.");
    announce("Fresh labyrinth loaded.");
    renderFrame(fresh, { syncHudNow: true });
  }

  function onAnnounceView() {
    const frameColumns = frameColumnsRef.current;
    const center = frameColumns[Math.floor(frameColumns.length / 2)];
    const objective = nearestObjective(worldRef.current);
    const ahead = center
      ? `Facing ${center.materialName} at ${center.perpDist.toFixed(1)} meters, ${center.top - center.bottom} percent height${center.isWarped ? ", warped" : ""}.`
      : "Open corridor ahead.";
    const summary = `${ahead} Nearest target: ${objective.label}, ${objective.distance.toFixed(1)} meters ${objective.relativeDirection}. ${formatRunSeconds(remainingMs)} remaining.`;
    setStatusBanner(summary);
    announce(summary);
  }

  function onColumnsChange(next: ResolutionColumns) {
    setColumns(next);
    columnsRef.current = next;
    spentColumnRef.current = null;
    renderFrame(worldRef.current, { syncHudNow: true, columnCount: next });
    announce(`Resolution set to ${next} vertical sliders`);
  }

  function onMutedChange(next: boolean) {
    setIsMuted(next);
    soundRef.current?.setMuted(next);
    announce(next ? "Muted" : "Sound on");
  }

  React.useEffect(() => {
    if (runStatus !== "running") return;
    const intervalId = window.setInterval(() => {
      if (
        runStatusRef.current !== "running" ||
        runStartAtRef.current === null
      ) {
        return;
      }
      const nextElapsed = Math.min(
        RUN_DURATION_MS,
        performance.now() - runStartAtRef.current,
      );
      const nextRemaining = Math.max(0, RUN_DURATION_MS - nextElapsed);
      setElapsedMs(nextElapsed);
      setRemainingMs(nextRemaining);

      if (
        !warnedLowTimeRef.current &&
        nextRemaining > 0 &&
        nextRemaining <= LOW_TIME_WARNING_MS
      ) {
        warnedLowTimeRef.current = true;
        announce("10 seconds remaining.");
      }

      if (nextRemaining <= 0) {
        runStatusRef.current = "lost";
        setRunStatus("lost");
        soundRef.current?.playTimeout();
        const found = worldRef.current.collectedRelics.length;
        const message = `Time up! Collected ${found} of ${RELICS.length} relics.`;
        setStatusBanner(message);
        announce(message);
      }
    }, 100);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [runStatus]);

  React.useEffect(() => {
    prepareAnnouncements(document);
    const sound = createSoundEngine();
    soundRef.current = sound;
    const unregister = registerSlider3DWebMcp();
    renderFrame(worldRef.current, { syncHudNow: true });

    return () => {
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
        shakeTimerRef.current = null;
      }
      unregister();
      sound.destroy();
      soundRef.current = null;
    };
  }, [renderFrame]);

  const isRunEnded = runStatus === "won" || runStatus === "lost";
  const resultSummary: RunSummary | null = isRunEnded
    ? {
        outcome: runStatus,
        elapsedMs,
        relics: world.collectedRelics.length,
        totalRelics: RELICS.length,
        wallsCrushed,
        sliderDrags,
      }
    : null;

  return {
    columns,
    isMuted,
    world,
    relics,
    telemetry,
    statusBanner,
    runStatus,
    remainingMs,
    isRunEnded,
    resultSummary,
    isShaking,
    paintRef,
    frameColumnsRef,
    onColumnWarp,
    onColumnCommit,
    move,
    onSettle,
    onResetWalls,
    onPlayAgain,
    onAnnounceView,
    onColumnsChange,
    onMutedChange,
  };
}
