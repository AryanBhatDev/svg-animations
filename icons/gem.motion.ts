import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// gem: the gem is cut, line by line, in one continuous draw. The whole gem is
// one stroke of three subpaths, authored in the order a hand draws it so the
// pen barely lifts: the outline from the left of the girdle up over the
// crown, down to the point and back (closed), then the girdle line straight
// across from where the outline ended, then the facets as one zigzag from the
// top right down to the point and back up to the top left. The facets' ends
// sit on the outline's centre line, so their round caps hide under its stroke
// at every moment of the draw. It starts on the static frame: the gem first
// runs back from its last facet into the pen (the stroke rewound, never
// wiped), then is drawn out again from start to finish, ending on the full
// gem.
//
// Timing: the retract is short and gathers speed (an ease-in, 0.15 s); the
// draw keeps a nearly steady pace along the whole path, easing only at its
// ends (0.75 s), so outline, girdle and facets read as one build.
// Each cycle starts and ends full, so a loop repeats with no seam.
const RETRACT: CubicBezier = [0.55, 0, 1, 0.45];
const DRAW: CubicBezier = [0.4, 0, 0.4, 1];

const motion: IconMotionFile = {
  parts: {
    gem: { pivot: [12, 12] },
  },
  steps: [[{ part: "gem", draw: true, retract: { duration: 0.15, ease: RETRACT }, duration: 0.75, ease: DRAW }]],
  seamless: true,
  // A draw has no amplitude to scale.
  dials: { intensity: false, loop: true },
};

export default motion;
