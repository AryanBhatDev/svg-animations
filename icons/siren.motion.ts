import { SWING_EASE } from "@/lib/engine/runtime-constants.generated";
import type { IconMotionFile } from "@/lib/icons/source";

// siren: the beacon turns. The light's beam (the bright stripe inside the
// dome) is the actor; the dome, base and rays are the stage and hold still.
// A rotating beacon shows its stripe sweeping across the glass, so the beam
// travels to the right of the dome, across to the left and back to the
// middle: one turn of the lamp, seen from the side. It only travels, so it
// keeps its weight.
//
// Timing: seen from the side a turning stripe moves as a sine, slowing at
// the dome's edges and fastest through the middle, so every leg is the
// swing ease (a sine in-out) and the times are evenly paced (a quarter, a
// half, a quarter). It ends at rest in the middle, so a loop repeats with no
// seam.
const motion: IconMotionFile = {
  parts: {
    beam: { pivot: [12, 16] },
  },
  steps: [
    [
      {
        part: "beam",
        keyframes: { x: [0, 2.5, -2.5, 0] },
        times: [0, 0.25, 0.75, 1],
        ease: [SWING_EASE, SWING_EASE, SWING_EASE],
        duration: 0.9,
      },
    ],
  ],
  // The beam's sweep is the dome's width: it stays inside the glass at any
  // intensity up to 1.2, so the dial barely moves it.
  intensity: { min: 0.5, max: 1.2 },
  seamless: true,
  dials: { intensity: true, loop: true },
};

export default motion;
