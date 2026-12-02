import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// unlink: the link is broken. The two halves (link's, without the bar) are
// the actors; the break marks are the stage and hold still. Nothing holds
// the halves together any more, so they sag at the break like a snapped
// bridge: each hinges down about its outer end (the left half turns
// clockwise, the right one anticlockwise), so their open ends drop and part,
// bounce once, hang, and are lifted back. link's halves slide straight apart
// and click back together; these fall, which is what a broken link does.
//
// Timing: an ease-in fall into the hinge's stop, a small ease-out bounce, an
// ease-in drop back, a hang, then an in-out lift onto the static frame, so a
// loop repeats with no seam.
const FALL: CubicBezier = [0.55, 0, 1, 0.45];
const BOUNCE: CubicBezier = [0.22, 1, 0.36, 1];
const DROP: CubicBezier = [0.55, 0, 0.85, 0.4];
const LIFT: CubicBezier = [0.45, 0, 0.55, 1];
const sag = (sign: 1 | -1) => ({
  keyframes: { rotate: [0, 8 * sign, 6.5 * sign, 8 * sign, 8 * sign, 0] },
  times: [0, 0.28, 0.38, 0.48, 0.62, 1],
  ease: [FALL, BOUNCE, DROP, LIFT, LIFT],
  duration: 0.85,
});

const motion: IconMotionFile = {
  parts: {
    left: { pivot: [2.75, 12] },
    right: { pivot: [21.25, 12] },
  },
  steps: [[{ part: "left", ...sag(1) }, { part: "right", ...sag(-1) }]],
  // At 1.75 (14°) the open ends drop under 2 and stay clear of the marks.
  intensity: { min: 0.5, max: 1.75 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
