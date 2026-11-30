// The Engine: given an icon's shape nodes and a config, it renders the live
// Motion SVG (<AnimatedIcon>) and generates standalone component source
// (generateComponent). Both run the same runtime (./runtime.tsx).
export { AnimatedIcon, type LiveAnimatedIconProps } from "./animated-icon";
export {
  type CodeLanguage,
  componentName,
  generateComponent,
  type GenerateComponentOptions,
  type IconNode,
  INSTALL_COMMAND,
  usageSnippet,
} from "./generate";
export { usePrefersReducedMotion } from "./runtime";
export type {
  AnimatedIconConfig,
  AnimatedIconConfigOverride,
  AnimatedIconHandle,
  AnimatedIconProps,
  AnimationLayer,
  Choreography,
  ChoreographyPart,
  ChoreographyTrack,
  CubicBezier,
  CustomMotion,
  IconStyle,
  LayerTransition,
  Preset,
  Trigger,
} from "./runtime";
