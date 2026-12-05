import type { Metadata } from "next";
import { getCategories, getFeaturedIcons, getIconPreviews } from "@/lib/catalog";
import type { IconSummary } from "@/lib/icon-search";
import { pageMetadata } from "@/lib/seo";
import { IconBrowser } from "./icon-browser";
import "./icons.css";

export const metadata: Metadata = pageMetadata({
  title: "Icons",
  description: "Browse every Quiver icon, preview its motion on hover and open it in the editor.",
  path: "/icons",
});

export default function IconsPage() {
  // The grid gets each icon's summary and still art only: the tiles load
  // every motion lazily from /icons/previews.json (./preview-motions.ts), so a
  // prefetch of this page stays small. The featured row references the same
  // objects, so the payload carries each icon once.
  const icons: IconSummary[] = getIconPreviews().map(({ name, title, tags, aliases, categories, art }) => ({
    name,
    title,
    tags,
    aliases,
    categories,
    art,
  }));
  const featured = getFeaturedIcons().map(({ name, title }) => ({
    icon: icons.find((icon) => icon.name === name)!,
    caption: title,
  }));
  return <IconBrowser icons={icons} categories={getCategories()} featured={featured} />;
}
