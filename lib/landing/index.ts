// The landing page's demo configs. Every one is a real AnimatedIconConfig:
// the page renders it through the Engine and links it into the editor, so a
// visitor who opens a tile gets exactly what they saw (links: `editorHref`
// from lib/url-state).
import {
  type AnimatedIconConfig,
  type AnimationLayer,
  defaultConfig,
  defaultLayer,
  type Ease,
  type Preset,
  type Trigger,
} from "@/lib/config";

const EASE_OUT: Ease = [0.22, 1, 0.36, 1];
const EASE_IN_OUT: Ease = [0.65, 0, 0.35, 1];

/** A demo layer: the default layer with some fields changed. */
function demoLayer(partial: Partial<AnimationLayer>): AnimationLayer {
  return { ...defaultLayer, ...partial };
}

/** A demo config: the default style with these layers (looping unless told otherwise). */
function demoConfig(layers: AnimationLayer[], trigger: Trigger = "loop"): AnimatedIconConfig {
  return { ...defaultConfig, trigger, layers };
}

function tween(duration: number, ease: Ease = EASE_OUT) {
  return { type: "tween" as const, duration, ease };
}

// ---------------------------------------------------------------- hero

/** The icons the hero's mini-editor switches between, each with its own second move. */
export const HERO_ICONS = [
  { name: "bell-ring", label: "Bell ring", then: "wiggle" },
  { name: "heart", label: "Heart", then: "pop" },
  { name: "rocket", label: "Rocket", then: "bounce" },
  { name: "settings", label: "Settings", then: "rotate" },
] as const satisfies readonly { name: string; label: string; then: Preset }[];

export type HeroIconName = (typeof HERO_ICONS)[number]["name"];

export const HERO_ICON: HeroIconName = HERO_ICONS[0].name;

/** The values the hero's three dials start at. */
export const HERO_DIALS = { bounce: 0.6, duration: 0.5, strokeWidth: 2 };

/** A hero icon: draws on, then makes its own move on a spring the dials tune. */
export function heroConfig(name: string, { bounce, duration, strokeWidth }: typeof HERO_DIALS): AnimatedIconConfig {
  const then = HERO_ICONS.find((icon) => icon.name === name)?.then ?? "wiggle";
  return {
    trigger: "hover",
    style: { ...defaultConfig.style, strokeWidth },
    layers: [
      demoLayer({ preset: "draw", target: "parts", stagger: 0.08 }),
      demoLayer({
        preset: then,
        target: "whole",
        stagger: 0,
        start: "after",
        transition: { type: "spring", bounce, visualDuration: duration },
      }),
    ],
  };
}

// ----------------------------------------------------------- statement

export const STATEMENT_ICON = "sparkles";

/** The statement's icon: draws on part by part, then pops, once, as it scrolls into view. */
export const STATEMENT_CONFIG = demoConfig(
  [
    demoLayer({ preset: "draw", target: "parts", stagger: 0.18, transition: tween(0.9) }),
    demoLayer({
      preset: "pop",
      target: "whole",
      stagger: 0,
      start: "after",
      transition: { type: "spring", bounce: 0.55, visualDuration: 0.45 },
    }),
  ],
  "in-view",
);

// ---------------------------------------------------------------- wall

export type WallTile = { name: string; config: AnimatedIconConfig };

const WALL_TILES: [string, Partial<AnimationLayer>][] = [
  ["signature", { preset: "draw", target: "parts", stagger: 0.3, transition: tween(1.1), repeatDelay: 1.6 }],
  ["settings", { preset: "rotate", target: "whole", transition: tween(2.4, EASE_IN_OUT), repeatDelay: 0.6 }],
  ["heart", { preset: "pulse", target: "whole", transition: tween(0.7, EASE_IN_OUT), repeatDelay: 0.9 }],
  ["map-pin", { preset: "bounce", target: "whole", transition: tween(0.9), repeatDelay: 1.4 }],
  ["sparkles", { preset: "fade", target: "parts", stagger: 0.18, transition: tween(0.6), repeatDelay: 1.5 }],
  ["lock", { preset: "shake", target: "whole", transition: tween(0.5, EASE_IN_OUT), repeatDelay: 2.2 }],
  ["cloud", { preset: "float", target: "whole", transition: tween(2.2, EASE_IN_OUT), repeatDelay: 0 }],
  ["bell", { preset: "wiggle", target: "whole", transition: tween(0.8, EASE_IN_OUT), repeatDelay: 1.8 }],
  ["wifi", { preset: "draw", target: "parts", stagger: 0.15, transition: tween(0.5), repeatDelay: 1.4 }],
  ["star", { preset: "pop", target: "whole", transition: tween(0.5, EASE_OUT), repeatDelay: 2 }],
  ["refresh-cw", { preset: "rotate", target: "whole", transition: tween(1.2, EASE_IN_OUT), repeatDelay: 1.2 }],
  ["download", { preset: "bounce", target: "parts", stagger: 0.08, transition: tween(0.9), repeatDelay: 1.6 }],
  ["git-branch", { preset: "draw", target: "parts", stagger: 0.2, transition: tween(0.7), repeatDelay: 1.8 }],
  ["hand", { preset: "wiggle", target: "whole", transition: tween(1, EASE_IN_OUT), repeatDelay: 1.3 }],
  ["sun", { preset: "pulse", target: "parts", stagger: 0.06, transition: tween(0.6, EASE_IN_OUT), repeatDelay: 1.6 }],
  ["feather", { preset: "float", target: "whole", transition: tween(1.8, EASE_IN_OUT), repeatDelay: 0.4 }],
  ["zap", { preset: "shake", target: "whole", transition: tween(0.45, EASE_IN_OUT), repeatDelay: 1.9 }],
  ["orbit", { preset: "rotate", target: "parts", stagger: 0.1, transition: tween(2.6, EASE_IN_OUT), repeatDelay: 0.8 }],
  ["mail", { preset: "draw", target: "parts", stagger: 0.25, transition: tween(0.8), repeatDelay: 1.5 }],
  ["thumbs-up", { preset: "pop", target: "whole", transition: tween(0.45, EASE_OUT), repeatDelay: 2.3 }],
  ["leaf", { preset: "float", target: "parts", stagger: 0.2, transition: tween(1.6, EASE_IN_OUT), repeatDelay: 0.6 }],
  ["anchor", { preset: "wiggle", target: "whole", transition: tween(1.2, EASE_IN_OUT), repeatDelay: 1.4 }],
  ["audio-lines", { preset: "pulse", target: "parts", stagger: 0.08, transition: tween(0.5, EASE_IN_OUT), repeatDelay: 0.7 }],
  ["send", { preset: "fade", target: "whole", transition: tween(0.8), repeatDelay: 1.9 }],
  ["rocket", { preset: "bounce", target: "whole", transition: tween(0.8), repeatDelay: 1.7 }],
  ["badge-check", { preset: "draw", target: "parts", stagger: 0.2, transition: tween(0.6), repeatDelay: 1.6 }],
  ["fan", { preset: "rotate", target: "whole", transition: tween(1, EASE_IN_OUT), repeatDelay: 0.3 }],
  ["gift", { preset: "shake", target: "whole", transition: tween(0.5, EASE_IN_OUT), repeatDelay: 1.7 }],
  ["moon-star", { preset: "fade", target: "parts", stagger: 0.25, transition: tween(0.7), repeatDelay: 1.2 }],
  ["flame", { preset: "pulse", target: "whole", transition: tween(0.8, EASE_IN_OUT), repeatDelay: 0.5 }],
  ["bike", { preset: "float", target: "whole", transition: tween(1.4, EASE_IN_OUT), repeatDelay: 0.2 }],
  ["party-popper", { preset: "pop", target: "parts", stagger: 0.08, transition: tween(0.5, EASE_OUT), repeatDelay: 1.8 }],
];

/**
 * The icon wall: 32 icons, each looping its own preset forever with its own
 * pause, so the wall never moves in step.
 */
export const WALL: WallTile[] = WALL_TILES.map(([name, partial], i) => ({
  name,
  // A small offset per tile, so neighbours with similar timing don't sync.
  config: demoConfig([demoLayer({ stagger: 0, ...partial, delay: (i % 5) * 0.15, repeat: Infinity })]),
}));

/** Every preset, in the order the wall offers them, with a loop that shows it off. */
export const WALL_PRESETS: Record<Preset, Partial<AnimationLayer>> = {
  draw: { target: "parts", stagger: 0.15, transition: tween(0.8), repeatDelay: 1.2 },
  fade: { target: "parts", stagger: 0.15, transition: tween(0.6), repeatDelay: 1.2 },
  rotate: { target: "whole", transition: tween(1.2, EASE_IN_OUT), repeatDelay: 0.8 },
  pop: { target: "whole", transition: { type: "spring", bounce: 0.5, visualDuration: 0.45 }, repeatDelay: 1.2 },
  pulse: { target: "whole", transition: tween(0.7, EASE_IN_OUT), repeatDelay: 0.8 },
  bounce: { target: "whole", transition: tween(0.8), repeatDelay: 1 },
  float: { target: "whole", transition: tween(1.6, EASE_IN_OUT), repeatDelay: 0 },
  shake: { target: "whole", transition: tween(0.5, EASE_IN_OUT), repeatDelay: 1.4 },
  wiggle: { target: "whole", transition: tween(0.8, EASE_IN_OUT), repeatDelay: 1.2 },
};

/** Seconds between neighbouring diagonals when a chosen preset sweeps the wall. */
const SWEEP = 0.06;

/**
 * A tile's config: its own preset ("mix"), or the chosen preset on every
 * tile, started in a sweep from the top-left corner (the tiles on one
 * diagonal of a `columns`-wide grid start together).
 */
export function wallConfig(tile: WallTile, index: number, columns: number, preset: Preset | "mix"): AnimatedIconConfig {
  if (preset === "mix") return tile.config;
  const diagonal = Math.floor(index / columns) + (index % columns);
  const delay = Number((diagonal * SWEEP).toFixed(2));
  return demoConfig([demoLayer({ stagger: 0, ...WALL_PRESETS[preset], preset, delay, repeat: Infinity })]);
}

// ---------------------------------------------------------- walkthrough

/** The walkthrough's choices: an icon to pick, then a preset and a trigger to tune. */
export const WALKTHROUGH = {
  icons: ["bell-ring", "rocket", "heart", "sparkles", "mail", "wifi"],
  presets: ["draw", "pop", "rotate", "wiggle"],
  triggers: ["hover", "loop", "click"],
} as const satisfies { icons: readonly string[]; presets: readonly Preset[]; triggers: readonly Trigger[] };

/**
 * The walkthrough's config: one layer of the tuned preset, started by the
 * tuned trigger. Draw on hover is exactly the editor's default config.
 */
export function walkthroughConfig(preset: Preset, trigger: Trigger): AnimatedIconConfig {
  if (preset === "draw") return { ...defaultConfig, trigger };
  // The wall's loop for this preset, played once (the trigger decides when).
  return demoConfig([demoLayer({ stagger: 0, ...WALL_PRESETS[preset], repeatDelay: 0, preset })], trigger);
}

// ---------------------------------------------------------------- stack

export const STACK_ICON = "rocket";

/** The stacking showcase: draw on, then pop, then wiggle, each after the last. */
export const STACK_LAYERS: AnimationLayer[] = [
  demoLayer({ preset: "draw", target: "parts", stagger: 0.12, transition: tween(0.6) }),
  demoLayer({ preset: "pop", target: "whole", stagger: 0, start: "after", transition: { type: "spring", bounce: 0.5, visualDuration: 0.4 } }),
  demoLayer({ preset: "wiggle", target: "whole", stagger: 0, start: "after", transition: { type: "spring", bounce: 0.6, visualDuration: 0.5 } }),
];

export const STACK_STEPS = [
  { title: "Draw", detail: "All parts, tween 0.6 s" },
  { title: "Then pop", detail: "Whole icon, spring" },
  { title: "Then wiggle", detail: "Whole icon, spring" },
] as const;

/** The full stack as the editor opens it (hover, the default trigger). */
export const STACK_CONFIG = demoConfig(STACK_LAYERS, "hover");
