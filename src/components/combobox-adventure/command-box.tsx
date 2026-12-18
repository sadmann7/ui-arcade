"use client";

import {
  Combobox,
  ComboboxContent,
  type ComboboxController,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxTrigger,
} from "@ui-sdk/react/combobox";
import * as React from "react";

import type { GameState } from "@/lib/combobox-adventure/world";

import { suggest } from "@/lib/combobox-adventure/suggest";

import { wordStyles } from "./word-styles";

interface CommandBoxProps {
  state: GameState;
  controller: ComboboxController;
  onSubmit: (command: string) => void;
  onPick: () => void;
}

const kindNames = {
  verb: "verb",
  exit: "way",
  thing: "thing",
  name: "name",
} as const;

export function CommandBox({
  state,
  controller,
  onSubmit,
  onPick,
}: CommandBoxProps) {
  const [query, setQuery] = React.useState("");
  const [isOpen, setIsOpen] = React.useState(false);
  const highlightedRef = React.useRef<string | null>(null);
  const keepOpenRef = React.useRef(false);
  const [pickedQuery, setPickedQuery] = React.useState<string | null>(null);
  const suggestions = suggest(state, query);
  const typed = query.trim();
  const firstValue = suggestions[0]?.value;

  React.useEffect(() => {
    if (pickedQuery === null || pickedQuery !== query || !firstValue) return;
    controller.highlight(firstValue);
  }, [controller, firstValue, pickedQuery, query]);

  function send(command: string) {
    setQuery("");
    setIsOpen(false);
    onSubmit(command);
  }

  return (
    <Combobox
      controller={controller}
      value={null}
      onValueChange={(value, details) => {
        details.cancel();
        if (typeof value !== "string") return;
        const picked = suggestions.find((item) => item.value === value);
        if (!picked) return;
        if (picked.isComplete) {
          send(picked.value);
          return;
        }
        onPick();
        keepOpenRef.current = true;
        setPickedQuery(`${picked.value} `);
        setQuery(`${picked.value} `);
        setIsOpen(true);
      }}
      query={query}
      onQueryChange={(next, details) => {
        if (
          details.reason !== "input-change" &&
          details.reason !== "clear-press"
        )
          return;
        setQuery(next);
      }}
      open={isOpen}
      onOpenChange={(next, details) => {
        if (!next && keepOpenRef.current && details.reason === "item-press") {
          keepOpenRef.current = false;
          details.cancel();
          return;
        }
        keepOpenRef.current = false;
        setIsOpen(next);
      }}
      onHighlight={(value) => {
        highlightedRef.current = value;
      }}
      filter={false}
      autoHighlight
      announcement={(change) => {
        if (change.type !== "results" || change.count === 0) return null;
        return `${change.count} ${change.count === 1 ? "word" : "words"}`;
      }}
    >
      <ComboboxLabel className="sr-only">Command</ComboboxLabel>
      <div
        data-command-row=""
        className="flex h-12 items-center gap-2 rounded-[4px] border border-[#2a3644] bg-[#0b1016] pl-3 focus-within:border-[#f3b955]/70"
      >
        <span aria-hidden="true" className="font-mono text-base text-[#f3b955]">
          ›
        </span>
        <ComboboxInput
          placeholder="What will you do?"
          autoCapitalize="none"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          onClick={() => setIsOpen(true)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
            const highlighted = highlightedRef.current;
            if (
              isOpen &&
              suggestions.some((item) => item.value === highlighted)
            )
              return;
            event.preventDefault();
            if (typed) send(typed);
          }}
          className="h-full min-w-0 flex-1 bg-transparent font-mono text-base text-[#e9e2d2] outline-none placeholder:text-[#7d8896]"
        />
        <ComboboxTrigger
          aria-label="Show words"
          className="flex h-full w-11 shrink-0 items-center justify-center border-l border-[#2a3644] text-[#a9b3bf] hover:text-[#e9e2d2] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#f3b955]"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
            <path
              d="m4 10 4-4 4 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </ComboboxTrigger>
      </div>
      <ComboboxContent
        anchor="[data-command-row]"
        side="top"
        align="start"
        sideOffset={8}
        className="z-10 flex max-h-[min(22rem,var(--available-height))] w-(--anchor-width) flex-col overflow-hidden rounded-[4px] border border-[#2a3644] bg-[#10161d] shadow-[0_-16px_48px_rgba(0,0,0,0.55)] transition-[opacity,translate] duration-150 ease-out data-ending-style:translate-y-1 data-ending-style:opacity-0 data-starting-style:translate-y-1 data-starting-style:opacity-0 motion-reduce:transition-none"
      >
        <ComboboxEmpty className="px-3 py-2.5 font-mono text-sm leading-5 text-[#a9b3bf] empty:p-0">
          No word you know fits. Press Enter to try it anyway.
        </ComboboxEmpty>
        <ComboboxList className="overflow-y-auto overscroll-contain py-1">
          {suggestions.map((item) => (
            <ComboboxItem
              key={item.value}
              value={item.value}
              label={item.value}
              className="flex min-h-11 cursor-pointer items-center gap-3 px-3 font-mono text-[15px] leading-5 data-highlighted:bg-[#1b2530] sm:min-h-9"
            >
              <span>
                <span className="text-[#8b96a3]">
                  {item.value.slice(0, -item.word.length)}
                </span>
                <span className={`font-semibold ${wordStyles[item.kind]}`}>
                  {item.word}
                </span>
              </span>
              <span className="ml-auto truncate text-xs text-[#8b96a3]">
                <span className="sr-only">, </span>
                {item.detail}
                <span className="sr-only">, {kindNames[item.kind]}</span>
              </span>
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
