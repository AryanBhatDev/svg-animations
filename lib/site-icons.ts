// The site's own chrome icons, animated through the Engine like any icon a
// visitor exports. The shapes are copied from Lucide (the catalog is too big
// for client components; lib/site-icons.test.ts keeps the copies in sync) and
// every config is a real AnimatedIconConfig.
//
// Restraint: these play only when the visitor acts (switching the theme,
// hovering a call to action, copying), once, quickly, and they never move
// the icon outside its box.
import {
  type AnimatedIconConfig,
  type AnimationLayer,
  type Choreography,
  defaultConfig,
  defaultLayer,
} from "@/lib/config";
import type { IconNode } from "@/lib/engine";

export const SITE_ICON_NODES = {
  sun: [
    ["circle", { cx: "12", cy: "12", r: "4" }],
    ["path", { d: "M12 2v2" }],
    ["path", { d: "M12 20v2" }],
    ["path", { d: "m4.93 4.93 1.41 1.41" }],
    ["path", { d: "m17.66 17.66 1.41 1.41" }],
    ["path", { d: "M2 12h2" }],
    ["path", { d: "M20 12h2" }],
    ["path", { d: "m6.34 17.66-1.41 1.41" }],
    ["path", { d: "m19.07 4.93-1.41 1.41" }],
  ],
  moon: [
    [
      "path",
      {
        d: "M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401",
      },
    ],
  ],
  "arrow-right": [
    ["path", { d: "M5 12h14" }],
    ["path", { d: "m12 5 7 7-7 7" }],
  ],
  check: [["path", { d: "M20 6 9 17l-5-5" }]],
} satisfies Record<string, IconNode>;

export type SiteIconName = keyof typeof SITE_ICON_NODES;

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
/** A pendulum's sine in-out, as the choreographies use it between keyframes. */
const SWING: [number, number, number, number] = [0.37, 0, 0.63, 1];

function drawOn(duration: number, stagger = 0): AnimationLayer {
  return {
    ...defaultLayer,
    preset: "draw",
    target: "parts",
    stagger,
    transition: { type: "tween", duration, ease: EASE_OUT },
  };
}

function siteIconConfig(trigger: AnimatedIconConfig["trigger"], layers: AnimationLayer[]): AnimatedIconConfig {
  return { ...defaultConfig, trigger, layers };
}

/** A designed motion for a chrome icon, played once as designed. */
function siteChoreography(trigger: AnimatedIconConfig["trigger"], choreography: Choreography): AnimatedIconConfig {
  return { ...defaultConfig, trigger, layers: [], custom: { speed: 1, intensity: 1, loop: false, choreography } };
}

/**
 * The theme toggle: the icon you switch to makes one move, whole. The sun
 * turns one ray's notch (an eighth of a turn) and lands on its own static
 * frame, so nothing snaps back. The moon rocks once about its middle, like a
 * cradle, and settles. `manual`: it plays on a switch, never on page load;
 * under reduced motion the Engine leaves it at rest.
 */
export const THEME_ICON_CONFIG = {
  sun: siteChoreography("manual", {
    parts: { sun: { pivot: [12, 12], symmetry: 8 } },
    steps: [[{ part: "sun", keyframes: { turn: [0, 1 / 8] }, duration: 0.6, ease: EASE_OUT }]],
    maxIntensity: 1,
  }),
  moon: siteChoreography("manual", {
    parts: { moon: { pivot: [12, 12] } },
    steps: [
      [
        {
          part: "moon",
          keyframes: { rotate: [0, -16, 5, 0] },
          times: [0, 0.35, 0.72, 1],
          ease: [EASE_OUT, SWING, SWING],
          duration: 0.7,
        },
      ],
    ],
    maxIntensity: 1,
  }),
} satisfies Record<"sun" | "moon", AnimatedIconConfig>;

/** A call to action's arrow: shaft then head redraw while the link is hovered or focused. */
export const ARROW_ICON_CONFIG = siteIconConfig("manual", [drawOn(0.28, 0.06)]);

/** The copy button's check: draws on when the copy lands. */
export const CHECK_ICON_CONFIG = siteIconConfig("mount", [drawOn(0.3)]);
