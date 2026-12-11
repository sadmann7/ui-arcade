import type { Metadata } from "next";

import { PopupHell } from "@/components/popup-hell/popup-hell";

export const metadata: Metadata = {
  title: "Popup Hell",
  description:
    "Dodge cookie banners, newsletter prompts and “Are you sure?” popups. Your ship is the focused element, every popup is a real top-layer Popover, and three hits trap you in a modal.",
};

export default function PopupHellPage() {
  return <PopupHell />;
}
