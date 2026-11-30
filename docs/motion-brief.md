# Motion brief: Custom animations

The rules every Custom choreography follows (hand-made, and the family rules
that reuse them). Written with the `motion-brief` and `animate` guidance before
the first batch was built; the owner's decisions come from the Round 4 grilling
(issue #1). Fields marked **assumed** were settled by the implementer and are
open to the owner's taste check at `/dev/custom-preview`.

## Brief

**Verdict:** animate.
**Trigger:** hover by default; also click, mount, in-view or loop (the editor's Trigger control).
**Frequency:** an icon is hovered occasionally, in a browser, a grid or a product UI → short, subtle motion is fine; nothing is keyboard-triggered.
**Purpose:** the motion says what the icon *means*: a bell rings, a heart beats, a wheel is pushed. If a motion would only decorate, the icon gets the draw-on instead.

**Enter:** the icon at rest (Lucide's static markup).
**Exit:** the exact static frame, every time: transforms back at rest, dash patterns removed.
**Origin:** each part moves about a pivot that is physically true: a bell from its crown, a flame from its base, a hand from its wrist, a ball on the floor. Never the box's centre by default.
**Easing · Duration:** 400–900 ms per hover play at speed 1. Swings use a pendulum's sine in-out; impulses a steep ease-out (`0.16, 1, 0.3, 1`); falls an ease-in into the impact; settles an ease-out. No linear except where speed is truly constant. **assumed**
**Interrupt:** a play under way plays on to its end: a re-hover, a click or a new `start()` never restarts it, so no part ever jumps to rest in one frame. Hovering out does nothing. A change of trigger or config lets the current play or cycle finish; a spin that should stop brakes to its next resting pose (the next step of its symmetry) and stops there.
**Reduced motion:** the icon stays static (it is already its final frame). The motion only ever decorates meaning the static icon already shows, so nothing is lost.
**Stack:** the Engine's choreography (Motion `animate()` on part groups and shapes); the same source for the live preview, copied code and the registry.

**Open risk:** small icons at 16–24 px may make 1-unit moves invisible; the preview shows them at 48 px. Check at real sizes in the editor before the next batch.

## The rules

1. **Physics first.** Every motion has a cause and an effect, in that order:
   the arm pushes, *then* the wheel turns; the core swells, *then* the rays
   flare; the arrow lands, *then* the tray gives. Parts that hang or trail
   (a clapper, a sail) start a beat later and move further.
2. **Squash and stretch** for anything that lands or springs: a ball, a drop,
   a press. Volume reads as kept: wider when shorter.
3. **Anticipation and follow-through** for anything that goes somewhere: draw
   back, go, overshoot a little, settle.
4. **Short.** 400–900 ms at speed 1 (tested). Loops are seamless: they rest
   on the static frame between cycles (the Engine's rest beat, 0.6 s at
   speed 1); a choreography that only turns spins on at an even speed with
   no rest (a symmetry step too: a gear stepping one tooth spins on, one
   tooth per cycle's length); a draw undraws before it draws again, never
   wiping to empty.
5. **Ends on the static frame.** Every track's keyframes start and end at
   rest (0, or 1 for a scale). A `turn` ends on a whole turn, or on a step of
   the part's declared rotational `symmetry` (a six-toothed gear: `symmetry:
   6`, `turn: [0, 1 / 6]`; the symmetry is tested against the real outline),
   and the part is put back at 0° (the same frame). A turn may carry `x`, `y`
   and `scale` on the same track: shrink a part a little while it turns
   rather than let its corners sweep out of the box. Draws strip their dash
   pattern (tested on the generated component).
   Draw a stroke the way a hand draws it: when the path is written the other
   way round (`check` starts at its long arm), set `from: "end"` on the draw
   track and it draws from its last point back to its first.
6. **Intensity limits.** Intensity scales amplitude (angles, distances, how far
   a scale strays from 1), never order or timing, and never a turn (a
   wheel goes round once at any intensity), nor anything on a track that
   turns (its shrink is sized to the turn). Each choreography's
   `maxIntensity` is the highest value at which no part's stroke (default
   width, scaled with the part) leaves the 24×24 box, measured against the
   icon's real outline, capped at the slider's top (2), and never so high a
   squash flips a shape (tested). If the design itself (intensity 1) does not
   fit, the design changes.
7. **Question every motion.** If a part's motion adds nothing to the meaning,
   it doesn't move: the car's wheels stay still (a turning circle shows
   nothing), the clock's face holds still so the hands read.
8. **What can't move doesn't.** An icon that fills its box (a rocket nose in
   the corner, a trash lid at the top edge) doesn't fly or lift; it gets a
   motion that fits, or waits for a later batch.
9. **Off icons** (`*-off`) are the thing stopped: they never take their
   family's motion; they take the whole-icon fallback.

## Tiers

1. **Hand-made**: designed part by part, with its reasoning written down
   (`lib/custom/hand-made.ts` for the built ones; the catalog for every
   planned one).
2. **Family rules** (`lib/custom/families.ts`): name globs, each with one
   motion designed on a model icon, that read every matching icon's own
   shapes to find the actor, the stage, the pivot and the direction
   (`*-to-line` travels to its line and stops short, `arrow-*` nudge their own
   way, `*-cog` turn one tooth, `*-check` write the mark, `*-plus` pop, …).
   A rule that cannot read an icon passes it to the next rule or the fallback.
3. **Fallback**: a whole-icon motion that draws nothing (`WHOLE_ICON` in
   `lib/custom`): `press` (pressed in a little and let go) for flat things (a
   frame, a panel, a glyph), `tilt` (tipped a few degrees and settled) for
   objects. `fallbackFor(name)` picks. No icon draws its parts on one after
   another; a draw is only ever a mark being made (a check).

The catalog (`lib/custom/custom-catalog.json`) lists every icon with its
tier, one-line motion, moving parts and why.
