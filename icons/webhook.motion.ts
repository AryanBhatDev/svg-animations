import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// webhook: the event is passed round. Three endpoints (small rings) sit
// 3-fold on a circle of radius 6.4 about [12, 12.75], the figure's centre.
// From each one a hook (an arc of that circle) leaves clockwise and stops
// short of the next endpoint: the call goes out and the next one picks it up.
// It is one path (the rings and hooks as subpaths) in one part; there is no
// stage. On the 0.05 grid the symmetry can't be exact; the points are snapped
// so the outline's extent after a third of a turn is within 0.01 of the static
// one. The whole relay turns a third of a turn clockwise, the way its hooks
// run, so each endpoint lands where the next one was and the icon arrives on
// its static frame: a seamless loop (symmetry 3). A turn only, so no stroke
// changes weight; every point stays within 8.15 of the centre, so nothing
// leaves the box at any angle.
//
// Timing: one driven in-out turn (it gathers, carries round and eases into
// place), refresh-cw's shape but a third of a turn, not a half.
const DRIVEN: CubicBezier = [0.6, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    hooks: { pivot: [12, 12.75], symmetry: 3 },
  },
  steps: [[{ part: "hooks", keyframes: { turn: [0, 1 / 3] }, duration: 0.85, ease: DRIVEN }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
