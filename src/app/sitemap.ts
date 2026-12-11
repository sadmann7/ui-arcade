import type { MetadataRoute } from "next";

import { experiments } from "@/lib/experiments";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "/",
    ...experiments.map((experiment) => `/${experiment.slug}`),
  ];
  return paths.map((path) => ({ url: `${siteUrl}${path}` }));
}
