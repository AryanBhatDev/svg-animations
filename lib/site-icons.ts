// The site's own chrome icons, animated through the Engine like any icon a
// visitor exports: each is art with its moving part, one authored motion and
// a config. (The interface-icons ticket redraws these as Quiver's own.)
//
// Restraint: these play only when the visitor acts (switching the theme,
// hovering a call to action, copying), once, quickly, and they never move
// the icon outside its box.
import { BASE_CONFIG, type IconConfig } from "@/lib/config";
import type { ArtNode, IconMotion } from "@/lib/engine";
// The runtime's own eases: quick then settling, and a pendulum's sine in-out.
import { DRAW_EASE as EASE_OUT, SWING_EASE as SWING } from "@/lib/engine/runtime-constants.generated";

export type SiteIcon = { art: ArtNode[]; motion: IconMotion; config: IconConfig };

/** The whole icon as one part. */
const part = (name: string, shapes: ArtNode[]): ArtNode[] => [["g", { "data-part": name }, shapes]];
const config = (trigger: IconConfig["trigger"]): IconConfig => ({ ...BASE_CONFIG, trigger, strokeWidth: 2 });

/**
 * The theme toggle: the icon you switch to makes one move, whole. The sun
 * turns one ray's notch (an eighth of a turn) and lands on its own static
 * frame. The moon rocks once about its middle, like a cradle, and settles.
 * `manual`: it plays on a switch, never on page load.
 */
export const SITE_ICONS = {
  sun: {
    art: part("sun", [
      ["circle", { cx: 12, cy: 12, r: 4 }],
      ["path", { d: "M12 2v2" }],
      ["path", { d: "M12 20v2" }],
      ["path", { d: "m4.93 4.93 1.41 1.41" }],
      ["path", { d: "m17.66 17.66 1.41 1.41" }],
      ["path", { d: "M2 12h2" }],
      ["path", { d: "M20 12h2" }],
      ["path", { d: "m6.34 17.66-1.41 1.41" }],
      ["path", { d: "m19.07 4.93-1.41 1.41" }],
    ]),
    motion: {
      parts: { sun: { pivot: [12, 12], symmetry: 8 } },
      steps: [[{ part: "sun", keyframes: { turn: [0, 1 / 8] }, duration: 0.6, ease: EASE_OUT }]],
      seamless: true,
    },
    config: config("manual"),
  },
  moon: {
    art: part("moon", [
      [
        "path",
        {
          d: "M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401",
        },
      ],
    ]),
    motion: {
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
      seamless: true,
    },
    config: config("manual"),
  },
  /** A call to action's arrow: it travels the way it points while the link is hovered or focused, and comes back. */
  "arrow-right": {
    art: part("arrow", [
      ["path", { d: "M5 12h14" }],
      ["path", { d: "m12 5 7 7-7 7" }],
    ]),
    motion: {
      parts: { arrow: { pivot: [12, 12] } },
      steps: [
        [
          {
            part: "arrow",
            keyframes: { x: [0, 2, 0] },
            times: [0, 0.4, 1],
            ease: [EASE_OUT, SWING],
            duration: 0.5,
          },
        ],
      ],
      seamless: true,
    },
    config: config("manual"),
  },
  /** The copy button's check: written on in one stroke when the copy lands. */
  check: {
    art: part("check", [["path", { d: "M4 12l5 5L20 6" }]]),
    motion: {
      parts: { check: {} },
      steps: [[{ part: "check", draw: true, duration: 0.3, ease: EASE_OUT }]],
      seamless: false,
    },
    config: config("mount"),
  },
} satisfies Record<string, SiteIcon>;

export type SiteIconName = keyof typeof SITE_ICONS;
