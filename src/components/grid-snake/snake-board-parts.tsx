"use client";

import { createParts } from "@ui-sdk/react/primitive";

import { snakeBoard } from "./snake-board";

const {
  Root: SnakeBoardRoot,
  Row: SnakeBoardRow,
  Cell: SnakeBoardCell,
} = createParts(snakeBoard, {
  root: "div",
  row: "div",
  cell: "div",
});

export { SnakeBoardCell, SnakeBoardRoot, SnakeBoardRow };
