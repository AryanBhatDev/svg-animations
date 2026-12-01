import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// activity: a stronger beat. The spike's two strokes are the actors; the flat
// lead-in, the trough's climb and the flat tail are the stage and hold still.
// The peak jumps a unit and a half higher, dips a hair below its mark and
// settles. The rising stroke stretches along y from its foot on the line
// (7,12) and the falling stroke from the trough (14.5,19.5); both run at a
// 1:3 slope, so stretching them by 1 + h/7.5 and 1 + h/15 keeps their tips
// together on the peak (at 9.5, 4.5 - h) on every frame. A vertical stretch
// of a steep stroke barely changes its weight (under 2% at intensity 1).
// The last quarter unit of each spike stroke at its fixed end (the foot and
// the trough) belongs to the static line, so the stretched strokes' round
// caps land inside it and never bulge past the corner.
//
// Timing: the jump is an impulse (a heartbeat's spike is sudden); the fall
// back is an in-out, and the last leg swings onto the static frame, so a loop
// repeats with no seam.
const JUMP: CubicBezier = [0.16, 1, 0.3, 1];
const FALL: CubicBezier = [0.45, 0, 0.3, 1];
const times = [0, 0.35, 0.72, 1];
const ease = [JUMP, FALL, SWING_EASE];
const peak = [0, 1.5, -0.2, 0];

const motion: IconMotionFile = {
  parts: {
    rise: { pivot: [7, 12] },
    fall: { pivot: [14.5, 19.5] },
  },
  steps: [
    [
      { part: "rise", keyframes: { scaleY: peak.map((h) => 1 + h / 7.5) }, times, ease, duration: 0.6 },
      { part: "fall", keyframes: { scaleY: peak.map((h) => 1 + h / 15) }, times, ease, duration: 0.6 },
    ],
  ],
  // At 2 the peak jumps 3 units (its stroke 0.45 from the top edge) and the
  // rising stroke is about 2.5% heavier.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
