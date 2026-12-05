// The site's own icons, every one a library icon, so no concept is drawn
// twice.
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

/** A library icon's static art, as the catalog reads it. */
function libraryArt(name: string): ArtNode[] {
  const source = ICON_SOURCES.find((icon) => icon.name === name);
  if (!source) throw new Error(`No library icon named ${name}`);
  return parseArt(source.svg);
}

/** The still interface icons the site's chrome uses: each the library icon's static art. */
const INTERFACE_NAMES = [
  "search",
  "search-x",
  "x",
  "rotate-ccw",
  "undo",
  "play",
  "pause",
  "list",
  "layout-grid",
  "file-code",
  "copy",
  "chevron-down",
  "arrow-up-right",
] as const;

export const INTERFACE_ICONS = Object.fromEntries(INTERFACE_NAMES.map((name) => [name, libraryArt(name)])) as Record<
  (typeof INTERFACE_NAMES)[number],
  ArtNode[]
>;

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
  const source = ICON_SOURCES.find((icon) => icon.name === name)!;
  // The editor's dials and defaults stay with the library; the site plays the motion.
  const { dials, defaults, ...authored } = source.motion;
  void dials;
  const art = libraryArt(name);
  // As the catalog reads it (the overshoot only bounds a custom easing, which the site never sets).
  const motion = { ...authored, overshoot: safeOvershoot(authored, art) };
  return { art, motion, config: playing({ motion, art }, { ...defaults, trigger: "manual", loop: false }) };
}

/**
 * The theme toggle: the icon you switch to makes its library motion once.
 * The sun's rays turn one ray's notch about its disc, which holds still, and
 * land where a ray was; the moon rocks once like a cradle and settles.
 */
export const SITE_ICONS = {
  sun: fromLibrary("sun"),
  moon: fromLibrary("moon"),
  /** The arrow link's arrow: it travels the way it points when the link is hovered or focused. */
  "arrow-right": fromLibrary("arrow-right"),
  /** The copy button's check: written as the copy lands. */
  check: fromLibrary("check"),
} satisfies Record<string, SiteIcon>;

export type SiteIconName = keyof typeof SITE_ICONS;
