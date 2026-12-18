import type { Metadata } from "next";

import { CalendarSweeper } from "@/components/calendar-sweeper/calendar-sweeper";

export const metadata: Metadata = {
  title: "Calendar Sweeper",
  description:
    "Clear your calendar in a date picker. Hidden meetings are the mines, every open day counts the busy days around it, and the board runs across months you page with the arrows.",
};

export default function CalendarSweeperPage() {
  return <CalendarSweeper />;
}
