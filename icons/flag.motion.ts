import type { IconMotionFile } from "@/lib/icons/source";

// flag: it waves in the wind. The pole is the stage and holds still; the
// cloth is the actor. A wave is a bend that travels from the pole to the
// free edge, and is drawn without reshaping or scaling any stroke: the
// cloth's top and bottom edges are each two rigid pieces, a near half hung
// on the pole and a far half hung on the near half's end, plus the free edge.
// The near halves turn (up to 4°) about their pole ends; the far halves ride
// on the near halves' ends and turn (up to 7°) about them a little later;
// the free edge rides on the far halves' ends. Every joint stays closed on
// every frame (the rides are the turns' exact chord offsets, sampled with
// the turns). Turns and translates only, so no stroke changes weight.
//
// Timing: one full sine wave per half, the far half lagging by 0.22 of a
// wave, sampled into evenly spaced keys with linear legs; every track starts
// and ends at rest, so a loop waves again with no seam.
const times = Array.from({ length: 17 }, (_, i) => i / 16);
const ease: [number, number, number, number] = [0, 0, 1, 1];
const near = [0, 1.84, 3.27, 3.96, 3.76, 2.72, 1.06, -0.84, -2.55, -3.68, -3.99, -3.39, -2.04, -0.22, 0, 0, 0];
const far = [0, 0, 0, 0.38, 3.56, 5.94, 6.98, 6.45, 4.46, 1.47, -1.85, -4.75, -6.59, -6.94, -5.73, -3.23, 0];
// Where the near halves' ends are carried by their turn.
const ridesX = [0, 0, -0.01, -0.02, -0.02, -0.01, 0, 0, -0.01, -0.01, -0.02, -0.01, 0, 0, 0, 0, 0];
const ridesY = [0, 0.23, 0.4, 0.48, 0.46, 0.33, 0.13, -0.1, -0.31, -0.45, -0.49, -0.41, -0.25, -0.03, 0, 0, 0];
// Where the far halves' ends are carried by both turns.
const edgeX = [0, 0, -0.01, -0.02, -0.03, -0.05, -0.05, -0.05, -0.03, -0.02, -0.02, -0.04, -0.05, -0.05, -0.03, -0.01, 0];
const edgeY = [0, 0.23, 0.4, 0.53, 0.89, 1.06, 0.98, 0.68, 0.23, -0.27, -0.71, -0.99, -1.05, -0.87, -0.7, -0.39, 0];
const duration = 0.9;

const motion: IconMotionFile = {
  parts: {
    "top-near": { pivot: [5, 4.5] },
    "bottom-near": { pivot: [5, 14] },
    "top-far": { pivot: [12, 4.5] },
    "bottom-far": { pivot: [12, 14] },
    edge: { pivot: [19, 9.25] },
  },
  steps: [
    [
      { part: "top-near", keyframes: { rotate: near }, times, ease, duration },
      { part: "bottom-near", keyframes: { rotate: near }, times, ease, duration },
      { part: "top-far", keyframes: { x: ridesX, y: ridesY, rotate: far }, times, ease, duration },
      { part: "bottom-far", keyframes: { x: ridesX, y: ridesY, rotate: far }, times, ease, duration },
      { part: "edge", keyframes: { x: edgeX, y: edgeY }, times, ease, duration },
    ],
  ],
  // At 1.5 the free edge (stroke included) swings 1.6 up or down, well
  // inside the box, and the turns stay small enough that the rides scale
  // with them (the chord's shortening is under a tenth of a unit).
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
