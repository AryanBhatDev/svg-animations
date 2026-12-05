// The landing page's demo data. Every demo plays an icon's own authored
// motion through the Engine with a real IconConfig, and links into the editor
// with the same config, so a visitor who opens it gets exactly what they saw.
import { clampToRange, type IconConfig, type IconTuning, type Trigger } from "@/lib/config";
import type { ArtNode, IconMotion } from "@/lib/engine";
import { configToSearchParams, editorHref } from "@/lib/url-state";

/** What a landing demo needs of an icon (passed down from the server page). */
export type LandingIcon = IconTuning & { name: string; title: string; art: ArtNode[]; motion: IconMotion };

/** The icon the closing install features (and the hero and walkthrough open on). */
export const LANDING_ICON = "bell";

/** The icons the hero and the walkthrough let you pick, in order (the first is picked). */
export const PICK_ICONS = ["bell", "settings", "heart", "download", "mail", "rocket"] as const;

/** The icon the motion-tuning section plays at three intensities. */
export const SHOWCASE_ICON = "heart";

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
