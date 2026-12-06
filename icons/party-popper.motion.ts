import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// party-popper: it pops. The cone is the cause: it kicks back down its own
// axis (toward its tip, bottom left) as it fires. The confetti is the effect:
// its three bursts (a ray and a dot going up, the streamer going out along
// the cone's axis, a ray and a dot going right) fly out from the mouth, each
// along its own line from the mouth's centre, so the spray widens as it
// goes. They coast to a stop and drift back to rest. Translation only, so no
// stroke changes weight.
//
// Timing: the kick is an impulse that brakes and recovers quickly; the bursts
// leave with it at full speed (a steep ease-out), coast a little further,
// and return with an in-out that eases onto the static frame, so a loop
// repeats with no seam.
const KICK: CubicBezier = [0.16, 1, 0.3, 1];
const COAST: CubicBezier = [0.3, 0, 0.4, 1];
const RETURN: CubicBezier = [0.45, 0, 0.55, 1];
const round = (v: number) => Math.round(v * 1000) / 1000 || 0;
// Each burst's direction from the mouth's centre, and how far it flies.
const bursts: [string, [number, number], number][] = [
  ["burst-up", [0.26, -0.97], 1.25],
  ["burst-mid", [0.71, -0.71], 1.5],
  ["burst-right", [0.97, -0.26], 1.25],
];
const reach = [0, 0.85, 1, 0];

const motion: IconMotionFile = {
  parts: {
    popper: { pivot: [7.5, 15] },
    "burst-up": { pivot: [11.25, 6] },
    "burst-mid": { pivot: [17.5, 6.5] },
    "burst-right": { pivot: [18.5, 13] },
  },
  steps: [
    [
      {
        part: "popper",
        keyframes: { x: [0, -0.5, 0.06, 0], y: [0, 0.5, -0.06, 0] },
        times: [0, 0.16, 0.42, 1],
        ease: [KICK, RETURN, RETURN],
        duration: 0.8,
      },
      ...bursts.map(([part, [ux, uy], d]) => ({
        part,
        keyframes: { x: reach.map((r) => round(r * d * ux)), y: reach.map((r) => round(r * d * uy)) },
        times: [0, 0.22, 0.48, 1],
        ease: [KICK, COAST, RETURN],
        duration: 0.8,
      })),
    ],
  ],
  // At 1.5 the streamer and the right dot (strokes included) stay inside the
  // box's top and right sides.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
