import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// cloud-rain: it rains. The three drops (short vertical dashes, each its own
// part) are the actors; the cloud (cloud's outline, moved up 3) is the stage
// and holds still. Each drop falls a step, 1.25 straight down, and comes back
// to hang under the cloud; the drops go one after another, left, middle,
// right, so the three read as a patter of rain rather than one block moving.
//
// Timing: a drop falls under gravity, so the fall is a steep ease-in that is
// still fast at the bottom; the way back is a gentle in-out that eases onto
// the static frame. Each drop's track ends at rest, so a loop rains on with
// no seam. Told from cloud-snow (the flakes drift together, slowly, on a
// sideways sway): rain is straight, quick and staggered. A translate only,
// so no stroke changes weight.
const FALL: CubicBezier = [0.6, 0, 0.9, 0.5];
const BACK: CubicBezier = [0.4, 0, 0.3, 1];

const drop = (part: string, delay: number) => ({
  part,
  keyframes: { y: [0, 1.25, 0] },
  times: [0, 0.5, 1],
  ease: [FALL, BACK],
  duration: 0.5,
  delay,
});

const motion: IconMotionFile = {
  parts: {
    "drop-1": { pivot: [8, 19.75] },
    "drop-2": { pivot: [12, 20.75] },
    "drop-3": { pivot: [16, 19.75] },
  },
  steps: [[drop("drop-1", 0), drop("drop-2", 0.12), drop("drop-3", 0.24)]],
  // At 1.75 the middle drop's lower cap is 0.3 above the box's floor.
  intensity: { min: 0.5, max: 1.75 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
