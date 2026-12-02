import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// message-typing: someone is typing a reply. The three dots are the actors;
// the bubble is the stage and holds still (the other message icons pop the
// bubble; this one leaves it alone). The dots bob up in turn, left to right,
// each a beat behind the one before, the wave a chat's typing indicator
// makes. Each dot lifts a unit and comes back down a touch past its line and
// settles; they stay well inside the bubble. Pure translation.
//
// Timing: each bob leaves quickly and slows at the top, falls back with an
// in-out and settles onto the static frame; the stagger is a third of a bob,
// so the wave is seen travelling. Every track ends at rest, so a loop repeats
// with no seam.
const UP: CubicBezier = [0.2, 0.8, 0.35, 1];
const DOWN: CubicBezier = [0.45, 0, 0.55, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];
const keyframes = { y: [0, -1, 0.12, 0] };
const times = [0, 0.38, 0.78, 1];
const ease = [UP, DOWN, SETTLE];

const motion: IconMotionFile = {
  parts: {
    "dot-1": { pivot: [7.5, 10.5] },
    "dot-2": { pivot: [12, 10.5] },
    "dot-3": { pivot: [16.5, 10.5] },
  },
  steps: [
    [
      { part: "dot-1", keyframes, times, ease, duration: 0.45 },
      { part: "dot-2", keyframes, times, ease, duration: 0.45, delay: 0.14 },
      { part: "dot-3", keyframes, times, ease, duration: 0.45, delay: 0.28 },
    ],
  ],
  // At 2 a dot rises 2 units, still over 2 units below the bubble's top.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
