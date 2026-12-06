import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// contrast: the appearance is switched. The dark half is the actor: a solid
// half disc built from a diameter and five nested half rings that overlap
// into one filled shape (the icons are stroke only, so this is how a fill is
// drawn, like circle-dot's dot). The ring around it is the stage and holds
// still. The dark half turns once round the disc's centre, [12, 12], like a
// dial run through light and dark and back, and lands where it started.
//
// A half turn would end with the dark half on the left, which is not the
// static art, so it goes the whole way round. Timing: a driven turn that
// winds up and eases to a stop. A turn never scales, so there is no
// Intensity dial. Told from loader / refresh (thin arcs that spin on): a
// solid half that turns once and stops.
const DIAL: CubicBezier = [0.6, 0, 0.25, 1];

const motion: IconMotionFile = {
  parts: {
    half: { pivot: [12, 12] },
  },
  steps: [[{ part: "half", keyframes: { turn: [0, 1] }, duration: 0.9, ease: DIAL }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
