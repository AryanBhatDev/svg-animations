import type { Metadata } from "next";
import { getAllIcons, getCategories, getFeaturedIcons } from "@/lib/catalog";
import { IconBrowser } from "./icon-browser";
import "./icons.css";

export const metadata: Metadata = {
  title: "Icons",
  description: "Browse every Quiver icon, preview its motion on hover and open it in the editor.",
};

export default function IconsPage() {
  const featured = getFeaturedIcons().map((icon) => ({ icon, caption: icon.title }));
  return <IconBrowser icons={getAllIcons()} categories={getCategories()} featured={featured} />;
}
