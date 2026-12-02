import type { Metadata } from "next";
import { getCategories, getFeaturedIcons, getIconPreviews } from "@/lib/catalog";
import { pageMetadata } from "@/lib/seo";
import { IconBrowser } from "./icon-browser";
import "./icons.css";

export const metadata: Metadata = pageMetadata({
  title: "Icons",
  description: "Browse every Quiver icon, preview its motion on hover and open it in the editor.",
  path: "/icons",
});

export default function IconsPage() {
  // The grid gets each icon's preview data only, and the featured row
  // references those same objects, so the payload carries each icon once.
  const icons = getIconPreviews();
  const featured = getFeaturedIcons().map(({ name, title }) => ({
    icon: icons.find((icon) => icon.name === name)!,
    caption: title,
  }));
  return <IconBrowser icons={icons} categories={getCategories()} featured={featured} />;
}
