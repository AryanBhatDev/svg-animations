import { describe, expect, it } from "vitest";
import type { IconMotion } from "@/lib/engine";
import { getIcon } from "@/lib/catalog";
import { cycleDuration, frameAt, partTransform } from "./frames";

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
});

describe("partTransform", () => {
  it("turns and scales about the pivot, the way Motion does (translate, scale, rotate)", () => {
    expect(partTransform([12, 3], { x: 1, y: 0, scaleX: 2, scaleY: 2, rotate: 10 })).toBe(
      "translate(13 3) scale(2 2) rotate(10) translate(-12 -3)",
    );
    expect(partTransform([12, 3], { x: 0, y: 0, scaleX: 1, scaleY: 1, rotate: 0 })).toBeUndefined();
  });
});
