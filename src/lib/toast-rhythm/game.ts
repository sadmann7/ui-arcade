import { LEAD, type Note, type NoteKind } from "./song";

export type Grade = "perfect" | "great" | "good" | "miss";
export type MissReason = "early" | "late" | "wrong";

export interface Judgment {
  note: Note;
  grade: Grade;
  offset: number;
  reason?: MissReason;
}

export interface Tally {
  score: number;
  combo: number;
  maxCombo: number;
  inbox: number;
  perfect: number;
  great: number;
  good: number;
  miss: number;
}

export const WINDOWS = { perfect: 0.05, great: 0.1, good: 0.16 } as const;
export const EARLY = 0.26;
export const MAX_INBOX = 8;
export const CLEAR_EVERY = 8;
const POINTS = { perfect: 300, great: 200, good: 100, miss: 0 } as const;

export function gradeOf(offset: number): Grade {
  const distance = Math.abs(offset);
  if (distance <= WINDOWS.perfect) return "perfect";
  if (distance <= WINDOWS.great) return "great";
  if (distance <= WINDOWS.good) return "good";
  return "miss";
}

export function multiplierOf(combo: number) {
  return 1 + Math.min(3, Math.floor(combo / 10)) * 0.5;
}

export function accuracyOf(tally: Tally) {
  const judged = tally.perfect + tally.great + tally.good + tally.miss;
  if (judged === 0) return 0;
  const earned = tally.perfect + tally.great * 0.7 + tally.good * 0.4;
  return Math.round((earned / judged) * 1000) / 10;
}

export function rankOf(tally: Tally, hasFailed: boolean) {
  if (hasFailed) return "F";
  const accuracy = accuracyOf(tally);
  if (accuracy >= 95 && tally.miss === 0) return "S";
  if (accuracy >= 88) return "A";
  if (accuracy >= 75) return "B";
  if (accuracy >= 60) return "C";
  return "D";
}

export function createGame(notes: readonly Note[]) {
  const ordered = [...notes].sort((a, b) => a.time - b.time);
  const byId = new Map(ordered.map((note) => [note.id, note]));
  const pending = new Set<string>();
  const resolved = new Set<string>();
  let nextSpawn = 0;
  const tally: Tally = {
    score: 0,
    combo: 0,
    maxCombo: 0,
    inbox: 0,
    perfect: 0,
    great: 0,
    good: 0,
    miss: 0,
  };

  function settle(
    note: Note,
    grade: Grade,
    offset: number,
    reason?: MissReason,
  ) {
    pending.delete(note.id);
    resolved.add(note.id);
    tally[grade] += 1;
    if (grade === "miss") {
      tally.combo = 0;
      tally.inbox = Math.min(MAX_INBOX, tally.inbox + 1);
    } else {
      tally.score += Math.round(POINTS[grade] * multiplierOf(tally.combo));
      tally.combo += 1;
      tally.maxCombo = Math.max(tally.maxCombo, tally.combo);
      if (tally.combo % CLEAR_EVERY === 0) {
        tally.inbox = Math.max(0, tally.inbox - 1);
      }
    }
    const judgment: Judgment = { note, grade, offset };
    if (reason) judgment.reason = reason;
    return judgment;
  }

  function judge(note: Note, kind: NoteKind, now: number) {
    const offset = now - note.time;
    if (note.kind !== kind) return settle(note, "miss", offset, "wrong");
    const grade = gradeOf(offset);
    if (grade !== "miss") return settle(note, grade, offset);
    return settle(note, "miss", offset, offset < 0 ? "early" : "late");
  }

  return {
    spawn(now: number) {
      const spawned: Note[] = [];
      while (nextSpawn < ordered.length) {
        const note = ordered[nextSpawn];
        if (!note || note.time - LEAD > now) break;
        nextSpawn += 1;
        pending.add(note.id);
        spawned.push(note);
      }
      return spawned;
    },
    expire(now: number) {
      const missed: Judgment[] = [];
      for (const id of pending) {
        const note = byId.get(id);
        if (note && now - note.time > WINDOWS.good) {
          missed.push(settle(note, "miss", now - note.time, "late"));
        }
      }
      return missed;
    },
    press(kind: NoteKind, now: number): Judgment | null {
      let oldest: Note | undefined;
      for (const id of pending) {
        const note = byId.get(id);
        if (!note || now - note.time > WINDOWS.good) continue;
        if (!oldest || note.time < oldest.time) oldest = note;
      }
      if (!oldest || oldest.time - now > EARLY) return null;
      return judge(oldest, kind, now);
    },
    hit(id: string, kind: NoteKind, now: number): Judgment | null {
      const note = byId.get(id);
      if (!note || !pending.has(id)) return null;
      return judge(note, kind, now);
    },
    isPending: (id: string) => pending.has(id),
    hasFailed: () => tally.inbox >= MAX_INBOX,
    isFinished: () => resolved.size === ordered.length,
    tally: (): Tally => ({ ...tally }),
  };
}

export type Game = ReturnType<typeof createGame>;
