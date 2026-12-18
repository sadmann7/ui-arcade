import type { Metadata } from "next";

import { KanbanPush } from "@/components/kanban-push/kanban-push";

export const metadata: Metadata = {
  title: "Kanban Push",
  description:
    "Push cards into Done across 12 kanban puzzles. Work around blocked cards, locked columns and WIP limits to finish on par.",
};

export default function KanbanPushPage() {
  return <KanbanPush />;
}
