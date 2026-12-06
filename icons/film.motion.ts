import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// film: it runs through the projector. The strip's frame lines and sprocket
// holes (one part) are the actor; the strip's outline and its two rails are
// the stage, the gate, and hold still. The strip is pulled down one frame
// (6 units), as a projector's claw pulls film through the gate, and stops.
//
// The frame lines and holes repeat every 6 units and every one of them sits
// between the strip's top and bottom edges: at rest the top row lies on the
// top edge (hidden in it), and one frame down the bottom row lies on the
// bottom edge. So one frame down looks exactly like rest, and the last,
// near-instant leg puts the part back at 0 with no visible change, the way a
// turn is put back at 0° after a whole turn. Looping, the Engine's rest beat
// between cycles is the frame held in the gate, then the next pull. A
// translate only, so no stroke changes weight; no intensity dial, since any
// pull but one frame would break the repeat.
//
// Timing: the pull is an in-out, starting and stopping softly the way a
// claw engages and lets go.
const PULL: CubicBezier = [0.65, 0, 0.35, 1];
const SAME: CubicBezier = [0, 0, 1, 1];

const motion: IconMotionFile = {
  parts: {
    strip: { pivot: [12, 12] },
  },
  steps: [
    [
      {
        part: "strip",
        keyframes: { y: [0, 6, 0] },
        times: [0, 0.999, 1],
        ease: [PULL, SAME],
        duration: 0.6,
      },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
