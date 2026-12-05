import type { CubicBezier, MotionTrack } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// smartphone: it wakes up. The case is the stage and holds still; the actors
// are the bar and the four app icons on the screen. The static frame is the
// phone awake: the bar at the top (the notch) over a two by two grid of
// apps. A cycle first puts it to sleep: the apps shrink away to specks and
// the bar slides down to the foot of the screen, where a home bar sits on a
// dark screen. A beat later the phone wakes: the bar slides up to the top,
// overshooting a hair and settling as the notch, and the apps appear one
// after another (left to right, row by row), each growing from a speck a
// little past its size and settling.
//
// Nothing crosses: the apps are specks (well clear of the bar's path) the
// whole time the bar is between the top and the foot of the screen.
// Positions are the meaning (top is the notch, the foot is the home bar), so
// there is no intensity dial; the apps grow from specks, scaling their
// strokes with them.
//
// Timing: a quick ease-in out for the apps, an in-out slide down, a hold, an
// in-out slide up that overshoots and eases into place, then each app a
// steep ease-out burst and an in-out settle, 55 ms apart; the last app lands
// on the static frame, so a loop repeats with no seam.
const OUT: CubicBezier = [0.55, 0, 1, 0.45];
const SLIDE: CubicBezier = [0.6, 0, 0.3, 1];
const SETTLE: CubicBezier = [0.45, 0, 0.3, 1];
const BURST: CubicBezier = [0.16, 1, 0.3, 1];
const HOLD: CubicBezier = [0, 0, 1, 1];
const DURATION = 0.9;

const app = (index: number): MotionTrack => {
  const start = 0.58 + index * 0.055;
  const peak = start + 0.15;
  const settled = Math.min(1, peak + 0.105);
  const rests = settled < 1;
  return {
    part: `app-${index + 1}`,
    keyframes: { scale: [1, 0.05, 0.05, 1.25, 1, ...(rests ? [1] : [])] },
    times: [0, 0.12, start, peak, settled, ...(rests ? [1] : [])],
    ease: [OUT, HOLD, BURST, SETTLE, ...(rests ? [HOLD] : [])],
    duration: DURATION,
  };
};

const motion: IconMotionFile = {
  parts: {
    bar: { pivot: [12, 5.5] },
    "app-1": { pivot: [10, 10.5] },
    "app-2": { pivot: [14, 10.5] },
    "app-3": { pivot: [10, 14.5] },
    "app-4": { pivot: [14, 14.5] },
  },
  steps: [
    [
      {
        part: "bar",
        keyframes: { y: [0, 0, 12.5, 12.5, -0.3, 0, 0] },
        times: [0, 0.08, 0.28, 0.4, 0.58, 0.68, 1],
        ease: [HOLD, SLIDE, HOLD, SLIDE, SETTLE, HOLD],
        duration: DURATION,
      },
      app(0),
      app(1),
      app(2),
      app(3),
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
