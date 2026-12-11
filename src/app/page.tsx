import { Launcher } from "@/components/launcher";
import { experiments } from "@/lib/experiments";

const leadSlugs = [
  "menu-tetris",
  "slider-3d",
  "doom-grid",
  "popover-hell",
  "grid-snake",
];

const shelf = [
  ...leadSlugs.flatMap((slug) =>
    experiments.filter((experiment) => experiment.slug === slug),
  ),
  ...experiments.filter((experiment) => !leadSlugs.includes(experiment.slug)),
];

export default function HomePage() {
  return <Launcher experiments={shelf} />;
}
