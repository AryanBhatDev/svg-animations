// Custom animations: every icon's default, a fixed choreography that means
// something for that icon. Hand-made icons have one designed part by part
// (./hand-made.ts); a family rule (./families.ts) gives a whole family the
// motion of its use, resolved from each icon's own geometry; every other
// icon gets a quiet whole-icon press or tilt. No icon draws its parts on one
// after another. Client-safe: it does not load the icon catalog (a caller
// passes the icon's shapes).
import { type AnimatedIconConfig, type Choreography, type CustomMotion, defaultConfig } from "@/lib/config";
import type { IconNode } from "@/lib/engine";
import { resolveFamily } from "./families";
import { EASE, HAND_MADE } from "./hand-made";

/** The tunable values of every Custom animation, as it opens (the Engine's defaults too). */
export const CUSTOM_TUNING: Omit<CustomMotion, "choreography"> = { speed: 1, intensity: 1, loop: false };

/**
 * Whole-icon fallbacks: the icon moves as one piece about its centre, and no
 * shape is drawn, so it is whole on every frame. An icon with no motion of its
 * own takes one of them (fallbackFor picks which).
 *
 * - `press`: pressed in a little, like a button, and let go.
 * - `tilt`: tipped a few degrees one way, a little back, and settled.
 *
 * Both fit any Lucide icon at their maxIntensity (Lucide keeps every stroke
 * inside the 24×24 box with a margin; lib/custom/custom.test.ts checks each icon).
 */
export const WHOLE_ICON: Record<"press" | "tilt", Choreography> = {
  press: {
    parts: { icon: { pivot: [12, 12] } },
    steps: [
      [{ part: "icon", keyframes: { scale: [1, 0.9, 1] }, times: [0, 0.3, 1], ease: [EASE.OUT, EASE.OUT], duration: 0.5 }],
    ],
    // Shrinking about the centre only draws the strokes in.
    maxIntensity: 2,
  },
  tilt: {
    parts: { icon: { pivot: [12, 12] } },
    steps: [
      [
        {
          part: "icon",
          keyframes: { rotate: [0, -5, 2, 0] },
          times: [0, 0.35, 0.7, 1],
          ease: [EASE.OUT, EASE.SWING, EASE.SWING],
          duration: 0.6,
        },
      ],
    ],
    // A corner stroke of an icon that fills its box reaches the edge at about 6°.
    maxIntensity: 1.2,
  },
};

/** Whether the icon has a choreography designed for it alone (./hand-made.ts). */
export function isHandMade(name: string): boolean {
  return Object.hasOwn(HAND_MADE, name);
}

/**
 * Names whose icon is a flat thing you would press (a frame, a panel, a
 * screen, a card, a glyph of text or layout): its fallback is the press.
 * Everything else is an object, and its fallback is the tilt.
 */
const PRESSED = new RegExp(
  `^(${[
    "square", "circle", "rectangle", "app-window", "panel", "panels", "layout", "table", "grid", "columns", "rows",
    "align", "between", "gallery", "text", "list", "letter", "heading", "chart", "file", "files", "sticky-note",
    "notepad", "toggle", "kanban", "frame", "dock", "picture-in-picture", "scan", "focus", "stretch", "separator",
    "margin", "gap", "space", "captions", "closed-caption", "hd", "ad", "id-card", "credit-card", "receipt", "ticket",
    "qr-code", "barcode", "calculator", "keyboard", "monitor", "tablet", "smartphone", "laptop", "tv", "power", "ban",
    "octagon", "hexagon", "pentagon", "triangle", "diamond", "squircle", "badge", "clipboard", "calendar", "wallet",
    "book", "notebook", "newspaper", "presentation", "equal", "divide", "percent", "hash", "sigma", "pi", "omega",
    "radical", "variable", "braces", "brackets", "parentheses", "code", "terminal", "regex", "binary", "decimals",
    "whole-word", "baseline", "spell-check", "case", "type", "bold", "italic", "underline", "strikethrough",
    "subscript", "superscript", "pilcrow", "quote", "ampersand", "asterisk", "at-sign", "slash", "dot", "ellipsis",
    "minus", "tally", "numbers", "grip", "component", "command", "option", "delete", "server", "database",
    "hard-drive", "cpu", "microchip", "router", "toolbox",
  ].join("|")})(-|$)`,
);

/** The whole-icon fallback an icon with no motion of its own takes: a press (a flat thing) or a tilt (an object). */
export function fallbackFor(name: string): keyof typeof WHOLE_ICON {
  return PRESSED.test(name) ? "press" : "tilt";
}

/**
 * The icon's choreography: hand-made, else its family's (when a family rule
 * can read the icon's shapes), else the whole-icon press or tilt.
 */
export function choreographyFor(name: string, nodes?: IconNode): Choreography {
  if (isHandMade(name)) return HAND_MADE[name];
  const family = nodes && resolveFamily(name, nodes);
  return family ? family.choreography : WHOLE_ICON[fallbackFor(name)];
}

const configs = new Map<string, AnimatedIconConfig>();

/**
 * The icon's default config: its Custom animation, untuned, on hover. The
 * same object for the same icon, so it can be a stable prop or memo input.
 * Pass the icon's shapes: a family rule reads them (without them, an icon
 * with no hand-made choreography takes its whole-icon fallback).
 */
export function customConfig(name: string, nodes?: IconNode): AnimatedIconConfig {
  const key = nodes ? name : `${name} (no shapes)`;
  let config = configs.get(key);
  if (!config) {
    config = {
      trigger: defaultConfig.trigger,
      style: defaultConfig.style,
      layers: [],
      custom: { ...CUSTOM_TUNING, choreography: choreographyFor(name, nodes) },
    };
    configs.set(key, config);
  }
  return config;
}
