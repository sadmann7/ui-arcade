import { Launcher } from "@/components/launcher";
import { experiments } from "@/lib/experiments";

const leadSlugs = [
  "menu-tetris",
  "slider-3d",
  "doom-grid",
  "popup-storm",
  "grid-snake",
  "calendar-sweeper",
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
