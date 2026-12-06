import { describe, expect, it } from "vitest";
import type { IconMotion } from "@/lib/engine";
import { getIcon } from "@/lib/catalog";
import { cycleDuration, frameAt, partTransform, playbackAt } from "./frames";

const bell = getIcon("bell")!;

describe("frameAt", () => {
  it("is the static frame at 0 and 100%", () => {
    for (const progress of [0, 1]) {
      const frame = frameAt(bell, progress);
      expect(frame.body).toMatchObject({ x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0 });
      expect(frame.clapper).toMatchObject({ x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0 });
    }
  });

  it("reaches a keyframe at its time, scaled by intensity", () => {
    // bell: the clapper starts 0.06 s late, so a cycle is 0.86 s; the body
    // peaks at 10° a sixth of its 0.8 s in.
    expect(cycleDuration(bell)).toBeCloseTo(0.86);
    const peak = 0.8 / 6 / 0.86;
    expect(frameAt(bell, peak).body.rotate).toBeCloseTo(10);
    expect(frameAt(bell, peak, 1.5).body.rotate).toBeCloseTo(15);
    expect(frameAt(bell, peak).clapper.rotate).toBeGreaterThan(0);
  });

  it("follows the easing between keyframes", () => {
    const motion: IconMotion = {
      parts: { a: {} },
      steps: [[{ part: "a", keyframes: { x: [0, 4, 0] }, duration: 1, ease: [0, 0, 1, 1] }]],
      seamless: true,
    };
    const icon = { motion, art: [["g", { "data-part": "a" }, [["path", { d: "M4 4h4" }]]]] as never };
    expect(frameAt(icon, 0.25).a.x).toBeCloseTo(2);
    expect(frameAt(icon, 0.75).a.x).toBeCloseTo(2);
    const eased = { ...icon, motion: { ...motion, steps: [[{ ...motion.steps[0][0], ease: [0.42, 0, 1, 1] as never }]] } };
    expect(frameAt(eased, 0.25).a.x).toBeLessThan(1.5);
  });

  it("plays steps one after another and spins a turn whole, unscaled", () => {
    const motion: IconMotion = {
      parts: { a: {}, b: {} },
      steps: [
        [{ part: "a", keyframes: { y: [0, 2, 0] }, duration: 0.5 }],
        [{ part: "b", keyframes: { turn: [0, 1] }, duration: 0.5, ease: [0, 0, 1, 1] }],
      ],
      intensity: { min: 1, max: 2 },
      seamless: true,
    };
    const icon = { motion, art: [] };
    expect(frameAt(icon, 0.25, 2).a.y).toBeCloseTo(4);
    expect(frameAt(icon, 0.25, 2).b.rotate).toBe(0);
    expect(frameAt(icon, 0.75, 2).b.rotate).toBeCloseTo(180);
    expect(frameAt(icon, 1, 2).b.rotate).toBeCloseTo(360);
  });

  it("leaves a track's fixed keys as designed at any intensity, scaling the rest", () => {
    const motion: IconMotion = {
      parts: { a: {} },
      steps: [[{ part: "a", keyframes: { y: [0, -1, 0], scaleY: [1, 2, 1] }, fixed: ["y"], duration: 1, ease: [0, 0, 1, 1] }]],
      intensity: { min: 0.5, max: 2 },
      seamless: true,
    };
    const icon = { motion, art: [] };
    expect(frameAt(icon, 0.5, 2).a.y).toBeCloseTo(-1);
    expect(frameAt(icon, 0.5, 2).a.scaleY).toBeCloseTo(3);
  });

  it("draws a part's shapes on one after another", () => {
    const motion: IconMotion = {
      parts: { a: {} },
      steps: [[{ part: "a", draw: true, stagger: 0.5, duration: 0.5, ease: [0, 0, 1, 1] }]],
      seamless: false,
    };
    const art = [["g", { "data-part": "a" }, [["path", { d: "M4 4h4" }], ["path", { d: "M4 8h4" }]]]] as never;
    expect(frameAt({ motion, art }, 0).a.draw).toEqual([0, 0]);
    expect(frameAt({ motion, art }, 0.25).a.draw).toEqual([0.5, 0]);
    expect(frameAt({ motion, art }, 0.75).a.draw).toEqual([1, 0.5]);
    expect(frameAt({ motion, art }, 1).a.draw).toEqual([1, 1]);
  });

  it("retracts a drawn stroke from its tip first, then draws it again, starting and ending full", () => {
    const motion: IconMotion = {
      parts: { a: {} },
      steps: [[{ part: "a", draw: true, retract: { duration: 0.2, ease: [0, 0, 1, 1] }, duration: 0.6, ease: [0, 0, 1, 1] }]],
      seamless: true,
    };
    const art = [["g", { "data-part": "a" }, [["path", { d: "M4 4h4" }]]]] as never;
    expect(cycleDuration({ motion, art })).toBeCloseTo(0.8);
    expect(frameAt({ motion, art }, 0).a.draw).toEqual([1]);
    expect(frameAt({ motion, art }, 0.125).a.draw![0]).toBeCloseTo(0.5);
    expect(frameAt({ motion, art }, 0.25).a.draw![0]).toBeCloseTo(0);
    expect(frameAt({ motion, art }, 0.625).a.draw![0]).toBeCloseTo(0.5);
    expect(frameAt({ motion, art }, 1).a.draw).toEqual([1]);
  });

  it("clears a stroke from its start with an onward retract, then draws it from its start", () => {
    const motion: IconMotion = {
      parts: { a: {} },
      steps: [
        [{ part: "a", draw: true, retract: { duration: 0.2, ease: [0, 0, 1, 1], onward: true }, duration: 0.6, ease: [0, 0, 1, 1] }],
      ],
      seamless: true,
    };
    const art = [["g", { "data-part": "a" }, [["path", { d: "M4 4h4" }]]]] as never;
    expect(frameAt({ motion, art }, 0).a.draw).toEqual([1]);
    expect(frameAt({ motion, art }, 0.125).a.draw![0]).toBeCloseTo(0.5);
    expect(frameAt({ motion, art }, 0.125).a.drawFromEnd).toEqual([true]);
    expect(frameAt({ motion, art }, 0.625).a.draw![0]).toBeCloseTo(0.5);
    expect(frameAt({ motion, art }, 0.625).a.drawFromEnd).toEqual([false]);
    expect(frameAt({ motion, art }, 1).a.draw).toEqual([1]);
  });
});

describe("frameAt: tuned easing and duration", () => {
  /** One part swinging out 4 units and back, linear as authored, over 1 s. */
  const swing = (overshoot?: number): { motion: IconMotion; art: never } => ({
    motion: {
      parts: { a: {} },
      steps: [[{ part: "a", keyframes: { x: [0, 4, 0] }, duration: 1, ease: [0, 0, 1, 1] }]],
      seamless: true,
      ...(overshoot !== undefined && { overshoot }),
    },
    art: [["g", { "data-part": "a" }, [["path", { d: "M4 4h4" }]]]] as never,
  });
  const xs = (icon: ReturnType<typeof swing>, options: Parameters<typeof frameAt>[3], frames = 400) =>
    Array.from({ length: frames + 1 }, (_, i) => frameAt(icon, i / frames, 1, options).a.x);

  it("plays the authored easing by default", () => {
    expect(frameAt(swing(), 0.125, 1, { easing: "authored" }).a.x).toBeCloseTo(1);
  });

  it("eases every leg alike with a custom curve, keeping the keyframes and when they're reached", () => {
    // A curve that holds back: a quarter of the way through each leg it has hardly moved.
    const icon = swing();
    const options = { easing: [0.9, 0, 1, 0.1] as [number, number, number, number] };
    expect(frameAt(icon, 0.125, 1, options).a.x).toBeLessThan(0.05);
    expect(frameAt(icon, 0.5, 1, options).a.x).toBeCloseTo(4);
    expect(4 - frameAt(icon, 0.625, 1, options).a.x).toBeLessThan(0.05);
    expect(frameAt(icon, 1, 1, options).a.x).toBe(0);
  });

  it("holds a curve's overshoot to the icon's own", () => {
    const wild = { easing: [0.3, -3, 0.7, 4] as [number, number, number, number] };
    // No room: the curve stays between the keyframes.
    expect(Math.max(...xs(swing(), wild))).toBeLessThanOrEqual(4 + 1e-9);
    expect(Math.min(...xs(swing(), wild))).toBeGreaterThanOrEqual(-1e-9);
    // A quarter of a leg of room: at most 1 unit past either keyframe.
    expect(Math.max(...xs(swing(0.25), wild))).toBeGreaterThan(4.05);
    expect(Math.max(...xs(swing(0.25), wild))).toBeLessThanOrEqual(5 + 1e-9);
    expect(Math.min(...xs(swing(0.25), wild))).toBeGreaterThanOrEqual(-1 - 1e-9);
  });

  it("springs each leg, overshooting as far as the icon allows, and lands on the keyframes", () => {
    const spring = { easing: { type: "spring" as const, bounce: 1 } };
    expect(Math.max(...xs(swing(), spring))).toBeLessThanOrEqual(4 + 1e-9);
    const springy = xs(swing(0.25), spring);
    expect(Math.max(...springy)).toBeGreaterThan(4.5);
    expect(Math.max(...springy)).toBeLessThanOrEqual(5 + 1e-9);
    expect(frameAt(swing(0.25), 0.5, 1, spring).a.x).toBeCloseTo(4, 9);
    expect(frameAt(swing(0.25), 1, 1, spring).a.x).toBe(0);
  });

  it("runs a physical spring at its own pace: a longer duration lets it settle sooner in the leg", () => {
    // Critically damped, settling in about 0.3 s: quickened into a 0.25 s leg, at its own pace in a 1 s one.
    const physics = { easing: { type: "physics" as const, stiffness: 1000, damping: 63.25, mass: 1 } };
    const icon = { ...swing(), motion: { ...swing().motion, steps: [[{ ...swing().motion.steps[0][0], duration: 0.5 }]] } };
    const fast = frameAt(icon, 0.3, 1, { ...physics, duration: 0.5 }).a.x;
    const slow = frameAt(icon, 0.3, 1, { ...physics, duration: 1 }).a.x;
    expect(slow).toBeGreaterThan(fast);
    expect(4 - slow).toBeLessThan(0.05);
  });
});

describe("playbackAt", () => {
  const play = { delay: 0.5, duration: 1, repeatDelay: 0.25, cycles: 3 };

  it("holds the static frame through the delay, then plays the cycle", () => {
    expect(playbackAt(0.2, play)).toEqual({ phase: "delay", cycle: 0, progress: 0 });
    expect(playbackAt(0.75, play)).toEqual({ phase: "cycle", cycle: 0, progress: 0.25 });
  });

  it("rests repeatDelay between cycles, and ends after the last", () => {
    expect(playbackAt(1.6, play)).toEqual({ phase: "rest", cycle: 0, progress: 1 });
    expect(playbackAt(2, play)).toEqual({ phase: "cycle", cycle: 1, progress: 0.25 });
    expect(playbackAt(3.25, play)).toEqual({ phase: "cycle", cycle: 2, progress: 0.25 });
    expect(playbackAt(4.4, play)).toEqual({ phase: "done", cycle: 2, progress: 1 });
    expect(playbackAt(99, { duration: 1 })).toEqual({ phase: "done", cycle: 0, progress: 1 });
    expect(playbackAt(99.5, { duration: 1, cycles: Infinity }).phase).toBe("cycle");
  });
});

describe("partTransform", () => {
  it("turns and scales about the pivot, the way Motion does (translate, scale, rotate)", () => {
    expect(partTransform([12, 3], { x: 1, y: 0, scaleX: 2, scaleY: 2, rotate: 10 })).toBe(
      "translate(13 3) scale(2 2) rotate(10) translate(-12 -3)",
    );
    expect(partTransform([12, 3], { x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0 })).toBeUndefined();
  });
});
