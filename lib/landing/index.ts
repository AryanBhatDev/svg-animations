// The landing page's demo configs. Every one is a real AnimatedIconConfig:
// the page renders it through the Engine and links it into the editor, so a
// visitor who opens a tile gets exactly what they saw.
import { type AnimatedIconConfig, type AnimationLayer, defaultConfig, defaultLayer } from "@/lib/config";
import { configToSearchParams } from "@/lib/url-state";

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
const EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];

function layer(partial: Partial<AnimationLayer>): AnimationLayer {
  return { ...defaultLayer, ...partial };
}

function config(layers: AnimationLayer[], trigger: AnimatedIconConfig["trigger"] = "loop"): AnimatedIconConfig {
  return { ...defaultConfig, trigger, layers };
}

/** The editor URL that reproduces a config for an icon. */
export function editorHref(name: string, value: AnimatedIconConfig) {
  const query = configToSearchParams(value);
  return `/icons/${name}${query && `?${query}`}`;
}

// ---------------------------------------------------------------- hero

export const HERO_ICON = "bell-ring";

/** The values the hero's three dials start at. */
export const HERO_DIALS = { bounce: 0.6, duration: 0.5, strokeWidth: 2 };

/** The hero bell: draws on, then wiggles on a spring the dials tune. */
export function heroConfig({ bounce, duration, strokeWidth }: typeof HERO_DIALS): AnimatedIconConfig {
  return {
    trigger: "hover",
    style: { ...defaultConfig.style, strokeWidth },
    layers: [
      layer({ preset: "draw", target: "parts", stagger: 0.08 }),
      layer({
        preset: "wiggle",
        target: "whole",
        stagger: 0,
        start: "after",
        transition: { type: "spring", bounce, visualDuration: duration },
      }),
    ],
  };
}

// ---------------------------------------------------------------- wall

/**
 * The icon wall: 24 icons, each looping its own preset forever with its own
 * pause, so the wall never moves in step.
 */
export const WALL: { name: string; config: AnimatedIconConfig }[] = [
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
].map(([name, partial], i) => ({
  name: name as string,
  // A small offset per tile, so neighbours with similar timing don't sync.
  config: config([layer({ stagger: 0, ...(partial as Partial<AnimationLayer>), delay: (i % 5) * 0.15, repeat: Infinity })]),
}));

function tween(duration: number, ease: [number, number, number, number] = EASE_OUT) {
  return { type: "tween" as const, duration, ease };
}

// ---------------------------------------------------------------- stack

export const STACK_ICON = "rocket";

/** The stacking showcase: draw on, then pop, then wiggle, each after the last. */
export const STACK_LAYERS: AnimationLayer[] = [
  layer({ preset: "draw", target: "parts", stagger: 0.12, transition: tween(0.6) }),
  layer({ preset: "pop", target: "whole", stagger: 0, start: "after", transition: { type: "spring", bounce: 0.5, visualDuration: 0.4 } }),
  layer({ preset: "wiggle", target: "whole", stagger: 0, start: "after", transition: { type: "spring", bounce: 0.6, visualDuration: 0.5 } }),
];

export const STACK_STEPS = [
  { title: "Draw", detail: "All parts, tween 0.6 s" },
  { title: "Then pop", detail: "Whole icon, spring" },
  { title: "Then wiggle", detail: "Whole icon, spring" },
] as const;

/** The full stack as the editor opens it (hover, the default trigger). */
export const STACK_CONFIG = config(STACK_LAYERS, "hover");
