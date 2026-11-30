// Hand-made choreographies, one per icon, designed part by part and held to
// the motion brief (docs/motion-brief.md) and the svg-icon-motion skill's
// checklist. Each entry says what the icon is, what moves and why, and ends
// with the checklist's outcome; the catalog (./catalog.ts) carries the same
// reasoning in one line per icon.
// Distances are in viewBox units, angles in degrees, turns in whole turns,
// times in seconds at speed 1. Every track starts and ends at rest, and
// maxIntensity is the most amplitude can grow before any part's stroke (at
// the default width) would leave the 24×24 box (lib/custom/custom.test.ts
// checks every pose against the icon's real outline). A choreography with
// nothing for intensity to scale (only turns or draws) takes the slider's top.
//
// The checklist (one line per entry below): the whole icon is visible on
// every frame (a draw only where the meaning is a stroke being made, as one
// stroke in the hand's direction); one verb; the actor moves and the stage
// holds; a real pivot; the last leg eases into rest, the exact static frame;
// a loop's end pose is its start pose; it stays in the box.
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
/** Speeds up into an impact: a fall. Never a last leg (nothing would settle). */
const FALL: CubicBezier = [0.55, 0, 1, 0.45];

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
  // Checklist: passes (kept). One verb, ring; real pivot, the crown; the
  // swing decays through 0 into rest.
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
  // Checklist: passes (kept). Actor the hands, stage the face; pivot the
  // axle; the turn ends on a whole turn, the static frame.
  clock: {
    parts: { hands: { shapes: [1], pivot: [12, 12] } },
    steps: [[{ part: "hands", keyframes: { turn: [0, 1.03, 1] }, duration: 0.8, times: [0, 0.8, 1], ease: [IN_OUT, SWING] }]],
    maxIntensity: 2,
  },

  // alarm-clock: it rings. Shapes: 0 face, 1 hands, 2–3 the bells, 4–5 feet.
  // The whole clock rattles about its centre in quick, even swings that die
  // out; the bells, struck by the hammer, rattle further than the body.
  // Checklist: passes (kept). An alarm clock rings by shaking itself, so the
  // whole clock is the actor; the rattle dies out into rest.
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
  // Checklist: passes (kept). One verb, bounce; pivot the floor contact; the
  // fall into the second landing is FALL, the last leg OUT.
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
          ease: [OUT, SWING, FALL, OUT],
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
  // Checklist: passes (kept). One action, the push, as cause (lean) and
  // effect (the wheel's turn, a whole turn); real pivots, hip and axle.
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
  // Checklist: passes (kept). Two pulses are one heartbeat, not decoration.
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
  // Checklist: passes (kept). It moves the way it points; pivot its back
  // edge; the last leg swings into rest.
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
  // Checklist: passes (kept). Both bars stay whole; pivot the floor they are
  // pressed against; a press, not invented travel.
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
  // cause), and the rays, a beat later, draw in and flare out from it, then
  // settle where they were: the light radiates.
  // Checklist: fixed. The rays used to twist as they flared, a second motion
  // that meant nothing; now they only flare, outward from the core.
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
          keyframes: { scale: [1, 0.88, 1.07, 1] },
          times: [0, 0.3, 0.65, 1],
          ease: [SWING, SNAP, SWING],
          duration: 0.7,
          delay: 0.08,
        },
      ],
    ],
    // The rays' tips (and caps) reach the box's sides at about 1.3 times.
    maxIntensity: 1.25,
  },

  // cloud-rain: it rains. Shapes: 0 the cloud, 1 the right drop (x 16), 2 the
  // left drop (x 8), 3 the middle drop (x 12, the lowest).
  // - Actor: the drops; stage: the cloud, which holds still. Verb: they fall.
  // - Each drop falls straight down, speeding up like anything dropped (FALL),
  //   then eases back up into its place (OUT), the next drop taking its spot.
  //   They fall a beat apart, left, right, middle, so it reads as rain, not
  //   as one block sliding.
  // - The middle drop's cap sits at y 23, so its 0.9 fall reaches the box's
  //   floor at 1.1 times (maxIntensity 1.1).
  // Checklist: redone. It used to draw its drops on one after another (a
  // loading screen); now every drop is whole on every frame and falls, the
  // cloud holds, and each drop eases home onto the static frame.
  "cloud-rain": {
    parts: {
      left: { shapes: [2] },
      right: { shapes: [1] },
      middle: { shapes: [3] },
    },
    steps: [
      [
        { part: "left", keyframes: { y: [0, 0.9, 0] }, times: [0, 0.45, 1], ease: [FALL, OUT], duration: 0.55 },
        { part: "right", keyframes: { y: [0, 0.9, 0] }, times: [0, 0.45, 1], ease: [FALL, OUT], duration: 0.55, delay: 0.07 },
        { part: "middle", keyframes: { y: [0, 0.9, 0] }, times: [0, 0.45, 1], ease: [FALL, OUT], duration: 0.55, delay: 0.14 },
      ],
    ],
    maxIntensity: 1.1,
  },

  // cloud-lightning: a strike. Shapes: 0 the cloud, 1 the bolt. The bolt
  // draws on fast, top to bottom (the strike: its path starts at the top),
  // and the cloud jolts with the thunder just after it: effect after cause.
  // Checklist: passes (kept). A lightning strike is a stroke being made, one
  // subpath drawn the way it strikes; the cloud only reacts, smaller and
  // later, and settles.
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
  // stream is pushed right (downwind, the way its curls point) and springs
  // back, top to bottom, so the gust visibly passes through.
  // Checklist: passes (kept). One verb, the gust pushing; every stream whole;
  // the last leg swings into rest.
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

  // snowflake: it drifts. Every shape is the flake: it twirls half a turn
  // about its centre, the way a falling flake turns, starting and stopping
  // softly. Lucide's flake is not quite six-fold (its diagonal arms sit at
  // about 61°), but it is exactly two-fold, so half a turn lands on the
  // static frame. Looped, it turns on at an even, slow speed.
  // Checklist: fixed. It used to twirl a little and shrink and spring back
  // (two motions, and a "tightening" no flake does); now one verb, a turn,
  // ending on the static frame and looping seamlessly.
  snowflake: {
    parts: { flake: { pivot: [12, 12], symmetry: 2 } },
    steps: [[{ part: "flake", keyframes: { turn: [0, 1 / 2] }, duration: 0.9, ease: IN_OUT }]],
    maxIntensity: 2,
  },

  // car: it pulls away. Shapes: 0 the body, 1 and 3 the wheels, 2 the sill.
  // The body squats back on its rear axle as it accelerates (nose up), rocks
  // forward past rest and settles on its springs. The wheels stay planted:
  // a turning circle shows nothing.
  // Checklist: passes (kept). Actor the body, stage the wheels; pivot the
  // rear axle; it settles into rest.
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
  // Checklist: passes (kept). It travels its own heading; the bank is part of
  // the climb, not a second motion; the last leg swings into rest.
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
  // Checklist: passes (kept). One verb, rock; pivot the keel; the rig's lag
  // is the hull's motion carried up, decaying into rest.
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
  // Checklist: passes (kept). It travels the way it points; nothing else.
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
  // Checklist: passes (kept), as arrow-right.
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
  // Checklist: passes (kept). Actor the arrow, stage the tray, which only
  // reacts after the impact; FALL into the tray, OUT home.
  download: {
    parts: {
      arrow: { shapes: [0, 2], pivot: [12, 9] },
      tray: { shapes: [1], pivot: [12, 21] },
    },
    steps: [
      [
        { part: "arrow", keyframes: { y: [0, -1, 2, 0] }, times: [0, 0.25, 0.55, 1], ease: [SWING, FALL, OUT], duration: 0.65 },
        { part: "tray", keyframes: { scaleY: [1, 0.84, 1] }, ease: [OUT, SWING], duration: 0.3, delay: 0.34 },
      ],
    ],
    maxIntensity: 2,
  },

  // eye: it blinks. Shapes: 0 the eye, 1 the pupil. Lid and pupil close
  // together into a line about the middle and open again, quicker to close
  // than to open, as a real blink.
  // Checklist: passes (kept). The one thing an eye does; the thin-stroke
  // frame is the point (the lid shut).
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
  // Checklist: passes (kept). The twist is part of the twinkle (one pop);
  // pivot the star's centre; swings into rest.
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
  // Checklist: passes (kept). One gesture, the pump; pivot the wrist.
  "thumbs-up": {
    parts: { hand: { pivot: [7, 22] } },
    steps: [
      [
        { part: "hand", keyframes: { rotate: [0, 2.5, -5, 0] }, times: [0, 0.3, 0.6, 1], ease: [SWING, SNAP, SWING], duration: 0.65 },
      ],
    ],
    maxIntensity: 1.15,
  },

  // wifi: it radiates. Shapes: 0 the dot, 1 the outer arc, 2 the middle, 3
  // the inner. All three arcs are centred on the dot (12, 20).
  // - Actor: the arcs; stage: the dot (the source), which holds still.
  //   Verb: the signal pulses outward.
  // - Each arc swells about the dot and settles, inner first, then middle,
  //   then outer, 0.08 s apart: one wave travelling out from the source. The
  //   swell is sized so every arc moves out about the same 0.8 units (inner
  //   1.15, middle 1.09, outer 1.06), so the wave keeps its speed.
  // - The outer arc's ends reach the box's sides at 1.5 times (maxIntensity).
  // Checklist: redone. It used to draw the dot and each arc on, one after
  // another; now every arc is visible on every frame and pulses outward from
  // the real source, easing back into rest.
  wifi: {
    parts: {
      inner: { shapes: [3], pivot: [12, 20] },
      middle: { shapes: [2], pivot: [12, 20] },
      outer: { shapes: [1], pivot: [12, 20] },
    },
    steps: [
      [
        { part: "inner", keyframes: { scale: [1, 1.15, 1] }, times: [0, 0.35, 1], ease: [OUT, SWING], duration: 0.45 },
        { part: "middle", keyframes: { scale: [1, 1.09, 1] }, times: [0, 0.35, 1], ease: [OUT, SWING], duration: 0.45, delay: 0.08 },
        { part: "outer", keyframes: { scale: [1, 1.06, 1] }, times: [0, 0.35, 1], ease: [OUT, SWING], duration: 0.45, delay: 0.16 },
      ],
    ],
    maxIntensity: 1.5,
  },

  // volume-2: it sounds. Shapes: 0 the speaker, 1 the near wave, 2 the far
  // wave.
  // - Actor: the speaker (the cause), and its waves (the effect).
  // - The speaker's cone pumps about its centre (in, out past rest, settle);
  //   as it pushes, the waves are pushed out to the right, the way the sound
  //   goes, the near one first and further, the far one a beat later, and
  //   ease home.
  // - The far wave's cap sits at x 23, so its 0.6 push reaches the box's
  //   side at about 1.6 times (maxIntensity 1.6).
  // Checklist: redone. Its waves used to draw on, near then far; now every
  // shape is whole on every frame, the pump is the cause and the waves'
  // push the effect, and all settle into rest.
  "volume-2": {
    parts: {
      speaker: { shapes: [0], pivot: [6.5, 12] },
      near: { shapes: [1] },
      far: { shapes: [2] },
    },
    steps: [
      [
        { part: "speaker", keyframes: { scale: [1, 0.92, 1.04, 1] }, times: [0, 0.3, 0.65, 1], ease: [SNAP, SWING, SWING], duration: 0.45 },
        { part: "near", keyframes: { x: [0, 0.8, 0] }, times: [0, 0.35, 1], ease: [OUT, SWING], duration: 0.4, delay: 0.1 },
        { part: "far", keyframes: { x: [0, 0.6, 0] }, times: [0, 0.35, 1], ease: [OUT, SWING], duration: 0.4, delay: 0.18 },
      ],
    ],
    maxIntensity: 1.6,
  },

  // flame: it flickers. One path, burning from its base: it stretches up and
  // thins, squats and widens, leaning one way then the other, and settles.
  // Checklist: passes (kept). One verb, flicker; pivot the base (a flame
  // never leaves its wick).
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
  // Checklist: passes (kept). One verb, land; pivot the floor contact; FALL
  // into the splat, OUT and SWING out of it.
  droplet: {
    parts: { drop: { pivot: [12, 22] } },
    steps: [
      [
        {
          part: "drop",
          keyframes: { scaleY: [1, 1.04, 0.86, 1.03, 1], scaleX: [1, 0.97, 1.1, 0.98, 1] },
          times: [0, 0.25, 0.5, 0.75, 1],
          ease: [SWING, FALL, OUT, SWING],
          duration: 0.7,
        },
      ],
    ],
    maxIntensity: 2,
  },

  // loader-circle: it loads. One arc: it spins one full turn about its
  // centre, speeding up and braking. Looped, it spins on at an even speed
  // with no rest (a turn-only loop). The model for the loader-* family.
  // Checklist: passes (kept). One verb, spin; a whole turn ends on the
  // static frame; the loop has no seam.
  "loader-circle": {
    parts: { arc: { pivot: [12, 12] } },
    steps: [[{ part: "arc", keyframes: { turn: [0, 1] }, duration: 0.8, ease: IN_OUT }]],
    maxIntensity: 2,
  },

  // settings: it turns. Shapes: 0 the gear, 1 the hub. The gear turns a
  // third of a turn (two of its six teeth: it looks the same every sixth of
  // a turn), winding up and braking like a driven part; the hub turns with
  // it. Looped, it spins on at an even speed (a turn-only loop has no rest),
  // and stopping eases it on to the next tooth.
  // Checklist: fixed. It used to step one tooth (60°), too small to read at
  // icon size; 120° is clearly a turn and still lands on the static frame.
  settings: {
    parts: { gear: { pivot: [12, 12], symmetry: 6 } },
    steps: [[{ part: "gear", keyframes: { turn: [0, 1 / 3] }, duration: 0.9, ease: IN_OUT }]],
    maxIntensity: 2,
  },

  // cog: it turns. Shapes: 0–1 and 4 the three spokes, 2–3 and 5–11 the
  // teeth, 12 the hub, 13 the rim. The three spokes make it look the same
  // every third of a turn, so it turns one third, winding up and braking like
  // a driven part. Looped, it spins on at an even speed.
  // Checklist: passes. One verb, turn; pivot the axle; the turn ends on a
  // step of its symmetry, the static frame; the loop has no seam.
  cog: {
    parts: { cog: { pivot: [12, 12], symmetry: 3 } },
    steps: [[{ part: "cog", keyframes: { turn: [0, 1 / 3] }, duration: 0.9, ease: IN_OUT }]],
    maxIntensity: 2,
  },

  // check: it is written. One path, `M20 6 9 17l-5-5`, which starts at the
  // long arm's tip, so it draws from its end: the short arm down, then the
  // long arm up, in one stroke, as a hand writes it.
  // Checklist: passes. A check mark is a stroke being made, so it is the one
  // kind of icon that draws: one subpath, in the hand's direction, ending on
  // the static frame.
  check: {
    parts: { check: { shapes: [0] } },
    steps: [[{ part: "check", draw: true, from: "end", duration: 0.45, ease: IN_OUT }]],
    maxIntensity: 2,
  },

  // circle-check: done. Shapes: 0 the circle, 1 the check, `m16 9-5.5 5.5L8
  // 12`, written from its long arm's tip, so it draws from its end: short arm
  // first. The circle is the stage: it holds still.
  // Checklist: passes. The check is written as one stroke, the hand's way;
  // the circle holds; it ends on the static frame.
  "circle-check": {
    parts: { check: { shapes: [1] } },
    steps: [[{ part: "check", draw: true, from: "end", duration: 0.45, ease: IN_OUT }]],
    maxIntensity: 2,
  },

  // moon: night. One crescent: it rocks gently about its middle, like a
  // cradle, and settles.
  // Checklist: passes (kept). One verb, rock; a decaying swing into rest.
  moon: {
    parts: { moon: { pivot: [12, 12] } },
    steps: [[{ part: "moon", keyframes: { rotate: [0, -12, 7, -3, 0] }, duration: 0.9 }]],
    maxIntensity: 2,
  },

  // search: it looks. Shapes: 0 the handle, 1 the lens. The magnifier scans
  // in a small circle, the lens leading, and comes back to rest.
  // Checklist: passes (kept). The whole glass moves (a lens without its
  // handle is no magnifier); soft SWING, looking, not striking.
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
