import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// target: the rings pulse inward toward the bullseye. The bullseye is the
// stage and holds still; the two rings are the actors. A ring can't shrink by
// scaling without its stroke thinning, so each ring is eight arcs (one part
// each, named by the direction of their middle) that meet end to end at
// rest. Each arc slides straight in toward the centre along its own middle
// line, so the ring closes in as a whole: neighbouring ends overlap along
// almost the same curve, and the ring stays round to within a tenth of a
// unit. Translates only, so no stroke changes weight.
//
// The pulse travels inward: the outer ring closes in first and furthest
// (0.85), the middle ring follows a beat later and less far (0.5), then both
// ease back out with a hair of overshoot and settle on the static frame, so a
// loop pulses again with no seam.
const PULL: CubicBezier = [0.3, 0, 0.2, 1];
const RELEASE: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.6, 0.35, 1];
const times = [0, 0.38, 0.76, 1];
const ease = [PULL, RELEASE, SETTLE];

const ARCS = ["nne", "ene", "ese", "sse", "ssw", "wsw", "wnw", "nnw"] as const;
const round = (v: number) => Math.round(v * 1000) / 1000 || 0;

// An arc's track: in by `d` toward the centre along its middle line (its
// middle is 22.5° + 45° per step clockwise from north), back out past rest
// by a tenth of that, and home.
const ring = (name: "outer" | "middle", d: number, delay: number) =>
  ARCS.map((arc, i) => {
    const angle = ((22.5 + 45 * i) * Math.PI) / 180;
    const ix = round(-d * Math.sin(angle));
    const iy = round(d * Math.cos(angle));
    return {
      part: `${name}-${arc}`,
      keyframes: { x: [0, ix, round(-ix * 0.1), 0], y: [0, iy, round(-iy * 0.1), 0] },
      times,
      ease,
      duration: 0.62,
      delay,
    };
  });

const motion: IconMotionFile = {
  parts: Object.fromEntries(
    (["outer", "middle"] as const).flatMap((name) => ARCS.map((arc) => [`${name}-${arc}`, { pivot: [12, 12] }])),
  ),
  steps: [[...ring("outer", 0.85, 0), ...ring("middle", 0.5, 0.1)]],
  // At 1.6 the outer ring closes in by 1.36 and overshoots outward by under
  // 0.15 (still inside the box); the middle ring stays well clear of the
  // bullseye.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
