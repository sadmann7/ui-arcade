import { secretWord, verbWords } from "@/lib/combobox-adventure/game";
import { directions } from "@/lib/combobox-adventure/world";

import { wordStyles } from "./word-styles";

type Kind = keyof typeof wordStyles;

function kindOf(word: string): Kind {
  if ((verbWords as readonly string[]).includes(word)) return "verb";
  if ((directions as readonly string[]).includes(word)) return "exit";
  if (word === secretWord) return "name";
  return "thing";
}

interface StoryTextProps {
  text: string;
  fresh: string[];
}

export function StoryText({ text, fresh }: StoryTextProps) {
  const parts = text.split(/(\{[^}]+\})/g).filter(Boolean);
  return parts.map((part, index) => {
    const match = /^\{([^}|]+)(?:\|([^}]+))?\}$/.exec(part);
    const key = `${index}:${part}`;
    if (!match) return <span key={key}>{part}</span>;
    const shown = match[1] ?? "";
    const word = (match[2] ?? shown).toLowerCase();
    return (
      <span
        key={key}
        data-kind={kindOf(word)}
        data-fresh={fresh.includes(word) ? "" : undefined}
        className={`font-semibold ${wordStyles[kindOf(word)]} data-fresh:underline data-fresh:decoration-dotted data-fresh:underline-offset-4`}
      >
        {shown}
      </span>
    );
  });
}
