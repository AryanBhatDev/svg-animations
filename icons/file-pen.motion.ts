import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// file-pen: the document is signed. The pen is the actor; the page (outline,
// dog-ear and its line of text) is the stage and holds still. The pen's tip
// scribbles a short wavy stroke to the right along the page, two small loops
// up and down as a hand signs, then the pen glides straight back to where it
// started. The path is computed below and sampled into even keys with linear
// legs (kanban's technique). A translate only, so no stroke changes weight.
//
// Told apart from pencil (it scrubs straight left and right on its tip): this
// one writes, a wave going one way, and returns in one glide.
//
// Timing: the scribble starts and stops gently (a smoothstep along x) and
// waves at an even rhythm; the glide back is an in-out that eases onto the
// static frame, so a loop repeats with no seam.
const LINEAR: CubicBezier = [0, 0, 1, 1];
const GLIDE: CubicBezier = [0.45, 0, 0.35, 1];
const TRAVEL = 1.5; // how far right the scribble runs
const WAVE = 0.4; // how high its loops rise and dip
const LOOPS = 2;
const SAMPLES = 16;
const WRITE = 0.62; // share of the cycle spent scribbling

const inOut = (t: number) => t * t * (3 - 2 * t);
const round = (v: number) => Math.round(v * 1000) / 1000 || 0;

const x: number[] = [];
const y: number[] = [];
const times: number[] = [];
for (let i = 0; i <= SAMPLES; i++) {
  const s = i / SAMPLES;
  x.push(round(TRAVEL * inOut(s)));
  y.push(round(-WAVE * Math.sin(2 * Math.PI * LOOPS * s)));
  times.push(round(WRITE * s));
}
x.push(0);
y.push(0);
times.push(1);
const ease = [...Array<CubicBezier>(SAMPLES).fill(LINEAR), GLIDE];

const motion: IconMotionFile = {
  parts: {
    pen: { pivot: [8.5, 17.75] },
  },
  steps: [
    [
      {
        part: "pen",
        keyframes: { x, y },
        times,
        ease,
        duration: 0.85,
      },
    ],
  ],
  // At 1.5 the scribble runs 2.25 right: the pen's end (stroke included) stays
  // about half a unit inside the page's right side.
  intensity: { min: 0.5, max: 1.5 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
