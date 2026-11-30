import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getIcon } from "@/lib/catalog";
import type { Choreography } from "@/lib/config";
import { WHOLE_ICON } from "@/lib/custom";
import { catalogEntry } from "@/lib/custom/catalog";
import { EASE, HAND_MADE } from "@/lib/custom/hand-made";
import { CustomPreview, type PreviewIcon } from "./preview";

// The owner's taste check for the hand-made Custom batch. Development only:
// not linked, not in a sitemap, and a 404 in a production build (the build
// prerenders this page, and notFound() before any streaming sets the status).
export const metadata: Metadata = {
  title: "Custom preview (dev)",
  robots: { index: false, follow: false },
};

/**
 * The Engine's round-5 options, each on an icon that shows it (not yet
 * designed choreographies: the next batches design those).
 */
const DEMOS: { id: string; name: string; choreography: Choreography; motion: string; why: string; parts: string[] }[] = [
  {
    id: "check-from-end",
    name: "check",
    choreography: {
      parts: { check: { shapes: [0] } },
      steps: [[{ part: "check", draw: true, from: "end", duration: 0.45, ease: EASE.IN_OUT }]],
      maxIntensity: 2,
    },
    motion: "Written: the short arm, then the long one.",
    why: "Lucide's path starts at the long arm's tip; drawn from the end it draws the way a hand does.",
    parts: ["check"],
  },
  {
    id: "refresh-cw-turn-and-scale",
    name: "refresh-cw",
    choreography: {
      parts: { arrows: { pivot: [12, 12], symmetry: 2 } },
      steps: [
        [
          {
            part: "arrows",
            keyframes: { turn: [0, 0.1, 0.4, 0.5], scale: [1, 0.86, 0.86, 1] },
            times: [0, 0.25, 0.75, 1],
            ease: [EASE.IN_OUT, [0, 0, 1, 1], EASE.OUT],
            duration: 0.7,
          },
        ],
      ],
      maxIntensity: 2,
    },
    motion: "Half a turn clockwise, shrinking a little while it turns.",
    why: "Two-fold symmetric, so half a turn is the static frame; the shrink keeps the arrowheads in the box.",
    parts: ["arrows"],
  },
  {
    id: "rocket-press",
    name: "rocket",
    choreography: WHOLE_ICON.press,
    motion: "The whole-icon press fallback.",
    why: "No shape is drawn: the icon is whole on every frame.",
    parts: ["icon"],
  },
  {
    id: "rocket-tilt",
    name: "rocket",
    choreography: WHOLE_ICON.tilt,
    motion: "The whole-icon tilt fallback.",
    why: "No shape is drawn: the icon is whole on every frame.",
    parts: ["icon"],
  },
];

export default function CustomPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const icons: PreviewIcon[] = Object.keys(HAND_MADE).map((name) => {
    const { motion, why, parts } = catalogEntry(name)!;
    return { name, nodes: getIcon(name)!.nodes, motion, why, parts, maxIntensity: HAND_MADE[name].maxIntensity };
  });
  const demos: PreviewIcon[] = DEMOS.map((demo) => ({
    ...demo,
    nodes: getIcon(demo.name)!.nodes,
    maxIntensity: demo.choreography.maxIntensity,
  }));
  return <CustomPreview icons={icons} demos={demos} />;
}
