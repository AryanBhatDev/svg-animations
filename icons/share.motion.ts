import type { CubicBezier } from "@/lib/engine";
import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// share: the hub passes it on. The two outer nodes are the actors: each is
// pushed a unit outwards along its spoke, away from the hub, then settles
// back with a small give past rest. The hub is the stage and holds still.
//
// Each spoke is two overlapping lines on the same centre line: one held by
// the hub, one carried by its node, each three quarters of the spoke long. At
// rest they lie on top of each other and read as one line; as the node moves
// out, the carried line slides along the held one, so the spoke telescopes
// and never breaks or thickens. Both ends stop 3.25 from their circle's
// centre, so each round cap stays inside the circle's stroke and never shows
// inside the ring, at rest or in motion (the overlap still covers the gap
// for over 3 units out and 1.5 back, past any allowed easing's overshoot).
//
// Direction: the spokes run along (4.35, ∓2.5) from the hub, normalised.
//
// Timing: the push is an impulse, fast off the hub and slowing at its
// furthest; the settle swings back through rest by 0.15 and eases into the
// static frame, so a loop repeats with no seam.
const PUSH: CubicBezier = [0.2, 0.9, 0.3, 1];
const LEN = Math.hypot(4.35, 2.5);
const UX = 4.35 / LEN;
const UY = 2.5 / LEN;
const travel = [0, 1, -0.15, 0];
const node = (sign: 1 | -1) => ({
  keyframes: { x: travel.map((t) => t * UX), y: travel.map((t) => t * UY * sign) },
  times: [0, 0.35, 0.7, 1],
  ease: [PUSH, SWING_EASE, SWING_EASE],
  duration: 0.65,
});

const motion: IconMotionFile = {
  parts: {
    top: { pivot: [17.5, 5.5] },
    bottom: { pivot: [17.5, 18.5] },
  },
  steps: [
    [
      { part: "top", ...node(-1) },
      { part: "bottom", ...node(1) },
    ],
  ],
  // At 1.5 the nodes' rings are over a unit inside the box's right corners
  // and the spokes still overlap by 1.8.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
