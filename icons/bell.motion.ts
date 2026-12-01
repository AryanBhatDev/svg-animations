import type { IconMotion } from "@/lib/engine";

// bell: it rings. The body swings from its crown in a decaying ring; the
// clapper hangs from the same point, starts a beat later and swings a little
// further, so it trails each swing and strikes the rim. Every swing passes
// through rest and the last eases into it, so the ring ends on the static
// frame and a loop repeats it with no seam.
const motion: IconMotion = {
  parts: {
    body: { pivot: [12, 3] },
    clapper: { pivot: [12, 3] },
  },
  steps: [
    [
      { part: "body", keyframes: { rotate: [0, 10, -8, 5.5, -3, 1.2, 0] }, duration: 0.8 },
      { part: "clapper", keyframes: { rotate: [0, 12.5, -10, 7, -3.8, 1.5, 0] }, duration: 0.8, delay: 0.06 },
    ],
  ],
  // Past 1.5 a swing would carry the rim's stroke out of the 24×24 box (tested).
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
};

export default motion;
