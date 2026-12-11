import type { Metadata } from "next";

import { GridSnake } from "@/components/grid-snake/grid-snake";

export const metadata: Metadata = {
  title: "Grid Snake",
  description:
    "Snake swims through a spreadsheet. Every cell it covers turns into a glowing character, so the body reads as a heat map.",
};

export default function GridSnakePage() {
  return <GridSnake />;
}
