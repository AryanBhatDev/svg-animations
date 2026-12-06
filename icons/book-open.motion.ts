import type { IconMotionFile } from "@/lib/icons/source";

// book-open: a page is turned. The book (both pages and the spine) is the
// stage and holds still; the actor is the turning leaf: its free edge and
// the flat runs of its top and bottom edges, which at rest lie exactly on
// the right page's outline (same-colour overlap is invisible). The leaf
// turns about the spine: its free edge sweeps from the right page's outer
// edge over the spine to the left page's outer edge on a flat half-ellipse
// (half-width 9.25, the whole leaf rising 1.75 as it stands up over the
// spine, the book seen a little from above), and lands on the left page's
// outline, where it again overlaps static strokes. There it is put back on
// the right page in no time (two keys at the same time) and rests: the two
// poses look the same, so the jump never shows, and the next page lies
// ready.
//
// Weight: the free edge only moves; the top and bottom runs are horizontal
// and only scale along x (their own length, through zero to the mirror), so
// their thickness never changes, and their outer caps are covered by the
// free edge. Nothing that isn't horizontal is scaled.
//
// Timing: the leaf is lifted slowly, swept fast past the spine and lowered
// softly onto the left page (an in-out sampled into evenly spaced keys with
// linear legs, so the free edge and the runs stay joined). Intensity is
// fixed: the sweep must land exactly on the left page.
const flip = [1, 1, 0.997, 0.98, 0.918, 0.746, 0.388, -0.097, -0.505, -0.758, -0.891, -0.956, -0.985, -0.996, -0.999, -1, -1];
const sweep = [0, -0.001, -0.029, -0.188, -0.759, -2.349, -5.664, -10.146, -13.926, -16.26, -17.496, -18.095, -18.359, -18.462, -18.493, -18.5, -18.5];
const rise = [0, -0.031, -0.139, -0.351, -0.694, -1.165, -1.613, -1.742, -1.51, -1.142, -0.793, -0.512, -0.304, -0.159, -0.066, -0.015, 0];
// The sweep takes 96% of the cycle; then two keys share a time (the jump from
// the left page back to the right) and the leaf rests there to the end, so
// the cycle's last frame is the static art.
const times = [...Array.from({ length: 17 }, (_, i) => (i / 16) * 0.96), 0.96, 1];
const ease: [number, number, number, number] = [0, 0, 1, 1];
const duration = 0.8;

const motion: IconMotionFile = {
  parts: {
    "leaf-top": { pivot: [12, 5] },
    "leaf-edge": { pivot: [21.25, 11.5] },
    "leaf-bottom": { pivot: [12, 18] },
  },
  steps: [
    [
      { part: "leaf-top", keyframes: { scaleX: [...flip, 1, 1], y: [...rise, 0, 0] }, times, ease, duration },
      { part: "leaf-edge", keyframes: { x: [...sweep, 0, 0], y: [...rise, 0, 0] }, times, ease, duration },
      { part: "leaf-bottom", keyframes: { scaleX: [...flip, 1, 1], y: [...rise, 0, 0] }, times, ease, duration },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
