// The animation config: the core domain object. Its types are defined in the
// Engine runtime (they ship inside every exported component) and re-exported
// here; this module owns the defaults (and, later, validation).
import type { AnimatedIconConfig, AnimationLayer } from "@/lib/engine";

export type {
  AnimatedIconConfig,
  AnimatedIconConfigOverride,
  AnimationLayer,
  IconStyle,
  LayerTransition,
  Preset,
  Trigger,
} from "@/lib/engine";

export const defaultLayer: AnimationLayer = {
  preset: "draw",
  target: "parts",
  stagger: 0.08,
  start: "after",
  transition: { type: "tween", duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  delay: 0,
  repeat: 0,
  repeatDelay: 0,
};

export const defaultConfig: AnimatedIconConfig = {
  trigger: "hover",
  style: { size: 24, strokeWidth: 2, absoluteStrokeWidth: false, color: "currentColor" },
  layers: [defaultLayer],
};
