import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// cloud-sun: the sun shines out from behind the cloud. The six rays that show
// past the cloud (each its own part) are the actors; the sun's disc (cut where
// the cloud covers it) and the cloud (cloud.svg at three quarters) are the
// stage and hold still. Every ray reaches 0.75 straight out along its own
// line from the sun's centre, [14.25, 9], all together, and draws back: the
// sun brightening for a moment.
//
// The cloud cannot drift (cloud's own motion), and it cannot cross the sun:
// the art is strokes, so the disc's hidden part would show. The rays move
// along their own lines, so none crosses another or the cloud. A translate
// only, so no stroke changes weight. Told from sun (the rays turn a step) and
// cloud (it drifts).
//
// Timing: the rays flare out quickly and coast to their reach, then ease back
// onto the static frame, so a loop repeats with no seam.
const FLARE: CubicBezier = [0.2, 0.8, 0.3, 1];
const BACK: CubicBezier = [0.45, 0, 0.3, 1];

const D = 0.75;
const H = D / Math.SQRT2;

const ray = (part: string, dx: number, dy: number) => ({
  part,
  keyframes: { x: [0, dx, 0], y: [0, dy, 0] },
  times: [0, 0.4, 1],
  ease: [FLARE, BACK],
  duration: 0.7,
});

const motion: IconMotionFile = {
  parts: {
    "ray-n": { pivot: [14.25, 3.6] },
    "ray-ne": { pivot: [18.05, 5.2] },
    "ray-e": { pivot: [19.6, 9] },
    "ray-se": { pivot: [18.05, 12.8] },
    "ray-w": { pivot: [8.9, 9] },
    "ray-nw": { pivot: [10.45, 5.2] },
  },
  steps: [
    [
      ray("ray-n", 0, -D),
      ray("ray-ne", H, -H),
      ray("ray-e", D, 0),
      ray("ray-se", H, H),
      ray("ray-w", -D, 0),
      ray("ray-nw", -H, -H),
    ],
  ],
  // At 1.6 (a 1.2 reach) the top ray's cap is about 0.8 inside the box.
  intensity: { min: 0.5, max: 1.6 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
