import { announce } from "@ui-sdk/core";
import * as React from "react";

import type { GameState } from "@/lib/combobox-adventure/world";

import {
  createGame,
  type Cue,
  openingLines,
  plainText,
  run,
} from "@/lib/combobox-adventure/game";
import { readSave, writeSave } from "@/lib/combobox-adventure/save";

export interface Entry {
  id: number;
  command: string | null;
  lines: string[];
  learned: string[];
  cue: Cue | null;
}

interface Adventure {
  state: GameState;
  entries: Entry[];
  commands: string[];
}

function begin(): Adventure {
  const state = createGame();
  return {
    state,
    entries: [
      {
        id: 0,
        command: null,
        lines: openingLines(state),
        learned: [],
        cue: null,
      },
    ],
    commands: [],
  };
}

function advance(adventure: Adventure, command: string) {
  const { state, turn } = run(adventure.state, command);
  const entry: Entry = {
    id: adventure.entries.length,
    command: turn.command,
    lines: turn.lines,
    learned: turn.learned,
    cue: turn.cue,
  };
  return {
    adventure: {
      state,
      entries: [...adventure.entries, entry],
      commands: [...adventure.commands, command],
    },
    entry,
  };
}

export function describeEntry(entry: Entry) {
  const words = entry.learned;
  const learned =
    words.length === 0
      ? ""
      : ` New ${words.length === 1 ? "word" : "words"}: ${words.join(", ")}.`;
  return `${entry.lines.map(plainText).join(" ")}${learned}`;
}

export function useAdventure({ onCue }: { onCue: (cue: Cue) => void }) {
  const [adventure, setAdventure] = React.useState(begin);
  const adventureRef = React.useRef(adventure);

  React.useEffect(() => {
    const saved = readSave();
    if (saved.length === 0) return;
    let restored = begin();
    for (const command of saved)
      restored = advance(restored, command).adventure;
    adventureRef.current = restored;
    // localStorage is only readable after hydration, so the save loads here.
    // oxlint-disable-next-line react/set-state-in-effect
    setAdventure(restored);
  }, []);

  const submit = React.useCallback(
    (command: string) => {
      if (!command.trim()) return;
      const next = advance(adventureRef.current, command.trim());
      adventureRef.current = next.adventure;
      setAdventure(next.adventure);
      writeSave(next.adventure.commands);
      if (next.entry.cue) onCue(next.entry.cue);
      announce(describeEntry(next.entry));
    },
    [onCue],
  );

  const restart = React.useCallback(() => {
    const fresh = begin();
    adventureRef.current = fresh;
    setAdventure(fresh);
    writeSave([]);
    announce(`New game. ${fresh.entries[0]?.lines.map(plainText).join(" ")}`);
  }, []);

  return {
    state: adventure.state,
    entries: adventure.entries,
    submit,
    restart,
  };
}
