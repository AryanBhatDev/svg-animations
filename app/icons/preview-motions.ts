// The browser's hover previews load their motion lazily. The page itself sends
// each icon's summary and still art only (so a prefetch of /icons stays
// small); every icon's motion and own defaults come in one static JSON file,
// prerendered at build (./previews.json/route.ts), fetched once when the
// visitor first reaches for a tile or the page goes idle (the client side is
// ./use-preview-motion.ts; this module is shared with the route).
import type { IconPreview } from "@/lib/icon-search";

/** What a tile needs, beyond its still art, to play its preview. */
export type PreviewMotion = Pick<IconPreview, "motion" | "defaults">;
export type PreviewMotions = Record<string, PreviewMotion>;

export const PREVIEW_MOTIONS_PATH = "/icons/previews.json";

/** Every icon's motion and own defaults, keyed by name (the JSON file's body). */
export function previewMotionsFor(icons: readonly IconPreview[]): PreviewMotions {
  return Object.fromEntries(icons.map(({ name, motion, defaults }) => [name, { motion, defaults }]));
}
