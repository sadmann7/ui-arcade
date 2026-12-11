import type { Metadata } from "next";

import { PopupStorm } from "@/components/popup-storm/popup-storm";

export const metadata: Metadata = {
  title: "Popup Storm",
  description:
    "Dodge cookie banners, newsletter prompts and “Are you sure?” popups. Your ship is the focused element, every popup is a real top-layer Popover, and three hits trap you in a modal.",
};

export default function PopupStormPage() {
  return <PopupStorm />;
}
