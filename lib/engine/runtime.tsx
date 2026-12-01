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
 * view), resting a beat on the static frame between cycles. `"infinite"`
 * plays cycle after cycle with no rest and keeps going once the trigger ends,
 * until stop(), reset() or another click; it waits while the tab is hidden or
 * the icon is offscreen.
 */
export type Loop = boolean | "infinite";

/** Everything you can tune about an icon. */
export type IconConfig = {
  trigger: Trigger;
  /** Off (false), On (true, repeats while triggered) or Infinite ("infinite", never stops on its own). */
  loop: Loop;
  /** 1 plays as designed; 2 twice as fast (0.5 to 2). */
  speed: number;
  /** 1 moves as designed; 0.5 half as far (within the icon's own safe range). */
  intensity: number;
  size: number;
  strokeWidth: number;
  /** "currentColor" or any CSS colour. */
  color: string;
};

/** A cubic-bezier easing: `[x1, y1, x2, y2]`. */
export type CubicBezier = [number, number, number, number];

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
         */
        retract?: { duration: number; ease?: CubicBezier };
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

/** How far speed may be tuned. */
const SPEED = { min: 0.5, max: 2 };
/** A draw's easing when its track names none: quick, then settling. */
const DRAW_EASE: CubicBezier = [0.22, 1, 0.36, 1];
/** A retract's easing when its track names none: gathering speed back to the start. */
const RETRACT_EASE: CubicBezier = [0.55, 0, 1, 0.45];
/** The easing between keyframes when a track names none: a pendulum's sine in-out. */
const SWING_EASE: CubicBezier = [0.37, 0, 0.63, 1];
/** Every transform's value at rest: the static frame. */
const REST = { rotate: 0, x: 0, y: 0, scale: 1, scaleX: 1, scaleY: 1 };
/**
 * Seconds a loop rests on the static frame between cycles, at speed 1. Its
 * cycles start and end on that frame, so the rest is a hold, never a jump.
 * A spin has no rest: it turns on at an even speed.
 */
const REST_BEAT = 0.6;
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
function reverseEase([x1, y1, x2, y2]: CubicBezier): CubicBezier {
  return [1 - x2, 1 - y2, 1 - x1, 1 - y1];
}

/** A cubic-bezier as Motion's easing function. */
function bezier(ease: CubicBezier) {
  return cubicBezier(ease[0], ease[1], ease[2], ease[3]);
}

/**
 * Draws a shape's stroke on, or (`off`) undraws it: the draw played
 * backwards, so a looping draw never wipes a shown icon. Motion animates a
 * plain number; the dash pattern is written from scratch every frame.
 */
function drawStroke(
  animate: Animate,
  shape: SVGElement,
  { duration, ease }: { duration: number; ease: CubicBezier },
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
      ease: bezier(off ? reverseEase(ease) : ease),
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
    speed = defaults.speed,
    intensity = defaults.intensity,
    size = defaults.size,
    strokeWidth = defaults.strokeWidth,
    color = defaults.color,
    ignoreReducedMotion = false,
    onHoverStart,
    onHoverEnd,
    onTap,
    ...rest
  } = props;

  const reducedMotion = usePrefersReducedMotion() && !ignoreReducedMotion;
  // Props can hold anything: keep them to what the icon supports.
  const loops = !!loop && iconMotion.seamless;
  // An infinite loop: no rest beat, and the trigger ending doesn't stop it.
  const forever = loops && loop === "infinite";
  const pace = clamp(speed, SPEED.min, SPEED.max);
  const range = iconMotion.intensity ?? { min: 1, max: 1 };
  const amount = clamp(intensity, range.min, range.max);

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
      const time = (seconds = 0) => seconds / pace;
      const groupOf = (part: string) => svg.querySelector(`[data-part="${part}"]`);
      const shapesOf = (part: string) => Array.from(groupOf(part)?.querySelectorAll<SVGElement>(SHAPES) ?? []);
      let animated = false;

      const play = (controls: AnimationPlaybackControls[]) => {
        running.current.push(...controls);
        animated = true;
        return Promise.all(controls.map((c) => c.finished)).then(() => {
          running.current = running.current.filter((c) => !controls.includes(c));
        });
      };

      // A motion that only turns its parts, looping, turns on and on at an even speed.
      const spin = repeats && iconMotion.steps.length === 1 && iconMotion.steps[0].every(spinsOnly);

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
            return play([animate(group, { rotate: [from, to] }, { type: "tween", duration, ease: bezier(BRAKE_EASE) })]).then(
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
        ease: track.ease && !Array.isArray(track.ease[0]) ? (track.ease as CubicBezier) : DRAW_EASE,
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
              const back = { duration: time(retract.duration), ease: reverseEase(retract.ease ?? RETRACT_EASE) };
              return play(drawStroke(animate, shape, back, delay, { off: true, fromEnd }))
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
        const transition: Transition = {
          type: "tween",
          duration: time(track.duration),
          delay: time(track.delay),
          ease: track.ease ?? SWING_EASE,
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

      playing.current = true;
      const cycle = async () => {
        if (spun && !spin) await brake(spun);
        // A spin whose loop has ended only brakes.
        if (current() && (repeats || !resume)) await playSteps();
      };
      cycle().then(async () => {
        if (!current()) return;
        playing.current = false;
        if (!animated) return;
        // A short rest on the static frame (none for an infinite loop), then the next cycle if it (still) loops.
        if (!forever) await new Promise((resolve) => setTimeout(resolve, time(REST_BEAT) * 1000));
        if (current()) latestStart.current({ resume: true });
      });
    },
    [animate, halt, iconMotion, loops, forever, pace, amount, reducedMotion, scope],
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
    strokeWidth,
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
      if (trigger === "hover" && !forever) stopIcon();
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
export const ENGINE_LIMITS = { SPEED };
