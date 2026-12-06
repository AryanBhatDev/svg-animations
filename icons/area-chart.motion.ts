import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// area-chart: the area fills up. The axes and the area's baseline are the
// stage and hold still; the actor is the area's top line, with the area's two
// sides that hang from its ends down to the baseline. The line drops most of
// the way down to the baseline (the area emptying), then rises back up past
// its place, the area filling, and settles. The line moves whole (a
// translate), and the sides are vertical and only stretch along their own
// length from the baseline, so no stroke changes weight. A scaleY stretches a
// side's round caps too, so a side ending on the line's end point would poke
// its stretched cap past the line's cap whenever it grows (the overshoot, and
// far more under a spring). Each side's ends are tucked 0.4 inside instead: at
// scale s its top cap reaches 0.35s past the line's end, inside the line's
// round cap up to s ≈ 2.1 (a spring:1 at max intensity reaches 1.9), and its
// bottom cap stays inside the baseline's stroke just as far. A full cap
// radius (0.75) would hold at any scale but pinch a notch into all four
// corners at rest, where the side's cap and the line's (or baseline's) cap
// sit a radius apart; at 0.4 the pinch is under 0.03.
//
// Told apart from line-chart (the line redrawn) and bar-chart (bars sink and
// grow one after another): one level, the whole area, drops and rises.
//
// Timing: a quick in-out drop, a slower ease-out rise (the main beat) a hair
// past rest and a sine settle onto the static frame, 0.8 s, so a loop repeats
// with no seam.
const DROP: CubicBezier = [0.45, 0, 0.55, 1];
const RISE: CubicBezier = [0.2, 0.7, 0.3, 1];

const times = [0, 0.3, 0.75, 1];
const ease = [DROP, RISE, SWING_EASE];
const drop = [0, 2.5, -0.3, 0];
// The left side is 4 long and the right 10; both stretch from the baseline
// (y 17) so their tops stay on the line's ends.
const side = (n: number, length: number) => ({
  part: `side-${n}`,
  keyframes: { scaleY: drop.map((d) => 1 - d / length) },
  times,
  ease,
  duration: 0.8,
});

const motion: IconMotionFile = {
  parts: {
    line: { pivot: [13.5, 10] },
    "side-1": { pivot: [7.75, 17] },
    "side-2": { pivot: [19.25, 17] },
  },
  steps: [[{ part: "line", keyframes: { y: drop }, times, ease, duration: 0.8 }, side(1, 4), side(2, 10)]],
  // At 1.4 the line drops 3.5, its left end half a unit above the baseline.
  intensity: { min: 0.5, max: 1.4 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
