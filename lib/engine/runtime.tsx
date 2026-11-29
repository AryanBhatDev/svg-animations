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

type PresetMotion = {
  /** Draw and fade act on the shapes themselves, never on a group. */
  shape?: true;
  keyframes: Keyframes;
  /**
   * Values that finish early, as a share of the layer's duration. They always
   * ease out (a spring's bounce means nothing to them).
   */
  lead?: Record<string, number>;
};

/**
 * What each preset animates. "Shape" presets always act on the individual
 * shapes; transform presets move the layer's group (whole icon) or each
 * shape (parts). Every preset ends where it starts: the icon at rest.
 */
const PRESETS: Record<Preset, PresetMotion> = {
  draw: {
    shape: true,
    // Motion's default gap (1 - pathLength) starts the next dash exactly at the
    // stroke's far end, where the round line cap shows a dot before the line
    // gets there. A gap longer than the stroke keeps that dash off it entirely.
    keyframes: { pathLength: [0, 1], pathSpacing: [2, 2], opacity: [0, 1] },
    // Hidden at the start (a zero-length dash still shows its round cap), then
    // quickly at full strength, so the line draws on rather than fading in.
    lead: { opacity: 0.25 },
  },
  fade: { shape: true, keyframes: { opacity: [0, 1] } },
  rotate: { keyframes: { rotate: [0, 360] } },
  pop: { keyframes: { scale: [0, 1] } },
  pulse: { keyframes: { scale: [1, 1.15, 1] } },
  bounce: { keyframes: { y: [0, -4, 0, -1.5, 0] } },
  float: { keyframes: { y: [0, -2, 0] } },
  // Swings pass through rest, so each one can speed up into it (see swingEase).
  shake: { keyframes: { x: [0, -1.5, 0, 1.5, 0, -1.5, 0, 1.5, 0] } },
  wiggle: { keyframes: { rotate: [0, -12, 0, 10, 0, -6, 0, 4, 0] } },
};

type Ease = [number, number, number, number];

/**
 * The easing for each leg of a preset that goes out and back. A leg away
 * from rest eases into its peak with the layer's curve; a leg back towards
 * rest plays that curve in reverse, so it speeds up as it returns (a ball
 * falling back to the floor, a pendulum swinging through the bottom). The
 * last leg settles at rest with the layer's curve.
 */
function swingEase(values: number[], ease: Ease): Ease[] {
  const [x1, y1, x2, y2] = ease;
  const reversed: Ease = [1 - x2, 1 - y2, 1 - x1, 1 - y1];
  const rest = values[0];
  return values
    .slice(1)
    .map((value, i, legs) => (value === rest && i < legs.length - 1 ? reversed : ease));
}

/**
 * The keyframes and transition Motion should play for a preset. A spring can
 * only travel between two values, so a preset that goes out and back (pulse,
 * shake, wiggle...) plays on a spring as a kick: it starts at rest with just
 * the velocity that carries it to the preset's first peak, and the spring's
 * bounce decides how much it swings back and forth before settling.
 */
function motionFor(
  { keyframes, lead = {} }: PresetMotion,
  transition: LayerTransition,
  timing: Transition,
): [Keyframes, Transition] {
  const tween = transition.type === "tween";
  const perValue: Record<string, Transition> = {};
  for (const [key, share] of Object.entries(lead)) {
    perValue[key] = {
      type: "tween",
      duration: share * (tween ? transition.duration : transition.visualDuration),
      ease: tween ? transition.ease : "easeOut",
      ...timing,
    };
  }
  if (tween) {
    const base: Transition = { type: "tween", duration: transition.duration, ease: transition.ease, ...timing };
    for (const [key, values] of Object.entries(keyframes)) {
      if (values.length > 2) perValue[key] = { ...base, ease: swingEase(values, transition.ease) };
    }
    return [keyframes, { ...base, ...perValue }];
  }
  const spring: Transition = {
    type: "spring",
    bounce: transition.bounce,
    visualDuration: transition.visualDuration,
    ...timing,
  };
  const out: Keyframes = {};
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
    const current = () => run.current === thisRun;
    let animated = false;

    // What a layer animates: the shapes for draw and fade, otherwise its own
    // group (whole) or its group around each shape (parts).
    const targetsOf = (layer: AnimationLayer, index: number): Element[] =>
      (PRESETS[layer.preset] ?? PRESETS.draw).shape
        ? Array.from(parts)
        : Array.from(
            scope.current?.querySelectorAll(
              layer.target === "parts" ? `[data-part="${index}"]` : `[data-layer="${index}"]`,
            ) ?? [],
          );

    // Every layer starts from rest, even one that an earlier run (replayed or
    // stopped partway) left mid-animation, so a layer waiting for its turn
    // never sits frozen where it was left.
    layers.forEach((layer, index) => {
      const rest: Keyframes = {};
      for (const [key, values] of Object.entries((PRESETS[layer.preset] ?? PRESETS.draw).keyframes)) {
        rest[key] = [values[values.length - 1]];
      }
      targetsOf(layer, index).forEach((target) => animate(target, rest, { duration: 0 }));
    });

    // Plays one pass of a layer over all of its targets (staggered for parts)
    // and resolves once every target has finished it.
    const playPass = (layer: AnimationLayer, targets: Element[], delay: number) => {
      const gap = layer.target === "parts" ? layer.stagger : 0;
      const preset = PRESETS[layer.preset] ?? PRESETS.draw;
      const pass = targets.map((target, i): AnimationPlaybackControls => {
        const [keyframes, transition] = motionFor(preset, layer.transition, { delay: delay + i * gap });
        const controls = animate(target, keyframes, transition);
        running.current.push(controls);
        animated = true;
        return controls;
      });
      return Promise.all(pass.map((controls) => controls.finished)).then(() => {
        running.current = running.current.filter((controls) => !pass.includes(controls));
      });
    };

    // Repeats are played here rather than by Motion, per target: each pass of
    // the layer (every part, staggered) completes before the next one starts,
    // so no part starts over while the others are still playing.
    const playLayer = async (layer: AnimationLayer, index: number) => {
      const targets = targetsOf(layer, index);
      if (!targets.length) return;
      for (let pass = 0; pass <= layer.repeat && current(); pass += 1) {
        if (pass > 0 && layer.repeatDelay > 0) {
          // The icon holds its resting (final) state between passes.
          await new Promise((resolve) => setTimeout(resolve, layer.repeatDelay * 1000));
          if (!current()) return;
        }
        await playPass(layer, targets, pass === 0 ? layer.delay : 0);
      }
    };

    // Starts each layer in order: a "together" layer at once, with the one
    // before it; an "after" layer once the layer right before it (repeats
    // included) has completed. Resolves when every layer has completed.
    const playAll = async () => {
      const playing: Promise<void>[] = [];
      for (let index = 0; index < layers.length; index += 1) {
        if (index > 0 && layers[index].start === "after") await playing[index - 1];
        if (!current()) return;
        playing.push(playLayer(layers[index], index));
      }
      await Promise.all(playing);
    };

    playAll().then(() => {
      // A loop starts over once the whole sequence has finished (and only if
      // there was something to play, or it would start over endlessly).
      if (trigger === "loop" && animated && current()) latestStart.current();
    });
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
