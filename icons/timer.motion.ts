import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// timer: it counts. The hand is the actor; the stopwatch (face, stem, button
// and side button) is the stage and holds still. The hand goes once round the
// dial clockwise about the face's centre ([12, 13.25]), but as a timer's
// hand does: in ticks, eight steps of an eighth, each a quick jump that
// settles before the next.
//
// Told apart from clock (one smooth, driven sweep of the minute hand) by the
// ticking, and from history (winding back counter-clockwise) by the
// direction.
//
// Timing: eight even steps (a timer keeps time), each a snap that brakes onto
// its mark (a strong ease-out). A whole turn ends on the static frame
// exactly, so a loop repeats with no seam. A turn never scales, so there is
// no Intensity dial.
const TICK: CubicBezier = [0.2, 0.9, 0.3, 1];
const turn = Array.from({ length: 9 }, (_, i) => i / 8);
const times = turn.map((_, i) => i / 8);

const motion: IconMotionFile = {
  parts: {
    hand: { pivot: [12, 13.25] },
  },
  steps: [[{ part: "hand", keyframes: { turn }, times, ease: Array.from({ length: 8 }, () => TICK), duration: 0.9 }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
