import type { NoteKind } from "./song";

export interface Message {
  app: string;
  title: string;
  action?: string;
}

const actions: Message[] = [
  { app: "Calendar", title: "Standup moved to 9:30", action: "Accept" },
  { app: "Mail", title: "Message archived", action: "Undo" },
  { app: "Chat", title: "Priya invited you to #launch", action: "Join" },
  { app: "Files", title: "3 files deleted", action: "Undo" },
  { app: "Calendar", title: "Design review at 2:00", action: "Accept" },
  { app: "Chat", title: "Theo: can you look at this?", action: "Reply" },
  { app: "Mail", title: "Draft discarded", action: "Undo" },
  { app: "Deploy", title: "Build failed on main", action: "Retry" },
  { app: "Files", title: "Ines shared Q3 plan", action: "Open" },
  { app: "Calendar", title: "1:1 with Mara", action: "Accept" },
  { app: "Chat", title: "Thread muted", action: "Undo" },
  { app: "Deploy", title: "Preview ready", action: "Open" },
];

const swipes: Message[] = [
  { app: "Promo", title: "Rate your experience?" },
  { app: "System", title: "Updates available" },
  { app: "Promo", title: "Your trial ends in 3 days" },
  { app: "Chat", title: "Someone reacted 👍" },
  { app: "System", title: "Storage almost full" },
  { app: "Promo", title: "50% off for 24 hours" },
  { app: "Mail", title: "Weekly digest is here" },
  { app: "System", title: "New sign-in detected" },
  { app: "Promo", title: "We miss you!" },
  { app: "Chat", title: "12 new emoji added" },
];

export function messageFor(kind: NoteKind, index: number): Message {
  const pool = kind === "action" ? actions : swipes;
  return pool[index % pool.length] ?? { app: "System", title: "Ping" };
}
