// Hand-made choreographies, one per icon, designed part by part. Each entry
// says what moves and why. Distances are in viewBox units, angles in degrees,
// times in seconds at speed 1. Every track starts and ends at rest, and
// maxIntensity is the most amplitude can grow before any part's stroke
// (at the default width) would leave the 24×24 box (lib/custom/custom.test.ts
// checks it against the icon's real outline).
import type { Choreography } from "@/lib/config";

export const HAND_MADE: Record<string, Choreography> = {
  // bell: it rings. Shapes: 0 the clapper, 1 the body.
  // - The body hangs from its crown (12, 2), so it swings from there, in a
  //   decaying ring: each swing smaller than the last, sine-eased like a
  //   pendulum.
  // - The clapper hangs from the same point but swings free inside the body:
  //   it starts a beat later and swings a little further, so it trails each
  //   swing and catches up with the rim (the strike). Only the clapper moving
  //   would read as a wobble, not a ring; only the body would ring silently.
  // - The box caps it: rocked about its crown, the rim's corners reach the
  //   box's sides at about 8.5°, so the body swings 6° as designed and at
  //   most 8.4° (maxIntensity 1.4).
  bell: {
    parts: {
      clapper: { shapes: [0], pivot: [12, 2] },
      body: { shapes: [1], pivot: [12, 2] },
    },
    steps: [
      [
        { part: "body", keyframes: { rotate: [0, 6, -5, 3.5, -2, 1, 0] }, duration: 0.75 },
        { part: "clapper", keyframes: { rotate: [0, 7.5, -6.5, 4.5, -2.5, 1, 0] }, duration: 0.75, delay: 0.06 },
      ],
    ],
    maxIntensity: 1.4,
  },
};
