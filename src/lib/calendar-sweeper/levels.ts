export type LevelId = "part-time" | "full-time" | "overtime";

export interface Level {
  id: LevelId;
  label: string;
  months: number;
  meetings: number;
  hasFreeWeekends: boolean;
  summary: string;
}

const partTime: Level = {
  id: "part-time",
  label: "Part-time",
  months: 1,
  meetings: 4,
  hasFreeWeekends: false,
  summary: "One month, four meetings, a quick warm-up.",
};

export const levels: Level[] = [
  partTime,
  {
    id: "full-time",
    label: "Full-time",
    months: 3,
    meetings: 20,
    hasFreeWeekends: true,
    summary: "A quarter, twenty meetings, weekends off.",
  },
  {
    id: "overtime",
    label: "Overtime",
    months: 6,
    meetings: 26,
    hasFreeWeekends: false,
    summary: "Half a year, twenty-six meetings, and weekends are fair game.",
  },
];

export function levelOf(id: string | null | undefined): Level {
  return levels.find((level) => level.id === id) ?? partTime;
}
