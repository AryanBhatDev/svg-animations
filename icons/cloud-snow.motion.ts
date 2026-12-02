import type { IconMotionFile } from "@/lib/icons/source";

// cloud-snow: it snows. The flakes (five dots in two staggered rows, each
// row a part) are the actors; the cloud (cloud's outline, moved up 3) is the
// stage and holds still. The flakes drift a step down and float back, swaying
// to one side on the way down and the other on the way up, so each flake
// traces a small loop, the way snow hangs in the air. The two rows sway in
// opposite directions, so the fall looks loose rather than one rigid block.
//
// The drift is computed: y = 1·sin²(πs) and x = ±0.6·sin(2πs), with s a
// smoothstep of the cycle so the flakes start and stop at rest with no jolt;
// sampled into 17 even keys with linear legs (0.9 s). Told from cloud-rain
// (drops fall straight and fast, one after another): snow is slow, together
// and sways. A translate of solid dots only, so no stroke changes weight.
const N = 16;
const LINEAR = [0, 0, 1, 1] as [number, number, number, number];
const times = Array.from({ length: N + 1 }, (_, i) => i / N);
const s = times.map((t) => t * t * (3 - 2 * t));
const round = (v: number) => Math.round(v * 1000) / 1000 || 0;
const y = s.map((v) => round(Math.sin(Math.PI * v) ** 2));
const x = s.map((v) => round(0.6 * Math.sin(2 * Math.PI * v)));

const motion: IconMotionFile = {
  parts: {
    "flakes-1": { pivot: [12, 18] },
    "flakes-2": { pivot: [12, 21] },
  },
  steps: [
    [
      { part: "flakes-1", keyframes: { x, y }, times, ease: times.slice(1).map(() => LINEAR), duration: 0.9 },
      {
        part: "flakes-2",
        keyframes: { x: x.map((v) => -v || 0), y },
        times,
        ease: times.slice(1).map(() => LINEAR),
        duration: 0.9,
      },
    ],
  ],
  // At 2 the lower row's flakes are 0.2 above the box's floor.
  intensity: { min: 0.5, max: 2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
