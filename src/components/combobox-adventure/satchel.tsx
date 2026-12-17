"use client";

import {
  Combobox,
  ComboboxChip,
  ComboboxChipRemove,
  ComboboxChips,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxLabel,
  ComboboxList,
  ComboboxValue,
} from "@ui-sdk/react/combobox";

import {
  carried,
  inScope,
  isTakeable,
  labelOf,
} from "@/lib/combobox-adventure/game";
import {
  type GameState,
  type ThingId,
  things,
} from "@/lib/combobox-adventure/world";

interface SatchelProps {
  state: GameState;
  onSubmit: (command: string) => void;
}

export function Satchel({ state, onSubmit }: SatchelProps) {
  const holding = carried(state);
  const reachable = inScope(state).filter(
    (id) =>
      state.locations[id] === "carried" ||
      (isTakeable(state, id) && state.known.includes(things[id].word)),
  );

  return (
    <Combobox<ThingId, true>
      multiple
      value={holding}
      onValueChange={(next) => {
        const added = next.find((id) => !holding.includes(id));
        const removed = holding.find((id) => !next.includes(id));
        if (added) onSubmit(`take ${things[added].word}`);
        else if (removed) onSubmit(`drop ${things[removed].word}`);
      }}
      itemToLabel={(id) => labelOf(state, id)}
      announcement={(change) =>
        change.type === "results"
          ? `${change.count} ${change.count === 1 ? "thing" : "things"} within reach`
          : null
      }
    >
      <div className="flex items-start gap-3">
        <ComboboxLabel className="mt-2 w-14 shrink-0 font-mono text-[11px] leading-4 tracking-[0.12em] text-[#8b96a3] uppercase">
          Satchel
        </ComboboxLabel>
        <ComboboxChips className="-my-px flex min-h-9 min-w-0 flex-1 flex-wrap items-center gap-1.5 rounded-[4px] border border-transparent px-1 focus-within:border-[#f3b955]/70">
          <ComboboxValue>
            {(value) =>
              (value.value as ThingId[]).map((id, index) => (
                <ComboboxChip
                  key={id}
                  value={id}
                  className="inline-flex h-7 items-center gap-1 rounded-[3px] border border-[#f3b955]/35 bg-[#f3b955]/10 pr-0.5 pl-2 font-mono text-[13px] text-[#f3d6a0] motion-safe:animate-[satchel-in_200ms_ease-out]"
                >
                  {value.labels[index]}
                  <ComboboxChipRemove
                    aria-label={`Put down ${value.labels[index]}`}
                    className="flex size-6 items-center justify-center rounded-[2px] text-[#c9a76a] hover:bg-[#f3b955]/15 hover:text-[#f3d6a0] focus-visible:outline-2 focus-visible:outline-[#f3b955]"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      className="size-3"
                    >
                      <path
                        d="m4 4 8 8M12 4l-8 8"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                      />
                    </svg>
                  </ComboboxChipRemove>
                </ComboboxChip>
              ))
            }
          </ComboboxValue>
          <ComboboxInput
            placeholder={holding.length ? "Pick up…" : "Empty. Pick up…"}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            className="h-7 min-w-24 flex-1 bg-transparent font-mono text-sm text-[#e9e2d2] outline-none placeholder:text-[#7d8896]"
          />
        </ComboboxChips>
      </div>
      <ComboboxContent
        side="top"
        align="start"
        sideOffset={8}
        className="z-10 flex max-h-[min(18rem,var(--available-height))] w-[min(20rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-[4px] border border-[#2a3644] bg-[#10161d] shadow-[0_-16px_48px_rgba(0,0,0,0.55)] transition-[opacity,translate] duration-150 ease-out data-ending-style:translate-y-1 data-ending-style:opacity-0 data-starting-style:translate-y-1 data-starting-style:opacity-0 motion-reduce:transition-none"
      >
        <ComboboxEmpty className="px-3 py-2.5 font-mono text-sm leading-5 text-[#a9b3bf] empty:p-0">
          Nothing here you can carry.
        </ComboboxEmpty>
        <ComboboxList className="overflow-y-auto overscroll-contain py-1">
          {reachable.map((id) => (
            <ComboboxItem
              key={id}
              value={id}
              label={labelOf(state, id)}
              className="flex min-h-11 cursor-pointer items-center gap-3 px-3 font-mono text-[15px] leading-5 text-[#e9e2d2] data-highlighted:bg-[#1b2530] sm:min-h-9"
            >
              {labelOf(state, id)}
              <span className="ml-auto text-xs text-[#8b96a3]">
                {state.locations[id] === "carried" ? "carried" : "here"}
              </span>
              <ComboboxItemIndicator className="text-[#f3b955]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="size-3.5"
                >
                  <path
                    d="m3 8.5 3.5 3.5L13 5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </ComboboxItemIndicator>
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
