import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// webhook: the event is passed round. Three identical hooks (Lucide's shape,
// one path of three subpaths, one part), each running from the centre of the
// last one's loop out to its own loop, sit 3-fold about the centre [12, 12];
// there is no stage. On the 0.05 grid the symmetry can't be exact; the
// coordinates are nudged so the outline's extent after a third of a turn is
// within 0.015 of the static one (one path, so the frames compare it whole). The hooks turn a third
// of a turn round the centre, so each lands where the next one was and the
// icon arrives on its static frame: a seamless loop (symmetry 3). A turn only,
// so no stroke changes weight; every point stays within 10.5 of the centre,
// so nothing leaves the box at any angle.
//
// Timing: one driven in-out turn (it gathers, carries round and eases into
// place), refresh-cw's shape but a third of a turn, not a half.
const DRIVEN: CubicBezier = [0.6, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    hooks: { pivot: [12, 12], symmetry: 3 },
  },
  steps: [[{ part: "hooks", keyframes: { turn: [0, 1 / 3] }, duration: 0.85, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
