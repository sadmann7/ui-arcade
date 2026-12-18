import type { Metadata, Viewport } from "next";

import { ComboboxAdventure } from "@/components/combobox-adventure/combobox-adventure";

export const metadata: Metadata = {
  title: "Combobox Adventure",
  description:
    "A short text adventure played entirely through a combobox. Its suggestions are the words you know, your satchel is a multi-select, and one word is never suggested.",
};

export const viewport: Viewport = {
  interactiveWidget: "resizes-content",
};

export default function ComboboxAdventurePage() {
  return <ComboboxAdventure />;
}
