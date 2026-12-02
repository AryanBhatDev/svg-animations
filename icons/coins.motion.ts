import type { IconMotionFile } from "@/lib/icons/source";

// coins: a coin is flipped. The top coin of the stack is the actor; the two
// coins under it are the stage and hold still. The stack is seen from the
// side, every coin edge-on, so a coin flipping end over end is a turn in the
// plane of the icon: the top coin is tossed straight up off the stack, turns
// over once (half a turn: an edge-on coin looks the same either way up) at
// the top of its flight and comes back down flat onto the stack. Translate
// and turn only, so no stroke changes weight.
//
// Told apart from badge-percent (a badge turned in place) and banknote and
// wallet (rocked or opened): only this one leaves its place, a toss.
//
// Path: the height is a sine arch over a smoothstep clock, the turn a
// smoothstep over the middle 64% of the flight, sampled into 17 evenly spaced
// keys with linear legs (sampling checked that the turning coin never
// cuts into the coin below it: it only turns once it is clear, and is flat
// again before it comes down). The clock eases in and out, so the coin
// lands softly on the static frame and a loop repeats with no seam. A turn
// track is never scaled by intensity, so the toss is fixed: at 4.5 the
// coin's tip, standing on end, is a quarter unit inside the top of the box.
const y = [
  0, -0.159, -0.606, -1.286, -2.121, -2.996, -3.772, -4.308, -4.5, -4.308, -3.772, -2.996, -2.121, -1.286, -0.606, -0.159, 0,
];
const turn = [0, 0, 0, 0, 0, 0.009, 0.058, 0.144, 0.25, 0.356, 0.442, 0.491, 0.5, 0.5, 0.5, 0.5, 0.5];
const times = y.map((_, i) => i / 16);

const motion: IconMotionFile = {
  parts: {
    top: { pivot: [12, 11], symmetry: 2 },
  },
  steps: [[{ part: "top", keyframes: { y, turn }, times, ease: [0, 0, 1, 1], duration: 0.85 }]],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
