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
  type ReactNode,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useSyncExternalStore,
} from "react";
import {
  type AnimationPlaybackControls,
  type SVGMotionProps,
  type Transition,
  cubicBezier,
  inView,
  useAnimate,
} from "motion/react";

// #region runtime
/** What plays the icon: a hover, a click, scrolling into view, mounting, or only its ref. */
export type Trigger = "hover" | "click" | "in-view" | "mount" | "manual";

/**
 * How the icon repeats. `false` plays once. `true` repeats while triggered
 * (while hovered, until clicked again or stop(), forever on mount and in
 * view). `"infinite"` keeps going once the trigger ends, until stop(),
 * reset() or another click; it waits while the tab is hidden or the icon is
 * offscreen. A number (2 to 10) plays that many cycles in all, however short
 * the trigger. Between cycles the icon rests `repeatDelay` seconds on its
 * static frame.
 */
export type Loop = boolean | "infinite" | number;

/** A cubic-bezier easing: `[x1, y1, x2, y2]`. */
export type CubicBezier = [number, number, number, number];

/**
 * How each leg of the motion (one keyframe to the next) eases. `"authored"`
 * keeps the icon's own hand-tuned easing per leg. A cubic-bezier, a spring
 * (`bounce`, 0 to 1, timed to each leg) or a physical spring (`stiffness`,
 * `damping`, `mass`) eases every leg alike; the keyframes and when each is
 * reached stay as designed. Overshoot is held to what keeps the icon inside
 * its 24×24 box.
 */
export type Easing =
  | "authored"
  | CubicBezier
  | { type: "spring"; bounce: number }
  | { type: "physics"; stiffness: number; damping: number; mass: number };

/** Everything you can tune about an icon. */
export type IconConfig = {
  trigger: Trigger;
  /** Off (false), On (true, repeats while triggered), Infinite ("infinite", never stops on its own) or a cycle count. */
  loop: Loop;
  /** Seconds per cycle (within half to twice the icon's own). */
  duration: number;
  easing: Easing;
  /** Seconds before the first cycle plays. */
  delay: number;
  /** Seconds a loop rests on the static frame between cycles. */
  repeatDelay: number;
  /** 1 moves as designed; 0.5 half as far (within the icon's own safe range). */
  intensity: number;
  size: number;
  strokeWidth: number;
  /** Keeps the stroke `strokeWidth` pixels wide at any size. */
  absoluteStrokeWidth: boolean;
  /** "currentColor" or any CSS colour. */
  color: string;
};

/** A part of the icon (a `<g data-part>` group in its art) and the point it moves about. */
export type MotionPart = {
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
  /** Seconds, as designed (Duration scales every time alike). */
  duration: number;
  /** Seconds after its step starts, as designed. */
  delay?: number;
  /** One easing for every leg between keyframes, or one per leg. */
  ease?: CubicBezier | CubicBezier[];
  /** When each keyframe is reached, as a share of the duration (0 to 1). */
  times?: number[];
};

/** One part's motion within a step. */
export type MotionTrack = TrackTiming &
  (
    | {
        /**
         * Keyframes per transform. Each starts and ends at rest (0, or 1 for a
         * scale). `turn` spins the part, in turns (1 is 360°): it starts at 0
         * and ends on a whole turn, or on a multiple of 1/symmetry. Intensity
         * never scales a turn, and once done the part is put back at 0°, the
         * same frame. A track either turns or rotates.
         */
        keyframes: Partial<Record<"x" | "y" | "scale" | "scaleX" | "scaleY", number[]>> &
          ({ rotate?: number[]; turn?: undefined } | { turn: number[]; rotate?: undefined });
        /**
         * Keys intensity leaves as designed: a part that rides along with
         * another's fixed move (a flame on its rocket) while its own keys scale.
         */
        fixed?: ("x" | "y" | "scale" | "scaleX" | "scaleY" | "rotate")[];
        draw?: undefined;
      }
    | {
        /** Draws the part's strokes on, one after another `stagger` seconds apart. */
        draw: true;
        stagger?: number;
        /** Where the stroke starts: its first point (the default), or its last. */
        from?: "start" | "end";
        /**
         * Starts on the full stroke and first takes it back from its tip over
         * `duration` seconds (the draw rewound), then draws it: a draw that
         * starts on the static frame. `duration` comes before the track's own.
         * `onward` clears it the way it draws instead, from where the draw
         * starts towards its tip, so the whole cycle runs one way (a growth
         * from a focal point: the old growth leaves at the tips as the new
         * one starts from the centre).
         */
        retract?: { duration: number; ease?: CubicBezier; onward?: boolean };
        keyframes?: undefined;
      }
  );

/**
 * An icon's one authored animation: its parts move about their pivots
 * through keyframes, in ordered steps. A step's tracks play together; the
 * next step starts once they have all finished.
 */
export type IconMotion = {
  parts: Record<string, MotionPart>;
  steps: MotionTrack[][];
  /** How far intensity may scale the motion and stay inside the 24×24 box. Left out: intensity is fixed at 1. */
  intensity?: { min: number; max: number };
  /** Whether a cycle ends on the pose it starts from, so Loop repeats it with no seam. Without it, the icon never loops. */
  seamless: boolean;
  /**
   * How far a custom easing may carry each leg past its keyframes, as a share
   * of the leg, and keep the icon inside its 24×24 box at its highest
   * intensity. Measured from the art, never written by hand. Left out: none.
   */
  overshoot?: number;
};

export type IconHandle = {
  /** Plays the animation (and keeps repeating it when `loop` is on or infinite). */
  play: () => void;
  /** Lets the current cycle finish, then rests (a spin brakes to rest). Ends an infinite loop too. */
  stop: () => void;
  /** Puts the icon back on its static frame at once. */
  reset: () => void;
};

export type IconProps = Omit<SVGMotionProps<SVGSVGElement>, "ref" | "color"> &
  Partial<Omit<IconConfig, "size" | "strokeWidth">> & {
    size?: number | string;
    strokeWidth?: number | string;
    /**
     * Animate even when the user prefers reduced motion. By default the icon
     * then rests on its static frame and never animates.
     */
    ignoreReducedMotion?: boolean;
  };

/** How far the duration may stray: from twice as fast as designed (2) to half as fast (0.5). */
const PACE = { min: 0.5, max: 2 };
/** How many cycles a counted loop may play. */
const LOOP_COUNT = { min: 2, max: 10 };
/** How far a physical spring may be tuned. */
const PHYSICS = {
  stiffness: { min: 1, max: 1000 },
  damping: { min: 1, max: 100 },
  mass: { min: 0.1, max: 10 },
};
/** How close to its target a spring counts as settled, as a share of the leg. */
const SETTLED = 0.0005;
/** A draw's easing when its track names none: quick, then settling. */
const DRAW_EASE: CubicBezier = [0.22, 1, 0.36, 1];
/** A retract's easing when its track names none: gathering speed back to the start. */
const RETRACT_EASE: CubicBezier = [0.55, 0, 1, 0.45];
/** The easing between keyframes when a track names none: a pendulum's sine in-out. */
const SWING_EASE: CubicBezier = [0.37, 0, 0.63, 1];
/** Every transform's value at rest: the static frame. */
const REST = { rotate: 0, x: 0, y: 0, scale: 1, scaleX: 1, scaleY: 1 };
/**
 * How a spin brakes when its loop ends: its speed falls evenly to a stop (a
 * quadratic ease-out, which starts at twice its average speed, so the brake
 * picks up at exactly the spin's speed).
 */
const BRAKE_EASE: CubicBezier = [1 / 3, 2 / 3, 2 / 3, 1];
/** The shortest a spin brakes for, in seconds: any shorter reads as a stop. */
const BRAKE_MIN = 0.25;
/** How far a pivot guide reaches each way: past every corner of the 24×24 box from any pivot inside it. */
const GUIDE_REACH = 48;
// Marks the stand-ins a path of several subpaths draws with (see strokeOf).
const PIECE = "data-stroke-piece";
// The icon's shapes: not a part's pivot guide, nor a stroke piece.
const SHAPES = `path:not([${PIECE}]), circle, ellipse, line, polygon, polyline, rect:not([data-pivot])`;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** An easing: a cubic-bezier, or a function from progress in time (0 to 1) to progress along the leg. */
export type Ease = CubicBezier | ((progress: number) => number);

/** How long a track keeps its step busy, in seconds as designed (a draw staggers its shapes). */
function trackSeconds(track: MotionTrack, shapeCount: number) {
  const drawing = track.draw ? (track.retract?.duration ?? 0) + Math.max(0, shapeCount - 1) * (track.stagger ?? 0) : 0;
  return (track.delay ?? 0) + track.duration + drawing;
}

/** One cycle's length in seconds as designed: its steps, one after another. `shapeCount` counts a part's shapes. */
function cycleSeconds(motion: IconMotion, shapeCount: (part: string) => number) {
  return motion.steps.reduce(
    (total, step) => total + Math.max(0, ...step.map((track) => trackSeconds(track, shapeCount(track.part)))),
    0,
  );
}

/** The least damping ratio at which a spring from rest overshoots by no more than `overshoot` (a share of the leg). */
function leastDampingRatio(overshoot: number) {
  if (!(overshoot > 0)) return 1;
  const log = Math.log(Math.min(overshoot, 1));
  return -log / Math.sqrt(Math.PI ** 2 + log ** 2);
}

const finite = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;

/**
 * An easing the icon can play from any value: anything unreadable is
 * "authored", and a curve or spring is held to `overshoot` (the icon's own,
 * a share of each leg). A curve's x stays within 0 to 1 and its y within
 * -overshoot to 1 + overshoot, so the curve does too. A spring's bounce, or a
 * physical spring's damping (then its stiffness), is held where its overshoot
 * stays within that, with a little to spare.
 */
function safeEasing(easing: unknown, overshoot = 0): Easing {
  const room = Math.max(0, finite(overshoot, 0));
  if (Array.isArray(easing)) {
    if (easing.length !== 4 || !easing.every((n) => typeof n === "number" && Number.isFinite(n))) return "authored";
    const [x1, y1, x2, y2] = easing as CubicBezier;
    return [clamp(x1, 0, 1), clamp(y1, -room, 1 + room), clamp(x2, 0, 1), clamp(y2, -room, 1 + room)];
  }
  if (!easing || typeof easing !== "object") return "authored";
  const asked = easing as Record<string, unknown>;
  const least = leastDampingRatio(room * 0.98);
  if (asked.type === "spring") return { type: "spring", bounce: clamp(finite(asked.bounce, 0), 0, 1 - least) };
  if (asked.type !== "physics") return "authored";
  const mass = clamp(finite(asked.mass, 1), PHYSICS.mass.min, PHYSICS.mass.max);
  let stiffness = clamp(finite(asked.stiffness, 100), PHYSICS.stiffness.min, PHYSICS.stiffness.max);
  let damping = clamp(finite(asked.damping, 10), PHYSICS.damping.min, PHYSICS.damping.max);
  const enough = 2 * least * Math.sqrt(stiffness * mass);
  if (damping < enough) damping = Math.min(PHYSICS.damping.max, enough);
  if (damping < enough) stiffness = damping ** 2 / (4 * least ** 2 * mass);
  return { type: "physics", stiffness, damping, mass };
}

/**
 * A spring as the easing of a leg lasting `seconds`, from rest to rest: a
 * spring (bounce) is timed to the leg, like Motion's visualDuration; a
 * physical spring runs at its own pace and holds once settled, or is
 * quickened to settle within the leg. Either ends exactly on 1.
 */
function springEase(spring: Extract<Easing, { type: string }>, seconds: number): (progress: number) => number {
  let omega: number;
  let zeta: number;
  if (spring.type === "spring") {
    zeta = clamp(1 - spring.bounce, 0.05, 1);
    omega = (2 * Math.PI) / (1.2 * Math.max(seconds, 0.001));
  } else {
    omega = Math.sqrt(spring.stiffness / spring.mass);
    zeta = spring.damping / (2 * Math.sqrt(spring.stiffness * spring.mass));
  }
  // Critically damped, solved as barely overdamped (the same curve to the eye).
  if (Math.abs(zeta - 1) < 1e-3) zeta = 1.001;
  let at: (t: number) => number;
  let settle: number;
  if (zeta < 1) {
    const damped = omega * Math.sqrt(1 - zeta ** 2);
    at = (t) => 1 - Math.exp(-zeta * omega * t) * (Math.cos(damped * t) + ((zeta * omega) / damped) * Math.sin(damped * t));
    settle = Math.log(1 / (SETTLED * Math.sqrt(1 - zeta ** 2))) / (zeta * omega);
  } else {
    const root = omega * Math.sqrt(zeta ** 2 - 1);
    const slow = zeta * omega - root;
    const fast = zeta * omega + root;
    at = (t) => 1 - (fast * Math.exp(-slow * t) - slow * Math.exp(-fast * t)) / (fast - slow);
    settle = Math.log(fast / ((fast - slow) * SETTLED)) / slow;
  }
  const span = Math.max(seconds, settle);
  const end = at(span);
  return (progress) => (progress <= 0 ? 0 : progress >= 1 ? 1 : at(progress * span) + (1 - end) * progress);
}

/** A custom easing for a leg lasting `seconds`: a curve as it is, a spring timed to the leg. */
function customEase(easing: Exclude<Easing, "authored">, seconds: number): Ease {
  return Array.isArray(easing) ? easing : springEase(easing, seconds);
}

/**
 * One moving part of the icon's art. Motion turns and scales an SVG group
 * about the centre of its fill box, so the group also holds a guide that
 * paints nothing, centred on the part's pivot and larger than the icon: the
 * centre of the box is then the pivot.
 */
export function Part({ of, name, children }: { of: IconMotion; name: string; children: ReactNode }) {
  const [x, y] = of.parts[name]?.pivot ?? [12, 12];
  return (
    // Written out here, so plain JavaScript types it as precisely as TypeScript.
    <g data-part={name} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
      <rect
        data-pivot=""
        x={x - GUIDE_REACH}
        y={y - GUIDE_REACH}
        width={GUIDE_REACH * 2}
        height={GUIDE_REACH * 2}
        fill="none"
        stroke="none"
      />
      {children}
    </g>
  );
}

type Animate = ReturnType<typeof useAnimate>[1];

/**
 * How a shape's stroke is drawn. Most shapes draw themselves: `pen` is the
 * shape. A dash pattern starts over at every subpath, though, so a path of
 * several is hidden while it draws and two stand-ins draw it instead: `done`
 * holds the subpaths already drawn, written exactly as in the shape, and
 * `pen` the one being drawn.
 */
type Stroke = {
  pen: SVGElement;
  done?: SVGElement;
  subpaths?: { written: string; own: string }[];
  lengths: number[];
};

const standIns = new WeakMap<Element, Stroke>();

/**
 * The element a ref holds right now. Read through a call (not `.current` in
 * the hook) so a callback's dependency is the ref itself, which never changes.
 */
function mounted<T>(scope: { current: T }): T {
  return scope.current;
}

/** Returns a shape to exactly the static shape, however a draw left it. */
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

/** A path's subpaths, as written and as path data of their own, with their lengths; nothing for one. */
function subpathsOf(path: SVGPathElement, probe: SVGPathElement) {
  const chunks = (path.getAttribute("d") ?? "").match(/[Mm][^Mm]*/g) ?? [];
  if (chunks.length < 2 || typeof probe.getPointAtLength !== "function") return;
  let before = "";
  return chunks.map((written) => {
    let own = written;
    if (written[0] === "m" && before) {
      probe.setAttribute("d", before);
      const pen = probe.getPointAtLength(probe.getTotalLength());
      const args = written.slice(1).match(/^[^A-DF-Za-df-z]*/)![0];
      const [dx = 0, dy = 0, ...lines] = (args.match(NUMBER) ?? []).map(Number);
      own = `M${pen.x + dx} ${pen.y + dy}${lines.length ? `l${lines.join(" ")}` : ""}${written.slice(1 + args.length)}`;
    }
    before += written;
    probe.setAttribute("d", own);
    return { written, own, length: lengthOf(probe) };
  });
}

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

function setHidden(element: SVGElement, hidden: boolean) {
  if (hidden) element.style.visibility = "hidden";
  else element.style.removeProperty("visibility");
}

/**
 * Shows `progress` (0 to 1) of a stroke, subpath after subpath, from its
 * start (or its end). Nothing drawn is hidden (a zero-length dash still shows
 * its round cap); fully drawn has no dash pattern at all, so a finished
 * stroke is exactly the static one.
 */
function trace({ pen, done, subpaths, lengths }: Stroke, progress: number, fromEnd = false) {
  let reach = clamp(progress, 0, 1) * lengths.reduce((sum, length) => sum + length, 0);
  const order = lengths.map((_, i) => (fromEnd ? lengths.length - 1 - i : i));
  let step = 0;
  while (step < order.length - 1 && reach >= lengths[order[step]]) reach -= lengths[order[step++]];
  const current = order[step];
  const length = lengths[current];
  const drawn = Math.min(reach, length);
  const finished = progress >= 1 || (length > 0 && drawn >= length);
  if (done && subpaths) {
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

/** An easing played backwards in time. */
function reverseEase(ease: Ease): Ease {
  if (typeof ease === "function") return (progress) => 1 - ease(1 - progress);
  const [x1, y1, x2, y2] = ease;
  return [1 - x2, 1 - y2, 1 - x1, 1 - y1];
}

/** An easing as Motion's easing function. */
function easeFunction(ease: Ease) {
  return typeof ease === "function" ? ease : cubicBezier(ease[0], ease[1], ease[2], ease[3]);
}

/**
 * Draws a shape's stroke on, or (`off`) undraws it: the draw played
 * backwards, so a looping draw never wipes a shown icon. Motion animates a
 * plain number; the dash pattern is written from scratch every frame.
 */
function drawStroke(
  animate: Animate,
  shape: SVGElement,
  { duration, ease }: { duration: number; ease: Ease },
  delay: number,
  { off = false, fromEnd = false }: { off?: boolean; fromEnd?: boolean } = {},
): AnimationPlaybackControls[] {
  const stroke = strokeOf(shape);
  const show = (progress: number) => trace(stroke, progress, fromEnd);
  const [from, to] = off ? [1, 0] : [0, 1];
  show(from);
  return [
    animate(from, to, {
      type: "tween",
      duration,
      ease: easeFunction(off ? reverseEase(ease) : ease),
      delay,
      onUpdate: show,
      onComplete: () => show(to),
    }),
  ];
}

/** Whether a track only turns its part, from rest, one way. */
function spinsOnly(track: MotionTrack) {
  if (!track.keyframes) return false;
  const { turn, ...others } = track.keyframes;
  return (
    !!turn &&
    turn.length === 2 &&
    turn[0] === 0 &&
    turn[1] !== 0 &&
    Object.values(others).every((values) => values === undefined)
  );
}

/** How far a part group is turned, in degrees from -180 to 180. */
function angleOf(element: Element) {
  const turned = (element as SVGElement).style.transform.match(/rotate\((-?[\d.e+-]+)deg\)/);
  const degrees = turned ? Number(turned[1]) : 0;
  return ((((degrees + 180) % 360) + 360) % 360) - 180;
}

/** A part spinning on: the angle after which it looks the same, and its speed in degrees a second. */
type Spin = { step: number; speed: number };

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

/**
 * Runs an icon: merges its props over its tuned config, wires its trigger
 * and ref, and plays its motion. Returns the props for its `<motion.svg>`.
 */
export function useIcon(
  iconMotion: IconMotion,
  defaults: IconConfig,
  props: IconProps,
  ref: ForwardedRef<IconHandle>,
) {
  const {
    trigger = defaults.trigger,
    loop = defaults.loop,
    duration = defaults.duration,
    easing = defaults.easing,
    delay = defaults.delay,
    repeatDelay = defaults.repeatDelay,
    intensity = defaults.intensity,
    size = defaults.size,
    strokeWidth = defaults.strokeWidth,
    absoluteStrokeWidth = defaults.absoluteStrokeWidth,
    color = defaults.color,
    ignoreReducedMotion = false,
    onHoverStart,
    onHoverEnd,
    onTap,
    ...rest
  } = props;

  const reducedMotion = usePrefersReducedMotion() && !ignoreReducedMotion;
  // Props can hold anything: keep them to what the icon supports.
  // A counted loop plays its cycles in all (one cycle is no loop).
  const count = typeof loop === "number" ? Math.round(clamp(finite(loop, 1), 1, LOOP_COUNT.max)) : undefined;
  const loops = (count === undefined ? !!loop : count > 1) && iconMotion.seamless;
  // An infinite loop: the trigger ending doesn't stop it, nor a counted one before its count.
  const forever = loops && loop === "infinite";
  const persists = forever || (loops && count !== undefined);
  const ease = safeEasing(easing, iconMotion.overshoot);
  const startDelay = Math.max(0, finite(delay, 0));
  const restSeconds = Math.max(0, finite(repeatDelay, 0));
  const range = iconMotion.intensity ?? { min: 1, max: 1 };
  const amount = clamp(intensity, range.min, range.max);
  // absoluteStrokeWidth: the stroke stays `strokeWidth` pixels wide at any size.
  const stroke =
    absoluteStrokeWidth && Number(size) > 0 ? (Number(strokeWidth) * 24) / Number(size) : strokeWidth;

  const [scope, animate] = useAnimate<SVGSVGElement>();
  // (Built empty with `new Array()` so plain JavaScript types it as a list of anything, not of nothing.)
  const running = useRef<AnimationPlaybackControls[]>(new Array<AnimationPlaybackControls>());
  // Bumped on every start and reset, so a finished cycle only loops if it is still the current one.
  const run = useRef(0);
  // Whether repeating is asked for right now (the trigger is held, or play() was called).
  const wanted = useRef(false);
  // The latest `start`, for callbacks and effects that must not re-run when the config changes.
  const latestStart = useRef((options?: { resume?: boolean }) => {
    void options;
  });
  // The part groups of a looping spin while they turn (empty when nothing spins).
  const spinning = useRef(new Map<Element, Spin>());
  // Whether a cycle is under way: a new start lets it play on rather than cutting it off.
  const playing = useRef(false);
  // The cycles a counted loop has still to play.
  const cyclesLeft = useRef(0);

  const halt = useCallback(() => {
    run.current += 1;
    spinning.current = new Map();
    playing.current = false;
    running.current.forEach((controls) => controls.stop());
    running.current = [];
  }, []);

  /** Stops whatever plays and puts the icon on its static frame at once. */
  const toRest = useCallback(() => {
    halt();
    const svg = mounted(scope);
    svg?.querySelectorAll(SHAPES).forEach(settle);
    svg?.querySelectorAll("[data-part]").forEach((group) => animate(group, REST, { duration: 0 }));
  }, [animate, halt, scope]);

  /**
   * Plays one cycle from the static frame. `resume` is a loop playing its
   * next cycle (or picking up a new config); once the icon no longer loops,
   * a resume plays nothing, and a spin brakes to rest.
   */
  const start = useCallback(
    ({ resume = false }: { resume?: boolean } = {}) => {
      const repeats = loops && wanted.current;
      if (playing.current && !resume) return;
      const spun = spinning.current.size ? spinning.current : undefined;
      if (resume && !repeats && !spun) return;
      const angles = new Map<Element, number>();
      spun?.forEach((_, group) => angles.set(group, angleOf(group)));
      halt();
      if (reducedMotion) return;
      const thisRun = run.current;
      const svg = mounted(scope);
      if (!svg) return;
      const current = () => run.current === thisRun;
      const groupOf = (part: string) => svg.querySelector(`[data-part="${part}"]`);
      const shapesOf = (part: string) => Array.from(groupOf(part)?.querySelectorAll<SVGElement>(SHAPES) ?? []);
      // Duration sets the pace: every time in the motion is scaled alike.
      const designed = cycleSeconds(iconMotion, (part) => shapesOf(part).length);
      const pace = finite(duration, 0) > 0 && designed > 0 ? clamp(designed / duration, PACE.min, PACE.max) : 1;
      const time = (seconds = 0) => seconds / pace;
      // A fresh play of a counted loop starts its count.
      if (!resume && count !== undefined) cyclesLeft.current = count - 1;
      let animated = false;

      const play = (controls: AnimationPlaybackControls[]) => {
        running.current.push(...controls);
        animated = true;
        return Promise.all(controls.map((c) => c.finished)).then(() => {
          running.current = running.current.filter((c) => !controls.includes(c));
        });
      };

      // A motion that only turns its parts, looping, turns on and on at an even speed.
      // (A counted loop plays whole cycles instead.)
      const spin = repeats && count === undefined && iconMotion.steps.length === 1 && iconMotion.steps[0].every(spinsOnly);

      // Start from the static frame, wherever an earlier run was left (a spin is picked up where it is turned).
      svg.querySelectorAll(SHAPES).forEach(settle);
      for (const part of Object.keys(iconMotion.parts)) {
        const group = groupOf(part);
        if (group) animate(group, { ...REST, rotate: angles.get(group) ?? 0 }, { duration: 0 });
      }

      // A spin that is not to spin on brakes to the next angle at which it looks as it does at rest.
      const brake = (spun: Map<Element, Spin>) =>
        Promise.all(
          [...spun].map(([group, { step, speed: turning }]) => {
            const from = angles.get(group) ?? 0;
            const way = Math.sign(turning) || 1;
            let to = way > 0 ? Math.ceil(from / step) * step : Math.floor(from / step) * step;
            while (Math.abs(to - from) < (Math.abs(turning) * BRAKE_MIN) / 2) to += way * step;
            const duration = (2 * Math.abs(to - from)) / Math.abs(turning);
            return play([animate(group, { rotate: [from, to] }, { type: "tween", duration, ease: easeFunction(BRAKE_EASE) })]).then(
              () => {
                if (current()) animate(group, { rotate: 0 }, { duration: 0 });
              },
            );
          }),
        );

      type DrawTrack = Extract<MotionTrack, { draw: true }>;
      const drawOrder = (track: DrawTrack) => {
        const shapes = shapesOf(track.part);
        return track.from === "end" ? shapes.reverse() : shapes;
      };
      const drawTiming = (track: MotionTrack) => ({
        duration: time(track.duration),
        // A draw has one leg, so one easing.
        ease:
          ease !== "authored"
            ? customEase(ease, time(track.duration))
            : track.ease && !Array.isArray(track.ease[0])
              ? (track.ease as CubicBezier)
              : DRAW_EASE,
      });
      const draws = iconMotion.steps.flat().filter((track): track is DrawTrack => !!track.draw);

      const playTrack = (track: MotionTrack): Promise<unknown> => {
        if (track.draw) {
          const timing = drawTiming(track);
          const fromEnd = track.from === "end";
          const retract = track.retract;
          return Promise.all(
            drawOrder(track).map((shape, i) => {
              const delay = time((track.delay ?? 0) + i * (track.stagger ?? 0));
              const draw = (after: number) => play(drawStroke(animate, shape, timing, after, { fromEnd }));
              if (!retract) return draw(delay).then(() => settle(shape));
              // The retract is the draw rewound: its easing is given as it runs in time.
              const backEase = ease !== "authored" ? customEase(ease, time(retract.duration)) : (retract.ease ?? RETRACT_EASE);
              const back = { duration: time(retract.duration), ease: reverseEase(backEase) };
              // Cleared onward, what is left runs to the far end: the draw from that end, rewound.
              const clearFrom = retract.onward ? !fromEnd : fromEnd;
              return play(drawStroke(animate, shape, back, delay, { off: true, fromEnd: clearFrom }))
                .then(() => (current() ? draw(0) : undefined))
                .then(() => settle(shape));
            }),
          );
        }
        // Intensity scales how far each value strays from rest, never when. A turn is a turn at any intensity.
        const turns = "turn" in track.keyframes;
        const amplitude = turns ? 1 : amount;
        const keyframes: Record<string, number[]> = {};
        for (const [key, values = []] of Object.entries<number[] | undefined>(track.keyframes)) {
          if (key === "turn") {
            keyframes.rotate = values.map((turn) => turn * 360);
            continue;
          }
          const restValue = REST[key as keyof typeof REST];
          const scaled = track.fixed?.includes(key as "x") ? 1 : amplitude;
          keyframes[key] = values.map((value) => restValue + (value - restValue) * scaled);
        }
        // A custom easing eases every leg alike; a spring is timed to each leg's own length.
        const legs = Math.max(...Object.values(keyframes).map((values) => values.length)) - 1;
        const times = track.times ?? Array.from({ length: legs + 1 }, (_, i) => i / legs);
        const transition: Transition = {
          type: "tween",
          duration: time(track.duration),
          delay: time(track.delay),
          ease:
            ease === "authored"
              ? (track.ease ?? SWING_EASE)
              : Array.isArray(ease)
                ? ease
                : times.slice(1).map((at, i) => easeFunction(customEase(ease, time(track.duration) * (at - times[i])))),
          ...(track.times && { times: track.times }),
        };
        const group = groupOf(track.part);
        if (!group) return Promise.resolve();
        if (spin) {
          // On at the turn's average speed, linear, one whole turn per repeat: no rest, no seam.
          const turn = keyframes.rotate[keyframes.rotate.length - 1];
          const turning = turn / time(track.duration);
          spinning.current.set(group, { step: 360 / (iconMotion.parts[track.part]?.symmetry ?? 1), speed: turning });
          const from = angles.get(group);
          return play([
            animate(
              group,
              { rotate: [from ?? 0, (from ?? 0) + Math.sign(turn) * 360] },
              {
                ...transition,
                duration: 360 / Math.abs(turning),
                delay: from === undefined ? transition.delay : 0,
                ease: "linear",
                times: undefined,
                repeat: Infinity,
              },
            ),
          ]);
        }
        return play([animate(group, keyframes, transition)]).then(() => {
          // A turn ends on a pose that looks as it does at rest: show it as 0°, the same frame.
          if (turns && current()) animate(group, { rotate: 0 }, { duration: 0 });
        });
      };

      const playSteps = async () => {
        // The next cycle of a loop undraws what it draws again, the draw rewound.
        // A retracting draw rewinds itself.
        if (resume && draws.some((track) => !track.retract)) {
          await Promise.all(
            draws.filter((track) => !track.retract).flatMap((track) => {
              const shapes = drawOrder(track);
              const timing = drawTiming(track);
              return shapes.map((shape, i) =>
                play(
                  drawStroke(animate, shape, timing, time((shapes.length - 1 - i) * (track.stagger ?? 0)), {
                    off: true,
                    fromEnd: track.from === "end",
                  }),
                ),
              );
            }),
          );
        }
        for (const step of iconMotion.steps) {
          if (!current()) return;
          await Promise.all(step.map(playTrack));
        }
      };

      const wait = (seconds: number) => new Promise((resolve) => setTimeout(resolve, seconds * 1000));
      playing.current = true;
      const cycle = async () => {
        if (spun && !spin) await brake(spun);
        // The delay holds the static frame before a play's first cycle.
        if (!resume && startDelay > 0) await wait(startDelay);
        // A spin whose loop has ended only brakes.
        if (current() && (repeats || !resume)) await playSteps();
      };
      cycle().then(async () => {
        if (!current()) return;
        playing.current = false;
        if (!animated) return;
        // A counted loop ends once its cycles are played.
        if (count !== undefined && cyclesLeft.current-- <= 0) wanted.current = false;
        if (!loops || !wanted.current) return;
        // A rest on the static frame, then the next cycle if it (still) loops.
        if (restSeconds > 0) await wait(restSeconds);
        if (current()) latestStart.current({ resume: true });
      });
    },
    [animate, halt, iconMotion, loops, count, duration, ease, startDelay, restSeconds, amount, reducedMotion, scope],
  );

  const playIcon = useCallback(() => {
    wanted.current = true;
    start();
  }, [start]);

  const stopIcon = useCallback(() => {
    wanted.current = false;
    // A spin never reaches the end of a cycle: brake it now.
    if (spinning.current.size) start({ resume: true });
  }, [start]);

  const reset = useCallback(() => {
    wanted.current = false;
    toRest();
  }, [toRest]);

  useImperativeHandle(ref, () => ({ play: playIcon, stop: stopIcon, reset }), [playIcon, stopIcon, reset]);

  useEffect(() => {
    latestStart.current = start;
    // A spin picks up a new config where it is, or brakes to rest if it no longer spins.
    if (spinning.current.size) start({ resume: true });
  }, [start]);

  // Switching to reduced motion mid-animation rests at once.
  useEffect(() => {
    if (reducedMotion) reset();
  }, [reducedMotion, reset]);

  useEffect(() => halt, [halt]);

  // An infinite loop waits on the static frame while the tab is hidden or the
  // icon is offscreen, and starts a fresh cycle once it can be seen again.
  useEffect(() => {
    const svg = scope.current;
    if (!forever || !svg) return;
    let onscreen = true;
    let waiting = false;
    const update = () => {
      const seen = onscreen && !document.hidden;
      if (!seen && wanted.current && !waiting) {
        waiting = true;
        toRest();
      } else if (seen && waiting) {
        waiting = false;
        if (wanted.current) latestStart.current();
      }
    };
    document.addEventListener("visibilitychange", update);
    const observer =
      typeof IntersectionObserver === "undefined"
        ? undefined
        : new IntersectionObserver((entries) => {
            onscreen = entries[entries.length - 1].isIntersecting;
            update();
          });
    observer?.observe(svg);
    return () => {
      document.removeEventListener("visibilitychange", update);
      observer?.unobserve(svg);
    };
  }, [forever, toRest, scope]);

  useEffect(() => {
    if (trigger === "mount") {
      wanted.current = true;
      latestStart.current();
      return;
    }
    if (trigger !== "in-view" || !scope.current) return;
    const begin = () => {
      wanted.current = true;
      latestStart.current();
    };
    if (typeof IntersectionObserver === "undefined") return begin();
    // Plays the first time the icon enters the viewport, then stops watching.
    return inView(scope.current, () => {
      begin();
    });
  }, [trigger, scope]);

  const svgProps: SVGMotionProps<SVGSVGElement> & { ref: typeof scope } = {
    xmlns: "http://www.w3.org/2000/svg",
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: color,
    strokeWidth: stroke,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    ...rest,
    ref: scope,
    onHoverStart: (event, info) => {
      if (trigger === "hover") playIcon();
      onHoverStart?.(event, info);
    },
    onHoverEnd: (event, info) => {
      // An infinite loop rings on once the pointer leaves.
      if (trigger === "hover" && !persists) stopIcon();
      onHoverEnd?.(event, info);
    },
    onTap: (event, info) => {
      if (trigger === "click") {
        // Looping, a click starts it and the next one stops it.
        if (loops && wanted.current) stopIcon();
        else playIcon();
      }
      onTap?.(event, info);
    },
  };

  return svgProps;
}
// #endregion

/** The runtime's own limits, for the test that keeps lib/config in step with them. */
export const ENGINE_LIMITS = { PACE, LOOP_COUNT, PHYSICS };
