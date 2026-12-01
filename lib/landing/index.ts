// The landing page's demo data. Every demo plays an icon's own authored
// motion through the Engine with a real IconConfig, and links into the editor
// with the same config, so a visitor who opens it gets exactly what they saw.
// (The page's content is rewritten for the new catalog in a later ticket.)
import { clampToRange, type IconConfig, type IconTuning, type Trigger } from "@/lib/config";
import type { ArtNode, IconMotion } from "@/lib/engine";
import { configToSearchParams, editorHref } from "@/lib/url-state";

/** What a landing demo needs of an icon (passed down from the server page). */
export type LandingIcon = IconTuning & { name: string; title: string; art: ArtNode[]; motion: IconMotion };

/** The icon the hero, the walkthrough and the closing install feature. */
export const LANDING_ICON = "bell";

/** One line on what each featured icon's motion does. */
export const MOTION_LINES: Record<string, string> = {
  bell: "Rings from its crown, the clapper trailing each swing.",
};

/** The editor link for an icon at a config (the query leaves out its defaults). */
export function landingEditorHref(icon: LandingIcon, config: IconConfig): string {
  return editorHref(icon.name, configToSearchParams(config, icon));
}

/** The hero's dials, tuned as the editor tunes them (clamped into the icon's ranges). */
export function heroConfig(
  icon: LandingIcon,
  { speed, intensity, loop }: { speed: number; intensity: number; loop: IconConfig["loop"] },
): IconConfig {
  return {
    ...icon.defaults,
    speed: clampToRange(speed, icon.ranges.speed),
    intensity: icon.dials.intensity ? clampToRange(intensity, icon.ranges.intensity) : icon.defaults.intensity,
    loop: icon.dials.loop ? loop : icon.defaults.loop,
  };
}

/** The triggers the walkthrough offers. */
export const WALKTHROUGH_TRIGGERS = ["hover", "click", "mount"] as const satisfies readonly Trigger[];

/** The showcase's three intensities: one authored motion, three ways it can be tuned. */
export const SHOWCASE_STEPS = [
  { title: "Softer", detail: "Intensity 0.5", intensity: 0.5 },
  { title: "As drawn", detail: "Intensity 1", intensity: 1 },
  { title: "Stronger", detail: "Intensity 1.5", intensity: 1.5 },
] as const;
