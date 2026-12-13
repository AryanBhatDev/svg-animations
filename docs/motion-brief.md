# Motion brief: icon motion

The rules every icon's motion follows. Each icon has one motion, authored by
hand in `icons/<name>.motion.ts` (an `IconMotionFile`, see
`lib/icons/source.ts`) with its reasoning written as the file's comment. The
owner's decisions come from the Round 4 grilling (issue #1) and spec #33.
Fields marked **assumed** were settled by an implementer and are open to the
owner's taste check in the editor.

## Brief

**Verdict:** animate.
**Trigger:** mount by default (the owner's choice: a freshly installed icon plays once when it mounts); also hover, click, in-view or manual (the editor's Trigger control), with Loop as a separate on/off dial.
**Frequency:** an icon is hovered occasionally, in a browser, a grid or a product UI → short, subtle motion is fine; nothing is keyboard-triggered.
**Purpose:** the motion says what the icon *means*: a bell rings, a heart beats, a wheel is pushed. If a motion would only decorate, it is redesigned until it means something.

**Enter:** the icon at rest (its static art).
**Exit:** the exact static frame, every time: transforms back at rest, dash patterns removed.
**Origin:** each part moves about a pivot that is physically true: a bell from its crown, a flame from its base, a hand from its wrist, a ball on the floor. Never the box's centre by default.
**Easing · Duration:** 400–900 ms per hover play at the icon's designed duration (its default). Swings use a pendulum's sine in-out; impulses a steep ease-out (`0.16, 1, 0.3, 1`); falls an ease-in into the impact; settles an ease-out. No linear except where speed is truly constant. **assumed**
**Interrupt:** a play under way plays on to its end: a re-hover, a click or a new `play()` never restarts it, so no part ever jumps to rest in one frame. Hovering out does nothing. A change of trigger or config lets the current play or cycle finish; a spin that should stop brakes to its next resting pose (the next step of its symmetry) and stops there.
**Reduced motion:** the icon stays static (it is already its final frame). The motion only ever decorates meaning the static icon already shows, so nothing is lost.
**Stack:** the Engine's runtime (Motion `animate()` on the art's part groups); the same source for the live preview, copied code and the install API.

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
4. **Short.** 400–900 ms at the designed duration (tested). Loops are seamless: they rest
   on the static frame between cycles (`repeatDelay`, 0.6 s by default); a motion that only turns spins on at an even speed with
   no rest (a symmetry step too: a gear stepping one tooth spins on, one
   tooth per cycle's length); a draw starts and ends on the full mark (a
   short `retract` rewinds it from its tip, then it is written again; a growth
   from a focal point clears it `onward` instead, from the centre out, so the
   whole cycle runs outward), never
   wiping to empty.
5. **Ends on the static frame.** Every track's keyframes start and end at
   rest (0, or 1 for a scale). A `turn` ends on a whole turn, or on a step of
   the part's declared rotational `symmetry` (a six-toothed gear: `symmetry:
   6`, `turn: [0, 1 / 6]`; the symmetry is tested against the real outline),
   and the part is put back at 0° (the same frame). A turn may carry `x`, `y`
   and `scale` on the same track: shrink a part a little while it turns
   rather than let its corners sweep out of the box. Draws strip their dash
   pattern (tested on the generated component).
   Draw a stroke the way a hand draws it: author the path in writing order
   (`check` starts at its short leg's top, runs into the corner and up the
   long arm). When a path is written the other way round, set `from: "end"`
   on the draw track and it draws from its last point back to its first.
6. **Intensity limits.** Intensity scales amplitude (angles, distances, how far
   a scale strays from 1), never order or timing, and never a turn (a
   wheel goes round once at any intensity), nor anything on a track that
   turns (its shrink is sized to the turn). A track's `fixed` keys stay as
   designed too, so the dial drives only what it means (the rocket's flames
   reach further; its hop stays the same). Each motion's
   `intensity.max` is the highest value at which no part's stroke (default
   width, scaled with the part) leaves the 24×24 box, measured against the
   icon's real outline (the source check in `lib/icons/source.ts` enforces
   it), and never so high a squash flips a shape. If the design itself (intensity 1) does not
   fit, the design changes.
7. **Question every motion.** If a part's motion adds nothing to the meaning,
   it doesn't move: the camera's body stays still while its shutter fires,
   the eye's lower lid holds while the upper lid blinks onto it.
8. **What can't move doesn't.** A part that already fills its box doesn't
   fly or lift out of it; it gets a motion that fits (the rocket is drawn
   upright and hops in place on its thrust rather than flying off), or the
   art changes.
9. **Off icons** (`*-off`) are the thing stopped: they don't perform the
   motion of the thing they switch off.
10. **A draw is only ever a mark being made** (a check written), never parts
   drawn on one after another.
   *Named exception:* `id-card`, by the owner's request: its details are
   filled in as a hand fills in a card (head, shoulders, then the lines), one
   continuous stroke drawn in order.
