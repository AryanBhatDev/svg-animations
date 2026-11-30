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

/** A cubic-bezier easing: `[x1, y1, x2, y2]`. */
export type CubicBezier = [number, number, number, number];

/** A named part of the icon: some of its shapes, moving together about one point. */
export type ChoreographyPart = {
  /** Indexes of the icon's shapes, in drawing order. Leave out for every shape. */
  shapes?: number[];
  /** The point it turns and scales about, in viewBox units (0 to 24). */
  pivot?: [number, number];
  /**
   * Its rotational symmetry about the pivot: it looks the same after
   * 1/symmetry of a turn (a gear of six teeth: 6). A turn may then end on
   * any multiple of that share, not only on a whole turn.
   */
  symmetry?: number;
};

type TrackTiming = {
  /** Which part moves. */
  part: string;
  /** Seconds, at speed 1. */
  duration: number;
  /** Seconds after its step starts, at speed 1. */
  delay?: number;
  /** One easing for every leg between keyframes, or one per leg. */
  ease?: CubicBezier | CubicBezier[];
  /** When each keyframe is reached, as a share of the duration (0 to 1). */
  times?: number[];
};

/** One part's motion within a step. */
export type ChoreographyTrack = TrackTiming &
  (
    | {
        /**
         * Keyframes per transform. Each starts and ends at rest (0, or 1 for a
         * scale). `turn` spins the part, in turns (1 is 360°): it starts at 0
         * and ends on a whole turn, or on a multiple of 1/symmetry for a part
         * with a symmetry (`[0, 1 / 6]` steps a six-toothed gear one tooth).
         * Intensity never scales it, and once done the part is put back at
         * 0°, the same frame. It combines with x, y and scale (a part can
         * shrink a little while it turns), but not with `rotate`.
         */
        keyframes: Partial<Record<"x" | "y" | "scale" | "scaleX" | "scaleY", number[]>> &
          // A turn is written as a rotation, so a track either turns or rotates.
          ({ rotate?: number[]; turn?: undefined } | { turn: number[]; rotate?: undefined });
        draw?: undefined;
      }
    | {
        /** Draws the part's shapes on, one after another `stagger` seconds apart. */
        draw: true;
        stagger?: number;
        /**
         * Where the stroke starts: its first point (the default), or its last,
         * drawn back to the first (the shapes too, last first), for a path
         * written against the way a hand draws it. The static frame is the same.
         */
        from?: "start" | "end";
        keyframes?: undefined;
      }
  );

/**
 * A fixed animation designed for one icon: named parts move about their
 * pivots through keyframes, in ordered steps. A step's tracks play together;
 * the next step starts once they have all finished.
 */
export type Choreography = {
  parts: Record<string, ChoreographyPart>;
  steps: ChoreographyTrack[][];
  /** The most intensity can scale amplitudes before a part would leave the 24×24 box. */
  maxIntensity: number;
};

/** An icon's Custom animation: its choreography, and the few things you may tune. */
export type CustomMotion = {
  /** 1 plays as designed; 2 twice as fast. */
  speed: number;
  /** 1 moves as designed; 0.5 half as far. Capped at the choreography's maxIntensity. */
  intensity: number;
  /** Play again after a short rest, until stopped. */
  loop: boolean;
  choreography: Choreography;
};

export type AnimatedIconConfig = {
  trigger: Trigger;
  style: IconStyle;
  /** Empty when the icon plays its Custom animation instead. */
  layers: AnimationLayer[];
  /** When set, the icon plays this choreography and ignores `layers`. */
  custom?: CustomMotion;
};

/**
 * Overrides merged over the component's config: `style` and `custom` merged
 * key by key, `layers` replaced. `custom: null` turns the Custom animation
 * off, so `layers` play instead.
 */
export type AnimatedIconConfigOverride = Partial<Omit<AnimatedIconConfig, "style" | "custom">> & {
  style?: Partial<IconStyle>;
  custom?: Partial<CustomMotion> | null;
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

// Marks the stand-ins a path of several subpaths draws with (see strokeOf).
const PIECE = "data-stroke-piece";

// (A part's pivot guide is a rect, but not one of the icon's shapes; nor is a stroke piece.)
const SHAPES = `path:not([${PIECE}]), circle, ellipse, line, polygon, polyline, rect:not([data-pivot])`;

type Keyframes = Record<string, number[]>;

type PresetMotion = {
  /** Draw and fade act on the shapes themselves, never on a group. */
  shape?: true;
  /**
   * The icon starts hidden (empty, invisible or at scale 0), so playing it
   * again from a shown icon would jump. It leaves first, the way it came in
   * played backwards (see playExit).
   */
  enters?: true;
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
    enters: true,
    // `progress` is how much of the stroke is drawn, 0 to 1. The Engine draws
    // it itself (see drawStroke), not with Motion's pathLength.
    keyframes: { progress: [0, 1], opacity: [0, 1] },
    // Hidden at the start (a zero-length dash still shows its round cap), then
    // quickly at full strength, so the line draws on rather than fading in.
    lead: { opacity: 0.25 },
  },
  fade: { shape: true, enters: true, keyframes: { opacity: [0, 1] } },
  rotate: { keyframes: { rotate: [0, 360] } },
  pop: { enters: true, keyframes: { scale: [0, 1] } },
  pulse: { keyframes: { scale: [1, 1.15, 1] } },
  bounce: { keyframes: { y: [0, -4, 0, -1.5, 0] } },
  float: { keyframes: { y: [0, -2, 0] } },
  // Swings pass through rest, so each one can speed up into it (see swingEase).
  shake: { keyframes: { x: [0, -1.5, 0, 1.5, 0, -1.5, 0, 1.5, 0] } },
  wiggle: { keyframes: { rotate: [0, -12, 0, 10, 0, -6, 0, 4, 0] } },
};

type Ease = CubicBezier;

/** An easing played backwards in time: what `ease` looks like rewound. */
function reverseEase([x1, y1, x2, y2]: Ease): Ease {
  return [1 - x2, 1 - y2, 1 - x1, 1 - y1];
}

/**
 * The easing for each leg of a preset that goes out and back. A leg away
 * from rest eases into its peak with the layer's curve; a leg back towards
 * rest plays that curve in reverse, so it speeds up as it returns (a ball
 * falling back to the floor, a pendulum swinging through the bottom). The
 * last leg settles at rest with the layer's curve.
 */
function swingEase(values: number[], ease: Ease): Ease[] {
  const reversed = reverseEase(ease);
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
    // Motion ends a spring once it is this close to rest, then sets it there.
    // Its default (0.005 for small values) would snap a pulse from 0.4% big
    // to rest in one frame; this close, the last frame already is the rest.
    restDelta: SPRING_REST,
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

/** How close to rest a spring must come before it ends (see motionFor). */
const SPRING_REST = 0.0005;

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

type Animate = ReturnType<typeof useAnimate>[1];

/**
 * How a shape's stroke is drawn. Most shapes draw themselves: `pen` is the
 * shape, with one subpath. A dash pattern starts over at every subpath,
 * though, so a path of several would draw them all at once. Such a path is
 * hidden while it draws, and two stand-ins draw it instead, one pen stroke:
 * `done` holds the subpaths already drawn, written exactly as in the shape
 * (so once all are drawn it is the shape itself, pixel for pixel), and `pen`
 * the one being drawn.
 */
type Stroke = {
  pen: SVGElement;
  done?: SVGElement;
  /** Each subpath as written in the shape, and as path data of its own. */
  subpaths?: { written: string; own: string }[];
  /** Each subpath's length. */
  lengths: number[];
};

/** The stand-ins of each shape drawing with several subpaths. */
const standIns = new WeakMap<Element, Stroke>();

/**
 * Returns a shape to exactly the static shape, however an animation left it:
 * no dash pattern (a closed shape would otherwise rest as one open dash, its
 * two round caps meeting in a bump), no opacity, no stand-ins.
 */
function settle(shape: Element) {
  const stroke = standIns.get(shape);
  stroke?.pen.remove();
  stroke?.done?.remove();
  standIns.delete(shape);
  for (const name of ["stroke-dasharray", "stroke-dashoffset"]) shape.removeAttribute(name);
  const { style } = shape as SVGElement;
  style.removeProperty("opacity");
  style.removeProperty("visibility");
  if (!style.length) shape.removeAttribute("style");
}

/** A stroke's length in its own units; 1 where the browser cannot measure it. */
function lengthOf(shape: SVGElement) {
  try {
    return (shape as SVGGeometryElement).getTotalLength?.() ?? 1;
  } catch {
    return 1;
  }
}

const NUMBER = /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/gi;

/**
 * A path's subpaths, each as written and as path data of its own, with
 * their lengths; nothing when it has just one. A relative move (`m`) is made
 * absolute, measured from where the subpaths before it leave the pen.
 */
function subpathsOf(path: SVGPathElement, probe: SVGPathElement) {
  const chunks = (path.getAttribute("d") ?? "").match(/[Mm][^Mm]*/g) ?? [];
  if (chunks.length < 2 || typeof probe.getPointAtLength !== "function") return;
  let before = "";
  return chunks.map((written) => {
    let own = written;
    if (written[0] === "m" && before) {
      probe.setAttribute("d", before);
      const pen = probe.getPointAtLength(probe.getTotalLength());
      // The move's own numbers: one point, then any implicit relative lines.
      const args = written.slice(1).match(/^[^A-DF-Za-df-z]*/)![0];
      const [dx = 0, dy = 0, ...lines] = (args.match(NUMBER) ?? []).map(Number);
      own = `M${pen.x + dx} ${pen.y + dy}${lines.length ? `l${lines.join(" ")}` : ""}${written.slice(1 + args.length)}`;
    }
    before += written;
    probe.setAttribute("d", own);
    return { written, own, length: lengthOf(probe) };
  });
}

/** How to draw this shape's stroke (see Stroke), adding stand-ins if it needs them. */
function strokeOf(shape: SVGElement): Stroke {
  const existing = standIns.get(shape);
  if (existing) return existing;
  if (shape.tagName === "path") {
    const standIn = () => {
      const copy = shape.cloneNode() as SVGElement;
      for (const name of ["style", "stroke-dasharray", "stroke-dashoffset"]) copy.removeAttribute(name);
      copy.setAttribute(PIECE, "");
      return copy;
    };
    const pen = standIn();
    shape.after(pen);
    const subpaths = subpathsOf(shape as SVGPathElement, pen as SVGPathElement);
    if (subpaths) {
      const done = standIn();
      pen.before(done);
      shape.style.visibility = "hidden";
      const stroke = { pen, done, subpaths, lengths: subpaths.map((s) => s.length) };
      standIns.set(shape, stroke);
      return stroke;
    }
    pen.remove();
  }
  return { pen: shape, lengths: [lengthOf(shape)] };
}

/** Hides or shows an element; hidden, it paints nothing at all. */
function setHidden(element: SVGElement, hidden: boolean) {
  if (hidden) element.style.visibility = "hidden";
  else element.style.removeProperty("visibility");
}

/**
 * Shows `progress` (0 to 1) of a stroke drawn from its start, subpath after
 * subpath, or (`fromEnd`) from its end back to its start, the last subpath
 * first. Nothing drawn is hidden (a zero-length dash still shows its round
 * cap); fully drawn has no dash pattern at all, so a finished stroke is
 * exactly the static one. The gap is longer than the subpath, so no second
 * dash ever reaches its far end; drawn from the end, the dash is slid along
 * (the offset) so it ends where the subpath does.
 */
function trace({ pen, done, subpaths, lengths }: Stroke, progress: number, fromEnd = false) {
  let reach = Math.min(1, Math.max(0, progress)) * lengths.reduce((sum, length) => sum + length, 0);
  // The subpaths in the order they draw; the one being drawn, and how much of it is.
  const order = lengths.map((_, i) => (fromEnd ? lengths.length - 1 - i : i));
  let step = 0;
  while (step < order.length - 1 && reach >= lengths[order[step]]) reach -= lengths[order[step++]];
  const current = order[step];
  const length = lengths[current];
  const drawn = Math.min(reach, length);
  const finished = progress >= 1 || (length > 0 && drawn >= length);
  if (done && subpaths) {
    // Drawn already: the subpaths before this one (after it, from the end).
    // Those after it are written as their own path data: as written, a
    // relative move would start from where the ones before them leave off.
    const drawnAlready = finished
      ? subpaths.map((s) => s.written)
      : fromEnd
        ? subpaths.slice(current + 1).map((s) => s.own)
        : subpaths.slice(0, current).map((s) => s.written);
    done.setAttribute("d", drawnAlready.join(""));
    setHidden(done, drawnAlready.length === 0);
    pen.setAttribute("d", subpaths[current].own);
    if (finished) return setHidden(pen, true);
  }
  if (finished) {
    pen.removeAttribute("stroke-dasharray");
    pen.removeAttribute("stroke-dashoffset");
    return setHidden(pen, false);
  }
  pen.setAttribute("stroke-dasharray", `${Math.max(0, drawn)} ${length + 1}`);
  if (fromEnd) pen.setAttribute("stroke-dashoffset", String(Math.max(0, drawn) - length));
  else pen.removeAttribute("stroke-dashoffset");
  setHidden(pen, drawn <= 0);
}

/** How an entrance leaves: as a tween over the same time, its easing rewound. */
function exitOf(transition: LayerTransition): { duration: number; ease: Ease } {
  return transition.type === "tween"
    ? { duration: transition.duration, ease: reverseEase(transition.ease) }
    : { duration: transition.visualDuration, ease: reverseEase(DRAW_EASE) };
}

/**
 * Draws a shape's stroke on, or (`off`) undraws it: the draw played
 * backwards, back to nothing, so a looping draw never wipes a shown icon.
 * `fromEnd` draws it from its last point back to its first (see trace).
 * Motion only animates a plain number and the opacity here; the dash
 * pattern is written from scratch every frame, so nothing an earlier play
 * left behind can change how the next one draws.
 */
function drawStroke(
  animate: Animate,
  shape: SVGElement,
  transition: LayerTransition,
  delay: number,
  { off = false, fromEnd = false }: { off?: boolean; fromEnd?: boolean } = {},
): AnimationPlaybackControls[] {
  const stroke = strokeOf(shape);
  const show = (progress: number) => trace(stroke, progress, fromEnd);
  const painted = stroke.done ? [stroke.done, stroke.pen] : [stroke.pen];
  const [from, to] = off ? [1, 0] : [0, 1];
  show(from);
  painted.forEach((element) => (element.style.opacity = String(from)));
  const lead = PRESETS.draw.lead!.opacity;
  if (off) {
    const { duration, ease } = exitOf(transition);
    return [
      animate(from, to, { type: "tween", duration, ease, delay, onUpdate: show, onComplete: () => show(to) }),
      animate(
        painted,
        { opacity: [from, to] },
        { type: "tween", duration: lead * duration, ease, delay: delay + (1 - lead) * duration },
      ),
    ];
  }
  const [, timing] = motionFor(PRESETS.draw, transition, { delay });
  const { opacity: fade, ...pen } = timing as Transition & { opacity: Transition };
  return [
    animate(from, to, { ...pen, onUpdate: show, onComplete: () => show(to) }),
    animate(painted, { opacity: [from, to] }, fade),
  ];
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
export function LayerGroups({
  layers,
  choreography,
  children,
}: {
  layers: AnimationLayer[];
  /** A Custom animation's parts are grouped instead of the layers. */
  choreography?: Choreography;
  children: ReactNode;
}) {
  if (choreography) return <PartGroups choreography={choreography}>{children}</PartGroups>;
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

/** The part a shape belongs to: the first part that lists it, or one that takes every shape. */
function partOf(choreography: Choreography, shape: number): string | undefined {
  const parts = Object.entries(choreography.parts);
  return (
    parts.find(([, part]) => part.shapes?.includes(shape))?.[0] ?? parts.find(([, part]) => !part.shapes)?.[0]
  );
}

/** How far a pivot guide reaches each way: past every corner of the 24×24 box from any pivot inside it. */
const GUIDE_REACH = 48;

/**
 * Wraps each shape of a part that moves in a group of its own (shapes keep
 * their drawing order). Motion turns and scales an SVG group about the
 * centre of its fill box, so each group also holds a guide that paints
 * nothing, centred on the part's pivot and larger than the icon: the centre
 * of the box is then the pivot.
 */
function PartGroups({ choreography, children }: { choreography: Choreography; children: ReactNode }) {
  const moving = new Set(choreography.steps.flat().flatMap((track) => (track.keyframes ? [track.part] : [])));
  return Children.map(children, (shape, index) => {
    const name = partOf(choreography, index);
    if (!name || !moving.has(name)) return shape;
    const [x, y] = choreography.parts[name].pivot ?? [12, 12];
    return (
      <g data-motion-part={name} style={PIVOT}>
        <rect
          data-pivot=""
          x={x - GUIDE_REACH}
          y={y - GUIDE_REACH}
          width={GUIDE_REACH * 2}
          height={GUIDE_REACH * 2}
          fill="none"
          stroke="none"
        />
        {shape}
      </g>
    );
  });
}

// Groups scale and turn about their own centre. Motion leaves an SVG element's
// origin at its top-left corner, which pushes a pulse or wiggle out past the edges.
const PIVOT = { transformBox: "fill-box", transformOrigin: "center" } as const;

// lib/custom restates the next four for the editor (this file ships on its
// own, so it cannot import them); a test keeps the two copies equal.
/** A choreography's draw-on easing when its track names none: quick, then settling. */
const DRAW_EASE: Ease = [0.22, 1, 0.36, 1];
/** A choreography's easing between keyframes when its track names none: a pendulum's sine in-out. */
const SWING_EASE: Ease = [0.37, 0, 0.63, 1];
/** A Custom animation's tuning when the config leaves it out: as designed, once. */
const CUSTOM_TUNING = { speed: 1, intensity: 1, loop: false };
/** How far a Custom animation's speed and intensity may be tuned (intensity is also capped per choreography). */
const CUSTOM_RANGES = { speed: { min: 0.25, max: 3 }, intensity: { min: 0.25, max: 2 } };
/** Every transform's value at rest: the static frame. */
const REST = { rotate: 0, x: 0, y: 0, scale: 1, scaleX: 1, scaleY: 1 };
/**
 * Seconds a looping choreography rests on the static frame between cycles,
 * at speed 1. Its cycles start and end on that frame, so the rest is a
 * hold, never a jump. A spin has no rest: it turns on at an even speed.
 */
const REST_BEAT = 0.6;

/**
 * How a spin brakes when its loop ends (the trigger or config changed): its
 * speed falls evenly to a stop, a quadratic ease-out, which starts at twice
 * its average speed, so the brake picks up at exactly the spin's speed.
 */
const BRAKE_EASE: Ease = [1 / 3, 2 / 3, 2 / 3, 1];
/** The shortest a spin brakes for, in seconds: any shorter reads as a stop. */
const BRAKE_MIN = 0.25;

/** A part spinning on: the angle after which it looks the same, and its speed in degrees a second. */
type Spin = { step: number; speed: number };

/** Whether a track only turns its part, from rest, one way. */
function spinsOnly(track: ChoreographyTrack) {
  if (!track.keyframes) return false;
  const { turn, ...others } = track.keyframes;
  return !!turn && turn.length === 2 && turn[0] === 0 && turn[1] !== 0 && Object.values(others).every((values) => values === undefined);
}

/**
 * How far a part group is turned, in degrees from -180 to 180: read from the
 * rotation Motion wrote on it (360° is 0°, so 400° reads as 40°).
 */
function angleOf(element: Element) {
  const turned = (element as SVGElement).style.transform.match(/rotate\((-?[\d.e+-]+)deg\)/);
  const degrees = turned ? Number(turned[1]) : 0;
  return ((((degrees + 180) % 360) + 360) % 360) - 180;
}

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

  const config = useMemo<AnimatedIconConfig>(() => {
    const custom = override?.custom === null ? undefined : { ...defaults.custom, ...override?.custom };
    return {
      ...defaults,
      ...override,
      style: { ...defaults.style, ...override?.style },
      layers: override?.layers ?? defaults.layers,
      custom: custom?.choreography ? { ...CUSTOM_TUNING, ...custom, choreography: custom.choreography } : undefined,
    };
  }, [defaults, override]);

  const [scope, animate] = useAnimate<SVGSVGElement>();
  const running = useRef<AnimationPlaybackControls[]>([]);
  // Bumped on every start and stop, so a finished pass only loops if it is
  // still the current one.
  const run = useRef(0);
  // The latest `start`, for callbacks and effects that must not re-run when
  // the config changes (a mount animation plays once per mount, not per edit).
  const latestStart = useRef<(options?: { resume?: boolean }) => void>(() => {});
  // The part groups of a looping spin while they turn: it never finishes a
  // cycle of its own.
  const spinning = useRef<Map<Element, Spin> | null>(null);
  // Whether a Custom play (a spin included) is under way: a new start lets it
  // play on rather than cutting it off, so no part ever jumps back to rest.
  const playing = useRef(false);

  const stop = useCallback(() => {
    run.current += 1;
    spinning.current = null;
    playing.current = false;
    running.current.forEach((controls) => controls.stop());
    running.current = [];
  }, []);

  /**
   * Plays the animation from the static frame. `resume` is a loop playing
   * its next cycle (or picking up a new config): the icon shows its static
   * frame, so whatever enters from hidden (a draw, a fade, a pop) first
   * leaves the way it came, rather than vanishing in one frame. Once the
   * config no longer loops, a resume plays nothing, and a spin brakes to rest.
   */
  const start = useCallback(
    ({ resume = false }: { resume?: boolean } = {}) => {
      const custom = config.custom;
      const loops = custom ? custom.loop || config.trigger === "loop" : config.trigger === "loop";
      // A Custom play under way plays on to its end: a re-hover, a click or
      // start() never cuts it off and sends its parts back to rest.
      if (custom && playing.current && !resume) return;
      const spun = spinning.current;
      if (resume && !loops && !spun) return;
      // Where each spinning part is turned, read before it is stopped.
      const angles = new Map<Element, number>();
      spun?.forEach((_, group) => angles.set(group, angleOf(group)));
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

      // Runs these animations to the end; resolves once they all have.
      const play = (controls: AnimationPlaybackControls[]) => {
        running.current.push(...controls);
        animated = true;
        return Promise.all(controls.map((c) => c.finished)).then(() => {
          running.current = running.current.filter((c) => !controls.includes(c));
        });
      };

      if (custom) {
        const { choreography } = custom;
        // A consumer's config prop can hold anything: keep it to what the sliders allow.
        const fit = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
        const speed = fit(custom.speed, CUSTOM_RANGES.speed.min, CUSTOM_RANGES.speed.max);
        const intensity = fit(
          custom.intensity,
          CUSTOM_RANGES.intensity.min,
          Math.min(CUSTOM_RANGES.intensity.max, choreography.maxIntensity),
        );
        const time = (seconds = 0) => seconds / speed;
        const groupsOf = (part: string) =>
          Array.from(scope.current?.querySelectorAll(`[data-motion-part="${part}"]`) ?? []);
        const shapesOf = (part: string) => {
          const { shapes } = choreography.parts[part] ?? {};
          return shapes ? shapes.map((i) => parts[i]).filter(Boolean) : Array.from(parts);
        };
        /** A part's shapes in the order a draw track draws them: from the end, the last first. */
        const drawOrder = (track: Extract<ChoreographyTrack, { draw: true }>) => {
          const shapes = shapesOf(track.part);
          return track.from === "end" ? shapes.reverse() : shapes;
        };
        // A choreography that only turns its parts, looping, turns on and on
        // at an even speed: each cycle's last frame is the next one's first.
        const spin = loops && choreography.steps.length === 1 && choreography.steps[0].every(spinsOnly);

        // Start from the static frame, wherever an earlier run was left (a
        // spin is picked up where it is turned).
        parts.forEach(settle);
        for (const part of Object.keys(choreography.parts)) {
          groupsOf(part).forEach((group) => animate(group, { ...REST, rotate: angles.get(group) ?? 0 }, { duration: 0 }));
        }

        // A spin that is not to spin on brakes: on at its own speed, slowing
        // evenly to the next angle at which it looks as it does at rest, so
        // it stops there and is put back at 0° (the same frame).
        const brake = (spun: Map<Element, Spin>) =>
          Promise.all(
            [...spun].map(([group, { step, speed: pace }]) => {
              const from = angles.get(group) ?? 0;
              const way = Math.sign(pace) || 1;
              let to = way > 0 ? Math.ceil(from / step) * step : Math.floor(from / step) * step;
              while (Math.abs(to - from) < (Math.abs(pace) * BRAKE_MIN) / 2) to += way * step;
              const duration = (2 * Math.abs(to - from)) / Math.abs(pace);
              return play([animate(group, { rotate: [from, to] }, { type: "tween", duration, ease: BRAKE_EASE })]).then(
                () => {
                  if (current()) animate(group, { rotate: 0 }, { duration: 0 });
                },
              );
            }),
          );

        const drawTransition = (track: ChoreographyTrack): LayerTransition => ({
          type: "tween",
          duration: time(track.duration),
          // A draw has one leg, so one easing.
          ease: track.ease && !Array.isArray(track.ease[0]) ? (track.ease as Ease) : DRAW_EASE,
        });
        const draws = choreography.steps
          .flat()
          .filter((track): track is Extract<ChoreographyTrack, { draw: true }> => !!track.draw);

        const playTrack = (track: ChoreographyTrack): Promise<unknown> => {
          if (track.draw) {
            const transition = drawTransition(track);
            const fromEnd = track.from === "end";
            return Promise.all(
              drawOrder(track).map((shape, i) =>
                play(
                  drawStroke(animate, shape, transition, time((track.delay ?? 0) + i * (track.stagger ?? 0)), {
                    fromEnd,
                  }),
                ).then(() => settle(shape)),
              ),
            );
          }
          // Intensity scales how far each value strays from rest, never when.
          // A track that turns plays as designed at any intensity: a turn is
          // a turn, and what moves with it (a shrink that keeps the turning
          // part inside the box) is sized to the turn, not to the slider.
          const turns = "turn" in track.keyframes;
          const amplitude = turns ? 1 : intensity;
          const keyframes: Keyframes = {};
          for (const [key, values = []] of Object.entries<number[] | undefined>(track.keyframes)) {
            if (key === "turn") {
              keyframes.rotate = values.map((turn) => turn * 360);
              continue;
            }
            const rest = REST[key as keyof typeof REST];
            keyframes[key] = values.map((value) => rest + (value - rest) * amplitude);
          }
          const transition: Transition = {
            type: "tween",
            duration: time(track.duration),
            delay: time(track.delay),
            ease: track.ease ?? SWING_EASE,
            ...(track.times && { times: track.times }),
          };
          return Promise.all(
            groupsOf(track.part).map((group) => {
              if (spin) {
                // On at the turn's average speed, linear, one whole turn per
                // repeat (360° is 0°, whatever the part's symmetry): no rest,
                // no reset, no seam.
                const turn = keyframes.rotate[keyframes.rotate.length - 1];
                const pace = turn / time(track.duration);
                spinning.current?.set(group, { step: 360 / (choreography.parts[track.part].symmetry ?? 1), speed: pace });
                const from = angles.get(group);
                return play([
                  animate(
                    group,
                    { rotate: [from ?? 0, (from ?? 0) + Math.sign(turn) * 360] },
                    {
                      ...transition,
                      duration: 360 / Math.abs(pace),
                      // Picked up mid-turn: on at once.
                      delay: from === undefined ? transition.delay : 0,
                      ease: "linear",
                      times: undefined,
                      repeat: Infinity,
                    },
                  ),
                ]);
              }
              return play([animate(group, keyframes, transition)]).then(() => {
                // A turn ends on a pose that looks as it does at rest (whole
                // turns, or a step of its symmetry): show it as 0°, the same frame.
                if (turns && current()) animate(group, { rotate: 0 }, { duration: 0 });
              });
            }),
          );
        };

        const playSteps = async () => {
          // The next cycle of a loop undraws what it draws again: the draw
          // rewound, the last shape drawn first.
          if (resume && draws.length) {
            await Promise.all(
              draws.flatMap((track) => {
                const shapes = drawOrder(track);
                const transition = drawTransition(track);
                const fromEnd = track.from === "end";
                return shapes.map((shape, i) =>
                  play(
                    drawStroke(animate, shape, transition, time((shapes.length - 1 - i) * (track.stagger ?? 0)), {
                      off: true,
                      fromEnd,
                    }),
                  ),
                );
              }),
            );
          }
          for (const step of choreography.steps) {
            if (!current()) return;
            await Promise.all(step.map(playTrack));
          }
        };

        playing.current = true;
        if (spin) spinning.current = new Map();
        const cycle = async () => {
          if (spun && !spin) await brake(spun);
          // A spin whose loop has ended only brakes.
          if (current() && (loops || !resume)) await playSteps();
        };
        cycle().then(async () => {
          if (!current()) return;
          playing.current = false;
          if (!animated) return;
          // A short rest on the static frame, then the next cycle if it (still) loops.
          await new Promise((resolve) => setTimeout(resolve, time(REST_BEAT) * 1000));
          if (current()) latestStart.current({ resume: true });
        });
        return;
      }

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
        const preset = PRESETS[layer.preset] ?? PRESETS.draw;
        // A shape at rest is the static shape itself (see settle).
        if (preset.shape) return parts.forEach(settle);
        const rest: Keyframes = {};
        for (const [key, values] of Object.entries(preset.keyframes)) {
          rest[key] = [values[values.length - 1]];
        }
        targetsOf(layer, index).forEach((target) => animate(target, rest, { duration: 0 }));
      });

      // One pass of a layer over all of its targets (staggered for parts),
      // or, with `exit`, that pass played backwards: the last part first.
      const playPass = (layer: AnimationLayer, targets: Element[], delay: number, exit = false) => {
        const gap = layer.target === "parts" ? layer.stagger : 0;
        const preset = PRESETS[layer.preset] ?? PRESETS.draw;
        const drawing = preset === PRESETS.draw;
        return play(
          targets.flatMap((target, i) => {
            const at = delay + (exit ? targets.length - 1 - i : i) * gap;
            if (drawing) return drawStroke(animate, target as SVGElement, layer.transition, at, { off: exit });
            if (!exit) {
              const [keyframes, transition] = motionFor(preset, layer.transition, { delay: at });
              return [animate(target, keyframes, transition)];
            }
            const keyframes: Keyframes = {};
            for (const [key, values] of Object.entries(preset.keyframes)) keyframes[key] = [...values].reverse();
            return [animate(target, keyframes, { type: "tween", ...exitOf(layer.transition), delay: at })];
          }),
        ).then(() => {
          // An exit leaves its shapes hidden, for the pass that follows to bring in.
          if (preset.shape && !exit) targets.forEach(settle);
        });
      };

      // Repeats are played here rather than by Motion, per target: each pass of
      // the layer (every part, staggered) completes before the next one starts,
      // so no part starts over while the others are still playing.
      const playLayer = async (layer: AnimationLayer, index: number) => {
        const targets = targetsOf(layer, index);
        if (!targets.length) return;
        const enters = (PRESETS[layer.preset] ?? PRESETS.draw).enters;
        for (let pass = 0; pass <= layer.repeat && current(); pass += 1) {
          if (pass > 0 && layer.repeatDelay > 0) {
            // The icon holds its resting (final) state between passes.
            await new Promise((resolve) => setTimeout(resolve, layer.repeatDelay * 1000));
            if (!current()) return;
          }
          // Shown already (by the pass before, or the cycle before): leave first.
          if (enters && (pass > 0 || resume)) {
            await playPass(layer, targets, 0, true);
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
        if (trigger === "loop" && animated && current()) latestStart.current({ resume: true });
      });
    },
    [animate, config.custom, config.layers, config.trigger, reducedMotion, scope, stop],
  );

  useImperativeHandle(ref, () => ({ start: () => start(), stop }), [start, stop]);

  useEffect(() => {
    latestStart.current = start;
    // A spin never reaches the end of a cycle to pick up a new config: it
    // turns on from where it is with the new one, or brakes to rest if it no
    // longer spins.
    if (spinning.current) start({ resume: true });
  }, [start]);

  // Switching to reduced motion mid-animation jumps straight to the end.
  useEffect(() => {
    if (!reducedMotion) return;
    // Layers still waiting for their turn never start.
    run.current += 1;
    spinning.current = null;
    playing.current = false;
    running.current.forEach((controls) => controls.complete());
    running.current = [];
    scope.current?.querySelectorAll(SHAPES).forEach(settle);
    // A spin stopped anywhere: put its parts back at rest.
    scope.current?.querySelectorAll("[data-motion-part]").forEach((group) => animate(group, REST, { duration: 0 }));
  }, [animate, reducedMotion, scope]);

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

  return { svgProps, layers: config.custom ? [] : config.layers, choreography: config.custom?.choreography, start, stop };
}
// #endregion

/**
 * The runtime's own defaults, for the test that keeps lib/custom and
 * lib/config in step with them. Not for app code: this is a client module,
 * so a server import would get references, not values.
 */
export const ENGINE_DEFAULTS = { DRAW_EASE, SWING_EASE, CUSTOM_TUNING, CUSTOM_RANGES };
