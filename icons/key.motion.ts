import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// key: it turns in the lock. The whole key is the actor (one part); the lock
// is implied where the shaft meets the bit, [15, 9], the keyhole the key
// turns in. A real quarter turn is about the shaft's own axis, which a flat
// key can only show by squashing its bow (that would thin its stroke), so the
// turn is drawn as the bow tipping round the keyhole, clockwise (the way
// most locks open), as a hand twists a key: it turns, holds a beat as the
// bolt gives, turns back a hair past straight and settles.
//
// Timing: the turn is driven (in-out); the hold is a near-still beat; the
// turn back is in-out; the last leg settles onto the static frame, so a loop
// repeats with no seam.
const TURN: CubicBezier = [0.55, 0, 0.3, 1];
const HOLD: CubicBezier = [0.4, 0, 0.6, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    key: { pivot: [15, 9] },
  },
  steps: [
    [
      {
        part: "key",
        keyframes: { rotate: [0, 16, 17, -1.5, 0] },
        times: [0, 0.32, 0.5, 0.82, 1],
        ease: [TURN, HOLD, TURN, SETTLE],
        duration: 0.85,
      },
    ],
  ],
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
