// Custom animations: every icon's default, a fixed choreography that means
// something for that icon. Hand-made icons have one designed part by part
// (see ./hand-made.ts); every other icon draws on. Client-safe: it does not
// load the icon catalog.
import { type AnimatedIconConfig, type Choreography, type CustomMotion, defaultConfig } from "@/lib/config";
import { EASE, HAND_MADE } from "./hand-made";

/** The tunable values of every Custom animation, as it opens (the Engine's defaults too). */
export const CUSTOM_TUNING: Omit<CustomMotion, "choreography"> = { speed: 1, intensity: 1, loop: false };

/**
 * The fallback: the whole icon draws on, part after part, with the default
 * draw layer's timing. Drawing has no amplitude, so intensity changes nothing.
 */
export const DRAW_ON: Choreography = {
  parts: { icon: {} },
  steps: [[{ part: "icon", draw: true, stagger: 0.08, duration: 0.5, ease: EASE.OUT }]],
  maxIntensity: 1,
};

/** Whether the icon has a choreography of its own (rather than the draw-on). */
export function isHandMade(name: string): boolean {
  return Object.hasOwn(HAND_MADE, name);
}

/** The icon's choreography: hand-made, or the draw-on. */
export function choreographyFor(name: string): Choreography {
  return isHandMade(name) ? HAND_MADE[name] : DRAW_ON;
}

const configs = new Map<string, AnimatedIconConfig>();

/**
 * The icon's default config: its Custom animation, untuned, on hover. The
 * same object for the same icon, so it can be a stable prop or memo input.
 */
export function customConfig(name: string): AnimatedIconConfig {
  let config = configs.get(name);
  if (!config) {
    config = {
      trigger: defaultConfig.trigger,
      style: defaultConfig.style,
      layers: [],
      custom: { ...CUSTOM_TUNING, choreography: choreographyFor(name) },
    };
    configs.set(name, config);
  }
  return config;
}
