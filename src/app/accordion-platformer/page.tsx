import type { Metadata } from "next";

import { AccordionPlatformer } from "@/components/accordion-platformer/accordion-platformer";

export const metadata: Metadata = {
  title: "Accordion Ascent",
  description:
    "Ride accordion panels, squash spikes and collect gems on a six-level climb to the flag.",
};

export default function AccordionPlatformerPage() {
  return <AccordionPlatformer />;
}
