import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// list-todo: the top task is ticked off. The tick is the actor; the list
// (two boxes and three lines) is the stage. The tick is one stroke, written
// as a pen writes it: from the short leg's top, down into the corner and up
// the long arm, which runs out past the box's corner the way a quick tick
// does. It starts on the static frame: the mark runs back from its tip into
// the pen (rewound, never wiped), then is written out again in one
// continuous stroke. As the pen lifts, the list settles: the whole list, tick
// included, gives a small drop and comes back to rest, a page set down after
// the item is crossed off. The reaction comes after the mark is made and is
// smaller and shorter.
//
// Told apart from list (rows trade places) and list-ordered (rows step in
// sequence): here nothing reorders; one item is done and the list settles.
//
// Timing: as check's write (retract 0.15 s, write 0.45 s), then the settle:
// a soft drop, an ease back a hair past rest and an ease-out onto the static
// frame (0.3 s), so a loop repeats with no seam.
const RETRACT: CubicBezier = [0.55, 0, 1, 0.45];
const WRITE: CubicBezier = [0.65, 0, 0.35, 1];
const DROP: CubicBezier = [0.33, 1, 0.68, 1];
const RISE: CubicBezier = [0.45, 0, 0.35, 1];
const SETTLE: CubicBezier = [0.3, 0.7, 0.3, 1];

const settle = (part: string) => ({
  part,
  keyframes: { y: [0, 0.6, -0.08, 0] },
  times: [0, 0.35, 0.75, 1],
  ease: [DROP, RISE, SETTLE],
  duration: 0.3,
});

const motion: IconMotionFile = {
  parts: {
    tick: { pivot: [7, 6.5] },
    list: { pivot: [12, 12] },
  },
  steps: [
    [{ part: "tick", draw: true, retract: { duration: 0.15, ease: RETRACT }, duration: 0.45, ease: WRITE }],
    [settle("list"), settle("tick")],
  ],
  // Intensity scales only the settle: at 2 the lower box drops 1.2 and its
  // bottom edge (stroke included) is still inside the box.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
