// Hand-made choreographies, one per icon, designed part by part and held to
// the motion brief (docs/motion-brief.md). Each entry says what moves and why;
// the catalog (./catalog.ts) carries the same reasoning in one line per icon.
// Distances are in viewBox units, angles in degrees, turns in whole turns,
// times in seconds at speed 1. Every track starts and ends at rest, and
// maxIntensity is the most amplitude can grow before any part's stroke (at
// the default width) would leave the 24×24 box (lib/custom/custom.test.ts
// checks every pose against the icon's real outline). A choreography with
// nothing for intensity to scale (only turns or draws) takes the slider's top.
import type { Choreography } from "@/lib/config";
import type { CubicBezier } from "@/lib/engine";

/** Quick, then settling: an impulse that coasts to a stop (the Engine's draw-on default). */
const OUT: CubicBezier = [0.22, 1, 0.36, 1];
/** A sharp impulse: almost all of the travel in the first frames. */
const SNAP: CubicBezier = [0.16, 1, 0.3, 1];
/** Speeds up, then brakes: a move made on purpose, on screen. */
const IN_OUT: CubicBezier = [0.65, 0, 0.35, 1];
/** A pendulum's sine in-out (the Engine's default between keyframes). */
const SWING: CubicBezier = [0.37, 0, 0.63, 1];

/**
 * The easings choreographies share. OUT is also the Engine's draw-on default
 * and SWING its default between keyframes; the runtime restates both (it ships
 * self-contained) and lib/custom/custom.test.ts keeps them equal.
 */
export const EASE = { OUT, SNAP, IN_OUT, SWING } as const;

export const HAND_MADE: Record<string, Choreography> = {
  // bell: it rings. Shapes: 0 the clapper, 1 the body.
  // - The body hangs from its crown (12, 2), so it swings from there, in a
  //   decaying ring: each swing smaller than the last, sine-eased like a
  //   pendulum.
  // - The clapper hangs from the same point but swings free inside the body:
  //   it starts a beat later and swings a little further, so it trails each
  //   swing and catches up with the rim (the strike). Only the clapper moving
  //   would read as a wobble, not a ring; only the body would ring silently.
  // - The box caps it: rocked about its crown, the rim's corners reach the
  //   box's sides at about 8.5°, so the body swings 6° as designed and at
  //   most 8.4° (maxIntensity 1.4).
  bell: {
    parts: {
      clapper: { shapes: [0], pivot: [12, 2] },
      body: { shapes: [1], pivot: [12, 2] },
    },
    steps: [
      [
        { part: "body", keyframes: { rotate: [0, 6, -5, 3.5, -2, 1, 0] }, duration: 0.75 },
        { part: "clapper", keyframes: { rotate: [0, 7.5, -6.5, 4.5, -2.5, 1, 0] }, duration: 0.75, delay: 0.06 },
      ],
    ],
    maxIntensity: 1.4,
  },

  // clock: time passes. Shapes: 0 the face, 1 both hands (one path).
  // The hands sweep one full turn about the centre and settle with a small
  // mechanical overshoot; the face holds still, so the eye reads the hands.
  // The hands are one path, so they cannot move separately.
  clock: {
    parts: { hands: { shapes: [1], pivot: [12, 12] } },
    steps: [[{ part: "hands", keyframes: { turn: [0, 1.03, 1] }, duration: 0.8, times: [0, 0.8, 1], ease: [IN_OUT, SWING] }]],
    maxIntensity: 2,
  },

  // alarm-clock: it rings. Shapes: 0 face, 1 hands, 2–3 the bells, 4–5 feet.
  // The whole clock rattles about its centre in quick, even swings that die
  // out; the bells, struck by the hammer, rattle further than the body.
  "alarm-clock": {
    parts: {
      body: { shapes: [0, 1, 4, 5], pivot: [12, 13] },
      bells: { shapes: [2, 3], pivot: [12, 13] },
    },
    steps: [
      [
        { part: "body", keyframes: { rotate: [0, -4, 4, -4, 4, -3, 3, -1.5, 0] }, duration: 0.7 },
        { part: "bells", keyframes: { rotate: [0, -7, 7, -7, 7, -5, 5, -2, 0] }, duration: 0.7, delay: 0.02 },
      ],
    ],
    maxIntensity: 1.3,
  },

  // basketball: a dribble. Every shape is the ball, pivoted on the floor
  // (12, 22). It is pushed into the floor (squash: wider, shorter), springs up
  // stretched as far as the box allows, lands with a smaller squash, settles.
  // The ball fills the box, so the hop is small and the squash carries it.
  basketball: {
    parts: { ball: { pivot: [12, 22] } },
    steps: [
      [
        {
          part: "ball",
          keyframes: {
            scaleX: [1, 1.08, 0.97, 1.03, 1],
            scaleY: [1, 0.86, 1, 0.95, 1],
            y: [0, 0, -1, 0, 0],
          },
          times: [0, 0.22, 0.55, 0.78, 1],
          ease: [OUT, SWING, [0.55, 0, 1, 0.45], OUT],
          duration: 0.75,
        },
      ],
    ],
    maxIntensity: 1,
  },

  // accessibility (Lucide's wheelchair): the arm pushes, then the wheel turns.
  // Shapes: 0 head, 1 leg, 2 arm and back, 3–4 the wheel (a broken rim).
  // The rider leans into the push about the hip, head with them; a beat later
  // the wheel, pushed, rolls one turn forward (clockwise: they face right) and
  // coasts to a stop as the rider sits back. The leg rests on the footplate.
  accessibility: {
    parts: {
      rider: { shapes: [0, 2], pivot: [11.14, 11.5] },
      wheel: { shapes: [3, 4], pivot: [9, 16] },
    },
    steps: [
      [
        { part: "rider", keyframes: { rotate: [0, 10, 0] }, duration: 0.5, times: [0, 0.4, 1], ease: [SNAP, SWING] },
        { part: "wheel", keyframes: { turn: [0, 1] }, duration: 0.6, delay: 0.16, ease: OUT },
      ],
    ],
    maxIntensity: 2,
  },

  // heart: a heartbeat, lub-dub. One path, beating about its middle: a
  // strong beat, a weaker one, then rest. The box caps the beat at about 9%.
  heart: {
    parts: { heart: { pivot: [12, 12.5] } },
    steps: [
      [
        {
          part: "heart",
          keyframes: { scale: [1, 1.08, 1, 1.05, 1] },
          times: [0, 0.18, 0.4, 0.58, 1],
          ease: [OUT, SWING, OUT, SWING],
          duration: 0.75,
        },
      ],
    ],
    maxIntensity: 1.1,
  },

  // play: it starts. One triangle, pointing right: it draws back a little
  // (squashing towards its back edge), then springs forward past rest and
  // settles: anticipation, action, follow-through.
  play: {
    parts: { triangle: { pivot: [5, 12] } },
    steps: [
      [
        {
          part: "triangle",
          keyframes: { x: [0, -1, 1.2, 0], scaleX: [1, 0.94, 1.03, 1] },
          times: [0, 0.3, 0.6, 1],
          ease: [SWING, SNAP, SWING],
          duration: 0.65,
        },
      ],
    ],
    maxIntensity: 1.15,
  },

  // pause: it halts. Shapes: 0 the right bar, 1 the left bar. Each bar is
  // pressed down like a key, squashing towards the floor and settling, the
  // left one first (reading order), the right a beat later.
  pause: {
    parts: {
      left: { shapes: [1], pivot: [7.5, 21] },
      right: { shapes: [0], pivot: [16.5, 21] },
    },
    steps: [
      [
        { part: "left", keyframes: { scaleY: [1, 0.86, 1.02, 1] }, times: [0, 0.35, 0.7, 1], ease: [SNAP, SWING, SWING], duration: 0.45 },
        { part: "right", keyframes: { scaleY: [1, 0.86, 1.02, 1] }, times: [0, 0.35, 0.7, 1], ease: [SNAP, SWING, SWING], duration: 0.45, delay: 0.08 },
      ],
    ],
    maxIntensity: 2,
  },

  // sun: it shines. Shapes: 0 the core, 1–8 the rays. The core swells (the
  // cause), and the rays, a beat later, draw in and flare out with a slight
  // twist, then settle where they were.
  sun: {
    parts: {
      core: { shapes: [0], pivot: [12, 12] },
      rays: { shapes: [1, 2, 3, 4, 5, 6, 7, 8], pivot: [12, 12] },
    },
    steps: [
      [
        { part: "core", keyframes: { scale: [1, 1.12, 1] }, duration: 0.45, ease: [OUT, SWING] },
        {
          part: "rays",
          keyframes: { scale: [1, 0.86, 1.07, 1], rotate: [0, -6, 10, 0] },
          times: [0, 0.3, 0.65, 1],
          duration: 0.7,
          delay: 0.08,
        },
      ],
    ],
    maxIntensity: 2,
  },

  // cloud-rain: it rains. Shapes: 0 the cloud, 1–3 the drops. The cloud lifts
  // as it lets go, and the drops fall: each draws on from top to bottom,
  // one after another.
  "cloud-rain": {
    parts: {
      cloud: { shapes: [0], pivot: [12, 10] },
      rain: { shapes: [2, 3, 1] },
    },
    steps: [
      [
        { part: "cloud", keyframes: { y: [0, -0.8, 0.3, 0] }, times: [0, 0.35, 0.7, 1], duration: 0.55 },
        { part: "rain", draw: true, stagger: 0.1, duration: 0.35, delay: 0.12, ease: [0.4, 0, 0.6, 1] },
      ],
    ],
    maxIntensity: 2,
  },

  // cloud-lightning: a strike. Shapes: 0 the cloud, 1 the bolt. The bolt
  // draws on fast, top to bottom (the strike), and the cloud jolts with the
  // thunder just after it: effect after cause.
  "cloud-lightning": {
    parts: {
      cloud: { shapes: [0], pivot: [12, 10] },
      bolt: { shapes: [1] },
    },
    steps: [
      [
        { part: "bolt", draw: true, duration: 0.22, ease: SNAP },
        { part: "cloud", keyframes: { y: [0, -0.8, 0.4, 0] }, times: [0, 0.3, 0.65, 1], duration: 0.45, delay: 0.18 },
      ],
    ],
    maxIntensity: 2,
  },

  // wind: a gust. Shapes: 0 the bottom stream, 1 the middle, 2 the top. Each
  // stream is pushed right and springs back, top to bottom, so the gust
  // visibly passes through.
  wind: {
    parts: {
      top: { shapes: [2], pivot: [12, 6] },
      middle: { shapes: [1], pivot: [12, 10] },
      bottom: { shapes: [0], pivot: [12, 18] },
    },
    steps: [
      [
        { part: "top", keyframes: { x: [0, 0.8, -0.3, 0] }, times: [0, 0.35, 0.7, 1], ease: [OUT, SWING, SWING], duration: 0.55 },
        { part: "middle", keyframes: { x: [0, 0.8, -0.3, 0] }, times: [0, 0.35, 0.7, 1], ease: [OUT, SWING, SWING], duration: 0.55, delay: 0.07 },
        { part: "bottom", keyframes: { x: [0, 0.8, -0.3, 0] }, times: [0, 0.35, 0.7, 1], ease: [OUT, SWING, SWING], duration: 0.55, delay: 0.14 },
      ],
    ],
    maxIntensity: 1.2,
  },

  // snowflake: the cold tightens it. Every shape is the flake: it twirls a
  // little as its arms draw in towards the centre, then springs back out and
  // settles. A flake is light, so the motion is soft and in-out.
  snowflake: {
    parts: { flake: { pivot: [12, 12] } },
    steps: [
      [
        {
          part: "flake",
          keyframes: { rotate: [0, 25, -5, 0], scale: [1, 0.88, 1.03, 1] },
          times: [0, 0.45, 0.75, 1],
          duration: 0.8,
        },
      ],
    ],
    maxIntensity: 2,
  },

  // car: it pulls away. Shapes: 0 the body, 1 and 3 the wheels, 2 the sill.
  // The body squats back on its rear axle as it accelerates (nose up), rocks
  // forward past rest and settles on its springs. The wheels stay planted:
  // a turning circle shows nothing.
  car: {
    parts: { body: { shapes: [0, 2], pivot: [7, 17] } },
    steps: [
      [
        {
          part: "body",
          keyframes: { rotate: [0, -3.5, 1.2, 0], y: [0, -0.5, 0.2, 0] },
          times: [0, 0.35, 0.7, 1],
          ease: [SNAP, SWING, SWING],
          duration: 0.7,
        },
      ],
    ],
    maxIntensity: 2,
  },

  // plane: it climbs. One path, nose up-right: it dips (anticipation), then
  // climbs along its heading, banking a touch, and settles back.
  plane: {
    parts: { plane: { pivot: [12, 12] } },
    steps: [
      [
        {
          part: "plane",
          keyframes: { x: [0, -0.5, 0.7, 0], y: [0, 0.5, -0.7, 0], rotate: [0, 2, -3, 0] },
          times: [0, 0.3, 0.65, 1],
          ease: [SWING, OUT, SWING],
          duration: 0.75,
        },
      ],
    ],
    maxIntensity: 1.6,
  },

  // sailboat: it rides a wave. Shapes: 0 the mast, 1 the hull, 2 the sail.
  // The hull rocks on the water about its keel; mast and sail, carried by it,
  // follow a beat later and lean further (the wind on the sail).
  sailboat: {
    parts: {
      hull: { shapes: [1], pivot: [12, 20] },
      rig: { shapes: [0, 2], pivot: [12, 20] },
    },
    steps: [
      [
        { part: "hull", keyframes: { rotate: [0, -4, 3, -1.5, 0] }, duration: 0.85 },
        { part: "rig", keyframes: { rotate: [0, -5, 4, -2, 0] }, duration: 0.8, delay: 0.05 },
      ],
    ],
    maxIntensity: 2,
  },

  // arrow-right: go. Shapes: 0 the shaft, 1 the head. The arrow draws back,
  // then darts forward the way it points and settles.
  "arrow-right": {
    parts: { arrow: { pivot: [12, 12] } },
    steps: [
      [
        { part: "arrow", keyframes: { x: [0, -1.2, 2, 0] }, times: [0, 0.25, 0.55, 1], ease: [SWING, SNAP, SWING], duration: 0.6 },
      ],
    ],
    maxIntensity: 2,
  },

  // arrow-up: the same nudge, upwards. Shapes: 0 the head, 1 the shaft.
  "arrow-up": {
    parts: { arrow: { pivot: [12, 12] } },
    steps: [
      [
        { part: "arrow", keyframes: { y: [0, 1.2, -2, 0] }, times: [0, 0.25, 0.55, 1], ease: [SWING, SNAP, SWING], duration: 0.6 },
      ],
    ],
    maxIntensity: 2,
  },

  // download: it lands. Shapes: 0 the shaft, 1 the tray, 2 the head. The
  // arrow lifts a little, then drops into the tray, which gives under it as
  // it lands (effect after cause) and springs back.
  download: {
    parts: {
      arrow: { shapes: [0, 2], pivot: [12, 9] },
      tray: { shapes: [1], pivot: [12, 21] },
    },
    steps: [
      [
        { part: "arrow", keyframes: { y: [0, -1, 2, 0] }, times: [0, 0.25, 0.55, 1], ease: [SWING, [0.55, 0, 1, 0.45], OUT], duration: 0.65 },
        { part: "tray", keyframes: { scaleY: [1, 0.84, 1] }, ease: [OUT, SWING], duration: 0.3, delay: 0.34 },
      ],
    ],
    maxIntensity: 2,
  },

  // eye: it blinks. Shapes: 0 the eye, 1 the pupil. Lid and pupil close
  // together into a line about the middle and open again, quicker to close
  // than to open, as a real blink.
  eye: {
    parts: { eye: { pivot: [12, 12] } },
    steps: [
      [
        { part: "eye", keyframes: { scaleY: [1, 0.1, 1] }, times: [0, 0.35, 1], ease: [[0.5, 0, 0.9, 0.6], OUT], duration: 0.45 },
      ],
    ],
    maxIntensity: 1.1,
  },

  // star: it twinkles. One path: it gathers in (smaller, a turn back), then
  // pops out a little past full size with a twist and settles.
  star: {
    parts: { star: { pivot: [12, 12.3] } },
    steps: [
      [
        {
          part: "star",
          keyframes: { scale: [1, 0.85, 1.05, 1], rotate: [0, -10, 8, 0] },
          times: [0, 0.3, 0.65, 1],
          ease: [SWING, SNAP, SWING],
          duration: 0.7,
        },
      ],
    ],
    maxIntensity: 1.15,
  },

  // thumbs-up: approval. Shapes: 0 the hand, 1 the cuff. The hand tips back
  // about the wrist (anticipation), then pumps forward past rest and settles.
  "thumbs-up": {
    parts: { hand: { pivot: [7, 22] } },
    steps: [
      [
        { part: "hand", keyframes: { rotate: [0, 2.5, -5, 0] }, times: [0, 0.3, 0.6, 1], ease: [SWING, SNAP, SWING], duration: 0.65 },
      ],
    ],
    maxIntensity: 1.15,
  },

  // wifi: it connects. Shapes: 0 the dot, 1 the outer arc, 2 the middle, 3
  // the inner. The signal travels outwards: the dot, then each arc draws on,
  // inner to outer.
  wifi: {
    parts: { signal: { shapes: [0, 3, 2, 1] } },
    steps: [[{ part: "signal", draw: true, stagger: 0.12, duration: 0.35, ease: OUT }]],
    maxIntensity: 2,
  },

  // volume-2: it sounds. Shapes: 0 the speaker, 1 the near wave, 2 the far
  // wave. The speaker pumps (the cause) and the waves draw out after it,
  // near then far.
  "volume-2": {
    parts: {
      speaker: { shapes: [0], pivot: [6.5, 12] },
      waves: { shapes: [1, 2] },
    },
    steps: [
      [
        { part: "speaker", keyframes: { scale: [1, 0.92, 1.04, 1] }, times: [0, 0.3, 0.65, 1], ease: [SNAP, SWING, SWING], duration: 0.45 },
        { part: "waves", draw: true, stagger: 0.1, duration: 0.3, delay: 0.12, ease: OUT },
      ],
    ],
    maxIntensity: 2,
  },

  // flame: it flickers. One path, burning from its base: it stretches up and
  // thins, squats and widens, leaning one way then the other, and settles.
  flame: {
    parts: { flame: { pivot: [12, 22] } },
    steps: [
      [
        {
          part: "flame",
          keyframes: {
            scaleY: [1, 1.05, 0.95, 1.03, 1],
            scaleX: [1, 0.96, 1.04, 0.98, 1],
            rotate: [0, -3, 2.5, -1, 0],
          },
          duration: 0.8,
        },
      ],
    ],
    maxIntensity: 2,
  },

  // droplet: it lands. One path, on its base: it stretches as it falls, then
  // splats (squash: wider and shorter) and recovers with a small rebound.
  droplet: {
    parts: { drop: { pivot: [12, 22] } },
    steps: [
      [
        {
          part: "drop",
          keyframes: { scaleY: [1, 1.04, 0.86, 1.03, 1], scaleX: [1, 0.97, 1.1, 0.98, 1] },
          times: [0, 0.25, 0.5, 0.75, 1],
          ease: [SWING, [0.55, 0, 1, 0.45], OUT, SWING],
          duration: 0.7,
        },
      ],
    ],
    maxIntensity: 2,
  },

  // loader-circle: it loads. One arc: it spins one full turn about its
  // centre, speeding up and braking. The model for the loader-* family.
  "loader-circle": {
    parts: { arc: { pivot: [12, 12] } },
    steps: [[{ part: "arc", keyframes: { turn: [0, 1] }, duration: 0.8, ease: IN_OUT }]],
    maxIntensity: 2,
  },

  // settings: it turns. Shapes: 0 the gear, 1 the hub. The gear turns one
  // tooth (60°: its six teeth make it look the same every sixth of a turn),
  // winding up and braking like a driven part; the hub turns with it. Looped,
  // the steps run on as one even spin, with no reset between them.
  settings: {
    parts: { gear: { pivot: [12, 12], symmetry: 6 } },
    steps: [[{ part: "gear", keyframes: { turn: [0, 1 / 6] }, duration: 0.6, ease: IN_OUT }]],
    maxIntensity: 2,
  },

  // moon: night. One crescent: it rocks gently about its middle, like a
  // cradle, and settles.
  moon: {
    parts: { moon: { pivot: [12, 12] } },
    steps: [[{ part: "moon", keyframes: { rotate: [0, -12, 7, -3, 0] }, duration: 0.9 }]],
    maxIntensity: 2,
  },

  // search: it looks. Shapes: 0 the handle, 1 the lens. The magnifier scans
  // in a small circle, the lens leading, and comes back to rest.
  search: {
    parts: { glass: { pivot: [11, 11] } },
    steps: [
      [
        {
          part: "glass",
          keyframes: { x: [0, -1, 0, 1, 0], y: [0, -0.6, -1.2, -0.6, 0] },
          ease: SWING,
          duration: 0.8,
        },
      ],
    ],
    maxIntensity: 1.6,
  },
};
