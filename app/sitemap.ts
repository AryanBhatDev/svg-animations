import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { getAllIcons } from "@/lib/catalog";
import { SITE_URL } from "@/lib/site-url";

// Every entry's lastModified is the build that produced it: the site is
// rebuilt whenever an icon or page changes. `use cache` lets the timestamp be
// taken once at build, so the sitemap stays static under Cache Components.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  // Never revalidated: a fresh timestamp every 15 minutes would claim changes that didn't happen.
  cacheLife("max");
  const lastModified = new Date();
  return [
    { url: SITE_URL, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/icons`, lastModified, changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/docs`, lastModified, changeFrequency: "monthly", priority: 0.7 },
    ...getAllIcons().map(({ name }) => ({
      url: `${SITE_URL}/icons/${name}`,
      lastModified,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
