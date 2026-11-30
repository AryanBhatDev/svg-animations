import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAllIcons, getIcon } from "@/lib/catalog";
import { fallbackFor, WHOLE_ICON } from "@/lib/custom";
import { catalogEntry, FAMILY_RULES } from "@/lib/custom/catalog";
import { resolveFamily } from "@/lib/custom/families";
import { HAND_MADE } from "@/lib/custom/hand-made";
import { CustomPreview, type PreviewIcon, type PreviewSection } from "./preview";

// The owner's taste check for the Custom animations: the hand-made batch,
// every family rule on the icons that test it hardest (each direction, the
// framed and the badge cases), and the whole-icon fallbacks. Development
// only: not linked, not in a sitemap, and a 404 in a production build (the
// build prerenders this page, and notFound() before any streaming sets the
// status).
export const metadata: Metadata = {
  title: "Custom preview (dev)",
  robots: { index: false, follow: false },
};

/** The icons each family is shown on: its model first, then the members that check its reading of the geometry. */
const SHOWN: Record<string, string[]> = {
  "to-line": ["arrow-right-to-line", "arrow-left-to-line", "arrow-up-to-line", "arrow-down-to-line", "arrow-down-to-dot", "chevron-first", "chevron-last", "arrows-to-axis-horizontal", "chevrons-to-axis-vertical"],
  "from-line": ["arrow-up-from-line", "arrow-down-from-line", "arrow-left-from-line", "arrow-right-from-line", "arrows-up-from-line", "arrow-up-from-dot", "arrows-from-axis-vertical"],
  "external-link": ["external-link", "square-arrow-up-right-exit", "square-arrow-down-enter", "circle-arrow-up-left-exit"],
  "log-in-out": ["log-in", "log-out"],
  "framed-arrow": ["circle-arrow-right", "square-arrow-up", "square-arrow-down-left"],
  chevron: ["chevron-right", "chevron-up", "chevrons-down", "chevrons-up-down", "chevrons-down-up", "circle-chevron-left", "chevrons-left-right-ellipsis"],
  corner: ["corner-down-left", "corner-right-up", "reply", "forward"],
  "undo-redo": ["undo", "redo", "undo-2", "redo-dot"],
  maximize: ["maximize", "maximize-2", "expand", "fullscreen"],
  minimize: ["minimize", "minimize-2", "shrink"],
  arrow: ["arrow-left", "arrow-down", "arrow-up-right", "arrow-down-a-z", "arrow-left-right", "arrow-up-down", "arrow-big-right-dash", "move", "move-right", "move-diagonal"],
  gear: ["user-cog", "file-cog", "cloud-cog", "database-cog"],
  loader: ["loader", "loader-pinwheel"],
  refresh: ["refresh-ccw", "rotate-cw", "rotate-ccw", "repeat", "repeat-1", "rotate-ccw-clock"],
  "alarm-clock": ["alarm-clock-check"],
  clock: ["clock-3", "clock-check", "timer", "calendar-clock"],
  fan: ["fan"],
  bell: ["bell-ring", "bell-dot"],
  phone: ["phone", "phone-call"],
  hand: ["hand", "hand-metal"],
  tag: ["tag", "tags"],
  moon: ["moon-star"],
  search: ["zoom-in", "search-x", "file-search", "user-search"],
  check: ["circle-check-big", "square-check", "user-check", "check-check", "list-checks", "shield-check"],
  lock: ["lock", "lock-open", "file-lock", "user-lock"],
  heart: ["heart-pulse", "heart-plus"],
  star: ["sparkles", "star-half"],
  sun: ["sun-medium"],
  bookmark: ["bookmark-plus"],
  copy: ["copy", "copy-plus"],
  layers: ["layers", "layers-2"],
  trash: ["trash", "trash-leaf"],
  cart: ["shopping-cart"],
  plus: ["plus", "circle-plus", "user-plus", "calendar-plus"],
  x: ["x", "square-x", "user-x", "file-x"],
  minus: ["circle-minus", "user-minus"],
  "arrow-badge": ["file-input", "folder-output", "calendar-arrow-left", "trending-up"],
  download: ["cloud-download", "file-down", "import", "hard-drive-download"],
  upload: ["upload", "cloud-upload", "share", "folder-up"],
  mail: ["mail", "mail-open"],
  folder: ["folder", "folder-open"],
  house: ["house", "house-heart"],
  play: ["circle-play", "monitor-play"],
  pause: ["circle-pause", "square-pause"],
  radiate: ["wifi-high", "rss", "radio", "cast"],
  signal: ["signal", "signal-medium"],
  chart: ["chart-column", "chart-bar"],
  volume: ["volume-1", "volume"],
  mic: ["mic"],
  message: ["message-circle", "message-square-text"],
  land: ["volleyball", "droplets"],
  vehicle: ["truck", "bus-front"],
  plane: ["plane-takeoff", "plane-landing"],
  send: ["send", "send-horizontal", "rocket"],
  pen: ["pencil", "square-pen", "pen-line"],
  link: ["link", "link-2"],
  menu: ["menu"],
  zap: ["zap"],
};

/** Fallback icons: flat things that press, objects that tilt. */
const FALLBACKS = ["align-center-horizontal", "letter-a", "panel-left", "anchor", "apple", "cake"];

export default function CustomPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const icons: PreviewIcon[] = Object.keys(HAND_MADE).map((name) => {
    const { motion, why, parts } = catalogEntry(name)!;
    return { name, nodes: getIcon(name)!.nodes, motion, why, parts, maxIntensity: HAND_MADE[name].maxIntensity };
  });

  const members = new Map<string, string[]>();
  for (const icon of getAllIcons()) {
    if (Object.hasOwn(HAND_MADE, icon.name)) continue;
    const resolved = resolveFamily(icon.name, icon.nodes);
    if (resolved) members.set(resolved.family.id, [...(members.get(resolved.family.id) ?? []), icon.name]);
  }

  const sections: PreviewSection[] = FAMILY_RULES.map((rule) => {
    const all = members.get(rule.id) ?? [];
    const shown = (SHOWN[rule.id] ?? []).filter((name) => all.includes(name));
    const names = shown.length ? shown : all.slice(0, 2);
    return {
      id: rule.id,
      title: `${rule.id} (${all.length} icons)`,
      blurb: `${rule.motion} Pivot: ${rule.pivot}. ${rule.why}`,
      icons: names.map((name) => {
        const { nodes } = getIcon(name)!;
        const { choreography } = resolveFamily(name, nodes)!;
        return { name, nodes, motion: rule.motion, why: rule.why, parts: Object.keys(choreography.parts), maxIntensity: choreography.maxIntensity };
      }),
    };
  });

  sections.push({
    id: "fallback",
    title: "Fallbacks",
    blurb: "An icon no family takes moves as one piece: a flat thing presses, an object tilts. Nothing is drawn on.",
    icons: FALLBACKS.map((name) => {
      const kind = fallbackFor(name);
      const entry = catalogEntry(name)!;
      return {
        name,
        nodes: getIcon(name)!.nodes,
        motion: `${kind}: ${entry.fallback ? entry.motion : "(planned hand-made, plays its fallback until built)"}`,
        why: entry.why,
        parts: ["icon"],
        maxIntensity: WHOLE_ICON[kind].maxIntensity,
      };
    }),
  });

  return <CustomPreview icons={icons} sections={sections} />;
}
