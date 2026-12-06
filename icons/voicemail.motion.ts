import type { CubicBezier } from "@/lib/engine";
import type { IconMotionFile } from "@/lib/icons/source";

// voicemail: the tape plays the message. The two reels are the actors; the
// tape between them is the stage and holds still. A tape deck's reels turn
// together, the same way, driven by the same transport: both go round once
// about their own hubs, clockwise, the way a tape plays forward. Unlike the
// spinners (loader, settings, sun), which step one slice of their symmetry,
// the reels make a whole turn in lockstep: the transport starts, runs and
// brakes. A whole turn lands each reel exactly on its rest pose.
//
// Timing: the transport winds up quickly, runs, and brakes onto the rest
// pose (an in-out with a long steady middle), so a loop repeats with no seam.
const TRANSPORT: CubicBezier = [0.5, 0, 0.3, 1];

const motion: IconMotionFile = {
  parts: {
    "reel-left": { pivot: [6.75, 12] },
    "reel-right": { pivot: [17.25, 12] },
  },
  steps: [
    [
      { part: "reel-left", keyframes: { turn: [0, 1] }, duration: 0.9, ease: TRANSPORT },
      { part: "reel-right", keyframes: { turn: [0, 1] }, duration: 0.9, ease: TRANSPORT },
    ],
  ],
  seamless: true,
  dials: { intensity: false, loop: true },
};

export default motion;
