// The site's own icons, drawn in the library's style (24 grid, 1.5 stroke,
// round caps and joins, currentColor).
//
// INTERFACE_ICONS are still: search fields, buttons, links (rendered by
// components/site/interface-icon.tsx). SITE_ICONS are animated through the
// Engine like any icon a visitor exports: the theme toggle's sun and moon, and
// the library's own arrow-right (the arrow link) and check (the copy button).
//
// Restraint: the sun and moon play only when the visitor switches the theme,
// once, quickly, and they never move outside their box.
import { BASE_CONFIG, type IconConfig } from "@/lib/config";
import type { ArtNode, IconMotion } from "@/lib/engine";
import { cycleDuration, type Sampled } from "@/lib/icons/frames";
import { safeOvershoot } from "@/lib/icons/outline";
import { parseArt } from "@/lib/icons/source";
import { ICON_SOURCES } from "@/lib/icons/sources.generated";
// The runtime's own eases: quick then settling, and a pendulum's sine in-out.
import { DRAW_EASE as EASE_OUT, SWING_EASE as SWING } from "@/lib/engine/runtime-constants.generated";

const path = (d: string): ArtNode => ["path", { d }];
const rect = (x: number, y: number, width: number, height: number, rx: number): ArtNode => [
  "rect",
  { x, y, width, height, rx },
];

/** The still interface icons, by name. */
export const INTERFACE_ICONS = {
  search: [["circle", { cx: 10.5, cy: 10.5, r: 6.5 }], path("m15.25 15.25 4.75 4.75")],
  "search-x": [
    ["circle", { cx: 10.5, cy: 10.5, r: 6.5 }],
    path("m15.25 15.25 4.75 4.75"),
    path("m8.5 8.5 4 4"),
    path("m12.5 8.5-4 4"),
  ],
  x: [path("M6.5 6.5l11 11"), path("M17.5 6.5l-11 11")],
  "rotate-ccw": [path("M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"), path("M4.5 4.5V9H9")],
  undo: [path("M9 14 4.5 9.5 9 5"), path("M4.5 9.5h10a5.25 5.25 0 0 1 0 10.5H11")],
  play: [path("M7.5 5.6v12.8a1 1 0 0 0 1.52.85l10.4-6.4a1 1 0 0 0 0-1.7L9.02 4.75a1 1 0 0 0-1.52.85Z")],
  pause: [rect(6.5, 5, 3.5, 14, 1), rect(14, 5, 3.5, 14, 1)],
  list: [
    path("M9.5 6.5H20"),
    path("M9.5 12H20"),
    path("M9.5 17.5H20"),
    path("M4.5 6.5h.01"),
    path("M4.5 12h.01"),
    path("M4.5 17.5h.01"),
  ],
  "layout-grid": [rect(4, 4, 6.5, 6.5, 1.5), rect(13.5, 4, 6.5, 6.5, 1.5), rect(4, 13.5, 6.5, 6.5, 1.5), rect(13.5, 13.5, 6.5, 6.5, 1.5)],
  "file-code": [
    path("M14 3H7.5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V7.5Z"),
    path("M14 3v4.5h4.5"),
    path("m10.25 12.25-2 2 2 2"),
    path("m13.75 12.25 2 2-2 2"),
  ],
  copy: [rect(8.5, 8.5, 11.5, 11.5, 2), path("M15.5 8.5V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h2.5")],
  "chevron-down": [path("m6.5 9.25 5.5 5.5 5.5-5.5")],
  "arrow-up-right": [path("M7 17 17 7"), path("M8.5 7H17v8.5")],
} satisfies Record<string, ArtNode[]>;

export type InterfaceIconName = keyof typeof INTERFACE_ICONS;

export type SiteIcon = { art: ArtNode[]; motion: IconMotion; config: IconConfig };

/** `manual`: it plays when the toggle is switched, never on page load. */
const config = { ...BASE_CONFIG, trigger: "manual" } as const satisfies Omit<IconConfig, "duration">;

/** An icon's config as the site plays it: at its own designed duration. */
const playing = (icon: Sampled, overrides: Partial<IconConfig> = {}): IconConfig => ({
  ...config,
  duration: cycleDuration(icon),
  ...overrides,
});

/** A library icon as the site plays it: its own art and motion, once, when the site calls play(). */
function fromLibrary(name: string): SiteIcon {
  const source = ICON_SOURCES.find((icon) => icon.name === name);
  if (!source) throw new Error(`No library icon named ${name}`);
  // The editor's dials and defaults stay with the library; the site plays the motion.
  const { dials, defaults, ...authored } = source.motion;
  void dials;
  const art = parseArt(source.svg);
  // As the catalog reads it (the overshoot only bounds a custom easing, which the site never sets).
  const motion = { ...authored, overshoot: safeOvershoot(authored, art) };
  return { art, motion, config: playing({ motion, art }, { ...defaults, trigger: "manual", loop: false }) };
}

/** A ray of the sun, from 6.5 to 9 units out, at an angle in degrees. */
function ray(degrees: number): ArtNode {
  const a = (degrees * Math.PI) / 180;
  const at = (r: number) => [12 + r * Math.cos(a), 12 + r * Math.sin(a)].map((v) => +v.toFixed(3)).join(" ");
  return path(`M${at(6.5)}L${at(9)}`);
}

/**
 * The theme toggle: the icon you switch to makes one move. The sun's rays
 * turn one ray's notch (an eighth of a turn) about its disc, which holds
 * still, and land where a ray was: its static frame. The moon rocks once
 * about its middle, like a cradle, and settles.
 */
export const SITE_ICONS = {
  sun: {
    art: [
      ["circle", { cx: 12, cy: 12, r: 3.75 }],
      ["g", { "data-part": "rays" }, [0, 45, 90, 135, 180, 225, 270, 315].map(ray)],
    ],
    motion: {
      parts: { rays: { pivot: [12, 12], symmetry: 8 } },
      steps: [[{ part: "rays", keyframes: { turn: [0, 1 / 8] }, duration: 0.6, ease: EASE_OUT }]],
      seamless: true,
    },
    config: { ...config, duration: 0.6 },
  },
  moon: {
    art: [
      [
        "g",
        { "data-part": "moon" },
        // A crescent: the outer rim of a disc with a smaller disc cut from its upper right.
        [path("M11.88 4A8.5 8.5 0 1 0 20.44 13.52A6.5 6.5 0 0 1 11.88 4Z")],
      ],
    ],
    motion: {
      parts: { moon: { pivot: [12, 12.5] } },
      steps: [
        [
          {
            part: "moon",
            keyframes: { rotate: [0, -14, 5, 0] },
            times: [0, 0.35, 0.72, 1],
            ease: [EASE_OUT, SWING, SWING],
            duration: 0.7,
          },
        ],
      ],
      seamless: true,
    },
    config: { ...config, duration: 0.7 },
  },
  /** The arrow link's arrow: it travels the way it points when the link is hovered or focused. */
  "arrow-right": fromLibrary("arrow-right"),
  /** The copy button's check: written as the copy lands. */
  check: fromLibrary("check"),
} satisfies Record<string, SiteIcon>;

export type SiteIconName = keyof typeof SITE_ICONS;
