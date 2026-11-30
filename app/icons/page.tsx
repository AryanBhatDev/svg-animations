import type { Metadata } from "next";
import { getAllIcons, getCategories, getIcon } from "@/lib/catalog";
import { featuredIcons } from "@/lib/catalog/featured";
import { IconBrowser } from "./icon-browser";
import "./icons.css";

export const metadata: Metadata = {
  title: "Icons",
  description:
    "Browse every Lucide icon, preview its designed motion on hover and open it in the editor.",
};

export default function IconsPage() {
  const icons = getAllIcons();
  const featured = featuredIcons.map(({ name, caption }) => ({ icon: getIcon(name)!, caption }));
  return <IconBrowser icons={icons} categories={getCategories()} featured={featured} />;
}
