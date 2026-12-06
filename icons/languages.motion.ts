import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// languages: the two scripts trade places, a translation. The glyph (top
// left) and the letter A (bottom right) are both actors; there is no stage.
// They circle each other about the icon's centre [12, 12], each staying
// upright like cards passed hand to hand, so they swap corners without
// running into each other: the A goes by the bottom-left corner, the glyph
// by the top-right. They hold swapped for a beat, then carry on round the
// same way back to their own corners. Translation only, so no stroke changes
// weight.
//
// The positions are computed here: each glyph's centre sits 4.5 right and
// 4.5 down (or up and left) of the centre, rotated through the half turn
// with a smoothstep per leg, sampled densely with linear legs.
//
// The swap is a fixed half orbit (a smaller one would not swap), so it has
// no intensity. It ends a whole orbit round, exactly on the static frame, so
// a loop repeats with no seam.
const LINEAR: CubicBezier = [0, 0, 1, 1];
const N = 24;
const SWAP: [number, number] = [0, 0.42];
const BACK: [number, number] = [0.56, 1];
const round = (v: number) => Math.round(v * 1000) / 1000 || 0;
const smooth = (s: number) => s * s * (3 - 2 * s);
const leg = ([from, to]: [number, number], start: number) =>
  Array.from({ length: N + 1 }, (_, i) => ({
    t: round(from + ((to - from) * i) / N),
    phi: (start + smooth(i / N)) * Math.PI,
  }));
const keys = [...leg(SWAP, 0), ...leg(BACK, 1)];
const times = keys.map((k) => k.t);
// The letter's offset from rest as its centre (12 + 4.5, 12 + 4.5) orbits;
// the glyph's is the mirror of it.
const dx = keys.map((k) => 4.5 * Math.cos(k.phi) - 4.5 * Math.sin(k.phi) - 4.5);
const dy = keys.map((k) => 4.5 * Math.sin(k.phi) + 4.5 * Math.cos(k.phi) - 4.5);
const ease = times.slice(1).map(() => LINEAR);

const motion: IconMotionFile = {
  parts: {
    glyph: { pivot: [7.5, 7.5] },
    letter: { pivot: [16.5, 16.5] },
  },
  steps: [
    [
      { part: "letter", keyframes: { x: dx.map(round), y: dy.map(round) }, times, ease, duration: 0.9 },
      { part: "glyph", keyframes: { x: dx.map((v) => round(-v)), y: dy.map((v) => round(-v)) }, times, ease, duration: 0.9 },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
