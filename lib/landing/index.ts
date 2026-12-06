// The landing page's demo data. Every demo plays an icon's own authored
// motion through the Engine with a real IconConfig, and links into the editor
// with the same config, so a visitor who opens it gets exactly what they saw.
import { clampToRange, type IconConfig, type IconTuning, type Trigger } from "@/lib/config";
import type { IconName } from "@/lib/catalog";
import type { ArtNode, IconMotion } from "@/lib/engine";
import { configToSearchParams, editorHref } from "@/lib/url-state";

/** What a landing demo needs of an icon (passed down from the server page). */
export type LandingIcon = IconTuning & { name: string; title: string; art: ArtNode[]; motion: IconMotion };

/** The icon the closing install features (and the hero and walkthrough open on). */
export const LANDING_ICON: IconName = "bell";

/** The icons the hero and the walkthrough let you pick, in order (the first is picked). */
export const PICK_ICONS = ["bell", "settings", "heart", "download", "mail", "rocket"] as const satisfies readonly IconName[];

/** The icon the motion-tuning section plays at three intensities. */
export const SHOWCASE_ICON: IconName = "heart";

/** The editor link for an icon at a config (the query leaves out its defaults). */
export function landingEditorHref(icon: LandingIcon, config: IconConfig): string {
  return editorHref(icon.name, configToSearchParams(config, icon));
}

/**
 * The hero's dials, tuned as the editor tunes them (clamped into the icon's
 * ranges). Duration left undefined (its dial untouched) is the icon's own.
 */
export function heroConfig(
  icon: LandingIcon,
  { duration, intensity, loop }: { duration?: number; intensity: number; loop: IconConfig["loop"] },
): IconConfig {
  return {
    ...icon.defaults,
    duration: duration === undefined ? icon.defaults.duration : clampToRange(duration, icon.ranges.duration),
    intensity: icon.dials.intensity ? clampToRange(intensity, icon.ranges.intensity) : icon.defaults.intensity,
    loop: icon.dials.loop ? loop : icon.defaults.loop,
  };
}

/** The triggers the walkthrough offers, the default (Mount) first. */
export const WALKTHROUGH_TRIGGERS = ["mount", "hover", "click"] as const satisfies readonly Trigger[];

/** The showcase's three intensities: one authored motion, three ways it can be tuned. */
export const SHOWCASE_STEPS = [
  { title: "Softer", detail: "Intensity 0.5", intensity: 0.5 },
  { title: "As drawn", detail: "Intensity 1", intensity: 1 },
  { title: "Stronger", detail: "Intensity 1.5", intensity: 1.5 },
] as const;

/**
 * The landing wall: a short, curated set rather than the whole library (the
 * full set lives on /icons). Neighbours differ in category and in the kind of
 * motion, so the wave and the beat read as many motions, not one repeated.
 */
export const WALL_ICONS = [
  "bell", "send", "settings", "cloud-rain", "heart", "download", "lock", "compass",
  "refresh-cw", "battery-charging", "trash", "sparkles", "search", "wifi", "rocket", "copy",
  "hourglass", "thumbs-up", "sun", "upload", "check-circle", "play", "mail", "loader",
] as const satisfies readonly IconName[];

/**
 * When each tile of a grid starts in a diagonal wave from the top-left: a
 * diagonal plays together, and the gaps between diagonals shrink as the wave
 * travels (an ease-out on the delays), so it reads as one gesture, not a
 * metronome. The last diagonal starts at `total` ms.
 */
export function waveDelays(count: number, columns: number, total: number): number[] {
  const cols = Math.max(1, Math.min(columns, count));
  const rows = Math.ceil(count / cols);
  const last = cols - 1 + rows - 1;
  return Array.from({ length: count }, (_, i) => {
    if (last === 0) return 0;
    const t = (Math.floor(i / cols) + (i % cols)) / last;
    return Math.round(total * (1 - (1 - t) ** 2));
  });
}
