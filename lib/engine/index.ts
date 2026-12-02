// The Engine: given an icon's art, its motion and a config, it renders the
// live Motion SVG (<AnimatedIcon>) and generates standalone component source
// (generateComponent). Both run the same runtime (./runtime.tsx).
export { AnimatedIcon, type LiveIconProps } from "./animated-icon";
export {
  type ArtNode,
  type CodeLanguage,
  componentName,
  generateComponent,
  type GenerateComponentOptions,
  INSTALL_COMMAND,
  usageSnippet,
} from "./generate";
export { usePrefersReducedMotion } from "./runtime";
export type {
  CubicBezier,
  Ease,
  Easing,
  IconConfig,
  IconHandle,
  IconMotion,
  IconProps,
  Loop,
  MotionPart,
  MotionTrack,
  Trigger,
} from "./runtime";
