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
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  type AnimationPlaybackControls,
  type SVGMotionProps,
  type Transition,
  inView,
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
  /**
   * Animate even when the user prefers reduced motion. By default the icon
   * then renders its final state and never animates.
   */
  ignoreReducedMotion?: boolean;
};

const SHAPES = "path, circle, ellipse, line, polygon, polyline, rect";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void) {
  if (typeof matchMedia === "undefined") return () => {};
  const query = matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function prefersReducedMotion() {
  return typeof matchMedia !== "undefined" && matchMedia(REDUCED_MOTION).matches;
}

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
    onTap,
    ignoreReducedMotion = false,
    ...rest
  } = props;

  const reducedMotion =
    useSyncExternalStore(subscribeToReducedMotion, prefersReducedMotion, () => false) && !ignoreReducedMotion;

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
  // Bumped on every start and stop, so a finished pass only loops if it is
  // still the current one.
  const run = useRef(0);
  // The latest `start`, for callbacks and effects that must not re-run when
  // the config changes (a mount animation plays once per mount, not per edit).
  const latestStart = useRef(() => {});

  const stop = useCallback(() => {
    run.current += 1;
    running.current.forEach((controls) => controls.stop());
    running.current = [];
  }, []);

  const start = useCallback(() => {
    stop();
    // The icon's resting state is its final state, so there is nothing to show.
    if (reducedMotion) return;
    const thisRun = run.current;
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

    if (config.trigger === "loop" && running.current.length) {
      Promise.all(running.current.map((controls) => controls.finished)).then(() => {
        if (run.current === thisRun) latestStart.current();
      });
    }
  }, [animate, config.layers, config.trigger, reducedMotion, scope, stop]);

  useImperativeHandle(ref, () => ({ start, stop }), [start, stop]);

  useEffect(() => {
    latestStart.current = start;
  }, [start]);

  // Switching to reduced motion mid-animation jumps straight to the end.
  useEffect(() => {
    if (!reducedMotion) return;
    running.current.forEach((controls) => controls.complete());
    running.current = [];
  }, [reducedMotion]);

  useEffect(() => stop, [stop]);

  const { trigger } = config;
  useEffect(() => {
    if (trigger === "mount" || trigger === "loop") {
      latestStart.current();
      return;
    }
    if (trigger !== "in-view" || !scope.current) return;
    if (typeof IntersectionObserver === "undefined") return latestStart.current();
    // Plays the first time the icon enters the viewport, then stops watching.
    return inView(scope.current, () => {
      latestStart.current();
    });
  }, [trigger, scope]);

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
    onTap: (event, info) => {
      if (config.trigger === "click") start();
      onTap?.(event, info);
    },
  };

  return { svgProps, start, stop };
}
// #endregion
