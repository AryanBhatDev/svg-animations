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
  Children,
  type ForwardedRef,
  type ReactNode,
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

type Keyframes = Record<string, number[]>;

/**
 * What each preset animates. "Shape" presets always act on the individual
 * shapes; transform presets move the layer's group (whole icon) or each
 * shape (parts). Every preset ends where it starts: the icon at rest.
 */
const PRESETS: Record<Preset, { shape?: true; keyframes: Keyframes }> = {
  draw: { shape: true, keyframes: { pathLength: [0, 1], opacity: [0, 1] } },
  fade: { shape: true, keyframes: { opacity: [0, 1] } },
  rotate: { keyframes: { rotate: [0, 360] } },
  pop: { keyframes: { scale: [0, 1] } },
  pulse: { keyframes: { scale: [1, 1.15, 1] } },
  bounce: { keyframes: { y: [0, -4, 0, -1.5, 0] } },
  float: { keyframes: { y: [0, -2, 0] } },
  shake: { keyframes: { x: [0, -1.5, 1.5, -1.5, 1.5, 0] } },
  wiggle: { keyframes: { rotate: [0, -12, 10, -6, 4, 0] } },
};

/**
 * The keyframes and transition Motion should play for a preset. A spring can
 * only travel between two values, so a preset that goes out and back (pulse,
 * shake, wiggle...) plays on a spring as a kick: it starts at rest with just
 * the velocity that carries it to the preset's first peak, and the spring's
 * bounce decides how much it swings back and forth before settling.
 */
function motionFor(
  keyframes: Keyframes,
  transition: LayerTransition,
  timing: Transition,
): [Keyframes, Transition] {
  if (transition.type === "tween") {
    return [keyframes, { type: "tween", duration: transition.duration, ease: transition.ease, ...timing }];
  }
  const spring: Transition = {
    type: "spring",
    bounce: transition.bounce,
    visualDuration: transition.visualDuration,
    ...timing,
  };
  const out: Keyframes = {};
  const perValue: Record<string, Transition> = {};
  for (const [key, values] of Object.entries(keyframes)) {
    if (values.length <= 2) {
      out[key] = values;
      continue;
    }
    const rest = values[0];
    out[key] = [rest, rest];
    perValue[key] = { ...spring, velocity: kickVelocity(values[1] - rest, transition) };
  }
  return [out, { ...spring, ...perValue }];
}

/** The starting velocity that makes this spring peak `distance` away from rest. */
function kickVelocity(distance: number, { bounce, visualDuration }: { bounce: number; visualDuration: number }) {
  // Motion's spring: angular frequency from visualDuration, damping ratio from bounce.
  const frequency = (2 * Math.PI) / (visualDuration * 1.2);
  const damping = Math.min(1, Math.max(1 - bounce, 0.05));
  const ringing = Math.sqrt(1 - damping * damping);
  // How far a unit kick travels before turning back (1 / e when critically damped).
  const reach = ringing === 0 ? 1 / Math.E : Math.exp((-damping / ringing) * Math.atan(ringing / damping));
  return (distance * frequency) / reach;
}

/** Whether a layer moves its own group(s) rather than the shapes themselves. */
function isTransform(layer: AnimationLayer) {
  return !(PRESETS[layer.preset] ?? PRESETS.draw).shape;
}

/**
 * Wraps the icon's shapes in one group per layer, so each layer's transforms
 * live on their own element and stacked layers compose. A transform layer
 * targeting parts also wraps every shape in a group of its own; the shapes
 * themselves only ever draw or fade.
 */
export function LayerGroups({ layers, children }: { layers: AnimationLayer[]; children: ReactNode }) {
  const parts = Children.map(children, (shape) =>
    layers.reduceRight<ReactNode>(
      (inner, layer, index) =>
        layer.target === "parts" && isTransform(layer) ? (
          <g data-part={index} style={PIVOT}>
            {inner}
          </g>
        ) : (
          inner
        ),
      shape,
    ),
  );
  return layers.reduceRight<ReactNode>(
    (inner, _, index) => (
      <g data-layer={index} style={PIVOT}>
        {inner}
      </g>
    ),
    parts,
  );
}

// Groups scale and turn about their own centre. Motion leaves an SVG element's
// origin at its top-left corner, which pushes a pulse or wiggle out past the edges.
const PIVOT = { transformBox: "fill-box", transformOrigin: "center" } as const;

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

/** Whether the visitor prefers reduced motion, kept live (false on the server). */
export function usePrefersReducedMotion() {
  return useSyncExternalStore(subscribeToReducedMotion, prefersReducedMotion, () => false);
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

  const reducedMotion = usePrefersReducedMotion() && !ignoreReducedMotion;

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

    const layers = config.layers;
    const trigger = config.trigger;
    const playLayer = (layer: AnimationLayer, index: number) => {
      const preset = PRESETS[layer.preset] ?? PRESETS.draw;
      const targets: Element[] = preset.shape
        ? Array.from(parts)
        : Array.from(
            scope.current?.querySelectorAll(
              layer.target === "parts" ? `[data-part="${index}"]` : `[data-layer="${index}"]`,
            ) ?? [],
          );
      const gap = layer.target === "parts" ? layer.stagger : 0;
      return targets.map((target, i) => {
        const [keyframes, transition] = motionFor(preset.keyframes, layer.transition, {
          delay: layer.delay + i * gap,
          repeat: layer.repeat,
          repeatDelay: layer.repeatDelay,
        });
        const controls = animate(target, keyframes, transition);
        running.current.push(controls);
        return controls;
      });
    };
    const finished = (controls: AnimationPlaybackControls[]) => Promise.all(controls.map((c) => c.finished));
    const played: AnimationPlaybackControls[] = [];

    // Plays layer `from` and every "together" layer that follows it. The next
    // "after" layer waits for the one right before it to complete.
    const playFrom = (from: number) => {
      if (run.current !== thisRun) return;
      let index = from;
      let previous: AnimationPlaybackControls[];
      do {
        previous = playLayer(layers[index], index);
        played.push(...previous);
        index += 1;
      } while (index < layers.length && layers[index].start === "together");

      if (index < layers.length) {
        finished(previous).then(() => playFrom(index));
      } else if (trigger === "loop" && played.length) {
        // A loop starts over once the whole sequence has finished.
        finished(played).then(() => {
          if (run.current === thisRun) latestStart.current();
        });
      }
    };
    if (layers.length) playFrom(0);
  }, [animate, config.layers, config.trigger, reducedMotion, scope, stop]);

  useImperativeHandle(ref, () => ({ start, stop }), [start, stop]);

  useEffect(() => {
    latestStart.current = start;
  }, [start]);

  // Switching to reduced motion mid-animation jumps straight to the end.
  useEffect(() => {
    if (!reducedMotion) return;
    // Layers still waiting for their turn never start.
    run.current += 1;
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
    // Presets like pulse, pop and wiggle overshoot the 24×24 box; let them draw past it.
    overflow: "visible",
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

  return { svgProps, layers: config.layers, start, stop };
}
// #endregion
