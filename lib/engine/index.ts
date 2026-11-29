// The Engine: given an icon's shape nodes and a config, it renders the live
// Motion SVG (<AnimatedIcon>) and generates standalone component source
// (generateComponent). Both run the same runtime (./runtime.tsx).
export { AnimatedIcon, type LiveAnimatedIconProps } from "./animated-icon";
export { componentName, generateComponent, type GenerateComponentOptions, type IconNode } from "./generate";
export type {
  AnimatedIconConfig,
  AnimatedIconConfigOverride,
  AnimatedIconHandle,
  AnimatedIconProps,
  AnimationLayer,
  IconStyle,
  LayerTransition,
  Preset,
  Trigger,
} from "./runtime";
