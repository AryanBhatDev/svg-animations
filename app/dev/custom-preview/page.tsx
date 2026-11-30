import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getIcon } from "@/lib/catalog";
import { catalogEntry } from "@/lib/custom/catalog";
import { HAND_MADE } from "@/lib/custom/hand-made";
import { CustomPreview, type PreviewIcon } from "./preview";

// The owner's taste check for the hand-made Custom batch. Development only:
// not linked, not in a sitemap, and a 404 in a production build (the build
// prerenders this page, and notFound() before any streaming sets the status).
export const metadata: Metadata = {
  title: "Custom preview (dev)",
  robots: { index: false, follow: false },
};

export default function CustomPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const icons: PreviewIcon[] = Object.keys(HAND_MADE).map((name) => {
    const { motion, why, parts } = catalogEntry(name)!;
    return { name, nodes: getIcon(name)!.nodes, motion, why, parts, maxIntensity: HAND_MADE[name].maxIntensity };
  });
  return <CustomPreview icons={icons} />;
}
