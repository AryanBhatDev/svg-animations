"use client";
// The animation runtime. Everything between the `runtime` region markers is
// copied verbatim into every generated component (see
// scripts/generate-runtime-source.mjs), and the live playground runs the very
// same code, so the preview and the exported file cannot drift apart.
//
// Rules for the region:
// - import only from "react" and "motion/react", as named imports with
//   inline `type` modifiers (one import statement per module, above the region)
// - write it as code people will read in their own repo: it ships to them
// - after editing, run `npm run engine:runtime` (also runs before dev/build/test)
import {
  type ForwardedRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
} from "react";
import {
  type AnimationPlaybackControls,
  type SVGMotionProps,
  type Transition,
  stagger,
  useAnimate,
} from "motion/react";

// #region runtime
export type Trigger = "hover" | "click" | "loop" | "in-view" | "mount" | "manual";

export type Preset =
  | "draw"
  | "rotate"
  | "pop"
  | "bounce"
  | "shake"
  | "wiggle"
  | "float"
  | "pulse"
  | "fade";

export type LayerTransition =
  | { type: "spring"; bounce: number; visualDuration: number }
  | { type: "tween"; duration: number; ease: [number, number, number, number] };

export type AnimationLayer = {
  preset: Preset;
  /** Animate the icon as one piece, or each of its parts in turn. */
  target: "whole" | "parts";
  /** Seconds between parts when targeting parts. */
  stagger: number;
  /** Start together with the previous layer, or after it completes. */
  start: "together" | "after";
  transition: LayerTransition;
  delay: number;
  repeat: number;
  repeatDelay: number;
};

export type IconStyle = {
  size: number;
  strokeWidth: number;
  absoluteStrokeWidth: boolean;
  color: string;
};

export type AnimatedIconConfig = {
  trigger: Trigger;
  style: IconStyle;
  layers: AnimationLayer[];
};

/** Overrides merged over the component's config: `style` deep-merged, `layers` replaced. */
export type AnimatedIconConfigOverride = Partial<Omit<AnimatedIconConfig, "style">> & {
  style?: Partial<IconStyle>;
};

export type AnimatedIconHandle = {
  start: () => void;
  stop: () => void;
};

export type AnimatedIconProps = Omit<SVGMotionProps<SVGSVGElement>, "ref" | "color"> & {
  config?: AnimatedIconConfigOverride;
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
  absoluteStrokeWidth?: boolean;
};

const SHAPES = "path, circle, ellipse, line, polygon, polyline, rect";

function toMotionTransition(transition: LayerTransition): Transition {
  return transition.type === "spring"
    ? { type: "spring", bounce: transition.bounce, visualDuration: transition.visualDuration }
    : { type: "tween", duration: transition.duration, ease: transition.ease };
}

export function useAnimatedIcon(
  defaults: AnimatedIconConfig,
  props: AnimatedIconProps,
  ref: ForwardedRef<AnimatedIconHandle>,
) {
  const {
    config: override,
    size,
    color,
    strokeWidth,
    absoluteStrokeWidth,
    onHoverStart,
    ...rest
  } = props;

  const config = useMemo<AnimatedIconConfig>(
    () => ({
      ...defaults,
      ...override,
      style: { ...defaults.style, ...override?.style },
      layers: override?.layers ?? defaults.layers,
    }),
    [defaults, override],
  );

  const [scope, animate] = useAnimate<SVGSVGElement>();
  const running = useRef<AnimationPlaybackControls[]>([]);

  const stop = useCallback(() => {
    running.current.forEach((controls) => controls.stop());
    running.current = [];
  }, []);

  const start = useCallback(() => {
    stop();
    const parts = scope.current?.querySelectorAll<SVGElement>(SHAPES);
    if (!parts?.length) return;

    for (const layer of config.layers) {
      if (layer.preset !== "draw") continue;
      const gap = layer.target === "parts" ? layer.stagger : 0;
      running.current.push(
        animate(
          parts,
          { pathLength: [0, 1], opacity: [0, 1] },
          {
            ...toMotionTransition(layer.transition),
            delay: stagger(gap, { startDelay: layer.delay }),
            repeat: layer.repeat,
            repeatDelay: layer.repeatDelay,
          },
        ),
      );
    }
  }, [animate, config.layers, scope, stop]);

  useImperativeHandle(ref, () => ({ start, stop }), [start, stop]);

  const iconSize = size ?? config.style.size;
  const stroke = strokeWidth ?? config.style.strokeWidth;
  const absolute = absoluteStrokeWidth ?? config.style.absoluteStrokeWidth;

  const svgProps: SVGMotionProps<SVGSVGElement> & { ref: typeof scope } = {
    xmlns: "http://www.w3.org/2000/svg",
    width: iconSize,
    height: iconSize,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color ?? config.style.color,
    strokeWidth: absolute ? (Number(stroke) * 24) / Number(iconSize) : stroke,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    ...rest,
    ref: scope,
    onHoverStart: (event, info) => {
      if (config.trigger === "hover") start();
      onHoverStart?.(event, info);
    },
  };

  return { svgProps, start, stop };
}
// #endregion
