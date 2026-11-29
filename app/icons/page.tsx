import type { Metadata } from "next";
import { getAllIcons, getCategories, getIcon } from "@/lib/catalog";
import { featuredIconNames } from "@/lib/catalog/featured";
import { IconBrowser } from "./icon-browser";

export const metadata: Metadata = {
  title: "Icons",
  description:
    "Browse every Lucide icon, preview its animation on hover and open it in the editor.",
};

export default function IconsPage() {
  const icons = getAllIcons();
  const featured = featuredIconNames.map((name) => getIcon(name)!);
  return <IconBrowser icons={icons} categories={getCategories()} featured={featured} />;
}
