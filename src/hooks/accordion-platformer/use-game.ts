import * as React from "react";

import type { Level } from "@/lib/accordion-platformer/levels";
import type { createSound } from "@/lib/accordion-platformer/sound";

import {
  HEIGHT,
  start,
  STEP,
  step,
  surfaces,
  WIDTH,
} from "@/lib/accordion-platformer/game";

interface GameOptions {
  level: Level;
  onRestart: () => void;
  sound: ReturnType<typeof createSound>;
  isMuted: boolean;
}

export function useGame({ level, onRestart, sound, isMuted }: GameOptions) {
  const stage = React.useRef<HTMLDivElement>(null);
  const player = React.useRef<HTMLDivElement>(null);
  const input = React.useRef({ held: new Set<string>(), jump: false });
  const [gems, setGems] = React.useState<number[]>([]);
  const [won, setWon] = React.useState(false);
  const [message, setMessage] = React.useState("");
  const restart = React.useEffectEvent(onRestart);
  const unlock = React.useEffectEvent(() => {
    if (!isMuted) sound.unlock();
  });

  const announce = React.useCallback((text: string) => {
    setMessage((previous) => (previous === text ? text + "\u00a0" : text));
  }, []);

  const press = React.useCallback((key: string) => {
    if (key === "jump") input.current.jump = true;
    else input.current.held.add(key);
  }, []);

  const release = React.useCallback((key: string) => {
    input.current.held.delete(key);
  }, []);

  React.useEffect(() => {
    const field = stage.current;
    const sprite = player.current;
    if (!field || !sprite) return;
    const items = [...field.querySelectorAll<HTMLElement>("[data-floor]")];
    const controls = input.current;

    function measure() {
      const scale = (field?.getBoundingClientRect().height ?? 0) / HEIGHT;
      const heights = items.map((item) => {
        const panel = item.querySelector(
          ":scope > [data-slot=accordion-panel]",
        );
        return scale && panel
          ? Math.round(panel.getBoundingClientRect().height / scale)
          : 0;
      });
      return surfaces(level, heights);
    }

    let ground = measure();
    const game = start(ground);
    const observer = new ResizeObserver(() => {
      ground = measure();
      const support = ground[game.floor];
      if (support) sprite.style.top = `${(support.y / HEIGHT) * 100}%`;
      for (const [i, item] of items.entries()) {
        if (level.floors[i]?.hasSpikes)
          item.style.setProperty("--spikes", String(ground[i]?.spikes ?? 0));
      }
    });
    observer.observe(field);
    for (const item of items) observer.observe(item);

    function resetInput() {
      controls.held.clear();
      controls.jump = false;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey
      )
        return;
      const key = event.key.toLowerCase();
      if (event.shiftKey && !/^[1-6]$/.test(key)) return;
      if (key === "escape") {
        resetInput();
        document.querySelector<HTMLAnchorElement>("[data-gallery]")?.focus();
        return;
      }
      if (key === "r") {
        if (!event.repeat) restart();
        return;
      }
      if (game.won) return;
      if (key === "s") {
        const location = level.floors[game.floor]?.name ?? "in the air";
        const route = level.floors.map((floor, i) => {
          const rise = Math.round(game.y - (ground[i]?.y ?? 0));
          return `${i + 1} ${floor.name}, ${Math.abs(rise)} ${rise >= 0 ? "up" : "down"}${ground[i]?.spikes ? ", spikes" : ""}${i > 0 && i < 4 && !game.gems.includes(i) ? ", gem" : ""}`;
        });
        announce(`Pip at ${location}. ${route.join(". ")}. Jump height 110.`);
        return;
      }
      if (/^[1-6]$/.test(key)) {
        if (!event.repeat)
          field
            ?.querySelector<HTMLButtonElement>(`[data-key="${key}"]`)
            ?.click();
        return;
      }
      const canJump = key === "arrowup" || key === "w";
      const left = key === "arrowleft" || key === "a";
      const right = key === "arrowright" || key === "d";
      if (!canJump && !left && !right) return;
      event.preventDefault();
      if (!event.repeat) press(canJump ? "jump" : key);
    }

    function onKeyUp(event: KeyboardEvent) {
      release(event.key.toLowerCase());
    }

    let frame = 0;
    let last = performance.now();
    let elapsed = 0;
    function update(now: number) {
      elapsed += Math.min(0.1, (now - last) / 1000);
      last = now;
      const { held } = controls;
      const direction =
        Number(held.has("arrowright") || held.has("d")) -
        Number(held.has("arrowleft") || held.has("a"));
      while (elapsed >= STEP && !game.won) {
        elapsed -= STEP;
        const events = step(game, { direction, jump: controls.jump }, ground);
        controls.jump = false;
        for (const event of events) {
          sound.play(event);
          const floor = level.floors[game.floor];
          switch (event) {
            case "land":
              if (floor) announce(`Landed on ${game.floor + 1} ${floor.name}.`);
              break;
            case "gem":
              setGems(game.gems);
              announce(
                `${game.gems.length} of 3 gems. ${floor?.name ?? "In the air"}.`,
              );
              break;
            case "fall":
            case "spikes":
              resetInput();
              announce(
                `${event === "fall" ? "Fell" : "Hit spikes"}. Back on ${level.floors[0].name}. Gems kept.`,
              );
              break;
            case "win":
              setWon(true);
              announce(`${level.name} complete. All three gems collected.`);
              break;
            case "missing":
              announce("Collect all three gems before reaching the flag.");
              break;
          }
        }
      }
      if (!sprite) return;
      sprite.style.left = `${(game.x / WIDTH) * 100}%`;
      sprite.style.top = `${((ground[game.floor]?.y ?? game.y) / HEIGHT) * 100}%`;
      sprite.style.setProperty("--face", String(game.facing));
      sprite.toggleAttribute(
        "data-running",
        direction !== 0 && game.floor >= 0,
      );
      sprite.toggleAttribute("data-jumping", game.floor === -1);
      if (!game.won) frame = requestAnimationFrame(update);
    }
    frame = requestAnimationFrame(update);
    document.addEventListener("keydown", unlock, true);
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("touchend", unlock, true);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", resetInput);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("keydown", unlock, true);
      document.removeEventListener("pointerdown", unlock, true);
      document.removeEventListener("touchend", unlock, true);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", resetInput);
    };
  }, [level, sound, announce, press, release]);

  return { stage, player, press, release, gems, won, message, announce };
}
