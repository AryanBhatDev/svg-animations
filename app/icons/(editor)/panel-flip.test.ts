import { describe, expect, it } from "vitest";
import { flipAnimation, flipPlan } from "./panel-flip";

describe("flipPlan", () => {
  const rows = [
    { old: 0, now: 0 }, // stays
    { old: 120, now: 84 }, // moved up 36px (a row above it went)
    { old: null, now: 120 }, // new
  ];

  it("moves shifted rows from their old place and fades new rows in", () => {
    expect(flipPlan(rows, false)).toEqual([null, { kind: "move", from: 36 }, { kind: "enter" }]);
  });

  it("under reduced motion, nothing moves; new rows still fade", () => {
    expect(flipPlan(rows, true)).toEqual([null, null, { kind: "enter" }]);
  });

  it("ignores sub-pixel jitter", () => {
    expect(flipPlan([{ old: 10.2, now: 10 }], false)).toEqual([null]);
  });
});

describe("flipAnimation", () => {
  it("glides a moved row on the ease-in-out curve: it is already on screen (DESIGN.md)", () => {
    const [keyframes, options] = flipAnimation({ kind: "move", from: 36 }, false);
    expect(keyframes).toEqual([{ transform: "translateY(36px)" }, { transform: "none" }]);
    expect(options).toEqual({ duration: 200, easing: "cubic-bezier(0.77, 0, 0.175, 1)" });
  });

  it("enters a new row on the ease-out curve, with a small rise", () => {
    const [keyframes, options] = flipAnimation({ kind: "enter" }, false);
    expect(keyframes).toEqual([
      { opacity: 0, transform: "translateY(4px)" },
      { opacity: 1, transform: "none" },
    ]);
    expect(options).toEqual({ duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
  });

  it("under reduced motion a new row only fades", () => {
    expect(flipAnimation({ kind: "enter" }, true)[0]).toEqual([{ opacity: 0 }, { opacity: 1 }]);
  });
});
