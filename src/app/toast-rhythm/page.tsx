import type { Metadata } from "next";

import { ToastRhythm } from "@/components/toast-rhythm/toast-rhythm";

export const metadata: Metadata = {
  title: "Toast Rhythm",
  description:
    "A rhythm game played with toast notifications. Press each toast's button on the kick, swipe the spam away on the clap, and keep the inbox at zero.",
};

export default function ToastRhythmPage() {
  return <ToastRhythm />;
}
